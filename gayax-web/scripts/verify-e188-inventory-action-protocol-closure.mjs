#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e188-inventory-action-protocol-closure',
);
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e188-inventory-action-protocol-closure';
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e188-inventory-action-protocol-closure.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-175-RR-16-RR-11-E188-背包消耗品使用与装备丢弃穿戴协议闭环.md';

export const W067_WITNESS_SUPERSESSION = Object.freeze({
  id: 'W067-WITNESS-SUPERSESSION-V2',
  supersedes: 'W067-WITNESS-SUPERSESSION-V1',
  reason:
    'RF-W067 browser reruns rewrite the ignored output browser-witness.json, so E188 freezes the verified 13/13 rerun as a lossless canonical-json-minified fixture under the 5 MiB repository hygiene limit while keeping deterministic reconstruction and identity of the original 9,871,549-byte witness.',
  previous: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w067-inventory-action-continuity-browser/round-173/browser-witness.json',
    bytes: 9_869_547,
    lines: 234_905,
    sha256:
      '7e22bcb3c00ae514697d8bb6c02662541bafa3331cbc1a0b7d6789cc888edf91',
  }),
  current: Object.freeze({
    path:
      'gayax-web/fixtures/rf-w067-witness-round-173-rerun-v1/browser-witness.json',
    bytes: 4_632_942,
    lines: 1,
    sha256:
      'd79203e05ecf2b1c82395741981aca14cfa644bf06acfa3a1942e96855b85bcc',
    storageEncoding: 'canonical-json-minified',
    reconstructsOriginal: Object.freeze({
      bytes: 9_871_549,
      lines: 234_949,
      sha256:
        '4894c8a616189fbab2d8b1d7d07948af9e21935fee59acdf28e65a0f34ef5bfa',
      serializer: "JSON.stringify(JSON.parse(content), null, 2) + '\\n'",
    }),
  }),
  preservedSource: Object.freeze({
    path:
      'gayax-web/output/forward-rf-w067-inventory-action-continuity-browser/round-173/browser-witness.json',
    startedAt: '2026-12-20T00:17:47.653Z',
    finishedAt: '2026-12-20T00:18:34.784Z',
    status: 'passed',
    assertionsPassed: 13,
    assertionsTotal: 13,
  }),
});

export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'client-ui-protocol-contract.json',
  'server-state-machine-contract.json',
  'w067-current-web-gap-audit.json',
  'residuals-and-acceptance.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e188.evidence.v1',
  'client-ui-protocol-contract.json': 'gayax.e188.client-ui-protocol.v1',
  'server-state-machine-contract.json': 'gayax.e188.server-state-machine.v1',
  'w067-current-web-gap-audit.json': 'gayax.e188.web-gap-audit.v1',
  'residuals-and-acceptance.json': 'gayax.e188.residuals-acceptance.v1',
  'implementation-contract.json': 'gayax.e188.implementation-contract.v1',
  'manifest.json': 'gayax.e188.manifest.v1',
});

export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ROUND = Object.freeze({
  evidenceId: 'E188',
  parentEvidenceIds: Object.freeze(['E106', 'E170', 'E174', 'E178', 'RF-W067']),
  round: 175,
  issue: 194,
  date: '2026-12-20',
  routeKey: 'RR-16+RR-11',
  routeIds: Object.freeze(['RR-16', 'RR-11']),
  status: 'B-partial',
  evidenceGrade: 'B',
  title:
    'E188 inventory consumable use, equipment discard/destroy and equip/unequip protocol closure audit',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierDatabaseUsed: false,
  verifierServiceStartStop: false,
  verifierGuiUsed: false,
  verifierBrowserUsed: false,
  verifierBinaryExecuted: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierGitWritePerformed: false,
  verifierGitHubWritePerformed: false,
  productCodeModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  sharedIndexModifiedByVerifier: false,
  originalArchivesReadOnly: true,
  credentialsReadByVerifier: false,
  credentialsRecordedInAnyOutput: false,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E188Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E188Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
}

export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export const stableJson = (value) => (
  `${JSON.stringify(canonicalize(value), null, 2)}\n`
);

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E188Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

function pin(id, role, logicalPath, bytes, lines, digest, details = {}) {
  return Object.freeze({
    id,
    role,
    path: logicalPath,
    bytes,
    lines,
    sha256: digest,
    ...details,
  });
}

export const INPUT_PINS = Object.freeze([
  pin(
    'client',
    'canonical-client-pe32',
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    4_337_664,
    19_324,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  ),
  pin(
    'zoned',
    'canonical-zone-server-elf32',
    'server/home/game/newworld/zoned/zoned',
    3_380_823,
    10_243,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  ),
  pin(
    'item_frm',
    'canonical-item-mysql-frm',
    'gayax-web/imports/gayax-server/mysql/NewWorld/Item.frm',
    13_603,
    51,
    '32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83',
  ),
  pin(
    'item_myd',
    'canonical-item-mysql-myd',
    'gayax-web/imports/gayax-server/mysql/NewWorld/Item.MYD',
    10_373_202,
    3_812,
    'e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c',
  ),
  pin(
    'art_frm',
    'canonical-art-mysql-frm',
    'gayax-web/imports/gayax-combat-art/source/Art.frm',
    16_831,
    95,
    '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  ),
  pin(
    'art_myd',
    'canonical-art-mysql-myd',
    'gayax-web/imports/gayax-combat-art/source/Art.MYD',
    2_426_736,
    2_981,
    'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  ),
  pin(
    'strdef',
    'canonical-client-gbk-string-table',
    'gayax-web/imports/gayax-client/lang/936/strdef.txt',
    17_794,
    1_422,
    '90a2d19661d04a86b60ff2ffeee7098556f25ec9b401f6582d465776e7d76692',
  ),
  pin(
    'e106_contracts',
    'frozen-e106-zoned-handler-contract',
    'gayax-web/output/reverse-e106-zoned-handlers/contracts.json',
    32_428,
    1_010,
    'c2aca45e2fae79fa47f753dd98bc3d59f551db375c3719e7cde1de0bf5140132',
  ),
  pin(
    'e106_residuals',
    'frozen-e106-residuals',
    'gayax-web/output/reverse-e106-zoned-handlers/residuals.json',
    11_969,
    293,
    '7c3a7ed500949ff335da6770e44818d5c042e0d94454faa4e1510995b9a66fae',
  ),
  pin(
    'e106_evidence',
    'frozen-e106-evidence',
    'gayax-web/output/reverse-e106-zoned-handlers/evidence.json',
    175_303,
    6_119,
    'aeb68288729524b9514867990304909b3a668570cfdb08dad748da23655803ba',
  ),
  pin(
    'e106_schema',
    'frozen-e106-schema',
    'gayax-web/output/reverse-e106-zoned-handlers/schema.json',
    4_274,
    211,
    'c70368bc976052306f5e9f5fa787b33ef3e81378ba1ccf5c3cd5509b383c2eee',
  ),
  pin(
    'e106_manifest',
    'frozen-e106-manifest',
    'gayax-web/output/reverse-e106-zoned-handlers/manifest.json',
    2_337,
    77,
    '4f86a77cf2634636c18fb67052666ebd7536c72f5bb0b7ffa8f8d974d3143583',
  ),
  pin(
    'e170_contract',
    'frozen-e170-item-cast-contract',
    'gayax-web/output/reverse-e170-inventory-effects-static/contract.json',
    21_709,
    634,
    '03d5dfeb503e0c58533445ff2909f41c6dd4ef47e2a2fb057bb1409ae39c50fe',
  ),
  pin(
    'e170_residuals',
    'frozen-e170-residuals',
    'gayax-web/output/reverse-e170-inventory-effects-static/residuals.json',
    4_949,
    107,
    'ba0cdf36283632a93be3964a18df5f369eea257977ebb33d08cfbcda4faf0d03',
  ),
  pin(
    'e170_evidence',
    'frozen-e170-evidence',
    'gayax-web/output/reverse-e170-inventory-effects-static/evidence.json',
    1_368_121,
    48_631,
    '8ed8b3e5d6ddc44b9f390bbfe36a01a3f3eb38a70f531c847d3cb715364de6fa',
  ),
  pin(
    'e170_schema',
    'frozen-e170-schema',
    'gayax-web/output/reverse-e170-inventory-effects-static/schema.json',
    3_386,
    135,
    '58f8a3cb27950399e7d4d88ac930333c4ca1d51fa751f6333b1befb1ca28623d',
  ),
  pin(
    'e170_manifest',
    'frozen-e170-manifest',
    'gayax-web/output/reverse-e170-inventory-effects-static/manifest.json',
    10_471,
    295,
    'e6cce1a6545cf2339e244c6387575e690a5ca09e1cf364ba9619197a900d5df3',
  ),
  pin(
    'e174_contract',
    'frozen-e174-drop-destroy-take-pick-contract',
    'gayax-web/output/reverse-e174-item-drop-destroy/artifact/contract.json',
    51_814,
    1_637,
    '66e9236f9ad18b330d79461f4d342ecc3ffacd35124bd0ac29dfbccf13749f21',
  ),
  pin(
    'e174_residuals',
    'frozen-e174-residuals',
    'gayax-web/output/reverse-e174-item-drop-destroy/artifact/residuals.json',
    7_932,
    138,
    '2a9857f61cce45aac87f422244d31b5f52458db904b512bcb94ea70a10755b0e',
  ),
  pin(
    'e174_evidence',
    'frozen-e174-evidence',
    'gayax-web/output/reverse-e174-item-drop-destroy/artifact/evidence.json',
    446_920,
    15_147,
    'c8f10674f435ed57d0f140f29b50a59515b22db60017396671a5bfb35eafd584',
  ),
  pin(
    'e174_schema',
    'frozen-e174-schema',
    'gayax-web/output/reverse-e174-item-drop-destroy/artifact/schema.json',
    4_129,
    176,
    '84f643af4a011e93dcd734b3f63fc5e33d9157c4a37d8e4db52d6e1ce60a1d72',
  ),
  pin(
    'e174_manifest',
    'frozen-e174-manifest',
    'gayax-web/output/reverse-e174-item-drop-destroy/artifact/manifest.json',
    10_517,
    311,
    '5ed4d876aa593370b5b447c642c5285bb611387eb8b389a8f61154a1e47ca2cc',
  ),
  pin(
    'e178_contract',
    'frozen-e178-inventory-effect-families-contract',
    'gayax-web/output/reverse-e178-inventory-effect-families/contract.json',
    117_555,
    5_318,
    'f31d62422947a9fda0b17ac5367ddfb945f91805a8b40c0ffd62e4078737a357',
  ),
  pin(
    'e178_residuals',
    'frozen-e178-residuals',
    'gayax-web/output/reverse-e178-inventory-effect-families/residuals.json',
    5_181,
    104,
    '5c9164656eab30ab863a47e959388f4f4ede73671028d2b56fb99d52676e61d5',
  ),
  pin(
    'e178_evidence',
    'frozen-e178-evidence',
    'gayax-web/output/reverse-e178-inventory-effect-families/evidence.json',
    627_535,
    21_878,
    '50e8ad8c3ac4a0d0460cfb55ff5859ce551fdf1ac7754b78092e19008a781d2e',
  ),
  pin(
    'e178_schema',
    'frozen-e178-schema',
    'gayax-web/output/reverse-e178-inventory-effect-families/schema.json',
    4_143,
    180,
    'b456662a2749517135e52dcb6f1518ea21d8597fd4a8b34b7ecc3ef29d0fc578',
  ),
  pin(
    'e178_manifest',
    'frozen-e178-manifest',
    'gayax-web/output/reverse-e178-inventory-effect-families/manifest.json',
    14_121,
    399,
    '507e328a401635d47f914e8bc657aeea65fbf54097d623d123174d14d728e176',
  ),
  pin(
    'inventory_use_matrix_test',
    'frozen-web-inventory-use-matrix-test',
    'gayax-web/test/inventory-use-matrix.test.js',
    9_300,
    275,
    'b5f93c24478516c037dea2522d9e97c9455e9c9263c7874737e76012b7e312a8',
  ),
  pin(
    'w067_report',
    'frozen-rf-w067-report',
    'Gayax逆向知识库/06-分析轮次/2026-12-20-173-RF-W067-背包消耗品与装备卸下丢弃动作连续性修复.md',
    16_304,
    201,
    '0ff355e4b49e083b35f2ca9edaa8aa61855799d41375a0321a9c1f3f64d923d6',
  ),
  pin(
    'w067_test',
    'frozen-rf-w067-unit-test',
    'gayax-web/test/rf-w067-inventory-action-continuity.test.js',
    5_353,
    156,
    '6b714664ee201644af77eafa647e9a3cd44d9d2891d6409995f862cb75d2db47',
  ),
  pin(
    'w067_browser_script',
    'frozen-rf-w067-browser-script',
    'gayax-web/scripts/rf-w067-inventory-action-continuity-browser.mjs',
    45_065,
    1_334,
    'a69ae60327e7cb6630a06aad69298cfd629868ed8a91c842c4035cd1a65e4943',
  ),
  pin(
    'w067_witness',
    'frozen-rf-w067-browser-witness',
    W067_WITNESS_SUPERSESSION.current.path,
    W067_WITNESS_SUPERSESSION.current.bytes,
    W067_WITNESS_SUPERSESSION.current.lines,
    W067_WITNESS_SUPERSESSION.current.sha256,
    { supersession: W067_WITNESS_SUPERSESSION },
  ),
  pin(
    'w061_report',
    'frozen-rf-w061-regression-report',
    'Gayax逆向知识库/06-分析轮次/2026-12-20-165-RF-W061-背包消耗品与装备丢弃真实交互回归修复.md',
    9_382,
    135,
    '52a5618c2f4aadaa9fbfeabeadc71e1b7ff0a7c27fcb6d9416e93b43283254e4',
  ),
  pin(
    'web_item_use',
    'current-web-item-use-planner',
    'gayax-web/src/item-use.js',
    9_091,
    321,
    'ce288b3aeac860fb2d3afa1562499436c234f40168ae14f4cd16c824c6ac20ce',
  ),
  pin(
    'web_realtime',
    'current-web-realtime-runtime',
    'gayax-web/src/realtime.js',
    152_520,
    4_849,
    '1a5fe234a438ca81a0afe89756fdbf955b6c11e1bc6956111f006d6d2f38af0d',
  ),
  pin(
    'web_server',
    'current-web-http-server',
    'gayax-web/src/server.js',
    70_842,
    2_216,
    '6bcc59000e789daf0f6febb32e10416602d9bebc0bf22038a1712aafb6b251e7',
  ),
  pin(
    'web_db',
    'current-web-sqlite-store',
    'gayax-web/src/db.js',
    51_067,
    1_613,
    '598c71b45ff4ebd8d9c8ee7026535d1f253b7a3b374dd4cbae34b619f58e0572',
  ),
  pin(
    'web_item_card',
    'current-web-unified-item-card',
    'gayax-web/public/item-card.js',
    30_203,
    962,
    'c324d7d7372544840716780501c0cd0051a82a07b376990adb90a157196ef856',
  ),
  pin(
    'web_game_app',
    'current-web-game-client',
    'gayax-web/public/game-app.js',
    299_341,
    9_140,
    '459d2ad1c670985f57322058e4a92f23de1ebe30c8d57b2d5df6beb0d9e7ff21',
  ),
]);

export function resolveInputPath(inputPin, rootDirectory = REPO_ROOT) {
  if (inputPin.id === 'zoned') {
    return path.join(
      os.tmpdir(),
      'gayax-re',
      'server',
      'home',
      'game',
      'newworld',
      'zoned',
      'zoned',
    );
  }
  return path.join(rootDirectory, ...inputPin.path.split('/'));
}

export function verifyPinnedBuffer(inputPin, buffer) {
  const identity = {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
  if (
    identity.bytes !== inputPin.bytes
    || identity.lines !== inputPin.lines
    || identity.sha256 !== inputPin.sha256
  ) {
    throw new E188Error(
      'input-pin-mismatch',
      `${inputPin.id}: expected ${JSON.stringify({
        bytes: inputPin.bytes,
        lines: inputPin.lines,
        sha256: inputPin.sha256,
      })} got ${JSON.stringify(identity)}`,
    );
  }
  if (inputPin.id === 'w067_witness') {
    verifyCanonicalW067WitnessStorage(buffer);
  }
  return identity;
}

export function verifyCanonicalW067WitnessStorage(buffer) {
  let parsed;
  const text = buffer.toString('utf8');
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new E188Error(
      'witness-canonical-json-invalid',
      error instanceof Error ? error.message : String(error),
    );
  }
  const canonicalBuffer = Buffer.from(JSON.stringify(parsed), 'utf8');
  if (!buffer.equals(canonicalBuffer)) {
    throw new E188Error(
      'witness-canonical-minified-mismatch',
      `expected ${canonicalBuffer.length} canonical bytes`,
    );
  }
  const reconstructed = Buffer.from(
    `${JSON.stringify(parsed, null, 2)}\n`,
    'utf8',
  );
  const expected = W067_WITNESS_SUPERSESSION.current.reconstructsOriginal;
  const actual = {
    bytes: reconstructed.length,
    lines: countLines(reconstructed),
    sha256: sha256(reconstructed),
  };
  if (
    actual.bytes !== expected.bytes
    || actual.lines !== expected.lines
    || actual.sha256 !== expected.sha256
  ) {
    throw new E188Error(
      'witness-original-reconstruction-mismatch',
      `expected ${JSON.stringify({
        bytes: expected.bytes,
        lines: expected.lines,
        sha256: expected.sha256,
      })} got ${JSON.stringify(actual)}`,
    );
  }
  return actual;
}

export function verifyPinnedFiles(rootDirectory = REPO_ROOT) {
  return INPUT_PINS.map((inputPin) => {
    const resolved = resolveInputPath(inputPin, rootDirectory);
    let stat;
    try {
      stat = fs.lstatSync(resolved);
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        throw new E188Error(
          'input-missing',
          `${inputPin.id}: ${resolved}: ENOENT`,
        );
      }
      throw error;
    }
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new E188Error(
        'input-not-regular-file',
        `${inputPin.id}: ${resolved}`,
      );
    }
    return {
      ...inputPin,
      ...verifyPinnedBuffer(inputPin, fs.readFileSync(resolved)),
      matched: true,
    };
  });
}

function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const buffers = new Map();
  const entries = [];
  for (const inputPin of INPUT_PINS) {
    const resolved = resolveInputPath(inputPin, rootDirectory);
    let stat;
    try {
      stat = fs.lstatSync(resolved);
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        throw new E188Error(
          'input-missing',
          `${inputPin.id}: ${resolved}: ENOENT`,
        );
      }
      throw error;
    }
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new E188Error(
        'input-not-regular-file',
        `${inputPin.id}: ${resolved}`,
      );
    }
    const buffer = fs.readFileSync(resolved);
    const identity = verifyPinnedBuffer(inputPin, buffer);
    buffers.set(inputPin.id, buffer);
    entries.push({ ...inputPin, ...identity, matched: true });
  }
  return { buffers, entries };
}

export function parsePe32Image(buffer, label = 'client-pe32') {
  if (buffer.length < 0x40 || buffer.readUInt16LE(0) !== 0x5a4d) {
    throw new E188Error('pe-header-invalid', `${label}: missing MZ header`);
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (
    peOffset + 24 > buffer.length
    || buffer.subarray(peOffset, peOffset + 4).toString('latin1') !== 'PE\0\0'
  ) {
    throw new E188Error('pe-header-invalid', `${label}: missing PE signature`);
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
    sections.push({
      name: buffer
        .subarray(base, base + 8)
        .toString('latin1')
        .replace(/\0.*$/u, ''),
      virtualSize: buffer.readUInt32LE(base + 8),
      virtualAddress: buffer.readUInt32LE(base + 12),
      rawSize: buffer.readUInt32LE(base + 16),
      rawOffset: buffer.readUInt32LE(base + 20),
      characteristics: buffer.readUInt32LE(base + 36),
    });
  }
  function mapVirtual(address, byteLength) {
    const relative = address - imageBase;
    const section = sections.find((candidate) => (
      relative >= candidate.virtualAddress
      && relative + byteLength <= candidate.virtualAddress + candidate.rawSize
    ));
    if (!section) {
      throw new E188Error(
        'pe-range-unmapped',
        `${label}: 0x${address.toString(16)} + ${byteLength}`,
      );
    }
    return section.rawOffset + relative - section.virtualAddress;
  }
  return {
    buffer,
    imageBase,
    machine,
    peOffset,
    sectionCount,
    optionalMagic,
    sections,
    readVirtual(address, byteLength) {
      const offset = mapVirtual(address, byteLength);
      return buffer.subarray(offset, offset + byteLength);
    },
  };
}

export function parseElf32Image(buffer, label = 'zoned-elf32') {
  if (
    buffer.length < 52
    || buffer.readUInt32BE(0) !== 0x7f454c46
    || buffer[4] !== 1
    || buffer[5] !== 1
  ) {
    throw new E188Error('elf-header-invalid', `${label}: not ELF32 little-endian`);
  }
  const machine = buffer.readUInt16LE(18);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const base = programHeaderOffset + index * programHeaderEntrySize;
    if (buffer.readUInt32LE(base) !== 1) continue;
    segments.push({
      offset: buffer.readUInt32LE(base + 4),
      virtualAddress: buffer.readUInt32LE(base + 8),
      fileSize: buffer.readUInt32LE(base + 16),
      memorySize: buffer.readUInt32LE(base + 20),
    });
  }
  return {
    buffer,
    machine,
    programHeaderOffset,
    programHeaderEntrySize,
    programHeaderCount,
    segments,
    readVirtual(address, byteLength) {
      const segment = segments.find((candidate) => (
        address >= candidate.virtualAddress
        && address + byteLength <= candidate.virtualAddress + candidate.fileSize
      ));
      if (!segment) {
        throw new E188Error(
          'elf-range-unmapped',
          `${label}: 0x${address.toString(16)} + ${byteLength}`,
        );
      }
      const offset = segment.offset + address - segment.virtualAddress;
      return buffer.subarray(offset, offset + byteLength);
    },
  };
}

const hex32 = (value) => `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`;

export const CLIENT_SPAN_SPECS = Object.freeze([
  Object.freeze({
    id: 'item_cast_event_case',
    name: 'item_cast_event_case',
    address: 0x0047d0f3,
    bytes: 336,
    sha256: '2d52fd7a2b85926e1a92fc2ade9b310870c074442978c7cfb43e523b94a0ee0d',
    role: 'event/hotkey case that calls the 0x8335 builder; inventory UI producer remains open',
  }),
  Object.freeze({
    id: 'item_cast_builder',
    name: 'item_cast_packet_builder',
    address: 0x004536e0,
    bytes: 101,
    sha256: 'a9d98105b0ed9be452ab2b3abb0f9dfc05f239689a27827830c720613cd214b3',
    role: 'client wire builder for 0x8335 with magic 0xb38c, declared length 8 and wire length 12',
  }),
  Object.freeze({
    id: 'use_item_builder',
    name: 'useItem_805e',
    address: 0x00452eb0,
    bytes: 115,
    sha256: '889b762f6d938b8cef63da195e36cdb715c9a9d577120e4d30b26cace59e1595',
    role: 'client wire builder for 0x805e with magic 0xb38c, declared length 10 and wire length 14',
  }),
  Object.freeze({
    id: 'take_held_builder',
    name: 'TakeHeld_builder_8030',
    address: 0x00450c50,
    bytes: 113,
    sha256: '93fc92ce0e251c04ebf36be7d50d27d6049da357a0f50e71ac189e4d05039c66',
    role: 'client wire builder for 0x8030 TakeHeld',
  }),
  Object.freeze({
    id: 'drop_held_builder',
    name: 'DropHeld_builder_8029',
    address: 0x00450cd0,
    bytes: 95,
    sha256: 'c9ed42efa601025cebd401e2937870e40eb7433ee451deaaa659d6e026d1534c',
    role: 'client wire builder for 0x8029 DropHeld',
  }),
  Object.freeze({
    id: 'destroy_held_builder',
    name: 'DestroyHeld_builder_802f',
    address: 0x00452320,
    bytes: 96,
    sha256: 'd14796044cac44d5d25df971da25904d02552b8a8d990c8544e6890c0630feed',
    role: 'client wire builder for 0x802f DestroyHeld',
  }),
  Object.freeze({
    id: 'pick_item_builder',
    name: 'PickItem_builder_8013',
    address: 0x00450bd0,
    bytes: 115,
    sha256: '5071882eba0f498c5d55e3b1c94b9db610785c4e1ec91e14c04aae64337640ae',
    role: 'related client wire builder for 0x8013 PickItem',
  }),
]);

export const CLIENT_CALL_SPECS = Object.freeze([
  Object.freeze({
    id: 'event_case_to_item_cast_builder',
    site: 0x0047d239,
    target: 0x004536e0,
    bytes: 'e8a264fdff',
  }),
  Object.freeze({
    id: 'item_use_caller_to_use_item_builder',
    site: 0x0047cebb,
    target: 0x00452eb0,
    bytes: 'e8f05ffdff',
  }),
  Object.freeze({
    id: 'take_call_a',
    site: 0x00479cd3,
    target: 0x00450c50,
    bytes: 'e8786ffdff',
  }),
  Object.freeze({
    id: 'take_call_b',
    site: 0x0047c5e7,
    target: 0x00450c50,
    bytes: 'e86446fdff',
  }),
  Object.freeze({
    id: 'destroy_call',
    site: 0x0048308f,
    target: 0x00452320,
    bytes: 'e88cf2fcff',
  }),
  Object.freeze({
    id: 'drop_call',
    site: 0x00483426,
    target: 0x00450cd0,
    bytes: 'e8a5d8fcff',
  }),
  Object.freeze({
    id: 'pick_call',
    site: 0x004833b8,
    target: 0x00450bd0,
    bytes: 'e813d8fcff',
  }),
]);

