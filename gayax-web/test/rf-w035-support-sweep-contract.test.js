import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
  ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  ORIGINAL_SUPPORT_DEFAULT_FACTOR,
  ORIGINAL_SUPPORT_FACTORS,
  ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
  ORIGINAL_SUPPORT_LOCAL44_PADDING,
  ORIGINAL_SUPPORT_MODE2_FACTOR,
  ORIGINAL_SUPPORT_QUERY_START_DROP,
  ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS,
  ORIGINAL_SUPPORT_SENTINEL,
  ORIGINAL_SUPPORT_SENTINEL_LIFT,
  ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
  ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
  ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT,
  ORIGINAL_SUPPORT_STATE_CAPABILITY,
  ORIGINAL_SUPPORT_STATE_SOURCE,
  getTerrainHeightSampler,
  resolveOriginalSupportState,
  resolveTerrainSupportState,
} from '../src/terrain-height.js';
import {
  BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
  BASE_ONLY_SUPPORT_STATE_SOURCE,
  JUMP_PHYSICS_DEFAULTS,
  resolveBaseOnlySupportState,
  stepJumpState,
} from '../src/jump-physics.js';
import {
  ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
  ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
  ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT,
  ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY,
  ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE,
  ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
  ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON,
  ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE,
  ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN,
  ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
  ORIGINAL_HORIZONTAL_SWEEP_START_LIFT,
  ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE,
  ORIGINAL_SWEEP_DT_CLAMP,
  clampOriginalSweepDelta,
  resolveOriginalHorizontalCollision,
  resolveOriginalHorizontalSweep,
} from '../public/terrain-collision.js';
import { getTerrain } from '../src/terrain.js';

