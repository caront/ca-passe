import * as Linking from 'expo-linking';
import { StyleSheet, Text, View } from 'react-native';
import { i18n, t } from '../../i18n';
import { Icon } from '../icons';
import { color } from '../theme';
import { list } from './styles';

/** Opens a page of the public repository, at the section in the app's language. */
const open = (page: 'PRIVACY.md' | 'SUPPORT.md') =>
  Linking.openURL(`https://github.com/caront/ca-passe/blob/main/${page}${i18n.locale === 'fr' ? '#fran%C3%A7ais' : '#english'}`);

/** Where the profile is kept, the privacy policy (Apple requires the link inside the app) and the support page. */
export function AboutLinks() {
  return (
    <View style={styles.row}>
      <Icon name="shield" size={18} color={color.soft} weight="duotone" />
      <View style={styles.text}>
        <Text style={list.hint}>{t('profile.privacy')}</Text>
        <Text accessibilityRole="link" style={[list.hint, styles.link]} onPress={() => open('PRIVACY.md')}>
          {t('profile.privacyPolicy')}
        </Text>
        <Text accessibilityRole="link" style={[list.hint, styles.link]} onPress={() => open('SUPPORT.md')}>
          {t('profile.support')}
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
