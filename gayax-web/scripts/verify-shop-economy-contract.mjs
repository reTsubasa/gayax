#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 63,
  evidenceId: 'E113',
  chain: 'C96',
  issue: '#60',
  routeKey: 'R1E113',
  primaryRoutes: Object.freeze(['RR-14-U04']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-shop-economy-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e113-shop-economy';
const outputDirectory = path.join(projectRoot, 'gayax-web', 'output', 'reverse-e113-shop-economy');
const writeMode = process.argv.includes('--write');
const serverRoot = process.env.GAYAX_E113_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E113_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E113_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E113_CLIENT_BIN)
  : path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const mysqlRoot = path.join(projectRoot, 'gayax-web', 'imports', 'gayax-server', 'mysql', 'NewWorld');

const INPUT_SPECS = Object.freeze({
  client: {
    id: 'client_bin',
    role: 'canonical-client-pe32',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: clientPath,
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zoned: {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    path: '%TEMP%/gayax-re/server/home/game/newworld/zoned/zoned',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  gamed: {
    id: 'gamed',
    role: 'canonical-game-server-elf32',
    path: '%TEMP%/gayax-re/server/home/game/newworld/zoned/gamed',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  mux: {
    id: 'mux',
    role: 'canonical-game-mux-elf32',
    path: '%TEMP%/gayax-re/server/home/game/newworld/mux/mux',
    filePath: path.join(serverRoot, 'game', 'newworld', 'mux', 'mux'),
    bytes: 523_543,
    sha256: 'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  },
  accountd: {
    id: 'accountd',
    role: 'canonical-account-daemon-elf32',
    path: '%TEMP%/gayax-re/server/home/accountd/account/zoned/accountd',
    filePath: path.join(serverRoot, 'accountd', 'account', 'zoned', 'accountd'),
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  content: {
    id: 'gayax_content',
    role: 'frozen-import-content',
    path: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  goodsFrm: {
    id: 'goods_frm',
    role: 'mysql-goods-frm',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/Goods.frm',
    filePath: path.join(mysqlRoot, 'Goods.frm'),
    bytes: 8_700,
    sha256: 'c1bfc7c27eff549d7ebbecb987ec7677cb4050f9f01887d4ad09e3dc053eccd9',
  },
  goodsMyd: {
    id: 'goods_myd',
    role: 'mysql-goods-myd',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/Goods.MYD',
    filePath: path.join(mysqlRoot, 'Goods.MYD'),
    bytes: 58_443,
    sha256: 'c3e5a049fd6f46d999391f6c03a3ab84e1b65de8034747574d36efcf9148586a',
  },
  itemFrm: {
    id: 'item_frm',
    role: 'mysql-item-frm',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/Item.frm',
    filePath: path.join(mysqlRoot, 'Item.frm'),
    bytes: 13_603,
    sha256: '32f5090fe33d01497642fd02f23b2f5ffcbd49813e4311f22f809f007144eb83',
  },
  itemMyd: {
    id: 'item_myd',
    role: 'mysql-item-myd',
    path: 'gayax-web/imports/gayax-server/mysql/NewWorld/Item.MYD',
    filePath: path.join(mysqlRoot, 'Item.MYD'),
    bytes: 10_373_202,
    sha256: 'e9f299fc4878d3609b4f9e586e917a5f422e384377a7803ad6dcb0d5822d2a9c',
  },
  legacyMysql: {
    id: 'legacy_mysql_helper',
    role: 'readonly-frm-myd-parser',
    path: 'gayax-web/scripts/legacy-mysql.js',
    filePath: path.join(scriptDirectory, 'legacy-mysql.js'),
    bytes: 8_474,
    sha256: '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
  },
});

const assertionList = [];
const assertionIds = new Set();

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function byteLength(value) {
  return Buffer.byteLength(value, 'utf8');
}

function lineCount(value) {
  return value.split('\n').length - 1;
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function opcodeHex(value) {
  return `0x${(Number(value) & 0xffff).toString(16).padStart(4, '0')}`;
}

function manifestFor(relativePath, text) {
  return {
    path: relativePath,
    bytes: byteLength(text),
    lines: lineCount(text),
    sha256: sha256(text),
  };
}

function assert(category, id, condition, detail) {
  const passed = Boolean(condition);
  if (assertionIds.has(id)) {
    throw new Error(`duplicate assertion id: ${id}`);
  }
  assertionIds.add(id);
  assertionList.push({ category, id, passed, detail });
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(category, id, actual, expected) {
  assert(category, id, actual === expected, `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
}

function assertDeepEqual(category, id, actual, expected) {
  assertEqual(category, id, stableJson(actual), stableJson(expected));
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

function signed8(value) {
  return (value << 24) >> 24;
}

function readIdentity(spec) {
  assert('inputs', `input_exists_${spec.id}`, fs.existsSync(spec.filePath), spec.filePath);
  const bytes = fs.readFileSync(spec.filePath);
  const digest = sha256(bytes);
  assertEqual('inputs', `input_bytes_${spec.id}`, bytes.length, spec.bytes);
  assertEqual('inputs', `input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    identity: {
      id: spec.id,
      role: spec.role,
      path: spec.path,
      bytes: bytes.length,
      sha256: digest,
    },
    bytes,
  };
}

const identities = Object.fromEntries(
  Object.entries(INPUT_SPECS).map(([key, spec]) => [key, readIdentity(spec)]),
);
const clientBuffer = identities.client.bytes;
const zonedBuffer = identities.zoned.bytes;
const gamedBuffer = identities.gamed.bytes;
const muxBuffer = identities.mux.bytes;
const accountdBuffer = identities.accountd.bytes;
const content = JSON.parse(identities.content.bytes.toString('utf8'));

function parsePe(buffer, id) {
  assert('client-pe', `${id}_mz`, buffer.readUInt16LE(0) === 0x5a4d, 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual(
    'client-pe',
    `${id}_signature`,
    buffer.subarray(peOffset, peOffset + 4).toString('latin1'),
    'PE\0\0',
  );
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertEqual('client-pe', `${id}_machine_i386`, buffer.readUInt16LE(coffOffset), 0x014c);
  assertEqual('client-pe', `${id}_pe32_magic`, buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client-pe', `${id}_image_base`, imageBase, 0x0040_0000);
  assertEqual('client-pe', `${id}_section_count`, sectionCount, 5);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0+$/u, ''),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      virtualSize: buffer.readUInt32LE(offset + 8),
      rawOffset: buffer.readUInt32LE(offset + 20),
      rawSize: buffer.readUInt32LE(offset + 16),
    });
  }
  function virtualToFileOffset(address) {
    const relativeAddress = (address - imageBase) >>> 0;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress &&
        relativeAddress < candidate.virtualAddress + candidate.rawSize,
    );
    return section ? section.rawOffset + relativeAddress - section.virtualAddress : -1;
  }
  function readVirtual(address, size, assertionId) {
    const offset = virtualToFileOffset(address);
    assert(
      'client-pe',
      assertionId,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }
  return {
    id,
    buffer,
    imageBase,
    sections,
    textSection: sections.find((section) => section.name === '.text'),
    virtualToFileOffset,
    readVirtual,
  };
}

function parseElf(buffer, id, expectedProgramHeaders = null, expectedSectionHeaders = null) {
  assert('server-elf', `${id}_elf_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF magic');
  assert('server-elf', `${id}_elf32_le`, buffer.readUInt8(4) === 1 && buffer.readUInt8(5) === 1, 'ELF32 LE');
  assert('server-elf', `${id}_elf_x86`, buffer.readUInt16LE(18) === 3, 'EM_386');
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  if (expectedProgramHeaders !== null) {
    assertEqual('server-elf', `${id}_program_header_count`, programHeaderCount, expectedProgramHeaders);
  }
  if (expectedSectionHeaders !== null) {
    assertEqual('server-elf', `${id}_section_header_count`, sectionHeaderCount, expectedSectionHeaders);
  }
  const segments = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    if (buffer.readUInt32LE(offset) !== 1) continue;
    segments.push({
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      entrySize: buffer.readUInt32LE(offset + 36),
      name: '',
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    section.name = readCString(buffer, sectionNameTable.fileOffset + section.nameOffset);
  }
  const symbolTable = sections.find((section) => section.name === '.symtab');
  const symbolStringTable = sections[symbolTable.link];
  const symbols = [];
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    const nameOffset = buffer.readUInt32LE(offset);
    const name = readCString(buffer, symbolStringTable.fileOffset + nameOffset);
    const info = buffer.readUInt8(offset + 12);
    const symbol = {
      name,
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      type: info & 0x0f,
      bind: info >> 4,
      sectionIndex: buffer.readUInt16LE(offset + 14),
    };
    if (name && symbol.type === 2 && symbol.size > 0 && symbol.sectionIndex !== 0) {
      symbols.push(symbol);
    }
  }
  symbols.sort((left, right) => left.value - right.value || left.name.localeCompare(right.name));
  const symbolsByName = new Map();
  for (const symbol of symbols) {
    symbolsByName.set(symbol.name, [...(symbolsByName.get(symbol.name) || []), symbol]);
  }
  const textSection = sections.find((section) => section.name === '.text');
  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress &&
        address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + address - segment.virtualAddress : -1;
  }
  function readVirtual(address, size, assertionId) {
    const offset = virtualToFileOffset(address);
    assert(
      'server-elf',
      assertionId,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }
  function ownerOf(address) {
    const candidates = symbols.filter(
      (symbol) => address >= symbol.value && address < symbol.value + symbol.size,
    );
    candidates.sort(
      (left, right) =>
        left.size - right.size ||
        left.name.length - right.name.length ||
        left.name.localeCompare(right.name),
    );
    return candidates[0] || null;
  }
  function symbolByName(name) {
    const matches = symbolsByName.get(name) || [];
    assert('server-elf', `${id}_symbol_${name}_unique`, matches.length === 1, `${matches.length} == 1`);
    return matches[0];
  }
  return {
    id,
    buffer,
    programHeaderCount,
    sectionHeaderCount,
    segments,
    sections,
    textSection,
    symbols,
    symbolsByName,
    symbolByName,
    virtualToFileOffset,
    readVirtual,
    ownerOf,
  };
}

const clientPe = parsePe(clientBuffer, 'client');
const zonedElf = parseElf(zonedBuffer, 'zoned', 6, 29);
const gamedElf = parseElf(gamedBuffer, 'gamed', 6, 29);
const muxElf = parseElf(muxBuffer, 'mux', 3, 21);
const accountdElf = parseElf(accountdBuffer, 'accountd', 6, 29);

assertEqual('binary-structure', 'client_text_bytes', clientPe.textSection.rawSize, 2_543_616);
assertEqual('binary-structure', 'zoned_text_address', zonedElf.textSection.address, 0x0804_a250);
assertEqual('binary-structure', 'zoned_text_offset', zonedElf.textSection.fileOffset, 0x2250);
assertEqual('binary-structure', 'zoned_text_bytes', zonedElf.textSection.size, 1_004_384);
assertEqual('binary-structure', 'gamed_text_address', gamedElf.textSection.address, 0x0804_9e00);
assertEqual('binary-structure', 'gamed_text_offset', gamedElf.textSection.fileOffset, 0x1e00);
assertEqual('binary-structure', 'gamed_text_bytes', gamedElf.textSection.size, 231_456);
assertEqual('binary-structure', 'mux_text_address', muxElf.textSection.address, 0x0804_80e0);
assertEqual('binary-structure', 'mux_text_offset', muxElf.textSection.fileOffset, 0xe0);
assertEqual('binary-structure', 'mux_text_bytes', muxElf.textSection.size, 346_144);
assertEqual('binary-structure', 'accountd_text_address', accountdElf.textSection.address, 0x0804_9b60);
assertEqual('binary-structure', 'accountd_text_offset', accountdElf.textSection.fileOffset, 0x1b60);
assertEqual('binary-structure', 'accountd_text_bytes', accountdElf.textSection.size, 91_696);

function parseModRm(buffer, cursor, operandSize) {
  const modrmByte = buffer[cursor];
  const nextCursor = cursor + 1;
  const mod = modrmByte >> 6;
  const regField = (modrmByte >> 3) & 7;
  const rmField = modrmByte & 7;
  if (mod === 3) {
    return {
      cursor: nextCursor,
      modrmByte,
      mod,
      regField,
      rmField,
      rmReg: rmField,
      isMemory: false,
      baseReg: null,
      indexReg: null,
      scale: 1,
      displacement: null,
      absolute: false,
      operandSize,
    };
  }
  let position = nextCursor;
  let baseReg = null;
  let indexReg = null;
  let scale = 1;
  let displacement = 0;
  let absolute = false;
  if (rmField === 4) {
    const sib = buffer[position];
    position += 1;
    const sibBase = sib & 7;
    const sibIndex = (sib >> 3) & 7;
    scale = 1 << (sib >> 6);
    if (sibIndex !== 4) indexReg = sibIndex;
    if (sibBase === 5 && mod === 0) {
      displacement = buffer.readInt32LE(position);
      position += 4;
      absolute = indexReg === null;
    } else {
      baseReg = sibBase;
    }
  } else if (rmField === 5 && mod === 0) {
    displacement = buffer.readInt32LE(position);
    position += 4;
    absolute = true;
  } else {
    baseReg = rmField;
  }
  if (mod === 1) {
    displacement = signed8(buffer[position]);
    position += 1;
  } else if (mod === 2) {
    displacement = buffer.readInt32LE(position);
    position += 4;
  }
  return {
    cursor: position,
    modrmByte,
    mod,
    regField,
    rmField,
    rmReg: null,
    isMemory: true,
    baseReg,
    indexReg,
    scale,
    displacement,
    absolute,
    operandSize,
  };
}

function decodeInstruction(buffer, position, fileOffsetToVirtualAddress) {
  const start = position;
  let cursor = position;
  let operandSize = 32;
  let addressSize = 32;
  let prefix66 = false;
  let repeatPrefix = null;
  let lockPrefix = false;
  while (true) {
    const byte = buffer[cursor];
    if (byte === 0x66) {
      operandSize = 16;
      prefix66 = true;
      cursor += 1;
    } else if (byte === 0x67) {
      addressSize = 16;
      cursor += 1;
    } else if (byte === 0xf2 || byte === 0xf3) {
      repeatPrefix = byte;
      cursor += 1;
    } else if (byte === 0xf0) {
      lockPrefix = true;
      cursor += 1;
    } else if ([0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65].includes(byte)) {
      cursor += 1;
    } else {
      break;
    }
  }
  const opcode = buffer[cursor];
  cursor += 1;
  let opcode2 = null;
  let mnemonic = '';
  let target = null;
  let immediate = null;
  let immediateSize = 0;
  let modrm = null;
  let width = operandSize / 8;
  let memoryAccess = null;
  let comparison = null;
  let controlFlow = null;
  let valid = true;
  const instructionAddress = fileOffsetToVirtualAddress + start;
  const decodeModRm = (operandWidth, accessMode = null, trackWidth = operandWidth) => {
    modrm = parseModRm(buffer, cursor, operandSize);
    cursor = modrm.cursor;
    if (modrm.isMemory && accessMode) {
      memoryAccess = {
        mode: accessMode,
        width: trackWidth,
        baseReg: modrm.baseReg,
        indexReg: modrm.indexReg,
        scale: modrm.scale,
        displacement: modrm.displacement,
        absolute: modrm.absolute,
      };
    }
    return operandWidth;
  };
  const readImmediate = (size) => {
    let value;
    if (size === 1) value = buffer[cursor];
    else if (size === 2) value = buffer.readUInt16LE(cursor);
    else value = buffer.readUInt32LE(cursor);
    cursor += size;
    immediate = value;
    immediateSize = size;
    return value;
  };
  const readRelative = (size, mnemonicValue) => {
    const displacement = size === 1 ? signed8(buffer[cursor]) : buffer.readInt32LE(cursor);
    cursor += size;
    target = fileOffsetToVirtualAddress + cursor + displacement;
    mnemonic = mnemonicValue;
  };
  if (opcode === 0x0f) {
    opcode2 = buffer[cursor];
    cursor += 1;
    const second = opcode2;
    if (second >= 0x80 && second <= 0x8f) {
      const conditionNames = [
        'jo', 'jno', 'jb', 'jae', 'je', 'jne', 'jbe', 'ja',
        'js', 'jns', 'jp', 'jnp', 'jl', 'jge', 'jle', 'jg',
      ];
      readRelative(4, conditionNames[second - 0x80]);
      controlFlow = 'conditional';
    } else if ([0x05, 0x06, 0x07, 0x08, 0x09, 0x0b, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x77, 0xaa].includes(second)) {
      mnemonic = `op0f${second.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(second)) {
      width = second === 0xb6 || second === 0xbe ? 1 : 2;
      decodeModRm(width, 'read', width);
      mnemonic = second >= 0xbe ? 'movsx' : 'movzx';
    } else if (second === 0xaf) {
      decodeModRm(width, 'read', width);
      mnemonic = 'imul';
    } else if (second >= 0x40 && second <= 0x4f) {
      decodeModRm(width, 'read', width);
      mnemonic = 'cmovcc';
    } else if (second >= 0x90 && second <= 0x9f) {
      width = 1;
      decodeModRm(1, 'write', 1);
      mnemonic = 'setcc';
    } else if ([0x70, 0x71, 0x72, 0x73, 0xba, 0xc2, 0xc4, 0xc5, 0xc6, 0xac, 0xad].includes(second)) {
      decodeModRm(width, null, null);
      readImmediate(1);
      mnemonic = `op0f${second.toString(16)}`;
    } else if (second === 0x1f || second === 0x18) {
      decodeModRm(width, null, null);
      mnemonic = second === 0x1f ? 'nop' : 'prefetch';
    } else if (second === 0x1e) {
      decodeModRm(width, null, null);
      mnemonic = 'endbr-like';
    } else if (second === 0xa2) {
      mnemonic = 'cpuid';
    } else if (second >= 0xc8 && second <= 0xcf) {
      mnemonic = 'bswap';
    } else {
      decodeModRm(width, 'read', width);
      mnemonic = `op0f${second.toString(16)}`;
    }
  } else if (opcode <= 0x3f && (opcode & 7) >= 6) {
    mnemonic = `legacy-${opcode.toString(16)}`;
  } else if (opcode <= 0x3b && (opcode & 7) < 4) {
    const operationIndex = opcode >> 3;
    const lowWidth = (opcode & 1) === 0 ? 1 : width;
    decodeModRm(lowWidth, 'read', lowWidth);
    if (operationIndex === 7) {
      mnemonic = 'cmp';
      comparison = { kind: 'cmp', width: lowWidth, immediate: null };
    } else if (operationIndex === 5 && (opcode & 1) === 1 && modrm.mod === 3) {
      mnemonic = 'sub';
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    } else if (operationIndex === 0 && (opcode & 1) === 1 && modrm.mod === 3) {
      mnemonic = 'add';
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    } else {
      mnemonic = `alu${operationIndex}`;
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    }
  } else if (opcode === 0x3c || [0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    width = 1;
    readImmediate(1);
    mnemonic = opcode === 0x3c ? 'cmp' : 'alu-imm';
    if (opcode === 0x3c) comparison = { kind: 'cmp', width: 1, immediate, accumulator: true };
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    readImmediate(width);
    mnemonic = opcode === 0x3d ? 'cmp' : 'alu-imm';
    if (opcode === 0x3d) comparison = { kind: 'cmp', width, immediate, accumulator: true };
  } else if (opcode >= 0x40 && opcode <= 0x47) {
    mnemonic = 'inc';
  } else if (opcode >= 0x48 && opcode <= 0x4f) {
    mnemonic = 'dec';
  } else if (opcode >= 0x50 && opcode <= 0x57) {
    mnemonic = 'push';
  } else if (opcode >= 0x58 && opcode <= 0x5f) {
    mnemonic = 'pop';
  } else if (opcode === 0x60) {
    mnemonic = 'pushad';
  } else if (opcode === 0x61) {
    mnemonic = 'popad';
  } else if (opcode === 0x63) {
    decodeModRm(2, 'read', 2);
    mnemonic = 'arpl';
  } else if (opcode === 0x68) {
    mnemonic = 'push';
    readImmediate(4);
  } else if (opcode === 0x69) {
    decodeModRm(width, 'read', width);
    readImmediate(width);
    mnemonic = 'imul';
  } else if (opcode === 0x6a) {
    mnemonic = 'push';
    readImmediate(1);
    immediate = signed8(immediate);
  } else if (opcode === 0x6b) {
    decodeModRm(width, 'read', width);
    readImmediate(1);
    immediate = signed8(immediate);
    immediateSize = 1;
    mnemonic = 'imul';
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    const conditionNames = [
      'jo', 'jno', 'jb', 'jae', 'je', 'jne', 'jbe', 'ja',
      'js', 'jns', 'jp', 'jnp', 'jl', 'jge', 'jle', 'jg',
    ];
    readRelative(1, conditionNames[opcode - 0x70]);
    controlFlow = 'conditional';
  } else if (opcode === 0x80 || opcode === 0x82) {
    decodeModRm(1, 'read', 1);
    readImmediate(1);
    if (modrm.regField === 7) {
      mnemonic = 'cmp';
      comparison = { kind: 'cmp', width: 1, immediate };
    } else {
      mnemonic = `group1-${modrm.regField}`;
    }
  } else if (opcode === 0x81 || opcode === 0x83) {
    decodeModRm(width, 'read', width);
    readImmediate(opcode === 0x83 ? 1 : width);
    if (opcode === 0x83) {
      immediate = signed8(immediate);
      immediateSize = 1;
    }
    const operationNames = ['add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp'];
    mnemonic = operationNames[modrm.regField] || `group1-${modrm.regField}`;
    if (modrm.regField === 7) comparison = { kind: 'cmp', width, immediate };
  } else if (opcode === 0x84 || opcode === 0x85) {
    width = opcode === 0x84 ? 1 : width;
    decodeModRm(width, 'read', width);
    mnemonic = 'test';
    comparison = { kind: 'test', width, immediate: null };
  } else if (opcode === 0x86 || opcode === 0x87) {
    width = opcode === 0x86 ? 1 : width;
    decodeModRm(width, 'readwrite', width);
    mnemonic = 'xchg';
  } else if (opcode === 0x88 || opcode === 0x89) {
    width = opcode === 0x88 ? 1 : width;
    decodeModRm(width, 'write', width);
    mnemonic = 'mov-store';
  } else if (opcode === 0x8a || opcode === 0x8b) {
    width = opcode === 0x8a ? 1 : width;
    decodeModRm(width, 'read', width);
    mnemonic = 'mov-load';
  } else if (opcode === 0x8c || opcode === 0x8e) {
    decodeModRm(2, opcode === 0x8c ? 'write' : 'read', 2);
    mnemonic = opcode === 0x8c ? 'mov-store' : 'mov-load';
  } else if (opcode === 0x8d) {
    decodeModRm(width, null, null);
    mnemonic = 'lea';
  } else if (opcode === 0x8f) {
    decodeModRm(width, 'read', width);
    mnemonic = 'pop';
  } else if (opcode === 0x90) {
    mnemonic = 'nop';
  } else if (opcode >= 0x91 && opcode <= 0x97) {
    mnemonic = 'xchg';
  } else if ([0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f].includes(opcode)) {
    mnemonic = `stack-or-flag-${opcode.toString(16)}`;
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    width = opcode === 0xa0 || opcode === 0xa2 ? 1 : width;
    const address = buffer.readUInt32LE(cursor);
    cursor += 4;
    immediate = address;
    immediateSize = 4;
    memoryAccess = {
      mode: opcode === 0xa0 || opcode === 0xa1 ? 'read' : 'write',
      width,
      baseReg: null,
      indexReg: null,
      scale: 1,
      displacement: address,
      absolute: true,
    };
    mnemonic = opcode === 0xa0 || opcode === 0xa1 ? 'mov-load' : 'mov-store';
  } else if ((opcode >= 0xa4 && opcode <= 0xa7) || (opcode >= 0xaa && opcode <= 0xaf)) {
    mnemonic = 'string';
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    width = opcode === 0xa8 ? 1 : width;
    readImmediate(width);
    mnemonic = 'test';
    comparison = { kind: 'test', width, immediate, accumulator: true };
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    width = 1;
    readImmediate(1);
    mnemonic = 'mov-imm';
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    readImmediate(width);
    mnemonic = 'mov-imm';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    width = opcode === 0xc0 ? 1 : width;
    decodeModRm(width, 'readwrite', width);
    readImmediate(1);
    mnemonic = 'shift';
  } else if (opcode === 0xc2 || opcode === 0xca) {
    readImmediate(2);
    mnemonic = 'ret';
    controlFlow = 'return';
  } else if (opcode === 0xc3 || opcode === 0xcb) {
    mnemonic = 'ret';
    controlFlow = 'return';
  } else if (opcode === 0xc4 || opcode === 0xc5 || opcode === 0x62) {
    decodeModRm(width, 'read', width);
    mnemonic = 'bound-or-les';
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    width = opcode === 0xc6 ? 1 : width;
    decodeModRm(width, 'write', width);
    readImmediate(width);
    mnemonic = 'mov-imm';
  } else if (opcode === 0xc8) {
    readImmediate(2);
    readImmediate(1);
    mnemonic = 'enter';
  } else if (opcode === 0xc9) {
    mnemonic = 'leave';
  } else if (opcode === 0xcc) {
    mnemonic = 'int3';
  } else if (opcode === 0xcd) {
    readImmediate(1);
    mnemonic = 'int';
  } else if (opcode === 0xce || opcode === 0xcf) {
    mnemonic = `flow-${opcode.toString(16)}`;
    controlFlow = 'return';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    width = opcode <= 0xd1 ? 1 : width;
    decodeModRm(width, 'readwrite', width);
    mnemonic = 'shift';
  } else if (opcode === 0xd4 || opcode === 0xd5) {
    readImmediate(1);
    mnemonic = opcode === 0xd4 ? 'aam' : 'aad';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    decodeModRm(width, null, null);
    mnemonic = 'x87';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    readRelative(1, 'loop');
    controlFlow = 'conditional';
  } else if ([0xe4, 0xe5, 0xe6, 0xe7, 0xee, 0xef].includes(opcode)) {
    readImmediate(1);
    mnemonic = 'port-io';
  } else if (opcode === 0xec || opcode === 0xed) {
    mnemonic = 'port-io';
  } else if (opcode === 0xe8) {
    readRelative(4, 'call');
    controlFlow = 'call';
  } else if (opcode === 0xe9) {
    readRelative(4, 'jmp');
    controlFlow = 'unconditional';
  } else if (opcode === 0xea) {
    readImmediate(4);
    readImmediate(2);
    mnemonic = 'jmp-far';
    controlFlow = 'unconditional';
  } else if (opcode === 0xeb) {
    readRelative(1, 'jmp');
    controlFlow = 'unconditional';
  } else if ([0xf1, 0xf4, 0xf5, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd].includes(opcode)) {
    mnemonic = `flag-or-halt-${opcode.toString(16)}`;
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    width = opcode === 0xf6 ? 1 : width;
    decodeModRm(width, 'read', width);
    if (modrm.regField <= 1) {
      readImmediate(width);
      mnemonic = 'test';
      comparison = { kind: 'test', width, immediate };
    } else {
      mnemonic = `unary-${modrm.regField}`;
    }
  } else if (opcode === 0xfe || opcode === 0xff) {
    width = opcode === 0xfe ? 1 : width;
    decodeModRm(width, 'read', width);
    if (modrm.regField === 0 || modrm.regField === 1) {
      mnemonic = modrm.regField === 0 ? 'inc' : 'dec';
    } else if (modrm.regField === 2 || modrm.regField === 6) {
      mnemonic = modrm.regField === 2 ? 'call-indirect' : 'push';
      if (modrm.regField === 2) controlFlow = 'indirect-call';
    } else if (modrm.regField === 4) {
      mnemonic = 'jmp-indirect';
      controlFlow = 'indirect-jump';
    } else {
      mnemonic = `group5-${modrm.regField}`;
    }
  } else {
    valid = false;
    mnemonic = 'db';
  }
  const length = Math.max(1, cursor - start);
  return {
    address: instructionAddress,
    length,
    bytes: buffer.subarray(start, start + length),
    opcode,
    opcode2,
    mnemonic,
    target,
    immediate,
    immediateSize,
    width,
    memoryAccess,
    comparison,
    controlFlow,
    modrm,
    prefix66,
    repeatPrefix,
    lockPrefix,
    addressSize,
    valid,
    start,
  };
}

function decodeVirtualSpan(binary, address, size) {
  const fileOffset = binary.virtualToFileOffset(address);
  if (fileOffset < 0 || fileOffset + size > binary.buffer.length) {
    throw new Error(`decode span unmapped: ${binary.id} ${hex(address)} + ${size}`);
  }
  const base = (address - fileOffset) >>> 0;
  const instructions = [];
  let position = fileOffset;
  let invalidInstructions = 0;
  for (let count = 0; count < 20_000 && position < fileOffset + size; count += 1) {
    const instruction = decodeInstruction(binary.buffer, position, base);
    if (!instruction.valid) invalidInstructions += 1;
    instructions.push(instruction);
    position += instruction.length;
  }
  return {
    instructions,
    invalidInstructions,
    bytesDecoded: position - fileOffset,
    exactBoundary: position === fileOffset + size,
  };
}

function instructionFingerprint(instruction) {
  return {
    address: hex(instruction.address),
    length: instruction.length,
    bytes: instruction.bytes.toString('hex'),
    mnemonic: instruction.mnemonic,
    target: instruction.target === null ? null : hex(instruction.target),
    immediate: instruction.immediate,
    immediateSize: instruction.immediateSize,
    width: instruction.width,
    memoryAccess: instruction.memoryAccess
      ? {
          mode: instruction.memoryAccess.mode,
          width: instruction.memoryAccess.width,
          baseReg: instruction.memoryAccess.baseReg,
          indexReg: instruction.memoryAccess.indexReg,
          scale: instruction.memoryAccess.scale,
          displacement: instruction.memoryAccess.displacement,
          absolute: instruction.memoryAccess.absolute,
        }
      : null,
    comparison: instruction.comparison,
    controlFlow: instruction.controlFlow,
  };
}

const SERVER_SYMBOLS = Object.freeze([
  { name: 'limit_min_max', address: 0x080d3f2c, bytes: 78, sha256: '9d3d3d3af092101df67cb2a994ca98960a766c2ab32255f678dd3a7d2fa98ddd', callers: 4 },
  { name: 'calculate_price', address: 0x080d3f7c, bytes: 522, sha256: '33ba1bfd042142b8406dbc3dad231d6560718ef25bd61032ed94356d0652c4a0', callers: 2 },
  { name: 'calculate_price_selected', address: 0x080d4188, bytes: 929, sha256: 'f10a0d6ef59e2331f643c1ef6bf314dbe87926913842995cb2d62348dace5b98', callers: 3 },
  { name: 'calc_bag_contents_buying_price', address: 0x080d452c, bytes: 273, sha256: '89b8f15d874f5ae2f9d9b025d1a3f6a20ad956dca5d5078c22621e6238b8baf1', callers: 1 },
  { name: 'delete_player_item', address: 0x080d0414, bytes: 1249, sha256: 'd8b8f8641767c3b3cac337817c4f9905f4f1ab906fbbd30f79683c16b9e57c00', callers: 1 },
  { name: 'rearrange_merchant_goods', address: 0x080d2824, bytes: 575, sha256: '63266ffa9770b9c3a0cc44bbf55a64e654fd52882378e4e2d7e1c0530e333f39', callers: 3 },
  { name: 'read_merchant_table', address: 0x080d2bd8, bytes: 1764, sha256: '256d3491448a86fe58dff2f66daab2e8298feb16803faef292c17011cebf1356', callers: 1 },
  { name: 'save_merchant_goods2nd', address: 0x080d32bc, bytes: 31, sha256: '4f8c6f1382a6416f784bd9f5729e900832e63b2489b4b27910e3796643666e8c', callers: 4 },
  { name: 'DoUpBeginShop', address: 0x080d32dc, bytes: 627, sha256: '21df148e9374b70603d844e8244cff4f912480d86a2776aed11f3a129e0b6a00', callers: 1 },
  { name: 'begin_shop', address: 0x080d3550, bytes: 685, sha256: 'bdfb21edd88529b44b0be264ee1ca0c4dad13c957f3a6ddd4b3235ffda07d40b', callers: 2 },
  { name: 'DoUpSelectShopItem', address: 0x080d3800, bytes: 1302, sha256: '4a6c7cc20aa8bfd77f9415b15b56c3237782b66b52f338525019d5c623abe913', callers: 1 },
  { name: 'adjust_buy_num', address: 0x080d4640, bytes: 294, sha256: 'c5c801edb8c559f8e7b289a9fdd20a7ee9b4d5f7898acbbc8c29e9cc15d0d661', callers: 1 },
  { name: 'DoUpBuyItem', address: 0x080d4768, bytes: 1027, sha256: 'd189fbade50e18cc1c099b75ef4322cc11c0fe7deabcaf553e288746277846fb', callers: 1 },
  { name: 'adjust_sell_num', address: 0x080d4b6c, bytes: 237, sha256: '281c861d3d0739eadfb6e93de722d9b215cc129dd928d11f8e7d8c35f6afeaef', callers: 1 },
  { name: 'DoUpSellItem', address: 0x080d4c5c, bytes: 771, sha256: '6b3d78808979482dcfd2a79125f33ee4be518143e5c526e4f58129599ddc2816', callers: 1 },
  { name: 'DoUpEndShop', address: 0x080d4f60, bytes: 638, sha256: '75870715957c3721fbfc904188d1cbaf155292dc3d4a592e5e224b514821b298', callers: 1 },
  { name: 'terminate_player_shopping', address: 0x080d69b4, bytes: 629, sha256: '1e82fde59c87a525a2fdec048e85d348c3da06a384bfa768692f170c0c644dc8', callers: 1 },
  { name: 'DoCloseShop', address: 0x080d6c2c, bytes: 141, sha256: 'a639773bfb3ff1a6e5a543c5780d9d9c90770dc6edf683ec2b2f9241bfb2766c', callers: 4 },
  { name: 'DoShopGoods', address: 0x080d5280, bytes: 144, sha256: 'e6fbf3c4ed1ca7c03472a85618fbf29034bc4685b18daf64b190c1269181cca7', callers: 1 },
  { name: 'send_ShopGoods', address: 0x080d5310, bytes: 160, sha256: '089ba25287ea2984429b2ed235b176885283edd773c123092d58a55d47b946a6', callers: 0 },
  { name: 'get_itemins_from_merchant', address: 0x080d58a0, bytes: 692, sha256: '2d95ad1b22124a66519308d372357ad5378aa93d98db86b628be2ba07dcabd0e', callers: 1 },
  { name: 'increase_merchant_stock_announce', address: 0x080d5f90, bytes: 366, sha256: 'c7dd60fd2573a7ea81409d99eb8ccf8ed25fa33ce2ef0d7199bc24f714b2baa5', callers: 0 },
  { name: 'add_merchant_stock', address: 0x080d6100, bytes: 550, sha256: 'fff04e89e03b7daba492a0a097da6be9dc57d56bb6bb550b037de0b3ea2b86be', callers: 1 },
  { name: 'announce_merchant_stock_add', address: 0x080d6328, bytes: 489, sha256: '9d602e53f71a1d741f3d3418fc4d2d2cf06b5c3d0efcb996d9d83d2a31e43283', callers: 1 },
  { name: 'DoAddMerchantGoods', address: 0x080d6514, bytes: 141, sha256: 'cabfc0e18c3f74e0f0d384a51a6d0a7ed100bd29d8e6df4e156c0e0fe2c37451', callers: 1 },
  { name: 'copper_playermoney', address: 0x081022a0, bytes: 509, sha256: '3efbefbe3080458b8d9dda2f3d3aa536fb3c14a88220b8f1c02c597a7225ba5e', callers: 19 },
  { name: 'rearrange_player_money', address: 0x08102618, bytes: 899, sha256: '58dc95054620139b98cf88ec0d3a3a8fa86fdbc91d4843749a0084e2eb056391', callers: 6 },
  { name: 'decrease_player_money', address: 0x0810299c, bytes: 112, sha256: '76ada44a370531ba6116b8dd39546933547031243607b8c73f7c1fb253f94c28', callers: 7 },
  { name: 'send_PlayerDecreaseMoney', address: 0x08102a0c, bytes: 141, sha256: '0c25a75d98ab9b2309cf5cec14abfb707a7354b00ff64c56fff229fb8242abcc', callers: 1 },
  { name: 'increase_player_money', address: 0x08102b2c, bytes: 119, sha256: 'accc658a110817fcbe0057d303fccdf3f013a317419c7585c6d25542dbf6ee93', callers: 11 },
  { name: 'send_PlayerIncreaseMoney', address: 0x08102ba4, bytes: 141, sha256: 'ea141939f18557c51e13890a5aa34d3d4e53ad2aa76be937928b0ae3527fc674', callers: 1 },
  { name: 'find_itembase', address: 0x08096550, bytes: 183, sha256: '90fe3c95ed7ebf6884b5c91b007157f6498d99559fdef5b61ca2607ba091a8ba', callers: 186 },
  { name: 'add_itemins_randomstat', address: 0x080987c0, bytes: 407, sha256: '45af87ab8eb6b1637c6f0e378fb58d9e6696325698a522ce48d67257104b27a3', callers: 6 },
  { name: 'cancel_trade_etc', address: 0x080f1930, bytes: 605, sha256: '2c07ea1e6847735eb6901aaf749e6a55f5ac96e1d9ef8563e136348f970e6753', callers: 20 },
]);

const serverSymbols = new Map();
const serverSpanEvidence = [];
for (const spec of SERVER_SYMBOLS) {
  const symbol = zonedElf.symbolByName(spec.name);
  assertEqual('server-symbols', `symbol_${spec.name}_address`, symbol.value, spec.address);
  assertEqual('server-symbols', `symbol_${spec.name}_bytes`, symbol.size, spec.bytes);
  const fileOffset = zonedElf.virtualToFileOffset(symbol.value);
  const bytes = zonedElf.readVirtual(symbol.value, symbol.size, `symbol_bytes_${spec.name}`);
  const digest = sha256(bytes);
  assertEqual('server-symbols', `symbol_${spec.name}_sha256`, digest, spec.sha256);
  const decoded = decodeVirtualSpan(zonedElf, symbol.value, symbol.size);
  assertEqual('decoder', `server_symbol_${spec.name}_exact_boundary`, decoded.exactBoundary, true);
  assertEqual('decoder', `server_symbol_${spec.name}_invalid_instructions`, decoded.invalidInstructions, 0);
  const entry = {
    name: spec.name,
    start: hex(symbol.value),
    end: hex(symbol.value + symbol.size),
    bytes: symbol.size,
    sha256: digest,
    fileOffset,
    instructionCount: decoded.instructions.length,
    exactBoundary: decoded.exactBoundary,
    invalidInstructions: decoded.invalidInstructions,
  };
  serverSymbols.set(spec.name, { ...spec, symbol, entry, decoded });
  serverSpanEvidence.push(entry);
}

const serverByteAnchors = [];
function serverAnchor(id, address, size, expectedHex, meaning) {
  const bytes = zonedElf.readVirtual(address, size, `anchor_${id}`);
  assertEqual('server-anchors', `anchor_${id}_hex`, bytes.toString('hex'), expectedHex);
  const entry = {
    id,
    address: hex(address),
    bytes: size,
    hex: expectedHex,
    sha256: sha256(bytes),
    meaning,
  };
  serverByteAnchors.push(entry);
  return entry;
}

serverAnchor(
  'price_constants_f32',
  0x08153c74,
  20,
  '0000964300004040000048420000c8430000c842',
  'f32 300, 3, 50, 400, 100',
);
const priceConstantsSha = '356faedafe6c093775b49bfee547af6284c0a55ebb90df6b6d0527951558a958';
assertEqual('server-anchors', 'price_constants_sha', serverByteAnchors[0].sha256, priceConstantsSha);
for (const [id, address] of [
  ['price_double_100_0', 0x08153c88],
  ['price_double_100_1', 0x08153ca8],
  ['price_double_100_2', 0x08153cb8],
]) {
  const anchor = serverAnchor(id, address, 8, '0000000000005940', 'double 100.0');
  assertEqual(
    'server-anchors',
    `anchor_${id}_sha`,
    anchor.sha256,
    '00754a39f7de30495780d4c6242f680316f56bf4bf735c3681b3ac1d14f1512e',
  );
}

function readElfCString(elf, address, assertionId) {
  const offset = elf.virtualToFileOffset(address);
  assert('server-elf', assertionId, offset >= 0, hex(address));
  return readCString(elf.buffer, offset);
}

const merchantSql = readElfCString(zonedElf, 0x081536a0, 'merchant_sql_mapped');
const goodsSql = readElfCString(zonedElf, 0x08153840, 'goods_sql_mapped');
assertEqual(
  'server-strings',
  'merchant_sql_exact',
  merchantSql,
  'select distinct Merchant.MerchantID, sellrate, buyrate, flag, sold, bought, welcome, nonwelcome, bye \t    from SpawnGroup \t\tleft join NPCSpawn on SpawnGroup.SpawnGroupID=NPCSpawn.SpawnGroupID \t\tleft join Merchant on NPCSpawn.MerchantID=Merchant.MerchantID \t    where SpawnGroup.type=%d and ZoneID=%hu and NPCSpawn.MerchantID!=0 and Merchant.MerchantID is not null \t    order by Merchant.MerchantID limit %d',
);
assertEqual(
  'server-strings',
  'goods_sql_exact',
  goodsSql,
  'select ItemID, flag, num, GoodsID \t\t    from Goods \t\t    where MerchantID=%ld order by GoodsID limit %d',
);

function scanDirectCallers(elf) {
  const text = elf.textSection;
  const callersByTarget = new Map();
  for (let offset = text.fileOffset; offset + 5 <= text.fileOffset + text.size; offset += 1) {
    if (elf.buffer[offset] !== 0xe8) continue;
    const site = text.address + offset - text.fileOffset;
    const target = (site + 5 + elf.buffer.readInt32LE(offset + 1)) >>> 0;
    const owner = elf.ownerOf(site);
    const entries = callersByTarget.get(target) || [];
    entries.push({ site, siteHex: hex(site), owner: owner ? owner.name : null });
    callersByTarget.set(target, entries);
  }
  return callersByTarget;
}

const zonedCallersByTarget = scanDirectCallers(zonedElf);
const serverCallEdges = [];
for (const spec of SERVER_SYMBOLS) {
  const callers = (zonedCallersByTarget.get(spec.address) || []).sort((left, right) => left.site - right.site);
  assertEqual('server-calls', `caller_count_${spec.name}`, callers.length, spec.callers);
  serverCallEdges.push({ symbol: spec.name, address: hex(spec.address), callers });
}

function callerSites(symbolName) {
  return serverCallEdges.find((entry) => entry.symbol === symbolName).callers;
}

function assertCaller(symbolName, siteAddress, ownerName) {
  const caller = callerSites(symbolName).find((entry) => entry.site === siteAddress);
  assert('server-calls', `caller_${symbolName}_${hex(siteAddress)}_present`, Boolean(caller), hex(siteAddress));
  assertEqual('server-calls', `caller_${symbolName}_${hex(siteAddress)}_owner`, caller.owner, ownerName);
}

assertCaller('calc_bag_contents_buying_price', 0x080d44b9, 'calculate_price_selected');
assertCaller('delete_player_item', 0x080d4ec8, 'DoUpSellItem');
assertCaller('adjust_buy_num', 0x080d4950, 'DoUpBuyItem');
assertCaller('get_itemins_from_merchant', 0x080d49c7, 'DoUpBuyItem');
assertCaller('decrease_player_money', 0x080d4b06, 'DoUpBuyItem');
assertCaller('copper_playermoney', 0x080d4960, 'DoUpBuyItem');
assertCaller('increase_player_money', 0x080d4ef6, 'DoUpSellItem');
assertCaller('rearrange_merchant_goods', 0x080d514d, 'DoUpEndShop');
assertCaller('save_merchant_goods2nd', 0x080d515b, 'DoUpEndShop');
assertCaller('add_merchant_stock', 0x080d60b4, 'increase_merchant_stock_announce');
assertCaller('announce_merchant_stock_add', 0x080d60d6, 'increase_merchant_stock_announce');
assertCaller('DoShopGoods', 0x080d53a6, 'send_ShopGoods');
assertCaller('terminate_player_shopping', 0x080f19af, 'cancel_trade_etc');
assertCaller('add_itemins_randomstat', 0x080d5988, 'get_itemins_from_merchant');
assertCaller('DoUpBeginShop', 0x08069d01, 'interpret_single');
assertCaller('DoUpSelectShopItem', 0x08069d19, 'interpret_single');
assertCaller('DoUpBuyItem', 0x08068adf, 'interpret_single');
assertCaller('DoUpSellItem', 0x08069d31, 'interpret_single');
assertCaller('DoUpEndShop', 0x08069d49, 'interpret_single');
assertCaller('save_merchant_goods2nd', 0x080637a2, 'free_all_objects');
assertCaller('save_merchant_goods2nd', 0x08092fd3, 'npc_do_something_as_professional');
assertDeepEqual(
  'server-calls',
  'DoCloseShop_callers',
  callerSites('DoCloseShop').map((entry) => [hex(entry.site), entry.owner]),
  [
    ['0x080d6999', 'announce_CloseShop'],
    ['0x080d6bee', 'terminate_player_shopping'],
    ['0x080d8f19', 'close_stall'],
    ['0x080d988c', 'process_end_shop_stall'],
  ],
);

const stockCallOwners = [
  'increase_merchant_stock_announce',
  'add_merchant_stock',
  'announce_merchant_stock_add',
].map((name) => callerSites(name).map((entry) => entry.owner));
assert('server-calls', 'sell_no_stock_announce_call', !stockCallOwners[0].includes('DoUpSellItem'), 'stock announce not called by sell');
assert('server-calls', 'sell_no_add_stock_call', !stockCallOwners[1].includes('DoUpSellItem'), 'add stock not called by sell');
assert('server-calls', 'sell_no_announce_stock_call', !stockCallOwners[2].includes('DoUpSellItem'), 'announce stock add not called by sell');

function scanAllocatedPointers(elf, targetAddress) {
  const results = [];
  const sections = elf.sections.filter(
    (section) =>
      (section.flags & 2) !== 0 &&
      section.type !== 8 &&
      !['.bss', '.stab', '.stabstr'].includes(section.name) &&
      section.size > 0 &&
      section.fileOffset + section.size <= elf.buffer.length,
  );
  for (const section of sections) {
    for (let offset = section.fileOffset; offset + 4 <= section.fileOffset + section.size; offset += 1) {
      if (elf.buffer.readUInt32LE(offset) === targetAddress) {
        results.push({
          section: section.name,
          address: hex(section.address + offset - section.fileOffset),
        });
      }
    }
  }
  return results;
}

const pointerReferences = [];
for (const spec of SERVER_SYMBOLS) {
  const references = scanAllocatedPointers(zonedElf, spec.address);
  assertEqual('server-pointers', `pointer_count_${spec.name}`, references.length, 0);
  if (references.length > 0) pointerReferences.push({ symbol: spec.name, references });
}

const CLIENT_DISPATCH = Object.freeze({
  start: 0x0045c380,
  end: 0x0045fa3e,
  defaultTarget: 0x0045fa32,
  low: {
    opcodeStart: 0x2c,
    opcodeEnd: 0xf0,
    indexAddress: 0x0045fc90,
    targetAddress: 0x0045fa94,
    indexBytes: 197,
    targetCount: 127,
    defaultIndex: 126,
    indexSha: 'bb709764d4a6f0bf3bd83e84372fb66bb2ba28fe364b889a4e67887f2a294be4',
    targetSha: '83786775cd7df5ba88d09d569cf56487853d2d644e99c419d5987b975a42ce6b',
  },
  high: {
    opcodeStart: 0xf2,
    opcodeEnd: 0x1c2,
    indexAddress: 0x0045ff90,
    targetAddress: 0x0045fd7c,
    indexBytes: 209,
    targetCount: 133,
    defaultIndex: 132,
    indexSha: '859d13570f554dc207e15daa75d13c05c77a25415462e08cde9a785a81f28a79',
    targetSha: 'f8507c7a1187827bb7f0ca6865d859c3fcd2bdd8f8512c9dd5f4ee11e0739f93',
  },
});

function readClientCString(address, assertionId) {
  const offset = clientPe.virtualToFileOffset(address);
  assert('client-pe', assertionId, offset >= 0, hex(address));
  return readCString(clientBuffer, offset);
}

function clientAnchor(id, address, size, expectedSha, meaning) {
  const bytes = clientPe.readVirtual(address, size, `client_anchor_${id}`);
  const digest = sha256(bytes);
  assertEqual('client-anchors', `client_anchor_${id}_sha`, digest, expectedSha);
  return {
    id,
    address: hex(address),
    bytes: size,
    sha256: digest,
    meaning,
  };
}

function decodeClientSpan(start, end, id, includeInstructions = false, options = {}) {
  const size = options.hashBytes ?? end - start;
  const decodeSize = options.decodeBytes ?? size;
  assert('client-decode', `client_span_${id}_order`, size > 0, `${hex(start)}..${hex(end)}`);
  const fileOffset = clientPe.virtualToFileOffset(start);
  assert(
    'client-decode',
    `client_span_${id}_mapped`,
    fileOffset >= 0 && fileOffset + decodeSize <= clientBuffer.length,
    `${hex(start)} + ${decodeSize}`,
  );
  const bytes = clientBuffer.subarray(fileOffset, fileOffset + size);
  const decoded = decodeVirtualSpan(clientPe, start, decodeSize);
  assertEqual('client-decode', `client_span_${id}_exact_boundary`, decoded.exactBoundary, true);
  assertEqual('client-decode', `client_span_${id}_invalid_instructions`, decoded.invalidInstructions, 0);
  return {
    id,
    start: hex(start),
    end: hex(end),
    bytes: size,
    decodedBytes: decodeSize,
    sha256: sha256(bytes),
    fileOffset,
    instructionCount: decoded.instructions.length,
    invalidInstructions: decoded.invalidInstructions,
    exactBoundary: decoded.exactBoundary,
    ...(includeInstructions
      ? { instructions: decoded.instructions.map(instructionFingerprint) }
      : {}),
  };
}

const dispatcherBytes = clientPe.readVirtual(
  CLIENT_DISPATCH.start,
  CLIENT_DISPATCH.end - CLIENT_DISPATCH.start,
  'client_dispatcher_bytes',
);
const dispatcherSha = sha256(dispatcherBytes);
assertEqual(
  'client-dispatch',
  'dispatcher_sha256',
  dispatcherSha,
  'ec2cafdc2ea799a6e0ddfb00ae7b6fb1a3d96910509e64932ea48ef31596e92f',
);
const dispatcherAnchor = {
  id: 'client_dispatcher',
  address: hex(CLIENT_DISPATCH.start),
  end: hex(CLIENT_DISPATCH.end),
  bytes: dispatcherBytes.length,
  sha256: dispatcherSha,
  meaning: 'opcode dispatcher body',
};

function parseDispatchSegment(name, config) {
  const indexBytes = clientPe.readVirtual(
    config.indexAddress,
    config.indexBytes,
    `dispatch_${name}_index_bytes`,
  );
  const targetBytes = clientPe.readVirtual(
    config.targetAddress,
    config.targetCount * 4,
    `dispatch_${name}_target_bytes`,
  );
  assertEqual('client-dispatch', `${name}_index_sha256`, sha256(indexBytes), config.indexSha);
  assertEqual('client-dispatch', `${name}_targets_sha256`, sha256(targetBytes), config.targetSha);
  const targetTable = [];
  for (let index = 0; index < config.targetCount; index += 1) {
    targetTable.push(targetBytes.readUInt32LE(index * 4));
  }
  const entries = [];
  for (let opcode = config.opcodeStart; opcode <= config.opcodeEnd; opcode += 1) {
    const index = indexBytes[opcode - config.opcodeStart];
    entries.push({
      opcode,
      opcodeHex: opcodeHex(opcode),
      index,
      target: targetTable[index],
      targetHex: hex(targetTable[index]),
      isDefault: targetTable[index] === CLIENT_DISPATCH.defaultTarget,
    });
  }
  const nonDefaultEntries = entries.filter((entry) => !entry.isDefault);
  const uniqueNonDefaultTargets = [
    ...new Set(nonDefaultEntries.map((entry) => entry.target)),
  ].sort((left, right) => left - right);
  const combinedUniqueTargets = [
    ...new Set(entries.map((entry) => entry.target)),
  ].sort((left, right) => left - right);
  assertEqual('client-dispatch', `${name}_opcode_count`, entries.length, config.opcodeEnd - config.opcodeStart + 1);
  assertEqual('client-dispatch', `${name}_max_index`, Math.max(...indexBytes), config.defaultIndex);
  assertEqual('client-dispatch', `${name}_default_target`, targetTable[config.defaultIndex], CLIENT_DISPATCH.defaultTarget);
  assertEqual(
    'client-dispatch',
    `${name}_nondefault_count`,
    nonDefaultEntries.length,
    name === 'low' ? 125 : 129,
  );
  assertEqual('client-dispatch', `${name}_unique_nondefault_targets`, uniqueNonDefaultTargets.length, name === 'low' ? 125 : 129);
  assertEqual('client-dispatch', `${name}_unique_targets_with_default`, combinedUniqueTargets.length, name === 'low' ? 126 : 130);
  const entryMap = new Map(entries.map((entry) => [entry.opcode, entry]));
  return {
    name,
    config,
    indexBytes,
    targetBytes,
    targetTable,
    entries,
    entryMap,
    nonDefaultCount: nonDefaultEntries.length,
    uniqueNonDefaultTargets,
    combinedUniqueTargets,
  };
}

const lowDispatch = parseDispatchSegment('low', CLIENT_DISPATCH.low);
const highDispatch = parseDispatchSegment('high', CLIENT_DISPATCH.high);
const dispatchByOpcode = new Map([
  ...lowDispatch.entries.map((entry) => [entry.opcode, entry]),
  ...highDispatch.entries.map((entry) => [entry.opcode, entry]),
]);
assertEqual('client-dispatch', 'combined_opcode_count', dispatchByOpcode.size, 406);
assertEqual('client-dispatch', 'combined_nondefault_count', [...dispatchByOpcode.values()].filter((entry) => !entry.isDefault).length, 254);
const allUniqueNonDefaultTargets = [
  ...new Set(
    [...dispatchByOpcode.values()]
      .filter((entry) => !entry.isDefault)
      .map((entry) => entry.target),
  ),
].sort((left, right) => left - right);
assertEqual('client-dispatch', 'combined_unique_nondefault_targets', allUniqueNonDefaultTargets.length, 254);

const defaultSpan = decodeClientSpan(
  CLIENT_DISPATCH.defaultTarget,
  CLIENT_DISPATCH.end,
  'default_epilogue',
  true,
  { decodeBytes: 13 },
);
assertEqual('client-dispatch', 'default_epilogue_bytes', defaultSpan.bytes, 12);
assertEqual(
  'client-dispatch',
  'default_epilogue_sha',
  defaultSpan.sha256,
  '2528d965103608d13b1c7b792ef2c00c3913f8c26cfc8b1fb7bc1ca7bbee2014',
);

const caseTargetSpans = allUniqueNonDefaultTargets.map((target, index) => {
  const end = index + 1 < allUniqueNonDefaultTargets.length
    ? allUniqueNonDefaultTargets[index + 1]
    : CLIENT_DISPATCH.defaultTarget;
  const fileOffset = clientPe.virtualToFileOffset(target);
  const bytes = fileOffset >= 0 && fileOffset + end - target <= clientBuffer.length
    ? clientBuffer.subarray(fileOffset, fileOffset + end - target)
    : Buffer.alloc(0);
  const decoded = decodeVirtualSpan(clientPe, target, end - target);
  return {
    start: hex(target),
    end: hex(end),
    bytes: bytes.length,
    sha256: sha256(bytes),
    fileOffset,
    instructionCount: decoded.instructions.length,
    exactBoundary: decoded.exactBoundary,
    invalidInstructions: decoded.invalidInstructions,
  };
});
const unmappedCaseTargets = caseTargetSpans.filter((span) => span.fileOffset < 0 || span.bytes === 0);
assertEqual('client-decode', 'all_case_targets_mapped', unmappedCaseTargets.length, 0);
const invalidCaseTargets = caseTargetSpans.filter((span) => span.invalidInstructions !== 0 || !span.exactBoundary);
assertEqual('client-decode', 'all_case_targets_exact', invalidCaseTargets.length, 0);
assertEqual(
  'client-decode',
  'all_case_targets_invalid_total',
  caseTargetSpans.reduce((sum, span) => sum + span.invalidInstructions, 0),
  0,
);

const KEY_CLIENT_CASES = Object.freeze([
  { opcode: 0x44, name: 'default_no_case', target: 0x0045fa32, end: 0x0045fa3e, sha256: '2528d965103608d13b1c7b792ef2c00c3913f8c26cfc8b1fb7bc1ca7bbee2014' },
  { opcode: 0x45, name: 'EndOfShopItem', target: 0x0045ca6c, end: 0x0045cb2a, sha256: 'ea1f1e99c87f35c8476b3dfae400a85340fa06ba0d5cfa033d5ba40daf455c95' },
  { opcode: 0x46, name: 'SelectedShopItem', target: 0x0045cb2a, end: 0x0045cbd5, sha256: 'cb4ec3cbaea27e49990817740ce895cd140e5848bc273e8911f9f5c989d66e3d' },
  { opcode: 0x47, name: 'AckBuy', target: 0x0045cbd5, end: 0x0045cbf1, sha256: 'b4174a1165b71e499d3eef29db37671e30d00f80dd5c3f057835b3222ac72342' },
  { opcode: 0x48, name: 'AckSell', target: 0x0045cbf1, end: 0x0045cc63, sha256: 'c7482029d733a9147715e54b83e57de93f834f032185f2a45da3ba8564f48ac0' },
  { opcode: 0x7a, name: 'IncreaseMoney', target: 0x0045d3b7, end: 0x0045d3d3, sha256: '12582a66d54f31436805609318460b8496f2faa1840018c71dd8d99295a3e9fc' },
  { opcode: 0x7b, name: 'DecreaseMoney', target: 0x0045d3d3, end: 0x0045d48a, sha256: 'f80e6c4826201df539b8a6db9249f8ce123dac95135e0cc08d1954cff8fcf127' },
  { opcode: 0x7c, name: 'DeleteMerchantGoods', target: 0x0045d48a, end: 0x0045d4c8, sha256: '6ebeb4566fd9ca55ea565042fadb4790a01ce6db39cd9bea3f3e744836b98504' },
  { opcode: 0x7d, name: 'AddMerchantGoods', target: 0x0045d4c8, end: 0x0045d509, sha256: 'a5e971f1745e35177629745d3e9fd69e53a59b6102765eb4d94593bafba7eb40' },
  { opcode: 0x7e, name: 'CloseShop', target: 0x0045d509, end: 0x0045d587, sha256: '65cb2e2443ac90cd9dc4d3d1afaf92e8f9f80009450a179a6cb84a7efeed860c' },
  { opcode: 0x8b, name: 'ShopItem', target: 0x0045df1f, end: 0x0045df3b, sha256: 'c9ed70f1bf7eb8ff8d4c087e655051cba2668db416f173db4023600e43bb4895' },
  { opcode: 0xf9, name: 'ChangeStack', target: 0x0045e7f2, end: 0x0045e836, sha256: '1bfe3dc562e04624b3afa73891bb6821fd48cff3696b60503ad59ace47cabb1a' },
  { opcode: 0x124, name: 'ShopItem2', target: 0x0045ef01, end: 0x0045ef1d, sha256: '3515c4393e14aedc3577a26a4b0b0e6426fa92d4287c1c4210c37d79cc8f8ac7' },
]);
const clientCaseEvidence = [];
for (const spec of KEY_CLIENT_CASES) {
  const entry = dispatchByOpcode.get(spec.opcode);
  assertEqual('client-dispatch', `case_${spec.name}_opcode_present`, Boolean(entry), true);
  assertEqual('client-dispatch', `case_${spec.name}_target`, entry.target, spec.target);
  const span = spec.opcode === 0x44
    ? { ...defaultSpan, id: spec.name }
    : decodeClientSpan(spec.target, spec.end, spec.name, true);
  assertEqual('client-dispatch', `case_${spec.name}_sha256`, span.sha256, spec.sha256);
  clientCaseEvidence.push({ opcode: opcodeHex(spec.opcode), name: spec.name, ...span });
}

const closeReasonTableBytes = clientPe.readVirtual(0x0045fd58, 36, 'close_reason_table_bytes');
assertEqual(
  'client-dispatch',
  'close_reason_table_sha256',
  sha256(closeReasonTableBytes),
  '9afb2b6a842d76e4b9529d8bf347f74e95eaa70ef7f76385ae26ad16cc0e3448',
);
const closeReasonTargets = [];
for (let index = 0; index < 9; index += 1) {
  closeReasonTargets.push(closeReasonTableBytes.readUInt32LE(index * 4));
}
assertDeepEqual(
  'client-dispatch',
  'close_reason_targets',
  closeReasonTargets.map((value) => hex(value)),
  [
    '0x0045d540',
    '0x0045d540',
    '0x0045d531',
    '0x0045d535',
    '0x0045d540',
    '0x0045d540',
    '0x0045d540',
    '0x0045d540',
    '0x0045d539',
  ],
);

const CLIENT_HELPERS = Object.freeze([
  { id: 'currency_formatter', start: 0x00467430, end: 0x00467622, bytes: 498, sha256: 'b4dea598603fa69d629aae85fff703fa8c72c0b95ca06ea8db8e1f57031920c6' },
  { id: 'increase_money', start: 0x00467790, end: 0x00467845, bytes: 181, sha256: '17cca6dcc4a806b46ba98c9f8bcc57884bd18cb19997a170e2ccc725063d92ab' },
  { id: 'ack_buy', start: 0x00467850, end: 0x00467930, bytes: 224, sha256: 'fafa6b2765d1b5e659461b7c98459bf79f51ead21dc7ca4067ca6b09569bb3ae' },
  { id: 'shop_item', start: 0x00466ea0, end: 0x00466fd3, bytes: 307, sha256: 'a1e75f7293fdd2ede59a9935956ab44866bccc374ee7402a30f9fd85337d61fc' },
  { id: 'shop_item_2', start: 0x00466fe0, end: 0x00467161, bytes: 385, sha256: 'd47aab54259f216d826c7e2c055aab27e5f8aef706c9b79e4d47683ede678c3d' },
]);
const clientHelperEvidence = [];
for (const spec of CLIENT_HELPERS) {
  const span = decodeClientSpan(spec.start, spec.end, spec.id, true);
  assertEqual('client-helpers', `helper_${spec.id}_bytes`, span.bytes, spec.bytes);
  assertEqual('client-helpers', `helper_${spec.id}_sha256`, span.sha256, spec.sha256);
  clientHelperEvidence.push(span);
}

const clientByteAnchors = [
  dispatcherAnchor,
  clientAnchor('low_dispatch_indices', CLIENT_DISPATCH.low.indexAddress, CLIENT_DISPATCH.low.indexBytes, CLIENT_DISPATCH.low.indexSha, 'low opcode byte index table'),
  clientAnchor('low_dispatch_targets', CLIENT_DISPATCH.low.targetAddress, CLIENT_DISPATCH.low.targetCount * 4, CLIENT_DISPATCH.low.targetSha, 'low target pointer table'),
  clientAnchor('high_dispatch_indices', CLIENT_DISPATCH.high.indexAddress, CLIENT_DISPATCH.high.indexBytes, CLIENT_DISPATCH.high.indexSha, 'high opcode byte index table'),
  clientAnchor('high_dispatch_targets', CLIENT_DISPATCH.high.targetAddress, CLIENT_DISPATCH.high.targetCount * 4, CLIENT_DISPATCH.high.targetSha, 'high target pointer table'),
  clientAnchor('close_reason_targets', 0x0045fd58, 36, '9afb2b6a842d76e4b9529d8bf347f74e95eaa70ef7f76385ae26ad16cc0e3448', 'nine close reason targets'),
];

const goodsTable = readLegacyTableBuffers(
  identities.goodsFrm.bytes,
  identities.goodsMyd.bytes,
);
const itemTable = readLegacyTableBuffers(
  identities.itemFrm.bytes,
  identities.itemMyd.bytes,
);

function countBy(rows, selector) {
  const counts = new Map();
  for (const row of rows) {
    const key = selector(row);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((left, right) => left[0] - right[0]);
}

function objectFromEntries(entries) {
  return Object.fromEntries(entries.map(([key, value]) => [String(key), value]));
}

assertEqual('goods-db', 'goods_frm_version', goodsTable.frmVersion, 9);
assertEqual('goods-db', 'goods_mysql_version', goodsTable.mysqlVersionId, 50_015);
assertEqual('goods-db', 'goods_io_size', goodsTable.ioSize, 4096);
assertEqual('goods-db', 'goods_record_length', goodsTable.recordLength, 21);
assertEqual('goods-db', 'goods_column_count', goodsTable.columns.length, 5);
assertDeepEqual(
  'goods-db',
  'goods_columns',
  goodsTable.columns.map((column) => [column.name, column.dataOffset, column.recordWidth, column.type]),
  [
    ['GoodsID', 1, 4, 'int'],
    ['MerchantID', 5, 4, 'int'],
    ['ItemID', 9, 4, 'int'],
    ['flag', 13, 4, 'int'],
    ['num', 17, 4, 'int'],
  ],
);
const goodsRows = goodsTable.rows;
const goodsIdSet = new Set(goodsRows.map((row) => row.GoodsID));
const goodsMerchantCounts = countBy(goodsRows, (row) => row.MerchantID);
const goodsTopMerchants = [...goodsMerchantCounts]
  .sort((left, right) => right[1] - left[1] || left[0] - right[0])
  .slice(0, 15)
  .map(([merchantId, count]) => [merchantId, count]);
const goodsChecksum = goodsRows.reduce(
  (sum, row) => sum + row.GoodsID + row.MerchantID + row.ItemID + row.flag + row.num,
  0,
);
assertEqual('goods-db', 'goods_row_count', goodsRows.length, 2783);
assertEqual('goods-db', 'goods_unique_id_count', goodsIdSet.size, 2783);
assertEqual('goods-db', 'goods_min_id', Math.min(...goodsIdSet), 1);
assertEqual('goods-db', 'goods_max_id', Math.max(...goodsIdSet), 2783);
assertEqual('goods-db', 'goods_merchant_count', goodsMerchantCounts.length, 119);
assertEqual('goods-db', 'goods_min_merchant', goodsMerchantCounts[0][0], 1);
assertEqual('goods-db', 'goods_max_merchant', goodsMerchantCounts.at(-1)[0], 147);
assertEqual('goods-db', 'goods_unique_item_count', new Set(goodsRows.map((row) => row.ItemID)).size, 2522);
assertEqual('goods-db', 'goods_flags_all_zero', goodsRows.filter((row) => row.flag !== 0).length, 0);
assertEqual('goods-db', 'goods_num_all_100', goodsRows.filter((row) => row.num !== 100).length, 0);
assertEqual('goods-db', 'goods_checksum', goodsChecksum, 65044313);
assertDeepEqual(
  'goods-db',
  'goods_top_merchants',
  goodsTopMerchants,
  [
    [57, 60],
    [82, 60],
    [58, 59],
    [59, 58],
    [53, 55],
    [86, 54],
    [64, 51],
    [68, 51],
    [71, 51],
    [63, 48],
    [90, 48],
    [96, 48],
    [117, 48],
    [66, 46],
    [83, 45],
  ],
);

const itemRows = itemTable.rows;
const itemById = new Map(itemRows.map((row) => [row.ItemID, row]));
const missingGoodsItems = goodsRows.filter((row) => !itemById.has(row.ItemID));
assertEqual('database-join', 'goods_to_item_missing', missingGoodsItems.length, 0);

const contentGoodsById = new Map(content.goods.map((row) => [row.id, row]));
assertEqual('content-crosscheck', 'content_goods_count', content.goods.length, 2783);
assertEqual('content-crosscheck', 'goods_id_set_match', contentGoodsById.size, goodsIdSet.size);
let contentGoodsMismatches = 0;
for (const row of goodsRows) {
  const contentRow = contentGoodsById.get(row.GoodsID);
  if (
    !contentRow ||
    contentRow.merchantId !== row.MerchantID ||
    contentRow.itemId !== row.ItemID ||
    contentRow.flag !== row.flag ||
    contentRow.quantity !== row.num
  ) {
    contentGoodsMismatches += 1;
  }
}
assertEqual('content-crosscheck', 'content_goods_mismatches', contentGoodsMismatches, 0);

const merchant57Raw = goodsRows.filter((row) => row.MerchantID === 57);
const merchant57Sorted = [...merchant57Raw].sort((left, right) => left.GoodsID - right.GoodsID);
assertEqual('goods-db', 'merchant57_raw_count', merchant57Raw.length, 60);
assertDeepEqual(
  'goods-db',
  'merchant57_raw_first',
  { GoodsID: merchant57Raw[0].GoodsID, ItemID: merchant57Raw[0].ItemID },
  { GoodsID: 715, ItemID: 10812 },
);
assertDeepEqual(
  'goods-db',
  'merchant57_raw_last',
  { GoodsID: merchant57Raw.at(-1).GoodsID, ItemID: merchant57Raw.at(-1).ItemID },
  { GoodsID: 656, ItemID: 10016 },
);
assertDeepEqual(
  'goods-db',
  'merchant57_query_first',
  { GoodsID: merchant57Sorted[0].GoodsID, ItemID: merchant57Sorted[0].ItemID },
  { GoodsID: 656, ItemID: 10016 },
);
assertDeepEqual(
  'goods-db',
  'merchant57_query_last',
  { GoodsID: merchant57Sorted.at(-1).GoodsID, ItemID: merchant57Sorted.at(-1).ItemID },
  { GoodsID: 715, ItemID: 10812 },
);
assertEqual('goods-db', 'merchant82_raw_count', goodsRows.filter((row) => row.MerchantID === 82).length, 60);

assertEqual('item-db', 'item_frm_version', itemTable.frmVersion, 9);
assertEqual('item-db', 'item_mysql_version', itemTable.mysqlVersionId, 50_015);
assertEqual('item-db', 'item_io_size', itemTable.ioSize, 4096);
assertEqual('item-db', 'item_record_length', itemTable.recordLength, 882);
assertEqual('item-db', 'item_column_count', itemTable.columns.length, 97);
assertEqual('item-db', 'item_row_count', itemRows.length, 11_761);
assertEqual('item-db', 'item_unique_id_count', itemById.size, 11_761);
const itemIds = itemRows.map((row) => row.ItemID);
assertEqual('item-db', 'item_min_id', Math.min(...itemIds), 0);
assertEqual('item-db', 'item_max_id', Math.max(...itemIds), 98_850);
assertEqual('item-db', 'item_id_sum', itemIds.reduce((sum, value) => sum + value, 0), 570_814_287);
const itemCosts = itemRows.map((row) => row.cost);
assertEqual('item-db', 'item_min_cost', Math.min(...itemCosts), 0);
assertEqual('item-db', 'item_max_cost', Math.max(...itemCosts), 100_000_000);
assertEqual('item-db', 'item_cost_sum', itemCosts.reduce((sum, value) => sum + value, 0), 31_784_660_102);
assertEqual('item-db', 'item_zero_cost_count', itemRows.filter((row) => row.cost === 0).length, 691);
const reductionCounts = objectFromEntries(countBy(itemRows, (row) => row.cost_reduction));
assertDeepEqual('item-db', 'item_cost_reduction_counts', reductionCounts, { 0: 74, 60: 1, 70: 5118, 80: 5976, 100: 592 });
assertEqual('item-db', 'item_cost_reduction_sum', itemRows.reduce((sum, row) => sum + row.cost_reduction, 0), 895_600);
assertDeepEqual(
  'item-db',
  'item_category_counts',
  objectFromEntries(countBy(itemRows, (row) => row.category)),
  { 0: 15, 1: 5772, 2: 19, 4: 3265, 5: 830, 6: 41, 8: 32, 9: 74, 10: 592, 11: 15, 12: 64, 13: 1042 },
);
const attributeBits = [1, 2, 4, 8, 32, 64, 128];
const attributeBitCounts = Object.fromEntries(
  attributeBits.map((bit) => [
    String(bit),
    itemRows.filter((row) => (row.attribute & bit) !== 0).length,
  ]),
);
assertDeepEqual(
  'item-db',
  'item_attribute_bit_counts',
  attributeBitCounts,
  { 1: 694, 2: 315, 4: 21, 8: 1297, 32: 29, 64: 354, 128: 3403 },
);
const category5Rows = itemRows.filter((row) => row.category === 5);
assertEqual('item-db', 'category5_count', category5Rows.length, 830);
assertEqual('item-db', 'category5_slot2000_zero', category5Rows.filter((row) => (row.slot & 0x2000) !== 0).length, 0);
assertEqual('item-db', 'stackable_attribute8_count', itemRows.filter((row) => (row.attribute & 8) !== 0).length, 1297);

const contentItemsById = new Map(content.itemDefinitions.map((row) => [row.id, row]));
assertEqual('content-crosscheck', 'content_items_count', content.itemDefinitions.length, 11_761);
assertEqual('content-crosscheck', 'items_id_set_match', contentItemsById.size, itemById.size);
let contentItemCostMismatches = 0;
let contentItemReductionMismatches = 0;
for (const row of itemRows) {
  const contentRow = contentItemsById.get(row.ItemID);
  if (!contentRow || contentRow.cost !== row.cost) contentItemCostMismatches += 1;
  if (!contentRow || contentRow.costReduction !== row.cost_reduction) contentItemReductionMismatches += 1;
}
assertEqual('content-crosscheck', 'content_items_cost_mismatches', contentItemCostMismatches, 0);
assertEqual('content-crosscheck', 'content_items_reduction_mismatches', contentItemReductionMismatches, 0);
assertEqual('item-db', 'spot_item_20765_cost', itemById.get(20765).cost, 216_173);
assertEqual('item-db', 'spot_item_20765_reduction', itemById.get(20765).cost_reduction, 80);

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function trunc(value) {
  return Math.trunc(value);
}

function calculatePrice({
  base,
  sellrate,
  buyrate,
  discount,
  relation,
  playerLevel,
  mode,
}) {
  if (base === null) return -1;
  const faction = clamp((relation - 300) / 3, -100, 100);
  const level = clamp(2 * (playerLevel - 50), -100, 100);
  const quality = (400 - faction - level) / 400;
  if (mode === 'buy') {
    return trunc((base * (100 + quality * sellrate)) / 100);
  }
  return trunc((((base * (100 - quality * buyrate)) / 100) * (100 - discount)) / 100);
}

function containerBuyTotal(items) {
  return items
    .filter((entry) => entry.itemID !== 0)
    .reduce(
      (sum, entry) => sum + trunc((entry.cost * (100 - entry.discount)) / 100) * entry.qty,
      0,
    );
}

function selectedPrice({ type, unitPrice, containerItems }) {
  return type === 2 ? containerBuyTotal(containerItems) : unitPrice;
}

function adjustBuyNum({ shelfType, stackable, requested, shelfQty }) {
  const quantity = requested === 0 ? 1 : requested;
  if (shelfType === 1) return stackable ? Math.min(quantity, 99) : 1;
  return stackable ? Math.min(quantity, shelfQty) : 1;
}

function adjustSellNum({ requested, owned }) {
  const quantity = requested === 0 ? 1 : requested;
  return Math.min(quantity, owned);
}

function toU16(value) {
  return value & 0xffff;
}

function loadShelfRows(rows, merchantId, secondhand) {
  const limit = secondhand ? 10 : 60;
  const ordered = rows
    .filter((row) => row.MerchantID === merchantId)
    .sort((left, right) => left.GoodsID - right.GoodsID)
    .slice(0, limit);
  if (!secondhand) {
    return ordered.map((row, slot) => ({
      type: 1,
      slot,
      itemID: row.ItemID,
      ignoredGoodsFlag: row.flag,
      ignoredGoodsID: row.GoodsID,
      ignoredGoodsNum: row.num,
    }));
  }
  return ordered.map((row, slot) => ({
    type: 2,
    slot,
    itemID: row.ItemID,
    goodsID: row.GoodsID,
    quantity: row.num > 99 ? 99 : row.num < 0 ? toU16(row.num) : row.num,
    ignoredGoodsFlag: row.flag,
  }));
}

function randomStatGate({ category, slotMask }) {
  return category === 5 && (slotMask & 0x2000) === 0;
}

function itemStackable(item) {
  return (item.attribute & 8) !== 0;
}

function merchantGrant({
  shelfType,
  stackable,
  shelfQty,
  requested,
  category,
  slotMask,
}) {
  if (shelfType === 1) {
    return {
      code: 0,
      randomStat: randomStatGate({ category, slotMask }),
      remainingShelfQty: null,
    };
  }
  if (stackable && shelfQty < requested) {
    return {
      code: shelfQty + 100,
      randomStat: false,
      remainingShelfQty: shelfQty,
    };
  }
  if (stackable && shelfQty > requested) {
    return {
      code: 1,
      randomStat: false,
      remainingShelfQty: shelfQty - requested,
    };
  }
  return {
    code: 0,
    randomStat: false,
    remainingShelfQty: null,
  };
}

function buyLifecycle({
  shelfType,
  stackable,
  requested,
  shelfQty,
  unitPrice,
  balance,
  category = 1,
  slotMask = 0,
}) {
  const quantity = adjustBuyNum({ shelfType, stackable, requested, shelfQty });
  const total = quantity * unitPrice;
  if (total > balance) {
    return {
      status: 'insufficient-funds',
      errorHelper: '0x080d56a8',
      quantity,
      total,
      balance,
      shelfQty,
      ackBuy: null,
      selectionCleared: false,
    };
  }
  const grant = merchantGrant({
    shelfType,
    stackable,
    shelfQty,
    requested: quantity,
    category,
    slotMask,
  });
  if (grant.code > 99) {
    return {
      status: 'grant-error',
      code: grant.code,
      quantity,
      total,
      balance,
      shelfQty,
      ackBuy: null,
      selectionCleared: false,
    };
  }
  const nextShelfQty = shelfType === 1
    ? shelfQty
    : stackable && shelfQty > quantity
      ? shelfQty - quantity
      : null;
  return {
    status: 'ok',
    quantity,
    total,
    balance: balance - total,
    shelfQty: nextShelfQty,
    grantCode: grant.code,
    randomStat: grant.randomStat,
    ackBuy: 0,
    selectionCleared: true,
  };
}

function deletePlayerItemModel({ category, containerCount, found = true }) {
  if (!found) return { returnCode: -1, copiedContainers: 0 };
  const copiedContainers = category === 2 ? Math.min(10, containerCount) : 0;
  return {
    returnCode: 1 + copiedContainers,
    copiedContainers,
    containerCopyStride: 0x54,
    containerOutputOffset: 0x54,
  };
}

function sellLifecycle({
  requested,
  owned,
  unitPrice,
  bagTotal,
  deleteResult,
  merchantShelf,
}) {
  const quantity = adjustSellNum({ requested, owned });
  const moneyDelta = bagTotal + quantity * unitPrice;
  const moneyIncreaseCalled = moneyDelta !== 0;
  return {
    quantity,
    bagTotal,
    unitPrice,
    moneyDelta,
    moneyIncreaseCalled,
    deleteReturnChecked: false,
    deleteResult,
    merchantShelfBefore: merchantShelf,
    merchantShelfAfter: merchantShelf,
    merchantStockMutated: false,
    ackSell: 0,
    selectionCleared: true,
    selectorAfter: 0,
  };
}

const MONEY_RATES = Object.freeze([1_000_000, 10_000, 100, 1]);
const MONEY_OFFSETS = Object.freeze({
  type1: Object.freeze([0x4bc, 0x4c0, 0x4c4, 0x4c8]),
  type2: Object.freeze([0x834, 0x838, 0x83c, 0x840]),
  other: Object.freeze([0x84c, 0x850, 0x854, 0x858]),
});

function copperPlayerMoney(player, type) {
  const offsets = type === 1
    ? MONEY_OFFSETS.type1
    : type === 2
      ? MONEY_OFFSETS.type2
      : MONEY_OFFSETS.other;
  return offsets.reduce((sum, offset, index) => sum + player[offset] * MONEY_RATES[index], 0);
}

function rearrangePlayerMoney(copper) {
  const parts = [];
  let remaining = copper >>> 0;
  parts.push(Math.floor(remaining / 1_000_000));
  remaining %= 1_000_000;
  parts.push(Math.floor(remaining / 10_000));
  remaining %= 10_000;
  parts.push(Math.floor(remaining / 100));
  remaining %= 100;
  parts.push(remaining);
  return parts;
}

function increasePlayerMoney(current, amount) {
  const wrappedSum = (current + amount) >>> 0;
  let appliedAmount = amount;
  if (wrappedSum > 999_999_999) {
    appliedAmount = 999_999_999 - current;
  }
  const finalTotal = (current + appliedAmount) >>> 0;
  return {
    accepted: true,
    inputCurrent: current,
    inputAmount: amount,
    mathematicalSum: current + amount,
    wrappedSum,
    appliedAmount,
    finalTotal,
    capBypassed: wrappedSum <= 999_999_999 && current + amount > 999_999_999,
    sendPacket: true,
    opcode: '0x7a',
    reason: 1,
  };
}

function decreasePlayerMoney(current, amount) {
  if (current < amount) {
    return {
      accepted: false,
      total: current,
      appliedAmount: 0,
      sendPacket: false,
      opcode: null,
    };
  }
  return {
    accepted: true,
    total: (current - amount) >>> 0,
    appliedAmount: amount,
    sendPacket: true,
    opcode: '0x7b',
  };
}

const CLOSE_REASON_MESSAGES = Object.freeze([0x3d, 0x3d, 0x3a, 0x3b, 0x3d, 0x3d, 0x3d, 0x3d, 0x129]);

function closeReasonModel(reason) {
  const index = (reason - 2) >>> 0;
  const message = index <= 8 ? CLOSE_REASON_MESSAGES[index] : 0x3d;
  return {
    reason,
    tableIndex: index <= 8 ? index : null,
    message,
    clearsShopActiveFlag: true,
    clearsUi: true,
  };
}

function ackBuyModel(result) {
  if (result === 0) {
    return { result, message: 0x35, resourceCall: 0x41, argument: null, selectionCleared: false };
  }
  if (result === 1) return { result, message: 0x36, resourceCall: null, argument: null, selectionCleared: false };
  if (result === 2) return { result, message: 0x37, resourceCall: null, argument: null, selectionCleared: false };
  if (result > 100) {
    return {
      result,
      message: 0x38,
      resourceCall: null,
      argument: result - 100,
      selectionCleared: true,
    };
  }
  return { result, message: null, resourceCall: null, argument: null, selectionCleared: false };
}

function ackSellModel(result) {
  return {
    result,
    message: result === 0 ? 0x39 : null,
    selectionCleared: true,
    selectorAfter: 0,
    clearsUi: true,
  };
}

function endOfShopItemModel(flag) {
  return {
    clearsActiveFlag: true,
    flag,
    resourceCall: flag === 1 ? { args: [0, 0, 0, 0, 1, 0x27] } : null,
    message: flag === 4 ? 0x3a : flag === 5 ? 0x3b : flag === 2 ? 0x3d : null,
  };
}

function selectedShopItemModel(type, slot) {
  if (type < 1 || type > 5) {
    return { ok: false, selector: null, clearsUi: true, message: 0x4d };
  }
  return {
    ok: true,
    type,
    slot,
    selector: ((type & 0xff) << 8) | (slot & 0xff),
    clearsUi: false,
    message: null,
  };
}

function closeShopWireModel(reason) {
  return {
    copyBytes: 10,
    declaredBytes: 6,
    opcode: '0x7e',
    magic: '0xb38c',
    reasonOffset: 8,
    reason,
    writtenOffsets: [8],
    uninitializedStackOffsets: [0, 1, 2, 3, 4, 5, 6, 7],
  };
}

function addMerchantGoodsWireModel(record) {
  return {
    copyBytes: 0x30,
    declaredBytes: 0x2c,
    opcode: '0x7d',
    fieldOffsets: {
      index: 8,
      stackable: 9,
      itemID: 0x0c,
      icon: 0x10,
      name: 0x14,
      price: 0x2c,
    },
    readQuantityOffsets: [0x0a, 0x0b],
    quantityInitialized: false,
    uninitializedQuantity: [0x0a, 0x0b],
    record,
  };
}

function moneyPacketModel(kind, { actualAmount, balances, reason }) {
  return {
    kind,
    opcode: kind === 'increase' ? '0x7a' : '0x7b',
    payloadBytes: 0x20,
    declaredBytes: 0x1c,
    actualAmount,
    actualAmountOffset: 8,
    balances,
    balanceOffsets: [0x0c, 0x10, 0x14, 0x18],
    reason,
    reasonOffset: 0x1c,
    playerBalanceOffsets: [0x8c, 0x90, 0x94, 0x98],
    clientMessage: reason === 1 ? 0x34 : null,
  };
}

function selectedContainerItemModel(entry) {
  return {
    itemID: entry.itemID,
    quantity: entry.qty,
    discountedUnitPrice: trunc((entry.cost * (100 - entry.discount)) / 100),
    lineTotal: trunc((entry.cost * (100 - entry.discount)) / 100) * entry.qty,
  };
}

const priceVectors = [
  {
    input: { base: 1000, sellrate: 50, buyrate: 25, discount: 70, relation: 300, playerLevel: 50 },
    expected: { buy: 1500, sell: 225 },
  },
  {
    input: { base: 1000, sellrate: 50, buyrate: 25, discount: 70, relation: 0, playerLevel: 0 },
    expected: { buy: 1750, sell: 187 },
  },
  {
    input: { base: 1000, sellrate: 50, buyrate: 25, discount: 70, relation: 600, playerLevel: 100 },
    expected: { buy: 1250, sell: 262 },
  },
  {
    input: { base: 12345, sellrate: 33, buyrate: 37, discount: 80, relation: 300, playerLevel: 50 },
    expected: { buy: 16418, sell: 1555 },
  },
];
const priceVectorResults = priceVectors.map((vector) => ({
  input: vector.input,
  buy: calculatePrice({ ...vector.input, mode: 'buy' }),
  sell: calculatePrice({ ...vector.input, mode: 'sell' }),
  expected: vector.expected,
}));
for (const [index, result] of priceVectorResults.entries()) {
  assertEqual('pricing', `price_vector_${index}_buy`, result.buy, result.expected.buy);
  assertEqual('pricing', `price_vector_${index}_sell`, result.sell, result.expected.sell);
}
assertEqual('pricing', 'price_missing_itembase', calculatePrice({ base: null }), -1);
assertEqual(
  'pricing',
  'price_clamp_negative',
  calculatePrice({ base: 1000, sellrate: 50, buyrate: 25, discount: 0, relation: -1000, playerLevel: -100, mode: 'buy' }),
  1750,
);
assertEqual(
  'pricing',
  'price_clamp_positive',
  calculatePrice({ base: 1000, sellrate: 50, buyrate: 25, discount: 0, relation: 1000, playerLevel: 100, mode: 'buy' }),
  1250,
);

const containerExample = [
  { itemID: 1, qty: 2, cost: 1000, discount: 70 },
  { itemID: 0, qty: 9, cost: 1, discount: 0 },
  { itemID: 2, qty: 3, cost: 500, discount: 0 },
];
const containerLines = containerExample.map(selectedContainerItemModel);
assertDeepEqual(
  'pricing',
  'container_line_prices',
  containerLines,
  [
    { itemID: 1, quantity: 2, discountedUnitPrice: 300, lineTotal: 600 },
    { itemID: 0, quantity: 9, discountedUnitPrice: 1, lineTotal: 9 },
    { itemID: 2, quantity: 3, discountedUnitPrice: 500, lineTotal: 1500 },
  ],
);
assertEqual('pricing', 'container_total_ignores_zero_item', containerBuyTotal(containerExample), 2100);
assertEqual('pricing', 'selected_container_type2', selectedPrice({ type: 2, unitPrice: 999, containerItems: containerExample }), 2100);
assertEqual('pricing', 'selected_normal_type1', selectedPrice({ type: 1, unitPrice: 999, containerItems: containerExample }), 999);
assertEqual('pricing', 'container_rounds_each_unit_down', containerBuyTotal([{ itemID: 1, qty: 3, cost: 10, discount: 99 }]), 0);

assertEqual('quantity', 'buy_zero_becomes_one', adjustBuyNum({ shelfType: 1, stackable: true, requested: 0, shelfQty: 0 }), 1);
assertEqual('quantity', 'buy_normal_stackable_cap_99', adjustBuyNum({ shelfType: 1, stackable: true, requested: 120, shelfQty: 0 }), 99);
assertEqual('quantity', 'buy_normal_nonstackable_one', adjustBuyNum({ shelfType: 1, stackable: false, requested: 9, shelfQty: 0 }), 1);
assertEqual('quantity', 'buy_secondhand_stackable_shelf_cap', adjustBuyNum({ shelfType: 2, stackable: true, requested: 120, shelfQty: 4 }), 4);
assertEqual('quantity', 'buy_secondhand_nonstackable_one', adjustBuyNum({ shelfType: 2, stackable: false, requested: 9, shelfQty: 4 }), 1);
assertEqual('quantity', 'sell_zero_becomes_one', adjustSellNum({ requested: 0, owned: 4 }), 1);
assertEqual('quantity', 'sell_clamps_to_owned', adjustSellNum({ requested: 9, owned: 4 }), 4);

const merchant57NormalShelf = loadShelfRows(goodsRows, 57, false);
const merchant57SecondhandShelf = loadShelfRows(goodsRows, 57, true);
assertEqual('shelf', 'normal_merchant57_count', merchant57NormalShelf.length, 60);
assertEqual('shelf', 'normal_merchant57_first_item', merchant57NormalShelf[0].itemID, 10016);
assertEqual('shelf', 'normal_merchant57_last_item', merchant57NormalShelf.at(-1).itemID, 10812);
assertEqual('shelf', 'secondhand_merchant57_count', merchant57SecondhandShelf.length, 10);
const perturbedNormalShelf = loadShelfRows(
  merchant57Raw.map((row) => ({ ...row, flag: 999, num: -7, GoodsID: row.GoodsID + 10_000 })),
  57,
  false,
);
assertDeepEqual(
  'shelf',
  'normal_shelf_ignores_flag_num_and_goods_id',
  perturbedNormalShelf.map((entry) => entry.itemID),
  merchant57NormalShelf.map((entry) => entry.itemID),
);
const perturbedSecondhandFlag = loadShelfRows(
  merchant57Raw.map((row) => ({ ...row, flag: row.flag + 123 })),
  57,
  true,
);
assertDeepEqual(
  'shelf',
  'secondhand_shelf_ignores_goods_flag',
  perturbedSecondhandFlag.map((entry) => [entry.slot, entry.itemID, entry.goodsID, entry.quantity]),
  merchant57SecondhandShelf.map((entry) => [entry.slot, entry.itemID, entry.goodsID, entry.quantity]),
);
const syntheticShelfRows = [
  { GoodsID: 2, MerchantID: 1, ItemID: 200, flag: 55, num: 100 },
  { GoodsID: 1, MerchantID: 1, ItemID: 100, flag: 66, num: -1 },
];
const syntheticSecondhandShelf = loadShelfRows(syntheticShelfRows, 1, true);
assertDeepEqual(
  'shelf',
  'secondhand_quantity_clamp_and_negative_u16',
  syntheticSecondhandShelf.map((entry) => ({ goodsID: entry.goodsID, itemID: entry.itemID, quantity: entry.quantity })),
  [
    { goodsID: 1, itemID: 100, quantity: 65535 },
    { goodsID: 2, itemID: 200, quantity: 99 },
  ],
);
assertEqual('shelf', 'merchant58_normal_count', loadShelfRows(goodsRows, 58, false).length, 59);
assertEqual('shelf', 'normal_limit_60', loadShelfRows(
  Array.from({ length: 70 }, (_, index) => ({ GoodsID: 70 - index, MerchantID: 999, ItemID: 1000 + index, flag: 0, num: 1 })),
  999,
  false,
).length, 60);
assertEqual('shelf', 'secondhand_limit_10', loadShelfRows(
  Array.from({ length: 70 }, (_, index) => ({ GoodsID: 70 - index, MerchantID: 999, ItemID: 1000 + index, flag: 0, num: 1 })),
  999,
  true,
).length, 10);

assertEqual('randomstat', 'gate_category5_unslotted_true', randomStatGate({ category: 5, slotMask: 0 }), true);
assertEqual('randomstat', 'gate_category5_slot2000_false', randomStatGate({ category: 5, slotMask: 0x2000 }), false);
assertEqual('randomstat', 'gate_other_category_false', randomStatGate({ category: 1, slotMask: 0 }), false);
assertEqual('randomstat', 'item_flag8_stackable', itemStackable({ attribute: 8 }), true);
assertEqual('randomstat', 'item_non8_not_stackable', itemStackable({ attribute: 16 }), false);

const grantNormalRandom = merchantGrant({ shelfType: 1, stackable: false, shelfQty: 0, requested: 1, category: 5, slotMask: 0 });
assertDeepEqual(
  'lifecycle',
  'grant_normal_randomstat',
  grantNormalRandom,
  { code: 0, randomStat: true, remainingShelfQty: null },
);
const grantSecondhandShort = merchantGrant({ shelfType: 2, stackable: true, shelfQty: 2, requested: 5, category: 1, slotMask: 0 });
assertDeepEqual(
  'lifecycle',
  'grant_secondhand_short_code',
  grantSecondhandShort,
  { code: 102, randomStat: false, remainingShelfQty: 2 },
);
const grantSecondhandPartial = merchantGrant({ shelfType: 2, stackable: true, shelfQty: 5, requested: 2, category: 1, slotMask: 0 });
assertDeepEqual(
  'lifecycle',
  'grant_secondhand_partial_code',
  grantSecondhandPartial,
  { code: 1, randomStat: false, remainingShelfQty: 3 },
);
const grantSecondhandExact = merchantGrant({ shelfType: 2, stackable: true, shelfQty: 2, requested: 2, category: 1, slotMask: 0 });
assertDeepEqual(
  'lifecycle',
  'grant_secondhand_exact_code',
  grantSecondhandExact,
  { code: 0, randomStat: false, remainingShelfQty: null },
);

const normalBuy = buyLifecycle({
  shelfType: 1,
  stackable: true,
  requested: 0,
  shelfQty: 0,
  unitPrice: 1500,
  balance: 5000,
  category: 5,
  slotMask: 0,
});
assertDeepEqual(
  'lifecycle',
  'buy_normal_success',
  normalBuy,
  {
    status: 'ok',
    quantity: 1,
    total: 1500,
    balance: 3500,
    shelfQty: 0,
    grantCode: 0,
    randomStat: true,
    ackBuy: 0,
    selectionCleared: true,
  },
);
const secondhandStackableBuy = buyLifecycle({
  shelfType: 2,
  stackable: true,
  requested: 2,
  shelfQty: 5,
  unitPrice: 100,
  balance: 1000,
});
assertDeepEqual(
  'lifecycle',
  'buy_secondhand_stackable_success',
  secondhandStackableBuy,
  {
    status: 'ok',
    quantity: 2,
    total: 200,
    balance: 800,
    shelfQty: 3,
    grantCode: 1,
    randomStat: false,
    ackBuy: 0,
    selectionCleared: true,
  },
);
const secondhandExactBuy = buyLifecycle({
  shelfType: 2,
  stackable: true,
  requested: 2,
  shelfQty: 2,
  unitPrice: 100,
  balance: 1000,
});
assertEqual('lifecycle', 'buy_secondhand_exact_clears_shelf', secondhandExactBuy.shelfQty, null);
const secondhandNonStackableBuy = buyLifecycle({
  shelfType: 2,
  stackable: false,
  requested: 9,
  shelfQty: 1,
  unitPrice: 100,
  balance: 1000,
});
assertEqual('lifecycle', 'buy_secondhand_nonstackable_clears_shelf', secondhandNonStackableBuy.shelfQty, null);
assertEqual('lifecycle', 'buy_secondhand_nonstackable_qty_one', secondhandNonStackableBuy.quantity, 1);
const insufficientBuy = buyLifecycle({
  shelfType: 1,
  stackable: true,
  requested: 2,
  shelfQty: 0,
  unitPrice: 100,
  balance: 199,
});
assertDeepEqual(
  'lifecycle',
  'buy_insufficient_unchanged',
  insufficientBuy,
  {
    status: 'insufficient-funds',
    errorHelper: '0x080d56a8',
    quantity: 2,
    total: 200,
    balance: 199,
    shelfQty: 0,
    ackBuy: null,
    selectionCleared: false,
  },
);
const grantRaceBuy = buyLifecycle({
  shelfType: 2,
  stackable: true,
  requested: 5,
  shelfQty: 5,
  unitPrice: 100,
  balance: 1000,
});
assertEqual('lifecycle', 'buy_request_clamped_not_race', grantRaceBuy.quantity, 5);

const deleteNormal = deletePlayerItemModel({ category: 1, containerCount: 0 });
assertDeepEqual(
  'delete-item',
  'delete_normal_model',
  deleteNormal,
  {
    returnCode: 1,
    copiedContainers: 0,
    containerCopyStride: 0x54,
    containerOutputOffset: 0x54,
  },
);
const deleteContainer = deletePlayerItemModel({ category: 2, containerCount: 14 });
assertDeepEqual(
  'delete-item',
  'delete_container_model',
  deleteContainer,
  {
    returnCode: 11,
    copiedContainers: 10,
    containerCopyStride: 0x54,
    containerOutputOffset: 0x54,
  },
);
assertEqual('delete-item', 'delete_missing_model', deletePlayerItemModel({ category: 1, containerCount: 0, found: false }).returnCode, -1);

const sellSuccess = sellLifecycle({
  requested: 2,
  owned: 3,
  unitPrice: 225,
  bagTotal: 0,
  deleteResult: 1,
  merchantShelf: 5,
});
assertDeepEqual(
  'lifecycle',
  'sell_success_no_merchant_stock',
  sellSuccess,
  {
    quantity: 2,
    bagTotal: 0,
    unitPrice: 225,
    moneyDelta: 450,
    moneyIncreaseCalled: true,
    deleteReturnChecked: false,
    deleteResult: 1,
    merchantShelfBefore: 5,
    merchantShelfAfter: 5,
    merchantStockMutated: false,
    ackSell: 0,
    selectionCleared: true,
    selectorAfter: 0,
  },
);
const sellDeleteFailure = sellLifecycle({
  requested: 2,
  owned: 3,
  unitPrice: 225,
  bagTotal: 0,
  deleteResult: -1,
  merchantShelf: 5,
});
assertEqual('lifecycle', 'sell_pays_when_delete_fails', sellDeleteFailure.moneyDelta, 450);
assertEqual('lifecycle', 'sell_delete_failure_still_pays', sellDeleteFailure.moneyIncreaseCalled, true);
assertEqual('lifecycle', 'sell_delete_failure_not_checked', sellDeleteFailure.deleteReturnChecked, false);
assertEqual('lifecycle', 'sell_delete_failure_no_shelf_mutation', sellDeleteFailure.merchantStockMutated, false);
const sellContainerBag = sellLifecycle({
  requested: 0,
  owned: 1,
  unitPrice: 0,
  bagTotal: 2100,
  deleteResult: 1,
  merchantShelf: 5,
});
assertEqual('lifecycle', 'sell_zero_qty_becomes_one', sellContainerBag.quantity, 1);
assertEqual('lifecycle', 'sell_bag_total_added', sellContainerBag.moneyDelta, 2100);
const sellZeroDelta = sellLifecycle({
  requested: 1,
  owned: 1,
  unitPrice: 0,
  bagTotal: 0,
  deleteResult: -1,
  merchantShelf: 5,
});
assertEqual('lifecycle', 'sell_zero_delta_no_money_call', sellZeroDelta.moneyIncreaseCalled, false);

assertDeepEqual(
  'currency',
  'money_offsets_type1',
  MONEY_OFFSETS.type1,
  [0x4bc, 0x4c0, 0x4c4, 0x4c8],
);
assertDeepEqual(
  'currency',
  'money_offsets_type2',
  MONEY_OFFSETS.type2,
  [0x834, 0x838, 0x83c, 0x840],
);
assertDeepEqual(
  'currency',
  'money_offsets_other',
  MONEY_OFFSETS.other,
  [0x84c, 0x850, 0x854, 0x858],
);
assertDeepEqual('currency', 'money_rates', MONEY_RATES, [1_000_000, 10_000, 100, 1]);
assertEqual('currency', 'copper_type1', copperPlayerMoney({ 0x4bc: 2, 0x4c0: 3, 0x4c4: 4, 0x4c8: 5 }, 1), 2_030_405);
assertEqual('currency', 'copper_type2', copperPlayerMoney({ 0x834: 4, 0x838: 5, 0x83c: 6, 0x840: 7 }, 2), 4_050_607);
assertEqual('currency', 'copper_other', copperPlayerMoney({ 0x84c: 7, 0x850: 8, 0x854: 9, 0x858: 10 }, 9), 7_080_910);
assertDeepEqual('currency', 'rearrange_12345678', rearrangePlayerMoney(12_345_678), [12, 34, 56, 78]);
assertDeepEqual('currency', 'rearrange_zero', rearrangePlayerMoney(0), [0, 0, 0, 0]);
assertDeepEqual('currency', 'rearrange_999999999', rearrangePlayerMoney(999_999_999), [999, 99, 99, 99]);
assertEqual('currency', 'rearrange_reconstructs', rearrangePlayerMoney(12_345_678).reduce((sum, value, index) => sum + value * MONEY_RATES[index], 0), 12_345_678);
const increaseNormal = increasePlayerMoney(100, 50);
assertEqual('currency', 'increase_normal_total', increaseNormal.finalTotal, 150);
assertEqual('currency', 'increase_normal_applied', increaseNormal.appliedAmount, 50);
assertEqual('currency', 'increase_normal_no_cap_bypass', increaseNormal.capBypassed, false);
const increaseCapped = increasePlayerMoney(999_999_999, 1);
assertEqual('currency', 'increase_cap_total', increaseCapped.finalTotal, 999_999_999);
assertEqual('currency', 'increase_cap_applied', increaseCapped.appliedAmount, 0);
assertEqual('currency', 'increase_cap_bypassed_false', increaseCapped.capBypassed, false);
const increaseWrapped = increasePlayerMoney(999_999_999, 3_300_000_000);
assertEqual('currency', 'increase_wrap_sum', increaseWrapped.wrappedSum, 5_032_703);
assertEqual('currency', 'increase_wrap_total', increaseWrapped.finalTotal, 5_032_703);
assertEqual('currency', 'increase_wrap_applied_raw', increaseWrapped.appliedAmount, 3_300_000_000);
assertEqual('currency', 'increase_wrap_cap_bypassed', increaseWrapped.capBypassed, true);
assertEqual('currency', 'increase_wrap_math_over_cap', increaseWrapped.mathematicalSum, 4_299_999_999);
const decreaseInsufficient = decreasePlayerMoney(100, 200);
assertDeepEqual(
  'currency',
  'decrease_insufficient',
  decreaseInsufficient,
  { accepted: false, total: 100, appliedAmount: 0, sendPacket: false, opcode: null },
);
const decreaseOk = decreasePlayerMoney(100, 50);
assertDeepEqual(
  'currency',
  'decrease_success',
  decreaseOk,
  { accepted: true, total: 50, appliedAmount: 50, sendPacket: true, opcode: '0x7b' },
);

assertDeepEqual(
  'client-responses',
  'close_reason_messages',
  CLOSE_REASON_MESSAGES.map((value) => hex(value, 4)),
  ['0x003d', '0x003d', '0x003a', '0x003b', '0x003d', '0x003d', '0x003d', '0x003d', '0x0129'],
);
const closeReasonChecks = [
  [1, 0x3d, null],
  [2, 0x3d, 0],
  [3, 0x3d, 1],
  [4, 0x3a, 2],
  [5, 0x3b, 3],
  [6, 0x3d, 4],
  [9, 0x3d, 7],
  [10, 0x129, 8],
  [11, 0x3d, null],
  [255, 0x3d, null],
];
for (const [reason, message, index] of closeReasonChecks) {
  const modeled = closeReasonModel(reason);
  assertEqual('client-responses', `close_reason_${reason}_message`, modeled.message, message);
  assertEqual('client-responses', `close_reason_${reason}_index`, modeled.tableIndex, index);
}
assertEqual('client-responses', 'close_reason_clears_flag', closeReasonModel(4).clearsShopActiveFlag, true);
assertDeepEqual('client-responses', 'ack_buy_0', ackBuyModel(0), { result: 0, message: 0x35, resourceCall: 0x41, argument: null, selectionCleared: false });
assertDeepEqual('client-responses', 'ack_buy_1', ackBuyModel(1), { result: 1, message: 0x36, resourceCall: null, argument: null, selectionCleared: false });
assertDeepEqual('client-responses', 'ack_buy_2', ackBuyModel(2), { result: 2, message: 0x37, resourceCall: null, argument: null, selectionCleared: false });
assertDeepEqual('client-responses', 'ack_buy_gt100', ackBuyModel(103), { result: 103, message: 0x38, resourceCall: null, argument: 3, selectionCleared: true });
assertDeepEqual('client-responses', 'ack_buy_100_unhandled', ackBuyModel(100), { result: 100, message: null, resourceCall: null, argument: null, selectionCleared: false });
assertDeepEqual('client-responses', 'ack_sell_0', ackSellModel(0), { result: 0, message: 0x39, selectionCleared: true, selectorAfter: 0, clearsUi: true });
assertEqual('client-responses', 'ack_sell_nonzero_clears', ackSellModel(7).selectionCleared, true);
assertDeepEqual('client-responses', 'end_shop_flag1', endOfShopItemModel(1), { clearsActiveFlag: true, flag: 1, resourceCall: { args: [0, 0, 0, 0, 1, 0x27] }, message: null });
assertEqual('client-responses', 'end_shop_flag4', endOfShopItemModel(4).message, 0x3a);
assertEqual('client-responses', 'end_shop_flag5', endOfShopItemModel(5).message, 0x3b);
assertEqual('client-responses', 'end_shop_flag2', endOfShopItemModel(2).message, 0x3d);
assertEqual('client-responses', 'end_shop_unknown_flag', endOfShopItemModel(9).message, null);
assertDeepEqual('client-responses', 'selected_valid_type2_slot3', selectedShopItemModel(2, 3), { ok: true, type: 2, slot: 3, selector: 0x0203, clearsUi: false, message: null });
assertDeepEqual('client-responses', 'selected_invalid_type0', selectedShopItemModel(0, 3), { ok: false, selector: null, clearsUi: true, message: 0x4d });
assertDeepEqual('client-responses', 'selected_invalid_type6', selectedShopItemModel(6, 3), { ok: false, selector: null, clearsUi: true, message: 0x4d });

const closeWire = closeShopWireModel(4);
assertDeepEqual(
  'wire-defects',
  'close_shop_wire_residue',
  closeWire,
  {
    copyBytes: 10,
    declaredBytes: 6,
    opcode: '0x7e',
    magic: '0xb38c',
    reasonOffset: 8,
    reason: 4,
    writtenOffsets: [8],
    uninitializedStackOffsets: [0, 1, 2, 3, 4, 5, 6, 7],
  },
);
const addMerchantWire = addMerchantGoodsWireModel({ index: 1, itemID: 100, price: 500 });
assertDeepEqual(
  'wire-defects',
  'add_merchant_goods_uninitialized_qty',
  addMerchantWire,
  {
    copyBytes: 0x30,
    declaredBytes: 0x2c,
    opcode: '0x7d',
    fieldOffsets: {
      index: 8,
      stackable: 9,
      itemID: 0x0c,
      icon: 0x10,
      name: 0x14,
      price: 0x2c,
    },
    readQuantityOffsets: [0x0a, 0x0b],
    quantityInitialized: false,
    uninitializedQuantity: [0x0a, 0x0b],
    record: { index: 1, itemID: 100, price: 500 },
  },
);
const increasePacket = moneyPacketModel('increase', {
  actualAmount: 450,
  balances: [0, 0, 4, 50],
  reason: 1,
});
assertDeepEqual(
  'money-wire',
  'increase_money_packet_layout',
  increasePacket,
  {
    kind: 'increase',
    opcode: '0x7a',
    payloadBytes: 0x20,
    declaredBytes: 0x1c,
    actualAmount: 450,
    actualAmountOffset: 8,
    balances: [0, 0, 4, 50],
    balanceOffsets: [0x0c, 0x10, 0x14, 0x18],
    reason: 1,
    reasonOffset: 0x1c,
    playerBalanceOffsets: [0x8c, 0x90, 0x94, 0x98],
    clientMessage: 0x34,
  },
);
const decreasePacket = moneyPacketModel('decrease', {
  actualAmount: 1500,
  balances: [0, 0, 35, 0],
  reason: 1,
});
assertEqual('money-wire', 'decrease_money_opcode', decreasePacket.opcode, '0x7b');
assertEqual('money-wire', 'decrease_money_reason_message', decreasePacket.clientMessage, 0x34);

const item2CacheModel = {
  activeFlagOffset: 0xa36d,
  initialActiveFlag: 0,
  setActiveFlag: 1,
  uiResetCall: '0x52c880:1',
  clearBaseOffset: 0x5e20,
  clearDwords: 220,
  clearBytes: 880,
  cacheBaseOffset: 0x5e28,
  stride: 0x58,
  fieldOffsets: {
    itemID: 0,
    quantity: 4,
    byteAt: 0x0e,
    stackable: 0x0f,
    block16A: 0x12,
    block16B: 0x22,
  },
  packetOffsets: {
    itemID: 0x0c,
    quantity: 0x32,
    stackable: 0x31,
    byteAt: 0x54,
    block16A: 0x34,
    block16B: 0x44,
  },
};
assertEqual('client-state', 'item2_cache_clear_dwords', item2CacheModel.clearDwords, 220);
assertEqual('client-state', 'item2_cache_clear_bytes', item2CacheModel.clearBytes, 880);
assertEqual('client-state', 'item2_cache_base', item2CacheModel.cacheBaseOffset, 0x5e28);
assertEqual('client-state', 'item2_cache_stride', item2CacheModel.stride, 0x58);
assertEqual('client-state', 'shop_active_flag', item2CacheModel.activeFlagOffset, 0xa36d);
assertEqual('client-state', 'selector_offset', 0x9c70, 0x9c70);
assertEqual('client-state', 'change_stack_slot_offset', 8, 8);
assertEqual('client-state', 'change_stack_quantity_offset', 0x0a, 0x0a);

const assertionSummary = {
  total: assertionList.length,
  passed: assertionList.filter((entry) => entry.passed).length,
  failed: assertionList.filter((entry) => !entry.passed).length,
  failedIds: assertionList.filter((entry) => !entry.passed).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (assertionSummary.total < 500 || assertionSummary.total > 800) {
  throw new Error(`assertion count out of target range: ${assertionSummary.total}`);
}

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  proposalOnly: true,
  originalAssetsModified: false,
  productCodeModified: false,
  sharedIndexModified: false,
  gitOrGithubModified: false,
  networkUsed: false,
  clientStarted: false,
  serverStarted: false,
  databaseStarted: false,
  outputs: [
    'gayax-web/scripts/verify-shop-economy-contract.mjs',
    'gayax-web/output/reverse-e113-shop-economy/schema.json',
    'gayax-web/output/reverse-e113-shop-economy/contract.json',
    'gayax-web/output/reverse-e113-shop-economy/evidence.json',
    'gayax-web/output/reverse-e113-shop-economy/residuals.json',
    'gayax-web/output/reverse-e113-shop-economy/manifest.json',
  ],
};

const scope = {
  included: [
    'Goods/Item FRM+MYD 全量解析与 content 逐字段交叉核验',
    'zoned 商店价格、货架、买卖、结束、库存、货币 34 个函数 span 与调用边',
    '客户端 0x0045c380..0x0045fa3e 分派表、商店 opcode case、5 个 helper span',
    '价格、购物车、数量钳制、买卖生命周期、铜币、关闭原因与响应映射确定性模型',
  ],
  excluded: [
    'Merchant 表真实行与真实 sellrate/buyrate/flag 数值回放',
    '真实 MySQL 连接、事务、并发、重连、退款与故障注入',
    '原版客户端/服务端进程执行、抓包与界面截图',
    'Web/新游戏产品接线与版本发布',
  ],
  staticOnly: true,
  runtimeClaim: false,
  proposalOnly: true,
};

const merchantStructure = {
  table: 'Merchant',
  tablePointer: '0x083fd68c',
  strideBytes: 0x508,
  indexScale: 'idx * 161 * 8',
  offsets: {
    merchantId: 0x00,
    sellrate: 0x04,
    buyrate: 0x08,
    flag: 0x0c,
    sold: 0x10,
    bought: 0x14,
    activeVisitors: 0x18,
    normalCount: 0x1c,
    secondhandCount: 0x20,
    normalShelf: 0x24,
    secondhandShelf: 0x204,
    welcome: 0x4fc,
    nonwelcome: 0x500,
    bye: 0x504,
  },
  normalShelf: {
    slotCount: 60,
    slotStride: 8,
    storedFields: { itemIdOffset: 0 },
    ignoredGoodsFields: ['flag', 'num', 'GoodsID'],
    inventoryCap: null,
  },
  secondhandShelf: {
    slotCount: 10,
    slotStride: 76,
    offsets: {
      candidate0: 0x00,
      candidate4: 0x04,
      itemId: 0x08,
      goodsId: 0x0c,
      quantity: 0x10,
      cleared: 0x12,
      reservationBlock: 0x14,
      reservationSize: 0x20,
      reservedBuyerSpawnId: 0x16,
      name: 0x34,
      nameBytes: 24,
    },
    quantityRules: {
      greaterThan99: 99,
      negative: 'u16 wrap',
      goodsFlag: 'ignored',
    },
  },
  saveStub: {
    symbol: 'save_merchant_goods2nd',
    bytes: 31,
    stackAllocation: 0x2038,
    returns: 0,
    callers: 4,
  },
};

const databaseEvidence = {
  goods: {
    definition: {
      frmVersion: goodsTable.frmVersion,
      mysqlVersionId: goodsTable.mysqlVersionId,
      ioSize: goodsTable.ioSize,
      recordLength: goodsTable.recordLength,
      columns: goodsTable.columns.map((column) => ({
        name: column.name,
        dataOffset: column.dataOffset,
        recordWidth: column.recordWidth,
        type: column.type,
      })),
    },
    rows: goodsRows.length,
    uniqueGoodsIds: goodsIdSet.size,
    minGoodsId: Math.min(...goodsIdSet),
    maxGoodsId: Math.max(...goodsIdSet),
    merchants: goodsMerchantCounts.length,
    minMerchantId: goodsMerchantCounts[0][0],
    maxMerchantId: goodsMerchantCounts.at(-1)[0],
    uniqueItemIds: new Set(goodsRows.map((row) => row.ItemID)).size,
    flags: objectFromEntries(countBy(goodsRows, (row) => row.flag)),
    quantities: objectFromEntries(countBy(goodsRows, (row) => row.num)),
    checksum: goodsChecksum,
    topMerchants: goodsTopMerchants,
    examples: {
      merchant57: {
        rawCount: merchant57Raw.length,
        rawFirst: { GoodsID: merchant57Raw[0].GoodsID, ItemID: merchant57Raw[0].ItemID },
        rawLast: { GoodsID: merchant57Raw.at(-1).GoodsID, ItemID: merchant57Raw.at(-1).ItemID },
        queryFirst: { GoodsID: merchant57Sorted[0].GoodsID, ItemID: merchant57Sorted[0].ItemID },
        queryLast: { GoodsID: merchant57Sorted.at(-1).GoodsID, ItemID: merchant57Sorted.at(-1).ItemID },
      },
      merchant82Count: goodsRows.filter((row) => row.MerchantID === 82).length,
    },
  },
  item: {
    definition: {
      frmVersion: itemTable.frmVersion,
      mysqlVersionId: itemTable.mysqlVersionId,
      ioSize: itemTable.ioSize,
      recordLength: itemTable.recordLength,
      columnCount: itemTable.columns.length,
    },
    rows: itemRows.length,
    uniqueItemIds: itemById.size,
    minItemId: Math.min(...itemIds),
    maxItemId: Math.max(...itemIds),
    itemIdSum: itemIds.reduce((sum, value) => sum + value, 0),
    minCost: Math.min(...itemCosts),
    maxCost: Math.max(...itemCosts),
    costSum: itemCosts.reduce((sum, value) => sum + value, 0),
    zeroCostRows: itemRows.filter((row) => row.cost === 0).length,
    costReductionCounts: reductionCounts,
    costReductionSum: itemRows.reduce((sum, row) => sum + row.cost_reduction, 0),
    categoryCounts: objectFromEntries(countBy(itemRows, (row) => row.category)),
    attributeBitCounts,
    category5Count: category5Rows.length,
    category5NeverHasSlot2000: category5Rows.every((row) => (row.slot & 0x2000) === 0),
    stackableAttribute8Count: itemRows.filter((row) => (row.attribute & 8) !== 0).length,
    spot20765: {
      cost: itemById.get(20765).cost,
      costReduction: itemById.get(20765).cost_reduction,
      category: itemById.get(20765).category,
      slot: itemById.get(20765).slot,
      attribute: itemById.get(20765).attribute,
    },
  },
  crossCheck: {
    goodsToItemMissing: missingGoodsItems.length,
    contentGoodsCount: content.goods.length,
    contentGoodsMismatches,
    contentItemsCount: content.itemDefinitions.length,
    contentItemCostMismatches,
    contentItemReductionMismatches,
  },
};

const pricingEvidence = {
  formula: {
    spawnRelation: 'R = spawnfaction_vs_spawnfaction(playerSpawn, merchantSpawn)',
    faction: 'F = clamp((R - 300) / 3, -100, 100)',
    level: 'L = clamp(2 * (playerLevel - 50), -100, 100)',
    quality: 'Q = (400 - F - L) / 400',
    buy: 'trunc(ItemBase.cost * (100 + Q * Merchant.sellrate) / 100)',
    sell: 'trunc((ItemBase.cost * (100 - Q * Merchant.buyrate) / 100) * (100 - Item.cost_reduction) / 100)',
    rounding: 'x87 truncate toward zero',
    nullItemBase: -1,
  },
  vectors: priceVectorResults,
  container: {
    ignoredItemID: 0,
    perLine: 'trunc(cost * (100 - discount) / 100) * qty',
    selectedType2: 'sum of 10 container slots',
    selectedOther: 'unit price from item shelf slot',
    exampleLines: containerLines,
    exampleTotal: containerBuyTotal(containerExample),
    nullFindItemBaseGuard: false,
  },
};

const lifecycleEvidence = {
  quantity: {
    buy: {
      zero: 1,
      normalStackableCap: 99,
      normalNonStackable: 1,
      secondhandStackableCap: 'min(requested, shelf.qty)',
      secondhandNonStackable: 1,
    },
    sell: {
      zero: 1,
      cap: 'player owned quantity',
    },
  },
  grant: {
    normal: 'construct item instance; randomstat only category==5 && (slotMask & 0x2000)==0',
    secondhandStackable: 'Item.attribute & 8',
    shortStackCode: 'shelf.qty + 100',
    partialStackCode: 1,
    exactOrNonStackableCode: 0,
    errorThresholdServer: '>99',
  },
  buy: {
    steps: [
      'validate selection',
      'calculate_price_selected',
      'adjust_buy_num',
      'copper_playermoney type1 balance check',
      'get_itemins_from_merchant',
      'decrease_player_money',
      'clear selection and AckBuy',
    ],
    insufficientErrorHelper: '0x080d56a8',
    normalShelfMutation: false,
    secondhandStackableMutation: 'decrement until exact depletion',
    secondhandNonStackableMutation: 'delete shelf slot',
    models: {
      normalBuy,
      secondhandStackableBuy,
      secondhandExactBuy,
      secondhandNonStackableBuy,
      insufficientBuy,
    },
  },
  sell: {
    steps: [
      'calculate_price_selected',
      'adjust_sell_num',
      'delete_player_item',
      'ignore delete return value',
      'increase_player_money when bagTotal + qty*unitPrice != 0',
      'clear selection and AckSell',
    ],
    secondhandShelfWrite: false,
    deleteFailureStillPays: true,
    models: {
      sellSuccess,
      sellDeleteFailure,
      sellContainerBag,
      sellZeroDelta,
    },
  },
  deletePlayerItem: {
    containerCategory: 2,
    containerSlotsMax: 10,
    entryBytes: 84,
    outputOffset: 0x54,
    returnCode: '1 + copiedContainers',
    earlyFailure: -1,
    uncheckedFindItemBaseInContainerBranch: true,
  },
  merchantLifecycle: {
    beginShop: {
      normalPackets: 'send_ShopItem type1, qty 0, normal count +0x1c',
      secondhandPackets: 'send_ShopItem type2 with slot qty',
      end: 'EndOfShopItem',
      counters: ['merchant+0x18++', 'global 0x2e9a u16++', 'spawn+0x184=2', 'player+0x188=2'],
    },
    endShop: {
      clearsSelectionAndReservation: true,
      decrementsActiveVisitors: true,
      secondhandAtZero: ['rearrange_merchant_goods', 'save_merchant_goods2nd'],
      clearsTradeFlags: true,
      saveRequests: ['request_save_player_basic', 'request_save_player_item'],
    },
    terminateShopping: 'called by cancel_trade_etc when player+0x188==2; ends shop',
  },
};

const currencyEvidence = {
  offsets: MONEY_OFFSETS,
  rates: MONEY_RATES,
  cap: 999_999_999,
  rearrangeExample: rearrangePlayerMoney(12_345_678),
  increaseNormal,
  increaseCapped,
  increaseWrapped,
  decreaseInsufficient,
  decreaseOk,
  wire: {
    increase: increasePacket,
    decrease: decreasePacket,
  },
};

const clientProtocolEvidence = {
  dispatcher: {
    start: hex(CLIENT_DISPATCH.start),
    end: hex(CLIENT_DISPATCH.end),
    bytes: dispatcherBytes.length,
    sha256: dispatcherSha,
    defaultTarget: hex(CLIENT_DISPATCH.defaultTarget),
    defaultEpilogue: defaultSpan,
    low: {
      opcodeRange: [opcodeHex(CLIENT_DISPATCH.low.opcodeStart), opcodeHex(CLIENT_DISPATCH.low.opcodeEnd)],
      indexBytes: lowDispatch.config.indexBytes,
      targetCount: lowDispatch.config.targetCount,
      defaultIndex: lowDispatch.config.defaultIndex,
      entryCount: lowDispatch.entries.length,
      nonDefaultCount: lowDispatch.nonDefaultCount,
      uniqueNonDefaultTargets: lowDispatch.uniqueNonDefaultTargets.length,
      uniqueTargetsWithDefault: lowDispatch.combinedUniqueTargets.length,
      indexSha256: CLIENT_DISPATCH.low.indexSha,
      targetsSha256: CLIENT_DISPATCH.low.targetSha,
    },
    high: {
      opcodeRange: [opcodeHex(CLIENT_DISPATCH.high.opcodeStart), opcodeHex(CLIENT_DISPATCH.high.opcodeEnd)],
      indexBytes: highDispatch.config.indexBytes,
      targetCount: highDispatch.config.targetCount,
      defaultIndex: highDispatch.config.defaultIndex,
      entryCount: highDispatch.entries.length,
      nonDefaultCount: highDispatch.nonDefaultCount,
      uniqueNonDefaultTargets: highDispatch.uniqueNonDefaultTargets.length,
      uniqueTargetsWithDefault: highDispatch.combinedUniqueTargets.length,
      indexSha256: CLIENT_DISPATCH.high.indexSha,
      targetsSha256: CLIENT_DISPATCH.high.targetSha,
    },
    combinedOpcodeCount: dispatchByOpcode.size,
    nonDefaultOpcodeCount: [...dispatchByOpcode.values()].filter((entry) => !entry.isDefault).length,
    uniqueNonDefaultTargets: allUniqueNonDefaultTargets.length,
    closeReasonTargets: closeReasonTargets.map((value) => hex(value)),
  },
  cases: clientCaseEvidence,
  helpers: clientHelperEvidence,
  responses: {
    ackBuy: [0, 1, 2, 100, 103].map(ackBuyModel),
    ackSell: [0, 7].map(ackSellModel),
    closeReasons: closeReasonChecks.map(([reason]) => closeReasonModel(reason)),
    endOfShopItem: [1, 2, 4, 5, 9].map(endOfShopItemModel),
    selectedShopItem: [
      selectedShopItemModel(1, 0),
      selectedShopItemModel(2, 3),
      selectedShopItemModel(5, 9),
      selectedShopItemModel(0, 3),
      selectedShopItemModel(6, 3),
    ],
  },
  state: item2CacheModel,
};

const protocolDefects = {
  saveMerchantGoods2ndEmptyStub: true,
  sellDoesNotPopulateSecondhandShelf: true,
  sellIgnoresDeleteReturnAndFailure: true,
  containerBranchFindItemBaseNullUnchecked: true,
  addMerchantGoodsQuantityOffsetsUninitialized: addMerchantWire.uninitializedQuantity,
  clientAddMerchantGoodsReadsQuantityOffsets: addMerchantWire.readQuantityOffsets,
  opcode0x44NoCase: {
    target: '0x0045fa32',
    defaultEpilogue: true,
    serverProducers: ['DoShopGoods', 'send_ShopGoods'],
    serverProducerCallers: 0,
    staticReachability: 'dead-cluster',
  },
  doCloseShopStackResidueOffsets: closeWire.uninitializedStackOffsets,
  moneyIncreaseUnsignedWrapBypass: increaseWrapped,
  serverGrantCode100VsClientThreshold: {
    serverRejects: 'code > 99',
    clientClearsOn: 'result > 100',
    result100ClientBehavior: ackBuyModel(100),
  },
};

const findings = [
  {
    id: 'E113-F01',
    summary: 'Goods 2,783 行/119 MerchantID 与 Item 11,761 行全量解析成功；Goods→Item 缺失 0，gayax-content 的 goods 与 Item cost/cost_reduction 全量一致。',
  },
  {
    id: 'E113-F02',
    summary: '买入/卖出价由 R、等级、Merchant.sellrate/buyrate、Item.cost_reduction 与 x87 向零截断确定；find_itembase 为空返回 -1。',
  },
  {
    id: 'E113-F03',
    summary: 'type=2 选中总价遍历 10 个容器槽，跳过 ItemID=0，逐单位截断折扣后乘数量；该分支不判 find_itembase 空值。',
  },
  {
    id: 'E113-F04',
    summary: 'Merchant stride 0x508；普通货架 60×8B 只取 ItemID，忽略 Goods.flag/num/GoodsID；二手货架 10×76B 读取 ItemID/GoodsID/num，仍忽略 Goods.flag。',
  },
  {
    id: 'E113-F05',
    summary: '买入数量 0→1；普通堆叠上限 99，二手堆叠受货架数量钳制；randomstat 门为 category=5 且 slot 未置 0x2000。',
  },
  {
    id: 'E113-F06',
    summary: '买入按余额检查→发放→扣款→AckBuy；普通货架不扣库存，二手堆叠扣减、非堆叠删槽；代码 100 在服务端被视为错误但在客户端仅 >100 才清选择。',
  },
  {
    id: 'E113-F07',
    summary: 'DoUpSellItem 不写二手货架、不调用库存公告，且 delete_player_item 返回 -1 时仍按 bagTotal+qty*unitPrice 加钱并 AckSell。',
  },
  {
    id: 'E113-F08',
    summary: 'save_merchant_goods2nd 是 31B 分配后返回 0 的空桩；increase_merchant_stock_announce 与 send_ShopGoods 无 caller/pointer，DoShopGoods 仅由不可达 send_ShopGoods 调用。',
  },
  {
    id: 'E113-F09',
    summary: '货币四档为 1,000,000/10,000/100/1；上限 999,999,999 使用 u32 加法后再比较，溢出会绕过封顶并写回回绕余额。',
  },
  {
    id: 'E113-F10',
    summary: 'DoAddMerchantGoods 宣告 0x2c 字节但未初始化客户端读取的 +0x0a/+0x0b 数量；DoCloseShop 只写 +8 reason，前 8 字节保留栈内容。',
  },
  {
    id: 'E113-F11',
    summary: '客户端分派表含 406 个 opcode、254 个非默认目标；0x44 落默认无 case，商店相关 0x45..0x48/0x7a..0x7e/0x8b/0xf9/0x124 目标与 span 哈希均闭合。',
  },
  {
    id: 'E113-F12',
    summary: '关闭原因 2..10 映射 9 项消息表，4→0x3a、5→0x3b、10→0x129，其余越界→0x3d；AckBuy/AckSell 按结果码提示并清选择。',
  },
  {
    id: 'E113-F13',
    summary: 'ShopItem2 首次清 220 dwords、置 player+0xa36d=1，再按 0x5e28+0x58*slot 缓存；Money 0x7a/0x7b 写四档余额及 reason，reason=1 显示消息 0x34。',
  },
  {
    id: 'E113-F14',
    summary: '静态闭环具备 B-partial 条件，但 Merchant 数据、真实 DB/并发、空桩/缺陷修复及 Web 消费仍开放；建议 RR-14-U04 由 D-open 提案为 B-partial。',
  },
];

const residuals = [
  {
    id: 'E113-R01',
    grade: 'B',
    title: 'Merchant 数据缺失',
    detail: '现有导入仅有 Goods 2,783 行，Merchant 行缺失，无法对真实 sellrate/buyrate/flag/sold/bought 做数值回放。',
    closureCondition: '恢复真实 Merchant 表或隔离库 row fixture，并重放典型商店价格、二手限额与欢迎语。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R02',
    grade: 'C',
    title: '无数据库与并发运行验证',
    detail: '未连接 MySQL，未执行交易、并发抢购、重连、退款、库存持久化或失败注入。',
    closureCondition: '隔离 zoned+MySQL 运行双客户端并发买卖、断线重连、库存竞争和 SQL 故障矩阵。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R03',
    grade: 'B',
    title: '二手库存持久化空桩',
    detail: 'save_merchant_goods2nd 分配 0x2038B 栈后直接返回 0，四个 caller 均无实际保存动作。',
    closureCondition: '补齐或明确移除持久化合同，并验证 reload/重启后的 10 槽二手库存。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R04',
    grade: 'B',
    title: '卖出不入二手货架且忽略删除失败',
    detail: 'DoUpSellItem 不写 merchant shelf，不调用库存增加，且 delete_player_item 返回 -1 时仍执行加钱。',
    closureCondition: '正向实现必须以负向回归固定该缺陷，禁止静默复制刷钱路径；真实原版行为需运行抓包确认。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R05',
    grade: 'B',
    title: '容器分支 find_itembase 未判空',
    detail: 'delete_player_item 在 category=2 容器分支读取 ItemBase 字段前未检查 find_itembase 结果。',
    closureCondition: '构造缺失 ItemID 的容器物品夹具并观察崩溃/错误处理，再决定兼容或防护策略。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R06',
    grade: 'B',
    title: 'DoAddMerchantGoods 数量字节未初始化',
    detail: '发送器写 +0x08/+0x09/+0x0c/+0x10/+0x14/+0x2c，但客户端读取 u16 +0x0a/+0x0b；该区保留栈内容。',
    closureCondition: '在可控栈污染下捕获原始 0x7d 包，确认数量字节与客户端显示/容量校验后果。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R07',
    grade: 'B',
    title: '0x0044 商店广播链不可达',
    detail: '客户端 0x44 是默认无 case；服务端 DoShopGoods 只被 send_ShopGoods 调用，而 send_ShopGoods 无 caller/pointer。',
    closureCondition: '全量运行扫描确认无间接注入后，在正向实现中保留不可达边界并提供显式回归。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R08',
    grade: 'D',
    title: 'Web/新游戏尚未消费 E113 合同',
    detail: '当前 Web 商店仍是原价买入、25% 卖出与临时货架规则，本轮未修改产品代码。',
    closureCondition: '在正向任务中接入 E113 价格、货架、数量、货币与响应合同并绑定版本号与回归。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R09',
    grade: 'B',
    title: 'DoCloseShop 低 8 字节栈残留',
    detail: 'DoCloseShop 复制 10B 并宣告 6B，但仅写 payload+8 的 reason，payload+0..7 来自调用栈残留。',
    closureCondition: '用不同栈历史调用四个 caller 并抓包，核对低 8B 是否影响客户端或只用于 header。',
    routes: ['RR-14-U04'],
  },
  {
    id: 'E113-R10',
    grade: 'B',
    title: 'increase_player_money 32-bit 溢出绕过上限',
    detail: '金额与余额使用 u32 相加后再比较 999,999,999；溢出回绕时不会触发封顶，并以回绕值写回。',
    closureCondition: '隔离运行注入大额/接近 u32 上限的加钱参数，确认数据库、四档余额与客户端显示后果。',
    routes: ['RR-14-U04'],
  },
];

const statusProposals = [
  {
    routeId: 'RR-14-U04',
    moduleId: 'RR-14',
    currentStatus: 'D-open',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale: '客户端/服务端/数据库静态合同、公式、生命周期、分派表与 10 条残余已闭合；Merchant 数据、运行态事务/并发与 Web 消费仍开放。',
    residualIds: residuals.map((entry) => entry.id),
  },
];

const targetAcceptance = [
  { id: 'E113-TA01', grade: 'B', requirement: '实现买入/卖出价格公式、F/L 钳制、x87 向零截断、find_itembase 空值 -1，并通过 4 组数值向量。', residualIds: ['R01'] },
  { id: 'E113-TA02', grade: 'B', requirement: '以 Goods/Item FRM+MYD 与 content 三方对账，保留 2,783/119 与 11,761 行全量 census。', residualIds: [] },
  { id: 'E113-TA03', grade: 'B', requirement: '选中 type2 时按 10 容器槽跳过 ItemID=0、逐单位截断折扣，并记录 find_itembase 未判空分支。', residualIds: ['R05'] },
  { id: 'E113-TA04', grade: 'B', requirement: '货架按 GoodsID 升序 limit 60/10 加载；普通忽略 Goods.flag/num/GoodsID，二手读取 num/GoodsID 且忽略 flag。', residualIds: ['R01'] },
  { id: 'E113-TA05', grade: 'B', requirement: '数量 0→1、普通堆叠 99/二手堆叠钳制、randomstat 门与 stackable attribute&8 均按静态合同实现。', residualIds: ['R02'] },
  { id: 'E113-TA06', grade: 'B', requirement: '买入完成余额检查、发放、扣款、库存更新及 AckBuy；二手堆叠递减、非堆叠删槽，普通货架不扣库存。', residualIds: ['R01', 'R02'] },
  { id: 'E113-TA07', grade: 'B', requirement: '卖出保留不入二手货架与忽略 delete 返回的缺陷回归；正向安全路径如需防护必须显式标记并记录差异。', residualIds: ['R03', 'R04'] },
  { id: 'E113-TA08', grade: 'B', requirement: '货币四档、999,999,999 上限、32-bit 回绕及 decrease 余额不足零变更以确定性模型与运行夹具覆盖。', residualIds: ['R02', 'R10'] },
  { id: 'E113-TA09', grade: 'B', requirement: '客户端 406-opcode/254-target 分派、商店 case、close reason、AckBuy/AckSell、ShopItem2 缓存与货币包布局全部对齐。', residualIds: ['R06', 'R07', 'R09'] },
  { id: 'E113-TA10', grade: 'C', requirement: '真实 MySQL/双客户端并发、空桩持久化、未初始化 wire 字节与 Web 商店接线全部有运行验收和版本映射。', residualIds: ['R01', 'R02', 'R03', 'R06', 'R07', 'R08', 'R09', 'R10'] },
];

const implementationRequirements = [
  { id: 'E113-IR01', requirement: '按 calculate_price 的 R/F/L/Q 合同实现买卖公式，x87 向零截断，不使用四舍五入。' },
  { id: 'E113-IR02', requirement: 'type=2 选中总价遍历 10 容器槽，跳过 ItemID=0，逐单位计算折扣并求和；显式处理缺失 ItemBase。' },
  { id: 'E113-IR03', requirement: 'Merchant stride 0x508 与 60×8B/10×76B 货架布局保持结构对齐，读取顺序固定为 GoodsID 升序。' },
  { id: 'E113-IR04', requirement: '普通货架忽略 Goods.flag/num/GoodsID，二手忽略 Goods.flag；二手 num>99 截 99、负值按 u16 包装。' },
  { id: 'E113-IR05', requirement: 'buy 数量 0→1、普通堆叠 99、二手堆叠 min(requested,shelfQty)、非堆叠 1。' },
  { id: 'E113-IR06', requirement: 'randomstat 仅对 category=5 且 slot&0x2000==0 的物品触发；stackable 使用 attribute&8。' },
  { id: 'E113-IR07', requirement: '买入流程按余额检查→发放→库存变更→扣钱→AckBuy 排序，余额不足调用 0x080d56a8 等价错误。' },
  { id: 'E113-IR08', requirement: '卖出流程保留 delete_player_item 返回值未检查的负向回归，且不得把卖出误接到二手货架。' },
  { id: 'E113-IR09', requirement: '货币使用 +0x4bc/+0x834/+0x84c 三组四档 offset、1,000,000/10,000/100/1 倍率，并记录 u32 回绕缺陷。' },
  { id: 'E113-IR10', requirement: '0x7a/0x7b/0x7d/0x7e 包布局、未初始化 quantity/stack residue 与 100/101 阈值差异必须有负向回归。' },
  { id: 'E113-IR11', requirement: '客户端 byte-index 双层分派表、默认 0x45fa32 epilogue、close reason 9 项表与商店 13 个关键 case 必须保持 parity。' },
  { id: 'E113-IR12', requirement: 'AckBuy/AckSell/EndOfShopItem/SelectedShopItem/ShopItem2 缓存/货币四档回写全部映射到可观察状态与版本。' },
];

const contracts = {
  schema: 'gayax-e113-shop-economy-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'shop-economy-static-contract',
  evidenceId: ROUND.evidenceId,
  chain: ROUND.chain,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: {
    primary: ROUND.primaryRoutes,
    related: [],
  },
  status: ROUND.status,
  scope,
  database: databaseEvidence,
  pricing: pricingEvidence,
  merchant: merchantStructure,
  lifecycle: lifecycleEvidence,
  currency: currencyEvidence,
  clientProtocol: {
    dispatcher: clientProtocolEvidence.dispatcher,
    caseNames: clientProtocolEvidence.cases.map((entry) => ({
      opcode: entry.opcode,
      name: entry.name,
      start: entry.start,
      end: entry.end,
      bytes: entry.bytes,
      sha256: entry.sha256,
    })),
    helpers: clientProtocolEvidence.helpers.map((entry) => ({
      id: entry.id,
      start: entry.start,
      end: entry.end,
      bytes: entry.bytes,
      sha256: entry.sha256,
    })),
    responseMappings: clientProtocolEvidence.responses,
    state: item2CacheModel,
    packetLayouts: {
      closeShop: closeWire,
      addMerchantGoods: addMerchantWire,
      increaseMoney: increasePacket,
      decreaseMoney: decreasePacket,
    },
  },
  protocolDefects,
  readonlyBoundary,
};

const residualsPayload = {
  schema: 'gayax-e113-shop-economy-residuals-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  chain: ROUND.chain,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  route: ROUND.primaryRoutes[0],
  status: ROUND.status,
  proposalOnly: true,
  residuals,
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'gayax-e113-shop-economy-schema-v1',
  title: 'Gayax E113 shop, discount, inventory and currency static contract evidence',
  type: 'object',
  additionalProperties: false,
  required: [
    'schema',
    'schemaVersion',
    'evidenceId',
    'issue',
    'round',
    'routes',
    'status',
    'scope',
    'evidenceLayers',
    'inputs',
    'dependencies',
    'scriptManifest',
    'binaryStructure',
    'serverSymbols',
    'serverCallEdges',
    'serverByteAnchors',
    'serverStrings',
    'pointerReferences',
    'clientEvidence',
    'database',
    'pricing',
    'lifecycle',
    'currency',
    'protocolDefects',
    'deterministicModels',
    'contractManifest',
    'residualsManifest',
    'schemaManifest',
    'findings',
    'residuals',
    'statusProposals',
    'targetAcceptance',
    'implementationRequirements',
    'readonlyBoundary',
    'assertions',
    'summary',
  ],
  properties: {
    schema: { const: 'gayax-e113-shop-economy-evidence-v1' },
    schemaVersion: { const: 1 },
    evidenceId: { const: 'E113' },
    issue: { const: '#60' },
    round: {
      type: 'object',
      additionalProperties: false,
      required: [
        'date',
        'index',
        'evidenceId',
        'chain',
        'issue',
        'routeKey',
        'primaryRoutes',
        'relatedRoutes',
        'status',
      ],
    },
    routes: {
      type: 'object',
      required: ['primary', 'related'],
    },
    status: { const: 'B-partial' },
    scope: { type: 'object' },
    evidenceLayers: { type: 'object' },
    inputs: { type: 'array', minItems: 10, maxItems: 10 },
    dependencies: { type: 'array', minItems: 1, maxItems: 1 },
    scriptManifest: { $ref: '#/$defs/manifestEntry' },
    binaryStructure: { type: 'object' },
    serverSymbols: { type: 'array', minItems: 34, maxItems: 34 },
    serverCallEdges: { type: 'array', minItems: 34, maxItems: 34 },
    serverByteAnchors: { type: 'array', minItems: 4, maxItems: 4 },
    serverStrings: { type: 'array', minItems: 2, maxItems: 2 },
    pointerReferences: { type: 'array' },
    clientEvidence: { type: 'object' },
    database: { type: 'object' },
    pricing: { type: 'object' },
    lifecycle: { type: 'object' },
    currency: { type: 'object' },
    protocolDefects: { type: 'object' },
    deterministicModels: { type: 'object' },
    contractManifest: { $ref: '#/$defs/manifestEntry' },
    residualsManifest: { $ref: '#/$defs/manifestEntry' },
    schemaManifest: { $ref: '#/$defs/manifestEntry' },
    findings: { type: 'array', minItems: 14, maxItems: 14, items: { $ref: '#/$defs/finding' } },
    residuals: { type: 'array', minItems: 10, maxItems: 10, items: { $ref: '#/$defs/residual' } },
    statusProposals: { type: 'array', minItems: 1, maxItems: 1, items: { $ref: '#/$defs/statusProposal' } },
    targetAcceptance: { type: 'array', minItems: 10, maxItems: 10 },
    implementationRequirements: { type: 'array', minItems: 12, maxItems: 12 },
    readonlyBoundary: { $ref: '#/$defs/readonlyBoundary' },
    assertions: { type: 'array', minItems: 500, maxItems: 800, items: { $ref: '#/$defs/assertion' } },
    summary: { $ref: '#/$defs/summary' },
  },
  $defs: {
    sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
    manifestEntry: {
      type: 'object',
      additionalProperties: false,
      required: ['path', 'bytes', 'lines', 'sha256'],
      properties: {
        path: { type: 'string', minLength: 1 },
        bytes: { type: 'integer', minimum: 1 },
        lines: { type: 'integer', minimum: 1 },
        sha256: { $ref: '#/$defs/sha256' },
      },
    },
    readonlyBoundary: {
      type: 'object',
      required: [
        'staticOnly',
        'runtimeClaim',
        'proposalOnly',
        'originalAssetsModified',
        'productCodeModified',
        'sharedIndexModified',
        'gitOrGithubModified',
        'networkUsed',
        'clientStarted',
        'serverStarted',
        'databaseStarted',
      ],
      properties: {
        staticOnly: { const: true },
        runtimeClaim: { const: false },
        proposalOnly: { const: true },
        originalAssetsModified: { const: false },
        productCodeModified: { const: false },
        sharedIndexModified: { const: false },
        gitOrGithubModified: { const: false },
        networkUsed: { const: false },
        clientStarted: { const: false },
        serverStarted: { const: false },
        databaseStarted: { const: false },
      },
    },
    residual: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'grade', 'title', 'detail', 'closureCondition', 'routes'],
      properties: {
        id: { type: 'string', pattern: '^E113-R(0[1-9]|10)$' },
        grade: { enum: ['A', 'B', 'C', 'D'] },
        title: { type: 'string', minLength: 1 },
        detail: { type: 'string', minLength: 1 },
        closureCondition: { type: 'string', minLength: 1 },
        routes: { type: 'array', minItems: 1, items: { type: 'string' } },
      },
    },
    residualCollection: {
      type: 'object',
      additionalProperties: false,
      required: ['schema', 'schemaVersion', 'evidenceId', 'chain', 'issue', 'routeKey', 'route', 'status', 'proposalOnly', 'residuals'],
      properties: {
        schema: { const: 'gayax-e113-shop-economy-residuals-v1' },
        schemaVersion: { const: 1 },
        evidenceId: { const: 'E113' },
        chain: { const: 'C96' },
        issue: { const: '#60' },
        routeKey: { const: 'R1E113' },
        route: { const: 'RR-14-U04' },
        status: { const: 'B-partial' },
        proposalOnly: { const: true },
        residuals: {
          type: 'array',
          minItems: 10,
          maxItems: 10,
          items: { $ref: '#/$defs/residual' },
        },
      },
    },
    finding: {
      type: 'object',
      required: ['id', 'summary'],
      properties: {
        id: { type: 'string', pattern: '^E113-F[0-9]{2}$' },
        summary: { type: 'string', minLength: 1 },
      },
    },
    statusProposal: {
      type: 'object',
      required: ['routeId', 'moduleId', 'currentStatus', 'proposedStatus', 'proposalOnly', 'rationale', 'residualIds'],
      properties: {
        routeId: { const: 'RR-14-U04' },
        moduleId: { const: 'RR-14' },
        currentStatus: { const: 'D-open' },
        proposedStatus: { const: 'B-partial' },
        proposalOnly: { const: true },
        rationale: { type: 'string' },
        residualIds: { type: 'array', minItems: 10, maxItems: 10 },
      },
    },
    assertion: {
      type: 'object',
      required: ['category', 'id', 'passed', 'detail'],
      properties: {
        category: { type: 'string', minLength: 1 },
        id: { type: 'string', minLength: 1 },
        passed: { const: true },
        detail: { type: 'string' },
      },
    },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'failedIds', 'uniqueIds'],
      properties: {
        total: { type: 'integer', minimum: 500, maximum: 800 },
        passed: { type: 'integer', minimum: 500, maximum: 800 },
        failed: { const: 0 },
        failedIds: { type: 'array', maxItems: 0 },
        uniqueIds: { type: 'integer', minimum: 500, maximum: 800 },
      },
    },
    contract: {
      type: 'object',
      additionalProperties: false,
      required: [
        'schema',
        'schemaVersion',
        'artifact',
        'evidenceId',
        'chain',
        'issue',
        'round',
        'routeKey',
        'routes',
        'status',
        'scope',
        'database',
        'pricing',
        'merchant',
        'lifecycle',
        'currency',
        'clientProtocol',
        'protocolDefects',
        'readonlyBoundary',
      ],
      properties: {
        schema: { const: 'gayax-e113-shop-economy-contract-v1' },
        schemaVersion: { const: 1 },
        artifact: { const: 'shop-economy-static-contract' },
        evidenceId: { const: 'E113' },
        chain: { const: 'C96' },
        issue: { const: '#60' },
        round: { const: 63 },
        routeKey: { const: 'R1E113' },
        routes: { type: 'object' },
        status: { const: 'B-partial' },
        scope: { type: 'object' },
        database: { type: 'object' },
        pricing: { type: 'object' },
        merchant: { type: 'object' },
        lifecycle: { type: 'object' },
        currency: { type: 'object' },
        clientProtocol: { type: 'object' },
        protocolDefects: { type: 'object' },
        readonlyBoundary: { $ref: '#/$defs/readonlyBoundary' },
      },
    },
    evidence: {
      type: 'object',
      required: [
        'schema',
        'schemaVersion',
        'evidenceId',
        'issue',
        'round',
        'routes',
        'status',
        'scope',
        'evidenceLayers',
        'inputs',
        'dependencies',
        'scriptManifest',
        'binaryStructure',
        'serverSymbols',
        'serverCallEdges',
        'serverByteAnchors',
        'serverStrings',
        'pointerReferences',
        'clientEvidence',
        'database',
        'pricing',
        'lifecycle',
        'currency',
        'protocolDefects',
        'deterministicModels',
        'contractManifest',
        'residualsManifest',
        'schemaManifest',
        'findings',
        'residuals',
        'statusProposals',
        'targetAcceptance',
        'implementationRequirements',
        'readonlyBoundary',
        'assertions',
        'summary',
      ],
      properties: {
        schema: { const: 'gayax-e113-shop-economy-evidence-v1' },
        schemaVersion: { const: 1 },
        evidenceId: { const: 'E113' },
        issue: { const: '#60' },
        round: { type: 'object' },
        routes: { type: 'object' },
        status: { const: 'B-partial' },
        scope: { type: 'object' },
        evidenceLayers: { type: 'object' },
        inputs: { type: 'array', minItems: 10, maxItems: 10 },
        dependencies: { type: 'array', minItems: 1, maxItems: 1 },
        scriptManifest: { $ref: '#/$defs/manifestEntry' },
        binaryStructure: { type: 'object' },
        serverSymbols: { type: 'array', minItems: 34, maxItems: 34 },
        serverCallEdges: { type: 'array', minItems: 34, maxItems: 34 },
        serverByteAnchors: { type: 'array', minItems: 4, maxItems: 4 },
        serverStrings: { type: 'array', minItems: 2, maxItems: 2 },
        pointerReferences: { type: 'array' },
        clientEvidence: { type: 'object' },
        database: { type: 'object' },
        pricing: { type: 'object' },
        lifecycle: { type: 'object' },
        currency: { type: 'object' },
        protocolDefects: { type: 'object' },
        deterministicModels: { type: 'object' },
        contractManifest: { $ref: '#/$defs/manifestEntry' },
        residualsManifest: { $ref: '#/$defs/manifestEntry' },
        schemaManifest: { $ref: '#/$defs/manifestEntry' },
        findings: { type: 'array', minItems: 14, maxItems: 14, items: { $ref: '#/$defs/finding' } },
        residuals: { type: 'array', minItems: 10, maxItems: 10, items: { $ref: '#/$defs/residual' } },
        statusProposals: { type: 'array', minItems: 1, maxItems: 1, items: { $ref: '#/$defs/statusProposal' } },
        targetAcceptance: { type: 'array', minItems: 10, maxItems: 10 },
        implementationRequirements: { type: 'array', minItems: 12, maxItems: 12 },
        readonlyBoundary: { $ref: '#/$defs/readonlyBoundary' },
        assertions: { type: 'array', minItems: 500, maxItems: 800, items: { $ref: '#/$defs/assertion' } },
        summary: { $ref: '#/$defs/summary' },
      },
    },
    manifest: {
      type: 'object',
      additionalProperties: false,
      required: [
        'schemaVersion',
        'artifact',
        'evidenceId',
        'chain',
        'issue',
        'round',
        'routeKey',
        'routes',
        'generatedBy',
        'script',
        'schema',
        'contract',
        'evidence',
        'residuals',
        'expectedFiles',
        'selfExcluded',
        'readbackContract',
        'readonlyBoundary',
      ],
      properties: {
        schemaVersion: { const: 1 },
        artifact: { const: 'gayax-e113-shop-economy-manifest-v1' },
        evidenceId: { const: 'E113' },
        chain: { const: 'C96' },
        issue: { const: '#60' },
        round: { const: 63 },
        routeKey: { const: 'R1E113' },
        routes: { type: 'object' },
        generatedBy: { type: 'string' },
        script: { $ref: '#/$defs/manifestEntry' },
        schema: { $ref: '#/$defs/manifestEntry' },
        contract: { $ref: '#/$defs/manifestEntry' },
        evidence: { $ref: '#/$defs/manifestEntry' },
        residuals: { $ref: '#/$defs/manifestEntry' },
        expectedFiles: { type: 'array', minItems: 5, maxItems: 5 },
        selfExcluded: { const: 'manifest.json' },
        readbackContract: { type: 'object' },
        readonlyBoundary: { $ref: '#/$defs/readonlyBoundary' },
      },
    },
  },
};

const contractsText = stableJson(contracts);
const residualsText = stableJson(residualsPayload);
const schemaText = stableJson(schema);
const contractManifest = manifestFor(`${outputDirectoryRelative}/contract.json`, contractsText);
const residualsManifest = manifestFor(`${outputDirectoryRelative}/residuals.json`, residualsText);
const schemaManifest = manifestFor(`${outputDirectoryRelative}/schema.json`, schemaText);
const scriptManifest = manifestFor(scriptRelativePath, fs.readFileSync(scriptPath, 'utf8'));

const evidenceLayers = {
  A: '输入文件字节数/SHA-256、PE/ELF 结构、34 个 zoned 函数 span、Goods/Item FRM+MYD 行数据、客户端分派表与 helper 字节。',
  B: '价格/容器/货架/数量/买卖生命周期/货币/响应映射和调用边静态合同；真实 Merchant 行与未执行分支保持 B。',
  C: 'MySQL 事务、并发抢购、断线重连、退款、空桩持久化、未初始化字节、u32 溢出与进程内执行均未运行采样。',
  D: 'Web/新游戏尚未消费 E113 合同，未接入价格、货架、数量、货币或响应规则。',
};

function elfStructure(elf, identity, textExpectation) {
  return {
    identity,
    elf: {
      class: 'ELF32',
      data: 'little-endian',
      machine: 'EM_386',
      programHeaderCount: elf.programHeaderCount,
      sectionHeaderCount: elf.sectionHeaderCount,
      textSection: {
        address: hex(elf.textSection.address),
        fileOffset: hex(elf.textSection.fileOffset),
        bytes: elf.textSection.size,
      },
    },
    textExpectation,
  };
}

const binaryStructure = {
  client: {
    identity: identities.client.identity,
    pe: {
      imageBase: hex(clientPe.imageBase),
      sectionCount: clientPe.sections.length,
      sections: clientPe.sections,
    },
  },
  zoned: elfStructure(zonedElf, identities.zoned.identity, '0x0804a250/0x2250/1004384'),
  gamed: elfStructure(gamedElf, identities.gamed.identity, '0x08049e00/0x1e00/231456'),
  mux: elfStructure(muxElf, identities.mux.identity, '0x080480e0/0xe0/346144'),
  accountd: elfStructure(accountdElf, identities.accountd.identity, '0x08049b60/0x1b60/91696'),
};

const deterministicModels = {
  pricing: {
    formula: pricingEvidence.formula,
    vectors: priceVectorResults,
    clamps: {
      negative: calculatePrice({ base: 1000, sellrate: 50, buyrate: 25, discount: 0, relation: -1000, playerLevel: -100, mode: 'buy' }),
      positive: calculatePrice({ base: 1000, sellrate: 50, buyrate: 25, discount: 0, relation: 1000, playerLevel: 100, mode: 'buy' }),
    },
    containerLines,
    containerTotal: containerBuyTotal(containerExample),
    selected: {
      type1: selectedPrice({ type: 1, unitPrice: 999, containerItems: containerExample }),
      type2: selectedPrice({ type: 2, unitPrice: 999, containerItems: containerExample }),
    },
  },
  quantity: {
    buy: {
      zero: adjustBuyNum({ shelfType: 1, stackable: true, requested: 0, shelfQty: 0 }),
      normalStackable120: adjustBuyNum({ shelfType: 1, stackable: true, requested: 120, shelfQty: 0 }),
      normalNonStackable9: adjustBuyNum({ shelfType: 1, stackable: false, requested: 9, shelfQty: 0 }),
      secondhandStackable120x4: adjustBuyNum({ shelfType: 2, stackable: true, requested: 120, shelfQty: 4 }),
      secondhandNonStackable9: adjustBuyNum({ shelfType: 2, stackable: false, requested: 9, shelfQty: 4 }),
    },
    sell: {
      zeroOwned4: adjustSellNum({ requested: 0, owned: 4 }),
      nineOwned4: adjustSellNum({ requested: 9, owned: 4 }),
    },
  },
  shelves: {
    merchant57: {
      normalCount: merchant57NormalShelf.length,
      normalFirstItem: merchant57NormalShelf[0].itemID,
      normalLastItem: merchant57NormalShelf.at(-1).itemID,
      secondhandCount: merchant57SecondhandShelf.length,
    },
    syntheticSecondhand: syntheticSecondhandShelf.map((entry) => ({
      slot: entry.slot,
      itemID: entry.itemID,
      goodsID: entry.goodsID,
      quantity: entry.quantity,
      ignoredGoodsFlag: entry.ignoredGoodsFlag,
    })),
  },
  randomStat: {
    category5Slot0: randomStatGate({ category: 5, slotMask: 0 }),
    category5Slot2000: randomStatGate({ category: 5, slotMask: 0x2000 }),
    category1Slot0: randomStatGate({ category: 1, slotMask: 0 }),
    stackable4: itemStackable({ attribute: 4 }),
    stackable8: itemStackable({ attribute: 8 }),
  },
  lifecycle: {
    normalBuy,
    secondhandStackableBuy,
    secondhandExactBuy,
    secondhandNonStackableBuy,
    insufficientBuy,
    grantNormalRandom,
    grantSecondhandShort,
    grantSecondhandPartial,
    grantSecondhandExact,
    sellSuccess,
    sellDeleteFailure,
    sellContainerBag,
    sellZeroDelta,
    deleteNormal,
    deleteContainer,
    deleteMissing: deletePlayerItemModel({ category: 1, containerCount: 0, found: false }),
  },
  currency: currencyEvidence,
  responses: clientProtocolEvidence.responses,
  wire: {
    closeShop: closeWire,
    addMerchantGoods: addMerchantWire,
    increaseMoney: increasePacket,
    decreaseMoney: decreasePacket,
  },
  cache: item2CacheModel,
};

const evidence = {
  schema: 'gayax-e113-shop-economy-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    chain: ROUND.chain,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    primaryRoutes: ROUND.primaryRoutes,
    relatedRoutes: [],
    status: ROUND.status,
  },
  routes: {
    primary: ROUND.primaryRoutes,
    related: [],
  },
  status: ROUND.status,
  scope,
  evidenceLayers,
  inputs: [
    identities.client.identity,
    identities.zoned.identity,
    identities.gamed.identity,
    identities.mux.identity,
    identities.accountd.identity,
    identities.content.identity,
    identities.goodsFrm.identity,
    identities.goodsMyd.identity,
    identities.itemFrm.identity,
    identities.itemMyd.identity,
  ],
  dependencies: [identities.legacyMysql.identity],
  scriptManifest,
  binaryStructure,
  serverSymbols: serverSpanEvidence,
  serverCallEdges,
  serverByteAnchors,
  serverStrings: [
    {
      id: 'merchant_table_sql',
      address: '0x081536a0',
      value: merchantSql,
      bytes: Buffer.byteLength(merchantSql, 'latin1'),
      sha256: sha256(Buffer.from(merchantSql, 'latin1')),
    },
    {
      id: 'goods_table_sql',
      address: '0x08153840',
      value: goodsSql,
      bytes: Buffer.byteLength(goodsSql, 'latin1'),
      sha256: sha256(Buffer.from(goodsSql, 'latin1')),
    },
  ],
  pointerReferences,
  clientEvidence: {
    dispatcher: clientProtocolEvidence.dispatcher,
    cases: clientProtocolEvidence.cases,
    helpers: clientProtocolEvidence.helpers,
    anchors: clientByteAnchors,
    responses: clientProtocolEvidence.responses,
    state: clientProtocolEvidence.state,
  },
  database: databaseEvidence,
  pricing: pricingEvidence,
  lifecycle: lifecycleEvidence,
  currency: currencyEvidence,
  protocolDefects,
  deterministicModels,
  contractManifest,
  residualsManifest,
  schemaManifest,
  findings,
  residuals,
  statusProposals,
  targetAcceptance,
  implementationRequirements,
  readonlyBoundary,
  assertions: assertionList,
  summary: assertionSummary,
};

const evidenceText = stableJson(evidence);
const evidenceManifest = manifestFor(`${outputDirectoryRelative}/evidence.json`, evidenceText);

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e113-shop-economy-manifest-v1',
  evidenceId: ROUND.evidenceId,
  chain: ROUND.chain,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: {
    primary: ROUND.primaryRoutes,
    related: [],
  },
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  schema: schemaManifest,
  contract: contractManifest,
  evidence: evidenceManifest,
  residuals: residualsManifest,
  expectedFiles: [
    'contract.json',
    'evidence.json',
    'manifest.json',
    'residuals.json',
    'schema.json',
  ],
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'contract.json': contractsText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
  'residuals.json': residualsText,
  'schema.json': schemaText,
};
const outputNames = Object.keys(outputTexts).sort();
if (stableJson(outputNames) !== stableJson(manifest.expectedFiles)) {
  throw new Error(`output name mismatch: ${stableJson(outputNames)}`);
}
if (Object.keys(JSON.parse(manifestText)).includes('manifest')) {
  throw new Error('manifest unexpectedly includes self hash');
}
if (
  evidence.contractManifest.sha256 !== contractManifest.sha256 ||
  evidence.residualsManifest.sha256 !== residualsManifest.sha256 ||
  evidence.schemaManifest.sha256 !== schemaManifest.sha256
) {
  throw new Error('evidence cross-manifest mismatch');
}
if (
  assertionSummary.total !== assertionList.length ||
  assertionSummary.passed !== assertionSummary.total ||
  assertionSummary.failed !== 0 ||
  assertionSummary.uniqueIds !== assertionSummary.total
) {
  throw new Error(`assertion summary invalid: ${stableJson(assertionSummary)}`);
}

const serializedOutputs = Object.fromEntries(
  outputNames.map((fileName) => {
    const buffer = Buffer.from(outputTexts[fileName], 'utf8');
    return [fileName, { buffer, bytes: buffer.length, sha256: sha256(buffer) }];
  }),
);

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of outputNames) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName].buffer);
  }
}

