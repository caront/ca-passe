import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { color, gradient, radius } from '../theme';
import { enter } from '../ui';
import { BackButton } from '../verdict/BackButton';
import { Finder } from './Finder';

/** Gradient header: title, how many items are checked, save error, and the "what to check" finder. */
export function ProfileHeader() {
  const insets = useSafeAreaInsets();
  const { profile, saveFailed } = useProfile();
  const total = profile.allergens.length + profile.custom.length;
  return (
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      <View style={styles.titleRow}>
        <BackButton />
        <Animated.Text entering={enter(0)} accessibilityRole="header" style={styles.title}>{t('profile.title')}</Animated.Text>
      </View>
      <Animated.Text entering={enter(1)} style={styles.subtitle}>
        {total === 0 ? t('profile.empty') : t('profile.count', { count: total })}
      </Animated.Text>
      {saveFailed && <Text style={styles.warn}>{t('profile.saveFailed')}</Text>}
      <Animated.View entering={enter(2)} style={{ gap: 8 }}>
        <Text style={styles.hint}>{t('profile.finderHint')}</Text>
        <Finder />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 12, backgroundImage: gradient.header, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 40, fontWeight: '900', letterSpacing: -1.5, color: color.ink },
  subtitle: { fontSize: 16, color: color.ink, marginTop: -6, opacity: 0.8 },
  hint: { fontSize: 14, lineHeight: 20, color: color.ink, opacity: 0.8 },
  warn: { fontSize: 15, lineHeight: 22, color: color.danger, fontWeight: '700' },
});
