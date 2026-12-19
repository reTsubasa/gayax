#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'file:///C:/Users/hyc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs';

import { createZoneMobRuntime } from '../src/mob-runtime.js';
import {
  RF_W027_RUNTIME_NOW_MS,
  RF_W027_RUNTIME_SEED_BASE,
  buildRfW027AttributionReport,
  createRfW027Random,
} from '../src/scene-grounding-attribution-qa.js';
import { createApplication } from '../src/server.js';
import { getTerrain } from '../src/terrain.js';
import { getTerrainHeightSampler } from '../src/terrain-height.js';
import { WORLDS } from '../src/worlds.js';

export const RF_W029_SCHEMA = 'gayax-rf-w029-grounding-browser-probe-v1';
export const RF_W029_MANIFEST_SCHEMA =
  'gayax-rf-w029-grounding-browser-artifact-manifest-v1';
export const RF_W029_WORK_ITEM = 'RF-W029';
export const RF_W029_ISSUE = '#99';
export const RF_W029_GENERATED_AT = '2026-12-19T00:00:00.000Z';
export const RF_W029_FIXED_WALL_MS = Date.UTC(2026, 11, 19, 0, 0, 0);
export const RF_W029_PRE_MAPPING = Object.freeze({
  version: 'v0.4.2',
  changeId: 'V042-01',
  note: '主 Agent 已归档到 v0.4.2；公共映射由发布记录统一维护',
});
export const RF_W029_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W029_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W029_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0005,
  pitch: 0.0005,
  distance: 0.01,
});
export const RF_W029_LAND_DELTA_TOLERANCE = 0.5;
export const RF_W029_TABLE_DELTA_TOLERANCE = 0.05;

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'rf-w029-grounding-browser-probe',
);
const REPORT_JSON = 'report.json';
const REPORT_MARKDOWN = 'report.md';
const MANIFEST_JSON = 'manifest.json';
const MIME_PREFIX_ENVIRONMENT_MESH = '/api/environment-assets/meshes/';
const MIME_PREFIX_ENVIRONMENT_TEXTURE = '/api/environment-assets/textures/';
const MIME_PREFIX_CLIENT_DETAIL = '/api/client-detail/assets/';
const SCREENSHOT_REQUIRED_SUFFIX = '.png';
const MINIMUM_SCREENSHOT_BYTES = 50_000;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

export function cameraYawTowardPoint(from, target) {
  const dx = Number(target.x) - Number(from.x);
  const dy = Number(target.y) - Number(from.y);
  if (![dx, dy].every(Number.isFinite)) {
    throw new TypeError('相机目标坐标必须是有限数值');
  }
  if (Math.hypot(dx, dy) <= 0.001) return 0;
  return normalizeAngle(Math.atan2(-dx, -dy));
}

export function buildCameraInputPlan(
  currentCamera,
  desiredCamera,
  viewport = RF_W029_VIEWPORT,
) {
  const currentYaw = Number(currentCamera?.yaw);
  const currentPitch = Number(currentCamera?.pitch);
  const currentDistance = Number(currentCamera?.distance);
  const desiredYaw = Number(desiredCamera?.yaw);
  const desiredPitch = Number(desiredCamera?.pitch);
  const desiredDistance = Number(desiredCamera?.distance);
  if (
    ![currentYaw, currentPitch, currentDistance].every(Number.isFinite)
    || ![desiredYaw, desiredPitch, desiredDistance].every(Number.isFinite)
  ) {
    throw new TypeError('相机输入计划需要六个有限数值');
  }
  const width = Number(viewport.width);
  const height = Number(viewport.height);
  const startX = Math.round(width * 0.5);
  const startY = Math.round(height * 0.5);
  const deltaYaw = normalizeAngle(desiredYaw - currentYaw);
  const deltaPitch = desiredPitch - currentPitch;
  const endX = Number((startX - deltaYaw / 0.005).toFixed(3));
  const endY = Number((startY + deltaPitch / 0.004).toFixed(3));
  if (
    endX < 12
    || endX > width - 12
    || endY < 12
    || endY > height - 12
  ) {
    throw new RangeError(
      `固定相机手势超出视口：(${endX}, ${endY})`,
    );
  }
  const wheelDeltaY = desiredDistance > 0 && currentDistance > 0
    ? Math.log(desiredDistance / currentDistance) / 0.0012
    : 0;
  return {
    drag: {
      button: 'right',
      startX,
      startY,
      endX,
      endY,
    },
    wheel: {
      x: startX,
      y: startY,
      deltaY: Number(wheelDeltaY.toFixed(6)),
    },
    expected: {
      yaw: normalizeAngle(desiredYaw),
      pitch: desiredPitch,
      distance: desiredDistance,
    },
  };
}

