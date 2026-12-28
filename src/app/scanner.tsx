import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/icons';
import { color, radius } from '../components/theme';
import { haptic, PressableScale } from '../components/ui';
import { LoadingLogo } from '../components/LoadingLogo';
import { labelHref } from '../components/ZoomLink';
import { goBack } from '../components/verdict/BackButton';
import { MessageScreen } from '../components/verdict/MessageScreen';
import { ProductView } from '../components/verdict/ProductView';
import { SheetContext } from '../components/verdict/sheet';
import { normalizeScannedCode } from '../domain/barcode';
import { cropToFrame, type Rect } from '../domain/crop';
import { looksLikeIngredients } from '../domain/label';
import { t } from '../i18n';
import { removeFile, saveLabelPhoto } from '../services/labelPhotos';
import { canReadText, readPhoto } from '../services/ocr';
import { useHistory } from '../state/history';

const PRODUCT_CODES: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e'];

type Mode = 'barcode' | 'label';

const IN_SHEET = { onBack: goBack };
const NOT_MEASURED: Rect = { x: 0, y: 0, width: 0, height: 0 };

export default function ScannerScreen() {
  return (
    <SheetContext value={IN_SHEET}>
      <Scanner />
    </SheetContext>
  );
}

function Scanner() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const { record } = useHistory();
  const [torch, setTorch] = useState(false);
  // `mode=label`: opened to read an ingredient list, such as after an unknown barcode.
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'label' ? 'label' : 'barcode');
  /** The last code or photo could not be read. */
  const [rejected, setRejected] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [reading, setReading] = useState(false);
  const camera = useRef<CameraView>(null);
  const closed = useRef(false);
  // Both measured in the screen, which the camera fills: only what is in the frame is read.
  const view = useRef<Rect>(NOT_MEASURED);
  const frame = useRef<Rect>(NOT_MEASURED);
  // The camera reports the same code several times per second: fetch one product per scan (15 products/min limit).
  const done = useRef(false);
  /** Product shown in the sheet, in place of the camera. */
  const [code, setCode] = useState<string | null>(null);
  // Back from a product, the camera may still point at it: ignore its code for a moment.
  const ignored = useRef({ code: '', until: 0 });

  useEffect(() => {
    closed.current = false;
    return () => { closed.current = true; };
  }, []);

  const onScanned = ({ type, data }: BarcodeScanningResult) => {
    if (done.current) return;
    const scanned = normalizeScannedCode(type, data);
    if (!scanned) {
      setRejected(true);
      return;
    }
    if (scanned === ignored.current.code && Date.now() < ignored.current.until) return;
    done.current = true;
    haptic.tap();
    setCode(scanned);
  };

  /** Back to the camera, from a product. */
  const scanAgain = (next: Mode) => {
    ignored.current = { code: code ?? '', until: Date.now() + 2000 };
    done.current = false;
    // The camera and its torch start over.
    setCameraReady(false);
    setTorch(false);
    setRejected(false);
    setMode(next);
    setCode(null);
  };

  const switchTo = (next: Mode) => {
    if (next === mode) return;
    haptic.tap();
    setRejected(false);
    setMode(next);
  };

  const readLabel = async () => {
    if (reading || !camera.current) return;
    haptic.tap();
    setReading(true);
    setRejected(false);
    let read = { text: '', photo: '' };
    try {
      const taken = await camera.current.takePictureAsync({ shutterSound: false });
      read = await readPhoto(taken.uri, cropToFrame(taken, view.current, frame.current));
    } catch {
      // Same message as a photo without a list: try again.
    }
    const { text, photo } = read;
    const usable = looksLikeIngredients(text);
    if (photo && (closed.current || !usable)) removeFile(photo);
    // Closed while reading: don't open a page over another screen.
    if (closed.current) return;
    setReading(false);
    if (!usable) {
      setRejected(true);
      return;
    }
    const id = String(Date.now());
    // The photo goes first: photos without a history entry are deleted.
    saveLabelPhoto(id, photo);
    record({ kind: 'label', id, text });
    router.back();
    router.push(labelHref(id));
  };

  if (!permission) return <MessageScreen title={t('scanner.opening')} busy />;
  if (!permission.granted) {
    return permission.canAskAgain ? (
      <MessageScreen
        icon="camera"
        title={t('scanner.accessTitle')}
        body={t('scanner.accessBody')}
        action={{ label: t('scanner.allow'), onPress: requestPermission }}
      />
    ) : (
      <MessageScreen
        icon="camera"
        title={t('scanner.deniedTitle')}
        body={t('scanner.deniedBody')}
        action={{ label: t('scanner.openSettings'), onPress: () => Linking.openSettings() }}
      />
    );
  }

  if (code) {
    return (
      <SheetContext value={{ onBack: () => scanAgain('barcode') }}>
        <ProductView code={code} onScanLabel={() => scanAgain('label')} />
      </SheetContext>
    );
  }

  const label = mode === 'label';
  const unavailable = label && !canReadText;
  const warn = rejected || unavailable;
  const hint = unavailable ? t('scanner.labelUnavailable')
    : reading ? t('scanner.reading')
    : label ? t(rejected ? 'scanner.noText' : 'scanner.aimLabel')
    : t(rejected ? 'scanner.misread' : 'scanner.aim');

  return (
    <View style={styles.screen} onLayout={(e) => { view.current = e.nativeEvent.layout; }}>
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: PRODUCT_CODES }}
        onBarcodeScanned={label ? undefined : onScanned}
        onCameraReady={() => setCameraReady(true)}
      />
      <View style={styles.top}>
        <PressableScale onPress={goBack} accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} style={styles.round}>
          <Icon name="close" size={24} color="#FFFFFF" weight="bold" />
        </PressableScale>
        <PressableScale
          onPress={() => { haptic.tap(); setTorch((t) => !t); }} accessibilityRole="switch" accessibilityState={{ checked: torch }}
          accessibilityLabel={t('scanner.torch')} hitSlop={12} style={[styles.round, torch && styles.roundOn]}
        >
          <Icon name="torch" size={24} color={torch ? color.ink : '#FFFFFF'} weight={torch ? 'fill' : 'bold'} />
        </PressableScale>
      </View>
      {/* Aiming frame: the view is dimmed around it. */}
      <View pointerEvents="none" onLayout={(e) => { frame.current = e.nativeEvent.layout; }} style={[styles.frame, label && styles.frameLabel]}>
        {reading && <View style={styles.reading}><LoadingLogo size={96} backdrop="#FFFFFF" /></View>}
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <Animated.View key={hint} entering={FadeIn.duration(200)} style={[styles.hintRow, warn && styles.hintWarn]}>
          {warn && <Icon name="attention" size={20} color={color.ink} weight="bold" />}
          <Text style={[styles.hint, warn && { color: color.ink }]} accessibilityLiveRegion="polite">{hint}</Text>
        </Animated.View>
        {/* Always takes its place, so nothing moves between the two modes. */}
        <View style={styles.shutterRow}>
          {label && canReadText && (
            <PressableScale
              onPress={readLabel} disabled={reading || !cameraReady} accessibilityRole="button" accessibilityLabel={t('scanner.capture')}
              accessibilityState={{ disabled: reading || !cameraReady, busy: reading }} testID="read-label" style={[styles.shutter, (reading || !cameraReady) && { opacity: 0.4 }]}
            >
              <View style={styles.shutterDot} />
            </PressableScale>
          )}
        </View>
        <View accessibilityRole="tablist" style={styles.modes}>
          {(['barcode', 'label'] as const).map((m) => (
            <PressableScale
              key={m} onPress={() => switchTo(m)} disabled={reading} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
              testID={`mode-${m}`} style={[styles.mode, mode === m && styles.modeOn]}
            >
              <Text style={[styles.modeText, mode === m && { color: color.ink }]}>{t(m === 'label' ? 'scanner.modeLabel' : 'scanner.modeBarcode')}</Text>
            </PressableScale>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  // Leave room for the sheet grabber. Above the frame's dimming.
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 20, zIndex: 1 },
  round: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: 'rgba(30,27,46,0.55)', alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: '#FFFFFF' },
  // The huge shadow dims everything but the frame; it also keeps the text below readable on any background.
  frame: { alignSelf: 'center', marginTop: 'auto', width: '82%', height: 170, borderRadius: radius.lg, borderWidth: 2, borderColor: '#FFFFFF', boxShadow: '0 0 0 2000px rgba(0,0,0,0.6)' },
  // An ingredient list is taller than a barcode.
  frameLabel: { width: '90%', height: 280, alignItems: 'center', justifyContent: 'center' },
  reading: { padding: 16, borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  bottom: { marginTop: 'auto', paddingHorizontal: 24, paddingTop: 16, alignItems: 'center', gap: 12 },
  shutterRow: { height: 72, justifyContent: 'center' },
  shutter: { width: 72, height: 72, borderRadius: radius.pill, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shutterDot: { width: 56, height: 56, borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  modes: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: 'rgba(30,27,46,0.75)' },
  mode: { minHeight: 44, paddingHorizontal: 18, borderRadius: radius.pill, justifyContent: 'center' },
  modeOn: { backgroundColor: '#FFFFFF' },
  modeText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  // Room for two lines, so the frame doesn't move when the longer warning appears.
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, minHeight: 68, maxWidth: '100%' },
  // White, not a verdict color.
  hintWarn: { backgroundColor: '#FFFFFF' },
  hint: { textAlign: 'center', flexShrink: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '600', lineHeight: 22 },
});
