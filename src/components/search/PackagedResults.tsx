import { router } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { t } from '../../i18n';
import { isBarcode, type ProductHit } from '../../services/openFoodFacts';
import { LoadingLogo } from '../LoadingLogo';
import { Icon } from '../icons';
import { color, palette, radius, shadow } from '../theme';
import { PressableScale } from '../ui';
import { list } from './styles';

export type Remote = { state: 'idle' } | { state: 'loading' } | { state: 'error'; message: string } | { state: 'done'; hits: ProductHit[] };

/**
 * Below the local matches: the "not in the database" note, the button to search Open Food Facts, and its results.
 * No verdict here: search results carry no allergens, so each product must be opened.
 */
export function PackagedResults({ query, remote, hasFoods, onSearch }: {
  query: string; remote: Remote; hasFoods: boolean; onSearch: () => void;
}) {
  const barcode = isBarcode(query);
  return (
    <>
      {!hasFoods && remote.state === 'idle' && !barcode && (
        <Text style={list.info}>{t('search.notInBase', { query: query.trim() })}</Text>
      )}
      {(remote.state === 'idle' || remote.state === 'error') && (
        <PressableScale onPress={onSearch} accessibilityRole="button" style={styles.remoteButton}>
          <Icon name={barcode ? 'barcode' : 'package'} size={22} color={color.ink} weight="duotone" />
          <Text style={styles.remoteText}>{barcode ? t('search.openBarcode') : t('search.searchPackaged')}</Text>
          <Icon name="chevron" size={18} color={color.ink} weight="bold" />
        </PressableScale>
      )}
      {remote.state === 'loading' && (
        <View style={styles.loading}>
          <LoadingLogo size={48} backdrop={color.bg} label={null} />
          <Text style={list.info}>{t('search.loading')}</Text>
        </View>
      )}
      {remote.state === 'error' && (
        <View style={styles.errorRow}>
          <Icon name="offline" size={20} color={color.danger} weight="bold" />
          <Text style={[list.warn, { flex: 1 }]}>{remote.message}</Text>
        </View>
      )}
      {remote.state === 'done' && (
        <>
          <Text style={list.section}>{t('search.packaged')}</Text>
          {remote.hits.length === 0 && <Text style={list.info}>{t('search.noProduct')}</Text>}
          {remote.hits.length > 0 && (
            <View style={[list.card, shadow]}>
              {remote.hits.map((h, i) => (
                <PressableScale key={h.code} scaleTo={0.98} onPress={() => router.push({ pathname: '/produit/[code]', params: { code: h.code } })} accessibilityRole="button" style={[list.row, i > 0 && list.divider]}>
                  {h.imageUrl
                    ? <Image source={{ uri: h.imageUrl }} style={styles.thumb} resizeMode="contain" />
                    : <View style={[styles.thumb, styles.thumbEmpty]}><Icon name="package" size={20} color={color.soft} /></View>}
                  <View style={{ flex: 1 }}>
                    <Text style={list.rowTitle} numberOfLines={2}>{h.name}</Text>
                    {h.brand !== '' && <Text style={list.brand} numberOfLines={1}>{h.brand}</Text>}
                  </View>
                  <Text style={styles.check}>{t('search.check')}</Text>
                </PressableScale>
              ))}
            </View>
          )}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  remoteButton: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.pill, backgroundColor: palette.periwinkle, paddingHorizontal: 18, minHeight: 54 },
  remoteText: { flex: 1, fontSize: 16, fontWeight: '800', color: color.ink },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  thumb: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: color.bg },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  check: { fontSize: 15, fontWeight: '800', color: color.ink, textDecorationLine: 'underline' },
});
