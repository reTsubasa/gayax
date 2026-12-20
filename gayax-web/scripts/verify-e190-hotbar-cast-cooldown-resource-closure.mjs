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
  'reverse-e190-hotbar-cast-cooldown-resource-closure',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e190-hotbar-cast-cooldown-resource-closure.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e190-hotbar-cast-cooldown-resource-closure.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-176-RR-06-RR-07-RR-11-RR-16-E190-快捷栏输入施法冷却与资源协议闭环.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e190-hotbar-cast-cooldown-resource-closure';
export const OUTPUT_NAMES = Object.freeze([
  'input-pins.json',
  'hotbar-input-cast-contract.json',
  'cast-cooldown-resource-contract.json',
  'implementation-contract.json',
  'evidence.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'input-pins.json': 'gayax.e190.input-pins.v1',
  'hotbar-input-cast-contract.json':
    'gayax.e190.hotbar-input-cast-contract.v1',
  'cast-cooldown-resource-contract.json':
    'gayax.e190.cast-cooldown-resource-contract.v1',
  'implementation-contract.json':
    'gayax.e190.implementation-contract.v1',
  'evidence.json': 'gayax.e190.evidence.v1',
  'manifest.json': 'gayax.e190.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E190',
  dependencyEvidenceIds: Object.freeze(['E130', 'E151', 'E164', 'E83']),
  round: 176,
  issue: 198,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-11+RR-16',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-11', 'RR-16']),
  unitIds: null,
  status: 'static-contract-recomputed-current-web-audited-residuals-open',
  title: 'E190 hotbar input cast cooldown and resource protocol closure evidence',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierBrowserUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierBinaryExecuted: false,
  verifierCompilerExecuted: false,
  verifierPacketCaptureUsed: false,
  verifierInjectionUsed: false,
  verifierSubagentSpawned: false,
  productCodeModifiedByVerifier: false,
  sharedIndexesModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalBinariesReadOnly: true,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);
const NON_PORTABLE_PATTERNS = Object.freeze([
  /C:\\Users\\/iu,
  /\/AppData\//iu,
  /\/tmp\//iu,
]);

export class E190Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E190Error';
    this.code = code;
  }
}

const requireCondition = (condition, code, message) => {
  if (!condition) throw new E190Error(code, message);
};

export const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');
export const md5 = (value) => createHash('md5').update(value).digest('hex');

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

export const stableJson = (value) =>
  `${JSON.stringify(canonicalize(value), null, 2)}\n`;

const hex = (value, width = 8) =>
  (Number(value) >>> 0).toString(16).padStart(width, '0');
export const hex32 = (value) => `0x${hex(value, 8)}`;
export const hex16 = (value) => `0x${hex(value, 4)}`;
export const hex8 = (value) => `0x${hex(value, 2)}`;

export const countLines = (value) => {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(String(value));
  if (buffer.length === 0) return 0;
  let newlines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) newlines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? newlines : newlines + 1;
};
export const lineCount = (text) => countLines(Buffer.from(text, 'utf8'));

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E190Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

export function assertPortableContent(text, label) {
  for (const pattern of NON_PORTABLE_PATTERNS) {
    if (pattern.test(text)) {
      throw new E190Error(
        'non-portable-path-detected',
        `${label}: ${pattern}`,
      );
    }
  }
}

const pin = (id, role, logicalPath, bytes, lines, digest) => Object.freeze({
  id,
  role,
  path: logicalPath,
  bytes,
  lines,
  sha256: digest,
});

const CLIENT_ROOT = 'Gayax辉煌客户端/Gayax辉煌客户端';

export const PRIMARY_INPUT_PINS = Object.freeze([
  pin(
    'client-binary',
    'canonical original Gayax client PE32/i386 binary',
    `${CLIENT_ROOT}/gayax.bin`,
    4337664,
    19324,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  ),
  pin(
    'zoned-binary',
    'canonical original zoned ELF32/i386 server binary',
    'server/home/game/newworld/zoned/zoned',
    3380823,
    10243,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  ),
  pin(
    'e130-contract',
    'frozen E130 input hotkeys and skill-gate contract',
    'gayax-web/output/reverse-e130-input-hotkeys/contract.json',
    234320,
    7696,
    'd06f57846c9cf394fa5f0305a1f3935994a9594cac8edca924e9265165bb8bc7',
  ),
  pin(
    'e130-evidence',
    'frozen E130 input hotkeys and dispatch evidence',
    'gayax-web/output/reverse-e130-input-hotkeys/evidence.json',
    378854,
    11792,
    '0bb69849b942a4d4ce064bcc4c34940f83035f2db60adf3ada7129ddc7c2cf48',
  ),
  pin(
    'e130-residuals',
    'frozen E130 open residual register',
    'gayax-web/output/reverse-e130-input-hotkeys/residuals.json',
    7264,
    133,
    'a04eb310fa367534fec3252b93481e47d28253695c32e50c32f1be98740f38d3',
  ),
  pin(
    'e130-manifest',
    'frozen E130 artifact manifest',
    'gayax-web/output/reverse-e130-input-hotkeys/manifest.json',
    3053,
    85,
    '33ba0f28c935b6db295c8b461e9fc9ac2074be7be56de0200c76d55b4d4ebc7b',
  ),
  pin(
    'e151-contract',
    'frozen E151 combat-feedback frame and dispatch contract',
    'gayax-web/output/reverse-e151-client-combat-feedback/contract.json',
    26317,
    671,
    '8620b505f3ba81bd97162eed2045e096eba0d94c289374cd04b11a8c243e6f43',
  ),
  pin(
    'e151-evidence',
    'frozen E151 combat-feedback binary and model evidence',
    'gayax-web/output/reverse-e151-client-combat-feedback/evidence.json',
    131157,
    4326,
    'd7bc30c9428b3c87a5dc0d23e4e98ebafa5c4d78702c32c41a804aa646a07508',
  ),
  pin(
    'e151-residuals',
    'frozen E151 all-open residual register',
    'gayax-web/output/reverse-e151-client-combat-feedback/residuals.json',
    4400,
    103,
    'f390a3ead551c569c638a881d2afc7b9db59e1f7a71c9636efc98549b6720956',
  ),
  pin(
    'e151-manifest',
    'frozen E151 artifact manifest',
    'gayax-web/output/reverse-e151-client-combat-feedback/manifest.json',
    11124,
    297,
    'e79e62b1b2c25dfe7fe7796b6a1959eff42064c18bc3a9c20c950ff752749e2d',
  ),
  pin(
    'e164-contract',
    'frozen E164 combat, cast, target and growth contract',
    'gayax-web/output/reverse-e164-combat-growth-chain-static/contract.json',
    20452,
    450,
    'c9144d8693b89c5abef1eb0b5bd14ac7a46b9bfe92d4262c9cce28584e6a9ba6',
  ),
  pin(
    'e164-evidence',
    'frozen E164 combat and growth static evidence',
    'gayax-web/output/reverse-e164-combat-growth-chain-static/evidence.json',
    1896337,
    65216,
    'bfc8ac53618d935fe7c4c39e000691a87a561751b1553b512b94f3aa2aa5d5cc',
  ),
  pin(
    'e164-residuals',
    'frozen E164 all-open residual register',
    'gayax-web/output/reverse-e164-combat-growth-chain-static/residuals.json',
    3055,
    79,
    'd53f2701e967492ab120b6f15232243eb975ef572817ccd7ad909d4eee3d0dd0',
  ),
  pin(
    'e164-manifest',
    'frozen E164 artifact manifest',
    'gayax-web/output/reverse-e164-combat-growth-chain-static/manifest.json',
    12043,
    325,
    '6b4cd5b0358c7c6ca3fab06144c5fdba195cf67527da7f0488d55e426db0b05e',
  ),
  pin(
    'e83-evidence',
    'frozen E83 experience and growth static evidence',
    'gayax-web/output/reverse-e83-growth/evidence.json',
    74032,
    3231,
    '539f4fe5749eb36b5b719c44be9184038ffca45442d87067fa77126574e27757',
  ),
]);

export const CURRENT_SOURCE_PINS = Object.freeze([
  pin(
    'web-input-keymap',
    'current Web keyboard and shortcut mapping source',
    'gayax-web/public/input-keymap.js',
    8534,
    313,
    '6c3688f52365e6c84722ddfccc7f67433f960884bd2dbaed9b10664730fb73ac',
  ),
  pin(
    'web-skill-ui',
    'current Web skill presentation and action-bar selection source',
    'gayax-web/public/skill-ui.js',
    3962,
    150,
    'ee9e292b56dfec10cf4b322ee1ddc18af24c428b038783871e1f2c09ce87418f',
  ),
  pin(
    'web-game-app',
    'current Web gameplay and action-bar client source',
    'gayax-web/public/game-app.js',
    299341,
    9140,
    '459d2ad1c670985f57322058e4a92f23de1ebe30c8d57b2d5df6beb0d9e7ff21',
  ),
  pin(
    'web-rf-w051-gameplay-state',
    'current Web optimistic cooldown and pending-combat state source',
    'gayax-web/public/rf-w051-gameplay-state.js',
    37526,
    1340,
    'f8d85aba22710941e892d4859cfb2cd41b79e33822fe7efcccf3a59f3a971a94',
  ),
  pin(
    'web-combat-resource-feedback',
    'current Web combat resource feedback reducer',
    'gayax-web/public/combat-resource-feedback.js',
    9895,
    339,
    '59b7ccbb4237802db9724d48562dfa1ac2608855674137a45a03aa140e2eb527',
  ),
  pin(
    'web-realtime',
    'current Web realtime JSON protocol and pending cast source',
    'gayax-web/src/realtime.js',
    152520,
    4849,
    '1a5fe234a438ca81a0afe89756fdbf955b6c11e1bc6956111f006d6d2f38af0d',
  ),
]);

export const INPUT_PINS = Object.freeze([
  ...PRIMARY_INPUT_PINS,
  ...CURRENT_SOURCE_PINS,
]);

export function resolvePinnedPath(rootDirectory, relativePath) {
  requireCondition(
    typeof relativePath === 'string'
    && relativePath.length > 0
    && !path.isAbsolute(relativePath)
    && !relativePath.includes('\\')
    && !relativePath.split('/').includes('..'),
    'unsafe-input-path',
    String(relativePath),
  );
  const resolvedRoot = path.resolve(rootDirectory);
  const resolvedPath = path.resolve(resolvedRoot, ...relativePath.split('/'));
  requireCondition(
    resolvedPath.startsWith(`${resolvedRoot}${path.sep}`),
    'unsafe-input-path',
    resolvedPath,
  );
  return resolvedPath;
}

export function resolveInputPath(inputPin, rootDirectory = REPO_ROOT) {
  if (inputPin.id === 'zoned-binary') {
    const fixturePath = resolvePinnedPath(rootDirectory, inputPin.path);
    if (rootDirectory !== REPO_ROOT && fs.existsSync(fixturePath)) {
      return fixturePath;
    }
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
  return resolvePinnedPath(rootDirectory, inputPin.path);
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
    throw new E190Error(
      'input-pin-mismatch',
      `${inputPin.id}: expected ${JSON.stringify({
        bytes: inputPin.bytes,
        lines: inputPin.lines,
        sha256: inputPin.sha256,
      })} got ${JSON.stringify(identity)}`,
    );
  }
  return {
    id: inputPin.id,
    role: inputPin.role,
    path: inputPin.path,
    ...identity,
    matched: true,
  };
}

