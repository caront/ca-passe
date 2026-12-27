import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/icons';
import { CustomAllergies } from '../components/profile/CustomAllergies';
import { DataCredits } from '../components/profile/DataCredits';
import { DisplaySettings } from '../components/profile/DisplaySettings';
import { GroupSection } from '../components/profile/GroupSection';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { list } from '../components/profile/styles';
import { color } from '../components/theme';
import { t } from '../i18n';
import { useProfile } from '../state/profile';

export default function ProfileScreen() {
  const { status } = useProfile();
  if (status === 'loading') return <View style={styles.screen} />;

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 48 }}>
      <StatusBar style="dark" />
      <ProfileHeader />
      <View style={styles.content}>
        <GroupSection group="allergie" index={2} />
        <GroupSection group="fodmap" index={3} />
        <GroupSection group="intolerance" index={4} />
        <CustomAllergies index={5} />
        <DisplaySettings index={6} />
        <View style={styles.privacy}>
          <Icon name="shield" size={18} color={color.soft} weight="duotone" />
          <Text style={[list.hint, { flex: 1 }]}>{t('profile.privacy')}</Text>
        </View>
        <DataCredits />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 18 },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
});
