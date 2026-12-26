/** Text ready for comparison: lowercase, no accents or punctuation, œ → oe, simple plurals removed. */
export function canon(input: string): string {
  return input
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w))
    .join(' ');
}

/** Looks for a whole phrase in text already passed through `canon`. */
export function includesPhrase(canonText: string, phrase: string): boolean {
  const p = canon(phrase);
  return p.length > 0 && ` ${canonText} `.includes(` ${p} `);
}

/** Removes phrases from text already passed through `canon`. */
export function dropPhrases(canonText: string, phrases: readonly string[]): string {
  let out = ` ${canonText} `;
  for (const phrase of phrases) {
    const p = ` ${canon(phrase)} `;
    while (out.includes(p)) out = out.replace(p, ' # ');
  }
  return out.trim();
}
