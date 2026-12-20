#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ACTIVE_ZONE_IDS,
  LEGACY_REGION_IDS,
  PARENT_ZONE_IDS,
  THIRTY_REGION_IDS,
  getPlayerSplitZoneId,
  getZoneAuthorityModel,
  isCombinedZone,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import { getTravelNetwork } from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';
import { loadHistoricalMapSourceSnapshot } from '../src/historical-map-source-snapshot.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 95,
  evidenceId: 'E137',
  issue: 98,
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-closure-complete-runtime-open',
  title:
    'E137 Zone resolver 47-center ownership and 43-divergence call-chain static closure',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath =
  'gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e137-zone-resolver-divergence-closure';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e137-zone-resolver-divergence-closure',
);
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-95-RR-06-RR-07-E137-Zone解析器47中心归属与43项发散调用链静态闭环.md';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--write')) {
  throw new Error(`unsupported arguments: ${args.join(' ')}`);
}
const writeMode = args.length === 1 && args[0] === '--write';

const OUTPUT_NAMES = Object.freeze([
  'acceptance-contract.json',
  'call-chain-domain-matrix.json',
  'evidence.json',
  'implementation-contract.json',
  'manifest.json',
  'resolver-divergence-matrix.json',
]);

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
const normalizeNumber = (value) => (Object.is(value, -0) ? 0 : value);
const round = (value, digits = 9) => {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return normalizeNumber(Math.round(Number(value) * factor) / factor);
};
const lineCount = (text) => (
  text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
);
const numericSort = (left, right) => Number(left) - Number(right);
const uniqueSortedNumbers = (values) => (
  [...new Set(values.map(Number))].sort(numericSort)
);
const relativeLogicalPath = (absolutePath) => (
  path.relative(repoRoot, absolutePath).replaceAll('\\', '/')
);
const inclusivePoint = (row, pointX, pointY) => (
  pointX >= row.x_min
  && pointX <= row.x_max
  && pointY >= row.y_min
  && pointY <= row.y_max
);
const midpoint = (minimum, maximum) => (
  normalizeNumber((Number(minimum) + Number(maximum)) / 2)
);

const assertions = [];
const assertionIds = new Set();
function check(assertionId, condition, detail = '') {
  if (assertionIds.has(assertionId)) {
    throw new Error(`duplicate assertion id: ${assertionId}`);
  }
  assertionIds.add(assertionId);
  const passed = Boolean(condition);
  assertions.push({ id: assertionId, pass: passed, detail: String(detail) });
  if (!passed) {
    throw new Error(`${assertionId}: ${detail}`);
  }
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
    filePath: path.join(
      os.tmpdir(),
      'gayax-re',
      'server',
      'home',
      'game',
      'newworld',
      'zoned',
      'zoned',
    ),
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
  },
  activeZoneList: {
    role: 'archived-server-zone-list-test',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'zone_list', 'test'),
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
  },
  contentJson: {
    role: 'workspace-derived-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    json: true,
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
  check(`input.${inputKey}.nonEmpty`, buffer.length > 0, `${buffer.length} bytes`);
  check(
    `input.${inputKey}.sha256MatchesRecompute`,
    digest === sha256(fs.readFileSync(spec.filePath)),
    digest,
  );
}

