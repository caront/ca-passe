import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { color } from '../theme';
import { HomeResults, results } from './HomeResults';
import { SearchHeader } from './SearchHeader';
import { useHomeSearch } from './useHomeSearch';

/** Home screen with the search bar under the title. Not used for now: `app/index` always shows `SearchBottomScreen`. */
export function SearchTopScreen() {
  const s = useHomeSearch();
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SearchHeader search={s.bar} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={results.content}>
        <HomeResults s={s} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
});
