#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  parseLegacyFrm,
  readLegacyTableBuffers,
} from './legacy-mysql.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e187-npc-equipment-combat-residuals',
);
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e187-npc-equipment-combat-residuals';
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e187-npc-equipment-combat-residuals.mjs';
export const TEST_RELATIVE_PATH =
  'gayax-web/test/e187-npc-equipment-combat-residuals.test.js';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-174-RR-16-RR-11-RR-09-E187-NPC武器装配主动组伤害延迟命中选择与战斗结局残余合同.md';

export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'npc-equipment-active-weapon-contract.json',
  'combat-cache-contract.json',
  'combat-outcome-matrix.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e187.evidence.v1',
  'npc-equipment-active-weapon-contract.json':
    'gayax.e187.npc-equipment-active-weapon.v1',
  'combat-cache-contract.json': 'gayax.e187.combat-cache.v1',
  'combat-outcome-matrix.json': 'gayax.e187.combat-outcome-matrix.v1',
  'implementation-contract.json': 'gayax.e187.implementation-contract.v1',
  'manifest.json': 'gayax.e187.manifest.v1',
});

export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ROUND = Object.freeze({
  evidenceId: 'E187',
  parentEvidenceIds: Object.freeze(['E109', 'E120', 'E128', 'E180']),
  round: 174,
  issue: 190,
  date: '2026-12-20',
  routeKey: 'RR-16+RR-11+RR-09',
  routeIds: Object.freeze(['RR-16', 'RR-11', 'RR-09']),
  status: 'C-partial',
  evidenceGrade: 'C',
  title:
    'E187 NPC equipment assembly, active-weapon grouping, damage-delay-hittype caches and combat-outcome residual contract',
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

const HOST_PATH_PATTERNS = Object.freeze([
  /AppData/iu,
  /C:\\Users\\/iu,
  /\/tmp\//iu,
]);

export class E187Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E187Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lineCount = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lineCount += 1;
  }
  return lineCount + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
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
      throw new E187Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

export function assertNoHostPathLeaks(text, label) {
  for (const pattern of HOST_PATH_PATTERNS) {
    if (pattern.test(text)) {
      throw new E187Error('host-path-leak', `${label}: ${pattern}`);
    }
  }
}

export const f32 = (value) => Math.fround(value);
export const truncTowardZero = (value) => Math.trunc(value);
const clampInt = (value, minimum, maximum) => (
  Math.min(maximum, Math.max(minimum, truncTowardZero(value)))
);
const toUint16 = (value) => Number(value) & 0xffff;
const toInt16 = (value) => {
  const unsigned = toUint16(value);
  return unsigned >= 0x8000 ? unsigned - 0x10000 : unsigned;
};
const toInt8 = (value) => {
  const unsigned = Number(value) & 0xff;
  return unsigned >= 0x80 ? unsigned - 0x100 : unsigned;
};
const hex32 = (value) => `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`;

function pin(
  id,
  role,
  logicalPath,
  bytes,
  lines,
  digest,
  storage = 'repo',
  serverHomeRelative = null,
) {
  return Object.freeze({
    id,
    role,
    path: logicalPath,
    bytes,
    lines,
    sha256: digest,
    storage,
    serverHomeRelative,
  });
}

export const INPUT_PINS = Object.freeze([
  pin(
    'zoned',
    'canonical-zone-server-elf32',
    'server/home/game/newworld/zoned/zoned',
    3_380_823,
    10_243,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    'server-home',
    'game/newworld/zoned/zoned',
  ),
  pin(
    'stat_bonus',
    'canonical-stat-bonus-table',
    'server/home/game/newworld/zoned/stat_bonus.txt',
    31_735,
    256,
    '3d00b8585e1957294c7e43aa823ee2eeb86bc3a78d6cb935cb9774aadb3aac5b',
    'server-home',
    'game/newworld/zoned/stat_bonus.txt',
  ),
  pin(
    'item_random_stat',
    'canonical-item-random-stat-table',
    'server/home/game/newworld/zoned/item_random_stat.txt',
    16_688,
    91,
    'aa8d6a22702e356b8a72fa27b2024962cf170955bdd9ade8a93695f4e824a651',
    'server-home',
    'game/newworld/zoned/item_random_stat.txt',
  ),
  pin(
    'craft_item_grade',
    'canonical-craft-item-grade-table',
    'server/home/game/newworld/zoned/craft_item_grade.txt',
    656,
    11,
    '0a5a9b71482cfe05ff0ec9c3a11f7d3a06451c834c505445cd654753fd2f54e9',
    'server-home',
    'game/newworld/zoned/craft_item_grade.txt',
  ),
  pin(
    'mob_frm',
    'canonical-mob-mysql-frm',
    'gayax-web/imports/gayax-server/mysql/NewWorld/Mob.frm',
    14_502,
    103,
    '8eb8e634750c62835097e49b10701c555ce577f6a2aaabc508002536adaf0200',
  ),
  pin(
    'mob_myd',
    'canonical-mob-mysql-myd',
    'gayax-web/imports/gayax-server/mysql/NewWorld/Mob.MYD',
    8_656_500,
    2_463,
    '1a56f6968f7c5a697c75244e1a8540e6748015ff53467918017759dd9e871493',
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
    'e109_contract',
    'frozen-e109-state-refresh-contract',
    'gayax-web/output/reverse-e109-state-refresh-handlers/contract.json',
    32_652,
    1_121,
    '07669f6e37aea85d8d5b526344cb5f783a54a3f7a0ad3b686397845dfc1f36e2',
  ),
  pin(
    'e109_residuals',
    'frozen-e109-state-refresh-residuals',
    'gayax-web/output/reverse-e109-state-refresh-handlers/residuals.json',
    14_359,
    329,
    '6173f9b491492a1a01906b45db1a37d0cd9bda789a2d04f3e0f0b7b36dc40540',
  ),
  pin(
    'e120_contract',
    'frozen-e120-weapon-damage-contract',
    'gayax-web/output/reverse-e120-weapon-skill-damage-static/contract.json',
    72_281,
    2_403,
    '0ddcdd593e7c21862411a829853fc8a9f223a3fdc47b76de690a2a6a6bfae695',
  ),
  pin(
    'e120_residuals',
    'frozen-e120-weapon-damage-residuals',
    'gayax-web/output/reverse-e120-weapon-skill-damage-static/residuals.json',
    8_505,
    164,
    'e30943a4681de7580485ca7a5e56bf339b3994123f2e0ab17abbe5a77d5c8a4e',
  ),
  pin(
    'e128_contract',
    'frozen-e128-damage-resource-contract',
    'gayax-web/output/reverse-e128-damage-hp-death-resource-static/contract.json',
    130_463,
    4_233,
    '9ccad14f84c27012c8b74fc6cc0798d55d6df4b4c72127175bcb553d8c422cb5',
  ),
  pin(
    'e128_residuals',
    'frozen-e128-damage-resource-residuals',
    'gayax-web/output/reverse-e128-damage-hp-death-resource-static/residuals.json',
    7_135,
    131,
    'ad12970d01ec2f30de2a504a80b031bfeeab32f0a467b8dd4466fdde107f29c9',
  ),
  pin(
    'e180_contract',
    'frozen-e180-combat-numeric-contract',
    'gayax-web/output/reverse-e180-combat-numeric-conformance-oracle/contract.json',
    121_855,
    4_154,
    '58610b8c80339d824e287f0cbfa19cae847397ceae849a72277923fe211491a5',
  ),
  pin(
    'e180_residuals',
    'frozen-e180-combat-numeric-residuals',
    'gayax-web/output/reverse-e180-combat-numeric-conformance-oracle/residuals.json',
    5_685,
    123,
    '92a6668c0dc9711701c894fdfc19fe0dba4bef175dbbd66699e6c4c5adbc8f54',
  ),
]);

export function resolveServerHomeDirectory(serverHomeDirectory = null) {
  if (serverHomeDirectory) return path.resolve(serverHomeDirectory);
  if (process.env.GAYAX_E187_SERVER_ROOT) {
    return path.resolve(process.env.GAYAX_E187_SERVER_ROOT);
  }
  return path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
}

export function resolveInputPath(
  inputPin,
  rootDirectory = REPO_ROOT,
  serverHomeDirectory = null,
) {
  if (inputPin.storage === 'server-home') {
    return path.join(
      resolveServerHomeDirectory(serverHomeDirectory),
      ...inputPin.serverHomeRelative.split('/'),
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
    throw new E187Error(
      'input-pin-mismatch',
      `${inputPin.id}: expected ${JSON.stringify({
        bytes: inputPin.bytes,
        lines: inputPin.lines,
        sha256: inputPin.sha256,
      })} got ${JSON.stringify(identity)}`,
    );
  }
  return identity;
}

export function verifyPinnedFiles({
  rootDirectory = REPO_ROOT,
  serverHomeDirectory = null,
} = {}) {
  return INPUT_PINS.map((inputPin) => {
    const resolved = resolveInputPath(
      inputPin,
      rootDirectory,
      serverHomeDirectory,
    );
    let stat;
    try {
      stat = fs.lstatSync(resolved);
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        throw new E187Error(
          'input-missing',
          `${inputPin.id}: ${resolved}: ENOENT`,
        );
      }
      throw error;
    }
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new E187Error(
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

function loadPinnedBufferSet({
  rootDirectory = REPO_ROOT,
  serverHomeDirectory = null,
} = {}) {
  const buffers = new Map();
  const entries = [];
  for (const inputPin of INPUT_PINS) {
    const resolved = resolveInputPath(
      inputPin,
      rootDirectory,
      serverHomeDirectory,
    );
    let stat;
    try {
      stat = fs.lstatSync(resolved);
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        throw new E187Error(
          'input-missing',
          `${inputPin.id}: ${resolved}: ENOENT`,
        );
      }
      throw error;
    }
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new E187Error(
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

export function parseElf32Image(buffer, label = 'zoned-elf32') {
  if (
    buffer.length < 52
    || buffer.readUInt32BE(0) !== 0x7f454c46
    || buffer[4] !== 1
    || buffer[5] !== 1
  ) {
    throw new E187Error(
      'elf-header-invalid',
      `${label}: expected ELF32 little-endian`,
    );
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
  if (segments.length === 0) {
    throw new E187Error('elf-segment-invalid', `${label}: no PT_LOAD segments`);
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
        throw new E187Error(
          'elf-range-unmapped',
          `${label}: ${hex32(address)} + ${byteLength}`,
        );
      }
      const offset = segment.offset + address - segment.virtualAddress;
      return buffer.subarray(offset, offset + byteLength);
    },
  };
}

export function parseElf32SymbolTable(image) {
  const sectionHeaderOffset = image.buffer.readUInt32LE(0x20);
  const sectionHeaderEntrySize = image.buffer.readUInt16LE(0x2e);
  const sectionHeaderCount = image.buffer.readUInt16LE(0x30);
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const base = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      index,
      type: image.buffer.readUInt32LE(base + 4),
      offset: image.buffer.readUInt32LE(base + 16),
      size: image.buffer.readUInt32LE(base + 20),
      link: image.buffer.readUInt32LE(base + 24),
      entrySize: image.buffer.readUInt32LE(base + 36),
    });
  }
  const symbolSection = sections.find((section) => section.type === 2);
  const stringSection = sections.find(
    (section) => section.index === symbolSection?.link
      && section.type === 3,
  );
  if (!symbolSection || !stringSection) {
    throw new E187Error(
      'elf-section-missing',
      'elf32: missing SHT_SYMTAB or SHT_STRTAB',
    );
  }
  const entrySize = symbolSection.entrySize || 16;
  const symbols = new Map();
  for (
    let offset = symbolSection.offset;
    offset + entrySize <= symbolSection.offset + symbolSection.size;
    offset += entrySize
  ) {
    const nameOffset = image.buffer.readUInt32LE(offset);
    const address = image.buffer.readUInt32LE(offset + 4);
    const size = image.buffer.readUInt32LE(offset + 8);
    if (nameOffset >= stringSection.size) {
      throw new E187Error(
        'elf-symbol-name-invalid',
        `${hex32(offset)}: name offset ${nameOffset} outside string table`,
      );
    }
    const nameStart = stringSection.offset + nameOffset;
    const nameEnd = image.buffer.indexOf(0, nameStart);
    if (nameEnd < 0 || nameEnd > stringSection.offset + stringSection.size) {
      throw new E187Error('elf-symbol-name-invalid', hex32(offset));
    }
    const name = image.buffer.toString('latin1', nameStart, nameEnd);
    if (!name) continue;
    const existing = symbols.get(name);
    if (existing && size === 0) continue;
    symbols.set(name, Object.freeze({ name, address, size }));
  }
  return symbols;
}

function symbolPin(name, address, size, digest, role) {
  return Object.freeze({ id: name, name, address, size, sha256: digest, role });
}

export const PRIMARY_SYMBOL_PINS = Object.freeze([
  symbolPin(
    'get_player_hittype',
    0x080c2bd0,
    271,
    '5827ca66fb2165fe2f2c55ace8f83cd59d140ffc97eeff4f70b770e24ad18625',
    'player weapon-category hittype and empty-slot fallback',
  ),
  symbolPin(
    'get_npc_hittype',
    0x080c2de4,
    247,
    '1f0970109046876a3ab7219e72d74c7e90bde064ada3eb766c8840a6c7039919',
    'NPC weapon-category hittype and empty-slot fallback',
  ),
  symbolPin(
    'get_spawn_hittype',
    0x0808f3e0,
    129,
    'e9fe1391bf51b26b8dbc7ca9fa95092262a8e856f5568a36179c6e1490cb2c80',
    'spawn-kind masked dispatch for hittype lookup',
  ),
  symbolPin(
    'spawn_adjust_hittype',
    0x0808f0a4,
    216,
    '14b90aaeef47634fccffec7abd0bbecb8f272b586d39038eea424819061e5716',
    'active-group writes into spawn +0x1a0 and +0x1b0',
  ),
  symbolPin(
    'get_spawn_damage',
    0x0808f17c,
    132,
    'bc40f62f42ab5138da180f9bc2c63e353779fc1bbab1da9f7b808f29deda84ee',
    'spawn-kind masked dispatch for damage lookup',
  ),
  symbolPin(
    'get_npc_damage',
    0x080c3520,
    546,
    '633e5f6f20881b20596179fdb6031f253ef3ad0fac16ecda637498580832a68a',
    'NPC weapon/base attack damage composition',
  ),
  symbolPin(
    'get_npc_delay',
    0x080c2edc,
    159,
    'd7d452a7ae0ded189cd66a454ffb8cf28d99b4ab548c60d832e9ec88d48a2023',
    'NPC empty-slot delay cache and category filtering',
  ),
  symbolPin(
    'get_active_weapon_attack_range',
    0x0808f640,
    692,
    '4ce3634044f4e34e0156967788f51370a8a04e79de2c4020704a6c6bd773abe4',
    'active-group attack range with group2 slot3 lookup',
  ),
  symbolPin(
    'spawn_adjust_damage',
    0x0808ed44,
    864,
    '29c923ad896dd1b6f7d5d4d8d4726a8f14bf220b744a4a437ae0623c4b564dbc',
    'active-group min/max damage cache and notification gate',
  ),
  symbolPin(
    'spawn_adjust_delay',
    0x0808eaa0,
    532,
    'a85c99004b960ae549d03d8a94b2cba1062df0d80305ee6f5d63d10f71542398',
    'active-group delay cache scaling and skip flag',
  ),
  symbolPin(
    'DoNotifySpawnDamage',
    0x0808ecb4,
    141,
    '5d2ee0fbd1c1658903fac248ba6119e3c7663a49c4d3ecd4526549a2921536d7',
    '16-byte copy, queue stride 532, header and timecode writes',
  ),
  symbolPin(
    'npc_adjust_equip_items',
    0x080cbc30,
    756,
    '90ec081444b4ee61178763aaca23ea3ed17dfe79f401406bc7390f5cefa5a71a',
    'active-group filtered NPC stat, AC and modifier accumulation',
  ),
  symbolPin(
    'npc_change_active_weapon',
    0x0808b1d0,
    926,
    '2d37af1e19770b77e96d51ed0c9836a57304a419dc1143f6c3072f91ceaee157',
    'NPC 0/1 active-weapon transition without casting guard',
  ),
  symbolPin(
    'add_itemins_randomstat',
    0x080987c0,
    407,
    '45af87ab8eb6b1637c6f0e378fb58d9e6696325698a522ce48d67257104b27a3',
    'random-stat selection, probability gate and six-pick cap',
  ),
  symbolPin(
    'get_item_random_stat_table_value',
    0x081216b0,
    251,
    'd2a6da75f64bdfd7e736a1023c48ebf3f09bab13b8bd2e5626cbe7598541f1bf',
    'random-stat category/target row lookup',
  ),
  symbolPin(
    'number',
    0x08064f94,
    105,
    '3f1a36636f47eeea45c0d55d675273cd197e2186fa83388b0a6c7a02f0292f50',
    'RNG formula over libc random()',
  ),
  symbolPin(
    'calc_armor_ac',
    0x08098958,
    207,
    'b135ac6e140342b566211e928bed0bd6947785bab9d580d83a3ce5e341feecd5',
    'armor craft adjustment and 0xea6e feature lookup',
  ),
  symbolPin(
    'calc_weapon_damage_min',
    0x08098a28,
    207,
    'fc8b5780a893fd4ae2cb50767028e4f9a6b52abf53439b7cdf268337661fdb72',
    'minimum weapon damage craft/feature adjustment',
  ),
  symbolPin(
    'calc_weapon_damage_max',
    0x08098af8,
    207,
    'a669b1d53879bc408c6e65158ca7676bfc64a412725bc3e59c8cd3a26640ad89',
    'maximum weapon damage craft/feature adjustment',
  ),
  symbolPin(
    'get_bonus_value_adj_by_craft',
    0x08098bc8,
    174,
    'e6e284eaa925e352e952a0ed6841396012c19f2cc95279da34d090d358102902',
    'grade-gated craft table bonus from slot record and item base',
  ),
  symbolPin(
    'spawn_adjust_curAC',
    0x0808e804,
    223,
    '6879ba4408401f83e683842f43f0c0b95286366a66f5990e7cbcb45c7ad21e82',
    'skill-scaled current AC and player basic-stat notification',
  ),
  symbolPin(
    'find_itembase',
    0x08096550,
    183,
    '90fe3c95ed7ebf6884b5c91b007157f6498d99559fdef5b61ca2607ba091a8ba',
    'item ID to 184-byte ItemBase resolution',
  ),
  symbolPin(
    'find_itype_in_items',
    0x080ca9bc,
    303,
    'ad7d8e31d3bdf757c953fd74a8e3d6f1bdf7186e8d00a456e90a1d540d0dda6b',
    'inventory lookup with PC 131 and NPC 120 caps',
  ),
  symbolPin(
    'find_equipslots_for_item',
    0x080cb08c,
    231,
    '727573ba642f73f9a38cccd812e770e60249b0567416b94473bc75a1d379a978',
    'equipment candidate resolution with first-candidate validation',
  ),
  symbolPin(
    'find_vacant_equip',
    0x080caf0c,
    147,
    '5f2fcac295206fc856f9da54c9d7fbd8e8b6a0a8166b656060bd3b4f69bc2639',
    'descending set-bit vacant equipment slot selection',
  ),
  symbolPin(
    'find_vacant_equip_npc',
    0x080cadf8,
    274,
    '0c627633b0a7073856199e79d539f273ec1fcbc699b1e5d0224b4792fe50fce3',
    'NPC vacant-slot duplicate lookup over 84-byte records',
  ),
  symbolPin(
    'is_npc_item_equipable',
    0x080cb420,
    219,
    '24ff61f384ad1234d3675578cf236007a47587f329a5bf4cb32d05f6c5fc1423',
    'ordered NPC equipment eligibility rejection branches',
  ),
  symbolPin(
    'autoequip_iteminstance',
    0x080cbf24,
    383,
    '30945fa81535e9adbf84de64b559c9aa10024f796b1cbe2402d5571a6c0b11ef',
    'NPC automatic equip sequence and unguarded miss defect',
  ),
  symbolPin(
    'equip_spawn_npc',
    0x0808b570,
    463,
    '64b1c0795d243db656324799164a2cd8fcc96dc786c7e58e88fdf0d823d4e9ea',
    'sixteen-slot NPC drop roll, random-stat gate and active weapon',
  ),
  symbolPin(
    'make_npc',
    0x0809a76c,
    5_062,
    '7de026355641275812ac997537eed689af2ab491db08a070c77d7ad48e940d17',
    'NPC runtime creation and cached base combat fields',
  ),
  symbolPin(
    'make_spawn_npc',
    0x08089e24,
    1_316,
    '282191ecec44f9a8378ce0975f00f39d27254cc4e9a953e470bd7f46724d9e8f',
    'NPC spawn construction and +0x6b0 to +0x1b4 copy',
  ),
  symbolPin(
    'make_spawn_npc_announce',
    0x0808b9bc,
    397,
    '46710d1448bfc49d5ab65cbe4e6c4e4eca5280c3bbc7ce265b19a99e6a82cb04',
    'NPC spawn announce pipeline call order',
  ),
  symbolPin(
    'find_npcsample',
    0x0809a600,
    163,
    '81211f0dd5ae17e7394f63cace494cc4ab1ee387509c929c99c926dfd41ed2ad',
    'MobSample selection for NPC construction',
  ),
]);

export const CORROBORATING_SYMBOL_PINS = Object.freeze([
  symbolPin(
    'get_player_damage',
    0x080c2f7c,
    1_444,
    'eedbe9faa961150ab8b759c5459cc12b91712fa33a3e160547b4b29caca0a9bf',
    'player damage callback implementation',
  ),
  symbolPin(
    'get_spawn_origin_delay',
    0x0808f200,
    347,
    '8007378e0407b24ac2263eede0af15355a0564d6143331591bbb7a41d9a98edb',
    'origin delay dispatcher anchored by corrected NPC path',
  ),
  symbolPin(
    'get_craft_item_grade_table_value',
    0x0812211c,
    94,
    'fd54579a49696a98a223ed143aaf853b36212cab47ab7dfc1dc0d1d0a4e7e799',
    'craft table clamp and row accessor',
  ),
  symbolPin(
    'spawn_strip_single_item',
    0x080d0e28,
    1_599,
    '0c6d786de7fd966d1537fd477477de2db146f16f02eee35ea4f7e7a26e8ee9c8',
    'equipment strip side effect used by active group changes',
  ),
  symbolPin(
    'spawn_wear_single_item',
    0x080d1468,
    1_419,
    '75cbbd93c64cadcf2e315c911ae47bfac561044fe46444c4dddd3ef3c86606f6',
    'equipment wear side effect used by active group changes',
  ),
  symbolPin(
    'bitflag_and_idx',
    0x080cafa0,
    75,
    '4348d48aba3efe31dcb54ee7834eb116fd4072964296331212b5e38023a95d2d',
    'bitflag index helper used by NPC eligibility',
  ),
  symbolPin(
    'find_vacant_equip_pl',
    0x080cace4,
    274,
    '4bd8bb21d624360416dcf9f15717660bbb0e604b92297e04f2df89a8a4e3c36a',
    'player vacant-slot comparison anchor',
  ),
  symbolPin(
    'get_npc_skill',
    0x0808af5c,
    77,
    '81cccd80efa6d2344ffe38014a4bd9239219847c121232f9c504f76c6d6176d6',
    'NPC skill read for equipability and AC',
  ),
  symbolPin(
    'get_spawn_skill',
    0x0808afac,
    239,
    '13806b556bd321f21006573bb6bee19da4b99cf52409cbf30341d9019f9e2d8d',
    'spawn skill dispatcher used by AC',
  ),
  symbolPin(
    'commit_addto_queue',
    0x08067a68,
    250,
    'deb1fc0abfc7932de37a19a48156126a920db89d9eb8c9280b30873262957d49',
    '532-byte queue commit target',
  ),
  symbolPin(
    'find_session_spawnpointer',
    0x08077668,
    114,
    '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1',
    'damage notification session resolution',
  ),
  symbolPin(
    'send_spawn_update_basicstat',
    0x08103554,
    302,
    'ea448168e89bda8a5724b33a8c3fb98017a4f19db914d3dfacac9c63cc8a0ade',
    'AC update notification writer',
  ),
  symbolPin(
    'make_iteminstance',
    0x0808b09c,
    305,
    'e53759233db9ffa22604cb5f7a649aee05921c9878a96c8dd697dee4a1db2da3',
    '84-byte item-instance construction used by NPC drop loop',
  ),
]);

export const CONSTANT_ANCHOR_SPECS = Object.freeze([
  Object.freeze({
    id: 'damage_float_constants',
    address: 0x0814e198,
    bytes: 12,
    sha256: '8a585149bb807cd970ae7ca1cb8258773ae7d706fa4d49113a8824d19fb644de',
    role: '100.0f, 0.009999999776482582f, 0.10000000149011612f',
  }),
  Object.freeze({
    id: 'weapon_range_damage_ratio_09f',
    address: 0x0814ce68,
    bytes: 4,
    sha256: 'd388666e2351caf97e32db79dd5efdff3de2d4073eff49ef61edc7d7fd6a6250',
    role: '0.8999999761581421f minimum-damage ceiling factor',
  }),
  Object.freeze({
    id: 'weapon_damage_ratio_02f',
    address: 0x0814e808,
    bytes: 4,
    sha256: '8b35fe1a9b331dc0217e0419be35288af59676e9c57022a334110ab0e4799df4',
    role: '0.019999999552965164f NPC weapon term factor',
  }),
  Object.freeze({
    id: 'range_multiplier_20f',
    address: 0x0814ce78,
    bytes: 4,
    sha256: '8502957747a29907927566be940a9b39fee0a15dd471ba428eb9eedd15aa80e7',
    role: '20.0f active-weapon range multiplier',
  }),
  Object.freeze({
    id: 'slot_mask_table',
    address: 0x08167980,
    bytes: 88,
    sha256: 'fe98b7eba92d1fed2aea172e25d30d3681495779bed5b005b8ee1abeffebb699',
    role: '22 little-endian slot bit masks 1<<slot',
  }),
]);

export const OPCODE_ANCHOR_SPECS = Object.freeze([
  Object.freeze({
    id: 'range_group2_slot3_word_offset',
    address: 0x0808f894,
    bytes: 10,
    sha256: '7008cdeef379675f88ee24ece4211134ce9254f4fcf8096de6b4b1ad84bc494d',
    role: 'add eax,6 from slot-0 word base proves group2 reads slot3',
  }),
  Object.freeze({
    id: 'notify_queue_stride_532',
    address: 0x0808ecbf,
    bytes: 37,
    sha256: '3b36049cd833ca92cfc7069d57cefff96bfb9fbef0445f6cc86236b3d2b47ea0',
    role: '(((19*8)-19)*4) equals 532-byte queue record stride',
  }),
  Object.freeze({
    id: 'notify_header_and_timecode_writes',
    address: 0x0808ed07,
    bytes: 39,
    sha256: '42e8db6d01e5c8a49848e48fe78a90ad64925ca5c121a8193c0e0318d8d2b9cd',
    role: 'magic 0xb38c, declared 0x000c, opcode 0x012f, timecode at wire+6',
  }),
  Object.freeze({
    id: 'notify_source_pointer_minus_eight',
    address: 0x0808f05a,
    bytes: 58,
    sha256: 'da0b6dd1a2d0d0b36f6e53134463897292d9e10fbcab0339df5db52a4a32012f',
    role: 'four u16 fields at ebp-0x20 but lea [ebp-0x28] passed to copy',
  }),
  Object.freeze({
    id: 'equip_spawn_npc_drop_scale',
    address: 0x0808b60c,
    bytes: 22,
    sha256: 'faaa74e7a20094ae29af14563d45816a89da3d69835939f884cef6905ba541d1',
    role: 'drop roll divided by float32(0.01)*drop_multiply before clamp',
  }),
]);

export const NPC_DELTA_BYTE_MAP = Object.freeze({
  0x4c: 0x74,
  0x4d: 0x84,
  0x4e: 0x80,
  0x4f: 0x78,
  0x50: 0x7c,
  0x51: 0x90,
  0x52: 0x88,
  0x53: 0x94,
  0x54: 0x98,
  0x55: 0x8c,
});

export const NPC_SIGNED16_TRANSFER_MAP = Object.freeze({
  0x56: 0xb64,
  0x58: 0xb68,
  0x5a: 0xb6c,
});

export const NPC_U16_TRANSFER_MAP = Object.freeze({
  0x60: 0xba8,
  0x5e: 0xbb0,
});

export const WEAPON_CATEGORY_HITTYPE_MAP = Object.freeze([
  2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 8, 8, 10, 11, 11, 0, 0, 0, 24, 25,
]);

export function weaponCategoryHittype(categoryRaw) {
  const category = Number(categoryRaw);
  if (!Number.isInteger(category) || category < 1 || category > 22) return 0;
  return WEAPON_CATEGORY_HITTYPE_MAP[category - 1];
}

export function modelEmptySlotHittype({ kindRaw, baseHittype }) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase === 2) return Number(baseHittype) === 0 ? 9 : 0;
  if (kindBase === 4 || kindBase === 0x18) return 7;
  return 0;
}

export function modelSlotHittype({
  kindRaw,
  occupied,
  categoryRaw,
  baseHittype = 0,
}) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase !== 2 && kindBase !== 4 && kindBase !== 0x18) return 0;
  if (!occupied) return modelEmptySlotHittype({ kindRaw, baseHittype });
  return weaponCategoryHittype(categoryRaw);
}

