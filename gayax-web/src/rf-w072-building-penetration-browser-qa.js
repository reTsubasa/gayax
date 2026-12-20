import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { cameraOrbitOffset, GAYAX_CAMERA_SPEC } from '../public/camera-math.js';
import { buildEnvironmentModelMatrix } from '../public/world-renderer.js';
import { getEnvironmentMeshPackage } from './environment-assets.js';
import { getTerrain } from './terrain.js';
import { getTerrainHeightSampler } from './terrain-height.js';
import { WORLDS } from './worlds.js';

export const RF_W072_SCHEMA =
  'gayax-rf-w072-building-penetration-browser-qa-v1';
export const RF_W072_MANIFEST_SCHEMA =
  'gayax-rf-w072-building-penetration-browser-manifest-v1';
export const RF_W072_WORK_ITEM = 'RF-W072';
export const RF_W072_ISSUE = '#196';
export const RF_W072_ROUND = 176;
export const RF_W072_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W072_FIXED_WALL_MS = Date.UTC(2026, 11, 20, 0, 0, 0);
export const RF_W072_FIXED_RAF_MS = 160_000;
export const RF_W072_RAMP_FRAMES = 24;
export const RF_W072_VIEWPORT = Object.freeze({
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
});
export const RF_W072_CHROME_PATH =
  'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const RF_W072_CAMERA_TOLERANCE = Object.freeze({
  yaw: 0.0005,
  pitch: 0.0005,
  distance: 0.02,
  position: 0.5,
});
export const RF_W072_MATRIX_TOLERANCE = 0.002;
export const RF_W072_MIN_SCREENSHOT_BYTES = 50_000;
export const RF_W072_MIN_TARGET_PIXELS = 120;
export const RF_W072_GL_LEQUAL = 0x0203;
export const RF_W072_PRODUCT_CHANGES_APPLIED = false;
export const RF_W072_OUTPUT_RELATIVE_PATH =
  'gayax-web/output/forward-rf-w072-building-penetration-browser-qa';

export const RF_W072_ORIGINAL_LOCATOR = Object.freeze({
  clientBinary: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  clientBinarySha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  evidenceReports: Object.freeze([
    'E148',
    'E162',
    'E181',
    'E182',
    'E183',
    'RF-W063',
    'RF-W068',
    'RF-W070',
  ]),
  functions: Object.freeze([
    Object.freeze({
      name: 'FUN_00582f90',
      role: 'original TOB raw XYZ/elevation loader; E148 pinned span',
    }),
    Object.freeze({
      name: 'FUN_005749f0',
      role: 'original TOB source-elevation path; no terrain resample in span',
    }),
    Object.freeze({
      name: 'FUN_005b7c90',
      role: 'local/parent SRT composition; parent mount remains open',
    }),
    Object.freeze({
      name: 'FUN_00611010',
      role: 'NiStencilProperty and cullTableC state commit',
    }),
    Object.freeze({
      name: 'FUN_00610620',
      role: 'property descriptor read; default selector/fallback unresolved',
    }),
  ]),
  unresolved:
    'No original-client same-view pixel capture or D3D8 runtime state trace '
    + 'exists for these frames; parent mount, descriptor selector and ZENABLE '
    + 'remain fail-closed.',
});

export const RF_W072_PROBE_SPECS = Object.freeze([
  Object.freeze({
    id: 'zone299-user-point-bridge02-456',
    zoneId: '299',
    instanceId: '299:z201:456',
    assetId: 'building-es-bridge02',
    category: 'bridge-user-screenshot-point',
    title: 'Zone 299 用户截图坐标桥面与地形关系',
    observer: Object.freeze({ x: 18537, y: 8687 }),
    lookAt: Object.freeze({ x: 18566, y: 8742 }),
    camera: Object.freeze({ pitch: 0.26, distance: 74 }),
    evidenceRefs: Object.freeze([
      'E148',
      'E162',
      'E182',
      'W068',
      'RF-W070',
    ]),
    originalLocatorNote:
      'W070 用户坐标 (18537,8687) 权威地形 81.3136m；射线命中 '
      + '299:z201:456 c00-l0-p0004，三角面高程 86.7992m、净空 5.4856m。',
    requirement:
      '在用户坐标捕获真实桥面像素、目标三角形、地形接触和 GPU uModel/draw-state；'
      + '桥 deck/pier/approach 语义未闭合前不得平移桥体。',
    acceptanceVectorId: 'V-W072-01',
  }),
  Object.freeze({
    id: 'zone299-spawn-titanbridge02-48',
    zoneId: '299',
    instanceId: '299:z201:48',
    assetId: 'building-es-titanbridge02',
    category: 'bridge-spawn-sweep-offender',
    title: 'Zone 299 出生点扫描 titanbridge02 穿地命中',
    observer: Object.freeze({ x: 18611.5, y: 8133.400391 }),
    lookAt: Object.freeze({ x: 18796, y: 7839 }),
    camera: Object.freeze({ pitch: 0.35, distance: 74 }),
    evidenceRefs: Object.freeze([
      'E148',
      'E162',
      'E182',
      'W068',
      'RF-W070',
    ]),
    originalLocatorNote:
      'W070 出生点扫描在 299:z201:48 命中两个低于权威地形的三角面：'
      + 'c00-l0-p0018 净空 -13.3746m，c00-l0-p0017 净空 -37.1613m。',
    requirement:
      '从三国新手村出生点视角复现桥体穿地，保留源高程 uModel 与真实 draw-state，'
      + '区分桥体结构语义和坐标/父挂载缺陷。',
    acceptanceVectorId: 'V-W072-02',
  }),
  Object.freeze({
    id: 'zone299-stone02-72-cliff',
    zoneId: '299',
    instanceId: '299:z201:72',
    assetId: 'building-es-stone02',
    category: 'building-terrain-penetration-offender',
    title: 'Zone 299 stone02 陡坡半埋建筑',
    observer: Object.freeze({ x: 15340, y: 8310 }),
    lookAt: Object.freeze({ x: 15298, y: 8303 }),
    camera: Object.freeze({ pitch: 0.22, distance: 72 }),
    evidenceRefs: Object.freeze([
      'E148',
      'E162',
      'E181',
      'E182',
      'W068',
      'RF-W070',
    ]),
    originalLocatorNote:
      'W070 建筑 offender：299:z201:72 / building-es-stone02 / severity 84.8388m；'
      + '记录源高程 -17.47845m，锚点地形 12.7581m。',
    requirement:
      '从东侧低地机位记录建筑穿入陡坡的真实轮廓、目标可见像素和跨地形三角面；'
      + '不得按锚点地形重写建筑高程。',
    acceptanceVectorId: 'V-W072-03',
  }),
  Object.freeze({
    id: 'zone399-well02-400-slope',
    zoneId: '399',
    instanceId: '399:z303:400',
    assetId: 'group-el-well02',
    category: 'environment-group-penetration-offender',
    title: 'Zone 399 well02 环境组穿坡',
    observer: Object.freeze({ x: 11800, y: 4950 }),
    lookAt: Object.freeze({ x: 11617, y: 4890 }),
    camera: Object.freeze({ pitch: 0.3, distance: 72 }),
    evidenceRefs: Object.freeze([
      'E148',
      'E162',
      'E181',
      'E182',
      'W068',
      'RF-W070',
    ]),
    originalLocatorNote:
      'W070 P0 环境组 offender：399:z303:400 / group-el-well02 / '
      + 'severity 389.4216m；锚点地形 628.1828m，源高程 338.5505m。',
    requirement:
      '验证环境组组件继承源 placement，捕获穿坡可见像素与接触三角面；'
      + '不得按组锚点或地形整体重锚。',
    acceptanceVectorId: 'V-W072-04',
  }),
  Object.freeze({
    id: 'zone599-ep01-130-red-sand',
    zoneId: '599',
    instanceId: '599:z503:130',
    assetId: 'group-ge-ep01',
    category: 'environment-group-cluster-offender',
    title: 'Zone 599 ep01 红沙漠环境组半埋',
    observer: Object.freeze({ x: 8780, y: 4415 }),
    lookAt: Object.freeze({ x: 8723, y: 4415 }),
    camera: Object.freeze({ pitch: 0.25, distance: 64 }),
    evidenceRefs: Object.freeze([
      'E148',
      'E162',
      'E181',
      'E182',
      'W068',
      'RF-W070',
    ]),
    originalLocatorNote:
      'W070 P0 cluster：599 / group-ge-ep01，35 个组件候选、最大 37.5634m；'
      + '主探针 599:z503:130 的最大可见顶点仅高出地形约 4.15m。',
    requirement:
      '在红沙漠平坦地形捕获环境组顶部与地表相交的真实像素，'
      + '核验组组件 transform 与 NIF raw 状态边界。',
    acceptanceVectorId: 'V-W072-05',
  }),
]);

