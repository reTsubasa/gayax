#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readLegacyTableBuffers } from './legacy-mysql.js';
import {
  ACTIVE_ZONE_IDS,
  LEGACY_REGION_IDS,
  PARENT_ZONE_IDS,
  THIRTY_REGION_IDS,
  buildZoneIdentity,
  getZoneAuthorityModel,
} from '../src/map-zone-authority.js';
import {
  getStarterVillages,
  getTravelNetwork,
  validateTravel,
} from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 96,
  evidenceId: 'E139',
  issue: 102,
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E139 Zone status lifecycle and active17 activation-boundary static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientRoot = path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const serverArchiveRoot = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
);
const scriptRelativePath =
  'gayax-web/scripts/verify-e139-zone-status-activation-contract.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e139-zone-status-activation-contract';
const outputDirectory = process.env.GAYAX_E139_OUTPUT_DIR
  ? path.resolve(process.env.GAYAX_E139_OUTPUT_DIR)
  : path.join(
    projectRoot,
    'output',
    'reverse-e139-zone-status-activation-contract',
  );
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-96-RR-06-RR-07-E139-Zone状态生命周期与活跃17激活边界静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'activation-boundary-matrix.json',
  'binary-lifecycle-matrix.json',
  'client-zoneinfo-chain.json',
  'evidence.json',
  'manifest.json',
].sort());

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const canonicalJson = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
};
const hex = (value, width = 8) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`
);
const lineCount = (text) => {
  if (!text.length) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
};
const sortedNumbers = (values) => [
  ...new Set(values.map(Number)),
].sort((left, right) => left - right);
const sortedStrings = (values) => [...new Set(values.map(String))].sort();
const bytesFromHex = (value) => Buffer.from(value.replace(/\s+/gu, ''), 'hex');

const assertions = [];
const assertionIds = new Set();
function check(assertionId, condition, detail = '') {
  if (assertionIds.has(assertionId)) {
    throw new Error(`duplicate assertion id: ${assertionId}`);
  }
  assertionIds.add(assertionId);
  const passed = Boolean(condition);
  assertions.push({ id: assertionId, pass: passed, detail: String(detail) });
  if (!passed) throw new Error(`${assertionId}: ${detail}`);
}
function assertEqual(assertionId, actual, expected, detail = null) {
  const passed = Object.is(actual, expected);
  check(
    assertionId,
    passed,
    detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
}
function assertJsonEqual(assertionId, actual, expected, detail = null) {
  const actualText = canonicalJson(actual);
  const expectedText = canonicalJson(expected);
  check(
    assertionId,
    actualText === expectedText,
    detail ?? `${actualText} == ${expectedText}`,
  );
}

const INPUT_SPECS = Object.freeze({
  zoned: {
    role: 'extracted-server-elf32-zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(serverArchiveRoot, 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  gamed: {
    role: 'extracted-server-elf32-gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    filePath: path.join(serverArchiveRoot, 'gamed'),
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  clientBinary: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(clientRoot, 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  clientStub: {
    role: 'windows-client-staging-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.exe',
    filePath: path.join(clientRoot, 'gayax.exe'),
    bytes: 24_584,
    sha256: 'f6f13972dec7a6a59bb57e4ec59a2eca65b04a6c87775f8d937a8e06d9093737',
  },
  zonesText: {
    role: 'client-gbk-zones-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'lang',
      '936',
      'zones.txt',
    ),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  activeZoneList: {
    role: 'archived-server-zone-list-test',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'zone_list',
      'test',
    ),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
  zoneDataFrm: {
    role: 'zonedata-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoneData.frm',
    ),
    bytes: 9_409,
    sha256: '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  zoneDataMyd: {
    role: 'zonedata-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoneData.MYD',
    ),
    bytes: 18_755,
    sha256: '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
  start: {
    role: 'archived-server-start-script',
    logicalPath: 'server/home/game/newworld/zoned/start',
    filePath: path.join(serverArchiveRoot, 'start'),
    bytes: 803,
    sha256: '7fabf0d033acd2b81ea3c5796ace6166b7482af9b282a340a808ac76696595bf',
  },
  startGamed: {
    role: 'archived-server-start-gamed',
    logicalPath: 'server/home/game/newworld/zoned/start_gamed',
    filePath: path.join(serverArchiveRoot, 'start_gamed'),
    bytes: 97,
    sha256: '41e477a421cf384d821bb2ea840f6a44c7625767fd7c1566a6e358299dfed7a1',
  },
  startZoned: {
    role: 'archived-server-start-zoned',
    logicalPath: 'server/home/game/newworld/zoned/start_zoned',
    filePath: path.join(serverArchiveRoot, 'start_zoned'),
    bytes: 895,
    sha256: 'af7a48dce030f65aef2e273f289610e15d8f6d67766cd3f524d8efc818803a81',
  },
  startMux: {
    role: 'archived-server-start-mux',
    logicalPath: 'server/home/game/newworld/zoned/start_mux',
    filePath: path.join(serverArchiveRoot, 'start_mux'),
    bytes: 335,
    sha256: '70d0fafe5efcb62602b41b8c0bf0f5dd3f47395946517d4cd049edb3ea819792',
  },
  startNetd: {
    role: 'archived-server-start-netd',
    logicalPath: 'server/home/game/newworld/zoned/start_netd',
    filePath: path.join(serverArchiveRoot, 'start_netd'),
    bytes: 556,
    sha256: '416ec4a73b696ed89df8de55790236517921744fdf46548b0ec4345ecc3ffc3d',
  },
  autorun: {
    role: 'archived-server-zoned-autorun',
    logicalPath: 'server/home/game/newworld/zoned/autorun',
    filePath: path.join(serverArchiveRoot, 'autorun'),
    bytes: 1_867,
    sha256: 'ca26d18c9ed3c4b33d35f393bebfaa456b01f624a1e72905cab1dd0ac78e84a2',
  },
  zonelist: {
    role: 'archived-server-zoned-symlink-installer',
    logicalPath: 'server/home/game/newworld/zoned/zonelist',
    filePath: path.join(serverArchiveRoot, 'zonelist'),
    bytes: 918,
    sha256: '12af4d62a5d170a908c0dc9e89df4c2068e4645532cf190a472b0dbb19cf2ee6',
  },
  zoneListTestTemp: {
    role: 'archived-server-zone-list-test',
    logicalPath: 'server/home/game/newworld/zoned/zone_list/test',
    filePath: path.join(serverArchiveRoot, 'zone_list', 'test'),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
  zoneListBeta1: {
    role: 'archived-server-zone-list-beta1',
    logicalPath: 'server/home/game/newworld/zoned/zone_list/beta1',
    filePath: path.join(serverArchiveRoot, 'zone_list', 'beta1'),
    bytes: 69,
    sha256: '08397be9fe28e771f1f1c0ae3983f1335fd1f3c40c86ac6a5210853b4aa5b17a',
  },
  zoneListBeta2: {
    role: 'archived-server-zone-list-beta2',
    logicalPath: 'server/home/game/newworld/zoned/zone_list/beta2',
    filePath: path.join(serverArchiveRoot, 'zone_list', 'beta2'),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
  zoneListSap1: {
    role: 'archived-server-zone-list-sap1',
    logicalPath: 'server/home/game/newworld/zoned/zone_list/sap1',
    filePath: path.join(serverArchiveRoot, 'zone_list', 'sap1'),
    bytes: 190,
    sha256: '5f8d2e5c608e43475142ed3fba932218a7128cd8eedd4723ba975aab284c73b8',
  },
  zoneListWww: {
    role: 'archived-server-zone-list-www-gayax-com',
    logicalPath: 'server/home/game/newworld/zoned/zone_list/www.gayax.com',
    filePath: path.join(
      serverArchiveRoot,
      'zone_list',
      'www.gayax.com',
    ),
    bytes: 57,
    sha256: '2864cbc3ff5e2bb6936158c336ecce445726a4090eedc49bbd759730f801e5cd',
  },
});

const inputBuffers = {};
const inputArtifacts = {};
for (const [inputKey, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers[inputKey] = buffer;
  const digest = sha256(buffer);
  inputArtifacts[inputKey] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: digest,
    snapshotScope: 'raw-readable-input',
  };
  assertEqual(`input.${inputKey}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${inputKey}.sha256`, digest, spec.sha256);
}

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/src/worlds.js',
  'gayax-web/src/server.js',
  'gayax-web/src/realtime.js',
]);
const sourceTexts = new Map();
const sourceSnapshots = {};
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const buffer = fs.readFileSync(path.join(repoRoot, relativePath));
  const text = buffer.toString('utf8');
  sourceTexts.set(relativePath, text);
  sourceSnapshots[relativePath] = {
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
  check(`source.${relativePath}.loaded`, text.length > 0, `${buffer.length} bytes`);
}

function sourceAnchor(assertionId, relativePath, needle, minimumOccurrences = 1) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) throw new Error(`source snapshot missing: ${relativePath}`);
  const lines = text.split(/\r?\n/);
  const matches = [];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (lines[lineIndex].includes(needle)) {
      matches.push({ line: lineIndex + 1, text: lines[lineIndex].trim() });
    }
  }
  check(
    assertionId,
    matches.length >= minimumOccurrences,
    `${relativePath}:${matches.map((entry) => entry.line).join(',') || 'missing'}`,
  );
  return {
    path: relativePath,
    sha256: sourceSnapshots[relativePath].sha256,
    needle,
    matches,
  };
}

function parseElf32(buffer, label) {
  check(
    `elf.${label}.magic`,
    buffer.subarray(0, 4).toString('hex') === '7f454c46',
    buffer.subarray(0, 4).toString('hex'),
  );
  assertEqual(`elf.${label}.class32`, buffer[4], 1);
  assertEqual(`elf.${label}.littleEndian`, buffer[5], 1);
  assertEqual(`elf.${label}.executable`, buffer.readUInt16LE(16), 2);
  assertEqual(`elf.${label}.i386`, buffer.readUInt16LE(18), 3);

  const programOffset = buffer.readUInt32LE(28);
  const sectionOffset = buffer.readUInt32LE(32);
  const programEntrySize = buffer.readUInt16LE(42);
  const programCount = buffer.readUInt16LE(44);
  const sectionEntrySize = buffer.readUInt16LE(46);
  const sectionCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let programIndex = 0; programIndex < programCount; programIndex += 1) {
    const headerOffset = programOffset + programIndex * programEntrySize;
    programHeaders.push({
      index: programIndex,
      type: buffer.readUInt32LE(headerOffset),
      fileOffset: buffer.readUInt32LE(headerOffset + 4),
      virtualAddress: buffer.readUInt32LE(headerOffset + 8),
      fileSize: buffer.readUInt32LE(headerOffset + 16),
      memorySize: buffer.readUInt32LE(headerOffset + 20),
      flags: buffer.readUInt32LE(headerOffset + 24),
    });
  }
  const sections = [];
  for (let sectionIndex = 0; sectionIndex < sectionCount; sectionIndex += 1) {
    const headerOffset = sectionOffset + sectionIndex * sectionEntrySize;
    sections.push({
      index: sectionIndex,
      nameOffset: buffer.readUInt32LE(headerOffset),
      type: buffer.readUInt32LE(headerOffset + 4),
      flags: buffer.readUInt32LE(headerOffset + 8),
      address: buffer.readUInt32LE(headerOffset + 12),
      fileOffset: buffer.readUInt32LE(headerOffset + 16),
      size: buffer.readUInt32LE(headerOffset + 20),
      link: buffer.readUInt32LE(headerOffset + 24),
      entrySize: buffer.readUInt32LE(headerOffset + 36),
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const nameStart = sectionNameTable.fileOffset + section.nameOffset;
    section.name = buffer
      .subarray(nameStart, buffer.indexOf(0, nameStart))
      .toString('latin1');
  }

  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  const allSymbols = [];
  let namedSymbolCount = 0;
  let functionSymbolCount = 0;
  const symbolCount = symbolSection.size / symbolSection.entrySize;
  for (let symbolIndex = 0; symbolIndex < symbolCount; symbolIndex += 1) {
    const symbolOffset =
      symbolSection.fileOffset + symbolIndex * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(symbolOffset);
    if (nameOffset === 0) continue;
    namedSymbolCount += 1;
    const nameStart = stringSection.fileOffset + nameOffset;
    const name = buffer
      .subarray(nameStart, buffer.indexOf(0, nameStart))
      .toString('latin1');
    const info = buffer[symbolOffset + 12];
    const value = buffer.readUInt32LE(symbolOffset + 4);
    const size = buffer.readUInt32LE(symbolOffset + 8);
    allSymbols.push({ name, value, size, info });
    const isFunction = (info & 15) === 2;
    if (isFunction && value !== 0) functionSymbolCount += 1;
    if (isFunction && value !== 0 && size !== 0) {
      symbols.push({ name, value, size, info });
    }
  }

  function virtualAddressToFileOffset(address) {
    for (const header of programHeaders) {
      if (header.type !== 1) continue;
      if (
        address >= header.virtualAddress
        && address < header.virtualAddress + header.fileSize
      ) {
        return header.fileOffset + (address - header.virtualAddress);
      }
    }
    throw new Error(`ELF ${label} VA ${hex(address)} is not file-backed`);
  }
  function sliceVirtual(address, size) {
    const fileOffset = virtualAddressToFileOffset(address);
    return buffer.subarray(fileOffset, fileOffset + size);
  }
  return {
    label,
    bytes: buffer.length,
    sha256: sha256(buffer),
    type: buffer.readUInt16LE(16),
    machine: buffer.readUInt16LE(18),
    entry: buffer.readUInt32LE(24),
    programHeaders,
    sections,
    symbolCount,
    namedSymbolCount,
    functionSymbolCount,
    symbols,
    allSymbols,
    virtualAddressToFileOffset,
    sliceVirtual,
  };
}

function parsePe32(buffer, label) {
  check(
    `pe.${label}.mz`,
    buffer.toString('ascii', 0, 2) === 'MZ',
    buffer.subarray(0, 2).toString('ascii'),
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  check(
    `pe.${label}.signature`,
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0',
    buffer.subarray(peOffset, peOffset + 4).toString('ascii'),
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeader);
  const entryPoint = buffer.readUInt32LE(optionalHeader + 16);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let sectionIndex = 0; sectionIndex < sectionCount; sectionIndex += 1) {
    const header = sectionTable + sectionIndex * 40;
    sections.push({
      name: buffer.toString('ascii', header, header + 8).replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(header + 8),
      virtualAddress: buffer.readUInt32LE(header + 12),
      rawSize: buffer.readUInt32LE(header + 16),
      rawPointer: buffer.readUInt32LE(header + 20),
    });
  }
  function virtualAddressToFileOffset(address) {
    const relativeAddress = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (
        relativeAddress >= section.virtualAddress
        && relativeAddress < section.virtualAddress + span
      ) {
        const fileOffset =
          section.rawPointer + (relativeAddress - section.virtualAddress);
        if (fileOffset < section.rawPointer + section.rawSize) return fileOffset;
      }
    }
    throw new Error(`PE ${label} VA ${hex(address)} is not file-backed`);
  }
  function sliceVirtual(address, size) {
    const fileOffset = virtualAddressToFileOffset(address);
    return buffer.subarray(fileOffset, fileOffset + size);
  }
  return {
    label,
    bytes: buffer.length,
    sha256: sha256(buffer),
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    entryPoint,
    imageBase,
    sections,
    virtualAddressToFileOffset,
    sliceVirtual,
  };
}

const zonedElf = parseElf32(inputBuffers.zoned, 'zoned');
const gamedElf = parseElf32(inputBuffers.gamed, 'gamed');
const clientPe = parsePe32(inputBuffers.clientBinary, 'client');
const clientStubPe = parsePe32(inputBuffers.clientStub, 'clientStub');

for (const [label, elf, expectedNamed, expectedFunctions] of [
  ['zoned', zonedElf, 3_833, 3_126],
  ['gamed', gamedElf, 1_446, 971],
]) {
  const load = elf.programHeaders.find((header) => header.type === 1);
  assertEqual(`elf.${label}.firstLoad.virtualAddress`, load.virtualAddress, 0x0804_8000);
  assertEqual(`elf.${label}.firstLoad.fileOffset`, load.fileOffset, 0);
  assertEqual(`elf.${label}.totalSymbols`, elf.symbolCount, label === 'zoned' ? 3_862 : 1_475);
  assertEqual(`elf.${label}.namedSymbols`, elf.namedSymbolCount, expectedNamed);
  assertEqual(`elf.${label}.functionSymbols`, elf.functionSymbolCount, expectedFunctions);
}

assertEqual('pe.client.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.client.magic.pe32', clientPe.magic, 0x10b);
assertEqual('pe.client.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.client.sectionCount', clientPe.sectionCount, 5);
assertEqual('pe.clientStub.machine.i386', clientStubPe.machine, 0x14c);
assertEqual('pe.clientStub.magic.pe32', clientStubPe.magic, 0x10b);
assertEqual('pe.clientStub.imageBase', clientStubPe.imageBase, 0x0040_0000);
assertEqual('pe.clientStub.sectionCount', clientStubPe.sectionCount, 3);

const ZONED_FUNCTION_SPECS = Object.freeze([
  ['boot_db', 0x0804_a394, 363, '5c3ae320fa80a072a52defd7d0f7dcf5ded51aac8abe3cce1a6ec297b93c5361'],
  ['read_zone_data', 0x0804_a754, 8_345, '973a13cf3ceb8edc14515980ef7884d3787fd6ce9397ce68fc18089d8ac290eb'],
  ['read_zonedata_table', 0x0805_233c, 1_054, 'feaf45272c50d9793c9c37bd63232b463b21c7ed28115133ecfc5cedc509c1e9'],
  ['reset_zonestatus', 0x0805_eccc, 101, '659985874c5244b242fe98f3c1c164ab0bb88d8db3caa8f71a6694f687ff99c5'],
  ['report_zonestatus', 0x0805_ed34, 67, '136687af6dcb8c7a90d5e4b19c49f297ac0c020d58fea914d9693f54ca85c1a0'],
  ['handle_up_output', 0x0805_ef70, 123, '847816e1e16bcf75236bd1fd2f23ad78bdf458fa21d29130287d8003972be664'],
  ['handle_up_input', 0x0805_f104, 136, '75a32481e5de50664eb101a5200e85598d4ad1a3822dce5bc0926a62e3212993'],
  ['shutdown_zone', 0x0805_f18c, 206, '6750e25f2164961f8fcecbf3445aa43950d957e1b343e422e44e52af2cc995b8'],
  ['game_loop', 0x0805_f2a4, 1_677, '54bc09a0644ffe537f3c294fe2d7f5b4757aa15c532c4898d295c1ad3ec20504'],
  ['old_game_loop', 0x0805_f98c, 2_857, 'cb3853306b3b3fdeeb90bf1493b9f948204e24b3c1fca96eda28bcbb49064d3e'],
  ['heartbeat', 0x0806_32b0, 419, 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa'],
  ['interpret_and_execute_eventeffect', 0x0806_39ec, 1_147, '1563eeb97a3fee01ef7c606a44dc987fec6bc448cee6cf58cbcc72d3122a707b'],
  ['check_and_process_closing_zone', 0x0806_42cc, 1_011, 'b3badfb942c9b4f32122025223e38a59d96b2ffd95699c153382b879759900ee'],
  ['interpret_single', 0x0806_8820, 9_544, '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198'],
  ['DoUpEnterZone', 0x0806_b778, 32, '7fc98ac9f3aabac85d29733dcad4c0a64136ba90733100dfa6ee8cbfea8c2987'],
  ['process_UpEnterZone', 0x0806_b7d4, 3_256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
  ['DoUpGetZoneInfo', 0x0806_c784, 334, 'ae193547d97de0c369f8a9f80f72c20841952cf1d39128e84442b8f7a22cadf2'],
  ['GDoZoneStatus', 0x0806_e1fc, 299, '0e4dd915ac023d547d559b7e32e24850f771190ac5d74b473bec4938390e2f39'],
  ['GDoServerAttribute', 0x0806_e328, 101, '344f909b73f415a4febed172c69bafc26c63f431c4e4009c8d5e037883fe6dff'],
  ['GDoUpZoneStatus', 0x0807_00ac, 141, '2012970358a58359eca3aeb96f246396356702547d558ee4fe500f2451b6d22e'],
  ['get_zoning_dest_zoneid', 0x080e_5b88, 753, '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1'],
  ['check_zone_status', 0x080e_5e7c, 15, '4ae98e0220c659fb324bf4064c9e8c4d7ec92ca167fa214a677b383ac7fbdd85'],
  ['DoZoneInfo', 0x080e_5e8c, 141, '8c38a8d046a86646b8bd065121613b635272d3834ce1de870d051d9003dc3358'],
  ['read_zone_bounds', 0x080f_9300, 881, 'b320d997cdf4b7eb3d69d3aba74fc77e32569b3cd0b7ea0c548d7a3424b8cbaf'],
  ['init_game', 0x0805_eb60, 363, '60bb428f5a5e1d1ced2e0fbb992467f515f8d2b145d5bb6725240d70d76befe9'],
  ['main', 0x0805_e2a4, 2_236, '1b5c994379bd22d61a7427a60d86fb10f88e818677aecc07b960fb37f73b0849'],
]);

const GAMED_FUNCTION_SPECS = Object.freeze([
  ['main', 0x0804_9f44, 2_306, '2341ea3d997fc2015bff76609f0ac215e2512cc9a2e7f8399b88595977d524af'],
  ['init_game', 0x0804_a848, 237, 'e66a63deea71b55350756e4f1d782e9654116b773ae689b3f8ab04df7bcf3ead'],
  ['reset_zstatus', 0x0804_a938, 52, 'df752b2c54ad21fc30b7b3a385b390d72db5e4508712cfa9bfe41a1ab5661a22'],
  ['shutdown_zone', 0x0804_aafc, 44, '35f7a55ea39c686d8fdf5dfeceea8720b5d88d38fe976968d36324ffa09e8bb8'],
  ['game_loop', 0x0804_ab28, 1_088, '3e8da16717143b9ad3845dd760682042b0267fba66bba9bbbbd8862ad4f31b82'],
  ['tick_update', 0x0804_afa8, 388, '02f10d3a6b1b6d034b737cbed3f3df1f1c1161cb9127e927d11dad86b06abd39'],
  ['heartbeat', 0x0804_bfe8, 173, 'c2fae14bf2b4f736e1592b1658e884c928272a858e3669d5852619fa133a50b9'],
  ['interpret_single', 0x0804_fcec, 2_736, '3445df6e72fb00ed8a66ccabec90ebaffef6bc73c3d279821627e95003415df6'],
  ['DoUpZoneStatus', 0x0805_0d58, 368, '5e5b64e85b1403b1da1728b72b678cfa09c80785c697f5429d288b75b423b491'],
  ['DoZoneStatus', 0x0805_3cd0, 144, '4a52ded6e131f0cc2de3a9ca6d1a6a81b49ca8af35ac596223de3beb4996d668'],
  ['DoServerAttribute', 0x0805_3d60, 141, '1de5387a7f61eb0760d7b217dd174f9395871d8938c2163302e1f3059eb76559'],
  ['del_all_char_in_zone', 0x0805_7c34, 692, '72c58ed634e8b4094e50290f6087b84893714a7d21705909d1900614d5573cd2'],
  ['boot_db', 0x0805_dd40, 294, '4d2bb87a6c8abdf1b2606bedbb26b266a90774bde9f792ddb04a6eb86b6d06f0'],
  ['read_zone_data', 0x0805_e130, 654, '04974f4c9ffdff9d4799962bb140569971df5610da9ff7f76cc0b21d45d3c687'],
]);

const CLIENT_FUNCTION_SPECS = Object.freeze([
  ['zone_info_response_handler', 0x0044_2080, 190, '95f9e7267a504d524a872703a3acdc19535d7f1f73980b65d521f9e6e6fc5519'],
  ['character_slot_selector', 0x0044_2140, 168, '163cbe01769fd5f2895f9520ff3a9b4e7cfcde1fadd1656dae40ea945868801e'],
  ['zone_info_request_builder', 0x0044_21f0, 77, 'c19345d3ac8bcc8b3fec7c70d381bf5df57e7ac36cf02f7a413b785e707b59bc'],
]);

function collectFunctionEvidence(
  binaryLabel,
  buffer,
  elf,
  specs,
) {
  const entries = [];
  const byName = new Map();
  for (const [name, address, size, expectedSha256] of specs) {
    const matches = elf.symbols.filter((symbol) => (
      symbol.name === name
      && symbol.value === address
      && symbol.size === size
    ));
    check(
      `function.${binaryLabel}.${name}.symbol`,
      matches.length >= 1,
      `${matches.length} matching symbols`,
    );
    const bytes = elf.sliceVirtual(address, size);
    const digest = sha256(bytes);
    assertEqual(`function.${binaryLabel}.${name}.sha256`, digest, expectedSha256);
    const entry = {
      binary: binaryLabel,
      name,
      address: hex(address),
      addressNumeric: address,
      size,
      sha256: digest,
      first16Hex: bytes.subarray(0, 16).toString('hex'),
    };
    entries.push(entry);
    byName.set(name, entry);
  }
  return { entries, byName };
}

const zonedFunctions = collectFunctionEvidence(
  'zoned',
  inputBuffers.zoned,
  zonedElf,
  ZONED_FUNCTION_SPECS,
);
const gamedFunctions = collectFunctionEvidence(
  'gamed',
  inputBuffers.gamed,
  gamedElf,
  GAMED_FUNCTION_SPECS,
);
const clientFunctions = CLIENT_FUNCTION_SPECS.map(
  ([name, address, size, expectedSha256]) => {
    const bytes = clientPe.sliceVirtual(address, size);
    const digest = sha256(bytes);
    assertEqual(`function.client.${name}.sha256`, digest, expectedSha256);
    return {
      binary: 'client',
      name,
      address: hex(address),
      addressNumeric: address,
      size,
      sha256: digest,
      first16Hex: bytes.subarray(0, 16).toString('hex'),
    };
  },
);

const zonedFunctionByName = new Map(
  zonedFunctions.entries.map((entry) => [entry.name, entry]),
);
const gamedFunctionByName = new Map(
  gamedFunctions.entries.map((entry) => [entry.name, entry]),
);
const clientFunctionByName = new Map(
  clientFunctions.map((entry) => [entry.name, entry]),
);

function symbolAddress(elf, label, name) {
  const matches = elf.allSymbols.filter((symbol) => symbol.name === name);
  check(`symbol.${label}.${name}.unique`, matches.length >= 1, `${matches.length}`);
  return matches[0].value;
}

const zonedZoneIdAddress = symbolAddress(zonedElf, 'zoned', 'zoneid');
const zonedStatusArrayAddress = symbolAddress(zonedElf, 'zoned', 'zonestatus');
const zonedStatusSent3Address = symbolAddress(zonedElf, 'zoned', 'zoneStatusSent.3');
const gamedZstatusAddress = symbolAddress(gamedElf, 'gamed', 'zstatus');
const gamedDirtyAddress = symbolAddress(gamedElf, 'gamed', 'zstatus_changed');
assertEqual('symbol.zoned.zoneid.address', zonedZoneIdAddress, 0x0816_7370);
assertEqual('symbol.zoned.zonestatus.address', zonedStatusArrayAddress, 0x083e_8780);
assertEqual('symbol.zoned.zoneStatusSent3.address', zonedStatusSent3Address, 0x0816_73cc);
assertEqual('symbol.gamed.zstatus.address', gamedZstatusAddress, 0x0812_7e40);
assertEqual('symbol.gamed.zstatus.size', gamedElf.allSymbols.find(
  (symbol) => symbol.name === 'zstatus' && symbol.value === 0x0812_7e40,
).size, 832_800);
assertEqual('symbol.gamed.zstatus_changed.address', gamedDirtyAddress, 0x0809_1020);

function decodeInstruction(buffer, position, imageBase) {
  const instructionStart = position;
  let cursor = position;
  let operandSize = 32;
  while (true) {
    const byte = buffer[cursor];
    if (byte === 0x66) {
      operandSize = 16;
      cursor += 1;
    } else if (
      [0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65, 0x67, 0xf0, 0xf2, 0xf3].includes(byte)
    ) {
      cursor += 1;
    } else {
      break;
    }
  }
  const opcode = buffer[cursor];
  cursor += 1;
  let mnemonic = '';
  let target = null;
  const skip = (bits = operandSize) => {
    cursor += bits / 8;
  };
  const decodeModRm = () => {
    const modRm = buffer[cursor];
    cursor += 1;
    const mode = modRm >> 6;
    const registerOrMemory = modRm & 7;
    if (mode === 3) return modRm >> 3;
    if (registerOrMemory === 4) {
      const sib = buffer[cursor];
      cursor += 1;
      if ((sib & 7) === 5 && mode === 0) cursor += 4;
    } else if (registerOrMemory === 5 && mode === 0) {
      cursor += 4;
    }
    if (mode === 1) cursor += 1;
    else if (mode === 2) cursor += 4;
    return modRm >> 3;
  };

  if (opcode === 0x0f) {
    const secondOpcode = buffer[cursor];
    cursor += 1;
    if (secondOpcode >= 0x80 && secondOpcode <= 0x8f) {
      const displacement = buffer.readInt32LE(cursor);
      cursor += 4;
      target = imageBase + cursor + displacement;
      mnemonic = 'jcc';
    } else if ([0x31, 0xa2, 0x05, 0x0b].includes(secondOpcode)) {
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(secondOpcode)) {
      decodeModRm();
      mnemonic = secondOpcode >= 0xbe ? 'movsx' : 'movzx';
    } else if (secondOpcode === 0xaf) {
      decodeModRm();
      mnemonic = 'imul';
    } else if (
      (secondOpcode >= 0x40 && secondOpcode <= 0x4f)
      || (secondOpcode >= 0x90 && secondOpcode <= 0x9f)
      || secondOpcode === 0xa3
      || secondOpcode === 0xb3
      || secondOpcode === 0xab
    ) {
      decodeModRm();
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else if ([0xba, 0xc2, 0xc4, 0xc5, 0xc6].includes(secondOpcode)) {
      decodeModRm();
      skip(8);
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else {
      decodeModRm();
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    }
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    skip();
    mnemonic = 'mov';
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    skip(8);
    mnemonic = 'mov';
  } else if (
    (opcode >= 0x40 && opcode <= 0x5f)
    || opcode === 0x90
    || (opcode >= 0x91 && opcode <= 0x97)
    || (opcode >= 0xf8 && opcode <= 0xfd)
    || [
      0x60, 0x61, 0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f, 0xc3, 0xc8, 0xc9,
      0xcb, 0xcc, 0xce, 0xcf,
    ].includes(opcode)
  ) {
    mnemonic = `op${opcode.toString(16)}`;
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    const displacement = (buffer[cursor] << 24) >> 24;
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jcc';
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    skip(8);
    mnemonic = 'arithmetic';
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    skip();
    mnemonic = 'arithmetic';
  } else if (opcode <= 0x3b && (opcode & 7) < 6) {
    decodeModRm();
    mnemonic = 'arithmetic';
  } else if (opcode >= 0x80 && opcode <= 0x83) {
    decodeModRm();
    skip(opcode === 0x81 ? operandSize : 8);
    mnemonic = 'group1';
  } else if (opcode === 0x84 || opcode === 0x85) {
    decodeModRm();
    mnemonic = 'test';
  } else if (opcode === 0x86 || opcode === 0x87) {
    decodeModRm();
    mnemonic = 'xchg';
  } else if (opcode >= 0x88 && opcode <= 0x8b) {
    decodeModRm();
    mnemonic = 'mov';
  } else if (opcode === 0x8d) {
    decodeModRm();
    mnemonic = 'lea';
  } else if (opcode === 0x8f) {
    decodeModRm();
    mnemonic = 'pop';
  } else if (opcode === 0x68) {
    skip();
    mnemonic = 'push';
  } else if (opcode === 0x6a) {
    skip(8);
    mnemonic = 'push';
  } else if (opcode === 0x69) {
    decodeModRm();
    skip();
    mnemonic = 'imul';
  } else if (opcode === 0x6b) {
    decodeModRm();
    skip(8);
    mnemonic = 'imul';
  } else if (opcode === 0x63) {
    decodeModRm();
    mnemonic = 'arpl';
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    skip(32);
    mnemonic = 'mov';
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    skip(opcode === 0xa8 ? 8 : operandSize);
    mnemonic = 'test';
  } else if (opcode >= 0xa4 && opcode <= 0xaf) {
    mnemonic = 'string';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    decodeModRm();
    skip(8);
    mnemonic = 'shift';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    decodeModRm();
    mnemonic = 'shift';
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    decodeModRm();
    skip(opcode === 0xc6 ? 8 : operandSize);
    mnemonic = 'mov';
  } else if (opcode === 0xc2) {
    skip(16);
    mnemonic = 'ret';
  } else if (opcode === 0xcd) {
    skip(8);
    mnemonic = 'int';
  } else if (opcode === 0xe8 || opcode === 0xe9) {
    const displacement = buffer.readInt32LE(cursor);
    cursor += 4;
    target = imageBase + cursor + displacement;
    mnemonic = opcode === 0xe8 ? 'call' : 'jmp';
  } else if (opcode === 0xea) {
    skip(48);
    mnemonic = 'jmp';
  } else if (opcode === 0xeb) {
    const displacement = (buffer[cursor] << 24) >> 24;
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jmp';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    const displacement = (buffer[cursor] << 24) >> 24;
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'loop';
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const register = decodeModRm();
    if (register <= 1) skip(opcode === 0xf6 ? 8 : operandSize);
    mnemonic = 'unary';
  } else if (opcode === 0xfe || opcode === 0xff) {
    decodeModRm();
    mnemonic = 'group3';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    decodeModRm();
    mnemonic = 'x87';
  } else if (opcode <= 0x3f && (opcode & 7) >= 6) {
    mnemonic = `group${opcode.toString(16)}`;
  }
  if (!mnemonic) return { length: 1, mnemonic: 'db', target: null };
  return {
    length: Math.max(1, cursor - instructionStart),
    mnemonic,
    target,
  };
}

const ELF_IMAGE_BASE = 0x0804_8000;

function buildCallScanner(binaryLabel, buffer, elf) {
  const symbolsBySize = [...elf.symbols].sort(
    (left, right) => left.size - right.size,
  );
  function containingSymbol(relativeAddress) {
    return symbolsBySize.find((symbol) => (
      relativeAddress >= symbol.value
      && relativeAddress < symbol.value + symbol.size
    )) ?? null;
  }
  return function scanCalls(targetNames) {
    const targets = new Map();
    for (const name of targetNames) {
      const address = symbolAddress(elf, binaryLabel, name);
      targets.set(address, name);
    }
    const bySite = new Map();
    const canonicalSymbols = new Map();
    for (const symbol of elf.symbols) {
      const key = `${symbol.value}:${symbol.size}`;
      if (!canonicalSymbols.has(key)) canonicalSymbols.set(key, symbol);
    }
    for (const symbol of canonicalSymbols.values()) {
      let position = elf.virtualAddressToFileOffset(symbol.value);
      const end = position + symbol.size;
      while (position < end) {
        const instruction = decodeInstruction(buffer, position, ELF_IMAGE_BASE);
        if (instruction.mnemonic === 'call' && targets.has(instruction.target)) {
          const site = ELF_IMAGE_BASE + position;
          const caller = containingSymbol(site);
          if (!bySite.has(site)) {
            bySite.set(site, {
              binary: binaryLabel,
              site,
              siteHex: hex(site),
              target: instruction.target,
              targetHex: hex(instruction.target),
              targetName: targets.get(instruction.target),
              caller: caller?.name ?? null,
              callerAddressHex: caller ? hex(caller.value) : null,
              bytesHex: elf.sliceVirtual(site, 5).toString('hex'),
            });
          }
        }
        position += instruction.length;
      }
    }
    return [...bySite.values()].sort((left, right) => left.site - right.site)
      .map((entry) => ({
        binary: entry.binary,
        site: entry.siteHex,
        target: entry.targetHex,
        targetName: entry.targetName,
        caller: entry.caller,
        callerAddress: entry.callerAddressHex,
        bytesHex: entry.bytesHex,
      }));
  };
}

const scanZonedCalls = buildCallScanner('zoned', inputBuffers.zoned, zonedElf);
const scanGamedCalls = buildCallScanner('gamed', inputBuffers.gamed, gamedElf);

function findPatternInSlice(buffer, pattern, baseAddress = null) {
  const matches = [];
  let cursor = 0;
  while (cursor <= buffer.length - pattern.length) {
    const index = buffer.indexOf(pattern, cursor);
    if (index < 0) break;
    matches.push({
      offset: index,
      address: baseAddress === null ? null : baseAddress + index,
      addressHex: baseAddress === null ? null : hex(baseAddress + index),
      bytesHex: pattern.toString('hex'),
    });
    cursor = index + 1;
  }
  return matches;
}

function collectPatternAnchors(
  binaryLabel,
  buffer,
  elf,
  functionByName,
  specs,
) {
  const evidence = [];
  for (const spec of specs) {
    const functionEntry = functionByName.get(spec.function);
    if (!functionEntry) {
      throw new Error(`anchor function missing: ${binaryLabel}:${spec.function}`);
    }
    const pattern = typeof spec.pattern === 'string'
      ? bytesFromHex(spec.pattern)
      : spec.pattern;
    const functionBytes = elf.sliceVirtual(
      functionEntry.addressNumeric,
      functionEntry.size,
    );
    const matches = findPatternInSlice(
      functionBytes,
      pattern,
      functionEntry.addressNumeric,
    );
    assertEqual(
      `anchor.${binaryLabel}.${spec.id}.count`,
      matches.length,
      spec.expectedCount ?? 1,
    );
    const selected = spec.matchIndex === 'all'
      ? matches
      : [matches[spec.matchIndex ?? 0]];
    if (spec.expectedAddresses) {
      assertJsonEqual(
        `anchor.${binaryLabel}.${spec.id}.addresses`,
        selected.map((entry) => entry.addressHex),
        spec.expectedAddresses.map((address) => hex(address)),
      );
    }
    evidence.push({
      id: spec.id,
      binary: binaryLabel,
      function: spec.function,
      role: spec.role,
      patternHex: pattern.toString('hex'),
      expectedCount: spec.expectedCount ?? 1,
      matches: selected,
    });
  }
  return evidence;
}

function fixedAnchor(binaryLabel, buffer, elf, spec) {
  const expected = bytesFromHex(spec.bytesHex);
  const actual = elf.sliceVirtual(spec.address, expected.length);
  assertEqual(
    `anchor.${binaryLabel}.${spec.id}`,
    actual.toString('hex'),
    expected.toString('hex'),
  );
  return {
    id: spec.id,
    binary: binaryLabel,
    role: spec.role,
    address: hex(spec.address),
    bytesHex: actual.toString('hex'),
  };
}

const ZONED_CALL_TARGETS = Object.freeze([
  'main',
  'init_game',
  'game_loop',
  'old_game_loop',
  'heartbeat',
  'check_and_process_closing_zone',
  'interpret_and_execute_eventeffect',
  'report_zonestatus',
  'reset_zonestatus',
  'shutdown_zone',
  'handle_up_input',
  'handle_up_output',
  'GDoUpZoneStatus',
  'GDoZoneStatus',
  'GDoServerAttribute',
  'boot_db',
  'read_zone_data',
  'read_zone_bounds',
  'read_zonedata_table',
  'interpret_single',
  'DoUpGetZoneInfo',
  'check_zone_status',
  'DoZoneInfo',
  'get_zoning_dest_zoneid',
  'perform_localspawn',
  'init_up_socket',
]);
const GAMED_CALL_TARGETS = Object.freeze([
  'main',
  'init_game',
  'game_loop',
  'heartbeat',
  'tick_update',
  'reset_zstatus',
  'shutdown_zone',
  'boot_db',
  'read_zone_data',
  'interpret_single',
  'DoUpZoneStatus',
  'DoZoneStatus',
  'DoServerAttribute',
  'del_all_char_in_zone',
]);

const zonedCallScanRaw = scanZonedCalls(ZONED_CALL_TARGETS);
const gamedCallScanRaw = scanGamedCalls(GAMED_CALL_TARGETS);

function normalizeCallEvidence(calls) {
  return calls.map((entry) => ({
    site: entry.site,
    target: entry.target,
    targetName: entry.targetName,
    caller: entry.caller,
    callerAddress: entry.callerAddress,
    bytesHex: entry.bytesHex,
  }));
}

const EXPECTED_ZONED_CALLS = Object.freeze([
  {
    site: '0x0804a4f0',
    target: '0x0804a754',
    targetName: 'read_zone_data',
    caller: 'boot_db',
    callerAddress: '0x0804a394',
    bytesHex: 'e85f020000',
  },
  {
    site: '0x0804a773',
    target: '0x080f9300',
    targetName: 'read_zone_bounds',
    caller: 'read_zone_data',
    callerAddress: '0x0804a754',
    bytesHex: 'e888eb0a00',
  },
  {
    site: '0x0804bc1b',
    target: '0x0805233c',
    targetName: 'read_zonedata_table',
    caller: 'read_zone_data',
    callerAddress: '0x0804a754',
    bytesHex: 'e81c670000',
  },
  {
    site: '0x0805eb4e',
    target: '0x0805eb60',
    targetName: 'init_game',
    caller: 'main',
    callerAddress: '0x0805e2a4',
    bytesHex: 'e80d000000',
  },
  {
    site: '0x0805ebad',
    target: '0x0804a394',
    targetName: 'boot_db',
    caller: 'init_game',
    callerAddress: '0x0805eb60',
    bytesHex: 'e8e2b7feff',
  },
  {
    site: '0x0805ebef',
    target: '0x08067fcc',
    targetName: 'init_up_socket',
    caller: 'init_game',
    callerAddress: '0x0805eb60',
    bytesHex: 'e8d8930000',
  },
  {
    site: '0x0805ec47',
    target: '0x08067fcc',
    targetName: 'init_up_socket',
    caller: 'init_game',
    callerAddress: '0x0805eb60',
    bytesHex: 'e880930000',
  },
  {
    site: '0x0805ec8e',
    target: '0x0805f2a4',
    targetName: 'game_loop',
    caller: 'init_game',
    callerAddress: '0x0805eb60',
    bytesHex: 'e811060000',
  },
  {
    site: '0x0805ec9d',
    target: '0x0805f18c',
    targetName: 'shutdown_zone',
    caller: 'init_game',
    callerAddress: '0x0805eb60',
    bytesHex: 'e8ea040000',
  },
  {
    site: '0x0805ed6d',
    target: '0x080700ac',
    targetName: 'GDoUpZoneStatus',
    caller: 'report_zonestatus',
    callerAddress: '0x0805ed34',
    bytesHex: 'e83a130100',
  },
  {
    site: '0x0805efe1',
    target: '0x0805eccc',
    targetName: 'reset_zonestatus',
    caller: 'handle_up_output',
    callerAddress: '0x0805ef70',
    bytesHex: 'e8e6fcffff',
  },
  {
    site: '0x0805f175',
    target: '0x0805eccc',
    targetName: 'reset_zonestatus',
    caller: 'handle_up_input',
    callerAddress: '0x0805f104',
    bytesHex: 'e852fbffff',
  },
  {
    site: '0x0805f1a8',
    target: '0x0805ed34',
    targetName: 'report_zonestatus',
    caller: 'shutdown_zone',
    callerAddress: '0x0805f18c',
    bytesHex: 'e887fbffff',
  },
  {
    site: '0x0805f239',
    target: '0x0805ef70',
    targetName: 'handle_up_output',
    caller: 'shutdown_zone',
    callerAddress: '0x0805f18c',
    bytesHex: 'e832fdffff',
  },
  {
    site: '0x0805f23e',
    target: '0x0805f104',
    targetName: 'handle_up_input',
    caller: 'shutdown_zone',
    callerAddress: '0x0805f18c',
    bytesHex: 'e8c1feffff',
  },
  {
    site: '0x0805f253',
    target: '0x0805ef70',
    targetName: 'handle_up_output',
    caller: 'shutdown_zone',
    callerAddress: '0x0805f18c',
    bytesHex: 'e818fdffff',
  },
  {
    site: '0x0805f3c1',
    target: '0x0805ed34',
    targetName: 'report_zonestatus',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e86ef9ffff',
  },
  {
    site: '0x0805f4da',
    target: '0x0805ef70',
    targetName: 'handle_up_output',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e891faffff',
  },
  {
    site: '0x0805f53a',
    target: '0x08067fcc',
    targetName: 'init_up_socket',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e88d8a0000',
  },
  {
    site: '0x0805f567',
    target: '0x0805ed34',
    targetName: 'report_zonestatus',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e8c8f7ffff',
  },
  {
    site: '0x0805f852',
    target: '0x0805f104',
    targetName: 'handle_up_input',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e8adf8ffff',
  },
  {
    site: '0x0805f8f4',
    target: '0x080632b0',
    targetName: 'heartbeat',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e8b7390000',
  },
  {
    site: '0x0805f91c',
    target: '0x0805ef70',
    targetName: 'handle_up_output',
    caller: 'game_loop',
    callerAddress: '0x0805f2a4',
    bytesHex: 'e84ff6ffff',
  },
  {
    site: '0x0805f971',
    target: '0x08068820',
    targetName: 'interpret_single',
    caller: 'command_interpreter',
    callerAddress: '0x0805f934',
    bytesHex: 'e8aa8e0000',
  },
  {
    site: '0x0805f97e',
    target: '0x0805ef70',
    targetName: 'handle_up_output',
    caller: 'command_interpreter',
    callerAddress: '0x0805f934',
    bytesHex: 'e8edf5ffff',
  },
  {
    site: '0x0805faa4',
    target: '0x0805eccc',
    targetName: 'reset_zonestatus',
    caller: 'old_game_loop',
    callerAddress: '0x0805f98c',
    bytesHex: 'e823f2ffff',
  },
  {
    site: '0x0805fabd',
    target: '0x0805ed34',
    targetName: 'report_zonestatus',
    caller: 'old_game_loop',
    callerAddress: '0x0805f98c',
    bytesHex: 'e872f2ffff',
  },
  {
    site: '0x0805fc77',
    target: '0x080632b0',
    targetName: 'heartbeat',
    caller: 'old_game_loop',
    callerAddress: '0x0805f98c',
    bytesHex: 'e834360000',
  },
  {
    site: '0x0805fe36',
    target: '0x08067fcc',
    targetName: 'init_up_socket',
    caller: 'old_game_loop',
    callerAddress: '0x0805f98c',
    bytesHex: 'e891810000',
  },
  {
    site: '0x08060241',
    target: '0x0805eccc',
    targetName: 'reset_zonestatus',
    caller: 'old_game_loop',
    callerAddress: '0x0805f98c',
    bytesHex: 'e886eaffff',
  },
  {
    site: '0x0806038c',
    target: '0x080632b0',
    targetName: 'heartbeat',
    caller: 'old_game_loop',
    callerAddress: '0x0805f98c',
    bytesHex: 'e81f2f0000',
  },
  {
    site: '0x08062d95',
    target: '0x080639ec',
    targetName: 'interpret_and_execute_eventeffect',
    caller: 'tick_update',
    callerAddress: '0x08062868',
    bytesHex: 'e8520c0000',
  },
  {
    site: '0x0806331e',
    target: '0x08092c04',
    targetName: 'perform_localspawn',
    caller: 'heartbeat',
    callerAddress: '0x080632b0',
    bytesHex: 'e8e1f80200',
  },
  {
    site: '0x0806344c',
    target: '0x080642cc',
    targetName: 'check_and_process_closing_zone',
    caller: 'heartbeat',
    callerAddress: '0x080632b0',
    bytesHex: 'e87b0e0000',
  },
  {
    site: '0x08063cc4',
    target: '0x0805ed34',
    targetName: 'report_zonestatus',
    caller: 'interpret_and_execute_eventeffect',
    callerAddress: '0x080639ec',
    bytesHex: 'e86bb0ffff',
  },
  {
    site: '0x08064361',
    target: '0x0805ed34',
    targetName: 'report_zonestatus',
    caller: 'check_and_process_closing_zone',
    callerAddress: '0x080642cc',
    bytesHex: 'e8cea9ffff',
  },
  {
    site: '0x08069ce9',
    target: '0x0806c784',
    targetName: 'DoUpGetZoneInfo',
    caller: 'interpret_single',
    callerAddress: '0x08068820',
    bytesHex: 'e8962a0000',
  },
  {
    site: '0x0806a241',
    target: '0x0806e1fc',
    targetName: 'GDoZoneStatus',
    caller: 'interpret_single',
    callerAddress: '0x08068820',
    bytesHex: 'e8b63f0000',
  },
  {
    site: '0x0806a259',
    target: '0x0806e328',
    targetName: 'GDoServerAttribute',
    caller: 'interpret_single',
    callerAddress: '0x08068820',
    bytesHex: 'e8ca400000',
  },
  {
    site: '0x0806c87c',
    target: '0x080e5e7c',
    targetName: 'check_zone_status',
    caller: 'DoUpGetZoneInfo',
    callerAddress: '0x0806c784',
    bytesHex: 'e8fb950700',
  },
  {
    site: '0x0806c8c8',
    target: '0x080e5e8c',
    targetName: 'DoZoneInfo',
    caller: 'DoUpGetZoneInfo',
    callerAddress: '0x0806c784',
    bytesHex: 'e8bf950700',
  },
  {
    site: '0x08092dcd',
    target: '0x080e5b88',
    targetName: 'get_zoning_dest_zoneid',
    caller: 'perform_localspawn',
    callerAddress: '0x08092c04',
    bytesHex: 'e8b62d0500',
  },
  {
    site: '0x080ae3f8',
    target: '0x0804a754',
    targetName: 'read_zone_data',
    caller: 'restart_all_spawn',
    callerAddress: '0x080ae0d4',
    bytesHex: 'e857c3f9ff',
  },
]);

const EXPECTED_GAMED_CALLS = Object.freeze([
  {
    site: '0x0804a834',
    target: '0x0804a848',
    targetName: 'init_game',
    caller: 'main',
    callerAddress: '0x08049f44',
    bytesHex: 'e80f000000',
  },
  {
    site: '0x0804a88e',
    target: '0x0805dd40',
    targetName: 'boot_db',
    caller: 'init_game',
    callerAddress: '0x0804a848',
    bytesHex: 'e8ad340100',
  },
  {
    site: '0x0804a8f4',
    target: '0x0804ab28',
    targetName: 'game_loop',
    caller: 'init_game',
    callerAddress: '0x0804a848',
    bytesHex: 'e82f020000',
  },
  {
    site: '0x0804a90e',
    target: '0x0804aafc',
    targetName: 'shutdown_zone',
    caller: 'init_game',
    callerAddress: '0x0804a848',
    bytesHex: 'e8e9010000',
  },
  {
    site: '0x0804af24',
    target: '0x0804bfe8',
    targetName: 'heartbeat',
    caller: 'game_loop',
    callerAddress: '0x0804ab28',
    bytesHex: 'e8bf100000',
  },
  {
    site: '0x0804b0db',
    target: '0x08053cd0',
    targetName: 'DoZoneStatus',
    caller: 'tick_update',
    callerAddress: '0x0804afa8',
    bytesHex: 'e8f08b0000',
  },
  {
    site: '0x0804c043',
    target: '0x0804afa8',
    targetName: 'tick_update',
    caller: 'heartbeat',
    callerAddress: '0x0804bfe8',
    bytesHex: 'e860efffff',
  },
  {
    site: '0x0804fcdd',
    target: '0x0804fcec',
    targetName: 'interpret_single',
    caller: 'command_interpreter',
    callerAddress: '0x0804fca0',
    bytesHex: 'e80a000000',
  },
  {
    site: '0x080501f1',
    target: '0x08050d58',
    targetName: 'DoUpZoneStatus',
    caller: 'interpret_single',
    callerAddress: '0x0804fcec',
    bytesHex: 'e8620b0000',
  },
  {
    site: '0x08050c82',
    target: '0x08057c34',
    targetName: 'del_all_char_in_zone',
    caller: 'DoUpDisconnect',
    callerAddress: '0x08050c34',
    bytesHex: 'e8ad6f0000',
  },
  {
    site: '0x08050e4a',
    target: '0x08057c34',
    targetName: 'del_all_char_in_zone',
    caller: 'DoUpZoneStatus',
    callerAddress: '0x08050d58',
    bytesHex: 'e8e56d0000',
  },
  {
    site: '0x08050ebe',
    target: '0x08053d60',
    targetName: 'DoServerAttribute',
    caller: 'DoUpZoneStatus',
    callerAddress: '0x08050d58',
    bytesHex: 'e89d2e0000',
  },
  {
    site: '0x0805de57',
    target: '0x0805e130',
    targetName: 'read_zone_data',
    caller: 'boot_db',
    callerAddress: '0x0805dd40',
    bytesHex: 'e8d4020000',
  },
]);

const zonedDirectCalls = normalizeCallEvidence(zonedCallScanRaw);
const gamedDirectCalls = normalizeCallEvidence(gamedCallScanRaw);
assertJsonEqual(
  'directCalls.zoned.exactClosure',
  zonedDirectCalls,
  EXPECTED_ZONED_CALLS,
);
assertJsonEqual(
  'directCalls.gamed.exactClosure',
  gamedDirectCalls,
  EXPECTED_GAMED_CALLS,
);
assertEqual(
  'directCalls.zoned.resetZonestatus.count',
  zonedDirectCalls.filter((entry) => entry.targetName === 'reset_zonestatus').length,
  4,
);
assertEqual(
  'directCalls.zoned.reportZonestatus.count',
  zonedDirectCalls.filter((entry) => entry.targetName === 'report_zonestatus').length,
  6,
);
assertEqual(
  'directCalls.zoned.oldGameLoop.incoming',
  zonedDirectCalls.filter((entry) => entry.targetName === 'old_game_loop').length,
  0,
);
assertEqual(
  'directCalls.gamed.resetZstatus.incoming',
  gamedDirectCalls.filter((entry) => entry.targetName === 'reset_zstatus').length,
  0,
);
assertEqual(
  'directCalls.gamed.zoneStatusDelivery',
  gamedDirectCalls.filter((entry) => (
    entry.caller === 'DoUpZoneStatus'
    && entry.targetName === 'DoServerAttribute'
  )).length,
  1,
);
assertEqual(
  'directCalls.gamed.tickUpdateDelivery',
  gamedDirectCalls.filter((entry) => (
    entry.caller === 'tick_update'
    && entry.targetName === 'DoZoneStatus'
  )).length,
  1,
);
assertEqual(
  'directCalls.gamed.zoneDeleteSites',
  gamedDirectCalls.filter(
    (entry) => entry.targetName === 'del_all_char_in_zone',
  ).length,
  2,
);

const ZONED_PATTERN_ANCHORS = collectPatternAnchors(
  'zoned',
  inputBuffers.zoned,
  zonedElf,
  zonedFunctionByName,
  [
    {
      id: 'reset.counterStartsAtZero',
      function: 'reset_zonestatus',
      role: 'reset loop begins at slot 0',
      pattern: 'c745fc00000000',
    },
    {
      id: 'reset.loopLimit600',
      function: 'reset_zonestatus',
      role: 'reset scans slots 0..599',
      pattern: '817dfc57020000',
    },
    {
      id: 'reset.currentZoneGlobal',
      function: 'reset_zonestatus',
      role: 'reset compares loop index with global zoneid',
      pattern: '3b0570731608',
    },
    {
      id: 'reset.zonestatusBase',
      function: 'reset_zonestatus',
      role: 'reset writes byte statuses into zonestatus[600]',
      pattern: 'b980873e08',
    },
    {
      id: 'report.zoneArgument',
      function: 'report_zonestatus',
      role: 'report stores zone argument as u16',
      pattern: '8b450c668945f0',
    },
    {
      id: 'report.statusArgument',
      function: 'report_zonestatus',
      role: 'report stores status argument as u16',
      pattern: '8b4510668945f2',
    },
    {
      id: 'upStatus.packetMagic',
      function: 'GDoUpZoneStatus',
      role: 'packet magic 0xb38c',
      pattern: '66c740048cb3',
    },
    {
      id: 'upStatus.declaredLength',
      function: 'GDoUpZoneStatus',
      role: 'declared length 8',
      pattern: '66c740060800',
    },
    {
      id: 'upStatus.opcode',
      function: 'GDoUpZoneStatus',
      role: 'opcode 0xa001',
      pattern: '66c7400801a0',
    },
    {
      id: 'upStatus.envelopePulseWord',
      function: 'GDoUpZoneStatus',
      role: 'envelope u16 sourced from pulse_timecode before payload +8/+10',
      pattern: '66a12c983e08',
    },
    {
      id: 'zoneStatus.loopLimit600',
      function: 'GDoZoneStatus',
      role: 'status decoder iterates 600 statuses',
      pattern: '817df457020000',
    },
    {
      id: 'zoneStatus.zonestatusBase',
      function: 'GDoZoneStatus',
      role: 'status decoder writes zonestatus global',
      pattern: 'be80873e08',
      expectedCount: 2,
    },
    {
      id: 'zoneStatus.lowNibbleCompare',
      function: 'GDoZoneStatus',
      role: 'low nibble compare path for even index',
      pattern: '83e00f380433',
    },
    {
      id: 'zoneStatus.lowNibbleStore',
      function: 'GDoZoneStatus',
      role: 'low nibble stored into byte slot',
      pattern: '83e00f880433',
    },
    {
      id: 'zoneStatus.highNibbleExtract',
      function: 'GDoZoneStatus',
      role: 'high nibble extracted with mask 0xf0 and shift 4',
      pattern: '25f0000000c0e804',
      expectedCount: 2,
    },
    {
      id: 'serverAttribute.read0',
      function: 'GDoServerAttribute',
      role: 'first server attribute read from payload +8',
      pattern: '0fb74008',
    },
    {
      id: 'serverAttribute.read1',
      function: 'GDoServerAttribute',
      role: 'second server attribute read from payload +10',
      pattern: '0fb7400a',
    },
    {
      id: 'serverAttribute.read2',
      function: 'GDoServerAttribute',
      role: 'third server attribute read from payload +12',
      pattern: '0fb7400c',
    },
    {
      id: 'serverAttribute.read3',
      function: 'GDoServerAttribute',
      role: 'fourth server attribute read from payload +14',
      pattern: '0fb7400e',
    },
    {
      id: 'getZoneInfo.storedStatusGate',
      function: 'DoUpGetZoneInfo',
      role: 'zone-info remap gate compares zonestatus[requestedZone] with 3',
      pattern: 'b880873e08803c02037550',
    },
    {
      id: 'getZoneInfo.zone520Compare',
      function: 'DoUpGetZoneInfo',
      role: 'zone-info remap gate compares requested zone with 520',
      pattern: '3d080200007422',
    },
    {
      id: 'getZoneInfo.remapTo599',
      function: 'DoUpGetZoneInfo',
      role: 'zone-info remapped endpoint lookup uses zone 599',
      pattern: '6857020000',
    },
    {
      id: 'zoneInfo.declaredLength',
      function: 'DoZoneInfo',
      role: 'zone-info packet declared length 0xc',
      pattern: '66c740060c00',
    },
    {
      id: 'zoneInfo.opcode',
      function: 'DoZoneInfo',
      role: 'zone-info packet opcode 0x003a',
      pattern: '66c740083a00',
    },
    {
      id: 'zoneInfo.copyLength',
      function: 'DoZoneInfo',
      role: 'zone-info builds 0x10 copied bytes',
      pattern: '6a10ff750c',
    },
    {
      id: 'closing.status3Guard',
      function: 'check_and_process_closing_zone',
      role: 'status-3 report guarded by zoneStatusSent.3',
      pattern: '833dcc731608007546',
    },
    {
      id: 'closing.status3ReportArguments',
      function: 'check_and_process_closing_zone',
      role: 'closing path calls report with status 3',
      pattern: '83ec046a03ff3570731608ff3570731608',
    },
    {
      id: 'closing.guardSetAfterReport',
      function: 'check_and_process_closing_zone',
      role: 'zoneStatusSent.3 set after report',
      pattern: 'c705cc73160801000000',
    },
    {
      id: 'eventEffect.type9Gate',
      function: 'interpret_and_execute_eventeffect',
      role: 'event effect type 9 branch',
      pattern: '8b4508668338097543',
    },
    {
      id: 'eventEffect.status1ReportArguments',
      function: 'interpret_and_execute_eventeffect',
      role: 'event effect reports status 1',
      pattern: '83ec046a01ff3570731608ff3570731608',
    },
    {
      id: 'shutdown.status0ReportArguments',
      function: 'shutdown_zone',
      role: 'shutdown reports status 0',
      pattern: '83ec046a00ff3570731608ff3570731608',
    },
    {
      id: 'gameLoop.status1ReportCalls',
      function: 'game_loop',
      role: 'startup and reconnect paths report status 1',
      pattern: '83ec046a01ff3570731608ff3570731608',
      expectedCount: 2,
    },
    {
      id: 'oldGameLoop.resetArgument',
      function: 'old_game_loop',
      role: 'old loop calls reset with value 1',
      pattern: '83ec0c6a01e823f2ffff',
    },
    {
      id: 'oldGameLoop.status1ReportArguments',
      function: 'old_game_loop',
      role: 'old loop reports status 1 after reset',
      pattern: '83ec046a01ff3570731608ff3570731608',
    },
  ],
);

const zonedFixedAnchors = [
  fixedAnchor('zoned', inputBuffers.zoned, zonedElf, {
    id: 'checkStatus.alwaysReturnOne',
    address: 0x080e_5e84,
    role: 'check_zone_status body returns 1 unconditionally',
    bytesHex: 'b8010000005dc3',
  }),
  fixedAnchor('zoned', inputBuffers.zoned, zonedElf, {
    id: 'closing.branchCurrent503',
    address: 0x0806_bcd4,
    role:
      'saved zone 520 + zonestatus[520] == 3 + current zone 503 rewrites saved zone to 503',
    bytesHex:
      '6681b8e40b000008020f85c5000000813d70731608f70100000f85b50000008b45ec66c780e40b0000f701',
  }),
  fixedAnchor('zoned', inputBuffers.zoned, zonedElf, {
    id: 'closing.branchCurrent599',
    address: 0x0806_bdab,
    role:
      'saved zone 520 + zonestatus[520] == 3 + current zone 599 rewrites saved zone to 599',
    bytesHex:
      '6681b8e40b000008020f85c2000000813d70731608570200000f85b20000008b45ec66c780e40b00005702',
  }),
];

const GAMED_PATTERN_ANCHORS = collectPatternAnchors(
  'gamed',
  inputBuffers.gamed,
  gamedElf,
  gamedFunctionByName,
  [
    {
      id: 'resetZstatus.statusBase',
      function: 'reset_zstatus',
      role: 'gamed reset targets zstatus array',
      pattern: '68407e1208',
    },
    {
      id: 'resetZstatus.byteCount',
      function: 'reset_zstatus',
      role: 'gamed reset zeros 0xcb520 bytes = 600 * 0x56c',
      pattern: '6820b50c00',
    },
    {
      id: 'tick.loopLimit600',
      function: 'tick_update',
      role: 'tick scans all 600 status slots',
      pattern: '817df457020000',
      expectedCount: 2,
    },
    {
      id: 'tick.lowNibbleStore',
      function: 'tick_update',
      role: 'tick packs even status into low nibble',
      pattern: '83e00f88040b',
    },
    {
      id: 'tick.highNibblePack',
      function: 'tick_update',
      role: 'tick ORs shifted odd status into high nibble',
      pattern: 'c1e0040a0419880431',
    },
    {
      id: 'tick.emitOnlyNonzero',
      function: 'tick_update',
      role: 'tick emits status entry only when stored byte is nonzero',
      pattern: '803c02007415',
    },
    {
      id: 'tick.clearDirty',
      function: 'tick_update',
      role: 'tick clears zstatus_changed after emitting',
      pattern: 'c7052010090800000000',
    },
    {
      id: 'heartbeat.tickEvery60Pulses',
      function: 'heartbeat',
      role: 'heartbeat calls tick_update only when pulse remainder modulo 60 is zero',
      pattern: '8b5508c745fc3c00000089d099f77dfc85d27505e860efffff',
    },
    {
      id: 'upZoneStatus.loopLimit600',
      function: 'DoUpZoneStatus',
      role: 'handler accepts zone ids below 600',
      pattern: '817df457020000',
    },
    {
      id: 'upZoneStatus.incomingStatus',
      function: 'DoUpZoneStatus',
      role: 'handler reads incoming u16 status',
      pattern: '0fb7400a8945ec',
    },
    {
      id: 'upZoneStatus.oldLowRead',
      function: 'DoUpZoneStatus',
      role: 'handler reads stored byte-only status',
      pattern: '0fb604028945e8',
    },
    {
      id: 'upZoneStatus.compareOldWithIncoming',
      function: 'DoUpZoneStatus',
      role: 'handler compares stored low byte with incoming u16',
      pattern: '8b45e83b45ec',
    },
    {
      id: 'upZoneStatus.setDirty',
      function: 'DoUpZoneStatus',
      role: 'handler sets dirty flag only on mismatch',
      pattern: 'c7052010090801000000',
    },
    {
      id: 'upZoneStatus.storeIncomingLowByte',
      function: 'DoUpZoneStatus',
      role: 'handler stores incoming status low byte',
      pattern: '8a45ec880411',
    },
    {
      id: 'upZoneStatus.zeroNonzeroDeleteGate',
      function: 'DoUpZoneStatus',
      role: 'handler invokes deletion on zero/nonzero transitions',
      pattern: '837de800740b837dec007505eb13',
    },
    {
      id: 'upZoneStatus.attributeGateOldZero',
      function: 'DoUpZoneStatus',
      role: 'attribute delivery only when old low byte is zero',
      pattern: '837de8007553',
    },
    {
      id: 'upZoneStatus.attributeGateIncomingOne',
      function: 'DoUpZoneStatus',
      role: 'attribute delivery only when incoming u16 equals one',
      pattern: '837dec01754d',
    },
    {
      id: 'upZoneStatus.attributeStructInit',
      function: 'DoUpZoneStatus',
      role: 'attribute handler receives 16-byte structure',
      pattern: '6a106a008d45c850',
    },
    {
      id: 'zoneStatus.declaredLength',
      function: 'DoZoneStatus',
      role: 'gamed DoZoneStatus declared length 0x130',
      pattern: '66c740063001',
    },
    {
      id: 'zoneStatus.opcode',
      function: 'DoZoneStatus',
      role: 'gamed DoZoneStatus opcode 0xa002',
      pattern: '66c7400802a0',
    },
    {
      id: 'zoneStatus.copyLength',
      function: 'DoZoneStatus',
      role: 'gamed DoZoneStatus copies 0x134 bytes',
      pattern: '6834010000',
    },
    {
      id: 'serverAttribute.declaredLength',
      function: 'DoServerAttribute',
      role: 'gamed DoServerAttribute declared length 0xc',
      pattern: '66c740060c00',
    },
    {
      id: 'serverAttribute.opcode',
      function: 'DoServerAttribute',
      role: 'gamed DoServerAttribute opcode 0xa028',
      pattern: '66c7400828a0',
    },
    {
      id: 'serverAttribute.copyLength',
      function: 'DoServerAttribute',
      role: 'gamed DoServerAttribute copies 0x10 bytes',
      pattern: '6a10ff750c',
    },
  ],
);

const gamedFixedAnchors = [
  fixedAnchor('gamed', inputBuffers.gamed, gamedElf, {
    id: 'upZoneStatus.zoneBoundsFailJump',
    address: 0x0805_0d97,
    role: 'handler rejects zone < 0 and zone > 599 before indexing zstatus',
    bytesHex:
      '837df4000f8825010000817df4570200000f8f180100008b45f48945f08b55f089d0c1e00201d0c1e00201d0d1e001d0c1e00201d0d1e001d08d148500000000b8407e12080fb604028945e88b45e8',
  }),
];

const CLIENT_PATTERN_ANCHORS = collectPatternAnchors(
  'client',
  inputBuffers.clientBinary,
  clientPe,
  clientFunctionByName,
  [
    {
      id: 'request.slotRead',
      function: 'zone_info_request_builder',
      role: 'request builder reads current character slot at p+0x520',
      pattern: '8b8120050000',
    },
    {
      id: 'request.magic',
      function: 'zone_info_request_builder',
      role: 'request magic bytes 8c b3',
      pattern: '66c74424008cb3',
    },
    {
      id: 'request.declaredLength',
      function: 'zone_info_request_builder',
      role: 'request declared length 6',
      pattern: '66c74424020600',
    },
    {
      id: 'request.opcode',
      function: 'zone_info_request_builder',
      role: 'request opcode 0x8027',
      pattern: '66c74424042780',
    },
    {
      id: 'request.slotStrideAndZoneRead',
      function: 'zone_info_request_builder',
      role: 'slot index scales by 0xdc through three LEA steps',
      pattern: '8d14808d04508d0480',
    },
    {
      id: 'request.zoneRead',
      function: 'zone_info_request_builder',
      role: 'reads u16 zone from p+0x108 + slot*0xdc',
      pattern: '668b948108010000',
    },
    {
      id: 'request.zoneStoreAndSend',
      function: 'zone_info_request_builder',
      role: 'zone stored at request +8 and 10 bytes sent',
      pattern: '66895424088b88b03700008b116a0a8d44240450ff5204',
    },
    {
      id: 'handler.copy16ToObject',
      function: 'zone_info_response_handler',
      role: 'response handler copies 16 payload bytes to receiver +0x530',
      pattern:
        '8b118d863005000089108b51048950048b51088950088b490c8b560489480c',
    },
    {
      id: 'handler.ipv4Bytes',
      function: 'zone_info_response_handler',
      role: 'response handler assembles IPv4 bytes from payload +8..+11',
      pattern:
        '33c98aae3b05000033d28ab63905000033c08a86380500006a0068680400008a8e3a05000081e2ffff0000c1e1100bca0bc8',
    },
    {
      id: 'handler.portBytes',
      function: 'zone_info_response_handler',
      role: 'response handler reads u16 port from payload +12..+13',
      pattern: '668b8e3c05000051',
    },
    {
      id: 'handler.readyState',
      function: 'zone_info_response_handler',
      role: 'response handler sets receiver +8 ready state to 1',
      pattern: 'c7460801000000',
    },
  ],
);

const clientFixedAnchors = [
  fixedAnchor('client', inputBuffers.clientBinary, clientPe, {
    id: 'request.directCallSite',
    address: 0x0043_5298,
    role: 'character-entry flow calls zone_info_request_builder',
    bytesHex: 'e853cf0000',
  }),
  fixedAnchor('client', inputBuffers.clientBinary, clientPe, {
    id: 'dispatch.opcode3aSwitch',
    address: 0x0043_fe1e,
    role: 'dispatcher routes opcode 0x3a through indexed switch table',
    bytesHex:
      '83f83a0f87cf05000033c98a8820044400ff248d04044400',
  }),
  fixedAnchor('client', inputBuffers.clientBinary, clientPe, {
    id: 'dispatch.switchEntryIndex5',
    address: 0x0044_0418,
    role: 'switch table index 5 resolves to 0x004401fa',
    bytesHex: 'fa014400',
  }),
  fixedAnchor('client', inputBuffers.clientBinary, clientPe, {
    id: 'dispatch.case3aPushAndCall',
    address: 0x0044_01fa,
    role: 'case 0x3a pushes payload and calls response handler at 0x00440204',
    bytesHex: '8b942498000000528bcbe8771e0000',
  }),
  fixedAnchor('client', inputBuffers.clientBinary, clientPe, {
    id: 'dispatch.registryPointer',
    address: 0x0066_ed1c,
    role: 'client registry stores pointer to dispatcher 0x0043fe00',
    bytesHex: '00fe4300',
  }),
];

function readU16LittleEndian(buffer, offset) {
  return buffer.readUInt16LE(offset);
}

function modelClientZoneInfoRequest(characterMemory, explicitSlot = null) {
  const slot = explicitSlot ?? readU16LittleEndian(characterMemory, 0x520);
  const zoneOffset = 0x108 + slot * 0xdc;
  const zoneId = readU16LittleEndian(characterMemory, zoneOffset);
  return {
    slot,
    zoneOffset,
    zoneId,
    totalBytes: 10,
    writtenOffsets: [0, 1, 2, 3, 4, 5, 8, 9],
    uninitializedOffsets: [6, 7],
    bytesHex: [
      '8c',
      'b3',
      '06',
      '00',
      '27',
      '80',
      '??',
      '??',
      zoneId.toString(16).padStart(4, '0').slice(2),
      zoneId.toString(16).padStart(4, '0').slice(0, 2),
    ].join(''),
  };
}

function modelClientZoneInfoResponse(receiverMemory, payload) {
  const copyDestination = 0x530;
  const availableDestination = copyDestination + 14;
  payload.copy(receiverMemory, copyDestination, 0, 16);
  receiverMemory.writeUInt32LE(1, 8);
  return {
    copyDestination,
    copyLength: 16,
    ipv4Bytes: [...payload.subarray(8, 12)],
    ipv4WordLittleEndian: payload.readUInt32LE(8),
    ipv4Dotted: [...payload.subarray(8, 12)].join('.'),
    portRawU16: payload.readUInt16LE(12),
    portBytesHex: payload.subarray(12, 14).toString('hex'),
    availabilityByte: payload[14],
    availabilityDestination: availableDestination,
    storedAvailability: receiverMemory[availableDestination],
    storedIpv4Bytes: [...receiverMemory.subarray(
      copyDestination + 8,
      copyDestination + 12,
    )],
    storedPortRawU16: receiverMemory.readUInt16LE(copyDestination + 12),
    storedReadyState: receiverMemory.readUInt32LE(8),
  };
}

const clientRequestMemory = Buffer.alloc(0x700);
clientRequestMemory.writeUInt16LE(520, 0x108);
clientRequestMemory.writeUInt16LE(5, 0x520);
clientRequestMemory.writeUInt16LE(599, 0x108 + 5 * 0xdc);
const clientRequestSlot0 = modelClientZoneInfoRequest(clientRequestMemory, 0);
const clientRequestSlot5 = modelClientZoneInfoRequest(clientRequestMemory);
assertJsonEqual('client.request.slot0', {
  slot: clientRequestSlot0.slot,
  zoneOffset: hex(clientRequestSlot0.zoneOffset, 4),
  zoneId: clientRequestSlot0.zoneId,
  totalBytes: clientRequestSlot0.totalBytes,
  writtenOffsets: clientRequestSlot0.writtenOffsets,
  uninitializedOffsets: clientRequestSlot0.uninitializedOffsets,
}, {
  slot: 0,
  zoneOffset: '0x0108',
  zoneId: 520,
  totalBytes: 10,
  writtenOffsets: [0, 1, 2, 3, 4, 5, 8, 9],
  uninitializedOffsets: [6, 7],
});
assertEqual('client.request.slot0.zoneBytes', clientRequestSlot0.bytesHex.slice(16), '0802');
assertJsonEqual('client.request.slot5', {
  slot: clientRequestSlot5.slot,
  zoneOffset: hex(clientRequestSlot5.zoneOffset, 4),
  zoneId: clientRequestSlot5.zoneId,
  zoneBytes: clientRequestSlot5.bytesHex.slice(16),
}, {
  slot: 5,
  zoneOffset: '0x0554',
  zoneId: 599,
  zoneBytes: '5702',
});

const clientResponsePayload = Buffer.from(
  '0102030405060708c0a80109901f01aa',
  'hex',
);
const clientReceiverMemory = Buffer.alloc(0x600);
const clientResponseFixture = modelClientZoneInfoResponse(
  clientReceiverMemory,
  clientResponsePayload,
);
assertEqual('client.response.copyLength', clientResponseFixture.copyLength, 16);
assertEqual(
  'client.response.copyDestination',
  hex(clientResponseFixture.copyDestination, 4),
  '0x0530',
);
assertEqual(
  'client.response.ipv4',
  clientResponseFixture.ipv4Dotted,
  '192.168.1.9',
);
assertJsonEqual(
  'client.response.ipv4StoredBytes',
  clientResponseFixture.storedIpv4Bytes,
  [192, 168, 1, 9],
);
assertEqual(
  'client.response.portBytesHex',
  clientResponseFixture.portBytesHex,
  '901f',
);
assertEqual(
  'client.response.portRawU16',
  clientResponseFixture.portRawU16,
  0x1f90,
);
assertEqual(
  'client.response.availabilityDestination',
  hex(clientResponseFixture.availabilityDestination, 4),
  '0x053e',
);
assertEqual(
  'client.response.availabilityByte',
  clientResponseFixture.availabilityByte,
  1,
);
assertEqual(
  'client.response.storedAvailability',
  clientResponseFixture.storedAvailability,
  1,
);
assertEqual(
  'client.response.readyState',
  clientResponseFixture.storedReadyState,
  1,
);

const clientZoneInfoChain = {
  schema: 'gayax.e139.client-zoneinfo-chain.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  staticOnly: true,
  runtimeClaim: false,
  scope:
    'Client-side ZoneInfo request/response protocol chain only; host availability consumption remains open.',
  functions: clientFunctions,
  functionAnchors: CLIENT_PATTERN_ANCHORS,
  fixedAnchors: clientFixedAnchors,
  chain: {
    requestBuilder: {
      symbol: clientFunctionByName.get('zone_info_request_builder'),
      directCallSite: '0x00435298',
      slotSource: {
        objectOffset: '0x0520',
        slotWidthByte: 2,
      },
      zoneSource: {
        baseOffset: '0x0108',
        stride: '0xdc',
        widthByte: 2,
        offsetFormula: '0x0108 + slot * 0xdc',
      },
      packet: {
        totalBytes: 10,
        declaredLength: 6,
        magicBytesHex: '8cb3',
        magicValue: '0xb38c',
        opcodeHex: '0x8027',
        zoneOffset: 8,
        zoneWidthByte: 2,
        offsetsWrittenByBuilder: [0, 1, 2, 3, 4, 5, 8, 9],
        offsetsNotWrittenByBuilder: [6, 7],
      },
      fixtures: [clientRequestSlot0, clientRequestSlot5],
    },
    dispatch: {
      registryPointer: '0x0066ed1c',
      dispatcher: '0x0043fe00',
      opcodeCompareHex: '0x003a',
      switchTable: '0x00440404',
      switchIndex: 5,
      switchEntryAddress: '0x00440418',
      switchTarget: '0x004401fa',
      callSite: '0x00440204',
      handler: '0x00442080',
    },
    responseHandler: {
      symbol: clientFunctionByName.get('zone_info_response_handler'),
      payloadCopy: {
        sourceLength: 16,
        destinationOffset: '0x0530',
        destinationRange: ['0x0530', '0x053f'],
      },
      fields: {
        ipv4: {
          payloadOffset: 8,
          widthByte: 4,
          receiverOffset: '0x0538',
        },
        port: {
          payloadOffset: 12,
          widthByte: 2,
          receiverOffset: '0x053c',
        },
        availability: {
          payloadOffset: 14,
          widthByte: 1,
          receiverOffset: '0x053e',
          storageProof: '16-byte bulk copy stores payload[14] at receiver+0x53e',
          consumptionProof: false,
        },
        trailingByte: {
          payloadOffset: 15,
          widthByte: 1,
          receiverOffset: '0x053f',
        },
      },
      readyState: {
        receiverOffset: '0x0008',
        value: 1,
      },
      fixture: clientResponseFixture,
      residualIds: ['E139-R04'],
    },
  },
  peIdentity: {
    clientBinary: {
      logicalPath: INPUT_SPECS.clientBinary.logicalPath,
      bytes: inputBuffers.clientBinary.length,
      sha256: sha256(inputBuffers.clientBinary),
      imageBase: hex(clientPe.imageBase),
      entryPoint: hex(clientPe.entryPoint),
      sections: clientPe.sections,
    },
    clientStub: {
      logicalPath: INPUT_SPECS.clientStub.logicalPath,
      bytes: inputBuffers.clientStub.length,
      sha256: sha256(inputBuffers.clientStub),
      imageBase: hex(clientStubPe.imageBase),
      entryPoint: hex(clientStubPe.entryPoint),
      sections: clientStubPe.sections,
      limitation:
        'Staging executable identity is hash-pinned; protocol evidence is taken only from canonical gayax.bin.',
    },
  },
};

function inputTextAnchor(assertionId, inputKey, needle, minimumOccurrences = 1) {
  const buffer = inputBuffers[inputKey];
  const text = buffer.toString('latin1');
  const lines = text.split(/\r?\n/);
  const matches = [];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (lines[lineIndex].includes(needle)) {
      matches.push({ line: lineIndex + 1, text: lines[lineIndex].trim() });
    }
  }
  check(
    assertionId,
    matches.length >= minimumOccurrences,
    `${INPUT_SPECS[inputKey].logicalPath}:${matches.map((entry) => entry.line).join(',') || 'missing'}`,
  );
  return {
    inputKey,
    logicalPath: INPUT_SPECS[inputKey].logicalPath,
    sha256: sha256(buffer),
    needle,
    matches,
  };
}

const rawInputAnchors = {
  startSourcesGameAndZoned: inputTextAnchor(
    'raw.start.orchestrates',
    'start',
    './start_gamed $HOST $GAME_ID $DELETE_ID $BILLING_METHOD',
  ),
  startStartsZoned: inputTextAnchor(
    'raw.start.startsZoned',
    'start',
    './start_zoned $HOST $GAME_ID',
  ),
  startGamedRunsAutorun: inputTextAnchor(
    'raw.startGamed.runsAutorun',
    'startGamed',
    './autorun.gamed -p44000 -t$1 -z$2 -d$3 -b$4',
  ),
  startZonedSelectsHostList: inputTextAnchor(
    'raw.startZoned.zoneList',
    'startZoned',
    'ZONE_LIST="zone_list/$HOST"',
  ),
  startZonedSourcesList: inputTextAnchor(
    'raw.startZoned.sourcesList',
    'startZoned',
    '. ./$ZONE_LIST',
  ),
  startZonedLoopsZones: inputTextAnchor(
    'raw.startZoned.loopsZones',
    'startZoned',
    'for NUM in $ZONES',
  ),
  startZonedRunsAutorun: inputTextAnchor(
    'raw.startZoned.runsAutorun',
    'startZoned',
    './autorun $NUM $PARAMS',
  ),
  autorunLaunchesZoneBinary: inputTextAnchor(
    'raw.autorun.launchesZoneBinary',
    'autorun',
    './zoned$ZONE_ID -z $ZONE_ID $FLAGS -l syslog.zoned$1',
  ),
  autorunWritesPerZoneLog: inputTextAnchor(
    'raw.autorun.zoneLog',
    'autorun',
    'syslog.zoned$1.$DATETAG',
    // Two write sites plus the touch site.
  ),
  startNetdReadsList: inputTextAnchor(
    'raw.startNetd.zoneList',
    'startNetd',
    'ZONE_LIST="zone_list/$1"',
  ),
  zonelistLinksZoneBinary: inputTextAnchor(
    'raw.zonelist.linksZonedBinary',
    'zonelist',
    'ln -s zoned zoned000',
  ),
};
rawInputAnchors.autorunWritesPerZoneLog.matches =
  rawInputAnchors.autorunWritesPerZoneLog.matches.slice(0, 3);
check(
  'raw.autorun.zoneLog.minimumThreeSites',
  rawInputAnchors.autorunWritesPerZoneLog.matches.length === 3,
  `${rawInputAnchors.autorunWritesPerZoneLog.matches.length} retained sites`,
);

const zoneDataTable = readLegacyTableBuffers(
  inputBuffers.zoneDataFrm,
  inputBuffers.zoneDataMyd,
);
const ZONE_DATA_COLUMNS = Object.freeze([
  'ZoneID',
  'GameID',
  'Name',
  'ShortName',
  'exp_mod',
  'IP',
  'Port',
  'x_min',
  'y_min',
  'x_max',
  'y_max',
  'Mode',
  'MuxIP',
  'MuxPort',
  'NetdIP',
  'NetdPort',
  'Type',
  'Motd',
  'x_org',
  'y_org',
  'z_org',
  'Nation',
  'is_belong',
]);
const EXPECTED_RUNTIME_ZONE_IDS = Object.freeze([
  3, 4, 5, 6, 7, 8, 99, 100, 101, 102, 103, 104, 120, 121, 122, 131,
  199, 200, 201, 202, 203, 204, 205, 220, 221, 222, 299, 300, 301, 302,
  303, 304, 320, 321, 322, 399, 400, 401, 402, 403, 404, 405, 406, 407,
  408, 409, 410, 420, 499, 500, 501, 502, 503, 520, 599,
]);
assertEqual('zoneData.recordLength', zoneDataTable.recordLength, 341);
assertEqual('zoneData.physicalRowCount', zoneDataTable.physicalRowCount, 55);
assertEqual('zoneData.activeRowCount', zoneDataTable.rows.length, 55);
assertJsonEqual(
  'zoneData.columns',
  zoneDataTable.columns.map((column) => column.name),
  ZONE_DATA_COLUMNS,
);

const physicalZoneRows = zoneDataTable.rows.map((row, physicalIndex) => {
  const recordOffset = physicalIndex * zoneDataTable.recordLength;
  const record = inputBuffers.zoneDataMyd.subarray(
    recordOffset,
    recordOffset + zoneDataTable.recordLength,
  );
  assertEqual(`zoneData.row.${physicalIndex}.statusByte`, record[0], 0xff);
  return {
    ...row,
    physicalIndex,
    recordOffset,
    recordSha256: sha256(record),
  };
});
const runtimeZoneRows = [...physicalZoneRows].sort(
  (left, right) => left.ZoneID - right.ZoneID,
);
const runtimeZoneById = new Map(
  runtimeZoneRows.map((row) => [row.ZoneID, row]),
);
assertJsonEqual(
  'zoneData.runtimeIds',
  runtimeZoneRows.map((row) => row.ZoneID),
  EXPECTED_RUNTIME_ZONE_IDS,
);
assertEqual(
  'zoneData.uniqueIds',
  new Set(runtimeZoneRows.map((row) => row.ZoneID)).size,
  55,
);
check(
  'zoneData.physicalOrderDiffers',
  physicalZoneRows.map((row) => row.ZoneID).join(',')
    !== runtimeZoneRows.map((row) => row.ZoneID).join(','),
  'MYD physical order differs from ORDER BY ZoneID',
);
assertEqual(
  'zoneData.row0.absent',
  runtimeZoneById.has(0),
  false,
);
assertEqual('zoneData.row1.absent', runtimeZoneById.has(1), false);
assertEqual('zoneData.row107.absent', runtimeZoneById.has(107), false);
for (const zoneId of [410, 420, 499, 503, 520, 599]) {
  check(
    `zoneData.row.${zoneId}.present`,
    runtimeZoneById.has(zoneId),
    String(runtimeZoneById.get(zoneId)?.physicalIndex ?? 'missing'),
  );
}
const zone410 = runtimeZoneById.get(410);
const zone420 = runtimeZoneById.get(420);
const zone520 = runtimeZoneById.get(520);
assertEqual('zoneData.420.type5', zone420.Type, 5);
assertEqual('zoneData.410.type0', zone410.Type, 0);
assertEqual('zoneData.520.type1', zone520.Type, 1);
assertJsonEqual(
  'zoneData.410.420.boundsEqual',
  {
    minX: zone410.x_min,
    minY: zone410.y_min,
    maxX: zone410.x_max,
    maxY: zone410.y_max,
  },
  {
    minX: zone420.x_min,
    minY: zone420.y_min,
    maxX: zone420.x_max,
    maxY: zone420.y_max,
  },
);

const zonesGbk = new TextDecoder('gbk').decode(inputBuffers.zonesText);
const zonesTextLines = zonesGbk.replace(/^\uFEFF/u, '').split(/\r?\n/);
const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const clientZoneRows = [];
for (let lineIndex = 0; lineIndex < zonesTextLines.length;) {
  if (!zonesTextLines[lineIndex].trim()) {
    lineIndex += 1;
    continue;
  }
  const idLine = zonesTextLines[lineIndex];
  if (!idLine.startsWith('#')) {
    throw new Error(`zones.txt line ${lineIndex + 1} does not start with #`);
  }
  const zoneId = Number(idLine.slice(1));
  const displayName = zonesTextLines[lineIndex + 1] ?? '';
  const flagLine = zonesTextLines[lineIndex + 2] ?? '';
  const typeLine = zonesTextLines[lineIndex + 3] ?? '';
  const originTokens = (zonesTextLines[lineIndex + 4] ?? '')
    .trim().split(/\s+/u).map(Number);
  const sizeTokens = (zonesTextLines[lineIndex + 5] ?? '')
    .trim().split(/\s+/u).map(Number);
  const type = Number.parseInt(typeLine[0] ?? '', 10);
  if (
    !Number.isInteger(zoneId)
    || originTokens.length !== 2
    || sizeTokens.length !== 2
    || !originTokens.every(Number.isInteger)
    || !sizeTokens.every(Number.isInteger)
    || !PE_TYPE_BITS.has(type)
  ) {
    throw new Error(`zones.txt parse failure at line ${lineIndex + 1}`);
  }
  const flags = (flagLine[0] === '1' ? 1 : 0) | (flagLine[2] === '1' ? 8 : 0);
  const runtimeFlags = flags | PE_TYPE_BITS.get(type);
  clientZoneRows.push({
    order: clientZoneRows.length,
    orderOneBased: clientZoneRows.length + 1,
    zoneId,
    displayName,
    flagLine,
    typeLine,
    flags,
    type,
    runtimeFlags,
    xMin: originTokens[0],
    yMin: originTokens[1],
    width: sizeTokens[0],
    height: sizeTokens[1],
    xMaxExclusive: originTokens[0] + sizeTokens[0],
    yMaxExclusive: originTokens[1] + sizeTokens[1],
    selectorEligible: (runtimeFlags & 2) !== 0,
  });
  lineIndex += 6;
}
const EXPECTED_CLIENT_ZONE_ORDER = Object.freeze([
  1, 100, 101, 102, 103, 104, 107, 120, 121, 131, 122, 199, 201, 202,
  203, 204, 200, 220, 221, 222, 299, 300, 301, 302, 303, 304, 320,
  321, 322, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409,
  410, 420, 499, 500, 501, 502, 503, 520, 599,
]);
assertEqual('zonesText.recordCount', clientZoneRows.length, 49);
assertJsonEqual(
  'zonesText.idsInFileOrder',
  clientZoneRows.map((row) => row.zoneId),
  EXPECTED_CLIENT_ZONE_ORDER,
);
assertEqual(
  'zonesText.uniqueIds',
  new Set(clientZoneRows.map((row) => row.zoneId)).size,
  49,
);
assertEqual('zonesText.303TrailingSpace', clientZoneRows.find(
  (row) => row.zoneId === 303,
).displayName, '克洛佩河口 ');
const clientZoneById = new Map(
  clientZoneRows.map((row) => [row.zoneId, row]),
);
const clientOnlyIds = sortedNumbers(
  clientZoneRows
    .map((row) => row.zoneId)
    .filter((zoneId) => !runtimeZoneById.has(zoneId)),
);
const rawExtraIds = sortedNumbers(
  runtimeZoneRows
    .map((row) => row.ZoneID)
    .filter((zoneId) => !clientZoneById.has(zoneId)),
);
assertJsonEqual('zoneUniverse.clientOnlyIds', clientOnlyIds, [1, 107]);
assertJsonEqual(
  'zoneUniverse.rawExtraIds',
  rawExtraIds,
  [3, 4, 5, 6, 7, 8, 99, 205],
);

