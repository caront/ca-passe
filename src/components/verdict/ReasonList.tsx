import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Reason } from '../../domain/verdict';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color, LEVELS, radius, shadow } from '../theme';
import { haptic } from '../ui';

/** One line per checked allergy or intolerance, with its own level and explanation. A listed one opens a sheet saying what it is. */
export function ReasonList({ reasons }: { reasons: Reason[] }) {
  return (
    <View style={[styles.card, shadow]}>
      {reasons.map(({ id, ...r }, i) => (
        // A custom allergy has no description: its row does nothing.
        <Pressable
          key={r.label} disabled={!id} testID={id && `about-${id}`}
          onPress={() => { haptic.tap(); router.push({ pathname: '/allergene/[id]', params: { id: id! } }); }}
          accessibilityRole={id ? 'button' : undefined} accessibilityHint={id && t('allergenInfo.open')}
          style={({ pressed }) => [styles.reason, i > 0 && styles.divider, pressed && { opacity: 0.5 }]}
        >
          <View style={[styles.dot, { backgroundColor: LEVELS[r.level].bg }]}>
            <Icon name={LEVELS[r.level].icon} size={20} color={color.ink} weight="bold" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{r.label}</Text>
            <Text style={styles.detail}>{r.detail}</Text>
          </View>
          {id && <View style={styles.info}><Icon name="info" size={20} color={color.soft} /></View>}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, paddingHorizontal: 16 },
  reason: { flexDirection: 'row', gap: 12, paddingVertical: 14, alignItems: 'flex-start' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  dot: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  info: { height: 34, justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '700', color: color.ink },
  detail: { fontSize: 15, lineHeight: 21, color: color.soft, marginTop: 2 },
});
