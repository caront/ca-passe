import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALLERGENS, type AllergenId } from '../src/domain/allergens';
import { FOODS, parseFoods } from '../src/domain/foods';
import { canon, dropPhrases, includesPhrase } from '../src/domain/text';
import { findStandard, isKnownCustom, searchFoods, verdictForFood, verdictForProduct, type Product, type Profile } from '../src/domain/verdict';

const p = (allergens: AllergenId[], custom: string[] = []): Profile => ({ allergens, custom });
const food = (name: string) => {
  const f = FOODS.find((x) => x.name === name);
  assert.ok(f, `food not in the database: ${name}`);
  return f;
};
const product = (over: Partial<Product>): Product => ({
  code: '1', name: 'Test', brand: '', allergensTags: [], tracesTags: [],
  ingredientsFr: '', ingredientsEn: '', ingredientsOther: '', soldInCanada: true, ...over,
});
const lvl = (name: string, prof: Profile) => verdictForFood(food(name), prof).level;
const plvl = (over: Partial<Product>, prof: Profile) => verdictForProduct(product(over), prof).level;

test('database: unique ids', () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
});

test('database: wheat implies gluten, and contains/may never overlap', () => {
  for (const f of FOODS) {
    if (f.contains.includes('wheat')) assert.ok(f.contains.includes('gluten'), f.name);
    if (f.may.includes('wheat')) assert.ok(f.may.includes('gluten') || f.contains.includes('gluten'), f.name);
    assert.deepEqual(f.may.filter((a) => f.contains.includes(a)), [], f.name);
  }
});

test('database: every allergen readable in the name or the recipe is listed', () => {
  for (const f of FOODS) {
    const text = canon([f.nameFr, ...f.aliases, f.base, f.baseFr].join(' . '));
    for (const a of ALLERGENS) {
      const word = [...a.keywords, ...(a.weakKeywords ?? [])].find((k) => includesPhrase(dropPhrases(text, a.ignore), k));
      if (word) assert.ok(f.contains.includes(a.id) || f.may.includes(a.id), `${f.name}: "${word}" but ${a.id} is not listed`);
    }
  }
});

test('database: every recipe exists in French and in English, with as many ingredients', () => {
  const count = (s: string) => s.split(', ').length;
  for (const f of FOODS) {
    assert.equal(f.base === '', f.baseFr === '', f.name);
    assert.equal(count(f.baseFr), count(f.base), f.name);
  }
});

test('custom allergy: an ingredient known only in English is found in the recipe', () => {
  assert.equal(lvl('Pesto', p([], ['basil'])), 'no');
});

test('foods: the four levels', () => {
  assert.equal(lvl('Hummus', p(['sesame'])), 'no');
  assert.equal(lvl('Bread', p(['sesame'])), 'attention');
  assert.equal(lvl('Poutine', p(['peanut'])), 'check');
  assert.equal(lvl('Apple', p(['peanut', 'milk'])), 'ok');
  assert.equal(lvl('Coconut', p(['tree-nuts'])), 'ok');
});

test('a dish never gives "ok"', () => {
  for (const f of FOODS.filter((x) => x.kind === 'recipe'))
    for (const a of ALLERGENS) assert.notEqual(verdictForFood(f, p([a.id])).level, 'ok', `${f.name}/${a.id}`);
});

test('custom allergies', () => {
  assert.equal(lvl('Kiwi', p([], ['kiwi'])), 'no');
  assert.equal(lvl('Apple', p([], ['kiwi'])), 'ok');
  assert.equal(lvl('Orange', p([], ['agrumes'])), 'no');
  assert.equal(lvl('Potato', p([], ['pomme'])), 'ok');
  assert.equal(lvl('Hummus', p([], ['agrumes'])), 'no'); // contains lemon
  assert.equal(lvl('Strawberry', p([], ['fraises'])), 'no');
  assert.equal(isKnownCustom('durian'), false);
  assert.equal(lvl('Apple', p([], ['durian'])), 'check');
});

test('synonyms', () => {
  assert.deepEqual(findStandard('Cacahuètes'), ['peanut']);
  assert.deepEqual(findStandard('fruits de mer'), ['crustaceans', 'molluscs']);
  assert.deepEqual(findStandard('kiwi'), []);
});

