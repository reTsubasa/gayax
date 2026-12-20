#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export const SCHEMA_VERSION = 1;
export const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 137,
  evidenceId: 'E160',
  issue: 145,
  routeKey: 'R137E160',
  primaryRoutes: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'B-partial',
});

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e160-fixed-function-material-state';
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e160-fixed-function-material-state.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/rf-e160-fixed-function-material-state.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-137-RR-06-RR-07-RR-02-E160-固定函数地面材质阶段与完整NIF状态静态闭环.md';
export const OUTPUT_NAMES = Object.freeze([
  'stage-state-contract.json',
  'material-field-matrix.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);

export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const EVIDENCE_STATUS = 'static-and-model-verified';
export const DOCUMENT_SCHEMAS = Object.freeze({
  stageStateContract:
    'gayax-e160-fixed-function-material-state-v1-stage-state-contract',
  materialFieldMatrix:
    'gayax-e160-fixed-function-material-state-v1-material-field-matrix',
  evidence: 'gayax-e160-fixed-function-material-state-v1-evidence',
  residuals: 'gayax-e160-fixed-function-material-state-v1-residuals',
  manifest: 'gayax-e160-fixed-function-material-state-v1-manifest',
});
export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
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
  role: 'canonical-client-x86-pe32',
  logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4_337_664,
  sha256:
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
});

export const DEPENDENCY_SPECS = Object.freeze([
  Object.freeze({
    id: 'environment',
    role: 'frozen-environment-asset-index',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256:
      'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  }),
  Object.freeze({
    id: 'environment_manifest',
    role: 'frozen-environment-import-manifest',
    logicalPath: 'gayax-web/imports/gayax-environment.manifest.json',
    bytes: 44_933,
    sha256:
      '5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87',
  }),
  Object.freeze({
    id: 'client_detail',
    role: 'frozen-client-detail-material-wrappers',
    logicalPath: 'gayax-web/imports/gayax-client-detail.json',
    bytes: 7_385_445,
    sha256:
      'b2cdc4558f4676a09e653cd6b239ec3ee9ea7dc34ecba4f433b6b20ffbaf3933',
  }),
  Object.freeze({
    id: 'e136_material_matrix',
    role: 'frozen-e136-material-pipeline-matrix',
    logicalPath:
      'gayax-web/output/reverse-e136-map-material-pipeline/material-pipeline-matrix.json',
    bytes: 66_300,
    sha256:
      '7886cb08aafc40297672bd4fd185c89b71fd30dd6f39a1d2d970f4361cb71cda',
  }),
  Object.freeze({
    id: 'e136_implementation_contract',
    role: 'frozen-e136-implementation-contract',
    logicalPath:
      'gayax-web/output/reverse-e136-map-material-pipeline/implementation-contract.json',
    bytes: 47_960,
    sha256:
      '594c5b9d7283c7d24e9fa08254e88233e28ed57f1d1645f5fad5c7d50411c442',
  }),
  Object.freeze({
    id: 'e98_fixed_pipeline',
    role: 'frozen-e98-fixed-function-pipeline-contract',
    logicalPath:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/fixed-pipeline.json',
    bytes: 15_341,
    sha256:
      '1101154488d224018da2302231acad026e691f6f9e486c23ba29bae565321a3f',
  }),
  Object.freeze({
    id: 'e98_fun_60f850_source',
    role: 'frozen-e98-ghidra-stage-state-setter',
    logicalPath:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-state-setters/gayax.bin__0060f850__FUN_0060f850.c',
    bytes: 567,
    sha256:
      'd7cd8265762c2d008f5faaa888b797d6a73df023afef3120cfdea08718db7e0b',
  }),
  Object.freeze({
    id: 'e98_fun_612050_source',
    role: 'frozen-e98-ghidra-renderer-stage-defaults',
    logicalPath:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00612050__FUN_00612050.c',
    bytes: 11_733,
    sha256:
      '27089ba7b0990c67ce9550229150134e1bc4e6292493323e1000738ed1721027',
  }),
  Object.freeze({
    id: 'e98_fun_610620_source',
    role: 'frozen-e98-ghidra-renderer-raw-state-submit',
    logicalPath:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00610620__FUN_00610620.c',
    bytes: 1_702,
    sha256:
      'b0ad04df4e3400766603f787591da4fd144df52517e0ebf9e2199dd82d0d932f',
  }),
  Object.freeze({
    id: 'e98_fun_613b00_source',
    role: 'frozen-e98-ghidra-state-model-initialization',
    logicalPath:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00613b00__FUN_00613b00.c',
    bytes: 2_134,
    sha256:
      'f566fa38a2556b4a59ef3fb024a316434e74313d0a6cd09fe3ea9184f0d79e15',
  }),
]);

export const EXPECTED_PE = Object.freeze({
  imageBase: 0x00400000,
  machine: 0x014c,
  optionalHeaderMagic: 0x010b,
  sections: Object.freeze([
    Object.freeze({
      name: '.text',
      rawPointer: 0x1000,
      rawSize: 0x26d000,
      virtualAddress: 0x1000,
      virtualSize: 0x26c962,
    }),
    Object.freeze({
      name: '.rdata',
      rawPointer: 0x26e000,
      rawSize: 0x181000,
      virtualAddress: 0x26e000,
      virtualSize: 0x180e82,
    }),
    Object.freeze({
      name: '.data',
      rawPointer: 0x3ef000,
      rawSize: 0x26000,
      virtualAddress: 0x3ef000,
      virtualSize: 0xd4914,
    }),
    Object.freeze({
      name: '.data1',
      rawPointer: 0x415000,
      rawSize: 0x1000,
      virtualAddress: 0x4c4000,
      virtualSize: 0x920,
    }),
    Object.freeze({
      name: '.rsrc',
      rawPointer: 0x416000,
      rawSize: 0xd000,
      virtualAddress: 0x4c5000,
      virtualSize: 0xcf78,
    }),
  ]),
});

export const RAW_FUNCTION_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'fn.0056e420.terrain_material_stage_slot',
    va: 0x0056e420,
    bytesHex:
      '8b4424045356578bf18d78063b7e2c0f83820000008b5c241485db8b4e248b0c',
  }),
  Object.freeze({
    id: 'fn.0057fd30.ground_stream_chain',
    va: 0x0057fd30,
    bytesHex:
      '81ecc004000053555657684c010000894c2434e8285c010033f683c4043bc674',
  }),
  Object.freeze({
    id: 'fn.0057ead0.base_map_dds',
    va: 0x0057ead0,
    bytesHex:
      'a00cd87f0081ec000200005633f684c05774408b8424140200008b8c24100200',
  }),
  Object.freeze({
    id: 'fn.0057eba0.base_detail',
    va: 0x0057eba0,
    bytesHex:
      'a19cb9830085c056578bf974088b80b4020000eb0233c033f685c074288b4424',
  }),
  Object.freeze({
    id: 'fn.0057ec70.decal_layer',
    va: 0x0057ec70,
    bytesHex:
      '538b5c2410558b6c24105657535553558bf933f6e83784000083c408508bcfe8',
  }),
  Object.freeze({
    id: 'fn.0057ed50.detail_layer',
    va: 0x0057ed50,
    bytesHex:
      '8b44240c5657508bf98b4c241451505133f6e85983000083c408508bcfe81e7a',
  }),
  Object.freeze({
    id: 'fn.0057f820.lighting_quality5',
    va: 0x0057f820,
    bytesHex:
      '81ec94020000a19cb98300535533db3bc35657895c2410895c24140f84ac0200',
  }),
  Object.freeze({
    id: 'fn.0057fbd0.layer_mask',
    va: 0x0057fbd0,
    bytesHex:
      'a00cd87f008b4c240c8b54240881ec44010000565784c08b84245c0100005051',
  }),
  Object.freeze({
    id: 'fn.0060f850.stage_state_setter',
    va: 0x0060f850,
    bytesHex:
      '53568b74240c578b7c24148bc6c1e0058b54241803c78b9cc1fc0900008d84c1',
  }),
  Object.freeze({
    id: 'fn.00610620.raw_state_submit',
    va: 0x00610620,
    bytesHex:
      '515356578b7c24148bf16a008b47308a4814f6d183e10183c902516a088bcee8',
  }),
  Object.freeze({
    id: 'fn.00612050.renderer_stage_defaults',
    va: 0x00612050,
    bytesHex:
      '83ec1c5355568bf157bf020000008b460cbb0100000089b0605c00008b4e0c8b',
  }),
  Object.freeze({
    id: 'fn.00613b00.state_model_factory',
    va: 0x00613b00,
    bytesHex:
      '53568bf133db576894000000c70634c26700895e048b3dec0f8c0047893dec0f',
  }),
]);

export const RAW_INTERIOR_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'raw.0056e420.input_plus_six',
    va: 0x0056e429,
    bytesHex: '8d7806',
  }),
  Object.freeze({
    id: 'raw.0056e420.slot_bounds',
    va: 0x0056e42c,
    bytesHex: '3b7e2c',
  }),
  Object.freeze({
    id: 'raw.0056e420.slot_array_read',
    va: 0x0056e43b,
    bytesHex: '8b4e248b0cb9',
  }),
  Object.freeze({
    id: 'raw.0056e420.slot_array_write',
    va: 0x0056e495,
    bytesHex: '8b4624891cb8',
  }),
  Object.freeze({
    id: 'raw.0060f850.stage_cache_address',
    va: 0x0060f866,
    bytesHex: '8b9cc1fc090000',
  }),
  Object.freeze({
    id: 'raw.00580370.stage_pair_cursor_init',
    va: 0x00580370,
    bytesHex: 'bb01000000',
  }),
  Object.freeze({
    id: 'raw.00580436.stage_pair_cursor_increment_1',
    va: 0x00580436,
    bytesHex: '434089442418',
  }),
  Object.freeze({
    id: 'raw.005804f3.stage_pair_cursor_increment_2',
    va: 0x005804f3,
    bytesHex: '434089442418',
  }),
]);

export const CHAIN_CALL_SPECS = Object.freeze([
  Object.freeze({
    id: 'call.0057b858.ground_chain',
    va: 0x0057b858,
    targetVa: 0x0057fd30,
  }),
  Object.freeze({
    id: 'call.0057fe50.layer_mask',
    va: 0x0057fe50,
    targetVa: 0x0057fbd0,
  }),
  Object.freeze({
    id: 'call.0057fe63.base_map',
    va: 0x0057fe63,
    targetVa: 0x0057ead0,
  }),
  Object.freeze({
    id: 'call.0057feb6.base_detail',
    va: 0x0057feb6,
    targetVa: 0x0057eba0,
  }),
  Object.freeze({
    id: 'call.00580009.decal',
    va: 0x00580009,
    targetVa: 0x0057ec70,
  }),
  Object.freeze({
    id: 'call.00580068.detail',
    va: 0x00580068,
    targetVa: 0x0057ed50,
  }),
  Object.freeze({
    id: 'call.005809fb.lighting',
    va: 0x005809fb,
    targetVa: 0x0057f820,
  }),
]);

export const TERRAIN_MATERIAL_CALL_CONTEXTS = Object.freeze([
  Object.freeze({
    id: 'terrain.input.0',
    va: 0x0058032f,
    input: 0,
    bytesHex: '090000eb0233c0506a008bcee8ece0feff',
  }),
  Object.freeze({
    id: 'terrain.input.1',
    va: 0x00580357,
    input: 1,
    bytesHex: '090000eb0233c0506a018bcee8c4e0feff',
  }),
  Object.freeze({
    id: 'terrain.input.2',
    va: 0x005803f2,
    input: 2,
    bytesHex: '00eb0233c0508d341b568bcfe829e0feff',
  }),
  Object.freeze({
    id: 'terrain.input.3',
    va: 0x0058041a,
    input: 3,
    bytesHex: '080000eb0233c05046568bcfe801e0feff',
  }),
  Object.freeze({
    id: 'terrain.input.4',
    va: 0x005804af,
    input: 4,
    bytesHex: '00eb0233c0508d341b568bcfe86cdffeff',
  }),
  Object.freeze({
    id: 'terrain.input.5',
    va: 0x005804d7,
    input: 5,
    bytesHex: '070000eb0233c05046568bcfe844dffeff',
  }),
  Object.freeze({
    id: 'terrain.input.6',
    va: 0x00580572,
    input: 6,
    bytesHex: '00eb0233c0508d341b568bcfe8a9defeff',
  }),
  Object.freeze({
    id: 'terrain.input.7',
    va: 0x0058059d,
    input: 7,
    bytesHex: '060000eb0233c05046568bcfe87edefeff',
  }),
]);

