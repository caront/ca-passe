import { i18n, t } from '../i18n';
import { allergenName, ALLERGENS, ALLERGEN_BY_ID, type AllergenId } from './allergens';
import { foodName, foodNames, FOODS, foodsRevision, type Food } from './foods';
import { canon, dropPhrases, includesPhrase } from './text';

/**
 * Golden rule: missing information is never a "yes".
 * no > attention > check > ok
 */
export type Level = 'no' | 'attention' | 'check' | 'ok';

export interface Reason {
  level: Level;
  label: string;
  detail: string;
  /** Absent for a custom allergy. */
  id?: AllergenId;
}
export interface Verdict { level: Level; reasons: Reason[] }

export interface Profile {
  allergens: AllergenId[];
  /** Off-list allergies ("kiwi", "agrumes"…), as free text. */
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
  /** Ingredient list in its original language, when neither French nor English. */
  ingredientsOther: string;
  soldInCanada: boolean;
  /**
   * Text read by the camera on a label (see `productFromLabel`), used instead of the ingredient lists.
   * A word can be missing or misread, so such a product never returns `ok`.
   */
  labelText?: string;
}

const RANK: Record<Level, number> = { no: 3, attention: 2, check: 1, ok: 0 };

export const isProfileEmpty = (p: Profile) => p.allergens.length === 0 && p.custom.length === 0;

/** Reasons sorted from the worst, which gives the verdict its level. */
export function byLevel(reasons: Reason[]): Verdict {
  const sorted = [...reasons].sort((a, b) => RANK[b.level] - RANK[a.level]);
  return { level: sorted[0]?.level ?? 'ok', reasons: sorted };
}

// --- Custom allergies ---------------------------------------------------------

/** "pomme" (apple) must not block "pomme de terre" (potato). */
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
  return [food.name, food.nameFr, ...food.aliases, ...food.families].some((s) => customInText(term, s));
}

interface TermInfo {
  /** At least one whole food matches the term. */
  known: boolean;
  /** The term, then every name of the foods it refers to. */
  names: string[];
  /** Priority allergens those foods contain. */
  related: AllergenId[];
}

/** Reads the whole database, so it runs once per term and not once per food judged. */
function lookUp(term: string): TermInfo {
  // Whole foods the term refers to: "agrumes" → orange, citron, lime…
  const members = FOODS.filter((f) => f.kind === 'whole' && foodMatchesCustom(f, term));
  return {
    known: members.length > 0,
    names: [term, ...members.flatMap((f) => [f.name, f.nameFr, ...f.aliases])],
    related: [...new Set(members.flatMap((f) => f.contains))].filter((id) => ALLERGEN_BY_ID[id].group === 'allergy'),
  };
}

const terms = new Map<string, TermInfo>();
let termsRevision = -1;

function termInfo(term: string): TermInfo {
  // Foods were (re)loaded: an answer from the previous list, or from an empty one, could be wrong.
  if (termsRevision !== foodsRevision()) {
    terms.clear();
    termsRevision = foodsRevision();
  }
  let info = terms.get(term);
  if (!info) terms.set(term, info = lookUp(term));
  return info;
}

/** A term unknown to the database can never yield a "yes". */
export const isKnownCustom = (term: string) => termInfo(term).known;

const customTerms = (term: string) => termInfo(term).names;

/**
 * Priority allergens a term belongs to: "cajou" → tree nuts, "saumon" → fish.
 * Used to warn about pistachio when avoiding cashew (frequent contact, possible cross-reactions).
 */
const relatedAllergens = (term: string) => termInfo(term).related;

/** "cacahuète" → Peanut; "fruits de mer" → Crustaceans + Molluscs. */
export function findStandard(term: string): AllergenId[] {
  const t = canon(term);
  return ALLERGENS.filter((a) => a.synonyms.some((s) => canon(s) === t)).map((a) => a.id);
}

// --- Local food database -----------------------------------------------------

export function verdictForFood(food: Food, profile: Profile): Verdict {
  const recipe = food.kind === 'recipe';
  const unsure = t('verdict.food.unsure');

  const judge = (id: AllergenId): Reason => {
    const { group } = ALLERGEN_BY_ID[id];
    const label = allergenName(id);
    if (group !== 'allergy') {
      const varies = group === 'fodmap' ? t('verdict.food.fodmapVaries') : t('verdict.food.intoleranceVaries');
      if (food.contains.includes(id)) return { level: 'no', label, detail: recipe ? t('verdict.food.recipeSource') : t('verdict.food.richServing') };
      if (food.may.includes(id)) return { level: 'attention', label, detail: recipe ? t('verdict.food.recipePossible') : varies };
      return recipe ? { level: 'check', label, detail: unsure } : { level: 'ok', label, detail: t('verdict.food.lowServing') };
    }
    if (food.contains.includes(id)) return { level: 'no', label, detail: recipe ? t('verdict.food.inRecipe') : t('verdict.food.inFood') };
    if (food.may.includes(id)) return { level: 'attention', label, detail: recipe ? t('verdict.food.recipeFrequent') : t('verdict.food.contact') };
    return recipe ? { level: 'check', label, detail: unsure } : { level: 'ok', label, detail: t('verdict.food.notInFood') };
  };
  const standard = profile.allergens.map((id) => ({ ...judge(id), id }));

  const custom = profile.custom.map((label): Reason => {
    if (foodMatchesCustom(food, label)) return { level: 'no', label, detail: t('verdict.food.matchesFood') };
    if (customTerms(label).some((x) => customInText(x, food.base) || customInText(x, food.baseFr))) return { level: 'no', label, detail: t('verdict.food.inRecipe') };
    const related = relatedAllergens(label).find((id) => food.contains.includes(id) || food.may.includes(id));
    if (related) return { level: 'attention', label, detail: t('verdict.sameFamily', { name: allergenName(related) }) };
    if (recipe) return { level: 'check', label, detail: unsure };
    return isKnownCustom(label)
      ? { level: 'ok', label, detail: t('verdict.food.notInFood') }
      : { level: 'check', label, detail: t('verdict.food.unknownTerm', { term: label }) };
  });

  return byLevel([...standard, ...custom]);
}