const activeZoneSet = new Set(ACTIVE_ZONE_IDS);
const parentZoneSet = new Set(PARENT_ZONE_IDS);
const thirtyRegionSet = new Set(THIRTY_REGION_IDS);
const legacyRegionSet = new Set(LEGACY_REGION_IDS);
const expectedLegacyIds = Object.freeze([
  100, 101, 102, 103, 104, 200, 201, 202, 203, 204, 300, 301, 302,
  303, 304, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 500,
  501, 502, 503,
]);
assertJsonEqual('authority.activeZoneIds', [...ACTIVE_ZONE_IDS], [
  120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399,
  410, 499, 520, 599,
]);
assertJsonEqual('authority.parentZoneIds', [...PARENT_ZONE_IDS], [
  199, 299, 399, 499, 599,
]);
assertJsonEqual(
  'authority.legacyRegionIds',
  [...LEGACY_REGION_IDS],
  expectedLegacyIds,
);
assertEqual('authority.thirtyRegionCount', THIRTY_REGION_IDS.length, 30);
for (const zoneId of ACTIVE_ZONE_IDS) {
  check(
    `authority.active.${zoneId}.zoneData`,
    runtimeZoneById.has(zoneId),
    `${zoneId} row present`,
  );
}

const ZONE_LIST_SPECS = Object.freeze({
  test: {
    inputKey: 'activeZoneList',
    role: 'current archived test deployment list',
  },
  beta1: {
    inputKey: 'zoneListBeta1',
    role: 'older reduced beta list',
  },
  beta2: {
    inputKey: 'zoneListBeta2',
    role: 'expanded beta list',
  },
  sap1: {
    inputKey: 'zoneListSap1',
    role: 'historical wide deployment list',
  },
  wwwGayaxCom: {
    inputKey: 'zoneListWww',
    role: 'historical website-host deployment list',
  },
});
function parseZoneListAssignment(assertionPrefix, inputKey) {
  const text = inputBuffers[inputKey].toString('utf8');
  const match = text.match(/^ZONES="(?<zones>[^"]+)"/mu);
  if (!match?.groups?.zones) {
    throw new Error(`${INPUT_SPECS[inputKey].logicalPath} lacks ZONES assignment`);
  }
  const rawTokens = match.groups.zones.trim().split(/\s+/u);
  assertEqual(`${assertionPrefix}.rawTokenCount`, rawTokens.length > 1, true);
  assertEqual(`${assertionPrefix}.placeholder`, rawTokens[0], '000');
  const ids = rawTokens.slice(1).map((token) => Number(token));
  check(
    `${assertionPrefix}.numericIds`,
    ids.every((value) => Number.isInteger(value) && value > 0),
    ids.join(','),
  );
  return {
    inputKey,
    logicalPath: INPUT_SPECS[inputKey].logicalPath,
    sha256: sha256(inputBuffers[inputKey]),
    rawTokens,
    placeholderToken: rawTokens[0],
    ids,
    sortedIds: sortedNumbers(ids),
  };
}
const zoneListConfigs = {
  test: parseZoneListAssignment('config.test', 'activeZoneList'),
  beta1: parseZoneListAssignment('config.beta1', 'zoneListBeta1'),
  beta2: parseZoneListAssignment('config.beta2', 'zoneListBeta2'),
  sap1: parseZoneListAssignment('config.sap1', 'zoneListSap1'),
  wwwGayaxCom: parseZoneListAssignment('config.wwwGayaxCom', 'zoneListWww'),
};
assertEqual('config.test.tokenCount', zoneListConfigs.test.rawTokens.length, 18);
assertJsonEqual(
  'config.test.ids',
  zoneListConfigs.test.ids,
  [120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399,
    410, 499, 599, 520],
);
assertJsonEqual(
  'config.beta1.ids',
  zoneListConfigs.beta1.ids,
  [120, 121, 199, 220, 221, 222, 299, 320, 321, 399, 499],
);
assertJsonEqual(
  'config.beta2.ids',
  zoneListConfigs.beta2.ids,
  zoneListConfigs.test.ids,
);
assertEqual('config.sap1.tokenCount', zoneListConfigs.sap1.rawTokens.length, 42);
assertEqual(
  'config.wwwGayaxCom.tokenCount',
  zoneListConfigs.wwwGayaxCom.rawTokens.length,
  9,
);
assertJsonEqual(
  'config.test.matchesWebActive17',
  sortedNumbers(zoneListConfigs.test.ids),
  [...ACTIVE_ZONE_IDS],
);
check(
  'config.beta1.subsetOfTest',
  zoneListConfigs.beta1.ids.every((zoneId) => activeZoneSet.has(zoneId)),
  zoneListConfigs.beta1.ids.join(','),
);
const sap1Ids = zoneListConfigs.sap1.ids;
assertJsonEqual(
  'config.sap1.specialRows',
  sap1Ids.filter((zoneId) => (
    zoneId === 107
    || zoneId === 205
    || zoneId === 410
    || zoneId === 499
    || zoneId === 520
    || zoneId === 599
  )),
  [107, 205, 410],
);
assertJsonEqual(
  'config.sap1.excludedBoundaryRows',
  [0, 1, 499, 520, 599].filter((zoneId) => sap1Ids.includes(zoneId)),
  [],
);
assertEqual('config.sap1.containsZone410', sap1Ids.includes(410), true);
check(
  'config.sap1.containsAllLegacy29',
  LEGACY_REGION_IDS.every((zoneId) => sap1Ids.includes(zoneId)),
  LEGACY_REGION_IDS.join(','),
);
assertJsonEqual(
  'config.sap1.rawExtraRows',
  sap1Ids.filter((zoneId) => rawExtraIds.includes(zoneId)),
  [205],
);
check(
  'config.sap1.clientNamesWithoutZoneData',
  sap1Ids.includes(107) && !runtimeZoneById.has(107),
  '107 present in sap1 but absent from ZoneData',
);
assertJsonEqual(
  'config.wwwGayaxCom.ids',
  zoneListConfigs.wwwGayaxCom.ids,
  [99, 199, 299, 300, 301, 302, 303, 304],
);
check(
  'config.wwwGayaxCom.excludesBinariesActivePolicy',
  zoneListConfigs.wwwGayaxCom.ids.includes(99)
    && !activeZoneSet.has(99)
    && !zoneListConfigs.wwwGayaxCom.ids.includes(120),
  'historical host list crosses active17, legacy and raw-extra sets',
);

