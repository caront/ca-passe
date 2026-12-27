import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { HistoryEntry } from '../../domain/history';
import { searchFoods } from '../../domain/verdict';
import { t } from '../../i18n';
import { isBarcode, OffError, searchProducts } from '../../services/openFoodFacts';
import { useHistory } from '../../state/history';
import { haptic } from '../ui';
import type { Remote } from './PackagedResults';

/** State and actions of the home search, shared by both layouts (search bar on top or at the bottom). */
export function useHomeSearch() {
  const { record } = useHistory();
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<Remote>({ state: 'idle' });
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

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

  return {
    query, remote, foods: searchFoods(query), typing: query.trim() !== '',
    changeQuery, openPackaged, openRecent,
    /** Props of `SearchBar`. */
    bar: {
      query, onChangeQuery: changeQuery, onSubmit: () => openPackaged(),
      onScan: () => { haptic.tap(); router.push('/scanner'); },
    },
  };
}

export type HomeSearch = ReturnType<typeof useHomeSearch>;
