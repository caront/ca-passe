import { Image, StyleSheet, Text, View } from 'react-native';
import { FOOD_BY_ID, foodName } from '../../domain/foods';
import type { HistoryEntry } from '../../domain/history';
import { verdictForFood } from '../../domain/verdict';
import { t } from '../../i18n';
import { useHistory } from '../../state/history';
import { useJudgeableProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, radius, shadow } from '../theme';
import { haptic, PressableScale, VerdictBadge } from '../ui';
import { foodHref, productHref, ZoomLink } from '../ZoomLink';
import { foodIcon, list } from './styles';

const MAX_RECENT = 5;

const keyOf = (e: HistoryEntry) => (e.kind === 'food' ? e.id : e.kind === 'product' ? e.code : `q:${e.text}`);

/** "Recent" section: last foods, products and packaged-product searches. Nothing when history is empty. */
export function RecentList({ onQuery }: { onQuery: (text: string) => void }) {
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
          const row = [list.row, i > 0 && list.divider];
          if (e.kind === 'query') {
            return (
              <PressableScale key={keyOf(e)} scaleTo={0.98} onPress={() => { haptic.tap(); onQuery(e.text); }} accessibilityRole="button" style={row}>
                <View style={list.bubble}><Icon name="search" size={18} color={color.ink} weight="bold" /></View>
                <RowText title={e.text} detail={t('search.packaged')} />
                <Icon name="chevron" size={18} color={color.soft} weight="bold" />
              </PressableScale>
            );
          }
          if (e.kind === 'product') {
            return (
              <ZoomLink
                key={keyOf(e)} href={productHref(e)} onPress={haptic.tap} scaleTo={0.98} style={row}
                hero={e.imageUrl && <Image source={{ uri: e.imageUrl }} style={styles.thumb} resizeMode="contain" />}
              >
                {!e.imageUrl && <View style={list.bubble}><Icon name="package" size={20} color={color.ink} weight="duotone" /></View>}
                <RowText title={e.name} detail={e.brand} />
                {/* No verdict: a product must be re-read from its product page. */}
                <Icon name="chevron" size={18} color={color.soft} weight="bold" />
              </ZoomLink>
            );
          }
          const food = FOOD_BY_ID.get(e.id);
          if (!food) return null;
          return (
            <ZoomLink key={keyOf(e)} href={foodHref(e.id)} onPress={haptic.tap} scaleTo={0.98} style={row}>
              <View style={list.bubble}><Icon name={foodIcon(food.kind)} size={20} color={color.ink} weight="duotone" /></View>
              <RowText title={foodName(food)} />
              {profile ? <VerdictBadge level={verdictForFood(food, profile).level} /> : <Icon name="chevron" size={18} color={color.soft} weight="bold" />}
            </ZoomLink>
          );
        })}
      </View>
    </>
  );
}

function RowText({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={list.rowTitle} numberOfLines={1}>{title}</Text>
      {!!detail && <Text style={list.brand} numberOfLines={1}>{detail}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  clear: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: color.card },
  clearText: { fontSize: 14, fontWeight: '700', color: color.soft },
  thumb: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: color.bg },
});
