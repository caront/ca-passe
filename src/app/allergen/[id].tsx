import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/icons';
import { color, radius } from '../../components/theme';
import { PressableScale } from '../../components/ui';
import { goBack } from '../../components/verdict/BackButton';
import { ALLERGEN_BY_ID, ALLERGEN_IDS, allergenHint, allergenName } from '../../domain/allergens';
import { t } from '../../i18n';

/** Sheet opened from a verdict: what an allergen or intolerance is, and what its group means. */
export default function AllergenSheet() {
  const params = useLocalSearchParams<{ id: string }>();
  // The route can be opened by an outside link.
  const id = ALLERGEN_IDS.find((x) => x === params.id);
  const group = id && ALLERGEN_BY_ID[id].group;
  const hint = id && allergenHint(id);

  // Sized by its content (`fitToContents`): no `flex: 1` here. The sheet adds the bottom safe area itself.
  return (
    <View style={styles.sheet}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={styles.title}>{id ? allergenName(id) : t('allergenInfo.unknown')}</Text>
          {group && <Text style={styles.group}>{t(`groups.${group}.name`)}</Text>}
        </View>
        <PressableScale onPress={goBack} accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={8} testID="close-allergen" style={styles.close}>
          <Icon name="close" size={20} color={color.ink} weight="bold" />
        </PressableScale>
      </View>
      {id && <Text style={styles.text}>{t(`allergens.${id}.about`)}</Text>}
      {hint && (
        <View>
          <Text style={styles.label}>{t('allergenInfo.examples')}</Text>
          <Text style={styles.text}>{hint}</Text>
        </View>
      )}
      {group && (
        <View style={styles.box}>
          <Text style={styles.label}>{t(`groups.${group}.aboutTitle`)}</Text>
          <Text style={styles.text}>{t(`groups.${group}.about`)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 12, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5, color: color.ink },
  group: { fontSize: 15, marginTop: 2, color: color.soft },
  close: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '800', color: color.ink, marginBottom: 4 },
  text: { fontSize: 16, lineHeight: 23, color: color.ink },
  box: { padding: 16, borderRadius: radius.md, backgroundColor: color.bg },
});
