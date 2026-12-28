import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color } from '../theme';
import { PressableScale } from '../ui';
import { useSheet } from './sheet';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Bare chevron placed left of a screen title. */
export function BackButton() {
  const sheet = useSheet();
  return (
    <PressableScale onPress={sheet?.onBack ?? goBack} testID="back" accessibilityRole="button" accessibilityLabel={t('common.back')} hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }} style={styles.back}>
      <Icon name="back" size={22} color={color.ink} weight="bold" />
    </PressableScale>
  );
}

/** Row holding the back button and the title, shared by the verdict and message screens. */
export const titleRow = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 12 },
  // Centers the title's first line (32 px) on the Back button (44 px).
  title: { flex: 1, paddingTop: 6 },
  text: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5, color: color.ink },
  subtitle: { fontSize: 16, marginTop: 4, color: color.soft },
});

const styles = StyleSheet.create({
  // Bare chevron, no background: 28 px wide, touch area enlarged by hitSlop.
  back: { width: 28, height: 44, marginLeft: -4, justifyContent: 'center' },
});
