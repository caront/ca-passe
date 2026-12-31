import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALLERGENS, type AllergenId } from '../src/domain/allergens';
import { parseLabel } from '../src/domain/ingredients/parse';
import { verdictForLabel } from '../src/domain/labelVerdict';
import { t } from '../src/i18n';

const list = (text: string) => parseLabel(text).ingredients;
const reason = (text: string, id: AllergenId) => verdictForLabel(text, { allergens: [id], custom: [] }).reasons[0];

test('the list stops where the rest of the package starts', () => {
  assert.deepEqual(list('Biscuits, lait\nIngrédients : farine, sucre, sel.\nValeur nutritive par portion\nLipides 5 g'), ['farine', 'sucre', 'sel']);
  assert.deepEqual(list('INGREDIENTS: Rice, salt. Store in a cool, dry place. Made in Canada'), ['Rice', 'salt']);
  assert.deepEqual(list('Ingrédients : riz, sel\nFabriqué au Canada par ABC inc.'), ['riz', 'sel']);
});

test('parentheses and decimals are not split', () => {
  assert.deepEqual(list('Ingrédients : chocolat (sucre, cacao), sel 2,5 %, eau'), ['chocolat (sucre, cacao)', 'sel', 'eau']);
});

test('E numbers are kept', () => {
  assert.deepEqual(list('Ingrédients : eau, E621, E 220, B12, 5 %'), ['eau', 'E621', 'E 220']);
});

test('a line after a comma goes on with the list', () => {
  assert.deepEqual(list('Ingrédients : riz, \nprotéines de lait,\nla crème, sel\nLe goût du Québec'), ['riz', 'protéines de lait', 'la crème', 'sel']);
});

test('every allergen keyword is found in a list, wherever the line breaks', () => {
  // "energy drink" isn't an ingredient, and "Energy" starts the nutrition facts.
  for (const a of ALLERGENS) for (const k of a.keywords.filter((w) => w !== 'energy drink')) {
    for (const text of [`Ingrédients : eau, ${k}, sel, riz.`, `INGREDIENTS: WATER,\n${k.toUpperCase()}, SALT, RICE`, `Ingredients: water, salt, ${k}.`]) assert.equal(reason(text, a.id).level, 'no', text);
  }
});

test('a misread title is found, another word is not', () => {
  assert.deepEqual(list('lNGREDlENTS: Sugar, salt'), ['Sugar', 'salt']);
  assert.deepEqual(list('Voir les ingrédients en gras'), []);
  assert.deepEqual(list('sucre, sel, eau'), []);
});

test('allergen statements, with or without a colon', () => {
  const label = parseLabel('Ingredients: Sugar, salt. Contains milk and soy.\nMay contain peanuts, nuts.');
  assert.deepEqual(label.ingredients, ['Sugar', 'salt']);
  assert.deepEqual(label.contains, ['milk and soy']);
  assert.deepEqual(label.mayContain, ['peanuts', 'nuts']);
  assert.deepEqual(parseLabel('MAY CONTAIN PEANUTS\nCONTAINS: MILK').mayContain, ['PEANUTS']);
  assert.deepEqual(list('Ingredients: Water, contains 2% or less of: salt, milk').at(-1), 'milk');
});

test('only the list and the statements can say "no"', () => {
  const text = 'Délicieux avec du lait\nIngrédients : riz, sel.\nContient : soja';
  assert.equal(reason(text, 'soy').level, 'no');
  assert.equal(reason(text, 'milk').level, 'check');
  assert.equal(reason(text, 'milk').detail, t('verdict.label.elsewhere'));
  assert.equal(reason(text, 'egg').detail, t('verdict.product.notRead'));
});

test('a list without its title is never a "yes"', () => {
  assert.equal(reason('sucre, lait, sel', 'milk').level, 'check');
  assert.equal(reason('sucre, lait, sel', 'milk').detail, t('verdict.label.elsewhere'));
  assert.equal(reason('sucre, lait, sel', 'egg').detail, t('verdict.label.noList'));
});

test('words cut in two, in capitals too', () => {
  assert.equal(reason('INGRÉDIENTS : SUCRE, NOI-\nSETTES, SEL', 'tree-nuts').level, 'no');
  assert.equal(reason('INGREDIENTS: SUGAR, TREE-\nNUTS, SALT', 'tree-nuts').level, 'no');
});