export function modelSpawnAdjustHittype({
  activeWeapon,
  slots = {},
  baseHittype = 0,
  kindRaw = 2,
}) {
  const writes = [];
  if (activeWeapon === 0) {
    writes.push({
      offset: 0x1a0,
      value: modelSlotHittype({
        kindRaw,
        occupied: Boolean(slots[1]?.occupied),
        categoryRaw: slots[1]?.categoryRaw,
        baseHittype,
      }),
      sourceSlot: 1,
    });
    writes.push({
      offset: 0x1b0,
      value: modelSlotHittype({
        kindRaw,
        occupied: Boolean(slots[0]?.occupied),
        categoryRaw: slots[0]?.categoryRaw,
        baseHittype,
      }),
      sourceSlot: 0,
    });
  } else if (activeWeapon === 1) {
    writes.push({
      offset: 0x1a0,
      value: modelSlotHittype({
        kindRaw,
        occupied: Boolean(slots[2]?.occupied),
        categoryRaw: slots[2]?.categoryRaw,
        baseHittype,
      }),
      sourceSlot: 2,
    });
    writes.push({ offset: 0x1b0, value: 0, sourceSlot: null });
  } else if (activeWeapon === 2) {
    writes.push({
      offset: 0x1a0,
      value: modelSlotHittype({
        kindRaw,
        occupied: Boolean(slots[3]?.occupied),
        categoryRaw: slots[3]?.categoryRaw,
        baseHittype,
      }),
      sourceSlot: 3,
    });
    writes.push({
      offset: 0x1b0,
      value: modelSlotHittype({
        kindRaw,
        occupied: Boolean(slots[4]?.occupied),
        categoryRaw: slots[4]?.categoryRaw,
        baseHittype,
      }),
      sourceSlot: 4,
    });
  }
  return {
    activeWeapon,
    writes,
    preserved: writes.length === 0,
  };
}

export function modelMobSampleDamageCache({
  sampleDelay,
  baseDelay,
  sampleMin,
  sampleMax,
  baseMin,
  baseMax,
}) {
  const u16SampleDelay = toUint16(sampleDelay);
  const u16BaseDelay = toUint16(baseDelay);
  const u16SampleMin = toUint16(sampleMin);
  const u16SampleMax = toUint16(sampleMax);
  const u16BaseMin = toUint16(baseMin);
  const u16BaseMax = toUint16(baseMax);
  const delay = truncTowardZero(
    (u16SampleDelay * u16BaseDelay) / f32(100),
  );
  const minimumRaw = (
    (
      (
        (u16SampleMin * f32(0.1)) * u16BaseMin
      ) * f32(0.01)
    ) * delay
  ) * f32(0.1);
  const maximumRaw = (
    (
      (
        (u16SampleMax * f32(0.1)) * u16BaseMax
      ) * f32(0.01)
    ) * delay
  ) * f32(0.1);
  return {
    delay,
    min: truncTowardZero(minimumRaw),
    max: truncTowardZero(maximumRaw),
    minimumRaw,
    maximumRaw,
    stores: {
      min: 'runtime+0x6b4',
      max: 'runtime+0x6b8',
      delay: 'runtime+0x6bc',
      copiedByMakeSpawnNpc: 'runtime+0x6b0->spawn+0x1b4',
    },
  };
}

export function modelNpcDamage({
  runtimePresent = true,
  occupied = true,
  categoryRaw = 0,
  baseMin = 0,
  baseMax = 0,
  weaponMin = 0,
  weaponMax = 0,
  level = 0,
  minStatBonus = 100,
  maxStatBonus = 100,
}) {
  if (!runtimePresent) {
    return {
      min: 0,
      max: 0,
      blockedByCategory: false,
      terms: null,
    };
  }
  if (occupied && (categoryRaw === 0 || categoryRaw === 15)) {
    return {
      min: 0,
      max: 0,
      blockedByCategory: true,
      terms: null,
    };
  }
  const effectiveWeaponMin = occupied ? weaponMin : 0;
  const effectiveWeaponMax = occupied ? weaponMax : 0;
  const minWeaponTerm = truncTowardZero(
    f32(0.019999999552965164) * effectiveWeaponMin * level,
  );
  const maxWeaponTerm = truncTowardZero(
    f32(0.019999999552965164) * effectiveWeaponMax * level,
  );
  const minBaseTerm = truncTowardZero(
    f32(0.009999999776482582) * baseMin * minStatBonus,
  );
  const maxBaseTerm = truncTowardZero(
    f32(0.009999999776482582) * baseMax * maxStatBonus,
  );
  return {
    min: minWeaponTerm + minBaseTerm,
    max: maxWeaponTerm + maxBaseTerm,
    blockedByCategory: false,
    terms: {
      minWeaponTerm,
      maxWeaponTerm,
      minBaseTerm,
      maxBaseTerm,
    },
  };
}

export function modelOriginDelay({
  kindRaw,
  runtimePresent = true,
  occupied = false,
  categoryRaw = 0,
  delayByte = 0,
  rawSkill = 0,
  npcCacheDelay = 0,
}) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase === 2) {
    if (occupied) {
      if (categoryRaw === 0 || categoryRaw === 15) return 10000;
      return delayByte;
    }
    return truncTowardZero(
      (3 - f32(0.0010000000474974513) * Number(rawSkill)) * 10,
    );
  }
  if (kindBase === 4 || kindBase === 0x18) {
    if (!runtimePresent) return 10000;
    return npcCacheDelay;
  }
  return 10000;
}

export function modelNpcDelay({
  runtimePresent = true,
  occupied = false,
  categoryRaw = 0,
  delayByte = 0,
  emptyDelay = 0,
}) {
  if (!runtimePresent) {
    throw new E187Error(
      'npc-delay-null-runtime-unchecked',
      'get_npc_delay dereferences runtime without a null guard',
    );
  }
  if (!occupied) return emptyDelay;
  if (categoryRaw === 0 || categoryRaw === 15) return 0;
  return delayByte;
}

export function modelSpawnAdjustDelay({
  flag = 0,
  activeWeapon,
  modifierA = 0,
  modifierB = 0,
  originBySlot = {},
}) {
  if ((Number(flag) & 0x200) !== 0) {
    return {
      skipped: true,
      reason: 'spawn-flag-0x200',
      writes: [],
    };
  }
  const modifier = clampInt(
    truncTowardZero(modifierA) + truncTowardZero(modifierB),
    -90,
    100,
  );
  const scaleOrigin = (origin) => truncTowardZero(
    (Number(origin) * f32(100)) / (100 + modifier),
  );
  const slotOrigin = (slot) => (
    originBySlot[slot] === undefined || originBySlot[slot] === null
      ? 10000
      : originBySlot[slot]
  );
  if (activeWeapon === 0) {
    return {
      skipped: false,
      modifier,
      originSlots: [1, 0],
      writes: [
        { offset: 0x19c, origin: slotOrigin(1), value: scaleOrigin(slotOrigin(1)) },
        { offset: 0x1ac, origin: slotOrigin(0), value: scaleOrigin(slotOrigin(0)) },
      ],
    };
  }
  if (activeWeapon === 1) {
    return {
      skipped: false,
      modifier,
      originSlots: [2],
      writes: [
        { offset: 0x19c, origin: slotOrigin(2), value: scaleOrigin(slotOrigin(2)) },
        { offset: 0x1ac, origin: 10000, value: 10000 },
      ],
    };
  }
  if (activeWeapon === 2) {
    return {
      skipped: false,
      modifier,
      originSlots: [3],
      writes: [
        { offset: 0x19c, origin: slotOrigin(3), value: scaleOrigin(slotOrigin(3)) },
        { offset: 0x1ac, origin: 10000, value: 10000 },
      ],
    };
  }
  return {
    skipped: false,
    modifier,
    originSlots: [],
    writes: [
      { offset: 0x19c, origin: 10000, value: 10000 },
      { offset: 0x1ac, origin: 10000, value: 10000 },
    ],
  };
}

export function modelActiveWeaponAttackRange({
  spawnKindRaw,
  activeWeapon,
  slotWords = [],
  records = [],
  itemBases = {},
}) {
  const kindBase = Number(spawnKindRaw) & 0xfffe;
  const recordBaseOffset = kindBase === 2
    ? 0xd28
    : kindBase === 4
      ? 0x700
      : null;
  const slotWordOffset = kindBase === 2
    ? 0x574
    : kindBase === 4
      ? 0x57c
      : null;
  if (recordBaseOffset === null) {
    return {
      accepted: false,
      activeWeapon,
      usedSlots: [],
      range: 0,
      recordBaseOffset: null,
      slotWordOffset: null,
      slotLookups: [],
    };
  }
  const usedSlots = activeWeapon === 0
    ? [0, 1]
    : activeWeapon === 1
      ? [2]
      : activeWeapon === 2
        ? [3]
        : [];
  const slotLookups = usedSlots.map((slot) => {
    const slotWord = Number(slotWords[slot] ?? 0) & 0xffff;
    if (slotWord === 0) {
      return {
        slot,
        slotWord,
        recordIndex: null,
        itemId: null,
        rangeUnits: 0,
        range: 0,
      };
    }
    const recordIndex = slotWord - 1;
    const record = records[recordIndex] ?? null;
    const itemBase = record ? itemBases[record.itemId] ?? null : null;
    const rangeUnits = itemBase ? toUint16(itemBase.rangeU16) : 0;
    return {
      slot,
      slotWord,
      recordIndex,
      itemId: record?.itemId ?? null,
      rangeUnits,
      range: rangeUnits * f32(20),
    };
  });
  const range = slotLookups.length === 0
    ? 0
    : activeWeapon === 0
      ? Math.max(0, slotLookups[0].range, slotLookups[1].range)
      : slotLookups[0].range;
  return {
    accepted: true,
    activeWeapon,
    usedSlots,
    range,
    recordBaseOffset,
    slotWordOffset,
    slotLookups,
  };
}