export const RF_W072_ROOT_CAUSE_LEDGER = Object.freeze([
  Object.freeze({
    id: 'RC-01-layout-transform-source-elevation',
    question: '布局变换或源高程是否被 Web 改写？',
    originalLocator:
      'E148 FUN_00582f90 / FUN_005749f0 / FUN_005b7c90；12,873 行 TOB，'
      + '39 个 TOB 文件 14,455 记录零 mismatch。',
    currentWebState:
      'W070 当前记录 mismatch=0；W072 逐探针比对真实 GPU uModel 与 E172 '
      + 'TOB/NIF 源高程矩阵。',
    counterEvidence:
      '若 Web 错误重锚/偏移，uModel 平移应偏离源高程；当前矩阵闭合只排除'
      + '直接布局改写，不能排除原版 mount parent 或桥体结构语义。',
    disposition: 'closed-for-web-source-transform-open-for-parent-mount',
    residualCode: 'E148-R01/R03/R04',
    acceptance:
      '取得原版同机位或等价的 NIF parent mount 运行态后再裁定建筑/桥体最终变换。',
  }),
  Object.freeze({
    id: 'RC-02-terrain-anchoring',
    question: '是否缺少 terrain-anchor 导致穿模？',
    originalLocator:
      'E162 4,558 候选精确复算：3,675 terrain-anchored / 883 source-elevation；'
      + '120/220/320/520 缺完整 terrain+tinfo。',
    currentWebState:
      'E148/E162 与 W070 均保留 TOB 源高程；W072 运行态 uModel 不采用地形 Y。',
    counterEvidence:
      '若将全部建筑重锚到地形，会同时破坏 E148 已闭合的源高程；地形穿过固定'
      + '源高程模型可能来自原版布局或未闭合的 terrain/parent 组合。',
    disposition: 'open-no-terrain-reanchor-authorized',
    residualCode: 'E162-RUNTIME',
    acceptance:
      '按资产类别证明原版是否采样地形/平台高度，并做同机位深度与像素对拍。',
  }),
  Object.freeze({
    id: 'RC-03-nif-visibility-pivot-export',
    question: 'NIF 几何、可见性或 pivot 是否被导出错位/漏导？',
    originalLocator:
      'E181 冻结 active-interior 导出缺口 6 模型/14 行；E148/E160 固定 NIF '
      + '可见性与形状块计数。',
    currentWebState:
      'W072 从真实环境包重算目标三角面、材质与组件；本地 ignored 旧包仍无 raw '
      + 'NIF 状态字段。',
    counterEvidence:
      '当前目标网格与源记录三角面可在运行态精确匹配；但 NIF parent/pivot、'
      + '未导出形状和资产版本差异仍不能被静态矩阵排除。',
    disposition: 'partially-closed-residual-export-and-pivot',
    residualCode: 'E181-R01..R07',
    acceptance:
      '以原版 NIF 层级、导出清单和同机位渲染逐一核对每个目标 primitive。',
  }),
  Object.freeze({
    id: 'RC-04-cull-depth-zbuffer-stencil',
    question: 'CULL/depth/ZBuffer/stencil 是否导致穿模可见性错误？',
    originalLocator:
      'E182 cullTableC=[2,3,2,3,3,2,1,1]；group 可见 2,718 primitive 中 58 '
      + '显式 stencil、2,660 缺 stencil、全部有 ZBuffer；descriptor selector open。',
    currentWebState:
      'W072 记录真实 WebGL draw-state；当前路径 opaque cull=false、'
      + 'depthTest=true、LEQUAL、depthMask=true、stencilTest=false。',
    counterEvidence:
      'W068 已保真 raw 字段但明确 gpuVisibleStateApplied=false；缺省 descriptor '
      + '链和 ZENABLE/byte18/D3D8 行为未证明，不能由观测值反推原版状态。',
    disposition: 'open-product-state-change-forbidden',
    residualCode: 'E182-R01/R02/R03/R04/R07/R08',
    acceptance:
      '闭活动 descriptor/selector/fallback、ZENABLE 与设备状态后，做 D3D8/WebGL '
      + '同机位像素差分。',
  }),
  Object.freeze({
    id: 'RC-05-zone-layer-map-stitch',
    question: 'zone/layer 拼接或地图方向是否造成目标地形关系错误？',
    originalLocator:
      'E183 49 Zone 身份、资源入口与大区分片静态图；W070 6 个室外大区 31 层、'
      + '30 底图 world-y-down 与 3 个新手村对齐闭合。',
    currentWebState:
      'W070 拒绝 5 种镜像/平移替代方案；W072 每探针直接使用各 Zone 权威 terrain '
      + 'sampler 和来源记录，不跨区猜测坐标。',
    counterEvidence:
      '当前截图的穿模位置与 W070 offender 坐标及 uModel 一致，未观察到旧 overlay '
      + '复制或跨区拼接叠加；仍不能据此声称全地图 1:1。',
    disposition: 'closed-for-selected-probes-global-parity-open',
    residualCode: 'W072-GLOBAL-MAP-PARITY',
    acceptance:
      '保持 zone 级 QA，并在原版地图/传送完整证据下逐区对拍建筑、地形与深度。',
  }),
  Object.freeze({
    id: 'RC-06-stale-local-archive-raw-state',
    question: '运行态是否读取了旧环境归档并丢失 raw NIF 状态？',
    originalLocator:
      'W068 全量新导出 61,957,096 B SHA a0a872...；旧本地归档 61,480,786 B，'
      + '无 rawNifStateSchema/rawNifState。',
    currentWebState:
      'W072 同时审计本地运行归档与临时隔离新导出；旧包在消费者标记 '
      + 'legacy-unobserved，新导出已逐 primitive 保留 raw 字段。',
    counterEvidence:
      '旧归档缺失解释运行态 raw consumer 无字段，但不能证明穿模由旧资产生成；'
      + 'GPU 仍未消费 raw effective 状态。',
    disposition: 'open-asset-refresh-decision-by-root',
    residualCode: 'W072-RAW-ARCHIVE-SUPERSESSION',
    acceptance:
      '由 root 明确批准刷新 imports 归档与发布版本，并在刷新前后对拍截图和 '
      + 'raw consumer 诊断。',
  }),
]);

export const RF_W072_ACCEPTANCE_VECTORS = Object.freeze(
  RF_W072_PROBE_SPECS.map((spec, index) => Object.freeze({
    id: spec.acceptanceVectorId,
    probeId: spec.id,
    command:
      'node gayax-web/scripts/qa-rf-w072-building-penetration-browser-qa.mjs --write',
    verifyCommand:
      'node gayax-web/scripts/qa-rf-w072-building-penetration-browser-qa.mjs --verify',
    assertions: Object.freeze([
      `固定机位捕获 ${spec.zoneId} / ${spec.instanceId} 真实 Chromium 帧`,
      `目标 draw uModel 与源高程矩阵误差 <= ${RF_W072_MATRIX_TOLERANCE}`,
      `目标可见像素 >= ${RF_W072_MIN_TARGET_PIXELS} 且隐藏目标后像素差分可回读`,
      '至少一个三角面跨地形且采样像素射线命中目标三角面',
      '记录材质、fresh raw NIF 状态、实际 WebGL draw-state 与截图哈希',
      `验证向量序号 ${index + 1} 不得在缺少原版运行态 oracle 时改写产品`,
    ]),
  })),
);

export const RF_W072_FAILURE_CODES = Object.freeze([
  'original-same-view-or-d3d8-runtime-oracle-missing',
  'nif-default-descriptor-selector-chain-open',
  'nif-gpu-visible-state-not-applied',
  'terrain-or-parent-mount-semantics-not-proven',
  'local-import-archive-legacy-unobserved',
  'no-a-grade-product-fix-authorized',
]);

export const RF_W072_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  '每个探针必须同时产出真实 Chromium 基线截图、隐藏目标截图、目标像素差分图、'
    + 'GPU uModel、draw-state、三角形/材质/raw NIF 与像素射线归因。',
  '目标可见像素必须来自同一冻结运行帧的基线/隐藏目标差分，不得用静态投影代替。',
  '保留 TOB 源高程与 E148 transform；不得按地形重写 Y、缩放、yaw 或隐藏几何。',
  'W068 fresh raw NIF 只作审计；E182 descriptor/selector/ZENABLE 未闭合前'
    + '不得修改 CULL/depth/stencil GPU 行为。',
  '本地旧归档与 fresh 新导出的差异必须单列；禁止在 QA 中覆盖 imports 归档。',
  '所有未闭合原版语义 fail-closed，产品零改动并保留具名 residual 与验收向量。',
]);

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function rounded(value, digits = 6) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  const result = Math.round(number * factor) / factor;
  return Object.is(result, -0) ? 0 : result;
}

function roundedNullable(value, digits = 6) {
  if (value === null || value === undefined || value === '') return null;
  return rounded(value, digits);
}