export const ELF_SPAN_SPECS = Object.freeze([
  Object.freeze({
    id: 'DoUpItemCast',
    address: 0x080a3f1c,
    bytes: 2360,
    sha256: 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2',
  }),
  Object.freeze({
    id: 'player_item_cast_success_ended',
    address: 0x080a27ec,
    bytes: 462,
    sha256: 'c982162bd4468cb38e65266c661e21b80afc5d2a01074eee5ae163c2b7097147',
  }),
  Object.freeze({
    id: 'DoUpUseItem',
    address: 0x08098370,
    bytes: 410,
    sha256: '9d32ecf736f0046378a3d37e889888aa7b363880dc2e1a7d5b45b2579a2b628d',
  }),
  Object.freeze({
    id: 'process_artbook_scribe',
    address: 0x08097fec,
    bytes: 631,
    sha256: '305be2bfe669b1af2593599cd86d7b03433a89930d0f8d64aa3cbbddeb6a9feb',
  }),
  Object.freeze({
    id: 'process_dye_hair',
    address: 0x08098264,
    bytes: 265,
    sha256: '311559ac82dcd23796d5e5895d9ce09cd1cb7abd2532d51431417df7d2a5f827',
  }),
  Object.freeze({
    id: 'DoUpDropHeld',
    address: 0x080cd2c4,
    bytes: 217,
    sha256: '43587a09a174ed437d0cd2065f0897be0d4557c03c14feab660befb7d571dc79',
  }),
  Object.freeze({
    id: 'drop_helditem_announce',
    address: 0x080cd0d4,
    bytes: 496,
    sha256: '8e72e75c3b6528cc7d6f9e1da1b8a2b9624c81bfefd1e42457524924d3807dae',
  }),
  Object.freeze({
    id: 'DoUpDestroyHeld',
    address: 0x080cd8e4,
    bytes: 369,
    sha256: 'f43c1e46eae0f9b7f323d1e3d93d157c3592b3dc45ade71dfd46ac46c4c72c5e',
  }),
  Object.freeze({
    id: 'DoUpTakeHeld',
    address: 0x080cdb8c,
    bytes: 1032,
    sha256: 'f381f01a42e07ea244ad96646bb855f35505f03a83d1c57f76deeaa1ae3ab5d0',
  }),
  Object.freeze({
    id: 'check_slot_item_attribute',
    address: 0x08096958,
    bytes: 1059,
    sha256: '9bc455165289777d6855d87964c815d9dc4255e877a784b18f21374b164c95a9',
  }),
  Object.freeze({
    id: 'get_slot_pointer',
    address: 0x08096608,
    bytes: 683,
    sha256: '6cbd06e6430c86fb68a1e4bfa78d55b995b82a1b465638044d54778968dcfd86',
  }),
  Object.freeze({
    id: 'del_item_by_slottypeno',
    address: 0x081165ec,
    bytes: 1427,
    sha256: '3080d72822e4a67960dc0a83923294d9be4994c58543b0d2627b4a5b2d85e5e3',
  }),
  Object.freeze({
    id: 'db_log',
    address: 0x08119a9c,
    bytes: 195,
    sha256: 'a2cc03e8484a3e9f85d0680ad2f1595dbc338524c4ec101294a2ccb67b7e64a4',
  }),
  Object.freeze({
    id: 'request_save_player_item',
    address: 0x0807d4d0,
    bytes: 62,
    sha256: '2343787bafae57e361d2218c64e0b8eb714be3c1d1ea0ff86606ccb3f50db1e3',
  }),
  Object.freeze({
    id: 'is_valid_slotno',
    address: 0x080cda58,
    bytes: 307,
    sha256: '3f2c701f6305101c56e27c8bd34890c8101203128a69ef1b192974ffae6565ea',
  }),
]);

export const ELF_CALL_SPECS = Object.freeze([
  Object.freeze({ id: 'drop_find_spawn', site: 0x080cd2da, target: 0x08088454, bytes: 'e875b1fbff' }),
  Object.freeze({ id: 'drop_helper', site: 0x080cd371, target: 0x080cd0d4, bytes: 'e85efdffff' }),
  Object.freeze({ id: 'drop_save_item', site: 0x080cd393, target: 0x0807d4d0, bytes: 'e83801fbff' }),
  Object.freeze({ id: 'drop_attribute_check', site: 0x080cd179, target: 0x08096958, bytes: 'e8da97fcff' }),
  Object.freeze({ id: 'drop_msg_no_arg', site: 0x080cd195, target: 0x080df534, bytes: 'e89a230100' }),
  Object.freeze({ id: 'drop_make_spawn_item', site: 0x080cd208, target: 0x0808a8e8, bytes: 'e8dbd6fbff' }),
  Object.freeze({ id: 'drop_downlink', site: 0x080cd26e, target: 0x080d0018, bytes: 'e8a52d0000' }),
  Object.freeze({ id: 'drop_db_log', site: 0x080cd288, target: 0x08119a9c, bytes: 'e80fc80400' }),
  Object.freeze({ id: 'destroy_find_session_spawn', site: 0x080cd8f5, target: 0x0808858c, bytes: 'e892acfbff' }),
  Object.freeze({ id: 'destroy_db_log', site: 0x080cd9e6, target: 0x08119a9c, bytes: 'e8b1c00400' }),
  Object.freeze({ id: 'destroy_delete_item', site: 0x080cd9f8, target: 0x081165ec, bytes: 'e8ef8b0400' }),
  Object.freeze({ id: 'destroy_downlink', site: 0x080cda25, target: 0x080d00a8, bytes: 'e87e260000' }),
  Object.freeze({ id: 'destroy_save_item', site: 0x080cda33, target: 0x0807d4d0, bytes: 'e898fafaff' }),
  Object.freeze({ id: 'take_validate_slot', site: 0x080cdba9, target: 0x080cda58, bytes: 'e8aafeffff' }),
  Object.freeze({ id: 'take_find_session_spawn', site: 0x080cdbe6, target: 0x0808858c, bytes: 'e8a1a9fbff' }),
  Object.freeze({ id: 'take_auto_helper', site: 0x080cdcf7, target: 0x080cdf94, bytes: 'e898020000' }),
  Object.freeze({ id: 'take_auto_save', site: 0x080cdd05, target: 0x0807d4d0, bytes: 'e8c6f7faff' }),
  Object.freeze({ id: 'take_equip_helper', site: 0x080cdd8e, target: 0x080ce1b8, bytes: 'e825040000' }),
  Object.freeze({ id: 'take_equip_save', site: 0x080cdd9c, target: 0x0807d4d0, bytes: 'e82ff7faff' }),
  Object.freeze({ id: 'take_bslot_helper', site: 0x080cdee7, target: 0x080f6cdc, bytes: 'e8f08d0200' }),
  Object.freeze({ id: 'take_bslot_save', site: 0x080cdef5, target: 0x0807d4d0, bytes: 'e8d6f5faff' }),
]);

export function resolveCallTarget(bytesHex, site) {
  const buffer = Buffer.from(bytesHex, 'hex');
  if (buffer.length !== 5 || buffer[0] !== 0xe8) return null;
  return ((site + 5 + buffer.readInt32LE(1)) >>> 0);
}

export const CLIENT_INTERNAL_ANCHOR_SPECS = Object.freeze([
  Object.freeze({ id: 'item_cast_magic', address: 0x004536e0, bytes: '66c74424048cb3' }),
  Object.freeze({ id: 'item_cast_declared_length', address: 0x004536e0, bytes: '66c74424060800' }),
  Object.freeze({ id: 'item_cast_opcode', address: 0x004536e0, bytes: '66c74424083583' }),
  Object.freeze({ id: 'item_cast_category_write', address: 0x004536e0, bytes: '8844240c' }),
  Object.freeze({ id: 'item_cast_slot_write', address: 0x004536e0, bytes: '66894c240e' }),
  Object.freeze({ id: 'use_item_magic', address: 0x00452eb0, bytes: '66c74424048cb3' }),
  Object.freeze({ id: 'use_item_declared_length', address: 0x00452eb0, bytes: '66c74424060a00' }),
  Object.freeze({ id: 'use_item_opcode', address: 0x00452eb0, bytes: '66c74424085e80' }),
  Object.freeze({ id: 'take_opcode', address: 0x00450c50, bytes: '66c74424083080' }),
  Object.freeze({ id: 'drop_opcode', address: 0x00450cd0, bytes: '66c74424082980' }),
  Object.freeze({ id: 'destroy_opcode', address: 0x00452320, bytes: '66c74424082f80' }),
  Object.freeze({ id: 'pick_opcode', address: 0x00450bd0, bytes: '66c74424081380' }),
]);

export function collectBinaryAnchors(buffers) {
  const clientBuffer = buffers.get('client');
  const zonedBuffer = buffers.get('zoned');
  const pe = parsePe32Image(clientBuffer);
  const elf = parseElf32Image(zonedBuffer);
  if (
    pe.machine !== 0x014c
    || pe.optionalMagic !== 0x010b
    || elf.machine !== 3
  ) {
    throw new E188Error(
      'binary-format-mismatch',
      `PE machine=${pe.machine} magic=${pe.optionalMagic}; ELF machine=${elf.machine}`,
    );
  }
  const clientSpans = CLIENT_SPAN_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.bytes);
    const actual = sha256(bytes);
    return {
      ...spec,
      address: hex32(spec.address),
      actualSha256: actual,
      matched: actual === spec.sha256,
    };
  });
  const clientCalls = CLIENT_CALL_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.site, 5);
    const actualHex = bytes.toString('hex');
    const actualTarget = resolveCallTarget(actualHex, spec.site);
    return {
      ...spec,
      site: hex32(spec.site),
      target: hex32(spec.target),
      actualBytes: actualHex,
      actualTarget: actualTarget === null ? null : hex32(actualTarget),
      matched: actualHex === spec.bytes && actualTarget === spec.target,
    };
  });
  const clientInternalAnchors = CLIENT_INTERNAL_ANCHOR_SPECS.map((spec) => {
    const span = CLIENT_SPAN_SPECS.find((entry) => entry.address === spec.address);
    if (!span) {
      throw new E188Error('client-anchor-span-missing', hex32(spec.address));
    }
    const bytes = pe.readVirtual(span.address, span.bytes);
    const needle = Buffer.from(spec.bytes, 'hex');
    const offsets = [];
    let cursor = 0;
    while (cursor <= bytes.length - needle.length) {
      const found = bytes.indexOf(needle, cursor);
      if (found < 0) break;
      offsets.push(found);
      cursor = found + 1;
    }
    return {
      ...spec,
      address: hex32(spec.address),
      offsets,
      occurrences: offsets.length,
      matched: offsets.length > 0,
    };
  });
  const elfSpans = ELF_SPAN_SPECS.map((spec) => {
    const bytes = elf.readVirtual(spec.address, spec.bytes);
    const actual = sha256(bytes);
    return {
      ...spec,
      address: hex32(spec.address),
      actualSha256: actual,
      matched: actual === spec.sha256,
    };
  });
  const elfCalls = ELF_CALL_SPECS.map((spec) => {
    const bytes = elf.readVirtual(spec.site, 5);
    const actualHex = bytes.toString('hex');
    const actualTarget = resolveCallTarget(actualHex, spec.site);
    return {
      ...spec,
      site: hex32(spec.site),
      target: hex32(spec.target),
      actualBytes: actualHex,
      actualTarget: actualTarget === null ? null : hex32(actualTarget),
      matched: actualHex === spec.bytes && actualTarget === spec.target,
    };
  });
  const failed = [
    ...clientSpans.filter((entry) => !entry.matched).map((entry) => `client-span:${entry.id}`),
    ...clientCalls.filter((entry) => !entry.matched).map((entry) => `client-call:${entry.id}`),
    ...clientInternalAnchors.filter((entry) => !entry.matched)
      .map((entry) => `client-anchor:${entry.id}`),
    ...elfSpans.filter((entry) => !entry.matched).map((entry) => `elf-span:${entry.id}`),
    ...elfCalls.filter((entry) => !entry.matched).map((entry) => `elf-call:${entry.id}`),
  ];
  if (failed.length > 0) {
    throw new E188Error('binary-anchor-mismatch', JSON.stringify(failed));
  }
  return {
    client: {
      format: 'PE32 little-endian i386',
      imageBase: hex32(pe.imageBase),
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      sectionCount: pe.sectionCount,
      spans: clientSpans,
      calls: clientCalls,
      internalAnchors: clientInternalAnchors,
    },
    zoned: {
      format: 'ELF32 little-endian ET_EXEC EM_386',
      machine: elf.machine,
      programHeaderCount: elf.programHeaderCount,
      spans: elfSpans,
      calls: elfCalls,
    },
  };
}

function parsePinnedJson(buffers, pinId) {
  const buffer = buffers.get(pinId);
  if (!buffer) throw new E188Error('missing-pinned-json', pinId);
  return JSON.parse(buffer.toString('utf8'));
}

function verifyManifestFileMap({ id, manifest, buffers, idByFileName }) {
  const files = manifest?.outputs ?? manifest?.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) {
    throw new E188Error('upstream-manifest-shape', id);
  }
  const checked = [];
  for (const [fileName, identity] of Object.entries(files)) {
    const pinId = idByFileName[fileName];
    const buffer = buffers.get(pinId);
    if (!buffer) throw new E188Error('upstream-manifest-pin-missing', `${id}:${fileName}`);
    const actual = {
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
    };
    const matched = actual.bytes === identity.bytes
      && actual.lines === identity.lines
      && actual.sha256 === identity.sha256;
    checked.push({ fileName, pinId, matched, ...actual });
  }
  if (checked.length !== 4 || checked.some((entry) => !entry.matched)) {
    throw new E188Error('upstream-manifest-mismatch', `${id}:${JSON.stringify(checked)}`);
  }
  return {
    id,
    manifestPath: manifest?.outputs ? 'outputs-map' : 'files-map',
    checked: checked.length,
    matched: checked.filter((entry) => entry.matched).length,
    files: checked,
  };
}

export function collectUpstreamEvidence(buffers) {
  const documents = {
    e106Contracts: parsePinnedJson(buffers, 'e106_contracts'),
    e106Residuals: parsePinnedJson(buffers, 'e106_residuals'),
    e106Manifest: parsePinnedJson(buffers, 'e106_manifest'),
    e170Contract: parsePinnedJson(buffers, 'e170_contract'),
    e170Residuals: parsePinnedJson(buffers, 'e170_residuals'),
    e170Manifest: parsePinnedJson(buffers, 'e170_manifest'),
    e174Contract: parsePinnedJson(buffers, 'e174_contract'),
    e174Residuals: parsePinnedJson(buffers, 'e174_residuals'),
    e174Manifest: parsePinnedJson(buffers, 'e174_manifest'),
    e178Contract: parsePinnedJson(buffers, 'e178_contract'),
    e178Residuals: parsePinnedJson(buffers, 'e178_residuals'),
    e178Manifest: parsePinnedJson(buffers, 'e178_manifest'),
  };
  const e170Manifest = verifyManifestFileMap({
    id: 'E170',
    manifest: documents.e170Manifest,
    buffers,
    idByFileName: {
      'contract.json': 'e170_contract',
      'evidence.json': 'e170_evidence',
      'residuals.json': 'e170_residuals',
      'schema.json': 'e170_schema',
    },
  });
  const e174Manifest = verifyManifestFileMap({
    id: 'E174',
    manifest: documents.e174Manifest,
    buffers,
    idByFileName: {
      'contract.json': 'e174_contract',
      'evidence.json': 'e174_evidence',
      'residuals.json': 'e174_residuals',
      'schema.json': 'e174_schema',
    },
  });
  const e178Manifest = verifyManifestFileMap({
    id: 'E178',
    manifest: documents.e178Manifest,
    buffers,
    idByFileName: {
      'contract.json': 'e178_contract',
      'evidence.json': 'e178_evidence',
      'residuals.json': 'e178_residuals',
      'schema.json': 'e178_schema',
    },
  });
  const e106Map = {
    'contracts.json': ['contracts', 'e106_contracts'],
    'residuals.json': ['residuals', 'e106_residuals'],
    'evidence.json': ['evidence', 'e106_evidence'],
    'schema.json': ['schema', 'e106_schema'],
  };
  const e106Files = Object.entries(e106Map).map(([fileName, [field, pinId]]) => {
    const identity = documents.e106Manifest[field];
    const buffer = buffers.get(pinId);
    const actual = {
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
    };
    const matched = identity?.bytes === actual.bytes
      && identity?.lines === actual.lines
      && identity?.sha256 === actual.sha256;
    return { fileName, pinId, matched, ...actual };
  });
  if (e106Files.length !== 4 || e106Files.some((entry) => !entry.matched)) {
    throw new E188Error('upstream-manifest-mismatch', `E106:${JSON.stringify(e106Files)}`);
  }
  const e106Manifest = {
    id: 'E106',
    manifestPath: 'field-map',
    checked: 4,
    matched: 4,
    files: e106Files,
  };
  const upstreamCrossChecks = [
    {
      id: 'E106',
      contracts: documents.e106Contracts,
      residualCount: documents.e106Residuals.residuals.length,
      residualOpenCount: documents.e106Residuals.residuals
        .filter((row) => row.grade !== 'closed').length,
      residualIds: documents.e106Residuals.residuals.map((row) => row.id),
      manifestCheck: e106Manifest,
    },
    {
      id: 'E170',
      contracts: documents.e170Contract,
      residualCount: documents.e170Residuals.residuals.length,
      residualOpenCount: documents.e170Residuals.residuals
        .filter((row) => row.status === 'open').length,
      residualIds: documents.e170Residuals.residuals.map((row) => row.id),
      manifestCheck: e170Manifest,
    },
    {
      id: 'E174',
      contracts: documents.e174Contract,
      residualCount: documents.e174Residuals.residuals.length,
      residualOpenCount: documents.e174Residuals.residuals
        .filter((row) => row.status === 'open').length,
      residualIds: documents.e174Residuals.residuals.map((row) => row.id),
      manifestCheck: e174Manifest,
    },
    {
      id: 'E178',
      contracts: documents.e178Contract,
      residualCount: documents.e178Residuals.residuals.length,
      residualOpenCount: documents.e178Residuals.residuals
        .filter((row) => row.status === 'open').length,
      residualIds: documents.e178Residuals.residuals.map((row) => row.id),
      manifestCheck: e178Manifest,
    },
  ].map((row) => {
    const { contracts, ...summary } = row;
    return { ...summary, contracts };
  });
  const e170 = documents.e170Contract;
  const e174 = documents.e174Contract;
  const e178 = documents.e178Contract;
  const facts = {
    E106: {
      residualCount: documents.e106Residuals.residuals.length,
      openResidualCount: documents.e106Residuals.residuals.length,
      transportHeaderBytes: documents.e106Contracts.transportConventions.commonHeaderBytes,
      wireFormula: documents.e106Contracts.transportConventions.wireBytesFormula,
      payloadFormula: documents.e106Contracts.transportConventions.payloadBytesFormula,
      handlerKeys: Object.keys(documents.e106Contracts.handlers),
      useItemOpcode: documents.e106Contracts.handlers.useItem_805e.upstreamOpcode,
      dropOpcode: documents.e106Contracts.handlers.dropHeld_8029.upstreamOpcode,
    },
    E170: {
      residualCount: documents.e170Residuals.residuals.length,
      openResidualCount: documents.e170Residuals.residuals.length,
      itemRows: e170.dataTables.item.activeRows,
      artRows: e170.dataTables.art.activeRows,
      targetItemRows: e170.dataTables.item.observedTargetRows,
      targetArtRows: e170.dataTables.art.observedTargetRows,
      runtimeProcCategory: e170.tableNormalization.procCategory,
      scrollCategory9: e170.consumptionStateMachine.scrollCategory9,
      nonScrollCategory13: e170.consumptionStateMachine.nonScrollCategory13,
      unlimitedSentinel: e170.consumptionStateMachine.unlimitedSentinel,
      downstreamOrder: e170.consumptionStateMachine.downstreamOrder,
      targetGroups: e170.effectDispatchAndGates.targetGroups,
      assertions: documents.e170Manifest.evidenceSummary.assertionsPassed,
    },
    E174: {
      residualCount: documents.e174Residuals.residuals.length,
      openResidualCount: documents.e174Residuals.residuals
        .filter((row) => row.status === 'open').length,
      itemRows: e174.itemCensus.geometry.rowCount,
      noDropRows: e174.itemCensus.noDropRows,
      noDropByCategory: e174.itemCensus.noDropByCategory,
      featureRows: e174.itemCensus.featureRows,
      attributes: e174.itemCensus.attributeCounts,
      dropGates: e174.dropContract.spawnGate,
      destroyGates: e174.destroyContract.spawnGate,
      dropNoDropCheck: e174.dropContract.helper.noDropCheck,
      destroyNoDropCheck: e174.destroyContract.noDropContract,
      dropAudit: e174.persistenceAndAudit.dbLog.drop,
      destroyAudit: e174.persistenceAndAudit.dbLog.destroy,
      saveRequest: e174.persistenceAndAudit.requestSavePlayerItem,
      takeNormalization: e174.takeContract.normalization,
      takeDispatch: e174.takeContract.helperDispatch,
      takeTailSaveSites: e174.takeContract.tailSaveSites,
      takeTradeTail: e174.takeContract.tradeTail,
      checkSlotItemAttribute: e174.slotAndAttributeContract.checkSlotItemAttribute,
      packetCases: e174.modelSummary.packetCases,
      assertions: documents.e174Manifest.evidenceSummary.assertionsPassed,
      modelAssertions: documents.e174Manifest.evidenceSummary.modelAssertions,
    },
    E178: {
      residualCount: documents.e178Residuals.residuals.length,
      openResidualCount: documents.e178Residuals.residuals
        .filter((row) => row.status === 'open').length,
      targetItemCount: e178.scope.targetItems.length,
      targetArtCount: e178.scope.targetArts.length,
      excludedProcCategory4: e178.procCategory4Census.excluded,
      excludedFamilyCounts: e178.procCategory4Census.excludedFamilyCounts,
      procCategory4Total: e178.procCategory4Census.total,
      clientBuilder: e178.clientItemCastContract.builderSpan,
      dispatch: e178.clientItemCastContract.dispatch,
      assertions: documents.e178Manifest.evidenceSummary.assertionsPassed,
    },
  };
  return {
    documents,
    facts,
    upstreamManifestChecks: [e106Manifest, e170Manifest, e174Manifest, e178Manifest],
    upstreamCrossChecks: upstreamCrossChecks.map(({ contracts, ...row }) => row),
  };
}

const toUint16 = (value) => Number(value) & 0xffff;
const toInt16 = (value) => {
  const word = toUint16(value);
  return word >= 0x8000 ? word - 0x10000 : word;
};

export function encodeDropHeldPacket({
  spawnId = 0x1234,
  timecode = 0x3344,
} = {}) {
  const buffer = Buffer.alloc(10);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(6, 2);
  buffer.writeUInt16LE(0x8029, 4);
  buffer.writeUInt16LE(timecode, 6);
  buffer.writeUInt16LE(spawnId, 8);
  return buffer;
}

export function encodeDestroyHeldPacket({
  spawnId = 0x1234,
  timecode = 0x4455,
} = {}) {
  const buffer = Buffer.alloc(10);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(6, 2);
  buffer.writeUInt16LE(0x802f, 4);
  buffer.writeUInt16LE(timecode, 6);
  buffer.writeUInt16LE(spawnId, 8);
  return buffer;
}

export function encodeTakeHeldPacket({
  spawnId = 0x1234,
  slotType = 6,
  slotNo = 5,
  timecode = 0x2222,
} = {}) {
  const buffer = Buffer.alloc(12);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(8, 2);
  buffer.writeUInt16LE(0x8030, 4);
  buffer.writeUInt16LE(timecode, 6);
  buffer.writeUInt16LE(spawnId, 8);
  buffer.writeUInt8(slotType, 10);
  buffer.writeUInt8(slotNo, 11);
  return buffer;
}

export function encodeUseItemLayout({
  selectedOrSelfId = 0x1234,
  slotType = 6,
  gapByte = 0xaa,
  slotNo = 5,
  timecode = 0x2222,
} = {}) {
  const buffer = Buffer.alloc(14, 0);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(10, 2);
  buffer.writeUInt16LE(0x805e, 4);
  buffer.writeUInt16LE(timecode, 6);
  buffer.writeUInt16LE(selectedOrSelfId, 8);
  buffer.writeUInt8(slotType, 10);
  buffer.writeUInt8(gapByte, 11);
  buffer.writeUInt16LE(slotNo, 12);
  return buffer;
}

export function encodeItemCastLayout({
  packetCategory = 5,
  slot = 7,
  gapByte = 0xaa,
  timecode = 0x2222,
} = {}) {
  const buffer = Buffer.alloc(12, 0);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(8, 2);
  buffer.writeUInt16LE(0x8335, 4);
  buffer.writeUInt16LE(timecode, 6);
  buffer.writeUInt8(packetCategory, 8);
  buffer.writeUInt8(gapByte, 9);
  buffer.writeUInt16LE(slot, 10);
  return buffer;
}

export function modelItemProcGate({
  itemProcCategoryRaw,
  packetCategory,
}) {
  const raw = Number(itemProcCategoryRaw);
  const runtime = raw - 1;
  const packetAllowed = packetCategory >= 0 && packetCategory <= 7;
  let runtimeAllowed = true;
  let rule = 'none';
  if (runtime === 2) {
    runtimeAllowed = packetCategory === 5;
    rule = 'runtime-2-requires-packet-5';
  } else if (runtime === 3) {
    runtimeAllowed = packetCategory >= 5 && packetCategory <= 7;
    rule = 'runtime-3-requires-packet-5..7';
  }
  return {
    raw,
    runtime,
    packetCategory,
    packetAllowed,
    runtimeAllowed,
    allowed: packetAllowed && runtimeAllowed,
    rule,
  };
}

export function modelArtZoneGate({
  artZonetypeRaw,
  zoneType,
}) {
  if (![1, 2, 3].includes(artZonetypeRaw)) {
    throw new E188Error(
      'art-zone-type-invalid',
      `raw Art.zonetype must be 1, 2 or 3; got ${artZonetypeRaw}`,
    );
  }
  const runtime = artZonetypeRaw - 1;
  const bit0 = zoneType & 1;
  const allowed = runtime === 1
    ? bit0 !== 0
    : runtime === 2
      ? bit0 === 0
      : true;
  return {
    rawZonetype: artZonetypeRaw,
    runtimeZonetype: runtime,
    zoneType,
    zoneTypeBit0: bit0,
    allowed,
    badArt: allowed ? null : 0x17,
  };
}