export function modelCraftBonus({ grade, tierRaw, column, craftTable }) {
  const safeColumn = clampInt(column, 0, 6);
  const tier = Math.floor(toUint16(tierRaw) / 10) - 1;
  const clampedTier = clampInt(tier, 1, 10);
  const row = craftTable.rows[clampedTier - 1];
  const tableValue = f32(row.values[safeColumn]);
  const safeGrade = Number(grade) & 0xff;
  if (safeGrade < 97 || safeGrade > 111) {
    return {
      grade: safeGrade,
      tier,
      clampedTier,
      column: safeColumn,
      tableValue,
      bonus: 0,
      gradeAccepted: false,
    };
  }
  return {
    grade: safeGrade,
    tier,
    clampedTier,
    column: safeColumn,
    tableValue,
    bonus: f32(tableValue * (safeGrade - 100)),
    gradeAccepted: true,
  };
}

export function modelFeatureAdjustedDamage({
  baseStat,
  featureKeySigned16,
  column,
  slotRecord,
  itemBase,
  craftTable,
}) {
  const craft = modelCraftBonus({
    grade: slotRecord.grade,
    tierRaw: itemBase.tierU16,
    column,
    craftTable,
  });
  const matched = slotRecord.randomStats.find(
    (entry) => toInt16(entry.keySigned16) === toInt16(featureKeySigned16),
  );
  if (matched) {
    return {
      baseStat,
      craft: craft.bonus,
      matched: true,
      featureValue: toInt16(matched.valueSigned16),
      result: truncTowardZero(
        (
          (toInt16(matched.valueSigned16) + 100 + craft.bonus)
          / 100
        ) * baseStat,
      ),
    };
  }
  return {
    baseStat,
    craft: craft.bonus,
    matched: false,
    featureValue: null,
    result: truncTowardZero(((100 + craft.bonus) / 100) * baseStat),
  };
}

export function modelWeaponDamage({
  baseStat,
  minimum,
  slotRecord,
  itemBase,
  craftTable,
}) {
  return modelFeatureAdjustedDamage({
    baseStat,
    featureKeySigned16: minimum ? -0x1591 : -0x1590,
    column: 0,
    slotRecord,
    itemBase,
    craftTable,
  });
}

export function modelArmorAc({
  baseStat,
  slotRecord,
  itemBase,
  craftTable,
}) {
  return modelFeatureAdjustedDamage({
    baseStat,
    featureKeySigned16: toInt16(0xea6e),
    column: 4,
    slotRecord,
    itemBase,
    craftTable,
  });
}

export function clampDamageMinimum(minimum, maximum) {
  const cap = truncTowardZero(Number(maximum) * f32(0.8999999761581421));
  return Math.min(Number(minimum), cap);
}

export function modelSpawnAdjustDamage({
  kindRaw,
  activeGroup,
  dualHandFlag = 0,
  damageForSlot,
  notifyFlag = 0,
  sessionPresent = false,
}) {
  const queries = [];
  const writeSequence = [];
  const query = (slot, wantMax) => {
    queries.push({ slot, wantMax });
    return Math.trunc(damageForSlot(slot, wantMax));
  };
  let mainMinimum = 0;
  let mainMaximum = 0;
  let offhandMinimum = 0;
  let offhandMaximum = 0;
  if (activeGroup === 0) {
    mainMinimum = query(1, false);
    mainMaximum = query(1, true);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-raw' },
      { offset: 0x198, value: mainMaximum, phase: 'main-raw' },
    );
    mainMinimum = clampDamageMinimum(mainMinimum, mainMaximum);
    writeSequence.push({ offset: 0x194, value: mainMinimum, phase: 'main-clamp' });
    writeSequence.push(
      { offset: 0x1a4, value: 0, phase: 'offhand-clear' },
      { offset: 0x1a8, value: 0, phase: 'offhand-clear' },
    );
    if (dualHandFlag === 3) {
      offhandMinimum = query(0, false);
      offhandMaximum = query(0, true);
      writeSequence.push(
        { offset: 0x1a4, value: offhandMinimum, phase: 'offhand-raw' },
        { offset: 0x1a8, value: offhandMaximum, phase: 'offhand-raw' },
      );
      offhandMinimum = clampDamageMinimum(offhandMinimum, offhandMaximum);
      writeSequence.push({
        offset: 0x1a4,
        value: offhandMinimum,
        phase: 'offhand-clamp',
      });
    }
  } else if (activeGroup === 1) {
    mainMinimum = query(2, false);
    mainMaximum = query(2, true);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-raw' },
      { offset: 0x198, value: mainMaximum, phase: 'main-raw' },
    );
    mainMinimum = clampDamageMinimum(mainMinimum, mainMaximum);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-clamp' },
      { offset: 0x1a4, value: 0, phase: 'offhand-clear' },
      { offset: 0x1a8, value: 0, phase: 'offhand-clear' },
    );
  } else if (activeGroup === 2) {
    mainMinimum = query(3, false);
    mainMaximum = query(3, false);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-raw' },
      { offset: 0x198, value: mainMaximum, phase: 'main-raw' },
    );
    mainMinimum = clampDamageMinimum(mainMinimum, mainMaximum);
    writeSequence.push(
      { offset: 0x194, value: mainMinimum, phase: 'main-clamp' },
      { offset: 0x1a4, value: 0, phase: 'offhand-clear' },
      { offset: 0x1a8, value: 0, phase: 'offhand-clear' },
    );
  }
  const kindBase = Number(kindRaw) & 0xfffe;
  return {
    activeGroup,
    queries,
    writeSequence,
    fields: {
      0x194: mainMinimum,
      0x198: mainMaximum,
      0x1a4: offhandMinimum,
      0x1a8: offhandMaximum,
    },
    notifyEligible:
      kindBase === 2 && Number(notifyFlag) !== 0 && sessionPresent === true,
  };
}

export function modelNotifyFrame({
  damageFields,
  timecode = 0,
  queueIndex = 0,
}) {
  if (!Array.isArray(damageFields) || damageFields.length !== 4) {
    throw new E187Error(
      'notify-damage-fields-invalid',
      'damageFields must contain four u16 values',
    );
  }
  const payload = Buffer.alloc(8);
  damageFields.forEach((value, index) => {
    payload.writeUInt16LE(toUint16(value), index * 2);
  });
  const wire = Buffer.alloc(16);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x000c, 2);
  wire.writeUInt16LE(0x012f, 4);
  wire.writeUInt16LE(toUint16(timecode), 6);
  payload.copy(wire, 8);
  const recordStride = ((19 * 8) - 19) * 4;
  return {
    queueIndex: Number(queueIndex) >>> 0,
    queueIndexAddress: '0x083fd6c4',
    queueRootAddress: '0x083fd6c0',
    recordBaseAddress: '0x083fd6cc',
    recordStride,
    prefixBytes: 4,
    wireBytes: 16,
    wireOffsetInRecord: 4,
    copyByteLength: 16,
    passedSourceOffsetFromFieldArray: -8,
    uninitializedPrefixBytesRead: 8,
    headerOverwriteWireBytes: 8,
    payloadWireOffset: 8,
    payloadHex: payload.toString('hex'),
    wireHex: wire.toString('hex'),
    wire: [...wire],
  };
}

export function modelNumber({ lower, upper, randomValue }) {
  let minimum = Math.trunc(lower);
  let maximum = Math.trunc(upper);
  if (minimum > maximum) {
    [minimum, maximum] = [maximum, minimum];
  }
  const roll = Math.trunc(
    (Number(randomValue) * (maximum - minimum + 1)) / 2_147_483_648,
  );
  return {
    lower: minimum,
    upper: maximum,
    randomValue,
    result: minimum + roll,
  };
}

export function lookupItemRandomStatRow({
  category,
  level,
  randomStatTable,
}) {
  const categoryIndex = category === 1 ? 0 : category === 4 ? 1 : category === 5 ? 2 : -1;
  if (categoryIndex < 0) {
    return {
      supported: false,
      category,
      level,
      clampedLevel: clampInt(level, 1, 300),
      target: null,
      rowIndex: null,
      row: null,
    };
  }
  const clampedLevel = clampInt(level, 1, 300);
  const target = Math.floor((clampedLevel + 9) / 10) * 10;
  const rowIndex = categoryIndex * 30 + target / 10 - 1;
  return {
    supported: true,
    category,
    categoryIndex,
    level,
    clampedLevel,
    target,
    rowIndex,
    row: randomStatTable.rows[rowIndex],
  };
}

export function modelRandomStatSelection({
  category,
  itemWeaponCategoryRaw = 0,
  row,
  randomValues,
}) {
  const effectiveCategory = category === 4 && itemWeaponCategoryRaw === 0x0f
    ? 1
    : category;
  const accepted = [];
  const randomConsumptions = [];
  let randomCursor = 0;
  const consumeRandom = () => {
    if (randomCursor >= randomValues.length) {
      throw new E187Error(
        'random-sequence-exhausted',
        `needed random value at cursor ${randomCursor}`,
      );
    }
    const value = Number(randomValues[randomCursor]);
    randomCursor += 1;
    return value;
  };
  for (let index = 0; index < 16; index += 1) {
    const candidate = row.candidates[index];
    if (candidate.probability === 0) continue;
    if (index === 13 && effectiveCategory !== 1) continue;
    if ((index === 14 || index === 15) && effectiveCategory !== 4) continue;
    if (candidate.probability <= 10000) {
      const probabilityRoll = modelNumber({
        lower: 1,
        upper: 10000,
        randomValue: consumeRandom(),
      });
      randomConsumptions.push({
        purpose: 'probability',
        candidateIndex: index,
        randomValue: probabilityRoll.randomValue,
        roll: probabilityRoll.result,
        threshold: candidate.probability,
      });
      if (probabilityRoll.result > candidate.probability) continue;
    }
    const rawMin = index >= 13 ? -candidate.minimum : candidate.minimum;
    const valueRoll = modelNumber({
      lower: rawMin,
      upper: candidate.maximum,
      randomValue: consumeRandom(),
    });
    randomConsumptions.push({
      purpose: 'value',
      candidateIndex: index,
      randomValue: valueRoll.randomValue,
      lower: valueRoll.lower,
      upper: valueRoll.upper,
      value: valueRoll.result,
    });
    const count = accepted.length;
    accepted.push({
      countBeforeStore: count,
      candidateIndex: index,
      keySigned16: index - 0x159f,
      keyOffset: `slotRecord+0x${(0x1a + 2 * count).toString(16)}`,
      valueOffset: `slotRecord+0x${(0x2a + 2 * count).toString(16)}`,
      value: valueRoll.result,
    });
    if (accepted.length === 6) break;
  }
  return {
    sourceCategory: category,
    effectiveCategory,
    capReached: accepted.length === 6,
    acceptedCount: accepted.length,
    accepted,
    randomConsumptions,
    randomValuesConsumed: randomCursor,
  };
}

export function modelActiveSlotAllowed(slot, activeWeapon) {
  if (slot === 0 || slot === 1) return activeWeapon === 0;
  if (slot === 2) return activeWeapon === 1;
  if (slot === 3 || slot === 4) return activeWeapon === 2;
  return slot >= 5 && slot <= 21;
}

export function modelNpcAdjustEquipItems({
  activeWeapon,
  entries,
  initialFields = {},
}) {
  const fields = { ...initialFields };
  const acceptedSlots = [];
  const skippedSlots = [];
  const armorContributions = [];
  for (const entry of entries) {
    if (!modelActiveSlotAllowed(entry.slot, activeWeapon)) {
      skippedSlots.push(entry.slot);
      continue;
    }
    acceptedSlots.push(entry.slot);
    for (const [sourceHex, targetHex] of Object.entries(NPC_DELTA_BYTE_MAP)) {
      const source = Number(sourceHex);
      const target = Number(targetHex);
      const rawValue = entry.definitionByteFields?.[source];
      if (rawValue === undefined) continue;
      fields[target] = (fields[target] ?? 0) + toInt8(rawValue);
    }
    for (const [sourceHex, targetHex] of Object.entries(NPC_SIGNED16_TRANSFER_MAP)) {
      const source = Number(sourceHex);
      const target = Number(targetHex);
      const rawValue = entry.itemBaseFields?.[source];
      if (rawValue === undefined) continue;
      fields[target] = (fields[target] ?? 0) + toInt16(rawValue);
    }
    for (const [sourceHex, targetHex] of Object.entries(NPC_U16_TRANSFER_MAP)) {
      const source = Number(sourceHex);
      const target = Number(targetHex);
      const rawValue = entry.itemBaseFields?.[source];
      if (rawValue === undefined) continue;
      fields[target] = (fields[target] ?? 0) + toUint16(rawValue);
    }
    let armorContribution = 0;
    if (entry.definitionByte26 === 5) {
      armorContribution += toInt16(entry.rawArmorU16 ?? 0);
    }
    if (entry.categoryForArmor === 1) {
      armorContribution += Math.trunc(entry.armorAcResolved ?? 0);
    }
    if (armorContribution !== 0) {
      fields.curAC =
        (fields.curAC ?? 0) + armorContribution;
      armorContributions.push({
        slot: entry.slot,
        definitionByte26: entry.definitionByte26,
        rawArmor: entry.definitionByte26 === 5
          ? toInt16(entry.rawArmorU16 ?? 0)
          : 0,
        calcArmorAc: entry.categoryForArmor === 1
          ? Math.trunc(entry.armorAcResolved ?? 0)
          : 0,
        total: armorContribution,
      });
    }
  }
  return {
    activeWeapon,
    acceptedSlots,
    skippedSlots,
    armorContributions,
    fields,
    rollbackOnUnequip: false,
  };
}

export function modelNpcActiveWeaponTransition({
  oldActive,
  newActive,
  occupiedMask,
  casting = false,
}) {
  const occupied = new Set(
    Array.from({ length: 22 }, (_, slot) => slot)
      .filter((slot) => ((Number(occupiedMask) >>> slot) & 1) === 1),
  );
  const strip = [];
  const wear = [];
  let applied = false;
  let reason = null;
  if (oldActive === 0 && newActive === 1) {
    if (!occupied.has(2)) {
      reason = 'slot2-empty';
    } else if (occupied.has(0) && occupied.has(1)) {
      reason = 'both-slot0-and-slot1-occupied';
    } else {
      applied = true;
      for (const slot of [0, 1]) if (occupied.has(slot)) strip.push(slot);
      wear.push(2);
    }
  } else if (oldActive === 1 && newActive === 0) {
    if (occupied.has(2)) {
      reason = 'slot2-occupied';
    } else if (!occupied.has(0) && !occupied.has(1)) {
      reason = 'slot0-and-slot1-empty';
    } else {
      applied = true;
      for (const slot of [0, 1]) if (occupied.has(slot)) wear.push(slot);
    }
  } else {
    reason = oldActive === 2 || newActive === 2
      ? 'active2-not-supported'
      : 'unsupported-transition';
  }
  return {
    oldActive,
    newActive,
    activeAfter: applied ? newActive : oldActive,
    applied,
    strip,
    wear,
    castingInputIgnored: casting === true,
    reason,
  };
}

export function modelNpcEquipable({
  itemLevel,
  runtimeLevel,
  definitionBlock2c = 0,
  bitflagMatch,
  slotIntersectionCount,
  slotZeroWeaponRule,
  weaponTypeRaw,
  npcSkill0x12,
}) {
  if (itemLevel > runtimeLevel) {
    return { equipable: false, rejectionCode: 1, branch: 'item-level' };
  }
  if ((Number(definitionBlock2c) & 0x100) !== 0) {
    return { equipable: false, rejectionCode: 2, branch: 'definition-block-0x100' };
  }
  if (bitflagMatch !== 1) {
    return { equipable: false, rejectionCode: 3, branch: 'bitflag-and-idx' };
  }
  if (slotIntersectionCount === 0) {
    return { equipable: false, rejectionCode: 4, branch: 'slot-mask-empty' };
  }
  if (
    slotZeroWeaponRule === true
    && [1, 3, 5, 7, 9].includes(weaponTypeRaw)
    && npcSkill0x12 < 0
  ) {
    return { equipable: false, rejectionCode: 5, branch: 'slot0-negative-skill' };
  }
  return { equipable: true, rejectionCode: null, branch: null };
}

export function modelFindVacantEquip({
  occupiedMask,
  allowedMask = 0x3fffff,
}) {
  const vacancyMask = (Number(allowedMask) & ~Number(occupiedMask)) & 0x3fffff;
  if (vacancyMask === 0) {
    return { vacancyMask: 0, selectedSlot: -1 };
  }
  const selectedSlot = Math.floor(Math.log2(vacancyMask));
  return {
    vacancyMask,
    selectedSlot,
    selectedBitMask: 2 ** selectedSlot,
  };
}

export function modelNpcVacantRecordIndex(slotWord) {
  const numericWord = Number(slotWord) & 0xffff;
  return {
    slotWord: numericWord,
    recordIndex: numericWord - 1,
    recordOffsetFromRuntime:
      numericWord === 0 ? null : 0x708 + 84 * (numericWord - 1),
    pcRecordOffsetFromRuntime:
      numericWord === 0 ? null : 0xd30 + 84 * (numericWord - 1),
  };
}

export function modelFirstCandidateGate(candidateAvailable) {
  return {
    candidateAvailable,
    selected: candidateAvailable[0] === true ? 0 : null,
    laterCandidatesAttempted: false,
  };
}

export function modelAutoequipNpc({
  kindRaw,
  findItypeIndex,
  vacantSlot,
  lookCode,
}) {
  const kindBase = Number(kindRaw) & 0xfffe;
  if (kindBase !== 4 && kindBase !== 0x18) {
    return {
      handled: false,
      reason: 'non-npc-kind',
    };
  }
  if (findItypeIndex === -1) {
    return {
      handled: true,
      staticDefect: {
        unguardedInventoryMiss: true,
        writtenSlotWord: 0,
        recordIndexFromAddressing: -1,
        copyDestinationOffsetFromRuntime: 0x708 - 84,
        copyBytes: 84,
      },
    };
  }
  const slotWord = findItypeIndex + 1;
  return {
    handled: true,
    staticDefect: null,
    writtenSlotWord: slotWord,
    recordIndex: slotWord - 1,
    lookCodeOffset: `spawn+0x${(0xc0 + 4 * vacantSlot).toString(16)}`,
    lookCode,
    callsSpawnSetDirtyLook: true,
    copiesBytes: 84,
    clearsSourceBytes: 84,
    callsNpcAdjustEquipItemsAfterCopy: true,
  };
}

export function modelEquipSpawnNpcRoll({
  roll,
  dropMultiply = 100,
  slotPpm,
  itemId,
  itemResolved,
}) {
  const scaledRoll = Math.min(
    1_000_000,
    truncTowardZero(
      Number(roll) / (f32(0.01) * Number(dropMultiply)),
    ),
  );
  const hit = (
    scaledRoll <= slotPpm
    && itemId !== 0
    && itemResolved === true
  );
  return {
    roll,
    dropMultiply,
    floatFactor: f32(0.01) * dropMultiply,
    scaledRoll,
    slotPpm,
    itemId,
    itemResolved,
    hit,
  };
}

export function modelSpawnAdjustCurAc({
  spawnKindRaw,
  notifyFlag,
  skillRaw,
  baseAc,
}) {
  const kindBase = Number(spawnKindRaw) & 0xfffe;
  const skill = Math.max(0, truncTowardZero(skillRaw));
  const currentAc = Math.max(
    0,
    skill * 5 + (1 + truncTowardZero(skill * f32(0.01))) * baseAc,
  );
  const changed = currentAc !== baseAc;
  return {
    skill,
    baseAc,
    currentAc,
    changed,
    notifySent:
      kindBase === 2 && Number(notifyFlag) !== 0 && changed,
    notifiedBasicStatId: 0x0b,
  };
}

function decodeTableText(buffer) {
  return buffer
    .toString('utf8')
    .replace(/^\uFEFF/u, '')
    .replace(/\r?\n$/u, '');
}

