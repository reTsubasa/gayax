#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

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
  terrainMovementAuthorityCapability,
} from '../public/terrain-collision.js';
import {
  createJumpPredictionState,
  stepJumpPrediction,
} from '../public/jump-prediction.js';
import {
  GAYAX_PLAYABLE_ZONE_IDS,
  getZone,
} from '../src/game-data.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  stepJumpState,
} from '../src/jump-physics.js';
import { createApplication } from '../src/server.js';
import {
  getTerrain,
  isTerrainForbidden,
  terrainCollisionSnapshot,
} from '../src/terrain.js';
import {
  AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
  ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
  ORIGINAL_TERRAIN_SLOPE_EVIDENCE,
  ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
  ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
  getTerrainHeightSampler,
  terrainHeightCapability,
} from '../src/terrain-height.js';
import {
  TERRAIN_HEIGHT_BASE,
  TERRAIN_HEIGHT_SCALE,
} from '../src/terrain-format.js';
import {
  WORLDS,
  canOccupy,
  moveWithCollision,
} from '../src/worlds.js';

export const RF_W034_SCHEMA = 'gayax-rf-w034-terrain-movement-report-v1';
export const RF_W034_MATRIX_SCHEMA =
  'gayax-rf-w034-terrain-matrix-v1';
export const RF_W034_MOVEMENT_SCHEMA =
  'gayax-rf-w034-movement-evidence-v1';
export const RF_W034_BROWSER_SCHEMA =
  'gayax-rf-w034-browser-probe-v1';
export const RF_W034_MANIFEST_SCHEMA =
  'gayax-rf-w034-terrain-movement-manifest-v1';
export const RF_W034_WORK_ITEM = 'RF-W034';
export const RF_W034_ISSUE = '#110';
export const RF_W034_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W034_STATUS =
  'terrain-height-and-movement-authority-first-slice-verified-residuals-open';
