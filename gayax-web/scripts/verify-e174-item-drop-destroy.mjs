#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TextDecoder } from 'node:util';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

import {
  parseLegacyFrm,
  readLegacyTableBuffers,
} from './legacy-mysql.js';
import {
  Elf32Image,
  assertAllAssertionsPassed,
  countLines,
  decodeInstruction,
  filePin,
  sha256,
  stableJson,
} from './verify-e161-mob-rail-path-patrol-residuals.mjs';

export {
  Elf32Image,
  assertAllAssertionsPassed,
  countLines,
  decodeInstruction,
  filePin,
  sha256,
  stableJson,
};

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const repoRoot = path.resolve(scriptDirectory, '..', '..');

export const WORK_ITEM = 'E174';
export const ISSUE = null;
export const ROUND_INDEX = 155;
export const ROUND_DATE = '2026-12-20';
export const FIXED_TIMESTAMP = '2026-12-20T00:00:00.000Z';
export const STATUS = 'B-partial';
export const ROUTES = Object.freeze(['RR-16-U02', 'RR-16-U05', 'RR-16-U06']);

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e174-item-drop-destroy';
export const ARTIFACT_DIRECTORY_RELATIVE =
  `${OUTPUT_DIRECTORY_RELATIVE}/artifact`;
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e174-item-drop-destroy.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e174-item-drop-destroy.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-155-RR-16-U02-U05-U06-E174-手持物DropDestroyPickTake静态合同.md';

export const OUTPUT_DIRECTORY = path.join(repoRoot, OUTPUT_DIRECTORY_RELATIVE);
export const ARTIFACT_DIRECTORY = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e174-item-drop-destroy',
  'artifact',
);

export const ARTIFACT_NAMES = Object.freeze([
  'contract.json',
  'evidence.json',
  'manifest.json',
  'residuals.json',
  'schema.json',
]);
export const CONTENT_ARTIFACT_NAMES = Object.freeze(
  ARTIFACT_NAMES.filter((name) => name !== 'manifest.json'),
);

export const SCHEMA_DOCUMENT_SCHEMA =
  'gayax-e174-item-drop-destroy-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e174-item-drop-destroy-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e174-item-drop-destroy-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e174-item-drop-destroy-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e174-item-drop-destroy-manifest-v1';

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  networkAccess: false,
  sourceBinaryExecuted: false,
  databaseAccessed: false,
  serviceStartedOrStopped: false,
  guiUsed: false,
  productCodeModified: false,
  existingEvidenceModified: false,
  liveServerClaimed: false,
  productionEquivalentClaimed: false,
  gitHistoryModified: false,
  sharedIndexesModified: false,
  subagentsUsed: 1,
});

const clientPath = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const zonedPath = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
  'zoned',
);
const itemFrmPath = path.join(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-server',
  'mysql',
  'NewWorld',
  'Item.frm',
);
const itemMydPath = path.join(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-server',
  'mysql',
  'NewWorld',
  'Item.MYD',
);
const strdefPath = path.join(
  repoRoot,
  'gayax-web',
  'imports',
  'gayax-client',
  'lang',
  '936',
  'strdef.txt',
);

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'client_bin',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: clientPath,
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: zonedPath,
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    id: 'item_frm',
    role: 'canonical-item-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Item.frm',
    filePath: itemFrmPath,
    bytes: 13_603,
    lines: 51,
    sha256:
      '32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83',
  }),
  Object.freeze({
    id: 'item_myd',
    role: 'canonical-item-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Item.MYD',
    filePath: itemMydPath,
    bytes: 10_373_202,
    lines: 3_812,
    sha256:
      'e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c',
  }),
  Object.freeze({
    id: 'strdef',
    role: 'canonical-client-gbk-string-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/strdef.txt',
    filePath: strdefPath,
    bytes: 17_794,
    lines: 1_422,
    sha256:
      '90a2d19661d04a86b60ff2ffeee7098556f25ec9b401f6582d465776e7d76692',
  }),
  Object.freeze({
    id: 'legacy_mysql_helper',
    role: 'frozen-frm-myd-parser',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    filePath: path.join(repoRoot, 'gayax-web', 'scripts', 'legacy-mysql.js'),
    bytes: 8_474,
    lines: 304,
    sha256:
      '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
  }),
  Object.freeze({
    id: 'e161_script',
    role: 'frozen-elf32-decoder-and-hash-helpers',
    logicalPath:
      'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
    filePath: path.join(
      repoRoot,
      'gayax-web',
      'scripts',
      'verify-e161-mob-rail-path-patrol-residuals.mjs',
    ),
    bytes: 176_885,
    lines: 5_085,
    sha256:
      '9d41ef692e334f98067fbd781320c4e57eca2a17c86244d7611b560cc5395b03',
  }),
  Object.freeze({
    id: 'e106_evidence',
    role: 'frozen-e106-held-item-evidence',
    logicalPath:
      'gayax-web/output/reverse-e106-zoned-handlers/evidence.json',
    filePath: path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e106-zoned-handlers',
      'evidence.json',
    ),
    bytes: 175_303,
    lines: 6_119,
    sha256:
      'aeb68288729524b9514867990304909b3a668570cfdb08dad748da23655803ba',
  }),
  Object.freeze({
    id: 'e106_report',
    role: 'frozen-e106-reported-contract',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-56-RR-16-U02-U05-U06-E106-zoned高频handler状态机与opaque-payload静态合同.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-56-RR-16-U02-U05-U06-E106-zoned高频handler状态机与opaque-payload静态合同.md',
    ),
    bytes: 33_684,
    lines: 476,
    sha256:
      '3642dc48baee90a5d19b96403e1e2990c876e681406a90e34dc9cba439a1a265',
  }),
  Object.freeze({
    id: 'e109_evidence',
    role: 'frozen-e109-pick-and-state-evidence',
    logicalPath:
      'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json',
    filePath: path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e109-state-refresh-handlers',
      'evidence.json',
    ),
    bytes: 290_770,
    lines: 9_967,
    sha256:
      'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f',
  }),
  Object.freeze({
    id: 'e109_report',
    role: 'frozen-e109-reported-contract',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-57-RR-16-U04-U02-U05-E109-状态刷新与拾取handler静态合同逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-57-RR-16-U04-U02-U05-E109-状态刷新与拾取handler静态合同逆向.md',
    ),
    bytes: 32_379,
    lines: 465,
    sha256:
      '9a460794d294c93f90a11dc4785b2b2cb6a00fdcfc7c7865588f461907d124f2',
  }),
  Object.freeze({
    id: 'e118_evidence',
    role: 'frozen-e118-take-and-wire-evidence',
    logicalPath:
      'gayax-web/output/reverse-e118-protocol-handlers/evidence.json',
    filePath: path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e118-protocol-handlers',
      'evidence.json',
    ),
    bytes: 644_931,
    lines: 21_529,
    sha256:
      'e8998dbcde89158dcac2f79cef6ee6586b17eb95f561498e71e9b6a3aae050ae',
  }),
  Object.freeze({
    id: 'e118_report',
    role: 'frozen-e118-reported-contract',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-70-RR-16-E118-协议高频handler状态机与ABI静态闭环.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-70-RR-16-E118-协议高频handler状态机与ABI静态闭环.md',
    ),
    bytes: 23_751,
    lines: 362,
    sha256:
      '11feeeea77af19e94309e12d1b9327c549bbde8efab33a73ac4ba6547692fe4e',
  }),
  Object.freeze({
    id: 'e102_contract',
    role: 'frozen-e102-keymap-contract',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/input-shortcuts-contract.json',
    filePath: path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e102-input-shortcuts',
      'input-shortcuts-contract.json',
    ),
    bytes: 70_469,
    lines: 3_334,
    sha256:
      'acff5abe09a3191fa036cb15dc4c5abec1a382bf75dcb3a714f0184a4c042107',
  }),
  Object.freeze({
    id: 'e102_evidence',
    role: 'frozen-e102-keymap-evidence',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/evidence.json',
    filePath: path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e102-input-shortcuts',
      'evidence.json',
    ),
    bytes: 198_695,
    lines: 6_890,
    sha256:
      '0025e678acde5665d4056d4956726c86d635e4d6d07ea7b7ca558864514c92dd',
  }),
  Object.freeze({
    id: 'e102_report',
    role: 'frozen-e102-reported-contract',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    ),
    bytes: 29_729,
    lines: 470,
    sha256:
      'ea1a1f445940eca92aad656934b3d7b84b30ded54f7692b27da56897dcbb0b52',
  }),
  Object.freeze({
    id: 'w052b_report',
    role: 'frozen-w052b-browser-witness-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-146-RF-W052B-背包施放与永久丢弃真实浏览器验收.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-19-146-RF-W052B-背包施放与永久丢弃真实浏览器验收.md',
    ),
    bytes: 3_982,
    lines: 57,
    sha256:
      'd4c341e04a51a78787da0ff33fe0b0f6def991f6c6b61201921d698d1e105171',
  }),
]);

export const CLIENT_PE_PIN = Object.freeze({
  imageBase: 0x00400000,
  peOffset: 0x148,
  machine: 0x014c,
  numberOfSections: 5,
  optionalHeaderSize: 0x00e0,
  optionalMagic: 0x010b,
  textVirtualAddress: 0x00401000,
  textFileOffset: 0x00001000,
  textVirtualBytes: 0x26c962,
  textRawBytes: 0x26d000,
  textSha256:
    '20329a5dc5f17011d95a4ad85d8aebcc904eedc89989a193f3b009a6d3b16826',
});

export const CLIENT_BUILDER_SPECS = Object.freeze([
  Object.freeze({
    id: 'pick',
    name: 'PickItem_builder_8013',
    address: 0x00450bd0,
    bytes: 115,
    sha256:
      '5071882eba0f498c5d55e3b1c94b9db610785c4e1ec91e14c04aae64337640ae',
    instructionCount: 30,
    opcode: 0x8013,
    declaredLength: 10,
    wireBytes: 14,
    payloadBytes: 6,
    returnImmediate: 8,
    indirectCallAddress: 0x00450c39,
    directCallSites: Object.freeze([0x00450bea, 0x00450bef]),
    fields: Object.freeze([
      Object.freeze({ offset: 0, bytes: 2, field: 'magic', value: 0xb38c }),
      Object.freeze({ offset: 2, bytes: 2, field: 'declaredLength' }),
      Object.freeze({ offset: 4, bytes: 2, field: 'opcode' }),
      Object.freeze({ offset: 6, bytes: 2, field: 'timecodeWhenTimerNonzero' }),
      Object.freeze({ offset: 8, bytes: 2, field: 'spawnId' }),
      Object.freeze({ offset: 10, bytes: 1, field: 'arg1' }),
      Object.freeze({ offset: 11, bytes: 1, field: 'residueUnwritten' }),
      Object.freeze({ offset: 12, bytes: 2, field: 'arg2' }),
    ]),
  }),
  Object.freeze({
    id: 'take',
    name: 'TakeHeld_builder_8030',
    address: 0x00450c50,
    bytes: 113,
    sha256:
      '93fc92ce0e251c04ebf36be7d50d27d6049da357a0f50e71ac189e4d05039c66',
    instructionCount: 30,
    opcode: 0x8030,
    declaredLength: 8,
    wireBytes: 12,
    payloadBytes: 4,
    returnImmediate: 8,
    indirectCallAddress: 0x00450cb7,
    directCallSites: Object.freeze([0x00450c6a, 0x00450c6f]),
    fields: Object.freeze([
      Object.freeze({ offset: 0, bytes: 2, field: 'magic', value: 0xb38c }),
      Object.freeze({ offset: 2, bytes: 2, field: 'declaredLength' }),
      Object.freeze({ offset: 4, bytes: 2, field: 'opcode' }),
      Object.freeze({ offset: 6, bytes: 2, field: 'timecodeWhenTimerNonzero' }),
      Object.freeze({ offset: 8, bytes: 2, field: 'spawnId' }),
      Object.freeze({ offset: 10, bytes: 1, field: 'slotType' }),
      Object.freeze({ offset: 11, bytes: 1, field: 'slotNo' }),
    ]),
  }),
  Object.freeze({
    id: 'drop',
    name: 'DropHeld_builder_8029',
    address: 0x00450cd0,
    bytes: 95,
    sha256:
      'c9ed42efa601025cebd401e2937870e40eb7433ee451deaaa659d6e026d1534c',
    instructionCount: 26,
    opcode: 0x8029,
    declaredLength: 6,
    wireBytes: 10,
    payloadBytes: 2,
    returnImmediate: 0,
    indirectCallAddress: 0x00450d27,
    directCallSites: Object.freeze([0x00450cea, 0x00450cef]),
    fields: Object.freeze([
      Object.freeze({ offset: 0, bytes: 2, field: 'magic', value: 0xb38c }),
      Object.freeze({ offset: 2, bytes: 2, field: 'declaredLength' }),
      Object.freeze({ offset: 4, bytes: 2, field: 'opcode' }),
      Object.freeze({ offset: 6, bytes: 2, field: 'timecodeWhenTimerNonzero' }),
      Object.freeze({ offset: 8, bytes: 2, field: 'spawnId' }),
    ]),
  }),
  Object.freeze({
    id: 'destroy',
    name: 'DestroyHeld_builder_802f',
    address: 0x00452320,
    bytes: 96,
    sha256:
      'd14796044cac44d5d25df971da25904d02552b8a8d990c8544e6890c0630feed',
    instructionCount: 27,
    opcode: 0x802f,
    declaredLength: 6,
    wireBytes: 10,
    payloadBytes: 2,
    returnImmediate: 0,
    indirectCallAddress: 0x00452377,
    directCallSites: Object.freeze([0x0045233a, 0x0045233f]),
    fields: Object.freeze([
      Object.freeze({ offset: 0, bytes: 2, field: 'magic', value: 0xb38c }),
      Object.freeze({ offset: 2, bytes: 2, field: 'declaredLength' }),
      Object.freeze({ offset: 4, bytes: 2, field: 'opcode' }),
      Object.freeze({ offset: 6, bytes: 2, field: 'timecodeWhenTimerNonzero' }),
      Object.freeze({ offset: 8, bytes: 2, field: 'spawnId' }),
    ]),
  }),
]);

export const CLIENT_CALL_SITE_SPECS = Object.freeze([
  Object.freeze({ site: 0x0044c9fb, target: 0x00450bd0, builder: 'pick' }),
  Object.freeze({ site: 0x0045a669, target: 0x00450bd0, builder: 'pick' }),
  Object.freeze({ site: 0x00479cd3, target: 0x00450c50, builder: 'take' }),
  Object.freeze({ site: 0x00479dc5, target: 0x00450bd0, builder: 'pick' }),
  Object.freeze({ site: 0x00479f20, target: 0x00450bd0, builder: 'pick' }),
  Object.freeze({ site: 0x0047c5e7, target: 0x00450c50, builder: 'take' }),
  Object.freeze({ site: 0x0047c9d2, target: 0x00450bd0, builder: 'pick' }),
  Object.freeze({ site: 0x0048308f, target: 0x00452320, builder: 'destroy' }),
  Object.freeze({ site: 0x004833b8, target: 0x00450bd0, builder: 'pick' }),
  Object.freeze({ site: 0x00483426, target: 0x00450cd0, builder: 'drop' }),
]);

export const ACTION_TABLE_SPEC = Object.freeze({
  selectorAddress: 0x00480c60,
  tableBase: 0x004842e4,
  baseCommand: 0x2ffc,
});

export const ACTION_ENTRY_SPECS = Object.freeze([
  Object.freeze({
    command: 0x300b,
    target: 0x00482f01,
    role: 'runtime-keymap-action-labelled-Destroy-but-not-held-destroy-branch',
  }),
  Object.freeze({
    command: 0x300c,
    target: 0x00483079,
    role: 'destroy-held-branch-check-and-builder',
  }),
  Object.freeze({
    command: 0x3015,
    target: 0x00482fdd,
    role: 'production-material-confirm-selection-command-0x300c',
  }),
  Object.freeze({
    command: 0x302b,
    target: 0x004833ac,
    role: 'pick-builder-branch',
  }),
  Object.freeze({
    command: 0x302d,
    target: 0x00483424,
    role: 'drop-builder-branch',
  }),
  Object.freeze({
    command: 0x302e,
    target: 0x00483783,
    role: 'not-a-builder-branch-excluded-from-e174-builder-contract',
  }),
]);

export const KEYMAP_SPEC = Object.freeze({
  sourceAddress: 0x00803290,
  sourceRows: 47,
  sourceRowBytes: 32,
  sourcePairsPerRow: 4,
  sourcePairBytes: 8,
  sourceSha256:
    '576ae5348967228f4bc66abcb906d7805c19b9d5261e847eca0a56cfc23c5c36',
  runtimeAddress: 0x00803888,
  runtimeRows: 78,
  runtimeRowBytes: 36,
  runtimeRawSha256:
    '37cb0653d81e9dafd453f903e23eb4f2760c7cd4dce55b76ed966d387328e02e',
  runtimePostConstructorSha256:
    '45b06de3486825f3b7b3bc043ba834274219f3504477fdc3dfaae91d8b050081',
  constructorAddress: 0x005020f0,
  constructorBytes: 62,
  constructorSha256:
    'bc4229f2442734998ce763de23e0a497bf5495b4079b44cd1798e1bde4199ee0',
  forcedModifierRows: Object.freeze([34, 40]),
  forcedModifier: 0xf000,
});

export const CLIENT_BYTE_ANCHOR_SPECS = Object.freeze([
  ['pick.magic', 0x00450bdb, '66c74424048cb3'],
  ['pick.length', 0x00450c03, '66c74424060a00'],
  ['pick.opcode', 0x00450c0a, '66c74424081380'],
  ['pick.spawn', 0x00450c11, '668b08668b44241c'],
  ['pick.args', 0x00450c1e, '8b4e0466894424108854240e'],
  ['pick.ret8', 0x00450c40, 'c20800'],
  ['take.magic', 0x00450c5b, '66c74424048cb3'],
  ['take.length', 0x00450c83, '66c74424060800'],
  ['take.opcode', 0x00450c8a, '66c74424083080'],
  ['take.spawn', 0x00450c91, '668b088a442418'],
  ['take.args', 0x00450c94, '8a44241866894c240c8b4e048844240f8854240e'],
  ['take.ret8', 0x00450cbe, 'c20800'],
  ['drop.magic', 0x00450cdb, '66c74424048cb3'],
  ['drop.length', 0x00450d02, '66c74424060600'],
  ['drop.opcode', 0x00450d09, '66c74424082980'],
  ['drop.spawn', 0x00450d10, '668b0866894c240c'],
  ['drop.ret', 0x00450d2e, 'c3'],
  ['destroy.magic', 0x0045232b, '66c74424048cb3'],
  ['destroy.length', 0x00452352, '66c74424060600'],
  ['destroy.opcode', 0x00452359, '66c74424082f80'],
  ['destroy.spawn', 0x00452360, '668b0866894c240c'],
  ['destroy.ret', 0x0045237e, 'c3'],
  ['action.300c.gate', 0x00483079, '8b83e40000006683b8569c0000000f84750f00008bcbe88cf2fcff'],
  ['action.3015.confirm', 0x0048304f, '6a006a006a01680c3000008d94245002000052506a00e836e00c00'],
  ['action.302b.pick', 0x004833ac, '8b942448030000526a0c8bcbe813d8fcff5f5e5d'],
  ['action.302d.drop', 0x00483424, '8bcbe8a5d8fcff5f5e5d33c05b81'],
  ['action.302e.other', 0x00483783, '8b94244c0300008b8424480300005225ffff0000508bcbe811220000'],
  ['confirm.resolve', 0x00479c85, '682e3000005555682d300000565055e807740d005f5e5db0015b59c2'],
  ['event.3015', 0x00525523, '6a006a006a006a006a016815300000e8194cfdff5f'],
].map(([id, address, hex]) => Object.freeze({ id, address, hex })));

export const SERVER_FUNCTION_SPECS = Object.freeze([
  ['drop_helditem_announce', 0x080cd0d4, 496, 151, '8e72e75c3b6528cc7d6f9e1da1b8a2b9624c81bfefd1e42457524924d3807dae'],
  ['DoUpDropHeld', 0x080cd2c4, 217, 61, '43587a09a174ed437d0cd2065f0897be0d4557c03c14feab660befb7d571dc79'],
  ['DoUpDestroyHeld', 0x080cd8e4, 369, 106, 'f43c1e46eae0f9b7f323d1e3d93d157c3592b3dc45ade71dfd46ac46c4c72c5e'],
  ['DoUpTakeHeld', 0x080cdb8c, 1032, 319, 'f381f01a42e07ea244ad96646bb855f35505f03a83d1c57f76deeaa1ae3ab5d0'],
  ['check_slot_item_attribute', 0x08096958, 1059, 329, '9bc455165289777d6855d87964c815d9dc4255e877a784b18f21374b164c95a9'],
  ['get_slot_pointer', 0x08096608, 683, 209, '6cbd06e6430c86fb68a1e4bfa78d55b995b82a1b465638044d54778968dcfd86'],
  ['del_item_by_slottypeno', 0x081165ec, 1427, 460, '3080d72822e4a67960dc0a83923294d9be4994c58543b0d2627b4a5b2d85e5e3'],
  ['db_log', 0x08119a9c, 195, 54, 'a2cc03e8484a3e9f85d0680ad2f1595dbc338524c4ec101294a2ccb67b7e64a4'],
  ['request_save_player_item', 0x0807d4d0, 62, 18, '2343787bafae57e361d2218c64e0b8eb714be3c1d1ea0ff86606ccb3f50db1e3'],
  ['save_player', 0x0807d710, 937, 276, 'b5600e515a2b3303a1df7c30542ef53f2e5c03759b720219567bfd0a1e400b41'],
  ['DoUpPickItem', 0x080cc6a4, 398, 131, 'e8bba232a5564f5bebe1275ff255cef720d5b31be7548e3ac15d5be2ca688385'],
  ['PickItem_ground', 0x080cc928, 1273, 408, 'f79ba7cbbf6cf9d0db81c3c60e46ddc1afdb69735de8cd09f73215daa04da9f1'],
  ['PickItem_internal', 0x080cc250, 1106, 350, 'd71ae7a4ee1337d30e215565c077a3d47ad3ee29a0a8b727a710d5a22b6c7027'],
  ['PickItem_bank', 0x080f6a10, 713, 224, '0b109eb3c741a5d43d79d8effd68925d10b82455bf4366ddc7f865c7b1c74dd9'],
  ['PickItem_loot', 0x080c8b4c, 1681, 518, '1f2b262ba1ad7b7173bbdf94324f4741ac9fec87a0d9136ae2d0f331ab7e7992'],
  ['DoQueryPickNoDrop', 0x080d02e8, 141, 41, 'a5b507b73ee6d5f2c924160cbec44dc41179b98f44149a392f44590663fb29c7'],
  ['send_PickItem', 0x080d0378, 154, 53, '23a2dfa4e63917584a51ab436270f7aa9fd7338e3bd084a087d5b58294e5efb2'],
  ['DoPickItem', 0x080cff88, 141, 41, '97ab0435c5b0ced294694d9b63177d687ad40b8e8ffcb12af8da1c222901a163'],
  ['check_item_lore_spawn', 0x080cc834, 242, 82, 'f72779cf55b0ce36a2f487f0b323a04eadb2b2ca1660768b99464dd552409661'],
  ['check_loreitem_spawn', 0x080968b4, 163, 53, '8702a04440e8c8c827a354c15b0482f31c5a1832ec11e4bbc7961ea6e32b760e'],
  ['send_MsgNoArg', 0x080df534, 43, 16, '0c0c5ee4181cf915b471f782654bf633bf0acb45d035733c9221111df485745d'],
  ['DoMsgNoArg', 0x080df414, 141, 41, '19d239bcd089b53d4486e861705cd8adb9d47988dc86c6898d87324943c805c3'],
  ['DoDropHeld', 0x080d0018, 141, 41, '84ca000cf69f9aca9d1d291f8cc0f3a43a82966cd054a0d1c221d049bf3b43a0'],
  ['DoDestroyHeld', 0x080d00a8, 141, 41, '9d3031f6a5ee9d98dae599ed35c64e815810a8fe368d14d74fe41c4537c195e0'],
  ['DoTakeHeld', 0x080d0138, 141, 41, '7c1875f3edbec2e4e8aca849e208e539f7940303d214af18cacd475a36f81075'],
  ['is_valid_slotno', 0x080cda58, 307, 98, '3f2c701f6305101c56e27c8bd34890c8101203128a69ef1b192974ffae6565ea'],
  ['find_spawn', 0x08088454, 55, 20, 'f61be3a20fd0e0149d22931c0284208693e55aad3a42f11023cae1a099e03afe'],
  ['find_spawn_skey', 0x0808858c, 63, 24, '6304b88e344d60adea3197f98088afaa519fc5e316c160fb1726e6469d1f65d6'],
  ['find_session_spawnpointer', 0x08077668, 114, 37, '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1'],
  ['get_itemins_by_slottypeno', 0x08115e80, 130, 47, 'ab6760774d09d3213f68b73ce25b0db93ab1462921114892e0f0b8727ea86332'],
  ['add_item', 0x08095150, 60, 17, 'a98d3b5c0bb03bf85b50f3b06f3a6e42cc9515b8c3fbe26ebfb5bca962faa72a'],
  ['make_item_from_playerslot', 0x080cce24, 687, 218, 'e1554e10af70c2cb72af27db944744a9744cb167bcc348785c6d2bd1fd1de52f'],
  ['make_spawn_item', 0x0808a8e8, 354, 94, '4532f58abffd590f3cbe1c3a99d578a03204301752abf5898edcb9b2aa581dc8'],
  ['add_spawn', 0x08088868, 130, 38, '3bc85d5ed8cd8440a83d97a4f031aef6edd09b1f72e55a9a85a1b6b2fbc80c8b'],
  ['send_zone_spawn_all', 0x0808d940, 233, 75, 'f1acdda004d2c23fd141bb5a259761e5077cbbd6e536c7ca2e05bf7a93b0f678'],
  ['count_itemins', 0x08115ca0, 91, 31, 'e4497837cb549acfb74871b763269171644ce1d3d6f3655f9f1cff962f53d52f'],
  ['get_items_idx', 0x081159cc, 408, 122, 'c0247d9306252bfff65ed5f5f06cd3de17c2e7a2e9b7bb676301108c21cdf3ce'],
  ['get_itemins_by_items_idx', 0x08115e48, 54, 19, '754c28d6409b60a6c6ba44287250abce7301cb20e5ed7f441458589969dcb7ee'],
  ['find_itembase', 0x08096550, 183, 62, '90fe3c95ed7ebf6884b5c91b007157f6498d99559fdef5b61ca2607ba091a8ba'],
  ['is_spawn_casting', 0x080a1088, 84, 26, '991633db91e1af749cd32af41d0f643603a27a2d2c7c6aede91a3e2f87b8bfdd'],
  ['take_helditem_auto', 0x080cdf94, 548, 175, 'b7cfa0cfe4692181414a4d4c336ce47e974808ab3a1fc287696b226ab3ee92c3'],
  ['take_helditem_equip', 0x080ce1b8, 724, 225, 'd4c807470251fac555bdbe288cf034e5ed9e70dd6eee7bd8420e15ca0070abe3'],
  ['take_helditem_cslot', 0x080ce48c, 541, 179, 'b5f0196518c522ffe59031906ceea1f6f348930985a62a7781674082a1419bde'],
  ['take_helditem_citem', 0x080ce6ac, 863, 288, '9d883ec95326e43ef2016cb1910481ecaedf47c01ef211f70ff5ffaeadc67d5f'],
  ['take_helditem_bslot', 0x080f6cdc, 902, 291, '2cdeca49ee581fbd81c56e7941cea27200589bd7e8813517feda046ab1099331'],
  ['take_helditem_bitem', 0x080f797c, 969, 315, 'da1d04e9e496d46707ef8fddf466a6cb74e8d41a92f39a390e2024d146099dbd'],
  ['take_helditem_tslot', 0x080cea0c, 992, 312, 'e8468ce90cb54e868bb18920d34dd5b29da554305908e202b2e56b04e22b7a2a'],
  ['is_trading', 0x080f1390, 83, 27, '11d400b4fd56484c86b364c1f2c6c0e3e64fd171138eccc215ad7c0c334ca94a'],
  ['calc_items_weight_by_slottypeno', 0x080873b4, 821, 261, 'ff2e67ea6d840ae6a295f035e0752375276177266e78a6644df54749357858f1'],
  ['dec_player_items_weight', 0x080876ec, 311, 103, '121b13160eb5ef87e4c58cb2f1f2a83062e2c42ee3ce7903988beb3cd1596fcb'],
  ['inc_player_items_weight', 0x080871a8, 403, 130, '481fa6a38e9022ca9de574cc06be912cfd304a748bc6e2c41657cf2664d86b1b'],
].map(([name, address, bytes, instructionCount, digest]) =>
  Object.freeze({ id: name, name, address, bytes, instructionCount, sha256: digest }),
));

