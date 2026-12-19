import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { parsePngHeader } from './client-map-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from './environment-mesh.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  parseNif,
} from './nif-format.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(projectRoot, '..');

export const PORTAL1_PARTICLE_CONTRACT_SCHEMA =
  'gayax-portal1-particle-growfade-contract-v1';
export const PORTAL1_PARTICLE_ASSET_SCHEMA =
  'gayax-portal1-particle-asset-evidence-v1';
export const PORTAL1_PARTICLE_DATE = '2026-12-19';
export const PORTAL1_PARTICLE_WORK_ITEM = 'RF-W040';
export const PORTAL1_PARTICLE_ISSUE = '#123';
export const PORTAL1_PARTICLE_GENERATED_AT =
  '2026-12-19T00:00:00.000Z';

export const PORTAL1_PARTICLE_ASSET_PINS = Object.freeze({
  modelId: 'portal_1',
  nif: Object.freeze({
    relativePath:
      'imports/gayax-portal-assets/source/nif/portal_1.nif',
    bytes: 582_544,
    sha256:
      '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
    format: 'NetImmerse File Format, Version 4.2.1.0',
    version: '4.2.1.0',
    versionHex: '0x04020100',
    blockCount: 24,
    rootIndex: 0,
    footerOffset: 582_536,
    footerBytes: 8,
  }),
  texture: Object.freeze({
    relativePath:
      'imports/gayax-portal-assets/source/png/portal_1_00.png',
    bytes: 6_368,
    sha256:
      'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
    width: 64,
    height: 64,
    bitDepth: 8,
    colorType: 6,
    sourceFileName: 'portal_1_00.dds',
    resolvedExternalPng: 'portal_1_00.png',
  }),
  blocks: Object.freeze({
    collisionShape: 8,
    collisionData: 10,
    particleShape: 16,
    controller: 17,
    growFade: 18,
    texturing: 19,
    sourceTexture: 20,
    alpha: 21,
    particleMaterial: 22,
    particleData: 23,
  }),
});

export const PORTAL1_PARTICLE_NIF_TYPE_COUNTS = Object.freeze({
  NiAlphaProperty: 1,
  NiDirectionalLight: 2,
  NiMaterialProperty: 2,
  NiNode: 4,
  NiParticleGrowFade: 1,
  NiParticleSystemController: 1,
  NiRotatingParticles: 1,
  NiRotatingParticlesData: 1,
  NiSourceTexture: 1,
  NiStringExtraData: 4,
  NiTexturingProperty: 1,
  NiTriShape: 1,
  NiTriShapeData: 1,
  NiVertexColorProperty: 1,
  NiZBufferProperty: 2,
});

export const PORTAL1_PARTICLE_CONTROLLER_PINS = Object.freeze({
  blockIndex: 17,
  rawBlockOffset: 1_663,
  rawBlockBytes: 322_584,
  tokenLengthBytes: 26,
  payloadOffset: 1_693,
  payloadBytes: 322_554,
  payloadSha256:
    'f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d',
  headerBytes: 26,
  header: Object.freeze({
    nextControllerRef: -1,
    flags: 8,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 16.666667938232422,
    targetRef: 16,
  }),
  tailOffset: 26,
  tailBytes: 322_528,
  tailSha256:
    '883a7f6d25f5b01b0806cc1627f0feeead1cf424c05dc4c664234bc9d64f3d1b',
  preStateOffset: 26,
  preStateBytes: 111,
  preStateSha256:
    '6ff3718cedc0d6faa389cd32fd510442ecb7965207bd95c2c3b49890f6eda57c',
  stateHeaderOffset: 137,
  stateHeaderBytes: 4,
  slotCount: 8_060,
  activeCount: 1_279,
  recordOffset: 141,
  recordBytes: 40,
  recordCount: 8_060,
  recordRegionBytes: 322_400,
  recordRegionSha256:
    '3877e04f5826a36aa8cf8120f885bdae433af46edbd66cec2e9a9c3894d1196a',
  firstRecordSha256:
    '30829aa7640af3152ed6b9f232713f8dbb42482d402259b7e2c23c4be8e95d8d',
  firstRecordHex:
    '29d994b7c4919e1f05f84ac30000803f0000000000000000535a634049018f400000000000000000',
  nonzeroRecordCount: 1_315,
  zeroRecordCount: 6_745,
  zeroSuffixStartIndex: 1_315,
  uniqueSlotIndexCount: 1_315,
  consecutiveSlotIndexPrefix: 1_315,
  matchingSlotIndexCount: 1_315,
  unitLengthRecordCount: 1_315,
  zeroFlagsPrefixCount: 1_279,
  nonzeroFlagsRecordCount: 36,
  reservedNonZeroRecordCount: 0,
  closestInitialCandidate: Object.freeze({
    slotIndex: 1_100,
    maxAbsDifference: 68.73531341552734,
    e145RoundedMaxAbsDifference: 68.735313,
  }),
  trailingOffset: 322_541,
  trailingBytes: 13,
  trailingSha256:
    'ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264',
  trailingHex: 'ffffffff12000000ffffffff01',
  semantics: 'candidate-layout-not-full-particle-simulator',
});

export const PORTAL1_GROWFADE_PINS = Object.freeze({
  blockIndex: 18,
  rawBlockOffset: 324_247,
  rawBlockBytes: 38,
  tokenLengthBytes: 18,
  payloadOffset: 324_269,
  payloadBytes: 16,
  payloadSha256:
    'baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561',
  headerBytes: 16,
  header: Object.freeze({
    nextControllerRef: -1,
    targetRef: 17,
    grow: 0.3333333432674408,
    fade: 0.3333333432674408,
  }),
  trailingBytes: 0,
  trailingSha256:
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
});

export const PORTAL1_PARTICLE_DATA_PINS = Object.freeze({
  shapeBlockIndex: 16,
  dataBlockIndex: 23,
  controllerBlockIndex: 17,
  slotCount: 8_060,
  activeParticleCount: 1_279,
  particleRadius: 13.5,
  boundingSphere: Object.freeze({
    center: Object.freeze([
      0.12529802322387695,
      -0.05941799655556679,
      -481.944580078125,
    ]),
    radius: 1_225.5916748046875,
  }),
  sizesCount: 8_060,
  sizesNonUnitCount: 266,
  rotationsFloatCount: 32_240,
  rotationsQuaternionCount: 8_060,
  rotationsNonIdentityCount: 0,
});

export const PORTAL1_PRESENTATION_PINS = Object.freeze({
  texturingBlockIndex: 19,
  texturingApplyMode: 2,
  baseSlot: Object.freeze({
    slot: 'base',
    sourceRef: 20,
    clampMode: 3,
    filterMode: 2,
    uvSet: 0,
  }),
  sourceTextureBlockIndex: 20,
  sourceTextureUseExternal: true,
  sourceTextureFileName: 'portal_1_00.dds',
  sourceTexturePixelDataRef: -1,
  sourceTextureExternalPng: 'portal_1_00.png',
  sourceTextureFormatPrefs: Object.freeze({
    pixelLayout: 5,
    useMipmaps: 2,
    alphaFormat: 3,
  }),
  alphaBlockIndex: 21,
  alphaFlags: 4_109,
  alphaDecoded: Object.freeze({
    blend: true,
    sourceBlend: 6,
    destinationBlend: 0,
    test: false,
    testFunction: 4,
    noSorter: false,
  }),
  materialBlockIndex: 22,
  materialName: '1 - Default',
  materialFlags: 1,
  materialAlpha: 0.800000011920929,
  materialGlossiness: 10,
  zBufferPropertyCount: 2,
});

export const PORTAL1_DIRECT_GATE_PINS = Object.freeze([
  Object.freeze({
    gateCode: 'G09',
    zoneId: 199,
    destinationZoneId: 299,
    routeZpid: 43,
    tobKey: 'z103:411',
    sourceFile: 'imports/gayax-client/map/tob/z103.tob',
    sourceZoneId: 103,
    recordIndex: 411,
    rawRecordSha256:
      'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
    raw: Object.freeze({
      clientWorldX: -6638.89990234375,
      clientWorldY: 760817,
      elevation: -86.40180206298828,
      transformA: 0.0625,
      transformB: 0.6499999761581421,
      boundExtent: 803.98291015625,
    }),
    activeZoneBounds: Object.freeze({
      minX: -10_000,
      minY: 30_000,
      maxX: 0,
      maxY: 50_000,
    }),
    modernLocal: Object.freeze({ x: 9668.055005, y: 8040.85 }),
    elevationWorld: -4.32009,
    yawRadians: 0.0625,
    scale: 0.65,
    footprintRadiusClient: 803.98291,
    footprintRadiusWorld: 40.199146,
    triggerBox: Object.freeze({
      min: Object.freeze({ x: 9645.5, y: 8018.398 }),
      max: Object.freeze({ x: 9692.5, y: 8062.398 }),
    }),
    triggerBoxCenter: Object.freeze({ x: 9669, y: 8040.398 }),
    triggerBoxCenterDelta: Object.freeze({
      x: -0.944995,
      y: 0.452,
    }),
  }),
  Object.freeze({
    gateCode: 'G15',
    zoneId: 299,
    destinationZoneId: 199,
    routeZpid: 44,
    tobKey: 'z203:28',
    sourceFile: 'imports/gayax-client/map/tob/z203.tob',
    sourceZoneId: 203,
    recordIndex: 28,
    rawRecordSha256:
      'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
    raw: Object.freeze({
      clientWorldX: 195149,
      clientWorldY: 39378.80078125,
      elevation: -54.105499267578125,
      transformA: 0,
      transformB: 0.6549999713897705,
      boundExtent: 810.1674194335938,
    }),
    activeZoneBounds: Object.freeze({
      minX: -4_000,
      minY: 1_000,
      maxX: 16_000,
      maxY: 13_000,
    }),
    modernLocal: Object.freeze({ x: 13757.45, y: 968.940039 }),
    elevationWorld: -2.705275,
    yawRadians: 0,
    scale: 0.655,
    footprintRadiusClient: 810.167419,
    footprintRadiusWorld: 40.508371,
    triggerBox: Object.freeze({
      min: Object.freeze({ x: 13742.6, y: 954.6 }),
      max: Object.freeze({ x: 13769.4, y: 978.9 }),
    }),
    triggerBoxCenter: Object.freeze({ x: 13756, y: 966.75 }),
    triggerBoxCenterDelta: Object.freeze({
      x: 1.45,
      y: 2.190039,
    }),
  }),
  Object.freeze({
    gateCode: 'G19',
    zoneId: 299,
    destinationZoneId: 399,
    routeZpid: 49,
    tobKey: 'z203:453',
    sourceFile: 'imports/gayax-client/map/tob/z203.tob',
    sourceZoneId: 203,
    recordIndex: 453,
    rawRecordSha256:
      'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
    raw: Object.freeze({
      clientWorldX: 194366,
      clientWorldY: 45874.19921875,
      elevation: -67.19999694824219,
      transformA: 0,
      transformB: 0.5950000286102295,
      boundExtent: 735.9536743164062,
    }),
    activeZoneBounds: Object.freeze({
      minX: -4_000,
      minY: 1_000,
      maxX: 16_000,
      maxY: 13_000,
    }),
    modernLocal: Object.freeze({ x: 13718.3, y: 1293.709961 }),
    elevationWorld: -3.36,
    yawRadians: 0,
    scale: 0.595,
    footprintRadiusClient: 735.953674,
    footprintRadiusWorld: 36.797684,
    triggerBox: Object.freeze({
      min: Object.freeze({ x: 13705, y: 1274 }),
      max: Object.freeze({ x: 13728, y: 1323 }),
    }),
    triggerBoxCenter: Object.freeze({ x: 13716.5, y: 1298.5 }),
    triggerBoxCenterDelta: Object.freeze({
      x: 1.8,
      y: -4.790039,
    }),
  }),
  Object.freeze({
    gateCode: 'G24',
    zoneId: 399,
    destinationZoneId: 299,
    routeZpid: 50,
    tobKey: 'z303:75',
    sourceFile: 'imports/gayax-client/map/tob/z303.tob',
    sourceZoneId: 303,
    recordIndex: 75,
    rawRecordSha256:
      '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
    raw: Object.freeze({
      clientWorldX: 732537,
      clientWorldY: 440644,
      elevation: 5689.9501953125,
      transformA: 0,
      transformB: 0.6399999856948853,
      boundExtent: 791.6139526367188,
    }),
    activeZoneBounds: Object.freeze({
      minX: 25_000,
      minY: 20_000,
      maxX: 45_000,
      maxY: 30_000,
    }),
    modernLocal: Object.freeze({ x: 11626.85, y: 2032.2 }),
    elevationWorld: 284.49751,
    yawRadians: 0,
    scale: 0.64,
    footprintRadiusClient: 791.613953,
    footprintRadiusWorld: 39.580698,
    triggerBox: Object.freeze({
      min: Object.freeze({ x: 11609, y: 2013 }),
      max: Object.freeze({ x: 11642, y: 2055 }),
    }),
    triggerBoxCenter: Object.freeze({ x: 11625.5, y: 2034 }),
    triggerBoxCenterDelta: Object.freeze({
      x: 1.35,
      y: -1.8,
    }),
  }),
]);

export const PORTAL1_HEURISTIC_GATE_PINS = Object.freeze([
  'G01',
  'G06',
  'G12',
  'G16',
  'G21',
  'G25',
]);

export const PORTAL1_PARTICLE_EXPECTED_COUNTS = Object.freeze({
  totalGates: 36,
  directGates: 4,
  heuristicGates: 6,
  noEvidenceGates: 26,
  unclosedDirectGates: 32,
  currentWebVisibleGates: 0,
  currentWebVisibleInWorldGates: 0,
  currentWebRenderDataGates: 0,
  currentWebEsPortalGates: 6,
  currentWebGePortalGates: 30,
  currentWebModelMismatchGates: 4,
  staticRenderablePrimitives: 0,
  staticRenderableTriangles: 0,
  staticRenderableVertices: 0,
  particleSlots: 8_060,
  activeParticles: 1_279,
  e145Assertions: 470,
});

export const PORTAL1_E145_EVIDENCE_PINS = Object.freeze({
  relativePath:
    'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json',
  bytes: 873_040,
  sha256:
    '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
  schema: 'gayax-e145-portal-runtime-evidence-closure-evidence-v1',
  evidenceId: 'E145',
  issue: 114,
  round: 107,
  status: 'static-runtime-evidence-closure-complete-live-open',
});

export const PORTAL1_EVENT_BOUNDARY =
  '代表调用链与 28 B 队列静态闭合；Event.frm/MYD 为独立 0 行表，逐门 Event/skill 绑定与运行态泵出 open。';

