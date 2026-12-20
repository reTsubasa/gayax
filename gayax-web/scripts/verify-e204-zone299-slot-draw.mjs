#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);

export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e204-zone299-slot-draw',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/'
  + '2026-12-20-196-RR-06-RR-07-RR-02-E204-'
  + 'Zone299槽位绘制与地形材质消费合同静态收口.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e204-zone299-slot-draw';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'slot-draw-contract.json',
  'implementation-contract.json',
  'report.md',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OPTIONAL_ANALYSIS_WORKSPACES = Object.freeze(['_work']);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e204.evidence.v1',
  'slot-draw-contract.json': 'gayax.e204.slot-draw-contract.v1',
  'implementation-contract.json':
    'gayax.e204.implementation-contract.v1',
  'report.md': 'text/markdown',
  'manifest.json': 'gayax.e204.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ISSUE_MAPPING_STATUS =
  'provisional-reused-rr06-rr07-tracking-issue-root-mapping-pending';
export const CLIENT_IMAGE_BASE = 0x00400000;

export const ROUND = Object.freeze({
  evidenceId: 'E204',
  parentEvidenceIds: Object.freeze(['E198', 'E198R', 'E200', 'E202']),
  round: 196,
  issue: 201,
  issueMappingStatus: ISSUE_MAPPING_STATUS,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status:
    'static-zone299-slot-draw-and-terrain-material-consumer-'
    + 'contract-runtime-open',
  title:
    'E204 Zone 299 slot draw, resource consumption and terrain material '
    + 'contract',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  originalParityClaimed: false,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierBrowserUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierBinaryExecuted: false,
  productCodeModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  versionModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

export const E204_ERROR_CODES = Object.freeze({
  INPUT_MISSING: 'input-missing',
  INPUT_PIN_MISMATCH: 'input-pin-mismatch',
  BINARY_STRUCTURE_INVALID: 'binary-structure-invalid',
  BINARY_EVIDENCE_MISMATCH: 'binary-evidence-mismatch',
  MODEL_INVARIANT: 'model-invariant',
  OUTPUT_SHAPE_VIOLATION: 'output-shape-violation',
  OUTPUT_DIRECTORY_INVALID: 'output-directory-invalid',
  OUTPUT_CONTENT_MISMATCH: 'output-content-mismatch',
  READBACK_INCOMPLETE: 'readback-incomplete',
  REPORT_MISSING: 'report-missing',
  REPORT_MISMATCH: 'report-mismatch',
  UNSUPPORTED_ARGUMENTS: 'unsupported-arguments',
});

export class E204Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E204Error';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) {
    throw new E204Error(code, message);
  }
}

export const sha256 = (value) => createHash('sha256')
  .update(value)
  .digest('hex');

export function lineCount(input) {
  if (input.length === 0) return 0;
  const text = Buffer.isBuffer(input) ? input.toString('latin1') : String(input);
  if (text.length === 0) return 0;
  const lines = text.split(/\r\n|\r|\n/u);
  return lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
}

export function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export const stableJson = (value) => `${JSON.stringify(
  canonicalize(value),
  null,
  2,
)}\n`;

export const round = (value, digits = 6) => {
  const scale = 10 ** digits;
  return Math.round((value + Number.EPSILON) * scale) / scale;
};

export const hex = (buffer) => Buffer.from(buffer).toString('hex');

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/u,
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/u,
  /\bsk-[A-Za-z0-9_-]{24,}\b/u,
  /\bpassword\s*[:=]\s*["'][^"']{6,}["']/iu,
]);

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(String(text))) {
      throw new E204Error(
        E204_ERROR_CODES.MODEL_INVARIANT,
        `${label} contains a secret-like pattern`,
      );
    }
  }
}

export const REPO_INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'client-binary',
    role: 'pinned original client binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4337664,
    lines: 31097,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'e198-report',
    role: 'inherited terrain UV and patch contract',
    path:
      'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-189-RR-06-RR-07-RR-02-E198-'
      + '地形UV与地图拼接原版链静态闭环.md',
    bytes: 33860,
    lines: 533,
    sha256:
      '73213260dc42cf15e7df6819db86d8827e4ecbc933bb5edb57c5fb85db89ecf2',
  }),
  Object.freeze({
    id: 'e198r-report',
    role: 'inherited Zone 299 material authority contract',
    path:
      'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-190-RR-06-RR-07-RR-02-E198R-'
      + 'Zone299原版材质配置与重建权威合同.md',
    bytes: 17523,
    lines: 337,
    sha256:
      'bd2415046590e615ae56f8f08533b36fc15b107b67eb9d11cd28376e20a82d3c',
  }),
  Object.freeze({
    id: 'e200-report',
    role: 'inherited 64-slot lifecycle and census report',
    path:
      'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-192-RR-06-RR-07-RR-02-E200-'
      + 'Zone299运行态槽位缓存对象与地图面合同静态收口.md',
    bytes: 29919,
    lines: 440,
    sha256:
      '33bc86bfe6149ac476bc4ba7a7511c4481cc20e5a5a301f97b24eb420854e453',
  }),
  Object.freeze({
    id: 'e202-report',
    role: 'inherited slot boundary and material runtime report',
    path:
      'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-194-RR-06-RR-07-RR-02-E202-'
      + 'Zone299父区遮蔽-64槽边缘归属与材质运行态合同.md',
    bytes: 11577,
    lines: 170,
    sha256:
      'b741c3c1b3aa3437edde6ac10eb18279a3eb03dbeb5b6048bcc7a5355d93c6ef',
  }),
]);

export const CLIENT_BINARY_PIN = REPO_INPUT_PINS[0];
export const DEFAULT_CLIENT_BINARY = process.env.GAYAX_E204_CLIENT_BINARY
  ? path.resolve(process.env.GAYAX_E204_CLIENT_BINARY)
  : path.join(REPO_ROOT, ...CLIENT_BINARY_PIN.path.split('/'));

const span = (
  id,
  name,
  role,
  startVa,
  endExclusiveVa,
  functionSha256,
) => Object.freeze({
  id,
  name,
  role,
  startVa,
  endExclusiveVa,
  bytes: endExclusiveVa - startVa,
  sha256: functionSha256,
});

export const EXPECTED_CLIENT_FUNCTION_SPANS = Object.freeze([
  span(
    'zone-allocation',
    'FUN_00578720',
    'zone initialization and 64-slot plus auxiliary allocation',
    0x00578720,
    0x00579363,
    '094eef6dcd5ff06f87d2e233d340bc0c3f8374676ae4b3d488d9ffa08014cd20',
  ),
  span(
    'slot-eviction',
    'FUN_00586160',
    'first-empty search, active skip and greatest-distance eviction',
    0x00586160,
    0x005862f5,
    'f5663a0aa7864c4fd38e23029371dc70ffd01810e1a4205b8e3b2ed142d070ae',
  ),
  span(
    'other-container-attach',
    'FUN_0057a0e0',
    'slot +0x04 container creation and zone attachment',
    0x0057a0e0,
    0x0057ac04,
    '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc',
  ),
  span(
    'neighborhood-activation',
    'FUN_0057b010',
    'two-pass 37-neighborhood slot selection and active rewrite',
    0x0057b010,
    0x0057b2e7,
    '4dac1b2a7fab6f5e03e14774d386a974bfdbc1f7debc527c7106b4480ff90f26',
  ),
  span(
    'chunk-field-and-scene-bind',
    'FUN_0057b520',
    '/h /w /f load, field-valid gate and main scene object binding',
    0x0057b520,
    0x0057b99d,
    '413309ea5bc8b45bd0d9e9294fff50b8aec524b54e0bf8cf4011188c5a4c43a1',
  ),
  span(
    'slot-cleanup',
    'FUN_0057dde0',
    'slot object, type list, grass and active cleanup with x/y retention',
    0x0057dde0,
    0x0057e1ec,
    '610c5d4d06e9ff4b155a471cd6fe6885be5ca94ea922be081c92fa3fa9741179',
  ),
  span(
    'terrain-mesh-dispatch',
    'FUN_0057fd30',
    'terrain group construction and runtime mode dispatch',
    0x0057fd30,
    0x00580c8d,
    'c10aa79dac2a28596fd0bc7293a786631d4d96de30943eebb89226e07ea97303',
  ),
  span(
    'full-65x65-mesh',
    'FUN_0057ee20',
    'full 65x65 terrain mesh builder',
    0x0057ee20,
    0x0057f246,
    '74b9986642e3efd2ea9e6639e9a7d06a5502373f80b380b33139d24d5ab878ac',
  ),
  span(
    'patch-8x8-mesh',
    'FUN_0057f290',
    '8x8 patch and 9x9 vertex terrain mesh builder',
    0x0057f290,
    0x0057f6bf,
    '336cca72f936d13a5e01959566666444fc324184b666782bd31fff66a33d0787',
  ),
  span(
    'base-png-loader',
    'FUN_0057e7f0',
    'base PNG terrain material loader',
    0x0057e7f0,
    0x0057ead0,
    '3b35a00c8895c1613a5e622113f2443d1d13533bfa0f4220c70b5d6dcfb8b7c3',
  ),
  span(
    'base-dds-loader',
    'FUN_0057ead0',
    'base DDS terrain material loader',
    0x0057ead0,
    0x0057eb96,
    'e58cef0e1c7e62c844a0c6f5f7c5363131b5af1821420e5d12a44e922d3d3927',
  ),
  span(
    'detail-dds-loader',
    'FUN_0057e650',
    'detail DDS terrain material loader',
    0x0057e650,
    0x0057e70c,
    '37f15e52c493ac711bc94300bba261a45e80724536fdb7e2c770f98aa2579f69',
  ),
  span(
    'height-bilinear-sampler',
    'FUN_00580ed0',
    '/h bilinear terrain sampler',
    0x00580ed0,
    0x0058108d,
    '891dcc9ee6927d80778d27c40479c357d1edd9269e26d22def61ea99c9c5d2ff',
  ),
  span(
    'height-nearest-sampler',
    'FUN_005810b0',
    '/h nearest-neighbor terrain sampler',
    0x005810b0,
    0x005811ef,
    'ee74712fb6071c47fb89b6779854fa30182f181b87406bf69585fbdb1355fa51',
  ),
  span(
    'water-bilinear-sampler',
    'FUN_00581680',
    '/w bilinear word sampler',
    0x00581680,
    0x00581843,
    'd2891cb1515eff5b585430940dd4b99b68cc259bb58bd05a5f1b090492d0f1cb',
  ),
  span(
    'field-bilinear-sampler',
    'FUN_00581480',
    '/f bilinear word sampler with +0x74ae validity gate',
    0x00581480,
    0x00581672,
    '03a81561aac7e25d04ee39550aea9b10d3d44f180cfc50ab3747f95e0c63988a',
  ),
  span(
    'tinfo-direct-sampler',
    'FUN_00584a30',
    'direct one-byte tinfo lookup at slot +0x2112',
    0x00584a30,
    0x00584b26,
    '00af0f05cbc186b5607da267a54cbabbf7261411ff3089ff6a9d132805f1ad4d',
  ),
  span(
    'material-tinfo-consumer',
    'FUN_00584b30',
    'tinfo cache, group/type projection and type-5 effect branch',
    0x00584b30,
    0x00584d5e,
    '76333b81ea058a5812e6d30f229ff584ad166ac16b2244ad89457dd1c9d94166',
  ),
  span(
    'object-attach-primary',
    'FUN_00582f90',
    'static object attachment into slot +0x04 container',
    0x00582f90,
    0x005831ff,
    '1540a22c7a408e2274a329e3cb73bc1db7c2431f28ecb85e124cac52d1591b07',
  ),
  span(
    'object-attach-secondary',
    'FUN_00583220',
    'secondary static object attachment into slot +0x04 container',
    0x00583220,
    0x005833f8,
    'cfa8528360586a1c4482c0d6b31c3d5b0312bd5ba08db4cb1edc7f752bfe280c',
  ),
  span(
    'kind-object-update',
    'FUN_0057cc70',
    'kind-keyed object update below zone +0xecac',
    0x0057cc70,
    0x0057cfa6,
    '33dced4578c43fe3439015095a7748fcac961717e93f4c493d7e076b1dfbf911',
  ),
  span(
    'grass-loader',
    'FUN_0057bd70',
    '/grass load, sampled terrain height and slot +0x32a0/+0x32a4 data',
    0x0057bd70,
    0x0057c4c1,
    '40845ac04d032158b64ff19d1cec6c018cade7c5ae27ce6d7a2462f6342160ed',
  ),
  span(
    'tob-dispatch',
    'FUN_0057cfb0',
    '.tob parser and type-10 versus pending-object dispatch',
    0x0057cfb0,
    0x0057d313,
    '9ef26a785fedefa73cb2c85e6460a44fd79f457520d2a380850d25479c19fb9f',
  ),
  span(
    'type10-update',
    'FUN_0057d540',
    'type-10 object record, color and +0x329c/+0x3254 update',
    0x0057d540,
    0x0057d78d,
    '96a4fa12d8a93f36ed943eab5b0f6bc9552627c9552619ee979e925a47ea1bd6',
  ),
  span(
    'wrapper-copy',
    'FUN_0057dcf0',
    'wrapper copy and zone-stage release helper',
    0x0057dcf0,
    0x0057dd3a,
    '7b7f09139e891e0d8f6eea23595562307882ea6cc493e6de8da630ada7db82a6',
  ),
  span(
    'fallback-material',
    'FUN_0057f6c0',
    'fallback terrain material wrapper path outside lg DDS',
    0x0057f6c0,
    0x0057f81f,
    '3aa2adbb004c16b2459747bc6fa223d36bf117165f7613b97c1cc879f1d9f94a',
  ),
  span(
    'height-derivative-query',
    'FUN_00581850',
    'terrain height query plus directional derivative helper',
    0x00581850,
    0x00581b91,
    'bbd297466b454426e67cc151cadeebaa6038b145c48db8d761bc0c7f1f795037',
  ),
  span(
    'wrapper-clone',
    'FUN_00580c90',
    'reference wrapper copy helper',
    0x00580c90,
    0x00580cf6,
    '50dc74b15bd0ddf32953466ce4fc40471b2ced42e49273a80cce379c51a3cfea',
  ),
  span(
    'zone-teardown-helper',
    'FUN_00579690',
    'zone teardown helper enumerating slot-owned resources',
    0x00579690,
    0x00579db2,
    '0a262f09b206ef39da13c3bdc0ce7bd9beb783350e4b71590c3dc6da4b1bb4de',
  ),
  span(
    'zone-aux-setup',
    'FUN_00579390',
    'zone supporting object setup retained by the function census',
    0x00579390,
    0x00579690,
    'eeaf3ea114738c28bcb31449070d241af54b4fb3d6f43e13d5bba4e12bf156da',
  ),
]);