const SOURCE_SNAPSHOT_PATHS = Object.freeze([
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/client-map.js',
  'gayax-web/src/reference.js',
  'gayax-web/src/server.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/src/worlds.js',
  'gayax-web/public/app.js',
  'gayax-web/public/game-app.js',
  'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
  'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
  'gayax-web/scripts/audit-zone-authority-drift.mjs',
]);
const historicalSourceSnapshot = (() => {
  try {
    return loadHistoricalMapSourceSnapshot({ rootDirectory: repoRoot });
  } catch (error) {
    throw new Error(
      `historical source snapshot failed closed: ${error?.code ?? 'unknown'}: ${error?.message ?? String(error)}`,
    );
  }
})();
const historicalE137Sources = historicalSourceSnapshot.getSourceMap('e137');
const sourceTexts = new Map();
const sourceSnapshots = {};
for (const relativePath of SOURCE_SNAPSHOT_PATHS) {
  const historicalEntry = historicalE137Sources.get(relativePath);
  if (!historicalEntry) {
    throw new Error(`historical E137 source missing from snapshot: ${relativePath}`);
  }
  const buffer = historicalEntry.buffer;
  const text = buffer.toString('utf8');
  sourceTexts.set(relativePath, text);
  sourceSnapshots[relativePath] = {
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function sourceAnchor(assertionKey, relativePath, needle, minimumOccurrences = 1) {
  const text = sourceTexts.get(relativePath);
  if (text === undefined) {
    throw new Error(`source snapshot not loaded: ${relativePath}`);
  }
  const lines = text.split(/\r?\n/);
  const matches = [];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (lines[lineIndex].includes(needle)) {
      matches.push({
        line: lineIndex + 1,
        text: lines[lineIndex].trim(),
      });
    }
  }
  check(
    assertionKey,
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

function parseElf32(buffer) {
  check(
    'elf.magic',
    buffer.subarray(0, 4).toString('hex') === '7f454c46',
    buffer.subarray(0, 4).toString('hex'),
  );
  assertEqual('elf.class32', buffer[4], 1);
  assertEqual('elf.littleEndian', buffer[5], 1);
  assertEqual('elf.executable', buffer.readUInt16LE(16), 2);
  assertEqual('elf.i386', buffer.readUInt16LE(18), 3);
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
      alignment: buffer.readUInt32LE(headerOffset + 28),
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
  const symbolCount = symbolSection.size / symbolSection.entrySize;
  for (
    let symbolIndex = 0;
    symbolIndex < symbolCount;
    symbolIndex += 1
  ) {
    const symbolOffset =
      symbolSection.fileOffset + symbolIndex * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(symbolOffset);
    if (nameOffset === 0) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const name = buffer
      .subarray(nameStart, buffer.indexOf(0, nameStart))
      .toString('latin1');
    const info = buffer[symbolOffset + 12];
    const value = buffer.readUInt32LE(symbolOffset + 4);
    const size = buffer.readUInt32LE(symbolOffset + 8);
    if ((info & 15) === 2 && value !== 0) symbols.push({ name, value, size });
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
    throw new Error(`ELF VA ${hex(address)} is not file-backed`);
  }
  return {
    programHeaders,
    sections,
    symbols,
    symbolCount,
    virtualAddressToFileOffset,
  };
}

const zoned = inputBuffers.zoned;
const zonedElf = parseElf32(zoned);
const firstLoadHeader = zonedElf.programHeaders.find((header) => header.type === 1);
assertEqual('elf.firstLoad.virtualAddress', firstLoadHeader.virtualAddress, 0x0804_8000);
assertEqual('elf.firstLoad.fileOffset', firstLoadHeader.fileOffset, 0);
assertEqual('elf.symbolCount', zonedElf.symbolCount, 3_862);

function zonedSlice(address, size) {
  const fileOffset = zonedElf.virtualAddressToFileOffset(address);
  return zoned.subarray(fileOffset, fileOffset + size);
}

function zonedBytesAt(address, size) {
  return zonedSlice(address, size).toString('hex');
}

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
  if (!mnemonic) {
    return { length: 1, mnemonic: 'db', target: null };
  }
  return {
    length: Math.max(1, cursor - instructionStart),
    mnemonic,
    target,
  };
}

const ZONED_IMAGE_BASE = 0x0804_8000;

function findContainingZonedSymbol(site) {
  let bestMatch = null;
  for (const symbol of zonedElf.symbols) {
    if (symbol.size === 0) continue;
    if (site >= symbol.value && site < symbol.value + symbol.size) {
      if (!bestMatch || symbol.size < bestMatch.size) bestMatch = symbol;
    }
  }
  return bestMatch;
}

function scanZonedCallsTo(targetAddresses) {
  const targetSet = new Set(targetAddresses);
  const hitsBySite = new Map();
  for (const symbol of zonedElf.symbols) {
    if (!symbol.size) continue;
    let position = zonedElf.virtualAddressToFileOffset(symbol.value);
    const end = position + symbol.size;
    while (position < end) {
      const instruction = decodeInstruction(zoned, position, ZONED_IMAGE_BASE);
      const site = ZONED_IMAGE_BASE + position;
      if (
        instruction.mnemonic === 'call'
        && targetSet.has(instruction.target)
        && !hitsBySite.has(site)
      ) {
        const caller = findContainingZonedSymbol(site);
        hitsBySite.set(site, {
          site,
          siteHex: hex(site),
          target: instruction.target,
          targetHex: hex(instruction.target),
          caller: caller
            ? {
                name: caller.name,
                address: caller.value,
                addressHex: hex(caller.value),
                size: caller.size,
              }
            : null,
          bytesHex: zonedBytesAt(site, 5),
        });
      }
      position += instruction.length;
    }
  }
  return [...hitsBySite.values()].sort((left, right) => left.site - right.site);
}

const ZONED_FUNCTIONS = Object.freeze([
  ['get_player_locationid', 0x080e_6cc4, 110, '5521f482bf77c5da8b2c28b0306e28bbdb76f03d0d9cc856dac63ee53b8538c5'],
  ['is_combined_zone', 0x080e_6d34, 79, '5c08b29f4cfc6de594c6184133d08a19bbc6fcccf7644a53898106ae72c19351'],
  ['get_player_split_zoneid', 0x080e_6d84, 299, '5cb7d0b2402dc7035d56141f213986249b7f897e6a7cefed7b874b5128ade8ea'],
  ['get_zoneid_for_position', 0x080e_6eb0, 295, '36cbdf7274360174eafd12f9658da228a8e49abb131be6fe5f5573ffc2fc96d0'],
  ['get_zone_type', 0x080e_6fd8, 106, '469d44b1533f14acc7d320e3170b80a32dd7ec626c0b7602a1524a9cc9cd3930'],
  ['adjust_current_zone_location', 0x0807_2d34, 266, 'f7ce0716d38e9c8c4f29e56d6e595c877b216d4b5f3caf8da4e9a40cafb818ec'],
  ['adjust_current_zone_location_97', 0x0807_2e40, 298, 'e9bd359f0ad8add8abe75e650412fbec674258684f402a2a65054f15b6d0fc69'],
  ['GDoWhoList', 0x0807_2f6c, 240, '30f7aaafd6ecabb9f845e2f59a73a91a8f48b0ae446fcdc96ba006733403ab04'],
  ['GDoWhoList97', 0x0807_305c, 244, '90e239b4c146e712399ab3268257693358dfb224eb0817a83196a6bc02d8b849'],
  ['DoWhoList', 0x0807_32dc, 144, 'd48305d47d717f8adadbc8b902a537cec6e9f205fafbc4b5a9bf652f6ec39b17'],
  ['DoWhoList97', 0x0807_336c, 144, 'c5c621d4a06318d96ed005f55de03812689f8147e7d407203e8f829eb7820e37'],
  ['interpret_single', 0x0806_8820, 9_544, '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198'],
  ['process_UpGetCharList', 0x080e_061c, 1_790, '014437e002fb07ffcc6374dfca50261ac1511dd7fef3ac15396db23ed2ebdd85'],
  ['DoUpGetCharList2', 0x080e_0d1c, 39, '5aea80fcbfd63986eefd74bee4cc027b5669cc4d4ea8d8fe22162ae1c7bc2cc8'],
  ['DoUpGetCharList3', 0x080e_0d44, 522, '5be5f3d9b9620cda8631478dcf96a3a1740f2ecb773ba5984bf9c109ccc4a25d'],
  ['DoCharList2', 0x080e_1a58, 144, 'a5c1f1217a4c88a8131d35374f6dd909909b8680f716c1ce54681e766b33fe0f'],
  ['perform_localspawn', 0x0809_2c04, 710, 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76'],
  ['heartbeat', 0x0806_32b0, 419, 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa'],
  ['get_zoning_dest_zoneid', 0x080e_5b88, 753, '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1'],
  ['do_spawn_enter_newzone', 0x0809_298c, 532, 'bdb7a2121da55d6ff005f8e5a0ee6311fa46aba0e437f24479ddaac58dfd19e7'],
  ['spawn_goto_zone', 0x080e_60c0, 612, 'b469d881538c34c6b725d5983978baab6546f94fe391a8df1f1ad3477058e065'],
  ['spawn_goto_zone_safepoint', 0x080e_6324, 916, '71e4217551749cf63872d929ad3df03fc8e9abf1c8bef830a093b2489ecd1f06'],
  ['get_zone_ip_port', 0x080e_5fac, 129, 'dc8eaf793ddeba1405e92cef5c7fd25c87fa16e2e0c271ce9d6814365bab7e34'],
  ['locate_player_zoneid_area', 0x0811_46e0, 433, 'ffa454a8920f7da2ff6ee891c42a14dd381e163fee2d776d56416461f217bb11'],
  ['send_enter_zone', 0x080e_6748, 241, '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9'],
  ['process_UpEnterZone', 0x0806_b7d4, 3_256, '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55'],
  ['DoUpEnterZone', 0x0806_b778, 32, '7fc98ac9f3aabac85d29733dcad4c0a64136ba90733100dfa6ee8cbfea8c2987'],
  ['DoUpEnterZone2', 0x0806_b798, 58, 'f0d04299b86bd49af81286199a5e2a8d6a25025e5f2c884d5ba99405d3713441'],
  ['DoEnterZone', 0x080e_5f1c, 141, 'eec347f4b99aa4ac17ff0c1974dc49a8df850c5b793912b829a31890a0798066'],
]);

const zonedFunctionEvidence = [];
for (const [functionName, address, size, expectedSha256] of ZONED_FUNCTIONS) {
  const symbolMatches = zonedElf.symbols.filter((symbol) => (
    symbol.name === functionName
    && symbol.value === address
    && symbol.size === size
  ));
  check(
    `function.${functionName}.symbol`,
    symbolMatches.length >= 1,
    `${symbolMatches.length} symbol(s)`,
  );
  const functionBytes = zonedSlice(address, size);
  const digest = sha256(functionBytes);
  assertEqual(`function.${functionName}.sha256`, digest, expectedSha256);
  zonedFunctionEvidence.push({
    name: functionName,
    address: hex(address),
    size,
    sha256: digest,
    entryFirst16Hex: functionBytes.subarray(0, 16).toString('hex'),
  });
}

const DIRECT_CALL_SPECS = Object.freeze([
  {
    id: 'get_player_locationid',
    target: 0x080e_6cc4,
    sites: [0x0807_1288, 0x0807_2dca, 0x0807_2ee6],
    callers: [
      ['register_wholist', 0x0807_123c],
      ['adjust_current_zone_location', 0x0807_2d34],
      ['adjust_current_zone_location_97', 0x0807_2e40],
    ],
  },
  {
    id: 'is_combined_zone',
    target: 0x080e_6d34,
    sites: [0x0807_2e01, 0x0807_2f25],
    callers: [
      ['adjust_current_zone_location', 0x0807_2d34],
      ['adjust_current_zone_location_97', 0x0807_2e40],
    ],
  },
  {
    id: 'get_player_split_zoneid',
    target: 0x080e_6d84,
    sites: [0x0807_2e15, 0x0807_2f39],
    callers: [
      ['adjust_current_zone_location', 0x0807_2d34],
      ['adjust_current_zone_location_97', 0x0807_2e40],
    ],
  },
  {
    id: 'adjust_current_zone_location',
    target: 0x0807_2d34,
    sites: [0x0807_3038],
    callers: [['GDoWhoList', 0x0807_2f6c]],
  },
  {
    id: 'adjust_current_zone_location_97',
    target: 0x0807_2e40,
    sites: [0x0807_312c],
    callers: [['GDoWhoList97', 0x0807_305c]],
  },
  {
    id: 'GDoWhoList',
    target: 0x0807_2f6c,
    sites: [0x0806_a331],
    callers: [['interpret_single', 0x0806_8820]],
  },
  {
    id: 'GDoWhoList97',
    target: 0x0807_305c,
    sites: [0x0806_a349],
    callers: [['interpret_single', 0x0806_8820]],
  },
  {
    id: 'DoWhoList',
    target: 0x0807_32dc,
    sites: [0x0807_1587, 0x0807_26e7, 0x0807_27bf, 0x0807_2922, 0x0807_3052],
    callers: [
      ['process_who_char_wildcard', 0x0807_14bc],
      ['process_who_party', 0x0807_2594],
      ['process_who_cls_level', 0x0807_26f8],
      ['process_who_near', 0x0807_27d0],
      ['GDoWhoList', 0x0807_2f6c],
    ],
  },
  {
    id: 'DoWhoList97',
    target: 0x0807_336c,
    sites: [0x0807_3146],
    callers: [['GDoWhoList97', 0x0807_305c]],
  },
  {
    id: 'get_zoneid_for_position',
    target: 0x080e_6eb0,
    sites: [0x080e_0afb],
    callers: [['process_UpGetCharList', 0x080e_061c]],
  },
  {
    id: 'process_UpGetCharList',
    target: 0x080e_061c,
    sites: [0x080e_0d39, 0x080e_0f0a],
    callers: [
      ['DoUpGetCharList2', 0x080e_0d1c],
      ['DoUpGetCharList3', 0x080e_0d44],
    ],
  },
  {
    id: 'DoUpGetCharList2',
    target: 0x080e_0d1c,
    sites: [0x0806_9c11],
    callers: [['interpret_single', 0x0806_8820]],
  },
  {
    id: 'DoUpGetCharList3',
    target: 0x080e_0d44,
    sites: [0x0806_9c29],
    callers: [['interpret_single', 0x0806_8820]],
  },
  {
    id: 'DoCharList2',
    target: 0x080e_1a58,
    sites: [0x080e_0c2b],
    callers: [['process_UpGetCharList', 0x080e_061c]],
  },
  {
    id: 'get_zone_type',
    target: 0x080e_6fd8,
    sites: [0x080e_5fdb, 0x080e_6ec1],
    callers: [
      ['get_zone_ip_port', 0x080e_5fac],
      ['get_zoneid_for_position', 0x080e_6eb0],
    ],
  },
  {
    id: 'get_zoning_dest_zoneid',
    target: 0x080e_5b88,
    sites: [0x0809_2dcd],
    callers: [['perform_localspawn', 0x0809_2c04]],
  },
  {
    id: 'perform_localspawn',
    target: 0x0809_2c04,
    sites: [0x0806_331e],
    callers: [['heartbeat', 0x0806_32b0]],
  },
  {
    id: 'heartbeat',
    target: 0x0806_32b0,
    sites: [0x0805_f8f4, 0x0805_fc77, 0x0806_038c],
    callers: [
      ['game_loop', 0x0805_f2a4],
      ['old_game_loop', 0x0805_f98c],
      ['old_game_loop', 0x0805_f98c],
    ],
  },
  {
    id: 'spawn_goto_zone',
    target: 0x080e_60c0,
    sites: [0x0809_2e15],
    callers: [['perform_localspawn', 0x0809_2c04]],
  },
  {
    id: 'spawn_goto_zone_safepoint',
    target: 0x080e_6324,
    sites: [0x0809_2eb5, 0x080a_e848, 0x080e_68d3],
    callers: [
      ['perform_localspawn', 0x0809_2c04],
      ['DoUpGameDesign', 0x080a_e634],
      ['DoUpStuck', 0x080e_683c],
    ],
  },
  {
    id: 'do_spawn_enter_newzone',
    target: 0x0809_298c,
    sites: [
      0x0809_2def,
      0x080e_bdae,
      0x080e_be8a,
      0x080e_bff6,
      0x080e_f357,
    ],
    callers: [
      ['perform_localspawn', 0x0809_2c04],
      ['do_direct_effect_teleport', 0x080e_bcd0],
      ['do_direct_effect_gate', 0x080e_bde4],
      ['do_direct_effect_translocate', 0x080e_bebc],
      ['DoUpReplyTransLocate', 0x080e_f274],
    ],
  },
  {
    id: 'get_zone_ip_port',
    target: 0x080e_5fac,
    sites: [
      0x0806_c7c8,
      0x0806_c7e7,
      0x0806_c80a,
      0x080e_62b2,
      0x080e_6646,
      0x0811_47d8,
      0x0811_93e2,
      0x0811_950e,
    ],
    callers: [
      ['DoUpGetZoneInfo', 0x0806_c784],
      ['DoUpGetZoneInfo', 0x0806_c784],
      ['DoUpGetZoneInfo', 0x0806_c784],
      ['spawn_goto_zone', 0x080e_60c0],
      ['spawn_goto_zone_safepoint', 0x080e_6324],
      ['locate_player_zoneid_area', 0x0811_46e0],
      ['auto_release_player', 0x0811_9118],
      ['auto_release_player', 0x0811_9118],
    ],
  },
  {
    id: 'locate_player_zoneid_area',
    target: 0x0811_46e0,
    sites: [
      0x0811_4a8c,
      0x0811_4b9b,
      0x0811_4df1,
      0x0811_4f43,
      0x0811_edcc,
      0x0811_efac,
      0x0811_f3a7,
      0x0811_f733,
      0x0812_0783,
      0x0812_0863,
      0x0812_093c,
      0x0812_0acb,
      0x0812_0b33,
    ],
    callers: [
      ['do_event_teleport', 0x0811_4894],
      ['do_event_gate', 0x0811_4ac4],
      ['do_event_evacuation', 0x0811_4bcc],
      ['do_event_summonhero', 0x0811_4e24],
      ['move_char', 0x0811_ecd8],
      ['move_char_97', 0x0811_eeb8],
      ['summon_char', 0x0811_f2c0],
      ['summon_char_97', 0x0811_f4a0],
      ['GDoGMCmd', 0x0812_06b8],
      ['GDoGMCmd', 0x0812_06b8],
      ['GDoGMCmd', 0x0812_06b8],
      ['GDoGMCmd', 0x0812_06b8],
      ['GDoGMCmd', 0x0812_06b8],
    ],
  },
  {
    id: 'send_enter_zone',
    target: 0x080e_6748,
    sites: [
      0x0806_b867,
      0x0806_b895,
      0x0806_b9ac,
      0x0806_ba52,
      0x0806_bbbc,
      0x0806_bc1b,
      0x0806_c02f,
      0x0806_c076,
      0x0806_c0fc,
      0x0806_c268,
      0x0806_c348,
    ],
    callers: Array.from({ length: 11 }, () => ['process_UpEnterZone', 0x0806_b7d4]),
  },
  {
    id: 'process_UpEnterZone',
    target: 0x0806_b7d4,
    sites: [0x0806_b78e, 0x0806_b7c8],
    callers: [
      ['DoUpEnterZone', 0x0806_b778],
      ['DoUpEnterZone2', 0x0806_b798],
    ],
  },
  {
    id: 'DoUpEnterZone',
    target: 0x0806_b778,
    sites: [0x0806_a001],
    callers: [['interpret_single', 0x0806_8820]],
  },
  {
    id: 'DoUpEnterZone2',
    target: 0x0806_b798,
    sites: [0x0806_a019],
    callers: [['interpret_single', 0x0806_8820]],
  },
  {
    id: 'DoEnterZone',
    target: 0x080e_5f1c,
    sites: [0x080e_682f],
    callers: [['send_enter_zone', 0x080e_6748]],
  },
]);

const allScannedDirectCalls = scanZonedCallsTo(
  DIRECT_CALL_SPECS.map((spec) => spec.target),
);
const directCallsByTarget = new Map();
for (const hit of allScannedDirectCalls) {
  if (!directCallsByTarget.has(hit.target)) {
    directCallsByTarget.set(hit.target, []);
  }
  directCallsByTarget.get(hit.target).push(hit);
}
const directCallEvidence = {};
for (const spec of DIRECT_CALL_SPECS) {
  const hits = directCallsByTarget.get(spec.target) ?? [];
  assertJsonEqual(
    `directCalls.${spec.id}.sites`,
    hits.map((hit) => hit.site),
    spec.sites,
  );
  assertJsonEqual(
    `directCalls.${spec.id}.callers`,
    hits.map((hit) => [
      hit.caller?.name ?? null,
      hit.caller?.address ?? null,
    ]),
    spec.callers,
  );
  directCallEvidence[spec.id] = {
    targetFunction: spec.id,
    targetAddress: hex(spec.target),
    hits: hits.map((hit) => ({
      site: hit.siteHex,
      siteNumeric: hit.site,
      target: hit.targetHex,
      targetNumeric: hit.target,
      bytesHex: hit.bytesHex,
      caller: hit.caller
        ? {
            name: hit.caller.name,
            address: hit.caller.addressHex,
            addressNumeric: hit.caller.address,
            size: hit.caller.size,
            sha256: sha256(zonedSlice(hit.caller.address, hit.caller.size)),
          }
        : null,
    })),
  };
}

const READ_ZONEDATA_SQL_ADDRESS = 0x0814_1920;
const READ_ZONEDATA_SQL_TEXT =
  'select ZoneID, Name, x_min, y_min, x_max, y_max, x_org, y_org, z_org, Mode, Type+0, exp_mod, Nation+0, \t\tis_belong \t    from ZoneData \t    order by ZoneID limit %d';
const readZoneDataSqlOffset =
  zonedElf.virtualAddressToFileOffset(READ_ZONEDATA_SQL_ADDRESS);
const readZoneDataSqlBytes = zoned.subarray(
  readZoneDataSqlOffset,
  readZoneDataSqlOffset + 164,
);
assertEqual(
  'sql.readZoneData.text',
  readZoneDataSqlBytes.subarray(0, -1).toString('latin1'),
  READ_ZONEDATA_SQL_TEXT,
);
assertEqual('sql.readZoneData.nulTerminatedLength', readZoneDataSqlBytes.length, 164);
assertEqual(
  'sql.readZoneData.pointerInReadFunction',
  zonedSlice(0x0805_2352, 4).readUInt32LE(0),
  READ_ZONEDATA_SQL_ADDRESS,
);

const RAW_ANCHORS = Object.freeze([
  ['sql.zonedata.pointer', 0x0805_2352, '20191408'],
  ['combined.remainderCompare0x59', 0x080e_6d6f, '83f859'],
  ['split.blockDivisor100', 0x080e_6dda, 'c745f064000000'],
  ['split.tableStride0x30', 0x080e_6e70, '830030'],
  ['position.typeGateCall', 0x080e_6ec1, 'e812010000'],
  ['position.typeGateBranch', 0x080e_6ecb, '740b'],
  ['position.excludeChild99', 0x080e_6f5c, '83f863'],
  ['type.recordOffset0x28', 0x080e_7011, '8b4028'],
  ['zoning.statusArray', 0x080e_5e18, 'ba80873e08'],
  ['zoning.targetStatusMustBe1', 0x080e_5e20, '803c1001'],
  ['zoning.statusMismatchSkip', 0x080e_5e24, '7522'],
  ['zoning.fallbackWritesZero', 0x080e_5e60, 'b800000000'],
  ['dispatch.request0x8066.first', 0x0806_88c0, '817df066800000'],
  ['dispatch.request0x8066.second', 0x0806_88cd, '817df066800000'],
  ['dispatch.request0x8024', 0x0806_8a62, '817df024800000'],
  ['dispatch.request0x8065', 0x0806_8cc6, '817df065800000'],
  ['dispatch.request0xa006.first', 0x0806_942c, '817df006a00000'],
  ['dispatch.request0xa006.second', 0x0806_9439, '817df006a00000'],
  ['dispatch.request0xa006.third', 0x0806_9442, '817df002a00000'],
  ['dispatch.request0xa074', 0x0806_97c7, '817df074a00000'],
  ['response.DoWhoList.opcode0x00b3', 0x0807_3347, '66c74008b300'],
  ['response.DoWhoList97.opcode0x014e', 0x0807_33d7, '66c740084e01'],
  ['response.DoCharList2.opcode0x00fa', 0x080e_1ac3, '66c74008fa00'],
  ['response.DoEnterZone.opcode0x0004', 0x080e_5f84, '66c740080400'],
]);
const rawAnchorEvidence = {};
for (const [anchorId, address, expectedHex] of RAW_ANCHORS) {
  const actualHex = zonedBytesAt(address, expectedHex.length / 2);
  assertEqual(`anchor.${anchorId}`, actualHex, expectedHex);
  rawAnchorEvidence[anchorId] = {
    address: hex(address),
    bytesHex: actualHex,
  };
}

const zoneDataTable = readLegacyTableBuffers(
  inputBuffers.zoneDataFrm,
  inputBuffers.zoneDataMyd,
);
assertEqual('zoneData.recordLength', zoneDataTable.recordLength, 341);
assertEqual('zoneData.physicalRowCount', zoneDataTable.physicalRowCount, 55);
assertEqual('zoneData.activeRowCount', zoneDataTable.rows.length, 55);
assertEqual('zoneData.columnCount', zoneDataTable.columns.length, 23);
assertJsonEqual(
  'zoneData.columns',
  zoneDataTable.columns.map((column) => column.name),
  [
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
  ],
);
const zoneIdColumn = zoneDataTable.columns.find((column) => column.name === 'ZoneID');
assertEqual('zoneData.zoneIdRecordPosition', zoneIdColumn.recordPosition, 2);
assertEqual('zoneData.zoneIdDataOffset', zoneIdColumn.dataOffset, 1);
assertEqual(
  'zoneData.primaryMarkerOffset',
  inputBuffers.zoneDataFrm.indexOf(Buffer.from('PRIMARY', 'latin1')),
  0x1021,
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
    sourceOffset: recordOffset,
    sourceRecordSha256: sha256(record),
  };
});
const runtimeZoneRows = [...physicalZoneRows].sort(
  (left, right) => left.ZoneID - right.ZoneID,
);
const runtimeZoneById = new Map(runtimeZoneRows.map((row) => [row.ZoneID, row]));
const expectedRuntimeZoneIds = [
  3, 4, 5, 6, 7, 8, 99, 100, 101, 102, 103, 104, 120, 121, 122, 131, 199,
  200, 201, 202, 203, 204, 205, 220, 221, 222, 299, 300, 301, 302, 303, 304,
  320, 321, 322, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
  420, 499, 500, 501, 502, 503, 520, 599,
];
assertJsonEqual(
  'zoneData.runtimeIds',
  runtimeZoneRows.map((row) => row.ZoneID),
  expectedRuntimeZoneIds,
);
assertEqual(
  'zoneData.uniqueRuntimeIds',
  new Set(runtimeZoneRows.map((row) => row.ZoneID)).size,
  55,
);
check(
  'zoneData.runtimeStrictlyAscending',
  runtimeZoneRows.every(
    (row, index) => index === 0 || runtimeZoneRows[index - 1].ZoneID < row.ZoneID,
  ),
  '55 ascending IDs',
);
check(
  'zoneData.physicalOrderDiffersFromRuntime',
  physicalZoneRows.map((row) => row.ZoneID).join(',')
    !== runtimeZoneRows.map((row) => row.ZoneID).join(','),
  'physical MYD order differs from ORDER BY ZoneID',
);

const activeZoneText = inputBuffers.activeZoneList.toString('utf8');
const activeZoneMatch = activeZoneText.match(/^ZONES="(?<zones>[^"]+)"/m);
if (!activeZoneMatch?.groups?.zones) {
  throw new Error('zone_list/test lacks ZONES assignment');
}
const activeZoneTokens = activeZoneMatch.groups.zones.trim().split(/\s+/);
assertEqual('activeList.rawTokenCount', activeZoneTokens.length, 18);
assertEqual('activeList.placeholder000', activeZoneTokens[0], '000');
const activeZoneIdsFromFile = activeZoneTokens.slice(1).map((token) => {
  const numericZoneId = Number(token);
  if (!Number.isInteger(numericZoneId) || numericZoneId <= 0) {
    throw new Error(`invalid active zone token: ${token}`);
  }
  return numericZoneId;
});
assertJsonEqual(
  'activeList.idsInFileOrder',
  activeZoneIdsFromFile,
  [120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410, 499, 599, 520],
);
const activeZoneSet = new Set(activeZoneIdsFromFile);
assertJsonEqual(
  'activeList.matchesExportedActiveSet',
  uniqueSortedNumbers(activeZoneIdsFromFile),
  ACTIVE_ZONE_IDS,
);
assertEqual('activeList.exportedCount', ACTIVE_ZONE_IDS.length, 17);
assertEqual('parentRegions.exportedCount', PARENT_ZONE_IDS.length, 5);
assertJsonEqual('parentRegions.exportedIds', PARENT_ZONE_IDS, [199, 299, 399, 499, 599]);
assertEqual('thirtyRegions.exportedCount', THIRTY_REGION_IDS.length, 30);
assertEqual('legacyRegions.exportedCount', LEGACY_REGION_IDS.length, 29);

const legacyRegionSet = new Set(LEGACY_REGION_IDS);
const expectedLegacyRegionIds = [
  100, 101, 102, 103, 104,
  200, 201, 202, 203, 204,
  300, 301, 302, 303, 304,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409,
  500, 501, 502, 503,
];
assertJsonEqual(
  'legacyRegions.expectedSet',
  uniqueSortedNumbers([...legacyRegionSet]),
  expectedLegacyRegionIds,
);
const extraExcludedIds = [3, 4, 5, 6, 7, 8, 99, 205];
assertJsonEqual(
  'excluded.extraSet',
  runtimeZoneRows
    .map((row) => row.ZoneID)
    .filter(
      (zoneId) => (
        !activeZoneSet.has(zoneId)
        && !legacyRegionSet.has(zoneId)
        && zoneId !== 420
      ),
    ),
  extraExcludedIds,
);
const excludedZoneIds = runtimeZoneRows
  .map((row) => row.ZoneID)
  .filter((zoneId) => !activeZoneSet.has(zoneId));
assertEqual('excluded.totalCount', excludedZoneIds.length, 38);
assertEqual(
  'excluded.decompositionCount',
  LEGACY_REGION_IDS.length + 1 + extraExcludedIds.length,
  38,
);
assertJsonEqual(
  'excluded.decompositionSorted',
  uniqueSortedNumbers([
    ...LEGACY_REGION_IDS,
    420,
    ...extraExcludedIds,
  ]),
  excludedZoneIds,
);

const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const zonesGbk = new TextDecoder('gbk').decode(inputBuffers.zonesText);
const zonesLines = zonesGbk.replace(/^\uFEFF/, '').split(/\r?\n/);
const clientZoneRows = [];
for (let lineIndex = 0; lineIndex < zonesLines.length;) {
  if (!zonesLines[lineIndex].trim()) {
    lineIndex += 1;
    continue;
  }
  const idLine = zonesLines[lineIndex];
  if (!idLine.startsWith('#')) {
    throw new Error(`zones.txt line ${lineIndex + 1} does not start with #`);
  }
  const zoneId = Number(idLine.slice(1));
  const displayName = zonesLines[lineIndex + 1] ?? '';
  const flagLine = zonesLines[lineIndex + 2] ?? '';
  const typeLine = zonesLines[lineIndex + 3] ?? '';
  const originTokens = (zonesLines[lineIndex + 4] ?? '')
    .trim()
    .split(/\s+/)
    .map(Number);
  const sizeTokens = (zonesLines[lineIndex + 5] ?? '')
    .trim()
    .split(/\s+/)
    .map(Number);
  const typeValue = Number.parseInt(typeLine[0] ?? '', 10);
  if (
    !Number.isInteger(zoneId)
    || originTokens.length !== 2
    || sizeTokens.length !== 2
    || !originTokens.every(Number.isInteger)
    || !sizeTokens.every(Number.isInteger)
    || !PE_TYPE_BITS.has(typeValue)
  ) {
    throw new Error(`zones.txt parse failure at line ${lineIndex + 1}`);
  }
  const flags = (flagLine[0] === '1' ? 1 : 0)
    | (flagLine[2] === '1' ? 8 : 0);
  const typeBits = PE_TYPE_BITS.get(typeValue);
  clientZoneRows.push({
    recordOrder: clientZoneRows.length,
    recordOrderOneBased: clientZoneRows.length + 1,
    zoneId,
    displayName,
    flagLine,
    typeLine,
    flags,
    typeValue,
    typeBits,
    runtimeFlags: flags | typeBits,
    xMin: originTokens[0],
    yMin: originTokens[1],
    width: sizeTokens[0],
    height: sizeTokens[1],
    xMaxExclusive: originTokens[0] + sizeTokens[0],
    yMaxExclusive: originTokens[1] + sizeTokens[1],
  });
  lineIndex += 6;
}
const expectedClientOrder = [
  1, 100, 101, 102, 103, 104, 107, 120, 121, 131, 122, 199, 201, 202, 203,
  204, 200, 220, 221, 222, 299, 300, 301, 302, 303, 304, 320, 321, 322, 399,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 420, 499, 500, 501,
  502, 503, 520, 599,
];
assertEqual('clientZones.recordCount', clientZoneRows.length, 49);
assertEqual(
  'clientZones.uniqueCount',
  new Set(clientZoneRows.map((row) => row.zoneId)).size,
  49,
);
assertJsonEqual(
  'clientZones.fileOrder',
  clientZoneRows.map((row) => row.zoneId),
  expectedClientOrder,
);
const clientZoneById = new Map(clientZoneRows.map((row) => [row.zoneId, row]));

const content = JSON.parse(inputBuffers.contentJson.toString('utf8'));
const contentZoneRows = content.zoneData ?? [];
const contentZoneById = new Map(
  contentZoneRows.map((row) => [row.zoneId, row]),
);
assertEqual('content.zoneDataCount', contentZoneRows.length, 55);
const quantizedBoundDeltas = [];
for (const rawRow of runtimeZoneRows) {
  const contentRow = contentZoneById.get(rawRow.ZoneID);
  check(
    `content.zone.${rawRow.ZoneID}.present`,
    Boolean(contentRow),
    contentRow ? 'present' : 'missing',
  );
  const fieldPairs = [
    ['minX', 'x_min'],
    ['minY', 'y_min'],
    ['maxX', 'x_max'],
    ['maxY', 'y_max'],
  ];
  for (const [contentField, rawField] of fieldPairs) {
    const delta = contentRow.bounds[contentField] - rawRow[rawField];
    check(
      `content.zone.${rawRow.ZoneID}.${contentField}.withinQuantization`,
      Math.abs(delta) <= 0.001,
      `${JSON.stringify(delta)}`,
    );
    if (Math.abs(delta) > 1e-12) {
      quantizedBoundDeltas.push({
        zoneId: rawRow.ZoneID,
        field: contentField,
        raw: rawRow[rawField],
        content: contentRow.bounds[contentField],
        delta: normalizeNumber(delta),
      });
    }
  }
}
assertEqual('content.boundDeltaCount', quantizedBoundDeltas.length, 4);
assertJsonEqual(
  'content.boundDeltaZoneIds',
  uniqueSortedNumbers(quantizedBoundDeltas.map((entry) => entry.zoneId)),
  [120],
);
const boundFieldOrder = new Map([
  ['minX', 0],
  ['minY', 1],
  ['maxX', 2],
  ['maxY', 3],
]);
const maxBoundDelta = quantizedBoundDeltas
  .slice()
  .sort(
    (left, right) => Math.abs(right.delta) - Math.abs(left.delta)
      || left.zoneId - right.zoneId
      || boundFieldOrder.get(left.field) - boundFieldOrder.get(right.field),
  )[0];
assertEqual('content.maxBoundDeltaZone', maxBoundDelta.zoneId, 120);
assertEqual('content.maxBoundDeltaField', maxBoundDelta.field, 'minY');
assertEqual('content.maxBoundDeltaRaw', maxBoundDelta.raw, 45916.1015625);
assertEqual('content.maxBoundDeltaContent', maxBoundDelta.content, 45916.102);
assertEqual('content.maxBoundDeltaValue', round(maxBoundDelta.delta, 9), 0.0004375);

const clientOnlyIds = clientZoneRows
  .map((row) => row.zoneId)
  .filter((zoneId) => !runtimeZoneById.has(zoneId));
assertJsonEqual('comparable.clientOnlyIds', clientOnlyIds, [1, 107]);
const rawOnlyIds = runtimeZoneRows
  .map((row) => row.ZoneID)
  .filter((zoneId) => !clientZoneById.has(zoneId));
assertJsonEqual('comparable.rawOnlyIds', rawOnlyIds, extraExcludedIds);
const comparableClientRows = clientZoneRows
  .filter((row) => runtimeZoneById.has(row.zoneId))
  .sort((left, right) => left.zoneId - right.zoneId);
assertEqual('comparable.count', comparableClientRows.length, 47);
assertJsonEqual(
  'comparable.intersection',
  comparableClientRows.map((row) => row.zoneId),
  runtimeZoneRows
    .map((row) => row.ZoneID)
    .filter((zoneId) => clientZoneById.has(zoneId)),
);
assertEqual(
  'comparable.matchesRawMinusExtra',
  comparableClientRows.length,
  runtimeZoneRows.length - extraExcludedIds.length,
);

const isCombinedZoneModel = (zoneId) => (
  Number.isInteger(zoneId) && zoneId > 0 && (zoneId % 100) > 89
);
function originalSplitResolver(currentZoneId, pointX, pointY) {
  if (!isCombinedZoneModel(currentZoneId)) {
    return {
      resultZoneId: currentZoneId,
      matchedCandidateId: null,
      fallback: true,
      earlyExitNonCombined: true,
      candidateChecks: [],
    };
  }
  const blockStart = currentZoneId - (currentZoneId % 100);
  const candidateChecks = runtimeZoneRows
    .filter(
      (row) => row.ZoneID < currentZoneId && row.ZoneID >= blockStart,
    )
    .map((row) => ({
      zoneId: row.ZoneID,
      active17: activeZoneSet.has(row.ZoneID),
      fields: {
        minX: row.x_min,
        minY: row.y_min,
        maxX: row.x_max,
        maxY: row.y_max,
      },
      inBounds: inclusivePoint(row, pointX, pointY),
    }));
  const winner = candidateChecks.find((entry) => entry.inBounds);
  return {
    resultZoneId: winner?.zoneId ?? currentZoneId,
    matchedCandidateId: winner?.zoneId ?? null,
    fallback: !winner,
    earlyExitNonCombined: false,
    candidateChecks,
  };
}
function activeOnlyWebResolver(currentZoneId, pointX, pointY) {
  const blockStart = currentZoneId - (currentZoneId % 100);
  const candidateChecks = contentZoneRows
    .filter(
      (row) => (
        activeZoneSet.has(row.zoneId)
        && row.zoneId < currentZoneId
        && row.zoneId >= blockStart
      ),
    )
    .sort((left, right) => left.zoneId - right.zoneId)
    .map((row) => ({
      zoneId: row.zoneId,
      fields: {
        minX: row.bounds.minX,
        minY: row.bounds.minY,
        maxX: row.bounds.maxX,
        maxY: row.bounds.maxY,
      },
      inBounds: (
        pointX >= row.bounds.minX
        && pointX <= row.bounds.maxX
        && pointY >= row.bounds.minY
        && pointY <= row.bounds.maxY
      ),
    }));
  const winner = candidateChecks.find((entry) => entry.inBounds);
  return {
    resultZoneId: winner?.zoneId ?? currentZoneId,
    matchedCandidateId: winner?.zoneId ?? null,
    fallback: !winner,
    candidateChecks,
  };
}
function originalZoneType(currentZoneId) {
  return runtimeZoneById.get(currentZoneId)?.Type ?? 0;
}
function originalPositionResolver(
  currentZoneId,
  pointX,
  pointY,
  globalZoneId = currentZoneId,
) {
  const currentType = originalZoneType(currentZoneId);
  if (currentType !== 0) {
    return {
      resultZoneId: currentZoneId,
      matchedCandidateId: null,
      fallback: false,
      typeGate: {
        currentZoneId,
        currentType,
        scanned: false,
        returnsInputImmediately: true,
      },
      candidateChecks: [],
    };
  }
  const family = Math.trunc(currentZoneId / 100);
  const candidateChecks = runtimeZoneRows
    .filter(
      (row) => (
        Math.trunc(row.ZoneID / 100) === family
        && (row.ZoneID % 100) !== 99
      ),
    )
    .map((row) => ({
      zoneId: row.ZoneID,
      type: row.Type,
      fields: {
        minX: row.x_min,
        minY: row.y_min,
        maxX: row.x_max,
        maxY: row.y_max,
      },
      inBounds: inclusivePoint(row, pointX, pointY),
    }));
  const winner = candidateChecks.find((entry) => entry.inBounds);
  return {
    resultZoneId: winner?.zoneId ?? globalZoneId,
    matchedCandidateId: winner?.zoneId ?? null,
    fallback: !winner,
    typeGate: {
      currentZoneId,
      currentType,
      scanned: true,
      returnsInputImmediately: false,
    },
    candidateChecks,
  };
}

const EXPECTED_ORIGINAL_BY_ZONE = Object.freeze({
  100: 100,
  101: 101,
  102: 102,
  103: 103,
  104: 104,
  120: 100,
  121: 101,
  122: 122,
  131: 101,
  199: 102,
  200: 200,
  201: 201,
  202: 202,
  203: 203,
  204: 204,
  220: 200,
  221: 203,
  222: 202,
  299: 204,
  300: 300,
  301: 301,
  302: 302,
  303: 303,
  304: 304,
  320: 300,
  321: 303,
  322: 322,
  399: 302,
  400: 400,
  401: 401,
  402: 402,
  403: 403,
  404: 404,
  405: 405,
  406: 406,
  407: 407,
  408: 408,
  409: 409,
  410: 410,
  420: 410,
  499: 400,
  500: 500,
  501: 501,
  502: 502,
  503: 503,
  520: 501,
  599: 500,
});
const EXPECTED_WEB_BY_ZONE = Object.freeze({
  100: 199,
  101: 121,
  102: 199,
  103: 199,
  104: 199,
  120: 120,
  121: 121,
  122: 122,
  131: 121,
  199: 199,
  200: 220,
  201: 299,
  202: 222,
  203: 221,
  204: 221,
  220: 220,
  221: 221,
  222: 222,
  299: 221,
  300: 320,
  301: 399,
  302: 399,
  303: 321,
  304: 399,
  320: 320,
  321: 321,
  322: 322,
  399: 399,
  400: 499,
  401: 499,
  402: 499,
  403: 499,
  404: 499,
  405: 499,
  406: 499,
  407: 499,
  408: 499,
  409: 499,
  410: 410,
  420: 410,
  499: 499,
  500: 599,
  501: 520,
  502: 599,
  503: 599,
  520: 520,
  599: 599,
});
const EXPECTED_FALLBACK_ZONE_IDS = [
  100, 102, 103, 104, 199, 201, 301, 302, 304, 399, 400, 401, 402, 403, 404,
  405, 406, 407, 408, 409, 499, 500, 502, 503, 599,
];
const EXPECTED_ACTIVE_REROUTE_ZONE_IDS = [
  101, 120, 121, 131, 200, 202, 203, 204, 220, 221, 222, 299, 300, 303, 320,
  321, 501, 520,
];
const EXPECTED_MATCH_ZONE_IDS = [122, 322, 410, 420];

function excludedCategory(zoneId) {
  if (activeZoneSet.has(zoneId)) return 'active17';
  if (zoneId === 420) return 'server-only-shadow420';
  if (legacyRegionSet.has(zoneId)) return 'legacy29-inactive';
  if (extraExcludedIds.includes(zoneId)) return 'extra8-inactive';
  return 'unknown';
}

const resolverRows = comparableClientRows.map((clientRow) => {
  const rawRow = runtimeZoneById.get(clientRow.zoneId);
  const contentRow = contentZoneById.get(clientRow.zoneId);
  const familyParentId = Math.trunc(clientRow.zoneId / 100) * 100 + 99;
  const rawCenter = {
    x: midpoint(rawRow.x_min, rawRow.x_max),
    y: midpoint(rawRow.y_min, rawRow.y_max),
  };
  const contentCenter = {
    x: round(
      midpoint(contentRow.bounds.minX, contentRow.bounds.maxX),
      9,
    ),
    y: round(
      midpoint(contentRow.bounds.minY, contentRow.bounds.maxY),
      9,
    ),
  };
  const original = originalSplitResolver(
    familyParentId,
    rawCenter.x,
    rawCenter.y,
  );
  const originalUsingContentCenter = originalSplitResolver(
    familyParentId,
    contentCenter.x,
    contentCenter.y,
  );
  const webModel = activeOnlyWebResolver(
    familyParentId,
    rawCenter.x,
    rawCenter.y,
  );
  const webModelUsingContentCenter = activeOnlyWebResolver(
    familyParentId,
    contentCenter.x,
    contentCenter.y,
  );
  const actualWebResult = resolveServerSplitZoneId(
    familyParentId,
    rawCenter.x,
    rawCenter.y,
  );
  const actualPlayerResult = getPlayerSplitZoneId(
    familyParentId,
    rawCenter.x,
    rawCenter.y,
  );
  const actualWebUsingContentCenter = resolveServerSplitZoneId(
    familyParentId,
    contentCenter.x,
    contentCenter.y,
  );
  const actualPlayerUsingContentCenter = getPlayerSplitZoneId(
    familyParentId,
    contentCenter.x,
    contentCenter.y,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.originalRawContentCenter`,
    originalUsingContentCenter.resultZoneId,
    original.resultZoneId,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.webRawContentCenter`,
    webModelUsingContentCenter.resultZoneId,
    webModel.resultZoneId,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.actualResolve`,
    actualWebResult,
    webModel.resultZoneId,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.actualPlayer`,
    actualPlayerResult,
    webModel.resultZoneId,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.actualContentCenterResolve`,
    actualWebUsingContentCenter,
    webModel.resultZoneId,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.actualContentCenterPlayer`,
    actualPlayerUsingContentCenter,
    webModel.resultZoneId,
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.expectedOriginal`,
    original.resultZoneId,
    EXPECTED_ORIGINAL_BY_ZONE[clientRow.zoneId],
  );
  assertEqual(
    `matrix.${clientRow.zoneId}.expectedWeb`,
    webModel.resultZoneId,
    EXPECTED_WEB_BY_ZONE[clientRow.zoneId],
  );
  const divergent = original.resultZoneId !== webModel.resultZoneId;
  const divergenceClass = !divergent
    ? 'match'
    : webModel.resultZoneId === familyParentId
      ? 'fallback-to-parent'
      : 'active-candidate-reroute';
  return {
    rowId: `zone-center-${clientRow.zoneId}`,
    zoneId: clientRow.zoneId,
    parentRegionId: familyParentId,
    clientIdentity: {
      displayName: clientRow.displayName,
      recordOrder: clientRow.recordOrder,
      recordOrderOneBased: clientRow.recordOrderOneBased,
      runtimeFlags: clientRow.runtimeFlags,
      clientSelectorEligible: Boolean(clientRow.runtimeFlags & 2),
    },
    rawBounds: {
      minX: rawRow.x_min,
      minY: rawRow.y_min,
      maxX: rawRow.x_max,
      maxY: rawRow.y_max,
    },
    rawCenter,
    contentBounds: contentRow.bounds,
    contentCenter,
    centerDelta: {
      x: round(contentCenter.x - rawCenter.x, 9),
      y: round(contentCenter.y - rawCenter.y, 9),
    },
    request: {
      currentZoneId: familyParentId,
      x: rawCenter.x,
      y: rawCenter.y,
      controlledStaticProbe:
        'family parent is used as currentZoneId while coordinates are the selected Zone center',
    },
    original: {
      function: 'get_player_split_zoneid',
      modelInput:
        'global current=family parent; coordinates from find_spawn_playerpointer()+0x154/+0x158',
      isCombinedCurrent: isCombinedZoneModel(familyParentId),
      resultZoneId: original.resultZoneId,
      matchedCandidateId: original.matchedCandidateId,
      fallback: original.fallback,
      candidateChecks: original.candidateChecks,
      winnerCategory: excludedCategory(original.resultZoneId),
    },
    web: {
      apis: ['resolveServerSplitZoneId', 'getPlayerSplitZoneId'],
      modelInput: 'GAYAX_CONTENT.zoneData active17-filtered ascending scan',
      resultZoneId: webModel.resultZoneId,
      matchedCandidateId: webModel.matchedCandidateId,
      fallback: webModel.fallback,
      candidateChecks: webModel.candidateChecks,
      resultCategory: excludedCategory(webModel.resultZoneId),
    },
    relationship: divergent ? 'divergent' : 'match',
    divergenceClass,
    attribution: {
      mechanism: !divergent
        ? original.resultZoneId === 410 && clientRow.zoneId === 420
          ? 'both selections use ascending-order winner 410 before shadow 420'
          : 'same active17 result under both scans'
        : webModel.resultZoneId === familyParentId
          ? 'original winner is excluded from active17 and no active candidate matches, so Web falls back to current parent'
          : 'original winner is excluded from active17 and an active candidate matches first',
      originalWinnerEligibility: excludedCategory(original.resultZoneId),
      divergentCallSurface: 'get_player_split_zoneid -> WHO list zone field',
      webProductionConsumer: 'none; buildShadowRecord probes only 499 at (12500,27500)',
      runtimeTeleportClaim: false,
    },
  };
});

assertEqual('matrix.rowCount', resolverRows.length, 47);
const divergentRows = resolverRows.filter(
  (row) => row.relationship === 'divergent',
);
const matchedRows = resolverRows.filter((row) => row.relationship === 'match');
const fallbackRows = resolverRows.filter(
  (row) => row.divergenceClass === 'fallback-to-parent',
);
const activeRerouteRows = resolverRows.filter(
  (row) => row.divergenceClass === 'active-candidate-reroute',
);
assertEqual('matrix.divergentCount', divergentRows.length, 43);
assertEqual('matrix.matchedCount', matchedRows.length, 4);
assertEqual('matrix.fallbackCount', fallbackRows.length, 25);
assertEqual('matrix.activeRerouteCount', activeRerouteRows.length, 18);
assertJsonEqual(
  'matrix.fallbackZoneIds',
  fallbackRows.map((row) => row.zoneId),
  EXPECTED_FALLBACK_ZONE_IDS,
);
assertJsonEqual(
  'matrix.activeRerouteZoneIds',
  activeRerouteRows.map((row) => row.zoneId),
  EXPECTED_ACTIVE_REROUTE_ZONE_IDS,
);
assertJsonEqual(
  'matrix.matchZoneIds',
  matchedRows.map((row) => row.zoneId),
  EXPECTED_MATCH_ZONE_IDS,
);
assertEqual(
  'matrix.partitionCounts',
  matchedRows.length + fallbackRows.length + activeRerouteRows.length,
  43 + 4,
);
check(
  'matrix.allDivergencesOriginateIncludedNonActiveWinner',
  divergentRows.every(
    (row) => !activeZoneSet.has(row.original.resultZoneId),
  ),
  'all original winners are outside active17',
);
check(
  'matrix.allFallbackReturnParent',
  fallbackRows.every((row) => row.web.resultZoneId === row.parentRegionId),
  '25 parent fallbacks',
);
check(
  'matrix.allActiveRerouteReturnActiveZone',
  activeRerouteRows.every(
    (row) => (
      activeZoneSet.has(row.web.resultZoneId)
      && row.web.resultZoneId !== row.parentRegionId
      && row.web.resultZoneId !== row.original.resultZoneId
    ),
  ),
  '18 active reroutes',
);

const COMBINED_FUNCTION_FIXTURES = Object.freeze([
  [89, false],
  [90, true],
  [99, true],
  [199, true],
  [299, true],
  [399, true],
  [410, false],
  [420, false],
  [499, true],
  [599, true],
]);
for (const [zoneId, expectedCombined] of COMBINED_FUNCTION_FIXTURES) {
  assertEqual(
    `combined.zone.${zoneId}`,
    isCombinedZone(zoneId),
    expectedCombined,
  );
  assertEqual(
    `combined.zone.${zoneId}.model`,
    isCombinedZoneModel(zoneId),
    expectedCombined,
  );
}

const SPECIAL_SPLIT_PROBES = Object.freeze([
  {
    id: 'raw-499-center',
    currentZoneId: 499,
    x: 12500,
    y: 24000,
    originalResult: 400,
    webResult: 499,
    relation: 'divergent',
  },
  {
    id: 'shared-410-420-probe',
    currentZoneId: 499,
    x: 12500,
    y: 27500,
    originalResult: 410,
    webResult: 410,
    relation: 'match',
  },
  {
    id: '499-min-boundary',
    currentZoneId: 499,
    x: 10000,
    y: 25000,
    originalResult: 400,
    webResult: 410,
    relation: 'divergent',
  },
  {
    id: '499-left-boundary',
    currentZoneId: 499,
    x: 10000,
    y: 25001,
    originalResult: 403,
    webResult: 410,
    relation: 'divergent',
  },
  {
    id: '499-max-boundary',
    currentZoneId: 499,
    x: 15000,
    y: 30000,
    originalResult: 410,
    webResult: 410,
    relation: 'match',
  },
  {
    id: '499-outside-left-in-403',
    currentZoneId: 499,
    x: 9999.99,
    y: 27500,
    originalResult: 403,
    webResult: 499,
    relation: 'divergent',
  },
  {
    id: '499-outside-parent',
    currentZoneId: 499,
    x: -1,
    y: 13000,
    originalResult: 499,
    webResult: 499,
    relation: 'match',
  },
  {
    id: '499-right-edge-in-407',
    currentZoneId: 499,
    x: 15000,
    y: 27500,
    originalResult: 407,
    webResult: 410,
    relation: 'divergent',
  },
]);
const specialProbeEvidence = SPECIAL_SPLIT_PROBES.map((probe) => {
  const original = originalSplitResolver(
    probe.currentZoneId,
    probe.x,
    probe.y,
  );
  const webModel = activeOnlyWebResolver(
    probe.currentZoneId,
    probe.x,
    probe.y,
  );
  const actualResolve = resolveServerSplitZoneId(
    probe.currentZoneId,
    probe.x,
    probe.y,
  );
  const actualPlayer = getPlayerSplitZoneId(
    probe.currentZoneId,
    probe.x,
    probe.y,
  );
  assertEqual(`probe.${probe.id}.original`, original.resultZoneId, probe.originalResult);
  assertEqual(`probe.${probe.id}.webModel`, webModel.resultZoneId, probe.webResult);
  assertEqual(`probe.${probe.id}.actualResolve`, actualResolve, probe.webResult);
  assertEqual(`probe.${probe.id}.actualPlayer`, actualPlayer, probe.webResult);
  assertEqual(
    `probe.${probe.id}.relation`,
    original.resultZoneId === webModel.resultZoneId ? 'match' : 'divergent',
    probe.relation,
  );
  return {
    id: probe.id,
    request: {
      currentZoneId: probe.currentZoneId,
      x: probe.x,
      y: probe.y,
    },
    original: {
      resultZoneId: original.resultZoneId,
      matchedCandidateId: original.matchedCandidateId,
      fallback: original.fallback,
    },
    web: {
      resultZoneId: webModel.resultZoneId,
      matchedCandidateId: webModel.matchedCandidateId,
      fallback: webModel.fallback,
      actualResolveResult: actualResolve,
      actualPlayerResult: actualPlayer,
    },
    relation: probe.relation,
  };
});

assertEqual('api.420.resolveServerSplit', resolveServerSplitZoneId(420, 12500, 27500), 410);
assertEqual('api.420.getPlayerSplit', getPlayerSplitZoneId(420, 12500, 27500), 420);
assertEqual('api.410.getPlayerSplit', getPlayerSplitZoneId(410, 12500, 27500), 410);
assertEqual('api.122.getPlayerSplit', getPlayerSplitZoneId(122, 13500, 5500), 122);
assertEqual('model.420.nonCombinedEarlyExit', originalSplitResolver(420, 12500, 27500).resultZoneId, 420);
assertEqual(
  'model.499.passedAsParentFor420Center',
  originalSplitResolver(499, 12500, 27500).resultZoneId,
  410,
);

const raw410 = runtimeZoneById.get(410);
const raw420 = runtimeZoneById.get(420);
const content410 = contentZoneById.get(410);
const content420 = contentZoneById.get(420);
assertEqual('shadow420.rawType', raw420.Type, 5);
assertEqual('shadow420.rawRegion410Type', raw410.Type, 0);
assertJsonEqual(
  'shadow420.rawBoundsEqual',
  [raw420.x_min, raw420.y_min, raw420.x_max, raw420.y_max],
  [raw410.x_min, raw410.y_min, raw410.x_max, raw410.y_max],
);
assertJsonEqual('shadow420.contentBoundsEqual', content420.bounds, content410.bounds);

function resolveClientSelectorModel(chunkX, chunkY) {
  const matchingRows = clientZoneRows.filter((row) => (
    (row.runtimeFlags & 2) !== 0
    && chunkX >= row.xMin
    && chunkX < row.xMaxExclusive
    && chunkY >= row.yMin
    && chunkY < row.yMaxExclusive
  ));
  return matchingRows[0]?.zoneId ?? 0;
}
const sharedProbeClientChunk = {
  chunkX: Math.floor(12500 / 500 + 1000),
  chunkY: Math.floor(27500 / 500 + 1000),
};
const sharedProbeClientSelector = resolveClientSelectorModel(
  sharedProbeClientChunk.chunkX,
  sharedProbeClientChunk.chunkY,
);
assertEqual('clientSelector.sharedProbe.chunkX', sharedProbeClientChunk.chunkX, 1025);
assertEqual('clientSelector.sharedProbe.chunkY', sharedProbeClientChunk.chunkY, 1055);
assertEqual('clientSelector.sharedProbe.result', sharedProbeClientSelector, 410);

const POSITION_FIXTURES = Object.freeze([
  {
    id: 'type1-returns-current-without-scan',
    currentZoneId: 120,
    x: 12500,
    y: 27500,
    expected: 120,
    scanned: false,
  },
  {
    id: 'type5-returns-current-without-scan',
    currentZoneId: 121,
    x: -3106.7750244140625,
    y: 45837.6015625,
    expected: 121,
    scanned: false,
  },
  {
    id: 'parent199-type0-scans-to-100',
    currentZoneId: 199,
    x: -3106.7750244140625,
    y: 45837.6015625,
    expected: 100,
    scanned: true,
  },
  {
    id: 'parent499-shared-center-to-410',
    currentZoneId: 499,
    x: 12500,
    y: 27500,
    expected: 410,
    scanned: true,
  },
  {
    id: 'parent499-min-boundary-to-400',
    currentZoneId: 499,
    x: 10000,
    y: 25000,
    expected: 400,
    scanned: true,
  },
  {
    id: 'parent499-outside-left-to-403',
    currentZoneId: 499,
    x: 9999.99,
    y: 27500,
    expected: 403,
    scanned: true,
  },
  {
    id: 'parent399-exterior-to-321',
    currentZoneId: 399,
    x: 37500,
    y: 19999,
    expected: 321,
    scanned: true,
  },
  {
    id: 'parent499-no-match-falls-back-current',
    currentZoneId: 499,
    x: -1,
    y: 13000,
    expected: 499,
    scanned: true,
  },
]);
const positionFixtureEvidence = POSITION_FIXTURES.map((fixture) => {
  const result = originalPositionResolver(
    fixture.currentZoneId,
    fixture.x,
    fixture.y,
  );
  assertEqual(`position.${fixture.id}.result`, result.resultZoneId, fixture.expected);
  assertEqual(
    `position.${fixture.id}.scanned`,
    result.typeGate.scanned,
    fixture.scanned,
  );
  return {
    id: fixture.id,
    request: {
      currentZoneId: fixture.currentZoneId,
      x: fixture.x,
      y: fixture.y,
    },
    currentType: originalZoneType(fixture.currentZoneId),
    typeGate: result.typeGate,
    resultZoneId: result.resultZoneId,
    matchedCandidateId: result.matchedCandidateId,
    fallback: result.fallback,
  };
});

const sourceAnchors = {
  authorityActiveIds: sourceAnchor(
    'anchor.authority.activeIds',
    'gayax-web/src/map-zone-authority.js',
    'export const ACTIVE_ZONE_IDS = Object.freeze([',
  ),
  authorityIsCombined: sourceAnchor(
    'anchor.authority.isCombined',
    'gayax-web/src/map-zone-authority.js',
    'export function isCombinedZone(zoneId) {',
  ),
  authorityResolve: sourceAnchor(
    'anchor.authority.resolve',
    'gayax-web/src/map-zone-authority.js',
    'export function resolveServerSplitZoneId(currentZoneId, x, y) {',
  ),
  authorityActiveFilter: sourceAnchor(
    'anchor.authority.activeFilter',
    'gayax-web/src/map-zone-authority.js',
    'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
  ),
  authorityGetPlayer: sourceAnchor(
    'anchor.authority.getPlayer',
    'gayax-web/src/map-zone-authority.js',
    'export function getPlayerSplitZoneId(currentZoneId, x, y) {',
  ),
  authorityGetPlayerCallsResolve: sourceAnchor(
    'anchor.authority.getPlayerCallsResolve',
    'gayax-web/src/map-zone-authority.js',
    '? resolveServerSplitZoneId(numericCurrentZoneId, x, y)',
  ),
  authorityShadowCenterX: sourceAnchor(
    'anchor.authority.shadowCenterX',
    'gayax-web/src/map-zone-authority.js',
    'const centerX = 12500;',
  ),
  authorityShadowCenterY: sourceAnchor(
    'anchor.authority.shadowCenterY',
    'gayax-web/src/map-zone-authority.js',
    'const centerY = 27500;',
  ),
  authorityShadowResolver: sourceAnchor(
    'anchor.authority.shadowResolver',
    'gayax-web/src/map-zone-authority.js',
    'const splitResult = resolveServerSplitZoneId(499, centerX, centerY);',
  ),
  authorityShadowResult: sourceAnchor(
    'anchor.authority.shadowResult',
    'gayax-web/src/map-zone-authority.js',
    'split499CenterResult: String(splitResult),',
  ),
  authorityOverlay420: sourceAnchor(
    'anchor.authority.overlay420',
    'gayax-web/src/map-zone-authority.js',
    'const overlay420 = {',
  ),
  authorityModel: sourceAnchor(
    'anchor.authority.model',
    'gayax-web/src/map-zone-authority.js',
    'export function getZoneAuthorityModel() {',
  ),
  clientMapAuthority: sourceAnchor(
    'anchor.clientMap.authority',
    'gayax-web/src/client-map.js',
    'authority: getZoneAuthorityModel(),',
  ),
  referenceAuthorityInit: sourceAnchor(
    'anchor.reference.authorityInit',
    'gayax-web/src/reference.js',
    'const zoneAuthority = getZoneAuthorityModel();',
  ),
  referenceAuthorityPayload: sourceAnchor(
    'anchor.reference.authorityPayload',
    'gayax-web/src/reference.js',
    'zoneAuthority: clone(zoneAuthority),',
  ),
  serverClientMapRoute: sourceAnchor(
    'anchor.server.clientMapRoute',
    'gayax-web/src/server.js',
    "route === '/api/client-map'",
  ),
  serverClientMapReply: sourceAnchor(
    'anchor.server.clientMapReply',
    'gayax-web/src/server.js',
    'sendJson(res, 200, getClientMapOverview());',
  ),
  serverReferenceRoute: sourceAnchor(
    'anchor.server.referenceRoute',
    'gayax-web/src/server.js',
    "route === '/api/reference'",
  ),
  serverReferenceReply: sourceAnchor(
    'anchor.server.referenceReply',
    'gayax-web/src/server.js',
    'sendJson(res, 200, referenceOverview());',
  ),
  publicClientMapFetch: sourceAnchor(
    'anchor.public.clientMapFetch',
    'gayax-web/public/app.js',
    "api('/api/client-map'),",
  ),
  publicReferenceFetch: sourceAnchor(
    'anchor.public.referenceFetch',
    'gayax-web/public/app.js',
    "api('/api/reference'),",
  ),
  publicClientMapStore: sourceAnchor(
    'anchor.public.clientMapStore',
    'gayax-web/public/app.js',
    'state.clientMap = clientMapResult;',
  ),
  publicReferenceStore: sourceAnchor(
    'anchor.public.referenceStore',
    'gayax-web/public/app.js',
    'state.reference = referenceResult;',
  ),
  travelAuthorityImport: sourceAnchor(
    'anchor.travel.authorityImport',
    'gayax-web/src/travel-network.js',
    'getTravelZoneAuthority,',
  ),
  travelCombinedBasis: sourceAnchor(
    'anchor.travel.combinedBasis',
    'gayax-web/src/travel-network.js',
    "mappingBasis: 'combined-zone-membership',",
  ),
  travelDirectZpFalse: sourceAnchor(
    'anchor.travel.directZpFalse',
    'gayax-web/src/travel-network.js',
    'directZoningPoint: false,',
  ),
  travelCombinedSource: sourceAnchor(
    'anchor.travel.combinedSource',
    'gayax-web/src/travel-network.js',
    'source: COMBINED_ZONE_EDGE_SOURCE,',
  ),
  travelLegacyZpids: sourceAnchor(
    'anchor.travel.legacyZpids',
    'gayax-web/src/travel-network.js',
    'legacySplitZpids: Object.freeze([61, 62, 81, 82, 85, 86]),',
  ),
  travelTransitionPolicy: sourceAnchor(
    'anchor.travel.transitionPolicy',
    'gayax-web/src/travel-network.js',
    "transition: 'web-adaptation-combined-zone-membership-gate-v1',",
  ),
  worldsCombinedTransitionMode: sourceAnchor(
    'anchor.worlds.combinedTransitionMode',
    'gayax-web/src/worlds.js',
    'transitionMode: combinedZoneMapping',
  ),
  worldsCombinedTransitionValue: sourceAnchor(
    'anchor.worlds.combinedTransitionValue',
    'gayax-web/src/worlds.js',
    "? 'combined-zone-membership'",
  ),
  auditFullTableSplit: sourceAnchor(
    'anchor.audit.fullTableSplit',
    'gayax-web/scripts/audit-zone-authority-drift.mjs',
    'export function resolveServerSplitZoneId(rows, currentZoneId, x, y) {',
  ),
  auditFullTablePosition: sourceAnchor(
    'anchor.audit.fullTablePosition',
    'gayax-web/scripts/audit-zone-authority-drift.mjs',
    'export function resolveServerPositionZoneId(rows, currentZoneId, x, y) {',
  ),
  w020TestSharedCenter: sourceAnchor(
    'anchor.w020Test.sharedCenter',
    'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
    'assert.equal(resolveServerSplitZoneId(499, 12500, 27500), 410);',
  ),
  w020TestMinBoundary: sourceAnchor(
    'anchor.w020Test.minBoundary',
    'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
    'assert.equal(resolveServerSplitZoneId(499, 10000, 25000), 410);',
  ),
  w020TestMaxBoundary: sourceAnchor(
    'anchor.w020Test.maxBoundary',
    'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
    'assert.equal(resolveServerSplitZoneId(499, 15000, 30000), 410);',
  ),
  w020TestOutsideLeft: sourceAnchor(
    'anchor.w020Test.outsideLeft',
    'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
    'assert.equal(resolveServerSplitZoneId(499, 9999.99, 27500), 499);',
  ),
  w020TestOutsideParent: sourceAnchor(
    'anchor.w020Test.outsideParent',
    'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
    'assert.equal(resolveServerSplitZoneId(499, -1, 13000), 499);',
  ),
  w020TestPlayerCenter: sourceAnchor(
    'anchor.w020Test.playerCenter',
    'gayax-web/test/rf-w020-portal-transaction-alignment.test.js',
    'assert.equal(getPlayerSplitZoneId(499, 12500, 27500), 410);',
  ),
  w020VerifierCenter: sourceAnchor(
    'anchor.w020Verifier.center',
    'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
    "['center', 12500, 27500, 410],",
  ),
  w020VerifierMinBoundary: sourceAnchor(
    'anchor.w020Verifier.minBoundary',
    'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
    "['min-boundary', 10000, 25000, 410],",
  ),
  w020VerifierMaxBoundary: sourceAnchor(
    'anchor.w020Verifier.maxBoundary',
    'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
    "['max-boundary', 15000, 30000, 410],",
  ),
  w020VerifierOutsideLeft: sourceAnchor(
    'anchor.w020Verifier.outsideLeft',
    'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
    "['outside-left', 9999.99, 27500, 499],",
  ),
  w020VerifierOutsideParent: sourceAnchor(
    'anchor.w020Verifier.outsideParent',
    'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs',
    "['outside-parent', -1, 13000, 499],",
  ),
};

function walkJavaScriptFiles(directory) {
  const found = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      found.push(...walkJavaScriptFiles(absolutePath));
    } else if (entry.isFile() && /\.(?:js|mjs)$/.test(entry.name)) {
      found.push(absolutePath);
    }
  }
  return found;
}

const productionSourcePaths = [
  ...historicalSourceSnapshot.index.e137.productionSourcePaths,
];
const productionSourceTexts = new Map(
  productionSourcePaths.map((relativePath) => {
    const historicalEntry = historicalE137Sources.get(relativePath);
    if (!historicalEntry) {
      throw new Error(
        `historical E137 production source missing from snapshot: ${relativePath}`,
      );
    }
    return [relativePath, historicalEntry.buffer.toString('utf8')];
  }),
);
function collectLiteralOccurrences(filePaths, literal) {
  const escapedLiteral = literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\b${escapedLiteral}\\b`);
  const occurrences = [];
  for (const relativePath of filePaths) {
    const text = relativePath in sourceSnapshots
      ? sourceTexts.get(relativePath)
      : productionSourceTexts.get(relativePath);
    const lines = text.split(/\r?\n/);
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      if (pattern.test(lines[lineIndex])) {
        occurrences.push({
          path: relativePath,
          line: lineIndex + 1,
          text: lines[lineIndex].trim(),
        });
      }
    }
  }
  return occurrences;
}

const authorityRelativePath = 'gayax-web/src/map-zone-authority.js';
const externalProductionPaths = productionSourcePaths.filter(
  (relativePath) => relativePath !== authorityRelativePath,
);
const resolverLiterals = [
  'getPlayerSplitZoneId',
  'resolveServerSplitZoneId',
  'isCombinedZone',
];
const externalResolverOccurrences = {};
for (const literal of resolverLiterals) {
  const occurrences = collectLiteralOccurrences(
    externalProductionPaths,
    literal,
  );
  externalResolverOccurrences[literal] = occurrences;
  assertEqual(
    `consumer.production.${literal}.externalCount`,
    occurrences.length,
    0,
  );
}
check(
  'consumer.production.fileCountPositive',
  productionSourcePaths.length >= 50,
  `${productionSourcePaths.length} files`,
);
assertEqual(
  'consumer.production.includesRender',
  productionSourcePaths.includes('gayax-web/public/world-renderer.js'),
  true,
);
assertEqual(
  'consumer.production.includesTravel',
  productionSourcePaths.includes('gayax-web/src/travel-network.js'),
  true,
);
assertEqual(
  'consumer.production.includesWorlds',
  productionSourcePaths.includes('gayax-web/src/worlds.js'),
  true,
);

const authorityLiteralOccurrences = Object.fromEntries(
  resolverLiterals.map((literal) => [
    literal,
    collectLiteralOccurrences([authorityRelativePath], literal),
  ]),
);
assertEqual(
  'consumer.authority.getPlayerDefinitionCount',
  authorityLiteralOccurrences.getPlayerSplitZoneId.length,
  1,
);
assertEqual(
  'consumer.authority.resolveCount',
  authorityLiteralOccurrences.resolveServerSplitZoneId.length,
  3,
);
assertEqual(
  'consumer.authority.isCombinedCount',
  authorityLiteralOccurrences.isCombinedZone.length,
  2,
);
assertJsonEqual(
  'consumer.authority.resolveSites',
  authorityLiteralOccurrences.resolveServerSplitZoneId.map((entry) => entry.line),
  [
    sourceAnchors.authorityResolve.matches[0].line,
    sourceAnchors.authorityGetPlayerCallsResolve.matches[0].line,
    sourceAnchors.authorityShadowResolver.matches[0].line,
  ],
);

const modelConsumerOccurrences = collectLiteralOccurrences(
  productionSourcePaths,
  'getZoneAuthorityModel',
);
const modelConsumerFiles = [...new Set(
  modelConsumerOccurrences.map((entry) => entry.path),
)].sort();
assertJsonEqual(
  'consumer.getZoneAuthorityModel.files',
  modelConsumerFiles,
  [
    'gayax-web/src/client-map.js',
    'gayax-web/src/map-zone-authority.js',
    'gayax-web/src/reference.js',
  ],
);
assertEqual('consumer.getZoneAuthorityModel.occurrenceCount', modelConsumerOccurrences.length, 6);

const publicSourcePaths = productionSourcePaths.filter(
  (relativePath) => relativePath.startsWith('gayax-web/public/'),
);
const publicAuthorityModelTerms = [
  'zoneAuthority',
  'overlay420',
  'split499Center',
];
const publicAuthorityModelOccurrences = {};
for (const literal of publicAuthorityModelTerms) {
  const occurrences = collectLiteralOccurrences(publicSourcePaths, literal);
  publicAuthorityModelOccurrences[literal] = occurrences;
  assertEqual(`consumer.public.${literal}.count`, occurrences.length, 0);
}

const w020TestRelativePath =
  'gayax-web/test/rf-w020-portal-transaction-alignment.test.js';
const w020TestText = sourceTexts.get(w020TestRelativePath);
const w020TestSplitCalls = w020TestText.match(
  /resolveServerSplitZoneId\(499,\s*[^)]+\)/g,
) ?? [];
assertEqual('w020Test.splitCallCount', w020TestSplitCalls.length, 5);
const w020VerifierRelativePath =
  'gayax-web/scripts/verify-rf-w020-portal-transaction.mjs';