export const PORTAL1_PARTICLE_BLOCKERS = Object.freeze({
  STATE_LAYOUT_CANDIDATE:
    'portal-1-controller-state-layout-candidate-not-decoded',
  EMIT_LIFECYCLE_OPEN: 'portal-1-particle-emission-lifecycle-open',
  MOTION_RNG_OPEN: 'portal-1-particle-motion-and-rng-open',
  GROWFADE_SEMANTICS_OPEN: 'portal-1-growfade-runtime-semantics-open',
  AXIS_BILLBOARD_SIZE_OPEN:
    'portal-1-particle-axis-billboard-size-mapping-open',
  ALPHA_BLEND_SORT_OPEN:
    'portal-1-alpha-blend-depth-sorting-runtime-open',
  UV_ATLAS_OPEN: 'portal-1-particle-uv-atlas-mapping-open',
  RUNTIME_VISIBILITY_OPEN: 'original-runtime-visibility-unobserved',
  AUTHORITATIVE_COLLISION_OPEN:
    'original-authoritative-collision-open',
  EVENT_BINDING_OPEN: 'original-per-gate-event-binding-open',
  PLACEMENT_ORIGIN_GROUNDING_OPEN:
    'direct-placement-origin-grounding-unconfirmed',
  ONLINE_LANDING_OPEN: 'original-online-landing-open',
  HEURISTIC_NO_EVIDENCE_OPEN:
    'heuristic-and-no-evidence-model-resources-unclosed',
  STATIC_ZERO_PRIMITIVES_WIRING_DEFERRED:
    'static-zero-primitives-and-frozen-runtime-wiring-deferred',
});

export const PORTAL1_PARTICLE_RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'RF-W040-R01',
    code: PORTAL1_PARTICLE_BLOCKERS.STATE_LAYOUT_CANDIDATE,
    scope: 'block 17 / 40 B records',
    summary:
      '111 B pre-state、40 B candidate records 与 13 B trailing 的字段语义、padding/alignment 和序列化变体尚未闭合；当前只保留原始字节与候选布局。',
  }),
  Object.freeze({
    id: 'RF-W040-R02',
    code: PORTAL1_PARTICLE_BLOCKERS.EMIT_LIFECYCLE_OPEN,
    scope: 'block 17 / 8060 slots / 1279 active',
    summary:
      '粒子发射率、频率/phase 时间聚合、寿命、active 选择、slot 分配与重用、更新顺序及结束行为未由客户端运行态闭合。',
  }),
  Object.freeze({
    id: 'RF-W040-R03',
    code: PORTAL1_PARTICLE_BLOCKERS.MOTION_RNG_OPEN,
    scope: 'block 17 + block 23',
    summary:
      'position/vector/scalar 候选到初始位置、速度、加速度、旋转与尺寸的映射及 RNG seed/采样流程未闭合；closest candidate 仍相差 68.735313，不能视为匹配。',
  }),
  Object.freeze({
    id: 'RF-W040-R04',
    code: PORTAL1_PARTICLE_BLOCKERS.GROWFADE_SEMANTICS_OPEN,
    scope: 'block 18 / target 17',
    summary:
      'GrowFade 的两个 1/3 静态字段已确认，但单位是绝对秒还是生命周期比例、归一化/夹取、与粒子死亡及多 controller 的顺序仍未观测。',
  }),
  Object.freeze({
    id: 'RF-W040-R05',
    code: PORTAL1_PARTICLE_BLOCKERS.AXIS_BILLBOARD_SIZE_OPEN,
    scope: 'block 16 + block 23',
    summary:
      '粒子局部轴、初始旋转、billboard 朝向以及 8060 个 sizes（266 个非 1）映射到 quad 尺寸/朝向的原版公式未闭合。',
  }),
  Object.freeze({
    id: 'RF-W040-R06',
    code: PORTAL1_PARTICLE_BLOCKERS.ALPHA_BLEND_SORT_OPEN,
    scope: 'blocks 19/21/22',
    summary:
      '静态 NiAlphaProperty（blend、source 6、dest 0、noSorter=false）与 material alpha 0.8 可见，但运行态混合方程、深度写入、排序与合成时序未观测。',
  }),
  Object.freeze({
    id: 'RF-W040-R07',
    code: PORTAL1_PARTICLE_BLOCKERS.UV_ATLAS_OPEN,
    scope: 'blocks 19/20 + PNG',
    summary:
      '仅确认 portal_1_00.dds 归档为 64×64 RGBA PNG；粒子 UV atlas、帧/子区映射、旋转/尺寸原点与采样语义未闭合。',
  }),
  Object.freeze({
    id: 'RF-W040-R08',
    code: PORTAL1_PARTICLE_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
    scope: '36 门',
    summary:
      '逐门原版运行态 m_bAppCulled、模型加载与显示时序未观测；当前 Web visible=0、renderData=0，静态 flags 不能替代运行态可见性。',
  }),
  Object.freeze({
    id: 'RF-W040-R09',
    code: PORTAL1_PARTICLE_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
    scope: '36 门 / block 8',
    summary:
      'block 8 的 4 顶点/2 三角形无纹理平面只属碰撞候选诊断；原版 world+0xffb4 空间树、逐门接触命中与 DOP 未闭合。',
  }),
  Object.freeze({
    id: 'RF-W040-R10',
    code: PORTAL1_PARTICLE_BLOCKERS.EVENT_BINDING_OPEN,
    scope: '36 门',
    summary:
      'Event 表 0 行、SpawnGroup/content/objects EventID 全 0；虽静态闭合 28 B eventmsg 链，逐门 Event/skill 绑定、频率与实际泵出仍未观测。',
  }),
  Object.freeze({
    id: 'RF-W040-R11',
    code: PORTAL1_PARTICLE_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
    scope: 'G09/G15/G19/G24',
    summary:
      '4 direct 门的 TOB client/20、bounds 投影、scale/yaw 与 trigger center 已对账，但模型 origin、归一化、轴向和权威接地仍为候选。',
  }),
  Object.freeze({
    id: 'RF-W040-R12',
    code: PORTAL1_PARTICLE_BLOCKERS.ONLINE_LANDING_OPEN,
    scope: '36 门',
    summary:
      '0.1f/10f 偏移公式等静态调用链不等于在线行为；RNG seed、采样轨迹、在线落点与客户端一致性仍未观测。',
  }),
  Object.freeze({
    id: 'RF-W040-R13',
    code: PORTAL1_PARTICLE_BLOCKERS.HEURISTIC_NO_EVIDENCE_OPEN,
    scope: '6 heuristic + 26 no-evidence',
    summary:
      '6 个 exact-anchor heuristic 与 26 个 no-evidence 门（合计 32 unclosed-direct）没有直接 portal_1 资源绑定，不得被 4 direct 对账覆盖。',
  }),
  Object.freeze({
    id: 'RF-W040-R14',
    code: PORTAL1_PARTICLE_BLOCKERS.STATIC_ZERO_PRIMITIVES_WIRING_DEFERRED,
    scope: 'RF-W040 首切片',
    summary:
      'portal_1 静态转换仍为 0 renderable primitive/triangle；本切片只交付独立证据合同，不接产品运行时、不改 E145 冻结输入、共享索引、版本或数据库。',
  }),
]);

const DIRECT_PIN_BY_GATE = new Map(
  PORTAL1_DIRECT_GATE_PINS.map((entry) => [entry.gateCode, entry]),
);
const EXPECTED_NO_EVIDENCE_GATE_CODES = Object.freeze(
  Array.from(
    { length: PORTAL1_PARTICLE_EXPECTED_COUNTS.totalGates },
    (_, index) => `G${String(index + 1).padStart(2, '0')}`,
  ).filter(
    (code) => !PORTAL1_DIRECT_GATE_PINS.some(
      (entry) => entry.gateCode === code,
    ) && !PORTAL1_HEURISTIC_GATE_PINS.includes(code),
  ),
);
const PARTICLE_CONTROLLER_HEADER_BYTES = 26;
const PARTICLE_STATE_HEADER_OFFSET = 137;
const PARTICLE_RECORD_OFFSET = 141;
const PARTICLE_RECORD_BYTES = 40;
const PARTICLE_TRAILING_BYTES = 13;
const EMPTY_SHA256 =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

