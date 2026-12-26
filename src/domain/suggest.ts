import { ALLERGENS, type AllergenId } from './allergens';
import { canon } from './text';
import { searchFoods } from './verdict';

/** Une case à cocher proposée, avec la raison affichée sous son nom. */
export interface Suggestion { id: AllergenId; why: string }

/**
 * Aide à remplir le profil : « ail » → Fructanes, « E420 » → Sorbitol, « pain » → Blé, Gluten, Fructanes…
 * Cherche dans les noms, synonymes et mots-clés de chaque élément, puis dans la base d'aliments.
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
    // « pomme de terre » n'est ni du fructose ni du sorbitol.
    if (q.includes(' ') && a.ignore.some((i) => canon(i).startsWith(q))) continue;
    const name = Math.max(starts(a.label), ...a.synonyms.map(starts));
    if (name) offer(a.id, 4 + name, a.hint ?? a.label);
    for (const k of [...a.keywords, ...(a.weakKeywords ?? [])]) {
      const s = starts(k);
      if (s) offer(a.id, 2 + s, `Dans « ${k} »`);
    }
  }

  const food = searchFoods(query, 1)[0];
  if (food && starts(food.name) + Math.max(0, ...food.aliases.map(starts)) > 0) {
    food.contains.forEach((id) => offer(id, 2, `${food.name} : en contient`));
    food.may.forEach((id) => offer(id, 1, `${food.name} : selon la portion ou la recette`));
  }

  return [...best.entries()]
    .sort((a, b) => b[1].rank - a[1].rank || ALLERGENS.findIndex((x) => x.id === a[0]) - ALLERGENS.findIndex((x) => x.id === b[0]))
    .slice(0, limit)
    .map(([id, { why }]) => ({ id, why }));
}
