import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
  buildEnvironmentModelMatrix,
  resolveEnvironmentPlacement,
} from '../public/world-renderer.js';
import { cameraOrbitOffset, GAYAX_CAMERA_SPEC } from '../public/camera-math.js';
import { getEnvironmentMeshPackage } from './environment-assets.js';
import { getTerrain } from './terrain.js';
import { getTerrainHeightSampler } from './terrain-height.js';
import { WORLDS } from './worlds.js';

export const RF_W063_SCHEMA =
  'gayax-rf-w063-building-terrain-visual-qa-v1';
export const RF_W063_MANIFEST_SCHEMA =
  'gayax-rf-w063-building-terrain-visual-manifest-v1';
export const RF_W063_WORK_ITEM = 'RF-W063';
export const RF_W063_ISSUE = '#180';
export const RF_W063_ROUND = 170;
export const RF_W063_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W063_FIXED_WALL_MS = Date.UTC(2026, 11, 20, 0, 0, 0);
export const RF_W063_FIXED_RAF_MS = 160_000;
export const RF_W063_RAMP_FRAMES = 24;
export const RF_W063_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W063_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W063_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0005,
  pitch: 0.0005,
  distance: 0.02,
  position: 0.5,
});
export const RF_W063_MATRIX_TOLERANCE = 0.002;
export const RF_W063_MIN_SCREENSHOT_BYTES = 50_000;
export const RF_W063_GL_LEQUAL = 0x0203;
export const RF_W063_PRODUCT_CHANGES_APPLIED = false;
export const RF_W063_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w063-building-terrain-visual-qa';

export const RF_W063_ORIGINAL_LOCATOR = Object.freeze({
  clientBinary: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  clientBinarySha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  evidenceReports: Object.freeze([
    'E160',
    'E171',
    'E172',
    'E173',
    'RF-W060',
  ]),
  functions: Object.freeze([
    Object.freeze({
      name: 'FUN_0056f0f0',
      role: 'TOB building source transform/elevation load',
    }),
    Object.freeze({
      name: 'FUN_00583420',
      role: 'building resource dispatch',
    }),
    Object.freeze({
      name: 'FUN_005834d0',
      role: 'building NIF load branch',
    }),
    Object.freeze({
      name: 'FUN_00583fb0',
      role: 'building.grs NIF load',
    }),
    Object.freeze({
      name: 'FUN_005b7c90',
      role: 'local/parent SRT composition',
    }),
    Object.freeze({
      name: 'FUN_00611010',
      role: 'NiStencilProperty and tableC cull state commit',
    }),
    Object.freeze({
      name: 'FUN_00610620',
      role: 'state descriptor read; default receiver chain unresolved',
    }),
  ]),
  unresolved:
    'No original-client same-view runtime capture or D3D8 state trace is '
    + 'available for the selected frames; default property descriptor '
    + 'semantics remain fail-closed.',
});

