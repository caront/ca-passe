import { Switch, Text, View } from 'react-native';
import { t } from '../../i18n';
import { useSettings } from '../../state/settings';
import { color, shadow } from '../theme';
import { Appear, haptic, SectionTitle } from '../ui';
import { list } from './styles';

/** Display preferences: where the home screen's search bar sits. Not used for now, like `SearchTopScreen`. */
export function DisplaySettings({ index }: { index: number }) {
  const { settings, set } = useSettings();
  const bottom = settings.searchBar === 'bottom';
  const toggle = (on: boolean) => { haptic.tap(); set({ searchBar: on ? 'bottom' : 'top' }); };
  return (
    <Appear index={index} style={{ gap: 10 }}>
      <SectionTitle icon="settings" title={t('settings.title')} />
      <View style={[list.card, shadow]}>
        <View style={list.row}>
          <View style={{ flex: 1 }}>
            <Text style={list.label}>{t('settings.searchBottom')}</Text>
            <Text style={list.hint}>{t('settings.searchBottomHint')}</Text>
          </View>
          <Switch
            value={bottom} onValueChange={toggle}
            accessibilityLabel={t('settings.searchBottom')} accessibilityHint={t('settings.searchBottomHint')}
            trackColor={{ true: color.ink, false: color.line }} ios_backgroundColor={color.line} thumbColor="#FFFFFF"
          />
        </View>
      </View>
    </Appear>
  );
}