function finiteNumber(value, fallback = null) {
  if (value === null || value === undefined || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(number * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNullable(value, digits = 4) {
  const number = finiteNumber(value);
  return number === null ? null : round(number, digits);
}

function roundPoint(point, digits = 4) {
  if (!Array.isArray(point)) return null;
  return point.map((value) => roundNullable(value, digits));
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function lineCount(text) {
  if (text.length === 0) return 0;
  const newlines = text.split('\n').length - 1;
  return text.endsWith('\n') ? newlines : newlines + 1;
}

function pngDimensions(buffer) {
  if (
    !Buffer.isBuffer(buffer)
    || buffer.length < 24
    || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)
    || buffer.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    return null;
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function createDeterministicZoneRandom(zoneId) {
  const seed = (RF_W027_RUNTIME_SEED_BASE ^ Number(zoneId)) >>> 0;
  return {
    seed,
    random: createRfW027Random(seed),
  };
}

function zoneRuntimeTargets(zoneId, entityIds) {
  const { seed, random } = createDeterministicZoneRandom(zoneId);
  const runtime = createZoneMobRuntime(zoneId, {
    random,
    now: () => RF_W027_RUNTIME_NOW_MS,
    strictSpawnLayout: false,
  });
  const terrain = getTerrain(zoneId);
  const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
  return {
    seed,
    targets: Object.fromEntries(entityIds.map((entityId) => {
      const entity = runtime.getEntity(entityId);
      assert.ok(entity, `Zone ${zoneId} 缺少运行态目标 ${entityId}`);
      const sampled = sampler?.sample(entity.x, entity.y);
      return [entityId, {
        entityId,
        spawnGroupId: entity.spawnGroupId,
        mobId: entity.mobId,
        x: round(entity.x),
        y: round(entity.y),
        z: round(entity.z),
        terrainZ: round(
          finiteNumber(entity.terrainZ, finiteNumber(sampled?.z)),
        ),
        resolutionReason: entity.resolutionReason
          ?? entity.zResolution?.reason
          ?? null,
        sourceTableZ: roundNullable(entity.sourceTableZ),
        sourceTableRadius: roundNullable(entity.sourceTableRadius),
        presentationX: roundNullable(entity.presentationX),
        presentationY: roundNullable(entity.presentationY),
      }];
    })),
  };
}

function sceneRecordMap(world) {
  const records = [
    ...(world?.environmentScene?.records ?? []),
    ...(world?.vegetationScene?.records ?? []),
    ...(world?.scatterScene?.records ?? []),
  ];
  return new Map(records.map((record) => [record.instanceId, record]));
}

function compactSceneRecord(record) {
  return {
    instanceId: record.instanceId,
    assetId: record.assetId,
    kind: record.kind,
    sourceZoneId: record.sourceZoneId ?? null,
    sourceFile: record.sourceFile ?? null,
    x: roundNullable(record.x),
    y: roundNullable(record.y),
    yawRadians: roundNullable(record.yawRadians),
    scale: roundNullable(record.scale),
    elevationWorld: roundNullable(record.elevationWorld),
    placementPolicy: record.kind === 'building' || record.kind?.startsWith?.('group')
      ? 'source-elevation-authoritative'
      : 'terrain-anchored-origin',
  };
}

function requireW027Candidate(map, key, label) {
  const value = map.get(key);
  assert.ok(value, `RF-W027 缺少 ${label} ${key}`);
  return value;
}

function buildOverlapTarget(zoneId, pairId, w027Report, worlds) {
  const candidate = requireW027Candidate(
    new Map(
      w027Report.environment.boundsOverlap.candidates.map((entry) => [
        entry.pairId,
        entry,
      ]),
    ),
    pairId,
    'AABB overlap',
  );
  const world = worlds.get(zoneId);
  assert.ok(world, `缺少 Zone ${zoneId}`);
  const records = sceneRecordMap(world);
  const left = records.get(candidate.left.instanceId);
  const right = records.get(candidate.right.instanceId);
  assert.ok(left && right, `AABB pair ${pairId} 缺少源记录`);
  return {
    kind: 'bounds-overlap',
    pairId,
    assetIds: [left.assetId, right.assetId],
    instanceIds: [left.instanceId, right.instanceId],
    lookAt: {
      x: round((left.x + right.x) / 2),
      y: round((left.y + right.y) / 2),
    },
    overlapWorld: {
      x: roundNullable(candidate.overlap.x),
      y: roundNullable(candidate.overlap.y),
      z: roundNullable(candidate.overlap.z),
      maxAxis: candidate.overlap.maxAxis ?? null,
      maxExtent: roundNullable(candidate.overlap.maxExtent),
      volume: roundNullable(candidate.overlap.volume),
    },
    sources: [compactSceneRecord(left), compactSceneRecord(right)],
    w027: {
      attributionCode: candidate.attributionCode,
      disposition: candidate.disposition,
      evidenceGrade: candidate.evidenceGrade,
    },
  };
}

function buildBridgeTarget(zoneId, instanceId, w027Report, worlds) {
  const candidate = requireW027Candidate(
    new Map(
      w027Report.environment.bridge.candidates.map((entry) => [
        entry.instanceId,
        entry,
      ]),
    ),
    instanceId,
    'bridge candidate',
  );
  const record = sceneRecordMap(worlds.get(zoneId)).get(instanceId);
  assert.ok(record, `bridge ${instanceId} 缺少源记录`);
  return {
    kind: 'bridge',
    instanceId,
    assetIds: [candidate.assetId],
    instanceIds: [instanceId],
    lookAt: {
      x: roundNullable(candidate.x),
      y: roundNullable(candidate.y),
    },
    bridgeGeometry: {
      placementPolicy: candidate.placementPolicy,
      originTerrainZ: roundNullable(candidate.geometry?.originTerrainZ),
      placementBaseY: roundNullable(candidate.geometry?.placementBaseY),
      elevationWorld: roundNullable(candidate.geometry?.elevationWorld),
      supportBandMinY: roundNullable(candidate.geometry?.supportBandMinY),
      supportBandMaxY: roundNullable(candidate.geometry?.supportBandMaxY),
      meshTerrainGapMin: roundNullable(candidate.geometry?.meshTerrainGapMin),
      meshTerrainGapMax: roundNullable(candidate.geometry?.meshTerrainGapMax),
      worldBoundsYMin: roundNullable(candidate.geometry?.worldBoundsYMin),
      worldBoundsYMax: roundNullable(candidate.geometry?.worldBoundsYMax),
    },
    sources: [compactSceneRecord(record)],
    w027: {
      attributionCode: candidate.attributionCode,
      disposition: candidate.disposition,
      evidenceGrade: candidate.evidenceGrade,
    },
  };
}

function buildNpcTarget(zoneId, entityId, w027Report, runtimeTargets) {
  const runtime = runtimeTargets.get(zoneId)?.targets?.[entityId];
  assert.ok(runtime, `缺少运行态 NPC 目标 ${entityId}`);
  const candidate = w027Report.npcs.over10Attribution.candidates.find(
    (entry) => (
      String(entry.zoneId) === String(zoneId)
      && Number(entry.groupId) === Number(runtime.spawnGroupId)
    ),
  );
  assert.ok(candidate, `RF-W027 缺少 NPC 候选 ${entityId}`);
  return {
    kind: 'npc',
    entityId,
    spawnGroupId: runtime.spawnGroupId,
    mobId: runtime.mobId,
    assetIds: [],
    instanceIds: [],
    lookAt: { x: runtime.x, y: runtime.y },
    runtimeExpected: runtime,
    w027: {
      policy: candidate.policy,
      runtimeRule: candidate.runtimeRule,
      tableZ: roundNullable(candidate.tableZ),
      staticTerrainZ: roundNullable(candidate.terrainZ),
      staticDelta: roundNullable(candidate.delta),
      disposition: candidate.disposition,
      evidenceGrade: candidate.evidenceGrade,
    },
  };
}

function buildPatrolTarget(zoneId, patrolPathId, entityId, w027Report, runtimeTargets) {
  const runtime = runtimeTargets.get(zoneId)?.targets?.[entityId];
  assert.ok(runtime, `缺少运行态巡逻目标 ${entityId}`);
  const outlier = w027Report.patrols.outlierPaths.find(
    (entry) => (
      String(entry.zoneId) === String(zoneId)
      && Number(entry.patrolPathId) === Number(patrolPathId)
    ),
  );
  assert.ok(outlier, `RF-W027 缺少巡逻离群路径 ${zoneId}/${patrolPathId}`);
  return {
    kind: 'patrol',
    entityId,
    patrolPathId,
    spawnGroupId: runtime.spawnGroupId,
    mobId: runtime.mobId,
    assetIds: [],
    instanceIds: [],
    lookAt: { x: runtime.x, y: runtime.y },
    runtimeExpected: runtime,
    patrolNodes: outlier.nodes.map((node) => ({
      serial: node.serial,
      localX: roundNullable(node.localX),
      localY: roundNullable(node.localY),
      tableZ: roundNullable(node.tableZ),
      terrainZ: roundNullable(node.terrainZ),
      staticTerrainMinusTableZ: roundNullable(
        node.staticTerrainMinusTableZ,
      ),
      runtimeZ: roundNullable(
        outlier.runtimeProbe?.nodes?.find((probe) => (
          probe.serial === node.serial
        ))?.runtimeZ,
      ),
    })),
    w027: {
      attributionCode: outlier.attributionCode,
      disposition: outlier.disposition,
      evidenceGrade: outlier.evidenceGrade,
      staticOutlierSerials: outlier.staticOutlierSerials,
    },
  };
}

const PROBE_SPECS = Object.freeze([
  Object.freeze({
    id: 'zone199-spawn-building-overlap',
    zoneId: '199',
    title: 'Zone 199 出生点建筑 AABB 重叠候选',
    category: 'environment-aabb-overlap',
    targetType: 'overlap',
    targetKey: '199:z101:134|199:z101:139',
    observer: Object.freeze({ x: 1045, y: 13094.05 }),
    camera: Object.freeze({ pitch: 0.38, distance: 58 }),
    evidenceRefs: Object.freeze(['E70', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R01', 'RF-W027-R03']),
    requirement:
      '保留建筑源 pivot/elevation；对最大 AABB 重叠候选做真实浏览器固定取证，'
      + '不以投影重叠推断可见穿模。',
    acceptance:
      '目标建筑模型真实 GPU 绘制、摄像机与视口固定、截图及 SHA-256 可回读，'
      + '无浏览器/网络/服务端错误。',
  }),
  Object.freeze({
    id: 'zone199-bridge-ge-bridge05',
    zoneId: '199',
    title: 'Zone 199 bridge05 桥体与地形间隙候选',
    category: 'source-elevation-bridge',
    targetType: 'bridge',
    targetKey: '199:z101:414',
    observer: Object.freeze({ x: 4739.8, y: 13258.1 }),
    camera: Object.freeze({ pitch: 0.12, distance: 60 }),
    evidenceRefs: Object.freeze(['E70', 'E77', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R01', 'RF-W027-R07']),
    requirement:
      '按 E77 保留 bridge05 桥墩与桥体源变换，不把桥体强行贴地；固定相机记录'
      + '岩壁、桥体与地形的真实浏览器关系。',
    acceptance:
      'bridge05 实际 GPU 绘制、固定构图与哈希完整，结论保持原版语义未决，'
      + '不授权高度或 pivot 修改。',
  }),
  Object.freeze({
    id: 'zone199-npc-land-1991328',
    zoneId: '199',
    title: 'Zone 199 sampled-land NPC 接地分支',
    category: 'npc-sampled-land',
    targetType: 'npc',
    targetKey: 'mob:1991328',
    observerOffset: Object.freeze({ x: -30, y: 0 }),
    camera: Object.freeze({ pitch: 0.3, distance: 22 }),
    evidenceRefs: Object.freeze(['E70', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R04']),
    requirement:
      '验证 E70 sampled-land 分支在真实浏览器运行态按地形重算 Z，且不把'
      + '静态表 Z 差误判为运行态悬空。',
    acceptance:
      '浏览器 WebSocket 目标实体 resolutionReason 为 sampled-land-terrain-z，'
      + '|Z-terrainZ| 不超过 0.5，并保存固定截图与哈希。',
  }),
  Object.freeze({
    id: 'zone199-npc-radius-zero-1991158',
    zoneId: '199',
    title: 'Zone 199 radius-zero 最大表差 NPC 候选',
    category: 'npc-radius-zero',
    targetType: 'npc',
    targetKey: 'mob:1991158',
    observer: Object.freeze({ x: 6696, y: 11743 }),
    camera: Object.freeze({ pitch: 0.8, distance: 40 }),
    evidenceRefs: Object.freeze(['E70', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R04']),
    requirement:
      '固定记录 radius-zero NPC 在浏览器运行态保留表 Z 的事实；原版该分支的'
      + '可见语义未获原版截图或碰撞证据前保持 open。',
    acceptance:
      'WebSocket 目标实体 resolutionReason 为 radius-zero-table-z、Z 与 W027 '
      + '运行态探针一致，固定截图及哈希可回读，高度修改为 0。',
  }),
  Object.freeze({
    id: 'zone299-spawn-building-fence',
    zoneId: '299',
    title: 'Zone 299 出生点建筑与围栏交叠候选',
    category: 'environment-aabb-overlap',
    targetType: 'overlap',
    targetKey: '299:z201:185|299:z201:994',
    observer: Object.freeze({ x: 18864.85, y: 8199.85 }),
    camera: Object.freeze({ pitch: 0.38, distance: 58 }),
    evidenceRefs: Object.freeze(['E70', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R01', 'RF-W027-R03']),
    requirement:
      '固定观察 building-es-12buil 与 group-el-fence03 的 AABB 交叠候选；'
      + '截图只作为可见性复核材料，不替代三角面碰撞或原版渲染证据。',
    acceptance:
      '两类目标资产均实际 GPU 绘制，固定视口/相机与截图哈希闭环，'
      + '不宣称单帧截图已证明 1:1 或穿模责任。',
  }),
  Object.freeze({
    id: 'zone299-bridge-titanbridge02',
    zoneId: '299',
    title: 'Zone 299 titanbridge02 高桥候选',
    category: 'source-elevation-bridge',
    targetType: 'bridge',
    targetKey: '299:z201:48',
    observer: Object.freeze({ x: 19046.45, y: 7590.45 }),
    camera: Object.freeze({ pitch: 0.35, distance: 56 }),
    evidenceRefs: Object.freeze(['E70', 'E77', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R01', 'RF-W027-R07']),
    requirement:
      '从台地固定机位观察 titanbridge02 高出低地 300+ 单位的源高程关系，'
      + '保留桥体源 pivot/elevation，禁止凭截图直接改桥高。',
    acceptance:
      'titanbridge02 真实 GPU 绘制，固定相机、截图、哈希与网络诊断闭环；'
      + '原始碰撞和平台语义继续列为残余。',
  }),
  Object.freeze({
    id: 'zone599-patrol-5990310',
    zoneId: '599',
    title: 'Zone 599 巡逻路径 5990310 运行态候选',
    category: 'patrol-radius-zero-runtime',
    targetType: 'patrol',
    targetKey: 'mob:5990310',
    observerOffset: Object.freeze({ x: 0, y: 30 }),
    camera: Object.freeze({ pitch: 0.3, distance: 22 }),
    evidenceRefs: Object.freeze(['E70', 'E80', 'E131']),
    w027ResidualIds: Object.freeze(['RF-W027-R05']),
    requirement:
      '固定记录 5990310 的 radius-zero 运行态实体位置，并并列保留五个静态'
      + '巡逻节点的表 Z/地形 Z 差，等待原版巡逻更新与碰撞语义。',
    acceptance:
      '浏览器 WebSocket 目标实体保留 spawn-group 表 Z，五节点静态数据完整进入'
      + '报告，固定截图与哈希可回读。',
  }),
]);

export function buildRfW029ProbePlan({
  w027Report,
  worlds = WORLDS,
  runtimeTargets = new Map([
    ['199', zoneRuntimeTargets('199', ['mob:1991328', 'mob:1991158'])],
    ['599', zoneRuntimeTargets('599', ['mob:5990310'])],
  ]),
} = {}) {
  const report = w027Report ?? buildRfW027AttributionReport();
  assert.ok(report, '缺少 RF-W027 归因报告');
  return PROBE_SPECS.map((spec) => {
    let target;
    if (spec.targetType === 'overlap') {
      assert.equal(spec.zoneId, spec.targetKey.split(':')[0]);
      target = buildOverlapTarget(
        spec.zoneId,
        spec.targetKey,
        report,
        worlds,
      );
    } else if (spec.targetType === 'bridge') {
      target = buildBridgeTarget(
        spec.zoneId,
        spec.targetKey,
        report,
        worlds,
      );
    } else if (spec.targetType === 'npc') {
      target = buildNpcTarget(
        spec.zoneId,
        spec.targetKey,
        report,
        runtimeTargets,
      );
    } else if (spec.targetType === 'patrol') {
      target = buildPatrolTarget(
        spec.zoneId,
        5990310,
        spec.targetKey,
        report,
        runtimeTargets,
      );
    } else {
      throw new Error(`未知探针类型：${spec.targetType}`);
    }
    const observer = spec.observer ?? {
      x: round(target.lookAt.x + spec.observerOffset.x),
      y: round(target.lookAt.y + spec.observerOffset.y),
    };
    assert.ok(
      Number.isFinite(observer.x) && Number.isFinite(observer.y),
      `${spec.id} observer 无效`,
    );
    const terrain = getTerrain(spec.zoneId);
    const sampler = terrain ? getTerrainHeightSampler(terrain) : null;
    const observerTerrainZ = roundNullable(
      sampler?.sample(observer.x, observer.y)?.z,
    );
    const lookAtTerrainZ = roundNullable(
      sampler?.sample(target.lookAt.x, target.lookAt.y)?.z,
    );
    const yaw = cameraYawTowardPoint(observer, target.lookAt);
    return {
      id: spec.id,
      zoneId: spec.zoneId,
      title: spec.title,
      category: spec.category,
      evidenceRefs: [...spec.evidenceRefs],
      w027ResidualIds: [...spec.w027ResidualIds],
      requirement: spec.requirement,
      acceptance: spec.acceptance,
      observationFixture: {
        mode: 'isolated-memory-db-position-fixture',
        naturalTraversalClaimed: false,
        geometryModified: false,
        note:
          '仅在隔离内存服务中把测试角色定位到固定观察坐标；未修改地形、建筑、'
          + '桥体、NPC、pivot、Z 或碰撞数据。',
      },
      observer: {
        worldId: spec.zoneId,
        x: round(observer.x),
        y: round(observer.y),
        terrainZ: observerTerrainZ,
      },
      target: {
        ...target,
        lookAtTerrainZ,
      },
      cameraRequest: {
        yaw: round(yaw, 6),
        yawRadians: round(yaw, 6),
        pitch: spec.camera.pitch,
        distance: spec.camera.distance,
        viewport: { ...RF_W029_VIEWPORT },
      },
      screenshot: `${spec.id}.png`,
    };
  });
}

export function validateProbeState(probe, state, capture, diagnostics) {
  const failures = [];
  const expectedWorld = WORLDS.get(probe.zoneId);
  if (state.worldName !== expectedWorld?.name) {
    failures.push(`world-name:${state.worldName}:${expectedWorld?.name}`);
  }
  const camera = state.camera;
  const requested = probe.cameraRequest;
  if (!camera) {
    failures.push('camera-missing');
  } else {
    const yawError = Math.abs(
      normalizeAngle(camera.yaw - requested.yaw),
    );
    const pitchError = Math.abs(camera.pitch - requested.pitch);
    const distanceError = Math.abs(camera.distance - requested.distance);
    if (yawError > RF_W029_CAMERA_TOLERANCE.yaw) {
      failures.push(`camera-yaw-error:${yawError}`);
    }
    if (pitchError > RF_W029_CAMERA_TOLERANCE.pitch) {
      failures.push(`camera-pitch-error:${pitchError}`);
    }
    if (distanceError > RF_W029_CAMERA_TOLERANCE.distance) {
      failures.push(`camera-distance-error:${distanceError}`);
    }
  }
  const movement = state.movement;
  if (!movement) {
    failures.push('movement-missing');
  } else {
    const positionError = Math.hypot(
      movement.authoritativeX - probe.observer.x,
      movement.authoritativeY - probe.observer.y,
    );
    if (positionError > 0.5) {
      failures.push(`observer-position-error:${positionError}`);
    }
  }
  const environment = state.environment;
  if (
    !environment
    || environment.loading !== 0
    || Object.keys(environment.errors ?? {}).length > 0
  ) {
    failures.push('environment-not-ready');
  }
  for (const assetId of probe.target.assetIds) {
    const model = state.environmentModels?.[assetId];
    const drawn = Number(environment?.targetDrawn?.[assetId]) || 0;
    if (!model || model.status !== 'ready' || model.hasGpu !== true || model.error) {
      failures.push(`environment-model-not-ready:${assetId}`);
    }
    if (drawn <= 0) failures.push(`environment-not-drawn:${assetId}`);
  }
  if (
    state.render?.loading !== 0
    || state.render?.fallback !== 0
  ) {
    failures.push('character-render-not-settled');
  }
  if (
    state.baseMap?.textureReady !== true
    || state.clientDetail?.texturesReady !== true
  ) {
    failures.push('terrain-base-detail-not-ready');
  }
  if (diagnostics.consoleErrors.length > 0) {
    failures.push(`console-errors:${diagnostics.consoleErrors.length}`);
  }
  if (diagnostics.pageErrors.length > 0) {
    failures.push(`page-errors:${diagnostics.pageErrors.length}`);
  }
  if (diagnostics.requestFailures.length > 0) {
    failures.push(`request-failures:${diagnostics.requestFailures.length}`);
  }
  if (diagnostics.failedResponses.length > 0) {
    failures.push(`failed-responses:${diagnostics.failedResponses.length}`);
  }
  const targetEntityId = probe.target.entityId ?? null;
  const observedMob = targetEntityId
    ? capture.targetMobs?.[targetEntityId] ?? null
    : null;
  if (targetEntityId) {
    if (!observedMob) {
      failures.push(`target-mob-missing:${targetEntityId}`);
    } else {
      const expected = probe.target.runtimeExpected;
      if (String(observedMob.spawnGroupId) !== String(probe.target.spawnGroupId)) {
        failures.push('target-mob-group-mismatch');
      }
      if (
        probe.category === 'npc-sampled-land'
        && observedMob.resolutionReason !== 'sampled-land-terrain-z'
      ) {
        failures.push(`target-mob-reason:${observedMob.resolutionReason}`);
      }
      if (
        probe.category !== 'npc-sampled-land'
        && observedMob.resolutionReason !== 'radius-zero-table-z'
      ) {
        failures.push(`target-mob-reason:${observedMob.resolutionReason}`);
      }
      const xError = Math.abs(Number(observedMob.x) - expected.x);
      const yError = Math.abs(Number(observedMob.y) - expected.y);
      if (xError > 0.05 || yError > 0.05) {
        failures.push(`target-mob-xy-mismatch:${xError}/${yError}`);
      }
      if (probe.category === 'npc-sampled-land') {
        const delta = Math.abs(
          Number(observedMob.z) - Number(observedMob.terrainZ),
        );
        if (!Number.isFinite(delta) || delta > RF_W029_LAND_DELTA_TOLERANCE) {
          failures.push(`target-land-delta:${delta}`);
        }
      } else {
        const zError = Math.abs(Number(observedMob.z) - expected.z);
        if (!Number.isFinite(zError) || zError > RF_W029_TABLE_DELTA_TOLERANCE) {
          failures.push(`target-table-z-mismatch:${zError}`);
        }
        if (probe.category === 'npc-radius-zero') {
          const terrainDelta = Math.abs(
            Number(observedMob.z) - Number(observedMob.terrainZ),
          );
          if (!Number.isFinite(terrainDelta) || terrainDelta <= 10) {
            failures.push(`target-radius-zero-witness-too-small:${terrainDelta}`);
          }
        }
      }
    }
  }
  if (failures.length > 0) {
    throw new Error(
      `${probe.id} 取证校验失败：${failures.join(', ')}；`
      + `targetDrawn=${JSON.stringify(state.environment?.targetDrawn ?? {})}；`
      + `camera=${JSON.stringify(compactCamera(state.camera))}`,
    );
  }
}

export function classifyProbe(probe, observed) {
  if (probe.category === 'npc-sampled-land') {
    const mob = observed.targetMob;
    return {
      status: 'runtime-branch-conforms-browser-frame-captured',
      policyDisposition: 'sampled-land-runtime-terrain-z-conforms',
      visualDefectStatus: 'no-over10-delta-at-observed-entity',
      confirmedVisibleDefect: false,
      evidenceGrade: 'C-browser-frame-plus-A/B-runtime-contract',
      openReason:
        '单个 sampled-land 实体运行态共形；不替代全部 159 个静态 land 组和原版'
        + '完整渲染/碰撞证据。',
    };
  }
  if (
    probe.category === 'npc-radius-zero'
    || probe.category === 'patrol-radius-zero-runtime'
  ) {
    return {
      status: 'runtime-table-z-preserved-browser-frame-captured',
      policyDisposition: 'e70-radius-zero-table-z-branch-preserved',
      visualDefectStatus: 'open-original-semantics-not-proven-by-frame',
      confirmedVisibleDefect: false,
      evidenceGrade: 'C-browser-frame-plus-A/B-runtime-contract',
      openReason:
        '浏览器 WebSocket 与截图确认运行态保留表 Z；是否属于原版正确位置仍需'
        + '原版服务器/客户端运行态或碰撞证据，禁止据此改高度。',
    };
  }
  return {
    status: 'rule-preserved-browser-frame-captured',
    policyDisposition: probe.target.kind === 'bridge'
      ? 'e77-bridge-source-transform-preserved'
      : 'e70-source-elevation-pivot-preserved',
    visualDefectStatus: 'open-visual-arbitration-single-fixed-frame',
    confirmedVisibleDefect: false,
    evidenceGrade: 'C-browser-frame-screening-not-original-proof',
    openReason:
      '固定单帧可用于人工复核与后续像素比较，但不能替代原版同机位渲染、'
      + '三角面碰撞或平台语义证明；不授权任何高度、pivot 或碰撞修改。',
  };
}

function compactMob(mob) {
  return {
    id: mob.id,
    spawnGroupId: mob.spawnGroupId ?? null,
    mobId: mob.mobId ?? null,
    name: mob.name ?? null,
    level: mob.level ?? null,
    x: roundNullable(mob.x),
    y: roundNullable(mob.y),
    z: roundNullable(mob.z),
    resolvedZ: roundNullable(mob.resolvedZ),
    terrainZ: roundNullable(mob.terrainZ),
    resolutionReason: mob.resolutionReason ?? null,
    sampledWater: mob.sampledWater ?? null,
    sourceTableZ: roundNullable(mob.sourceTableZ),
    sourceTableRadius: roundNullable(mob.sourceTableRadius),
    presentationX: roundNullable(mob.presentationX),
    presentationY: roundNullable(mob.presentationY),
    model: mob.model ?? null,
    placementPolicy: mob.placementPolicy ?? null,
  };
}

function mergeSnapshotMob(existing, mob) {
  const merged = { ...(existing ?? {}) };
  const fieldMap = [
    ['spawnGroupId', 'spawnGroupId'],
    ['mobId', 'mobId'],
    ['name', 'name'],
    ['level', 'level'],
    ['x', 'x'],
    ['y', 'y'],
    ['z', 'z'],
    ['resolvedZ', 'resolvedZ'],
    ['terrainZ', 'terrainZ'],
    ['resolutionReason', 'resolutionReason'],
    ['sampledWater', 'sampledWater'],
    ['sourceTableZ', 'sourceTableZ'],
    ['sourceTableRadius', 'sourceTableRadius'],
    ['presentationX', 'presentationX'],
    ['presentationY', 'presentationY'],
    ['model', 'model'],
    ['placementPolicy', 'placementPolicy'],
  ];
  merged.id = mob.id;
  for (const [sourceKey, targetKey] of fieldMap) {
    if (!Object.hasOwn(mob, sourceKey)) continue;
    const value = mob[sourceKey];
    merged[targetKey] = typeof value === 'number'
      ? roundNullable(value)
      : value ?? null;
  }
  return merged;
}

function readWsPayload(event) {
  try {
    const raw = Buffer.isBuffer(event.payload)
      ? event.payload.toString('utf8')
      : String(event.payload ?? '');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function attachPageDiagnostics(page, targetMobIds) {
  const diagnostics = {
    consoleErrors: [],
    pageErrors: [],
    requestFailures: [],
    failedResponses: [],
    assetRequests: {
      environmentMeshes: 0,
      environmentTextures: 0,
      clientDetail: 0,
    },
    assetResponses: {
      environmentMeshes: 0,
      environmentTextures: 0,
      clientDetail: 0,
      non2xx: 0,
    },
  };
  const capture = {
    sessionReadyCount: 0,
    worldSnapshotCount: 0,
    sessionSelf: null,
    sessionWorld: null,
    sessionMobCount: 0,
    targetMobs: {},
  };
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => {
    diagnostics.pageErrors.push(error.message);
  });
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith(MIME_PREFIX_ENVIRONMENT_MESH)) {
      diagnostics.assetRequests.environmentMeshes += 1;
    } else if (pathname.startsWith(MIME_PREFIX_ENVIRONMENT_TEXTURE)) {
      diagnostics.assetRequests.environmentTextures += 1;
    } else if (pathname.startsWith(MIME_PREFIX_CLIENT_DETAIL)) {
      diagnostics.assetRequests.clientDetail += 1;
    }
  });
  page.on('requestfailed', (request) => {
    diagnostics.requestFailures.push(
      `${request.url()} ${request.failure()?.errorText || ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.startsWith(MIME_PREFIX_ENVIRONMENT_MESH)) {
      diagnostics.assetResponses.environmentMeshes += 1;
    } else if (pathname.startsWith(MIME_PREFIX_ENVIRONMENT_TEXTURE)) {
      diagnostics.assetResponses.environmentTextures += 1;
    } else if (pathname.startsWith(MIME_PREFIX_CLIENT_DETAIL)) {
      diagnostics.assetResponses.clientDetail += 1;
    }
    if (response.status() >= 400) {
      diagnostics.assetResponses.non2xx += 1;
      diagnostics.failedResponses.push({
        status: response.status(),
        pathname,
      });
    }
  });
  page.on('websocket', (socket) => {
    if (!socket.url().includes('/ws')) return;
    socket.on('framereceived', (event) => {
      const message = readWsPayload(event);
      if (!message || message.v !== 1) return;
      const payload = message.payload ?? {};
      if (message.type === 'session.ready') {
        capture.sessionReadyCount += 1;
        capture.sessionSelf = payload.self
          ? {
            id: payload.self.id,
            x: roundNullable(payload.self.x),
            y: roundNullable(payload.self.y),
            z: roundNullable(payload.self.z),
            moveSpeed: roundNullable(payload.self.moveSpeed),
          }
          : null;
        capture.sessionWorld = payload.world
          ? {
            id: payload.world.id,
            name: payload.world.name,
            width: payload.world.width,
            height: payload.world.height,
            spawn: payload.world.spawn,
          }
          : null;
        const mobs = Array.isArray(payload.mobs) ? payload.mobs : [];
        capture.sessionMobCount = mobs.length;
        for (const mob of mobs) {
          if (targetMobIds.has(String(mob.id))) {
            capture.targetMobs[String(mob.id)] = compactMob(mob);
          }
        }
      } else if (message.type === 'world.snapshot') {
        capture.worldSnapshotCount += 1;
        for (const mob of payload.mobs ?? []) {
          const id = String(mob.id);
          if (!targetMobIds.has(id)) continue;
          capture.targetMobs[id] = mergeSnapshotMob(
            capture.targetMobs[id],
            mob,
          );
        }
      }
    });
  });
  return { diagnostics, capture };
}

async function api(baseUrl, endpoint, { method = 'GET', token, body } = {}) {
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
      `${method} ${endpoint}: ${response.status} ${data.error?.code ?? 'UNKNOWN'}`,
    );
  }
  return data;
}

async function createFixedIdentity(app, baseUrl, probe, index) {
  const suffix = `${index + 1}`.padStart(2, '0');
  const registration = await api(baseUrl, '/api/register', {
    method: 'POST',
    body: {
      username: `rfw029z${probe.zoneId}p${suffix}`,
      displayName: `接地取证${suffix}`,
      password: 'RFW029-qa-2026!',
    },
  });
  const created = await api(baseUrl, '/api/characters', {
    method: 'POST',
    token: registration.token,
    body: {
      name: `接地观察${suffix}`,
      color: '#65d6c4',
      raceId: 1,
      classId: 1,
      genderId: 1,
      statAllocation: { STR: 30, DEX: 0, VIT: 0, MET: 0, CHA: 0 },
      starterVillageId: 'gerania-图本萨',
    },
  });
  const before = app.database.getCharacter(created.character.id);
  app.database.teleportCharacter(created.character.id, {
    worldId: probe.zoneId,
    x: probe.observer.x,
    y: probe.observer.y,
  });
  const after = app.database.getCharacter(created.character.id);
  assert.equal(after.worldId, probe.zoneId);
  assert.ok(Math.abs(after.x - probe.observer.x) < 0.01);
  assert.ok(Math.abs(after.y - probe.observer.y) < 0.01);
  return {
    token: registration.token,
    character: created.character,
    fixture: {
      before: {
        worldId: before.worldId,
        x: roundNullable(before.x),
        y: roundNullable(before.y),
      },
      after: {
        worldId: after.worldId,
        x: roundNullable(after.x),
        y: roundNullable(after.y),
      },
    },
  };
}

async function enterCharacter(page, baseUrl, identity, probe) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#lobbyView').waitFor({ state: 'visible', timeout: 30_000 });
  const card = page.locator('#characterList .character-card').filter({
    hasText: identity.character.name,
  }).first();
  await card.waitFor({ state: 'visible', timeout: 20_000 });
  await card.locator('.enter-button').click();
  await page.locator('#gameView').waitFor({ state: 'visible', timeout: 60_000 });
  await page.waitForFunction(({ zoneName }) => {
    const loading = document.querySelector('#gameLoading');
    const error = document.querySelector('#gameError');
    const errorText = error?.hidden === false
      ? document.querySelector('#gameErrorText')?.textContent?.trim() ?? ''
      : '';
    if (errorText) throw new Error(`进入 Zone ${zoneName} 失败：${errorText}`);
    const liveError = document.querySelector(
      '#gameError:not([hidden]) #gameErrorText',
    )?.textContent?.trim() ?? '';
    if (liveError) throw new Error(`进入 Zone ${zoneName} 失败：${liveError}`);
    return (
      document.querySelector('#hudWorldName')?.textContent?.trim() === zoneName
      && loading?.hidden === true
      && error?.hidden === true
      && Boolean(document.querySelector('#gameCanvas')?.dataset.characterAssets)
    );
  }, { zoneName: WORLDS.get(probe.zoneId).name }, {
    timeout: 120_000,
    polling: 250,
  });
}

async function readCamera(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#gameCanvas');
    if (!canvas) return null;
    if (canvas.__gayaxCameraState) return canvas.__gayaxCameraState;
    const assets = JSON.parse(canvas.dataset.characterAssets || '{}');
    return assets.camera ?? null;
  });
}

async function waitForCamera(page, desired, timeout = 15_000) {
  await page.waitForFunction(({ expected, tolerance }) => {
    const canvas = document.querySelector('#gameCanvas');
    const camera = canvas?.__gayaxCameraState
      ?? JSON.parse(canvas?.dataset.characterAssets || '{}').camera
      ?? null;
    if (!camera) return false;
    const normalize = (radians) => {
      const turn = Math.PI * 2;
      return ((radians % turn) + turn + Math.PI) % turn - Math.PI;
    };
    return (
      Math.abs(normalize(camera.yaw - expected.yaw)) <= tolerance.yaw
      && Math.abs(camera.pitch - expected.pitch) <= tolerance.pitch
      && Math.abs(camera.distance - expected.distance) <= tolerance.distance
    );
  }, { expected: desired, tolerance: RF_W029_CAMERA_TOLERANCE }, {
    timeout,
    polling: 50,
  });
}

async function applyFixedCamera(page, probe) {
  const current = await readCamera(page);
  assert.ok(current, `${probe.id} 初始相机不可读`);
  const plan = buildCameraInputPlan(
    current,
    probe.cameraRequest,
    RF_W029_VIEWPORT,
  );
  await page.mouse.move(plan.drag.startX, plan.drag.startY);
  await page.mouse.down({ button: plan.drag.button });
  await page.mouse.move(plan.drag.endX, plan.drag.endY, { steps: 1 });
  await page.mouse.up({ button: plan.drag.button });
  await page.waitForTimeout(120);
  const afterDrag = await readCamera(page);
  const yawError = Math.abs(
    normalizeAngle(afterDrag.yaw - plan.expected.yaw),
  );
  const pitchError = Math.abs(afterDrag.pitch - plan.expected.pitch);
  if (
    yawError > RF_W029_CAMERA_TOLERANCE.yaw
    || pitchError > RF_W029_CAMERA_TOLERANCE.pitch
  ) {
    throw new Error(
      `${probe.id} 鼠标拖拽相机未命中：yaw=${yawError}, pitch=${pitchError}`,
    );
  }
  const wheelPlan = buildCameraInputPlan(
    afterDrag,
    probe.cameraRequest,
    RF_W029_VIEWPORT,
  );
  await page.mouse.move(wheelPlan.wheel.x, wheelPlan.wheel.y);
  await page.mouse.wheel(0, wheelPlan.wheel.deltaY);
  await waitForCamera(page, wheelPlan.expected);
  return {
    initial: {
      yaw: roundNullable(current.yaw, 6),
      pitch: roundNullable(current.pitch, 6),
      distance: roundNullable(current.distance),
      target: roundPoint(current.target),
      eye: roundPoint(current.eye),
    },
    gesture: {
      drag: plan.drag,
      wheel: wheelPlan.wheel,
    },
  };
}

function environmentReadyExpression(probe) {
  return {
    zoneName: WORLDS.get(probe.zoneId).name,
    assetIds: probe.target.assetIds,
    minimumEnvironmentTotal: WORLDS.get(probe.zoneId).environmentScene?.records?.length ?? 1,
  };
}

async function waitForSceneAndTargets(page, probe) {
  await page.waitForFunction(({
    zoneName,
    assetIds,
    minimumEnvironmentTotal,
  }) => {
    const error = document.querySelector('#gameError');
    if (error?.hidden === false) {
      const message = document.querySelector('#gameErrorText')
        ?.textContent?.trim() ?? '未知场景加载错误';
      throw new Error(`进入 Zone ${zoneName} 失败：${message}`);
    }
    if (document.querySelector('#hudWorldName')?.textContent?.trim() !== zoneName) {
      return false;
    }
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const models = assets.environmentModels ?? {};
    const environment = assets.environment;
    const targetEnvironmentReady = assetIds.length === 0
      || (
        environment?.real > 0
        && assetIds.every((assetId) => (
          models[assetId]?.status === 'ready'
          && models[assetId]?.hasGpu === true
          && models[assetId]?.error === null
          && Number(environment?.byAsset?.[assetId]) > 0
        ))
      );
    return (
      environment?.total >= minimumEnvironmentTotal
      && environment?.loading === 0
      && Object.keys(environment?.errors ?? {}).length === 0
      && assets.vegetation?.loading === 0
      && assets.scatter?.loading === 0
      && assets.render?.loading === 0
      && assets.render?.fallback === 0
      && assets.baseMap?.textureReady === true
      && assets.clientDetail?.texturesReady === true
      && targetEnvironmentReady
    );
  }, environmentReadyExpression(probe), { timeout: 120_000, polling: 250 });
}

async function waitForTargetEntity(capture, entityId, timeout = 20_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (capture.targetMobs?.[entityId]) return capture.targetMobs[entityId];
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`WebSocket 未收到目标实体 ${entityId}`);
}

async function waitForNameplate(page, entityId, timeout = 6_000) {
  try {
    await page.locator(
      `.nameplate[data-actor-id="${entityId}"]:not([hidden])`,
    ).first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

async function readProbeState(page, probe) {
  return page.evaluate(({ targetAssetIds, targetEntityIds }) => {
    const canvas = document.querySelector('#gameCanvas');
    const assets = JSON.parse(canvas?.dataset.characterAssets || '{}');
    const byAsset = assets.environment?.byAsset ?? {};
    const models = assets.environmentModels ?? {};
    const targetModels = Object.fromEntries(targetAssetIds.map((assetId) => [
      assetId,
      models[assetId] ?? null,
    ]));
    const targetDrawn = Object.fromEntries(targetAssetIds.map((assetId) => [
      assetId,
      Number(byAsset[assetId]) || 0,
    ]));
    const nameplates = [];
    for (const element of document.querySelectorAll('.nameplate:not([hidden])')) {
      const actorId = element.dataset.actorId ?? null;
      if (!actorId || (targetEntityIds.length > 0 && !targetEntityIds.includes(actorId))) {
        continue;
      }
      const transform = element.style.transform || '';
      const match = /translate3d\(([-\d.]+)px,\s*([-\d.]+)px/.exec(transform);
      nameplates.push({
        actorId,
        name: element.querySelector('.nameplate-name')?.textContent?.trim() ?? '',
        meta: element.querySelector('.nameplate-meta')?.textContent?.trim() ?? '',
        className: element.className,
        x: match ? Number(match[1]) : null,
        y: match ? Number(match[2]) : null,
        transform,
      });
    }
    return {
      worldName: document.querySelector('#hudWorldName')?.textContent?.trim() ?? '',
      coords: document.querySelector('#hudCoords')?.textContent?.trim() ?? '',
      camera: canvas?.__gayaxCameraState
        ?? assets.camera
        ?? null,
      movement: canvas?.__gayaxMovementState ?? assets.movement ?? null,
      environment: assets.environment
        ? {
          total: assets.environment.total,
          real: assets.environment.real,
          loading: assets.environment.loading,
          culled: assets.environment.culled,
          drawCalls: assets.environment.drawCalls,
          alphaBlendInstances: assets.environment.alphaBlendInstances,
          errors: assets.environment.errors ?? {},
          targetDrawn,
        }
        : null,
      environmentModels: targetModels,
      vegetation: assets.vegetation
        ? {
          total: assets.vegetation.total,
          real: assets.vegetation.real,
          loading: assets.vegetation.loading,
          errors: assets.vegetation.errors ?? {},
        }
        : null,
      scatter: assets.scatter
        ? {
          total: assets.scatter.total,
          real: assets.scatter.real,
          loading: assets.scatter.loading,
          errors: assets.scatter.errors ?? {},
        }
        : null,
      render: assets.render ?? null,
      baseMap: assets.baseMap
        ? {
          textureReady: assets.baseMap.textureReady,
          uploadedLayerCount: assets.baseMap.uploadedLayerCount,
        }
        : null,
      clientDetail: assets.clientDetail
        ? {
          status: assets.clientDetail.status,
          texturesReady: assets.clientDetail.texturesReady,
          uploadedDetailLayerCount:
            assets.clientDetail.uploadedDetailLayerCount,
          uploadedDecalLayerCount:
            assets.clientDetail.uploadedDecalLayerCount,
          errors: assets.clientDetail.errors ?? {},
        }
        : null,
      portals: assets.portals
        ? {
          total: assets.portals.total,
          real: assets.portals.real,
          loading: assets.portals.loading,
          fallback: assets.portals.fallback,
        }
        : null,
      nameplates,
    };
  }, {
    targetAssetIds: probe.target.assetIds,
    targetEntityIds: probe.target.entityId ? [probe.target.entityId] : [],
  });
}

function compactEnvironmentModel(model) {
  if (!model) return null;
  return {
    status: model.status,
    assetId: model.assetId,
    requestUrl: model.requestUrl,
    primitives: model.primitives,
    batches: model.batches,
    drawableBatches: model.drawableBatches,
    vertices: model.vertices,
    triangles: model.triangles,
    textures: model.textures,
    kind: model.kind ?? null,
    hasGpu: model.hasGpu,
    error: model.error ?? null,
  };
}

function compactCamera(camera) {
  if (!camera) return null;
  return {
    yaw: roundNullable(camera.yaw, 6),
    pitch: roundNullable(camera.pitch, 6),
    distance: roundNullable(camera.distance),
    effectiveDistance: roundNullable(camera.effectiveDistance),
    heightOffset: roundNullable(camera.heightOffset),
    fovHorizontal: roundNullable(camera.fovHorizontal, 6),
    fovY: roundNullable(camera.fovY, 6),
    target: roundPoint(camera.target),
    eye: roundPoint(camera.eye),
    follow: camera.follow
      ? {
        position: roundPoint(camera.follow.position),
        target: roundPoint(camera.follow.target),
        lagDistance: roundNullable(camera.follow.lagDistance),
        snapped: camera.follow.snapped,
      }
      : null,
    entryFraming: camera.entryFraming
      ? {
        source: camera.entryFraming.source,
        target: camera.entryFraming.target,
        clusterRecordCount: camera.entryFraming.clusterRecordCount,
        distance: roundNullable(camera.entryFraming.distance),
      }
      : null,
  };
}

function compactMovement(movement) {
  if (!movement) return null;
  return {
    at: roundNullable(movement.at),
    authoritativeX: roundNullable(movement.authoritativeX),
    authoritativeY: roundNullable(movement.authoritativeY),
    renderX: roundNullable(movement.renderX),
    renderY: roundNullable(movement.renderY),
    predictedX: roundNullable(movement.predictedX),
    predictedY: roundNullable(movement.predictedY),
    visualX: roundNullable(movement.visualX),
    visualY: roundNullable(movement.visualY),
    visualLag: roundNullable(movement.visualLag),
    predictionError: roundNullable(movement.predictionError),
    speed: roundNullable(movement.speed),
    z: roundNullable(movement.z),
    rz: roundNullable(movement.rz),
    grounded: movement.grounded,
    terrainCollisionUsable: movement.terrainCollisionUsable,
  };
}

function compactRender(render) {
  if (!render) return null;
  return {
    total: render.total,
    real: render.real,
    fallback: render.fallback,
    loading: render.loading,
    animated: render.animated,
    attachmentActors: render.attachmentActors,
    attachmentMeshes: render.attachmentMeshes,
    errors: render.errors ?? {},
  };
}

function buildProbeResult(probe, {
  identity,
  cameraSetup,
  state,
  capture,
  diagnostics,
  screenshot,
  serverErrors,
  nameplateVisible,
}) {
  const observed = {
    worldId: probe.zoneId,
    fixture: identity.fixture,
    cameraSetup,
    camera: compactCamera(state.camera),
    movement: compactMovement(state.movement),
    environment: state.environment,
    environmentModels: Object.fromEntries(
      Object.entries(state.environmentModels).map(([assetId, model]) => [
        assetId,
        compactEnvironmentModel(model),
      ]),
    ),
    vegetation: state.vegetation,
    scatter: state.scatter,
    render: compactRender(state.render),
    baseMap: state.baseMap,
    clientDetail: state.clientDetail,
    portals: state.portals,
    websocket: {
      sessionReadyCount: capture.sessionReadyCount,
      worldSnapshotCount: capture.worldSnapshotCount,
      sessionSelf: capture.sessionSelf,
      sessionWorld: capture.sessionWorld,
      sessionMobCount: capture.sessionMobCount,
      targetMob: probe.target.entityId
        ? capture.targetMobs[probe.target.entityId] ?? null
        : null,
    },
    nameplate: {
      requiredForVisualCheck:
        probe.category === 'npc-sampled-land'
        || probe.category === 'patrol-radius-zero-runtime',
      visible: nameplateVisible,
      entries: state.nameplates,
    },
    diagnostics: {
      ...diagnostics,
      serverErrors: [...serverErrors],
    },
    screenshot,
  };
  validateProbeState(probe, state, capture, diagnostics);
  assert.equal(serverErrors.length, 0, `${probe.id} 服务端错误`);
  const classification = classifyProbe(probe, observed);
  return {
    id: probe.id,
    zoneId: probe.zoneId,
    title: probe.title,
    category: probe.category,
    originalLocator: {
      evidenceRefs: probe.evidenceRefs,
      w027ResidualIds: probe.w027ResidualIds,
      w027: probe.target.w027,
    },
    requirement: probe.requirement,
    acceptance: probe.acceptance,
    observationFixture: probe.observationFixture,
    observer: probe.observer,
    target: probe.target,
    cameraRequest: probe.cameraRequest,
    observed,
    classification,
  };
}

async function runProbe(browser, baseUrl, app, serverErrors, probe, index) {
  const identity = await createFixedIdentity(app, baseUrl, probe, index);
  const context = await browser.newContext({
    viewport: {
      width: RF_W029_VIEWPORT.width,
      height: RF_W029_VIEWPORT.height,
    },
    deviceScaleFactor: RF_W029_VIEWPORT.deviceScaleFactor,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  await context.addInitScript((sessionToken) => {
    localStorage.setItem('gayax-web-session-v1', sessionToken);
    window.__gayaxCaptureCamera = true;
  }, identity.token);
  const page = await context.newPage();
  const targetMobIds = new Set(
    probe.target.entityId ? [String(probe.target.entityId)] : [],
  );
  const { diagnostics, capture } = attachPageDiagnostics(
    page,
    targetMobIds,
  );
  try {
    await enterCharacter(page, baseUrl, identity, probe);
    const cameraSetup = await applyFixedCamera(page, probe);
    await waitForSceneAndTargets(page, probe);
    if (probe.target.entityId) {
      await waitForTargetEntity(capture, probe.target.entityId);
    }
    const nameplateVisible = probe.target.entityId
      ? await waitForNameplate(
        page,
        probe.target.entityId,
        probe.category === 'npc-radius-zero' ? 3_000 : 8_000,
      )
      : false;
    await page.waitForTimeout(900);
    const state = await readProbeState(page, probe);
    const screenshotBuffer = await page.screenshot({
      type: 'png',
      fullPage: false,
    });
    const dimensions = pngDimensions(screenshotBuffer);
    assert.deepEqual(dimensions, {
      width: RF_W029_VIEWPORT.width,
      height: RF_W029_VIEWPORT.height,
    }, `${probe.id} PNG 尺寸不符`);
    assert.ok(
      screenshotBuffer.length >= MINIMUM_SCREENSHOT_BYTES,
      `${probe.id} 截图过小：${screenshotBuffer.length}`,
    );
    const screenshot = {
      path: probe.screenshot,
      bytes: screenshotBuffer.length,
      width: dimensions.width,
      height: dimensions.height,
      sha256: sha256(screenshotBuffer),
      buffer: screenshotBuffer,
    };
    const result = buildProbeResult(probe, {
      identity,
      cameraSetup,
      state,
      capture,
      diagnostics,
      screenshot: {
        path: screenshot.path,
        bytes: screenshot.bytes,
        width: screenshot.width,
        height: screenshot.height,
        sha256: screenshot.sha256,
      },
      serverErrors,
      nameplateVisible,
    });
    return { result, screenshot };
  } finally {
    await context.close();
  }
}

function createZoneApplication(zoneId, serverErrors) {
  const { seed, random } = createDeterministicZoneRandom(zoneId);
  const app = createApplication({
    dbPath: ':memory:',
    host: '127.0.0.1',
    port: 0,
    mobAiEnabled: false,
    random,
    now: () => RF_W029_FIXED_WALL_MS,
    monotonicNow: () => 0,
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
  return { app, seed };
}

function buildResidualLedger(summary) {
  return [
    {
      id: 'RF-W029-R01',
      area: 'environment-original-render-comparison',
      status: 'open',
      evidenceGrade: 'C-browser-screening',
      requirement:
        '固定帧只能证明当前 Web 再现渲染了目标候选；仍缺原版同机位/同相机参数'
        + '或三角面碰撞证据来判定可见穿模、桥高与 pivot 正误。',
      acceptance:
        '没有原版 A/B 证据前，883 个 source-elevation 候选与 609 个 AABB 候选'
        + '不得据此批量改高度或 pivot。',
    },
    {
      id: 'RF-W029-R02',
      area: 'radius-zero-npc-original-semantics',
      status: 'open-original-semantics',
      evidenceGrade: 'A/B/C',
      requirement:
        '浏览器运行态与 W027 探针均保留 radius-zero 表 Z；原版该分支的可见'
        + '位置是否同样如此仍缺客户端/服务端运行态证据。',
      acceptance:
        '本脚本不修改 NPC Z，不将 table-Z 分支直接标记为缺陷。',
    },
    {
      id: 'RF-W029-R03',
      area: 'patrol-5990310-original-update',
      status: 'open-original-semantics',
      evidenceGrade: 'A/B/C',
      requirement:
        '路径 5990310 的五节点静态 Z 差与 radius-zero 运行态保留需映射到原版'
        + '巡逻更新、客户端插值和碰撞逻辑。',
      acceptance:
        '五节点原值完整保留，未对巡逻 Z 施加任何覆盖。',
    },
    {
      id: 'RF-W029-R04',
      area: 'fixture-position-vs-natural-traversal',
      status: 'open-boundary',
      evidenceGrade: 'A-method',
      requirement:
        '固定机位通过隔离内存服务定位角色，不等同于正常游玩/票券路线自然抵达。',
      acceptance:
        '报告明确标注 fixture-only 边界；自然路线由地图/传送事务既有测试覆盖。',
    },
    {
      id: 'RF-W029-R05',
      area: 'visual-adjudication-of-fixed-frames',
      status: 'open-review',
      evidenceGrade: 'C',
      requirement:
        '固定截图与哈希已完成闭合，但自动脚本不把单帧推断为 1:1 复刻或确定缺陷。',
      acceptance:
        `已捕获 ${summary.browserPassed}/${summary.probes} 个固定探针且`
        + ' confirmedVisibleDefects=0；人工/原版对照继续复核。',
    },
  ];
}

function summarizeReport(probes) {
  const classifications = {};
  for (const probe of probes) {
    const status = probe.classification.status;
    classifications[status] = (classifications[status] ?? 0) + 1;
  }
  return {
    probes: probes.length,
    browserPassed: probes.length,
    screenshots: probes.length,
    environmentProbes: probes.filter((probe) => (
      probe.target.kind === 'bridge'
      || probe.target.kind === 'bounds-overlap'
    )).length,
    npcProbes: probes.filter((probe) => probe.target.kind === 'npc').length,
    patrolProbes: probes.filter((probe) => probe.target.kind === 'patrol').length,
    classificationCounts: Object.fromEntries(
      Object.entries(classifications).sort(([left], [right]) => (
        left.localeCompare(right)
      )),
    ),
    confirmedVisibleDefects: probes.filter(
      (probe) => probe.classification.confirmedVisibleDefect === true,
    ).length,
    heightPivotChangesAuthorized: 0,
    browserConsoleErrors: probes.reduce(
      (total, probe) => total + probe.observed.diagnostics.consoleErrors.length,
      0,
    ),
    browserPageErrors: probes.reduce(
      (total, probe) => total + probe.observed.diagnostics.pageErrors.length,
      0,
    ),
    requestFailures: probes.reduce(
      (total, probe) => total + probe.observed.diagnostics.requestFailures.length,
      0,
    ),
    failedResponses: probes.reduce(
      (total, probe) => total + probe.observed.diagnostics.failedResponses.length,
      0,
    ),
    serverErrors: probes.reduce(
      (total, probe) => total + probe.observed.diagnostics.serverErrors.length,
      0,
    ),
  };
}

export function buildRfW029Report({ probes }) {
  const summary = summarizeReport(probes);
  return {
    schema: RF_W029_SCHEMA,
    generatedAt: RF_W029_GENERATED_AT,
    workItem: RF_W029_WORK_ITEM,
    issue: RF_W029_ISSUE,
    preMappedRelease: { ...RF_W029_PRE_MAPPING },
    status: 'browser-fixed-evidence-captured-original-proof-open',
    evidencePriority:
      'A/B 原版与协议证据 > 浏览器运行态/固定截图 > Node 静态筛查',
    scope: {
      zones: [...new Set(probes.map((probe) => probe.zoneId))].sort(),
      targetKinds: [...new Set(probes.map((probe) => probe.target.kind))].sort(),
      browser: 'headless Chromium + SwiftShader WebGL',
      viewport: { ...RF_W029_VIEWPORT },
      fixture:
        '内存服务定位测试角色到固定观察点；未改产品源码、几何、高程、pivot、碰撞',
      naturalTraversalClaimed: false,
      productSourceModified: false,
    },
    summary,
    probes,
    residualLedger: buildResidualLedger(summary),
    boundaries: [
      '固定截图是当前 Web 再现的 C 级浏览器观测，不是原版同机位渲染或 1:1 证明。',
      'AABB 重叠与桥体支撑带差是筛查候选；单帧截图不能直接判为可见穿模或桥高错误。',
      'radius-zero / patrol 目标在运行态保留表 Z 是已观测事实；其原版正确性仍未闭合。',
      '内存角色定位仅用于固定取证，不宣称普通用户自然路线或在线游玩可达。',
      '授权高度或 pivot 修改数保持为 0；未改 RF-W027 源码、测试或现有 verifier。',
    ],
  };
}

function formatSummaryLine(probe) {
  const screenshot = probe.observed.screenshot;
  return `| ${probe.id} | ${probe.zoneId} | ${probe.classification.status} | `
    + `${screenshot.width}x${screenshot.height} / ${screenshot.bytes} B / `
    + `\`${screenshot.sha256.slice(0, 12)}…\` |`;
}

export function renderRfW029Markdown(report) {
  const lines = [
    '# RF-W029 RF‑W027 高风险场景接地候选 Chromium 固定取证',
    '',
    `- workItem: \`${report.workItem}\` / Issue \`${report.issue}\``,
    `- 预映射: \`${report.preMappedRelease.version} / ${report.preMappedRelease.changeId}\``,
    `- schema: \`${report.schema}\``,
    `- generatedAt: \`${report.generatedAt}\``,
    `- status: \`${report.status}\``,
    `- 浏览器: ${report.scope.browser} / ${report.scope.viewport.width}×${report.scope.viewport.height}`,
    '',
    '## 摘要',
    '',
    '| 指标 | 结果 |',
    '| --- | --- |',
    `| 固定探针 / 通过 | ${report.summary.browserPassed}/${report.summary.probes} |`,
    `| 截图 | ${report.summary.screenshots} |`,
    `| 环境 / NPC / 巡逻探针 | ${report.summary.environmentProbes} / ${report.summary.npcProbes} / ${report.summary.patrolProbes} |`,
    `| confirmed visible defects | ${report.summary.confirmedVisibleDefects} |`,
    `| 授权高度 / pivot 修改 | ${report.summary.heightPivotChangesAuthorized} |`,
    `| console / page / request / response / server 错误 | ${report.summary.browserConsoleErrors} / ${report.summary.browserPageErrors} / ${report.summary.requestFailures} / ${report.summary.failedResponses} / ${report.summary.serverErrors} |`,
    '',
    '## 固定取证矩阵',
    '',
    '| 探针 | Zone | 归因状态 | 截图 |',
    '| --- | --- | --- | --- |',
    ...report.probes.map(formatSummaryLine),
    '',
    '## 逐探针结果',
    '',
  ];
  for (const probe of report.probes) {
    const observed = probe.observed;
    const mob = observed.websocket.targetMob;
    lines.push(
      `### ${probe.id}`,
      '',
      `- ${probe.title}`,
      `- 原版证据定位: ${probe.originalLocator.evidenceRefs.join(', ')}；`
        + `W027 残余 ${probe.originalLocator.w027ResidualIds.join(', ')}`,
      `- 实现要求: ${probe.requirement}`,
      `- 验收: ${probe.acceptance}`,
      `- 固定观察点: Zone ${probe.observer.worldId} (${probe.observer.x}, ${probe.observer.y})，`
        + `terrainZ=${probe.observer.terrainZ}`,
      `- 相机请求: yaw=${probe.cameraRequest.yaw} / pitch=${probe.cameraRequest.pitch} / `
        + `distance=${probe.cameraRequest.distance}`,
      `- 实拍相机: target=${JSON.stringify(observed.camera?.target)} / `
        + `eye=${JSON.stringify(observed.camera?.eye)} / `
        + `effectiveDistance=${observed.camera?.effectiveDistance}`,
      `- 环境目标: ${Object.entries(observed.environment?.targetDrawn ?? {})
        .map(([assetId, count]) => `${assetId}=${count}`).join(', ') || '不适用'}`,
      `- 运行态目标: ${mob
        ? `${mob.id} ${mob.resolutionReason} z=${mob.z} terrainZ=${mob.terrainZ}`
        : '不适用'}`,
      `- Nameplate: ${observed.nameplate.visible ? 'visible' : 'not-observed'}`
        + `（required=${observed.nameplate.requiredForVisualCheck}）`,
      `- 截图: \`${observed.screenshot.path}\`，${observed.screenshot.bytes} B，`
        + `SHA-256 \`${observed.screenshot.sha256}\``,
      `- 归因状态: \`${probe.classification.status}\``,
      `- 策略处置: \`${probe.classification.policyDisposition}\``,
      `- 可见性结论: \`${probe.classification.visualDefectStatus}\``,
      `- 证据等级: \`${probe.classification.evidenceGrade}\``,
      `- 残余原因: ${probe.classification.openReason}`,
      '',
    );
  }
  lines.push(
    '## 残余台账',
    '',
    '| ID | 领域 | 状态 | 要求 |',
    '| --- | --- | --- | --- |',
    ...report.residualLedger.map((entry) => (
      `| ${entry.id} | ${entry.area} | ${entry.status} | ${entry.requirement} |`
    )),
    '',
    '## 边界',
    '',
    ...report.boundaries.map((entry) => `- ${entry}`),
    '',
    '## 复跑',
    '',
    '```powershell',
    'node --check scripts/qa-rf-w029-grounding-browser-probe.mjs',
    'node scripts/qa-rf-w029-grounding-browser-probe.mjs --write',
    'node scripts/qa-rf-w029-grounding-browser-probe.mjs',
    '```',
    '',
  );
  return `${lines.join('\n')}\n`;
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

export function buildRfW029Artifacts(
  probes,
  outputDirectory = defaultOutputDirectory,
) {
  const report = buildRfW029Report({ probes });
  const reportJson = `${JSON.stringify(report, null, 2)}\n`;
  const reportMarkdown = renderRfW029Markdown(report);
  const files = [
    fileRecord(REPORT_JSON, Buffer.from(reportJson)),
    fileRecord(REPORT_MARKDOWN, Buffer.from(reportMarkdown)),
    ...probes.map((probe) => {
      const filePath = path.join(
        outputDirectory,
        probe.observed.screenshot.path,
      );
      const buffer = fs.readFileSync(filePath);
      return fileRecord(probe.observed.screenshot.path, buffer);
    }),
  ];
  const exactFileSet = [
    MANIFEST_JSON,
    ...files.map((entry) => entry.path),
  ].sort();
  const manifest = {
    schema: RF_W029_MANIFEST_SCHEMA,
    generatedAt: RF_W029_GENERATED_AT,
    workItem: RF_W029_WORK_ITEM,
    issue: RF_W029_ISSUE,
    status: report.status,
    exactFileSet,
    files,
    summary: report.summary,
    repro: {
      write: 'node scripts/qa-rf-w029-grounding-browser-probe.mjs --write',
      readback: 'node scripts/qa-rf-w029-grounding-browser-probe.mjs',
    },
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  return { report, reportJson, reportMarkdown, manifest, manifestJson };
}

function writeArtifacts(outputDirectory, probeResults) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const entry of probeResults) {
    fs.writeFileSync(
      path.join(outputDirectory, entry.screenshot.path),
      entry.screenshot.buffer,
    );
  }
  const artifacts = buildRfW029Artifacts(
    probeResults.map((entry) => entry.result),
    outputDirectory,
  );
  fs.writeFileSync(
    path.join(outputDirectory, REPORT_JSON),
    artifacts.reportJson,
  );
  fs.writeFileSync(
    path.join(outputDirectory, REPORT_MARKDOWN),
    artifacts.reportMarkdown,
  );
  fs.writeFileSync(
    path.join(outputDirectory, MANIFEST_JSON),
    artifacts.manifestJson,
  );
  return artifacts;
}

export function verifyArtifactDirectory(
  outputDirectory = defaultOutputDirectory,
) {
  const mismatches = [];
  if (!fs.existsSync(outputDirectory)) {
    return [{ code: 'output-directory-missing', path: outputDirectory }];
  }
  const entries = fs.readdirSync(outputDirectory, { withFileTypes: true });
  const actualFiles = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  const manifestPath = path.join(outputDirectory, MANIFEST_JSON);
  if (!fs.existsSync(manifestPath)) {
    return [{ code: 'manifest-missing', path: MANIFEST_JSON }];
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return [{ code: 'manifest-invalid-json', path: MANIFEST_JSON }];
  }
  if (manifest.schema !== RF_W029_MANIFEST_SCHEMA) {
    mismatches.push({
      code: 'manifest-schema-mismatch',
      expected: RF_W029_MANIFEST_SCHEMA,
      actual: manifest.schema,
    });
  }
  const expectedSet = Array.isArray(manifest.exactFileSet)
    ? [...manifest.exactFileSet].sort()
    : [];
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedSet)) {
    mismatches.push({
      code: 'exact-file-set-mismatch',
      expected: expectedSet,
      actual: actualFiles,
    });
  }
  for (const record of manifest.files ?? []) {
    const filePath = path.join(outputDirectory, record.path);
    if (!fs.existsSync(filePath)) {
      mismatches.push({ code: 'file-missing', path: record.path });
      continue;
    }
    const buffer = fs.readFileSync(filePath);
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
    if (record.path.endsWith(SCREENSHOT_REQUIRED_SUFFIX)) {
      const dimensions = pngDimensions(buffer);
      if (!dimensions) {
        mismatches.push({ code: 'screenshot-invalid-png', path: record.path });
      } else if (
        dimensions.width !== RF_W029_VIEWPORT.width
        || dimensions.height !== RF_W029_VIEWPORT.height
      ) {
        mismatches.push({
          code: 'screenshot-dimensions-mismatch',
          path: record.path,
          expected: RF_W029_VIEWPORT,
          actual: dimensions,
        });
      }
      if (buffer.length < MINIMUM_SCREENSHOT_BYTES) {
        mismatches.push({
          code: 'screenshot-too-small',
          path: record.path,
          bytes: buffer.length,
        });
      }
    }
    if (record.path === REPORT_JSON) {
      let report;
      try {
        report = JSON.parse(buffer.toString('utf8'));
      } catch {
        mismatches.push({ code: 'report-invalid-json' });
        continue;
      }
      if (report.schema !== RF_W029_SCHEMA) {
        mismatches.push({ code: 'report-schema-mismatch' });
      }
      if (report.summary?.confirmedVisibleDefects !== 0) {
        mismatches.push({ code: 'report-confirmed-visible-defects-nonzero' });
      }
      if (report.summary?.heightPivotChangesAuthorized !== 0) {
        mismatches.push({ code: 'report-height-pivot-changes-authorized' });
      }
      if (report.probes?.length !== report.summary?.probes) {
        mismatches.push({ code: 'report-probe-count-mismatch' });
      }
      if (
        JSON.stringify(report.summary) !== JSON.stringify(manifest.summary)
      ) {
        mismatches.push({ code: 'manifest-summary-mismatch' });
      }
      const screenshotRecords = new Map(
        (manifest.files ?? [])
          .filter((entry) => entry.path.endsWith(SCREENSHOT_REQUIRED_SUFFIX))
          .map((entry) => [entry.path, entry]),
      );
      for (const probe of report.probes ?? []) {
        const record = screenshotRecords.get(probe.observed?.screenshot?.path);
        if (!record) {
          mismatches.push({
            code: 'probe-screenshot-missing-from-manifest',
            probeId: probe.id,
          });
        } else if (
          record.sha256 !== probe.observed.screenshot.sha256
          || record.bytes !== probe.observed.screenshot.bytes
        ) {
          mismatches.push({
            code: 'probe-screenshot-metadata-mismatch',
            probeId: probe.id,
          });
        }
      }
    }
  }
  return mismatches;
}

function parseArgs(argv) {
  const options = { write: false, help: false };
  for (const argument of argv) {
    if (argument === '--write') {
      options.write = true;
    } else if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else {
      throw new Error(`未知参数：${argument}`);
    }
  }
  return options;
}

function printHelp() {
  process.stdout.write(
    [
      '用法：node scripts/qa-rf-w029-grounding-browser-probe.mjs [选项]',
      '',
      '  --write   运行真实 headless Chromium 固定取证并写报告、截图与 manifest',
      '  --help    显示帮助',
      '',
      '无参数：只读回读既有产物，校验 exact-set、字节数、PNG 尺寸与 SHA-256。',
      '',
    ].join('\n'),
  );
}

function printWriteSummary(artifacts) {
  const lines = [
    '[qa-rf-w029-grounding-browser-probe] written',
    `probes=${artifacts.report.summary.browserPassed}/${artifacts.report.summary.probes}`,
    `screenshots=${artifacts.report.summary.screenshots}`,
    `confirmedVisibleDefects=${artifacts.report.summary.confirmedVisibleDefects}`,
    `errors=${artifacts.report.summary.browserConsoleErrors}/${artifacts.report.summary.browserPageErrors}/${artifacts.report.summary.requestFailures}/${artifacts.report.summary.failedResponses}/${artifacts.report.summary.serverErrors}`,
    ...artifacts.report.probes.map((probe) => (
      `${probe.id} ${probe.observed.screenshot.sha256} `
      + `${probe.classification.status}`
    )),
    `report.sha256=${sha256(artifacts.reportJson)}`,
    `markdown.sha256=${sha256(artifacts.reportMarkdown)}`,
    `manifest.sha256=${sha256(artifacts.manifestJson)}`,
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

function printReadbackSummary(outputDirectory, artifacts) {
  const report = JSON.parse(
    fs.readFileSync(path.join(outputDirectory, REPORT_JSON), 'utf8'),
  );
  const manifestText = fs.readFileSync(
    path.join(outputDirectory, MANIFEST_JSON),
    'utf8',
  );
  const lines = [
    '[qa-rf-w029-grounding-browser-probe] readback-match',
    `probes=${report.summary.browserPassed}/${report.summary.probes}`,
    `screenshots=${report.summary.screenshots}`,
    `manifest.sha256=${sha256(Buffer.from(manifestText))}`,
    ...report.probes.map((probe) => (
      `${probe.observed.screenshot.path} `
      + `${probe.observed.screenshot.sha256}`
    )),
  ];
  if (artifacts) lines.push('freshness=not-required-browser-evidence');
  process.stdout.write(`${lines.join('\n')}\n`);
}

async function runBrowserEvidence(outputDirectory) {
  const plan = buildRfW029ProbePlan();
  const browser = await chromium.launch({
    executablePath: RF_W029_CHROME_PATH,
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const apps = new Map();
  const storedProbes = [];
  try {
    for (let index = 0; index < plan.length; index += 1) {
      const probe = plan[index];
      if (!apps.has(probe.zoneId)) {
        const serverErrors = [];
        const { app, seed } = createZoneApplication(
          probe.zoneId,
          serverErrors,
        );
        const address = await app.listen(0, '127.0.0.1');
        apps.set(probe.zoneId, {
          app,
          serverErrors,
          seed,
          baseUrl: `http://127.0.0.1:${address.port}`,
        });
      }
      const runtime = apps.get(probe.zoneId);
      process.stdout.write(
        `[rf-w029] running ${index + 1}/${plan.length} ${probe.id}\n`,
      );
      const result = await runProbe(
        browser,
        runtime.baseUrl,
        runtime.app,
        runtime.serverErrors,
        probe,
        index,
      );
      storedProbes.push(result);
      process.stdout.write(
        `[rf-w029] captured ${probe.id} ${result.screenshot.sha256}\n`,
      );
    }
    const artifacts = writeArtifacts(outputDirectory, storedProbes);
    const mismatches = verifyArtifactDirectory(outputDirectory);
    if (mismatches.length > 0) {
      throw new Error(`写入后回读失败：${JSON.stringify(mismatches)}`);
    }
    printWriteSummary(artifacts);
  } finally {
    await browser.close();
    for (const runtime of apps.values()) {
      await runtime.app.close();
    }
  }
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    printHelp();
    return;
  }
  if (options.write) {
    await runBrowserEvidence(defaultOutputDirectory);
    return;
  }
  const mismatches = verifyArtifactDirectory(defaultOutputDirectory);
  if (mismatches.length > 0) {
    process.stderr.write(`只读回读失败：${JSON.stringify(mismatches)}\n`);
    process.exitCode = 1;
    return;
  }
  printReadbackSummary(defaultOutputDirectory, null);
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    process.stderr.write(
      `RF-W029 固定取证失败：${error?.stack || error?.message || error}\n`,
    );
    process.exitCode = 1;
  });
}