export const TERRAIN_MATERIAL_TARGET_VA = 0x0056e420;
export const TERRAIN_MATERIAL_MIN_VA = 0x0056e420;
export const TERRAIN_CHAIN_MIN_VA = 0x0057fd30;
export const RENDERER_INIT_TARGET_VA = 0x00612050;
export const RENDERER_INIT_CALL_VAS = Object.freeze([0x00604a18, 0x006113f2]);
export const STAGE_SETTER_TARGET_VA = 0x0060f850;
export const STAGE_SETTER_CALL_VAS = Object.freeze([
  0x0060f551, 0x0060f564, 0x0060f597, 0x0060f5ba, 0x0060f5ce,
  0x0060f772, 0x0060f78e, 0x0060f7aa, 0x0060f7c6, 0x0060f7e2,
  0x0060f7fe, 0x00612622, 0x00612634,
]);

export const MATERIAL_WRAPPERS = Object.freeze({
  baseMap: Object.freeze({ uvSet: 0, clampMode: 0, filterMode: 1 }),
  lighting: Object.freeze({ uvSet: 0, clampMode: 0, filterMode: 1 }),
  baseDetail: Object.freeze({ uvSet: 1, clampMode: 3, filterMode: 5 }),
  decal: Object.freeze({ uvSet: 0, clampMode: 0, filterMode: 1 }),
  detail: Object.freeze({ uvSet: 1, clampMode: 3, filterMode: 5 }),
});

export const MATERIAL_SLOTS = Object.freeze({
  baseMap: 0,
  lightingMap: 0,
  baseDetail: 2,
  firstLayerStageSlot: 6,
  slotsPerEnabledLayer: 2,
  decalOffset: 0,
  detailOffset: 1,
});

export const EXPECTED_RENDERER_DEFAULTS = Object.freeze({
  appliedStages: Object.freeze([0, 1, 2, 3, 4, 5, 6, 7]),
  textureStates: Object.freeze([
    Object.freeze({
      stages: Object.freeze([0]),
      rawStates: Object.freeze([1, 2, 3, 4, 5, 6]),
      values: Object.freeze([2, 2, 0, 2, 2, 0]),
    }),
    Object.freeze({
      stages: Object.freeze([1]),
      rawStates: Object.freeze([1, 2, 3, 4, 5, 6]),
      values: Object.freeze([2, 2, 1, 2, 2, 1]),
    }),
    Object.freeze({
      stages: Object.freeze([2, 3, 4, 5, 6, 7]),
      rawStates: Object.freeze([1, 2, 3, 4, 5, 6]),
      values: Object.freeze([1, 2, 1, 1, 2, 1]),
    }),
  ]),
  perStageScalarAndEnumDefaults: Object.freeze([
    Object.freeze({ rawState: 7, rawValueHex: '0x3f000000', value: 0.5 }),
    Object.freeze({ rawState: 8, value: 0 }),
    Object.freeze({ rawState: 9, value: 0 }),
    Object.freeze({ rawState: 10, rawValueHex: '0x3f000000', value: 0.5 }),
    Object.freeze({ rawState: 22, rawValueHex: '0x3f800000', value: 1 }),
    Object.freeze({ rawState: 23, value: 0 }),
    Object.freeze({ rawState: 11, value: 0 }),
    Object.freeze({ rawState: 13, value: 1 }),
    Object.freeze({ rawState: 16, value: 1 }),
    Object.freeze({ rawState: 17, value: 1 }),
    Object.freeze({ rawState: 18, value: 0 }),
    Object.freeze({ rawState: 24, value: 0 }),
  ]),
});

export const EXPECTED_ENVIRONMENT_COUNTS = Object.freeze({
  assets: 626,
  components: 1_399,
  shapes: 11_270,
  globalTextures: 1_269,
  assetTextureReferences: 1_867,
  materialResolvedShapes: 11_270,
  materialColoredShapes: 25,
  texturedShapes: 11_245,
  alphaTestShapes: 2_072,
  alphaBlendShapes: 321,
  alphaTestAndBlendShapes: 122,
  opacityBelowOneShapes: 90,
  wrapCounts: Object.freeze({ 3: 11_270 }),
  filterCounts: Object.freeze({ 0: 1, 1: 3_092, 2: 8_177 }),
  uvSetCounts: Object.freeze({ 0: 10_454, 1: 816 }),
  doubleSidedCounts: Object.freeze({ true: 11_270 }),
  nonzeroDiffuseShapes: 11_268,
  nonzeroAmbientShapes: 11_233,
  nonzeroSpecularShapes: 11_270,
  nonzeroEmissiveShapes: 189,
  nonzeroGlossinessShapes: 11_270,
  skinnedShapes: 0,
  uvFlipYShapes: 0,
});

export const EXPECTED_E136_RAW_BLOCK_COUNTS = Object.freeze({
  NiMaterialProperty: 3_436,
  NiAlphaProperty: 234,
  NiTexturingProperty: 2_371,
  NiSourceTexture: 2_400,
  NiShadeProperty: 1,
  NiZBufferProperty: 1_423,
  NiVertexColorProperty: 1_706,
  NiStencilProperty: 98,
});

export const MATERIAL_FIELD_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: 'diffuse',
    sourceFamily: 'NiMaterialProperty',
    extraction: 'material.diffuse',
  }),
  Object.freeze({
    id: 'ambient',
    sourceFamily: 'NiMaterialProperty',
    extraction: 'material.ambient',
  }),
  Object.freeze({
    id: 'specular',
    sourceFamily: 'NiMaterialProperty',
    extraction: 'material.specular',
  }),
  Object.freeze({
    id: 'emissive',
    sourceFamily: 'NiMaterialProperty',
    extraction: 'material.emissive',
  }),
  Object.freeze({
    id: 'glossiness',
    sourceFamily: 'NiMaterialProperty',
    extraction: 'material.glossiness',
  }),
  Object.freeze({
    id: 'opacity',
    sourceFamily: 'NiMaterialProperty',
    extraction: 'material.opacity',
  }),
  Object.freeze({
    id: 'doubleSided',
    sourceFamily: null,
    extraction: 'primitive.doubleSided',
  }),
  Object.freeze({
    id: 'clampMode',
    sourceFamily: 'NiTexturingProperty',
    extraction: 'primitive.clampMode',
  }),
  Object.freeze({
    id: 'filterMode',
    sourceFamily: 'NiTexturingProperty',
    extraction: 'primitive.filterMode',
  }),
  Object.freeze({
    id: 'uvSet',
    sourceFamily: 'NiTexturingProperty',
    extraction: 'primitive.uvSet',
  }),
  Object.freeze({
    id: 'alphaFlags',
    sourceFamily: 'NiAlphaProperty',
    extraction: 'primitive.alpha.flags',
  }),
  Object.freeze({
    id: 'alphaTest',
    sourceFamily: 'NiAlphaProperty',
    extraction: 'primitive.alpha.test',
  }),
  Object.freeze({
    id: 'alphaBlend',
    sourceFamily: 'NiAlphaProperty',
    extraction: 'primitive.alpha.blend',
  }),
  Object.freeze({
    id: 'alphaThreshold',
    sourceFamily: 'NiAlphaProperty',
    extraction: 'primitive.alpha.threshold',
  }),
  Object.freeze({
    id: 'alphaSourceBlend',
    sourceFamily: 'NiAlphaProperty',
    extraction: 'primitive.alpha.sourceBlend',
  }),
  Object.freeze({
    id: 'alphaDestinationBlend',
    sourceFamily: 'NiAlphaProperty',
    extraction: 'primitive.alpha.destinationBlend',
  }),
  Object.freeze({
    id: 'applyMode',
    sourceFamily: 'NiShadeProperty',
    extraction: 'material/primitive.applyMode|shadeMode',
  }),
  Object.freeze({
    id: 'zBuffer',
    sourceFamily: 'NiZBufferProperty',
    extraction: 'material/primitive.zBuffer|zbuffer|zEnable|depthTest',
  }),
  Object.freeze({
    id: 'vertexColors',
    sourceFamily: 'NiVertexColorProperty',
    extraction: 'material/primitive.vertexColors|vertexColor|colors',
  }),
  Object.freeze({
    id: 'stencilDrawMode',
    sourceFamily: 'NiStencilProperty',
    extraction: 'material/primitive.stencil|stencilDrawMode',
  }),
]);

export const E160_FINDINGS = Object.freeze([
  Object.freeze({
    id: 'E160-F01',
    grade: 'A',
    statement:
      'FUN_0056e420 的 8 个直接调用按输入 0..7 传入，函数入口以 lea edi,[eax+6] 将内部槽位映射到 6..13；结合 client-detail 包装层布局，4 对地面层最多占用 6/7..12/13。',
    boundary: '静态 x86 与冻结 GRS/材质字段；不代表 stage 8..13 的设备提交行为已证实。',
  }),
  Object.freeze({
    id: 'E160-F02',
    grade: 'A/B',
    statement:
      'FUN_0060f850 使用 stage*0x20+state 计算缓存索引，写 this+0x9fc+slot*8 并经设备虚表 +0xfc 提交；PE 直接 CALL 复算得 13 个调用点，地面材质到 ground-chain 范围内无直接边。',
    boundary: '直接 E8 rel32 调用边为 A；设备接口与 D3D8 语义为 B；动态间接调用未观测。',
  }),
  Object.freeze({
    id: 'E160-F03',
    grade: 'A/B',
    statement:
      'FUN_00612050 的 texture-state 循环只覆盖 stage 2..7，显式 stage 0/1；标量/枚举默认循环精确覆盖 0..7。该初始化函数不覆盖地面材质可产生的 stage 8..13。',
    boundary: 'Ghidra 反编译源码与二进制字节锁定；是否被设备忽略、裁切、重映射或多 pass 处理仍属 E160-R02。',
  }),
  Object.freeze({
    id: 'E160-F04',
    grade: 'A/B',
    statement:
      '独立重算 626 资产、1,399 组件、11,270 图元与 E136 材质计数完全一致；specular/emissive/glossiness 已导出到全部 11,270 个 material 对象，但 applyMode/zBuffer/vertexColors/stencil 字段导出覆盖均为 0，而 E136 原始 NIF census 分别存在 1/1,423/1,706/98 个属性块。',
    boundary: '导出字段存在性与计数为 A；原始块归属与运行时消费为 B；逐像素等价为 C。',
  }),
  Object.freeze({
    id: 'E160-F05',
    grade: 'A/B/C',
    statement:
      '阶段槽位、包装层、raw state setter、默认态与导出字段缺口已静态收口；精确 ColorOp/AlphaOp/混合图仍无字节级枚举/组合锚点，client-detail 的 candidateComposite 明确保持 B-inferred-runtime-candidate。',
    boundary: '不得把候选混合公式、Web 着色器或静态约束写成原版逐像素 1:1 已实现。',
  }),
  Object.freeze({
    id: 'E160-F06',
    grade: 'A',
    statement:
      '本轮产物执行严格输入哈希、exact five-file set、确定性双写与逐字节回读；任何 stage 越界、输入/字段漂移或运行态声明均 fail-closed，并保留 E160-R01..R03。',
    boundary: '仅静态与确定性模型验证；不连接 VM、数据库、客户端或网络。',
  }),
]);