export const EXPECTED_INSTRUCTION_ANCHORS = Object.freeze([
  Object.freeze({ id: 'alloc_slots_push', functionName: 'FUN_00578720', va: 0x0057881c, bytesHex: '68002c1d00', operation: 'PUSH 0x1d2c00' }),
  Object.freeze({ id: 'alloc_slots_base_store', functionName: 'FUN_00578720', va: 0x00578830, bytesHex: '89be14ff0000', operation: 'MOV dword ptr [ESI + 0xff14],EDI' }),
  Object.freeze({ id: 'alloc_slots_zero_count', functionName: 'FUN_00578720', va: 0x00578836, bytesHex: 'b9004b0700', operation: 'MOV ECX,0x74b00' }),
  Object.freeze({ id: 'alloc_aux_push', functionName: 'FUN_00578720', va: 0x0057883b, bytesHex: '68002a0300', operation: 'PUSH 0x32a00' }),
  Object.freeze({ id: 'alloc_aux_base_store', functionName: 'FUN_00578720', va: 0x00578849, bytesHex: '89be18ff0000', operation: 'MOV dword ptr [ESI + 0xff18],EDI' }),
  Object.freeze({ id: 'alloc_aux_zero_count', functionName: 'FUN_00578720', va: 0x00578851, bytesHex: 'b980ca0000', operation: 'MOV ECX,0xca80' }),
  Object.freeze({ id: 'evict_first_empty_scan', functionName: 'FUN_00586160', va: 0x005861b2, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'evict_member_skip', functionName: 'FUN_00586160', va: 0x005861dc, bytesHex: '80be9c32000001', operation: 'CMP byte ptr [ESI + 0x329c],0x1' }),
  Object.freeze({ id: 'evict_target_x_load', functionName: 'FUN_00586160', va: 0x005861e5, bytesHex: '8b44241c', operation: 'MOV EAX,dword ptr [ESP + 0x1c]' }),
  Object.freeze({ id: 'evict_slot_x_load', functionName: 'FUN_00586160', va: 0x005861eb, bytesHex: '668b0e', operation: 'MOV CX,word ptr [ESI]' }),
  Object.freeze({ id: 'evict_slot_y_load', functionName: 'FUN_00586160', va: 0x005861f2, bytesHex: '668b4602', operation: 'MOV AX,word ptr [ESI + 0x2]' }),
  Object.freeze({ id: 'evict_distance_compare', functionName: 'FUN_00586160', va: 0x00586202, bytesHex: '3bd0', operation: 'CMP EDX,EAX' }),
  Object.freeze({ id: 'evict_strict_greater_jnc', functionName: 'FUN_00586160', va: 0x00586204, bytesHex: '7319', operation: 'JNC 0x0058621f' }),
  Object.freeze({ id: 'evict_selected_x_zero', functionName: 'FUN_00586160', va: 0x00586258, bytesHex: '66837c3e0c00', operation: 'CMP word ptr [ESI + EDI*0x1 + 0xc],0x0' }),
  Object.freeze({ id: 'evict_main_remove_call', functionName: 'FUN_00586160', va: 0x0058626f, bytesHex: 'ff92a0000000', operation: 'CALL dword ptr [EDX + 0xa0]' }),
  Object.freeze({ id: 'evict_main_clear', functionName: 'FUN_00586160', va: 0x005862c0, bytesHex: 'c70600000000', operation: 'MOV dword ptr [ESI],0x0' }),
  Object.freeze({ id: 'evict_cleanup_call', functionName: 'FUN_00586160', va: 0x005862e4, bytesHex: 'e8f77affff', operation: 'CALL 0x0057dde0' }),
  Object.freeze({ id: 'b010_active_zero', functionName: 'FUN_0057b010', va: 0x0057b0a5, bytesHex: 'c68402a832000000', operation: 'MOV byte ptr [EDX + EAX*0x1 + 0x32a8],0x0' }),
  Object.freeze({ id: 'b010_active_one', functionName: 'FUN_0057b010', va: 0x0057b0af, bytesHex: 'c68402a832000001', operation: 'MOV byte ptr [EDX + EAX*0x1 + 0x32a8],0x1' }),
  Object.freeze({ id: 'b010_active_limit', functionName: 'FUN_0057b010', va: 0x0057b0bd, bytesHex: '3d002c1d00', operation: 'CMP EAX,0x1d2c00' }),
  Object.freeze({ id: 'b010_x_store', functionName: 'FUN_0057b010', va: 0x0057b1d6, bytesHex: '668954080c', operation: 'MOV word ptr [EAX + ECX*0x1 + 0xc],DX' }),
  Object.freeze({ id: 'b010_y_store', functionName: 'FUN_0057b010', va: 0x0057b208, bytesHex: '668954010e', operation: 'MOV word ptr [ECX + EAX*0x1 + 0xe],DX' }),
  Object.freeze({ id: 'b010_new_active', functionName: 'FUN_0057b010', va: 0x0057b22f, bytesHex: 'c68411a832000001', operation: 'MOV byte ptr [ECX + EDX*0x1 + 0x32a8],0x1' }),
  Object.freeze({ id: 'b010_reused_active', functionName: 'FUN_0057b010', va: 0x0057b26a, bytesHex: 'c68408a832000001', operation: 'MOV byte ptr [EAX + ECX*0x1 + 0x32a8],0x1' }),
  Object.freeze({ id: 'b010_final_active_one', functionName: 'FUN_0057b010', va: 0x0057b2bd, bytesHex: 'c68410a832000001', operation: 'MOV byte ptr [EAX + EDX*0x1 + 0x32a8],0x1' }),
  Object.freeze({ id: 'b010_final_active_zero', functionName: 'FUN_0057b010', va: 0x0057b2c7, bytesHex: 'c68410a832000000', operation: 'MOV byte ptr [EAX + EDX*0x1 + 0x32a8],0x0' }),
  Object.freeze({ id: 'a0e0_container_push', functionName: 'FUN_0057a0e0', va: 0x0057a9c7, bytesHex: '6804010000', operation: 'PUSH 0x104' }),
  Object.freeze({ id: 'a0e0_other_store', functionName: 'FUN_0057a0e0', va: 0x0057aa06, bytesHex: '893e', operation: 'MOV dword ptr [ESI],EDI' }),
  Object.freeze({ id: 'a0e0_zone_add', functionName: 'FUN_0057a0e0', va: 0x0057aa1e, bytesHex: 'ff929c000000', operation: 'CALL dword ptr [EDX + 0x9c]' }),
  Object.freeze({ id: 'a0e0_other_flag', functionName: 'FUN_0057a0e0', va: 0x0057aa2d, bytesHex: '80481410', operation: 'OR byte ptr [EAX + 0x14],0x10' }),
  Object.freeze({ id: 'b520_h_buffer', functionName: 'FUN_0057b520', va: 0x0057b56a, bytesHex: '8d7a10', operation: 'LEA EDI,[EDX + 0x10]' }),
  Object.freeze({ id: 'b520_h_magic_push', functionName: 'FUN_0057b520', va: 0x0057b56f, bytesHex: '6a68', operation: 'PUSH 0x68' }),
  Object.freeze({ id: 'b520_w_buffer', functionName: 'FUN_0057b520', va: 0x0057b5fc, bytesHex: '8dbaaa320000', operation: 'LEA EDI,[EDX + 0x32aa]' }),
  Object.freeze({ id: 'b520_w_magic_push', functionName: 'FUN_0057b520', va: 0x0057b604, bytesHex: '6a77', operation: 'PUSH 0x77' }),
  Object.freeze({ id: 'b520_f_buffer', functionName: 'FUN_0057b520', va: 0x0057b68b, bytesHex: '8dbaac530000', operation: 'LEA EDI,[EDX + 0x53ac]' }),
  Object.freeze({ id: 'b520_f_magic_push', functionName: 'FUN_0057b520', va: 0x0057b693, bytesHex: '6a66', operation: 'PUSH 0x66' }),
  Object.freeze({ id: 'b520_f_valid_mode1', functionName: 'FUN_0057b520', va: 0x0057b711, bytesHex: '889401ae740000', operation: 'MOV byte ptr [ECX + EAX*0x1 + 0x74ae],DL' }),
  Object.freeze({ id: 'b520_f_valid_mode0', functionName: 'FUN_0057b520', va: 0x0057b805, bytesHex: '88840aae740000', operation: 'MOV byte ptr [EDX + ECX*0x1 + 0x74ae],AL' }),
  Object.freeze({ id: 'b520_fd30_call', functionName: 'FUN_0057b520', va: 0x0057b858, bytesHex: 'e8d3440000', operation: 'CALL 0x0057fd30' }),
  Object.freeze({ id: 'b520_main_ref_load', functionName: 'FUN_0057b520', va: 0x0057b89e, bytesHex: '8b1b', operation: 'MOV EBX,dword ptr [EBX]' }),
  Object.freeze({ id: 'b520_main_store', functionName: 'FUN_0057b520', va: 0x0057b8a2, bytesHex: '891f', operation: 'MOV dword ptr [EDI],EBX' }),
  Object.freeze({ id: 'b520_zone_add', functionName: 'FUN_0057b520', va: 0x0057b8f7, bytesHex: 'ff979c000000', operation: 'CALL dword ptr [EDI + 0x9c]' }),
  Object.freeze({ id: 'b520_state3', functionName: 'FUN_0057b520', va: 0x0057b986, bytesHex: 'c78678ff000003000000', operation: 'MOV dword ptr [ESI + 0xff78],0x3' }),
  Object.freeze({ id: 'dde0_main_load', functionName: 'FUN_0057dde0', va: 0x0057de64, bytesHex: '8b0c38', operation: 'MOV ECX,dword ptr [EAX + EDI*0x1]' }),
  Object.freeze({ id: 'dde0_main_remove_call', functionName: 'FUN_0057dde0', va: 0x0057de7a, bytesHex: 'ff92a0000000', operation: 'CALL dword ptr [EDX + 0xa0]' }),
  Object.freeze({ id: 'dde0_main_clear', functionName: 'FUN_0057dde0', va: 0x0057decf, bytesHex: 'c7450000000000', operation: 'MOV dword ptr [EBP],0x0' }),
  Object.freeze({ id: 'dde0_other_check', functionName: 'FUN_0057dde0', va: 0x0057dee0, bytesHex: '833800', operation: 'CMP dword ptr [EAX],0x0' }),
  Object.freeze({ id: 'dde0_other_remove_call', functionName: 'FUN_0057dde0', va: 0x0057def6, bytesHex: 'ff92a0000000', operation: 'CALL dword ptr [EDX + 0xa0]' }),
  Object.freeze({ id: 'dde0_other_clear', functionName: 'FUN_0057dde0', va: 0x0057dfe0, bytesHex: 'c7450000000000', operation: 'MOV dword ptr [EBP],0x0' }),
  Object.freeze({ id: 'dde0_type_loop', functionName: 'FUN_0057dde0', va: 0x0057e009, bytesHex: '33c9', operation: 'XOR ECX,ECX' }),
  Object.freeze({ id: 'dde0_type_count_clear', functionName: 'FUN_0057dde0', va: 0x0057e03d, bytesHex: '899c179c320000', operation: 'MOV dword ptr [EDI + EDX*0x1 + 0x329c],EBX' }),
  Object.freeze({ id: 'dde0_third_load', functionName: 'FUN_0057dde0', va: 0x0057e04a, bytesHex: '8b4c0708', operation: 'MOV ECX,dword ptr [EDI + EAX*0x1 + 0x8]' }),
  Object.freeze({ id: 'dde0_third_remove_call', functionName: 'FUN_0057dde0', va: 0x0057e063, bytesHex: 'ff92a0000000', operation: 'CALL dword ptr [EDX + 0xa0]' }),
  Object.freeze({ id: 'dde0_third_clear', functionName: 'FUN_0057dde0', va: 0x0057e0bf, bytesHex: '895d00', operation: 'MOV dword ptr [EBP],EBX' }),
  Object.freeze({ id: 'dde0_grass_free_call', functionName: 'FUN_0057dde0', va: 0x0057e19d, bytesHex: 'e8de770100', operation: 'CALL 0x00595980' }),
  Object.freeze({ id: 'dde0_grass_array_clear', functionName: 'FUN_0057dde0', va: 0x0057e1ad, bytesHex: '898417a4320000', operation: 'MOV dword ptr [EDI + EDX*0x1 + 0x32a4],EAX' }),
  Object.freeze({ id: 'dde0_grass_count_clear', functionName: 'FUN_0057dde0', va: 0x0057e1ba, bytesHex: '89840fa0320000', operation: 'MOV dword ptr [EDI + ECX*0x1 + 0x32a0],EAX' }),
  Object.freeze({ id: 'dde0_active_clear_grass', functionName: 'FUN_0057dde0', va: 0x0057e1c7, bytesHex: '888417a8320000', operation: 'MOV byte ptr [EDI + EDX*0x1 + 0x32a8],AL' }),
  Object.freeze({ id: 'dde0_active_clear_no_grass', functionName: 'FUN_0057dde0', va: 0x0057e1dc, bytesHex: 'c68407a832000000', operation: 'MOV byte ptr [EDI + EAX*0x1 + 0x32a8],0x0' }),
  Object.freeze({ id: 'fd30_group_push', functionName: 'FUN_0057fd30', va: 0x0057fd3a, bytesHex: '684c010000', operation: 'PUSH 0x14c' }),
  Object.freeze({ id: 'fd30_container_push', functionName: 'FUN_0057fd30', va: 0x0057fd63, bytesHex: '6804010000', operation: 'PUSH 0x104' }),
  Object.freeze({ id: 'fd30_layer_load', functionName: 'FUN_0057fd30', va: 0x0057fdb5, bytesHex: '8b80b4020000', operation: 'MOV EAX,dword ptr [EAX + 0x2b4]' }),
  Object.freeze({ id: 'fd30_mode_read', functionName: 'FUN_0057fd30', va: 0x0057fdc5, bytesHex: 'a0196a8000', operation: 'MOV AL,[0x00806a19]' }),
  Object.freeze({ id: 'fd30_mode_zero_jump', functionName: 'FUN_0057fd30', va: 0x0057fdd0, bytesHex: '0f8494030000', operation: 'JZ 0x0058016a' }),
  Object.freeze({ id: 'fd30_mode_read_post', functionName: 'FUN_0057fd30', va: 0x0058023f, bytesHex: 'a0196a8000', operation: 'MOV AL,[0x00806a19]' }),
  Object.freeze({ id: 'fd30_mode_zero_post', functionName: 'FUN_0057fd30', va: 0x00580246, bytesHex: '0f84b1030000', operation: 'JZ 0x005805fd' }),
  Object.freeze({ id: 'fd30_patch_f290_call', functionName: 'FUN_0057fd30', va: 0x00580282, bytesHex: 'e809f0ffff', operation: 'CALL 0x0057f290' }),
  Object.freeze({ id: 'fd30_full_ee20_call', functionName: 'FUN_0057fd30', va: 0x0058061f, bytesHex: 'e8fce7ffff', operation: 'CALL 0x0057ee20' }),
  Object.freeze({ id: 'fd30_mode_read_lighting', functionName: 'FUN_0057fd30', va: 0x005809d5, bytesHex: 'a0196a8000', operation: 'MOV AL,[0x00806a19]' }),
  Object.freeze({ id: 'fd30_lighting_f820_call', functionName: 'FUN_0057fd30', va: 0x005809fb, bytesHex: 'e820eeffff', operation: 'CALL 0x0057f820' }),
  Object.freeze({ id: 'fd30_base_png_e7f0_call', functionName: 'FUN_0057fd30', va: 0x00580a69, bytesHex: 'e882ddffff', operation: 'CALL 0x0057e7f0' }),
  Object.freeze({ id: 'fd30_x_origin_mul', functionName: 'FUN_0057fd30', va: 0x00580b6b, bytesHex: 'd80d90e96600', operation: 'FMUL float ptr [0x0066e990]' }),
  Object.freeze({ id: 'fd30_ground_push', functionName: 'FUN_0057fd30', va: 0x00580b91, bytesHex: '687c8d8000', operation: 'PUSH 0x808d7c' }),
  Object.freeze({ id: 'fd30_y_origin_mul', functionName: 'FUN_0057fd30', va: 0x00580b96, bytesHex: 'd80d90e96600', operation: 'FMUL float ptr [0x0066e990]' }),
  Object.freeze({ id: 'fd30_mode_read_cleanup', functionName: 'FUN_0057fd30', va: 0x00580bb7, bytesHex: 'a0196a8000', operation: 'MOV AL,[0x00806a19]' }),
  Object.freeze({ id: 'f820_layer_load', functionName: 'FUN_0057f820', va: 0x0057f841, bytesHex: '8b80b4020000', operation: 'MOV EAX,dword ptr [EAX + 0x2b4]' }),
  Object.freeze({ id: 'f820_layer5_cmp', functionName: 'FUN_0057f820', va: 0x0057f847, bytesHex: '83f805', operation: 'CMP EAX,0x5' }),
  Object.freeze({ id: 'h_bi_slot_base', functionName: 'FUN_00580ed0', va: 0x00580f2a, bytesHex: '8bbf14ff0000', operation: 'MOV EDI,dword ptr [EDI + 0xff14]' }),
  Object.freeze({ id: 'h_bi_ptr', functionName: 'FUN_00580ed0', va: 0x00580f34, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'h_bi_x', functionName: 'FUN_00580ed0', va: 0x00580f39, bytesHex: '6639590c', operation: 'CMP word ptr [ECX + 0xc],BX' }),
  Object.freeze({ id: 'h_bi_y', functionName: 'FUN_00580ed0', va: 0x00580f3f, bytesHex: '6639410e', operation: 'CMP word ptr [ECX + 0xe],AX' }),
  Object.freeze({ id: 'h_bi_stride', functionName: 'FUN_00580ed0', va: 0x00580f46, bytesHex: '81c1b0740000', operation: 'ADD ECX,0x74b0' }),
  Object.freeze({ id: 'h_bi_limit', functionName: 'FUN_00580ed0', va: 0x00580f4c, bytesHex: '83fe40', operation: 'CMP ESI,0x40' }),
  Object.freeze({ id: 'h_near_slot_base', functionName: 'FUN_005810b0', va: 0x00581116, bytesHex: '8b9b14ff0000', operation: 'MOV EBX,dword ptr [EBX + 0xff14]' }),
  Object.freeze({ id: 'h_near_ptr', functionName: 'FUN_005810b0', va: 0x00581120, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'h_near_x', functionName: 'FUN_005810b0', va: 0x00581125, bytesHex: '6639790c', operation: 'CMP word ptr [ECX + 0xc],DI' }),
  Object.freeze({ id: 'h_near_y', functionName: 'FUN_005810b0', va: 0x0058112b, bytesHex: '6639410e', operation: 'CMP word ptr [ECX + 0xe],AX' }),
  Object.freeze({ id: 'h_near_stride', functionName: 'FUN_005810b0', va: 0x00581132, bytesHex: '81c1b0740000', operation: 'ADD ECX,0x74b0' }),
  Object.freeze({ id: 'h_near_limit', functionName: 'FUN_005810b0', va: 0x00581138, bytesHex: '83fe40', operation: 'CMP ESI,0x40' }),
  Object.freeze({ id: 'h_near_read', functionName: 'FUN_005810b0', va: 0x005811d8, bytesHex: '668b4c4310', operation: 'MOV CX,word ptr [EBX + EAX*0x2 + 0x10]' }),
  Object.freeze({ id: 'f_bi_slot_base', functionName: 'FUN_00581480', va: 0x005814d9, bytesHex: '8bbf14ff0000', operation: 'MOV EDI,dword ptr [EDI + 0xff14]' }),
  Object.freeze({ id: 'f_bi_ptr', functionName: 'FUN_00581480', va: 0x005814e3, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'f_bi_x', functionName: 'FUN_00581480', va: 0x005814e8, bytesHex: '6639690c', operation: 'CMP word ptr [ECX + 0xc],BP' }),
  Object.freeze({ id: 'f_bi_y', functionName: 'FUN_00581480', va: 0x005814ee, bytesHex: '6639410e', operation: 'CMP word ptr [ECX + 0xe],AX' }),
  Object.freeze({ id: 'f_bi_stride', functionName: 'FUN_00581480', va: 0x005814f5, bytesHex: '81c1b0740000', operation: 'ADD ECX,0x74b0' }),
  Object.freeze({ id: 'f_bi_limit', functionName: 'FUN_00581480', va: 0x005814fb, bytesHex: '83fe40', operation: 'CMP ESI,0x40' }),
  Object.freeze({ id: 'f_bi_gate_load', functionName: 'FUN_00581480', va: 0x0058153b, bytesHex: '8a9439ae740000', operation: 'MOV DL,byte ptr [ECX + EDI*0x1 + 0x74ae]' }),
  Object.freeze({ id: 'f_bi_gate_jump', functionName: 'FUN_00581480', va: 0x00581544, bytesHex: '7510', operation: 'JNZ 0x00581556' }),
  Object.freeze({ id: 'f_bi_read', functionName: 'FUN_00581480', va: 0x005815e2, bytesHex: '668b8c47ac530000', operation: 'MOV CX,word ptr [EDI + EAX*0x2 + 0x53ac]' }),
  Object.freeze({ id: 'w_bi_slot_base', functionName: 'FUN_00581680', va: 0x005816da, bytesHex: '8bbf14ff0000', operation: 'MOV EDI,dword ptr [EDI + 0xff14]' }),
  Object.freeze({ id: 'w_bi_ptr', functionName: 'FUN_00581680', va: 0x005816e4, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'w_bi_x', functionName: 'FUN_00581680', va: 0x005816e9, bytesHex: '6639590c', operation: 'CMP word ptr [ECX + 0xc],BX' }),
  Object.freeze({ id: 'w_bi_y', functionName: 'FUN_00581680', va: 0x005816ef, bytesHex: '6639410e', operation: 'CMP word ptr [ECX + 0xe],AX' }),
  Object.freeze({ id: 'w_bi_stride', functionName: 'FUN_00581680', va: 0x005816f6, bytesHex: '81c1b0740000', operation: 'ADD ECX,0x74b0' }),
  Object.freeze({ id: 'w_bi_limit', functionName: 'FUN_00581680', va: 0x005816fc, bytesHex: '83fe40', operation: 'CMP ESI,0x40' }),
  Object.freeze({ id: 'w_bi_read', functionName: 'FUN_00581680', va: 0x005817b3, bytesHex: '668b8c47aa320000', operation: 'MOV CX,word ptr [EDI + EAX*0x2 + 0x32aa]' }),
  Object.freeze({ id: 'tinfo_direct_slot_base', functionName: 'FUN_00584a30', va: 0x00584a6b, bytesHex: '8b9b14ff0000', operation: 'MOV EBX,dword ptr [EBX + 0xff14]' }),
  Object.freeze({ id: 'tinfo_direct_ptr', functionName: 'FUN_00584a30', va: 0x00584a7a, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'tinfo_direct_x', functionName: 'FUN_00584a30', va: 0x00584a7f, bytesHex: '6639790c', operation: 'CMP word ptr [ECX + 0xc],DI' }),
  Object.freeze({ id: 'tinfo_direct_y', functionName: 'FUN_00584a30', va: 0x00584a85, bytesHex: '6639410e', operation: 'CMP word ptr [ECX + 0xe],AX' }),
  Object.freeze({ id: 'tinfo_direct_stride', functionName: 'FUN_00584a30', va: 0x00584a8c, bytesHex: '81c1b0740000', operation: 'ADD ECX,0x74b0' }),
  Object.freeze({ id: 'tinfo_direct_limit', functionName: 'FUN_00584a30', va: 0x00584a92, bytesHex: '83fe40', operation: 'CMP ESI,0x40' }),
  Object.freeze({ id: 'tinfo_direct_read', functionName: 'FUN_00584a30', va: 0x00584b17, bytesHex: '660fb6841a12210000', operation: 'MOVZX AX,byte ptr [EDX + EBX*0x1 + 0x2112]' }),
  Object.freeze({ id: 'material_slot_base', functionName: 'FUN_00584b30', va: 0x00584b7c, bytesHex: '8b9d14ff0000', operation: 'MOV EBX,dword ptr [EBP + 0xff14]' }),
  Object.freeze({ id: 'material_ptr', functionName: 'FUN_00584b30', va: 0x00584b8b, bytesHex: '833900', operation: 'CMP dword ptr [ECX],0x0' }),
  Object.freeze({ id: 'material_x', functionName: 'FUN_00584b30', va: 0x00584b90, bytesHex: '6639790c', operation: 'CMP word ptr [ECX + 0xc],DI' }),
  Object.freeze({ id: 'material_y', functionName: 'FUN_00584b30', va: 0x00584b96, bytesHex: '6639410e', operation: 'CMP word ptr [ECX + 0xe],AX' }),
  Object.freeze({ id: 'material_stride', functionName: 'FUN_00584b30', va: 0x00584b9d, bytesHex: '81c1b0740000', operation: 'ADD ECX,0x74b0' }),
  Object.freeze({ id: 'material_limit', functionName: 'FUN_00584b30', va: 0x00584ba3, bytesHex: '83fe40', operation: 'CMP ESI,0x40' }),
  Object.freeze({ id: 'material_read', functionName: 'FUN_00584b30', va: 0x00584c26, bytesHex: '660fb6841812210000', operation: 'MOVZX AX,byte ptr [EAX + EBX*0x1 + 0x2112]' }),
  Object.freeze({ id: 'material_cache_load', functionName: 'FUN_00584b30', va: 0x00584c2f, bytesHex: '8b8d84ff0000', operation: 'MOV ECX,dword ptr [EBP + 0xff84]' }),
  Object.freeze({ id: 'material_cache_cmp', functionName: 'FUN_00584b30', va: 0x00584c3e, bytesHex: '3bc1', operation: 'CMP EAX,ECX' }),
  Object.freeze({ id: 'material_group_shift', functionName: 'FUN_00584b30', va: 0x00584c44, bytesHex: 'c1ee03', operation: 'SHR ESI,0x3' }),
  Object.freeze({ id: 'material_raw_cache', functionName: 'FUN_00584b30', va: 0x00584c49, bytesHex: '898584ff0000', operation: 'MOV dword ptr [EBP + 0xff84],EAX' }),
  Object.freeze({ id: 'material_group_mask', functionName: 'FUN_00584b30', va: 0x00584c55, bytesHex: '83e607', operation: 'AND ESI,0x7' }),
  Object.freeze({ id: 'material_type_mask', functionName: 'FUN_00584b30', va: 0x00584c58, bytesHex: '83e707', operation: 'AND EDI,0x7' }),
  Object.freeze({ id: 'material_scene_present', functionName: 'FUN_00584b30', va: 0x00584c68, bytesHex: '8b8dfc5d0000', operation: 'MOV ECX,dword ptr [EBP + 0x5dfc]' }),
  Object.freeze({ id: 'material_type_cache', functionName: 'FUN_00584b30', va: 0x00584c72, bytesHex: '39bd8cff0000', operation: 'CMP dword ptr [EBP + 0xff8c],EDI' }),
  Object.freeze({ id: 'material_type5_cmp', functionName: 'FUN_00584b30', va: 0x00584c7a, bytesHex: '6683ff05', operation: 'CMP DI,0x5' }),
  Object.freeze({ id: 'material_object_scan', functionName: 'FUN_00584b30', va: 0x00584c88, bytesHex: '66833a35', operation: 'CMP word ptr [EDX],0x35' }),
  Object.freeze({ id: 'material_object_limit', functionName: 'FUN_00584b30', va: 0x00584c92, bytesHex: '83f803', operation: 'CMP EAX,0x3' }),
  Object.freeze({ id: 'material_distance_push', functionName: 'FUN_00584b30', va: 0x00584c9f, bytesHex: '680000a040', operation: 'PUSH 0x40a00000' }),
  Object.freeze({ id: 'material_code4_push', functionName: 'FUN_00584b30', va: 0x00584ca5, bytesHex: '6a04', operation: 'PUSH 0x4' }),
  Object.freeze({ id: 'material_code3_push', functionName: 'FUN_00584b30', va: 0x00584cac, bytesHex: '6a03', operation: 'PUSH 0x3' }),
  Object.freeze({ id: 'material_type35_push', functionName: 'FUN_00584b30', va: 0x00584cae, bytesHex: '6a35', operation: 'PUSH 0x35' }),
  Object.freeze({ id: 'material_effect_call', functionName: 'FUN_00584b30', va: 0x00584cb0, bytesHex: 'e81ba2f2ff', operation: 'CALL 0x004aeed0' }),
  Object.freeze({ id: 'material_type_store', functionName: 'FUN_00584b30', va: 0x00584cb5, bytesHex: '89bd8cff0000', operation: 'MOV dword ptr [EBP + 0xff8c],EDI' }),
  Object.freeze({ id: 'material_group_store', functionName: 'FUN_00584b30', va: 0x00584cbb, bytesHex: '89b588ff0000', operation: 'MOV dword ptr [EBP + 0xff88],ESI' }),
  Object.freeze({ id: 'mode_init_read_818938', functionName: 'FUN_00506bb0', va: 0x00506bb0, bytesHex: 'a038898100', operation: 'MOV AL,[0x00818938]' }),
  Object.freeze({ id: 'mode_init_config60_zero', functionName: 'FUN_00506bb0', va: 0x00506bbc, bytesHex: 'c7466000000000', operation: 'MOV dword ptr [ESI + 0x60],0x0' }),
  Object.freeze({ id: 'mode_init_scale_false', functionName: 'FUN_00506bb0', va: 0x00506bc3, bytesHex: '6800007a46', operation: 'PUSH 0x467a0000' }),
  Object.freeze({ id: 'mode_init_scale_true', functionName: 'FUN_00506bb0', va: 0x00506bca, bytesHex: '6800409c46', operation: 'PUSH 0x469c4000' }),
  Object.freeze({ id: 'mode_init_read_818937', functionName: 'FUN_00506bb0', va: 0x00506bd4, bytesHex: 'a037898100', operation: 'MOV AL,[0x00818937]' }),
  Object.freeze({ id: 'mode_init_config5c_zero', functionName: 'FUN_00506bb0', va: 0x00506be0, bytesHex: 'c7465c00000000', operation: 'MOV dword ptr [ESI + 0x5c],0x0' }),
  Object.freeze({ id: 'mode_setup_read_818937', functionName: 'FUN_005683d0', va: 0x005683e6, bytesHex: 'a037898100', operation: 'MOV AL,[0x00818937]' }),
  Object.freeze({ id: 'mode_setup_write_806a18_true', functionName: 'FUN_005683d0', va: 0x005683f2, bytesHex: 'a2186a8000', operation: 'MOV [0x00806a18],AL' }),
  Object.freeze({ id: 'mode_setup_write_806a18_false', functionName: 'FUN_005683d0', va: 0x005683fb, bytesHex: 'a2186a8000', operation: 'MOV [0x00806a18],AL' }),
  Object.freeze({ id: 'mode_setup_write_8c0e90', functionName: 'FUN_005683d0', va: 0x00568402, bytesHex: 'a2900e8c00', operation: 'MOV [0x008c0e90],AL' }),
  Object.freeze({ id: 'mode_setup_read_818938', functionName: 'FUN_005683d0', va: 0x00568415, bytesHex: '8a1538898100', operation: 'MOV DL,[0x00818938]' }),
  Object.freeze({ id: 'mode_setup_write_806a19_guarded', functionName: 'FUN_005683d0', va: 0x00568422, bytesHex: '880d196a8000', operation: 'MOV [0x00806a19],CL' }),
  Object.freeze({ id: 'mode_setup_write_806a19_direct', functionName: 'FUN_005683d0', va: 0x0056842a, bytesHex: 'a2196a8000', operation: 'MOV [0x00806a19],DL' }),
]);

