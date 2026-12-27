import { StyleSheet } from 'react-native';
import { color, radius } from '../theme';

/** Styles shared by the search screen's sections. */
export const list = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  // Neutral: on the home screen, only verdict badges are colored.
  bubble: { width: 38, height: 38, borderRadius: radius.pill, backgroundColor: color.line, alignItems: 'center', justifyContent: 'center' },
  rowName: { flex: 1, fontSize: 17, fontWeight: '700', color: color.ink },
  // Same text, but inside a column (name + brand): no flex, otherwise it stretches vertically.
  rowTitle: { fontSize: 17, fontWeight: '700', color: color.ink },
  brand: { fontSize: 14, color: color.soft, marginTop: 2 },
  section: { fontSize: 18, fontWeight: '800', color: color.ink, marginTop: 4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  sectionFlex: { flex: 1, marginTop: 0 },
  info: { fontSize: 15, lineHeight: 22, color: color.soft },
  warn: { fontSize: 15, lineHeight: 22, color: color.danger, fontWeight: '700' },
});

/** Icon for a food from the local database. */
export const foodIcon = (kind: 'nature' | 'recette') => (kind === 'recette' ? 'food' : 'leaf');
