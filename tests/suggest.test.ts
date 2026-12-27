import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestAllergens } from '../src/domain/suggest';

const ids = (q: string) => suggestAllergens(q).map((s) => s.id);

test('suggestions : par nom, synonyme ou mot-clé', () => {
  assert.equal(ids('lactose')[0], 'lactose');
  assert.equal(ids('Cacahuètes')[0], 'arachide');
  assert.deepEqual(ids('xylitol'), ['polyols']);
  assert.ok(ids('E420').includes('sorbitol'));
  assert.ok(ids('ail').includes('fructanes'));
  assert.ok(ids('café').includes('cafeine'));
  assert.ok(ids('MSG').includes('glutamate'));
});

test('suggestions : par aliment', () => {
  const pomme = ids('pomme');
  assert.ok(pomme.includes('fructose') && pomme.includes('sorbitol'));
  assert.ok(ids('pain').includes('fructanes'));
  assert.ok(ids('cajou').includes('noix') && ids('cajou').includes('gos'));
});

test('suggestions : faux amis et requêtes vides', () => {
  const patate = ids('pomme de terre');
  assert.ok(!patate.includes('fructose') && !patate.includes('sorbitol'), patate.join());
  assert.ok(!ids('lait de coco').includes('lait'));
  assert.deepEqual(ids('a'), []);
  assert.deepEqual(ids('durian'), []);
});
