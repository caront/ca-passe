import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { Verdict } from '../../domain/verdict';
import { Icon } from '../icons';
import { color, LEVELS, levelWord, shadow } from '../theme';
import { BackButton, titleRow } from './BackButton';
import { HERO_TOP, verdictCause } from './VerdictHero';

/** Scroll distances (px). At `PIN`, the hero's title row is exactly under the bar: the swap can't be seen. */
const PIN = HERO_TOP;
const NAME_END = 48;
const CAUSE_START = 40;
const CAUSE_END = 84;
/** Final size of the name, relative to the hero's title (26 → 17 px). */
const NAME_SCALE = 17 / 26;

/**
 * Slim header that takes over from the hero, driven by the scroll position: the big name shrinks into the bar,
 * then the cause slides in beside it. Scrolling back plays it in reverse.
 */
export function VerdictBar({ name, verdict, scrollY }: { name: string; verdict: Verdict; scrollY: SharedValue<number> }) {
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [pinned, setPinned] = useState(false);
  const l = LEVELS[verdict.level];
  const cause = verdictCause(verdict);

  // Only for touch and screen readers; the visuals follow `scrollY` directly.
  useAnimatedReaction(() => scrollY.get() >= PIN, (now, before) => { if (now !== before) scheduleOnRN(setPinned, now); });

  const bar = useAnimatedStyle(() => ({ opacity: scrollY.get() >= PIN ? 1 : 0 }));
  const edge = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [CAUSE_START, CAUSE_END], [0, 1], Extrapolation.CLAMP) }));
  const title = useAnimatedStyle(() => ({
    transform: [{ scale: still ? NAME_SCALE : interpolate(scrollY.get(), [PIN, NAME_END], [1, NAME_SCALE], Extrapolation.CLAMP) }],
  }));
  const side = useAnimatedStyle(() => {
    const p = interpolate(scrollY.get(), [CAUSE_START, CAUSE_END], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateY: still ? 0 : (1 - p) * 18 }] };
  });

  return (
    <Animated.View
      pointerEvents={pinned ? 'auto' : 'none'}
      accessibilityElementsHidden={!pinned} importantForAccessibility={pinned ? 'auto' : 'no-hide-descendants'}
      style={[styles.bar, { paddingTop: insets.top }, bar]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, shadow, { backgroundColor: l.bg }, edge]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: l.bg }]} />
      <BackButton />
      <View style={styles.nameSlot}>
        <Animated.Text style={[titleRow.text, styles.name, title]} numberOfLines={1}>{name}</Animated.Text>
      </View>
      <Animated.View style={[styles.cause, side]} accessible accessibilityLabel={`${levelWord(verdict.level)}. ${cause}`}>
        <Icon name={l.icon} size={22} color={color.ink} weight="fill" />
        <Text style={styles.causeText} numberOfLines={1}>{cause}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20 },
  nameSlot: { flex: 1, height: 44 },
  // Laid out at full size, so it stays sharp, and wide enough to fill the slot exactly once shrunk.
  name: { position: 'absolute', left: 0, top: 6, width: `${100 / NAME_SCALE}%`, transformOrigin: 'left center' },
  // At most half the bar, so a long list of causes never hides the name.
  cause: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '50%', marginLeft: 6 },
  causeText: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: color.ink },
});