export const EXPECTED_STRING_ANCHORS = Object.freeze([
  Object.freeze({ id: 'chunk-field-raw-path', value: '/zone/%03d/%c%04d%04d.raw', va: 0x00808b4c, codeRefSites: Object.freeze([0x0057b587]) }),
  Object.freeze({ id: 'detail-data-path', value: 'Data/zone/detail/%03d.dds', va: 0x00808c08, codeRefSites: Object.freeze([0x0057e697]) }),
  Object.freeze({ id: 'detail-zone-path', value: '/textures/zone/detailmap/%03d.dds', va: 0x00808c24, codeRefSites: Object.freeze([0x0057e670]) }),
  Object.freeze({ id: 'base-png-data-path', value: 'Data/zone/map/base%03d.png', va: 0x00808c8c, codeRefSites: Object.freeze([0x0057e882]) }),
  Object.freeze({ id: 'base-png-zone-path', value: '/textures/zone/map/base%03d.png', va: 0x00808ca8, codeRefSites: Object.freeze([0x0057e82d]) }),
  Object.freeze({ id: 'base-dds-data-path', value: 'Data/zone/map/base%03d.dds', va: 0x00808cc8, codeRefSites: Object.freeze([0x0057eb41]) }),
  Object.freeze({ id: 'base-dds-zone-path', value: '/textures/zone/map/base%03d.dds', va: 0x00808ce4, codeRefSites: Object.freeze([0x0057eb01]) }),
  Object.freeze({ id: 'lighting-data-path', value: 'Data/zone/map/lg%03d.dds', va: 0x00808d04, codeRefSites: Object.freeze([0x0057f8d1]) }),
  Object.freeze({ id: 'lighting-zone-path', value: '/textures/zone/map/lg%03d.dds', va: 0x00808d20, codeRefSites: Object.freeze([0x0057f876]) }),
  Object.freeze({ id: 'lay-data-path', value: 'Data/zone/%03d/lay%04d%04d.raw', va: 0x00808d40, codeRefSites: Object.freeze([0x0057fc4b]) }),
  Object.freeze({ id: 'lay-zone-path', value: '/zone/%03d/lay%04d%04d.raw', va: 0x00808d60, codeRefSites: Object.freeze([0x0057fbf8]) }),
  Object.freeze({ id: 'ground-name', value: 'ground', va: 0x00808d7c, codeRefSites: Object.freeze([0x00580b92]) }),
  Object.freeze({ id: 'high-data-path', value: 'Data/zone/high.dds', va: 0x008085b4, codeRefSites: Object.freeze([0x00578d2a]) }),
  Object.freeze({ id: 'high-zone-path', value: '/zone/detail/high.dds', va: 0x008085c8, codeRefSites: Object.freeze([0x00578ce7]) }),
]);

export const EXPECTED_VTABLE_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'terrain-group-vtable',
    va: 0x0067c728,
    bytesHex:
      'd0c7590070d3590030cc590010ce590040d85a0000cf590010cf590080cf5900',
    meaning: '0x14c-byte terrain group vtable for FUN_0059c760',
  }),
  Object.freeze({
    id: 'terrain-container-vtable',
    va: 0x0067c5b8,
    bytesHex:
      '508c59004051420030a4590070a8590090a85900e0aa590050ab590060ac5900',
    meaning: '0x104-byte terrain container vtable for FUN_00598bb0',
  }),
  Object.freeze({
    id: 'terrain-mesh-vtable',
    va: 0x0067c8c0,
    bytesHex:
      'c05b5b0060115a00700e5a00e00e5a00f00e5a00e05e5b00000f5a00100f5a00',
    meaning: '0x4c-byte mesh allocation vtable for FUN_005a0990',
  }),
]);

export const EXPECTED_CONSTANT_ANCHORS = Object.freeze([
  Object.freeze({ id: 'tile-world-size', va: 0x0066ec74, bytesHex: '00401c43', float32: 156.25, meaning: 'client tile world size' }),
  Object.freeze({ id: 'world-scale-and-height-bias', va: 0x0066e990, bytesHex: '00401c46', float32: 10000, meaning: 'client chunk size and height bias' }),
  Object.freeze({ id: 'uv0-zone-scale', va: 0x0067c28c, bytesHex: 'cdcccc3a', float32: Math.fround(1 / 640), meaning: 'UV0 inverse 640-zone-tile span' }),
  Object.freeze({ id: 'height-mean-inverse', va: 0x0067c290, bytesHex: '052f7839', float32: Math.fround(1 / 4225), meaning: '65x65 height mean inverse' }),
  Object.freeze({ id: 'uv1-tile-scale', va: 0x0067c294, bytesHex: '0000003e', float32: 0.125, meaning: 'UV1 local tile scale' }),
  Object.freeze({ id: 'uv1-vertex-step', va: 0x0066eda0, bytesHex: '00000041', float32: 8, meaning: 'UV1 patch tile step before 1/64 scale' }),
  Object.freeze({ id: 'uv1-one-over-64', va: 0x0067c22c, bytesHex: '0000803c', float32: 0.015625, meaning: 'UV1 1/64 complement scale' }),
]);

export const SLOT_COUNT = 64;
export const SLOT_STRIDE = 0x74b0;
export const SLOT_TABLE_BYTES = 0x1d2c00;
export const AUX_STRIDE = 0xca8;
export const AUX_TABLE_BYTES = 0x32a00;
export const PATCH_SEEDS = Object.freeze([0, 8, 16, 24, 32, 40, 48, 56]);

export const EXPECTED_INHERITED_UV_PROBES = Object.freeze({
  horizontalChunkSeam: Object.freeze({
    leftZoneTile: Object.freeze({ x: 256, y: 147 }),
    rightZoneTile: Object.freeze({ x: 256, y: 147 }),
    uv0Continuous: true,
    leftUv1: Object.freeze({ u: 8, v: 2.375 }),
    rightUv1: Object.freeze({ u: 0, v: 2.375 }),
  }),
  verticalChunkSeam: Object.freeze({
    topZoneTile: Object.freeze({ x: 471, y: 192 }),
    bottomZoneTile: Object.freeze({ x: 471, y: 192 }),
    uv0Continuous: true,
    topUv1: Object.freeze({ u: 2.875, v: 8 }),
    bottomUv1: Object.freeze({ u: 2.875, v: 0 }),
  }),
  patchOverlap: Object.freeze({
    firstUv0: Object.freeze({ u: 0.0375, v: 0.05 }),
    secondUv0: Object.freeze({ u: 0.0375, v: 0.05 }),
    firstUv1: Object.freeze({ u: 3, v: 4 }),
    secondUv1: Object.freeze({ u: 3, v: 4 }),
    uv0Equal: true,
    uv1Equal: true,
  }),
  gridProbe: Object.freeze({
    index: 1134,
    world: Object.freeze({ x: 4531.25, y: 2656.25 }),
    uv0: Object.freeze({ u: 0.0453125, v: 0.0265625 }),
  }),
  counts: Object.freeze({
    singleChunkVertices: 4225,
    singleZoneComposedVertices: 422500,
    uniqueZoneVertices: 410881,
    seamOverlapWrites: 11619,
  }),
});

export const SLOT_FIELDS = Object.freeze([
  Object.freeze({ name: 'mainPointer', offset: 0x00, width: 4, provenUse: 'primary scene object pointer and non-null filter' }),
  Object.freeze({ name: 'otherContainer', offset: 0x04, width: 4, provenUse: 'secondary 0x104 container and cleanup root' }),
  Object.freeze({ name: 'thirdObject', offset: 0x08, width: 4, provenUse: 'cleanup-only in observed static evidence; writer open' }),
  Object.freeze({ name: 'chunkX', offset: 0x0c, width: 2, provenUse: 'uint16 slot coordinate retained by cleanup' }),
  Object.freeze({ name: 'chunkY', offset: 0x0e, width: 2, provenUse: 'uint16 slot coordinate retained by cleanup' }),
  Object.freeze({ name: 'heightBuffer', offset: 0x10, width: 0x2102, provenUse: '8450-byte /h field = 65x65 uint16 samples' }),
  Object.freeze({ name: 'tinfoLookupBase', offset: 0x2112, width: null, provenUse: 'byte lookup base for /t material classification' }),
  Object.freeze({ name: 'trackedTypeArray', offset: 0x3254, width: null, provenUse: 'type-10 type bytes, cleared by count' }),
  Object.freeze({ name: 'trackedTypeCount', offset: 0x329c, width: 4, provenUse: 'type-10 count cleared by cleanup' }),
  Object.freeze({ name: 'grassCount', offset: 0x32a0, width: 4, provenUse: 'grass record count, cleared by cleanup' }),
  Object.freeze({ name: 'grassArray', offset: 0x32a4, width: 4, provenUse: 'grass record array stride 0x94, freed by cleanup' }),
  Object.freeze({ name: 'activeMembership', offset: 0x32a8, width: 1, provenUse: 'allocation/retention membership, not proven draw gate' }),
  Object.freeze({ name: 'waterBuffer', offset: 0x32aa, width: 0x2102, provenUse: '8450-byte /w field = 65x65 uint16 samples' }),
  Object.freeze({ name: 'fieldBuffer', offset: 0x53ac, width: 0x2102, provenUse: '8450-byte /f field = 65x65 uint16 samples' }),
  Object.freeze({ name: 'fieldValid', offset: 0x74ae, width: 1, provenUse: 'byte validity gate read by /f sampler' }),
]);

export const TERRAIN_SAMPLERS = Object.freeze([
  Object.freeze({ id: 'h-bilinear', functionName: 'FUN_00580ed0', field: '/h', bufferOffset: 0x10, interpolation: 'bilinear', elementType: 'uint16', gate: null, activeRead: false }),
  Object.freeze({ id: 'h-nearest', functionName: 'FUN_005810b0', field: '/h', bufferOffset: 0x10, interpolation: 'nearest', elementType: 'uint16', gate: null, activeRead: false }),
  Object.freeze({ id: 'w-bilinear', functionName: 'FUN_00581680', field: '/w', bufferOffset: 0x32aa, interpolation: 'bilinear', elementType: 'uint16', gate: null, activeRead: false }),
  Object.freeze({ id: 'f-bilinear', functionName: 'FUN_00581480', field: '/f', bufferOffset: 0x53ac, interpolation: 'bilinear', elementType: 'uint16', gate: '+0x74ae', activeRead: false }),
  Object.freeze({ id: 'tinfo-direct', functionName: 'FUN_00584a30', field: '/t', bufferOffset: 0x2112, interpolation: 'exact-byte', elementType: 'uint8', gate: null, activeRead: false }),
  Object.freeze({ id: 'material-tinfo', functionName: 'FUN_00584b30', field: '/t', bufferOffset: 0x2112, interpolation: 'exact-byte', elementType: 'uint8', gate: null, activeRead: false }),
]);

export const ACTIVE_DISPLACEMENT_PATTERN = 'a8320000';
export const ACTIVE_EFFECTIVE_PATTERN = '9c320000';
export const ACTIVE_LIFECYCLE_SCANS = Object.freeze([
  Object.freeze({
    functionName: 'FUN_0057b010',
    role: 'neighborhood activation rewrites',
    patternHex: ACTIVE_DISPLACEMENT_PATTERN,
    expectedSites: Object.freeze([
      0x0057b0a8,
      0x0057b0b2,
      0x0057b232,
      0x0057b26d,
      0x0057b2c0,
      0x0057b2ca,
    ]),
  }),
  Object.freeze({
    functionName: 'FUN_0057dde0',
    role: 'cleanup active clears',
    patternHex: ACTIVE_DISPLACEMENT_PATTERN,
    expectedSites: Object.freeze([0x0057e1ca, 0x0057e1df]),
  }),
  Object.freeze({
    functionName: 'FUN_00586160',
    role: 'eviction active skip via ESI=slotBase+0x0c and +0x329c',
    patternHex: ACTIVE_EFFECTIVE_PATTERN,
    expectedSites: Object.freeze([0x005861de]),
  }),
]);
export const ACTIVE_ABSENT_FUNCTIONS = Object.freeze([
  'FUN_00580ed0',
  'FUN_005810b0',
  'FUN_00581680',
  'FUN_00581480',
  'FUN_00584a30',
  'FUN_00584b30',
  'FUN_0057fd30',
  'FUN_0057ee20',
  'FUN_0057f290',
]);

export const ASSERTION_IDS = Object.freeze([
  'E204-A01-input-pins-byte-exact',
  'E204-A02-client-pe32-image-base',
  'E204-A03-thirty-function-spans-byte-exact',
  'E204-A04-instruction-anchors-byte-exact',
  'E204-A05-resource-strings-and-code-ref-sites',
  'E204-A06-vtable-and-constant-anchors',
  'E204-A07-64-slot-allocation-and-field-layout',
  'E204-A08-eviction-first-empty-active-skip-and-slot0-edge',
  'E204-A09-neighborhood-and-cleanup-active-sites',
  'E204-A10-main-other-third-lifecycle-contract',
  'E204-A11-grass-cleanup-and-coordinate-retention',
  'E204-A12-active-not-direct-terrain-or-material-gate',
  'E204-A13-terrain-mode-separate-from-terrain-layer',
  'E204-A14-resource-path-consumer-bindings',
  'E204-A15-sampler-fields-interpolation-and-f-valid-gate',
  'E204-A16-tinfo-projection-and-type5-effect-branch',
  'E204-A17-inherited-e198-uv-patch-model-probes',
  'E204-A18-residuals-explicit-without-runtime-overclaim',
]);

export function artifactIdentity(logicalPath, buffer) {
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(buffer),
    sha256: sha256(buffer),
  };
}

function modelError(message) {
  throw new E204Error(E204_ERROR_CODES.MODEL_INVARIANT, message);
}

function uint16(value, label) {
  const numeric = Number(value);
  requireCondition(
    Number.isInteger(numeric) && numeric >= 0 && numeric <= 0xffff,
    E204_ERROR_CODES.MODEL_INVARIANT,
    `${label} must be uint16, got ${value}`,
  );
  return numeric;
}

export function slotOffset(index) {
  requireCondition(
    Number.isInteger(index) && index >= 0 && index < SLOT_COUNT,
    E204_ERROR_CODES.MODEL_INVARIANT,
    `slot index must be 0..63, got ${index}`,
  );
  return index * SLOT_STRIDE;
}

export function squaredCoordinateDistance(slotX, slotY, targetX, targetY) {
  const dx = uint16(slotX, 'slotX') - uint16(targetX, 'targetX');
  const dy = uint16(slotY, 'slotY') - uint16(targetY, 'targetY');
  return ((Math.imul(dx, dx) + Math.imul(dy, dy)) >>> 0);
}

function defaultSlots() {
  return Array.from({ length: SLOT_COUNT }, () => ({
    mainPointer: 0,
    otherContainer: 0,
    thirdObject: 0,
    x: 0,
    y: 0,
    active: 0,
  }));
}

function normalizeSlots(slots) {
  requireCondition(
    Array.isArray(slots) && slots.length === SLOT_COUNT,
    E204_ERROR_CODES.MODEL_INVARIANT,
    `expected ${SLOT_COUNT} slots`,
  );
  return slots.map((slot, index) => ({
    mainPointer: slot.mainPointer ?? 0,
    otherContainer: slot.otherContainer ?? 0,
    thirdObject: slot.thirdObject ?? 0,
    x: uint16(slot.x ?? 0, `slots[${index}].x`),
    y: uint16(slot.y ?? 0, `slots[${index}].y`),
    active: (slot.active ?? 0) & 0xff,
  }));
}

export function selectEvictionSlot(slots, targetX, targetY) {
  const normalized = normalizeSlots(slots);
  const tx = uint16(targetX, 'targetX');
  const ty = uint16(targetY, 'targetY');
  const slot0Distance = squaredCoordinateDistance(
    normalized[0].x,
    normalized[0].y,
    tx,
    ty,
  );
  for (let index = 0; index < SLOT_COUNT; index += 1) {
    if (normalized[index].mainPointer === 0) {
      return {
        index,
        selection: 'first-empty',
        distance: squaredCoordinateDistance(
          normalized[index].x,
          normalized[index].y,
          tx,
          ty,
        ),
        slot0Fallback: false,
        selectedActive: normalized[index].active === 1,
      };
    }
  }
  let selectedIndex = 0;
  let bestDistance = slot0Distance;
  for (let index = 0; index < SLOT_COUNT; index += 1) {
    if (normalized[index].active === 1) continue;
    const candidateDistance = squaredCoordinateDistance(
      normalized[index].x,
      normalized[index].y,
      tx,
      ty,
    );
    if (candidateDistance > bestDistance) {
      selectedIndex = index;
      bestDistance = candidateDistance;
    }
  }
  return {
    index: selectedIndex,
    selection: 'greatest-inactive-distance',
    distance: bestDistance,
    slot0Fallback: selectedIndex === 0,
    selectedActive: normalized[selectedIndex].active === 1,
  };
}

export function cleanupActionForSelection(slot) {
  const mainPointer = slot?.mainPointer ?? 0;
  const x = uint16(slot?.x ?? 0, 'slot.x');
  if (mainPointer === 0) {
    return {
      action: 'none',
      invokeDde0: false,
      movesPendingIndexToReady: false,
      mainReleasePath: 'none',
      removesMain: false,
      removesOtherContainer: false,
      removesThirdObject: false,
      clearsActive: false,
      clearMainPointer: false,
      retainXy: true,
    };
  }
  if (x === 0) {
    return {
      action: 'evict-main-only',
      invokeDde0: false,
      movesPendingIndexToReady: false,
      mainReleasePath: 'FUN_00586160-zone+0xc-vtable+0xa0',
      removesMain: true,
      removesOtherContainer: false,
      removesThirdObject: false,
      clearsActive: false,
      clearMainPointer: true,
      retainXy: true,
    };
  }
  return {
    action: 'dde0-cleanup',
    invokeDde0: true,
    movesPendingIndexToReady: true,
    mainReleasePath: 'FUN_0057dde0-zone+0x4-vtable+0xa0',
    removesMain: true,
    removesOtherContainer: true,
    removesThirdObject: true,
    clearsActive: true,
    clearMainPointer: true,
    retainXy: true,
  };
}

export function matchesSlotConsumer(slot, targetX, targetY) {
  return (slot?.mainPointer ?? 0) !== 0
    && uint16(slot?.x ?? 0, 'slot.x') === uint16(targetX, 'targetX')
    && uint16(slot?.y ?? 0, 'slot.y') === uint16(targetY, 'targetY');
}

