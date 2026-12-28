import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/icons';
import { LoadingLogo } from '../components/LoadingLogo';
import { color, palette } from '../components/theme';
import { haptic, VerdictBadge } from '../components/ui';
import { BottomAction } from '../components/welcome/BottomAction';
import type { Level } from '../domain/verdict';
import { t } from '../i18n';

const LEVELS: Level[] = ['non', 'attention', 'confirmer', 'ok'];
/** Texts live under `welcome.<key>` in the language files. */
const POINTS: { key: 'search' | 'scan' | 'answer' | 'label' | 'privacy'; icon: IconName; tone: string }[] = [
  { key: 'search', icon: 'search', tone: palette.blue },
  { key: 'scan', icon: 'camera', tone: palette.cotton },
  { key: 'answer', icon: 'ok', tone: palette.mint },
  { key: 'label', icon: 'attention', tone: palette.oak },
  { key: 'privacy', icon: 'shield', tone: palette.periwinkle },
];

/** First launch, or after erasing everything (see `useOnboarding`): what the app does, and what it can't promise. */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
        <View style={styles.head}>
          <LoadingLogo size={96} backdrop={palette.mint} every={4000} label={null} />
          <Text accessibilityRole="header" style={styles.title}>{t('search.title')}</Text>
          <Text style={styles.intro}>{t('welcome.intro')}</Text>
        </View>
        {POINTS.map((p) => (
          <View key={p.key} style={styles.point}>
            <Icon name={p.icon} size={28} color={color.ink} tone={p.tone} weight="duotone" />
            <View style={styles.pointText}>
              <Text style={styles.pointTitle}>{t(`welcome.${p.key}.title`)}</Text>
              <Text style={styles.text}>{t(`welcome.${p.key}.text`)}</Text>
              {p.key === 'answer' && <View style={styles.badges}>{LEVELS.map((l) => <VerdictBadge key={l} level={l} />)}</View>}
            </View>
          </View>
        ))}
      </ScrollView>
      <BottomAction label={t('welcome.start')} onPress={() => { haptic.tap(); router.push('/setup'); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 16 },
  head: { alignItems: 'center' },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8, color: color.ink },
  intro: { fontSize: 17, lineHeight: 24, textAlign: 'center', color: color.soft, marginTop: 6 },
  point: { flexDirection: 'row', gap: 14 },
  pointText: { flex: 1, gap: 2 },
  pointTitle: { fontSize: 17, lineHeight: 26, fontWeight: '800', color: color.ink },
  text: { fontSize: 15, lineHeight: 21, color: color.soft },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
});
