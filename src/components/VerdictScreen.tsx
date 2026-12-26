import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Verdict } from '../domain/verdict';
import { Icon, type IconName } from './icons';
import { color, gradient, LEVELS, radius, shadow } from './theme';
import { Appear, Button, enter, haptic, PressableScale } from './ui';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

function BackButton() {
  return (
    <PressableScale onPress={goBack} accessibilityRole="button" accessibilityLabel="Retour" hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }} style={styles.back}>
      <Icon name="back" size={22} color={color.ink} weight="bold" />
    </PressableScale>
  );
}

/** Chargement, erreur ou profil vide : tout ce qui n'est pas un verdict. */
export function MessageScreen({ title, body, busy, icon = 'info', action, inSheet }: {
  title: string; body?: string; busy?: boolean; icon?: IconName; action?: { label: string; onPress: () => void };
  /** Dans un tiroir : pas de marge pour la barre d'état, ni de changement de son style. */
  inSheet?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.message, { paddingTop: inSheet ? 24 : insets.top + 8 }]}>
      {!inSheet && <StatusBar style="dark" />}
      <View style={styles.heroRow}>
        <BackButton />
        <Animated.Text entering={enter(0)} accessibilityRole="header" style={[styles.messageTitle, styles.heroTitle]}>{title}</Animated.Text>
      </View>
      <View style={styles.messageBody}>
        <Animated.View entering={ZoomIn.duration(200)} style={styles.messageIcon}>
          {busy ? <ActivityIndicator size="large" color={color.ink} /> : <Icon name={icon} size={40} color={color.ink} weight="duotone" />}
        </Animated.View>
        {body && <Animated.Text entering={enter(2)} style={styles.messageText}>{body}</Animated.Text>}
        {action && (
          <Animated.View entering={enter(3)}>
            <Button label={action.label} onPress={action.onPress} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

export function VerdictScreen({ name, subtitle, imageUrl, verdict, note, children }: {
  name: string; subtitle?: string; imageUrl?: string; verdict: Verdict; note: string; children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const l = LEVELS[verdict.level];
  const cause = verdict.level === 'ok' ? 'Aucune de tes allergies ou intolérances trouvée' : verdict.reasons.filter((r) => r.level === verdict.level).map((r) => r.label).join(', ');

  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => { haptic.verdict(verdict.level); }, [verdict.level]);

  return (
    <ScrollView style={{ backgroundColor: color.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <StatusBar style="dark" />
      <View style={[styles.hero, { paddingTop: insets.top + 8, backgroundColor: l.bg }]}>
        <View style={styles.heroRow}>
          <BackButton />
          <View style={styles.heroTitle}>
            <Animated.Text entering={FadeIn.duration(180)} style={styles.name}>{name}</Animated.Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
        {imageUrl && !imageFailed && (
          <Animated.View entering={ZoomIn.duration(220)} style={[styles.photoWrap, shadow]}>
            <Image
              source={{ uri: imageUrl }} style={styles.photo} resizeMode="contain"
              onError={() => setImageFailed(true)}
              accessible accessibilityLabel={`Photo du produit ${name}`} accessibilityIgnoresInvertColors
            />
          </Animated.View>
        )}
        <View style={styles.verdictRow} accessible accessibilityRole="header" accessibilityLabel={`${l.word}. ${cause}`}>
          <Animated.View entering={ZoomIn.duration(220)} style={styles.bigIcon}>
            <Icon name={l.icon} size={46} color={color.ink} weight="fill" />
          </Animated.View>
          <View style={{ flex: 1 }}>
            <Animated.Text entering={enter(1)} style={styles.word}>{l.word}</Animated.Text>
            <Animated.Text entering={enter(2)} style={styles.cause}>{cause}</Animated.Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={[styles.card, shadow]}>
          {verdict.reasons.map((r, i) => (
            <Appear key={r.label} index={i + 2} style={[styles.reason, i > 0 && styles.divider]}>
              <View style={[styles.dot, { backgroundColor: LEVELS[r.level].bg }]}>
                <Icon name={LEVELS[r.level].icon} size={20} color={color.ink} weight="bold" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reasonLabel}>{r.label}</Text>
                <Text style={styles.reasonDetail}>{r.detail}</Text>
              </View>
            </Appear>
          ))}
        </View>
        {children}
        <View style={styles.noteRow}>
          <Icon name="info" size={18} color={color.soft} />
          <Text style={styles.note}>{note}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

export function InfoBlock({ title, text, icon = 'leaf' }: { title: string; text: string; icon?: IconName }) {
  return (
    <Appear index={3} style={[styles.info, shadow]}>
      <View style={styles.infoHead}>
        <Icon name={icon} size={20} color={color.ink} weight="duotone" />
        <Text style={styles.infoTitle}>{title}</Text>
      </View>
      <Text style={styles.infoText}>{text}</Text>
    </Appear>
  );
}

const styles = StyleSheet.create({
  // Chevron seul, sans fond : 28 px de large, zone tactile élargie par hitSlop.
  back: { width: 28, height: 44, marginLeft: -4, justifyContent: 'center' },
  hero: { paddingHorizontal: 20, paddingBottom: 36, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 4, marginBottom: 22 },
  // Centre la première ligne du titre (32 px) sur le bouton Retour (44 px).
  heroTitle: { flex: 1, paddingTop: 6 },
  name: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5, color: color.ink },
  subtitle: { fontSize: 16, marginTop: 4, color: color.soft },
  // Carte blanche pleine largeur : les photos ont des fonds et des formats variés.
  photoWrap: { alignSelf: 'stretch', alignItems: 'center', borderRadius: radius.md, backgroundColor: '#FFFFFF', padding: 12, marginTop: -6, marginBottom: 22 },
  photo: { width: '100%', height: 180 },
  verdictRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  bigIcon: { width: 76, height: 76, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 40, lineHeight: 46, fontWeight: '900', letterSpacing: -1.2, color: color.ink },
  cause: { fontSize: 17, lineHeight: 23, fontWeight: '600', marginTop: 2, color: color.ink },
  body: { padding: 20, gap: 18 },
  card: { backgroundColor: color.card, borderRadius: radius.md, paddingHorizontal: 16 },
  reason: { flexDirection: 'row', gap: 12, paddingVertical: 14, alignItems: 'flex-start' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  dot: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  reasonLabel: { fontSize: 17, fontWeight: '700', color: color.ink },
  reasonDetail: { fontSize: 15, lineHeight: 21, color: color.soft, marginTop: 2 },
  info: { backgroundColor: color.card, borderRadius: radius.md, padding: 16, gap: 8 },
  infoHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoTitle: { fontSize: 15, fontWeight: '800', color: color.ink },
  infoText: { fontSize: 15, lineHeight: 22, color: color.ink },
  noteRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  note: { flex: 1, fontSize: 14, lineHeight: 20, color: color.soft },
  message: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, backgroundImage: gradient.header },
  messageBody: { flex: 1, justifyContent: 'center', gap: 12, paddingBottom: 80 },
  messageIcon: { width: 80, height: 80, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  messageTitle: { fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.5, color: color.ink },
  messageText: { fontSize: 16, lineHeight: 23, color: color.ink },
});