export const E160_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E160-R01',
    status: 'open',
    routes: Object.freeze(['RR-06', 'RR-07']),
    covers: Object.freeze(['E136-R02']),
    level: 'A/B-static / C-runtime',
    area: 'fixed-function-color-alpha-composition',
    staticFact:
      'wrapper、slot 0/2/6..13、raw stage-state setter 与默认态已锁定；但尚无以原始字节完整映射 D3D8 ColorOp/ColorArg/AlphaOp/AlphaArg 及每个地面层 stage tuple 的枚举锚点，也无运行态 renderer fixture。',
    remaining:
      'base map/detail、lighting、decal/detail 四组层的精确 ColorOp/AlphaOp、贴图坐标源与常量混合图未闭合；client-detail candidateComposite 仅为 B 级候选。',
    closureRequirement:
      '从原版 D3D8 状态提交路径或受控 native/D3D8 捕获中复原每个 stage 的精确 state tuple 与枚举映射，并与 Web/native 逐像素夹具比对。',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E160-R02',
    status: 'open',
    routes: Object.freeze(['RR-07', 'RR-02']),
    covers: Object.freeze(['E136-R02', 'E136-R03']),
    level: 'A-static / B/C-runtime',
    area: 'stage-8-to-13-submission-and-default-coverage',
    staticFact:
      'FUN_0056e420 可产生内部槽位 6..13；FUN_00612050 默认初始化仅覆盖 stage 0..7；直接 CALL 扫描未发现 0x0056e420..0x0057fd30 地面段到 FUN_0060f850 的直接边。',
    remaining:
      'stage 8..13 在设备侧是被丢弃、裁切、重映射、多 pass 消费，还是由其他间接路径提交，尚无动态证据；多 pass/透明排序/最终裁切不可假定。',
    closureRequirement:
      '录制地面材质在全部启用层下的设备 stage 调用、stage 状态读写与最终 pass 顺序，覆盖 0/1/2/3/4 层、quality 5 lg 开关及缺失贴图回退。',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E160-R03',
    status: 'open',
    routes: Object.freeze(['RR-06', 'RR-02']),
    covers: Object.freeze(['E136-R01', 'E136-R03']),
    level: 'A/B-static / C-runtime',
    area: 'complete-nif-state-export-and-gpu-pixel-parity',
    staticFact:
      '11,270 个导出材质均含 diffuse/ambient/specular/emissive/glossiness/opacity；但 applyMode/zBuffer/vertexColors/stencil 导出字段覆盖为 0，而原始 NIF 报告存在 NiShadeProperty=1、NiZBufferProperty=1423、NiVertexColorProperty=1706、NiStencilProperty=98，E136 另计 stencilDrawMode=3 的图元 2,028 个。',
    remaining:
      '原始 NIF 属性到固定函数状态/导出的映射、alpha test/blend 与透明排序、S3TC/UV/wrap/filter 采样、光照/自发光/高光与浏览器 GPU 逐像素结果均未运行验证。',
    closureRequirement:
      '补齐 raw NIF 属性导出与状态绑定，执行受控浏览器/WebGL GPU fixture，并与原版 D3D8/native 捕获比较 alpha、透明排序、UV、S3TC、光照与像素差异。',
    runtimeClaim: false,
  }),
]);

export const E160_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E160-I01',
    area: 'terrain-stage-model',
    requirement:
      '地面材质阶段模型必须保留输入 0..7 → 内部槽位 6..13 的映射，并显式拒绝负数、非整数和 >7 输入；不得在未取得 E160-R02 证据前把 stage 8..13 静默折叠或丢弃。',
    residualIds: Object.freeze(['E160-R02']),
  }),
  Object.freeze({
    id: 'E160-I02',
    area: 'renderer-default-coverage',
    requirement:
      '固定函数状态缓存必须保持 stage*0x20+state 的键空间与 256 B stage stride；初始化合同只可声明 0..7 已被原版 FUN_00612050 覆盖，8..13 需由运行态证据决定处理策略。',
    residualIds: Object.freeze(['E160-R02']),
  }),
  Object.freeze({
    id: 'E160-I03',
    area: 'color-alpha-composition',
    requirement:
      'Web/原生渲染器不得把 candidateComposite、现有 shader 公式或猜测的 D3D8 枚举名标为原版精确行为；在 E160-R01 关闭前仅可按已验证的 slot/wrapper/纹理配对实现，并以捕获夹具对照。',
    residualIds: Object.freeze(['E160-R01']),
  }),
  Object.freeze({
    id: 'E160-I04',
    area: 'nif-property-export',
    requirement:
      '环境导入/渲染必须保留 diffuse/ambient/specular/emissive/glossiness/opacity 与 alpha 字段，并补齐 applyMode、zBuffer、vertexColors、stencil 的 raw-NIF 审计与显式导出；不得声称 2,028 个 stencil drawMode 已进入现有 mesh JSON。',
    residualIds: Object.freeze(['E160-R03']),
  }),
  Object.freeze({
    id: 'E160-I05',
    area: 'parity-evidence',
    requirement:
      '产品验收必须包含 alpha test/blend、透明排序、S3TC 与 UV/wrap/filter、光照/高光和逐像素差异；静态计数一致不能替代浏览器/GPU 或原版 D3D8 运行态证据。',
    residualIds: Object.freeze(['E160-R03']),
  }),
  Object.freeze({
    id: 'E160-I06',
    area: 'fail-closed-output',
    requirement:
      '五文件产物必须保持静态边界、严格 exact set、确定性双写和逐字节回读；输入、锚点、字段或阶段模型任一漂移即失败，不得自动降级、升级或写入共享台账。',
    residualIds: Object.freeze(['E160-R01', 'E160-R02', 'E160-R03']),
  }),
]);

export const FAILURE_FALLBACK_RULES = Object.freeze([
  Object.freeze({
    id: 'E160-FR01',
    trigger: '客户端、PE 节、二进制锚点、冻结依赖或 626 个 mesh 身份不匹配',
    action: '立即失败，不写产物，不发出任何静态闭合或运行态等价声明。',
  }),
  Object.freeze({
    id: 'E160-FR02',
    trigger: '阶段映射、默认覆盖、材质计数或 E136 对齐出现漂移',
    action: '立即失败，保留 E160-R01..R03，禁止按旧候选公式推进产品实现。',
  }),
  Object.freeze({
    id: 'E160-FR03',
    trigger: '输出目录缺失/额外/非普通/链接条目，或双写与回读字节不一致',
    action: 'verify 失败；write 在写入前拒绝不安全目录，不删除任何用户文件。',
  }),
  Object.freeze({
    id: 'E160-FR04',
    trigger: '运行态 D3D8/WebGL 证据不可用',
    action: '保持 RR-06/RR-07/RR-02 的 B-partial 状态与 E160-R01..R03，不以静态计数替代逐像素/Gpu 验收。',
  }),
]);

export const REPORT_MARKERS = Object.freeze([
  'E160',
  '#145',
  'FUN_0056e420',
  '0..7 → 6..13',
  'FUN_00612050',
  'stage 8..13',
  'E160-R01',
  'E160-R02',
  'E160-R03',
  'staticOnly=true',
  'runtimeClaim=false',
  '626',
  '1,399',
  '11,270',
  '不得把候选公式',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
export const projectRoot = path.resolve(scriptDirectory, '..');
export const repoRoot = path.resolve(projectRoot, '..');
export const defaultOutputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e160-fixed-function-material-state',
);
export const defaultReportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));
export const defaultTestPath = path.join(repoRoot, ...TEST_RELATIVE_PATH.split('/'));

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function lineCount(text) {
  return text.split('\n').length - 1;
}

function sortRecursively(value) {
  if (Array.isArray(value)) return value.map(sortRecursively);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .map((key) => [key, sortRecursively(value[key])]),
  );
}

export function stableJson(value) {
  return `${JSON.stringify(sortRecursively(value), null, 2)}\n`;
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--help', '--verify', '--write']);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) throw new Error(`duplicate argument: ${argument}`);
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--help')) {
    return { mode: 'help', noArg: false, verify: false, write: false, help: true };
  }
  if (seen.has('--write')) {
    return { mode: 'write', noArg: false, verify: false, write: true, help: false };
  }
  return {
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
    help: false,
  };
}

export function outputDirectoryForRun() {
  return process.env.GAYAX_E160_OUTPUT_DIR
    ? path.resolve(process.env.GAYAX_E160_OUTPUT_DIR)
    : defaultOutputDirectory;
}

function dependencyPath(spec, repositoryRoot) {
  return path.join(repositoryRoot, ...spec.logicalPath.split('/'));
}

function readRegularFile(absolutePath, spec, id) {
  let stat;
  try {
    stat = fs.lstatSync(absolutePath);
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error(`${id} file is missing: ${absolutePath}`);
    throw error;
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`${id} is not a regular file: ${absolutePath}`);
  }
  const buffer = fs.readFileSync(absolutePath);
  if (spec.bytes !== undefined && buffer.length !== spec.bytes) {
    throw new Error(
      `${id} byte mismatch: observed=${buffer.length} expected=${spec.bytes}`,
    );
  }
  const digest = sha256(buffer);
  if (spec.sha256 !== undefined && digest !== spec.sha256) {
    throw new Error(
      `${id} sha256 mismatch: observed=${digest} expected=${spec.sha256}`,
    );
  }
  return {
    path: absolutePath,
    buffer,
    bytes: buffer.length,
    lines: lineCount(buffer.toString('utf8')),
    sha256: digest,
  };
}

export function parsePeLayout(buffer) {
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
  const optionalSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionTableOffset = optionalOffset + optionalSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    const nameRaw = buffer.subarray(offset, offset + 8);
    const zeroIndex = nameRaw.indexOf(0);
    const name = nameRaw
      .subarray(0, zeroIndex === -1 ? nameRaw.length : zeroIndex)
      .toString('ascii');
    sections.push({
      name,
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
    sectionCount,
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
  throw new Error(`VA is not file-backed: 0x${va.toString(16)}`);
}

export function scanDirectRel32Calls(buffer, pe, targetVa) {
  const text = pe.sections.find((section) => section.name === '.text');
  if (!text) throw new Error('PE .text section is missing');
  const found = [];
  const end = text.rawPointer + text.rawSize;
  for (let offset = text.rawPointer; offset <= end - 5; offset += 1) {
    if (buffer[offset] !== 0xe8) continue;
    const va =
      pe.imageBase + text.virtualAddress + (offset - text.rawPointer);
    const displacement = buffer.readInt32LE(offset + 1);
    if (va + 5 + displacement === targetVa) found.push(va);
  }
  return found;
}

export function terrainMaterialStageSlot(input) {
  if (!Number.isInteger(input) || input < 0 || input > 7) {
    throw new RangeError(`terrain stage input must be an integer in 0..7: ${input}`);
  }
  return input + 6;
}

export function terrainStageLayout({
  lgActive = false,
  baseDetailPresent = true,
  enabledLayerCount = 4,
} = {}) {
  if (
    !Number.isInteger(enabledLayerCount)
    || enabledLayerCount < 0
    || enabledLayerCount > 4
  ) {
    throw new RangeError(
      `enabledLayerCount must be an integer in 0..4: ${enabledLayerCount}`,
    );
  }
  const entries = [
    {
      slot: 0,
      role: lgActive ? 'lighting' : 'baseMap',
      wrapper: lgActive ? 'lighting' : 'baseMap',
    },
  ];
  if (!lgActive && baseDetailPresent) {
    entries.push({ slot: 2, role: 'baseDetail', wrapper: 'baseDetail' });
  }
  for (let layer = 0; layer < enabledLayerCount; layer += 1) {
    const firstSlot = MATERIAL_SLOTS.firstLayerStageSlot + layer * 2;
    entries.push({
      slot: firstSlot + MATERIAL_SLOTS.decalOffset,
      role: `layer${layer + 1}.decal`,
      wrapper: 'decal',
    });
    entries.push({
      slot: firstSlot + MATERIAL_SLOTS.detailOffset,
      role: `layer${layer + 1}.detail`,
      wrapper: 'detail',
    });
  }
  return entries;
}

export function parseTextureStageDefaults(source) {
  const capture = (pattern) =>
    [...source.matchAll(pattern)].map((match) => ({
      state: Number(match[1]),
      value: Number(match[2]),
    }));
  const extract = (pairs) => {
    const states = pairs.map((entry) => entry.state);
    const expectedStates = [1, 2, 3, 4, 5, 6];
    if (!isDeepStrictEqual(states, expectedStates)) return null;
    return pairs.map((entry) => entry.value);
  };
  return [
    {
      stages: [0],
      rawStates: [1, 2, 3, 4, 5, 6],
      values: extract(capture(/iVar6 \+ 8\),0,([1-6]),(0|2)\);/g)),
    },
    {
      stages: [1],
      rawStates: [1, 2, 3, 4, 5, 6],
      values: extract(capture(/iVar6 \+ 8\),1,([1-6]),(1|2)\);/g)),
    },
    {
      stages: [2, 3, 4, 5, 6, 7],
      rawStates: [1, 2, 3, 4, 5, 6],
      values: extract(
        capture(/(?:piVar1|iVar6 \+ 8\)),iVar7,([1-6]),(1|2)\);/g),
      ),
    },
  ];
}