const PROBE_SPECS = Object.freeze([
  Object.freeze({
    id: 'zone299-stone04-69-low-east',
    zoneId: '299',
    instanceId: '299:z201:69',
    assetId: 'building-es-stone04',
    category: 'building-terrain-penetration-screen',
    title: 'Zone 299 stone04 高地下方东侧机位',
    observer: Object.freeze({ x: 15345, y: 8100 }),
    lookAt: Object.freeze({ x: 15263.95, y: 8100 }),
    camera: Object.freeze({ pitch: 0.26, distance: 62 }),
    evidenceRefs: Object.freeze(['E172', 'E173', 'RF-W060']),
    originalLocatorNote:
      '源高程 -27.35495；footprint 地形 -15.6..296.5763；E172 固定 TOB/NIF '
      + '加载链无按地形贴地或重写 Z 步骤。',
    requirement:
      '保留 TOB 源高程与 NIF 矩阵，抓取目标实例真实 GPU uModel、draw-state、'
      + '固定相机与像素；不得用经验 Y offset 或 terrain anchor 掩盖地形关系。',
    acceptanceVectorId: 'V-W063-01',
  }),
  Object.freeze({
    id: 'zone399-stone04-159-low-south',
    zoneId: '399',
    instanceId: '399:z301:159',
    assetId: 'building-es-stone04',
    category: 'building-terrain-penetration-screen',
    title: 'Zone 399 stone04 低侧南向机位',
    observer: Object.freeze({ x: 1416.9, y: 1350 }),
    lookAt: Object.freeze({ x: 1424, y: 1444 }),
    camera: Object.freeze({ pitch: 0.3, distance: 62 }),
    evidenceRefs: Object.freeze(['E172', 'E173', 'RF-W060']),
    originalLocatorNote:
      '锚点地形 12.897138 与源高程 12.85515 接近，坡面远端网格地形升至 '
      + '178.8541；静态矩阵与 raw TOB 误差已在 E172 闭环。',
    requirement:
      '从低角固定机位记录坡面遮挡与建筑基底的运行态像素关系，同时核对实际 '
      + 'uModel 平移等于源高程而非地形重锚。',
    acceptanceVectorId: 'V-W063-02',
  }),
  Object.freeze({
    id: 'zone399-camp01-310-southwest',
    zoneId: '399',
    instanceId: '399:z303:310',
    assetId: 'building-el-camp01',
    category: 'building-terrain-penetration-screen',
    title: 'Zone 399 camp01 西南外侧全景机位',
    observer: Object.freeze({ x: 11850, y: 3750 }),
    lookAt: Object.freeze({ x: 12216, y: 4046 }),
    camera: Object.freeze({ pitch: 0.38, distance: 72 }),
    evidenceRefs: Object.freeze(['E160', 'E171', 'E172', 'RF-W060']),
    originalLocatorNote:
      'footprint 412.3073×399.4747，网格地形 253.816..657.1373，源高程 '
      + '283.320996；24 个输出 primitive 全部导出为 doubleSided。',
    requirement:
      '记录大高差地形与 camp01 的实际 GPU 绘制；只有取得原版同机位或等价的 '
      + '原始状态/深度证据后，才允许改变 cull、depth、stencil 或 placement。',
    acceptanceVectorId: 'V-W063-03',
  }),
  Object.freeze({
    id: 'zone399-well02-301-overlook',
    zoneId: '399',
    instanceId: '399:z304:301',
    assetId: 'group-el-well02',
    category: 'environment-group-terrain-penetration-screen',
    title: 'Zone 399 well02 高侧俯瞰机位',
    observer: Object.freeze({ x: 15526.45, y: 2570.95 }),
    lookAt: Object.freeze({ x: 14950, y: 2570 }),
    camera: Object.freeze({ pitch: 0.35, distance: 74 }),
    evidenceRefs: Object.freeze(['E160', 'E171', 'E172', 'RF-W060']),
    originalLocatorNote:
      'group-el-well02 长轴跨越 655.9891 世界单位；锚点地形 541.173599 与源高程 '
      + '190.360999 相差 350.8126，谷地最低地形 234.8。',
    requirement:
      '验证环境组每个 component 的运行态 uModel 与材质状态完全继承源 placement，'
      + '不得按组锚点或 terrain sampler 整体重锚。',
    acceptanceVectorId: 'V-W063-04',
  }),
  Object.freeze({
    id: 'zone499-bridge08-141-control',
    zoneId: '499',
    instanceId: '499:z400:141',
    assetId: 'building-ge-bridge08',
    category: 'bridge-source-elevation-control',
    title: 'Zone 499 bridge08 源高程离群对照',
    observer: Object.freeze({ x: 10550, y: 10560 }),
    lookAt: Object.freeze({ x: 10135.45, y: 10722.7 }),
    camera: Object.freeze({ pitch: 0.32, distance: 74 }),
    evidenceRefs: Object.freeze(['E171', 'E172', 'E173', 'RF-W060']),
    originalLocatorNote:
      '源高程 -58.9，桥中地形 -468.7；E172 已闭合 27 实例静态矩阵并明确唯一桥 '
      + '离群不得用于推断桥面/桥墩/引桥高度语义。',
    requirement:
      '作为非建筑路径对照固定取证；不得用桥体离群值为普通建筑添加统一高程偏移。',
    acceptanceVectorId: 'V-W063-05',
  }),
]);

