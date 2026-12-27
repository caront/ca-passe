import { Image, StyleSheet, Text, View } from 'react-native';
import { FOOD_BY_ID, foodName } from '../../domain/foods';
import type { HistoryEntry } from '../../domain/history';
import { verdictForFood } from '../../domain/verdict';
import { t } from '../../i18n';
import { useHistory } from '../../state/history';
import { useJudgeableProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, palette, radius, shadow } from '../theme';
import { haptic, PressableScale, VerdictBadge } from '../ui';
import { foodLook, list } from './styles';

const MAX_RECENT = 5;

const keyOf = (e: HistoryEntry) => (e.kind === 'food' ? e.id : e.kind === 'product' ? e.code : `q:${e.text}`);

/** "Recent" section: last foods, products and packaged-product searches. Nothing when history is empty. */
export function RecentList({ onOpen }: { onOpen: (entry: HistoryEntry) => void }) {
  const { history, clear } = useHistory();
  const profile = useJudgeableProfile();
  const recent = history.slice(0, MAX_RECENT);
  if (recent.length === 0) return null;

  return (
    <>
      <View style={list.sectionRow}>
        <Icon name="history" size={20} color={color.ink} weight="bold" />
        <Text accessibilityRole="header" style={[list.section, list.sectionFlex]}>{t('search.recent')}</Text>
        <PressableScale onPress={() => { haptic.tap(); clear(); }} accessibilityRole="button" accessibilityLabel={t('search.clearHistory')} hitSlop={10} style={styles.clear}>
          <Text style={styles.clearText}>{t('common.clear')}</Text>
        </PressableScale>
      </View>
      <View style={[list.card, shadow]}>
        {recent.map((e, i) => {
          const food = e.kind === 'food' ? FOOD_BY_ID.get(e.id) : undefined;
          const look = food && foodLook(food.kind);
          return (
            <PressableScale key={keyOf(e)} scaleTo={0.98} onPress={() => { haptic.tap(); onOpen(e); }} accessibilityRole="button" style={[list.row, i > 0 && list.divider]}>
              {e.kind === 'product' ? (
                e.imageUrl
                  ? <Image source={{ uri: e.imageUrl }} style={styles.thumb} resizeMode="contain" />
                  : <View style={[list.bubble, { backgroundColor: palette.blue }]}><Icon name="package" size={20} color={color.ink} weight="duotone" /></View>
              ) : e.kind === 'query' ? (
                <View style={[list.bubble, { backgroundColor: palette.periwinkle }]}><Icon name="search" size={18} color={color.ink} weight="bold" /></View>
              ) : (
                <View style={[list.bubble, { backgroundColor: look?.bg ?? palette.mint }]}>
                  <Icon name={look?.icon ?? 'leaf'} size={20} color={color.ink} weight="duotone" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={list.rowTitle} numberOfLines={1}>{food ? foodName(food) : (e.kind === 'product' ? e.name : e.kind === 'query' ? e.text : '')}</Text>
                {e.kind === 'product' && e.brand !== '' && <Text style={list.brand} numberOfLines={1}>{e.brand}</Text>}
                {e.kind === 'query' && <Text style={list.brand}>{t('search.packaged')}</Text>}
              </View>
              {/* Verdict only for the local database: a product must be re-read from its product page. */}
              {food && profile ? <VerdictBadge level={verdictForFood(food, profile).level} /> : <Icon name="chevron" size={18} color={color.soft} weight="bold" />}
            </PressableScale>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  clear: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: color.card },
  clearText: { fontSize: 14, fontWeight: '700', color: color.soft },
  thumb: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: color.bg },
});
