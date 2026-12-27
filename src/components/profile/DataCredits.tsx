import * as Linking from 'expo-linking';
import { StyleSheet, Text, View } from 'react-native';
import { t } from '../../i18n';
import { Icon } from '../icons';
import { color } from '../theme';
import { list } from './styles';

const LINKS = {
  off: 'https://world.openfoodfacts.org',
  odbl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  wikidata: 'https://www.wikidata.org',
  foods: 'https://github.com/caront/ca-passe/blob/main/DATA-LICENSE.md',
};

function A({ to, children }: { to: keyof typeof LINKS; children: string }) {
  return (
    <Text accessibilityRole="link" style={styles.link} onPress={() => Linking.openURL(LINKS[to])}>
      {children}
    </Text>
  );
}

/**
 * Required by the Open Database License: credit Open Food Facts, and say where the food database
 * derived from it (assets/foods.db) can be obtained, under the same license.
 */
export function DataCredits() {
  return (
    <View style={styles.box}>
      <View style={styles.titleRow}>
        <Icon name="info" size={18} color={color.soft} weight="duotone" />
        <Text style={[list.hint, styles.title]}>{t('credits.title')}</Text>
      </View>
        <Text style={list.hint}>
          {t('credits.off')} <A to="off">Open Food Facts</A>{t('credits.offLicense')} <A to="odbl">{t('credits.odbl')}</A>.
        </Text>
        <Text style={list.hint}>
          {t('credits.wikidata')} <A to="wikidata">Wikidata</A> (CC0).
        </Text>
        <Text style={list.hint}>
          {t('credits.foods')} <A to="foods">{t('credits.download')}</A>.
        </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontWeight: '700', color: color.ink, marginTop: 0 },
  // Links in ink, underlined: the soft grey alone is too light to show they can be tapped.
  link: { color: color.ink, textDecorationLine: 'underline' },
});