export function parseStatBonusTable(buffer) {
  const lines = decodeTableText(buffer).split(/\r?\n/u);
  if (lines.length !== 256) {
    throw new E187Error(
      'stat-bonus-shape-invalid',
      `expected 256 lines, got ${lines.length}`,
    );
  }
  const headerCells = lines[0].split('\t');
  if (headerCells.length !== 33 || headerCells[0] !== 'stat') {
    throw new E187Error(
      'stat-bonus-header-invalid',
      `expected 33 columns, got ${headerCells.length}`,
    );
  }
  const fields = headerCells.slice(1);
  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split('\t');
    if (cells.length !== 33) {
      throw new E187Error(
        'stat-bonus-row-invalid',
        `row ${index + 1}: expected 33 cells, got ${cells.length}`,
      );
    }
    const stat = Number(cells[0]);
    if (stat !== index + 1) {
      throw new E187Error(
        'stat-bonus-label-invalid',
        `row ${index + 1}: expected stat ${index + 1}, got ${cells[0]}`,
      );
    }
    const values = cells.slice(1).map(Number);
    if (values.some((value) => !Number.isFinite(value))) {
      throw new E187Error(
        'stat-bonus-value-invalid',
        `row ${index + 1} contains a non-finite value`,
      );
    }
    return { stat, values };
  });
  return {
    header: headerCells,
    fields,
    fieldCount: fields.length,
    rowCount: rows.length,
    fieldIndexByName: Object.fromEntries(
      fields.map((name, index) => [name, index]),
    ),
    rows,
  };
}

export function parseItemRandomStatTable(buffer) {
  const lines = decodeTableText(buffer).split(/\r?\n/u);
  if (lines.length !== 91) {
    throw new E187Error(
      'item-random-stat-shape-invalid',
      `expected 91 lines, got ${lines.length}`,
    );
  }
  const headerCells = lines[0].split('\t');
  if (headerCells.length !== 51) {
    throw new E187Error(
      'item-random-stat-header-invalid',
      `expected 51 columns, got ${headerCells.length}`,
    );
  }
  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split('\t');
    if (cells.length !== 51) {
      throw new E187Error(
        'item-random-stat-row-invalid',
        `row ${index + 1}: expected 51 cells, got ${cells.length}`,
      );
    }
    const numeric = cells.map(Number);
    if (numeric.some((value) => !Number.isInteger(value))) {
      throw new E187Error(
        'item-random-stat-value-invalid',
        `row ${index + 1} contains a non-integer value`,
      );
    }
    const candidates = [];
    for (let candidateIndex = 0; candidateIndex < 16; candidateIndex += 1) {
      const offset = 3 + candidateIndex * 3;
      candidates.push({
        probability: numeric[offset],
        minimum: numeric[offset + 1],
        maximum: numeric[offset + 2],
      });
    }
    return {
      index: index + 1,
      dummy: numeric[0],
      category: numeric[1],
      targetLevel: numeric[2],
      candidates,
    };
  });
  const categories = [...new Set(rows.map((row) => row.category))].sort(
    (left, right) => left - right,
  );
  const perCategoryCounts = Object.fromEntries(
    categories.map((category) => [
      category,
      rows.filter((row) => row.category === category).length,
    ]),
  );
  return {
    header: headerCells,
    columnCount: headerCells.length,
    rowCount: rows.length,
    candidateCount: 16,
    categories,
    perCategoryCounts,
    rows,
  };
}

export function parseCraftItemGradeTable(buffer) {
  const lines = decodeTableText(buffer).split(/\r?\n/u);
  if (lines.length !== 11) {
    throw new E187Error(
      'craft-grade-shape-invalid',
      `expected 11 lines, got ${lines.length}`,
    );
  }
  const headerCells = lines[0]
    .trim()
    .split('\t')
    .map((cell) => cell.trim());
  if (headerCells.length !== 8) {
    throw new E187Error(
      'craft-grade-header-invalid',
      `expected label plus 7 columns, got ${headerCells.length}`,
    );
  }
  const rows = lines.slice(1).map((line, index) => {
    const cells = line
      .trim()
      .split('\t')
      .map((cell) => cell.trim());
    if (cells.length !== 8) {
      throw new E187Error(
        'craft-grade-row-invalid',
        `row ${index + 1}: expected label plus 7 values, got ${cells.length}`,
      );
    }
    const values = cells.slice(1).map(Number);
    if (values.some((value) => !Number.isFinite(value))) {
      throw new E187Error(
        'craft-grade-value-invalid',
        `row ${index + 1} contains a non-finite value`,
      );
    }
    return {
      label: Number(cells[0]),
      values,
      float32Values: values.map(f32),
    };
  });
  if (rows.some((row, index) => row.label !== (index + 1) * 10)) {
    throw new E187Error(
      'craft-grade-label-invalid',
      'expected labels 10,20,...,100',
    );
  }
  return {
    header: headerCells,
    fieldHeaders: headerCells.slice(1),
    fieldCount: 7,
    rowCount: rows.length,
    rowBytesInMemory: 28,
    rows,
  };
}

function census(rows, fieldName) {
  const counts = new Map();
  for (const row of rows) {
    const key = String(row[fieldName]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()]
      .sort(([left], [right]) => Number(left) - Number(right))
      .map(([key, count]) => [key, count]),
  );
}

export function parseGameDatabase(buffers) {
  const mobDefinition = parseLegacyFrm(buffers.get('mob_frm'));
  const mobTable = readLegacyTableBuffers(
    buffers.get('mob_frm'),
    buffers.get('mob_myd'),
  );
  const itemDefinition = parseLegacyFrm(buffers.get('item_frm'));
  const itemTable = readLegacyTableBuffers(
    buffers.get('item_frm'),
    buffers.get('item_myd'),
  );
  const mobColumnOffsets = Object.fromEntries(
    mobDefinition.columns
      .filter((column) => ['type', 'active_weapon', 'level_min', 'level_max'].includes(column.name))
      .map((column) => [column.name, column.dataOffset]),
  );
  const itemColumnOffsets = Object.fromEntries(
    itemDefinition.columns
      .filter((column) => [
        'category',
        'attribute',
        'weapon_type',
        'weapon_damage_min',
        'weapon_damage_max',
        'attack_delay',
        'attack_range',
        'slot',
        'armor_ac',
      ].includes(column.name))
      .map((column) => [column.name, column.dataOffset]),
  );
  return {
    mob: {
      physicalRowCount: mobTable.physicalRowCount,
      activeRowCount: mobTable.rows.length,
      recordLength: mobTable.recordLength,
      columnCount: mobTable.columns.length,
      columnOffsets: mobColumnOffsets,
      activeWeaponCensus: census(mobTable.rows, 'active_weapon'),
      typeCensus: census(mobTable.rows, 'type'),
    },
    item: {
      physicalRowCount: itemTable.physicalRowCount,
      activeRowCount: itemTable.rows.length,
      recordLength: itemTable.recordLength,
      columnCount: itemTable.columns.length,
      columnOffsets: itemColumnOffsets,
      categoryCensus: census(itemTable.rows, 'category'),
      weaponTypeCensus: census(itemTable.rows, 'weapon_type'),
    },
  };
}

function rawVirtualAnchor(image, spec) {
  const bytes = image.readVirtual(spec.address, spec.bytes);
  const digest = sha256(bytes);
  if (digest !== spec.sha256) {
    throw new E187Error(
      'binary-anchor-mismatch',
      `${spec.id}: expected ${spec.sha256}, got ${digest}`,
    );
  }
  return {
    id: spec.id,
    address: hex32(spec.address),
    bytes: spec.bytes,
    sha256: digest,
    hex: bytes.toString('hex'),
    role: spec.role,
  };
}

export function verifySymbolPins(image, symbols) {
  const entries = [];
  for (const pinSpec of [
    ...PRIMARY_SYMBOL_PINS,
    ...CORROBORATING_SYMBOL_PINS,
  ]) {
    const symbol = symbols.get(pinSpec.name);
    if (!symbol) {
      throw new E187Error(
        'symbol-missing',
        `${pinSpec.name}: absent from .symtab`,
      );
    }
    if (symbol.address !== pinSpec.address || symbol.size !== pinSpec.size) {
      throw new E187Error(
        'symbol-metadata-mismatch',
        `${pinSpec.name}: expected ${hex32(pinSpec.address)}/${pinSpec.size}, got ${hex32(symbol.address)}/${symbol.size}`,
      );
    }
    const bytes = image.readVirtual(symbol.address, symbol.size);
    const digest = sha256(bytes);
    if (digest !== pinSpec.sha256) {
      throw new E187Error(
        'symbol-digest-mismatch',
        `${pinSpec.name}: expected ${pinSpec.sha256}, got ${digest}`,
      );
    }
    entries.push({
      id: pinSpec.id,
      name: pinSpec.name,
      address: hex32(pinSpec.address),
      bytes: pinSpec.size,
      sha256: digest,
      role: pinSpec.role,
      pinClass: PRIMARY_SYMBOL_PINS.includes(pinSpec)
        ? 'primary'
        : 'corroborating',
      symtabMatched: true,
      rawSliceMatched: true,
    });
  }
  return entries;
}

export function scanDirectCalls(image, startAddress, byteLength) {
  const bytes = image.readVirtual(startAddress, byteLength);
  const calls = [];
  for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xe8) continue;
    const relative = bytes.readInt32LE(offset + 1);
    calls.push({
      site: (startAddress + offset) >>> 0,
      target: (startAddress + offset + 5 + relative) >>> 0,
    });
  }
  return calls;
}

export const SPAWN_PIPELINE_SPECS = Object.freeze([
  Object.freeze({ name: 'make_spawn_npc', address: 0x08089e24 }),
  Object.freeze({ name: 'add_spawn', address: 0x08088868 }),
  Object.freeze({ name: 'equip_spawn_npc', address: 0x0808b570 }),
  Object.freeze({ name: 'spawn_adjust_basicstats', address: 0x080892c4 }),
  Object.freeze({ name: 'spawn_adjust_cmaxhp', address: 0x0808e8e4 }),
  Object.freeze({ name: 'spawn_adjust_cmaxmana', address: 0x0808e978 }),
  Object.freeze({ name: 'spawn_adjust_cmaxstam', address: 0x0808ea0c }),
  Object.freeze({ name: 'spawn_adjust_curAC', address: 0x0808e804 }),
  Object.freeze({ name: 'spawn_adjust_delay', address: 0x0808eaa0 }),
  Object.freeze({ name: 'spawn_adjust_damage', address: 0x0808ed44 }),
  Object.freeze({ name: 'spawn_adjust_hittype', address: 0x0808f0a4 }),
  Object.freeze({ name: 'spawn_change_modspeed', address: 0x080c20b8 }),
  Object.freeze({ name: 'spawn_set_dirty_all', address: 0x080b4434 }),
]);

export function collectSpawnPipeline(image, symbols) {
  const caller = PRIMARY_SYMBOL_PINS.find(
    (entry) => entry.name === 'make_spawn_npc_announce',
  );
  const calls = scanDirectCalls(image, caller.address, caller.size);
  const byTarget = new Map(calls.map((entry) => [entry.target, entry]));
  const resolved = SPAWN_PIPELINE_SPECS.map((spec) => {
    const symbol = symbols.get(spec.name);
    if (!symbol || symbol.address !== spec.address) {
      throw new E187Error(
        'pipeline-symbol-mismatch',
        `${spec.name}: expected ${hex32(spec.address)}, got ${symbol ? hex32(symbol.address) : 'missing'}`,
      );
    }
    const call = byTarget.get(spec.address);
    if (!call) {
      throw new E187Error(
        'pipeline-call-missing',
        `${spec.name} at ${hex32(spec.address)}`,
      );
    }
    return {
      order: null,
      name: spec.name,
      target: hex32(spec.address),
      callSite: hex32(call.site),
    };
  });
  const orderedTargets = calls
    .filter((call) => SPAWN_PIPELINE_SPECS.some((spec) => spec.address === call.target))
    .map((call) => call.target);
  const expectedTargets = SPAWN_PIPELINE_SPECS.map((spec) => spec.address);
  if (JSON.stringify(orderedTargets) !== JSON.stringify(expectedTargets)) {
    throw new E187Error(
      'pipeline-order-mismatch',
      `expected ${JSON.stringify(expectedTargets)}, got ${JSON.stringify(orderedTargets)}`,
    );
  }
  return resolved.map((entry, index) => ({
    ...entry,
    order: index + 1,
  }));
}

export function collectBinaryAnchors(image, symbols) {
  const constantAnchors = CONSTANT_ANCHOR_SPECS.map(
    (spec) => rawVirtualAnchor(image, spec),
  );
  const opcodeAnchors = OPCODE_ANCHOR_SPECS.map(
    (spec) => rawVirtualAnchor(image, spec),
  );
  const damageConstants = image.readVirtual(0x0814e198, 12);
  const floatValues = {
    hundred: damageConstants.readFloatLE(0),
    onePercent: damageConstants.readFloatLE(4),
    oneTenth: damageConstants.readFloatLE(8),
    minimumDamageRatio: image.readVirtual(0x0814ce68, 4).readFloatLE(0),
    npcWeaponRatio: image.readVirtual(0x0814e808, 4).readFloatLE(0),
    rangeMultiplier: image.readVirtual(0x0814ce78, 4).readFloatLE(0),
  };
  const slotMaskBytes = image.readVirtual(0x08167980, 88);
  const slotMasks = Array.from({ length: 22 }, (_, slot) => (
    slotMaskBytes.readUInt32LE(slot * 4)
  ));
  if (slotMasks.some((mask, slot) => mask !== 2 ** slot)) {
    throw new E187Error(
      'slot-mask-table-mismatch',
      `expected 1<<slot for slots 0..21, got ${JSON.stringify(slotMasks)}`,
    );
  }
  const symbolPins = verifySymbolPins(image, symbols);
  const spawnPipeline = collectSpawnPipeline(image, symbols);
  return {
    constantAnchors,
    opcodeAnchors,
    floatValues,
    slotMasks,
    symbolPins,
    spawnPipeline,
  };
}

export function parsePinnedTables(buffers) {
  const statBonus = parseStatBonusTable(buffers.get('stat_bonus'));
  const itemRandomStat = parseItemRandomStatTable(
    buffers.get('item_random_stat'),
  );
  const craftItemGrade = parseCraftItemGradeTable(
    buffers.get('craft_item_grade'),
  );
  return {
    statBonus,
    itemRandomStat,
    craftItemGrade,
  };
}

