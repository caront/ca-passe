import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Verdict } from '../../domain/verdict';
import { Icon } from '../icons';
import { color } from '../theme';
import { haptic } from '../ui';
import { ReasonList } from './ReasonList';
import { useSheet } from './sheet';
import { VerdictBar } from './VerdictBar';
import { VerdictHero } from './VerdictHero';

/** Full verdict page: hero (shrinks into a slim bar on scroll), reasons, extra blocks (`children`), then a caution note. */
export function VerdictScreen({ name, subtitle, imageUrl, previewUrl, largeImage, verdict, note, children }: {
  name: string; subtitle?: string; imageUrl?: string; previewUrl?: string; largeImage?: boolean; verdict: Verdict; note: string; children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const inSheet = useSheet() !== null;
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollOffset(scroll);
  useEffect(() => { haptic.verdict(verdict.level); }, [verdict.level]);

  return (
    <View style={styles.screen}>
      {!inSheet && <StatusBar style="dark" />}
      <Animated.ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <VerdictHero name={name} subtitle={subtitle} imageUrl={imageUrl} previewUrl={previewUrl} largeImage={largeImage} verdict={verdict} />
        <View style={styles.body}>
          <ReasonList reasons={verdict.reasons} />
          {children}
          <View style={styles.noteRow}>
            <Icon name="info" size={18} color={color.soft} />
            <Text style={styles.note}>{note}</Text>
          </View>
        </View>
      </Animated.ScrollView>
      <VerdictBar name={name} verdict={verdict} scrollY={scrollY} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  body: { padding: 20, gap: 18 },
  noteRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  note: { flex: 1, fontSize: 14, lineHeight: 20, color: color.soft },
});