export function projectTinfo(rawByte) {
  requireCondition(
    Number.isInteger(rawByte) && rawByte >= 0 && rawByte <= 0xff,
    E204_ERROR_CODES.MODEL_INVARIANT,
    `tinfo byte must be 0..255, got ${rawByte}`,
  );
  return {
    raw: rawByte,
    materialGroup: (rawByte >>> 3) & 0x7,
    terrainType: rawByte & 0x7,
  };
}

export function evaluateMaterialEffect({
  previousType,
  tinfoByte,
  scenePresent,
  sceneHasType35,
}) {
  const projected = projectTinfo(tinfoByte);
  if (!scenePresent) {
    return {
      projection: projected,
      called: false,
      reason: 'scene-absent',
      objectType: 0x35,
      code: null,
      distance: null,
    };
  }
  if (previousType === projected.terrainType) {
    return {
      projection: projected,
      called: false,
      reason: 'type-unchanged',
      objectType: 0x35,
      code: null,
      distance: null,
    };
  }
  if (projected.terrainType === 5) {
    return {
      projection: projected,
      called: true,
      reason: 'water-type-5',
      objectType: 0x35,
      code: 3,
      distance: 0,
    };
  }
  if (!sceneHasType35) {
    return {
      projection: projected,
      called: false,
      reason: 'scene-type-35-absent',
      objectType: 0x35,
      code: null,
      distance: null,
    };
  }
  return {
    projection: projected,
    called: true,
    reason: 'non-water-with-scene-type-35',
    objectType: 0x35,
    code: 4,
    distance: 5,
  };
}

export function determineTerrainMeshMode({ modeFlag, terrainLayer }) {
  const patchMode = Number(modeFlag) !== 0;
  const layer = Number(terrainLayer);
  requireCondition(
    Number.isInteger(layer) && layer >= 0,
    E204_ERROR_CODES.MODEL_INVARIANT,
    `terrainLayer must be a non-negative integer, got ${terrainLayer}`,
  );
  const heightSource = {
    kind: '65x65-row-major',
    verticesPerAxis: 65,
    vertexCount: 65 * 65,
    indexFormula: 'localY*65+localX',
  };
  if (!patchMode) {
    return {
      runtimeModeFlag: 0,
      terrainLayer: layer,
      geometry: {
        kind: '65x65-single-mesh',
        tilesPerAxis: 64,
        heightSource,
        builder: 'FUN_0057ee20',
      },
      textureProfile: {
        base: {
          loader: 'FUN_0057e7f0',
          format: 'png',
          path: 'Data/zone/map/base%03d.png',
        },
        layeredDds: false,
        layerMask: null,
        detail: null,
        lighting: null,
      },
    };
  }
  return {
    runtimeModeFlag: 1,
    terrainLayer: layer,
    geometry: {
      kind: '8x8-patch-grid',
      patchesPerAxis: 8,
      patchCount: 64,
      tilesPerPatch: 8,
      verticesPerPatchAxis: 9,
      verticesPerPatch: 81,
      patchSeeds: [...PATCH_SEEDS],
      heightSource,
      heightWindowIndexFormula:
        '(patchTileY+patchLocalY)*65+(patchTileX+patchLocalX)',
      heightWindowPerPatch: 9 * 9,
      builder: 'FUN_0057f290',
    },
    textureProfile: {
      base: {
        loader: 'FUN_0057ead0',
        format: 'dds',
        path: 'Data/zone/map/base%03d.dds',
      },
      layeredDds: true,
      layerMask: {
        loader: 'FUN_0057fbd0',
        format: 'raw',
        path: 'Data/zone/%03d/lay%04d%04d.raw',
        lowNibbleOnly: true,
      },
      detail: {
        loader: 'FUN_0057e650',
        format: 'dds',
        paths: [
          'Data/zone/detail/%03d.dds',
          '/textures/zone/detailmap/%03d.dds',
        ],
        assemblyContext:
          'patch-mode material assembly; exact multi-stage consumer state '
          + 'remains D3D8-runtime-open',
      },
      lighting: {
        functionName: 'FUN_0057f820',
        terrainLayerField: 'config+0x2b4',
        layer5Format: 'dds',
        layer5Path: 'Data/zone/map/lg%03d.dds',
        nonLayer5Fallback: 'FUN_0057f6c0',
      },
    },
  };
}

export function computeTerrainUV({
  localChunkX,
  localChunkY,
  localTileX,
  localTileY,
  vertexFractionX = 0,
  vertexFractionY = 0,
}) {
  for (const [label, value] of Object.entries({
    localChunkX,
    localChunkY,
    localTileX,
    localTileY,
    vertexFractionX,
    vertexFractionY,
  })) {
    requireCondition(
      Number.isFinite(value),
      E204_ERROR_CODES.MODEL_INVARIANT,
      `${label} must be finite`,
    );
  }
  const tileX = localTileX + vertexFractionX;
  const tileY = localTileY + vertexFractionY;
  const zoneTileX = localChunkX * 64 + tileX;
  const zoneTileY = localChunkY * 64 + tileY;
  return {
    zoneTileX,
    zoneTileY,
    localTileX: tileX,
    localTileY: tileY,
    uv0: {
      u: zoneTileX / 640,
      v: zoneTileY / 640,
    },
    uv1: {
      u: tileX * 0.125,
      v: tileY * 0.125,
    },
  };
}

export function computeHeightIndex(localX, localY) {
  requireCondition(
    Number.isInteger(localX)
      && Number.isInteger(localY)
      && localX >= 0
      && localX <= 64
      && localY >= 0
      && localY <= 64,
    E204_ERROR_CODES.MODEL_INVARIANT,
    `65x65 height coordinate out of range: (${localX},${localY})`,
  );
  return localY * 65 + localX;
}

export function computeTileWorld(tileX, tileY) {
  return {
    x: tileX * 156.25,
    y: tileY * 156.25,
  };
}

export function buildInheritedUvProbes() {
  const horizontalA = computeTerrainUV({
    localChunkX: 3,
    localChunkY: 2,
    localTileX: 64,
    localTileY: 19,
  });
  const horizontalB = computeTerrainUV({
    localChunkX: 4,
    localChunkY: 2,
    localTileX: 0,
    localTileY: 19,
  });
  const verticalA = computeTerrainUV({
    localChunkX: 7,
    localChunkY: 2,
    localTileX: 23,
    localTileY: 64,
  });
  const verticalB = computeTerrainUV({
    localChunkX: 7,
    localChunkY: 3,
    localTileX: 23,
    localTileY: 0,
  });
  const patchA = computeTerrainUV({
    localChunkX: 0,
    localChunkY: 0,
    localTileX: 16 + 8,
    localTileY: 24 + 8,
  });
  const patchB = computeTerrainUV({
    localChunkX: 0,
    localChunkY: 0,
    localTileX: 24,
    localTileY: 32,
  });
  const grid = computeTerrainUV({
    localChunkX: 0,
    localChunkY: 0,
    localTileX: 29,
    localTileY: 17,
  });
  return {
    horizontalChunkSeam: {
      leftZoneTile: {
        x: horizontalA.zoneTileX,
        y: horizontalA.zoneTileY,
      },
      rightZoneTile: {
        x: horizontalB.zoneTileX,
        y: horizontalB.zoneTileY,
      },
      uv0Continuous: horizontalA.uv0.u === horizontalB.uv0.u
        && horizontalA.uv0.v === horizontalB.uv0.v,
      leftUv1: horizontalA.uv1,
      rightUv1: horizontalB.uv1,
    },
    verticalChunkSeam: {
      topZoneTile: {
        x: verticalA.zoneTileX,
        y: verticalA.zoneTileY,
      },
      bottomZoneTile: {
        x: verticalB.zoneTileX,
        y: verticalB.zoneTileY,
      },
      uv0Continuous: verticalA.uv0.u === verticalB.uv0.u
        && verticalA.uv0.v === verticalB.uv0.v,
      topUv1: verticalA.uv1,
      bottomUv1: verticalB.uv1,
    },
    patchOverlap: {
      firstUv0: patchA.uv0,
      secondUv0: patchB.uv0,
      firstUv1: patchA.uv1,
      secondUv1: patchB.uv1,
      uv0Equal: patchA.uv0.u === patchB.uv0.u
        && patchA.uv0.v === patchB.uv0.v,
      uv1Equal: patchA.uv1.u === patchB.uv1.u
        && patchA.uv1.v === patchB.uv1.v,
    },
    gridProbe: {
      index: computeHeightIndex(29, 17),
      world: computeTileWorld(29, 17),
      uv0: grid.uv0,
    },
    counts: {
      singleChunkVertices: 65 * 65,
      singleZoneComposedVertices: 100 * 65 * 65,
      uniqueZoneVertices: 641 * 641,
      seamOverlapWrites: 100 * 65 * 65 - 641 * 641,
    },
  };
}

export function makeDefaultSlots() {
  return defaultSlots();
}

export function decodeFloat32Hex(rawLittleEndianHex) {
  requireCondition(
    /^[0-9a-f]{8}$/iu.test(rawLittleEndianHex),
    E204_ERROR_CODES.MODEL_INVARIANT,
    `expected 8 hex digits, got ${rawLittleEndianHex}`,
  );
  const buffer = Buffer.from(rawLittleEndianHex, 'hex');
  return buffer.readFloatLE(0);
}

const vaHex = (value) => `0x${Number(value).toString(16).padStart(8, '0')}`;

function readPinnedFiles(
  rootDirectory = REPO_ROOT,
  clientBinaryPath = DEFAULT_CLIENT_BINARY,
) {
  const resolvedRoot = path.resolve(rootDirectory);
  const pins = [];
  const buffers = {};
  for (const pin of REPO_INPUT_PINS) {
    const absolutePath = pin.id === 'client-binary'
      ? path.resolve(clientBinaryPath)
      : path.join(resolvedRoot, ...pin.path.split('/'));
    requireCondition(
      fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile(),
      E204_ERROR_CODES.INPUT_MISSING,
      `${pin.id}: ${absolutePath}`,
    );
    const buffer = fs.readFileSync(absolutePath);
    const identity = artifactIdentity(pin.path, buffer);
    requireCondition(
      identity.bytes === pin.bytes
        && identity.lines === pin.lines
        && identity.sha256 === pin.sha256,
      E204_ERROR_CODES.INPUT_PIN_MISMATCH,
      `${pin.id} drifted: expected ${pin.bytes}/${pin.lines}/${pin.sha256}; `
        + `got ${identity.bytes}/${identity.lines}/${identity.sha256}`,
    );
    pins.push({
      id: pin.id,
      role: pin.role,
      ...identity,
      matched: true,
    });
    buffers[pin.id] = buffer;
  }
  return { pins, buffers };
}

export function verifyPinnedFiles(
  rootDirectory = REPO_ROOT,
  clientBinaryPath = DEFAULT_CLIENT_BINARY,
) {
  return readPinnedFiles(rootDirectory, clientBinaryPath).pins;
}

export function parsePe(buffer) {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length > 0x100,
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'client binary is truncated',
  );
  requireCondition(
    buffer.toString('ascii', 0, 2) === 'MZ',
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'MZ signature missing',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset >= 0x40 && peOffset + 0xf8 <= buffer.length,
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE offset out of range',
  );
  requireCondition(
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\u0000\u0000',
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE signature missing',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  requireCondition(
    sectionCount > 0 && optionalSize >= 0x60,
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `invalid PE header counts: sections=${sectionCount} optional=${optionalSize}`,
  );
  const magic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  requireCondition(
    machine === 0x014c && magic === 0x010b,
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `expected PE32/i386, got machine=0x${machine.toString(16)} `
      + `magic=0x${magic.toString(16)}`,
  );
  requireCondition(
    imageBase === CLIENT_IMAGE_BASE,
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    `expected image base ${vaHex(CLIENT_IMAGE_BASE)}, got ${vaHex(imageBase)}`,
  );
  const sectionTable = optionalOffset + optionalSize;
  requireCondition(
    sectionTable + sectionCount * 40 <= buffer.length,
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'PE section table out of range',
  );
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTable + index * 40;
    const section = {
      name: buffer
        .subarray(offset, offset + 8)
        .toString('ascii')
        .replace(/\u0000.*$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    };
    requireCondition(
      section.rawSize > 0
        && section.rawOffset + section.rawSize <= buffer.length,
      E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `section ${section.name} exceeds binary`,
    );
    sections.push(section);
  }
  const vaToOffset = (va) => {
    const relative = Number(va) - imageBase;
    const section = sections.find((candidate) => (
      relative >= candidate.virtualAddress
      && relative < candidate.virtualAddress + candidate.rawSize
    ));
    requireCondition(
      Boolean(section),
      E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `client VA ${vaHex(va)} is outside raw sections`,
    );
    return section.rawOffset + relative - section.virtualAddress;
  };
  const offsetToVa = (offset) => {
    const section = sections.find((candidate) => (
      offset >= candidate.rawOffset
      && offset < candidate.rawOffset + candidate.rawSize
    ));
    requireCondition(
      Boolean(section),
      E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `client offset 0x${Number(offset).toString(16)} is outside raw sections`,
    );
    return imageBase
      + section.virtualAddress
      + offset
      - section.rawOffset;
  };
  return {
    format: 'PE32/i386',
    imageBase,
    peOffset,
    sectionCount,
    sections,
    vaToOffset,
    offsetToVa,
  };
}

function analyzeSpans(image, expectedSpans) {
  return expectedSpans.map((expectedSpan) => {
    const offset = image.vaToOffset(expectedSpan.startVa);
    const endOffset = image.vaToOffset(expectedSpan.endExclusiveVa - 1) + 1;
    requireCondition(
      endOffset - offset === expectedSpan.bytes
        && endOffset <= image.buffer.length,
      E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${expectedSpan.name} span has non-contiguous or invalid raw range`,
    );
    const slice = image.buffer.subarray(offset, endOffset);
    const actualSha256 = sha256(slice);
    return {
      ...expectedSpan,
      offset: `0x${offset.toString(16)}`,
      actualSha256,
      matched: slice.length === expectedSpan.bytes
        && actualSha256 === expectedSpan.sha256,
    };
  });
}

function spanContaining(spans, va) {
  return spans.find((candidate) => (
    Number(va) >= candidate.startVa
    && Number(va) < candidate.endExclusiveVa
  )) ?? null;
}

function analyzeInstructionAnchors(image, spans, expectedAnchors) {
  return expectedAnchors.map((anchor) => {
    const offset = image.vaToOffset(anchor.va);
    const bytes = anchor.bytesHex.length / 2;
    const actualBytesHex = hex(
      image.buffer.subarray(offset, offset + bytes),
    );
    const enclosingSpan = spanContaining(spans, anchor.va);
    const functionPinned = Boolean(enclosingSpan);
    const functionMatched = functionPinned
      ? enclosingSpan.name === anchor.functionName
      : null;
    return {
      id: anchor.id,
      functionName: anchor.functionName,
      va: vaHex(anchor.va),
      vaValue: anchor.va,
      offset: `0x${offset.toString(16)}`,
      bytes,
      bytesHex: actualBytesHex,
      expectedBytesHex: anchor.bytesHex,
      operation: anchor.operation,
      enclosingFunctionName: enclosingSpan?.name ?? null,
      functionPinned,
      functionMatched,
      matched: actualBytesHex === anchor.bytesHex
        && (!functionPinned || functionMatched === true),
    };
  });
}

function analyzeStringAnchors(image, spans, expectedAnchors) {
  return expectedAnchors.map((anchor) => {
    const offset = image.vaToOffset(anchor.va);
    let nullIndex = -1;
    const limit = Math.min(512, image.buffer.length - offset);
    for (let index = 0; index < limit; index += 1) {
      if (image.buffer[offset + index] === 0) {
        nullIndex = index;
        break;
      }
    }
    requireCondition(
      nullIndex >= 0,
      E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${anchor.id}: null-terminated string not found within 512 bytes`,
    );
    const bytes = image.buffer.subarray(offset, offset + nullIndex + 1);
    const actualValue = bytes.subarray(0, nullIndex).toString('latin1');
    const codeRefSites = anchor.codeRefSites.map((siteVa) => {
      const siteOffset = image.vaToOffset(siteVa);
      const immediate = image.buffer.subarray(siteOffset, siteOffset + 4);
      const targetVa = image.buffer.readUInt32LE(siteOffset);
      return {
        siteVa: vaHex(siteVa),
        siteVaValue: siteVa,
        offset: `0x${siteOffset.toString(16)}`,
        bytesHex: hex(immediate),
        targetVa: vaHex(targetVa),
        targetVaValue: targetVa,
        enclosingFunctionName: spanContaining(spans, siteVa)?.name ?? null,
        matched: targetVa === anchor.va,
      };
    });
    return {
      id: anchor.id,
      va: vaHex(anchor.va),
      vaValue: anchor.va,
      expectedValue: anchor.value,
      actualValue,
      bytes: bytes.length,
      bytesHex: hex(bytes),
      codeRefSites,
      matched: actualValue === anchor.value
        && codeRefSites.every((site) => site.matched),
    };
  });
}

function analyzeDataAnchors(image, expectedAnchors, constants = false) {
  return expectedAnchors.map((anchor) => {
    const offset = image.vaToOffset(anchor.va);
    const bytes = anchor.bytesHex.length / 2;
    const slice = image.buffer.subarray(offset, offset + bytes);
    const actualBytesHex = hex(slice);
    const dwords = [];
    for (let cursor = 0; cursor + 4 <= slice.length; cursor += 4) {
      dwords.push(vaHex(slice.readUInt32LE(cursor)));
    }
    const record = {
      id: anchor.id,
      va: vaHex(anchor.va),
      vaValue: anchor.va,
      offset: `0x${offset.toString(16)}`,
      bytes,
      bytesHex: actualBytesHex,
      expectedBytesHex: anchor.bytesHex,
      dwords,
      meaning: anchor.meaning,
      matched: actualBytesHex === anchor.bytesHex,
    };
    if (constants) {
      const float32 = slice.readFloatLE(0);
      record.float32 = float32;
      record.expectedFloat32 = anchor.float32;
      record.float32Matched = Object.is(
        Math.fround(float32),
        Math.fround(anchor.float32),
      );
    }
    return record;
  });
}

function scanPatternInSpan(image, span, patternHex) {
  const startOffset = image.vaToOffset(span.startVa);
  const endOffset = image.vaToOffset(span.endExclusiveVa - 1) + 1;
  const slice = image.buffer.subarray(startOffset, endOffset);
  const needle = Buffer.from(patternHex, 'hex');
  const sites = [];
  let cursor = 0;
  while (cursor <= slice.length - needle.length) {
    const found = slice.indexOf(needle, cursor);
    if (found < 0) break;
    sites.push(image.offsetToVa(startOffset + found));
    cursor = found + 1;
  }
  return sites;
}

function scanPatternGlobally(image, patternHex) {
  const needle = Buffer.from(patternHex, 'hex');
  const sites = [];
  let cursor = 0;
  while (cursor <= image.buffer.length - needle.length) {
    const found = image.buffer.indexOf(needle, cursor);
    if (found < 0) break;
    sites.push(image.offsetToVa(found));
    cursor = found + 1;
  }
  return sites;
}

function numericArraysEqual(left, right) {
  return left.length === right.length
    && left.every((value, index) => value === right[index]);
}

function analyzeActiveLifecycle(image, spans) {
  const spansByName = new Map(spans.map((span) => [span.name, span]));
  const scans = ACTIVE_LIFECYCLE_SCANS.map((scan) => {
    const span = spansByName.get(scan.functionName);
    requireCondition(
      Boolean(span),
      E204_ERROR_CODES.MODEL_INVARIANT,
      `${scan.functionName} referenced by ACTIVE_LIFECYCLE_SCANS lacks a pin`,
    );
    const actualSites = scanPatternInSpan(image, span, scan.patternHex);
    return {
      functionName: scan.functionName,
      role: scan.role,
      patternHex: scan.patternHex,
      expectedSites: [...scan.expectedSites],
      actualSites,
      expectedSiteHex: scan.expectedSites.map(vaHex),
      actualSiteHex: actualSites.map(vaHex),
      addressSemantics:
        'raw displacement bytes inside the instruction; not the '
        + 'instruction-start VA',
      matched: numericArraysEqual(actualSites, scan.expectedSites),
    };
  });
  const expectedDirectSites = scans
    .filter((scan) => scan.patternHex === ACTIVE_DISPLACEMENT_PATTERN)
    .flatMap((scan) => scan.expectedSites)
    .sort((left, right) => left - right);
  const globalDirectSites = scanPatternGlobally(
    image,
    ACTIVE_DISPLACEMENT_PATTERN,
  ).sort((left, right) => left - right);
  const absentFunctions = ACTIVE_ABSENT_FUNCTIONS.map((functionName) => {
    const span = spansByName.get(functionName);
    requireCondition(
      Boolean(span),
      E204_ERROR_CODES.MODEL_INVARIANT,
      `${functionName} referenced by ACTIVE_ABSENT_FUNCTIONS lacks a pin`,
    );
    const sites = scanPatternInSpan(
      image,
      span,
      ACTIVE_DISPLACEMENT_PATTERN,
    );
    return {
      functionName,
      patternHex: ACTIVE_DISPLACEMENT_PATTERN,
      actualSites: sites,
      actualSiteHex: sites.map(vaHex),
      absent: sites.length === 0,
      matched: sites.length === 0,
    };
  });
  return {
    directPattern: ACTIVE_DISPLACEMENT_PATTERN,
    effectiveEvictionPattern: ACTIVE_EFFECTIVE_PATTERN,
    addressSemantics:
      'Scan sites are raw displacement-byte addresses. Instruction anchors '
      + 'use instruction-start VAs; for example active-zero displacement '
      + '0x0057b0a8 belongs to instruction anchor 0x0057b0a5.',
    scans,
    globalDirectScan: {
      patternHex: ACTIVE_DISPLACEMENT_PATTERN,
      expectedSites: expectedDirectSites,
      expectedSiteHex: expectedDirectSites.map(vaHex),
      actualSites: globalDirectSites,
      actualSiteHex: globalDirectSites.map(vaHex),
      matched: numericArraysEqual(globalDirectSites, expectedDirectSites),
    },
    absentFunctions,
  };
}