function roundedArray(values, digits = 6) {
  return Array.from(values ?? [], (value) => rounded(value, digits));
}

function roundedPoint(point, digits = 4) {
  return Array.isArray(point)
    ? point.map((value) => roundedNullable(value, digits))
    : null;
}

function uniqueSorted(values) {
  return Array.from(new Set(values)).sort((left, right) => {
    if (typeof left === 'number' && typeof right === 'number') {
      return left - right;
    }
    return String(left).localeCompare(String(right));
  });
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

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
  viewport = RF_W072_VIEWPORT,
) {
  const values = [
    currentCamera?.yaw,
    currentCamera?.pitch,
    currentCamera?.distance,
    desiredCamera?.yaw,
    desiredCamera?.pitch,
    desiredCamera?.distance,
  ].map(Number);
  if (!values.every(Number.isFinite)) {
    throw new TypeError('camera input plan requires six finite values');
  }
  const [
    currentYaw,
    currentPitch,
    currentDistance,
    desiredYaw,
    desiredPitch,
    desiredDistance,
  ] = values;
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

export function transformPointMat4(matrix, point) {
  const [x, y, z] = point;
  const w = finite(matrix?.[3], 0) * x
    + finite(matrix?.[7], 0) * y
    + finite(matrix?.[11], 0) * z
    + finite(matrix?.[15], 1);
  return [
    finite(matrix?.[0]) * x
      + finite(matrix?.[4]) * y
      + finite(matrix?.[8]) * z
      + finite(matrix?.[12]),
    finite(matrix?.[1]) * x
      + finite(matrix?.[5]) * y
      + finite(matrix?.[9]) * z
      + finite(matrix?.[13]),
    finite(matrix?.[2]) * x
      + finite(matrix?.[6]) * y
      + finite(matrix?.[10]) * z
      + finite(matrix?.[14]),
    w,
  ];
}

export function projectPointMat4(viewProjection, point) {
  const clip = transformPointMat4(viewProjection, point);
  if (!Number.isFinite(clip[3]) || Math.abs(clip[3]) < 1e-12) {
    return null;
  }
  const ndc = [
    clip[0] / clip[3],
    clip[1] / clip[3],
    clip[2] / clip[3],
  ];
  return {
    clip,
    ndc: roundedArray(ndc, 8),
    screenX: rounded((ndc[0] * 0.5 + 0.5) * RF_W072_VIEWPORT.width, 3),
    screenY: rounded((0.5 - ndc[1] * 0.5) * RF_W072_VIEWPORT.height, 3),
    inside:
      ndc[0] >= -1
      && ndc[0] <= 1
      && ndc[1] >= -1
      && ndc[1] <= 1
      && ndc[2] >= -1
      && ndc[2] <= 1,
  };
}

export function invertMat4(matrix) {
  if (!Array.isArray(matrix) && !ArrayBuffer.isView(matrix)) return null;
  const m = Array.from(matrix, Number);
  if (m.length !== 16 || !m.every(Number.isFinite)) return null;
  const inv = new Array(16).fill(0);
  inv[0] = m[5] * m[10] * m[15]
    - m[5] * m[11] * m[14]
    - m[9] * m[6] * m[15]
    + m[9] * m[7] * m[14]
    + m[13] * m[6] * m[11]
    - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15]
    + m[4] * m[11] * m[14]
    + m[8] * m[6] * m[15]
    - m[8] * m[7] * m[14]
    - m[12] * m[6] * m[11]
    + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15]
    - m[4] * m[11] * m[13]
    - m[8] * m[5] * m[15]
    + m[8] * m[7] * m[13]
    + m[12] * m[5] * m[11]
    - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14]
    + m[4] * m[10] * m[13]
    + m[8] * m[5] * m[14]
    - m[8] * m[6] * m[13]
    - m[12] * m[5] * m[10]
    + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15]
    + m[1] * m[11] * m[14]
    + m[9] * m[2] * m[15]
    - m[9] * m[3] * m[14]
    - m[13] * m[2] * m[11]
    + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15]
    - m[0] * m[11] * m[14]
    - m[8] * m[2] * m[15]
    + m[8] * m[3] * m[14]
    + m[12] * m[2] * m[11]
    - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15]
    + m[0] * m[11] * m[13]
    + m[8] * m[1] * m[15]
    - m[8] * m[3] * m[13]
    - m[12] * m[1] * m[11]
    + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14]
    - m[0] * m[10] * m[13]
    - m[8] * m[1] * m[14]
    + m[8] * m[2] * m[13]
    + m[12] * m[1] * m[10]
    - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15]
    - m[1] * m[7] * m[14]
    - m[5] * m[2] * m[15]
    + m[5] * m[3] * m[14]
    + m[13] * m[2] * m[7]
    - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15]
    + m[0] * m[7] * m[14]
    + m[4] * m[2] * m[15]
    - m[4] * m[3] * m[14]
    - m[12] * m[2] * m[7]
    + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15]
    - m[0] * m[7] * m[13]
    - m[4] * m[1] * m[15]
    + m[4] * m[3] * m[13]
    + m[12] * m[1] * m[7]
    - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14]
    + m[0] * m[6] * m[13]
    + m[4] * m[1] * m[14]
    - m[4] * m[2] * m[13]
    - m[12] * m[1] * m[6]
    + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11]
    + m[1] * m[7] * m[10]
    + m[5] * m[2] * m[11]
    - m[5] * m[3] * m[10]
    - m[9] * m[2] * m[7]
    + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11]
    - m[0] * m[7] * m[10]
    - m[4] * m[2] * m[11]
    + m[4] * m[3] * m[10]
    + m[8] * m[2] * m[7]
    - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11]
    + m[0] * m[7] * m[9]
    + m[4] * m[1] * m[11]
    - m[4] * m[3] * m[9]
    - m[8] * m[1] * m[7]
    + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10]
    - m[0] * m[6] * m[9]
    - m[4] * m[1] * m[10]
    + m[4] * m[2] * m[9]
    + m[8] * m[1] * m[6]
    - m[8] * m[2] * m[5];
  let determinant = m[0] * inv[0]
    + m[1] * inv[4]
    + m[2] * inv[8]
    + m[3] * inv[12];
  if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-18) {
    return null;
  }
  determinant = 1 / determinant;
  return inv.map((value) => value * determinant);
}

export function screenPixelRay(
  viewProjection,
  pixelX,
  pixelY,
  width = RF_W072_VIEWPORT.width,
  height = RF_W072_VIEWPORT.height,
) {
  const inverse = invertMat4(viewProjection);
  if (!inverse) return null;
  const ndcX = ((pixelX + 0.5) / width) * 2 - 1;
  const ndcY = 1 - ((pixelY + 0.5) / height) * 2;
  const near = transformPointMat4(inverse, [ndcX, ndcY, -1]);
  const far = transformPointMat4(inverse, [ndcX, ndcY, 1]);
  if (
    Math.abs(near[3]) < 1e-12
    || Math.abs(far[3]) < 1e-12
  ) {
    return null;
  }
  const origin = [near[0] / near[3], near[1] / near[3], near[2] / near[3]];
  const farWorld = [far[0] / far[3], far[1] / far[3], far[2] / far[3]];
  const delta = [
    farWorld[0] - origin[0],
    farWorld[1] - origin[1],
    farWorld[2] - origin[2],
  ];
  const length = Math.hypot(...delta);
  if (!Number.isFinite(length) || length <= 1e-12) return null;
  return {
    origin,
    direction: delta.map((value) => value / length),
  };
}

export function rayTriangleIntersection(origin, direction, a, b, c) {
  const edge1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const edge2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const p = [
    direction[1] * edge2[2] - direction[2] * edge2[1],
    direction[2] * edge2[0] - direction[0] * edge2[2],
    direction[0] * edge2[1] - direction[1] * edge2[0],
  ];
  const determinant =
    edge1[0] * p[0] + edge1[1] * p[1] + edge1[2] * p[2];
  if (Math.abs(determinant) < 1e-10) return null;
  const inverse = 1 / determinant;
  const tVector = [
    origin[0] - a[0],
    origin[1] - a[1],
    origin[2] - a[2],
  ];
  const u = (
    tVector[0] * p[0] + tVector[1] * p[1] + tVector[2] * p[2]
  ) * inverse;
  if (u < -1e-7 || u > 1 + 1e-7) return null;
  const q = [
    tVector[1] * edge1[2] - tVector[2] * edge1[1],
    tVector[2] * edge1[0] - tVector[0] * edge1[2],
    tVector[0] * edge1[1] - tVector[1] * edge1[0],
  ];
  const v = (
    direction[0] * q[0] + direction[1] * q[1] + direction[2] * q[2]
  ) * inverse;
  if (v < -1e-7 || u + v > 1 + 1e-7) return null;
  const distance = (
    edge2[0] * q[0] + edge2[1] * q[1] + edge2[2] * q[2]
  ) * inverse;
  if (!Number.isFinite(distance) || distance <= 1e-6) return null;
  return {
    distance,
    u,
    v,
    barycentric: [1 - u - v, u, v],
    point: [
      origin[0] + direction[0] * distance,
      origin[1] + direction[1] * distance,
      origin[2] + direction[2] * distance,
    ],
  };
}

