import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { t } from '../i18n';
import { FOOD_SHAPES } from './foodShapes';
import { Icon } from './icons';
import { morphPath, morphPlan, type MorphPlan } from './morph';
import { color, palette } from './theme';

/** What the bowl turns into, at random, each time the animation ends. Add a new one to `FOODS` in scripts/gen-icons.mjs first. */
const FOOD_ICON_LIST: (keyof typeof FOOD_SHAPES)[] = [
  'BowlFoodIcon',
  'FishIcon',
  'AvocadoIcon',
  'CarrotIcon',
  'IceCreamIcon',
  'PizzaIcon',
  'BreadIcon',
  'CheeseIcon',
  'CherriesIcon',
  'BowlSteamIcon',
];
/** Always starts as the bowl, like the app icon and the native splash. */
const FIRST = 'BowlFoodIcon';
const AT_REST: MorphPlan = morphPlan(FOOD_SHAPES[FIRST], FOOD_SHAPES[FIRST]);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The splash image draws the 1024 logo at 85 % around its center (scripts/gen-app-icon.cjs, `fit(0.85)`). */
const FIT = 0.85;
const LOOP = { duration: 650, easing: Easing.inOut(Easing.quad) };
const BREATHE = { duration: 900, easing: Easing.inOut(Easing.sin) };
const MORPH = { duration: 600, easing: Easing.inOut(Easing.cubic) };
const TWINKLE = { duration: 700, easing: Easing.inOut(Easing.sin) };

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
 * The app logo, animated: the glass scans the bowl, the bowl breathes, the sparkle twinkles. After each scan,
 * the bowl morphs into another food.
 * `done` pops the check once. Used by the splash and by every loading state; with `every`, by the home title.
 * Follows the system's Reduce Motion setting (Reanimated's default).
 */
export function LoadingLogo({ size, backdrop, done = false, every, paused = false, label = t('common.loading') }: {
  size: number;
  /** Color right behind the logo: the lens is a disc of it, hiding the bowl under the glass. */
  backdrop: string;
  done?: boolean;
  /** Still logo that plays the animation once every `every` ms, instead of looping. */
  every?: number;
  /** With `every`: no new play, while the logo can't be seen. */
  paused?: boolean;
  /** Read by screen readers; null when a parent already announces the loading. */
  label?: string | null;
}) {
  const L = layout(size);
  const scan = useSharedValue(0);
  const breathe = useSharedValue(0);
  const twinkle = useSharedValue(0);
  const check = useSharedValue(1);

  const still = useReducedMotion();
  const food = useRef<keyof typeof FOOD_SHAPES>(FIRST);
  const plan = useSharedValue(AT_REST);
  const morph = useSharedValue(1);

  useEffect(() => {
    // Without motion, a scan would end at once and foods would flash by: keep the plain logo.
    if (still) return;

    const nextFood = () => {
      const others = FOOD_ICON_LIST.filter((f) => f !== food.current);
      const next = others[Math.floor(Math.random() * others.length)];
      const to = morphPlan(FOOD_SHAPES[food.current], FOOD_SHAPES[next]);
      food.current = next;
      // Both in one step on the UI thread, so the previous food never flashes back.
      scheduleOnUI(() => {
        plan.set(to);
        morph.set(0);
        morph.set(withTiming(1, MORPH));
      });
    };
    const onScanned = () => {
      nextFood();
      if (!every) play();
    };
    const play = () => {
      scan.set(withSequence(withTiming(1, LOOP), withTiming(-1, LOOP), withTiming(0, LOOP, (finished) => {
        if (finished) scheduleOnRN(onScanned);
      })));
    };

    if (every) {
      if (paused) return;
      // A timer rather than a delayed loop: nothing runs between two plays.
      const timer = setInterval(() => {
        play();
        breathe.set(withSequence(withTiming(1, BREATHE), withTiming(0, BREATHE)));
        twinkle.set(withSequence(withTiming(1, TWINKLE), withTiming(0, TWINKLE)));
      }, every);
      // A play already started runs to its end: stopping it could freeze a half-morphed food.
      return () => clearInterval(timer);
    }
    play();
    breathe.set(withRepeat(withTiming(1, BREATHE), -1, true));
    twinkle.set(withRepeat(withTiming(1, TWINKLE), -1, true));
    return () => [scan, breathe, twinkle, morph].forEach((v) => cancelAnimation(v));
  }, [every, paused, still, scan, breathe, twinkle, plan, morph]);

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
  const shape = useAnimatedProps(() => ({ d: morphPath(plan.get(), morph.get()) }));
  const bowl = useAnimatedStyle(() => ({ transform: [{ scale: 1 + breathe.get() * 0.04 }] }));
  const sparkle = useAnimatedStyle(() => {
    const p = twinkle.get();
    // A still logo rests on the full sparkle, as in the app icon.
    return {
      opacity: every ? 1 - p * 0.4 : 0.6 + p * 0.4,
      transform: [{ scale: every ? 1 - p * 0.25 : 0.8 + p * 0.35 }, { rotate: `${p * 45}deg` }],
    };
  });
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: check.get() }] }));

  return (
    <View
      style={{ width: size, height: size }}
      accessible={label !== null} accessibilityRole={label !== null ? 'progressbar' : undefined} accessibilityLabel={label ?? undefined}
    >
      <Animated.View style={[styles.abs, at(L.bowl), bowl]}>
        <Svg width={L.bowl.size} height={L.bowl.size} viewBox="0 0 256 256">
          <AnimatedPath d={FOOD_SHAPES[FIRST].d} fill={color.ink} animatedProps={shape} />
        </Svg>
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
