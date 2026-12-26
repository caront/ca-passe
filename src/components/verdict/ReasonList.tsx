import { StyleSheet, Text, View } from 'react-native';
import type { Reason } from '../../domain/verdict';
import { Icon } from '../icons';
import { color, LEVELS, radius, shadow } from '../theme';

/** One line per checked allergy or intolerance, with its own level and explanation. */
export function ReasonList({ reasons }: { reasons: Reason[] }) {
  return (
    <View style={[styles.card, shadow]}>
      {reasons.map((r, i) => (
        <View key={r.label} style={[styles.reason, i > 0 && styles.divider]}>
          <View style={[styles.dot, { backgroundColor: LEVELS[r.level].bg }]}>
            <Icon name={LEVELS[r.level].icon} size={20} color={color.ink} weight="bold" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{r.label}</Text>
            <Text style={styles.detail}>{r.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, paddingHorizontal: 16 },
  reason: { flexDirection: 'row', gap: 12, paddingVertical: 14, alignItems: 'flex-start' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  dot: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '700', color: color.ink },
  detail: { fontSize: 15, lineHeight: 21, color: color.soft, marginTop: 2 },
});