export function rayTerrainIntersection(
  origin,
  direction,
  sampleTerrain,
  { maxDistance = 1400, step = 1 } = {},
) {
  let previous = 0;
  let previousGap = origin[1] - Number(sampleTerrain(origin[0], origin[2]));
  if (!Number.isFinite(previousGap)) return null;
  for (
    let distance = step;
    distance <= maxDistance;
    distance += step
  ) {
    const x = origin[0] + direction[0] * distance;
    const y = origin[1] + direction[1] * distance;
    const z = origin[2] + direction[2] * distance;
    const terrainY = Number(sampleTerrain(x, z));
    if (!Number.isFinite(terrainY)) {
      previous = distance;
      previousGap = Number.NaN;
      continue;
    }
    const gap = y - terrainY;
    if (Number.isFinite(previousGap) && gap <= 0 && previousGap > 0) {
      let low = previous;
      let high = distance;
      for (let iteration = 0; iteration < 18; iteration += 1) {
        const middle = (low + high) * 0.5;
        const middleX = origin[0] + direction[0] * middle;
        const middleY = origin[1] + direction[1] * middle;
        const middleZ = origin[2] + direction[2] * middle;
        const middleGap =
          middleY - Number(sampleTerrain(middleX, middleZ));
        if (middleGap <= 0) high = middle;
        else low = middle;
      }
      const t = high;
      return {
        distance: t,
        point: [
          origin[0] + direction[0] * t,
          origin[1] + direction[1] * t,
          origin[2] + direction[2] * t,
        ],
      };
    }
    previous = distance;
    previousGap = gap;
  }
  return null;
}

function edgeTerrainIntersection(
  start,
  end,
  startGap,
  endGap,
  sampleTerrain,
) {
  if (!(startGap < 0 && endGap > 0) && !(startGap > 0 && endGap < 0)) {
    return null;
  }
  let low = 0;
  let high = 1;
  let lowGap = startGap;
  for (let iteration = 0; iteration < 18; iteration += 1) {
    const middle = (low + high) * 0.5;
    const point = [
      start[0] + (end[0] - start[0]) * middle,
      start[1] + (end[1] - start[1]) * middle,
      start[2] + (end[2] - start[2]) * middle,
    ];
    const middleGap = point[1] - sampleTerrain(point[0], point[2]);
    if ((lowGap < 0 && middleGap <= 0) || (lowGap > 0 && middleGap >= 0)) {
      low = middle;
      lowGap = middleGap;
    } else {
      high = middle;
    }
  }
  const parameter = (low + high) * 0.5;
  const point = [
    start[0] + (end[0] - start[0]) * parameter,
    start[1] + (end[1] - start[1]) * parameter,
    start[2] + (end[2] - start[2]) * parameter,
  ];
  return {
    parameter: rounded(parameter, 8),
    world: roundedPoint(point, 6),
    terrainY: rounded(sampleTerrain(point[0], point[2]), 6),
    gap: rounded(
      point[1] - sampleTerrain(point[0], point[2]),
      8,
    ),
  };
}

function compactRawState(rawNifState) {
  return rawNifState ? structuredClone(rawNifState) : null;
}

function primitiveDescriptor({
  primitiveId,
  subPrimitive,
  batch,
  packagePrimitive,
  freshPrimitive,
}) {
  const metadata = freshPrimitive ?? packagePrimitive ?? {};
  return {
    primitiveId: primitiveId ?? null,
    componentIndex:
      metadata.componentIndex ?? subPrimitive?.componentIndex ?? null,
    componentId:
      metadata.componentId ?? subPrimitive?.componentId ?? null,
    shapeBlockIndex:
      metadata.shapeBlockIndex ?? subPrimitive?.shapeBlockIndex ?? null,
    materialId: metadata.materialId ?? null,
    materialName:
      metadata.material?.name
      ?? subPrimitive?.sourceMaterialName
      ?? null,
    textureId:
      metadata.textureId
      ?? batch?.texture?.id
      ?? null,
    textureFileName: batch?.texture?.fileName ?? null,
    rawNifState: compactRawState(metadata.rawNifState),
    freshRawSource: freshPrimitive
      ? 'isolated-fresh-import-schema-1'
      : 'legacy-unobserved',
  };
}

export function analyzeTargetGeometry({
  renderData,
  meshPackage,
  freshPackage = null,
  modelMatrix,
  sampleTerrain,
  lookAt = { x: 0, y: 0 },
}) {
  const packagePrimitives = new Map(
    (meshPackage?.lods?.[0]?.primitives ?? []).map(
      (primitive) => [primitive.id, primitive],
    ),
  );
  const freshPrimitives = new Map(
    (freshPackage?.lods?.[0]?.primitives ?? []).map(
      (primitive) => [primitive.id, primitive],
    ),
  );
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let vertexCount = 0;
  let below3 = 0;
  let above3 = 0;
  let minGap = Infinity;
  let maxGap = -Infinity;
  let deepestVertex = null;
  let highestVertex = null;
  const triangles = [];
  let scanTriangleIndex = 0;

  for (const batch of renderData?.batches ?? []) {
    for (let index = 0; index < batch.vertexCount; index += 1) {
      const offset = index * 8;
      const world = transformPointMat4(modelMatrix, [
        batch.interleaved[offset],
        batch.interleaved[offset + 1],
        batch.interleaved[offset + 2],
      ]).slice(0, 3);
      const terrainY = Number(sampleTerrain(world[0], world[2]));
      if (!Number.isFinite(terrainY)) continue;
      const gap = world[1] - terrainY;
      vertexCount += 1;
      if (gap < -3) below3 += 1;
      if (gap > 3) above3 += 1;
      if (gap < minGap) {
        minGap = gap;
        deepestVertex = {
          world: roundedPoint(world, 4),
          terrainY: rounded(terrainY, 4),
          gap: rounded(gap, 4),
        };
      }
      if (gap > maxGap) {
        maxGap = gap;
        highestVertex = {
          world: roundedPoint(world, 4),
          terrainY: rounded(terrainY, 4),
          gap: rounded(gap, 4),
        };
      }
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis], world[axis]);
        max[axis] = Math.max(max[axis], world[axis]);
      }
    }
    for (const subPrimitive of batch.subPrimitives ?? []) {
      const primitiveId = subPrimitive.primitiveId ?? null;
      const descriptor = primitiveDescriptor({
        primitiveId,
        subPrimitive,
        batch,
        packagePrimitive: packagePrimitives.get(primitiveId),
        freshPrimitive: freshPrimitives.get(primitiveId),
      });
      const start = Number(subPrimitive.indexOffset) || 0;
      const end = start + (Number(subPrimitive.indexCount) || 0);
      for (let index = start; index + 2 < end; index += 3) {
        const ia = batch.indices[index];
        const ib = batch.indices[index + 1];
        const ic = batch.indices[index + 2];
        const local = [ia, ib, ic].map((vertexIndex) => {
          const offset = vertexIndex * 8;
          return [
            batch.interleaved[offset],
            batch.interleaved[offset + 1],
            batch.interleaved[offset + 2],
          ];
        });
        const world = local.map((point) => (
          transformPointMat4(modelMatrix, point).slice(0, 3)
        ));
        const terrain = world.map((point) => (
          Number(sampleTerrain(point[0], point[2]))
        ));
        const gaps = world.map((point, vertex) => point[1] - terrain[vertex]);
        const triangleMin = Math.min(...gaps);
        const triangleMax = Math.max(...gaps);
        triangles.push({
          scanTriangleIndex,
          localIndices: [ia, ib, ic],
          worldVertices: world,
          terrainHeights: terrain,
          gaps,
          triangleMin,
          triangleMax,
          descriptor,
        });
        scanTriangleIndex += 1;
      }
    }
  }

  const mixedTriangles = triangles.filter((triangle) => (
    triangle.triangleMin < -3 && triangle.triangleMax > 3
  ));
  const targetX = finite(lookAt?.x, 0);
  const targetZ = finite(lookAt?.y, 0);
  const distanceToLookAt = (triangle) => {
    const centerX = (
      triangle.worldVertices[0][0]
      + triangle.worldVertices[1][0]
      + triangle.worldVertices[2][0]
    ) / 3;
    const centerZ = (
      triangle.worldVertices[0][2]
      + triangle.worldVertices[1][2]
      + triangle.worldVertices[2][2]
    ) / 3;
    return Math.hypot(centerX - targetX, centerZ - targetZ);
  };
  const contactTriangle = mixedTriangles
    .slice()
    .sort((left, right) => (
      distanceToLookAt(left) - distanceToLookAt(right)
      || (right.triangleMax - right.triangleMin)
        - (left.triangleMax - left.triangleMin)
    ))[0] ?? null;
  const deepestTriangle = triangles
    .slice()
    .sort((left, right) => left.triangleMin - right.triangleMin)[0] ?? null;

  const describeTriangle = (triangle, includeIntersections = false) => {
    if (!triangle) return null;
    const base = {
      scanTriangleIndex: triangle.scanTriangleIndex,
      localIndices: [...triangle.localIndices],
      worldVertices: triangle.worldVertices.map(
        (point) => roundedPoint(point, 4),
      ),
      terrainHeights: roundedArray(triangle.terrainHeights, 4),
      gaps: roundedArray(triangle.gaps, 4),
      minimumGap: rounded(triangle.triangleMin, 4),
      maximumGap: rounded(triangle.triangleMax, 4),
      ...triangle.descriptor,
    };
    if (!includeIntersections) return base;
    const edges = [
      [0, 1, 'v0-v1'],
      [1, 2, 'v1-v2'],
      [2, 0, 'v2-v0'],
    ];
    const intersections = [];
    for (const [left, right, label] of edges) {
      const intersection = edgeTerrainIntersection(
        triangle.worldVertices[left],
        triangle.worldVertices[right],
        triangle.gaps[left],
        triangle.gaps[right],
        sampleTerrain,
      );
      if (intersection) {
        intersections.push({ edge: label, ...intersection });
      }
    }
    return {
      ...base,
      terrainIntersections: intersections,
    };
  };

  return {
    summary: {
      verticesScanned: vertexCount,
      trianglesScanned: triangles.length,
      contactTriangleCount: mixedTriangles.length,
      verticesBelow3: below3,
      verticesAbove3: above3,
      minimumTerrainGap: rounded(minGap, 4),
      maximumTerrainGap: rounded(maxGap, 4),
      worldAabb: {
        min: roundedPoint(min, 4),
        max: roundedPoint(max, 4),
      },
      deepestVertex,
      highestVertex,
      contactTriangle: describeTriangle(contactTriangle, true),
      deepestTriangle: describeTriangle(deepestTriangle, false),
    },
    triangles,
  };
}

