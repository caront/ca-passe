import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FOOD_BY_ID, foodName, type Food } from '../../domain/foods';
import { suggestFoods } from '../../domain/history';
import { t } from '../../i18n';
import { useHistory } from '../../state/history';
import { Icon } from '../icons';
import { color, radius } from '../theme';
import { haptic, PressableScale } from '../ui';
import { foodHref, ZoomLink } from '../ZoomLink';
import { list } from './styles';

// Food ids from the local database; shown and typed in the app's language.
const EXAMPLES = ['houmous', 'poutine', 'pad-thai', 'pain', 'mangue', 'sushi'];

/** Foods close to past searches; fixed examples (typed into the search) when history is empty. */
export function SuggestionChips({ onExample }: { onExample: (text: string) => void }) {
  const { history } = useHistory();
  const ideas = suggestFoods(history);
  const examples = EXAMPLES.map((id) => FOOD_BY_ID.get(id)).filter((f): f is Food => !!f);

  return (
    <>
      <View style={list.sectionRow}>
        <Icon name="lightbulb" size={20} color={color.ink} weight="bold" />
        <Text accessibilityRole="header" style={[list.section, list.sectionFlex]}>{ideas.length > 0 ? t('search.fromHistory') : t('search.toStart')}</Text>
      </View>
      {/* Edge to edge: cancels the screen's 20 px side padding so chips scroll under the screen edge. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.chips}>
        {ideas.map((f) => (
          <ZoomLink key={f.id} href={foodHref(f.id)} onPress={haptic.tap} style={styles.chip}>
            <Text style={styles.chipText}>{foodName(f)}</Text>
          </ZoomLink>
        ))}
        {ideas.length === 0 && examples.map((f) => (
          <PressableScale key={f.id} onPress={() => { haptic.tap(); onExample(foodName(f)); }} accessibilityRole="button" style={styles.chip}>
            <Text style={styles.chipText}>{foodName(f)}</Text>
          </PressableScale>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroller: { marginHorizontal: -20, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 20 },
  chip: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  chipText: { fontSize: 15, fontWeight: '700', color: color.ink },
});
