import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { t } from '../i18n';
import { Icon } from './icons';
import { color, palette } from './theme';

/** The splash image draws the 1024 logo at 85 % around its center (scripts/gen-app-icon.cjs, `fit(0.85)`). */
const FIT = 0.85;
const LOOP = { duration: 650, easing: Easing.inOut(Easing.quad) };

/** Layout of the logo at width `w`, same as scripts/gen-app-icon.cjs. */
function layout(w: number) {
  const px = (n: number) => ((512 + (n - 512) * FIT) / 1024) * w;
  const len = (n: number) => ((n * FIT) / 1024) * w;
  /** Box of a 256-grid icon whose grid point (cx, cy) sits on (x, y) of the 1024 logo, at `scale`. */
  const box = (x: number, y: number, scale: number, cx = 128, cy = 128) =>
    ({ left: px(x - cx * scale), top: px(y - cy * scale), size: len(256 * scale) });
  return {
    bowl: box(440, 610, 2.55, 128, 124),
    glass: box(640, 410, 2.05, 112, 112),
    lens: { x: px(640), y: px(410), r: len(84 * 2.05) },
    check: box(640, 410, 0.98),
    sparkle: box(250, 250, 0.95),
  };
}

/**
 * The app logo, animated: the glass scans the bowl, the bowl breathes, the sparkle twinkles.
 * `done` pops the check once. Used by the splash and by every loading state.
 * Follows the system's Reduce Motion setting (Reanimated's default).
 */
export function LoadingLogo({ size, backdrop, done = false, label = t('common.loading') }: {
  size: number;
  /** Color right behind the logo: the lens is a disc of it, hiding the bowl under the glass. */
  backdrop: string;
  done?: boolean;
  /** Read by screen readers; null when a parent already announces the loading. */
  label?: string | null;
}) {
  const L = layout(size);
  const scan = useSharedValue(0);
  const breathe = useSharedValue(0);
  const twinkle = useSharedValue(0);
  const check = useSharedValue(1);

  useEffect(() => {
    scan.set(withRepeat(withSequence(withTiming(1, LOOP), withTiming(-1, LOOP), withTiming(0, LOOP)), -1));
    breathe.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    twinkle.set(withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [scan, breathe, twinkle]);

  useEffect(() => {
    if (done) check.set(withSequence(withSpring(1.18, { damping: 8 }), withSpring(1)));
  }, [done, check]);

  // Motion scales with the logo: the splash (200 px) moves the glass 10 px.
  const k = size / 200;
  const glass = useAnimatedStyle(() => ({
    transform: [
      { translateX: scan.get() * 10 * k },
      { translateY: -Math.abs(scan.get()) * 6 * k },
      { rotate: `${scan.get() * 8}deg` },
    ],
  }));
  const bowl = useAnimatedStyle(() => ({ transform: [{ scale: 1 + breathe.get() * 0.04 }] }));
  const sparkle = useAnimatedStyle(() => ({
    opacity: 0.6 + twinkle.get() * 0.4,
    transform: [{ scale: 0.8 + twinkle.get() * 0.35 }, { rotate: `${twinkle.get() * 45}deg` }],
  }));
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: check.get() }] }));

  return (
    <View
      style={{ width: size, height: size }}
      accessible={label !== null} accessibilityRole={label !== null ? 'progressbar' : undefined} accessibilityLabel={label ?? undefined}
    >
      <Animated.View style={[styles.abs, at(L.bowl), bowl]}>
        <Icon name="bowl" size={L.bowl.size} color={color.ink} weight="fill" />
      </Animated.View>
      {/* Lens, glass and check move together, pivoting on the lens. */}
      <Animated.View style={[styles.abs, { left: 0, top: 0, width: size, height: size }, glass, { transformOrigin: [L.lens.x, L.lens.y, 0] }]}>
        <View style={[styles.abs, { left: L.lens.x - L.lens.r, top: L.lens.y - L.lens.r, width: L.lens.r * 2, height: L.lens.r * 2, borderRadius: L.lens.r, backgroundColor: backdrop }]} />
        <View style={[styles.abs, at(L.glass)]}>
          <Icon name="search" size={L.glass.size} color={color.ink} weight="bold" />
        </View>
        <Animated.View style={[styles.abs, at(L.check), pop]}>
          <Icon name="ok" size={L.check.size} color={color.ink} weight="fill" />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.abs, at(L.sparkle), sparkle]}>
        <Icon name="sparkle" size={L.sparkle.size} color={palette.cotton} weight="fill" />
      </Animated.View>
    </View>
  );
}

const at = (b: { left: number; top: number; size: number }) => ({ left: b.left, top: b.top, width: b.size, height: b.size });

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});
