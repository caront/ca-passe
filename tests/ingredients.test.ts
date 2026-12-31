import './loadFoods';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AllergenId } from '../src/domain/allergens';
import { parseLabel } from '../src/domain/ingredients/parse';
import { verdictForLabel } from '../src/domain/labelVerdict';

const parse = (text: string) => parseLabel(text).ingredients;

const LABEL = `BISCUITS DU MARCHÉ
Nouveau! Délicieux avec un verre de lait
Valeur nutritive / Nutrition Facts
Pour 2 biscuits (30 g)
Calories 140   % valeur quotidienne*
Lipides / Fat 6 g   8 %
Ingrédients : Farine de blé, sucres (sucre, sirop de glucose),
huile de tour-
nesol 12,5 %, cacao, sel, lécithine de soya, arôme naturel.
Contient : Blé, Soya.
Peut contenir : arachides, amandes.
Ingredients: Wheat flour, sugars (sugar, glucose syrup), sunflower oil, cocoa, salt, soy lecithin, natural flavour.
Contains: Wheat, Soy. May contain: peanuts, almonds.
Fabriqué par Noix & Cie inc., 1234 rue des Érables, Montréal (Québec) H2X 1Y4
Meilleur avant 2027 MR 14   0 12345 67890 5`;

test('bilingual Canadian label full of noise', () => {
  const r = parseLabel(LABEL);
  assert.deepEqual(r.ingredients, [
    'Farine de blé', 'sucres (sucre, sirop de glucose)', 'huile de tournesol', 'cacao', 'sel', 'lécithine de soya', 'arôme naturel',
    'Wheat flour', 'sugars (sugar, glucose syrup)', 'sunflower oil', 'cocoa', 'salt', 'soy lecithin', 'natural flavour',
  ]);
  assert.deepEqual(r.contains, ['Blé', 'Soya', 'Wheat', 'Soy']);
  assert.deepEqual(r.mayContain, ['arachides', 'amandes', 'peanuts', 'almonds']);
});

test('misread title', () => {
  for (const t of ['INGRÉDIENTS:', 'lngrédients :', 'Ingrédlents', 'INGREDIENTS', 'NGREDIENTS:', 'grédients:', 'INGRÉDIENTS / INGREDIËNTEN:'])
    assert.deepEqual(parse(`Marque X\n${t} eau, sel`), ['eau', 'sel'], t);
});

test('the word "ingrédients" in a sentence is not a title', () => {
  assert.deepEqual(parse('Pour les allergènes, voir les ingrédients indiqués en gras.'), []);
  assert.deepEqual(parse('*Ingrédients issus de l’agriculture biologique'), []);
  assert.deepEqual(parse('Ingrédients issus de l’agriculture biologique : riz, sel'), ['riz', 'sel']);
});

test('parentheses, decimals, percentages', () => {
  assert.deepEqual(parse('Ingrédients: tomates 25,5%, sauce (eau, lait (2 %)), sel (1,2 %), poivre.'), ['tomates', 'sauce (eau, lait)', 'sel', 'poivre']);
  assert.deepEqual(parse('Ingrédients: chocolat (sucre, cacao, sel, blé'), ['chocolat (sucre', 'cacao', 'sel', 'blé']);
});

test('the list is not cut too early', () => {
  assert.ok(parse('Ingredients: water, sugar, contains less than 2% of: salt, mustard flour.').includes('mustard flour'));
  assert.ok(parse('Ingrédients: arômes (contient : lait), avoine sans gluten, sésame.').includes('sésame'));
});

const level = (text: string, ...allergens: AllergenId[]) => verdictForLabel(text, { allergens, custom: [] }).level;

test('verdict: noise never says "no", and a scan never says "yes"', () => {
  assert.equal(level(LABEL, 'wheat'), 'no');
  assert.equal(level(LABEL, 'peanut'), 'attention');
  assert.equal(level(LABEL, 'milk'), 'check'); // "avec un verre de lait"
  assert.equal(level(LABEL, 'fish'), 'check');
  assert.equal(level('Biscuits du marché, 200 g', 'milk'), 'check');
  assert.equal(level('', 'milk'), 'check');
});

// --- Recipes ----------------------------------------------------------------

// Real text read on a screenshot, with its mistakes ("|bs", "%" for "½").
const SOUP = `6:36 X aul > 7

Roasted Tomato Soup
Makes ~3 quarts / 6-8 servings. (It makes a lot! Halve the
recipe for a smaller batch.)

Ingredients

4 |bs Roma/plum tomatoes, quartered
2 pints cherry/grape tomatoes

2 yellow onions, cut into wedges
6 garlic cloves
3 tbsp olive oil
3 tbsp tomato paste
2 tbsp butter, divided
%-1 tsp finely chopped fresh rosemary
Small handful fresh basil
2 cups chicken broth*
½ cup heavy cream
1 tsp dried oregano
Salt + black pepper
Red pepper flakes, optional

Instructions

1. Preheat oven to 425°F. Divide tomatoes, onions + garlic
between 2 sheet pans.
7. Serve with sourdough grilled cheese, obviously.
Add a comment for someone`;

test('recipe in English, one ingredient per line', () => {
  const r = parseLabel(SOUP);
  assert.equal(r.format, 'recipe');
  assert.deepEqual(r.ingredients, [
    'Roma/plum tomatoes', 'cherry/grape tomatoes', 'yellow onions', 'garlic cloves', 'olive oil', 'tomato paste', 'butter', 'fresh rosemary',
    'fresh basil', 'chicken broth', 'heavy cream', 'dried oregano', 'Salt', 'black pepper', 'Red pepper flakes',
  ]);
});

test('recipe in French', () => {
  assert.deepEqual(parse(`Ingrédients :
- 250 g de farine
- 2 œufs, battus
- 1/2 tasse de lait
- 3 c. à soupe de beurre, fondu
- 2 gousses d'ail, hachées
Pour la sauce :
- 1 boîte (398 ml) de tomates
- Le jus d'un citron
- Sel, poivre
Préparation
1. Mélanger la farine et les œufs dans un grand bol.`), [
    'farine', 'œufs', 'lait', 'beurre', 'ail', 'tomates', "Le jus d'un citron", 'Sel', 'poivre',
  ]);
});

test('a recipe never gives "ok"', () => {
  assert.equal(level(SOUP, 'milk'), 'no');
  assert.equal(level(SOUP, 'wheat'), 'check'); // the broth may contain some
});
test('recipe: nothing but known notes is dropped', () => {
  assert.deepEqual(parse(`Ingredients
For the crust
2 cups flour, almond meal
1 tbsp butter (or cashew butter), melted
1 tsp cloves
2 cups + 1 tbsp milk
Topping: walnuts
Sugar: 1/2 cup
1 can (14 oz) coconut milk
Combine all the ingredients in a bowl`), [
    'flour', 'almond meal', 'butter (or cashew butter)', 'cloves', 'milk', 'walnuts', 'Sugar', 'coconut milk', 'Combine all the ingredients in a bowl',
  ]);
});

test('a label with numbers is not a recipe', () => {
  const r = parseLabel('Ingrédients : sucre,\n12 % lait, cacao,\n5 % noisettes, sel.\nValeur nutritive\n8 g protéines\n6 g lipides\n140 calories');
  assert.equal(r.format, 'label');
  assert.deepEqual(r.ingredients, ['sucre', 'lait', 'cacao', 'noisettes', 'sel']);
});
