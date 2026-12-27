import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOODS, loadFoods, type FoodRows } from '../src/domain/foods';
import { isKnownCustom, verdictForFood } from '../src/domain/verdict';

// Its own file: it replaces the food list, which the other tests share.
const rows = (names: string[]): FoodRows => ({
  foods: names.map((name, i) => ({ id: i + 1, name, name_en: '', kind: 'nature', base: '', base_en: '' })),
  aliases: [], families: [], allergens: [],
});

test('a custom allergy is looked up again when foods are reloaded', () => {
  const profile = { allergens: [], custom: ['kiwi'] };
  assert.equal(isKnownCustom('kiwi'), false); // nothing loaded yet

  loadFoods(rows(['Kiwi', 'Mangue']));
  assert.equal(isKnownCustom('kiwi'), true);
  assert.equal(verdictForFood(FOODS[0], profile).level, 'non');
  assert.equal(verdictForFood(FOODS[1], profile).level, 'ok');

  // The database no longer knows the term: a remembered "ok" would break "missing information is never a yes".
  loadFoods(rows(['Mangue']));
  assert.equal(isKnownCustom('kiwi'), false);
  assert.equal(verdictForFood(FOODS[0], profile).level, 'confirmer');
});
