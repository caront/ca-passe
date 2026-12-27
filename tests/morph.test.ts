import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOOD_SHAPES } from '../src/components/foodShapes';
import { morphPath, morphPlan } from '../src/components/morph';

test('every pair of foods can be morphed, and ends on the exact icons', () => {
  const foods = Object.values(FOOD_SHAPES);
  for (const from of foods) {
    for (const to of foods) {
      const plan = morphPlan(from, to);
      assert.equal(plan.a.length, plan.b.length);
      plan.a.forEach((ring, i) => assert.equal(ring.length, plan.b[i].length));
      assert.equal(morphPath(plan, 0), from.d);
      assert.equal(morphPath(plan, 1), to.d);
      assert.doesNotMatch(morphPath(plan, 0.5), /NaN|undefined|Infinity/);
    }
  }
});
