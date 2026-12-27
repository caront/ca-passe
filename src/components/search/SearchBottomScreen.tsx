import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../theme';
import { HomeResults, results } from './HomeResults';
import { SearchBar } from './SearchBar';
import { SearchHeader } from './SearchHeader';
import { useHomeSearch } from './useHomeSearch';

/** Home screen with the search bar docked at the bottom, within thumb reach, above the keyboard. */
export function SearchBottomScreen() {
  const s = useHomeSearch();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SearchHeader search={null} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={results.content}>
        <HomeResults s={s} />
      </ScrollView>
      {/* `opened` takes back the home indicator inset, which the keyboard already covers. */}
      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }} style={[styles.dock, { paddingBottom: insets.bottom + 10 }]}>
        <SearchBar {...s.bar} />
      </KeyboardStickyView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  dock: { paddingHorizontal: 20, paddingTop: 10, backgroundColor: color.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