export const RF_W063_ACCEPTANCE_VECTORS = Object.freeze(
  PROBE_SPECS.map((spec, index) => Object.freeze({
    id: spec.acceptanceVectorId,
    index: index + 1,
    probeId: spec.id,
    command:
      'node gayax-web/scripts/qa-rf-w063-building-terrain-visual-qa.mjs '
      + '--write --generated-at 2026-12-20T00:00:00.000Z',
    verifyCommand:
      'node gayax-web/scripts/qa-rf-w063-building-terrain-visual-qa.mjs '
      + '--verify',
    assertions: Object.freeze([
      `probe ${spec.instanceId} 以真实 Chromium/WebGL 完成固定帧渲染`,
      '目标 uModel 平移与 E172 源高程矩阵误差不超过 0.002 世界单位',
      '目标 draw-state 记录 cull/depth 原值且未改写材质或 placement',
      `相机命中 plan 目标且两次画布截图 changedPixels=0`,
      '浏览器、网络、WebSocket 与服务端错误均为 0',
      '原始证据未闭合前报告保持 FAIL 且 productChangesApplied=false',
    ]),
    forbiddenAutoFixes: Object.freeze([
      'experience-y-offset',
      'terrain-anchor-over-source-elevation',
      'model-scale-change',
      'hide-target-instance',
      'default-property-descriptor-guess',
    ]),
  })),
);

export function normalizeAngle(radians) {
  const fullTurn = Math.PI * 2;
  return ((radians % fullTurn) + fullTurn + Math.PI) % fullTurn - Math.PI;
}

export function cameraYawTowardPoint(from, target) {
  const dx = Number(target?.x) - Number(from?.x);
  const dy = Number(target?.y) - Number(from?.y);
  if (![dx, dy].every(Number.isFinite)) {
    throw new TypeError('camera target coordinates must be finite');
  }
  if (Math.hypot(dx, dy) <= 0.001) return 0;
  return normalizeAngle(Math.atan2(-dx, -dy));
}

export function buildCameraInputPlan(
  currentCamera,
  desiredCamera,
  viewport = RF_W063_VIEWPORT,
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
    throw new TypeError('camera input plan requires six finite values');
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
    throw new RangeError(`fixed camera gesture outside viewport: ${endX},${endY}`);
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

function rounded(value, digits = 6) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const result = Math.round(number * factor) / factor;
  return Object.is(result, -0) ? 0 : result;
}