export const SERVER_BYTE_ANCHOR_SPECS = Object.freeze([
  ['drop.invalid_type', 0x080cd0e2, '668b400425feff00006683f802'],
  ['drop.empty_hand', 0x080cd0fd, '668b80c4050000668945ce66837dce00'],
  ['drop.attr_args', 0x080cd170, '6a026a086a06ff7508e8da97fcff83c41083f8017522'],
  ['drop.attr_reject', 0x080cd186, '83ec046a1068820000008b45d4ff30e89a23010083c410'],
  ['drop.weight_before_alloc', 0x080cd1a8, '83ec046a086a06ff7508e8fda1fbff83c410d95dd083ec08ff75d0ff7508e821a5fbff83c41083ec046a086a06ff7508'],
  ['drop.make_item_call', 0x080cd1d8, 'e847fcffff'],
  ['drop.add_item_call', 0x080cd1fa, 'e8517ffcff'],
  ['drop.make_spawn_call', 0x080cd208, 'e8dbd6fbff'],
  ['drop.spawn_fail_free', 0x080cd22c, '83ec0cff75f4e8a9cef7ff83c410b800000000e97e000000'],
  ['drop.db_log_call', 0x080cd276, '83ec0c6a0b6a048b45f4ff70086a02ff75ece80fc80400'],
  ['drop.up_state_gates', 0x080cd307, '8b45fc83b884010000040f84840000008b45fc83b8840100000574788b45fc83b88401000006746c8b45fc83b8840100000275308b45fc83b8880100000174548b45fc83b8880100000574488b45fc83b88801000009743c8b45fc83b8880100000d'],
  ['drop.return_save', 0x080cd37b, '83f8017404eb1989f68b45fc8b40148945f8'],
  ['destroy.spawn_missing_log', 0x080cd908, '83ec088b450c0fb74008506860271508e8ef72f9ff83c410'],
  ['destroy.flag_gate', 0x080cd928, '8b45f48b8070010000250002000085c07406'],
  ['destroy.state2_no_sub13', 0x080cd970, '8b45f483b8840100000275308b45f483b888010000010f84c70000008b45f483b888010000050f84b70000008b45f483b888010000090f84a7000000'],
  ['destroy.db_before_delete', 0x080cd9d4, '83ec0c6a0f6a048b45ccff70086a02ff75d4e8b1c0040083c42083ec046a086a06ff75f4e8ef8b040083c41089c0'],
  ['destroy.delete_call', 0x080cd9ee, '83ec046a086a06ff75f4e8ef8b040083c41089c08945d0837dd0007505'],
  ['destroy.downlink_save', 0x080cda10, '8b450c668b4008668945e083ec088d45d850ff7508e87e26000083c41083ec0cff75d4e898fafaff'],
  ['take.validator', 0x080cdb97, '83ec088b450c83c00b508b450c0fb6400a50e8aafeffff83c41089c083f8017428'],
  ['take.spawn_type', 0x080cdbf3, '837dfc0074178b45fc668b400425feff00006683f8027505'],
  ['take.flags', 0x080cdc28, '8b45fc8b807001000025803a000085c07406'],
  ['take.held_index', 0x080cdc49, '83ec046a086a06ff75f8e8747d040083c41089c08945f4837df4007906'],
  ['take.type6_battle_gate', 0x080cddd9, '8b45e883780c00742a8b45e88b550c660fb6520a6639501875198b450c660fb6500b8b45e8663b501a7508e9890100008d76008b45ec807826027507e978010000'],
  ['take.save_type2', 0x080cdd05, 'e8c6f7faff'],
  ['take.save_type3', 0x080cdd9c, 'e82ff7faff'],
  ['take.save_type4', 0x080cde38, 'e893f6faff'],
  ['take.save_type5', 0x080cdec0, 'e80bf6faff'],
  ['take.save_type6', 0x080cdef5, 'e8d6f5faff'],
  ['take.save_type7', 0x080cdf29, 'e8a2f5faff'],
  ['slot.slot34_reject', 0x08096969, '837d0c037409837d0c047403'],
  ['slot.empty_reject', 0x080969a1, '837df40074098b45f466833800750c'],
  ['slot.outer_attr_test', 0x08096a14, '8a402a2245ff84c0740ab801000000e951030000'],
  ['slot.bag_count', 0x08096a90, '8b45f00fb6808c0000003945f87c05eb778d7600'],
  ['slot.inner_attr_test', 0x08096aee, '8b45ec8a402a2245ff84c0740db801000000e9740200008d7600'],
  ['slot.unsupported_reject', 0x08096d6c, 'b800000000eb0690b8ffffffff'],
  ['slot.compact_player_type6', 0x08096660, '807dff06751e807dfe0877180fb645fe6bc0020345f805b405000089c0'],
  ['slot.compact_player_type7', 0x08096684, '807dff07751e807dfe4f77180fb645fe6bc0020345f805c605000089c0'],
  ['slot.compact_np4_type7', 0x0809680c, '807dff07751e807dfe4f77180fb645fe6bc0020345f805cc05000089c0'],
  ['slot.compact_np8_type6', 0x08096874, '807dff06751a807dfe0777140fb645fe6bc0020345f805cc00000089c0'],
  ['slot.bag_player_type6', 0x08096a35, '837d0c0675258b451089c2c1e20201c28d0495000000008b55e801c28955dc8145dcc6050000'],
  ['slot.bag_player_other', 0x08096a60, '8b451089c2c1e20201c28d0495000000008b55e801c28955dc8145dc8a060000'],
  ['slot.bag_np4', 0x08096b9d, '8b551089d0c1e00201d0c1e0020345e405cc050000'],
  ['slot.bag_np8', 0x08096cc9, '8b551089d0c1e00201d0c1e0020345e005dc000000'],
  ['pick.route_ground', 0x080cc72c, '8b450c80780a00751b83ec088b450c0fb7400c50ff75fce8e001000083c410'],
  ['pick.route_internal', 0x080cc750, '8b450c80780a0476098b450c80780a0976168b450c80780a0d740d8b450c80780a0e7404eb2689f6'],
  ['pick.route_bank', 0x080cc79c, '8b450c80780a03740b8b450c80780a047402eb2083ec048b450c0fb7400c508b450c0fb6400a50ff75fce845a2020083c410'],
  ['pick.internal_attr', 0x080cc50c, 'e847a4fcff83c41089c083f801751983ec046a106a748b45b4ff30e80830010083c410'],
  ['pick.internal_stack', 0x080cc550, '8b45e48a402a83e00884c0747383ec040fb645b350ff75acff7508'],
  ['pick.ground_mask', 0x080ccaa5, 'e8a69afcff83c4108945a88b45a88a402a83e02084c0741b83ec046a106a748b45a0ff30e8662a010083c410'],
  ['pick.ground_lore', 0x080cca76, 'e8b9fdffff83c41083f801751983ec046a106a5a8b45a0ff30e8a02a010083c410'],
  ['pick.ground_drop_held', 0x080ccadb, '6683b8c405000000741b83ec0cff7508e8e405000083c410'],
  ['pick.loot_query', 0x080c8d03, '837d100175736a020fb64586500fb6458750ff75d8e83bdcfcff83c41083f80175270fb645f7898570ffffff83ec088d8568ffffff508b458cff30e8a575000083c410'],
  ['pick.query_header_magic', 0x080d033b, '8b45fc66c740048cb3'],
  ['pick.query_header_len', 0x080d0344, '8b45fc66c740060800'],
  ['pick.query_header_opcode', 0x080d034d, '8b45fc66c74008f600'],
  ['pick.send_type6_plus1', 0x080d03c6, '8a45f78845c2807df70675068d45f466ff00'],
  ['pick.query_payload_slot', 0x080c8d25, '0fb645f7898570ffffff83ec08'],
  ['drop.downlink_opcode', 0x080d0077, '66c7400606008b45fc66c740084900'],
  ['destroy.downlink_opcode', 0x080d0107, '66c7400606008b45fc66c740084a00'],
  ['msg.head_len', 0x080df473, '66c740060c00'],
  ['msg.opcode', 0x080df47c, '66c74008c700'],
  ['save.dirty_or', 0x0807d4e1, '8b80b8f3000083c8208982b8f30000'],
  ['save.pulse_guard', 0x0807d4f0, '8b450883b8bcf30000007510e83f64feff89c28b45088990bcf30000'],
  ['slot.valid_type6_decrement', 0x080cdaa8, '8b450c80380074058b450cfe08'],
].map(([id, address, hex]) => Object.freeze({ id, address, hex })));

export const CALL_EXPECTATION_SPECS = Object.freeze([
  ['DoUpDropHeld', ['find_spawn', 'drop_helditem_announce', 'request_save_player_item']],
  ['drop_helditem_announce', [
    'nwlog',
    'find_session_spawnpointer',
    'nwlog',
    'check_slot_item_attribute',
    'send_MsgNoArg',
    'calc_items_weight_by_slottypeno',
    'dec_player_items_weight',
    'make_item_from_playerslot',
    'add_item',
    'make_spawn_item',
    'add_spawn',
    'free@@GLIBC_2.0',
    'send_zone_spawn_all',
    'DoDropHeld',
    'db_log',
    'count_itemins',
    'nwlog',
  ]],
  ['DoUpDestroyHeld', [
    'find_spawn_skey',
    'nwlog',
    'get_itemins_by_slottypeno',
    'db_log',
    'del_item_by_slottypeno',
    'DoDestroyHeld',
    'request_save_player_item',
    'nwlog',
  ]],
  ['DoUpTakeHeld', [
    'is_valid_slotno',
    'nwlog',
    'find_spawn_skey',
    'nwlog',
    'get_items_idx',
    'get_itemins_by_items_idx',
    'nwlog',
    'find_itembase',
    'nwlog',
    'take_helditem_auto',
    'request_save_player_item',
    'is_spawn_casting',
    'take_helditem_equip',
    'request_save_player_item',
    'is_spawn_casting',
    'take_helditem_cslot',
    'request_save_player_item',
    'is_spawn_casting',
    'take_helditem_citem',
    'request_save_player_item',
    'take_helditem_bslot',
    'request_save_player_item',
    'take_helditem_bitem',
    'request_save_player_item',
    'nwlog',
    'take_helditem_tslot',
  ]],
  ['check_slot_item_attribute', [
    'get_slot_pointer',
    'find_itembase',
    'find_itembase',
    'find_itembase',
    'find_itembase',
    'find_itembase',
    'find_itembase',
  ]],
  ['DoUpPickItem', [
    'find_spawn_skey',
    'nwlog',
    'PickItem_ground',
    'PickItem_internal',
    'PickItem_bank',
    'PickItem_loot',
    'PickItem_loot',
    'nwlog',
  ]],
  ['PickItem_internal', [
    'nwlog',
    'is_valid_slotno',
    'nwlog',
    'is_spawn_casting',
    'get_items_idx',
    'get_itemins_by_items_idx',
    'nwlog',
    'find_itembase',
    'nwlog',
    'lmemset',
    'is_trading',
    'send_PickItem',
    'send_DeleteTradeItem',
    'check_slot_item_attribute',
    'send_MsgNoArg',
    'stack_split_to_held',
    'send_player_item_single',
    'send_PickItem',
    'move_item_internal',
    'send_PickItem',
    'player_strip_equip_item',
    'spawn_set_dirty_look',
    'adjust_player_itemsweight_by_picking_carryitem',
    'request_save_player_item',
    'send_ItemEnchantRate',
  ]],
  ['PickItem_ground', [
    'find_session_spawnpointer',
    'nwlog',
    'find_spawn',
    'nwlog',
    'get_spawn_distance2',
    'send_MsgNoArg',
    'check_item_lore_spawn',
    'send_MsgNoArg',
    'find_itembase',
    'send_MsgNoArg',
    'drop_helditem_announce',
    'lmemset',
    'find_itembase',
    'find_itype_in_items',
    'itembase_alreadychecked',
    'send_player_itembase',
    'send_player_item_single',
    'lmemcpy',
    'send_PickItem',
    'inc_player_items_weight',
    'send_zone_despawn_to_visible',
    'make_spawngroup_respawn',
    'delete_spawn',
    'delete_item',
    'db_log',
    'nwlog',
    'request_save_player_item',
  ]],
  ['PickItem_loot', [
    'find_session_spawnpointer',
    'nwlog',
    'find_spawn',
    'nwlog',
    'get_slot_pointer',
    'find_itembase',
    'check_slot_item_attribute',
    'DoQueryPickNoDrop',
    'is_group_loot_random',
    'PickItem_loot_group_random',
    'check_loreitem_spawn',
    'send_PickItem',
    'check_loreitem_spawn',
    'send_PickItem',
    'lmemset',
    'find_itype_in_items',
    'itembase_alreadychecked',
    'find_itembase',
    '__assert_fail@@GLIBC_2.0',
    'send_player_itembase',
    'send_player_item_single',
    'lmemcpy',
    'lmemset',
    'process_stepinput_runningquest',
    'send_spawn_lookchange',
    'calc_items_weight_by_slottypeno',
    'inc_player_items_weight',
    'inform_lootmsg_to_group',
    'send_PickItem',
    'request_save_player_item',
    'nwlog',
  ]],
  ['PickItem_bank', [
    'nwlog',
    'get_slot_pointer',
    '__assert_fail@@GLIBC_2.0',
    'find_itembase',
    'lmemset',
    'stack_split_to_held',
    'send_player_item_single',
    'move_item_bankslot_to_held',
    'move_item_bankitem_to_held',
    'calc_items_weight_by_slottypeno',
    'inc_player_items_weight',
    'send_PickItem',
    'request_save_player_item',
  ]],
  ['send_PickItem', [
    'find_session_spawnpointer',
    'lmemset',
    'lmemcpy',
    'DoPickItem',
  ]],
  ['DoQueryPickNoDrop', ['lmemcpy', 'commit_addto_queue']],
  ['request_save_player_item', ['get_current_pulse']],
  ['db_log', ['select_db_char', 'sprintf@@GLIBC_2.0', 'mysql_query', 'mysql_error', 'nwlog']],
].map(([name, expectedCalls]) => Object.freeze({ name, expectedCalls })));

export const STRING_SPECS = Object.freeze([
  [198, '[无法丢弃]'],
  [449, '[死亡时销毁]'],
  [580, '物品销毁'],
  [581, '真的要销毁%s吗？'],
  [595, '无法抛弃物品的捡入'],
  [596, '该物品无法抛弃或交易。真的要捡吗？'],
  [597, '扔掉物品'],
  [598, '是否要将物品扔在地上？'],
  [636, '物品掉落在地上。'],
  [637, '没有空的物品栏，物品落在地上。物品可能会被别人捡走，或者在一定时间后自动消失。'],
  [646, '物品分解'],
  [647, '%s，真的要分解此物品吗？'],
  [816, '需要以下生产材料。'],
  [817, '%s %I个'],
  [833, '此状态下无法进行生产。'],
  [834, '奖励经验值: %i'],
  [877, '无法分解的物品。'],
].map(([id, text]) => Object.freeze({ id, text })));

export const SERVER_STRING_SPECS = Object.freeze([
  [0x081525e0, 'drop_helditem_announce(): invalid spawn type'],
  [0x08152620, 'drop_helditem_announce() no session on spawn #%hu'],
  [0x08152660, 'drop held item: CharId=%lu, %d iteminstance(id %lu) deleted.'],
  [0x08152760, 'DoUpDestroyHeld(): spawn(id=%d) not found'],
  [0x081527a0, 'destroy held item: CharId=%lu, %d iteminstance deleted.'],
  [0x08152460, 'DoUpPickItem() Invalid Player Spawn ID(%d)'],
  [0x081524a0, 'DoUpPickItem() Invalid slot type(%d)'],
  [0x08160f60, 'insert into ICharLog set ServerID=%u,time=now(),ZoneID=%d,xPos=%f,yPos=%f,zPos=%f,CharID=%lu,ObjectType=%d,Object=%lu,Action=%d,Cause=%d'],
].map(([address, text]) => Object.freeze({ address, text })));

export const ITEM_TABLE_SPEC = Object.freeze({
  recordLength: 882,
  columnCount: 97,
  rowCount: 11_761,
  itemIdOffset: 1,
  categoryOffset: 5,
  attributeOffset: 646,
  categoryLabels: Object.freeze([
    'armor',
    'bag',
    'foods',
    'weapon',
    'accessory',
    'artbook',
    'questscroll',
    'hairdye',
    'scroll',
    'gem',
    'gather',
    'itemdye',
    'other',
  ]),
  attributeLabels: Object.freeze([
    'lore',
    'no_drop',
    'no_rent',
    'stackable',
    'throwable',
    'nopick',
    'disposable',
    'crafted',
  ]),
  attributeCounts: Object.freeze({
    0: 5909,
    1: 461,
    2: 67,
    3: 232,
    4: 4,
    5: 1,
    6: 4,
    8: 1273,
    10: 12,
    12: 12,
    32: 29,
    64: 354,
    128: 3403,
  }),
  noDropRows: 315,
  noDropByCategory: Object.freeze({
    accessory: 2,
    armor: 215,
    scroll: 12,
    weapon: 86,
  }),
  featureRows: Object.freeze({
    crafted: 3403,
    disposable: 354,
    lore: 694,
    no_drop: 315,
    no_rent: 21,
    nopick: 29,
    stackable: 1297,
    throwable: 0,
  }),
});

export const CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E174-C01',
    topic: 'check_slot_item_attribute-return-direction',
    correction:
      'Only return value 1 rejects Drop and the loot no-drop query; 0 and -1 continue. E106 already recorded the ==1 rejection branch, so E174 adds the three-state helper and one-layer bag scan rather than reversing E106.',
  }),
  Object.freeze({
    id: 'E174-C02',
    topic: 'no-drop-item-count',
    correction:
      'The frozen Item table contains 315 rows with attribute bit 2 (no_drop), not 299: armor 215, weapon 86, accessory 2, scroll 12.',
  }),
  Object.freeze({
    id: 'E174-C03',
    topic: 'destroy-path-no-drop',
    correction:
      'DoUpDestroyHeld never calls check_slot_item_attribute and therefore does not check the no_drop attribute bit.',
  }),
  Object.freeze({
    id: 'E174-C04',
    topic: 'state2-substate13-asymmetry',
    correction:
      'Drop rejects state 2 with substates 1, 5, 9, or 13; Destroy rejects state 2 with substates 1, 5, or 9 and lets substate 13 proceed.',
  }),
  Object.freeze({
    id: 'E174-C05',
    topic: 'destroy-log-deleted-count',
    correction:
      'The Destroy nwlog second numeric argument is the deletion count returned by del_item_by_slottypeno; the held instance ID is written only to db_log, not to the Destroy text log.',
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E174-R01',
    area: 'client-keymap-action-conflict',
    question:
      'Which runtime UI event actually issues held-destroy command 0x300c, given keymap row 39 labels action 0x300b as Destroy and row 40 labels 0x3015 as Screenshot?',
    blocker:
      'Static tables and command handlers conflict: 0x300b resolves to 0x00482f01; 0x3015 prompts with strings 0x331/0x330 and invokes 0x300c only on its confirm path; no live input capture was performed.',
    nextEvidence: 'Controlled client input and click/confirm capture with command logging.',
  }),
  Object.freeze({
    id: 'E174-R02',
    area: 'client-precheck-and-confirm',
    question:
      'Do the actual Drop/Destroy dialogs locally filter no_drop items or only rely on the server rejection?',
    blocker:
      'Server Drop/loot rejection and UI string definitions are pinned, but the item attribute read used by each dialog, if any, and the production-material confirm path were not runtime-traced.',
    nextEvidence: 'Event-level client trace on no_drop and ordinary items through each dialog.',
  }),
  Object.freeze({
    id: 'E174-R03',
    area: 'destroy-policy-intent',
    question:
      'Why does the Destroy path omit the held-slot no_drop gate while Drop includes it?',
    blocker:
      'No static gate exists in DoUpDestroyHeld; product intent, GM constraints, and death-destruction linkage remain unverified.',
    nextEvidence: 'Design source, live behavior, or authoritative DB/task evidence tying Destroy to intended policy.',
  }),
  Object.freeze({
    id: 'E174-R04',
    area: 'audit-before-mutation',
    question:
      'How is the db_log entry written before del_item_by_slottypeno reconciled when deletion returns zero or later fails?',
    blocker:
      'The DB call order is static and its return is ignored; no SQL transaction boundaries, rollback, reconciliation job, or production DB write was observed.',
    nextEvidence: 'Transaction log trace or isolated DB harness capturing both calls and the final ICharLog row.',
  }),
  Object.freeze({
    id: 'E174-R05',
    area: 'save-ack-retry-persistence',
    question:
      'When does the dirty item flag become durable, and are there ACKs, retries, or client-visible failures after Drop, Destroy, Take, or Pick?',
    blocker:
      'request_save_player_item only ORs 0x20 and records a pulse; save_player transaction structure is visible, but save scheduling, failure retries, and client ACK semantics are runtime-dependent.',
    nextEvidence: 'Hooked save loop and DB transaction capture across forced save failure and disconnect.',
  }),
  Object.freeze({
    id: 'E174-R06',
    area: 'spawn-binding-and-reachability',
    question:
      'Can an online client use Drop with a packet spawn ID that is not the session player spawn, and are all four commands reachable under live permission checks?',
    blocker:
      'Drop calls find_spawn on wire+8 without binding the result to session; Take/Pick/Destroy use find_spawn_skey or session lookup. Static reachability and authorization cannot prove online exploitability or permission gates elsewhere.',
    nextEvidence: 'Authoritative server test harness or packet-level live validation under authenticated sessions.',
  }),
  Object.freeze({
    id: 'E174-R07',
    area: 'drop-partial-allocation-rollback',
    question:
      'What restores weight, added item state, or counts when Drop allocation fails after weight decrement or after add_item?',
    blocker:
      'Static order decrements weight before make_item_from_playerslot, calls add_item before make_spawn_item, and on spawn failure only frees the temporary item object; no compensating calls appear in this function.',
    nextEvidence: 'Fault-injection harness around make_item_from_playerslot, add_item, make_spawn_item, and add_spawn.',
  }),
  Object.freeze({
    id: 'E174-R08',
    area: 'pick-deep-allocation-randomness',
    question:
      'Are all ground/loot/bank/internal allocation, random-group, task, weight-capacity, and rollback branches equivalent to the summarized route contract?',
    blocker:
      'Entry dispatch, attribute masks, query-only framing, and major helper boundaries are statically pinned; deep loot tables, RNG draws, quest step inputs, and every allocation failure branch were not exhaustively modeled.',
    nextEvidence: 'Symbolic branch inventory plus deterministic harness over loot-group and inventory-capacity fixtures.',
  }),
  Object.freeze({
    id: 'E174-R09',
    area: 'message-code-to-ui-binding',
    question:
      'Which exact UI strings or panels consume MsgNoArg codes (0x82, 0x5a, 0x74 with arg 0x10) and query-pick/no-drop response 0x00f6?',
    blocker:
      'Server raw message payloads and candidate string IDs are known, but code-to-string client binding was not statically closed or runtime-observed.',
    nextEvidence: 'Client handler trace and UI screenshot/text capture for each emitted message code.',
  }),
  Object.freeze({
    id: 'E174-R10',
    area: 'ground-entity-lifecycle-concurrency',
    question:
      'How do drop spawn expiry, respawn projection, visibility fan-out, and simultaneous pickup/drop races resolve?',
    blocker:
      'Drop/Pick call order and entity type masks are known; timers, cleanup ownership, locking, and concurrent packet ordering were not observed.',
    nextEvidence: 'Two-client timing capture and server scheduler/timer inspection.',
  }),
  Object.freeze({
    id: 'E174-R11',
    area: 'take-tail-and-trade-runtime',
    question:
      'Do Take slot helpers, trade partner state transitions, and types 8/9/13/14 produce the expected packets and durable saves beyond their static call boundaries?',
    blocker:
      'Validator, gates, helper dispatch, casting checks, and tail-save sites are pinned; helper internals, trade popup/runtime state, and persistence outcomes remain partly unmodeled.',
    nextEvidence: 'Targeted harness per slot type and two-session trade capture.',
  }),
  Object.freeze({
    id: 'E174-R12',
    area: 'uninitialized-wire-and-timer-residue',
    question:
      'What bytes occupy Pick wire+11 and timecode slots when the client timer is null at runtime?',
    blocker:
      'Static builder leaves wire+11 unwritten and skips timecode writes when [this+0x14] is null; actual residue depends on caller stack contents and prior sends.',
    nextEvidence: 'Substituted or instrumented send-buffer capture on null and nonzero timers.',
  }),
  Object.freeze({
    id: 'E174-R13',
    area: 'web-compatibility-non-equivalence',
    question:
      'Does any future Web implementation need original held-slot, world-spawn, no_drop, and DB audit behavior rather than permanent deletion?',
    blocker:
      'W052B reported 10/10 isolated Chromium checks for the current Web permanent-delete compatibility path with equipped-item protection; E174 did not rerun it and it is not equivalent to the original held-slot contract.',
    nextEvidence: 'Product decision and Web/server integration acceptance against this contract.',
  }),
]);