function near(actual, expected, tolerance = 1e-9, message = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || 'numeric mismatch'}: ${actual} vs ${expected}`,
  );
}

function hit(distance, extra = {}) {
  return { hit: true, distance, ...extra };
}

const supportBaseInput = Object.freeze({
  x: 10,
  y: 20,
  z: 100,
  radius: 2,
  mode: 3,
  baseHeight: 0,
});

test('RF-W035 A 级支撑常量、返回码含义与隔离能力旗标被精确锁定', () => {
  assert.equal(ORIGINAL_SUPPORT_STATE_SOURCE, 'original-client-FUN_004a41f0-v1');
  assert.equal(ORIGINAL_SUPPORT_FUNCTION_ADDRESS, '0x004a41f0');
  assert.equal(ORIGINAL_SUPPORT_SENTINEL, -10000);
  assert.equal(ORIGINAL_SUPPORT_SENTINEL_LIFT, 200);
  assert.equal(ORIGINAL_SUPPORT_QUERY_START_DROP, 5000);
  assert.equal(ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT, 500);
  assert.equal(ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE, 10000);
  assert.equal(ORIGINAL_SUPPORT_LOCAL44_PADDING, 100);
  assert.equal(ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(ORIGINAL_SUPPORT_FACTORS.half, 0.5);
  assert.equal(ORIGINAL_SUPPORT_MODE2_FACTOR, 0.6499999761581421);
  assert.equal(ORIGINAL_SUPPORT_DEFAULT_FACTOR, 0.800000011920929);
  assert.deepEqual(
    ORIGINAL_SUPPORT_FACTORS,
    {
      half: 0.5,
      mode2: 0.6499999761581421,
      default: 0.800000011920929,
    },
  );
  assert.deepEqual(ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS, {
    0: 'no-supported-candidate',
    1: 'second-auxiliary-surface-fallback',
    2: 'terrain-base-height',
    3: 'collision-support',
    4: 'first-auxiliary-surface-support',
    5: 'secondary-collision-attachment',
  });
  assert.equal(ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT, false);
  assert.equal(ORIGINAL_SUPPORT_STATE_CAPABILITY.appliedToMovement, false);
  assert.equal(
    ORIGINAL_SUPPORT_STATE_CAPABILITY.auxiliarySurfaceSemantics,
    'first-and-second-auxiliary-surfaces-only',
  );
  assert.equal(
    ORIGINAL_SUPPORT_STATE_CAPABILITY.staticNifProxy0x85Consumed,
    false,
  );
});

test('RF-W035 支撑返回码 4：mode 3/4、2 与默认分支使用精确 float32 降高', () => {
  const base = {
    x: 10,
    y: 20,
    z: 100,
    radius: 2,
    baseHeight: 0,
    auxiliaryF: 95,
    auxiliaryW: -10000,
    queryPrimary: () => null,
    querySecondary: () => null,
  };
  const mode34 = resolveOriginalSupportState({ ...base, mode: 3 });
  const mode4 = resolveOriginalSupportState({ ...base, mode: 4 });
  const mode2 = resolveOriginalSupportState({ ...base, mode: 2 });
  const other = resolveOriginalSupportState({ ...base, mode: 1 });

  for (const state of [mode34, mode4, mode2, other]) {
    assert.equal(state.supported, true);
    assert.equal(state.returnCode, 4);
    assert.equal(state.referenceZ, 102);
    assert.equal(state.baseDelta, 102);
    assert.equal(state.surfaceGap, 7);
    assert.equal(state.attachment, null);
    assert.equal(state.secondaryAttachment, null);
  }
  assert.equal(mode34.supportHeight, 94);
  assert.equal(mode4.supportHeight, 94);
  assert.equal(mode2.supportHeight, 93.70000004768372);
  assert.equal(other.supportHeight, 93.39999997615814);
  assert.equal(mode34.factor, 0.5);
  assert.equal(mode2.factor, 0.6499999761581421);
  assert.equal(other.factor, 0.800000011920929);
  assert.equal(mode34.auxiliary.usedFirst, true);
  assert.equal(mode34.auxiliary.source, 'first');
});

test('RF-W035 支撑 f 哨兵回退 w 但 f 无效仍返回码 1，且不把辅助面命名为水/桥', () => {
  const fallback = resolveOriginalSupportState({
    ...supportBaseInput,
    mode: 1,
    auxiliaryF: -10000,
    auxiliaryW: 95,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  assert.equal(fallback.returnCode, 1);
  assert.equal(fallback.supportHeight, 93.39999997615814);
  assert.equal(fallback.auxiliary.firstValid, false);
  assert.equal(fallback.auxiliary.selected, 95);
  assert.equal(fallback.auxiliary.source, 'second');
  assert.equal(fallback.auxiliary.usedSecond, true);
  assert.equal(fallback.auxiliary.firstName, 'first-auxiliary-surface');
  assert.equal(fallback.auxiliary.secondName, 'second-auxiliary-surface');
  assert.equal('water' in fallback.auxiliary, false);
  assert.equal('bridge' in fallback.auxiliary, false);

  const firstWins = resolveOriginalSupportState({
    ...supportBaseInput,
    mode: 2,
    auxiliaryF: 96,
    auxiliaryW: 70,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  assert.equal(firstWins.auxiliary.source, 'first');
  assert.equal(firstWins.auxiliary.selected, 96);
  assert.equal(firstWins.returnCode, 4);
  assert.equal(firstWins.supportHeight, 94.70000004768372);
  assert.equal(firstWins.auxiliary.usedSecond, false);
});

test('RF-W035 基础地形返回码 2 与无候选返回码 0 保留原版默认距离和支撑高度', () => {
  const base = resolveOriginalSupportState({
    x: 0,
    y: 0,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -20,
    auxiliaryF: -20,
    auxiliaryW: -20,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  assert.equal(base.returnCode, 2);
  assert.equal(base.supportHeight, -20);
  assert.equal(base.referenceZ, 10);
  assert.equal(base.baseDelta, 30);
  assert.equal(base.collision.candidateDistance, 10000);
  assert.equal(base.collision.hasSupport, false);

  const noCandidate = resolveOriginalSupportState({
    x: 0,
    y: 0,
    z: 10005,
    radius: 0,
    mode: 1,
    baseHeight: 0,
    auxiliaryF: 0,
    auxiliaryW: 0,
    collisionLayerEnabled: true,
    spatialQueryEnabled: false,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  assert.equal(noCandidate.returnCode, 0);
  assert.equal(noCandidate.local44, 100);
  assert.equal(noCandidate.padding, 100);
  assert.equal(noCandidate.collision.candidateDistance, 10000);
  assert.equal(noCandidate.collision.hasSupport, false);
  assert.equal(noCandidate.supportHeight, 5);
  assert.equal(noCandidate.attachment, null);
});

test('RF-W035 主命中采用 10000 默认距离之外的值，次命中严格更小才置码 5 并写附着', () => {
  const common = {
    x: 1,
    y: 2,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -20,
    auxiliaryF: -20,
    auxiliaryW: -20,
    spatialQueryEnabled: false,
  };
  const primaryAttachment = { id: 'primary-surface' };
  const secondaryAttachment = { id: 'secondary-surface' };

  const primaryWins = resolveOriginalSupportState({
    ...common,
    queryPrimary: () => hit(4, { attachment: primaryAttachment }),
    querySecondary: () => hit(4, { attachment: secondaryAttachment }),
  });
  assert.equal(primaryWins.returnCode, 3);
  assert.equal(primaryWins.supportHeight, 6);
  assert.equal(primaryWins.collision.secondaryReplaced, false);
  assert.equal(primaryWins.attachment, null);
  assert.equal(primaryWins.secondaryAttachment, null);
  assert.equal(primaryWins.collision.secondary.attachment, secondaryAttachment);

  const secondaryWins = resolveOriginalSupportState({
    ...common,
    queryPrimary: () => hit(4, { attachment: primaryAttachment }),
    querySecondary: () => hit(3.5, { attachment: secondaryAttachment }),
  });
  assert.equal(secondaryWins.returnCode, 5);
  assert.equal(secondaryWins.supportHeight, 6.5);
  assert.equal(secondaryWins.collision.secondaryReplaced, true);
  assert.equal(secondaryWins.attachment, secondaryAttachment);
  assert.equal(secondaryWins.secondaryAttachment, secondaryAttachment);
  assert.equal(secondaryWins.collision.secondary.attachment, secondaryAttachment);

  const primaryBeyondDefault = resolveOriginalSupportState({
    ...common,
    z: 0,
    baseHeight: -20000,
    auxiliaryF: -20000,
    auxiliaryW: -20000,
    queryPrimary: () => hit(1200, { attachment: primaryAttachment }),
    querySecondary: () => hit(1300, { attachment: secondaryAttachment }),
  });
  assert.equal(primaryBeyondDefault.collision.candidateDistance, 1200);
  assert.equal(primaryBeyondDefault.returnCode, 3);
  assert.equal(primaryBeyondDefault.supportHeight, 10 - 1200);

  const secondaryBeyondDefault = resolveOriginalSupportState({
    ...common,
    baseHeight: -20000,
    auxiliaryF: -20000,
    auxiliaryW: -20000,
    queryPrimary: () => null,
    querySecondary: () => hit(12000, { attachment: secondaryAttachment }),
  });
  assert.equal(secondaryBeyondDefault.collision.candidateDistance, 10000);
  assert.equal(secondaryBeyondDefault.collision.secondaryReplaced, false);
  assert.equal(secondaryBeyondDefault.returnCode, 3);
  assert.equal(secondaryBeyondDefault.attachment, null);
});

test('RF-W035 空间查询禁用主根查询、固定 ±500 窗口，且 padding 仅 580!=0 且 570==0 时生效', () => {
  const calls = [];
  const spatialAttachment = { id: 'spatial-contact' };
  const secondaryAttachment = { id: 'secondary-contact' };
  const spatial = resolveOriginalSupportState({
    x: 50,
    y: -25,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -20,
    auxiliaryF: -20,
    auxiliaryW: -20,
    collisionLayerEnabled: true,
    spatialQueryEnabled: true,
    queryPreliminary: () => {
      calls.push('preliminary');
      return null;
    },
    queryPrimary: () => {
      calls.push('primary');
      return null;
    },
    querySpatial: (context) => {
      calls.push('spatial');
      assert.deepEqual(context.spatialWindow, {
        minX: -450,
        minY: -525,
        maxX: 550,
        maxY: 475,
      });
      return hit(3, { attachment: spatialAttachment });
    },
    querySecondary: () => hit(2, { attachment: secondaryAttachment }),
  });
  assert.deepEqual(calls, ['spatial']);
  assert.equal(spatial.local44, 0);
  assert.equal(spatial.padding, 0);
  assert.equal(spatial.returnCode, 5);
  assert.equal(spatial.collision.spatialDistance, 3);
  assert.equal(spatial.collision.candidateDistance, 2);
  assert.equal(spatial.collision.secondaryReplaced, true);
  assert.equal(spatial.supportHeight, 7);
  assert.equal(spatial.attachment, secondaryAttachment);

  const padded = resolveOriginalSupportState({
    x: 0,
    y: 0,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -40,
    auxiliaryF: -40,
    auxiliaryW: -40,
    spatialQueryEnabled: false,
    collisionLayerEnabled: true,
    queryPrimary: () => hit(120),
    querySecondary: () => null,
  });
  assert.equal(padded.baseDelta, 50);
  assert.equal(padded.local44, 100);
  assert.equal(padded.returnCode, 3);
  assert.equal(padded.supportHeight, -110);

  const unpadded = resolveOriginalSupportState({
    x: 0,
    y: 0,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -40,
    auxiliaryF: -40,
    auxiliaryW: -40,
    spatialQueryEnabled: false,
    collisionLayerEnabled: false,
    queryPrimary: () => hit(120),
    querySecondary: () => null,
  });
  assert.equal(unpadded.local44, 0);
  assert.equal(unpadded.returnCode, 2);
  assert.equal(unpadded.supportHeight, -40);
});

test('RF-W035 直接哨兵路径先抬升 +200 预检；命中保持抬升，未命中还原并采用 10000', () => {
  const seen = [];
  const hitState = resolveOriginalSupportState({
    x: 7,
    y: 8,
    z: 0,
    radius: 5,
    mode: 1,
    baseHeight: -100,
    auxiliaryF: -10000,
    auxiliaryW: -10000,
    spatialQueryEnabled: false,
    queryPreliminary: (context) => {
      seen.push({ stage: 'preliminary', ...context });
      return hit(25);
    },
    queryPrimary: (context) => {
      seen.push({ stage: 'primary', ...context });
      return hit(5);
    },
    querySecondary: () => null,
  });
  assert.equal(seen[0].stage, 'preliminary');
  assert.equal(seen[0].referenceZ, 205);
  assert.equal(seen[0].rayStart.z, -5000);
  assert.equal(seen[0].segment.end.z, 205);
  assert.equal(seen[1].stage, 'primary');
  assert.equal(seen[1].referenceZ, 205);
  assert.equal(hitState.referenceZ, 205);
  assert.equal(hitState.surfaceGap, 25);
  assert.equal(hitState.sentinel.preliminaryHit, true);
  assert.equal(hitState.sentinel.restored, false);
  assert.equal(hitState.collision.candidateDistance, 5);
  assert.equal(hitState.returnCode, 3);
  assert.equal(hitState.supportHeight, 200);

  const missState = resolveOriginalSupportState({
    x: 7,
    y: 8,
    z: 0,
    radius: 5,
    mode: 1,
    baseHeight: 0,
    auxiliaryF: -10000,
    auxiliaryW: -10000,
    spatialQueryEnabled: false,
    queryPreliminary: () => null,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  assert.equal(missState.referenceZ, 5);
  assert.equal(missState.surfaceGap, 10000);
  assert.equal(missState.sentinel.preliminaryHit, false);
  assert.equal(missState.sentinel.restored, true);
  assert.equal(missState.sentinel.restoredReferenceZ, 5);
  assert.equal(missState.collision.candidateDistance, 10000);
  assert.equal(missState.collision.preliminaryDistance, 10000);

  const spatialEnabled = resolveOriginalSupportState({
    ...supportBaseInput,
    auxiliaryF: -10000,
    auxiliaryW: -10000,
    spatialQueryEnabled: true,
    queryPreliminary: () => {
      throw new Error('preliminary must not run when spatial query is enabled');
    },
    querySpatial: () => null,
    querySecondary: () => null,
  });
  assert.equal(spatialEnabled.sentinel.entered, false);
});

test('RF-W035 支撑 propagate 保存/切 4/恢复并保持位 0 无关', () => {
  const node = { word14: 0x0005 };
  const observed = [];
  const snapshot = () => {
    const propagate = (node.word14 >> 1) & 7;
    observed.push(propagate);
    return propagate;
  };
  const state = resolveOriginalSupportState({
    ...supportBaseInput,
    mode: 1,
    baseHeight: -20,
    auxiliaryF: -20,
    auxiliaryW: -20,
    spatialQueryEnabled: false,
    collisionNode: node,
    queryPrimary: () => {
      snapshot();
      return hit(4);
    },
    querySecondary: () => {
      snapshot();
      return null;
    },
  });
  assert.deepEqual(observed, [4, 4]);
  assert.equal(node.word14, 0x0005);
  assert.equal(state.propagate.nodePresent, true);
  assert.equal(state.propagate.savedMode, 2);
  assert.equal(state.propagate.setMode, 4);
  assert.equal(state.propagate.intermediateWord14, 0x0009);
  assert.equal(state.propagate.restored, true);
  assert.equal(state.propagate.restoredWord14, 0x0005);

  const throwingNode = { word14: 0x0001 };
  const failed = resolveOriginalSupportState({
    ...supportBaseInput,
    auxiliaryF: -20,
    auxiliaryW: -20,
    collisionNode: throwingNode,
    queryPrimary: () => {
      throw new Error('synthetic query failure');
    },
  });
  assert.equal(failed.supported, false);
  assert.equal(failed.reason, 'query-error');
  assert.equal(failed.returnCode, null);
  assert.equal(failed.supportHeight, null);
  assert.equal(throwingNode.word14, 0x0001);
});

test('RF-W035 支撑缺失或非法输入返回显式 unsupported，而不伪造高度', () => {
  for (const input of [
    {},
    { ...supportBaseInput, baseHeight: undefined },
    { ...supportBaseInput, baseHeight: Number.NaN },
    { ...supportBaseInput, z: Number.POSITIVE_INFINITY },
    { ...supportBaseInput, radius: -1 },
    { ...supportBaseInput, radius: Number.NaN },
    { ...supportBaseInput, mode: Number.NaN },
  ]) {
    const state = resolveOriginalSupportState(input);
    assert.equal(state.supported, false);
    assert.equal(state.returnCode, null);
    assert.equal(state.supportHeight, null);
    assert.equal(typeof state.reason, 'string');
    assert.ok(state.reason.length > 0);
  }

  const badQuery = resolveOriginalSupportState({
    ...supportBaseInput,
    auxiliaryF: 1,
    auxiliaryW: 1,
    queryPrimary: () => ({ hit: true, distance: Number.NaN }),
    querySecondary: () => null,
  });
  assert.equal(badQuery.supported, false);
  assert.equal(badQuery.reason, 'query-invalid');
  assert.equal(badQuery.returnCode, null);
  assert.equal(badQuery.supportHeight, null);
});

const ZONE_WITNESSES = Object.freeze({
  121: Object.freeze({ x: 2590, y: 3625, ground: -45 }),
  122: Object.freeze({ x: 3888.1, y: 4379.7, ground: -422.15 }),
  131: Object.freeze({ x: 3328, y: 1352, ground: -146.9 }),
  199: Object.freeze({ x: 7655, y: 15000, ground: 47.4279999999997 }),
  221: Object.freeze({ x: 1942.75, y: 4541.08, ground: -103.883632 }),
  222: Object.freeze({ x: 3888.1, y: 4379.7, ground: -422.15 }),
  299: Object.freeze({ x: 10000, y: 3500, ground: -3.1 }),
  321: Object.freeze({ x: 4611.5, y: 1814.301, ground: 240.05 }),
  322: Object.freeze({ x: 3888.1, y: 4379.7, ground: -422.15 }),
  399: Object.freeze({ x: 2500, y: 5000, ground: 468.3 }),
  410: Object.freeze({ x: 2500, y: 2500, ground: 0 }),
  499: Object.freeze({ x: 15028, y: 12585, ground: 367.505984 }),
  599: Object.freeze({ x: 7480, y: 5000, ground: 259.12 }),
});

test('RF-W035 13 个真实 Zone 经严格 20:1 转换均返回码 2 与精确双线性基础高度', () => {
  assert.equal(Object.keys(ZONE_WITNESSES).length, 13);
  for (const [zoneId, witness] of Object.entries(ZONE_WITNESSES)) {
    const terrain = getTerrain(zoneId);
    assert.ok(terrain, `zone ${zoneId}`);
    const sampler = getTerrainHeightSampler(terrain);
    const sampled = sampler.elevation(witness.x, witness.y);
    near(sampled, witness.ground, 1e-9, `${zoneId} W034 bilinear witness`);

    const resolved = resolveTerrainSupportState({
      terrain,
      xClient: witness.x * 20,
      yClient: witness.y * 20,
      zClient: witness.ground * 20,
      radius: 180,
      mode: 1,
    });
    assert.equal(resolved.supported, true, zoneId);
    assert.equal(resolved.terrainAvailable, true, zoneId);
    assert.equal(resolved.returnCode, 2, zoneId);
    assert.equal(resolved.source, ORIGINAL_SUPPORT_STATE_SOURCE, zoneId);
    assert.equal(resolved.heightSource, AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE);
    assert.equal(resolved.zoneId, zoneId);
    assert.equal(resolved.xWorld, witness.x);
    assert.equal(resolved.yWorld, witness.y);
    near(resolved.zWorld, witness.ground, 1e-9, `${zoneId} zWorld`);
    near(
      resolved.baseHeightWorld,
      witness.ground,
      1e-9,
      `${zoneId} baseHeightWorld`,
    );
    near(
      resolved.supportHeightWorld,
      witness.ground,
      1e-9,
      `${zoneId} supportHeightWorld`,
    );
    near(
      resolved.supportHeightClient,
      witness.ground * 20,
      1e-9,
      `${zoneId} supportHeightClient`,
    );
    near(
      resolved.supportHeight,
      witness.ground * 20,
      1e-9,
      `${zoneId} supportHeight alias`,
    );
    assert.equal(resolved.state.returnCode, 2);
    near(
      resolved.state.supportHeight,
      witness.ground * 20,
      1e-9,
      `${zoneId} state.supportHeight`,
    );
    assert.equal(resolved.appliedToMovement, false);
  }
});

test('RF-W035 跳跃仅接入 base-only code 2 门槛，返回形状兼容且不应用辅助面或碰撞', () => {
  const terrain = getTerrain('299');
  const x = 18967;
  const y = 8378;
  const expectedGround = 392.87676800000156;
  const normal = {
    x,
    y,
    z: expectedGround,
    vz: 0,
    grounded: true,
    jumpCooldownTicks: 0,
  };
  const legacy = stepJumpState(normal, terrain, {
    dt: 0.05,
    physics: JUMP_PHYSICS_DEFAULTS,
  });
  assert.deepEqual(Object.keys(legacy), ['ground', 'landed']);
  assert.equal(legacy.ground, expectedGround);
  assert.equal(legacy.landed, false);

  const support = resolveBaseOnlySupportState(
    terrain,
    x,
    y,
    expectedGround,
    JUMP_PHYSICS_DEFAULTS,
  );
  assert.equal(support.source, BASE_ONLY_SUPPORT_STATE_SOURCE);
  assert.equal(support.returnCode, 2);
  assert.equal(support.usedCode2, true);
  assert.equal(support.appliedAuxiliaryOrCollision, false);
  assert.equal(support.ground, expectedGround);
  assert.equal(support.baseGround, expectedGround);
  assert.equal(
    support.state.radius,
    BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
  );
  assert.equal(support.state.xClient, x * 20);
  assert.equal(support.state.yClient, y * 20);
  assert.equal(support.state.zClient, expectedGround * 20);
  assert.deepEqual(
    support.state.state.coordinates,
    {
      x: x * 20,
      y: y * 20,
      z: expectedGround * 20,
    },
  );
  assert.equal(support.state.auxiliary.source, 'none');
  assert.equal(support.state.returnCode, 2);
  assert.equal(support.state.collision.preliminary.called, false);
  assert.equal(support.state.collision.primary.called, false);
  assert.equal(support.state.collision.secondary.called, false);

  const integrated = stepJumpState({
    ...normal,
    z: expectedGround + 0.01,
    vz: 0,
    grounded: false,
    jumpSeq: 1,
  }, terrain, {
    dt: 0.05,
    physics: JUMP_PHYSICS_DEFAULTS,
    fixedStepMs: 50,
    includeSupportState: true,
  });
  assert.equal(integrated.landed, true);
  assert.equal(integrated.ground, expectedGround);
  assert.equal(integrated.supportReturnCode, 2);
  assert.equal(integrated.supportState.usedCode2, true);
  assert.equal(integrated.supportState.appliedAuxiliaryOrCollision, false);
});

test('RF-W035 4 个缺失 Zone 返回显式 terrain-unavailable，且支持客户端回调透传', () => {
  for (const zoneId of ['120', '220', '320', '520']) {
    const resolved = resolveTerrainSupportState({
      terrain: null,
      xClient: 100,
      yClient: 200,
      zClient: 300,
      radius: 180,
      mode: 1,
      zoneId,
    });
    assert.equal(resolved.supported, false);
    assert.equal(resolved.terrainAvailable, false);
    assert.equal(resolved.reason, 'terrain-unavailable');
    assert.equal(resolved.returnCode, null);
    assert.equal(resolved.supportHeight, null);
    assert.equal(resolved.supportHeightClient, null);
    assert.equal(resolved.supportHeightWorld, null);
  }

  const terrain = getTerrain('299');
  const witness = Object.freeze({
    xClient: 18967 * 20,
    yClient: 8378 * 20,
    zClient: 392.87676800000156 * 20,
  });
  let observed = null;
  const resolved = resolveTerrainSupportState({
    terrain,
    ...witness,
    radius: 180,
    mode: 1,
    queryPrimary: (context) => {
      observed = context;
      return hit(1);
    },
    querySecondary: () => null,
  });
  assert.ok(observed);
  assert.equal(observed.xClient, witness.xClient);
  assert.equal(observed.yClient, witness.yClient);
  assert.equal(observed.zClient, witness.zClient);
  assert.equal(observed.xWorld, 18967);
  assert.equal(observed.yWorld, 8378);
  assert.equal(observed.referenceZClient, witness.zClient + 180);
  assert.equal(observed.baseHeightWorld, 392.87676800000156);
  assert.equal(observed.baseHeightClient, witness.zClient);
  assert.equal(resolved.returnCode, 3);
  assert.equal(resolved.supportHeightClient, witness.zClient + 179);
  near(
    resolved.supportHeightWorld,
    392.87676800000156 + 179 / 20,
    1e-9,
  );
});

test('RF-W035 A 级三探针扫掠常量、能力隔离与 dt 仅截断正超限值', () => {
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_SOURCE, 'original-client-FUN_004a36e0-v1');
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS, '0x004a36e0');
  assert.equal(
    ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
    'original-client-FUN_004a40c0-v1',
  );
  assert.equal(
    ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
    '0x004a40c0',
  );
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON, 9.999999974752427e-7);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE, 1000);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN, 100);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_START_LIFT, 50);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE, 0.5);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE, 20);
  assert.equal(ORIGINAL_SWEEP_DT_CLAMP, 0.20000000298023224);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT, false);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY.appliedToMovement, false);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY.authoritativeBlockingApplied, false);
  assert.equal(ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY.queryModel, 'explicit-pure-callbacks');

  assert.equal(clampOriginalSweepDelta(-0.5), -0.5);
  assert.equal(clampOriginalSweepDelta(-0.20000000298023224), -0.20000000298023224);
  assert.equal(clampOriginalSweepDelta(0), 0);
  assert.equal(clampOriginalSweepDelta(0.199999999), 0.199999999);
  assert.equal(clampOriginalSweepDelta(0.25), 0.20000000298023224);
  assert.equal(clampOriginalSweepDelta(Number.NaN), null);
  assert.equal(clampOriginalSweepDelta(Number.POSITIVE_INFINITY), null);
});

test('RF-W035 零位移早退、epsilon 清零、最小 100 采样、起点 +50 与原始终点公式', () => {
  let callbackCount = 0;
  const early = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 0, y: 0, z: 25 },
    dt: 0.05,
    queryPrimary: () => {
      callbackCount += 1;
      return null;
    },
  });
  assert.equal(early.supported, true);
  assert.equal(early.returnCode, 0);
  assert.equal(early.earlyReturn, true);
  assert.equal(early.branch, 'early-zero');
  assert.deepEqual(early.position, { x: 10, y: 20, z: 30 });
  assert.equal(callbackCount, 0);

  const calls = [];
  const tiny = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON, y: 0, z: 0 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 20,
    dt: 0,
    queryPrimary: (context) => {
      calls.push(context);
      return null;
    },
    querySecondary: () => null,
  });
  assert.deepEqual(tiny.unit, { x: 0, y: 0, z: 0 });
  assert.equal(tiny.sampleLength, 100);
  assert.equal(tiny.transformedDirection.x, 0);
  assert.equal(tiny.probeOffset.x, 0);
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[0].start, { x: 10, y: 20, z: 80 });
  assert.deepEqual(calls[0].end, { x: 10, y: 20, z: 180 });
  assert.equal(tiny.returnCode, 0);
  assert.equal(
    tiny.position.x,
    Math.fround(10 + ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON),
  );
  assert.equal(tiny.position.y, 20);
  assert.equal(tiny.position.z, 30);

  const normalCalls = [];
  const normal = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 3, y: 4, z: 0 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 2,
    dt: 0,
    queryPrimary: (context) => {
      normalCalls.push(context);
      return null;
    },
    querySecondary: () => null,
  });
  assert.equal(normal.length, 5);
  assert.equal(normal.sampleLength, 100);
  assert.equal(normal.unit.x, 0.6000000238418579);
  assert.equal(normal.unit.y, 0.800000011920929);
  assert.equal(normal.unit.z, 0);
  assert.deepEqual(normalCalls[0].start, { x: 10, y: 20, z: 80 });
  near(normalCalls[0].end.x, 70, 5e-5);
  near(normalCalls[0].end.y, 100, 5e-5);
  assert.equal(normalCalls[0].end.z, 180);
  near(normalCalls[0].delta.x, 60, 5e-5);
  near(normalCalls[0].delta.y, 80, 5e-5);
  assert.equal(normalCalls[0].delta.z, 100);
  assert.equal(normal.returnCode, 0);
  near(normal.position.x, 13, 1e-6);
  near(normal.position.y, 24, 1e-6);
  assert.equal(normal.position.z, 30);
});

test('RF-W035 行主序 M*unit 决定 3D 探针偏移、调用顺序与原始移动方向', () => {
  const matrix = [1, 2, 3, 0, 1, 4, 5, 6, 0];
  const contexts = [];
  const sweep = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 2, y: 0, z: 0 },
    matrix,
    probeScale: 10,
    dt: 0,
    queryPrimary: (context) => {
      contexts.push({ root: 'primary', ...context });
      return null;
    },
    querySecondary: (context) => {
      contexts.push({ root: 'secondary', ...context });
      return null;
    },
  });
  assert.deepEqual(
    [...new Set(sweep.transformedDirection ? [sweep.transformedDirection.x, sweep.transformedDirection.y, sweep.transformedDirection.z] : [])],
    [1, 0, 5],
  );
  assert.deepEqual(sweep.probeOffset, { x: 5, y: 0, z: 25 });
  assert.deepEqual(sweep.probes.center.start, { x: 10, y: 20, z: 80 });
  assert.deepEqual(sweep.probes.minus.start, { x: 5, y: 20, z: 55 });
  assert.deepEqual(sweep.probes.plus.start, { x: 15, y: 20, z: 105 });
  assert.deepEqual(sweep.probes.center.end, { x: 110, y: 20, z: 180 });
  assert.deepEqual(sweep.probes.minus.end, { x: 105, y: 20, z: 155 });
  assert.deepEqual(sweep.probes.plus.end, { x: 115, y: 20, z: 205 });
  assert.deepEqual(
    contexts.map((entry) => `${entry.probe}-${entry.root}`),
    [
      'center-primary',
      'center-secondary',
      'minus-primary',
      'minus-secondary',
      'plus-primary',
      'plus-secondary',
    ],
  );
  assert.equal(sweep.returnCode, 0);
  assert.deepEqual(sweep.position, { x: 12, y: 20, z: 30 });
});

test('RF-W035 probeOffset 按 (M*unit)*manager30 后乘 0.5 的 float32 次序计算', () => {
  const sweep = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 1, y: 0, z: 0 },
    matrix: [0.002, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 1e-40,
    dt: 0,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  const transformed = Math.fround(0.002);
  const managerScale = Math.fround(1e-40);
  const expected = Math.fround(
    Math.fround(transformed * managerScale)
    * ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE,
  );
  const reversedOrder = Math.fround(
    transformed
    * Math.fround(managerScale * ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE),
  );
  assert.notEqual(expected, reversedOrder);
  assert.equal(sweep.probeOffset.x, expected);
  assert.notEqual(sweep.probeOffset.x, reversedOrder);
  assert.deepEqual(
    sweep.probes.minus.start,
    {
      x: Math.fround(-expected),
      y: 0,
      z: Math.fround(50 - expected * 0),
    },
  );
  assert.deepEqual(
    sweep.probes.plus.start,
    {
      x: expected,
      y: 0,
      z: 50,
    },
  );
});

test('RF-W035 每个探针以 1000 起始，主命中直接采用、次命中仅严格更小覆盖', () => {
  const run = (primaryDistances, secondaryDistances, sampleDelta = { x: 1500, y: 0, z: 0 }) => (
    resolveOriginalHorizontalSweep({
      position: { x: 0, y: 0, z: 0 },
      delta: sampleDelta,
      matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      probeScale: 0,
      dt: 0,
      queryPrimary: ({ index }) => (
        primaryDistances[index] == null ? null : hit(primaryDistances[index])
      ),
      querySecondary: ({ index }) => (
        secondaryDistances[index] == null ? null : hit(secondaryDistances[index])
      ),
    })
  );

  const allMiss = run([], [], { x: 200, y: 0, z: 0 });
  assert.equal(allMiss.minDist, 1000);
  assert.equal(allMiss.returnCode, 0);
  assert.equal(allMiss.position.x, 200);

  const primaryAdopt = run([1200, 1200, 1200], [], { x: 1100, y: 0, z: 0 });
  assert.equal(primaryAdopt.minDist, 1200);
  assert.equal(primaryAdopt.returnCode, 0);
  assert.equal(primaryAdopt.position.x, 1100);

  const primaryAdoptStop = run(
    [1200, 1200, 1200],
    [],
    { x: 1500, y: 0, z: 0 },
  );
  assert.equal(primaryAdoptStop.minDist, 1200);
  assert.equal(primaryAdoptStop.returnCode, 1);
  assert.equal(primaryAdoptStop.position.x, 1100);

  const tie = run([300], [300], { x: 400, y: 0, z: 0 });
  assert.equal(tie.minDist, 300);
  assert.equal(tie.probes.center.distance, 300);
  assert.equal(tie.returnCode, 1);
  assert.equal(tie.position.x, 200);

  const secondaryBeyond = run([], [1200], { x: 1500, y: 0, z: 0 });
  assert.equal(secondaryBeyond.probes.center.distance, 1000);
  assert.equal(secondaryBeyond.minDist, 1000);
  assert.equal(secondaryBeyond.returnCode, 1);
  assert.equal(secondaryBeyond.position.x, 900);
});

test('RF-W035 minDist>sampleLength 完整原位移，100<minDist<=sampleLength 沿原始 unit 停靠', () => {
  const full = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 60, y: 80, z: 10 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0,
    queryPrimary: () => hit(120),
    querySecondary: () => null,
  });
  near(full.sampleLength, 100.4987564086914, 1e-9);
  assert.equal(full.minDist, 120);
  assert.equal(full.returnCode, 0);
  assert.equal(full.branch, 'full-displacement');
  assert.deepEqual(full.position, { x: 70, y: 100, z: 40 });

  const equality = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 300, y: 400, z: 0 },
    matrix: [2, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0,
    queryPrimary: () => hit(500),
    querySecondary: () => null,
  });
  assert.equal(equality.sampleLength, 500);
  assert.equal(equality.returnCode, 1);
  assert.equal(equality.branch, 'stop');
  near(equality.position.x, 10 + 400 * 0.6, 5e-5);
  near(equality.position.y, 20 + 400 * 0.8, 5e-5);
  assert.equal(equality.position.z, 30);

  const stop = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 300, y: 400, z: 0 },
    matrix: [2, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0,
    queryPrimary: () => hit(300),
    querySecondary: () => null,
  });
  assert.equal(stop.sampleLength, 500);
  assert.equal(stop.returnCode, 1);
  assert.equal(stop.branch, 'stop');
  near(stop.position.x, 120, 5e-5);
  near(stop.position.y, 160, 5e-5);
  assert.equal(stop.position.z, 0);
});

test('RF-W035 minDist<=100 覆盖全部非对称侧滑、并列不移动与主根 guard 复检', () => {
  const base = {
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 100, y: 0, z: 0 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0.2,
  };
  const runSide = ({
    distances,
    guardHit = false,
    guardHitSecondaryOnly = false,
    useSeparateGuard = false,
  }) => {
    const guardCalls = [];
    const secondaryCalls = [];
    const result = resolveOriginalHorizontalSweep({
      ...base,
      queryPrimary: ({ index, stage }) => {
        if (stage === 'guard') {
          guardCalls.push('primary');
          return guardHit ? hit(1) : null;
        }
        return hit(distances[index]);
      },
      querySecondary: ({ index, stage }) => {
        secondaryCalls.push(index);
        if (stage === 'guard') {
          return guardHitSecondaryOnly ? hit(1) : null;
        }
        return null;
      },
      ...(useSeparateGuard ? {
        queryGuard: ({ stage }) => {
          guardCalls.push(stage);
          return guardHit ? hit(1) : null;
        },
      } : {}),
    });
    return { result, guardCalls, secondaryCalls };
  };

  const plusStep = runSide({ distances: [130, 80, 120] });
  assert.equal(plusStep.result.returnCode, 1);
  assert.equal(plusStep.result.branch, 'side-slip');
  assert.equal(plusStep.result.side.side, 'plus');
  assert.deepEqual(plusStep.result.position, { x: 4, y: 0, z: 0 });
  assert.deepEqual(plusStep.result.guard.start, { x: 0, y: 0, z: 50 });
  assert.deepEqual(plusStep.result.guard.end, { x: 4, y: 0, z: 54 });
  assert.equal(plusStep.result.guard.hit, false);
  assert.deepEqual(plusStep.guardCalls, ['primary']);

  const tie = runSide({ distances: [150, 80, 80] });
  assert.equal(tie.result.returnCode, 1);
  assert.equal(tie.result.branch, 'side-tie-no-move');
  assert.deepEqual(tie.result.position, { x: 0, y: 0, z: 0 });
  assert.equal(tie.result.guard, null);
  assert.deepEqual(tie.guardCalls, []);

  for (const distances of [
    [150, 120, 80],
    [70, 120, 70],
    [70, 120, 90],
    [100, 120, 100],
  ]) {
    const minus = runSide({ distances });
    assert.equal(minus.result.returnCode, 1);
    assert.equal(minus.result.side.side, 'minus');
    assert.deepEqual(minus.result.position, { x: -4, y: 0, z: 0 });
    assert.deepEqual(minus.result.guard.start, { x: 0, y: 0, z: 50 });
    assert.deepEqual(minus.result.guard.end, { x: -4, y: 0, z: 54 });
    assert.deepEqual(minus.guardCalls, ['primary']);
  }

  const plusGuardHit = runSide({
    distances: [130, 80, 120],
    guardHit: true,
  });
  assert.equal(plusGuardHit.result.returnCode, 1);
  assert.equal(plusGuardHit.result.guard.hit, true);
  assert.deepEqual(plusGuardHit.result.position, { x: 0, y: 0, z: 0 });

  const minusGuardHit = runSide({
    distances: [150, 120, 80],
    guardHit: true,
    useSeparateGuard: true,
  });
  assert.equal(minusGuardHit.result.returnCode, 1);
  assert.equal(minusGuardHit.result.guard.hit, true);
  assert.deepEqual(minusGuardHit.result.position, { x: 0, y: 0, z: 0 });

  const secondaryGuardIgnored = runSide({
    distances: [130, 80, 120],
    guardHitSecondaryOnly: true,
  });
  assert.equal(secondaryGuardIgnored.result.guard.hit, false);
  assert.deepEqual(secondaryGuardIgnored.result.position, { x: 4, y: 0, z: 0 });
});

test('RF-W035 侧滑步长严格为 20*dt*(M*unit)，不乘 0.5 或 manager+0x30', () => {
  const contexts = [];
  const result = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 100, y: 0, z: 0 },
    matrix: [1, 0, 0, 2, 1, 0, 0, 0, 1],
    probeScale: 400,
    dt: 0.1,
    queryPrimary: (context) => {
      if (context.stage === 'guard') return null;
      contexts.push(context);
      return hit(context.probe === 'minus' ? 80 : context.probe === 'center' ? 130 : 120);
    },
    querySecondary: () => null,
  });
  assert.equal(result.returnCode, 1);
  assert.equal(result.side.side, 'plus');
  assert.equal(result.side.stepVec.x, 2);
  assert.equal(result.side.stepVec.y, 4);
  assert.equal(result.side.stepVec.z, 0);
  near(result.position.x, 12, 1e-6);
  near(result.position.y, 24, 1e-6);
  assert.equal(result.position.z, 30);
  assert.equal(result.guard.end.x, 12);
  near(result.guard.end.y, 24, 1e-6);
  assert.equal(result.guard.end.z, 82);
  assert.equal(result.probeOffset.x, 200);
  assert.equal(result.probeOffset.y, 400);
});

test('RF-W035 预检可阻挡或跳过且不执行探针/guard；propagate 包装返回布尔并恢复', () => {
  const blockedNode = { word14: 0x0007 };
  let probeCalls = 0;
  const blocked = resolveOriginalHorizontalCollision({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 60, y: 80, z: 0 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 20,
    dt: 0.05,
    collisionNode: blockedNode,
    queryPreflight: (context) => {
      assert.equal(context.stage, 'preflight');
      assert.equal(blockedNode.word14, 0x0009);
      assert.deepEqual(context.start, { x: 10, y: 20, z: 80 });
      return { blocked: true };
    },
    queryPrimary: () => {
      probeCalls += 1;
      return null;
    },
  });
  assert.equal(blocked.supported, true);
  assert.equal(blocked.returnCode, 1);
  assert.equal(blocked.blocking, true);
  assert.equal(blocked.booleanReturn, true);
  assert.equal(blocked.branch, 'preflight-blocked');
  assert.deepEqual(blocked.position, { x: 10, y: 20, z: 30 });
  assert.equal(probeCalls, 0);
  assert.equal(blockedNode.word14, 0x0007);
  assert.equal(blocked.propagate.savedMode, 3);
  assert.equal(blocked.propagate.restored, true);
  assert.equal(blocked.wrapperFunctionAddress, '0x004a40c0');
  assert.equal(blocked.functionAddress, '0x004a36e0');

  const skipped = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 60, y: 80, z: 0 },
    dt: 0.05,
    preflight: () => ({ skip: true }),
    queryPrimary: () => {
      probeCalls += 1;
      return null;
    },
  });
  assert.equal(skipped.returnCode, 0);
  assert.equal(skipped.blocking, false);
  assert.equal(skipped.branch, 'preflight-skip');
  assert.deepEqual(skipped.position, { x: 10, y: 20, z: 30 });
  assert.equal(probeCalls, 0);
});

test('RF-W035 扫掠非法输入与回调异常返回显式 unsupported 并恢复 propagate', () => {
  for (const input of [
    {},
    { position: { x: 0, y: 0, z: 0 } },
    {
      position: { x: 0, y: 0, z: 0 },
      delta: { x: Number.NaN, y: 0, z: 0 },
    },
    {
      position: { x: 0, y: 0, z: 0 },
      delta: { x: 1, y: 0, z: 0 },
      matrix: [1, 0, 0],
    },
    {
      position: { x: 0, y: 0, z: 0 },
      delta: { x: 1, y: 0, z: 0 },
      dt: Number.NaN,
    },
  ]) {
    const result = resolveOriginalHorizontalSweep(input);
    assert.equal(result.supported, false);
    assert.equal(result.returnCode, null);
    assert.equal(result.position, null);
    assert.equal(typeof result.reason, 'string');
  }

  const node = { word14: 0x0003 };
  const invalidQuery = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 1, y: 0, z: 0 },
    dt: 0.05,
    collisionNode: node,
    queryPrimary: () => ({ hit: true, distance: Number.NaN }),
  });
  assert.equal(invalidQuery.supported, false);
  assert.equal(invalidQuery.reason, 'query-invalid');
  assert.equal(invalidQuery.returnCode, null);
  assert.equal(node.word14, 0x0003);

  const throwingNode = { word14: 0x0005 };
  const failed = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 1, y: 0, z: 0 },
    dt: 0.05,
    collisionNode: throwingNode,
    queryPrimary: () => {
      throw new Error('synthetic sweep failure');
    },
  });
  assert.equal(failed.supported, false);
  assert.equal(failed.reason, 'query-error');
  assert.equal(throwingNode.word14, 0x0005);
});