export function buildModelFixtures(tables) {
  const craftTable = tables.craftItemGrade;
  const randomStatTable = tables.itemRandomStat;
  const hittypeByWeaponCategory = Array.from({ length: 22 }, (_, index) => ({
    categoryRaw: index + 1,
    hittype: weaponCategoryHittype(index + 1),
  }));
  const hittypeFixtures = {
    categoryMap: hittypeByWeaponCategory,
    outOfRange: {
      zero: weaponCategoryHittype(0),
      twentyThree: weaponCategoryHittype(23),
    },
    playerEmptyBaseZero: modelEmptySlotHittype({
      kindRaw: 2,
      baseHittype: 0,
    }),
    playerEmptyBaseNonzero: modelEmptySlotHittype({
      kindRaw: 2,
      baseHittype: 5,
    }),
    npcEmpty: modelEmptySlotHittype({ kindRaw: 4, baseHittype: 0 }),
    npcEmptyTwentyFour: modelEmptySlotHittype({
      kindRaw: 0x18,
      baseHittype: 0,
    }),
    unsupportedKind: modelSlotHittype({
      kindRaw: 0x16,
      occupied: true,
      categoryRaw: 4,
    }),
  };
  const adjustHittypeFixtures = {
    group0: modelSpawnAdjustHittype({
      activeWeapon: 0,
      kindRaw: 2,
      baseHittype: 0,
      slots: {
        0: { occupied: true, categoryRaw: 5 },
        1: { occupied: true, categoryRaw: 3 },
      },
    }),
    group0DualEmptyOffhand: modelSpawnAdjustHittype({
      activeWeapon: 0,
      kindRaw: 4,
      baseHittype: 0,
      slots: {
        1: { occupied: false, categoryRaw: 0 },
      },
    }),
    group1: modelSpawnAdjustHittype({
      activeWeapon: 1,
      kindRaw: 2,
      slots: {
        2: { occupied: true, categoryRaw: 12 },
      },
    }),
    group2: modelSpawnAdjustHittype({
      activeWeapon: 2,
      kindRaw: 4,
      slots: {
        3: { occupied: true, categoryRaw: 9 },
        4: { occupied: true, categoryRaw: 11 },
      },
    }),
    invalidPreserves: modelSpawnAdjustHittype({
      activeWeapon: 10,
      slots: {},
    }),
  };
  const mobSampleCacheFixtures = {
    integral: modelMobSampleDamageCache({
      sampleDelay: 50,
      baseDelay: 100,
      sampleMin: 10,
      sampleMax: 20,
      baseMin: 20,
      baseMax: 40,
    }),
    fractionalTruncation: modelMobSampleDamageCache({
      sampleDelay: 25,
      baseDelay: 80,
      sampleMin: 15,
      sampleMax: 19,
      baseMin: 33,
      baseMax: 37,
    }),
  };
  const npcDamageFixtures = {
    nullRuntime: modelNpcDamage({ runtimePresent: false }),
    emptySlot: modelNpcDamage({
      occupied: false,
      baseMin: 10,
      baseMax: 20,
      level: 5,
      minStatBonus: 100,
      maxStatBonus: 100,
    }),
    weaponAndBase: modelNpcDamage({
      occupied: true,
      categoryRaw: 4,
      baseMin: 10,
      baseMax: 20,
      weaponMin: 100,
      weaponMax: 200,
      level: 5,
      minStatBonus: 100,
      maxStatBonus: 100,
    }),
    categoryBlocked: modelNpcDamage({
      occupied: true,
      categoryRaw: 15,
      baseMin: 10,
      baseMax: 20,
      weaponMin: 100,
      weaponMax: 200,
      level: 5,
    }),
  };
  const delayFixtures = {
    originPcUnarmedZero: modelOriginDelay({
      kindRaw: 2,
      occupied: false,
      rawSkill: 0,
    }),
    originPcUnarmedNegativeSkill: modelOriginDelay({
      kindRaw: 2,
      occupied: false,
      rawSkill: -1000,
    }),
    originPcWeapon: modelOriginDelay({
      kindRaw: 2,
      occupied: true,
      categoryRaw: 4,
      delayByte: 37,
    }),
    originPcBlockedCategory: modelOriginDelay({
      kindRaw: 2,
      occupied: true,
      categoryRaw: 15,
      delayByte: 37,
    }),
    originNpcCache: modelOriginDelay({
      kindRaw: 4,
      runtimePresent: true,
      npcCacheDelay: 52,
    }),
    originNpcNullRuntime: modelOriginDelay({
      kindRaw: 4,
      runtimePresent: false,
      npcCacheDelay: 52,
    }),
    originUnsupportedKind: modelOriginDelay({
      kindRaw: 0x16,
      occupied: true,
      delayByte: 37,
    }),
    npcDelayEmpty: modelNpcDelay({ emptyDelay: 52 }),
    npcDelayWeapon: modelNpcDelay({
      occupied: true,
      categoryRaw: 4,
      delayByte: 37,
    }),
    npcDelayBlocked: modelNpcDelay({
      occupied: true,
      categoryRaw: 0,
      delayByte: 37,
    }),
    adjustMode0: modelSpawnAdjustDelay({
      activeWeapon: 0,
      modifierA: 10,
      modifierB: 15,
      originBySlot: { 0: 40, 1: 50 },
    }),
    adjustMode1: modelSpawnAdjustDelay({
      activeWeapon: 1,
      modifierA: 10,
      modifierB: 15,
      originBySlot: { 2: 70 },
    }),
    adjustMode2: modelSpawnAdjustDelay({
      activeWeapon: 2,
      modifierA: 10,
      modifierB: 15,
      originBySlot: { 3: 80 },
    }),
    adjustNegativeClamp: modelSpawnAdjustDelay({
      activeWeapon: 1,
      modifierA: -200,
      modifierB: 0,
      originBySlot: { 2: 50 },
    }),
    adjustPositiveClamp: modelSpawnAdjustDelay({
      activeWeapon: 1,
      modifierA: 200,
      modifierB: 0,
      originBySlot: { 2: 50 },
    }),
    adjustSkip: modelSpawnAdjustDelay({
      flag: 0x200,
      activeWeapon: 0,
      originBySlot: { 0: 40, 1: 50 },
    }),
    adjustInvalidMode: modelSpawnAdjustDelay({
      activeWeapon: 10,
      originBySlot: { 0: 40, 1: 50 },
    }),
  };
  const rangeRecords = [
    { itemId: 101, rangeU16: 1 },
    { itemId: 102, rangeU16: 2 },
    { itemId: 103, rangeU16: 3 },
    { itemId: 104, rangeU16: 4 },
    { itemId: 105, rangeU16: 9 },
  ];
  const rangeItems = {
    101: { rangeU16: 1 },
    102: { rangeU16: 2 },
    103: { rangeU16: 3 },
    104: { rangeU16: 4 },
    105: { rangeU16: 9 },
  };
  const rangeFixtures = {
    pcGroup0Max: modelActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 0,
      slotWords: [1, 2],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    pcGroup1: modelActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 1,
      slotWords: [0, 0, 3],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    pcGroup2Slot3Only: modelActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 2,
      slotWords: [0, 0, 0, 4, 5],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    npcGroup2Slot3Only: modelActiveWeaponAttackRange({
      spawnKindRaw: 4,
      activeWeapon: 2,
      slotWords: [0, 0, 0, 2, 5],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    modeTwentyFourRejected: modelActiveWeaponAttackRange({
      spawnKindRaw: 0x18,
      activeWeapon: 0,
      slotWords: [1, 2],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
    emptyGroupReturnsZero: modelActiveWeaponAttackRange({
      spawnKindRaw: 2,
      activeWeapon: 1,
      slotWords: [0, 0, 0],
      records: rangeRecords,
      itemBases: rangeItems,
    }),
  };
  const craftAndFeatureFixtures = {
    craftNeutralGrade100: modelCraftBonus({
      grade: 100,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftLowGrade96: modelCraftBonus({
      grade: 96,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftHighGrade111: modelCraftBonus({
      grade: 111,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftGrade112: modelCraftBonus({
      grade: 112,
      tierRaw: 40,
      column: 0,
      craftTable,
    }),
    craftTierClampLow: modelCraftBonus({
      grade: 103,
      tierRaw: 0,
      column: 1,
      craftTable,
    }),
    weaponFeatureMatched: modelWeaponDamage({
      baseStat: 100,
      minimum: true,
      slotRecord: {
        grade: 103,
        randomStats: [
          { keySigned16: toInt16(0xea6e), valueSigned16: 20 },
          { keySigned16: toInt16(0xea6f), valueSigned16: 30 },
          { keySigned16: -0x1591, valueSigned16: -20 },
        ],
      },
      itemBase: { tierU16: 40 },
      craftTable,
    }),
    weaponFeatureFallback: modelWeaponDamage({
      baseStat: 100,
      minimum: false,
      slotRecord: {
        grade: 103,
        randomStats: [
          { keySigned16: -0x1591, valueSigned16: -20 },
        ],
      },
      itemBase: { tierU16: 40 },
      craftTable,
    }),
    armorFeatureMatched: modelArmorAc({
      baseStat: 100,
      slotRecord: {
        grade: 103,
        randomStats: [
          { keySigned16: toInt16(0xea6e), valueSigned16: 20 },
        ],
      },
      itemBase: { tierU16: 40 },
      craftTable,
    }),
  };
  const damageFixtures = {
    group0WithOffhand: modelSpawnAdjustDamage({
      kindRaw: 2,
      activeGroup: 0,
      dualHandFlag: 3,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => {
        if (slot === 1) return wantMax ? 61 : 45;
        if (slot === 0) return wantMax ? 55 : 20;
        return 0;
      },
    }),
    group1NoOffhand: modelSpawnAdjustDamage({
      kindRaw: 2,
      activeGroup: 1,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => (slot === 2 && wantMax ? 58 : 43),
    }),
    group2TwoMinimumCalls: modelSpawnAdjustDamage({
      kindRaw: 2,
      activeGroup: 2,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: () => 100,
    }),
    group2ClampFinite: modelSpawnAdjustDamage({
      kindRaw: 4,
      activeGroup: 2,
      notifyFlag: 1,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => {
        if (wantMax) return 0;
        return slot === 3 ? 42 : 66;
      },
    }),
    notifySuppressedInitialSpawn: modelSpawnAdjustDamage({
      kindRaw: 2,
      activeGroup: 0,
      notifyFlag: 0,
      sessionPresent: true,
      damageForSlot: (slot, wantMax) => (wantMax ? 61 : 45),
    }),
  };
  const notifyFrame = modelNotifyFrame({
    damageFields: [100, 200, 300, 400],
    timecode: 0x1234,
    queueIndex: 3,
  });
  const randomLookupFixtures = {
    category1Level1: lookupItemRandomStatRow({
      category: 1,
      level: 1,
      randomStatTable,
    }),
    category1Level10: lookupItemRandomStatRow({
      category: 1,
      level: 10,
      randomStatTable,
    }),
    category4Level300: lookupItemRandomStatRow({
      category: 4,
      level: 300,
      randomStatTable,
    }),
    category5Level251: lookupItemRandomStatRow({
      category: 5,
      level: 251,
      randomStatTable,
    }),
    category5Level999: lookupItemRandomStatRow({
      category: 5,
      level: 999,
      randomStatTable,
    }),
    unsupportedCategory: lookupItemRandomStatRow({
      category: 3,
      level: 10,
      randomStatTable,
    }),
  };
  const syntheticRow = {
    index: 1,
    dummy: 1,
    category: 4,
    targetLevel: 10,
    candidates: Array.from({ length: 16 }, (_, index) => ({
      probability: index === 13 ? 0 : 2000,
      minimum: index >= 13 ? -20 : -1,
      maximum: index >= 13 ? 20 : 1,
    })),
  };
  syntheticRow.candidates[13].probability = 0;
  syntheticRow.candidates[14].probability = 2000;
  syntheticRow.candidates[15].probability = 2000;
  const randomSelectionFixtures = {
    capSixCategoryFour: modelRandomStatSelection({
      category: 4,
      row: syntheticRow,
      randomValues: Array(14).fill(0),
    }),
    categoryTransformToArmor: modelRandomStatSelection({
      category: 4,
      itemWeaponCategoryRaw: 0x0f,
      row: {
        candidates: Array.from({ length: 16 }, (_, index) => ({
          probability: index === 13 ? 10000 : index === 14 || index === 15 ? 10000 : 0,
          minimum: 20,
          maximum: 20,
        })),
      },
      randomValues: Array(8).fill(0x3fffffff),
    }),
    probabilityAboveTenThousandSkipsRng: modelRandomStatSelection({
      category: 5,
      row: {
        candidates: [
          { probability: 10001, minimum: -2, maximum: 2 },
          ...Array.from({ length: 15 }, () => ({
            probability: 0,
            minimum: 0,
            maximum: 0,
          })),
        ],
      },
      randomValues: [0x40000000],
    }),
    negativeValueTruncation: modelRandomStatSelection({
      category: 5,
      row: {
        candidates: [
          { probability: 10000, minimum: -1, maximum: 1 },
          ...Array.from({ length: 15 }, () => ({
            probability: 0,
            minimum: 0,
            maximum: 0,
          })),
        ],
      },
      randomValues: [0, 2_147_483_647],
    }),
    noEligibleCandidates: modelRandomStatSelection({
      category: 1,
      row: {
        candidates: Array.from({ length: 16 }, () => ({
          probability: 0,
          minimum: 0,
          maximum: 0,
        })),
      },
      randomValues: [],
    }),
  };
  const numberFixtures = [
    modelNumber({ lower: 1, upper: 10000, randomValue: 0 }),
    modelNumber({ lower: 1, upper: 10000, randomValue: 2_147_483_647 }),
    modelNumber({ lower: 10, upper: -10, randomValue: 1_073_741_824 }),
  ];
  const transitionFixtures = {
    zeroToOne: modelNpcActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      occupiedMask: (1 << 1) | (1 << 2),
      casting: true,
    }),
    zeroToOneRejectedBoth: modelNpcActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      occupiedMask: (1 << 0) | (1 << 1) | (1 << 2),
    }),
    zeroToOneRejectedMissing: modelNpcActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      occupiedMask: 1 << 0,
    }),
    oneToZero: modelNpcActiveWeaponTransition({
      oldActive: 1,
      newActive: 0,
      occupiedMask: 1 << 0,
      casting: true,
    }),
    oneToZeroRejected: modelNpcActiveWeaponTransition({
      oldActive: 1,
      newActive: 0,
      occupiedMask: (1 << 0) | (1 << 2),
    }),
    group2Unsupported: modelNpcActiveWeaponTransition({
      oldActive: 2,
      newActive: 0,
      occupiedMask: (1 << 0) | (1 << 3),
    }),
  };
  const equipableFixtures = {
    accepted: modelNpcEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      definitionBlock2c: 0,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
      slotZeroWeaponRule: true,
      weaponTypeRaw: 2,
      npcSkill0x12: 0,
    }),
    level: modelNpcEquipable({
      itemLevel: 11,
      runtimeLevel: 10,
      definitionBlock2c: 0,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
    }),
    definitionBlock: modelNpcEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      definitionBlock2c: 0x100,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
    }),
    bitflag: modelNpcEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      bitflagMatch: 0,
      slotIntersectionCount: 1,
    }),
    slotMask: modelNpcEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      bitflagMatch: 1,
      slotIntersectionCount: 0,
    }),
    slotZeroNegativeSkill: modelNpcEquipable({
      itemLevel: 10,
      runtimeLevel: 10,
      bitflagMatch: 1,
      slotIntersectionCount: 1,
      slotZeroWeaponRule: true,
      weaponTypeRaw: 7,
      npcSkill0x12: -1,
    }),
  };
  const equipmentLookupFixtures = {
    descendingVacancy: modelFindVacantEquip({
      occupiedMask: (1 << 1) | (1 << 3),
      allowedMask: (1 << 0) | (1 << 1) | (1 << 2) | (1 << 3),
    }),
    noVacancy: modelFindVacantEquip({
      occupiedMask: (1 << 0) | (1 << 1),
      allowedMask: (1 << 0) | (1 << 1),
    }),
    npcWordOne: modelNpcVacantRecordIndex(1),
    npcWordFive: modelNpcVacantRecordIndex(5),
    pcWordFive: modelNpcVacantRecordIndex(5),
    firstCandidateFails: modelFirstCandidateGate([false, true, true]),
    firstCandidateSucceeds: modelFirstCandidateGate([true, false]),
    autoequipValid: modelAutoequipNpc({
      kindRaw: 4,
      findItypeIndex: 4,
      vacantSlot: 2,
      lookCode: 0x1a2b3c4d,
    }),
    autoequipMissDefect: modelAutoequipNpc({
      kindRaw: 4,
      findItypeIndex: -1,
      vacantSlot: 0,
      lookCode: 0,
    }),
  };
  const equipRollFixtures = {
    boundary3000: modelEquipSpawnNpcRoll({
      roll: 3000,
      dropMultiply: 100,
      slotPpm: 3000,
      itemId: 1001,
      itemResolved: true,
    }),
    boundary3001: modelEquipSpawnNpcRoll({
      roll: 3001,
      dropMultiply: 100,
      slotPpm: 3000,
      itemId: 1001,
      itemResolved: true,
    }),
    scaledDouble: modelEquipSpawnNpcRoll({
      roll: 6000,
      dropMultiply: 200,
      slotPpm: 3000,
      itemId: 1001,
      itemResolved: true,
    }),
    scaledCap: modelEquipSpawnNpcRoll({
      roll: 1_000_000,
      dropMultiply: 50,
      slotPpm: 1_000_000,
      itemId: 1001,
      itemResolved: true,
    }),
    unresolvedItem: modelEquipSpawnNpcRoll({
      roll: 1,
      dropMultiply: 100,
      slotPpm: 1_000_000,
      itemId: 5288,
      itemResolved: false,
    }),
  };
  const npcAdjustEquipFixtures = {
    activeZeroFilters: modelNpcAdjustEquipItems({
      activeWeapon: 0,
      entries: [
        {
          slot: 1,
          definitionByteFields: {
            0x4c: 3,
            0x4d: -2,
          },
          itemBaseFields: {
            0x56: 120,
            0x60: 500,
          },
          definitionByte26: 5,
          rawArmorU16: 20,
          categoryForArmor: 0,
        },
        {
          slot: 2,
          definitionByteFields: { 0x4c: 99 },
          itemBaseFields: { 0x56: 999 },
          definitionByte26: 1,
          rawArmorU16: 0,
          categoryForArmor: 1,
          armorAcResolved: 44,
        },
        {
          slot: 5,
          definitionByteFields: { 0x55: 4 },
          itemBaseFields: { 0x5e: 300 },
          definitionByte26: 1,
          categoryForArmor: 1,
          armorAcResolved: 12,
        },
      ],
      initialFields: { curAC: 10 },
    }),
  };
  const acFixtures = {
    playerSkillTen: modelSpawnAdjustCurAc({
      spawnKindRaw: 2,
      notifyFlag: 1,
      skillRaw: 10,
      baseAc: 20,
    }),
    playerNoNotify: modelSpawnAdjustCurAc({
      spawnKindRaw: 2,
      notifyFlag: 0,
      skillRaw: 10,
      baseAc: 20,
    }),
    npcSkillNegative: modelSpawnAdjustCurAc({
      spawnKindRaw: 4,
      notifyFlag: 1,
      skillRaw: -5,
      baseAc: 20,
    }),
  };
  return {
    hittypeFixtures,
    adjustHittypeFixtures,
    mobSampleCacheFixtures,
    npcDamageFixtures,
    delayFixtures,
    rangeFixtures,
    craftAndFeatureFixtures,
    damageFixtures,
    notifyFrame,
    randomLookupFixtures,
    randomSelectionFixtures,
    numberFixtures,
    transitionFixtures,
    equipableFixtures,
    equipmentLookupFixtures,
    equipRollFixtures,
    npcAdjustEquipFixtures,
    acFixtures,
  };
}

export const ARTIFACT_PURPOSES = Object.freeze({
  'evidence.json':
    'Bind E187 input pins, ELF symbol and raw-opcode evidence, table/data summaries and assay totals.',
  'npc-equipment-active-weapon-contract.json':
    'Define NPC 84-byte item-instance and 184-byte ItemBase ownership, vacancy, eligibility, active weapon, random-stat, craft and AC contracts.',
  'combat-cache-contract.json':
    'Define hittype, damage, delay, range, AC, notification and queue cache contracts with corrected slot and stride findings.',
  'combat-outcome-matrix.json':
    'Record deterministic E187 fixtures and real Mob/Item/table census evidence while retaining all runtime boundaries open.',
  'implementation-contract.json':
    'Translate static findings into ordered implementation requirements, acceptance vectors and open residuals.',
  'manifest.json':
    'Bind the five non-manifest E187 content artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
});

function artifactBase(artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[artifact],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    purpose,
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
  };
}

function tableSummary(tables) {
  const statBonus = tables.statBonus;
  const randomStat = tables.itemRandomStat;
  const craft = tables.craftItemGrade;
  const statValues = Object.fromEntries(
    [80, 100, 110, 120, 150, 200, 255].map((stat) => {
      const row = statBonus.rows[stat - 1];
      return [
        stat,
        {
          strRangeMaxDam: row.values[24],
          dexRangeMinDam: row.values[25],
        },
      ];
    }),
  );
  return {
    statBonus: {
      rowCount: statBonus.rowCount,
      fieldCount: statBonus.fieldCount,
      fields: [...statBonus.fields],
      keyFields: {
        statTableIndex24: {
          fieldIndex: 24,
          name: statBonus.fields[24],
        },
        statTableIndex25: {
          fieldIndex: 25,
          name: statBonus.fields[25],
        },
      },
      selectedRows: statValues,
    },
    itemRandomStat: {
      rowCount: randomStat.rowCount,
      columnCount: randomStat.columnCount,
      candidateCount: randomStat.candidateCount,
      categories: [...randomStat.categories],
      perCategoryCounts: randomStat.perCategoryCounts,
      targetRange: {
        minimum: Math.min(...randomStat.rows.map((row) => row.targetLevel)),
        maximum: Math.max(...randomStat.rows.map((row) => row.targetLevel)),
      },
      rowMemoryBytes: 200,
      tableMemoryRows: 90,
      rowOffsets: {
        category: 0,
        targetLevel: 4,
        candidatesReturnedPointer: 8,
      },
    },
    craftItemGrade: {
      rowCount: craft.rowCount,
      fieldCount: craft.fieldCount,
      fieldHeaders: [...craft.fieldHeaders],
      rowBytesInMemory: craft.rowBytesInMemory,
      labels: craft.rows.map((row) => row.label),
      selectedRows: Object.fromEntries(
        [1, 4, 5, 10].map((tier) => [
          tier,
          {
            values: [...craft.rows[tier - 1].values],
            float32Values: [...craft.rows[tier - 1].float32Values],
          },
        ]),
      ),
    },
  };
}

function correctionMatrix() {
  return [
    {
      id: 'E187-C01',
      area: 'active-weapon-range-group2',
      resolution:
        'get_active_weapon_attack_range reads slot3 for group2: the raw opcode adds 6 bytes to the slot0 word base.',
      witness: {
        opcodeAnchor: 'range_group2_slot3_word_offset',
        address: '0x0808f894',
        bytesHex: '8b45f083c0060fb70048',
      },
      supersedes: ['E109 group2 slot interpretation', 'E120 group2 slot interpretation'],
    },
    {
      id: 'E187-C02',
      area: 'damage-notify-queue-stride',
      resolution:
        'DoNotifySpawnDamage computes 532-byte queue records through (((19*8)-19)*4), agreeing with E128.',
      witness: {
        opcodeAnchor: 'notify_queue_stride_532',
        address: '0x0808ecbf',
        derivedStride: 532,
      },
      supersedes: ['E187 pre-audit queue stride assumption'],
    },
    {
      id: 'E187-C03',
      area: 'feature-container-ownership',
      resolution:
        'Random-stat keys and values live in the 84-byte dynamic item-instance slot record at +0x1a/+0x2a; the 184-byte ItemBase supplies definition and base fields.',
      witness: {
        keysOffset: 'slotRecord+0x1a',
        valuesOffset: 'slotRecord+0x2a',
        gradeOffset: 'slotRecord+0x17',
        baseWeaponFields: ['itemBase+0x3f', 'itemBase+0x40', 'itemBase+0x41'],
        armorBaseField: 'itemBase+0x48',
      },
      supersedes: ['E120 abstract fixture naming of the feature container'],
    },
    {
      id: 'E187-C04',
      area: 'npc-active-weapon-casting-guard',
      resolution:
        'npc_change_active_weapon has no casting check; the player helper casting guard belongs only to spawn_change_active_weapon.',
      witness: {
        symbol: 'npc_change_active_weapon',
        transitionCoverage: ['0->1', '1->0'],
        castingInputIgnored: true,
      },
      supersedes: ['blanket casting-gate wording applied to both player and NPC helpers'],
    },
    {
      id: 'E187-C05',
      area: 'mobsample-damage-cache-factor',
      resolution:
        'MobSample cache min/max multiplies sample*0.1, base value, 0.01f, delay and 0.1f in sequence, yielding an effective 0.0001 factor.',
      witness: {
        constantAnchor: 'damage_float_constants',
        effectiveFactor: 0.0001,
        delayFormula: 'trunc(u16[sample+0x52]*u16[base+0x36]/100.0f)',
      },
      supersedes: ['single 0.01f-only cache interpretation'],
    },
    {
      id: 'E187-C06',
      area: 'random-stat-selection-cap',
      resolution:
        'add_itemins_randomstat stops after the sixth stored pick even though candidate indices span 0..15.',
      witness: {
        candidateRange: [0, 15],
        storedPickCap: 6,
        specialKinds: {
          13: 'category1-only',
          14: 'category4-only',
          15: 'category4-only',
        },
      },
      supersedes: ['seven-pick selection reading'],
    },
  ];
}