export function sampleTargetPixelRays({
  pixels,
  viewProjection,
  triangles,
  sampleTerrain,
  width = RF_W072_VIEWPORT.width,
  height = RF_W072_VIEWPORT.height,
}) {
  const samples = Array.isArray(pixels) ? pixels : [];
  let raysBuilt = 0;
  let targetHits = 0;
  let terrainHits = 0;
  let targetNearest = 0;
  let terrainOccludes = 0;
  let terrainUnavailableForTarget = 0;
  let terrainCrossingTargetHits = 0;
  let terrainCrossingTargetNearest = 0;
  let minimumModelDistance = Infinity;
  let minimumSurfaceSeparation = Infinity;
  const reported = [];
  for (const pixel of samples) {
    const ray = screenPixelRay(
      viewProjection,
      pixel.x,
      pixel.y,
      width,
      height,
    );
    if (!ray) continue;
    raysBuilt += 1;
    let targetHit = null;
    for (const triangle of triangles) {
      const hit = rayTriangleIntersection(
        ray.origin,
        ray.direction,
        triangle.worldVertices[0],
        triangle.worldVertices[1],
        triangle.worldVertices[2],
      );
      if (hit && (!targetHit || hit.distance < targetHit.distance)) {
        targetHit = {
          ...hit,
          triangle,
        };
      }
    }
    if (!targetHit) continue;
    targetHits += 1;
    const targetGaps = targetHit.triangle.gaps ?? (
      (targetHit.triangle.worldVertices ?? []).map((point) => (
        point[1] - Number(sampleTerrain(point[0], point[2]))
      ))
    );
    const targetTriangleMin = targetGaps.length > 0
      ? Math.min(...targetGaps)
      : Number.NaN;
    const targetTriangleMax = targetGaps.length > 0
      ? Math.max(...targetGaps)
      : Number.NaN;
    const terrainCrossing = (
      Number.isFinite(targetTriangleMin)
      && Number.isFinite(targetTriangleMax)
      && targetTriangleMin < 0
      && targetTriangleMax > 0
    );
    if (terrainCrossing) terrainCrossingTargetHits += 1;
    minimumModelDistance = Math.min(
      minimumModelDistance,
      targetHit.distance,
    );
    const terrainHit = rayTerrainIntersection(
      ray.origin,
      ray.direction,
      sampleTerrain,
    );
    if (terrainHit) terrainHits += 1;
    let separation = null;
    if (!terrainHit) {
      terrainUnavailableForTarget += 1;
      targetNearest += 1;
    } else {
      separation = targetHit.distance - terrainHit.distance;
      minimumSurfaceSeparation = Math.min(
        minimumSurfaceSeparation,
        Math.abs(separation),
      );
      if (targetHit.distance <= terrainHit.distance + 0.05) {
        targetNearest += 1;
        if (terrainCrossing) terrainCrossingTargetNearest += 1;
      } else {
        terrainOccludes += 1;
      }
    }
    if (reported.length < 8) {
      reported.push({
        pixel: { x: pixel.x, y: pixel.y, colorDelta: pixel.delta },
        modelDistance: rounded(targetHit.distance, 4),
        terrainDistance: terrainHit
          ? rounded(terrainHit.distance, 4)
          : null,
        targetMinusTerrain: roundedNullable(separation, 4),
        triangleIndex: targetHit.triangle.scanTriangleIndex,
        primitiveId: targetHit.triangle.descriptor.primitiveId,
        materialId: targetHit.triangle.descriptor.materialId,
        textureId: targetHit.triangle.descriptor.textureId,
        terrainCrossing,
        terrainGaps: roundedArray(targetGaps, 4),
        hitPoint: roundedPoint(targetHit.point, 4),
      });
    }
  }
  return {
    sampledPixels: samples.length,
    raysBuilt,
    targetHits,
    terrainHits,
    targetNearest,
    terrainOccludes,
    terrainUnavailableForTarget,
    terrainCrossingTargetHits,
    terrainCrossingTargetNearest,
    minimumModelDistance: roundedNullable(minimumModelDistance, 4),
    minimumSurfaceSeparation: roundedNullable(minimumSurfaceSeparation, 4),
    samples: reported,
  };
}

export function compareRgbaPixels(left, right, width, height) {
  if (!left || !right || left.length !== right.length) {
    throw new RangeError('RGBA buffers must have equal length');
  }
  const pixelCount = width * height;
  if (left.length !== pixelCount * 4) {
    throw new RangeError('RGBA buffer length must match viewport');
  }
  const deltas = new Uint16Array(pixelCount);
  let changedPixels = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const offset = pixel * 4;
    const delta = Math.abs(left[offset] - right[offset])
      + Math.abs(left[offset + 1] - right[offset + 1])
      + Math.abs(left[offset + 2] - right[offset + 2])
      + Math.abs(left[offset + 3] - right[offset + 3]);
    if (delta > 0) {
      changedPixels += 1;
      deltas[pixel] = Math.min(65535, delta);
      const x = pixel % width;
      const y = Math.floor(pixel / width);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  const isChanged = (x, y) => (
    x >= 0
    && x < width
    && y >= 0
    && y < height
    && deltas[y * width + x] > 0
  );
  const interiorPixels = [];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const pixel = y * width + x;
      if (deltas[pixel] === 0) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          if (isChanged(x + dx, y + dy)) neighbors += 1;
        }
      }
      if (neighbors === 8) {
        interiorPixels.push({
          x,
          y,
          delta: deltas[pixel],
        });
      }
    }
  }
  interiorPixels.sort((a, b) => b.delta - a.delta || a.y - b.y || a.x - b.x);
  const step = Math.max(1, Math.floor(interiorPixels.length / 96));
  const raySamples = [];
  for (
    let index = 0;
    index < interiorPixels.length && raySamples.length < 64;
    index += step
  ) {
    raySamples.push(interiorPixels[index]);
  }
  return {
    width,
    height,
    changedPixels,
    changedRatio: rounded(changedPixels / pixelCount, 6),
    boundingBox: changedPixels > 0
      ? { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 }
      : null,
    interiorPixelCount: interiorPixels.length,
    raySamples,
    deltas,
  };
}

export function buildTargetDiffMask({
  baselineData,
  hiddenData,
  width,
  height,
}) {
  const changed = new Uint8Array(width * height);
  let count = 0;
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const offset = pixel * 4;
    if (
      baselineData[offset] !== hiddenData[offset]
      || baselineData[offset + 1] !== hiddenData[offset + 1]
      || baselineData[offset + 2] !== hiddenData[offset + 2]
      || baselineData[offset + 3] !== hiddenData[offset + 3]
    ) {
      changed[pixel] = 1;
      count += 1;
    }
  }
  return { mask: changed, changedPixels: count };
}

