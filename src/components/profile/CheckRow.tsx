import { Pressable, Text, View } from 'react-native';
import { allergenName, type AllergenId } from '../../domain/allergens';
import { useProfile } from '../../state/profile';
import { color } from '../theme';
import { CheckMark, haptic } from '../ui';
import { list } from './styles';

/** One allergen checkbox, on a slightly darker row when checked. */
export function CheckRow({ id, detail, first }: { id: AllergenId; detail?: string; first: boolean }) {
  const { profile, toggle } = useProfile();
  const on = profile.allergens.includes(id);
  const name = allergenName(id);
  return (
    <Pressable
      onPress={() => { haptic.tap(); toggle(id); }}
      accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={name} accessibilityHint={detail}
      style={[list.row, !first && list.divider, on && { backgroundColor: color.bg }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={list.label}>{name}</Text>
        {detail && <Text style={list.hint}>{detail}</Text>}
      </View>
      <CheckMark on={on} />
    </Pressable>
  );
}
