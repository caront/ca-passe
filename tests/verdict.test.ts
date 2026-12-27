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
  assert.ok(f, `aliment absent : ${name}`);
  return f;
};
const product = (over: Partial<Product>): Product => ({
  code: '1', name: 'Test', brand: '', allergensTags: [], tracesTags: [],
  ingredientsFr: '', ingredientsEn: '', ingredientsOther: '', soldInCanada: true, ...over,
});
const lvl = (name: string, prof: Profile) => verdictForFood(food(name), prof).level;
const plvl = (over: Partial<Product>, prof: Profile) => verdictForProduct(product(over), prof).level;

test('base : identifiants uniques', () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
});

test('base : blé implique gluten, et contains/may ne se chevauchent pas', () => {
  for (const f of FOODS) {
    if (f.contains.includes('ble')) assert.ok(f.contains.includes('gluten'), f.name);
    if (f.may.includes('ble')) assert.ok(f.may.includes('gluten') || f.contains.includes('gluten'), f.name);
    assert.deepEqual(f.may.filter((a) => f.contains.includes(a)), [], f.name);
  }
});

test('base : tout allergène lisible dans le nom ou la recette est déclaré', () => {
  for (const f of FOODS) {
    const text = canon([f.name, ...f.aliases, f.base, f.baseEn].join(' . '));
    for (const a of ALLERGENS) {
      const word = [...a.keywords, ...(a.weakKeywords ?? [])].find((k) => includesPhrase(dropPhrases(text, a.ignore), k));
      if (word) assert.ok(f.contains.includes(a.id) || f.may.includes(a.id), `${f.name} : « ${word} » mais ${a.id} non déclaré`);
    }
  }
});

test('base : chaque recette existe en français et en anglais, avec autant d’ingrédients', () => {
  const count = (s: string) => s.split(', ').length;
  for (const f of FOODS) {
    assert.equal(f.base === '', f.baseEn === '', f.name);
    assert.equal(count(f.baseEn), count(f.base), f.name);
  }
});

test('allergie personnalisée : un ingrédient connu seulement en anglais est trouvé dans la recette', () => {
  assert.equal(lvl('Pesto', p([], ['basil'])), 'non');
});

test('aliments : les quatre niveaux', () => {
  assert.equal(lvl('Houmous', p(['sesame'])), 'non');
  assert.equal(lvl('Pain', p(['sesame'])), 'attention');
  assert.equal(lvl('Poutine', p(['arachide'])), 'confirmer');
  assert.equal(lvl('Pomme', p(['arachide', 'lait'])), 'ok');
  assert.equal(lvl('Noix de coco', p(['noix'])), 'ok');
});

test('un plat cuisiné ne donne jamais « ok »', () => {
  for (const f of FOODS.filter((x) => x.kind === 'recette'))
    for (const a of ALLERGENS) assert.notEqual(verdictForFood(f, p([a.id])).level, 'ok', `${f.name}/${a.id}`);
});

test('allergies personnalisées', () => {
  assert.equal(lvl('Kiwi', p([], ['kiwi'])), 'non');
  assert.equal(lvl('Pomme', p([], ['kiwi'])), 'ok');
  assert.equal(lvl('Orange', p([], ['agrumes'])), 'non');
  assert.equal(lvl('Pomme de terre', p([], ['pomme'])), 'ok');
  assert.equal(lvl('Houmous', p([], ['agrumes'])), 'non'); // contains lemon
  assert.equal(lvl('Fraise', p([], ['fraises'])), 'non');
  assert.equal(isKnownCustom('durian'), false);
  assert.equal(lvl('Pomme', p([], ['durian'])), 'confirmer');
});

test('synonymes', () => {
  assert.deepEqual(findStandard('Cacahuètes'), ['arachide']);
  assert.deepEqual(findStandard('fruits de mer'), ['crustaces', 'mollusques']);
  assert.deepEqual(findStandard('kiwi'), []);
});