function roundedArray(values, digits = 6) {
  return Array.from(values ?? [], (value) => rounded(value, digits));
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function buildRfW063ProbePlan({
  w060Report,
  worlds = WORLDS,
  specs = PROBE_SPECS,
  terrainForZone = getTerrain,
} = {}) {
  const rows = w060Report?.terrainFootprintScreening?.rows ?? [];
  assert.ok(rows.length > 0, 'W060 terrain screening rows are required');
  assert.equal(w060Report.status, 'FAIL', 'W060 candidate report must remain FAIL');
  return specs.map((spec) => {
    const row = rows.find((candidate) => candidate.instanceId === spec.instanceId);
    assert.ok(row, `W060 row missing for ${spec.instanceId}`);
    assert.equal(row.zoneId, spec.zoneId);
    assert.equal(row.assetId, spec.assetId);
    const world = worlds instanceof Map
      ? worlds.get(spec.zoneId)
      : worlds?.[spec.zoneId];
    const records = world?.environmentScene?.records ?? [];
    const record = records.find(
      (candidate) => candidate.instanceId === spec.instanceId,
    );
    assert.ok(record, `world record missing for ${spec.instanceId}`);
    assert.equal(record.assetId, spec.assetId);
    assert.equal(record.zoneId, undefined);
    assert.ok(
      Math.abs(Number(record.elevationWorld) - Number(row.elevationWorld)) < 1e-6,
      `source elevation mismatch for ${spec.instanceId}`,
    );
    assert.equal(Number(record.flags ?? 0), Number(row.flags ?? 0));
    const mesh = getEnvironmentMeshPackage(spec.assetId);
    assert.ok(mesh?.bounds, `mesh bounds missing for ${spec.assetId}`);
    const terrain = terrainForZone(spec.zoneId);
    const sampler = getTerrainHeightSampler(terrain);
    assert.ok(sampler, `terrain sampler missing for Zone ${spec.zoneId}`);
    const observerTerrain = sampler.sample(spec.observer.x, spec.observer.y);
    const lookAtTerrain = sampler.sample(spec.lookAt.x, spec.lookAt.y);
    assert.ok(observerTerrain, `observer terrain missing for ${spec.id}`);
    assert.ok(lookAtTerrain, `lookAt terrain missing for ${spec.id}`);
    assert.ok(
      spec.camera.distance
        >= GAYAX_CAMERA_SPEC.minDistance / 20
        && spec.camera.distance
          <= GAYAX_CAMERA_SPEC.maxDistance / 20,
      `camera distance outside runtime clamp for ${spec.id}`,
    );
    const yaw = cameraYawTowardPoint(spec.observer, spec.lookAt);
    const elevation = Number(record.elevationWorld);
    const { placement, matrix } = buildEnvironmentModelMatrix(record, {
      elevation,
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain: false,
    });
    assert.equal(placement.terrainAnchored, false);
    assert.equal(placement.elevationAuthoritative, true);
    assert.equal(placement.groundOffset, 0);
    assert.ok(
      Math.abs(matrix[13] - elevation) < RF_W063_MATRIX_TOLERANCE,
      `source elevation not authoritative for ${spec.instanceId}`,
    );
    const target = [
      spec.observer.x,
      observerTerrain.z + GAYAX_CAMERA_SPEC.heightOffset
        * (1 / 20),
      spec.observer.y,
    ];
    const orbit = cameraOrbitOffset(
      yaw,
      spec.camera.pitch,
      spec.camera.distance,
      0,
    );
    const desiredEye = [
      target[0] + orbit[0],
      target[1] + Math.sin(spec.camera.pitch) * spec.camera.distance,
      target[2] + orbit[2],
    ];
    const desiredEyeTerrain = sampler.sample(desiredEye[0], desiredEye[2]);
    assert.ok(desiredEyeTerrain, `desired eye terrain missing for ${spec.id}`);
    assert.ok(
      desiredEye[1] > desiredEyeTerrain.z,
      `desired eye is below terrain for ${spec.id}`,
    );
    return {
      ...spec,
      observer: {
        ...spec.observer,
        terrainZ: rounded(observerTerrain.z),
      },
      lookAt: {
        ...spec.lookAt,
        terrainZ: rounded(lookAtTerrain.z),
      },
      cameraRequest: {
        yaw: rounded(yaw),
        pitch: spec.camera.pitch,
        distance: spec.camera.distance,
        viewport: { ...RF_W063_VIEWPORT },
      },
      record: {
        instanceId: record.instanceId,
        kind: record.kind,
        assetId: record.assetId,
        x: rounded(record.x),
        y: rounded(record.y),
        elevationWorld: rounded(elevation),
        yawRadians: rounded(record.yawRadians),
        scale: rounded(record.scale),
        flags: record.flags ?? 0,
      },
      meshBounds: mesh.bounds,
      expectedModelMatrix: roundedArray(matrix, 8),
      expectedModelTranslation: roundedArray(matrix.slice(12, 15), 8),
      expectedPlacement: {
        assetId: placement.assetId,
        scale: placement.scale,
        yawRadians: placement.yawRadians,
        groundOffset: placement.groundOffset,
        terrainAnchored: placement.terrainAnchored,
        elevationAuthoritative: placement.elevationAuthoritative,
        collisionApplied: placement.collisionApplied,
        flags: placement.flags,
      },
      plannedCamera: {
        target: roundedArray(target),
        desiredEye: roundedArray(desiredEye),
        desiredEyeTerrainZ: rounded(desiredEyeTerrain.z),
      },
      w060Screen: {
        evidenceGrade: row.screenFlags?.evidenceGrade ?? null,
        elevationWorld: row.elevationWorld,
        anchorTerrainZ: row.anchorTerrainZ,
        anchorGap: row.anchorGap,
        footprintXzAabb: row.footprintXzAabb,
        grid: {
          terrainMin: row.grid?.terrainMin,
          terrainMax: row.grid?.terrainMax,
          terrainRange: row.grid?.terrainRange,
          terrainMean: row.grid?.terrainMean,
        },
      },
      screenshot: `${spec.id}.png`,
    };
  });
}

function matrixMaxAbsError(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== 16) {
    return null;
  }
  let max = 0;
  for (let index = 0; index < 16; index += 1) {
    const delta = Math.abs(Number(left[index]) - Number(right[index]));
    if (!Number.isFinite(delta)) return null;
    if (delta > max) max = delta;
  }
  return max;
}

