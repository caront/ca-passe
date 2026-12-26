import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../icons';
import { color, gradient, radius } from '../theme';
import { Button } from '../ui';
import { BackButton, titleRow } from './BackButton';

/** Loading, error or empty profile: everything that is not a verdict. */
export function MessageScreen({ title, body, busy, icon = 'info', action, inSheet }: {
  title: string; body?: string; busy?: boolean; icon?: IconName; action?: { label: string; onPress: () => void };
  /** Inside a sheet: no status bar inset and no status bar style change. */
  inSheet?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: inSheet ? 24 : insets.top + 8 }]}>
      {!inSheet && <StatusBar style="dark" />}
      <View style={titleRow.row}>
        <BackButton />
        <Text accessibilityRole="header" style={[titleRow.text, titleRow.title]}>{title}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.icon}>
          {busy ? <ActivityIndicator size="large" color={color.ink} /> : <Icon name={icon} size={40} color={color.ink} weight="duotone" />}
        </View>
        {body && <Text style={styles.text}>{body}</Text>}
        {action && <Button label={action.label} onPress={action.onPress} style={{ alignSelf: 'flex-start', marginTop: 8 }} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, backgroundImage: gradient.header },
  body: { flex: 1, justifyContent: 'center', gap: 12, paddingBottom: 80 },
  icon: { width: 80, height: 80, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  text: { fontSize: 16, lineHeight: 23, color: color.ink },
});
