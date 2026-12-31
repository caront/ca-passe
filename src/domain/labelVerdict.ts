import { t } from '../i18n';
import { parseLabel } from './ingredientText';
import { fixMisreads, joinCutWords, productFromLabel, splitCutWords } from './label';
import { byLevel, verdictForProduct, type Product, type Profile, type Reason, type Verdict } from './verdict';

/** The list and allergen statements found on the label, without the rest of the package. */
function cleanedProduct(text: string): Product {
  // "tree-⏎nuts" is two words and "noi-⏎settes" is one: the verdict looks for both forms.
  const labels = [joinCutWords(text), splitCutWords(text)].map(parseLabel);
  const flat = (items: string[]) => fixMisreads(items.join(', ').replace(/\./g, ' '));
  const present = flat(labels.flatMap((l) => [...l.ingredients, ...l.contains]));
  const traces = flat(labels.flatMap((l) => l.mayContain));
  const labelText = `${present}. ${traces && `Peut contenir : ${traces}`}`;
  return { ...productFromLabel(text), ingredientsFr: labelText, labelText };
}

/**
 * Verdict of a photographed label. Only the cleaned list and the allergen statements can say "no" or "careful":
 * a word read elsewhere on the package (brand, recipe, slogan) gives "check first".
 * Never "yes": `labelText` rules it out (see `verdictForProduct`).
 */
export function verdictForLabel(text: string, profile: Profile): Verdict {
  const noList = parseLabel(joinCutWords(text)).ingredients.length === 0;
  const key = (r: Reason) => r.id ?? r.label;
  const whole = new Map(verdictForProduct(productFromLabel(text), profile).reasons.map((r) => [key(r), r.level]));

  const reasons = verdictForProduct(cleanedProduct(text), profile).reasons.map((r): Reason => {
    if (r.level !== 'check') return r;
    const elsewhere = whole.get(key(r));
    if (elsewhere === 'no' || elsewhere === 'attention') return { ...r, detail: t('verdict.label.elsewhere') };
    return noList ? { ...r, detail: t('verdict.label.noList') } : r;
  });
  return byLevel(reasons);
}
