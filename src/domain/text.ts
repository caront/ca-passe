/** Texte prêt à comparer : minuscules, sans accents ni ponctuation, œ → oe, pluriels simples enlevés. */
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

/** Cherche une expression entière dans un texte déjà passé par `canon`. */
export function includesPhrase(canonText: string, phrase: string): boolean {
  const p = canon(phrase);
  return p.length > 0 && ` ${canonText} `.includes(` ${p} `);
}

/** Retire des expressions d'un texte déjà passé par `canon`. */
export function dropPhrases(canonText: string, phrases: readonly string[]): string {
  let out = ` ${canonText} `;
  for (const phrase of phrases) {
    const p = ` ${canon(phrase)} `;
    while (out.includes(p)) out = out.replace(p, ' # ');
  }
  return out.trim();
}
