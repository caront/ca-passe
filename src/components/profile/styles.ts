import { StyleSheet } from 'react-native';
import { color, radius } from '../theme';
import type { IconName } from '../icons';
import type { Allergen } from '../../domain/allergens';

export type Group = Allergen['group'];

// Texts live under `groups.<id>` in the language files.
export const GROUPS: Record<Group, { icon: IconName; hasHint: boolean }> = {
  allergie: { icon: 'shield', hasHint: false },
  fodmap: { icon: 'leaf', hasHint: true },
  intolerance: { icon: 'sparkle', hasHint: true },
};

/** Styles shared by the profile screen's sections. */
export const list = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 10, paddingHorizontal: 16 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  label: { fontSize: 17, fontWeight: '700', color: color.ink },
  hint: { fontSize: 14, lineHeight: 20, color: color.soft, marginTop: 1 },
});
