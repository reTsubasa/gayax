#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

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
import {
  BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
  BASE_ONLY_SUPPORT_STATE_SOURCE,
  JUMP_PHYSICS_DEFAULTS,
  resolveBaseOnlySupportState,
  stepJumpState,
} from '../src/jump-physics.js';
import { createApplication } from '../src/server.js';
import {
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
  resolveOriginalSupportState,
  resolveTerrainSupportState,
} from '../src/terrain-height.js';
import { getTerrain } from '../src/terrain.js';
import { WORLDS } from '../src/worlds.js';
import { decodePng } from '../src/magic-frame-analysis.js';

export const RF_W035_SCHEMA = 'gayax-rf-w035-support-sweep-report-v1';
export const RF_W035_MATRIX_SCHEMA =
  'gayax-rf-w035-support-matrix-v1';
export const RF_W035_SWEEP_SCHEMA =
  'gayax-rf-w035-sweep-evidence-v1';
export const RF_W035_BROWSER_SCHEMA =
  'gayax-rf-w035-browser-witness-v1';
export const RF_W035_MANIFEST_SCHEMA =
  'gayax-rf-w035-support-sweep-manifest-v1';
export const RF_W035_WORK_ITEM = 'RF-W035';
export const RF_W035_ISSUE = '#112';
export const RF_W035_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W035_STATUS =
  'support-state-and-three-probe-sweep-contracts-verified-residuals-open';
export const RF_W035_PRE_MAPPING = Object.freeze({
  version: 'v0.4.9',
  changeId: 'V049-01',
  note: '仅建议预映射；不修改 package.json、release-map.json、CHANGELOG.md 或共享索引',
});
export const RF_W035_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W035_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '199', '220', '221', '222',
  '299', '320', '321', '322', '399', '410', '499', '599', '520',
]);
export const RF_W035_PRESENT_ZONE_IDS = Object.freeze([
  '121', '122', '131', '199', '221', '222', '299',
  '321', '322', '399', '410', '499', '599',
]);
export const RF_W035_MISSING_ZONE_IDS = Object.freeze([
  '120', '220', '320', '520',
]);
export const RF_W035_OUTDOOR_ZONE_IDS = Object.freeze([
  '199', '299', '399', '410', '499', '599',
]);
export const RF_W035_INTERIOR_ZONE_IDS = Object.freeze([
  '120', '121', '122', '131', '220', '221',
  '222', '320', '321', '322', '520',
]);
export const RF_W035_WITNESSES = Object.freeze([
  Object.freeze({
    zoneId: '121',
    x: 2590,
    y: 3625,
    expectedGround: -45,
  }),
  Object.freeze({
    zoneId: '122',
    x: 3888.1,
    y: 4379.7,
    expectedGround: -422.15,
  }),
  Object.freeze({
    zoneId: '131',
    x: 3328,
    y: 1352,
    expectedGround: -146.9,
  }),
  Object.freeze({
    zoneId: '199',
    x: 7655,
    y: 15000,
    expectedGround: 47.4279999999997,
  }),
  Object.freeze({
    zoneId: '221',
    x: 1942.75,
    y: 4541.08,
    expectedGround: -103.883632,
  }),
  Object.freeze({
    zoneId: '222',
    x: 3888.1,
    y: 4379.7,
    expectedGround: -422.15,
  }),
  Object.freeze({
    zoneId: '299',
    x: 10000,
    y: 3500,
    expectedGround: -3.1,
  }),
  Object.freeze({
    zoneId: '321',
    x: 4611.5,
    y: 1814.301,
    expectedGround: 240.05,
  }),
  Object.freeze({
    zoneId: '322',
    x: 3888.1,
    y: 4379.7,
    expectedGround: -422.15,
  }),
  Object.freeze({
    zoneId: '399',
    x: 2500,
    y: 5000,
    expectedGround: 468.3,
  }),
  Object.freeze({
    zoneId: '410',
    x: 2500,
    y: 2500,
    expectedGround: 0,
  }),
  Object.freeze({
    zoneId: '499',
    x: 15028,
    y: 12585,
    expectedGround: 367.505984,
  }),
  Object.freeze({
    zoneId: '599',
    x: 7480,
    y: 5000,
    expectedGround: 259.12,
  }),
]);
export const RF_W035_SLOPE_WITNESS = Object.freeze({
  zoneId: '299',
  x: 18967,
  y: 8378,
  expectedGround: 392.87676800000156,
});
export const RF_W035_BROWSER_SCENARIO_ID =
  'zone299-slope-support-code2';
export const RF_W035_RESIDUAL_LEDGER = Object.freeze([
  Object.freeze({
    id: 'RF-W035-R01',
    area: 'auxiliary-surface-business-semantics',
    status: 'open',
    requirement:
      'f/w 第一/第二辅助面的业务命名、真实运行数据与支撑优先级未闭合；当前仅保留 first/second auxiliary surface，不命名为水或桥。',
  }),
  Object.freeze({
    id: 'RF-W035-R02',
    area: 'triangle-mesh-spatial-query',
    status: 'open',
    requirement:
      'FUN_004a4140/FUN_004a4cd0/FUN_004a5b00 三角网与空间索引查询尚未接入；当前只接受显式纯回调。',
  }),
  Object.freeze({
    id: 'RF-W035-R03',
    area: 'static-nif-proxy-insertion-and-propagate-runtime',
    status: 'open',
    requirement:
      '静态 NIF 0x85 代理插入点、nocollision/propagate 运行态顺序与候选实例尚未闭合。',
  }),
  Object.freeze({
    id: 'RF-W035-R04',
    area: 'authoritative-horizontal-sweep-integration',
    status: 'diagnostic-only',
    requirement:
      'FUN_004a36e0/FUN_004a40c0 三探针、停靠、侧滑与 guard 契约已纯函数化，但未接入 movement.js、predicted-movement.js 或客户端权威碰撞。',
  }),
  Object.freeze({
    id: 'RF-W035-R05',
    area: 'dynamic-bridge-step-wall-golden-trajectories',
    status: 'open',
    requirement:
      '桥面、台阶、墙角与原版客户端逐帧动态黄金轨迹仍缺失；合成公式夹具不能冒充运行态等价。',
  }),
  Object.freeze({
    id: 'RF-W035-R06',
    area: 'shared-client-server-support-parity',
    status: 'bounded',
    requirement:
      '服务端跳跃仅接入 base-only code 2 门槛且保持既有数值；客户端仍使用自身地形采样，不宣称完整复合支撑的端到端一致。',
  }),
  Object.freeze({
    id: 'RF-W035-R07',
    area: 'missing-terrain-sources',
    status: 'bounded',
    requirement:
      'Zone 120/220/320/520 无 terrain height/tinfo 源，保持显式 terrain-unavailable，不造数。',
  }),
  Object.freeze({
    id: 'RF-W035-R08',
    area: 'legacy-jump-server-fixture',
    status: 'known-existing',
    requirement:
      '既有 test/jump-server.test.js:373 夹具与严格 ground > predictedZ 不一致；本轮不放宽产品规则、不修改旧夹具。',
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w035-support-sweep',
);
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CLIENT_BINARY_RELATIVE =
  'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin';
const CLIENT_BINARY_SHA256 =
  '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a';
const EXPECTED_FUNCTION_FINGERPRINTS = Object.freeze([
  Object.freeze({
    name: 'FUN_004a41f0',
    address: '0x004a41f0',
    sha256:
      '11e3649c52c47f39e00e6c7c63e4a3d0f9d04af9f5485099a6278e77a884a119',
  }),
  Object.freeze({
    name: 'FUN_004a36e0',
    address: '0x004a36e0',
    sha256:
      '1592ac54619cc26735c6ed9562c6a5553dc2ed33b610e3662d84b6fe93c329c2',
  }),
  Object.freeze({
    name: 'FUN_004a40c0',
    address: '0x004a40c0',
    sha256:
      'e2d00386a1bf90d63ba0e2934479ac2419aacba7cc5970d026146f0c8361baba',
  }),
  Object.freeze({
    name: 'FUN_004a4140',
    address: '0x004a4140',
    sha256:
      '5e4b7c188c7090271d3abd5ebcbbe54c742766367a3d0d2bfb7fd4bed1027487',
  }),
  Object.freeze({
    name: 'FUN_004a4cd0',
    address: '0x004a4cd0',
    sha256:
      '6523ce3d967f6d15e713c55ce172da5edb41a2462d1ef24f35957425f1e1b8a3',
  }),
  Object.freeze({
    name: 'FUN_005b9a90',
    address: '0x005b9a90',
    sha256:
      'daffdae6242177268784c6c91d5464c2c8b89776d78c15dba61e235e2130f55c',
  }),
]);

const BROWSER_JSON = 'browser-witness.json';
const MANIFEST_JSON = 'manifest.json';
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const SUPPORT_MATRIX_JSON = 'support-matrix.json';
const SWEEP_EVIDENCE_JSON = 'sweep-evidence.json';
const SCREENSHOT_PNG = 'zone299-slope-witness.png';
const ARTIFACT_NAMES = Object.freeze([
  BROWSER_JSON,
  MANIFEST_JSON,
  REPORT_JSON,
  REPORT_MARKDOWN,
  SUPPORT_MATRIX_JSON,
  SWEEP_EVIDENCE_JSON,
  SCREENSHOT_PNG,
]);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function round(value, digits = 9) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function stableValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.map((entry) => stableValue(entry));
  }
  if (typeof value !== 'object') return String(value);
  const entries = Object.entries(value)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  return Object.fromEntries(
    entries.map(([key, entry]) => [key, stableValue(entry)]),
  );
}

export function stableJson(value) {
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
    lines: relativePath.endsWith('.png')
      ? null
      : lineCount(buffer.toString('utf8')),
    sha256: sha256(buffer),
  };
}

function near(left, right, tolerance = 1e-9) {
  return Math.abs(Number(left) - Number(right)) <= tolerance;
}