export function countTargetMaskNearScreenPoint({
  mask,
  width,
  height,
  point,
  radius = 8,
}) {
  if (!mask || !point || !Number.isFinite(point.screenX)) {
    return { pixel: null, count: 0 };
  }
  const centerX = Math.round(point.screenX);
  const centerY = Math.round(point.screenY);
  let count = 0;
  for (let y = centerY - radius; y <= centerY + radius; y += 1) {
    if (y < 0 || y >= height) continue;
    for (let x = centerX - radius; x <= centerX + radius; x += 1) {
      if (x < 0 || x >= width) continue;
      if (mask[y * width + x]) count += 1;
    }
  }
  return {
    pixel: { x: centerX, y: centerY },
    radius,
    count,
  };
}

function compactW070Evidence(w070Report, spec) {
  const incident = w070Report?.screenshotIncident;
  const spawn = w070Report?.spawnSweep?.rows?.find(
    (row) => row.zoneId === spec.zoneId && row.hits?.some(
      (hit) => hit.instanceId === spec.instanceId,
    ),
  );
  const cluster = (w070Report?.offenderClusters ?? []).find((row) => (
    row.domain === 'outdoor'
    && row.zoneId === spec.zoneId
    && row.assetId === spec.assetId
  ));
  return {
    screenshotIncident:
      spec.id === RF_W072_PROBE_SPECS[0].id && incident
        ? structuredClone(incident)
        : null,
    spawnSweep: spawn
      ? {
        point: spawn.point,
        terrainZ: spawn.terrainZ,
        hits: (spawn.hits ?? []).filter(
          (hit) => hit.instanceId === spec.instanceId,
        ),
        aboveGroundHitCount: spawn.aboveGroundHitCount,
        productFixAuthorized: spawn.productFixAuthorized,
      }
      : null,
    cluster: cluster
      ? {
        key: cluster.key,
        groundingCandidateCount: cluster.groundingCandidateCount,
        maxSeverityMeters: cluster.maxSeverityMeters,
        highestTriagePriority: cluster.highestTriagePriority,
        sampleRefs: (cluster.sampleRefs ?? []).filter(
          (entry) => entry.instanceId === spec.instanceId,
        ),
        requiredNextEvidence: [...(cluster.requiredNextEvidence ?? [])],
        remediationStatus: cluster.remediationStatus,
      }
      : null,
  };
}

export function buildRfW072ProbePlan({
  w070Report,
  worlds = WORLDS,
  specs = RF_W072_PROBE_SPECS,
  meshPackageForAsset = getEnvironmentMeshPackage,
  terrainForZone = getTerrain,
} = {}) {
  assert.ok(w070Report, 'W070 report is required');
  assert.equal(w070Report.status, 'FAIL', 'W070 candidate report must remain FAIL');
  assert.ok(
    Number(w070Report.summary?.activeZonesEvaluated ?? 0) >= 17,
    'W070 must cover 17 active zones',
  );
  return specs.map((spec) => {
    const world = worlds instanceof Map
      ? worlds.get(spec.zoneId)
      : worlds?.[spec.zoneId];
    assert.ok(world, `world missing for Zone ${spec.zoneId}`);
    const records = world.environmentScene?.records ?? [];
    const record = records.find(
      (candidate) => candidate.instanceId === spec.instanceId,
    );
    assert.ok(record, `world record missing for ${spec.instanceId}`);
    assert.equal(record.assetId, spec.assetId);
    const mesh = meshPackageForAsset(spec.assetId);
    assert.ok(mesh?.bounds, `mesh package missing for ${spec.assetId}`);
    const terrain = terrainForZone(spec.zoneId);
    const sampler = getTerrainHeightSampler(terrain);
    assert.ok(sampler, `terrain sampler missing for Zone ${spec.zoneId}`);
    const observerTerrain = sampler.sample(spec.observer.x, spec.observer.y);
    const lookAtTerrain = sampler.sample(spec.lookAt.x, spec.lookAt.y);
    assert.ok(observerTerrain, `observer terrain missing for ${spec.id}`);
    assert.ok(lookAtTerrain, `lookAt terrain missing for ${spec.id}`);
    assert.ok(
      spec.camera.distance >= GAYAX_CAMERA_SPEC.minDistance / 20
      && spec.camera.distance <= GAYAX_CAMERA_SPEC.maxDistance / 20,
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
      Math.abs(matrix[13] - elevation) < RF_W072_MATRIX_TOLERANCE,
      `source elevation not authoritative for ${spec.instanceId}`,
    );
    const target = [
      spec.observer.x,
      observerTerrain.z
        + GAYAX_CAMERA_SPEC.heightOffset / 20,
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
        viewport: { ...RF_W072_VIEWPORT },
      },
      record: {
        instanceId: record.instanceId,
        kind: record.kind,
        assetId: record.assetId,
        sourceZoneId: record.sourceZoneId,
        x: rounded(record.x),
        y: rounded(record.y),
        elevationWorld: rounded(elevation),
        yawRadians: rounded(record.yawRadians),
        scale: rounded(record.scale),
        flags: record.flags ?? 0,
        raw: record.raw ?? null,
      },
      meshBounds: structuredClone(mesh.bounds),
      recommendedScale: mesh.recommendedScale,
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
        desiredEyeClearance: rounded(desiredEye[1] - desiredEyeTerrain.z),
      },
      w070Evidence: compactW070Evidence(w070Report, spec),
      screenshot: `${spec.id}.png`,
      targetHiddenScreenshot: `${spec.id}-target-hidden.png`,
      targetDiffScreenshot: `${spec.id}-target-diff.png`,
    };
  });
}

function matrixMaxAbsError(left, right) {
  if (
    (!Array.isArray(left) && !ArrayBuffer.isView(left))
    || (!Array.isArray(right) && !ArrayBuffer.isView(right))
    || left.length !== 16
    || right.length !== 16
  ) {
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

export function matchCapturedTargetDraws(
  draws,
  expectedMatrix,
  tolerance = RF_W072_MATRIX_TOLERANCE,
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
      stencilTestEnabled: uniqueSorted(
        matches.map((draw) => draw.stencilTestEnabled),
      ),
    },
    best,
    matchedDraws: matches.slice(0, 64).map((draw) => ({
      frame: draw.frame ?? null,
      programId: draw.programId ?? null,
      count: draw.count ?? null,
      mode: draw.mode ?? null,
      type: draw.type ?? null,
      offset: draw.offset ?? null,
      cullFaceEnabled: draw.cullFaceEnabled,
      depthTestEnabled: draw.depthTestEnabled,
      depthMask: draw.depthMask,
      depthFunc: draw.depthFunc,
      blendEnabled: draw.blendEnabled,
      stencilTestEnabled: draw.stencilTestEnabled,
      matrixMaxAbsError: rounded(draw.matrixMaxAbsError, 9),
      modelMatrix: roundedArray(draw.modelMatrix, 8),
      viewProjection: draw.viewProjection
        ? roundedArray(draw.viewProjection, 8)
        : null,
    })),
  };
}

export function buildRfW072Report({
  probes,
  generatedAt = RF_W072_GENERATED_AT,
  runtime,
  rawNifBoundary = null,
}) {
  const list = Array.isArray(probes) ? probes : [];
  const checkKeys = [
    'runtimeCaptured',
    'targetDrawMatched',
    'sourceElevationPreserved',
    'withinRunPixelStable',
    'targetVisible',
    'rayAttributionConfirmed',
    'geometryTerrainContact',
    'rawNifBoundaryRecorded',
    'cleanDiagnostics',
  ];
  const summary = {
    probes: list.length,
  };
  for (const key of checkKeys) {
    summary[key] = list.filter((probe) => probe.checks?.[key]).length;
  }
  summary.visiblePixelsTotal = list.reduce(
    (total, probe) => total + (probe.observed?.visibility?.changedPixels ?? 0),
    0,
  );
  summary.contactTrianglesTotal = list.reduce(
    (total, probe) => total
      + (probe.observed?.targetGeometry?.contactTriangleCount ?? 0),
    0,
  );
  return {
    schema: RF_W072_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W072_WORK_ITEM,
    issue: RF_W072_ISSUE,
    round: RF_W072_ROUND,
    generatedAt,
    status: 'FAIL',
    evidenceGrade: 'C',
    captureStatus: 'PASS',
    verdict:
      'visible-current-web-penetration-reproduced-no-product-fix-authorized',
    statusReason:
      '真实 Chromium 已复现当前 Web 可见目标与地形交叠并完成像素/射线归因；'
      + '缺原版同机位/D3D8 状态、NIF descriptor 链与 parent mount 证据，保持 '
      + 'fail-closed，不授权任何坐标、缩放、隐藏或 GPU 状态修改。',
    productChangesApplied: RF_W072_PRODUCT_CHANGES_APPLIED,
    failureCodes: [...RF_W072_FAILURE_CODES],
    evidenceBoundary: {
      localChromiumRun: true,
      isolatedMemoryDatabase: true,
      realBaselineAndTargetHiddenDiff: true,
      isolatedFreshRawNifImport: true,
      localImportsArchiveModified: false,
      originalClientExecuted: false,
      originalParityClaimed: false,
      productFixAuthorized: false,
      terrainAnchorAuthorized: false,
      defaultNifStateInferenceAllowed: false,
    },
    failureFallback: {
      mode: 'fail-closed-read-only-product',
      onCaptureOrInvariantFailure:
        'exit 2 before publishing; preserve existing validated output',
      onUnresolvedOriginalSemantics:
        'write FAIL arbitration report only; never rewrite transform, terrain, visibility or raw state',
      productMutationAllowed: false,
    },
    originalLocator: RF_W072_ORIGINAL_LOCATOR,
    implementationRequirements: [...RF_W072_IMPLEMENTATION_REQUIREMENTS],
    rootCauseLedger: RF_W072_ROOT_CAUSE_LEDGER.map(
      (entry) => structuredClone(entry),
    ),
    acceptanceVectors: RF_W072_ACCEPTANCE_VECTORS.map(
      (entry) => structuredClone(entry),
    ),
    rawNifBoundary,
    versionMapping: {
      changed: false,
      baselineVersion: '0.5.9',
      proposedFixType: 'patch',
      proposedMinimumVersion: '0.5.10',
      versionAssignmentRequiresRootApproval: true,
      note:
        '本轮产品零改动且源文件哈希未变；若后续原版证据授权修复，'
        + '由 root 将最小产品补丁映射到补丁版本并记录变更。',
    },
    runtime: runtime ?? null,
    summary,
    probes: list,
  };
}