test('products: tags, text, traces', () => {
  assert.equal(plvl({ allergensTags: ['en:sesame-seeds'] }, p(['sesame'])), 'no');
  assert.equal(plvl({ ingredientsEn: 'Chickpeas, SESAME SEED PASTE (13%)' }, p(['sesame'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Sucre, cacao. Peut contenir des traces d’arachides et de lait.' }, p(['peanut'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre, cacao', tracesTags: ['en:nuts'] }, p(['tree-nuts'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Avoine', allergensTags: ['en:gluten'] }, p(['wheat'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Tomates, sel' }, p(['milk'])), 'ok');
});

test('products: false friends', () => {
  assert.equal(plvl({ ingredientsFr: 'Lait de coco, beurre de cacao, crème de tartre' }, p(['milk'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Lait de coco, lait écrémé' }, p(['milk'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Noix de coco, muscade' }, p(['tree-nuts'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Riz. Sans gluten.' }, p(['gluten'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Jaune d’œufs, sel' }, p(['egg'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'jambon moulé, sel' }, p(['molluscs'])), 'ok');
});

test('products: missing information is never "ok"', () => {
  assert.equal(plvl({}, p(['milk'])), 'check');
  assert.equal(plvl({ ingredientsOther: 'Zucker, Milch' }, p(['milk'])), 'check');
  assert.equal(plvl({ ingredientsEn: 'Sugar' }, p([], ['kiwi'])), 'check');
  assert.equal(plvl({ ingredientsFr: 'Sucre, arômes' }, p([], ['kiwi'])), 'check');
  assert.equal(plvl({ ingredientsFr: 'Purée de kiwi' }, p([], ['kiwi'])), 'no');
});

test('search: accents, plurals, aliases', () => {
  assert.equal(searchFoods('hummus')[0]?.name, 'Hummus');
  assert.equal(searchFoods('oeufs')[0]?.name, 'Egg');
  assert.equal(searchFoods('creme gla')[0]?.name, 'Ice cream');
  assert.equal(searchFoods('pommes')[0]?.name, 'Apple');
  assert.deepEqual(searchFoods('   '), []);
});

test('allergy to a single nut: other nuts stay "attention"', () => {
  assert.equal(lvl('Cashew', p([], ['cajou'])), 'no');
  assert.equal(lvl('Pistachio', p([], ['cajou'])), 'attention');
  assert.equal(lvl('Pesto', p([], ['cajou'])), 'attention');
  assert.equal(lvl('Cod', p([], ['saumon'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre, noisettes' }, p([], ['cajou'])), 'attention');
});

test('foods.db: loaded and checked', () => {
  assert.ok(FOODS.length > 100);
  const rows = (allergens: { allergen: string; level: string; source: string }[] = [], extra: { id: number; name: string; name_fr: string; kind: string; base: string; base_fr: string }[] = []) => ({
    foods: [{ id: 1, name: 'Test', name_fr: '', kind: 'whole', base: '', base_fr: '' }, ...extra],
    aliases: [], families: [],
    allergens: allergens.map((a) => ({ food_id: 1, ...a })),
  });
  assert.equal(parseFoods(rows())[0].id, 'test');
  assert.deepEqual(parseFoods(rows([{ allergen: 'lactose', level: 'may', source: 'fodmap' }]))[0].may, ['lactose']);
  // A typo in an id, or an id in the wrong table, must fail instead of giving a wrong verdict.
  assert.throws(() => parseFoods(rows([{ allergen: 'peanuts', level: 'contains', source: 'allergy' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'lactose', level: 'contains', source: 'allergy' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'milk', level: 'contains', source: 'fodmap' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'sorbitol', level: 'may', source: 'intolerance' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'milk', level: 'maybe', source: 'allergy' }])));
  assert.throws(() => parseFoods(rows([], [{ id: 2, name: 'test', name_fr: '', kind: 'whole', base: '', base_fr: '' }])));
  assert.throws(() => parseFoods({ ...rows(), foods: [{ id: 1, name: 'Test', name_fr: '', kind: 'dish', base: '', base_fr: '' }] }));
  assert.throws(() => parseFoods({ ...rows(), aliases: [{ food_id: 9, alias: 'x' }] }));
});

test('FODMAP: foods', () => {
  assert.equal(lvl('Apple', p(['fructose'])), 'no');
  assert.equal(lvl('Apple', p(['sorbitol'])), 'no');
  assert.equal(lvl('Kiwi', p(['fructose', 'sorbitol'])), 'ok');
  assert.equal(lvl('Avocado', p(['sorbitol'])), 'attention');
  assert.equal(lvl('Garlic', p(['fructans'])), 'no');
  assert.equal(lvl('Chickpea', p(['gos'])), 'no');
  assert.equal(lvl('Mushroom', p(['mannitol'])), 'no');
  assert.equal(lvl('Milk', p(['lactose'])), 'no');
  assert.equal(lvl('Cheese', p(['lactose'])), 'attention');
  assert.equal(lvl('Rice', p(['fructans', 'gos', 'lactose'])), 'ok');
});

test('FODMAP: products', () => {
  assert.equal(plvl({ ingredientsFr: 'Sucre, miel' }, p(['fructose'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Pommes de terre, huile, sel' }, p(['fructose', 'sorbitol'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Riz, sel' }, p(['lactose'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Lait de coco, eau' }, p(['lactose'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Lait sans lactose, ferments' }, p(['lactose'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre', allergensTags: ['en:milk'] }, p(['lactose'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre. Peut contenir du lait.' }, p(['lactose'])), 'ok'); // traces don't count
  assert.equal(plvl({ ingredientsFr: 'Riz, épices' }, p(['fructans'])), 'check'); // garlic can hide there
  assert.equal(plvl({ ingredientsEn: 'Rice, garlic powder' }, p(['fructans'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Huile infusée à l’ail' }, p(['fructans'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Haricots verts, sel' }, p(['gos'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, lécithine de soja' }, p(['gos'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, sorbitol' }, p(['sorbitol'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Sucre, édulcorant' }, p(['sorbitol', 'mannitol'])), 'check');
  assert.equal(plvl({}, p(['fructose'])), 'check');
});

test('FODMAP: synonyms and custom allergies', () => {
  assert.deepEqual(findStandard('lactose'), ['lactose']);
  assert.deepEqual(findStandard('Polyols'), ['sorbitol', 'mannitol', 'polyols']);
  assert.deepEqual(findStandard('xylitol'), ['polyols']);
  assert.equal(findStandard('FODMAP').length, 7);
  // An apple allergy isn't a sorbitol allergy: no "same family" warning for pear.
  assert.equal(plvl({ ingredientsFr: 'Poires, sucre' }, p([], ['pomme'])), 'check');
});

test('other polyols and intolerances: products', () => {
  assert.equal(plvl({ ingredientsFr: 'Gomme de base, xylitol, arômes' }, p(['polyols'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Maltitol, cacao' }, p(['polyols'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Érythritol, cacao' }, p(['polyols'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre, cacao' }, p(['polyols'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Tomates, vinaigre, sucre' }, p(['histamine'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Tomates, sel' }, p(['histamine'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Riz, sel' }, p(['histamine', 'caffeine', 'glutamate'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Eau, sucre, caféine' }, p(['caffeine'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Café décaféiné' }, p(['caffeine'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, beurre de cacao, lait' }, p(['caffeine'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, pâte de cacao' }, p(['caffeine'])), 'attention');
  assert.equal(plvl({ ingredientsEn: 'Salt, monosodium glutamate' }, p(['glutamate'])), 'no');
  assert.equal(plvl({ ingredientsFr: 'Sel, extrait de levure' }, p(['glutamate'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Riz, assaisonnement' }, p(['glutamate'])), 'check');
  assert.equal(plvl({ ingredientsFr: 'Sucre. Peut contenir du thon.' }, p(['histamine'])), 'ok');
});

test('other intolerances: foods', () => {
  assert.equal(lvl('Tuna', p(['histamine'])), 'no');
  assert.equal(lvl('Salmon', p(['histamine'])), 'attention');
  assert.equal(lvl('Chicken', p(['histamine', 'caffeine', 'glutamate'])), 'ok');
  assert.equal(lvl('Coffee', p(['caffeine'])), 'no');
  assert.equal(lvl('Dark chocolate', p(['caffeine'])), 'attention');
});
