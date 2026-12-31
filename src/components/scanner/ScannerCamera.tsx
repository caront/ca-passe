import { CameraView, type BarcodeType } from 'expo-camera';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { canPickPhoto } from '../../services/album';
import { canReadText } from '../../services/ocr';
import { Icon } from '../icons';
import { LoadingLogo } from '../LoadingLogo';
import { color, radius } from '../theme';
import { haptic, PressableScale } from '../ui';
import { goBack } from '../verdict/BackButton';
import type { useScanner } from './useScanner';

const PRODUCT_CODES: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e'];

type Props = Pick<ReturnType<typeof useScanner>, 'cameraRef' | 'onBarcode' | 'onReady' | 'onFailed' | 'onViewLayout' | 'onFrameLayout' | 'takePhoto' | 'choosePhoto'>
  & { status: 'starting' | 'ready' | 'reading' | 'error' };

/** The camera with its aiming frame, torch, instruction, shutter and album button. */
export function ScannerCamera({ status, cameraRef, onBarcode, onReady, onFailed, onViewLayout, onFrameLayout, takePhoto, choosePhoto }: Props) {
  const insets = useSafeAreaInsets();
  const [torch, setTorch] = useState(false);
  const reading = status === 'reading';
  const error = status === 'error';
  const disabled = reading || status === 'starting';
  const hint = reading ? t('scanner.reading') : error ? t('scanner.nothing') : t(canReadText ? 'scanner.aim' : 'scanner.aimBarcode');

  return (
    <View style={styles.screen} onLayout={(e) => onViewLayout(e.nativeEvent.layout)}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: PRODUCT_CODES }}
        onBarcodeScanned={onBarcode}
        onCameraReady={onReady}
        onMountError={onFailed}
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
      <View pointerEvents="none" onLayout={(e) => onFrameLayout(e.nativeEvent.layout)} style={styles.frame}>
        {reading && <View style={styles.reading}><LoadingLogo size={96} backdrop="#FFFFFF" /></View>}
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <Animated.View key={hint} entering={FadeIn.duration(200)} style={[styles.hintRow, error && styles.hintWarn]}>
          {error && <Icon name="attention" size={20} color={color.ink} weight="bold" />}
          <Text style={[styles.hint, error && { color: color.ink }]} accessibilityLiveRegion="polite">{hint}</Text>
        </Animated.View>
        <View style={styles.buttons}>
          <View style={styles.side}>
            {canPickPhoto && (
              <PressableScale
                onPress={choosePhoto} disabled={reading} accessibilityRole="button" accessibilityLabel={t('scanner.album')}
                accessibilityState={{ disabled: reading }} hitSlop={12} testID="choose-photo" style={[styles.round, reading && { opacity: 0.4 }]}
              >
                <Icon name="album" size={24} color="#FFFFFF" weight="bold" />
              </PressableScale>
            )}
          </View>
          <PressableScale
            onPress={takePhoto} disabled={disabled} accessibilityRole="button" accessibilityLabel={t('scanner.capture')}
            accessibilityState={{ disabled, busy: reading }} testID="take-photo" style={[styles.shutter, disabled && { opacity: 0.4 }]}
          >
            <View style={styles.shutterDot} />
          </PressableScale>
          <View style={styles.side} />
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
  frame: { alignSelf: 'center', marginTop: 'auto', width: '90%', height: 280, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderWidth: 2, borderColor: '#FFFFFF', boxShadow: '0 0 0 2000px rgba(0,0,0,0.6)' },
  reading: { padding: 16, borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  bottom: { marginTop: 'auto', paddingHorizontal: 24, paddingTop: 16, alignItems: 'center', gap: 12 },
  // Equal sides keep the shutter centered.
  buttons: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  side: { flex: 1, alignItems: 'center' },
  shutter: { width: 72, height: 72, borderRadius: radius.pill, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shutterDot: { width: 56, height: 56, borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  // Room for two lines, so the frame doesn't move when the longer warning appears.
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, minHeight: 68, maxWidth: '100%' },
  // White, not a verdict color.
  hintWarn: { backgroundColor: '#FFFFFF' },
  hint: { textAlign: 'center', flexShrink: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '600', lineHeight: 22 },
});