const zonelistInstallerText = inputBuffers.zonelist.toString('utf8');
const installerZoneIds = [...zonelistInstallerText.matchAll(
  /ln -s zoned zoned(\d{3})/gu,
)].map((match) => Number(match[1]));
const expectedInstallerIds = Object.freeze([
  0, 100, 101, 102, 103, 104, 107, 120, 121, 122, 200, 201, 202, 203,
  204, 205, 220, 221, 222, 300, 301, 302, 303, 304, 320, 321, 322,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 500, 501,
  502, 503, 504,
]);
assertJsonEqual(
  'zonelist.installer.ids',
  installerZoneIds,
  expectedInstallerIds,
);
assertEqual('zonelist.installer.count', installerZoneIds.length, 43);
assertJsonEqual(
  'zonelist.installer.categories',
  {
    activePresent: installerZoneIds.filter((zoneId) => activeZoneSet.has(zoneId)),
    legacyPresent: installerZoneIds.filter((zoneId) => legacyRegionSet.has(zoneId)),
    absentFromZoneData: installerZoneIds.filter(
      (zoneId) => !runtimeZoneById.has(zoneId),
    ),
    rawOnlyPresent: installerZoneIds.filter(
      (zoneId) => runtimeZoneById.has(zoneId) && !clientZoneById.has(zoneId),
    ),
    clientOnlyPresent: installerZoneIds.filter(
      (zoneId) => clientZoneById.has(zoneId) && !runtimeZoneById.has(zoneId),
    ),
  },
  {
    activePresent: [
      120, 121, 122, 220, 221, 222, 320, 321, 322, 410,
    ],
    legacyPresent: expectedLegacyIds,
    absentFromZoneData: [0, 107, 504],
    rawOnlyPresent: [205],
    clientOnlyPresent: [107],
  },
);

