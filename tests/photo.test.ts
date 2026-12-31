import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeInFrame, photoContent, singleCode, type SeenCode } from '../src/domain/photo';

const frame = { x: 20, y: 200, width: 350, height: 280 };
const NUTELLA = '3017620422003';
const OTHER = '96385074';
const seen = (code: string, at: number, y = 300): SeenCode => ({ code, at, bounds: { x: 100, y, width: 200, height: 60 } });

test('photo of an ingredient list', () => {
  assert.deepEqual(photoContent('Ingrédients : sucre, lait, sel', null), { kind: 'label' });
  assert.deepEqual(photoContent('sucre, lait écrémé, sel', null), { kind: 'label' });
});

test('photo of a barcode', () => {
  assert.deepEqual(photoContent('3 017620 422003', NUTELLA), { kind: 'product', code: NUTELLA });
  assert.deepEqual(photoContent('', NUTELLA), { kind: 'product', code: NUTELLA });
  // Text with commas next to a barcode isn't a list.
  assert.deepEqual(photoContent('Importé par Ferrero, Toronto, Ontario, Canada', NUTELLA), { kind: 'product', code: NUTELLA });
});

test('photo with both: the list wins', () => {
  assert.deepEqual(photoContent('INGREDIENTS: Sugar, milk, salt', NUTELLA), { kind: 'label' });
});

test('photo with neither', () => {
  assert.deepEqual(photoContent('Biscuits au chocolat', null), { kind: 'none' });
  assert.deepEqual(photoContent('', null), { kind: 'none' });
});

test('only a recent barcode inside the frame counts', () => {
  assert.equal(codeInFrame([seen(NUTELLA, 1000)], frame, 500), NUTELLA);
  assert.equal(codeInFrame([seen(NUTELLA, 1000), seen(NUTELLA, 1200)], frame, 500), NUTELLA);
  assert.equal(codeInFrame([seen(NUTELLA, 400)], frame, 500), null); // the camera has moved since
  assert.equal(codeInFrame([seen(NUTELLA, 1000, 600)], frame, 500), null); // below the frame
  assert.equal(codeInFrame([{ code: NUTELLA, at: 1000, bounds: null }], frame, 500), NUTELLA);
  assert.equal(codeInFrame([], frame, 500), null);
});

test('two different barcodes in a saved photo: none is picked', () => {
  assert.equal(singleCode([NUTELLA, NUTELLA]), NUTELLA);
  assert.equal(singleCode([NUTELLA, OTHER]), null);
  assert.equal(singleCode([]), null);
});

test('two barcodes in the frame: none is picked', () => {
  assert.equal(codeInFrame([seen(NUTELLA, 1000), seen(OTHER, 1000)], frame, 500), null);
  assert.equal(codeInFrame([seen(NUTELLA, 1000), seen(OTHER, 1000, 600)], frame, 500), NUTELLA);
});
