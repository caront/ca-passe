import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOODS } from '../src/domain/foods';
import { addEntry, HISTORY_MAX, parseHistory, suggestFoods, type HistoryEntry } from '../src/domain/history';

const id = (name: string) => FOODS.find((f) => f.name === name)!.id;
const food = (name: string, at = 1): HistoryEntry => ({ kind: 'food', id: id(name), at });
const names = (h: HistoryEntry[]) => suggestFoods(h).map((f) => f.name);

test('historique : plus récent en tête, sans doublon, borné', () => {
  let h: HistoryEntry[] = [];
  h = addEntry(h, food('Pomme', 1));
  h = addEntry(h, { kind: 'query', text: 'Nutella', at: 2 });
  h = addEntry(h, food('Pomme', 3));
  assert.deepEqual(h.map((e) => e.at), [3, 2]);
  h = addEntry(h, { kind: 'query', text: ' nutella ', at: 4 }); // same search, different case
  assert.equal(h.length, 2);
  assert.equal(addEntry(h, { kind: 'query', text: '  ', at: 5 }).length, 2);
  for (let i = 0; i < 40; i++) h = addEntry(h, { kind: 'product', code: String(i), name: 'P', brand: '', at: i });
  assert.equal(h.length, HISTORY_MAX);
});

test('historique : stockage abîmé ou ancien', () => {
  assert.deepEqual(parseHistory(null), []);
  assert.deepEqual(parseHistory({}), []);
  const h = parseHistory([food('Pomme'), { kind: 'food', id: 'disparu', at: 1 }, { kind: 'query', text: 3, at: 1 }, 'x']);
  assert.equal(h.length, 1);
});

test('suggestions : proches de ce qui a été cherché, jamais déjà vu', () => {
  const houmous = names([food('Houmous')]);
  assert.ok(houmous.includes('Falafel') || houmous.includes('Pois chiche'), houmous.join());
  assert.ok(!houmous.includes('Houmous'));

  const mangue = names([food('Mangue')]);
  assert.ok(mangue.some((n) => ['Ananas', 'Papaye', 'Banane', 'Kiwi'].includes(n)), mangue.join());

  // A packaged product or a query helps too: "gruau" is another name for oats.
  assert.ok(names([{ kind: 'product', code: '1', name: 'Gruau rapide', brand: '', at: 1 }]).includes('Avoine'));
  assert.deepEqual(names([]), []);
});

test('history: scanned ingredient lists', () => {
  const scan = (id: string, at: number): HistoryEntry => ({ kind: 'label', id, text: 'Ingrédients : lait, sel', at });
  let h = addEntry([], scan('1', 1));
  h = addEntry(h, scan('2', 2));
  assert.equal(h.length, 2); // same text, two photos
  h = addEntry(h, scan('1', 3));
  assert.deepEqual(h.map((e) => e.at), [3, 2]);
  assert.deepEqual(parseHistory(JSON.parse(JSON.stringify(h))), h);
  // The id names a file: nothing but digits.
  assert.deepEqual(parseHistory([scan('../x', 1), { kind: 'label', id: '1', at: 1 }]), []);
  assert.deepEqual(suggestFoods(h), []);
});
