import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/icons';
import { color, radius } from '../components/theme';
import { haptic, PressableScale } from '../components/ui';
import { goBack } from '../components/verdict/BackButton';
import { MessageScreen } from '../components/verdict/MessageScreen';
import { normalizeScannedCode } from '../domain/barcode';
import { t } from '../i18n';

const PRODUCT_CODES: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e'];

export default function ScannerScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [rejected, setRejected] = useState(false);
  // The camera reports the same code several times per second: fetch one product per scan (15 products/min limit).
  const done = useRef(false);

  const onScanned = ({ type, data }: BarcodeScanningResult) => {
    if (done.current) return;
    const code = normalizeScannedCode(type, data);
    if (!code) {
      setRejected(true);
      return;
    }
    done.current = true;
    haptic.tap();
    // Close the sheet, then open the product full screen: Back returns to search.
    router.back();
    router.push({ pathname: '/produit/[code]', params: { code } });
  };

  if (!permission) return <MessageScreen inSheet title={t('scanner.opening')} busy />;
  if (!permission.granted) {
    return permission.canAskAgain ? (
      <MessageScreen
        inSheet
        icon="camera"
        title={t('scanner.accessTitle')}
        body={t('scanner.accessBody')}
        action={{ label: t('scanner.allow'), onPress: requestPermission }}
      />
    ) : (
      <MessageScreen
        inSheet
        icon="camera"
        title={t('scanner.deniedTitle')}
        body={t('scanner.deniedBody')}
        action={{ label: t('scanner.openSettings'), onPress: () => Linking.openSettings() }}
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
      <View pointerEvents="none" style={styles.frame} />
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <Animated.View key={rejected ? 'r' : 'i'} entering={FadeIn.duration(200)} style={[styles.hintRow, rejected && styles.hintWarn]}>
          {rejected && <Icon name="attention" size={20} color={color.ink} weight="bold" />}
          <Text style={[styles.hint, rejected && { color: color.ink }]} accessibilityLiveRegion="polite">
            {rejected ? t('scanner.misread') : t('scanner.aim')}
          </Text>
        </Animated.View>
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
  bottom: { marginTop: 'auto', paddingHorizontal: 24, paddingTop: 24, alignItems: 'center' },
  // Room for two lines, so the frame doesn't move when the longer warning appears.
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, minHeight: 68, maxWidth: '100%' },
  // White, not a verdict color.
  hintWarn: { backgroundColor: '#FFFFFF' },
  hint: { flexShrink: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '600', lineHeight: 22 },
});