const ELF_BASE = 0x08048000;
const PE_TO_ELF_ADJUSTMENT = ELF_BASE - 0x00400000;

function hex32(value) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`;
}

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
}

function createAssertionCollector() {
  const assertions = [];
  const ids = new Set();
  function add(area, id, statement, pass, observed) {
    if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
    ids.add(id);
    assertions.push({
      area,
      id,
      observed,
      pass: Boolean(pass),
      statement,
    });
    return Boolean(pass);
  }
  function equal(area, id, actual, expected, statement = `${id} equals expected`) {
    return add(area, id, statement, isDeepStrictEqual(actual, expected), {
      actual,
      expected,
    });
  }
  function truthy(area, id, statement, condition, observed) {
    return add(area, id, statement, condition, observed);
  }
  return { add, equal, truthy, assertions };
}

export function summarizeAssertions(assertions) {
  const areas = {};
  let modelAssertions = 0;
  let staticAssertions = 0;
  for (const entry of assertions) {
    areas[entry.area] = (areas[entry.area] ?? 0) + 1;
    if (entry.area.startsWith('model.')) modelAssertions += 1;
    else staticAssertions += 1;
  }
  const failedAssertionIds = assertions
    .filter((entry) => entry.pass !== true)
    .map((entry) => entry.id)
    .sort();
  return {
    areas: Object.fromEntries(
      Object.entries(areas).sort(([left], [right]) => left.localeCompare(right)),
    ),
    assertionsCount: assertions.length,
    failedAssertionIds,
    failedAssertions: failedAssertionIds.length,
    modelAssertions,
    passedAssertions: assertions.length - failedAssertionIds.length,
    staticAssertions,
    uniqueAssertionIds: new Set(assertions.map((entry) => entry.id)).size,
  };
}

export function parsePe32(buffer, label = 'client-pe32') {
  if (buffer.length < 0x40 || buffer.readUInt16LE(0) !== 0x5a4d) {
    throw new Error(`${label}: invalid MZ header`);
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (
    peOffset + 24 > buffer.length
    || buffer.subarray(peOffset, peOffset + 4).toString('latin1') !== 'PE\0\0'
  ) {
    throw new Error(`${label}: invalid PE signature`);
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const base = sectionTableOffset + index * 40;
    const rawName = buffer
      .subarray(base, base + 8)
      .toString('latin1')
      .replace(/\0.*$/, '');
    sections.push({
      name: rawName,
      virtualSize: buffer.readUInt32LE(base + 8),
      virtualAddress: buffer.readUInt32LE(base + 12),
      rawSize: buffer.readUInt32LE(base + 16),
      rawOffset: buffer.readUInt32LE(base + 20),
      characteristics: buffer.readUInt32LE(base + 36),
    });
  }
  const byName = new Map(sections.map((section) => [section.name, section]));
  function mapVirtual(address, byteLength = 1) {
    const relative = address - imageBase;
    const section = sections.find(
      (candidate) =>
        relative >= candidate.virtualAddress
        && relative + byteLength <= candidate.virtualAddress + candidate.rawSize,
    );
    if (!section) {
      throw new RangeError(
        `${label}: unmapped PE virtual range ${hex32(address)} + ${byteLength}`,
      );
    }
    return section.rawOffset + relative - section.virtualAddress;
  }
  function readVirtual(address, byteLength) {
    const offset = mapVirtual(address, byteLength);
    return buffer.subarray(offset, offset + byteLength);
  }
  return {
    buffer,
    imageBase,
    machine,
    optionalHeaderSize,
    optionalMagic,
    peOffset,
    sectionCount,
    sections,
    sectionByName: byName,
    mapVirtual,
    readVirtual,
  };
}

export function decodePeInstruction(buffer, address) {
  const decoded = decodeInstruction(buffer, address + PE_TO_ELF_ADJUSTMENT);
  const relativeTarget =
    decoded.relativeTarget === null
      ? null
      : decoded.relativeTarget - PE_TO_ELF_ADJUSTMENT;
  const instructionText = decoded.text.replace(/^0x[0-9a-f]+  /, '');
  return {
    ...decoded,
    relativeTarget,
    text: `${hex32(address)}  ${instructionText}`,
    va: address,
  };
}

export function decodeSpan(buffer, address, byteLength, decode = decodeInstruction, base = ELF_BASE) {
  const instructions = [];
  let cursor = address;
  const end = address + byteLength;
  while (cursor < end) {
    const instruction =
      base === 0x00400000
        ? decodePeInstruction(buffer, cursor)
        : decode(buffer, cursor);
    const next = cursor + instruction.size;
    if (next > end) {
      throw new Error(
        `instruction overruns span at ${hex32(cursor)} (${next - end} bytes)`,
      );
    }
    instructions.push(instruction);
    cursor = next;
  }
  return {
    exactBoundary: cursor === end,
    instructionCount: instructions.length,
    instructions,
  };
}

export function checkServerSpan(buffer, spec) {
  const offset = spec.address - ELF_BASE;
  const body = buffer.subarray(offset, offset + spec.bytes);
  const digest = sha256(body);
  let decode;
  let decodeError = null;
  try {
    decode = decodeSpan(buffer, spec.address, spec.bytes);
  } catch (error) {
    decode = null;
    decodeError = error?.message ?? String(error);
  }
  return {
    bytes: body.length,
    decodeError,
    digest,
    exactBoundary: decode?.exactBoundary === true,
    instructionCount: decode?.instructionCount ?? null,
    matched:
      body.length === spec.bytes
      && digest === spec.sha256
      && decodeError === null
      && decode?.exactBoundary === true
      && decode?.instructionCount === spec.instructionCount,
  };
}

export function checkServerAnchor(buffer, spec) {
  const expected = Buffer.from(spec.hex, 'hex');
  const offset = spec.address - ELF_BASE;
  const actual = buffer.subarray(offset, offset + expected.length);
  return {
    actualHex: actual.toString('hex'),
    bytes: expected.length,
    expectedHex: spec.hex,
    matched: actual.equals(expected),
  };
}

export function checkClientAnchor(buffer, spec, pe = parsePe32(buffer)) {
  const expected = Buffer.from(spec.hex, 'hex');
  const actual = pe.readVirtual(spec.address, expected.length);
  return {
    actualHex: actual.toString('hex'),
    bytes: expected.length,
    expectedHex: spec.hex,
    matched: actual.equals(expected),
  };
}

function loadFrozenInputs(collector) {
  const inputs = [];
  const buffers = new Map();
  for (const spec of INPUT_SPECS) {
    const exists = fs.existsSync(spec.filePath);
    collector.truthy(
      'dependency',
      `input.${spec.id}.exists`,
      `${spec.id} frozen input exists`,
      exists,
      spec.logicalPath,
    );
    if (!exists) {
      throw new Error(`missing frozen input: ${spec.logicalPath}`);
    }
    const buffer = fs.readFileSync(spec.filePath);
    const pin = filePin(buffer);
    const matched =
      pin.bytes === spec.bytes
      && pin.lines === spec.lines
      && pin.sha256 === spec.sha256;
    collector.equal(
      'dependency',
      `input.${spec.id}.identity`,
      pin,
      {
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      },
      `${spec.id} bytes, line count, and SHA-256 match the frozen pin`,
    );
    inputs.push({
      bytes: pin.bytes,
      id: spec.id,
      lines: pin.lines,
      logicalPath: spec.logicalPath,
      matched,
      role: spec.role,
      sha256: pin.sha256,
    });
    buffers.set(spec.id, buffer);
  }
  return { buffers, inputs };
}

function readServerCString(buffer, address) {
  const offset = address - ELF_BASE;
  const end = buffer.indexOf(0, offset);
  if (end < 0) throw new Error(`unterminated server string at ${hex32(address)}`);
  return buffer.subarray(offset, end).toString('latin1');
}

function verifyClientEvidence(collector, clientBuffer) {
  const pe = parsePe32(clientBuffer);
  const textSection = pe.sectionByName.get('.text');
  if (!textSection) throw new Error('client .text section missing');
  const textBytes = clientBuffer.subarray(
    textSection.rawOffset,
    textSection.rawOffset + textSection.rawSize,
  );
  const textVirtualBytes = clientBuffer.subarray(
    textSection.rawOffset,
    textSection.rawOffset + textSection.virtualSize,
  );
  collector.equal(
    'client.pe',
    'pe.header',
    {
      imageBase: pe.imageBase,
      machine: pe.machine,
      numberOfSections: pe.sectionCount,
      optionalHeaderSize: pe.optionalHeaderSize,
      optionalMagic: pe.optionalMagic,
      peOffset: pe.peOffset,
    },
    {
      imageBase: CLIENT_PE_PIN.imageBase,
      machine: CLIENT_PE_PIN.machine,
      numberOfSections: CLIENT_PE_PIN.numberOfSections,
      optionalHeaderSize: CLIENT_PE_PIN.optionalHeaderSize,
      optionalMagic: CLIENT_PE_PIN.optionalMagic,
      peOffset: CLIENT_PE_PIN.peOffset,
    },
  );
  collector.equal(
    'client.pe',
    'pe.sections',
    pe.sections.map((section) => section.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );
  collector.equal(
    'client.pe',
    'pe.text.geometry',
    {
      fileOffset: textSection.rawOffset,
      rawSize: textSection.rawSize,
      virtualAddress: pe.imageBase + textSection.virtualAddress,
      virtualSize: textSection.virtualSize,
    },
    {
      fileOffset: CLIENT_PE_PIN.textFileOffset,
      rawSize: CLIENT_PE_PIN.textRawBytes,
      virtualAddress: CLIENT_PE_PIN.textVirtualAddress,
      virtualSize: CLIENT_PE_PIN.textVirtualBytes,
    },
  );
  collector.equal(
    'client.pe',
    'pe.text.sha256',
    sha256(textBytes),
    CLIENT_PE_PIN.textSha256,
  );

  const builders = [];
  for (const spec of CLIENT_BUILDER_SPECS) {
    const body = pe.readVirtual(spec.address, spec.bytes);
    const decoded = decodeSpan(
      clientBuffer,
      spec.address,
      spec.bytes,
      undefined,
      0x00400000,
    );
    const directCalls = decoded.instructions
      .filter((instruction) => instruction.kind === 'call')
      .map((instruction) => ({
        bytes: instruction.bytes,
        site: hex32(instruction.va),
        target: hex32(instruction.relativeTarget),
      }));
    const indirectCalls = decoded.instructions
      .filter(
        (instruction) =>
          instruction.kind !== 'call' && instruction.mnemonic === 'call',
      )
      .map((instruction) => ({
        address: hex32(instruction.va),
        bytes: instruction.bytes,
      }));
    const digest = sha256(body);
    collector.equal(
      'client.span',
      `client.span.${spec.id}.geometry`,
      { address: hex32(spec.address), bytes: body.length },
      { address: hex32(spec.address), bytes: spec.bytes },
    );
    collector.equal(
      'client.span',
      `client.span.${spec.id}.sha256`,
      digest,
      spec.sha256,
    );
    collector.equal(
      'client.span',
      `client.span.${spec.id}.decode`,
      {
        exactBoundary: decoded.exactBoundary,
        instructionCount: decoded.instructionCount,
      },
      { exactBoundary: true, instructionCount: spec.instructionCount },
    );
    collector.equal(
      'client.span',
      `client.span.${spec.id}.directCalls`,
      directCalls.map((call) => [call.site, call.target]),
      [
        [hex32(spec.directCallSites[0]), '0x00495570'],
        [hex32(spec.directCallSites[1]), '0x0059598c'],
      ],
      `client.span.${spec.id} direct calls match fixed call helpers`,
    );
    collector.equal(
      'client.span',
      `client.span.${spec.id}.indirectCall`,
      indirectCalls,
      [
        {
          address: hex32(spec.indirectCallAddress),
          bytes:
            spec.id === 'pick'
              ? 'ff5204'
              : spec.id === 'take'
                ? 'ff5204'
                : spec.id === 'drop'
                  ? 'ff5004'
                  : 'ff5004',
        },
      ],
    );
    builders.push({
      address: hex32(spec.address),
      bytes: body.length,
      declaredLength: spec.declaredLength,
      directCalls,
      fields: spec.fields,
      id: spec.id,
      indirectCalls,
      instructionCount: decoded.instructionCount,
      name: spec.name,
      opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
      payloadBytes: spec.payloadBytes,
      returnImmediate: spec.returnImmediate,
      sha256: digest,
      wireBytes: spec.wireBytes,
    });
  }
  return { builders, pe, textSection, textVirtualBytes };
}

function scanClientBuilderCallSites(clientBuffer, pe, textSection) {
  const targets = new Set(CLIENT_BUILDER_SPECS.map((spec) => spec.address));
  const textStart = pe.imageBase + textSection.virtualAddress;
  const hits = [];
  for (
    let relative = 0;
    relative + 5 <= textSection.virtualSize;
    relative += 1
  ) {
    const fileOffset = textSection.rawOffset + relative;
    if (clientBuffer.readUInt8(fileOffset) !== 0xe8) continue;
    const site = textStart + relative;
    const target =
      (site + 5 + clientBuffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (!targets.has(target)) continue;
    const builder = CLIENT_BUILDER_SPECS.find(
      (spec) => spec.address === target,
    ).id;
    hits.push({
      builder,
      bytes: clientBuffer
        .subarray(fileOffset, fileOffset + 5)
        .toString('hex'),
      site,
      siteHex: hex32(site),
      target: hex32(target),
    });
  }
  return hits.sort((left, right) => left.site - right.site);
}

function verifyClientCallSites(collector, clientBuffer, pe, textSection) {
  const actual = scanClientBuilderCallSites(clientBuffer, pe, textSection);
  const expected = CLIENT_CALL_SITE_SPECS.map((spec) => {
    const bytes = clientBuffer
      .subarray(
        pe.mapVirtual(spec.site, 5),
        pe.mapVirtual(spec.site, 5) + 5,
      )
      .toString('hex');
    return {
      builder: spec.builder,
      bytes,
      site: spec.site,
      siteHex: hex32(spec.site),
      target: hex32(spec.target),
    };
  });
  collector.equal(
    'client.callsite',
    'client.callsites.exactSet',
    actual,
    expected,
    'all and only the ten expected literal E8 rel32 call encodings target the four builders',
  );
  collector.equal(
    'client.callsite',
    'client.callsites.counts',
    Object.fromEntries(
      ['drop', 'destroy', 'pick', 'take'].map((builder) => [
        builder,
        actual.filter((entry) => entry.builder === builder).length,
      ]),
    ),
    { drop: 1, destroy: 1, pick: 6, take: 2 },
  );
  return actual.map(({ site, ...entry }) => entry);
}

function verifyClientAnchors(collector, clientBuffer, pe) {
  const anchors = [];
  for (const spec of CLIENT_BYTE_ANCHOR_SPECS) {
    const result = checkClientAnchor(clientBuffer, spec, pe);
    collector.truthy(
      'client.anchor',
      `client.anchor.${spec.id}`,
      `${spec.id} raw bytes match the frozen client anchor`,
      result.matched,
      {
        address: hex32(spec.address),
        actualHex: result.actualHex,
        expectedHex: result.expectedHex,
      },
    );
    anchors.push({
      address: hex32(spec.address),
      bytes: result.bytes,
      expectedHex: result.expectedHex,
      id: spec.id,
      matched: result.matched,
      observedHex: result.actualHex,
    });
  }
  return anchors;
}

function parseSourceKeyRows(buffer, pe) {
  const raw = pe.readVirtual(
    KEYMAP_SPEC.sourceAddress,
    KEYMAP_SPEC.sourceRows * KEYMAP_SPEC.sourceRowBytes,
  );
  const rows = [];
  for (let row = 0; row < KEYMAP_SPEC.sourceRows; row += 1) {
    const base = row * KEYMAP_SPEC.sourceRowBytes;
    const pairs = [];
    for (let pair = 0; pair < KEYMAP_SPEC.sourcePairsPerRow; pair += 1) {
      const pairBase = base + pair * KEYMAP_SPEC.sourcePairBytes;
      pairs.push({
        key: raw.readUInt32LE(pairBase + 4),
        modifier: raw.readUInt32LE(pairBase),
      });
    }
    rows.push({ index: row, pairs });
  }
  return { raw, rows };
}

function parseRuntimeKeyRows(raw) {
  const rows = [];
  for (let row = 0; row < KEYMAP_SPEC.runtimeRows; row += 1) {
    const base = row * KEYMAP_SPEC.runtimeRowBytes;
    const nameBytes = raw.subarray(base + 16, base + 36);
    const terminator = nameBytes.indexOf(0);
    rows.push({
      action: raw.readUInt16LE(base + 8),
      id: raw.readUInt32LE(base + 12),
      key: raw.readUInt32LE(base + 4),
      modifier: raw.readUInt32LE(base),
      name: nameBytes
        .subarray(0, terminator < 0 ? nameBytes.length : terminator)
        .toString('latin1'),
      padding: raw.readUInt16LE(base + 10),
    });
  }
  return rows;
}

function derivePostConstructorKeymap(sourceRows, runtimeRaw, pe) {
  const derived = Buffer.from(runtimeRaw);
  for (let row = 0; row < KEYMAP_SPEC.sourceRows; row += 1) {
    derived.writeUInt32LE(
      sourceRows[row].pairs[0].modifier,
      row * KEYMAP_SPEC.runtimeRowBytes,
    );
    derived.writeUInt32LE(
      sourceRows[row].pairs[0].key,
      row * KEYMAP_SPEC.runtimeRowBytes + 4,
    );
  }
  for (const row of KEYMAP_SPEC.forcedModifierRows) {
    derived.writeUInt32LE(
      KEYMAP_SPEC.forcedModifier,
      row * KEYMAP_SPEC.runtimeRowBytes,
    );
  }
  const constructorBody = pe.readVirtual(
    KEYMAP_SPEC.constructorAddress,
    KEYMAP_SPEC.constructorBytes,
  );
  return {
    body: derived,
    constructorBody,
    constructorDecode: decodeSpan(
      pe.buffer,
      KEYMAP_SPEC.constructorAddress,
      KEYMAP_SPEC.constructorBytes,
      undefined,
      pe.imageBase,
    ),
    rows: parseRuntimeKeyRows(derived),
  };
}

function verifyKeymap(collector, clientBuffer, pe) {
  const source = parseSourceKeyRows(clientBuffer, pe);
  const runtimeRaw = pe.readVirtual(
    KEYMAP_SPEC.runtimeAddress,
    KEYMAP_SPEC.runtimeRows * KEYMAP_SPEC.runtimeRowBytes,
  );
  const runtimeRowsRaw = parseRuntimeKeyRows(runtimeRaw);
  const derived = derivePostConstructorKeymap(source.rows, runtimeRaw, pe);
  const firstModifierCounts = {};
  for (const row of source.rows) {
    const key = `0x${row.pairs[0].modifier.toString(16).padStart(4, '0')}`;
    firstModifierCounts[key] = (firstModifierCounts[key] ?? 0) + 1;
  }
  const differingAltRows = source.rows
    .filter((row) => row.pairs.some((pair) => pair.key !== row.pairs[0].key))
    .map((row) => row.index);
  collector.equal(
    'client.keymap',
    'client.keymap.source.geometry',
    { bytes: source.raw.length, rows: source.rows.length },
    { bytes: 1504, rows: 47 },
  );
  collector.equal(
    'client.keymap',
    'client.keymap.source.sha256',
    sha256(source.raw),
    KEYMAP_SPEC.sourceSha256,
  );
  collector.equal(
    'client.keymap',
    'client.keymap.source.firstModifierCounts',
    firstModifierCounts,
    { '0x0000': 41, '0x0008': 3, '0xf000': 3 },
  );
  collector.equal(
    'client.keymap',
    'client.keymap.source.differingAltRows',
    differingAltRows,
    [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19,
      20, 21, 22, 23, 25, 27, 30, 31, 32, 33, 46,
    ],
  );
  collector.equal(
    'client.keymap',
    'client.keymap.runtimeRaw.geometry',
    { bytes: runtimeRaw.length, rows: runtimeRowsRaw.length },
    { bytes: 2808, rows: 78 },
  );
  collector.equal(
    'client.keymap',
    'client.keymap.runtimeRaw.sha256',
    sha256(runtimeRaw),
    KEYMAP_SPEC.runtimeRawSha256,
  );
  collector.equal(
    'client.keymap',
    'client.keymap.constructor.span',
    {
      bytes: derived.constructorBody.length,
      exactBoundary: derived.constructorDecode.exactBoundary,
      instructionCount: derived.constructorDecode.instructionCount,
      sha256: sha256(derived.constructorBody),
    },
    {
      bytes: KEYMAP_SPEC.constructorBytes,
      exactBoundary: true,
      instructionCount: 18,
      sha256: KEYMAP_SPEC.constructorSha256,
    },
  );
  collector.equal(
    'client.keymap',
    'client.keymap.postConstructor.sha256',
    sha256(derived.body),
    KEYMAP_SPEC.runtimePostConstructorSha256,
  );
  collector.equal(
    'client.keymap',
    'client.keymap.postConstructor.forcedWrites',
    [
      {
        derivedModifier: derived.rows[34].modifier,
        derivedKey: derived.rows[34].key,
        rawModifier: runtimeRowsRaw[34].modifier,
        sourceModifier: source.rows[34].pairs[0].modifier,
        sourceKey: source.rows[34].pairs[0].key,
      },
      {
        derivedModifier: derived.rows[40].modifier,
        derivedKey: derived.rows[40].key,
        rawModifier: runtimeRowsRaw[40].modifier,
        sourceModifier: source.rows[40].pairs[0].modifier,
        sourceKey: source.rows[40].pairs[0].key,
      },
    ],
    [
      {
        derivedModifier: 0xf000,
        derivedKey: 0x48,
        rawModifier: 0,
        sourceModifier: 0,
        sourceKey: 0x48,
      },
      {
        derivedModifier: 0xf000,
        derivedKey: 0x4a,
        rawModifier: 0,
        sourceModifier: 8,
        sourceKey: 0x4a,
      },
    ],
  );
  const relevantRows = [34, 39, 40].map((row) => ({
    action: `0x${derived.rows[row].action.toString(16).padStart(4, '0')}`,
    id: derived.rows[row].id,
    key: derived.rows[row].key,
    modifier: derived.rows[row].modifier,
    name: derived.rows[row].name,
    row,
  }));
  collector.equal(
    'client.keymap',
    'client.keymap.postConstructor.relevantRows',
    relevantRows,
    [
      { action: '0x3007', id: 35, key: 0x48, modifier: 0xf000, name: 'Sell', row: 34 },
      { action: '0x300b', id: 40, key: 0x4d, modifier: 0xf000, name: 'Destroy', row: 39 },
      { action: '0x3015', id: 41, key: 0x4a, modifier: 0xf000, name: 'Screenshot', row: 40 },
    ],
  );
  return {
    conflict: {
      heldDestroyCommand: '0x300c',
      row34: relevantRows[0],
      row39: relevantRows[1],
      row40: relevantRows[2],
      status: 'open',
    },
    firstModifierCounts,
    postConstructorSha256: sha256(derived.body),
    rawSha256: sha256(runtimeRaw),
    runtimeRows: derived.rows.length,
    sourceRows: source.rows.length,
  };
}

function verifyActionDispatch(collector, clientBuffer, pe) {
  const entries = [];
  for (const spec of ACTION_ENTRY_SPECS) {
    const index = spec.command - ACTION_TABLE_SPEC.baseCommand;
    const entryAddress = ACTION_TABLE_SPEC.tableBase + index * 4;
    const target = pe.readVirtual(entryAddress, 4).readUInt32LE(0);
    collector.equal(
      'client.action',
      `client.action.entry.${spec.command.toString(16)}`,
      { address: hex32(entryAddress), target: hex32(target) },
      { address: hex32(entryAddress), target: hex32(spec.target) },
    );
    entries.push({
      address: hex32(entryAddress),
      command: `0x${spec.command.toString(16).padStart(4, '0')}`,
      role: spec.role,
      target: hex32(target),
    });
  }
  const resolveCall = (site, expectedTarget) => {
    const bytes = pe.readVirtual(site, 5);
    const actualTarget = (site + 5 + bytes.readInt32LE(1)) >>> 0;
    collector.equal(
      'client.action',
      `client.action.call.${site.toString(16)}`,
      {
        bytes: bytes.toString('hex'),
        target: hex32(actualTarget),
      },
      {
        bytes: (() => {
          const expected = Buffer.alloc(5);
          expected[0] = 0xe8;
          expected.writeInt32LE((expectedTarget - site - 5) | 0, 1);
          return expected.toString('hex');
        })(),
        target: hex32(expectedTarget),
      },
    );
    return {
      bytes: bytes.toString('hex'),
      site: hex32(site),
      target: hex32(actualTarget),
    };
  };
  const calls = [
    resolveCall(0x0048308f, 0x00452320),
    resolveCall(0x00483065, 0x005510a0),
    resolveCall(0x00479c94, 0x005510a0),
    resolveCall(0x00525532, 0x004fa150),
    resolveCall(0x004833b8, 0x00450bd0),
    resolveCall(0x00483426, 0x00450cd0),
  ];
  const chain = {
    action0x300c: {
      builder: 'destroy',
      gate: 'player-spawn +0x9c56 nonzero',
      target: '0x00483079',
    },
    action0x3015: {
      confirmInvokes: '0x300c',
      confirmTarget: '0x005510a0',
      promptStringIds: [0x331, 0x330],
      target: '0x00482fdd',
    },
    action0x302b: {
      builder: 'pick',
      extraArg: 12,
      target: '0x004833ac',
    },
    action0x302d: {
      builder: 'drop',
      target: '0x00483424',
    },
    action0x302e: {
      builder: null,
      target: '0x00483783',
    },
    selectorAddress: hex32(ACTION_TABLE_SPEC.selectorAddress),
    tableBase: hex32(ACTION_TABLE_SPEC.tableBase),
  };
  collector.equal(
    'client.action',
    'client.action.chain',
    chain,
    {
      action0x300c: {
        builder: 'destroy',
        gate: 'player-spawn +0x9c56 nonzero',
        target: '0x00483079',
      },
      action0x3015: {
        confirmInvokes: '0x300c',
        confirmTarget: '0x005510a0',
        promptStringIds: [0x331, 0x330],
        target: '0x00482fdd',
      },
      action0x302b: {
        builder: 'pick',
        extraArg: 12,
        target: '0x004833ac',
      },
      action0x302d: {
        builder: 'drop',
        target: '0x00483424',
      },
      action0x302e: {
        builder: null,
        target: '0x00483783',
      },
      selectorAddress: '0x00480c60',
      tableBase: '0x004842e4',
    },
  );
  return { calls, chain, entries };
}

function verifyServerFunctions(collector, serverBuffer, serverElf) {
  const functions = [];
  for (const spec of SERVER_FUNCTION_SPECS) {
    const matches = serverElf.symbolByName.get(spec.name) ?? [];
    const symbol = matches[0] ?? null;
    const span = checkServerSpan(serverBuffer, spec);
    collector.equal(
      'elf.symbol',
      `elf.symbol.${spec.id}.unique`,
      matches.length,
      1,
      `${spec.name} resolves to exactly one ELF symbol`,
    );
    collector.equal(
      'elf.span',
      `elf.span.${spec.id}.geometry`,
      {
        address: symbol ? hex32(symbol.value) : null,
        bytes: symbol ? symbol.size : null,
      },
      { address: hex32(spec.address), bytes: spec.bytes },
    );
    collector.equal(
      'elf.span',
      `elf.span.${spec.id}.sha256`,
      span.digest,
      spec.sha256,
    );
    collector.equal(
      'elf.decode',
      `elf.decode.${spec.id}`,
      {
        decodeError: span.decodeError,
        exactBoundary: span.exactBoundary,
        instructionCount: span.instructionCount,
      },
      {
        decodeError: null,
        exactBoundary: true,
        instructionCount: spec.instructionCount,
      },
    );
    functions.push({
      address: hex32(spec.address),
      bytes: span.bytes,
      decodeError: span.decodeError,
      exactBoundary: span.exactBoundary,
      id: spec.id,
      instructionCount: span.instructionCount,
      matched: span.matched,
      name: spec.name,
      sha256: span.digest,
      symbolMatches: matches.length,
    });
  }
  return functions;
}

function collectCallsForFunction(serverElf, name) {
  const symbol = serverElf.symbolByName.get(name)?.[0];
  if (!symbol) throw new Error(`missing ELF symbol for call scan: ${name}`);
  const calls = [];
  let cursor = symbol.value;
  const end = symbol.value + symbol.size;
  while (cursor < end) {
    const instruction = decodeInstruction(serverElf.buffer, cursor);
    if (instruction.kind === 'call' && instruction.relativeTarget !== null) {
      const targetSymbol = serverElf.symbolByAddress.get(
        instruction.relativeTarget,
      );
      calls.push({
        bytes: instruction.bytes,
        name: targetSymbol?.name ?? null,
        site: hex32(cursor),
        target: hex32(instruction.relativeTarget),
      });
    }
    cursor += instruction.size;
  }
  return calls;
}

function verifyCallExpectations(collector, serverElf) {
  const results = [];
  for (const spec of CALL_EXPECTATION_SPECS) {
    const calls = collectCallsForFunction(serverElf, spec.name).filter(
      (call) => call.name !== 'mcount@@GLIBC_2.0',
    );
    const actualNames = calls.map((call) => call.name);
    collector.equal(
      'elf.calls',
      `elf.calls.${spec.name}`,
      actualNames,
      spec.expectedCalls,
      `${spec.name} direct call targets and order match the frozen contract`,
    );
    results.push({
      actualCalls: calls,
      expectedCalls: spec.expectedCalls,
      function: spec.name,
      matched: isDeepStrictEqual(actualNames, spec.expectedCalls),
    });
  }
  return results;
}

function verifyServerAnchors(collector, serverBuffer) {
  const anchors = [];
  for (const spec of SERVER_BYTE_ANCHOR_SPECS) {
    const result = checkServerAnchor(serverBuffer, spec);
    collector.truthy(
      'elf.anchor',
      `elf.anchor.${spec.id}`,
      `${spec.id} raw bytes match the frozen server anchor`,
      result.matched,
      {
        address: hex32(spec.address),
        actualHex: result.actualHex,
        expectedHex: result.expectedHex,
      },
    );
    anchors.push({
      address: hex32(spec.address),
      bytes: result.bytes,
      expectedHex: result.expectedHex,
      id: spec.id,
      matched: result.matched,
      observedHex: result.actualHex,
    });
  }
  return anchors;
}

function verifyStrings(collector, strdefBuffer, serverBuffer) {
  const decoded = new TextDecoder('gbk').decode(strdefBuffer);
  const lines = decoded.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  collector.equal(
    'elf.string',
    'string.strdef.count',
    lines.length,
    1422,
  );
  const clientStrings = [];
  for (const spec of STRING_SPECS) {
    const actual = lines[spec.id];
    collector.equal(
      'elf.string',
      `string.strdef.${spec.id}`,
      actual,
      spec.text,
      `strdef line ${spec.id} matches the frozen UI string`,
    );
    clientStrings.push({
      id: spec.id,
      matched: actual === spec.text,
      text: actual,
    });
  }
  const serverStrings = [];
  for (const spec of SERVER_STRING_SPECS) {
    const actual = readServerCString(serverBuffer, spec.address);
    collector.equal(
      'elf.string',
      `string.server.${spec.address.toString(16)}`,
      actual,
      spec.text,
      `server string at ${hex32(spec.address)} matches`,
    );
    serverStrings.push({
      address: hex32(spec.address),
      matched: actual === spec.text,
      text: actual,
    });
  }
  return { clientStrings, serverStrings };
}

function sortedNumericObject(object) {
  return Object.fromEntries(
    Object.entries(object).sort(
      ([left], [right]) => Number(left) - Number(right),
    ),
  );
}

function verifyItemTable(collector, frmBuffer, mydBuffer) {
  const parsed = parseLegacyFrm(frmBuffer);
  const table = readLegacyTableBuffers(frmBuffer, mydBuffer, {
    activeStates: [255],
  });
  const stateCounts = {};
  for (let index = 0; index < table.physicalRowCount; index += 1) {
    const state = mydBuffer[index * table.recordLength];
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
  }
  const categoryColumn = parsed.columns.find(
    (column) => column.name === 'category',
  );
  const attributeColumn = parsed.columns.find(
    (column) => column.name === 'attribute',
  );
  const itemIdColumn = parsed.columns.find(
    (column) => column.name === 'ItemID',
  );
  collector.equal(
    'table.item',
    'table.item.geometry',
    {
      columnCount: parsed.columns.length,
      physicalRows: table.physicalRowCount,
      recordLength: parsed.recordLength,
      rowCount: table.rows.length,
      stateCounts: sortedNumericObject(stateCounts),
    },
    {
      columnCount: ITEM_TABLE_SPEC.columnCount,
      physicalRows: ITEM_TABLE_SPEC.rowCount,
      recordLength: ITEM_TABLE_SPEC.recordLength,
      rowCount: ITEM_TABLE_SPEC.rowCount,
      stateCounts: { 255: ITEM_TABLE_SPEC.rowCount },
    },
  );
  collector.equal(
    'table.item',
    'table.item.offsets',
    {
      attribute: attributeColumn.dataOffset,
      category: categoryColumn.dataOffset,
      itemId: itemIdColumn.dataOffset,
    },
    {
      attribute: ITEM_TABLE_SPEC.attributeOffset,
      category: ITEM_TABLE_SPEC.categoryOffset,
      itemId: ITEM_TABLE_SPEC.itemIdOffset,
    },
  );
  collector.equal(
    'table.item',
    'table.item.labels',
    {
      attribute: attributeColumn.intervalLabels,
      category: categoryColumn.intervalLabels,
    },
    {
      attribute: [...ITEM_TABLE_SPEC.attributeLabels],
      category: [...ITEM_TABLE_SPEC.categoryLabels],
    },
  );
  const attributeCounts = {};
  const noDropByCategory = {};
  const featureRows = Object.fromEntries(
    ITEM_TABLE_SPEC.attributeLabels.map((label) => [label, 0]),
  );
  for (const row of table.rows) {
    const attribute = row.attribute;
    attributeCounts[attribute] = (attributeCounts[attribute] ?? 0) + 1;
    for (let bit = 0; bit < ITEM_TABLE_SPEC.attributeLabels.length; bit += 1) {
      if ((attribute & (1 << bit)) !== 0) {
        featureRows[ITEM_TABLE_SPEC.attributeLabels[bit]] += 1;
      }
    }
    if ((attribute & 2) !== 0) {
      const category =
        ITEM_TABLE_SPEC.categoryLabels[row.category - 1] ??
        `unknown:${row.category}`;
      noDropByCategory[category] = (noDropByCategory[category] ?? 0) + 1;
    }
  }
  const sortedAttributeCounts = sortedNumericObject(attributeCounts);
  const sortedNoDropByCategory = Object.fromEntries(
    Object.entries(noDropByCategory).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
  const sortedFeatureRows = Object.fromEntries(
    Object.entries(featureRows).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
  collector.equal(
    'table.item',
    'table.item.attributeCounts',
    sortedAttributeCounts,
    ITEM_TABLE_SPEC.attributeCounts,
  );
  collector.equal(
    'table.item',
    'table.item.featureRows',
    sortedFeatureRows,
    ITEM_TABLE_SPEC.featureRows,
  );
  collector.equal(
    'table.item',
    'table.item.noDropRows',
    Object.values(noDropByCategory).reduce((total, count) => total + count, 0),
    ITEM_TABLE_SPEC.noDropRows,
  );
  collector.equal(
    'table.item',
    'table.item.noDropByCategory',
    sortedNoDropByCategory,
    ITEM_TABLE_SPEC.noDropByCategory,
  );
  return {
    attributeCounts: sortedAttributeCounts,
    columns: {
      attribute: {
        dataOffset: attributeColumn.dataOffset,
        intervalLabels: attributeColumn.intervalLabels,
      },
      category: {
        dataOffset: categoryColumn.dataOffset,
        intervalLabels: categoryColumn.intervalLabels,
      },
      itemId: {
        dataOffset: itemIdColumn.dataOffset,
      },
    },
    featureRows: sortedFeatureRows,
    geometry: {
      columnCount: parsed.columns.length,
      physicalRows: table.physicalRowCount,
      recordLength: parsed.recordLength,
      rowCount: table.rows.length,
      stateCounts: sortedNumericObject(stateCounts),
    },
    noDropByCategory: sortedNoDropByCategory,
    noDropRows: ITEM_TABLE_SPEC.noDropRows,
  };
}

const SLOT_RULES = Object.freeze({
  2: { min: 0, max: 255, mutation: 'identity' },
  3: { min: 0, max: 11, mutation: 'identity' },
  4: { min: 0, max: 119, mutation: 'identity' },
  5: { min: 0, max: 31, mutation: 'identity' },
  6: { min: 0, max: 8, mutation: 'decrement-if-nonzero' },
  7: { min: 0, max: 79, mutation: 'identity' },
  8: { min: 0, max: 7, mutation: 'identity' },
  9: { min: 0, max: 7, mutation: 'identity' },
  13: { min: 0, max: 1, mutation: 'identity' },
  14: { min: 0, max: 7, mutation: 'identity' },
});

const GET_SLOT_POINTER_RULES = Object.freeze({
  2: Object.freeze({
    3: Object.freeze({ base: 0x72a, max: 11 }),
    4: Object.freeze({ base: 0x742, max: 119 }),
    5: Object.freeze({ base: 0x574, max: 31 }),
    6: Object.freeze({ base: 0x5b4, max: 8 }),
    7: Object.freeze({ base: 0x5c6, max: 79 }),
    8: Object.freeze({ base: 0x67a, max: 7 }),
    9: Object.freeze({ base: 0x67a, max: 7 }),
    10: Object.freeze({ base: 0x67a, max: 7 }),
    13: Object.freeze({ base: 0x67a, max: 7 }),
    14: Object.freeze({ base: 0x67a, max: 7 }),
  }),
  4: Object.freeze({
    5: Object.freeze({ base: 0x57c, max: 31 }),
    6: Object.freeze({ base: 0x5bc, max: 7 }),
    7: Object.freeze({ base: 0x5cc, max: 79 }),
  }),
  6: Object.freeze({
    5: Object.freeze({ base: 0xd0, max: 31 }),
    6: Object.freeze({ base: 0x110, max: 8 }),
  }),
  8: Object.freeze({
    5: Object.freeze({ base: 0x8c, max: 31 }),
    6: Object.freeze({ base: 0xcc, max: 7 }),
  }),
});

function signed32(value) {
  const normalized = Number(value) >>> 0;
  return normalized >= 0x80000000 ? normalized - 0x100000000 : normalized;
}

export function modelSlotValidator(slotType, slotNo) {
  const rule = SLOT_RULES[slotType];
  if (!rule || !Number.isInteger(slotNo) || slotNo < rule.min || slotNo > rule.max) {
    return {
      mutated: false,
      original: slotNo,
      result: -1,
      slotNoAfter: slotNo,
    };
  }
  const slotNoAfter =
    rule.mutation === 'decrement-if-nonzero' && slotNo !== 0
      ? slotNo - 1
      : slotNo;
  return {
    mutated: slotNoAfter !== slotNo,
    original: slotNo,
    result: 1,
    slotNoAfter,
  };
}

export function modelGetSlotPointerRule(spawnTypeMasked, slotType, slotNo) {
  const rule = GET_SLOT_POINTER_RULES[spawnTypeMasked]?.[slotType];
  if (!rule || slotNo < 0 || slotNo > rule.max) {
    return null;
  }
  return {
    base: rule.base,
    max: rule.max,
    pointerOffset: rule.base + slotNo * 2,
    strideBytes: 2,
  };
}

export function modelBagInnerBase(spawnTypeMasked, outerSlotType, outerSlotNo) {
  if (spawnTypeMasked === 2) {
    return {
      base: outerSlotType === 6 ? 0x5c6 : 0x68a,
      offset: (outerSlotType === 6 ? 0x5c6 : 0x68a) + outerSlotNo * 20,
      strideBytes: 20,
    };
  }
  if (spawnTypeMasked === 4) {
    return {
      base: 0x5cc,
      offset: 0x5cc + outerSlotNo * 20,
      strideBytes: 20,
    };
  }
  if (spawnTypeMasked === 8) {
    return {
      base: 0xdc,
      offset: 0xdc + outerSlotNo * 20,
      strideBytes: 20,
    };
  }
  return null;
}

export function modelCheckSlotItemAttribute({
  bagInnerItems = [],
  mask,
  outerItem,
  outerSlotEmpty = false,
  slotNo,
  slotType,
  spawnTypeMasked,
}) {
  if (slotType === 3 || slotType === 4) return -1;
  const pointer = modelGetSlotPointerRule(spawnTypeMasked, slotType, slotNo);
  if (!pointer || outerSlotEmpty || !outerItem) return -1;
  if ((outerItem.attribute & mask) !== 0) return 1;
  if (outerItem.category !== 2) return 0;
  const innerBase = modelBagInnerBase(spawnTypeMasked, slotType, slotNo);
  if (!innerBase) return -1;
  for (let index = 0; index < (outerItem.innerCount ?? 0); index += 1) {
    const innerItem = bagInnerItems[index];
    if (innerItem && (innerItem.attribute & mask) !== 0) return 1;
  }
  return 0;
}

export function modelDropStateGate(spawn) {
  if (!spawn) return { allowed: false, reason: 'missing-spawn' };
  if ((spawn.flags170 & 0x200) !== 0) {
    return { allowed: false, reason: 'flag-0x200' };
  }
  if ([4, 5, 6].includes(spawn.state184)) {
    return { allowed: false, reason: `state-${spawn.state184}` };
  }
  if (spawn.state184 === 2 && [1, 5, 9, 13].includes(spawn.substate188)) {
    return {
      allowed: false,
      reason: `state2-substate-${spawn.substate188}`,
    };
  }
  return { allowed: true, reason: null };
}

export function modelDestroyStateGate(spawn) {
  if (!spawn) return { allowed: false, reason: 'missing-spawn' };
  if ((spawn.flags170 & 0x200) !== 0) {
    return { allowed: false, reason: 'flag-0x200' };
  }
  if ([4, 5, 6].includes(spawn.state184)) {
    return { allowed: false, reason: `state-${spawn.state184}` };
  }
  if (spawn.state184 === 2 && [1, 5, 9].includes(spawn.substate188)) {
    return {
      allowed: false,
      reason: `state2-substate-${spawn.substate188}`,
    };
  }
  return { allowed: true, reason: null };
}

export function modelDropHelperFlow({
  addItemCalls = true,
  allocationItem = true,
  attributeCheckResult,
  heldCount = 1,
  session = true,
  spawnItem = true,
  spawnTypeMasked = 2,
  weight = 3,
}) {
  const events = [];
  if (spawnTypeMasked !== 2) {
    events.push('nwlog:invalid-spawn-type');
    return {
      addedItemStateMayRemain: false,
      downlink: null,
      events,
      outcome: 'invalid-spawn-type',
      result: 0,
      weightDecrementApplied: false,
    };
  }
  if (heldCount === 0) {
    return {
      addedItemStateMayRemain: false,
      downlink: null,
      events,
      outcome: 'empty-held-slot',
      result: 0,
      weightDecrementApplied: false,
    };
  }
  if (!session) {
    events.push('nwlog:no-session');
    return {
      addedItemStateMayRemain: false,
      downlink: null,
      events,
      outcome: 'no-session',
      result: 0,
      weightDecrementApplied: false,
    };
  }
  events.push('check_slot_item_attribute');
  if (attributeCheckResult === 1) {
    events.push('send_MsgNoArg:code-0x82-arg-0x10');
    return {
      addedItemStateMayRemain: false,
      downlink: null,
      events,
      outcome: 'no-drop-reject',
      result: 0,
      weightDecrementApplied: false,
    };
  }
  events.push('calc_items_weight_by_slottypeno', 'dec_player_items_weight');
  const weightDecrementApplied = true;
  events.push('make_item_from_playerslot');
  if (!allocationItem) {
    return {
      addedItemStateMayRemain: false,
      compensationObserved: false,
      downlink: null,
      events,
      outcome: 'allocation-null-after-weight-decrement',
      result: 0,
      weightDecrementApplied,
    };
  }
  events.push(addItemCalls ? 'add_item' : 'add_item-skipped');
  const addedItemStateMayRemain = addItemCalls;
  events.push('make_spawn_item');
  if (!spawnItem) {
    events.push('free-item-object');
    return {
      addedItemStateMayRemain,
      compensationObserved: false,
      downlink: null,
      events,
      outcome: 'spawn-null-after-add-item',
      result: 0,
      weightDecrementApplied,
    };
  }
  events.push('add_spawn', 'send_zone_spawn_all', 'DoDropHeld', 'db_log', 'count_itemins', 'nwlog');
  return {
    addedItemStateMayRemain,
    compensationObserved: false,
    dbLog: {
      action: 0x04,
      cause: 0x0b,
      object: 'held-instance-id',
      objectType: 2,
    },
    downlink: { opcode: '0x0049', spawnId: 'packet-spawn-id' },
    events,
    outcome: 'success',
    result: 1,
    weightDecrementAmount: weight,
    weightDecrementApplied,
  };
}

export function modelDestroyExecution({
  attributeCheck = null,
  dbQueryOk = true,
  deleteCount,
  heldItemExists = true,
  packetSpawnId = 1,
  sessionSpawnExists = true,
  spawn = { flags170: 0, state184: 0, substate188: 0 },
}) {
  const events = [];
  if (!sessionSpawnExists) {
    events.push('nwlog:spawn-missing');
    return {
      attributeCheck,
      dbLog: null,
      downlink: null,
      events,
      outcome: 'missing-spawn',
      saveRequested: false,
    };
  }
  const gate = modelDestroyStateGate(spawn);
  if (!gate.allowed) {
    return {
      attributeCheck,
      dbLog: null,
      downlink: null,
      events,
      outcome: gate.reason,
      saveRequested: false,
    };
  }
  if (!heldItemExists) {
    return {
      attributeCheck,
      dbLog: null,
      downlink: null,
      events,
      outcome: 'held-item-missing',
      saveRequested: false,
    };
  }
  const dbLog = {
    action: 0x04,
    cause: 0x0f,
    object: 'held-instance-id',
    objectType: 2,
    queryOk: dbQueryOk,
    returnValue: dbQueryOk ? 0 : 1,
  };
  events.push('db_log');
  events.push('del_item_by_slottypeno');
  if (deleteCount === 0) {
    return {
      attributeCheck,
      dbLog,
      downlink: null,
      events,
      outcome: 'delete-returned-zero-after-audit',
      saveRequested: false,
    };
  }
  events.push('DoDestroyHeld', 'request_save_player_item', 'nwlog:deleted-count');
  return {
    attributeCheck,
    dbLog,
    downlink: {
      opcode: '0x004a',
      packetSpawnId,
    },
    events,
    nwlog: {
      deletedCount: deleteCount,
      heldInstanceIdIncluded: false,
    },
    outcome: 'success',
    saveRequested: true,
  };
}

export function modelSaveRequest({ currentPulse = 0, dirtyFlags = 0, pulse = 1234 }) {
  const nextFlags = dirtyFlags | 0x20;
  const firstSchedule = currentPulse === 0;
  return {
    ackSent: false,
    immediateDatabaseWrite: false,
    nextDirtyFlags: nextFlags,
    nextPulse: firstSchedule ? pulse : currentPulse,
    scheduleRecorded: firstSchedule,
  };
}

export function modelDbLog({
  action,
  cause,
  charId,
  object,
  objectType,
  queryOk,
  serverId,
  xPos = 0,
  yPos = 0,
  zPos = 0,
  zoneId,
}) {
  const sql =
    `insert into ICharLog set ServerID=${serverId},time=now(),ZoneID=${zoneId},`
    + `xPos=${xPos},yPos=${yPos},zPos=${zPos},CharID=${charId},`
    + `ObjectType=${objectType},Object=${object},Action=${action},Cause=${cause}`;
  return {
    errorLogSequence: queryOk ? [] : ['mysql_error', 'nwlog'],
    ignoredByCallers: true,
    queryOk,
    returnValue: queryOk ? 0 : 1,
    sql,
  };
}

export function modelTakeDispatch(input) {
  const {
    battleActive = false,
    battleTargetSlotIndex = null,
    battleTargetSlotType = null,
    casting = false,
    flags170 = 0,
    heldIndex = 0,
    heldInstanceExists = true,
    heldInstanceIdNonzero = true,
    heldInstanceType26 = 1,
    itembaseExists = true,
    packetSpawnId = 0x4567,
    sessionSpawnExists = true,
    slotIndex = 0,
    slotType = 2,
    spawnTypeMasked = 2,
  } = input;
  const validation = modelSlotValidator(slotType, slotIndex);
  if (validation.result !== 1) {
    return {
      helper: null,
      log: 'invalid-slot',
      outcome: 'log-invalid-slot',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if (!sessionSpawnExists || spawnTypeMasked !== 2) {
    return {
      helper: null,
      log: 'invalid-spawn',
      outcome: 'log-invalid-spawn',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if ((flags170 & 0x3a80) !== 0) {
    return {
      helper: null,
      log: null,
      outcome: 'return-silent-flags',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if (heldIndex < 0) {
    return {
      helper: null,
      log: null,
      outcome: 'return-silent-held-index',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if (!heldInstanceExists || !heldInstanceIdNonzero) {
    return {
      helper: null,
      log: 'held-instance-null',
      outcome: 'log-held-instance-null',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if (!itembaseExists) {
    return {
      helper: null,
      log: 'itembase-null',
      outcome: 'log-itembase-null',
      response: null,
      tailSave: false,
      validation,
    };
  }
  const normalizedSlotIndex = validation.slotNoAfter;
  if (
    casting
    && slotType === 5
    && (
      normalizedSlotIndex <= 4
      || (
        battleActive
        && battleTargetSlotType === 5
        && battleTargetSlotIndex === normalizedSlotIndex
      )
    )
  ) {
    return {
      helper: null,
      log: null,
      outcome: 'return-silent-casting-type5',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if (
    casting
    && slotType === 6
    && (
      (
        battleActive
        && battleTargetSlotType === 6
        && battleTargetSlotIndex === normalizedSlotIndex
      )
      || heldInstanceType26 === 2
    )
  ) {
    return {
      helper: null,
      log: null,
      outcome: 'return-silent-casting-type6',
      response: null,
      tailSave: false,
      validation,
    };
  }
  if (
    casting
    && slotType === 7
    && battleActive
    && battleTargetSlotType === 7
    && battleTargetSlotIndex === normalizedSlotIndex
  ) {
    return {
      helper: null,
      log: null,
      outcome: 'return-silent-casting-type7',
      response: null,
      tailSave: false,
      validation,
    };
  }
  const helperByType = {
    2: 'take_helditem_auto',
    3: 'take_helditem_bslot',
    4: 'take_helditem_bitem',
    5: 'take_helditem_equip',
    6: 'take_helditem_cslot',
    7: 'take_helditem_citem',
    8: 'take_helditem_tslot',
    9: 'take_helditem_tslot',
    13: 'take_helditem_tslot',
    14: 'take_helditem_tslot',
  };
  const helper = helperByType[slotType];
  if (!helper) {
    return {
      helper: null,
      log: 'invalid-slot',
      outcome: 'log-invalid-slot',
      response: null,
      tailSave: false,
      validation,
    };
  }
  return {
    helper,
    log: null,
    outcome: 'dispatch',
    response: {
      packetSpawnId,
      slotIndex: normalizedSlotIndex,
      slotType,
    },
    tailSave: slotType >= 2 && slotType <= 7,
    validation,
  };
}

export function modelPickRoute(slotType) {
  if (slotType === 0) return { handler: 'PickItem_ground', queryOnly: false };
  if (slotType === 3 || slotType === 4) return { handler: 'PickItem_bank', queryOnly: false };
  if (
    (slotType >= 5 && slotType <= 9)
    || slotType === 13
    || slotType === 14
  ) {
    return { handler: 'PickItem_internal', queryOnly: false };
  }
  if (slotType === 1) return { handler: 'PickItem_loot', queryOnly: true };
  if (slotType === 12) return { handler: 'PickItem_loot', queryOnly: false };
  return { handler: null, queryOnly: false };
}

export function modelPickGroundEntryGate({
  distance2,
  spawnExists = true,
  spawnTypeMasked,
  state184 = 0,
  substate188 = 0,
}) {
  if (!spawnExists || spawnTypeMasked !== 0x0a) {
    return {
      allowed: false,
      error: null,
      reason: spawnExists ? 'invalid-spawn-type' : 'spawn-missing',
    };
  }
  if (distance2 > 100) {
    return {
      allowed: false,
      error: { arg: 0x10, code: 0x81 },
      reason: 'distance-greater-than-100',
    };
  }
  if (state184 === 2 && [1, 5, 9, 13].includes(substate188)) {
    return {
      allowed: false,
      error: null,
      reason: `state2-substate-${substate188}`,
    };
  }
  return { allowed: true, error: null, reason: null };
}

export function modelPickAttributeGate({
  attribute = 0,
  lore = false,
  queryOnly = false,
  route,
}) {
  if (route === 'ground') {
    if (lore) return { error: { arg: 0x10, code: 0x5a }, passes: false, mask: null };
    if ((attribute & 0x20) !== 0) {
      return { error: { arg: 0x10, code: 0x74 }, passes: false, mask: 0x20 };
    }
    return { error: null, passes: true, mask: 0x20 };
  }
  if (route === 'internal') {
    if ((attribute & 0x20) !== 0) {
      return { error: { arg: 0x10, code: 0x74 }, passes: false, mask: 0x20 };
    }
    return {
      error: null,
      passes: true,
      stackableSplit: (attribute & 0x08) !== 0,
      mask: 0x20,
    };
  }
  if (route === 'loot') {
    if (queryOnly && (attribute & 2) !== 0) {
      return {
        error: null,
        passes: false,
        query: 'DoQueryPickNoDrop',
        queryOpcode: '0x00f6',
        queryMask: 2,
      };
    }
    return {
      error: null,
      passes: true,
      query: null,
      queryOpcode: null,
      queryMask: queryOnly ? 2 : null,
    };
  }
  return { error: null, passes: true, mask: null };
}

export function modelPickTradeState(heldState, counterpartyState) {
  if (heldState === 3 || counterpartyState === 3) {
    return {
      mutations: [],
      outcome: 'fixed-marker',
      response: { marker: 52, result: 0, slotIndex: 0 },
    };
  }
  if (heldState === 2 || counterpartyState === 2) {
    return {
      mutations: [
        { from: heldState, offset: 149, target: 'held', to: 1 },
        { from: counterpartyState, offset: 149, target: 'counterparty', to: 1 },
      ],
      outcome: 'reset-to-one-and-popup',
      response: null,
    };
  }
  if (heldState === 1 && counterpartyState === 1) {
    return { mutations: [], outcome: 'continue', response: null };
  }
  return { mutations: [], outcome: 'continue', response: null };
}

export function modelClientPacket(builderId, input = {}) {
  const spec = CLIENT_BUILDER_SPECS.find((entry) => entry.id === builderId);
  if (!spec) throw new TypeError(`unknown builder: ${builderId}`);
  const residue = input.residue ?? 0;
  const wire = Buffer.alloc(spec.wireBytes, residue);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(spec.declaredLength, 2);
  wire.writeUInt16LE(spec.opcode, 4);
  if (input.timecode !== null && input.timecode !== undefined) {
    wire.writeUInt16LE(input.timecode & 0xffff, 6);
  }
  wire.writeUInt16LE((input.spawnId ?? 0) & 0xffff, 8);
  if (builderId === 'pick') {
    wire.writeUInt8((input.arg1 ?? 0) & 0xff, 10);
    wire.writeUInt16LE((input.arg2 ?? 0) & 0xffff, 12);
  } else if (builderId === 'take') {
    wire.writeUInt8((input.slotType ?? 0) & 0xff, 10);
    wire.writeUInt8((input.slotNo ?? 0) & 0xff, 11);
  }
  return {
    bytes: wire.length,
    hex: wire.toString('hex'),
  };
}

export function modelNoArgPacket({ arg, code, timecode }) {
  const wire = Buffer.alloc(16, 0);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x0c, 2);
  wire.writeUInt16LE(0x00c7, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(code & 0xffff, 8);
  wire.writeUInt16LE(arg & 0xffff, 10);
  return { bytes: wire.length, hex: wire.toString('hex') };
}

export function modelQueryPickNoDropPacket({ lootWinSlotNo, timecode }) {
  const wire = Buffer.alloc(12, 0);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x0008, 2);
  wire.writeUInt16LE(0x00f6, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt32LE(lootWinSlotNo >>> 0, 8);
  return { bytes: wire.length, hex: wire.toString('hex') };
}

export function modelPickResponsePacket({
  payload22 = null,
  slotNo,
  slotType,
  spawnId,
  timecode,
}) {
  const wire = Buffer.alloc(36, 0);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x0020, 2);
  wire.writeUInt16LE(0x0042, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(spawnId & 0xffff, 8);
  wire.writeUInt8(slotType & 0xff, 10);
  wire.writeUInt8(0, 11);
  const responseSlotNo = slotType === 6 ? (slotNo + 1) & 0xffff : slotNo;
  wire.writeUInt16LE(responseSlotNo & 0xffff, 12);
  if (payload22) {
    Buffer.from(payload22).copy(wire, 14, 0, 22);
  }
  return {
    bytes: wire.length,
    fields: {
      reservedByte: wire.readUInt8(11),
      responseSlotNo: wire.readUInt16LE(12),
    },
    hex: wire.toString('hex'),
  };
}

export function modelActionDispatch(command, keyState = {}) {
  const entry = ACTION_ENTRY_SPECS.find(
    (spec) => spec.command === Number(command),
  );
  if (!entry) return { builder: null, command: `0x${Number(command).toString(16)}` };
  if (entry.command === 0x300c) {
    if (!keyState.playerSpawnPresent || !keyState.playerGate9c56Nonzero) {
      return { builder: null, command: '0x300c', outcome: 'gate-failed' };
    }
    return { builder: 'destroy', command: '0x300c', outcome: 'dispatch' };
  }
  if (entry.command === 0x3015) {
    return {
      builder: null,
      command: '0x3015',
      confirmCommand: '0x300c',
      outcome: 'production-material-confirm',
      promptStringIds: [0x331, 0x330],
    };
  }
  if (entry.command === 0x302b) {
    return {
      builder: 'pick',
      command: '0x302b',
      extraArg: 12,
      outcome: 'dispatch',
    };
  }
  if (entry.command === 0x302d) {
    return { builder: 'drop', command: '0x302d', outcome: 'dispatch' };
  }
  return {
    builder: null,
    command: `0x${entry.command.toString(16).padStart(4, '0')}`,
    outcome: 'non-builder-route',
  };
}

export const MODEL_CONSTANTS = Object.freeze({
  dropFlagMask: 0x0200,
  dropBlockedStates: Object.freeze([4, 5, 6]),
  dropBlockedSubstates: Object.freeze([1, 5, 9, 13]),
  destroyBlockedSubstates: Object.freeze([1, 5, 9]),
  takeBlockedFlagMask: 0x3a80,
  saveDirtyItemBit: 0x20,
  pickGroundMask: 0x20,
  pickGroundSpawnTypeMask: 0x0a,
  pickGroundDistance: 100,
  pickGroundDistanceError: Object.freeze({ arg: 0x10, code: 0x81 }),
  pickLootQueryMask: 0x02,
  pickInternalMask: 0x20,
  pickStackableBit: 0x08,
  messageOpcodes: Object.freeze({
    pickDownlink: 0x0042,
    queryPickNoDrop: 0x00f6,
    noArg: 0x00c7,
    dropDownlink: 0x0049,
    destroyDownlink: 0x004a,
  }),
  messageCodes: Object.freeze({
    dropRejected: 0x0082,
    groundLore: 0x005a,
    nopick: 0x0074,
  }),
});

export function runE174Models() {
  const validatorCases = {
    type2Min: modelSlotValidator(2, 0),
    type2Max: modelSlotValidator(2, 255),
    type2Overflow: modelSlotValidator(2, 256),
    type2Negative: modelSlotValidator(2, -1),
    type3Max: modelSlotValidator(3, 11),
    type4Max: modelSlotValidator(4, 119),
    type5Max: modelSlotValidator(5, 31),
    type6Zero: modelSlotValidator(6, 0),
    type6Five: modelSlotValidator(6, 5),
    type6Eight: modelSlotValidator(6, 8),
    type6Nine: modelSlotValidator(6, 9),
    type7Max: modelSlotValidator(7, 79),
    type8Max: modelSlotValidator(8, 7),
    type9Max: modelSlotValidator(9, 7),
    type13Max: modelSlotValidator(13, 1),
    type14Max: modelSlotValidator(14, 7),
    unsupportedType0: modelSlotValidator(0, 0),
    unsupportedType1: modelSlotValidator(1, 0),
    unsupportedType10: modelSlotValidator(10, 0),
    unsupportedType12: modelSlotValidator(12, 0),
  };

  const pointerCases = {
    playerArmor0: modelGetSlotPointerRule(2, 3, 0),
    playerWeapon31: modelGetSlotPointerRule(2, 5, 31),
    playerConsumable8: modelGetSlotPointerRule(2, 6, 8),
    playerOutOfRange: modelGetSlotPointerRule(2, 6, 9),
    np4Equip31: modelGetSlotPointerRule(4, 5, 31),
    np4InvalidType: modelGetSlotPointerRule(4, 4, 0),
    np6Bag0: modelGetSlotPointerRule(6, 5, 0),
    np8Consumable7: modelGetSlotPointerRule(8, 6, 7),
    bagPlayerType6: modelBagInnerBase(2, 6, 5),
    commonBag: modelBagInnerBase(2, 5, 3),
    np4Bag: modelBagInnerBase(4, 7, 2),
    np8Bag: modelBagInnerBase(8, 6, 1),
    np6BagUnsupported: modelBagInnerBase(6, 5, 0),
  };

  const attributeCases = {
    unsupportedSlot3: modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { attribute: 2, category: 1, innerCount: 0 },
      slotNo: 0,
      slotType: 3,
      spawnTypeMasked: 2,
    }),
    unsupportedSlot4: modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { attribute: 2, category: 1, innerCount: 0 },
      slotNo: 0,
      slotType: 4,
      spawnTypeMasked: 4,
    }),
    emptySlot: modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { attribute: 2, category: 1, innerCount: 0 },
      outerSlotEmpty: true,
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    missingPointerRule: modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { attribute: 2, category: 1, innerCount: 0 },
      slotNo: 0,
      slotType: 2,
      spawnTypeMasked: 6,
    }),
    outerMatch: modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { attribute: 2, category: 1, innerCount: 0 },
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    outerNoMatchNonBag: modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { attribute: 0, category: 1, innerCount: 0 },
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    bagInnerMatch: modelCheckSlotItemAttribute({
      bagInnerItems: [
        { attribute: 0, category: 1 },
        { attribute: 2, category: 1 },
      ],
      mask: 2,
      outerItem: { attribute: 0, category: 2, innerCount: 2 },
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    bagInnerNoMatch: modelCheckSlotItemAttribute({
      bagInnerItems: [{ attribute: 0, category: 1 }],
      mask: 2,
      outerItem: { attribute: 0, category: 2, innerCount: 1 },
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    bagOneLayerOnly: modelCheckSlotItemAttribute({
      bagInnerItems: [
        { attribute: 0, category: 2, innerCount: 1, nested: [{ attribute: 2 }] },
      ],
      mask: 2,
      outerItem: { attribute: 0, category: 2, innerCount: 1 },
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
  };

  const dropGateCases = {
    normal: modelDropStateGate({ flags170: 0, state184: 0, substate188: 0 }),
    state3: modelDropStateGate({ flags170: 0, state184: 3, substate188: 0 }),
    state2Substate2: modelDropStateGate({
      flags170: 0,
      state184: 2,
      substate188: 2,
    }),
    state2Substate13: modelDropStateGate({
      flags170: 0,
      state184: 2,
      substate188: 13,
    }),
    state4: modelDropStateGate({ flags170: 0, state184: 4, substate188: 0 }),
    state5: modelDropStateGate({ flags170: 0, state184: 5, substate188: 0 }),
    state6: modelDropStateGate({ flags170: 0, state184: 6, substate188: 0 }),
    flag200: modelDropStateGate({
      flags170: 0x200,
      state184: 0,
      substate188: 0,
    }),
    missing: modelDropStateGate(null),
  };

  const destroyGateCases = {
    state2Substate13: modelDestroyStateGate({
      flags170: 0,
      state184: 2,
      substate188: 13,
    }),
    state2Substate9: modelDestroyStateGate({
      flags170: 0,
      state184: 2,
      substate188: 9,
    }),
    state4: modelDestroyStateGate({ flags170: 0, state184: 4, substate188: 0 }),
    flag200: modelDestroyStateGate({
      flags170: 0x200,
      state184: 0,
      substate188: 0,
    }),
    missing: modelDestroyStateGate(null),
  };

  const dropFlowCases = {
    success: modelDropHelperFlow({
      attributeCheckResult: 0,
      heldCount: 1,
      session: true,
      spawnTypeMasked: 2,
      weight: 3,
    }),
    unsupportedAttributeContinues: modelDropHelperFlow({
      attributeCheckResult: -1,
      heldCount: 1,
      session: true,
      spawnTypeMasked: 2,
      weight: 3,
    }),
    noDropRejected: modelDropHelperFlow({
      attributeCheckResult: 1,
      heldCount: 1,
      session: true,
      spawnTypeMasked: 2,
      weight: 3,
    }),
    invalidSpawnType: modelDropHelperFlow({
      attributeCheckResult: 0,
      heldCount: 1,
      session: true,
      spawnTypeMasked: 4,
      weight: 3,
    }),
    emptyHeldSlot: modelDropHelperFlow({
      attributeCheckResult: 0,
      heldCount: 0,
      session: true,
      spawnTypeMasked: 2,
      weight: 3,
    }),
    noSession: modelDropHelperFlow({
      attributeCheckResult: 0,
      heldCount: 1,
      session: false,
      spawnTypeMasked: 2,
      weight: 3,
    }),
    allocationNull: modelDropHelperFlow({
      allocationItem: false,
      attributeCheckResult: 0,
      heldCount: 1,
      session: true,
      spawnTypeMasked: 2,
      weight: 3,
    }),
    spawnNull: modelDropHelperFlow({
      attributeCheckResult: 0,
      heldCount: 1,
      session: true,
      spawnItem: false,
      spawnTypeMasked: 2,
      weight: 3,
    }),
  };

  const destroyCases = {
    success: modelDestroyExecution({
      deleteCount: 1,
      packetSpawnId: 0x3456,
    }),
    queryFailureIgnored: modelDestroyExecution({
      dbQueryOk: false,
      deleteCount: 1,
      packetSpawnId: 0x3456,
    }),
    deleteZeroLeavesAudit: modelDestroyExecution({
      deleteCount: 0,
      packetSpawnId: 0x3456,
    }),
    state2Substate13Allowed: modelDestroyExecution({
      deleteCount: 2,
      packetSpawnId: 0x3456,
      spawn: { flags170: 0, state184: 2, substate188: 13 },
    }),
    noDropBitNotChecked: modelDestroyExecution({
      attributeCheck: 1,
      deleteCount: 1,
      packetSpawnId: 0x3456,
    }),
    missingSessionSpawn: modelDestroyExecution({
      deleteCount: 1,
      sessionSpawnExists: false,
    }),
    flagGate: modelDestroyExecution({
      deleteCount: 1,
      spawn: { flags170: 0x200, state184: 0, substate188: 0 },
    }),
    state2Substate1: modelDestroyExecution({
      deleteCount: 1,
      spawn: { flags170: 0, state184: 2, substate188: 1 },
    }),
    heldItemMissing: modelDestroyExecution({
      deleteCount: 1,
      heldItemExists: false,
    }),
  };

  const saveCases = {
    firstRequest: modelSaveRequest({
      currentPulse: 0,
      dirtyFlags: 0,
      pulse: 1234,
    }),
    alreadyPending: modelSaveRequest({
      currentPulse: 99,
      dirtyFlags: 7,
      pulse: 1234,
    }),
  };

  const dbLogBase = {
    action: 0x04,
    cause: 0x0b,
    charId: 7001,
    object: 9002,
    objectType: 2,
    serverId: 1,
    xPos: 12.5,
    yPos: -3.25,
    zPos: 8,
    zoneId: 599,
  };
  const dbLogCases = {
    ok: modelDbLog({ ...dbLogBase, queryOk: true }),
    failed: modelDbLog({ ...dbLogBase, queryOk: false }),
  };

  const takeCases = {
    autoType2: modelTakeDispatch({ slotType: 2, slotIndex: 0 }),
    bankSlotType3: modelTakeDispatch({ slotType: 3, slotIndex: 11 }),
    bankItemType4: modelTakeDispatch({ slotType: 4, slotIndex: 119 }),
    equipType5: modelTakeDispatch({ slotType: 5, slotIndex: 0 }),
    containerType6: modelTakeDispatch({ slotType: 6, slotIndex: 5 }),
    containerType6Zero: modelTakeDispatch({ slotType: 6, slotIndex: 0 }),
    containerItemType7: modelTakeDispatch({ slotType: 7, slotIndex: 79 }),
    tradeType8: modelTakeDispatch({ slotType: 8, slotIndex: 7 }),
    tradeType9: modelTakeDispatch({ slotType: 9, slotIndex: 7 }),
    tradeType13: modelTakeDispatch({ slotType: 13, slotIndex: 1 }),
    tradeType14: modelTakeDispatch({ slotType: 14, slotIndex: 7 }),
    invalidType: modelTakeDispatch({ slotType: 0, slotIndex: 0 }),
    invalidSlot: modelTakeDispatch({ slotType: 5, slotIndex: 32 }),
    invalidSpawn: modelTakeDispatch({
      sessionSpawnExists: false,
      slotType: 2,
      slotIndex: 0,
    }),
    invalidSpawnType: modelTakeDispatch({
      spawnTypeMasked: 4,
      slotType: 2,
      slotIndex: 0,
    }),
    blockedFlags: modelTakeDispatch({
      flags170: 0x2000,
      slotType: 2,
      slotIndex: 0,
    }),
    negativeHeldIndex: modelTakeDispatch({
      heldIndex: -1,
      slotType: 2,
      slotIndex: 0,
    }),
    missingHeldInstance: modelTakeDispatch({
      heldInstanceExists: false,
      slotType: 2,
      slotIndex: 0,
    }),
    zeroHeldInstanceId: modelTakeDispatch({
      heldInstanceIdNonzero: false,
      slotType: 2,
      slotIndex: 0,
    }),
    missingItembase: modelTakeDispatch({
      itembaseExists: false,
      slotType: 2,
      slotIndex: 0,
    }),
    castingType5Blocked: modelTakeDispatch({
      casting: true,
      slotType: 5,
      slotIndex: 4,
    }),
    castingType5BattleTarget: modelTakeDispatch({
      battleActive: true,
      battleTargetSlotIndex: 5,
      battleTargetSlotType: 5,
      casting: true,
      slotType: 5,
      slotIndex: 5,
    }),
    castingType5Allowed: modelTakeDispatch({
      battleActive: true,
      battleTargetSlotIndex: 4,
      battleTargetSlotType: 5,
      casting: true,
      slotType: 5,
      slotIndex: 5,
    }),
    castingType6BattleTarget: modelTakeDispatch({
      battleActive: true,
      battleTargetSlotIndex: 4,
      battleTargetSlotType: 6,
      casting: true,
      slotType: 6,
      slotIndex: 5,
    }),
    castingType6Type26Blocked: modelTakeDispatch({
      casting: true,
      heldInstanceType26: 2,
      slotType: 6,
      slotIndex: 5,
    }),
    castingType6Allowed: modelTakeDispatch({
      casting: true,
      heldInstanceType26: 1,
      slotType: 6,
      slotIndex: 5,
    }),
    castingType7BattleTarget: modelTakeDispatch({
      battleActive: true,
      battleTargetSlotIndex: 79,
      battleTargetSlotType: 7,
      casting: true,
      slotType: 7,
      slotIndex: 79,
    }),
    castingType7Allowed: modelTakeDispatch({
      battleActive: true,
      battleTargetSlotIndex: 78,
      battleTargetSlotType: 7,
      casting: true,
      slotType: 7,
      slotIndex: 79,
    }),
    castingDoesNotBlockType2: modelTakeDispatch({
      casting: true,
      slotType: 2,
      slotIndex: 0,
    }),
  };

  const pickRouteCases = Object.fromEntries(
    [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(
      (slotType) => [`type${slotType}`, modelPickRoute(slotType)],
    ),
  );

  const pickGroundGateCases = {
    passBoundary: modelPickGroundEntryGate({
      distance2: 100,
      spawnTypeMasked: 0x0a,
    }),
    wrongSpawnType: modelPickGroundEntryGate({
      distance2: 0,
      spawnTypeMasked: 0x02,
    }),
    tooFar: modelPickGroundEntryGate({
      distance2: 100.0001,
      spawnTypeMasked: 0x0a,
    }),
    unorderedDistance: modelPickGroundEntryGate({
      distance2: Number.NaN,
      spawnTypeMasked: 0x0a,
    }),
    state2Substate13: modelPickGroundEntryGate({
      distance2: 1,
      spawnTypeMasked: 0x0a,
      state184: 2,
      substate188: 13,
    }),
    state2Substate2: modelPickGroundEntryGate({
      distance2: 1,
      spawnTypeMasked: 0x0a,
      state184: 2,
      substate188: 2,
    }),
    missingSpawn: modelPickGroundEntryGate({
      distance2: 0,
      spawnExists: false,
      spawnTypeMasked: 0x0a,
    }),
  };

  const pickAttributeCases = {
    groundPass: modelPickAttributeGate({ attribute: 0, route: 'ground' }),
    groundLore: modelPickAttributeGate({
      attribute: 0,
      lore: true,
      route: 'ground',
    }),
    groundLoreWithNoPick: modelPickAttributeGate({
      attribute: 0x20,
      lore: true,
      route: 'ground',
    }),
    groundNoPick: modelPickAttributeGate({
      attribute: 0x20,
      route: 'ground',
    }),
    groundStackableAllowed: modelPickAttributeGate({
      attribute: 0x08,
      route: 'ground',
    }),
    internalPass: modelPickAttributeGate({ attribute: 0, route: 'internal' }),
    internalNoPick: modelPickAttributeGate({
      attribute: 0x20,
      route: 'internal',
    }),
    internalStackable: modelPickAttributeGate({
      attribute: 0x08,
      route: 'internal',
    }),
    internalLoreAllowed: modelPickAttributeGate({
      attribute: 0x01,
      route: 'internal',
    }),
    lootQueryNoDrop: modelPickAttributeGate({
      attribute: 0x02,
      queryOnly: true,
      route: 'loot',
    }),
    lootQueryNoDropMaskMiss: modelPickAttributeGate({
      attribute: 0x04,
      queryOnly: true,
      route: 'loot',
    }),
    lootNormalNoDropAllowed: modelPickAttributeGate({
      attribute: 0x02,
      queryOnly: false,
      route: 'loot',
    }),
  };

  const tradeCases = {
    heldFixed: modelPickTradeState(3, 0),
    partnerFixed: modelPickTradeState(0, 3),
    heldReset: modelPickTradeState(2, 0),
    partnerReset: modelPickTradeState(0, 2),
    bothOne: modelPickTradeState(1, 1),
    bothZero: modelPickTradeState(0, 0),
  };

  const payload22 = Buffer.from(
    '00112233445566778899aabbccddeeff102030405060',
    'hex',
  );
  const packetCases = {
    pick: modelClientPacket('pick', {
      arg1: 5,
      arg2: 0x1122,
      residue: 0xff,
      spawnId: 0xabcd,
      timecode: 0x1234,
    }),
    pickNullTimerResidue: modelClientPacket('pick', {
      arg1: 2,
      arg2: 3,
      residue: 0xaa,
      spawnId: 1,
      timecode: null,
    }),
    take: modelClientPacket('take', {
      slotNo: 5,
      slotType: 6,
      spawnId: 0x1234,
      timecode: 0x2222,
    }),
    drop: modelClientPacket('drop', {
      spawnId: 0x1234,
      timecode: 0x3344,
    }),
    destroy: modelClientPacket('destroy', {
      spawnId: 0x1234,
      timecode: 0x4455,
    }),
    noArg: modelNoArgPacket({ arg: 0x10, code: 0x82, timecode: 0x1234 }),
    queryPickNoDrop: modelQueryPickNoDropPacket({
      lootWinSlotNo: 0x11223344,
      timecode: 0x5678,
    }),
    pickResponseType6: modelPickResponsePacket({
      payload22,
      slotNo: 5,
      slotType: 6,
      spawnId: 0x1234,
      timecode: 0xabcd,
    }),
    pickResponseType2: modelPickResponsePacket({
      payload22,
      slotNo: 5,
      slotType: 2,
      spawnId: 0x1234,
      timecode: 0xabcd,
    }),
  };

  const actionCases = {
    command300b: modelActionDispatch(0x300b),
    command300cGateFailed: modelActionDispatch(0x300c, {
      playerGate9c56Nonzero: false,
      playerSpawnPresent: true,
    }),
    command300cDispatch: modelActionDispatch(0x300c, {
      playerGate9c56Nonzero: true,
      playerSpawnPresent: true,
    }),
    command3015: modelActionDispatch(0x3015),
    command302b: modelActionDispatch(0x302b),
    command302d: modelActionDispatch(0x302d),
    command302e: modelActionDispatch(0x302e),
    commandUnknown: modelActionDispatch(0x3999),
  };

  return {
    actionCases,
    attributeCases,
    dbLogCases,
    destroyCases,
    destroyGateCases,
    dropFlowCases,
    dropGateCases,
    packetCases,
    pickAttributeCases,
    pickGroundGateCases,
    pickRouteCases,
    pointerCases,
    saveCases,
    takeCases,
    tradeCases,
    validatorCases,
  };
}

export function modelExpectations(models) {
  const rows = [];
  const add = (id, area, actual, expected) => {
    rows.push({ actual, area, expected, id });
  };

  const v = models.validatorCases;
  add('model.validator.type2-min', 'model.slot', v.type2Min, {
    mutated: false,
    original: 0,
    result: 1,
    slotNoAfter: 0,
  });
  add('model.validator.type2-max', 'model.slot', v.type2Max, {
    mutated: false,
    original: 255,
    result: 1,
    slotNoAfter: 255,
  });
  add('model.validator.type2-overflow', 'model.slot', v.type2Overflow, {
    mutated: false,
    original: 256,
    result: -1,
    slotNoAfter: 256,
  });
  add('model.validator.type2-negative', 'model.slot', v.type2Negative, {
    mutated: false,
    original: -1,
    result: -1,
    slotNoAfter: -1,
  });
  add('model.validator.type6-zero', 'model.slot', v.type6Zero, {
    mutated: false,
    original: 0,
    result: 1,
    slotNoAfter: 0,
  });
  add('model.validator.type6-five', 'model.slot', v.type6Five, {
    mutated: true,
    original: 5,
    result: 1,
    slotNoAfter: 4,
  });
  add('model.validator.type6-eight', 'model.slot', v.type6Eight, {
    mutated: true,
    original: 8,
    result: 1,
    slotNoAfter: 7,
  });
  add('model.validator.type6-nine', 'model.slot', v.type6Nine, {
    mutated: false,
    original: 9,
    result: -1,
    slotNoAfter: 9,
  });
  add('model.validator.type13-max', 'model.slot', v.type13Max, {
    mutated: false,
    original: 1,
    result: 1,
    slotNoAfter: 1,
  });
  add('model.validator.type14-max', 'model.slot', v.type14Max, {
    mutated: false,
    original: 7,
    result: 1,
    slotNoAfter: 7,
  });
  add('model.validator.unsupported-type0', 'model.slot', v.unsupportedType0, {
    mutated: false,
    original: 0,
    result: -1,
    slotNoAfter: 0,
  });
  add('model.validator.unsupported-type1', 'model.slot', v.unsupportedType1, {
    mutated: false,
    original: 0,
    result: -1,
    slotNoAfter: 0,
  });
  add('model.validator.unsupported-type10', 'model.slot', v.unsupportedType10, {
    mutated: false,
    original: 0,
    result: -1,
    slotNoAfter: 0,
  });
  add('model.validator.unsupported-type12', 'model.slot', v.unsupportedType12, {
    mutated: false,
    original: 0,
    result: -1,
    slotNoAfter: 0,
  });

  const p = models.pointerCases;
  add('model.pointer.player-armor0', 'model.slot', p.playerArmor0, {
    base: 0x72a,
    max: 11,
    pointerOffset: 0x72a,
    strideBytes: 2,
  });
  add('model.pointer.player-weapon31', 'model.slot', p.playerWeapon31, {
    base: 0x574,
    max: 31,
    pointerOffset: 0x5b2,
    strideBytes: 2,
  });
  add('model.pointer.player-consumable8', 'model.slot', p.playerConsumable8, {
    base: 0x5b4,
    max: 8,
    pointerOffset: 0x5c4,
    strideBytes: 2,
  });
  add('model.pointer.player-out-of-range', 'model.slot', p.playerOutOfRange, null);
  add('model.pointer.np4-equip31', 'model.slot', p.np4Equip31, {
    base: 0x57c,
    max: 31,
    pointerOffset: 0x5ba,
    strideBytes: 2,
  });
  add('model.pointer.np4-invalid-type', 'model.slot', p.np4InvalidType, null);
  add('model.pointer.np6-bag0', 'model.slot', p.np6Bag0, {
    base: 0xd0,
    max: 31,
    pointerOffset: 0xd0,
    strideBytes: 2,
  });
  add('model.pointer.np8-consumable7', 'model.slot', p.np8Consumable7, {
    base: 0xcc,
    max: 7,
    pointerOffset: 0xda,
    strideBytes: 2,
  });
  add('model.bag.type6', 'model.slot', p.bagPlayerType6, {
    base: 0x5c6,
    offset: 0x62a,
    strideBytes: 20,
  });
  add('model.bag.common', 'model.slot', p.commonBag, {
    base: 0x68a,
    offset: 0x6c6,
    strideBytes: 20,
  });
  add('model.bag.np4', 'model.slot', p.np4Bag, {
    base: 0x5cc,
    offset: 0x5f4,
    strideBytes: 20,
  });
  add('model.bag.np8', 'model.slot', p.np8Bag, {
    base: 0xdc,
    offset: 0xf0,
    strideBytes: 20,
  });
  add('model.bag.np6-unsupported', 'model.slot', p.np6BagUnsupported, null);

  const a = models.attributeCases;
  add('model.attribute.unsupported-slot3', 'model.attribute', a.unsupportedSlot3, -1);
  add('model.attribute.unsupported-slot4', 'model.attribute', a.unsupportedSlot4, -1);
  add('model.attribute.empty-slot', 'model.attribute', a.emptySlot, -1);
  add('model.attribute.missing-pointer', 'model.attribute', a.missingPointerRule, -1);
  add('model.attribute.outer-match', 'model.attribute', a.outerMatch, 1);
  add('model.attribute.outer-no-match', 'model.attribute', a.outerNoMatchNonBag, 0);
  add('model.attribute.bag-inner-match', 'model.attribute', a.bagInnerMatch, 1);
  add('model.attribute.bag-inner-no-match', 'model.attribute', a.bagInnerNoMatch, 0);
  add('model.attribute.bag-one-layer', 'model.attribute', a.bagOneLayerOnly, 0);

  const dg = models.dropGateCases;
  add('model.gate.drop-normal', 'model.gate', dg.normal, {
    allowed: true,
    reason: null,
  });
  add('model.gate.drop-state2-sub2', 'model.gate', dg.state2Substate2, {
    allowed: true,
    reason: null,
  });
  add('model.gate.drop-state2-sub13', 'model.gate', dg.state2Substate13, {
    allowed: false,
    reason: 'state2-substate-13',
  });
  add('model.gate.drop-state4', 'model.gate', dg.state4, {
    allowed: false,
    reason: 'state-4',
  });
  add('model.gate.drop-state5', 'model.gate', dg.state5, {
    allowed: false,
    reason: 'state-5',
  });
  add('model.gate.drop-state6', 'model.gate', dg.state6, {
    allowed: false,
    reason: 'state-6',
  });
  add('model.gate.drop-flag200', 'model.gate', dg.flag200, {
    allowed: false,
    reason: 'flag-0x200',
  });
  add('model.gate.drop-missing', 'model.gate', dg.missing, {
    allowed: false,
    reason: 'missing-spawn',
  });

  const sg = models.destroyGateCases;
  add('model.gate.destroy-state2-sub13', 'model.gate', sg.state2Substate13, {
    allowed: true,
    reason: null,
  });
  add('model.gate.destroy-state2-sub9', 'model.gate', sg.state2Substate9, {
    allowed: false,
    reason: 'state2-substate-9',
  });
  add('model.gate.destroy-state4', 'model.gate', sg.state4, {
    allowed: false,
    reason: 'state-4',
  });
  add('model.gate.destroy-flag200', 'model.gate', sg.flag200, {
    allowed: false,
    reason: 'flag-0x200',
  });
  add('model.gate.destroy-missing', 'model.gate', sg.missing, {
    allowed: false,
    reason: 'missing-spawn',
  });

  const df = models.dropFlowCases;
  add('model.drop.success', 'model.drop', df.success, {
    addedItemStateMayRemain: true,
    compensationObserved: false,
    dbLog: {
      action: 0x04,
      cause: 0x0b,
      object: 'held-instance-id',
      objectType: 2,
    },
    downlink: { opcode: '0x0049', spawnId: 'packet-spawn-id' },
    events: [
      'check_slot_item_attribute',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'make_item_from_playerslot',
      'add_item',
      'make_spawn_item',
      'add_spawn',
      'send_zone_spawn_all',
      'DoDropHeld',
      'db_log',
      'count_itemins',
      'nwlog',
    ],
    outcome: 'success',
    result: 1,
    weightDecrementAmount: 3,
    weightDecrementApplied: true,
  });
  add(
    'model.drop.attribute-minus-one-continues',
    'model.drop',
    df.unsupportedAttributeContinues.outcome,
    'success',
  );
  add('model.drop.no-drop-rejected', 'model.drop', df.noDropRejected, {
    addedItemStateMayRemain: false,
    downlink: null,
    events: [
      'check_slot_item_attribute',
      'send_MsgNoArg:code-0x82-arg-0x10',
    ],
    outcome: 'no-drop-reject',
    result: 0,
    weightDecrementApplied: false,
  });
  add('model.drop.invalid-spawn-type', 'model.drop', df.invalidSpawnType, {
    addedItemStateMayRemain: false,
    downlink: null,
    events: ['nwlog:invalid-spawn-type'],
    outcome: 'invalid-spawn-type',
    result: 0,
    weightDecrementApplied: false,
  });
  add('model.drop.empty-held', 'model.drop', df.emptyHeldSlot, {
    addedItemStateMayRemain: false,
    downlink: null,
    events: [],
    outcome: 'empty-held-slot',
    result: 0,
    weightDecrementApplied: false,
  });
  add('model.drop.no-session', 'model.drop', df.noSession, {
    addedItemStateMayRemain: false,
    downlink: null,
    events: ['nwlog:no-session'],
    outcome: 'no-session',
    result: 0,
    weightDecrementApplied: false,
  });
  add('model.drop.allocation-null', 'model.drop', df.allocationNull, {
    addedItemStateMayRemain: false,
    compensationObserved: false,
    downlink: null,
    events: [
      'check_slot_item_attribute',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'make_item_from_playerslot',
    ],
    outcome: 'allocation-null-after-weight-decrement',
    result: 0,
    weightDecrementApplied: true,
  });
  add('model.drop.spawn-null', 'model.drop', df.spawnNull, {
    addedItemStateMayRemain: true,
    compensationObserved: false,
    downlink: null,
    events: [
      'check_slot_item_attribute',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'make_item_from_playerslot',
      'add_item',
      'make_spawn_item',
      'free-item-object',
    ],
    outcome: 'spawn-null-after-add-item',
    result: 0,
    weightDecrementApplied: true,
  });

  const ds = models.destroyCases;
  add('model.destroy.success', 'model.destroy', ds.success, {
    attributeCheck: null,
    dbLog: {
      action: 0x04,
      cause: 0x0f,
      object: 'held-instance-id',
      objectType: 2,
      queryOk: true,
      returnValue: 0,
    },
    downlink: { opcode: '0x004a', packetSpawnId: 0x3456 },
    events: [
      'db_log',
      'del_item_by_slottypeno',
      'DoDestroyHeld',
      'request_save_player_item',
      'nwlog:deleted-count',
    ],
    nwlog: { deletedCount: 1, heldInstanceIdIncluded: false },
    outcome: 'success',
    saveRequested: true,
  });
  add(
    'model.destroy.query-failure-continues',
    'model.destroy',
    ds.queryFailureIgnored,
    {
      attributeCheck: null,
      dbLog: {
        action: 0x04,
        cause: 0x0f,
        object: 'held-instance-id',
        objectType: 2,
        queryOk: false,
        returnValue: 1,
      },
      downlink: { opcode: '0x004a', packetSpawnId: 0x3456 },
      events: [
        'db_log',
        'del_item_by_slottypeno',
        'DoDestroyHeld',
        'request_save_player_item',
        'nwlog:deleted-count',
      ],
      nwlog: { deletedCount: 1, heldInstanceIdIncluded: false },
      outcome: 'success',
      saveRequested: true,
    },
  );
  add('model.destroy.delete-zero', 'model.destroy', ds.deleteZeroLeavesAudit, {
    attributeCheck: null,
    dbLog: {
      action: 0x04,
      cause: 0x0f,
      object: 'held-instance-id',
      objectType: 2,
      queryOk: true,
      returnValue: 0,
    },
    downlink: null,
    events: ['db_log', 'del_item_by_slottypeno'],
    outcome: 'delete-returned-zero-after-audit',
    saveRequested: false,
  });
  add(
    'model.destroy.sub13-allowed-count2',
    'model.destroy',
    ds.state2Substate13Allowed,
    {
      attributeCheck: null,
      dbLog: {
        action: 0x04,
        cause: 0x0f,
        object: 'held-instance-id',
        objectType: 2,
        queryOk: true,
        returnValue: 0,
      },
      downlink: { opcode: '0x004a', packetSpawnId: 0x3456 },
      events: [
        'db_log',
        'del_item_by_slottypeno',
        'DoDestroyHeld',
        'request_save_player_item',
        'nwlog:deleted-count',
      ],
      nwlog: { deletedCount: 2, heldInstanceIdIncluded: false },
      outcome: 'success',
      saveRequested: true,
    },
  );
  add(
    'model.destroy.no-drop-bit-ignored',
    'model.destroy',
    ds.noDropBitNotChecked.outcome,
    'success',
  );
  add('model.destroy.missing-spawn', 'model.destroy', ds.missingSessionSpawn, {
    attributeCheck: null,
    dbLog: null,
    downlink: null,
    events: ['nwlog:spawn-missing'],
    outcome: 'missing-spawn',
    saveRequested: false,
  });
  add('model.destroy.flag-gate', 'model.destroy', ds.flagGate.outcome, 'flag-0x200');
  add(
    'model.destroy.state2-sub1',
    'model.destroy',
    ds.state2Substate1.outcome,
    'state2-substate-1',
  );
  add(
    'model.destroy.held-item-missing',
    'model.destroy',
    ds.heldItemMissing.outcome,
    'held-item-missing',
  );

  const sv = models.saveCases;
  add('model.save.first-request', 'model.save', sv.firstRequest, {
    ackSent: false,
    immediateDatabaseWrite: false,
    nextDirtyFlags: 0x20,
    nextPulse: 1234,
    scheduleRecorded: true,
  });
  add('model.save.already-pending', 'model.save', sv.alreadyPending, {
    ackSent: false,
    immediateDatabaseWrite: false,
    nextDirtyFlags: 0x27,
    nextPulse: 99,
    scheduleRecorded: false,
  });

  const expectedSql =
    'insert into ICharLog set ServerID=1,time=now(),ZoneID=599,'
    + 'xPos=12.5,yPos=-3.25,zPos=8,CharID=7001,'
    + 'ObjectType=2,Object=9002,Action=4,Cause=11';
  add('model.db-log.ok', 'model.audit', models.dbLogCases.ok, {
    errorLogSequence: [],
    ignoredByCallers: true,
    queryOk: true,
    returnValue: 0,
    sql: expectedSql,
  });
  add('model.db-log.failure', 'model.audit', models.dbLogCases.failed, {
    errorLogSequence: ['mysql_error', 'nwlog'],
    ignoredByCallers: true,
    queryOk: false,
    returnValue: 1,
    sql: expectedSql,
  });

  const t = models.takeCases;
  add('model.take.auto-type2', 'model.take', t.autoType2, {
    helper: 'take_helditem_auto',
    log: null,
    outcome: 'dispatch',
    response: { packetSpawnId: 0x4567, slotIndex: 0, slotType: 2 },
    tailSave: true,
    validation: { mutated: false, original: 0, result: 1, slotNoAfter: 0 },
  });
  add('model.take.container-type6-normalizes', 'model.take', t.containerType6, {
    helper: 'take_helditem_cslot',
    log: null,
    outcome: 'dispatch',
    response: { packetSpawnId: 0x4567, slotIndex: 4, slotType: 6 },
    tailSave: true,
    validation: { mutated: true, original: 5, result: 1, slotNoAfter: 4 },
  });
  add('model.take.bank-slot-type3', 'model.take', t.bankSlotType3, {
    helper: 'take_helditem_bslot',
    log: null,
    outcome: 'dispatch',
    response: { packetSpawnId: 0x4567, slotIndex: 11, slotType: 3 },
    tailSave: true,
    validation: { mutated: false, original: 11, result: 1, slotNoAfter: 11 },
  });
  add('model.take.bank-item-type4', 'model.take', t.bankItemType4, {
    helper: 'take_helditem_bitem',
    log: null,
    outcome: 'dispatch',
    response: { packetSpawnId: 0x4567, slotIndex: 119, slotType: 4 },
    tailSave: true,
    validation: { mutated: false, original: 119, result: 1, slotNoAfter: 119 },
  });
  add('model.take.equip-type5', 'model.take', t.equipType5, {
    helper: 'take_helditem_equip',
    log: null,
    outcome: 'dispatch',
    response: { packetSpawnId: 0x4567, slotIndex: 0, slotType: 5 },
    tailSave: true,
    validation: { mutated: false, original: 0, result: 1, slotNoAfter: 0 },
  });
  add('model.take.container-item-type7', 'model.take', t.containerItemType7, {
    helper: 'take_helditem_citem',
    log: null,
    outcome: 'dispatch',
    response: { packetSpawnId: 0x4567, slotIndex: 79, slotType: 7 },
    tailSave: true,
    validation: { mutated: false, original: 79, result: 1, slotNoAfter: 79 },
  });
  for (const [key, slotType, slotIndex] of [
    ['tradeType8', 8, 7],
    ['tradeType9', 9, 7],
    ['tradeType13', 13, 1],
    ['tradeType14', 14, 7],
  ]) {
    add(`model.take.${key}`, 'model.take', t[key], {
      helper: 'take_helditem_tslot',
      log: null,
      outcome: 'dispatch',
      response: { packetSpawnId: 0x4567, slotIndex, slotType },
      tailSave: false,
      validation: {
        mutated: false,
        original: slotIndex,
        result: 1,
        slotNoAfter: slotIndex,
      },
    });
  }
  add('model.take.invalid-type', 'model.take', t.invalidType, {
    helper: null,
    log: 'invalid-slot',
    outcome: 'log-invalid-slot',
    response: null,
    tailSave: false,
    validation: { mutated: false, original: 0, result: -1, slotNoAfter: 0 },
  });
  add('model.take.invalid-slot', 'model.take', t.invalidSlot, {
    helper: null,
    log: 'invalid-slot',
    outcome: 'log-invalid-slot',
    response: null,
    tailSave: false,
    validation: {
      mutated: false,
      original: 32,
      result: -1,
      slotNoAfter: 32,
    },
  });
  add('model.take.invalid-spawn', 'model.take', t.invalidSpawn.outcome, 'log-invalid-spawn');
  add(
    'model.take.invalid-spawn-type',
    'model.take',
    t.invalidSpawnType.outcome,
    'log-invalid-spawn',
  );
  add('model.take.blocked-flags', 'model.take', t.blockedFlags.outcome, 'return-silent-flags');
  add(
    'model.take.negative-held-index',
    'model.take',
    t.negativeHeldIndex.outcome,
    'return-silent-held-index',
  );
  add(
    'model.take.missing-held-instance',
    'model.take',
    t.missingHeldInstance.outcome,
    'log-held-instance-null',
  );
  add(
    'model.take.zero-held-instance-id',
    'model.take',
    t.zeroHeldInstanceId.outcome,
    'log-held-instance-null',
  );
  add('model.take.missing-itembase', 'model.take', t.missingItembase.outcome, 'log-itembase-null');
  add(
    'model.take.casting-type5-blocked',
    'model.take',
    t.castingType5Blocked.outcome,
    'return-silent-casting-type5',
  );
  add(
    'model.take.casting-type5-battle-target',
    'model.take',
    t.castingType5BattleTarget.outcome,
    'return-silent-casting-type5',
  );
  add(
    'model.take.casting-type5-allowed',
    'model.take',
    t.castingType5Allowed.outcome,
    'dispatch',
  );
  add(
    'model.take.casting-type6-battle-target',
    'model.take',
    t.castingType6BattleTarget.outcome,
    'return-silent-casting-type6',
  );
  add(
    'model.take.casting-type6-type26-blocked',
    'model.take',
    t.castingType6Type26Blocked.outcome,
    'return-silent-casting-type6',
  );
  add('model.take.casting-type6-allowed', 'model.take', t.castingType6Allowed.outcome, 'dispatch');
  add(
    'model.take.casting-type7-battle-target',
    'model.take',
    t.castingType7BattleTarget.outcome,
    'return-silent-casting-type7',
  );
  add('model.take.casting-type7-allowed', 'model.take', t.castingType7Allowed.outcome, 'dispatch');
  add(
    'model.take.casting-type2-allowed',
    'model.take',
    t.castingDoesNotBlockType2.outcome,
    'dispatch',
  );

  const pr = models.pickRouteCases;
  add('model.pick.route-ground', 'model.pick', pr.type0, {
    handler: 'PickItem_ground',
    queryOnly: false,
  });
  add('model.pick.route-loot-query', 'model.pick', pr.type1, {
    handler: 'PickItem_loot',
    queryOnly: true,
  });
  add('model.pick.route-invalid-type2', 'model.pick', pr.type2, {
    handler: null,
    queryOnly: false,
  });
  add('model.pick.route-bank3', 'model.pick', pr.type3, {
    handler: 'PickItem_bank',
    queryOnly: false,
  });
  add('model.pick.route-bank4', 'model.pick', pr.type4, {
    handler: 'PickItem_bank',
    queryOnly: false,
  });
  add('model.pick.route-internal5', 'model.pick', pr.type5, {
    handler: 'PickItem_internal',
    queryOnly: false,
  });
  add('model.pick.route-internal13', 'model.pick', pr.type13, {
    handler: 'PickItem_internal',
    queryOnly: false,
  });
  add('model.pick.route-internal14', 'model.pick', pr.type14, {
    handler: 'PickItem_internal',
    queryOnly: false,
  });
  add('model.pick.route-loot12', 'model.pick', pr.type12, {
    handler: 'PickItem_loot',
    queryOnly: false,
  });
  add('model.pick.route-invalid10', 'model.pick', pr.type10, {
    handler: null,
    queryOnly: false,
  });
  add('model.pick.route-invalid16', 'model.pick', pr.type15, {
    handler: null,
    queryOnly: false,
  });

  const pg = models.pickGroundGateCases;
  add('model.pick.ground-gate-boundary100', 'model.pick', pg.passBoundary, {
    allowed: true,
    error: null,
    reason: null,
  });
  add('model.pick.ground-gate-mask0a', 'model.pick', pg.wrongSpawnType, {
    allowed: false,
    error: null,
    reason: 'invalid-spawn-type',
  });
  add('model.pick.ground-gate-too-far', 'model.pick', pg.tooFar, {
    allowed: false,
    error: { arg: 0x10, code: 0x81 },
    reason: 'distance-greater-than-100',
  });
  add('model.pick.ground-gate-unordered', 'model.pick', pg.unorderedDistance, {
    allowed: true,
    error: null,
    reason: null,
  });
  add('model.pick.ground-gate-state2-sub13', 'model.pick', pg.state2Substate13, {
    allowed: false,
    error: null,
    reason: 'state2-substate-13',
  });
  add('model.pick.ground-gate-state2-sub2', 'model.pick', pg.state2Substate2, {
    allowed: true,
    error: null,
    reason: null,
  });
  add('model.pick.ground-gate-missing-spawn', 'model.pick', pg.missingSpawn, {
    allowed: false,
    error: null,
    reason: 'spawn-missing',
  });

  const pa = models.pickAttributeCases;
  add('model.pick.attr-ground-pass', 'model.pick', pa.groundPass, {
    error: null,
    passes: true,
    mask: 0x20,
  });
  add('model.pick.attr-ground-lore', 'model.pick', pa.groundLore, {
    error: { arg: 0x10, code: 0x5a },
    passes: false,
    mask: null,
  });
  add(
    'model.pick.attr-ground-lore-before-nopick',
    'model.pick',
    pa.groundLoreWithNoPick,
    {
      error: { arg: 0x10, code: 0x5a },
      passes: false,
      mask: null,
    },
  );
  add('model.pick.attr-ground-nopick', 'model.pick', pa.groundNoPick, {
    error: { arg: 0x10, code: 0x74 },
    passes: false,
    mask: 0x20,
  });
  add('model.pick.attr-ground-stackable', 'model.pick', pa.groundStackableAllowed, {
    error: null,
    passes: true,
    mask: 0x20,
  });
  add('model.pick.attr-internal-pass', 'model.pick', pa.internalPass, {
    error: null,
    passes: true,
    stackableSplit: false,
    mask: 0x20,
  });
  add('model.pick.attr-internal-nopick', 'model.pick', pa.internalNoPick, {
    error: { arg: 0x10, code: 0x74 },
    passes: false,
    mask: 0x20,
  });
  add('model.pick.attr-internal-stackable', 'model.pick', pa.internalStackable, {
    error: null,
    passes: true,
    stackableSplit: true,
    mask: 0x20,
  });
  add('model.pick.attr-internal-lore', 'model.pick', pa.internalLoreAllowed, {
    error: null,
    passes: true,
    stackableSplit: false,
    mask: 0x20,
  });
  add('model.pick.attr-loot-query-no-drop', 'model.pick', pa.lootQueryNoDrop, {
    error: null,
    passes: false,
    query: 'DoQueryPickNoDrop',
    queryOpcode: '0x00f6',
    queryMask: 2,
  });
  add('model.pick.attr-loot-query-miss', 'model.pick', pa.lootQueryNoDropMaskMiss, {
    error: null,
    passes: true,
    query: null,
    queryOpcode: null,
    queryMask: 2,
  });
  add('model.pick.attr-loot-type12-no-query', 'model.pick', pa.lootNormalNoDropAllowed, {
    error: null,
    passes: true,
    query: null,
    queryOpcode: null,
    queryMask: null,
  });

  const tr = models.tradeCases;
  add('model.trade.fixed-held', 'model.trade', tr.heldFixed, {
    mutations: [],
    outcome: 'fixed-marker',
    response: { marker: 52, result: 0, slotIndex: 0 },
  });
  add('model.trade.fixed-partner', 'model.trade', tr.partnerFixed, {
    mutations: [],
    outcome: 'fixed-marker',
    response: { marker: 52, result: 0, slotIndex: 0 },
  });
  add('model.trade.reset-held', 'model.trade', tr.heldReset, {
    mutations: [
      { from: 2, offset: 149, target: 'held', to: 1 },
      { from: 0, offset: 149, target: 'counterparty', to: 1 },
    ],
    outcome: 'reset-to-one-and-popup',
    response: null,
  });
  add('model.trade.reset-partner', 'model.trade', tr.partnerReset, {
    mutations: [
      { from: 0, offset: 149, target: 'held', to: 1 },
      { from: 2, offset: 149, target: 'counterparty', to: 1 },
    ],
    outcome: 'reset-to-one-and-popup',
    response: null,
  });
  add('model.trade.continue-one-one', 'model.trade', tr.bothOne, {
    mutations: [],
    outcome: 'continue',
    response: null,
  });
  add('model.trade.continue-zero-zero', 'model.trade', tr.bothZero, {
    mutations: [],
    outcome: 'continue',
    response: null,
  });

  const pk = models.packetCases;
  add('model.packet.client-pick', 'model.packet', pk.pick, {
    bytes: 14,
    hex: '8cb30a0013803412cdab05ff2211',
  });
  add('model.packet.client-pick-null-timer-residue', 'model.packet', pk.pickNullTimerResidue, {
    bytes: 14,
    hex: '8cb30a001380aaaa010002aa0300',
  });
  add('model.packet.client-take', 'model.packet', pk.take, {
    bytes: 12,
    hex: '8cb308003080222234120605',
  });
  add('model.packet.client-drop', 'model.packet', pk.drop, {
    bytes: 10,
    hex: '8cb30600298044333412',
  });
  add('model.packet.client-destroy', 'model.packet', pk.destroy, {
    bytes: 10,
    hex: '8cb306002f8055443412',
  });
  add('model.packet.no-arg', 'model.packet', pk.noArg, {
    bytes: 16,
    hex: '8cb30c00c70034128200100000000000',
  });
  add('model.packet.query-pick-no-drop', 'model.packet', pk.queryPickNoDrop, {
    bytes: 12,
    hex: '8cb30800f600785644332211',
  });
  add('model.packet.pick-response-type6', 'model.packet', pk.pickResponseType6, {
    bytes: 36,
    fields: { reservedByte: 0, responseSlotNo: 6 },
    hex:
      '8cb320004200cdab341206000600'
      + '00112233445566778899aabbccddeeff102030405060',
  });
  add('model.packet.pick-response-type2', 'model.packet', pk.pickResponseType2, {
    bytes: 36,
    fields: { reservedByte: 0, responseSlotNo: 5 },
    hex:
      '8cb320004200cdab341202000500'
      + '00112233445566778899aabbccddeeff102030405060',
  });

  const ac = models.actionCases;
  add('model.action.0x300b-conflict', 'model.action', ac.command300b, {
    builder: null,
    command: '0x300b',
    outcome: 'non-builder-route',
  });
  add('model.action.0x300c-gate-failed', 'model.action', ac.command300cGateFailed, {
    builder: null,
    command: '0x300c',
    outcome: 'gate-failed',
  });
  add('model.action.0x300c-dispatch', 'model.action', ac.command300cDispatch, {
    builder: 'destroy',
    command: '0x300c',
    outcome: 'dispatch',
  });
  add('model.action.0x3015-confirm', 'model.action', ac.command3015, {
    builder: null,
    command: '0x3015',
    confirmCommand: '0x300c',
    outcome: 'production-material-confirm',
    promptStringIds: [0x331, 0x330],
  });
  add('model.action.0x302b-pick', 'model.action', ac.command302b, {
    builder: 'pick',
    command: '0x302b',
    extraArg: 12,
    outcome: 'dispatch',
  });
  add('model.action.0x302d-drop', 'model.action', ac.command302d, {
    builder: 'drop',
    command: '0x302d',
    outcome: 'dispatch',
  });
  add('model.action.0x302e-none', 'model.action', ac.command302e, {
    builder: null,
    command: '0x302e',
    outcome: 'non-builder-route',
  });
  add('model.action.unknown', 'model.action', ac.commandUnknown, {
    builder: null,
    command: '0x3999',
  });

  return rows;
}

const SERVER_SECTION_NAMES = Object.freeze([
  '',
  '.interp',
  '.note.ABI-tag',
  '.hash',
  '.dynsym',
  '.dynstr',
  '.gnu.version',
  '.gnu.version_r',
  '.rel.dyn',
  '.rel.plt',
  '.init',
  '.plt',
  '.text',
  '.fini',
  '.rodata',
  '.data',
  '.eh_frame',
  '.dynamic',
  '.ctors',
  '.dtors',
  '.got',
  '.bss',
  '.stab',
  '.stabstr',
  '.comment',
  '.note',
  '.shstrtab',
  '.symtab',
  '.strtab',
]);

function verifyServerHeader(collector, serverBuffer, serverElf) {
  const header = {
    entry: hex32(serverElf.entry),
    machine: serverElf.machine,
    programHeaderCount: serverElf.programHeaderCount,
    sectionHeaderCount: serverElf.sectionHeaderCount,
    sectionHeaderStringIndex: serverElf.sectionHeaderStringIndex,
    symbolCount: serverElf.symbols.length,
    type: serverElf.type,
  };
  collector.equal('elf.header', 'elf.header.identity', header, {
    entry: '0x0804a250',
    machine: 3,
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    sectionHeaderStringIndex: 26,
    symbolCount: 3862,
    type: 2,
  });
  collector.equal(
    'elf.header',
    'elf.header.sections',
    serverElf.sections.map((section) => section.name),
    SERVER_SECTION_NAMES,
  );
  const textSection = serverElf.sectionByName.get('.text');
  const symtab = serverElf.sectionByName.get('.symtab');
  const strtab = serverElf.sectionByName.get('.strtab');
  collector.equal(
    'elf.header',
    'elf.header.loadGeometry',
    {
      symtab: {
        entrySize: symtab?.entrySize ?? null,
        offset: symtab?.offset ?? null,
        size: symtab?.size ?? null,
      },
      text: {
        address: textSection ? hex32(textSection.address) : null,
        offset: textSection?.offset ?? null,
        size: textSection?.size ?? null,
      },
      strtab: {
        offset: strtab?.offset ?? null,
        size: strtab?.size ?? null,
      },
    },
    {
      symtab: { entrySize: 16, offset: 3_247_312, size: 61_792 },
      text: { address: '0x0804a250', offset: 8_784, size: 1_004_384 },
      strtab: { offset: 3_309_104, size: 71_719 },
    },
  );
  const spans = serverElf.symbols.filter(
    (symbol) =>
      symbol.type === 2
      && symbol.size > 0
      && symbol.value >= textSection.address
      && symbol.value + symbol.size
        <= textSection.address + textSection.size,
  );
  collector.truthy(
    'elf.header',
    'elf.header.textSymbols',
    'all positive-size .text symbols fit exactly inside .text',
    spans.length > 2_000 && spans.every(
      (symbol) =>
        symbol.value >= textSection.address
        && symbol.value + symbol.size
          <= textSection.address + textSection.size,
    ),
    {
      textFunctionSymbolCount: spans.length,
      textSize: textSection.size,
    },
  );
  return {
    ...header,
    sections: serverElf.sections.map((section) => ({
      address: section.address === 0 ? null : hex32(section.address),
      entrySize: section.entrySize,
      name: section.name,
      offset: section.offset,
      size: section.size,
    })),
    textFunctionSymbolCount: spans.length,
  };
}

function verifyStaticContractPins(collector) {
  const correctionIds = CORRECTIONS.map((entry) => entry.id);
  const residualIds = RESIDUALS.map((entry) => entry.id);
  collector.equal(
    'contract',
    'contract.corrections',
    correctionIds,
    ['E174-C01', 'E174-C02', 'E174-C03', 'E174-C04', 'E174-C05'],
  );
  collector.equal(
    'contract',
    'contract.residuals',
    residualIds,
    Array.from({ length: 13 }, (_, index) =>
      `E174-R${String(index + 1).padStart(2, '0')}`),
  );
  collector.equal(
    'contract',
    'contract.routes',
    [...ROUTES],
    ['RR-16-U02', 'RR-16-U05', 'RR-16-U06'],
  );
  collector.equal(
    'contract',
    'contract.status',
    { status: STATUS, staticOnly: true, runtimeClaim: false },
    { status: 'B-partial', staticOnly: true, runtimeClaim: false },
  );
}

export function verifyE174Evidence() {
  const collector = createAssertionCollector();
  const loaded = loadFrozenInputs(collector);
  collector.equal(
    'dependency',
    'dependency.input-set',
    {
      ids: INPUT_SPECS.map((spec) => spec.id),
      logicalPathCount: new Set(INPUT_SPECS.map((spec) => spec.logicalPath))
        .size,
    },
    {
      ids: [
        'client_bin',
        'zoned',
        'item_frm',
        'item_myd',
        'strdef',
        'legacy_mysql_helper',
        'e161_script',
        'e106_evidence',
        'e106_report',
        'e109_evidence',
        'e109_report',
        'e118_evidence',
        'e118_report',
        'e102_contract',
        'e102_evidence',
        'e102_report',
        'w052b_report',
      ],
      logicalPathCount: 17,
    },
  );
  collector.equal(
    'dependency',
    'dependency.input-census',
    {
      bytes: INPUT_SPECS.reduce((total, spec) => total + spec.bytes, 0),
      count: INPUT_SPECS.length,
      lines: INPUT_SPECS.reduce((total, spec) => total + spec.lines, 0),
    },
    {
      bytes: 19_812_138,
      count: 17,
      lines: 89_910,
    },
  );

  const clientBuffer = loaded.buffers.get('client_bin');
  const serverBuffer = loaded.buffers.get('zoned');
  const frmBuffer = loaded.buffers.get('item_frm');
  const mydBuffer = loaded.buffers.get('item_myd');
  const strdefBuffer = loaded.buffers.get('strdef');

  const client = verifyClientEvidence(collector, clientBuffer);
  const callSites = verifyClientCallSites(
    collector,
    clientBuffer,
    client.pe,
    client.textSection,
  );
  const clientAnchors = verifyClientAnchors(
    collector,
    clientBuffer,
    client.pe,
  );
  const keymap = verifyKeymap(collector, clientBuffer, client.pe);
  const actionDispatch = verifyActionDispatch(
    collector,
    clientBuffer,
    client.pe,
  );

  const serverElf = new Elf32Image(serverBuffer, 'zoned');
  const serverHeader = verifyServerHeader(
    collector,
    serverBuffer,
    serverElf,
  );
  const serverFunctions = verifyServerFunctions(
    collector,
    serverBuffer,
    serverElf,
  );
  const calls = verifyCallExpectations(collector, serverElf);
  const serverAnchors = verifyServerAnchors(collector, serverBuffer);
  const strings = verifyStrings(collector, strdefBuffer, serverBuffer);
  const item = verifyItemTable(collector, frmBuffer, mydBuffer);
  verifyStaticContractPins(collector);

  const models = runE174Models();
  const modelRows = modelExpectations(models);
  for (const row of modelRows) {
    collector.equal(
      row.area,
      row.id,
      row.actual,
      row.expected,
      `${row.id} equals the frozen deterministic expectation`,
    );
  }

  const assertions = collector.assertions;
  const verification = {
    ...summarizeAssertions(assertions),
    assertions,
  };

  return {
    status: 'static-binary-table-and-model-verified',
    staticOnly: true,
    runtimeClaim: false,
    inputs: loaded.inputs,
    staticEvidence: {
      client: {
        actionDispatch,
        anchors: clientAnchors,
        builders: client.builders,
        callSites,
        keymap,
        pe: {
          imageBase: '0x00400000',
          optionalHeaderSize: client.pe.optionalHeaderSize,
          optionalMagic: client.pe.optionalMagic,
          peOffset: `0x${client.pe.peOffset.toString(16)}`,
          sectionCount: client.pe.sectionCount,
          textSection: {
            fileOffset: client.textSection.rawOffset,
            rawSize: client.textSection.rawSize,
            sha256: CLIENT_PE_PIN.textSha256,
            virtualAddress: hex32(CLIENT_PE_PIN.textVirtualAddress),
            virtualSize: client.textSection.virtualSize,
          },
        },
      },
      server: {
        anchors: serverAnchors,
        calls,
        functions: serverFunctions,
        header: serverHeader,
        strings: strings.serverStrings,
      },
      strings: strings.clientStrings,
      tables: { item },
      corrections: CORRECTIONS.map((entry) => ({ ...entry })),
      residuals: {
        count: RESIDUALS.length,
        ids: RESIDUALS.map((entry) => entry.id),
        open: RESIDUALS.length,
        status: 'all-open',
      },
    },
    modelEvidence: {
      constants: MODEL_CONSTANTS,
      expectationCount: modelRows.length,
      models,
    },
    verification,
    readonlyBoundary: { ...READONLY_BOUNDARY },
  };
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildSchemaDocument(evidence) {
  const counts = evidence.verification;
  return {
    schema: SCHEMA_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    boundary: {
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
      runtimeClaim: false,
      staticOnly: true,
    },
    documentSchemas: {
      schema: SCHEMA_DOCUMENT_SCHEMA,
      contract: CONTRACT_DOCUMENT_SCHEMA,
      evidence: EVIDENCE_DOCUMENT_SCHEMA,
      residuals: RESIDUALS_DOCUMENT_SCHEMA,
      manifest: MANIFEST_DOCUMENT_SCHEMA,
    },
    routeContract: {
      routes: [...ROUTES],
      status: STATUS,
      staticOnly: true,
      runtimeClaim: false,
    },
    inventoryContract: {
      frozenInputs: INPUT_SPECS.length,
      clientBuilders: CLIENT_BUILDER_SPECS.length,
      clientCallSites: CLIENT_CALL_SITE_SPECS.length,
      clientAnchors: CLIENT_BYTE_ANCHOR_SPECS.length,
      keymapSourceRows: KEYMAP_SPEC.sourceRows,
      keymapRuntimeRows: KEYMAP_SPEC.runtimeRows,
      actionEntries: ACTION_ENTRY_SPECS.length,
      serverFunctionSpans: SERVER_FUNCTION_SPECS.length,
      serverByteAnchors: SERVER_BYTE_ANCHOR_SPECS.length,
      serverCallPlans: CALL_EXPECTATION_SPECS.length,
      clientStrings: STRING_SPECS.length,
      serverStrings: SERVER_STRING_SPECS.length,
      corrections: CORRECTIONS.length,
      residuals: RESIDUALS.length,
      itemRows: ITEM_TABLE_SPEC.rowCount,
      itemColumns: ITEM_TABLE_SPEC.columnCount,
      itemNoDropRows: ITEM_TABLE_SPEC.noDropRows,
      modelFixtures: evidence.modelEvidence.expectationCount,
    },
    assertionContract: {
      areas: counts.areas,
      staticAssertions: counts.staticAssertions,
      modelAssertions: counts.modelAssertions,
      assertionsCount: counts.assertionsCount,
      passedAssertions: counts.passedAssertions,
      failedAssertions: counts.failedAssertions,
      uniqueAssertionIds: counts.uniqueAssertionIds,
    },
    dataContract: {
      itemGeometry: {
        recordLength: ITEM_TABLE_SPEC.recordLength,
        columns: ITEM_TABLE_SPEC.columnCount,
        physicalRows: ITEM_TABLE_SPEC.rowCount,
        stateCounts: { 255: ITEM_TABLE_SPEC.rowCount },
      },
      keyOffsets: {
        itemId: ITEM_TABLE_SPEC.itemIdOffset,
        category: ITEM_TABLE_SPEC.categoryOffset,
        attribute: ITEM_TABLE_SPEC.attributeOffset,
      },
      noDropRows: ITEM_TABLE_SPEC.noDropRows,
      noDropByCategory: ITEM_TABLE_SPEC.noDropByCategory,
      featureRows: ITEM_TABLE_SPEC.featureRows,
    },
    residualContract: {
      ids: RESIDUALS.map((entry) => entry.id),
      expectedCount: RESIDUALS.length,
      allStatus: 'open',
      closingResidualsAllowed: false,
    },
    artifactContract: {
      artifactDirectory: ARTIFACT_DIRECTORY_RELATIVE,
      exactFiles: [...ARTIFACT_NAMES],
      contentFiles: [...CONTENT_ARTIFACT_NAMES],
      manifestFile: 'manifest.json',
      manifestSelfExcluded: true,
      manifestPinsContentFilesOnly: true,
      canonicalJson: {
        keyOrder: 'recursive-ascending',
        indent: 2,
        trailingLf: true,
      },
      directoryPolicy: {
        exactSet: true,
        rejectsMissingEntries: true,
        rejectsExtraEntries: true,
        rejectsDirectoriesAndNonRegularEntries: true,
        rejectsSymlinksAndJunctions: true,
      },
    },
  };
}

function buildContractDocument(evidence) {
  const client = evidence.staticEvidence.client;
  const server = evidence.staticEvidence.server;
  const item = evidence.staticEvidence.tables.item;
  return {
    schema: CONTRACT_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    routes: [...ROUTES],
    scope: {
      included: [
        'Client builders 0x8013 Pick, 0x8030 Take, 0x8029 Drop, and 0x802f Destroy with framing, fields, call sites, and uninitialized-byte boundaries',
        'Client action/keymap routing for 0x300b, 0x300c, 0x3015, 0x302b, 0x302d, and 0x302e, including the open keymap naming conflict',
        'Server held-slot Drop, Destroy, Take, and Pick entry gates, attribute/lore/nopick checks, dispatch, response payloads, audit SQL, and save-request ordering',
        'Tri-state check_slot_item_attribute helper, get_slot_pointer layouts, one-layer bag scan, and slot validator normalization for slot type 6',
        'Frozen 11,761-row Item census including 315 no_drop rows, the 5 corrections, and 13 open residuals',
      ],
      inheritedContracts: {
        E106:
          'Original 0x8006/0x8029/0x805e held-item baseline retained; E174 extends Drop gates, allocation order, and audit binding.',
        E109:
          '0x8013 PickItem entry, 36-byte response framing, slot-helper census, and client wire residue boundary retained and verified.',
        E118:
          '0x802f/0x8030 builder and held-slot handler baseline retained; E174 adds the complete Take gate/helper/tail-save map and Destroy audit ordering.',
        E102:
          'Keymap source/runtime/constructor baseline retained; E174 records the row-39/row-40 action-name mismatch as open residual E174-R01.',
        W052B:
          'Reported isolated Chromium permanent-delete compatibility acceptance is retained only as a non-equivalent Web witness, not as original held-slot behavior.',
        E161:
          'Frozen ELF32 decoder, PE-to-ELF instruction decoding adapter, canonical JSON, file pins, and assertion gate reused without modifying the helper.',
      },
      notClaimed: [
        'Live client input, packet capture, online reachability, authenticated permission behavior, or production exploitability',
        'Production database contents, transaction timing, save durability, reconnect recovery, ACK/retry behavior, or failure reconciliation',
        'Complete Pick/accounting/random/quest branches, complete Take helper/trade outcomes, spawn expiry/concurrency, or exact MsgNoArg-to-UI binding',
        'Exact stack residue or timer-derived clock for null client timer and unwritten Pick byte 11',
        'Web permanent-delete equivalence, shared-ledger updates, Obsidian updates, Git history changes, or game 1:1 completion',
      ],
    },
    clientPackets: {
      framing: {
        magic: '0xb38c',
        wireLengthRule: 'declaredLength + 4',
        headerBytes: 8,
        timecodeOffset: 6,
        timerRule:
          'All four builders write timecode only when [this+0x14] is nonzero; a null timer skips the write and preserves stack residue.',
      },
      builders: CLIENT_BUILDER_SPECS.map((spec) => ({
        id: spec.id,
        name: spec.name,
        address: hex32(spec.address),
        bodyBytes: spec.bytes,
        bodySha256: spec.sha256,
        instructionCount: spec.instructionCount,
        opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
        declaredLength: spec.declaredLength,
        wireBytes: spec.wireBytes,
        payloadBytes: spec.payloadBytes,
        returnImmediate: spec.returnImmediate,
        indirectSendCall: hex32(spec.indirectCallAddress),
        fields: spec.fields,
      })),
      callSites: {
        total: CLIENT_CALL_SITE_SPECS.length,
        byBuilder: { drop: 1, destroy: 1, pick: 6, take: 2 },
        sites: client.callSites,
      },
      residueBoundary: {
        pickByte11: 'unwritten in PickItem_builder_8013',
        timecode: 'unwritten when the timer is null',
        residual: 'E174-R12',
      },
    },
    clientRouting: {
      keymap: {
        sourceAddress: hex32(KEYMAP_SPEC.sourceAddress),
        sourceRows: client.keymap.sourceRows,
        runtimeAddress: hex32(KEYMAP_SPEC.runtimeAddress),
        runtimeRows: client.keymap.runtimeRows,
        constructorAddress: hex32(KEYMAP_SPEC.constructorAddress),
        postConstructorSha256: client.keymap.postConstructorSha256,
        relevantRows: {
          row34: client.keymap.conflict.row34,
          row39: client.keymap.conflict.row39,
          row40: client.keymap.conflict.row40,
        },
        observedConflict: {
          status: 'open',
          heldDestroyCommand: '0x300c',
          row39Label: 'Destroy maps to action 0x300b, whose handler is 0x00482f01 and not the held-destroy builder branch',
          row40Label: 'Screenshot maps to action 0x3015, whose confirm path can issue command 0x300c',
          residual: 'E174-R01',
        },
      },
      actionTable: {
        selectorAddress: hex32(ACTION_TABLE_SPEC.selectorAddress),
        tableBase: hex32(ACTION_TABLE_SPEC.tableBase),
        entries: client.actionDispatch.entries,
        calls: client.actionDispatch.calls,
        chains: client.actionDispatch.chain,
      },
      actionSummary: {
        drop: '0x302d builds 0x8029 through call site 0x00483426',
        pick: '0x302b builds 0x8013 with extra arg 12 through call site 0x004833b8',
        destroy:
          '0x300c requires player spawn and nonzero player+0x9c56, then builds 0x802f through 0x0048308f',
        productionConfirm:
          '0x3015 uses strdef 0x331/0x330 and its confirm invokes 0x005510a0 with command 0x300c',
        excluded302e: '0x302e reaches 0x00483783 and is not one of the four E174 builders',
      },
    },
    slotAndAttributeContract: {
      validator: {
        address: hex32(0x080cda58),
        rules: [
          { slotType: 2, min: 0, max: 255, mutation: 'identity' },
          { slotType: 3, min: 0, max: 11, mutation: 'identity' },
          { slotType: 4, min: 0, max: 119, mutation: 'identity' },
          { slotType: 5, min: 0, max: 31, mutation: 'identity' },
          { slotType: 6, min: 0, max: 8, mutation: 'decrement-if-nonzero' },
          { slotType: 7, min: 0, max: 79, mutation: 'identity' },
          { slotType: 8, min: 0, max: 7, mutation: 'identity' },
          { slotType: 9, min: 0, max: 7, mutation: 'identity' },
          { slotType: 13, min: 0, max: 1, mutation: 'identity' },
          { slotType: 14, min: 0, max: 7, mutation: 'identity' },
        ],
        returnMeaning: '1 valid and normalized in place; -1 invalid',
      },
      getSlotPointer: {
        address: hex32(0x08096608),
        ruleTable: [
          { spawnTypeMasked: 2, slotType: 3, base: '0x72a', max: 11 },
          { spawnTypeMasked: 2, slotType: 4, base: '0x742', max: 119 },
          { spawnTypeMasked: 2, slotType: 5, base: '0x574', max: 31 },
          { spawnTypeMasked: 2, slotType: 6, base: '0x5b4', max: 8 },
          { spawnTypeMasked: 2, slotType: 7, base: '0x5c6', max: 79 },
          { spawnTypeMasked: 2, slotType: '8/9/10/13/14', base: '0x67a', max: 7 },
          { spawnTypeMasked: 4, slotType: 5, base: '0x57c', max: 31 },
          { spawnTypeMasked: 4, slotType: 6, base: '0x5bc', max: 7 },
          { spawnTypeMasked: 4, slotType: 7, base: '0x5cc', max: 79 },
          { spawnTypeMasked: 6, slotType: 5, base: '0xd0', max: 31 },
          { spawnTypeMasked: 6, slotType: 6, base: '0x110', max: 8 },
          { spawnTypeMasked: 8, slotType: 5, base: '0x8c', max: 31 },
          { spawnTypeMasked: 8, slotType: 6, base: '0xcc', max: 7 },
        ],
        strideBytes: 2,
      },
      bagScan: {
        address: hex32(0x08096958),
        entryStrideBytes: 20,
        playerBases: { slotType6: '0x5c6', other: '0x68a' },
        np4Base: '0x5cc',
        np8Base: '0xdc',
        depth: 'one layer only; inner bag items are attribute-tested but not recursively expanded',
      },
      checkSlotItemAttribute: {
        returnValues: {
          1: 'match',
          0: 'supported slot/item with no match',
          '-1': 'unsupported slot type, invalid slot pointer, empty slot, or missing item',
        },
        unsupportedSlotTypes: [3, 4],
        order: [
          'reject slot types 3 and 4 with -1',
          'resolve get_slot_pointer and reject empty/missing pointer with -1',
          'test outer item +0x2a against mask and return 1 on match',
          'return 0 for non-bag category +0x26 != 2',
          'for category 2 scan innerCount at +0x8c and return 1 on first match',
          'otherwise return 0',
        ],
        rejectionUse:
          'Drop and loot query-only no_drop checks reject only return value 1; 0 and -1 continue.',
      },
    },
    dropContract: {
      incoming: {
        opcode: '0x8029',
        handler: 'DoUpDropHeld',
        address: hex32(0x080cd2c4),
        spawnLookup:
          'find_spawn(packet spawnId at wire+8), not find_spawn_skey(session); the target is packet-bound and online authorization is unresolved.',
      },
      spawnGate: {
        spawnTypeMaskExpression: 'word at spawn+4 & 0xfeff == 2',
        flagReject: 'spawn+0x170 & 0x200 != 0',
        stateReject: [4, 5, 6],
        state2SubstateReject: [1, 5, 9, 13],
      },
      helper: {
        name: 'drop_helditem_announce',
        address: hex32(0x080cd0d4),
        emptyHeld: 'returns without mutation or response',
        noSession: 'logs no-session; target is still resolved from packet spawn ID',
        noDropCheck:
          'check_slot_item_attribute(spawn, 6, 8, 2); only ==1 sends MsgNoArg(0x82, 0x10) and returns',
        mutationOrder: [
          'calc_items_weight_by_slottypeno',
          'dec_player_items_weight',
          'make_item_from_playerslot',
          'add_item',
          'make_spawn_item',
          'on spawn allocation null: free temporary object only, with no visible weight/item rollback',
          'add_spawn',
          'send_zone_spawn_all',
          'DoDropHeld downlink 0x0049 carrying packet spawn ID',
          'db_log Action=0x04, Cause=0x0b, ObjectType=2, Object=held instance ID; result ignored',
          'count_itemins and nwlog',
        ],
        save: 'DoUpDropHeld invokes request_save_player_item after the helper path.',
        residual: 'E174-R07',
      },
    },
    destroyContract: {
      incoming: {
        opcode: '0x802f',
        handler: 'DoUpDestroyHeld',
        address: hex32(0x080cd8e4),
        spawnLookup: 'find_spawn_skey(session), unlike Drop.',
      },
      spawnGate: {
        flagReject: 'spawn+0x170 & 0x200 != 0',
        stateReject: [4, 5, 6],
        state2SubstateReject: [1, 5, 9],
        state2Substate13: 'allowed',
      },
      noDropContract: {
        checkSlotItemAttributeCalled: false,
        consequence:
          'The held-slot no_drop bit is not consulted anywhere in DoUpDestroyHeld or its direct call sequence.',
        intentStatus: 'open in E174-R03',
      },
      mutationOrder: [
        'resolve held item instance and its instance ID',
        'db_log Action=0x04, Cause=0x0f, ObjectType=2, Object=held instance ID',
        'del_item_by_slottypeno; zero result exits after the audit row',
        'DoDestroyHeld downlink 0x004a carrying packet spawn ID',
        'request_save_player_item',
        'nwlog second %d is deleted entry count, not held instance ID',
      ],
      failureBoundary: {
        dbLogQueryFailure: 'mysql_error/nwlog occurs but caller proceeds to delete and ignores the return',
        reconciliation: 'open in E174-R04',
      },
    },
    takeContract: {
      incoming: {
        opcode: '0x8030',
        handler: 'DoUpTakeHeld',
        address: hex32(0x080cdb8c),
        spawnLookup: 'find_spawn_skey(session)',
      },
      normalization:
        'is_valid_slotno mutates slot type 6 nonzero inputs by decrementing one; all accepted output slot indices use the post-mutation value.',
      gates: [
        'slot type/slot index passes is_valid_slotno',
        'session spawn exists and masked spawn type == 2',
        'spawn+0x170 & 0x3a80 == 0',
        'held index >= 0',
        'held item instance exists with nonzero instance ID',
        'itembase exists',
      ],
      castingGates: {
        type5:
          'when casting: silent return if normalized index <=4 or active battle target has slotType 5 and the same normalized index',
        type6:
          'when casting: silent return if active battle target has slotType 6 and same normalized index, or held itembase type+0x26 == 2',
        type7:
          'when casting: silent return if active battle target has slotType 7 and same normalized index',
      },
      helperDispatch: {
        2: 'take_helditem_auto',
        3: 'take_helditem_bslot',
        4: 'take_helditem_bitem',
        5: 'take_helditem_equip',
        6: 'take_helditem_cslot',
        7: 'take_helditem_citem',
        '8/9/13/14': 'take_helditem_tslot',
      },
      tailSaveSites: [
        { slotType: 2, address: hex32(0x080cdd05) },
        { slotType: 3, address: hex32(0x080cdd9c) },
        { slotType: 4, address: hex32(0x080cde38) },
        { slotType: 5, address: hex32(0x080cdec0) },
        { slotType: 6, address: hex32(0x080cdef5) },
        { slotType: 7, address: hex32(0x080cdf29) },
      ],
      tradeTail: {
        commonTailSave: false,
        types: [8, 9, 13, 14],
        boundary: 'helper and live trade transitions remain open in E174-R11',
      },
      tradeStateModel: {
        fixedMarker: 'state 3 in held or counterparty yields marker 52, result 0, slotIndex 0',
        reset: 'state 2 in either side writes 1 to offset 149 on both sides and popups',
        continue: 'state 1/1 and 0/0 continue without mutation',
      },
    },
    pickContract: {
      incoming: {
        opcode: '0x8013',
        handler: 'DoUpPickItem',
        address: hex32(0x080cc6a4),
        fields: {
          spawnId: 'wire+8 u16',
          arg1: 'wire+10 u8 slotType',
          arg2: 'wire+12 u16 slotNo',
          residue: 'wire+11 unwritten',
        },
      },
      routes: {
        0: 'PickItem_ground',
        1: 'PickItem_loot query-only',
        3: 'PickItem_bank',
        4: 'PickItem_bank',
        '5..9,13,14': 'PickItem_internal',
        12: 'PickItem_loot normal',
        other: 'none',
      },
      inheritedEntryGates: {
        source: 'E109 frozen contract, re-anchored by E174 route/helper evidence',
        ground:
          'requires session spawn, target spawn masked type 0x0a, get_spawn_distance2 not greater than frozen float 100.0 (x87 unordered passes via test ah,0x45/jz), and no state-2 substate in {1,5,9,13}; strictly greater distance sends MsgNoArg(0x81, 0x10)',
        bank:
          'requires target spawn state+0x184 == 2 and substate+0x188 == 3',
        loot:
          'requires target spawn state+0x184 == 2 and substate+0x188 == 4, accepts spawn masks 2 or 4, and distinguishes query-only slot type 1 from ordinary slot type 12',
        internal:
          'slot type 5 strips/equips and marks dirty look; persistence skips types 9/8/13/14; type 13 follows the enchant-rate path',
      },
      gates: {
        groundLore: 'check_item_lore_spawn / check_loreitem_spawn failure sends MsgNoArg(0x5a, 0x10)',
        groundNoPick:
          'outer attribute bit 0x20 sends MsgNoArg(0x74, 0x10); the lore check precedes the nopick mask in the grounded route',
        internalNoPick:
          'check_slot_item_attribute mask 0x20 rejects only ==1 with MsgNoArg(0x74, 0x10)',
        internalStackable:
          'attribute bit 0x08 selects stack_split_to_held before ordinary move path for internal slots',
        lootQueryOnly:
          'slot type 1 checks no_drop mask 2 via check_slot_item_attribute and only ==1 emits DoQueryPickNoDrop (0x00f6, declared length 8, wire 12, uint32 lootWinSlotNo at +8)',
        lootType12:
          'slot type 12 skips the query-only no-drop query block',
      },
      response: {
        constructor: 'send_PickItem',
        address: hex32(0x080d0378),
        downlink: 'DoPickItem',
        opcode: '0x0042',
        declaredLength: 0x20,
        wireBytes: 36,
        fields: [
          'magic 0xb38c @0',
          'declaredLength 0x20 @2',
          'opcode 0x0042 @4',
          'timecode @6',
          'spawnId u16 @8',
          'slotType u8 @10',
          'reserved zero u8 @11',
          'slotNo u16 @12; slot type 6 emits normalized slotNo+1',
          '22-byte payload @14',
        ],
      },
      deepBranchesOpen:
        'Weight/capacity, RNG group loot, quest step input, allocation rollback, and all secondary helper paths remain in E174-R08.',
    },
    persistenceAndAudit: {
      requestSavePlayerItem: {
        address: hex32(0x0807d4d0),
        dirtyOffset: '0xf3b8',
        dirtyMask: '0x20',
        scheduleOffset: '0xf3bc',
        behavior:
          'ORs dirty bit 0x20 and records current pulse only when +0xf3bc is zero; it does not synchronously write DB or send an ACK.',
      },
      savePlayer: {
        address: hex32(0x0807d710),
        transactionBoundary:
          'wraps subsystem saves in transaction calls; scheduling, flush timing, retry, failure feedback, and disconnect durability remain runtime-dependent.',
        residual: 'E174-R05',
      },
      dbLog: {
        address: hex32(0x08119a9c),
        sql:
          'insert into ICharLog set ServerID=%u,time=now(),ZoneID=%d,xPos=%f,yPos=%f,zPos=%f,CharID=%lu,ObjectType=%d,Object=%lu,Action=%d,Cause=%d',
        successReturn: 0,
        failure:
          'mysql_query failure calls mysql_error and nwlog, then returns 1; Drop and Destroy ignore the result.',
        drop: { action: 0x04, cause: 0x0b, objectType: 2, object: 'held instance ID' },
        destroy: { action: 0x04, cause: 0x0f, objectType: 2, object: 'held instance ID' },
      },
    },
    itemCensus: {
      geometry: item.geometry,
      keyOffsets: item.columns,
      attributeCounts: item.attributeCounts,
      featureRows: item.featureRows,
      noDropRows: item.noDropRows,
      noDropByCategory: item.noDropByCategory,
      normalization:
        'featureRows counts each set bit independently; therefore lore=694, no_rent=21, and stackable=1297 are bit counts across combined attribute values, not counts of rows whose whole attribute equals that bit value.',
    },
    corrections: evidence.staticEvidence.corrections,
    modelSummary: {
      constants: evidence.modelEvidence.constants,
      expectationCount: evidence.modelEvidence.expectationCount,
      packetCases: evidence.modelEvidence.models.packetCases,
      persistenceCases: evidence.modelEvidence.models.saveCases,
      auditCases: evidence.modelEvidence.models.dbLogCases,
    },
    implementationRequirements: [
      'Treat wire frames as declaredLength+4 bytes; preserve 14/12/10/10 client builder sizes and server 36-byte Pick and 12-byte query frames.',
      'Keep Pick wire+11 and null-timer timecode residue explicitly unmapped; do not claim zero-filled wire bytes without runtime evidence.',
      'Implement check_slot_item_attribute as tri-state and one-layer bag scan; reject Drop and loot query-only no-drop only on return 1.',
      'Separate Drop and Destroy gates: Drop rejects state2 substate 13, Destroy allows it, and Destroy has no no_drop check.',
      'Do not silently copy Drop packet-spawn binding into an authenticated server design; resolve E174-R06 before treating it as safe or production-equivalent.',
      'Preserve audit-before-delete and ignored db_log status only as observed old behavior; reconcile or fail closed before production integration.',
      'Do not claim synchronous persistence from request_save_player_item; dirty flag and pulse are only scheduling state until runtime save evidence exists.',
      'Keep Take type6 normalization, casting gates, helper dispatch, and 2..7 tail-save distinction visible when implementing or testing.',
      'Keep keymap/action naming conflict and exact MsgNoArg-to-UI mapping open; use raw message codes without inventing UI bindings.',
      'Treat W052B Web permanent deletion as a separate product compatibility path, not as equivalence to original held-slot Drop/Destroy/Pick/Take.',
    ],
    acceptance: {
      staticEvidence:
        `${evidence.verification.staticAssertions} static assertions verify 17 frozen inputs, client builders/routing/keymap, 51 server spans, 64 anchors, 14 call plans, 26 strings, and Item census`,
      modelEvidence:
        `${evidence.verification.modelAssertions} deterministic model assertions pass with failed=0`,
      artifactEvidence:
        'five exact canonical JSON files double-write and byte-read back under artifact/',
      residuals: 'E174-R01..E174-R13 remain open; no runtime or production-equivalence claim is made',
    },
    reviewBlockers: RESIDUALS.map((entry) => ({
      id: entry.id,
      topic: entry.area,
      status: 'open',
      conclusion: entry.blocker,
    })),
    functionInventory: server.functions.map((entry) => ({
      name: entry.name,
      address: entry.address,
      bytes: entry.bytes,
      instructionCount: entry.instructionCount,
      sha256: entry.sha256,
    })),
    clientBuilderInventory: client.builders.map((entry) => ({
      id: entry.id,
      name: entry.name,
      address: entry.address,
      bytes: entry.bytes,
      opcode: entry.opcode,
      declaredLength: entry.declaredLength,
      wireBytes: entry.wireBytes,
      sha256: entry.sha256,
    })),
  };
}

function buildEvidenceDocument(evidence) {
  return {
    schema: EVIDENCE_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: evidence.status,
    evidenceStatus: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    routes: [...ROUTES],
    inputs: evidence.inputs,
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    verification: evidence.verification,
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildResidualsDocument() {
  const residuals = RESIDUALS.map((entry) => ({
    ...entry,
    status: 'open',
  }));
  return {
    schema: RESIDUALS_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    allOpen: residuals.length > 0
      && residuals.every((entry) => entry.status === 'open'),
    counts: {
      open: RESIDUALS.length,
      total: RESIDUALS.length,
    },
    openIds: RESIDUALS.map((entry) => entry.id),
    residuals,
  };
}

const ARTIFACT_ROLES = Object.freeze({
  'schema.json': 'schema-and-inventory-contract',
  'contract.json': 'route-drop-destroy-pick-take-static-contract',
  'evidence.json': 'frozen-binary-table-and-model-evidence',
  'residuals.json': 'open-residual-register',
});

function buildManifest(evidence, files) {
  return {
    schema: MANIFEST_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE,
    script: filePin(fs.readFileSync(scriptPath)),
    selfExcluded: 'manifest.json',
    expectedFiles: [...ARTIFACT_NAMES],
    inputs: {
      count: INPUT_SPECS.length,
      exactIdentities: INPUT_SPECS.map((spec) => ({
        id: spec.id,
        role: spec.role,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      })),
    },
    evidenceSummary: {
      assertionsTotal: evidence.verification.assertionsCount,
      assertionsPassed: evidence.verification.passedAssertions,
      assertionsFailed: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      clientBuilders: evidence.staticEvidence.client.builders.length,
      clientCallSites: evidence.staticEvidence.client.callSites.length,
      clientAnchors: evidence.staticEvidence.client.anchors.length,
      clientStrings: evidence.staticEvidence.strings.length,
      serverFunctions: evidence.staticEvidence.server.functions.length,
      serverAnchors: evidence.staticEvidence.server.anchors.length,
      serverCallPlans: evidence.staticEvidence.server.calls.length,
      serverStrings: evidence.staticEvidence.server.strings.length,
      itemRows: ITEM_TABLE_SPEC.rowCount,
      itemColumns: ITEM_TABLE_SPEC.columnCount,
      noDropRows: ITEM_TABLE_SPEC.noDropRows,
      corrections: CORRECTIONS.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.length,
    },
    contractSummary: {
      routes: [...ROUTES],
      builders: {
        pick: { opcode: '0x8013', declaredLength: 10, wireBytes: 14 },
        take: { opcode: '0x8030', declaredLength: 8, wireBytes: 12 },
        drop: { opcode: '0x8029', declaredLength: 6, wireBytes: 10 },
        destroy: { opcode: '0x802f', declaredLength: 6, wireBytes: 10 },
      },
      dropNoDropMask: 0x02,
      destroyChecksNoDrop: false,
      groundLoreCode: '0x005a',
      nopickCode: '0x0074',
      pickLootQueryOpcode: '0x00f6',
      pickResponseBytes: 36,
      saveDirtyMask: 0x20,
      keymapConflictStatus: 'open',
      webCompatibilityEquivalent: false,
    },
    outputs: Object.fromEntries(
      CONTENT_ARTIFACT_NAMES.map((name) => [
        name,
        {
          path: `${ARTIFACT_DIRECTORY_RELATIVE}/${name}`,
          role: ARTIFACT_ROLES[name],
          ...filePin(files.get(name)),
        },
      ]),
    ),
    deliverables: {
      script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
      test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
      report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: FIXED_TIMESTAMP,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      exactSet: [...ARTIFACT_NAMES],
      manifestIncludesSelfHash: false,
      manifestsOnlyContentFiles: true,
      sameRunDoubleWrite: true,
      readbackPasses: 2,
      liveByteReadback: true,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

export function createBundle(evidence = verifyE174Evidence()) {
  assertAllAssertionsPassed(evidence.verification.assertions);
  const documents = {
    'schema.json': buildSchemaDocument(evidence),
    'contract.json': buildContractDocument(evidence),
    'evidence.json': buildEvidenceDocument(evidence),
    'residuals.json': buildResidualsDocument(),
  };
  const files = new Map(
    Object.entries(documents).map(([name, document]) => [
      name,
      Buffer.from(stableJson(document), 'utf8'),
    ]),
  );
  const manifest = buildManifest(evidence, files);
  files.set('manifest.json', Buffer.from(stableJson(manifest), 'utf8'));
  const ordered = new Map(
    ARTIFACT_NAMES.map((name) => {
      const buffer = files.get(name);
      if (!buffer) throw new Error(`E174 bundle missing ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    evidence,
    schemaDocument: documents['schema.json'],
    contractDocument: documents['contract.json'],
    evidenceDocument: documents['evidence.json'],
    residualsDocument: documents['residuals.json'],
    manifest,
    files: ordered,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