// --- Packaged products (Open Food Facts) -------------------------------------

const TRACES = /(peut contenir|peuvent contenir|may contain|traces?\b|présence éventuelle)[^.]*/gi;

function splitTraces(text: string) {
  return { main: canon(text.replace(TRACES, ' . ')), traces: canon((text.match(TRACES) ?? []).join(' . ')) };
}

export function verdictForProduct(product: Product, profile: Profile): Verdict {
  const fr = splitTraces(product.labelText ?? product.ingredientsFr);
  const en = splitTraces(product.ingredientsEn);
  const main = `${fr.main} # ${en.main}`;
  const traces = `${fr.traces} # ${en.traces}`;
  const readable = Boolean(product.ingredientsFr.trim() || product.ingredientsEn.trim());
  const missing = product.ingredientsOther
    ? t('verdict.product.otherLanguage')
    : t('verdict.product.noIngredients');

  const judge = (id: AllergenId): Reason => {
    const a = ALLERGEN_BY_ID[id];
    const found = (text: string) => {
      const cleaned = dropPhrases(text, a.ignore);
      return a.keywords.find((k) => includesPhrase(cleaned, k));
    };
    const hasTag = (tags: string[]) => a.offTags.some((x) => tags.includes(x));

    const intolerance = a.group !== 'allergy';
    const label = allergenName(id);

    const word = found(main);
    if (hasTag(product.allergensTags)) return { level: 'no', label, detail: t('verdict.product.declared') };
    if (word) return { level: 'no', label, detail: t(intolerance ? 'verdict.product.wordQuantity' : 'verdict.product.word', { word }) };
    const weakWord = a.weakKeywords?.find((k) => includesPhrase(dropPhrases(main, a.ignore), k));
    if (weakWord) return { level: 'attention', label, detail: t('verdict.product.weakWord', { word: weakWord }) };
    // Traces don't count for an intolerance: only quantity matters.
    if (!intolerance && (hasTag(product.tracesTags) || found(traces))) return { level: 'attention', label, detail: t('verdict.product.traces') };
    // Open Food Facts files wheat under "gluten" and knows nothing about intolerances.
    const weakTags = intolerance ? product.allergensTags : [...product.allergensTags, ...product.tracesTags];
    if (a.weakTags?.tags.some((x) => weakTags.includes(x))) return { level: 'attention', label, detail: t(`verdict.weakTags.${a.weakTags.detail}`) };
    if (!readable) return { level: 'check', label, detail: missing };
    const hiddenWord = a.hidden?.find((k) => includesPhrase(dropPhrases(main, a.ignore), k));
    if (hiddenWord) return { level: 'check', label, detail: t('verdict.product.hidden', { word: hiddenWord }) };
    if (product.labelText !== undefined) return { level: 'check', label, detail: t('verdict.product.notRead') };
    return { level: 'ok', label, detail: t('verdict.product.notFound') };
  };
  const standard = profile.allergens.map((id) => ({ ...judge(id), id }));

  const custom = profile.custom.map((label): Reason => {
    const terms = customTerms(label);
    if (terms.some((x) => customInText(x, main) || customInText(x, product.name))) return { level: 'no', label, detail: t('verdict.product.inNameOrIngredients') };
    if (terms.some((x) => customInText(x, traces))) return { level: 'attention', label, detail: t('verdict.product.traces') };
    const related = relatedAllergens(label).map(judge).find((x) => x.level === 'no' || x.level === 'attention');
    if (related) return { level: 'attention', label, detail: t('verdict.sameFamily', { name: related.label }) };
    if (!readable) return { level: 'check', label, detail: missing };
    if (!product.ingredientsFr.trim()) return { level: 'check', label, detail: t('verdict.product.englishOnly') };
    // "épices", "arômes naturels"…: a non-priority allergen doesn't have to be named.
    return { level: 'check', label, detail: t('verdict.product.mayHide') };
  });

  return byLevel([...standard, ...custom]);
}

// --- Search -------------------------------------------------------------------

export function searchFoods(query: string, limit = 25): Food[] {
  const q = canon(query);
  if (!q) return [];
  const score = (food: Food) => {
    let best = 0;
    // French or English, whatever the app's language: the shown name first, then the other, then aliases.
    const [shown, other] = foodNames(food);
    [shown, other, ...food.aliases].forEach((raw, i) => {
      const n = canon(raw);
      const s = n === q ? 6 : n.startsWith(q) ? 4 : ` ${n}`.includes(` ${q}`) ? 2 : 0;
      best = Math.max(best, s > 0 && i < 2 ? s + 1 + (i === 0 ? 0.5 : 0) : s); // names rank above aliases
    });
    return best;
  };
  return FOODS.map((food) => ({ food, s: score(food) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || foodName(a.food).localeCompare(foodName(b.food), i18n.locale))
    .slice(0, limit)
    .map((x) => x.food);
}