function uniqueSorted(values) {
  return Array.from(new Set(values)).sort((left, right) => {
    if (typeof left === 'number' && typeof right === 'number') return left - right;
    return String(left).localeCompare(String(right));
  });
}

export function matchCapturedTargetDraws(
  draws,
  expectedMatrix,
  tolerance = RF_W063_MATRIX_TOLERANCE,
) {
  const list = Array.isArray(draws) ? draws : [];
  const matches = [];
  let best = null;
  for (const draw of list) {
    if (!draw || !Array.isArray(draw.modelMatrix)) continue;
    const error = matrixMaxAbsError(draw.modelMatrix, expectedMatrix);
    if (error === null) continue;
    if (!best || error < best.matrixMaxAbsError) {
      best = {
        matrixMaxAbsError: error,
        frame: draw.frame ?? null,
        translation: roundedArray(draw.modelMatrix.slice(12, 15), 8),
        programId: draw.programId ?? null,
      };
    }
    if (error <= tolerance) matches.push({ ...draw, matrixMaxAbsError: error });
  }
  return {
    totalDrawsInspected: list.length,
    matchedDrawCount: matches.length,
    matchedFrames: uniqueSorted(matches.map((draw) => draw.frame ?? -1)),
    matchedProgramIds: uniqueSorted(matches.map((draw) => draw.programId ?? -1)),
    matchedVertexElements: matches.reduce(
      (total, draw) => total + (Number(draw.count) || 0),
      0,
    ),
    drawStates: {
      cullFaceEnabled: uniqueSorted(
        matches.map((draw) => draw.cullFaceEnabled),
      ),
      depthTestEnabled: uniqueSorted(
        matches.map((draw) => draw.depthTestEnabled),
      ),
      depthMask: uniqueSorted(matches.map((draw) => draw.depthMask)),
      depthFunc: uniqueSorted(matches.map((draw) => draw.depthFunc)),
      blendEnabled: uniqueSorted(matches.map((draw) => draw.blendEnabled)),
    },
    best,
    matchedDraws: matches.slice(0, 64).map((draw) => ({
      frame: draw.frame ?? null,
      programId: draw.programId ?? null,
      count: draw.count ?? null,
      mode: draw.mode ?? null,
      type: draw.type ?? null,
      cullFaceEnabled: draw.cullFaceEnabled,
      depthTestEnabled: draw.depthTestEnabled,
      depthMask: draw.depthMask,
      depthFunc: draw.depthFunc,
      blendEnabled: draw.blendEnabled,
      matrixMaxAbsError: rounded(draw.matrixMaxAbsError, 9),
      modelMatrix: roundedArray(draw.modelMatrix, 8),
    })),
  };
}

