#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { cameraOrbitOffset } from '../public/camera-math.js';
import { decodeCharacterModelPackage } from '../public/character-mesh-format.js';
import { buildEnvironmentModelMatrix } from '../public/world-renderer.js';
import { WORLDS } from '../src/worlds.js';

export const SCHEMA_VERSION = 1;
export const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 151,
  evidenceId: 'E171',
  routeKey: 'R151E171',
  primaryRoutes: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-contract-closed-runtime-open',
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  pixelVerified: false,
  networkAccess: false,
  sshAccess: false,
  dbAccess: false,
  vmOrGuiInvocation: false,
  serviceStartStop: false,
  injectionOrCapture: false,
  originalCodeExecution: false,
  productCodeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
});

export const CLIENT_INPUT_SPEC = Object.freeze({
  id: 'client_binary',
  logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4_337_664,
  sha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
});

export const EXPECTED_PE = Object.freeze({
  peOffset: 0x148,
  machine: 0x014c,
  optionalMagic: 0x010b,
  imageBase: 0x00400000,
  sizeOfImage: 0x004d2000,
  sections: Object.freeze([
    Object.freeze({
      name: '.text',
      virtualSize: 0x26c962,
      virtualAddress: 0x1000,
      rawSize: 0x26d000,
      rawPointer: 0x1000,
    }),
    Object.freeze({
      name: '.rdata',
      virtualSize: 0x180e82,
      virtualAddress: 0x26e000,
      rawSize: 0x181000,
      rawPointer: 0x26e000,
    }),
    Object.freeze({
      name: '.data',
      virtualSize: 0xd4914,
      virtualAddress: 0x3ef000,
      rawSize: 0x26000,
      rawPointer: 0x3ef000,
    }),
    Object.freeze({
      name: '.data1',
      virtualSize: 0x920,
      virtualAddress: 0x4c4000,
      rawSize: 0x1000,
      rawPointer: 0x415000,
    }),
    Object.freeze({
      name: '.rsrc',
      virtualSize: 0xcf78,
      virtualAddress: 0x4c5000,
      rawSize: 0xd000,
      rawPointer: 0x416000,
    }),
  ]),
});

export const FUNCTION_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'FUN_004a5b00',
    va: 0x004a5b00,
    spanBytes: 869,
    scope: 'full',
    role: 'strict-single-sided-triangle-mesh-ray-intersection',
    sha256:
      '594e61db4001db34fe380f3151e682265389a399149ab159de113c09e78b7b95',
  }),
  Object.freeze({
    id: 'FUN_004a5e70',
    va: 0x004a5e70,
    spanBytes: 27,
    scope: 'full',
    role: 'vec3-dot',
    sha256:
      '25ba150d2b6ea3f99c0599dccd2749583269c4a3901df515c470aea895b0e5b1',
  }),
  Object.freeze({
    id: 'FUN_004a5e90',
    va: 0x004a5e90,
    spanBytes: 57,
    scope: 'full',
    role: 'vec3-cross',
    sha256:
      'b6f0fbe3630f63ef21daa0aff21474fdbe7ffdd80ad695b2d86fe461a6b4f168',
  }),
  Object.freeze({
    id: 'FUN_005bb3e0',
    va: 0x005bb3e0,
    spanBytes: 83,
    scope: 'full',
    role: 'mat3-multiply-vec3',
    sha256:
      '0ae2e6e48275a91f25142a4361be2c69784d0054629f74d5ef8a5a763acdbd99',
  }),
  Object.freeze({
    id: 'FUN_0041f8a0',
    va: 0x0041f8a0,
    spanBytes: 25,
    scope: 'full',
    role: 'vec3-copy',
    sha256:
      '66f50239e7eca922033451ce5bfdf4e3e44cdc54514dbac3e5ad6a7f5d93a90d',
  }),
  Object.freeze({
    id: 'FUN_006101a0',
    va: 0x006101a0,
    spanBytes: 760,
    scope: 'full',
    role: 'state-cache-constructor-tableC-initializer',
    sha256:
      '1e5bcbe1826ae88a61b3bce3d4993ed7ee04ba66f582e1427af8ad47dce41be8',
  }),
  Object.freeze({
    id: 'FUN_00610580',
    va: 0x00610580,
    spanBytes: 145,
    scope: 'full',
    role: 'state-cache-factory-0x121c',
    sha256:
      '1e6d0111b5be4cf6c66e1bcedd1332d086678a47c30bfa8813a86fd926dbd1f5',
  }),
  Object.freeze({
    id: 'FUN_00610a60',
    va: 0x00610a60,
    spanBytes: 710,
    scope: 'full',
    role: 'state-cache-runtime-defaults-raw-state-0x16-equals-2',
    sha256:
      'debae7dc3017331012465ed6d3d71a5dce7be0d5e20df4e5a5c37c9e85ef02ec',
  }),
  Object.freeze({
    id: 'FUN_00611010',
    va: 0x00611010,
    spanBytes: 358,
    scope: 'full',
    role: 'stencil-and-tableC-cull-render-state-submit',
    sha256:
      '7dcc603488d085e44288773edfe4a78181d318fac3538fe10c7642a448e429b0',
  }),
  Object.freeze({
    id: 'FUN_0060f850',
    va: 0x0060f850,
    spanBytes: 76,
    scope: 'full',
    role: 'texture-stage-state-cache-setter',
    sha256:
      'd1a80915fd483996381b6f6e70075911a21a864f4414c70467fe28007e40665c',
  }),
  Object.freeze({
    id: 'FUN_00612050',
    va: 0x00612050,
    spanBytes: 2_496,
    scope: 'full',
    role: 'renderer-defaults-texture-stage-state-22-unit-float',
    sha256:
      '0feb1f68a0da2487c416e7a3b384e470c3fce0148fab2d97846a5d41dcb01125',
  }),
  Object.freeze({
    id: 'FUN_005b2380',
    va: 0x005b2380,
    spanBytes: 78,
    scope: 'full',
    role: 'NiStencilProperty-default-constructor',
    sha256:
      'e12da875489c0b1c7a6cdb0bf592884e9348dd937d47da30e239dd926f66d540',
  }),
  Object.freeze({
    id: 'FUN_005b23e0',
    va: 0x005b23e0,
    spanBytes: 171,
    scope: 'full',
    role: 'NiStencilProperty-load',
    sha256:
      '13f4c0db6f3cabe6bbfc76084c05d0fe84b5da898ba2252bd019ec77deb78907',
  }),
  Object.freeze({
    id: 'FUN_005b2490',
    va: 0x005b2490,
    spanBytes: 131,
    scope: 'full',
    role: 'NiStencilProperty-save',
    sha256:
      '2e1a31c3a8e45b09e32225818af6407981cb91657660f33bbed490751cbb43f0',
  }),
  Object.freeze({
    id: 'FUN_005b2520',
    va: 0x005b2520,
    spanBytes: 105,
    scope: 'full',
    role: 'NiStencilProperty-compare',
    sha256:
      'ee8a06758a8a7d8512b916205a6bc752570ace248390fe3b1bfbb30b9ee8424c',
  }),
  Object.freeze({
    id: 'FUN_004015d0',
    va: 0x004015d0,
    spanBytes: 23,
    fingerprintBytes: 20,
    scope: 'prefix',
    role: 'NiStencilProperty-factory-registration-thunk',
    sha256:
      '0627c8ed013463c162186fa23a5a9d192fb6a74c1a9cc3b7ba3474256c405bd5',
  }),
  Object.freeze({
    id: 'FUN_005974a0',
    va: 0x005974a0,
    spanBytes: 64,
    fingerprintBytes: 64,
    scope: 'prefix',
    role: 'type-factory-registry-helper',
    sha256:
      '158326285714bf3d37b5fa45e5fb0f4328bcf90cf698c423fa936d7f90efb081',
  }),
]);

export const CONSTANT_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'triangleRayEpsilon',
    va: 0x0066f478,
    bytesHex: 'acc52737',
    value: Math.fround(1e-5),
    role: 'positive-barycentric-and-determinant-threshold',
  }),
  Object.freeze({
    id: 'unitFloat',
    va: 0x0066e918,
    bytesHex: '0000803f',
    value: 1,
    role: 'unit-float-consumed-during-ray-intersection',
  }),
  Object.freeze({
    id: 'nistencilPropertyTypeName',
    va: 0x007fd034,
    ascii: 'NiStencilProperty',
    role: 'factory-registration-type-string',
  }),
]);