export const RF_W034_PRE_MAPPING = Object.freeze({
  version: 'v0.4.7',
  changeId: 'V047-01',
  note: '仅建议预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W034_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W034_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '199', '220', '221', '222',
  '299', '320', '321', '322', '399', '410', '499', '599', '520',
]);
export const RF_W034_PRESENT_ZONE_IDS = Object.freeze([
  '121', '122', '131', '199', '221', '222', '299',
  '321', '322', '399', '410', '499', '599',
]);
export const RF_W034_MISSING_ZONE_IDS = Object.freeze([
  '120', '220', '320', '520',
]);
export const RF_W034_OUTDOOR_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
export const RF_W034_INTERIOR_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '220', '221',
  '222', '320', '321', '322', '520',
]);
export const RF_W034_HISTORICAL_SLOPE_WITNESS_Z = 431.8497756066661;
export const RF_W034_RESIDUAL_LEDGER = Object.freeze([
  Object.freeze({
    id: 'RF-W034-R01',
    area: 'auxiliary-surfaces-f-w',
    status: 'open',
    requirement:
      'FUN_00581480/FUN_00581680 的 f/w 第一/第二辅助面业务语义、运行数据与支撑优先级尚未接入权威移动。',
  }),
  Object.freeze({
    id: 'RF-W034-R02',
    area: 'composite-support-return-codes',
    status: 'open',
    requirement:
      'FUN_004a41f0 的返回码 0..5、0.5/0.65/0.8 降高与仅返回码 5 特殊附着未进入当前权威支撑决策。',
  }),
  Object.freeze({
    id: 'RF-W034-R03',
    area: 'original-triangle-sweep-and-static-proxy',
    status: 'open',
    requirement:
      '原版三角网、FUN_004a4140/004a4cd0 空间查询、三探针扫掠、单侧侧滑与静态 NIF 0x85 代理尚未接入权威移动。',
  }),
  Object.freeze({
    id: 'RF-W034-R04',
    area: 'dynamic-bridge-step-wall-golden-trajectories',
    status: 'open',
    requirement:
      '桥面、台阶、墙角与原版客户端动态逐帧黄金轨迹仍缺失，不能用合成公式夹具冒充运行态等价。',
  }),
  Object.freeze({
    id: 'RF-W034-R05',
    area: 'missing-terrain-sources',
    status: 'bounded',
    requirement:
      'Group 120/220/320/520 无 terrain height/tinfo 源；保持显式缺失，不造数、不伪造禁止格或双线性地形。',
  }),
  Object.freeze({
    id: 'RF-W034-R06',
    area: 'FUN-00581850-heading-semantics',
    status: 'diagnostic-only',
    requirement:
      'FUN_00581850 公式与常量已代码化，但 heading 的 entity+0x18 业务语义仍为 B，坡度仅诊断，不驱动速度或支撑。',
  }),
  Object.freeze({
    id: 'RF-W034-R07',
    area: 'legacy-jump-server-fixture',
    status: 'known-existing',
    requirement:
      '既有 test/jump-server.test.js:373 的 ground==predictedZ/+5e-7 夹具断言与严格数学不一致；本轮不放宽产品规则、不修改旧夹具。',
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const outputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w034-terrain-movement',
);
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MATRIX_JSON = 'terrain-matrix.json';
const MOVEMENT_JSON = 'movement-evidence.json';
const BROWSER_JSON = 'browser-probe.json';
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const ARTIFACT_NAMES = Object.freeze([
  BROWSER_JSON,
  MANIFEST_JSON,
  MOVEMENT_JSON,
  REPORT_JSON,
  REPORT_MARKDOWN,
  MATRIX_JSON,
]);
const SLOPE_SCENARIO_ID = 'slope-ground-follow-strict-jump';
const BOUNDARY_SCENARIO_ID = 'forbidden-boundary-axis-slide';
const SLOPE_START = Object.freeze({ x: 18967, y: 8378 });
const BOUNDARY_START = Object.freeze({ x: 4582.03125, y: 7656.25 });
const BOUNDARY_ALLOWED_NEIGHBOR = Object.freeze({
  x: 4582.03125,
  y: 7656.25,
});
const BOUNDARY_BLOCKED_NEIGHBOR = Object.freeze({
  x: 4585.9375,
  y: 7656.25,
});
const SLOPE_WITNESS = Object.freeze({ x: 18967, y: 8378 });
const SLOPE_LOW = Object.freeze({ x: 18967, y: 8365 });
const SLOPE_HIGH = Object.freeze({ x: 18967, y: 8390 });
const BOUNDARY_TILE = Object.freeze({ x: 586, y: 980 });
const BOUNDARY_BLOCKED_TILE = Object.freeze({ x: 587, y: 980 });
const BOUNDARY_ALLOWED_DOWN_TILE = Object.freeze({ x: 586, y: 981 });

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function round(value, digits = 9) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function stableValue(value, digits = 9) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return round(value, digits);
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.map((entry) => stableValue(entry, digits));
  }
  if (typeof value !== 'object') return String(value);
  const entries = Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  return Object.fromEntries(
    entries.map(([key, entry]) => [key, stableValue(entry, digits)]),
  );
}

function stableJson(value) {
  return JSON.stringify(stableValue(value));
}

function prettyJson(value) {
  return `${JSON.stringify(stableValue(value), null, 2)}\n`;
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function fileRecord(relativePath, buffer) {
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function near(left, right, tolerance = 1e-9) {
  return Math.abs(Number(left) - Number(right)) <= tolerance;
}

function tileCenter(terrain, tileX, tileY) {
  return {
    x: (tileX * terrain.mapWidth) / terrain.width,
    y: (tileY * terrain.mapHeight) / terrain.height,
  };
}

function clientMove(world, start, dx, dy) {
  const distance = Math.hypot(dx, dy);
  const state = createPredictionState({ ...start, at: 0 });
  stepPrediction(state, {
    timestamp: distance === 0 ? 0 : (distance / 100) * 1_000,
    dirX: distance === 0 ? 0 : dx / distance,
    dirY: distance === 0 ? 0 : dy / distance,
    speed: 100,
    world,
    radius: PREDICTION_CHARACTER_RADIUS,
  });
  return state;
}

export function buildRfW034ArtifactNames() {
  return [...ARTIFACT_NAMES];
}

function matrixZoneRecord(zoneId) {
  const world = WORLDS.get(zoneId);
  const zone = getZone(zoneId);
  const terrain = getTerrain(zoneId);
  assert.ok(world, `缺少 World ${zoneId}`);
  assert.ok(zone, `缺少 Zone ${zoneId}`);
  const base = {
    zoneId,
    name: world.name,
    kind: zone.kind,
    category: zone.kind === 2 ? 'outdoor' : 'interior',
    world: {
      width: world.width,
      height: world.height,
      spawn: { ...world.spawn },
    },
    terrainPresent: terrain !== null,
  };
  if (!terrain) {
    return {
      ...base,
      terrain: {
        status: 'explicit-missing',
        reason: 'no-terrain-source',
        heightFile: null,
        tinfoFile: null,
        fabricated: false,
      },
    };
  }
  const capability = terrainHeightCapability(terrain);
  const snapshot = terrainCollisionSnapshot(terrain);
  const heightBuffer = fs.readFileSync(
    path.join(projectRoot, terrain.heightFile),
  );
  const tinfoBuffer = fs.readFileSync(
    path.join(projectRoot, terrain.tinfoFile),
  );
  return {
    ...base,
    terrain: {
      status: 'present',
      source: terrain.source,
      width: terrain.width,
      height: terrain.height,
      mapWidth: terrain.mapWidth,
      mapHeight: terrain.mapHeight,
      tileWorldSize: terrain.tileWorldSize,
      vertexSpacingX: terrain.mapWidth / terrain.width,
      vertexSpacingY: terrain.mapHeight / terrain.height,
      verticesWidth: terrain.width + 1,
      verticesHeight: terrain.height + 1,
      expectedSamples: (terrain.width + 1) * (terrain.height + 1),
      heightStats: stableValue(terrain.heightStats),
      heightFile: {
        path: terrain.heightFile,
        bytes: heightBuffer.length,
        sha256: sha256(heightBuffer),
      },
      tinfoFile: {
        path: terrain.tinfoFile,
        bytes: tinfoBuffer.length,
        sha256: sha256(tinfoBuffer),
      },
      heightAuthority: {
        source: capability.source,
        registered: capability.registered,
        evidenceLevel: capability.evidenceLevel,
        bounds: capability.bounds,
        grid: capability.grid,
      },
      collisionSnapshot: {
        encoding: snapshot.encoding,
        source: snapshot.source,
        width: snapshot.width,
        height: snapshot.height,
        mapWidth: snapshot.mapWidth,
        mapHeight: snapshot.mapHeight,
        initialForbidden: snapshot.initialForbidden,
        forbiddenCount: snapshot.forbiddenCount,
        runCount: snapshot.runs.length,
        rleSnapshotSha256: sha256(JSON.stringify(snapshot)),
        usable: isTerrainCollisionSnapshotUsable(snapshot),
      },
    },
  };
}

export function buildRfW034TerrainMatrix() {
  const zones = GAYAX_PLAYABLE_ZONE_IDS.map(matrixZoneRecord);
  const present = zones.filter((entry) => entry.terrainPresent);
  const missing = zones.filter((entry) => !entry.terrainPresent);
  const outdoor = zones.filter((entry) => entry.category === 'outdoor');
  const interior = zones.filter((entry) => entry.category === 'interior');
  const checks = {
    activeZoneSetMatches:
      JSON.stringify([...GAYAX_PLAYABLE_ZONE_IDS].sort())
      === JSON.stringify([...RF_W034_ZONE_IDS].sort()),
    activeZoneCount17: zones.length === 17,
    presentTerrainZoneCount13: present.length === 13,
    explicitMissingZoneCount4: missing.length === 4,
    outdoorZoneCount6: outdoor.length === 6,
    interiorZoneCount11: interior.length === 11,
    presentZoneSetMatches:
      stableJson(present.map((entry) => entry.zoneId))
      === stableJson([...RF_W034_PRESENT_ZONE_IDS].sort()),
    missingZoneSetMatches:
      stableJson(missing.map((entry) => entry.zoneId))
      === stableJson([...RF_W034_MISSING_ZONE_IDS].sort()),
    outdoorZoneSetMatches:
      stableJson(outdoor.map((entry) => entry.zoneId))
      === stableJson([...RF_W034_OUTDOOR_ZONE_IDS].sort()),
    interiorZoneSetMatches:
      stableJson(interior.map((entry) => entry.zoneId))
      === stableJson([...RF_W034_INTERIOR_ZONE_IDS].sort()),
    allPresentTerrainRegistered: present.every(
      (entry) => entry.terrain.heightAuthority.registered === true
        && entry.terrain.source === 'server-zoned',
    ),
    allPresentTerrainGridMatches: present.every(
      (entry) => entry.terrain.vertexSpacingX === 7.8125
        && entry.terrain.vertexSpacingY === 7.8125
        && entry.terrain.expectedSamples
          === entry.terrain.verticesWidth * entry.terrain.verticesHeight,
    ),
    allPresentCollisionSnapshotsUsable: present.every(
      (entry) => entry.terrain.collisionSnapshot.usable === true,
    ),
    allMissingZonesExplicit: missing.every(
      (entry) => entry.terrain.status === 'explicit-missing'
        && entry.terrain.fabricated === false
        && entry.terrain.heightFile === null
        && entry.terrain.tinfoFile === null,
    ),
  };
  checks.allPassed = Object.values(checks).every(Boolean);
  const summary = {
    zones: zones.length,
    presentTerrainZones: present.length,
    missingTerrainZones: missing.length,
    outdoorZones: outdoor.length,
    interiorZones: interior.length,
    usableCollisionSnapshots: present.filter(
      (entry) => entry.terrain.collisionSnapshot.usable,
    ).length,
    totalHeightSamples: present.reduce(
      (sum, entry) => sum + entry.terrain.expectedSamples,
      0,
    ),
    totalHeightFileBytes: present.reduce(
      (sum, entry) => sum + entry.terrain.heightFile.bytes,
      0,
    ),
    totalTinfoFileBytes: present.reduce(
      (sum, entry) => sum + entry.terrain.tinfoFile.bytes,
      0,
    ),
    totalForbiddenTiles: present.reduce(
      (sum, entry) => sum + entry.terrain.collisionSnapshot.forbiddenCount,
      0,
    ),
    totalRleRuns: present.reduce(
      (sum, entry) => sum + entry.terrain.collisionSnapshot.runCount,
      0,
    ),
  };
  return {
    schema: RF_W034_MATRIX_SCHEMA,
    generatedAt: RF_W034_GENERATED_AT,
    workItem: RF_W034_WORK_ITEM,
    issue: RF_W034_ISSUE,
    status: RF_W034_STATUS,
    preMappedRelease: { ...RF_W034_PRE_MAPPING },
    source: {
      heightSource: AUTHORITATIVE_TERRAIN_HEIGHT_SOURCE,
      collisionSource: TERRAIN_COLLISION_SOURCE,
      collisionEncoding: TERRAIN_COLLISION_ENCODING,
      activeZoneIds: [...RF_W034_ZONE_IDS],
      presentZoneIds: [...RF_W034_PRESENT_ZONE_IDS],
      missingZoneIds: [...RF_W034_MISSING_ZONE_IDS],
    },
    summary,
    checks,
    zones,
  };
}

function serverJumpVector(world, x, y, startZ, vz, physics = JUMP_PHYSICS_DEFAULTS) {
  const entity = {
    x,
    y,
    z: startZ,
    vz,
    grounded: false,
    jumpCooldownTicks: 0,
    jumpSeq: 1,
  };
  const result = stepJumpState(entity, world, {
    dt: 0.05,
    physics,
  });
  return {
    entity,
    result,
  };
}

function clientJumpVector(x, y, groundZ, startZ, vz, rules) {
  const state = createJumpPredictionState({
    z: startZ,
    vz,
    grounded: false,
    rules,
    at: 0,
  });
  const result = stepJumpPrediction(state, {
    timestamp: 50,
    groundZ,
  });
  return {
    state,
    result,
  };
}

export function buildRfW034MovementEvidence() {
  const world = WORLDS.get('299');
  assert.ok(world?.terrain, '缺少 Zone 299 权威地形');
  const terrain = world.terrain;
  const sampler = getTerrainHeightSampler(terrain);
  const snapshot = terrainCollisionSnapshot(terrain);
  const clientWorld = { ...world, terrainCollision: snapshot };
  const tileSize = terrain.mapWidth / terrain.width;
  const dx = tileSize * 0.75;
  const dy = tileSize * 0.75;
  const serverSlide = moveWithCollision(
    world,
    BOUNDARY_START.x,
    BOUNDARY_START.y,
    dx,
    dy,
    18,
  );
  const clientSlide = clientMove(
    clientWorld,
    BOUNDARY_START,
    dx,
    dy,
  );
  const serverStop = moveWithCollision(
    world,
    BOUNDARY_ALLOWED_NEIGHBOR.x,
    BOUNDARY_ALLOWED_NEIGHBOR.y,
    dx,
    0,
    18,
  );
  const clientStop = clientMove(
    clientWorld,
    BOUNDARY_ALLOWED_NEIGHBOR,
    dx,
    0,
  );
  const occupancyBoundaryPoints = [
    [-1, 0],
    [0, 0],
    [terrain.mapWidth, 0],
    [0, terrain.mapHeight],
    [terrain.mapWidth, terrain.mapHeight],
    [terrain.mapWidth + 1, terrain.mapHeight + 1],
  ];
  const occupancyBoundaryMatches = occupancyBoundaryPoints.every(([x, y]) => (
    isTerrainCollisionForbidden(snapshot, x, y)
      === isTerrainForbidden(terrain, x, y)
    && canOccupy(world, x, y, 0) === canOccupyPrediction(clientWorld, x, y, 0)
  ));

  const lowGround = sampler.elevation(SLOPE_LOW.x, SLOPE_LOW.y);
  const witnessGround = sampler.elevation(SLOPE_WITNESS.x, SLOPE_WITNESS.y);
  const highGround = sampler.elevation(SLOPE_HIGH.x, SLOPE_HIGH.y);
  const dt = 0.05;
  const gravity = JUMP_PHYSICS_DEFAULTS.gravity;
  const startVz = 25;
  const exactStartZ = witnessGround
    - (startVz * dt - 0.5 * gravity * dt * dt);
  const serverEqual = serverJumpVector(
    world,
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    exactStartZ,
    startVz,
    { ...JUMP_PHYSICS_DEFAULTS, groundSnapDistance: 1.2 },
  );
  const serverSupportAbove = serverJumpVector(
    world,
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    exactStartZ - 1e-6,
    startVz,
    { ...JUMP_PHYSICS_DEFAULTS, groundSnapDistance: 1.2 },
  );
  const serverSupportBelow = serverJumpVector(
    world,
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    exactStartZ + 1e-6,
    startVz,
    { ...JUMP_PHYSICS_DEFAULTS, groundSnapDistance: 1.2 },
  );
  const clientEqual = clientJumpVector(
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    witnessGround,
    exactStartZ,
    startVz,
    { ...JUMP_PHYSICS_DEFAULTS, groundSnapDistance: 1.2 },
  );
  const clientSupportAbove = clientJumpVector(
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    witnessGround,
    exactStartZ - 1e-6,
    startVz,
    { ...JUMP_PHYSICS_DEFAULTS, groundSnapDistance: 100 },
  );
  const clientSupportBelow = clientJumpVector(
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    witnessGround,
    exactStartZ + 1e-6,
    startVz,
    { ...JUMP_PHYSICS_DEFAULTS, groundSnapDistance: 100 },
  );

  const groundedMove = moveWithCollision(
    world,
    SLOPE_LOW.x,
    SLOPE_LOW.y,
    0,
    SLOPE_WITNESS.y - SLOPE_LOW.y,
    18,
  );
  const groundedFollowEntity = {
    x: groundedMove.x,
    y: groundedMove.y,
    z: 0,
    vz: 7,
    grounded: true,
    jumpCooldownTicks: 0,
    jumpSeq: 0,
  };
  const groundedFollow = stepJumpState(groundedFollowEntity, world, { dt });

  const slopeDiagnostic = sampler.sampleHeadingSlope(
    SLOPE_WITNESS.x,
    SLOPE_WITNESS.y,
    0,
  );
  const slopeBoundaryNull = [
    sampler.sampleHeadingSlope(-0.01, 5, 0) === null,
    sampler.sampleHeadingSlope(5, 5, Number.NaN) === null,
    sampler.sampleHeadingSlope(0, terrain.mapHeight / 2, -Math.PI / 2) === null,
    sampler.sampleHeadingSlope(terrain.mapWidth / 2, 0, Math.PI) === null,
  ];
  const authority = terrainMovementAuthorityCapability(snapshot);
  const forwardFormulaMatches = Boolean(
    slopeDiagnostic
    && near(
      slopeDiagnostic.forward.slope,
      Math.atan(
        (slopeDiagnostic.base.raw - slopeDiagnostic.forward.raw)
          * ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
      ),
      1e-12,
    )
    && near(
      slopeDiagnostic.orthogonal.slope,
      Math.atan(
        (slopeDiagnostic.base.raw - slopeDiagnostic.orthogonal.raw)
          * ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
      ),
      1e-12,
    )
  );
  const expectedForwardXFrac = slopeDiagnostic.base.fractionX
    + Math.sin(0) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
  const expectedForwardYFrac = slopeDiagnostic.base.fractionY
    + Math.cos(0) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
  const expectedOrthHeading = -ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET;
  const expectedOrthXFrac = slopeDiagnostic.base.fractionX
    + Math.sin(expectedOrthHeading) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
  const expectedOrthYFrac = slopeDiagnostic.base.fractionY
    + Math.cos(expectedOrthHeading) * ORIGINAL_TERRAIN_SLOPE_PROBE_STEP;
  const slopeFractionsMatch = near(
    slopeDiagnostic.forward.xFraction,
    expectedForwardXFrac,
    1e-12,
  ) && near(
    slopeDiagnostic.forward.yFraction,
    expectedForwardYFrac,
    1e-12,
  ) && near(
    slopeDiagnostic.orthogonal.xFraction,
    expectedOrthXFrac,
    1e-12,
  ) && near(
    slopeDiagnostic.orthogonal.yFraction,
    expectedOrthYFrac,
    1e-12,
  );

  const checks = {
    expectedCollisionSources:
      snapshot.source === TERRAIN_COLLISION_SOURCE
      && snapshot.encoding === TERRAIN_COLLISION_ENCODING,
    occupancyBoundaryMatches,
    boundaryStartAllowed:
      canOccupy(world, BOUNDARY_START.x, BOUNDARY_START.y, 18) === true,
    blockedRightTileForbidden:
      isTerrainForbidden(
        terrain,
        BOUNDARY_ALLOWED_NEIGHBOR.x,
        BOUNDARY_ALLOWED_NEIGHBOR.y,
      ) === false
      && isTerrainForbidden(
        terrain,
        BOUNDARY_BLOCKED_NEIGHBOR.x,
        BOUNDARY_BLOCKED_NEIGHBOR.y,
      ) === true,
    axisSlideBlocksXAndKeepsY:
      near(serverSlide.x, BOUNDARY_START.x, 1e-12)
      && near(serverSlide.y, BOUNDARY_START.y + dy, 1e-12)
      && near(clientSlide.x, serverSlide.x, 1e-12)
      && near(clientSlide.y, serverSlide.y, 1e-12),
    blockedAxisStopsBoth:
      near(serverStop.x, BOUNDARY_ALLOWED_NEIGHBOR.x, 1e-12)
      && near(serverStop.y, BOUNDARY_ALLOWED_NEIGHBOR.y, 1e-12)
      && near(clientStop.x, serverStop.x, 1e-12)
      && near(clientStop.y, serverStop.y, 1e-12),
    slopeWitnessMatchesBilinear:
      near(witnessGround, 392.87676800000156, 1e-9)
      && near(lowGround, 302.0441920000024, 1e-9)
      && near(highGround, 479.57328000000433, 1e-9),
    strictEqualityRemainsAirborneServer:
      serverEqual.result.landed === false
      && serverEqual.entity.grounded === false
      && serverEqual.entity.z === witnessGround,
    strictEqualityRemainsAirborneClient:
      clientEqual.result.landed === false
      && clientEqual.result.grounded === false
      && clientEqual.state.z === witnessGround,
    supportJustAboveLandsServer:
      serverSupportAbove.result.landed === true
      && serverSupportAbove.entity.grounded === true
      && serverSupportAbove.entity.z === witnessGround,
    supportJustAboveLandsClient:
      clientSupportAbove.result.landed === true
      && clientSupportAbove.result.grounded === true
      && clientSupportAbove.state.z === witnessGround,
    supportJustBelowStaysAirborneServer:
      serverSupportBelow.result.landed === false
      && serverSupportBelow.entity.grounded === false,
    supportJustBelowStaysAirborneClient:
      clientSupportBelow.result.landed === false
      && clientSupportBelow.result.grounded === false,
    groundedFollowsNewTerrain:
      groundedFollow.landed === false
      && groundedFollow.ground === witnessGround
      && groundedFollowEntity.z === witnessGround
      && groundedFollowEntity.grounded === true,
    slopeDiagnosticMatchesFormula:
      forwardFormulaMatches && slopeFractionsMatch,
    slopeDiagnosticBoundaryRejects:
      slopeBoundaryNull.every(Boolean),
    slopeDiagnosticNotApplied:
      slopeDiagnostic.appliedToMovement === false
      && authority.notApplied.slopeSpeedOrSupport === true,
    currentAuthoritiesDeclared:
      authority.schema === TERRAIN_MOVEMENT_AUTHORITY_SCHEMA
      && authority.source === TERRAIN_MOVEMENT_AUTHORITY_SOURCE
      && authority.applied.axisSeparatedXThenY === true
      && authority.applied.strictGroundGreaterThanPredictedZ === true
      && authority.applied.terrainForbiddenRle === true,
  };
  checks.allPassed = Object.values(checks).every(Boolean);
  return {
    schema: RF_W034_MOVEMENT_SCHEMA,
    generatedAt: RF_W034_GENERATED_AT,
    workItem: RF_W034_WORK_ITEM,
    issue: RF_W034_ISSUE,
    status: RF_W034_STATUS,
    preMappedRelease: { ...RF_W034_PRE_MAPPING },
    authorities: {
      capability: authority,
      applied: authority.applied,
      notApplied: authority.notApplied,
      evidence: TERRAIN_MOVEMENT_AUTHORITY_EVIDENCE,
    },
    collisionBoundary: {
      zoneId: '299',
      tileSize,
      slide: {
        start: BOUNDARY_START,
        tile: BOUNDARY_TILE,
        dx,
        dy,
        forbiddenRightTile: BOUNDARY_BLOCKED_TILE,
        allowedDownTile: BOUNDARY_ALLOWED_DOWN_TILE,
        server: serverSlide,
        client: {
          x: clientSlide.x,
          y: clientSlide.y,
        },
      },
      stop: {
        allowed: BOUNDARY_ALLOWED_NEIGHBOR,
        blocked: BOUNDARY_BLOCKED_NEIGHBOR,
        dx,
        dy: 0,
        server: serverStop,
        client: {
          x: clientStop.x,
          y: clientStop.y,
        },
      },
      occupancyBoundaryPoints,
    },
    slopeAndJump: {
      witness: {
        points: [
          { name: 'low', ...SLOPE_LOW, groundZ: lowGround },
          { name: 'witness', ...SLOPE_WITNESS, groundZ: witnessGround },
          { name: 'high', ...SLOPE_HIGH, groundZ: highGround },
        ],
        exactStartZ,
        dt,
        gravity,
        startVz,
      },
      server: {
        equality: {
          landed: serverEqual.result.landed,
          grounded: serverEqual.entity.grounded,
          z: serverEqual.entity.z,
          vz: serverEqual.entity.vz,
        },
        supportJustAbove: {
          landed: serverSupportAbove.result.landed,
          grounded: serverSupportAbove.entity.grounded,
          z: serverSupportAbove.entity.z,
          vz: serverSupportAbove.entity.vz,
        },
        supportJustBelow: {
          landed: serverSupportBelow.result.landed,
          grounded: serverSupportBelow.entity.grounded,
          z: serverSupportBelow.entity.z,
          vz: serverSupportBelow.entity.vz,
        },
      },
      client: {
        equality: {
          landed: clientEqual.result.landed,
          grounded: clientEqual.result.grounded,
          z: clientEqual.state.z,
          vz: clientEqual.state.vz,
        },
        supportJustAbove: {
          landed: clientSupportAbove.result.landed,
          grounded: clientSupportAbove.result.grounded,
          z: clientSupportAbove.state.z,
          vz: clientSupportAbove.state.vz,
        },
        supportJustBelow: {
          landed: clientSupportBelow.result.landed,
          grounded: clientSupportBelow.result.grounded,
          z: clientSupportBelow.state.z,
          vz: clientSupportBelow.state.vz,
        },
      },
      groundedFollow: {
        from: SLOPE_LOW,
        to: groundedMove,
        ground: groundedFollow.ground,
        z: groundedFollowEntity.z,
        vz: groundedFollowEntity.vz,
        grounded: groundedFollowEntity.grounded,
      },
    },
    originalSlopeDiagnostic: {
      evidence: stableValue(ORIGINAL_TERRAIN_SLOPE_EVIDENCE, 12),
      constants: {
        probeStep: ORIGINAL_TERRAIN_SLOPE_PROBE_STEP,
        atanScale: ORIGINAL_TERRAIN_SLOPE_ATAN_SCALE,
        orthogonalOffset: ORIGINAL_TERRAIN_SLOPE_ORTHOGONAL_OFFSET,
        heightBase: TERRAIN_HEIGHT_BASE,
        heightScale: TERRAIN_HEIGHT_SCALE,
      },
      witnessSample: stableValue(slopeDiagnostic, 12),
      boundaryRejects: {
        negativeXBase: slopeBoundaryNull[0],
        nonFiniteHeading: slopeBoundaryNull[1],
        negativeXProbe: slopeBoundaryNull[2],
        negativeYProbe: slopeBoundaryNull[3],
      },
    },
    checks,
  };
}

function createDeterministicRandom() {
  let seed = 1;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

async function api(baseUrl, endpoint, {
  method = 'GET',
  token,
  body,
} = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      `${method} ${endpoint}: ${response.status} `
      + `${data.error?.code ?? data.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function createRuntime() {
  const serverErrors = [];
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    random: createDeterministicRandom(),
    logger: {
      error(...args) {
        serverErrors.push(args.map((value) => (
          value instanceof Error ? value.stack || value.message : String(value)
        )).join(' '));
      },
      warn() {},
      info() {},
      log() {},
    },
  });
  const address = await app.listen(0, '127.0.0.1');
  return {
    app,
    baseUrl: `http://127.0.0.1:${address.port}`,
    serverErrors,
    runId: `${Date.now().toString(36)}${process.pid.toString(36)}`.slice(-9),
  };
}

async function createIdentity(app, baseUrl, {
  runId,
  suffix,
  name,
  target,
}) {
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w034${runId}${suffix}`,
      displayName: `地形移动${suffix}`,
      password: 'RFW034QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: {
        STR: 30,
        DEX: 0,
        VIT: 0,
        MET: 0,
        CHA: 0,
      },
      starterVillageId: 'esfargo-维奥瓦',
    },
  });
  app.database.teleportCharacter(created.character.id, {
    worldId: '299',
    x: target.x,
    y: target.y,
  });
  const stored = app.database.getCharacter(created.character.id);
  assert.equal(stored.worldId, '299');
  assert.ok(near(stored.x, target.x, 1e-6));
  assert.ok(near(stored.y, target.y, 1e-6));
  return {
    token: registration.token,
    character: created.character,
    target,
  };
}

function initBrowserProbe(sessionToken) {
  try {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  } catch {}
  window.__gayaxCaptureCamera = true;
  const probe = {
    frames: [],
    messages: [],
    selfId: null,
    lastFrameAt: null,
    resetFrames() {
      this.frames.length = 0;
      this.lastFrameAt = null;
    },
  };
  window.__w034Probe = probe;
  const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => nativeRequestAnimationFrame((timestamp) => {
    const result = callback(timestamp);
    const canvas = document.querySelector('#gameCanvas');
    const movement = canvas?.__gayaxMovementState ?? null;
    if (movement && movement.at !== probe.lastFrameAt) {
      probe.lastFrameAt = movement.at;
      const jump = movement.jumpPrediction;
      probe.frames.push({
        sampleAt: performance.now(),
        at: movement.at,
        x: movement.x,
        y: movement.y,
        predictedX: movement.predictedX,
        predictedY: movement.predictedY,
        authoritativeX: movement.authoritativeX,
        authoritativeY: movement.authoritativeY,
        visualX: movement.visualX,
        visualY: movement.visualY,
        z: movement.z,
        rz: movement.rz,
        vz: movement.vz,
        grounded: movement.grounded,
        jumpSeq: movement.jumpSeq,
        terrainCollisionUsable: movement.terrainCollisionUsable,
        jumpPrediction: jump ? {
          z: jump.z,
          vz: jump.vz,
          grounded: jump.grounded,
          visualZ: jump.visualZ,
          visualOffset: jump.visualOffset,
          source: jump.source,
          pendingSeq: jump.pendingSeq,
          confirmedSeq: jump.confirmedSeq,
          authoritySeq: jump.authoritySeq,
          ackLatencyMs: jump.ackLatencyMs,
        } : null,
      });
      if (probe.frames.length > 1200) probe.frames.shift();
    }
    return result;
  });
  const NativeWebSocket = window.WebSocket;
  class TrackedWebSocket extends NativeWebSocket {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', (event) => {
        let message;
        try {
          message = JSON.parse(String(event.data));
        } catch {
          return;
        }
        const type = message?.type;
        const payload = message?.payload ?? {};
        if (type === 'session.ready' || type === 'travel.arrived') {
          const self = payload.self
            ?? payload.players?.find((player) => player.id === payload.selfId);
          if (self?.id !== undefined) probe.selfId = self.id;
          probe.messages.push({
            at: performance.now(),
            type,
            self: self ? {
              x: self.x,
              y: self.y,
              z: self.z,
              vz: self.vz,
              grounded: self.grounded,
              jumpSeq: self.jumpSeq,
            } : null,
          });
          return;
        }
        if (type === 'world.snapshot') {
          const self = payload.players?.find(
            (player) => player.id === probe.selfId,
          );
          if (!self) return;
          probe.messages.push({
            at: performance.now(),
            type,
            tick: payload.tick,
            self: {
              x: self.x,
              y: self.y,
              z: self.z,
              vz: self.vz,
              grounded: self.grounded,
              jumpSeq: self.jumpSeq,
            },
          });
          return;
        }
        if (type === 'input.ack' || type === 'error') {
          probe.messages.push({
            at: performance.now(),
            type,
            payload,
          });
        }
      });
    }
  }
  window.WebSocket = TrackedWebSocket;
}

function attachPageDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
  };
  page.on('console', (message) => {
    if (message.type() === 'error') {
      diagnostics.consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('requestfailed', (request) => {
    const pathname = new URL(request.url()).pathname;
    diagnostics.requestFailures.push(
      `${request.method()} ${pathname} `
      + `${request.failure()?.errorText || 'request-failed'}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      diagnostics.failedResponses.push({
        status: response.status(),
        pathname: new URL(response.url()).pathname,
      });
    }
  });
  return diagnostics;
}