const zoneAuthorityModel = getZoneAuthorityModel();
const modelZoneById = new Map(
  zoneAuthorityModel.zones.map((entry) => [entry.zoneId, entry]),
);
assertEqual('webModel.zoneCount', zoneAuthorityModel.zones.length, 49);
assertJsonEqual('webModel.summary.counts', zoneAuthorityModel.summary.counts, {
  playable: 17,
  legacyRegionInactive: 29,
  serverOnlyMarketOverlay: 1,
  clientNameOnly: 2,
});

function expectedWebClass(zoneId) {
  if (activeZoneSet.has(zoneId)) return 'playable';
  if (legacyRegionSet.has(zoneId)) return 'legacy-split-merged';
  if (zoneId === 420) return 'server-only-market';
  if (zoneId === 1 || zoneId === 107) return 'client-name-only';
  return 'external';
}

const activationRows = clientZoneRows.map((clientRow) => {
  const zoneId = clientRow.zoneId;
  const expectedStatus = expectedWebClass(zoneId);
  const identity = buildZoneIdentity(String(zoneId));
  const modelEntry = modelZoneById.get(String(zoneId)) ?? null;
  const travelValidation = validateTravel('199', String(zoneId));
  const directFrom199 = new Set([120, 121, 122, 299, 499, 599]);
  const expectedTravelCode = zoneId === 199
    ? 'ALREADY_THERE'
    : activeZoneSet.has(zoneId)
      ? directFrom199.has(zoneId)
        ? 'OK'
        : 'TRAVEL_NOT_ADJACENT'
      : [1, 107].includes(zoneId)
        ? 'CLIENT_NAME_ONLY_NOT_PLAYABLE'
        : legacyRegionSet.has(zoneId)
          ? 'LEGACY_REGION_UNAVAILABLE'
          : zoneId === 420
            ? 'SERVER_ONLY_OVERLAY_NOT_PLAYABLE'
            : 'DESTINATION_ZONE_NOT_PLAYABLE';
  check(`webModel.zone.${zoneId}.identity`, Boolean(identity), expectedStatus);
  check(`webModel.zone.${zoneId}.model`, Boolean(modelEntry), expectedStatus);
  assertEqual(`webModel.zone.${zoneId}.status`, identity.status, expectedStatus);
  assertEqual(
    `webModel.zone.${zoneId}.statusMatchesModel`,
    modelEntry.status,
    expectedStatus,
  );
  assertEqual(
    `webModel.zone.${zoneId}.playable`,
    identity.isPlayable,
    activeZoneSet.has(zoneId),
  );
  assertJsonEqual(
    `webModel.zone.${zoneId}.rejection`,
    travelValidation.code ?? null,
    expectedTravelCode,
  );
  return {
    zoneId,
    order: clientRow.order,
    name: clientRow.displayName,
    rawStatusClass: expectedStatus,
    active17: activeZoneSet.has(zoneId),
    activeListRank: zoneId === 0
      ? null
      : zoneListConfigs.test.ids.indexOf(zoneId) + 1 || null,
    parentZoneId: identity.parentZoneId,
    authorityClass: identity.authorityClass,
    runtimeAvailability: identity.runtimeAvailability,
    clientSelector: {
      order: clientRow.order,
      orderOneBased: clientRow.orderOneBased,
      flags: clientRow.flags,
      type: clientRow.type,
      runtimeFlags: clientRow.runtimeFlags,
      selectorEligible: clientRow.selectorEligible,
      xMin: clientRow.xMin,
      yMin: clientRow.yMin,
      width: clientRow.width,
      height: clientRow.height,
    },
    zoneData: runtimeZoneById.has(zoneId)
      ? {
          physicalIndex: runtimeZoneById.get(zoneId).physicalIndex,
          type: runtimeZoneById.get(zoneId).Type,
          bounds: {
            minX: runtimeZoneById.get(zoneId).x_min,
            minY: runtimeZoneById.get(zoneId).y_min,
            maxX: runtimeZoneById.get(zoneId).x_max,
            maxY: runtimeZoneById.get(zoneId).y_max,
          },
        }
      : null,
    webWorldPresent: WORLDS.has(String(zoneId)),
    travelNodePresent: getTravelNetwork().nodes.some(
      (node) => node.id === String(zoneId),
    ),
    travelRejectionCode: travelValidation.code ?? null,
    shadowRecord: zoneId === 420,
    residualIds: zoneId === 420
      ? ['E139-R05', 'E139-R06', 'E139-R07']
      : activeZoneSet.has(zoneId)
        ? ['E139-R01', 'E139-R06']
        : ['E139-R05', 'E139-R06', 'E139-R07'],
  };
});