export function assertBundleInvariants(bundle) {
  const { manifest, files, evidence } = bundle;
  if (
    manifest?.schema !== MANIFEST_DOCUMENT_SCHEMA
    || manifest?.schemaVersion !== 1
    || manifest?.workItem !== WORK_ITEM
    || manifest?.issue !== ISSUE
    || manifest?.round !== ROUND_INDEX
    || manifest?.date !== ROUND_DATE
    || manifest?.generatedAt !== FIXED_TIMESTAMP
    || manifest?.status !== STATUS
    || manifest?.staticOnly !== true
    || manifest?.runtimeClaim !== false
  ) {
    throw new Error('E174 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E174 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E174 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E174 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E174 bundle invalid buffer ${name}`);
    }
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    if (stableJson(parsed) !== raw) {
      throw new Error(`${name} is not recursive canonical JSON with trailing LF`);
    }
  }
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const entry = manifest.outputs[name];
    const pin = filePin(files.get(name));
    if (
      entry.path !== `${ARTIFACT_DIRECTORY_RELATIVE}/${name}`
      || entry.bytes !== pin.bytes
      || entry.lines !== pin.lines
      || entry.sha256 !== pin.sha256
    ) {
      throw new Error(`E174 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E174 manifest script pin mismatch');
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions
      !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds
      !== evidence.verification.assertionsCount
  ) {
    throw new Error('E174 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E174 residuals must all stay open');
  }
  const r01 = bundle.residualsDocument.residuals.find(
    (entry) => entry.id === 'E174-R01',
  );
  const r03 = bundle.residualsDocument.residuals.find(
    (entry) => entry.id === 'E174-R03',
  );
  if (
    !r01
    || !String(r01.question).includes('0x300b')
    || !String(r01.question).includes('0x300c')
    || !r03
    || !String(r03.question).includes('no_drop')
  ) {
    throw new Error('E174 keymap or Destroy no_drop residual missing');
  }
  if (
    bundle.schemaDocument.assertionContract.assertionsCount
      !== evidence.verification.assertionsCount
    || bundle.schemaDocument.inventoryContract.clientBuilders !== 4
    || bundle.schemaDocument.inventoryContract.clientCallSites !== 10
    || bundle.schemaDocument.inventoryContract.serverFunctionSpans !== 51
    || bundle.schemaDocument.inventoryContract.serverByteAnchors !== 64
    || bundle.schemaDocument.inventoryContract.modelFixtures !== 151
    || bundle.schemaDocument.inventoryContract.itemNoDropRows !== 315
  ) {
    throw new Error('E174 schema/evidence inventory mismatch');
  }
  if (
    bundle.contractDocument.pickContract?.gates?.lootType12
      ?.includes('skips') !== true
    || bundle.contractDocument.destroyContract?.noDropContract
      ?.checkSlotItemAttributeCalled !== false
    || bundle.contractDocument.clientRouting?.keymap?.observedConflict?.status
      !== 'open'
    || bundle.contractDocument.persistenceAndAudit?.requestSavePlayerItem
      ?.behavior?.includes('does not synchronously write DB') !== true
  ) {
    throw new Error('E174 contract finding mismatch');
  }
  if (
    evidence.staticEvidence.tables.item.geometry.rowCount !== 11_761
    || evidence.staticEvidence.tables.item.noDropRows !== 315
    || evidence.staticEvidence.tables.item.featureRows.lore !== 694
    || evidence.staticEvidence.tables.item.featureRows.no_rent !== 21
    || evidence.staticEvidence.tables.item.featureRows.stackable !== 1_297
  ) {
    throw new Error('E174 Item census mismatch');
  }
}

function inspectDirectory(directory, expectedFiles, { label }) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: `${label} directory is missing: ${directory}`,
        files: [],
        unexpectedEntries: [],
        missingExpectedEntries: [...expectedFiles].sort(),
        nonRegularEntries: [],
      };
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: `${label} directory is a symlink-or-junction: ${directory}`,
      files: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      directoryError: `${label} path is not a directory: ${directory}`,
      files: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  const expected = new Set(expectedFiles);
  const entries = fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const files = [];
  const unexpectedEntries = [];
  const nonRegularEntries = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink()) {
      nonRegularEntries.push({
        name: entry.name,
        kind: 'symlink-or-junction',
      });
      if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
      continue;
    }
    if (entryStat.isFile()) {
      files.push(entry.name);
      if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
      continue;
    }
    nonRegularEntries.push({
      name: entry.name,
      kind: entryStat.isDirectory() ? 'directory' : 'other',
    });
    if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
  }
  const missingExpectedEntries = expectedFiles
    .filter((name) => !files.includes(name))
    .sort();
  return {
    exists: true,
    directoryError: null,
    files: files.sort(),
    unexpectedEntries: unexpectedEntries.sort(),
    missingExpectedEntries,
    nonRegularEntries,
  };
}

function assertExactDirectory(shape, { label }) {
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  assertSame(
    shape.files,
    [...ARTIFACT_NAMES].sort(),
    `${label} exact file set`,
  );
}

function writeBundle(outputDirectory, bundle) {
  const before = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'artifact',
  });
  if (before.directoryError && before.exists) {
    throw new Error(before.directoryError);
  }
  if (before.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular artifact entries: ${before.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (before.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected artifact entries: ${before.unexpectedEntries.join(', ')}`,
    );
  }
  if (!before.exists) fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
}

