import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ALLERGEN_BY_ID } from '../../domain/allergens';
import { suggestAllergens } from '../../domain/suggest';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, shadow } from '../theme';
import { haptic, PressableScale, SearchField } from '../ui';
import { CheckRow } from './CheckRow';
import { list } from './styles';

/** "ail", "E420", "pain": suggests the matching checkboxes, or adds the term as another allergy. */
export function Finder() {
  const { addCustom } = useProfile();
  const [query, setQuery] = useState('');
  const q = query.trim();
  const hits = suggestAllergens(q);
  return (
    <View style={{ gap: 10 }}>
      <SearchField value={query} onChangeText={setQuery} placeholder={t('profile.finderPlaceholder')} label={t('profile.finderLabel')} />
      {q.length >= 2 && (
        <View style={[list.card, shadow]}>
          {hits.map((h, i) => (
            <CheckRow key={h.id} id={h.id} detail={`${t(`groups.${ALLERGEN_BY_ID[h.id].group}.name`)} · ${h.why}`} first={i === 0} />
          ))}
          {hits.length === 0 && <Text style={[list.hint, styles.empty]}>{t('profile.nothingFor', { query: q })}</Text>}
          <PressableScale scaleTo={0.98} onPress={() => { haptic.tap(); addCustom(q); setQuery(''); }} accessibilityRole="button" style={[list.row, list.divider]}>
            <Icon name="add" size={24} color={color.ink} weight="duotone" />
            <Text style={styles.addCustom}>{t('profile.addAsCustom', { query: q })}</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 14, paddingHorizontal: 16 },
  addCustom: { flex: 1, fontSize: 16, fontWeight: '800', color: color.ink },
});
