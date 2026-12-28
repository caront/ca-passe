import { i18n } from '../i18n';
import { FOOD_BY_ID, foodName, FOODS, type Food } from './foods';
import { canon } from './text';

/**
 * Search history, kept on the device.
 * Never stores a verdict: it depends on the profile, which can change, and on a product page, which can change too.
 */
export type HistoryEntry =
  | { kind: 'food'; id: string; at: number }
  | { kind: 'product'; code: string; name: string; brand: string; imageUrl?: string; at: number }
  /** Photographed ingredient list: the text read. `id` is digits only, it names the photo (see `services/labelPhotos.ts`). */
  | { kind: 'label'; id: string; text: string; at: number }
  | { kind: 'query'; text: string; at: number };

export const HISTORY_MAX = 15;

/** Identifies an entry, whatever its date. */
export const keyOf = (e: HistoryEntry) =>
  e.kind === 'label' ? `label:${e.id}` : e.kind === 'food' ? `food:${e.id}` : e.kind === 'product' ? `product:${e.code}` : `query:${canon(e.text)}`;

/** Adds to the front, drops the older duplicate, truncates to `max`. */
export function addEntry(list: readonly HistoryEntry[], entry: HistoryEntry, max = HISTORY_MAX): HistoryEntry[] {
  if (entry.kind === 'query' && !canon(entry.text)) return [...list];
  const k = keyOf(entry);
  return [entry, ...list.filter((e) => keyOf(e) !== k)].slice(0, max);
}

/** Parses stored data: drops anything malformed or any food no longer in the database. */
export function parseHistory(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const ok = (e: Record<string, unknown>): e is HistoryEntry => {
    if (typeof e.at !== 'number') return false;
    if (e.kind === 'food') return typeof e.id === 'string' && FOOD_BY_ID.has(e.id);
    if (e.kind === 'product') return typeof e.code === 'string' && typeof e.name === 'string' && typeof e.brand === 'string';
    if (e.kind === 'label') return typeof e.id === 'string' && /^\d+$/.test(e.id) && typeof e.text === 'string';
    if (e.kind === 'query') return typeof e.text === 'string' && canon(e.text) !== '';
    return false;
  };
  return raw.filter((e): e is HistoryEntry => typeof e === 'object' && e !== null && ok(e as Record<string, unknown>)).slice(0, HISTORY_MAX);
}

// --- Suggestions ---------------------------------------------------------------

/** Words too common to relate two foods. */
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'ou', 'et', 'au', 'aux', 'en', 'avec', 'sans', 'base', 'eau', 'sel', 'huile', 'sucre', 'farine']);

function words(...texts: string[]): Set<string> {
  return new Set(texts.flatMap((t) => canon(t).split(' ')).filter((w) => w.length > 2 && !STOP.has(w)));
}

const foodWords = (f: Food) => words(f.name, f.nameEn, ...f.aliases, f.base);

/** Words describing a history entry, plus its food families if it is a food. */
function signal(e: HistoryEntry): { words: Set<string>; families: string[] } {
  if (e.kind === 'food') {
    const f = FOOD_BY_ID.get(e.id)!;
    return { words: foodWords(f), families: f.families };
  }
  // A whole ingredient list would relate to every food made of milk, wheat…
  if (e.kind === 'label') return { words: new Set(), families: [] };
  return { words: words(e.kind === 'product' ? e.name : e.text), families: [] };
}

/**
 * Foods close to what was searched: same families (citrus, legume…) or shared words
 * ("Houmous" → Falafel, Pois chiche, Tahini). Recent searches weigh more. Nothing already seen.
 */
export function suggestFoods(history: readonly HistoryEntry[], limit = 6): Food[] {
  const seen = new Set(history.flatMap((e) => (e.kind === 'food' ? [e.id] : [])));
  const signals = history.map(signal);
  const scored = FOODS.filter((f) => !seen.has(f.id)).map((f) => {
    const own = foodWords(f);
    const score = signals.reduce((sum, s, rank) => {
      let shared = 0;
      own.forEach((w) => { if (s.words.has(w)) shared += 1; });
      const families = f.families.filter((fam) => s.families.includes(fam)).length;
      return sum + (shared + 2 * families) / (rank + 1);
    }, 0);
    return { f, score };
  });
  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || foodName(a.f).localeCompare(foodName(b.f), i18n.locale))
    .slice(0, limit)
    .map((x) => x.f);
}
