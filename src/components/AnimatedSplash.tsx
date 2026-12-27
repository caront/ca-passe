import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { t } from '../i18n';
import { useProfile } from '../state/profile';
import { markSplashGone } from '../state/splash';
import { LoadingLogo } from './LoadingLogo';
import { palette } from './theme';

/** Width of the logo; must match `imageWidth` of the expo-splash-screen plugin in app.json. */
const W = 200;
/** Shown at least this long, so one scan of the magnifying glass is visible. */
const MIN_MS = 1200;

// Called at module load: the native splash must not hide before the overlay below is drawn.
SplashScreen.preventAutoHideAsync();

/**
 * Animated version of the native splash, drawn at the same spot so the switch is invisible
 * (logo layout in LoadingLogo, same as scripts/gen-app-icon.cjs). Animates while the profile loads;
 * once loaded, the check pops, then everything fades out.
 */
export function AnimatedSplash() {
  const { status } = useProfile();
  const [minElapsed, setMinElapsed] = useState(false);
  const [gone, setGone] = useState(false);
  const ready = status !== 'loading' && minElapsed;
  const opacity = useSharedValue(1);

  useEffect(() => {
    const timer = setTimeout(() => setMinElapsed(true), MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    opacity.set(withDelay(350, withTiming(0, { duration: 300 })));
    const timer = setTimeout(() => { setGone(true); markSplashGone(); }, 700);
    return () => clearTimeout(timer);
  }, [ready, opacity]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  if (gone) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.screen, fade]}
      pointerEvents={ready ? 'none' : 'auto'}
      onLayout={() => SplashScreen.hide()}
      accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}
    >
      <LoadingLogo size={W} backdrop={palette.mint} done={ready} label={null} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Same background as the native splash (app.json), so the hand-off is seamless.
  screen: { backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
});