export function buildNpcEquipmentActiveWeaponContract({
  binaryAnchors,
  database,
  tables,
  fixtures,
}) {
  return {
    ...artifactBase(
      'npc-equipment-active-weapon-contract.json',
      ARTIFACT_PURPOSES['npc-equipment-active-weapon-contract.json'],
    ),
    corrections: correctionMatrix(),
    recordLayouts: {
      slotRecord84: {
        strideBytes: 84,
        itemIdOffset: 8,
        gradeOffset: 0x17,
        randomStatKeysOffset: 0x1a,
        randomStatValuesOffset: 0x2a,
        randomStatPairCount: 8,
        storedPickCap: 6,
        gradeAcceptedInclusive: [97, 111],
        pcRecordArrayBase: 'runtime+0xd28',
        npcRecordArrayBase: 'runtime+0x700',
        slotWordToRecord:
          'recordIndex=slotWord-1; recordBaseWord0 algebraically maps to PC +0xd30 and NPC +0x708 at slotWord=1',
      },
      itemBase184: {
        staticRowBytes: 184,
        definitionByteOffsets: {
          definitionByte26: 0x26,
          definitionByte27: 0x27,
          duplicateFlags: 0x2a,
          equipBlockFlags: 0x2c,
          bitflag: 0x30,
          weaponCategory: 0x3d,
          baseDamageMin: 0x3f,
          baseDamageMax: 0x40,
          baseDelay: 0x41,
          rangeUnitsU16: 0x42,
          attributeFlags: 0x44,
          rawArmorSigned16: 0x48,
          tierU16: 0xa4,
        },
        itemTableColumns: database.item.columnOffsets,
      },
    },
    containerReconciliation: {
      dynamicOwner: '84-byte slot/item-instance record',
      definitionOwner: '184-byte ItemBase row',
      rawCallSignatures: [
        'calc_weapon_damage_min(baseStat, slotRecord, itemBase)',
        'calc_weapon_damage_max(baseStat, slotRecord, itemBase)',
        'calc_armor_ac(baseAC, slotRecord, itemBase)',
        'get_bonus_value_adj_by_craft(slotRecord, itemBase, column)',
      ],
      featureKeys: {
        armorAc: {
          rawHex: '0xea6e',
          signed16: toInt16(0xea6e),
          categoryOwner: 'slotRecord',
          column: 4,
        },
        weaponMin: {
          rawHex: '0xea6f',
          signed16: -0x1591,
          categoryOwner: 'slotRecord',
          column: 0,
        },
        weaponMax: {
          rawHex: '0xea70',
          signed16: -0x1590,
          categoryOwner: 'slotRecord',
          column: 0,
        },
      },
      staticDefinitionFields:
        'ItemBase supplies base min/max/delay/range/armor/tier and NPC adjustment bytes; slotRecord supplies grade and random-stat pairs.',
    },
    activeGroupContract: {
      groups: {
        0: [0, 1],
        1: [2],
        2: [3, 4],
      },
      npcAdjustActiveFilters: {
        slots0To1: 'activeWeapon==0',
        slot2: 'activeWeapon==1',
        slots3To4: 'activeWeapon==2',
        slots5To21: 'always eligible',
      },
      slotMaskTable: {
        anchor: 'slot_mask_table',
        slotCount: 22,
        masks: [...binaryAnchors.slotMasks],
      },
      npcTransition: {
        symbol: 'npc_change_active_weapon',
        castingGuard: false,
        transitions: {
          '0->1': {
            requires: [
              'slot2 occupied',
              'not both slot0 and slot1 occupied',
            ],
            stripOccupied: [0, 1],
            wearOccupied: [2],
          },
          '1->0': {
            requires: [
              'slot2 empty',
              'slot0 or slot1 occupied',
            ],
            stripOccupied: [2],
            wearOccupied: [0, 1],
          },
        },
        active2Transition: 'not implemented in NPC helper',
        fixtures: fixtures.transitionFixtures,
      },
    },
    inventoryAndVacancyContract: {
      findItypeCaps: {
        player: 131,
        playerSkipsHeldIndex: 'runtime+0x5c4',
        npc: 120,
        npcSkipsHeldIndex: false,
        targetZero: 'first empty slot',
      },
      duplicateLookup: {
        function: 'find_vacant_equip_npc',
        duplicateFlag: 'ItemBase+0x2a & 0x08',
        scanOrder: 'highest set slot bit first',
        npcAddressAlgebra: '0x6ac + runtime+8 + 84*slotWord = runtime+0x708 + 84*(slotWord-1)',
        pcAddressAlgebra: '0xccc + runtime+0x10 + 84*slotWord = runtime+0xd30 + 84*(slotWord-1)',
        offByOnePresent: false,
        fixtures: fixtures.equipmentLookupFixtures,
      },
      findEquipSlots: {
        duplicateFlag: 'ItemBase+0x2a & 0x08',
        validatesOnlyCandidateByte0: true,
        fallbackToLaterCandidates: false,
        fixture: fixtures.equipmentLookupFixtures.firstCandidateFails,
      },
      npcEligibility: {
        orderedRejectionBranches: [
          {
            code: 1,
            condition: 'item level at Item+0x28 > runtime+0x30',
          },
          {
            code: 2,
            condition: 'ItemBase+0x2c & 0x100 != 0',
          },
          {
            code: 3,
            condition: 'bitflag_and_idx(ItemBase+0x30, runtime+0x18) != 1',
          },
          {
            code: 4,
            condition: 'equipment slot mask intersection count equals zero',
          },
          {
            code: 5,
            condition:
              'slot0 rule, weapon types 1/3/5/7/9 and get_npc_skill(runtime,0x12)<0',
          },
        ],
        fixtures: fixtures.equipableFixtures,
      },
      autoequipNpc: {
        npcKindsOnly: true,
        fallbackWhenNoSlot: 'autoinventory_iteminstance',
        unguardedFindItypeMiss: {
          presentInBinary: true,
          writtenSlotWord: 0,
          recordIndexFromAddressing: -1,
          staticEffect:
            '84-byte copy targets before the runtime+0x708 slotWord=1 record; reachability remains open',
        },
        validSequence: [
          'write slotWord=inventoryIndex+1',
          'compute look code at spawn+0xc0+4*slot',
          'spawn_set_dirty_look',
          'copy 84 bytes into equipment record',
          'clear source 84 bytes',
          'call npc_adjust_equip_items',
        ],
        fixtures: fixtures.equipmentLookupFixtures,
      },
    },
    spawnDropAndRandomStatContract: {
      spawnPipeline: binaryAnchors.spawnPipeline,
      equipSpawnNpc: {
        slotCount: 16,
        zeroProbability: 'skipped before RNG',
        roll: 'lnumber(1,1,1000000)',
        scaledRoll:
          'min(1000000, trunc(roll/(float32(0.01f)*drop_multiply)))',
        itemResolutionGate: [
          'scaledRoll <= stored ppm',
          'itemId != 0',
          'item_id2idx(itemId) resolved',
        ],
        randomStatGate: {
          definitionByte27Equals5: true,
          attributeMask0x2000Clear: true,
          calls: 'add_itemins_randomstat(item, ItemBase+0x26, spawn+0x3c)',
        },
        activeWeaponCall: 'one npc_change_active_weapon call after the loop',
        fixtures: fixtures.equipRollFixtures,
      },
      randomStatTable: {
        sourceTable:
          'server/home/game/newworld/zoned/item_random_stat.txt',
        getter: 'get_item_random_stat_table_value',
        supportedCategories: [1, 4, 5],
        levelClampInclusive: [1, 300],
        targetFormula: 'floor((level+9)/10)*10',
        rowMemoryBytes: 200,
        rows: 90,
        rowsPerCategory: 30,
        rowOffsets: {
          category: 0,
          targetLevel: 4,
          candidatesPointer: 8,
        },
        summary: tableSummary(tables).itemRandomStat,
        lookupFixtures: fixtures.randomLookupFixtures,
      },
      randomStatSelection: {
        symbol: 'add_itemins_randomstat',
        categoryTransform:
          'category4 becomes category1 when ItemBase+0x3d==0x0f',
        candidateIndices: [0, 15],
        categoryRestrictions: {
          13: [1],
          14: [4],
          15: [4],
        },
        probabilityGate: {
          zero: 'skip without RNG',
          oneToTenThousand: 'number(1,10000) <= probability',
          aboveTenThousand: 'pass without probability RNG',
        },
        valueBounds:
          'indices0..12 use table min; indices13..15 negate table min before number(min,max)',
        storedOffsets:
          'key=index-0x159f at slotRecord+0x1a+2*count; value at slotRecord+0x2a+2*count',
        storedPickCap: 6,
        rngModel: 'number swaps inverted bounds then uses libc random()/2^31',
        fixtures: fixtures.randomSelectionFixtures,
        numberFixtures: fixtures.numberFixtures,
      },
    },
    npcAdjustmentContract: {
      signedByteDeltaMap: { ...NPC_DELTA_BYTE_MAP },
      signed16TransferMap: { ...NPC_SIGNED16_TRANSFER_MAP },
      u16TransferMap: { ...NPC_U16_TRANSFER_MAP },
      armorRules: [
        'definitionByte26==5 adds signed16 ItemBase+0x48 to current AC',
        'armor category1 calls calc_armor_ac',
        'other categories bypass armor calculation',
      ],
      rollbackOnUnequip: false,
      fixture: fixtures.npcAdjustEquipFixtures.activeZeroFilters,
    },
    craftAndArmorContract: {
      craftTable:
        'server/home/game/newworld/zoned/craft_item_grade.txt',
      getCraftTableValue: {
        symbol: 'get_craft_item_grade_table_value',
        tierClampInclusive: [1, 10],
        columnClampInclusive: [0, 6],
        rowStrideBytes: 28,
        rows: 10,
      },
      bonusRule:
        'slotsRecord.grade in 97..111 and floor(ItemBase.tier/10)-1 selects craft table row; result float32(table*(grade-100))',
      weaponRule:
        'scan slotRecord eight signed16 pairs for -0x1591 min or -0x1590 max; scale baseStat by (value+100+craft)/100, fallback (100+craft)/100',
      armorRule:
        'column4, scan slotRecord pairs for 0xea6e (-0x1592); same scale formula against baseAC',
      tableSummary: tableSummary(tables).craftItemGrade,
      fixtures: fixtures.craftAndFeatureFixtures,
    },
  };
}

export function buildCombatCacheContract({
  binaryAnchors,
  database,
  tables,
  fixtures,
}) {
  return {
    ...artifactBase(
      'combat-cache-contract.json',
      ARTIFACT_PURPOSES['combat-cache-contract.json'],
    ),
    corrections: correctionMatrix(),
    hittypeContract: {
      dispatch: {
        function: 'get_spawn_hittype',
        kindMask: '0xfffe',
        playerKinds: [2],
        npcKinds: [4, 0x18],
        otherKinds: 0,
      },
      emptySlot: {
        player: 'spawn+0x1b4==0 ? 9 : 0',
        npc: 7,
      },
      weaponCategoryMapRaw1To22: [...WEAPON_CATEGORY_HITTYPE_MAP],
      outOfRangeCategory: 0,
      activeWriteWrites: {
        0: {
          '+0x1a0': 'slot1 hittype',
          '+0x1b0': 'slot0 hittype',
        },
        1: {
          '+0x1a0': 'slot2 hittype',
          '+0x1b0': 0,
        },
        2: {
          '+0x1a0': 'slot3 hittype',
          '+0x1b0': 'slot4 hittype',
        },
        other: 'no writes; previous fields remain',
      },
      fixtures: {
        hittype: fixtures.hittypeFixtures,
        adjust: fixtures.adjustHittypeFixtures,
      },
    },
    npcDamageCacheContract: {
      mobSampleCache: {
        constants: binaryAnchors.floatValues,
        delayFormula:
          'trunc(u16[sample+0x52]*u16[base+0x36]/float32(100))',
        effectiveMinFormula:
          'trunc((((u16[sample+0x0c]*float32(0.1))*u16[base+0x32])*float32(0.01))*delay*float32(0.1))',
        effectiveMaxFormula:
          'trunc((((u16[sample+0x0e]*float32(0.1))*u16[base+0x34])*float32(0.01))*delay*float32(0.1))',
        effectiveFactor: 0.0001,
        stores: {
          min: 'runtime+0x6b4',
          max: 'runtime+0x6b8',
          delay: 'runtime+0x6bc',
        },
        copies:
          'make_spawn_npc copies runtime-like +0x6b0 to spawn+0x1b4',
        fixtures: fixtures.mobSampleCacheFixtures,
      },
      getNpcDamage: {
        symbol: 'get_npc_damage',
        nullRuntime: 0,
        emptySlotUsesBaseAttack: true,
        blockedCategories: [0, 15],
        fields: {
          baseMin: 'runtime+0x6b4',
          baseMax: 'runtime+0x6b8',
          weaponMin: 'ItemBase+0x3f',
          weaponMax: 'ItemBase+0x40',
          maxStatInput: 'spawn+0x4c',
          minStatInput: 'spawn+0x58',
          maxStatTableIndex: 24,
          minStatTableIndex: 25,
        },
        formulas: {
          weaponTerm:
            'trunc(float32(0.02)*weaponDamage*level)',
          baseTerm:
            'trunc(float32(0.01)*baseAttack*statBonus)',
          result: 'minWeaponTerm+minBaseTerm and maxWeaponTerm+maxBaseTerm',
        },
        statBonusTable: tableSummary(tables).statBonus,
        fixtures: fixtures.npcDamageFixtures,
      },
    },
    delayContract: {
      originDelay: {
        symbol: 'get_spawn_origin_delay',
        nullOrUnsupported: 10000,
        pcUnarmed:
          'trunc((3-float32(0.001)*rawSignedSkill)*10)',
        pcWeapon:
          'category0/15 -> 10000; otherwise ItemBase+0x41 delay byte',
        npc:
          'runtime null -> 10000; otherwise runtime+0x6bc cache',
      },
      npcDelay: {
        symbol: 'get_npc_delay',
        nullRuntime:
          'unguarded dereference; static model raises explicit error',
        emptySlot: 'runtime+0x6bc',
        blockedCategories: [0, 15],
        weapon: 'ItemBase+0x41 delay byte',
      },
      spawnAdjustDelay: {
        symbol: 'spawn_adjust_delay',
        skipFlags: '0x200',
        modifier:
          'clamp(int32(spawn+0xba4)+int32(spawn+0xba8),-90,100)',
        scaling:
          'trunc(origin*float32(100)/(100+modifier))',
        activeWrites: {
          0: {
            originSlots: [1, 0],
            '+0x19c': 'scaled slot1',
            '+0x1ac': 'scaled slot0',
          },
          1: {
            originSlots: [2],
            '+0x19c': 'scaled slot2',
            '+0x1ac': 10000,
          },
          2: {
            originSlots: [3],
            '+0x19c': 'scaled slot3',
            '+0x1ac': 10000,
          },
          invalid: {
            originSlots: [],
            '+0x19c': 10000,
            '+0x1ac': 10000,
          },
        },
        fixtures: fixtures.delayFixtures,
      },
    },
    rangeContract: {
      symbol: 'get_active_weapon_attack_range',
      acceptedKindBase: [2, 4],
      rejectedKindExample: 0x18,
      slotRecords: {
        player: {
          arrayBase: 'runtime+0xd28',
          slotWordOffset: 'runtime+0x574',
          recordIndexFormula: 'slotWord-1',
          itemIdOffset: 'record+8',
        },
        npc: {
          arrayBase: 'runtime+0x700',
          slotWordOffset: 'runtime+0x57c',
          recordIndexFormula: 'slotWord-1',
          itemIdOffset: 'record+8',
        },
      },
      groupSlots: {
        0: {
          slots: [0, 1],
          combine: 'max-like',
        },
        1: {
          slots: [2],
          combine: 'single',
        },
        2: {
          slots: [3],
          combine: 'single',
          corrected: true,
        },
      },
      rangeFormula:
        'u16(ItemBase+0x42)*float32(20.0)',
      emptySlot: 0,
      fixtures: fixtures.rangeFixtures,
    },
    acContract: {
      spawnAdjustCurrentAc: {
        symbol: 'spawn_adjust_curAC',
        skill: 'max(0,get_spawn_skill(spawn,0x0f))',
        formula:
          'max(0,skill*5+(1+trunc(skill*float32(0.01)))*spawn+0xb8)',
        notifyGate:
          'player kind masked 2, nonzero notify argument, changed value',
        notification: 'send_spawn_update_basicstat(spawn,0x0b)',
        fixtures: fixtures.acFixtures,
      },
    },
    spawnAdjustDamageContract: {
      symbol: 'spawn_adjust_damage',
      clamp:
        'minimum=min(minimum,trunc(maximum*float32(0.9)))',
      groups: {
        0: {
          mainSlot: 1,
          offhandSlotWhenDualFlag3: 0,
          writes: ['+0x194', '+0x198', '+0x1a4', '+0x1a8'],
        },
        1: {
          mainSlot: 2,
          offhand: 'cleared to 0',
          writes: ['+0x194', '+0x198', '+0x1a4', '+0x1a8'],
        },
        2: {
          mainSlot: 3,
          calls: 'two minimum-damage queries; first to +0x194, second to +0x198',
          offhand: 'cleared to 0',
          writes: ['+0x194', '+0x198', '+0x1a4', '+0x1a8'],
        },
      },
      notifyGate:
        'spawn kind masked 2, second argument nonzero, resolved session',
      fixtures: fixtures.damageFixtures,
    },
    notifyAndQueueContract: {
      symbol: 'DoNotifySpawnDamage',
      inputFields: [
        'spawn+0x194',
        'spawn+0x198',
        'spawn+0x1a4',
        'spawn+0x1a8',
      ],
      copyLengthBytes: 16,
      sourcePointerDefect: {
        fieldsBase: 'ebp-0x20',
        passedPointer: 'ebp-0x28',
        uninitializedBytesCopied: 8,
        wireImpact:
          'header writes overwrite copied bytes0..7; real damage fields land at wire+8..15',
      },
      header: {
        magic: '0xb38c',
        declaredLength: '0x000c',
        opcode: '0x012f',
        timecodeSource: 'u16[0x083e982c]',
        timecodeWireOffset: 6,
        payloadWireOffset: 8,
      },
      queue: {
        rootAddress: '0x083fd6c0',
        indexAddress: '0x083fd6c4',
        recordBaseAddress: '0x083fd6cc',
        strideFormula: '(((19*8)-19)*4)',
        strideBytes: 532,
        prefixOffset: 0,
        prefixBytes: 4,
        wireOffset: 4,
        wireBytes: 16,
        commitTarget: 'commit_addto_queue@0x08067a68',
      },
      fixture: fixtures.notifyFrame,
    },
    dataEvidence: {
      mobTable: database.mob,
      itemTable: database.item,
      tables: tableSummary(tables),
    },
  };
}

