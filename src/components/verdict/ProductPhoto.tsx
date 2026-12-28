import { Link } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { radius, shadow } from '../theme';

/** Product photo on a white card, where the list thumbnail lands (see `ZoomLink`); hidden if it fails to load. */
export function ProductPhoto({ uri, preview, name, large = false }: {
  uri: string; name: string;
  /** Small photo already loaded by the list, shown until `uri` is ready. */
  preview?: string;
  /** Tall enough to read a photographed label. */
  large?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const height = large ? 240 : 120;
  return (
    <View style={[styles.wrap, shadow]}>
      {preview && preview !== uri && !loaded && <Image source={{ uri: preview }} style={[styles.photo, styles.under, { height }]} resizeMode="contain" accessibilityIgnoresInvertColors />}
      <Image
        source={{ uri }} style={[styles.photo, { height }]} resizeMode="contain"
        onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
        accessible accessibilityLabel={t('verdict.photo', { name })} accessibilityIgnoresInvertColors
      />
      {/* Square like the thumbnail, so the photo keeps its proportions while it grows. */}
      <Link.AppleZoomTarget><View collapsable={false} pointerEvents="none" style={[styles.target, { width: height, height }]} /></Link.AppleZoomTarget>
    </View>
  );
}

const styles = StyleSheet.create({
  // Full-width white card: photos come with varied backgrounds and aspect ratios.
  wrap: { alignSelf: 'stretch', alignItems: 'center', borderRadius: radius.md, backgroundColor: '#FFFFFF', padding: 10, marginBottom: 14 },
  photo: { width: '100%' },
  under: { position: 'absolute', top: 10 },
  target: { position: 'absolute', top: 10 },
});