export function deriveStageDefaultCoverage(source) {
  const textureStartToken = source.indexOf('uVar5 = 0x200;');
  const textureStartMatch = source.match(/uVar5 = 0x([0-9a-f]+);/i);
  const textureEndMatch = source.match(/while \(uVar5 < 0x([0-9a-f]+)\);/i);
  const textureStepMatch = source.match(/uVar5 = uVar5 \+ 0x([0-9a-f]+);/i);
  if (
    textureStartToken === -1
    || !textureStartMatch
    || !textureEndMatch
    || !textureStepMatch
  ) {
    throw new Error('texture stage default loop markers are missing');
  }
  const beforeTextureLoop = source.slice(0, textureStartToken);
  const textureStartMatches = [
    ...beforeTextureLoop.matchAll(/iVar7 = (\d+);/g),
  ];
  const textureStageStart = Number(textureStartMatches.at(-1)?.[1]);
  const textureByteStart = Number.parseInt(textureStartMatch[1], 16);
  const textureEndExclusive = Number.parseInt(textureEndMatch[1], 16);
  const textureStep = Number.parseInt(textureStepMatch[1], 16);
  const textureStageCount =
    (textureEndExclusive - textureByteStart) / textureStep;
  const textureStages = Array.from(
    { length: textureStageCount },
    (_, index) => textureStageStart + index,
  );

  const scalarStartMatch = source.match(/uStack_1c = 0x([0-9a-f]+);/i);
  const scalarEndMatch = source.match(/while \(uStack_1c < 0x([0-9a-f]+)\);/i);
  const scalarStepMatch = source.match(/uStack_1c = uStack_1c \+ (\d+);/);
  const scalarInitialMatch = source.match(
    /iVar7 = 0;\s*iVar6 = 0;\s*uStack_1c = 0x11fc;/,
  );
  if (
    !scalarStartMatch
    || !scalarEndMatch
    || !scalarStepMatch
    || !scalarInitialMatch
  ) {
    throw new Error('scalar stage default loop markers are missing');
  }
  const scalarStart = Number.parseInt(scalarStartMatch[1], 16);
  const scalarEnd = Number.parseInt(scalarEndMatch[1], 16);
  const scalarStep = Number(scalarStepMatch[1]);
  const scalarStageCount = (scalarEnd - scalarStart) / scalarStep;
  const scalarStages = Array.from({ length: scalarStageCount }, (_, index) => index);
  const defaultedStages = [...new Set([...textureStages, ...scalarStages])].sort(
    (left, right) => left - right,
  );
  return {
    textureStageStart,
    textureByteRange: [textureByteStart, textureEndExclusive],
    textureEndExclusive: textureStageStart + textureStageCount,
    textureStages,
    scalarStart,
    scalarEnd,
    scalarStages,
    defaultedStages,
  };
}

function objectHasAny(object, keys) {
  return Boolean(object) && keys.some((key) => Object.hasOwn(object, key));
}

export function classifyMaterialFields(primitive) {
  const material = primitive?.material ?? null;
  return {
    diffuse: objectHasAny(material, ['diffuse']),
    ambient: objectHasAny(material, ['ambient']),
    specular: objectHasAny(material, ['specular']),
    emissive: objectHasAny(material, ['emissive']),
    glossiness: objectHasAny(material, ['glossiness']),
    opacity: objectHasAny(material, ['opacity']),
    doubleSided: objectHasAny(primitive, ['doubleSided']),
    clampMode: objectHasAny(primitive, ['clampMode']),
    filterMode: objectHasAny(primitive, ['filterMode']),
    uvSet: objectHasAny(primitive, ['uvSet']),
    alphaFlags: objectHasAny(primitive?.alpha, ['flags']),
    alphaTest: objectHasAny(primitive?.alpha, ['test']),
    alphaBlend: objectHasAny(primitive?.alpha, ['blend']),
    alphaThreshold: objectHasAny(primitive?.alpha, ['threshold']),
    alphaSourceBlend: objectHasAny(primitive?.alpha, ['sourceBlend']),
    alphaDestinationBlend: objectHasAny(primitive?.alpha, ['destinationBlend']),
    applyMode:
      objectHasAny(material, ['applyMode', 'shadeMode', 'shadingMode'])
      || objectHasAny(primitive, ['applyMode', 'shadeMode', 'shadingMode']),
    zBuffer:
      objectHasAny(material, ['zBuffer', 'zbuffer', 'zEnable', 'depthTest', 'depthWrite'])
      || objectHasAny(primitive, ['zBuffer', 'zbuffer', 'zEnable', 'depthTest', 'depthWrite']),
    vertexColors:
      objectHasAny(material, ['vertexColors', 'vertexColor', 'colors', 'hasVertexColors'])
      || objectHasAny(primitive, ['vertexColors', 'vertexColor', 'colors', 'hasVertexColors']),
    stencilDrawMode:
      objectHasAny(material, ['stencil', 'stencilDrawMode', 'stencilEnabled'])
      || objectHasAny(primitive, ['stencil', 'stencilDrawMode', 'stencilEnabled']),
  };
}

function bump(map, key) {
  const normalized = String(key);
  map[normalized] = (map[normalized] ?? 0) + 1;
}

function isFiniteTriple(value) {
  return (
    Array.isArray(value)
    && value.length === 3
    && value.every((entry) => typeof entry === 'number' && Number.isFinite(entry))
  );
}

export function scanEnvironmentAssets({ environmentPath, repositoryRoot = repoRoot } = {}) {
  if (!environmentPath) {
    const spec = DEPENDENCY_SPECS.find((entry) => entry.id === 'environment');
    environmentPath = dependencyPath(spec, repositoryRoot);
  }
  const environmentBuffer = fs.readFileSync(environmentPath);
  const environment = JSON.parse(environmentBuffer.toString('utf8'));
  const webRoot = path.join(repositoryRoot, 'gayax-web');
  const ids = new Set();
  const meshShaMismatches = [];
  const meshByteMismatches = [];
  const shapeSummaryMismatches = [];
  const textureListMismatches = [];
  const fieldCounts = Object.fromEntries(
    MATERIAL_FIELD_DEFINITIONS.map((definition) => [definition.id, 0]),
  );
  const kindCounts = {};
  const aggregate = {
    assets: 0,
    components: 0,
    lods: 0,
    shapes: 0,
    assetTextureReferences: 0,
    materialResolvedShapes: 0,
    texturedShapes: 0,
    materialColoredShapes: 0,
    alphaTestShapes: 0,
    alphaBlendShapes: 0,
    alphaTestAndBlendShapes: 0,
    opacityBelowOneShapes: 0,
    wrapCounts: {},
    filterCounts: {},
    uvSetCounts: {},
    doubleSidedCounts: {},
    nonzeroDiffuseShapes: 0,
    nonzeroAmbientShapes: 0,
    nonzeroSpecularShapes: 0,
    nonzeroEmissiveShapes: 0,
    nonzeroGlossinessShapes: 0,
    skinnedShapes: 0,
    uvFlipYShapes: 0,
    invalidMaterialValueShapes: 0,
  };

  for (const asset of environment.assets ?? []) {
    aggregate.assets += 1;
    if (ids.has(asset.id)) {
      throw new Error(`duplicate environment asset id: ${asset.id}`);
    }
    ids.add(asset.id);
    aggregate.components += asset.source?.components?.length ?? 0;
    aggregate.assetTextureReferences += asset.textures?.length ?? 0;
    if (!kindCounts[asset.kind]) {
      kindCounts[asset.kind] = { assets: 0, components: 0, shapes: 0 };
    }
    kindCounts[asset.kind].assets += 1;
    kindCounts[asset.kind].components += asset.source?.components?.length ?? 0;

    if (
      typeof asset.meshPath !== 'string'
      || asset.meshPath.startsWith('/')
      || asset.meshPath.includes('..')
    ) {
      throw new Error(`unsafe environment mesh path: ${asset.meshPath}`);
    }
    const meshAbsolutePath = path.resolve(webRoot, ...asset.meshPath.split('/'));
    if (!meshAbsolutePath.toLowerCase().startsWith(`${webRoot.toLowerCase()}${path.sep}`)) {
      throw new Error(`environment mesh path escaped web root: ${asset.meshPath}`);
    }
    const stat = fs.lstatSync(meshAbsolutePath);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`environment mesh is not a regular file: ${asset.meshPath}`);
    }
    const meshBuffer = fs.readFileSync(meshAbsolutePath);
    if (meshBuffer.length !== asset.meshBytes) meshByteMismatches.push(asset.id);
    if (sha256(meshBuffer) !== asset.meshSha256) meshShaMismatches.push(asset.id);
    const mesh = JSON.parse(meshBuffer.toString('utf8'));
    if (mesh.id !== asset.id || mesh.assetId !== asset.id) {
      throw new Error(`mesh identity mismatch: ${asset.id}`);
    }
    const primitives = (mesh.lods ?? []).flatMap((lod) => lod.primitives ?? []);
    aggregate.lods += mesh.lods?.length ?? 0;
    aggregate.shapes += primitives.length;
    kindCounts[asset.kind].shapes += primitives.length;
    if (asset.summary?.outputShapes !== primitives.length) {
      shapeSummaryMismatches.push(asset.id);
    }
    if ((asset.textures?.length ?? 0) !== (mesh.textures?.length ?? 0)) {
      textureListMismatches.push(asset.id);
    }

    for (const primitive of primitives) {
      const material = primitive.material;
      if (material) aggregate.materialResolvedShapes += 1;
      if (primitive.texture != null) aggregate.texturedShapes += 1;
      else aggregate.materialColoredShapes += 1;
      if (primitive.sourceSkinned) aggregate.skinnedShapes += 1;
      if (primitive.uvFlipY) aggregate.uvFlipYShapes += 1;
      const alphaTest = primitive.alpha?.test === true;
      const alphaBlend = primitive.alpha?.blend === true;
      if (alphaTest) aggregate.alphaTestShapes += 1;
      if (alphaBlend) aggregate.alphaBlendShapes += 1;
      if (alphaTest && alphaBlend) aggregate.alphaTestAndBlendShapes += 1;
      if (material?.opacity < 1) aggregate.opacityBelowOneShapes += 1;
      bump(aggregate.wrapCounts, primitive.clampMode);
      bump(aggregate.filterCounts, primitive.filterMode);
      bump(aggregate.uvSetCounts, primitive.uvSet);
      bump(aggregate.doubleSidedCounts, primitive.doubleSided);
      if (material?.diffuse?.some((entry) => entry !== 0)) {
        aggregate.nonzeroDiffuseShapes += 1;
      }
      if (material?.ambient?.some((entry) => entry !== 0)) {
        aggregate.nonzeroAmbientShapes += 1;
      }
      if (material?.specular?.some((entry) => entry !== 0)) {
        aggregate.nonzeroSpecularShapes += 1;
      }
      if (material?.emissive?.some((entry) => entry !== 0)) {
        aggregate.nonzeroEmissiveShapes += 1;
      }
      if (material?.glossiness !== 0) aggregate.nonzeroGlossinessShapes += 1;
      if (
        !isFiniteTriple(material?.diffuse)
        || !isFiniteTriple(material?.ambient)
        || !isFiniteTriple(material?.specular)
        || !isFiniteTriple(material?.emissive)
        || !Number.isFinite(material?.glossiness)
        || !Number.isFinite(material?.opacity)
      ) {
        aggregate.invalidMaterialValueShapes += 1;
      }
      const fields = classifyMaterialFields(primitive);
      for (const definition of MATERIAL_FIELD_DEFINITIONS) {
        if (fields[definition.id]) fieldCounts[definition.id] += 1;
      }
    }
  }

  return {
    environment,
    counts: aggregate,
    kindCounts,
    fieldCounts,
    textureCount: environment.textures?.length ?? 0,
    uniqueAssetIds: ids.size,
    meshShaMismatches,
    meshByteMismatches,
    shapeSummaryMismatches,
    textureListMismatches,
  };
}

function inspectReport(reportPath) {
  const exists = fs.existsSync(reportPath);
  if (!exists) return { exists: false, path: reportPath };
  const stat = fs.lstatSync(reportPath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return { exists: true, regular: false, path: reportPath };
  }
  const buffer = fs.readFileSync(reportPath);
  const text = buffer.toString('utf8');
  return {
    exists: true,
    regular: true,
    buffer,
    text,
    identity: {
      logicalPath: REPORT_RELATIVE_PATH,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    },
  };
}

function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: `output directory is a symlink-or-junction: ${outputDirectory}`,
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: `output path is not a directory: ${outputDirectory}`,
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const dirents = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const entries = dirents.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries,
    unexpectedEntries: dirents
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        symbolicLink: entry.isSymbolicLink(),
        directory: entry.isDirectory(),
        regularFile: entry.isFile(),
      })),
    expectedNonRegularEntries: dirents
      .filter(
        (entry) =>
          OUTPUT_NAMES.includes(entry.name)
          && (entry.isSymbolicLink() || !entry.isFile()),
      )
      .map((entry) => ({
        name: entry.name,
        symbolicLink: entry.isSymbolicLink(),
        directory: entry.isDirectory(),
        regularFile: entry.isFile(),
      })),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entries.includes(name),
    ),
  };
}

