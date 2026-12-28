import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { HEADER_TOP } from '../CompactHeader';
import { Icon, type IconName } from '../icons';
import { LoadingLogo } from '../LoadingLogo';
import { color, radius } from '../theme';
import { Button } from '../ui';
import { BackButton, titleRow } from './BackButton';
import { ProductPhoto } from './ProductPhoto';
import { useSheet, useTopInset } from './sheet';

type Action = { label: string; onPress: () => void };

/** Loading, error or empty profile: everything that is not a verdict. Neutral: only verdicts are colored. */
export function MessageScreen({ title, subtitle, imageUrl, body, busy, icon = 'info', action, secondary }: {
  title: string; body?: string;
  /** Known product: laid out as in `VerdictHero`, so the photo stays put when the verdict arrives. */
  subtitle?: string; imageUrl?: string;
  busy?: boolean; icon?: IconName; action?: Action;
  /** Quieter button under `action`. */
  secondary?: Action;
}) {
  const top = useTopInset();
  const inSheet = useSheet() !== null;
  return (
    <View style={[styles.screen, { paddingTop: top + HEADER_TOP }]}>
      {!inSheet && <StatusBar style="dark" />}
      <View style={titleRow.row}>
        <BackButton />
        <View style={titleRow.title}>
          <Text accessibilityRole="header" style={titleRow.text}>{title}</Text>
          {subtitle ? <Text style={titleRow.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {imageUrl && <ProductPhoto key={imageUrl} uri={imageUrl} name={title} />}
      {busy ? (
        // Centered on the whole screen, so it stays put whether or not there is a photo.
        <View pointerEvents="none" style={styles.busy}><LoadingLogo size={112} backdrop={color.bg} /></View>
      ) : (
        <View style={styles.body}>
          <View style={styles.icon}><Icon name={icon} size={40} color={color.ink} weight="duotone" /></View>
          {body && <Text style={styles.text}>{body}</Text>}
          {action && <Button label={action.label} onPress={action.onPress} style={{ alignSelf: 'flex-start', marginTop: 8 }} />}
          {secondary && <Button variant="ghost" label={secondary.label} onPress={secondary.onPress} style={{ alignSelf: 'flex-start' }} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20 },
  body: { flex: 1, justifyContent: 'center', gap: 12, paddingBottom: 80 },
  icon: { width: 80, height: 80, borderRadius: radius.pill, backgroundColor: color.line, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  busy: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 16, lineHeight: 23, color: color.ink },
});
