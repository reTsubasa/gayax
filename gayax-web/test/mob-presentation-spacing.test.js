import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MOB_PRESENTATION_SPACING_DEFAULTS,
  MOB_PRESENTATION_SPACING_POLICY,
  MOB_PRESENTATION_SPACING_SOURCE,
  applyMobPresentationLayout,
  buildMobPresentationLayout,
} from '../src/mob-presentation-spacing.js';

function near(actual, expected, epsilon = 0.002) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test('站位模块声明为可逆的表现层临时修正，并拒绝无效输入与参数', () => {
  assert.equal(MOB_PRESENTATION_SPACING_SOURCE, 'web-replica-temporary');
  assert.equal(
    MOB_PRESENTATION_SPACING_POLICY,
    'deterministic-anchored-disk-relaxation',
  );
  assert.ok(MOB_PRESENTATION_SPACING_DEFAULTS.minSpacing > 0);
  assert.ok(
    MOB_PRESENTATION_SPACING_DEFAULTS.maxDisplacement
      >= MOB_PRESENTATION_SPACING_DEFAULTS.minSpacing,
  );
  assert.throws(() => buildMobPresentationLayout(null), /必须是数组/);
  assert.throws(
    () => buildMobPresentationLayout([{ id: 'a', x: Number.NaN, y: 0 }]),
    /坐标无效/,
  );
  assert.throws(
    () => buildMobPresentationLayout([], { minSpacing: 0 }),
    /参数无效/,
  );
  assert.throws(
    () => buildMobPresentationLayout([], {
      bounds: { minX: 10, maxX: 5, minY: 0, maxY: 10 },
    }),
    /边界无效/,
  );
});

test('疏散结果确定且与输入顺序无关，同时保留每只怪物的 source 坐标', () => {
  const entities = [
    { id: 'b', x: 4, y: 0 },
    { id: 'a', x: 0, y: 0 },
    { id: 'c', x: 2, y: 3 },
  ];
  const options = {
    minSpacing: 80,
    maxDisplacement: 220,
    iterations: 80,
    maxStep: 32,
    convergenceOverlap: 0.1,
  };
  const before = JSON.stringify(entities);
  const forward = buildMobPresentationLayout(entities, options);
  const reverse = buildMobPresentationLayout([...entities].reverse(), options);
  assert.equal(JSON.stringify(entities), before);
  assert.equal(forward.entries.length, 3);
  assert.ok(forward.diagnostics.movedCount >= 2);
  assert.ok(
    forward.diagnostics.remainingMinimumDistance
      > forward.diagnostics.initialMinimumDistance,
  );
  const byKey = (layout) => new Map(
    layout.entries.map((entry) => [entry.key, entry]),
  );
  const left = byKey(forward);
  const right = byKey(reverse);
  for (const key of ['a', 'b', 'c']) {
    near(left.get(key).presentationX, right.get(key).presentationX);
    near(left.get(key).presentationY, right.get(key).presentationY);
    near(left.get(key).deltaX, right.get(key).deltaX);
    near(left.get(key).deltaY, right.get(key).deltaY);
  }
  for (const entry of forward.entries) {
    const source = entities.find((entity) => entity.id === entry.id);
    assert.equal(entry.sourceX, source.x);
    assert.equal(entry.sourceY, source.y);
    assert.equal(entry.placementSource, MOB_PRESENTATION_SPACING_SOURCE);
    assert.equal(entry.placementPolicy, MOB_PRESENTATION_SPACING_POLICY);
    near(
      Math.hypot(entry.presentationX - entry.sourceX, entry.presentationY - entry.sourceY),
      entry.displacement,
    );
  }
});