test('produits : étiquettes, texte, traces', () => {
  assert.equal(plvl({ allergensTags: ['en:sesame-seeds'] }, p(['sesame'])), 'non');
  assert.equal(plvl({ ingredientsEn: 'Chickpeas, SESAME SEED PASTE (13%)' }, p(['sesame'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Sucre, cacao. Peut contenir des traces d’arachides et de lait.' }, p(['arachide'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre, cacao', tracesTags: ['en:nuts'] }, p(['noix'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Avoine', allergensTags: ['en:gluten'] }, p(['ble'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Tomates, sel' }, p(['lait'])), 'ok');
});

test('produits : faux amis', () => {
  assert.equal(plvl({ ingredientsFr: 'Lait de coco, beurre de cacao, crème de tartre' }, p(['lait'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Lait de coco, lait écrémé' }, p(['lait'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Noix de coco, muscade' }, p(['noix'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Riz. Sans gluten.' }, p(['gluten'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Jaune d’œufs, sel' }, p(['oeuf'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'jambon moulé, sel' }, p(['mollusques'])), 'ok');
});

test('produits : information absente = jamais « ok »', () => {
  assert.equal(plvl({}, p(['lait'])), 'confirmer');
  assert.equal(plvl({ ingredientsOther: 'Zucker, Milch' }, p(['lait'])), 'confirmer');
  assert.equal(plvl({ ingredientsEn: 'Sugar' }, p([], ['kiwi'])), 'confirmer');
  assert.equal(plvl({ ingredientsFr: 'Sucre, arômes' }, p([], ['kiwi'])), 'confirmer');
  assert.equal(plvl({ ingredientsFr: 'Purée de kiwi' }, p([], ['kiwi'])), 'non');
});

test('recherche : accents, pluriels, alias', () => {
  assert.equal(searchFoods('hummus')[0]?.name, 'Houmous');
  assert.equal(searchFoods('oeufs')[0]?.name, 'Œuf');
  assert.equal(searchFoods('creme gla')[0]?.name, 'Crème glacée');
  assert.equal(searchFoods('pommes')[0]?.name, 'Pomme');
  assert.deepEqual(searchFoods('   '), []);
});

test('allergie à une seule noix : les autres noix restent « attention »', () => {
  assert.equal(lvl('Noix de cajou', p([], ['cajou'])), 'non');
  assert.equal(lvl('Pistache', p([], ['cajou'])), 'attention');
  assert.equal(lvl('Pesto', p([], ['cajou'])), 'attention');
  assert.equal(lvl('Morue', p([], ['saumon'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre, noisettes' }, p([], ['cajou'])), 'attention');
});

test('foods.db: loaded and checked', () => {
  assert.ok(FOODS.length > 100);
  const rows = (allergens: { allergen: string; level: string; source: string }[] = [], extra: { id: number; name: string; name_en: string; kind: string; base: string; base_en: string }[] = []) => ({
    foods: [{ id: 1, name: 'Test', name_en: '', kind: 'nature', base: '', base_en: '' }, ...extra],
    aliases: [], families: [],
    allergens: allergens.map((a) => ({ food_id: 1, ...a })),
  });
  assert.equal(parseFoods(rows())[0].id, 'test');
  assert.deepEqual(parseFoods(rows([{ allergen: 'lactose', level: 'may', source: 'fodmap' }]))[0].may, ['lactose']);
  // A typo in an id, or an id in the wrong table, must fail instead of giving a wrong verdict.
  assert.throws(() => parseFoods(rows([{ allergen: 'arachides', level: 'contains', source: 'allergy' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'lactose', level: 'contains', source: 'allergy' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'lait', level: 'contains', source: 'fodmap' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'sorbitol', level: 'may', source: 'intolerance' }])));
  assert.throws(() => parseFoods(rows([{ allergen: 'lait', level: 'maybe', source: 'allergy' }])));
  assert.throws(() => parseFoods(rows([], [{ id: 2, name: 'test', name_en: '', kind: 'nature', base: '', base_en: '' }])));
  assert.throws(() => parseFoods({ ...rows(), foods: [{ id: 1, name: 'Test', name_en: '', kind: 'plat', base: '', base_en: '' }] }));
  assert.throws(() => parseFoods({ ...rows(), aliases: [{ food_id: 9, alias: 'x' }] }));
});

test('FODMAP : aliments', () => {
  assert.equal(lvl('Pomme', p(['fructose'])), 'non');
  assert.equal(lvl('Pomme', p(['sorbitol'])), 'non');
  assert.equal(lvl('Kiwi', p(['fructose', 'sorbitol'])), 'ok');
  assert.equal(lvl('Avocat', p(['sorbitol'])), 'attention');
  assert.equal(lvl('Ail', p(['fructanes'])), 'non');
  assert.equal(lvl('Pois chiche', p(['gos'])), 'non');
  assert.equal(lvl('Champignon', p(['mannitol'])), 'non');
  assert.equal(lvl('Lait', p(['lactose'])), 'non');
  assert.equal(lvl('Fromage', p(['lactose'])), 'attention');
  assert.equal(lvl('Riz', p(['fructanes', 'gos', 'lactose'])), 'ok');
});

test('FODMAP : produits', () => {
  assert.equal(plvl({ ingredientsFr: 'Sucre, miel' }, p(['fructose'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Pommes de terre, huile, sel' }, p(['fructose', 'sorbitol'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Riz, sel' }, p(['lactose'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Lait de coco, eau' }, p(['lactose'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Lait sans lactose, ferments' }, p(['lactose'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre', allergensTags: ['en:milk'] }, p(['lactose'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre. Peut contenir du lait.' }, p(['lactose'])), 'ok'); // traces don't count
  assert.equal(plvl({ ingredientsFr: 'Riz, épices' }, p(['fructanes'])), 'confirmer'); // garlic can hide there
  assert.equal(plvl({ ingredientsEn: 'Rice, garlic powder' }, p(['fructanes'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Huile infusée à l’ail' }, p(['fructanes'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Haricots verts, sel' }, p(['gos'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, lécithine de soja' }, p(['gos'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, sorbitol' }, p(['sorbitol'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Sucre, édulcorant' }, p(['sorbitol', 'mannitol'])), 'confirmer');
  assert.equal(plvl({}, p(['fructose'])), 'confirmer');
});

test('FODMAP : synonymes et allergies personnalisées', () => {
  assert.deepEqual(findStandard('lactose'), ['lactose']);
  assert.deepEqual(findStandard('Polyols'), ['sorbitol', 'mannitol', 'polyols']);
  assert.deepEqual(findStandard('xylitol'), ['polyols']);
  assert.equal(findStandard('FODMAP').length, 7);
  // An apple allergy isn't a sorbitol allergy: no "same family" warning for pear.
  assert.equal(plvl({ ingredientsFr: 'Poires, sucre' }, p([], ['pomme'])), 'confirmer');
});

test('autres polyols et intolérances : produits', () => {
  assert.equal(plvl({ ingredientsFr: 'Gomme de base, xylitol, arômes' }, p(['polyols'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Maltitol, cacao' }, p(['polyols'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Érythritol, cacao' }, p(['polyols'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Sucre, cacao' }, p(['polyols'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Tomates, vinaigre, sucre' }, p(['histamine'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Tomates, sel' }, p(['histamine'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Riz, sel' }, p(['histamine', 'cafeine', 'glutamate'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Eau, sucre, caféine' }, p(['cafeine'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Café décaféiné' }, p(['cafeine'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, beurre de cacao, lait' }, p(['cafeine'])), 'ok');
  assert.equal(plvl({ ingredientsFr: 'Sucre, pâte de cacao' }, p(['cafeine'])), 'attention');
  assert.equal(plvl({ ingredientsEn: 'Salt, monosodium glutamate' }, p(['glutamate'])), 'non');
  assert.equal(plvl({ ingredientsFr: 'Sel, extrait de levure' }, p(['glutamate'])), 'attention');
  assert.equal(plvl({ ingredientsFr: 'Riz, assaisonnement' }, p(['glutamate'])), 'confirmer');
  assert.equal(plvl({ ingredientsFr: 'Sucre. Peut contenir du thon.' }, p(['histamine'])), 'ok');
});

test('autres intolérances : aliments', () => {
  assert.equal(lvl('Thon', p(['histamine'])), 'non');
  assert.equal(lvl('Saumon', p(['histamine'])), 'attention');
  assert.equal(lvl('Poulet', p(['histamine', 'cafeine', 'glutamate'])), 'ok');
  assert.equal(lvl('Café', p(['cafeine'])), 'non');
  assert.equal(lvl('Chocolat noir', p(['cafeine'])), 'attention');
});