export function buildRfW063Report({
  probes,
  generatedAt = RF_W063_GENERATED_AT,
  runtime,
}) {
  const list = Array.isArray(probes) ? probes : [];
  const counts = {
    probes: list.length,
    runtimeCaptured: list.filter(
      (probe) => probe.checks?.runtimeCaptured,
    ).length,
    targetDrawMatched: list.filter(
      (probe) => probe.checks?.targetDrawMatched,
    ).length,
    sourceElevationPreserved: list.filter(
      (probe) => probe.checks?.sourceElevationPreserved,
    ).length,
    withinRunPixelStable: list.filter(
      (probe) => probe.checks?.withinRunPixelStable,
    ).length,
    cleanDiagnostics: list.filter(
      (probe) => probe.checks?.cleanDiagnostics,
    ).length,
  };
  return {
    schema: RF_W063_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W063_WORK_ITEM,
    issue: RF_W063_ISSUE,
    round: RF_W063_ROUND,
    generatedAt,
    status: 'FAIL',
    evidenceGrade: 'C',
    statusReason:
      '浏览器固定帧与最终 GPU uModel/draw-state 已捕获，但缺少原版同机位/'
      + 'D3D8 运行态对照；不授权任何建筑位移、缩放、隐藏或默认 NIF 状态修改。',
    productChangesApplied: RF_W063_PRODUCT_CHANGES_APPLIED,
    failureCodes: [
      'original-runtime-visual-oracle-missing',
      'default-property-descriptor-chain-unresolved',
      'terrain-source-elevation-relationship-not-a-defect-verdict',
      'no-a-grade-product-fix-authorized',
    ],
    evidenceBoundary: {
      localChromiumRun: true,
      isolatedMemoryDatabase: true,
      originalClientExecuted: false,
      originalParityClaimed: false,
      terrainGroundingChangeAuthorized: false,
      defaultNifStateInferenceAllowed: false,
    },
    failureFallback: {
      mode: 'fail-closed-read-only-product',
      onCaptureFailure:
        'exit 2 before writing; preserve existing validated output',
      onUnresolvedOriginalSemantics:
        'write FAIL arbitration report only; never apply offset/scale/hide/default state',
      productMutationAllowed: false,
    },
    originalLocator: RF_W063_ORIGINAL_LOCATOR,
    implementationRequirements: [
      '保留 TOB transformA/transformB/elevation 源权威语义，不按地形重写建筑 Y。',
      '导出链保留 E171/E160 已锁定的显式 NiStencilProperty/NiZBufferProperty 原值；'
        + '默认 descriptor 未闭合前不得猜默认 cull/depth 语义。',
      '真实 WebGL 目标 draw 的 uModel 必须等于 E172 源高程矩阵；'
        + 'cull/depth 状态必须可从运行态读出。',
      '验收必须同时包含固定相机、GPU 矩阵、draw-state、像素截图、诊断与哈希回读。',
    ],
    acceptanceVectors: RF_W063_ACCEPTANCE_VECTORS,
    runtime: runtime ?? null,
    summary: counts,
    probes: list,
  };
}

export function validateRfW063Report(report) {
  const failures = [];
  const fail = (message) => failures.push(message);
  if (report?.schema !== RF_W063_SCHEMA) fail('schema');
  if (report?.schemaVersion !== 1) fail('schemaVersion');
  if (report?.workItem !== RF_W063_WORK_ITEM) fail('workItem');
  if (report?.issue !== RF_W063_ISSUE) fail('issue');
  if (report?.round !== RF_W063_ROUND) fail('round');
  if (report?.status !== 'FAIL') fail('status');
  if (report?.evidenceGrade !== 'C') fail('evidenceGrade');
  if (report?.productChangesApplied !== false) fail('productChangesApplied');
  if (report?.failureCodes?.length !== 4) fail('failureCodes');
  if ((report?.acceptanceVectors?.length ?? 0) !== 5) {
    fail('acceptanceVectors');
  }
  const probes = report?.probes ?? [];
  if (probes.length !== 5) fail('probeCount');
  if (report?.summary?.probes !== probes.length) fail('summary.probes');
  for (const key of [
    'runtimeCaptured',
    'targetDrawMatched',
    'sourceElevationPreserved',
    'withinRunPixelStable',
    'cleanDiagnostics',
  ]) {
    if (report?.summary?.[key] !== probes.length) fail(`summary.${key}`);
  }
  for (const probe of probes) {
    const prefix = probe?.id ?? 'unknown-probe';
    if (!probe?.id) fail(`${prefix}:id`);
    if (probe?.classification?.confirmedVisibleDefect !== false) {
      fail(`${prefix}:confirmedVisibleDefect`);
    }
    if (probe?.classification?.originalParityClaimed !== false) {
      fail(`${prefix}:originalParityClaimed`);
    }
    if (probe?.classification?.productChangesAuthorized !== false) {
      fail(`${prefix}:productChangesAuthorized`);
    }
    if (probe?.checks?.runtimeCaptured !== true) {
      fail(`${prefix}:runtimeCaptured`);
    }
    if (probe?.checks?.targetDrawMatched !== true) {
      fail(`${prefix}:targetDrawMatched`);
    }
    if (probe?.checks?.sourceElevationPreserved !== true) {
      fail(`${prefix}:sourceElevationPreserved`);
    }
    if (probe?.checks?.withinRunPixelStable !== true) {
      fail(`${prefix}:withinRunPixelStable`);
    }
    if (probe?.checks?.cleanDiagnostics !== true) {
      fail(`${prefix}:cleanDiagnostics`);
    }
    const screenshot = probe?.observed?.screenshot;
    if (
      !screenshot
      || screenshot.width !== RF_W063_VIEWPORT.width
      || screenshot.height !== RF_W063_VIEWPORT.height
      || !/^[a-f0-9]{64}$/.test(String(screenshot.sha256 ?? ''))
    ) {
      fail(`${prefix}:screenshot`);
    }
  }
  return { valid: failures.length === 0, failures };
}