function peSections(buffer) {
  assert.equal(buffer.toString('ascii', 0, 2), 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assert.equal(buffer.toString('ascii', peOffset, peOffset + 4), 'PE\0\0');
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeaderOffset = peOffset + 24;
  const imageBase = buffer.readUInt32LE(optionalHeaderOffset + 28);
  const sectionTableOffset = optionalHeaderOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    sections.push({
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  return { imageBase, sections };
}

function readPeBytes(buffer, pe, address, length) {
  const rva = address - pe.imageBase;
  const section = pe.sections.find((candidate) => (
    rva >= candidate.virtualAddress
    && rva < candidate.virtualAddress
      + Math.max(candidate.virtualSize, candidate.rawSize)
  ));
  assert.ok(section, `PE 地址未映射：0x${address.toString(16)}`);
  const offset = section.rawPointer + (rva - section.virtualAddress);
  return buffer.subarray(offset, offset + length);
}

function buildOriginalEvidence() {
  const binaryPath = path.join(repoRoot, ...CLIENT_BINARY_RELATIVE.split('/'));
  const buffer = fs.readFileSync(binaryPath);
  const digest = sha256(buffer);
  assert.equal(digest, CLIENT_BINARY_SHA256);
  const pe = peSections(buffer);
  const functionFingerprints = EXPECTED_FUNCTION_FINGERPRINTS.map((entry) => {
    const address = Number.parseInt(entry.address, 16);
    const bytes = readPeBytes(buffer, pe, address, 32);
    const actualSha256 = sha256(bytes);
    assert.equal(actualSha256, entry.sha256);
    return {
      name: entry.name,
      address: entry.address,
      bytes: 32,
      first32BytesSha256: actualSha256,
    };
  });
  return {
    clientBinary: {
      relativePath: CLIENT_BINARY_RELATIVE,
      bytes: buffer.length,
      sha256: digest,
      imageBase: `0x${pe.imageBase.toString(16).padStart(8, '0')}`,
    },
    functionFingerprints,
  };
}

function zoneCategory(zoneId) {
  return RF_W035_OUTDOOR_ZONE_IDS.includes(zoneId)
    ? 'outdoor'
    : 'interior';
}

export function buildRfW035SupportMatrix() {
  const original = buildOriginalEvidence();
  const witnessByZone = new Map(
    RF_W035_WITNESSES.map((entry) => [entry.zoneId, entry]),
  );
  const zones = RF_W035_ZONE_IDS.map((zoneId) => {
    const world = WORLDS.get(zoneId);
    assert.ok(world, `Zone 不存在：${zoneId}`);
    const terrain = getTerrain(zoneId);
    const terrainAvailable = Boolean(terrain);
    if (!terrainAvailable) {
      const input = {
        terrain: null,
        zoneId,
        xClient: 100,
        yClient: 200,
        zClient: 300,
        radius: 180,
        mode: 1,
      };
      const resolved = resolveTerrainSupportState(input);
      const checks = {
        terrainExplicitlyMissing: resolved.supported === false
          && resolved.terrainAvailable === false
          && resolved.reason === 'terrain-unavailable'
          && resolved.returnCode === null
          && resolved.supportHeight === null
          && resolved.appliedToMovement === false,
        noFabricatedHeight: resolved.baseHeightWorld === null
          && resolved.baseHeightClient === null
          && resolved.supportHeightWorld === null
          && resolved.supportHeightClient === null,
      };
      checks.allPassed = Object.values(checks).every(Boolean);
      return {
        zoneId,
        name: world.name,
        category: zoneCategory(zoneId),
        terrainAvailable: false,
        terrain: {
          status: 'explicit-missing',
          reason: 'terrain-unavailable',
          fabricated: false,
        },
        witness: {
          input: {
            xClient: input.xClient,
            yClient: input.yClient,
            zClient: input.zClient,
            radius: input.radius,
            mode: input.mode,
          },
        },
        resolved: {
          supported: resolved.supported,
          terrainAvailable: resolved.terrainAvailable,
          reason: resolved.reason,
          returnCode: resolved.returnCode,
          supportHeight: resolved.supportHeight,
          supportHeightWorld: resolved.supportHeightWorld,
          baseHeightWorld: resolved.baseHeightWorld,
          appliedToMovement: resolved.appliedToMovement,
          zoneId: resolved.zoneId,
        },
        checks,
      };
    }

    const witness = witnessByZone.get(zoneId);
    assert.ok(witness, `缺少真实 Zone 支撑证人：${zoneId}`);
    const xClient = witness.x * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
    const yClient = witness.y * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
    const zClient = witness.expectedGround
      * ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT;
    const resolved = resolveTerrainSupportState({
      terrain,
      xClient,
      yClient,
      zClient,
      radius: BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
      mode: 1,
    });
    const checks = {
      terrainAvailable: resolved.terrainAvailable === true,
      returnCode2: resolved.returnCode === 2,
      branchTerrainBase:
        resolved.branch === 'terrain-base-height',
      groundMatchesWitness:
        Number.isFinite(resolved.baseHeightWorld)
        && near(resolved.baseHeightWorld, witness.expectedGround, 1e-9),
      supportMatchesGround:
        Number.isFinite(resolved.supportHeightWorld)
        && near(
          resolved.supportHeightWorld,
          witness.expectedGround,
          1e-9,
        ),
      clientScaleMatches:
        near(resolved.baseHeightClient, zClient, 1e-6)
        && near(resolved.supportHeightClient, zClient, 1e-6),
      heightSourceLocked:
        resolved.heightSource === 'server-zoned-height-bilinear-v1',
      appliedToMovementFalse: resolved.appliedToMovement === false,
      auxiliaryNotNamedWaterOrBridge:
        resolved.auxiliary.firstName === 'first-auxiliary-surface'
        && resolved.auxiliary.secondName === 'second-auxiliary-surface'
        && resolved.auxiliary.source === 'none',
      preliminaryRestored:
        resolved.sentinel.entered === true
        && resolved.sentinel.preliminaryHit === false
        && resolved.sentinel.restored === true
        && resolved.sentinel.restoredReferenceZ
          === resolved.referenceZOriginal,
      noCallbackClaimed:
        resolved.collision.preliminary.called === false
        && resolved.collision.primary.called === false
        && resolved.collision.secondary.called === false,
      propagateRestored: resolved.propagate.restored === true,
    };
    checks.allPassed = Object.values(checks).every(Boolean);
    return {
      zoneId,
      name: world.name,
      category: zoneCategory(zoneId),
      terrainAvailable: true,
      terrain: {
        source: terrain.source,
        width: terrain.width,
        height: terrain.height,
        mapWidth: terrain.mapWidth,
        mapHeight: terrain.mapHeight,
        heightFile: terrain.heightFile,
        heightSha256: terrain.heightSha256,
        tinfoFile: terrain.tinfoFile,
        tinfoSha256: terrain.tinfoSha256,
      },
      witness: {
        xWorld: witness.x,
        yWorld: witness.y,
        xClient,
        yClient,
        zClient,
        expectedGroundWorld: witness.expectedGround,
        radiusClient: BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
        mode: 1,
      },
      resolved: {
        supported: resolved.supported,
        terrainAvailable: resolved.terrainAvailable,
        zoneId: resolved.zoneId,
        heightSource: resolved.heightSource,
        returnCode: resolved.returnCode,
        returnCodeMeaning: resolved.returnCodeMeaning,
        branch: resolved.branch,
        baseHeightWorld: resolved.baseHeightWorld,
        baseHeightClient: resolved.baseHeightClient,
        supportHeightWorld: resolved.supportHeightWorld,
        supportHeightClient: resolved.supportHeightClient,
        referenceZOriginal: resolved.referenceZOriginal,
        referenceZ: resolved.referenceZ,
        surfaceGap: resolved.surfaceGap,
        baseDelta: resolved.baseDelta,
        auxiliarySource: resolved.auxiliary.source,
        firstAuxiliary: resolved.auxiliary.first,
        secondAuxiliary: resolved.auxiliary.second,
        collisionCandidateDistance: resolved.collision.candidateDistance,
        collisionHasSupport: resolved.collision.hasSupport,
        preliminaryCalled: resolved.collision.preliminary.called,
        preliminaryHit: resolved.sentinel.preliminaryHit,
        sentinelRestored: resolved.sentinel.restored,
        propagateRestored: resolved.propagate.restored,
        appliedToMovement: resolved.appliedToMovement,
      },
      checks,
    };
  });
  const checks = {
    zoneCount17: zones.length === 17,
    presentZones13:
      zones.filter((zone) => zone.terrainAvailable).length === 13,
    missingZones4:
      zones.filter((zone) => !zone.terrainAvailable).length === 4,
    code2Witnesses13:
      zones.filter((zone) => zone.resolved.returnCode === 2).length === 13,
    allZoneChecksPassed: zones.every((zone) => zone.checks.allPassed),
    supportAppliedToMovementFalse:
      ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT === false,
    supportCapabilityIsolated:
      ORIGINAL_SUPPORT_STATE_CAPABILITY.appliedToMovement === false
      && ORIGINAL_SUPPORT_STATE_CAPABILITY.staticNifProxy0x85Consumed
        === false
      && ORIGINAL_SUPPORT_STATE_CAPABILITY.triangleMeshCollisionApplied
        === false,
    sweepCapabilityIsolated:
      ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT === false
      && ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY.appliedToMovement === false
      && ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY
        .authoritativeBlockingApplied === false,
  };
  checks.allPassed = Object.values(checks).every(Boolean);
  return {
    schema: RF_W035_MATRIX_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    original,
    constants: {
      support: {
        source: ORIGINAL_SUPPORT_STATE_SOURCE,
        functionAddress: ORIGINAL_SUPPORT_FUNCTION_ADDRESS,
        sentinel: ORIGINAL_SUPPORT_SENTINEL,
        sentinelLift: ORIGINAL_SUPPORT_SENTINEL_LIFT,
        queryStartDrop: ORIGINAL_SUPPORT_QUERY_START_DROP,
        spatialQueryHalfExtent:
          ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        spatialQueryDefaultDistance:
          ORIGINAL_SUPPORT_SPATIAL_QUERY_DEFAULT_DISTANCE,
        local44Padding: ORIGINAL_SUPPORT_LOCAL44_PADDING,
        clientUnitsPerWorldUnit:
          ORIGINAL_SUPPORT_CLIENT_UNITS_PER_WORLD_UNIT,
        factors: { ...ORIGINAL_SUPPORT_FACTORS },
        returnCodeMeanings: { ...ORIGINAL_SUPPORT_RETURN_CODE_MEANINGS },
      },
      sweep: {
        source: ORIGINAL_HORIZONTAL_SWEEP_SOURCE,
        functionAddress: ORIGINAL_HORIZONTAL_SWEEP_FUNCTION_ADDRESS,
        wrapperSource: ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
        wrapperFunctionAddress:
          ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
        normalizeEpsilon: ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON,
        defaultDistance: ORIGINAL_HORIZONTAL_SWEEP_DEFAULT_DISTANCE,
        safeMargin: ORIGINAL_HORIZONTAL_SWEEP_SAFE_MARGIN,
        startLift: ORIGINAL_HORIZONTAL_SWEEP_START_LIFT,
        probeHalfScale: ORIGINAL_HORIZONTAL_SWEEP_PROBE_HALF_SCALE,
        stepScale: ORIGINAL_HORIZONTAL_SWEEP_STEP_SCALE,
        dtClamp: ORIGINAL_SWEEP_DT_CLAMP,
      },
    },
    capabilities: {
      support: stableValue(ORIGINAL_SUPPORT_STATE_CAPABILITY),
      sweep: stableValue(ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY),
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      serverJumpIntegration: 'base-only-code2-gate',
      clientUsesSupportContract: false,
      sharedSnapshotEquivalenceClaimed: false,
    },
    zones,
    summary: {
      zones: zones.length,
      presentTerrainZones:
        zones.filter((zone) => zone.terrainAvailable).length,
      missingTerrainZones:
        zones.filter((zone) => !zone.terrainAvailable).length,
      code2Witnesses:
        zones.filter((zone) => zone.resolved.returnCode === 2).length,
      appliedToMovement: false,
    },
    checks,
  };
}

function hit(distance, extra = {}) {
  return { hit: true, distance, ...extra };
}

function fixture(id, expected, actual) {
  const normalizedExpected = stableValue(expected);
  const normalizedActual = stableValue(actual);
  return {
    id,
    status: 'A-formula-spec',
    expected: normalizedExpected,
    actual: normalizedActual,
    passed: isDeepStrictEqual(normalizedExpected, normalizedActual),
  };
}

function supportFixtures() {
  const records = [];
  const baseTerrain = resolveOriginalSupportState({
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
  records.push(fixture(
    'support-code-2-base-terrain',
    {
      returnCode: 2,
      branch: 'terrain-base-height',
      supportHeight: -20,
      referenceZ: 10,
      baseDelta: 30,
      surfaceGap: 30,
      candidateDistance: 10000,
    },
    {
      returnCode: baseTerrain.returnCode,
      branch: baseTerrain.branch,
      supportHeight: baseTerrain.supportHeight,
      referenceZ: baseTerrain.referenceZ,
      baseDelta: baseTerrain.baseDelta,
      surfaceGap: baseTerrain.surfaceGap,
      candidateDistance: baseTerrain.collision.candidateDistance,
    },
  ));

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
  records.push(fixture(
    'support-code-0-no-candidate',
    {
      returnCode: 0,
      branch: 'no-supported-candidate',
      supportHeight: 5,
      candidateDistance: 10000,
      local44: 100,
      padding: 100,
      preliminaryCalled: false,
      primaryCalled: true,
      secondaryCalled: true,
    },
    {
      returnCode: noCandidate.returnCode,
      branch: noCandidate.branch,
      supportHeight: noCandidate.supportHeight,
      candidateDistance: noCandidate.collision.candidateDistance,
      local44: noCandidate.local44,
      padding: noCandidate.padding,
      preliminaryCalled: noCandidate.collision.preliminary.called,
      primaryCalled: noCandidate.collision.primary.called,
      secondaryCalled: noCandidate.collision.secondary.called,
    },
  ));

  const primaryAttachment = { id: 'primary-surface' };
  const secondaryAttachment = { id: 'secondary-surface' };
  const primary = resolveOriginalSupportState({
    x: 0,
    y: 0,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -20000,
    auxiliaryF: -20000,
    auxiliaryW: -20000,
    spatialQueryEnabled: false,
    queryPrimary: () => hit(1200, { attachment: primaryAttachment }),
    querySecondary: () => hit(1300, { attachment: secondaryAttachment }),
  });
  records.push(fixture(
    'support-code-3-primary-beyond-default',
    {
      returnCode: 3,
      branch: 'primary-collision-support',
      supportHeight: -1190,
      candidateDistance: 1200,
      secondaryReplaced: false,
      attachment: null,
    },
    {
      returnCode: primary.returnCode,
      branch: primary.branch,
      supportHeight: primary.supportHeight,
      candidateDistance: primary.collision.candidateDistance,
      secondaryReplaced: primary.collision.secondaryReplaced,
      attachment: primary.attachment,
    },
  ));

  const firstAuxiliary = resolveOriginalSupportState({
    x: 10,
    y: 20,
    z: 100,
    radius: 2,
    mode: 2,
    baseHeight: 0,
    auxiliaryF: 95,
    auxiliaryW: 70,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  records.push(fixture(
    'support-code-4-first-auxiliary-mode2',
    {
      returnCode: 4,
      branch: 'first-auxiliary-surface',
      supportHeight: 93.70000004768372,
      factor: ORIGINAL_SUPPORT_MODE2_FACTOR,
      auxiliarySource: 'first',
    },
    {
      returnCode: firstAuxiliary.returnCode,
      branch: firstAuxiliary.branch,
      supportHeight: firstAuxiliary.supportHeight,
      factor: firstAuxiliary.factor,
      auxiliarySource: firstAuxiliary.auxiliary.source,
    },
  ));

  const secondAuxiliary = resolveOriginalSupportState({
    x: 10,
    y: 20,
    z: 100,
    radius: 2,
    mode: 1,
    baseHeight: 0,
    auxiliaryF: -10000,
    auxiliaryW: 95,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  records.push(fixture(
    'support-code-1-second-auxiliary-fallback',
    {
      returnCode: 1,
      branch: 'second-auxiliary-surface-fallback',
      supportHeight: 93.39999997615814,
      factor: ORIGINAL_SUPPORT_DEFAULT_FACTOR,
      auxiliarySource: 'second',
      firstName: 'first-auxiliary-surface',
      secondName: 'second-auxiliary-surface',
    },
    {
      returnCode: secondAuxiliary.returnCode,
      branch: secondAuxiliary.branch,
      supportHeight: secondAuxiliary.supportHeight,
      factor: secondAuxiliary.factor,
      auxiliarySource: secondAuxiliary.auxiliary.source,
      firstName: secondAuxiliary.auxiliary.firstName,
      secondName: secondAuxiliary.auxiliary.secondName,
    },
  ));

  const secondaryWins = resolveOriginalSupportState({
    x: 1,
    y: 2,
    z: 0,
    radius: 10,
    mode: 1,
    baseHeight: -20,
    auxiliaryF: -20,
    auxiliaryW: -20,
    spatialQueryEnabled: false,
    queryPrimary: () => hit(4, { attachment: primaryAttachment }),
    querySecondary: () => hit(3.5, { attachment: secondaryAttachment }),
  });
  records.push(fixture(
    'support-code-5-secondary-attachment',
    {
      returnCode: 5,
      branch: 'secondary-collision-attachment',
      supportHeight: 6.5,
      candidateDistance: 3.5,
      secondaryReplaced: true,
      attachment: { id: 'secondary-surface' },
    },
    {
      returnCode: secondaryWins.returnCode,
      branch: secondaryWins.branch,
      supportHeight: secondaryWins.supportHeight,
      candidateDistance: secondaryWins.collision.candidateDistance,
      secondaryReplaced: secondaryWins.collision.secondaryReplaced,
      attachment: secondaryWins.attachment,
    },
  ));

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
      throw new Error('preliminary must not run');
    },
    queryPrimary: () => {
      throw new Error('primary must not run');
    },
    querySpatial: (context) => {
      assert.deepEqual(context.spatialWindow, {
        minX: -450,
        minY: -525,
        maxX: 550,
        maxY: 475,
      });
      return hit(3, { attachment: primaryAttachment });
    },
    querySecondary: () => hit(2, { attachment: secondaryAttachment }),
  });
  records.push(fixture(
    'support-spatial-window-and-secondary',
    {
      returnCode: 5,
      supportHeight: 7,
      spatialDistance: 3,
      candidateDistance: 2,
      secondaryReplaced: true,
      local44: 0,
      padding: 0,
      spatialWindow: {
        minX: -450,
        minY: -525,
        maxX: 550,
        maxY: 475,
      },
      queryOrder: ['spatial', 'secondary'],
    },
    {
      returnCode: spatial.returnCode,
      supportHeight: spatial.supportHeight,
      spatialDistance: spatial.collision.spatialDistance,
      candidateDistance: spatial.collision.candidateDistance,
      secondaryReplaced: spatial.collision.secondaryReplaced,
      local44: spatial.local44,
      padding: spatial.padding,
      spatialWindow: stableValue({
        minX: 50 - ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        minY: -25 - ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        maxX: 50 + ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
        maxY: -25 + ORIGINAL_SUPPORT_SPATIAL_QUERY_HALF_EXTENT,
      }),
      queryOrder: spatial.queryOrder,
    },
  ));

  const preliminaryHit = resolveOriginalSupportState({
    x: 7,
    y: 8,
    z: 0,
    radius: 5,
    mode: 1,
    baseHeight: -100,
    auxiliaryF: -10000,
    auxiliaryW: -10000,
    spatialQueryEnabled: false,
    queryPreliminary: () => hit(25),
    queryPrimary: () => hit(5),
    querySecondary: () => null,
  });
  records.push(fixture(
    'support-sentinel-preliminary-hit',
    {
      returnCode: 3,
      referenceZ: 205,
      referenceZLift: 200,
      surfaceGap: 25,
      supportHeight: 200,
      preliminaryDistance: 25,
      preliminaryHit: true,
      sentinelRestored: false,
    },
    {
      returnCode: preliminaryHit.returnCode,
      referenceZ: preliminaryHit.referenceZ,
      referenceZLift: preliminaryHit.referenceZLift,
      surfaceGap: preliminaryHit.surfaceGap,
      supportHeight: preliminaryHit.supportHeight,
      preliminaryDistance:
        preliminaryHit.collision.preliminaryDistance,
      preliminaryHit: preliminaryHit.sentinel.preliminaryHit,
      sentinelRestored: preliminaryHit.sentinel.restored,
    },
  ));

  const preliminaryMiss = resolveOriginalSupportState({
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
  records.push(fixture(
    'support-sentinel-preliminary-miss',
    {
      returnCode: 2,
      referenceZ: 5,
      referenceZLift: 0,
      surfaceGap: 10000,
      preliminaryDistance: 10000,
      preliminaryHit: false,
      sentinelRestored: true,
      restoredReferenceZ: 5,
    },
    {
      returnCode: preliminaryMiss.returnCode,
      referenceZ: preliminaryMiss.referenceZ,
      referenceZLift: preliminaryMiss.referenceZLift,
      surfaceGap: preliminaryMiss.surfaceGap,
      preliminaryDistance:
        preliminaryMiss.collision.preliminaryDistance,
      preliminaryHit: preliminaryMiss.sentinel.preliminaryHit,
      sentinelRestored: preliminaryMiss.sentinel.restored,
      restoredReferenceZ: preliminaryMiss.sentinel.restoredReferenceZ,
    },
  ));

  const propagateNode = { word14: 0x0005 };
  const propagateState = resolveOriginalSupportState({
    x: 10,
    y: 20,
    z: 100,
    radius: 2,
    mode: 1,
    baseHeight: -20,
    auxiliaryF: -20,
    auxiliaryW: -20,
    spatialQueryEnabled: false,
    collisionNode: propagateNode,
    queryPrimary: () => hit(4),
    querySecondary: () => null,
  });
  records.push(fixture(
    'support-propagate-save-set-restore',
    {
      returnCode: 3,
      savedMode: 2,
      setMode: 4,
      initialWord14: 5,
      intermediateWord14: 9,
      restoredWord14: 5,
      restoredMode: 2,
      restored: true,
      finalWord14: 5,
    },
    {
      returnCode: propagateState.returnCode,
      savedMode: propagateState.propagate.savedMode,
      setMode: propagateState.propagate.setMode,
      initialWord14: propagateState.propagate.initialWord14,
      intermediateWord14:
        propagateState.propagate.intermediateWord14,
      restoredWord14: propagateState.propagate.restoredWord14,
      restoredMode: propagateState.propagate.restoredMode,
      restored: propagateState.propagate.restored,
      finalWord14: propagateNode.word14,
    },
  ));
  return records;
}

function sweepBase(extra = {}) {
  return {
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 100, y: 0, z: 0 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0.2,
    queryPrimary: () => null,
    querySecondary: () => null,
    ...extra,
  };
}

function sweepFixtures() {
  const records = [];
  let earlyCallbacks = 0;
  const early = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 0, y: 0, z: 25 },
    dt: 0.05,
    queryPrimary: () => {
      earlyCallbacks += 1;
      return null;
    },
  });
  records.push(fixture(
    'sweep-zero-delta-early-return',
    {
      supported: true,
      returnCode: 0,
      blocking: false,
      earlyReturn: true,
      branch: 'early-zero',
      callbacks: 0,
      position: { x: 10, y: 20, z: 30 },
      appliedDelta: { x: 0, y: 0, z: 0 },
    },
    {
      supported: early.supported,
      returnCode: early.returnCode,
      blocking: early.blocking,
      earlyReturn: early.earlyReturn,
      branch: early.branch,
      callbacks: earlyCallbacks,
      position: early.position,
      appliedDelta: early.appliedDelta,
    },
  ));

  const tiny = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: {
      x: ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON,
      y: 0,
      z: 0,
    },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 20,
    dt: 0,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  records.push(fixture(
    'sweep-epsilon-clears-unit-minimum-100',
    {
      returnCode: 0,
      length: 0,
      sampleLength: 100,
      unit: { x: 0, y: 0, z: 0 },
      probeOffset: { x: 0, y: 0, z: 0 },
      centerStart: { x: 10, y: 20, z: 80 },
      centerEnd: { x: 10, y: 20, z: 180 },
      position: {
        x: Math.fround(
          10 + ORIGINAL_HORIZONTAL_SWEEP_NORMALIZE_EPSILON,
        ),
        y: 20,
        z: 30,
      },
    },
    {
      returnCode: tiny.returnCode,
      length: tiny.length,
      sampleLength: tiny.sampleLength,
      unit: tiny.unit,
      probeOffset: tiny.probeOffset,
      centerStart: tiny.probes.center.start,
      centerEnd: tiny.probes.center.end,
      position: tiny.position,
    },
  ));

  const normal = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 3, y: 4, z: 0 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 2,
    dt: 0,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  records.push(fixture(
    'sweep-normalize-sample-endpoints',
    {
      returnCode: 0,
      length: 5,
      sampleLength: 100,
      unit: {
        x: 0.6000000238418579,
        y: 0.800000011920929,
        z: 0,
      },
      centerStart: { x: 10, y: 20, z: 80 },
      centerEnd: { x: 70, y: 100, z: 180 },
      displacement: {
        x: 60.000003814697266,
        y: 80,
        z: 100,
      },
      position: { x: 13, y: 24, z: 30 },
    },
    {
      returnCode: normal.returnCode,
      length: normal.length,
      sampleLength: normal.sampleLength,
      unit: normal.unit,
      centerStart: normal.probes.center.start,
      centerEnd: normal.probes.center.end,
      displacement: normal.probes.center.delta,
      position: normal.position,
    },
  ));

  const matrixContexts = [];
  const matrixSweep = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 2, y: 0, z: 0 },
    matrix: [1, 2, 3, 0, 1, 4, 5, 6, 0],
    probeScale: 10,
    dt: 0,
    queryPrimary: (context) => {
      matrixContexts.push(`${context.probe}-primary`);
      return null;
    },
    querySecondary: (context) => {
      matrixContexts.push(`${context.probe}-secondary`);
      return null;
    },
  });
  records.push(fixture(
    'sweep-matrix-three-probes',
    {
      transformedDirection: { x: 1, y: 0, z: 5 },
      probeOffset: { x: 5, y: 0, z: 25 },
      centerStart: { x: 10, y: 20, z: 80 },
      minusStart: { x: 5, y: 20, z: 55 },
      plusStart: { x: 15, y: 20, z: 105 },
      centerEnd: { x: 110, y: 20, z: 180 },
      minusEnd: { x: 105, y: 20, z: 155 },
      plusEnd: { x: 115, y: 20, z: 205 },
      queryOrder: [
        'center-primary',
        'center-secondary',
        'minus-primary',
        'minus-secondary',
        'plus-primary',
        'plus-secondary',
      ],
      position: { x: 12, y: 20, z: 30 },
      returnCode: 0,
    },
    {
      transformedDirection: matrixSweep.transformedDirection,
      probeOffset: matrixSweep.probeOffset,
      centerStart: matrixSweep.probes.center.start,
      minusStart: matrixSweep.probes.minus.start,
      plusStart: matrixSweep.probes.plus.start,
      centerEnd: matrixSweep.probes.center.end,
      minusEnd: matrixSweep.probes.minus.end,
      plusEnd: matrixSweep.probes.plus.end,
      queryOrder: matrixContexts,
      position: matrixSweep.position,
      returnCode: matrixSweep.returnCode,
    },
  ));

  const offsetSweep = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 1, y: 0, z: 0 },
    matrix: [0.002, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 1e-40,
    dt: 0,
    queryPrimary: () => null,
    querySecondary: () => null,
  });
  records.push(fixture(
    'sweep-probe-offset-float32-order',
    {
      transformedDirection: {
        x: 0.0020000000949949026,
        y: 0,
        z: 0,
      },
      probeOffset: {
        x: 1.0089348943138683e-43,
        y: 0,
        z: 0,
      },
    },
    {
      transformedDirection: offsetSweep.transformedDirection,
      probeOffset: offsetSweep.probeOffset,
    },
  ));

  const distanceCases = {};
  const runDistances = (key, primaryDistances, secondaryDistances, dx) => {
    const result = resolveOriginalHorizontalSweep({
      position: { x: 0, y: 0, z: 0 },
      delta: { x: dx, y: 0, z: 0 },
      matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      probeScale: 0,
      dt: 0,
      queryPrimary: ({ index }) => (
        primaryDistances[index] == null
          ? null
          : hit(primaryDistances[index])
      ),
      querySecondary: ({ index }) => (
        secondaryDistances[index] == null
          ? null
          : hit(secondaryDistances[index])
      ),
    });
    distanceCases[key] = {
      minDist: result.minDist,
      returnCode: result.returnCode,
      branch: result.branch,
      positionX: result.position.x,
    };
  };
  runDistances('all-miss', [], [], 1500);
  runDistances('primary-adopts-1200', [1200, 1200, 1200], [], 1100);
  runDistances('secondary-1200-ignored', [], [1200, 1200, 1200], 1500);
  runDistances('secondary-tie-300', [300, 300, 300], [300, 300, 300], 400);
  records.push(fixture(
    'sweep-distance-default-primary-secondary',
    {
      'all-miss': {
        minDist: 1000,
        returnCode: 1,
        branch: 'stop',
        positionX: 900,
      },
      'primary-adopts-1200': {
        minDist: 1200,
        returnCode: 0,
        branch: 'full-displacement',
        positionX: 1100,
      },
      'secondary-1200-ignored': {
        minDist: 1000,
        returnCode: 1,
        branch: 'stop',
        positionX: 900,
      },
      'secondary-tie-300': {
        minDist: 300,
        returnCode: 1,
        branch: 'stop',
        positionX: 200,
      },
    },
    distanceCases,
  ));

  const full = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 60, y: 80, z: 10 },
    matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0,
    queryPrimary: () => hit(120),
    querySecondary: () => null,
  });
  records.push(fixture(
    'sweep-full-displacement',
    {
      returnCode: 0,
      branch: 'full-displacement',
      sampleLength: 100.4987564086914,
      minDist: 120,
      position: { x: 70, y: 100, z: 40 },
    },
    {
      returnCode: full.returnCode,
      branch: full.branch,
      sampleLength: full.sampleLength,
      minDist: full.minDist,
      position: full.position,
    },
  ));

  const stopEqual = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 300, y: 400, z: 0 },
    matrix: [2, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0,
    queryPrimary: () => hit(500),
    querySecondary: () => null,
  });
  const stopMargin = resolveOriginalHorizontalSweep({
    position: { x: 0, y: 0, z: 0 },
    delta: { x: 300, y: 400, z: 0 },
    matrix: [2, 0, 0, 0, 1, 0, 0, 0, 1],
    probeScale: 0,
    dt: 0,
    queryPrimary: () => hit(300),
    querySecondary: () => null,
  });
  records.push(fixture(
    'sweep-stop-branch-boundaries',
    {
      equal: {
        returnCode: 1,
        branch: 'stop',
        sampleLength: 500,
        minDist: 500,
        position: { x: 240.00001525878906, y: 320, z: 0 },
      },
      margin: {
        returnCode: 1,
        branch: 'stop',
        sampleLength: 500,
        minDist: 300,
        position: { x: 120.00000762939453, y: 160, z: 0 },
      },
    },
    {
      equal: {
        returnCode: stopEqual.returnCode,
        branch: stopEqual.branch,
        sampleLength: stopEqual.sampleLength,
        minDist: stopEqual.minDist,
        position: stopEqual.position,
      },
      margin: {
        returnCode: stopMargin.returnCode,
        branch: stopMargin.branch,
        sampleLength: stopMargin.sampleLength,
        minDist: stopMargin.minDist,
        position: stopMargin.position,
      },
    },
  ));

  const runSide = ({
    distances,
    guardHit = false,
    useSeparateGuard = false,
    dt = 0.2,
  }) => {
    const guardCalls = [];
    const result = resolveOriginalHorizontalSweep({
      position: { x: 0, y: 0, z: 0 },
      delta: { x: 100, y: 0, z: 0 },
      matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      probeScale: 0,
      dt,
      queryPrimary: (context) => {
        if (context.stage === 'guard') {
          guardCalls.push('primary');
          return guardHit ? hit(1) : null;
        }
        return hit(distances[context.index]);
      },
      querySecondary: () => null,
      ...(useSeparateGuard ? {
        queryGuard: () => {
          guardCalls.push('guard');
          return guardHit ? hit(1) : null;
        },
      } : {}),
    });
    return { result, guardCalls };
  };
  const plus = runSide({ distances: [130, 80, 120] });
  const minus = runSide({ distances: [150, 120, 80] });
  const tie = runSide({ distances: [150, 80, 80] });
  const centerPlusTie = runSide({ distances: [70, 120, 70] });
  const guard = runSide({
    distances: [130, 80, 120],
    guardHit: true,
  });
  records.push(fixture(
    'sweep-asymmetric-side-slips',
    {
      plus: {
        returnCode: 1,
        branch: 'side-slip',
        side: 'plus',
        position: { x: 4, y: 0, z: 0 },
        guardStart: { x: 0, y: 0, z: 50 },
        guardEnd: { x: 4, y: 0, z: 54 },
        guardCalls: ['primary'],
      },
      minus: {
        returnCode: 1,
        branch: 'side-slip',
        side: 'minus',
        position: { x: -4, y: 0, z: 0 },
        guardStart: { x: 0, y: 0, z: 50 },
        guardEnd: { x: -4, y: 0, z: 54 },
        guardCalls: ['primary'],
      },
      tie: {
        returnCode: 1,
        branch: 'side-tie-no-move',
        position: { x: 0, y: 0, z: 0 },
        guard: null,
        guardCalls: [],
      },
      centerPlusTie: {
        returnCode: 1,
        branch: 'side-slip',
        side: 'minus',
        position: { x: -4, y: 0, z: 0 },
      },
      guardHit: {
        returnCode: 1,
        branch: 'side-slip-guard-hit',
        guardHit: true,
        position: { x: 0, y: 0, z: 0 },
      },
    },
    {
      plus: {
        returnCode: plus.result.returnCode,
        branch: plus.result.branch,
        side: plus.result.side?.side,
        position: plus.result.position,
        guardStart: plus.result.guard?.start,
        guardEnd: plus.result.guard?.end,
        guardCalls: plus.guardCalls,
      },
      minus: {
        returnCode: minus.result.returnCode,
        branch: minus.result.branch,
        side: minus.result.side?.side,
        position: minus.result.position,
        guardStart: minus.result.guard?.start,
        guardEnd: minus.result.guard?.end,
        guardCalls: minus.guardCalls,
      },
      tie: {
        returnCode: tie.result.returnCode,
        branch: tie.result.branch,
        position: tie.result.position,
        guard: tie.result.guard,
        guardCalls: tie.guardCalls,
      },
      centerPlusTie: {
        returnCode: centerPlusTie.result.returnCode,
        branch: centerPlusTie.result.branch,
        side: centerPlusTie.result.side?.side,
        position: centerPlusTie.result.position,
      },
      guardHit: {
        returnCode: guard.result.returnCode,
        branch: guard.result.branch,
        guardHit: guard.result.guard?.hit,
        position: guard.result.position,
      },
    },
  ));

  const scaled = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 100, y: 0, z: 0 },
    matrix: [1, 0, 0, 2, 1, 0, 0, 0, 1],
    probeScale: 400,
    dt: 0.1,
    queryPrimary: (context) => {
      if (context.stage === 'guard') return null;
      return hit(
        context.probe === 'minus'
          ? 80
          : context.probe === 'center'
            ? 130
            : 120,
      );
    },
    querySecondary: () => null,
  });
  records.push(fixture(
    'sweep-side-step-scale-without-probe-radius',
    {
      returnCode: 1,
      branch: 'side-slip',
      side: 'plus',
      stepVec: { x: 2, y: 4, z: 0 },
      probeOffset: { x: 200, y: 400, z: 0 },
      position: { x: 12, y: 24, z: 30 },
      guardEnd: { x: 12, y: 24, z: 82 },
    },
    {
      returnCode: scaled.returnCode,
      branch: scaled.branch,
      side: scaled.side?.side,
      stepVec: scaled.side?.stepVec,
      probeOffset: scaled.probeOffset,
      position: scaled.position,
      guardEnd: scaled.guard?.end,
    },
  ));

  const blockedNode = { word14: 0x0007 };
  let blockedProbeCalls = 0;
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
      return { blocked: true };
    },
    queryPrimary: () => {
      blockedProbeCalls += 1;
      return null;
    },
  });
  records.push(fixture(
    'sweep-preflight-block-and-propagate-restore',
    {
      supported: true,
      returnCode: 1,
      wrapperReturnCode: 1,
      wrapperReturn: true,
      blocking: true,
      branch: 'preflight-blocked',
      position: { x: 10, y: 20, z: 30 },
      probeCalls: 0,
      finalWord14: 7,
      propagateRestored: true,
      wrapperSource: ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_SOURCE,
      wrapperFunctionAddress:
        ORIGINAL_HORIZONTAL_COLLISION_WRAPPER_FUNCTION_ADDRESS,
    },
    {
      supported: blocked.supported,
      returnCode: blocked.returnCode,
      wrapperReturnCode: blocked.wrapperReturnCode,
      wrapperReturn: blocked.booleanReturn,
      blocking: blocked.blocking,
      branch: blocked.branch,
      position: blocked.position,
      probeCalls: blockedProbeCalls,
      finalWord14: blockedNode.word14,
      propagateRestored: blocked.propagate.restored,
      wrapperSource: blocked.wrapperSource,
      wrapperFunctionAddress: blocked.wrapperFunctionAddress,
    },
  ));

  let skippedProbeCalls = 0;
  const skipped = resolveOriginalHorizontalSweep({
    position: { x: 10, y: 20, z: 30 },
    delta: { x: 60, y: 80, z: 0 },
    dt: 0.05,
    preflight: () => ({ skip: true }),
    queryPrimary: () => {
      skippedProbeCalls += 1;
      return null;
    },
  });
  records.push(fixture(
    'sweep-preflight-skip',
    {
      returnCode: 0,
      blocking: false,
      branch: 'preflight-skip',
      position: { x: 10, y: 20, z: 30 },
      probeCalls: 0,
    },
    {
      returnCode: skipped.returnCode,
      blocking: skipped.blocking,
      branch: skipped.branch,
      position: skipped.position,
      probeCalls: skippedProbeCalls,
    },
  ));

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
  records.push(fixture(
    'sweep-query-error-propagate-restore',
    {
      supported: false,
      reason: 'query-error',
      returnCode: null,
      finalWord14: 5,
      propagateRestored: true,
    },
    {
      supported: failed.supported,
      reason: failed.reason,
      returnCode: failed.returnCode,
      finalWord14: throwingNode.word14,
      propagateRestored: failed.propagate.restored,
    },
  ));

  records.push(fixture(
    'sweep-clamp-delta-positive-only',
    {
      negative: -0.5,
      negativeClampBoundary: -ORIGINAL_SWEEP_DT_CLAMP,
      zero: 0,
      belowClamp: 0.199999999,
      aboveClamp: ORIGINAL_SWEEP_DT_CLAMP,
      nan: null,
      infinity: null,
    },
    {
      negative: clampOriginalSweepDelta(-0.5),
      negativeClampBoundary:
        clampOriginalSweepDelta(-ORIGINAL_SWEEP_DT_CLAMP),
      zero: clampOriginalSweepDelta(0),
      belowClamp: clampOriginalSweepDelta(0.199999999),
      aboveClamp: clampOriginalSweepDelta(0.25),
      nan: clampOriginalSweepDelta(Number.NaN),
      infinity: clampOriginalSweepDelta(Number.POSITIVE_INFINITY),
    },
  ));
  return records;
}