export function modelItemConsumption({
  playerPresent = true,
  slotPresent = true,
  itemIdPresent = true,
  itemCategory,
  chargeRaw,
  stackCount = 1,
  packetCategory,
  slot = 0,
  shortcutIdentity = 0,
  hasSession = true,
} = {}) {
  const chargeWordBefore = toUint16(chargeRaw);
  const chargeSignedBefore = toInt16(chargeWordBefore);
  const stackBefore = toUint16(stackCount);
  const packet = Number(packetCategory);
  const slotNumber = Number(slot) & 0xff;
  const shortcut = toUint16(shortcutIdentity);
  if (!playerPresent || !slotPresent || !itemIdPresent) {
    return {
      returnValue: 0,
      handled: false,
      path: null,
      chargeBeforeWord: chargeWordBefore,
      chargeBeforeSigned: chargeSignedBefore,
      chargeAfterWord: chargeWordBefore,
      chargeAfterSigned: chargeSignedBefore,
      chargeChanged: false,
      stackBefore,
      stackAfter: stackBefore,
      recordCleared: false,
      shortcutIdentityBefore: shortcut,
      shortcutIdentityAfter: shortcut,
      notificationCategory: null,
      notificationState: null,
      slotAfter: slotNumber,
      slotForNotification: null,
      saved: false,
      saveRequested: false,
      effects: [],
    };
  }
  let path;
  let notificationCategory = null;
  let slotForNotification = null;
  let recordCleared = false;
  let stackAfter = stackBefore;
  let chargeWordAfter = chargeWordBefore;
  let chargeChanged = false;
  const effects = [];
  if (itemCategory === 9) {
    path = 'scroll';
    const mapping = { 5: 3, 6: 4, 7: 5 };
    if (!Object.hasOwn(mapping, packet)) {
      throw new E188Error(
        'scroll-packet-category-unmapped',
        String(packet),
      );
    }
    notificationCategory = mapping[packet];
    slotForNotification = packet === 6
      ? (slotNumber + 1) & 0xff
      : slotNumber;
    if (stackBefore === 1) {
      recordCleared = true;
      stackAfter = 0;
    } else {
      stackAfter = toUint16(stackBefore - 1);
    }
    if (hasSession) {
      effects.push('DoDeletePlayerItem');
      if (shortcut !== 0) {
        effects.push('set_and_send_change_shortcutlist_item');
      }
    }
  } else {
    path = 'non-scroll';
    if (chargeSignedBefore > 0) {
      chargeWordAfter = toUint16(chargeWordBefore - 1);
      chargeChanged = true;
      if (hasSession) effects.push('DoChangeItemCharge');
    }
  }
  const chargeSignedAfter = toInt16(chargeWordAfter);
  const saveRequested = chargeSignedAfter !== -1;
  if (saveRequested) effects.push('request_save_player_item');
  return {
    returnValue: 1,
    handled: true,
    path,
    chargeBeforeWord: chargeWordBefore,
    chargeBeforeSigned: chargeSignedBefore,
    chargeAfterWord: chargeWordAfter,
    chargeAfterSigned: chargeSignedAfter,
    chargeChanged,
    stackBefore,
    stackAfter,
    recordCleared,
    shortcutIdentityBefore: shortcut,
    shortcutIdentityAfter: recordCleared ? 0 : shortcut,
    notificationCategory,
    notificationState: recordCleared ? 0 : 1,
    slotAfter: recordCleared ? 0 : slotNumber,
    slotForNotification,
    saved: saveRequested,
    saveRequested,
    effects,
  };
}

export function modelDropStateGate({ spawnFlag = 0, state = 0, substate = 0 } = {}) {
  if ((spawnFlag & 0x200) !== 0) return { pass: false, reason: 'flag-0x200' };
  if ([4, 5, 6].includes(state)) return { pass: false, reason: 'state-4/5/6' };
  if (state === 2 && [1, 5, 9, 13].includes(substate)) {
    return { pass: false, reason: 'state2-substate-1/5/9/13' };
  }
  return { pass: true, reason: null };
}

export function modelDestroyStateGate({ spawnFlag = 0, state = 0, substate = 0 } = {}) {
  if ((spawnFlag & 0x200) !== 0) return { pass: false, reason: 'flag-0x200' };
  if ([4, 5, 6].includes(state)) return { pass: false, reason: 'state-4/5/6' };
  if (state === 2 && [1, 5, 9].includes(substate)) {
    return { pass: false, reason: 'state2-substate-1/5/9' };
  }
  return { pass: true, reason: null };
}

export function modelNoDropDecision(attributeResult) {
  return {
    attributeResult,
    rejected: attributeResult === 1,
    sentMessage: attributeResult === 1 ? { opcode: 0xc7, args: [0x82, 0x10] } : null,
  };
}

export function normalizeSlotNo(slotType, slotNo) {
  const limits = {
    2: [0, 255],
    3: [0, 11],
    4: [0, 119],
    5: [0, 31],
    6: [0, 8],
    7: [0, 79],
    8: [0, 7],
    9: [0, 7],
    13: [0, 1],
    14: [0, 7],
  };
  const limit = limits[slotType];
  if (!limit || !Number.isInteger(slotNo) || slotNo < limit[0] || slotNo > limit[1]) {
    return { valid: false, slotType, rawSlotNo: slotNo, normalizedSlotNo: null };
  }
  return {
    valid: true,
    slotType,
    rawSlotNo: slotNo,
    normalizedSlotNo: slotType === 6 && slotNo !== 0 ? slotNo - 1 : slotNo,
  };
}

export function buildModelFixtures() {
  const dropPacket = encodeDropHeldPacket({ spawnId: 0x1234, timecode: 0x3344 });
  const destroyPacket = encodeDestroyHeldPacket({ spawnId: 0x1234, timecode: 0x4455 });
  const takePacket = encodeTakeHeldPacket({
    spawnId: 0x1234,
    slotType: 6,
    slotNo: 5,
    timecode: 0x2222,
  });
  return {
    packetFixtures: {
      drop: { bytes: dropPacket.length, hex: dropPacket.toString('hex') },
      destroy: { bytes: destroyPacket.length, hex: destroyPacket.toString('hex') },
      take: { bytes: takePacket.length, hex: takePacket.toString('hex') },
      itemCastLayout: {
        bytes: 12,
        packetCategoryOffset: 8,
        unresolvedGapOffset: 9,
        slotOffset: 10,
        fixtureHex: encodeItemCastLayout().toString('hex'),
      },
      useItemLayout: {
        bytes: 14,
        selectedOrSelfIdOffset: 8,
        slotTypeOffset: 10,
        unwrittenGapOffset: 11,
        slotNoOffset: 12,
        fixtureHex: encodeUseItemLayout().toString('hex'),
      },
    },
    gates: {
      proc3Category4: modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 4 }),
      proc3Category5: modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 5 }),
      proc3Category6: modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 6 }),
      proc3Category7: modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 7 }),
      proc3Category8: modelItemProcGate({ itemProcCategoryRaw: 4, packetCategory: 8 }),
      proc2Category5: modelItemProcGate({ itemProcCategoryRaw: 3, packetCategory: 5 }),
      proc2Category6: modelItemProcGate({ itemProcCategoryRaw: 3, packetCategory: 6 }),
      artZoneRuntime1Odd: modelArtZoneGate({ artZonetypeRaw: 2, zoneType: 1 }),
      artZoneRuntime1Even: modelArtZoneGate({ artZonetypeRaw: 2, zoneType: 2 }),
      artZoneRuntime2Even: modelArtZoneGate({ artZonetypeRaw: 3, zoneType: 2 }),
      artZoneRuntime2Odd: modelArtZoneGate({ artZonetypeRaw: 3, zoneType: 1 }),
    },
    consumption: {
      scrollLastStack: modelItemConsumption({
        itemCategory: 9,
        chargeRaw: 1,
        stackCount: 1,
        packetCategory: 5,
        slot: 7,
        shortcutIdentity: 3,
        hasSession: true,
      }),
      scrollMultiStackPacket6: modelItemConsumption({
        itemCategory: 9,
        chargeRaw: 1,
        stackCount: 3,
        packetCategory: 6,
        slot: 7,
        shortcutIdentity: 3,
        hasSession: true,
      }),
      scrollNoSession: modelItemConsumption({
        itemCategory: 9,
        chargeRaw: 1,
        stackCount: 1,
        packetCategory: 7,
        slot: 7,
        hasSession: false,
      }),
      unlimitedWordFfff: modelItemConsumption({
        itemCategory: 13,
        chargeRaw: -1,
        stackCount: 1,
        packetCategory: 5,
        slot: 8,
        hasSession: true,
      }),
      rawWord00ff: modelItemConsumption({
        itemCategory: 13,
        chargeRaw: 0x00ff,
        stackCount: 1,
        packetCategory: 5,
        slot: 8,
        hasSession: true,
      }),
      zeroCharge: modelItemConsumption({
        itemCategory: 13,
        chargeRaw: 0,
        stackCount: 1,
        packetCategory: 5,
        slot: 8,
        hasSession: true,
      }),
      emptySlot: modelItemConsumption({
        slotPresent: false,
        itemCategory: 9,
        chargeRaw: 1,
        stackCount: 1,
        packetCategory: 5,
      }),
    },
    stateGates: {
      dropState2Substate13: modelDropStateGate({ state: 2, substate: 13 }),
      destroyState2Substate13: modelDestroyStateGate({ state: 2, substate: 13 }),
      dropState2Substate9: modelDropStateGate({ state: 2, substate: 9 }),
      destroyState2Substate9: modelDestroyStateGate({ state: 2, substate: 9 }),
      dropFlag: modelDropStateGate({ spawnFlag: 0x200 }),
      destroyFlag: modelDestroyStateGate({ spawnFlag: 0x200 }),
      dropState4: modelDropStateGate({ state: 4 }),
      destroyState6: modelDestroyStateGate({ state: 6 }),
    },
    noDrop: {
      match: modelNoDropDecision(1),
      noMatch: modelNoDropDecision(0),
      invalid: modelNoDropDecision(-1),
    },
    slots: {
      type6Zero: normalizeSlotNo(6, 0),
      type6Five: normalizeSlotNo(6, 5),
      type6Guard: normalizeSlotNo(6, 8),
      type6Eight: normalizeSlotNo(6, 9),
      type5Equip: normalizeSlotNo(5, 31),
      type5Overflow: normalizeSlotNo(5, 32),
      type7Container: normalizeSlotNo(7, 79),
      type7Overflow: normalizeSlotNo(7, 80),
      type13Trade: normalizeSlotNo(13, 1),
      type13Overflow: normalizeSlotNo(13, 2),
    },
  };
}

export const WEB_SOURCE_PIN_IDS = Object.freeze([
  'web_item_use',
  'web_realtime',
  'web_server',
  'web_db',
  'web_item_card',
  'web_game_app',
]);

export const WEB_ANCHOR_SPECS = Object.freeze([
  Object.freeze({ id: 'item-use-source-tag', pinId: 'web_item_use', needle: "export const ITEM_USE_SOURCE = 'zoned-do-up-item-cast-0x8335';" }),
  Object.freeze({ id: 'item-use-effect19-gate', pinId: 'web_item_use', needle: 'if (Number(row.effect1) !== 19) {' }),
  Object.freeze({ id: 'item-use-reset-skill-branch', pinId: 'web_item_use', needle: 'if (resetSkillContract) {' }),
  Object.freeze({ id: 'item-use-plan-entry', pinId: 'web_item_use', needle: 'export function buildInventoryUsePlan({' }),
  Object.freeze({ id: 'realtime-binary-rejected', pinId: 'web_realtime', needle: "this.sendError(connection, 'BINARY_UNSUPPORTED', '当前协议只接受 JSON 文本消息');" }),
  Object.freeze({ id: 'realtime-inventory-use-case', pinId: 'web_realtime', needle: "case 'inventory.use':" }),
  Object.freeze({ id: 'realtime-inventory-use-handler', pinId: 'web_realtime', needle: 'handleInventoryUse(connection, payload = {}) {' }),
  Object.freeze({ id: 'realtime-use-started', pinId: 'web_realtime', needle: "this.send(connection, 'inventory.use.started', {" }),
  Object.freeze({ id: 'realtime-complete-item-cast', pinId: 'web_realtime', needle: 'completePendingItemCast(connection, pending, completedAt) {' }),
  Object.freeze({ id: 'realtime-commit-resources', pinId: 'web_realtime', needle: 'const commit = this.commitPendingSkillCastResources(' }),
  Object.freeze({ id: 'realtime-persist-before-consume', pinId: 'web_realtime', needle: 'this.persistConnection(connection);' }),
  Object.freeze({ id: 'realtime-consume-item', pinId: 'web_realtime', needle: 'this.db.consumeInventoryItem(' }),
  Object.freeze({ id: 'realtime-reset-skill-send', pinId: 'web_realtime', needle: "this.send(connection, 'skill.reset', {" }),
  Object.freeze({ id: 'realtime-travel-arrived-send', pinId: 'web_realtime', needle: "this.send(\n      connection,\n      'travel.arrived'," }),
  Object.freeze({ id: 'server-discard-route', pinId: 'web_server', needle: "if (method === 'POST' && route === '/api/inventory/discard') {" }),
  Object.freeze({ id: 'server-discard-delete', pinId: 'web_server', needle: 'database.consumeInventoryItem(character.id, inventoryItemId, 1, expectedQuantity);' }),
  Object.freeze({ id: 'server-equip-route', pinId: 'web_server', needle: "if (method === 'POST' && route === '/api/inventory/equip') {" }),
  Object.freeze({ id: 'server-unequip-route', pinId: 'web_server', needle: "if (method === 'POST' && route === '/api/inventory/unequip') {" }),
  Object.freeze({ id: 'server-usable-capability', pinId: 'web_server', needle: 'usable: item\n          ? buildInventoryUsePlan({ itemId, item }).ok\n          : false,' }),
  Object.freeze({ id: 'db-inventory-table', pinId: 'web_db', needle: 'CREATE TABLE IF NOT EXISTS inventory_items (' }),
  Object.freeze({ id: 'db-consume-function', pinId: 'web_db', needle: 'consumeInventoryItem(characterId, itemId, quantity = 1, expectedQuantity = null) {' }),
  Object.freeze({ id: 'db-consume-equip-guard', pinId: 'web_db', needle: "if (row.equipped_slot) {\n        throw new AppError(409, 'ITEM_EQUIPPED', '已装备物品不能直接消耗');" }),
  Object.freeze({ id: 'db-consume-delete-last', pinId: 'web_db', needle: "if (row.quantity === quantity) {\n        this.db.prepare('DELETE FROM inventory_items WHERE id = ?').run(row.id);" }),
  Object.freeze({ id: 'db-equip-function', pinId: 'web_db', needle: 'equipInventoryItem(characterId, itemId, equipSlot) {' }),
  Object.freeze({ id: 'db-unequip-function', pinId: 'web_db', needle: 'unequipInventorySlot(characterId, equipSlot) {' }),
  Object.freeze({ id: 'item-card-model', pinId: 'web_item_card', needle: 'export function buildItemCardModel({' }),
  Object.freeze({ id: 'item-card-discard-one', pinId: 'web_item_card', needle: "kind: 'discard', entry, name,\n          label: '丢弃 1 件'," }),
  Object.freeze({ id: 'item-card-equipped-unequip', pinId: 'web_item_card', needle: "if (equippedSlot) {\n      actions.push({\n        kind: 'unequip'," }),
  Object.freeze({ id: 'item-card-open-tile', pinId: 'web_item_card', needle: 'function openTile(tile) {' }),
  Object.freeze({ id: 'game-app-item-action-dispatch', pinId: 'web_game_app', needle: 'function handleItemCardAction(action, controls = {}) {' }),
  Object.freeze({ id: 'game-app-use-inventory', pinId: 'web_game_app', needle: 'function useInventoryItem(entry, name) {' }),
  Object.freeze({ id: 'game-app-discard-inventory', pinId: 'web_game_app', needle: 'async function discardInventoryItem(entry, name) {' }),
  Object.freeze({ id: 'game-app-permanent-delete-copy', pinId: 'web_game_app', needle: '丢弃后将永久删除，无法找回。' }),
  Object.freeze({ id: 'game-app-equip-inventory', pinId: 'web_game_app', needle: 'async function equipInventoryItem(inventoryItemId, equipSlot, button) {' }),
  Object.freeze({ id: 'game-app-unequip-inventory', pinId: 'web_game_app', needle: 'async function unequipInventorySlot(equipSlot, button, inventoryItemId = null) {' }),
  Object.freeze({ id: 'game-app-render-character', pinId: 'web_game_app', needle: 'function renderCharacterDrawer() {' }),
  Object.freeze({ id: 'game-app-pinned-card-reopen', pinId: 'web_game_app', needle: 'function openInventoryItemCard(inventoryItemId) {' }),
  Object.freeze({ id: 'game-app-remaining-quantity', pinId: 'web_game_app', needle: 'function remainingInventoryQuantity(items, itemId) {' }),
  Object.freeze({ id: 'game-app-discard-toast', pinId: 'web_game_app', needle: 'function discardInventoryToastMessage(name, remainingQuantity) {' }),
]);

export const PROTOCOL_TOKEN_SEARCH_TERMS = Object.freeze([
  '0x8335',
  '0xb38c',
  '0x805e',
  '0x8029',
  '0x802f',
  '0x8030',
  'DoUpItemCast',
  'DoUpUseItem',
  'DoUpDropHeld',
  'DoUpDestroyHeld',
  'DoUpTakeHeld',
  'ICharLog',
  'request_save_player_item',
  'no_drop',
  'heldSlot',
  'held_slot',
]);

function countOccurrences(text, needle) {
  let count = 0;
  let cursor = 0;
  while (cursor <= text.length - needle.length) {
    const found = text.indexOf(needle, cursor);
    if (found < 0) break;
    count += 1;
    cursor = found + needle.length;
  }
  return count;
}

function extractNumberArray(source, constantName) {
  const expression = new RegExp(
    `const\\s+${constantName}\\s*=\\s*\\[([\\s\\S]*?)\\];`,
    'u',
  );
  const match = expression.exec(source);
  if (!match) {
    throw new E188Error('matrix-constant-missing', constantName);
  }
  return [...match[1].matchAll(/\d+/gu)].map((entry) => Number(entry[0]));
}

function extractInventorySchemaColumns(dbSource) {
  const block = dbSource.match(
    /CREATE TABLE IF NOT EXISTS inventory_items \(([\s\S]*?)\n\s*\);/u,
  );
  if (!block) {
    throw new E188Error('inventory-schema-block-missing', 'web_db');
  }
  const body = block[1];
  return [...body.matchAll(/^\s{8}([a-z_]+)\s+/gmu)].map((entry) => entry[1]);
}

