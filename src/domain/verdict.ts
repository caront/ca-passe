import { ALLERGENS, ALLERGEN_BY_ID, type AllergenId } from './allergens';
import { FOODS, type Food } from './foods';
import { canon, dropPhrases, includesPhrase } from './text';

/**
 * Règle d'or : l'absence d'information n'est jamais un « oui ».
 * non > attention > confirmer > ok
 */
export type Level = 'non' | 'attention' | 'confirmer' | 'ok';

export interface Reason { level: Level; label: string; detail: string }
export interface Verdict { level: Level; reasons: Reason[] }

export interface Profile {
  allergens: AllergenId[];
  /** Allergies hors liste (« kiwi », « agrumes »…), en texte libre. */
  custom: string[];
}

export interface Product {
  code: string;
  name: string;
  brand: string;
  imageUrl?: string;
  allergensTags: string[];
  tracesTags: string[];
  ingredientsFr: string;
  ingredientsEn: string;
  /** Liste d'ingrédients dans la langue d'origine, si ce n'est ni le français ni l'anglais. */
  ingredientsOther: string;
  soldInCanada: boolean;
}

const RANK: Record<Level, number> = { non: 3, attention: 2, confirmer: 1, ok: 0 };

export const isProfileEmpty = (p: Profile) => p.allergens.length === 0 && p.custom.length === 0;

function conclude(reasons: Reason[]): Verdict {
  const sorted = [...reasons].sort((a, b) => RANK[b.level] - RANK[a.level]);
  return { level: sorted[0]?.level ?? 'ok', reasons: sorted };
}

// --- Allergies personnalisées ------------------------------------------------

/** « pomme » ne doit pas bloquer la pomme de terre. */
const CUSTOM_IGNORE: Record<string, string[]> = {
  pomme: ['pomme de terre'],
  patate: ['patate douce'],
  melon: ["melon d'eau"],
  citron: ['citron vert'],
  poi: ['pois chiche'],
};

function customInText(term: string, text: string): boolean {
  return includesPhrase(dropPhrases(canon(text), CUSTOM_IGNORE[canon(term)] ?? []), term);
}

function foodMatchesCustom(food: Food, term: string): boolean {
  return [food.name, ...food.aliases, ...food.families].some((s) => customInText(term, s));
}

/** Aliments bruts désignés par un terme : « agrumes » → orange, citron, lime… */
const membersOf = (term: string) => FOODS.filter((f) => f.kind === 'nature' && foodMatchesCustom(f, term));

/** Un terme que la base ne connaît pas ne pourra jamais donner un « oui ». */
export const isKnownCustom = (term: string) => membersOf(term).length > 0;

function customTerms(term: string): string[] {
  return [term, ...membersOf(term).flatMap((f) => [f.name, ...f.aliases])];
}

/**
 * Allergènes prioritaires auxquels appartient un terme : « cajou » → noix, « saumon » → poisson.
 * Sert à avertir pour la pistache quand on évite le cajou (contact fréquent, réactions croisées possibles).
 */
const relatedAllergens = (term: string): AllergenId[] =>
  [...new Set(membersOf(term).flatMap((f) => f.contains))].filter((id) => ALLERGEN_BY_ID[id].group === 'allergie');

/** « cacahuète » → Arachide ; « fruits de mer » → Crustacés + Mollusques. */
export function findStandard(term: string): AllergenId[] {
  const t = canon(term);
  return ALLERGENS.filter((a) => a.synonyms.some((s) => canon(s) === t)).map((a) => a.id);
}

// --- Aliments de la base locale ----------------------------------------------

export function verdictForFood(food: Food, profile: Profile): Verdict {
  const recipe = food.kind === 'recette';
  const unsure = 'Pas dans la recette habituelle, mais elle varie. Demande la liste des ingrédients.';

  const standard = profile.allergens.map((id): Reason => {
    const { label, group } = ALLERGEN_BY_ID[id];
    if (group !== 'allergie') {
      const varies = group === 'fodmap' ? 'Selon la portion : une petite quantité passe souvent.' : 'Variable selon la portion, la maturité ou la fraîcheur.';
      if (food.contains.includes(id)) return { level: 'non', label, detail: recipe ? 'Source habituelle dans cette recette.' : 'Riche à une portion habituelle.' };
      if (food.may.includes(id)) return { level: 'attention', label, detail: recipe ? 'Possible selon la recette ou la marque.' : varies };
      return recipe ? { level: 'confirmer', label, detail: unsure } : { level: 'ok', label, detail: 'Faible à une portion habituelle.' };
    }
    if (food.contains.includes(id)) return { level: 'non', label, detail: recipe ? 'Présent dans la recette habituelle.' : 'Présent dans cet aliment.' };
    if (food.may.includes(id)) return { level: 'attention', label, detail: recipe ? 'Fréquent selon la recette ou la marque.' : 'Contact ou ajout possible à la transformation.' };
    return recipe ? { level: 'confirmer', label, detail: unsure } : { level: 'ok', label, detail: 'Pas dans cet aliment nature.' };
  });

  const custom = profile.custom.map((label): Reason => {
    if (foodMatchesCustom(food, label)) return { level: 'non', label, detail: 'Correspond à cet aliment.' };
    if (customTerms(label).some((t) => customInText(t, food.base))) return { level: 'non', label, detail: 'Présent dans la recette habituelle.' };
    const related = relatedAllergens(label).find((id) => food.contains.includes(id) || food.may.includes(id));
    if (related) return { level: 'attention', label, detail: `Même famille possible (${ALLERGEN_BY_ID[related].label}) : vérifie lequel exactement.` };
    if (recipe) return { level: 'confirmer', label, detail: unsure };
    return isKnownCustom(label)
      ? { level: 'ok', label, detail: 'Pas dans cet aliment nature.' }
      : { level: 'confirmer', label, detail: `L’app ne connaît pas « ${label} » : elle ne peut pas confirmer.` };
  });

  return conclude([...standard, ...custom]);
}