function jumpIntegrationEvidence() {
  const terrain = getTerrain(
    RF_W035_SLOPE_WITNESS.zoneId,
  );
  const { x, y, expectedGround } = RF_W035_SLOPE_WITNESS;
  const support = resolveBaseOnlySupportState(
    terrain,
    x,
    y,
    expectedGround,
    JUMP_PHYSICS_DEFAULTS,
  );
  const legacy = stepJumpState({
    x,
    y,
    z: expectedGround,
    vz: 0,
    grounded: true,
    jumpCooldownTicks: 0,
  }, terrain, {
    dt: 0.05,
    physics: JUMP_PHYSICS_DEFAULTS,
  });
  const integrated = stepJumpState({
    x,
    y,
    z: expectedGround + 0.01,
    vz: 0,
    grounded: false,
    jumpCooldownTicks: 0,
    jumpSeq: 1,
  }, terrain, {
    dt: 0.05,
    physics: JUMP_PHYSICS_DEFAULTS,
    fixedStepMs: 50,
    includeSupportState: true,
  });
  const actual = {
    source: BASE_ONLY_SUPPORT_STATE_SOURCE,
    defaultRadiusClient: BASE_ONLY_SUPPORT_DEFAULT_RADIUS_CLIENT,
    ground: support.ground,
    baseGround: support.baseGround,
    returnCode: support.returnCode,
    usedCode2: support.usedCode2,
    appliedAuxiliaryOrCollision:
      support.appliedAuxiliaryOrCollision,
    legacyKeys: Object.keys(legacy),
    legacyGround: legacy.ground,
    legacyLanded: legacy.landed,
    integratedGround: integrated.ground,
    integratedLanded: integrated.landed,
    integratedReturnCode: integrated.supportReturnCode,
    integratedUsedCode2: integrated.supportState?.usedCode2,
    integratedAppliedAuxiliaryOrCollision:
      integrated.supportState?.appliedAuxiliaryOrCollision,
  };
  const expected = {
    source: 'original-client-FUN_004a41f0-base-only-code2',
    defaultRadiusClient: 180,
    ground: expectedGround,
    baseGround: expectedGround,
    returnCode: 2,
    usedCode2: true,
    appliedAuxiliaryOrCollision: false,
    legacyKeys: ['ground', 'landed'],
    legacyGround: expectedGround,
    legacyLanded: false,
    integratedGround: expectedGround,
    integratedLanded: true,
    integratedReturnCode: 2,
    integratedUsedCode2: true,
    integratedAppliedAuxiliaryOrCollision: false,
  };
  return {
    witness: { ...RF_W035_SLOPE_WITNESS },
    expected,
    actual: stableValue(actual),
    passed: isDeepStrictEqual(stableValue(expected), stableValue(actual)),
  };
}

