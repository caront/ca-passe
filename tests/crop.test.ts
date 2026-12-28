import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cropToFrame } from '../src/domain/crop';

const view = { width: 400, height: 800 };
const frame = { x: 28, y: 108, width: 344, height: 284 }; // 20, 100, 360 × 300 with the margin

test('photo with the same shape as the preview', () => {
  assert.deepEqual(cropToFrame({ width: 800, height: 1600 }, view, frame), { x: 40, y: 200, width: 720, height: 600 });
});

test('wider photo: its hidden sides are skipped', () => {
  assert.deepEqual(cropToFrame({ width: 1200, height: 1600 }, view, frame), { x: 240, y: 200, width: 720, height: 600 });
});

test('taller photo: its hidden top and bottom are skipped', () => {
  assert.deepEqual(cropToFrame({ width: 800, height: 2000 }, view, frame), { x: 40, y: 400, width: 720, height: 600 });
});

test('the crop never leaves the photo', () => {
  assert.deepEqual(cropToFrame({ width: 800, height: 1600 }, view, { x: 0, y: 0, width: 400, height: 800 }), { x: 0, y: 0, width: 800, height: 1600 });
});

test('unknown position: no crop', () => {
  assert.equal(cropToFrame({ width: 1600, height: 800 }, view, frame), null);
  assert.equal(cropToFrame({ width: 800, height: 1600 }, { width: 0, height: 0 }, frame), null);
});
