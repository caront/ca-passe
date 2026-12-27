import { Text, View } from 'react-native';
import { allergenHint, ALLERGENS } from '../../domain/allergens';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { palette, shadow } from '../theme';
import { Appear, SectionTitle } from '../ui';
import { CheckRow } from './CheckRow';
import { GROUPS, list, type Group } from './styles';

/** Every checkbox of one group (allergies, FODMAP, other intolerances), with how many are checked. `namesOnly`: no examples under the names. */
export function GroupSection({ group, index, namesOnly = false }: { group: Group; index: number; namesOnly?: boolean }) {
  const { profile } = useProfile();
  const g = GROUPS[group];
  const items = ALLERGENS.filter((a) => a.group === group);
  const count = items.filter((a) => profile.allergens.includes(a.id)).length;
  return (
    <Appear index={index} style={{ gap: 10 }}>
      <SectionTitle icon={g.icon} title={t(`groups.${group}.title`)} count={count} iconcolor={palette.oak} />
      {g.hasHint && <Text style={list.hint}>{t(`groups.${group}.hint`)}</Text>}
      <View style={[list.card, shadow]}>
        {items.map((a, i) => <CheckRow key={a.id} id={a.id} detail={namesOnly ? undefined : allergenHint(a.id)} first={i === 0} />)}
      </View>
    </Appear>
  );
}