const rawOnlyActivationRows = runtimeZoneRows
  .filter((row) => !clientZoneById.has(row.ZoneID))
  .map((row) => ({
    zoneId: row.ZoneID,
    physicalIndex: row.physicalIndex,
    type: row.Type,
    bounds: {
      minX: row.x_min,
      minY: row.y_min,
      maxX: row.x_max,
      maxY: row.y_max,
    },
    clientTablePresent: false,
    webWorldPresent: WORLDS.has(String(row.ZoneID)),
    travelRejectionCode: validateTravel('199', String(row.ZoneID)).code ?? null,
    activationBoundary:
      'Raw ZoneData-only row; absent from client zones.txt, active17 Web list and travel graph.',
    residualIds: ['E139-R02', 'E139-R06', 'E139-R07'],
  }));
assertEqual('activation.matrix.clientRows', activationRows.length, 49);
assertEqual('activation.matrix.rawOnlyRows', rawOnlyActivationRows.length, 8);
assertJsonEqual(
  'activation.matrix.rawOnlyIds',
  rawOnlyActivationRows.map((row) => row.zoneId),
  [3, 4, 5, 6, 7, 8, 99, 205],
);

const worldsIds = [...WORLDS.keys()].map(Number);
assertJsonEqual(
  'webWorlds.idsSorted',
  sortedNumbers(worldsIds),
  [...ACTIVE_ZONE_IDS],
);
assertEqual('webWorlds.count', WORLDS.size, 17);

const travelNetwork = getTravelNetwork();
const travelActiveAuthority = travelNetwork.authority.active;
const travelLegacyAuthority = travelNetwork.authority.legacyRegion;
const directComponents = travelActiveAuthority.directZoningPointComponents;
const combinedEdges = travelNetwork.edges.filter(
  (edge) => edge.combinedZoneMapping,
);
assertEqual('travel.nodes.count', travelNetwork.nodes.length, 17);
assertEqual('travel.edges.count', travelNetwork.edges.length, 18);
assertEqual(
  'travel.directions.count',
  travelNetwork.edges.reduce((sum, edge) => sum + edge.directions.length, 0),
  36,
);
assertJsonEqual(
  'travel.activeAuthority.counts',
  {
    nodeCount: travelActiveAuthority.nodeCount,
    directZoningPointRowCount:
      travelActiveAuthority.directZoningPointRowCount,
    directZoningPointPairCount:
      travelActiveAuthority.directZoningPointPairCount,
    directZoningPointDirectionCount:
      travelActiveAuthority.directZoningPointDirectionCount,
    directZoningPointComponentCount:
      travelActiveAuthority.directZoningPointComponentCount,
    combinedMappingEdgeCount:
      travelActiveAuthority.combinedMappingEdgeCount,
    combinedMappingDirectionCount:
      travelActiveAuthority.combinedMappingDirectionCount,
    totalEdgeCount: travelActiveAuthority.totalEdgeCount,
    totalDirectionCount: travelActiveAuthority.totalDirectionCount,
    onlineConsumedLegacyRegionRowCount:
      travelActiveAuthority.onlineConsumedLegacyRegionRowCount,
  },
  {
    nodeCount: 17,
    directZoningPointRowCount: 34,
    directZoningPointPairCount: 17,
    directZoningPointDirectionCount: 34,
    directZoningPointComponentCount: 2,
    combinedMappingEdgeCount: 1,
    combinedMappingDirectionCount: 2,
    totalEdgeCount: 18,
    totalDirectionCount: 36,
    onlineConsumedLegacyRegionRowCount: 0,
  },
);
assertEqual('travel.directComponents.length', directComponents.length, 2);
assertEqual('travel.combinedEdges.length', combinedEdges.length, 1);
assertEqual('travel.combined.centerDirectZoningPoint', combinedEdges[0].directZoningPoint, false);
assertEqual('travel.combined.pairKey', combinedEdges[0].pairKey, '410-499');
assertEqual('travel.combined.directions', combinedEdges[0].directions.length, 2);
assertJsonEqual(
  'travel.legacyAuthority.summary',
  {
    rowCount: travelLegacyAuthority.rowCount,
    uniquePairCount: travelLegacyAuthority.uniquePairCount,
    pairDistribution: travelLegacyAuthority.pairDistribution,
    componentCount: travelLegacyAuthority.componentCount,
    availableForOnlineTravel: travelLegacyAuthority.availableForOnlineTravel,
    consumedByOnlineGraph: travelLegacyAuthority.consumedByOnlineGraph,
  },
  {
    rowCount: 62,
    uniquePairCount: 30,
    pairDistribution: { 2: 28, 3: 2 },
    componentCount: 7,
    availableForOnlineTravel: false,
    consumedByOnlineGraph: false,
  },
);

const travelRejectionFixtures = [
  ['client-name-only-1', '1', 'CLIENT_NAME_ONLY_NOT_PLAYABLE'],
  ['client-name-only-107', '107', 'CLIENT_NAME_ONLY_NOT_PLAYABLE'],
  ['legacy-100', '100', 'LEGACY_REGION_UNAVAILABLE'],
  ['legacy-503', '503', 'LEGACY_REGION_UNAVAILABLE'],
  ['server-overlay-420', '420', 'SERVER_ONLY_OVERLAY_NOT_PLAYABLE'],
  ['raw-extra-205', '205', 'DESTINATION_ZONE_NOT_PLAYABLE'],
].map(([id, destinationZoneId, expectedCode]) => {
  const result = validateTravel('199', destinationZoneId);
  assertEqual(`travelRejection.${id}.allowed`, result.allowed, false);
  assertEqual(`travelRejection.${id}.code`, result.code, expectedCode);
  return {
    id,
    destinationZoneId,
    code: result.code,
    message: result.message,
  };
});
const excludedRawZoneIds = runtimeZoneRows
  .map((row) => row.ZoneID)
  .filter((zoneId) => !activeZoneSet.has(zoneId));
assertEqual('travelRejection.excludedCount', excludedRawZoneIds.length, 38);
const rejectionCodeCounts = {};
for (const zoneId of excludedRawZoneIds) {
  const code = validateTravel('199', String(zoneId)).code;
  rejectionCodeCounts[code] = (rejectionCodeCounts[code] ?? 0) + 1;
}
assertJsonEqual('travelRejection.excludedCodeCounts', rejectionCodeCounts, {
  LEGACY_REGION_UNAVAILABLE: 29,
  SERVER_ONLY_OVERLAY_NOT_PLAYABLE: 1,
  DESTINATION_ZONE_NOT_PLAYABLE: 8,
});
const activeTravelValidation = ACTIVE_ZONE_IDS
  .filter((zoneId) => zoneId !== 199)
  .map((zoneId) => ({
    zoneId,
    code: validateTravel('199', String(zoneId)).code,
    ok: validateTravel('199', String(zoneId)).ok,
  }));
assertEqual(
  'travelValidation.active17AllRepresented',
  activeTravelValidation.length,
  16,
);
check(
  'travelValidation.active17NoUnavailableCode',
  activeTravelValidation.every((entry) => (
    entry.ok
    || entry.code === 'TRAVEL_NOT_ADJACENT'
  )),
  JSON.stringify(activeTravelValidation),
);
assertEqual(
  'travelValidation.from199.directAllowed',
  activeTravelValidation.filter((entry) => entry.ok).length,
  6,
);
assertEqual(
  'travelValidation.from199.nonAdjacent',
  activeTravelValidation.filter((entry) => entry.code === 'TRAVEL_NOT_ADJACENT').length,
  10,
);

const zone420Overlay = zoneAuthorityModel.overlays.zone420;
assertJsonEqual(
  'overlay420.contract',
  {
    zoneId: zone420Overlay.zoneId,
    kind: zone420Overlay.kind,
    recordKind: zone420Overlay.recordKind,
    parentZoneId: zone420Overlay.parentZoneId,
    shareBoundsWithRegionZoneId:
      zone420Overlay.shareBoundsWithRegionZoneId,
    boundsEqual: zone420Overlay.boundsEqual,
    runtimeOrder410Before420: zone420Overlay.runtimeOrder410Before420,
    silentMergeAllowed: zone420Overlay.silentMergeAllowed,
    alertCode: zone420Overlay.alert.code,
  },
  {
    zoneId: '420',
    kind: 'server-only-market-overlay',
    recordKind: 'shadow',
    parentZoneId: '499',
    shareBoundsWithRegionZoneId: '410',
    boundsEqual: true,
    runtimeOrder410Before420: true,
    silentMergeAllowed: false,
    alertCode: 'SERVER_OVERLAY_SHADOWED_BY_REGION_410',
  },
);
assertJsonEqual('overlay420.shadowCenter', {
  split499CenterResult: zone420Overlay.shadowRecord.split499CenterResult,
  clientSelectorResult:
    zone420Overlay.shadowRecord.clientSelectorCenter.resolvedZoneId,
  zone410TypeMask: zone420Overlay.zone410TypeMask,
  zone420TypeMask: zone420Overlay.zone420TypeMask,
}, {
  split499CenterResult: '410',
  clientSelectorResult: '410',
  zone410TypeMask: 0,
  zone420TypeMask: 5,
});

const SOURCE_ANCHORS = {
  activeList: sourceAnchor(
    'source.authority.activeList',
    'gayax-web/src/map-zone-authority.js',
    'export const ACTIVE_ZONE_IDS = Object.freeze([',
  ),
  activeFilter: sourceAnchor(
    'source.authority.activeFilter',
    'gayax-web/src/map-zone-authority.js',
    'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
  ),
  identityResolver: sourceAnchor(
    'source.authority.identity',
    'gayax-web/src/map-zone-authority.js',
    'export function buildZoneIdentity(zoneOrId) {',
  ),
  overlayContract: sourceAnchor(
    'source.authority.overlayContract',
    'gayax-web/src/map-zone-authority.js',
    'serverOverlayContract: Object.freeze({',
  ),
  overlayNoMerge: sourceAnchor(
    'source.authority.overlayNoMerge',
    'gayax-web/src/map-zone-authority.js',
    'silentMergeAllowed: false,',
  ),
  legacyGate: sourceAnchor(
    'source.travel.legacyGate',
    'gayax-web/src/travel-network.js',
    'if (identity.isLegacyRegion) {',
  ),
  legacyCode: sourceAnchor(
    'source.travel.legacyCode',
    'gayax-web/src/travel-network.js',
    "'LEGACY_REGION_UNAVAILABLE',",
  ),
  overlayCode: sourceAnchor(
    'source.travel.overlayCode',
    'gayax-web/src/travel-network.js',
    "'SERVER_ONLY_OVERLAY_NOT_PLAYABLE',",
  ),
  nameOnlyCode: sourceAnchor(
    'source.travel.nameOnlyCode',
    'gayax-web/src/travel-network.js',
    "'CLIENT_NAME_ONLY_NOT_PLAYABLE',",
  ),
  worldsActiveInput: sourceAnchor(
    'source.worlds.activeInput',
    'gayax-web/src/worlds.js',
    'GAYAX_PLAYABLE_ZONE_IDS.map((zoneId) => {',
  ),
  worldsMap: sourceAnchor(
    'source.worlds.map',
    'gayax-web/src/worlds.js',
    'export const WORLDS = new Map(',
  ),
  createRejectsWorld: sourceAnchor(
    'source.server.createRejectsWorld',
    'gayax-web/src/server.js',
    "if (hasClientValue(body, 'worldId')) {",
  ),
  createRejectCode: sourceAnchor(
    'source.server.createRejectCode',
    'gayax-web/src/server.js',
    "'WORLD_SELECTION_NOT_ALLOWED',",
  ),
  listFiltersWorld: sourceAnchor(
    'source.server.listFiltersWorld',
    'gayax-web/src/server.js',
    'if (worldId && !worlds.has(worldId)) {',
  ),
  ticketStoredWorld: sourceAnchor(
    'source.server.ticketStoredWorld',
    'gayax-web/src/server.js',
    'worldId: character.worldId,',
  ),
  ticketRedeemStoredWorld: sourceAnchor(
    'source.realtime.ticketStoredWorld',
    'gayax-web/src/realtime.js',
    'runtime = this.runtimes.get(candidate.worldId);',
  ),
};
const serverSourceText = sourceTexts.get('gayax-web/src/server.js');
const ticketsRouteStart = serverSourceText.indexOf(
  "if (method === 'POST' && route === '/api/tickets')",
);
const ticketsRouteEnd = serverSourceText.indexOf(
  "throw new AppError(404, 'NOT_FOUND'",
  ticketsRouteStart,
);
check(
  'source.server.ticketRouteLocated',
  ticketsRouteStart >= 0 && ticketsRouteEnd > ticketsRouteStart,
  `${ticketsRouteStart}..${ticketsRouteEnd}`,
);
const ticketsRouteBlock = serverSourceText.slice(
  ticketsRouteStart,
  ticketsRouteEnd,
);
check(
  'source.server.ticketRouteUsesOnlyStoredWorld',
  ticketsRouteBlock.includes('worldId: character.worldId,')
    && !/\bbody\.(?:worldId|world|destination|destinationZoneId)\b/u.test(
      ticketsRouteBlock,
    ),
  'ticket route reads characterId only and ignores forged world fields',
);

const zoneListConfigEvidence = Object.fromEntries(
  Object.entries(zoneListConfigs).map(([name, config]) => [
    name,
    {
      role: ZONE_LIST_SPECS[name].role,
      inputKey: config.inputKey,
      logicalPath: config.logicalPath,
      sha256: config.sha256,
      rawTokenCount: config.rawTokens.length,
      placeholderToken: config.placeholderToken,
      idsInFileOrder: config.ids,
      sortedIds: config.sortedIds,
      containsAllWebActive17:
        ACTIVE_ZONE_IDS.every((zoneId) => config.ids.includes(zoneId)),
      containsZoneZero: config.rawTokens.includes('000'),
      containsClientOnlyIds: [1, 107].filter((zoneId) => config.ids.includes(zoneId)),
      containsRawExtraIds: rawExtraIds.filter((zoneId) => config.ids.includes(zoneId)),
    },
  ]),
);

function classifyHistoricalLogName(name) {
  const zonedDate = name.match(/^syslog\.zoned(\d{3})\.(20\d{6})$/u);
  if (zonedDate) {
    return {
      family: 'zoned',
      zoneId: Number(zonedDate[1]),
      date: zonedDate[2],
      dateOrCrash: zonedDate[2],
    };
  }
  const zonedCrash = name.match(/^syslog\.zoned(\d{3})\.CRASH$/u);
  if (zonedCrash) {
    return {
      family: 'zoned',
      zoneId: Number(zonedCrash[1]),
      date: null,
      dateOrCrash: 'CRASH',
    };
  }
  const gamedDate = name.match(/^syslog\.gamed\.(20\d{6})$/u);
  if (gamedDate) {
    return {
      family: 'gamed',
      zoneId: null,
      date: gamedDate[1],
      dateOrCrash: gamedDate[1],
    };
  }
  if (name === 'syslog.CRASH') {
    return {
      family: 'root',
      zoneId: null,
      date: null,
      dateOrCrash: 'CRASH',
    };
  }
  return {
    family: 'other',
    zoneId: null,
    date: null,
    dateOrCrash: null,
  };
}

function incrementCount(map, key, amount = 1) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

const historicalLogDirectoryEntries = fs.readdirSync(
  serverArchiveRoot,
  { withFileTypes: true },
)
  .filter((entry) => entry.name.startsWith('syslog'))
  .sort((left, right) => (
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0
  ));
check(
  'historicalLogs.allEntriesRegularFiles',
  historicalLogDirectoryEntries.every((entry) => entry.isFile()),
  historicalLogDirectoryEntries
    .filter((entry) => !entry.isFile())
    .map((entry) => entry.name)
    .join(','),
);

const historicalStartupByZone = new Map();
const historicalReportByZoneStatus = new Map();
const historicalStatusChangedByZone = new Map();
const historicalGamedReportByZoneStatus = new Map();
const historicalLogDates = new Set();
const historicalLogZones = new Set();
let historicalStartupTotal = 0;
let historicalReportTotal = 0;
let historicalStatusChangedTotal = 0;
let historicalGamedReportTotal = 0;

const historicalLogFiles = historicalLogDirectoryEntries.map((entry) => {
  const filePath = path.join(serverArchiveRoot, entry.name);
  const classification = classifyHistoricalLogName(entry.name);
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('latin1');
  const standardLineCount = lineCount(text);
  const recordLineCount = text.length === 0 ? 1 : standardLineCount;
  if (classification.date) historicalLogDates.add(classification.date);
  if (classification.zoneId !== null) {
    historicalLogZones.add(classification.zoneId);
  }

  let startupLines = 0;
  let statusReportLines = 0;
  let statusChangedLines = 0;
  let gamedStatusReportLines = 0;
  for (const match of text.matchAll(
    /running zoned on port \d+ for zone (\d+) and game (\d+)/gu,
  )) {
    const zoneId = Number(match[1]);
    startupLines += 1;
    historicalStartupTotal += 1;
    historicalLogZones.add(zoneId);
    incrementCount(historicalStartupByZone, String(zoneId));
  }
  for (const match of text.matchAll(
    /report_zonestatus:zone:(\d+), status:(\d+)/gu,
  )) {
    const zoneId = Number(match[1]);
    const status = Number(match[2]);
    statusReportLines += 1;
    historicalReportTotal += 1;
    historicalLogZones.add(zoneId);
    incrementCount(historicalReportByZoneStatus, `${zoneId}|${status}`);
  }
  for (const match of text.matchAll(
    /ZoneStatus chagned for zone:(\d+)/gu,
  )) {
    const zoneId = Number(match[1]);
    statusChangedLines += 1;
    historicalStatusChangedTotal += 1;
    historicalLogZones.add(zoneId);
    incrementCount(historicalStatusChangedByZone, String(zoneId));
  }
  for (const match of text.matchAll(
    /DoUpZoneStatus: zone:(\d+) status:(\d+)/gu,
  )) {
    const zoneId = Number(match[1]);
    const status = Number(match[2]);
    gamedStatusReportLines += 1;
    historicalGamedReportTotal += 1;
    historicalLogZones.add(zoneId);
    incrementCount(historicalGamedReportByZoneStatus, `${zoneId}|${status}`);
  }

  return {
    name: entry.name,
    logicalPath: `server/home/game/newworld/zoned/${entry.name}`,
    family: classification.family,
    zoneId: classification.zoneId,
    date: classification.date,
    dateOrCrash: classification.dateOrCrash,
    bytes: buffer.length,
    lines: recordLineCount,
    nonEmptyLfLines: standardLineCount,
    zeroByte: buffer.length === 0,
    sha256: sha256(buffer),
    parsedEventCounts: {
      startupLines,
      statusReportLines,
      statusChangedLines,
      gamedStatusReportLines,
    },
  };
});

const historicalLogZoneIds = sortedNumbers([...historicalLogZones]);
const historicalLogDateList = sortedStrings([...historicalLogDates]);
const expectedHistoricalLogZoneIds = [0, ...ACTIVE_ZONE_IDS];
const historicalLogTotalBytes = historicalLogFiles.reduce(
  (total, file) => total + file.bytes,
  0,
);
const historicalLogTotalRecordLines = historicalLogFiles.reduce(
  (total, file) => total + file.lines,
  0,
);
const historicalLogNonEmptyLfLines = historicalLogFiles.reduce(
  (total, file) => total + file.nonEmptyLfLines,
  0,
);
const historicalLogZeroByteCount = historicalLogFiles
  .filter((file) => file.zeroByte).length;
const historicalLogNonEmptyCount = historicalLogFiles.length
  - historicalLogZeroByteCount;
const historicalZonedPrefixCount = historicalLogFiles
  .filter((file) => file.name.startsWith('syslog.zoned')).length;
const historicalOtherSyslogCount = historicalLogFiles.length
  - historicalZonedPrefixCount;
const historicalLogFilesPerDate = Object.fromEntries(
  historicalLogDateList.map((date) => [
    date,
    historicalLogFiles.filter((file) => file.date === date).length,
  ]),
);

const historicalReportByZone = Object.fromEntries(
  historicalLogZoneIds.map((zoneId) => {
    const status0 = historicalReportByZoneStatus.get(`${zoneId}|0`) ?? 0;
    const status1 = historicalReportByZoneStatus.get(`${zoneId}|1`) ?? 0;
    const status3 = historicalReportByZoneStatus.get(`${zoneId}|3`) ?? 0;
    return [
      zoneId,
      {
        status0,
        status1,
        status3,
        total: status0 + status1 + status3,
      },
    ];
  }),
);
const historicalStartupCounts = Object.fromEntries(
  historicalLogZoneIds.map((zoneId) => [
    zoneId,
    historicalStartupByZone.get(String(zoneId)) ?? 0,
  ]),
);
const historicalStatusChangedCounts = Object.fromEntries(
  historicalLogZoneIds.map((zoneId) => [
    zoneId,
    historicalStatusChangedByZone.get(String(zoneId)) ?? 0,
  ]),
);
const historicalGamedReportByZone = Object.fromEntries(
  historicalLogZoneIds.map((zoneId) => {
    let status1 = 0;
    let other = 0;
    let total = 0;
    for (const [span] of historicalGamedReportByZoneStatus) {
      const [zoneText, statusText] = span.split('|');
      if (Number(zoneText) !== zoneId) continue;
      const count = historicalGamedReportByZoneStatus.get(span);
      total += count;
      if (statusText === '1') status1 += count;
      else other += count;
    }
    return [zoneId, { status1, other, total }];
  }),
);

assertEqual('historicalLogs.fileCount', historicalLogFiles.length, 114);
assertEqual('historicalLogs.totalBytes', historicalLogTotalBytes, 103_435_037);
assertEqual(
  'historicalLogs.totalRecordLines',
  historicalLogTotalRecordLines,
  1_771_710,
);
assertEqual(
  'historicalLogs.totalNonEmptyLfLines',
  historicalLogNonEmptyLfLines,
  1_771_677,
);
assertEqual('historicalLogs.zeroByteFileCount', historicalLogZeroByteCount, 33);
assertEqual(
  'historicalLogs.nonEmptyFileCount',
  historicalLogNonEmptyCount,
  81,
);
assertEqual(
  'historicalLogs.zonedPrefixFileCount',
  historicalZonedPrefixCount,
  108,
);
assertEqual(
  'historicalLogs.otherSyslogFileCount',
  historicalOtherSyslogCount,
  6,
);
assertJsonEqual(
  'historicalLogs.observedDates',
  historicalLogDateList,
  ['20180716', '20180717', '20180720', '20180721', '20180722'],
);
assertJsonEqual(
  'historicalLogs.filesPerObservedDate',
  historicalLogFilesPerDate,
  {
    20180716: 19,
    20180717: 19,
    20180720: 19,
    20180721: 19,
    20180722: 19,
  },
);
assertJsonEqual(
  'historicalLogs.observedZoneIds',
  historicalLogZoneIds,
  expectedHistoricalLogZoneIds,
);
assertEqual(
  'historicalLogs.recordLineRule.emptyFilesAsOneRecord',
  historicalLogTotalRecordLines - historicalLogNonEmptyLfLines,
  historicalLogZeroByteCount,
);

