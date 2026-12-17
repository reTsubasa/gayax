import test from 'node:test';
import assert from 'node:assert/strict';

import {
  combatApproachThreshold,
  isOutOfRangeError,
  planCombatApproach,
} from '../public/combat-approach.js';

test('combatApproachThreshold keeps a safety buffer inside server range', () => {
  assert.equal(combatApproachThreshold(100, 8), 92);
  assert.equal(combatApproachThreshold(40, 8), 34);
  assert.equal(combatApproachThreshold(0, 8), 0);
  assert.equal(combatApproachThreshold('bad', 8), 0);
});

test('planCombatApproach reports in-range targets without movement', () => {
  const plan = planCombatApproach({
    selfX: 10,
    selfY: 20,
    targetX: 50,
    targetY: 60,
    range: 100,
  });
  assert.equal(plan.status, 'in-range');
  assert.equal(plan.dx, 0);
  assert.equal(plan.dy, 0);
  assert.equal(plan.remaining, 0);
});

test('planCombatApproach returns a normalized world-space approach vector', () => {
  const plan = planCombatApproach({
    selfX: 0,
    selfY: 0,
    targetX: 300,
    targetY: 400,
    range: 100,
  });
  assert.equal(plan.status, 'approach');
  assert.equal(plan.distance, 500);
  assert.ok(Math.abs(plan.dx - 0.6) < 1e-10);
  assert.ok(Math.abs(plan.dy - 0.8) < 1e-10);
  assert.equal(plan.remaining, 408);
});

test('planCombatApproach handles missing coordinates and zero-distance safely', () => {
  assert.equal(planCombatApproach({ selfX: null, targetX: 1 }).status, 'invalid');
  const samePoint = planCombatApproach({
    selfX: 5,
    selfY: 5,
    targetX: 5,
    targetY: 5,
    range: 60,
  });
  assert.equal(samePoint.status, 'in-range');
  assert.equal(samePoint.distance, 0);
});

test('isOutOfRangeError recognizes only authoritative range rejections', () => {
  assert.equal(isOutOfRangeError({ code: 'OUT_OF_RANGE' }), true);
  assert.equal(isOutOfRangeError({ code: 'ON_COOLDOWN' }), false);
  assert.equal(isOutOfRangeError(null), false);
});