export function analyzeClientBinary(buffer) {
  const image = parsePe(buffer);
  image.buffer = buffer;
  const spans = analyzeSpans(image, EXPECTED_CLIENT_FUNCTION_SPANS);
  const anchors = analyzeInstructionAnchors(
    image,
    spans,
    EXPECTED_INSTRUCTION_ANCHORS,
  );
  const strings = analyzeStringAnchors(
    image,
    spans,
    EXPECTED_STRING_ANCHORS,
  );
  const vtables = analyzeDataAnchors(
    image,
    EXPECTED_VTABLE_ANCHORS,
    false,
  );
  const constants = analyzeDataAnchors(
    image,
    EXPECTED_CONSTANT_ANCHORS,
    true,
  );
  const activeLifecycle = analyzeActiveLifecycle(image, spans);
  return {
    byteLength: buffer.length,
    format: image.format,
    imageBase: image.imageBase,
    peOffset: image.peOffset,
    sectionCount: image.sectionCount,
    sections: image.sections.map((section) => ({
      name: section.name,
      virtualSize: section.virtualSize,
      virtualAddress: section.virtualAddress,
      rawSize: section.rawSize,
      rawOffset: section.rawOffset,
    })),
    spanCount: spans.length,
    anchorCount: anchors.length,
    stringCount: strings.length,
    vtableCount: vtables.length,
    constantCount: constants.length,
    spans,
    anchors,
    strings,
    vtables,
    constants,
    activeLifecycle,
  };
}

export function analyzeSlotModel() {
  const empty = makeDefaultSlots();
  const firstEmptyEmptyTable = selectEvictionSlot(empty, 100, 200);

  const sparse = makeDefaultSlots();
  for (let index = 0; index <= 17; index += 1) {
    sparse[index].mainPointer = 1;
    sparse[index].x = index;
    sparse[index].y = 10;
  }
  sparse[17].mainPointer = 0;
  sparse[17].active = 1;
  const firstEmptyIgnoresActive = selectEvictionSlot(sparse, 400, 500);

  const slot0Fallback = makeDefaultSlots();
  for (const slot of slot0Fallback) {
    slot.mainPointer = 1;
    slot.x = 1;
    slot.y = 1;
  }
  slot0Fallback[0].x = 10;
  slot0Fallback[0].y = 10;
  slot0Fallback[0].active = 1;
  const fullTableSlot0ActiveFallback = selectEvictionSlot(
    slot0Fallback,
    0,
    0,
  );

  const tieKeepsSlot0 = makeDefaultSlots();
  for (const slot of tieKeepsSlot0) {
    slot.mainPointer = 1;
    slot.x = 1;
    slot.y = 0;
  }
  tieKeepsSlot0[0].x = 10;
  tieKeepsSlot0[0].y = 0;
  tieKeepsSlot0[0].active = 1;
  tieKeepsSlot0[20].x = 0;
  tieKeepsSlot0[20].y = 10;
  const fullTableTieKeepsSlot0 = selectEvictionSlot(tieKeepsSlot0, 0, 0);

  const farInactive = makeDefaultSlots();
  for (const slot of farInactive) {
    slot.mainPointer = 1;
    slot.x = 1;
    slot.y = 0;
  }
  farInactive[0].x = 10;
  farInactive[0].y = 0;
  farInactive[0].active = 1;
  farInactive[20].x = 0;
  farInactive[20].y = 10;
  farInactive[40].x = 200;
  farInactive[40].y = 0;
  const fullTableGreatestInactive = selectEvictionSlot(
    farInactive,
    0,
    0,
  );

  const cleanupCases = {
    empty: cleanupActionForSelection({
      mainPointer: 0,
      x: 5,
      y: 6,
    }),
    mainAtXZero: cleanupActionForSelection({
      mainPointer: 0x1000,
      x: 0,
      y: 7,
    }),
    mainAtNonZeroX: cleanupActionForSelection({
      mainPointer: 0x1000,
      x: 7,
      y: 0,
    }),
  };

  const consumerCases = {
    activeZeroMatches: matchesSlotConsumer(
      { mainPointer: 1, x: 41, y: 99, active: 0 },
      41,
      99,
    ),
    activeOneMatches: matchesSlotConsumer(
      { mainPointer: 1, x: 41, y: 99, active: 1 },
      41,
      99,
    ),
    pointerZeroFails: matchesSlotConsumer(
      { mainPointer: 0, x: 41, y: 99, active: 1 },
      41,
      99,
    ),
    coordinateMismatchFails: matchesSlotConsumer(
      { mainPointer: 1, x: 41, y: 98, active: 1 },
      41,
      99,
    ),
  };

  const terrainModes = {
    fullLayer5: determineTerrainMeshMode({
      modeFlag: 0,
      terrainLayer: 5,
    }),
    fullLayer0: determineTerrainMeshMode({
      modeFlag: 0,
      terrainLayer: 0,
    }),
    patchLayer5: determineTerrainMeshMode({
      modeFlag: 1,
      terrainLayer: 5,
    }),
    patchLayer0: determineTerrainMeshMode({
      modeFlag: 1,
      terrainLayer: 0,
    }),
  };

  const tinfoProjections = [0, 5, 7, 42, 45, 128, 255].map(projectTinfo);
  const materialEffects = {
    sceneAbsent: evaluateMaterialEffect({
      previousType: 0,
      tinfoByte: 5,
      scenePresent: false,
      sceneHasType35: true,
    }),
    unchangedNonWater: evaluateMaterialEffect({
      previousType: 2,
      tinfoByte: 2,
      scenePresent: true,
      sceneHasType35: true,
    }),
    unchangedWater: evaluateMaterialEffect({
      previousType: 5,
      tinfoByte: 0x2d,
      scenePresent: true,
      sceneHasType35: false,
    }),
    waterType5: evaluateMaterialEffect({
      previousType: 2,
      tinfoByte: 0x2d,
      scenePresent: true,
      sceneHasType35: false,
    }),
    nonWaterWithSceneType35: evaluateMaterialEffect({
      previousType: 5,
      tinfoByte: 0x1e,
      scenePresent: true,
      sceneHasType35: true,
    }),
    nonWaterWithoutSceneType35: evaluateMaterialEffect({
      previousType: 5,
      tinfoByte: 0x1e,
      scenePresent: true,
      sceneHasType35: false,
    }),
  };

  const layout = {
    slotCount: SLOT_COUNT,
    slotStride: SLOT_STRIDE,
    slotTableBytes: SLOT_TABLE_BYTES,
    auxStride: AUX_STRIDE,
    auxTableBytes: AUX_TABLE_BYTES,
    fields: SLOT_FIELDS,
    invariants: {
      slotCountTimesStride: SLOT_COUNT * SLOT_STRIDE,
      auxCountTimesStride: SLOT_COUNT * AUX_STRIDE,
      heightBytes: 65 * 65 * 2,
      waterBytes: 65 * 65 * 2,
      fieldBytes: 65 * 65 * 2,
    },
  };

  return {
    layout,
    evictionCases: {
      firstEmptyEmptyTable,
      firstEmptyIgnoresActive,
      fullTableSlot0ActiveFallback,
      fullTableTieKeepsSlot0,
      fullTableGreatestInactive,
    },
    cleanupCases,
    consumerCases,
    terrainModes,
    tinfoProjections,
    materialEffects,
    inheritedUvProbes: buildInheritedUvProbes(),
  };
}

function buildAssertions({ pins, client, slotModel }) {
  const records = [];
  const check = (index, condition, detail) => {
    const id = ASSERTION_IDS[index];
    if (!condition) {
      throw new E204Error(
        E204_ERROR_CODES.MODEL_INVARIANT,
        `${id}: ${stableJson(detail)}`,
      );
    }
    records.push({ id, passed: true });
  };
  const anchorById = new Map(
    client.anchors.map((anchor) => [anchor.id, anchor]),
  );
  const stringById = new Map(
    client.strings.map((entry) => [entry.id, entry]),
  );
  const requireAnchors = (ids) => ids.filter((id) => (
    !anchorById.get(id)?.matched
  ));
  const anchorImmediate32 = (id, offset = 1) => {
    const anchor = anchorById.get(id);
    return Buffer.from(anchor.bytesHex, 'hex').readUInt32LE(offset);
  };
  const field = (name) => SLOT_FIELDS.find((entry) => entry.name === name);
  const eviction = slotModel.evictionCases;
  const cleanup = slotModel.cleanupCases;
  const terrain = slotModel.terrainModes;
  const effect = slotModel.materialEffects;
  const active = client.activeLifecycle;

  check(
    0,
    pins.length === REPO_INPUT_PINS.length
      && pins.every((pin) => pin.matched),
    { count: pins.length, pins: pins.map((pin) => pin.id) },
  );
  check(
    1,
    client.format === 'PE32/i386'
      && client.imageBase === CLIENT_IMAGE_BASE
      && client.peOffset === 0x148
      && client.sectionCount === 5
      && client.sections.map((section) => section.name).join(',')
        === '.text,.rdata,.data,.data1,.rsrc',
    {
      format: client.format,
      imageBase: vaHex(client.imageBase),
      peOffset: client.peOffset,
      sections: client.sections.map((section) => section.name),
    },
  );
  check(
    2,
    client.spanCount === EXPECTED_CLIENT_FUNCTION_SPANS.length
      && client.spanCount === 30
      && client.spans.every((span) => span.matched)
      && new Set(client.spans.map((span) => span.id)).size === client.spanCount
      && new Set(client.spans.map((span) => span.name)).size
        === client.spanCount,
    client.spans.filter((span) => !span.matched),
  );
  const unpinnedAnchorFunctions = [
    ...new Set(
      client.anchors
        .filter((anchor) => !anchor.functionPinned)
        .map((anchor) => anchor.functionName),
    ),
  ].sort();
  const unpinnedAnchors = client.anchors.filter(
    (anchor) => !anchor.functionPinned,
  );
  check(
    3,
    client.anchorCount === EXPECTED_INSTRUCTION_ANCHORS.length
      && client.anchorCount === 151
      && client.anchors.every((anchor) => (
        anchor.matched
        && (!anchor.functionPinned || anchor.functionMatched === true)
      ))
      && unpinnedAnchors.length === 15
      && stableJson(unpinnedAnchorFunctions) === stableJson([
        'FUN_00506bb0',
        'FUN_005683d0',
        'FUN_0057f820',
      ]),
    {
      mismatches: client.anchors.filter((anchor) => !anchor.matched),
      unpinnedAnchorFunctions,
      unpinnedAnchors: unpinnedAnchors.length,
    },
  );
  const stringIds = EXPECTED_STRING_ANCHORS.map((entry) => entry.id);
  check(
    4,
    client.stringCount === EXPECTED_STRING_ANCHORS.length
      && client.stringCount === 14
      && client.strings.every((entry) => (
        entry.matched
        && entry.codeRefSites.length === 1
        && entry.codeRefSites.every((site) => site.matched)
      ))
      && stringIds.every((id) => stringById.has(id)),
    client.strings.filter((entry) => !entry.matched),
  );
  check(
    5,
    client.vtableCount === EXPECTED_VTABLE_ANCHORS.length
      && client.vtableCount === 3
      && client.vtables.every((entry) => entry.matched)
      && client.constantCount === EXPECTED_CONSTANT_ANCHORS.length
      && client.constantCount === 7
      && client.constants.every((entry) => (
        entry.matched && entry.float32Matched
      )),
    {
      vtables: client.vtables.filter((entry) => !entry.matched),
      constants: client.constants.filter(
        (entry) => !entry.matched || !entry.float32Matched,
      ),
    },
  );
  const sortedFields = [...SLOT_FIELDS].sort(
    (left, right) => left.offset - right.offset,
  );
  const fieldOverlapFree = sortedFields.every((entry, index) => {
    const next = sortedFields[index + 1];
    if (!next) return true;
    return entry.offset < next.offset
      && (
        entry.width === null
        || entry.offset + entry.width <= next.offset
      );
  });
  check(
    6,
    SLOT_COUNT === 64
      && SLOT_STRIDE === 0x74b0
      && SLOT_TABLE_BYTES === 0x1d2c00
      && AUX_STRIDE === 0xca8
      && AUX_TABLE_BYTES === 0x32a00
      && SLOT_COUNT * SLOT_STRIDE === SLOT_TABLE_BYTES
      && SLOT_COUNT * AUX_STRIDE === AUX_TABLE_BYTES
      && 65 * 65 * 2 === 0x2102
      && field('heightBuffer').width === 0x2102
      && field('waterBuffer').width === 0x2102
      && field('fieldBuffer').width === 0x2102
      && field('fieldBuffer').offset + field('fieldBuffer').width
        === field('fieldValid').offset
      && fieldOverlapFree
      && anchorImmediate32('alloc_slots_push') === SLOT_TABLE_BYTES
      && anchorImmediate32('alloc_slots_zero_count') * 4
        === SLOT_TABLE_BYTES
      && anchorImmediate32('alloc_aux_push') === AUX_TABLE_BYTES
      && anchorImmediate32('alloc_aux_zero_count') * 4 === AUX_TABLE_BYTES
      && anchorImmediate32('b010_active_limit') === SLOT_TABLE_BYTES
      && slotModel.layout.invariants.slotCountTimesStride
        === SLOT_TABLE_BYTES
      && slotModel.layout.invariants.auxCountTimesStride
        === AUX_TABLE_BYTES,
    {
      slotCount: SLOT_COUNT,
      stride: SLOT_STRIDE,
      tableBytes: SLOT_TABLE_BYTES,
      auxStride: AUX_STRIDE,
      auxTableBytes: AUX_TABLE_BYTES,
      fieldOverlapFree,
      immediates: {
        allocSlotsPush: anchorImmediate32('alloc_slots_push'),
        allocSlotsZeroCount: anchorImmediate32('alloc_slots_zero_count'),
        allocAuxPush: anchorImmediate32('alloc_aux_push'),
        allocAuxZeroCount: anchorImmediate32('alloc_aux_zero_count'),
      },
    },
  );
  check(
    7,
    eviction.firstEmptyEmptyTable.index === 0
      && eviction.firstEmptyEmptyTable.selection === 'first-empty'
      && eviction.firstEmptyIgnoresActive.index === 17
      && eviction.firstEmptyIgnoresActive.selectedActive === true
      && eviction.fullTableSlot0ActiveFallback.index === 0
      && eviction.fullTableSlot0ActiveFallback.distance === 200
      && eviction.fullTableSlot0ActiveFallback.slot0Fallback === true
      && eviction.fullTableSlot0ActiveFallback.selectedActive === true
      && eviction.fullTableTieKeepsSlot0.index === 0
      && eviction.fullTableTieKeepsSlot0.distance === 100
      && eviction.fullTableTieKeepsSlot0.selectedActive === true
      && eviction.fullTableGreatestInactive.index === 40
      && eviction.fullTableGreatestInactive.distance === 40000
      && cleanup.mainAtXZero.action === 'evict-main-only'
      && cleanup.mainAtXZero.invokeDde0 === false
      && cleanup.mainAtXZero.removesMain === true
      && cleanup.mainAtXZero.removesOtherContainer === false
      && cleanup.mainAtXZero.retainXy === true
      && cleanup.mainAtNonZeroX.action === 'dde0-cleanup'
      && cleanup.mainAtNonZeroX.invokeDde0 === true
      && cleanup.mainAtNonZeroX.removesMain === true
      && cleanup.mainAtNonZeroX.removesOtherContainer === true
      && cleanup.mainAtNonZeroX.removesThirdObject === true
      && cleanup.mainAtNonZeroX.clearsActive === true
      && cleanup.mainAtNonZeroX.retainXy === true
      && requireAnchors([
        'evict_first_empty_scan',
        'evict_member_skip',
        'evict_distance_compare',
        'evict_strict_greater_jnc',
        'evict_selected_x_zero',
        'evict_main_remove_call',
        'evict_main_clear',
        'evict_cleanup_call',
      ]).length === 0,
    {
      eviction,
      cleanup,
      missingAnchors: requireAnchors([
        'evict_first_empty_scan',
        'evict_member_skip',
        'evict_distance_compare',
        'evict_strict_greater_jnc',
        'evict_selected_x_zero',
        'evict_main_remove_call',
        'evict_main_clear',
        'evict_cleanup_call',
      ]),
    },
  );
  check(
    8,
    active.scans.length === 3
      && active.scans.every((scan) => scan.matched)
      && active.scans.map((scan) => scan.actualSites.length).join(',')
        === '6,2,1'
      && active.globalDirectScan.matched
      && active.globalDirectScan.actualSites.length === 8
      && active.absentFunctions.length === ACTIVE_ABSENT_FUNCTIONS.length
      && active.absentFunctions.every((entry) => entry.matched),
    active,
  );
  const lifecycleAnchors = [
    'a0e0_container_push',
    'a0e0_other_store',
    'a0e0_zone_add',
    'b520_main_ref_load',
    'b520_main_store',
    'dde0_main_load',
    'dde0_main_remove_call',
    'dde0_main_clear',
    'dde0_other_check',
    'dde0_other_remove_call',
    'dde0_other_clear',
    'dde0_type_loop',
    'dde0_type_count_clear',
    'dde0_third_load',
    'dde0_third_remove_call',
    'dde0_third_clear',
  ];
  check(
    9,
    requireAnchors(lifecycleAnchors).length === 0
      && field('mainPointer').offset === 0x00
      && field('otherContainer').offset === 0x04
      && field('thirdObject').offset === 0x08
      && field('thirdObject').provenUse.includes('writer open')
      && cleanup.mainAtNonZeroX.movesPendingIndexToReady === true
      && cleanup.mainAtNonZeroX.mainReleasePath.includes('FUN_0057dde0')
      && cleanup.mainAtXZero.mainReleasePath.includes('FUN_00586160'),
    {
      remaining: requireAnchors(lifecycleAnchors),
      fields: SLOT_FIELDS.filter((entry) => (
        ['mainPointer', 'otherContainer', 'thirdObject'].includes(entry.name)
      )),
    },
  );
  const grassAnchors = [
    'dde0_grass_free_call',
    'dde0_grass_array_clear',
    'dde0_grass_count_clear',
    'dde0_active_clear_grass',
    'dde0_active_clear_no_grass',
  ];
  check(
    10,
    requireAnchors(grassAnchors).length === 0
      && field('grassCount').offset === 0x32a0
      && field('grassArray').offset === 0x32a4
      && field('grassArray').provenUse.includes('stride 0x94')
      && field('chunkX').provenUse.includes('retained by cleanup')
      && field('chunkY').provenUse.includes('retained by cleanup')
      && cleanup.mainAtXZero.retainXy === true
      && cleanup.mainAtNonZeroX.retainXy === true
      && !('clearX' in cleanup.mainAtNonZeroX)
      && !('clearY' in cleanup.mainAtNonZeroX),
    {
      grassAnchors: grassAnchors.map((id) => anchorById.get(id)),
      cleanup,
    },
  );
  const samplerAnchorGroups = {
    hBi: ['h_bi_slot_base', 'h_bi_ptr', 'h_bi_x', 'h_bi_y', 'h_bi_stride', 'h_bi_limit'],
    hNear: ['h_near_slot_base', 'h_near_ptr', 'h_near_x', 'h_near_y', 'h_near_stride', 'h_near_limit'],
    wBi: ['w_bi_slot_base', 'w_bi_ptr', 'w_bi_x', 'w_bi_y', 'w_bi_stride', 'w_bi_limit'],
    fBi: ['f_bi_slot_base', 'f_bi_ptr', 'f_bi_x', 'f_bi_y', 'f_bi_stride', 'f_bi_limit', 'f_bi_gate_load', 'f_bi_gate_jump'],
    tinfo: ['tinfo_direct_slot_base', 'tinfo_direct_ptr', 'tinfo_direct_x', 'tinfo_direct_y', 'tinfo_direct_stride', 'tinfo_direct_limit'],
    material: ['material_slot_base', 'material_ptr', 'material_x', 'material_y', 'material_stride', 'material_limit'],
  };
  const allSamplerAnchors = Object.values(samplerAnchorGroups).flat();
  check(
    11,
    TERRAIN_SAMPLERS.length === 6
      && TERRAIN_SAMPLERS.every((entry) => entry.activeRead === false)
      && active.absentFunctions.every((entry) => entry.matched)
      && requireAnchors(allSamplerAnchors).length === 0
      && slotModel.consumerCases.activeZeroMatches === true
      && slotModel.consumerCases.activeOneMatches === true
      && slotModel.consumerCases.pointerZeroFails === false
      && slotModel.consumerCases.coordinateMismatchFails === false,
    {
      remaining: requireAnchors(allSamplerAnchors),
      samplers: TERRAIN_SAMPLERS,
      absentFunctions: active.absentFunctions,
      consumerCases: slotModel.consumerCases,
    },
  );
  const modeAnchors = [
    'fd30_layer_load',
    'fd30_mode_read',
    'fd30_mode_zero_jump',
    'fd30_mode_read_post',
    'fd30_mode_zero_post',
    'fd30_patch_f290_call',
    'fd30_full_ee20_call',
    'fd30_mode_read_lighting',
    'fd30_lighting_f820_call',
    'fd30_base_png_e7f0_call',
    'fd30_mode_read_cleanup',
    'f820_layer_load',
    'f820_layer5_cmp',
    'mode_init_read_818938',
    'mode_init_config60_zero',
    'mode_init_read_818937',
    'mode_init_config5c_zero',
    'mode_setup_read_818937',
    'mode_setup_write_806a18_true',
    'mode_setup_write_806a18_false',
    'mode_setup_write_8c0e90',
    'mode_setup_read_818938',
    'mode_setup_write_806a19_guarded',
    'mode_setup_write_806a19_direct',
  ];
  check(
    12,
    terrain.fullLayer5.geometry.kind === '65x65-single-mesh'
      && terrain.fullLayer0.geometry.kind === '65x65-single-mesh'
      && terrain.patchLayer5.geometry.kind === '8x8-patch-grid'
      && terrain.patchLayer0.geometry.kind === '8x8-patch-grid'
      && terrain.fullLayer5.geometry.heightSource.indexFormula
        === 'localY*65+localX'
      && terrain.patchLayer5.geometry.heightSource.indexFormula
        === 'localY*65+localX'
      && terrain.patchLayer5.geometry.heightWindowIndexFormula
        === '(patchTileY+patchLocalY)*65+(patchTileX+patchLocalX)'
      && stableJson(terrain.patchLayer5.geometry.patchSeeds)
        === stableJson(PATCH_SEEDS)
      && terrain.fullLayer5.textureProfile.base.loader === 'FUN_0057e7f0'
      && terrain.patchLayer5.textureProfile.base.loader === 'FUN_0057ead0'
      && terrain.patchLayer5.textureProfile.lighting.layer5Path
        === 'Data/zone/map/lg%03d.dds'
      && requireAnchors(modeAnchors).length === 0,
    {
      terrain,
      remaining: requireAnchors(modeAnchors),
    },
  );
  const resourceStringExpectations = [
    ['chunk-field-raw-path', 'FUN_0057b520'],
    ['detail-data-path', 'FUN_0057e650'],
    ['detail-zone-path', 'FUN_0057e650'],
    ['base-png-data-path', 'FUN_0057e7f0'],
    ['base-png-zone-path', 'FUN_0057e7f0'],
    ['base-dds-data-path', 'FUN_0057ead0'],
    ['base-dds-zone-path', 'FUN_0057ead0'],
    ['lighting-data-path', null],
    ['lighting-zone-path', null],
    ['lay-data-path', null],
    ['lay-zone-path', null],
    ['ground-name', 'FUN_0057fd30'],
    ['high-data-path', 'FUN_00578720'],
    ['high-zone-path', 'FUN_00578720'],
  ];
  check(
    13,
    resourceStringExpectations.every(([id, expectedFunction]) => {
      const entry = stringById.get(id);
      return entry
        && entry.matched
        && entry.codeRefSites.every((site) => (
          site.matched
          && site.enclosingFunctionName === expectedFunction
        ));
    }),
    resourceStringExpectations.map(([id, expectedFunction]) => ({
      id,
      expectedFunction,
      actual: stringById.get(id)?.codeRefSites,
    })),
  );
  check(
    14,
    field('fieldValid').offset === 0x74ae
      && TERRAIN_SAMPLERS.find((entry) => entry.id === 'f-bilinear').gate
        === '+0x74ae'
      && TERRAIN_SAMPLERS.find((entry) => entry.id === 'f-bilinear')
        .bufferOffset === 0x53ac
      && TERRAIN_SAMPLERS.find((entry) => entry.id === 'w-bilinear')
        .bufferOffset === 0x32aa
      && TERRAIN_SAMPLERS.find((entry) => entry.id === 'tinfo-direct')
        .bufferOffset === 0x2112
      && requireAnchors([
        'b520_f_valid_mode1',
        'b520_f_valid_mode0',
        'f_bi_gate_load',
        'f_bi_gate_jump',
        'f_bi_read',
        'w_bi_read',
        'tinfo_direct_read',
        'material_read',
      ]).length === 0,
    {
      fieldValid: field('fieldValid'),
      samplers: TERRAIN_SAMPLERS,
      remaining: requireAnchors([
        'b520_f_valid_mode1',
        'b520_f_valid_mode0',
        'f_bi_gate_load',
        'f_bi_gate_jump',
        'f_bi_read',
        'w_bi_read',
        'tinfo_direct_read',
        'material_read',
      ]),
    },
  );
  const materialAnchors = [
    'material_cache_load',
    'material_cache_cmp',
    'material_group_shift',
    'material_raw_cache',
    'material_group_mask',
    'material_type_mask',
    'material_scene_present',
    'material_type_cache',
    'material_type5_cmp',
    'material_object_scan',
    'material_object_limit',
    'material_distance_push',
    'material_code4_push',
    'material_code3_push',
    'material_type35_push',
    'material_effect_call',
    'material_type_store',
    'material_group_store',
  ];
  const projection45 = slotModel.tinfoProjections.find(
    (entry) => entry.raw === 45,
  );
  check(
    15,
    projection45.materialGroup === 5
      && projection45.terrainType === 5
      && effect.sceneAbsent.called === false
      && effect.unchangedNonWater.called === false
      && effect.unchangedWater.called === false
      && effect.waterType5.called === true
      && effect.waterType5.code === 3
      && effect.waterType5.distance === 0
      && effect.nonWaterWithSceneType35.called === true
      && effect.nonWaterWithSceneType35.code === 4
      && effect.nonWaterWithSceneType35.distance === 5
      && effect.nonWaterWithoutSceneType35.called === false
      && decodeFloat32Hex(anchorById.get('material_distance_push').bytesHex.slice(2))
        === 5
      && requireAnchors(materialAnchors).length === 0,
    {
      projection45,
      effects: effect,
      distanceBytes:
        anchorById.get('material_distance_push')?.bytesHex,
      remaining: requireAnchors(materialAnchors),
    },
  );
  check(
    16,
    stableJson(slotModel.inheritedUvProbes)
      === stableJson(EXPECTED_INHERITED_UV_PROBES),
    {
      actual: slotModel.inheritedUvProbes,
      expected: EXPECTED_INHERITED_UV_PROBES,
    },
  );
  check(
    17,
    buildResiduals().length === 7
      && buildResiduals().every((entry) => entry.status === 'open')
      && buildRequirements().length === 9
      && buildDependencyOrder().length === 8
      && buildOpenBoundary().length === 7
      && buildProhibitedClaims().length === 8
      && READONLY_BOUNDARY.runtimeClaim === false
      && READONLY_BOUNDARY.originalParityClaimed === false
      && READONLY_BOUNDARY.productCodeModifiedByVerifier === false,
    {
      residuals: buildResiduals().length,
      requirements: buildRequirements().length,
      dependencyOrder: buildDependencyOrder().length,
      openBoundary: buildOpenBoundary().length,
      prohibitedClaims: buildProhibitedClaims().length,
    },
  );

  return {
    total: records.length,
    passed: records.length,
    failed: 0,
    ids: records.map((record) => record.id),
    entries: records,
  };
}