async function waitForGameReady(page) {
  await page.locator('#gameView').waitFor({
    state: 'visible',
    timeout: 60_000,
  });
  await page.waitForFunction(() => {
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const canvas = document.querySelector('#gameCanvas');
    const movement = canvas?.__gayaxMovementState;
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      assets = {};
    }
    const terrainDraw = assets.scheduler?.terrainDraw;
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === '辽野之国'
      && loading?.hidden === true
      && error?.hidden === true
      && Boolean(movement)
      && movement.terrainCollisionUsable === true
      && movement.grounded === true
      && Number.isFinite(movement.z)
      && window.__w034Probe?.selfId !== null
      && terrainDraw?.drawn > 0
      && terrainDraw?.fallbackDrawn === 0
    );
  }, null, {
    timeout: 120_000,
    polling: 250,
  });
  await delay(700);
}

async function readPageSnapshot(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    let assets = {};
    try {
      assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    } catch {
      assets = {};
    }
    return {
      movement: canvas?.__gayaxMovementState ?? null,
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      terrainDraw: assets.scheduler?.terrainDraw ?? null,
      movementSummary: assets.movement ?? null,
      assetErrors: {
        modelCount: Object.keys(assets.models ?? {}).length,
        failedModelCount: Object.values(assets.models ?? {}).filter(
          (record) => record?.status === 'error',
        ).length,
      },
    };
  });
}