export function analyzeCurrentWebSources(buffers) {
  const sources = new Map(
    WEB_SOURCE_PIN_IDS.map((pinId) => [
      pinId,
      buffers.get(pinId).toString('utf8'),
    ]),
  );
  const anchors = WEB_ANCHOR_SPECS.map((spec) => {
    const text = sources.get(spec.pinId);
    const index = text.indexOf(spec.needle);
    if (index < 0) {
      throw new E188Error(
        'web-anchor-missing',
        `${spec.id}:${spec.pinId}`,
      );
    }
    const line = text.slice(0, index).split('\n').length;
    const lineText = text.split('\n')[line - 1].trim();
    const pinEntry = INPUT_PINS.find((entry) => entry.id === spec.pinId);
    return {
      id: spec.id,
      pinId: spec.pinId,
      path: pinEntry.path,
      line,
      needle: spec.needle,
      occurrences: countOccurrences(text, spec.needle),
      lineText,
      lineSha256: sha256(lineText),
      fileSha256: pinEntry.sha256,
      matched: true,
    };
  });
  const allSourceText = [...sources.values()].join('\n');
  const protocolTokenSearch = PROTOCOL_TOKEN_SEARCH_TERMS.map((token) => ({
    token,
    occurrences: countOccurrences(allSourceText, token),
    present: allSourceText.includes(token),
  }));
  const itemUse = sources.get('web_item_use');
  const realtime = sources.get('web_realtime');
  const server = sources.get('web_server');
  const db = sources.get('web_db');
  const itemCard = sources.get('web_item_card');
  const gameApp = sources.get('web_game_app');
  const matrixSource = buffers.get('inventory_use_matrix_test').toString('utf8');
  const teleportIds = extractNumberArray(
    matrixSource,
    'EXPECTED_TELEPORT_SCROLL_IDS',
  );
  const resetSkillIds = extractNumberArray(
    matrixSource,
    'EXPECTED_RESET_SKILL_SCROLL_IDS',
  );
  const unresolvedIds = extractNumberArray(
    matrixSource,
    'EXPECTED_UNRESOLVED_EFFECT_IDS',
  );
  const usableIds = [...new Set([...teleportIds, ...resetSkillIds])]
    .sort((left, right) => left - right);
  const unresolvedSorted = [...new Set(unresolvedIds)]
    .sort((left, right) => left - right);
  if (
    teleportIds.length !== 40
    || resetSkillIds.length !== 2
    || usableIds.length !== 42
    || unresolvedSorted.length !== 44
    || usableIds.some((id) => unresolvedSorted.includes(id))
    || !/inventoryProcItems\.length,\s*86/u.test(matrixSource)
  ) {
    throw new E188Error(
      'web-inventory-matrix-mismatch',
      JSON.stringify({
        teleport: teleportIds.length,
        resetSkill: resetSkillIds.length,
        usable: usableIds.length,
        unresolved: unresolvedSorted.length,
      }),
    );
  }
  const columns = extractInventorySchemaColumns(db);
  const requiredColumns = [
    'id',
    'character_id',
    'item_key',
    'quantity',
    'slot',
    'equipped_slot',
    'instance_color',
    'acquired_at',
    'updated_at',
  ];
  if (
    columns.length !== 9
    || requiredColumns.some((column) => !columns.includes(column))
  ) {
    throw new E188Error(
      'web-inventory-schema-mismatch',
      JSON.stringify(columns),
    );
  }
  const consumeCompleteBlock = realtime.match(
    /completePendingItemCast\(connection, pending, completedAt\) \{([\s\S]*?)\n  processPendingSkillCasts\(/u,
  )?.[1];
  if (!consumeCompleteBlock) {
    throw new E188Error('realtime-complete-block-missing', 'web_realtime');
  }
  const flowMarkers = [
    ['commitResources', 'commitPendingSkillCastResources'],
    ['emitPlayerUpdate', 'emitPlayerUpdate(connection)'],
    ['persistConnection', 'persistConnection(connection)'],
    ['consumeInventoryItem', 'this.db.consumeInventoryItem('],
    ['inventorySerialization', 'serializeInventory(inventoryRows)'],
    ['resetSkillBranch', "plan.kind === 'reset-skill-scroll'"],
    ['teleportBranch', 'const targetRuntime = this.runtimes.get(String(plan.targetWorldId));'],
  ];
  const flowPositions = flowMarkers.map(([id, marker]) => ({
    id,
    marker,
    index: consumeCompleteBlock.indexOf(marker),
  }));
  const flowOrdered = flowPositions.every((entry, index) => (
    entry.index >= 0
    && (index === 0 || entry.index > flowPositions[index - 1].index)
  ));
  const w067Witness = parsePinnedJson(buffers, 'w067_witness');
  const w067WitnessPin = INPUT_PINS.find((entry) => entry.id === 'w067_witness');
  const w067Report = buffers.get('w067_report').toString('utf8');
  const webPins = WEB_SOURCE_PIN_IDS.map((pinId) => (
    INPUT_PINS.find((entry) => entry.id === pinId)
  ));
  const reportMentionedWebPins = webPins
    .filter((entry) => w067Report.includes(entry.sha256))
    .map((entry) => entry.id);
  const reportMentionsEveryWebPin =
    reportMentionedWebPins.length === webPins.length;
  return {
    sources,
    sourceContract: {
      sourcePinCount: webPins.length,
      pins: webPins,
      anchorCount: anchors.length,
      anchors,
      protocolTokenSearch,
      sourceTagIsProvenanceOnly:
        itemUse.includes("ITEM_USE_SOURCE = 'zoned-do-up-item-cast-0x8335'")
        && protocolTokenSearch.find((entry) => entry.token === '0x8335').occurrences === 1,
      binaryTransportExplicitlyRejected:
        realtime.includes("BINARY_UNSUPPORTED")
        && realtime.includes('当前协议只接受 JSON 文本消息'),
      plannerScope: {
        effect19TeleportGatePresent: itemUse.includes('if (Number(row.effect1) !== 19) {'),
        effect109ResetSkillContractPresent:
          itemUse.includes('E170_RESET_SKILL_EFFECT = 109')
          && itemUse.includes('E170_RESET_SKILL_CONTRACT'),
        supportedInventoryItems: usableIds.length,
        supportedTeleportItems: teleportIds.length,
        supportedResetSkillItems: resetSkillIds.length,
        unsupportedInventoryItems: unresolvedSorted.length,
        inventoryProcCatalogItems: 86,
        supportedIds: usableIds,
        unsupportedIds: unresolvedSorted,
      },
      realtimeTransport: {
        websocketCase: 'inventory.use',
        jsonTextOnly: true,
        binaryRejectedCode: 'BINARY_UNSUPPORTED',
        sendStartedEvent: true,
        pendingCastCompletion: true,
        flowOrder: flowPositions,
        flowOrdered,
        persistenceAndConsumptionSeparate: true,
        refundAfterConsumptionFailurePresent:
          /addInventoryItem|restoreInventory|refundInventory/u.test(consumeCompleteBlock),
      },
      httpInventoryRoutes: {
        discard: server.includes("route === '/api/inventory/discard'"),
        discardUsesConsumeInventoryItem:
          server.includes('database.consumeInventoryItem(character.id, inventoryItemId, 1, expectedQuantity);'),
        equip: server.includes("route === '/api/inventory/equip'"),
        unequip: server.includes("route === '/api/inventory/unequip'"),
        usableServerComputed:
          server.includes('usable: item')
          && server.includes('buildInventoryUsePlan({ itemId, item }).ok'),
      },
      sqliteInventorySchema: {
        table: 'inventory_items',
        columnCount: columns.length,
        columns,
        originalHeldSlotColumnsPresent: columns.some((column) => (
          ['held_slot', 'slot_type', 'slot_no', 'instance_id', 'ground_spawn_id'].includes(column)
        )),
        originalDirtySaveColumnsPresent: columns.some((column) => (
          ['dirty_flags', 'save_pulse'].includes(column)
        )),
        auditTablePresent: /CREATE TABLE IF NOT EXISTS ICharLog/iu.test(db),
      },
      sqliteStoreOperations: {
        consumeUsesBeginImmediate:
          /consumeInventoryItem\([^)]*\) \{[\s\S]*?BEGIN IMMEDIATE/u.test(db),
        consumeDeletesLastRow:
          db.includes("DELETE FROM inventory_items WHERE id = ?"),
        equippedGuardPresent:
          db.includes("409, 'ITEM_EQUIPPED', '已装备物品不能直接消耗'"),
        quantityRaceGuardPresent:
          db.includes("409, 'ITEM_CHANGED', '物品数量已变化，请刷新背包'"),
        equipUsesBeginImmediate:
          /equipInventoryItem\([^)]*\) \{[\s\S]*?BEGIN IMMEDIATE/u.test(db),
        unequipUsesExplicitTransaction:
          /unequipInventorySlot\([^)]*\) \{[\s\S]*?BEGIN IMMEDIATE/u.test(db),
      },
      itemCardAndClientActions: {
        unifiedModelPresent: itemCard.includes('export function buildItemCardModel({'),
        useActionPresent: itemCard.includes("kind: 'use',"),
        discardActionSingleItem: itemCard.includes("label: '丢弃 1 件',"),
        equipActionPresent: itemCard.includes("kind: 'equip',"),
        unequipActionPresent: itemCard.includes("kind: 'unequip',"),
        equippedItemBlocksDiscardUntilUnequipped:
          itemCard.includes('已装备：需先卸下后才能丢弃或使用。'),
        permanentDeleteDialogPresent:
          gameApp.includes('丢弃后将永久删除，无法找回。'),
        useSendsInventoryUseJson:
          gameApp.includes("sendEnvelope('inventory.use', {")
          && gameApp.includes('inventoryItemId: entry.id,'),
        discardPostsRestEndpoint:
          gameApp.includes("api('/api/inventory/discard', {"),
        equipPostsRestEndpoint:
          gameApp.includes("api('/api/inventory/equip', {"),
        unequipPostsRestEndpoint:
          gameApp.includes("api('/api/inventory/unequip', {"),
        w067ReopenContinuityPresent:
          gameApp.includes('openInventoryItemCard(inventoryItemId)')
          && gameApp.includes('if (reopenInventoryCardId !== null)')
          && itemCard.includes('function openTile(tile)'),
        w067RemainingQuantityFeedbackPresent:
          gameApp.includes('function remainingInventoryQuantity(items, itemId)')
          && gameApp.includes('背包内还有 ${remainingQuantity} 件'),
      },
      w067Evidence: {
        reportPath: INPUT_PINS.find((entry) => entry.id === 'w067_report').path,
        reportRelease: w067Report.match(/release:\s*([^\r\n]+)/u)?.[1] ?? null,
        reportMentionedWebPins,
        reportMentionsEveryWebPin,
        witnessPinId: w067WitnessPin.id,
        witnessPinIdentity: {
          path: w067WitnessPin.path,
          bytes: w067WitnessPin.bytes,
          lines: w067WitnessPin.lines,
          sha256: w067WitnessPin.sha256,
        },
        witnessSupersession: W067_WITNESS_SUPERSESSION,
        browserSchema: w067Witness.schema,
        workItem: w067Witness.workItem,
        issue: w067Witness.issue,
        round: w067Witness.round,
        status: w067Witness.status,
        assertions: w067Witness.assertions,
        scenarioCount: w067Witness.scenarios.length,
        scenarioIds: w067Witness.scenarios.map((scenario) => scenario.id),
        scenarioStatuses: w067Witness.scenarios.map((scenario) => scenario.status),
        diagnostics: w067Witness.diagnostics,
        serverErrorCount: w067Witness.serverErrors.length,
        dialogCount: w067Witness.dialogs.length,
        fatalError: w067Witness.fatalError,
      },
    },
  };
}

export const RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'E188-R01',
    area: 'client-keymap-and-runtime-trigger',
    grade: 'A/B',
    status: 'open',
    question:
      'Which live keyboard/mouse input actually reaches 0x8029, 0x802f, 0x8030 and 0x8335, given the 0x300b Destroy / 0x3015 Screenshot naming conflict and unresolved inventory UI producer?',
    blocker:
      'Frozen keymap/action tables and event-case spans are static; no original-client input capture binds a user gesture to each outgoing frame.',
    staticClosure:
      'The 0x300b/0x300c/0x3015/0x302b/0x302d/0x302e action table and the 0x0047d0f3 -> 0x004536e0 event-case call are pinned.',
    nextEvidence:
      'Instrument the original client, trigger each key/click path in an isolated profile, and correlate command IDs, packet opcodes and call stacks.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R02',
    area: 'inventory-ui-producer-and-network-consumer',
    grade: 'A/B',
    status: 'open',
    question:
      'Which inventory right-click, double-click or button handler emits 0x8335, and how does the client consume success/failure/downlink responses?',
    blocker:
      'E178 closes event/hotkey case to packet builder only; the inventory UI producer and client network consumer remain unobserved.',
    staticClosure:
      'The 0x8335 builder, event case, call site and server handler are pinned with exact spans and packet layout.',
    nextEvidence:
      'Capture original inventory UI gestures, outgoing 0x8335 frames and incoming response frames in one timeline.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R03',
    area: 'use-item-route-boundary-and-unwritten-fields',
    grade: 'A/B',
    status: 'open',
    question:
      'How do original UI intent and packet routing distinguish generic 0x805e item use (type 6 artbook/type 8 dye) from 0x8335 inventory spell cast, and what determines the unwritten 0x805e wire+11 byte?',
    blocker:
      'The two client/server routes are statically distinct, but UI intent routing and runtime residue bytes were not observed.',
    staticClosure:
      '0x805e ignores selectedOrSelfId, reads slotType at wire+10 and slotNo low byte at wire+12, dispatches only itembase+0x26 type 6/8, and leaves wire+11 unwritten.',
    nextEvidence:
      'Capture original artbook/dye gestures and packet bytes, including repeated sends, to bind UI intent and residue behavior.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R04',
    area: 'web-json-cast-vs-original-0x8335',
    grade: 'A/B',
    status: 'open',
    question:
      'Can the Web JSON inventory.use path be accepted as behaviorally equivalent to original 0x8335 without wire fields, timecode, packet category, caster slot, session notification ordering and save-pulse semantics?',
    blocker:
      'Current Web uses JSON text frames and local planner fields; it rejects binary frames with BINARY_UNSUPPORTED and emits no original 0x8335 frame.',
    staticClosure:
      'Web source, supported 42-item set, cast timing, consume result and no-refund branches are pinned against E170/E178.',
    nextEvidence:
      'Define a Web protocol/domain adapter that models every original 0x8335 field and ordering, then run differential tests against captured frames.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R05',
    area: 'web-permanent-delete-vs-drop-destroy',
    grade: 'A/B',
    status: 'open',
    question:
      'Should original DropHeld (ground entity) and DestroyHeld (destruction) replace the Web permanent-delete endpoint, including no_drop, state/substate gates, audit order and failure behavior?',
    blocker:
      'Current Web only deletes one inventory row through consumeInventoryItem; it has no ground spawn, held-slot object, no_drop check, ICharLog audit or separate Drop/Destroy actions.',
    staticClosure:
      'E174 pins 315 no_drop rows, tri-state attribute handling, separate Drop/Destroy gates and audit order; W067 pins the current Web compatibility behavior.',
    nextEvidence:
      'Product decision plus isolated server+DB replay and two-client ground-entity/audit capture before introducing or replacing user actions.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R06',
    area: 'rest-string-slot-vs-0x8030-take-held',
    grade: 'A/B',
    status: 'open',
    question:
      'How should Web string equipSlot identifiers map to original 0x8030 slotType/slotNo, type-6 normalization, casting gates, helper dispatch and type 2..7 tail saves?',
    blocker:
      'Web REST equip/unequip uses named slots and SQL UPDATEs; it does not model original slot pairs, held-slot validation, trade popups or helper side effects.',
    staticClosure:
      'E174 pins builder layout, validator ranges, type-6 normalization, helper dispatch and tail-save sites; Web source pins the current named-slot mapping.',
    nextEvidence:
      'Capture original equip/unequip/trade flows and build an explicit bidirectional slot mapping table with round-trip tests.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R07',
    area: 'drop-spawn-binding-and-allocation-rollback',
    grade: 'A/B',
    status: 'open',
    question:
      'Can a DropHeld packet target a spawn other than the session player, and what restores weight/global item counts when allocation fails after pre-mutation?',
    blocker:
      'DoUpDropHeld looks up packet spawnId with find_spawn and never compares it to the session spawn; allocation order mutates weight/item state before spawn creation.',
    staticClosure:
      'Drop entry, helper call order, flag 0x200, state/substate gates, helper calls and save request are pinned.',
    nextEvidence:
      'Authenticated isolated two-session packet tests plus fault injection around make_item_from_playerslot/add_item/make_spawn_item.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R08',
    area: 'sqlite-transactions-vs-dirty-pulse-persistence',
    grade: 'A/B',
    status: 'open',
    question:
      'What are the exact durability, ordering, acknowledgement, retry and disconnect outcomes for original dirty bit 0x20 / pulse save requests versus Web per-operation SQLite transactions?',
    blocker:
      'Web reload consumes/per-equips in separate SQLite transactions and persists player state before item consumption; original request_save_player_item only schedules a dirty pulse.',
    staticClosure:
      'Web transaction boundaries and save-before-consume ordering are pinned; original dirty mask, schedule offset and non-ACK behavior are pinned.',
    nextEvidence:
      'Hooked save-loop capture and isolated DB fault injection across failure, timeout, reconnect and crash windows.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R09',
    area: 'response-code-to-client-ui-binding',
    grade: 'B',
    status: 'open',
    question:
      'Which exact original client dialogs, toasts and state transitions consume MsgNoArg 0x82/0x5a/0x74, query 0x00f6, DoDropHeld 0x49, DoDestroyHeld 0x4a, DoDeletePlayerItem 0x79 and related success/failure frames?',
    blocker:
      'Server raw message codes are frozen, but code-to-string/UI binding and animation refresh were not runtime-observed; Web currently returns JSON error codes instead.',
    staticClosure:
      'The raw server response constructors and Web toast/error paths are separately pinned.',
    nextEvidence:
      'Original-client UI trace mapping each inbound frame to visible text, sound, icon refresh and control state.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R10',
    area: 'runtime-capture-replay-and-concurrency',
    grade: 'A/B',
    status: 'open',
    question:
      'Do live client/server/DB/GPU timelines match the static routes for concurrent use, drop, destroy, equip, trade, ground expiry and reconnect?',
    blocker:
      'This round performs no SSH, binary, browser, service, database-write or GPU capture; concurrency and resource-lifecycle outcomes remain unobserved.',
    staticClosure:
      'A deterministic offline contract, model fixtures and capture prerequisites are frozen without claiming runtime execution.',
    nextEvidence:
      'One synchronized capture epoch plus isolated DB replay and two-session concurrency cases for every acceptance vector.',
    runtimeClaim: false,
  }),
  Object.freeze({
    id: 'E188-R11',
    area: 'unsupported-inventory-effects-and-ui-boundary',
    grade: 'B',
    status: 'open',
    question:
      'What evidence is still required to open the 44 currently fail-closed proc_category=inventory items, including effect0, effect1/24, effect17, regen and effect40 families?',
    blocker:
      'W067 intentionally keeps 44 items fail-closed. E170/E178 preserve open runtime residuals for presentation, target selection, numeric/RNG, buffs and mount lifecycle.',
    staticClosure:
      'The 42 supported and 44 unsupported sets are pinned by the current matrix test and W067 browser witness.',
    nextEvidence:
      'Close E170-R02..R05, E178-R01..R08 and related E176 evidence, then add server/client differential fixtures per effect family before enabling UI use.',
    runtimeClaim: false,
  }),
]);

export const ACCEPTANCE_VECTOR_SPECS = Object.freeze([
  Object.freeze({
    id: 'E188-AV01',
    title: '0x8335 client frame and category gate',
    sourceRefs: ['E170', 'E178', 'E106'],
    residualIds: ['E188-R01', 'E188-R02', 'E188-R04'],
    expected: [
      'Builder 0x004536e0 emits wire=12, magic=0xb38c, declaredLength=8, opcode=0x8335, conditional timecode@6, category u8@8 and slot u16@10.',
      'Target Item.proc_category raw=4 normalizes to runtime=3 and accepts packet categories 5, 6, 7 while rejecting 4 and 8.',
    ],
    verification:
      'Exact builder span/internal anchors plus deterministic model fixtures; original UI producer remains open.',
  }),
  Object.freeze({
    id: 'E188-AV02',
    title: 'Item consumption and infinite sentinel',
    sourceRefs: ['E170'],
    residualIds: ['E188-R04', 'E188-R08', 'E188-R11'],
    expected: [
      'Scroll category 9 maps packet 5/6/7 to notification category 3/4/5; packet 6 notifies slot+1; stack=1 clears slot/identity while stack>1 decrements.',
      'Non-scroll positive int16 charge decrements and notifies DoChangeItemCharge when session exists; charge<=0 is unchanged.',
      'Only signed int16 -1 (word 0xffff) suppresses request_save_player_item; raw word 0x00ff=255 becomes 254 and is saved.',
      'After successful cast completion, downstream failure does not refund resources or restore the consumed item.',
    ],
    verification:
      'Model fixtures cover last stack, multi-stack packet 6, no-session scroll, 0xffff, 0x00ff, zero charge and empty slot.',
  }),
  Object.freeze({
    id: 'E188-AV03',
    title: 'Teleport scroll effect 19 contract',
    sourceRefs: ['E170', 'RF-W067'],
    residualIds: ['E188-R04', 'E188-R08', 'E188-R10'],
    expected: [
      'Item 1692 maps to Art 10364/effect1=19 and resolves its portal arrival through the canonical portal and zone identity data.',
      'A cast consumes the item only after cast completion; arrival or teleport persistence failure after consumption leaves inventory consumed and reports failure.',
    ],
    verification:
      'Web source pins and W067 13/13 witness freeze current behavior; original 0x8335 wire capture remains required for parity.',
  }),
  Object.freeze({
    id: 'E188-AV04',
    title: 'Reset-skill effect 109 contract',
    sourceRefs: ['E170', 'E178', 'RF-W067'],
    residualIds: ['E188-R04', 'E188-R10', 'E188-R11'],
    expected: [
      'Items 1984/50261 map to Art 10101/10102 effect1=109 and require charge=1 with the pinned Art field contract.',
      'Successful effect clears 80 skill entries, preserves skill points and level/exp/HP/MP/SP/gold, costs zero gold, and requests spellbook/item saves.',
    ],
    verification:
      'Pinned Web planner and reset-skill contract tests; live original-client numeric/save result remains open.',
  }),
  Object.freeze({
    id: 'E188-AV05',
    title: '0x805e item use is not generic consumable casting',
    sourceRefs: ['E106', 'E174'],
    residualIds: ['E188-R03', 'E188-R09'],
    expected: [
      'Builder 0x00452eb0 emits wire=14, magic=0xb38c, declaredLength=10, opcode=0x805e, selectedOrSelfId@8, slotType@10, unwritten gap@11 and slotNo u16@12.',
      'Server DoUpUseItem ignores selectedOrSelfId, reads slotType and low-byte slotNo, applies session/flag/state and slot validators, and dispatches only itembase+0x26 type 6 artbook or type 8 dye; all other types return silently.',
    ],
    verification:
      'Exact spans, server field-read contract and layout fixture; residue byte and original UI producer remain open.',
  }),
  Object.freeze({
    id: 'E188-AV06',
    title: 'Artbook scribe side effects',
    sourceRefs: ['E106'],
    residualIds: ['E188-R03', 'E188-R08', 'E188-R09'],
    expected: [
      'Container mapping is request slot 5/7/6 -> base slot 3/5/4 with type-6 +1 after validator normalization.',
      'Failures map to MsgNoArg 0x7a..0x80; full 250-slot spellbook reports error 4; passive type 5 triggers passive_cast_art(spawn,art,1).',
      'Success order is passive -> DoGetNewScribeArt -> delete item -> DoDeletePlayerItem -> spellbook/item save requests.',
    ],
    verification:
      'E106 frozen contract plus E188 server span rehash; live save/response ordering remains an E188 residual.',
  }),
  Object.freeze({
    id: 'E188-AV07',
    title: 'Dye-hair side effects',
    sourceRefs: ['E106'],
    residualIds: ['E188-R03', 'E188-R08', 'E188-R09'],
    expected: [
      'process_dye_hair copies item+0x9c into player+0x51 and spawn+0x145, marks dirty zonespawn/look, deletes the item and sends DoDeletePlayerItem arg=1.',
      'No hair-color range check exists in the pinned visible path; product must not invent an undocumented limit.',
    ],
    verification:
      'E106 frozen contract plus E188 handler rehash; valid color domain and client rendering remain open.',
  }),
  Object.freeze({
    id: 'E188-AV08',
    title: 'DropHeld versus DestroyHeld divergence',
    sourceRefs: ['E174', 'E106'],
    residualIds: ['E188-R05', 'E188-R07', 'E188-R09'],
    expected: [
      'Drop 0x8029 and Destroy 0x802f both emit 10-byte frames carrying spawnId@8, but Drop uses find_spawn(packet.spawnId) while Destroy uses find_spawn_skey(session).',
      'Both reject flag 0x200 and states 4/5/6; Drop rejects state 2 substates 1/5/9/13, Destroy rejects only 1/5/9 and allows 13.',
      'Drop checks no_drop with tri-state ==1 rejection only; Destroy does not call the no_drop helper.',
      'Drop audit is Action=4,Cause=11 and Downlink 0x49; Destroy audit is Action=4,Cause=15 before deletion and Downlink 0x4a.',
    ],
    verification:
      'Exact packet/model fixtures, state-gate fixtures, span/call anchors and 11,761-row / 315-no-drop census.',
  }),
  Object.freeze({
    id: 'E188-AV09',
    title: 'TakeHeld 0x8030 equipment route',
    sourceRefs: ['E174', 'E106'],
    residualIds: ['E188-R06', 'E188-R11', 'E188-R10'],
    expected: [
      'TakeHeld emits wire=12 with spawnId@8, slotType u8@10, slotNo u8@11; validator normalizes type 6 nonzero slotNo by decrementing one.',
      'Handler requires valid session player, flag mask 0x3a80 clear, held item/id/itembase present, then dispatches slot types 2..7 and 8/9/13/14 to their helpers.',
      'Only slot types 2..7 have the common tail save; types 8/9/13/14 rely on trade-specific paths.',
    ],
    verification:
      'Exact builder/handler spans, slot normalization fixtures, helper and tail-save call edges, trade model.',
  }),
  Object.freeze({
    id: 'E188-AV10',
    title: 'Wait-W067 current Web continuity baseline',
    sourceRefs: ['RF-W067', 'RF-W061'],
    residualIds: ['E188-R04', 'E188-R05', 'E188-R06'],
    expected: [
      'Current Web exposes use for 40 teleport scrolls and 2 reset-skill scrolls, keeps 44 proc_category=inventory items fail-closed, and offers discard for unequipped inventory rows.',
      'Item Card distinguishes use/discard/equip/unequip; equipped rows expose only unequip; discard is always one item and permanently deletes through REST; same-name remaining quantity is announced.',
      'W067 browser witness passes 13/13 with zero diagnostics and confirms unequipped-card reopen continuity, equip/unequip round trip, permanent delete, scroll cast and reconnect persistence.',
    ],
    verification:
      'Pinned source hashes/anchors, matrix test counts, browser witness JSON and W067 report hash.',
  }),
  Object.freeze({
    id: 'E188-AV11',
    title: 'Current Web persistence and state-machine gaps',
    sourceRefs: ['E188', 'E170', 'E174'],
    residualIds: ['E188-R04', 'E188-R05', 'E188-R06', 'E188-R08'],
    expected: [
      'inventory_items has 9 columns and no held_slot, slot_type, slot_no, instance_id, ground_spawn_id, dirty_flags or save_pulse column; no ICharLog table exists.',
      'consumeInventoryItem and equipInventoryItem use BEGIN IMMEDIATE; unequipInventorySlot does not; discard permanently deletes one row or decrements quantity.',
      'Web rejects binary frames, sends JSON inventory.use, persists player state before consuming the item, and uses Web-local ITEM_EQUIPPED/ITEM_CHANGED errors.',
    ],
    verification:
      'Pinned source parsing and SQLite schema/function anchors; no product database was opened by this verifier.',
  }),
  Object.freeze({
    id: 'E188-AV12',
    title: 'Residual closure gate',
    sourceRefs: ['E188', 'E170', 'E174', 'E178', 'E106'],
    residualIds: RESIDUAL_SPECS.map((entry) => entry.id),
    expected: [
      'No E188 residual may be marked closed by static synthesis alone.',
      'Every closure requires the named runtime capture, isolated database replay, client UI binding and ownership mapping to an implementation requirement and test vector.',
    ],
    verification:
      'E188 invariant gate requires 11/11 residuals to remain open and all implementation requirements to carry residual links and acceptance evidence.',
  }),
]);

export const WEB_GAP_FINDING_SPECS = Object.freeze([
  Object.freeze({
    id: 'E188-W01',
    area: 'websocket-json-cast-vs-binary-0x8335',
    residualIds: Object.freeze(['E188-R04', 'E188-R08']),
    requiredEvidence: Object.freeze([
      'binary 0x8335 capture from original client',
      'category/timecode/slot fixture comparison',
      'server notification/save ordering replay',
    ]),
    prohibitedShortcut:
      'Do not rename inventory.use to 0x8335 or declare protocol equivalence from the ITEM_USE_SOURCE string alone.',
  }),
  Object.freeze({
    id: 'E188-W02',
    area: 'generic-use-path-conflates-0x805e-and-0x8335',
    residualIds: Object.freeze(['E188-R03', 'E188-R09']),
    requiredEvidence: Object.freeze([
      'original artbook and hair-dye gestures',
      'outgoing 0x805e wire+11 residue capture',
      'response frame to spellbook/hair UI trace',
    ]),
    prohibitedShortcut:
      'Do not route consumable scrolls through the 0x805e artbook/dye handler or invent missing gap-byte semantics.',
  }),
  Object.freeze({
    id: 'E188-W03',
    area: 'permanent-delete-conflates-drop-and-destroy',
    residualIds: Object.freeze(['E188-R05', 'E188-R07', 'E188-R08']),
    requiredEvidence: Object.freeze([
      'original DropHeld ground spawn lifecycle capture',
      'original DestroyHeld confirmation/audit capture',
      'isolated ICharLog and inventory rollback replay',
    ]),
    prohibitedShortcut:
      'Do not label the Web permanent-delete REST endpoint as original DropHeld, DestroyHeld or a ground item.',
  }),
  Object.freeze({
    id: 'E188-W04',
    area: 'string-equip-slots-vs-slotType-slotNo',
    residualIds: Object.freeze(['E188-R06', 'E188-R10']),
    requiredEvidence: Object.freeze([
      'full bidirectional mapping for named slots to slotType/slotNo',
      'type-6 normalization and helper side-effect fixtures',
      'trade and tail-save capture',
    ]),
    prohibitedShortcut:
      'Do not treat equipped_slot strings as equivalent to held slotType/slotNo or copy only the happy-path helper dispatch.',
  }),
  Object.freeze({
    id: 'E188-W05',
    area: 'drop-no-drop-state-audit-and-ground-entity-absent',
    residualIds: Object.freeze(['E188-R05', 'E188-R07', 'E188-R10']),
    requiredEvidence: Object.freeze([
      '315-row no_drop census consumer tests',
      'state/substate gate table per Drop and Destroy',
      'ground entity visibility/expiry/concurrency trace',
      'audit-before-delete order and failure outcome',
    ]),
    prohibitedShortcut:
      'Do not silently add or omit no_drop/state checks; original Drop and Destroy intentionally differ and both differ from Web delete.',
  }),
  Object.freeze({
    id: 'E188-W06',
    area: 'sqlite-transaction-save-ordering-gap',
    residualIds: Object.freeze(['E188-R08', 'E188-R10']),
    requiredEvidence: Object.freeze([
      'save-loop dirty mask/pulse capture',
      'failure and disconnect replay around resource/item/position writes',
      'ack/retry observation',
    ]),
    prohibitedShortcut:
      'Do not claim SQLite BEGIN IMMEDIATE is equivalent to original dirty-bit/pulse request_save_player_item durability.',
  }),
  Object.freeze({
    id: 'E188-W07',
    area: 'web-local-equipped-protection-and-errors',
    residualIds: Object.freeze(['E188-R04', 'E188-R05', 'E188-R06', 'E188-R09']),
    requiredEvidence: Object.freeze([
      'original server behavior for equipped/held slot actions',
      'raw wire response code to client message binding',
      'Web-to-original error compatibility matrix',
    ]),
    prohibitedShortcut:
      'Do not claim ITEM_EQUIPPED, ITEM_CHANGED or permanent-delete confirmation text originate from the original protocol.',
  }),
  Object.freeze({
    id: 'E188-W08',
    area: 'downlink-message-ui-binding-absent',
    residualIds: Object.freeze(['E188-R09']),
    requiredEvidence: Object.freeze([
      'response constructor capture for MsgNoArg/Drop/Destroy/Delete/Artbook/Dye',
      'client UI text/audio/icon/action refresh trace',
    ]),
    prohibitedShortcut:
      'Do not infer string IDs or UI copy from server message numbers without client receiver evidence.',
  }),
  Object.freeze({
    id: 'E188-W09',
    area: 'client-input-producer-and-keymap-conflict',
    residualIds: Object.freeze(['E188-R01', 'E188-R02']),
    requiredEvidence: Object.freeze([
      'controlled original-client key and mouse input capture',
      'command-to-builder call stack for each inventory action',
      'inventory right-click/double-click producer trace',
    ]),
    prohibitedShortcut:
      'Do not implement new keybindings or UI gestures from the row 39/row 40 label conflict by assumption.',
  }),
  Object.freeze({
    id: 'E188-W10',
    area: 'runtime-capture-and-concurrency-gap',
    residualIds: Object.freeze(['E188-R10']),
    requiredEvidence: Object.freeze([
      'single synchronized client/server/database timeline',
      'two-session drop/pick/equip/trade concurrency replay',
      'reconnect and failure fault injection',
    ]),
    prohibitedShortcut:
      'Do not replace missing runtime capture with synthetic frames, guessed timestamps or static-only parity claims.',
  }),
  Object.freeze({
    id: 'E188-W11',
    area: 'fail-closed-unsupported-inventory-effects',
    residualIds: Object.freeze(['E188-R11', 'E188-R04']),
    requiredEvidence: Object.freeze([
      'closure of E170 effect0/effect40/numeric residuals',
      'closure of E178 direct/buff/regen/speed/effect40 residuals',
      'per-family client/server differential fixtures',
    ]),
    prohibitedShortcut:
      'Do not add a Web use button for any of the 44 unresolved items before its original effect and client feedback are evidence-closed.',
  }),
]);

