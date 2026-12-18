import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  JUMP_PHYSICS_DEFAULTS,
  stepJumpState,
} from '../src/jump-physics.js';
import {
  evaluateJumpTrajectory,
  createJumpPredictionState,
  stepJumpPrediction,
} from '../public/jump-prediction.js';
import {
  PREDICTION_CHARACTER_RADIUS,
  canOccupyPrediction,
  createPredictionState,
  stepPrediction,
} from '../public/predicted-movement.js';
import {
  TERRAIN_COLLISION_ENCODING,
  TERRAIN_COLLISION_SOURCE,
  TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE,
  TERRAIN_MOVEMENT_AUTHORITY_SCHEMA,
  TERRAIN_MOVEMENT_AUTHORITY_SOURCE,
  isTerrainCollisionForbidden,
  isTerrainCollisionSnapshotUsable,
  terrainCollisionSnapshotSummary,
  terrainMovementAuthorityCapability,
} from '../public/terrain-collision.js';
import {
  GAYAX_PLAYABLE_ZONE_IDS,
  getZone,
} from '../src/game-data.js';
import {
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
  TERRAIN_TILE_WORLD_SIZE,
  decodeTerrainHeights,
} from '../src/terrain-format.js';
import {
  getTerrain,
  getTerrainHeights,
  isTerrainForbidden,
  terrainCollisionSnapshot,
} from '../src/terrain.js';
import {
  AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
  ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
  ORIGINAL_TERRAIN_SLOPE_EVIDENCE,
  ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
  ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
  createTerrainHeightSampler,
  getTerrainHeightSampler,
  terrainHeightCapability,
} from '../src/terrain-height.js';
import {
  WORLDS,
  canOccupy,
  moveWithCollision,
} from '../src/worlds.js';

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
const OUTDOOR_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
const RLE_EVIDENCE = Object.freeze({
  121: Object.freeze({
    runs: 1377,
    forbiddenCount: 397575,
    sha256: '83cef8ee59d95465cf976c1afa9987abdfe6e29c3d9566b266e3cd9076e380da',
  }),
  122: Object.freeze({
    runs: 127,
    forbiddenCount: 404278,
    sha256: 'e4856ac4321c192f767c8a71c884c10783a3682e7ea8b0e7946ba695cb7a4ed3',
  }),
  131: Object.freeze({
    runs: 2237,
    forbiddenCount: 392674,
    sha256: '7907cf476be8867a93846885df1c83b33fb3f97821a2f02ceea94d8a5fcb240c',
  }),
  199: Object.freeze({
    runs: 7332,
    forbiddenCount: 1483506,
    sha256: '24990dba3b9d3c5315a8e680832af90ad8b460fc2a9738d71fe946a781d05502',
  }),
  221: Object.freeze({
    runs: 2099,
    forbiddenCount: 400083,
    sha256: '2e9023b9d82168c5778c5fcafb805b16749df35201f524a838ccd1b3fbda7bd5',
  }),
  222: Object.freeze({
    runs: 127,
    forbiddenCount: 404278,
    sha256: 'e4856ac4321c192f767c8a71c884c10783a3682e7ea8b0e7946ba695cb7a4ed3',
  }),
  299: Object.freeze({
    runs: 6045,
    forbiddenCount: 2413760,
    sha256: '2f27f3fd70864f02a4a864b21b76e495abc85611fefbba9210a7da9a5c30f2d8',
  }),
  321: Object.freeze({
    runs: 3397,
    forbiddenCount: 387806,
    sha256: '98fed57a5d67712c8db3c4241b43c2984df45910106082580e2810cbd6d093fb',
  }),
  322: Object.freeze({
    runs: 127,
    forbiddenCount: 404278,
    sha256: 'e4856ac4321c192f767c8a71c884c10783a3682e7ea8b0e7946ba695cb7a4ed3',
  }),
  399: Object.freeze({
    runs: 5733,
    forbiddenCount: 1673855,
    sha256: 'f684811e58418b3220c5b1e9d3105b37323ffda365fc3f050323318ac5e5b33b',
  }),
  410: Object.freeze({
    runs: 1351,
    forbiddenCount: 102286,
    sha256: '057c69e38a11fe64b3b26e00d0a51da22d8a88300c0154da2e4a84c908296dc6',
  }),
  499: Object.freeze({
    runs: 16453,
    forbiddenCount: 5765452,
    sha256: 'be3b9cf6904ae772972dbaee7cd5ae77551940c877d8a2faf0d873df54d5bb6c',
  }),
  599: Object.freeze({
    runs: 3405,
    forbiddenCount: 483456,
    sha256: '51a66393a87c4cedbe0cb9296b6f48ad9f681cbf3a3b8e4e63855af899cbb650',
  }),
});

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function near(actual, expected, tolerance = 1e-9, message = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || 'numeric mismatch'}: ${actual} vs ${expected}`,
  );
}

function manualSameCellRaw(heights, rawWidth, sample, xFraction, yFraction) {
  const at = (column, row) => heights[row * rawWidth + column];
  const topLeft = at(sample.cellX, sample.cellY);
  const topRight = at(sample.cellX + 1, sample.cellY);
  const bottomLeft = at(sample.cellX, sample.cellY + 1);
  const bottomRight = at(sample.cellX + 1, sample.cellY + 1);
  const upper = topLeft + (topRight - topLeft) * xFraction;
  const lower = bottomLeft + (bottomRight - bottomLeft) * xFraction;
  return upper + (lower - upper) * yFraction;
}

test('17 个 Active Zone 保持 13 个真实地形与 4 个显式缺失，并锁定 7.8125 网格', () => {
  assert.deepEqual([...GAYAX_PLAYABLE_ZONE_IDS], ACTIVE_ZONE_IDS);
  assert.equal(WORLDS.size, 17);
  assert.deepEqual([...WORLDS.keys()].sort(), [...ACTIVE_ZONE_IDS].sort());
  assert.deepEqual(
    [...WORLDS.values()]
      .filter((world) => getZone(world.id).kind === 2)
      .map((world) => world.id)
      .sort(),
    [...OUTDOOR_ZONE_IDS].sort(),
  );

  for (const zoneId of PRESENT_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    const terrain = getTerrain(zoneId);
    assert.ok(world, `缺少 World ${zoneId}`);
    assert.ok(terrain, `缺少地形 ${zoneId}`);
    assert.equal(world.terrain, terrain);
    assert.equal(terrain.source, 'server-zoned');
    assert.equal(terrain.mapWidth / terrain.width, TERRAIN_TILE_WORLD_SIZE);
    assert.equal(terrain.mapHeight / terrain.height, TERRAIN_TILE_WORLD_SIZE);
    assert.equal(world.width, terrain.mapWidth);
    assert.equal(world.height, terrain.mapHeight);
    assert.equal(terrain.heightFile, `imports/gayax-server/zoned/height${zoneId}.raw`);
    assert.equal(terrain.tinfoFile, `imports/gayax-server/zoned/tinfo${zoneId}.raw`);
    const heightBytes = fs.readFileSync(path.join(projectRoot, terrain.heightFile));
    const tinfoBytes = fs.readFileSync(path.join(projectRoot, terrain.tinfoFile));
    assert.equal(heightBytes.length, (terrain.width + 1) * (terrain.height + 1) * 2);
    assert.equal(tinfoBytes.length, terrain.width * terrain.height);

    const capability = terrainHeightCapability(terrain);
    assert.equal(capability.supported, true);
    assert.equal(capability.registered, true);
    assert.equal(capability.source, AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE);
    assert.deepEqual(capability.bounds, {
      minX: 0,
      minY: 0,
      maxX: terrain.mapWidth,
      maxY: terrain.mapHeight,
    });
    assert.equal(capability.grid.vertexSpacingX, 7.8125);
    assert.equal(capability.grid.vertexSpacingY, 7.8125);
    assert.equal(
      capability.grid.expectedSamples,
      (terrain.width + 1) * (terrain.height + 1),
    );
  }

  for (const zoneId of MISSING_ZONE_IDS) {
    const world = WORLDS.get(zoneId);
    assert.ok(world, `缺失 Zone 仍需存在 World 控制壳：${zoneId}`);
    assert.equal(world.terrain, null);
    assert.equal(getTerrain(zoneId), null);
    const capability = terrainHeightCapability(world.terrain);
    assert.equal(capability.supported, false);
    assert.equal(capability.reason, 'terrain-metadata-invalid');
    assert.equal(
      fs.existsSync(path.join(projectRoot, `imports/gayax-server/zoned/height${zoneId}.raw`)),
      false,
    );
    assert.equal(
      fs.existsSync(path.join(projectRoot, `imports/gayax-server/zoned/tinfo${zoneId}.raw`)),
      false,
    );
  }
});

test('高度文件保持 Y 行反转、四角/边界及逐点双线性公式', () => {
  const syntheticTerrain = {
    id: 'synthetic-row-order',
    width: 2,
    height: 1,
    mapWidth: 15.625,
    mapHeight: 7.8125,
    source: 'server-zoned',
    heightFile: 'synthetic.raw',
    heightStats: { samples: 6 },
  };
  const runtimeRows = [
    11000, 11001, 11002,
    12000, 12001, 12002,
  ];
  const sourceBuffer = Buffer.alloc(runtimeRows.length * 2);
  for (let sourceRow = 0; sourceRow < 2; sourceRow += 1) {
    const runtimeRow = 2 - 1 - sourceRow;
    for (let column = 0; column < 3; column += 1) {
      sourceBuffer.writeUInt16LE(
        runtimeRows[runtimeRow * 3 + column],
        (sourceRow * 3 + column) * 2,
      );
    }
  }
  const decoded = decodeTerrainHeights(sourceBuffer, syntheticTerrain);
  assert.deepEqual([...decoded], runtimeRows);

  const samplerCache = new Map();
  for (const zoneId of PRESENT_ZONE_IDS) {
    const terrain = getTerrain(zoneId);
    const sampler = getTerrainHeightSampler(terrain);
    samplerCache.set(zoneId, sampler);
    const heights = getTerrainHeights(terrain);
    const rawWidth = terrain.width + 1;
    const rawHeight = terrain.height + 1;
    assert.equal(
      heights.length,
      sampler.metadata.rawWidth * sampler.metadata.rawHeight,
    );

    const sourceRaw = fs.readFileSync(path.join(projectRoot, terrain.heightFile));
    const readSourceVertex = (column, runtimeRow) => {
      const sourceRow = rawHeight - 1 - runtimeRow;
      return sourceRaw.readUInt16LE((sourceRow * rawWidth + column) * 2);
    };
    assert.equal(heights[0], readSourceVertex(0, 0));
    assert.equal(heights[rawWidth - 1], readSourceVertex(terrain.width, 0));
    assert.equal(
      heights[(rawHeight - 1) * rawWidth],
      readSourceVertex(0, terrain.height),
    );
    assert.equal(
      heights[rawHeight * rawWidth - 1],
      readSourceVertex(terrain.width, terrain.height),
    );

    const corners = [
      [0, 0, 0, 0],
      [terrain.mapWidth, 0, terrain.width, 0],
      [0, terrain.mapHeight, 0, terrain.height],
      [
        terrain.mapWidth,
        terrain.mapHeight,
        terrain.width,
        terrain.height,
      ],
    ];
    for (const [x, y, column, row] of corners) {
      const sample = sampler.sample(x, y);
      assert.ok(sample);
      const expectedRaw = readSourceVertex(column, row);
      near(sample.raw, expectedRaw, 1e-9, `${zoneId} corner raw`);
      near(
        sample.z,
        (expectedRaw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
        1e-9,
        `${zoneId} corner z`,
      );
    }

    for (const [x, y] of [
      [-0.0001, 0],
      [0, -0.0001],
      [terrain.mapWidth + 0.0001, 0],
      [0, terrain.mapHeight + 0.0001],
      [Number.NaN, 0],
    ]) {
      assert.equal(sampler.sample(x, y), null, `${zoneId}:${x},${y}`);
      assert.equal(sampler.elevation(x, y), null, `${zoneId}:${x},${y}`);
    }
    assert.equal(sampler.inBounds(0, 0), true);
    assert.equal(sampler.inBounds(terrain.mapWidth, terrain.mapHeight), true);
    assert.equal(sampler.inBounds(-0.01, 0), false);
    assert.equal(sampler.inBounds(0, terrain.mapHeight + 0.01), false);

    let seed = Number(zoneId) * 0x9e3779b1;
    for (let index = 0; index < 16; index += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const x = (seed / 0x1_0000_0000) * terrain.mapWidth;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const y = (seed / 0x1_0000_0000) * terrain.mapHeight;
      const sample = sampler.sample(x, y);
      assert.ok(sample);
      const rawWidthLocal = terrain.width + 1;
      const at = (column, row) => heights[row * rawWidthLocal + column];
      const expectedTop = at(sample.cellX, sample.cellY)
        + (at(sample.cellX + 1, sample.cellY)
          - at(sample.cellX, sample.cellY)) * sample.fractionX;
      const expectedBottom = at(sample.cellX, sample.cellY + 1)
        + (at(sample.cellX + 1, sample.cellY + 1)
          - at(sample.cellX, sample.cellY + 1)) * sample.fractionX;
      const expectedRaw = expectedTop
        + (expectedBottom - expectedTop) * sample.fractionY;
      near(sample.raw, expectedRaw, 1e-9, `${zoneId}:${x},${y}`);
      near(
        sample.z,
        (expectedRaw - TERRAIN_HEIGHT_BASE) / TERRAIN_HEIGHT_SCALE,
        1e-12,
        `${zoneId}:${x},${y}`,
      );
    }
  }
  assert.equal(samplerCache.size, 13);
});

test('13 区禁止格 RLE 保持冻结 wire 格式、冻结计数/哈希并与服务端权威一致', () => {
  const expectedKeys = [
    'encoding',
    'source',
    'width',
    'height',
    'mapWidth',
    'mapHeight',
    'initialForbidden',
    'forbiddenCount',
    'runs',
  ];
  for (const zoneId of PRESENT_ZONE_IDS) {
    const terrain = getTerrain(zoneId);
    const world = WORLDS.get(zoneId);
    const snapshot = terrainCollisionSnapshot(terrain);
    const expected = RLE_EVIDENCE[zoneId];
    assert.equal(Object.isFrozen(snapshot), true);
    assert.equal(Object.isFrozen(snapshot.runs), true);
    assert.deepEqual(Object.keys(snapshot), expectedKeys);
    assert.equal(snapshot.encoding, TERRAIN_COLLISION_ENCODING);
    assert.equal(snapshot.source, TERRAIN_COLLISION_SOURCE);
    assert.equal(snapshot.source, 'server-tinfo-0x80');
    assert.equal(snapshot.runs.length, expected.runs);
    assert.equal(snapshot.forbiddenCount, expected.forbiddenCount);
    assert.equal(snapshot.forbiddenCount, terrain.forbiddenCount);
    assert.equal(sha256(JSON.stringify(snapshot)), expected.sha256);
    assert.equal(isTerrainCollisionSnapshotUsable(snapshot), true);
    assert.deepEqual(terrainCollisionSnapshotSummary(snapshot), {
      encoding: TERRAIN_COLLISION_ENCODING,
      source: TERRAIN_COLLISION_SOURCE,
      width: terrain.width,
      height: terrain.height,
      mapWidth: terrain.mapWidth,
      mapHeight: terrain.mapHeight,
      forbiddenCount: expected.forbiddenCount,
      runCount: expected.runs,
      usable: true,
    });

    const capability = terrainMovementAuthorityCapability(snapshot);
    assert.equal(capability.schema, TERRAIN_MOVEMENT_AUTHORITY_SCHEMA);
    assert.equal(capability.source, TERRAIN_MOVEMENT_AUTHORITY_SOURCE);
    assert.equal(capability.ready, true);
    assert.deepEqual(capability.snapshot, terrainCollisionSnapshotSummary(snapshot));
    assert.equal(capability.applied.terrainForbiddenRle, true);
    assert.equal(capability.applied.axisSeparatedXThenY, true);
    assert.equal(capability.applied.strictGroundGreaterThanPredictedZ, true);
    assert.equal(capability.notApplied.slopeSpeedOrSupport, true);
    assert.equal(capability.notApplied.auxiliarySurfacesFOrW, true);
    assert.equal(capability.notApplied.supportReturnCodes, true);
    assert.equal(capability.notApplied.threeProbeSweepAndSideSlip, true);
    assert.equal(capability.notApplied.triangleMeshCollision, true);
    assert.equal(capability.notApplied.staticNifProxy0x85, true);

    const clientWorld = { ...world, terrainCollision: snapshot };
    for (const [x, y] of [
      [-1, 0],
      [0, 0],
      [terrain.mapWidth, 0],
      [0, terrain.mapHeight],
      [terrain.mapWidth, terrain.mapHeight],
      [terrain.mapWidth + 1, terrain.mapHeight + 1],
    ]) {
      assert.equal(
        isTerrainCollisionForbidden(snapshot, x, y),
        isTerrainForbidden(terrain, x, y),
        `${zoneId} boundary ${x},${y}`,
      );
      assert.equal(
        canOccupy(world, x, y, 0),
        canOccupyPrediction(clientWorld, x, y, 0),
        `${zoneId} occupancy boundary ${x},${y}`,
      );
    }

    let seed = Number(zoneId) * 0x45d9f3b;
    for (let index = 0; index < 240; index += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const x = (seed / 0x1_0000_0000) * terrain.mapWidth;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const y = (seed / 0x1_0000_0000) * terrain.mapHeight;
      const forbidden = isTerrainForbidden(terrain, x, y);
      assert.equal(
        isTerrainCollisionForbidden(snapshot, x, y),
        forbidden,
        `${zoneId}:${x},${y}`,
      );
      assert.equal(
        canOccupy(world, x, y, PREDICTION_CHARACTER_RADIUS),
        canOccupyPrediction(
          clientWorld,
          x,
          y,
          PREDICTION_CHARACTER_RADIUS,
        ),
        `${zoneId}:${x},${y}`,
      );
    }
  }
  assert.equal(TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.terrainCollision.source, 'server-tinfo-0x80');
  assert.equal(TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.terrainCollision.mask, 0x80);
  assert.equal(
    TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE.verticalLanding.predicate,
    'ground > predictedZ',
  );
});

test('真实 Zone 299 禁止格边界上服务端分轴移动与客户端预测逐轴一致', () => {
  const world = WORLDS.get('299');
  const terrain = world.terrain;
  const snapshot = terrainCollisionSnapshot(terrain);
  const clientWorld = { ...world, terrainCollision: snapshot };
  const start = { x: 4582.03125, y: 7656.25 };
  const step = terrain.mapWidth / terrain.width;
  const dx = step * 0.75;
  const dy = step * 0.75;
  assert.equal(start.x, 586.5 * step);
  assert.equal(start.y, 980 * step);
  assert.equal(canOccupy(world, start.x, start.y, 18), true);
  assert.equal(canOccupy(world, start.x + dx, start.y, 18), false);
  assert.equal(canOccupy(world, start.x, start.y + dy, 18), true);

  const serverMove = moveWithCollision(
    world,
    start.x,
    start.y,
    dx,
    dy,
    18,
  );
  assert.equal(serverMove.x, start.x);
  near(serverMove.y, start.y + dy, 1e-12, 'server Y slide');

  const prediction = createPredictionState({ ...start, at: 0 });
  stepPrediction(prediction, {
    timestamp: (Math.hypot(dx, dy) / 100) * 1_000,
    dirX: 1,
    dirY: 1,
    speed: 100,
    world: clientWorld,
    radius: 18,
  });
  assert.equal(prediction.x, serverMove.x);
  near(prediction.y, serverMove.y, 1e-12, 'client Y slide');
  assert.equal(canOccupyPrediction(clientWorld, prediction.x, prediction.y, 18), true);

  const allowedTile = { x: 4578.125, y: 7664.0625 };
  const blockedTile = { x: 4585.9375, y: 7664.0625 };
  assert.equal(isTerrainForbidden(terrain, allowedTile.x, allowedTile.y), false);
  assert.equal(isTerrainForbidden(terrain, blockedTile.x, blockedTile.y), true);
  assert.equal(canOccupy(world, allowedTile.x, allowedTile.y, 18), true);
  assert.equal(canOccupy(world, blockedTile.x, blockedTile.y, 18), false);
  assert.equal(
    isTerrainCollisionForbidden(snapshot, allowedTile.x, allowedTile.y),
    false,
  );
  assert.equal(
    isTerrainCollisionForbidden(snapshot, blockedTile.x, blockedTile.y),
    true,
  );
});

test('真实坡面见证点保持严格 ground > predictedZ 且无 groundSnapDistance 过滤', () => {
  const world = WORLDS.get('299');
  const terrain = world.terrain;
  const low = { x: 18967, y: 8365 };
  const witness = { x: 18967, y: 8378 };
  const lowGround = getTerrainHeightSampler(terrain).elevation(low.x, low.y);
  const witnessGround = getTerrainHeightSampler(terrain).elevation(
    witness.x,
    witness.y,
  );
  near(lowGround, 302.0441920000024, 1e-9);
  near(witnessGround, 392.87676800000156, 1e-9);

  const dt = 0.05;
  const gravity = JUMP_PHYSICS_DEFAULTS.gravity;
  const startVz = 25;
  const exactStartZ = witnessGround
    - (startVz * dt - 0.5 * gravity * dt * dt);
  const equality = {
    x: witness.x,
    y: witness.y,
    z: exactStartZ,
    vz: startVz,
    grounded: false,
    jumpCooldownTicks: 0,
    jumpSeq: 1,
  };
  const equalityResult = stepJumpState(equality, world, {
    dt,
    physics: {
      ...JUMP_PHYSICS_DEFAULTS,
      groundSnapDistance: 1.2,
    },
  });
  assert.equal(equalityResult.ground, witnessGround);
  assert.equal(equalityResult.landed, false);
  assert.equal(equality.grounded, false);
  assert.equal(equality.z, witnessGround);
  assert.equal(equality.vz, startVz - gravity * dt);

  const belowSupport = {
    x: witness.x,
    y: witness.y,
    z: exactStartZ - 1e-6,
    vz: startVz,
    grounded: false,
    jumpCooldownTicks: 0,
    jumpSeq: 1,
  };
  const belowSupportResult = stepJumpState(belowSupport, world, {
    dt,
    physics: {
      ...JUMP_PHYSICS_DEFAULTS,
      groundSnapDistance: 1.2,
    },
  });
  assert.equal(belowSupportResult.landed, true);
  assert.equal(belowSupport.grounded, true);
  assert.equal(belowSupport.z, witnessGround);
  assert.equal(belowSupport.vz, 0);

  const clientPredictedZ = evaluateJumpTrajectory({
    startZ: exactStartZ,
    startVz,
    gravity,
    startedAt: 0,
    timestamp: 50,
  }).z;
  assert.equal(clientPredictedZ, witnessGround);
  const clientEquality = createJumpPredictionState({
    z: exactStartZ,
    vz: startVz,
    grounded: false,
    rules: {
      ...JUMP_PHYSICS_DEFAULTS,
      groundSnapDistance: 1.2,
    },
    at: 0,
  });
  const equalityStep = stepJumpPrediction(clientEquality, {
    timestamp: 50,
    groundZ: witnessGround,
  });
  assert.equal(equalityStep.grounded, false);
  assert.equal(equalityStep.landed, false);
  assert.equal(clientEquality.z, witnessGround);

  const above = createJumpPredictionState({
    z: exactStartZ - 1e-6,
    vz: startVz,
    grounded: false,
    rules: {
      ...JUMP_PHYSICS_DEFAULTS,
      groundSnapDistance: 100,
    },
    at: 0,
  });
  const aboveStep = stepJumpPrediction(above, {
    timestamp: 50,
    groundZ: witnessGround,
  });
  assert.equal(aboveStep.grounded, true);
  assert.equal(aboveStep.landed, true);
  assert.equal(above.z, witnessGround);

  const below = createJumpPredictionState({
    z: exactStartZ + 1e-6,
    vz: startVz,
    grounded: false,
    rules: {
      ...JUMP_PHYSICS_DEFAULTS,
      groundSnapDistance: 100,
    },
    at: 0,
  });
  const belowStep = stepJumpPrediction(below, {
    timestamp: 50,
    groundZ: witnessGround,
  });
  assert.equal(belowStep.grounded, false);
  assert.equal(belowStep.landed, false);
  assert.ok(below.z > witnessGround);

  const grounded = {
    x: low.x,
    y: low.y,
    z: 0,
    vz: 9,
    grounded: true,
    jumpCooldownTicks: 0,
    jumpSeq: 0,
  };
  const moved = moveWithCollision(world, low.x, low.y, 0, 13, 18);
  assert.equal(moved.x, low.x);
  assert.equal(moved.y, witness.y);
  grounded.x = moved.x;
  grounded.y = moved.y;
  const follow = stepJumpState(grounded, world, { dt });
  assert.equal(follow.landed, false);
  assert.equal(follow.ground, witnessGround);
  assert.equal(grounded.z, witnessGround);
  assert.equal(grounded.vz, 0);
  assert.equal(grounded.grounded, true);

  const airborne = {
    x: low.x,
    y: low.y,
    z: lowGround,
    vz: 25,
    grounded: false,
    jumpCooldownTicks: 0,
    jumpSeq: 1,
  };
  const clientState = createPredictionState({ ...low, at: 0 });
  stepPrediction(clientState, {
    timestamp: 130,
    dirX: 0,
    dirY: 1,
    speed: 100,
    world,
    radius: 18,
  });
  airborne.x = clientState.x;
  airborne.y = clientState.y;
  const airResult = stepJumpState(airborne, world, { dt });
  assert.equal(airResult.landed, true);
  assert.equal(airResult.ground, witnessGround);
  assert.equal(airborne.z, witnessGround);
  assert.equal(airborne.grounded, true);
});

test('FUN_00581850 两方向诊断坡度精确复算常量、轴向、同格外推与越界', () => {
  assert.equal(ORIGINAL_TERRAIN_SLOPE_PROBE_STEP, 0.10000000149011612);
  assert.equal(ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE, 0.06400000303983688);
  assert.equal(
    ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
    1.5707600116729736,
  );
  assert.deepEqual(ORIGINAL_TERRAIN_SLOPE_EVIDENCE, {
    binary: 'gayax.bin',
    binarySha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    functionName: 'FUN_00581850',
    functionAddress: '0x581850',
    probeStep: 0.10000000149011612,
    probeStepFloat32Hex: 'cdcccc3d',
    slopeAtanScale: 0.06400000303983688,
    slopeAtanScaleFloat32Hex: '6f12833d',
    orthogonalOffset: 1.5707600116729736,
    orthogonalOffsetFloat32Hex: 'aa0ec93f',
    heightBase: TERRAIN_HEIGHT_BASE,
    coordinateBias: 10000,
    probeMode: 'same-base-cell-bilinear-extrapolation',
    headingSemantics: 'B-inferred-not-authoritative',
    callerFunction: 'FUN_0057cc70',
    callerObservedHeadings: [0, 0],
    evidenceLevel: 'A-formula-and-constants; B-heading-business-semantics',
    appliedToMovement: false,
  });

  const terrain = {
    id: 'slope-synthetic',
    width: 2,
    height: 2,
    mapWidth: 20,
    mapHeight: 20,
    source: 'server-zoned',
    heightFile: 'synthetic.raw',
    heightStats: { samples: 9 },
  };
  const heights = Uint16Array.from([
    10000, 10020, 10080,
    10100, 10120, 10180,
    10200, 10240, 10300,
  ]);
  const realSampler = createTerrainHeightSampler(terrain, { heights });
  assert.equal(typeof realSampler.sampleHeadingSlope, 'function');
  const base = realSampler.sample(5, 5);
  assert.ok(base);
  near(base.raw, 10060, 1e-12);
  near(base.z, 3, 1e-12);

  const heading = 0;
  const slope = realSampler.sampleHeadingSlope(5, 5, heading);
  assert.ok(slope);
  assert.equal(slope.source, 'original-client-FUN_00581850-diagnostic-v1');
  assert.equal(slope.evidence, ORIGINAL_TERRAIN_SLOPE_EVIDENCE);
  assert.equal(slope.evidenceLevel, ORIGINAL_TERRAIN_SLOPE_EVIDENCE.evidenceLevel);
  assert.equal(slope.headingSemantics, 'B-inferred-not-authoritative');
  assert.equal(slope.appliedToMovement, false);
  assert.equal(slope.probeMode, 'same-base-cell-bilinear-extrapolation');
  assert.deepEqual(slope.base, base);

  const expectedForwardFractions = {
    x: base.fractionX + Math.sin(heading) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
    y: base.fractionY + Math.cos(heading) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
  };
  near(slope.forward.xFraction, expectedForwardFractions.x, 1e-12);
  near(slope.forward.yFraction, expectedForwardFractions.y, 1e-12);
  const expectedForwardRaw = manualSameCellRaw(
    heights,
    3,
    base,
    expectedForwardFractions.x,
    expectedForwardFractions.y,
  );
  near(slope.forward.raw, expectedForwardRaw, 1e-12);
  near(
    slope.forward.slope,
    Math.atan(
      (base.raw - expectedForwardRaw) * ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
    ),
    1e-12,
  );
  assert.equal(
    slope.orthogonal.heading,
    heading - ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
  );
  const expectedOrthogonalFractions = {
    x: base.fractionX
      + Math.sin(slope.orthogonal.heading) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
    y: base.fractionY
      + Math.cos(slope.orthogonal.heading) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
  };
  near(
    slope.orthogonal.xFraction,
    expectedOrthogonalFractions.x,
    1e-12,
  );
  near(
    slope.orthogonal.yFraction,
    expectedOrthogonalFractions.y,
    1e-12,
  );
  const expectedOrthogonalRaw = manualSameCellRaw(
    heights,
    3,
    base,
    expectedOrthogonalFractions.x,
    expectedOrthogonalFractions.y,
  );
  near(slope.orthogonal.raw, expectedOrthogonalRaw, 1e-12);
  near(
    slope.orthogonal.slope,
    Math.atan(
      (base.raw - expectedOrthogonalRaw) * ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
    ),
    1e-12,
  );

  const quarterTurn = realSampler.sampleHeadingSlope(5, 5, Math.PI / 2);
  assert.ok(quarterTurn);
  near(
    quarterTurn.forward.xFraction,
    base.fractionX + ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
    1e-12,
  );
  near(quarterTurn.forward.yFraction, base.fractionY, 1e-12);

  const extrapolated = realSampler.sampleHeadingSlope(9.5, 5, Math.PI / 2);
  assert.ok(extrapolated);
  assert.equal(extrapolated.base.cellX, 0);
  assert.ok(extrapolated.forward.xFraction > 1);
  const expectedExtrapolatedRaw = manualSameCellRaw(
    heights,
    3,
    extrapolated.base,
    extrapolated.forward.xFraction,
    extrapolated.forward.yFraction,
  );
  near(extrapolated.forward.raw, expectedExtrapolatedRaw, 1e-12);
  assert.notEqual(
    extrapolated.forward.raw,
    realSampler.sample(extrapolated.forward.x, extrapolated.forward.y).raw,
  );

  assert.equal(realSampler.sampleHeadingSlope(-0.01, 5, 0), null);
  assert.equal(realSampler.sampleHeadingSlope(5, 5, Number.NaN), null);
  assert.equal(realSampler.sampleHeadingSlope(0, 5, -Math.PI / 2), null);
  assert.equal(realSampler.sampleHeadingSlope(5, 0, Math.PI), null);
  assert.equal(realSampler.sampleHeadingSlope(20, 5, Math.PI / 2), null);
  assert.equal(realSampler.sampleHeadingSlope(5, 20, 0), null);

  const zone299 = getTerrain('299');
  const zoneSlope = getTerrainHeightSampler(zone299).sampleHeadingSlope(
    18967,
    8378,
    0,
  );
  assert.ok(zoneSlope);
  assert.equal(zoneSlope.base.zoneId, '299');
  near(zoneSlope.base.z, 392.87676800000156, 1e-9);
  assert.ok(Number.isFinite(zoneSlope.forward.slope));
  assert.ok(Number.isFinite(zoneSlope.orthogonal.slope));
});