function compactMovement(movement) {
  if (!movement) return null;
  const jump = movement.jumpPrediction;
  return stableValue({
    at: movement.at,
    x: movement.x,
    y: movement.y,
    predictedX: movement.predictedX,
    predictedY: movement.predictedY,
    authoritativeX: movement.authoritativeX,
    authoritativeY: movement.authoritativeY,
    visualX: movement.visualX,
    visualY: movement.visualY,
    z: movement.z,
    rz: movement.rz,
    vz: movement.vz,
    grounded: movement.grounded,
    jumpSeq: movement.jumpSeq,
    terrainCollisionUsable: movement.terrainCollisionUsable,
    jumpPrediction: jump ? {
      z: jump.z,
      vz: jump.vz,
      grounded: jump.grounded,
      visualZ: jump.visualZ,
      visualOffset: jump.visualOffset,
      source: jump.source,
      pendingSeq: jump.pendingSeq,
      confirmedSeq: jump.confirmedSeq,
      authoritySeq: jump.authoritySeq,
      ackLatencyMs: jump.ackLatencyMs,
    } : null,
  }, 9);
}

function compactFrame(frame) {
  return stableValue({
    sampleAt: frame.sampleAt,
    at: frame.at,
    x: frame.x,
    y: frame.y,
    predictedX: frame.predictedX,
    predictedY: frame.predictedY,
    authoritativeX: frame.authoritativeX,
    authoritativeY: frame.authoritativeY,
    z: frame.z,
    rz: frame.rz,
    vz: frame.vz,
    grounded: frame.grounded,
    jumpSeq: frame.jumpSeq,
    terrainCollisionUsable: frame.terrainCollisionUsable,
    jumpPrediction: frame.jumpPrediction
      ? {
        z: frame.jumpPrediction.z,
        vz: frame.jumpPrediction.vz,
        grounded: frame.jumpPrediction.grounded,
        visualZ: frame.jumpPrediction.visualZ,
        visualOffset: frame.jumpPrediction.visualOffset,
        source: frame.jumpPrediction.source,
        pendingSeq: frame.jumpPrediction.pendingSeq,
        confirmedSeq: frame.jumpPrediction.confirmedSeq,
        authoritySeq: frame.jumpPrediction.authoritySeq,
        ackLatencyMs: frame.jumpPrediction.ackLatencyMs,
      }
      : null,
  }, 9);
}

function movementKeyCandidates(yaw) {
  const forward = [-Math.sin(yaw), -Math.cos(yaw)];
  const right = [Math.cos(yaw), -Math.sin(yaw)];
  return [
    { key: 'KeyW', vector: forward },
    { key: 'KeyS', vector: [-forward[0], -forward[1]] },
    { key: 'KeyD', vector: right },
    { key: 'KeyA', vector: [-right[0], -right[1]] },
  ].map((candidate) => ({
    key: candidate.key,
    x: candidate.vector[0],
    y: candidate.vector[1],
  }));
}

function normalizedVector(keys) {
  const x = keys.reduce((sum, entry) => sum + entry.x, 0);
  const y = keys.reduce((sum, entry) => sum + entry.y, 0);
  const length = Math.hypot(x, y);
  return {
    x: x / length,
    y: y / length,
  };
}

function chooseSlopeMovePlan(yaw) {
  const candidates = movementKeyCandidates(yaw);
  const target = [0, 1];
  const selected = candidates
    .map((candidate) => ({
      ...candidate,
      projection: candidate.x * target[0] + candidate.y * target[1],
    }))
    .sort((left, right) => right.projection - left.projection)[0];
  const vector = normalizedVector([selected]);
  return {
    keys: [selected.key],
    vector,
  };
}

function chooseBoundaryMovePlan(yaw) {
  const candidates = movementKeyCandidates(yaw);
  const plans = candidates.map((candidate) => ({
    keys: [candidate.key],
    vector: normalizedVector([candidate]),
  }));
  for (let left = 0; left < candidates.length; left += 1) {
    for (let right = left + 1; right < candidates.length; right += 1) {
      const ordered = [candidates[left], candidates[right]].sort(
        (first, second) => (
          second.x - first.x
          || second.y - first.y
        ),
      );
      plans.push({
        keys: ordered.map((candidate) => candidate.key),
        vector: normalizedVector([candidates[left], candidates[right]]),
      });
    }
  }
  const valid = plans.filter(
    (plan) => plan.vector.x >= 0.08 && plan.vector.y >= 0.08,
  );
  assert.ok(valid.length > 0, `无法从 yaw=${yaw} 选择第一象限移动键`);
  valid.sort((left, right) => (
    Math.min(right.vector.x, right.vector.y)
      - Math.min(left.vector.x, left.vector.y)
  ));
  return valid[0];
}

async function openCharacterPage(browser, runtime, identity) {
  const context = await browser.newContext({
    viewport: {
      width: RF_W034_VIEWPORT.width,
      height: RF_W034_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W034_VIEWPORT.deviceScaleFactor,
  });
  await context.addInitScript(initBrowserProbe, identity.token);
  const page = await context.newPage();
  const diagnostics = attachPageDiagnostics(page);
  await page.goto(runtime.baseUrl, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  await card.locator('.enter-button').click();
  await waitForGameReady(page);
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.focus();
  });
  return {
    context,
    page,
    diagnostics,
  };
}

async function readProbe(page) {
  return page.evaluate(() => ({
    frames: window.__w034Probe.frames.slice(),
    messages: window.__w034Probe.messages.slice(),
  }));
}

function diagnosticsAreClean(diagnostics) {
  return diagnostics.consoleErrors.length === 0
    && diagnostics.pageErrors.length === 0
    && diagnostics.requestFailures.length === 0
    && diagnostics.failedResponses.length === 0;
}

function snapshotDiagnostics(diagnostics) {
  return {
    consoleErrors: [...diagnostics.consoleErrors],
    pageErrors: [...diagnostics.pageErrors],
    requestFailures: [...diagnostics.requestFailures],
    failedResponses: diagnostics.failedResponses.map((entry) => ({
      ...entry,
    })),
  };
}

function terrainDrawObserved(terrainDraw) {
  return Boolean(
    terrainDraw
    && terrainDraw.drawn > 0
    && terrainDraw.desired > 0
    && terrainDraw.fallbackDrawn === 0,
  );
}

