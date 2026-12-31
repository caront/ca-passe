import { splitItems } from './items';
import { CONTAINS, END, MAY_CONTAIN } from './listEnd';
import { depths, firstOutside, fold, unique } from './text';
import type { Title } from './titles';

/** What follows an allergen statement, up to the end of the sentence. */
export function statements(text: string, folded: string, re: RegExp, titles: Title[]): string[] {
  const out: string[] = [];
  for (const m of folded.matchAll(new RegExp(re.source, 'g'))) {
    const start = m.index + m[0].length;
    const nextTitle = titles.find((t) => t.start >= start)?.start ?? Infinity;
    const rest = text.slice(start, Math.min(nextTitle, start + 300));
    const stop = firstOutside(fold(rest), depths(rest), /\.(\s|$)|\n\s*\n/, END, MAY_CONTAIN, CONTAINS);
    // "peut contenir des traces de…" is two statements: nothing but "des" in the first.
    out.push(...splitItems(rest.slice(0, stop)).filter((x) => !/^(des?|du|les|some|the)$/i.test(x))
      .map((x) => x.replace(/^(?:(?:des?|du|les|la|le|some|the)\s+|[dl]['’]\s*)(?=\S)/i, '')));
  }
  return unique(out);
}
