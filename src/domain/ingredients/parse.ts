/**
 * Text read on a photo → ingredient list.
 *
 * 1. find the "Ingredients" titles (`titles.ts`: French or English, misread letters accepted);
 * 2. under each one, tell a recipe (one ingredient per line, with quantities) from a label;
 * 3. recipe: stop at the steps, then remove quantities and preparation notes (`recipe.ts`);
 *    label: stop at the first sign that the list is over (`listEnd.ts`), then split at commas (`items.ts`).
 *
 * Without a title, the result is empty. Empty means "not read", never "nothing to report".
 */
import { splitItems } from './items';
import { CONTAINS, listEnd, MAY_CONTAIN } from './listEnd';
import { parseRecipe } from './recipe';
import { statements } from './statements';
import { depths, firstOutside, fold, joinCutWords, unique } from './text';
import { findTitles } from './titles';

export interface SplitList {
  /** One item per ingredient; sub-ingredients stay in parentheses. */
  ingredients: string[];
  /** "Peut contenir …", "May contain …", "Traces of …". */
  mayContain: string[];
}

export interface ParsedLabel extends SplitList {
  /** `recipe`: at least one of the lists is a recipe, not the label of a product. */
  format: 'label' | 'recipe';
  /** "Contient : …" / "Contains: …" statements. */
  contains: string[];
}

export function parseLabel(ocrText: string): ParsedLabel {
  const text = joinCutWords(ocrText.normalize('NFC')).replace(/[^\S\n]+\n/g, '\n');
  const folded = fold(text);
  const titles = findTitles(folded);
  const ingredients: string[] = [];
  let format: ParsedLabel['format'] = 'label';

  titles.forEach((title, i) => {
    if (title.kind === 'foreign') return;
    // "Add all the ingredients to the pan", in the steps of a recipe: not a title.
    if (format === 'recipe' && !/(^|\n)\s*$/.test(text.slice(0, title.start))) return;
    const body = text.slice(title.end, titles[i + 1]?.start ?? text.length);
    const recipe = parseRecipe(body);
    if (recipe) format = 'recipe';
    ingredients.push(...recipe ?? splitItems(body.slice(0, listEnd(body, fold(body), depths(body)))));
  });

  return {
    format,
    ingredients: unique(ingredients),
    contains: statements(text, folded, CONTAINS, titles),
    mayContain: statements(text, folded, MAY_CONTAIN, titles),
  };
}

/** A list known to be one (Open Food Facts), so it is never cut short: only the "may contain" sentences are set apart. */
export function splitList(list: string): SplitList {
  const text = list.normalize('NFC').replace(/^\s*ingr[ée]dients?\s*:\s*/i, '');
  const folded = fold(text);
  const depth = depths(text);
  let present = '';
  let from = 0;
  while (from < text.length) {
    const start = from + firstOutside(folded.slice(from), depth.slice(from), MAY_CONTAIN);
    present += `${text.slice(from, start)}\n`;
    if (start === Infinity) break;
    const end = text.slice(start).search(/\.(\s|$)|\n/);
    from = end === -1 ? text.length : start + end + 1;
  }
  return { ingredients: unique(splitItems(present)), mayContain: statements(text, folded, MAY_CONTAIN, []) };
}
