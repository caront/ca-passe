import { StyleSheet, Text, View } from 'react-native';
import type { IngredientRow } from '../../domain/ingredientRows';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color, LEVELS, levelWord, radius, shadow } from '../theme';

/** Ingredients of a product, one per row in the order of the label, each with its own level and what it is flagged for. */
export function IngredientList({ title, rows }: { title: string; rows: IngredientRow[] }) {
  return (
    <View style={[styles.card, shadow]}>
      <View style={styles.head}>
        <Icon name="food" size={20} color={color.ink} weight="duotone" />
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      </View>
      {rows.map(({ text, level, causes, trace }, i) => {
        const detail = [causes.join(', '), trace && t('ingredients.trace')].filter(Boolean).join(' · ');
        return (
          <View key={i} accessible accessibilityLabel={[text, levelWord(level), detail].filter(Boolean).join(', ')} style={[styles.row, i > 0 && styles.divider]}>
            <View style={[styles.dot, { backgroundColor: LEVELS[level].bg }]}>
              <Icon name={LEVELS[level].icon} size={16} color={LEVELS[level].fg} weight="bold" />
            </View>
            <View style={styles.texts}>
              <Text style={styles.text}>{text}</Text>
              {detail !== '' && <Text style={styles.detail}>{detail}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontSize: 15, fontWeight: '800', color: color.ink },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 10, alignItems: 'flex-start' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  dot: { width: 26, height: 26, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, paddingTop: 2 },
  text: { fontSize: 16, lineHeight: 22, color: color.ink },
  detail: { fontSize: 14, lineHeight: 20, color: color.soft },
});
