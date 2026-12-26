import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/icons';
import { color, gradient, palette, radius, shadow } from '../../components/theme';
import { Appear, CheckMark, enter, haptic, PressableScale, SearchField, SectionTitle } from '../../components/ui';
import { ALLERGEN_BY_ID, ALLERGENS, type Allergen, type AllergenId } from '../../domain/allergens';
import { suggestAllergens } from '../../domain/suggest';
import { isKnownCustom } from '../../domain/verdict';
import { useProfile } from '../../state/profile';

type Group = Allergen['group'];
const GROUPS: Record<Group, { title: string; icon: IconName; tint: string; name: string; hint?: string }> = {
  allergie: { title: 'Allergies', icon: 'shield', tint: palette.cotton, name: 'Allergie' },
  fodmap: { title: 'FODMAP', icon: 'leaf', tint: palette.mint, name: 'FODMAP', hint: 'Intolérances, pas allergies : la quantité compte. « Attention » veut dire que ça dépend de la portion.' },
  intolerance: { title: 'Autres intolérances', icon: 'sparkle', tint: palette.oak, name: 'Intolérance', hint: 'Très variables d’une personne à l’autre. Pour l’histamine, la fraîcheur compte aussi.' },
};
const LAYOUT = LinearTransition.springify().damping(20);

