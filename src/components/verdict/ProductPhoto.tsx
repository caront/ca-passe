import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { radius, shadow } from '../theme';

/** Product photo on a white card; hidden if it fails to load. */
export function ProductPhoto({ uri, name }: { uri: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <View style={[styles.wrap, shadow]}>
      <Image
        source={{ uri }} style={styles.photo} resizeMode="contain"
        onError={() => setFailed(true)}
        accessible accessibilityLabel={t('verdict.photo', { name })} accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Full-width white card: photos come with varied backgrounds and aspect ratios.
  wrap: { alignSelf: 'stretch', alignItems: 'center', borderRadius: radius.md, backgroundColor: '#FFFFFF', padding: 12, marginTop: -6, marginBottom: 22 },
  photo: { width: '100%', height: 180 },
});
