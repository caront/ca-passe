import { StyleSheet } from 'react-native';
import { color, palette, radius } from '../theme';
import type { IconName } from '../icons';
import type { Allergen } from '../../domain/allergens';

export type Group = Allergen['group'];

// Texts live under `groups.<id>` in the language files.
export const GROUPS: Record<Group, { icon: IconName; tint: string; hasHint: boolean }> = {
  allergie: { icon: 'shield', tint: palette.cotton, hasHint: false },
  fodmap: { icon: 'leaf', tint: palette.mint, hasHint: true },
  intolerance: { icon: 'sparkle', tint: palette.oak, hasHint: true },
};

/** Styles shared by the profile screen's sections. */
export const list = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 10, paddingHorizontal: 16 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  label: { fontSize: 17, fontWeight: '700', color: color.ink },
  hint: { fontSize: 14, lineHeight: 20, color: color.soft, marginTop: 1 },
});
