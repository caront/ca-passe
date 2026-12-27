import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../icons';
import { LoadingLogo } from '../LoadingLogo';
import { color, gradient, radius } from '../theme';
import { Button } from '../ui';
import { BackButton, titleRow } from './BackButton';
import { ProductPhoto } from './ProductPhoto';

/** Loading, error or empty profile: everything that is not a verdict. */
export function MessageScreen({ title, subtitle, imageUrl, body, busy, icon = 'info', action, inSheet }: {
  title: string; body?: string;
  /** Known product: laid out as in `VerdictHero`, so the photo stays put when the verdict arrives. */
  subtitle?: string; imageUrl?: string;
  busy?: boolean; icon?: IconName; action?: { label: string; onPress: () => void };
  /** Inside a sheet: no status bar inset and no status bar style change. */
  inSheet?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: inSheet ? 24 : insets.top + 8 }]}>
      {!inSheet && <StatusBar style="dark" />}
      <View style={titleRow.row}>
        <BackButton />
        <View style={titleRow.title}>
          <Text accessibilityRole="header" style={titleRow.text}>{title}</Text>
          {subtitle ? <Text style={titleRow.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {imageUrl && <ProductPhoto key={imageUrl} uri={imageUrl} name={title} />}
      <View style={styles.body}>
        {busy ? (
          // Same animation as the splash, on a solid disc: the lens is painted in the backdrop color.
          <View style={[styles.icon, styles.busy]}><LoadingLogo size={120} backdrop={color.card} /></View>
        ) : (
          <View style={styles.icon}><Icon name={icon} size={40} color={color.ink} weight="duotone" /></View>
        )}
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
  busy: { width: 132, height: 132, backgroundColor: color.card },
  text: { fontSize: 16, lineHeight: 23, color: color.ink },
});