async function runSlopeScenario(browser, runtime, identity) {
  const { context, page, diagnostics } = await openCharacterPage(
    browser,
    runtime,
    identity,
  );
  try {
    const world = WORLDS.get('299');
    const sampler = getTerrainHeightSampler(world.terrain);
    const expectedGround = sampler.elevation(
      identity.target.x,
      identity.target.y,
    );
    const initialSnapshot = await readPageSnapshot(page);
    const initial = initialSnapshot.movement;
    const cameraYaw = Number(initialSnapshot.camera?.yaw) || 0;
    const movePlan = chooseSlopeMovePlan(cameraYaw);
    await page.evaluate(() => window.__w034Probe.resetFrames());
    const walkStartedAt = await page.evaluate(() => performance.now());
    for (const key of movePlan.keys) await page.keyboard.down(key);
    let walkEndReason = 'timeout';
    const walkDeadline = Date.now() + 2_800;
    while (Date.now() < walkDeadline) {
      await delay(100);
      const current = await readPageSnapshot(page);
      const movement = current.movement;
      if (
        movement
        && Math.hypot(
          movement.predictedX - identity.target.x,
          movement.predictedY - identity.target.y,
        ) >= 4.5
      ) {
        walkEndReason = 'distance-reached';
        break;
      }
    }
    const walkReleasedAt = await page.evaluate(() => performance.now());
    for (const key of movePlan.keys) await page.keyboard.up(key);
    await delay(300);
    const jumpStartedAt = await page.evaluate(() => performance.now());
    const preJumpSnapshot = await readPageSnapshot(page);
    await page.keyboard.press('Space');
    await page.waitForFunction((startedAt) => (
      window.__w034Probe.frames.some((frame) => (
        frame.sampleAt > startedAt
        && frame.jumpPrediction?.grounded === false
      ))
    ), jumpStartedAt, { timeout: 4_000, polling: 25 });
    const firstAir = await page.evaluate((startedAt) => (
      window.__w034Probe.frames.find((frame) => (
        frame.sampleAt > startedAt
        && frame.jumpPrediction?.grounded === false
      ))
    ), jumpStartedAt);
    const jumpSeq = Number(
      firstAir?.jumpPrediction?.pendingSeq
      ?? firstAir?.jumpPrediction?.confirmedSeq
      ?? firstAir?.jumpSeq,
    ) || 1;
    await page.waitForFunction(({ startedAt, firstAirAt, seq }) => (
      window.__w034Probe.frames.some((frame) => (
        frame.sampleAt > firstAirAt
        && frame.sampleAt > startedAt
        && frame.jumpPrediction?.grounded === true
        && (
          frame.jumpPrediction?.authoritySeq >= seq
          || frame.jumpSeq >= seq
        )
      ))
    ), {
      startedAt: jumpStartedAt,
      firstAirAt: firstAir.sampleAt,
      seq: jumpSeq,
    }, { timeout: 6_000, polling: 25 });
    await delay(400);

    const trace = await readProbe(page);
    const finalSnapshot = await readPageSnapshot(page);
    const finalMovement = finalSnapshot.movement;
    const frames = trace.frames;
    const messages = trace.messages;
    const walkingFrames = frames.filter(
      (frame) => frame.sampleAt >= walkStartedAt
        && frame.sampleAt < jumpStartedAt,
    );
    const airFrames = frames.filter(
      (frame) => frame.sampleAt > jumpStartedAt
        && frame.jumpPrediction?.grounded === false,
    );
    const lastAir = airFrames.at(-1) ?? null;
    const landingFrame = lastAir
      ? frames.find(
        (frame) => frame.sampleAt > lastAir.sampleAt
          && frame.jumpPrediction?.grounded === true,
      ) ?? null
      : null;
    const peakFrame = airFrames.reduce((best, frame) => (
      !best || frame.jumpPrediction.z > best.jumpPrediction.z ? frame : best
    ), null);
    const walkingGroundErrors = walkingFrames.map((frame) => {
      const ground = sampler.elevation(frame.predictedX, frame.predictedY);
      const predictedZ = frame.jumpPrediction?.z ?? frame.z;
      return ground === null
        ? Number.POSITIVE_INFINITY
        : Math.abs(predictedZ - ground);
    });
    const maxWalkingGroundError = walkingGroundErrors.length > 0
      ? Math.max(...walkingGroundErrors)
      : null;
    const walkingStart = walkingFrames[0] ?? null;
    const walkingEnd = walkingFrames.at(-1) ?? null;
    const walkedDistance = walkingStart && walkingEnd
      ? Math.hypot(
        walkingEnd.predictedX - walkingStart.predictedX,
        walkingEnd.predictedY - walkingStart.predictedY,
      )
      : 0;
    const landingTerrainZ = landingFrame
      ? sampler.elevation(landingFrame.predictedX, landingFrame.predictedY)
      : null;
    const landingGroundError = landingFrame && landingTerrainZ !== null
      ? Math.abs(landingFrame.jumpPrediction.z - landingTerrainZ)
      : null;
    const jumpAck = messages.find((message) => (
      message.type === 'input.ack'
      && message.payload?.inputType === 'jump'
      && message.payload?.jumpSeq === jumpSeq
      && message.payload?.accepted === true
    )) ?? null;
    const movementAck = messages.find((message) => (
      message.type === 'input.ack'
      && Number.isSafeInteger(message.payload?.inputSeq)
      && message.payload?.inputType !== 'jump'
    )) ?? null;
    const snapshotsAfterJump = messages.filter((message) => (
      message.type === 'world.snapshot'
      && message.at > jumpStartedAt
    ));
    const serverLanding = snapshotsAfterJump.find((message) => (
      message.self
      && message.self.grounded === true
      && message.self.jumpSeq >= jumpSeq
    )) ?? null;
    const serverLandingTerrainZ = serverLanding
      ? sampler.elevation(serverLanding.self.x, serverLanding.self.y)
      : null;
    const serverLandingGroundError = serverLanding
      && serverLandingTerrainZ !== null
      ? Math.abs(serverLanding.self.z - serverLandingTerrainZ)
      : null;
    const initialGroundError = initial
      ? Math.max(
        Math.abs(initial.z - expectedGround),
        Math.abs((initial.jumpPrediction?.z ?? initial.z) - expectedGround),
      )
      : Number.POSITIVE_INFINITY;
    const initialPredictedZ = initial?.jumpPrediction?.z
      ?? initial?.z
      ?? null;
    const finalTerrainZ = finalMovement
      ? sampler.elevation(
        finalMovement.predictedX,
        finalMovement.predictedY,
      )
      : null;
    const finalGroundError = finalMovement && finalTerrainZ !== null
      ? Math.abs(finalMovement.jumpPrediction.z - finalTerrainZ)
      : null;
    const compactDiagnostics = snapshotDiagnostics(diagnostics);
    const checks = {
      initialPositionMatchesFixture: Boolean(
        initial
        && near(initial.predictedX, identity.target.x, 0.01)
        && near(initial.predictedY, identity.target.y, 0.01),
      ),
      initialGroundMatchesAuthoritativeTerrain:
        Number.isFinite(initialGroundError) && initialGroundError <= 0.1,
      collisionSnapshotUsable:
        initial?.terrainCollisionUsable === true,
      rendererTerrainDrawObserved:
        terrainDrawObserved(initialSnapshot.terrainDraw),
      walkingMovedMinimum: walkedDistance >= 2,
      walkingGroundedAll: walkingFrames.length >= 2
        && walkingFrames.every(
          (frame) => frame.grounded === true
            && frame.jumpPrediction?.grounded === true,
        ),
      walkingGroundTracked:
        maxWalkingGroundError !== null && maxWalkingGroundError <= 0.25,
      jumpAckAccepted: jumpAck !== null,
      movementAckObserved: movementAck !== null,
      airborneObserved: airFrames.length >= 1,
      jumpRoseAboveStart: Boolean(
        peakFrame
        && peakFrame.jumpPrediction.z
          >= Number(preJumpSnapshot.movement?.jumpPrediction?.z) + 1,
      ),
      landedObserved: landingFrame !== null,
      landingSnapshotsObserved: snapshotsAfterJump.length >= 1,
      serverLandingGroundMatchesTerrain:
        serverLandingGroundError !== null
        && serverLandingGroundError <= 0.25,
      landingGroundMatchesTerrain:
        landingGroundError !== null && landingGroundError <= 0.25
        && finalGroundError !== null && finalGroundError <= 0.25,
      diagnosticsClean: diagnosticsAreClean(compactDiagnostics),
    };
    checks.allPassed = Object.values(checks).every(Boolean);
    return {
      id: SLOPE_SCENARIO_ID,
      worldId: '299',
      fixture: {
        mode: 'isolated-memory-db-position-fixture',
        target: { ...identity.target },
        snapshotQuantizationTolerance: 0.01,
        expectedGroundZ: expectedGround,
        historicalReferenceZ: RF_W034_HISTORICAL_SLOPE_WITNESS_Z,
        currentInitialZ: initialPredictedZ,
        currentAuthoritativeZ: initial?.z ?? null,
        currentMinusHistoricalZ: initialPredictedZ !== null
          ? initialPredictedZ - RF_W034_HISTORICAL_SLOPE_WITNESS_Z
          : null,
      },
      cameraYaw,
      move: {
        keys: movePlan.keys,
        vector: movePlan.vector,
        walkStartedAt,
        walkReleasedAt,
        walkEndReason,
      },
      initial: {
        movement: compactMovement(initial),
        terrainDraw: stableValue(initialSnapshot.terrainDraw),
        expectedGroundZ: expectedGround,
        groundError: initialGroundError,
      },
      walking: {
        frameCount: walkingFrames.length,
        movedX: walkingStart && walkingEnd
          ? walkingEnd.predictedX - walkingStart.predictedX
          : null,
        movedY: walkingStart && walkingEnd
          ? walkingEnd.predictedY - walkingStart.predictedY
          : null,
        distance: walkedDistance,
        maxGroundError: maxWalkingGroundError,
        first: walkingStart ? compactFrame(walkingStart) : null,
        last: walkingEnd ? compactFrame(walkingEnd) : null,
        frames: walkingFrames.map(compactFrame),
      },
      jump: {
        startedAt: jumpStartedAt,
        seq: jumpSeq,
        startGroundZ:
          preJumpSnapshot.movement?.jumpPrediction?.z
          ?? preJumpSnapshot.movement?.z
          ?? null,
        airborneFrameCount: airFrames.length,
        peakZ: peakFrame?.jumpPrediction.z ?? null,
        peakVz: peakFrame?.jumpPrediction.vz ?? null,
        firstAir: firstAir ? compactFrame(firstAir) : null,
        lastAir: lastAir ? compactFrame(lastAir) : null,
        landing: landingFrame ? compactFrame(landingFrame) : null,
        landingTerrainZ,
        landingGroundError,
        finalTerrainZ,
        finalGroundError,
        ack: jumpAck ? stableValue(jumpAck) : null,
        serverLanding: serverLanding ? stableValue(serverLanding) : null,
        serverLandingTerrainZ,
        serverLandingGroundError,
        snapshotCount: snapshotsAfterJump.length,
        frames: frames
          .filter((frame) => frame.sampleAt > jumpStartedAt)
          .map(compactFrame),
      },
      final: {
        movement: compactMovement(finalMovement),
        terrainDraw: stableValue(finalSnapshot.terrainDraw),
      },
      diagnostics: compactDiagnostics,
      summary: {
        description: '坡面贴地跟随 + Space 腾空 + 严格落地',
        metricSummary:
          `walk=${round(walkedDistance, 3)}u, maxGroundError=`
          + `${round(maxWalkingGroundError, 6)}, airFrames=${airFrames.length}, `
          + `landingError=${round(landingGroundError, 6)}`,
      },
      checks,
    };
  } finally {
    await context.close();
  }
}