export const INSTRUCTION_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'raycast.epsilonGate.1',
    va: 0x004a5d11,
    bytesHex: 'd81d78f46600',
    role: 'first-x87-epsilon-comparison',
  }),
  Object.freeze({
    id: 'raycast.epsilonGate.2',
    va: 0x004a5d7b,
    bytesHex: 'd81d78f46600',
    role: 'second-x87-epsilon-comparison',
  }),
  Object.freeze({
    id: 'raycast.epsilonGate.3',
    va: 0x004a5dd1,
    bytesHex: 'd81578f46600',
    role: 'third-x87-epsilon-comparison',
  }),
  Object.freeze({
    id: 'raycast.epsilonGate.4',
    va: 0x004a5dfe,
    bytesHex: 'd81578f46600',
    role: 'fourth-x87-epsilon-comparison',
  }),
  Object.freeze({
    id: 'tableC.selectorZero',
    va: 0x006101a4,
    bytesHex: '33db',
    role: 'zeroes-ebx-used-for-tableC-selector-and-zero-defaults',
  }),
  Object.freeze({
    id: 'tableC.ediThree',
    va: 0x0061022b,
    bytesHex: 'bf03000000',
    role: 'loads-3-into-edi',
  }),
  Object.freeze({
    id: 'tableC.esiOne',
    va: 0x006102f9,
    bytesHex: 'be01000000',
    role: 'loads-1-into-esi',
  }),
  Object.freeze({
    id: 'tableC.eaxTwo',
    va: 0x00610325,
    bytesHex: 'b802000000',
    role: 'loads-2-into-eax',
  }),
  Object.freeze({
    id: 'tableC.plus194',
    va: 0x0061040b,
    bytesHex: '898594010000',
    role: 'writes-eax-2-to-renderer-plus-0x194',
  }),
  Object.freeze({
    id: 'tableC.plus198',
    va: 0x00610371,
    bytesHex: '89bd98010000',
    role: 'writes-edi-3-to-renderer-plus-0x198',
  }),
  Object.freeze({
    id: 'tableC.plus19c',
    va: 0x00610411,
    bytesHex: '89859c010000',
    role: 'writes-eax-2-to-renderer-plus-0x19c',
  }),
  Object.freeze({
    id: 'tableC.plus1a0',
    va: 0x00610377,
    bytesHex: '89bda0010000',
    role: 'writes-edi-3-to-renderer-plus-0x1a0',
  }),
  Object.freeze({
    id: 'tableC.plus1a4',
    va: 0x00610365,
    bytesHex: '89bda4010000',
    role: 'writes-edi-3-to-renderer-plus-0x1a4',
  }),
  Object.freeze({
    id: 'tableC.plus1a8',
    va: 0x00610417,
    bytesHex: '8985a8010000',
    role: 'writes-eax-2-to-renderer-plus-0x1a8',
  }),
  Object.freeze({
    id: 'tableC.plus1ac',
    va: 0x0061036b,
    bytesHex: '89b5ac010000',
    role: 'writes-esi-1-to-renderer-plus-0x1ac',
  }),
  Object.freeze({
    id: 'tableC.plus1b0',
    va: 0x0061037d,
    bytesHex: '89b5b0010000',
    role: 'writes-esi-1-to-renderer-plus-0x1b0',
  }),
  Object.freeze({
    id: 'tableC.plus1b4',
    va: 0x0061041d,
    bytesHex: '899db4010000',
    role: 'writes-ebx-0-to-renderer-plus-0x1b4-selector',
  }),
  Object.freeze({
    id: 'cull.readDrawMode',
    va: 0x00611136,
    bytesHex: '8b5334',
    role: 'reads-NiStencilProperty-drawMode-at-object-plus-0x34',
  }),
  Object.freeze({
    id: 'cull.readSelector',
    va: 0x00611139,
    bytesHex: '8b86b4010000',
    role: 'reads-tableC-selector-at-renderer-plus-0x1b4',
  }),
  Object.freeze({
    id: 'cull.readCache',
    va: 0x00611142,
    bytesHex: '8b869c020000',
    role: 'reads-cached-raw-state-0x16-at-renderer-plus-0x29c',
  }),
  Object.freeze({
    id: 'cull.readTableC',
    va: 0x00611148,
    bytesHex: '8bbc8e94010000',
    role: 'reads-tableC-entry-at-renderer-plus-0x194',
  }),
  Object.freeze({
    id: 'cull.raw22Submit',
    va: 0x00611164,
    bytesHex: '576a16568b16ff92c8000000',
    role: 'submits-raw-state-0x16-through-device-vtable-plus-0xc8',
  }),
  Object.freeze({
    id: 'cull.factoryCall',
    va: 0x006041c1,
    bytesHex:
      'e8bac300008b8e6c0500008b56145152898668050000',
    role: 'calls-state-cache-factory-and-stores-result-at-renderer-plus-0x568',
  }),
  Object.freeze({
    id: 'cull.runtimeDefaultCompare',
    va: 0x00610ae8,
    bytesHex: '8b869c0200008d8e9c02000083f8027418',
    role: 'compares-renderer-plus-0x29c-with-2',
  }),
  Object.freeze({
    id: 'cull.runtimeDefaultRaw22',
    va: 0x00610b01,
    bytesHex: '8b46086a026a16508b08ff91c8000000',
    role: 'writes-raw-state-0x16-equals-2-during-state-cache-initialization',
  }),
  Object.freeze({
    id: 'stageState.layout',
    va: 0x0060f85b,
    bytesHex:
      '8bc6c1e0058b54241803c78b9cc1fc0900008d84c1fc090000',
    role: 'computes-stage-times-0x20-plus-state-cache-index',
  }),
  Object.freeze({
    id: 'stageState.submit',
    va: 0x0060f88b,
    bytesHex: '578b085650ff91fc000000',
    role: 'submits-texture-stage-state-through-device-vtable-plus-0xfc',
  }),
  Object.freeze({
    id: 'stageState22.defaultOne',
    va: 0x0061238d,
    bytesHex: 'c74424240000803f',
    role: 'stores-float-1.0-for-texture-stage-state-22-default',
  }),
  Object.freeze({
    id: 'stageState22.submit',
    va: 0x006124cb,
    bytesHex: '8b4c24248b4308516a168b105750ff92fc000000',
    role: 'submits-decimal-22-texture-stage-state-through-vtable-plus-0xfc',
  }),
  Object.freeze({
    id: 'nistencil.ctorDefaults',
    va: 0x005b23a5,
    bytesHex:
      '885e18c7461c04000000895e20c74624ffffffff895e28895e2cc7463003000000895e34',
    role: 'sets-NiStencilProperty-constructor-defaults-through-drawMode',
  }),
  Object.freeze({
    id: 'nistencil.registerType',
    va: 0x004015d0,
    bytesHex:
      '6880235b006834d07f00e8c15e190083c408a3f0428100c3',
    role: 'registers-FUN_005b2380-under-NiStencilProperty',
  }),
]);

export const ORIGINAL_TRIANGLE_EPSILON = Math.fround(1e-5);
export const TABLE_C_INITIAL_VALUES = Object.freeze([2, 3, 2, 3, 3, 2, 1, 1]);
export const TABLE_C_SELECTOR_INITIAL = 0;
export const RENDER_STATE_CULL_MODE = 0x16;
export const TEXTURE_STAGE_STATE_ORDINAL = 22;

export const NISTENCIL_PROPERTY_LAYOUT = Object.freeze([
  Object.freeze({
    field: 'enabled',
    offset: 0x18,
    width: 1,
    constructorDefault: 0,
    rawState: 52,
  }),
  Object.freeze({
    field: 'testFunction',
    offset: 0x1c,
    width: 4,
    constructorDefault: 4,
    rawState: 56,
  }),
  Object.freeze({
    field: 'reference',
    offset: 0x20,
    width: 4,
    constructorDefault: 0,
    rawState: 57,
  }),
  Object.freeze({
    field: 'mask',
    offset: 0x24,
    width: 4,
    constructorDefault: 0xffff_ffff,
    rawState: 58,
  }),
  Object.freeze({
    field: 'failAction',
    offset: 0x28,
    width: 4,
    constructorDefault: 0,
    rawState: 53,
  }),
  Object.freeze({
    field: 'zFailAction',
    offset: 0x2c,
    width: 4,
    constructorDefault: 0,
    rawState: 54,
  }),
  Object.freeze({
    field: 'passAction',
    offset: 0x30,
    width: 4,
    constructorDefault: 3,
    rawState: 55,
  }),
  Object.freeze({
    field: 'drawMode',
    offset: 0x34,
    width: 4,
    constructorDefault: 0,
    rawState: RENDER_STATE_CULL_MODE,
  }),
]);

