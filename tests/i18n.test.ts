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
  const houmous = FOODS.find((f) => f.name === 'Houmous')!;
  const profile = { allergens: ['sesame' as const], custom: [] };
  assert.equal(verdictForFood(houmous, profile).reasons[0].label, 'Sésame');
  setLocale('en');
  const r = verdictForFood(houmous, profile).reasons[0];
  assert.equal(r.label, 'Sesame');
  assert.equal(r.detail, 'In the usual recipe.');
});

test('every food has an English name', () => {
  for (const f of FOODS) assert.ok(f.nameEn.trim(), `${f.name} has no English name`);
});

test('food names follow the locale, search understands both languages', () => {
  const names = (q: string) => searchFoods(q).map((f) => f.name);
  const pomme = FOODS.find((f) => f.name === 'Pomme')!;
  assert.equal(foodName(pomme), 'Pomme');
  assert.equal(names('eggplant')[0], 'Aubergine');
  assert.equal(names('pomme')[0], 'Pomme');
  setLocale('en');
  assert.equal(foodName(pomme), 'Apple');
  assert.equal(names('apple')[0], 'Pomme');
  assert.equal(names('pomme')[0], 'Pomme');
  assert.equal(names('houmous')[0], 'Houmous');
  assert.equal(names('shepherd')[0], 'Pâté chinois');
});

test('an English custom allergy matches the food', () => {
  const pomme = FOODS.find((f) => f.name === 'Pomme')!;
  assert.equal(verdictForFood(pomme, { allergens: [], custom: ['apple'] }).level, 'non');
});