async function runBoundaryScenario(browser, runtime, identity) {
  const { context, page, diagnostics } = await openCharacterPage(
    browser,
    runtime,
    identity,
  );
  try {
    const world = WORLDS.get('299');
    const terrain = world.terrain;
    const sampler = getTerrainHeightSampler(terrain);
    const snapshot = terrainCollisionSnapshot(terrain);
    const clientWorld = { ...world, terrainCollision: snapshot };
    const initialSnapshot = await readPageSnapshot(page);
    const initial = initialSnapshot.movement;
    const initialPredictedX = initial?.predictedX ?? identity.target.x;
    const initialPredictedY = initial?.predictedY ?? identity.target.y;
    const cameraYaw = Number(initialSnapshot.camera?.yaw) || 0;
    const keyPlan = chooseBoundaryMovePlan(cameraYaw);
    const expectedGround = sampler.elevation(
      identity.target.x,
      identity.target.y,
    );
    await page.evaluate(() => window.__w034Probe.resetFrames());
    const moveStartedAt = await page.evaluate(() => performance.now());
    for (const key of keyPlan.keys) await page.keyboard.down(key);
    let stopReason = 'timeout';
    const deadline = Date.now() + 2_800;
    while (Date.now() < deadline) {
      await delay(100);
      const current = await readPageSnapshot(page);
      if (
        current.movement
        && current.movement.predictedY - initialPredictedY >= 2.5
      ) {
        stopReason = 'slug-reached';
        break;
      }
    }
    const moveReleasedAt = await page.evaluate(() => performance.now());
    for (const key of [...keyPlan.keys].reverse()) {
      await page.keyboard.up(key);
    }
    await delay(450);
    const trace = await readProbe(page);
    const finalSnapshot = await readPageSnapshot(page);
    const finalMovement = finalSnapshot.movement;
    const movingFrames = trace.frames.filter(
      (frame) => frame.sampleAt >= moveStartedAt,
    );
    const authoritativeSnapshots = trace.messages.filter(
      (message) => message.type === 'world.snapshot'
        && message.at >= moveStartedAt
        && Boolean(message.self),
    );
    const movementAck = trace.messages.find((message) => (
      message.type === 'input.ack'
      && Number.isSafeInteger(message.payload?.inputSeq)
      && message.payload?.inputType !== 'jump'
    )) ?? null;
    const authoritativeDeltaX = finalMovement && initial
      ? finalMovement.authoritativeX - initial.authoritativeX
      : null;
    const authoritativeDeltaY = finalMovement && initial
      ? finalMovement.authoritativeY - initial.authoritativeY
      : null;
    const predictedDeltaX = finalMovement
      ? finalMovement.predictedX - initialPredictedX
      : null;
    const predictedDeltaY = finalMovement
      ? finalMovement.predictedY - initialPredictedY
      : null;
    const positionsAllowed = movingFrames.every((frame) => (
      canOccupyPrediction(
        clientWorld,
        frame.predictedX,
        frame.predictedY,
        PREDICTION_CHARACTER_RADIUS,
      )
      && canOccupy(
        world,
        frame.predictedX,
        frame.predictedY,
        PREDICTION_CHARACTER_RADIUS,
      )
    )) && authoritativeSnapshots.every((message) => (
      canOccupy(
        world,
        message.self.x,
        message.self.y,
        PREDICTION_CHARACTER_RADIUS,
      )
    ));
    const movingGroundErrors = movingFrames.map((frame) => {
      const ground = sampler.elevation(frame.predictedX, frame.predictedY);
      const predictedZ = frame.jumpPrediction?.z ?? frame.z;
      return ground === null
        ? Number.POSITIVE_INFINITY
        : Math.abs(predictedZ - ground);
    });
    const maxGroundError = movingGroundErrors.length > 0
      ? Math.max(...movingGroundErrors)
      : null;
    const initialGroundError = initial
      ? Math.max(
        Math.abs(initial.z - expectedGround),
        Math.abs((initial.jumpPrediction?.z ?? initial.z) - expectedGround),
      )
      : Number.POSITIVE_INFINITY;
    const compactDiagnostics = snapshotDiagnostics(diagnostics);
    const blockedNeighborForbidden = isTerrainForbidden(
      terrain,
      BOUNDARY_BLOCKED_NEIGHBOR.x,
      BOUNDARY_BLOCKED_NEIGHBOR.y,
    );
    const allowedDownPoint = tileCenter(
      terrain,
      BOUNDARY_ALLOWED_DOWN_TILE.x,
      BOUNDARY_ALLOWED_DOWN_TILE.y,
    );
    const allowedDownNeighbor = isTerrainForbidden(
      terrain,
      allowedDownPoint.x,
      allowedDownPoint.y,
    ) === false;
    const checks = {
      initialPositionMatchesFixture: Boolean(
        initial
        && near(initial.predictedX, identity.target.x, 0.01)
        && near(initial.predictedY, identity.target.y, 0.01),
      ),
      initialGroundMatchesAuthoritativeTerrain:
        Number.isFinite(initialGroundError) && initialGroundError <= 0.1,
      expectedRightForbiddenLeftAllowed: Boolean(
        blockedNeighborForbidden && allowedDownNeighbor,
      ),
      collisionSnapshotUsable:
        initial?.terrainCollisionUsable === true,
      rendererTerrainDrawObserved:
        terrainDrawObserved(initialSnapshot.terrainDraw),
      selectedDirectionHasPositiveXAndY:
        keyPlan.vector.x > 0.05 && keyPlan.vector.y > 0.05,
      xAxisBlockedAuthoritative:
        authoritativeDeltaX !== null && Math.abs(authoritativeDeltaX) <= 0.05,
      xAxisBlockedPredicted:
        predictedDeltaX !== null && Math.abs(predictedDeltaX) <= 0.05,
      yAxisMovedAuthoritative:
        authoritativeDeltaY !== null && authoritativeDeltaY >= 1,
      yAxisMovedPredicted:
        predictedDeltaY !== null && predictedDeltaY >= 1,
      positionsStayOccupiable: positionsAllowed,
      inputAckObserved: movementAck !== null,
      authoritativeSnapshotsObserved: authoritativeSnapshots.length >= 1,
      groundedWhileSliding:
        movingFrames.length >= 2
        && movingFrames.every((frame) => frame.jumpPrediction?.grounded === true)
        && maxGroundError !== null
        && maxGroundError <= 0.25,
      diagnosticsClean: diagnosticsAreClean(compactDiagnostics),
    };
    checks.allPassed = Object.values(checks).every(Boolean);
    return {
      id: BOUNDARY_SCENARIO_ID,
      worldId: '299',
      fixture: {
        mode: 'isolated-memory-db-position-fixture',
        target: { ...identity.target },
        snapshotQuantizationTolerance: 0.01,
        expectedGroundZ: expectedGround,
        tile: BOUNDARY_TILE,
        forbiddenRightTile: BOUNDARY_BLOCKED_TILE,
        allowedDownTile: BOUNDARY_ALLOWED_DOWN_TILE,
        forbiddenRightTileForbidden: blockedNeighborForbidden,
        allowedDownTileForbidden: !allowedDownNeighbor,
      },
      cameraYaw,
      move: {
        keys: keyPlan.keys,
        vector: keyPlan.vector,
        startedAt: moveStartedAt,
        releasedAt: moveReleasedAt,
        stopReason,
      },
      initial: {
        movement: compactMovement(initial),
        terrainDraw: stableValue(initialSnapshot.terrainDraw),
        expectedGroundZ: expectedGround,
        groundError: initialGroundError,
      },
      trace: {
        frameCount: movingFrames.length,
        authoritativeSnapshotCount: authoritativeSnapshots.length,
        authoritativeDeltaX,
        authoritativeDeltaY,
        predictedDeltaX,
        predictedDeltaY,
        maxPredictedXDrift: movingFrames.length > 0
          ? Math.max(
            ...movingFrames.map((frame) => (
              Math.abs(frame.predictedX - initialPredictedX)
            )),
          )
          : null,
        minPredictedY: movingFrames.length > 0
          ? Math.min(...movingFrames.map((frame) => frame.predictedY))
          : null,
        maxPredictedY: movingFrames.length > 0
          ? Math.max(...movingFrames.map((frame) => frame.predictedY))
          : null,
        maxGroundError,
        positionsAllowed,
        ack: movementAck ? stableValue(movementAck) : null,
        frames: movingFrames.map(compactFrame),
      },
      final: {
        movement: compactMovement(finalMovement),
        terrainDraw: stableValue(finalSnapshot.terrainDraw),
      },
      diagnostics: compactDiagnostics,
      summary: {
        description: '禁止格边界 X 阻挡、Y 轴滑移（服务端与客户端）',
        metricSummary:
          `authΔ=(${round(authoritativeDeltaX, 3)},`
          + `${round(authoritativeDeltaY, 3)}), `
          + `predΔ=(${round(predictedDeltaX, 3)},`
          + `${round(predictedDeltaY, 3)}), `
          + `groundError=${round(maxGroundError, 6)}`,
      },
      checks,
    };
  } finally {
    await context.close();
  }
}

function aggregateDiagnostics(records) {
  const result = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
  };
  for (const record of records) {
    result.consoleErrors.push(...record.diagnostics.consoleErrors);
    result.pageErrors.push(...record.diagnostics.pageErrors);
    result.requestFailures.push(...record.diagnostics.requestFailures);
    result.failedResponses.push(...record.diagnostics.failedResponses);
  }
  return result;
}

export async function runBrowserProbe() {
  const runtime = await createRuntime();
  let browser = null;
  const records = [];
  try {
    const slopeIdentity = await createIdentity(runtime.app, runtime.baseUrl, {
      runId: runtime.runId,
      suffix: 'a',
      name: '坡探一号',
      target: SLOPE_START,
    });
    const boundaryIdentity = await createIdentity(
      runtime.app,
      runtime.baseUrl,
      {
        runId: runtime.runId,
        suffix: 'b',
        name: '界探二号',
        target: BOUNDARY_START,
      },
    );
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });
    process.stdout.write(
      `[rf-w034] running slope scenario at (${SLOPE_START.x},${SLOPE_START.y})\n`,
    );
    records.push(await runSlopeScenario(browser, runtime, slopeIdentity));
    process.stdout.write(
      `[rf-w034] running boundary scenario at `
      + `(${BOUNDARY_START.x},${BOUNDARY_START.y})\n`,
    );
    records.push(await runBoundaryScenario(browser, runtime, boundaryIdentity));
  } finally {
    await browser?.close().catch(() => {});
    await runtime.app.close().catch(() => {});
  }
  const diagnostics = aggregateDiagnostics(records);
  const serverErrors = [...runtime.serverErrors];
  const slope = records.find((entry) => entry.id === SLOPE_SCENARIO_ID);
  const boundary = records.find((entry) => entry.id === BOUNDARY_SCENARIO_ID);
  const checks = {
    bothScenariosPresent:
      records.length === 2 && Boolean(slope) && Boolean(boundary),
    slopeScenarioPassed: slope?.checks?.allPassed === true,
    boundaryScenarioPassed: boundary?.checks?.allPassed === true,
    diagnosticsClean: diagnosticsAreClean(diagnostics),
    serverErrorsZero: serverErrors.length === 0,
  };
  checks.allChecksPassed = Object.values(checks).every(Boolean);
  return {
    schema: RF_W034_BROWSER_SCHEMA,
    generatedAt: RF_W034_GENERATED_AT,
    workItem: RF_W034_WORK_ITEM,
    issue: RF_W034_ISSUE,
    status: RF_W034_STATUS,
    preMappedRelease: { ...RF_W034_PRE_MAPPING },
    worldId: '299',
    zoneName: '辽野之国',
    viewport: { ...RF_W034_VIEWPORT },
    fixtures: {
      slopeStart: { ...SLOPE_START },
      boundaryStart: { ...BOUNDARY_START },
    },
    historicalReference: {
      path: 'gayax-web/output/playwright/gravity-fall-probe-report.json',
      witness: { ...SLOPE_WITNESS },
      historicalInitialGroundZ: RF_W034_HISTORICAL_SLOPE_WITNESS_Z,
      note: '历史 ignored 报告仅作对照；当前浏览器值由本轮 fresh Chromium probe 重新采集。',
    },
    scenarios: records,
    diagnostics,
    serverErrors,
    summary: {
      scenarios: records.length,
      slopeWalkingFrameCount: slope?.walking?.frameCount ?? null,
      slopeMaxGroundError: slope?.walking?.maxGroundError ?? null,
      slopeAirborneFrameCount: slope?.jump?.airborneFrameCount ?? null,
      slopePeakZ: slope?.jump?.peakZ ?? null,
      slopeLandingGroundError: slope?.jump?.landingGroundError ?? null,
      slopeServerLandingGroundError:
        slope?.jump?.serverLandingGroundError ?? null,
      slopeCurrentInitialZ: slope?.fixture?.currentInitialZ ?? null,
      slopeHistoricalReferenceZ: RF_W034_HISTORICAL_SLOPE_WITNESS_Z,
      slopeCurrentMinusHistoricalZ:
        slope?.fixture?.currentMinusHistoricalZ ?? null,
      boundaryAuthoritativeDeltaX:
        boundary?.trace?.authoritativeDeltaX ?? null,
      boundaryAuthoritativeDeltaY:
        boundary?.trace?.authoritativeDeltaY ?? null,
      boundaryPredictedDeltaX: boundary?.trace?.predictedDeltaX ?? null,
      boundaryPredictedDeltaY: boundary?.trace?.predictedDeltaY ?? null,
      diagnostics: {
        consoleErrors: diagnostics.consoleErrors.length,
        pageErrors: diagnostics.pageErrors.length,
        requestFailures: diagnostics.requestFailures.length,
        failedResponses: diagnostics.failedResponses.length,
      },
      serverErrors: serverErrors.length,
    },
    checks,
    completed: true,
  };
}

function validateTerrainMatrix(matrix) {
  assert.equal(matrix.schema, RF_W034_MATRIX_SCHEMA);
  assert.equal(matrix.generatedAt, RF_W034_GENERATED_AT);
  assert.equal(matrix.workItem, RF_W034_WORK_ITEM);
  assert.equal(matrix.issue, RF_W034_ISSUE);
  assert.equal(matrix.zones.length, 17);
  assert.equal(matrix.summary.zones, 17);
  assert.equal(matrix.summary.presentTerrainZones, 13);
  assert.equal(matrix.summary.missingTerrainZones, 4);
  assert.equal(matrix.summary.outdoorZones, 6);
  assert.equal(matrix.summary.interiorZones, 11);
  assert.equal(matrix.checks.allPassed, true);
}