export function buildRfW035SweepEvidence() {
  const support = supportFixtures();
  const sweep = sweepFixtures();
  const jump = jumpIntegrationEvidence();
  const returnCodes = new Set(
    support
      .filter((entry) => entry.id.startsWith('support-code-'))
      .map((entry) => entry.actual.returnCode),
  );
  const checks = {
    supportFixturesPresent: support.length === 10,
    sweepFixturesPresent: sweep.length === 14,
    allSupportFixturesPassed:
      support.every((entry) => entry.passed),
    allSweepFixturesPassed:
      sweep.every((entry) => entry.passed),
    returnCodes0Through5Covered:
      [0, 1, 2, 3, 4, 5].every((code) => returnCodes.has(code)),
    jumpBaseOnlyCode2GatePassed: jump.passed === true,
    supportAppliedToMovementFalse:
      ORIGINAL_SUPPORT_STATE_APPLIED_TO_MOVEMENT === false,
    sweepAppliedToMovementFalse:
      ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT === false,
    authoritativeBlockingAppliedFalse:
      ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY
        .authoritativeBlockingApplied === false,
    sweepCapabilityIsolated:
      ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY.appliedToMovement === false,
  };
  checks.allPassed = Object.values(checks).every(Boolean);
  return {
    schema: RF_W035_SWEEP_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    authorities: {
      support: 'diagnostic-pure-contract',
      horizontalSweep: 'diagnostic-pure-contract',
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      serverJumpIntegration: 'base-only-code2-gate',
      clientAuthorityChanged: false,
    },
    supportFixtures: support,
    sweepFixtures: sweep,
    jumpIntegration: jump,
    summary: {
      supportFixtures: support.length,
      supportFixturesPassed:
        support.filter((entry) => entry.passed).length,
      sweepFixtures: sweep.length,
      sweepFixturesPassed:
        sweep.filter((entry) => entry.passed).length,
      returnCodesCovered: [...returnCodes].sort(),
      jumpIntegrationPassed: jump.passed,
      supportAppliedToMovement: false,
      sweepAppliedToMovement: false,
      authoritativeBlockingApplied: false,
    },
    checks,
  };
}

