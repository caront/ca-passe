import { StyleSheet, Text } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { CompactHeader } from '../CompactHeader';
import { color } from '../theme';

/** Compact header of the profile screen: title and number of checked items, or the save error, side by side. */
export function ProfileBar({ scrollY }: { scrollY: SharedValue<number> }) {
  const { profile, saveFailed } = useProfile();
  const total = profile.allergens.length + profile.custom.length;
  const side = saveFailed
    ? <Text style={[styles.side, styles.warn]} numberOfLines={1}>{t('profile.notSaved')}</Text>
    : total > 0 && <Text style={styles.side} numberOfLines={1}>{t('profile.checked', { count: total })}</Text>;
  return <CompactHeader title={t('profile.title')} background={color.bg} scrollY={scrollY} side={side} />;
}

const styles = StyleSheet.create({
  side: { fontSize: 15, fontWeight: '700', color: color.ink },
  warn: { color: color.danger },
});
