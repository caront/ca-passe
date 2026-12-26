import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { FoodResults } from '../../components/search/FoodResults';
import { PackagedResults, type Remote } from '../../components/search/PackagedResults';
import { RecentList } from '../../components/search/RecentList';
import { SearchHeader } from '../../components/search/SearchHeader';
import { SuggestionChips } from '../../components/search/SuggestionChips';
import { color } from '../../components/theme';
import { haptic } from '../../components/ui';
import type { HistoryEntry } from '../../domain/history';
import { searchFoods } from '../../domain/verdict';
import { t } from '../../i18n';
import { isBarcode, OffError, searchProducts } from '../../services/openFoodFacts';
import { useHistory } from '../../state/history';

export default function SearchScreen() {
  const { record } = useHistory();
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<Remote>({ state: 'idle' });
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const foods = searchFoods(query);
  const typing = query.trim() !== '';

  const changeQuery = (text: string) => {
    request.current?.abort();
    setQuery(text);
    setRemote({ state: 'idle' });
  };

  /** `text`: rerun a recent search without waiting for `query` to update. */
  const openPackaged = async (text = query) => {
    const q = text.trim();
    if (!q) return;
    if (isBarcode(q)) {
      router.push({ pathname: '/produit/[code]', params: { code: q.replace(/\s/g, '') } });
      return;
    }
    record({ kind: 'query', text: q });
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRemote({ state: 'loading' });
    try {
      const hits = await searchProducts(q, controller.signal);
      if (!controller.signal.aborted) setRemote({ state: 'done', hits });
    } catch (e) {
      if (controller.signal.aborted) return;
      setRemote({ state: 'error', message: e instanceof OffError ? e.message : t('search.failed') });
    }
  };

  const openRecent = (e: HistoryEntry) => {
    if (e.kind === 'food') router.push({ pathname: '/aliment/[id]', params: { id: e.id } });
    else if (e.kind === 'product') router.push({ pathname: '/produit/[code]', params: { code: e.code } });
    else { changeQuery(e.text); openPackaged(e.text); }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SearchHeader
        query={query} onChangeQuery={changeQuery} onSubmit={() => openPackaged()}
        onScan={() => { haptic.tap(); router.push('/scanner'); }}
      />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.results}>
        {!typing && (
          <>
            <SuggestionChips onExample={changeQuery} />
            <RecentList onOpen={openRecent} />
          </>
        )}
        <FoodResults foods={foods} />
        {typing && <PackagedResults query={query} remote={remote} hasFoods={foods.length > 0} onSearch={() => openPackaged()} />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  results: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40, gap: 14 },
});