let defaultContractCache = null;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function roundNumber(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function assertFinite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} 必须为有限数值`);
  }
  return value;
}

function assertBuffer(value, label) {
  if (!Buffer.isBuffer(value)) {
    throw new TypeError(`${label} 必须是 Buffer`);
  }
  return value;
}

function assertEqual(actual, expected, label) {
  if (!isDeepStrictEqual(actual, expected)) {
    throw new Error(
      `${label} 不一致：actual=${JSON.stringify(actual)} expected=${
        JSON.stringify(expected)
      }`,
    );
  }
  return true;
}

function createMismatchCollector() {
  const mismatches = [];
  return {
    mismatches,
    equal(field, actual, expected) {
      if (!isDeepStrictEqual(actual, expected)) {
        mismatches.push({ field, actual, expected });
      }
    },
    close(field, actual, expected, tolerance = 1e-6) {
      if (
        typeof actual !== 'number'
        || typeof expected !== 'number'
        || !Number.isFinite(actual)
        || Math.abs(actual - expected) > tolerance
      ) {
        mismatches.push({ field, actual, expected });
      }
    },
  };
}

function readTobFloat(buffer, offset) {
  const value = buffer.readFloatLE(offset);
  assertFinite(value, `TOB float@${offset}`);
  return value;
}

export function parsePortal1ParticleStateRecord(
  record,
  { recordIndex = null, slotCount = null } = {},
) {
  assertBuffer(record, 'portal_1 particle state record');
  if (record.length !== PARTICLE_RECORD_BYTES) {
    throw new RangeError(
      `portal_1 particle state record 必须为 ${PARTICLE_RECORD_BYTES} B，实际 ${record.length} B`,
    );
  }
  const prefix = recordIndex === null ? 'record' : `record[${recordIndex}]`;
  const positionCandidate = [
    assertFinite(record.readFloatLE(0), `${prefix}.positionCandidate[0]`),
    assertFinite(record.readFloatLE(4), `${prefix}.positionCandidate[1]`),
    assertFinite(record.readFloatLE(8), `${prefix}.positionCandidate[2]`),
  ];
  const vectorCandidate = [
    assertFinite(record.readFloatLE(12), `${prefix}.vectorCandidate[0]`),
    assertFinite(record.readFloatLE(16), `${prefix}.vectorCandidate[1]`),
    assertFinite(record.readFloatLE(20), `${prefix}.vectorCandidate[2]`),
  ];
  const scalarCandidateA = assertFinite(
    record.readFloatLE(24),
    `${prefix}.scalarCandidateA`,
  );
  const scalarCandidateB = assertFinite(
    record.readFloatLE(28),
    `${prefix}.scalarCandidateB`,
  );
  const flagsU32 = record.readUInt32LE(32);
  const reservedU16 = record.readUInt16LE(36);
  const slotIndex = record.readUInt16LE(38);
  if (
    slotCount !== null
    && (
      !Number.isSafeInteger(slotCount)
      || slotCount < 0
      || slotIndex >= slotCount
    )
  ) {
    throw new RangeError(
      `${prefix}.slotIndex ${slotIndex} 越界（slotCount=${slotCount}）`,
    );
  }
  return {
    bytes: record.length,
    sha256: sha256(record),
    isAllZero: record.every((byte) => byte === 0),
    positionCandidate,
    vectorCandidate,
    vectorCandidateLength: Math.hypot(...vectorCandidate),
    scalarCandidateA,
    scalarCandidateB,
    flagsU32,
    reservedU16,
    slotIndex,
    semantics: 'candidate-layout-not-full-particle-simulator',
  };
}

export function parsePortal1ParticleControllerPayload(
  payload,
  {
    expectedSlotCount = null,
    expectedActiveCount = null,
  } = {},
) {
  assertBuffer(payload, 'portal_1 particle controller payload');
  if (payload.length < PARTICLE_RECORD_OFFSET) {
    throw new RangeError(
      `portal_1 particle controller payload 至少 ${PARTICLE_RECORD_OFFSET} B`,
    );
  }
  const header = {
    nextControllerRef: payload.readInt32LE(0),
    flags: payload.readUInt16LE(4),
    frequency: assertFinite(payload.readFloatLE(6), 'controller.frequency'),
    phase: assertFinite(payload.readFloatLE(10), 'controller.phase'),
    startTime: assertFinite(payload.readFloatLE(14), 'controller.startTime'),
    endTime: assertFinite(payload.readFloatLE(18), 'controller.endTime'),
    targetRef: payload.readInt32LE(22),
  };
  const slotCount = payload.readUInt16LE(PARTICLE_STATE_HEADER_OFFSET);
  const activeCount = payload.readUInt16LE(PARTICLE_STATE_HEADER_OFFSET + 2);
  if (slotCount === 0) {
    throw new RangeError('portal_1 particle controller slotCount 不得为 0');
  }
  if (activeCount > slotCount) {
    throw new RangeError(
      `portal_1 particle activeCount ${activeCount} 超过 slotCount ${slotCount}`,
    );
  }
  if (
    expectedSlotCount !== null
    && slotCount !== expectedSlotCount
  ) {
    throw new Error(
      `portal_1 particle slotCount ${slotCount} != ${expectedSlotCount}`,
    );
  }
  if (
    expectedActiveCount !== null
    && activeCount !== expectedActiveCount
  ) {
    throw new Error(
      `portal_1 particle activeCount ${activeCount} != ${expectedActiveCount}`,
    );
  }
  const expectedLength = PARTICLE_RECORD_OFFSET
    + slotCount * PARTICLE_RECORD_BYTES
    + PARTICLE_TRAILING_BYTES;
  if (payload.length !== expectedLength) {
    throw new RangeError(
      `portal_1 particle controller payload length ${payload.length} != ${expectedLength}`,
    );
  }
  const recordRegion = payload.subarray(
    PARTICLE_RECORD_OFFSET,
    PARTICLE_RECORD_OFFSET + slotCount * PARTICLE_RECORD_BYTES,
  );
  const firstRecord = parsePortal1ParticleStateRecord(
    recordRegion.subarray(0, PARTICLE_RECORD_BYTES),
    { recordIndex: 0, slotCount },
  );
  let consecutiveSlotIndexPrefix = 0;
  let prefixOpen = true;
  let matchingSlotIndexCount = 0;
  let nonzeroRecordCount = 0;
  let zeroRecordCount = 0;
  let lastNonZeroIndex = -1;
  let zeroFlagsPrefixCount = 0;
  let flagsPrefixOpen = true;
  let nonzeroFlagsRecordCount = 0;
  let reservedNonZeroRecordCount = 0;
  let vectorMinLength = Infinity;
  let vectorMaxLength = -Infinity;
  let unitLengthRecordCount = 0;
  const seenSlotIndexes = new Set();
  for (let index = 0; index < slotCount; index += 1) {
    const offset = index * PARTICLE_RECORD_BYTES;
    const rawRecord = recordRegion.subarray(
      offset,
      offset + PARTICLE_RECORD_BYTES,
    );
    const prefix = `record[${index}]`;
    const vector = [
      assertFinite(rawRecord.readFloatLE(12), `${prefix}.vectorCandidate[0]`),
      assertFinite(rawRecord.readFloatLE(16), `${prefix}.vectorCandidate[1]`),
      assertFinite(rawRecord.readFloatLE(20), `${prefix}.vectorCandidate[2]`),
    ];
    for (const component of [0, 4, 8]) {
      assertFinite(
        rawRecord.readFloatLE(component),
        `${prefix}.positionCandidate@${component}`,
      );
    }
    assertFinite(
      rawRecord.readFloatLE(24),
      `${prefix}.scalarCandidateA`,
    );
    assertFinite(
      rawRecord.readFloatLE(28),
      `${prefix}.scalarCandidateB`,
    );
    const flagsU32 = rawRecord.readUInt32LE(32);
    const reservedU16 = rawRecord.readUInt16LE(36);
    const slotIndex = rawRecord.readUInt16LE(38);
    if (slotIndex >= slotCount) {
      throw new RangeError(
        `${prefix}.slotIndex ${slotIndex} 越界（slotCount=${slotCount}）`,
      );
    }
    seenSlotIndexes.add(slotIndex);
    if (slotIndex === index) {
      matchingSlotIndexCount += 1;
      if (prefixOpen) consecutiveSlotIndexPrefix += 1;
    } else {
      prefixOpen = false;
    }
    const isAllZero = rawRecord.every((byte) => byte === 0);
    if (isAllZero) {
      zeroRecordCount += 1;
    } else {
      nonzeroRecordCount += 1;
      lastNonZeroIndex = index;
      const vectorLength = Math.hypot(...vector);
      vectorMinLength = Math.min(vectorMinLength, vectorLength);
      vectorMaxLength = Math.max(vectorMaxLength, vectorLength);
      if (Math.abs(vectorLength - 1) <= 1e-6) {
        unitLengthRecordCount += 1;
      }
    }
    if (flagsU32 === 0) {
      if (flagsPrefixOpen) zeroFlagsPrefixCount += 1;
    } else {
      flagsPrefixOpen = false;
      nonzeroFlagsRecordCount += 1;
    }
    if (reservedU16 !== 0) reservedNonZeroRecordCount += 1;
  }
  const zeroSuffixStartIndex = lastNonZeroIndex + 1;
  const zeroSuffixLength = slotCount - zeroSuffixStartIndex;
  const hasContiguousZeroSuffix = zeroRecordCount === zeroSuffixLength;
  const trailingOffset = payload.length - PARTICLE_TRAILING_BYTES;
  const trailing = payload.subarray(trailingOffset);
  const preState = payload.subarray(
    PARTICLE_CONTROLLER_HEADER_BYTES,
    PARTICLE_STATE_HEADER_OFFSET,
  );
  const tail = payload.subarray(PARTICLE_CONTROLLER_HEADER_BYTES);
  return {
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    headerBytes: PARTICLE_CONTROLLER_HEADER_BYTES,
    header,
    tail: {
      offset: PARTICLE_CONTROLLER_HEADER_BYTES,
      bytes: tail.length,
      sha256: sha256(tail),
    },
    preState: {
      offset: PARTICLE_CONTROLLER_HEADER_BYTES,
      bytes: preState.length,
      sha256: sha256(preState),
      semantics: 'opaque-candidate-prefix-not-decoded',
    },
    stateHeader: {
      offset: PARTICLE_STATE_HEADER_OFFSET,
      bytes: 4,
      slotCount,
      activeCount,
      activeCountWithinSlots: activeCount <= slotCount,
    },
    records: {
      offset: PARTICLE_RECORD_OFFSET,
      bytes: PARTICLE_RECORD_BYTES,
      count: slotCount,
      regionBytes: recordRegion.length,
      regionSha256: sha256(recordRegion),
      firstRecord,
      firstRecordHex: recordRegion
        .subarray(0, PARTICLE_RECORD_BYTES)
        .toString('hex'),
      matchingSlotIndexCount,
      consecutiveSlotIndexPrefix,
      uniqueSlotIndexCount: seenSlotIndexes.size,
      nonzeroRecordCount,
      zeroRecordCount,
      zeroSuffixStartIndex,
      hasContiguousZeroSuffix,
      vectorCandidate: {
        evaluatedRecordCount: nonzeroRecordCount,
        unitLengthRecordCount,
        minLength: nonzeroRecordCount === 0 ? null : vectorMinLength,
        maxLength: nonzeroRecordCount === 0 ? null : vectorMaxLength,
      },
      flagsFieldObservation: {
        zeroFlagsPrefixCount,
        nonzeroFlagsRecordCount,
        reservedNonZeroRecordCount,
        activeCount,
        relation: 'prefix-count-correlation-candidate-not-proven-active-mask',
      },
      semantics: 'candidate-layout-not-full-particle-simulator',
    },
    trailing: {
      offset: trailingOffset,
      bytes: trailing.length,
      sha256: sha256(trailing),
      hex: trailing.toString('hex'),
    },
    semantics: 'candidate-layout-not-full-particle-simulator',
  };
}

export function parsePortal1GrowFadePayload(payload) {
  assertBuffer(payload, 'portal_1 GrowFade payload');
  if (payload.length < 16) {
    throw new RangeError(
      `portal_1 GrowFade payload 至少 16 B，实际 ${payload.length} B`,
    );
  }
  const trailing = payload.subarray(16);
  return {
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    headerBytes: 16,
    header: {
      nextControllerRef: payload.readInt32LE(0),
      targetRef: payload.readInt32LE(4),
      grow: assertFinite(payload.readFloatLE(8), 'growFade.grow'),
      fade: assertFinite(payload.readFloatLE(12), 'growFade.fade'),
    },
    trailing: {
      bytes: trailing.length,
      sha256: sha256(trailing),
      hex: trailing.toString('hex'),
    },
  };
}

export function comparePortal1InitialPositionCandidates(
  controllerPayload,
  initialPositions,
  {
    slotCount = PORTAL1_PARTICLE_CONTROLLER_PINS.slotCount,
    activeCount = PORTAL1_PARTICLE_CONTROLLER_PINS.activeCount,
  } = {},
) {
  assertBuffer(controllerPayload, 'portal_1 particle controller payload');
  if (
    !(initialPositions instanceof Float32Array)
    && !Array.isArray(initialPositions)
  ) {
    throw new TypeError('initialPositions 必须是 Float32Array 或数组');
  }
  if (
    !Number.isSafeInteger(slotCount)
    || !Number.isSafeInteger(activeCount)
    || activeCount < 0
    || activeCount > slotCount
  ) {
    throw new RangeError('slotCount/activeCount 非法');
  }
  let closest = null;
  for (let index = 0; index < activeCount; index += 1) {
    if (index * 3 + 2 >= initialPositions.length) {
      throw new RangeError('initialPositions 长度不足');
    }
    const offset = PARTICLE_RECORD_OFFSET + index * PARTICLE_RECORD_BYTES;
    if (offset + PARTICLE_RECORD_BYTES > controllerPayload.length) {
      throw new RangeError('controllerPayload 长度不足');
    }
    const differences = [
      Math.abs(
        controllerPayload.readFloatLE(offset)
          - initialPositions[index * 3],
      ),
      Math.abs(
        controllerPayload.readFloatLE(offset + 4)
          - initialPositions[index * 3 + 1],
      ),
      Math.abs(
        controllerPayload.readFloatLE(offset + 8)
          - initialPositions[index * 3 + 2],
      ),
    ];
    differences.forEach((value, component) => {
      assertFinite(value, `initialPositionDifference[${index}][${component}]`);
    });
    const difference = Math.max(...differences);
    if (!closest || difference < closest.maxAbsDifference) {
      closest = {
        slotIndex: index,
        maxAbsDifference: difference,
      };
    }
  }
  if (!closest) {
    throw new Error('没有可比较的 active 粒子槽');
  }
  return {
    metric: 'minimum-over-active-slots-of-max-component-abs-difference',
    e145Field: 'initialPositionCorrelation',
    slotIndex: closest.slotIndex,
    maxAbsDifference: closest.maxAbsDifference,
    roundedMaxAbsDifference: roundNumber(closest.maxAbsDifference),
    matchingSemanticsEstablished: false,
    boundary:
      '该项取 active 槽内最大分量绝对差的最小值；68.735313 的距离仍显著非零，不能证明候选字段与初始位置匹配或语义已闭合。',
  };
}

function inspectTypedArrayStats(array, label) {
  if (!(array instanceof Float32Array)) {
    throw new TypeError(`${label} 必须是 Float32Array`);
  }
  let nonFiniteCount = 0;
  for (const value of array) {
    if (!Number.isFinite(value)) nonFiniteCount += 1;
  }
  return { count: array.length, nonFiniteCount };
}

function readNifBlockRawPayload(buffer, block, label) {
  if (
    !block
    || !Number.isInteger(block.offset)
    || !Number.isInteger(block.endOffset)
    || block.offset < 0
    || block.endOffset > buffer.length
    || block.offset + 4 > block.endOffset
  ) {
    throw new RangeError(`${label} block offset 非法`);
  }
  const tokenLengthBytes = buffer.readUInt32LE(block.offset);
  const payloadStart = block.offset + 4 + tokenLengthBytes;
  if (payloadStart > block.endOffset) {
    throw new RangeError(`${label} tokenLength 超出 block`);
  }
  return {
    tokenLengthBytes,
    payloadOffset: payloadStart,
    payload: buffer.subarray(payloadStart, block.endOffset),
  };
}

function parseTypeCountValue(typeCounts, type) {
  return Number(typeCounts?.[type] ?? 0);
}

export function assertPortal1AssetInvariants(asset) {
  const pins = PORTAL1_PARTICLE_ASSET_PINS;
  const controllerPins = PORTAL1_PARTICLE_CONTROLLER_PINS;
  const growFadePins = PORTAL1_GROWFADE_PINS;
  const dataPins = PORTAL1_PARTICLE_DATA_PINS;
  const presentationPins = PORTAL1_PRESENTATION_PINS;
  assertEqual(asset?.schema, PORTAL1_PARTICLE_ASSET_SCHEMA, 'asset.schema');
  assertEqual(asset?.modelId, pins.modelId, 'asset.modelId');
  assertEqual(
    asset?.runtimeExecutionClaim,
    false,
    'asset.runtimeExecutionClaim',
  );
  assertEqual(
    asset?.sourceReadMode,
    'raw-static-bytes-only',
    'asset.sourceReadMode',
  );
  assertEqual(asset?.nif, {
    relativePath: pins.nif.relativePath,
    bytes: pins.nif.bytes,
    sha256: pins.nif.sha256,
    format: pins.nif.format,
    version: pins.nif.version,
    versionHex: pins.nif.versionHex,
    blockCount: pins.nif.blockCount,
    rootIndex: pins.nif.rootIndex,
    footer: {
      offset: pins.nif.footerOffset,
      byteLength: pins.nif.footerBytes,
      rootCount: 1,
      roots: [0],
    },
  }, 'asset.nif');
  assertEqual(asset?.texture, {
    relativePath: pins.texture.relativePath,
    bytes: pins.texture.bytes,
    sha256: pins.texture.sha256,
    width: pins.texture.width,
    height: pins.texture.height,
    bitDepth: pins.texture.bitDepth,
    colorType: pins.texture.colorType,
    sourceFileName: pins.texture.sourceFileName,
    resolvedExternalPng: pins.texture.resolvedExternalPng,
    embeddedPixelDataRef: -1,
  }, 'asset.texture');
  assertEqual(asset?.typeCounts, PORTAL1_PARTICLE_NIF_TYPE_COUNTS, 'typeCounts');
  assertEqual(asset?.shapes, [
    {
      blockIndex: 8,
      type: 'NiTriShape',
      name: 'Plane',
      flags: 132,
      dataBlockIndex: 10,
      geometryType: 'NiTriShapeData',
      vertexCount: 4,
      triangleCount: 2,
      hasNormals: true,
      uvSetCount: 0,
      propertyRefs: [9],
      hasBaseTexture: false,
      baseTexture: null,
      staticPrimitiveEligible: false,
      exclusionReason: 'no-base-texture',
      role: 'collision-candidate-diagnostic-only',
    },
    {
      blockIndex: 16,
      type: 'NiRotatingParticles',
      name: 'Blizzard',
      flags: 148,
      dataBlockIndex: 23,
      controllerBlockIndex: 17,
      geometryType: 'NiRotatingParticlesData',
      vertexCount: 8060,
      triangleCount: 0,
      hasNormals: false,
      uvSetCount: 0,
      propertyRefs: [22, 21, 19],
      hasBaseTexture: true,
      baseTexture: 'portal_1_00.png',
      staticPrimitiveEligible: false,
      exclusionReason: 'no-valid-triangles',
      role: 'particle-shape',
    },
  ], 'asset.shapes');
  assertEqual(asset?.staticMeshConversion, {
    status: 'blocked-particle-only',
    renderablePrimitiveCount: 0,
    renderableTriangleCount: 0,
    renderableVertexCount: 0,
    skippedShapeCount: 2,
    archivedModelJsonExists: false,
  }, 'asset.staticMeshConversion');
  assertEqual(asset?.particleSystem, {
    shapeBlockIndex: dataPins.shapeBlockIndex,
    dataBlockIndex: dataPins.dataBlockIndex,
    controllerBlockIndex: dataPins.controllerBlockIndex,
    slotCount: dataPins.slotCount,
    activeParticleCount: dataPins.activeParticleCount,
    particleRadius: dataPins.particleRadius,
    boundingSphere: {
      valid: true,
      center: [...dataPins.boundingSphere.center],
      radius: dataPins.boundingSphere.radius,
    },
    positions: {
      floatCount: dataPins.slotCount * 3,
      invalidCount: 0,
    },
    sizes: {
      present: true,
      count: dataPins.sizesCount,
      nonUnitCount: dataPins.sizesNonUnitCount,
      nonFiniteCount: 0,
    },
    rotations: {
      present: true,
      floatCount: dataPins.rotationsFloatCount,
      quaternionCount: dataPins.rotationsQuaternionCount,
      nonIdentityQuaternionCount: dataPins.rotationsNonIdentityCount,
      nonFiniteCount: 0,
    },
    flags: 148,
    runtimeStatus: 'open',
  }, 'asset.particleSystem');
  assertEqual(asset?.controller?.blockIndex, controllerPins.blockIndex, 'controller.blockIndex');
  assertEqual(asset?.controller?.type, 'NiParticleSystemController', 'controller.type');
  assertEqual(asset?.controller?.parsedByNifParser, false, 'controller.parsedByNifParser');
  assertEqual(asset?.controller?.rawBlockBytes, controllerPins.rawBlockBytes, 'controller.rawBlockBytes');
  assertEqual(asset?.controller?.tokenLengthBytes, controllerPins.tokenLengthBytes, 'controller.tokenLengthBytes');
  assertEqual(asset?.controller?.payloadOffset, controllerPins.payloadOffset, 'controller.payloadOffset');
  assertEqual(asset?.controller?.payloadBytes, controllerPins.payloadBytes, 'controller.payloadBytes');
  assertEqual(asset?.controller?.payloadSha256, controllerPins.payloadSha256, 'controller.payloadSha256');
  assertEqual(asset?.controller?.headerBytes, controllerPins.headerBytes, 'controller.headerBytes');
  assertEqual(asset?.controller?.header, { ...controllerPins.header }, 'controller.header');
  assertEqual(asset?.controller?.tail, {
    offset: controllerPins.tailOffset,
    bytes: controllerPins.tailBytes,
    sha256: controllerPins.tailSha256,
  }, 'controller.tail');
  assertEqual(asset?.controller?.preState, {
    offset: controllerPins.preStateOffset,
    bytes: controllerPins.preStateBytes,
    sha256: controllerPins.preStateSha256,
    semantics: 'opaque-candidate-prefix-not-decoded',
  }, 'controller.preState');
  assertEqual(asset?.controller?.stateHeader, {
    offset: controllerPins.stateHeaderOffset,
    bytes: controllerPins.stateHeaderBytes,
    slotCount: controllerPins.slotCount,
    activeCount: controllerPins.activeCount,
    activeCountWithinSlots: true,
  }, 'controller.stateHeader');
  assertEqual(asset?.controller?.records?.offset, controllerPins.recordOffset, 'records.offset');
  assertEqual(asset?.controller?.records?.bytes, controllerPins.recordBytes, 'records.bytes');
  assertEqual(asset?.controller?.records?.count, controllerPins.recordCount, 'records.count');
  assertEqual(asset?.controller?.records?.regionBytes, controllerPins.recordRegionBytes, 'records.regionBytes');
  assertEqual(asset?.controller?.records?.regionSha256, controllerPins.recordRegionSha256, 'records.regionSha256');
  assertEqual(asset?.controller?.records?.firstRecord, {
    bytes: 40,
    sha256: controllerPins.firstRecordSha256,
    isAllZero: false,
    positionCandidate: [
      -0.00001774409793142695,
      6.715675183104308e-20,
      -202.9688262939453,
    ],
    vectorCandidate: [1, 0, 0],
    vectorCandidateLength: 1,
    scalarCandidateA: 3.5523879528045654,
    scalarCandidateB: 4.468906879425049,
    flagsU32: 0,
    reservedU16: 0,
    slotIndex: 0,
    semantics: 'candidate-layout-not-full-particle-simulator',
  }, 'records.firstRecord');
  assertEqual(
    asset?.controller?.records?.firstRecordHex,
    controllerPins.firstRecordHex,
    'records.firstRecordHex',
  );
  assertEqual(asset?.controller?.records?.matchingSlotIndexCount, controllerPins.matchingSlotIndexCount, 'records.matchingSlotIndexCount');
  assertEqual(asset?.controller?.records?.consecutiveSlotIndexPrefix, controllerPins.consecutiveSlotIndexPrefix, 'records.consecutiveSlotIndexPrefix');
  assertEqual(asset?.controller?.records?.uniqueSlotIndexCount, controllerPins.uniqueSlotIndexCount, 'records.uniqueSlotIndexCount');
  assertEqual(asset?.controller?.records?.nonzeroRecordCount, controllerPins.nonzeroRecordCount, 'records.nonzeroRecordCount');
  assertEqual(asset?.controller?.records?.zeroRecordCount, controllerPins.zeroRecordCount, 'records.zeroRecordCount');
  assertEqual(asset?.controller?.records?.zeroSuffixStartIndex, controllerPins.zeroSuffixStartIndex, 'records.zeroSuffixStartIndex');
  assertEqual(asset?.controller?.records?.hasContiguousZeroSuffix, true, 'records.hasContiguousZeroSuffix');
  assertEqual(asset?.controller?.records?.vectorCandidate, {
    evaluatedRecordCount: controllerPins.nonzeroRecordCount,
    unitLengthRecordCount: controllerPins.unitLengthRecordCount,
    minLength: 1,
    maxLength: 1,
  }, 'records.vectorCandidate');
  assertEqual(asset?.controller?.records?.flagsFieldObservation, {
    zeroFlagsPrefixCount: controllerPins.zeroFlagsPrefixCount,
    nonzeroFlagsRecordCount: controllerPins.nonzeroFlagsRecordCount,
    reservedNonZeroRecordCount: controllerPins.reservedNonZeroRecordCount,
    activeCount: controllerPins.activeCount,
    relation: 'prefix-count-correlation-candidate-not-proven-active-mask',
  }, 'records.flagsFieldObservation');
  assertEqual(
    asset?.controller?.records?.semantics,
    controllerPins.semantics,
    'records.semantics',
  );
  assertEqual(asset?.controller?.closestInitialPositionCandidate, {
    metric: 'minimum-over-active-slots-of-max-component-abs-difference',
    e145Field: 'initialPositionCorrelation',
    slotIndex: controllerPins.closestInitialCandidate.slotIndex,
    maxAbsDifference: controllerPins.closestInitialCandidate.maxAbsDifference,
    roundedMaxAbsDifference:
      controllerPins.closestInitialCandidate.e145RoundedMaxAbsDifference,
    matchingSemanticsEstablished: false,
    boundary:
      '该项取 active 槽内最大分量绝对差的最小值；68.735313 的距离仍显著非零，不能证明候选字段与初始位置匹配或语义已闭合。',
  }, 'controller.closestInitialPositionCandidate');
  assertEqual(asset?.controller?.trailing, {
    offset: controllerPins.trailingOffset,
    bytes: controllerPins.trailingBytes,
    sha256: controllerPins.trailingSha256,
    hex: controllerPins.trailingHex,
  }, 'controller.trailing');
  assertEqual(asset?.controller?.semantics, controllerPins.semantics, 'controller.semantics');
  assertEqual(asset?.controller?.runtimeStatus, 'open', 'controller.runtimeStatus');
  assertEqual(asset?.growFade, {
    blockIndex: growFadePins.blockIndex,
    type: 'NiParticleGrowFade',
    parsedByNifParser: false,
    rawBlockBytes: growFadePins.rawBlockBytes,
    tokenLengthBytes: growFadePins.tokenLengthBytes,
    payloadOffset: growFadePins.payloadOffset,
    payloadBytes: growFadePins.payloadBytes,
    payloadSha256: growFadePins.payloadSha256,
    headerBytes: growFadePins.headerBytes,
    header: { ...growFadePins.header },
    trailing: {
      bytes: 0,
      sha256: EMPTY_SHA256,
      hex: '',
    },
    staticTargetMatchesController: true,
    semantics: 'static-fields-only-units-formula-clamp-ordering-open',
    runtimeStatus: 'open',
  }, 'asset.growFade');
  assertEqual(asset?.presentation, {
    texturing: {
      blockIndex: presentationPins.texturingBlockIndex,
      applyMode: presentationPins.texturingApplyMode,
      baseSlot: { ...presentationPins.baseSlot },
    },
    sourceTexture: {
      blockIndex: presentationPins.sourceTextureBlockIndex,
      useExternal: presentationPins.sourceTextureUseExternal,
      sourceFileName: presentationPins.sourceTextureFileName,
      pixelDataRef: presentationPins.sourceTexturePixelDataRef,
      externalPng: presentationPins.sourceTextureExternalPng,
      formatPrefs: { ...presentationPins.sourceTextureFormatPrefs },
      isStatic: true,
    },
    alphaProperty: {
      blockIndex: presentationPins.alphaBlockIndex,
      flags: presentationPins.alphaFlags,
      threshold: 0,
      decoded: { ...presentationPins.alphaDecoded },
    },
    material: {
      blockIndex: presentationPins.materialBlockIndex,
      name: presentationPins.materialName,
      flags: presentationPins.materialFlags,
      alphaFloat32: presentationPins.materialAlpha,
      alphaRounded: 0.8,
      glossiness: presentationPins.materialGlossiness,
      emissive: [1, 1, 1],
    },
    zBufferPropertyCount: presentationPins.zBufferPropertyCount,
    runtimeBlendSortingStatus: 'open',
  }, 'asset.presentation');
  assertEqual(asset?.animation, {
    staticKinds: [
      'NiParticleSystemController/NiRotatingParticlesData',
      'NiParticleGrowFade',
    ],
    keyframeDataCount: 0,
    flipControllerCount: 0,
    morphControllerCount: 0,
    uvControllerCount: 0,
    pixelDataCount: 0,
    staticControllerReferences: [
      {
        blockIndex: 18,
        targetRef: 17,
        nextControllerRef: -1,
      },
      {
        blockIndex: 17,
        targetRef: 16,
        nextControllerRef: -1,
      },
    ],
    runtimePlaybackObserved: null,
    runtimeStatus: 'open',
  }, 'asset.animation');
  assertEqual(asset?.visibility, {
    originalRuntimeVisibility: null,
    runtimeVisibilityStatus: 'open',
    staticShapeBlockIndexes: [8, 16],
    staticShapeCount: 2,
    collisionCandidateBlockIndexes: [8],
    collisionCandidateShapeCount: 1,
    boundary:
      '静态 shape/flags/候选投影不等同原版逐帧 m_bAppCulled、对象实例状态或权威碰撞。',
  }, 'asset.visibility');
  assertEqual(asset?.blockerCodes, [
    PORTAL1_PARTICLE_BLOCKERS.STATE_LAYOUT_CANDIDATE,
    PORTAL1_PARTICLE_BLOCKERS.EMIT_LIFECYCLE_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.MOTION_RNG_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.GROWFADE_SEMANTICS_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.AXIS_BILLBOARD_SIZE_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.ALPHA_BLEND_SORT_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.UV_ATLAS_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.EVENT_BINDING_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.ONLINE_LANDING_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.HEURISTIC_NO_EVIDENCE_OPEN,
    PORTAL1_PARTICLE_BLOCKERS.STATIC_ZERO_PRIMITIVES_WIRING_DEFERRED,
  ], 'asset.blockerCodes');
  return true;
}

export function inspectPortal1ParticleAsset({
  webRoot = projectRoot,
} = {}) {
  const nifPath = path.resolve(
    webRoot,
    PORTAL1_PARTICLE_ASSET_PINS.nif.relativePath,
  );
  const texturePath = path.resolve(
    webRoot,
    PORTAL1_PARTICLE_ASSET_PINS.texture.relativePath,
  );
  const nifBuffer = fs.readFileSync(nifPath);
  const textureBuffer = fs.readFileSync(texturePath);
  if (
    nifBuffer.length !== PORTAL1_PARTICLE_ASSET_PINS.nif.bytes
    || sha256(nifBuffer) !== PORTAL1_PARTICLE_ASSET_PINS.nif.sha256
  ) {
    throw new Error('portal_1.nif 身份与 RF-W040 pin 不一致');
  }
  if (
    textureBuffer.length !== PORTAL1_PARTICLE_ASSET_PINS.texture.bytes
    || sha256(textureBuffer) !== PORTAL1_PARTICLE_ASSET_PINS.texture.sha256
  ) {
    throw new Error('portal_1_00.png 身份与 RF-W040 pin 不一致');
  }
  const png = parsePngHeader(textureBuffer, 'portal_1_00.png');
  const parsed = parseNif(nifBuffer, {
    extraBlockTypes: [
      ...ENVIRONMENT_EXTRA_BLOCK_TYPES,
      ...NIF_MAGIC_BLOCK_TYPES,
    ],
    parsedExtraBlockTypes: [
      ...ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
      ...NIF_MAGIC_PARSED_BLOCK_TYPES,
    ],
  });
  if (
    parsed.blockCount !== 24
    || parsed.rootIndex !== 0
    || parsed.footer?.offset !== 582_536
    || parsed.footer?.byteLength !== 8
    || parsed.footer?.rootCount !== 1
    || parsed.footer?.roots?.[0] !== 0
  ) {
    throw new Error('portal_1 NIF header/root/footer 偏离静态 pin');
  }
  const blocks = parsed.blocks;
  const block8 = blocks[8];
  const block10 = blocks[10];
  const block16 = blocks[16];
  const block17 = blocks[17];
  const block18 = blocks[18];
  const block19 = blocks[19];
  const block20 = blocks[20];
  const block21 = blocks[21];
  const block22 = blocks[22];
  const block23 = blocks[23];
  if (
    block8?.type !== 'NiTriShape'
    || block8?.dataRef !== 10
    || block8?.flags !== 132
    || block10?.type !== 'NiTriShapeData'
    || block10?.vertexCount !== 4
    || block10?.triangleCount !== 2
    || block10?.hasNormals !== true
    || block10?.uvSetCount !== 0
    || block16?.type !== 'NiRotatingParticles'
    || block16?.dataRef !== 23
    || block16?.controllerRef !== 17
    || block16?.flags !== 148
    || block16?.name !== 'Blizzard'
    || block17?.type !== 'NiParticleSystemController'
    || block17?.parsed !== false
    || block18?.type !== 'NiParticleGrowFade'
    || block18?.parsed !== false
    || block19?.type !== 'NiTexturingProperty'
    || block20?.type !== 'NiSourceTexture'
    || block21?.type !== 'NiAlphaProperty'
    || block22?.type !== 'NiMaterialProperty'
    || block23?.type !== 'NiRotatingParticlesData'
    || block23?.vertexCount !== 8060
    || block23?.triangleCount !== 0
    || block23?.hasNormals !== false
    || block23?.uvSetCount !== 0
  ) {
    throw new Error('portal_1 NIF 关键 block 结构偏离 pin');
  }
  const particleSystem = block23.particleSystem;
  if (!particleSystem) {
    throw new Error('block 23 缺少 particleSystem 解析结果');
  }
  const positionsStats = inspectTypedArrayStats(
    block23.positions,
    'block23.positions',
  );
  const sizesStats = inspectTypedArrayStats(
    particleSystem.sizes,
    'block23.particleSystem.sizes',
  );
  const rotationsStats = inspectTypedArrayStats(
    particleSystem.rotations,
    'block23.particleSystem.rotations',
  );
  let sizesNonUnitCount = 0;
  for (const size of particleSystem.sizes) {
    if (size !== 1) sizesNonUnitCount += 1;
  }
  let rotationsNonIdentityCount = 0;
  for (let index = 0; index < particleSystem.rotations.length; index += 4) {
    if (
      particleSystem.rotations[index] !== 1
      || particleSystem.rotations[index + 1] !== 0
      || particleSystem.rotations[index + 2] !== 0
      || particleSystem.rotations[index + 3] !== 0
    ) {
      rotationsNonIdentityCount += 1;
    }
  }
  const baseSlot = block19.slots?.find((slot) => slot.slot === 'base');
  const externalPng = String(block20.sourceFileName ?? '').replace(
    /\.dds$/i,
    '.png',
  );
  const shapes = [
    {
      blockIndex: 8,
      type: block8.type,
      name: block8.name,
      flags: block8.flags,
      dataBlockIndex: block8.dataRef,
      geometryType: block10.type,
      vertexCount: block10.vertexCount,
      triangleCount: block10.triangleCount,
      hasNormals: block10.hasNormals,
      uvSetCount: block10.uvSetCount,
      propertyRefs: [...(block8.propertyRefs ?? [])],
      hasBaseTexture: false,
      baseTexture: null,
      staticPrimitiveEligible: false,
      exclusionReason: 'no-base-texture',
      role: 'collision-candidate-diagnostic-only',
    },
    {
      blockIndex: 16,
      type: block16.type,
      name: block16.name,
      flags: block16.flags,
      dataBlockIndex: block16.dataRef,
      controllerBlockIndex: block16.controllerRef,
      geometryType: block23.type,
      vertexCount: block23.vertexCount,
      triangleCount: block23.triangleCount,
      hasNormals: block23.hasNormals,
      uvSetCount: block23.uvSetCount,
      propertyRefs: [...(block16.propertyRefs ?? [])],
      hasBaseTexture: Boolean(
        block16.propertyRefs?.includes(19)
        && baseSlot?.sourceRef === 20
        && externalPng === 'portal_1_00.png',
      ),
      baseTexture: externalPng || null,
      staticPrimitiveEligible: false,
      exclusionReason: 'no-valid-triangles',
      role: 'particle-shape',
    },
  ];
  const rawController = readNifBlockRawPayload(
    nifBuffer,
    block17,
    'controller',
  );
  const controllerPayload = parsePortal1ParticleControllerPayload(
    rawController.payload,
    {
      expectedSlotCount:
        PORTAL1_PARTICLE_CONTROLLER_PINS.slotCount,
      expectedActiveCount:
        PORTAL1_PARTICLE_CONTROLLER_PINS.activeCount,
    },
  );
  const closestInitialCandidate =
    comparePortal1InitialPositionCandidates(
      rawController.payload,
      block23.positions,
    );
  const rawGrowFade = readNifBlockRawPayload(
    nifBuffer,
    block18,
    'growFade',
  );
  const growFadePayload = parsePortal1GrowFadePayload(rawGrowFade.payload);
  const typeCounts = Object.fromEntries(
    Object.entries(parsed.typeCounts).sort(([left], [right]) => (
      left.localeCompare(right)
    )),
  );
  const asset = {
    schema: PORTAL1_PARTICLE_ASSET_SCHEMA,
    modelId: 'portal_1',
    runtimeExecutionClaim: false,
    sourceReadMode: 'raw-static-bytes-only',
    nif: {
      relativePath: PORTAL1_PARTICLE_ASSET_PINS.nif.relativePath,
      bytes: nifBuffer.length,
      sha256: sha256(nifBuffer),
      format: parsed.format?.header ?? null,
      version: parsed.format?.version ?? null,
      versionHex: parsed.format?.versionHex ?? null,
      blockCount: parsed.blockCount,
      rootIndex: parsed.rootIndex,
      footer: {
        offset: parsed.footer.offset,
        byteLength: parsed.footer.byteLength,
        rootCount: parsed.footer.rootCount,
        roots: [...parsed.footer.roots],
      },
    },
    texture: {
      relativePath: PORTAL1_PARTICLE_ASSET_PINS.texture.relativePath,
      bytes: textureBuffer.length,
      sha256: sha256(textureBuffer),
      width: png.width,
      height: png.height,
      bitDepth: png.bitDepth,
      colorType: png.colorType,
      sourceFileName: block20.sourceFileName,
      resolvedExternalPng: externalPng,
      embeddedPixelDataRef: block20.pixelDataRef,
    },
    typeCounts,
    shapes,
    staticMeshConversion: {
      status: 'blocked-particle-only',
      renderablePrimitiveCount: shapes.filter(
        (shape) => shape.staticPrimitiveEligible,
      ).length,
      renderableTriangleCount: shapes
        .filter((shape) => shape.staticPrimitiveEligible)
        .reduce((sum, shape) => sum + shape.triangleCount, 0),
      renderableVertexCount: shapes
        .filter((shape) => shape.staticPrimitiveEligible)
        .reduce((sum, shape) => sum + shape.vertexCount, 0),
      skippedShapeCount: shapes.filter(
        (shape) => !shape.staticPrimitiveEligible,
      ).length,
      archivedModelJsonExists: fs.existsSync(
        path.join(
          webRoot,
          'imports',
          'gayax-portal-assets',
          'models',
          'portal_1.json',
        ),
      ),
    },
    particleSystem: {
      shapeBlockIndex: 16,
      dataBlockIndex: 23,
      controllerBlockIndex: 17,
      slotCount: block23.vertexCount,
      activeParticleCount: particleSystem.activeParticleCount,
      particleRadius: particleSystem.particleRadius,
      boundingSphere: {
        valid: Boolean(block23.boundingSphere?.valid),
        center: [...(block23.boundingSphere?.center ?? [])],
        radius: block23.boundingSphere?.radius ?? null,
      },
      positions: {
        floatCount: positionsStats.count,
        invalidCount: positionsStats.nonFiniteCount,
      },
      sizes: {
        present: Boolean(particleSystem.hasParticleSizes),
        count: sizesStats.count,
        nonUnitCount: sizesNonUnitCount,
        nonFiniteCount: sizesStats.nonFiniteCount,
      },
      rotations: {
        present: Boolean(particleSystem.hasParticleRotations),
        floatCount: rotationsStats.count,
        quaternionCount: rotationsStats.count / 4,
        nonIdentityQuaternionCount: rotationsNonIdentityCount,
        nonFiniteCount: rotationsStats.nonFiniteCount,
      },
      flags: block16.flags,
      runtimeStatus: 'open',
    },
    controller: {
      blockIndex: 17,
      type: block17.type,
      parsedByNifParser: Boolean(block17.parsed),
      rawBlockBytes: block17.endOffset - block17.offset,
      tokenLengthBytes: rawController.tokenLengthBytes,
      payloadOffset: rawController.payloadOffset,
      ...controllerPayload,
      closestInitialPositionCandidate: closestInitialCandidate,
      runtimeStatus: 'open',
    },
    growFade: {
      blockIndex: 18,
      type: block18.type,
      parsedByNifParser: Boolean(block18.parsed),
      rawBlockBytes: block18.endOffset - block18.offset,
      tokenLengthBytes: rawGrowFade.tokenLengthBytes,
      payloadOffset: rawGrowFade.payloadOffset,
      ...growFadePayload,
      staticTargetMatchesController:
        growFadePayload.header.targetRef === 17,
      semantics:
        'static-fields-only-units-formula-clamp-ordering-open',
      runtimeStatus: 'open',
    },
    presentation: {
      texturing: {
        blockIndex: 19,
        applyMode: block19.applyMode,
        baseSlot: baseSlot
          ? {
              slot: baseSlot.slot,
              sourceRef: baseSlot.sourceRef,
              clampMode: baseSlot.clampMode,
              filterMode: baseSlot.filterMode,
              uvSet: baseSlot.uvSet,
            }
          : null,
      },
      sourceTexture: {
        blockIndex: 20,
        useExternal: block20.useExternal,
        sourceFileName: block20.sourceFileName,
        pixelDataRef: block20.pixelDataRef,
        externalPng,
        formatPrefs: { ...block20.formatPrefs },
        isStatic: block20.isStatic,
      },
      alphaProperty: {
        blockIndex: 21,
        flags: block21.flags,
        threshold: block21.threshold,
        decoded: { ...block21.decoded },
      },
      material: {
        blockIndex: 22,
        name: block22.name,
        flags: block22.flags,
        alphaFloat32: block22.alpha,
        alphaRounded: roundNumber(block22.alpha, 1),
        glossiness: block22.glossiness,
        emissive: [...block22.emissive],
      },
      zBufferPropertyCount: parseTypeCountValue(
        typeCounts,
        'NiZBufferProperty',
      ),
      runtimeBlendSortingStatus: 'open',
    },
    animation: {
      staticKinds: [
        'NiParticleSystemController/NiRotatingParticlesData',
        'NiParticleGrowFade',
      ],
      keyframeDataCount: parseTypeCountValue(typeCounts, 'NiKeyframeData'),
      flipControllerCount: parseTypeCountValue(
        typeCounts,
        'NiFlipController',
      ),
      morphControllerCount: parseTypeCountValue(
        typeCounts,
        'NiGeomMorpherController',
      ),
      uvControllerCount: parseTypeCountValue(
        typeCounts,
        'NiUVController',
      ),
      pixelDataCount: parseTypeCountValue(typeCounts, 'NiPixelData'),
      staticControllerReferences: [
        {
          blockIndex: 18,
          targetRef: growFadePayload.header.targetRef,
          nextControllerRef:
            growFadePayload.header.nextControllerRef,
        },
        {
          blockIndex: 17,
          targetRef: controllerPayload.header.targetRef,
          nextControllerRef:
            controllerPayload.header.nextControllerRef,
        },
      ],
      runtimePlaybackObserved: null,
      runtimeStatus: 'open',
    },
    visibility: {
      originalRuntimeVisibility: null,
      runtimeVisibilityStatus: 'open',
      staticShapeBlockIndexes: [8, 16],
      staticShapeCount: 2,
      collisionCandidateBlockIndexes: [8],
      collisionCandidateShapeCount: 1,
      boundary:
        '静态 shape/flags/候选投影不等同原版逐帧 m_bAppCulled、对象实例状态或权威碰撞。',
    },
    blockerCodes: [
      PORTAL1_PARTICLE_BLOCKERS.STATE_LAYOUT_CANDIDATE,
      PORTAL1_PARTICLE_BLOCKERS.EMIT_LIFECYCLE_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.MOTION_RNG_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.GROWFADE_SEMANTICS_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.AXIS_BILLBOARD_SIZE_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.ALPHA_BLEND_SORT_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.UV_ATLAS_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.RUNTIME_VISIBILITY_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.AUTHORITATIVE_COLLISION_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.EVENT_BINDING_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.PLACEMENT_ORIGIN_GROUNDING_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.ONLINE_LANDING_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.HEURISTIC_NO_EVIDENCE_OPEN,
      PORTAL1_PARTICLE_BLOCKERS.STATIC_ZERO_PRIMITIVES_WIRING_DEFERRED,
    ],
  };
  assertPortal1AssetInvariants(asset);
  return asset;
}

export function loadE145PortalParticleReference({
  evidencePath = path.join(
    repoRoot,
    PORTAL1_E145_EVIDENCE_PINS.relativePath,
  ),
} = {}) {
  const buffer = fs.readFileSync(evidencePath);
  if (
    buffer.length !== PORTAL1_E145_EVIDENCE_PINS.bytes
    || sha256(buffer) !== PORTAL1_E145_EVIDENCE_PINS.sha256
  ) {
    throw new Error('E145 evidence 身份与 RF-W040 pin 不一致');
  }
  const evidence = JSON.parse(buffer.toString('utf8'));
  if (
    evidence?.schema !== PORTAL1_E145_EVIDENCE_PINS.schema
    || evidence?.evidenceId !== PORTAL1_E145_EVIDENCE_PINS.evidenceId
    || evidence?.issue !== PORTAL1_E145_EVIDENCE_PINS.issue
    || evidence?.round !== PORTAL1_E145_EVIDENCE_PINS.round
    || evidence?.status !== PORTAL1_E145_EVIDENCE_PINS.status
    || evidence?.runtimeClaim !== false
    || evidence?.staticOnly !== true
  ) {
    throw new Error('E145 evidence 根身份或只读声明不符');
  }
  if (
    !Array.isArray(evidence?.nifs?.models)
    || !Array.isArray(evidence?.gates36?.gates)
    || evidence.gates36.gates.length !== 36
  ) {
    throw new Error('E145 evidence 缺少 models 或 36 门集合');
  }
  if (
    evidence.summary?.assertions !== 470
    || evidence.summary?.passedAssertions !== 470
    || evidence.summary?.failedAssertions !== 0
    || evidence.summary?.uniqueAssertionIds !== 470
  ) {
    throw new Error('E145 assertion 汇总不符');
  }
  const portal1Model = evidence.nifs.models.find(
    (model) => model.id === 'portal_1',
  );
  if (!portal1Model) {
    throw new Error('E145 evidence 缺少 portal_1 model');
  }
  const gates = [...evidence.gates36.gates]
    .map((gate) => {
      const box = gate.triggerBox ?? null;
      const triggerBox = box
        ? {
            min: {
              x: assertFinite(box.min?.x, `${gate.code}.triggerBox.min.x`),
              y: assertFinite(box.min?.y, `${gate.code}.triggerBox.min.y`),
            },
            max: {
              x: assertFinite(box.max?.x, `${gate.code}.triggerBox.max.x`),
              y: assertFinite(box.max?.y, `${gate.code}.triggerBox.max.y`),
            },
          }
        : null;
      return {
        gateCode: gate.code,
        zoneId: gate.zoneId,
        destinationZoneId: gate.destinationZoneId,
        routeZpid: gate.routeZpid,
        destinationName: gate.destinationName ?? null,
        resourceBindingClass: gate.resourceBindingClass,
        routeKind: gate.routeKind ?? null,
        visible: gate.visible,
        visibleInWorld: gate.visibleInWorld,
        webCurrentRendered: gate.webCurrentRendered,
        webCurrentResolvedModelId: gate.webCurrentResolvedModelId,
        directModelMismatch: gate.directModelMismatch,
        directModelId: gate.directTobEvidence?.modelId ?? null,
        directTobMatches: [
          ...(gate.directTobEvidence?.type6Records ?? []),
        ],
        triggerBox,
        triggerBoxCenter: triggerBox
          ? {
              x: roundNumber(
                (triggerBox.min.x + triggerBox.max.x) / 2,
              ),
              y: roundNumber(
                (triggerBox.min.y + triggerBox.max.y) / 2,
              ),
            }
          : null,
        triggerBoxCenterRaw: {
          x: gate.x ?? null,
          y: gate.y ?? null,
        },
      };
    })
    .sort((left, right) => left.gateCode.localeCompare(right.gateCode));
  const activeWorldBounds = Object.fromEntries(
    (evidence.tables?.activeWorldBounds ?? []).map((entry) => [
      String(entry.zoneId),
      {
        minX: entry.bounds.minX,
        minY: entry.bounds.minY,
        maxX: entry.bounds.maxX,
        maxY: entry.bounds.maxY,
        physicalIndex: entry.physicalIndex,
        rawRecordSha256: entry.rawRecordSha256,
        sourceOffset: entry.sourceOffset,
      },
    ]),
  );
  const controllers =
    portal1Model.payloads?.particleSystemControllers ?? [];
  const growFades =
    portal1Model.payloads?.particleGrowFades ?? [];
  const classification = {
    totalGates: gates.length,
    directGates: gates.filter(
      (gate) => gate.resourceBindingClass === 'direct',
    ).length,
    heuristicGates: gates.filter(
      (gate) => gate.resourceBindingClass === 'heuristic',
    ).length,
    noEvidenceGates: gates.filter(
      (gate) => gate.resourceBindingClass === 'no-evidence',
    ).length,
    unclosedDirectGates: gates.filter(
      (gate) => gate.resourceBindingClass !== 'direct',
    ).length,
    directGateCodes: gates
      .filter((gate) => gate.resourceBindingClass === 'direct')
      .map((gate) => gate.gateCode),
    heuristicGateCodes: gates
      .filter((gate) => gate.resourceBindingClass === 'heuristic')
      .map((gate) => gate.gateCode),
    noEvidenceGateCodes: gates
      .filter((gate) => gate.resourceBindingClass === 'no-evidence')
      .map((gate) => gate.gateCode),
    currentWeb: {
      visibleGates: gates.filter(
        (gate) => gate.visible === true
          || gate.visibleInWorld === true,
      ).length,
      visibleInWorldGates: gates.filter(
        (gate) => gate.visibleInWorld === true,
      ).length,
      renderDataGates: gates.filter(
        (gate) => gate.webCurrentRendered === true,
      ).length,
      resolvedModelCounts: {
        es_portal: gates.filter(
          (gate) => gate.webCurrentResolvedModelId === 'es_portal',
        ).length,
        ge_portal: gates.filter(
          (gate) => gate.webCurrentResolvedModelId === 'ge_portal',
        ).length,
      },
      directModelMismatchCount: gates.filter(
        (gate) => gate.directModelMismatch === true,
      ).length,
    },
  };
  return {
    evidencePath: path.relative(repoRoot, evidencePath).replaceAll('\\', '/'),
    bytes: buffer.length,
    sha256: sha256(buffer),
    schema: evidence.schema,
    evidenceId: evidence.evidenceId,
    issue: evidence.issue,
    round: evidence.round,
    generatedAt: evidence.generatedAt,
    date: evidence.date,
    runtimeClaim: evidence.runtimeClaim,
    staticOnly: evidence.staticOnly,
    status: evidence.status,
    summary: { ...evidence.summary },
    counts: { ...evidence.counts },
    gates,
    classification,
    activeWorldBounds,
    portal1Model: {
      id: portal1Model.id,
      fileName: portal1Model.fileName,
      bytes: portal1Model.bytes,
      sha256: portal1Model.sha256,
      parser: { ...portal1Model.parser },
      bounds: structuredClone(portal1Model.bounds),
      visibility: { ...portal1Model.visibility },
      collisionCandidates: {
        ...portal1Model.collisionCandidates,
        blockIndexes: [
          ...portal1Model.collisionCandidates.blockIndexes,
        ],
      },
      particleSystems: structuredClone(portal1Model.particleSystems),
      controller: controllers.length === 1
        ? structuredClone(controllers[0])
        : null,
      growFade: growFades.length === 1
        ? structuredClone(growFades[0])
        : null,
      textures: {
        ...portal1Model.textures,
        bindings: structuredClone(portal1Model.textures.bindings),
        embeddedPixelDataRefs: [
          ...portal1Model.textures.embeddedPixelDataRefs,
        ],
        externalPngs: [...portal1Model.textures.externalPngs],
        texturedShapeBlockIndexes: [
          ...portal1Model.textures.texturedShapeBlockIndexes,
        ],
      },
      staticAnimationSummary: {
        ...portal1Model.staticAnimationSummary,
        kinds: [...portal1Model.staticAnimationSummary.kinds],
      },
      emptyAnimationPayloads: {
        keyframes: portal1Model.payloads?.keyframes?.length ?? null,
        flipControllers:
          portal1Model.payloads?.flipControllers?.length ?? null,
        morphControllerCount:
          portal1Model.payloads?.morphControllers?.count ?? null,
        uvControllers:
          portal1Model.payloads?.uvControllers?.length ?? null,
        pixelData: portal1Model.payloads?.pixelData?.length ?? null,
      },
    },
    events: {
      eventTableActiveRowCount:
        evidence.events?.eventContractE94?.table?.activeRowCount ?? null,
      contentRows:
        evidence.events?.contentAndObjects?.content?.rowCount ?? null,
      contentEventIdZeroRows:
        evidence.events?.contentAndObjects?.content?.zeroRows ?? null,
      objectRows:
        evidence.events?.contentAndObjects?.objects?.rowCount ?? null,
      objectEventIdZeroRows:
        evidence.events?.contentAndObjects?.objects?.zeroRows ?? null,
      spawnGroupEventIdZeroRows:
        evidence.events?.spawnGroup?.eventIdZeroRows ?? null,
      eventMessageNodeBytes:
        evidence.events?.eventMessageModel?.nodeBytes ?? null,
      boundary:
        PORTAL1_EVENT_BOUNDARY,
    },
  };
}

function inspectDirectTobRecords({
  webRoot = projectRoot,
  reference,
  rawRecordBuffers = null,
} = {}) {
  if (!reference || !Array.isArray(reference.gates)) {
    throw new TypeError('direct TOB inspection 需要 E145 reference');
  }
  const gateByCode = new Map(
    reference.gates.map((gate) => [gate.gateCode, gate]),
  );
  return PORTAL1_DIRECT_GATE_PINS.map((pin) => {
    const gate = gateByCode.get(pin.gateCode);
    if (!gate) {
      throw new Error(`E145 缺少 direct gate ${pin.gateCode}`);
    }
    const boundsEntry = reference.activeWorldBounds?.[String(pin.zoneId)];
    if (!boundsEntry) {
      throw new Error(`E145 缺少 zone ${pin.zoneId} active bounds`);
    }
    let rawRecordBuffer;
    if (rawRecordBuffers) {
      rawRecordBuffer = rawRecordBuffers[pin.tobKey];
      assertBuffer(
        rawRecordBuffer,
        `rawRecordBuffers[${pin.tobKey}]`,
      );
      if (rawRecordBuffer.length !== 32) {
        throw new RangeError(
          `rawRecordBuffers[${pin.tobKey}] 必须为 32 B`,
        );
      }
    } else {
      const sourcePath = path.resolve(webRoot, pin.sourceFile);
      const buffer = fs.readFileSync(sourcePath);
      const offset = pin.recordIndex * 32;
      rawRecordBuffer = buffer.subarray(offset, offset + 32);
      if (rawRecordBuffer.length !== 32) {
        throw new RangeError(
          `${pin.sourceFile}:${pin.recordIndex} 越界`,
        );
      }
    }
    const rawType = rawRecordBuffer.readUInt32LE(0);
    const rawTypeId = rawRecordBuffer.readUInt16LE(4);
    const rawFlags = rawRecordBuffer.readUInt16LE(6);
    const raw = {
      clientWorldX: readTobFloat(rawRecordBuffer, 8),
      clientWorldY: readTobFloat(rawRecordBuffer, 12),
      elevation: readTobFloat(rawRecordBuffer, 16),
      transformA: readTobFloat(rawRecordBuffer, 20),
      transformB: readTobFloat(rawRecordBuffer, 24),
      boundExtent: readTobFloat(rawRecordBuffer, 28),
    };
    const rawRecordSha256 = sha256(rawRecordBuffer);
    if (
      rawType !== 6
      || rawTypeId !== 3
      || rawFlags !== 0
      || rawRecordSha256 !== pin.rawRecordSha256
      || !isDeepStrictEqual(raw, { ...pin.raw })
    ) {
      throw new Error(`${pin.gateCode} 原始 TOB record 偏离 pin`);
    }
    if (
      gate.zoneId !== pin.zoneId
      || gate.destinationZoneId !== pin.destinationZoneId
      || gate.routeZpid !== pin.routeZpid
      || gate.resourceBindingClass !== 'direct'
      || gate.visible !== false
      || gate.visibleInWorld !== false
      || gate.webCurrentRendered !== false
      || gate.webCurrentResolvedModelId !== 'ge_portal'
      || gate.directModelMismatch !== true
      || gate.directModelId !== 'portal_1'
      || !Array.isArray(gate.directTobMatches)
      || gate.directTobMatches.length !== 1
    ) {
      throw new Error(`${pin.gateCode} E145 direct gate 证据不一致`);
    }
    const match = gate.directTobMatches[0];
    if (
      match.tobKey !== pin.tobKey
      || match.flags !== 0
      || match.typeId !== 3
      || match.noconvertId !== 3
      || match.noconvertFileName !== 'portal_1.NIF'
      || match.activeZpid !== pin.routeZpid
    ) {
      throw new Error(`${pin.gateCode} E145 TOB 匹配字段不一致`);
    }
    if (
      !isDeepStrictEqual(
        {
          minX: boundsEntry.minX,
          minY: boundsEntry.minY,
          maxX: boundsEntry.maxX,
          maxY: boundsEntry.maxY,
        },
        { ...pin.activeZoneBounds },
      )
    ) {
      throw new Error(
        `${pin.gateCode} active zone ${pin.zoneId} bounds 偏离 pin`,
      );
    }
    if (
      !isDeepStrictEqual(gate.triggerBox, { ...pin.triggerBox })
      || !isDeepStrictEqual(
        gate.triggerBoxCenter,
        { ...pin.triggerBoxCenter },
      )
      || gate.triggerBoxCenterRaw.x !== pin.triggerBoxCenter.x
      || gate.triggerBoxCenterRaw.y !== pin.triggerBoxCenter.y
    ) {
      throw new Error(
        `${pin.gateCode} E145 triggerBox/center 偏离 pin`,
      );
    }
    const serverWorld = {
      x: raw.clientWorldX / 20,
      y: raw.clientWorldY / 20,
    };
    const modernLocal = {
      x: roundNumber(serverWorld.x - boundsEntry.minX),
      y: roundNumber(serverWorld.y - boundsEntry.minY),
    };
    const elevationWorld = roundNumber(raw.elevation / 20);
    const derivedTransform = {
      yawRadians: roundNumber(raw.transformA),
      scale: roundNumber(raw.transformB),
      footprintRadiusClient: roundNumber(raw.boundExtent),
      footprintRadiusWorld: roundNumber(raw.boundExtent / 20),
    };
    const triggerBoxCenterDelta = {
      x: roundNumber(
        modernLocal.x - pin.triggerBoxCenter.x,
      ),
      y: roundNumber(
        modernLocal.y - pin.triggerBoxCenter.y,
      ),
    };
    const activeZoneBounds = {
      minX: boundsEntry.minX,
      minY: boundsEntry.minY,
      maxX: boundsEntry.maxX,
      maxY: boundsEntry.maxY,
      width: boundsEntry.maxX - boundsEntry.minX,
      height: boundsEntry.maxY - boundsEntry.minY,
    };
    const record = {
      gateCode: pin.gateCode,
      zoneId: pin.zoneId,
      destinationZoneId: pin.destinationZoneId,
      routeZpid: pin.routeZpid,
      tobKey: pin.tobKey,
      sourceFile: pin.sourceFile,
      sourceZoneId: pin.sourceZoneId,
      recordIndex: pin.recordIndex,
      rawRecord: {
        bytes: 32,
        type: rawType,
        typeId: rawTypeId,
        flags: rawFlags,
        ...raw,
        sha256: rawRecordSha256,
      },
      noconvert: {
        id: match.noconvertId,
        fileName: match.noconvertFileName,
        modelId: gate.directModelId,
      },
      placementCandidate: {
        clientUnitsPerWorldUnit: 20,
        activeZoneBounds,
        serverWorld: {
          x: roundNumber(serverWorld.x),
          y: roundNumber(serverWorld.y),
        },
        modernLocal,
        elevationCandidate: {
          valueWorld: elevationWorld,
          source: 'tob-elevation/20',
          authoritativeGrounding: false,
        },
        derivedTransform,
        triggerBox: { ...pin.triggerBox },
        triggerBoxCenter: { ...pin.triggerBoxCenter },
        triggerBoxCenterDelta,
        status: 'static-candidate-only-not-admitted',
        admissionDecision: 'blocked',
        authoritativeOriginGrounding: false,
      },
      e145ReferenceMatched: true,
    };
    assertPortal1DirectRecordInvariants(record);
    return record;
  });
}

export function assertPortal1DirectRecordInvariants(record) {
  const pin = DIRECT_PIN_BY_GATE.get(record?.gateCode);
  if (!pin) {
    throw new Error(`未知 direct gate：${record?.gateCode}`);
  }
  assertEqual(record.zoneId, pin.zoneId, `${pin.gateCode}.zoneId`);
  assertEqual(
    record.destinationZoneId,
    pin.destinationZoneId,
    `${pin.gateCode}.destinationZoneId`,
  );
  assertEqual(record.routeZpid, pin.routeZpid, `${pin.gateCode}.routeZpid`);
  assertEqual(record.tobKey, pin.tobKey, `${pin.gateCode}.tobKey`);
  assertEqual(record.sourceFile, pin.sourceFile, `${pin.gateCode}.sourceFile`);
  assertEqual(record.sourceZoneId, pin.sourceZoneId, `${pin.gateCode}.sourceZoneId`);
  assertEqual(record.recordIndex, pin.recordIndex, `${pin.gateCode}.recordIndex`);
  assertEqual(record.rawRecord, {
    bytes: 32,
    type: 6,
    typeId: 3,
    flags: 0,
    ...pin.raw,
    sha256: pin.rawRecordSha256,
  }, `${pin.gateCode}.rawRecord`);
  assertEqual(record.noconvert, {
    id: 3,
    fileName: 'portal_1.NIF',
    modelId: 'portal_1',
  }, `${pin.gateCode}.noconvert`);
  assertEqual(record.placementCandidate, {
    clientUnitsPerWorldUnit: 20,
    activeZoneBounds: {
      ...pin.activeZoneBounds,
      width: pin.activeZoneBounds.maxX - pin.activeZoneBounds.minX,
      height: pin.activeZoneBounds.maxY - pin.activeZoneBounds.minY,
    },
    serverWorld: {
      x: roundNumber(pin.raw.clientWorldX / 20),
      y: roundNumber(pin.raw.clientWorldY / 20),
    },
    modernLocal: { ...pin.modernLocal },
    elevationCandidate: {
      valueWorld: pin.elevationWorld,
      source: 'tob-elevation/20',
      authoritativeGrounding: false,
    },
    derivedTransform: {
      yawRadians: pin.yawRadians,
      scale: pin.scale,
      footprintRadiusClient: pin.footprintRadiusClient,
      footprintRadiusWorld: pin.footprintRadiusWorld,
    },
    triggerBox: { ...pin.triggerBox },
    triggerBoxCenter: { ...pin.triggerBoxCenter },
    triggerBoxCenterDelta: { ...pin.triggerBoxCenterDelta },
    status: 'static-candidate-only-not-admitted',
    admissionDecision: 'blocked',
    authoritativeOriginGrounding: false,
  }, `${pin.gateCode}.placementCandidate`);
  assertEqual(
    record.e145ReferenceMatched,
    true,
    `${pin.gateCode}.e145ReferenceMatched`,
  );
  return true;
}

export function assertPortal1DirectRecordsInvariants(records) {
  if (!Array.isArray(records) || records.length !== 4) {
    throw new Error('RF-W040 direct TOB records 必须恰好 4 条');
  }
  assertEqual(
    records.map((record) => record.gateCode),
    PORTAL1_DIRECT_GATE_PINS.map((entry) => entry.gateCode),
    'directGateCodes',
  );
  for (const record of records) {
    assertPortal1DirectRecordInvariants(record);
  }
  return true;
}

function reconcileE145Reference(asset, directRecords, reference) {
  const mismatches = createMismatchCollector();
  const model = reference?.portal1Model;
  mismatches.equal(
    'reference.identity',
    {
      schema: reference?.schema,
      evidenceId: reference?.evidenceId,
      issue: reference?.issue,
      round: reference?.round,
      bytes: reference?.bytes,
      sha256: reference?.sha256,
      runtimeClaim: reference?.runtimeClaim,
      staticOnly: reference?.staticOnly,
      status: reference?.status,
      summary: reference?.summary,
    },
    {
      schema: PORTAL1_E145_EVIDENCE_PINS.schema,
      evidenceId: PORTAL1_E145_EVIDENCE_PINS.evidenceId,
      issue: PORTAL1_E145_EVIDENCE_PINS.issue,
      round: PORTAL1_E145_EVIDENCE_PINS.round,
      bytes: PORTAL1_E145_EVIDENCE_PINS.bytes,
      sha256: PORTAL1_E145_EVIDENCE_PINS.sha256,
      runtimeClaim: false,
      staticOnly: true,
      status: PORTAL1_E145_EVIDENCE_PINS.status,
      summary: {
        assertions: 470,
        passedAssertions: 470,
        failedAssertions: 0,
        uniqueAssertionIds: 470,
      },
    },
  );
  mismatches.equal(
    'reference.counts',
    {
      assertions: reference?.counts?.assertions,
      gates: reference?.counts?.gates,
      directStaticBindingGates:
        reference?.counts?.directStaticBindingGates,
      heuristicExactAnchorGates:
        reference?.counts?.heuristicExactAnchorGates,
      noEvidenceSubsetGates:
        reference?.counts?.noEvidenceSubsetGates,
      unclosedDirectBindingGates:
        reference?.counts?.unclosedDirectBindingGates,
      currentWebRenderedGates:
        reference?.counts?.currentWebRenderedGates,
      currentWebEsPortalModelGates:
        reference?.counts?.currentWebEsPortalModelGates,
      currentWebGePortalModelGates:
        reference?.counts?.currentWebGePortalModelGates,
      tobType6Records:
        reference?.counts?.tobType6Records,
      tobMatchedType6Records:
        reference?.counts?.tobMatchedType6Records,
      tobExcludedType6Records:
        reference?.counts?.tobExcludedType6Records,
    },
    {
      assertions: 470,
      gates: 36,
      directStaticBindingGates: 4,
      heuristicExactAnchorGates: 6,
      noEvidenceSubsetGates: 26,
      unclosedDirectBindingGates: 32,
      currentWebRenderedGates: 0,
      currentWebEsPortalModelGates: 6,
      currentWebGePortalModelGates: 30,
      tobType6Records: 10,
      tobMatchedType6Records: 4,
      tobExcludedType6Records: 6,
    },
  );
  mismatches.equal(
    'reference.evidencePath',
    reference?.evidencePath,
    PORTAL1_E145_EVIDENCE_PINS.relativePath,
  );
  mismatches.equal(
    'reference.portal1Model.identity',
    {
      id: model?.id,
      fileName: model?.fileName,
      bytes: model?.bytes,
      sha256: model?.sha256,
      blockCount: model?.parser?.blockCount,
      sceneShapeCount: model?.parser?.sceneShapeCount,
      shapeBlockCount: model?.parser?.shapeBlockCount,
      lodCount: model?.parser?.lodCount,
      typeCounts: model?.parser?.typeCounts,
    },
    {
      id: 'portal_1',
      fileName: 'portal_1.nif',
      bytes: PORTAL1_PARTICLE_ASSET_PINS.nif.bytes,
      sha256: PORTAL1_PARTICLE_ASSET_PINS.nif.sha256,
      blockCount: 24,
      sceneShapeCount: 2,
      shapeBlockCount: 2,
      lodCount: 1,
      typeCounts: { ...PORTAL1_PARTICLE_NIF_TYPE_COUNTS },
    },
  );
  mismatches.equal(
    'reference.portal1Model.visibility',
    {
      originalRuntimeVisibility:
        model?.visibility?.originalRuntimeVisibility,
      runtimeVisibilityStatus:
        model?.visibility?.runtimeVisibilityStatus,
      survivingShapeBlockIndexes:
        model?.visibility?.survivingShapeBlockIndexes,
      appCulledShapeCount:
        model?.visibility?.appCulledShapeCount,
      morphExcludedShapeCount:
        model?.visibility?.morphExcludedShapeCount,
    },
    {
      originalRuntimeVisibility: null,
      runtimeVisibilityStatus: 'open',
      survivingShapeBlockIndexes: [8, 16],
      appCulledShapeCount: 0,
      morphExcludedShapeCount: 0,
    },
  );
  mismatches.equal(
    'reference.portal1Model.collisionCandidates',
    model?.collisionCandidates,
    {
      authorityBoundary:
        'diagnostic-candidate-only; not authoritative collision registration',
      blockIndexes: [8],
      count: 1,
      rule:
        'describeEnvironmentShapeCollision(shape).collisionEligible && geometry.triangleCount > 0',
      triangleCount: 2,
      vertexCount: 4,
    },
  );
  mismatches.equal(
    'reference.portal1Model.particleSystems',
    model?.particleSystems,
    [
      {
        activeParticleCount: 1279,
        controllerBlockIndex: 17,
        controllerType: 'NiParticleSystemController',
        dataBlockIndex: 23,
        dataPayloadBytes: 257951,
        dataPayloadSha256:
          '5061b03a3441439f40090433ee692309127122b4a5e667914c97fa80d063c64a',
        fullArraysSerialized: false,
        hasRotations: true,
        hasSizes: true,
        kind: 'rotating-particles',
        particleRadius: 13.5,
        shapeBlockIndex: 16,
        shapeFlags: 148,
        shapeType: 'NiRotatingParticles',
        slotCount: 8060,
      },
    ],
  );
  mismatches.equal(
    'reference.portal1Model.controller.header',
    model?.controller?.header,
    { ...PORTAL1_PARTICLE_CONTROLLER_PINS.header },
  );
  mismatches.equal(
    'reference.portal1Model.controller.counts',
    {
      blockIndex: model?.controller?.blockIndex,
      dataBlockIndex: model?.controller?.dataBlockIndex,
      targetBlockIndex: model?.controller?.targetBlockIndex,
      targetType: model?.controller?.targetType,
      slotCount: model?.controller?.slotCount,
      activeCount: model?.controller?.activeCount,
      activeCountWithinSlots:
        model?.controller?.activeCountWithinSlots,
      payloadBytes: model?.controller?.payloadBytes,
      payloadSha256: model?.controller?.payloadSha256,
      preStateBlockBytes: model?.controller?.preStateBlockBytes,
      preStateBlockSha256:
        model?.controller?.preStateBlockSha256,
      tailBytes: model?.controller?.tailBytes,
      tailSha256: model?.controller?.tailSha256,
      recordOffset: model?.controller?.recordOffset,
      recordBytes: model?.controller?.recordBytes,
      recordCount: model?.controller?.recordCount,
      consecutiveSlotIndexPrefix:
        model?.controller?.consecutiveSlotIndexPrefix,
      matchingSlotIndexCount:
        model?.controller?.matchingSlotIndexCount,
      trailingBytes: model?.controller?.trailingBytes,
      trailingBytesHex:
        model?.controller?.trailingBytesHex,
      trailingSha256: model?.controller?.trailingSha256,
      semantics: model?.controller?.semantics,
    },
    {
      blockIndex: 17,
      dataBlockIndex: 23,
      targetBlockIndex: 16,
      targetType: 'NiRotatingParticles',
      slotCount: 8060,
      activeCount: 1279,
      activeCountWithinSlots: true,
      payloadBytes: 322554,
      payloadSha256:
        PORTAL1_PARTICLE_CONTROLLER_PINS.payloadSha256,
      preStateBlockBytes: 111,
      preStateBlockSha256:
        PORTAL1_PARTICLE_CONTROLLER_PINS.preStateSha256,
      tailBytes: 322528,
      tailSha256: PORTAL1_PARTICLE_CONTROLLER_PINS.tailSha256,
      recordOffset: 141,
      recordBytes: 40,
      recordCount: 8060,
      consecutiveSlotIndexPrefix: 1315,
      matchingSlotIndexCount: 1315,
      trailingBytes: 13,
      trailingBytesHex:
        PORTAL1_PARTICLE_CONTROLLER_PINS.trailingHex,
      trailingSha256:
        PORTAL1_PARTICLE_CONTROLLER_PINS.trailingSha256,
      semantics:
        'candidate-layout-not-full-particle-simulator',
    },
  );
  mismatches.equal(
    'reference.portal1Model.controller.firstRecord',
    model?.controller?.firstRecord,
    {
      bytes: 40,
      flagsU32: 0,
      positionCandidate: [
        -0.00001774409793142695,
        6.715675183104308e-20,
        -202.9688262939453,
      ],
      reservedU16: 0,
      scalarCandidateA: 3.5523879528045654,
      scalarCandidateB: 4.468906879425049,
      semantics: 'candidate-layout-not-full-particle-simulator',
      sha256:
        PORTAL1_PARTICLE_CONTROLLER_PINS.firstRecordSha256,
      slotIndex: 0,
      vectorCandidate: [1, 0, 0],
    },
  );
  mismatches.equal(
    'reference.portal1Model.controller.firstRecordHex',
    model?.controller?.firstRecordBytesHex,
    PORTAL1_PARTICLE_CONTROLLER_PINS.firstRecordHex,
  );
  mismatches.equal(
    'reference.portal1Model.controller.closestCandidate',
    {
      slotIndex:
        model?.controller?.initialPositionCorrelation?.slotIndex,
      maxAbsDifference: roundNumber(
        model?.controller?.initialPositionCorrelation
          ?.maxAbsDifference,
      ),
    },
    {
      slotIndex: 1100,
      maxAbsDifference: 68.735313,
    },
  );
  mismatches.close(
    'asset.controller.closestInitialPositionCandidate.maxAbsDifference',
    asset.controller.closestInitialPositionCandidate.maxAbsDifference,
    model?.controller?.initialPositionCorrelation?.maxAbsDifference,
    1e-9,
  );
  mismatches.equal(
    'reference.portal1Model.growFade',
    model?.growFade,
    {
      blockIndex: 18,
      fade: 0.3333333432674408,
      grow: 0.3333333432674408,
      nextControllerRef: -1,
      payloadBytes: 16,
      payloadSha256:
        PORTAL1_GROWFADE_PINS.payloadSha256,
      targetRef: 17,
      trailingBytes: 0,
    },
  );
  mismatches.equal(
    'reference.portal1Model.textures',
    {
      embeddedPixelDataRefs:
        model?.textures?.embeddedPixelDataRefs,
      externalPngs: model?.textures?.externalPngs,
      texturedShapeBlockIndexes:
        model?.textures?.texturedShapeBlockIndexes,
    },
    {
      embeddedPixelDataRefs: [],
      externalPngs: ['portal_1_00.png'],
      texturedShapeBlockIndexes: [16],
    },
  );
  mismatches.equal(
    'reference.portal1Model.staticAnimationSummary',
    model?.staticAnimationSummary,
    {
      kinds: [
        'NiParticleSystemController/NiRotatingParticlesData',
        'NiParticleGrowFade',
      ],
      runtimePlaybackObserved: null,
      runtimeStatus: 'open',
    },
  );
  mismatches.equal(
    'reference.portal1Model.emptyAnimationPayloads',
    model?.emptyAnimationPayloads,
    {
      keyframes: 0,
      flipControllers: 0,
      morphControllerCount: 0,
      uvControllers: 0,
      pixelData: 0,
    },
  );
  mismatches.equal(
    'reference.gateClassification',
    {
      totalGates: reference?.classification?.totalGates,
      directGates: reference?.classification?.directGates,
      heuristicGates: reference?.classification?.heuristicGates,
      noEvidenceGates:
        reference?.classification?.noEvidenceGates,
      unclosedDirectGates:
        reference?.classification?.unclosedDirectGates,
      directGateCodes:
        reference?.classification?.directGateCodes,
      heuristicGateCodes:
        reference?.classification?.heuristicGateCodes,
    },
    {
      totalGates: 36,
      directGates: 4,
      heuristicGates: 6,
      noEvidenceGates: 26,
      unclosedDirectGates: 32,
      directGateCodes: PORTAL1_DIRECT_GATE_PINS.map(
        (entry) => entry.gateCode,
      ),
      heuristicGateCodes: [...PORTAL1_HEURISTIC_GATE_PINS],
    },
  );
  mismatches.equal(
    'reference.currentWebObservation',
    reference?.classification?.currentWeb,
    {
      visibleGates: 0,
      visibleInWorldGates: 0,
      renderDataGates: 0,
      resolvedModelCounts: {
        es_portal: 6,
        ge_portal: 30,
      },
      directModelMismatchCount: 4,
    },
  );
  mismatches.equal(
    'reference.events',
    reference?.events,
    {
      eventTableActiveRowCount: 0,
      contentRows: 16629,
      contentEventIdZeroRows: 16629,
      objectRows: 32069,
      objectEventIdZeroRows: 32069,
      spawnGroupEventIdZeroRows: 32069,
      eventMessageNodeBytes: 28,
      boundary: PORTAL1_EVENT_BOUNDARY,
    },
  );
  const referenceGateByCode = new Map(
    (reference?.gates ?? []).map((gate) => [gate.gateCode, gate]),
  );
  mismatches.equal(
    'reference.directGateCount',
    (reference?.gates ?? []).filter(
      (gate) => gate.resourceBindingClass === 'direct',
    ).length,
    4,
  );
  for (const pin of PORTAL1_DIRECT_GATE_PINS) {
    const bounds = reference?.activeWorldBounds?.[String(pin.zoneId)];
    mismatches.equal(
      `reference.activeWorldBounds.${pin.zoneId}`,
      bounds
        ? {
            minX: bounds.minX,
            minY: bounds.minY,
            maxX: bounds.maxX,
            maxY: bounds.maxY,
          }
        : null,
      { ...pin.activeZoneBounds },
    );
  }
  for (const record of directRecords) {
    const pin = DIRECT_PIN_BY_GATE.get(record.gateCode);
    const gate = referenceGateByCode.get(record.gateCode);
    mismatches.equal(
      `reference.directGate.${record.gateCode}`,
      {
        zoneId: gate?.zoneId,
        destinationZoneId: gate?.destinationZoneId,
        routeZpid: gate?.routeZpid,
        resourceBindingClass: gate?.resourceBindingClass,
        visible: gate?.visible,
        visibleInWorld: gate?.visibleInWorld,
        webCurrentRendered: gate?.webCurrentRendered,
        webCurrentResolvedModelId:
          gate?.webCurrentResolvedModelId,
        directModelMismatch: gate?.directModelMismatch,
        directModelId: gate?.directModelId,
        triggerBox: gate?.triggerBox,
        triggerBoxCenter: gate?.triggerBoxCenter,
        triggerBoxCenterRaw: gate?.triggerBoxCenterRaw,
      },
      {
        zoneId: pin.zoneId,
        destinationZoneId: pin.destinationZoneId,
        routeZpid: pin.routeZpid,
        resourceBindingClass: 'direct',
        visible: false,
        visibleInWorld: false,
        webCurrentRendered: false,
        webCurrentResolvedModelId: 'ge_portal',
        directModelMismatch: true,
        directModelId: 'portal_1',
        triggerBox: { ...pin.triggerBox },
        triggerBoxCenter: { ...pin.triggerBoxCenter },
        triggerBoxCenterRaw: { ...pin.triggerBoxCenter },
      },
    );
  }
  return {
    status: mismatches.mismatches.length === 0
      ? 'matched'
      : 'mismatched',
    mismatches: mismatches.mismatches,
    checkedAreas: [
      'reference-identity-and-470-assertions',
      'portal1-nif-identity-and-static-blocks',
      'portal1-particle-data-and-controller-payload',
      'portal1-candidate-records-and-closest-position',
      'portal1-growfade-static-payload',
      'portal1-texture-animation-payload-boundaries',
      '36-gate-classification-and-current-web-observation',
      '4-direct-tob-and-trigger-box-reconciliation',
      'event-table-and-eventid-zero-observation',
    ],
    reference: {
      evidencePath: reference?.evidencePath,
      schema: reference?.schema,
      evidenceId: reference?.evidenceId,
      issue: reference?.issue,
      round: reference?.round,
      generatedAt: reference?.generatedAt,
      bytes: reference?.bytes,
      sha256: reference?.sha256,
      runtimeClaim: reference?.runtimeClaim,
      staticOnly: reference?.staticOnly,
      status: reference?.status,
      summary: reference?.summary,
    },
  };
}

export function assertPortal1ParticleContractInvariants(contract) {
  const expectedCounts = PORTAL1_PARTICLE_EXPECTED_COUNTS;
  assertEqual(
    contract?.schema,
    PORTAL1_PARTICLE_CONTRACT_SCHEMA,
    'contract.schema',
  );
  assertEqual(contract?.schemaVersion, 1, 'contract.schemaVersion');
  assertEqual(
    contract?.generatedAt,
    PORTAL1_PARTICLE_GENERATED_AT,
    'contract.generatedAt',
  );
  assertEqual(contract?.date, PORTAL1_PARTICLE_DATE, 'contract.date');
  assertEqual(
    contract?.workItem,
    PORTAL1_PARTICLE_WORK_ITEM,
    'contract.workItem',
  );
  assertEqual(contract?.issue, PORTAL1_PARTICLE_ISSUE, 'contract.issue');
  assertEqual(
    contract?.status,
    'shadow-contract-ready-runtime-blocked',
    'contract.status',
  );
  assertEqual(
    contract?.runtimeExecutionClaim,
    false,
    'contract.runtimeExecutionClaim',
  );
  assertEqual(
    contract?.productIntegrationApplied,
    false,
    'contract.productIntegrationApplied',
  );
  assertEqual(
    contract?.runtimeWiringStatus,
    'shadow-contract-only-no-product-file-changed',
    'contract.runtimeWiringStatus',
  );
  assertPortal1AssetInvariants(contract?.portal1Asset);
  assertPortal1DirectRecordsInvariants(
    contract?.directGateEvidence?.gates,
  );
  assertEqual(
    contract?.directGateEvidence?.status,
    'raw-tob-and-e145-matched',
    'contract.directGateEvidence.status',
  );
  assertEqual(
    contract?.directGateEvidence?.totalDirectGates,
    4,
    'contract.directGateEvidence.totalDirectGates',
  );
  assertEqual(
    contract?.e145CrossCheck?.status,
    'matched',
    'contract.e145CrossCheck.status',
  );
  assertEqual(
    contract?.e145CrossCheck?.mismatches,
    [],
    'contract.e145CrossCheck.mismatches',
  );
  assertEqual(
    contract?.e145CrossCheck?.reference?.sha256,
    PORTAL1_E145_EVIDENCE_PINS.sha256,
    'contract.e145CrossCheck.reference.sha256',
  );
  assertEqual(contract?.summary, {
    totalGates: expectedCounts.totalGates,
    directGates: expectedCounts.directGates,
    heuristicGates: expectedCounts.heuristicGates,
    noEvidenceGates: expectedCounts.noEvidenceGates,
    unclosedDirectGates: expectedCounts.unclosedDirectGates,
    currentWebVisibleGates:
      expectedCounts.currentWebVisibleGates,
    currentWebVisibleInWorldGates:
      expectedCounts.currentWebVisibleInWorldGates,
    currentWebRenderDataGates:
      expectedCounts.currentWebRenderDataGates,
    currentWebModelMismatchGates:
      expectedCounts.currentWebModelMismatchGates,
    portal1StaticRenderablePrimitives:
      expectedCounts.staticRenderablePrimitives,
    portal1StaticRenderableTriangles:
      expectedCounts.staticRenderableTriangles,
    portal1ParticleSlots: expectedCounts.particleSlots,
    portal1ActiveParticles: expectedCounts.activeParticles,
    controllerPayloadBytes:
      PORTAL1_PARTICLE_CONTROLLER_PINS.payloadBytes,
    candidateRecordCount:
      PORTAL1_PARTICLE_CONTROLLER_PINS.recordCount,
    candidateNonZeroRecords:
      PORTAL1_PARTICLE_CONTROLLER_PINS.nonzeroRecordCount,
    candidateZeroSuffixRecords:
      PORTAL1_PARTICLE_CONTROLLER_PINS.zeroRecordCount,
    growFadePayloadBytes:
      PORTAL1_GROWFADE_PINS.payloadBytes,
    e145Assertions:
      expectedCounts.e145Assertions,
    residualCount:
      PORTAL1_PARTICLE_RESIDUAL_SPECS.length,
  }, 'contract.summary');
  assertEqual(contract?.gateClassification, {
    totalGates: 36,
    directGates: 4,
    heuristicGates: 6,
    noEvidenceGates: 26,
    unclosedDirectGates: 32,
    directGateCodes: ['G09', 'G15', 'G19', 'G24'],
    heuristicGateCodes: ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
    noEvidenceGateCodes: [...EXPECTED_NO_EVIDENCE_GATE_CODES],
    currentWeb: {
      visibleGates: 0,
      visibleInWorldGates: 0,
      renderDataGates: 0,
      resolvedModelCounts: {
        es_portal: 6,
        ge_portal: 30,
      },
      directModelMismatchCount: 4,
    },
  }, 'contract.gateClassification');
  assertEqual(
    contract?.e145CrossCheck?.checkedAreas,
    [
      'reference-identity-and-470-assertions',
      'portal1-nif-identity-and-static-blocks',
      'portal1-particle-data-and-controller-payload',
      'portal1-candidate-records-and-closest-position',
      'portal1-growfade-static-payload',
      'portal1-texture-animation-payload-boundaries',
      '36-gate-classification-and-current-web-observation',
      '4-direct-tob-and-trigger-box-reconciliation',
      'event-table-and-eventid-zero-observation',
    ],
    'contract.e145CrossCheck.checkedAreas',
  );
  assertEqual(contract?.runtimeStatus, {
    particlePlayback: { status: 'open', observed: null },
    growFade: { status: 'open', observed: null },
    visibility: {
      status: 'open',
      observed: null,
      currentWebVisibleGates: 0,
      currentWebRenderDataGates: 0,
    },
    authoritativeCollision: {
      status: 'open',
      observed: null,
      collisionCandidateBlockIndexes: [8],
      authority: 'candidate-diagnostic-only-not-runtime-collision',
    },
    eventBinding: {
      status: 'open',
      observed: null,
      eventTableActiveRows: 0,
      contentEventIdZeroRows: 16629,
      objectEventIdZeroRows: 32069,
      perGateBinding: null,
    },
    onlineLanding: {
      status: 'open',
      observed: null,
      rngSeed: null,
      sampleTrace: null,
    },
    alphaBlendingSorting: { status: 'open', observed: null },
    authoritativePlacement: {
      status: 'open',
      observed: null,
      candidateGateCodes: ['G09', 'G15', 'G19', 'G24'],
    },
  }, 'contract.runtimeStatus');
  assertEqual(
    contract?.residuals,
    PORTAL1_PARTICLE_RESIDUAL_SPECS,
    'contract.residuals',
  );
  return true;
}

export function buildPortal1ParticleContract({
  webRoot = projectRoot,
  reference = null,
  asset = null,
  directGateRecords = null,
  rawRecordBuffers = null,
} = {}) {
  const loadedReference =
    reference ?? loadE145PortalParticleReference();
  const loadedAsset = asset ?? inspectPortal1ParticleAsset({ webRoot });
  assertPortal1AssetInvariants(loadedAsset);
  const records = directGateRecords ?? inspectDirectTobRecords({
    webRoot,
    reference: loadedReference,
    rawRecordBuffers,
  });
  assertPortal1DirectRecordsInvariants(records);
  const e145CrossCheck = reconcileE145Reference(
    loadedAsset,
    records,
    loadedReference,
  );
  const classification = loadedReference.classification;
  const contract = {
    schema: PORTAL1_PARTICLE_CONTRACT_SCHEMA,
    schemaVersion: 1,
    generatedAt: PORTAL1_PARTICLE_GENERATED_AT,
    date: PORTAL1_PARTICLE_DATE,
    workItem: PORTAL1_PARTICLE_WORK_ITEM,
    issue: PORTAL1_PARTICLE_ISSUE,
    status: 'shadow-contract-ready-runtime-blocked',
    runtimeExecutionClaim: false,
    productIntegrationApplied: false,
    runtimeWiringStatus:
      'shadow-contract-only-no-product-file-changed',
    originalSourcePolicy: {
      staticEvidenceRule:
        '只读取归档 NIF/PNG 原始字节、TOB 原始记录与 E145 静态证据；候选字段与静态块不得外推为运行态公式。',
      renderableRule:
        'portal_1 静态转换必须保持 0 renderable primitive/triangle；block 8 仅作碰撞候选诊断。',
      growFadeRule:
        'GrowFade 只确认 controller 18→17 引用与 1/3 两静态字段；单位、公式、夹取与顺序全部 open。',
      runtimeRule:
        '粒子播放、可见性、碰撞、逐门 Event 与在线落点全部保持 open/null；不得启动产品接线或宣称 live 1:1。',
    },
    summary: {
      totalGates: 36,
      directGates: 4,
      heuristicGates: 6,
      noEvidenceGates: 26,
      unclosedDirectGates: 32,
      currentWebVisibleGates: 0,
      currentWebVisibleInWorldGates: 0,
      currentWebRenderDataGates: 0,
      currentWebModelMismatchGates: 4,
      portal1StaticRenderablePrimitives: 0,
      portal1StaticRenderableTriangles: 0,
      portal1ParticleSlots: 8060,
      portal1ActiveParticles: 1279,
      controllerPayloadBytes: 322554,
      candidateRecordCount: 8060,
      candidateNonZeroRecords: 1315,
      candidateZeroSuffixRecords: 6745,
      growFadePayloadBytes: 16,
      e145Assertions: 470,
      residualCount: PORTAL1_PARTICLE_RESIDUAL_SPECS.length,
    },
    portal1Asset: loadedAsset,
    directGateEvidence: {
      status: 'raw-tob-and-e145-matched',
      totalDirectGates: records.length,
      gates: records,
      boundary:
        '4 direct 门只闭合 raw TOB type6→active ZoningPoint→portal_1 静态候选与 E145 对账；不授权可见渲染、粒子播放或权威碰撞。',
    },
    gateClassification: {
      totalGates: classification.totalGates,
      directGates: classification.directGates,
      heuristicGates: classification.heuristicGates,
      noEvidenceGates: classification.noEvidenceGates,
      unclosedDirectGates: classification.unclosedDirectGates,
      directGateCodes: [...classification.directGateCodes],
      heuristicGateCodes: [...classification.heuristicGateCodes],
      noEvidenceGateCodes: [
        ...classification.noEvidenceGateCodes,
      ],
      currentWeb: structuredClone(classification.currentWeb),
    },
    runtimeStatus: {
      particlePlayback: { status: 'open', observed: null },
      growFade: { status: 'open', observed: null },
      visibility: {
        status: 'open',
        observed: null,
        currentWebVisibleGates: 0,
        currentWebRenderDataGates: 0,
      },
      authoritativeCollision: {
        status: 'open',
        observed: null,
        collisionCandidateBlockIndexes: [8],
        authority: 'candidate-diagnostic-only-not-runtime-collision',
      },
      eventBinding: {
        status: 'open',
        observed: null,
        eventTableActiveRows: 0,
        contentEventIdZeroRows: 16629,
        objectEventIdZeroRows: 32069,
        perGateBinding: null,
      },
      onlineLanding: {
        status: 'open',
        observed: null,
        rngSeed: null,
        sampleTrace: null,
      },
      alphaBlendingSorting: { status: 'open', observed: null },
      authoritativePlacement: {
        status: 'open',
        observed: null,
        candidateGateCodes: ['G09', 'G15', 'G19', 'G24'],
      },
    },
    e145CrossCheck,
    residuals: PORTAL1_PARTICLE_RESIDUAL_SPECS.map(
      (entry) => ({ ...entry }),
    ),
  };
  if (e145CrossCheck.mismatches.length > 0) {
    throw new Error(
      `RF-W040 与 E145 交叉校验失配：${
        JSON.stringify(e145CrossCheck.mismatches.slice(0, 3))
      }`,
    );
  }
  assertPortal1ParticleContractInvariants(contract);
  return contract;
}

export function loadPortal1ParticleContract() {
  if (!defaultContractCache) {
    defaultContractCache = buildPortal1ParticleContract();
  }
  return structuredClone(defaultContractCache);
}

export function buildPortal1BlockerRegister(
  contract,
  { outputArtifactNames = [] } = {},
) {
  assertPortal1ParticleContractInvariants(contract);
  return {
    schema: 'gayax-portal1-particle-blocker-register-v1',
    schemaVersion: 1,
    generatedAt: PORTAL1_PARTICLE_GENERATED_AT,
    workItem: PORTAL1_PARTICLE_WORK_ITEM,
    issue: PORTAL1_PARTICLE_ISSUE,
    status: 'blocked-fail-closed',
    runtimeExecutionClaim: false,
    decision: {
      directGates: PORTAL1_DIRECT_GATE_PINS.map(
        (entry) => entry.gateCode,
      ),
      allowedVisibleGates: [],
      allowedModelFetches: [],
      allowedPortal1RuntimeLoads: [],
      allowedParticlePlayback: false,
      allowedAuthoritativeCollision: false,
      allowedEventBinding: false,
      allowedOnlineLanding: false,
    },
    blockers: contract.residuals.map((entry) => ({ ...entry })),
    staticAsset: {
      modelId: contract.portal1Asset.modelId,
      nifSha256: contract.portal1Asset.nif.sha256,
      textureSha256: contract.portal1Asset.texture.sha256,
      blockCount: contract.portal1Asset.nif.blockCount,
      shapeCount: contract.portal1Asset.shapes.length,
      renderablePrimitiveCount:
        contract.portal1Asset.staticMeshConversion
          .renderablePrimitiveCount,
      renderableTriangleCount:
        contract.portal1Asset.staticMeshConversion
          .renderableTriangleCount,
      particleSlotCount:
        contract.portal1Asset.particleSystem.slotCount,
      activeParticleCount:
        contract.portal1Asset.particleSystem.activeParticleCount,
      controllerPayloadSha256:
        contract.portal1Asset.controller.payloadSha256,
      growFadePayloadSha256:
        contract.portal1Asset.growFade.payloadSha256,
      particleRuntimeStatus:
        contract.portal1Asset.controller.runtimeStatus,
    },
    exactOutputBoundary: {
      productFilesModified: [],
      frozenBaselineFilesModified: [],
      sharedIndexOrVersionModified: false,
      gitWritePerformed: false,
      githubWritePerformed: false,
      databaseWritePerformed: false,
      artifactNames: [...outputArtifactNames].sort(),
      manifestIncludesSelfHash: false,
    },
  };
}