function readRelativeIdentity(absolutePath, logicalPath, id) {
  const stat = fs.lstatSync(absolutePath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`${id} is not a regular file: ${absolutePath}`);
  }
  const buffer = fs.readFileSync(absolutePath);
  const text = buffer.toString('utf8');
  return {
    logicalPath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function assertionSummary(assertions) {
  const areas = {};
  let passed = 0;
  let failed = 0;
  for (const assertion of assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
    if (assertion.pass) passed += 1;
    else failed += 1;
  }
  return {
    assertionsCount: assertions.length,
    staticAssertions: assertions.filter((entry) => entry.kind === 'static').length,
    modelAssertions: assertions.filter((entry) => entry.kind === 'model').length,
    passedAssertions: passed,
    failedAssertions: failed,
    uniqueAssertionIds: new Set(assertions.map((entry) => entry.id)).size,
    areas: Object.fromEntries(
      Object.entries(areas).sort(([left], [right]) => left.localeCompare(right)),
    ),
  };
}

function createRecorder() {
  const assertions = [];
  const ids = new Set();
  return {
    assertions,
    check(id, area, condition, detail = null, kind = 'static') {
      if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
      ids.add(id);
      assertions.push({
        id,
        area,
        kind,
        pass: Boolean(condition),
        detail,
      });
    },
    finish(label) {
      const failed = assertions.filter((entry) => !entry.pass);
      if (failed.length > 0) {
        throw new Error(
          `${label} assertion failure (${failed.length}/${assertions.length}): ${failed
            .map((entry) => entry.id)
            .join(', ')}`,
        );
      }
    },
  };
}

function normalizeRawFunctionDefaults(fixedPipeline) {
  const defaults = fixedPipeline.stageDefaults;
  return {
    appliedStages: Array.from(
      { length: 8 },
      (_, index) => index,
    ),
    textureStates: defaults.textureStatesPerStage.map((entry) => ({
      stages: entry.stages,
      rawStates: entry.rawStates,
      values: entry.values,
    })),
    perStageScalarAndEnumDefaults: defaults.perStageScalarAndEnumDefaults,
  };
}

function publicResult(mode, readback, evidence, outputDirectory, extra = {}) {
  return {
    mode,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeStatus: ROUND.status,
    status:
      mode === 'write'
        ? 'written-double-write-readback-verified'
        : 'verified',
    evidenceStatus: evidence.status,
    staticOnly: true,
    runtimeClaim: false,
    exactFileCount: OUTPUT_NAMES.length,
    exactFiles: [...OUTPUT_NAMES],
    outputDirectory,
    filePins: readback.filePins,
    manifest: readback.manifest,
    verification: {
      assertions: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.verification.areas,
    },
    report: evidence.report,
    residuals: evidence.residuals.map((entry) => ({
      id: entry.id,
      status: entry.status,
      routes: entry.routes,
    })),
    routeStatusProposal: evidence.routeStatusProposal,
    ...extra,
  };
}

export function verifyE160Evidence({
  clientPath = path.join(repoRoot, ...CLIENT_INPUT_SPEC.logicalPath.split('/')),
  repositoryRoot = repoRoot,
  reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
  testPath = defaultTestPath,
  dependencyOverrides = {},
} = {}) {
  const recorder = createRecorder();
  const records = [];
  const client = readRegularFile(clientPath, CLIENT_INPUT_SPEC, 'client_binary');
  records.push({
    id: CLIENT_INPUT_SPEC.id,
    role: CLIENT_INPUT_SPEC.role,
    logicalPath: CLIENT_INPUT_SPEC.logicalPath,
    bytes: client.bytes,
    sha256: client.sha256,
  });

  const dependencies = {};
  for (const spec of DEPENDENCY_SPECS) {
    const override = dependencyOverrides[spec.id];
    const absolutePath = override
      ? path.resolve(override)
      : dependencyPath(spec, repositoryRoot);
    dependencies[spec.id] = readRegularFile(absolutePath, spec, spec.id);
    records.push({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: dependencies[spec.id].bytes,
      sha256: dependencies[spec.id].sha256,
    });
  }

  const report = inspectReport(reportPath);
  const testIdentity = readRelativeIdentity(testPath, TEST_RELATIVE_PATH, 'test');
  const scriptIdentity = readRelativeIdentity(
    scriptPath,
    SCRIPT_RELATIVE_PATH,
    'script',
  );

  recorder.check(
    'input.client.identity',
    'identity.input',
    client.bytes === CLIENT_INPUT_SPEC.bytes
      && client.sha256 === CLIENT_INPUT_SPEC.sha256,
    { bytes: client.bytes, sha256: client.sha256 },
    'model',
  );
  recorder.check(
    'dependency.count',
    'identity.dependency',
    DEPENDENCY_SPECS.length === 10,
    { count: DEPENDENCY_SPECS.length },
  );
  recorder.check(
    'identity.issue.boundary',
    'identity.round',
    ROUND.issue === 145,
    { issue: ROUND.issue },
  );
  recorder.check(
    'identity.round',
    'identity.round',
    ROUND.index === 137
      && ROUND.evidenceId === 'E160'
      && isDeepStrictEqual(ROUND.primaryRoutes, ['RR-06', 'RR-07', 'RR-02']),
    ROUND,
  );
  recorder.check(
    'report.identity.regular',
    'identity.report',
    report.exists === true && report.regular === true,
    report.exists ? { regular: report.regular } : { exists: false },
  );
  recorder.check(
    'report.identity.markers',
    'identity.report',
    Boolean(
      report.regular
      && REPORT_MARKERS.every((marker) => report.text.includes(marker)),
    ),
    {
      missingMarkers: report.regular
        ? REPORT_MARKERS.filter((marker) => !report.text.includes(marker))
        : REPORT_MARKERS,
    },
  );
  recorder.check(
    'identity.test.regular',
    'identity.report',
    testIdentity.bytes > 0 && testIdentity.sha256.length === 64,
    testIdentity,
  );
  recorder.check(
    'identity.script.regular',
    'identity.report',
    scriptIdentity.bytes > 0 && scriptIdentity.sha256.length === 64,
    scriptIdentity,
  );

  const pe = parsePeLayout(client.buffer);
  recorder.check(
    'pe.header.identity',
    'binary.pe',
    pe.machine === EXPECTED_PE.machine
      && pe.optionalMagic === EXPECTED_PE.optionalHeaderMagic
      && pe.imageBase === EXPECTED_PE.imageBase,
    {
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      imageBase: pe.imageBase,
    },
  );
  recorder.check(
    'pe.sections.exact',
    'binary.pe',
    isDeepStrictEqual(pe.sections, EXPECTED_PE.sections),
    pe.sections,
  );

  for (const anchor of RAW_FUNCTION_ANCHORS) {
    const resolved = resolveVaToFileOffset(pe, anchor.va);
    const expected = Buffer.from(anchor.bytesHex, 'hex');
    const actual = client.buffer.subarray(
      resolved.offset,
      resolved.offset + expected.length,
    );
    recorder.check(
      anchor.id,
      'binary.anchor.raw',
      actual.equals(expected),
      {
        va: anchor.va,
        fileOffset: resolved.offset,
        section: resolved.section,
        actualHex: actual.toString('hex'),
        expectedHex: anchor.bytesHex,
      },
    );
  }
  for (const anchor of RAW_INTERIOR_ANCHORS) {
    const resolved = resolveVaToFileOffset(pe, anchor.va);
    const expected = Buffer.from(anchor.bytesHex, 'hex');
    const actual = client.buffer.subarray(
      resolved.offset,
      resolved.offset + expected.length,
    );
    recorder.check(
      anchor.id,
      'binary.anchor.raw',
      actual.equals(expected),
      {
        va: anchor.va,
        fileOffset: resolved.offset,
        actualHex: actual.toString('hex'),
        expectedHex: anchor.bytesHex,
      },
    );
  }

  const decodeTarget = (va) => {
    const resolved = resolveVaToFileOffset(pe, va);
    const offset = resolved.offset;
    const opcode = client.buffer[offset];
    const displacement = client.buffer.readInt32LE(offset + 1);
    return {
      opcode,
      targetVa: va + 5 + displacement,
    };
  };
  for (const spec of CHAIN_CALL_SPECS) {
    const decoded = decodeTarget(spec.va);
    recorder.check(
      spec.id,
      'binary.call.chain',
      decoded.opcode === 0xe8 && decoded.targetVa === spec.targetVa,
      decoded,
    );
  }
  for (const anchor of TERRAIN_MATERIAL_CALL_CONTEXTS) {
    const resolved = resolveVaToFileOffset(pe, anchor.va);
    const expected = Buffer.from(anchor.bytesHex, 'hex');
    const actual = client.buffer.subarray(
      resolved.offset - 12,
      resolved.offset + 5,
    );
    const decoded = decodeTarget(anchor.va);
    recorder.check(
      anchor.id,
      'binary.call.terrain',
      actual.equals(expected) && decoded.targetVa === TERRAIN_MATERIAL_TARGET_VA,
      {
        va: anchor.va,
        input: anchor.input,
        actualHex: actual.toString('hex'),
        targetVa: decoded.targetVa,
      },
    );
  }

  const terrainCalls = scanDirectRel32Calls(
    client.buffer,
    pe,
    TERRAIN_MATERIAL_TARGET_VA,
  );
  const rendererInitCalls = scanDirectRel32Calls(
    client.buffer,
    pe,
    RENDERER_INIT_TARGET_VA,
  );
  const stageSetterCalls = scanDirectRel32Calls(
    client.buffer,
    pe,
    STAGE_SETTER_TARGET_VA,
  );
  recorder.check(
    'binary.call.terrain.census',
    'binary.call.census',
    isDeepStrictEqual(
      terrainCalls,
      TERRAIN_MATERIAL_CALL_CONTEXTS.map((entry) => entry.va),
    ),
    terrainCalls,
  );
  recorder.check(
    'binary.call.renderer_init.census',
    'binary.call.census',
    isDeepStrictEqual(rendererInitCalls, RENDERER_INIT_CALL_VAS),
    rendererInitCalls,
  );
  recorder.check(
    'binary.call.stage_setter.census',
    'binary.call.census',
    isDeepStrictEqual(stageSetterCalls, STAGE_SETTER_CALL_VAS),
    stageSetterCalls,
  );
  recorder.check(
    'binary.call.ground_no_direct_stage_setter_edge',
    'binary.call.census',
    !stageSetterCalls.some(
      (va) => va >= TERRAIN_MATERIAL_MIN_VA && va < TERRAIN_CHAIN_MIN_VA,
    ),
    {
      searchedRange: [TERRAIN_MATERIAL_MIN_VA, TERRAIN_CHAIN_MIN_VA],
      matches: stageSetterCalls.filter(
        (va) => va >= TERRAIN_MATERIAL_MIN_VA && va < TERRAIN_CHAIN_MIN_VA,
      ),
    },
  );

  const source610850 = dependencies.e98_fun_60f850_source.buffer.toString('utf8');
  const source612050 = dependencies.e98_fun_612050_source.buffer.toString('utf8');
  const source610620 = dependencies.e98_fun_610620_source.buffer.toString('utf8');
  const source613b00 = dependencies.e98_fun_613b00_source.buffer.toString('utf8');
  const sourceMarkers = {
    e98_fun_60f850_source: [
      'iVar2 = param_2 * 0x20 + param_3;',
      'piVar1 = (int *)(param_1 + 0x9fc + iVar2 * 8);',
      '+ 0xfc',
      'piVar1[1] = *piVar1;',
    ],
    e98_fun_612050_source: [
      'iVar7 = 2;',
      'uVar5 = 0x200;',
      'uVar5 = uVar5 + 0x100;',
      'iVar7 = iVar7 + 1;',
      'while (uVar5 < 0x800);',
      'uStack_1c = 0x11fc;',
      'uStack_1c = uStack_1c + 4;',
      'iVar6 = iVar6 + 0x100;',
      'while (uStack_1c < 0x121c);',
      'FUN_0060f850(iVar7,0x12,0,0);',
      'FUN_0060f850(iVar7,0x18,0,0);',
    ],
    e98_fun_610620_source: [
      'FUN_0060f810(8,',
      'FUN_0060f810(9,',
      'FUN_00610850(*(undefined4 *)(param_2 + 8));',
      'FUN_00611010(*(undefined4 *)(param_2 + 0x24));',
      'FUN_00619e00(*(undefined4 *)(param_2 + 0x14));',
      'FUN_00619e60(*(undefined4 *)(param_1 + 8));',
    ],
    e98_fun_613b00_source: [
      'param_1[4] = 0x25;',
      'operator_new(0x94)',
      ',0x8b,0);',
      ',0x89,0);',
      ',0x94,0);',
      ',0x93,0);',
      ',0x91,0);',
    ],
  };
  const sourceTexts = {
    e98_fun_60f850_source: source610850,
    e98_fun_612050_source: source612050,
    e98_fun_610620_source: source610620,
    e98_fun_613b00_source: source613b00,
  };
  for (const [sourceId, markers] of Object.entries(sourceMarkers)) {
    for (let index = 0; index < markers.length; index += 1) {
      recorder.check(
        `source.${sourceId}.marker.${index + 1}`,
        'binary.source',
        sourceTexts[sourceId].includes(markers[index]),
        { sourceId, marker: markers[index] },
      );
    }
  }

  const textureStageDefaults = parseTextureStageDefaults(source612050);
  const defaultCoverage = deriveStageDefaultCoverage(source612050);
  recorder.check(
    'source.00612050.texture_defaults',
    'binary.source',
    isDeepStrictEqual(textureStageDefaults, EXPECTED_RENDERER_DEFAULTS.textureStates),
    textureStageDefaults,
  );
  recorder.check(
    'source.00612050.texture_loop_coverage',
    'binary.source',
    defaultCoverage.textureStageStart === 2
      && defaultCoverage.textureEndExclusive === 8
      && isDeepStrictEqual(defaultCoverage.textureStages, [2, 3, 4, 5, 6, 7]),
    defaultCoverage,
  );
  recorder.check(
    'source.00612050.scalar_loop_coverage',
    'binary.source',
    isDeepStrictEqual(defaultCoverage.scalarStages, [0, 1, 2, 3, 4, 5, 6, 7]),
    defaultCoverage,
  );
  recorder.check(
    'source.00612050.defaulted_stages',
    'binary.source',
    isDeepStrictEqual(defaultCoverage.defaultedStages, [0, 1, 2, 3, 4, 5, 6, 7]),
    defaultCoverage.defaultedStages,
  );

  const fixedPipeline = JSON.parse(
    dependencies.e98_fixed_pipeline.buffer.toString('utf8'),
  );
  const normalizedDefaults = normalizeRawFunctionDefaults(fixedPipeline);
  recorder.check(
    'e98.fixed_pipeline.schema',
    'dependency.reconcile',
    fixedPipeline.schemaVersion === 'gayax.reverse.e98-modern-nif-pipeline.v1',
    fixedPipeline.schemaVersion,
  );
  recorder.check(
    'e98.fixed_pipeline.stage_defaults',
    'dependency.reconcile',
    isDeepStrictEqual(normalizedDefaults, EXPECTED_RENDERER_DEFAULTS),
    normalizedDefaults,
  );
  recorder.check(
    'e98.fixed_pipeline.applied_stages',
    'dependency.reconcile',
    fixedPipeline.stageDefaults.appliedStages === '0..7；每 stage 256B cache stride',
    fixedPipeline.stageDefaults.appliedStages,
  );
  recorder.check(
    'e98.fixed_pipeline.stage_cache_formula',
    'dependency.reconcile',
    fixedPipeline.stateCaches.stageState.cacheAddressExpression
      === 'this+0x9fc+(stage*0x20+state)*8'
      && fixedPipeline.stateCaches.stageState.deviceVirtualCallOffsetHex === '0xfc',
    fixedPipeline.stateCaches.stageState,
  );
  recorder.check(
    'e98.fixed_pipeline.state_model',
    'dependency.reconcile',
    fixedPipeline.stateModelInitialization.allocationBytes === 148
      && fixedPipeline.stateModelInitialization.entryCount === 37,
    fixedPipeline.stateModelInitialization,
  );
  recorder.check(
    'e98.fixed_pipeline.alpha_contract',
    'dependency.reconcile',
    fixedPipeline.alphaStateContract.rawStateWrites.length === 6
      && Object.values(fixedPipeline.alphaStateContract.sourceChecks).every(Boolean),
    fixedPipeline.alphaStateContract,
  );
  recorder.check(
    'e98.fixed_pipeline.submit_contract',
    'dependency.reconcile',
    fixedPipeline.submitRawStateContract.explicitRawStates.length === 7
      && Object.values(fixedPipeline.submitRawStateContract.sourceChecks).every(Boolean),
    fixedPipeline.submitRawStateContract,
  );
  recorder.check(
    'e98.fixed_pipeline.filter_boundary',
    'dependency.reconcile',
    fixedPipeline.filterLookupBoundary.lookupBaseFileOffsets.rawBackingAvailable === false,
    fixedPipeline.filterLookupBoundary,
  );

  const clientDetail = JSON.parse(
    dependencies.client_detail.buffer.toString('utf8'),
  );
  recorder.check(
    'client_detail.binary_identity',
    'dependency.reconcile',
    clientDetail.evidence?.clientBinarySha256 === CLIENT_INPUT_SPEC.sha256,
    clientDetail.evidence?.clientBinarySha256,
  );
  recorder.check(
    'client_detail.wrappers',
    'stage.contract',
    isDeepStrictEqual(clientDetail.format.materials.wrappers, MATERIAL_WRAPPERS),
    clientDetail.format.materials.wrappers,
  );
  recorder.check(
    'client_detail.slots',
    'stage.contract',
    isDeepStrictEqual(clientDetail.format.materials.slots, MATERIAL_SLOTS),
    clientDetail.format.materials.slots,
  );
  recorder.check(
    'client_detail.stage_order',
    'stage.contract',
    clientDetail.format.materials.stageOrder
      === 'slot 0 uses lg when present at detail quality 5, otherwise base map; base detail slot 2 is skipped when lg is active; enabled layer pairs compact into slots 6/7, 8/9, 10/11, 12/13 in channel 1..4 order',
    clientDetail.format.materials.stageOrder,
  );
  recorder.check(
    'client_detail.candidate_composite_boundary',
    'stage.contract',
    clientDetail.format.materials.candidateComposite.evidenceLevel
      === 'B-inferred-runtime-candidate'
      && clientDetail.format.materials.candidateComposite.validation.includes(
        'not yet binary-confirmed',
      ),
    clientDetail.format.materials.candidateComposite,
  );

  const stageInputs = Array.from({ length: 8 }, (_, input) => ({
    input,
    internalSlot: terrainMaterialStageSlot(input),
  }));
  recorder.check(
    'stage.input_slot_mapping',
    'stage.model',
    isDeepStrictEqual(
      stageInputs.map((entry) => entry.internalSlot),
      [6, 7, 8, 9, 10, 11, 12, 13],
    ),
    stageInputs,
    'model',
  );
  let invalidStageInputsRejected = true;
  for (const invalidInput of [-1, 8, 1.5, '0', null, Number.NaN]) {
    try {
      terrainMaterialStageSlot(invalidInput);
      invalidStageInputsRejected = false;
    } catch (error) {
      invalidStageInputsRejected =
        invalidStageInputsRejected && error instanceof RangeError;
    }
  }
  recorder.check(
    'stage.input_slot_invalid_rejected',
    'stage.model',
    invalidStageInputsRejected,
    { invalidInputs: [-1, 8, 1.5, '0', null, 'NaN'] },
    'model',
  );
  const defaultedStageSet = new Set(defaultCoverage.defaultedStages);
  const uncoveredTerrainSlots = stageInputs
    .map((entry) => entry.internalSlot)
    .filter((slot) => !defaultedStageSet.has(slot));
  recorder.check(
    'stage.default_coverage_gap',
    'stage.model',
    isDeepStrictEqual(uncoveredTerrainSlots, [8, 9, 10, 11, 12, 13]),
    uncoveredTerrainSlots,
    'model',
  );
  recorder.check(
    'stage.default_coverage_overlap',
    'stage.model',
    isDeepStrictEqual(
      stageInputs
        .map((entry) => entry.internalSlot)
        .filter((slot) => defaultedStageSet.has(slot)),
      [6, 7],
    ),
    [6, 7],
    'model',
  );
  const layoutBase = terrainStageLayout({ lgActive: false });
  const layoutLighting = terrainStageLayout({ lgActive: true });
  recorder.check(
    'stage.layout.base',
    'stage.model',
    isDeepStrictEqual(
      layoutBase.map((entry) => [entry.slot, entry.role, entry.wrapper]),
      [
        [0, 'baseMap', 'baseMap'],
        [2, 'baseDetail', 'baseDetail'],
        [6, 'layer1.decal', 'decal'],
        [7, 'layer1.detail', 'detail'],
        [8, 'layer2.decal', 'decal'],
        [9, 'layer2.detail', 'detail'],
        [10, 'layer3.decal', 'decal'],
        [11, 'layer3.detail', 'detail'],
        [12, 'layer4.decal', 'decal'],
        [13, 'layer4.detail', 'detail'],
      ],
    ),
    layoutBase,
    'model',
  );
  recorder.check(
    'stage.layout.lighting_quality5',
    'stage.model',
    isDeepStrictEqual(
      layoutLighting.map((entry) => [entry.slot, entry.role, entry.wrapper]),
      [
        [0, 'lighting', 'lighting'],
        [6, 'layer1.decal', 'decal'],
        [7, 'layer1.detail', 'detail'],
        [8, 'layer2.decal', 'decal'],
        [9, 'layer2.detail', 'detail'],
        [10, 'layer3.decal', 'decal'],
        [11, 'layer3.detail', 'detail'],
        [12, 'layer4.decal', 'decal'],
        [13, 'layer4.detail', 'detail'],
      ],
    ),
    layoutLighting,
    'model',
  );
  let invalidLayerCountRejected = false;
  try {
    terrainStageLayout({ enabledLayerCount: 5 });
  } catch (error) {
    invalidLayerCountRejected = error instanceof RangeError;
  }
  recorder.check(
    'stage.layout.invalid_layer_count_rejected',
    'stage.model',
    invalidLayerCountRejected,
    { rejected: invalidLayerCountRejected },
    'model',
  );

  const environmentScan = scanEnvironmentAssets({
    environmentPath: dependencies.environment.path,
    repositoryRoot,
  });
  const environment = environmentScan.environment;
  const environmentCounts = environmentScan.counts;
  recorder.check(
    'environment.root.status',
    'environment.identity',
    environment.schema === 1 && environment.status === 'ready',
    { schema: environment.schema, status: environment.status },
  );
  recorder.check(
    'environment.asset.count',
    'environment.counts',
    environmentCounts.assets === EXPECTED_ENVIRONMENT_COUNTS.assets
      && environmentScan.uniqueAssetIds === EXPECTED_ENVIRONMENT_COUNTS.assets,
    {
      assets: environmentCounts.assets,
      uniqueAssetIds: environmentScan.uniqueAssetIds,
    },
  );
  recorder.check(
    'environment.component.count',
    'environment.counts',
    environmentCounts.components === EXPECTED_ENVIRONMENT_COUNTS.components,
    environmentCounts.components,
  );
  recorder.check(
    'environment.shape.count',
    'environment.counts',
    environmentCounts.shapes === EXPECTED_ENVIRONMENT_COUNTS.shapes
      && environmentCounts.lods === EXPECTED_ENVIRONMENT_COUNTS.assets,
    { shapes: environmentCounts.shapes, lods: environmentCounts.lods },
  );
  recorder.check(
    'environment.mesh.identity',
    'environment.identity',
    environmentScan.meshByteMismatches.length === 0
      && environmentScan.meshShaMismatches.length === 0
      && environmentScan.shapeSummaryMismatches.length === 0
      && environmentScan.textureListMismatches.length === 0,
    {
      meshByteMismatches: environmentScan.meshByteMismatches,
      meshShaMismatches: environmentScan.meshShaMismatches,
      shapeSummaryMismatches: environmentScan.shapeSummaryMismatches,
      textureListMismatches: environmentScan.textureListMismatches,
    },
  );
  recorder.check(
    'environment.textures',
    'environment.counts',
    environmentScan.textureCount === EXPECTED_ENVIRONMENT_COUNTS.globalTextures
      && environmentCounts.assetTextureReferences
        === EXPECTED_ENVIRONMENT_COUNTS.assetTextureReferences,
    {
      globalTextures: environmentScan.textureCount,
      assetTextureReferences: environmentCounts.assetTextureReferences,
    },
  );
  recorder.check(
    'environment.summary.reconcile',
    'environment.counts',
    environment.summary.assets === EXPECTED_ENVIRONMENT_COUNTS.assets
      && environment.summary.outputShapes === EXPECTED_ENVIRONMENT_COUNTS.shapes
      && environment.summary.textures === EXPECTED_ENVIRONMENT_COUNTS.globalTextures,
    environment.summary,
  );
  recorder.check(
    'environment.material.values',
    'environment.material',
    environmentCounts.materialResolvedShapes
      === EXPECTED_ENVIRONMENT_COUNTS.materialResolvedShapes
      && environmentCounts.invalidMaterialValueShapes === 0,
    {
      resolved: environmentCounts.materialResolvedShapes,
      invalid: environmentCounts.invalidMaterialValueShapes,
    },
  );
  for (const key of [
    'materialColoredShapes',
    'texturedShapes',
    'alphaTestShapes',
    'alphaBlendShapes',
    'alphaTestAndBlendShapes',
    'opacityBelowOneShapes',
    'nonzeroDiffuseShapes',
    'nonzeroAmbientShapes',
    'nonzeroSpecularShapes',
    'nonzeroEmissiveShapes',
    'nonzeroGlossinessShapes',
    'skinnedShapes',
    'uvFlipYShapes',
  ]) {
    recorder.check(
      `environment.material.${key}`,
      'environment.material',
      environmentCounts[key] === EXPECTED_ENVIRONMENT_COUNTS[key],
      { actual: environmentCounts[key], expected: EXPECTED_ENVIRONMENT_COUNTS[key] },
    );
  }
  for (const key of [
    'wrapCounts',
    'filterCounts',
    'uvSetCounts',
    'doubleSidedCounts',
  ]) {
    recorder.check(
      `environment.material.${key}`,
      'environment.material',
      isDeepStrictEqual(environmentCounts[key], EXPECTED_ENVIRONMENT_COUNTS[key]),
      environmentCounts[key],
    );
  }

  const fieldRows = MATERIAL_FIELD_DEFINITIONS.map((definition) => ({
    id: definition.id,
    extraction: definition.extraction,
    sourceFamily: definition.sourceFamily,
    sourceBlockCount:
      definition.sourceFamily === null
        ? null
        : EXPECTED_E136_RAW_BLOCK_COUNTS[definition.sourceFamily] ?? null,
    exportedShapes: environmentScan.fieldCounts[definition.id],
  }));
  for (const field of [
    'diffuse',
    'ambient',
    'specular',
    'emissive',
    'glossiness',
    'opacity',
    'doubleSided',
    'clampMode',
    'filterMode',
    'uvSet',
    'alphaFlags',
    'alphaTest',
    'alphaBlend',
    'alphaThreshold',
    'alphaSourceBlend',
    'alphaDestinationBlend',
  ]) {
    recorder.check(
      `material.field.${field}.coverage`,
      'material.fields',
      environmentScan.fieldCounts[field] === EXPECTED_ENVIRONMENT_COUNTS.shapes,
      {
        field,
        exportedShapes: environmentScan.fieldCounts[field],
        expected: EXPECTED_ENVIRONMENT_COUNTS.shapes,
      },
    );
  }
  for (const field of [
    'applyMode',
    'zBuffer',
    'vertexColors',
    'stencilDrawMode',
  ]) {
    recorder.check(
      `material.field.${field}.export_gap`,
      'material.fields',
      environmentScan.fieldCounts[field] === 0,
      {
        field,
        exportedShapes: environmentScan.fieldCounts[field],
        rawNifFamily: fieldRows.find((entry) => entry.id === field)?.sourceFamily,
      },
    );
  }

  const e136Matrix = JSON.parse(
    dependencies.e136_material_matrix.buffer.toString('utf8'),
  );
  const e136Contract = JSON.parse(
    dependencies.e136_implementation_contract.buffer.toString('utf8'),
  );
  recorder.check(
    'e136.matrix.identity',
    'dependency.reconcile',
    e136Matrix.evidenceId === 'E136'
      && e136Matrix.staticOnly === true
      && e136Matrix.runtimeClaim === false
      && isDeepStrictEqual(e136Matrix.routeIds, ['RR-06', 'RR-07', 'RR-02']),
    {
      evidenceId: e136Matrix.evidenceId,
      routeIds: e136Matrix.routeIds,
    },
  );
  const recomputedE136Material = {
    materialResolvedShapes: environmentCounts.materialResolvedShapes,
    emittedMaterialCount: environmentCounts.materialResolvedShapes,
    alphaTestShapes: environmentCounts.alphaTestShapes,
    alphaBlendShapes: environmentCounts.alphaBlendShapes,
    alphaTestAndBlendShapes: environmentCounts.alphaTestAndBlendShapes,
    opacityBelowOneShapes: environmentCounts.opacityBelowOneShapes,
    wrapCounts: environmentCounts.wrapCounts,
    filterCounts: environmentCounts.filterCounts,
    uvSetCounts: environmentCounts.uvSetCounts,
  };
  const expectedE136Material = { ...e136Matrix.environment.materials };
  delete expectedE136Material.stencilDrawModeCounts;
  recorder.check(
    'e136.material.reconcile',
    'dependency.reconcile',
    isDeepStrictEqual(recomputedE136Material, expectedE136Material),
    {
      recomputed: recomputedE136Material,
      e136WithoutStencil: expectedE136Material,
    },
  );
  recorder.check(
    'e136.stencil.export_boundary',
    'material.fields',
    isDeepStrictEqual(
      e136Matrix.environment.materials.stencilDrawModeCounts,
      { 3: 2028, null: 9242 },
    )
      && environmentScan.fieldCounts.stencilDrawMode === 0,
    {
      rawOrNifReported: e136Matrix.environment.materials.stencilDrawModeCounts,
      exportedShapes: environmentScan.fieldCounts.stencilDrawMode,
    },
  );
  const e136Counts = e136Contract.findings.find(
    (finding) => finding.id === 'E136-F03',
  )?.evidence?.counts?.weightedBlockTypes;
  const rawBlockCounts = Object.fromEntries(
    Object.keys(EXPECTED_E136_RAW_BLOCK_COUNTS).map((key) => [
      key,
      e136Counts?.[key] ?? null,
    ]),
  );
  recorder.check(
    'e136.raw_property_blocks',
    'material.fields',
    isDeepStrictEqual(rawBlockCounts, EXPECTED_E136_RAW_BLOCK_COUNTS),
    rawBlockCounts,
  );
  recorder.check(
    'e136.residuals.open',
    'dependency.reconcile',
    ['E136-R01', 'E136-R02', 'E136-R03'].every((id) =>
      e136Matrix.residuals.some((entry) => entry.id === id && entry.status === 'open'),
    ),
    e136Matrix.residuals.map((entry) => ({
      id: entry.id,
      status: entry.status,
    })),
  );

  recorder.finish('E160');
  const verification = assertionSummary(recorder.assertions);
  if (verification.assertionsCount !== recorder.assertions.length) {
    throw new Error('assertion count mismatch');
  }

  const stageStateContract = {
    schema: DOCUMENT_SCHEMAS.stageStateContract,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.primaryRoutes],
    status: 'static-stage-contract-closed-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    title:
      'E160 fixed-function terrain material stage mapping, renderer defaults, and NIF state boundary',
    peIdentity: {
      sha256: CLIENT_INPUT_SPEC.sha256,
      bytes: CLIENT_INPUT_SPEC.bytes,
      imageBase: `0x${pe.imageBase.toString(16).padStart(8, '0')}`,
      sections: pe.sections,
    },
    terrainStageMapping: {
      functionVa: `0x${TERRAIN_MATERIAL_TARGET_VA.toString(16).padStart(8, '0')}`,
      inputDomain: [0, 7],
      internalSlotOffset: 6,
      rows: stageInputs,
      directCallCount: terrainCalls.length,
      maxInternalSlot: 13,
    },
    wrappers: MATERIAL_WRAPPERS,
    slots: MATERIAL_SLOTS,
    stageOrder: clientDetail.format.materials.stageOrder,
    layouts: [
      { id: 'base-map-four-layers', entries: layoutBase },
      { id: 'quality5-lighting-four-layers', entries: layoutLighting },
    ],
    rendererDefaults: {
      functionVa: `0x${RENDERER_INIT_TARGET_VA.toString(16).padStart(8, '0')}`,
      appliedStages: defaultCoverage.defaultedStages,
      textureStates: textureStageDefaults,
      perStageScalarAndEnumDefaults:
        EXPECTED_RENDERER_DEFAULTS.perStageScalarAndEnumDefaults,
      terrainSlotsCoveredByDefaults: [6, 7],
      terrainSlotsNotCoveredByDefaults: uncoveredTerrainSlots,
      maxStageStrideBytes: 256,
      stageStateCacheExpression: 'this+0x9fc+(stage*0x20+state)*8',
      deviceVirtualCallOffset: '0xfc',
    },
    stateModel: {
      functionVa: '0x00613b00',
      entryCount: 37,
      allocationBytes: 148,
      initializedRawStates: fixedPipeline.stateModelInitialization.initializedRawStates,
    },
    evidenceBoundary: {
      slotAndWrapperClaim: 'binary-confirmed-static',
      defaultCoverageClaim: 'binary-and-ghidra-confirmed-static',
      stage8to13RuntimeBehavior: 'unproven-open-E160-R02',
      exactColorAlphaComposition: 'unproven-open-E160-R01',
      candidateCompositeCanonical: false,
    },
  };

  const materialFieldMatrix = {
    schema: DOCUMENT_SCHEMAS.materialFieldMatrix,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.primaryRoutes],
    status: 'recomputed-static-export-gaps-open',
    staticOnly: true,
    runtimeClaim: false,
    dataset: {
      environmentSha256: dependencies.environment.sha256,
      environmentManifestSha256: dependencies.environment_manifest.sha256,
      assets: environmentCounts.assets,
      components: environmentCounts.components,
      lods: environmentCounts.lods,
      shapes: environmentCounts.shapes,
      meshFilesVerified: environmentCounts.assets,
      globalTextures: environmentScan.textureCount,
      assetTextureReferences: environmentCounts.assetTextureReferences,
    },
    kindCounts: Object.fromEntries(
      Object.entries(environmentScan.kindCounts).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
    recomputedCounts: environmentCounts,
    materialFieldCoverage: fieldRows,
    valueIntegrity: {
      materialResolvedShapes: environmentCounts.materialResolvedShapes,
      invalidMaterialValueShapes: environmentCounts.invalidMaterialValueShapes,
      texturedShapes: environmentCounts.texturedShapes,
      materialColoredShapes: environmentCounts.materialColoredShapes,
      alphaTestShapes: environmentCounts.alphaTestShapes,
      alphaBlendShapes: environmentCounts.alphaBlendShapes,
      alphaTestAndBlendShapes: environmentCounts.alphaTestAndBlendShapes,
      opacityBelowOneShapes: environmentCounts.opacityBelowOneShapes,
      nonzeroSpecularShapes: environmentCounts.nonzeroSpecularShapes,
      nonzeroEmissiveShapes: environmentCounts.nonzeroEmissiveShapes,
      nonzeroGlossinessShapes: environmentCounts.nonzeroGlossinessShapes,
    },
    e136Reconciliation: {
      recomputedMatchesE136ExceptStencil: true,
      e136StencilDrawModeCounts:
        e136Matrix.environment.materials.stencilDrawModeCounts,
      exportedStencilFieldShapes: environmentScan.fieldCounts.stencilDrawMode,
      rawNifPropertyBlocks: rawBlockCounts,
      note:
        'specular/emissive/glossiness presence is reconciled; applyMode/zBuffer/vertexColors/stencil are raw-NIF obligations that are absent from the current exported shape schema.',
    },
    boundaries: [
      '导出字段存在不等于固定函数状态已被原版语义消费。',
      'E136 stencilDrawMode 计数来自其 NIF 分析；当前 mesh JSON 的图元无 stencil 字段。',
      '逐像素、透明排序、UV/wrap/filter 与 GPU 上传仍由 E160-R03 跟踪。',
    ],
  };

  const residualsDocument = {
    schema: DOCUMENT_SCHEMAS.residuals,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.primaryRoutes],
    staticOnly: true,
    runtimeClaim: false,
    counts: {
      total: E160_RESIDUALS.length,
      open: E160_RESIDUALS.length,
      closed: 0,
    },
    residuals: E160_RESIDUALS,
    upstreamDisposition: [
      {
        upstreamId: 'E136-R01',
        disposition: 'static-stage-and-export-accounting-added-runtime-open',
        residualIds: ['E160-R03'],
      },
      {
        upstreamId: 'E136-R02',
        disposition: 'stage-slot-and-default-gap-clarified-exact-composition-open',
        residualIds: ['E160-R01', 'E160-R02'],
      },
      {
        upstreamId: 'E136-R03',
        disposition: 'export-presence-audited-raw-property-and-consumer-gap-open',
        residualIds: ['E160-R02', 'E160-R03'],
      },
    ],
    failureFallbackRules: FAILURE_FALLBACK_RULES,
  };

  const evidence = {
    schema: DOCUMENT_SCHEMAS.evidence,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.primaryRoutes],
    routeStatus: ROUND.status,
    status: EVIDENCE_STATUS,
    fixedTimestamp: FIXED_TIMESTAMP,
    staticOnly: true,
    runtimeClaim: false,
    title:
      'E160 fixed-function terrain material stage and complete NIF state static closure',
    evidenceGrades: {
      A: '冻结输入哈希、PE 节与 raw x86 字节/直接 rel32 CALL、626 个 mesh 身份和确定性字段计数。',
      B: 'Ghidra 反编译语义、raw state 到渲染/设备接口映射、NIF 属性块与导出字段的对应。',
      C: 'D3D8 枚举逐项语义、逐像素混合/透明排序、GPU/浏览器运行态与动态捕获。',
    },
    inputs: [records[0]],
    dependencies: records.slice(1),
    report: report.identity ?? {
      logicalPath: REPORT_RELATIVE_PATH,
      exists: false,
    },
    script: scriptIdentity,
    test: testIdentity,
    binaryEvidence: {
      pe,
      rawFunctionAnchors: RAW_FUNCTION_ANCHORS,
      rawInteriorAnchors: RAW_INTERIOR_ANCHORS,
      chainCalls: CHAIN_CALL_SPECS,
      terrainMaterialCallContexts: TERRAIN_MATERIAL_CALL_CONTEXTS,
      callCensus: {
        terrainMaterial: terrainCalls,
        rendererInit: rendererInitCalls,
        stageStateSetter: stageSetterCalls,
        directStageSetterEdgeFromGroundRange: [],
      },
      sourceMarkers,
    },
    stageModelVerification: {
      inputToSlot: stageInputs,
      layouts: [layoutBase, layoutLighting],
      defaultCoverage,
      uncoveredTerrainSlots,
      sourceTextureDefaults: textureStageDefaults,
      normalizedE98Defaults: normalizedDefaults,
    },
    environmentVerification: {
      counts: environmentCounts,
      kindCounts: environmentScan.kindCounts,
      fieldCounts: environmentScan.fieldCounts,
      meshIdentityMismatches: {
        bytes: environmentScan.meshByteMismatches,
        sha256: environmentScan.meshShaMismatches,
        shapeSummary: environmentScan.shapeSummaryMismatches,
        textureList: environmentScan.textureListMismatches,
      },
    },
    findings: [...E160_FINDINGS],
    implementationRequirements: [...E160_IMPLEMENTATION_REQUIREMENTS],
    residuals: E160_RESIDUALS.map((entry) => ({
      id: entry.id,
      status: entry.status,
      routes: entry.routes,
      area: entry.area,
    })),
    routeStatusProposal: {
      routeIds: [...ROUND.primaryRoutes],
      currentStatus: ROUND.status,
      proposedStatus: ROUND.status,
      staticClosureClaim:
        '地面材质输入→槽位、wrapper、renderer 0..7 默认覆盖与 8..13 缺口、setter/cache 合同及 11,270 图元字段 census 已静态与确定性模型收口。',
      runtimeBoundary:
        '精确 ColorOp/AlphaOp、stage 8..13 运行态处理、完整 NIF 属性消费与 GPU 逐像素等价仍由 E160-R01..R03 跟踪；不升级路线状态。',
      sharedLedgerTouched: false,
    },
    readonlyBoundary: READONLY_BOUNDARY,
    assertions: recorder.assertions,
    verification,
  };

  return {
    evidence,
    stageStateContract,
    materialFieldMatrix,
    residualsDocument,
  };
}

