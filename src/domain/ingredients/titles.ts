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

export interface Title { kind: 'read' | 'foreign'; start: number; end: number }

export function findTitles(folded: string): Title[] {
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
