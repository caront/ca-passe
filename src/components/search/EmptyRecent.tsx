import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { t } from '../../i18n';
import { useSplashGone } from '../../state/splash';
import { color } from '../theme';
import { Appear } from '../ui';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** `length`: length of the path, rounded up. Update it with the drawing, or the stroke stops short or starts late. */
const LINE = { d: 'M66 4C96 20 104 62 74 68C50 72 46 42 66 42C92 42 80 88 42 122', length: 234 };
const HEAD = { d: 'M46 103L41 123L61 121', length: 41 };
const START_MS = 250;
const LINE_MS = 1000;
const HEAD_MS = 220;

/**
 * Fills the home screen while there are no recents: a looping arrow down to the floating search bar.
 * The arrow draws itself each time home is entered. With Reduce Motion, it is simply there.
 */
export function EmptyRecent() {
  const focused = useIsFocused();
  const splashGone = useSplashGone();
  const line = useSharedValue(0);
  const head = useSharedValue(0);
  const play = focused && splashGone;

  useEffect(() => {
    if (!play) return;
    line.set(withDelay(START_MS, withTiming(1, { duration: LINE_MS, easing: Easing.inOut(Easing.cubic) })));
    head.set(withDelay(START_MS + LINE_MS, withTiming(1, { duration: HEAD_MS, easing: Easing.out(Easing.quad) })));
    // Cleared on leaving, not on coming back: a full arrow would show for a moment before being redrawn.
    return () => { line.set(0); head.set(0); };
  }, [play, line, head]);

  return (
    <Appear index={2} style={styles.box}>
      <Text style={styles.text}>{t('search.emptyRecent')}</Text>
      {/* Decorative: the text says it all to a screen reader. */}
      <Svg width={110} height={130} viewBox="0 0 110 130" fill="none" stroke={color.ink} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
        <Stroke {...LINE} drawn={line} />
        <Stroke {...HEAD} drawn={head} />
      </Svg>
    </Appear>
  );
}

/** A path drawn from its start up to `drawn` (0 to 1). */
function Stroke({ d, length, drawn }: { d: string; length: number; drawn: SharedValue<number> }) {
  const props = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - drawn.get()),
    // The round cap would leave a dot where the stroke starts.
    strokeOpacity: drawn.get() > 0 ? 1 : 0,
  }));
  return <AnimatedPath d={d} strokeDasharray={[length, length]} animatedProps={props} />;
}

const styles = StyleSheet.create({
  // Takes the height left, so the arrow ends just above the bar whatever is shown on top.
  box: { flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 10, paddingTop: 24 },
  text: { fontSize: 22, lineHeight: 30, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center', color: color.ink },
});
