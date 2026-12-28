// First: sets the app language before any screen renders.
import '../i18n/device';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../components/AnimatedSplash';
import { color } from '../components/theme';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { FoodsProvider } from '../state/foods';
import { HistoryProvider } from '../state/history';
import { useMarkWelcomed, useOnboarding } from '../state/onboarding';
import { SettingsProvider } from '../state/settings';
import { ProfileProvider } from '../state/profile';

export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <SettingsProvider>
          <FoodsProvider>
            <ProfileProvider>
              <HistoryProvider>
                <Screens />
                <AnimatedSplash />
              </HistoryProvider>
            </ProfileProvider>
          </FoodsProvider>
        </SettingsProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

/** Either the welcome screens or the app: the router leaves screens whose guard turns false. */
function Screens() {
  const { needed } = useOnboarding();
  useMarkWelcomed();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!needed} redirectTo="welcome">
        <Stack.Screen name="index" />
        <Stack.Screen name="allergies" />
        <Stack.Screen name="aliment/[id]" />
        <Stack.Screen name="produit/[code]" />
        <Stack.Screen name="produit/etiquette" />
        <Stack.Screen
          name="scanner"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.8, 1],
            sheetInitialDetentIndex: 0,
            sheetGrabberVisible: true,
            sheetCornerRadius: 24,
          }}
        />
        <Stack.Screen
          name="allergene/[id]"
          options={{ presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, sheetCornerRadius: 24, contentStyle: { backgroundColor: color.card } }}
        />
      </Stack.Protected>
      <Stack.Protected guard={needed} redirectTo="index">
        <Stack.Screen name="welcome" />
        <Stack.Screen name="setup" />
      </Stack.Protected>
    </Stack>
  );
}
