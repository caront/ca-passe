// First: sets the app language before any screen renders.
import '../i18n/device';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../components/AnimatedSplash';
import { FoodsProvider } from '../state/foods';
import { HistoryProvider } from '../state/history';
import { ProfileProvider } from '../state/profile';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  return (
    <SafeAreaProvider>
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
    </SafeAreaProvider>
  );
}