function buildResiduals() {
  return [
    {
      id: 'E204-RES-01',
      severity: 'P0',
      status: 'open',
      issue:
        'slot +0x08 has a proven cleanup release path but no located nonzero '
        + 'static writer or complete runtime lifecycle.',
    },
    {
      id: 'E204-RES-02',
      severity: 'P0',
      status: 'open',
      issue:
        'slot +0x32a8 has allocation/retention writes and one eviction skip '
        + 'read, but no per-frame scene traversal or draw-submission read '
        + 'proving it is a draw gate.',
    },
    {
      id: 'E204-RES-03',
      severity: 'P0',
      status: 'open',
      issue:
        'No captured per-frame scene traversal order, object iteration or '
        + 'D3D8 draw submission sequence binds the 64 slots to rendered '
        + 'terrain, water, grass and attached objects.',
    },
    {
      id: 'E204-RES-04',
      severity: 'P0',
      status: 'open',
      issue:
        'D3D8 fixed-function stage state, texture upload row origin, UV '
        + 'operand order and GPU pixel output are not captured at runtime.',
    },
    {
      id: 'E204-RES-05',
      severity: 'P0',
      status: 'open',
      issue:
        'Runtime initialization and external writers for DAT_00806a19, '
        + 'DAT_00818937 and DAT_00818938 are not closed by static code.',
    },
    {
      id: 'E204-RES-06',
      severity: 'P1',
      status: 'open',
      issue:
        'Inherited E200 census 500/460/279/181 and 17,720/560 candidate '
        + 'counts are static selector candidates, not observed 64-slot '
        + 'occupancy or ordered pending/ready timelines.',
    },
    {
      id: 'E204-RES-07',
      severity: 'P1',
      status: 'open',
      issue:
        'Wrapper refcount and slot-object release paths do not prove when '
        + 'the cache bucket is detached or when a D3D8 texture is destroyed.',
    },
  ];
}

function buildProhibitedClaims() {
  return [
    'Do not treat slot +0x32a8 as a proven per-frame draw gate or add a new presence field from this contract.',
    'Do not claim that FUN_0057dde0 leaves main alive: its x!=0 eviction path releases main, other, third and grass state.',
    'Do not equate the terrain runtime mode flag DAT_00806a19 with TerrainLayer config+0x2b4.',
    'Do not index patch heights as patchLocalY*9+patchLocalX; the source terrain buffer is 65x65 row-major.',
    'Do not convert E200 selector candidates into actual 64-slot occupancy or complete rendered coverage.',
    'Do not claim that slot/resource release immediately destroys a GPU texture.',
    'Do not claim texture pixel orientation, ColorOp/AlphaOp blending or UV upload semantics without D3D8 runtime capture.',
    'Do not claim original runtime 1:1 parity from this static contract or raw pattern scans.',
  ];
}

function buildRequirements() {
  return [
    {
      id: 'E204-R01',
      priority: 'P0',
      requirement:
        'Model exactly 64 slots at stride 0x74b0 (0x1d2c00 bytes) with the '
        + 'proven main/other/third/x/y/field/grass/active layout and retain '
        + 'x/y across cleanup.',
    },
    {
      id: 'E204-R02',
      priority: 'P0',
      requirement:
        'Implement first-empty search before full-table eviction, skip '
        + 'active==1 only in the full-table pass, use slot0 distance as the '
        + 'initial baseline and replace only on strictly greater distance.',
    },
    {
      id: 'E204-R03',
      priority: 'P0',
      requirement:
        'Implement B010 two-pass neighborhood active rewriting and delayed '
        + 'main binding downstream; keep active +0x32a8 as membership state '
        + 'until runtime draw-submission evidence is captured.',
    },
    {
      id: 'E204-R04',
      priority: 'P0',
      requirement:
        'Separate runtime mode DAT_00806a19 from TerrainLayer config+0x2b4; '
        + 'mode 0 builds one 65x65 mesh and uses base PNG, while mode 1 '
        + 'builds 8x8 patches from 9x9 windows over the 65x65 height source '
        + 'and enters the DDS/layers/detail/lighting branch.',
    },
    {
      id: 'E204-R05',
      priority: 'P0',
      requirement:
        'Consume the exact resource paths and loaders by branch: field raw, '
        + 'base PNG/DDS, lay raw low-nibble mask, detail DDS, lg%03d.dds '
        + 'only when TerrainLayer==5, and FUN_0057f6c0 fallback otherwise.',
    },
    {
      id: 'E204-R06',
      priority: 'P0',
      requirement:
        'Find slots by non-null main pointer and uint16 x/y across 64 slots; '
        + 'apply the /f +0x74ae validity gate and do not silently add an '
        + 'active gate to terrain/tinfo/material samplers.',
    },
    {
      id: 'E204-R07',
      priority: 'P0',
      requirement:
        'Project tinfo as materialGroup=(byte>>3)&7 and terrainType=byte&7; '
        + 'on a changed terrain type, emit effect code 3 for type 5 or code 4 '
        + 'with distance 5 when the scene contains object type 0x35.',
    },
    {
      id: 'E204-R08',
      priority: 'P1',
      requirement:
        'Preserve inherited E198 UV0/UV1 chunk seam and patch overlap probes; '
        + 'do not replace the 65x65 height source with a 9x9 patch-local '
        + 'height layout.',
    },
    {
      id: 'E204-R09',
      priority: 'P0',
      requirement:
        'Gate any renderer parity claim on runtime captures closing '
        + 'E204-RES-01..07, including slot lifecycle, draw order, GPU state, '
        + 'mode inputs and texture release timing.',
    },
  ];
}

function buildDependencyOrder() {
  return [
    'freeze client binary and E198/E198R/E200/E202 parent reports',
    'verify PE32 sections, 30 function spans and 151 instruction anchors',
    'bind 64-slot allocation, field layout and cleanup/eviction anchors',
    'bind active +0x32a8 writes and eviction skip without draw overclaim',
    'bind mode/layer dispatch and resource path/loader branches',
    'bind terrain samplers, field validity gate and material tinfo effect',
    'revalidate inherited E198 UV/patch probes in the new model',
    'capture runtime slot trajectory, draw order, D3D8 state and release',
  ];
}

function buildOpenBoundary() {
  return [
    'nonzero writer and runtime lifecycle of slot +0x08',
    'per-frame consumer and draw-submission meaning of slot +0x32a8',
    'ordered scene traversal and draw submission for all slot-owned objects',
    'D3D8 fixed-function state, upload row origin and GPU pixel parity',
    'runtime inputs and initialization sources for DAT_00806a19/00818937/00818938',
    'actual 64-slot occupancy, pending/ready order and edge candidate visibility',
    'cache bucket detach and GPU texture destruction timing',
  ];
}

function artifactBase(fileName, artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    purpose,
  };
}

const STRING_BINDING_BASIS = Object.freeze({
  'chunk-field-raw-path':
    'direct code reference inside pinned FUN_0057b520 span',
  'detail-data-path':
    'direct code reference inside pinned FUN_0057e650 span',
  'detail-zone-path':
    'direct code reference inside pinned FUN_0057e650 span',
  'base-png-data-path':
    'direct code reference inside pinned FUN_0057e7f0 span',
  'base-png-zone-path':
    'direct code reference inside pinned FUN_0057e7f0 span',
  'base-dds-data-path':
    'direct code reference inside pinned FUN_0057ead0 span',
  'base-dds-zone-path':
    'direct code reference inside pinned FUN_0057ead0 span',
  'lighting-data-path':
    'direct code reference in FUN_0057f820; function body inherited '
    + 'from E198R/E200',
  'lighting-zone-path':
    'direct code reference in FUN_0057f820; function body inherited '
    + 'from E198R/E200',
  'lay-data-path':
    'direct code reference in FUN_0057fbd0; function body inherited '
    + 'from E198/E200',
  'lay-zone-path':
    'direct code reference in FUN_0057fbd0; function body inherited '
    + 'from E198/E200',
  'ground-name':
    'direct code reference inside pinned FUN_0057fd30 span',
  'high-data-path':
    'direct code reference inside pinned FUN_00578720 span',
  'high-zone-path':
    'direct code reference inside pinned FUN_00578720 span',
});

function selectAnchors(client, ids) {
  const byId = new Map(client.anchors.map((anchor) => [anchor.id, anchor]));
  return ids.map((id) => {
    const anchor = byId.get(id);
    requireCondition(
      Boolean(anchor),
      E204_ERROR_CODES.MODEL_INVARIANT,
      `required anchor ${id} is missing`,
    );
    return anchor;
  });
}