function CheckRow({ id, detail, first }: { id: AllergenId; detail?: string; first: boolean }) {
  const { profile, toggle } = useProfile();
  const a = ALLERGEN_BY_ID[id];
  const on = profile.allergens.includes(id);
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={() => { haptic.tap(); toggle(id); }}
      accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={a.label} accessibilityHint={detail}
      style={[styles.row, !first && styles.divider, on && { backgroundColor: `${GROUPS[a.group].tint}55` }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{a.label}</Text>
        {detail && <Text style={styles.hint}>{detail}</Text>}
      </View>
      <CheckMark on={on} />
    </PressableScale>
  );
}

function GroupSection({ group, index }: { group: Group; index: number }) {
  const { profile } = useProfile();
  const g = GROUPS[group];
  const items = ALLERGENS.filter((a) => a.group === group);
  const count = items.filter((a) => profile.allergens.includes(a.id)).length;
  return (
    <Appear index={index} style={{ gap: 10 }}>
      <SectionTitle icon={g.icon} title={g.title} count={count} />
      {g.hint && <Text style={styles.hint}>{g.hint}</Text>}
      <View style={[styles.card, shadow]}>
        {items.map((a, i) => <CheckRow key={a.id} id={a.id} detail={a.hint} first={i === 0} />)}
      </View>
    </Appear>
  );
}

/** « ail », « E420 », « pain » : propose les cases à cocher qui correspondent. */
function Finder({ onAddCustom }: { onAddCustom: (term: string) => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim();
  const hits = suggestAllergens(q);
  return (
    <View style={{ gap: 10 }}>
      <SearchField value={query} onChangeText={setQuery} placeholder="Ail, pomme, E420, lactose…" label="Chercher quoi cocher" />
      {q.length >= 2 && (
        <Animated.View entering={enter()} exiting={FadeOut.duration(150)} layout={LAYOUT} style={[styles.card, shadow]}>
          {hits.map((h, i) => (
            <Animated.View key={h.id} entering={FadeIn.duration(150).delay(Math.min(i, 6) * 20)} layout={LAYOUT}>
              <CheckRow id={h.id} detail={`${GROUPS[ALLERGEN_BY_ID[h.id].group].name} · ${h.why}`} first={i === 0} />
            </Animated.View>
          ))}
          {hits.length === 0 && <Text style={[styles.hint, styles.empty]}>Rien de connu pour « {q} ».</Text>}
          <PressableScale scaleTo={0.98} onPress={() => { haptic.tap(); onAddCustom(q); setQuery(''); }} accessibilityRole="button" style={[styles.row, styles.divider]}>
            <Icon name="add" size={24} color={color.ink} weight="duotone" />
            <Text style={styles.addCustom}>Ajouter « {q} » comme autre allergie</Text>
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, status, saveFailed, addCustom, removeCustom } = useProfile();
  const [draft, setDraft] = useState('');
  const total = profile.allergens.length + profile.custom.length;

  const add = () => { if (!draft.trim()) return; haptic.tap(); addCustom(draft); setDraft(''); };

  if (status === 'loading') return <View style={styles.screen} />;

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 48 }}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Animated.Text entering={enter(0)} accessibilityRole="header" style={styles.title}>Mon profil</Animated.Text>
        <Animated.Text entering={enter(1)} style={styles.subtitle}>
          {total === 0 ? 'Rien de coché pour l’instant.' : `${total} élément${total > 1 ? 's' : ''} vérifié${total > 1 ? 's' : ''} à chaque recherche.`}
        </Animated.Text>
        {saveFailed && <Text style={styles.warn}>Tes choix n’ont pas pu être enregistrés sur ce téléphone.</Text>}
        <Animated.View entering={enter(2)} style={{ gap: 8 }}>
          <Text style={styles.headerHint}>Pas sûr de quoi cocher ? Cherche un aliment ou un mot de l’étiquette.</Text>
          <Finder onAddCustom={addCustom} />
        </Animated.View>
      </View>

      <View style={styles.content}>
        <GroupSection group="allergie" index={2} />
        <GroupSection group="fodmap" index={3} />
        <GroupSection group="intolerance" index={4} />

        <Appear index={5} style={{ gap: 10 }}>
          <SectionTitle icon="add" title="Autre allergie" count={profile.custom.length} />
          <View style={[styles.addRow, shadow]}>
            <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} placeholder="Kiwi, agrumes, céleri…" placeholderTextColor={color.soft} accessibilityLabel="Autre allergie" returnKeyType="done" style={styles.input} />
            <PressableScale onPress={add} disabled={!draft.trim()} accessibilityRole="button" accessibilityLabel="Ajouter" style={[styles.addButton, !draft.trim() && { opacity: 0.35 }]}>
              <Icon name="add" size={22} color="#FFFFFF" weight="bold" />
            </PressableScale>
          </View>
          {profile.custom.length > 0 && (
            <Animated.View layout={LAYOUT} style={[styles.card, shadow]}>
              {profile.custom.map((c, i) => (
                <Animated.View key={c} entering={enter()} exiting={FadeOut.duration(160)} layout={LAYOUT} style={[styles.row, i > 0 && styles.divider]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>{c}</Text>
                    {!isKnownCustom(c) && <Text style={styles.hint}>Inconnu de la base : l’app ne pourra jamais dire « oui ». Essaie un mot plus simple.</Text>}
                  </View>
                  <Pressable onPress={() => { haptic.tap(); removeCustom(c); }} accessibilityRole="button" accessibilityLabel={`Retirer ${c}`} hitSlop={12} style={styles.trash}>
                    <Icon name="trash" size={20} color={color.ink} weight="bold" />
                  </Pressable>
                </Animated.View>
              ))}
            </Animated.View>
          )}
        </Appear>

        <View style={styles.privacy}>
          <Icon name="shield" size={18} color={color.soft} weight="duotone" />
          <Text style={[styles.hint, { flex: 1 }]}>Ton profil reste sur ce téléphone.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  header: { paddingHorizontal: 20, paddingBottom: 22, gap: 10, backgroundImage: gradient.header, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  title: { fontSize: 40, fontWeight: '900', letterSpacing: -1.5, color: color.ink },
  subtitle: { fontSize: 16, color: color.ink, marginTop: -6, opacity: 0.8 },
  headerHint: { fontSize: 14, lineHeight: 20, color: color.ink, opacity: 0.8 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 18 },
  card: { backgroundColor: color.card, borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 10, paddingHorizontal: 16 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  label: { fontSize: 17, fontWeight: '700', color: color.ink },
  hint: { fontSize: 14, lineHeight: 20, color: color.soft, marginTop: 1 },
  empty: { paddingVertical: 14, paddingHorizontal: 16 },
  addCustom: { flex: 1, fontSize: 16, fontWeight: '800', color: color.ink },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.card, borderRadius: radius.pill, paddingLeft: 18, paddingRight: 6, minHeight: 58 },
  input: { flex: 1, minWidth: 0, fontSize: 17, color: color.ink, paddingVertical: 14 },
  addButton: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  trash: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: color.bg, alignItems: 'center', justifyContent: 'center' },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  warn: { fontSize: 15, lineHeight: 22, color: color.danger, fontWeight: '700' },
});
