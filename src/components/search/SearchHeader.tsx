import { router, useIsFocused } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isProfileEmpty } from '../../domain/verdict';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { Icon } from '../icons';
import { LoadingLogo } from '../LoadingLogo';
import { color, palette, radius } from '../theme';
import { enter, haptic, PressableScale } from '../ui';
import { SearchBar } from './SearchBar';
import { list } from './styles';

const LOGO_EVERY_MS = 10_000;

/**
 * Header: logo and title, search field with scan button (unless docked at the bottom: pass `search` = null),
 * then the profile call to action while nothing is checked.
 */
export function SearchHeader({ search }: { search: Parameters<typeof SearchBar>[0] | null }) {
  const insets = useSafeAreaInsets();
  const { profile, status } = useProfile();
  // Home stays mounted under the other screens.
  const focused = useIsFocused();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      <View style={styles.titleRow}>
        {/* Decorative: the title next to it already says the app's name. */}
        <View style={styles.logo}><LoadingLogo size={68} backdrop={palette.mint} every={LOGO_EVERY_MS} paused={!focused} label={null} /></View>
        <Animated.Text entering={enter(0)} accessibilityRole="header" style={styles.title}>{t('search.title')}</Animated.Text>
        {/* Profile and settings: the only way there now that there is no tab bar. */}
        <PressableScale
          onPress={() => { haptic.tap(); router.push('/allergies'); }}
          accessibilityRole="button" accessibilityLabel={t('search.settingsButton')} hitSlop={8} style={styles.settings}
        >
          <Icon name="settings" size={24} color={color.ink} weight="duotone" tone={palette.mint} />
        </PressableScale>
      </View>
      {search && <Animated.View entering={enter(2)}><SearchBar {...search} /></Animated.View>}

      {status === 'error' && <Text style={list.warn}>{t('search.profileError')}</Text>}
      {status !== 'loading' && isProfileEmpty(profile) && (
        <Animated.View entering={enter(3)}>
          <PressableScale onPress={() => router.push('/allergies')} accessibilityRole="button" style={styles.setup}>
            <View style={styles.setupIcon}><Icon name="shield" size={24} color={color.ink} weight="duotone" /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.setupTitle}>{t('search.setupTitle')}</Text>
              <Text style={styles.setupText}>{t('search.setupText')}</Text>
            </View>
            <Icon name="arrow" size={22} color={color.ink} weight="bold" />
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 4, gap: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  // The logo has about 19 % of empty space around the drawing: negative margins take it back.
  logo: { width: 68, height: 68, marginLeft: -13, marginRight: -14, marginVertical: -12 },
  title: { flex: 1, fontSize: 32, fontWeight: '800', letterSpacing: -0.8, color: color.ink },
  settings: { width: 46, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  setup: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, borderRadius: radius.md, padding: 12, minHeight: 64 },
  setupIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: color.line, alignItems: 'center', justifyContent: 'center' },
  setupTitle: { fontSize: 16, fontWeight: '800', color: color.ink },
  setupText: { fontSize: 14, color: color.soft, marginTop: 1 },
});
