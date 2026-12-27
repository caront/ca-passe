import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { isKnownCustom } from '../../domain/verdict';
import { t } from '../../i18n';
import { useProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, palette, radius, shadow } from '../theme';
import { Appear, enter, haptic, PressableScale, SectionTitle } from '../ui';
import { list } from './styles';

const LAYOUT = LinearTransition.springify().damping(20);

/** Free-text allergies ("kiwi", "agrumes"): input to add one, then the list with a remove button each. `listOnly`: no input, for a screen where `Finder` adds them. */
export function CustomAllergies({ index, listOnly = false }: { index: number; listOnly?: boolean }) {
  const { profile, addCustom, removeCustom } = useProfile();
  const [draft, setDraft] = useState('');
  const add = () => { if (!draft.trim()) return; haptic.tap(); addCustom(draft); setDraft(''); };

  return (
    <Appear index={index} style={{ gap: 10 }}>
      <SectionTitle icon="add" title={t('profile.customTitle')} count={profile.custom.length} iconcolor={palette.periwinkle} />
      {!listOnly && (
        <View style={[styles.addRow, shadow]}>
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} placeholder={t('profile.customPlaceholder')} placeholderTextColor={color.soft} accessibilityLabel={t('profile.customTitle')} returnKeyType="done" style={styles.input} />
          <PressableScale onPress={add} disabled={!draft.trim()} accessibilityRole="button" accessibilityLabel={t('common.add')} style={[styles.addButton, !draft.trim() && { opacity: 0.35 }]}>
            <Icon name="add" size={22} color="#FFFFFF" weight="bold" />
          </PressableScale>
        </View>
      )}
      {profile.custom.length > 0 && (
        <Animated.View layout={LAYOUT} style={[list.card, shadow]}>
          {profile.custom.map((c, i) => (
            <Animated.View key={c} entering={enter()} exiting={FadeOut.duration(160)} layout={LAYOUT} style={[list.row, i > 0 && list.divider]}>
              <View style={{ flex: 1 }}>
                <Text style={list.label}>{c}</Text>
                {!isKnownCustom(c) && <Text style={list.hint}>{t('profile.customUnknown')}</Text>}
              </View>
              <Pressable onPress={() => { haptic.tap(); removeCustom(c); }} accessibilityRole="button" accessibilityLabel={t('profile.remove', { name: c })} hitSlop={12} style={styles.trash}>
                <Icon name="trash" size={20} color={color.ink} weight="bold" />
              </Pressable>
            </Animated.View>
          ))}
        </Animated.View>
      )}
    </Appear>
  );
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.card, borderRadius: radius.pill, paddingLeft: 18, paddingRight: 6, minHeight: 58 },
  input: { flex: 1, minWidth: 0, fontSize: 17, color: color.ink, paddingVertical: 14 },
  addButton: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  trash: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center' },
});
