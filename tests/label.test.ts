import './loadFoods';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ALLERGENS, type AllergenId } from '../src/domain/allergens';
import { labelSummary, looksLikeIngredients, productFromLabel } from '../src/domain/label';
import { verdictForProduct } from '../src/domain/verdict';

const level = (text: string, allergens: AllergenId[], custom: string[] = []) =>
  verdictForProduct(productFromLabel(text), { allergens, custom }).level;

test('a scanned label never gives "ok": a word can be missing or misread', () => {
  for (const a of ALLERGENS) assert.equal(level('Ingrédients : eau, sel, riz.', [a.id]), 'confirmer', a.id);
  assert.equal(level('Ingrédients : eau, sel, riz.', [], ['kiwi']), 'confirmer');
});

test('a scanned label is read in French and in English', () => {
  assert.equal(level('INGRÉDIENTS : Sucre, lait écrémé en\npoudre, sel.', ['lait']), 'non');
  assert.equal(level('INGREDIENTS: Sugar, skim milk\npowder, salt.', ['lait']), 'non');
  assert.equal(level('Ingrédients : sucre, sel. Peut contenir : arachides.', ['arachide']), 'attention');
  assert.equal(level('Ingrédients : lait de\ncoco, sel.', ['lait']), 'confirmer');
});

test('a word cut at the end of a line is found, in one piece or two', () => {
  assert.equal(level('Ingrédients : sucre, noi-\nsettes, sel', ['noix']), 'non');
  assert.equal(level('Ingredients: sugar, tree-\nnuts, salt', ['noix']), 'non');
  assert.equal(productFromLabel('sucre, noi-\nsettes').ingredientsFr, 'sucre, noisettes');
});

test('a missed period does not turn an ingredient into a trace', () => {
  assert.equal(level('PEUT CONTENIR ARACHIDES\nINGREDIENTS: SUGAR, MILK', ['lait']), 'non');
  assert.equal(level('MAY CONTAIN PEANUTS\nCONTAINS: MILK', ['lait']), 'non');
  assert.equal(level('MAY CONTAIN PEANUTS\nCONTAINS: MILK', ['arachide']), 'attention');
});

test('"œuf" survives the usual misreadings', () => {
  for (const w of ['ŒUFS', 'CUFS', 'OUFS', 'CEUFS', 'OEUFS', '0EUFS']) assert.equal(level(`CONTIENT : BLÉ, ${w}, LAIT.`, ['oeuf']), 'non', w);
  for (const w of ['bœuf', 'boeuf', 'BCUF']) assert.equal(level(`Ingrédients : ${w}, sel, eau.`, ['oeuf']), 'confirmer', w);
});

test('only a text that looks like an ingredient list is accepted', () => {
  assert.ok(looksLikeIngredients('Ingrédients : eau, sel'));
  assert.ok(looksLikeIngredients('sugar, palm oil, salt'));
  assert.ok(!looksLikeIngredients(''));
  assert.ok(!looksLikeIngredients('Biscuits au chocolat 250 g'));
});

test('the test page (tests/labels.html) announces the right answers', () => {
  const html = readFileSync(new URL('./labels.html', import.meta.url), 'utf8');
  const json = html.match(/id="data">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(json);
  const labels: { name: string; text: string; expected: Partial<Record<AllergenId, string>> }[] = JSON.parse(json);
  for (const l of labels) {
    assert.equal(looksLikeIngredients(l.text), Object.keys(l.expected).length > 0, l.name);
    for (const [a, want] of Object.entries(l.expected)) assert.equal(level(l.text, [a as AllergenId]), want, `${l.name}: ${a}`);
  }
});

test('a scan is summed up by the start of its list', () => {
  assert.equal(labelSummary('INGRÉDIENTS : Sucre, noi-\nsettes,\nsel.'), 'Sucre, noisettes, sel.');
  assert.equal(labelSummary('sucre, sel'), 'sucre, sel');
});
