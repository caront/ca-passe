import { StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { Verdict } from '../../domain/verdict';
import { CompactHeader } from '../CompactHeader';
import { Icon } from '../icons';
import { color, LEVELS, levelWord } from '../theme';
import { verdictCause } from './VerdictHero';

/** Compact header of the verdict screen: name and cause side by side, in the verdict's color. */
export function VerdictBar({ name, verdict, scrollY }: { name: string; verdict: Verdict; scrollY: SharedValue<number> }) {
  const l = LEVELS[verdict.level];
  const cause = verdictCause(verdict);
  return (
    <CompactHeader
      title={name} background={l.bg} scrollY={scrollY}
      side={(
        <View style={styles.cause} accessible accessibilityLabel={`${levelWord(verdict.level)}. ${cause}`}>
          <Icon name={l.icon} size={22} color={color.ink} weight="fill" />
          <Text style={styles.causeText} numberOfLines={1}>{cause}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  cause: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  causeText: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: color.ink },
});