export function buildCombatOutcomeMatrix({
  binaryAnchors,
  database,
  tables,
  fixtures,
}) {
  return {
    ...artifactBase(
      'combat-outcome-matrix.json',
      ARTIFACT_PURPOSES['combat-outcome-matrix.json'],
    ),
    corrections: correctionMatrix(),
    fixtureCount: Object.keys(fixtures).length,
    fixtures,
    realTables: {
      mob: database.mob,
      item: database.item,
      summary: tableSummary(tables),
    },
    pipelineCalls: binaryAnchors.spawnPipeline,
    highlightedOutcomes: {
      group2TwoMinimumQueriesResult: {
        queries: fixtures.damageFixtures.group2TwoMinimumCalls.queries,
        finalFields: fixtures.damageFixtures.group2TwoMinimumCalls.fields,
        explanation:
          'two minimum queries returning 100 write 100/100 then clamp +0x194 to 89',
      },
      group2RangeSlot3Witness: {
        slotLookups: fixtures.rangeFixtures.pcGroup2Slot3Only.slotLookups,
        range: fixtures.rangeFixtures.pcGroup2Slot3Only.range,
      },
      randomStatSixPickCap: {
        acceptedCount:
          fixtures.randomSelectionFixtures.capSixCategoryFour.acceptedCount,
        capReached:
          fixtures.randomSelectionFixtures.capSixCategoryFour.capReached,
        accepted:
          fixtures.randomSelectionFixtures.capSixCategoryFour.accepted,
      },
      notifyFrame: {
        wireHex: fixtures.notifyFrame.wireHex,
        recordStride: fixtures.notifyFrame.recordStride,
        uninitializedPrefixBytesRead:
          fixtures.notifyFrame.uninitializedPrefixBytesRead,
      },
      npcTransitionCasting: {
        fixture: fixtures.transitionFixtures.zeroToOne,
      },
      equipSpawnRollBoundaries: {
        roll3000: fixtures.equipRollFixtures.boundary3000,
        roll3001: fixtures.equipRollFixtures.boundary3001,
      },
    },
  };
}

export const IMPLEMENTATION_REQUIREMENT_SPECS = Object.freeze([
  Object.freeze({
    id: 'E187-IR01',
    requirement:
      'Keep the 84-byte dynamic item-instance record separate from the 184-byte ItemBase definition row; grade and eight key/value pairs belong to the slot record.',
    sourceAnchors: ['itemBase184', 'slotRecord84', 'E187-C03'],
    acceptance: 'No feature lookup or craft grade reads the wrong container.',
  }),
  Object.freeze({
    id: 'E187-IR02',
    requirement:
      'Implement hittype dispatch only for masked spawn kinds 2, 4 and 0x18, with player empty fallback 9/0 and NPC empty fallback 7.',
    sourceAnchors: ['get_player_hittype', 'get_npc_hittype', 'get_spawn_hittype'],
    acceptance: 'All 22 raw weapon categories and empty-slot cases match the matrix.',
  }),
  Object.freeze({
    id: 'E187-IR03',
    requirement:
      'Write spawn hittypes by active group: group0 slot1/slot0, group1 slot2/0, group2 slot3/slot4; unsupported groups leave prior values unchanged.',
    sourceAnchors: ['spawn_adjust_hittype'],
    acceptance: 'Adjustment fixtures match +0x1a0/+0x1b0 writes and preservation.',
  }),
  Object.freeze({
    id: 'E187-IR04',
    requirement:
      'Preserve the MobSample cache factors 0.1, 0.01 and 0.1 in sequence and the 532-byte notify stride without moving operations into the wrong containers.',
    sourceAnchors: ['damage_float_constants', 'notify_queue_stride_532'],
    acceptance: 'Integral and fractional cache fixtures plus 532-byte queue witness match.',
  }),
  Object.freeze({
    id: 'E187-IR05',
    requirement:
      'Use independent min/max NPC damage terms and category 0/15 blockage; an empty slot still uses cached base attack.',
    sourceAnchors: ['get_npc_damage'],
    acceptance: 'Null, empty-slot, weapon+base and blocked-category vectors match.',
  }),
  Object.freeze({
    id: 'E187-IR06',
    requirement:
      'Keep origin delay separate from get_npc_delay: PC unarmed raw signed skill, NPC cache, and wrapper null fallback differ.',
    sourceAnchors: ['get_spawn_origin_delay', 'get_npc_delay'],
    acceptance: 'Negative-skill 40 case, null fallback 10000 and NPC cache vectors match.',
  }),
  Object.freeze({
    id: 'E187-IR07',
    requirement:
      'Scale spawn delay with clamped BA4+BA8 modifiers and write active-group caches +0x19c/+0x1ac; preserve skip flag 0x200.',
    sourceAnchors: ['spawn_adjust_delay'],
    acceptance: 'Modes 0/1/2, clamp boundaries, invalid mode and skip fixture match.',
  }),
  Object.freeze({
    id: 'E187-IR08',
    requirement:
      'Compute group2 attack range from slot3, use only kinds 2/4, select NPC/player record bases, and multiply ItemBase+0x42 by 20.0f.',
    sourceAnchors: ['get_active_weapon_attack_range', 'range_group2_slot3_word_offset'],
    acceptance: 'PC/NPC group2 fixtures ignore slot4 and return slot3 range; kind0x18 returns zero.',
  }),
  Object.freeze({
    id: 'E187-IR09',
    requirement:
      'For group2 spawn damage execute two minimum queries and apply the 0.9f minimum ceiling after the second result is written.',
    sourceAnchors: ['spawn_adjust_damage', 'weapon_range_damage_ratio_09f'],
    acceptance: 'Two 100 results produce raw 100/100 and final 100/89.',
  }),
  Object.freeze({
    id: 'E187-IR10',
    requirement:
      'Emit notify frames with magic 0xb38c, declared length 12, opcode 0x012f, pulse timecode and four u16 damage fields at wire+8.',
    sourceAnchors: ['notify_header_and_timecode_writes', 'notify_source_pointer_minus_eight'],
    acceptance: 'Wire fixture length is 16 and payload matches +0x194/+0x198/+0x1a4/+0x1a8.',
  }),
  Object.freeze({
    id: 'E187-IR11',
    requirement:
      'Do not normalize away the DoNotifySpawnDamage eight-byte pre-payload stack read; isolate it as an explicit static defect pending runtime provenance.',
    sourceAnchors: ['notify_source_pointer_minus_eight'],
    acceptance: 'Implementation models wire output while retaining the uninitialized-read residual.',
  }),
  Object.freeze({
    id: 'E187-IR12',
    requirement:
      'Lookup random-stat rows by category 1/4/5, clamped level and ten-level target; select at most six candidates and keep special category gates and min negation.',
    sourceAnchors: ['get_item_random_stat_table_value', 'add_itemins_randomstat', 'number'],
    acceptance: 'Lookup, six-pick cap, above-10000 no-RNG path and inversion vectors match.',
  }),
  Object.freeze({
    id: 'E187-IR13',
    requirement:
      'Apply NPC equip rejection branches in exact order and keep find_equipslots_for_item first-candidate-only behavior without fallback.',
    sourceAnchors: ['is_npc_item_equipable', 'find_equipslots_for_item'],
    acceptance: 'Five rejection codes and first-candidate failure fixtures match.',
  }),
  Object.freeze({
    id: 'E187-IR14',
    requirement:
      'Implement NPC 0/1 active weapon transitions without a casting guard and do not invent group2 transitions in that helper.',
    sourceAnchors: ['npc_change_active_weapon'],
    acceptance: '0->1, 1->0, casting=true, rejection and active2 vectors match.',
  }),
  Object.freeze({
    id: 'E187-IR15',
    requirement:
      'Apply npc_adjust_equip_items active filters, byte/word maps, two armor branches and no unequip rollback; preserve the autoequip inventory-miss defect boundary.',
    sourceAnchors: ['npc_adjust_equip_items', 'autoequip_iteminstance', 'calc_armor_ac'],
    acceptance: 'Adjustment fixture matches fields/curAC; miss defect remains explicit.',
  }),
  Object.freeze({
    id: 'E187-IR16',
    requirement:
      'Run equip_spawn_npc roll scaling, random-stat gate, active weapon call and spawn announce pipeline in the evidenced order.',
    sourceAnchors: ['equip_spawn_npc', 'make_spawn_npc_announce'],
    acceptance: '3000/3001/scaled/cap roll fixtures and thirteen-call pipeline order match.',
  }),
]);

export const RESIDUAL_SPECS = Object.freeze([
  Object.freeze({
    id: 'E187-R01',
    topic: 'x87 extended-precision arithmetic, status flags and NaN max behavior',
    closure:
      'Recover representative execution traces for every non-integer float boundary and compare instruction-level flags.',
  }),
  Object.freeze({
    id: 'E187-R02',
    topic: 'MobSample corpus and live cache refresh',
    closure:
      'Archive the MobSample source rows, producer call graph and dynamic cache replacement path.',
  }),
  Object.freeze({
    id: 'E187-R03',
    topic: 'active_weapon values 2 and 10 runtime and hot-change behavior',
    closure:
      'Identify all producers/consumers and trace live transitions for the 21 rows whose active_weapon is neither 0 nor 1.',
  }),
  Object.freeze({
    id: 'E187-R04',
    topic: 'full 120-record NPC inventory overflow and -1 corruption reachability',
    closure:
      'Bound live inventory cardinality and capture the miss path when no equipment record exists.',
  }),
  Object.freeze({
    id: 'E187-R05',
    topic: 'group2 reachability and static asymmetries',
    closure:
      'Trace whether NPC/player runtime ever enters group2 and reconcile range slot3, hittype slots3/4 and damage queries.',
  }),
  Object.freeze({
    id: 'E187-R06',
    topic: 'DoNotifySpawnDamage eight-byte uninitialized pre-payload read',
    closure:
      'Capture stack provenance at the call site and determine whether any consumer observes copied bytes before header overwrite.',
  }),
  Object.freeze({
    id: 'E187-R07',
    topic: 'delay unit conversion into scheduler time',
    closure:
      'Trace delay cache consumers through action scheduling and server tick units.',
  }),
  Object.freeze({
    id: 'E187-R08',
    topic: 'kill, drop and experience packet ordering plus replay',
    closure:
      'Capture a complete kill sequence from damage notification through death, corpse, loot and reward packets.',
  }),
  Object.freeze({
    id: 'E187-R09',
    topic: 'whether spawn_damage covers all attack modes',
    closure:
      'Enumerate all attack, battle-cast, skill, ranged and proc callers that write combat damage.',
  }),
  Object.freeze({
    id: 'E187-R10',
    topic: 'corpse type6, GM modifiers, party/zone penalties and client consumption',
    closure:
      'Capture each modifier path and map downstream client reads of damage, hittype and delay values.',
  }),
  Object.freeze({
    id: 'E187-R11',
    topic: 'random-stat RNG order, runtime row cache and feature vectors',
    closure:
      'Fix RNG seed/order, verify table loading/cache lifetime and compare live feature vectors for categories 1/4/5.',
  }),
  Object.freeze({
    id: 'E187-R12',
    topic: 'E180 raw Mob unarmed damage recalibration against MobSample',
    closure:
      'Replace proxy base-attack inputs with archived MobSample values and reproduce both cached and computed damage outcomes.',
  }),
  Object.freeze({
    id: 'E187-R13',
    topic: 'live drop_multiply mutation and exact scaled-roll float boundaries',
    closure:
      'Trace global multiplier writers and capture exact boundary rolls around truncation and the million cap.',
  }),
  Object.freeze({
    id: 'E187-R14',
    topic: 'actual 84-byte record and 184-byte ItemBase lifecycle',
    closure:
      'Reconstruct allocation, copy, clear, serialization and reload paths for both record types.',
  }),
  Object.freeze({
    id: 'E187-R15',
    topic: 'find_equipslots_for_item first-candidate-only reachability',
    closure:
      'Trace live candidate arrays to determine whether later valid slots are ever present after candidate0 fails.',
  }),
]);

export const ACCEPTANCE_VECTOR_SPECS = Object.freeze([
  'E187-AV01-hittype-category-map',
  'E187-AV02-empty-hittype-player-npc',
  'E187-AV03-spawn-hittype-active-groups',
  'E187-AV04-mobsample-cache-fractional',
  'E187-AV05-npc-damage-empty-and-weapon',
  'E187-AV06-origin-negative-skill-divergence',
  'E187-AV07-delay-mode-and-clamp-matrix',
  'E187-AV08-range-group2-slot3-witness',
  'E187-AV09-group2-double-minimum-clamp',
  'E187-AV10-notify-wire-and-queue-stride',
  'E187-AV11-random-stat-lookup-and-cap',
  'E187-AV12-rng-probability-and-negation',
  'E187-AV13-equip-rejection-branch-order',
  'E187-AV14-vacancy-and-first-candidate',
  'E187-AV15-autoequip-miss-defect',
  'E187-AV16-npc-transition-matrix',
  'E187-AV17-npc-adjust-active-filter-fields',
  'E187-AV18-spawn-roll-boundaries',
  'E187-AV19-spawn-announce-call-order',
  'E187-AV20-current-ac-and-notification',
]);

export function buildImplementationContract({
  binaryAnchors,
  fixtures,
}) {
  return {
    ...artifactBase(
      'implementation-contract.json',
      ARTIFACT_PURPOSES['implementation-contract.json'],
    ),
    corrections: correctionMatrix(),
    evidenceBoundary: {
      basis: 'static ELF opcode slices, canonical tables and MyISAM snapshots',
      runtimeExecutionPerformed: false,
      liveServerCaptureUsed: false,
      liveClientCaptureUsed: false,
      residualPolicy:
        'All fifteen residual items remain open until runtime evidence is archived; product changes must label each assumption.',
    },
    implementationRequirements: IMPLEMENTATION_REQUIREMENT_SPECS.map((entry) => ({
      ...entry,
      status: 'ready-for-realization-review',
      runtimeResidualRefs: RESIDUAL_SPECS.slice(0, 15).map((residual) => residual.id),
    })),
    acceptanceVectors: ACCEPTANCE_VECTOR_SPECS.map((id, index) => ({
      id,
      order: index + 1,
      status: 'defined-static-fixture',
    })),
    residuals: RESIDUAL_SPECS.map((entry) => ({
      ...entry,
      status: 'open',
      evidenceGrade: 'C',
    })),
    residualSummary: {
      total: RESIDUAL_SPECS.length,
      open: RESIDUAL_SPECS.length,
      closed: 0,
    },
    spawnPipelineCallOrder: binaryAnchors.spawnPipeline,
    fixtureFamilies: Object.keys(fixtures),
    handoffRules: [
      'Do not promote a residual to closed without a new pinned runtime artifact.',
      'Do not silently rename the 84-byte slot record or 184-byte ItemBase field ownership.',
      'Do not change group2 range to slot4 or alter the 532-byte notify stride.',
      'Keep player and NPC active-weapon casting guards separate.',
    ],
  };
}

export function buildEvidenceDocument({
  pinned,
  binaryAnchors,
  database,
  tables,
  fixtures,
  totals,
  gates,
}) {
  return {
    ...artifactBase(
      'evidence.json',
      ARTIFACT_PURPOSES['evidence.json'],
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    inputPins: pinned.entries.map((entry) => ({
      id: entry.id,
      role: entry.role,
      path: entry.path,
      storage: entry.storage,
      bytes: entry.bytes,
      lines: entry.lines,
      sha256: entry.sha256,
      matched: entry.matched,
    })),
    binaryEvidence: {
      elf: {
        machine: binaryAnchors.elf.machine,
        programHeaderCount: binaryAnchors.elf.programHeaderCount,
        loadSegmentCount: binaryAnchors.elf.segments.length,
      },
      primarySymbolPins: binaryAnchors.symbolPins.filter(
        (entry) => entry.pinClass === 'primary',
      ),
      corroboratingSymbolPins: binaryAnchors.symbolPins.filter(
        (entry) => entry.pinClass === 'corroborating',
      ),
      constantAnchors: binaryAnchors.constantAnchors,
      opcodeAnchors: binaryAnchors.opcodeAnchors,
      floatValues: binaryAnchors.floatValues,
      slotMasks: [...binaryAnchors.slotMasks],
    },
    spawnPipeline: binaryAnchors.spawnPipeline,
    dataEvidence: {
      mob: database.mob,
      item: database.item,
      tables: tableSummary(tables),
    },
    corrections: correctionMatrix(),
    artifactPlan: CONTENT_OUTPUT_NAMES.map((name) => ({
      name,
      schema: OUTPUT_SCHEMAS[name],
      purpose: ARTIFACT_PURPOSES[name],
      outputSetMember: true,
    })),
    totals,
    gates,
    fixtureFamilies: Object.keys(fixtures),
  };
}

function sameJson(left, right) {
  return JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right));
}

function requireCondition(condition, code, detail) {
  if (!condition) throw new E187Error(code, detail);
}

