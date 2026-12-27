// Builds assets/foods.db from the hand-curated seed (scripts/foods/seed.json) and public sources.
//
//   yarn foods            uses downloaded sources from scripts/foods/.cache when present
//   yarn foods --refresh  downloads them again
//
// Sources:
// - seed.json (hand-curated, reviewed): the list of foods, kind, recipe allergens, FODMAP and intolerances.
//   No open source has FODMAP or histamine data, so those come from the seed only.
// - Open Food Facts ingredients taxonomy (ODbL): English name, French/English synonyms, allergens
//   (inherited from parent ingredients: wheat flour → wheat → gluten), parent categories → families.
// - Wikidata (CC0): taxon tree of the food's plant or animal → botanical families (Solanaceae → solanacée…).
//
// Sources can only ADD allergens, families and aliases, or move an allergen from `may` to `contains`:
// missing information is never a "yes", so a source that says nothing never removes anything.
// To refuse an addition, list it in the food's `ignore` with a reason. Every addition is written to
// scripts/foods/report.md: review it before committing, since assets/foods.db is binary.
import { DatabaseSync } from 'node:sqlite';
import { renameSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { ALLERGEN_BY_ID, type AllergenId } from '../../src/domain/allergens';
import { FOOD_QUERIES, FOODS_SCHEMA, parseFoods, type FoodRows } from '../../src/domain/foods';
import { offIngredients, wikidataTaxa, type OffEntry, type OffTaxonomy, type Taxa } from './sources';

const here = (p: string) => new URL(p, import.meta.url).pathname;
const DB = here('../../assets/foods.db');
const REPORT = here('./report.md');
const refresh = process.argv.includes('--refresh');

interface Levels { high?: string[]; portion?: string[] }
interface Seed {
  name: string;
  /** English name, when Open Food Facts has none or not the Canadian one (eggplant, zucchini). */
  name_en?: string;
  kind: 'nature' | 'recette';
  aliases?: string[];
  families?: string[];
  base?: string;
  /** `base` in English: same ingredients, same order. */
  base_en?: string;
  contains?: string[];
  may?: string[];
  /** Required, even empty: a food without classification would silently count as low FODMAP. */
  fodmap: Levels;
  intolerances: Levels;
  /** Open Food Facts ingredient id ("en:apple"), or null when it has none. Required, to be reviewed. */
  off: string | null;
  /** Wikidata item, when Open Food Facts has none or the wrong one; null to skip Wikidata. */
  wikidata?: string | null;
  /** Source additions refused for this food: allergen id, family or alias → reason. */
  ignore?: Record<string, string>;
}

const OFF_ALLERGENS: Record<string, AllergenId> = {
  'en:milk': 'lait', 'en:gluten': 'gluten', 'en:nuts': 'noix', 'en:peanuts': 'arachide', 'en:sesame-seeds': 'sesame',
  'en:eggs': 'oeuf', 'en:fish': 'poisson', 'en:crustaceans': 'crustaces', 'en:molluscs': 'mollusques', 'en:soybeans': 'soja',
  'en:mustard': 'moutarde', 'en:sulphur-dioxide-and-sulphites': 'sulfites',
};
/** Open Food Facts only knows "gluten": the wheat allergy is read from the ingredient tree. */
const WHEAT = ['en:wheat', 'en:durum-wheat', 'en:spelt', 'en:khorasan-wheat'];
const OFF_FAMILIES: Record<string, string> = {
  'en:fruit': 'fruit', 'en:vegetable': 'légume', 'en:citrus-fruit': 'agrume', 'en:berries': 'petit fruit',
  'en:tropical-fruit': 'fruit tropical', 'en:legume': 'légumineuse', 'en:mushroom': 'champignon', 'en:cereal': 'céréale',
  'en:seed': 'graine', 'en:spice': 'épice', 'en:herb': 'herbe', 'en:fish': 'poisson', 'en:meat': 'viande', 'en:poultry': 'volaille',
};
const TAXON_FAMILIES: Record<string, string> = {
  Solanaceae: 'solanacée', Brassicaceae: 'crucifère', Cucurbitaceae: 'cucurbitacée', Fabaceae: 'légumineuse',
  Allium: 'alliacée', Citrus: 'agrume', Prunus: 'fruit à noyau', Poaceae: 'céréale', Actinopterygii: 'poisson',
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'").trim();
const fail = (msg: string): never => { console.error(`foods: ${msg}`); process.exit(1); };

/** The entry and all its parents, nearest first. */
function ancestors(tax: OffTaxonomy, id: string): string[] {
  const out: string[] = [];
  const queue = [id];
  while (queue.length) {
    const k = queue.shift()!;
    if (out.includes(k) || !tax[k]) continue;
    out.push(k);
    queue.push(...(tax[k].parents ?? []));
  }
  return out;
}

const tagList = (v?: Record<string, string>) => (v?.en ?? '').split(',').map((s) => s.trim()).filter(Boolean);

function checkSeed(seed: Seed[], tax: OffTaxonomy) {
  const errors: string[] = [];
  // Read as untrusted JSON: every required field may be missing.
  for (const f of seed as (Partial<Seed> & { name: string })[]) {
    if (!f.fodmap || typeof f.fodmap !== 'object') errors.push(`"${f.name}" needs "fodmap" (use {} when low)`);
    if (!f.intolerances || typeof f.intolerances !== 'object') errors.push(`"${f.name}" needs "intolerances" (use {} when none)`);
    if (!('off' in f)) errors.push(`"${f.name}" needs "off": an Open Food Facts ingredient id, or null`);
    else if (f.off != null && !tax[f.off]) errors.push(`"${f.name}": "${f.off}" is not in the Open Food Facts taxonomy`);
    if (!f.off && !f.name_en?.trim()) errors.push(`"${f.name}" has no Open Food Facts entry: it needs "name_en"`);
    if (!f.base?.trim() !== !f.base_en?.trim()) errors.push(`"${f.name}" needs both "base" and "base_en", or neither`);
    for (const [k, why] of Object.entries(f.ignore ?? {})) if (!why?.trim()) errors.push(`"${f.name}".ignore.${k} needs a reason`);
  }
  if (errors.length) fail(`seed.json:\n  ${errors.join('\n  ')}`);
}

interface Built { seed: Seed; nameEn: string; confirmed: number; contains: string[]; may: string[]; families: string[]; aliases: string[]; notes: string[] }

function enrich(f: Seed, tax: OffTaxonomy, taxa: Taxa): Built {
  const b: Built = {
    seed: f, nameEn: '', confirmed: 0, contains: [...(f.contains ?? [])], may: [...(f.may ?? [])],
    families: [...(f.families ?? [])], aliases: [...(f.aliases ?? [])], notes: [],
  };
  const ignored = (value: string, what: string, source: string) => {
    const why = f.ignore?.[value];
    if (why) b.notes.push(`ignored ${what} \`${value}\` from ${source}: ${why}`);
    return !!why;
  };
  const entry: OffEntry | undefined = f.off ? tax[f.off] : undefined;
  const chain = f.off ? ancestors(tax, f.off) : [];

  if (entry) {
    const en = entry.name?.en;
    if (en) b.nameEn = en.charAt(0).toUpperCase() + en.slice(1);
  }
  if (f.name_en) b.nameEn = f.name_en;
  if (entry) {

    // Allergens of the ingredient and of every parent.
    const found = new Map<AllergenId, string>();
    for (const k of chain) for (const tag of tagList(tax[k].allergens)) if (OFF_ALLERGENS[tag] && !found.has(OFF_ALLERGENS[tag])) found.set(OFF_ALLERGENS[tag], k);
    const wheat = chain.find((k) => WHEAT.includes(k));
    if (wheat && !found.has('ble')) found.set('ble', wheat);
    for (const [a, via] of found) {
      const src = via === f.off ? `Open Food Facts \`${via}\`` : `Open Food Facts \`${via}\` (parent)`;
      if (b.contains.includes(a)) { b.confirmed++; continue; }
      if (ignored(a, 'allergen', src)) continue;
      if (b.may.includes(a)) { b.may = b.may.filter((x) => x !== a); b.notes.push(`moved \`${a}\` from may to contains: ${src}`); }
      else b.notes.push(`added allergen \`${a}\` (contains): ${src}`);
      b.contains.push(a);
    }
    for (const k of chain) for (const tag of tagList(tax[k].likely_allergens)) {
      const a = OFF_ALLERGENS[tag];
      if (!a || b.contains.includes(a) || b.may.includes(a) || ignored(a, 'allergen', `Open Food Facts \`${k}\``)) continue;
      b.may.push(a);
      b.notes.push(`added allergen \`${a}\` (may): Open Food Facts \`${k}\` likely allergens`);
    }

    // Families from parent categories.
    for (const k of chain) {
      const fam = OFF_FAMILIES[k];
      if (!fam || b.families.includes(fam) || ignored(fam, 'family', `Open Food Facts \`${k}\``)) continue;
      b.families.push(fam);
      b.notes.push(`added family \`${fam}\`: Open Food Facts \`${k}\``);
    }
  }

  // Families from the taxon tree.
  const q = f.wikidata === undefined ? entry?.wikidata?.en : f.wikidata;
  for (const taxon of q ? taxa[q] ?? [] : []) {
    const fam = TAXON_FAMILIES[taxon];
    if (!fam || b.families.includes(fam) || ignored(fam, 'family', `Wikidata ${q} (${taxon})`)) continue;
    b.families.push(fam);
    b.notes.push(`added family \`${fam}\`: Wikidata ${q} (${taxon})`);
  }
  return b;
}

/** French and English synonyms, except those that name another food (they would make search ambiguous). */
function addAliases(built: Built[], tax: OffTaxonomy) {
  const owner = new Map<string, Built>();
  for (const b of built) for (const n of [b.seed.name, ...b.aliases]) owner.set(norm(n), b);
  const proposed = new Map<string, Built[]>();
  for (const b of built) {
    const e = b.seed.off ? tax[b.seed.off] : undefined;
    if (!e) continue;
    const names = [e.name?.fr, ...(e.synonyms?.fr ?? []), e.name?.en, ...(e.synonyms?.en ?? [])].filter((x): x is string => !!x?.trim());
    for (const n of new Set(names.map((x) => x.trim()))) {
      const k = norm(n);
      if (owner.get(k) === b) continue;
      if (owner.has(k)) { b.notes.push(`skipped alias "${n}": already names "${owner.get(k)!.seed.name}"`); continue; }
      if (b.seed.ignore?.[n]) { b.notes.push(`ignored alias "${n}": ${b.seed.ignore[n]}`); continue; }
      proposed.set(k, [...(proposed.get(k) ?? []).filter((x) => x !== b), b]);
      if (proposed.get(k)!.length === 1) b.aliases.push(n);
    }
  }
  // An alias proposed for two foods goes to neither.
  for (const [k, list] of proposed) if (list.length > 1) for (const b of list) {
    b.aliases = b.aliases.filter((a) => norm(a) !== k);
    b.notes.push(`skipped alias "${k}": also proposed for ${list.filter((x) => x !== b).map((x) => `"${x.seed.name}"`).join(', ')}`);
  }
  for (const b of built) {
    const added = b.aliases.slice(b.seed.aliases?.length ?? 0);
    if (added.length) b.notes.push(`added aliases (Open Food Facts): ${added.map((a) => `"${a}"`).join(', ')}`);
  }
}

function writeDb(built: Built[]) {
  const tmp = `${DB}.tmp`;
  rmSync(tmp, { force: true });
  const db = new DatabaseSync(tmp);
  db.exec(FOODS_SCHEMA);
  const food = db.prepare('INSERT INTO foods (id, name, name_en, kind, base, base_en) VALUES (?, ?, ?, ?, ?, ?)');
  const alias = db.prepare('INSERT INTO food_aliases (food_id, alias) VALUES (?, ?)');
  const family = db.prepare('INSERT INTO food_families (food_id, family) VALUES (?, ?)');
  const allergen = db.prepare('INSERT INTO food_allergens (food_id, allergen, level, source) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN');
  built.forEach((b, i) => {
    const id = i + 1;
    const f = b.seed;
    food.run(id, f.name, b.nameEn, f.kind, f.base ?? '', f.base_en ?? '');
    b.aliases.forEach((a) => alias.run(id, a));
    b.families.forEach((x) => family.run(id, x));
    b.contains.forEach((a) => allergen.run(id, a, 'contains', 'allergy'));
    b.may.forEach((a) => allergen.run(id, a, 'may', 'allergy'));
    f.fodmap.high?.forEach((a) => allergen.run(id, a, 'contains', 'fodmap'));
    f.fodmap.portion?.forEach((a) => allergen.run(id, a, 'may', 'fodmap'));
    f.intolerances.high?.forEach((a) => allergen.run(id, a, 'contains', 'intolerance'));
    f.intolerances.portion?.forEach((a) => allergen.run(id, a, 'may', 'intolerance'));
  });
  db.exec('COMMIT');
  db.exec('VACUUM');

  // Read it back the way the app does: any wrong id or level stops the build before the file is replaced.
  const read = <K extends keyof FoodRows>(k: K) => db.prepare(FOOD_QUERIES[k]).all() as unknown as FoodRows[K];
  try {
    parseFoods({ foods: read('foods'), aliases: read('aliases'), families: read('families'), allergens: read('allergens') });
  } catch (e) {
    db.close();
    rmSync(tmp, { force: true });
    fail((e as Error).message);
  }
  db.close();
  renameSync(tmp, DB);
}

function writeReport(built: Built[]) {
  const changed = built.filter((b) => b.notes.length);
  const noOff = built.filter((b) => !b.seed.off).map((b) => b.seed.name);
  const lines = [
    '# Food database build report',
    '',
    'Generated by `yarn foods` (scripts/foods/build.ts). Review what the sources added before committing `assets/foods.db`.',
    '',
    'Data © Open Food Facts contributors (ODbL v1.0) and Wikidata (CC0). The database is shared under the ODbL: see DATA-LICENSE.md.',
    '',
    `- ${built.length} foods, ${built.length - noOff.length} linked to Open Food Facts.`,
    `- Open Food Facts confirms ${built.reduce((n, b) => n + b.confirmed, 0)} allergens already in the seed.`,
    `- ${changed.length} foods changed by the sources.`,
    `- Without an Open Food Facts entry (seed only): ${noOff.join(', ') || 'none'}.`,
    '',
    '## Changes from the sources',
    '',
    ...changed.flatMap((b) => [`### ${b.seed.name}${b.seed.off ? ` (\`${b.seed.off}\`)` : ''}`, '', ...b.notes.map((n) => `- ${n}`), '']),
  ];
  writeFileSync(REPORT, lines.join('\n'));
}

async function main() {
  const seed: Seed[] = JSON.parse(readFileSync(here('./seed.json'), 'utf8'));
  for (const f of seed) for (const a of [...(f.contains ?? []), ...(f.may ?? [])]) if (!ALLERGEN_BY_ID[a as AllergenId]) fail(`"${f.name}": unknown allergen "${a}"`);
  const tax = await offIngredients(refresh);
  checkSeed(seed, tax);
  const items = seed.map((f) => (f.wikidata === undefined ? (f.off ? tax[f.off]?.wikidata?.en : undefined) : f.wikidata)).filter((q): q is string => !!q);
  const taxa = await wikidataTaxa(items, refresh);
  const built = seed.map((f) => enrich(f, tax, taxa));
  addAliases(built, tax);
  writeDb(built);
  writeReport(built);
  const count = (re: RegExp) => built.reduce((n, b) => n + b.notes.filter((x) => re.test(x)).length, 0);
  console.log(`foods.db: ${built.length} foods. Sources added ${count(/^added allergen|^moved/)} allergens, ${count(/^added family/)} families, ${built.reduce((n, b) => n + b.aliases.length - (b.seed.aliases?.length ?? 0), 0)} aliases. See scripts/foods/report.md.`);
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));
