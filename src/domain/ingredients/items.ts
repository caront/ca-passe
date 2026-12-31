import { depths } from './text';

const QUANTITY_ONLY = /^[\d\s.,%/<>~*()+\-–]*(g|mg|ug|µg|ml|kj|kcal|cal|iu|ui)?[\s.)]*$/i;

/** Splits a text at the characters accepted by `isSeparator`, except inside parentheses and in decimals ("2,5"). */
export function splitOutside(text: string, isSeparator: (c: string, before: string, after: string) => boolean): string[] {
  const depth = depths(text);
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    const before = text[i - 1] ?? '';
    const after = text[i + 1] ?? ' ';
    const decimal = c === ',' && /\d/.test(before) && /\d/.test(after);
    if (depth[i] === 0 && !decimal && isSeparator(c, before, after)) {
      parts.push(current);
      current = '';
    } else current += c;
  }
  return [...parts, current];
}

/** Ingredients of a list written as a sentence. */
export function splitItems(raw: string): string[] {
  const text = raw
    .replace(/\([^()]{0,3}(peu(t|vent) contenir|may contain)[^()]*\)/gi, ' ') // already read as `mayContain`
    .replace(/\s+/g, ' ');
  return splitOutside(text, (c, before, after) =>
    /[,;•·●|]/.test(c) || (/[-–]/.test(c) && before === ' ' && after === ' ') || (c === '.' && /\s/.test(after)),
  ).map(cleanItem).filter(isItem);
}

/** At least a word or an E number. */
export const isItem = (s: string): boolean => /[a-zà-ÿœ]{2}|\be ?\d{3}/i.test(s) && !QUANTITY_ONLY.test(s);

export function cleanItem(item: string): string {
  return item
    .replace(/\(?\s*<?\s*\d+(?:[.,]\d+)?\s*%\s*\)?/g, ' ')
    .replace(/[*°_†]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([),\]])/g, '$1')
    .replace(/^[\s.:;,\-–/)\]]+|[\s.:;,\-–/([]+$/g, '')
    .replace(/^(et|and)\s+/i, '')
    .trim();
}