export const IMPLEMENTATION_REQUIREMENT_SPECS = Object.freeze([
  Object.freeze({
    id: 'E188-I01',
    priority: 'P0',
    requirement:
      'Treat E188 as an evidence gate: every product change must cite an original anchor, acceptance vector and residual ID before implementation or release.',
    sourceRefs: Object.freeze(['E188-R01', 'E188-R10']),
    residualIds: RESIDUAL_SPECS.map((entry) => entry.id),
    dependsOn: Object.freeze([]),
    prohibitedShortcut:
      'Do not mark a route complete, closed or 1:1 because static source anchors and synthetic models pass.',
    acceptanceEvidence:
      'Implementation PR references exact E188 acceptance vectors and adds separate evidence for each residual it proposes to close.',
  }),
  Object.freeze({
    id: 'E188-I02',
    priority: 'P0',
    requirement:
      'Separate the 0x8335 inventory spell-cast contract, 0x805e item-use contract and Web JSON inventory.use adapter at transport and domain boundaries.',
    sourceRefs: Object.freeze(['E170', 'E178', 'E106']),
    residualIds: Object.freeze(['E188-R03', 'E188-R04']),
    dependsOn: Object.freeze(['E188-I01']),
    prohibitedShortcut:
      'Do not route scroll consumption through the 0x805e artbook/dye handler or claim the JSON event is an original binary frame.',
    acceptanceEvidence:
      'Contract tests prove 0x8335 category/slot fields and 0x805e type 6/8-only dispatch through independent routes.',
  }),
  Object.freeze({
    id: 'E188-I03',
    priority: 'P0',
    requirement:
      'Implement 0x8335 wire/domain fields with magic 0xb38c, declared length 8, wire length 12, conditional timecode, category u8@8, slot u16@10 and runtime proc_category-3 gate packet categories 5..7.',
    sourceRefs: Object.freeze(['E170', 'E178']),
    residualIds: Object.freeze(['E188-R01', 'E188-R02', 'E188-R04']),
    dependsOn: Object.freeze(['E188-I02']),
    prohibitedShortcut:
      'Do not leave wire+9 unspecified behavior implicit, invent a category outside 5..7, or accept packet category 4/8 for runtime category 3.',
    acceptanceEvidence:
      'Packet-field golden tests plus original client capture close E188-AV01 and E188-R01/R02.',
  }),
  Object.freeze({
    id: 'E188-I04',
    priority: 'P0',
    requirement:
      'Model scroll category 9 and non-scroll consumption exactly: notification mapping 3/4/5, packet 6 slot+1, stack clear/decrement, signed int16 charge, 0xffff no-save sentinel and no rollback after post-success failure.',
    sourceRefs: Object.freeze(['E170']),
    residualIds: Object.freeze(['E188-R04', 'E188-R08', 'E188-R11']),
    dependsOn: Object.freeze(['E188-I03']),
    prohibitedShortcut:
      'Do not treat raw 0x00ff as infinite, refund consumed items after arrival/save failure, or merge the scroll and non-scroll branches.',
    acceptanceEvidence:
      'E188-AV02 model fixtures and isolated server replay match every field and notification order.',
  }),
  Object.freeze({
    id: 'E188-I05',
    priority: 'P1',
    requirement:
      'Implement 0x805e artbook and dye semantics only after mapping UI intent and gap-byte policy: ignore selectedOrSelfId, read slotType/low slotNo byte, run validators and dispatch type 6/8 only.',
    sourceRefs: Object.freeze(['E106']),
    residualIds: Object.freeze(['E188-R03', 'E188-R09']),
    dependsOn: Object.freeze(['E188-I02']),
    prohibitedShortcut:
      'Do not turn 0x805e into a generic item-use RPC or assume itembase is never null.',
    acceptanceEvidence:
      'Artbook/250-slot/error-code and dye player+spawn+delete/save vectors pass with captured UI responses.',
  }),
  Object.freeze({
    id: 'E188-I06',
    priority: 'P0',
    requirement:
      'Model DropHeld and DestroyHeld as separate actions with distinct spawn lookup, state/substate gates, no_drop behavior, packet sizes, audit cause and downlink opcodes.',
    sourceRefs: Object.freeze(['E174', 'E106']),
    residualIds: Object.freeze(['E188-R05', 'E188-R07', 'E188-R09']),
    dependsOn: Object.freeze(['E188-I01']),
    prohibitedShortcut:
      'Do not expose one permanent-delete button as Drop/Destroy or copy unsafe packet-spawn binding into production without an explicit authorization decision.',
    acceptanceEvidence:
      'E188-AV08 fixtures, isolated audit/DB replay and two-client ground-item capture close the drop/destroy route.',
  }),
  Object.freeze({
    id: 'E188-I07',
    priority: 'P0',
    requirement:
      'Build a bidirectional mapping between Web named equip slots and original 0x8030 slotType/slotNo, including type-6 normalization, tail-save distinction and trade/helper boundaries.',
    sourceRefs: Object.freeze(['E174']),
    residualIds: Object.freeze(['E188-R06', 'E188-R10']),
    dependsOn: Object.freeze(['E188-I01']),
    prohibitedShortcut:
      'Do not hide slot mapping assumptions in SQL column names or skip trade/type-8/9/13/14 behavior as if it did not exist.',
    acceptanceEvidence:
      'Round-trip mapping table and E188-AV09 fixtures cover every accepted slot type, boundary and tail-save site.',
  }),
  Object.freeze({
    id: 'E188-I08',
    priority: 'P1',
    requirement:
      'Consume the 11,761-row Item attribute census with tri-state helper results: 315 no_drop rows, reject only attribute result 1, and keep Drop versus Destroy no_drop asymmetry explicit.',
    sourceRefs: Object.freeze(['E174']),
    residualIds: Object.freeze(['E188-R05', 'E188-R07']),
    dependsOn: Object.freeze(['E188-I06']),
    prohibitedShortcut:
      'Do not use a truthy check that treats -1 or 0 as rejection, and do not add a Destroy no_drop gate without evidence.',
    acceptanceEvidence:
      'Census-derived fixtures test outer/bag matches, unsupported slots (-1), no match (0) and match (1) for Drop and Destroy.',
  }),
  Object.freeze({
    id: 'E188-I09',
    priority: 'P1',
    requirement:
      'Define an explicit durability boundary for resources, consumed items, player position, equipment and audit; do not claim SQLite transactions equal original dirty-bit/pulse scheduling.',
    sourceRefs: Object.freeze(['E174', 'E170']),
    residualIds: Object.freeze(['E188-R08', 'E188-R10']),
    dependsOn: Object.freeze(['E188-I04', 'E188-I06', 'E188-I07']),
    prohibitedShortcut:
      'Do not silently compensate or roll back original no-refund behavior without recording a product divergence, or claim no-ACK server saves are ACKed.',
    acceptanceEvidence:
      'Failure-injection replay proves final state, audit rows, save queue state and reconnect result for every transaction boundary.',
  }),
  Object.freeze({
    id: 'E188-I10',
    priority: 'P1',
    requirement:
      'Preserve W067 Item Card continuity and server-usable gating while adding new actions; equipped rows remain unequip-only until their original route is evidence-closed, and unsupported items remain discard-only.',
    sourceRefs: Object.freeze(['RF-W067', 'RF-W061', 'E178']),
    residualIds: Object.freeze(['E188-R04', 'E188-R05', 'E188-R09', 'E188-R11']),
    dependsOn: Object.freeze(['E188-I02', 'E188-I05', 'E188-I06', 'E188-I07']),
    prohibitedShortcut:
      'Do not regress pinned-card reopen, erase remaining-quantity feedback, or expose engineering identifiers in player-facing copy.',
    acceptanceEvidence:
      'W067/W061 regressions remain green and new actions appear only behind evidence-backed capability flags.',
  }),
  Object.freeze({
    id: 'E188-I11',
    priority: 'P0',
    requirement:
      'Create a read-only-first runtime capture and isolated replay harness binding original client gestures, packets, server state, DB audit/save behavior and two-client concurrency to one epoch.',
    sourceRefs: Object.freeze(['E188-R01', 'E188-R02', 'E188-R03', 'E188-R10']),
    residualIds: Object.freeze(['E188-R01', 'E188-R02', 'E188-R03', 'E188-R07', 'E188-R10']),
    dependsOn: Object.freeze(['E188-I01']),
    prohibitedShortcut:
      'Do not embed credentials, write the deployed database, synthesize missing frames or close residuals from a skipped capture step.',
    acceptanceEvidence:
      'All E188 acceptance vectors have one synchronized capture/replay record with raw frames, state diffs and UI output.',
  }),
  Object.freeze({
    id: 'E188-I12',
    priority: 'P1',
    requirement:
      'Keep the 44 unresolved proc_category=inventory items fail-closed and plan promotion family-by-family only after E170/E176/E178 effect, numeric, buff and lifecycle evidence closes.',
    sourceRefs: Object.freeze(['E178', 'E170', 'RF-W067']),
    residualIds: Object.freeze(['E188-R11']),
    dependsOn: Object.freeze(['E188-I04', 'E188-I10']),
    prohibitedShortcut:
      'Do not open all inventory items based on shared category, charge or icon metadata.',
    acceptanceEvidence:
      'The supported/unsupported matrix remains 42/44 until a named family has closed runtime evidence and browser/server fixtures.',
  }),
]);

function artifactBase(artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[artifact],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    evidenceGrade: ROUND.evidenceGrade,
    staticOnly: true,
    runtimeClaim: false,
    purpose,
  };
}

function byId(rows) {
  return Object.fromEntries(rows.map((row) => [row.id, row]));
}

export function buildClientUiProtocolContract({
  binaryAnchors,
  upstream,
  modelFixtures,
}) {
  const spans = byId(binaryAnchors.client.spans);
  const e174 = upstream.facts.E174;
  const e178 = upstream.facts.E178;
  const packets = [
    {
      id: 'item_cast_8335',
      direction: 'client-to-zoned',
      opcode: '0x8335',
      opcodeDecimal: 0x8335,
      handler: 'DoUpItemCast',
      builderAnchorId: 'item_cast_builder',
      builderAddress: spans.item_cast_builder.address,
      builderBytes: spans.item_cast_builder.bytes,
      builderSha256: spans.item_cast_builder.sha256,
      magic: 0xb38c,
      declaredLength: 8,
      wireBytes: 12,
      declaredPayloadBytes: 8,
      payloadBytesAfterHeader: 4,
      fields: [
        { offset: 0, bytes: 2, name: 'magic', constrained: true, value: 0xb38c },
        { offset: 2, bytes: 2, name: 'declaredLength', constrained: true, value: 8 },
        { offset: 4, bytes: 2, name: 'opcode', constrained: true, value: 0x8335 },
        {
          offset: 6,
          bytes: 2,
          name: 'timecode',
          constrained: false,
          condition: 'written only when client timer [this+0x14] is non-null',
        },
        { offset: 8, bytes: 1, name: 'packetCategory', constrained: true },
        {
          offset: 9,
          bytes: 1,
          name: 'unresolvedByte',
          constrained: false,
          boundary: 'pinned layout does not assign semantics; capture before claiming a fixed value',
        },
        { offset: 10, bytes: 2, name: 'slot', constrained: true, endianness: 'little' },
      ],
      clientProducers: {
        eventCase: spans.item_cast_event_case,
        eventToBuilderCall: binaryAnchors.client.calls.find(
          (entry) => entry.id === 'event_case_to_item_cast_builder',
        ),
        inventoryUiProducerStatus: 'open',
        producerBoundary: 'event-or-hotkey-case-to-builder-only',
      },
      serverGateSummary: {
        runtimeProcCategory: 3,
        acceptedPacketCategories: [5, 6, 7],
        rejectedExamples: [4, 8],
      },
    },
    {
      id: 'use_item_805e',
      direction: 'client-to-zoned',
      opcode: '0x805e',
      opcodeDecimal: 0x805e,
      handler: 'DoUpUseItem',
      builderAnchorId: 'use_item_builder',
      builderAddress: spans.use_item_builder.address,
      builderBytes: spans.use_item_builder.bytes,
      builderSha256: spans.use_item_builder.sha256,
      magic: 0xb38c,
      declaredLength: 10,
      wireBytes: 14,
      declaredPayloadBytes: 10,
      payloadBytesAfterHeader: 6,
      fields: [
        { offset: 0, bytes: 2, name: 'magic', constrained: true, value: 0xb38c },
        { offset: 2, bytes: 2, name: 'declaredLength', constrained: true, value: 10 },
        { offset: 4, bytes: 2, name: 'opcode', constrained: true, value: 0x805e },
        { offset: 6, bytes: 2, name: 'timecode', constrained: false, condition: 'timer non-null' },
        {
          offset: 8,
          bytes: 2,
          name: 'selectedOrSelfId',
          constrained: true,
          serverRead: false,
        },
        { offset: 10, bytes: 1, name: 'slotType', constrained: true, serverRead: true },
        {
          offset: 11,
          bytes: 1,
          name: 'uninitializedGapByte',
          constrained: false,
          serverRead: false,
        },
        {
          offset: 12,
          bytes: 2,
          name: 'slotNo',
          constrained: true,
          serverRead: 'low byte only',
        },
      ],
      clientCall: binaryAnchors.client.calls.find(
        (entry) => entry.id === 'item_use_caller_to_use_item_builder',
      ),
      semanticBoundary:
        'Dedicated artbook-scribe/hair-dye item-use route; not a generic consumable spell-cast substitute.',
    },
    {
      id: 'take_held_8030',
      direction: 'client-to-zoned',
      opcode: '0x8030',
      opcodeDecimal: 0x8030,
      handler: 'DoUpTakeHeld',
      builderAnchorId: 'take_held_builder',
      builderAddress: spans.take_held_builder.address,
      builderBytes: spans.take_held_builder.bytes,
      builderSha256: spans.take_held_builder.sha256,
      magic: 0xb38c,
      declaredLength: 8,
      wireBytes: 12,
      declaredPayloadBytes: 8,
      payloadBytesAfterHeader: 4,
      fields: [
        { offset: 6, bytes: 2, name: 'timecode', constrained: false, condition: 'timer non-null' },
        { offset: 8, bytes: 2, name: 'spawnId', constrained: true },
        { offset: 10, bytes: 1, name: 'slotType', constrained: true },
        { offset: 11, bytes: 1, name: 'slotNo', constrained: true },
      ],
      callSites: [
        binaryAnchors.client.calls.find((entry) => entry.id === 'take_call_a'),
        binaryAnchors.client.calls.find((entry) => entry.id === 'take_call_b'),
      ],
    },
    {
      id: 'drop_held_8029',
      direction: 'client-to-zoned',
      opcode: '0x8029',
      opcodeDecimal: 0x8029,
      handler: 'DoUpDropHeld',
      builderAnchorId: 'drop_held_builder',
      builderAddress: spans.drop_held_builder.address,
      builderBytes: spans.drop_held_builder.bytes,
      builderSha256: spans.drop_held_builder.sha256,
      magic: 0xb38c,
      declaredLength: 6,
      wireBytes: 10,
      declaredPayloadBytes: 6,
      payloadBytesAfterHeader: 2,
      fields: [
        { offset: 6, bytes: 2, name: 'timecode', constrained: false, condition: 'timer non-null' },
        { offset: 8, bytes: 2, name: 'spawnId', constrained: true },
      ],
      callSite: binaryAnchors.client.calls.find((entry) => entry.id === 'drop_call'),
    },
    {
      id: 'destroy_held_802f',
      direction: 'client-to-zoned',
      opcode: '0x802f',
      opcodeDecimal: 0x802f,
      handler: 'DoUpDestroyHeld',
      builderAnchorId: 'destroy_held_builder',
      builderAddress: spans.destroy_held_builder.address,
      builderBytes: spans.destroy_held_builder.bytes,
      builderSha256: spans.destroy_held_builder.sha256,
      magic: 0xb38c,
      declaredLength: 6,
      wireBytes: 10,
      declaredPayloadBytes: 6,
      payloadBytesAfterHeader: 2,
      fields: [
        { offset: 6, bytes: 2, name: 'timecode', constrained: false, condition: 'timer non-null' },
        { offset: 8, bytes: 2, name: 'spawnId', constrained: true },
      ],
      callSite: binaryAnchors.client.calls.find((entry) => entry.id === 'destroy_call'),
    },
    {
      id: 'pick_item_8013',
      direction: 'client-to-zoned',
      opcode: '0x8013',
      opcodeDecimal: 0x8013,
      handler: 'DoUpPickItem',
      builderAnchorId: 'pick_item_builder',
      builderAddress: spans.pick_item_builder.address,
      builderBytes: spans.pick_item_builder.bytes,
      builderSha256: spans.pick_item_builder.sha256,
      magic: 0xb38c,
      declaredLength: 10,
      wireBytes: 14,
      declaredPayloadBytes: 10,
      payloadBytesAfterHeader: 6,
      fields: [
        { offset: 8, bytes: 2, name: 'spawnId' },
        { offset: 10, bytes: 1, name: 'arg1' },
        { offset: 11, bytes: 1, name: 'uninitializedGapByte' },
        { offset: 12, bytes: 2, name: 'arg2' },
      ],
      callSite: binaryAnchors.client.calls.find((entry) => entry.id === 'pick_call'),
      scopeNote: 'Related ground/internal/bank/loot route inherited from E174; not the primary use/discard/equip target.',
    },
  ];
  return {
    ...artifactBase(
      'client-ui-protocol-contract.json',
      'Freeze original client packet layouts, direct call sites, action/keymap routing and unresolved input-producer boundaries.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    framing: {
      commonHeaderBytes: 8,
      wireBytesFormula: 'declaredLength + 4',
      declaredPayloadBytesFormula: 'declaredLength',
      payloadBytesAfterHeaderFormula: 'declaredLength - 4',
      payloadNamingBoundary:
        'Frozen E178 names the entire declaredLength (8 for 0x8335) payloadBytes; E106 calls declaredLength - 4 the payload after the magic/length prefix. E188 records both without renaming either upstream field.',
      nullableClientTimecode:
        'Builders write wire+6..7 only when the client timer is non-null; null-timer residue remains unmapped.',
    },
    packets,
    routing: {
      actionSummary: upstream.documents.e174Contract.clientRouting.actionSummary,
      actionTable: upstream.documents.e174Contract.clientRouting.actionTable,
      keymap: upstream.documents.e174Contract.clientRouting.keymap,
      conflictStatus: 'open',
      conflictResidualId: 'E188-R01',
    },
    internalByteAnchors: binaryAnchors.client.internalAnchors,
    directCallAnchors: binaryAnchors.client.calls,
    modelFixtures: modelFixtures.packetFixtures,
    evidenceLineage: {
      E106: {
        handlingContract: '0x8006/0x8029/0x805e static handler contract',
        residualCount: upstream.facts.E106.residualCount,
      },
      E170: {
        targetItemRows: upstream.facts.E170.targetItemRows,
        targetArtRows: upstream.facts.E170.targetArtRows,
        scrollConsumption: upstream.facts.E170.scrollCategory9,
        nonScrollConsumption: upstream.facts.E170.nonScrollCategory13,
        residualCount: upstream.facts.E170.residualCount,
      },
      E174: {
        clientBuilders: upstream.documents.e174Contract.clientBuilderInventory.length,
        callSites: upstream.documents.e174Contract.clientPackets.callSites.total,
        itemRows: e174.itemRows,
        noDropRows: e174.noDropRows,
        residualCount: e174.residualCount,
      },
      E178: {
        targetItemCount: e178.targetItemCount,
        targetArtCount: e178.targetArtCount,
        itemCastEventSpan: e178.clientBuilder,
        residualCount: e178.residualCount,
      },
    },
    explicitNonEquivalences: [
      '0x805e is not a generic consumable-use frame; it dispatches only item type 6 artbook and type 8 dye.',
      '0x8335 originates from an event/hotkey branch in static evidence; inventory UI gesture routing is not closed.',
      'The original 0x300b Destroy label does not resolve to the held-destroy builder branch; 0x300c does, while 0x3015 confirms into 0x300c.',
      'Unwritten timer/gap bytes are not asserted to be zero.',
    ],
  };
}

export function buildServerStateMachineContract({
  binaryAnchors,
  upstream,
  modelFixtures,
}) {
  const spans = byId(binaryAnchors.zoned.spans);
  const calls = byId(binaryAnchors.zoned.calls);
  const e170 = upstream.facts.E170;
  const e174 = upstream.facts.E174;
  const e178 = upstream.facts.E178;
  const e106 = upstream.facts.E106;
  return {
    ...artifactBase(
      'server-state-machine-contract.json',
      'Freeze zoned item-cast, item-use, Drop/Destroy/Take state machines, gates, audit and save boundaries.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    sharedTransport: {
      commonHeaderBytes: e106.transportHeaderBytes,
      wireFormula: e106.wireFormula,
      payloadFormula: e106.payloadFormula,
      queueCopyFormula: 'declaredLength + 8',
      responseConstructors:
        Object.keys(upstream.documents.e106Contracts.responseConstructors),
    },
    stateMachines: {
      itemCast_8335: {
        handler: 'DoUpItemCast',
        opcode: '0x8335',
        incomingSpan: spans.DoUpItemCast,
        successEndedSpan: spans.player_item_cast_success_ended,
        packetCategoriesAcceptedPublic: [0, 1, 2, 3, 4, 5, 6, 7],
        runtimeProc3Gate: 'packet category in 5..7 only; categories 4 and 8 rejected',
        runtimeProc2Gate: 'packet category 5 only',
        artZoneGate: upstream.documents.e170Contract.effectDispatchAndGates.artZoneGate,
        consumptionTiming: e170.downstreamOrder,
        consumption: {
          scrollCategory9: e170.scrollCategory9,
          scrollSessionEffects:
            upstream.documents.e170Contract.consumptionStateMachine.scrollSessionEffects,
          nonScrollCategory13: e170.nonScrollCategory13,
          unlimitedSentinel: e170.unlimitedSentinel,
          emptySlot:
            upstream.documents.e170Contract.consumptionStateMachine.emptySlot,
        },
        targetFamilies: {
          effect0Fireworks: e170.targetGroups.effect0Firework,
          effect109ResetSkill: e170.targetGroups.effect109ResetSkill,
          effect1And24: e170.targetGroups.effect1And24,
          effect40Buff23: e170.targetGroups.effect40Buff23,
        },
        residualBoundary:
          'Effect0 client playback, effect40 mount lifecycle, numeric/x87/RNG and live notification ordering remain open.',
      },
      useItem_805e: {
        handler: 'DoUpUseItem',
        opcode: '0x805e',
        handlerSpan: spans.DoUpUseItem,
        sessionSource: 'find_spawn_skey(session)',
        ignoresPayloadSelectedOrSelfId: true,
        payloadReads: [
          { payloadOffset: 2, wireOffset: 10, bytes: 1, name: 'slotType' },
          { payloadOffset: 4, wireOffset: 12, bytes: 1, name: 'slotNoLowByte' },
        ],
        gates: [
          'session spawn exists and ((spawn+4) & 0xfffe) == 2',
          '(spawn+0x170 & 0x200) == 0',
          'spawn+0x184 not in {4,5,6}',
          'is_valid_slotno(slotType,&slotNo) == 1',
          'get_items_idx(player,slotType,slotNo) >= 0',
          'held item instance and itembase exist',
        ],
        dispatch: [
          {
            itemType: 6,
            helper: 'process_artbook_scribe',
            helperSpan: spans.process_artbook_scribe,
          },
          {
            itemType: 8,
            helper: 'process_dye_hair',
            helperSpan: spans.process_dye_hair,
          },
        ],
        allOtherItemTypes: 'silent-return',
        staticDefects: [
          'find_itembase result is dereferenced before null check',
          'send_get_newscribeart leaves payload offsets 2..3 uninitialized',
        ],
        artbook: {
          containerMapping: [
            { requestSlotType: 5, baseSlotType: 3, slotNoTransform: 'identity' },
            { requestSlotType: 7, baseSlotType: 5, slotNoTransform: 'identity' },
            { requestSlotType: 6, baseSlotType: 4, slotNoTransform: '+1 after validator normalization' },
          ],
          errors: [0x7a, 0x7b, 0x7c, 0x7d, 0x7e, 0x7f, 0x80],
          fullSlotError: 4,
          spellbookSlotCount: 250,
          successOrder: [
            'passive_cast_art if itembase type == 5',
            'DoGetNewScribeArt',
            'delete item',
            'DoDeletePlayerItem',
            'request_save_player_spellbook',
            'request_save_player_item',
          ],
        },
        dye: {
          writes: ['item+0x9c -> player+0x51', 'item+0x9c -> spawn+0x145'],
          dirtyCalls: ['spawn_set_dirty_zonespawn', 'spawn_set_dirty_look'],
          response: 'DoDeletePlayerItem arg=1',
          visibleColorRangeCheck: false,
          saveRequests: ['request_save_player_basic', 'request_save_player_item'],
        },
      },
      dropHeld_8029: {
        handler: 'DoUpDropHeld',
        helper: 'drop_helditem_announce',
        opcode: '0x8029',
        handlerSpan: spans.DoUpDropHeld,
        helperSpan: spans.drop_helditem_announce,
        spawnLookup: 'find_spawn(packet.spawnId); session argument is not read',
        packetSpawnBindingResidualId: 'E188-R07',
        gates: e174.dropGates,
        helperGates: [
          'spawn masked type == 2',
          'held slot player+0x5c4 != 0',
          'find_session_spawnpointer(spawn) != null',
          'check_slot_item_attribute(spawn,6,8,2) != 1',
        ],
        noDropDecision: {
          helperResultRejects: 1,
          helperResultContinues: [0, -1],
          messageOnReject: { opcode: 0xc7, args: [0x82, 0x10] },
        },
        mutationOrder: [
          'calc_items_weight_by_slottypeno(spawn,6,8)',
          'dec_player_items_weight(spawn,weight)',
          'make_item_from_playerslot(spawn,6,8)',
          'add_item(item)',
          'make_spawn_item(item)',
          'add_spawn(spawnItem)',
          'send_zone_spawn_all(spawnItem)',
          'DoDropHeld 0x49 carrying packet.spawnId',
          'db_log Action=4,Cause=11,ObjectType=2,Object=held instance ID',
          'count_itemins + nwlog',
          'request_save_player_item',
        ],
        rollbackBoundary:
          'Weight is decremented before allocation; spawn allocation failure frees only temporary item and has no visible weight/global-list rollback.',
        audit: e174.dropAudit,
        saveRequest: e174.saveRequest,
        callAnchors: [
          calls.drop_find_spawn,
          calls.drop_attribute_check,
          calls.drop_msg_no_arg,
          calls.drop_make_spawn_item,
          calls.drop_downlink,
          calls.drop_db_log,
          calls.drop_save_item,
        ],
      },
      destroyHeld_802f: {
        handler: 'DoUpDestroyHeld',
        opcode: '0x802f',
        handlerSpan: spans.DoUpDestroyHeld,
        spawnLookup: 'find_spawn_skey(session)',
        gates: e174.destroyGates,
        noDropCheck: e174.destroyNoDropCheck,
        mutationOrder: [
          'resolve held item instance and instance ID',
          'db_log Action=4,Cause=15,ObjectType=2,Object=held instance ID',
          'del_item_by_slottypeno; zero result exits after audit',
          'DoDestroyHeld 0x4a carrying packet.spawnId',
          'request_save_player_item',
          'nwlog deletion count',
        ],
        audit: e174.destroyAudit,
        saveRequest: e174.saveRequest,
        callAnchors: [
          calls.destroy_find_session_spawn,
          calls.destroy_db_log,
          calls.destroy_delete_item,
          calls.destroy_downlink,
          calls.destroy_save_item,
        ],
      },
      takeHeld_8030: {
        handler: 'DoUpTakeHeld',
        opcode: '0x8030',
        handlerSpan: spans.DoUpTakeHeld,
        spawnLookup: 'find_spawn_skey(session)',
        validatorSpan: spans.is_valid_slotno,
        normalization: e174.takeNormalization,
        gates: upstream.documents.e174Contract.takeContract.gates,
        castingGates: upstream.documents.e174Contract.takeContract.castingGates,
        helperDispatch: e174.takeDispatch,
        tailSaveSites: e174.takeTailSaveSites,
        trade: upstream.documents.e174Contract.takeContract.tradeStateModel,
        tradeTail: e174.takeTradeTail,
        callAnchors: [
          calls.take_validate_slot,
          calls.take_find_session_spawn,
          calls.take_auto_helper,
          calls.take_auto_save,
          calls.take_equip_helper,
          calls.take_equip_save,
          calls.take_bslot_helper,
          calls.take_bslot_save,
        ],
      },
    },
    slotAndAttributeContract: {
      scopeTypes:
        upstream.documents.e174Contract.slotAndAttributeContract.getSlotPointer.ruleTable
          .map((entry) => entry.slotType),
      getSlotPointer: upstream.documents.e174Contract.slotAndAttributeContract.getSlotPointer,
      checkSlotItemAttribute:
        upstream.documents.e174Contract.slotAndAttributeContract.checkSlotItemAttribute,
      bagScan: upstream.documents.e174Contract.slotAndAttributeContract.bagScan,
    },
    itemCensus: {
      geometry: upstream.documents.e174Contract.itemCensus.geometry,
      attributeCounts: e174.attributes,
      featureRows: e174.featureRows,
      noDropRows: e174.noDropRows,
      noDropByCategory: e174.noDropByCategory,
    },
    persistenceAndAudit: {
      dbLogSpan: spans.db_log,
      requestSavePlayerItemSpan: spans.request_save_player_item,
      requestSavePlayerItem: e174.saveRequest,
      dbLog: upstream.documents.e174Contract.persistenceAndAudit.dbLog,
      savePlayer: upstream.documents.e174Contract.persistenceAndAudit.savePlayer,
      outstandingResidualIds: ['E188-R08', 'E188-R10'],
    },
    responseCodes: {
      dropDownlink: '0x0049',
      destroyDownlink: '0x004a',
      deletePlayerItem: '0x0079',
      queryPickNoDrop: '0x00f6',
      noArg: '0x00c7',
      artbookErrors: ['0x7a', '0x7b', '0x7c', '0x7d', '0x7e', '0x7f', '0x80'],
      uiBindingStatus: 'open in E188-R09',
    },
    modelFixtures,
    evidenceLineage: {
      E106: e106,
      E170: {
        assertions: e170.assertions,
        targetItemRows: e170.targetItemRows,
        targetArtRows: e170.targetArtRows,
      },
      E174: {
        assertions: e174.assertions,
        modelAssertions: e174.modelAssertions,
        packetCases: e174.packetCases,
      },
      E178: {
        assertions: e178.assertions,
        excludedProcCategory4: e178.excludedProcCategory4,
        excludedFamilyCounts: e178.excludedFamilyCounts,
      },
    },
    prohibitedClaims: [
      'A static state-machine model does not prove live packet delivery, client rendering or database durability.',
      'Drop and Destroy are not interchangeable.',
      'The 0x805e handler is not a generic consumable-use route.',
      'A saved dirty pulse does not imply synchronous database persistence or ACK.',
    ],
  };
}

