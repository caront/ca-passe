import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestAllergens } from '../src/domain/suggest';

const ids = (q: string) => suggestAllergens(q).map((s) => s.id);

test('suggestions: by name, synonym or keyword', () => {
  assert.equal(ids('lactose')[0], 'lactose');
  assert.equal(ids('Cacahuètes')[0], 'peanut');
  assert.deepEqual(ids('xylitol'), ['polyols']);
  assert.ok(ids('E420').includes('sorbitol'));
  assert.ok(ids('ail').includes('fructans'));
  assert.ok(ids('café').includes('caffeine'));
  assert.ok(ids('MSG').includes('glutamate'));
});

test('suggestions: by food', () => {
  const pomme = ids('pomme');
  assert.ok(pomme.includes('fructose') && pomme.includes('sorbitol'));
  assert.ok(ids('pain').includes('fructans'));
  assert.ok(ids('cajou').includes('tree-nuts') && ids('cajou').includes('gos'));
});

test('suggestions: false friends and empty searches', () => {
  const patate = ids('pomme de terre');
  assert.ok(!patate.includes('fructose') && !patate.includes('sorbitol'), patate.join());
  assert.ok(!ids('lait de coco').includes('milk'));
  assert.deepEqual(ids('a'), []);
  assert.deepEqual(ids('durian'), []);
});