test('固定实体保持原位，可移动实体同时受最大位移与地图边界约束', () => {
  const layout = buildMobPresentationLayout([
    { id: 'fixed', x: 0, y: 0, presentationFixed: true },
    { id: 'mobile', x: 1, y: 0 },
    { id: 'edge', x: 99, y: 99 },
  ], {
    minSpacing: 120,
    spacingPadding: 4,
    maxDisplacement: 50,
    iterations: 48,
    maxStep: 24,
    bounds: { minX: 0, maxX: 100, minY: 0, maxY: 100 },
  });
  const byKey = new Map(layout.entries.map((entry) => [entry.key, entry]));
  assert.deepEqual(
    {
      x: byKey.get('fixed').presentationX,
      y: byKey.get('fixed').presentationY,
      adjusted: byKey.get('fixed').adjusted,
    },
    { x: 0, y: 0, adjusted: false },
  );
  for (const entry of layout.entries) {
    assert.ok(entry.displacement <= 50 + 1e-3);
    assert.ok(entry.presentationX >= 0 && entry.presentationX <= 100);
    assert.ok(entry.presentationY >= 0 && entry.presentationY <= 100);
  }
  assert.ok(byKey.get('mobile').displacement > 0);
  assert.ok(byKey.get('edge').displacement > 0);
});

test('LinkMob 等刚性组共享同一位移，组内相对阵型不被拆散', () => {
  const entities = [
    {
      id: 'group-a-chief',
      x: 0,
      y: 0,
      presentationGroupKey: 'a',
      presentationGroupAnchor: true,
    },
    { id: 'group-a-member', x: 3, y: 4, presentationGroupKey: 'a' },
    {
      id: 'group-b-chief',
      x: 12,
      y: 1,
      presentationGroupKey: 'b',
      presentationGroupAnchor: true,
    },
    { id: 'group-b-member', x: 14, y: 3, presentationGroupKey: 'b' },
  ];
  const layout = buildMobPresentationLayout(entities, {
    minSpacing: 100,
    maxDisplacement: 120,
    iterations: 64,
    maxStep: 24,
  });
  assert.equal(layout.diagnostics.rigidGroupCount, 2);
  assert.equal(layout.diagnostics.unitCount, 2);
  const entry = new Map(layout.entries.map((item) => [item.key, item]));
  for (const [firstKey, secondKey] of [
    ['group-a-chief', 'group-a-member'],
    ['group-b-chief', 'group-b-member'],
  ]) {
    near(entry.get(firstKey).deltaX, entry.get(secondKey).deltaX);
    near(entry.get(firstKey).deltaY, entry.get(secondKey).deltaY);
  }
  near(
    entry.get('group-a-member').presentationX
      - entry.get('group-a-chief').presentationX,
    3,
  );
  near(
    entry.get('group-a-member').presentationY
      - entry.get('group-a-chief').presentationY,
    4,
  );
  near(
    entry.get('group-b-member').presentationX
      - entry.get('group-b-chief').presentationX,
    2,
  );
  near(
    entry.get('group-b-member').presentationY
      - entry.get('group-b-chief').presentationY,
    2,
  );
});

test('应用展示布局只新增 presentation 映射，不改写权威 x/y', () => {
  const entities = [
    { id: 'b', x: 4, y: 0, homeX: 4, homeY: 0 },
    { id: 'a', x: 0, y: 0, homeX: 0, homeY: 0 },
    { id: 'c', x: 2, y: 3, homeX: 2, homeY: 3 },
  ];
  const layout = buildMobPresentationLayout(entities, {
    minSpacing: 80,
    maxDisplacement: 220,
    iterations: 80,
  });
  const applied = applyMobPresentationLayout(entities, layout);
  for (let index = 0; index < entities.length; index += 1) {
    const original = entities[index];
    const mapped = applied[index];
    assert.equal(mapped.x, original.x);
    assert.equal(mapped.y, original.y);
    assert.equal(mapped.homeX, original.homeX);
    assert.equal(mapped.homeY, original.homeY);
    assert.equal(mapped.sourceX, original.x);
    assert.equal(mapped.sourceY, original.y);
    assert.equal(mapped.placementSource, MOB_PRESENTATION_SPACING_SOURCE);
    assert.equal(mapped.placementPolicy, MOB_PRESENTATION_SPACING_POLICY);
    assert.equal(typeof mapped.presentationX, 'number');
    assert.equal(typeof mapped.presentationY, 'number');
  }
  assert.throws(
    () => applyMobPresentationLayout(null, layout),
    /实体数组与布局条目/,
  );
});