export function buildW067GapAudit({ upstream, sourceAnalysis }) {
  const sourceContract = sourceAnalysis.sourceContract;
  const findings = WEB_GAP_FINDING_SPECS.map((spec) => ({
    ...spec,
    status: 'open',
    runtimeClosed: false,
    evidenceGrade: 'B',
    runtimeClaim: false,
  }));
  const w067 = sourceContract.w067Evidence;
  return {
    ...artifactBase(
      'w067-current-web-gap-audit.json',
      'Audit current Web W067 continuity behavior against original use, Drop/Destroy/Take and persistence contracts without claiming equivalence.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    w067Evidence: {
      ...w067,
      reportPinId: 'w067_report',
      unitTestPinId: 'w067_test',
      browserScriptPinId: 'w067_browser_script',
      witnessPinId: 'w067_witness',
      w061RegressionReportPinId: 'w061_report',
      continuityFixesConfirmed: [
        'supported scroll card shows use+discard with correct category copy',
        'unresolved firecracker stays fail-closed and discardable',
        'bag container card uses container copy and discard only',
        'same-name deletion reports remaining inventory quantity',
        'unequip/equip reopens the pinned inventory item card',
        'unequipped former headgear can be permanently deleted',
        'supported teleport scroll consumes after casting and persists through reconnect',
      ],
      nonEquivalenceBoundary:
        'W067 is a forward UI/action continuity repair for the Web compatibility path; it does not implement original 0x8335/0x8029/0x802f/0x8030 wire or held-slot semantics.',
    },
    sourceContract,
    findings,
    summary: {
      sourcePinCount: sourceContract.sourcePinCount,
      sourceAnchorCount: sourceContract.anchorCount,
      findingCount: findings.length,
      openFindingCount: findings.length,
      runtimeClosedFindingCount: 0,
      supportedInventoryItems: sourceContract.plannerScope.supportedInventoryItems,
      unsupportedInventoryItems: sourceContract.plannerScope.unsupportedInventoryItems,
      inventoryProcCatalogItems: sourceContract.plannerScope.inventoryProcCatalogItems,
      w067WitnessAssertionsPassed: w067.assertions.passed,
      w067WitnessAssertionsTotal: w067.assertions.total,
      runtimeClaim: false,
      staticOnly: true,
    },
    prohibitedClaims: [
      'W067 permanent deletion is original DropHeld or DestroyHeld.',
      'Web JSON inventory.use is protocol-equivalent to 0x8335.',
      'Named equipSlot strings are equivalent to original slotType/slotNo.',
      'Passing browser continuity scenarios closes any E188 runtime residual.',
    ],
  };
}

export function buildResidualsAndAcceptanceDocument() {
  const residualIds = RESIDUAL_SPECS.map((entry) => entry.id);
  const residualCoverage = RESIDUAL_SPECS.map((entry) => ({
    residualId: entry.id,
    acceptanceVectorIds: ACCEPTANCE_VECTOR_SPECS
      .filter((vector) => vector.residualIds.includes(entry.id))
      .map((vector) => vector.id),
    implementationRequirementIds: IMPLEMENTATION_REQUIREMENT_SPECS
      .filter((requirement) => requirement.residualIds.includes(entry.id))
      .map((requirement) => requirement.id),
  }));
  return {
    ...artifactBase(
      'residuals-and-acceptance.json',
      'Register all open E188 residuals and deterministic acceptance vectors without closing any runtime obligation.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    summary: {
      residualCount: RESIDUAL_SPECS.length,
      openResidualCount: RESIDUAL_SPECS.filter((entry) => entry.status === 'open').length,
      closedResidualCount: RESIDUAL_SPECS.filter((entry) => entry.status !== 'open').length,
      acceptanceVectorCount: ACCEPTANCE_VECTOR_SPECS.length,
      implementationRequirementCount: IMPLEMENTATION_REQUIREMENT_SPECS.length,
      runtimeClaim: false,
      staticOnly: true,
    },
    residuals: RESIDUAL_SPECS,
    residualIds,
    acceptanceVectors: ACCEPTANCE_VECTOR_SPECS,
    coverage: {
      byResidual: residualCoverage,
      allResidualsHaveAcceptance: residualCoverage.every(
        (entry) => entry.acceptanceVectorIds.length > 0,
      ),
      allResidualsHaveImplementationOwner: residualCoverage.every(
        (entry) => entry.implementationRequirementIds.length > 0,
      ),
    },
    closurePolicy: {
      staticSynthesisClosesResiduals: false,
      residualStatusFixedToOpen: true,
      requiredForClosure: [
        'original client gesture or packet capture',
        'original server state/notification/audit trace',
        'isolated database failure/reconnect replay',
        'client UI binding and visible feedback evidence',
        'implementation requirement acceptance record',
      ],
      closureAuthority: 'external runtime evidence plus verified product acceptance',
      autoDowngradeAllowed: false,
    },
    prohibitedClaims: [
      'Static E188 evidence closes a runtime residual.',
      'A deterministic model substitutes for live client/server/DB observation.',
      'A forward Web implementation may be called 1:1 before its residual and acceptance vector close.',
    ],
  };
}

