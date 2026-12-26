import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Verdict } from '../../domain/verdict';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color, LEVELS, levelWord, radius } from '../theme';
import { BackButton, titleRow } from './BackButton';
import { ProductPhoto } from './ProductPhoto';

/** Colored top of the verdict screen: name, optional photo, then the big verdict and what caused it. */
export function VerdictHero({ name, subtitle, imageUrl, verdict }: {
  name: string; subtitle?: string; imageUrl?: string; verdict: Verdict;
}) {
  const insets = useSafeAreaInsets();
  const l = LEVELS[verdict.level];
  const word = levelWord(verdict.level);
  const cause = verdict.level === 'ok'
    ? t('verdict.noneFound')
    : verdict.reasons.filter((r) => r.level === verdict.level).map((r) => r.label).join(', ');

  return (
    <View style={[styles.hero, { paddingTop: insets.top + 8, backgroundColor: l.bg }]}>
      <View style={titleRow.row}>
        <BackButton />
        <View style={titleRow.title}>
          <Text style={titleRow.text}>{name}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {imageUrl && <ProductPhoto key={imageUrl} uri={imageUrl} name={name} />}
      <View style={styles.verdictRow} accessible accessibilityRole="header" accessibilityLabel={`${word}. ${cause}`}>
        <View style={styles.bigIcon}>
          <Icon name={l.icon} size={46} color={color.ink} weight="fill" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.word}>{word}</Text>
          <Text style={styles.cause}>{cause}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 36, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  subtitle: { fontSize: 16, marginTop: 4, color: color.soft },
  verdictRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  bigIcon: { width: 76, height: 76, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 40, lineHeight: 46, fontWeight: '900', letterSpacing: -1.2, color: color.ink },
  cause: { fontSize: 17, lineHeight: 23, fontWeight: '600', marginTop: 2, color: color.ink },
});