function validateMovementEvidence(evidence) {
  assert.equal(evidence.schema, RF_W034_MOVEMENT_SCHEMA);
  assert.equal(evidence.generatedAt, RF_W034_GENERATED_AT);
  assert.equal(evidence.workItem, RF_W034_WORK_ITEM);
  assert.equal(evidence.issue, RF_W034_ISSUE);
  assert.equal(evidence.checks.allPassed, true);
  assert.equal(evidence.authorities.applied.axisSeparatedXThenY, true);
  assert.equal(
    evidence.authorities.applied.strictGroundGreaterThanPredictedZ,
    true,
  );
  assert.equal(evidence.authorities.notApplied.slopeSpeedOrSupport, true);
}

function validateBrowserProbe(probe) {
  assert.equal(probe.schema, RF_W034_BROWSER_SCHEMA);
  assert.equal(probe.generatedAt, RF_W034_GENERATED_AT);
  assert.equal(probe.workItem, RF_W034_WORK_ITEM);
  assert.equal(probe.issue, RF_W034_ISSUE);
  assert.equal(probe.completed, true);
  assert.deepEqual(
    probe.scenarios.map((scenario) => scenario.id).sort(),
    [BOUNDARY_SCENARIO_ID, SLOPE_SCENARIO_ID].sort(),
  );
  for (const scenario of probe.scenarios) {
    assert.equal(
      scenario.checks.allPassed,
      true,
      `${scenario.id} checks failed: ${JSON.stringify(scenario.checks)}`,
    );
  }
  assert.deepEqual(probe.diagnostics.consoleErrors, []);
  assert.deepEqual(probe.diagnostics.pageErrors, []);
  assert.deepEqual(probe.diagnostics.requestFailures, []);
  assert.deepEqual(probe.diagnostics.failedResponses, []);
  assert.deepEqual(probe.serverErrors, []);
  assert.equal(probe.checks.allChecksPassed, true);
}

function buildRfW034Markdown(report, terrainMatrix, movementEvidence, browserProbe) {
  const lines = [];
  lines.push('# RF-W034 17 Active Zone 地形高度与移动碰撞权威首切片');
  lines.push('');
  lines.push(`- Schema：\`${report.schema}\``);
  lines.push(`- Work Item：\`${report.workItem}\` / Issue \`${report.issue}\``);
  lines.push(`- Status：\`${report.status}\``);
  lines.push(`- Generated At：\`${report.generatedAt}\``);
  lines.push('');
  lines.push('## 结论摘要');
  lines.push('');
  lines.push(
    `Active Zone 共 **${report.summary.zones}** 个：`
    + `**${report.summary.presentTerrainZones}** 个具备真实 height/tinfo，`
    + `**${report.summary.missingTerrainZones}** 个显式缺失且未造数；`
    + `室外 **${report.summary.outdoorZones}**、室内 **${report.summary.interiorZones}**。`,
  );
  lines.push('');
  lines.push(
    `13 区 RLE 快照共 **${report.matrixSummary.totalRleRuns}** 段、`
    + `**${report.matrixSummary.totalForbiddenTiles}** 个禁止格；`
    + `**${report.matrixSummary.totalHeightSamples}** 个双线性顶点。`,
  );
  lines.push('');
  lines.push(
    `浏览器场景 **${report.summary.browserScenarios}** 个；`
    + `所有静态/运行门禁 \`allChecksPassed=${report.summary.allChecksPassed}\`，`
    + `诊断清洁 \`diagnosticsClean=${report.summary.diagnosticsClean}\`。`,
  );
  lines.push('');
  lines.push('## 17 区地形矩阵');
  lines.push('');
  lines.push('| Zone | 类别 | 地形 | 尺寸 / 网格 | 禁止格 / RLE | RLE SHA-256 |');
  lines.push('| ---: | --- | --- | --- | --- | --- |');
  for (const zone of terrainMatrix.zones) {
    if (!zone.terrainPresent) {
      lines.push(
        `| \`${zone.zoneId}\` ${zone.name} | ${zone.category} | explicit-missing | `
        + `${zone.world.width}×${zone.world.height} / n/a | n/a | n/a |`,
      );
      continue;
    }
    const terrain = zone.terrain;
    lines.push(
      `| \`${zone.zoneId}\` ${zone.name} | ${zone.category} | `
      + `${terrain.width}×${terrain.height} | `
      + `${terrain.mapWidth}×${terrain.mapHeight} / `
      + `${terrain.vertexSpacingX} | `
      + `${terrain.collisionSnapshot.forbiddenCount} / `
      + `${terrain.collisionSnapshot.runCount} | `
      + `\`${terrain.collisionSnapshot.rleSnapshotSha256}\` |`,
    );
  }
  lines.push('');
  lines.push('## 浏览器与移动证据');
  lines.push('');
  lines.push('| 场景 | 结果 | 摘要 |');
  lines.push('| --- | --- | --- |');
  for (const scenario of browserProbe.scenarios) {
    lines.push(
      `| \`${scenario.id}\` | `
      + `${scenario.checks.allPassed ? 'PASS' : 'FAIL'} | `
      + `${scenario.summary?.metricSummary ?? 'n/a'} |`,
    );
  }
  lines.push('');
  lines.push(
    `历史 ignored 坡面值 \`${browserProbe.summary.slopeHistoricalReferenceZ}\`，`
    + `本轮 fresh Chromium 初始值 `
    + `\`${browserProbe.summary.slopeCurrentInitialZ}\`，`
    + `差值 \`${browserProbe.summary.slopeCurrentMinusHistoricalZ}\`。`,
  );
  lines.push('');
  lines.push('## 权威边界');
  lines.push('');
  lines.push('- 已应用：世界边界、障碍、`server-tinfo-0x80` RLE、服务端/客户端 X→Y 分轴、严格 `ground > predictedZ` 落地、双线性高度。');
  lines.push('- 仅诊断：`FUN_00581850` 两探针坡度公式；heading 业务语义维持 B，不驱动速度或支撑。');
  lines.push('- 未应用：`f/w`、支撑返回码 `0..5`、三角网/三探针/侧滑、静态 NIF `0x85`、桥/台阶/墙角动态黄金轨迹。');
  lines.push('');
  lines.push('## 残余台账');
  lines.push('');
  lines.push('| ID | 领域 | 状态 | 说明 |');
  lines.push('| --- | --- | --- | --- |');
  for (const entry of report.residualLedger) {
    lines.push(
      `| \`${entry.id}\` | ${entry.area} | ${entry.status} | ${entry.requirement} |`,
    );
  }
  lines.push('');
  lines.push('## 复跑');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/qa-rf-w034-terrain-movement.mjs');
  lines.push('node --test --test-reporter=spec test/rf-w034-terrain-movement-authority.test.js test/rf-w034-terrain-movement-qa.test.js');
  lines.push('node scripts/qa-rf-w034-terrain-movement.mjs --write');
  lines.push('node scripts/qa-rf-w034-terrain-movement.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}`;
}

export function buildRfW034Artifacts({
  terrainMatrix,
  movementEvidence,
  browserProbe,
}) {
  const normalizedMatrix = stableValue(terrainMatrix);
  const normalizedMovement = stableValue(movementEvidence);
  const normalizedBrowser = stableValue(browserProbe);
  validateTerrainMatrix(normalizedMatrix);
  validateMovementEvidence(normalizedMovement);
  validateBrowserProbe(normalizedBrowser);
  const matrixJson = prettyJson(normalizedMatrix);
  const movementJson = prettyJson(normalizedMovement);
  const browserJson = prettyJson(normalizedBrowser);
  const diagnosticsClean =
    normalizedBrowser.checks.diagnosticsClean === true
    && normalizedBrowser.serverErrors.length === 0;
  const allChecksPassed = normalizedMatrix.checks.allPassed === true
    && normalizedMovement.checks.allPassed === true
    && normalizedBrowser.checks.allChecksPassed === true;
  const report = {
    schema: RF_W034_SCHEMA,
    generatedAt: RF_W034_GENERATED_AT,
    workItem: RF_W034_WORK_ITEM,
    issue: RF_W034_ISSUE,
    status: RF_W034_STATUS,
    preMappedRelease: { ...RF_W034_PRE_MAPPING },
    summary: {
      zones: normalizedMatrix.summary.zones,
      presentTerrainZones: normalizedMatrix.summary.presentTerrainZones,
      missingTerrainZones: normalizedMatrix.summary.missingTerrainZones,
      outdoorZones: normalizedMatrix.summary.outdoorZones,
      interiorZones: normalizedMatrix.summary.interiorZones,
      browserScenarios: normalizedBrowser.summary.scenarios,
      allChecksPassed,
      diagnosticsClean,
      slopeDiagnosticAppliedToMovement: false,
    },
    matrixSummary: normalizedMatrix.summary,
    movementChecks: normalizedMovement.checks,
    browserSummary: normalizedBrowser.summary,
    browserChecks: normalizedBrowser.checks,
    residualLedger: RF_W034_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
    artifacts: {
      terrainMatrix: MATRIX_JSON,
      movementEvidence: MOVEMENT_JSON,
      browserProbe: BROWSER_JSON,
      report: REPORT_JSON,
      markdown: REPORT_MARKDOWN,
      manifest: MANIFEST_JSON,
    },
    repro: {
      write: 'node scripts/qa-rf-w034-terrain-movement.mjs --write',
      verify: 'node scripts/qa-rf-w034-terrain-movement.mjs --verify',
    },
  };
  const reportJson = prettyJson(report);
  const reportMarkdown = buildRfW034Markdown(
    report,
    normalizedMatrix,
    normalizedMovement,
    normalizedBrowser,
  );
  const contentByPath = new Map([
    [MATRIX_JSON, Buffer.from(matrixJson)],
    [MOVEMENT_JSON, Buffer.from(movementJson)],
    [BROWSER_JSON, Buffer.from(browserJson)],
    [REPORT_JSON, Buffer.from(reportJson)],
    [REPORT_MARKDOWN, Buffer.from(reportMarkdown)],
  ]);
  const files = [...contentByPath.keys()]
    .sort()
    .map((relativePath) => fileRecord(
      relativePath,
      contentByPath.get(relativePath),
    ));
  const manifest = {
    schema: RF_W034_MANIFEST_SCHEMA,
    generatedAt: RF_W034_GENERATED_AT,
    workItem: RF_W034_WORK_ITEM,
    issue: RF_W034_ISSUE,
    status: RF_W034_STATUS,
    preMappedRelease: { ...RF_W034_PRE_MAPPING },
    exactFileSet: [...ARTIFACT_NAMES],
    expectedArtifactCount: ARTIFACT_NAMES.length,
    files,
    summary: report.summary,
    artifactContract: {
      selfExcluded: MANIFEST_JSON,
      reportSelfHashIncluded: false,
      browserEvidenceKind: 'fresh-headless-chromium-zone299-runtime-probe',
      regularFilesOnly: true,
      expectedArtifactCount: ARTIFACT_NAMES.length,
    },
    repro: {
      write: 'node scripts/qa-rf-w034-terrain-movement.mjs --write',
      verify: 'node scripts/qa-rf-w034-terrain-movement.mjs --verify',
    },
  };
  const manifestJson = prettyJson(manifest);
  contentByPath.set(MANIFEST_JSON, Buffer.from(manifestJson));
  return {
    report,
    reportJson,
    reportMarkdown,
    terrainMatrix: normalizedMatrix,
    terrainMatrixJson: matrixJson,
    movementEvidence: normalizedMovement,
    movementEvidenceJson: movementJson,
    browserProbe: normalizedBrowser,
    browserProbeJson: browserJson,
    manifest,
    manifestJson,
    files,
    buffers: Object.fromEntries(contentByPath),
  };
}

function validateArtifactReport(report, manifest) {
  assert.equal(report.schema, RF_W034_SCHEMA);
  assert.equal(manifest.schema, RF_W034_MANIFEST_SCHEMA);
  assert.equal(report.generatedAt, RF_W034_GENERATED_AT);
  assert.equal(report.workItem, RF_W034_WORK_ITEM);
  assert.equal(report.issue, RF_W034_ISSUE);
  assert.equal(report.status, RF_W034_STATUS);
  assert.deepEqual(report.preMappedRelease, { ...RF_W034_PRE_MAPPING });
  assert.equal(report.summary.zones, 17);
  assert.equal(report.summary.presentTerrainZones, 13);
  assert.equal(report.summary.missingTerrainZones, 4);
  assert.equal(report.summary.outdoorZones, 6);
  assert.equal(report.summary.interiorZones, 11);
  assert.equal(report.summary.browserScenarios, 2);
  assert.equal(report.summary.slopeDiagnosticAppliedToMovement, false);
  assert.equal(report.summary.allChecksPassed, true);
  assert.equal(report.summary.diagnosticsClean, true);
  assert.equal(manifest.files.length, 5);
  assert.equal(manifest.expectedArtifactCount, 6);
  assert.deepEqual(manifest.exactFileSet, buildRfW034ArtifactNames());
  assert.deepEqual(
    report.residualLedger,
    RF_W034_RESIDUAL_LEDGER.map((entry) => ({ ...entry })),
  );
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function verifyRfW034ArtifactDirectory(directory) {
  const mismatches = [];
  if (!fs.existsSync(directory)) {
    return [{ code: 'output-directory-missing', path: directory }];
  }
  const expectedSet = buildRfW034ArtifactNames();
  const actualFiles = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      mismatches.push({
        code: 'non-regular-entry',
        path: entry.name,
      });
    }
    if (stat.isFile() && !stat.isSymbolicLink()) {
      actualFiles.push(entry.name);
    }
  }
  actualFiles.sort();
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedSet)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedSet,
      actual: actualFiles,
    });
  }
  const manifestPath = path.join(directory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return [
      ...mismatches,
      { code: 'manifest-missing', path: MANIFEST_JSON },
    ];
  }
  let manifestBuffer;
  let manifest;
  try {
    manifestBuffer = fs.readFileSync(manifestPath);
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    return [
      ...mismatches,
      {
        code: 'manifest-invalid-json',
        path: MANIFEST_JSON,
        message: error.message,
      },
    ];
  }
  if (manifest.schema !== RF_W034_MANIFEST_SCHEMA) {
    mismatches.push({ code: 'manifest-schema-mismatch' });
  }
  if (
    JSON.stringify(manifest.exactFileSet)
    !== JSON.stringify(expectedSet)
  ) {
    mismatches.push({ code: 'manifest-exact-set-mismatch' });
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== 5) {
    mismatches.push({ code: 'manifest-file-record-count-mismatch' });
  }
  const buffers = new Map();
  for (const record of manifest.files ?? []) {
    if (
      typeof record?.path !== 'string'
      || record.path === MANIFEST_JSON
      || path.basename(record.path) !== record.path
      || !expectedSet.includes(record.path)
    ) {
      mismatches.push({ code: 'manifest-invalid-file-record', record });
      continue;
    }
    const fullPath = path.join(directory, record.path);
    if (!fs.existsSync(fullPath)) {
      mismatches.push({ code: 'file-missing', path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(fullPath);
    buffers.set(record.path, buffer);
    if (buffer.length !== record.bytes) {
      mismatches.push({
        code: 'file-bytes-mismatch',
        path: record.path,
        expected: record.bytes,
        actual: buffer.length,
      });
    }
    const digest = sha256(buffer);
    if (digest !== record.sha256) {
      mismatches.push({
        code: 'file-sha256-mismatch',
        path: record.path,
        expected: record.sha256,
        actual: digest,
      });
    }
    const actualLines = lineCount(buffer.toString('utf8'));
    if (actualLines !== record.lines) {
      mismatches.push({
        code: 'file-lines-mismatch',
        path: record.path,
        expected: record.lines,
        actual: actualLines,
      });
    }
  }
  let reportBuffer;
  let reportMarkdownBuffer;
  let matrixBuffer;
  let movementBuffer;
  let browserBuffer;
  let report;
  let terrainMatrix;
  let movementEvidence;
  let browserProbe;
  try {
    reportBuffer = buffers.get(REPORT_JSON)
      ?? fs.readFileSync(path.join(directory, REPORT_JSON));
    reportMarkdownBuffer = buffers.get(REPORT_MARKDOWN)
      ?? fs.readFileSync(path.join(directory, REPORT_MARKDOWN));
    matrixBuffer = buffers.get(MATRIX_JSON)
      ?? fs.readFileSync(path.join(directory, MATRIX_JSON));
    movementBuffer = buffers.get(MOVEMENT_JSON)
      ?? fs.readFileSync(path.join(directory, MOVEMENT_JSON));
    browserBuffer = buffers.get(BROWSER_JSON)
      ?? fs.readFileSync(path.join(directory, BROWSER_JSON));
    report = JSON.parse(reportBuffer.toString('utf8'));
    terrainMatrix = JSON.parse(matrixBuffer.toString('utf8'));
    movementEvidence = JSON.parse(movementBuffer.toString('utf8'));
    browserProbe = JSON.parse(browserBuffer.toString('utf8'));
  } catch (error) {
    return [
      ...mismatches,
      {
        code: 'artifact-invalid-json',
        message: error.message,
      },
    ];
  }
  try {
    validateArtifactReport(report, manifest);
  } catch (error) {
    mismatches.push({
      code: 'manifest-report-contract-mismatch',
      message: error.message,
    });
  }
  try {
    validateTerrainMatrix(terrainMatrix);
  } catch (error) {
    mismatches.push({
      code: 'terrain-matrix-contract-mismatch',
      message: error.message,
    });
  }
  try {
    validateMovementEvidence(movementEvidence);
  } catch (error) {
    mismatches.push({
      code: 'movement-evidence-contract-mismatch',
      message: error.message,
    });
  }
  try {
    validateBrowserProbe(browserProbe);
  } catch (error) {
    mismatches.push({
      code: 'browser-probe-contract-mismatch',
      message: error.message,
    });
  }
  try {
    const recomputedMatrix = prettyJson(buildRfW034TerrainMatrix());
    if (recomputedMatrix !== matrixBuffer.toString('utf8')) {
      mismatches.push({ code: 'terrain-matrix-recompute-mismatch' });
    }
  } catch (error) {
    mismatches.push({
      code: 'terrain-matrix-recompute-failed',
      message: error.message,
    });
  }
  try {
    const recomputedMovement = prettyJson(buildRfW034MovementEvidence());
    if (recomputedMovement !== movementBuffer.toString('utf8')) {
      mismatches.push({ code: 'movement-evidence-recompute-mismatch' });
    }
  } catch (error) {
    mismatches.push({
      code: 'movement-evidence-recompute-failed',
      message: error.message,
    });
  }
  if (mismatches.length === 0) {
    try {
      const rebuilt = buildRfW034Artifacts({
        terrainMatrix,
        movementEvidence,
        browserProbe,
      });
      if (rebuilt.reportJson !== reportBuffer.toString('utf8')) {
        mismatches.push({ code: 'report-json-recompute-mismatch' });
      }
      if (rebuilt.reportMarkdown !== reportMarkdownBuffer.toString('utf8')) {
        mismatches.push({ code: 'report-markdown-recompute-mismatch' });
      }
      if (rebuilt.manifestJson !== manifestBuffer.toString('utf8')) {
        mismatches.push({ code: 'manifest-json-recompute-mismatch' });
      }
    } catch (error) {
      mismatches.push({
        code: 'artifact-recompute-failed',
        message: error.message,
      });
    }
  }
  return mismatches;
}

function assertOutputDirectoryWritable() {
  if (!fs.existsSync(outputDirectory)) return;
  const expected = new Set(ARTIFACT_NAMES);
  for (const entry of fs.readdirSync(outputDirectory, { withFileTypes: true })) {
    if (!expected.has(entry.name)) {
      throw new Error(`输出目录存在 exact-set 之外条目：${entry.name}`);
    }
    const stat = fs.lstatSync(path.join(outputDirectory, entry.name));
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`输出目录含非普通条目：${entry.name}`);
    }
  }
}

