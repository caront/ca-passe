import * as Linking from 'expo-linking';
import { StyleSheet, Text, View } from 'react-native';
import { i18n, t } from '../../i18n';
import { Icon } from '../icons';
import { color } from '../theme';
import { list } from './styles';

/** PRIVACY.md in the public repository, opened at the section in the app's language. */
const POLICY = 'https://github.com/caront/ca-passe/blob/main/PRIVACY.md';
const policyUrl = () => `${POLICY}${i18n.locale === 'fr' ? '#fran%C3%A7ais' : '#english'}`;

/** Where the profile is kept, and the privacy policy. Apple requires the link inside the app. */
export function PrivacyNote() {
  return (
    <View style={styles.row}>
      <Icon name="shield" size={18} color={color.soft} weight="duotone" />
      <View style={styles.text}>
        <Text style={list.hint}>{t('profile.privacy')}</Text>
        <Text accessibilityRole="link" style={[list.hint, styles.link]} onPress={() => Linking.openURL(policyUrl())}>
          {t('profile.privacyPolicy')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 4 },
  text: { flex: 1, gap: 6 },
  // Same as the links of `DataCredits`.
  link: { color: color.ink, textDecorationLine: 'underline' },
});
