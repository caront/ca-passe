import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from 'expo-camera';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/icons';
import { palette, radius } from '../components/theme';
import { haptic, PressableScale } from '../components/ui';
import { goBack, MessageScreen } from '../components/VerdictScreen';
import { normalizeScannedCode } from '../domain/barcode';

const PRODUCT_CODES: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e'];
const FRAME_H = 170;

/** Cadre de visée : quatre coins et une ligne qui balaie. */
function Viewfinder({ found }: { found: boolean }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.set(withRepeat(withSequence(
      withTiming(FRAME_H - 4, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
      withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
    ), -1));
  }, [y]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const tint = found ? palette.mint : '#FFFFFF';
  return (
    <Animated.View entering={ZoomIn.springify().damping(16)} style={styles.frame} pointerEvents="none">
      {(['tl', 'tr', 'bl', 'br'] as const).map((c) => <View key={c} style={[styles.corner, styles[c], { borderColor: tint }]} />)}
      {!found && <Animated.View style={[styles.line, line]} />}
    </Animated.View>
  );
}

export default function ScannerScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [found, setFound] = useState(false);
  // La caméra signale le même code plusieurs fois par seconde : une seule fiche par scan (15 fiches/min).
  const done = useRef(false);

  const onScanned = ({ type, data }: BarcodeScanningResult) => {
    if (done.current) return;
    const code = normalizeScannedCode(type, data);
    if (!code) {
      setRejected(true);
      return;
    }
    done.current = true;
    setFound(true);
    haptic.tap();
    // Ferme le tiroir, puis ouvre la fiche en plein écran : Retour ramène à la recherche.
    router.back();
    router.push({ pathname: '/produit/[code]', params: { code } });
  };

  if (!permission) return <MessageScreen inSheet title="Ouverture de la caméra…" busy />;
  if (!permission.granted) {
    return permission.canAskAgain ? (
      <MessageScreen
        inSheet
        icon="camera"
        title="Accès à la caméra"
        body="La caméra sert seulement à lire le code-barres. Aucune photo n’est prise ni gardée."
        action={{ label: 'Autoriser la caméra', onPress: requestPermission }}
      />
    ) : (
      <MessageScreen
        inSheet
        icon="camera"
        title="Caméra refusée"
        body="Autorise la caméra dans les réglages, ou tape le code-barres dans la recherche."
        action={{ label: 'Ouvrir les réglages', onPress: () => Linking.openSettings() }}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: PRODUCT_CODES }}
        onBarcodeScanned={onScanned}
      />
      <View style={styles.top}>
        <PressableScale onPress={goBack} accessibilityRole="button" accessibilityLabel="Fermer" hitSlop={12} style={styles.round}>
          <Icon name="close" size={24} color="#FFFFFF" weight="bold" />
        </PressableScale>
        <PressableScale
          onPress={() => { haptic.tap(); setTorch((t) => !t); }} accessibilityRole="switch" accessibilityState={{ checked: torch }}
          accessibilityLabel="Lampe" hitSlop={12} style={[styles.round, torch && styles.roundOn]}
        >
          <Icon name="torch" size={24} color={torch ? '#1E1B2E' : '#FFFFFF'} weight={torch ? 'fill' : 'bold'} />
        </PressableScale>
      </View>
      <Viewfinder found={found} />
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <Animated.View key={rejected ? 'r' : 'i'} entering={FadeIn.duration(200)} style={[styles.hintPill, rejected && styles.hintWarn]}>
          <Icon name={rejected ? 'attention' : 'barcode'} size={20} color={rejected ? '#1E1B2E' : '#FFFFFF'} weight="bold" />
          <Text style={[styles.hint, rejected && { color: '#1E1B2E' }]} accessibilityLiveRegion="polite">
            {rejected ? 'Code mal lu. Rapproche-toi ou tiens le produit bien droit.' : 'Vise le code-barres du produit.'}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  // Laisse la place à la poignée du tiroir.
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 20 },
  round: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: 'rgba(30,27,46,0.55)', alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: palette.oak },
  frame: { alignSelf: 'center', marginTop: 'auto', width: '82%', height: FRAME_H },
  corner: { position: 'absolute', width: 36, height: 36, borderWidth: 0 },
  tl: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: radius.md },
  tr: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: radius.md },
  bl: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: radius.md },
  br: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: radius.md },
  line: { position: 'absolute', left: 14, right: 14, height: 3, borderRadius: 2, backgroundColor: palette.cotton, boxShadow: `0 0 12px ${palette.cotton}` },
  bottom: { marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24, alignItems: 'center' },
  hintPill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(30,27,46,0.7)', borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, maxWidth: '100%' },
  hintWarn: { backgroundColor: palette.oak },
  hint: { flexShrink: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '700', lineHeight: 22 },
});