export function analyzeRfW035Screenshot(buffer) {
  const decoded = decodePng(buffer);
  let uniqueColors = 0;
  const seen = new Set();
  for (let offset = 0; offset < decoded.data.length; offset += 4) {
    const key = decoded.data.readUInt32BE(offset);
    if (!seen.has(key)) {
      seen.add(key);
      uniqueColors += 1;
    }
  }
  return {
    bytes: buffer.length,
    lines: null,
    sha256: sha256(buffer),
    width: decoded.width,
    height: decoded.height,
    bitDepth: decoded.bitDepth,
    colorType: decoded.colorType,
    uniqueColorCount: uniqueColors,
    nonSolid: uniqueColors > 1,
    pixelsSha256: sha256(decoded.data),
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

async function createIdentity(app, baseUrl, runtime) {
  const target = { ...RF_W035_SLOPE_WITNESS };
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `w035${runtime.runId}`,
      displayName: '支撑扫掠证人',
      password: 'RFW035QA-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: '支撑码二',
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
    worldId: target.zoneId,
    x: target.x,
    y: target.y,
  });
  const stored = app.database.getCharacter(created.character.id);
  assert.equal(stored.worldId, target.zoneId);
  assert.ok(near(stored.x, target.x, 1e-6));
  assert.ok(near(stored.y, target.y, 1e-6));
  return {
    token: registration.token,
    character: created.character,
    target,
  };
}