export function buildImplementationContract() {
  const requirements = IMPLEMENTATION_REQUIREMENT_SPECS.map((spec) => ({
    ...spec,
    implementationStatus: 'open-evidence-gated',
    acceptanceVectorIds: ACCEPTANCE_VECTOR_SPECS
      .filter((vector) => vector.residualIds.some((id) => spec.residualIds.includes(id)))
      .map((vector) => vector.id),
  }));
  const requirementIds = requirements.map((entry) => entry.id);
  const requirementsById = byId(requirements);
  const dependencyOrder = requirementIds.map((id, index) => ({
    order: index + 1,
    requirementId: id,
    priority: requirementsById[id].priority,
    dependsOn: requirementsById[id].dependsOn,
  }));
  return {
    ...artifactBase(
      'implementation-contract.json',
      'Translate E188 original evidence and Web gaps into ordered, evidence-gated implementation requirements.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    implementationRequirements: requirements,
    requirementIds,
    dependencyOrder,
    releasePolicy: {
      originalEvidenceFirst: true,
      productCodeModifiedByThisRound: false,
      versionMappingRequiredForForwardChange: true,
      everyForwardChangeMustMapToEvidenceId: true,
      everyForwardChangeMustMapToAcceptanceVector: true,
      everyForwardChangeMustMapToReleaseVersion: true,
      residualClosureRequiresRuntimeEvidence: true,
      unsupportedInventoryItemsRemainFailClosed: true,
      currentWebSupportedInventoryItems: 42,
      currentWebUnsupportedInventoryItems: 44,
    },
    guardrails: [
      'Never conflate 0x8335 with 0x805e.',
      'Never conflate DropHeld, DestroyHeld, TakeHeld and Web permanent delete.',
      'Never treat JSON text transport as wire-identical to original binary frames.',
      'Never claim dirty-bit/pulse scheduling from SQLite transaction success.',
      'Never enable an unresolved inventory effect in Item Card.',
    ],
  };
}

function buildEvidenceDocument({
  pinned,
  binaryAnchors,
  upstream,
  sourceAnalysis,
  clientContract,
  serverContract,
  webAudit,
  residuals,
  implementation,
  totals,
}) {
  const sourceContract = sourceAnalysis.sourceContract;
  return {
    ...artifactBase(
      'evidence.json',
      'Bind all E188 frozen inputs, direct binary anchors, upstream manifests, current Web source evidence and totals.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    inputPins: pinned.entries,
    deliverables: {
      verifier: SCRIPT_RELATIVE_PATH,
      test: TEST_RELATIVE_PATH,
      report: REPORT_RELATIVE_PATH,
      outputSetMember: {
        verifier: false,
        test: false,
        report: false,
      },
    },
    upstreamCrossCheck: upstream.upstreamCrossChecks,
    upstreamManifestChecks: upstream.upstreamManifestChecks,
    binaryAnchors,
    currentWeb: {
      sourcePins: sourceContract.pins,
      anchors: sourceContract.anchors,
      protocolTokenSearch: sourceContract.protocolTokenSearch,
      plannerScope: sourceContract.plannerScope,
      realtimeTransport: sourceContract.realtimeTransport,
      httpInventoryRoutes: sourceContract.httpInventoryRoutes,
      sqliteInventorySchema: sourceContract.sqliteInventorySchema,
      sqliteStoreOperations: sourceContract.sqliteStoreOperations,
      itemCardAndClientActions: sourceContract.itemCardAndClientActions,
      w067Evidence: sourceContract.w067Evidence,
    },
    staticFacts: {
      originalClient: {
        builderCount: clientContract.packets.length,
        actionEntryCount: upstream.documents.e174Contract.clientRouting.actionTable.entries.length,
        keymapConflictOpen: true,
        inventoryUiProducerOpen: true,
        eventCaseSpan: binaryAnchors.client.spans.find(
          (entry) => entry.id === 'item_cast_event_case',
        ),
      },
      originalServer: {
        itemCastSpan: binaryAnchors.zoned.spans.find(
          (entry) => entry.id === 'DoUpItemCast',
        ),
        useItemSpan: binaryAnchors.zoned.spans.find(
          (entry) => entry.id === 'DoUpUseItem',
        ),
        dropSpan: binaryAnchors.zoned.spans.find(
          (entry) => entry.id === 'DoUpDropHeld',
        ),
        destroySpan: binaryAnchors.zoned.spans.find(
          (entry) => entry.id === 'DoUpDestroyHeld',
        ),
        takeSpan: binaryAnchors.zoned.spans.find(
          (entry) => entry.id === 'DoUpTakeHeld',
        ),
        itemRows: upstream.facts.E174.itemRows,
        noDropRows: upstream.facts.E174.noDropRows,
        dropSubstate13Rejected: true,
        destroySubstate13Allowed: true,
        destroyNoDropCheckPresent: false,
        requestSaveDirtyMask: upstream.facts.E174.saveRequest.dirtyMask,
        requestSaveImmediateDatabaseWrite: false,
      },
      currentWeb: {
        sourceFileCount: sourceContract.sourcePinCount,
        anchorCount: sourceContract.anchorCount,
        binaryFramesImplemented: false,
        jsonWsInventoryUse: true,
        permanentDeleteOnly: true,
        sqliteTransactionPerOperation: true,
        supportedInventoryItems: sourceContract.plannerScope.supportedInventoryItems,
        unsupportedInventoryItems: sourceContract.plannerScope.unsupportedInventoryItems,
        inventoryProcCatalogItems: sourceContract.plannerScope.inventoryProcCatalogItems,
        w067BrowserAssertions:
          sourceContract.w067Evidence.assertions.passed
          / sourceContract.w067Evidence.assertions.total,
        w067BrowserScenarios: sourceContract.w067Evidence.scenarioCount,
      },
      residualAndImplementation: {
        residualCount: residuals.summary.residualCount,
        openResidualCount: residuals.summary.openResidualCount,
        acceptanceVectorCount: residuals.summary.acceptanceVectorCount,
        implementationRequirementCount:
          implementation.implementationRequirements.length,
        gapFindingCount: webAudit.summary.findingCount,
      },
    },
    totals,
    outputSet: {
      expectedFiles: [...OUTPUT_NAMES],
      contentFiles: [...CONTENT_OUTPUT_NAMES],
      schemas: { ...OUTPUT_SCHEMAS },
      reportPath: REPORT_RELATIVE_PATH,
      reportIsOutputSetMember: false,
      manifestSelfExcluded: true,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    prohibitedClaims: [
      'Static source and binary inspection proves original runtime behavior.',
      'The current Web inventory.use, permanent delete or named equip slots are original protocol equivalents.',
      'W067 browser continuity passes establish original packet/state-machine parity.',
      'Any E188 runtime residual is closed by this round.',
    ],
  };
}

function sameJson(left, right) {
  return stableJson(left) === stableJson(right);
}

function expectCheck(checks, id, condition, detail = '') {
  checks.push({
    id,
    passed: Boolean(condition),
    detail: condition ? '' : detail,
  });
}

function requireCondition(condition, code, detail) {
  if (!condition) throw new E188Error(code, detail);
}

function exactStringSet(values) {
  return Array.isArray(values)
    && values.every((entry) => typeof entry === 'string' && entry.length > 0)
    && new Set(values).size === values.length;
}

function idsMatch(rows, expectedIds) {
  return Array.isArray(rows) && sameJson(rows.map((row) => row.id), expectedIds);
}

export function verifyArtifactInvariants({
  evidence,
  clientContract,
  serverContract,
  webAudit,
  residuals,
  implementation,
}) {
  const checks = [];
  const add = (id, condition, detail = '') => (
    expectCheck(checks, id, condition, detail)
  );
  const metadataMatches = (document, fileName) => (
    document?.schema === OUTPUT_SCHEMAS[fileName]
      && document?.schemaVersion === SCHEMA_VERSION
      && document?.artifact === fileName
      && document?.evidenceId === ROUND.evidenceId
      && sameJson(document?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && document?.round === ROUND.round
      && document?.issue === ROUND.issue
      && document?.date === ROUND.date
      && document?.routeKey === ROUND.routeKey
      && sameJson(document?.routeIds, ROUND.routeIds)
      && document?.status === ROUND.status
      && document?.title === ROUND.title
      && document?.generatedAt === GENERATED_AT
      && document?.evidenceGrade === ROUND.evidenceGrade
      && document?.staticOnly === true
      && document?.runtimeClaim === false
      && typeof document?.purpose === 'string'
      && document.purpose.length > 0
  );

  add('E188-A001-evidence-metadata', metadataMatches(evidence, 'evidence.json'));
  add(
    'E188-A002-evidence-readonly-boundary',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY),
  );
  add('E188-A003-client-metadata', metadataMatches(
    clientContract,
    'client-ui-protocol-contract.json',
  ));
  add(
    'E188-A004-client-readonly-boundary',
    sameJson(clientContract?.readonlyBoundary, READONLY_BOUNDARY),
  );
  add('E188-A005-server-metadata', metadataMatches(
    serverContract,
    'server-state-machine-contract.json',
  ));
  add(
    'E188-A006-server-readonly-boundary',
    sameJson(serverContract?.readonlyBoundary, READONLY_BOUNDARY),
  );
  add(
    'E188-A007-web-metadata-and-boundary',
    metadataMatches(webAudit, 'w067-current-web-gap-audit.json')
      && sameJson(webAudit?.readonlyBoundary, READONLY_BOUNDARY),
  );
  add(
    'E188-A008-residuals-metadata',
    metadataMatches(residuals, 'residuals-and-acceptance.json'),
  );
  add(
    'E188-A009-residuals-readonly-boundary',
    sameJson(residuals?.readonlyBoundary, READONLY_BOUNDARY),
  );
  add('E188-A010-implementation-metadata', metadataMatches(
    implementation,
    'implementation-contract.json',
  ));
  add(
    'E188-A011-implementation-readonly-boundary',
    sameJson(implementation?.readonlyBoundary, READONLY_BOUNDARY),
  );

  const inputPins = evidence?.inputPins ?? [];
  add(
    'E188-A012-evidence-input-pins',
    inputPins.length === INPUT_PINS.length
      && new Set(inputPins.map((entry) => entry.id)).size === INPUT_PINS.length
      && new Set(inputPins.map((entry) => entry.path)).size === INPUT_PINS.length
      && sameJson(
        inputPins.map((entry) => [
          entry.id,
          entry.role,
          entry.path,
          entry.bytes,
          entry.lines,
          entry.sha256,
          entry.matched,
          entry.supersession ?? null,
        ]),
        INPUT_PINS.map((entry) => [
          entry.id,
          entry.role,
          entry.path,
          entry.bytes,
          entry.lines,
          entry.sha256,
          true,
          entry.supersession ?? null,
        ]),
      ),
  );
  add(
    'E188-A013-evidence-upstream-manifests',
    sameJson(
      (evidence?.upstreamManifestChecks ?? []).map((entry) => [
        entry.id,
        entry.manifestPath,
        entry.checked,
        entry.matched,
        entry.files.map((file) => [
          file.fileName,
          file.pinId,
          file.matched,
          file.bytes,
          file.lines,
          file.sha256,
        ]),
      ]),
      [
        [
          'E106',
          'field-map',
          4,
          4,
          [
            ['contracts.json', 'e106_contracts', true, 32_428, 1_010, 'c2aca45e2fae79fa47f753dd98bc3d59f551db375c3719e7cde1de0bf5140132'],
            ['residuals.json', 'e106_residuals', true, 11_969, 293, '7c3a7ed500949ff335da6770e44818d5c042e0d94454faa4e1510995b9a66fae'],
            ['evidence.json', 'e106_evidence', true, 175_303, 6_119, 'aeb68288729524b9514867990304909b3a668570cfdb08dad748da23655803ba'],
            ['schema.json', 'e106_schema', true, 4_274, 211, 'c70368bc976052306f5e9f5fa787b33ef3e81378ba1ccf5c3cd5509b383c2eee'],
          ],
        ],
        [
          'E170',
          'outputs-map',
          4,
          4,
          [
            ['contract.json', 'e170_contract', true, 21_709, 634, '03d5dfeb503e0c58533445ff2909f41c6dd4ef47e2a2fb057bb1409ae39c50fe'],
            ['evidence.json', 'e170_evidence', true, 1_368_121, 48_631, '8ed8b3e5d6ddc44b9f390bbfe36a01a3f3eb38a70f531c847d3cb715364de6fa'],
            ['residuals.json', 'e170_residuals', true, 4_949, 107, 'ba0cdf36283632a93be3964a18df5f369eea257977ebb33d08cfbcda4faf0d03'],
            ['schema.json', 'e170_schema', true, 3_386, 135, '58f8a3cb27950399e7d4d88ac930333c4ca1d51fa751f6333b1befb1ca28623d'],
          ],
        ],
        [
          'E174',
          'outputs-map',
          4,
          4,
          [
            ['contract.json', 'e174_contract', true, 51_814, 1_637, '66e9236f9ad18b330d79461f4d342ecc3ffacd35124bd0ac29dfbccf13749f21'],
            ['evidence.json', 'e174_evidence', true, 446_920, 15_147, 'c8f10674f435ed57d0f140f29b50a59515b22db60017396671a5bfb35eafd584'],
            ['residuals.json', 'e174_residuals', true, 7_932, 138, '2a9857f61cce45aac87f422244d31b5f52458db904b512bcb94ea70a10755b0e'],
            ['schema.json', 'e174_schema', true, 4_129, 176, '84f643af4a011e93dcd734b3f63fc5e33d9157c4a37d8e4db52d6e1ce60a1d72'],
          ],
        ],
        [
          'E178',
          'outputs-map',
          4,
          4,
          [
            ['contract.json', 'e178_contract', true, 117_555, 5_318, 'f31d62422947a9fda0b17ac5367ddfb945f91805a8b40c0ffd62e4078737a357'],
            ['evidence.json', 'e178_evidence', true, 627_535, 21_878, '50e8ad8c3ac4a0d0460cfb55ff5859ce551fdf1ac7754b78092e19008a781d2e'],
            ['residuals.json', 'e178_residuals', true, 5_181, 104, '5c9164656eab30ab863a47e959388f4f4ede73671028d2b56fb99d52676e61d5'],
            ['schema.json', 'e178_schema', true, 4_143, 180, 'b456662a2749517135e52dcb6f1518ea21d8597fd4a8b34b7ecc3ef29d0fc578'],
          ],
        ],
      ],
    ),
  );
  add(
    'E188-A014-evidence-upstream-residual-crosscheck',
    sameJson(
      (evidence?.upstreamCrossCheck ?? []).map((entry) => [
        entry.id,
        entry.residualCount,
        entry.residualOpenCount,
        entry.residualIds.length,
        entry.manifestCheck.checked,
        entry.manifestCheck.matched,
      ]),
      [
        ['E106', 10, 10, 10, 4, 4],
        ['E170', 7, 7, 7, 4, 4],
        ['E174', 13, 13, 13, 4, 4],
        ['E178', 9, 9, 9, 4, 4],
      ],
    ),
  );

  const binaryAnchors = evidence?.binaryAnchors;
  const clientAnchors = binaryAnchors?.client;
  const zonedAnchors = binaryAnchors?.zoned;
  add(
    'E188-A015-evidence-client-binary-format',
    clientAnchors?.format === 'PE32 little-endian i386'
      && clientAnchors?.imageBase === '0x00400000'
      && clientAnchors?.machine === 0x014c
      && clientAnchors?.optionalMagic === 0x010b
      && clientAnchors?.sectionCount === 5,
  );
  add(
    'E188-A016-evidence-client-spans',
    clientAnchors?.spans?.length === 7
      && sameJson(
        clientAnchors.spans.map((entry) => [
          entry.id,
          entry.address,
          entry.bytes,
          entry.sha256,
          entry.actualSha256,
          entry.matched,
        ]),
        CLIENT_SPAN_SPECS.map((entry) => [
          entry.id,
          hex32(entry.address),
          entry.bytes,
          entry.sha256,
          entry.sha256,
          true,
        ]),
      ),
  );
  add(
    'E188-A017-evidence-client-calls',
    clientAnchors?.calls?.length === 7
      && sameJson(
        clientAnchors.calls.map((entry) => [
          entry.id,
          entry.site,
          entry.target,
          entry.bytes,
          entry.actualBytes,
          entry.actualTarget,
          entry.matched,
        ]),
        CLIENT_CALL_SPECS.map((entry) => [
          entry.id,
          hex32(entry.site),
          hex32(entry.target),
          entry.bytes,
          entry.bytes,
          hex32(entry.target),
          true,
        ]),
      ),
  );
  add(
    'E188-A018-evidence-client-internal-anchors',
    clientAnchors?.internalAnchors?.length === 12
      && sameJson(
        clientAnchors.internalAnchors.map((entry) => [
          entry.id,
          entry.address,
          entry.bytes,
          entry.offsets,
          entry.occurrences,
          entry.matched,
        ]),
        [
          ['item_cast_magic', '0x004536e0', '66c74424048cb3', [11], 1, true],
          ['item_cast_declared_length', '0x004536e0', '66c74424060800', [53], 1, true],
          ['item_cast_opcode', '0x004536e0', '66c74424083583', [60], 1, true],
          ['item_cast_category_write', '0x004536e0', '8844240c', [67], 1, true],
          ['item_cast_slot_write', '0x004536e0', '66894c240e', [71], 1, true],
          ['use_item_magic', '0x00452eb0', '66c74424048cb3', [11], 1, true],
          ['use_item_declared_length', '0x00452eb0', '66c74424060a00', [51], 1, true],
          ['use_item_opcode', '0x00452eb0', '66c74424085e80', [58], 1, true],
          ['take_opcode', '0x00450c50', '66c74424083080', [58], 1, true],
          ['drop_opcode', '0x00450cd0', '66c74424082980', [57], 1, true],
          ['destroy_opcode', '0x00452320', '66c74424082f80', [57], 1, true],
          ['pick_opcode', '0x00450bd0', '66c74424081380', [58], 1, true],
        ],
      ),
  );
  add(
    'E188-A019-evidence-zoned-binary-format',
    zonedAnchors?.format === 'ELF32 little-endian ET_EXEC EM_386'
      && zonedAnchors?.machine === 3
      && zonedAnchors?.programHeaderCount === 6,
  );
  add(
    'E188-A020-evidence-zoned-spans',
    zonedAnchors?.spans?.length === 15
      && sameJson(
        zonedAnchors.spans.map((entry) => [
          entry.id,
          entry.address,
          entry.bytes,
          entry.sha256,
          entry.actualSha256,
          entry.matched,
        ]),
        ELF_SPAN_SPECS.map((entry) => [
          entry.id,
          hex32(entry.address),
          entry.bytes,
          entry.sha256,
          entry.sha256,
          true,
        ]),
      ),
  );
  add(
    'E188-A021-evidence-zoned-calls',
    zonedAnchors?.calls?.length === 21
      && sameJson(
        zonedAnchors.calls.map((entry) => [
          entry.id,
          entry.site,
          entry.target,
          entry.bytes,
          entry.actualBytes,
          entry.actualTarget,
          entry.matched,
        ]),
        ELF_CALL_SPECS.map((entry) => [
          entry.id,
          hex32(entry.site),
          hex32(entry.target),
          entry.bytes,
          entry.bytes,
          hex32(entry.target),
          true,
        ]),
      ),
  );
  add(
    'E188-A022-evidence-static-facts',
    evidence?.staticFacts?.originalClient?.builderCount === 6
      && evidence.staticFacts.originalClient.actionEntryCount === 6
      && evidence.staticFacts.originalClient.keymapConflictOpen === true
      && evidence.staticFacts.originalClient.inventoryUiProducerOpen === true
      && evidence.staticFacts.originalClient.eventCaseSpan?.id ===
        'item_cast_event_case'
      && evidence.staticFacts.originalServer?.dropSubstate13Rejected === true
      && evidence.staticFacts.originalServer?.destroySubstate13Allowed === true
      && evidence.staticFacts.originalServer?.destroyNoDropCheckPresent === false
      && evidence.staticFacts.originalServer?.requestSaveDirtyMask === '0x20'
      && evidence.staticFacts.originalServer?.requestSaveImmediateDatabaseWrite === false
      && evidence.staticFacts.currentWeb?.sourceFileCount === 6
      && evidence.staticFacts.currentWeb?.anchorCount === 39
      && evidence.staticFacts.currentWeb?.binaryFramesImplemented === false
      && evidence.staticFacts.currentWeb?.jsonWsInventoryUse === true
      && evidence.staticFacts.currentWeb?.permanentDeleteOnly === true
      && evidence.staticFacts.currentWeb?.sqliteTransactionPerOperation === true
      && evidence.staticFacts.currentWeb?.supportedInventoryItems === 42
      && evidence.staticFacts.currentWeb?.unsupportedInventoryItems === 44
      && evidence.staticFacts.currentWeb?.inventoryProcCatalogItems === 86
      && evidence.staticFacts.currentWeb?.w067BrowserAssertions === 1
      && evidence.staticFacts.currentWeb?.w067BrowserScenarios === 13
      && evidence.staticFacts.residualAndImplementation?.residualCount === 11
      && evidence.staticFacts.residualAndImplementation?.openResidualCount === 11
      && evidence.staticFacts.residualAndImplementation?.acceptanceVectorCount === 12
      && evidence.staticFacts.residualAndImplementation
        ?.implementationRequirementCount === 12
      && evidence.staticFacts.residualAndImplementation?.gapFindingCount === 11,
  );
  add(
    'E188-A023-evidence-totals',
    sameJson(evidence?.totals, {
      inputPins: 39,
      upstreamManifestChecks: 4,
      upstreamEvidenceFiles: 20,
      webSourceFiles: 6,
      clientSpans: 7,
      clientCalls: 7,
      clientInternalAnchors: 12,
      zonedSpans: 15,
      zonedCalls: 21,
      binaryAnchors: 62,
      packetContracts: 6,
      stateMachines: 5,
      webSourceAnchors: 39,
      webGapFindings: 11,
      residualCount: 11,
      openResidualCount: 11,
      acceptanceVectors: 12,
      implementationRequirements: 12,
      parentOpenResiduals: 39,
      w067WitnessAssertions: 13,
      itemRows: 11_761,
      noDropRows: 315,
    }),
  );
  add(
    'E188-A024-evidence-output-set-and-deliverables',
    sameJson(evidence?.outputSet?.expectedFiles, OUTPUT_NAMES)
      && sameJson(evidence?.outputSet?.contentFiles, CONTENT_OUTPUT_NAMES)
      && sameJson(evidence?.outputSet?.schemas, OUTPUT_SCHEMAS)
      && evidence?.outputSet?.reportPath === REPORT_RELATIVE_PATH
      && evidence?.outputSet?.reportIsOutputSetMember === false
      && evidence?.outputSet?.manifestSelfExcluded === true
      && evidence?.deliverables?.verifier === SCRIPT_RELATIVE_PATH
      && evidence?.deliverables?.test === TEST_RELATIVE_PATH
      && evidence?.deliverables?.report === REPORT_RELATIVE_PATH
      && sameJson(evidence?.deliverables?.outputSetMember, {
        verifier: false,
        test: false,
        report: false,
      })
      && sameJson(evidence?.report, {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      })
      && evidence?.prohibitedClaims?.length === 4,
  );

  const packets = clientContract?.packets ?? [];
  const packetById = Object.fromEntries(
    packets.map((packet) => [packet.id, packet]),
  );
  add(
    'E188-A025-client-packet-set',
    idsMatch(packets, [
      'item_cast_8335',
      'use_item_805e',
      'take_held_8030',
      'drop_held_8029',
      'destroy_held_802f',
      'pick_item_8013',
    ]),
  );
  add(
    'E188-A026-client-packet-lengths',
    sameJson(
      packets.map((packet) => [
        packet.id,
        packet.opcode,
        packet.handler,
        packet.declaredLength,
        packet.wireBytes,
        packet.declaredPayloadBytes,
        packet.payloadBytesAfterHeader,
        packet.payloadBytes,
      ]),
      [
        ['item_cast_8335', '0x8335', 'DoUpItemCast', 8, 12, 8, 4, undefined],
        ['use_item_805e', '0x805e', 'DoUpUseItem', 10, 14, 10, 6, undefined],
        ['take_held_8030', '0x8030', 'DoUpTakeHeld', 8, 12, 8, 4, undefined],
        ['drop_held_8029', '0x8029', 'DoUpDropHeld', 6, 10, 6, 2, undefined],
        ['destroy_held_802f', '0x802f', 'DoUpDestroyHeld', 6, 10, 6, 2, undefined],
        ['pick_item_8013', '0x8013', 'DoUpPickItem', 10, 14, 10, 6, undefined],
      ],
    ),
  );
  add(
    'E188-A027-client-framing-and-payload-naming',
    clientContract?.framing?.commonHeaderBytes === 8
      && clientContract.framing.wireBytesFormula === 'declaredLength + 4'
      && clientContract.framing.declaredPayloadBytesFormula === 'declaredLength'
      && clientContract.framing.payloadBytesAfterHeaderFormula ===
        'declaredLength - 4'
      && clientContract.framing.payloadNamingBoundary.includes('E178')
      && clientContract.framing.payloadNamingBoundary.includes('E106'),
  );
  add(
    'E188-A028-client-item-cast-layout',
    packetById.item_cast_8335?.magic === 0xb38c
      && packetById.item_cast_8335?.builderAddress === '0x004536e0'
      && packetById.item_cast_8335?.builderBytes === 101
      && packetById.item_cast_8335?.builderSha256 ===
        'a9d98105b0ed9be452ab2b3abb0f9dfc05f239689a27827830c720613cd214b3'
      && sameJson(
        packetById.item_cast_8335?.fields?.map((field) => [
          field.offset,
          field.bytes,
          field.name,
        ]),
        [
          [0, 2, 'magic'],
          [2, 2, 'declaredLength'],
          [4, 2, 'opcode'],
          [6, 2, 'timecode'],
          [8, 1, 'packetCategory'],
          [9, 1, 'unresolvedByte'],
          [10, 2, 'slot'],
        ],
      )
      && packetById.item_cast_8335?.clientProducers?.inventoryUiProducerStatus ===
        'open'
      && packetById.item_cast_8335?.clientProducers?.eventCase?.address ===
        '0x0047d0f3'
      && packetById.item_cast_8335?.clientProducers?.eventToBuilderCall?.site ===
        '0x0047d239'
      && sameJson(packetById.item_cast_8335?.serverGateSummary, {
        runtimeProcCategory: 3,
        acceptedPacketCategories: [5, 6, 7],
        rejectedExamples: [4, 8],
      }),
  );
  add(
    'E188-A029-client-use-item-layout',
    packetById.use_item_805e?.magic === 0xb38c
      && packetById.use_item_805e?.builderAddress === '0x00452eb0'
      && packetById.use_item_805e?.builderBytes === 115
      && packetById.use_item_805e?.builderSha256 ===
        '889b762f6d938b8cef63da195e36cdb715c9a9d577120e4d30b26cace59e1595'
      && sameJson(
        packetById.use_item_805e?.fields?.map((field) => [
          field.offset,
          field.bytes,
          field.name,
        ]),
        [
          [0, 2, 'magic'],
          [2, 2, 'declaredLength'],
          [4, 2, 'opcode'],
          [6, 2, 'timecode'],
          [8, 2, 'selectedOrSelfId'],
          [10, 1, 'slotType'],
          [11, 1, 'uninitializedGapByte'],
          [12, 2, 'slotNo'],
        ],
      )
      && packetById.use_item_805e?.clientCall?.site === '0x0047cebb'
      && packetById.use_item_805e?.semanticBoundary.includes('artbook-scribe')
      && packetById.use_item_805e?.semanticBoundary.includes('not a generic'),
  );
  add(
    'E188-A030-client-held-action-call-bindings',
    packetById.take_held_8030?.callSites?.map((site) => site.id).join(',') ===
      'take_call_a,take_call_b'
      && packetById.take_held_8030?.callSites?.every(
        (site) => site.matched === true && site.target === '0x00450c50',
      )
      && packetById.drop_held_8029?.callSite?.site === '0x00483426'
      && packetById.destroy_held_802f?.callSite?.site === '0x0048308f'
      && packetById.pick_item_8013?.callSite?.site === '0x004833b8'
      && clientContract?.explicitNonEquivalences?.length === 4
      && clientContract.explicitNonEquivalences.some((entry) => (
        entry.includes('0x300b') && entry.includes('0x3015')
      )),
  );
  add(
    'E188-A031-client-action-routing-and-keymap-conflict',
    sameJson(
      clientContract?.routing?.actionTable?.entries?.map((entry) => [
        entry.command,
        entry.role,
      ]),
      [
        ['0x300b', 'runtime-keymap-action-labelled-Destroy-but-not-held-destroy-branch'],
        ['0x300c', 'destroy-held-branch-check-and-builder'],
        ['0x3015', 'production-material-confirm-selection-command-0x300c'],
        ['0x302b', 'pick-builder-branch'],
        ['0x302d', 'drop-builder-branch'],
        ['0x302e', 'not-a-builder-branch-excluded-from-e174-builder-contract'],
      ],
    )
      && clientContract?.routing?.actionTable?.calls?.length === 6
      && clientContract?.routing?.keymap?.runtimeRows === 78
      && clientContract?.routing?.keymap?.sourceRows === 47
      && clientContract?.routing?.keymap?.relevantRows?.row39?.action === '0x300b'
      && clientContract?.routing?.keymap?.relevantRows?.row40?.action === '0x3015'
      && clientContract?.routing?.conflictStatus === 'open'
      && clientContract?.routing?.conflictResidualId === 'E188-R01',
  );

  const clientModels = serverContract?.modelFixtures;
  add(
    'E188-A032-client-model-packet-fixtures',
    sameJson(clientContract?.modelFixtures, {
      drop: { bytes: 10, hex: '8cb30600298044333412' },
      destroy: { bytes: 10, hex: '8cb306002f8055443412' },
      take: { bytes: 12, hex: '8cb308003080222234120605' },
      itemCastLayout: {
        bytes: 12,
        packetCategoryOffset: 8,
        unresolvedGapOffset: 9,
        slotOffset: 10,
        fixtureHex: '8cb308003583222205aa0700',
      },
      useItemLayout: {
        bytes: 14,
        selectedOrSelfIdOffset: 8,
        slotTypeOffset: 10,
        unwrittenGapOffset: 11,
        slotNoOffset: 12,
        fixtureHex: '8cb30a005e802222341206aa0500',
      },
    }),
  );
  add(
    'E188-A033-client-model-gates',
    clientModels?.gates?.proc3Category4?.allowed === false
      && clientModels?.gates?.proc3Category5?.allowed === true
      && clientModels?.gates?.proc3Category6?.allowed === true
      && clientModels?.gates?.proc3Category7?.allowed === true
      && clientModels?.gates?.proc3Category8?.allowed === false
      && clientModels?.gates?.proc2Category5?.allowed === true
      && clientModels?.gates?.proc2Category6?.allowed === false
      && clientModels?.gates?.artZoneRuntime1Odd?.allowed === true
      && clientModels?.gates?.artZoneRuntime1Even?.badArt === 0x17
      && clientModels?.gates?.artZoneRuntime2Even?.allowed === true
      && clientModels?.gates?.artZoneRuntime2Odd?.badArt === 0x17,
  );
  add(
    'E188-A034-client-model-consumption',
    clientModels?.consumption?.scrollLastStack?.recordCleared === true
      && clientModels?.consumption?.scrollLastStack?.slotAfter === 0
      && sameJson(clientModels?.consumption?.scrollLastStack?.effects, [
        'DoDeletePlayerItem',
        'set_and_send_change_shortcutlist_item',
        'request_save_player_item',
      ])
      && clientModels?.consumption?.scrollMultiStackPacket6?.stackAfter === 2
      && clientModels?.consumption?.scrollMultiStackPacket6
        ?.notificationCategory === 4
      && clientModels?.consumption?.scrollMultiStackPacket6
        ?.slotForNotification === 8
      && sameJson(clientModels?.consumption?.scrollNoSession?.effects, [
        'request_save_player_item',
      ])
      && clientModels?.consumption?.unlimitedWordFfff?.saved === false
      && clientModels?.consumption?.unlimitedWordFfff?.chargeChanged === false
      && clientModels?.consumption?.rawWord00ff?.chargeAfterWord === 254
      && clientModels?.consumption?.rawWord00ff?.saved === true
      && clientModels?.consumption?.zeroCharge?.chargeChanged === false
      && clientModels?.consumption?.zeroCharge?.saved === true
      && clientModels?.consumption?.emptySlot?.handled === false
      && clientModels?.consumption?.emptySlot?.saved === false,
  );
  add(
    'E188-A035-client-model-state-gates-and-slots',
    clientModels?.stateGates?.dropState2Substate13?.pass === false
      && clientModels?.stateGates?.destroyState2Substate13?.pass === true
      && clientModels?.stateGates?.dropState2Substate9?.pass === false
      && clientModels?.stateGates?.destroyState2Substate9?.pass === false
      && clientModels?.stateGates?.dropFlag?.pass === false
      && clientModels?.stateGates?.destroyFlag?.pass === false
      && clientModels?.stateGates?.dropState4?.pass === false
      && clientModels?.stateGates?.destroyState6?.pass === false
      && clientModels?.noDrop?.match?.rejected === true
      && sameJson(clientModels?.noDrop?.match?.sentMessage, {
        opcode: 0xc7,
        args: [0x82, 0x10],
      })
      && clientModels?.noDrop?.noMatch?.rejected === false
      && clientModels?.noDrop?.invalid?.rejected === false
      && clientModels?.slots?.type6Zero?.normalizedSlotNo === 0
      && clientModels?.slots?.type6Five?.normalizedSlotNo === 4
      && clientModels?.slots?.type6Guard?.normalizedSlotNo === 7
      && clientModels?.slots?.type6Eight?.valid === false
      && clientModels?.slots?.type5Equip?.valid === true
      && clientModels?.slots?.type5Overflow?.valid === false
      && clientModels?.slots?.type7Container?.valid === true
      && clientModels?.slots?.type13Trade?.valid === true,
  );

  const machines = serverContract?.stateMachines;
  add(
    'E188-A036-server-state-machine-set-and-shared-transport',
    sameJson(Object.keys(machines ?? {}), [
      'itemCast_8335',
      'useItem_805e',
      'dropHeld_8029',
      'destroyHeld_802f',
      'takeHeld_8030',
    ])
      && sameJson(serverContract?.sharedTransport, {
        commonHeaderBytes: 8,
        wireFormula: 'declaredLength + 4',
        payloadFormula: 'declaredLength - 4',
        queueCopyFormula: 'declaredLength + 8',
        responseConstructors: [
          'DoDropHeld',
          'DoDeletePlayerItem',
          'DoBadScribeArt',
          'DoGetNewScribeArt',
          'DoMsgNoArg',
        ],
      }),
  );
  add(
    'E188-A037-server-item-cast-machine',
    machines?.itemCast_8335?.handler === 'DoUpItemCast'
      && machines.itemCast_8335.opcode === '0x8335'
      && machines.itemCast_8335.incomingSpan?.address === '0x080a3f1c'
      && machines.itemCast_8335.incomingSpan?.bytes === 2360
      && machines.itemCast_8335.incomingSpan?.sha256 ===
        'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2'
      && machines.itemCast_8335.successEndedSpan?.address === '0x080a27ec'
      && sameJson(machines.itemCast_8335.packetCategoriesAcceptedPublic, [
        0, 1, 2, 3, 4, 5, 6, 7,
      ])
      && sameJson(
        Object.keys(machines.itemCast_8335.targetFamilies ?? {}),
        ['effect0Fireworks', 'effect109ResetSkill', 'effect1And24', 'effect40Buff23'],
      ),
  );
  add(
    'E188-A038-server-use-item-and-dispatch-boundary',
    machines?.useItem_805e?.handlerSpan?.address === '0x08098370'
      && machines.useItem_805e.handlerSpan?.bytes === 410
      && machines.useItem_805e.handlerSpan?.sha256 ===
        '9d32ecf736f0046378a3d37e889888aa7b363880dc2e1a7d5b45b2579a2b628d'
      && machines.useItem_805e.ignoresPayloadSelectedOrSelfId === true
      && sameJson(machines.useItem_805e.payloadReads, [
        { payloadOffset: 2, wireOffset: 10, bytes: 1, name: 'slotType' },
        { payloadOffset: 4, wireOffset: 12, bytes: 1, name: 'slotNoLowByte' },
      ])
      && sameJson(
        machines.useItem_805e.dispatch.map((entry) => [
          entry.itemType,
          entry.helper,
        ]),
        [
          [6, 'process_artbook_scribe'],
          [8, 'process_dye_hair'],
        ],
      )
      && machines.useItem_805e.allOtherItemTypes === 'silent-return'
      && machines.useItem_805e.staticDefects?.length === 2,
  );
  add(
    'E188-A039-server-artbook-and-dye-contract',
    sameJson(machines?.useItem_805e?.artbook?.errors, [
      122, 123, 124, 125, 126, 127, 128,
    ])
      && machines.useItem_805e.artbook?.fullSlotError === 4
      && machines.useItem_805e.artbook?.spellbookSlotCount === 250
      && machines.useItem_805e.artbook?.containerMapping?.length === 3
      && machines.useItem_805e.artbook?.successOrder?.length === 6
      && sameJson(machines.useItem_805e.dye, {
        writes: ['item+0x9c -> player+0x51', 'item+0x9c -> spawn+0x145'],
        dirtyCalls: ['spawn_set_dirty_zonespawn', 'spawn_set_dirty_look'],
        response: 'DoDeletePlayerItem arg=1',
        visibleColorRangeCheck: false,
        saveRequests: ['request_save_player_basic', 'request_save_player_item'],
      }),
  );
  add(
    'E188-A040-server-drop-machine',
    machines?.dropHeld_8029?.handlerSpan?.address === '0x080cd2c4'
      && machines.dropHeld_8029.handlerSpan?.bytes === 217
      && machines.dropHeld_8029.spawnLookup ===
        'find_spawn(packet.spawnId); session argument is not read'
      && machines.dropHeld_8029.packetSpawnBindingResidualId === 'E188-R07'
      && sameJson(machines.dropHeld_8029.gates, {
        flagReject: 'spawn+0x170 & 0x200 != 0',
        state2SubstateReject: [1, 5, 9, 13],
        stateReject: [4, 5, 6],
        spawnTypeMaskExpression: 'word at spawn+4 & 0xfeff == 2',
      })
      && machines.dropHeld_8029.noDropDecision?.helperResultRejects === 1
      && sameJson(machines.dropHeld_8029.noDropDecision?.helperResultContinues, [0, -1])
      && machines.dropHeld_8029.mutationOrder?.length === 11
      && machines.dropHeld_8029.audit?.cause === 11
      && machines.dropHeld_8029.callAnchors?.length === 7,
  );
  add(
    'E188-A041-server-destroy-machine',
    machines?.destroyHeld_802f?.handlerSpan?.address === '0x080cd8e4'
      && machines.destroyHeld_802f.handlerSpan?.bytes === 369
      && machines.destroyHeld_802f.spawnLookup === 'find_spawn_skey(session)'
      && sameJson(machines.destroyHeld_802f.gates, {
        flagReject: 'spawn+0x170 & 0x200 != 0',
        state2SubstateReject: [1, 5, 9],
        stateReject: [4, 5, 6],
        state2Substate13: 'allowed',
      })
      && machines.destroyHeld_802f.noDropCheck
        ?.checkSlotItemAttributeCalled === false
      && machines.destroyHeld_802f.mutationOrder?.length === 6
      && machines.destroyHeld_802f.audit?.cause === 15
      && machines.destroyHeld_802f.callAnchors?.length === 5,
  );
  add(
    'E188-A042-server-take-machine',
    machines?.takeHeld_8030?.handlerSpan?.address === '0x080cdb8c'
      && machines.takeHeld_8030.handlerSpan?.bytes === 1032
      && machines.takeHeld_8030.normalization?.includes(
        'slot type 6 nonzero inputs by decrementing one',
      )
      && sameJson(Object.keys(machines.takeHeld_8030.helperDispatch ?? {}), [
        '2', '3', '4', '5', '6', '7', '8/9/13/14',
      ])
      && sameJson(
        machines.takeHeld_8030.tailSaveSites?.map((entry) => entry.slotType),
        [2, 3, 4, 5, 6, 7],
      )
      && machines.takeHeld_8030.tradeTail?.commonTailSave === false
      && sameJson(machines.takeHeld_8030.tradeTail?.types, [8, 9, 13, 14])
      && machines.takeHeld_8030.callAnchors?.length === 8,
  );
  add(
    'E188-A043-server-slot-and-attribute-contract',
    sameJson(
      serverContract?.slotAndAttributeContract?.scopeTypes,
      [3, 4, 5, 6, 7, '8/9/10/13/14', 5, 6, 7, 5, 6, 5, 6],
    )
      && sameJson(
        serverContract?.slotAndAttributeContract?.checkSlotItemAttribute
          ?.unsupportedSlotTypes,
        [3, 4],
      )
      && serverContract.slotAndAttributeContract.checkSlotItemAttribute
        ?.rejectionUse.includes('only return value 1')
      && serverContract.slotAndAttributeContract.checkSlotItemAttribute
        ?.returnValues?.['-1']?.includes('unsupported slot type'),
  );
  add(
    'E188-A044-server-item-census',
    sameJson(serverContract?.itemCensus, {
      geometry: {
        columnCount: 97,
        physicalRows: 11_761,
        recordLength: 882,
        rowCount: 11_761,
        stateCounts: { 255: 11_761 },
      },
      attributeCounts: {
        0: 5_909,
        1: 461,
        2: 67,
        3: 232,
        4: 4,
        5: 1,
        6: 4,
        8: 1_273,
        10: 12,
        12: 12,
        32: 29,
        64: 354,
        128: 3_403,
      },
      featureRows: {
        crafted: 3_403,
        disposable: 354,
        lore: 694,
        no_drop: 315,
        no_rent: 21,
        nopick: 29,
        stackable: 1_297,
        throwable: 0,
      },
      noDropRows: 315,
      noDropByCategory: {
        accessory: 2,
        armor: 215,
        scroll: 12,
        weapon: 86,
      },
    }),
  );
  add(
    'E188-A045-server-persistence-and-response-contract',
    sameJson(serverContract?.persistenceAndAudit?.requestSavePlayerItem, {
      address: '0x0807d4d0',
      behavior:
        'ORs dirty bit 0x20 and records current pulse only when +0xf3bc is zero; it does not synchronously write DB or send an ACK.',
      dirtyMask: '0x20',
      dirtyOffset: '0xf3b8',
      scheduleOffset: '0xf3bc',
    })
      && serverContract.persistenceAndAudit.requestSavePlayerItemSpan?.address ===
        '0x0807d4d0'
      && serverContract.persistenceAndAudit.requestSavePlayerItemSpan?.bytes === 62
      && sameJson(serverContract.responseCodes, {
        dropDownlink: '0x0049',
        destroyDownlink: '0x004a',
        deletePlayerItem: '0x0079',
        queryPickNoDrop: '0x00f6',
        noArg: '0x00c7',
        artbookErrors: ['0x7a', '0x7b', '0x7c', '0x7d', '0x7e', '0x7f', '0x80'],
        uiBindingStatus: 'open in E188-R09',
      })
      && serverContract.prohibitedClaims?.length === 4
      && sameJson(
        serverContract.modelFixtures.packetFixtures,
        clientContract.modelFixtures,
      ),
  );

  const webSource = webAudit?.sourceContract;
  add(
    'E188-A046-web-source-pins-and-anchors',
    sameJson(webAudit?.summary, {
        sourcePinCount: 6,
        sourceAnchorCount: 39,
        findingCount: 11,
        openFindingCount: 11,
        runtimeClosedFindingCount: 0,
        supportedInventoryItems: 42,
        unsupportedInventoryItems: 44,
        inventoryProcCatalogItems: 86,
        w067WitnessAssertionsPassed: 13,
        w067WitnessAssertionsTotal: 13,
        runtimeClaim: false,
        staticOnly: true,
      }),
  );
  add(
    'E188-A047-web-anchor-line-map',
    webSource?.sourcePinCount === 6
      && webSource.anchorCount === 39
      && webSource.anchors.length === 39
      && exactStringSet(webSource.anchors.map((entry) => entry.id))
      && webSource.anchors.every((entry) => (
        entry.matched === true
        && entry.line > 0
        && entry.lineSha256.length === 64
        && entry.fileSha256.length === 64
        && entry.occurrences >= 1
      ))
      && sameJson(
        webSource.anchors.map((entry) => [
          entry.id,
          entry.line,
          entry.occurrences,
        ]),
        [
          ['item-use-source-tag', 9, 1],
          ['item-use-effect19-gate', 194, 1],
          ['item-use-reset-skill-branch', 306, 1],
          ['item-use-plan-entry', 279, 1],
          ['realtime-binary-rejected', 980, 1],
          ['realtime-inventory-use-case', 1081, 1],
          ['realtime-inventory-use-handler', 2234, 1],
          ['realtime-use-started', 2316, 1],
          ['realtime-complete-item-cast', 3235, 1],
          ['realtime-commit-resources', 3130, 2],
          ['realtime-persist-before-consume', 610, 14],
          ['realtime-consume-item', 3253, 2],
          ['realtime-reset-skill-send', 3282, 1],
          ['realtime-travel-arrived-send', 3378, 2],
          ['server-discard-route', 1824, 1],
          ['server-discard-delete', 1833, 1],
          ['server-equip-route', 1839, 1],
          ['server-unequip-route', 1884, 1],
          ['server-usable-capability', 696, 1],
          ['db-inventory-table', 265, 1],
          ['db-consume-function', 1525, 1],
          ['db-consume-equip-guard', 1537, 1],
          ['db-consume-delete-last', 1546, 1],
          ['db-equip-function', 1563, 1],
          ['db-unequip-function', 1591, 1],
          ['item-card-model', 139, 1],
          ['item-card-discard-one', 292, 1],
          ['item-card-equipped-unequip', 263, 1],
          ['item-card-open-tile', 926, 1],
          ['game-app-item-action-dispatch', 599, 1],
          ['game-app-use-inventory', 8058, 1],
          ['game-app-discard-inventory', 8084, 1],
          ['game-app-permanent-delete-copy', 8086, 1],
          ['game-app-equip-inventory', 8112, 1],
          ['game-app-unequip-inventory', 8140, 1],
          ['game-app-render-character', 7805, 1],
          ['game-app-pinned-card-reopen', 8047, 1],
          ['game-app-remaining-quantity', 8015, 1],
          ['game-app-discard-toast', 8030, 1],
        ],
      ),
  );
  add(
    'E188-A048-web-protocol-token-absence',
    sameJson(
      webSource?.protocolTokenSearch?.map((entry) => [
        entry.token,
        entry.occurrences,
        entry.present,
      ]),
      [
        ['0x8335', 1, true],
        ['0xb38c', 0, false],
        ['0x805e', 0, false],
        ['0x8029', 0, false],
        ['0x802f', 0, false],
        ['0x8030', 0, false],
        ['DoUpItemCast', 0, false],
        ['DoUpUseItem', 0, false],
        ['DoUpDropHeld', 0, false],
        ['DoUpDestroyHeld', 0, false],
        ['DoUpTakeHeld', 0, false],
        ['ICharLog', 0, false],
        ['request_save_player_item', 0, false],
        ['no_drop', 0, false],
        ['heldSlot', 0, false],
        ['held_slot', 0, false],
      ],
    )
      && webSource?.sourceTagIsProvenanceOnly === true
      && webSource?.binaryTransportExplicitlyRejected === true,
  );
  add(
    'E188-A049-web-inventory-planner-scope',
    webSource?.plannerScope?.effect19TeleportGatePresent === true
      && webSource.plannerScope.effect109ResetSkillContractPresent === true
      && webSource.plannerScope.supportedInventoryItems === 42
      && webSource.plannerScope.supportedTeleportItems === 40
      && webSource.plannerScope.supportedResetSkillItems === 2
      && webSource.plannerScope.unsupportedInventoryItems === 44
      && webSource.plannerScope.inventoryProcCatalogItems === 86
      && webSource.plannerScope.supportedIds.length === 42
      && webSource.plannerScope.unsupportedIds.length === 44
      && new Set(webSource.plannerScope.supportedIds).size === 42
      && new Set(webSource.plannerScope.unsupportedIds).size === 44
      && webSource.plannerScope.supportedIds.every(
        (id) => !webSource.plannerScope.unsupportedIds.includes(id),
      )
      && sha256(Buffer.from(webSource.plannerScope.supportedIds.join(',')))
        === '8bf60fc55031617bda9f8770601f557ecf5b8371cf484222c37bbea94f246f19'
      && sha256(Buffer.from(webSource.plannerScope.unsupportedIds.join(',')))
        === '6c2a2a0022f842e550365c16127f86c7935ec15eac310b937e164fd552327c7d',
  );
  add(
    'E188-A050-web-realtime-flow-order-and-refund',
    webSource?.realtimeTransport?.websocketCase === 'inventory.use'
      && webSource.realtimeTransport.jsonTextOnly === true
      && webSource.realtimeTransport.binaryRejectedCode === 'BINARY_UNSUPPORTED'
      && webSource.realtimeTransport.sendStartedEvent === true
      && webSource.realtimeTransport.pendingCastCompletion === true
      && webSource.realtimeTransport.flowOrdered === true
      && webSource.realtimeTransport.persistenceAndConsumptionSeparate === true
      && webSource.realtimeTransport.refundAfterConsumptionFailurePresent === false
      && sameJson(
        webSource.realtimeTransport.flowOrder.map((entry) => entry.id),
        [
          'commitResources',
          'emitPlayerUpdate',
          'persistConnection',
          'consumeInventoryItem',
          'inventorySerialization',
          'resetSkillBranch',
          'teleportBranch',
        ],
      )
      && webSource.realtimeTransport.flowOrder.every((entry) => entry.index >= 0),
  );
  add(
    'E188-A051-web-http-routes',
    sameJson(webSource?.httpInventoryRoutes, {
      discard: true,
      discardUsesConsumeInventoryItem: true,
      equip: true,
      unequip: true,
      usableServerComputed: true,
    }),
  );
  add(
    'E188-A052-web-sqlite-schema-and-operations',
    sameJson(webSource?.sqliteInventorySchema, {
      table: 'inventory_items',
      columnCount: 9,
      columns: [
        'id',
        'character_id',
        'item_key',
        'quantity',
        'slot',
        'equipped_slot',
        'instance_color',
        'acquired_at',
        'updated_at',
      ],
      originalHeldSlotColumnsPresent: false,
      originalDirtySaveColumnsPresent: false,
      auditTablePresent: false,
    })
      && sameJson(webSource?.sqliteStoreOperations, {
        consumeUsesBeginImmediate: true,
        consumeDeletesLastRow: true,
        equippedGuardPresent: true,
        quantityRaceGuardPresent: true,
        equipUsesBeginImmediate: true,
        unequipUsesExplicitTransaction: false,
      }),
  );
  add(
    'E188-A053-web-item-card-actions-and-w067-continuity',
    sameJson(webSource?.itemCardAndClientActions, {
      unifiedModelPresent: true,
      useActionPresent: true,
      discardActionSingleItem: true,
      equipActionPresent: true,
      unequipActionPresent: true,
      equippedItemBlocksDiscardUntilUnequipped: true,
      permanentDeleteDialogPresent: true,
      useSendsInventoryUseJson: true,
      discardPostsRestEndpoint: true,
      equipPostsRestEndpoint: true,
      unequipPostsRestEndpoint: true,
      w067ReopenContinuityPresent: true,
      w067RemainingQuantityFeedbackPresent: true,
    }),
  );
  add(
    'E188-A054-web-w067-evidence',
    webAudit?.w067Evidence?.unitTestPinId === 'w067_test'
      && webAudit.w067Evidence.browserScriptPinId === 'w067_browser_script'
      && webAudit.w067Evidence.witnessPinId === 'w067_witness'
      && sameJson(webAudit.w067Evidence.witnessPinIdentity, {
        path: W067_WITNESS_SUPERSESSION.current.path,
        bytes: W067_WITNESS_SUPERSESSION.current.bytes,
        lines: W067_WITNESS_SUPERSESSION.current.lines,
        sha256: W067_WITNESS_SUPERSESSION.current.sha256,
      })
      && sameJson(
        webAudit.w067Evidence.witnessSupersession,
        W067_WITNESS_SUPERSESSION,
      )
      && webAudit.w067Evidence.w061RegressionReportPinId === 'w061_report'
      && webAudit.w067Evidence.continuityFixesConfirmed?.length === 7
      && webAudit.w067Evidence.nonEquivalenceBoundary.includes('0x8335')
      && webSource?.w067Evidence?.reportRelease === 'v0.5.9 / V082-01'
      && webSource.w067Evidence.witnessPinId === 'w067_witness'
      && sameJson(webSource.w067Evidence.witnessPinIdentity, {
        path: W067_WITNESS_SUPERSESSION.current.path,
        bytes: W067_WITNESS_SUPERSESSION.current.bytes,
        lines: W067_WITNESS_SUPERSESSION.current.lines,
        sha256: W067_WITNESS_SUPERSESSION.current.sha256,
      })
      && sameJson(
        webSource.w067Evidence.witnessSupersession,
        W067_WITNESS_SUPERSESSION,
      )
      && webSource.w067Evidence.reportMentionedWebPins?.join(',')
        === 'web_item_card,web_game_app'
      && webSource.w067Evidence.reportMentionsEveryWebPin === false
      && webSource.w067Evidence.browserSchema ===
        'gayax-rf-w067-inventory-action-continuity-browser-v1'
      && webSource.w067Evidence.workItem === 'RF-W067'
      && webSource.w067Evidence.issue === '#187'
      && webSource.w067Evidence.round === 173
      && webSource.w067Evidence.status === 'passed'
      && webSource.w067Evidence.assertions?.passed === 13
      && webSource.w067Evidence.assertions?.total === 13
      && webSource.w067Evidence.assertions?.allPassed === true
      && webSource.w067Evidence.scenarioCount === 13
      && webSource.w067Evidence.scenarioStatuses?.every(
        (status) => status === 'passed',
      )
      && webSource.w067Evidence.serverErrorCount === 0
      && webSource.w067Evidence.dialogCount === 2
      && webSource.w067Evidence.fatalError === null,
  );
  add(
    'E188-A055-web-gap-findings-open-and-linked',
    idsMatch(
      webAudit?.findings ?? [],
      WEB_GAP_FINDING_SPECS.map((entry) => entry.id),
    )
      && webAudit.findings.length === 11
      && webAudit.findings.every((finding) => (
        finding.status === 'open'
        && finding.runtimeClosed === false
        && finding.evidenceGrade === 'B'
        && finding.runtimeClaim === false
        && finding.requiredEvidence.length > 0
        && finding.residualIds.length > 0
        && finding.residualIds.every((id) => (
          RESIDUAL_SPECS.some((residual) => residual.id === id)
        ))
        && typeof finding.prohibitedShortcut === 'string'
        && finding.prohibitedShortcut.length > 0
      ))
      && webAudit.prohibitedClaims?.length === 4,
  );

  add(
    'E188-A056-residuals-fixed-open-set',
    idsMatch(residuals?.residuals ?? [], RESIDUAL_SPECS.map((entry) => entry.id))
      && sameJson(residuals?.residualIds, RESIDUAL_SPECS.map((entry) => entry.id))
      && residuals.residuals.length === 11
      && residuals.residuals.every((entry) => (
        entry.status === 'open'
        && entry.runtimeClaim === false
        && (entry.grade === 'A/B' || entry.grade === 'B')
      ))
      && sameJson(residuals.summary, {
        residualCount: 11,
        openResidualCount: 11,
        closedResidualCount: 0,
        acceptanceVectorCount: 12,
        implementationRequirementCount: 12,
        runtimeClaim: false,
        staticOnly: true,
      }),
  );
  add(
    'E188-A057-acceptance-vectors-and-coverage',
    idsMatch(
      residuals?.acceptanceVectors ?? [],
      ACCEPTANCE_VECTOR_SPECS.map((entry) => entry.id),
    )
      && residuals.acceptanceVectors.length === 12
      && residuals.acceptanceVectors.every((vector) => (
        vector.expected.length >= 2
        && vector.residualIds.length > 0
        && vector.residualIds.every((id) => (
          residuals.residualIds.includes(id)
        ))
        && typeof vector.verification === 'string'
        && vector.verification.length > 0
      ))
      && residuals.acceptanceVectors.at(-1).residualIds.length === 11
      && residuals.coverage?.allResidualsHaveAcceptance === true
      && residuals.coverage?.allResidualsHaveImplementationOwner === true
      && residuals.coverage?.byResidual?.length === 11
      && residuals.coverage.byResidual.every((entry) => (
        entry.acceptanceVectorIds.length > 0
        && entry.implementationRequirementIds.length > 0
      )),
  );
  add(
    'E188-A058-residual-closure-policy',
    sameJson(residuals?.closurePolicy, {
      staticSynthesisClosesResiduals: false,
      residualStatusFixedToOpen: true,
      requiredForClosure: [
        'original client gesture or packet capture',
        'original server state/notification/audit trace',
        'isolated database failure/reconnect replay',
        'client UI binding and visible feedback evidence',
        'implementation requirement acceptance record',
      ],
      closureAuthority: 'external runtime evidence plus verified product acceptance',
      autoDowngradeAllowed: false,
    })
      && residuals.prohibitedClaims?.length === 3,
  );

  const requirements = implementation?.implementationRequirements ?? [];
  const requirementIds = requirements.map((entry) => entry.id);
  const residualIdSet = new Set(RESIDUAL_SPECS.map((entry) => entry.id));
  const vectorIdSet = new Set(ACCEPTANCE_VECTOR_SPECS.map((entry) => entry.id));
  add(
    'E188-A059-implementation-requirement-set',
    idsMatch(requirements, IMPLEMENTATION_REQUIREMENT_SPECS.map((entry) => entry.id))
      && sameJson(implementation?.requirementIds, requirementIds)
      && requirements.length === 12
      && requirements.every((entry) => (
        entry.implementationStatus === 'open-evidence-gated'
        && entry.residualIds.length > 0
        && entry.acceptanceVectorIds.length > 0
        && entry.residualIds.every((id) => residualIdSet.has(id))
        && entry.acceptanceVectorIds.every((id) => vectorIdSet.has(id))
        && typeof entry.prohibitedShortcut === 'string'
        && entry.prohibitedShortcut.length > 0
        && typeof entry.acceptanceEvidence === 'string'
        && entry.acceptanceEvidence.length > 0
      ))
      && requirements.filter((entry) => entry.priority === 'P0').length === 7
      && requirements.filter((entry) => entry.priority === 'P1').length === 5,
  );
  add(
    'E188-A060-implementation-dependency-order',
    sameJson(implementation?.dependencyOrder, requirementIds.map((id, index) => {
      const requirement = requirements.find((entry) => entry.id === id);
      return {
        order: index + 1,
        requirementId: id,
        priority: requirement.priority,
        dependsOn: requirement.dependsOn,
      };
    }))
      && implementation.dependencyOrder.every((entry, index) => (
        entry.dependsOn.every((dependency) => (
          requirementIds.includes(dependency)
          && requirementIds.indexOf(dependency) < index
        ))
      ))
      && sameJson(requirements[0].dependsOn, [])
      && sameJson(requirements.at(-1).dependsOn, ['E188-I04', 'E188-I10'])
      && sameJson(requirements[0].acceptanceVectorIds, [
        'E188-AV01',
        'E188-AV02',
        'E188-AV03',
        'E188-AV04',
        'E188-AV05',
        'E188-AV06',
        'E188-AV07',
        'E188-AV08',
        'E188-AV09',
        'E188-AV10',
        'E188-AV11',
        'E188-AV12',
      ]),
  );
  add(
    'E188-A061-implementation-release-policy',
    sameJson(implementation?.releasePolicy, {
      originalEvidenceFirst: true,
      productCodeModifiedByThisRound: false,
      versionMappingRequiredForForwardChange: true,
      everyForwardChangeMustMapToEvidenceId: true,
      everyForwardChangeMustMapToAcceptanceVector: true,
      everyForwardChangeMustMapToReleaseVersion: true,
      residualClosureRequiresRuntimeEvidence: true,
      unsupportedInventoryItemsRemainFailClosed: true,
      currentWebSupportedInventoryItems: 42,
      currentWebUnsupportedInventoryItems: 44,
    })
      && implementation.guardrails?.length === 5,
  );

  const failed = checks.filter((check) => !check.passed);
  const uniqueIds = new Set(checks.map((check) => check.id));
  const assertions = {
    total: checks.length,
    passed: checks.length - failed.length,
    failed: failed.length,
    uniqueIds: uniqueIds.size,
  };
  if (failed.length > 0 || uniqueIds.size !== checks.length) {
    throw new E188Error(
      'artifact-invariant-failed',
      JSON.stringify({
        assertions,
        failures: failed.map((check) => ({
          id: check.id,
          detail: check.detail,
        })),
      }),
    );
  }
  return {
    assertions,
    assertionIds: checks.map((check) => check.id),
  };
}

function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: countLines(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({
  files,
  invariants,
  totals,
  gateSummary,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'Bind the six non-manifest E188 content artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    inputPinSupersessions: [W067_WITNESS_SUPERSESSION],
    files,
    assertions: invariants.assertions,
    assertionIds: invariants.assertionIds,
    totals,
    gates: gateSummary,
    deliverables: {
      verifier: SCRIPT_RELATIVE_PATH,
      test: TEST_RELATIVE_PATH,
      report: REPORT_RELATIVE_PATH,
      outputSetMember: {
        verifier: false,
        test: false,
        report: false,
      },
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    prohibitedClaims: [
      'Manifest hashing makes static evidence a runtime capture.',
      'Self-exclusion permits the manifest hash or extra entries in the exact output set.',
    ],
  };
}

export function verifyManifestDocument(
  manifestDocument,
  contentDocuments,
  invariants,
  totals,
  gateSummary,
) {
  const failures = [];
  const expectManifest = (id, condition, detail = '') => {
    if (!condition) failures.push({ id, detail });
  };
  expectManifest(
    'manifest-metadata',
    manifestDocument?.schema === OUTPUT_SCHEMAS['manifest.json']
      && manifestDocument?.schemaVersion === SCHEMA_VERSION
      && manifestDocument?.artifact === 'manifest.json'
      && manifestDocument?.evidenceId === ROUND.evidenceId
      && sameJson(manifestDocument?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && manifestDocument?.round === ROUND.round
      && manifestDocument?.issue === ROUND.issue
      && manifestDocument?.date === ROUND.date
      && manifestDocument?.routeKey === ROUND.routeKey
      && sameJson(manifestDocument?.routeIds, ROUND.routeIds)
      && manifestDocument?.status === ROUND.status
      && manifestDocument?.title === ROUND.title
      && manifestDocument?.purpose ===
        'Bind the six non-manifest E188 content artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.'
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.evidenceGrade === ROUND.evidenceGrade
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false
      && sameJson(manifestDocument?.readonlyBoundary, READONLY_BOUNDARY),
  );
  expectManifest(
    'manifest-output-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256',
  );
  expectManifest(
    'manifest-self-exclusion',
    manifestDocument?.files !== undefined
      && sameJson(Object.keys(manifestDocument.files), CONTENT_OUTPUT_NAMES)
      && manifestDocument.files['manifest.json'] === undefined,
  );
  expectManifest(
    'manifest-input-pin-supersessions',
    sameJson(
      manifestDocument?.inputPinSupersessions,
      [W067_WITNESS_SUPERSESSION],
    ),
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    const text = document === undefined ? '' : stableJson(document);
    const buffer = Buffer.from(text, 'utf8');
    const identity = manifestDocument?.files?.[name];
    expectManifest(
      `manifest-file-${name}`,
      identity?.kind === 'content-json'
        && identity?.bytes === buffer.length
        && identity?.lines === countLines(text)
        && identity?.sha256 === sha256(buffer),
    );
  }
  expectManifest(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions)
      && sameJson(manifestDocument?.assertionIds, invariants?.assertionIds),
  );
  expectManifest(
    'manifest-totals',
    sameJson(manifestDocument?.totals, totals),
  );
  expectManifest(
    'manifest-gates',
    sameJson(manifestDocument?.gates, gateSummary),
  );
  expectManifest(
    'manifest-deliverables',
    sameJson(manifestDocument?.deliverables, {
      verifier: SCRIPT_RELATIVE_PATH,
      test: TEST_RELATIVE_PATH,
      report: REPORT_RELATIVE_PATH,
      outputSetMember: {
        verifier: false,
        test: false,
        report: false,
      },
    })
      && sameJson(manifestDocument?.report, {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      })
      && manifestDocument?.prohibitedClaims?.length === 2,
  );
  if (failures.length > 0) {
    throw new E188Error('manifest-mismatch', JSON.stringify(failures));
  }
  return {
    checked: CONTENT_OUTPUT_NAMES.length,
    matched: CONTENT_OUTPUT_NAMES.length,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const binaryAnchors = collectBinaryAnchors(pinned.buffers);
  const upstream = collectUpstreamEvidence(pinned.buffers);
  const modelFixtures = buildModelFixtures();
  const sourceAnalysis = analyzeCurrentWebSources(pinned.buffers);
  const clientContract = buildClientUiProtocolContract({
    binaryAnchors,
    upstream,
    modelFixtures,
  });
  const serverContract = buildServerStateMachineContract({
    binaryAnchors,
    upstream,
    modelFixtures,
  });
  const webAudit = buildW067GapAudit({
    upstream,
    sourceAnalysis,
  });
  const residuals = buildResidualsAndAcceptanceDocument();
  const implementation = buildImplementationContract();
  const totals = {
    inputPins: pinned.entries.length,
    upstreamManifestChecks: upstream.upstreamManifestChecks.length,
    upstreamEvidenceFiles: 20,
    webSourceFiles: WEB_SOURCE_PIN_IDS.length,
    clientSpans: binaryAnchors.client.spans.length,
    clientCalls: binaryAnchors.client.calls.length,
    clientInternalAnchors: binaryAnchors.client.internalAnchors.length,
    zonedSpans: binaryAnchors.zoned.spans.length,
    zonedCalls: binaryAnchors.zoned.calls.length,
    binaryAnchors:
      binaryAnchors.client.spans.length
      + binaryAnchors.client.calls.length
      + binaryAnchors.client.internalAnchors.length
      + binaryAnchors.zoned.spans.length
      + binaryAnchors.zoned.calls.length,
    packetContracts: clientContract.packets.length,
    stateMachines: Object.keys(serverContract.stateMachines).length,
    webSourceAnchors: sourceAnalysis.sourceContract.anchorCount,
    webGapFindings: webAudit.findings.length,
    residualCount: residuals.residuals.length,
    openResidualCount: residuals.summary.openResidualCount,
    acceptanceVectors: residuals.acceptanceVectors.length,
    implementationRequirements:
      implementation.implementationRequirements.length,
    parentOpenResiduals: Object.values(upstream.facts)
      .reduce((total, fact) => total + fact.openResidualCount, 0),
    w067WitnessAssertions:
      sourceAnalysis.sourceContract.w067Evidence.assertions.total,
    itemRows: upstream.facts.E174.itemRows,
    noDropRows: upstream.facts.E174.noDropRows,
  };
  const evidenceDocument = buildEvidenceDocument({
    pinned,
    binaryAnchors,
    upstream,
    sourceAnalysis,
    clientContract,
    serverContract,
    webAudit,
    residuals,
    implementation,
    totals,
  });
  const contentDocuments = {
    'evidence.json': evidenceDocument,
    'client-ui-protocol-contract.json': clientContract,
    'server-state-machine-contract.json': serverContract,
    'w067-current-web-gap-audit.json': webAudit,
    'residuals-and-acceptance.json': residuals,
    'implementation-contract.json': implementation,
  };
  const invariants = verifyArtifactInvariants({
    evidence: evidenceDocument,
    clientContract,
    serverContract,
    webAudit,
    residuals,
    implementation,
  });
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    nonManifestIdentities[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: countLines(text),
      sha256: sha256(buffer),
    };
  }
  const gateSummary = {
    residualCount: residuals.summary.residualCount,
    openResidualCount: residuals.summary.openResidualCount,
    closedResidualCount: residuals.summary.closedResidualCount,
    webGapFindingCount: webAudit.summary.openFindingCount,
    parentOpenResidualCount: totals.parentOpenResiduals,
    w067AssertionsPassed:
      sourceAnalysis.sourceContract.w067Evidence.assertions.passed,
    w067AssertionsTotal:
      sourceAnalysis.sourceContract.w067Evidence.assertions.total,
    staticOnly: true,
    runtimeClaim: false,
  };
  const manifestDocument = buildManifestDocument({
    files: nonManifestIdentities,
    invariants,
    totals,
    gateSummary,
  });
  verifyManifestDocument(
    manifestDocument,
    contentDocuments,
    invariants,
    totals,
    gateSummary,
  );
  const manifestText = stableJson(manifestDocument);
  assertNoSecretPatterns(manifestText, 'output/manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = manifestBuffer;
  return {
    expectedTexts,
    expectedBuffers,
    contentDocuments,
    manifestDocument,
    invariants,
    inputPins: pinned.entries,
    totals,
    gates: gateSummary,
  };
}

export function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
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
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: directoryEntries
      .filter((entry) => (
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile())
      ))
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entryNames.includes(name),
    ),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E188Error(
      shape.directoryError ?? 'output-shape-violation',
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
  if (shape.directoryError !== null) {
    throw new E188Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E188Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E188Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E188Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    const expectedBuffer = expectedBuffers?.[name]
      ?? Buffer.from(expectedTexts[name], 'utf8');
    let stable = true;
    try {
      const parsed = JSON.parse(text);
      stable = stableJson(parsed) === expectedTexts[name];
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E188Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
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
  const stagePrefix = '.gayax-e188-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e188-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e188-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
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
    if (initialShape.exists) {
      requireCondition(
        !fs.existsSync(backupDirectory),
        'backup-path-collision',
        backupDirectory,
      );
      fs.renameSync(resolvedOutput, backupDirectory);
      movedExisting = true;
    }
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    committed = true;
    if (movedExisting) {
      assertManagedSibling(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
      fs.rmSync(backupDirectory, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch {
        committed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      fs.renameSync(backupDirectory, resolvedOutput);
      movedExisting = false;
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (
    args.length === 1
    && ['--verify', '--write', '--help'].includes(args[0])
  ) {
    return args[0];
  }
  throw new E188Error(
    'unsupported-arguments',
    `expected no arguments, --verify, --write or --help; got ${JSON.stringify(args)}`,
  );
}

export function parseCliArguments(args) {
  return { mode: assertSupportedArguments(args) };
}

function globalHelp() {
  return stableJson({
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    usage: [
      'node gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs',
      'node gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs --verify',
      'node gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs --write',
      'node gayax-web/scripts/verify-e188-inventory-action-protocol-closure.mjs --help',
    ],
    defaultMode: 'readback',
    readbackChecks: OUTPUT_NAMES.length,
    outputDirectory: OUTPUT_LOGICAL_ROOT,
    report: REPORT_RELATIVE_PATH,
    readonlyBoundary: READONLY_BOUNDARY,
  });
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    if (modeArgument === '--help') {
      process.stdout.write(globalHelp());
      return;
    }
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E188_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E188_OUTPUT_DIR)
      : OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E188Error('readback-incomplete', JSON.stringify(initialShape));
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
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
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      assertions: built.invariants.assertions,
      readback: {
        checked: readback.checked,
        matched: readback.matched,
        entries: readback.entries,
        manifestSelfExcluded: true,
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
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E188Error) {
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
