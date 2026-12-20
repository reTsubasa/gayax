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
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e193-combat-residuals-static',
);
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e193-combat-residuals-static';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-182-RR-16-RR-11-E193-战斗主动组调度随机表残余静态收口.md';

export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'residual-closure-matrix.json',
  'active-weapon-runtime-contract.json',
  'scheduler-rng-table-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e193.evidence.v1',
  'residual-closure-matrix.json':
    'gayax.e193.residual-closure-matrix.v1',
  'active-weapon-runtime-contract.json':
    'gayax.e193.active-weapon-runtime-contract.v1',
  'scheduler-rng-table-contract.json':
    'gayax.e193.scheduler-rng-table-contract.v1',
  'implementation-contract.json':
    'gayax.e193.implementation-contract.v1',
  'manifest.json': 'gayax.e193.manifest.v1',
});

export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ROUND = Object.freeze({
  evidenceId: 'E193',
  parentEvidenceIds: Object.freeze(['E187']),
  round: 182,
  issue: 200,
  date: '2026-12-20',
  routeKey: 'RR-16+RR-11',
  routeIds: Object.freeze(['RR-16', 'RR-11']),
  status: 'static-residual-subclaims-closed-runtime-open',
  title:
    'E193 active-weapon group2/10, notify-prefix, scheduler and random-stat residual static closure',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierBrowserUsed: false,
  verifierBinaryExecuted: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierGitWritePerformed: false,
  verifierGitHubWritePerformed: false,
  productCodeModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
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

export class E193Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E193Error';
    this.code = code;
  }
}

export const sha256 = (value) => (
  createHash('sha256').update(value).digest('hex')
);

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

