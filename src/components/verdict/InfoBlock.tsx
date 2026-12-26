import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../icons';
import { color, radius, shadow } from '../theme';

/** White card with an icon title and a paragraph (usual recipe, ingredients…). */
export function InfoBlock({ title, text, icon = 'leaf' }: { title: string; text: string; icon?: IconName }) {
  return (
    <View style={[styles.card, shadow]}>
      <View style={styles.head}>
        <Icon name={icon} size={20} color={color.ink} weight="duotone" />
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.md, padding: 16, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '800', color: color.ink },
  text: { fontSize: 15, lineHeight: 22, color: color.ink },
});
