import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/icons';
import { color, gradient, palette, radius, shadow } from '../../components/theme';
import { Appear, enter, haptic, PressableScale, SearchField, VerdictBadge } from '../../components/ui';
import { ALLERGEN_BY_ID } from '../../domain/allergens';
import { isProfileEmpty, searchFoods, verdictForFood } from '../../domain/verdict';
import { isBarcode, searchProducts, type ProductHit } from '../../services/openFoodFacts';
import { useProfile } from '../../state/profile';

const EXAMPLES = ['Houmous', 'Poutine', 'Pad thaï', 'Pain', 'Mangue', 'Sushi'];
const CHIP_COLORS = [palette.mint, palette.periwinkle, palette.oak, palette.blue, palette.cotton];
const MAX_CHIPS = 6;

type Remote = { state: 'idle' } | { state: 'loading' } | { state: 'error'; message: string } | { state: 'done'; hits: ProductHit[] };

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { profile, status } = useProfile();
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<Remote>({ state: 'idle' });
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const foods = searchFoods(query);
  const canJudge = status === 'ready' && !isProfileEmpty(profile);
  const mine = [...profile.allergens.map((id) => ALLERGEN_BY_ID[id].label), ...profile.custom];

  const changeQuery = (text: string) => {
    request.current?.abort();
    setQuery(text);
    setRemote({ state: 'idle' });
  };

  const openPackaged = async () => {
    const q = query.trim();
    if (!q) return;
    if (isBarcode(q)) {
      router.push({ pathname: '/produit/[code]', params: { code: q.replace(/\s/g, '') } });
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRemote({ state: 'loading' });
    try {
      const hits = await searchProducts(q, controller.signal);
      if (!controller.signal.aborted) setRemote({ state: 'done', hits });
    } catch (e) {
      if (controller.signal.aborted) return;
      const known = e instanceof Error && /Open Food Facts|Réessaie/.test(e.message);
      setRemote({ state: 'error', message: known ? (e as Error).message : 'Recherche impossible. Vérifie ta connexion et réessaie.' });
    }
  };

  const openScanner = () => { haptic.tap(); router.push('/scanner'); };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Animated.Text entering={enter(0)} accessibilityRole="header" style={styles.title}>Ça passe ?</Animated.Text>
        <Animated.Text entering={enter(1)} style={styles.subtitle}>Un aliment, un plat ou un code-barres.</Animated.Text>
        <Animated.View entering={enter(2)}>
          <SearchField
            value={query} onChangeText={changeQuery} onSubmit={openPackaged}
            placeholder="Aliment, plat ou code-barres" label="Chercher un aliment"
            right={(
              <PressableScale onPress={openScanner} accessibilityRole="button" accessibilityLabel="Scanner un code-barres" hitSlop={8} style={styles.scan}>
                <Icon name="barcode" size={24} color="#FFFFFF" weight="bold" />
              </PressableScale>
            )}
          />
        </Animated.View>

        {status === 'error' && <Text style={styles.warn}>Impossible de lire ton profil enregistré. Choisis de nouveau tes allergies avant de te fier aux réponses.</Text>}
        {status !== 'loading' && isProfileEmpty(profile) ? (
          <Animated.View entering={enter(3)}>
            <PressableScale onPress={() => router.navigate('/allergies')} accessibilityRole="button" style={styles.setup}>
              <View style={styles.setupIcon}><Icon name="shield" size={24} color={color.ink} weight="duotone" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.setupTitle}>Commence par ton profil</Text>
                <Text style={styles.setupText}>Allergies, FODMAP, intolérances</Text>
              </View>
              <Icon name="arrow" size={22} color={color.ink} weight="bold" />
            </PressableScale>
          </Animated.View>
        ) : (
          mine.length > 0 && (
            <Animated.View entering={enter(3)} style={styles.mine} accessible accessibilityLabel={`Vérifié pour : ${mine.join(', ')}`}>
              <Text style={styles.mineLabel}>Vérifié pour</Text>
              {mine.slice(0, MAX_CHIPS).map((m) => <Text key={m} style={styles.mineChip}>{m}</Text>)}
              {mine.length > MAX_CHIPS && <Text style={styles.mineChip}>+{mine.length - MAX_CHIPS}</Text>}
            </Animated.View>
          )
        )}
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.results}>
        {!query.trim() && (
          <>
            <Appear index={3}>
              <PressableScale onPress={openScanner} accessibilityRole="button" style={[styles.scanCard, shadow]}>
                <View style={styles.scanCardIcon}><Icon name="camera" size={28} color={color.ink} weight="duotone" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.scanCardTitle}>Scanner un produit</Text>
                  <Text style={styles.scanCardText}>Vise le code-barres, la fiche s’ouvre toute seule.</Text>
                </View>
                <Icon name="chevron" size={20} color={color.soft} weight="bold" />
              </PressableScale>
            </Appear>
            <Appear index={4}><Text style={styles.section}>Essaie</Text></Appear>
            <View style={styles.examples}>
              {EXAMPLES.map((e, i) => (
                <Appear key={e} index={5 + i}>
                  <PressableScale onPress={() => { haptic.tap(); changeQuery(e); }} accessibilityRole="button" style={[styles.chip, { backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }]}>
                    <Text style={styles.chipText}>{e}</Text>
                  </PressableScale>
                </Appear>
              ))}
            </View>
          </>
        )}

        {foods.length > 0 && (
          <Animated.View layout={LinearTransition.springify().damping(20)} style={[styles.card, shadow]}>
            {foods.map((f, i) => (
              <Appear key={f.id} index={i}>
                <PressableScale scaleTo={0.98} onPress={() => router.push({ pathname: '/aliment/[id]', params: { id: f.id } })} accessibilityRole="button" style={[styles.row, i > 0 && styles.divider]}>
                  <View style={[styles.bubble, { backgroundColor: f.kind === 'recette' ? palette.oak : palette.mint }]}>
                    <Icon name={f.kind === 'recette' ? 'food' : 'leaf'} size={20} color={color.ink} weight="duotone" />
                  </View>
                  <Text style={styles.rowName}>{f.name}</Text>
                  {canJudge && <VerdictBadge level={verdictForFood(f, profile).level} />}
                </PressableScale>
              </Appear>
            ))}
          </Animated.View>
        )}

        {query.trim() !== '' && (
          <>
            {foods.length === 0 && remote.state === 'idle' && !isBarcode(query) && (
              <Appear><Text style={styles.info}>« {query.trim()} » n’est pas dans la base d’aliments courants. Ça ne veut pas dire que c’est sans danger.</Text></Appear>
            )}
            {(remote.state === 'idle' || remote.state === 'error') && (
              <Appear index={Math.min(foods.length, 6)}>
                <PressableScale onPress={openPackaged} accessibilityRole="button" style={styles.remoteButton}>
                  <Icon name={isBarcode(query) ? 'barcode' : 'package'} size={22} color={color.ink} weight="duotone" />
                  <Text style={styles.remoteText}>{isBarcode(query) ? 'Ouvrir ce code-barres' : 'Chercher dans les produits emballés'}</Text>
                  <Icon name="chevron" size={18} color={color.ink} weight="bold" />
                </PressableScale>
              </Appear>
            )}
            {remote.state === 'loading' && (
              <Animated.View entering={FadeIn} style={styles.loading}>
                <ActivityIndicator color={color.ink} />
                <Text style={styles.info}>Recherche dans Open Food Facts…</Text>
              </Animated.View>
            )}
            {remote.state === 'error' && (
              <Animated.View entering={FadeIn} style={styles.errorRow}>
                <Icon name="offline" size={20} color={color.danger} weight="bold" />
                <Text style={[styles.warn, { flex: 1 }]}>{remote.message}</Text>
              </Animated.View>
            )}
            {remote.state === 'done' && (
              <>
                <Appear><Text style={styles.section}>Produits emballés</Text></Appear>
                {remote.hits.length === 0 && <Appear><Text style={styles.info}>Aucun produit trouvé. Essaie la marque ou le code-barres.</Text></Appear>}
                {remote.hits.length > 0 && (
                  <View style={[styles.card, shadow]}>
                    {remote.hits.map((h, i) => (
                      <Appear key={h.code} index={i}>
                        <PressableScale scaleTo={0.98} onPress={() => router.push({ pathname: '/produit/[code]', params: { code: h.code } })} accessibilityRole="button" style={[styles.row, i > 0 && styles.divider]}>
                          {h.imageUrl ? <Image source={{ uri: h.imageUrl }} style={styles.thumb} resizeMode="contain" /> : <View style={[styles.thumb, styles.thumbEmpty]}><Icon name="package" size={20} color={color.soft} /></View>}
                          <View style={{ flex: 1 }}>
                            <Text style={styles.rowName} numberOfLines={2}>{h.name}</Text>
                            {h.brand !== '' && <Text style={styles.brand} numberOfLines={1}>{h.brand}</Text>}
                          </View>
                          <Text style={styles.check}>Vérifier</Text>
                        </PressableScale>
                      </Appear>
                    ))}
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 12, backgroundImage: gradient.header, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  title: { fontSize: 40, fontWeight: '900', letterSpacing: -1.5, color: color.ink },
  subtitle: { fontSize: 16, color: color.ink, marginTop: -8, opacity: 0.8 },
  scan: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  mine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  mineLabel: { fontSize: 14, fontWeight: '700', color: color.ink, marginRight: 2 },
  mineChip: { fontSize: 13, fontWeight: '700', color: color.ink, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: radius.pill, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4 },
  setup: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: radius.md, padding: 12, minHeight: 64 },
  setupIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: palette.periwinkle, alignItems: 'center', justifyContent: 'center' },
  setupTitle: { fontSize: 16, fontWeight: '800', color: color.ink },
  setupText: { fontSize: 14, color: color.soft, marginTop: 1 },
  results: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40, gap: 14 },
  scanCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: color.card, borderRadius: radius.md, padding: 14 },
  scanCardIcon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center' },
  scanCardTitle: { fontSize: 17, fontWeight: '800', color: color.ink },
  scanCardText: { fontSize: 14, lineHeight: 19, color: color.soft, marginTop: 2 },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  chipText: { fontSize: 15, fontWeight: '700', color: color.ink },
  card: { backgroundColor: color.card, borderRadius: radius.md, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  bubble: { width: 38, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  rowName: { flex: 1, fontSize: 17, fontWeight: '700', color: color.ink },
  brand: { fontSize: 14, color: color.soft, marginTop: 2 },
  thumb: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: color.bg },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  check: { fontSize: 15, fontWeight: '800', color: color.ink, textDecorationLine: 'underline' },
  section: { fontSize: 18, fontWeight: '800', color: color.ink, marginTop: 4 },
  info: { fontSize: 15, lineHeight: 22, color: color.soft },
  warn: { fontSize: 15, lineHeight: 22, color: color.danger, fontWeight: '700' },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  remoteButton: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, backgroundColor: palette.periwinkle, paddingHorizontal: 18, minHeight: 54 },
  remoteText: { flex: 1, fontSize: 16, fontWeight: '800', color: color.ink },
});