function requireCondition(condition, code, message) {
  if (!condition) throw new E193Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E193Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

export function assertNoHostPathLeaks(text, label) {
  for (const pattern of HOST_PATH_PATTERNS) {
    if (pattern.test(text)) {
      throw new E193Error('host-path-leak', `${label}: ${pattern}`);
    }
  }
}

const hex32 = (value) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`
);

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
    'legacy_mysql_parser',
    'frozen-legacy-myisam-parser',
    'gayax-web/scripts/legacy-mysql.js',
    8_474,
    304,
    '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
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
    'e187_evidence',
    'frozen-e187-evidence',
    'gayax-web/output/reverse-e187-npc-equipment-combat-residuals/evidence.json',
    43_641,
    1_392,
    '289de318df4428555936353d998744f63e531e6d16c94573812b5fa341ac04a5',
  ),
  pin(
    'e187_combat_cache',
    'frozen-e187-combat-cache-contract',
    'gayax-web/output/reverse-e187-npc-equipment-combat-residuals/combat-cache-contract.json',
    37_656,
    1_588,
    '2e6524aec7ab1a56140989627e793a6720ac6692e7e688a931bbae71efa97ddd',
  ),
  pin(
    'e187_active_weapon',
    'frozen-e187-npc-equipment-active-weapon-contract',
    'gayax-web/output/reverse-e187-npc-equipment-combat-residuals/npc-equipment-active-weapon-contract.json',
    48_768,
    1_852,
    '68922f33b6b33867fd6187ebaab50beeae245077a468f3af092445f27211f2ad',
  ),
  pin(
    'e187_implementation',
    'frozen-e187-implementation-contract',
    'gayax-web/output/reverse-e187-npc-equipment-combat-residuals/implementation-contract.json',
    26_150,
    885,
    '2e0b16fb099b914d37fd7e894890ba87d80d5d4db608c96ab41ee842c07c79e9',
  ),
  pin(
    'e187_report',
    'frozen-e187-report',
    'Gayax逆向知识库/06-分析轮次/2026-12-20-174-RR-16-RR-11-RR-09-E187-NPC武器装配主动组伤害延迟命中选择与战斗结局残余合同.md',
    25_848,
    323,
    '8cc0b4fbd34f3654ab741cbd33fd788902457bc3328f94e97ab63b548b1e1a83',
  ),
]);

export function resolveServerHomeDirectory(serverHomeDirectory = null) {
  if (serverHomeDirectory) return path.resolve(serverHomeDirectory);
  if (process.env.GAYAX_E193_SERVER_ROOT) {
    return path.resolve(process.env.GAYAX_E193_SERVER_ROOT);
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

function verifyPinnedBuffer(inputPin, buffer) {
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
    throw new E193Error(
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

export function loadPinnedInputs({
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
        throw new E193Error(
          'input-missing',
          `${inputPin.id}: ${inputPin.path}: ENOENT`,
        );
      }
      throw error;
    }
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new E193Error(
        'input-not-regular-file',
        `${inputPin.id}: ${inputPin.path}`,
      );
    }
    const buffer = fs.readFileSync(resolved);
    const identity = verifyPinnedBuffer(inputPin, buffer);
    buffers.set(inputPin.id, buffer);
    entries.push({
      id: inputPin.id,
      role: inputPin.role,
      path: inputPin.path,
      storage: inputPin.storage,
      serverHomeRelative: inputPin.serverHomeRelative,
      ...identity,
      matched: true,
    });
  }
  return { buffers, entries };
}

export function verifyPinnedFiles(options = {}) {
  return loadPinnedInputs(options).entries;
}

export function parseElf32Image(buffer, label = 'zoned-elf32') {
  if (
    buffer.length < 52
    || buffer.readUInt32BE(0) !== 0x7f454c46
    || buffer[4] !== 1
    || buffer[5] !== 1
  ) {
    throw new E193Error(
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
    segments.push(Object.freeze({
      offset: buffer.readUInt32LE(base + 4),
      virtualAddress: buffer.readUInt32LE(base + 8),
      fileSize: buffer.readUInt32LE(base + 16),
      memorySize: buffer.readUInt32LE(base + 20),
    }));
  }
  if (segments.length === 0) {
    throw new E193Error('elf-segment-invalid', `${label}: no PT_LOAD segments`);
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
        && address + byteLength
          <= candidate.virtualAddress + candidate.fileSize
      ));
      if (!segment) {
        throw new E193Error(
          'elf-range-unmapped',
          `${label}: ${hex32(address)} + ${byteLength}`,
        );
      }
      const offset = segment.offset + address - segment.virtualAddress;
      return buffer.subarray(offset, offset + byteLength);
    },
    containsMemoryRange(address, byteLength) {
      return segments.some((candidate) => (
        address >= candidate.virtualAddress
        && address + byteLength
          <= candidate.virtualAddress + candidate.memorySize
      ));
    },
  };
}

export function parseElf32Sections(image) {
  const sectionHeaderOffset = image.buffer.readUInt32LE(0x20);
  const sectionHeaderEntrySize = image.buffer.readUInt16LE(0x2e);
  const sectionHeaderCount = image.buffer.readUInt16LE(0x30);
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const base = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      index,
      nameOffset: image.buffer.readUInt32LE(base),
      type: image.buffer.readUInt32LE(base + 4),
      flags: image.buffer.readUInt32LE(base + 8),
      address: image.buffer.readUInt32LE(base + 12),
      offset: image.buffer.readUInt32LE(base + 16),
      size: image.buffer.readUInt32LE(base + 20),
      link: image.buffer.readUInt32LE(base + 24),
      entrySize: image.buffer.readUInt32LE(base + 36),
    });
  }
  return sections;
}

export function parseElf32SymbolTable(image, sections = parseElf32Sections(image)) {
  const symbolSection = sections.find((section) => section.type === 2);
  const stringSection = sections.find(
    (section) => section.index === symbolSection?.link
      && section.type === 3,
  );
  if (!symbolSection || !stringSection) {
    throw new E193Error(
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
    if (!nameOffset) continue;
    if (nameOffset >= stringSection.size) {
      throw new E193Error(
        'elf-symbol-name-invalid',
        `${hex32(offset)}: name offset outside string table`,
      );
    }
    const start = stringSection.offset + nameOffset;
    const end = image.buffer.indexOf(0, start);
    if (end < 0 || end > stringSection.offset + stringSection.size) {
      throw new E193Error('elf-symbol-name-invalid', hex32(offset));
    }
    const name = image.buffer.toString('latin1', start, end);
    if (!name) continue;
    const existing = symbols.get(name);
    if (existing && size === 0) continue;
    symbols.set(name, Object.freeze({ name, address, size }));
  }
  return symbols;
}

export function selectTextSection(image, sections = parseElf32Sections(image)) {
  const candidates = sections.filter((section) => (
    section.type === 1 && (section.flags & 0x4) !== 0
  ));
  requireCondition(
    candidates.length > 0,
    'text-section-missing',
    'no executable PROGBITS section',
  );
  return candidates.reduce((largest, candidate) => (
    !largest || candidate.size > largest.size ? candidate : largest
  ), null);
}

function symbolPin(name, address, size, digest, role) {
  return Object.freeze({
    id: name,
    name,
    address,
    size,
    sha256: digest,
    role,
  });
}

export const SYMBOL_PINS = Object.freeze([
  symbolPin(
    'read_npcbase_table',
    0x08053b6c,
    3_988,
    '6d7087c9bfc28b1153a5d9a4e294a2ff99d4e5036225534864702566a935344e',
    'SQL row decode, active_weapon column into NPCBase +0x100',
  ),
  symbolPin(
    'init_game',
    0x0805eb60,
    363,
    '60bb428f5a5e1d1ced2e0fbb992467f515f8d2b145d5bb6725240d70d76befe9',
    'seed time+pid into srandom and boot_table call',
  ),
  symbolPin(
    'get_missed_pulse',
    0x0805ed78,
    223,
    'c2029b1438730023c44707ed5f199306c55b9f32465e8236109db13598a37b26',
    '100 ms pulse prediction and missed-pulse conversion',
  ),
  symbolPin(
    'game_loop',
    0x0805f2a4,
    1_677,
    '54bc09a0644ffe537f3c294fe2d7f5b4757aa15c532c4898d295c1ad3ec20504',
    '100000 us select wait, missed-pulse catch-up and heartbeat',
  ),
  symbolPin(
    'heartbeat',
    0x080632b0,
    419,
    'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa',
    'perform_violence every tick, tick_update every 60 ticks',
  ),
  symbolPin(
    'tick_update',
    0x08062868,
    1_350,
    '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701',
    'spawn +0xe50 progress increment and +0x19c clamp',
  ),
  symbolPin(
    'make_battle',
    0x08093474,
    287,
    '2154181155039eb1b9f1ea7e4df58998532df0115c6ffdcc6f70b319017b9b7e',
    'copy +0xe50 to battle +8/+0xc then clear +0xe50',
  ),
  symbolPin(
    'delete_battle',
    0x08093660,
    259,
    '7484072cef78abe521db2a34f274de3f7a23a9148b62c64b870c968696e5cc0b',
    'restore battle +8 into spawn +0xe50',
  ),
  symbolPin(
    'make_cast',
    0x080a16c8,
    399,
    '3b2ded9a570b2cdbd8dbabf67a9774071ab1f5b8e9338e63e5080c219762fa53',
    'cast object creation and delay cache consumer',
  ),
  symbolPin(
    'spawn_get_art_downtime',
    0x080a2dec,
    268,
    'f129d6989aa85c984aa4bb8e19a1d2b9e2f4020916fef2577e4d8ec907336c61',
    'artifact downtime reader of +0x19c',
  ),
  symbolPin(
    'spawn_get_art_recastingtime',
    0x080a2ef8,
    268,
    'fef903421893a69d97cb54fd6e6c28c13bb1d0fb9685941e9c02b1dea3513912',
    'artifact recasting-time reader of +0x19c',
  ),
  symbolPin(
    'parse_field_val',
    0x0812217c,
    214,
    '49ef118752e008ffcaafef54503070a8fb281c197c398215daa93d0d47d1cf92',
    'tab tokenizer, skips dummy token',
  ),
  symbolPin(
    'load_table',
    0x08122254,
    3_565,
    '4946d2f14d5ea728feb36aeed9a9e3c6b5219570a59171d67926ee42ef386245',
    'table loader with selector 30 item_random_stat layout',
  ),
  symbolPin(
    'boot_table',
    0x08123044,
    1_515,
    'fd85d295088471d76a8288e3bcb17921dafe652ca8bf73158eb514ed06539222',
    '52 direct load_table calls including item_random_stat',
  ),
  symbolPin(
    'spawn_change_active_weapon',
    0x080b6650,
    1_119,
    'e2ac03cc412e87e7ade4023df75cde3af3c1e60aeffe65ad1f58333bc4d25af8',
    'player active-group strip/wear helper over 0/1/2',
  ),
  symbolPin(
    'DoUpActiveWeapon',
    0x080b6ab0,
    647,
    '0fdb22b811cc65bcd6615656521647d30ed31e2ce0fa91eb7ca91f78e8422004',
    'message active-group handler and post-write recompute chain',
  ),
  symbolPin(
    'battle_body',
    0x080bafa8,
    2_813,
    'aca53c4719d5100ebe90e40115689185edd8c650f7e7575dd8596e559f3ee430',
    'combat entry scanner with active_weapon==2 skip',
  ),
  symbolPin(
    'perform_violence',
    0x080bbb9c,
    66,
    '614007f8f88bf010acd4d2082fd69ea75a47b3e54b0c6115c43791574c8da869',
    'per-tick combat entry call to battle_body',
  ),
  symbolPin(
    'lnumber',
    0x08065000,
    105,
    '958f1e05631a564689c791255e715996fc12e99ef6a4da0242e9d1f171fc44bd',
    'direct random caller',
  ),
  symbolPin(
    'dice',
    0x0806506c,
    117,
    '4b6fb116558974f58e1a9e8a469e0ec6942a2c9709c22f3a6a89307152cebd2a',
    'direct random caller',
  ),
  symbolPin(
    'my_srandom',
    0x0806871c,
    18,
    '0fadcdb0e79dc7a7a1aae80d2368052790fadc5e2721fb10cd63b1d128f43df3',
    'separate my-RNG state setter',
  ),
  symbolPin(
    'my_random',
    0x08068730,
    233,
    '5482a37562a3cabc3fb146de91833f8fc80eddafe93bd71280e3ff89a25d5dcf',
    'separate my-RNG generator',
  ),
  symbolPin(
    'random@@GLIBC_2.0',
    0x08049cb0,
    106,
    'd991c345dbe7472d06a4d275f8393cfb31c0afa0e54d12eb39fe971bb6218879',
    'libc random target for direct-call census',
  ),
  symbolPin(
    'srandom@@GLIBC_2.0',
    0x0804a1a0,
    103,
    '0b670f542ec4232cc220fe06c06674237e6ba7c9f1967f28f4aa94996e3c3803',
    'libc srandom target for direct-call census',
  ),
  symbolPin(
    'spawn_adjust_delay',
    0x0808eaa0,
    532,
    'a85c99004b960ae549d03d8a94b2cba1062df0d80305ee6f5d63d10f71542398',
    'delay dispatch over active groups 0/1/2 with fallback 10000',
  ),
  symbolPin(
    'spawn_adjust_damage',
    0x0808ed44,
    864,
    '29c923ad896dd1b6f7d5d4d8d4726a8f14bf220b744a4a437ae0623c4b564dbc',
    'damage dispatch over active groups 0/1/2 with common notify tail',
  ),
  symbolPin(
    'spawn_adjust_hittype',
    0x0808f0a4,
    216,
    '14b90aaeef47634fccffec7abd0bbecb8f272b586d39038eea424819061e5716',
    'hittype dispatch over active groups 0/1/2, preserving unknown group',
  ),
  symbolPin(
    'DoNotifySpawnDamage',
    0x0808ecb4,
    141,
    '5d2ee0fbd1c1658903fac248ba6119e3c7663a49c4d3ecd4526549a2921536d7',
    '16-byte copy, 8-byte header overwrite and queue commit',
  ),
  symbolPin(
    'npc_change_active_weapon',
    0x0808b1d0,
    926,
    '2d37af1e19770b77e96d51ed0c9836a57304a419dc1143f6c3072f91ceaee157',
    'NPC active switch only for 0/1, preserving 2/10',
  ),
  symbolPin(
    'make_npc',
    0x0809a76c,
    5_062,
    '7de026355641275812ac997537eed689af2ab491db08a070c77d7ad48e940d17',
    'NPCBase +0x100 to NPC +0x6b0 propagation',
  ),
  symbolPin(
    'make_spawn_npc',
    0x08089e24,
    1_316,
    '282191ecec44f9a8378ce0975f00f39d27254cc4e9a953e470bd7f46724d9e8f',
    'NPC +0x6b0 to spawn +0x1b4 propagation',
  ),
  symbolPin(
    'equip_spawn_npc',
    0x0808b570,
    463,
    '64b1c0795d243db656324799164a2cd8fcc96dc786c7e58e88fdf0d823d4e9ea',
    'post-equip NPC active switch call',
  ),
  symbolPin(
    'get_item_random_stat_table_value',
    0x081216b0,
    251,
    'd2a6da75f64bdfd7e736a1023c48ebf3f09bab13b8bd2e5626cbe7598541f1bf',
    'random-stat category/level lookup and 90-row scan',
  ),
  symbolPin(
    'add_itemins_randomstat',
    0x080987c0,
    407,
    '45af87ab8eb6b1637c6f0e378fb58d9e6696325698a522ce48d67257104b27a3',
    'downstream random-stat consumer',
  ),
  symbolPin(
    'number',
    0x08064f94,
    105,
    '3f1a36636f47eeea45c0d55d675273cd197e2186fa83388b0a6c7a02f0292f50',
    'direct random caller',
  ),
  symbolPin(
    'make_spawn_npc_announce',
    0x0808b9bc,
    397,
    '46710d1448bfc49d5ab65cbe4e6c4e4eca5280c3bbc7ce265b19a99e6a82cb04',
    'spawn adjust pipeline owner',
  ),
  symbolPin(
    'commit_addto_queue',
    0x08067a68,
    250,
    'deb1fc0abfc7932de37a19a48156126a920db89d9eb8c9280b30873262957d49',
    'notification queue commit called after header overwrite',
  ),
  symbolPin(
    'find_session_spawnpointer',
    0x08077668,
    114,
    '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1',
    'damage notification session gate',
  ),
  symbolPin(
    'lmemcpy',
    0x08065150,
    135,
    '761275a9290df69c380e944de0defb5f5997a23409242939d0fb024b7218294e',
    '16-byte record copy helper',
  ),
  symbolPin(
    'main',
    0x0805e2a4,
    2_236,
    '1b5c994379bd22d61a7427a60d86fb10f88e818677aecc07b960fb37f73b0849',
    'calls init_game at 0x0805eb4e',
  ),
  symbolPin(
    'time@@GLIBC_2.0',
    0x08049dc0,
    68,
    '5003ebc17572c888987d32dc58befd48c5361743ceec9e6180d6781fb3c046a1',
    'RNG seed time source',
  ),
  symbolPin(
    'getpid@@GLIBC_2.0',
    0x08049a90,
    50,
    '17f9c5d54e1b62e549039ad726aa4f0777bd705dbd9a3dc6775f7ebdbe1034ba',
    'RNG seed pid source',
  ),
  symbolPin(
    'gettimeofday@@GLIBC_2.0',
    0x0804a000,
    62,
    'c1ec7c3610f66af56456e960f1f7005d2a13138371a9f3476222b77c7d7f7454',
    'pulse clock source',
  ),
  symbolPin(
    'select@@GLIBC_2.0',
    0x08049bc0,
    76,
    '7b87c3d9e2a4569bba5cc267371eb1c0869fb454d8f16b205df12f84fd95ac29',
    'game-loop wait primitive',
  ),
  symbolPin(
    'usleep@@GLIBC_2.0',
    0x08049a10,
    81,
    '2984d415d8c92f92903168c697313782c10e3bc82cd26f6c85222e258a85546d',
    'EINTR retry wait',
  ),
  symbolPin(
    'process_start_craft',
    0x0812a760,
    2_030,
    '3c1a5ef548cc464b79de24c257e470c0961e6af56bb8dc4036c2115d081ef802',
    'two direct random call sites',
  ),
  symbolPin(
    'process_start_gathering',
    0x0812fea0,
    1_059,
    'c2d4fe1c359a6380cad10d9ca305e39a96dd7ca39bcfc4820d9989cb58d3bdbd',
    'one direct random call site',
  ),
  symbolPin(
    'npc_adjust_equip_items',
    0x080cbc30,
    756,
    '90ec081444b4ee61178763aaca23ea3ed17dfe79f401406bc7390f5cefa5a71a',
    'active-group filtered NPC equipment accumulator',
  ),
  symbolPin(
    'get_active_weapon_attack_range',
    0x0808f640,
    692,
    '4ce3634044f4e34e0156967788f51370a8a04e79de2c4020704a6c6bd773abe4',
    'group2 range reads slot3 and applies 20.0f',
  ),
]);

export const STORAGE_SYMBOL_PINS = Object.freeze([
  Object.freeze({
    id: 'item_random_stat_table',
    address: 0x083c2680,
    size: 18_000,
    storage: 'bss',
    role: '90 rows times 50 int32 columns in BSS',
  }),
  Object.freeze({
    id: 'pulse',
    address: 0x081673b0,
    size: 4,
    storage: 'data',
    initialHex: '01000000',
    initialSha256:
      '67abdd721024f0ff4e0b3f4c2fc13bc5bad42d0b7851d456d88d203d15aaa450',
    role: 'file-backed initial pulse counter incremented once per heartbeat tick',
  }),
  Object.freeze({
    id: 'missed_pulses',
    address: 0x081673b4,
    size: 4,
    storage: 'data',
    initialHex: '00000000',
    initialSha256:
      'df3f619804a92fdb4057192dc43dd748ea778adc52bc498ce80524c014b81119',
    role: 'file-backed catch-up pulse accumulator',
  }),
  Object.freeze({
    id: 'pulse_timecode',
    address: 0x083e982c,
    size: 2,
    storage: 'bss',
    role: 'u16 timecode written to notify header +6',
  }),
  Object.freeze({
    id: 'seed',
    address: 0x0817a1fc,
    size: 4,
    storage: 'bss',
    role: 'my_random private state, independent of libc random',
  }),
]);

export const BSS_SYMBOL_PINS = Object.freeze(
  STORAGE_SYMBOL_PINS.filter((pinSpec) => pinSpec.storage === 'bss'),
);
export const DATA_SYMBOL_PINS = Object.freeze(
  STORAGE_SYMBOL_PINS.filter((pinSpec) => pinSpec.storage === 'data'),
);

function rawAnchor(id, address, bytes, digest, role) {
  return Object.freeze({ id, address, bytes, sha256: digest, role });
}

export const RAW_ANCHOR_SPECS = Object.freeze([
  rawAnchor(
    'npcbase_active_weapon_decode',
    0x0805471a,
    57,
    '20907ba9b31ce157d59b8cf1772d4bdf605d3f3d5b0a3d313ebf8c040d85944a',
    'active_weapon source +0x130, atoi, 0x124 row stride, destination +0x100',
  ),
  rawAnchor(
    'make_npc_active_copy',
    0x0809a9fd,
    12,
    '57aeb50c0dd4f4265a2512159dc17afa9261acf1132bd715d4e4316f7698a00c',
    'NPCBase +0x100 to NPC +0x6b0',
  ),
  rawAnchor(
    'make_spawn_npc_active_copy',
    0x0808a0cb,
    12,
    'cba7d45158ff3da408e551d35e555b38b222b73543e713d784e4eae4b2061252',
    'NPC +0x6b0 to spawn +0x1b4',
  ),
  rawAnchor(
    'equip_spawn_initial_switch',
    0x0808b72c,
    16,
    '3546733d6fac3a135d0c4151aa282d8d3d4e15201c363e37cc724c6989e0f3b5',
    'equip_spawn_npc calls npc_change_active_weapon',
  ),
  rawAnchor(
    'npc_switch_zero_branch',
    0x0808b22b,
    64,
    '2410557ba8f101b29fc9ebead75f6266f5d3bb097c06076e1a21b2c6ba32127c',
    'NPC helper branch only when active_weapon==0',
  ),
  rawAnchor(
    'npc_switch_one_branch',
    0x0808b3ca,
    16,
    'c9d32b6f1acc0bfe6953e8e86994cbd4f8941f58d901de26e66ca9ef861059f8',
    'NPC helper branch only when active_weapon==1',
  ),
  rawAnchor(
    'player_switch_casting_gate',
    0x080b66b4,
    30,
    '24454d37ba06d130b54c8a9669f407274be595d6102d673b289e048fb2652b61',
    'player active switch returns 0 when is_spawn_casting is true',
  ),
  rawAnchor(
    'player_switch_old_dispatch',
    0x080b6940,
    43,
    '9368c0b3f83534c3f4419c059d7ac9d2423635ac6acd259de0f13e4f25ce4872',
    'old active switch cases 0, 1, 2 and common default',
  ),
  rawAnchor(
    'player_switch_new_dispatch',
    0x080b69f4,
    43,
    'a1536477dbb1c925b7adab7c086813a7612fbf9d5ebb30f039fa89a59ad21b88',
    'new active switch cases 0, 1, 2 and common default',
  ),
  rawAnchor(
    'player_switch_default_return',
    0x080b6aa8,
    6,
    '73bc0d396f14b9181c17e5de0d485aac3ab2878b6f7c551941d42a9da531e61b',
    'helper returns success(1) at common tail even for unknown target',
  ),
  rawAnchor(
    'do_up_message_gate_writeback',
    0x080b6ba4,
    96,
    'bf3670a09d5605241d8d5e80b2c7d7048e2a64dcc32f6e8cc5d0fb6ecb4b6b25',
    'message target u16 +0xa, helper call, active_weapon writeback',
  ),
  rawAnchor(
    'battle_body_skip_group2',
    0x080bb29c,
    26,
    '5f6cdc9101c12e0d907a0bd185c6f8aeb7bcc212d4e6d098de88737c3cfffabc',
    'battle_body skips only active_weapon==2 entries',
  ),
  rawAnchor(
    'delay_unknown_default',
    0x0808ec98,
    26,
    '8ecb5b45610689ab52b5e174dab3133d8a6a37914c98f8df3e8abc498e096e33',
    'unknown active group writes +0x19c and +0x1ac both 10000',
  ),
  rawAnchor(
    'damage_dispatch_group2_skip',
    0x0808ef70,
    16,
    '448c20ca8e588b51edb0b4463b19efdc216170737d297d34a108f19365064eb2',
    'damage dispatch only takes group2 branch when active_weapon==2',
  ),
  rawAnchor(
    'damage_common_notify_tail',
    0x0808f027,
    26,
    'ca7a51021232961c65ed3453b66b750dd191a98087285dd619d1c23545db2088',
    'unknown group reaches common kind2/session notify gate without cache rewrite',
  ),
  rawAnchor(
    'hittype_dispatch_group2_skip',
    0x0808f138,
    16,
    '5ed4f0adcc7d9df48b8a574465d6ef57c4dc298d9603c919d611b09f2e290274',
    'unknown group bypasses all hittype cache writes',
  ),
  rawAnchor(
    'notify_copy_overwrite_commit',
    0x0808ecf0,
    76,
    '5beb03659e964cb0860d5236683dff6bbd7f24f239e6e5339b388453a5264e3d',
    'copy16, overwrite record+4..+11 header, commit_addto_queue',
  ),
  rawAnchor(
    'notify_unknown_prefix_source',
    0x0808f056,
    73,
    'bc8f4dfb7d0a29d5e62f7d3b9e87964e10e25a154edb5f52175c2ab4bfa23620',
    'four u16 at ebp-0x20 but ebp-0x28 passed to DoNotifySpawnDamage',
  ),
  rawAnchor(
    'game_loop_100ms_wait',
    0x0805f407,
    52,
    '7b55070d84409e444e9d0a227251d10a4f1ebf76da456f593ea46f5afceba60a',
    'timeval {0,100000} and select wait',
  ),
  rawAnchor(
    'game_loop_tick_heartbeat',
    0x0805f8e8,
    20,
    'e64886eb99bc37ba7ce50ff4108595ac7cc54facbf6d26c4c7d1999d0590a5b3',
    'increment global pulse and call heartbeat(pulse)',
  ),
  rawAnchor(
    'tick_update_elapsed_clamp',
    0x08062a15,
    79,
    '7443843765403ef9af1b312582273c7a4070b98d2d72652f07c70283a6c8dd48',
    'skip bit 0x10, +60 progress increment and +0x19c clamp',
  ),
  rawAnchor(
    'make_battle_timer_carry',
    0x0809351a,
    42,
    'eca68f84b7a5727c158c8da7d9ed2ce6888b5ab25753874698e6553b3f65225f',
    'battle +8/+0xc receive spawn +0xe50 and spawn timer is cleared',
  ),
  rawAnchor(
    'delete_battle_timer_carry',
    0x08093694,
    15,
    'd0461235e9d67fb0717ce5133047edbff4d0220cec59e8e70393cec95ca6a4fc',
    'battle +8 restored to spawn +0xe50',
  ),
  rawAnchor(
    'make_cast_delay_load',
    0x080a17a5,
    88,
    '0bc81a47aa4a4b8b31cbb588cb9417553abc3fc956db08595797f8a7ff41a918',
    'x87 delay consumer of +0x19c in make_cast',
  ),
  rawAnchor(
    'init_game_rng_seed',
    0x0805eb7d,
    34,
    '40cb10c5ab8b94bd16821ab1226017d6ed35bb9376912576ff8185c313996562',
    'time(0)+getpid() passed to srandom',
  ),
  rawAnchor(
    'my_rng_state_store',
    0x08068724,
    10,
    '6c4277ad4e8aef3a9ef519965d495139565067daa505e63c3e953d25e77fa9a9',
    'my_srandom stores private state at 0x0817a1fc',
  ),
  rawAnchor(
    'boot_random_table_load',
    0x0812338d,
    19,
    'ca79b3630779750a62d9ee1c658139ffbe8bd99beb4bedc322ac5b40a9df063b',
    'push selector 30, cols 50, rows 90, path 0x08162358 and call load_table',
  ),
  rawAnchor(
    'load_table_selector30_store',
    0x08122a8c,
    73,
    'b9d5af6ba99274619a1ee3b11c84bb04393359490ab19fcc1c7b80f24dbdb2c7',
    'selector 30 row stride 50 and store to item_random_stat_table',
  ),
  rawAnchor(
    'getter_level_clamp_target',
    0x081216d8,
    72,
    '0c6037717461f90743e20dcfae64ff0a4e931fa0b5b5438bc8b82c34651c8710',
    'level clamp 1..300 and ceil-to-10 target calculation',
  ),
  rawAnchor(
    'getter_scan_category_target',
    0x08121728,
    118,
    '950758bec4e5579ff5590719cc8c38f71c03813ebd451883fcb3648b166de15d',
    'scan rows 0..89, match category/target and return row+8',
  ),
  rawAnchor(
    'parse_field_val_skip_dummy',
    0x08122208,
    58,
    'fcd0d96687f5fb4769a6045d381558ec4aa55cdae2c1e90849cca60996774619',
    'token zero is skipped before storing 50 data cells',
  ),
  rawAnchor(
    'scheduler_float_pair_a',
    0x0814ebfc,
    8,
    '9071fd259f440664a6915b1772f08edbe46bcd247b6469fd19116ab0f9fe253e',
    'float32 pair 10.0f, 100.0f',
  ),
  rawAnchor(
    'scheduler_float_pair_b',
    0x0814ec14,
    8,
    'c9bcef673e9be03ece8ed3359f17ec5ac041dd98577832b4f8fe084a8b0d2340',
    'float32 pair 100.0f, 100.0f',
  ),
  rawAnchor(
    'delay_float_pair',
    0x0814ce64,
    8,
    '1ce164e618df29322da85fe143ba7deff9a038c4ebe62e000f1054b244483ade',
    'float32 pair 100.0f, 0.8999999761581421f',
  ),
  rawAnchor(
    'random_table_path_string',
    0x08162358,
    22,
    '1936e34c463b98b5858a8e798c5cfeb706dde8b64771bee00be10b5a861c624d',
    'NUL-terminated ./item_random_stat.txt',
  ),
]);

export const DIRECT_CALL_TARGETS = Object.freeze([
  Object.freeze({
    target: 'random@@GLIBC_2.0',
    expectedSites: Object.freeze([
      0x08064fb9,
      0x08065025,
      0x080650a0,
      0x0812aaf8,
      0x0812ac90,
      0x081300eb,
    ]),
  }),
  Object.freeze({
    target: 'srandom@@GLIBC_2.0',
    expectedSites: Object.freeze([0x0805eb9a]),
  }),
  Object.freeze({
    target: 'my_random',
    expectedSites: Object.freeze([]),
  }),
  Object.freeze({
    target: 'my_srandom',
    expectedSites: Object.freeze([]),
  }),
  Object.freeze({
    target: 'get_missed_pulse',
    expectedSites: Object.freeze([0x0805f88c]),
  }),
  Object.freeze({
    target: 'heartbeat',
    expectedSites: Object.freeze([0x0805f8f4, 0x0805fc77, 0x0806038c]),
  }),
  Object.freeze({
    target: 'tick_update',
    expectedSites: Object.freeze([0x080633ba]),
  }),
  Object.freeze({
    target: 'perform_violence',
    expectedSites: Object.freeze([0x0806337c]),
  }),
  Object.freeze({
    target: 'game_loop',
    expectedSites: Object.freeze([0x0805ec8e]),
  }),
  Object.freeze({
    target: 'init_game',
    expectedSites: Object.freeze([0x0805eb4e]),
  }),
  Object.freeze({
    target: 'boot_table',
    expectedSites: Object.freeze([0x0805ebb5]),
  }),
  Object.freeze({
    target: 'load_table',
    expectedCount: 52,
    requiredSites: Object.freeze([0x08123398]),
  }),
  Object.freeze({
    target: 'DoNotifySpawnDamage',
    expectedSites: Object.freeze([0x0808f09a]),
  }),
  Object.freeze({
    target: 'spawn_change_active_weapon',
    expectedSites: Object.freeze([0x08089991, 0x080b6bbb]),
  }),
  Object.freeze({
    target: 'DoUpActiveWeapon',
    expectedSites: Object.freeze([0x0806a211]),
  }),
  Object.freeze({
    target: 'battle_body',
    expectedSites: Object.freeze([0x080bbbad]),
  }),
]);

export const EXPECTED_ACTIVE_WEAPON_ROWS = Object.freeze([
  Object.freeze({ MobID: 96, row: 3_024, activeWeapon: 10 }),
  Object.freeze({ MobID: 50018, row: 1_803, activeWeapon: 2 }),
  Object.freeze({ MobID: 50076, row: 1_745, activeWeapon: 2 }),
  Object.freeze({ MobID: 50117, row: 1_704, activeWeapon: 2 }),
  Object.freeze({ MobID: 50154, row: 1_667, activeWeapon: 2 }),
  Object.freeze({ MobID: 50200, row: 1_621, activeWeapon: 2 }),
  Object.freeze({ MobID: 50241, row: 1_580, activeWeapon: 2 }),
  Object.freeze({ MobID: 51031, row: 790, activeWeapon: 2 }),
  Object.freeze({ MobID: 51084, row: 737, activeWeapon: 2 }),
  Object.freeze({ MobID: 51138, row: 683, activeWeapon: 2 }),
  Object.freeze({ MobID: 51201, row: 620, activeWeapon: 2 }),
  Object.freeze({ MobID: 51246, row: 575, activeWeapon: 2 }),
  Object.freeze({ MobID: 51294, row: 527, activeWeapon: 2 }),
  Object.freeze({ MobID: 51316, row: 505, activeWeapon: 2 }),
  Object.freeze({ MobID: 51622, row: 3_370, activeWeapon: 2 }),
  Object.freeze({ MobID: 51682, row: 3_428, activeWeapon: 2 }),
  Object.freeze({ MobID: 51729, row: 3_474, activeWeapon: 2 }),
  Object.freeze({ MobID: 51756, row: 3_501, activeWeapon: 2 }),
  Object.freeze({ MobID: 51791, row: 3_536, activeWeapon: 2 }),
  Object.freeze({ MobID: 51815, row: 3_560, activeWeapon: 2 }),
  Object.freeze({ MobID: 51857, row: 3_602, activeWeapon: 2 }),
]);

export const EXPECTED_SELECTED_ITEMS = Object.freeze([
  Object.freeze({
    ItemID: 1040,
    category: 4,
    weapon_type: 13,
    slot: 8,
    attack_range: 0,
    armor_ac: 0,
  }),
  Object.freeze({
    ItemID: 1551,
    category: 1,
    weapon_type: 0,
    slot: 262_144,
    attack_range: 0,
    armor_ac: 7,
  }),
  Object.freeze({
    ItemID: 1552,
    category: 1,
    weapon_type: 0,
    slot: 2_097_152,
    attack_range: 0,
    armor_ac: 5,
  }),
  Object.freeze({
    ItemID: 1553,
    category: 1,
    weapon_type: 0,
    slot: 1_048_576,
    attack_range: 0,
    armor_ac: 2,
  }),
  Object.freeze({
    ItemID: 1554,
    category: 1,
    weapon_type: 0,
    slot: 524_288,
    attack_range: 0,
    armor_ac: 2,
  }),
  Object.freeze({
    ItemID: 20518,
    category: 1,
    weapon_type: 0,
    slot: 524_288,
    attack_range: 0,
    armor_ac: 26,
  }),
  Object.freeze({
    ItemID: 20520,
    category: 1,
    weapon_type: 0,
    slot: 1_048_576,
    attack_range: 0,
    armor_ac: 26,
  }),
  Object.freeze({
    ItemID: 20521,
    category: 4,
    weapon_type: 15,
    slot: 1,
    attack_range: 0,
    armor_ac: 82,
  }),
  Object.freeze({
    ItemID: 20522,
    category: 5,
    weapon_type: 0,
    slot: 65_536,
    attack_range: 0,
    armor_ac: 8,
  }),
  Object.freeze({
    ItemID: 20529,
    category: 4,
    weapon_type: 5,
    slot: 3,
    attack_range: 100,
    armor_ac: 0,
  }),
  Object.freeze({
    ItemID: 20792,
    category: 4,
    weapon_type: 3,
    slot: 3,
    attack_range: 100,
    armor_ac: 0,
  }),
  Object.freeze({
    ItemID: 20795,
    category: 4,
    weapon_type: 3,
    slot: 3,
    attack_range: 100,
    armor_ac: 0,
  }),
  Object.freeze({
    ItemID: 20797,
    category: 4,
    weapon_type: 15,
    slot: 1,
    attack_range: 0,
    armor_ac: 3,
  }),
  Object.freeze({
    ItemID: 2037,
    category: 13,
    weapon_type: 0,
    slot: 0,
    attack_range: 0,
    armor_ac: 0,
  }),
  Object.freeze({
    ItemID: 40942,
    category: 10,
    weapon_type: 0,
    slot: 0,
    attack_range: 0,
    armor_ac: 0,
  }),
]);

function verifySymbolPins(image, symbols) {
  return SYMBOL_PINS.map((pinSpec) => {
    const symbol = symbols.get(pinSpec.name);
    if (!symbol) {
      throw new E193Error(
        'symbol-missing',
        `${pinSpec.name}: absent from .symtab`,
      );
    }
    if (symbol.address !== pinSpec.address || symbol.size !== pinSpec.size) {
      throw new E193Error(
        'symbol-metadata-mismatch',
        `${pinSpec.name}: expected ${hex32(pinSpec.address)}/${pinSpec.size}, `
          + `got ${hex32(symbol.address)}/${symbol.size}`,
      );
    }
    const raw = image.readVirtual(symbol.address, symbol.size);
    const digest = sha256(raw);
    if (digest !== pinSpec.sha256) {
      throw new E193Error(
        'symbol-digest-mismatch',
        `${pinSpec.name}: expected ${pinSpec.sha256}, got ${digest}`,
      );
    }
    return {
      id: pinSpec.id,
      name: pinSpec.name,
      address: hex32(pinSpec.address),
      bytes: pinSpec.size,
      sha256: digest,
      role: pinSpec.role,
      symtabMatched: true,
      rawSliceMatched: true,
    };
  });
}

function verifyStorageSymbolPins(image, sections, symbols) {
  return STORAGE_SYMBOL_PINS.map((pinSpec) => {
    const symbol = symbols.get(pinSpec.id);
    if (!symbol) {
      throw new E193Error(
        'storage-symbol-missing',
        `${pinSpec.id}: absent from .symtab`,
      );
    }
    if (symbol.address !== pinSpec.address || symbol.size !== pinSpec.size) {
      throw new E193Error(
        'storage-symbol-metadata-mismatch',
        `${pinSpec.id}: expected ${hex32(pinSpec.address)}/${pinSpec.size}, `
          + `got ${hex32(symbol.address)}/${symbol.size}`,
      );
    }
    if (!image.containsMemoryRange(pinSpec.address, pinSpec.size)) {
      throw new E193Error(
        'storage-symbol-unmapped',
        `${pinSpec.id}: outside loaded memory ranges`,
      );
    }
    const fileBacked = image.segments.some((segment) => (
      pinSpec.address >= segment.virtualAddress
      && pinSpec.address + pinSpec.size
        <= segment.virtualAddress + segment.fileSize
    ));
    if (pinSpec.storage === 'bss') {
      const inNoBitsSection = sections.some((section) => (
        section.type === 8
        && pinSpec.address >= section.address
        && pinSpec.address + pinSpec.size <= section.address + section.size
      ));
      if (fileBacked || !inNoBitsSection) {
        throw new E193Error(
          'bss-symbol-not-memory-only',
          `${pinSpec.id}: expected SHT_NOBITS loaded memory`,
        );
      }
      return {
        id: pinSpec.id,
        address: hex32(pinSpec.address),
        bytes: pinSpec.size,
        role: pinSpec.role,
        storage: 'bss',
        symtabMatched: true,
        memoryRangeMatched: true,
        sectionMatched: true,
      };
    }
    const inFileBackedSection = sections.some((section) => (
      section.type === 1
      && pinSpec.address >= section.address
      && pinSpec.address + pinSpec.size <= section.address + section.size
    ));
    if (!fileBacked || !inFileBackedSection) {
      throw new E193Error(
        'data-symbol-not-file-backed',
        `${pinSpec.id}: expected file-backed PROGBITS loaded memory`,
      );
    }
    const raw = image.readVirtual(pinSpec.address, pinSpec.size);
    const initialHex = raw.toString('hex');
    const initialSha256 = sha256(raw);
    if (
      initialHex !== pinSpec.initialHex
      || initialSha256 !== pinSpec.initialSha256
    ) {
      throw new E193Error(
        'data-symbol-initial-mismatch',
        `${pinSpec.id}: expected ${pinSpec.initialHex}/${pinSpec.initialSha256}, `
          + `got ${initialHex}/${initialSha256}`,
      );
    }
    return {
      id: pinSpec.id,
      address: hex32(pinSpec.address),
      bytes: pinSpec.size,
      role: pinSpec.role,
      storage: 'data',
      initialHex,
      initialSha256,
      symtabMatched: true,
      memoryRangeMatched: true,
      sectionMatched: true,
      initialSliceMatched: true,
    };
  });
}

function verifyRawAnchors(image) {
  return RAW_ANCHOR_SPECS.map((spec) => {
    const raw = image.readVirtual(spec.address, spec.bytes);
    const digest = sha256(raw);
    if (digest !== spec.sha256) {
      throw new E193Error(
        'raw-anchor-mismatch',
        `${spec.id}: expected ${spec.sha256}, got ${digest}`,
      );
    }
    return {
      id: spec.id,
      address: hex32(spec.address),
      bytes: spec.bytes,
      sha256: digest,
      hex: raw.toString('hex'),
      role: spec.role,
      rawSliceMatched: true,
    };
  });
}

function scanDirectCalls(image, textSection) {
  const bytes = image.readVirtual(textSection.address, textSection.size);
  const calls = [];
  for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
    if (bytes[offset] !== 0xe8) continue;
    const relative = bytes.readInt32LE(offset + 1);
    calls.push({
      site: (textSection.address + offset) >>> 0,
      target: (textSection.address + offset + 5 + relative) >>> 0,
    });
  }
  return calls;
}

function ownerNameAt(sortedSymbols, address) {
  let low = 0;
  let high = sortedSymbols.length - 1;
  let owner = null;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const candidate = sortedSymbols[middle];
    if (candidate.address <= address) {
      owner = candidate;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return owner && address < owner.address + owner.size
    ? owner.name
    : null;
}

function buildDirectCallerCensus(image, symbols, textSection) {
  const allCalls = scanDirectCalls(image, textSection);
  const sortedSymbols = [...symbols.values()]
    .sort((left, right) => left.address - right.address);
  return DIRECT_CALL_TARGETS.map((spec) => {
    const targetSymbol = symbols.get(spec.target);
    if (!targetSymbol) {
      throw new E193Error('call-target-missing', spec.target);
    }
    const calls = allCalls
      .filter((call) => call.target === targetSymbol.address)
      .map((call) => ({
        site: hex32(call.site),
        siteAddress: call.site,
        owner: ownerNameAt(sortedSymbols, call.site),
        bytes: image.readVirtual(call.site, 5).toString('hex'),
      }))
      .sort((left, right) => left.siteAddress - right.siteAddress);
    if (spec.expectedSites) {
      const actualSites = calls.map((call) => call.siteAddress);
      if (
        actualSites.length !== spec.expectedSites.length
        || actualSites.some((site, index) => (
          site !== spec.expectedSites[index]
        ))
      ) {
        throw new E193Error(
          'direct-call-sites-mismatch',
          `${spec.target}: expected `
            + `${JSON.stringify(spec.expectedSites.map(hex32))}, got `
            + `${JSON.stringify(actualSites.map(hex32))}`,
        );
      }
    }
    if (spec.expectedCount !== undefined && calls.length !== spec.expectedCount) {
      throw new E193Error(
        'direct-call-count-mismatch',
        `${spec.target}: expected ${spec.expectedCount}, got ${calls.length}`,
      );
    }
    for (const required of spec.requiredSites ?? []) {
      if (!calls.some((call) => call.siteAddress === required)) {
        throw new E193Error(
          'required-call-site-missing',
          `${spec.target}: ${hex32(required)}`,
        );
      }
    }
    return {
      target: spec.target,
      targetAddress: hex32(targetSymbol.address),
      count: calls.length,
      sites: calls.map(({ siteAddress, ...call }) => call),
    };
  });
}

function readExactCString(image, address, expectedLength, label) {
  const bytes = image.readVirtual(address, expectedLength + 1);
  if (bytes[expectedLength] !== 0) {
    throw new E193Error(
      'cstring-terminator-missing',
      `${label}: byte ${expectedLength} is not NUL`,
    );
  }
  return bytes.subarray(0, expectedLength);
}

function analyzeBinary(buffers) {
  const zoned = buffers.get('zoned');
  const image = parseElf32Image(zoned);
  const sections = parseElf32Sections(image);
  const symbols = parseElf32SymbolTable(image, sections);
  const textSection = selectTextSection(image, sections);
  const symbolEntries = verifySymbolPins(image, symbols);
  const storageSymbolEntries = verifyStorageSymbolPins(
    image,
    sections,
    symbols,
  );
  const bssEntries = storageSymbolEntries.filter(
    (entry) => entry.storage === 'bss',
  );
  const dataEntries = storageSymbolEntries.filter(
    (entry) => entry.storage === 'data',
  );
  const rawAnchors = verifyRawAnchors(image);
  const directCallerCensus = buildDirectCallerCensus(
    image,
    symbols,
    textSection,
  );

  const sqlBytes = readExactCString(image, 0x08141f20, 1_578, 'npcbase-sql');
  const sqlText = sqlBytes.toString('latin1');
  const sqlSha256 = sha256(sqlBytes);
  if (sqlSha256 !== 'a2404f9bb98a462fdb9f1fd2456816573873c6b41f8f61ed3fa75d65a36ed3e6') {
    throw new E193Error('sql-anchor-mismatch', sqlSha256);
  }
  const sqlColumns = sqlText
    .split(',')
    .map((cell) => cell.replace(/\s+/gu, ' ').trim());
  if (
    sqlColumns.length !== 110
    || sqlColumns[76] !== 'active_weapon'
    || !/order by Mob\.MobID limit %d$/u.test(sqlText)
  ) {
    throw new E193Error(
      'sql-column-contract-mismatch',
      `columns=${sqlColumns.length}, active=${sqlColumns[76]}`,
    );
  }

  const randomPathRaw = readExactCString(
    image,
    0x08162358,
    22,
    'random-table-path',
  );
  if (randomPathRaw.toString('latin1') !== './item_random_stat.txt') {
    throw new E193Error('random-path-mismatch', randomPathRaw.toString('hex'));
  }

  const constants = {
    schedulerFloatPairA: [0x0814ebfc, 0x0814ec00].map((address) => (
      image.readVirtual(address, 4).readFloatLE(0)
    )),
    schedulerFloatPairB: [0x0814ec14, 0x0814ec18].map((address) => (
      image.readVirtual(address, 4).readFloatLE(0)
    )),
    delayFloatPair: [0x0814ce64, 0x0814ce68].map((address) => (
      image.readVirtual(address, 4).readFloatLE(0)
    )),
  };
  if (
    JSON.stringify(constants.schedulerFloatPairA) !== JSON.stringify([10, 100])
    || JSON.stringify(constants.schedulerFloatPairB) !== JSON.stringify([100, 100])
    || Math.fround(constants.delayFloatPair[0]) !== 100
    || Math.fround(constants.delayFloatPair[1]) !== Math.fround(0.9)
  ) {
    throw new E193Error(
      'float-constant-contract-mismatch',
      JSON.stringify(constants),
    );
  }

  return {
    image,
    sections,
    symbols,
    textSection,
    symbolEntries,
    storageSymbolEntries,
    bssEntries,
    dataEntries,
    rawAnchors,
    directCallerCensus,
    sql: {
      address: '0x08141f20',
      bytes: sqlBytes.length,
      sha256: sqlSha256,
      columnCount: sqlColumns.length,
      activeWeaponColumnIndex: 76,
      sampleColumns: [
        sqlColumns[0],
        sqlColumns[1],
        sqlColumns[67],
        sqlColumns[76],
        sqlColumns[109],
      ],
      orderBy: 'Mob.MobID',
      outputRecordStrideBytes: 0x124,
      activeWeaponOutputOffset: '0x100',
    },
    constants,
    machine: image.machine,
    programHeaderCount: image.programHeaderCount,
    loadSegmentCount: image.segments.length,
    textSection: {
      address: hex32(textSection.address),
      fileOffset: textSection.offset,
      bytes: textSection.size,
    },
  };
}

function decodeTableText(buffer) {
  return buffer
    .toString('utf8')
    .replace(/^\uFEFF/u, '')
    .replace(/\r?\n$/u, '');
}

export function parseItemRandomStatTable(buffer) {
  const lines = decodeTableText(buffer).split(/\r?\n/u);
  if (lines.length !== 91) {
    throw new E193Error(
      'random-table-shape-invalid',
      `expected 91 lines, got ${lines.length}`,
    );
  }
  const headerCells = lines[0].split('\t');
  if (headerCells.length !== 51 || headerCells[0] !== 'dummy') {
    throw new E193Error(
      'random-table-header-invalid',
      `expected 51 columns, got ${headerCells.length}`,
    );
  }
  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split('\t');
    if (cells.length !== 51) {
      throw new E193Error(
        'random-table-row-invalid',
        `row ${index + 1}: expected 51 cells, got ${cells.length}`,
      );
    }
    const numeric = cells.map(Number);
    if (numeric.some((value) => !Number.isInteger(value))) {
      throw new E193Error(
        'random-table-value-invalid',
        `row ${index + 1}: non-integer value`,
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
    const memoryFields = numeric.slice(1);
    if (memoryFields.length !== 50) {
      throw new E193Error(
        'random-table-memory-fields-invalid',
        `row ${index + 1}: expected 50, got ${memoryFields.length}`,
      );
    }
    return {
      index: index + 1,
      memoryRowIndex: index,
      dummy: numeric[0],
      category: numeric[1],
      targetLevel: numeric[2],
      candidates,
      memoryFields,
    };
  });
  if (rows.some((row, index) => row.dummy !== index + 1)) {
    throw new E193Error(
      'random-table-dummy-sequence-invalid',
      'expected dummy sequence 1..90',
    );
  }
  const categories = [...new Set(rows.map((row) => row.category))].sort(
    (left, right) => left - right,
  );
  const perCategoryCounts = Object.fromEntries(
    categories.map((category) => [
      category,
      rows.filter((row) => row.category === category).length,
    ]),
  );
  const expectedTargets = Array.from(
    { length: 30 },
    (_, index) => (index + 1) * 10,
  );
  for (const category of categories) {
    const targets = rows
      .filter((row) => row.category === category)
      .map((row) => row.targetLevel);
    if (JSON.stringify(targets) !== JSON.stringify(expectedTargets)) {
      throw new E193Error(
        'random-table-target-sequence-invalid',
        `category ${category}: ${targets.join(',')}`,
      );
    }
  }
  if (
    JSON.stringify(categories) !== JSON.stringify([1, 4, 5])
    || perCategoryCounts[1] !== 30
    || perCategoryCounts[4] !== 30
    || perCategoryCounts[5] !== 30
  ) {
    throw new E193Error(
      'random-table-category-contract-invalid',
      JSON.stringify(perCategoryCounts),
    );
  }
  return {
    header: headerCells,
    columnCount: headerCells.length,
    dataColumnCount: 50,
    rowCount: rows.length,
    candidateCount: 16,
    memoryRowBytes: 50 * 4,
    memoryTableBytes: 90 * 50 * 4,
    categories,
    perCategoryCounts,
    rows,
  };
}

export function parseStatBonusTable(buffer) {
  const lines = decodeTableText(buffer).split(/\r?\n/u);
  if (lines.length !== 256) {
    throw new E193Error(
      'stat-bonus-shape-invalid',
      `expected 256 lines, got ${lines.length}`,
    );
  }
  const headerCells = lines[0].split('\t');
  if (headerCells.length !== 33 || headerCells[0] !== 'stat') {
    throw new E193Error(
      'stat-bonus-header-invalid',
      `expected 33 columns, got ${headerCells.length}`,
    );
  }
  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split('\t');
    if (cells.length !== 33 || Number(cells[0]) !== index + 1) {
      throw new E193Error(
        'stat-bonus-row-invalid',
        `row ${index + 1}`,
      );
    }
    const values = cells.slice(1).map(Number);
    if (values.some((value) => !Number.isFinite(value))) {
      throw new E193Error(
        'stat-bonus-value-invalid',
        `row ${index + 1}`,
      );
    }
    return { stat: index + 1, values };
  });
  return {
    headerColumns: headerCells.length,
    fieldCount: 32,
    rowCount: rows.length,
    rows,
  };
}

function activeWeaponCensus(rows) {
  const counts = new Map();
  for (const row of rows) {
    counts.set(row.active_weapon, (counts.get(row.active_weapon) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([left], [right]) => left - right)
    .map(([activeWeapon, count]) => ({ activeWeapon, count }));
}

function analyzeDatabases(buffers) {
  const mobFrm = buffers.get('mob_frm');
  const mobMyd = buffers.get('mob_myd');
  const itemFrm = buffers.get('item_frm');
  const itemMyd = buffers.get('item_myd');
  const mobDefinition = parseLegacyFrm(mobFrm);
  const mobTable = readLegacyTableBuffers(mobFrm, mobMyd);
  const itemDefinition = parseLegacyFrm(itemFrm);
  const itemTable = readLegacyTableBuffers(itemFrm, itemMyd);

  const activeColumn = mobDefinition.columns.find(
    (column) => column.name === 'active_weapon',
  );
  if (
    mobTable.physicalRowCount !== 4_350
    || mobTable.rows.length !== 4_350
    || mobTable.recordLength !== 1_990
    || mobTable.columns.length !== 124
    || activeColumn?.dataOffset !== 1_834
  ) {
    throw new E193Error(
      'mob-table-shape-mismatch',
      JSON.stringify({
        physicalRowCount: mobTable.physicalRowCount,
        activeRowCount: mobTable.rows.length,
        recordLength: mobTable.recordLength,
        columnCount: mobTable.columns.length,
        activeColumnOffset: activeColumn?.dataOffset,
      }),
    );
  }
  if (
    itemTable.physicalRowCount !== 11_761
    || itemTable.rows.length !== 11_761
    || itemTable.recordLength !== 882
    || itemTable.columns.length !== 97
  ) {
    throw new E193Error(
      'item-table-shape-mismatch',
      JSON.stringify({
        physicalRowCount: itemTable.physicalRowCount,
        activeRowCount: itemTable.rows.length,
        recordLength: itemTable.recordLength,
        columnCount: itemTable.columns.length,
      }),
    );
  }

  const census = activeWeaponCensus(mobTable.rows);
  if (
    JSON.stringify(census) !== JSON.stringify([
      { activeWeapon: 0, count: 4_096 },
      { activeWeapon: 1, count: 233 },
      { activeWeapon: 2, count: 20 },
      { activeWeapon: 10, count: 1 },
    ])
  ) {
    throw new E193Error('mob-active-weapon-census-mismatch', JSON.stringify(census));
  }

  const nonStandardRows = [];
  for (let rowIndex = 0; rowIndex < mobTable.rows.length; rowIndex += 1) {
    const row = mobTable.rows[rowIndex];
    if (row.active_weapon === 0 || row.active_weapon === 1) continue;
    nonStandardRows.push({
      myisamRowIndex: rowIndex,
      MobID: row.MobID,
      nativename: row.nativename,
      engname: row.engname,
      levelMin: row.level_min,
      levelMax: row.level_max,
      type: row.type,
      race: row.race,
      class: row.class,
      subclass: row.subclass,
      delay: row.delay,
      handDamageMin: row.hand_damage_min,
      handDamageMax: row.hand_damage_max,
      activeWeapon: row.active_weapon,
      itemIds: Array.from(
        { length: 16 },
        (_, itemIndex) => row[`item_id_${itemIndex + 1}`],
      ),
    });
  }
  nonStandardRows.sort((left, right) => left.MobID - right.MobID);

  if (nonStandardRows.length !== EXPECTED_ACTIVE_WEAPON_ROWS.length) {
    throw new E193Error(
      'active-weapon-row-count-mismatch',
      `${nonStandardRows.length}`,
    );
  }
  for (let index = 0; index < nonStandardRows.length; index += 1) {
    const actual = nonStandardRows[index];
    const expected = EXPECTED_ACTIVE_WEAPON_ROWS[index];
    if (
      actual.MobID !== expected.MobID
      || actual.myisamRowIndex !== expected.row
      || actual.activeWeapon !== expected.activeWeapon
    ) {
      throw new E193Error(
        'active-weapon-row-pin-mismatch',
        `${index}: expected ${JSON.stringify(expected)}, got `
          + `${JSON.stringify({
            MobID: actual.MobID,
            row: actual.myisamRowIndex,
            activeWeapon: actual.activeWeapon,
          })}`,
      );
    }
  }

  const group2Rows = nonStandardRows.filter((row) => row.activeWeapon === 2);
  const group10Rows = nonStandardRows.filter((row) => row.activeWeapon === 10);
  if (group2Rows.length !== 20 || group10Rows.length !== 1) {
    throw new E193Error(
      'active-group-partition-mismatch',
      `group2=${group2Rows.length}, group10=${group10Rows.length}`,
    );
  }
  for (const row of group2Rows) {
    const expectedItemIds = [
      1551, 1552, 1553, 1554, 0, 1040,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ];
    const validClass = row.MobID === 50018 || row.MobID === 50076
      ? row.class === 8
      : row.class === 1;
    if (
      row.levelMin !== 100
      || row.levelMax !== 120
      || row.type !== 1
      || row.subclass !== 17
      || row.delay !== 100
      || row.handDamageMin !== 100
      || row.handDamageMax !== 114
      || !validClass
      || JSON.stringify(row.itemIds) !== JSON.stringify(expectedItemIds)
    ) {
      throw new E193Error(
        'group2-row-contract-mismatch',
        `${row.MobID}`,
      );
    }
  }
  const races = [...new Set(group2Rows.map((row) => row.race))].sort(
    (left, right) => left - right,
  );
  if (JSON.stringify(races) !== JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8])) {
    throw new E193Error('group2-race-coverage-mismatch', JSON.stringify(races));
  }

  const group10 = group10Rows[0];
  if (
    group10.MobID !== 96
    || group10.myisamRowIndex !== 3_024
    || group10.nativename !== '피블러 지휘관'
    || group10.engname !== 'febuler commander'
    || group10.levelMin !== 70
    || group10.levelMax !== 73
    || group10.type !== 1
    || group10.race !== 13
    || group10.class !== 1
    || group10.subclass !== 1
    || group10.delay !== 125
    || group10.handDamageMin !== 102
    || group10.handDamageMax !== 112
    || JSON.stringify(group10.itemIds) !== JSON.stringify([
      20518, 20520, 20522, 20521, 20529, 20795,
      0, 0, 20792, 20797, 0, 0, 0, 0, 2037, 40942,
    ])
  ) {
    throw new E193Error('group10-row-contract-mismatch', JSON.stringify(group10));
  }

  const itemById = new Map(itemTable.rows.map((row) => [row.ItemID, row]));
  const selectedItems = EXPECTED_SELECTED_ITEMS.map((expected) => {
    const row = itemById.get(expected.ItemID);
    if (!row) {
      throw new E193Error('selected-item-missing', `${expected.ItemID}`);
    }
    const snapshot = {
      ItemID: row.ItemID,
      nativename: row.nativename,
      engname: row.engname,
      category: row.category,
      weapon_type: row.weapon_type,
      slot: row.slot,
      weapon_damage_min: row.weapon_damage_min,
      weapon_damage_max: row.weapon_damage_max,
      attack_delay: row.attack_delay,
      attack_range: row.attack_range,
      armor_ac: row.armor_ac,
      attribute: row.attribute,
    };
    for (const [key, value] of Object.entries(expected)) {
      if (snapshot[key] !== value) {
        throw new E193Error(
          'selected-item-contract-mismatch',
          `${expected.ItemID}.${key}: expected ${value}, got ${snapshot[key]}`,
        );
      }
    }
    return snapshot;
  });

  return {
    mob: {
      physicalRowCount: mobTable.physicalRowCount,
      activeRowCount: mobTable.rows.length,
      recordLength: mobTable.recordLength,
      columnCount: mobTable.columns.length,
      activeWeaponColumnOffset: activeColumn.dataOffset,
      activeWeaponCensus: census,
      nonStandardRows,
      group2Rows,
      group10Rows,
    },
    item: {
      physicalRowCount: itemTable.physicalRowCount,
      activeRowCount: itemTable.rows.length,
      recordLength: itemTable.recordLength,
      columnCount: itemTable.columns.length,
      selectedItems,
    },
  };
}

export function modelActiveWeaponPropagation(activeWeapon) {
  const value = Math.trunc(activeWeapon);
  const npcHelperApplies = value === 0 || value === 1;
  return {
    inputActiveWeapon: value,
    npcBaseOffset: '0x100',
    npcObjectOffset: '0x6b0',
    spawnOffset: '0x1b4',
    npcPostEquipHelper: npcHelperApplies ? '0-or-1-branch' : 'preserved',
    finalActiveWeapon: value,
  };
}

const ACTIVE_SLOTS = Object.freeze({
  0: Object.freeze([0, 1]),
  1: Object.freeze([2]),
  2: Object.freeze([3, 4]),
});

function occupiedSlots(slotOccupied) {
  if (Array.isArray(slotOccupied)) return new Set(slotOccupied);
  if (slotOccupied instanceof Set) return slotOccupied;
  return new Set(
    Object.entries(slotOccupied ?? {})
      .filter(([, occupied]) => Boolean(occupied))
      .map(([slot]) => Number(slot)),
  );
}

export function modelPlayerActiveWeaponTransition({
  oldActive,
  newActive,
  casting = false,
  slotOccupied = {},
}) {
  const oldValue = Math.trunc(oldActive);
  const newValue = Math.trunc(newActive);
  if (oldValue === newValue) {
    return {
      applied: false,
      reason: 'unchanged',
      activeBefore: oldValue,
      activeAfter: oldValue,
      strippedSlots: [],
      wornSlots: [],
    };
  }
  if (casting) {
    return {
      applied: false,
      reason: 'casting',
      activeBefore: oldValue,
      activeAfter: oldValue,
      strippedSlots: [],
      wornSlots: [],
    };
  }
  const occupied = occupiedSlots(slotOccupied);
  if (newValue === 1 && !occupied.has(2)) {
    return {
      applied: false,
      reason: 'slot2-missing',
      activeBefore: oldValue,
      activeAfter: oldValue,
      strippedSlots: [],
      wornSlots: [],
    };
  }
  if (newValue === 2 && !occupied.has(3)) {
    return {
      applied: false,
      reason: 'slot3-missing',
      activeBefore: oldValue,
      activeAfter: oldValue,
      strippedSlots: [],
      wornSlots: [],
    };
  }
  const strippedSlots = [...(ACTIVE_SLOTS[oldValue] ?? [])];
  const wornSlots = [...(ACTIVE_SLOTS[newValue] ?? [])];
  return {
    applied: true,
    reason: null,
    activeBefore: oldValue,
    activeAfter: newValue,
    strippedSlots,
    wornSlots,
  };
}

export function modelActiveWeaponMessage({
  messageType,
  oldActive,
  newActive,
  casting = false,
  slotOccupied = {},
}) {
  const maskedType = Math.trunc(messageType) & 0xfffe;
  if (maskedType !== 2 && maskedType !== 22) {
    return {
      acceptedMessageType: false,
      maskedType,
      activeAfter: oldActive,
      transition: null,
    };
  }
  const transition = modelPlayerActiveWeaponTransition({
    oldActive,
    newActive,
    casting,
    slotOccupied,
  });
  return {
    acceptedMessageType: true,
    maskedType,
    activeAfter: transition.applied ? newActive : oldActive,
    transition,
  };
}

export function battleBodySkipsActiveWeapon(activeWeapon) {
  return Math.trunc(activeWeapon) === 2;
}

export function modelUnknownActiveWeaponDispatch(activeWeapon, { skipFlag = 0 } = {}) {
  const value = Math.trunc(activeWeapon);
  const isStandard = value === 0 || value === 1 || value === 2;
  return {
    activeWeapon: value,
    delaySkippedByBit0x200: (Math.trunc(skipFlag) & 0x200) !== 0,
    delayCacheRewrite: isStandard ? `group-${value}-branch` : 'fallback-10000-both',
    damageCacheRewrite: isStandard ? `group-${value}-branch` : 'none',
    damageCommonNotifyTailReachable: true,
    hittypeCacheRewrite: isStandard ? `group-${value}-branch` : 'preserve-existing',
    battleBodySkipsEntry: value === 2,
  };
}

export function modelGroup2Damage(minimum, maximum) {
  const firstMinimum = Math.trunc(minimum);
  const secondMinimum = Math.trunc(maximum);
  const ratio = Math.fround(0.9);
  const cappedMinimum = Math.min(
    firstMinimum,
    Math.trunc(secondMinimum * ratio),
  );
  return {
    initialMinimum: firstMinimum,
    initialMaximum: secondMinimum,
    ratioFloat32: ratio,
    cappedMinimum,
    finalMaximum: secondMinimum,
    fieldRoles: {
      minimum: 'spawn+0x194',
      maximum: 'spawn+0x198',
      auxMinimum: 'spawn+0x1a4',
      auxMaximum: 'spawn+0x1a8',
    },
  };
}

export function modelNotifyDamageFrame({
  unknownPrefix,
  damageWords,
  timecode,
}) {
  const prefix = Buffer.from(unknownPrefix);
  if (prefix.length !== 8) {
    throw new E193Error('notify-prefix-length-invalid', `${prefix.length}`);
  }
  if (!Array.isArray(damageWords) || damageWords.length !== 4) {
    throw new E193Error('notify-damage-word-count-invalid', 'expected 4');
  }
  const source = Buffer.alloc(16);
  prefix.copy(source, 0);
  damageWords.forEach((word, index) => {
    const value = Math.trunc(word);
    if (value < 0 || value > 0xffff) {
      throw new E193Error('notify-damage-word-range-invalid', `${value}`);
    }
    source.writeUInt16LE(value, 8 + index * 2);
  });
  const recordPayload = Buffer.from(source);
  recordPayload.writeUInt16LE(0xb38c, 0);
  recordPayload.writeUInt16LE(0x000c, 2);
  recordPayload.writeUInt16LE(0x012f, 4);
  recordPayload.writeUInt16LE(Math.trunc(timecode) & 0xffff, 6);
  return recordPayload;
}

export function modelMissedPulse({
  baseSeconds,
  baseMicros,
  tick,
  nowSeconds,
  nowMicros,
}) {
  const tickValue = Math.trunc(tick);
  const quotient = Math.trunc(tickValue / 10);
  const remainder = tickValue - quotient * 10;
  const expectedSeconds = Math.trunc(baseSeconds) + quotient;
  const expectedMicros = Math.trunc(baseMicros) + remainder * 100_000;
  const differenceSeconds = Math.trunc(nowSeconds) - expectedSeconds;
  const differenceMicros = Math.trunc(nowMicros) - expectedMicros;
  return {
    tick: tickValue,
    quotient,
    remainder,
    expectedSeconds,
    expectedMicros,
    differenceSeconds,
    differenceMicros,
    missedPulses:
      10 * differenceSeconds + Math.trunc(differenceMicros / 100_000),
    microsecondsPerPulse: 100_000,
  };
}

export function modelSchedulerTickSchedule(tick) {
  const value = Math.trunc(tick);
  return {
    tick: value,
    tickDurationMicros: 100_000,
    heartbeatRuns: true,
    performViolenceRuns: true,
    tickUpdateRuns: value % 60 === 0,
  };
}

export function modelTickUpdateProgress({ progress, deadline, flags = 0 }) {
  const current = Math.trunc(progress);
  const target = Math.trunc(deadline);
  if ((Math.trunc(flags) & 0x10) !== 0) return current;
  if (current >= target) return current;
  return Math.min(current + 60, target);
}

export function modelMakeBattleTimer(spawnProgress) {
  const value = Math.trunc(spawnProgress);
  return {
    battleStart: value,
    battlePrevious: value,
    spawnProgressAfter: 0,
  };
}

export function modelDeleteBattleTimer({ battleStart, spawnProgress }) {
  return {
    spawnProgressBefore: Math.trunc(spawnProgress),
    spawnProgressAfter: Math.trunc(battleStart),
  };
}

export function modelRandomStatTarget(level) {
  const clampedLevel = Math.min(300, Math.max(1, Math.trunc(level)));
  return {
    level: Math.trunc(level),
    clampedLevel,
    targetLevel: Math.floor((clampedLevel + 9) / 10) * 10,
  };
}

export function modelRandomStatLookup(table, category, level) {
  const categoryValue = Math.trunc(category);
  if (![1, 4, 5].includes(categoryValue)) {
    return {
      accepted: false,
      category: categoryValue,
      reason: 'category-not-allowed',
    };
  }
  const target = modelRandomStatTarget(level);
  const row = table.rows.find((candidate) => (
    candidate.category === categoryValue
    && candidate.targetLevel === target.targetLevel
  ));
  if (!row) {
    return {
      accepted: true,
      category: categoryValue,
      ...target,
      matched: false,
    };
  }
  return {
    accepted: true,
    category: categoryValue,
    ...target,
    matched: true,
    fileRowIndex: row.index,
    memoryRowIndex: row.memoryRowIndex,
    pointerOffsetBytes: row.memoryRowIndex * 200 + 8,
    candidates: row.candidates.map((candidate) => ({ ...candidate })),
  };
}

export function modelRngSeed(timeSeconds, pid) {
  return (Math.trunc(timeSeconds) + Math.trunc(pid)) >>> 0;
}

export function analyzeSources({ buffers, entries }) {
  const binary = analyzeBinary(buffers);
  const databases = analyzeDatabases(buffers);
  const itemRandomStat = parseItemRandomStatTable(buffers.get('item_random_stat'));
  const statBonus = parseStatBonusTable(buffers.get('stat_bonus'));
  return {
    entries,
    binary,
    databases,
    itemRandomStat,
    statBonus,
  };
}

const RESIDUAL_IDS = Object.freeze([
  'E187-R03',
  'E187-R05',
  'E187-R06',
  'E187-R07',
  'E187-R11',
]);

const STATIC_SUBCLAIMS = Object.freeze([
  Object.freeze({
    id: 'E193-R03-S1',
    residualId: 'E187-R03',
    status: 'static-closed',
    claim:
      'Mob.active_weapon is SQL column 76, decoded from +0x130 into NPCBase +0x100 with 0x124 byte row stride; the frozen table has 20 group-2 rows and one group-10 row.',
    anchors: Object.freeze([
      'npcbase_active_weapon_decode',
      'read_npcbase_table',
      'mob-table-census',
    ]),
    models: Object.freeze(['modelActiveWeaponPropagation']),
  }),
  Object.freeze({
    id: 'E193-R03-S2',
    residualId: 'E187-R03',
    status: 'static-closed',
    claim:
      'make_npc copies +0x100 to +0x6b0, make_spawn_npc copies +0x6b0 to +0x1b4, and equip_spawn_npc calls an NPC helper that branches only for active 0/1, so 2 and 10 survive initial assembly unchanged.',
    anchors: Object.freeze([
      'make_npc_active_copy',
      'make_spawn_npc_active_copy',
      'equip_spawn_initial_switch',
      'npc_switch_zero_branch',
      'npc_switch_one_branch',
    ]),
    models: Object.freeze(['modelActiveWeaponPropagation']),
  }),
  Object.freeze({
    id: 'E193-R03-S3',
    residualId: 'E187-R03',
    status: 'static-closed',
    claim:
      'For active values outside 0/1/2, delay writes 10000 to both caches, damage skips cache rewrite but can still reach the common notify tail, hittype preserves existing fields, and battle_body does not apply the active==2 skip.',
    anchors: Object.freeze([
      'delay_unknown_default',
      'damage_dispatch_group2_skip',
      'damage_common_notify_tail',
      'hittype_dispatch_group2_skip',
      'battle_body_skip_group2',
    ]),
    models: Object.freeze([
      'modelUnknownActiveWeaponDispatch',
      'battleBodySkipsActiveWeapon',
    ]),
  }),
  Object.freeze({
    id: 'E193-R05-S1',
    residualId: 'E187-R05',
    status: 'static-closed',
    claim:
      'All 20 group-2 records are level 100..120, type 1, subclass 17, delay 100, damage 100..114, and place 1551..1554 at item_id_1..4, zero at item_id_5, and weapon 1040 (slot mask 8 = slot 3) at item_id_6.',
    anchors: Object.freeze([
      'mob-group2-census',
      'item-slot8-1040',
      'get_active_weapon_attack_range',
      'npc_adjust_equip_items',
    ]),
    models: Object.freeze(['modelUnknownActiveWeaponDispatch']),
  }),
  Object.freeze({
    id: 'E193-R05-S2',
    residualId: 'E187-R05',
    status: 'static-closed',
    claim:
      'Group-2 static paths map to slots 3/4, range slot 3 with 20.0f, double minimum queries with the float32-0.9 cap, and a battle_body entry skip; these facts do not establish live reachability.',
    anchors: Object.freeze([
      'player_switch_old_dispatch',
      'player_switch_new_dispatch',
      'battle_body_skip_group2',
      'delay_float_pair',
      'damage_dispatch_group2_skip',
    ]),
    models: Object.freeze([
      'battleBodySkipsActiveWeapon',
      'modelGroup2Damage',
    ]),
  }),
  Object.freeze({
    id: 'E193-R06-S1',
    residualId: 'E187-R06',
    status: 'static-closed',
    claim:
      'DoNotifySpawnDamage copies 16 bytes, then overwrites record+4..+11 with magic/length/opcode/timecode before calling commit_addto_queue, so queue and post-commit wire consumers cannot observe the copied first eight bytes.',
    anchors: Object.freeze([
      'notify_copy_overwrite_commit',
      'DoNotifySpawnDamage',
      'commit_addto_queue',
    ]),
    models: Object.freeze(['modelNotifyDamageFrame']),
  }),
  Object.freeze({
    id: 'E193-R06-S2',
    residualId: 'E187-R06',
    status: 'static-closed',
    claim:
      'spawn_adjust_damage stores four u16 values at ebp-0x20..-0x19 but passes ebp-0x28 to the copy; the eight-byte uninitialized source-prefix defect remains present rather than normalized away.',
    anchors: Object.freeze([
      'notify_unknown_prefix_source',
      'notify_copy_overwrite_commit',
    ]),
    models: Object.freeze(['modelNotifyDamageFrame']),
  }),
  Object.freeze({
    id: 'E193-R07-S1',
    residualId: 'E187-R07',
    status: 'static-closed',
    claim:
      'game_loop waits with timeval micros=100000; get_missed_pulse maps (tick/10, tick%10 * 100000us) and returns 10*diffSeconds + trunc(diffMicros/100000), fixing the baseline pulse at 100 ms.',
    anchors: Object.freeze([
      'game_loop_100ms_wait',
      'get_missed_pulse',
      'gettimeofday@@GLIBC_2.0',
      'select@@GLIBC_2.0',
    ]),
    models: Object.freeze(['modelMissedPulse', 'modelSchedulerTickSchedule']),
  }),
  Object.freeze({
    id: 'E193-R07-S2',
    residualId: 'E187-R07',
    status: 'static-closed',
    claim:
      'heartbeat calls perform_violence every tick and tick_update only when tick % 60 == 0; game_loop increments the pulse counter immediately before each heartbeat call.',
    anchors: Object.freeze([
      'game_loop_tick_heartbeat',
      'heartbeat',
      'heartbeat-call-census',
    ]),
    models: Object.freeze(['modelSchedulerTickSchedule']),
  }),
  Object.freeze({
    id: 'E193-R07-S3',
    residualId: 'E187-R07',
    status: 'static-closed',
    claim:
      'tick_update skips progress when +0x170 bit 0x10 is set; otherwise it advances +0xe50 by 60 and clamps to +0x19c. make_battle carries +0xe50 into battle +8/+0xc and clears it; delete_battle restores battle +8.',
    anchors: Object.freeze([
      'tick_update_elapsed_clamp',
      'make_battle_timer_carry',
      'delete_battle_timer_carry',
    ]),
    models: Object.freeze([
      'modelTickUpdateProgress',
      'modelMakeBattleTimer',
      'modelDeleteBattleTimer',
    ]),
  }),
  Object.freeze({
    id: 'E193-R07-S4',
    residualId: 'E187-R07',
    status: 'static-closed',
    claim:
      'make_cast, spawn_get_art_downtime and spawn_get_art_recastingtime read +0x19c; the x87 conversion sites are pinned, and unknown active groups fall back to 10000 in both delay caches.',
    anchors: Object.freeze([
      'make_cast_delay_load',
      'make_cast',
      'spawn_get_art_downtime',
      'spawn_get_art_recastingtime',
      'delay_unknown_default',
      'scheduler_float_pair_a',
      'scheduler_float_pair_b',
    ]),
    models: Object.freeze(['modelUnknownActiveWeaponDispatch']),
  }),
  Object.freeze({
    id: 'E193-R11-S1',
    residualId: 'E187-R11',
    status: 'static-closed',
    claim:
      'item_random_stat.txt has 90 data rows and 51 tab columns; parse_field_val skips column zero and loader selector 30 stores 50 int32 cells per row (200 bytes, 18000 bytes total) into memory-only item_random_stat_table.',
    anchors: Object.freeze([
      'parse_field_val_skip_dummy',
      'boot_random_table_load',
      'load_table_selector30_store',
      'random_table_path_string',
      'item_random_stat_table',
    ]),
    models: Object.freeze(['parseItemRandomStatTable']),
  }),
  Object.freeze({
    id: 'E193-R11-S2',
    residualId: 'E187-R11',
    status: 'static-closed',
    claim:
      'get_item_random_stat_table_value accepts categories 1/4/5, clamps level to 1..300, targets the next multiple of 10, scans rows 0..89 and returns the row+8 pointer to 16 candidate triples.',
    anchors: Object.freeze([
      'getter_level_clamp_target',
      'getter_scan_category_target',
      'get_item_random_stat_table_value',
    ]),
    models: Object.freeze([
      'modelRandomStatTarget',
      'modelRandomStatLookup',
    ]),
  }),
  Object.freeze({
    id: 'E193-R11-S3',
    residualId: 'E187-R11',
    status: 'static-closed',
    claim:
      'init_game seeds libc srandom with time(0)+getpid(); direct random callers are exactly number, lnumber, dice, two craft sites and one gathering site; my_random/my_srandom use a separate memory-only state with zero direct .text callers.',
    anchors: Object.freeze([
      'init_game_rng_seed',
      'my_rng_state_store',
      'random-direct-callers',
      'srandom-direct-callers',
      'seed',
    ]),
    models: Object.freeze(['modelRngSeed']),
  }),
]);

const RUNTIME_OPEN_ITEMS = Object.freeze([
  Object.freeze({
    id: 'E193-R03-O1',
    residualId: 'E187-R03',
    question:
      'Which live zones, SpawnGroups and instances actually materialize the 20 group-2 and one group-10 Mob rows?',
    capturePoint:
      'read_npcbase_table result rows after ORDER BY MobID, make_spawn_npc spawn+0x1b4, and dynamic spawn census for MobID 96/50018/50076/...',
    acceptance:
      'A timestamped, hashed capture enumerates every emitted non-standard row and proves whether any row is absent, duplicated or dynamically rewritten.',
  }),
  Object.freeze({
    id: 'E193-R03-O2',
    residualId: 'E187-R03',
    question:
      'Which client opcode/message and live state transitions invoke DoUpActiveWeapon for group 2 or 10, and what happens after the writeback?',
    capturePoint:
      'interpret_single -> DoUpActiveWeapon -> spawn_change_active_weapon, spawn+0x1b4 before/after, strip/wear side effects and post-write adjustment callbacks.',
    acceptance:
      'A live packet-to-state trace covers group 2/10 commands, rejects/availability, equip slot mutations and resulting caches; otherwise the static contract remains evidence-only.',
  }),
  Object.freeze({
    id: 'E193-R05-O1',
    residualId: 'E187-R05',
    question:
      'Do level-100..120 archery merchants ever enter battle_body, and what observable consequence follows from skipping active_weapon==2 entries?',
    capturePoint:
      'perform_violence -> battle_body entry list with spawn+0x1b4, spawn kind, aggro/target and skipped-entry counters for a live group-2 NPC.',
    acceptance:
      'A live combat trace identifies at least one real group-2 entry (or proves unreachable by exhaustive producer analysis) and records skipped-entry behavior.',
  }),
  Object.freeze({
    id: 'E193-R05-O2',
    residualId: 'E187-R05',
    question:
      'What are the live equip/wear results and cache rebuilds when transitions enter or leave group 2 or group 10?',
    capturePoint:
      'spawn_change_active_weapon old/new switch, spawn equipment slot words +0x574..+0x57c, DoUpActiveWeapon recompute calls.',
    acceptance:
      'A trace matches the static strip/wear table, including the unknown-target old-strip/new-no-wear behavior, and records all cache values afterward.',
  }),
  Object.freeze({
    id: 'E193-R06-O1',
    residualId: 'E187-R06',
    question:
      'What exact stack bytes occupy ebp-0x28..-0x21 at every live spawn_adjust_damage call site?',
    capturePoint:
      'breakpoint/watchpoint at 0x0808f056/0x0808f091 with stack memory, caller return address and ASLR/thread context.',
    acceptance:
      'A live memory capture records all eight bytes and their producer/caller provenance across representative damage paths.',
  }),
  Object.freeze({
    id: 'E193-R06-O2',
    residualId: 'E187-R06',
    question:
      'Can an external memory checker, signal handler or concurrent thread observe the copied prefix before the header overwrite?',
    capturePoint:
      'lmemcpy at 0x0808ecff through header stores 0x0808ed07..0x0808ed2b and queue commit 0x0808ed37 under observer instrumentation.',
    acceptance:
      'A controlled instrumented run proves or disproves pre-overwrite observability; absence of observation leaves provenance formally open.',
  }),
  Object.freeze({
    id: 'E193-R07-O1',
    residualId: 'E187-R07',
    question:
      'What exact truncated integers do the x87 delay conversions in make_cast, downtime and recasting time produce for representative +0x19c values?',
    capturePoint:
      'x87 stack/FPU control word and result at 0x080a17a8..0x080a17fd, 0x080a2e64..0x080a2e9c and 0x080a2f70..0x080a2fa8.',
    acceptance:
      'A runtime vector table covers 0, 1, 25, 100, 10000 and boundary odd values with actual x87 rounding and action timing.',
  }),
  Object.freeze({
    id: 'E193-R07-O2',
    residualId: 'E187-R07',
    question:
      'Under live load, how do missed pulses, tick%60 coalescing, +0xe50 initial values and battle handoff affect action eligibility?',
    capturePoint:
      'game_loop base/current time, global pulse 0x081673b0, heartbeat tick argument, spawn+0xe50/+0x19c and battle +8 before/after deletion.',
    acceptance:
      'A timed live trace reconciles wall clock, pulse counter, +0xe50 increments and observed attack/cast eligibility without unexplained drift.',
  }),
  Object.freeze({
    id: 'E193-R11-O1',
    residualId: 'E187-R11',
    question:
      'What startup time/pid seed and first libc random outputs are used in a real zone process?',
    capturePoint:
      'init_game srandom argument at 0x0805eb9a, libc random return values at the six pinned call sites and related global state.',
    acceptance:
      'A seeded launch capture records time, pid, sum, random outputs and caller order that can be replayed exactly.',
  }),
  Object.freeze({
    id: 'E193-R11-O2',
    residualId: 'E187-R11',
    question:
      'Does runtime hot reload, indirect function-pointer use or cache lifetime alter item_random_stat_table or my_random behavior?',
    capturePoint:
      'writes to 0x083c2680, indirect references/function pointers, property-vector outputs and any reload hooks after boot_table.',
    acceptance:
      'An exhaustive live write/watch trace or binary-proven immutability plus property vectors establishes cache lifetime and distribution.',
  }),
]);

function ensureResidualCoverage() {
  for (const residualId of RESIDUAL_IDS) {
    const staticCount = STATIC_SUBCLAIMS.filter(
      (item) => item.residualId === residualId,
    ).length;
    const runtimeCount = RUNTIME_OPEN_ITEMS.filter(
      (item) => item.residualId === residualId,
    ).length;
    if (staticCount === 0 || runtimeCount === 0) {
      throw new E193Error(
        'residual-coverage-incomplete',
        `${residualId}: static=${staticCount}, runtime=${runtimeCount}`,
      );
    }
  }
}

function buildResidualClosureMatrix() {
  ensureResidualCoverage();
  const residuals = RESIDUAL_IDS.map((residualId) => ({
    residualId,
    parentEvidenceId: 'E187',
    parentOpenStatus: 'open',
    e193OverallStatus: 'runtime-open',
    parentCanBeClosed: false,
    staticSubclaims: STATIC_SUBCLAIMS
      .filter((item) => item.residualId === residualId)
      .map((item) => ({ ...item, anchors: [...item.anchors], models: [...item.models] })),
    runtimeOpen: RUNTIME_OPEN_ITEMS
      .filter((item) => item.residualId === residualId)
      .map((item) => ({ ...item })),
    closureRule:
      'Static subclaims are closed for implementation guidance only; E187 residual status remains open until every listed runtime capture is satisfied.',
  }));
  return {
    artifact: 'residual-closure-matrix',
    schema: OUTPUT_SCHEMAS['residual-closure-matrix.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Separate byte-exact static subclaims closed by E193 from runtime facts that remain open under the five E187 residual IDs.',
    status: 'all-parent-residuals-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    residuals,
    summary: {
      parentResiduals: RESIDUAL_IDS.length,
      parentResidualsClosed: 0,
      parentResidualsStillRuntimeOpen: RESIDUAL_IDS.length,
      staticSubclaimsClosed: STATIC_SUBCLAIMS.length,
      runtimeOpenItems: RUNTIME_OPEN_ITEMS.length,
      residualIds: [...RESIDUAL_IDS],
    },
    prohibitedUpgrades: [
      'Mark E187-R03/R05/R06/R07/R11 closed without the listed runtime captures.',
      'Treat a static branch model as proof of live packet reachability or reward/damage behavior.',
      'Claim the copied eight-byte notify prefix is dynamically initialized or absent.',
      'Convert scheduler ticks to live action seconds without x87 and timing capture.',
      'Treat the file snapshot as proof of runtime seed, random order or cache immutability.',
    ],
  };
}

function buildActiveWeaponContract(source) {
  const { binary, databases, itemRandomStat } = source;
  const { mob, item } = databases;
  const transitionFixtures = {
    zeroToTenStripsOldNoTargetWear: modelPlayerActiveWeaponTransition({
      oldActive: 0,
      newActive: 10,
      casting: false,
      slotOccupied: { 0: true, 1: true },
    }),
    tenToZeroNoOldStripWearsSlots0And1: modelPlayerActiveWeaponTransition({
      oldActive: 10,
      newActive: 0,
      casting: false,
      slotOccupied: { 0: true, 1: true },
    }),
    twoToTenStripsSlots3And4: modelPlayerActiveWeaponTransition({
      oldActive: 2,
      newActive: 10,
      casting: false,
      slotOccupied: { 3: true, 4: true },
    }),
    tenToTwoRequiresSlot3: modelPlayerActiveWeaponTransition({
      oldActive: 10,
      newActive: 2,
      casting: false,
      slotOccupied: { 3: true },
    }),
    zeroToOneRequiresSlot2: modelPlayerActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      casting: false,
      slotOccupied: {},
    }),
    castingRejected: modelPlayerActiveWeaponTransition({
      oldActive: 0,
      newActive: 1,
      casting: true,
      slotOccupied: { 2: true },
    }),
  };
  return {
    artifact: 'active-weapon-runtime-contract',
    schema: OUTPUT_SCHEMAS['active-weapon-runtime-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Pin the 20 group-2 and one group-10 Mob rows, their item/slot mapping, static propagation and active-group branch behavior while keeping live reachability open.',
    status: 'static-contract-closed-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    corrections: [
      {
        id: 'E193-C01',
        topic: 'group2 item slot position',
        correction:
          'All 20 group-2 rows have item_id_5=0 and item_id_6=1040; item 1040 has slot mask 8, which is active group-2 slot 3. They do not place 1040 at item_id_5.',
      },
      {
        id: 'E193-C02',
        topic: 'battle_body active-group skip',
        correction:
          'battle_body at 0x080bb29c skips only active_weapon==2. Active group 10 continues through the normal entry path.',
      },
      {
        id: 'E193-C03',
        topic: 'unknown active target transition',
        correction:
          'spawn_change_active_weapon still strips the old group (0 -> slots 0/1, 1 -> slot 2, 2 -> slots 3/4) when the new target is unknown; only target wear is skipped, and the helper returns success so DoUpActiveWeapon writes the unknown group.',
      },
      {
        id: 'E193-C04',
        topic: 'scheduler float anchors',
        correction:
          'The raw float32 values are 10.0f at 0x0814ebfc, 100.0f at 0x0814ec00/0x0814ec14/0x0814ec18/0x0814ce64, and 0.8999999761581421f (0.9f) at 0x0814ce68; there is no 0.8f at these anchors.',
      },
      {
        id: 'E193-C05',
        topic: 'scheduler storage symbols',
        correction:
          'pulse (0x081673b0, initial 01 00 00 00) and missed_pulses (0x081673b4, initial 00 00 00 00) are file-backed .data, not BSS; item_random_stat_table, pulse_timecode and seed are the three memory-only .bss symbols.',
      },
    ],
    databaseSnapshot: {
      mob: {
        physicalRowCount: mob.physicalRowCount,
        activeRowCount: mob.activeRowCount,
        recordLength: mob.recordLength,
        columnCount: mob.columnCount,
        activeWeaponColumnOffset: mob.activeWeaponColumnOffset,
        activeWeaponCensus: mob.activeWeaponCensus.map((row) => ({ ...row })),
      },
      item: {
        physicalRowCount: item.physicalRowCount,
        activeRowCount: item.activeRowCount,
        recordLength: item.recordLength,
        columnCount: item.columnCount,
        selectedItems: item.selectedItems.map((row) => ({ ...row })),
      },
    },
    npcBaseQuery: {
      symbol: 'read_npcbase_table',
      sqlAnchor: { ...binary.sql },
      activeWeaponColumnIndex: 76,
      sourceFieldOffset: '0x130',
      outputFieldOffset: '0x100',
      outputRecordStrideBytes: 0x124,
      populationRows: mob.nonStandardRows.length,
      myisamRowIndicesArePhysicalSnapshotOffsets: true,
      rows: mob.nonStandardRows.map((row) => ({
        ...row,
        itemIds: [...row.itemIds],
      })),
    },
    propagationChain: [
      {
        step: 1,
        symbol: 'read_npcbase_table',
        expression:
          'atoi(row+0x130) -> output[activeIndex=76] at recordBase+0x100, recordBase=rowIndex*0x124',
        anchor: 'npcbase_active_weapon_decode',
      },
      {
        step: 2,
        symbol: 'make_npc',
        expression: 'NPCBase+0x100 -> NPC+0x6b0',
        anchor: 'make_npc_active_copy',
      },
      {
        step: 3,
        symbol: 'make_spawn_npc',
        expression: 'NPC+0x6b0 -> spawn+0x1b4',
        anchor: 'make_spawn_npc_active_copy',
      },
      {
        step: 4,
        symbol: 'equip_spawn_npc',
        expression:
          'unconditional npc_change_active_weapon(spawn); helper branches only when active is 0 or 1',
        anchor: 'equip_spawn_initial_switch',
      },
    ],
    group2Contract: {
      count: mob.group2Rows.length,
      mobIds: mob.group2Rows.map((row) => row.MobID),
      levelRange: [100, 120],
      type: 1,
      subclass: 17,
      delay: 100,
      handDamage: [100, 114],
      races: [1, 2, 3, 4, 5, 6, 7, 8],
      class8MobIds: [50018, 50076],
      itemIds: [1551, 1552, 1553, 1554, 0, 1040, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      weaponItem: {
        ItemID: 1040,
        slotMask: 8,
        activeSlotIndex: 3,
        category: 4,
        weaponType: 13,
      },
      staticConsumers: [
        'get_active_weapon_attack_range reads slot3 and multiplies range by 20.0f',
        'spawn_adjust_hittype maps group2 to slots 3 and 4',
        'spawn_adjust_damage queries minimum twice and applies trunc(max * float32(0.9)) ceiling to minimum',
        'battle_body skips active_weapon==2 entries',
      ],
    },
    group10Contract: {
      row: {
        ...mob.group10Rows[0],
        itemIds: [...mob.group10Rows[0].itemIds],
      },
      staticDispatch: modelUnknownActiveWeaponDispatch(10),
      initialEquipBehavior:
        'npc_change_active_weapon branches only for active 0/1, so group 10 is preserved by equip_spawn_npc.',
      battleBodyBehavior:
        'active_weapon==10 is not equal to 2 and is not skipped by the pinned battle_body test.',
    },
    dispatchContract: {
      spawn_adjust_delay: {
        symbol: 'spawn_adjust_delay',
        branches: ['0', '1', '2', 'default'],
        guestGroup10:
          'default writes 10000 to spawn+0x19c and spawn+0x1ac',
        anchors: ['delay_unknown_default', 'delay_float_pair'],
      },
      spawn_adjust_damage: {
        symbol: 'spawn_adjust_damage',
        branches: ['0', '1', '2', 'common-tail'],
        guestGroup10:
          'no branch rewrites +0x194/+0x198/+0x1a4/+0x1a8; common tail can notify when masked spawn kind is 2 and find_session_spawnpointer returns a session',
        anchors: [
          'damage_dispatch_group2_skip',
          'damage_common_notify_tail',
          'notify_unknown_prefix_source',
        ],
      },
      spawn_adjust_hittype: {
        symbol: 'spawn_adjust_hittype',
        branches: ['0', '1', '2', 'return'],
        guestGroup10: 'preserves existing +0x1a0/+0x1b0 values',
        anchors: ['hittype_dispatch_group2_skip'],
      },
      battle_body: {
        symbol: 'battle_body',
        condition: 'spawn+0x1b4 == 2',
        active2: 'skip entry',
        active10: 'continue normal entry path',
        anchor: 'battle_body_skip_group2',
      },
    },
    playerSwitchContract: {
      symbol: 'spawn_change_active_weapon',
      acceptedOldBranches: [0, 1, 2],
      acceptedNewBranches: [0, 1, 2],
      stripMap: { 0: [0, 1], 1: [2], 2: [3, 4] },
      wearMap: { 0: [0, 1], 1: [2], 2: [3, 4] },
      preconditions: [
        'oldActive != newActive',
        'is_spawn_casting must be false',
        'newActive==1 requires slot2 item',
        'newActive==2 requires slot3 item',
      ],
      unknownTarget:
        'old strip map still executes, new wear map is skipped, helper returns 1',
      anchors: [
        'player_switch_casting_gate',
        'player_switch_old_dispatch',
        'player_switch_new_dispatch',
        'player_switch_default_return',
      ],
    },
    messageGate: {
      symbol: 'DoUpActiveWeapon',
      directCallers: binary.directCallerCensus.find(
        (entry) => entry.target === 'DoUpActiveWeapon',
      ),
      maskedMessageTypes: [2, 22],
      targetOffset: 'message+0xa',
      writebackOffset: 'spawn+0x1b4',
      anchor: 'do_up_message_gate_writeback',
      postWriteCalls: [
        'spawn_adjust_hittype',
        'spawn_adjust_basicstats',
        'spawn_adjust_curAC',
        'spawn_adjust_delay',
        'spawn_adjust_damage',
        'send_spawn_all_stats',
        'spawn_adjust_cmaxhp',
        'spawn_set_dirty_hp',
        'spawn_adjust_cmaxmana',
        'player_mana_update',
        'spawn_adjust_cmaxstam',
        'player_stamina_update',
        'spawn_change_modspeed',
        'spawn_set_dirty_look',
      ],
    },
    modelFixtures: {
      initialPropagation: {
        group2: modelActiveWeaponPropagation(2),
        group10: modelActiveWeaponPropagation(10),
      },
      playerTransitions: transitionFixtures,
      messages: {
        group10Accepted: modelActiveWeaponMessage({
          messageType: 2,
          oldActive: 0,
          newActive: 10,
          casting: false,
          slotOccupied: { 0: true, 1: true },
        }),
        wrongMessageType: modelActiveWeaponMessage({
          messageType: 4,
          oldActive: 0,
          newActive: 10,
          casting: false,
          slotOccupied: { 0: true, 1: true },
        }),
      },
      battleBody: {
        active0: battleBodySkipsActiveWeapon(0),
        active1: battleBodySkipsActiveWeapon(1),
        active2: battleBodySkipsActiveWeapon(2),
        active10: battleBodySkipsActiveWeapon(10),
      },
      group2Damage: modelGroup2Damage(100, 100),
      unknownDispatch: {
        group2: modelUnknownActiveWeaponDispatch(2),
        group10: modelUnknownActiveWeaponDispatch(10),
      },
    },
    runtimeOpenIds: RUNTIME_OPEN_ITEMS
      .filter((item) => ['E187-R03', 'E187-R05'].includes(item.residualId))
      .map((item) => item.id),
    summary: {
      nonStandardMobRows: mob.nonStandardRows.length,
      group2Rows: mob.group2Rows.length,
      group10Rows: mob.group10Rows.length,
      selectedItemRows: item.selectedItems.length,
      staticFixtures: 17,
      runtimeOpenItems: 4,
    },
  };
}

function buildNotifyScenarios() {
  const damageWords = [100, 200, 300, 400];
  const timecode = 0x1234;
  const prefixes = [
    { id: 'zero', bytes: [0, 0, 0, 0, 0, 0, 0, 0] },
    { id: 'ascending', bytes: [1, 2, 3, 4, 5, 6, 7, 8] },
    { id: 'descending', bytes: [255, 254, 253, 252, 251, 250, 249, 248] },
    { id: 'marker', bytes: [0xde, 0xad, 0xbe, 0xef, 0xca, 0xfe, 0xba, 0xbe] },
  ];
  const frames = prefixes.map((prefix) => ({
    prefixId: prefix.id,
    prefixHex: Buffer.from(prefix.bytes).toString('hex'),
    frameHex: modelNotifyDamageFrame({
      unknownPrefix: prefix.bytes,
      damageWords,
      timecode,
    }).toString('hex'),
  }));
  const uniqueFrames = [...new Set(frames.map((entry) => entry.frameHex))];
  if (uniqueFrames.length !== 1 || uniqueFrames[0] !== '8cb30c002f0134126400c8002c019001') {
    throw new E193Error('notify-prefix-model-mismatch', JSON.stringify(frames));
  }
  return {
    damageWords,
    timecode,
    scenarios: frames,
    uniqueFrameCount: uniqueFrames.length,
    canonicalFrameHex: uniqueFrames[0],
    prefixInfluencesPostCommitFrame: false,
  };
}

function selectedRandomRows(itemRandomStat, dummyIds) {
  return dummyIds.map((dummy) => {
    const row = itemRandomStat.rows.find((candidate) => candidate.dummy === dummy);
    if (!row) {
      throw new E193Error('random-row-missing', `${dummy}`);
    }
    return {
      index: row.index,
      memoryRowIndex: row.memoryRowIndex,
      dummy: row.dummy,
      category: row.category,
      targetLevel: row.targetLevel,
      candidates: row.candidates.slice(0, 4).map((candidate) => ({ ...candidate })),
      candidateCount: row.candidates.length,
      memoryOffsetBytes: row.memoryRowIndex * 200,
    };
  });
}

function buildSchedulerRngTableContract(source) {
  const { binary, itemRandomStat, statBonus } = source;
  const lookupFixtures = [
    {
      id: 'cat1-level1-clamp-to-target10',
      query: { category: 1, level: -5 },
    },
    {
      id: 'cat1-level10-target10',
      query: { category: 1, level: 10 },
    },
    {
      id: 'cat1-level11-round-to20',
      query: { category: 1, level: 11 },
    },
    {
      id: 'cat1-level300-target300',
      query: { category: 1, level: 300 },
    },
    {
      id: 'cat4-level10-target10',
      query: { category: 4, level: 10 },
    },
    {
      id: 'cat5-level10-target10',
      query: { category: 5, level: 10 },
    },
    {
      id: 'cat2-rejected',
      query: { category: 2, level: 10 },
    },
    {
      id: 'cat1-level999-clamped-target300',
      query: { category: 1, level: 999 },
    },
  ].map((fixture) => ({
    id: fixture.id,
    query: fixture.query,
    result: modelRandomStatLookup(
      itemRandomStat,
      fixture.query.category,
      fixture.query.level,
    ),
  }));

  const pulseFixtures = [
    modelMissedPulse({
      baseSeconds: 1_000,
      baseMicros: 0,
      tick: 15,
      nowSeconds: 1_001,
      nowMicros: 700_000,
    }),
    modelMissedPulse({
      baseSeconds: 1_000,
      baseMicros: 0,
      tick: 15,
      nowSeconds: 1_002,
      nowMicros: 0,
    }),
    modelMissedPulse({
      baseSeconds: 2_000,
      baseMicros: 500_000,
      tick: 0,
      nowSeconds: 2_000,
      nowMicros: 500_000,
    }),
    modelMissedPulse({
      baseSeconds: 3_000,
      baseMicros: 900_000,
      tick: 1,
      nowSeconds: 3_000,
      nowMicros: 0,
    }),
  ];
  if (
    pulseFixtures[0].missedPulses !== 2
    || pulseFixtures[1].missedPulses !== 5
    || pulseFixtures[2].missedPulses !== 0
    || pulseFixtures[3].missedPulses !== -10
  ) {
    throw new E193Error('pulse-model-mismatch', JSON.stringify(pulseFixtures));
  }

  const directCallTargets = Object.fromEntries(
    binary.directCallerCensus.map((entry) => [entry.target, entry]),
  );
  return {
    artifact: 'scheduler-rng-table-contract',
    schema: OUTPUT_SCHEMAS['scheduler-rng-table-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Pin notify prefix overwrite behavior, scheduler pulse units, random-stat table loading/lookup and RNG caller separation while keeping dynamic provenance and live ordering open.',
    status: 'static-contract-closed-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    notifyFrameContract: {
      symbol: 'DoNotifySpawnDamage',
      copyHelper: 'lmemcpy',
      copyBytes: 16,
      sourcePointer: 'ebp-0x28',
      knownFieldBase: 'ebp-0x20',
      knownPayloadBytes: [0x0808f059, 0x0808f072, 0x0808f080].map(hex32),
      overwriteBeforeCommit: {
        start: '0x0808ed07',
        end: '0x0808ed2b',
        commitCall: '0x0808ed37',
        commitTarget: 'commit_addto_queue',
        headerBytes: [
          { offset: 0, name: 'magic', value: '0xb38c' },
          { offset: 2, name: 'declaredPayloadLength', value: 12 },
          { offset: 4, name: 'opcode', value: '0x012f' },
          { offset: 6, name: 'timecode', source: 'pulse_timecode' },
        ],
      },
      queueStrideBytes: 532,
      defectPreserved: true,
      anchors: [
        'notify_unknown_prefix_source',
        'notify_copy_overwrite_commit',
      ],
      model: buildNotifyScenarios(),
      staticConclusion:
        'The copied prefix is overwritten before queue commit; post-commit queue and wire consumers see identical header and known payload for arbitrary input prefixes.',
      runtimeOpen:
        'Actual pre-copy bytes and external pre-overwrite observation remain open under E193-R06-O1/O2.',
    },
    schedulerContract: {
      baselinePulseMicros: 100_000,
      tickUnit: 'one global pulse increment; 100 ms baseline in get_missed_pulse',
      rawConstants: {
        schedulerFloatPairA: [...binary.constants.schedulerFloatPairA],
        schedulerFloatPairB: [...binary.constants.schedulerFloatPairB],
        delayFloatPair: [...binary.constants.delayFloatPair],
      },
      rawAnchorIds: [
        'scheduler_float_pair_a',
        'scheduler_float_pair_b',
        'delay_float_pair',
        'game_loop_100ms_wait',
        'game_loop_tick_heartbeat',
        'tick_update_elapsed_clamp',
        'make_battle_timer_carry',
        'delete_battle_timer_carry',
        'make_cast_delay_load',
      ],
      directCalls: {
        getMissedPulse: directCallTargets.get_missed_pulse,
        heartbeat: directCallTargets.heartbeat,
        performViolence: directCallTargets.perform_violence,
        tickUpdate: directCallTargets.tick_update,
        gameLoop: directCallTargets.game_loop,
      },
      missedPulseFormula: {
        expectedSeconds: 'base.seconds + trunc(tick/10)',
        expectedMicros: 'base.micros + (tick - trunc(tick/10)*10)*100000',
        result:
          '10*(now.seconds-expectedSeconds) + trunc((now.micros-expectedMicros)/100000)',
        fixtures: pulseFixtures,
      },
      heartbeatCadence: {
        tickMod60: {
          performViolenceRuns: true,
          tickUpdateRuns: true,
        },
        tickMod59: modelSchedulerTickSchedule(59),
        tickMod60: modelSchedulerTickSchedule(60),
        tickMod61: modelSchedulerTickSchedule(61),
      },
      tickUpdateContract: {
        progressOffset: 'spawn+0xe50',
        deadlineOffset: 'spawn+0x19c',
        skipFlag: 'spawn+0x170 & 0x10',
        incrementPerTickUpdate: 60,
        fixtures: [
          { progress: 0, deadline: 100, flags: 0, result: 60 },
          {
            progress: 60,
            deadline: 100,
            flags: 0,
            result: modelTickUpdateProgress({
              progress: 60,
              deadline: 100,
              flags: 0,
            }),
          },
          {
            progress: 10,
            deadline: 100,
            flags: 0x10,
            result: modelTickUpdateProgress({
              progress: 10,
              deadline: 100,
              flags: 0x10,
            }),
          },
          {
            progress: 100,
            deadline: 100,
            flags: 0,
            result: modelTickUpdateProgress({
              progress: 100,
              deadline: 100,
              flags: 0,
            }),
          },
        ],
      },
      battleTimerCarry: {
        makeFixture: modelMakeBattleTimer(60),
        deleteFixture: modelDeleteBattleTimer({
          battleStart: 60,
          spawnProgress: 0,
        }),
        offsets: {
          battleStart: 'battle+0x8',
          battlePrevious: 'battle+0xc',
          spawnProgress: 'spawn+0xe50',
        },
      },
      x87Consumers: [
        {
          symbol: 'make_cast',
          delayOffset: 'spawn+0x19c',
          anchor: 'make_cast_delay_load',
        },
        {
          symbol: 'spawn_get_art_downtime',
          delayOffset: 'spawn+0x19c',
        },
        {
          symbol: 'spawn_get_art_recastingtime',
          delayOffset: 'spawn+0x19c',
        },
      ],
      runtimeOpen:
        'Exact x87 conversion outputs, wall-clock action latency, live +0xe50 initialization and missed-pulse ordering remain open under E193-R07-O1/O2.',
    },
    randomStatTableContract: {
      fileShape: {
        lines: itemRandomStat.rowCount + 1,
        columnsPerLine: itemRandomStat.columnCount,
        dataRows: itemRandomStat.rowCount,
        dataColumnsAfterDummySkip: itemRandomStat.dataColumnCount,
        candidatesPerRow: itemRandomStat.candidateCount,
        categories: [...itemRandomStat.categories],
        perCategoryCounts: { ...itemRandomStat.perCategoryCounts },
        dummySequence: '1..90',
        targetSequences: '10,20,...,300 per allowed category',
      },
      statBonusContext: {
        lines: statBonus.rowCount + 1,
        fieldsPerRow: statBonus.fieldCount,
        dataRows: statBonus.rowCount,
      },
      memoryLayout: {
        symbol: 'item_random_stat_table',
        address: '0x083c2680',
        rowStrideBytes: 200,
        rowCount: 90,
        totalBytes: 18_000,
        fieldOrderAfterDummySkip:
          ['category', 'targetLevel', 'rate1', 'min1', 'max1', '...', 'rate16', 'min16', 'max16'],
        candidatePointerOffsetFromRow: 8,
      },
      loader: {
        symbol: 'load_table',
        path: './item_random_stat.txt',
        pathAddress: '0x08162358',
        pathBytes: 22,
        expectedRows: 90,
        columns: 50,
        selector: 30,
        callSite: '0x08123398',
        bootTableDirectLoadTableCalls: directCallTargets.load_table.count,
        anchors: [
          'parse_field_val_skip_dummy',
          'boot_random_table_load',
          'load_table_selector30_store',
          'random_table_path_string',
        ],
      },
      selectedRows: selectedRandomRows(
        itemRandomStat,
        [1, 2, 30, 31, 60, 61, 90],
      ),
      getter: {
        symbol: 'get_item_random_stat_table_value',
        allowedCategories: [1, 4, 5],
        levelClamp: [1, 300],
        targetFormula: 'ceil(clampedLevel/10)*10',
        scanRowsInclusive: [0, 89],
        returnPointer: 'item_random_stat_table + memoryRowIndex*200 + 8',
        candidateCount: 16,
        anchors: [
          'getter_level_clamp_target',
          'getter_scan_category_target',
        ],
        fixtures: lookupFixtures,
      },
      runtimeOpen:
        'Actual loaded memory after boot, any later writes/reloads and observed property vectors remain open under E193-R11-O2.',
    },
    rngContract: {
      libcSeedFormula: 'srandom((unsigned int)(time(0) + getpid()))',
      seedCallSite: '0x0805eb9a',
      seedAnchor: 'init_game_rng_seed',
      directCallerCensus: {
        random: directCallTargets['random@@GLIBC_2.0'],
        srandom: directCallTargets['srandom@@GLIBC_2.0'],
        myRandom: directCallTargets.my_random,
        mySrandom: directCallTargets.my_srandom,
      },
      directRandomCallerGroups: [
        { symbol: 'number', site: '0x08064fb9', count: 1 },
        { symbol: 'lnumber', site: '0x08065025', count: 1 },
        { symbol: 'dice', site: '0x080650a0', count: 1 },
        {
          symbol: 'process_start_craft',
          sites: ['0x0812aaf8', '0x0812ac90'],
          count: 2,
        },
        {
          symbol: 'process_start_gathering',
          site: '0x081300eb',
          count: 1,
        },
      ],
      directRandomSiteCount: directCallTargets['random@@GLIBC_2.0'].count,
      directSrandomSiteCount: directCallTargets['srandom@@GLIBC_2.0'].count,
      privateRng: {
        stateSymbol: 'seed',
        stateAddress: '0x0817a1fc',
        stateBytes: 4,
        functions: ['my_srandom', 'my_random'],
        directTextCallers: 0,
        independentFromLibcRandom: true,
      },
      seedFixtures: [
        { timeSeconds: 1_700_000_000, pid: 4_242, seed: modelRngSeed(1_700_000_000, 4_242) },
        { timeSeconds: -1, pid: 2, seed: modelRngSeed(-1, 2) },
      ],
      runtimeOpen:
        'Actual startup time/pid, first random outputs, caller order, indirect my_random users and cache lifetime remain open under E193-R11-O1/O2.',
    },
    runtimeOpenIds: RUNTIME_OPEN_ITEMS
      .filter((item) => ['E187-R06', 'E187-R07', 'E187-R11'].includes(item.residualId))
      .map((item) => item.id),
    summary: {
      notifyScenarios: 4,
      notifyUniquePostCommitFrames: 1,
      baselinePulseMicros: 100_000,
      directRandomCallSites: 6,
      directSrandomCallSites: 1,
      itemRandomStatRows: 90,
      itemRandomStatCandidates: 16,
      itemRandomStatMemoryBytes: 18_000,
      runtimeOpenItems: 6,
    },
  };
}

function buildImplementationContract({
  activeWeaponDocument,
  schedulerDocument,
  matrix,
}) {
  const requirements = [
    {
      id: 'E193-I01',
      status: 'static-contract-closed',
      requirement:
        'Preserve active_weapon as column 76 through NPCBase+0x100, NPC+0x6b0 and spawn+0x1b4 without coercing 2 or 10 to 0/1.',
      acceptance:
        'A forward spawn path over the 21 pinned rows retains each activeWeapon value before and after equip_spawn_npc unless a runtime-proven transition explicitly changes it.',
      failureFallback:
        'If any row is normalized or dropped, stop the forward change and re-open E193-R03/R05.',
    },
    {
      id: 'E193-I02',
      status: 'static-contract-closed',
      requirement:
        'Represent group-2 items as item_id_1..4=1551..1554, item_id_5=0, item_id_6=1040, with 1040 occupying slot mask 8 (slot 3).',
      acceptance:
        'Fixture census matches all 20 group-2 rows, two class-8 rows, eight races and the slot-3 weapon mapping.',
      failureFallback:
        'Any mismatch fails the active-weapon contract before forward fixture adoption.',
    },
    {
      id: 'E193-I03',
      status: 'static-contract-closed',
      requirement:
        'Apply active-group dispatch exactly: unknown delay fallback 10000/10000, unknown damage no cache rewrite plus common notify tail, unknown hittype preserve, battle_body skip active==2 only.',
      acceptance:
        'Group-2 and group-10 branch fixtures match delay/damage/hittype/battle_body tables, including active-10 not being skipped.',
      failureFallback:
        'If live capture contradicts a branch, freeze static contract and open a versioned correction; do not extrapolate the active-2 skip to 10.',
    },
    {
      id: 'E193-I04',
      status: 'static-contract-closed',
      requirement:
        'Keep player transition semantics: casting/unchanged rejection, slot2/slot3 preconditions, old-group strip map, new-group wear map and unknown-target old-strip/no-wear success return.',
      acceptance:
        'Transition matrix covers 0/1/2/10 and matches the pinned helper branches and post-write call chain.',
      failureFallback:
        'Do not simplify unknown target to a no-op without live evidence; retain fixture quarantine.',
    },
    {
      id: 'E193-I05',
      status: 'static-contract-closed',
      requirement:
        'Implement notify framing with 0xb38c/0x000c/0x012f/timecode header before commit and keep the eight-byte uninitialized source defect explicit.',
      acceptance:
        'All arbitrary-prefix fixtures yield one post-commit frame while defect metadata remains present.',
      failureFallback:
        'Do not claim dynamic initialization or remove the static defect record without E193-R06 captures.',
    },
    {
      id: 'E193-I06',
      status: 'static-contract-closed',
      requirement:
        'Use the 100 ms baseline scheduler, missed-pulse formula, 60-tick tick_update cadence, +60/clamp rule and battle timer carry as implementation inputs.',
      acceptance:
        'Pulse, cadence, tick-progress and battle-carry fixtures match; no wall-clock action latency is asserted from static evidence alone.',
      failureFallback:
        'If x87 or live timing capture disagrees, keep baseline static contract and revise only timing conversion with rollback.',
    },
    {
      id: 'E193-I07',
      status: 'static-contract-closed',
      requirement:
        'Load item_random_stat as 90 rows of 50 int32 cells after dummy skip (200-byte stride), query categories 1/4/5 with clamp/round and expose 16 candidates from row+8.',
      acceptance:
        'Loader/layout/getter fixtures match all selected rows and lookup cases.',
      failureFallback:
        'Stop forward table adoption on any row/column/target drift; retain pinned snapshot.',
    },
    {
      id: 'E193-I08',
      status: 'static-contract-closed',
      requirement:
        'Keep libc RNG seeded by time+pid separate from my_random private state and respect the six direct libc random caller regions.',
      acceptance:
        'Direct-call census contains exactly six random sites and one srandom site; my_random/my_srandom have zero direct .text callers.',
      failureFallback:
        'Do not claim output sequences before runtime seed/order capture; keep E193-R11-O1/O2 open.',
    },
    {
      id: 'E193-I09',
      status: 'required-before-parent-residual-closure',
      requirement:
        'Obtain the ten runtime captures in residual-closure-matrix before closing any E187 parent residual or declaring 1:1 parity.',
      acceptance:
        'Every E193-R03-O1/O2, R05-O1/O2, R06-O1/O2, R07-O1/O2 and R11-O1/O2 item names hashed live evidence.',
      failureFallback:
        'Keep the parent residual open and preserve E193 static-only evidence; no automatic downgrade or waiver.',
    },
  ];
  return {
    artifact: 'implementation-contract',
    schema: OUTPUT_SCHEMAS['implementation-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Translate E193 static closures into bounded implementation requirements, runtime capture gates and fail-closed rollback rules without modifying product code.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    implementationRequirements: requirements,
    runtimeCapturePlan: [...RUNTIME_OPEN_ITEMS].map((item, index) => ({
      order: index + 1,
      id: item.id,
      residualId: item.residualId,
      capturePoint: item.capturePoint,
      acceptance: item.acceptance,
    })),
    residuals: matrix.residuals.map((row) => ({
      id: row.residualId,
      status: 'runtime-open',
      staticSubclaimsClosed: row.staticSubclaims.map((item) => item.id),
      runtimeOpenIds: row.runtimeOpen.map((item) => item.id),
      boundary:
        'Static branch/data/scheduler contract is closed; live reachability, provenance, x87 timing or random ordering remains open.',
    })),
    residualSummary: {
      total: RESIDUAL_IDS.length,
      open: RESIDUAL_IDS.length,
      staticSubclaimsClosed: matrix.summary.staticSubclaimsClosed,
      runtimeOpenItems: matrix.summary.runtimeOpenItems,
      ids: [...RESIDUAL_IDS],
    },
    failureResolution: [
      {
        condition: 'input bytes/lines/SHA mismatch',
        action: 'exit 1 before write; leave existing output untouched',
      },
      {
        condition: 'ELF symbol, raw anchor or direct call-site drift',
        action: 'exit 1; static evidence is invalidated and no product requirement may advance',
      },
      {
        condition: 'Mob/Item/random-table snapshot mismatch',
        action: 'exit 1; re-audit database/table snapshot before forward adoption',
      },
      {
        condition: 'output missing/extra/non-regular/tampered',
        action: 'exit 1 in readback; never auto-overwrite in verify mode',
      },
      {
        condition: 'runtime capture unavailable or contradictory',
        action: 'keep all parent residuals open; static subclaims remain implementation guidance only',
      },
    ],
    failureResolutionSummary: {
      failClosedBeforeWrite: true,
      productMutationInThisRound: false,
      runtimeUnavailableDisposition: 'keep-parent-residual-open',
      automaticDowngradeAllowed: false,
    },
    prohibitedClaims: [
      'E193 closes E187-R03/R05/R06/R07/R11',
      'group 10 is skipped by battle_body',
      'group 2 stores 1040 at item_id_5',
      'the notify prefix is dynamically initialized because the static frame overwrites it',
      'one delay cache unit is a runtime-proven fixed number of wall-clock seconds',
      'the static RNG seed formula fixes a particular process output sequence',
      'runtime property distribution matches the file snapshot without capture',
      'E193 modifies product code, release version, GitHub issue state or shared ledger',
    ],
    acceptanceCommands: [
      'node --check gayax-web/scripts/verify-e193-combat-residuals-static.mjs',
      'node --check gayax-web/test/e193-combat-residuals-static.test.js',
      'node gayax-web/scripts/verify-e193-combat-residuals-static.mjs --write',
      'node gayax-web/scripts/verify-e193-combat-residuals-static.mjs --verify',
      'node gayax-web/scripts/verify-e193-combat-residuals-static.mjs',
      'node --test --test-reporter=spec gayax-web/test/e193-combat-residuals-static.test.js',
    ],
    references: {
      activeWeapon: {
        schema: activeWeaponDocument.schema,
        summary: activeWeaponDocument.summary,
      },
      schedulerRngTable: {
        schema: schedulerDocument.schema,
        summary: schedulerDocument.summary,
      },
    },
    totals: {
      implementationRequirements: requirements.length,
      runtimeCaptureItems: RUNTIME_OPEN_ITEMS.length,
      staticSubclaimsClosed: matrix.summary.staticSubclaimsClosed,
      parentResidualsOpen: RESIDUAL_IDS.length,
      productMutations: 0,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

function buildEvidenceDocument({
  source,
  matrix,
  activeWeaponDocument,
  schedulerDocument,
  implementationDocument,
}) {
  const { entries, binary, databases, itemRandomStat, statBonus } = source;
  const totalDirectCallCalls = binary.directCallerCensus.reduce(
    (total, entry) => total + entry.count,
    0,
  );
  return {
    artifact: 'evidence',
    schema: OUTPUT_SCHEMAS['evidence.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Static closure of five E187 residual subclaim families using pinned ELF32 slices, MyISAM snapshots, item_random_stat and direct-call census, while keeping every parent residual runtime-open.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    evidenceGradeBreakdown: {
      binaryAndAnchors: 'A-static',
      databaseAndTableSnapshot: 'A-static',
      branchAndScheduleModels: 'B-static-model',
      runtimeReachabilityAndProvenance: 'C-open',
    },
    readonlyBoundary: { ...READONLY_BOUNDARY },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    inputPins: entries.map((entry) => ({ ...entry })),
    correctionIds: activeWeaponDocument.corrections.map((item) => item.id),
    closureSummary: {
      parentResiduals: matrix.summary.parentResiduals,
      parentResidualsClosed: matrix.summary.parentResidualsClosed,
      parentResidualsStillRuntimeOpen:
        matrix.summary.parentResidualsStillRuntimeOpen,
      staticSubclaimsClosed: matrix.summary.staticSubclaimsClosed,
      runtimeOpenItems: matrix.summary.runtimeOpenItems,
      runtimeClaimsClosed: 0,
      productChangesAuthorized: false,
      issueClosureRecommended: false,
    },
    totals: {
      inputPins: entries.length,
      elf32SymbolsPinned: binary.symbolEntries.length,
      storageSymbolsPinned: binary.storageSymbolEntries.length,
      bssSymbolsPinned: binary.bssEntries.length,
      dataSymbolsPinned: binary.dataEntries.length,
      rawAnchorsPinned: binary.rawAnchors.length,
      directCallTargetsCensused: binary.directCallerCensus.length,
      directCallsPinned: totalDirectCallCalls,
      sqlColumns: binary.sql.columnCount,
      mobRows: databases.mob.activeRowCount,
      nonStandardActiveWeaponRows:
        databases.mob.nonStandardRows.length,
      group2Rows: databases.mob.group2Rows.length,
      group10Rows: databases.mob.group10Rows.length,
      itemRows: databases.item.activeRowCount,
      selectedItemRows: databases.item.selectedItems.length,
      statBonusRows: statBonus.rowCount,
      itemRandomStatRows: itemRandomStat.rowCount,
      itemRandomStatColumns: itemRandomStat.columnCount,
      itemRandomStatCandidates: itemRandomStat.candidateCount,
      itemRandomStatMemoryRowBytes: itemRandomStat.memoryRowBytes,
      itemRandomStatMemoryBytes: itemRandomStat.memoryTableBytes,
      directRandomCallSites:
        schedulerDocument.rngContract.directRandomSiteCount,
      directSrandomCallSites:
        schedulerDocument.rngContract.directSrandomSiteCount,
      notifyScenarios: schedulerDocument.summary.notifyScenarios,
      implementationRequirements:
        implementationDocument.implementationRequirements.length,
      staticSubclaimsClosed: matrix.summary.staticSubclaimsClosed,
      runtimeOpenItems: matrix.summary.runtimeOpenItems,
      parentResidualsOpen: matrix.summary.parentResidualsStillRuntimeOpen,
      runtimeClaimsClosed: 0,
    },
    openResidualIds: [...RESIDUAL_IDS],
    staticClosureIds: STATIC_SUBCLAIMS.map((item) => item.id),
    failureResolutionSummary:
      implementationDocument.failureResolutionSummary,
  };
}

function artifactIdentity(logicalPath, buffer) {
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function buildManifest({ contentBuffers, totals, pins }) {
  const files = Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => [
      name,
      {
        bytes: contentBuffers[name].length,
        lines: countLines(contentBuffers[name]),
        sha256: sha256(contentBuffers[name]),
        kind: 'content-json',
      },
    ]),
  );
  const assertionIds = [
    'inputs-pinned',
    'elf-symbols-pinned',
    'binary-anchors-pinned',
    'direct-call-census-pinned',
    'mob-active-weapon-census',
    'npcbase-field-76-propagation',
    'group2-ten-matrix',
    'active-weapon-branch-matrix',
    'battle-body-only-skips-group2',
    'notify-prefix-unobservable',
    'scheduler-100ms-pulse',
    'tick-progress-and-battle-carry',
    'random-stat-table-layout',
    'random-stat-lookup-model',
    'rng-seed-and-caller-census',
    'runtime-boundary-open',
    'manifest-self-excluded',
  ];
  return {
    artifact: 'manifest',
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Bind the five E193 non-manifest artifacts by byte count, physical line count and SHA-256 while excluding this manifest hash from itself.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    hashAlgorithm: 'sha256',
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    files,
    inputPinCount: pins.length,
    assertions: {
      passed: assertionIds.length,
      failed: 0,
      total: assertionIds.length,
      ids: assertionIds,
    },
    totals,
  };
}

export function buildArtifacts({
  rootDirectory = REPO_ROOT,
  serverHomeDirectory = null,
} = {}) {
  const { buffers, entries } = loadPinnedInputs({
    rootDirectory,
    serverHomeDirectory,
  });
  const source = analyzeSources({ buffers, entries });
  const matrix = buildResidualClosureMatrix();
  const activeWeaponDocument = buildActiveWeaponContract(source);
  const schedulerDocument = buildSchedulerRngTableContract(source);
  const implementationDocument = buildImplementationContract({
    activeWeaponDocument,
    schedulerDocument,
    matrix,
  });
  const evidenceDocument = buildEvidenceDocument({
    source,
    matrix,
    activeWeaponDocument,
    schedulerDocument,
    implementationDocument,
  });

  const documents = {
    'evidence.json': evidenceDocument,
    'residual-closure-matrix.json': matrix,
    'active-weapon-runtime-contract.json': activeWeaponDocument,
    'scheduler-rng-table-contract.json': schedulerDocument,
    'implementation-contract.json': implementationDocument,
  };
  const contentBuffers = Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => [
      name,
      Buffer.from(stableJson(documents[name]), 'utf8'),
    ]),
  );
  const manifest = buildManifest({
    contentBuffers,
    totals: evidenceDocument.totals,
    pins: source.entries,
  });
  const expectedTexts = {
    ...Object.fromEntries(
      CONTENT_OUTPUT_NAMES.map((name) => [
        name,
        contentBuffers[name].toString('utf8'),
      ]),
    ),
    'manifest.json': stableJson(manifest),
  };
  const expectedBuffers = {
    ...contentBuffers,
    'manifest.json': Buffer.from(expectedTexts['manifest.json'], 'utf8'),
  };
  for (const [name, text] of Object.entries(expectedTexts)) {
    assertNoSecretPatterns(text, name);
    assertNoHostPathLeaks(text, name);
  }
  return {
    documents: {
      ...documents,
      'manifest.json': manifest,
    },
    expectedTexts,
    expectedBuffers,
    totals: evidenceDocument.totals,
    invariants: {
      assertions: manifest.assertions,
      source,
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
  const names = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: names,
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
      (name) => !names.includes(name),
    ),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E193Error(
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
    throw new E193Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E193Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E193Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E193Error(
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
      stable = stableJson(JSON.parse(text)) === expectedTexts[name];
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
    throw new E193Error('output-content-mismatch', JSON.stringify(mismatches));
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
  const stagePrefix = '.gayax-e193-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e193-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e193-backup-',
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
      assertManagedSibling(backupDirectory, parentDirectory, backupPrefix);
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
    safeRemoveManagedDirectory(stageDirectory, parentDirectory, stagePrefix);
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
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E193Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E193_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E193_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E193Error('readback-incomplete', JSON.stringify(initialShape));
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
    if (error instanceof E193Error) {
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
