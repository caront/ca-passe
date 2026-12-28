import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { FOOD_BY_ID, foodName } from '../../domain/foods';
import { keyOf } from '../../domain/history';
import { labelSummary } from '../../domain/label';
import { verdictForFood } from '../../domain/verdict';
import { t } from '../../i18n';
import { labelPhoto } from '../../services/labelPhotos';
import { useHistory } from '../../state/history';
import { useJudgeableProfile } from '../../state/profile';
import { Icon } from '../icons';
import { color, palette, radius, shadow } from '../theme';
import { haptic, PressableScale, SectionTitle, VerdictBadge } from '../ui';
import { foodHref, labelHref, productHref, ZoomLink } from '../ZoomLink';
import { foodIcon, list } from './styles';

const MAX_RECENT = 9;

/** "Recent" section: last foods, products, scanned ingredient lists and packaged-product searches. `empty`: shown instead when there are none. */
export function RecentList({ onQuery, empty = null }: { onQuery: (text: string) => void; empty?: ReactNode }) {
  const { history } = useHistory();
  const profile = useJudgeableProfile();
  const recent = history.slice(0, MAX_RECENT);
  if (recent.length === 0) return empty;

  return (
    <>
      <SectionTitle icon="history" title={t('search.recent')} iconcolor={palette.cotton} />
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
          if (e.kind === 'label') {
            const photo = labelPhoto(e.id);
            return (
              <ZoomLink
                key={keyOf(e)} href={labelHref(e.id)} onPress={haptic.tap} scaleTo={0.98} style={row}
                hero={photo && <Image source={{ uri: photo }} style={styles.thumb} resizeMode="contain" />}
              >
                {!photo && <View style={list.bubble}><Icon name="package" size={20} color={color.ink} weight="duotone" /></View>}
                <RowText title={t('label.name')} detail={labelSummary(e.text)} />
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
  thumb: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: color.bg },
});
