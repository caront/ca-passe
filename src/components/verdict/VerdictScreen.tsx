import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Verdict } from '../../domain/verdict';
import { Icon } from '../icons';
import { color } from '../theme';
import { haptic } from '../ui';
import { ReasonList } from './ReasonList';
import { VerdictHero } from './VerdictHero';

/** Full verdict page: hero, reasons, extra blocks (`children`), then a caution note. */
export function VerdictScreen({ name, subtitle, imageUrl, verdict, note, children }: {
  name: string; subtitle?: string; imageUrl?: string; verdict: Verdict; note: string; children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  useEffect(() => { haptic.verdict(verdict.level); }, [verdict.level]);

  return (
    <ScrollView style={{ backgroundColor: color.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <StatusBar style="dark" />
      <VerdictHero name={name} subtitle={subtitle} imageUrl={imageUrl} verdict={verdict} />
      <View style={styles.body}>
        <ReasonList reasons={verdict.reasons} />
        {children}
        <View style={styles.noteRow}>
          <Icon name="info" size={18} color={color.soft} />
          <Text style={styles.note}>{note}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 18 },
  noteRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  note: { flex: 1, fontSize: 14, lineHeight: 20, color: color.soft },
});
