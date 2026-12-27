import { t } from '../i18n';
import { allergenHint, allergenName, ALLERGENS, type AllergenId } from './allergens';
import { canon } from './text';
import { foodName } from './foods';
import { searchFoods } from './verdict';

/** A suggested checkbox, with the reason shown under its name. */
export interface Suggestion { id: AllergenId; why: string }

/**
 * Helps fill in the profile: "ail" → Fructanes, "E420" → Sorbitol, "pain" → Blé, Gluten, Fructanes…
 * Searches each item's names, synonyms and keywords, then the food database.
 */
export function suggestAllergens(query: string, limit = 8): Suggestion[] {
  const q = canon(query);
  if (q.length < 2) return [];
  const best = new Map<AllergenId, { rank: number; why: string }>();
  const offer = (id: AllergenId, rank: number, why: string) => {
    const prev = best.get(id);
    if (!prev || rank > prev.rank) best.set(id, { rank, why });
  };
  const starts = (s: string) => {
    const c = canon(s);
    return c === q ? 2 : q.length >= 3 && c.startsWith(q) ? 1 : 0;
  };

  for (const a of ALLERGENS) {
    // "pomme de terre" (potato) is neither fructose nor sorbitol.
    if (q.includes(' ') && a.ignore.some((i) => canon(i).startsWith(q))) continue;
    const name = Math.max(starts(a.label), starts(allergenName(a.id)), ...a.synonyms.map(starts));
    if (name) offer(a.id, 4 + name, allergenHint(a.id) ?? allergenName(a.id));
    for (const k of [...a.keywords, ...(a.weakKeywords ?? [])]) {
      const s = starts(k);
      if (s) offer(a.id, 2 + s, t('suggest.inWord', { word: k }));
    }
  }

  const food = searchFoods(query, 1)[0];
  if (food && Math.max(0, ...[food.name, food.nameEn, ...food.aliases].map(starts)) > 0) {
    food.contains.forEach((id) => offer(id, 2, t('suggest.foodContains', { food: foodName(food) })));
    food.may.forEach((id) => offer(id, 1, t('suggest.foodMay', { food: foodName(food) })));
  }

  return [...best.entries()]
    .sort((a, b) => b[1].rank - a[1].rank || ALLERGENS.findIndex((x) => x.id === a[0]) - ALLERGENS.findIndex((x) => x.id === b[0]))
    .slice(0, limit)
    .map(([id, { why }]) => ({ id, why }));
}
