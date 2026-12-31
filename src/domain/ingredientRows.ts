import { parseLabel, splitList, type SplitList } from './ingredients/parse';
import { splitCutWords } from './ingredients/text';
import { fixMisreads, productFromLabel } from './label';
import { byLevel, verdictForProduct, type Level, type Product, type Profile, type Reason, type Verdict } from './verdict';

/** One ingredient of a list, with its own level. */
export interface IngredientRow {
  text: string;
  level: Level;
  /** What it was flagged for: names of allergies or intolerances. */
  causes: string[];
  /** From a "may contain" statement. */
  trace: boolean;
}

const flagged = (r: Reason) => r.level === 'no' || r.level === 'attention';
const keyOf = (r: Reason) => r.id ?? r.label;

/** `judge` gives the verdict of a text as if it were the whole list; `whole` is the verdict shown for the product. */
function toRows(list: SplitList, judge: (text: string) => Verdict, whole: Verdict): IngredientRow[] {
  const judged = [
    ...list.ingredients.map((text) => ({ text, trace: false, reasons: judge(text).reasons })),
    ...list.mayContain.map((text) => ({ text, trace: true, reasons: judge(`Peut contenir : ${text}`).reasons })),
  ];
  const explained = new Set(judged.flatMap((r) => r.reasons.filter(flagged).map(keyOf)));
  // An allergen declared by the product, but found in no row, may be in any of them: none can be "ok".
  const unexplained = whole.reasons.some((r) => flagged(r) && !explained.has(keyOf(r)));
  return judged.map(({ text, trace, reasons }) => {
    const { level } = byLevel(reasons);
    return { text, trace, level: level === 'ok' && unexplained ? 'check' : level, causes: reasons.filter(flagged).map((r) => r.label) };
  });
}

/** Rows of a photographed label. Never "ok", like its verdict (see `labelText`). Empty when the list has no title. */
export function rowsForLabel(text: string, profile: Profile, whole: Verdict): IngredientRow[] {
  const list = parseLabel(text);
  if (list.ingredients.length === 0) return [];
  // "tree-⏎nuts" is two words and "noi-⏎settes" is one: each row is judged in both forms.
  const halves = parseLabel(splitCutWords(text));
  const others = new Map([
    ...pairs(list.ingredients, halves.ingredients), ...pairs(list.mayContain, halves.mayContain),
  ]);
  const base = productFromLabel('');
  return toRows(list, (item) => {
    const joined = item.replace(/^Peut contenir : /, '');
    const other = others.get(joined);
    const labelText = fixMisreads(plain(other && other !== joined ? `${item} , ${other}` : item));
    return verdictForProduct({ ...base, ingredientsFr: labelText, labelText }, profile);
  }, whole);
}

/** Rows of the list shown for a packaged product. Empty when its language isn't read: nothing can be said then. */
export function rowsForProduct(product: Product, shown: string, profile: Profile, whole: Verdict): IngredientRow[] {
  const english = shown === product.ingredientsEn && shown !== product.ingredientsFr;
  if (!english && shown !== product.ingredientsFr) return [];
  // Name and declared allergens are about the whole product, not about one ingredient.
  const base: Product = { ...product, name: '', allergensTags: [], tracesTags: [], ingredientsFr: '', ingredientsEn: '' };
  return toRows(splitList(shown), (item) => verdictForProduct({ ...base, [english ? 'ingredientsEn' : 'ingredientsFr']: plain(item) }, profile), whole);
}

/** A period would end the "may contain" statement put before the text. */
const plain = (text: string) => text.replace(/\./g, ' ');

const pairs = (a: string[], b: string[]): [string, string][] => (a.length === b.length ? a.map((x, i) => [x, b[i]]) : []);
