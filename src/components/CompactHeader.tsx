import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { shadow } from './theme';
import { BackButton, titleRow } from './verdict/BackButton';

/** Space above the screen's own title row (`titleRow`), below the safe area. The screen must use it to line up. */
export const HEADER_TOP = 8;

/** Scroll distances (px). At `PIN`, the screen's title row is exactly under the bar: the swap can't be seen. */
const PIN = HEADER_TOP;
const TITLE_END = 48;
const SIDE_START = 40;
const SIDE_END = 84;
/** Final size of the title, relative to `titleRow.text` (26 → 17 px). */
const TITLE_SCALE = 17 / 26;

/**
 * Slim header that takes over from a screen's title, driven by the scroll position: the big title shrinks into
 * the bar, then `side` slides in beside it. Scrolling back plays it in reverse.
 * Render it after the scroll view; `background` must match what is behind the big title.
 */
export function CompactHeader({ title, background, scrollY, side }: {
  title: string; background: string; scrollY: SharedValue<number>; side?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [pinned, setPinned] = useState(false);

  // Only for touch and screen readers; the visuals follow `scrollY` directly.
  useAnimatedReaction(() => scrollY.get() >= PIN, (now, before) => { if (now !== before) scheduleOnRN(setPinned, now); });

  const barStyle = useAnimatedStyle(() => ({ opacity: scrollY.get() >= PIN ? 1 : 0 }));
  const edgeStyle = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [SIDE_START, SIDE_END], [0, 1], Extrapolation.CLAMP) }));
  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: still ? TITLE_SCALE : interpolate(scrollY.get(), [PIN, TITLE_END], [1, TITLE_SCALE], Extrapolation.CLAMP) }],
  }));
  const sideStyle = useAnimatedStyle(() => {
    const p = interpolate(scrollY.get(), [SIDE_START, SIDE_END], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateY: still ? 0 : (1 - p) * 18 }] };
  });

  return (
    <Animated.View
      pointerEvents={pinned ? 'auto' : 'none'}
      accessibilityElementsHidden={!pinned} importantForAccessibility={pinned ? 'auto' : 'no-hide-descendants'}
      style={[styles.bar, { paddingTop: insets.top }, barStyle]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, shadow, { backgroundColor: background }, edgeStyle]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]} />
      <BackButton />
      <View style={styles.titleSlot}>
        <Animated.Text style={[titleRow.text, styles.title, titleStyle]} numberOfLines={1}>{title}</Animated.Text>
      </View>
      {side && <Animated.View style={[styles.side, sideStyle]}>{side}</Animated.View>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20 },
  titleSlot: { flex: 1, height: 44 },
  // Laid out at full size, so it stays sharp, and wide enough to fill the slot exactly once shrunk.
  title: { position: 'absolute', left: 0, top: 6, width: `${100 / TITLE_SCALE}%`, transformOrigin: 'left center' },
  // At most half the bar, so a long side text never hides the title.
  side: { maxWidth: '50%', marginLeft: 6 },
});
