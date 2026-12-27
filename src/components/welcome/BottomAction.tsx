import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../theme';
import { Button } from '../ui';

/** Main button of the welcome screens, always in view below the scrolling content. */
export function BottomAction(props: Parameters<typeof Button>[0]) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
      <Button {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: color.bg },
});