function manifestEntryFor(relativePath, text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function createE160Bundle(verified, { testPath = defaultTestPath } = {}) {
  const {
    evidence,
    stageStateContract,
    materialFieldMatrix,
    residualsDocument,
  } = verified;
  const contentTexts = {
    'stage-state-contract.json': stableJson(stageStateContract),
    'material-field-matrix.json': stableJson(materialFieldMatrix),
    'evidence.json': stableJson(evidence),
    'residuals.json': stableJson(residualsDocument),
  };
  const files = new Map(Object.entries(contentTexts));

  const testIdentity = readRelativeIdentity(testPath, TEST_RELATIVE_PATH, 'test');
  const scriptIdentity =
    evidence.script
    ?? readRelativeIdentity(scriptPath, SCRIPT_RELATIVE_PATH, 'script');
  const manifest = {
    schema: DOCUMENT_SCHEMAS.manifest,
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.index,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    fixedTimestamp: FIXED_TIMESTAMP,
    staticOnly: true,
    runtimeClaim: false,
    selfExcluded: true,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES].sort((left, right) =>
      left.localeCompare(right),
    ),
    outputs: Object.fromEntries(
      [...CONTENT_OUTPUT_NAMES]
        .sort((left, right) => left.localeCompare(right))
        .map((name) => [
          name,
          manifestEntryFor(
            `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
            contentTexts[name],
          ),
        ]),
    ),
    inputs: evidence.inputs,
    dependencies: evidence.dependencies,
    script: scriptIdentity,
    test: testIdentity,
    report: evidence.report,
    evidenceSummary: {
      assertionsTotal: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      residuals: evidence.residuals.map((entry) => entry.id),
      environmentAssets: EXPECTED_ENVIRONMENT_COUNTS.assets,
      environmentComponents: EXPECTED_ENVIRONMENT_COUNTS.components,
      environmentShapes: EXPECTED_ENVIRONMENT_COUNTS.shapes,
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };
  files.set('manifest.json', stableJson(manifest));
  return {
    files,
    contentFiles: Object.fromEntries(
      Object.entries(contentTexts).map(([name, text]) => [
        name,
        Buffer.from(text, 'utf8'),
      ]),
    ),
    manifestDocument: manifest,
  };
}

function assertExactOutputShape(shape, { label = 'output' } = {}) {
  if (!shape.exists) throw new Error(`${label} directory is missing`);
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.expectedNonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.expectedNonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  const expected = [...OUTPUT_NAMES].sort((left, right) =>
    left.localeCompare(right),
  );
  if (!isDeepStrictEqual(shape.entries, expected)) {
    throw new Error(
      `output entry set mismatch: observed=${shape.entries.join(', ')} expected=${expected.join(', ')}`,
    );
  }
}

function assertWritableOutputShape(shape) {
  if (!shape.exists) return;
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.expectedNonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.expectedNonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${shape.unexpectedEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
}

function writeBundleToDirectory(outputDirectory, bundle) {
  const before = inspectOutputDirectory(outputDirectory);
  assertWritableOutputShape(before);
  if (!before.exists) fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, name),
      bundle.files.get(name),
      'utf8',
    );
  }
  assertExactOutputShape(inspectOutputDirectory(outputDirectory));
}

function readbackBundle(outputDirectory, bundle) {
  assertExactOutputShape(inspectOutputDirectory(outputDirectory));
  const actualBuffers = new Map();
  const filePins = {};
  for (const name of OUTPUT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = Buffer.from(bundle.files.get(name), 'utf8');
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    actualBuffers.set(name, actual);
    filePins[name] = {
      path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
      bytes: actual.length,
      lines: lineCount(actual.toString('utf8')),
      sha256: sha256(actual),
    };
  }
  const manifestBuffer = actualBuffers.get('manifest.json');
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  if (
    manifest.selfExcluded !== true
    || Object.hasOwn(manifest, 'selfSha256')
    || Object.hasOwn(manifest, 'manifestHash')
    || !isDeepStrictEqual(
      Object.keys(manifest.outputs).sort((left, right) =>
        left.localeCompare(right),
      ),
      [...CONTENT_OUTPUT_NAMES].sort((left, right) =>
        left.localeCompare(right),
      ),
    )
  ) {
    throw new Error('manifest self-exclusion invariant mismatch');
  }
  for (const name of CONTENT_OUTPUT_NAMES) {
    const pin = filePins[name];
    const output = manifest.outputs[name];
    if (
      output.path !== pin.path
      || output.bytes !== pin.bytes
      || output.lines !== pin.lines
      || output.sha256 !== pin.sha256
    ) {
      throw new Error(`manifest output pin mismatch: ${name}`);
    }
  }
  const manifestHash = sha256(manifestBuffer);
  for (const name of CONTENT_OUTPUT_NAMES) {
    if (actualBuffers.get(name).toString('utf8').includes(manifestHash)) {
      throw new Error(`manifest hash leaked into ${name}`);
    }
  }
  return { actualBuffers, filePins, manifest };
}

export function verifyE160OutputArtifacts({
  outputDirectory = outputDirectoryForRun(),
  clientPath = path.join(repoRoot, ...CLIENT_INPUT_SPEC.logicalPath.split('/')),
  repositoryRoot = repoRoot,
  reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
  testPath = defaultTestPath,
  dependencyOverrides = {},
} = {}) {
  assertExactOutputShape(inspectOutputDirectory(outputDirectory));
  const firstBundle = createE160Bundle(
    verifyE160Evidence({
      clientPath,
      repositoryRoot,
      reportPath,
      testPath,
      dependencyOverrides,
    }),
    { testPath },
  );
  const firstReadback = readbackBundle(outputDirectory, firstBundle);
  const secondVerified = verifyE160Evidence({
    clientPath,
    repositoryRoot,
    reportPath,
    testPath,
    dependencyOverrides,
  });
  const secondBundle = createE160Bundle(secondVerified, { testPath });
  for (const name of OUTPUT_NAMES) {
    if (
      !Buffer.from(firstBundle.files.get(name), 'utf8').equals(
        Buffer.from(secondBundle.files.get(name), 'utf8'),
      )
    ) {
      throw new Error(`deterministic rebuild drift: ${name}`);
    }
  }
  const secondReadback = readbackBundle(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.filePins, secondReadback.filePins)) {
    throw new Error('readback pin stability check failed');
  }
  return publicResult(
    'verify',
    secondReadback,
    secondVerified.evidence,
    outputDirectory,
    { readbackPasses: 2, readbackStable: true },
  );
}

export function writeE160Artifacts({
  outputDirectory = outputDirectoryForRun(),
  clientPath = path.join(repoRoot, ...CLIENT_INPUT_SPEC.logicalPath.split('/')),
  repositoryRoot = repoRoot,
  reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
  testPath = defaultTestPath,
  dependencyOverrides = {},
} = {}) {
  assertWritableOutputShape(inspectOutputDirectory(outputDirectory));
  const firstBundle = createE160Bundle(
    verifyE160Evidence({
      clientPath,
      repositoryRoot,
      reportPath,
      testPath,
      dependencyOverrides,
    }),
    { testPath },
  );
  writeBundleToDirectory(outputDirectory, firstBundle);
  const firstReadback = readbackBundle(outputDirectory, firstBundle);
  const secondVerified = verifyE160Evidence({
    clientPath,
    repositoryRoot,
    reportPath,
    testPath,
    dependencyOverrides,
  });
  const secondBundle = createE160Bundle(secondVerified, { testPath });
  for (const name of OUTPUT_NAMES) {
    if (
      !Buffer.from(firstBundle.files.get(name), 'utf8').equals(
        Buffer.from(secondBundle.files.get(name), 'utf8'),
      )
    ) {
      throw new Error(`double-write bundle drift: ${name}`);
    }
  }
  writeBundleToDirectory(outputDirectory, secondBundle);
  const secondReadback = readbackBundle(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.filePins, secondReadback.filePins)) {
    throw new Error('double-write stable pin check failed');
  }
  return publicResult(
    'write',
    secondReadback,
    secondVerified.evidence,
    outputDirectory,
    { doubleWriteStable: true, readbackPasses: 2 },
  );
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, PE/anchors/stage state/model, and exact five-file output',
    '  --write        double-write the exact five-file E160 set, then byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
    'Environment override: GAYAX_E160_OUTPUT_DIR.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory = outputDirectoryForRun(),
    clientPath = path.join(repoRoot, ...CLIENT_INPUT_SPEC.logicalPath.split('/')),
    repositoryRoot = repoRoot,
    reportPath = path.join(repositoryRoot, ...REPORT_RELATIVE_PATH.split('/')),
    testPath = defaultTestPath,
    dependencyOverrides = {},
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const result = options.write
      ? writeE160Artifacts({
          outputDirectory,
          clientPath,
          repositoryRoot,
          reportPath,
          testPath,
          dependencyOverrides,
        })
      : verifyE160OutputArtifacts({
          outputDirectory,
          clientPath,
          repositoryRoot,
          reportPath,
          testPath,
          dependencyOverrides,
        });
    const output = {
      ...result,
      mode: options.mode,
      exitCode: 0,
      noArg: options.noArg,
    };
    stdout(stableJson(output));
    return output;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
    const resolvedEntryPath = fs.realpathSync.native(path.resolve(entryPath));
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