function initBrowserWitness(sessionToken) {
  try {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
  } catch {}
  window.__gayaxCaptureCamera = true;
  const probe = {
    frames: [],
    snapshots: 0,
    selfId: null,
    lastFrameAt: null,
  };
  window.__w035Probe = probe;
  const nativeRequestAnimationFrame =
    window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => (
    nativeRequestAnimationFrame((timestamp) => {
      const result = callback(timestamp);
      const canvas = document.querySelector('#gameCanvas');
      const movement = canvas?.__gayaxMovementState ?? null;
      if (movement && movement.at !== probe.lastFrameAt) {
        probe.lastFrameAt = movement.at;
        probe.frames.push({
          sampleAt: performance.now(),
          at: movement.at,
          x: movement.x,
          y: movement.y,
          predictedX: movement.predictedX,
          predictedY: movement.predictedY,
          z: movement.z,
          grounded: movement.grounded,
          jumpZ: movement.jumpPrediction?.z ?? null,
          jumpGrounded:
            movement.jumpPrediction?.grounded ?? null,
          terrainCollisionUsable: movement.terrainCollisionUsable,
        });
        if (probe.frames.length > 600) probe.frames.shift();
      }
      return result;
    })
  );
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
        if (
          type === 'session.ready'
          || type === 'travel.arrived'
        ) {
          const self = payload.self
            ?? payload.players?.find(
              (player) => player.id === payload.selfId,
            );
          if (self?.id !== undefined) probe.selfId = self.id;
          return;
        }
        if (
          type === 'world.snapshot'
          && payload.players?.some(
            (player) => player.id === probe.selfId,
          )
        ) {
          probe.snapshots += 1;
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
      document.querySelector('#hudWorldName')?.textContent?.trim()
        === '辽野之国'
      && loading?.hidden === true
      && error?.hidden === true
      && Boolean(movement)
      && movement.terrainCollisionUsable === true
      && movement.grounded === true
      && Number.isFinite(movement.z)
      && window.__w035Probe?.selfId !== null
      && terrainDraw?.drawn > 0
      && terrainDraw?.desired > 0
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
    const movement = canvas?.__gayaxMovementState ?? null;
    return {
      movement: movement ? {
        at: movement.at,
        x: movement.x,
        y: movement.y,
        predictedX: movement.predictedX,
        predictedY: movement.predictedY,
        authoritativeX: movement.authoritativeX,
        authoritativeY: movement.authoritativeY,
        z: movement.z,
        grounded: movement.grounded,
        terrainCollisionUsable: movement.terrainCollisionUsable,
        jumpPrediction: movement.jumpPrediction ? {
          z: movement.jumpPrediction.z,
          grounded: movement.jumpPrediction.grounded,
          source: movement.jumpPrediction.source,
          authoritySeq: movement.jumpPrediction.authoritySeq,
        } : null,
      } : null,
      camera: canvas?.__gayaxCameraState ?? assets.camera ?? null,
      terrainDraw: assets.scheduler?.terrainDraw ?? null,
      probe: {
        frames: window.__w035Probe.frames.slice(-120),
        snapshots: window.__w035Probe.snapshots,
        selfId: window.__w035Probe.selfId,
      },
    };
  });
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

