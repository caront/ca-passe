import { t } from '../i18n';
import { parseLabel } from './ingredientText';
import type { Product } from './verdict';

/** Text recognition often misses the ligature of "ŒUF": "CUFS", "OUFS", "CEUFS", "0EUFS". */
const MISREAD_EGG = /\b(?:[c0]e?|o)uf(s?)\b/gi;
/** A word cut at the end of a line: "noi-⏎settes". */
const BROKEN_WORD = /(\p{L}+)[-‐‑\u00ad][^\S\n]*\n\s*(\p{L}+)/gu;
/** Starts a new part of the label. */
const HEADING = /(ingr[ée]dients?\b|\bcontient\b|\bcontains\b)/gi;

export const fixMisreads = (text: string) => text.replace(MISREAD_EGG, 'œuf$1');
/** "noi-⏎settes" → "noisettes". */
export const joinCutWords = (text: string) => text.replace(BROKEN_WORD, '$1$2');
/** "tree-⏎nuts" → "tree nuts". */
export const splitCutWords = (text: string) => text.replace(BROKEN_WORD, '$1 $2');

/** An ingredient list with its title, as found by `parseLabel`. */
export const hasIngredientList = (text: string): boolean => parseLabel(joinCutWords(text)).ingredients.length > 0;

/** Enough to be an ingredient list: its title, or a few items separated by commas. */
export function looksLikeIngredients(text: string): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  return letters >= 12 && (hasIngredientList(text) || (text.match(/[,;•·]/g)?.length ?? 0) >= 2);
}

/** The ingredients found on a label, on one line. Empty when the list has no title. */
export const labelIngredients = (text: string): string => parseLabel(joinCutWords(text)).ingredients.join(', ');

/** Start of the list, to tell scans apart. */
export const labelSummary = (text: string): string => (labelIngredients(text) || joinLines(text)).slice(0, 80);

/** One line, with the words cut at the end of a line put back together. */
const joinLines = (text: string) => joinCutWords(text).replace(/\s+/g, ' ').trim();

/**
 * A product made of all the text read on a label, whatever its language(s). For its verdict, use `verdictForLabel`.
 * `labelText` is what the verdict reads; it never yields a "yes" (see `verdictForProduct`).
 */
export function productFromLabel(text: string): Product {
  const joined = joinLines(text);
  // "tree-⏎nuts" is two words and "noi-⏎settes" is one: the verdict looks for both forms.
  const halves = [...text.matchAll(BROKEN_WORD)].map((m) => `${m[1]} ${m[2]}`);
  return {
    code: '', name: t('label.name'), brand: '', allergensTags: [], tracesTags: [],
    ingredientsFr: joined, ingredientsEn: '', ingredientsOther: '', soldInCanada: true,
    labelText: [
      // A missed period must not hide what follows inside a "may contain" sentence.
      fixMisreads(joined.replace(HEADING, '. $1')),
      ...halves,
    ].join(' . '),
  };
}
