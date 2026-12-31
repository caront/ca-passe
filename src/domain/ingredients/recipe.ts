import { cleanItem, isItem, splitOutside } from './items';
import { fold } from './text';

/*
 * Recipe: one ingredient per line, most of them after a quantity.
 * Only known quantities, units and preparation words are removed. Anything else stays, even if it looks odd:
 * removing an ingredient by mistake would hide an allergen.
 */

const BULLET = /^[\s\-–•·●*▢□☐✓]+/;
/** "½" is often read as "%". */
const NUMBER = '[\\d½¼¾⅓⅔⅛%](?:[\\d\\s.,/½¼¾⅓⅔⅛%]*[\\d½¼¾⅓⅔⅛%])?';
const QUANTITY = new RegExp(`^(?:(?:about|environ|~|≈)\\s*)?${NUMBER}(?:\\s*(?:-|–|x|×|à|to|or|ou)\\s*${NUMBER})*\\s*(?=[^\\d\\s]|$)`, 'i');
const ARTICLE = /^(?:an?|one|two|three|a few|une?|deux|trois|quelques)\s+/i;
const SIZE = /^(?:small|medium|large|big|heaping|petite?s?|moyen(?:ne)?s?|gros(?:se)?s?|grande?s?|bonne)\s+/i;

const SPOONS = 'c(?:uill?[eè]res?|\\.)?\\s*[àa]\\.?\\s*(?:soupe|th[ée]|caf[ée]|[stc]\\.?)|c\\.?\\s?[sc]\\.?';
/** "lbs" is often read as "|bs". */
const MEASURES = `[l|i1]bs?\\.?|oz\\.?|ounces?|pounds?|m?g|kg|[mcd]?l|grams?|grammes?|lit(?:er|re)s?|cups?|tasses?|tsps?\\.?|tbsps?\\.?|teaspoons?|tablespoons?|pints?|quarts?|${SPOONS}`;
const PORTIONS = 'cloves?|cans?|jars?|packages?|pkgs?\\.?|packets?|sticks?|bunch(?:es)?|sprigs?|slices?|handfuls?|pinch(?:es)?|dash(?:es)?'
  + '|gousses?|bo[iî]tes?|conserves?|pots?|paquets?|sachets?|bottes?|brins?|branches?|feuilles?|tranches?|poign[ée]es?|pinc[ée]es?|filets?|verres?';