export const RAYCAST_PREDICATE_ORDER = Object.freeze([
  'det >= 1e-5f',
  'uNum >= 1e-5f',
  'uNum <= det',
  'vNum >= 1e-5f',
  'f32(uNum + vNum) <= det',
  'tNum >= 1e-5f',
  't = f32(tNum / det)',
  't < best',
]);

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E171-F01',
    title: '单面求交谓词与浮点门限',
    requirement:
      '相机遮挡与相关三角查询必须按原版正行列式门限和重心门限实现；禁止 Math.abs(det)，禁止把 1e-8/1e-9 当成原版 epsilon，保留 t<best 严格比较与 NaN fail-closed。',
  }),
  Object.freeze({
    id: 'E171-F02',
    title: '局部射线与延长长度',
    requirement:
      '世界射线进入实例局部空间时，方向仅作逆线性矩阵变换且不归一化；最大 t 使用世界延长射线长度，命中 t 才可直接与世界距离比较。',
  }),
  Object.freeze({
    id: 'E171-F03',
    title: '几何求交与渲染 Cull 分离',
    requirement:
      'FUN_004a5b00 不读取 doubleSided、NiStencilProperty、alpha 或材质；渲染侧 raw state 0x16 由 tableC 按 drawMode 与 selector 查询，不能反向改写几何求交语义。',
  }),
  Object.freeze({
    id: 'E171-F04',
    title: 'NiStencilProperty 字段保真',
    requirement:
      'NIF 导入/导出必须保留 enabled、testFunction、reference、mask、failAction、zFailAction、passAction、drawMode 八字段及 drawMode=3 的原始值，避免把显式双面绘制状态丢失为缺省材质。',
  }),
  Object.freeze({
    id: 'E171-F05',
    title: '真实桥体回归与失败回退',
    requirement:
      '保留 W029 主射线无误命中、titanbridge01/02 定向延长射线命中和反向负行列式拒绝；资产哈希、几何或矩阵不可用时 fail-closed，不得回退粗 AABB。',
  }),
]);

export const RETRACTIONS = Object.freeze([
  Object.freeze({
    id: 'E171-X01',
    withdrawnClaim: 'FUN_004a5b00 无背面剔除，cullMode=none 代表原版求交语义',
    correctedClaim:
      'FUN_004a5b00 为严格单面求交：det 必须 >= +1e-5f，反向或未补偿反射绕序产生负 det 并被拒绝；函数不读取 doubleSided。',
    affectedReferences: Object.freeze([
      'Gayax逆向知识库/06-分析轮次/2026-12-19-145-RF-W054-室外相机桥体遮挡原版延长射线与表现层回退闭环.md:18,29',
      'gayax-web/CHANGELOG.md:13',
      'Gayax逆向知识库/07-Web重制项目.md:6',
      'Gayax逆向知识库/10-双轨任务清单与当前对齐.md:17',
    ]),
  }),
  Object.freeze({
    id: 'E171-X02',
    withdrawnClaim:
      'E98 stageDefaults.perStageScalarAndEnumDefaults 的 rawState=22/value=1 表示 D3DRS_CULLMODE=NONE',
    correctedClaim:
      '该 22/1 属于 FUN_00612050 的 texture-stage state 22 默认值，经 FUN_0060f850 的 stage*0x20+state 布局与设备 vtable +0xfc 提交；E98 原始状态数据保留，但不得解释成 render-state cull。',
    affectedReferences: Object.freeze([
      'Gayax逆向知识库/06-分析轮次/2026-12-19-149-RR-06-RR-07-RR-02-E168-相机坐标系D3D投影与输入位移链静态复核.md',
      'gayax-web/output/reverse-e98-modern-nif-pipeline/fixed-pipeline.json',
      'gayax-web/output/reverse-e98-modern-nif-pipeline/nif-inventory.json',
    ]),
  }),
]);

export const CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E171-C01',
    target: 'E119 submitStencilCullState.cull.value 注释口径',
    correction:
      'tableC 索引为 selector + drawMode*2；drawMode 选择相邻两项组，selector 选择组内项。公式本身正确，不能描述成 object+0x34 bit1 单独选择第二行。',
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E171-R01',
    status: 'open',
    content:
      '未运行原客户端 D3D8 捕获或实机像素对拍；raw state 22 数值链为 A 级，D3D8 枚举命名 1=NONE/2=CW/3=CCW 为 B 级 API 映射。',
  }),
  Object.freeze({
    id: 'E171-R02',
    status: 'open',
    content:
      '本轮仅复算 titanbridge01/02 与反射夹具；其他 Zone 的桥体、透明多 pass、排序后逐像素结果及完整全球矩阵/反射轴链尚未运行态闭合。',
  }),
  Object.freeze({
    id: 'E171-R03',
    status: 'open',
    content:
      'E171 仅输出原版规格，不改产品代码；W054 当前 cullMode=none 与双面强制逻辑需由正向路线按本契约迁移并做浏览器回归。',
  }),
]);

export const BRIDGE_INPUTS = Object.freeze([
  Object.freeze({
    assetId: 'building-es-titanbridge01',
    bytes: 253_054,
    sha256:
      '112bdaa090aae93c636c17029eb32127ded44e7a98982fa940265cf4099ca995',
    outputShapes: 24,
    triangleCount: 1_266,
    doubleSidedPrimitiveCount: 24,
    expectedGlobalTriangleIndex: 7,
    expectedPrimitiveIndex: 1,
    expectedLocalTriangleIndex: 3,
    expectedDet: 6_097_310,
    expectedT: 35.637004852,
  }),
  Object.freeze({
    assetId: 'building-es-titanbridge02',
    bytes: 294_124,
    sha256:
      '8a925864e1720ff07009b64d8bcdc82ed2526a95d610ca73e07b605c929e5cb2',
    outputShapes: 37,
    triangleCount: 1_100,
    doubleSidedPrimitiveCount: 37,
    expectedGlobalTriangleIndex: 972,
    expectedPrimitiveIndex: 31,
    expectedLocalTriangleIndex: 10,
    expectedDet: 645_976.5625,
    expectedT: 26.267656326,
  }),
]);

export const W029_MAIN_RAY = Object.freeze({
  target: Object.freeze([19_046.45, 402.4, 7_590.45]),
  desiredEye: Object.freeze([19_067.2857, 409.1374, 7_564.4407]),
});

const modulePath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(modulePath), '..');
const repoRoot = path.resolve(projectRoot, '..');
const binaryPath = path.join(repoRoot, ...CLIENT_INPUT_SPEC.logicalPath.split('/'));
const e98InventoryPath = path.join(
  projectRoot,
  'output',
  'reverse-e98-modern-nif-pipeline',
  'nif-inventory.json',
);
const f32Scratch = new Float32Array(1);
const u32Scratch = new Uint32Array(f32Scratch.buffer);

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function hex(value, width = 8) {
  return `0x${Number(value).toString(16).padStart(width, '0')}`;
}

export function round(value, digits = 9) {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(Number(value) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function nextDownFloat32(value) {
  const rounded = Math.fround(value);
  if (Number.isNaN(rounded) || rounded === Number.NEGATIVE_INFINITY) {
    return rounded;
  }
  if (rounded === 0) {
    u32Scratch[0] = 0x8000_0001;
    return f32Scratch[0];
  }
  f32Scratch[0] = rounded;
  u32Scratch[0] += rounded > 0 ? -1 : 1;
  return f32Scratch[0];
}

export function canonicalize(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map((entry) => canonicalize(entry));
  if (typeof value !== 'object') return String(value);
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, canonicalize(entry)]),
  );
}

export function stablePrettyJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