async function writeArtifacts() {
  assertOutputDirectoryWritable();
  const terrainMatrix = buildRfW034TerrainMatrix();
  const movementEvidence = buildRfW034MovementEvidence();
  const browserProbe = await runBrowserProbe();
  const artifacts = buildRfW034Artifacts({
    terrainMatrix,
    movementEvidence,
    browserProbe,
  });
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const relativePath of ARTIFACT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, relativePath),
      artifacts.buffers[relativePath],
    );
  }
  const mismatches = verifyRfW034ArtifactDirectory(outputDirectory);
  if (mismatches.length > 0) {
    throw new Error(`写入后回读失败：${JSON.stringify(mismatches)}`);
  }
  process.stdout.write(
    [
      '[rf-w034] written',
      `zones=${artifacts.report.summary.zones}`,
      `present=${artifacts.report.summary.presentTerrainZones}`,
      `missing=${artifacts.report.summary.missingTerrainZones}`,
      `allChecksPassed=${artifacts.report.summary.allChecksPassed}`,
      `diagnosticsClean=${artifacts.report.summary.diagnosticsClean}`,
      `exactFiles=${artifacts.buffers ? Object.keys(artifacts.buffers).length : 0}`,
      `report.sha256=${sha256(artifacts.buffers[REPORT_JSON])}`,
      `manifest.sha256=${sha256(artifacts.buffers[MANIFEST_JSON])}`,
      '',
    ].join('\n'),
  );
  if (!artifacts.report.summary.allChecksPassed) {
    throw new Error('RF-W034 运行门禁存在失败项；证据已写入供审查');
  }
}

export function parseRfW034Args(argv) {
  if (argv.length === 0) return { mode: 'verify' };
  if (argv.length !== 1) {
    throw new Error('一次只能指定一个参数');
  }
  const [argument] = argv;
  if (argument === '--write') return { mode: 'write' };
  if (argument === '--verify') return { mode: 'verify' };
  if (argument === '--help' || argument === '-h') return { mode: 'help' };
  throw new Error(`未知参数：${argument}`);
}

function helpText() {
  return [
    '用法：node scripts/qa-rf-w034-terrain-movement.mjs [--write|--verify|--help]',
    '',
    '  --write   生成 17 Zone 地形矩阵、13 区 RLE/移动证据并运行 fresh Chromium probe',
    '  --verify  只读回读 6 文件 exact-set、哈希、矩阵/移动重算、报告与 manifest',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。',
    '',
  ].join('\n');
}

function printVerifySummary(report, mismatches) {
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, MANIFEST_JSON),
  );
  process.stdout.write(
    [
      '[qa-rf-w034-terrain-movement] readback-match',
      `zones=${report.summary.zones}`,
      `present=${report.summary.presentTerrainZones}`,
      `missing=${report.summary.missingTerrainZones}`,
      `browserScenarios=${report.summary.browserScenarios}`,
      `allChecksPassed=${report.summary.allChecksPassed}`,
      `diagnosticsClean=${report.summary.diagnosticsClean}`,
      `mismatches=${mismatches.length}`,
      `manifest.sha256=${sha256(manifestBuffer)}`,
      '',
    ].join('\n'),
  );
}

async function main() {
  let options;
  try {
    options = parseRfW034Args(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.mode === 'help') {
    process.stdout.write(helpText());
    return;
  }
  if (options.mode === 'write') {
    await writeArtifacts();
    return;
  }
  const mismatches = verifyRfW034ArtifactDirectory(outputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`只读回读失败：${JSON.stringify(mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  const report = readJsonFile(path.join(outputDirectory, REPORT_JSON));
  printVerifySummary(report, mismatches);
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W034 地形移动 QA 失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