function renderReport({ pins, client, slotModel, assertions, totals }) {
  const anchorById = new Map(
    client.anchors.map((anchor) => [anchor.id, anchor]),
  );
  const pinnedSpans = new Map(
    client.spans.map((span) => [span.name, span]),
  );
  const lines = [];
  lines.push('# E204 Zone 299 64 槽绘制与地形材质消费合同（第 196 轮）');
  lines.push('');
  lines.push('> 本报告是静态原版证据合同，不宣称运行态 1:1、GPU 像素、碰撞或');
  lines.push('> 水体表现已闭环。所有动态消费、提交顺序与纹理销毁时点均保留为 open。');
  lines.push('');
  lines.push('## 1. 元数据与边界');
  lines.push('');
  lines.push('| 项 | 值 |');
  lines.push('| --- | --- |');
  lines.push(`| Evidence / Round | \`${ROUND.evidenceId}\` / \`${ROUND.round}\` |`);
  lines.push(`| Route | \`${ROUND.routeKey}\` |`);
  lines.push(`| Issue | \`#${ROUND.issue}\`（沿用追踪映射，独立映射待 root 确认） |`);
  lines.push(`| Parent evidence | \`${ROUND.parentEvidenceIds.join('`、`')}\` |`);
  lines.push(`| Status | \`${ROUND.status}\` |`);
  lines.push('| staticOnly | `true` |');
  lines.push('| runtimeClaim / originalParityClaimed | `false` / `false` |');
  lines.push('| 产品代码 / 共享台账 / 旧证据 / 版本 / Git 写入 | `false` |');
  lines.push('| 输出 | 5 个正式文件；`_work/` 仅为非 manifest 分析工作区 |');
  lines.push('');
  lines.push('允许写入范围仅为 E204 verifier、测试、五份输出和本 Obsidian 报告。');
  lines.push('`_work/` 中的 Ghidra 原始工作产物保持原位，不被 manifest 绑定或移动。');
  lines.push('');
  lines.push('## 2. 冻结输入');
  lines.push('');
  lines.push('| ID | 路径 | 字节 | 行数 | SHA-256 |');
  lines.push('| --- | --- | ---: | ---: | --- |');
  for (const pin of pins) {
    lines.push(
      `| \`${pin.id}\` | \`${pin.path}\` | ${pin.bytes} | ${pin.lines} | `
        + `\`${pin.sha256}\` |`,
    );
  }
  lines.push('');
  lines.push(`输入 pin：**${pins.length}/${pins.length}**，字节、行数和 SHA-256 全部匹配。`);
  lines.push('');
  lines.push('## 3. 本轮结论');
  lines.push('');
  lines.push(
    `1. 客户端 \`gayax.bin\` 为 PE32/i386，image base `
      + `\`${vaHex(client.imageBase)}\`、PE offset \`0x${client.peOffset.toString(16)}\`、`
      + `${client.sectionCount} 个 section；${client.spanCount} 个函数 span 与 `
      + `${client.anchorCount} 个指令锚点逐字节匹配。`,
  );
  lines.push(
    '2. 64 槽表为 Zone `+0xff14` 指向的 `64 × 0x74b0 = 0x1d2c00` 字节；'
      + '辅助表为 Zone `+0xff18` 的 `64 × 0xca8 = 0x32a00` 字节。',
  );
  lines.push(
    '3. 满表淘汰以 slot0 距离平方为初始基线，跳过 `active==1`，仅在候选'
      + '距离严格大于已保存距离时替换；因此 active 的 slot0 仍可能成为回退结果。',
  );
  lines.push(
    '4. `+0x32a8` 的静态证据仅闭合分配/邻域活跃写、清理清除和淘汰跳过读取；'
      + '未被证明为每帧 draw gate。',
  );
  lines.push(
    '5. `DAT_00806a19` 的运行时模式决定 65×65 单网格/PNG 或 8×8 patch/DDS '
      + '路径；`TerrainLayer`（`config+0x2b4`）独立控制 `TerrainLayer==5` 的 '
      + '`lg%03d.dds` 分支。',
  );
  lines.push(
    '6. 6 个地形/tinfo/material 采样器按 `mainPointer!=0` 与 uint16 x/y 查槽；'
      + '`/f` 另有 `+0x74ae` 有效性门，所有已锚定消费者均未读取 `+0x32a8`。',
  );
  lines.push(
    '7. 材质消费将 tinfo 投影为 `materialGroup=(byte>>3)&7` 与 '
      + '`terrainType=byte&7`；类型变化时 type 5 触发 code 3，非 5 且场景存在 '
      + 'type `0x35` 时触发 code 4、距离 `5.0`。',
  );
  lines.push('');
  lines.push('## 4. 二进制与锚点合同');
  lines.push('');
  lines.push('### 4.1 关键函数 span');
  lines.push('');
  lines.push('| 函数 | VA 范围 | 字节 | SHA-256 |');
  lines.push('| --- | --- | ---: | --- |');
  const keySpanIds = [
    'zone-allocation',
    'slot-eviction',
    'neighborhood-activation',
    'chunk-field-and-scene-bind',
    'slot-cleanup',
    'terrain-mesh-dispatch',
    'full-65x65-mesh',
    'patch-8x8-mesh',
    'base-png-loader',
    'base-dds-loader',
    'detail-dds-loader',
    'field-bilinear-sampler',
    'material-tinfo-consumer',
  ];
  for (const id of keySpanIds) {
    const span = client.spans.find((entry) => entry.id === id);
    lines.push(
      `| \`${span.name}\` | \`${vaHex(span.startVa)}..${vaHex(span.endExclusiveVa)}\` | `
        + `${span.bytes} | \`${span.actualSha256}\` |`,
    );
  }
  lines.push('');
  lines.push(
    `其余 ${client.spanCount - keySpanIds.length} 个 span 全部记录在 `
      + `\`evidence.json\` 的 \`clientBinary.spans\`；全部 `
      + `${client.spanCount}/${client.spanCount} 通过。`,
  );
  lines.push('');
  const pinnedAnchors = client.anchors.filter(
    (anchor) => anchor.functionPinned,
  );
  const unpinnedAnchors = client.anchors.filter(
    (anchor) => !anchor.functionPinned,
  );
  lines.push('### 4.2 指令、字符串、vtable 与常量');
  lines.push('');
  lines.push('| 项 | 结果 |');
  lines.push('| --- | ---: |');
  lines.push(`| 指令锚点 | ${client.anchorCount}/${EXPECTED_INSTRUCTION_ANCHORS.length} |`);
  lines.push(
    `| 落于 30 个 span 内 | ${pinnedAnchors.length}/${pinnedAnchors.length} |`,
  );
  lines.push(
    `| span 外锚点 | ${unpinnedAnchors.length}/${unpinnedAnchors.length}`
      + '（`FUN_0057f820`、`FUN_00506bb0`、`FUN_005683d0`） |',
  );
  lines.push(`| 资源路径/字面量字符串 | ${client.stringCount}/${client.stringCount} |`);
  lines.push(`| 字符串代码引用 immediate | ${client.stringCount}/${client.stringCount} |`);
  lines.push(`| vtable 锚点 | ${client.vtableCount}/${client.vtableCount} |`);
  lines.push(`| 常量锚点 | ${client.constantCount}/${client.constantCount} |`);
  lines.push('');
  lines.push(
    '`FUN_0057f820` 的完整函数体沿用父证据 E198R/E200；E204 仍逐字节锚定其 '
      + '`config+0x2b4` 读取与 `CMP 5`，以及两条 `lg` 字符串 immediate。'
      + '`FUN_00506bb0` 与 `FUN_005683d0` 的 13 个模式锚点也在固定二进制中逐字节匹配。',
  );
  lines.push('');
  lines.push(
    '**地址语义**：active pattern 扫描返回的是指令内部 displacement 的原始字节地址，'
      + '不是指令起始 VA。例如 `a8320000` 命中 `0x0057b0a8`，对应指令锚点起始 '
      + '`0x0057b0a5`；`9c320000` 命中 `0x005861de`，对应指令锚点 '
      + '`0x005861dc`。',
  );
  lines.push('');
  lines.push('## 5. 64 槽布局、淘汰与清理');
  lines.push('');
  lines.push('### 5.1 槽常量与字段');
  lines.push('');
  lines.push('| 字段 | 槽内偏移 | 宽度 | 已证明用途 |');
  lines.push('| --- | ---: | ---: | --- |');
  for (const entry of SLOT_FIELDS) {
    const width = entry.width === null
      ? '未定'
      : `0x${entry.width.toString(16)}`;
    lines.push(
      `| \`${entry.name}\` | \`+0x${entry.offset.toString(16)}\` | `
        + `\`${width}\` | ${entry.provenUse} |`,
    );
  }
  lines.push('');
  const alloc = anchorById.get('alloc_slots_push');
  const evict = anchorById.get('evict_member_skip');
  lines.push(
    `- 分配锚点 \`${alloc.va}\`：\`${alloc.operation}\`；清零计数`
      + `（dword count）与 ` + '`0x1d2c00` 一致。',
  );
  lines.push(
    `- 满表 active 跳过锚点 \`${evict.va}\`：\`${evict.operation}\`；`
      + '该读取位于 `FUN_00586160`，不是场景绘制遍历。',
  );
  lines.push('');
  lines.push('### 5.2 淘汰模型');
  lines.push('');
  lines.push('| 场景 | 结果 |');
  lines.push('| --- | --- |');
  lines.push('| 空表 | 首个 `mainPointer==0` 的 slot0，`first-empty` |');
  lines.push(
    '| slot17 为空且 active=1 | 第一遍仍返回 slot17；active 只在满表淘汰时跳过 |',
  );
  lines.push(
    '| 满表、slot0 active 且距离最大 | slot0 基线先保存；无严格更大候选时仍返回 slot0 |',
  );
  lines.push(
    '| 满表、候选距离与 slot0 相等 | `JNC` 阻止替换，保留更早的 slot0 |',
  );
  lines.push(
    '| 满表、存在更远 inactive 槽 | 选择严格最大者；等距时保留更早候选 |',
  );
  lines.push('');
  lines.push('### 5.3 main/other/third 清理合同');
  lines.push('');
  lines.push(
    '- `FUN_00586160` 选中非空槽且 `x==0`：走 `zone+0xc` vtable `+0xa0` '
      + '仅释放 main，随后引用计数递减并清 main pointer；不调用 DDE0。',
  );
  lines.push(
    '- `FUN_00586160` 选中非空槽且 `x!=0`：调用 `FUN_0057dde0(index,0)`；'
      + 'DDE0 先把匹配 index 的 pending 节点移至 ready 链，再释放 main、other、'
      + 'third、grass/type 关联，清 active 与 pointer，但保留 x/y。',
  );
  lines.push(
    '- `FUN_0057dde0` 的 third 清理路径已锚定；但 `slot +0x08` 的非零静态写入者'
      + '未找到，保持 `E204-RES-01`。',
  );
  lines.push(
    '- 两条清 grass 路径分别写 active 0（有 grass 数组路径与无 grass 数组路径）；'
      + '坐标 x/y 未被清除。',
  );
  lines.push('');
  lines.push('## 6. Active 生命周期与 draw 边界');
  lines.push('');
  lines.push('| 函数 | pattern | 原始命中地址 | 语义 |');
  lines.push('| --- | --- | --- | --- |');
  for (const scan of client.activeLifecycle.scans) {
    lines.push(
      `| \`${scan.functionName}\` | \`${scan.patternHex}\` | `
        + `${scan.actualSiteHex.map((value) => `\`${value}\``).join('、')} | `
        + `${scan.role} |`,
    );
  }
  lines.push('');
  lines.push(
    `全二进制扫描 \`${ACTIVE_DISPLACEMENT_PATTERN}\` 恰为 `
      + `${client.activeLifecycle.globalDirectScan.actualSites.length} 处，全部位于 `
      + '`FUN_0057b010`（6）与 `FUN_0057dde0`（2）；没有额外命中。'
      + '`FUN_00586160` 使用 `ESI=slotBase+0x0c`，因此 active 的 displacement '
      + '显示为 `+0x329c`（`9c320000`），该函数内仅 1 处。',
  );
  lines.push('');
  lines.push(
    '9 个地形/材质/网格函数的 span 内均未发现 `a8320000`；6 个采样器与材质消费者'
      + '的查槽锚点只读取 main pointer、uint16 x/y 与 64 槽上限。结论严格限定为：'
      + '**没有直接 `+0x32a8` displacement 证据，也没有逐帧提交读取证据**，'
      + '不能由此推断所有间接回调都不读取它。',
  );
  lines.push('');
  lines.push('## 7. 地形模式、网格、UV 与材质采样');
  lines.push('');
  lines.push('### 7.1 模式与 TerrainLayer 分离');
  lines.push('');
  lines.push('| 条件 | 几何 | 材质入口 |');
  lines.push('| --- | --- | --- |');
  lines.push(
    '| `DAT_00806a19 == 0` | `FUN_0057ee20` 构建 65×65 单网格（4225 顶点） | '
      + '`FUN_0057e7f0` base PNG |',
  );
  lines.push(
    '| `DAT_00806a19 != 0` | `FUN_0057f290` 构建 8×8 patch，每 patch 9×9 顶点，'
      + 'seed `0,8,...,56` | base DDS、`lay` 64B mask、detail DDS、'
      + '`FUN_0057f820` lighting |',
  );
  lines.push('');
  lines.push(
    '基础高度缓存始终是 **65×65 row-major**（索引 `localY*65+localX`）。patch '
      + '只读取其 9×9 窗口，窗口索引为 '
      + '`(patchTileY+patchLocalY)*65+(patchTileX+patchLocalX)`；不存在独立的 '
      + '`patchLocalY*9+patchLocalX` 高度源。',
  );
  lines.push('');
  lines.push(
    '`FUN_0057f820` 在 `TerrainLayer(config+0x2b4)==5` 时读取 '
      + '`Data/zone/map/lg%03d.dds`；否则调用 `FUN_0057f6c0` fallback。'
      + '静态模式输入闭合链为：`FUN_005683d0` 读取 `DAT_00818938` 与 '
      + '`config+0x60` 并写入 `DAT_00806a19`；`FUN_00506bb0` 在 '
      + '`DAT_00818938==0` 时把 `config+0x60` 清 0。三个全局量的真实初值、'
      + '外部写入者和启动时序仍为 `E204-RES-05`。',
  );
  lines.push('');
  lines.push('### 7.2 继承 E198 UV/patch 探针');
  lines.push('');
  lines.push('| 探针 | 结果 |');
  lines.push('| --- | --- |');
  lines.push(
    '| 横向 chunk seam | zoneTile `(256,147)`；UV0 `(0.4,0.229688)` 连续；'
      + 'UV1 `(8,2.375)` ↔ `(0,2.375)` |',
  );
  lines.push(
    '| 纵向 chunk seam | zoneTile `(471,192)`；UV0 `(0.735938,0.3)` 连续；'
      + 'UV1 `(2.875,8)` ↔ `(2.875,0)` |',
  );
  lines.push(
    '| patch overlap `(16,24)+(8,8)` / `(24,32)+(0,0)` | UV0 `(0.0375,0.05)`、'
      + 'UV1 `(3,4)` 一致 |',
  );
  lines.push(
    '| 单 chunk 顶点 / 单区组合写 / 唯一顶点 / 接缝重复写 | '
      + '`4225 / 422500 / 410881 / 11619` |',
  );
  lines.push('');
  lines.push('### 7.3 采样器与材质类型');
  lines.push('');
  lines.push('| 采样器 | 字段 | 槽内偏移 | 插值 / 类型 | 有效性门 | active 读取 |');
  lines.push('| --- | --- | ---: | --- | --- | --- |');
  for (const entry of TERRAIN_SAMPLERS) {
    lines.push(
      `| \`${entry.functionName}\` | \`${entry.field}\` | `
        + `\`+0x${entry.bufferOffset.toString(16)}\` | `
        + `${entry.interpolation} / ${entry.elementType} | `
        + `${entry.gate ?? '无（仅查槽）'} | `
        + `${entry.activeRead ? '是' : '否'} |`,
    );
  }
  lines.push('');
  lines.push(
    '`FUN_00584b30` 对 raw tinfo 缓存做差异比较，并按 `(byte>>3)&7`、'
      + '`byte&7` 更新 group/type 缓存。type 变化且 `type==5` 时调用 '
      + '`FUN_004aeed0(0x35,3,...)`；非 5 时扫描场景前 3 个 stride `0xe` 对象，'
      + '若存在 word `0x35` 则调用 `FUN_004aeed0(0x35,4,...,5.0)`。'
      + '静态证明仅到调用参数，效果播放、混合和视觉结果保持运行态 open。',
  );
  lines.push('');
  lines.push('## 8. 资源路径与消费者绑定');
  lines.push('');
  lines.push('| ID | 字符串 | immediate 地址 | 绑定依据 |');
  lines.push('| --- | --- | --- | --- |');
  for (const entry of client.strings) {
    const site = entry.codeRefSites[0];
    lines.push(
      `| \`${entry.id}\` | \`${entry.actualValue}\` | \`${site.siteVa}\` | `
        + `${STRING_BINDING_BASIS[entry.id]} |`,
    );
  }
  lines.push('');
  lines.push(
    '`FD30` 的 patch 分支进入 DDS/layer/detail/lighting 组装；`FUN_0057e650` '
      + '的 detail 字符串已直接锚定。`FUN_0057e650` 在完整调用链中的每次具体'
      + '阶段绑定、材质 operand、ColorOp/AlphaOp 与纹理上传行序仍归入 '
      + '`E204-RES-04`。',
  );
  lines.push('');
  lines.push('## 9. 静态实现要求');
  lines.push('');
  for (const requirement of buildRequirements()) {
    lines.push(
      `- **${requirement.id} (${requirement.priority})**：${requirement.requirement}`,
    );
  }
  lines.push('');
  lines.push('## 10. 运行态残项与禁止结论');
  lines.push('');
  for (const residual of buildResiduals()) {
    lines.push(
      `- **${residual.id} (${residual.severity}, open)**：${residual.issue}`,
    );
  }
  lines.push('');
  for (const claim of buildProhibitedClaims()) {
    lines.push(`- ${claim}`);
  }
  lines.push('');
  lines.push('## 11. 断言、产物与复现');
  lines.push('');
  lines.push(
    `断言：**${assertions.passed}/${assertions.total}**，失败 ${assertions.failed}。`
      + `输出集合固定为 \`${OUTPUT_NAMES.join('`、`')}\`；`
      + '`manifest.json` 自排除自身哈希，仅绑定另外四个内容文件。',
  );
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check gayax-web/scripts/verify-e204-zone299-slot-draw.mjs');
  lines.push('node --check gayax-web/test/e204-zone299-slot-draw.test.js');
  lines.push('node --test --test-reporter=spec gayax-web/test/e204-zone299-slot-draw.test.js');
  lines.push('node gayax-web/scripts/verify-e204-zone299-slot-draw.mjs --write');
  lines.push('node gayax-web/scripts/verify-e204-zone299-slot-draw.mjs --verify');
  lines.push('node gayax-web/scripts/verify-e204-zone299-slot-draw.mjs');
  lines.push('```');
  lines.push('');
  lines.push(
    `- 总输入 pin：${totals.inputPins}；函数 span：${totals.clientFunctionSpans}；`
      + `指令锚点：${totals.clientInstructionAnchors}；active 原始命中：`
      + `${totals.activeRawSites}；open residual：${totals.openResiduals}。`,
  );
  lines.push(
    `- 可读报告：\`${OUTPUT_LOGICAL_ROOT}/report.md\` 与 `
      + `\`${REPORT_RELATIVE_PATH}\` 逐字节一致。`,
  );
  lines.push('');
  lines.push('## 12. 证据边界');
  lines.push('');
  lines.push(
    '本轮闭合的是原版静态槽位状态机、模式/资源分流、采样器查槽、材质类型投影'
      + '与 E198 UV 模型的合同一致性。没有运行原版客户端/服务端，没有捕获真实'
      + '槽位轨迹、逐帧 draw submission、D3D8 state、GPU 像素、水体或碰撞表现；'
      + '不得据此宣称 1:1 运行态完成。',
  );
  lines.push('');
  return `${lines.join('\n')}`;
}