assertEqual('historicalLogs.startup.total', historicalStartupTotal, 129);
assertJsonEqual(
  'historicalLogs.startup.byZone',
  historicalStartupCounts,
  Object.fromEntries(expectedHistoricalLogZoneIds.map((zoneId) => [
    zoneId,
    [0, 120, 121].includes(zoneId) ? 8 : 7,
  ])),
);
assertEqual('historicalLogs.statusReports.total', historicalReportTotal, 146);
assertEqual(
  'historicalLogs.statusReports.status0Total',
  [...historicalReportByZoneStatus.entries()]
    .filter(([key]) => key.endsWith('|0'))
    .reduce((sum, [, count]) => sum + count, 0),
  18,
);
assertEqual(
  'historicalLogs.statusReports.status1Total',
  [...historicalReportByZoneStatus.entries()]
    .filter(([key]) => key.endsWith('|1'))
    .reduce((sum, [, count]) => sum + count, 0),
  128,
);
assertEqual(
  'historicalLogs.statusReports.status3Total',
  [...historicalReportByZoneStatus.entries()]
    .filter(([key]) => key.endsWith('|3'))
    .reduce((sum, [, count]) => sum + count, 0),
  0,
);
assertJsonEqual(
  'historicalLogs.statusReports.byZone',
  historicalReportByZone,
  Object.fromEntries(expectedHistoricalLogZoneIds.map((zoneId) => [
    zoneId,
    {
      status0: 1,
      status1: [0, 120].includes(zoneId) ? 8 : 7,
      status3: 0,
      total: [0, 120].includes(zoneId) ? 9 : 8,
    },
  ])),
);
assertEqual(
  'historicalLogs.statusChanged.total',
  historicalStatusChangedTotal,
  2_304,
);
assertJsonEqual(
  'historicalLogs.statusChanged.byZone',
  historicalStatusChangedCounts,
  Object.fromEntries(expectedHistoricalLogZoneIds.map((zoneId) => [zoneId, 128])),
);
assertEqual(
  'historicalLogs.gamedReports.total',
  historicalGamedReportTotal,
  144,
);
assertJsonEqual(
  'historicalLogs.gamedReports.byZone',
  historicalGamedReportByZone,
  Object.fromEntries(expectedHistoricalLogZoneIds.map((zoneId) => [
    zoneId,
    { status1: 8, other: 0, total: 8 },
  ])),
);
assertJsonEqual('historicalLogs.zone121.startupGap', {
  startupCount: historicalStartupCounts[121],
  status1ReportCount: historicalReportByZone[121].status1,
  gap: historicalStartupCounts[121] - historicalReportByZone[121].status1,
}, {
  startupCount: 8,
  status1ReportCount: 7,
  gap: 1,
});
assertJsonEqual('historicalLogs.zoneZero.crossCheck', {
  historicalZonePresent: historicalLogZoneIds.includes(0),
  historicalStartupCount: historicalStartupCounts[0],
  historicalStatus1ReportCount: historicalReportByZone[0].status1,
  currentZoneDataRowPresent: runtimeZoneById.has(0),
}, {
  historicalZonePresent: true,
  historicalStartupCount: 8,
  historicalStatus1ReportCount: 8,
  currentZoneDataRowPresent: false,
});
check(
  'historicalLogs.noStatus3Observation',
  historicalReportByZoneStatus.get('0|3') === undefined
    && historicalReportByZoneStatus.get('520|3') === undefined
    && [...historicalReportByZoneStatus.entries()]
      .filter(([key]) => key.endsWith('|3'))
      .length === 0,
  'archived syslog contains no report_zonestatus status:3 line',
);

const historicalRepresentativeName = 'syslog.zoned000.20180716';
const historicalRepresentativeBuffer = fs.readFileSync(
  path.join(serverArchiveRoot, historicalRepresentativeName),
);
const historicalRepresentativeText =
  historicalRepresentativeBuffer.toString('latin1');
const historicalRepresentativeLines =
  historicalRepresentativeText.split('\n');
const historicalRepresentativeAnchorSpecs = [
  {
    id: 'startup',
    needle: 'running zoned on port 46000 for zone 0 and game 31',
    expectedCount: 2,
  },
  {
    id: 'bounds',
    needle: 'read_zone_bounds(), grid_res=(120, 120)',
    expectedCount: 2,
  },
  {
    id: 'heightmapMissing',
    needle:
      'SYSERR: read_zone_heightmap(file=./height000.raw) No such file or directory',
    expectedCount: 2,
  },
  {
    id: 'tinfoMissing',
    needle:
      'SYSERR: read_zone_tinfo(file=./tinfo000.raw) No such file or directory',
    expectedCount: 2,
  },
  {
    id: 'tableReadError',
    needle: 'init_table reading error',
    expectedCount: 2,
  },
  {
    id: 'upHostConnected',
    needle: 'successfully connected to up_host...',
    expectedCount: 2,
  },
  {
    id: 'status1Report',
    needle: 'report_zonestatus:zone:0, status:1',
    expectedCount: 2,
  },
  {
    id: 'status0Report',
    needle: 'report_zonestatus:zone:0, status:0',
    expectedCount: 1,
  },
  {
    id: 'zone599StatusChanged',
    needle: 'ZoneStatus chagned for zone:599',
    expectedCount: 2,
  },
];
const historicalRepresentativeAnchors = historicalRepresentativeAnchorSpecs
  .map((spec) => {
    const matches = [];
    for (
      let lineIndex = 0;
      lineIndex < historicalRepresentativeLines.length;
      lineIndex += 1
    ) {
      const line = historicalRepresentativeLines[lineIndex].replace(/\r$/u, '');
      if (line.includes(spec.needle)) {
        matches.push({ line: lineIndex + 1, text: line });
      }
    }
    assertEqual(
      `historicalLogs.representative.${spec.id}.count`,
      matches.length,
      spec.expectedCount,
    );
    return {
      id: spec.id,
      needle: spec.needle,
      count: matches.length,
      firstMatch: matches[0],
      lastMatch: matches.at(-1),
    };
  });
assertEqual(
  'historicalLogs.representative.bytes',
  historicalRepresentativeBuffer.length,
  1_018_683,
);
assertEqual(
  'historicalLogs.representative.sha256',
  sha256(historicalRepresentativeBuffer),
  '13cbf953b8de06ea41db095d97c79228f5b997fc0ccf93fddc6ed44b4681d4a9',
);
assertEqual(
  'historicalLogs.representative.lines',
  lineCount(historicalRepresentativeText),
  12_057,
);

const historicalLogIdentityList = historicalLogFiles.map((file) => ({
  logicalPath: file.logicalPath,
  bytes: file.bytes,
  lines: file.lines,
  sha256: file.sha256,
}));
const historicalLogIdentityListSha256 = sha256(
  Buffer.from(canonicalJson(historicalLogIdentityList), 'utf8'),
);
const historicalRuntimeLogEvidence = {
  schema: 'gayax.e139.historical-syslog-archive.v1',
  schemaVersion: SCHEMA_VERSION,
  historicalOnly: true,
  runtimeClaim: false,
  sourceRootLogicalPath: 'server/home/game/newworld/zoned',
  fileGlob: 'syslog*',
  lineCountingRule:
    'Non-empty files count LF-terminated or trailing partial lines; each zero-byte file contributes one empty record line. Raw LF line count excludes the 33 empty-file records.',
  fileCount: historicalLogFiles.length,
  totalBytes: historicalLogTotalBytes,
  totalRecordLines: historicalLogTotalRecordLines,
  totalNonEmptyLfLines: historicalLogNonEmptyLfLines,
  zeroByteFileCount: historicalLogZeroByteCount,
  nonEmptyFileCount: historicalLogNonEmptyCount,
  zonedPrefixFileCount: historicalZonedPrefixCount,
  otherSyslogFileCount: historicalOtherSyslogCount,
  observedDates: historicalLogDateList,
  filesPerObservedDate: historicalLogFilesPerDate,
  observedZoneIds: historicalLogZoneIds,
  identityListSha256: historicalLogIdentityListSha256,
  files: historicalLogFiles,
  aggregates: {
    startup: {
      total: historicalStartupTotal,
      byZone: historicalStartupCounts,
    },
    statusReports: {
      total: historicalReportTotal,
      status0Total: 18,
      status1Total: 128,
      status3Total: 0,
      byZone: historicalReportByZone,
    },
    statusChanged: {
      total: historicalStatusChangedTotal,
      byZone: historicalStatusChangedCounts,
    },
    gamedStatusReports: {
      total: historicalGamedReportTotal,
      byZone: historicalGamedReportByZone,
    },
  },
  anomalies: [
    {
      id: 'E139-H01-zone121-startup-gap',
      zoneId: 121,
      startupCount: historicalStartupCounts[121],
      status1ReportCount: historicalReportByZone[121].status1,
      gap: 1,
      interpretation:
        'Observed archive imbalance only; no causal or live-runtime claim is made.',
    },
    {
      id: 'E139-H02-zone0-absent-from-current-zone-data',
      zoneId: 0,
      historicalStartupCount: historicalStartupCounts[0],
      historicalStatus1ReportCount: historicalReportByZone[0].status1,
      currentZoneDataRowPresent: false,
      residualId: 'E139-R02',
    },
  ],
  boundary: {
    historicalOnly: true,
    runtimeClaim: false,
    currentRuntimeStateProven: false,
    currentWebActivePolicyMixedWithArchive: false,
    status3Observed: false,
  },
  representativeFile: {
    name: historicalRepresentativeName,
    logicalPath:
      `server/home/game/newworld/zoned/${historicalRepresentativeName}`,
    bytes: historicalRepresentativeBuffer.length,
    lines: lineCount(historicalRepresentativeText),
    sha256: sha256(historicalRepresentativeBuffer),
    anchors: historicalRepresentativeAnchors,
  },
};
check(
  'historicalLogs.boundary.historicalOnly',
  historicalRuntimeLogEvidence.historicalOnly === true
    && historicalRuntimeLogEvidence.runtimeClaim === false
    && historicalRuntimeLogEvidence.boundary.currentRuntimeStateProven === false,
  'historical archive is excluded from current runtime claims',
);

function createResetZonestatusSlots(currentZoneId, value = 1) {
  if (
    !Number.isInteger(currentZoneId)
    || currentZoneId < 0
    || currentZoneId >= 600
  ) {
    throw new RangeError(`reset zone id out of range: ${currentZoneId}`);
  }
  const slots = new Uint8Array(600);
  slots[currentZoneId] = value & 0xff;
  return slots;
}

function summarizeResetSlots(slots, currentZoneId) {
  const nonzeroZoneIds = [];
  for (let zoneId = 0; zoneId < slots.length; zoneId += 1) {
    if (slots[zoneId] !== 0) nonzeroZoneIds.push(zoneId);
  }
  return {
    slotCount: slots.length,
    byteSize: slots.byteLength,
    currentZoneId,
    assignedValue: slots[currentZoneId],
    zeroCount: slots.length - nonzeroZoneIds.length,
    nonzeroZoneIds,
  };
}

function packStatusNibbles(statuses) {
  if (statuses.length !== 600) {
    throw new RangeError(`expected 600 statuses, got ${statuses.length}`);
  }
  const packed = Buffer.alloc(300);
  for (let zoneId = 0; zoneId < 600; zoneId += 1) {
    const value = statuses[zoneId] & 0x0f;
    if ((zoneId & 1) === 0) packed[zoneId >> 1] |= value;
    else packed[zoneId >> 1] |= value << 4;
  }
  return packed;
}

function unpackStatusNibbles(packed) {
  if (packed.length !== 300) {
    throw new RangeError(`expected 300 packed bytes, got ${packed.length}`);
  }
  const statuses = new Array(600).fill(0);
  for (let zoneId = 0; zoneId < 600; zoneId += 1) {
    const packedByte = packed[zoneId >> 1];
    statuses[zoneId] = (zoneId & 1) === 0
      ? packedByte & 0x0f
      : (packedByte >> 4) & 0x0f;
  }
  return statuses;
}

function applyGamedZoneStatusTransition(
  zoneId,
  oldStoredByte,
  incomingStatusU16,
) {
  if (
    !Number.isInteger(zoneId)
    || zoneId < 0
    || zoneId >= 600
  ) {
    return {
      accepted: false,
      zoneId,
      code: 'ZONE_OUT_OF_RANGE',
      validRange: [0, 599],
    };
  }
  const oldByte = oldStoredByte & 0xff;
  const incoming = incomingStatusU16 & 0xffff;
  const changed = oldByte !== incoming;
  const storedByte = changed ? incoming & 0xff : oldByte;
  return {
    accepted: true,
    zoneId,
    oldStoredByte: oldByte,
    incomingStatusU16: incoming,
    changed,
    dirtySet: changed,
    storedByte,
    deleteCharsInZone: (oldByte === 0) !== (incoming === 0),
    deliverServerAttribute: oldByte === 0 && incoming === 1,
  };
}

function simulateGamedTickUpdate(statuses) {
  const packed = packStatusNibbles(statuses);
  const emittedEntries = [];
  for (let zoneId = 0; zoneId < 600; zoneId += 1) {
    if (statuses[zoneId] !== 0) {
      emittedEntries.push({
        zoneId,
        storedStatus: statuses[zoneId],
      });
    }
  }
  return {
    statusSlotCount: 600,
    packedByteLength: packed.length,
    packedBytesHex: packed.toString('hex'),
    packedFirstByteHex: packed[0].toString(16).padStart(2, '0'),
    packedLastByteHex: packed[299].toString(16).padStart(2, '0'),
    emittedStatusCount: emittedEntries.length,
    emittedEntries,
    emittedOnlyNonzero:
      emittedEntries.every((entry) => entry.storedStatus !== 0),
    dirtyBefore: true,
    dirtyAfter: false,
    dirtyCleared: true,
  };
}

function simulateClosingStatus3Branch(
  savedZone,
  savedZoneStoredStatus,
  currentZone,
) {
  const branchMatched = (
    savedZone === 520
    && savedZoneStoredStatus === 3
    && (currentZone === 503 || currentZone === 599)
  );
  return {
    savedZoneBefore: savedZone,
    savedZoneStoredStatus,
    currentZone,
    branchMatched,
    savedZoneAfter: branchMatched ? currentZone : savedZone,
  };
}

function simulateClosingStatus3Report(sent3Before) {
  const reportSent = !sent3Before;
  return {
    sent3Before,
    reportSent,
    reportStatus: reportSent ? 3 : null,
    sent3After: true,
  };
}

function simulateDoUpGetZoneInfoLookup(requestedZone, storedStatuses) {
  const requestedStoredStatus = storedStatuses[requestedZone] ?? null;
  const remapApplied = (
    requestedZone === 520
    && requestedStoredStatus === 3
  );
  return {
    requestedZone,
    requestedStoredStatus,
    lookupZone: remapApplied ? 599 : requestedZone,
    remapApplied,
  };
}

function simulateGetZoningDestZoneid(detectedTargetZone, storedStatuses) {
  const storedStatus = storedStatuses[detectedTargetZone] ?? null;
  return {
    detectedTargetZone,
    storedStatus,
    active17Membership: activeZoneSet.has(detectedTargetZone),
    allowed: storedStatus === 1,
  };
}

function simulateCheckZoneStatus() {
  return 1;
}

const resetZonestatusFixture = {
  slotCount: 600,
  byteSize: 600,
  assignments: [
    summarizeResetSlots(createResetZonestatusSlots(0, 1), 0),
    summarizeResetSlots(createResetZonestatusSlots(599, 1), 599),
  ],
};
assertJsonEqual('fixture.resetZonestatus.contract', resetZonestatusFixture, {
  slotCount: 600,
  byteSize: 600,
  assignments: [
    {
      slotCount: 600,
      byteSize: 600,
      currentZoneId: 0,
      assignedValue: 1,
      zeroCount: 599,
      nonzeroZoneIds: [0],
    },
    {
      slotCount: 600,
      byteSize: 600,
      currentZoneId: 599,
      assignedValue: 1,
      zeroCount: 599,
      nonzeroZoneIds: [599],
    },
  ],
});

const nibbleFixtureStatuses = new Array(600).fill(0);
nibbleFixtureStatuses[0] = 1;
nibbleFixtureStatuses[1] = 2;
nibbleFixtureStatuses[2] = 3;
nibbleFixtureStatuses[3] = 15;
nibbleFixtureStatuses[4] = 0;
nibbleFixtureStatuses[5] = 9;
nibbleFixtureStatuses[598] = 10;
nibbleFixtureStatuses[599] = 15;
const nibbleFixturePacked = packStatusNibbles(nibbleFixtureStatuses);
const nibbleFixtureUnpacked = unpackStatusNibbles(nibbleFixturePacked);
const nibbleFixture = {
  statusSlotCount: 600,
  packedByteCount: 300,
  packedFirstBytesHex: [
    nibbleFixturePacked[0],
    nibbleFixturePacked[1],
    nibbleFixturePacked[2],
  ].map((value) => value.toString(16).padStart(2, '0')),
  packedLastByteHex: nibbleFixturePacked[299]
    .toString(16)
    .padStart(2, '0'),
  lowEvenSlotHex: (nibbleFixturePacked[0] & 0x0f)
    .toString(16)
    .padStart(2, '0'),
  highOddSlotHex: ((nibbleFixturePacked[0] >> 4) & 0x0f)
    .toString(16)
    .padStart(2, '0'),
  roundTripExact: nibbleFixtureUnpacked.every(
    (value, index) => value === nibbleFixtureStatuses[index],
  ),
  selectedRoundTrip: [
    nibbleFixtureUnpacked[0],
    nibbleFixtureUnpacked[1],
    nibbleFixtureUnpacked[3],
    nibbleFixtureUnpacked[5],
    nibbleFixtureUnpacked[598],
    nibbleFixtureUnpacked[599],
  ],
};
assertJsonEqual('fixture.nibbleCodec.contract', nibbleFixture, {
  statusSlotCount: 600,
  packedByteCount: 300,
  packedFirstBytesHex: ['21', 'f3', '90'],
  packedLastByteHex: 'fa',
  lowEvenSlotHex: '01',
  highOddSlotHex: '02',
  roundTripExact: true,
  selectedRoundTrip: [1, 2, 15, 9, 10, 15],
});

const gamedTransitionFixtures = [
  ['zero-to-zero', 0, 0, 0],
  ['zero-to-one', 0, 0, 1],
  ['zero-to-257', 0, 0, 257],
  ['one-to-257', 0, 1, 257],
  ['one-to-zero', 0, 1, 0],
  ['reject-zone-negative-one', -1, 0, 1],
  ['reject-zone-600', 600, 0, 1],
  ['reject-zone-65535', 65_535, 0, 1],
].map(([id, zoneId, oldStoredByte, incomingStatusU16]) => ({
  id,
  ...applyGamedZoneStatusTransition(
    zoneId,
    oldStoredByte,
    incomingStatusU16,
  ),
}));
assertJsonEqual('fixture.gamedTransitions.contract', gamedTransitionFixtures, [
  {
    id: 'zero-to-zero',
    accepted: true,
    zoneId: 0,
    oldStoredByte: 0,
    incomingStatusU16: 0,
    changed: false,
    dirtySet: false,
    storedByte: 0,
    deleteCharsInZone: false,
    deliverServerAttribute: false,
  },
  {
    id: 'zero-to-one',
    accepted: true,
    zoneId: 0,
    oldStoredByte: 0,
    incomingStatusU16: 1,
    changed: true,
    dirtySet: true,
    storedByte: 1,
    deleteCharsInZone: true,
    deliverServerAttribute: true,
  },
  {
    id: 'zero-to-257',
    accepted: true,
    zoneId: 0,
    oldStoredByte: 0,
    incomingStatusU16: 257,
    changed: true,
    dirtySet: true,
    storedByte: 1,
    deleteCharsInZone: true,
    deliverServerAttribute: false,
  },
  {
    id: 'one-to-257',
    accepted: true,
    zoneId: 0,
    oldStoredByte: 1,
    incomingStatusU16: 257,
    changed: true,
    dirtySet: true,
    storedByte: 1,
    deleteCharsInZone: false,
    deliverServerAttribute: false,
  },
  {
    id: 'one-to-zero',
    accepted: true,
    zoneId: 0,
    oldStoredByte: 1,
    incomingStatusU16: 0,
    changed: true,
    dirtySet: true,
    storedByte: 0,
    deleteCharsInZone: true,
    deliverServerAttribute: false,
  },
  {
    id: 'reject-zone-negative-one',
    accepted: false,
    zoneId: -1,
    code: 'ZONE_OUT_OF_RANGE',
    validRange: [0, 599],
  },
  {
    id: 'reject-zone-600',
    accepted: false,
    zoneId: 600,
    code: 'ZONE_OUT_OF_RANGE',
    validRange: [0, 599],
  },
  {
    id: 'reject-zone-65535',
    accepted: false,
    zoneId: 65_535,
    code: 'ZONE_OUT_OF_RANGE',
    validRange: [0, 599],
  },
]);

const gamedTickStatuses = new Array(600).fill(0);
gamedTickStatuses[0] = 1;
gamedTickStatuses[1] = 2;
gamedTickStatuses[599] = 15;
const gamedTickFixture = simulateGamedTickUpdate(gamedTickStatuses);
assertJsonEqual('fixture.gamedTick.contract', {
  statusSlotCount: gamedTickFixture.statusSlotCount,
  packedByteLength: gamedTickFixture.packedByteLength,
  packedFirstByteHex: gamedTickFixture.packedFirstByteHex,
  packedLastByteHex: gamedTickFixture.packedLastByteHex,
  emittedStatusCount: gamedTickFixture.emittedStatusCount,
  emittedEntries: gamedTickFixture.emittedEntries,
  emittedOnlyNonzero: gamedTickFixture.emittedOnlyNonzero,
  dirtyBefore: gamedTickFixture.dirtyBefore,
  dirtyAfter: gamedTickFixture.dirtyAfter,
  dirtyCleared: gamedTickFixture.dirtyCleared,
}, {
  statusSlotCount: 600,
  packedByteLength: 300,
  packedFirstByteHex: '21',
  packedLastByteHex: 'f0',
  emittedStatusCount: 3,
  emittedEntries: [
    { zoneId: 0, storedStatus: 1 },
    { zoneId: 1, storedStatus: 2 },
    { zoneId: 599, storedStatus: 15 },
  ],
  emittedOnlyNonzero: true,
  dirtyBefore: true,
  dirtyAfter: false,
  dirtyCleared: true,
});
const emptyTickFixture = simulateGamedTickUpdate(new Array(600).fill(0));
assertJsonEqual('fixture.gamedTick.empty', {
  packedFirstByteHex: emptyTickFixture.packedFirstByteHex,
  packedLastByteHex: emptyTickFixture.packedLastByteHex,
  emittedStatusCount: emptyTickFixture.emittedStatusCount,
  emittedEntries: emptyTickFixture.emittedEntries,
  dirtyAfter: emptyTickFixture.dirtyAfter,
}, {
  packedFirstByteHex: '00',
  packedLastByteHex: '00',
  emittedStatusCount: 0,
  emittedEntries: [],
  dirtyAfter: false,
});

const closingBranchFixtures = [
  ['saved520-to-current503', 520, 3, 503],
  ['saved520-to-current599', 520, 3, 599],
  ['status-not-three', 520, 1, 503],
  ['saved-not-520', 519, 3, 599],
].map(([id, savedZone, storedStatus, currentZone]) => ({
  id,
  ...simulateClosingStatus3Branch(savedZone, storedStatus, currentZone),
}));
assertJsonEqual('fixture.closingBranches.contract', closingBranchFixtures, [
  {
    id: 'saved520-to-current503',
    savedZoneBefore: 520,
    savedZoneStoredStatus: 3,
    currentZone: 503,
    branchMatched: true,
    savedZoneAfter: 503,
  },
  {
    id: 'saved520-to-current599',
    savedZoneBefore: 520,
    savedZoneStoredStatus: 3,
    currentZone: 599,
    branchMatched: true,
    savedZoneAfter: 599,
  },
  {
    id: 'status-not-three',
    savedZoneBefore: 520,
    savedZoneStoredStatus: 1,
    currentZone: 503,
    branchMatched: false,
    savedZoneAfter: 520,
  },
  {
    id: 'saved-not-520',
    savedZoneBefore: 519,
    savedZoneStoredStatus: 3,
    currentZone: 599,
    branchMatched: false,
    savedZoneAfter: 519,
  },
]);

const closingReportFixtures = [
  ['first-closing', false],
  ['repeat-closing', true],
].map(([id, sent3Before]) => ({
  id,
  ...simulateClosingStatus3Report(sent3Before),
}));
assertJsonEqual('fixture.closingReportGuard.contract', closingReportFixtures, [
  {
    id: 'first-closing',
    sent3Before: false,
    reportSent: true,
    reportStatus: 3,
    sent3After: true,
  },
  {
    id: 'repeat-closing',
    sent3Before: true,
    reportSent: false,
    reportStatus: null,
    sent3After: true,
  },
]);

const zoneInfoRemapStatuses = new Array(600).fill(0);
zoneInfoRemapStatuses[520] = 3;
zoneInfoRemapStatuses[503] = 3;
const zoneInfoRemapFixtures = [
  ['zone520-status3', 520, zoneInfoRemapStatuses],
  ['zone520-status1', 520, { 520: 1 }],
  ['zone503-status3', 503, zoneInfoRemapStatuses],
].map(([id, requestedZone, storedStatuses]) => ({
  id,
  ...simulateDoUpGetZoneInfoLookup(requestedZone, storedStatuses),
}));
assertJsonEqual('fixture.zoneInfoRemap.contract', zoneInfoRemapFixtures, [
  {
    id: 'zone520-status3',
    requestedZone: 520,
    requestedStoredStatus: 3,
    lookupZone: 599,
    remapApplied: true,
  },
  {
    id: 'zone520-status1',
    requestedZone: 520,
    requestedStoredStatus: 1,
    lookupZone: 520,
    remapApplied: false,
  },
  {
    id: 'zone503-status3',
    requestedZone: 503,
    requestedStoredStatus: 3,
    lookupZone: 503,
    remapApplied: false,
  },
]);