export function renderRfW063Markdown(report) {
  const lines = [
    `# ${report.workItem} 浏览器固定机位穿模取证（round ${report.round}）`,
    '',
    `- 状态：\`${report.status}\`；证据等级：\`${report.evidenceGrade}\`；`
      + `Issue：\`${report.issue}\``,
    `- 运行时：Chromium 固定帧，隔离内存数据库；原版运行态对照：未取得`,
    `- 产品改动：\`${report.productChangesApplied}\`；`
      + `禁止经验 Y offset / 缩放 / 隐藏 / 默认状态猜测`,
    '',
    '## 汇总',
    '',
    '| 指标 | 值 |',
    '| --- | ---: |',
    `| 探针 | ${report.summary.probes} |`,
    `| 运行态捕获 | ${report.summary.runtimeCaptured} |`,
    `| 目标 uModel draw 命中 | ${report.summary.targetDrawMatched} |`,
    `| 源高程保持 | ${report.summary.sourceElevationPreserved} |`,
    `| 同帧像素稳定 | ${report.summary.withinRunPixelStable} |`,
    `| 干净诊断 | ${report.summary.cleanDiagnostics} |`,
    '',
    '## 探针结果',
    '',
    '| 探针 | 资产 | 源高程 | 锚点地形 | uModel 误差 | cull/depth | 截图 SHA-256 |',
    '| --- | --- | ---: | ---: | ---: | --- | --- |',
  ];
  for (const probe of report.probes) {
    const matched = probe.observed?.targetDrawMatch;
    const states = matched?.drawStates;
    lines.push(
      `| \`${probe.id}\` | \`${probe.assetId}\` | `
      + `${probe.plan?.w060Screen?.elevationWorld} | `
      + `${probe.plan?.w060Screen?.anchorTerrainZ} | `
      + `${matched?.best?.matrixMaxAbsError ?? 'n/a'} | `
      + `cull=${JSON.stringify(states?.cullFaceEnabled ?? [])},`
      + `depth=${JSON.stringify(states?.depthFunc ?? [])},`
      + `mask=${JSON.stringify(states?.depthMask ?? [])} | `
      + `\`${probe.observed.screenshot.sha256}\` |`,
    );
  }
  lines.push(
    '',
    '## 证据缺口与裁决',
    '',
    '- 运行态捕获证明当前 Web 的真实 GPU 矩阵、cull/depth 原值与截图可重复；'
      + '它不是原版同机位像素或 D3D8 状态捕获。',
    '- E172 已证明 TOB 源高程权威、静态矩阵闭合；当前帧中地形与建筑的关系'
      + '不能直接升级为原版缺陷，也不能据此自动添加 Y offset。',
    '- 58 个显式 stencil 全为 `enabled=false|drawMode=3`，默认 descriptor 链'
      + '仍未闭合；禁止根据缺省猜 cull/depth。',
    '- 本轮结论保持 fail-closed，产品零改动。',
    '',
    '## 可执行验收向量',
    '',
  );
  for (const vector of report.acceptanceVectors) {
    lines.push(
      `### ${vector.id} · ${vector.probeId}`,
      '',
      `- 命令：\`${vector.command}\``,
      `- 回读：\`${vector.verifyCommand}\``,
      ...vector.assertions.map((assertion) => `- ${assertion}`),
      '',
    );
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

export function buildRfW063Manifest({
  files,
  generatedAt,
}) {
  const entries = Object.entries(files)
    .map(([name, buffer]) => ({
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  return {
    schema: RF_W063_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W063_WORK_ITEM,
    generatedAt,
    files: entries,
  };
}
