/**
 * Text read on a label → ingredient list.
 *
 * 1. find the "Ingredients" title (French or English, misread letters accepted);
 * 2. cut at the first sign that the list is over (nutrition facts, address, storage…);
 * 3. split at commas, without breaking parentheses or "2,5 %".
 *
 * Without a title, the result is empty. Empty means "not read", never "nothing to report".
 */
export interface ParsedLabel {
  /** One item per ingredient; sub-ingredients stay in parentheses. */
  ingredients: string[];
  /** "Contient : …" / "Contains: …" statements. */
  contains: string[];
  /** "Peut contenir …", "May contain …", "Traces of …". */
  mayContain: string[];
}

/** No accents or capitals, one character for one character: positions stay valid in the original. */
function fold(text: string): string {
  return Array.from({ length: text.length }, (_, i) => {
    const c = text[i]!.normalize('NFD')[0]!.toLowerCase();
    return c.length === 1 ? c : text[i]!;
  }).join('');
}

// --- 1. Titles ---------------------------------------------------------------

/** Titles in other languages: they end a list, but theirs isn't read. */
const FOREIGN_TITLE = /^(ingredientes|ingredienti|ingredienten|ingredienser|ingrediente|ingrediense|ingrediencia|ingrediencias|zutaten|zutat|skladniki|slozeni|sastojci|ainesosat|osszetevok|zlozenie|sestavine)$/;

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length]!;
}

function titleKind(word: string): 'read' | 'foreign' | null {
  if (FOREIGN_TITLE.test(word)) return 'foreign';
  if (word === 'ingredients' || word === 'ingredient') return 'read';
  if (/^n?g?redients?$/.test(word)) return 'read'; // start of the word outside the photo
  if (word.length < 8 || word.length > 13) return null;
  const w = word.replace(/[1|!]/g, 'i').replace(/0/g, 'o');
  return distance(w, 'ingredients') <= 2 ? 'read' : null;
}

