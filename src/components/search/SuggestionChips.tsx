import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FOOD_BY_ID, foodName, type Food } from '../../domain/foods';
import { suggestFoods } from '../../domain/history';
import { t } from '../../i18n';
import { useHistory } from '../../state/history';
import { Icon } from '../icons';
import { color, palette, radius } from '../theme';
import { haptic, PressableScale } from '../ui';
import { list } from './styles';

// Food ids from the local database; shown and typed in the app's language.
const EXAMPLES = ['houmous', 'poutine', 'pad-thai', 'pain', 'mangue', 'sushi'];
const CHIP_COLORS = [palette.mint, palette.periwinkle, palette.oak, palette.blue, palette.cotton];

/** Foods close to past searches; fixed examples (typed into the search) when history is empty. */
export function SuggestionChips({ onExample }: { onExample: (text: string) => void }) {
  const { history } = useHistory();
  const ideas = suggestFoods(history);
  const chips = ideas.length > 0
    ? ideas.map((f) => ({ key: f.id, label: foodName(f), onPress: () => router.push({ pathname: '/aliment/[id]', params: { id: f.id } }) }))
    : EXAMPLES.map((id) => FOOD_BY_ID.get(id)).filter((f): f is Food => !!f)
      .map((f) => ({ key: f.id, label: foodName(f), onPress: () => onExample(foodName(f)) }));

  return (
    <>
      <View style={list.sectionRow}>
        <Icon name="lightbulb" size={20} color={color.ink} weight="bold" />
        <Text accessibilityRole="header" style={[list.section, list.sectionFlex]}>{ideas.length > 0 ? t('search.fromHistory') : t('search.toStart')}</Text>
      </View>
      {/* Edge to edge: cancels the screen's 20 px side padding so chips scroll under the screen edge. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.chips}>
        {chips.map((c, i) => (
          <PressableScale key={c.key} onPress={() => { haptic.tap(); c.onPress(); }} accessibilityRole="button" style={[styles.chip, { backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }]}>
            <Text style={styles.chipText}>{c.label}</Text>
          </PressableScale>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroller: { marginHorizontal: -20, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 20 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  chipText: { fontSize: 15, fontWeight: '700', color: color.ink },
});