export function validateRfW072Report(report) {
  const failures = [];
  const fail = (message) => failures.push(message);
  if (report?.schema !== RF_W072_SCHEMA) fail('schema');
  if (report?.schemaVersion !== 1) fail('schemaVersion');
  if (report?.workItem !== RF_W072_WORK_ITEM) fail('workItem');
  if (report?.issue !== RF_W072_ISSUE) fail('issue');
  if (report?.round !== RF_W072_ROUND) fail('round');
  if (report?.status !== 'FAIL') fail('status');
  if (report?.evidenceGrade !== 'C') fail('evidenceGrade');
  if (report?.captureStatus !== 'PASS') fail('captureStatus');
  if (report?.productChangesApplied !== false) fail('productChangesApplied');
  if (!Array.isArray(report?.failureCodes) || report.failureCodes.length < 5) {
    fail('failureCodes');
  }
  if ((report?.rootCauseLedger?.length ?? 0) !== 6) fail('rootCauseLedger');
  if ((report?.acceptanceVectors?.length ?? 0) !== 5) {
    fail('acceptanceVectors');
  }
  if (
    report?.evidenceBoundary?.originalParityClaimed !== false
    || report?.evidenceBoundary?.productFixAuthorized !== false
    || report?.evidenceBoundary?.localImportsArchiveModified !== false
  ) {
    fail('evidenceBoundary');
  }
  const probes = report?.probes ?? [];
  if (probes.length !== 5) fail('probeCount');
  if (report?.summary?.probes !== probes.length) fail('summary.probes');
  for (const key of [
    'runtimeCaptured',
    'targetDrawMatched',
    'sourceElevationPreserved',
    'withinRunPixelStable',
    'targetVisible',
    'rayAttributionConfirmed',
    'geometryTerrainContact',
    'rawNifBoundaryRecorded',
    'cleanDiagnostics',
  ]) {
    if (report?.summary?.[key] !== probes.length) fail(`summary.${key}`);
  }
  for (const probe of probes) {
    const prefix = probe?.id ?? 'unknown-probe';
    if (!probe?.id) fail(`${prefix}:id`);
    if (probe?.classification?.visibleCurrentWebIntersectionObserved !== true) {
      fail(`${prefix}:visibleCurrentWebIntersectionObserved`);
    }
    if (probe?.classification?.confirmedOriginalDefect !== false) {
      fail(`${prefix}:confirmedOriginalDefect`);
    }
    if (probe?.classification?.originalParityClaimed !== false) {
      fail(`${prefix}:originalParityClaimed`);
    }
    if (probe?.classification?.productChangesAuthorized !== false) {
      fail(`${prefix}:productChangesAuthorized`);
    }
    for (const key of [
      'runtimeCaptured',
      'targetDrawMatched',
      'sourceElevationPreserved',
      'withinRunPixelStable',
      'targetVisible',
      'rayAttributionConfirmed',
      'geometryTerrainContact',
      'rawNifBoundaryRecorded',
      'cleanDiagnostics',
    ]) {
      if (probe?.checks?.[key] !== true) fail(`${prefix}:${key}`);
    }
    const screenshots = [
      probe?.observed?.screenshot,
      probe?.observed?.targetHiddenScreenshot,
      probe?.observed?.targetDiffScreenshot,
    ];
    for (const screenshot of screenshots) {
      if (
        !screenshot
        || screenshot.width !== RF_W072_VIEWPORT.width
        || screenshot.height !== RF_W072_VIEWPORT.height
        || !/^[a-f0-9]{64}$/.test(String(screenshot.sha256 ?? ''))
      ) {
        fail(`${prefix}:screenshot`);
      }
    }
    if (
      (probe?.observed?.visibility?.changedPixels ?? 0)
      < RF_W072_MIN_TARGET_PIXELS
    ) {
      fail(`${prefix}:visiblePixelThreshold`);
    }
    if (
      (probe?.observed?.targetGeometry?.contactTriangleCount ?? 0) <= 0
      || !probe?.observed?.targetGeometry?.contactTriangle
    ) {
      fail(`${prefix}:contactTriangle`);
    }
    const ray = probe?.observed?.rayAttribution ?? {};
    const contactProjection = probe?.observed?.contactProjection ?? null;
    const contactScreenInfluence =
      probe?.observed?.contactScreenInfluence ?? null;
    const hasVisibleContactEvidence = (
      (ray.terrainCrossingTargetNearest ?? 0) > 0
      || (
        contactProjection?.inside === true
        && (contactScreenInfluence?.count ?? 0) > 0
      )
    );
    if (
      (ray.targetNearest ?? 0) <= 0
      || (ray.targetHits ?? 0) <= 0
      || !hasVisibleContactEvidence
    ) {
      fail(`${prefix}:rayAttribution`);
    }
  }
  return { valid: failures.length === 0, failures };
}

function markdownCell(value) {
  return String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', '<br>');
}

