// Downloads and caches the public sources used by build.ts. Nothing personal is sent: generic User-Agent,
// one static file from Open Food Facts and one SPARQL query to Wikidata per build.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const CACHE = new URL('./.cache/', import.meta.url).pathname;
const HEADERS = { 'User-Agent': 'ca-passe-food-db-builder/1.0' };

export interface OffEntry {
  name?: Record<string, string>;
  synonyms?: Record<string, string[]>;
  parents?: string[];
  allergens?: Record<string, string>;
  likely_allergens?: Record<string, string>;
  wikidata?: Record<string, string>;
}
export type OffTaxonomy = Record<string, OffEntry>;

/** Wikidata item → names of its taxon and every ancestor taxon (family, genus, order, class). */
export type Taxa = Record<string, string[]>;

async function cached(file: string, refresh: boolean, download: () => Promise<string>): Promise<string> {
  const path = CACHE + file;
  if (!refresh && existsSync(path)) return readFileSync(path, 'utf8');
  mkdirSync(CACHE, { recursive: true });
  console.log(`Downloading ${file}…`);
  const text = await download();
  writeFileSync(path, text);
  return text;
}

async function get(url: string, init: RequestInit = {}): Promise<string> {
  const res = await fetch(url, { ...init, headers: { ...HEADERS, ...init.headers } });
  if (!res.ok) throw new Error(`${new URL(url).host}: HTTP ${res.status}`);
  return res.text();
}

/** Open Food Facts ingredients taxonomy: names, synonyms, parents and allergens per ingredient. */
export async function offIngredients(refresh: boolean): Promise<OffTaxonomy> {
  const text = await cached('off-ingredients.json', refresh, () =>
    get('https://static.openfoodfacts.org/data/taxonomies/ingredients.json'));
  return JSON.parse(text);
}

/** Botanical or zoological classification of each Wikidata item, from Wikidata's taxon tree. */
export async function wikidataTaxa(items: string[], refresh: boolean): Promise<Taxa> {
  const ids = [...new Set(items)].filter((q) => /^Q\d+$/.test(q)).sort();
  if (!ids.length) return {};
  // Cache per set of items: adding a food downloads again, otherwise builds stay offline and repeatable.
  const key = createHash('sha256').update(ids.join(',')).digest('hex').slice(0, 12);
  const taxa: Taxa = {};
  // Food item → "natural product of taxon" (P1582, optional: the item may be the taxon itself) → parent
  // taxa (P171*), kept at rank family, genus, order or class. The optimizer hint keeps this order: left to
  // itself, the planner starts from every taxon of those ranks and times out.
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const query = `
      SELECT DISTINCT ?food ?name WHERE {
        hint:Query hint:optimizer "None" .
        VALUES ?food { ${batch.map((q) => `wd:${q}`).join(' ')} }
        ?food wdt:P1582?/wdt:P171* ?t .
        ?t wdt:P105 ?rank .
        VALUES ?rank { wd:Q35409 wd:Q34740 wd:Q36602 wd:Q37517 }
        ?t wdt:P225 ?name .
      }`;
    const text = await cached(`wikidata-${key}-${i / 50}.json`, refresh, () =>
      get('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ query }).toString(),
      }));
    for (const b of JSON.parse(text).results.bindings) {
      const q = b.food.value.split('/').pop();
      (taxa[q] ??= []).push(b.name.value);
    }
  }
  for (const q of Object.keys(taxa)) taxa[q].sort();
  return taxa;
}