export function verifyPinnedFiles(pins, rootDirectory = REPO_ROOT) {
  return pins.map((inputPin) => {
    const filePath = resolveInputPath(inputPin, rootDirectory);
    let buffer;
    try {
      buffer = fs.readFileSync(filePath);
    } catch (error) {
      throw new E190Error(
        'input-missing',
        `${inputPin.id}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    return verifyPinnedBuffer(inputPin, buffer);
  });
}

function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const identities = verifyPinnedFiles(INPUT_PINS, rootDirectory);
  const byId = {};
  const entries = [];
  for (let index = 0; index < INPUT_PINS.length; index += 1) {
    const inputPin = INPUT_PINS[index];
    const filePath = resolveInputPath(inputPin, rootDirectory);
    const buffer = fs.readFileSync(filePath);
    byId[inputPin.id] = {
      pin: inputPin,
      identity: identities[index],
      buffer,
    };
    entries.push({
      id: inputPin.id,
      identity: identities[index],
    });
  }
  return { byId, entries };
}

export function parsePe32Image(buffer, label = 'client-pe32') {
  requireCondition(
    Buffer.isBuffer(buffer) && buffer.length >= 64,
    'pe-header-invalid',
    `${label}: buffer too short`,
  );
  requireCondition(
    buffer.readUInt16LE(0) === 0x5a4d,
    'pe-header-invalid',
    `${label}: missing MZ signature`,
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset >= 0
      && peOffset + 24 <= buffer.length
      && buffer.subarray(peOffset, peOffset + 4).toString('latin1')
        === 'PE\0\0',
    'pe-header-invalid',
    `${label}: missing PE signature`,
  );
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
    requireCondition(
      base + 40 <= buffer.length,
      'pe-header-invalid',
      `${label}: section table truncated`,
    );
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
  return {
    buffer,
    imageBase,
    machine,
    peOffset,
    sectionCount,
    optionalMagic,
    sections,
    readVirtual(address, byteLength) {
      const relative = address - imageBase;
      const section = sections.find((candidate) => (
        relative >= candidate.virtualAddress
        && relative + byteLength <= candidate.virtualAddress + candidate.rawSize
      ));
      requireCondition(
        section !== undefined,
        'pe-range-unmapped',
        `${label}: ${hex32(address)} + ${byteLength}`,
      );
      const offset = section.rawOffset + relative - section.virtualAddress;
      return buffer.subarray(offset, offset + byteLength);
    },
  };
}

export function parseElf32Image(buffer, label = 'zoned-elf32') {
  requireCondition(
    Buffer.isBuffer(buffer)
      && buffer.length >= 52
      && buffer.readUInt32BE(0) === 0x7f454c46
      && buffer[4] === 1
      && buffer[5] === 1,
    'elf-header-invalid',
    `${label}: not ELF32 little-endian`,
  );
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
      requireCondition(
        segment !== undefined,
        'elf-range-unmapped',
        `${label}: ${hex32(address)} + ${byteLength}`,
      );
      const offset = segment.offset + address - segment.virtualAddress;
      return buffer.subarray(offset, offset + byteLength);
    },
  };
}

const span = (id, name, address, bytes, digest, role) => Object.freeze({
  id,
  name,
  address,
  bytes,
  sha256: digest,
  role,
});

export const CLIENT_SPAN_SPECS = Object.freeze([
  span('start_cast', 'StartCast', 0x0046bef0, 1447, '609cce003dd6ff5a516de7efe1661f5daaeeae513491e48f8bae4790052fa0b0', 'client StartCast decoder and class-1 cooldown insert'),
  span('cast_hit', 'CastHit_or_CasterHit', 0x0046c4a0, 5016, '667652b0f45ba4f3df9df9c3b3cf98975a2d88c89effce569bb04d9b25c42b96', 'shared client handler target for opcodes 0x000c and 0x0050'),
  span('cast_end', 'CastEnd', 0x0046dba0, 189, '24e6dfe818e9f5630bd649fec2c610c7a39c4ee26fee69f32153720322c744df', 'client CastEnd recast class-2 insert and HUD down-time bit'),
  span('deactivate_cast', 'DeactivateCast', 0x0044d2c0, 119, '5d6ca1f764921814a12e83486ef65cfa7dbd22b998c88cfa816e976e129b4e8e', 'client DeactivateCast cooldown removal and optional sentinel'),
  span('activate_cast', 'ActivateCast', 0x0044d360, 77, 'f8006059d59eaab437b02e966b24643bdd85ab469e8b5a3d3f70ef499b01c378', 'client ActivateCast cooldown removal only'),
  span('bad_cast', 'BadCast', 0x0044abe0, 689, 'dbb101e4ec91b0d2a3ed0e53fd7c9368301b148ff0d70aa5aed1db5a56b66b30', 'client BadCast cleanup and feedback'),
  span('update_skill_point_exp', 'UpdateSkillPointExp', 0x00466630, 304, '691fbff888f449676645f1b8ccbc814accefec6eddcc9d39f2b2fc8699d123d9', 'client 0x00a6 skill point/EXP reader'),
  span('notify_skill_exp', 'NotifySkillExp', 0x004731a0, 369, '02c656ed88d9a25490b5de452bc4af5009e9574614d32979e64aa809468e60b0', 'client 0x0131 skill EXP reader'),
  span('notify_level_skill_war_exp', 'NotifyLevelSkillWarExp', 0x00473570, 1185, '7ab30850bb7aab9df95925dedb30ffe7de63c3ead9d2226c68473fe200e8cdc1', 'client 0x0133 level/skill/war EXP reader'),
  span('cooldown_insert', 'cooldown_insert_4f8f90', 0x004f8f90, 176, 'cb6d084baf714af891bfff36508c4ca6b46318ddedf2c3b2c8a8ce114106f129', '12-byte cooldown vector insert, class-3 transform and refresh'),
  span('cooldown_lookup', 'cooldown_lookup_4f90d0', 0x004f90d0, 51, '3c2b1184c740d8251a65ad6a2adcfb0c6608d47ae5e787152b8314956384fd10', 'cooldown lookup returning stored class or zero'),
  span('cooldown_remove', 'cooldown_remove_4f9040', 0x004f9040, 133, '253989f3cfd600ae8290b102da4646ace0cc5649506093ec9d308f5418e1b4e4', 'cooldown key removal and conditional refresh'),
  span('builder_8007', 'client_8007_builder', 0x00450b60, 107, 'ca22a3c2081ceaa1e8abf7e3075fabfbc72e076b53fe22a026d2d13eea321497', 'client 0x8007 cast request builder, declared 8 / wire 12'),
  span('builder_8002', 'client_8002_builder', 0x004502c0, 113, '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a', 'client 0x8002 target-select builder, declared 8 / wire 12'),
  span('skill_lookup', 'skill_lookup_4fac70', 0x004fac70, 108, 'fa970fe47e906a6bf7d0ac82df1a179193e42db1fc5e372d4cd8491d0fdc8394', 'client skill table lookup before gate ordering'),
  span('resource_feedback', 'combat_feedback_536bd0', 0x00536bd0, 276, 'a55ca581f218b05ea815086f567c47c8371804e3684aff554afab9725283e3b8', 'client combat resource feedback formatting anchor'),
]);

export const ELF_SPAN_SPECS = Object.freeze([
  span('DoStartCastMsg', 'DoStartCastMsg', 0x080a5ad4, 141, '6717effe3362583950ced6755bf4d82c432c08fa0853c8b2f95ec48df6d7982f', 'server 0x000b StartCastMsg constructor'),
  span('DoCastHit', 'DoCastHit', 0x080a5b64, 141, '1805d38e50854f84bbed3da6eb2c9e0a5b450ae1478ba0625c5dc1b6caa944ae', 'server 0x000c CastHit constructor'),
  span('DoCasterHit', 'DoCasterHit', 0x080a5bf4, 141, '3cdbb299886ecb60ad0fd25f342190330af6d0259678a02a5ebd647476b83987', 'server 0x0050 CasterHit constructor'),
  span('DoBadCast', 'DoBadCast', 0x080a5c84, 141, 'a07ad34e7d47bff71420d9af2100d3e54be9fc936794ceda2aada3fa80cf0834', 'server 0x000d BadCast constructor'),
  span('DoCastEnd', 'DoCastEnd', 0x080a5da4, 141, '562f01aa9ae2b008c16eed6c1b8cdfdfbff34d87847f9076d4e8116c6f968f75', 'server 0x0116 CastEnd constructor'),
  span('DoDeactivateCast', 'DoDeactivateCast', 0x08118088, 141, '3699838490296f8746c27f2cadb42017a3c9a89f41f97268943df5a10e43e1b4', 'server 0x00b1 DeactivateCast constructor'),
  span('DoActivateCast', 'DoActivateCast', 0x08118118, 141, 'c2ed472fff6ceb90503a781fce8eeb2621e4768407d58618d8f88d7e40f4ab4a', 'server 0x00b2 ActivateCast constructor'),
  span('DoPlayerRecast', 'DoPlayerRecast', 0x080788c8, 141, '99a426b873414a07bb3de0c46b8c7e98735efe891d155d18449b532efd8e8f38', 'server 0x004f PlayerRecast constructor'),
  span('DoNotifySkillExp', 'DoNotifySkillExp', 0x080c5ed4, 141, '60a8f7cb7b0c1b62c6f628ee5bafe88aab0eaa3f6b2779b0cf30fdbb8ded5049', 'server 0x0131 NotifySkillExp constructor'),
  span('DoNotifyLevelSkillWarExp', 'DoNotifyLevelSkillWarExp', 0x080c5ff4, 141, '502bc12e8a429b17321860e6336a6c39fab5f449d9b8da338a39cc868981d15e', 'server 0x0133 NotifyLevelSkillWarExp constructor'),
  span('DoUpdateSkillPointExp', 'DoUpdateSkillPointExp', 0x080fec18, 141, 'b0e70d6344628bcb7a8597f10c3d8b9f9a9182d4476a5684f6df3cfab6d86ef9', 'server 0x00a6 UpdateSkillPointExp constructor'),
  span('get_cast_cost', 'get_cast_cost', 0x080a1a18, 128, 'ae483c06468fe40b634718d52c254867cb89f915f7db41b56fcaebd289b16dc9', 'MP/SP cost clamp and truncation helper'),
  span('DoUpStartCast', 'DoUpStartCast', 0x080a4854, 2740, '8763e9e256ac67d8748890c00bcf82bd616e9a99e683356632d3f5c3821942f2', 'server 0x8007 normal skill cast submission'),
  span('DoUpItemCast', 'DoUpItemCast', 0x080a3f1c, 2360, 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2', 'server 0x8335 item cast submission'),
  span('cast_body', 'cast_body', 0x080a3004, 2576, '0cbc6adef2ebc53388bbabf888762bbe55b686a7e7d2f395bbab778039f72e7a', 'cast completion resource/item commit and target/event dispatch'),
  span('DoUpStartCraft', 'DoUpStartCraft', 0x0812983c, 484, '118dd24c8c6f1ff89c3ca8ef1ad3578312aeea5aa29e01966caa753f40d180ce', 'server 0x8355 craft handler kept distinct from cast'),
  span('spawn_mana_update', 'spawn_mana_update', 0x080a5a04, 208, '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081', 'u16 MP update/notification path'),
  span('spawn_stamina_update', 'spawn_stamina_update', 0x080a5934, 208, 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b', 'u16 SP update/notification path'),
]);

export const CLIENT_DISPATCH_TABLE_SPECS = Object.freeze([
  Object.freeze({ id: 'early_targets', address: 0x0045fa40, bytes: 56, sha256: '0263188b2a7a90f99d4399739f67901c93d4ea4141a99e5eed7fbc46a3f2061a' }),
  Object.freeze({ id: 'early_tags', address: 0x0045fa78, bytes: 27, sha256: '6b32178a4ae4c5d2be65095eb38e0860d8bccda088451731a860180a9d583633' }),
  Object.freeze({ id: 'low_targets', address: 0x0045fa94, bytes: 508, sha256: '83786775cd7df5ba88d09d569cf56487853d2d644e99c419d5987b975a42ce6b' }),
  Object.freeze({ id: 'low_tags', address: 0x0045fc90, bytes: 197, sha256: 'bb709764d4a6f0bf3bd83e84372fb66bb2ba28fe364b889a4e67887f2a294be4' }),
  Object.freeze({ id: 'high_targets', address: 0x0045fd7c, bytes: 532, sha256: 'f8507c7a1187827bb7f0ca6865d859c3fcd2bdd8f8512c9dd5f4ee11e0739f93' }),
  Object.freeze({ id: 'high_tags', address: 0x0045ff90, bytes: 211, sha256: '0ca393f01c8de479b53b181bf066c188bb6e0e1bea911b0e1d203d4c47a4521f' }),
]);

export const DEFAULT_CLIENT_DISPATCH_TARGET = 0x0045fa32;

export const PACKET_SPECS = Object.freeze([
  Object.freeze({ key: 'startCast', constructor: 'DoStartCastMsg', constructorAddress: 0x080a5ad4, stabs: 'StartCastMsg', opcode: 0x000b, wireBytes: 18, declaredLength: 14, range: 'early', wrapper: 0x0045c40c, wrapperCallSite: 0x0045c416, clientHandler: 0x0046bef0 }),
  Object.freeze({ key: 'castHit', constructor: 'DoCastHit', constructorAddress: 0x080a5b64, stabs: 'CastHit', opcode: 0x000c, wireBytes: 18, declaredLength: 14, range: 'early', wrapper: 0x0045c428, wrapperCallSite: 0x0045c456, clientHandler: 0x0046c4a0 }),
  Object.freeze({ key: 'casterHit', constructor: 'DoCasterHit', constructorAddress: 0x080a5bf4, stabs: 'CasterHit', opcode: 0x0050, wireBytes: 24, declaredLength: 20, range: 'low', wrapper: 0x0045c5d6, wrapperCallSite: 0x0045c603, clientHandler: 0x0046c4a0 }),
  Object.freeze({ key: 'badCast', constructor: 'DoBadCast', constructorAddress: 0x080a5c84, stabs: 'BadCast', opcode: 0x000d, wireBytes: 18, declaredLength: 14, range: 'early', wrapper: 0x0045c468, wrapperCallSite: 0x0045c472, clientHandler: 0x0044abe0 }),
  Object.freeze({ key: 'castEnd', constructor: 'DoCastEnd', constructorAddress: 0x080a5da4, stabs: 'CastEnd', opcode: 0x0116, wireBytes: 24, declaredLength: 20, range: 'high', wrapper: 0x0045f35b, wrapperCallSite: 0x0045f365, clientHandler: 0x0046dba0 }),
  Object.freeze({ key: 'deactivateCast', constructor: 'DoDeactivateCast', constructorAddress: 0x08118088, stabs: 'DeactivateCast', opcode: 0x00b1, wireBytes: 12, declaredLength: 8, range: 'low', wrapper: 0x0045e593, wrapperCallSite: 0x0045e59d, clientHandler: 0x0044d2c0 }),
  Object.freeze({ key: 'activateCast', constructor: 'DoActivateCast', constructorAddress: 0x08118118, stabs: 'ActivateCast', opcode: 0x00b2, wireBytes: 10, declaredLength: 6, range: 'low', wrapper: 0x0045e5af, wrapperCallSite: 0x0045e5b9, clientHandler: 0x0044d360 }),
  Object.freeze({ key: 'playerRecast', constructor: 'DoPlayerRecast', constructorAddress: 0x080788c8, stabs: 'PlayerRecast', opcode: 0x004f, wireBytes: 16, declaredLength: 12, range: 'low', wrapper: null, wrapperCallSite: null, clientHandler: null }),
  Object.freeze({ key: 'notifySkillExp', constructor: 'DoNotifySkillExp', constructorAddress: 0x080c5ed4, stabs: 'NotifySkillExp', opcode: 0x0131, wireBytes: 28, declaredLength: 24, range: 'high', wrapper: 0x0045f43b, wrapperCallSite: 0x0045f445, clientHandler: 0x004731a0 }),
  Object.freeze({ key: 'notifyLevelSkillWarExp', constructor: 'DoNotifyLevelSkillWarExp', constructorAddress: 0x080c5ff4, stabs: 'NotifyLevelSkillWarExp', opcode: 0x0133, wireBytes: 72, declaredLength: 68, range: 'high', wrapper: 0x0045f4ab, wrapperCallSite: 0x0045f4b5, clientHandler: 0x00473570 }),
  Object.freeze({ key: 'updateSkillPointExp', constructor: 'DoUpdateSkillPointExp', constructorAddress: 0x080fec18, stabs: 'UpdateSkillPointExp', opcode: 0x00a6, wireBytes: 28, declaredLength: 24, range: 'low', wrapper: 0x0045ca50, wrapperCallSite: 0x0045ca5a, clientHandler: 0x00466630 }),
]);

const field = (name, offset, width, signed = false, type = width === 16 ? 'u16' : 'u32') =>
  Object.freeze({ name, offset, offsetBits: offset * 8, width, bits: width * 8, signed, type });

export const STABS_STRUCT_SPECS = Object.freeze([
  Object.freeze({ name: 'StartCastMsg', size: 18, fields: Object.freeze([field('SpawnId', 8, 2), field('SpellId', 10, 2), field('TargetId', 12, 2), field('TimeId', 14, 2), field('CastTime', 16, 2)]) }),
  Object.freeze({ name: 'CastHit', size: 18, fields: Object.freeze([field('SpawnId', 8, 2), field('TargetId', 10, 2), field('TimeId', 12, 2), field('SpellId', 14, 2), field('FullResist', 16, 2)]) }),
  Object.freeze({ name: 'CasterHit', size: 24, fields: Object.freeze([field('SpawnId', 8, 2), field('TargetId', 10, 2), field('SpellId', 12, 2), field('TimeId', 14, 2), field('TimeLeft', 16, 4), field('FullResist', 20, 4)]) }),
  Object.freeze({ name: 'BadCast', size: 18, fields: Object.freeze([field('SpawnId', 8, 2), field('SpellId', 10, 2), field('TimeId', 12, 2), field('Cause', 14, 2), field('TargetId', 16, 2)]) }),
  Object.freeze({ name: 'CastEnd', size: 24, fields: Object.freeze([field('SpawnId', 8, 2), field('TargetId', 10, 2), field('SpellId', 12, 2), field('TimeId', 14, 2), field('RecastTime', 16, 4), field('DownTime', 20, 4)]) }),
  Object.freeze({ name: 'ActivateCast', size: 10, fields: Object.freeze([field('ArtId', 8, 2)]) }),
  Object.freeze({ name: 'DeactivateCast', size: 12, fields: Object.freeze([field('ArtId', 8, 2), field('TimeLeft', 10, 2)]) }),
  Object.freeze({ name: 'PlayerRecast', size: 16, fields: Object.freeze([field('SpellSkillId', 8, 2), field('TimeLeft', 12, 4)]) }),
  Object.freeze({ name: 'NotifySkillExp', size: 28, fields: Object.freeze([field('FinalSkillExp', 8, 4, true, 'i32'), field('CurSkillPoint', 12, 2), field('CurSkillExp', 16, 4), field('MaxSkillExp', 20, 4), field('TotalSkillPoint', 24, 2)]) }),
  Object.freeze({ name: 'NotifyLevelSkillWarExp', size: 72, fields: Object.freeze([field('FinalExp', 8, 4), field('KillExp', 12, 4), field('CampExp', 16, 4), field('ZoneExp', 20, 4), field('CurExp', 24, 4), field('MaxExp', 28, 4), field('FinalSkillExp', 32, 4), field('CurSkillPoint', 36, 2), field('CurSkillExp', 40, 4), field('MaxSkillExp', 44, 4), field('TotalSkillPoint', 48, 2), field('FinalWarExp', 52, 4), field('CurWarPoint', 56, 2), field('CurWarExp', 60, 4), field('MaxWarExp', 64, 4), field('TotalWarPoint', 68, 2)]) }),
  Object.freeze({ name: 'UpdateSkillPointExp', size: 28, fields: Object.freeze([field('SpawnId', 8, 2), field('SkillPoint', 10, 2), field('SkillExp', 12, 4), field('SkillExp100', 16, 4), field('UpSkillPoint', 20, 2), field('SkillExpDelta', 24, 4, true, 'i32')]) }),
]);

export const RAW_CLIENT_READ_SPECS = Object.freeze([
  Object.freeze({ packet: 'startCast', scope: 'cooldown-relevant', address: 0x0046bef0, reads: Object.freeze([Object.freeze({ label: 'SpellId', offset: 10, width: 2, signed: false, stabsField: 'SpellId' }), Object.freeze({ label: 'CastTime', offset: 16, width: 2, signed: false, stabsField: 'CastTime' })]) }),
  Object.freeze({ packet: 'castEnd', scope: 'cooldown-relevant', address: 0x0046dba0, reads: Object.freeze([Object.freeze({ label: 'SpellId', offset: 12, width: 2, signed: false, stabsField: 'SpellId' }), Object.freeze({ label: 'RecastTime', offset: 16, width: 4, signed: false, stabsField: 'RecastTime' }), Object.freeze({ label: 'DownTime', offset: 20, width: 4, signed: false, stabsField: 'DownTime' })]) }),
  Object.freeze({ packet: 'deactivateCast', scope: 'cooldown-relevant', address: 0x0044d2c0, reads: Object.freeze([Object.freeze({ label: 'ArtId', offset: 8, width: 2, signed: false, stabsField: 'ArtId' }), Object.freeze({ label: 'TimeLeft', offset: 10, width: 2, signed: false, stabsField: 'TimeLeft' })]) }),
  Object.freeze({ packet: 'activateCast', scope: 'cooldown-relevant', address: 0x0044d360, reads: Object.freeze([Object.freeze({ label: 'ArtId', offset: 8, width: 2, signed: false, stabsField: 'ArtId' })]) }),
  Object.freeze({ packet: 'updateSkillPointExp', scope: 'exact-exp-reader', address: 0x00466630, reads: Object.freeze([Object.freeze({ label: 'skillPoint', offset: 10, width: 2, signed: false, stabsField: 'SkillPoint' }), Object.freeze({ label: 'skillExp', offset: 12, width: 4, signed: false, stabsField: 'SkillExp' }), Object.freeze({ label: 'skillExp100', offset: 16, width: 4, signed: false, stabsField: 'SkillExp100' }), Object.freeze({ label: 'upSkillPoint', offset: 20, width: 2, signed: false, stabsField: 'UpSkillPoint' }), Object.freeze({ label: 'skillExpDelta', offset: 24, width: 4, signed: true, stabsField: 'SkillExpDelta' })]) }),
  Object.freeze({ packet: 'notifySkillExp', scope: 'exact-exp-reader', address: 0x004731a0, reads: Object.freeze([Object.freeze({ label: 'finalSkillExp', offset: 8, width: 4, signed: true, stabsField: 'FinalSkillExp' }), Object.freeze({ label: 'curSkillPoint', offset: 12, width: 2, signed: false, stabsField: 'CurSkillPoint' }), Object.freeze({ label: 'curSkillExp', offset: 16, width: 4, signed: false, stabsField: 'CurSkillExp' }), Object.freeze({ label: 'maxSkillExp', offset: 20, width: 4, signed: false, stabsField: 'MaxSkillExp' }), Object.freeze({ label: 'totalSkillPoint', offset: 24, width: 2, signed: false, stabsField: 'TotalSkillPoint' })]) }),
  Object.freeze({ packet: 'notifyLevelSkillWarExp', scope: 'exact-exp-reader', address: 0x00473570, reads: Object.freeze([Object.freeze({ label: 'finalExp', offset: 8, width: 4, signed: false, stabsField: 'FinalExp' }), Object.freeze({ label: 'killExp', offset: 12, width: 4, signed: false, stabsField: 'KillExp' }), Object.freeze({ label: 'campExp', offset: 16, width: 4, signed: false, stabsField: 'CampExp' }), Object.freeze({ label: 'zoneExp', offset: 20, width: 4, signed: false, stabsField: 'ZoneExp' }), Object.freeze({ label: 'curExp', offset: 24, width: 4, signed: false, stabsField: 'CurExp' }), Object.freeze({ label: 'maxExp', offset: 28, width: 4, signed: false, stabsField: 'MaxExp' }), Object.freeze({ label: 'finalSkillExp', offset: 32, width: 4, signed: false, stabsField: 'FinalSkillExp' }), Object.freeze({ label: 'curSkillPoint', offset: 36, width: 2, signed: false, stabsField: 'CurSkillPoint' }), Object.freeze({ label: 'curSkillExp', offset: 40, width: 4, signed: false, stabsField: 'CurSkillExp' }), Object.freeze({ label: 'maxSkillExp', offset: 44, width: 4, signed: false, stabsField: 'MaxSkillExp' }), Object.freeze({ label: 'totalSkillPoint', offset: 48, width: 2, signed: false, stabsField: 'TotalSkillPoint' }), Object.freeze({ label: 'finalWarExp', offset: 52, width: 4, signed: false, stabsField: 'FinalWarExp' }), Object.freeze({ label: 'curWarPoint', offset: 56, width: 2, signed: false, stabsField: 'CurWarPoint' }), Object.freeze({ label: 'curWarExp', offset: 60, width: 4, signed: false, stabsField: 'CurWarExp' }), Object.freeze({ label: 'maxWarExp', offset: 64, width: 4, signed: false, stabsField: 'MaxWarExp' }), Object.freeze({ label: 'totalWarPoint', offset: 68, width: 2, signed: false, stabsField: 'TotalWarPoint' })]) }),
]);

export function resolveCallTarget(bytesHex, site) {
  const buffer = Buffer.isBuffer(bytesHex)
    ? bytesHex
    : Buffer.from(bytesHex, 'hex');
  if (buffer.length !== 5 || buffer[0] !== 0xe8) return null;
  return (site + 5 + buffer.readInt32LE(1)) >>> 0;
}

const relCallHex = (site, target) => {
  const buffer = Buffer.alloc(5);
  buffer[0] = 0xe8;
  buffer.writeInt32LE((target - (site + 5)) | 0, 1);
  return buffer.toString('hex');
};

const callSpec = (id, site, target, role) => Object.freeze({
  id,
  site,
  target,
  bytes: relCallHex(site, target),
  role,
});

export const CLIENT_CALL_SPECS = Object.freeze(
  PACKET_SPECS.filter((spec) => spec.wrapperCallSite !== null).map((spec) =>
    callSpec(
      `dispatch-${hex16(spec.opcode)}`,
      spec.wrapperCallSite,
      spec.clientHandler,
      `${hex16(spec.opcode)} wrapper ${hex32(spec.wrapper)} to handler ${hex32(spec.clientHandler)}`,
    ),
  ),
);

export const ELF_CALL_SPECS = Object.freeze([
  callSpec('start-cast-caller', 0x080a5420, 0x080a5ad4, 'spawn_cast_msg to DoStartCastMsg'),
  callSpec('cast-hit-caller', 0x080a560c, 0x080a5b64, 'DoCastHit caller'),
  callSpec('caster-hit-caller', 0x080a5512, 0x080a5bf4, 'DoCasterHit caller'),
  callSpec('bad-cast-caller-a', 0x080a5738, 0x080a5c84, 'DoBadCast caller'),
  callSpec('bad-cast-caller-b', 0x080a57a2, 0x080a5c84, 'DoBadCast caller'),
  callSpec('bad-cast-caller-c', 0x080a58c0, 0x080a5c84, 'DoBadCast caller'),
  callSpec('bad-cast-caller-d', 0x080a592a, 0x080a5c84, 'DoBadCast caller'),
  callSpec('cast-end-caller', 0x080a3a68, 0x080a5da4, 'cast lifecycle to DoCastEnd'),
  callSpec('deactivate-caller-a', 0x0811820c, 0x08118088, 'DeactivateCast caller'),
  callSpec('deactivate-caller-b', 0x08118318, 0x08118088, 'DeactivateCast caller'),
  callSpec('activate-caller', 0x0811827b, 0x08118118, 'ActivateCast caller'),
  callSpec('notify-skill-caller', 0x080ece5a, 0x080c5ed4, 'skill EXP notification caller'),
  callSpec('notify-war-caller-a', 0x080c754a, 0x080c5ff4, 'level/skill/war EXP caller'),
  callSpec('notify-war-caller-b', 0x080c7fe0, 0x080c5ff4, 'level/skill/war EXP caller'),
  callSpec('update-skill-caller', 0x080fe543, 0x080fec18, 'skill point/EXP update caller'),
  callSpec('dispatch-8007', 0x08069941, 0x080a4854, 'interpret_single 0x8007 dispatch'),
  callSpec('dispatch-8335', 0x08069959, 0x080a3f1c, 'interpret_single 0x8335 dispatch'),
  callSpec('dispatch-8355', 0x08069f59, 0x0812983c, 'interpret_single 0x8355 dispatch'),
  callSpec('start-cost-mp', 0x080a4d0e, 0x080a1a18, 'DoUpStartCast MP cost'),
  callSpec('start-cost-sp', 0x080a4d5e, 0x080a1a18, 'DoUpStartCast SP cost'),
  callSpec('start-component', 0x080a5083, 0x080a0e10, 'DoUpStartCast spawn_cast_instance_art'),
  callSpec('start-mana-update', 0x080a50a7, 0x080a5a04, 'DoUpStartCast component MP update'),
  callSpec('start-stamina-update', 0x080a50c3, 0x080a5934, 'DoUpStartCast component SP update'),
  callSpec('start-make-cast', 0x080a51d0, 0x080a16c8, 'DoUpStartCast make_cast'),
  callSpec('start-add-cast', 0x080a51e7, 0x080a1858, 'DoUpStartCast add_cast'),
  callSpec('start-message', 0x080a5211, 0x080a5308, 'DoUpStartCast spawn_cast_msg'),
  callSpec('item-cost-mp', 0x080a4326, 0x080a1a18, 'DoUpItemCast MP cost'),
  callSpec('item-cost-sp', 0x080a4372, 0x080a1a18, 'DoUpItemCast SP cost'),
  callSpec('item-component', 0x080a4608, 0x080a0e10, 'DoUpItemCast spawn_cast_instance_art'),
  callSpec('item-mana-update', 0x080a462c, 0x080a5a04, 'DoUpItemCast component MP update'),
  callSpec('item-stamina-update', 0x080a4648, 0x080a5934, 'DoUpItemCast component SP update'),
  callSpec('item-consume', 0x080a4678, 0x080a27ec, 'DoUpItemCast consume item'),
  callSpec('item-make-cast', 0x080a4716, 0x080a16c8, 'DoUpItemCast make_cast'),
  callSpec('item-add-cast', 0x080a472d, 0x080a1858, 'DoUpItemCast add_cast'),
  callSpec('item-message', 0x080a475b, 0x080a5308, 'DoUpItemCast spawn_cast_msg'),
  callSpec('body-mana-update', 0x080a3603, 0x080a5a04, 'cast_body MP commit'),
  callSpec('body-stamina-update', 0x080a3626, 0x080a5934, 'cast_body SP commit'),
  callSpec('body-consume', 0x080a365c, 0x080a27ec, 'cast_body item consumption'),
  callSpec('body-make-bullet', 0x080a368a, 0x08100a94, 'cast_body make_bullet'),
  callSpec('body-add-bullet', 0x080a369d, 0x08100ba8, 'cast_body add_bullet'),
  callSpec('body-badart', 0x080a36cf, 0x080a5628, 'cast_body BadArt cleanup'),
  callSpec('body-event-a', 0x080a3854, 0x08112754, 'cast_body event dispatch'),
  callSpec('body-event-b', 0x080a386d, 0x08112818, 'cast_body event dispatch'),
  callSpec('body-recast-a', 0x080a3935, 0x081179a8, 'cast_body recast schedule'),
  callSpec('body-recast-b', 0x080a3943, 0x08117a20, 'cast_body recast schedule'),
]);

export const HOTBAR_LAYOUT = Object.freeze({
  activeSlotCount: 100,
  provisionedSlotCount: 101,
  pageCount: 10,
  slotsPerPage: 10,
  keyOrder: Object.freeze(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']),
  digitToSlotInPage: Object.freeze({
    '0': 0, '1': 1, '2': 2, '3': 3, '4': 4,
    '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  }),
  kindArrayBytesPerEntry: 2,
  dataArrayBytesPerEntry: 4,
  gatheringStride: 8,
  stringStride: 129,
  pageStringStride: 1290,
});

function normalizeDigit(digit) {
  if (typeof digit === 'number' && Number.isInteger(digit)) {
    requireCondition(digit >= 0 && digit <= 9, 'hotbar-digit-invalid', String(digit));
    return String(digit);
  }
  const text = String(digit ?? '');
  const match = /^Digit([0-9])$/u.exec(text);
  const normalized = match ? match[1] : text;
  requireCondition(/^[0-9]$/u.test(normalized), 'hotbar-digit-invalid', text);
  return normalized;
}

export function modelHotbarDigit({
  digit,
  modifier = 'none',
  currentPage = 0,
  uiPresent = true,
  hudPresent = true,
  wrapEnabled = true,
} = {}) {
  const key = normalizeDigit(digit);
  const slotInPage = HOTBAR_LAYOUT.digitToSlotInPage[key];
  const safePage = Number.isInteger(currentPage)
    ? Math.max(0, Math.min(9, currentPage))
    : 0;
  const normalizedModifier = ['none', 'shift', 'ctrl'].includes(modifier)
    ? modifier
    : 'none';
  const uiReady = uiPresent && hudPresent;
  const trace = [`modifier:${normalizedModifier}`];
  if (normalizedModifier === 'shift') {
    if (!uiReady) {
      trace.push('missing-manager-or-hud:return');
      return {
        outcome: 'shift-noop',
        page: safePage,
        slot: null,
        setter: null,
        trace,
      };
    }
    const page = slotInPage;
    const changed = page !== safePage;
    trace.push(`direct-page-setter:${page}`);
    return {
      outcome: 'shift-page-set',
      page,
      slot: null,
      setter: {
        accepted: true,
        changed,
        page,
        event: changed ? 'ui-page-change' : null,
        wrapDisplayHandled: true,
      },
      trace,
    };
  }

  let page;
  if (normalizedModifier === 'ctrl') {
    if (!uiReady) {
      page = 0;
      trace.push('missing-manager-or-hud:page0');
    } else if (wrapEnabled) {
      page = safePage + 1 >= 10 ? 0 : safePage + 1;
      trace.push(page === 0 ? 'wrap:current+1>=10->0' : 'wrap:current+1');
    } else {
      page = safePage + 1 >= 10 ? safePage : safePage + 1;
      if (safePage === 9) trace.push('wrap-disabled:keep-current');
    }
  } else if (!uiReady) {
    page = 0;
    trace.push('missing-manager-or-hud:page0');
  } else {
    page = safePage;
    trace.push('read-current-page');
  }
  const slot = page * 10 + slotInPage;
  trace.push(`slot:${page}*10+${slotInPage}=${slot}`, 'call:0x004886c0');
  return {
    outcome: 'activate-slot',
    page,
    slot,
    setter: null,
    trace,
  };
}

export function modelPageWrapper({
  direction,
  page,
  flipFlag = 0,
  wrapGuardEnabled = false,
} = {}) {
  const safePage = Number.isInteger(page) ? Math.max(0, Math.min(9, page)) : 0;
  const flip = flipFlag ? 1 : 0;
  if (wrapGuardEnabled) {
    return {
      changed: false,
      page: safePage,
      flipFlag: flip,
      refreshCalled: false,
      trace: ['wrap-enabled:return'],
    };
  }
  if (direction === 'up') {
    if (flip !== 0) {
      return {
        changed: false,
        page: safePage,
        flipFlag: flip,
        refreshCalled: false,
        trace: ['up:flip-nonzero:return'],
      };
    }
    const nextPage = safePage === 9 ? 0 : safePage + 1;
    return {
      changed: true,
      page: nextPage,
      flipFlag: 1,
      uiEventFlag69: 1,
      uiVtableCall: '0x64',
      refreshCalled: true,
      trace: ['up', 'flip:0->1', `page:${safePage}->${nextPage}`, 'refresh'],
    };
  }
  if (flip === 0) {
    return {
      changed: false,
      page: safePage,
      flipFlag: flip,
      refreshCalled: false,
      trace: ['down:flip-zero:return'],
    };
  }
  const nextPage = safePage === 0 ? 9 : safePage - 1;
  return {
    changed: true,
    page: nextPage,
    flipFlag: 0,
    uiEventFlag69: 1,
    uiVtableCall: '0x64',
    refreshCalled: true,
    trace: ['down', 'flip:1->0', `page:${safePage}->${nextPage}`, 'refresh'],
  };
}

export function modelPageRefresh({ page = 0, includeNextPage = false } = {}) {
  const safePage = Math.max(0, Math.min(9, Number(page) || 0));
  const pages = includeNextPage
    ? [safePage, safePage === 9 ? 0 : safePage + 1]
    : [safePage];
  const slots = pages.flatMap((currentPage) =>
    Array.from({ length: 10 }, (_, index) => currentPage * 10 + index),
  );
  return { page: safePage, pages, slots, slotCount: slots.length };
}

export function modelHotbarIncomingSlot({
  opcode,
  slotIndex,
  kind = 78,
  data = 0x12345678,
  availableSlots = 101,
} = {}) {
  requireCondition(
    [0x004e, 0x008d, 0x018b, 0x018c].includes(opcode),
    'hotbar-opcode-invalid',
    hex16(opcode),
  );
  const index = Number(slotIndex);
  if (!Number.isInteger(index) || index < 0 || index >= availableSlots) {
    return {
      opcode: hex16(opcode),
      slotIndex: index,
      accepted: false,
      uncheckedOutOfBoundsWrite: Number.isInteger(index) && index >= availableSlots,
      withinProvisionedArray: false,
      withinActiveRange: false,
      refreshCalled: false,
    };
  }
  return {
    opcode: hex16(opcode),
    slotIndex: index,
    accepted: true,
    uncheckedOutOfBoundsWrite: false,
    withinProvisionedArray: index < 101,
    withinActiveRange: index < 100,
    finalKind: kind,
    finalData: data,
    refreshCalled: true,
  };
}

export function modelSkillGate({
  selfId = 1,
  currentId = 1,
  blockedMaskWord = 0,
  skillId = 78,
  foundSkill = true,
  targetFlagWord = 0,
  activeSkillId = 0,
  cooldownResult = 0,
  targetId = 2,
  mode = 0,
  prerequisiteSlots = [],
  learnedSkills = [],
} = {}) {
  if (selfId !== currentId) {
    return { outcome: 'logged-self-id-mismatch', logCode: 0x4a, trace: ['self-id!=current-id', 'log:0x0000004a'] };
  }
  if ((Number(blockedMaskWord) & 0x00043a8f) !== 0) {
    return { outcome: 'silent-blocked-mask', blockedBits: Number(blockedMaskWord) & 0x00043a8f, trace: ['self-id==current-id', 'blocked-mask-nonzero', 'silent-return'] };
  }
  if (skillId >= 0xfde9 && skillId <= 0xfffe) {
    return { outcome: 'special-range-ui-return', trace: ['self-id==current-id', 'special-range', 'call:0x004f7f40'] };
  }
  if (!foundSkill) {
    return { outcome: 'silent-skill-not-found', trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'not-found', 'silent-return'] };
  }
  if ((Number(targetFlagWord) & 0x8000) !== 0) {
    return { outcome: 'error-target-blocked', errorCode: 0xa8, trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag:0x8000', 'error:0x000000a8'] };
  }
  if (activeSkillId !== 0) {
    if (activeSkillId === skillId) {
      return { outcome: 'silent-active-same-skill', trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag-clear', 'call:0x004f9110', `active:${activeSkillId}`, 'active-same-skill', 'silent-return'] };
    }
    return { outcome: 'error-active-different-skill', errorCode: 0x9c, trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag-clear', 'call:0x004f9110', `active:${activeSkillId}`, 'active-different-skill', 'error:0x0000009c'] };
  }
  if (cooldownResult === 2) {
    return { outcome: 'silent-cooldown', trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag-clear', 'active:0', 'call:0x004f90d0', 'cooldown-result:2', 'cooldown:2', 'silent-return'] };
  }
  if (targetId === 0 && (mode === 4 || mode === 5)) {
    return { outcome: 'error-targetless-mode', errorCode: 0x6b, trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag-clear', 'active:0', 'call:0x004f90d0', `cooldown-result:${cooldownResult}`, `target:0-mode:${mode}`, 'error:0x0000006b'] };
  }
  const checks = [];
  for (let index = 0; index < 4; index += 1) {
    const slot = prerequisiteSlots[index] ?? { id: 0, requiredLevel: 0 };
    if (!slot.id) {
      checks.push({ index, id: 0, requiredLevel: slot.requiredLevel ?? 0, passed: true, scanned: 0 });
      continue;
    }
    let pass = false;
    let scanned = 0;
    for (const learned of learnedSkills.slice(0, 131)) {
      scanned += 1;
      if (learned.id === slot.id) {
        const signedRequired = (Number(slot.requiredLevel) << 24) >> 24;
        const signedLevel = (Number(learned.level) << 24) >> 24;
        pass = signedLevel >= signedRequired;
        break;
      }
    }
    checks.push({ index, id: slot.id, requiredLevel: slot.requiredLevel, passed: pass, scanned });
    if (!pass) {
      return { outcome: 'error-prerequisite', errorCode: 0xaa, prerequisiteChecks: checks, trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag-clear', 'active:0', 'call:0x004f90d0', `cooldown-result:${cooldownResult}`, 'prerequisite-failed', 'error:0x000000aa'] };
    }
  }
  return {
    outcome: 'success-send-8007',
    sentBuilder: '0x00450b60',
    prerequisiteChecks: checks,
    trace: ['self-id==current-id', 'normal-range', 'call:0x004fac70', 'target-flag-clear', 'active:0', 'call:0x004f90d0', `cooldown-result:${cooldownResult}`, 'prerequisites-ok', 'call:0x00450b60'],
  };
}

export function encodeClientControlPacket({
  opcode,
  selfId = 0x0201,
  argument = 0x004e,
  state = 0,
  timecode = 0x1234,
  transportPresent = true,
} = {}) {
  requireCondition([0x8002, 0x8007].includes(opcode), 'client-control-opcode-invalid', hex16(opcode));
  const sent = opcode === 0x8002 ? state > 100 : true;
  if (!sent) {
    return { sent: false, opcode: hex16(opcode), state, wireBuffer: null, wireHex: null, uninitializedRanges: [] };
  }
  const buffer = Buffer.alloc(12, 0);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(8, 2);
  buffer.writeUInt16LE(opcode, 4);
  if (transportPresent) buffer.writeUInt16LE(timecode, 6);
  buffer.writeUInt16LE(selfId, 8);
  buffer.writeUInt16LE(argument, 10);
  return {
    sent: true,
    opcode: hex16(opcode),
    state,
    guard: opcode === 0x8002 ? 'signed state > 100' : 'unconditional',
    transportPresent,
    timecode: transportPresent ? timecode : null,
    uninitializedRanges: transportPresent
      ? []
      : [{ wireOffset: 6, bytes: 2, note: 'timecode producer-unwritten for null transport' }],
    declaredLength: 8,
    wireLength: 12,
    selfId,
    argument,
    wireBuffer: buffer,
    wireHex: buffer.toString('hex'),
  };
}

const toUint32 = (value) => Number(value) >>> 0;
const toUint16 = (value) => Number(value) & 0xffff;

export function encodePacket(key, values = {}, { seed = 0xa5, timecode = 0x1234 } = {}) {
  const spec = PACKET_SPECS.find((row) => row.key === key);
  requireCondition(spec !== undefined, 'packet-key-invalid', String(key));
  const structure = STABS_STRUCT_SPECS.find((row) => row.name === spec.stabs);
  const buffer = Buffer.alloc(spec.wireBytes, seed);
  buffer.writeUInt16LE(0xb38c, 0);
  buffer.writeUInt16LE(spec.declaredLength, 2);
  buffer.writeUInt16LE(spec.opcode, 4);
  buffer.writeUInt16LE(timecode, 6);
  for (const entry of structure.fields) {
    const value = values[entry.name] ?? 0;
    if (entry.width === 2) {
      buffer.writeUInt16LE(toUint16(value), entry.offset);
    } else if (entry.signed) {
      buffer.writeInt32LE(Number(value) | 0, entry.offset);
    } else {
      buffer.writeUInt32LE(toUint32(value), entry.offset);
    }
  }
  return buffer;
}

function readField(buffer, entry) {
  if (entry.width === 2) return buffer.readUInt16LE(entry.offset);
  return entry.signed
    ? buffer.readInt32LE(entry.offset)
    : buffer.readUInt32LE(entry.offset);
}

export function decodePacket(key, buffer) {
  const spec = PACKET_SPECS.find((row) => row.key === key);
  requireCondition(spec !== undefined, 'packet-key-invalid', String(key));
  requireCondition(Buffer.isBuffer(buffer), 'packet-buffer-invalid', key);
  requireCondition(buffer.length === spec.wireBytes, 'packet-length-mismatch', `${key}:${buffer.length}`);
  requireCondition(buffer.readUInt16LE(0) === 0xb38c, 'packet-magic-mismatch', key);
  requireCondition(buffer.readUInt16LE(2) === spec.declaredLength, 'packet-declared-mismatch', key);
  requireCondition(buffer.readUInt16LE(4) === spec.opcode, 'packet-opcode-mismatch', key);
  const structure = STABS_STRUCT_SPECS.find((row) => row.name === spec.stabs);
  const fields = Object.fromEntries(
    structure.fields.map((entry) => [entry.name, readField(buffer, entry)]),
  );
  return {
    key,
    magic: hex16(buffer.readUInt16LE(0)),
    declaredLength: buffer.readUInt16LE(2),
    wireLength: buffer.length,
    opcode: hex16(buffer.readUInt16LE(4)),
    timecode: buffer.readUInt16LE(6),
    fields,
    postDeclaredHex: buffer.subarray(spec.declaredLength).toString('hex'),
  };
}

export function decodeRawClientReads(key, buffer) {
  const raw = RAW_CLIENT_READ_SPECS.find((row) => row.packet === key);
  if (!raw) return { present: false, reads: [] };
  return {
    present: true,
    scope: raw.scope,
    address: hex32(raw.address),
    reads: raw.reads.map((entry) => {
      let value;
      if (entry.width === 2) {
        value = entry.signed
          ? buffer.readInt16LE(entry.offset)
          : buffer.readUInt16LE(entry.offset);
      } else {
        value = entry.signed
          ? buffer.readInt32LE(entry.offset)
          : buffer.readUInt32LE(entry.offset);
      }
      return {
        label: entry.label,
        stabsField: entry.stabsField,
        offset: hex16(entry.offset),
        width: entry.width,
        signed: entry.signed,
        value,
        postDeclared: entry.offset >=
          PACKET_SPECS.find((row) => row.key === key).declaredLength,
      };
    }),
  };
}

const PACKET_FIXTURE_VALUES = Object.freeze({
  startCast: { SpawnId: 0x0102, SpellId: 78, TargetId: 0x0203, TimeId: 0x0304, CastTime: 12 },
  castHit: { SpawnId: 0x0102, TargetId: 0x0203, TimeId: 0x0304, SpellId: 78, FullResist: 1 },
  casterHit: { SpawnId: 0x0102, TargetId: 0x0203, SpellId: 78, TimeId: 0x0304, TimeLeft: 0x11223344, FullResist: 0x55667788 },
  badCast: { SpawnId: 0x0102, SpellId: 78, TimeId: 0x0304, Cause: 4, TargetId: 0x0203 },
  castEnd: { SpawnId: 0x0102, TargetId: 0x0203, SpellId: 78, TimeId: 0x0304, RecastTime: 0x11223344, DownTime: 0x55667788 },
  deactivateCast: { ArtId: 101, TimeLeft: 0x1234 },
  activateCast: { ArtId: 101 },
  playerRecast: { SpellSkillId: 78, TimeLeft: 0x11223344 },
  notifySkillExp: { FinalSkillExp: 0x11223344, CurSkillPoint: 0x1201, CurSkillExp: 0x55667788, MaxSkillExp: 0x12345678, TotalSkillPoint: 0x3445 },
  notifyLevelSkillWarExp: { FinalExp: 0x11223344, KillExp: 0x22334455, CampExp: 0x33445566, ZoneExp: 0x44556677, CurExp: 0x55667788, MaxExp: 0x66778899, FinalSkillExp: 0x778899aa, CurSkillPoint: 0x1201, CurSkillExp: 0x8899aabb, MaxSkillExp: 0x99aabbcc, TotalSkillPoint: 0x3445, FinalWarExp: 0xaabbccdd, CurWarPoint: 0x5601, CurWarExp: 0xbbccddee, MaxWarExp: 0xccddeeff, TotalWarPoint: 0x7801 },
  updateSkillPointExp: { SpawnId: 0x0102, SkillPoint: 0x1201, SkillExp: 0x11223344, SkillExp100: 0x55667788, UpSkillPoint: 0x0034, SkillExpDelta: -123456789 },
});

export function parseStabsStructures(buffer) {
  const headerFieldNames = new Set([
    'magic_number',
    'PktLen',
    'opcode',
    'timecode',
  ]);
  return STABS_STRUCT_SPECS.map((spec) => {
    const marker = Buffer.from(`t_${spec.name}:`, 'latin1');
    const occurrences = [];
    let cursor = 0;
    while (cursor < buffer.length) {
      const found = buffer.indexOf(marker, cursor);
      if (found < 0) break;
      occurrences.push(found);
      cursor = found + marker.length;
    }
    requireCondition(
      occurrences.length === 3,
      'stabs-structure-occurrence-mismatch',
      `${spec.name}: ${occurrences.join(',')}`,
    );
    const start = occurrences[0];
    const end = buffer.indexOf(Buffer.from(';;', 'latin1'), start);
    requireCondition(end >= 0, 'stabs-structure-terminator-missing', spec.name);
    const descriptor = buffer
      .subarray(start, end + 2)
      .toString('latin1');
    const sizeMatch = /=s(\d+)/u.exec(descriptor);
    requireCondition(sizeMatch !== null, 'stabs-size-missing', spec.name);
    const actualSize = Number(sizeMatch[1]);
    const actualFields = [];
    const fieldPattern = /(?:s\d+)?([A-Za-z][A-Za-z0-9_]*):\((\d+),(\d+)\),(\d+),(\d+);/gu;
    for (const match of descriptor.matchAll(fieldPattern)) {
      if (headerFieldNames.has(match[1])) continue;
      actualFields.push({
        name: match[1],
        offsetBits: Number(match[4]),
        bits: Number(match[5]),
        offset: Number(match[4]) / 8,
        width: Number(match[5]) / 8,
      });
    }
    requireCondition(actualSize === spec.size, 'stabs-size-mismatch', `${spec.name}:${actualSize}`);
    requireCondition(actualFields.length === spec.fields.length, 'stabs-field-count-mismatch', `${spec.name}:${actualFields.length}`);
    for (let index = 0; index < spec.fields.length; index += 1) {
      const expected = spec.fields[index];
      const actual = actualFields[index];
      requireCondition(
        actual.name === expected.name
          && actual.offset === expected.offset
          && actual.width === expected.width,
        'stabs-field-mismatch',
        `${spec.name}.${expected.name}`,
      );
    }
    const occupied = new Set();
    for (const entry of spec.fields) {
      for (let byte = entry.offset; byte < entry.offset + entry.width; byte += 1) {
        occupied.add(byte);
      }
    }
    const paddingRanges = [];
    let rangeStart = null;
    for (let byte = 8; byte <= spec.size; byte += 1) {
      const isPadding = byte < spec.size && !occupied.has(byte);
      if (isPadding && rangeStart === null) rangeStart = byte;
      if (!isPadding && rangeStart !== null) {
        paddingRanges.push({ offset: rangeStart, bytes: byte - rangeStart });
        rangeStart = null;
      }
    }
    return {
      name: spec.name,
      bytes: actualSize,
      occurrences: occurrences.length,
      occurrenceOffsets: occurrences.map(hex32),
      fields: spec.fields,
      paddingRanges,
    };
  });
}

function verifyDispatchResolution(pe) {
  const tableBuffers = Object.fromEntries(
    CLIENT_DISPATCH_TABLE_SPECS.map((spec) => [
      spec.id,
      pe.readVirtual(spec.address, spec.bytes),
    ]),
  );
  const resolve = (opcode) => {
    let base;
    let tagId;
    let targetId;
    if (opcode >= 0x04 && opcode <= 0x1e) {
      base = 0x04;
      tagId = 'early_tags';
      targetId = 'early_targets';
    } else if (opcode >= 0x2c && opcode <= 0xf0) {
      base = 0x2c;
      tagId = 'low_tags';
      targetId = 'low_targets';
    } else if (opcode >= 0xf2 && opcode <= 0x1c3) {
      base = 0xf2;
      tagId = 'high_tags';
      targetId = 'high_targets';
    } else {
      return { base: null, index: null, tag: null, target: DEFAULT_CLIENT_DISPATCH_TARGET };
    }
    const index = opcode - base;
    const tags = tableBuffers[tagId];
    const targets = tableBuffers[targetId];
    if (index < 0 || index >= tags.length) {
      return { base: hex16(base), index, tag: null, target: DEFAULT_CLIENT_DISPATCH_TARGET };
    }
    const tag = tags[index];
    const target = tag * 4 + 4 <= targets.length
      ? targets.readUInt32LE(tag * 4)
      : DEFAULT_CLIENT_DISPATCH_TARGET;
    return { base: hex16(base), index, tag, target };
  };
  return { tableBuffers, resolve };
}

export function analyzeBinaries({ pinned }) {
  const pe = parsePe32Image(pinned.byId['client-binary'].buffer);
  const elf = parseElf32Image(pinned.byId['zoned-binary'].buffer);
  requireCondition(
    pe.machine === 0x014c && pe.optionalMagic === 0x010b,
    'pe-format-mismatch',
    `${pe.machine}/${pe.optionalMagic}`,
  );
  requireCondition(elf.machine === 3, 'elf-format-mismatch', String(elf.machine));

  const clientSpans = CLIENT_SPAN_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.bytes);
    const actualSha256 = sha256(bytes);
    return {
      id: spec.id,
      name: spec.name,
      address: hex32(spec.address),
      bytes: spec.bytes,
      sha256: spec.sha256,
      actualSha256,
      role: spec.role,
      matched: actualSha256 === spec.sha256,
    };
  });
  const elfSpans = ELF_SPAN_SPECS.map((spec) => {
    const bytes = elf.readVirtual(spec.address, spec.bytes);
    const actualSha256 = sha256(bytes);
    return {
      id: spec.id,
      name: spec.name,
      address: hex32(spec.address),
      bytes: spec.bytes,
      sha256: spec.sha256,
      actualSha256,
      role: spec.role,
      matched: actualSha256 === spec.sha256,
    };
  });
  const dispatchTables = CLIENT_DISPATCH_TABLE_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.bytes);
    const actualSha256 = sha256(bytes);
    return {
      id: spec.id,
      address: hex32(spec.address),
      bytes: spec.bytes,
      sha256: spec.sha256,
      actualSha256,
      matched: actualSha256 === spec.sha256,
    };
  });
  const dispatch = verifyDispatchResolution(pe);
  const directDispatch = PACKET_SPECS.map((spec) => {
    const resolution = dispatch.resolve(spec.opcode);
    const expectedWrapper = spec.wrapper ?? DEFAULT_CLIENT_DISPATCH_TARGET;
    const wrapperMatched = resolution.target === expectedWrapper;
    let wrapperCall = null;
    if (spec.wrapperCallSite !== null) {
      const callBytes = pe.readVirtual(spec.wrapperCallSite, 5);
      const actualHex = callBytes.toString('hex');
      const actualTarget = resolveCallTarget(callBytes, spec.wrapperCallSite);
      wrapperCall = {
        site: hex32(spec.wrapperCallSite),
        expectedTarget: hex32(spec.clientHandler),
        actualTarget: actualTarget === null ? null : hex32(actualTarget),
        bytes: actualHex,
        matched: actualTarget === spec.clientHandler,
      };
    }
    return {
      key: spec.key,
      opcode: hex16(spec.opcode),
      range: spec.range,
      base: resolution.base,
      index: resolution.index,
      tag: resolution.tag,
      resolvedTarget: hex32(resolution.target),
      expectedTarget: hex32(expectedWrapper),
      defaultResolved: resolution.target === DEFAULT_CLIENT_DISPATCH_TARGET,
      wrapperCall,
      matched: wrapperMatched && (wrapperCall === null || wrapperCall.matched),
    };
  });
  const clientCalls = CLIENT_CALL_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.site, 5);
    const actualBytes = bytes.toString('hex');
    const actualTarget = resolveCallTarget(bytes, spec.site);
    return {
      id: spec.id,
      role: spec.role,
      site: hex32(spec.site),
      target: hex32(spec.target),
      bytes: spec.bytes,
      actualBytes,
      actualTarget: actualTarget === null ? null : hex32(actualTarget),
      matched: actualBytes === spec.bytes && actualTarget === spec.target,
    };
  });
  const elfCalls = ELF_CALL_SPECS.map((spec) => {
    const bytes = elf.readVirtual(spec.site, 5);
    const actualBytes = bytes.toString('hex');
    const actualTarget = resolveCallTarget(bytes, spec.site);
    return {
      id: spec.id,
      role: spec.role,
      site: hex32(spec.site),
      target: hex32(spec.target),
      bytes: spec.bytes,
      actualBytes,
      actualTarget: actualTarget === null ? null : hex32(actualTarget),
      matched: actualBytes === spec.bytes && actualTarget === spec.target,
    };
  });
  const stabs = parseStabsStructures(pinned.byId['zoned-binary'].buffer);

  const constructors = PACKET_SPECS.map((spec) => {
    const bytes = elf.readVirtual(spec.constructorAddress, 141);
    const text = bytes.toString('hex');
    const callTargets = [];
    for (let index = 0; index <= bytes.length - 5; index += 1) {
      if (bytes[index] !== 0xe8) continue;
      const target = resolveCallTarget(bytes.subarray(index, index + 5), spec.constructorAddress + index);
      if (target !== null) callTargets.push(hex32(target));
    }
    const anchorChecks = {
      magic: text.includes('66c740048cb3'),
      declaredLength: text.includes(`66c74006${Buffer.from([spec.declaredLength & 0xff, spec.declaredLength >> 8]).toString('hex')}`),
      opcode: text.includes(`66c74008${Buffer.from([spec.opcode & 0xff, spec.opcode >> 8]).toString('hex')}`),
      timecodeCopy: text.includes('8b55fc66a12c983e086689420a'),
      wirePush: text.includes(`83ec046a${spec.wireBytes.toString(16).padStart(2, '0')}ff750c`),
      lmemcpyCall: callTargets.includes('0x08065150'),
      commitCall: callTargets.includes('0x08067a68'),
    };
    return {
      key: spec.key,
      constructor: spec.constructor,
      address: hex32(spec.constructorAddress),
      bytes: 141,
      sha256: sha256(bytes),
      opcode: hex16(spec.opcode),
      declaredLength: spec.declaredLength,
      wireBytes: spec.wireBytes,
      stabs: spec.stabs,
      callTargets,
      anchorChecks,
      matched: Object.values(anchorChecks).every(Boolean)
        && sha256(bytes) === ELF_SPAN_SPECS.find((row) => row.id === spec.constructor).sha256,
    };
  });

  const failed = [
    ...clientSpans.filter((row) => !row.matched).map((row) => `client-span:${row.id}`),
    ...elfSpans.filter((row) => !row.matched).map((row) => `elf-span:${row.id}`),
    ...dispatchTables.filter((row) => !row.matched).map((row) => `dispatch-table:${row.id}`),
    ...directDispatch.filter((row) => !row.matched).map((row) => `dispatch:${row.key}`),
    ...clientCalls.filter((row) => !row.matched).map((row) => `client-call:${row.id}`),
    ...elfCalls.filter((row) => !row.matched).map((row) => `elf-call:${row.id}`),
    ...constructors.filter((row) => !row.matched).map((row) => `constructor:${row.key}`),
  ];
  if (failed.length > 0) {
    throw new E190Error('binary-anchor-mismatch', JSON.stringify(failed));
  }

  return {
    client: {
      format: 'PE32 little-endian i386',
      imageBase: hex32(pe.imageBase),
      peOffset: pe.peOffset,
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      sectionCount: pe.sectionCount,
      spanCount: clientSpans.length,
      spans: clientSpans,
      dispatchTables,
      defaultTarget: hex32(DEFAULT_CLIENT_DISPATCH_TARGET),
      dispatch: directDispatch,
      calls: clientCalls,
    },
    zoned: {
      format: 'ELF32 little-endian ET_EXEC EM_386',
      machine: elf.machine,
      programHeaderCount: elf.programHeaderCount,
      spanCount: elfSpans.length,
      spans: elfSpans,
      constructors,
      calls: elfCalls,
      stabs,
      stabsOccurrenceRule: 'each descriptor occurs exactly three times',
    },
    allMatched: true,
  };
}

export function computeCastCost({ base, modifier }) {
  const rawBase = Number(base);
  const rawModifier = Number(modifier);
  requireCondition(
    Number.isFinite(rawBase) && Number.isFinite(rawModifier),
    'cast-cost-input-invalid',
    `${base}/${modifier}`,
  );
  const clampedModifier = Math.max(-400, Math.min(75, Math.trunc(rawModifier)));
  const factor = Math.fround(0.01);
  const scaled = (100 - clampedModifier) * rawBase * factor;
  const cost = Math.trunc(scaled);
  return {
    base: rawBase,
    modifierRaw: rawModifier,
    modifierClamped: clampedModifier,
    factor,
    scaled,
    cost,
    rule: 'trunc((100-clamp(mod,-400,75))*base*fround(0.01))',
  };
}

function normalizeCooldownState(stateValue) {
  const count = Number.isInteger(stateValue?.count) ? stateValue.count : 0;
  const source = Array.isArray(stateValue?.slots) ? stateValue.slots : [];
  const slots = Array.from({ length: count }, (_, index) => ({
    cooldownClass: Number(source[index]?.cooldownClass) || 0,
    key: Number(source[index]?.key) || 0,
    value: toUint32(source[index]?.value ?? 0),
  }));
  return { count, slots, refreshCount: Number(stateValue?.refreshCount) || 0 };
}

export function createCooldownState() {
  return { count: 0, slots: [], refreshCount: 0 };
}

export function cooldownLookup(stateValue, key) {
  const state = normalizeCooldownState(stateValue);
  const targetKey = toUint32(key);
  for (let index = 0; index < state.slots.length; index += 1) {
    if (state.slots[index].key === targetKey) {
      return {
        found: true,
        index,
        cooldownResult: state.slots[index].cooldownClass,
        entry: { ...state.slots[index] },
      };
    }
  }
  return { found: false, index: null, cooldownResult: 0, entry: null };
}

export function cooldownRemove(stateValue, key) {
  const state = normalizeCooldownState(stateValue);
  const targetKey = toUint32(key);
  let changed = false;
  for (let index = 0; index < state.slots.length; index += 1) {
    if (state.slots[index].key !== targetKey) continue;
    state.slots[index] = { cooldownClass: 0, key: 0, value: 0 };
    changed = true;
  }
  if (changed) state.refreshCount += 1;
  return { ...state, changed, refreshed: changed };
}

export function cooldownInsert(stateValue, {
  cooldownClass,
  id,
  durationValue,
  tick = 0,
} = {}) {
  const state = normalizeCooldownState(stateValue);
  const input = toUint32(durationValue);
  let normalized = input;
  const adjustClass3 = (
    cooldownClass === 3
    && input !== 0xffffffff
    && input > 0x14
  );
  if (adjustClass3) {
    normalized = (input - 0x14) >>> 0;
  }
  const sentinel = normalized === 0xffffffff;
  const storedValue = sentinel
    ? 0xffffffff
    : toUint32(toUint32(tick) + normalized * 100);
  const entry = {
    cooldownClass: Number(cooldownClass),
    key: toUint32(id),
    value: storedValue,
  };
  let index = state.slots.findIndex((slot) => slot.key === 0);
  if (index < 0) {
    index = state.slots.length;
    state.slots.push(entry);
    state.count += 1;
  } else {
    state.slots[index] = entry;
  }
  state.refreshCount += 1;
  return {
    ...state,
    insertedIndex: index,
    normalizedDurationValue: normalized,
    sentinel,
    storedValue,
    signedStoredValue: storedValue >= 0x80000000 ? storedValue - 0x100000000 : storedValue,
    refreshed: true,
    trace: [
      `class:${entry.cooldownClass}`,
      adjustClass3
        ? `class3:-0x14:${input}->${normalized}`
        : 'class3:no-adjustment',
      sentinel ? 'sentinel:0xffffffff' : `expiry:${toUint32(tick)}+${normalized}*100=${storedValue}`,
      `insert:slot${index}`,
      'refresh',
    ],
  };
}

export function modelStartCastCooldown(stateValue, packetValues, { tick = 0 } = {}) {
  const spellId = packetValues.SpellId;
  const castTime = packetValues.CastTime;
  const lookup = cooldownLookup(stateValue, spellId);
  const removed = cooldownRemove(stateValue, spellId);
  const inserted = cooldownInsert(removed, {
    cooldownClass: 1,
    id: spellId,
    durationValue: castTime << 1,
    tick,
  });
  return {
    spellId,
    castTime,
    durationUnits: castTime << 1,
    effectiveDurationMs: (castTime << 1) * 100,
    priorLookup: { cooldownResult: lookup.cooldownResult, found: lookup.found },
    removed: removed.changed,
    inserted: {
      cooldownClass: 1,
      key: spellId,
      value: inserted.storedValue,
      sentinel: inserted.sentinel,
      insertedIndex: inserted.insertedIndex,
    },
    refreshCount: inserted.refreshCount,
    state: { count: inserted.count, slots: inserted.slots, refreshCount: inserted.refreshCount },
    trace: [
      `lookup:0x004f90d0:${lookup.cooldownResult}`,
      removed.changed ? 'remove:0x004f9040:changed' : 'remove:0x004f9040:unchanged',
      `cast-time-shift:${castTime}<<1=${castTime << 1}`,
      'insert:class1:0x004f8f90',
    ],
  };
}

export function modelCastEndCooldown(stateValue, packetValues) {
  const spellId = packetValues.SpellId;
  const lookup = cooldownLookup(stateValue, spellId);
  const removed = cooldownRemove(stateValue, spellId);
  const recastInserted = packetValues.RecastTime !== 0
    ? cooldownInsert(removed, {
      cooldownClass: 2,
      id: spellId,
      durationValue: 0xffffffff,
      tick: 0,
    })
    : removed;
  const hudBefore = 0x0000;
  const downTimeBitSet = packetValues.DownTime !== 0;
  const hudAfter = downTimeBitSet ? (hudBefore | 0x8000) : hudBefore;
  return {
    spellId,
    priorLookup: { cooldownResult: lookup.cooldownResult, found: lookup.found },
    removed: removed.changed,
    recastInserted: packetValues.RecastTime !== 0,
    cooldownResult: cooldownLookup(recastInserted, spellId).cooldownResult,
    sentinelStored: packetValues.RecastTime !== 0
      && recastInserted.slots[recastInserted.insertedIndex]?.value === 0xffffffff,
    downTimeBitSet,
    hudBefore: hex32(hudBefore),
    hudAfter: hex32(hudAfter),
    refreshCount: recastInserted.refreshCount,
    state: {
      count: recastInserted.count,
      slots: recastInserted.slots,
      refreshCount: recastInserted.refreshCount,
    },
    trace: [
      `lookup:0x4f90d0:${lookup.cooldownResult}`,
      removed.changed ? 'remove:0x4f9040:changed' : 'remove:0x4f9040:unchanged',
      packetValues.RecastTime !== 0 ? 'insert:class2:sentinel-1' : 'insert:skipped',
      packetValues.DownTime !== 0 ? 'hud-or:0x00008000' : 'hud-or:skipped',
    ],
  };
}

export function modelDeactivateCooldown(stateValue, packetValues) {
  const artId = packetValues.ArtId;
  const lookup = cooldownLookup(stateValue, artId);
  const removed = cooldownRemove(stateValue, artId);
  const inserted = packetValues.TimeLeft !== 0
    ? cooldownInsert(removed, {
      cooldownClass: 2,
      id: artId,
      durationValue: 0xffffffff,
      tick: 0,
    })
    : removed;
  return {
    artId,
    priorLookup: { cooldownResult: lookup.cooldownResult, found: lookup.found },
    removed: removed.changed,
    insertClass2: packetValues.TimeLeft !== 0,
    cooldownResult: cooldownLookup(inserted, artId).cooldownResult,
    sentinelStored: packetValues.TimeLeft !== 0
      && inserted.slots[inserted.insertedIndex]?.value === 0xffffffff,
    refreshCount: inserted.refreshCount,
    state: {
      count: inserted.count,
      slots: inserted.slots,
      refreshCount: inserted.refreshCount,
    },
  };
}

export function modelActivateCooldown(stateValue, packetValues) {
  const artId = packetValues.ArtId;
  const lookup = cooldownLookup(stateValue, artId);
  const removed = cooldownRemove(stateValue, artId);
  return {
    artId,
    priorLookup: { cooldownResult: lookup.cooldownResult, found: lookup.found },
    removed: removed.changed,
    inserted: false,
    cooldownResult: 0,
    refreshCount: removed.refreshCount,
    state: {
      count: removed.count,
      slots: removed.slots,
      refreshCount: removed.refreshCount,
    },
  };
}

export function modelCastLifecycle(input = {}) {
  const {
    path: castPath = 'skill',
    component = false,
    componentHelperResult = 1,
    elapsedMs = 0,
    totalMs = 1000,
    mp = 100,
    maxMp = 100,
    sp = 100,
    maxSp = 100,
    mpCost = 25,
    spCost = 10,
    useMp = true,
    useSp = true,
    itemCount = 1,
    consumesItem = castPath === 'item',
    casterTypeMasked2 = true,
    failureStage = 'none',
    targetResolved = true,
  } = input;
  const mpAfterSubmission = mp;
  const spAfterSubmission = sp;
  const itemAfterSubmission = itemCount;
  const pending = {
    kind: castPath === 'item' ? 'item-cast' : 'skill-cast',
    storedCost: { mp: useMp ? mpCost : 0, sp: useSp ? spCost : 0 },
    dueAt: totalMs,
    status: 1,
    componentPath: component,
  };
  if (mp < pending.storedCost.mp || sp < pending.storedCost.sp) {
    return {
      outcome: 'rejected-before-commit',
      reason: mp < pending.storedCost.mp ? 'INSUFFICIENT_MP' : 'INSUFFICIENT_SP',
      mpBefore: mp, spBefore: sp, itemBefore: itemCount,
      mpAfter: mp, spAfter: sp, itemAfter: itemCount,
      resourcesDeducted: false, itemConsumed: false, refunded: false,
      pending: null, badArt: null, casterCleared: false,
      effects: ['reject:insufficient-resource'],
    };
  }
  const effects = [];
  if (component) {
    effects.push('call:spawn_cast_instance_art_0x080a0e10');
    if (componentHelperResult === 0) {
      return {
        outcome: 'component-helper-zero-silent-return',
        reason: 'spawn-cast-instance-art-returned-zero',
        mpBefore: mp, spBefore: sp, itemBefore: itemCount,
        mpAfter: mp, spAfter: sp, itemAfter: itemCount,
        resourcesDeducted: false, itemConsumed: false, refunded: false,
        pending: null, badArt: null, casterCleared: false,
        effects,
      };
    }
  }
  if (!component) {
    if (failureStage === 'make-cast' || failureStage === 'add-cast') {
      return {
        outcome: 'bad-art-before-resource-commit',
        reason: failureStage,
        mpBefore: mp, spBefore: sp, itemBefore: itemCount,
        mpAfter: mp, spAfter: sp, itemAfter: itemCount,
        resourcesDeducted: false, itemConsumed: false, refunded: false,
        pending: null, badArt: 13, casterCleared: true,
        effects: [
          failureStage === 'make-cast' ? 'call:make_cast_0x080a16c8:fail' : 'call:add_cast_0x080a1858:fail',
          'cleanup:free-cast-and-clear-caster-e60',
          'call:spawn_badart_hit_0x080a5628:13',
        ],
      };
    }
    effects.push('call:make_cast_0x080a16c8:ok', 'call:add_cast_0x080a1858:ok');
    effects.push('clear:cast+0x18/cast+0x1a', 'call:spawn_cast_msg_0x080a5308');
    if (elapsedMs < totalMs) {
      return {
        outcome: 'pending-before-completion',
        reason: 'elapsed-lt-total-time',
        mpBefore: mpAfterSubmission, spBefore: spAfterSubmission, itemBefore: itemAfterSubmission,
        mpAfter: mp, spAfter: sp, itemAfter: itemCount,
        resourcesDeducted: false, itemConsumed: false, refunded: false,
        pending, badArt: null, casterCleared: false,
        effects,
      };
    }
  } else {
    effects.push(
      'component:nonzero',
      'commit:costs-and-item-before-make-add-message',
    );
  }

  let mpAfter = mp;
  let spAfter = sp;
  if (useMp) {
    mpAfter = mp - mpCost;
    effects.push('deduct:mp', 'call:spawn_mana_update_0x080a5a04:u16');
  }
  if (useSp) {
    spAfter = sp - spCost;
    effects.push('deduct:sp', 'call:spawn_stamina_update_0x080a5934:u16');
  }
  let itemAfter = itemCount;
  const willConsume = consumesItem && casterTypeMasked2 && itemCount > 0;
  if (willConsume) {
    itemAfter -= 1;
    effects.push('consume:item', 'call:player_item_cast_success_ended_0x080a27ec');
  }
  if (component && (failureStage === 'make-cast' || failureStage === 'add-cast')) {
    return {
      outcome: 'post-commit-failure-no-refund',
      reason: failureStage,
      mpBefore: mp, spBefore: sp, itemBefore: itemCount,
      mpAfter, spAfter, itemAfter,
      resourcesDeducted: useMp || useSp,
      itemConsumed: willConsume,
      refunded: false,
      pending: null, badArt: 13, casterCleared: true,
      effects: [...effects, 'call:spawn_badart_hit_0x080a5628:13', 'no-refund'],
    };
  }
  if (component) {
    effects.push(
      'call:make_cast_0x080a16c8:ok',
      'call:add_cast_0x080a1858:ok',
      'call:spawn_cast_msg_0x080a5308',
    );
  }

  const postCommitFailure = ['make-bullet', 'add-bullet', 'event-message', 'target-dispatch'].includes(failureStage);
  if (postCommitFailure) {
    const badArt = failureStage === 'make-bullet' || failureStage === 'add-bullet' ? 13 : 0;
    effects.push(
      `failure:${failureStage}`,
      badArt === 13 ? 'call:spawn_badart_hit_0x080a5628:13' : 'dispatch-failed',
      'no-refund',
    );
    return {
      outcome: 'post-commit-dispatch-failure-no-refund',
      reason: failureStage,
      mpBefore: mp, spBefore: sp, itemBefore: itemCount,
      mpAfter, spAfter, itemAfter,
      resourcesDeducted: useMp || useSp,
      itemConsumed: willConsume,
      refunded: false,
      pending: { ...pending, status: 0 },
      badArt: badArt || null,
      casterCleared: true,
      effects,
    };
  }

  effects.push(
    'dispatch:target',
    targetResolved ? 'target:resolved' : 'target:unresolved-no-refund',
  );
  return {
    outcome: targetResolved ? 'completed' : 'completed-target-unresolved-no-refund',
    reason: targetResolved ? null : 'target-unresolved',
    mpBefore: mp, spBefore: sp, itemBefore: itemCount,
    mpAfter, spAfter, itemAfter,
    resourcesDeducted: useMp || useSp,
    itemConsumed: willConsume,
    refunded: false,
    pending: { ...pending, status: 0 },
    badArt: null,
    casterCleared: true,
    effects,
  };
}

export function modelResourceNotification({
  resource,
  selfId = 1,
  attackerId = 1,
  targetId = 1,
  current = 100,
  maximum = 100,
} = {}) {
  requireCondition(['hp', 'mp', 'sp'].includes(resource), 'resource-invalid', String(resource));
  const isSelf = attackerId === selfId;
  const targetIsSelf = targetId === selfId;
  const width = resource === 'hp' ? 32 : 16;
  const normalized = width === 32 ? toUint32(current) : toUint16(current);
  const maxNormalized = width === 32 ? toUint32(maximum) : toUint16(maximum);
  const hpAllowed = resource === 'hp' && (isSelf || targetIsSelf);
  const mpSpAllowed = resource !== 'hp' && isSelf && targetIsSelf;
  const applied = hpAllowed || mpSpAllowed;
  const reason = applied
    ? null
    : resource === 'hp'
      ? 'hp-self-or-peer-required'
      : 'mp-sp-self-only';
  return {
    resource,
    notificationWidthBits: width,
    notificationWidthBytes: width / 8,
    attackerIsSelf: isSelf,
    targetIsSelf,
    current: normalized,
    maximum: maxNormalized,
    applied,
    selfFieldsUpdated: applied && isSelf && targetIsSelf,
    peerSpawnFieldsUpdated: resource === 'hp' && applied && !targetIsSelf,
    peerMpSpIgnored: resource !== 'hp' && !isSelf,
    reason,
  };
}

export function modelHotbarFixtures() {
  return {
    layout: {
      ...HOTBAR_LAYOUT,
      digitMatrix: {
        shiftPage5: modelHotbarDigit({ digit: 5, modifier: 'shift', currentPage: 2 }),
        shiftSamePage: modelHotbarDigit({ digit: 5, modifier: 'shift', currentPage: 5 }),
        shiftMissingUi: modelHotbarDigit({ digit: 5, modifier: 'shift', currentPage: 2, uiPresent: false }),
        ctrlWrap3: modelHotbarDigit({ digit: 7, modifier: 'ctrl', currentPage: 3, wrapEnabled: true }),
        ctrlNoWrap9: modelHotbarDigit({ digit: 1, modifier: 'ctrl', currentPage: 9, wrapEnabled: false }),
        ctrlWrap9: modelHotbarDigit({ digit: 1, modifier: 'ctrl', currentPage: 9, wrapEnabled: true }),
        ctrlMissingUi: modelHotbarDigit({ digit: 4, modifier: 'ctrl', uiPresent: false }),
        plainCurrent6: modelHotbarDigit({ digit: 4, modifier: 'none', currentPage: 6 }),
        plainMissingUi: modelHotbarDigit({ digit: 8, modifier: 'none', uiPresent: false }),
      },
    },
    pageWrappers: {
      up0: modelPageWrapper({ direction: 'up', page: 0, flipFlag: 0 }),
      up9: modelPageWrapper({ direction: 'up', page: 9, flipFlag: 0 }),
      upBlockedWrap: modelPageWrapper({ direction: 'up', page: 2, flipFlag: 0, wrapGuardEnabled: true }),
      upBlockedFlip: modelPageWrapper({ direction: 'up', page: 2, flipFlag: 1 }),
      down0: modelPageWrapper({ direction: 'down', page: 0, flipFlag: 1 }),
      downBlockedWrap: modelPageWrapper({ direction: 'down', page: 2, flipFlag: 1, wrapGuardEnabled: true }),
      downBlockedFlip: modelPageWrapper({ direction: 'down', page: 2, flipFlag: 0 }),
    },
    refresh: {
      page3NoWrap: modelPageRefresh({ page: 3, includeNextPage: false }),
      page3Wrap: modelPageRefresh({ page: 3, includeNextPage: true }),
      page9Wrap: modelPageRefresh({ page: 9, includeNextPage: true }),
    },
    incomingBoundary: {
      activeSlot100: modelHotbarIncomingSlot({ opcode: 0x004e, slotIndex: 100 }),
      outOfBoundsSlot101: modelHotbarIncomingSlot({ opcode: 0x004e, slotIndex: 101 }),
      provisionedSlots: 101,
      activeSlots: 100,
    },
  };
}

export function modelSkillGateFixtures() {
  const base = { selfId: 1, currentId: 1, skillId: 78, targetId: 2 };
  return {
    selfMismatch: modelSkillGate({ ...base, currentId: 2 }),
    blockedMask: modelSkillGate({ ...base, blockedMaskWord: 0x00000001 }),
    blockedMaskUnrelatedBit: modelSkillGate({ ...base, blockedMaskWord: 0x00080000 }),
    specialFirst: modelSkillGate({ ...base, skillId: 0xfde9 }),
    specialLast: modelSkillGate({ ...base, skillId: 0xfffe }),
    beforeSpecialNormal: modelSkillGate({ ...base, skillId: 0xfde8 }),
    notFound: modelSkillGate({ ...base, foundSkill: false }),
    targetBlocked: modelSkillGate({ ...base, targetFlagWord: 0x8000 }),
    activeSame: modelSkillGate({ ...base, activeSkillId: 78 }),
    activeDifferent: modelSkillGate({ ...base, activeSkillId: 153 }),
    cooldownSilent: modelSkillGate({ ...base, cooldownResult: 2 }),
    targetlessMode4: modelSkillGate({ ...base, targetId: 0, mode: 4 }),
    targetlessMode5: modelSkillGate({ ...base, targetId: 0, mode: 5 }),
    targetlessMode3: modelSkillGate({ ...base, targetId: 0, mode: 3 }),
    prereqLow: modelSkillGate({
      ...base,
      prerequisiteSlots: [{ id: 119, requiredLevel: 5 }],
      learnedSkills: [{ id: 119, level: 4 }],
    }),
    prereqBoundaryEqual: modelSkillGate({
      ...base,
      prerequisiteSlots: [{ id: 119, requiredLevel: 5 }],
      learnedSkills: [{ id: 119, level: 5 }],
    }),
    prereqScan130: modelSkillGate({
      ...base,
      prerequisiteSlots: [{ id: 500, requiredLevel: 1 }],
      learnedSkills: Array.from({ length: 131 }, (_, index) => ({ id: index === 130 ? 500 : index + 1, level: 1 })),
    }),
    prereqScanBeyond131: modelSkillGate({
      ...base,
      prerequisiteSlots: [{ id: 500, requiredLevel: 1 }],
      learnedSkills: Array.from({ length: 132 }, (_, index) => ({ id: index === 131 ? 500 : index + 1, level: 1 })),
    }),
    prereqSignedNegative: modelSkillGate({
      ...base,
      prerequisiteSlots: [{ id: 119, requiredLevel: 0xfe }],
      learnedSkills: [{ id: 119, level: 0 }],
    }),
  };
}

export function buildPacketFixtures(binary) {
  const packets = PACKET_SPECS.map((spec) => {
    const values = PACKET_FIXTURE_VALUES[spec.key];
    const buffer = encodePacket(spec.key, values);
    const decoded = decodePacket(spec.key, buffer);
    const structure = STABS_STRUCT_SPECS.find((row) => row.name === spec.stabs);
    const fieldDeclaredOverlap = structure.fields.map((entry) => ({
      name: entry.name,
      offset: entry.offset,
      width: entry.width,
      insideDeclared: entry.offset + entry.width <= spec.declaredLength,
      overlapsPostDeclared: entry.offset + entry.width > spec.declaredLength,
    }));
    const dispatch = binary.client.dispatch.find((row) => row.key === spec.key);
    return {
      key: spec.key,
      constructor: spec.constructor,
      constructorAddress: hex32(spec.constructorAddress),
      opcode: hex16(spec.opcode),
      declaredLength: spec.declaredLength,
      wireBytes: spec.wireBytes,
      postDeclaredBytes: spec.wireBytes - spec.declaredLength,
      postDeclaredRange: `0x${hex(spec.declaredLength, 4)}..0x${hex(spec.wireBytes - 1, 4)}`,
      postDeclaredHex: buffer.subarray(spec.declaredLength).toString('hex'),
      fixtureHex: buffer.toString('hex'),
      decoded,
      rawReads: decodeRawClientReads(spec.key, buffer),
      fieldDeclaredOverlap,
      clientDispatch: dispatch,
      hasDedicatedClientHandler: spec.clientHandler !== null,
    };
  });
  return {
    packets,
    builderFixtures: {
      selectTarget: encodeClientControlPacket({ opcode: 0x8002, state: 101 }),
      castRequest: encodeClientControlPacket({ opcode: 0x8007, state: 0 }),
      castRequestNullTransport: encodeClientControlPacket({
        opcode: 0x8007,
        state: 0,
        transportPresent: false,
      }),
      selectTargetGuardFail: encodeClientControlPacket({ opcode: 0x8002, state: 100 }),
    },
    framingSummary: {
      packetCount: packets.length,
      allDeclaredPlusFour: packets.every((row) => row.postDeclaredBytes === 4),
      fourByteTailCount: packets.filter((row) => row.postDeclaredBytes === 4).length,
      declaredShorterThanHeader: packets
        .filter((row) => row.declaredLength < 8)
        .map((row) => row.key),
      playerRecastHasNoDedicatedHandler: packets
        .find((row) => row.key === 'playerRecast')
        .clientDispatch.defaultResolved,
      sharedHitHandlers: ['castHit', 'casterHit'].every(
        (key) => packets.find((row) => row.key === key)
          .clientDispatch.wrapperCall.expectedTarget === '0x0046c4a0',
      ),
      expReadersMissingSpawnId: packets
        .find((row) => row.key === 'updateSkillPointExp')
        .rawReads.reads.some((row) => row.stabsField === 'SpawnId') === false,
    },
  };
}

export function buildCooldownFixtures(packetFixtures) {
  const initial = createCooldownState();
  const class1 = cooldownInsert(initial, {
    cooldownClass: 1,
    id: 78,
    durationValue: 12,
    tick: 1000,
  });
  const lookupClass1 = cooldownLookup(class1, 78);
  const removed = cooldownRemove(class1, 78);
  const refill = cooldownInsert(removed, {
    cooldownClass: 2,
    id: 91,
    durationValue: 0xffffffff,
    tick: 1000,
  });
  const class3Base = createCooldownState();
  const startFixture = packetFixtures.packets.find((row) => row.key === 'startCast');
  const castEndFixture = packetFixtures.packets.find((row) => row.key === 'castEnd');
  const deactivateFixture = packetFixtures.packets.find((row) => row.key === 'deactivateCast');
  const activateFixture = packetFixtures.packets.find((row) => row.key === 'activateCast');
  const startSequence = modelStartCastCooldown(initial, PACKET_FIXTURE_VALUES.startCast, { tick: 1000 });
  const castEndRecastDown = modelCastEndCooldown(startSequence.state, PACKET_FIXTURE_VALUES.castEnd);
  const castEndNoRecastNoDown = modelCastEndCooldown(startSequence.state, { ...PACKET_FIXTURE_VALUES.castEnd, RecastTime: 0, DownTime: 0 });
  const deactivateRecast = modelDeactivateCooldown(startSequence.state, PACKET_FIXTURE_VALUES.deactivateCast);
  const deactivateNoTime = modelDeactivateCooldown(startSequence.state, { ...PACKET_FIXTURE_VALUES.deactivateCast, TimeLeft: 0 });
  const activate = modelActivateCooldown(
    deactivateRecast.state,
    PACKET_FIXTURE_VALUES.activateCast,
  );
  return {
    entryLayout: { bytes: 12, fields: [{ name: 'class', offset: 0, width: 4 }, { name: 'id', offset: 4, width: 4 }, { name: 'expiryOrValue', offset: 8, width: 4 }] },
    helpers: {
      class1: {
        tick: 1000,
        inserted: class1,
        lookup: lookupClass1,
        removed,
        refill,
      },
      class3Transform: {
        value20: cooldownInsert(class3Base, { cooldownClass: 3, id: 1, durationValue: 20, tick: 1000 }),
        value21: cooldownInsert(class3Base, { cooldownClass: 3, id: 2, durationValue: 21, tick: 1000 }),
        value25: cooldownInsert(class3Base, { cooldownClass: 3, id: 3, durationValue: 25, tick: 1000 }),
        value33: cooldownInsert(class3Base, { cooldownClass: 3, id: 4, durationValue: 33, tick: 1000 }),
        sentinel: cooldownInsert(class3Base, { cooldownClass: 3, id: 5, durationValue: 0xffffffff, tick: 1000 }),
      },
    },
    lifecycle: {
      startCast: {
        packet: startFixture.fixtureHex,
        model: startSequence,
      },
      castEndRecastDown: {
        packet: castEndFixture.fixtureHex,
        model: castEndRecastDown,
      },
      castEndNoRecastNoDown: {
        packet: encodePacket('castEnd', { ...PACKET_FIXTURE_VALUES.castEnd, RecastTime: 0, DownTime: 0 }).toString('hex'),
        model: castEndNoRecastNoDown,
      },
      deactivateRecast: {
        packet: deactivateFixture.fixtureHex,
        model: deactivateRecast,
      },
      deactivateNoTime: {
        packet: encodePacket('deactivateCast', { ...PACKET_FIXTURE_VALUES.deactivateCast, TimeLeft: 0 }).toString('hex'),
        model: deactivateNoTime,
      },
      activateRemovalOnly: {
        packet: activateFixture.fixtureHex,
        model: activate,
      },
    },
  };
}

export function buildCastResourceFixtures() {
  const baseInput = {
    path: 'skill',
    component: false,
    elapsedMs: 1000,
    totalMs: 1000,
    mp: 100,
    sp: 100,
    mpCost: 25,
    spCost: 10,
    itemCount: 0,
  };
  return {
    costFormula: {
      neutralBase100: computeCastCost({ base: 100, modifier: 0 }),
      maxModifierBase100: computeCastCost({ base: 100, modifier: 75 }),
      clampedHighBase100: computeCastCost({ base: 100, modifier: 76 }),
      minModifierBase100: computeCastCost({ base: 100, modifier: -400 }),
      clampedLowBase100: computeCastCost({ base: 100, modifier: -401 }),
      base1Modifier0: computeCastCost({ base: 1, modifier: 0 }),
    },
    lifecycle: {
      normalPendingBeforeDue: modelCastLifecycle({ ...baseInput, elapsedMs: 999 }),
      normalCompletedMpAndSp: modelCastLifecycle({ ...baseInput }),
      normalCompletedMpOnly: modelCastLifecycle({ ...baseInput, useSp: false }),
      insufficientMp: modelCastLifecycle({ ...baseInput, mp: 24, mpCost: 25 }),
      insufficientSp: modelCastLifecycle({ ...baseInput, sp: 9, spCost: 10 }),
      componentHelperZero: modelCastLifecycle({ ...baseInput, component: true, componentHelperResult: 0 }),
      componentCompleted: modelCastLifecycle({ ...baseInput, component: true }),
      componentEventFailureNoRefund: modelCastLifecycle({ ...baseInput, component: true, failureStage: 'event-message' }),
      itemMakeCastFailureNoSideEffects: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1, failureStage: 'make-cast' }),
      itemAddCastFailureNoSideEffects: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1, failureStage: 'add-cast' }),
      itemCompletedConsumesAfterResources: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1 }),
      bulletMakeFailureNoRefund: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1, failureStage: 'make-bullet' }),
      bulletAddFailureNoRefund: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1, failureStage: 'add-bullet' }),
      eventFailureNoRefund: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1, failureStage: 'event-message' }),
      targetUnresolvedNoRefund: modelCastLifecycle({ ...baseInput, path: 'item', itemCount: 1, targetResolved: false }),
    },
    resourceNotify: {
      hpSelf: modelResourceNotification({ resource: 'hp', attackerId: 1, targetId: 1, current: 90, maximum: 100 }),
      hpPeer: modelResourceNotification({ resource: 'hp', attackerId: 1, targetId: 2, current: 90, maximum: 100 }),
      mpSelf: modelResourceNotification({ resource: 'mp', attackerId: 1, targetId: 1, current: 75, maximum: 100 }),
      mpPeer: modelResourceNotification({ resource: 'mp', attackerId: 2, targetId: 1, current: 75, maximum: 100 }),
      spSelf: modelResourceNotification({ resource: 'sp', attackerId: 1, targetId: 1, current: 90, maximum: 100 }),
      spPeer: modelResourceNotification({ resource: 'sp', attackerId: 2, targetId: 1, current: 90, maximum: 100 }),
    },
  };
}

function parsePinnedJson(pinned, id) {
  const entry = pinned.byId[id];
  requireCondition(entry !== undefined, 'missing-pinned-json', id);
  try {
    return JSON.parse(entry.buffer.toString('utf8'));
  } catch (error) {
    throw new E190Error(
      'pinned-json-invalid',
      `${id}: ${error?.message ?? String(error)}`,
    );
  }
}

function verifyFrozenManifest({
  id,
  manifest,
  manifestPinId,
  pinned,
  fileToPinId,
  mapLocation,
}) {
  const fileEntries = [];
  for (const [fileName, pinId] of Object.entries(fileToPinId)) {
    const entry = pinned.byId[pinId];
    let expected;
    if (mapLocation === 'fields') {
      expected = manifest[fileName.replace(/\.json$/u, '')];
    } else {
      expected = manifest?.outputs?.[fileName];
    }
    const actual = {
      bytes: entry.buffer.length,
      lines: countLines(entry.buffer),
      sha256: sha256(entry.buffer),
    };
    fileEntries.push({
      fileName,
      pinId,
      expected: expected ?? null,
      actual,
      matched: Boolean(
        expected
        && expected.bytes === actual.bytes
        && expected.lines === actual.lines
        && expected.sha256 === actual.sha256
      ),
    });
  }
  const manifestEntry = pinned.byId[manifestPinId];
  const manifestMatched = manifestEntry.identity.matched === true;
  const selfExcluded = manifest?.selfExcluded === 'manifest.json';
  const expectedFiles = Array.isArray(manifest?.expectedFiles)
    ? manifest.expectedFiles
    : [];
  const expectedSetMatched = [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
    'manifest.json',
  ].every((name) => expectedFiles.includes(name))
    && expectedFiles.length === 5;
  const allMatched = manifestMatched
    && selfExcluded
    && expectedSetMatched
    && fileEntries.every((row) => row.matched);
  if (!allMatched) {
    throw new E190Error(
      'frozen-upstream-manifest-mismatch',
      `${id}: ${JSON.stringify({
        manifestMatched,
        selfExcluded,
        expectedSetMatched,
        fileEntries,
      })}`,
    );
  }
  return {
    id,
    manifestPinId,
    mapLocation,
    manifestMatched,
    selfExcluded,
    expectedSetMatched,
    checkedContentFiles: fileEntries.length,
    matchedContentFiles: fileEntries.filter((row) => row.matched).length,
    files: fileEntries.map(({ fileName, pinId, matched, actual }) => ({
      fileName,
      pinId,
      matched,
      ...actual,
    })),
  };
}

export function collectFrozenUpstream({ pinned }) {
  const e130Contract = parsePinnedJson(pinned, 'e130-contract');
  const e130Evidence = parsePinnedJson(pinned, 'e130-evidence');
  const e130Residuals = parsePinnedJson(pinned, 'e130-residuals');
  const e130Manifest = parsePinnedJson(pinned, 'e130-manifest');
  const e151Contract = parsePinnedJson(pinned, 'e151-contract');
  const e151Evidence = parsePinnedJson(pinned, 'e151-evidence');
  const e151Residuals = parsePinnedJson(pinned, 'e151-residuals');
  const e151Manifest = parsePinnedJson(pinned, 'e151-manifest');
  const e164Contract = parsePinnedJson(pinned, 'e164-contract');
  const e164Evidence = parsePinnedJson(pinned, 'e164-evidence');
  const e164Residuals = parsePinnedJson(pinned, 'e164-residuals');
  const e164Manifest = parsePinnedJson(pinned, 'e164-manifest');
  const e83Evidence = parsePinnedJson(pinned, 'e83-evidence');

  const e130ManifestCheck = verifyFrozenManifest({
    id: 'E130',
    manifest: e130Manifest,
    manifestPinId: 'e130-manifest',
    pinned,
    mapLocation: 'fields',
    fileToPinId: {
      'contract.json': 'e130-contract',
      'evidence.json': 'e130-evidence',
      'residuals.json': 'e130-residuals',
    },
  });
  const e151ManifestCheck = verifyFrozenManifest({
    id: 'E151',
    manifest: e151Manifest,
    manifestPinId: 'e151-manifest',
    pinned,
    mapLocation: 'outputs',
    fileToPinId: {
      'contract.json': 'e151-contract',
      'evidence.json': 'e151-evidence',
      'residuals.json': 'e151-residuals',
    },
  });
  const e164ManifestCheck = verifyFrozenManifest({
    id: 'E164',
    manifest: e164Manifest,
    manifestPinId: 'e164-manifest',
    pinned,
    mapLocation: 'outputs',
    fileToPinId: {
      'contract.json': 'e164-contract',
      'evidence.json': 'e164-evidence',
      'residuals.json': 'e164-residuals',
    },
  });

  const e130Binary = e130Contract.binaryContract?.canonicalBinaries ?? [];
  const e130Client = e130Binary.find((row) => row.id === 'client');
  requireCondition(
    e130Client?.sha256
      === pinned.byId['client-binary'].pin.sha256
      && e130Client?.bytes === pinned.byId['client-binary'].pin.bytes,
    'frozen-e130-client-identity-mismatch',
    JSON.stringify(e130Client),
  );
  const e130SpanByName = new Map(
    (e130Contract.binaryContract?.functionSpans ?? [])
      .map((row) => [row.name, row]),
  );
  const e130ClientSpanChecks = [
    ['client_8007_builder', '0x00450b60', 107, 'ca22a3c2081ceaa1e8abf7e3075fabfbc72e076b53fe22a026d2d13eea321497'],
    ['client_8002_builder', '0x004502c0', 113, '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a'],
    ['cooldown_lookup_4f90d0', '0x004f90d0', 51, '3c2b1184c740d8251a65ad6a2adcfb0c6608d47ae5e787152b8314956384fd10'],
    ['skill_lookup_4fac70', '0x004fac70', 108, 'fa970fe47e906a6bf7d0ac82df1a179193e42db1fc5e372d4cd8491d0fdc8394'],
  ].map(([name, address, bytes, digest]) => {
    const row = e130SpanByName.get(name);
    return {
      name,
      expectedAddress: address,
      expectedBytes: bytes,
      expectedSha256: digest,
      matched: Boolean(
        row
        && row.address === address
        && row.bytes === bytes
        && row.sha256 === digest
        && row.matched === true
      ),
    };
  });
  requireCondition(
    e130ClientSpanChecks.every((row) => row.matched),
    'frozen-e130-span-mismatch',
    JSON.stringify(e130ClientSpanChecks),
  );

  const e164Functions = new Map(
    (e164Contract.functionInventory ?? []).map((row) => [row.name, row]),
  );
  const e164SpanChecks = [
    ['get_cast_cost', '0x080a1a18', 128, 128, 'ae483c06468fe40b634718d52c254867cb89f915f7db41b56fcaebd289b16dc9'],
    ['DoUpStartCast', '0x080a4854', 2740, 2740, '8763e9e256ac67d8748890c00bcf82bd616e9a99e683356632d3f5c3821942f2'],
    ['DoUpItemCast', '0x080a3f1c', 2360, 2360, 'afc62646b5dfad4672e402d0048a15428e8c014f65f5878cd30ca8e1faef45d2'],
    ['cast_body', '0x080a3004', 2576, 2574, '0cbc6adef2ebc53388bbabf888762bbe55b686a7e7d2f395bbab778039f72e7a'],
    ['DoUpStartCraft', '0x0812983c', 484, 482, '118dd24c8c6f1ff89c3ca8ef1ad3578312aeea5aa29e01966caa753f40d180ce'],
    ['spawn_mana_update', '0x080a5a04', 208, 208, '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081'],
    ['spawn_stamina_update', '0x080a5934', 208, 208, 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b'],
  ].map(([name, address, spanSize, stSize, digest]) => {
    const row = e164Functions.get(name);
    return {
      name,
      expectedAddress: address,
      expectedSpanSize: spanSize,
      expectedStSize: stSize,
      expectedSha256: digest,
      matched: Boolean(
        row
        && row.address === address
        && row.spanSize === spanSize
        && row.stSize === stSize
        && row.spanSha256 === digest
      ),
    };
  });
  requireCondition(
    e164SpanChecks.every((row) => row.matched),
    'frozen-e164-span-mismatch',
    JSON.stringify(e164SpanChecks),
  );
  const e164OpcodeKeys = Object.keys(e164Contract.opcodeDispatch ?? {}).sort();
  requireCondition(
    JSON.stringify(e164OpcodeKeys) === JSON.stringify(['0x8007', '0x8335', '0x8355'])
      && e164Contract.opcodeDispatch['0x8007']?.call
        === '0x08069941 -> DoUpStartCast @0x080a4854'
      && e164Contract.opcodeDispatch['0x8335']?.call
        === '0x08069959 -> DoUpItemCast @0x080a3f1c'
      && e164Contract.opcodeDispatch['0x8355']?.call
        === '0x08069f59 -> DoUpStartCraft @0x0812983c',
    'frozen-e164-opcode-dispatch-mismatch',
    JSON.stringify(e164Contract.opcodeDispatch),
  );

  const e151BadCast = (e151Contract.frameContract?.frames ?? [])
    .find((row) => row.key === 'badCast');
  requireCondition(
    e151BadCast?.declaredLength === 14
      && e151BadCast?.wireLength === 18
      && e151BadCast?.opcode === 13
      && e151BadCast?.handler === '44abe0'
      && e151Contract.frameContract?.commonFrame?.magic === 45964
      && Object.keys(e151Contract.frameContract?.exactPacketHex ?? {}).length === 9,
    'frozen-e151-frame-mismatch',
    JSON.stringify(e151BadCast),
  );
  const e151Anchors = e151Evidence.binaryEvidence?.anchors ?? [];
  const e151Tables = e151Evidence.binaryEvidence?.tables ?? [];
  requireCondition(
    e151Anchors.length === 89
      && e151Tables.length === 7
      && e151Evidence.verification?.assertionsCount === 318
      && e151Evidence.verification?.failedAssertions === 0,
    'frozen-e151-evidence-mismatch',
    JSON.stringify({
      anchors: e151Anchors.length,
      tables: e151Tables.length,
      verification: e151Evidence.verification,
    }),
  );

  const e83Summary = e83Evidence.summary;
  const e83Protocol = new Map(
    (e83Evidence.protocol ?? []).map((row) => [row.name, row]),
  );
  const e83Function = new Map(
    (e83Evidence.functions ?? []).map((row) => [row.name, row]),
  );
  requireCondition(
    e83Summary?.total === 223
      && e83Summary?.passed === 223
      && e83Summary?.failed === 0
      && e83Protocol.get('DoNotifySkillExp')?.copyBytes === 28
      && e83Protocol.get('DoNotifySkillExp')?.opcode === '0x0131'
      && e83Protocol.get('DoNotifyLevelSkillWarExp')?.copyBytes === 72
      && e83Protocol.get('DoNotifyLevelSkillWarExp')?.opcode === '0x0133'
      && e83Function.get('take_skillexp_from_exp')?.sha256
        === 'a8f7eaa45bc2a664a9ca226c2b2484c872514ba7d7b34320b2a14fdc2a1345bc'
      && e83Function.get('get_skill_exp_table_value')?.sha256
        === '5aeaf7b7fee1b84571ed53ba9ddab8b109b035dfb759caa0373e070e96178660',
    'frozen-e83-growth-mismatch',
    JSON.stringify({ summary: e83Summary }),
  );

  return {
    documents: {
      E130: {
        contract: e130Contract,
        evidence: e130Evidence,
        residuals: e130Residuals,
        manifest: e130Manifest,
      },
      E151: {
        contract: e151Contract,
        evidence: e151Evidence,
        residuals: e151Residuals,
        manifest: e151Manifest,
      },
      E164: {
        contract: e164Contract,
        evidence: e164Evidence,
        residuals: e164Residuals,
        manifest: e164Manifest,
      },
      E83: {
        evidence: e83Evidence,
      },
    },
    facts: {
      manifestChecks: [
        e130ManifestCheck,
        e151ManifestCheck,
        e164ManifestCheck,
      ],
      E130: {
        binaryClientMatched: true,
        hotbarActiveSlots: e130Contract.hotbarContract.layout.activeSlotCount,
        hotbarProvisionedSlots: e130Contract.hotbarContract.layout.provisionedSlotCount,
        digitFixtureCount: Object.keys(e130Contract.hotbarContract.digitMatrix).length,
        incomingBoundaryActiveSlots: e130Contract.hotbarContract.layout.activeSlotCount,
        skillGateFixtureCount: Object.keys(e130Contract.skillGateContract.errorsAndSpecialEvent).length,
        prerequisiteFixtureCount: Object.keys(e130Contract.skillGateContract.prerequisiteScan.fixtures).length,
        clientSpanChecks: e130ClientSpanChecks,
        clientCastFixtureWireHex: e130Contract.clientProtocolContract.cast.fixture.wireHex,
        clientSelectFixtureWireHex: e130Contract.clientProtocolContract.selectTarget.fixture.wireHex,
        residualCount: e130Residuals.residuals.length,
        residualIds: e130Residuals.residuals.map((row) => row.id),
        assertionCount: e130Evidence.assertions?.length ?? null,
      },
      E151: {
        frameCount: e151Contract.frameContract.frames.length,
        exactPacketHexCount: Object.keys(e151Contract.frameContract.exactPacketHex).length,
        dispatchMappingCount: e151Contract.dispatchContract.mappings.length,
        anchorCount: e151Anchors.length,
        tableCount: e151Tables.length,
        assertionCount: e151Evidence.verification.assertionsCount,
        failedAssertions: e151Evidence.verification.failedAssertions,
        residualCount: e151Residuals.residuals.length,
        residualIds: e151Residuals.residuals.map((row) => row.id),
      },
      E164: {
        functionCount: e164Contract.functionInventory.length,
        opcodeDispatchCount: e164OpcodeKeys.length,
        opcodeDispatches: e164Contract.opcodeDispatch,
        castLifecycle: e164Contract.castLifecycle,
        castCost: e164Contract.slotAndItemCast.castCost,
        spanChecks: e164SpanChecks,
        assertionCount: e164Evidence.verification.assertionsCount,
        failedAssertions: e164Evidence.verification.failedAssertions,
        residualCount: e164Residuals.residuals.length,
        residualIds: e164Residuals.residuals.map((row) => row.id),
      },
      E83: {
        checksTotal: e83Summary.total,
        checksPassed: e83Summary.passed,
        checksFailed: e83Summary.failed,
        protocolCount: e83Evidence.protocol.length,
        functionCount: e83Evidence.functions.length,
        protocolFrames: e83Evidence.protocol.map((row) => ({
          name: row.name,
          opcode: row.opcode,
          copyBytes: row.copyBytes,
          wireBytesLegacyLabel: row.wireBytes,
          payloadBytesLegacyLabel: row.payloadBytes,
          clientHandler: row.clientHandler,
        })),
        residualCount: e83Evidence.residuals.length,
        residualIds: e83Evidence.residuals.map(
          (row) => (Array.isArray(row) ? row[0] : row.id),
        ),
      },
    },
  };
}

export const WEB_SOURCE_PIN_IDS = Object.freeze([
  'web-input-keymap',
  'web-skill-ui',
  'web-game-app',
  'web-rf-w051-gameplay-state',
  'web-combat-resource-feedback',
  'web-realtime',
]);

export const WEB_ANCHOR_SPECS = Object.freeze([
  Object.freeze({ id: 'input-current-ten-slot-model', pinId: 'web-input-keymap', needle: "originalSlotModel: 'A-original-character-init-10-zero-based-shortcut-slots'," }),
  Object.freeze({ id: 'input-unverified-physical-bindings', pinId: 'web-input-keymap', needle: "physicalBindings: 'web-compatible-unverified-original-client-scan-codes'," }),
  Object.freeze({ id: 'input-hotbar-count-ten', pinId: 'web-input-keymap', needle: 'export const HOTBAR_SLOT_COUNT = 10;' }),
  Object.freeze({ id: 'input-digit-keys', pinId: 'web-input-keymap', needle: "export const HOTBAR_KEY_CODES = Object.freeze([\n  'Digit1'," }),
  Object.freeze({ id: 'input-zero-modifier-required', pinId: 'web-input-keymap', needle: 'if (!modifierMaskMatches(0, keyboardModifierMask(event))) return null;' }),
  Object.freeze({ id: 'input-help-ten-slots', pinId: 'web-input-keymap', needle: "label: '快捷栏 10 槽'" }),
  Object.freeze({ id: 'skill-runtime-and-effect-gate', pinId: 'web-skill-ui', needle: 'const castable = Boolean(runtime.castable && effect);' }),
  Object.freeze({ id: 'skill-presentation-entry', pinId: 'web-skill-ui', needle: 'export function resolveSkillPresentation(skillIdValue, {' }),
  Object.freeze({ id: 'skill-actionbar-selection', pinId: 'web-skill-ui', needle: 'export function selectActionBarSkills(rawLearnedSkills, {' }),
  Object.freeze({ id: 'skill-actionbar-castable-filter', pinId: 'web-skill-ui', needle: '.filter((entry) => entry.presentation.castable)' }),
  Object.freeze({ id: 'skill-cost-cooldown-copy', pinId: 'web-skill-ui', needle: '消耗 ${effect.mpCost} MP · 冷却' }),
  Object.freeze({ id: 'game-basic-hotkey-one', pinId: 'web-game-app', needle: "title: '对当前敌对目标发动普通攻击（快捷键 1）'," }),
  Object.freeze({ id: 'game-learned-actionbar-source', pinId: 'web-game-app', needle: 'const learned = selectActionBarSkills(state.playerInfo?.learnedSkills, {' }),
  Object.freeze({ id: 'game-learned-actionbar-limit-nine', pinId: 'web-game-app', needle: 'limit: 9,' }),
  Object.freeze({ id: 'game-actionbar-loop', pinId: 'web-game-app', needle: 'for (let slot = 1; slot < 10; slot += 1) {' }),
  Object.freeze({ id: 'game-perform-skill', pinId: 'web-game-app', needle: 'function performSkill(skillId) {' }),
  Object.freeze({ id: 'game-dispatch-skill', pinId: 'web-game-app', needle: 'function dispatchSkillCast(skillId, targetId) {' }),
  Object.freeze({ id: 'game-json-combat-skill', pinId: 'web-game-app', needle: "if (!sendEnvelope('combat.skill', payload)) {" }),
  Object.freeze({ id: 'game-optimistic-cooldown', pinId: 'web-game-app', needle: 'const optimistic = beginOptimisticSkillCooldown(state.cooldownState, {' }),
  Object.freeze({ id: 'game-attack-cooldown-minimum', pinId: 'web-game-app', needle: 'const cooldown = Math.max(300, Number(state.playerInfo?.combatStats?.cooldownMs ?? 800));' }),
  Object.freeze({ id: 'state-cooldown-horizon', pinId: 'web-rf-w051-gameplay-state', needle: 'export const RF_W051_MAX_COOLDOWN_HORIZON_MS = 86_400_000;' }),
  Object.freeze({ id: 'state-cooldown-source', pinId: 'web-rf-w051-gameplay-state', needle: "cooldownKeySource: 'RF-W022/RF-W047 server ArtID cooldown commit'," }),
  Object.freeze({ id: 'state-cooldown-snapshot-cap', pinId: 'web-rf-w051-gameplay-state', needle: 'Object.entries(rawCooldowns).slice(0, 256)' }),
  Object.freeze({ id: 'state-client-clock', pinId: 'web-rf-w051-gameplay-state', needle: 'now = Date.now(),' }),
  Object.freeze({ id: 'state-optimistic-map', pinId: 'web-rf-w051-gameplay-state', needle: 'optimistic: Object.freeze({}),' }),
  Object.freeze({ id: 'feedback-hp-mp-sp-boundary', pinId: 'web-combat-resource-feedback', needle: 'E151 client combat feedback: HP may update self or peer, while MP/SP update only self' }),
  Object.freeze({ id: 'feedback-nonself-resource-ignore', pinId: 'web-combat-resource-feedback', needle: 'if (!attackerIsSelf) {' }),
  Object.freeze({ id: 'feedback-peer-resource-flag', pinId: 'web-combat-resource-feedback', needle: 'peerResourcesIgnored = true;' }),
  Object.freeze({ id: 'feedback-clamp-resource', pinId: 'web-combat-resource-feedback', needle: 'function clampResource(value, maximum) {' }),
  Object.freeze({ id: 'feedback-mana-stamina-fields', pinId: 'web-combat-resource-feedback', needle: 'const hasMana = payload.mpAfter !== undefined' }),
  Object.freeze({ id: 'realtime-binary-unsupported', pinId: 'web-realtime', needle: "this.sendError(connection, 'BINARY_UNSUPPORTED', '当前协议只接受 JSON 文本消息');" }),
  Object.freeze({ id: 'realtime-combat-skill-case', pinId: 'web-realtime', needle: "case 'combat.skill':" }),
  Object.freeze({ id: 'realtime-commit-resources', pinId: 'web-realtime', needle: 'commitPendingSkillCastResources(connection, pending, completedAt) {' }),
  Object.freeze({ id: 'realtime-complete-pending-cast', pinId: 'web-realtime', needle: 'completePendingSkillCast(connection, completionAt = this.now()) {' }),
  Object.freeze({ id: 'realtime-persist-before-dispatch', pinId: 'web-realtime', needle: 'this.persistConnection(connection);' }),
  Object.freeze({ id: 'realtime-commit-call', pinId: 'web-realtime', needle: 'const commit = this.commitPendingSkillCastResources(' }),
  Object.freeze({ id: 'realtime-player-update', pinId: 'web-realtime', needle: 'this.emitPlayerUpdate(connection);' }),
  Object.freeze({ id: 'realtime-mp-before', pinId: 'web-realtime', needle: 'const mpBefore = Math.max(0, Number(entity.mp) || 0);' }),
  Object.freeze({ id: 'realtime-default-cooldown-800', pinId: 'web-realtime', needle: 'cooldownMs: 800,' }),
]);

export const PROTOCOL_TOKEN_SEARCH_TERMS = Object.freeze([
  '0x8007',
  '0x8002',
  '0x00a6',
  '0x0131',
  '0x0133',
  '0x004f',
  '0x0116',
  '0x00b1',
  '0x00b2',
  '0xb38c',
  '0x000b',
  '0x000c',
  '0x000d',
  '0x0050',
  'DoStartCastMsg',
  'DoCastHit',
  'DoCasterHit',
  'DoBadCast',
  'DoCastEnd',
  'DoDeactivateCast',
  'DoActivateCast',
  'DoPlayerRecast',
  'DoNotifySkillExp',
  'DoNotifyLevelSkillWarExp',
  'DoUpdateSkillPointExp',
]);

function lineNumberAt(text, index) {
  let line = 1;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (text.charCodeAt(cursor) === 10) line += 1;
  }
  return line;
}

function countOccurrences(text, needle) {
  let count = 0;
  let cursor = 0;
  while (cursor <= text.length - needle.length) {
    const found = text.indexOf(needle, cursor);
    if (found < 0) break;
    count += 1;
    cursor = found + Math.max(1, needle.length);
  }
  return count;
}

export function analyzeCurrentWebSources({ pinned }) {
  const buffers = Object.fromEntries(
    WEB_SOURCE_PIN_IDS.map((pinId) => [pinId, pinned.byId[pinId].buffer]),
  );
  const texts = Object.fromEntries(
    Object.entries(buffers).map(([id, buffer]) => [id, buffer.toString('utf8')]),
  );
  const anchors = WEB_ANCHOR_SPECS.map((spec) => {
    const text = texts[spec.pinId];
    const found = text.indexOf(spec.needle);
    return {
      id: spec.id,
      pinId: spec.pinId,
      path: pinned.byId[spec.pinId].pin.path,
      needle: spec.needle,
      occurrences: countOccurrences(text, spec.needle),
      line: found >= 0 ? lineNumberAt(text, found) : null,
      matched: found >= 0,
    };
  });
  const failedAnchors = anchors.filter((row) => !row.matched);
  requireCondition(
    failedAnchors.length === 0,
    'web-anchor-mismatch',
    JSON.stringify(failedAnchors.map((row) => row.id)),
  );
  const tokenAudit = PROTOCOL_TOKEN_SEARCH_TERMS.map((token) => {
    const occurrencesBySource = Object.fromEntries(
      WEB_SOURCE_PIN_IDS.map((pinId) => [
        pinId,
        countOccurrences(texts[pinId], token),
      ]).filter(([, count]) => count > 0),
    );
    const occurrences = Object.values(occurrencesBySource)
      .reduce((sum, count) => sum + count, 0);
    return {
      token,
      occurrences,
      occurrencesBySource,
      matched: occurrences === 0,
    };
  });
  const foundTokens = tokenAudit.filter((row) => !row.matched);
  requireCondition(
    foundTokens.length === 0,
    'web-protocol-token-found',
    JSON.stringify(foundTokens),
  );
  const inputText = texts['web-input-keymap'];
  const hotbarCountMatch = /export const HOTBAR_SLOT_COUNT = (\d+);/u.exec(inputText);
  const slotCount = Number(hotbarCountMatch?.[1] ?? NaN);
  const webFacts = {
    inputKeymap: {
      hotbarSlotCount: slotCount,
      digitKeysOnly: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']
        .every((key) => inputText.includes(`'${key}'`)),
      requiresZeroModifier: inputText.includes(
        'if (!modifierMaskMatches(0, keyboardModifierMask(event))) return null;',
      ),
      physicalBindingsUnverified: inputText.includes(
        "physicalBindings: 'web-compatible-unverified-original-client-scan-codes'",
      ),
      originalPagesImplemented: false,
      originalShiftPageDirectSetterImplemented: false,
      originalCtrlWrapPageIncrementImplemented: false,
    },
    skillUi: {
      actionBarExplicitRuntimeAndEffectOnly:
        texts['web-skill-ui'].includes(
          'const castable = Boolean(runtime.castable && effect);',
        ),
      actionBarLimitDefault: 5,
      originalHotbarSentinelKindsImplemented: false,
    },
    gameApp: {
      actionBarSlotCount: slotCount,
      basicSlot: 0,
      learnedSkillLimit: 9,
      sendsJsonCombatSkill: texts['web-game-app'].includes(
        "sendEnvelope('combat.skill', payload)",
      ),
      setsOptimisticLocalCooldown: texts['web-game-app'].includes(
        'beginOptimisticSkillCooldown(state.cooldownState, {',
      ),
      basicAttackCooldownMinimumMs: 300,
      basicAttackCooldownDefaultMs: 800,
    },
    gameplayState: {
      usesClientDateNow: texts['web-rf-w051-gameplay-state'].includes(
        'Date.now()',
      ),
      cooldownSnapshotCap: 256,
      cooldownHorizonMs: 86_400_000,
      optimisticReconciliation: texts['web-rf-w051-gameplay-state'].includes(
        'optimistic: Object.freeze({}),',
      ),
      originalGetTickCountSemanticsImplemented: false,
    },
    resourceFeedback: {
      hpSelfOrPeer: texts['web-combat-resource-feedback'].includes(
        'HP may update self or peer, while MP/SP update only self',
      ),
      mpSpSelfOnly: texts['web-combat-resource-feedback'].includes(
        'if (!attackerIsSelf) {',
      ),
      originalWireOpcodesImplemented: false,
    },
    realtime: {
      binaryFramesRejected: texts['web-realtime'].includes('BINARY_UNSUPPORTED'),
      jsonCombatSkillType: texts['web-realtime'].includes("case 'combat.skill':"),
      pendingCommitAtCompletion: texts['web-realtime'].includes(
        'completePendingSkillCast(connection, completionAt = this.now())',
      ),
      originalOpcodesImplemented: false,
      originalCooldownClassesImplemented: false,
      originalDownTimeHudBitImplemented: false,
      originalWireFeedbackImplemented: false,
    },
  };
  return {
    sourceIdentityCount: CURRENT_SOURCE_PINS.length,
    scannedBytes: CURRENT_SOURCE_PINS.reduce(
      (sum, row) => sum + row.bytes,
      0,
    ),
    anchorCount: anchors.length,
    anchors,
    allAnchorsMatched: true,
    protocolTokenAudit: {
      searchTermCount: tokenAudit.length,
      forbiddenWireTokens: tokenAudit.map((row) => row.token),
      occurrences: tokenAudit,
      totalOccurrences: 0,
      currentWebEmitsOriginalBinaryProtocol: false,
    },
    webFacts,
    originalVsWebHotbar: {
      originalActiveSlots: 100,
      webSlotCount: slotCount,
      originalPages: 10,
      webPages: 1,
      originalKeyOrder: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      webKeyOrder: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'],
      originalShiftPageSetterPresent: true,
      webShiftPageSetterPresent: false,
      originalCtrlPageWrapPresent: true,
      webCtrlPageWrapPresent: false,
      originalNetworkSlotSentinelsPresent: true,
      webNetworkSlotSentinelsPresent: false,
    },
    boundaryFacts: {
      currentWebUsesJsonEnvelope: true,
      currentWebRejectsBinaryFrames: true,
      currentWebImplementsOriginalHotbar: false,
      currentWebImplementsOriginalCastOpcodes: false,
      currentWebImplementsOriginalCooldownClasses: false,
      currentWebImplementsOriginalDownTimeHudBit: false,
      currentWebImplementsOriginalSkillGrowthFrames: false,
      currentWebResourceReducerMatchesHpMpSpBoundary: true,
    },
  };
}

export const E190_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E190-R01',
    requirementId: 'E190-I01',
    title: 'original 100-slot/paged hotbar activation and shortcut-to-request mapping',
    status: 'open',
    grade: 'C-open',
    question: 'How live shortcut tables, 10 pages, modifier state, page wrappers and shortcut rows map to actual cast requests across all input devices?',
    whyOpen: 'Static binary and E130 vectors establish page/slot math and handler entry points, but live shortcut rows, focus/IME/device state and UI event timing were not observed.',
    relatedResidualIds: Object.freeze(['RR-06', 'E130-R01', 'E130-R02']),
  }),
  Object.freeze({
    id: 'E190-R02',
    requirementId: 'E190-I02',
    title: 'mouse/RMB/target acquisition and special UI event timing',
    status: 'open',
    grade: 'C-open',
    question: 'Which live target-acquisition path feeds 0x8002/0x8007/0x8335 and how mouse/RMB/UI events serialize?',
    whyOpen: 'E130 proves flag mapping and dispatcher targets, while live selection, camera projection, focus, modal and event order remain unobserved.',
    relatedResidualIds: Object.freeze(['RR-06', 'E130-R03', 'E151-R01']),
  }),
  Object.freeze({
    id: 'E190-R03',
    requirementId: 'E190-I03',
    title: 'exact raw/unwritten bytes, framing anomaly and live capture',
    status: 'open',
    grade: 'C-open',
    question: 'What exact bytes survive producer-unwritten padding and four post-declared bytes in live traffic, including 0x00b2 declared length 6?',
    whyOpen: 'Constructors and STABS prove the declared+4 anomaly and 0x004f default route; no live packet capture or peer acceptance was performed.',
    relatedResidualIds: Object.freeze(['RR-16', 'E151-R02', 'E151-R03']),
  }),
  Object.freeze({
    id: 'E190-R04',
    requirementId: 'E190-I04',
    title: 'cooldown clock/state ownership, wrap/sentinel behavior and cast-bar timing',
    status: 'open',
    grade: 'C-open',
    question: 'How GetTickCount wrap, expiry purging, class-1/2/3 ownership, cast-bar UI and HUD 0x8000 persistence behave live?',
    whyOpen: 'Helper spans prove insert/lookup/remove, class-2 sentinel and class-3 arithmetic, but live clock, vector lifetime and UI consumers were not observed.',
    relatedResidualIds: Object.freeze(['RR-06', 'RR-11', 'E130-R04']),
  }),
  Object.freeze({
    id: 'E190-R05',
    requirementId: 'E190-I05',
    title: 'MP/SP timing, reconciliation, failure/recast races',
    status: 'open',
    grade: 'C-open',
    question: 'How concurrent resource updates, pending cost snapshots, recast races and authoritative reconciliation behave under load?',
    whyOpen: 'Static call order proves submission/completion semantics and no-refund paths, while live concurrency and server-side notification ordering remain open.',
    relatedResidualIds: Object.freeze(['RR-11', 'E151-R04', 'E164-R05']),
  }),
  Object.freeze({
    id: 'E190-R06',
    requirementId: 'E190-I06',
    title: 'item cleanup/cancel/complete ordering and online concurrency',
    status: 'open',
    grade: 'C-open',
    question: 'How item consumption, disconnect cancellation, persistence failure and concurrent item/charge mutations order against cast completion?',
    whyOpen: 'Static calls show component/normal item paths and post-commit no-refund, but persistence, disconnect and cross-session races were not exercised.',
    relatedResidualIds: Object.freeze(['RR-11', 'E164-R06']),
  }),
  Object.freeze({
    id: 'E190-R07',
    requirementId: 'E190-I07',
    title: 'skill XP/error feedback localization and presentation',
    status: 'open',
    grade: 'C-open',
    question: 'How 0x00a6/0x0131/0x0133 EXP frames, BadCast and hotbar errors render, localize and reconcile in the original UI?',
    whyOpen: 'STABS, constructors and client raw reads are fixed, but localization tables, formatting, widget state and visual presentation were not observed.',
    relatedResidualIds: Object.freeze(['RR-06', 'RR-16', 'E151-R07', 'E83-R04']),
  }),
  Object.freeze({
    id: 'E190-R08',
    requirementId: 'E190-I08',
    title: 'Web protocol/UI/persistence parity and runtime acceptance',
    status: 'open',
    grade: 'C-open',
    question: 'Can the Web JSON protocol, 10-slot action bar, client-clock cooldowns and resource reducer achieve parity with an accepted original-client run?',
    whyOpen: 'The six current Web sources reject binary frames, use JSON and optimistic Date.now cooldowns, and were audited statically only; no runtime acceptance ran.',
    relatedResidualIds: Object.freeze(['RR-06', 'RR-07', 'RR-11', 'RR-16']),
  }),
]);

export const E190_IMPLEMENTATION_REQUIREMENTS = Object.freeze(
  E190_RESIDUALS.map((row, index) => Object.freeze({
    id: row.requirementId,
    residualId: row.id,
    priority: index < 4 ? 'P0-static-to-runtime-bridge' : 'P1-runtime-acceptance',
    requirement: `Resolve ${row.title} with static anchors plus accepted runtime evidence; do not infer it from E190 models.`,
    acceptanceEvidence: Object.freeze([
      'deterministic fixture or direct binary/source anchor',
      'original-client/server observation or approved runtime acceptance',
      'explicit failure/edge-case result with no unsupported parity claim',
    ]),
  })),
);

export const E190_DEPENDENCY_ORDER = Object.freeze([
  Object.freeze({ order: 1, stage: 'freeze-protocol-and-binary-identities', requirementIds: Object.freeze(['E190-I03', 'E190-I07']) }),
  Object.freeze({ order: 2, stage: 'connect-hotbar-page-and-skill-gate', requirementIds: Object.freeze(['E190-I01', 'E190-I02']) }),
  Object.freeze({ order: 3, stage: 'connect-cooldown-resources-and-item-lifecycle', requirementIds: Object.freeze(['E190-I04', 'E190-I05', 'E190-I06']) }),
  Object.freeze({ order: 4, stage: 'observe-runtime-and-close-web-parity', requirementIds: Object.freeze(['E190-I08']) }),
]);

export const E190_PROHIBITED_CLAIMS = Object.freeze([
  Object.freeze({ id: 'E190-P01', claim: 'current Web implements the original binary protocol or 100-slot paged hotbar' }),
  Object.freeze({ id: 'E190-P02', claim: 'synthetic protocol fixtures are live packet captures or runtime acceptance' }),
  Object.freeze({ id: 'E190-P03', claim: 'class-1/2/3 cooldown clock, expiry purging and wrap behavior are runtime-closed' }),
  Object.freeze({ id: 'E190-P04', claim: 'the declared+4 framing anomaly or 0x004f default dispatch was silently normalized' }),
  Object.freeze({ id: 'E190-P05', claim: 'post-commit failures refund MP/SP or consumed items' }),
  Object.freeze({ id: 'E190-P06', claim: 'E190 changes any route/model status or closes residual IDs without acceptance evidence' }),
]);

export const E190_ACCEPTANCE_COMMANDS = Object.freeze([
  'node --check gayax-web/scripts/verify-e190-hotbar-cast-cooldown-resource-closure.mjs',
  'node --check gayax-web/test/e190-hotbar-cast-cooldown-resource-closure.test.js',
  'node gayax-web/scripts/verify-e190-hotbar-cast-cooldown-resource-closure.mjs --write',
  'node gayax-web/scripts/verify-e190-hotbar-cast-cooldown-resource-closure.mjs --verify',
  'node gayax-web/scripts/verify-e190-hotbar-cast-cooldown-resource-closure.mjs',
  'node --test --test-reporter=spec gayax-web/test/e190-hotbar-cast-cooldown-resource-closure.test.js',
]);

const sameJson = (left, right) =>
  JSON.stringify(left) === JSON.stringify(right);

function artifactBase(fileName, artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.dependencyEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    purpose,
  };
}

export function buildInputPinsDocument({ pinned }) {
  const primaryPins = PRIMARY_INPUT_PINS.map(
    (inputPin) => pinned.byId[inputPin.id].identity,
  );
  const currentSourcePins = CURRENT_SOURCE_PINS.map(
    (inputPin) => pinned.byId[inputPin.id].identity,
  );
  const primaryPinsSha256 = sha256(stableJson(primaryPins));
  const currentSourcePinsSha256 = sha256(stableJson(currentSourcePins));
  requireCondition(
    primaryPins.length === 15
      && currentSourcePins.length === 6
      && INPUT_PINS.length === 21
      && primaryPins.every((pinRow) => pinRow.matched === true)
      && currentSourcePins.every((pinRow) => pinRow.matched === true),
    'input-pin-document-mismatch',
    `${primaryPins.length}/${currentSourcePins.length}`,
  );
  return {
    ...artifactBase(
      'input-pins.json',
      'input-pins',
      'Freeze 15 original/static inputs and six current Web source inputs as separate fail-closed groups.',
    ),
    primaryPinCount: primaryPins.length,
    primaryPins,
    primaryPinsSha256,
    currentSourcePinCount: currentSourcePins.length,
    currentSourcePins,
    currentSourcePinsSha256,
    totalPinCount: primaryPins.length + currentSourcePins.length,
    allPrimaryPinsMatched: true,
    allCurrentSourcePinsMatched: true,
    matchingRule: {
      bytes: true,
      lines: true,
      sha256: true,
      failClosed: true,
      primaryAndCurrentSourceSeparate: true,
      pathTraversalAllowed: false,
    },
  };
}

export function buildHotbarInputCastContractDocument({
  pinned,
  binaryAnalysis,
  hotbarModels,
  skillGateModels,
  packetFixtures,
  frozenUpstreamFacts,
  currentWebAudit,
}) {
  return {
    ...artifactBase(
      'hotbar-input-cast-contract.json',
      'hotbar-input-cast-contract',
      'Bind PE32/ELF32 anchors, 100-slot hotbar models, ordered skill gates, 11 packet constructors and readers, frozen upstream facts and the six-source current Web audit.',
    ),
    clientBinary: pinned.byId['client-binary'].identity,
    zonedBinary: pinned.byId['zoned-binary'].identity,
    binaryAnalysis,
    hotbarModels,
    skillGateModels,
    packetFixtures,
    frozenUpstream: frozenUpstreamFacts,
    currentWebAudit,
    boundary: {
      originalStaticInputAndPacketFactsClosed: true,
      originalLiveInputTimingObserved: false,
      originalWireCaptureObserved: false,
      currentWebSourceAuditClosed: true,
      currentWebOriginalHotbarImplemented: false,
      currentWebOriginalBinaryProtocolImplemented: false,
      syntheticPacketsAreLiveCaptures: false,
      runtimeClaim: false,
    },
    evidenceGrade:
      'A-static-binary; B-synthetic-packet-and-input-models; A-static-web-source; C-open-runtime',
  };
}

export function buildCastCooldownResourceContractDocument({
  pinned,
  binaryAnalysis,
  packetFixtures,
  cooldownFixtures,
  castResourceFixtures,
  frozenUpstreamFacts,
  currentWebAudit,
}) {
  return {
    ...artifactBase(
      'cast-cooldown-resource-contract.json',
      'cast-cooldown-resource-contract',
      'Recompute cast cost and submission-to-completion resource order, cooldown class 1/2/3 helper and packet lifecycles, HP/MP/SP notification asymmetry and frozen upstream dependencies.',
    ),
    clientBinary: pinned.byId['client-binary'].identity,
    zonedBinary: pinned.byId['zoned-binary'].identity,
    binaryAnalysis,
    packetProtocol: {
      packetCount: packetFixtures.packets.length,
      framingSummary: packetFixtures.framingSummary,
      relevantPackets: packetFixtures.packets.filter((row) => [
        'startCast',
        'castEnd',
        'deactivateCast',
        'activateCast',
        'playerRecast',
      ].includes(row.key)),
    },
    cooldownModels: cooldownFixtures,
    castResourceModels: castResourceFixtures,
    frozenUpstream: frozenUpstreamFacts,
    currentWebResourceBoundary: currentWebAudit.boundaryFacts,
    boundary: {
      originalStaticCostCooldownResourceOrderClosed: true,
      originalLiveClockAndConcurrencyObserved: false,
      originalServerResourceOrderObserved: false,
      originalNoRefundRuntimeExercised: false,
      syntheticCooldownAndLifecycleModelsAreRuntimeAcceptance: false,
      runtimeClaim: false,
    },
    evidenceGrade:
      'A-static-binary; B-synthetic-cooldown-cast-resource-models; C-open-runtime',
  };
}

export function buildImplementationContract({
  inputPinsDocument,
  binaryAnalysis,
  packetFixtures,
  cooldownFixtures,
  castResourceFixtures,
  frozenUpstreamFacts,
  currentWebAudit,
}) {
  const residualById = Object.fromEntries(
    E190_RESIDUALS.map((row) => [row.id, row]),
  );
  for (const requirement of E190_IMPLEMENTATION_REQUIREMENTS) {
    requireCondition(
      residualById[requirement.residualId] !== undefined,
      'implementation-contract-mismatch',
      `unknown residual ${requirement.residualId}`,
    );
  }
  const openResidualCount = E190_RESIDUALS.filter(
    (row) => row.status === 'open',
  ).length;
  const frozenManifestChecks = frozenUpstreamFacts.manifestChecks;
  const frozenManifestFiles = frozenManifestChecks.reduce(
    (sum, row) => sum + row.checkedContentFiles,
    0,
  );
  const frozenAssertions = [
    frozenUpstreamFacts.E130.assertionCount,
    frozenUpstreamFacts.E151.assertionCount,
    frozenUpstreamFacts.E164.assertionCount,
    frozenUpstreamFacts.E83.checksTotal,
  ].reduce((sum, value) => sum + value, 0);
  return {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Separate recomputed static protocol/source facts from eight open implementation residuals, one-to-one requirements, dependency order, prohibited claims and acceptance commands.',
    ),
    staticState: {
      primaryInputPinsVerified: inputPinsDocument.primaryPinCount,
      currentSourcePinsVerified: inputPinsDocument.currentSourcePinCount,
      totalInputPinsVerified: inputPinsDocument.totalPinCount,
      peSpansRecomputed: binaryAnalysis.client.spanCount,
      peDispatchTablesRecomputed: binaryAnalysis.client.dispatchTables.length,
      peDispatchEntriesRecomputed: binaryAnalysis.client.dispatch.length,
      peCallsRecomputed: binaryAnalysis.client.calls.length,
      elfSpansRecomputed: binaryAnalysis.zoned.spanCount,
      elfCallsRecomputed: binaryAnalysis.zoned.calls.length,
      packetConstructorsRecomputed: binaryAnalysis.zoned.constructors.length,
      stabsStructuresRecomputed: binaryAnalysis.zoned.stabs.length,
      packetFixturesRecomputed: packetFixtures.packets.length,
      declaredPlusFourPackets: packetFixtures.framingSummary.fourByteTailCount,
      cooldownHelperFixturesRecomputed:
        Object.keys(cooldownFixtures.helpers.class1).length
        + Object.keys(cooldownFixtures.helpers.class3Transform).length,
      cooldownLifecycleFixturesRecomputed:
        Object.keys(cooldownFixtures.lifecycle).length,
      castCostFixturesRecomputed:
        Object.keys(castResourceFixtures.costFormula).length,
      castLifecycleFixturesRecomputed:
        Object.keys(castResourceFixtures.lifecycle).length,
      resourceNotificationFixturesRecomputed:
        Object.keys(castResourceFixtures.resourceNotify).length,
      frozenManifestChecksPassed: frozenManifestChecks.length,
      frozenManifestContentFilesMatched: frozenManifestFiles,
      frozenOfflineAssertionsPassed: frozenAssertions,
      currentSourcePinsAudited: currentWebAudit.sourceIdentityCount,
      currentSourceAnchorsMatched: currentWebAudit.anchorCount,
      forbiddenWireTokenSearchTerms:
        currentWebAudit.protocolTokenAudit.searchTermCount,
      forbiddenWireTokensFound:
        currentWebAudit.protocolTokenAudit.totalOccurrences,
      currentWebOriginalWireImplemented: false,
      currentWebJsonEnvelopeImplemented: true,
      originalClientExecuted: false,
      originalServerExecuted: false,
      originalBinaryExecuted: false,
      browserExecuted: false,
      packetCaptureExecuted: false,
    },
    frozenAuthorityMapping: {
      E130: {
        residualCount: frozenUpstreamFacts.E130.residualCount,
        residualIds: frozenUpstreamFacts.E130.residualIds,
        assertionCount: frozenUpstreamFacts.E130.assertionCount,
      },
      E151: {
        residualCount: frozenUpstreamFacts.E151.residualCount,
        residualIds: frozenUpstreamFacts.E151.residualIds,
        assertionCount: frozenUpstreamFacts.E151.assertionCount,
        failedAssertions: frozenUpstreamFacts.E151.failedAssertions,
      },
      E164: {
        residualCount: frozenUpstreamFacts.E164.residualCount,
        residualIds: frozenUpstreamFacts.E164.residualIds,
        assertionCount: frozenUpstreamFacts.E164.assertionCount,
        failedAssertions: frozenUpstreamFacts.E164.failedAssertions,
      },
      E83: {
        residualCount: frozenUpstreamFacts.E83.residualCount,
        residualIds: frozenUpstreamFacts.E83.residualIds,
        checkCount: frozenUpstreamFacts.E83.checksTotal,
        failedChecks: frozenUpstreamFacts.E83.checksFailed,
      },
    },
    currentWebBoundary: {
      boundaryFacts: currentWebAudit.boundaryFacts,
      originalVsWebHotbar: currentWebAudit.originalVsWebHotbar,
      webFacts: currentWebAudit.webFacts,
    },
    residuals: E190_RESIDUALS.map((row) => ({
      ...row,
      evidenceGrade: 'C',
      runtimeClosed: false,
      acceptanceStatus: 'not-accepted',
      relatedResidualIds: [...row.relatedResidualIds],
    })),
    residualSummary: {
      total: E190_RESIDUALS.length,
      open: openResidualCount,
      closed: E190_RESIDUALS.length - openResidualCount,
      runtimeClosedCount: 0,
      acceptanceStatus: 'not-accepted',
    },
    implementationRequirements: E190_IMPLEMENTATION_REQUIREMENTS.map(
      (row) => ({
        ...row,
        status: 'open-needs-original-runtime-evidence',
        owner: 'unassigned',
        acceptanceEvidence: [...row.acceptanceEvidence],
      }),
    ),
    implementationOrder: E190_DEPENDENCY_ORDER.map((row) => ({
      ...row,
      requirementIds: [...row.requirementIds],
    })),
    prohibitedClaims: E190_PROHIBITED_CLAIMS.map((row) => ({
      ...row,
      prohibited: true,
    })),
    acceptanceCommands: [...E190_ACCEPTANCE_COMMANDS],
    grades: {
      originalBinaryStaticAnchors: 'A',
      syntheticProtocolCooldownResourceModels: 'B-synthetic',
      currentWebSourceStaticAudit: 'A-static-source',
      originalRuntimeParityAndAcceptance: 'C-open',
      overall: 'C',
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    runtimeClaim: false,
  };
}

export function buildTotals({
  pinned,
  inputPinsDocument,
  binaryAnalysis,
  packetFixtures,
  cooldownFixtures,
  castResourceFixtures,
  frozenUpstreamFacts,
  currentWebAudit,
  implementationContract,
}) {
  return {
    primaryInputPins: inputPinsDocument.primaryPinCount,
    currentSourcePins: inputPinsDocument.currentSourcePinCount,
    totalInputPins: inputPinsDocument.totalPinCount,
    clientSpans: binaryAnalysis.client.spanCount,
    clientDispatchTables: binaryAnalysis.client.dispatchTables.length,
    clientDispatchEntries: binaryAnalysis.client.dispatch.length,
    clientCalls: binaryAnalysis.client.calls.length,
    serverSpans: binaryAnalysis.zoned.spanCount,
    serverCalls: binaryAnalysis.zoned.calls.length,
    packetConstructors: binaryAnalysis.zoned.constructors.length,
    stabsStructures: binaryAnalysis.zoned.stabs.length,
    packetFixtures: packetFixtures.packets.length,
    declaredPlusFourPackets: packetFixtures.framingSummary.fourByteTailCount,
    hotbarDigitFixtures:
      Object.keys(modelHotbarFixtures().layout.digitMatrix).length,
    hotbarPageWrapperFixtures:
      Object.keys(modelHotbarFixtures().pageWrappers).length,
    hotbarRefreshFixtures:
      Object.keys(modelHotbarFixtures().refresh).length,
    skillGateFixtures: Object.keys(modelSkillGateFixtures()).length,
    cooldownLifecycleFixtures:
      Object.keys(cooldownFixtures.lifecycle).length,
    castCostFixtures:
      Object.keys(castResourceFixtures.costFormula).length,
    castLifecycleFixtures:
      Object.keys(castResourceFixtures.lifecycle).length,
    resourceNotificationFixtures:
      Object.keys(castResourceFixtures.resourceNotify).length,
    frozenManifestChecks: frozenUpstreamFacts.manifestChecks.length,
    frozenManifestContentFiles: frozenUpstreamFacts.manifestChecks.reduce(
      (sum, row) => sum + row.checkedContentFiles,
      0,
    ),
    sourceAnchors: currentWebAudit.anchorCount,
    currentSourceBytes: currentWebAudit.scannedBytes,
    protocolTokenSearchTerms:
      currentWebAudit.protocolTokenAudit.searchTermCount,
    openResiduals: implementationContract.residualSummary.open,
    implementationRequirements:
      implementationContract.implementationRequirements.length,
    prohibitedClaims: implementationContract.prohibitedClaims.length,
    pinnedBytes: pinned.entries.reduce(
      (sum, entry) => sum + entry.identity.bytes,
      0,
    ),
  };
}

export function buildEvidenceDocument({
  pinned,
  inputPinsDocument,
  hotbarInputCastContract,
  castCooldownResourceContract,
  implementationContract,
  totals,
}) {
  const binaryAnalysis = hotbarInputCastContract.binaryAnalysis;
  const packetFixtures = hotbarInputCastContract.packetFixtures;
  const hotbarModels = hotbarInputCastContract.hotbarModels;
  const skillGateModels = hotbarInputCastContract.skillGateModels;
  const currentWebAudit = hotbarInputCastContract.currentWebAudit;
  const cooldownFixtures = castCooldownResourceContract.cooldownModels;
  const castResourceFixtures =
    castCooldownResourceContract.castResourceModels;
  const frozenFacts = hotbarInputCastContract.frozenUpstream;
  return {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Summarize E190 static binary anchors, synthetic input/cast/cooldown/resource fixtures, frozen upstream checks, current Web audit and eight open runtime residuals.',
    ),
    readonlyBoundary: { ...READONLY_BOUNDARY },
    inputSummary: {
      primaryPinCount: inputPinsDocument.primaryPinCount,
      primaryPinsSha256: inputPinsDocument.primaryPinsSha256,
      currentSourcePinCount: inputPinsDocument.currentSourcePinCount,
      currentSourcePinsSha256:
        inputPinsDocument.currentSourcePinsSha256,
      totalPinCount: inputPinsDocument.totalPinCount,
      allPinsMatched: true,
      pinnedBytes: pinned.entries.reduce(
        (sum, entry) => sum + entry.identity.bytes,
        0,
      ),
    },
    binarySummary: {
      clientBinary: hotbarInputCastContract.clientBinary,
      zonedBinary: hotbarInputCastContract.zonedBinary,
      clientFormat: binaryAnalysis.client.format,
      clientImageBase: binaryAnalysis.client.imageBase,
      clientSectionCount: binaryAnalysis.client.sectionCount,
      clientSpans: binaryAnalysis.client.spanCount,
      clientDispatchTables: binaryAnalysis.client.dispatchTables.length,
      clientDispatchEntries: binaryAnalysis.client.dispatch.length,
      clientCalls: binaryAnalysis.client.calls.length,
      zonedFormat: binaryAnalysis.zoned.format,
      zonedProgramHeaders: binaryAnalysis.zoned.programHeaderCount,
      zonedSpans: binaryAnalysis.zoned.spanCount,
      zonedCalls: binaryAnalysis.zoned.calls.length,
      packetConstructors: binaryAnalysis.zoned.constructors.length,
      stabsStructures: binaryAnalysis.zoned.stabs.length,
      allStaticBinaryAnchorsMatched: binaryAnalysis.allMatched,
    },
    packetSummary: {
      ...packetFixtures.framingSummary,
      constructorAddresses: Object.fromEntries(
        packetFixtures.packets.map((row) => [
          row.key,
          row.constructorAddress,
        ]),
      ),
      opcodeByKey: Object.fromEntries(
        packetFixtures.packets.map((row) => [row.key, row.opcode]),
      ),
      declaredLengthByKey: Object.fromEntries(
        packetFixtures.packets.map((row) => [
          row.key,
          row.declaredLength,
        ]),
      ),
      wireBytesByKey: Object.fromEntries(
        packetFixtures.packets.map((row) => [row.key, row.wireBytes]),
      ),
      fixtureSha256ByKey: Object.fromEntries(
        packetFixtures.packets.map((row) => [
          row.key,
          sha256(Buffer.from(row.fixtureHex, 'hex')),
        ]),
      ),
      syntheticallySeededPaddingByte: '0xa5',
      syntheticOnly: true,
      liveCapture: false,
    },
    hotbarSummary: {
      layout: { ...hotbarModels.layout },
      digitFixtureCount:
        Object.keys(hotbarModels.layout.digitMatrix).length,
      digitOutcomes: Object.fromEntries(
        Object.entries(hotbarModels.layout.digitMatrix).map(
          ([key, row]) => [key, row.outcome],
        ),
      ),
      pageWrapperCount:
        Object.keys(hotbarModels.pageWrappers).length,
      pageRefreshCount: Object.keys(hotbarModels.refresh).length,
      incomingBoundary: hotbarModels.incomingBoundary,
      originalPagesExplicit: 10,
      currentWebSlotCount:
        currentWebAudit.originalVsWebHotbar.webSlotCount,
    },
    skillGateSummary: {
      fixtureCount: Object.keys(skillGateModels).length,
      outcomes: Object.fromEntries(
        Object.entries(skillGateModels).map(
          ([key, row]) => [key, row.outcome],
        ),
      ),
      prerequisiteSlotsPerCast: 4,
      learnedSkillScanLimit: 131,
      loggedSelfMismatchCode: '0x0000004a',
      errorTargetBlockedCode: '0x000000a8',
      errorActiveDifferentCode: '0x0000009c',
      errorTargetlessModeCode: '0x0000006b',
      errorPrerequisiteCode: '0x000000aa',
    },
    cooldownSummary: {
      entryLayout: cooldownFixtures.entryLayout,
      helperFixtureCount:
        Object.keys(cooldownFixtures.helpers.class1).length
        + Object.keys(cooldownFixtures.helpers.class3Transform).length,
      class1Start: cooldownFixtures.lifecycle.startCast.model.inserted,
      class3Normalization: Object.fromEntries(
        Object.entries(cooldownFixtures.helpers.class3Transform).map(
          ([key, row]) => [
            key,
            {
              normalizedDurationValue: row.normalizedDurationValue,
              storedValue: row.storedValue,
              signedStoredValue: row.signedStoredValue,
              sentinel: row.sentinel,
            },
          ],
        ),
      ),
      lifecycleOutcomes: Object.fromEntries(
        Object.entries(cooldownFixtures.lifecycle).map(
          ([key, row]) => [
            key,
            {
              cooldownResult:
                row.model.cooldownResult
                ?? row.model.inserted?.cooldownClass
                ?? null,
              removed: row.model.removed,
              packet: row.packet,
            },
          ],
        ),
      ),
      recastOrDownTimeHudMask: '0x00008000',
    },
    castResourceSummary: {
      costFormulaRule: 'trunc((100-clamp(mod,-400,75))*base*fround(0.01))',
      froundFactor: Math.fround(0.01),
      costFixtureResults: Object.fromEntries(
        Object.entries(castResourceFixtures.costFormula).map(
          ([key, row]) => [key, row.cost],
        ),
      ),
      lifecycleOutcomes: Object.fromEntries(
        Object.entries(castResourceFixtures.lifecycle).map(
          ([key, row]) => [
            key,
            {
              outcome: row.outcome,
              mpAfter: row.mpAfter,
              spAfter: row.spAfter,
              itemAfter: row.itemAfter,
              refunded: row.refunded,
            },
          ],
        ),
      ),
      resourceNotifications: Object.fromEntries(
        Object.entries(castResourceFixtures.resourceNotify).map(
          ([key, row]) => [
            key,
            {
              widthBits: row.notificationWidthBits,
              applied: row.applied,
              selfFieldsUpdated: row.selfFieldsUpdated,
              peerMpSpIgnored: row.peerMpSpIgnored,
            },
          ],
        ),
      ),
      mpSpNotificationWidthBits: 16,
      hpNotificationWidthBits: 32,
      postCommitFailuresRefund: false,
    },
    frozenUpstreamSummary: {
      manifestChecks: frozenFacts.manifestChecks,
      E130: frozenFacts.E130,
      E151: frozenFacts.E151,
      E164: frozenFacts.E164,
      E83: frozenFacts.E83,
      offlineAssertionTotal: [
        frozenFacts.E130.assertionCount,
        frozenFacts.E151.assertionCount,
        frozenFacts.E164.assertionCount,
        frozenFacts.E83.checksTotal,
      ].reduce((sum, value) => sum + value, 0),
    },
    currentWebSummary: {
      sourceCount: currentWebAudit.sourceIdentityCount,
      scannedBytes: currentWebAudit.scannedBytes,
      anchorCount: currentWebAudit.anchorCount,
      allAnchorsMatched: currentWebAudit.allAnchorsMatched,
      forbiddenWireTokenSearchTermCount:
        currentWebAudit.protocolTokenAudit.searchTermCount,
      forbiddenWireTokenOccurrences:
        currentWebAudit.protocolTokenAudit.totalOccurrences,
      webFacts: currentWebAudit.webFacts,
      originalVsWebHotbar: currentWebAudit.originalVsWebHotbar,
      boundaryFacts: currentWebAudit.boundaryFacts,
    },
    historicalCorrections: [
      {
        id: 'E190-C01',
        area: 'cast-cost-fround-truncation',
        correction:
          'Cast cost uses fround(0.01), so base 100 with modifier 0 truncates 99.99999776482582 to 99 rather than assuming exact decimal 100.',
      },
      {
        id: 'E190-C02',
        area: 'declared-length-plus-four-framing',
        correction:
          'All 11 constructors copy four bytes beyond PktLen; ActivateCast declares 6 and writes 10 bytes. These are preserved framing anomalies, not normalized live captures.',
      },
      {
        id: 'E190-C03',
        area: 'stabs-padding-and-default-dispatch',
        correction:
          'STABS records explicit inter-field padding, while 0x004f PlayerRecast resolves to default target 0x0045fa32 and has no dedicated client handler.',
      },
      {
        id: 'E190-C04',
        area: 'post-commit-no-refund',
        correction:
          'Normal submission records pending costs without deduction; completion deducts MP/SP and consumes items before later failure-prone helpers, and observed failure paths do not refund.',
      },
      {
        id: 'E190-C05',
        area: 'resource-notification-asymmetry',
        correction:
          'HP notifications use 32-bit fields and may update self or peer, while MP/SP notifications use 16-bit fields and update only when both attacker and target are self.',
      },
      {
        id: 'E190-C06',
        area: 'current-web-static-divergence',
        correction:
          'Current Web uses a 10-slot zero-modifier keymap, JSON combat.skill and optimistic Date.now cooldown state; it rejects binary frames and does not implement original paged hotbar or cooldown classes.',
      },
    ],
    grades: {
      originalBinaryStaticAnchors: 'A',
      syntheticProtocolCooldownResourceModels: 'B-synthetic',
      currentWebSourceStaticAudit: 'A-static-source',
      originalRuntimeParityAndAcceptance: 'C-open',
      overall: 'C',
    },
    gradingPolicy: {
      staticFactsSeparatedFromRuntime: true,
      syntheticVectorsNotCaptures: true,
      runtimeClaim: false,
    },
    closureSummary: {
      binaryAnchorsStaticRecomputed: true,
      hotbarAndSkillGateStaticModelsClosed: true,
      cooldownAndCostStaticModelsClosed: true,
      frozenUpstreamManifestsVerified: true,
      currentWebSourceStaticAuditClosed: true,
      originalHotbarRuntimeClosed: false,
      originalWireFramingAndCaptureClosed: false,
      originalCooldownClockOwnershipClosed: false,
      originalMpSpReconciliationClosed: false,
      originalItemCancellationConcurrencyClosed: false,
      originalSkillExpPresentationClosed: false,
      currentWebParityAndAcceptanceClosed: false,
      runtimeClaim: false,
    },
    outputSet: {
      logicalRoot: OUTPUT_LOGICAL_ROOT,
      files: [...OUTPUT_NAMES],
      contentFiles: [...CONTENT_OUTPUT_NAMES],
      schemas: { ...OUTPUT_SCHEMAS },
      fileCount: OUTPUT_NAMES.length,
      contentFileCount: CONTENT_OUTPUT_NAMES.length,
      reportOutsideOutputSet: true,
    },
    residualSummary: { ...implementationContract.residualSummary },
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

function commonMetadataMatches(document, fileName, artifact) {
  return Boolean(
    document?.schema === OUTPUT_SCHEMAS[fileName]
      && document?.schemaVersion === SCHEMA_VERSION
      && document?.artifact === artifact
      && document?.evidenceId === ROUND.evidenceId
      && sameJson(document?.parentEvidenceIds, ROUND.dependencyEvidenceIds)
      && document?.round === ROUND.round
      && document?.issue === ROUND.issue
      && document?.date === ROUND.date
      && document?.routeKey === ROUND.routeKey
      && sameJson(document?.routeIds, ROUND.routeIds)
      && document?.status === ROUND.status
      && document?.title === ROUND.title
      && document?.generatedAt === GENERATED_AT
      && document?.staticOnly === true
      && document?.runtimeClaim === false
      && typeof document?.purpose === 'string'
      && document.purpose.length > 0,
  );
}

export function verifyArtifactInvariants({
  evidence,
  inputPinsDocument,
  hotbarInputCastContract,
  castCooldownResourceContract,
  implementationContract,
}) {
  const checks = [];
  const check = (assertion, condition, detail = '') => {
    checks.push({
      id: `E190-A${String(checks.length + 1).padStart(3, '0')}`,
      assertion,
      passed: Boolean(condition),
      detail: condition ? '' : String(detail),
    });
  };
  const binaryAnalysis = hotbarInputCastContract?.binaryAnalysis;
  const packetFixtures = hotbarInputCastContract?.packetFixtures;
  const packetsByKey = Object.fromEntries(
    (packetFixtures?.packets ?? []).map((row) => [row.key, row]),
  );
  const hotbarModels = hotbarInputCastContract?.hotbarModels;
  const skillGateModels = hotbarInputCastContract?.skillGateModels;
  const frozenFacts = hotbarInputCastContract?.frozenUpstream;
  const webAudit = hotbarInputCastContract?.currentWebAudit;
  const cooldownModels = castCooldownResourceContract?.cooldownModels;
  const castModels = castCooldownResourceContract?.castResourceModels;
  const residuals = implementationContract?.residuals ?? [];
  const requirements =
    implementationContract?.implementationRequirements ?? [];
  const order = implementationContract?.implementationOrder ?? [];

  check(
    'evidence metadata',
    commonMetadataMatches(evidence, 'evidence.json', 'evidence'),
  );
  check(
    'input-pins metadata',
    commonMetadataMatches(
      inputPinsDocument,
      'input-pins.json',
      'input-pins',
    ),
  );
  check(
    'hotbar-input-cast metadata',
    commonMetadataMatches(
      hotbarInputCastContract,
      'hotbar-input-cast-contract.json',
      'hotbar-input-cast-contract',
    ),
  );
  check(
    'cast-cooldown-resource metadata',
    commonMetadataMatches(
      castCooldownResourceContract,
      'cast-cooldown-resource-contract.json',
      'cast-cooldown-resource-contract',
    ),
  );
  check(
    'implementation metadata',
    commonMetadataMatches(
      implementationContract,
      'implementation-contract.json',
      'implementation-contract',
    ),
  );
  check(
    'report excluded from six-file output set',
    evidence?.report?.path === REPORT_RELATIVE_PATH
      && evidence?.report?.outputSetMember === false
      && implementationContract?.report?.path === REPORT_RELATIVE_PATH
      && implementationContract?.report?.outputSetMember === false
      && evidence?.outputSet?.reportOutsideOutputSet === true,
  );
  check(
    'readonly boundary flags',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY)
      && READONLY_BOUNDARY.verifierStaticOnly === true
      && READONLY_BOUNDARY.runtimeClaim === false
      && READONLY_BOUNDARY.verifierNetworkUsed === false
      && READONLY_BOUNDARY.verifierServiceStartStop === false
      && READONLY_BOUNDARY.verifierDatabaseUsed === false
      && READONLY_BOUNDARY.verifierGuiUsed === false
      && READONLY_BOUNDARY.verifierBrowserUsed === false
      && READONLY_BOUNDARY.verifierClientExecuted === false
      && READONLY_BOUNDARY.verifierServerExecuted === false
      && READONLY_BOUNDARY.verifierBinaryExecuted === false
      && READONLY_BOUNDARY.verifierPacketCaptureUsed === false
      && READONLY_BOUNDARY.verifierSubagentSpawned === false
      && READONLY_BOUNDARY.productCodeModifiedByVerifier === false
      && READONLY_BOUNDARY.sharedIndexesModifiedByVerifier === false
      && READONLY_BOUNDARY.existingEvidenceModifiedByVerifier === false
      && READONLY_BOUNDARY.gitWritePerformedByVerifier === false
      && READONLY_BOUNDARY.originalBinariesReadOnly === true,
  );
  check(
    'input pins exact split 15 and 6',
    inputPinsDocument?.primaryPinCount === 15
      && inputPinsDocument?.primaryPins?.length === 15
      && inputPinsDocument?.currentSourcePinCount === 6
      && inputPinsDocument?.currentSourcePins?.length === 6
      && inputPinsDocument?.totalPinCount === 21,
  );
  check(
    'input pins unique ids and paths',
    new Set(inputPinsDocument?.primaryPins?.map((row) => row.id)).size
      === 15
      && new Set(inputPinsDocument?.primaryPins?.map((row) => row.path)).size
        === 15
      && new Set(
        inputPinsDocument?.currentSourcePins?.map((row) => row.id),
      ).size === 6
      && new Set(
        inputPinsDocument?.currentSourcePins?.map((row) => row.path),
      ).size === 6
      && new Set(
        inputPinsDocument?.primaryPins?.map((row) => row.path),
      ).size
        + new Set(
          inputPinsDocument?.currentSourcePins?.map((row) => row.path),
        ).size === 21,
  );
  check(
    'input pins exact frozen order and digests',
    sameJson(
      inputPinsDocument?.primaryPins?.map((row) => row.path),
      PRIMARY_INPUT_PINS.map((row) => row.path),
    )
      && sameJson(
        inputPinsDocument?.currentSourcePins?.map((row) => row.path),
        CURRENT_SOURCE_PINS.map((row) => row.path),
      )
      && inputPinsDocument?.primaryPinsSha256
        === sha256(stableJson(inputPinsDocument.primaryPins))
      && inputPinsDocument?.currentSourcePinsSha256
        === sha256(stableJson(inputPinsDocument.currentSourcePins)),
  );
  check(
    'input pins all matched and fail closed',
    inputPinsDocument?.allPrimaryPinsMatched === true
      && inputPinsDocument?.allCurrentSourcePinsMatched === true
      && inputPinsDocument?.primaryPins?.every((row) => (
        row.matched === true
          && /^[0-9a-f]{64}$/u.test(row.sha256)
          && row.bytes > 0
          && row.lines > 0
      ))
      && inputPinsDocument?.currentSourcePins?.every((row) => (
        row.matched === true
          && /^[0-9a-f]{64}$/u.test(row.sha256)
          && row.bytes > 0
          && row.lines > 0
      ))
      && sameJson(inputPinsDocument?.matchingRule, {
        bytes: true,
        lines: true,
        sha256: true,
        failClosed: true,
        primaryAndCurrentSourceSeparate: true,
        pathTraversalAllowed: false,
      }),
  );
  check(
    'evidence input summary agrees with pins',
    evidence?.inputSummary?.primaryPinCount === 15
      && evidence?.inputSummary?.currentSourcePinCount === 6
      && evidence?.inputSummary?.totalPinCount === 21
      && evidence?.inputSummary?.primaryPinsSha256
        === inputPinsDocument?.primaryPinsSha256
      && evidence?.inputSummary?.currentSourcePinsSha256
        === inputPinsDocument?.currentSourcePinsSha256
      && evidence?.inputSummary?.pinnedBytes === 11032673,
  );
  check(
    'primary binary identities exact',
    hotbarInputCastContract?.clientBinary?.id === 'client-binary'
      && hotbarInputCastContract.clientBinary.bytes === 4337664
      && hotbarInputCastContract.clientBinary.lines === 19324
      && hotbarInputCastContract.clientBinary.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && hotbarInputCastContract?.zonedBinary?.id === 'zoned-binary'
      && hotbarInputCastContract.zonedBinary.bytes === 3380823
      && hotbarInputCastContract.zonedBinary.lines === 10243
      && hotbarInputCastContract.zonedBinary.sha256
        === '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  check(
    'client PE32 16 spans 6 tables 11 dispatch and 10 calls matched',
    binaryAnalysis?.allMatched === true
      && binaryAnalysis.client.format === 'PE32 little-endian i386'
      && binaryAnalysis.client.imageBase === '0x00400000'
      && binaryAnalysis.client.machine === 0x014c
      && binaryAnalysis.client.optionalMagic === 0x010b
      && binaryAnalysis.client.spanCount === 16
      && binaryAnalysis.client.spans?.length === 16
      && binaryAnalysis.client.spans.every((row) => (
        row.matched === true
          && /^0x[0-9a-f]{8}$/u.test(row.address)
          && /^[0-9a-f]{64}$/u.test(row.sha256)
          && row.sha256 === row.actualSha256
      ))
      && binaryAnalysis.client.dispatchTables?.length === 6
      && binaryAnalysis.client.dispatchTables.every((row) => (
        row.matched === true && row.sha256 === row.actualSha256
      ))
      && binaryAnalysis.client.dispatch?.length === 11
      && binaryAnalysis.client.dispatch.every((row) => row.matched === true)
      && binaryAnalysis.client.calls?.length === 10
      && binaryAnalysis.client.calls.every((row) => row.matched === true)
      && binaryAnalysis.client.spans.find((row) => row.id === 'cooldown_lookup')
        ?.actualSha256
        === '3c2b1184c740d8251a65ad6a2adcfb0c6608d47ae5e787152b8314956384fd10',
  );
  check(
    'zoned ELF32 18 spans 45 calls and 11 constructors matched',
    binaryAnalysis?.zoned?.format === 'ELF32 little-endian ET_EXEC EM_386'
      && binaryAnalysis.zoned.machine === 3
      && binaryAnalysis.zoned.programHeaderCount === 6
      && binaryAnalysis.zoned.spanCount === 18
      && binaryAnalysis.zoned.spans?.length === 18
      && binaryAnalysis.zoned.spans.every((row) => (
        row.matched === true && row.sha256 === row.actualSha256
      ))
      && binaryAnalysis.zoned.calls?.length === 45
      && binaryAnalysis.zoned.calls.every((row) => row.matched === true)
      && binaryAnalysis.zoned.constructors?.length === 11
      && binaryAnalysis.zoned.constructors.every((row) => (
        row.matched === true
          && row.bytes === 141
          && row.callTargets.includes('0x08065150')
          && row.callTargets.includes('0x08067a68')
      )),
  );
  check(
    'dispatch targets default route and shared handlers exact',
    binaryAnalysis?.client?.defaultTarget === '0x0045fa32'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'startCast')
        ?.wrapperCall?.actualTarget === '0x0046bef0'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'castHit')
        ?.wrapperCall?.actualTarget === '0x0046c4a0'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'casterHit')
        ?.wrapperCall?.actualTarget === '0x0046c4a0'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'badCast')
        ?.wrapperCall?.actualTarget === '0x0044abe0'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'castEnd')
        ?.wrapperCall?.actualTarget === '0x0046dba0'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'deactivateCast')
        ?.wrapperCall?.actualTarget === '0x0044d2c0'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'activateCast')
        ?.wrapperCall?.actualTarget === '0x0044d360'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'playerRecast')
        ?.resolvedTarget === '0x0045fa32'
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'playerRecast')
        ?.wrapperCall === null
      && binaryAnalysis.client.dispatch.find((row) => row.key === 'playerRecast')
        ?.defaultResolved === true,
  );
  check(
    'eleven STABS descriptions preserve exact fields and padding',
    sameJson(
      binaryAnalysis?.zoned?.stabs?.map((row) => ({
        name: row.name,
        bytes: row.bytes,
        fields: row.fields.length,
        paddingRanges: row.paddingRanges,
      })),
      [
        { name: 'StartCastMsg', bytes: 18, fields: 5, paddingRanges: [] },
        { name: 'CastHit', bytes: 18, fields: 5, paddingRanges: [] },
        { name: 'CasterHit', bytes: 24, fields: 6, paddingRanges: [] },
        { name: 'BadCast', bytes: 18, fields: 5, paddingRanges: [] },
        { name: 'CastEnd', bytes: 24, fields: 6, paddingRanges: [] },
        { name: 'ActivateCast', bytes: 10, fields: 1, paddingRanges: [] },
        { name: 'DeactivateCast', bytes: 12, fields: 2, paddingRanges: [] },
        {
          name: 'PlayerRecast',
          bytes: 16,
          fields: 2,
          paddingRanges: [{ offset: 10, bytes: 2 }],
        },
        {
          name: 'NotifySkillExp',
          bytes: 28,
          fields: 5,
          paddingRanges: [
            { offset: 14, bytes: 2 },
            { offset: 26, bytes: 2 },
          ],
        },
        {
          name: 'NotifyLevelSkillWarExp',
          bytes: 72,
          fields: 16,
          paddingRanges: [
            { offset: 38, bytes: 2 },
            { offset: 50, bytes: 2 },
            { offset: 58, bytes: 2 },
            { offset: 70, bytes: 2 },
          ],
        },
        {
          name: 'UpdateSkillPointExp',
          bytes: 28,
          fields: 6,
          paddingRanges: [{ offset: 22, bytes: 2 }],
        },
      ],
    )
      && binaryAnalysis.zoned.stabs.every((row) => (
        row.occurrences === 3
          && row.occurrenceOffsets.length === 3
          && row.occurrenceOffsets.every((value) => (
            /^0x[0-9a-f]{8}$/u.test(value)
          ))
      )),
  );
  check(
    'eleven packet fixture bytes exact',
    packetFixtures?.packets?.length === 11
      && sameJson(
        Object.fromEntries(
          packetFixtures.packets.map((row) => [row.key, row.fixtureHex]),
        ),
        {
          startCast: '8cb30e000b00341202014e00030204030c00',
          castHit: '8cb30e000c0034120201030204034e000100',
          casterHit: '8cb3140050003412020103024e0004034433221188776655',
          badCast: '8cb30e000d00341202014e00040304000302',
          castEnd: '8cb3140016013412020103024e0004034433221188776655',
          deactivateCast: '8cb30800b100341265003412',
          activateCast: '8cb30600b20034126500',
          playerRecast: '8cb30c004f0034124e00a5a544332211',
          notifySkillExp:
            '8cb3180031013412443322110112a5a588776655785634124534a5a5',
          notifyLevelSkillWarExp:
            '8cb3440033013412443322115544332266554433776655448877665599887766aa9988770112a5a5bbaa9988ccbbaa994534a5a5ddccbbaa0156a5a5eeddccbbffeeddcc0178a5a5',
          updateSkillPointExp:
            '8cb31800a60034120201011244332211887766553400a5a5eb32a4f8',
        },
      )
      && packetFixtures.packets.every((row) => (
        row.postDeclaredBytes === 4
          && row.postDeclaredHex
            === row.fixtureHex.slice(row.declaredLength * 2)
          && row.decoded.wireLength === row.wireBytes
          && row.decoded.declaredLength === row.declaredLength
      )),
  );
  check(
    'packet framing anomalies and raw client reads exact',
    packetFixtures?.framingSummary?.packetCount === 11
      && packetFixtures.framingSummary.allDeclaredPlusFour === true
      && packetFixtures.framingSummary.fourByteTailCount === 11
      && sameJson(
        packetFixtures.framingSummary.declaredShorterThanHeader,
        ['activateCast'],
      )
      && packetFixtures.framingSummary
        .playerRecastHasNoDedicatedHandler === true
      && packetFixtures.framingSummary.sharedHitHandlers === true
      && packetFixtures.framingSummary.expReadersMissingSpawnId === true
      && packetsByKey.startCast?.declaredLength === 14
      && packetsByKey.startCast?.wireBytes === 18
      && packetsByKey.castEnd?.declaredLength === 20
      && packetsByKey.activateCast?.declaredLength === 6
      && packetsByKey.activateCast?.wireBytes === 10
      && sameJson(
        packetsByKey.startCast?.rawReads?.reads?.map((row) => ({
          label: row.label,
          offset: row.offset,
          postDeclared: row.postDeclared,
          value: row.value,
        })),
        [
          {
            label: 'SpellId',
            offset: '0x000a',
            postDeclared: false,
            value: 78,
          },
          {
            label: 'CastTime',
            offset: '0x0010',
            postDeclared: true,
            value: 12,
          },
        ],
      )
      && sameJson(
        packetsByKey.castEnd?.rawReads?.reads?.map((row) => ({
          label: row.label,
          offset: row.offset,
          postDeclared: row.postDeclared,
        })),
        [
          { label: 'SpellId', offset: '0x000c', postDeclared: false },
          { label: 'RecastTime', offset: '0x0010', postDeclared: false },
          { label: 'DownTime', offset: '0x0014', postDeclared: true },
        ],
      )
      && packetFixtures.builderFixtures.castRequest.wireHex
        === frozenFacts.E130.clientCastFixtureWireHex
      && packetFixtures.builderFixtures.selectTarget.wireHex
        === frozenFacts.E130.clientSelectFixtureWireHex
      && packetFixtures.builderFixtures.castRequestNullTransport.wireHex
        === '8cb308000780000001024e00',
  );
  check(
    'hotbar 100-slot 10-page layout and digit matrix exact',
    sameJson(
      Object.fromEntries(
        Object.entries(hotbarModels?.layout ?? {}).filter(
          ([key]) => key !== 'digitMatrix',
        ),
      ),
      {
        activeSlotCount: 100,
        provisionedSlotCount: 101,
        pageCount: 10,
        slotsPerPage: 10,
        keyOrder: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        digitToSlotInPage: {
          0: 0,
          1: 1,
          2: 2,
          3: 3,
          4: 4,
          5: 5,
          6: 6,
          7: 7,
          8: 8,
          9: 9,
        },
        kindArrayBytesPerEntry: 2,
        dataArrayBytesPerEntry: 4,
        gatheringStride: 8,
        stringStride: 129,
        pageStringStride: 1290,
      },
    )
      && sameJson(
        Object.fromEntries(
          Object.entries(hotbarModels?.layout?.digitMatrix ?? {}).map(
            ([key, row]) => [key, [row.outcome, row.page, row.slot]],
          ),
        ),
        {
          shiftPage5: ['shift-page-set', 5, null],
          shiftSamePage: ['shift-page-set', 5, null],
          shiftMissingUi: ['shift-noop', 2, null],
          ctrlWrap3: ['activate-slot', 4, 47],
          ctrlNoWrap9: ['activate-slot', 9, 91],
          ctrlWrap9: ['activate-slot', 0, 1],
          ctrlMissingUi: ['activate-slot', 0, 4],
          plainCurrent6: ['activate-slot', 6, 64],
          plainMissingUi: ['activate-slot', 0, 8],
        },
      ),
  );
  check(
    'hotbar wrappers refresh and incoming slot boundary exact',
    sameJson(
      Object.fromEntries(
        Object.entries(hotbarModels?.pageWrappers ?? {}).map(
          ([key, row]) => [
            key,
            [row.changed, row.page, row.flipFlag, row.refreshCalled],
          ],
        ),
      ),
      {
        up0: [true, 1, 1, true],
        up9: [true, 0, 1, true],
        upBlockedWrap: [false, 2, 0, false],
        upBlockedFlip: [false, 2, 1, false],
        down0: [true, 9, 0, true],
        downBlockedWrap: [false, 2, 1, false],
        downBlockedFlip: [false, 2, 0, false],
      },
    )
      && sameJson(
        hotbarModels?.refresh?.page3Wrap?.slots,
        Array.from({ length: 20 }, (_, index) => index + 30),
      )
      && sameJson(
        hotbarModels?.refresh?.page9Wrap?.pages,
        [9, 0],
      )
      && hotbarModels?.incomingBoundary?.activeSlot100?.accepted === true
      && hotbarModels.incomingBoundary.activeSlot100.withinActiveRange === false
      && hotbarModels.incomingBoundary.activeSlot100.withinProvisionedArray === true
      && hotbarModels.incomingBoundary.outOfBoundsSlot101?.accepted === false
      && hotbarModels.incomingBoundary.outOfBoundsSlot101
        .uncheckedOutOfBoundsWrite === true
      && hotbarModels.incomingBoundary.provisionedSlots === 101
      && hotbarModels.incomingBoundary.activeSlots === 100,
  );
  check(
    'skill gate ordering errors and 131-entry prerequisite boundary exact',
    Object.keys(skillGateModels ?? {}).length === 19
      && skillGateModels.selfMismatch.outcome === 'logged-self-id-mismatch'
      && skillGateModels.selfMismatch.logCode === 0x4a
      && skillGateModels.blockedMask.outcome === 'silent-blocked-mask'
      && skillGateModels.blockedMaskUnrelatedBit.outcome === 'success-send-8007'
      && skillGateModels.specialFirst.outcome === 'special-range-ui-return'
      && skillGateModels.specialLast.outcome === 'special-range-ui-return'
      && skillGateModels.beforeSpecialNormal.outcome === 'success-send-8007'
      && skillGateModels.notFound.outcome === 'silent-skill-not-found'
      && skillGateModels.targetBlocked.outcome === 'error-target-blocked'
      && skillGateModels.targetBlocked.errorCode === 0xa8
      && skillGateModels.activeSame.outcome === 'silent-active-same-skill'
      && skillGateModels.activeDifferent.outcome
        === 'error-active-different-skill'
      && skillGateModels.activeDifferent.errorCode === 0x9c
      && skillGateModels.cooldownSilent.outcome === 'silent-cooldown'
      && skillGateModels.targetlessMode4.errorCode === 0x6b
      && skillGateModels.targetlessMode5.errorCode === 0x6b
      && skillGateModels.targetlessMode3.outcome === 'success-send-8007'
      && skillGateModels.prereqLow.outcome === 'error-prerequisite'
      && skillGateModels.prereqLow.errorCode === 0xaa
      && skillGateModels.prereqBoundaryEqual.outcome === 'success-send-8007'
      && skillGateModels.prereqScan130.outcome === 'success-send-8007'
      && skillGateModels.prereqScan130.prerequisiteChecks[0].scanned === 131
      && skillGateModels.prereqScanBeyond131.outcome === 'error-prerequisite'
      && skillGateModels.prereqScanBeyond131.prerequisiteChecks[0].scanned
        === 131
      && skillGateModels.prereqSignedNegative.outcome === 'success-send-8007'
      && skillGateModels.prereqSignedNegative.prerequisiteChecks[0].passed
        === true,
  );
  check(
    'cooldown entry helper insert lookup remove and class-3 transform exact',
    sameJson(cooldownModels?.entryLayout, {
      bytes: 12,
      fields: [
        { name: 'class', offset: 0, width: 4 },
        { name: 'id', offset: 4, width: 4 },
        { name: 'expiryOrValue', offset: 8, width: 4 },
      ],
    })
      && sameJson(
        cooldownModels?.helpers?.class1?.inserted?.slots,
        [{ cooldownClass: 1, key: 78, value: 2200 }],
      )
      && cooldownModels.helpers.class1.lookup.found === true
      && cooldownModels.helpers.class1.lookup.cooldownResult === 1
      && cooldownModels.helpers.class1.removed.changed === true
      && sameJson(
        cooldownModels.helpers.class1.refill.slots,
        [{ cooldownClass: 2, key: 91, value: 0xffffffff }],
      )
      && sameJson(
        Object.fromEntries(
          Object.entries(cooldownModels?.helpers?.class3Transform ?? {}).map(
            ([key, row]) => [
              key,
              [row.normalizedDurationValue, row.storedValue, row.sentinel],
            ],
          ),
        ),
        {
          value20: [20, 3000, false],
          value21: [1, 1100, false],
          value25: [5, 1500, false],
          value33: [13, 2300, false],
          sentinel: [0xffffffff, 0xffffffff, true],
        },
      )
      && cooldownModels.helpers.class3Transform.sentinel.signedStoredValue
        === -1
      && cooldownModels.helpers.class3Transform.sentinel.trace.includes(
        'class3:no-adjustment',
      ),
  );
  check(
    'cooldown packet lifecycles start end deactivate and activate exact',
    cooldownModels?.lifecycle?.startCast?.model?.inserted?.value === 3400
      && cooldownModels.lifecycle.startCast.model.inserted.cooldownClass === 1
      && cooldownModels.lifecycle.startCast.model.effectiveDurationMs === 2400
      && cooldownModels.lifecycle.castEndRecastDown.model.removed === true
      && cooldownModels.lifecycle.castEndRecastDown.model.recastInserted
        === true
      && cooldownModels.lifecycle.castEndRecastDown.model
        .cooldownResult === 2
      && cooldownModels.lifecycle.castEndRecastDown.model.sentinelStored
        === true
      && cooldownModels.lifecycle.castEndRecastDown.model.hudAfter
        === '0x00008000'
      && cooldownModels.lifecycle.castEndNoRecastNoDown.model.recastInserted
        === false
      && cooldownModels.lifecycle.castEndNoRecastNoDown.model.state.count
        === 1
      && sameJson(
        cooldownModels.lifecycle.castEndNoRecastNoDown.model.state.slots,
        [{ cooldownClass: 0, key: 0, value: 0 }],
      )
      && cooldownModels.lifecycle.castEndNoRecastNoDown.model.hudAfter
        === '0x00000000'
      && cooldownModels.lifecycle.deactivateRecast.model.insertClass2
        === true
      && cooldownModels.lifecycle.deactivateRecast.model.sentinelStored
        === true
      && cooldownModels.lifecycle.deactivateNoTime.model.insertClass2
        === false
      && cooldownModels.lifecycle.deactivateNoTime.model.state.count === 1
      && cooldownModels.lifecycle.activateRemovalOnly.model.removed === true
      && cooldownModels.lifecycle.activateRemovalOnly.model.inserted === false
      && cooldownModels.lifecycle.activateRemovalOnly.model.priorLookup
        .cooldownResult === 2
      && cooldownModels.lifecycle.activateRemovalOnly.model.state.count === 2
      && sameJson(
        cooldownModels.lifecycle.activateRemovalOnly.model.state.slots,
        [
          { cooldownClass: 1, key: 78, value: 3400 },
          { cooldownClass: 0, key: 0, value: 0 },
        ],
      ),
  );
  check(
    'cast cost fround-truncation fixtures exact',
    sameJson(
      Object.fromEntries(
        Object.entries(castModels?.costFormula ?? {}).map(
          ([key, row]) => [key, row.cost],
        ),
      ),
      {
        neutralBase100: 99,
        maxModifierBase100: 24,
        clampedHighBase100: 24,
        minModifierBase100: 499,
        clampedLowBase100: 499,
        base1Modifier0: 0,
      },
    )
      && castModels.costFormula.neutralBase100.factor
        === Math.fround(0.01)
      && castModels.costFormula.clampedHighBase100.modifierClamped === 75
      && castModels.costFormula.clampedLowBase100.modifierClamped === -400,
  );
  check(
    'cast lifecycle pending commit no-refund component and item order exact',
    castModels?.lifecycle?.normalPendingBeforeDue?.outcome
        === 'pending-before-completion'
      && castModels.lifecycle.normalPendingBeforeDue.mpAfter === 100
      && castModels.lifecycle.normalPendingBeforeDue.resourcesDeducted
        === false
      && castModels.lifecycle.normalCompletedMpAndSp.outcome === 'completed'
      && castModels.lifecycle.normalCompletedMpAndSp.mpAfter === 75
      && castModels.lifecycle.normalCompletedMpAndSp.spAfter === 90
      && castModels.lifecycle.normalCompletedMpOnly.spAfter === 100
      && castModels.lifecycle.insufficientMp.outcome
        === 'rejected-before-commit'
      && castModels.lifecycle.insufficientSp.outcome
        === 'rejected-before-commit'
      && castModels.lifecycle.componentHelperZero.outcome
        === 'component-helper-zero-silent-return'
      && castModels.lifecycle.componentHelperZero.mpAfter === 100
      && castModels.lifecycle.componentCompleted.outcome === 'completed'
      && castModels.lifecycle.componentCompleted.effects.includes(
        'call:make_cast_0x080a16c8:ok',
      )
      && castModels.lifecycle.componentCompleted.effects.includes(
        'call:add_cast_0x080a1858:ok',
      )
      && castModels.lifecycle.componentCompleted.effects.includes(
        'call:spawn_cast_msg_0x080a5308',
      )
      && castModels.lifecycle.componentEventFailureNoRefund.outcome
        === 'post-commit-dispatch-failure-no-refund'
      && castModels.lifecycle.componentEventFailureNoRefund.mpAfter === 75
      && castModels.lifecycle.itemMakeCastFailureNoSideEffects.outcome
        === 'bad-art-before-resource-commit'
      && castModels.lifecycle.itemMakeCastFailureNoSideEffects.itemAfter === 1
      && castModels.lifecycle.itemAddCastFailureNoSideEffects.itemAfter === 1
      && castModels.lifecycle.itemCompletedConsumesAfterResources.itemAfter
        === 0
      && castModels.lifecycle.itemCompletedConsumesAfterResources.itemConsumed
        === true
      && castModels.lifecycle.bulletMakeFailureNoRefund.refunded === false
      && castModels.lifecycle.bulletMakeFailureNoRefund.itemAfter === 0
      && castModels.lifecycle.bulletAddFailureNoRefund.refunded === false
      && castModels.lifecycle.eventFailureNoRefund.refunded === false
      && castModels.lifecycle.targetUnresolvedNoRefund.refunded === false
      && Object.values(castModels.lifecycle).every((row) => (
        row.refunded === false
      )),
  );
  check(
    'resource notifications preserve HP u32 self/peer vs MP/SP u16 self-only asymmetry',
    sameJson(
      Object.fromEntries(
        Object.entries(castModels?.resourceNotify ?? {}).map(
          ([key, row]) => [
            key,
            [
              row.notificationWidthBits,
              row.applied,
              row.selfFieldsUpdated,
              row.peerSpawnFieldsUpdated,
              row.peerMpSpIgnored,
            ],
          ],
        ),
      ),
      {
        hpSelf: [32, true, true, false, false],
        hpPeer: [32, true, false, true, false],
        mpSelf: [16, true, true, false, false],
        mpPeer: [16, false, false, false, true],
        spSelf: [16, true, true, false, false],
        spPeer: [16, false, false, false, true],
      },
    )
      && castModels.resourceNotify.hpPeer.reason === null
      && castModels.resourceNotify.mpPeer.reason === 'mp-sp-self-only'
      && castModels.resourceNotify.spPeer.reason === 'mp-sp-self-only',
  );
  check(
    'three frozen upstream manifests bind nine content files',
    frozenFacts?.manifestChecks?.length === 3
      && sameJson(
        frozenFacts.manifestChecks.map((row) => row.id),
        ['E130', 'E151', 'E164'],
      )
      && frozenFacts.manifestChecks.every((row) => (
        row.manifestMatched === true
          && row.selfExcluded === true
          && row.expectedSetMatched === true
          && row.checkedContentFiles === 3
          && row.matchedContentFiles === 3
          && row.files.every((fileRow) => fileRow.matched === true)
      )),
  );
  check(
    'frozen E130 E151 E164 E83 counts identities and open residual authorities exact',
    frozenFacts?.E130?.hotbarActiveSlots === 100
      && frozenFacts.E130.hotbarProvisionedSlots === 101
      && frozenFacts.E130.digitFixtureCount === 9
      && frozenFacts.E130.skillGateFixtureCount === 15
      && frozenFacts.E130.prerequisiteFixtureCount === 5
      && frozenFacts.E130.clientSpanChecks.every((row) => row.matched)
      && frozenFacts.E130.assertionCount === 228
      && sameJson(
        frozenFacts.E130.residualIds,
        Array.from(
          { length: 9 },
          (_, index) => `E130-R${String(index + 1).padStart(2, '0')}`,
        ),
      )
      && frozenFacts.E151.frameCount === 8
      && frozenFacts.E151.exactPacketHexCount === 9
      && frozenFacts.E151.dispatchMappingCount === 8
      && frozenFacts.E151.anchorCount === 89
      && frozenFacts.E151.tableCount === 7
      && frozenFacts.E151.assertionCount === 318
      && frozenFacts.E151.failedAssertions === 0
      && frozenFacts.E151.residualCount === 10
      && frozenFacts.E164.functionCount === 47
      && frozenFacts.E164.opcodeDispatchCount === 3
      && frozenFacts.E164.assertionCount === 670
      && frozenFacts.E164.failedAssertions === 0
      && frozenFacts.E164.residualCount === 8
      && frozenFacts.E164.spanChecks.every((row) => row.matched)
      && frozenFacts.E83.checksTotal === 223
      && frozenFacts.E83.checksPassed === 223
      && frozenFacts.E83.checksFailed === 0
      && frozenFacts.E83.protocolCount === 8
      && frozenFacts.E83.functionCount === 50
      && frozenFacts.E83.residualCount === 6
      && sameJson(
        frozenFacts.E83.residualIds,
        ['C1', 'C2', 'C3', 'C4', 'C5', 'D1'],
      ),
  );
  check(
    'six Web source pins 39 anchors and 511778 bytes matched',
    webAudit?.sourceIdentityCount === 6
      && webAudit.scannedBytes === 511778
      && webAudit.anchorCount === 39
      && webAudit.anchors?.length === 39
      && new Set(webAudit.anchors.map((row) => row.id)).size === 39
      && webAudit.allAnchorsMatched === true
      && webAudit.anchors.every((row) => (
        row.matched === true
          && row.occurrences >= 1
          && Number.isInteger(row.line)
          && row.line > 0
          && CURRENT_SOURCE_PINS.some((pinRow) => pinRow.id === row.pinId)
          && row.path === INPUT_PINS.find(
            (pinRow) => pinRow.id === row.pinId,
          ).path
      )),
  );
  check(
    '25 forbidden original protocol tokens absent from current Web',
    webAudit?.protocolTokenAudit?.searchTermCount === 25
      && webAudit.protocolTokenAudit.forbiddenWireTokens?.length === 25
      && webAudit.protocolTokenAudit.occurrences?.length === 25
      && webAudit.protocolTokenAudit.occurrences.every((row) => (
        row.occurrences === 0
          && row.matched === true
          && sameJson(row.occurrencesBySource, {})
      ))
      && webAudit.protocolTokenAudit.totalOccurrences === 0
      && webAudit.protocolTokenAudit
        .currentWebEmitsOriginalBinaryProtocol === false,
  );
  check(
    'current Web facts and original-vs-Web hotbar gap exact',
    sameJson(webAudit?.webFacts, {
      inputKeymap: {
        hotbarSlotCount: 10,
        digitKeysOnly: true,
        requiresZeroModifier: true,
        physicalBindingsUnverified: true,
        originalPagesImplemented: false,
        originalShiftPageDirectSetterImplemented: false,
        originalCtrlWrapPageIncrementImplemented: false,
      },
      skillUi: {
        actionBarExplicitRuntimeAndEffectOnly: true,
        actionBarLimitDefault: 5,
        originalHotbarSentinelKindsImplemented: false,
      },
      gameApp: {
        actionBarSlotCount: 10,
        basicSlot: 0,
        learnedSkillLimit: 9,
        sendsJsonCombatSkill: true,
        setsOptimisticLocalCooldown: true,
        basicAttackCooldownMinimumMs: 300,
        basicAttackCooldownDefaultMs: 800,
      },
      gameplayState: {
        usesClientDateNow: true,
        cooldownSnapshotCap: 256,
        cooldownHorizonMs: 86400000,
        optimisticReconciliation: true,
        originalGetTickCountSemanticsImplemented: false,
      },
      resourceFeedback: {
        hpSelfOrPeer: true,
        mpSpSelfOnly: true,
        originalWireOpcodesImplemented: false,
      },
      realtime: {
        binaryFramesRejected: true,
        jsonCombatSkillType: true,
        pendingCommitAtCompletion: true,
        originalOpcodesImplemented: false,
        originalCooldownClassesImplemented: false,
        originalDownTimeHudBitImplemented: false,
        originalWireFeedbackImplemented: false,
      },
    })
      && sameJson(webAudit?.originalVsWebHotbar, {
        originalActiveSlots: 100,
        webSlotCount: 10,
        originalPages: 10,
        webPages: 1,
        originalKeyOrder: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        webKeyOrder: [
          'Digit1',
          'Digit2',
          'Digit3',
          'Digit4',
          'Digit5',
          'Digit6',
          'Digit7',
          'Digit8',
          'Digit9',
          'Digit0',
        ],
        originalShiftPageSetterPresent: true,
        webShiftPageSetterPresent: false,
        originalCtrlPageWrapPresent: true,
        webCtrlPageWrapPresent: false,
        originalNetworkSlotSentinelsPresent: true,
        webNetworkSlotSentinelsPresent: false,
      }),
  );
  check(
    'current Web boundary facts exact',
    sameJson(webAudit?.boundaryFacts, {
      currentWebUsesJsonEnvelope: true,
      currentWebRejectsBinaryFrames: true,
      currentWebImplementsOriginalHotbar: false,
      currentWebImplementsOriginalCastOpcodes: false,
      currentWebImplementsOriginalCooldownClasses: false,
      currentWebImplementsOriginalDownTimeHudBit: false,
      currentWebImplementsOriginalSkillGrowthFrames: false,
      currentWebResourceReducerMatchesHpMpSpBoundary: true,
    }),
  );
  check(
    'eight residuals open not accepted runtime-closed zero',
    implementationContract?.residualSummary?.total === 8
      && implementationContract.residualSummary.open === 8
      && implementationContract.residualSummary.closed === 0
      && implementationContract.residualSummary.runtimeClosedCount === 0
      && implementationContract.residualSummary.acceptanceStatus
        === 'not-accepted'
      && residuals.length === 8
      && residuals.every((row, index) => (
        row.id === `E190-R${String(index + 1).padStart(2, '0')}`
          && row.requirementId
            === `E190-I${String(index + 1).padStart(2, '0')}`
          && row.status === 'open'
          && row.grade === 'C-open'
          && row.evidenceGrade === 'C'
          && row.runtimeClosed === false
          && row.acceptanceStatus === 'not-accepted'
          && row.relatedResidualIds.length > 0
      )),
  );
  check(
    'eight implementation requirements one-to-one and open',
    requirements.length === 8
      && requirements.every((row, index) => (
        row.id === `E190-I${String(index + 1).padStart(2, '0')}`
          && row.residualId
            === `E190-R${String(index + 1).padStart(2, '0')}`
          && row.status === 'open-needs-original-runtime-evidence'
          && row.owner === 'unassigned'
          && row.requirement.length > 50
          && row.acceptanceEvidence.length === 3
      )),
  );
  check(
    'four dependency stages contain all eight requirements exactly once',
    order.length === 4
      && sameJson(order.map((row) => row.order), [1, 2, 3, 4])
      && order.flatMap((row) => row.requirementIds).length === 8
      && sameJson(
        [...order.flatMap((row) => row.requirementIds)].sort(),
        requirements.map((row) => row.id).sort(),
      ),
  );
  check(
    'six prohibited claims and six acceptance commands exact',
    implementationContract?.prohibitedClaims?.length === 6
      && sameJson(
        implementationContract.prohibitedClaims.map((row) => row.id),
        [
          'E190-P01',
          'E190-P02',
          'E190-P03',
          'E190-P04',
          'E190-P05',
          'E190-P06',
        ],
      )
      && implementationContract.prohibitedClaims.every((row) => (
        row.prohibited === true && row.claim.length > 30
      ))
      && sameJson(
        implementationContract?.acceptanceCommands,
        [...E190_ACCEPTANCE_COMMANDS],
      )
      && E190_ACCEPTANCE_COMMANDS.length === 6,
  );
  check(
    'six historical corrections cover cost framing padding refund resource and Web boundaries',
    evidence?.historicalCorrections?.length === 6
      && sameJson(
        evidence.historicalCorrections.map((row) => row.id),
        [
          'E190-C01',
          'E190-C02',
          'E190-C03',
          'E190-C04',
          'E190-C05',
          'E190-C06',
        ],
      )
      && evidence.historicalCorrections[0].correction.includes('99.999')
      && evidence.historicalCorrections[1].correction.includes('ActivateCast')
      && evidence.historicalCorrections[4].correction.includes('16-bit'),
  );
  check(
    'evidence grades and grading policy preserve static/B/Web/open-C separation',
    sameJson(evidence?.grades, {
      originalBinaryStaticAnchors: 'A',
      syntheticProtocolCooldownResourceModels: 'B-synthetic',
      currentWebSourceStaticAudit: 'A-static-source',
      originalRuntimeParityAndAcceptance: 'C-open',
      overall: 'C',
    })
      && evidence?.gradingPolicy?.runtimeClaim === false
      && evidence.gradingPolicy.staticFactsSeparatedFromRuntime === true
      && evidence.gradingPolicy.syntheticVectorsNotCaptures === true,
  );
  check(
    'closure summary closes static work and leaves all runtime gates open',
    evidence?.closureSummary?.binaryAnchorsStaticRecomputed === true
      && evidence.closureSummary.hotbarAndSkillGateStaticModelsClosed === true
      && evidence.closureSummary.cooldownAndCostStaticModelsClosed === true
      && evidence.closureSummary.frozenUpstreamManifestsVerified === true
      && evidence.closureSummary.currentWebSourceStaticAuditClosed === true
      && evidence.closureSummary.originalHotbarRuntimeClosed === false
      && evidence.closureSummary.originalWireFramingAndCaptureClosed === false
      && evidence.closureSummary.originalCooldownClockOwnershipClosed === false
      && evidence.closureSummary.originalMpSpReconciliationClosed === false
      && evidence.closureSummary.originalItemCancellationConcurrencyClosed
        === false
      && evidence.closureSummary.originalSkillExpPresentationClosed === false
      && evidence.closureSummary.currentWebParityAndAcceptanceClosed === false,
  );
  check(
    'cross-document totals exact',
    sameJson(evidence?.totals, {
      primaryInputPins: 15,
      currentSourcePins: 6,
      totalInputPins: 21,
      clientSpans: 16,
      clientDispatchTables: 6,
      clientDispatchEntries: 11,
      clientCalls: 10,
      serverSpans: 18,
      serverCalls: 45,
      packetConstructors: 11,
      stabsStructures: 11,
      packetFixtures: 11,
      declaredPlusFourPackets: 11,
      hotbarDigitFixtures: 9,
      hotbarPageWrapperFixtures: 7,
      hotbarRefreshFixtures: 3,
      skillGateFixtures: 19,
      cooldownLifecycleFixtures: 6,
      castCostFixtures: 6,
      castLifecycleFixtures: 15,
      resourceNotificationFixtures: 6,
      frozenManifestChecks: 3,
      frozenManifestContentFiles: 9,
      sourceAnchors: 39,
      currentSourceBytes: 511778,
      protocolTokenSearchTerms: 25,
      openResiduals: 8,
      implementationRequirements: 8,
      prohibitedClaims: 6,
      pinnedBytes: 11032673,
    }),
  );
  check(
    'output set exact six schemas and report outside',
    evidence?.outputSet?.logicalRoot === OUTPUT_LOGICAL_ROOT
      && sameJson(evidence.outputSet.files, OUTPUT_NAMES)
      && sameJson(
        evidence.outputSet.contentFiles,
        CONTENT_OUTPUT_NAMES,
      )
      && sameJson(evidence.outputSet.schemas, OUTPUT_SCHEMAS)
      && evidence.outputSet.fileCount === 6
      && evidence.outputSet.contentFileCount === 5
      && evidence.outputSet.reportOutsideOutputSet === true
      && !evidence.outputSet.files.includes(REPORT_RELATIVE_PATH),
  );
  check(
    'artifact base static-only across all content documents',
    [
      evidence,
      inputPinsDocument,
      hotbarInputCastContract,
      castCooldownResourceContract,
      implementationContract,
    ].every((document) => (
      document?.staticOnly === true && document?.runtimeClaim === false
    )),
  );
  check(
    'implementation static state and frozen authority mapping exact',
    sameJson(implementationContract?.staticState, {
      primaryInputPinsVerified: 15,
      currentSourcePinsVerified: 6,
      totalInputPinsVerified: 21,
      peSpansRecomputed: 16,
      peDispatchTablesRecomputed: 6,
      peDispatchEntriesRecomputed: 11,
      peCallsRecomputed: 10,
      elfSpansRecomputed: 18,
      elfCallsRecomputed: 45,
      packetConstructorsRecomputed: 11,
      stabsStructuresRecomputed: 11,
      packetFixturesRecomputed: 11,
      declaredPlusFourPackets: 11,
      cooldownHelperFixturesRecomputed: 10,
      cooldownLifecycleFixturesRecomputed: 6,
      castCostFixturesRecomputed: 6,
      castLifecycleFixturesRecomputed: 15,
      resourceNotificationFixturesRecomputed: 6,
      frozenManifestChecksPassed: 3,
      frozenManifestContentFilesMatched: 9,
      frozenOfflineAssertionsPassed: 1439,
      currentSourcePinsAudited: 6,
      currentSourceAnchorsMatched: 39,
      forbiddenWireTokenSearchTerms: 25,
      forbiddenWireTokensFound: 0,
      currentWebOriginalWireImplemented: false,
      currentWebJsonEnvelopeImplemented: true,
      originalClientExecuted: false,
      originalServerExecuted: false,
      originalBinaryExecuted: false,
      browserExecuted: false,
      packetCaptureExecuted: false,
    })
      && sameJson(
        implementationContract?.currentWebBoundary?.boundaryFacts,
        webAudit.boundaryFacts,
      )
      && implementationContract.frozenAuthorityMapping.E130.residualCount
        === 9
      && implementationContract.frozenAuthorityMapping.E151.residualCount
        === 10
      && implementationContract.frozenAuthorityMapping.E164.residualCount
        === 8
      && implementationContract.frozenAuthorityMapping.E83.residualCount
        === 6,
  );

  const failed = checks.filter((row) => !row.passed);
  if (failed.length > 0) {
    throw new E190Error(
      'artifact-invariant-failed',
      JSON.stringify(failed),
    );
  }
  const uniqueIds = new Set(checks.map((row) => row.id)).size;
  requireCondition(
    uniqueIds === checks.length,
    'artifact-invariant-duplicate-id',
    `${uniqueIds}/${checks.length}`,
  );
  return {
    assertions: {
      total: checks.length,
      passed: checks.length,
      failed: 0,
      uniqueIds,
    },
    results: checks,
  };
}

export function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath.replaceAll('\\', '/'),
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({
  files,
  invariants,
  totals,
  inputPinsDocument,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the five non-manifest E190 content artifacts by byte length, physical line count and SHA-256, record invariant identities and input digests, and exclude the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    inputPinCount: inputPinsDocument.totalPinCount,
    primaryInputPinCount: inputPinsDocument.primaryPinCount,
    inputPinsSha256: inputPinsDocument.primaryPinsSha256,
    currentSourcePinCount: inputPinsDocument.currentSourcePinCount,
    currentSourcePinsSha256:
      inputPinsDocument.currentSourcePinsSha256,
    assertionIds: invariants.results.map((row) => row.id),
    assertions: invariants.assertions,
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function verifyManifestDocument(
  manifestDocument,
  contentDocuments,
  invariants,
  totals = null,
  inputPinsDocument = null,
) {
  const mismatches = [];
  const check = (id, condition, detail = '') => {
    if (!condition) mismatches.push({ id, detail });
  };
  check(
    'manifest-metadata',
    manifestDocument?.schema === OUTPUT_SCHEMAS['manifest.json']
      && manifestDocument?.schemaVersion === SCHEMA_VERSION
      && manifestDocument?.artifact === 'manifest'
      && manifestDocument?.evidenceId === ROUND.evidenceId
      && sameJson(manifestDocument?.parentEvidenceIds, ROUND.dependencyEvidenceIds)
      && manifestDocument?.round === ROUND.round
      && manifestDocument?.issue === ROUND.issue
      && manifestDocument?.date === ROUND.date
      && manifestDocument?.routeKey === ROUND.routeKey
      && sameJson(manifestDocument?.routeIds, ROUND.routeIds)
      && manifestDocument?.status === ROUND.status
      && manifestDocument?.title === ROUND.title
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false
      && typeof manifestDocument?.purpose === 'string'
      && manifestDocument.purpose.length > 0,
  );
  check(
    'manifest-exact-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256'
      && manifestDocument?.report?.path === REPORT_RELATIVE_PATH
      && manifestDocument?.report?.outputSetMember === false,
  );
  const files = manifestDocument?.files ?? {};
  check(
    'manifest-self-exclusion',
    sameJson(Object.keys(files).sort(), [...CONTENT_OUTPUT_NAMES].sort())
      && files['manifest.json'] === undefined,
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    let expected;
    try {
      const text = stableJson(document);
      const buffer = Buffer.from(text, 'utf8');
      expected = {
        kind: 'content-json',
        bytes: buffer.length,
        lines: lineCount(text),
        sha256: sha256(buffer),
      };
    } catch {
      expected = null;
    }
    check(
      `manifest-file-${name}`,
      expected !== null && sameJson(files[name], expected),
    );
  }
  const pinsDocument =
    inputPinsDocument ?? contentDocuments?.['input-pins.json'];
  check(
    'manifest-input-pins',
    pinsDocument?.primaryPinCount === PRIMARY_INPUT_PINS.length
      && pinsDocument.primaryPins?.length === PRIMARY_INPUT_PINS.length
      && pinsDocument?.currentSourcePinCount === CURRENT_SOURCE_PINS.length
      && pinsDocument.currentSourcePins?.length === CURRENT_SOURCE_PINS.length
      && pinsDocument?.totalPinCount === INPUT_PINS.length
      && manifestDocument?.inputPinCount === INPUT_PINS.length
      && manifestDocument?.primaryInputPinCount === PRIMARY_INPUT_PINS.length
      && manifestDocument?.currentSourcePinCount
        === CURRENT_SOURCE_PINS.length
      && manifestDocument?.inputPinsSha256
        === sha256(stableJson(pinsDocument?.primaryPins))
      && manifestDocument?.currentSourcePinsSha256
        === sha256(stableJson(pinsDocument?.currentSourcePins)),
  );
  check(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions)
      && sameJson(
        manifestDocument?.assertionIds,
        invariants?.results?.map((row) => row.id),
      )
      && manifestDocument?.assertions?.total === invariants?.results?.length
      && manifestDocument?.assertions?.uniqueIds
        === manifestDocument?.assertions?.total
      && manifestDocument?.assertions?.failed === 0
      && manifestDocument?.assertions?.passed
        === manifestDocument?.assertions?.total,
  );
  const expectedTotals =
    totals ?? contentDocuments?.['evidence.json']?.totals;
  check(
    'manifest-totals',
    sameJson(manifestDocument?.totals, expectedTotals),
  );
  if (mismatches.length > 0) {
    throw new E190Error('manifest-mismatch', JSON.stringify(mismatches));
  }
  return {
    matched: true,
    contentFileCount: CONTENT_OUTPUT_NAMES.length,
    assertionCount: manifestDocument.assertions.total,
    inputPinCount: manifestDocument.inputPinCount,
    primaryInputPinCount: manifestDocument.primaryInputPinCount,
    currentSourcePinCount: manifestDocument.currentSourcePinCount,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const binaryAnalysis = analyzeBinaries({ pinned });
  const hotbarModels = modelHotbarFixtures();
  const skillGateModels = modelSkillGateFixtures();
  const packetFixtures = buildPacketFixtures(binaryAnalysis);
  const cooldownFixtures = buildCooldownFixtures(packetFixtures);
  const castResourceFixtures = buildCastResourceFixtures();
  const frozenUpstream = collectFrozenUpstream({ pinned });
  const currentWebAudit = analyzeCurrentWebSources({ pinned });
  const inputPinsDocument = buildInputPinsDocument({ pinned });
  const hotbarInputCastContract = buildHotbarInputCastContractDocument({
    pinned,
    binaryAnalysis,
    hotbarModels,
    skillGateModels,
    packetFixtures,
    frozenUpstreamFacts: frozenUpstream.facts,
    currentWebAudit,
  });
  const castCooldownResourceContract =
    buildCastCooldownResourceContractDocument({
      pinned,
      binaryAnalysis,
      packetFixtures,
      cooldownFixtures,
      castResourceFixtures,
      frozenUpstreamFacts: frozenUpstream.facts,
      currentWebAudit,
    });
  const implementationContract = buildImplementationContract({
    inputPinsDocument,
    binaryAnalysis,
    packetFixtures,
    cooldownFixtures,
    castResourceFixtures,
    frozenUpstreamFacts: frozenUpstream.facts,
    currentWebAudit,
  });
  const totals = buildTotals({
    pinned,
    inputPinsDocument,
    binaryAnalysis,
    packetFixtures,
    cooldownFixtures,
    castResourceFixtures,
    frozenUpstreamFacts: frozenUpstream.facts,
    currentWebAudit,
    implementationContract,
  });
  const evidence = buildEvidenceDocument({
    pinned,
    inputPinsDocument,
    hotbarInputCastContract,
    castCooldownResourceContract,
    implementationContract,
    totals,
  });
  const contentDocuments = {
    'input-pins.json': inputPinsDocument,
    'hotbar-input-cast-contract.json': hotbarInputCastContract,
    'cast-cooldown-resource-contract.json':
      castCooldownResourceContract,
    'implementation-contract.json': implementationContract,
    'evidence.json': evidence,
  };
  const invariants = verifyArtifactInvariants({
    evidence,
    inputPinsDocument,
    hotbarInputCastContract,
    castCooldownResourceContract,
    implementationContract,
  });
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    assertPortableContent(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    nonManifestIdentities[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  }
  const manifestDocument = buildManifestDocument({
    files: nonManifestIdentities,
    invariants,
    totals,
    inputPinsDocument,
  });
  verifyManifestDocument(
    manifestDocument,
    contentDocuments,
    invariants,
    totals,
    inputPinsDocument,
  );
  const manifestText = stableJson(manifestDocument);
  assertNoSecretPatterns(manifestText, 'output/manifest.json');
  assertPortableContent(manifestText, 'output/manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = manifestBuffer;
  return {
    expectedTexts,
    expectedBuffers,
    contentDocuments,
    manifestDocument,
    invariants,
    inputPins: pinned.entries.map((entry) => entry.identity),
    totals,
    derived: {
      primaryInputPins: PRIMARY_INPUT_PINS.length,
      currentSourcePins: CURRENT_SOURCE_PINS.length,
      totalInputPins: INPUT_PINS.length,
      clientSpans: binaryAnalysis.client.spanCount,
      clientDispatchEntries: binaryAnalysis.client.dispatch.length,
      clientCalls: binaryAnalysis.client.calls.length,
      serverSpans: binaryAnalysis.zoned.spanCount,
      serverCalls: binaryAnalysis.zoned.calls.length,
      packetConstructors: binaryAnalysis.zoned.constructors.length,
      stabsStructures: binaryAnalysis.zoned.stabs.length,
      packetFixtures: packetFixtures.packets.length,
      sourceAnchors: currentWebAudit.anchorCount,
      openResiduals: implementationContract.residualSummary.open,
      assertions: invariants.assertions.total,
    },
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
        expectedNonRegularEntryDetails: [],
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
      expectedNonRegularEntryDetails: [],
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
      expectedNonRegularEntryDetails: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const expectedNonRegularEntryDetails = [];
  for (const entry of directoryEntries) {
    if (!OUTPUT_NAMES.includes(entry.name)) continue;
    const entryPath = path.join(outputDirectory, entry.name);
    const stat = fs.lstatSync(entryPath);
    if (stat.isSymbolicLink()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'symlink-or-junction',
      });
    } else if (stat.isDirectory()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'directory',
      });
    } else if (!stat.isFile()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'non-regular',
      });
    }
  }
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: expectedNonRegularEntryDetails.map(
      (entry) => entry.name,
    ),
    expectedNonRegularEntryDetails,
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
    throw new E190Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

function validateExpectedOutputBundle(expectedTexts, expectedBuffers) {
  for (const name of OUTPUT_NAMES) {
    requireCondition(
      typeof expectedTexts?.[name] === 'string',
      'expected-bundle-invalid',
      `${name}: expected text is missing`,
    );
    requireCondition(
      Buffer.isBuffer(expectedBuffers?.[name]),
      'expected-bundle-invalid',
      `${name}: expected buffer is missing`,
    );
    requireCondition(
      expectedBuffers[name].equals(Buffer.from(expectedTexts[name], 'utf8')),
      'expected-bundle-invalid',
      `${name}: expected text and bytes differ`,
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const resolvedExpectedBuffers = expectedBuffers ?? Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      Buffer.from(expectedTexts?.[name] ?? '', 'utf8'),
    ]),
  );
  validateExpectedOutputBundle(expectedTexts, resolvedExpectedBuffers);
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E190Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E190Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E190Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntryDetails),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E190Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(outputDirectory, name));
    } catch (error) {
      throw new E190Error(
        'output-read-failed',
        `${name}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    assertPortableContent(text, `readback/${name}`);
    let stable = false;
    try {
      const parsed = JSON.parse(text);
      stable = (
        stableJson(parsed) === text
        && text === expectedTexts[name]
      );
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
      matched: buffer.equals(resolvedExpectedBuffers[name]) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E190Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
    manifestSelfExcluded: true,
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

const WRITE_FAILPOINTS = Object.freeze(new Set([
  'after-stage-ready',
  'after-backup',
  'after-switch',
  'after-verify',
]));

export function writeArtifactsAtomically(
  outputDirectory,
  built,
  { failpoint = null, hooks = {} } = {},
) {
  validateExpectedOutputBundle(
    built?.expectedTexts,
    built?.expectedBuffers,
  );
  requireCondition(
    failpoint === null || WRITE_FAILPOINTS.has(failpoint),
    'unsupported-write-failpoint',
    String(failpoint),
  );
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  requireCondition(
    resolvedOutput !== parentDirectory
      && outputBaseName.length > 0
      && outputBaseName !== '.'
      && outputBaseName !== '..',
    'unsafe-output-directory',
    resolvedOutput,
  );
  const trigger = (name) => {
    const hook = hooks?.[name];
    if (hook !== undefined) {
      requireCondition(
        typeof hook === 'function',
        'invalid-write-hook',
        name,
      );
      hook();
    }
    if (failpoint === name) {
      throw new E190Error('injected-write-failure', name);
    }
  };
  const stagePrefix = '.gayax-e190-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e190-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e190-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  let rollbackFailed = false;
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
    trigger('after-stage-ready');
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
    trigger('after-backup');
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    trigger('after-switch');
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    trigger('after-verify');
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
      movedExisting = false;
    }
  } catch (error) {
    let rollbackError = null;
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch (rollbackFailure) {
        rollbackError = rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(backupDirectory, resolvedOutput);
        movedExisting = false;
      } catch (rollbackFailure) {
        rollbackError ??= rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (rollbackError !== null) {
      throw new E190Error(
        'atomic-rollback-failed',
        `${error?.message ?? String(error)}; rollback=${
          rollbackError?.message ?? String(rollbackError)
        }`,
      );
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting && !rollbackFailed) {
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
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E190Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E190_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E190_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E190Error('readback-incomplete', JSON.stringify(initialShape));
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
      parentEvidenceIds: [...ROUND.dependencyEvidenceIds],
      round: ROUND.round,
      issue: ROUND.issue,
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      title: ROUND.title,
      outputSource: process.env.GAYAX_E190_OUTPUT_DIR
        ? 'environment'
        : 'default',
      assertions: built.invariants.assertions,
      assertionIds: built.manifestDocument.assertionIds,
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
      derived: built.derived,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E190Error) {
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
