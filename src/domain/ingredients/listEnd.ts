import { firstOutside } from './text';

export const MAY_CONTAIN = /\b((peu(t|vent)|pouvant) (aussi |egalement )?contenir|may (also )?contain|traces? (de|d['’]|of|eventuelles?|possibles?)|presence (eventuelle|possible|fortuite)|possibles? traces?|(fabrique|produit|elabore|prepare|conditionne) dans une? [a-z]{2,}|(made|manufactured|produced|processed|packed) (in a|on|in) (facility|shared|equipment|factory)|products? in a facility)/;
/** "Contient : lait", but not "contient 2 % ou moins de…", which is part of the list. */
export const CONTAINS = /(?:(?:^|[.\n]\s*)(?:contient|contains)\b|\s(?:contient|contains)\s*:)(?!\s*:?\s*(?:\d|<|less|two|one|moins|au moins|un\b|deux))/;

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
export const END = new RegExp(`(?:^|[^a-z0-9])(?:${END_MARKERS.join('|')})|(?:\\.\\s+|(?<![,;:(])\\n\\s*)(?:${SENTENCE_MARKERS.join('|')})`);

/** Period outside parentheses, followed by text that no longer looks like a list. */
function sentenceEnd(text: string, depth: number[]): number {
  for (const m of text.matchAll(/\.(?=\s)/g)) {
    if (depth[m.index]! > 0 || m.index < 3) continue;
    const next = text.slice(m.index + 1, m.index + 100);
    if ((next.match(/[,;(]/g) ?? []).length < 2) return m.index;
  }
  return Infinity;
}

/** Where the ingredients stop. `folded` and `depth` are those of `text`. */
export const listEnd = (text: string, folded: string, depth: number[]): number =>
  Math.min(sentenceEnd(text, depth), firstOutside(folded, depth, END, MAY_CONTAIN, CONTAINS));
