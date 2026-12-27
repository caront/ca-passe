import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import { Icon } from '../components/icons';
import { ClearData } from '../components/profile/ClearData';
import { CustomAllergies } from '../components/profile/CustomAllergies';
import { DataCredits } from '../components/profile/DataCredits';
import { DisplaySettings } from '../components/profile/DisplaySettings';
import { GroupSection } from '../components/profile/GroupSection';
import { ProfileBar } from '../components/profile/ProfileBar';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { list } from '../components/profile/styles';
import { color } from '../components/theme';
import { t } from '../i18n';
import { useProfile } from '../state/profile';

export default function ProfileScreen() {
  const { status } = useProfile();
  return status === 'loading' ? <View style={styles.screen} /> : <Profile />;
}

function Profile() {
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollOffset(scroll);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <Animated.ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 48 }}>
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
          <ClearData />
        </View>
      </Animated.ScrollView>
      <ProfileBar scrollY={scrollY} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 18 },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
});