export function parsePe32(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 0x100) {
    throw new Error('PE buffer is too small');
  }
  if (buffer.readUInt16LE(0) !== 0x5a4d) throw new Error('missing MZ signature');
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('hex') !== '50450000') {
    throw new Error('missing PE signature');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sectionOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const zeroIndex = rawName.indexOf(0);
    sections.push({
      name: rawName
        .subarray(0, zeroIndex === -1 ? rawName.length : zeroIndex)
        .toString('ascii'),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  return {
    peOffset,
    machine,
    optionalMagic,
    imageBase,
    sizeOfImage,
    sections,
  };
}

export function resolveVaToFileOffset(pe, va) {
  const rva = va - pe.imageBase;
  for (const section of pe.sections) {
    const delta = rva - section.virtualAddress;
    if (delta >= 0 && delta < section.rawSize) {
      return {
        section: section.name,
        offset: section.rawPointer + delta,
        rva,
      };
    }
  }
  throw new Error(`VA is not file-backed: ${hex(va)}`);
}

export function readVa(buffer, pe, va, length) {
  const resolved = resolveVaToFileOffset(pe, va);
  if (resolved.offset + length > buffer.length) {
    throw new Error(`read exceeds binary: ${hex(va)} + ${length}`);
  }
  return buffer.subarray(resolved.offset, resolved.offset + length);
}

export function f32Vector(values) {
  if (!Array.isArray(values) || values.length !== 3) {
    throw new TypeError('vector must contain three values');
  }
  return [Math.fround(values[0]), Math.fround(values[1]), Math.fround(values[2])];
}

function vectorSub(left, right) {
  return [
    Math.fround(left[0] - right[0]),
    Math.fround(left[1] - right[1]),
    Math.fround(left[2] - right[2]),
  ];
}

function vectorCross(left, right) {
  return [
    Math.fround(
      Math.fround(left[1] * right[2]) - Math.fround(left[2] * right[1]),
    ),
    Math.fround(
      Math.fround(left[2] * right[0]) - Math.fround(left[0] * right[2]),
    ),
    Math.fround(
      Math.fround(left[0] * right[1]) - Math.fround(left[1] * right[0]),
    ),
  ];
}

function vectorDot(left, right) {
  return Math.fround(
    Math.fround(
      Math.fround(left[0] * right[0]) + Math.fround(left[1] * right[1]),
    ) + Math.fround(left[2] * right[2]),
  );
}

export function diagnoseOriginalTriangle({
  origin,
  direction,
  v0,
  v1,
  v2,
  maxT = Number.POSITIVE_INFINITY,
}) {
  const O = f32Vector(origin);
  const D = f32Vector(direction);
  const V0 = f32Vector(v0);
  const V1 = f32Vector(v1);
  const V2 = f32Vector(v2);
  const limit = Math.fround(maxT);
  const e1 = vectorSub(V1, V0);
  const e2 = vectorSub(V2, V0);
  const P = vectorCross(D, e2);
  const det = vectorDot(e1, P);
  const base = {
    det,
    epsilon: ORIGINAL_TRIANGLE_EPSILON,
    maxT: limit,
    readsDoubleSided: false,
  };
  if (!(det >= ORIGINAL_TRIANGLE_EPSILON)) {
    return { ...base, hit: false, reason: 'det-threshold' };
  }
  const T = vectorSub(O, V0);
  const uNum = vectorDot(T, P);
  if (!(uNum >= ORIGINAL_TRIANGLE_EPSILON)) {
    return { ...base, hit: false, reason: 'u-num-lower', uNum };
  }
  if (!(uNum <= det)) {
    return { ...base, hit: false, reason: 'u-num-upper', uNum };
  }
  const Q = vectorCross(T, e1);
  const vNum = vectorDot(Q, D);
  if (!(vNum >= ORIGINAL_TRIANGLE_EPSILON)) {
    return { ...base, hit: false, reason: 'v-num-lower', uNum, vNum };
  }
  const barycentricSum = Math.fround(uNum + vNum);
  if (!(barycentricSum <= det)) {
    return {
      ...base,
      hit: false,
      reason: 'barycentric-sum',
      uNum,
      vNum,
      barycentricSum,
    };
  }
  const tNum = vectorDot(Q, e2);
  if (!(tNum >= ORIGINAL_TRIANGLE_EPSILON)) {
    return {
      ...base,
      hit: false,
      reason: 't-num-threshold',
      uNum,
      vNum,
      barycentricSum,
      tNum,
    };
  }
  const t = Math.fround(tNum / det);
  if (!(t < limit)) {
    return {
      ...base,
      hit: false,
      reason: 'strict-max-t',
      uNum,
      vNum,
      barycentricSum,
      tNum,
      t,
    };
  }
  return {
    ...base,
    hit: true,
    reason: 'hit',
    t,
    u: Math.fround(uNum / det),
    v: Math.fround(vNum / det),
    uNum,
    vNum,
    barycentricSum,
    tNum,
  };
}

export function raycastOriginalTriangles({
  origin,
  direction,
  triangles,
  maxT = Number.POSITIVE_INFINITY,
}) {
  let best = Math.fround(maxT);
  let hit = null;
  for (let index = 0; index < triangles.length; index += 1) {
    const triangle = triangles[index];
    const result = diagnoseOriginalTriangle({
      origin,
      direction,
      v0: triangle.v0,
      v1: triangle.v1,
      v2: triangle.v2,
      maxT: best,
    });
    if (!result.hit) continue;
    best = result.t;
    hit = {
      ...result,
      triangleIndex: index,
      metadata: triangle.metadata ?? null,
    };
  }
  return { hit, t: best, origin: f32Vector(origin), direction: f32Vector(direction) };
}

export function invertAffineColumnMajor(matrix) {
  if (!matrix || matrix.length < 16) throw new TypeError('matrix must have 16 values');
  const a00 = matrix[0];
  const a01 = matrix[4];
  const a02 = matrix[8];
  const a10 = matrix[1];
  const a11 = matrix[5];
  const a12 = matrix[9];
  const a20 = matrix[2];
  const a21 = matrix[6];
  const a22 = matrix[10];
  const determinant =
    a00 * (a11 * a22 - a12 * a21)
    - a01 * (a10 * a22 - a12 * a20)
    + a02 * (a10 * a21 - a11 * a20);
  if (!Number.isFinite(determinant) || Math.abs(determinant) <= 1e-20) {
    throw new RangeError('matrix is singular');
  }
  const inverseDeterminant = 1 / determinant;
  const linear = [
    (a11 * a22 - a12 * a21) * inverseDeterminant,
    (a02 * a21 - a01 * a22) * inverseDeterminant,
    (a01 * a12 - a02 * a11) * inverseDeterminant,
    (a12 * a20 - a10 * a22) * inverseDeterminant,
    (a00 * a22 - a02 * a20) * inverseDeterminant,
    (a02 * a10 - a00 * a12) * inverseDeterminant,
    (a10 * a21 - a11 * a20) * inverseDeterminant,
    (a01 * a20 - a00 * a21) * inverseDeterminant,
    (a00 * a11 - a01 * a10) * inverseDeterminant,
  ];
  const translation = [
    -(linear[0] * matrix[12] + linear[1] * matrix[13] + linear[2] * matrix[14]),
    -(linear[3] * matrix[12] + linear[4] * matrix[13] + linear[5] * matrix[14]),
    -(linear[6] * matrix[12] + linear[7] * matrix[13] + linear[8] * matrix[14]),
  ];
  return {
    determinant,
    linear,
    translation,
    columnMajor: [
      linear[0],
      linear[3],
      linear[6],
      0,
      linear[1],
      linear[4],
      linear[7],
      0,
      linear[2],
      linear[5],
      linear[8],
      0,
      translation[0],
      translation[1],
      translation[2],
      1,
    ],
  };
}

export function transformPointColumnMajor(matrix, point) {
  return [
    Math.fround(
      matrix[0] * point[0] + matrix[4] * point[1] + matrix[8] * point[2] + matrix[12],
    ),
    Math.fround(
      matrix[1] * point[0] + matrix[5] * point[1] + matrix[9] * point[2] + matrix[13],
    ),
    Math.fround(
      matrix[2] * point[0] + matrix[6] * point[1] + matrix[10] * point[2] + matrix[14],
    ),
  ];
}

export function transformDirectionColumnMajor(matrix, direction) {
  return [
    Math.fround(matrix[0] * direction[0] + matrix[4] * direction[1] + matrix[8] * direction[2]),
    Math.fround(matrix[1] * direction[0] + matrix[5] * direction[1] + matrix[9] * direction[2]),
    Math.fround(matrix[2] * direction[0] + matrix[6] * direction[1] + matrix[10] * direction[2]),
  ];
}

export function resolveOriginalCullMode(drawMode, selector = 0) {
  if (!Number.isInteger(drawMode) || drawMode < 0 || drawMode > 3) {
    throw new RangeError(`drawMode must be an integer in 0..3: ${drawMode}`);
  }
  if (!Number.isInteger(selector) || selector < 0 || selector > 1) {
    throw new RangeError(`selector must be 0 or 1: ${selector}`);
  }
  return TABLE_C_INITIAL_VALUES[selector + drawMode * 2];
}

export function buildCullModeTable() {
  return Object.freeze(
    [0, 1, 2, 3].map((drawMode) =>
      Object.freeze({
        drawMode,
        selector0: resolveOriginalCullMode(drawMode, 0),
        selector1: resolveOriginalCullMode(drawMode, 1),
      }),
    ),
  );
}

export function buildReflectionFixture() {
  const matrix = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, -2, 0,
    0, 0, 0, 1,
  ];
  const inverse = invertAffineColumnMajor(matrix);
  const localOrigin = [0.5, 0.25, 1];
  const localDirection = [0, 0, -0.5];
  const v0 = [0, 0, 0];
  const v1 = [1, 0, 0];
  const v2 = [0, 1, 0];
  const worldOrigin = transformPointColumnMajor(matrix, localOrigin);
  const worldDirection = [0, 0, 1];
  const transformedOrigin = transformPointColumnMajor(
    inverse.columnMajor,
    worldOrigin,
  );
  const transformedDirection = transformDirectionColumnMajor(
    inverse.columnMajor,
    worldDirection,
  );
  const localHit = diagnoseOriginalTriangle({
    origin: transformedOrigin,
    direction: transformedDirection,
    v0,
    v1,
    v2,
    maxT: 4,
  });
  const directWorld = diagnoseOriginalTriangle({
    origin: worldOrigin,
    direction: worldDirection,
    v0: transformPointColumnMajor(matrix, v0),
    v1: transformPointColumnMajor(matrix, v1),
    v2: transformPointColumnMajor(matrix, v2),
    maxT: 4,
  });
  return {
    matrix,
    determinant: inverse.determinant,
    worldOrigin,
    worldDirection,
    localOrigin: transformedOrigin,
    localDirection: transformedDirection,
    localDirectionLength: Math.hypot(...transformedDirection),
    localHit,
    directWorld,
  };
}

function createFixtureDefinitions() {
  const epsilon = ORIGINAL_TRIANGLE_EPSILON;
  const belowEpsilon = nextDownFloat32(epsilon);
  const v0 = [0, 0, 0];
  const v1 = [1, 0, 0];
  const v2 = [0, 1, 0];
  const reversedV1 = [0, 1, 0];
  const reversedV2 = [1, 0, 0];
  const forward = [0, 0, -1];
  const reverse = [0, 0, 1];
  const nanDirection = [Number.NaN, 0, -1];
  const nanVertex = [Number.NaN, 0, 0];
  return [
    {
      id: '01-front-positive-winding',
      description: '正绕序、正面射线命中',
      input: {
        origin: [0.5, 0.25, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
        doubleSidedMetadata: true,
      },
      expectHit: true,
    },
    {
      id: '02-positive-winding-backface',
      description: '正绕序、背面射线拒绝',
      input: {
        origin: [0.5, 0.25, -1],
        direction: reverse,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'det-threshold',
    },
    {
      id: '03-reversed-winding-front',
      description: '反绕序、原正面方向拒绝',
      input: {
        origin: [0.5, 0.25, 1],
        direction: forward,
        v0,
        v1: reversedV1,
        v2: reversedV2,
        maxT: 4,
        doubleSidedMetadata: true,
      },
      expectHit: false,
      expectReason: 'det-threshold',
    },
    {
      id: '04-reversed-winding-reverse',
      description: '反绕序、反向射线命中',
      input: {
        origin: [0.5, 0.25, -1],
        direction: reverse,
        v0,
        v1: reversedV1,
        v2: reversedV2,
        maxT: 4,
      },
      expectHit: true,
    },
    {
      id: '05-zero-area',
      description: '零面积三角形拒绝',
      input: {
        origin: [0.5, 0.25, 1],
        direction: forward,
        v0,
        v1: [0, 0, 0],
        v2,
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'det-threshold',
    },
    {
      id: '06-collinear',
      description: '共线退化三角形拒绝',
      input: {
        origin: [0.5, 0.25, 1],
        direction: forward,
        v0,
        v1,
        v2: [2, 0, 0],
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'det-threshold',
    },
    {
      id: '07-nan-input',
      description: 'NaN 方向与 NaN 顶点 fail-closed 拒绝',
      cases: [
        {
          label: 'direction',
          input: {
            origin: [0.5, 0.25, 1],
            direction: nanDirection,
            v0,
            v1,
            v2,
            maxT: 4,
          },
        },
        {
          label: 'vertex',
          input: {
            origin: [0.5, 0.25, 1],
            direction: forward,
            v0,
            v1: nanVertex,
            v2,
            maxT: 4,
          },
        },
      ],
      expectHit: false,
      expectReason: 'det-threshold',
    },
    {
      id: '08-det-equals-epsilon',
      description: 'det==EPS 通过行列式门，因两重心项均>=EPS 必在 sum<=det 拒绝',
      input: {
        origin: [1, epsilon, 1],
        direction: forward,
        v0,
        v1,
        v2: [0, epsilon, 0],
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'barycentric-sum',
    },
    {
      id: '09-det-next-down-epsilon',
      description: 'det=nextDown(EPS) 在行列式门拒绝',
      input: {
        origin: [0.5, 0.25, 1],
        direction: forward,
        v0,
        v1,
        v2: [0, belowEpsilon, 0],
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'det-threshold',
    },
    {
      id: '10-u-num-equals-epsilon',
      description: 'uNum==EPS 命中',
      input: {
        origin: [epsilon, 0.25, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: true,
    },
    {
      id: '11-u-num-next-down-epsilon',
      description: 'uNum=nextDown(EPS) 拒绝',
      input: {
        origin: [belowEpsilon, 0.25, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'u-num-lower',
    },
    {
      id: '12-v-num-equals-epsilon',
      description: 'vNum==EPS 命中',
      input: {
        origin: [0.25, epsilon, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: true,
    },
    {
      id: '13-v-num-next-down-epsilon',
      description: 'vNum=nextDown(EPS) 拒绝',
      input: {
        origin: [0.25, belowEpsilon, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'v-num-lower',
    },
    {
      id: '14-barycentric-sum-equals-det',
      description: 'uNum+vNum==det 命中',
      input: {
        origin: [0.5, 0.5, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: true,
    },
    {
      id: '15-barycentric-sum-greater-than-det',
      description: 'uNum+vNum>det 拒绝',
      input: {
        origin: [0.5, 0.5001, 1],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: false,
      expectReason: 'barycentric-sum',
    },
    {
      id: '16-t-num-equals-epsilon',
      description: 'tNum==EPS 命中',
      input: {
        origin: [0.25, 0.25, epsilon],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: true,
    },
    {
      id: '17-t-num-next-down-epsilon',
      description: 'tNum=nextDown(EPS) 拒绝',
      input: {
        origin: [0.25, 0.25, belowEpsilon],
        direction: forward,
        v0,
        v1,
        v2,
        maxT: 4,
      },
      expectHit: false,
      expectReason: 't-num-threshold',
    },
    {
      id: '18-strict-best',
      description: 't==best 不覆盖，t<best 才更新',
      cases: [
        {
          label: 'equal-best-rejected',
          input: {
            origin: [0.5, 0.25, 3],
            direction: forward,
            v0,
            v1,
            v2,
            maxT: 3,
          },
        },
        {
          label: 'greater-best-accepted',
          input: {
            origin: [0.5, 0.25, 3],
            direction: forward,
            v0,
            v1,
            v2,
            maxT: 4,
          },
        },
      ],
      expectHit: false,
    },
  ];
}

export function buildRaycastFixtures() {
  return createFixtureDefinitions().map((definition) => {
    if (definition.cases) {
      const cases = definition.cases.map((entry) => ({
        label: entry.label,
        input: entry.input,
        result: diagnoseOriginalTriangle(entry.input),
      }));
      return {
        id: definition.id,
        description: definition.description,
        expectedHit: definition.expectHit,
        expectedReason: definition.expectReason ?? null,
        cases,
        hit: cases.some((entry) => entry.result.hit),
        reason: cases.map((entry) => entry.result.reason),
      };
    }
    const result = diagnoseOriginalTriangle(definition.input);
    const metadataVariant = definition.input.doubleSidedMetadata === true
      ? diagnoseOriginalTriangle({ ...definition.input, doubleSided: false })
      : null;
    return {
      id: definition.id,
      description: definition.description,
      input: definition.input,
      result,
      hit: result.hit,
      reason: result.reason,
      expectedHit: definition.expectHit,
      expectedReason: definition.expectReason ?? null,
      doubleSidedMetadataIgnored: definition.input.doubleSidedMetadata === true
        ? metadataVariant.hit === result.hit
          && metadataVariant.reason === result.reason
          && metadataVariant.t === result.t
        : null,
    };
  });
}

function loadBridgeAsset(assetSpec) {
  const world = WORLDS.get('299');
  if (!world) throw new Error('Zone 299 world record is unavailable');
  const record = world.environmentScene.records.find(
    (entry) => entry.assetId === assetSpec.assetId,
  );
  if (!record) throw new Error(`missing world record: ${assetSpec.assetId}`);
  const assetPath = path.join(
    projectRoot,
    'imports',
    'gayax-environment-assets',
    'meshes',
    `${assetSpec.assetId}.json`,
  );
  const bytes = fs.readFileSync(assetPath);
  const raw = JSON.parse(bytes.toString('utf8'));
  const decoded = decodeCharacterModelPackage(raw);
  const { matrix } = buildEnvironmentModelMatrix(record, {
    elevation: record.elevationWorld,
    bounds: raw.bounds,
    recommendedScale: raw.recommendedScale,
    anchorToTerrain: false,
  });
  return {
    record,
    raw,
    decoded,
    matrix: Array.from(matrix),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
}

export function raycastBridgeAsset({
  assetId,
  target,
  desiredEye,
  extensionWorld = 5,
}) {
  const assetSpec = BRIDGE_INPUTS.find((entry) => entry.assetId === assetId);
  if (!assetSpec) throw new RangeError(`unsupported bridge asset: ${assetId}`);
  const loaded = loadBridgeAsset(assetSpec);
  const inverse = invertAffineColumnMajor(loaded.matrix);
  const worldDelta = [
    desiredEye[0] - target[0],
    desiredEye[1] - target[1],
    desiredEye[2] - target[2],
  ];
  const requestedDistance = Math.hypot(...worldDelta);
  const worldDirection = worldDelta.map((value) => value / requestedDistance);
  const localOrigin = transformPointColumnMajor(inverse.columnMajor, target);
  const localDirection = transformDirectionColumnMajor(
    inverse.columnMajor,
    worldDirection,
  );
  const extendedDistance = requestedDistance + extensionWorld;
  let best = Math.fround(extendedDistance);
  let hit = null;
  let globalTriangleIndex = 0;
  let primitiveCount = 0;
  let doubleSidedPrimitiveCount = 0;
  for (const primitive of loaded.decoded.lods[0].primitives) {
    primitiveCount += 1;
    if (primitive.doubleSided === true) doubleSidedPrimitiveCount += 1;
    const { positions, indices } = primitive.geometry;
    for (let index = 0; index < indices.length; index += 3) {
      const a = indices[index] * 3;
      const b = indices[index + 1] * 3;
      const c = indices[index + 2] * 3;
      const v0 = [positions[a], positions[a + 1], positions[a + 2]];
      const v1 = [positions[b], positions[b + 1], positions[b + 2]];
      const v2 = [positions[c], positions[c + 1], positions[c + 2]];
      const result = diagnoseOriginalTriangle({
        origin: localOrigin,
        direction: localDirection,
        v0,
        v1,
        v2,
        maxT: best,
      });
      if (result.hit) {
        best = result.t;
        hit = {
          ...result,
          globalTriangleIndex,
          primitiveIndex: primitiveCount - 1,
          localTriangleIndex: index / 3,
          v0,
          v1,
          v2,
        };
      }
      globalTriangleIndex += 1;
    }
  }
  let reverseTriangleRejection = null;
  if (hit) {
    reverseTriangleRejection = diagnoseOriginalTriangle({
      origin: localOrigin,
      direction: localDirection.map((value) => -value),
      v0: hit.v0,
      v1: hit.v1,
      v2: hit.v2,
      maxT: best,
    });
  }
  return {
    assetId,
    assetSha256: loaded.sha256,
    assetBytes: loaded.bytes,
    record: loaded.record,
    matrix: loaded.matrix,
    requestedDistance,
    extendedDistance,
    extensionWorld,
    worldDirection,
    localOrigin,
    localDirection,
    localDirectionLength: Math.hypot(...localDirection),
    primitiveCount,
    doubleSidedPrimitiveCount,
    triangleCount: globalTriangleIndex,
    hit,
    reverseTriangleRejection,
  };
}

function compactBridgeRaycast(result) {
  return {
    assetId: result.assetId,
    instanceId: result.record.instanceId,
    assetSha256: result.assetSha256,
    assetBytes: result.assetBytes,
    primitiveCount: result.primitiveCount,
    doubleSidedPrimitiveCount: result.doubleSidedPrimitiveCount,
    triangleCount: result.triangleCount,
    requestedDistance: round(result.requestedDistance, 9),
    extendedDistance: round(result.extendedDistance, 9),
    extensionWorld: result.extensionWorld,
    worldDirection: result.worldDirection.map((value) => round(value, 12)),
    localOrigin: result.localOrigin,
    localDirection: result.localDirection,
    localDirectionLength: round(result.localDirectionLength, 12),
    hit: result.hit
      ? {
          t: round(result.hit.t, 9),
          det: result.hit.det,
          u: round(result.hit.u, 9),
          v: round(result.hit.v, 9),
          uNum: result.hit.uNum,
          vNum: result.hit.vNum,
          barycentricSum: result.hit.barycentricSum,
          tNum: result.hit.tNum,
          globalTriangleIndex: result.hit.globalTriangleIndex,
          primitiveIndex: result.hit.primitiveIndex,
          localTriangleIndex: result.hit.localTriangleIndex,
        }
      : null,
    reverseTriangleRejection: result.reverseTriangleRejection
      ? {
          hit: result.reverseTriangleRejection.hit,
          reason: result.reverseTriangleRejection.reason,
          det: result.reverseTriangleRejection.det,
        }
      : null,
  };
}

export function loadE98StencilEvidence() {
  const raw = JSON.parse(fs.readFileSync(e98InventoryPath, 'utf8'));
  const entries = [];
  for (const nif of raw.nifs ?? []) {
    for (const stencil of nif.materialState?.stencil ?? []) {
      entries.push({
        entryName: nif.entryName,
        aliasZoneIds: nif.aliasZoneIds,
        ...stencil,
      });
    }
  }
  return entries;
}

export function verifyE171OriginalRaycastAndCullState() {
  const checks = [];
  const check = (id, pass, details = {}) => {
    checks.push({ id, pass: Boolean(pass), details });
    return Boolean(pass);
  };
  const binary = fs.readFileSync(binaryPath);
  const binarySha256 = sha256(binary);
  const pe = parsePe32(binary);
  check('binary.bytes', binary.length === CLIENT_INPUT_SPEC.bytes, {
    expected: CLIENT_INPUT_SPEC.bytes,
    actual: binary.length,
  });
  check('binary.sha256', binarySha256 === CLIENT_INPUT_SPEC.sha256, {
    expected: CLIENT_INPUT_SPEC.sha256,
    actual: binarySha256,
  });
  check(
    'pe.core',
    pe.peOffset === EXPECTED_PE.peOffset
      && pe.machine === EXPECTED_PE.machine
      && pe.optionalMagic === EXPECTED_PE.optionalMagic
      && pe.imageBase === EXPECTED_PE.imageBase
      && pe.sizeOfImage === EXPECTED_PE.sizeOfImage,
    {
      peOffset: hex(pe.peOffset, 3),
      machine: hex(pe.machine, 4),
      optionalMagic: hex(pe.optionalMagic, 4),
      imageBase: hex(pe.imageBase),
      sizeOfImage: hex(pe.sizeOfImage),
    },
  );
  for (const expectedSection of EXPECTED_PE.sections) {
    const actual = pe.sections.find((section) => section.name === expectedSection.name);
    check(
      `pe.section.${expectedSection.name}`,
      Boolean(actual)
        && actual.virtualSize === expectedSection.virtualSize
        && actual.virtualAddress === expectedSection.virtualAddress
        && actual.rawSize === expectedSection.rawSize
        && actual.rawPointer === expectedSection.rawPointer,
      { expected: expectedSection, actual: actual ?? null },
    );
  }

  const functionObservations = FUNCTION_ANCHORS.map((spec) => {
    const length = spec.fingerprintBytes ?? spec.spanBytes;
    const bytes = readVa(binary, pe, spec.va, length);
    const observedSha256 = sha256(bytes);
    const pass = observedSha256 === spec.sha256;
    check(`function.${spec.id}`, pass, {
      va: hex(spec.va),
      length,
      expectedSha256: spec.sha256,
      observedSha256,
      role: spec.role,
    });
    return {
      id: spec.id,
      va: hex(spec.va),
      spanBytes: spec.spanBytes,
      fingerprintBytes: length,
      scope: spec.scope,
      sha256: observedSha256,
      role: spec.role,
      pass,
    };
  });

  const constantObservations = CONSTANT_ANCHORS.map((spec) => {
    if (spec.ascii) {
      const bytes = readVa(binary, pe, spec.va, spec.ascii.length + 1);
      const observed = bytes.subarray(0, spec.ascii.length).toString('ascii');
      const pass = observed === spec.ascii && bytes[spec.ascii.length] === 0;
      check(`constant.${spec.id}`, pass, {
        va: hex(spec.va),
        expected: `${spec.ascii}\\0`,
        actual: observed,
      });
      return { ...spec, va: hex(spec.va), observed, pass };
    }
    const bytes = readVa(binary, pe, spec.va, 4);
    const observedHex = bytes.toString('hex');
    const observedValue = bytes.readFloatLE(0);
    const pass = observedHex === spec.bytesHex
      && Object.is(observedValue, spec.value);
    check(`constant.${spec.id}`, pass, {
      va: hex(spec.va),
      expectedHex: spec.bytesHex,
      observedHex,
      expectedValue: spec.value,
      observedValue,
    });
    return { ...spec, va: hex(spec.va), observedHex, observedValue, pass };
  });

  const instructionObservations = INSTRUCTION_ANCHORS.map((spec) => {
    const expectedBytes = Buffer.from(spec.bytesHex, 'hex');
    const bytes = readVa(binary, pe, spec.va, expectedBytes.length);
    const observedHex = bytes.toString('hex');
    const pass = observedHex === spec.bytesHex;
    check(`instruction.${spec.id}`, pass, {
      va: hex(spec.va),
      expectedHex: spec.bytesHex,
      observedHex,
      role: spec.role,
    });
    return {
      id: spec.id,
      va: hex(spec.va),
      bytesHex: observedHex,
      role: spec.role,
      pass,
    };
  });

  const fixtures = buildRaycastFixtures();
  for (const fixture of fixtures) {
    if (fixture.cases) {
      const casePass = fixture.cases.every((entry) => {
        if (fixture.id === '07-nan-input') {
          return entry.result.hit === false
            && entry.result.reason === fixture.expectedReason;
        }
        if (entry.label === 'equal-best-rejected') {
          return entry.result.hit === false
            && entry.result.reason === 'strict-max-t';
        }
        if (entry.label === 'greater-best-accepted') {
          return entry.result.hit === true;
        }
        return false;
      });
      check(`fixture.${fixture.id}`, casePass, {
        cases: fixture.cases.map((entry) => ({
          label: entry.label,
          hit: entry.result.hit,
          reason: entry.result.reason,
        })),
      });
      continue;
    }
    const pass = fixture.hit === fixture.expectedHit
      && (fixture.expectedReason === null
        || fixture.reason === fixture.expectedReason)
      && (fixture.doubleSidedMetadataIgnored === null
        || fixture.doubleSidedMetadataIgnored === true);
    check(`fixture.${fixture.id}`, pass, {
      hit: fixture.hit,
      reason: fixture.reason,
      expectedHit: fixture.expectedHit,
      expectedReason: fixture.expectedReason,
      det: fixture.result.det,
    });
  }
  const fixtureIds = [
    '01-front-positive-winding',
    '02-positive-winding-backface',
    '03-reversed-winding-front',
    '04-reversed-winding-reverse',
    '05-zero-area',
    '06-collinear',
    '07-nan-input',
    '08-det-equals-epsilon',
    '09-det-next-down-epsilon',
    '10-u-num-equals-epsilon',
    '11-u-num-next-down-epsilon',
    '12-v-num-equals-epsilon',
    '13-v-num-next-down-epsilon',
    '14-barycentric-sum-equals-det',
    '15-barycentric-sum-greater-than-det',
    '16-t-num-equals-epsilon',
    '17-t-num-next-down-epsilon',
    '18-strict-best',
  ];
  check(
    'fixture.exact-set-and-count',
    fixtures.length === 18
      && fixtureIds.every((id, index) => fixtures[index].id === id),
    { count: fixtures.length, ids: fixtures.map((entry) => entry.id) },
  );
  const reflection = buildReflectionFixture();
  check(
    'fixture.19-reflection-and-unnormalized-local-direction',
    reflection.determinant === -2
      && reflection.localHit.hit === true
      && Math.abs(reflection.localHit.t - 2) <= 1e-6
      && Math.abs(reflection.localDirectionLength - 0.5) <= 1e-6
      && reflection.directWorld.hit === false
      && reflection.directWorld.det < 0,
    {
      determinant: reflection.determinant,
      localHit: reflection.localHit,
      localDirection: reflection.localDirection,
      localDirectionLength: round(reflection.localDirectionLength, 9),
      directWorld: reflection.directWorld,
    },
  );
  const strictBestTriangles = [
    {
      v0: [0, 0, 0],
      v1: [1, 0, 0],
      v2: [0, 1, 0],
      metadata: { id: 'first' },
    },
    {
      v0: [0, 0, 0],
      v1: [1, 0, 0],
      v2: [0, 1, 0],
      metadata: { id: 'second' },
    },
  ];
  const strictBest = raycastOriginalTriangles({
    origin: [0.5, 0.25, 3],
    direction: [0, 0, -1],
    triangles: strictBestTriangles,
    maxT: 4,
  });
  check(
    'fixture.strict-best-first-wins',
    strictBest.hit?.triangleIndex === 0
      && strictBest.hit?.metadata?.id === 'first'
      && strictBest.hit?.t === 3,
    strictBest.hit,
  );

  const cullModeTable = buildCullModeTable();
  check(
    'tableC.initial-values',
    TABLE_C_INITIAL_VALUES.join(',') === '2,3,2,3,3,2,1,1'
      && TABLE_C_SELECTOR_INITIAL === 0,
    { values: TABLE_C_INITIAL_VALUES, selector: TABLE_C_SELECTOR_INITIAL },
  );
  check(
    'tableC.draw-mode-map',
    JSON.stringify(cullModeTable) === JSON.stringify([
      { drawMode: 0, selector0: 2, selector1: 3 },
      { drawMode: 1, selector0: 2, selector1: 3 },
      { drawMode: 2, selector0: 3, selector1: 2 },
      { drawMode: 3, selector0: 1, selector1: 1 },
    ]),
    { cullModeTable },
  );
  const propertyLayoutPass =
    NISTENCIL_PROPERTY_LAYOUT.length === 8
    && NISTENCIL_PROPERTY_LAYOUT.every(
      (entry, index) => entry.offset === 0x18 + index * 4,
    );
  check('nistencil.fields', propertyLayoutPass, {
    fields: NISTENCIL_PROPERTY_LAYOUT,
  });
  const e98StencilEntries = loadE98StencilEvidence();
  check(
    'e98.stencil-auxiliary',
    e98StencilEntries.length === 2
      && e98StencilEntries[0].entryName === '/z222.NIF'
      && e98StencilEntries[0].blockIndex === 25
      && e98StencilEntries[1].entryName === '/z320.NIF'
      && e98StencilEntries[1].blockIndex === 3743
      && e98StencilEntries.every((entry) => (
        entry.enabled === false
        && entry.drawMode === 3
        && entry.doubleSided === true
      )),
    { entries: e98StencilEntries },
  );

  const waveTwo = WORLDS.get('299');
  const bridge2Record = waveTwo.environmentScene.records.find(
    (entry) => entry.assetId === 'building-es-titanbridge02',
  );
  const bridgeOneTarget = [19_046.45, 402.4, 7_590.45];
  const bridgeOneOffset = cameraOrbitOffset(0, 0.19948, 34, 0);
  const bridgeOneEye = bridgeOneTarget.map(
    (value, axis) => value + bridgeOneOffset[axis],
  );
  const bridgeTwoTarget = [bridge2Record.x, 402.4, bridge2Record.y];
  const bridgeTwoOffset = cameraOrbitOffset(Math.PI / 3, 0.19948, 34, 0);
  const bridgeTwoEye = bridgeTwoTarget.map(
    (value, axis) => value + bridgeTwoOffset[axis],
  );
  const bridgeOneDirected = raycastBridgeAsset({
    assetId: 'building-es-titanbridge01',
    target: bridgeOneTarget,
    desiredEye: bridgeOneEye,
  });
  const bridgeTwoDirected = raycastBridgeAsset({
    assetId: 'building-es-titanbridge02',
    target: bridgeTwoTarget,
    desiredEye: bridgeTwoEye,
  });
  const w029BridgeOne = raycastBridgeAsset({
    assetId: 'building-es-titanbridge01',
    target: W029_MAIN_RAY.target,
    desiredEye: W029_MAIN_RAY.desiredEye,
  });
  const w029BridgeTwo = raycastBridgeAsset({
    assetId: 'building-es-titanbridge02',
    target: W029_MAIN_RAY.target,
    desiredEye: W029_MAIN_RAY.desiredEye,
  });
  const bridgeResults = [bridgeOneDirected, bridgeTwoDirected];
  bridgeResults.forEach((result, index) => {
    const expected = BRIDGE_INPUTS[index];
    const pass = result.assetBytes === expected.bytes
      && result.assetSha256 === expected.sha256
      && result.primitiveCount === expected.outputShapes
      && result.doubleSidedPrimitiveCount === expected.doubleSidedPrimitiveCount
      && result.triangleCount === expected.triangleCount
      && result.hit?.globalTriangleIndex === expected.expectedGlobalTriangleIndex
      && result.hit?.primitiveIndex === expected.expectedPrimitiveIndex
      && result.hit?.localTriangleIndex === expected.expectedLocalTriangleIndex
      && result.hit?.det === expected.expectedDet
      && Math.abs(result.hit?.t - expected.expectedT) <= 2e-5
      && result.reverseTriangleRejection?.hit === false
      && result.reverseTriangleRejection?.det < 0;
    check(`bridge.${expected.assetId}`, pass, {
      expected,
      observed: compactBridgeRaycast(result),
    });
  });
  check(
    'bridge.w029-main-ray-no-false-positive',
    w029BridgeOne.hit === null && w029BridgeTwo.hit === null,
    {
      bridgeOne: compactBridgeRaycast(w029BridgeOne),
      bridgeTwo: compactBridgeRaycast(w029BridgeTwo),
    },
  );

  check(
    'predicate.order-and-epsilon',
    ORIGINAL_TRIANGLE_EPSILON === Math.fround(1e-5)
      && nextDownFloat32(ORIGINAL_TRIANGLE_EPSILON) < ORIGINAL_TRIANGLE_EPSILON
      && RAYCAST_PREDICATE_ORDER.length === 8
      && RETRACTIONS.length === 2
      && CORRECTIONS.length === 1
      && IMPLEMENTATION_REQUIREMENTS.length === 5
      && RESIDUALS.length === 3,
    {
      epsilon: ORIGINAL_TRIANGLE_EPSILON,
      previous: nextDownFloat32(ORIGINAL_TRIANGLE_EPSILON),
      predicateOrder: RAYCAST_PREDICATE_ORDER,
    },
  );

  const passed = checks.filter((entry) => entry.pass).length;
  const failed = checks.length - passed;
  const fixtureCheckIds = new Set([
    ...fixtureIds.map((id) => `fixture.${id}`),
    'fixture.19-reflection-and-unnormalized-local-direction',
  ]);
  const fixtureChecks = checks.filter((entry) => fixtureCheckIds.has(entry.id));
  const fixturePassed = fixtureChecks.filter((entry) => entry.pass).length;
  return {
    schemaVersion: SCHEMA_VERSION,
    round: ROUND,
    readonlyBoundary: READONLY_BOUNDARY,
    verification: {
      status: failed === 0 ? 'PASS' : 'FAIL',
      checkCount: checks.length,
      passed,
      failed,
      fixtureCount: fixtureChecks.length,
      fixturePassed,
    },
    binary: {
      logicalPath: CLIENT_INPUT_SPEC.logicalPath,
      bytes: binary.length,
      sha256: binarySha256,
      pe: {
        peOffset: hex(pe.peOffset, 3),
        machine: hex(pe.machine, 4),
        optionalMagic: hex(pe.optionalMagic, 4),
        imageBase: hex(pe.imageBase),
        sizeOfImage: hex(pe.sizeOfImage),
        sections: pe.sections.map((section) => ({
          ...section,
          virtualAddress: hex(section.virtualAddress),
          rawPointer: hex(section.rawPointer),
        })),
      },
      functions: functionObservations,
      constants: constantObservations,
      instructions: instructionObservations,
    },
    raycastContract: {
      functionId: 'FUN_004a5b00',
      epsilon: ORIGINAL_TRIANGLE_EPSILON,
      predicateOrder: RAYCAST_PREDICATE_ORDER,
      semantics: {
        singleSided: true,
        readsDoubleSided: false,
        readsStencil: false,
        readsAlpha: false,
        normalizesLocalDirection: false,
        nanRejectedAtDetGate: true,
        strictBestComparison: 't < best',
        contextUpdate:
          'on success writes context+4=geometry and context+8=best, returns 1',
      },
      fixtures,
      reflectionFixture: {
        matrix: reflection.matrix,
        determinant: reflection.determinant,
        worldOrigin: reflection.worldOrigin,
        worldDirection: reflection.worldDirection,
        localOrigin: reflection.localOrigin,
        localDirection: reflection.localDirection,
        localDirectionLength: round(reflection.localDirectionLength, 12),
        localHit: reflection.localHit,
        directWorld: reflection.directWorld,
      },
      strictBest: {
        hit: strictBest.hit,
        firstTriangleWinsAtEqualT: strictBest.hit?.triangleIndex === 0,
      },
    },
    cullStateContract: {
      tableC: {
        initialValues: TABLE_C_INITIAL_VALUES,
        selectorInitial: TABLE_C_SELECTOR_INITIAL,
        indexFormula: 'selector + drawMode * 2',
        entries: cullModeTable,
        rawRenderStateOrdinal: RENDER_STATE_CULL_MODE,
        renderStatePath: {
          function: 'FUN_00611010',
          ordinal: '0x16',
          decimalOrdinal: 22,
          deviceVtableOffset: '0xc8',
          cacheOffset: '0x29c',
          valueSource:
            'tableC[renderer+0x194 + (renderer+0x1b4 + object+0x34*2)*4]',
        },
        initializationPath: {
          constructor: 'FUN_006101a0',
          factory: 'FUN_00610580',
          runtimeDefaults: 'FUN_00610a60',
          factoryCallSite: '0x006041c1',
          resultOffset: 'renderer+0x568',
          runtimeDefaultOrdinal: '0x16',
          runtimeDefaultValue: 2,
        },
        d3d8EnumMappingEvidenceGrade: 'B',
        d3d8EnumMapping: {
          1: 'D3DCULL_NONE',
          2: 'D3DCULL_CW',
          3: 'D3DCULL_CCW',
        },
      },
      niStencilProperty: {
        typeName: 'NiStencilProperty',
        typeNameVa: '0x007fd034',
        constructor: 'FUN_005b2380',
        load: 'FUN_005b23e0',
        save: 'FUN_005b2490',
        compare: 'FUN_005b2520',
        registrationThunk: 'FUN_004015d0',
        fieldLayout: NISTENCIL_PROPERTY_LAYOUT,
      },
      textureStageState22: {
        function: 'FUN_00612050',
        setter: 'FUN_0060f850',
        ordinal: TEXTURE_STAGE_STATE_ORDINAL,
        defaultValue: 1,
        defaultValueBytes: '0000803f',
        cacheFormula: 'renderer+0x9fc + (stage*0x20+state)*8',
        deviceVtableOffset: '0xfc',
        stagesCoveredByDefaultLoop: '0..7',
        isRenderStateCullMode: false,
      },
      rawRenderStateHex22: {
        function: 'FUN_00610620',
        ordinal: '0x22',
        decimalOrdinal: 34,
        deviceVtableOffset: '0xc8',
        meaning: 'packed three-channel color',
      },
      e98StencilAuxiliary: e98StencilEntries,
    },
    bridgeModel: {
      zoneId: 299,
      extensionWorldUnits: 5,
      extensionClientUnits: 100,
      w029MainRay: {
        target: W029_MAIN_RAY.target,
        desiredEye: W029_MAIN_RAY.desiredEye,
        bridgeOne: compactBridgeRaycast(w029BridgeOne),
        bridgeTwo: compactBridgeRaycast(w029BridgeTwo),
      },
      directed: {
        bridgeOne: compactBridgeRaycast(bridgeOneDirected),
        bridgeTwo: compactBridgeRaycast(bridgeTwoDirected),
      },
    },
    retractions: RETRACTIONS,
    corrections: CORRECTIONS,
    implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
    residuals: RESIDUALS,
    checks,
  };
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(modulePath)
) {
  const report = verifyE171OriginalRaycastAndCullState();
  process.stdout.write(stablePrettyJson(report));
  process.exitCode = report.verification.failed === 0 ? 0 : 1;
}
