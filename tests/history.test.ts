import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOODS } from '../src/domain/foods';
import { addEntry, HISTORY_MAX, parseHistory, suggestFoods, type HistoryEntry } from '../src/domain/history';

const id = (name: string) => FOODS.find((f) => f.name === name)!.id;
const food = (name: string, at = 1): HistoryEntry => ({ kind: 'food', id: id(name), at });
const names = (h: HistoryEntry[]) => suggestFoods(h).map((f) => f.name);

test('history: newest first, no duplicate, capped', () => {
  let h: HistoryEntry[] = [];
  h = addEntry(h, food('Apple', 1));
  h = addEntry(h, { kind: 'query', text: 'Nutella', at: 2 });
  h = addEntry(h, food('Apple', 3));
  assert.deepEqual(h.map((e) => e.at), [3, 2]);
  h = addEntry(h, { kind: 'query', text: ' nutella ', at: 4 }); // same search, different case
  assert.equal(h.length, 2);
  assert.equal(addEntry(h, { kind: 'query', text: '  ', at: 5 }).length, 2);
  for (let i = 0; i < 40; i++) h = addEntry(h, { kind: 'product', code: String(i), name: 'P', brand: '', at: i });
  assert.equal(h.length, HISTORY_MAX);
});

test('history: damaged or old stored data', () => {
  assert.deepEqual(parseHistory(null), []);
  assert.deepEqual(parseHistory({}), []);
  const h = parseHistory([food('Apple'), { kind: 'food', id: 'gone', at: 1 }, { kind: 'query', text: 3, at: 1 }, 'x']);
  assert.equal(h.length, 1);
});

test('suggestions: close to what was searched, never already seen', () => {
  const hummus = names([food('Hummus')]);
  assert.ok(hummus.includes('Falafel') || hummus.includes('Chickpea'), hummus.join());
  assert.ok(!hummus.includes('Hummus'));

  const mango = names([food('Mango')]);
  assert.ok(mango.some((n) => ['Pineapple', 'Papaya', 'Banana', 'Kiwi'].includes(n)), mango.join());

  // A packaged product or a query helps too: "gruau" is another name for oats.
  assert.ok(names([{ kind: 'product', code: '1', name: 'Gruau rapide', brand: '', at: 1 }]).includes('Oats'));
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
