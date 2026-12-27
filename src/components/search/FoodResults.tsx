import { Text, View } from 'react-native';
import { foodName, type Food } from '../../domain/foods';
import { verdictForFood } from '../../domain/verdict';
import { useJudgeableProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, shadow } from '../theme';
import { VerdictBadge } from '../ui';
import { foodHref, ZoomLink } from '../ZoomLink';
import { foodIcon, list } from './styles';

/** Matches from the local food database, with a verdict badge once the profile allows it. */
export function FoodResults({ foods }: { foods: Food[] }) {
  const profile = useJudgeableProfile();
  if (foods.length === 0) return null;
  return (
    <View style={[list.card, shadow]}>
      {foods.map((f, i) => {
        return (
          <ZoomLink key={f.id} href={foodHref(f.id)} scaleTo={0.98} style={[list.row, i > 0 && list.divider]}>
            <View style={list.bubble}>
              <Icon name={foodIcon(f.kind)} size={20} color={color.ink} weight="duotone" />
            </View>
            <Text style={list.rowName}>{foodName(f)}</Text>
            {profile && <VerdictBadge level={verdictForFood(f, profile).level} />}
          </ZoomLink>
        );
      })}
    </View>
  );
}