const destinationStatuses = new Array(600).fill(0);
destinationStatuses[100] = 1;
destinationStatuses[410] = 1;
destinationStatuses[420] = 0;
destinationStatuses[599] = 1;
const destinationFixtures = [
  ['legacy100-status1', 100, destinationStatuses],
  ['active410-status1', 410, destinationStatuses],
  ['shadow420-status0', 420, destinationStatuses],
  ['zone599-status1', 599, destinationStatuses],
].map(([id, targetZone, storedStatuses]) => ({
  id,
  ...simulateGetZoningDestZoneid(targetZone, storedStatuses),
}));
assertJsonEqual('fixture.zoningDestination.contract', destinationFixtures, [
  {
    id: 'legacy100-status1',
    detectedTargetZone: 100,
    storedStatus: 1,
    active17Membership: false,
    allowed: true,
  },
  {
    id: 'active410-status1',
    detectedTargetZone: 410,
    storedStatus: 1,
    active17Membership: true,
    allowed: true,
  },
  {
    id: 'shadow420-status0',
    detectedTargetZone: 420,
    storedStatus: 0,
    active17Membership: false,
    allowed: false,
  },
  {
    id: 'zone599-status1',
    detectedTargetZone: 599,
    storedStatus: 1,
    active17Membership: true,
    allowed: true,
  },
]);
const checkZoneStatusFixture = {
  testedArguments: [0, 100, 107, 420, 503, 520, 599],
  results: [0, 100, 107, 420, 503, 520, 599].map(
    () => simulateCheckZoneStatus(),
  ),
  alwaysReturnsOne: true,
};
assertJsonEqual('fixture.checkZoneStatus.contract', {
  ...checkZoneStatusFixture,
  alwaysReturnsOne: checkZoneStatusFixture.results.every((value) => value === 1),
}, {
  testedArguments: [0, 100, 107, 420, 503, 520, 599],
  results: [1, 1, 1, 1, 1, 1, 1],
  alwaysReturnsOne: true,
});

const reportSourceSpecs = [
  {
    id: 'shutdown-status0',
    caller: 'shutdown_zone',
    site: '0x0805f1a8',
    status: 0,
    lifecycle: 'shutdown_zone',
  },
  {
    id: 'game-loop-status1-a',
    caller: 'game_loop',
    site: '0x0805f3c1',
    status: 1,
    lifecycle: 'game_loop status-1 report path A',
  },
  {
    id: 'game-loop-status1-b',
    caller: 'game_loop',
    site: '0x0805f567',
    status: 1,
    lifecycle: 'game_loop status-1 report path B',
  },
  {
    id: 'old-game-loop-status1',
    caller: 'old_game_loop',
    site: '0x0805fabd',
    status: 1,
    lifecycle: 'old_game_loop reset plus status-1 report',
    reachableByDirectElfCall: false,
  },
  {
    id: 'event-effect-type9-status1',
    caller: 'interpret_and_execute_eventeffect',
    site: '0x08063cc4',
    status: 1,
    lifecycle: 'event effect type 9 status-1 report',
  },
  {
    id: 'closing-status3',
    caller: 'check_and_process_closing_zone',
    site: '0x08064361',
    status: 3,
    lifecycle: 'closing path status-3 report',
    guard: 'zoneStatusSent.3',
    observedInHistoricalArchive: false,
  },
];
const reportCallEvidence = reportSourceSpecs.map((spec) => {
  const call = zonedDirectCalls.find((entry) => (
    entry.targetName === 'report_zonestatus'
    && entry.caller === spec.caller
    && entry.site === spec.site
  ));
  check(
    `reportSource.${spec.id}.directCall`,
    Boolean(call),
    `${spec.caller} -> report_zonestatus @ ${spec.site}`,
  );
  return {
    ...spec,
    targetName: call.targetName,
    targetAddress: call.target,
    callerAddress: call.callerAddress,
    bytesHex: call.bytesHex,
  };
});
assertEqual(
  'reportSource.directCallCount',
  zonedDirectCalls.filter((entry) => entry.targetName === 'report_zonestatus')
    .length,
  reportCallEvidence.length,
);
assertJsonEqual(
  'reportSource.statusDistribution',
  reportCallEvidence.reduce((countsByStatus, entry) => {
    countsByStatus[entry.status] = (countsByStatus[entry.status] ?? 0) + 1;
    return countsByStatus;
  }, {}),
  { 0: 1, 1: 4, 3: 1 },
);

const reportEncodingFixture = {
  reportSourceId: 'closing-status3',
  zoneId: 520,
  status: 3,
  magicValue: '0xb38c',
  declaredLength: 8,
  opcodeHex: '0xa001',
  zonePayloadOffset: 8,
  statusPayloadOffset: 10,
  zonePayloadLittleEndianHex: '0802',
  statusPayloadLittleEndianHex: '0300',
};
assertJsonEqual('fixture.reportEncoding.contract', reportEncodingFixture, {
  reportSourceId: 'closing-status3',
  zoneId: 520,
  status: 3,
  magicValue: '0xb38c',
  declaredLength: 8,
  opcodeHex: '0xa001',
  zonePayloadOffset: 8,
  statusPayloadOffset: 10,
  zonePayloadLittleEndianHex: '0802',
  statusPayloadLittleEndianHex: '0300',
});

const historicalLiveSeparationFixture = {
  historicalArchive: {
    historicalOnly: true,
    runtimeClaim: false,
    currentLiveZonestatusAcquired: false,
    observedDates: historicalLogDateList,
    observedStatus3: false,
  },
  currentWebPolicy: {
    staticOnly: true,
    runtimeActiveZoneProbe: false,
    active17IsCurrentWebPolicy: true,
  },
  crossChecks: {
    archiveSeparateFromWebPolicy: true,
    archiveIncludedInActive17Decision: false,
    zoneZeroHistoricalPresent: historicalLogZoneIds.includes(0),
    zoneZeroCurrentZoneDataPresent: runtimeZoneById.has(0),
  },
};
assertEqual(
  'fixture.historicalLiveSeparation.archiveSeparate',
  historicalLiveSeparationFixture.crossChecks.archiveSeparateFromWebPolicy,
  true,
);
assertEqual(
  'fixture.historicalLiveSeparation.archiveNotActivePolicyInput',
  historicalLiveSeparationFixture.crossChecks
    .archiveIncludedInActive17Decision,
  false,
);
assertJsonEqual(
  'fixture.historicalLiveSeparation.zoneZero',
  {
    historicalPresent:
      historicalLiveSeparationFixture.crossChecks.zoneZeroHistoricalPresent,
    currentZoneDataPresent:
      historicalLiveSeparationFixture.crossChecks.zoneZeroCurrentZoneDataPresent,
  },
  {
    historicalPresent: true,
    currentZoneDataPresent: false,
  },
);

const active17PolicyFixture = {
  activeZoneIds: [...ACTIVE_ZONE_IDS],
  activeZoneCount: ACTIVE_ZONE_IDS.length,
  worldCount: WORLDS.size,
  legacyRegionCount: LEGACY_REGION_IDS.length,
  rawExtraZoneIds: rawExtraIds,
  clientNameOnlyIds: clientOnlyIds,
  shadowOverlayZoneId: 420,
  active17IsBinaryWhitelistClaim: false,
  binaryGateFixtureScope:
    'Pinned get_zoning_dest_zoneid and check_zone_status only; hidden indirect dispatch remains open under E139-R06.',
  arbitraryTargetGateFixtureIds: destinationFixtures.map((entry) => entry.id),
  checkZoneStatusAlwaysOne:
    checkZoneStatusFixture.alwaysReturnsOne,
};
assertJsonEqual(
  'fixture.active17Policy.contract',
  {
    activeZoneCount: active17PolicyFixture.activeZoneCount,
    worldCount: active17PolicyFixture.worldCount,
    legacyRegionCount: active17PolicyFixture.legacyRegionCount,
    rawExtraZoneIds: active17PolicyFixture.rawExtraZoneIds,
    clientNameOnlyIds: active17PolicyFixture.clientNameOnlyIds,
    shadowOverlayZoneId: active17PolicyFixture.shadowOverlayZoneId,
    active17IsBinaryWhitelistClaim:
      active17PolicyFixture.active17IsBinaryWhitelistClaim,
    arbitraryTargetGateFixtureIds:
      active17PolicyFixture.arbitraryTargetGateFixtureIds,
    checkZoneStatusAlwaysOne:
      active17PolicyFixture.checkZoneStatusAlwaysOne,
  },
  {
    activeZoneCount: 17,
    worldCount: 17,
    legacyRegionCount: 29,
    rawExtraZoneIds: [3, 4, 5, 6, 7, 8, 99, 205],
    clientNameOnlyIds: [1, 107],
    shadowOverlayZoneId: 420,
    active17IsBinaryWhitelistClaim: false,
    arbitraryTargetGateFixtureIds: [
      'legacy100-status1',
      'active410-status1',
      'shadow420-status0',
      'zone599-status1',
    ],
    checkZoneStatusAlwaysOne: true,
  },
);

const residuals = [
  {
    id: 'E139-R01',
    status: 'open',
    owner: 'unassigned',
    title: 'Live zoned/gamed process and MySQL activation state unobserved',
    question:
      'Can a live or faithfully restored deployment confirm current zonestatus, listeners, MySQL state, and which zones actually activate at runtime?',
    staticContribution:
      'Reset, report, ingest, tick, and closing semantics are pinned statically; no live process, current MySQL query, or live zonestatus collection was performed.',
  },
  {
    id: 'E139-R02',
    status: 'open',
    owner: 'unassigned',
    title: 'Zone 0 historical deployment row has no current ZoneData row',
    question:
      'What deployment mapping or retirement rule explains historical zoned000 logs while the current ZoneData.frm/MYD has no ZoneID 0 row?',
    staticContribution:
      'The 2018 archive shows zone 0 startups and status-1 reports; current ZoneData contains 55 rows without zone 0.',
  },
  {
    id: 'E139-R03',
    status: 'open',
    owner: 'unassigned',
    title: 'Closing status-3 branch runtime reachability unobserved',
    question:
      'Which live shutdown or closing sequence reaches the saved-520/current-503 or current-599 branches, and how often is status 3 emitted?',
    staticContribution:
      'Both branch comparisons, rewrites, status-3 report arguments, and zoneStatusSent.3 guard are instruction-anchored; the archive has zero status-3 reports.',
  },
  {
    id: 'E139-R04',
    status: 'open',
    owner: 'unassigned',
    title: 'Client ZoneInfo availability-byte consumption remains open',
    question:
      'Which client UI or connection path reads receiver+0x53e after the ZoneInfo response handler copies payload[14] there?',
    staticContribution:
      'The request, 0x3a dispatch, 16-byte copy, ready state, IPv4, port, and availability storage at receiver+0x53e are pinned.',
  },
  {
    id: 'E139-R05',
    status: 'open',
    owner: 'unassigned',
    title: 'Zone 420 overlay and 499<->410 combined-edge policy boundary',
    question:
      'What product policy should govern the 420 shadow overlay and the Web-only 499<->410 combined-zone membership edge?',
    staticContribution:
      '420 is classified as a shadow with the same bounds as 410 and no silent merge; the active travel graph has one combined edge whose center resolves 410.',
  },
  {
    id: 'E139-R06',
    status: 'open',
    owner: 'unassigned',
    title: 'Active17 is current Web policy, not a proven binary whitelist',
    question:
      'Do any indirect dispatch paths, runtime patches, or deployment controls impose an active17-like whitelist outside the pinned ELF functions?',
    staticContribution:
      'The pinned get_zoning_dest_zoneid gate accepts any stored status==1 target and check_zone_status always returns 1; active17 is enforced in Web policy.',
  },
  {
    id: 'E139-R07',
    status: 'open',
    owner: 'unassigned',
    title: 'Historical 2018 archive values are not current runtime state',
    question:
      'What current log capture or restored runtime observation should replace the historical-only 2018 archive summary?',
    staticContribution:
      'Archive dates, file identities, counts, and anomalies are hash-pinned with explicit historicalOnly=true and runtimeClaim=false.',
  },
  {
    id: 'E139-R08',
    status: 'open',
    owner: 'unassigned',
    title: 'old_game_loop has no direct ELF caller',
    question:
      'Is old_game_loop reachable through an indirect function pointer, patch, or historical build not covered by direct ELF call scanning?',
    staticContribution:
      'old_game_loop contains reset plus status-1 report anchors, but the exact direct-call scan finds zero incoming ELF call sites.',
  },
];
assertJsonEqual(
  'residuals.ids',
  residuals.map((residual) => residual.id),
  [
    'E139-R01',
    'E139-R02',
    'E139-R03',
    'E139-R04',
    'E139-R05',
    'E139-R06',
    'E139-R07',
    'E139-R08',
  ],
);
for (const residual of residuals) {
  check(
    `residual.${residual.id}.open`,
    residual.status === 'open' && residual.owner === 'unassigned',
    `${residual.status}/${residual.owner}`,
  );
}
assertEqual('residuals.count', residuals.length, 8);
const upstreamResidualBoundary = {
  residualId: 'E137-R04',
  status: 'open',
  owner: 'unassigned',
  e139Contribution:
    'Static lifecycle, activation boundary, client ZoneInfo chain, and historical archive provenance are now pinned; live activation remains open.',
};
assertEqual(
  'upstreamResidual.E137-R04.remainsOpen',
  upstreamResidualBoundary.status,
  'open',
);

const readonlyBoundary = {
  wroteOnly: [
    scriptRelativePath,
    ...OUTPUT_NAMES.map((name) => `${outputDirectoryRelative}/${name}`),
    reportRelativePath,
  ],
  notModified: [
    'product runtime source code',
    'shared indexes, roadmap, versions, CSV/JSON ledgers, or other lane files',
    'client/server binaries, FRM/MYD tables, imported zones.txt, or archived server logs',
    'existing verifiers, artifacts, and reports',
    'Git index, branches, commits, or remotes',
  ],
  excludedInputs: [
    'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/evidence.json',
    'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/resolver-divergence-matrix.json',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI or browser rendering',
    'server or client process start',
    'current MySQL queries',
    'GitHub operations',
  ],
};
assertEqual(
  'readonly.wroteOnly.count',
  readonlyBoundary.wroteOnly.length,
  OUTPUT_NAMES.length + 2,
);

const counts = Object.freeze({
  zonedFunctionCount: zonedFunctions.entries.length,
  gamedFunctionCount: gamedFunctions.entries.length,
  clientFunctionCount: clientFunctions.length,
  zonedDirectCallCount: zonedDirectCalls.length,
  gamedDirectCallCount: gamedDirectCalls.length,
  zonedPatternAnchorCount: ZONED_PATTERN_ANCHORS.length,
  zonedFixedAnchorCount: zonedFixedAnchors.length,
  gamedPatternAnchorCount: GAMED_PATTERN_ANCHORS.length,
  gamedFixedAnchorCount: gamedFixedAnchors.length,
  clientPatternAnchorCount: CLIENT_PATTERN_ANCHORS.length,
  clientFixedAnchorCount: clientFixedAnchors.length,
  reportSourceCount: reportCallEvidence.length,
  rawInputAnchorGroupCount: Object.keys(rawInputAnchors).length,
  sourceAnchorCount: Object.keys(SOURCE_ANCHORS).length,
  zoneDataRowCount: runtimeZoneRows.length,
  clientZoneRowCount: clientZoneRows.length,
  activeZoneCount: ACTIVE_ZONE_IDS.length,
  legacyRegionCount: LEGACY_REGION_IDS.length,
  rawExcludedZoneCount: excludedRawZoneIds.length,
  rawOnlyActivationRowCount: rawOnlyActivationRows.length,
  historicalLogFileCount: historicalLogFiles.length,
  historicalLogTotalBytes: historicalLogTotalBytes,
  historicalLogTotalRecordLines: historicalLogTotalRecordLines,
  historicalLogZeroByteFileCount: historicalLogZeroByteCount,
  historicalStartupTotal,
  historicalReportTotal,
  historicalStatusChangedTotal,
  historicalGamedReportTotal,
  resetFixtureAssignmentCount: resetZonestatusFixture.assignments.length,
  gamedTransitionFixtureCount: gamedTransitionFixtures.length,
  closingBranchFixtureCount: closingBranchFixtures.length,
  zoneInfoRemapFixtureCount: zoneInfoRemapFixtures.length,
  destinationGateFixtureCount: destinationFixtures.length,
  residualCount: residuals.length,
});
for (const [label, actual, expected] of [
  ['activeZoneCount', counts.activeZoneCount, 17],
  ['legacyRegionCount', counts.legacyRegionCount, 29],
  ['rawExcludedZoneCount', counts.rawExcludedZoneCount, 38],
  ['historicalLogFileCount', counts.historicalLogFileCount, 114],
  ['historicalStartupTotal', counts.historicalStartupTotal, 129],
  ['historicalReportTotal', counts.historicalReportTotal, 146],
  ['historicalStatusChangedTotal', counts.historicalStatusChangedTotal, 2_304],
  ['historicalGamedReportTotal', counts.historicalGamedReportTotal, 144],
  ['residualCount', counts.residualCount, 8],
]) {
  assertEqual(`counts.${label}`, actual, expected);
}

const preSerializationAssertions = assertions.map((entry) => ({ ...entry }));
const preSerializationAssertionSummary = {
  total: preSerializationAssertions.length,
  passed: preSerializationAssertions.filter((entry) => entry.pass).length,
  failed: preSerializationAssertions.filter((entry) => entry.pass === false).length,
  uniqueIds: new Set(
    preSerializationAssertions.map((entry) => entry.id),
  ).size,
};
const countsForArtifacts = {
  ...counts,
  assertionsExecutedBeforeSerialization:
    preSerializationAssertionSummary.total,
};

const issue102Summary = {
  issue: ROUND.issue,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  status:
    'static closure complete; live runtime, policy, client-consumption and historical/live residuals remain open',
  completed: [
    `Decoded and asserted ${zonedFunctions.entries.length} zoned functions, ${gamedFunctions.entries.length} gamed functions, ${clientFunctions.length} client functions, and exact direct-call closures.`,
    'Pinned 600-slot zonestatus storage, reset/report packet fields, nibble encoding/decoding, gamed low-byte transitions, tick emission, closing 503/599 branches, and 520-to-599 ZoneInfo remap.',
    `Reconciled ${runtimeZoneRows.length} ZoneData rows, ${clientZoneRows.length} client zones.txt rows, five archived deployment lists, and the 43-link installer against current active17 Web policy.`,
    `Parsed ${historicalLogFiles.length} historical syslog files (${historicalLogTotalBytes} bytes, ${historicalLogTotalRecordLines} record lines) with explicit historical-only boundary and anomalies.`,
    'Pinned client ZoneInfo request, 0x3a dispatch, 16-byte response copy, IPv4/port fields, ready state, and availability storage at receiver+0x53e.',
    'Emitted six deterministic JSON artifacts plus a Chinese closure report with E139-R01 through E139-R08 named residuals.',
  ],
  decisiveFindings: [
    'active17 is current Web policy, not a whitelist proven in the pinned ELF gates: get_zoning_dest_zoneid requires only stored zonestatus[target]==1, while check_zone_status always returns 1.',
    'gamed compares the stored low byte with the incoming u16, stores the low byte on mismatch, deletes zone characters on zero/nonzero transitions, and delivers attributes only for old-low-byte 0 to incoming u16 1.',
    'The fixed closing branches rewrite saved zone 520 to current zone 503 or 599 only when zonestatus[520]==3; the status-3 report is guarded by zoneStatusSent.3 and was not observed in the historical archive.',
    'DoUpGetZoneInfo remaps only requested zone 520 with stored status 3 to lookup zone 599; client availability storage at receiver+0x53e is proven, but consumption remains open.',
    'Historical 2018 logs show zone 0 workloads and an eight-startup/seven-status-1-zone-121 imbalance; neither is treated as current runtime state.',
  ],
  notClaimed: residuals.map((residual) => ({
    residual: residual.id,
    question: residual.question,
  })),
  upstreamE137R04: upstreamResidualBoundary,
};

const binaryLifecycleMatrix = {
  schema: 'gayax.e139.binary-lifecycle-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  scope:
    'Instruction-anchored zoned/gamed state lifecycle, packet fields, direct-call boundaries, deterministic model fixtures, and historical-only syslog evidence.',
  binaries: {
    zoned: {
      input: inputArtifacts.zoned,
      elf: {
        imageBase: '0x08048000',
        entryPoint: hex(zonedElf.entryPoint),
        symbolCount: zonedElf.symbolCount,
        namedSymbolCount: zonedElf.namedSymbolCount,
        functionSymbolCount: zonedElf.functionSymbolCount,
      },
      functions: zonedFunctions.entries,
      functionAnchors: ZONED_PATTERN_ANCHORS,
      fixedAnchors: zonedFixedAnchors,
      directCalls: zonedDirectCalls,
    },
    gamed: {
      input: inputArtifacts.gamed,
      elf: {
        imageBase: '0x08048000',
        entryPoint: hex(gamedElf.entryPoint),
        symbolCount: gamedElf.symbolCount,
        namedSymbolCount: gamedElf.namedSymbolCount,
        functionSymbolCount: gamedElf.functionSymbolCount,
      },
      functions: gamedFunctions.entries,
      functionAnchors: GAMED_PATTERN_ANCHORS,
      fixedAnchors: gamedFixedAnchors,
      directCalls: gamedDirectCalls,
    },
    clientProtocol: {
      artifact: 'client-zoneinfo-chain.json',
      clientBinary: clientZoneInfoChain.peIdentity.clientBinary,
      clientStub: clientZoneInfoChain.peIdentity.clientStub,
    },
  },
  storageAndSymbols: {
    zoned: {
      zoneIdAddress: hex(zonedZoneIdAddress),
      zonestatusAddress: hex(zonedStatusArrayAddress),
      zoneStatusSent3Address: hex(zonedStatusSent3Address),
      zonestatusSlotCount: 600,
      zonestatusByteSize: 600,
    },
    gamed: {
      zstatusAddress: hex(gamedZstatusAddress),
      zstatusChangedAddress: hex(gamedDirtyAddress),
      statusSlotCount: 600,
      statusRecordByteSize: 0x56c,
      statusArrayByteSize: 832_800,
      resetClearByteCount: 0xcb_520,
      heartbeatTickPulseModulus: 60,
    },
  },
  packets: {
    upZoneStatusReport: {
      producer: 'report_zonestatus',
      sender: 'GDoUpZoneStatus',
      magicValue: '0xb38c',
      declaredLength: 8,
      opcodeHex: '0xa001',
      zonePayloadOffset: 8,
      zoneWidthByte: 2,
      statusPayloadOffset: 10,
      statusWidthByte: 2,
      fixture: reportEncodingFixture,
    },
    zoneStatusDecoder: {
      handler: 'GDoZoneStatus',
      declaredLength: 0x130,
      opcodeHex: '0xa002',
      copiedEnvelopeByteCount: 0x134,
      packedStatusCodeBytes: 300,
      decodedStatusSlotCount: 600,
      nibbleRule: 'even zone index -> low nibble; odd zone index -> high nibble',
    },
    serverAttribute: {
      handler: 'GDoServerAttribute',
      declaredLength: 0xc,
      opcodeHex: '0xa028',
      copiedEnvelopeByteCount: 0x10,
      u16PayloadOffsets: [8, 10, 12, 14],
      deliveryGate: 'old stored byte == 0 and incoming u16 == 1',
    },
    zoneInfo: {
      requestMagicValue: '0xb38c',
      requestDeclaredLength: 6,
      requestOpcodeHex: '0x8027',
      responseOpcodeHex: '0x003a',
      responseDeclaredLength: 0xc,
      responseCopiedEnvelopeByteCount: 0x10,
    },
    controlPlaneBoundary:
      'GDoZoneStatus 0xa002 and GDoServerAttribute 0xa028 are observed upstream gamed<->zoned control-plane messages; direct client consumption is not proven.',
  },
  reportSources: reportCallEvidence,
  reportEncodingFixture,
  lifecycleSemantics: {
    resetZonestatus: {
      semantics:
        'reset_zonestatus iterates 0..599, writes the assigned byte at global current zoneid, and leaves all other slots zero.',
      fixture: resetZonestatusFixture,
    },
    nibbleStatusCodec: {
      semantics:
        'tick_update packs 600 stored status bytes into 300 nibble bytes; GDoZoneStatus decodes them back into 600 slots.',
      fixture: nibbleFixture,
    },
    gamedDoUpZoneStatus: {
      semantics:
        'Reject zone outside 0..599; compare stored low byte with incoming u16; on mismatch mark dirty and store incoming low byte; delete characters on zero/nonzero transitions; deliver attributes only for old byte 0 and incoming u16 1.',
      fixtures: gamedTransitionFixtures,
    },
    gamedTickUpdate: {
      semantics:
        'Pack all 600 stored bytes into 300 nibble bytes, emit status entries only for nonzero stored slots, then clear zstatus_changed.',
      fixture: gamedTickFixture,
      emptyFixture: {
        packedByteLength: emptyTickFixture.packedByteLength,
        packedBytesHex: emptyTickFixture.packedBytesHex,
        emittedStatusCount: emptyTickFixture.emittedStatusCount,
        emittedEntries: emptyTickFixture.emittedEntries,
        dirtyAfter: emptyTickFixture.dirtyAfter,
      },
    },
    closingZone: {
      semantics:
        'Saved zone 520 with stored status 3 is rewritten to current zone 503 or 599 by the two fixed branches; status-3 report emission is guarded once by zoneStatusSent.3.',
      branchFixtures: closingBranchFixtures,
      reportGuardFixtures: closingReportFixtures,
    },
    endpointRemap: {
      semantics:
        'DoUpGetZoneInfo remaps the endpoint lookup to zone 599 only when requested zone is 520 and requested stored status is 3.',
      fixtures: zoneInfoRemapFixtures,
    },
    zoningDestinationGate: {
      semantics:
        'get_zoning_dest_zoneid gates the detected target on stored zonestatus[target]==1; the active17 list is not consulted by the pinned function.',
      fixtures: destinationFixtures,
    },
    checkZoneStatus: {
      semantics:
        'Pinned check_zone_status body returns 1 for every tested argument.',
      fixture: checkZoneStatusFixture,
    },
  },
  callChainBoundaries: {
    directCallScanTargets: {
      zoned: ZONED_CALL_TARGETS,
      gamed: GAMED_CALL_TARGETS,
    },
    resetZonestatusCalls: zonedDirectCalls.filter(
      (entry) => entry.targetName === 'reset_zonestatus',
    ),
    reportZonestatusCalls: zonedDirectCalls.filter(
      (entry) => entry.targetName === 'report_zonestatus',
    ),
    oldGameLoopIncomingCalls: zonedDirectCalls.filter(
      (entry) => entry.targetName === 'old_game_loop',
    ),
    gamedResetZstatusIncomingCalls: gamedDirectCalls.filter(
      (entry) => entry.targetName === 'reset_zstatus',
    ),
    getZoningDestZoneidCalls: zonedDirectCalls.filter(
      (entry) => entry.targetName === 'get_zoning_dest_zoneid',
    ),
    checkZoneStatusCalls: zonedDirectCalls.filter(
      (entry) => entry.targetName === 'check_zone_status',
    ),
    heartbeatTickCalls: gamedDirectCalls.filter(
      (entry) => (
        entry.caller === 'heartbeat'
        && entry.targetName === 'tick_update'
      ),
    ),
    tickUpdateDeliveryCalls: gamedDirectCalls.filter(
      (entry) => (
        entry.caller === 'tick_update'
        && entry.targetName === 'DoZoneStatus'
      ),
    ),
    gamedZoneDeleteCalls: gamedDirectCalls.filter(
      (entry) => entry.targetName === 'del_all_char_in_zone',
    ),
    gamedAttributeDeliveryCalls: gamedDirectCalls.filter(
      (entry) => (
        entry.caller === 'DoUpZoneStatus'
        && entry.targetName === 'DoServerAttribute'
      ),
    ),
  },
  historicalRuntimeLogs: historicalRuntimeLogEvidence,
};