function readback(outputDirectory, bundle) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'artifact',
  });
  assertExactDirectory(shape, { label: 'artifact' });
  const pins = {};
  for (const name of ARTIFACT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    pins[name] = filePin(actual);
  }
  return { shape, pins };
}

function publicResult(readbackResult, evidence) {
  return {
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'verified',
    evidenceStatus: evidence.status,
    exactFileCount: ARTIFACT_NAMES.length,
    exactFiles: [...ARTIFACT_NAMES],
    filePins: readbackResult.pins,
    manifest: {
      schema: MANIFEST_DOCUMENT_SCHEMA,
      round: ROUND_INDEX,
      generatedAt: FIXED_TIMESTAMP,
      outputs: CONTENT_ARTIFACT_NAMES.length,
      selfExcluded: true,
    },
    verification: {
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      assertions: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.verification.areas,
    },
    contractSummary: {
      routes: [...ROUTES],
      status: STATUS,
      clientBuilders: CLIENT_BUILDER_SPECS.length,
      clientCallSites: CLIENT_CALL_SITE_SPECS.length,
      serverFunctions: SERVER_FUNCTION_SPECS.length,
      itemRows: ITEM_TABLE_SPEC.rowCount,
      noDropRows: ITEM_TABLE_SPEC.noDropRows,
      corrections: CORRECTIONS.length,
      residualsOpen: RESIDUALS.length,
      keymapConflictStatus: 'open',
      webCompatibilityEquivalent: false,
    },
  };
}

