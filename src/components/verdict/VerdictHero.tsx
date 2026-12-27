import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Verdict } from '../../domain/verdict';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color, LEVELS, levelWord, radius } from '../theme';
import { BackButton, titleRow } from './BackButton';
import { ProductPhoto } from './ProductPhoto';

/** Space above the title row; `VerdictBar` takes over once it is scrolled away. */
export const HERO_TOP = 8;

/** What decided the verdict: the allergies at its level, or "nothing found". */
export const verdictCause = (verdict: Verdict) => (verdict.level === 'ok'
  ? t('verdict.noneFound')
  : verdict.reasons.filter((r) => r.level === verdict.level).map((r) => r.label).join(', '));

/**
 * Colored top of the verdict screen: name, optional photo, then the big verdict and what caused it.
 * Hero effect (see `ZoomLink`): the pressed row grows into this block, or into the photo when there is one.
 */
export function VerdictHero({ name, subtitle, imageUrl, previewUrl, verdict }: {
  name: string; subtitle?: string; imageUrl?: string; previewUrl?: string; verdict: Verdict;
}) {
  const insets = useSafeAreaInsets();
  const l = LEVELS[verdict.level];
  const word = levelWord(verdict.level);
  const cause = verdictCause(verdict);

  const hero = (
    <View collapsable={false} style={[styles.hero, { paddingTop: insets.top + HERO_TOP, backgroundColor: l.bg }]}>
      <View style={titleRow.row}>
        <BackButton />
        <View style={titleRow.title}>
          <Text style={titleRow.text}>{name}</Text>
          {subtitle ? <Text style={titleRow.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {imageUrl && <ProductPhoto key={imageUrl} uri={imageUrl} preview={previewUrl} name={name} />}
      <View style={styles.verdictRow} accessible accessibilityRole="header" accessibilityLabel={`${word}. ${cause}`}>
        <View style={styles.bigIcon}>
          <Icon name={l.icon} size={32} color={color.ink} weight="fill" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.word}>{word}</Text>
          <Text style={styles.cause}>{cause}</Text>
        </View>
      </View>
    </View>
  );
  return imageUrl ? hero : <Link.AppleZoomTarget>{hero}</Link.AppleZoomTarget>;
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  verdictRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bigIcon: { width: 52, height: 52, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -0.8, color: color.ink },
  cause: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: color.ink },
});
