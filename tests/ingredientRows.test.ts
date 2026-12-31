import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AllergenId } from '../src/domain/allergens';
import { rowsForLabel, rowsForProduct } from '../src/domain/ingredientRows';
import { splitList } from '../src/domain/ingredients/parse';
import { verdictForLabel } from '../src/domain/labelVerdict';
import { verdictForProduct, type Product } from '../src/domain/verdict';

const profile = (allergens: AllergenId[], custom: string[] = []) => ({ allergens, custom });
const label = (text: string, p = profile(['milk', 'peanut'])) =>
  rowsForLabel(text, p, verdictForLabel(text, p)).map((r) => [r.text, r.level]);
const base: Product = { code: '', name: '', brand: '', allergensTags: [], tracesTags: [], ingredientsFr: '', ingredientsEn: '', ingredientsOther: '', soldInCanada: true };
const rows = (p: Partial<Product>, shown: string, who = profile(['milk', 'peanut'])) => {
  const product = { ...base, ...p };
  return rowsForProduct(product, shown, who, verdictForProduct(product, who));
};
const levels = (p: Partial<Product>, shown: string, who?: ReturnType<typeof profile>) => rows(p, shown, who).map((r) => [r.text, r.level]);

test('scanned label: one level per ingredient, never "ok"', () => {
  assert.deepEqual(label('Ingrédients : sucre, lait écrémé, sel. Peut contenir : arachides.'), [
    ['sucre', 'check'], ['lait écrémé', 'no'], ['sel', 'check'], ['arachides', 'attention'],
  ]);
  assert.deepEqual(label('sucre, lait, sel'), []);
});

test('scanned label: cut and misread words', () => {
  assert.deepEqual(label('Ingredients: sugar, tree-\nnuts, salt', profile(['tree-nuts'])).map((r) => r[1]), ['check', 'no', 'check']);
  assert.deepEqual(label('Ingrédients : sucre, noi-\nsettes, CUFS', profile(['tree-nuts', 'egg'])).map((r) => r[1]), ['check', 'no', 'no']);
});

test('product: each ingredient on its own', () => {
  const fr = 'Sucre, _lait_ écrémé en poudre 8,7 %, chocolat (sucre, beurre), sel. Peut contenir des traces d’arachides.';
  assert.deepEqual(levels({ ingredientsFr: fr, allergensTags: ['en:milk'] }, fr), [
    ['Sucre', 'ok'], ['lait écrémé en poudre', 'no'], ['chocolat (sucre, beurre)', 'no'], ['sel', 'ok'], ['arachides', 'attention'],
  ]);
  assert.deepEqual(rows({ ingredientsFr: fr }, fr)[1].causes.length, 1);
  assert.deepEqual(levels({ ingredientsEn: 'Sugar, milk' }, 'Sugar, milk'), [['Sugar', 'ok'], ['milk', 'no']]);
});

test('product: a declared allergen that no row explains leaves no row "ok"', () => {
  assert.deepEqual(levels({ ingredientsFr: 'Sucre, sel', allergensTags: ['en:milk'] }, 'Sucre, sel'), [['Sucre', 'check'], ['sel', 'check']]);
  // Found only in the other language's list.
  assert.deepEqual(levels({ ingredientsFr: 'Sucre, sel', ingredientsEn: 'Sugar, milk' }, 'Sucre, sel'), [['Sucre', 'check'], ['sel', 'check']]);
});

test('product: the name does not flag every ingredient, and a custom allergy is never "ok"', () => {
  assert.deepEqual(levels({ name: 'Compote de pomme', ingredientsFr: 'Pomme, sucre' }, 'Pomme, sucre', profile([], ['pomme'])), [['Pomme', 'no'], ['sucre', 'check']]);
});

test('product in a language the app does not read: no rows', () => {
  assert.deepEqual(rows({ ingredientsOther: 'Zucker, Milch' }, 'Zucker, Milch'), []);
});

test('a known list is never cut short', () => {
  assert.deepEqual(splitList('Ingrédients : fromage fabriqué avec du lait, sel. Peut contenir : noix. Contient du soja, eau'), {
    ingredients: ['fromage fabriqué avec du lait', 'sel', 'Contient du soja', 'eau'], mayContain: ['noix'],
  });
  assert.deepEqual(splitList('Sel. Peut contenir des arachides, du lait et des noix.').mayContain, ['arachides', 'lait et des noix']);
});