export function verifyE174OutputArtifacts({
  outputDirectory = ARTIFACT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'artifact',
  });
  assertExactDirectory(shape, { label: 'artifact' });
  const evidence = verifyE174Evidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeE174Artifacts({
  outputDirectory = ARTIFACT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyE174Evidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyE174Evidence();
  const secondBundle = createBundle(secondEvidence);
  for (const name of ARTIFACT_NAMES) {
    if (!firstBundle.files.get(name).equals(secondBundle.files.get(name))) {
      throw new Error(`double-write drift before second write: ${name}`);
    }
  }
  writeBundle(outputDirectory, secondBundle);
  const secondReadback = readback(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.pins, secondReadback.pins)) {
    throw new Error('double-write readback pins changed');
  }
  return {
    mode: 'write',
    ...publicResult(secondReadback, secondEvidence),
    status: 'written-double-write-readback-verified',
    outputDirectory,
    doubleWriteStable: true,
    readbackPasses: 2,
  };
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--help', '--verify', '--write']);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--help')) {
    return {
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
      help: true,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
      help: false,
    };
  }
  return {
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
    help: false,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, binary anchors, Item census, deterministic models, and exact artifact/ readback',
    '  --write        double-write the exact five-file E174 artifact set and byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
  ].join('\n');
}

export function runCli(
  argv = [],
  {
    outputDirectory = ARTIFACT_DIRECTORY,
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
      ? writeE174Artifacts({ outputDirectory })
      : verifyE174OutputArtifacts({ outputDirectory });
    const output = {
      ...result,
      mode: options.mode,
      exitCode: 0,
      noArg: options.noArg,
    };
    stdout(stableJson(output, 0));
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
    const resolvedEntryPath = fs.realpathSync.native(
      path.resolve(entryPath),
    );
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

export function main() {
  return runCli(process.argv.slice(2));
}

if (isDirectExecution()) {
  const result = main();
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
