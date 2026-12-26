import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import type { Level } from '../domain/verdict';
import { Icon, type IconName } from './icons';
import { color, LEVELS, radius, shadow } from './theme';

// Les animations de Reanimated suivent le réglage « Réduire les animations » du téléphone (ReduceMotion.System).

const native = Platform.OS !== 'web';
export const haptic = {
  tap: () => { if (native) Haptics.selectionAsync().catch(() => {}); },
  verdict: (level: Level) => {
    if (!native) return;
    const type = level === 'non' ? Haptics.NotificationFeedbackType.Error
      : level === 'ok' ? Haptics.NotificationFeedbackType.Success
      : Haptics.NotificationFeedbackType.Warning;
    Haptics.notificationAsync(type).catch(() => {});
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 18, stiffness: 320, mass: 0.6 };

/** Pressable qui s'enfonce un peu sous le doigt. */
export function PressableScale({ style, children, scaleTo = 0.97, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; children: ReactNode; scaleTo?: number;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => { scale.set(withSpring(scaleTo, SPRING)); onPressIn?.(e); }}
      onPressOut={(e) => { scale.set(withSpring(1, SPRING)); onPressOut?.(e); }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Entrée courte : 200 ms, décalage de 25 ms par rang, plafonné pour que tout soit là en moins de 350 ms. */
export const enter = (index = 0) => FadeInDown.duration(200).delay(Math.min(index, 6) * 25).withInitialValues({ transform: [{ translateY: 8 }] });

/** Entrée en fondu, décalée selon la position dans la liste. */
export function Appear({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={enter(index)} style={style}>
      {children}
    </Animated.View>
  );
}

export function Button({ label, onPress, icon, variant = 'primary', style }: {
  label: string; onPress: () => void; icon?: IconName; variant?: 'primary' | 'ghost'; style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === 'primary';
  const fg = primary ? '#FFFFFF' : color.ink;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={[styles.button, primary ? styles.primary : styles.ghost, style]}>
      {icon && <Icon name={icon} size={20} color={fg} weight="bold" />}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </PressableScale>
  );
}

/** Case à cocher qui rebondit au changement. */
export function CheckMark({ on }: { on: boolean }) {
  return (
    <View style={styles.check}>
      {on ? (
        <Animated.View key="on" entering={ZoomIn.springify().damping(12).stiffness(260)}>
          <Icon name="checked" size={30} color={color.accent} weight="fill" />
        </Animated.View>
      ) : (
        <Icon name="unchecked" size={30} color={color.soft} weight="regular" />
      )}
    </View>
  );
}

export function VerdictBadge({ level }: { level: Level }) {
  const l = LEVELS[level];
  return (
    <View style={[styles.badge, { backgroundColor: l.bg }]}>
      <Icon name={l.icon} size={16} color={l.fg} weight="bold" />
      <Text style={[styles.badgeText, { color: l.fg }]}>{l.word}</Text>
    </View>
  );
}

/** Champ de recherche arrondi : bordure plus marquée au focus, bouton Effacer, action optionnelle à droite. */
export function SearchField({ value, onChangeText, onSubmit, placeholder, label, right }: {
  value: string; onChangeText: (t: string) => void; onSubmit?: () => void; placeholder: string; label: string; right?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const ring = useAnimatedStyle(() => ({ borderColor: withTiming(focused ? color.ink : color.line, { duration: 160 }) }), [focused]);
  return (
    <Animated.View style={[styles.search, shadow, ring]}>
      <Icon name="search" size={22} color={color.soft} weight="bold" />
      <TextInput
        value={value} onChangeText={onChangeText} onSubmitEditing={onSubmit} placeholder={placeholder} placeholderTextColor={color.soft}
        accessibilityLabel={label} returnKeyType="search" autoCorrect={false} style={styles.searchInput}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      />
      {value.length > 0 && (
        <Animated.View entering={ZoomIn.duration(160)}>
          <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Effacer" hitSlop={12}>
            <Icon name="clear" size={22} color={color.soft} weight="fill" />
          </Pressable>
        </Animated.View>
      )}
      {right}
    </Animated.View>
  );
}

export function SectionTitle({ icon, title, count }: { icon: IconName; title: string; count?: number }) {
  return (
    <View style={styles.section}>
      <Icon name={icon} size={22} color={color.ink} weight="duotone" />
      <Text accessibilityRole="header" style={styles.sectionText}>{title}</Text>
      {count ? <Text style={styles.count}>{count}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.pill, paddingHorizontal: 22, minHeight: 52 },
  primary: { backgroundColor: color.accent },
  ghost: { backgroundColor: color.card, borderWidth: 1.5, borderColor: color.line },
  buttonText: { fontSize: 16, fontWeight: '700' },
  check: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  badgeText: { fontSize: 14, fontWeight: '700' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.card, borderRadius: radius.pill, paddingLeft: 18, paddingRight: 6, minHeight: 58, borderWidth: 1.5 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 17, color: color.ink, paddingVertical: 14 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  sectionText: { flex: 1, fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: color.ink },
  count: { minWidth: 26, textAlign: 'center', overflow: 'hidden', borderRadius: radius.pill, backgroundColor: color.ink, color: '#FFFFFF', fontSize: 13, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3 },
});