/** "voir les ingrédients en gras", "*ingrédients biologiques": the word, but not a title. */
const NOT_A_TITLE_BEFORE = /(\*|\b(les|des|nos|aux|ces|voir|see|our|of|the|other|autres?|with|and|et|in|these|natural|simple|quality|bold|\d+ ?%( d)?)['’]?)\s*$/;
const NOT_A_TITLE_AFTER = /^\s*(issus?|bio\b|biologiques?|agricoles?|d['’ ]?origine|from|are|sont|in bold|en gras|en majuscules?|indiques|soulign|marked|canadiens|naturels?|used|utilises|equitables?)/;

interface Title { kind: 'read' | 'foreign'; start: number; end: number }

function findTitles(folded: string): Title[] {
  const titles: Title[] = [];
  for (const m of folded.matchAll(/[a-z0-9|!]{7,14}/g)) {
    const kind = titleKind(m[0]);
    if (!kind) continue;
    const start = m.index;
    const end = start + m[0].length;
    const after = folded.slice(end, end + 50);
    const hasColon = /^\s*[:;]/.test(after);
    const before = folded.slice(Math.max(0, start - 20), start);
    // "Ingrédients issus de l'agriculture biologique : farine…" is still a title.
    const longTitle = NOT_A_TITLE_AFTER.test(after) ? /^[^:.,\n]*:/.exec(after)?.[0].length : 0;
    if ((!hasColon && /\*\s*$/.test(before)) || longTitle === undefined) continue;
    if (!hasColon && NOT_A_TITLE_BEFORE.test(before)) continue;
    const bodyStart = end + longTitle + (/^[\s:;.\-–/]*/.exec(after.slice(longTitle))?.[0].length ?? 0);
    const previous = titles.at(-1);
    // "INGRÉDIENTS / INGREDIËNTEN :" is one title in two languages.
    if (previous?.kind === 'read' && previous.end >= start) previous.end = bodyStart;
    else titles.push({ kind, start, end: bodyStart });
  }
  return titles;
}

// --- 2. End of the list ------------------------------------------------------

const MAY_CONTAIN = /\b((peu(t|vent)|pouvant) (aussi |egalement )?contenir|may (also )?contain|traces? (de|d['’]|of|eventuelles?|possibles?)|presence (eventuelle|possible|fortuite)|possibles? traces?|(fabrique|produit|elabore|prepare|conditionne) dans une? [a-z]{2,}|(made|manufactured|produced|processed|packed) (in a|on|in) (facility|shared|equipment|factory)|products? in a facility)/;
/** "Contient : lait", but not "contient 2 % ou moins de…", which is part of the list. */
const CONTAINS = /(?:(?:^|[.\n]\s*)(?:contient|contains)\b|\s(?:contient|contains)\s*:)(?!\s*:?\s*(?:\d|<|less|two|one|moins|au moins|un\b|deux))/;

/** Ambiguous signs: "avoine sans gluten" is an ingredient, ". Sans gluten" isn't. Only at the start of a sentence or of a line,
 * unless the line before ends with a comma: the list goes on there. */
const SENTENCE_MARKERS = [
  'sans \\w+', 'gluten.?free', 'no ', 'suitable for', 'convient', 'apport', 'conservation', 'cooking', 'conseils?', 'suggestion', 'consumer', 'customer', 'questions?\\b', 'informations?\\b',
  'preparation', 'produit ', 'product ', 'ce ', 'this ', 'les ', 'le ', 'la ', 'the ', 'poids', 'net ', 'energ', 'lipides', 'total fat', 'fat\\b', 'glucides', 'protein', 'nutrition',
];

/** What usually follows the list. Without accents: compared with the text from `fold`. */
const END_MARKERS = [
  // nutrition facts
  'valeurs? (nutriti|energetique)', 'information nutrition', 'nutrition(al)? (facts|info|value)', 'declaration nutrition', 'analyse moyenne',
  'amount per', 'teneur par', 'par portion', 'per serving', 'serving size', 'portions? (de|par)', 'pour 100 ?(g|ml)', 'per 100 ?(g|ml)', 'typical values',
  '\\d+ ?(kcal|kj|cal\\b|calories)', 'calories', '% ?(dv|vq|daily|valeur)', 'matieres? grasses? ?/', 'fat ?/ ?lipides', 'energie\\b', 'energy\\b', 'dont acides gras', 'of which saturates',
  // storage, dates, directions
  'a consommer', 'consommer de preference', 'meilleur avant', 'best (before|by|if)', 'use by', 'a conserver', 'conserver (au|a|dans)', 'garder (au|refrigere)',
  'store (in|at)', 'keep (refrigerated|frozen|cool|in)', 'refrigerate', 'refrigerer', 'apres ouverture', 'after opening', 'avant ouverture', 'mode d.emploi',
  'preparation ?:', 'directions?\\b', 'instructions?\\b', 'cuisson ?:', 'agiter', 'shake well', 'ne pas ', 'do not ',
  // company and origin
  'fabriqu', 'manufactured', 'produced (by|in|for)', 'made (in|by|for)', 'distribu(e|ted)', 'imported', 'importe (par|pour)', 'importateur', 'elabore', 'conditionne', 'emballe', 'packed (in|by|for)', 'packaged',
  'prepare (par|pour|en|au|a partir|avec)', 'prepared (by|for|with|from)', 'produit (de|du|par|en|au|pour|issu)\\b', 'product of', 'service (consommateur|client)',
  'www\\.', 'https?:', '[a-z0-9]+\\.(com|ca|fr|org)\\b', '\\S+@\\S+', '\\btel\\b', '1[- ]8\\d\\d', '[a-z]\\d[a-z] ?\\d[a-z]\\d', '\\b(inc|ltd|ltee|llc)\\b', 'poids net', 'net (wt|weight)', 'e ?mb \\d',
  // footnotes and claims
  '\\*+ ?(issu|ingr|produit|provenant|agricult|organic|from|certif|bio)', 'issus? de l.agriculture', 'certifie', 'certified', 'pourcentages?\\b', 'pour (les )?allergenes', 'for allerg', 'allerg(y|en|ie)',
  // same statements in other languages, and barcodes
  'puede contener', 'puo contenere', 'pode conter', 'kann spuren', 'kan (sporen|indeholde|innehalla)', '(nut|dairy|peanut).?free', '\\d{8,}',
];
const END = new RegExp(`(?:^|[^a-z0-9])(?:${END_MARKERS.join('|')})|(?:\\.\\s+|(?<![,;:(])\\n\\s*)(?:${SENTENCE_MARKERS.join('|')})`);

/** First match outside parentheses. */
function firstOutside(folded: string, depth: number[], ...patterns: RegExp[]): number {
  let first = Infinity;
  for (const re of patterns) {
    for (const m of folded.matchAll(new RegExp(re.source, 'g'))) {
      if (depth[m.index] === 0) { first = Math.min(first, m.index); break; }
    }
  }
  return first;
}

/** Period outside parentheses, followed by text that no longer looks like a list. */
function sentenceEnd(text: string, depth: number[]): number {
  for (const m of text.matchAll(/\.(?=\s)/g)) {
    if (depth[m.index]! > 0 || m.index < 3) continue;
    const next = text.slice(m.index + 1, m.index + 100);
    if ((next.match(/[,;(]/g) ?? []).length < 2) return m.index;
  }
  return Infinity;
}

// --- 3. Splitting ------------------------------------------------------------

const MAX_PAREN = 600;

/** Parenthesis depth at each position. One that never closes, or closes very far (misread), is ignored. */
function depths(text: string): number[] {
  const delta = new Array<number>(text.length + 1).fill(0);
  const open: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if ('([{'.includes(text[i]!)) open.push(i);
    else if (')]}'.includes(text[i]!) && open.length > 0) {
      const start = open.pop()!;
      if (i - start > MAX_PAREN) continue;
      delta[start]!++;
      delta[i]!--;
    }
  }
  let d = 0;
  return delta.map((x) => (d += x));
}

const QUANTITY_ONLY = /^[\d\s.,%/<>~*()+\-–]*(g|mg|ug|µg|ml|kj|kcal|cal|iu|ui)?[\s.)]*$/i;

function splitItems(raw: string): string[] {
  const text = raw
    .replace(/\([^()]{0,3}(peu(t|vent) contenir|may contain)[^()]*\)/gi, ' ') // already read as `mayContain`
    .replace(/\s+/g, ' ');
  const depth = depths(text);
  const items: string[] = [];
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    const decimal = c === ',' && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? '');
    const dash = /[-–]/.test(c) && text[i - 1] === ' ' && text[i + 1] === ' ';
    const sentence = c === '.' && /\s/.test(text[i + 1] ?? ' ');
    if (depth[i] === 0 && !decimal && (/[,;•·●|]/.test(c) || dash || sentence)) {
      items.push(current);
      current = '';
    } else current += c;
  }
  items.push(current);
  return items.map(cleanItem).filter((s) => /[a-zà-ÿœ]{2}|\be ?\d{3}/i.test(s) && !QUANTITY_ONLY.test(s));
}

function cleanItem(item: string): string {
  return item
    .replace(/\(?\s*<?\s*\d+(?:[.,]\d+)?\s*%\s*\)?/g, ' ')
    .replace(/[*°_†]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([),\]])/g, '$1')
    .replace(/^[\s.:;,\-–/)\]]+|[\s.:;,\-–/([]+$/g, '')
    .replace(/^(et|and)\s+/i, '')
    .trim();
}

function unique(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((s) => { const k = fold(s); return !seen.has(k) && seen.add(k); });
}

// --- API ---------------------------------------------------------------------

/** What follows an allergen statement, up to the end of the sentence. */
function statements(text: string, folded: string, re: RegExp, titles: Title[]): string[] {
  const out: string[] = [];
  for (const m of folded.matchAll(new RegExp(re.source, 'g'))) {
    const start = m.index + m[0].length;
    const nextTitle = titles.find((t) => t.start >= start)?.start ?? Infinity;
    const rest = text.slice(start, Math.min(nextTitle, start + 300));
    const stop = firstOutside(fold(rest), depths(rest), /\.(\s|$)|\n\s*\n/, END, MAY_CONTAIN, CONTAINS);
    out.push(...splitItems(rest.slice(0, stop)));
  }
  return unique(out);
}

/** Words cut at the end of a line must be put back together first: see `joinCutWords`. */
export function parseLabel(ocrText: string): ParsedLabel {
  const text = ocrText.normalize('NFC').replace(/[^\S\n]+\n/g, '\n');
  const folded = fold(text);
  const titles = findTitles(folded);

  const ingredients = titles.flatMap((title, i) => {
    if (title.kind === 'foreign') return [];
    const body = text.slice(title.end, titles[i + 1]?.start ?? text.length);
    const f = folded.slice(title.end, title.end + body.length);
    const depth = depths(body);
    const stop = Math.min(sentenceEnd(body, depth), firstOutside(f, depth, END, MAY_CONTAIN, CONTAINS));
    return splitItems(body.slice(0, stop));
  });

  return {
    ingredients: unique(ingredients),
    contains: statements(text, folded, CONTAINS, titles),
    mayContain: statements(text, folded, MAY_CONTAIN, titles),
  };
}
