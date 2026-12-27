import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { allergenName } from '../../domain/allergens';
import { isProfileEmpty } from '../../domain/verdict';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, palette, radius } from '../theme';
import { enter, haptic, PressableScale } from '../ui';
import { SearchBar } from './SearchBar';
import { list } from './styles';

const MAX_CHIPS = 6;

/**
 * Header: title, search field with scan button (unless docked at the bottom: pass `search` = null),
 * then the profile call to action or what is checked.
 */
export function SearchHeader({ search }: { search: Parameters<typeof SearchBar>[0] | null }) {
  const insets = useSafeAreaInsets();
  const { profile, status } = useProfile();
  const mine = [...profile.allergens.map(allergenName), ...profile.custom];
  const [expanded, setExpanded] = useState(false);
  const overflow = mine.length > MAX_CHIPS;
  const shown = expanded || !overflow ? mine : mine.slice(0, MAX_CHIPS);

  return (
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      <View style={styles.titleRow}>
        <Animated.Text entering={enter(0)} accessibilityRole="header" style={styles.title}>{t('search.title')}</Animated.Text>
        {/* Profile and settings: the only way there now that there is no tab bar. */}
        <PressableScale
          onPress={() => { haptic.tap(); router.push('/allergies'); }}
          accessibilityRole="button" accessibilityLabel={t('search.settingsButton')} hitSlop={8} style={styles.settings}
        >
          <Icon name="settings" size={24} color={color.ink} weight="bold" />
        </PressableScale>
      </View>
      <Animated.Text entering={enter(1)} style={styles.subtitle}>{t('search.subtitle')}</Animated.Text>
      {search && <Animated.View entering={enter(2)}><SearchBar {...search} /></Animated.View>}

      {status === 'error' && <Text style={list.warn}>{t('search.profileError')}</Text>}
      {status !== 'loading' && isProfileEmpty(profile) ? (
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
      ) : (
        mine.length > 0 && (
          <Animated.View entering={enter(3)}>
            {/* Tappable only when some chips are hidden: shows them all, then folds back. */}
            <Pressable
              disabled={!overflow}
              onPress={() => { haptic.tap(); setExpanded((e) => !e); }}
              accessible accessibilityRole={overflow ? 'button' : undefined} accessibilityState={overflow ? { expanded } : undefined}
              accessibilityLabel={t('search.checkedForLabel', { list: mine.join(', ') })}
              accessibilityHint={overflow ? t(expanded ? 'search.showLess' : 'search.showAll') : undefined}
              style={styles.mine}
            >
              <Text style={styles.mineLabel}>{t('search.checkedFor')}</Text>
              {shown.map((m) => <Text key={m} style={styles.mineChip}>{m}</Text>)}
              {overflow && <Text style={[styles.mineChip, styles.moreChip]}>{expanded ? t('search.showLess') : `+${mine.length - MAX_CHIPS}`}</Text>}
            </Pressable>
          </Animated.View>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 12, backgroundColor: palette.blue, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1, fontSize: 40, fontWeight: '900', letterSpacing: -1.5, color: color.ink },
  settings: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  subtitle: { fontSize: 16, color: color.ink, marginTop: -8, opacity: 0.8 },
  mine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  mineLabel: { fontSize: 14, fontWeight: '700', color: color.ink, marginRight: 2 },
  mineChip: { fontSize: 13, fontWeight: '700', color: color.ink, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: radius.pill, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4 },
  moreChip: { backgroundColor: color.ink, color: '#FFFFFF' },
  setup: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: radius.md, padding: 12, minHeight: 64 },
  setupIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: palette.periwinkle, alignItems: 'center', justifyContent: 'center' },
  setupTitle: { fontSize: 16, fontWeight: '800', color: color.ink },
  setupText: { fontSize: 14, color: color.soft, marginTop: 1 },
});
