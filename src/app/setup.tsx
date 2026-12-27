import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HEADER_TOP } from '../components/CompactHeader';
import { CustomAllergies } from '../components/profile/CustomAllergies';
import { Finder } from '../components/profile/Finder';
import { GroupSection } from '../components/profile/GroupSection';
import { color } from '../components/theme';
import { haptic } from '../components/ui';
import { BackButton, titleRow } from '../components/verdict/BackButton';
import { BottomAction } from '../components/welcome/BottomAction';
import type { Profile } from '../domain/verdict';
import { t } from '../i18n';
import { useOnboarding } from '../state/onboarding';
import { DraftProfileProvider, useProfile } from '../state/profile';

/** First setup, with the checkboxes of My profile. */
export default function SetupScreen() {
  const { finish } = useOnboarding();
  // Saved only at the end: a filled profile means the welcome is over, which would close this screen.
  return (
    <DraftProfileProvider>
      <Setup onDone={finish} />
    </DraftProfileProvider>
  );
}

function Setup({ onDone }: { onDone: (profile: Profile) => void }) {
  const insets = useSafeAreaInsets();
  const { profile } = useProfile();
  const count = profile.allergens.length + profile.custom.length;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + HEADER_TOP }]}>
      <StatusBar style="dark" />
      <View style={[titleRow.row, styles.header]}>
        <BackButton />
        <View style={titleRow.title}>
          <Text accessibilityRole="header" style={titleRow.text}>{t('setup.title')}</Text>
          <Text style={titleRow.subtitle}>{t('setup.hint')}</Text>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={styles.content}>
        <Finder />
        {/* Right under the search that adds them, so the new one is seen. */}
        {profile.custom.length > 0 && <CustomAllergies index={0} listOnly />}
        <GroupSection group="allergie" index={1} namesOnly />
        <GroupSection group="fodmap" index={2} />
        {/* The search can check these too: without them here, that choice would be out of sight. */}
        <GroupSection group="intolerance" index={3} />
      </ScrollView>
      <BottomAction
        label={count > 0 ? t('setup.done', { count }) : t('setup.skip')}
        variant={count > 0 ? 'primary' : 'ghost'}
        onPress={() => { haptic.tap(); onDone(profile); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  header: { paddingHorizontal: 20 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24, gap: 18 },
});
