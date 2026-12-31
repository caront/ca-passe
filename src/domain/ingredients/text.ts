/** No accents or capitals, one character for one character: positions stay valid in the original. */
export function fold(text: string): string {
  return Array.from({ length: text.length }, (_, i) => {
    const c = text[i]!.normalize('NFD')[0]!.toLowerCase();
    return c.length === 1 ? c : text[i]!;
  }).join('');
}

const MAX_PAREN = 600;

/** Parenthesis depth at each position. One that never closes, or closes very far (misread), is ignored. */
export function depths(text: string): number[] {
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

/** First match outside parentheses. */
export function firstOutside(folded: string, depth: number[], ...patterns: RegExp[]): number {
  let first = Infinity;
  for (const re of patterns) {
    for (const m of folded.matchAll(new RegExp(re.source, 'g'))) {
      if (depth[m.index] === 0) { first = Math.min(first, m.index); break; }
    }
  }
  return first;
}

export function unique(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((s) => { const k = fold(s); return !seen.has(k) && seen.add(k); });
}

/** A word cut at the end of a line: "noi-⏎settes". */
export const BROKEN_WORD = /(\p{L}+)[-‐‑\u00ad][^\S\n]*\n\s*(\p{L}+)/gu;
/** "noi-⏎settes" → "noisettes". */
export const joinCutWords = (text: string) => text.replace(BROKEN_WORD, '$1$2');
/** "tree-⏎nuts" → "tree nuts". */
export const splitCutWords = (text: string) => text.replace(BROKEN_WORD, '$1 $2');
