import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { HEADER_TOP } from '../CompactHeader';
import { color } from '../theme';
import { enter } from '../ui';
import { BackButton, titleRow } from '../verdict/BackButton';
import { Finder } from './Finder';

/** Title, how many items are checked, save error, and the "what to check" finder. */
export function ProfileHeader() {
  const insets = useSafeAreaInsets();
  const { profile, saveFailed } = useProfile();
  const total = profile.allergens.length + profile.custom.length;
  return (
    <View style={[styles.header, { paddingTop: insets.top + HEADER_TOP }]}>
      <View style={[titleRow.row, styles.titleRow]}>
        <BackButton />
        <View style={titleRow.title}>
          <Text accessibilityRole="header" style={titleRow.text}>{t('profile.title')}</Text>
          <Text style={titleRow.subtitle}>{total === 0 ? t('profile.empty') : t('profile.count', { count: total })}</Text>
        </View>
      </View>
      {saveFailed && <Text style={styles.warn}>{t('profile.saveFailed')}</Text>}
      <Animated.View entering={enter(1)} style={{ gap: 8 }}>
        <Text style={styles.hint}>{t('profile.finderHint')}</Text>
        <Finder />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 4, gap: 12 },
  titleRow: { marginBottom: 0 },
  hint: { fontSize: 14, lineHeight: 20, color: color.soft },
  warn: { fontSize: 15, lineHeight: 22, color: color.danger, fontWeight: '700' },
});