export async function runRfW035BrowserWitness() {
  const runtime = await createRuntime();
  let browser = null;
  let context = null;
  let diagnostics = null;
  let serverErrors = [];
  try {
    const identity = await createIdentity(
      runtime.app,
      runtime.baseUrl,
      runtime,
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
    const browserVersion = browser.version();
    context = await browser.newContext({
      viewport: {
        width: RF_W035_VIEWPORT.width,
        height: RF_W035_VIEWPORT.height,
      },
      deviceScaleFactor: RF_W035_VIEWPORT.deviceScaleFactor,
    });
    await context.addInitScript(initBrowserWitness, identity.token);
    const page = await context.newPage();
    diagnostics = attachPageDiagnostics(page);
    await page.goto(runtime.baseUrl, { waitUntil: 'networkidle' });
    await page.locator('#lobbyView').waitFor({
      state: 'visible',
      timeout: 30_000,
    });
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
    const snapshot = await readPageSnapshot(page);
    const screenshotBuffer = await page.screenshot({
      type: 'png',
      fullPage: false,
      animations: 'disabled',
    });
    const screenshot = analyzeRfW035Screenshot(screenshotBuffer);
    const world = WORLDS.get('299');
    const terrain = world.terrain;
    const support = resolveBaseOnlySupportState(
      world,
      RF_W035_SLOPE_WITNESS.x,
      RF_W035_SLOPE_WITNESS.y,
      RF_W035_SLOPE_WITNESS.expectedGround,
      JUMP_PHYSICS_DEFAULTS,
    );
    const compactDiagnostics = snapshotDiagnostics(diagnostics);
    serverErrors = [...runtime.serverErrors];
    const movement = snapshot.movement;
    const observedGround = Number(
      movement?.jumpPrediction?.z ?? movement?.z,
    );
    const groundError = Number.isFinite(observedGround)
      ? Math.abs(observedGround - RF_W035_SLOPE_WITNESS.expectedGround)
      : null;
    const lastFrame = snapshot.probe.frames.at(-1) ?? null;
    const checks = {
      fixturePositionMatchesTarget: Boolean(
        movement
        && near(movement.predictedX, identity.target.x, 0.01)
        && near(movement.predictedY, identity.target.y, 0.01),
      ),
      initialGroundMatchesCode2Support:
        groundError !== null && groundError <= 0.1,
      code2BaseOnlyResolved:
        support.returnCode === 2
        && support.usedCode2 === true
        && support.appliedAuxiliaryOrCollision === false
        && near(support.ground, RF_W035_SLOPE_WITNESS.expectedGround, 1e-9),
      isolatedMovementContracts:
        support.state?.appliedToMovement === false
        && ORIGINAL_HORIZONTAL_SWEEP_APPLIED_TO_MOVEMENT === false
        && ORIGINAL_HORIZONTAL_SWEEP_CAPABILITY
          .authoritativeBlockingApplied === false,
      collisionSnapshotUsable:
        movement?.terrainCollisionUsable === true,
      rendererTerrainDrawObserved:
        terrainDrawObserved(snapshot.terrainDraw),
      runtimeFramesObserved:
        snapshot.probe.frames.length >= 2
        && snapshot.probe.snapshots >= 1,
      runtimeFrameGrounded:
        lastFrame?.grounded === true
        && lastFrame?.terrainCollisionUsable === true,
      screenshotMatchesViewport:
        screenshot.width === RF_W035_VIEWPORT.width
        && screenshot.height === RF_W035_VIEWPORT.height,
      screenshotNonSolid: screenshot.nonSolid === true,
      diagnosticsClean: diagnosticsAreClean(compactDiagnostics),
      serverErrorsZero: serverErrors.length === 0,
    };
    checks.allPassed = Object.values(checks).every(Boolean);
    const checksSummary = {
      scenarioPassed: checks.allPassed,
      diagnosticsClean: checks.diagnosticsClean,
      serverErrorsZero: checks.serverErrorsZero,
    };
    checksSummary.allChecksPassed =
      Object.values(checksSummary).every(Boolean);
    const witness = {
      schema: RF_W035_BROWSER_SCHEMA,
      generatedAt: RF_W035_GENERATED_AT,
      workItem: RF_W035_WORK_ITEM,
      issue: RF_W035_ISSUE,
      status: RF_W035_STATUS,
      preMappedRelease: { ...RF_W035_PRE_MAPPING },
      viewport: { ...RF_W035_VIEWPORT },
      browser: {
        product: 'Google Chrome',
        version: browserVersion,
        headless: true,
        renderingPath: 'swiftshader-webgl',
      },
      worldId: '299',
      zoneName: world.name,
      fixture: {
        mode: 'isolated-memory-db-position-fixture',
        target: {
          x: identity.target.x,
          y: identity.target.y,
          expectedGround:
            identity.target.expectedGround,
        },
        snapshotQuantizationTolerance: 0.01,
      },
      scenario: {
        id: RF_W035_BROWSER_SCENARIO_ID,
        movement: stableValue(movement),
        camera: stableValue(snapshot.camera),
        terrainDraw: stableValue(snapshot.terrainDraw),
        trace: {
          frameCount: snapshot.probe.frames.length,
          snapshots: snapshot.probe.snapshots,
          lastFrame: stableValue(lastFrame),
        },
        observedGround,
        expectedGround:
          RF_W035_SLOPE_WITNESS.expectedGround,
        groundError,
        support: {
          source: support.source,
          returnCode: support.returnCode,
          usedCode2: support.usedCode2,
          ground: support.ground,
          appliedAuxiliaryOrCollision:
            support.appliedAuxiliaryOrCollision,
          stateAppliedToMovement:
            support.state?.appliedToMovement,
        },
        screenshot,
        diagnostics: compactDiagnostics,
        serverErrors,
        checks,
      },
      checks: checksSummary,
      completed: true,
    };
    return {
      browserWitness: witness,
      screenshotBuffer,
    };
  } finally {
    await context?.close().catch(() => {});
    await browser?.close().catch(() => {});
    await runtime.app.close().catch(() => {});
  }
}

function artifactTable(report, manifest) {
  const rows = [
    '| 文件 | 字节 | 行数 | SHA-256 |',
    '| --- | ---: | ---: | --- |',
  ];
  for (const record of manifest.files) {
    if (record.path === REPORT_MARKDOWN || record.path === MANIFEST_JSON) {
      continue;
    }
    const lines = record.lines === null
      ? 'binary'
      : String(record.lines);
    rows.push(
      `| \`${record.path}\` | ${record.bytes} | ${lines} `
      + `| \`${record.sha256}\` |`,
    );
  }
  return rows.join('\n');
}

function buildRfW035Markdown(
  report,
  supportMatrix,
  sweepEvidence,
  browserWitness,
  manifest,
) {
  const zoneRows = supportMatrix.zones.map((zone) => {
    if (!zone.terrainAvailable) {
      return (
        `| \`${zone.zoneId}\` ${zone.name} | `
        + `${zone.category} | explicit-missing | n/a | n/a | `
        + `${zone.resolved.reason} |`
      );
    }
    return (
      `| \`${zone.zoneId}\` ${zone.name} | `
      + `${zone.category} | \`${zone.witness.xWorld},${zone.witness.yWorld}\` `
      + `| \`${zone.resolved.returnCode}\` | `
      + `\`${zone.resolved.baseHeightWorld}\` | `
      + `\`${zone.resolved.heightSource}\` |`
    );
  });
  const scenario = browserWitness.scenario;
  const residualRows = report.residualLedger.map((entry) => (
    `| \`${entry.id}\` | \`${entry.area}\` | \`${entry.status}\` | `
    + `${entry.requirement} |`
  ));
  return [
    '# RF-W035 支撑状态机与三探针水平扫掠第二切片',
    '',
    `- Schema：\`${report.schema}\``,
    `- Work Item：\`${report.workItem}\` / Issue \`${report.issue}\``,
    `- Status：\`${report.status}\``,
    `- Generated At：\`${report.generatedAt}\``,
    '',
    '## 结论摘要',
    '',
    `17 Active Zone 中 **${report.summary.presentTerrainZones}** 个`
    + `真实地形全部经 20:1 转换返回支撑码 \`2\`，`
    + `**${report.summary.missingTerrainZones}** 个缺失区保持显式`
    + ` \`terrain-unavailable\`。`,
    '',
    `支撑纯契约 **${report.summary.supportFixturesPassed}/`
    + `${report.summary.supportFixtures}**、三探针扫掠纯契约 **`
    + `${report.summary.sweepFixturesPassed}/`
    + `${report.summary.sweepFixtures}**、`
    + `base-only code 2 跳跃接线门禁 `
    + `**${report.summary.jumpIntegrationPassed ? 'PASS' : 'FAIL'}**。`,
    '',
    `fresh headless Chromium 场景 **${report.summary.browserWitnesses}** 个，`
    + `截图 **${report.summary.screenshots}** 张，`
    + `console/page/request/response/server 错误均为 \`0\`。`,
    '',
    '所有支撑与三探针结果均保持 `appliedToMovement=false`、'
    + '`authoritativeBlockingApplied=false`；本轮不宣称原版动态碰撞等价。',
    '',
    '## 原版锚点',
    '',
    `- \`${supportMatrix.original.clientBinary.relativePath}\`：`
    + `${supportMatrix.original.clientBinary.bytes} B，`
    + `\`${supportMatrix.original.clientBinary.sha256}\`。`,
    '- `FUN_004a41f0`：`referenceZ=z+R`、`f→w` 回退、'
    + '哨兵 `-10000`/抬升 `+200`、`±500` 空间窗与 `10000` 默认距离、'
    + '降高 `0.5/0.65/0.8`、返回码 `0..5`、仅返回码 `5` 暴露附着。',
    '- `FUN_004a36e0/FUN_004a40c0`：零位移早退、最小 `100` 采样、'
    + '起点 `+50`、`(M*unit)*manager30*0.5` 三探针、'
    + '`minDist-100` 安全停靠、非对称侧滑、仅主根 guard 与 propagate 恢复。',
    '',
    '## 17 Active Zone 支撑矩阵',
    '',
    '| Zone / 名称 | 类别 | 码 2 证人 (x,y) | 返回码 | 基础高度 | 高度源 |',
    '| ---: | --- | --- | ---: | ---: | --- |',
    ...zoneRows,
    '',
    '缺失区为 `120/220/320/520`；`f/w` 仅记录为第一/第二辅助面，'
    + '不命名为水或桥。',
    '',
    '## 纯契约证据',
    '',
    `- 支撑返回码覆盖：\`${report.summary.returnCodesCovered.join(',')}\`。`,
    '- 关键分支：base 码 `2`、无候选码 `0`、主根码 `3`、第一辅助面码 `4`、'
    + '第二辅助面回退码 `1`、严格次根覆盖码 `5`、'
    + '哨兵预检命中/还原、±500 空间窗、padding `100` 与 propagate 恢复。',
    '- 扫掠关键分支：epsilon 清零、最小 `100`、行主序三探针、'
    + 'float32 偏移次序、主/次距离规则、完整位移、停靠边界、'
    + '非对称侧滑、并列不动、guard 命中、`20*dt*(M*unit)`、'
    + '预检阻挡/跳过、异常恢复与仅截断正超限 `dt`。',
    '',
    '## Fresh Chromium 证人',
    '',
    `| 场景 | Zone | 视野 | 目标 | 地面误差 | 截图 | 诊断 |`,
    '| --- | ---: | --- | --- | ---: | --- | --- |',
    `| \`${scenario.id}\` | \`${browserWitness.worldId}\` | `
    + `${browserWitness.viewport.width}×${browserWitness.viewport.height} `
    + `| \`(${browserWitness.fixture.target.x},`
    + `${browserWitness.fixture.target.y})\` | `
    + `\`${round(scenario.groundError, 9)}\` | `
    + `\`${scenario.screenshot.sha256}\` | clean |`,
    '',
    `浏览器观测地面 \`${scenario.observedGround}\`，`
    + `base-only code 2 期望 \`${scenario.expectedGround}\`；`
    + `截图 \`${scenario.screenshot.bytes}\` B、`
    + `\`${scenario.screenshot.uniqueColorCount}\` 色、非纯色。`,
    '',
    '## 残余台账',
    '',
    '| ID | 领域 | 状态 | 说明 |',
    '| --- | --- | --- | --- |',
    ...residualRows,
    '',
    '## Exact-set 产物',
    '',
    artifactTable(report, manifest),
    '',
    'Exact-set 共 **7** 个普通文件；下表列 **5** 个内容哈希，'
    + '`report.md` 与自排除的 `manifest.json` 不列自哈希。',
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w035-support-sweep.mjs',
    'node --check scripts/verify-rf-w035-support-sweep.mjs',
    'node --test --test-reporter=spec test/rf-w035-support-sweep-contract.test.js test/rf-w035-support-sweep-qa.test.js',
    'node scripts/qa-rf-w035-support-sweep.mjs --write',
    'node scripts/verify-rf-w035-support-sweep.mjs --verify',
    '```',
    '',
  ].join('\n');
}

export function buildRfW035ArtifactNames() {
  return [...ARTIFACT_NAMES];
}

export function buildRfW035Artifacts({
  supportMatrix,
  sweepEvidence,
  browserWitness,
  screenshotBuffer,
}) {
  assert.ok(Buffer.isBuffer(screenshotBuffer), 'screenshotBuffer 必须为 Buffer');
  const normalizedMatrix = stableValue(supportMatrix);
  const normalizedSweep = stableValue(sweepEvidence);
  const normalizedBrowser = stableValue(browserWitness);
  const screenshotAnalysis = analyzeRfW035Screenshot(screenshotBuffer);
  assert.equal(
    normalizedBrowser.scenario.screenshot.sha256,
    screenshotAnalysis.sha256,
    '浏览器证人截图 SHA-256 不一致',
  );
  assert.equal(
    normalizedBrowser.scenario.screenshot.bytes,
    screenshotAnalysis.bytes,
    '浏览器证人截图字节数不一致',
  );
  const supportMatrixJson = prettyJson(normalizedMatrix);
  const sweepEvidenceJson = prettyJson(normalizedSweep);
  const browserWitnessJson = prettyJson(normalizedBrowser);
  const preliminaryBuffers = new Map([
    [BROWSER_JSON, Buffer.from(browserWitnessJson)],
    [SUPPORT_MATRIX_JSON, Buffer.from(supportMatrixJson)],
    [SWEEP_EVIDENCE_JSON, Buffer.from(sweepEvidenceJson)],
    [SCREENSHOT_PNG, screenshotBuffer],
  ]);
  const checks = {
    supportMatrixPassed:
      normalizedMatrix.checks?.allPassed === true,
    sweepEvidencePassed:
      normalizedSweep.checks?.allPassed === true,
    browserWitnessPassed:
      normalizedBrowser.checks?.allChecksPassed === true,
    screenshotMatchesViewport:
      screenshotAnalysis.width === RF_W035_VIEWPORT.width
      && screenshotAnalysis.height === RF_W035_VIEWPORT.height,
    screenshotNonSolid: screenshotAnalysis.nonSolid === true,
    diagnosticsClean:
      normalizedBrowser.scenario?.checks?.diagnosticsClean === true,
    serverErrorsZero:
      normalizedBrowser.scenario?.checks?.serverErrorsZero === true,
  };
  checks.allChecksPassed = Object.values(checks).every(Boolean);
  const report = {
    schema: RF_W035_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    summary: {
      zones: normalizedMatrix.summary.zones,
      presentTerrainZones:
        normalizedMatrix.summary.presentTerrainZones,
      missingTerrainZones:
        normalizedMatrix.summary.missingTerrainZones,
      code2Witnesses: normalizedMatrix.summary.code2Witnesses,
      supportFixtures: normalizedSweep.summary.supportFixtures,
      supportFixturesPassed:
        normalizedSweep.summary.supportFixturesPassed,
      sweepFixtures: normalizedSweep.summary.sweepFixtures,
      sweepFixturesPassed:
        normalizedSweep.summary.sweepFixturesPassed,
      returnCodesCovered:
        normalizedSweep.summary.returnCodesCovered,
      jumpIntegrationPassed:
        normalizedSweep.summary.jumpIntegrationPassed,
      browserWitnesses: 1,
      screenshots: 1,
      diagnosticsClean: checks.diagnosticsClean,
      serverErrors: normalizedBrowser.scenario.serverErrors.length,
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      allChecksPassed: checks.allChecksPassed,
    },
    capabilities: {
      support: normalizedMatrix.capabilities.support,
      sweep: normalizedMatrix.capabilities.sweep,
      appliedToMovement: false,
      authoritativeBlockingApplied: false,
      serverJumpIntegration: 'base-only-code2-gate',
      clientUsesSupportContract: false,
      sharedSnapshotEquivalenceClaimed: false,
    },
    browser: {
      scenarioId: normalizedBrowser.scenario.id,
      worldId: normalizedBrowser.worldId,
      viewport: normalizedBrowser.viewport,
      target: normalizedBrowser.fixture.target,
      observedGround: normalizedBrowser.scenario.observedGround,
      expectedGround: normalizedBrowser.scenario.expectedGround,
      groundError: normalizedBrowser.scenario.groundError,
      screenshot: normalizedBrowser.scenario.screenshot,
      diagnostics:
        normalizedBrowser.scenario.diagnostics,
      serverErrors: normalizedBrowser.scenario.serverErrors,
    },
    residualLedger: RF_W035_RESIDUAL_LEDGER.map((entry) => ({
      ...entry,
    })),
    artifacts: {
      supportMatrix: SUPPORT_MATRIX_JSON,
      sweepEvidence: SWEEP_EVIDENCE_JSON,
      browserWitness: BROWSER_JSON,
      screenshot: SCREENSHOT_PNG,
    },
    checks,
  };
  const reportJson = prettyJson(report);
  const reportBuffer = Buffer.from(reportJson);
  preliminaryBuffers.set(REPORT_JSON, reportBuffer);
  const reportMarkdownPlaceholder = '';
  preliminaryBuffers.set(
    REPORT_MARKDOWN,
    Buffer.from(reportMarkdownPlaceholder),
  );
  const manifestFiles = [
    ...ARTIFACT_NAMES
      .filter((name) => name !== MANIFEST_JSON && name !== REPORT_MARKDOWN)
      .map((name) => fileRecord(name, preliminaryBuffers.get(name))),
  ];
  const reportMarkdown = buildRfW035Markdown(
    stableValue(report),
    normalizedMatrix,
    normalizedSweep,
    normalizedBrowser,
    {
      files: [
        ...manifestFiles,
        fileRecord(
          REPORT_MARKDOWN,
          Buffer.from(reportMarkdownPlaceholder),
        ),
      ],
    },
  );
  const reportMarkdownBuffer = Buffer.from(reportMarkdown);
  preliminaryBuffers.set(REPORT_MARKDOWN, reportMarkdownBuffer);
  const files = ARTIFACT_NAMES
    .filter((name) => name !== MANIFEST_JSON)
    .map((name) => fileRecord(name, preliminaryBuffers.get(name)));
  const manifest = {
    schema: RF_W035_MANIFEST_SCHEMA,
    generatedAt: RF_W035_GENERATED_AT,
    workItem: RF_W035_WORK_ITEM,
    issue: RF_W035_ISSUE,
    status: RF_W035_STATUS,
    preMappedRelease: { ...RF_W035_PRE_MAPPING },
    artifactContract: {
      expectedArtifactCount: ARTIFACT_NAMES.length,
      regularFilesOnly: true,
      reportSelfHashIncluded: false,
      selfExcluded: MANIFEST_JSON,
      browserEvidenceKind:
        'fresh-headless-chromium-zone299-support-code2-witness',
    },
    exactFileSet: [...ARTIFACT_NAMES],
    expectedArtifactCount: ARTIFACT_NAMES.length,
    files,
    summary: {
      ...report.summary,
    },
    repro: {
      write: 'node scripts/qa-rf-w035-support-sweep.mjs --write',
      verify: 'node scripts/verify-rf-w035-support-sweep.mjs --verify',
    },
  };
  const manifestJson = prettyJson(manifest);
  preliminaryBuffers.set(MANIFEST_JSON, Buffer.from(manifestJson));
  return {
    report,
    manifest,
    reportJson,
    reportMarkdown,
    manifestJson,
    buffers: Object.fromEntries(
      ARTIFACT_NAMES.map((name) => [
        name,
        preliminaryBuffers.get(name),
      ]),
    ),
  };
}

export function parseRfW035Args(argv) {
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
    '用法：node scripts/qa-rf-w035-support-sweep.mjs [--write|--verify|--help]',
    '',
    '  --write   生成 17 Zone 支撑矩阵、纯契约扫掠证据与 fresh Chromium 证人',
    '  --verify  通过独立 verifier 只读回读 7 文件 exact-set',
    '  --help    显示帮助',
    '',
    '无参数等价于 --verify。',
    '',
  ].join('\n');
}