const UNIT = new RegExp(`^(?:${MEASURES}|${PORTIONS})(?=\\s)\\s+`, 'i');
const MEASURE_ONLY = new RegExp(`^(?:${MEASURES})$`, 'i');
/** Used without a number: "Pincée de sel". */
const LOOSE_UNIT = /^(?:handful|pinch|dash|poign[ée]e|pinc[ée]e)s?\s+/i;
const OF = /^(?:of\s+|des?\s+|du\s+|d['’]\s*)/i;

const ADVERB = '(?:(?:finely|thinly|roughly|coarsely|freshly|lightly|well|very|finement|grossi[eè]rement|l[ée]g[eè]rement|bien)\\s+)?';
const DONE_EN = 'chopped|sliced|diced|minced|grated|shredded|melted|softened|crushed|peeled|cubed|beaten|quartered|halved|drained|rinsed|trimmed|seeded|pitted|torn|divided|separated|sifted|packed';
const DONE_FR = '(?:battu|fondu|hach[ée]|[ée]minc[ée]|r[âa]p[ée]|coup[ée]|tranch[ée]|pel[ée]|[ée]pluch[ée]|[ée]cras[ée]|[ée]goutt[ée]|rinc[ée]|ramolli|d[ée]noyaut[ée]|s[ée]par[ée]|tamis[ée]|divis[ée]|cisel[ée])e?s?';
/** "finely chopped fresh rosemary" */
const DONE_BEFORE = new RegExp(`^${ADVERB}(?:${DONE_EN})\\s+`, 'i');
/** What may follow a comma without being an ingredient: "butter, divided". */
const NOTE = new RegExp(`^(?:${ADVERB}(?:${DONE_EN}|${DONE_FR})(?![\\p{L}])|optional|to taste|or to taste|cut (?:in|into)\\b|for (?:serving|garnish)|at room temp|plus more|facultati|optionnel|au go[uû]t|[àa] temp[ée]rature|en (?:d[ée]s|cubes|morceaux|rondelles|quartiers|tranches))`, 'iu');
/** "(398 ml)", "(about 2 cups)". Any other parenthesis may name an ingredient. */
const SIZE_IN_PARENTHESES = new RegExp(`\\(\\s*(?:about\\s+|environ\\s+)?${NUMBER}\\s*[-\\s]?(?:${MEASURES})\\s*\\)`, 'gi');

/** Starts the steps, or what follows them. Compared with the line from `fold`. */
const STEPS = /^(?:instructions?|directions?|method|methode|preparation|steps?|etapes?|marche a suivre|realisation|how to make|notes?|nutrition|valeurs? nutritives?|calories)\b/;
/** "1. Preheat the oven to…": a step, even when its title was missed. */
const NUMBERED_STEP = /^\d+[.)]\s+\p{L}+(?:\s+\S+){4}/u;
/** "For the sauce", "Pour la sauce :". */
const GROUP = /^(?:for the|pour (?:la|le|les|l['’]))(?![\p{L}])[^,\d]*$/iu;

const withoutQuantity = (line: string) => line.replace(SIZE_IN_PARENTHESES, ' ').replace(/\s+/g, ' ').trim().replace(QUANTITY, '');

/** A label has percentages ("12 % cacao") and codes, but no line after line of quantities. */
const startsWithQuantity = (line: string) => QUANTITY.test(line) && !/^\d[\d.,]*\s*%/.test(line) && /\p{L}{2}/u.test(line);

/** "2 cups flour, sifted" → "flour". Several items for "Salt, pepper" or "Salt + pepper". */
function lineItems(line: string): string[] {
  if (GROUP.test(line)) return [];
  // "For the crust:" is a heading, but "Flour: 2 cups" and "Topping: nuts" name an ingredient.
  const [, heading, rest] = /^([^:,]{2,40}?)\s*:\s*(.*)$/.exec(line) ?? [];
  if (heading !== undefined) {
    if (rest === '') return [];
    const items = lineItems(rest);
    return items.length > 0 ? items : lineItems(heading);
  }
  const parts = splitOutside(line.replace(/\s\+\s/g, ' , '), (c) => /[,;•·●]/.test(c)).map((p) => p.trim());
  return parts.filter((p, i) => i === 0 || !NOTE.test(p)).map(ingredientName).filter((s) => isItem(s) && !MEASURE_ONLY.test(s));
}

/** "3 c. à soupe de beurre" → "beurre". */
function ingredientName(part: string): string {
  const counted = withoutQuantity(part).replace(ARTICLE, '').replace(SIZE, '');
  const measured = counted !== part ? counted.replace(UNIT, '') : counted.replace(LOOSE_UNIT, '');
  const name = measured !== part ? measured.replace(OF, '') : measured;
  return cleanItem(name.replace(DONE_BEFORE, ''));
}

/** Ingredients of a recipe, from the text under its title. Null when it isn't one: most lines must start with a quantity. */
export function parseRecipe(body: string): string[] | null {
  const lines = body.split('\n').map((l) => l.replace(BULLET, '').trim()).filter(Boolean);
  const end = lines.findIndex((l) => STEPS.test(fold(l)) || NUMBERED_STEP.test(l));
  const list = end === -1 ? lines : lines.slice(0, end);
  const counted = list.filter(startsWithQuantity).length;
  if (counted < 3 || counted < list.length / 2) return null;
  return list.flatMap(lineItems);
}
