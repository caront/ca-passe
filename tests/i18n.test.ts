import './loadFoods';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { ALLERGEN_IDS } from '../src/domain/allergens';
import { foodName, FOODS } from '../src/domain/foods';
import { searchFoods, verdictForFood } from '../src/domain/verdict';
import { i18n, setLocale } from '../src/i18n';
import en from '../src/i18n/locales/en.json';
import fr from '../src/i18n/locales/fr.json';

afterEach(() => setLocale('fr'));

const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

test('fr and en have the same keys', () => {
  assert.deepEqual(keys(en).sort(), keys(fr).sort());
});

test('every allergen has a name and a description in both languages', () => {
  for (const id of ALLERGEN_IDS) {
    assert.ok(keys(fr).includes(`allergens.${id}.about`), id);
    assert.ok(keys(fr).includes(`allergens.${id}.label`), id);
  }
});

test('device language picks the locale, unknown falls back to English', () => {
  setLocale('fr');
  assert.equal(i18n.locale, 'fr');
  setLocale('de');
  assert.equal(i18n.locale, 'en');
});

test('verdict reasons follow the locale', () => {
  const hummus = FOODS.find((f) => f.name === 'Hummus')!;
  const profile = { allergens: ['sesame' as const], custom: [] };
  assert.equal(verdictForFood(hummus, profile).reasons[0].label, 'Sésame');
  setLocale('en');
  const r = verdictForFood(hummus, profile).reasons[0];
  assert.equal(r.label, 'Sesame');
  assert.equal(r.detail, 'In the usual recipe.');
});

test('every food has a French name', () => {
  for (const f of FOODS) assert.ok(f.nameFr.trim(), `${f.name} has no French name`);
});

test('food names follow the locale, search understands both languages', () => {
  const names = (q: string) => searchFoods(q).map((f) => f.name);
  const apple = FOODS.find((f) => f.name === 'Apple')!;
  assert.equal(foodName(apple), 'Pomme');
  assert.equal(names('eggplant')[0], 'Eggplant');
  assert.equal(names('aubergine')[0], 'Eggplant');
  assert.equal(names('pomme')[0], 'Apple');
  setLocale('en');
  assert.equal(foodName(apple), 'Apple');
  assert.equal(names('apple')[0], 'Apple');
  assert.equal(names('pomme')[0], 'Apple');
  assert.equal(names('houmous')[0], 'Hummus');
  assert.equal(names('shepherd')[0], "Shepherd's pie");
});

test('an English custom allergy matches the food', () => {
  const apple = FOODS.find((f) => f.name === 'Apple')!;
  assert.equal(verdictForFood(apple, { allergens: [], custom: ['apple'] }).level, 'no');
});