function assertOutputDirectoryWritable() {
  if (!fs.existsSync(outputDirectory)) return;
  const directoryStat = fs.lstatSync(outputDirectory);
  if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory()) {
    throw new Error('输出路径不是普通目录');
  }
  const expected = new Set(ARTIFACT_NAMES);
  for (const entry of fs.readdirSync(outputDirectory, {
    withFileTypes: true,
  })) {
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
  const supportMatrix = buildRfW035SupportMatrix();
  const sweepEvidence = buildRfW035SweepEvidence();
  const {
    browserWitness,
    screenshotBuffer,
  } = await runRfW035BrowserWitness();
  const artifacts = buildRfW035Artifacts({
    supportMatrix,
    sweepEvidence,
    browserWitness,
    screenshotBuffer,
  });
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const relativePath of ARTIFACT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, relativePath),
      artifacts.buffers[relativePath],
    );
  }
  const { verifyRfW035ArtifactDirectory } = await import(
    './verify-rf-w035-support-sweep.mjs'
  );
  const mismatches = verifyRfW035ArtifactDirectory(outputDirectory);
  if (mismatches.length > 0) {
    throw new Error(`写入后独立回读失败：${JSON.stringify(mismatches)}`);
  }
  process.stdout.write([
    '[rf-w035] written',
    `zones=${artifacts.report.summary.zones}`,
    `present=${artifacts.report.summary.presentTerrainZones}`,
    `missing=${artifacts.report.summary.missingTerrainZones}`,
    `supportFixtures=${artifacts.report.summary.supportFixturesPassed}/${artifacts.report.summary.supportFixtures}`,
    `sweepFixtures=${artifacts.report.summary.sweepFixturesPassed}/${artifacts.report.summary.sweepFixtures}`,
    `allChecksPassed=${artifacts.report.summary.allChecksPassed}`,
    `diagnosticsClean=${artifacts.report.summary.diagnosticsClean}`,
    `exactFiles=${Object.keys(artifacts.buffers).length}`,
    `manifest.sha256=${sha256(artifacts.buffers[MANIFEST_JSON])}`,
    '',
  ].join('\n'));
  if (!artifacts.report.summary.allChecksPassed) {
    throw new Error('RF-W035 运行门禁存在失败项；证据已写入供审查');
  }
}

async function main() {
  let options;
  try {
    options = parseRfW035Args(process.argv.slice(2));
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
  const { verifyRfW035ArtifactDirectory } = await import(
    './verify-rf-w035-support-sweep.mjs'
  );
  const mismatches = verifyRfW035ArtifactDirectory(outputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`只读回读失败：${JSON.stringify(mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, MANIFEST_JSON),
  );
  process.stdout.write([
    '[qa-rf-w035-support-sweep] readback-match',
    'mismatches=0',
    `manifest.sha256=${sha256(manifestBuffer)}`,
    '',
  ].join('\n'));
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W035 支撑扫掠 QA 失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
