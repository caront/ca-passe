import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../theme';
import { EmptyRecent } from './EmptyRecent';
import { HomeResults, results } from './HomeResults';
import { SearchBar } from './SearchBar';
import { SearchHeader } from './SearchHeader';
import { useHomeSearch } from './useHomeSearch';

/** Space between the bar and the bottom of the screen (or the keyboard), and above it. */
const GAP = 10;

/** Home screen with the search bar floating at the bottom, within thumb reach, above the keyboard. Results scroll behind it. */
export function SearchBottomScreen() {
  const s = useHomeSearch();
  const insets = useSafeAreaInsets();
  // Measured: the bar grows with the system's text size. Starts at its usual height.
  const [dock, setDock] = useState(insets.bottom + 58 + 2 * GAP);
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SearchHeader search={null} />
      <ScrollView
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
        // Room for the last result to scroll above the bar.
        contentContainerStyle={[results.content, { paddingBottom: dock + 12 }]} scrollIndicatorInsets={{ bottom: dock }}
      >
        <HomeResults s={s} noRecent={<EmptyRecent />} />
      </ScrollView>
      {/* `opened` takes back the home indicator inset, which the keyboard already covers. */}
      <KeyboardStickyView
        pointerEvents="box-none" onLayout={(e) => setDock(e.nativeEvent.layout.height)}
        offset={{ closed: 0, opened: insets.bottom }} style={[styles.dock, { paddingBottom: insets.bottom + GAP }]}
      >
        <SearchBar {...s.bar} />
      </KeyboardStickyView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  // Results fade out behind the bar instead of being cut by an edge.
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: GAP, backgroundImage: `linear-gradient(to bottom, ${color.bg}00, ${color.bg})` },
});
