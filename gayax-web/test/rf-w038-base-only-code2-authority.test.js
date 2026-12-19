import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  JUMP_PHYSICS_DEFAULTS,
  WORLD_JUMP_GRAVITY,
  WORLD_JUMP_INITIAL_SPEED_AT_100,
  resolveBaseOnlySupportState,
  stepJumpState,
} from '../src/jump-physics.js';
import {
  WORLD_UNITS_PER_SPEED_POINT_PER_SECOND,
  resolveMoveSpeedProfile,
} from '../src/movement.js';
import {
  BASE_ONLY_CODE2_SUPPORT_APPLIED_TO_MOVEMENT,
  BASE_ONLY_CODE2_SUPPORT_CAPABILITY,
  ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT,
  ORIGINAL_SUPPORT_STATE_CAPABILITY,
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
  resolveTerrainSupportState,
} from '../src/terrain-height.js';
import {
  getTerrain,
  terrainCollisionSnapshot,
} from '../src/terrain.js';
import {
  WORLDS,
  moveWithCollision,
  publicWorld,
} from '../src/worlds.js';
import {
  BASE_ONLY_CODE2_SUPPORT_AUTHORITY,
  BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
  BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE,
  BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS,
  BASE_ONLY_CODE2_SUPPORT_MODE,
  BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER,
  BASE_ONLY_CODE2_SUPPORT_SCHEMA,
  BASE_ONLY_CODE2_SUPPORT_SOURCE,
  TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE,
  baseOnlyCode2TerrainAuthorityCapability,
  terrainMovementAuthorityCapability,
} from '../public/terrain-collision.js';
import {
  applyBaseOnlyCode2SupportGate,
  createPredictionState,
  resolveBaseOnlyCode2Support,
  stepPrediction,
} from '../public/predicted-movement.js';
import { stepJumpPrediction } from '../public/jump-prediction.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

const ACTIVE_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '199', '220', '221', '222',
  '299', '320', '321', '322', '399', '410', '499', '599', '520',
]);
const PRESENT_ZONE_IDS = Object.freeze([
  '121', '122', '131', '199', '221', '222', '299',
  '321', '322', '399', '410', '499', '599',
]);
const MISSING_ZONE_IDS = Object.freeze(['120', '220', '320', '520']);
const WITNESSES = Object.freeze([
  Object.freeze({ zoneId: '121', x: 2590, y: 3625, expectedGround: -45 }),
  Object.freeze({ zoneId: '122', x: 3888.1, y: 4379.7, expectedGround: -422.15 }),
  Object.freeze({ zoneId: '131', x: 3328, y: 1352, expectedGround: -146.9 }),
  Object.freeze({ zoneId: '199', x: 7655, y: 15000, expectedGround: 47.4279999999997 }),
  Object.freeze({ zoneId: '221', x: 1942.75, y: 4541.08, expectedGround: -103.883632 }),
  Object.freeze({ zoneId: '222', x: 3888.1, y: 4379.7, expectedGround: -422.15 }),
  Object.freeze({ zoneId: '299', x: 10000, y: 3500, expectedGround: -3.1 }),
  Object.freeze({ zoneId: '321', x: 4611.5, y: 1814.301, expectedGround: 240.05 }),
  Object.freeze({ zoneId: '322', x: 3888.1, y: 4379.7, expectedGround: -422.15 }),
  Object.freeze({ zoneId: '399', x: 2500, y: 5000, expectedGround: 468.3 }),
  Object.freeze({ zoneId: '410', x: 2500, y: 2500, expectedGround: 0 }),
  Object.freeze({ zoneId: '499', x: 15028, y: 12585, expectedGround: 367.505984 }),
  Object.freeze({ zoneId: '599', x: 7480, y: 5000, expectedGround: 259.1200000000008 }),
]);
const SLOPE_WITNESS = Object.freeze({
  zoneId: '299',
  x: 18967,
  y: 8378,
  expectedGround: 392.87676800000156,
});

