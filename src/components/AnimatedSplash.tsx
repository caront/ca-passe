import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { t } from '../i18n';
import { useProfile } from '../state/profile';
import { Icon } from './icons';
import { color, palette } from './theme';

/** Width of the logo; must match `imageWidth` of the expo-splash-screen plugin in app.json. */
const W = 200;
/** The splash image draws the 1024 logo at 85 % around its center (scripts/gen-app-icon.cjs, `fit(0.85)`). */
const FIT = 0.85;
const px = (n: number) => ((512 + (n - 512) * FIT) / 1024) * W;
const len = (n: number) => ((n * FIT) / 1024) * W;
/** Box of a 256-grid icon whose grid point (cx, cy) sits on (x, y) of the 1024 logo, at `scale`. */
const box = (x: number, y: number, scale: number, cx = 128, cy = 128) =>
  ({ left: px(x - cx * scale), top: px(y - cy * scale), size: len(256 * scale) });

// Same layout as scripts/gen-app-icon.cjs.
const BOWL = box(440, 610, 2.55, 128, 124);
const GLASS = box(640, 410, 2.05, 112, 112);
const LENS = { x: px(640), y: px(410), r: len(84 * 2.05) };
const CHECK = box(640, 410, 0.98);
const SPARKLE = box(250, 250, 0.95);

/** Shown at least this long, so one scan of the magnifying glass is visible. */
const MIN_MS = 1200;
const LOOP = { duration: 650, easing: Easing.inOut(Easing.quad) };

// Called at module load: the native splash must not hide before the overlay below is drawn.
SplashScreen.preventAutoHideAsync();

/**
 * Animated version of the native splash, drawn at the same spot so the switch is invisible.
 * While the profile loads: the glass scans the bowl, the bowl breathes, the sparkle twinkles.
 * Once loaded: the check pops, then everything fades out.
 */
export function AnimatedSplash() {
  const { status } = useProfile();
  const [minElapsed, setMinElapsed] = useState(false);
  const [gone, setGone] = useState(false);
  const ready = status !== 'loading' && minElapsed;

  const scan = useSharedValue(0);
  const breathe = useSharedValue(0);
  const twinkle = useSharedValue(0);
  const check = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    scan.set(withRepeat(withSequence(withTiming(1, LOOP), withTiming(-1, LOOP), withTiming(0, LOOP)), -1));
    breathe.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    twinkle.set(withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }), -1, true));
    const timer = setTimeout(() => setMinElapsed(true), MIN_MS);
    return () => clearTimeout(timer);
  }, [scan, breathe, twinkle]);

  useEffect(() => {
    if (!ready) return;
    check.set(withSequence(withSpring(1.18, { damping: 8 }), withSpring(1)));
    opacity.set(withDelay(350, withTiming(0, { duration: 300 })));
    const timer = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(timer);
  }, [ready, check, opacity]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const glass = useAnimatedStyle(() => ({
    transform: [
      { translateX: scan.get() * 10 },
      { translateY: -Math.abs(scan.get()) * 6 },
      { rotate: `${scan.get() * 8}deg` },
    ],
  }));
  const bowl = useAnimatedStyle(() => ({ transform: [{ scale: 1 + breathe.get() * 0.04 }] }));
  const sparkle = useAnimatedStyle(() => ({
    opacity: 0.6 + twinkle.get() * 0.4,
    transform: [{ scale: 0.8 + twinkle.get() * 0.35 }, { rotate: `${twinkle.get() * 45}deg` }],
  }));
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: check.get() }] }));

  if (gone) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.screen, fade]}
      pointerEvents={ready ? 'none' : 'auto'}
      onLayout={() => SplashScreen.hide()}
      accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}
    >
      <View style={styles.logo}>
        <Animated.View style={[styles.abs, iconBox(BOWL), bowl]}>
          <Icon name="bowl" size={BOWL.size} color={color.ink} weight="fill" />
        </Animated.View>
        {/* Lens, glass and check move together, pivoting on the lens. */}
        <Animated.View style={[styles.abs, styles.fill, glass, { transformOrigin: [LENS.x, LENS.y, 0] }]}>
          <View style={[styles.abs, styles.lens, { left: LENS.x - LENS.r, top: LENS.y - LENS.r, width: LENS.r * 2, height: LENS.r * 2, borderRadius: LENS.r }]} />
          <View style={[styles.abs, iconBox(GLASS)]}>
            <Icon name="search" size={GLASS.size} color={color.ink} weight="bold" />
          </View>
          <Animated.View style={[styles.abs, iconBox(CHECK), pop]}>
            <Icon name="ok" size={CHECK.size} color={color.ink} weight="fill" />
          </Animated.View>
        </Animated.View>
        <Animated.View style={[styles.abs, iconBox(SPARKLE), sparkle]}>
          <Icon name="sparkle" size={SPARKLE.size} color={palette.cotton} weight="fill" />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const iconBox = (b: { left: number; top: number; size: number }) => ({ left: b.left, top: b.top, width: b.size, height: b.size });

const styles = StyleSheet.create({
  // Same background as the native splash (app.json), so the hand-off is seamless.
  screen: { backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  logo: { width: W, height: W },
  abs: { position: 'absolute' },
  fill: { left: 0, top: 0, width: W, height: W },
  lens: { backgroundColor: palette.mint },
});
