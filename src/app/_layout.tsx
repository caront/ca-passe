// First: sets the app language before any screen renders.
import '../i18n/device';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../components/AnimatedSplash';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { FoodsProvider } from '../state/foods';
import { HistoryProvider } from '../state/history';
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
                <Stack screenOptions={{ headerShown: false }}>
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
                </Stack>
                <AnimatedSplash />
              </HistoryProvider>
            </ProfileProvider>
          </FoodsProvider>
        </SettingsProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