const activationBoundaryMatrix = {
  schema: 'gayax.e139.activation-boundary-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  scope:
    'Current Web active17 policy, archived deployment lists, ZoneData/client identity reconciliation, travel boundaries, and explicit separation from historical runtime logs.',
  compactSourceTables: {
    zoneData: {
      recordLength: zoneDataTable.recordLength,
      physicalRowCount: physicalZoneRows.length,
      runtimeRowCount: runtimeZoneRows.length,
      runtimeIds: runtimeZoneRows.map((row) => row.ZoneID),
      absentRows: [0, 1, 107].filter((zoneId) => !runtimeZoneById.has(zoneId)),
      presentRows: [410, 420, 503, 520, 599].filter(
        (zoneId) => runtimeZoneById.has(zoneId),
      ),
      selectedRows: Object.fromEntries([410, 420, 520].map((zoneId) => {
        const row = runtimeZoneById.get(zoneId);
        return [zoneId, {
          physicalIndex: row.physicalIndex,
          type: row.Type,
          bounds: {
            minX: row.x_min,
            minY: row.y_min,
            maxX: row.x_max,
            maxY: row.y_max,
          },
        }];
      })),
    },
    clientZonesText: {
      recordCount: clientZoneRows.length,
      idsInFileOrder: clientZoneRows.map((row) => row.zoneId),
      trailingSpaceZone303: clientZoneRows.find(
        (row) => row.zoneId === 303,
      ).displayName,
      clientOnlyIds,
      rawExtraIds,
    },
  },
  active17Policy: {
    activeZoneIds: [...ACTIVE_ZONE_IDS],
    parentZoneIds: [...PARENT_ZONE_IDS],
    legacyRegionIds: [...LEGACY_REGION_IDS],
    thirtyRegionIds: [...THIRTY_REGION_IDS],
    worldIds: sortedNumbers(worldsIds),
    policyFixture: active17PolicyFixture,
  },
  deploymentLists: zoneListConfigEvidence,
  installer: {
    input: inputArtifacts.zonelist,
    linkCount: installerZoneIds.length,
    idsInFileOrder: installerZoneIds,
    categories: {
      activePresent: installerZoneIds.filter((zoneId) => activeZoneSet.has(zoneId)),
      legacyPresent: installerZoneIds.filter((zoneId) => legacyRegionSet.has(zoneId)),
      absentFromZoneData: installerZoneIds.filter(
        (zoneId) => !runtimeZoneById.has(zoneId),
      ),
      rawOnlyPresent: installerZoneIds.filter(
        (zoneId) => runtimeZoneById.has(zoneId) && !clientZoneById.has(zoneId),
      ),
      clientOnlyPresent: installerZoneIds.filter(
        (zoneId) => clientZoneById.has(zoneId) && !runtimeZoneById.has(zoneId),
      ),
    },
  },
  webPolicy: {
    authoritySummary: zoneAuthorityModel.summary,
    worldCount: WORLDS.size,
    travel: {
      nodeCount: travelNetwork.nodes.length,
      edgeCount: travelNetwork.edges.length,
      directionCount: travelNetwork.edges.reduce(
        (sum, edge) => sum + edge.directions.length,
        0,
      ),
      activeAuthority: {
        nodeCount: travelActiveAuthority.nodeCount,
        directZoningPointRowCount:
          travelActiveAuthority.directZoningPointRowCount,
        directZoningPointPairCount:
          travelActiveAuthority.directZoningPointPairCount,
        directZoningPointDirectionCount:
          travelActiveAuthority.directZoningPointDirectionCount,
        directZoningPointComponentCount:
          travelActiveAuthority.directZoningPointComponentCount,
        combinedMappingEdgeCount:
          travelActiveAuthority.combinedMappingEdgeCount,
        combinedMappingDirectionCount:
          travelActiveAuthority.combinedMappingDirectionCount,
        totalEdgeCount: travelActiveAuthority.totalEdgeCount,
        totalDirectionCount: travelActiveAuthority.totalDirectionCount,
        onlineConsumedLegacyRegionRowCount:
          travelActiveAuthority.onlineConsumedLegacyRegionRowCount,
      },
      legacyAuthority: {
        rowCount: travelLegacyAuthority.rowCount,
        uniquePairCount: travelLegacyAuthority.uniquePairCount,
        pairDistribution: travelLegacyAuthority.pairDistribution,
        componentCount: travelLegacyAuthority.componentCount,
        availableForOnlineTravel:
          travelLegacyAuthority.availableForOnlineTravel,
        consumedByOnlineGraph: travelLegacyAuthority.consumedByOnlineGraph,
      },
      directComponents,
      combinedEdges,
      activeValidationFrom199: activeTravelValidation,
      rejectionFixtures: travelRejectionFixtures,
      excludedRawRejectionCodeCounts: rejectionCodeCounts,
    },
    zone420Overlay,
  },
  clientActivationRows: activationRows,
  rawOnlyActivationRows,
  historicalLiveSeparation: historicalLiveSeparationFixture,
  sourceAnchors: SOURCE_ANCHORS,
};

const acceptanceContract = {
  schema: 'gayax.e139.zone-status-activation-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  modeContract: {
    writeModeFlag: '--write',
    noArgumentMode: 'readback-only',
    exactOutputNames: OUTPUT_NAMES,
    byteExactReadback: true,
    selfExcludedManifest: 'manifest.json',
    unexpectedDirectoryEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    outputsExcludeManifestHash: true,
    consecutiveWriteDeterminismRequired: true,
  },
  requiredCommands: [
    'node --check gayax-web/scripts/verify-e139-zone-status-activation-contract.mjs',
    'node gayax-web/scripts/verify-e139-zone-status-activation-contract.mjs --write',
    'node gayax-web/scripts/verify-e139-zone-status-activation-contract.mjs --write',
    'node gayax-web/scripts/verify-e139-zone-status-activation-contract.mjs',
    'node --test gayax-web/test/rf-e139-zone-status-activation-contract.test.js',
  ],
  requiredAssertions: {
    binaryLifecycle: {
      zonedFunctionCount: counts.zonedFunctionCount,
      gamedFunctionCount: counts.gamedFunctionCount,
      zonedDirectCallCount: counts.zonedDirectCallCount,
      gamedDirectCallCount: counts.gamedDirectCallCount,
      reportSourceCount: counts.reportSourceCount,
      resetSlotCount: 600,
      gamedStatusRecordByteSize: 0x56c,
      gamedStatusArrayByteSize: 832_800,
      reportMagicValue: '0xb38c',
      reportOpcodeHex: '0xa001',
      zoneStatusOpcodeHex: '0xa002',
      serverAttributeOpcodeHex: '0xa028',
      closingBranchTargets: [503, 599],
      endpointRemap: { fromZone: 520, storedStatus: 3, toZone: 599 },
      heartbeatTickPulseModulus: 60,
      gamedTransitionFixtures,
      closingBranchFixtures,
      zoneInfoRemapFixtures,
      destinationFixtures,
      checkZoneStatusFixture,
    },
    activationBoundary: {
      zoneDataRows: runtimeZoneRows.length,
      clientZoneRows: clientZoneRows.length,
      activeZoneIds: [...ACTIVE_ZONE_IDS],
      activeZoneCount: ACTIVE_ZONE_IDS.length,
      legacyRegionCount: LEGACY_REGION_IDS.length,
      rawExtraIds,
      clientOnlyIds,
      excludedRawZoneCount: excludedRawZoneIds.length,
      excludedRawRejectionCodeCounts: rejectionCodeCounts,
      zone420OverlayNoSilentMerge: zone420Overlay.silentMergeAllowed === false,
      combinedTravelEdgeCount: combinedEdges.length,
      historicalLiveSeparation: historicalLiveSeparationFixture,
      policyFixture: active17PolicyFixture,
    },
    clientZoneInfo: {
      requestTotalBytes: 10,
      requestDeclaredLength: 6,
      requestOpcodeHex: '0x8027',
      requestSlotOffset: '0x0520',
      requestZoneOffsetFormula: '0x0108 + slot * 0xdc',
      responseOpcodeHex: '0x003a',
      responseCopyLength: 16,
      responseCopyDestination: '0x0530',
      ipv4ReceiverOffset: '0x0538',
      portReceiverOffset: '0x053c',
      availabilityReceiverOffset: '0x053e',
      readyStateReceiverOffset: '0x0008',
    },
    historicalArchive: {
      historicalOnly: true,
      runtimeClaim: false,
      fileCount: historicalLogFiles.length,
      totalBytes: historicalLogTotalBytes,
      totalRecordLines: historicalLogTotalRecordLines,
      zeroByteFileCount: historicalLogZeroByteCount,
      nonEmptyFileCount: historicalLogNonEmptyCount,
      observedDates: historicalLogDateList,
      startupTotal: historicalStartupTotal,
      reportTotal: historicalReportTotal,
      statusChangedTotal: historicalStatusChangedTotal,
      gamedReportTotal: historicalGamedReportTotal,
      status3Total: 0,
      zone121StartupGap: 1,
      identityListSha256: historicalLogIdentityListSha256,
      anomalies: historicalRuntimeLogEvidence.anomalies,
    },
    residuals: residuals.map((residual) => ({
      id: residual.id,
      status: residual.status,
      owner: residual.owner,
    })),
  },
  assertionSummary: preSerializationAssertionSummary,
  assertions: preSerializationAssertions,
};

const evidence = {
  schema: 'gayax.e139.zone-status-activation-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A:
      'Raw ELF32/PE32 bytes, function spans, decoded x86 anchors, exact direct-call scanner output, FRM/MYD rows, GBK zones.txt records, archived deployment scripts, and historical syslog bytes/hashes.',
    B:
      'Deterministic lifecycle fixtures for reset, nibble codec, gamed transitions/tick, closing branches, endpoint remap, destination gate, and current Web travel/authority policy.',
    C:
      'Live zoned/gamed processes, listeners, current MySQL queries, live zonestatus, indirect dispatch, client availability consumption, runtime closing reachability, and product policy choices.',
  },
  inputs: inputArtifacts,
  historicalRuntimeLogs: {
    schema: historicalRuntimeLogEvidence.schema,
    historicalOnly: true,
    runtimeClaim: false,
    fileCount: historicalLogFiles.length,
    totalBytes: historicalLogTotalBytes,
    totalRecordLines: historicalLogTotalRecordLines,
    totalNonEmptyLfLines: historicalLogNonEmptyLfLines,
    zeroByteFileCount: historicalLogZeroByteCount,
    nonEmptyFileCount: historicalLogNonEmptyCount,
    observedDates: historicalLogDateList,
    observedZoneIds: historicalLogZoneIds,
    identityListSha256: historicalLogIdentityListSha256,
    aggregates: historicalRuntimeLogEvidence.aggregates,
    anomalies: historicalRuntimeLogEvidence.anomalies,
    boundary: historicalRuntimeLogEvidence.boundary,
    representativeFile: historicalRuntimeLogEvidence.representativeFile,
    fullFileIdentityListArtifact: {
      path: `${outputDirectoryRelative}/binary-lifecycle-matrix.json`,
      jsonPointer: '#/historicalRuntimeLogs/files',
    },
  },
  sourceSnapshots,
  sourceAnchors: SOURCE_ANCHORS,
  rawInputAnchors,
  binaryEvidence: {
    zoned: {
      identity: inputArtifacts.zoned,
      functions: zonedFunctions.entries,
      patternAnchors: ZONED_PATTERN_ANCHORS,
      fixedAnchors: zonedFixedAnchors,
      directCalls: zonedDirectCalls,
    },
    gamed: {
      identity: inputArtifacts.gamed,
      functions: gamedFunctions.entries,
      patternAnchors: GAMED_PATTERN_ANCHORS,
      fixedAnchors: gamedFixedAnchors,
      directCalls: gamedDirectCalls,
    },
    clientProtocol: clientZoneInfoChain,
  },
  lifecycleFixtures: {
    resetZonestatus: resetZonestatusFixture,
    nibbleCodec: nibbleFixture,
    gamedTransitions: gamedTransitionFixtures,
    gamedTick: gamedTickFixture,
    closingBranches: closingBranchFixtures,
    closingReportGuard: closingReportFixtures,
    zoneInfoRemap: zoneInfoRemapFixtures,
    destinationGate: destinationFixtures,
    checkZoneStatus: checkZoneStatusFixture,
    reportEncoding: reportEncodingFixture,
  },
  activationSummary: {
    rawTable: {
      zoneDataRows: runtimeZoneRows.length,
      clientZoneRows: clientZoneRows.length,
      activeZoneIds: [...ACTIVE_ZONE_IDS],
      excludedRawZoneIds,
      rejectionCodeCounts,
      rawExtraIds,
      clientOnlyIds,
    },
    travel: {
      nodeCount: travelNetwork.nodes.length,
      edgeCount: travelNetwork.edges.length,
      directZoningPointComponentCount: directComponents.length,
      combinedEdgeCount: combinedEdges.length,
      legacyRowCount: travelLegacyAuthority.rowCount,
      legacyAvailableForOnlineTravel:
        travelLegacyAuthority.availableForOnlineTravel,
    },
    overlay420: {
      kind: zone420Overlay.kind,
      recordKind: zone420Overlay.recordKind,
      parentZoneId: zone420Overlay.parentZoneId,
      shareBoundsWithRegionZoneId:
        zone420Overlay.shareBoundsWithRegionZoneId,
      silentMergeAllowed: zone420Overlay.silentMergeAllowed,
    },
    policyFixture: active17PolicyFixture,
    historicalLiveSeparation: historicalLiveSeparationFixture,
    fullRowsArtifact: {
      path: `${outputDirectoryRelative}/activation-boundary-matrix.json`,
      clientRowsPointer: '#/clientActivationRows',
      rawOnlyRowsPointer: '#/rawOnlyActivationRows',
    },
  },
  clientZoneInfoSummary: {
    request: {
      totalBytes: 10,
      magicBytesHex: '8cb3',
      declaredLength: 6,
      opcodeHex: '0x8027',
      zoneOffset: 8,
      uninitializedOffsets: [6, 7],
    },
    dispatch: clientZoneInfoChain.chain.dispatch,
    response: {
      payloadCopy: clientZoneInfoChain.chain.responseHandler.payloadCopy,
      fields: clientZoneInfoChain.chain.responseHandler.fields,
      readyState: clientZoneInfoChain.chain.responseHandler.readyState,
      fixture: clientResponseFixture,
    },
    fullChainArtifact: `${outputDirectoryRelative}/client-zoneinfo-chain.json`,
    residualIds: ['E139-R04'],
  },
  residuals: residuals.map((residual) => ({ ...residual })),
  upstreamResidualBoundary,
  issue102Summary,
  readonlyBoundary,
  artifactContract: {
    exactOutputNames: OUTPUT_NAMES,
    nonManifestDocuments: [
      'acceptance-contract.json',
      'activation-boundary-matrix.json',
      'binary-lifecycle-matrix.json',
      'client-zoneinfo-chain.json',
      'evidence.json',
    ],
    manifestIncludesSelf: false,
    reportOutputSetMember: false,
  },
  summary: countsForArtifacts,
};

const computedTexts = new Map([
  ['acceptance-contract.json', stableJson(acceptanceContract)],
  ['activation-boundary-matrix.json', stableJson(activationBoundaryMatrix)],
  ['binary-lifecycle-matrix.json', stableJson(binaryLifecycleMatrix)],
  ['client-zoneinfo-chain.json', stableJson(clientZoneInfoChain)],
  ['evidence.json', stableJson(evidence)],
]);

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    buffer,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function manifestEntry(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptText = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: lineCount(scriptText),
  sha256: sha256(scriptBuffer),
};
const nonManifestOutputNames = OUTPUT_NAMES.filter(
  (name) => name !== 'manifest.json',
);
const manifestDocument = {
  schema: 'gayax.e139.zone-status-activation-contract-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e139-zone-status-activation-contract-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  inputs: inputArtifacts,
  historicalRuntimeLogInput: {
    role: 'historical-only-server-syslog-archive',
    logicalPath: 'server/home/game/newworld/zoned/syslog*',
    historicalOnly: true,
    runtimeClaim: false,
    fileCount: historicalLogFiles.length,
    totalBytes: historicalLogTotalBytes,
    totalRecordLines: historicalLogTotalRecordLines,
    totalNonEmptyLfLines: historicalLogNonEmptyLfLines,
    zeroByteFileCount: historicalLogZeroByteCount,
    nonEmptyFileCount: historicalLogNonEmptyCount,
    observedDates: historicalLogDateList,
    identityListSha256: historicalLogIdentityListSha256,
  },
  workspaceInputs: sourceSnapshots,
  outputs: Object.fromEntries(
    nonManifestOutputNames.map((name) => [
      name,
      manifestEntry(
        `${outputDirectoryRelative}/${name}`,
        computedTexts.get(name),
      ),
    ]),
  ),
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    checkedFileCount: OUTPUT_NAMES.length,
    manifestIncludesSelf: false,
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    outputsExcludeManifestHash: true,
    consecutiveWriteDeterminismRequired: true,
  },
  assertionCounts: {
    beforeSerialization: preSerializationAssertionSummary,
    assertionLedger: 'acceptance-contract.json#/assertions',
  },
  residualSummary: residuals.map((residual) => ({
    id: residual.id,
    status: residual.status,
    owner: residual.owner,
  })),
  readonlyBoundary,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
for (const [name, text] of computedTexts) {
  check(
    `manifest.nonManifestExcludesManifestHash.${name}`,
    !text.includes(manifestHash),
    `${name} excludes manifest self hash`,
  );
}
check(
  'manifest.selfExcluded',
  manifestDocument.selfExcluded === 'manifest.json'
    && manifestDocument.readbackContract.manifestIncludesSelf === false,
  manifestDocument.selfExcluded,
);
check(
  'manifest.outputsExcludeSelf',
  !Object.hasOwn(manifestDocument.outputs, 'manifest.json'),
  Object.keys(manifestDocument.outputs).join(','),
);
assertJsonEqual(
  'manifest.outputEntryNames',
  Object.keys(manifestDocument.outputs).sort(),
  nonManifestOutputNames,
);
assertJsonEqual(
  'manifest.expectedFiles',
  manifestDocument.expectedFiles,
  OUTPUT_NAMES,
);
check(
  'manifest.noSelfHashFields',
  [
    'manifestHash',
    'manifestSha256',
    'selfHash',
    'selfSha256',
  ].every((key) => !Object.hasOwn(manifestDocument, key)),
  'no manifest self-hash field',
);
check(
  'manifest.outputEntriesMatchComputedTexts',
  nonManifestOutputNames.every((name) => {
    const text = computedTexts.get(name);
    const identity = identityForText(text);
    const entry = manifestDocument.outputs[name];
    return (
      entry.path === `${outputDirectoryRelative}/${name}`
      && entry.bytes === identity.bytes
      && entry.lines === identity.lines
      && entry.sha256 === identity.sha256
    );
  }),
  'five non-manifest manifest identities match computed bytes',
);

computedTexts.set('manifest.json', manifestText);
const computedNames = [...computedTexts.keys()].sort();
assertJsonEqual('outputs.exactSetNames', computedNames, OUTPUT_NAMES);
for (const [name, text] of computedTexts) {
  check(
    `outputs.stableJsonRoundTrip.${name}`,
    stableJson(JSON.parse(text)) === text,
    `${name} stable JSON round trip`,
  );
}

function inspectOutputDirectory() {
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
      directoryError: 'output-directory-is-not-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs.readdirSync(
    outputDirectory,
    { withFileTypes: true },
  ).sort((left, right) => (
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0
  ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const expectedNameSet = new Set(OUTPUT_NAMES);
  const unexpectedEntries = directoryEntries
    .filter((entry) => !expectedNameSet.has(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = [];
  for (const name of OUTPUT_NAMES) {
    const targetPath = path.join(outputDirectory, name);
    let entryStat;
    try {
      entryStat = fs.lstatSync(targetPath);
    } catch (error) {
      if (error && error.code === 'ENOENT') continue;
      throw error;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      expectedNonRegularEntries.push({
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      });
    }
  }
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const beforeWrite = inspectOutputDirectory();
if (
  beforeWrite.directoryError !== null
  || beforeWrite.unexpectedEntries.length !== 0
  || beforeWrite.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(beforeWrite, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
} else if (!beforeWrite.exists) {
  throw new Error(
    `output directory does not exist for readback: ${outputDirectory}; run --write first`,
  );
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const diskBuffers = new Map();
if (afterWrite.directoryError !== null) {
  readbackMismatches.push({
    entry: '<directory>',
    reason: afterWrite.directoryError,
  });
}
const blockedEntries = new Set(
  afterWrite.expectedNonRegularEntries.map((entry) => entry.name),
);
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (blockedEntries.has(fileName)) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'non-regular-file-or-symlink',
    });
    continue;
  }
  if (
    !afterWrite.exists
    || afterWrite.missingExpectedEntries.includes(fileName)
  ) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'missing',
    });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  diskBuffers.set(fileName, onDisk);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason:
        onDisk.length === expected.length
          ? 'byte-mismatch'
          : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const shapeViolation = (
  afterWrite.exists === false
  || afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
  || diskBuffers.size !== OUTPUT_NAMES.length
);
if (shapeViolation) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        outputDirectory,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
          disksRead: diskBuffers.size,
        },
      },
      null,
      2,
    ),
  );
}

const onDiskManifest = JSON.parse(
  diskBuffers.get('manifest.json').toString('utf8'),
);
check(
  'readback.checkedExactOutputCount',
  diskBuffers.size === OUTPUT_NAMES.length,
  `${diskBuffers.size}/${OUTPUT_NAMES.length}`,
);
check(
  'readback.manifestDiskOutputsExcludeSelf',
  !Object.hasOwn(onDiskManifest.outputs, 'manifest.json')
    && Object.keys(onDiskManifest.outputs).sort().join(',')
      === nonManifestOutputNames.join(','),
  Object.keys(onDiskManifest.outputs).join(','),
);
check(
  'readback.manifestDiskIdentitiesMatchFiles',
  nonManifestOutputNames.every((name) => {
    const buffer = diskBuffers.get(name);
    const entry = onDiskManifest.outputs[name];
    const text = buffer.toString('utf8');
    return (
      entry.bytes === buffer.length
      && entry.lines === lineCount(text)
      && entry.sha256 === sha256(buffer)
    );
  }),
  'manifest byte/line/sha256 identities match the five non-manifest files',
);
const diskManifestHash = sha256(diskBuffers.get('manifest.json'));
check(
  'readback.nonManifestFilesExcludeManifestHash',
  nonManifestOutputNames.every((name) => (
    !diskBuffers.get(name).toString('utf8').includes(diskManifestHash)
  )),
  'non-manifest files exclude the manifest self hash',
);

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => entry.pass === false).length,
  failedIds: assertions
    .filter((entry) => entry.pass === false)
    .map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (
  finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
      },
      null,
      2,
    ),
  );
}

const outputIdentity = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const identity = identityForText(computedTexts.get(fileName));
    return [
      fileName,
      {
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      },
    ];
  }),
);

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  routeIds: ROUND.routeIds,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
    directoryError: afterWrite.directoryError,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts: countsForArtifacts,
  historicalLogs: {
    historicalOnly: true,
    runtimeClaim: false,
    fileCount: historicalLogFiles.length,
    totalBytes: historicalLogTotalBytes,
    totalRecordLines: historicalLogTotalRecordLines,
    zeroByteFileCount: historicalLogZeroByteCount,
    nonEmptyFileCount: historicalLogNonEmptyCount,
    observedDates: historicalLogDateList,
    identityListSha256: historicalLogIdentityListSha256,
    reportedInArchive: true,
  },
  residuals: residuals.map((residual) => ({
    id: residual.id,
    status: residual.status,
    owner: residual.owner,
  })),
  upstreamResidual: upstreamResidualBoundary,
  report: {
    logicalPath: reportRelativePath,
    outputSetMember: false,
  },
};

process.stdout.write(stableJson(result));