function near(actual, expected, tolerance = 1e-9, message = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || 'numeric mismatch'}: ${actual} vs ${expected}`,
  );
}

function cloneState(value) {
  return JSON.parse(JSON.stringify(value));
}

function canonicalCode2SupportState({
  x,
  y,
  z,
  radiusClient = BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
  extraInput = {},
}) {
  const terrain = getTerrain('299');
  const state = resolveTerrainSupportState({
    terrain,
    xClient: x * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    yClient: y * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    zClient: z * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
    radius: radiusClient,
    mode: BASE_ONLY_CODE2_SUPPORT_MODE,
    ...extraInput,
  });
  assert.equal(state.supported, true, 'canonical state supported');
  return cloneState(state);
}

test('RF-W038 只应用 base-only code 2，其余能力保持显式关闭并保留 W034/W035 历史真值', () => {
  assert.equal(
    BASE_ONLY_CODE2_SUPPORT_SCHEMA,
    'gayax-base-only-code2-support-v1',
  );
  assert.equal(
    BASE_ONLY_CODE2_SUPPORT_SOURCE,
    'original-client-FUN_004a41f0-base-only-code2',
  );
  assert.equal(BASE_ONLY_CODE2_SUPPORT_FUNCTION_ADDRESS, '0x004a41f0');
  assert.equal(BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT, 180);
  assert.equal(BASE_ONLY_CODE2_SUPPORT_MODE, 1);
  assert.equal(BASE_ONLY_CODE2_SUPPORT_DEFAULT_DISTANCE, 10000);

  assert.equal(BASE_ONLY_CODE2_SUPPORT_APPLIED_TO_MOVEMENT, true);
  assert.equal(BASE_ONLY_CODE2_SUPPORT_CAPABILITY.appliedToMovement, true);
  assert.equal(
    BASE_ONLY_CODE2_SUPPORT_CAPABILITY.scope,
    'base-height-only-return-code-2',
  );
  assert.equal(
    BASE_ONLY_CODE2_SUPPORT_AUTHORITY_SCHEMA,
    'gayax-base-only-code2-terrain-authority-v1',
  );
  assert.equal(
    BASE_ONLY_CODE2_SUPPORT_AUTHORITY.scope,
    'base-height-only-return-code-2',
  );
  assert.equal(BASE_ONLY_CODE2_SUPPORT_AUTHORITY.applied.baseHeightOnly, true);
  assert.equal(BASE_ONLY_CODE2_SUPPORT_AUTHORITY.applied.returnCode2Only, true);
  assert.equal(
    BASE_ONLY_CODE2_SUPPORT_AUTHORITY.applied.otherReturnCodesFailClosed,
    true,
  );
  assert.deepEqual(
    BASE_ONLY_CODE2_SUPPORT_AUTHORITY.notApplied,
    {
      auxiliarySurfacesFOrW: true,
      threeProbeSweepAndSideSlip: true,
      staticNifProxy0x85: true,
      dynamicBridgeStepWallGoldenTrajectories: true,
      swimmingOrWaterLevel: true,
    },
  );
  assert.equal(BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.length, 5);
  assert.deepEqual(
    BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER.map((entry) => entry.id),
    [
      'RF-W038-R01',
      'RF-W038-R02',
      'RF-W038-R03',
      'RF-W038-R04',
      'RF-W038-R05',
    ],
  );

  assert.equal(ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT, false);
  assert.equal(ORIGINAL_SUPPORT_STATE_CAPABILITY.appliedToMovement, false);
  const snapshot = terrainCollisionSnapshot(getTerrain('299'));
  const historical = terrainMovementAuthorityCapability(snapshot);
  assert.equal(TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.notApplied.supportReturnCodes, true);
  assert.equal(historical.notApplied.supportReturnCodes, true);
  const w038 = baseOnlyCode2TerrainAuthorityCapability(snapshot);
  assert.equal(w038.ready, true);
  assert.equal(w038.applied.returnCode2Only, true);
  assert.equal(w038.notApplied.auxiliarySurfacesFOrW, true);
  assert.equal(w038.notApplied.threeProbeSweepAndSideSlip, true);
  assert.equal(w038.notApplied.staticNifProxy0x85, true);
  assert.equal(w038.notApplied.dynamicBridgeStepWallGoldenTrajectories, true);
  assert.equal(w038.notApplied.swimmingOrWaterLevel, true);
  assert.equal(baseOnlyCode2TerrainAuthorityCapability(null).ready, false);
});

test('RF-W038 移速、0.1 换算、跳跃初速、重力、冷却与落地谓词保持原值', () => {
  assert.equal(WORLD_UNITS_PER_SPEED_POINT_PER_SECOND, 0.1);
  assert.equal(WORLD_JUMP_INITIAL_SPEED_AT_100, 25);
  assert.equal(WORLD_JUMP_GRAVITY, 49);
  assert.equal(JUMP_PHYSICS_DEFAULTS.initialSpeed, 25);
  assert.equal(JUMP_PHYSICS_DEFAULTS.gravity, 49);
  assert.equal(JUMP_PHYSICS_DEFAULTS.landingCooldownMs, 100);
  assert.equal(resolveMoveSpeedProfile({
    baseRunSpeed: 100,
    hp: 100,
    maxHp: 100,
  }).worldUnitsPerSecond, 10);

  const dt = 0.05;
  const landingBoundary = 0.5 * JUMP_PHYSICS_DEFAULTS.gravity * dt * dt;
  for (const [startZ, expectedLanded] of [
    [landingBoundary, false],
    [landingBoundary - 1e-6, true],
    [landingBoundary + 1e-6, false],
  ]) {
    const entity = {
      x: 0,
      y: 0,
      z: startZ,
      vz: 0,
      grounded: false,
      jumpCooldownTicks: 0,
    };
    const result = stepJumpState(entity, { terrain: null }, {
      dt,
      physics: JUMP_PHYSICS_DEFAULTS,
      fixedStepMs: 50,
    });
    assert.equal(result.landed, expectedLanded);
    assert.deepEqual(Object.keys(result), ['ground', 'landed']);
  }
});

test('RF-W038 13 个真实 Active Zone 的 client/server base-only 支撑均严格为 code 2', () => {
  assert.deepEqual(
    WITNESSES.map((entry) => entry.zoneId).sort(),
    [...PRESENT_ZONE_IDS].sort(),
  );
  for (const witness of WITNESSES) {
    const terrain = getTerrain(witness.zoneId);
    assert.ok(terrain, `Zone ${witness.zoneId} 缺失真实地形`);
    const sampler = getTerrainHeightSampler(terrain);
    const baseHeight = sampler.elevation(witness.x, witness.y);
    near(baseHeight, witness.expectedGround, 1e-9, `${witness.zoneId} witness`);

    const server = resolveTerrainBaseOnlyCode2SupportState({
      terrain,
      zoneId: witness.zoneId,
      xClient: witness.x * 20,
      yClient: witness.y * 20,
      zClient: witness.expectedGround * 20,
      radius: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
      mode: BASE_ONLY_CODE2_SUPPORT_MODE,
      fallbackGround: 999,
    });
    assert.equal(server.usedCode2, true, witness.zoneId);
    assert.equal(server.returnCode, 2, witness.zoneId);
    assert.equal(server.appliedToMovement, true, witness.zoneId);
    assert.equal(server.appliedAuxiliaryOrCollision, false, witness.zoneId);
    assert.equal(server.blocker, null, witness.zoneId);
    near(server.baseGround, witness.expectedGround, 1e-9, `${witness.zoneId} base`);
    near(server.ground, witness.expectedGround, 1e-9, `${witness.zoneId} server`);
    assert.equal(server.residuals, BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER);
    assert.equal(server.state.collision.preliminary.called, false);
    assert.equal(server.state.collision.primary.called, false);
    assert.equal(server.state.collision.spatial.called, false);
    assert.equal(server.state.collision.secondary.called, false);

    const jump = resolveBaseOnlySupportState(
      terrain,
      witness.x,
      witness.y,
      witness.expectedGround,
      JUMP_PHYSICS_DEFAULTS,
    );
    assert.equal(jump.usedCode2, true, witness.zoneId);
    assert.equal(jump.returnCode, 2, witness.zoneId);
    assert.equal(jump.appliedToMovement, true, witness.zoneId);
    near(jump.ground, server.ground, 1e-12, `${witness.zoneId} jump parity`);

    const client = resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x: witness.x,
      y: witness.y,
      z: witness.expectedGround,
      baseHeight,
      radiusClient: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
      mode: BASE_ONLY_CODE2_SUPPORT_MODE,
      fallbackGround: 999,
    });
    assert.equal(client.usedCode2, true, witness.zoneId);
    assert.equal(client.returnCode, 2, witness.zoneId);
    assert.equal(client.appliedToMovement, true, witness.zoneId);
    assert.equal(client.appliedAuxiliaryOrCollision, false, witness.zoneId);
    assert.equal(client.blocker, null, witness.zoneId);
    near(client.baseGround, witness.expectedGround, 1e-9, `${witness.zoneId} client base`);
    near(client.ground, server.ground, 1e-12, `${witness.zoneId} client/server`);
    assert.equal(client.state.auxiliary.source, 'none');
    assert.equal(client.state.collision.preliminary.called, false);
    assert.equal(client.state.collision.primary.called, false);
    assert.equal(client.state.collision.spatial.called, false);
    assert.equal(client.state.collision.secondary.called, false);
    assert.equal(client.residuals, BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER);
  }
});

test('RF-W038 4 个缺失 Zone 与越界采样均 fail-closed 并返回具名 residual', () => {
  assert.deepEqual(
    MISSING_ZONE_IDS,
    ACTIVE_ZONE_IDS.filter((zoneId) => !PRESENT_ZONE_IDS.includes(zoneId)),
  );
  for (const zoneId of MISSING_ZONE_IDS) {
    assert.equal(getTerrain(zoneId), null);
    const server = resolveTerrainBaseOnlyCode2SupportState({
      terrain: null,
      zoneId,
      xClient: 100,
      yClient: 200,
      zClient: 300,
      radius: 180,
      mode: 1,
      fallbackGround: 12,
    });
    assert.equal(server.usedCode2, false, zoneId);
    assert.equal(server.appliedToMovement, false, zoneId);
    assert.equal(server.returnCode, null, zoneId);
    assert.equal(server.blocker.code, 'terrain-unavailable', zoneId);
    assert.equal(server.ground, 12, zoneId);
    assert.equal(server.residuals, BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER);

    const client = resolveBaseOnlyCode2Support({
      terrain: null,
      terrainAvailable: false,
      x: 10,
      y: 20,
      z: 30,
      baseHeight: null,
      fallbackGround: 12,
    });
    assert.equal(client.usedCode2, false, zoneId);
    assert.equal(client.appliedToMovement, false, zoneId);
    assert.equal(client.blocker.code, 'terrain-unavailable', zoneId);
    assert.equal(client.ground, 12, zoneId);

    const jump = resolveBaseOnlySupportState(
      null,
      10,
      20,
      30,
      JUMP_PHYSICS_DEFAULTS,
    );
    assert.equal(jump.usedCode2, false, zoneId);
    assert.equal(jump.appliedToMovement, false, zoneId);
    assert.equal(jump.blocker.code, 'terrain-unavailable', zoneId);
  }

  const terrain = getTerrain('299');
  const outside = resolveTerrainBaseOnlyCode2SupportState({
    terrain,
    xClient: terrain.mapWidth * 20 + 20,
    yClient: 100,
    zClient: 0,
    radius: 180,
    mode: 1,
    fallbackGround: 7,
  });
  assert.equal(outside.usedCode2, false);
  assert.equal(outside.appliedToMovement, false);
  assert.equal(outside.returnCode, null);
  assert.equal(outside.blocker.code, 'terrain-sample-unavailable');
  assert.equal(outside.ground, 7);
});

test('RF-W038 伪造返回码 0/1/3/4/5 全部拒绝，不得采用伪支撑高度', () => {
  const terrain = getTerrain('299');
  const x = 10000;
  const y = 3500;
  const z = -3.1;
  const baseHeight = getTerrainHeightSampler(terrain).elevation(x, y);
  const canonical = canonicalCode2SupportState({ x, y, z });
  for (const returnCode of [0, 1, 3, 4, 5]) {
    const forged = cloneState(canonical);
    forged.returnCode = returnCode;
    forged.state.returnCode = returnCode;
    const gated = applyBaseOnlyCode2SupportGate({
      terrain,
      terrainAvailable: true,
      x,
      y,
      z,
      baseHeight,
      fallbackGround: 21,
    }, forged);
    assert.equal(gated.usedCode2, false, `returnCode ${returnCode}`);
    assert.equal(gated.appliedToMovement, false, `returnCode ${returnCode}`);
    assert.equal(gated.ground, 21, `returnCode ${returnCode}`);
    assert.equal(gated.blocker.code, 'return-code-not-2');
    assert.equal(gated.blocker.returnCode, returnCode);

    const resolved = resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x,
      y,
      z,
      baseHeight,
      fallbackGround: 21,
      state: forged,
    });
    assert.equal(resolved.usedCode2, false, `resolved ${returnCode}`);
    assert.equal(resolved.ground, 21, `resolved ${returnCode}`);
    assert.equal(resolved.blocker.returnCode, returnCode);

    const prediction = createPredictionState({ x, y, at: 0 });
    stepPrediction(prediction, {
      timestamp: 0,
      dirX: 0,
      dirY: 0,
      speed: 100,
      world: { ...publicWorld(WORLDS.get('299')), terrainCollision: terrainCollisionSnapshot(terrain) },
      terrain,
      terrainAvailable: true,
      z,
      groundSampler: () => baseHeight,
      supportState: forged,
    });
    assert.equal(prediction.supportState.usedCode2, false);
    assert.equal(prediction.ground, baseHeight);
    assert.equal(prediction.supportState.blocker.returnCode, returnCode);
  }

  const validCode2 = cloneState(canonical);
  validCode2.supportHeightWorld = baseHeight + 1;
  const rejectedCode2 = applyBaseOnlyCode2SupportGate({
    terrain,
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  }, validCode2);
  assert.equal(rejectedCode2.usedCode2, false);
  assert.equal(rejectedCode2.blocker.code, 'code2-support-height-mismatch');

  const unknown = applyBaseOnlyCode2SupportGate({
    terrain,
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  }, { ...validCode2, returnCode: 6 });
  assert.equal(unknown.usedCode2, false);
  assert.equal(unknown.blocker.code, 'support-state-invalid');
});

test('RF-W038 非法输入、无效地形与缺失基础高度全部 fail-closed', () => {
  const terrain = getTerrain('299');
  const cases = [
    ['support-input-invalid', { terrain, x: NaN, y: 1, z: 2, baseHeight: 3 }],
    ['support-input-invalid', { terrain, x: 1, y: Infinity, z: 2, baseHeight: 3 }],
    ['support-input-invalid', { terrain, x: 1, y: 2, z: null, baseHeight: 3 }],
    ['support-input-invalid', { terrain, x: 1, y: 2, z: 3, baseHeight: 0, radiusClient: -1 }],
    ['support-input-invalid', { terrain, x: 1, y: 2, z: 3, baseHeight: 0, mode: NaN }],
    ['terrain-unavailable', { terrain: {}, terrainAvailable: true, x: 1, y: 2, z: 3, baseHeight: 0 }],
    ['terrain-unavailable', { terrain: null, terrainAvailable: true, x: 1, y: 2, z: 3, baseHeight: 0 }],
    ['base-height-unavailable', { terrain, terrainAvailable: true, x: 1, y: 2, z: 3, baseHeight: null }],
    ['base-height-unavailable', { terrain, terrainAvailable: true, x: 1, y: 2, z: 3, baseHeight: Infinity }],
  ];
  for (const [code, input] of cases) {
    const result = resolveBaseOnlyCode2Support({
      fallbackGround: 33,
      ...input,
    });
    assert.equal(result.usedCode2, false, code);
    assert.equal(result.appliedToMovement, false, code);
    assert.equal(result.ground, 33, code);
    assert.equal(result.blocker.code, code);
    assert.equal(result.residuals, BASE_ONLY_CODE2_SUPPORT_RESIDUAL_LEDGER);
  }

  const mismatch = applyBaseOnlyCode2SupportGate({
    terrain,
    terrainAvailable: true,
    x: 10001,
    y: 3500,
    z: -3.1,
    baseHeight: -3.1,
    fallbackGround: 44,
  }, (() => {
    const state = canonicalCode2SupportState({
      x: 10001,
      y: 3500,
      z: -3.1,
    });
    state.coordinates.x += 1;
    return state;
  })());
  assert.equal(mismatch.usedCode2, false);
  assert.equal(mismatch.ground, 44);
  assert.equal(mismatch.blocker.code, 'support-state-coordinate-mismatch');
});

test('RF-W038 客户端预测与服务端权威在同一输入下 code 2 精确一致', () => {
  const witness = SLOPE_WITNESS;
  const world = WORLDS.get(witness.zoneId);
  const terrain = getTerrain(witness.zoneId);
  const sampler = getTerrainHeightSampler(terrain);
  const startGround = sampler.elevation(witness.x, witness.y);
  near(startGround, witness.expectedGround, 1e-9);

  const server = {
    x: witness.x,
    y: witness.y,
    z: startGround,
    vz: 0,
    grounded: true,
    jumpCooldownTicks: 0,
  };
  const dt = 0.05;
  const speed = 10;
  const dx = 0;
  const dy = -speed * dt;
  const serverNext = moveWithCollision(
    world,
    server.x,
    server.y,
    dx,
    dy,
    18,
  );
  server.x = serverNext.x;
  server.y = serverNext.y;
  const serverStep = stepJumpState(server, world, {
    dt,
    physics: JUMP_PHYSICS_DEFAULTS,
    fixedStepMs: 50,
    includeSupportState: true,
  });
  assert.equal(serverStep.supportReturnCode, 2);
  assert.equal(serverStep.supportState.usedCode2, true);
  assert.equal(serverStep.supportState.appliedToMovement, true);
  const expectedAtNewPosition = sampler.elevation(server.x, server.y);
  near(server.z, expectedAtNewPosition, 1e-12);
  near(serverStep.ground, expectedAtNewPosition, 1e-12);

  const clientWorld = {
    ...publicWorld(world),
    terrainCollision: terrainCollisionSnapshot(terrain),
  };
  const prediction = createPredictionState({
    x: witness.x,
    y: witness.y,
    at: 0,
  });
  stepPrediction(prediction, {
    timestamp: dt * 1000,
    dirX: 0,
    dirY: -1,
    speed,
    world: clientWorld,
    radius: 18,
    terrain,
    terrainAvailable: true,
    z: startGround,
    groundSampler: (x, y) => sampler.elevation(x, y),
  });
  assert.equal(prediction.x, server.x);
  assert.equal(prediction.y, server.y);
  assert.equal(prediction.supportState.usedCode2, true);
  assert.equal(prediction.supportState.returnCode, 2);
  assert.equal(prediction.supportState.appliedToMovement, true);
  assert.equal(prediction.supportReturnCode, 2);
  near(prediction.ground, serverStep.ground, 1e-12);
  near(prediction.baseGround, sampler.elevation(prediction.x, prediction.y), 1e-12);

  const predictionJump = {
    z: startGround,
    vz: 0,
    grounded: true,
    rules: JUMP_PHYSICS_DEFAULTS,
    at: 0,
  };
  stepJumpPrediction(predictionJump, {
    timestamp: dt * 1000,
    groundZ: prediction.ground,
  });
  assert.equal(predictionJump.grounded, server.grounded);
  near(predictionJump.z, server.z, 1e-12);

  const missingWorld = publicWorld(WORLDS.get('120'));
  const missingPrediction = createPredictionState({
    x: missingWorld.spawn.x,
    y: missingWorld.spawn.y,
    at: 0,
  });
  stepPrediction(missingPrediction, {
    timestamp: 0,
    dirX: 0,
    dirY: 0,
    speed: 10,
    world: missingWorld,
    terrain: null,
    terrainAvailable: false,
    z: 0,
    groundSampler: () => 0,
  });
  assert.equal(missingPrediction.supportState.usedCode2, false);
  assert.equal(missingPrediction.supportState.appliedToMovement, false);
  assert.equal(missingPrediction.supportState.blocker.code, 'terrain-unavailable');
  assert.equal(missingPrediction.ground, 0);
});

test('RF-W038 code 2 canonical state 的 33 类伪造或缺失字段全部 fail-closed', () => {
  const terrain = getTerrain('299');
  const x = 10000;
  const y = 3500;
  const z = -3.1;
  const baseHeight = getTerrainHeightSampler(terrain).elevation(x, y);
  const canonical = canonicalCode2SupportState({ x, y, z });
  const input = {
    terrain,
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  };
  const mutations = [
    [
      'return-code-meaning-mismatch',
      'support-state-return-code-meaning-mismatch',
      (state) => {
        state.returnCodeMeaning = 'forged-return-code-meaning';
      },
    ],
    [
      'nested-return-code-mismatch',
      'return-code-not-2',
      (state, original) => {
        original.returnCode = 3;
      },
    ],
    [
      'branch-mismatch',
      'support-state-branch-mismatch',
      (state) => {
        state.branch = 'collision-support';
      },
    ],
    [
      'nested-branch-mismatch',
      'support-state-branch-mismatch',
      (state, original) => {
        original.branch = 'collision-support';
      },
    ],
    [
      'source-mismatch',
      'support-state-source-mismatch',
      (state) => {
        state.source = 'forged-source';
      },
    ],
    [
      'function-address-mismatch',
      'support-state-function-address-mismatch',
      (state) => {
        state.functionAddress = '0xdeadbeef';
      },
    ],
    [
      'radius-mismatch',
      'support-state-radius-mismatch',
      (state) => {
        state.radius = 200;
      },
    ],
    [
      'mode-mismatch',
      'support-state-mode-mismatch',
      (state) => {
        state.mode = 3;
      },
    ],
    [
      'z-mismatch',
      'support-state-z-mismatch',
      (state) => {
        state.z += 1;
      },
    ],
    [
      'coordinates-missing',
      'support-state-coordinate-missing',
      (state) => {
        delete state.coordinates;
      },
    ],
    [
      'coordinate-alias-mismatch',
      'support-state-coordinate-mismatch',
      (state) => {
        state.xWorld += 1;
      },
    ],
    [
      'nested-coordinate-mismatch',
      'support-state-coordinate-mismatch',
      (state, original) => {
        original.coordinates.x += 1;
      },
    ],
    [
      'base-height-world-missing',
      'support-state-base-height-missing',
      (state) => {
        delete state.baseHeightWorld;
      },
    ],
    [
      'base-height-client-mismatch',
      'support-base-height-mismatch',
      (state) => {
        state.baseHeightClient += 1;
      },
    ],
    [
      'base-height-wrapper-mismatch',
      'support-base-height-mismatch',
      (state) => {
        state.baseHeight += 1;
      },
    ],
    [
      'base-height-nested-mismatch',
      'support-base-height-mismatch',
      (state, original) => {
        original.baseHeight += 1;
      },
    ],
    [
      'reference-z-original-mismatch',
      'support-state-reference-mismatch',
      (state) => {
        state.referenceZOriginal = 999999;
      },
    ],
    [
      'reference-z-mismatch',
      'support-state-reference-mismatch',
      (state) => {
        state.referenceZ += 1;
      },
    ],
    [
      'base-delta-mismatch',
      'support-state-base-delta-mismatch',
      (state) => {
        state.baseDelta += 1;
      },
    ],
    [
      'support-height-client-mismatch',
      'code2-support-height-mismatch',
      (state) => {
        state.supportHeightClient += 1;
      },
    ],
    [
      'support-height-world-mismatch',
      'code2-support-height-mismatch',
      (state) => {
        state.supportHeightWorld += 1;
      },
    ],
    [
      'factor-mismatch',
      'support-state-factor-mismatch',
      (state) => {
        state.factor = 0.8;
      },
    ],
    [
      'auxiliaries-called-mismatch',
      'support-state-auxiliary-mismatch',
      (state) => {
        state.auxiliariesCalled = true;
      },
    ],
    [
      'auxiliary-used-mismatch',
      'support-state-auxiliary-mismatch',
      (state) => {
        state.auxiliary.usedFirst = true;
      },
    ],
    [
      'collision-queries-called-mismatch',
      'support-state-collision-mismatch',
      (state) => {
        state.collisionQueriesCalled = true;
      },
    ],
    [
      'collision-called-mismatch',
      'support-state-collision-mismatch',
      (state) => {
        state.collision.preliminary.called = true;
      },
    ],
    [
      'collision-hit-mismatch',
      'support-state-collision-mismatch',
      (state) => {
        state.collision.primary.hit = true;
      },
    ],
    [
      'collision-support-mismatch',
      'support-state-collision-mismatch',
      (state) => {
        state.collision.hasSupport = true;
      },
    ],
    [
      'query-order-mismatch',
      'support-state-query-order-mismatch',
      (state) => {
        state.queryOrder.push('spatial');
      },
    ],
    [
      'propagate-mismatch',
      'support-state-propagate-mismatch',
      (state) => {
        state.propagate.setMode = 4;
      },
    ],
    [
      'sentinel-mismatch',
      'support-state-sentinel-mismatch',
      (state) => {
        state.sentinel.restored = false;
      },
    ],
    [
      'nested-state-missing',
      'support-state-canonical-missing',
      (state) => {
        delete state.state;
      },
    ],
  ];
  for (const [id, expectedBlocker, mutate] of mutations) {
    const forged = cloneState(canonical);
    mutate(forged, forged.state);
    const result = applyBaseOnlyCode2SupportGate(input, forged);
    assert.equal(result.usedCode2, false, id);
    assert.equal(result.appliedToMovement, false, id);
    assert.equal(result.appliedAuxiliaryOrCollision, false, id);
    assert.equal(result.appliedBaseHeightWorld, null, id);
    assert.equal(result.ground, 21, id);
    assert.equal(result.blocker?.code, expectedBlocker, id);
  }

  const elevatedZ = baseHeight + 500;
  const distanceState = canonicalCode2SupportState({
    x,
    y,
    z: elevatedZ,
  });
  for (const state of [distanceState, distanceState.state]) {
    state.returnCode = 2;
    state.returnCodeMeaning = 'terrain-base-height';
    state.branch = 'terrain-base-height';
    state.supportHeight =
      baseHeight * BASE_ONLY_CODE2_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
  }
  distanceState.supportHeightClient = distanceState.supportHeight;
  distanceState.supportHeightWorld = baseHeight;
  const distance = applyBaseOnlyCode2SupportGate({
    ...input,
    z: elevatedZ,
  }, distanceState);
  assert.equal(distance.usedCode2, false);
  assert.equal(distance.appliedToMovement, false);
  assert.equal(distance.appliedAuxiliaryOrCollision, false);
  assert.equal(distance.appliedBaseHeightWorld, null);
  assert.equal(distance.ground, 21);
  assert.equal(
    distance.blocker.code,
    'support-state-code2-distance-condition',
  );
  assert.equal(mutations.length + 1, 33);
});

test('RF-W038 真实辅助面/碰撞回调与组合伪造 witness 均不得伪装 code 2', () => {
  const terrain = getTerrain('299');
  const x = 10000;
  const y = 3500;
  const z = -3.1;
  const baseHeight = getTerrainHeightSampler(terrain).elevation(x, y);
  const baseInput = {
    terrain,
    xClient: x * 20,
    yClient: y * 20,
    zClient: z * 20,
    radius: BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT,
    mode: BASE_ONLY_CODE2_SUPPORT_MODE,
  };
  const auxiliaryState = resolveTerrainSupportState({
    ...baseInput,
    queryFirstAuxiliary: () => -10000,
  });
  assert.equal(auxiliaryState.auxiliariesCalled, true);
  assert.equal(auxiliaryState.collisionQueriesCalled, false);
  const auxiliaryResult = applyBaseOnlyCode2SupportGate({
    terrain,
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  }, auxiliaryState);
  assert.equal(auxiliaryResult.usedCode2, false);
  assert.equal(auxiliaryResult.blocker.code, 'support-state-auxiliary-mismatch');

  const collisionState = resolveTerrainSupportState({
    ...baseInput,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  assert.equal(collisionState.auxiliariesCalled, false);
  assert.equal(collisionState.collisionQueriesCalled, true);
  assert.equal(collisionState.collision.primary.called, true);
  assert.equal(collisionState.collision.secondary.called, true);
  const collisionResult = applyBaseOnlyCode2SupportGate({
    terrain,
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  }, collisionState);
  assert.equal(collisionResult.usedCode2, false);
  assert.equal(collisionResult.blocker.code, 'support-state-collision-mismatch');

  const combined = cloneState(canonicalCode2SupportState({ x, y, z }));
  combined.returnCode = 2;
  combined.branch = 'collision-support';
  combined.referenceZOriginal = 999999;
  combined.auxiliariesCalled = true;
  combined.auxiliary.usedFirst = true;
  combined.collisionQueriesCalled = true;
  combined.collision.preliminary.called = true;
  combined.collision.primary.hit = true;
  combined.collision.hasSupport = true;
  delete combined.coordinates;
  delete combined.baseHeightWorld;
  const combinedResult = applyBaseOnlyCode2SupportGate({
    terrain,
    terrainAvailable: true,
    x,
    y,
    z,
    baseHeight,
    fallbackGround: 21,
  }, combined);
  assert.equal(combinedResult.usedCode2, false);
  assert.equal(combinedResult.appliedToMovement, false);
  assert.equal(combinedResult.appliedAuxiliaryOrCollision, false);
  assert.equal(combinedResult.appliedBaseHeightWorld, null);
  assert.equal(combinedResult.ground, 21);
  assert.equal(combinedResult.blocker.code, 'support-state-coordinate-missing');
});

test('RF-W038 game-app 与 realtime 仅完成 base-only code 2 最小接线', () => {
  const gameApp = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  assert.match(
    gameApp,
    /resolveBaseOnlyCode2Support|BASE_ONLY_CODE2_SUPPORT_RADIUS_CLIENT/,
  );
  assert.match(
    gameApp,
    /stepPrediction\(actor\.prediction,\s*\{[\s\S]*?groundSampler:[\s\S]*?terrainAvailable:[\s\S]*?supportRadiusClient:/,
  );
  assert.match(gameApp, /terrainSupport:\s*compactTerrainSupport/);
  assert.match(gameApp, /terrainSupportAuthority:/);

  const realtime = fs.readFileSync(
    path.join(projectRoot, 'src', 'realtime.js'),
    'utf8',
  );
  assert.match(
    realtime,
    /baseOnlyCode2TerrainAuthorityCapability|BASE_ONLY_CODE2_SUPPORT_AUTHORITY/,
  );
  assert.match(realtime, /includeSupportState:\s*true/);
  assert.match(realtime, /terrainSupport:\s*publicTerrainSupport/);
  assert.match(realtime, /baseOnlyCode2Support:/);

  const terrainHeight = fs.readFileSync(
    path.join(projectRoot, 'src', 'terrain-height.js'),
    'utf8',
  );
  assert.match(terrainHeight, /resolveTerrainBaseOnlyCode2SupportState/);
  assert.match(terrainHeight, /BASE_ONLY_CODE2_SUPPORT_APPLIED_TO_MOVEMENT\s*=\s*true/);
});