export function renderRfW072Markdown(report) {
  const lines = [
    `# ${report.workItem} 建筑穿模真实 Chromium 复现与证据化裁决`
      + `（round ${report.round}）`,
    '',
    `- 状态：\`${report.status}\`；捕获：\`${report.captureStatus}\`；`
      + `证据等级：\`${report.evidenceGrade}\`；Issue：\`${report.issue}\``,
    `- 裁决：\`${report.verdict}\``,
    `- 产品改动：\`${report.productChangesApplied}\`；`
      + '禁止凭观感改写坐标、高度、缩放、朝向、碰撞或默认 NIF 状态。',
    `- 原版同机位 / D3D8 oracle：未取得；`
      + `本地 imports 归档改动：\`${report.evidenceBoundary.localImportsArchiveModified}\``,
    '',
    '## 汇总',
    '',
    '| 指标 | 值 |',
    '| --- | ---: |',
    `| 探针 | ${report.summary.probes} |`,
    `| 真实 Chromium 捕获 | ${report.summary.runtimeCaptured} |`,
    `| 目标 uModel draw 命中 | ${report.summary.targetDrawMatched} |`,
    `| 源高程保持 | ${report.summary.sourceElevationPreserved} |`,
    `| 同帧像素稳定 | ${report.summary.withinRunPixelStable} |`,
    `| 目标可见差分 | ${report.summary.targetVisible} |`,
    `| 像素射线归因 | ${report.summary.rayAttributionConfirmed} |`,
    `| 跨地形三角面 | ${report.summary.geometryTerrainContact} |`,
    `| raw NIF 边界记录 | ${report.summary.rawNifBoundaryRecorded} |`,
    `| 干净诊断 | ${report.summary.cleanDiagnostics} |`,
    `| 目标可见像素总数 | ${report.summary.visiblePixelsTotal} |`,
    `| 接触三角面总数 | ${report.summary.contactTrianglesTotal} |`,
    '',
    '## 探针结果',
    '',
    '| 探针 | Zone / 实例 | 资产 | 源高程 | 目标像素 | 接触三角面 | 射线命中 | uModel 误差 | 基线截图 SHA-256 |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
  ];
  for (const probe of report.probes) {
    const observed = probe.observed ?? {};
    lines.push(
      `| \`${probe.id}\` | ${probe.zoneId} / \`${probe.instanceId}\` | `
      + `\`${probe.assetId}\` | ${probe.plan?.record?.elevationWorld ?? 'n/a'} | `
      + `${observed.visibility?.changedPixels ?? 0} | `
      + `${observed.targetGeometry?.contactTriangleCount ?? 0} | `
      + `${observed.rayAttribution?.targetNearest ?? 0}/`
      + `${observed.rayAttribution?.sampledPixels ?? 0} | `
      + `${observed.targetDrawMatch?.best?.matrixMaxAbsError ?? 'n/a'} | `
      + `\`${observed.screenshot?.sha256 ?? 'n/a'}\` |`,
    );
  }
  lines.push('', '## 逐探针证据', '');
  for (const probe of report.probes) {
    const observed = probe.observed ?? {};
    const geometry = observed.targetGeometry ?? {};
    const contact = geometry.contactTriangle;
    const deepest = geometry.deepestTriangle;
    const states = observed.targetDrawMatch?.drawStates ?? {};
    const visibility = observed.visibility ?? {};
    const ray = observed.rayAttribution ?? {};
    lines.push(
      `### ${probe.id}`,
      '',
      `- 目标：Zone \`${probe.zoneId}\` / \`${probe.instanceId}\` / `
        + `\`${probe.assetId}\`（${probe.title}）`,
      `- 相机：\`${JSON.stringify(probe.plan?.cameraRequest ?? {})}\`；`
        + `期望眼点 \`${JSON.stringify(probe.plan?.plannedCamera?.desiredEye ?? [])}\`；`
        + `眼点净空 \`${probe.plan?.plannedCamera?.desiredEyeClearance ?? 'n/a'}m\``,
      `- 记录：源高程 \`${probe.plan?.record?.elevationWorld}\`m，`
        + `锚点地形 \`${probe.plan?.observer?.terrainZ}\`m；`
        + `raw \`${JSON.stringify(probe.plan?.record?.raw ?? null)}\``,
      `- 运行态矩阵：误差 \`${observed.targetDrawMatch?.best?.matrixMaxAbsError}\`，`
        + `draw-state cull=${JSON.stringify(states.cullFaceEnabled ?? [])}、`
        + `depthTest=${JSON.stringify(states.depthTestEnabled ?? [])}、`
        + `depthFunc=${JSON.stringify(states.depthFunc ?? [])}、`
        + `depthMask=${JSON.stringify(states.depthMask ?? [])}、`
        + `blend=${JSON.stringify(states.blendEnabled ?? [])}、`
        + `stencil=${JSON.stringify(states.stencilTestEnabled ?? [])}`,
      `- 目标可见性：基线/隐藏目标差分 \`${visibility.changedPixels}\` 像素`
        + `（${rounded(Number(visibility.changedRatio ?? 0) * 100, 4)}%），`
        + `bbox \`${JSON.stringify(visibility.boundingBox ?? null)}\`；`
        + `隐藏后目标 draw 命中 \`${observed.targetHiddenDrawMatch?.matchedDrawCount}\`，`
        + `隔离跳过 draw \`${visibility.skippedTargetDrawCount ?? 0}\``,
      `- 几何：\`${geometry.verticesScanned}\` 顶点 / `
        + `\`${geometry.trianglesScanned}\` 三角面；低于地形 3m `
        + `\`${geometry.verticesBelow3}\`，高于地形 3m \`${geometry.verticesAbove3}\`；`
        + `接触三角面 \`${geometry.contactTriangleCount}\`；`
        + `地形间隙范围 \`${geometry.minimumTerrainGap}\`..\`${geometry.maximumTerrainGap}\`m`,
      `- 接触三角面：scan#\`${contact?.scanTriangleIndex}\` / `
        + `primitive \`${contact?.primitiveId}\` / material \`${contact?.materialId}\` / `
        + `texture \`${contact?.textureId}\` / gaps \`${JSON.stringify(contact?.gaps)}\`；`
        + `交点 \`${JSON.stringify(contact?.terrainIntersections ?? [])}\``,
      `- 接触三角面 raw NIF：\`${JSON.stringify(contact?.rawNifState ?? null)}\`；`
        + `来源 \`${contact?.freshRawSource}\``,
      `- 最深三角面：scan#\`${deepest?.scanTriangleIndex}\` / `
        + `primitive \`${deepest?.primitiveId}\` / texture \`${deepest?.textureId}\` / `
        + `gaps \`${JSON.stringify(deepest?.gaps)}\``,
      `- 像素射线归因：采样 \`${ray.sampledPixels}\`，目标命中 `
        + `\`${ray.targetHits}\`，目标最近 \`${ray.targetNearest}\`，`
        + `跨地形目标命中 \`${ray.terrainCrossingTargetHits}\`，`
        + `跨地形目标最近 \`${ray.terrainCrossingTargetNearest}\`，`
        + `接触证据 \`${ray.contactEvidenceMode ?? 'n/a'}\`，`
        + `地形遮挡 \`${ray.terrainOccludes}\`，最小模型距离 `
        + `\`${ray.minimumModelDistance}\`，最小表面间隔 `
        + `\`${ray.minimumSurfaceSeparation}\``,
      `- 接触点屏幕邻域：\`${JSON.stringify(observed.contactScreenInfluence ?? null)}\``,
      `- 截图：\`${observed.screenshot?.path}\` · \`${observed.screenshot?.bytes}B\` · `
        + `\`${observed.screenshot?.sha256}\`；隐藏目标 `
        + `\`${observed.targetHiddenScreenshot?.path}\` · `
        + `\`${observed.targetHiddenScreenshot?.sha256}\`；差分 `
        + `\`${observed.targetDiffScreenshot?.path}\` · `
        + `\`${observed.targetDiffScreenshot?.sha256}\``,
      '',
    );
  }
  lines.push(
    '## 候选根因逐项对账',
    '',
    '| ID | 问题 | 原版定位 | 当前 Web 状态 | 反证 / 边界 | 裁决 | 残余 |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const row of report.rootCauseLedger) {
    lines.push(
      `| \`${row.id}\` | ${markdownCell(row.question)} | `
      + `${markdownCell(row.originalLocator)} | `
      + `${markdownCell(row.currentWebState)} | `
      + `${markdownCell(row.counterEvidence)} | `
      + `\`${row.disposition}\` | \`${row.residualCode}\` |`,
    );
  }
  lines.push('', '## raw NIF 与本地归档边界', '');
  if (report.rawNifBoundary) {
    const boundary = report.rawNifBoundary;
    lines.push(
      `- 本地运行归档：\`${boundary.localArchive?.bytes}\` B / `
        + `\`${boundary.localArchive?.sha256}\`；`
        + `rawNifStateSchema=\`${boundary.localArchive?.rawNifStateSchema}\``,
      `- 本地 manifest：\`${boundary.localManifest?.bytes}\` B / `
        + `\`${boundary.localManifest?.sha256}\`；`
        + `rawNifStateSchema=\`${boundary.localManifest?.rawNifStateSchema}\``,
      `- 临时隔离新导出（未写回 imports）：\`${boundary.freshArchive?.bytes}\` B / `
        + `\`${boundary.freshArchive?.sha256}\``,
      `- 新导出 census：group \`${boundary.freshCensus?.groupAssets?.primitiveCount}\` `
        + `primitive / \`${boundary.freshCensus?.groupAssets?.explicitStencilPrimitives}\` `
        + `显式 stencil / \`${boundary.freshCensus?.groupAssets?.zBufferPrimitives}\` ZBuffer；`
        + `all \`${boundary.freshCensus?.allAssets?.primitiveCount}\` primitive`,
      `- 运行时旧包 consumer：\`${boundary.runtimeConsumerStatus}\`；`
        + '因此本轮 raw NIF 只作审计，不改变 GPU 可见状态。',
      '',
    );
  } else {
    lines.push('- raw NIF 边界未记录。', '');
  }
  lines.push('## 可执行验收向量', '');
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
  lines.push(
    '## 失败回退与版本映射',
    '',
    `- 失败回退：${report.failureFallback.onCaptureOrInvariantFailure}`,
    `- 原版语义未闭合：${report.failureFallback.onUnresolvedOriginalSemantics}`,
    `- 版本映射：产品改动 \`${report.versionMapping.changed}\`；`
      + `基线 \`${report.versionMapping.baselineVersion}\`；`
      + `若未来证据授权修复，建议补丁版本至少 `
      + `\`${report.versionMapping.proposedMinimumVersion}\`，`
      + '且必须由 root 审批并记录旧/新 Chromium 对拍。',
    '',
  );
  return `${lines.join('\n').trimEnd()}\n`;
}

export function buildRfW072Manifest({ files, generatedAt }) {
  const entries = Object.entries(files)
    .map(([name, buffer]) => ({
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  return {
    schema: RF_W072_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W072_WORK_ITEM,
    generatedAt,
    files: entries,
  };
}