const w020VerifierText = sourceTexts.get(w020VerifierRelativePath);
const w020VerifierVectorCount = (
  w020VerifierText.match(/\['(?:center|min-boundary|max-boundary|outside-left|outside-parent)',/g)
  ?? []
).length;
assertEqual('w020Verifier.vectorCount', w020VerifierVectorCount, 5);

const authorityModel = getZoneAuthorityModel();
assertEqual('model.zoneIdentityCount', authorityModel.zones.length, 49);
assertJsonEqual(
  'model.zoneIdentityIds',
  authorityModel.zones.map((entry) => Number(entry.zoneId)),
  [...expectedClientOrder].sort(numericSort),
);
const zone420Overlay = authorityModel.overlays?.zone420;
check('model.overlay420.present', Boolean(zone420Overlay), 'zone420 overlay');
assertEqual('model.overlay420.zoneId', zone420Overlay.zoneId, '420');
assertEqual('model.overlay420.parentZoneId', zone420Overlay.parentZoneId, '499');
assertEqual(
  'model.overlay420.shareBounds',
  zone420Overlay.shareBoundsWithRegionZoneId,
  '410',
);
assertEqual('model.overlay420.boundsEqual', zone420Overlay.boundsEqual, true);
assertEqual('model.overlay420.zone410TypeMask', zone420Overlay.zone410TypeMask, 0);
assertEqual('model.overlay420.zone420TypeMask', zone420Overlay.zone420TypeMask, 5);
assertEqual(
  'model.overlay420.runtimeOrder410Before420',
  zone420Overlay.runtimeOrder410Before420,
  true,
);
assertJsonEqual('model.overlay420.split499Center', zone420Overlay.split499Center, {
  x: 12500,
  y: 27500,
  resolvedZoneId: '410',
});
assertJsonEqual(
  'model.overlay420.clientSelectorCenter',
  zone420Overlay.clientSelectorCenter,
  {
    chunkX: 1025,
    chunkY: 1055,
    resolvedZoneId: String(sharedProbeClientSelector),
  },
);

const travelNetwork = getTravelNetwork();
const combinedTravelEdges = travelNetwork.edges.filter(
  (edge) => edge.combinedZoneMapping,
);
assertEqual('travel.combinedEdgeCount', combinedTravelEdges.length, 1);
const combinedTravelEdge = combinedTravelEdges[0];
assertEqual('travel.combinedEdge.id', combinedTravelEdge.id, '499<->410');
assertEqual('travel.combinedEdge.pairKey', combinedTravelEdge.pairKey, '410-499');
assertEqual('travel.combinedEdge.directZoningPoint', combinedTravelEdge.directZoningPoint, false);
assertEqual(
  'travel.combinedEdge.runtimeTransition',
  combinedTravelEdge.runtimePolicy.transition,
  'web-adaptation-combined-zone-membership-gate-v1',
);
assertJsonEqual(
  'travel.combinedEdge.directionIds',
  combinedTravelEdge.directions.map((entry) => entry.id),
  ['499->410', '410->499'],
);
check(
  'travel.combinedEdge.directionsUseMembershipBasis',
  combinedTravelEdge.directions.every(
    (entry) => entry.mappingBasis === 'combined-zone-membership',
  ),
  combinedTravelEdge.directions.map((entry) => entry.mappingBasis).join(','),
);
assertJsonEqual(
  'travel.combinedEdge.legacySplitZpids',
  combinedTravelEdge.evidence.legacySplitZpids,
  [61, 62, 81, 82, 85, 86],
);
const world499 = WORLDS.get('499');
const world410 = WORLDS.get('410');
check('worlds.499And410.present', Boolean(world499 && world410), '17 worlds');
const gate499To410 = world499.portals.find(
  (entry) => String(entry.destinationZoneId) === '410',
);
const gate410To499 = world410.portals.find(
  (entry) => String(entry.destinationZoneId) === '499',
);
check('worlds.499To410.gate', Boolean(gate499To410), 'gate-zone-410');
check('worlds.410To499.gate', Boolean(gate410To499), 'gate-zone-499');
assertEqual('worlds.499To410.transitionMode', gate499To410.transitionMode, 'combined-zone-membership');
assertEqual('worlds.410To499.transitionMode', gate410To499.transitionMode, 'combined-zone-membership');
assertEqual('worlds.499To410.routeCombined', gate499To410.routeCombinedZoneMapping, true);
assertEqual('worlds.410To499.routeCombined', gate410To499.routeCombinedZoneMapping, true);
assertEqual('worlds.410To499.exitBand', gate410To499.combinedZoneBoundaryExit, true);

const functionByName = new Map(
  zonedFunctionEvidence.map((entry) => [entry.name, entry]),
);
const counts = Object.freeze({
  rawZoneDataRows: runtimeZoneRows.length,
  clientZoneRows: clientZoneRows.length,
  comparableClientCenters: resolverRows.length,
  consistentCenters: matchedRows.length,
  divergentCenters: divergentRows.length,
  fallbackToParentDivergences: fallbackRows.length,
  activeCandidateRerouteDivergences: activeRerouteRows.length,
  activeZoneIds: activeZoneSet.size,
  excludedRawZones: excludedZoneIds.length,
  excludedLegacyRegions: LEGACY_REGION_IDS.length,
  excludedShadow420: 1,
  excludedExtraZones: extraExcludedIds.length,
  clientOnlyNameRows: clientOnlyIds.length,
  quantizedBoundDeltaFields: quantizedBoundDeltas.length,
  maxQuantizedBoundDelta: round(maxBoundDelta.delta, 9),
  verifiedZonedFunctions: zonedFunctionEvidence.length,
  verifiedDirectCallRelations: DIRECT_CALL_SPECS.length,
  verifiedRawAnchors: RAW_ANCHORS.length,
  sourceAnchorCount: Object.keys(sourceAnchors).length,
  productionSourceFilesScanned: productionSourcePaths.length,
  externalProductionResolverReferences:
    externalResolverOccurrences.getPlayerSplitZoneId.length
    + externalResolverOccurrences.resolveServerSplitZoneId.length
    + externalResolverOccurrences.isCombinedZone.length,
  publicAuthorityPayloadDirectConsumers:
    publicAuthorityModelOccurrences.zoneAuthority.length
    + publicAuthorityModelOccurrences.overlay420.length
    + publicAuthorityModelOccurrences.split499Center.length,
});

const readonlyBoundary = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/acceptance-contract.json`,
    `${outputDirectoryRelative}/call-chain-domain-matrix.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/implementation-contract.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/resolver-divergence-matrix.json`,
    reportRelativePath,
  ],
  notModified: [
    'product runtime source code',
    'shared indexes, versions, CSV/JSON ledgers, or other lane files',
    'client/server binaries, FRM/MYD tables, GRS packages, or imported map archives',
    'existing verifiers, artifacts, and reports',
    'Git index, branches, commits, or remotes',
  ],
  excludedInputs: [
    'gayax-web/output/reverse-e135-zone-ownership-closure/evidence.json',
    'gayax-web/output/reverse-e135-zone-ownership-closure/manifest.json',
    'gayax-web/output/reverse-e135-zone-ownership-closure/zone-ownership-matrix.json',
    'gayax-web/output/reverse-e135-zone-ownership-closure/zone-classification-summary.json',
    'gayax-web/output/reverse-e135-zone-ownership-closure/implementation-contract.json',
    'gayax-web/output/reverse-e135-zone-ownership-closure/zone-runtime-contract.json',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI or browser rendering',
    'server or client process start',
    'GitHub operations',
  ],
});

function callEdge(relationId) {
  const relation = directCallEvidence[relationId];
  return {
    relation: relationId,
    targetFunction: relation.targetFunction,
    targetAddress: relation.targetAddress,
    calls: relation.hits.map((hit) => ({
      site: hit.site,
      caller: hit.caller?.name ?? null,
      callerAddress: hit.caller?.address ?? null,
      callerSha256: hit.caller?.sha256 ?? null,
    })),
  };
}

const callChainDomainMatrix = {
  schema: 'gayax.e137.zone-resolver-call-chain-domain-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  scope: {
    staticOnly: true,
    runtimeClaim: false,
    question:
      'Where do the two Zone coordinate resolvers obtain inputs, what do they return, who consumes their results, and which business surfaces can the 43 Web divergences reach?',
  },
  resolverContracts: {
    get_player_split_zoneid: {
      symbol: functionByName.get('get_player_split_zoneid'),
      logicalSignature: 'void -> uint16 (implicit zoned process context)',
      inputs: {
        currentZoneId: 'global zoneid',
        x: 'float at find_spawn_playerpointer()+0x154',
        y: 'float at find_spawn_playerpointer()+0x158',
        table: 'ZoneData runtime rows loaded by ORDER BY ZoneID',
      },
      semantics: [
        'Only a combined current zone (zoneid % 100 > 89) scans candidates.',
        'Candidates satisfy floor(current/100)*100 <= candidate < current in ascending runtime order.',
        'The first inclusive AABB match is returned; otherwise the current global zoneid is returned.',
      ],
      outputs: {
        type: 'uint16 zone id',
        fallback: 'current global zoneid',
      },
      directCallerClosure: {
        exactDirectCallSiteCount: 2,
        callers: callEdge('get_player_split_zoneid').calls,
        indirectOrRuntimeCallers: 'not excluded; open residual E137-R07',
      },
      controlled47CenterProbeBoundary:
        'The 47-row matrix uses family parent as currentZoneId and each Zone bounds center as x/y to exercise the resolver function over comparable centers. It is a deterministic static probe, not a claim that a live player at every center has that parent as current zone.',
    },
    get_zoneid_for_position: {
      symbol: functionByName.get('get_zoneid_for_position'),
      logicalSignature: 'uint32 currentZoneId, float x, float y -> uint32',
      inputs: {
        currentZoneId: 'explicit parameter; process_UpGetCharList reads the saved character-record zone field',
        x: 'explicit parameter; saved character-record coordinate',
        y: 'explicit parameter; saved character-record coordinate',
        typeGate: 'get_zone_type(currentZoneId)',
      },
      semantics: [
        'If get_zone_type(currentZoneId) != 0, return currentZoneId without scanning.',
        'Only Type == 0 scans the same hundreds bucket and excludes candidate % 100 == 99.',
        'The first inclusive AABB match is returned; decompiled cross-check shows no-match fallback to global zoneid.',
      ],
      outputs: {
        type: 'uint32 zone id',
        fallback:
          'global zoneid in decompiled cross-check; E137 fixtures set global zoneid equal to the explicit input',
      },
      directCallerClosure: {
        exactDirectCallSiteCount: 1,
        callers: callEdge('get_zoneid_for_position').calls,
        indirectOrRuntimeCallers: 'not excluded; open residual E137-R08',
      },
      distinctionFromSplitResolver: [
        'Different input contract: explicit current/x/y versus implicit player context.',
        'Different type gate: non-zero current Type returns immediately.',
        'Different family filter: excludes %100==99 rather than requiring candidate < current in a combined parent.',
        'Different consumer: character selection roster payload, not WHO presence metadata.',
      ],
    },
    get_zone_type: {
      symbol: functionByName.get('get_zone_type'),
      semantics: 'Returns ZoneData Type for the requested ZoneID or 0 when absent.',
      directCallerClosure: callEdge('get_zone_type'),
    },
    get_zoning_dest_zoneid: {
      symbol: functionByName.get('get_zoning_dest_zoneid'),
      semantics: [
        'Scans ZoningPoint rows for the spawn and uses closed x/y/z trigger-box containment.',
        'Accepts a row only when zonestatus[ToZoneID] == 1.',
        'Uses no active17 whitelist and does not call get_player_split_zoneid or get_zoneid_for_position.',
        'No accepted row returns current zoneid with zero deltas.',
      ],
      directCallerClosure: callEdge('get_zoning_dest_zoneid'),
    },
    get_zone_ip_port: {
      symbol: functionByName.get('get_zone_ip_port'),
      semantics:
        'Looks up destination endpoint metadata via get_zone_type; no split or position resolver call.',
      directCallerClosure: callEdge('get_zone_ip_port'),
    },
    send_enter_zone: {
      symbol: functionByName.get('send_enter_zone'),
      semantics:
        'Packages current zone id, spawn coordinates and zone name, then calls DoEnterZone response opcode 0x0004; no split or position resolver call.',
      directCallerClosure: callEdge('send_enter_zone'),
    },
  },
  chains: [
    {
      id: 'who-32-channel',
      domain: 'WHO / presence-list display metadata',
      entry: {
        requestOpcode: '0xa006',
        rawCompareAnchors: [
          rawAnchorEvidence['dispatch.request0xa006.first'],
          rawAnchorEvidence['dispatch.request0xa006.second'],
          rawAnchorEvidence['dispatch.request0xa006.third'],
        ],
        dispatchCalls: callEdge('GDoWhoList'),
      },
      edges: [
        callEdge('adjust_current_zone_location'),
        callEdge('get_player_locationid'),
        callEdge('is_combined_zone'),
        callEdge('get_player_split_zoneid'),
        callEdge('DoWhoList'),
      ],
      inputReturn:
        'Global zoneid plus player coordinates determine a uint16 zone id; nonzero get_player_locationid wins first, otherwise combined-zone split resolution supplies the row zone.',
      mutation:
        'Writes the zone id into a local WHO list row at +0x18 with stride 0x20; returns void.',
      response: {
        function: 'DoWhoList',
        symbol: functionByName.get('DoWhoList'),
        responseOpcode: '0x00b3',
        rawAnchor: rawAnchorEvidence['response.DoWhoList.opcode0x00b3'],
      },
      businessBoundary:
        'WHO list presentation/query metadata only; no teleport, portal transition, or current-zone write is in this call chain.',
    },
    {
      id: 'who-97-channel',
      domain: 'WHO / Unicode presence-list display metadata',
      entry: {
        requestOpcode: '0xa074',
        rawCompareAnchor: rawAnchorEvidence['dispatch.request0xa074'],
        dispatchCalls: callEdge('GDoWhoList97'),
      },
      edges: [
        callEdge('adjust_current_zone_location_97'),
        callEdge('get_player_locationid'),
        callEdge('is_combined_zone'),
        callEdge('get_player_split_zoneid'),
        callEdge('DoWhoList97'),
      ],
      inputReturn:
        'Same split semantics over Unicode WHO rows; nonzero get_player_locationid wins first, otherwise combined-zone split resolution supplies the row zone.',
      mutation:
        'Writes the zone id into a local WHO row at +0x22 with stride 0x28; returns void.',
      response: {
        function: 'DoWhoList97',
        symbol: functionByName.get('DoWhoList97'),
        responseOpcode: '0x014e',
        rawAnchor: rawAnchorEvidence['response.DoWhoList97.opcode0x014e'],
      },
      businessBoundary:
        'Unicode WHO list presentation/query metadata only; no teleport, portal transition, or current-zone write is in this call chain.',
    },
    {
      id: 'char-list-request-8024',
      domain: 'login character-selection roster saved position display',
      entry: {
        requestOpcode: '0x8024',
        rawCompareAnchor: rawAnchorEvidence['dispatch.request0x8024'],
        dispatchCalls: callEdge('DoUpGetCharList2'),
      },
      edges: [
        callEdge('process_UpGetCharList'),
        callEdge('get_zone_type'),
        callEdge('get_zoneid_for_position'),
        callEdge('DoCharList2'),
      ],
      inputReturn:
        'For up to five saved characters, invokes get_zoneid_for_position with the saved character ZoneID and saved x/y; Type != 0 returns that saved zone immediately, Type == 0 may scan.',
      response: {
        function: 'DoCharList2',
        symbol: functionByName.get('DoCharList2'),
        responseOpcode: '0x00fa',
        rawAnchor: rawAnchorEvidence['response.DoCharList2.opcode0x00fa'],
      },
      businessBoundary:
        'Character-selection roster field; does not call get_player_split_zoneid and does not execute travel.',
    },
    {
      id: 'char-list-request-8065',
      domain: 'login character-selection roster saved position display variant',
      entry: {
        requestOpcode: '0x8065',
        rawCompareAnchor: rawAnchorEvidence['dispatch.request0x8065'],
        dispatchCalls: callEdge('DoUpGetCharList3'),
      },
      edges: [
        callEdge('process_UpGetCharList'),
        callEdge('get_zone_type'),
        callEdge('get_zoneid_for_position'),
        callEdge('DoCharList2'),
      ],
      inputReturn:
        'Shares process_UpGetCharList semantics and DoCharList2 response with request 0x8024.',
      response: {
        function: 'DoCharList2',
        responseOpcode: '0x00fa',
      },
      businessBoundary:
        'Character-selection roster field only; no split resolver call and no travel execution.',
    },
    {
      id: 'localspawn-zoning-transition',
      domain: 'heartbeat local-spawn transition / explicit ZoningPoint travel',
      entry: {
        lifecycleCallers: callEdge('heartbeat'),
        dispatchCalls: callEdge('perform_localspawn'),
      },
      edges: [
        callEdge('get_zoning_dest_zoneid'),
        callEdge('do_spawn_enter_newzone'),
        callEdge('spawn_goto_zone'),
        callEdge('spawn_goto_zone_safepoint'),
        callEdge('get_zone_ip_port'),
        callEdge('get_zone_type'),
      ],
      inputReturn:
        'Spawn x/y/z and zonestatus drive an explicit ZoningPoint match; accepted target status 1 yields destination plus deltas; no match yields current zone and zero offsets.',
      consumer:
        'do_spawn_enter_newzone applies level/ticket conditions; spawn_goto_zone updates session position/zone and connects; safepoint path is fallback.',
      businessBoundary:
        'Explicit travel uses ZoningPoint and zonestatus, not the split/position coordinate resolvers.',
    },
    {
      id: 'event-teleport-and-direct-effects',
      domain: 'event teleport, gate, evacuation, summon, GM move and direct-effect relocation',
      edges: [
        callEdge('locate_player_zoneid_area'),
        callEdge('do_spawn_enter_newzone'),
        callEdge('get_zone_ip_port'),
        callEdge('get_zone_type'),
      ],
      inputReturn:
        'Event/GM move paths call locate_player_zoneid_area and resolve endpoints through get_zone_ip_port; direct-effect paths call do_spawn_enter_newzone.',
      businessBoundary:
        'No direct call edge to get_player_split_zoneid or get_zoneid_for_position; split divergence must not be used as proof of portal/event routing.',
    },
    {
      id: 'zone-info-and-auto-release',
      domain: 'zone endpoint query and auto-release endpoint resolution',
      edges: [
        callEdge('get_zone_ip_port'),
        callEdge('get_zone_type'),
      ],
      inputReturn:
        'DoUpGetZoneInfo and auto_release_player resolve endpoint metadata via get_zone_ip_port -> get_zone_type.',
      businessBoundary:
        'No split or position resolver call in the inspected chain.',
    },
    {
      id: 'enter-zone-state-and-response',
      domain: 'current-zone state write and EnterZone downlink',
      entry: {
        rawCallSites: [
          callEdge('DoUpEnterZone'),
          callEdge('DoUpEnterZone2'),
        ],
        request8066Anchor: rawAnchorEvidence['dispatch.request0x8066.first'],
        request8001EvidenceGrade:
          'B: Ghidra switch arm identifies DoUpEnterZone; direct interpret_single call site 0x0806a001 is raw ELF-verified',
      },
      edges: [
        callEdge('process_UpEnterZone'),
        callEdge('send_enter_zone'),
        callEdge('DoEnterZone'),
      ],
      response: {
        function: 'DoEnterZone',
        symbol: functionByName.get('DoEnterZone'),
        responseOpcode: '0x0004',
        rawAnchor: rawAnchorEvidence['response.DoEnterZone.opcode0x0004'],
      },
      businessBoundary:
        'Packages and sends current zone state; no split or position resolver call.',
    },
    {
      id: 'web-authority-payload',
      domain: 'reference / map-authority payload and single shadow probe',
      edges: [
        {
          from: 'getZoneAuthorityModel',
          to: 'client-map.getClientMapOverview.authority',
          route: 'GET /api/client-map',
        },
        {
          from: 'getZoneAuthorityModel',
          to: 'reference.referenceOverview.zoneAuthority',
          route: 'GET /api/reference',
        },
        {
          from: 'buildShadowRecord',
          to: 'resolveServerSplitZoneId(499,12500,27500)',
          result: 410,
        },
      ],
      consumers:
        'Public app fetches and stores both payloads; no literal zoneAuthority/overlay420/split499Center consumer exists in public JavaScript.',
      businessBoundary:
        'Only production resolver invocation is the 499/410/420 shadow probe; getPlayerSplitZoneId has no production business caller.',
    },
    {
      id: 'web-combined-world-gate',
      domain: 'online travel 499 <-> 410 gate',
      edges: [
        {
          from: 'travel-network.buildCombinedZoneMappingEdge',
          to: '499<->410 directions',
          basis: 'combined-zone-membership',
          transition: 'web-adaptation-combined-zone-membership-gate-v1',
        },
        {
          from: 'worlds.WORLDS.499/410.portals',
          to: 'combined-zone-membership gates',
        },
      ],
      businessBoundary:
        'Static membership adaptation for separate Web world instances; it does not import or call either resolver.',
    },
  ],
  directCallGraph: directCallEvidence,
  noSplitCallerIsolation: {
    get_player_split_zoneid: {
      exactDirectCallTargets: ['adjust_current_zone_location', 'adjust_current_zone_location_97'],
      allCalls: callEdge('get_player_split_zoneid'),
      conclusion:
        'All ELF direct-call references are confined to the two WHO list adjust functions. No direct reference exists from ZoningPoint, spawn, enter-zone, event, GM move, endpoint lookup, or render code.',
    },
    get_zoneid_for_position: {
      exactDirectCallTargets: ['process_UpGetCharList'],
      allCalls: callEdge('get_zoneid_for_position'),
      conclusion:
        'The only ELF direct-call reference is the character-list builder. It is not called by get_player_split_zoneid or explicit travel chains.',
    },
    get_zone_type: {
      exactDirectCallTargets: ['get_zone_ip_port', 'get_zoneid_for_position'],
      allCalls: callEdge('get_zone_type'),
      conclusion:
        'Type lookup has exactly two direct callers and does not route through split resolution.',
    },
    unresolvedCallMechanisms: [
      'indirect function-pointer dispatch not statically resolved',
      'runtime-loaded modules or patches outside the frozen ELF',
      'external processes or network peer behavior',
    ],
  },
  webConsumerClosure: {
    productionFilesScanned: productionSourcePaths,
    externalResolverOccurrences: externalResolverOccurrences,
    authorityResolverOccurrences: authorityLiteralOccurrences,
    getZoneAuthorityModelOccurrences: modelConsumerOccurrences,
    publicPayloadConsumerOccurrences: publicAuthorityModelOccurrences,
    travelNetwork: {
      combinedEdgeCount: combinedTravelEdges.length,
      edgeId: combinedTravelEdge.id,
      mappingBasis: combinedTravelEdge.directions[0].mappingBasis,
      transition: combinedTravelEdge.runtimePolicy.transition,
      directZoningPoint: combinedTravelEdge.directZoningPoint,
      resolverCaller: false,
    },
    worlds: {
      zone499To410TransitionMode: gate499To410.transitionMode,
      zone410To499TransitionMode: gate410To499.transitionMode,
      resolverCaller: false,
    },
    shadowProbe: {
      function: 'buildShadowRecord',
      call: 'resolveServerSplitZoneId(499, 12500, 27500)',
      result: 410,
      labelInSource: 'split499CenterResult',
      raw499Center: { x: 12500, y: 24000 },
      raw499CenterOriginalResult: 400,
      raw499CenterWebResult: 499,
      interpretation:
        'The source label uses the shared 410/420 center, not raw Zone 499 center; this probe is not full boundary or full center parity.',
    },
  },
  divergenceAttribution: {
    counts: {
      totalRows: resolverRows.length,
      divergentRows: divergentRows.length,
      matchedRows: matchedRows.length,
      fallbackToParent: fallbackRows.length,
      activeCandidateReroute: activeRerouteRows.length,
    },
    contributesToAll43Divergences: {
      originalFunction: 'get_player_split_zoneid',
      originalCallPath: [
        'adjust_current_zone_location / adjust_current_zone_location_97',
        'GDoWhoList / GDoWhoList97',
        'interpret_single request opcodes 0xa006 / 0xa074',
        'DoWhoList / DoWhoList97 response opcodes 0x00b3 / 0x014e',
      ],
      originalBusinessDomain:
        'WHO / presence-list row display metadata; local list mutation only',
      webImplementation:
        'resolveServerSplitZoneId applies active17 filter; getPlayerSplitZoneId gates combined current',
      webProductionConsumers:
        'none for business paths; only buildShadowRecord calls resolveServerSplitZoneId once for 499 centered at 12500,27500',
      liveGameplayImpactClaim: false,
      staticConclusion:
        'The 43 divergences are fully classified as full-table versus active17-filter resolver behavior. They do not statically prove 43 portal, spawn, session-zone, collision, or renderer misroutes.',
    },
    perRowReference:
      'See resolver-divergence-matrix.json rows[].zoneId / attribution / divergenceClass.',
  },
};

const residuals = [
  {
    id: 'E137-R01',
    status: 'open',
    owner: 'unassigned',
    severity: 'B',
    question:
      'Should a product-facing server split resolver remain active17-filtered, or expose an explicit full-table compatibility mode?',
    staticClosureAchieved:
      'Both semantics, all 47 centers, 43 divergences and current product call sites are frozen and independently verified.',
    whyOpen:
      'Table presence and archived active17 membership do not choose the desired product policy for Web.',
    linkedContractIds: ['E137-C01', 'E137-C02'],
  },
  {
    id: 'E137-R02',
    status: 'open',
    owner: 'unassigned',
    severity: 'B',
    question:
      'Who owns a business consumer for getPlayerSplitZoneId, and should any gameplay surface call it at all?',
    staticClosureAchieved:
      'Production JavaScript has zero external references to the three resolver exports; getPlayerSplitZoneId is definition-only and resolveServerSplitZoneId has one internal shadow-probe call.',
    whyOpen:
      'Static absence does not decide whether future WHO, map, travel or account features should adopt the resolver.',
    linkedContractIds: ['E137-C03', 'E137-C07'],
  },
  {
    id: 'E137-R03',
    status: 'open',
    owner: 'unassigned',
    severity: 'A',
    question:
      'Can any future Web wiring route ZoningPoint or combined-zone gates through the coordinate split resolver by mistake?',
    staticClosureAchieved:
      'Original get_zoning_dest_zoneid and Web static 499<->410 combined membership gate are separated; no current direct call edge or production import connects them.',
    whyOpen:
      'Future integration changes are outside the current snapshot and must preserve this boundary.',
    linkedContractIds: ['E137-C03', 'E137-C05', 'E137-C07'],
  },
  {
    id: 'E137-R04',
    status: 'open',
    owner: 'unassigned',
    severity: 'C',
    question:
      'Which legacy29, shadow420 and extra8 zones can report zonestatus == 1 or become active at runtime?',
    staticClosureAchieved:
      'The 38 exclusions decompose exactly into 29 legacy regions, shadow 420 and eight extra rows; ZoningPoint acceptance requires zonestatus[ToZoneID] == 1 without an active17 whitelist.',
    whyOpen:
      'Archived tables and zone_list/test do not expose live process activation, live status arrays, or future deployment.',
    linkedContractIds: ['E137-C05', 'E137-C08'],
  },
  {
    id: 'E137-R05',
    status: 'open',
    owner: 'unassigned',
    severity: 'A',
    question:
      'How should parity claims distinguish the shared 410/420 center from raw 499 center and full boundary behavior?',
    staticClosureAchieved:
      'At (12500,27500) both runtimes return 410; at raw 499 center (12500,24000) original returns 400 and Web returns 499; several 499 boundary vectors also diverge.',
    whyOpen:
      'Current W020 assertions encode Web active-only outcomes; whether to relax, split or add parity tests is a product/test policy choice.',
    linkedContractIds: ['E137-C02', 'E137-C07'],
  },
  {
    id: 'E137-R06',
    status: 'open',
    owner: 'unassigned',
    severity: 'C',
    question:
      'How do live who-list/roster sorting, display, and packet consumers respond to resolver-corrected zone fields?',
    staticClosureAchieved:
      'WHO row field mutation and response opcodes 0x00b3/0x014e, plus CharList saved-position display and response 0x00fa, are statically identified.',
    whyOpen:
      'No live client/server interaction, packet capture, or UI runtime observation is part of this static round.',
    linkedContractIds: ['E137-C03', 'E137-C04', 'E137-C08'],
  },
  {
    id: 'E137-R07',
    status: 'open',
    owner: 'unassigned',
    severity: 'C',
    question:
      'Do runtime spawn, environment, collision, pathfinding, or renderer extensions call coordinate resolvers through unresolved mechanisms?',
    staticClosureAchieved:
      'All ELF direct calls to split/position resolvers are exact and production JavaScript has no external resolver references; inspected spawn/endpoint/enter-zone chains do not call them.',
    whyOpen:
      'Indirect dispatch, runtime patches, external modules and engine extensions are not exhaustively excluded.',
    linkedContractIds: ['E137-C05', 'E137-C06', 'E137-C08'],
  },
  {
    id: 'E137-R08',
    status: 'open',
    owner: 'unassigned',
    severity: 'B',
    question:
      'What live fixtures capture character-record own ZoneID, Type != 0 early exit, and no-match global-zoneid fallback for get_zoneid_for_position?',
    staticClosureAchieved:
      'Type-gate semantics and the sole caller process_UpGetCharList are pinned; controlled Type 1/5/0 fixtures pass against independently decoded ZoneData.',
    whyOpen:
      'Candidate storage can contain legacy or otherwise non-current ZoneIDs; exact live account record populations and consumption were not observed.',
    linkedContractIds: ['E137-C04', 'E137-C08'],
  },
];

const upstreamResidualBoundary = {
  residualId: 'E135-R11',
  status: 'open',
  owner: 'unassigned',
  e137Contribution:
    'Static provenance, input/output contract, consumer/domain classification and exact acceptance for all 47 comparable centers and 43 divergences are complete.',
  whyNotClosed:
    'Runtime activation, product policy, and live consumer behavior remain named residuals E137-R01 through E137-R08.',
};

const implementationContract = {
  schema: 'gayax.e137.zone-resolver-divergence-implementation-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  issue: ROUND.issue,
  status: ROUND.status,
  contractOrder: [
    'originalEvidenceLocation',
    'implementationRequirement',
    'acceptance',
    'residuals',
  ],
  staticOnly: true,
  upstreamResidualBoundary,
  requirements: [
    {
      id: 'E137-C01',
      topic: 'distinguish full-table original resolver semantics from active17 Web semantics',
      originalEvidenceLocation: [
        {
          source: 'ELF get_player_split_zoneid',
          address: functionByName.get('get_player_split_zoneid').address,
          sha256: functionByName.get('get_player_split_zoneid').sha256,
          anchors: [
            rawAnchorEvidence['combined.remainderCompare0x59'],
            rawAnchorEvidence['split.blockDivisor100'],
            rawAnchorEvidence['split.tableStride0x30'],
          ],
        },
        {
          source: 'ELF read_zonedata_table SQL ORDER BY ZoneID',
          address: hex(READ_ZONEDATA_SQL_ADDRESS),
          sql: READ_ZONEDATA_SQL_TEXT,
        },
        {
          source: 'gayax-web/src/map-zone-authority.js',
          anchors: [
            sourceAnchors.authorityResolve.path,
            sourceAnchors.authorityActiveFilter.matches[0],
          ],
        },
      ],
      implementationRequirement: {
        must: [
          'Keep the two algorithms explicitly named and separately testable: full runtime table versus active17-filtered rows.',
          'Treat all 43 divergences as deterministic consequences of the active17 filter for the controlled parent/center input.',
        ],
        mustNot: [
          'Do not label the active17 API as full original parity.',
          'Do not silently widen active17 sets or remove the filter without an explicit policy change.',
        ],
        policyDecisionOwner: 'unassigned; E137-R01',
      },
      acceptance: {
        verifierAssertions: [
          'matrix.rowCount',
          'matrix.divergentCount',
          'matrix.matchedCount',
          'matrix.fallbackCount',
          'matrix.activeRerouteCount',
          'matrix.fallbackZoneIds',
          'matrix.activeRerouteZoneIds',
        ],
        requiredResult: {
          rows: 47,
          divergent: 43,
          matched: 4,
          fallbackToParent: 25,
          activeCandidateReroute: 18,
        },
      },
      residuals: ['E137-R01'],
    },
    {
      id: 'E137-C02',
      topic: 'freeze the 47-center matrix and 499 boundary/center naming truth',
      originalEvidenceLocation: [
        {
          source: 'raw ZoneData.frm + ZoneData.MYD',
          facts: {
            runtimeRows: 55,
            clientRows: 49,
            comparableCenters: 47,
            clientOnlyIds,
            rawOnlyIds,
          },
        },
        {
          source: 'raw 499/410/420 bounds and resolver functions',
          facts: {
            raw499Center: { x: 12500, y: 24000 },
            shared410420Center: { x: 12500, y: 27500 },
            raw499CenterResults: { original: 400, web: 499 },
            sharedCenterResults: { original: 410, web: 410 },
          },
        },
        {
          source: 'current W020 assertions',
          anchors: [
            sourceAnchors.w020TestSharedCenter.matches[0],
            sourceAnchors.w020TestMinBoundary.matches[0],
            sourceAnchors.w020TestOutsideLeft.matches[0],
          ],
        },
      ],
      implementationRequirement: {
        must: [
          'Record all 47 rows with request (family parent, Zone center), original result, Web result and divergence class.',
          'State that (12500,27500) is the shared 410/420 center and the shadow probe, not raw 499 center.',
          'State that current W020 vectors certify the active-only Web contract and do not establish original boundary parity.',
        ],
        mustNot: [
          'Do not claim all 499 boundary coordinates match original behavior.',
          'Do not treat the product key split499CenterResult as proof of raw 499 center ownership.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'matrix.allDivergencesOriginateIncludedNonActiveWinner',
          'matrix.allFallbackReturnParent',
          'matrix.allActiveRerouteReturnActiveZone',
          'probe.raw-499-center.original',
          'probe.raw-499-center.webModel',
          'probe.499-min-boundary.original',
          'probe.499-min-boundary.webModel',
          'probe.499-outside-left-in-403.original',
          'probe.499-outside-left-in-403.webModel',
        ],
        requiredResult:
          'All 47 model and exported-API comparisons pass for both raw and content-rounded centers; all special 499 probes match their frozen expected results.',
      },
      residuals: ['E137-R01', 'E137-R05'],
    },
    {
      id: 'E137-C03',
      topic: 'contain WHO split correction to list display metadata',
      originalEvidenceLocation: [
        {
          source: 'ELF WHO chain',
          entryOpcodes: ['0xa006', '0xa074'],
          responseOpcodes: ['0x00b3', '0x014e'],
          directCalls: [
            callEdge('GDoWhoList'),
            callEdge('GDoWhoList97'),
            callEdge('adjust_current_zone_location'),
            callEdge('adjust_current_zone_location_97'),
            callEdge('get_player_split_zoneid'),
          ],
        },
        {
          source: 'ELF function spans',
          symbols: [
            functionByName.get('GDoWhoList'),
            functionByName.get('GDoWhoList97'),
            functionByName.get('adjust_current_zone_location'),
            functionByName.get('adjust_current_zone_location_97'),
            functionByName.get('DoWhoList'),
            functionByName.get('DoWhoList97'),
          ],
        },
      ],
      implementationRequirement: {
        must: [
          'Document WHO zone correction as a 16-bit field write in local list records.',
          'Keep split divergences attributed to WHO/presence metadata rather than automatic travel.',
        ],
        mustNot: [
          'Do not use WHO split results as portal destination, teleport, or session-zone state.',
          'Do not claim live client packet rendering behavior from static call graphs.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'directCalls.get_player_split_zoneid.sites',
          'directCalls.adjust_current_zone_location.sites',
          'directCalls.adjust_current_zone_location_97.sites',
          'directCalls.DoWhoList.callers',
          'directCalls.DoWhoList97.callers',
          'anchor.response.DoWhoList.opcode0x00b3',
          'anchor.response.DoWhoList97.opcode0x014e',
        ],
        requiredResult:
          'Exactly two direct split resolver calls exist, both inside WHO adjust functions; response opcodes are raw-byte verified.',
      },
      residuals: ['E137-R02', 'E137-R03', 'E137-R06'],
    },
    {
      id: 'E137-C04',
      topic: 'model get_zoneid_for_position as a separate explicit-input Type-gated resolver',
      originalEvidenceLocation: [
        {
          source: 'ELF get_zoneid_for_position + get_zone_type',
          symbols: [
            functionByName.get('get_zoneid_for_position'),
            functionByName.get('get_zone_type'),
          ],
          anchors: [
            rawAnchorEvidence['position.typeGateCall'],
            rawAnchorEvidence['position.typeGateBranch'],
            rawAnchorEvidence['position.excludeChild99'],
            rawAnchorEvidence['type.recordOffset0x28'],
          ],
        },
        {
          source: 'ELF process_UpGetCharList',
          symbol: functionByName.get('process_UpGetCharList'),
          directCalls: [
            callEdge('get_zoneid_for_position'),
            callEdge('DoCharList2'),
          ],
          responseOpcode: '0x00fa',
        },
        {
          source: 'controlled fixtures',
          fixtures: positionFixtureEvidence,
        },
      ],
      implementationRequirement: {
        must: [
          'Check Type != 0 before any position scan.',
          'Exclude candidate % 100 == 99 for Type == 0 scans.',
          'Keep this resolver separate from get_player_split_zoneid and from the 47-center split matrix.',
        ],
        mustNot: [
          'Do not use get_player_split_zoneid as a drop-in substitute for this function.',
          'Do not assert Saved ZoneID and global zoneid are always equal without runtime fixtures.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'position.type1-returns-current-without-scan.scanned',
          'position.type5-returns-current-without-scan.scanned',
          'position.parent199-type0-scans-to-100.result',
          'position.parent499-shared-center-to-410.result',
          'directCalls.get_zoneid_for_position.sites',
          'directCalls.get_zoneid_for_position.callers',
        ],
        requiredResult:
          'Type 1/5 fixtures return immediately; Type 0 fixtures scan; the sole direct caller is process_UpGetCharList.',
      },
      residuals: ['E137-R08'],
    },
    {
      id: 'E137-C05',
      topic: 'keep ZoningPoint travel and zonestatus separate from coordinate split resolution',
      originalEvidenceLocation: [
        {
          source: 'ELF get_zoning_dest_zoneid',
          symbol: functionByName.get('get_zoning_dest_zoneid'),
          anchors: [
            rawAnchorEvidence['zoning.statusArray'],
            rawAnchorEvidence['zoning.targetStatusMustBe1'],
            rawAnchorEvidence['zoning.statusMismatchSkip'],
            rawAnchorEvidence['zoning.fallbackWritesZero'],
          ],
        },
        {
          source: 'ELF spawn chain',
          directCalls: [
            callEdge('heartbeat'),
            callEdge('perform_localspawn'),
            callEdge('get_zoning_dest_zoneid'),
            callEdge('do_spawn_enter_newzone'),
            callEdge('spawn_goto_zone'),
            callEdge('spawn_goto_zone_safepoint'),
          ],
        },
      ],
      implementationRequirement: {
        must: [
          'Require explicit ZoningPoint box match and target zonestatus == 1 for get_zoning_dest_zoneid acceptance.',
          'Keep ticketed/conditioned target checks in do_spawn_enter_newzone after destination resolution.',
          'Keep active17 out of the original ZoningPoint status gate description.',
        ],
        mustNot: [
          'Do not add active17 whitelist semantics to get_zoning_dest_zoneid.',
          'Do not route get_zoning_dest_zoneid through get_player_split_zoneid or get_zoneid_for_position.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'directCalls.get_zoning_dest_zoneid.sites',
          'directCalls.perform_localspawn.callers',
          'directCalls.do_spawn_enter_newzone.callers',
          'directCalls.spawn_goto_zone.callers',
          'anchor.zoning.targetStatusMustBe1',
        ],
        requiredResult:
          'All direct-call sets match and no split or position resolver reference appears in the spawn chain.',
      },
      residuals: ['E137-R03', 'E137-R04', 'E137-R07'],
    },
    {
      id: 'E137-C06',
      topic: 'keep endpoint lookup and EnterZone state/packet paths resolver-free',
      originalEvidenceLocation: [
        {
          source: 'ELF get_zone_ip_port',
          symbol: functionByName.get('get_zone_ip_port'),
          directCalls: [callEdge('get_zone_type')],
        },
        {
          source: 'ELF enter-zone response chain',
          directCalls: [
            callEdge('DoUpEnterZone'),
            callEdge('DoUpEnterZone2'),
            callEdge('process_UpEnterZone'),
            callEdge('send_enter_zone'),
            callEdge('DoEnterZone'),
          ],
          rawResponseAnchor: rawAnchorEvidence['response.DoEnterZone.opcode0x0004'],
        },
      ],
      implementationRequirement: {
        must: [
          'Describe get_zone_ip_port as endpoint metadata via get_zone_type.',
          'Describe send_enter_zone as packet packaging from current zone and spawn state followed by DoEnterZone opcode 0x0004.',
        ],
        mustNot: [
          'Do not attribute split divergences to endpoint lookup or EnterZone response construction.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'directCalls.get_zone_ip_port.sites',
          'directCalls.send_enter_zone.sites',
          'directCalls.process_UpEnterZone.callers',
          'anchor.response.DoEnterZone.opcode0x0004',
        ],
        requiredResult:
          'Every direct call site matches the frozen ELF scan and the response opcode matches raw bytes.',
      },
      residuals: ['E137-R07'],
    },
    {
      id: 'E137-C07',
      topic: 'separate Web payload consumption, shadow probe and static 499<->410 membership gate',
      originalEvidenceLocation: [
        {
          source: 'gayax-web/src/map-zone-authority.js',
          anchors: [
            sourceAnchors.authorityShadowResolver.matches[0],
            sourceAnchors.authorityShadowResult.matches[0],
            sourceAnchors.authorityModel.matches[0],
          ],
        },
        {
          source: 'payload paths',
          anchors: [
            sourceAnchors.clientMapAuthority.matches[0],
            sourceAnchors.referenceAuthorityPayload.matches[0],
            sourceAnchors.serverClientMapRoute.matches[0],
            sourceAnchors.serverReferenceRoute.matches[0],
            sourceAnchors.publicClientMapStore.matches[0],
            sourceAnchors.publicReferenceStore.matches[0],
          ],
        },
        {
          source: 'static combined mapping gate',
          anchors: [
            sourceAnchors.travelCombinedBasis.matches[0],
            sourceAnchors.travelTransitionPolicy.matches[0],
            sourceAnchors.travelLegacyZpids.matches[0],
            sourceAnchors.worldsCombinedTransitionMode.matches[0],
          ],
        },
      ],
      implementationRequirement: {
        must: [
          'Report getPlayerSplitZoneId as having no production business caller.',
          'Report resolveServerSplitZoneId as having one production probe call in buildShadowRecord.',
          'Report 499<->410 online travel as a static combined-zone-membership gate authored separately for split Web world instances.',
        ],
        mustNot: [
          'Do not claim the travel gate invokes the coordinate resolver.',
          'Do not treat public payload storage or QA audit helpers as gameplay resolver consumers.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'consumer.production.getPlayerSplitZoneId.externalCount',
          'consumer.production.resolveServerSplitZoneId.externalCount',
          'consumer.production.isCombinedZone.externalCount',
          'consumer.authority.getPlayerDefinitionCount',
          'consumer.authority.resolveCount',
          'consumer.public.zoneAuthority.count',
          'consumer.public.overlay420.count',
          'consumer.public.split499Center.count',
          'travel.combinedEdgeCount',
          'travel.combinedEdge.directZoningPoint',
        ],
        requiredResult:
          'External production references are zero; payload literals have zero public consumers; one resolver call exists only in the shadow probe; travel gate is static.',
      },
      residuals: ['E137-R02', 'E137-R05'],
    },
    {
      id: 'E137-C08',
      topic: 'preserve an explicit static-versus-runtime evidence boundary',
      originalEvidenceLocation: [
        {
          source: 'raw inputs and source snapshots',
          binaryFunctionCount: zonedFunctionEvidence.length,
          rawAnchorCount: RAW_ANCHORS.length,
          sourceAnchorCount: Object.keys(sourceAnchors).length,
        },
        {
          source: 'current product consumer scan',
          productionFileCount: productionSourcePaths.length,
          externalResolverReferences: counts.externalProductionResolverReferences,
        },
      ],
      implementationRequirement: {
        must: [
          'Label the round static-only and keep every runtime, policy, and integration uncertainty in a named open residual.',
          'Require a fresh executable revision that cites E137 acceptance IDs before any runtime claim.',
        ],
        mustNot: [
          'Do not close E135-R11 through inference from archived tables, static source, or controlled fixtures.',
          'Do not call an open residual closed without direct runtime evidence.',
        ],
      },
      acceptance: {
        verifierAssertions: [
          'input.zoned.sha256MatchesRecompute',
          'elf.symbolCount',
          'function.get_player_split_zoneid.sha256',
          'function.get_zoneid_for_position.sha256',
          'consumer.production.fileCountPositive',
        ],
        requiredResult:
          'All raw inputs, ELF spans, direct call sites, source anchors and consumer counts match in both readback and write modes; all eight residuals remain open/unassigned.',
      },
      residuals: [
        'E137-R04',
        'E137-R06',
        'E137-R07',
      ],
    },
  ],
  residuals,
};

for (const residual of residuals) {
  assertEqual(`residual.${residual.id}.status`, residual.status, 'open');
  assertEqual(`residual.${residual.id}.owner`, residual.owner, 'unassigned');
}
assertEqual('residual.count', residuals.length, 8);
assertEqual(
  'upstreamResidual.E135-R11.remainsOpen',
  upstreamResidualBoundary.status,
  'open',
);

const originalWinnerCategoryCounts = {};
for (const row of divergentRows) {
  const category = row.original.winnerCategory;
  originalWinnerCategoryCounts[category] = (
    originalWinnerCategoryCounts[category] ?? 0
  ) + 1;
}
const webResultCategoryCounts = {};
for (const row of resolverRows) {
  const category = row.web.resultCategory;
  webResultCategoryCounts[category] = (
    webResultCategoryCounts[category] ?? 0
  ) + 1;
}

const resolverDivergenceMatrix = {
  schema: 'gayax.e137.zone-resolver-divergence-matrix.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  evaluationContract: {
    rowUniverse:
      '49 client zones.txt records intersect 55 raw ZoneData rows after excluding client-only names 1 and 107',
    request:
      'currentZoneId = floor(clientZoneId/100)*100+99; x/y = client-zone ZoneData bounds center',
    original:
      'Full runtime ZoneData table ordered by ZoneID; combined-zone gate; ascending candidate scan; inclusive bounds; first match or current fallback',
    web:
      'Current map-zone-authority APIs over GAYAX_CONTENT.zoneData with ACTIVE_ZONE_ID_SET filter, compared to an independent active-only model',
    rawVsContentCenter:
      'Raw FRM/MYD center and content-rounded center are both evaluated; both produce the same 47 results',
  },
  exclusions: {
    clientOnlyNameRows: clientOnlyIds,
    rawExtraRows: rawOnlyIds,
    reason:
      'IDs 1 and 107 have client names only and no ZoneData row, so no comparable ZoneData AABB center exists.',
  },
  counts,
  zoneSets: {
    comparable: resolverRows.map((row) => row.zoneId),
    consistent: matchedRows.map((row) => row.zoneId),
    divergent: divergentRows.map((row) => row.zoneId),
    fallbackToParent: fallbackRows.map((row) => row.zoneId),
    activeCandidateReroute: activeRerouteRows.map((row) => row.zoneId),
    originalWinnerCategoriesAmong43: originalWinnerCategoryCounts,
    webResultCategoriesAmong47: webResultCategoryCounts,
  },
  matchedRows: matchedRows.map((row) => ({
    zoneId: row.zoneId,
    originalResult: row.original.resultZoneId,
    webResult: row.web.resultZoneId,
    explanation: row.attribution.mechanism,
  })),
  rawContentQuantization: {
    maxAbsDelta: round(maxBoundDelta.delta, 9),
    maxAbsDeltaZone: maxBoundDelta.zoneId,
    maxAbsDeltaField: maxBoundDelta.field,
    nonzeroDeltas: quantizedBoundDeltas,
    resultImpact: 'none among the 47 raw-center and content-center comparisons',
  },
  specialProbes: specialProbeEvidence,
  centerNamingWarning: {
    productProbeLabel: 'split499CenterResult',
    productProbeCoordinate: { x: 12500, y: 27500 },
    rawZone499Center: { x: 12500, y: 24000 },
    shared410420Center: { x: 12500, y: 27500 },
    raw499CenterResult: { original: 400, web: 499 },
    sharedCenterResult: { original: 410, web: 410 },
    interpretation:
      'The current product probe exercises the shared 410/420 center. It is a real parity point for that coordinate, but it is not raw Zone 499 center and does not establish all-boundary parity.',
  },
  rows: resolverRows,
};

const preSerializationAssertions = assertions.map((entry) => ({ ...entry }));
const countsForArtifacts = {
  ...counts,
  assertionsExecutedBeforeSerialization: preSerializationAssertions.length,
};

const acceptanceContract = {
  schema: 'gayax.e137.zone-resolver-divergence-acceptance-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  issue: ROUND.issue,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  modeContract: {
    writeModeFlag: '--write',
    noArgumentMode: 'readback-only',
    exactOutputNames: OUTPUT_NAMES,
    byteExactReadback: true,
    selfExcludedManifest: 'manifest.json',
    unexpectedDirectoryEntriesForbidden: true,
    consecutiveWriteDeterminismRequired: true,
  },
  requiredCommands: [
    'node --check gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs',
    'node gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs --write',
    'node gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs --write',
    'node gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs',
  ],
  requiredAssertions: {
    matrix: {
      total: 47,
      consistent: 4,
      divergent: 43,
      fallbackToParent: 25,
      activeCandidateReroute: 18,
      consistentIds: EXPECTED_MATCH_ZONE_IDS,
      fallbackIds: EXPECTED_FALLBACK_ZONE_IDS,
      activeRerouteIds: EXPECTED_ACTIVE_REROUTE_ZONE_IDS,
    },
    rawInputs: {
      zoneDataRows: 55,
      clientZoneRows: 49,
      rawActiveZones: 17,
      rawExcludedZones: 38,
      exclusionDecomposition: {
        legacyRegions: 29,
        shadow420: 1,
        extraZones: 8,
      },
      maxBoundQuantizationDelta: 0.0004375,
    },
    elfIsolation: {
      getPlayerSplitZoneidDirectCallSites: 2,
      getPlayerSplitZoneidDirectCallers: [
        'adjust_current_zone_location',
        'adjust_current_zone_location_97',
      ],
      getZoneidForPositionDirectCallSites: 1,
      getZoneidForPositionDirectCallers: ['process_UpGetCharList'],
      getZoneTypeDirectCallSites: 2,
      getZoneTypeDirectCallers: ['get_zone_ip_port', 'get_zoneid_for_position'],
    },
    webConsumers: {
      externalProductionResolverReferences: 0,
      getPlayerSplitZoneIdProductionDefinitionCount: 1,
      resolveServerSplitZoneIdProductionCallCountIncludingDefinition: 3,
      resolveServerSplitZoneIdProductionBusinessCalls: 0,
      resolveServerSplitZoneIdProductionShadowProbeCalls: 1,
      publicPayloadDirectConsumerTerms: 0,
      combinedTravelEdgeCount: 1,
    },
    special499Vectors: SPECIAL_SPLIT_PROBES.map((probe) => ({
      id: probe.id,
      request: {
        currentZoneId: probe.currentZoneId,
        x: probe.x,
        y: probe.y,
      },
      original: probe.originalResult,
      web: probe.webResult,
      relation: probe.relation,
    })),
    residuals: residuals.map((residual) => ({
      id: residual.id,
      status: residual.status,
      owner: residual.owner,
    })),
    upstreamResidual: upstreamResidualBoundary,
  },
  assertionSummary: {
    total: preSerializationAssertions.length,
    passed: preSerializationAssertions.filter((entry) => entry.pass).length,
    failed: preSerializationAssertions.filter((entry) => !entry.pass).length,
    uniqueIds: new Set(
      preSerializationAssertions.map((entry) => entry.id),
    ).size,
  },
  assertions: preSerializationAssertions,
};

const issue98Summary = {
  issue: ROUND.issue,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  status: 'static closure complete; runtime and policy residuals remain open',
  completed: [
    `Independently decoded ZoneData.frm/MYD (${runtimeZoneRows.length} rows), client zones.txt (${clientZoneRows.length} rows), archived active17 list, and gayax-content.json (${contentZoneRows.length} Zone rows).`,
    'Recomputed all 47 comparable Zone centers and separated 4 matching from 43 divergent active17 results (25 parent fallbacks and 18 active-candidate reroutes).',
    'Verified original ELF functions, raw opcodes, and exact direct-call closure for split, position, WHO, CharList, ZoningPoint spawn, endpoint, and EnterZone chains.',
    'Verified current Web source consumer closure: no production business caller of getPlayerSplitZoneId, one 499/410/420 shadow-probe call, static 499<->410 membership gate, and no public direct payload consumer.',
    'Emitted six deterministic JSON artifacts and a Chinese report draft with named open residuals E137-R01 through E137-R08.',
  ],
  decisiveFindings: [
    'The 43 divergences are deterministic full-table versus active17-filter behavior; they are WHO-list metadata attribution, not evidence of 43 gameplay misroutes.',
    'The original get_zoneid_for_position is a separate Type-gated saved-character resolver and cannot be substituted with get_player_split_zoneid.',
    'The current shadow probe at (12500,27500) returns 410 at the shared 410/420 center; raw Zone 499 center (12500,24000) is 400 original versus 499 Web.',
    'Explicit ZoningPoint/spawn/endpoint/EnterZone chains do not call split or position resolvers.',
  ],
  notClaimed: residuals.map((residual) => ({
    residual: residual.id,
    question: residual.question,
  })),
  upstreamE135R11: upstreamResidualBoundary,
};

const evidence = {
  schema: 'gayax.e137.zone-resolver-divergence-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  issue: ROUND.issue,
  status: ROUND.status,
  title: ROUND.title,
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Raw file bytes and hashes, ELF32 symbols/function spans, decoded direct-call sites, raw instruction/opcode anchors, decoded FRM/MYD rows, GBK zones.txt records, archived active-zone list, and content quantization.',
    B: 'Function naming and field semantics cross-checked against decompilation of the same verified ELF spans; controlled deterministic resolver fixtures.',
    C:
      'Live legacy/shadow activation, live zonestatus, live WHO/roster display or packet consumption, indirect function-pointer dispatch, runtime patches, collision/environment/renderer extensions, and product policy choices.',
  },
  inputs: inputArtifacts,
  sourceSnapshots,
  sourceAnchors,
  binaryStructure: {
    zonedElf: {
      bytes: zoned.length,
      sha256: inputArtifacts.zoned.sha256,
      class: 'ELFCLASS32',
      data: 'ELFDATA2LSB',
      type: 'ET_EXEC',
      machine: 'EM_386',
      entry: hex(zoned.readUInt32LE(24)),
      programHeaderCount: zoned.readUInt16LE(44),
      sectionCount: zoned.readUInt16LE(48),
      symbolCount: zonedElf.symbolCount,
      firstLoad: {
        virtualAddress: hex(firstLoadHeader.virtualAddress),
        fileOffset: hex(firstLoadHeader.fileOffset),
        fileSize: firstLoadHeader.fileSize,
        memorySize: firstLoadHeader.memorySize,
      },
    },
  },
  sql: {
    readZoneData: {
      address: hex(READ_ZONEDATA_SQL_ADDRESS),
      fileOffset: hex(readZoneDataSqlOffset),
      bytesIncludingNul: readZoneDataSqlBytes.length,
      sha256IncludingNul: sha256(readZoneDataSqlBytes),
      text: READ_ZONEDATA_SQL_TEXT,
      explicitOrderByZoneId: true,
      pointerAt: '0x08052352',
    },
  },
  functions: zonedFunctionEvidence,
  rawAnchors: rawAnchorEvidence,
  directCalls: directCallEvidence,
  rawTable: {
    recordLength: zoneDataTable.recordLength,
    physicalRowCount: physicalZoneRows.length,
    runtimeRowCount: runtimeZoneRows.length,
    runtimeIds: runtimeZoneRows.map((row) => row.ZoneID),
    quantizedBoundDeltas,
  },
  clientTable: {
    recordCount: clientZoneRows.length,
    idsInFileOrder: clientZoneRows.map((row) => row.zoneId),
    clientOnlyIds,
    rawExtraIds: rawOnlyIds,
  },
  activePartition: {
    activeZoneIdsInFileOrder: activeZoneIdsFromFile,
    activeZoneIdsSorted: ACTIVE_ZONE_IDS,
    excludedZoneIds,
    legacyRegionIds: uniqueSortedNumbers([...legacyRegionSet]),
    shadowZoneId: 420,
    extraExcludedIds,
  },
  resolverSemantics: callChainDomainMatrix.resolverContracts,
  special499Probes: specialProbeEvidence,
  positionFixtures: positionFixtureEvidence,
  consumerClosure: callChainDomainMatrix.webConsumerClosure,
  issue98Summary,
  readonlyBoundary,
  summary: {
    ...countsForArtifacts,
    assertionGroups: {
      dataAndMatrix: 'input/matrix/combined/probe/position assertions',
      elf: 'symbol/span/hash/direct-call/raw-anchor assertions',
      source: 'anchor/consumer/API/travel-world assertions',
      contract: 'residual lifecycle assertions',
    },
  },
};

const acceptanceContractText = stableJson(acceptanceContract);
const callChainDomainMatrixText = stableJson(callChainDomainMatrix);
const evidenceText = stableJson(evidence);
const implementationContractText = stableJson(implementationContract);
const resolverDivergenceMatrixText = stableJson(resolverDivergenceMatrix);

const computedTexts = new Map([
  ['acceptance-contract.json', acceptanceContractText],
  ['call-chain-domain-matrix.json', callChainDomainMatrixText],
  ['evidence.json', evidenceText],
  ['implementation-contract.json', implementationContractText],
  ['resolver-divergence-matrix.json', resolverDivergenceMatrixText],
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

const manifestDocument = {
  schema: 'gayax.e137.zone-resolver-divergence-closure-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e137-zone-resolver-divergence-closure-manifest',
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
  historicalSourceSnapshot: historicalSourceSnapshot.manifestMetadata,
  inputs: inputArtifacts,
  workspaceInputs: sourceSnapshots,
  outputs: {
    acceptanceContract: manifestEntry(
      `${outputDirectoryRelative}/acceptance-contract.json`,
      acceptanceContractText,
    ),
    callChainDomainMatrix: manifestEntry(
      `${outputDirectoryRelative}/call-chain-domain-matrix.json`,
      callChainDomainMatrixText,
    ),
    evidence: manifestEntry(
      `${outputDirectoryRelative}/evidence.json`,
      evidenceText,
    ),
    implementationContract: manifestEntry(
      `${outputDirectoryRelative}/implementation-contract.json`,
      implementationContractText,
    ),
    resolverDivergenceMatrix: manifestEntry(
      `${outputDirectoryRelative}/resolver-divergence-matrix.json`,
      resolverDivergenceMatrixText,
    ),
  },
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
  readonlyBoundary,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
for (const text of computedTexts.values()) {
  if (text.includes(manifestHash)) {
    throw new Error('a non-manifest JSON document unexpectedly contains the manifest hash');
  }
}
computedTexts.set('manifest.json', manifestText);

const computedNames = [...computedTexts.keys()].sort();
assertJsonEqual('outputs.exactSetNames', computedNames, OUTPUT_NAMES);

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
      directoryError: 'output-directory-is-symlink',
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
  const directoryEntries = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const unexpectedEntries = directoryEntries
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = directoryEntries
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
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
  throw new Error(`output directory does not exist for readback: ${outputDirectory}`);
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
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
  if (!afterWrite.exists || afterWrite.missingExpectedEntries.includes(fileName)) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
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

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation = (
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
);
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
        },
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
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts,
  residuals: residuals.map((residual) => ({
    id: residual.id,
    status: residual.status,
    owner: residual.owner,
  })),
  upstreamResidual: upstreamResidualBoundary,
};

process.stdout.write(stableJson(result));
