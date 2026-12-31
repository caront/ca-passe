import { i18n } from '../i18n';
import { ALLERGEN_BY_ID, type Allergen, type AllergenId } from './allergens';

/**
 * Small local database of common foods, hand-written for the POC (not validated by a professional).
 * The data lives in the SQLite file `assets/foods.db` (schema in `FOODS_SCHEMA`), built by `yarn foods`
 * (scripts/foods/build.ts) from the curated seed and public sources. The app and the tests
 * read it with the same queries (`FOOD_QUERIES`) and hand the rows to `loadFoods`, which checks them.
 * This module stays pure: no expo-sqlite here, so Node tests can use it.
 *
 * - `whole`  : whole food, single ingredient. Can answer "likely yes".
 * - `recipe` : dish or processed product. Recipes vary, so never "yes": at best "check first".
 *
 * `food_allergens` rows: `level` is `contains` (present in the usual recipe, or high at a usual serving)
 * or `may` (common depending on recipe or brand, or depends on the serving). `source` says which table
 * of the profile the id belongs to: `allergy`, `fodmap` (Monash thresholds, not validated by a professional)
 * or `intolerance` (histamine, caffeine, glutamate). A food with no `fodmap` / `intolerance` row is
 * considered low for them: classify every new food.
 */
export interface Food {
  id: string;
  /** English name, also the id's source: ids are saved in the history. */
  name: string;
  /** French name; the English one when the database has none. */
  nameFr: string;
  aliases: string[];
  kind: 'whole' | 'recipe';
  /** Families used by custom allergies ("agrumes", "légumineuses"…). */
  families: string[];
  /** Present in the usual recipe, or high at a usual serving (FODMAP, intolerances). */
  contains: AllergenId[];
  /** Common depending on recipe or brand, or depends on the serving (FODMAP, intolerances). */
  may: AllergenId[];
  /** Usual ingredients in English and French: matching custom allergies reads both. Display: `foodBase`. */
  base: string;
  baseFr: string;
}

export const FOODS_SCHEMA = `
CREATE TABLE foods (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  name_fr TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL CHECK (kind IN ('whole', 'recipe')),
  base TEXT NOT NULL DEFAULT '',
  base_fr TEXT NOT NULL DEFAULT ''
);
CREATE TABLE food_aliases (
  food_id INTEGER NOT NULL REFERENCES foods (id),
  alias TEXT NOT NULL
);
CREATE TABLE food_families (
  food_id INTEGER NOT NULL REFERENCES foods (id),
  family TEXT NOT NULL
);
CREATE TABLE food_allergens (
  food_id INTEGER NOT NULL REFERENCES foods (id),
  allergen TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('contains', 'may')),
  source TEXT NOT NULL CHECK (source IN ('allergy', 'fodmap', 'intolerance'))
);
`;

export interface FoodRows {
  foods: { id: number; name: string; name_fr: string; kind: string; base: string; base_fr: string }[];
  aliases: { food_id: number; alias: string }[];
  families: { food_id: number; family: string }[];
  allergens: { food_id: number; allergen: string; level: string; source: string }[];
}

/** One query per table; `rowid` keeps the order in which rows were written. */
export const FOOD_QUERIES: Record<keyof FoodRows, string> = {
  foods: 'SELECT id, name, name_fr, kind, base, base_fr FROM foods ORDER BY id',
  aliases: 'SELECT food_id, alias FROM food_aliases ORDER BY rowid',
  families: 'SELECT food_id, family FROM food_families ORDER BY rowid',
  allergens: 'SELECT food_id, allergen, level, source FROM food_allergens ORDER BY rowid',
};

// Same names as the allergen groups. Allergies first, then FODMAP, then other intolerances: the order reasons are listed in.
const SOURCE_ORDER: Allergen['group'][] = ['allergy', 'fodmap', 'intolerance'];
const rank = (source: string) => SOURCE_ORDER.findIndex((g) => g === source);

const slug = (s: string) =>
  s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Checks and shapes the rows. Throws on any mistake: a wrong id would silently give a wrong verdict. */
export function parseFoods(rows: FoodRows): Food[] {
  const byRow = new Map<number, Food>();
  const seen = new Set<string>();
  const foods = rows.foods.map((r) => {
    if (!r.name?.trim()) throw new Error(`foods.db: food ${r.id} has no name`);
    if (r.kind !== 'whole' && r.kind !== 'recipe') throw new Error(`foods.db: "${r.name}".kind must be "whole" or "recipe"`);
    const id = slug(r.name);
    if (seen.has(id)) throw new Error(`foods.db: "${r.name}" is listed twice`);
    seen.add(id);
    const food: Food = { id, name: r.name, nameFr: r.name_fr?.trim() || r.name, kind: r.kind, aliases: [], families: [], contains: [], may: [], base: r.base ?? '', baseFr: r.base_fr ?? '' };
    byRow.set(r.id, food);
    return food;
  });
  const owner = (foodId: number, table: string) => {
    const f = byRow.get(foodId);
    if (!f) throw new Error(`foods.db: ${table} row points to unknown food ${foodId}`);
    return f;
  };
  rows.aliases.forEach((r) => owner(r.food_id, 'food_aliases').aliases.push(r.alias));
  rows.families.forEach((r) => owner(r.food_id, 'food_families').families.push(r.family));
  const allergens = [...rows.allergens].sort((a, b) => rank(a.source) - rank(b.source));
  allergens.forEach((r) => {
    const f = owner(r.food_id, 'food_allergens');
    const a = ALLERGEN_BY_ID[r.allergen as AllergenId];
    const group = SOURCE_ORDER.find((g) => g === r.source);
    if (!a || a.group !== group) throw new Error(`foods.db: "${f.name}" lists "${r.allergen}" as ${r.source}, which is not a known ${group ?? r.source} id`);
    if (r.level !== 'contains' && r.level !== 'may') throw new Error(`foods.db: "${f.name}".${r.allergen} level must be "contains" or "may"`);
    f[r.level].push(a.id);
  });
  return foods;
}

/** Name in the app's language. Search accepts both languages: see `foodNames`. */
export const foodName = (food: Food) => (i18n.locale === 'en' ? food.name : food.nameFr);

/** Usual recipe in the app's language; empty when there is none. */
export const foodBase = (food: Food) => (i18n.locale === 'en' ? food.base : food.baseFr);

/** French and English names, displayed one first. */
export const foodNames = (food: Food) => (i18n.locale === 'en' ? [food.name, food.nameFr] : [food.nameFr, food.name]);

// Filled once by `loadFoods`, before any screen renders (see `src/state/foods.tsx`).
const foods: Food[] = [];
const byId = new Map<string, Food>();

export const FOODS: readonly Food[] = foods;
export const FOOD_BY_ID: ReadonlyMap<string, Food> = byId;

/** Replaces the in-memory food list with the rows read from `foods.db`. */
let revision = 0;
/** Changes each time foods are loaded: anything computed from `FOODS` and kept must be recomputed then. */
export const foodsRevision = () => revision;

export function loadFoods(rows: FoodRows) {
  revision += 1;
  const parsed = parseFoods(rows);
  foods.splice(0, foods.length, ...parsed);
  byId.clear();
  parsed.forEach((f) => byId.set(f.id, f));
}
