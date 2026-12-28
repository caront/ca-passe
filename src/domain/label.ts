import { t } from '../i18n';
import type { Product } from './verdict';

/** Text recognition often misses the ligature of "ŒUF": "CUFS", "OUFS", "CEUFS", "0EUFS". */
const MISREAD_EGG = /\b(?:[c0]e?|o)uf(s?)\b/gi;
/** A word cut at the end of a line: "noi-⏎settes". */
const BROKEN_WORD = /(\p{L}+)[-‐‑\u00ad][^\S\n]*\n\s*(\p{L}+)/gu;
/** Starts a new part of the label. */
const HEADING = /(ingr[ée]dients?\b|\bcontient\b|\bcontains\b)/gi;

/** Enough to be an ingredient list: its heading, or a few items separated by commas. */
export function looksLikeIngredients(text: string): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  return letters >= 12 && (/ingr[ée]dient/i.test(text) || (text.match(/[,;•·]/g)?.length ?? 0) >= 2);
}

/** Start of the list on one line, without its heading, to tell scans apart. */
export const labelSummary = (text: string): string =>
  joinLines(text).replace(/^.*?ingr[ée]dients?\s*:?\s*/i, '').slice(0, 80);

/** One line, with the words cut at the end of a line put back together. */
const joinLines = (text: string) => text.replace(BROKEN_WORD, '$1$2').replace(/\s+/g, ' ').trim();

/**
 * A product made of the text read on a label, whatever its language(s).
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
      joined.replace(HEADING, '. $1').replace(MISREAD_EGG, 'œuf$1'),
      ...halves,
    ].join(' . '),
  };
}
