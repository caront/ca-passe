import { Alert, StyleSheet, Text } from 'react-native';
import { isProfileEmpty } from '../../domain/verdict';
import { t } from '../../i18n';
import { useHistory } from '../../state/history';
import { useOnboarding } from '../../state/onboarding';
import { useProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, radius } from '../theme';
import { haptic, PressableScale } from '../ui';

/** Erases the checked items, custom allergies and history after a confirmation, then shows the welcome again. */
export function ClearData() {
  const { profile, status } = useProfile();
  const { history } = useHistory();
  const { restart } = useOnboarding();
  // An unreadable profile can still be erased, to start again.
  const empty = status !== 'error' && isProfileEmpty(profile) && history.length === 0;

  const ask = () => {
    haptic.tap();
    Alert.alert(t('clearData.confirmTitle'), t('clearData.confirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('clearData.confirm'), style: 'destructive', onPress: restart },
    ], { cancelable: true });
  };

  return (
    <PressableScale
      testID="clear-data" onPress={ask} disabled={empty}
      accessibilityRole="button" accessibilityState={{ disabled: empty }} style={[styles.button, empty && styles.disabled]}
    >
      <Icon name="trash" size={20} color={color.danger} weight="bold" />
      <Text style={styles.text}>{t('clearData.button')}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, marginTop: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: color.line, backgroundColor: color.card },
  disabled: { opacity: 0.4 },
  text: { fontSize: 16, fontWeight: '700', color: color.danger },
});