const readbackMismatches = [];
for (const fileName of outputNames) {
  const targetPath = path.join(outputDirectory, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const stat = fs.statSync(targetPath);
  if (!stat.isFile()) {
    readbackMismatches.push({ fileName, reason: 'not-a-regular-file' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = serializedOutputs[fileName].buffer;
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      fileName,
      reason: onDisk.length !== expected.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
    });
  }
}
const outputEntries = fs.existsSync(outputDirectory)
  ? fs.readdirSync(outputDirectory, { withFileTypes: true })
  : [];
const unexpectedEntries = outputEntries
  .filter((entry) => !outputNames.includes(entry.name))
  .map((entry) => ({
    name: entry.name,
    kind: entry.isDirectory() ? 'directory' : 'file-or-other',
  }))
  .sort((left, right) => left.name.localeCompare(right.name));
const nonFileExpectedEntries = outputEntries
  .filter((entry) => outputNames.includes(entry.name) && !entry.isFile())
  .map((entry) => ({
    name: entry.name,
    kind: entry.isDirectory() ? 'directory' : 'file-or-other',
  }))
  .sort((left, right) => left.name.localeCompare(right.name));

if (outputNames.length !== 5) {
  throw new Error(`expected 5 output files, got ${outputNames.length}`);
}
if (readbackMismatches.length !== 0) {
  throw new Error(`readback mismatches: ${stableJson(readbackMismatches)}`);
}
if (unexpectedEntries.length !== 0) {
  throw new Error(`unexpected output entries: ${stableJson(unexpectedEntries)}`);
}
if (nonFileExpectedEntries.length !== 0) {
  throw new Error(`non-file expected entries: ${stableJson(nonFileExpectedEntries)}`);
}
if (scriptManifest.sha256 !== sha256(fs.readFileSync(scriptPath))) {
  throw new Error('script manifest hash does not match current script bytes');
}
for (const [fileName, manifestKey] of [
  ['contract.json', 'contract'],
  ['evidence.json', 'evidence'],
  ['residuals.json', 'residuals'],
  ['schema.json', 'schema'],
]) {
  const manifestEntry = manifest[manifestKey];
  if (
    manifestEntry.bytes !== serializedOutputs[fileName].bytes ||
    manifestEntry.sha256 !== serializedOutputs[fileName].sha256
  ) {
    throw new Error(`manifest mismatch for ${fileName}`);
  }
}

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  chain: ROUND.chain,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: {
    primary: ROUND.primaryRoutes,
    related: [],
  },
  status: ROUND.status,
  assertions: assertionSummary,
  readback: {
    checked: outputNames.length,
    matched: outputNames.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
    nonFileExpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...Object.fromEntries(
      outputNames.map((fileName) => [
        fileName,
        {
          bytes: serializedOutputs[fileName].bytes,
          lines: lineCount(outputTexts[fileName]),
          sha256: serializedOutputs[fileName].sha256,
        },
      ]),
    ),
  },
  counts: {
    findings: findings.length,
    residuals: residuals.length,
    statusProposals: statusProposals.length,
    targetAcceptance: targetAcceptance.length,
    implementationRequirements: implementationRequirements.length,
    serverFunctions: SERVER_SYMBOLS.length,
    serverCallTargets: serverCallEdges.length,
    serverByteAnchors: serverByteAnchors.length,
    clientCases: clientCaseEvidence.length,
    clientHelpers: clientHelperEvidence.length,
    clientByteAnchors: clientByteAnchors.length,
    goodsRows: goodsRows.length,
    goodsMerchants: goodsMerchantCounts.length,
    itemRows: itemRows.length,
    dispatcherOpcodes: dispatchByOpcode.size,
    dispatcherTargets: allUniqueNonDefaultTargets.length,
  },
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (
  readbackMismatches.length > 0 ||
  unexpectedEntries.length > 0 ||
  nonFileExpectedEntries.length > 0 ||
  assertionSummary.failed > 0
) {
  process.exitCode = 1;
}