export function buildArtifacts(
  rootDirectory = REPO_ROOT,
  clientBinaryPath = DEFAULT_CLIENT_BINARY,
) {
  const root = path.resolve(rootDirectory);
  const { pins, buffers } = readPinnedFiles(root, clientBinaryPath);
  const client = analyzeClientBinary(buffers['client-binary']);
  const slotModel = analyzeSlotModel();
  const assertions = buildAssertions({ pins, client, slotModel });
  const pinnedSpans = new Map(
    client.spans.map((span) => [span.name, span]),
  );
  const requirements = buildRequirements();
  const dependencyOrder = buildDependencyOrder();
  const residuals = buildResiduals();
  const prohibitedClaims = buildProhibitedClaims();
  const openBoundary = buildOpenBoundary();
  const pinnedAnchorCount = client.anchors.filter(
    (anchor) => anchor.functionPinned,
  ).length;
  const unpinnedAnchorCount = client.anchors.length - pinnedAnchorCount;
  const totals = {
    inputPins: pins.length,
    clientFunctionSpans: client.spanCount,
    clientInstructionAnchors: client.anchorCount,
    pinnedSpanInstructionAnchors: pinnedAnchorCount,
    unpinnedFunctionInstructionAnchors: unpinnedAnchorCount,
    resourceStrings: client.stringCount,
    stringCodeRefSites: client.strings.reduce(
      (sum, entry) => sum + entry.codeRefSites.length,
      0,
    ),
    vtableAnchors: client.vtableCount,
    constantAnchors: client.constantCount,
    activeRawSites: client.activeLifecycle.scans.reduce(
      (sum, entry) => sum + entry.actualSites.length,
      0,
    ),
    globalActiveDisplacementSites:
      client.activeLifecycle.globalDirectScan.actualSites.length,
    openResiduals: residuals.length,
    assertions: assertions.total,
  };
  const evidence = {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Freeze E204 client binary, PE structure, function spans, instruction, '
        + 'string, vtable and constant anchors, active lifecycle scans and '
        + 'deterministic slot/terrain/material model cases.',
    ),
    evidenceGrade: 'A-static-binary-contract; C-runtime-open',
    readonlyBoundary: READONLY_BOUNDARY,
    inputPins: pins,
    inputPinCount: pins.length,
    clientBinary: client,
    slotModel,
    assertions: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    openBoundary,
    totals,
  };
  const slotLifecycleAnchorIds = [
    'alloc_slots_push',
    'alloc_slots_base_store',
    'alloc_slots_zero_count',
    'alloc_aux_push',
    'alloc_aux_base_store',
    'alloc_aux_zero_count',
    'evict_first_empty_scan',
    'evict_member_skip',
    'evict_target_x_load',
    'evict_slot_x_load',
    'evict_slot_y_load',
    'evict_distance_compare',
    'evict_strict_greater_jnc',
    'evict_selected_x_zero',
    'evict_main_remove_call',
    'evict_main_clear',
    'evict_cleanup_call',
  ];
  const neighborhoodAndCleanupAnchorIds = [
    'b010_active_zero',
    'b010_active_one',
    'b010_active_limit',
    'b010_x_store',
    'b010_y_store',
    'b010_new_active',
    'b010_reused_active',
    'b010_final_active_one',
    'b010_final_active_zero',
    'a0e0_container_push',
    'a0e0_other_store',
    'a0e0_zone_add',
    'a0e0_other_flag',
    'dde0_main_load',
    'dde0_main_remove_call',
    'dde0_main_clear',
    'dde0_other_check',
    'dde0_other_remove_call',
    'dde0_other_clear',
    'dde0_type_loop',
    'dde0_type_count_clear',
    'dde0_third_load',
    'dde0_third_remove_call',
    'dde0_third_clear',
    'dde0_grass_free_call',
    'dde0_grass_array_clear',
    'dde0_grass_count_clear',
    'dde0_active_clear_grass',
    'dde0_active_clear_no_grass',
  ];
  const terrainModeAnchorIds = [
    'fd30_group_push',
    'fd30_container_push',
    'fd30_layer_load',
    'fd30_mode_read',
    'fd30_mode_zero_jump',
    'fd30_mode_read_post',
    'fd30_mode_zero_post',
    'fd30_patch_f290_call',
    'fd30_full_ee20_call',
    'fd30_mode_read_lighting',
    'fd30_lighting_f820_call',
    'fd30_base_png_e7f0_call',
    'fd30_x_origin_mul',
    'fd30_ground_push',
    'fd30_y_origin_mul',
    'fd30_mode_read_cleanup',
    'f820_layer_load',
    'f820_layer5_cmp',
    'mode_init_read_818938',
    'mode_init_config60_zero',
    'mode_init_scale_false',
    'mode_init_scale_true',
    'mode_init_read_818937',
    'mode_init_config5c_zero',
    'mode_setup_read_818937',
    'mode_setup_write_806a18_true',
    'mode_setup_write_806a18_false',
    'mode_setup_write_8c0e90',
    'mode_setup_read_818938',
    'mode_setup_write_806a19_guarded',
    'mode_setup_write_806a19_direct',
  ];
  const samplerAnchorIds = client.anchors
    .filter((anchor) => /^(h_bi|h_near|w_bi|f_bi|tinfo_direct|material)_/u.test(
      anchor.id,
    ))
    .map((anchor) => anchor.id);
  const materialAnchorIds = [
    'material_cache_load',
    'material_cache_cmp',
    'material_group_shift',
    'material_raw_cache',
    'material_group_mask',
    'material_type_mask',
    'material_scene_present',
    'material_type_cache',
    'material_type5_cmp',
    'material_object_scan',
    'material_object_limit',
    'material_distance_push',
    'material_code4_push',
    'material_code3_push',
    'material_type35_push',
    'material_effect_call',
    'material_type_store',
    'material_group_store',
  ];
  const slotDrawContract = {
    ...artifactBase(
      'slot-draw-contract.json',
      'slot-draw-contract',
      'Define the static 64-slot allocation, eviction, cleanup, active '
        + 'lifecycle, mode split, resource consumption, sampler and material '
        + 'contract without runtime overclaim.',
    ),
    evidenceGrade: 'A-for-static-branches-and-anchors; C-runtime-open',
    slotLayout: {
      zoneSlotTablePointerOffset: 'zone+0xff14',
      zoneAuxTablePointerOffset: 'zone+0xff18',
      slotCount: SLOT_COUNT,
      slotStride: SLOT_STRIDE,
      slotTableBytes: SLOT_TABLE_BYTES,
      auxStride: AUX_STRIDE,
      auxTableBytes: AUX_TABLE_BYTES,
      fields: SLOT_FIELDS,
      allocationAnchors: selectAnchors(client, [
        'alloc_slots_push',
        'alloc_slots_base_store',
        'alloc_slots_zero_count',
        'alloc_aux_push',
        'alloc_aux_base_store',
        'alloc_aux_zero_count',
        'b010_active_limit',
      ]),
    },
    evictionContract: {
      functionName: 'FUN_00586160',
      span: pinnedSpans.get('FUN_00586160'),
      order: [
        'capture squared distance of slot0 to target as initial best distance',
        'scan slots 0..63 and return the first pointer==0 slot immediately',
        'if table is full, scan inactive slots only and replace only on '
          + 'strictly greater squared distance',
        'if selected pointer is nonzero and x==0, release main only via '
          + 'zone+0xc vtable +0xa0 and clear main pointer',
        'if selected pointer is nonzero and x!=0, call FUN_0057dde0',
      ],
      slot0ActiveBoundary:
        'slot0 baseline is captured before active skipping; active slot0 can '
        + 'therefore be returned when no inactive candidate is strictly farther',
      modelCases: slotModel.evictionCases,
      anchors: selectAnchors(client, slotLifecycleAnchorIds),
    },
    activeLifecycleContract: {
      functionName: 'FUN_0057b010',
      firstPass:
        'scan 37-neighborhood offsets; for each matching non-null slot mark '
        + 'local_40[slot]=1; rewrite all 64 active bytes from local_40',
      secondPass:
        'scan 37 offsets in order; reuse pointer-zero coordinate match or call '
        + 'FUN_00586160; write target x/y and active=1; main pointer binding '
        + 'occurs downstream in B520/FD30',
      activeWrites: client.activeLifecycle.scans,
      globalDirectPatternScan: client.activeLifecycle.globalDirectScan,
      absentDirectPatternFunctions:
        client.activeLifecycle.absentFunctions,
      rawAddressSemantics: client.activeLifecycle.addressSemantics,
      conclusion:
        'active +0x32a8 is proven membership/retention state and an eviction '
        + 'skip input; it is not proven to be a per-frame draw gate',
      anchors: selectAnchors(client, neighborhoodAndCleanupAnchorIds),
    },
    cleanupContract: {
      functionName: 'FUN_0057dde0',
      actions: slotModel.cleanupCases,
      lifecycle: [
        'move matching pending index node to ready chain in pending order',
        'release main through zone+0x4 vtable +0xa0 when present',
        'release other container, its child refs, type-array refs and object',
        'clear tracked type bytes/count and third object if present',
        'free grass records/array and clear grass count/array',
        'clear active byte and pointers; retain uint16 x/y',
      ],
      grassFieldOffsets: {
        count: 0x32a0,
        array: 0x32a4,
        recordStride: 0x94,
      },
      thirdObjectBoundary:
        'cleanup release path is pinned; nonzero writer remains open',
      anchors: selectAnchors(client, [
        'dde0_main_load',
        'dde0_main_remove_call',
        'dde0_main_clear',
        'dde0_other_check',
        'dde0_other_remove_call',
        'dde0_other_clear',
        'dde0_type_loop',
        'dde0_type_count_clear',
        'dde0_third_load',
        'dde0_third_remove_call',
        'dde0_third_clear',
        'dde0_grass_free_call',
        'dde0_grass_array_clear',
        'dde0_grass_count_clear',
        'dde0_active_clear_grass',
        'dde0_active_clear_no_grass',
      ]),
    },
    terrainMeshContract: {
      runtimeModeGlobal: '0x00806a19',
      terrainLayerField: 'config+0x2b4',
      separation:
        'runtime geometry/base-material mode is controlled by DAT_00806a19; '
        + 'TerrainLayer independently selects lg vs fallback at FUN_0057f820',
      heightSource: {
        kind: '65x65-row-major',
        verticesPerAxis: 65,
        vertexCount: 65 * 65,
        elementType: 'uint16',
        bytes: 65 * 65 * 2,
        indexFormula: 'localY*65+localX',
      },
      patchSourceWindow: {
        patchesPerAxis: 8,
        patchSeeds: [...PATCH_SEEDS],
        verticesPerPatchAxis: 9,
        verticesPerPatch: 81,
        indexFormula:
          '(patchTileY+patchLocalY)*65+(patchTileX+patchLocalX)',
      },
      modelModes: slotModel.terrainModes,
      modeInputStaticChain:
        'FUN_005683d0 reads DAT_00818938 and config+0x60, writes '
        + 'DAT_00806a19; FUN_00506bb0 clears config+0x60 when DAT_00818938==0; '
        + 'runtime initial values and external writers remain open',
      constants: client.constants,
      anchors: selectAnchors(client, terrainModeAnchorIds),
    },
    resourcePathContract: {
      strings: client.strings.map((entry) => ({
        ...entry,
        bindingBasis: STRING_BINDING_BASIS[entry.id],
      })),
      floorPathConsumerBindings: {
        chunkFields: 'FUN_0057b520',
        basePng: 'FUN_0057e7f0',
        baseDds: 'FUN_0057ead0',
        detailDds: 'FUN_0057e650',
        lightingDispatch: 'FUN_0057f820',
        lightingFallback: 'FUN_0057f6c0',
        layMaskInheritedEvidence: 'FUN_0057fbd0 (E198/E200)',
        highDetailInheritedContext: 'FUN_00578720',
      },
    },
    terrainSamplerContract: {
      lookupRule:
        'scan 0..63 for mainPointer!=0 and uint16 x/y equal to target chunk',
      activeRead: false,
      samplers: TERRAIN_SAMPLERS,
      fieldOffsets: SLOT_FIELDS,
      fieldValidityGate: {
        field: '/f',
        offset: 0x74ae,
        writerMode0: 'FUN_0057b520',
        writerMode1: 'FUN_0057b520',
        reader: 'FUN_00581480',
      },
      anchors: selectAnchors(client, samplerAnchorIds),
    },
    materialContract: {
      tinfoProjection: {
        materialGroup: '(rawByte>>3)&7',
        terrainType: 'rawByte&7',
        projections: slotModel.tinfoProjections,
      },
      effectRule: {
        consumer: 'FUN_00584b30',
        cache:
          'raw byte at zone+0xff84, group at +0xff88, previous type at +0xff8c',
        typeChangedAndType5:
          'FUN_004aeed0(objectType=0x35, code=3, distance=0)',
        typeChangedNon5WithSceneType35:
          'FUN_004aeed0(objectType=0x35, code=4, distance=5.0)',
        typeChangedNon5WithoutSceneType35: 'no effect call',
        firstThreeSceneObjects:
          'scene+0x4a8, stride 0xe, compare word 0x35',
      },
      modelEffects: slotModel.materialEffects,
      anchors: selectAnchors(client, materialAnchorIds),
    },
    inheritedUvContract: {
      evidenceId: 'E198',
      modelProbes: slotModel.inheritedUvProbes,
      expectedProbes: EXPECTED_INHERITED_UV_PROBES,
      matched:
        stableJson(slotModel.inheritedUvProbes)
        === stableJson(EXPECTED_INHERITED_UV_PROBES),
    },
    activeDrawBoundary: {
      proven: [
        'B010 writes active=0/1 while rewriting slot membership',
        'DDE0 clears active during cleanup',
        'FUN_00586160 skips active==1 during full-table eviction',
      ],
      notProven: openBoundary,
    },
    runtimeBoundary: {
      staticOnly: true,
      runtimeClaim: false,
      originalParityClaimed: false,
      open: openBoundary,
    },
  };
  const implementation = {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Define E204 evidence-gated implementation requirements, dependency '
        + 'order, open residuals, prohibited claims and acceptance commands.',
    ),
    requirements,
    dependencyOrder,
    residuals,
    prohibitedClaims,
    acceptance: {
      commands: [
        'node --check gayax-web/scripts/verify-e204-zone299-slot-draw.mjs',
        'node --check gayax-web/test/e204-zone299-slot-draw.test.js',
        'node --test --test-reporter=spec gayax-web/test/e204-zone299-slot-draw.test.js',
        'node gayax-web/scripts/verify-e204-zone299-slot-draw.mjs --write',
        'node gayax-web/scripts/verify-e204-zone299-slot-draw.mjs --verify',
        'node gayax-web/scripts/verify-e204-zone299-slot-draw.mjs',
      ],
      requiredFixtures: [
        'first-empty slot selection ignores active',
        'full-table slot0 active fallback when no inactive slot is farther',
        'full-table tie does not replace slot0 because comparison is strict',
        'x==0 eviction releases main only; x!=0 invokes DDE0 and retains x/y',
        'mode 0 builds 65x65 mesh and PNG profile; mode 1 builds 8x8 patches and DDS profile',
        'patch heights read 9x9 windows from 65x65 row-major source',
        'TerrainLayer==5 selects lg DDS; non-5 selects fallback',
        '/f sampler returns fallback when +0x74ae is zero',
        'tinfo group/type projection and type-5/non-5 effect branches',
        'E198 UV seam and patch overlap probes remain identical',
      ],
    },
    assertionSummary: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputName: 'report.md',
      outputSetMember: true,
      externalCopyByteIdentical: true,
    },
  };
  const reportText = renderReport({
    pins,
    client,
    slotModel,
    assertions,
    totals,
  });
  const contentDocuments = {
    'evidence.json': evidence,
    'slot-draw-contract.json': slotDrawContract,
    'implementation-contract.json': implementation,
  };
  const expectedTexts = {};
  const expectedBuffers = {};
  const files = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = name === 'report.md'
      ? reportText
      : stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    const identity = artifactIdentity(`${OUTPUT_LOGICAL_ROOT}/${name}`, buffer);
    files[name] = {
      kind: name.endsWith('.md') ? 'report-markdown' : 'content-json',
      bytes: identity.bytes,
      lines: identity.lines,
      sha256: identity.sha256,
    };
  }
  const manifest = {
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    artifact: 'manifest',
    evidenceId: ROUND.evidenceId,
    evidenceGrade: 'A-static-binary-contract; C-runtime-open',
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    productChangesApplied: false,
    generatedAt: GENERATED_AT,
    hashAlgorithm: 'sha256',
    inputPinCount: pins.length,
    outputLogicalRoot: OUTPUT_LOGICAL_ROOT,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    contentFileCount: CONTENT_OUTPUT_NAMES.length,
    optionalAnalysisWorkspaces: [...OPTIONAL_ANALYSIS_WORKSPACES],
    files,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    purpose:
      'Bind four E204 peer artifacts including report.md by bytes, lines and '
      + 'SHA-256 while excluding manifest.json from its own content hash and '
      + 'leaving analysis workspace _work unbound.',
    assertions: {
      total: assertions.total,
      passed: assertions.passed,
      failed: assertions.failed,
      ids: assertions.ids,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputName: 'report.md',
      outputSetMember: true,
      externalCopyByteIdentical: true,
    },
    totals,
  };
  const manifestText = stableJson(manifest);
  assertNoSecretPatterns(manifestText, 'manifest.json');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = Buffer.from(manifestText, 'utf8');
  return {
    expectedTexts,
    expectedBuffers,
    documents: {
      ...contentDocuments,
      'report.md': reportText,
      'manifest.json': manifest,
    },
    invariants: {
      assertions,
      totals,
      totalOutputBytes: OUTPUT_NAMES.reduce(
        (sum, name) => sum + expectedBuffers[name].length,
        0,
      ),
    },
    totals,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  const resolved = path.resolve(outputDirectory);
  if (!fs.existsSync(resolved)) {
    return {
      exists: false,
      directoryError: null,
      entries: [],
      optionalWorkspaces: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      optionalWorkspaces: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      optionalWorkspaces: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(resolved, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const optionalWorkspaces = directoryEntries
    .filter((entry) => OPTIONAL_ANALYSIS_WORKSPACES.includes(entry.name))
    .map((entry) => entry.name);
  const unexpectedEntries = directoryEntries
    .filter((entry) => (
      !OUTPUT_NAMES.includes(entry.name)
      && !OPTIONAL_ANALYSIS_WORKSPACES.includes(entry.name)
    ))
    .map((entry) => entry.name);
  const expectedNonRegularEntries = directoryEntries
    .filter((entry) => {
      if (OUTPUT_NAMES.includes(entry.name)) {
        return entry.isSymbolicLink() || !entry.isFile();
      }
      if (OPTIONAL_ANALYSIS_WORKSPACES.includes(entry.name)) {
        return entry.isSymbolicLink() || !entry.isDirectory();
      }
      return false;
    })
    .map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    optionalWorkspaces,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entryNames.includes(name),
    ),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (shape.directoryError !== null) {
    throw new E204Error(
      E204_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
      JSON.stringify(shape),
    );
  }
  if (
    shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E204Error(
      E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
      JSON.stringify(shape),
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const shape = inspectOutputDirectory(outputDirectory);
  rejectUnsafeOutputShape(shape);
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E204Error(
      E204_ERROR_CODES.READBACK_INCOMPLETE,
      JSON.stringify(shape),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    const expectedBuffer = expectedBuffers?.[name]
      ?? Buffer.from(expectedTexts[name], 'utf8');
    let stable = true;
    if (name.endsWith('.json')) {
      try {
        stable = stableJson(JSON.parse(text)) === expectedTexts[name];
      } catch {
        stable = false;
      }
    }
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(buffer),
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E204Error(
      E204_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
      JSON.stringify(mismatches),
    );
  }
  return {
    checked: entries.length,
    matched: entries.length,
    optionalWorkspaces: shape.optionalWorkspaces,
    entries,
  };
}

function assertManagedSibling(targetPath, parentDirectory, prefix) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedParent = path.resolve(parentDirectory);
  requireCondition(
    path.dirname(resolvedTarget) === resolvedParent
      && path.basename(resolvedTarget).startsWith(prefix),
    'unsafe-temp-path',
    resolvedTarget,
  );
}

function safeRemoveManagedDirectory(targetPath, parentDirectory, prefix) {
  if (!fs.existsSync(targetPath)) return;
  assertManagedSibling(targetPath, parentDirectory, prefix);
  fs.rmSync(targetPath, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}

function safeRemoveManagedFile(targetPath, parentDirectory, prefix) {
  if (!fs.existsSync(targetPath)) return;
  assertManagedSibling(targetPath, parentDirectory, prefix);
  fs.rmSync(targetPath, {
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}

function uniqueSiblingPath(parentDirectory, baseName, marker) {
  const token = `${process.pid}-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`;
  return path.join(parentDirectory, `${baseName}${marker}${token}`);
}

export function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e204-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e204-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e204-backup-',
  );
  const movedExisting = [];
  const movedStage = [];
  let outputCreated = false;
  let committed = false;
  let restoreCompleted = false;
  try {
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(stageDirectory, name),
        built.expectedBuffers[name],
      );
    }
    verifyExpectedOutputs(
      stageDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const initialShape = inspectOutputDirectory(resolvedOutput);
    rejectUnsafeOutputShape(initialShape);
    if (!initialShape.exists) {
      fs.mkdirSync(resolvedOutput);
      outputCreated = true;
    }
    fs.mkdirSync(backupDirectory);
    for (const name of OUTPUT_NAMES) {
      const targetPath = path.join(resolvedOutput, name);
      if (!fs.existsSync(targetPath)) continue;
      const stat = fs.lstatSync(targetPath);
      requireCondition(
        stat.isFile() && !stat.isSymbolicLink(),
        E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
        `managed output ${name} is not a regular file`,
      );
      fs.renameSync(targetPath, path.join(backupDirectory, name));
      movedExisting.push(name);
    }
    for (const name of OUTPUT_NAMES) {
      fs.renameSync(
        path.join(stageDirectory, name),
        path.join(resolvedOutput, name),
      );
      movedStage.push(name);
    }
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    committed = true;
  } catch (error) {
    let restoreError = null;
    for (const name of [...movedStage].reverse()) {
      const targetPath = path.join(resolvedOutput, name);
      const stagePath = path.join(stageDirectory, name);
      if (!fs.existsSync(targetPath)) continue;
      try {
        fs.renameSync(targetPath, stagePath);
      } catch (candidate) {
        restoreError ??= candidate;
      }
    }
    for (const name of [...movedExisting].reverse()) {
      const targetPath = path.join(resolvedOutput, name);
      const backupPath = path.join(backupDirectory, name);
      if (!fs.existsSync(backupPath)) continue;
      try {
        if (fs.existsSync(targetPath)) {
          fs.rmSync(targetPath, { force: true });
        }
        fs.renameSync(backupPath, targetPath);
      } catch (candidate) {
        restoreError ??= candidate;
      }
    }
    if (
      outputCreated
      && fs.existsSync(resolvedOutput)
      && fs.readdirSync(resolvedOutput).length === 0
    ) {
      try {
        fs.rmdirSync(resolvedOutput);
      } catch (candidate) {
        restoreError ??= candidate;
      }
    }
    restoreCompleted = restoreError === null;
    if (restoreError) {
      throw new E204Error(
        'output-rollback-failed',
        `${error.message}; rollback=${restoreError.message}; `
          + `backup=${backupDirectory}`,
      );
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(stageDirectory, parentDirectory, stagePrefix);
    if (committed || restoreCompleted) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function writeObsidianReportAtomically(reportPath, built) {
  const resolvedReport = path.resolve(reportPath);
  const parentDirectory = path.dirname(resolvedReport);
  const reportBaseName = path.basename(resolvedReport);
  const stagePrefix = `${reportBaseName}.gayax-e204-report-stage-`;
  const backupPrefix = `${reportBaseName}.gayax-e204-report-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stagePath = uniqueSiblingPath(
    parentDirectory,
    reportBaseName,
    '.gayax-e204-report-stage-',
  );
  const backupPath = uniqueSiblingPath(
    parentDirectory,
    reportBaseName,
    '.gayax-e204-report-backup-',
  );
  const expectedBuffer = built.expectedBuffers['report.md'];
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  try {
    fs.writeFileSync(stagePath, expectedBuffer);
    requireCondition(
      fs.readFileSync(stagePath).equals(expectedBuffer),
      'report-stage-mismatch',
      stagePath,
    );
    if (fs.existsSync(resolvedReport)) {
      const stat = fs.lstatSync(resolvedReport);
      requireCondition(
        stat.isFile() && !stat.isSymbolicLink(),
        'unsafe-report-path',
        resolvedReport,
      );
      requireCondition(
        !fs.existsSync(backupPath),
        'report-backup-path-collision',
        backupPath,
      );
      fs.renameSync(resolvedReport, backupPath);
      movedExisting = true;
    }
    fs.renameSync(stagePath, resolvedReport);
    movedStage = true;
    requireCondition(
      fs.readFileSync(resolvedReport).equals(expectedBuffer),
      'report-readback-mismatch',
      resolvedReport,
    );
    committed = true;
    if (movedExisting) {
      assertManagedSibling(backupPath, parentDirectory, backupPrefix);
      fs.rmSync(backupPath, {
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedReport)) {
      try {
        fs.renameSync(resolvedReport, stagePath);
        movedStage = false;
      } catch {
        committed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedReport)) {
      fs.renameSync(backupPath, resolvedReport);
      movedExisting = false;
    }
    throw error;
  } finally {
    safeRemoveManagedFile(stagePath, parentDirectory, stagePrefix);
    if (committed && movedExisting) {
      safeRemoveManagedFile(backupPath, parentDirectory, backupPrefix);
    }
  }
}

export function verifyObsidianReport(reportPath, built) {
  const resolved = path.resolve(reportPath);
  requireCondition(
    fs.existsSync(resolved),
    E204_ERROR_CODES.REPORT_MISSING,
    resolved,
  );
  const stat = fs.lstatSync(resolved);
  requireCondition(
    stat.isFile() && !stat.isSymbolicLink(),
    'unsafe-report-path',
    resolved,
  );
  const buffer = fs.readFileSync(resolved);
  const expected = built.expectedBuffers['report.md'];
  assertNoSecretPatterns(buffer.toString('utf8'), 'readback/report.md');
  requireCondition(
    buffer.equals(expected),
    E204_ERROR_CODES.REPORT_MISMATCH,
    resolved,
  );
  return artifactIdentity(REPORT_RELATIVE_PATH, buffer);
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E204Error(
    E204_ERROR_CODES.UNSUPPORTED_ARGUMENTS,
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function rootPath(relativePath) {
  return path.join(REPO_ROOT, ...relativePath.split('/'));
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E204_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E204_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const reportPath = process.env.GAYAX_E204_REPORT_PATH
      ? path.resolve(process.env.GAYAX_E204_REPORT_PATH)
      : rootPath(REPORT_RELATIVE_PATH);
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E204Error(
        E204_ERROR_CODES.READBACK_INCOMPLETE,
        JSON.stringify(initialShape),
      );
    }
    if (!writeMode && !fs.existsSync(reportPath)) {
      throw new E204Error(E204_ERROR_CODES.REPORT_MISSING, reportPath);
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
      writeObsidianReportAtomically(reportPath, built);
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const reportIdentity = verifyObsidianReport(reportPath, built);
    const outputIdentity = Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        artifactIdentity(
          `${OUTPUT_LOGICAL_ROOT}/${name}`,
          built.expectedBuffers[name],
        ),
      ]),
    );
    const manifestIdentity = outputIdentity['manifest.json'];
    const result = {
      mode: writeMode ? 'write' : 'readback',
      evidenceId: ROUND.evidenceId,
      parentEvidenceIds: [...ROUND.parentEvidenceIds],
      round: ROUND.round,
      issue: ROUND.issue,
      issueMappingStatus: ROUND.issueMappingStatus,
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      assertions: built.invariants.assertions,
      readback: {
        checked: readback.checked,
        matched: readback.matched,
        optionalAnalysisWorkspaces: readback.optionalWorkspaces,
        entries: readback.entries,
        manifestSelfExcluded: true,
      },
      obsidianReport: {
        path: REPORT_RELATIVE_PATH,
        bytes: reportIdentity.bytes,
        lines: reportIdentity.lines,
        sha256: reportIdentity.sha256,
        matched: true,
      },
      files: outputIdentity,
      manifest: {
        bytes: manifestIdentity.bytes,
        lines: manifestIdentity.lines,
        sha256: manifestIdentity.sha256,
      },
      totals: built.totals,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: true,
        externalCopyByteIdentical: true,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E204Error) {
      process.stderr.write(`${error.name}: ${error.message}\n`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  const scriptPath = path.resolve(SCRIPT_PATH);
  const entryPath = path.resolve(process.argv[1]);
  return process.platform === 'win32'
    ? scriptPath.toLowerCase() === entryPath.toLowerCase()
    : scriptPath === entryPath;
}

if (isDirectExecution()) {
  runMain();
}