export function verifyArtifactInvariants({
  evidence,
  npcContract,
  combatContract,
  outcomeMatrix,
  implementation,
  binaryAnchors,
  database,
  tables,
  fixtures,
}) {
  const checks = [];
  const addCheck = (id, condition, detail = '') => {
    checks.push({ id, passed: Boolean(condition), detail });
  };
  const documentsById = {
    'evidence.json': evidence,
    'npc-equipment-active-weapon-contract.json': npcContract,
    'combat-cache-contract.json': combatContract,
    'combat-outcome-matrix.json': outcomeMatrix,
    'implementation-contract.json': implementation,
  };
  for (const [name, document] of Object.entries(documentsById)) {
    addCheck(
      `schema-${name}`,
      document?.schema === OUTPUT_SCHEMAS[name]
        && document?.schemaVersion === SCHEMA_VERSION
        && document?.artifact === name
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
        && document?.evidenceGrade === 'C'
        && document?.staticOnly === true
        && document?.runtimeClaim === false,
      name,
    );
  }
  addCheck(
    'readonly-boundary',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY)
      && READONLY_BOUNDARY.verifierStaticOnly === true
      && READONLY_BOUNDARY.runtimeClaim === false,
  );
  addCheck(
    'input-pin-set',
    evidence?.inputPins?.length === INPUT_PINS.length
      && evidence.inputPins.length === 16
      && new Set(evidence.inputPins.map((entry) => entry.id)).size === 16
      && evidence.inputPins.every((entry) => entry.matched === true),
  );
  addCheck(
    'symbol-pin-counts',
    evidence?.binaryEvidence?.primarySymbolPins?.length === 33
      && evidence?.binaryEvidence?.corroboratingSymbolPins?.length === 13
      && binaryAnchors.symbolPins.length === 46
      && binaryAnchors.symbolPins.every(
        (entry) => entry.symtabMatched === true && entry.rawSliceMatched === true,
      ),
  );
  addCheck(
    'binary-anchor-counts',
    evidence?.binaryEvidence?.constantAnchors?.length === 5
      && evidence?.binaryEvidence?.opcodeAnchors?.length === 5
      && binaryAnchors.slotMasks.length === 22,
  );
  addCheck(
    'float-constants',
    binaryAnchors.floatValues.hundred === 100
      && binaryAnchors.floatValues.onePercent === f32(0.01)
      && binaryAnchors.floatValues.oneTenth === f32(0.1)
      && binaryAnchors.floatValues.minimumDamageRatio === f32(0.9)
      && binaryAnchors.floatValues.npcWeaponRatio === f32(0.02)
      && binaryAnchors.floatValues.rangeMultiplier === 20,
  );
  addCheck(
    'slot-mask-table',
    binaryAnchors.slotMasks.every((mask, slot) => mask === 2 ** slot),
  );
  addCheck(
    'stat-bonus-table',
    tables.statBonus.rowCount === 255
      && tables.statBonus.fieldCount === 32
      && tables.statBonus.fields[24] === 'str_range_max_dam'
      && tables.statBonus.fields[25] === 'dex_range_min_dam'
      && tables.statBonus.rows[99].values[24] === 104
      && tables.statBonus.rows[109].values[25] === 107,
  );
  addCheck(
    'item-random-stat-table',
    tables.itemRandomStat.rowCount === 90
      && tables.itemRandomStat.columnCount === 51
      && tables.itemRandomStat.candidateCount === 16
      && sameJson(tables.itemRandomStat.categories, [1, 4, 5])
      && tables.itemRandomStat.perCategoryCounts[1] === 30
      && tables.itemRandomStat.perCategoryCounts[4] === 30
      && tables.itemRandomStat.perCategoryCounts[5] === 30,
  );
  addCheck(
    'craft-item-grade-table',
    tables.craftItemGrade.rowCount === 10
      && tables.craftItemGrade.fieldCount === 7
      && tables.craftItemGrade.rows[0].label === 10
      && tables.craftItemGrade.rows[9].label === 100,
  );
  addCheck(
    'mob-table-census',
    database.mob.physicalRowCount === 4_350
      && database.mob.activeRowCount === 4_350
      && database.mob.recordLength === 1_990
      && database.mob.columnCount === 124
      && sameJson(database.mob.activeWeaponCensus, {
        0: 4096,
        1: 233,
        2: 20,
        10: 1,
      })
      && sameJson(database.mob.typeCensus, {
        1: 2824,
        2: 852,
        3: 241,
        5: 433,
      }),
  );
  addCheck(
    'item-table-census',
    database.item.physicalRowCount === 11_761
      && database.item.activeRowCount === 11_761
      && database.item.recordLength === 882
      && database.item.columnCount === 97
      && database.item.categoryCensus[1] === 5_772
      && database.item.categoryCensus[4] === 3_265
      && database.item.categoryCensus[5] === 830,
  );
  addCheck(
    'spawn-pipeline-order',
    binaryAnchors.spawnPipeline.length === 13
      && binaryAnchors.spawnPipeline[0].name === 'make_spawn_npc'
      && binaryAnchors.spawnPipeline[1].name === 'add_spawn'
      && binaryAnchors.spawnPipeline[7].name === 'spawn_adjust_curAC'
      && binaryAnchors.spawnPipeline[9].name === 'spawn_adjust_damage'
      && binaryAnchors.spawnPipeline[12].name === 'spawn_set_dirty_all',
  );
  addCheck(
    'contract-record-layouts',
    npcContract?.recordLayouts?.slotRecord84?.strideBytes === 84
      && npcContract?.recordLayouts?.slotRecord84?.randomStatKeysOffset === 0x1a
      && npcContract?.recordLayouts?.slotRecord84?.randomStatValuesOffset === 0x2a
      && npcContract?.recordLayouts?.itemBase184?.staticRowBytes === 184
      && npcContract?.containerReconciliation?.dynamicOwner
        === '84-byte slot/item-instance record',
  );
  addCheck(
    'corrections-set',
    npcContract?.corrections?.length === 6
      && combatContract?.corrections?.length === 6
      && npcContract.corrections.some((entry) => (
        entry.id === 'E187-C03'
        && entry.witness?.keysOffset === 'slotRecord+0x1a'
      ))
      && combatContract.corrections.some((entry) => (
        entry.id === 'E187-C01'
        && entry.witness?.opcodeAnchor === 'range_group2_slot3_word_offset'
      )),
  );
  addCheck(
    'hittype-matrix',
    combatContract?.hittypeContract?.weaponCategoryMapRaw1To22?.length === 22
      && sameJson(
        combatContract.hittypeContract.weaponCategoryMapRaw1To22,
        WEAPON_CATEGORY_HITTYPE_MAP,
      )
      && fixtures.hittypeFixtures.playerEmptyBaseZero === 9
      && fixtures.hittypeFixtures.playerEmptyBaseNonzero === 0
      && fixtures.hittypeFixtures.npcEmpty === 7,
  );
  addCheck(
    'adjust-hittype-groups',
    fixtures.adjustHittypeFixtures.group0.writes[0].offset === 0x1a0
      && fixtures.adjustHittypeFixtures.group0.writes[0].sourceSlot === 1
      && fixtures.adjustHittypeFixtures.group1.writes[1].value === 0
      && fixtures.adjustHittypeFixtures.group2.writes[0].sourceSlot === 3
      && fixtures.adjustHittypeFixtures.group2.writes[1].sourceSlot === 4
      && fixtures.adjustHittypeFixtures.invalidPreserves.preserved === true,
  );
  addCheck(
    'mobsample-cache-formula',
    fixtures.mobSampleCacheFixtures.integral.delay === 50
      && fixtures.mobSampleCacheFixtures.integral.min === 1
      && fixtures.mobSampleCacheFixtures.integral.max === 4
      && fixtures.mobSampleCacheFixtures.fractionalTruncation.delay === 20
      && fixtures.mobSampleCacheFixtures.fractionalTruncation.min === 0
      && fixtures.mobSampleCacheFixtures.fractionalTruncation.max === 1,
  );
  addCheck(
    'npc-damage-matrix',
    fixtures.npcDamageFixtures.nullRuntime.min === 0
      && fixtures.npcDamageFixtures.emptySlot.min === 9
      && fixtures.npcDamageFixtures.emptySlot.max === 19
      && fixtures.npcDamageFixtures.weaponAndBase.min === 18
      && fixtures.npcDamageFixtures.weaponAndBase.max === 38
      && fixtures.npcDamageFixtures.categoryBlocked.min === 0
      && fixtures.npcDamageFixtures.categoryBlocked.max === 0,
  );
  addCheck(
    'delay-matrix',
    fixtures.delayFixtures.originPcUnarmedZero === 30
      && fixtures.delayFixtures.originPcUnarmedNegativeSkill === 40
      && fixtures.delayFixtures.originPcWeapon === 37
      && fixtures.delayFixtures.originPcBlockedCategory === 10000
      && fixtures.delayFixtures.originNpcCache === 52
      && fixtures.delayFixtures.originNpcNullRuntime === 10000
      && fixtures.delayFixtures.adjustMode0.writes[0].value === 40
      && fixtures.delayFixtures.adjustMode1.writes[1].value === 10000
      && fixtures.delayFixtures.adjustSkip.skipped === true,
  );
  addCheck(
    'range-group2-slot3',
    combatContract?.rangeContract?.groupSlots?.[2]?.slots?.length === 1
      && combatContract.rangeContract.groupSlots[2].slots[0] === 3
      && fixtures.rangeFixtures.pcGroup2Slot3Only.usedSlots.length === 1
      && fixtures.rangeFixtures.pcGroup2Slot3Only.usedSlots[0] === 3
      && fixtures.rangeFixtures.pcGroup2Slot3Only.range === 80
      && fixtures.rangeFixtures.npcGroup2Slot3Only.range === 40
      && fixtures.rangeFixtures.modeTwentyFourRejected.range === 0,
  );
  addCheck(
    'craft-feature-container',
    fixtures.craftAndFeatureFixtures.craftNeutralGrade100.bonus === 0
      && fixtures.craftAndFeatureFixtures.craftLowGrade96.bonus === 0
      && fixtures.craftAndFeatureFixtures.craftHighGrade111.bonus !== 0
      && fixtures.craftAndFeatureFixtures.craftGrade112.bonus === 0
      && fixtures.craftAndFeatureFixtures.weaponFeatureMatched.matched === true
      && fixtures.craftAndFeatureFixtures.armorFeatureMatched.matched === true,
  );
  addCheck(
    'spawn-damage-group2',
    fixtures.damageFixtures.group2TwoMinimumCalls.queries.length === 2
      && fixtures.damageFixtures.group2TwoMinimumCalls.queries.every(
        (query) => query.slot === 3 && query.wantMax === false,
      )
      && fixtures.damageFixtures.group2TwoMinimumCalls.fields[0x194] === 89
      && fixtures.damageFixtures.group2TwoMinimumCalls.fields[0x198] === 100
      && fixtures.damageFixtures.group2TwoMinimumCalls.fields[0x1a4] === 0
      && fixtures.damageFixtures.group0WithOffhand.fields[0x1a4] === 20
      && fixtures.damageFixtures.notifySuppressedInitialSpawn.notifyEligible === false,
  );
  addCheck(
    'notify-stride-and-wire',
    fixtures.notifyFrame.recordStride === 532
      && fixtures.notifyFrame.wireBytes === 16
      && fixtures.notifyFrame.uninitializedPrefixBytesRead === 8
      && fixtures.notifyFrame.payloadWireOffset === 8
      && fixtures.notifyFrame.wireHex === '8cb30c002f0134126400c8002c019001',
  );
  addCheck(
    'random-stat-lookup',
    fixtures.randomLookupFixtures.category1Level1.rowIndex === 0
      && fixtures.randomLookupFixtures.category1Level10.rowIndex === 0
      && fixtures.randomLookupFixtures.category4Level300.rowIndex === 59
      && fixtures.randomLookupFixtures.category5Level251.rowIndex === 85
      && fixtures.randomLookupFixtures.category5Level999.clampedLevel === 300
      && fixtures.randomLookupFixtures.unsupportedCategory.supported === false,
  );
  addCheck(
    'random-stat-selection',
    fixtures.randomSelectionFixtures.capSixCategoryFour.acceptedCount === 6
      && fixtures.randomSelectionFixtures.capSixCategoryFour.capReached === true
      && fixtures.randomSelectionFixtures.capSixCategoryFour.accepted[0].keySigned16
        === -0x159f
      && fixtures.randomSelectionFixtures.capSixCategoryFour.accepted[5].keySigned16
        === -0x159a
      && fixtures.randomSelectionFixtures.probabilityAboveTenThousandSkipsRng
        .randomValuesConsumed === 1
      && fixtures.randomSelectionFixtures.negativeValueTruncation.accepted[0].value
        === 1
      && fixtures.randomSelectionFixtures.categoryTransformToArmor.effectiveCategory
        === 1
      && fixtures.randomSelectionFixtures.categoryTransformToArmor.accepted[0]
        .keySigned16 === -0x1592,
  );
  addCheck(
    'number-model',
    fixtures.numberFixtures[0].result === 1
      && fixtures.numberFixtures[1].result === 10000
      && fixtures.numberFixtures[2].lower === -10
      && fixtures.numberFixtures[2].upper === 10
      && fixtures.numberFixtures[2].result === 0,
  );
  addCheck(
    'npc-transition-matrix',
    fixtures.transitionFixtures.zeroToOne.applied === true
      && fixtures.transitionFixtures.zeroToOne.castingInputIgnored === true
      && fixtures.transitionFixtures.zeroToOne.strip.includes(1)
      && fixtures.transitionFixtures.zeroToOne.wear.includes(2)
      && fixtures.transitionFixtures.zeroToOneRejectedBoth.applied === false
      && fixtures.transitionFixtures.oneToZero.applied === true
      && fixtures.transitionFixtures.oneToZero.wear.includes(0)
      && fixtures.transitionFixtures.group2Unsupported.reason === 'active2-not-supported',
  );
  addCheck(
    'npc-equipable-matrix',
    fixtures.equipableFixtures.accepted.equipable === true
      && fixtures.equipableFixtures.level.rejectionCode === 1
      && fixtures.equipableFixtures.definitionBlock.rejectionCode === 2
      && fixtures.equipableFixtures.bitflag.rejectionCode === 3
      && fixtures.equipableFixtures.slotMask.rejectionCode === 4
      && fixtures.equipableFixtures.slotZeroNegativeSkill.rejectionCode === 5,
  );
  addCheck(
    'vacancy-and-autoequip',
    fixtures.equipmentLookupFixtures.descendingVacancy.selectedSlot === 2
      && fixtures.equipmentLookupFixtures.noVacancy.selectedSlot === -1
      && fixtures.equipmentLookupFixtures.npcWordOne.recordOffsetFromRuntime
        === 0x708
      && fixtures.equipmentLookupFixtures.npcWordFive.recordOffsetFromRuntime
        === 0x708 + 84 * 4
      && fixtures.equipmentLookupFixtures.firstCandidateFails.selected === null
      && fixtures.equipmentLookupFixtures.autoequipMissDefect.staticDefect
        .unguardedInventoryMiss === true,
  );
  addCheck(
    'equip-roll-matrix',
    fixtures.equipRollFixtures.boundary3000.scaledRoll === 3_000
      && fixtures.equipRollFixtures.boundary3000.hit === true
      && fixtures.equipRollFixtures.boundary3001.scaledRoll === 3_001
      && fixtures.equipRollFixtures.boundary3001.hit === false
      && fixtures.equipRollFixtures.scaledDouble.scaledRoll === 3_000
      && fixtures.equipRollFixtures.scaledCap.scaledRoll === 1_000_000
      && fixtures.equipRollFixtures.unresolvedItem.hit === false,
  );
  addCheck(
    'npc-adjust-equipment',
    sameJson(
      fixtures.npcAdjustEquipFixtures.activeZeroFilters.skippedSlots,
      [2],
    )
      && fixtures.npcAdjustEquipFixtures.activeZeroFilters.fields.curAC === 42
      && fixtures.npcAdjustEquipFixtures.activeZeroFilters.fields[0x74] === 3
      && fixtures.npcAdjustEquipFixtures.activeZeroFilters.fields[0x84] === -2
      && fixtures.npcAdjustEquipFixtures.activeZeroFilters.rollbackOnUnequip
        === false,
  );
  addCheck(
    'ac-matrix',
    fixtures.acFixtures.playerSkillTen.currentAc === 70
      && fixtures.acFixtures.playerSkillTen.notifySent === true
      && fixtures.acFixtures.playerNoNotify.notifySent === false
      && fixtures.acFixtures.npcSkillNegative.currentAc === 20
      && fixtures.acFixtures.npcSkillNegative.notifySent === false,
  );
  addCheck(
    'residual-ledger',
    implementation?.residuals?.length === 15
      && implementation.residuals.every((entry) => entry.status === 'open')
      && implementation.residualSummary.open === 15
      && implementation.residualSummary.closed === 0,
  );
  addCheck(
    'implementation-requirements',
    implementation?.implementationRequirements?.length === 16
      && implementation.acceptanceVectors.length === 20
      && implementation.handoffRules.length === 4,
  );
  addCheck(
    'outcome-matrix-consistency',
    outcomeMatrix?.fixtureCount === Object.keys(fixtures).length
      && outcomeMatrix?.highlightedOutcomes?.group2TwoMinimumQueriesResult
        ?.finalFields?.[0x194] === 89
      && outcomeMatrix?.highlightedOutcomes?.group2RangeSlot3Witness?.range === 80
      && outcomeMatrix?.highlightedOutcomes?.notifyFrame?.recordStride === 532,
  );
  addCheck(
    'evidence-totals-consistency',
    evidence?.totals?.inputPins === 16
      && evidence.totals.primarySymbolPins === 33
      && evidence.totals.corroboratingSymbolPins === 13
      && evidence.totals.rawAnchors === 10
      && evidence.totals.mobRows === 4_350
      && evidence.totals.itemRows === 11_761
      && evidence.totals.residualCount === 15
      && evidence.totals.openResidualCount === 15,
  );
  const failures = checks.filter((entry) => !entry.passed);
  if (failures.length > 0) {
    throw new E187Error(
      'artifact-invariant-failed',
      JSON.stringify(failures.map((entry) => ({
        id: entry.id,
        detail: entry.detail,
      }))),
    );
  }
  return {
    assertions: {
      total: checks.length,
      passed: checks.length,
      failed: 0,
      checks,
    },
    assertionIds: checks.map((entry) => entry.id),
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
      ARTIFACT_PURPOSES['manifest.json'],
    ),
    readonlyBoundary: READONLY_BOUNDARY,
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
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
      'Static binary slices and fixtures are not live server or client execution evidence.',
      'Manifest self-exclusion does not permit extra files, symlinks or unhashed content.',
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
      && manifestDocument?.purpose === ARTIFACT_PURPOSES['manifest.json']
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.evidenceGrade === 'C'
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
    throw new E187Error('manifest-mismatch', JSON.stringify(failures));
  }
  return {
    checked: CONTENT_OUTPUT_NAMES.length,
    matched: CONTENT_OUTPUT_NAMES.length,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({
  rootDirectory = REPO_ROOT,
  serverHomeDirectory = null,
} = {}) {
  const pinned = loadPinnedBufferSet({
    rootDirectory,
    serverHomeDirectory,
  });
  const zonedImage = parseElf32Image(pinned.buffers.get('zoned'));
  const symbols = parseElf32SymbolTable(zonedImage);
  const binaryAnchors = collectBinaryAnchors(zonedImage, symbols);
  binaryAnchors.elf = {
    machine: zonedImage.machine,
    programHeaderCount: zonedImage.programHeaderCount,
    segments: zonedImage.segments,
  };
  const tables = parsePinnedTables(pinned.buffers);
  const database = parseGameDatabase(pinned.buffers);
  const fixtures = buildModelFixtures(tables);
  const totals = {
    inputPins: pinned.entries.length,
    primarySymbolPins: PRIMARY_SYMBOL_PINS.length,
    corroboratingSymbolPins: CORROBORATING_SYMBOL_PINS.length,
    verifiedSymbolPins:
      PRIMARY_SYMBOL_PINS.length + CORROBORATING_SYMBOL_PINS.length,
    constantAnchors: CONSTANT_ANCHOR_SPECS.length,
    opcodeAnchors: OPCODE_ANCHOR_SPECS.length,
    rawAnchors: CONSTANT_ANCHOR_SPECS.length + OPCODE_ANCHOR_SPECS.length,
    spawnPipelineCalls: binaryAnchors.spawnPipeline.length,
    statBonusRows: tables.statBonus.rowCount,
    itemRandomStatRows: tables.itemRandomStat.rowCount,
    craftItemGradeRows: tables.craftItemGrade.rowCount,
    mobRows: database.mob.activeRowCount,
    itemRows: database.item.activeRowCount,
    fixtureFamilies: Object.keys(fixtures).length,
    implementationRequirements: IMPLEMENTATION_REQUIREMENT_SPECS.length,
    acceptanceVectors: ACCEPTANCE_VECTOR_SPECS.length,
    residualCount: RESIDUAL_SPECS.length,
    openResidualCount: RESIDUAL_SPECS.length,
    closedResidualCount: 0,
  };
  const gateSummary = {
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    residualCount: RESIDUAL_SPECS.length,
    openResidualCount: RESIDUAL_SPECS.length,
    closedResidualCount: 0,
    allLocalAssertionsPassed: true,
  };
  const npcContract = buildNpcEquipmentActiveWeaponContract({
    binaryAnchors,
    database,
    tables,
    fixtures,
  });
  const combatContract = buildCombatCacheContract({
    binaryAnchors,
    database,
    tables,
    fixtures,
  });
  const outcomeMatrix = buildCombatOutcomeMatrix({
    binaryAnchors,
    database,
    tables,
    fixtures,
  });
  const implementation = buildImplementationContract({
    binaryAnchors,
    fixtures,
  });
  const evidenceDocument = buildEvidenceDocument({
    pinned,
    binaryAnchors,
    database,
    tables,
    fixtures,
    totals,
    gates: gateSummary,
  });
  const contentDocuments = {
    'evidence.json': evidenceDocument,
    'npc-equipment-active-weapon-contract.json': npcContract,
    'combat-cache-contract.json': combatContract,
    'combat-outcome-matrix.json': outcomeMatrix,
    'implementation-contract.json': implementation,
  };
  const invariants = verifyArtifactInvariants({
    evidence: evidenceDocument,
    npcContract,
    combatContract,
    outcomeMatrix,
    implementation,
    binaryAnchors,
    database,
    tables,
    fixtures,
  });
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    assertNoHostPathLeaks(text, `output/${name}`);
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
  assertNoHostPathLeaks(manifestText, 'output/manifest.json');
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
    binaryAnchors,
    database,
    tables,
    fixtures,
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
    throw new E187Error(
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
    throw new E187Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E187Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E187Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E187Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    assertNoHostPathLeaks(text, `readback/${name}`);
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
    throw new E187Error('output-content-mismatch', JSON.stringify(mismatches));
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
  const stagePrefix = '.gayax-e187-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e187-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e187-backup-',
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
  throw new E187Error(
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
      'node gayax-web/scripts/verify-e187-npc-equipment-combat-residuals.mjs',
      'node gayax-web/scripts/verify-e187-npc-equipment-combat-residuals.mjs --verify',
      'node gayax-web/scripts/verify-e187-npc-equipment-combat-residuals.mjs --write',
      'node gayax-web/scripts/verify-e187-npc-equipment-combat-residuals.mjs --help',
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
    const outputDirectory = process.env.GAYAX_E187_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E187_OUTPUT_DIR)
      : OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E187Error('readback-incomplete', JSON.stringify(initialShape));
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
      evidenceGrade: ROUND.evidenceGrade,
      staticOnly: true,
      runtimeClaim: false,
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
    if (error instanceof E187Error) {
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