// --- Produits emballés (Open Food Facts) -------------------------------------

const TRACES = /(peut contenir|peuvent contenir|may contain|traces?\b|présence éventuelle)[^.]*/gi;

function splitTraces(text: string) {
  return { main: canon(text.replace(TRACES, ' . ')), traces: canon((text.match(TRACES) ?? []).join(' . ')) };
}

export function verdictForProduct(product: Product, profile: Profile): Verdict {
  const fr = splitTraces(product.ingredientsFr);
  const en = splitTraces(product.ingredientsEn);
  const main = `${fr.main} # ${en.main}`;
  const traces = `${fr.traces} # ${en.traces}`;
  const readable = Boolean(product.ingredientsFr.trim() || product.ingredientsEn.trim());
  const missing = product.ingredientsOther
    ? 'Liste d’ingrédients dans une langue que l’app ne lit pas.'
    : 'Aucune liste d’ingrédients sur la fiche.';

  const judge = (id: AllergenId): Reason => {
    const a = ALLERGEN_BY_ID[id];
    const found = (text: string) => {
      const cleaned = dropPhrases(text, a.ignore);
      return a.keywords.find((k) => includesPhrase(cleaned, k));
    };
    const hasTag = (tags: string[]) => a.offTags.some((t) => tags.includes(t));

    const intolerance = a.group !== 'allergie';

    const word = found(main);
    if (hasTag(product.allergensTags)) return { level: 'non', label: a.label, detail: 'Déclaré dans les allergènes du produit.' };
    if (word) return { level: 'non', label: a.label, detail: intolerance ? `« ${word} » apparaît dans les ingrédients. La tolérance dépend de la quantité.` : `« ${word} » apparaît dans les ingrédients.` };
    const weakWord = a.weakKeywords?.find((k) => includesPhrase(dropPhrases(main, a.ignore), k));
    if (weakWord) return { level: 'attention', label: a.label, detail: `« ${weakWord} » apparaît dans les ingrédients : souvent toléré en petite quantité.` };
    // Des traces ne comptent pas pour une intolérance : seule la quantité compte.
    if (!intolerance && (hasTag(product.tracesTags) || found(traces))) return { level: 'attention', label: a.label, detail: 'Mention « peut contenir » ou traces.' };
    // Open Food Facts regroupe le blé sous « gluten » et ne connaît pas les intolérances.
    const weakTags = intolerance ? product.allergensTags : [...product.allergensTags, ...product.tracesTags];
    if (a.weakTags?.tags.some((t) => weakTags.includes(t))) return { level: 'attention', label: a.label, detail: a.weakTags.detail };
    if (!readable) return { level: 'confirmer', label: a.label, detail: missing };
    const hiddenWord = a.hidden?.find((k) => includesPhrase(dropPhrases(main, a.ignore), k));
    if (hiddenWord) return { level: 'confirmer', label: a.label, detail: `Pas nommé, mais peut se cacher sous « ${hiddenWord} ».` };
    return { level: 'ok', label: a.label, detail: 'Pas trouvé dans les ingrédients de la fiche.' };
  };
  const standard = profile.allergens.map(judge);

  const custom = profile.custom.map((label): Reason => {
    const terms = customTerms(label);
    if (terms.some((t) => customInText(t, main) || customInText(t, product.name))) return { level: 'non', label, detail: 'Apparaît dans le nom ou les ingrédients.' };
    if (terms.some((t) => customInText(t, traces))) return { level: 'attention', label, detail: 'Mention « peut contenir » ou traces.' };
    const related = relatedAllergens(label).map(judge).find((x) => x.level === 'non' || x.level === 'attention');
    if (related) return { level: 'attention', label, detail: `Même famille possible (${related.label}) : vérifie lequel exactement.` };
    if (!readable) return { level: 'confirmer', label, detail: missing };
    if (!product.ingredientsFr.trim()) return { level: 'confirmer', label, detail: 'Ingrédients en anglais seulement : à lire toi-même.' };
    // « épices », « arômes naturels »… : un allergène non prioritaire n'a pas à être nommé.
    return { level: 'confirmer', label, detail: 'Pas trouvé, mais il peut se cacher sous « épices » ou « arômes ».' };
  });

  return conclude([...standard, ...custom]);
}

// --- Recherche ---------------------------------------------------------------

export function searchFoods(query: string, limit = 25): Food[] {
  const q = canon(query);
  if (!q) return [];
  const score = (food: Food) => {
    let best = 0;
    [food.name, ...food.aliases].forEach((raw, i) => {
      const n = canon(raw);
      const s = n === q ? 6 : n.startsWith(q) ? 4 : ` ${n}`.includes(` ${q}`) ? 2 : 0;
      best = Math.max(best, s > 0 && i === 0 ? s + 1 : s); // le nom passe avant les alias
    });
    return best;
  };
  return FOODS.map((food) => ({ food, s: score(food) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.food.name.localeCompare(b.food.name, 'fr'))
    .slice(0, limit)
    .map((x) => x.food);
}
