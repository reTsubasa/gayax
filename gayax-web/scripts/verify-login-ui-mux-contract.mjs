#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 61,
  evidenceId: 'E111',
  chain: 'C94',
  issue: '#58',
  routeKey: 'R1E111',
  primaryRoutes: Object.freeze(['RR-01-U05']),
  relatedRoutes: Object.freeze(['RR-01-U07']),
  status: 'B-partial',
});
const ROUTES = Object.freeze({
  primary: ROUND.primaryRoutes,
  related: ROUND.relatedRoutes,
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-login-ui-mux-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e111-login-ui-mux';
const outputDirectory = path.join(
  projectRoot,
  'gayax-web',
  'output',
  'reverse-e111-login-ui-mux',
);
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E111_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E111_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E111_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E111_CLIENT_BIN)
  : path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');

const INPUT_SPECS = Object.freeze({
  client: {
    id: 'client_bin',
    role: 'canonical-client-pe32',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    defaultPath: clientPath,
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zoned: {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    path: 'server/home/game/newworld/zoned/zoned',
    defaultPath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  mux: {
    id: 'mux',
    role: 'canonical-game-mux-elf32',
    path: 'server/home/game/newworld/mux/mux',
    defaultPath: path.join(serverRoot, 'game', 'newworld', 'mux', 'mux'),
    bytes: 523_543,
    sha256: 'e2d6f9e622822825d6a6d02a59e5e3891a9fdac7d54b6a2fb8116899d52a5e66',
  },
  gamed: {
    id: 'gamed',
    role: 'canonical-game-server-elf32',
    path: 'server/home/game/newworld/zoned/gamed',
    defaultPath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
});

const DEPENDENCY_SPECS = Object.freeze([
  {
    id: 'e85_opcode_registry',
    path: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
  {
    id: 'e86_framing',
    path: 'gayax-web/output/reverse-e86-framing/framing.json',
    bytes: 7_543,
    sha256: '0ba717aa537efc259d6484142b4133e5289c1af02a8446c8af16a7a8788fc5b8',
  },
  {
    id: 'e86_schema',
    path: 'gayax-web/output/reverse-e86-framing/schema.json',
    bytes: 33_068,
    sha256: '17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d',
  },
  {
    id: 'e95_downlink_registry',
    path: 'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    bytes: 1_433_288,
    sha256: '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  },
  {
    id: 'e95_handler_matrix',
    path: 'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json',
    bytes: 1_813_556,
    sha256: '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5',
  },
  {
    id: 'e95_mainchain_contracts',
    path: 'gayax-web/output/reverse-e95-protocol-downlink/mainchain-contracts.json',
    bytes: 75_140,
    sha256: '79acc79aa86b8c642ff89fe1bc4331de2d182bf7997aa8db8310fdb8e0a70f23',
  },
  {
    id: 'e101_schema',
    path: 'gayax-web/output/reverse-e101-account-session/schema.json',
    bytes: 14_125,
    sha256: '91c9f36895aa347e2e4f4c6a792a0c69d72eb80bff1904e4b9a65e0cb7b5293b',
  },
  {
    id: 'e101_evidence',
    path: 'gayax-web/output/reverse-e101-account-session/evidence.json',
    bytes: 393_738,
    sha256: 'e0365671d7f640726f4829f404ac1557f0903d9b7c40fbad65b7e6c5e78b9189',
  },
]);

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
  return `0x${(value & 0xffff).toString(16).padStart(4, '0')}`;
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
  assert(
    category,
    id,
    actual === expected,
    `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
  );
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

function readIdentity(filePath, spec) {
  assert('inputs', `input_exists_${spec.id}`, fs.existsSync(filePath), filePath);
  const bytes = fs.readFileSync(filePath);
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

function readDependency(spec) {
  const filePath = path.join(projectRoot, spec.path);
  assert('dependencies', `dependency_exists_${spec.id}`, fs.existsSync(filePath), filePath);
  const bytes = fs.readFileSync(filePath);
  const digest = sha256(bytes);
  assertEqual('dependencies', `dependency_bytes_${spec.id}`, bytes.length, spec.bytes);
  assertEqual('dependencies', `dependency_sha256_${spec.id}`, digest, spec.sha256);
  return {
    identity: {
      id: spec.id,
      path: spec.path,
      bytes: bytes.length,
      sha256: digest,
    },
    json: JSON.parse(bytes.toString('utf8')),
  };
}

const clientResult = readIdentity(INPUT_SPECS.client.defaultPath, INPUT_SPECS.client);
const zonedResult = readIdentity(INPUT_SPECS.zoned.defaultPath, INPUT_SPECS.zoned);
const muxResult = readIdentity(INPUT_SPECS.mux.defaultPath, INPUT_SPECS.mux);
const gamedResult = readIdentity(INPUT_SPECS.gamed.defaultPath, INPUT_SPECS.gamed);
const clientBuffer = clientResult.bytes;
const zonedBuffer = zonedResult.bytes;
const muxBuffer = muxResult.bytes;
const gamedBuffer = gamedResult.bytes;
const dependencyResults = DEPENDENCY_SPECS.map(readDependency);
const dependencies = Object.fromEntries(
  dependencyResults.map((entry) => [entry.identity.id, entry.json]),
);

function parsePe(buffer) {
  assert('client-pe', 'client_mz', buffer.readUInt16LE(0) === 0x5a4d, 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual('client-pe', 'client_pe_signature', buffer.subarray(peOffset, peOffset + 4).toString('latin1'), 'PE\0\0');
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertEqual('client-pe', 'client_machine_i386', buffer.readUInt16LE(coffOffset), 0x014c);
  assertEqual('client-pe', 'client_pe32_magic', buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client-pe', 'client_image_base', imageBase, 0x0040_0000);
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
  assertEqual('client-pe', 'client_section_count', sectionCount, 5);
  const textSection = sections.find((section) => section.name === '.text');
  function virtualToFileOffset(address) {
    const relativeAddress = (address - imageBase) >>> 0;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress &&
        relativeAddress < candidate.virtualAddress + candidate.rawSize,
    );
    return section ? section.rawOffset + relativeAddress - section.virtualAddress : -1;
  }
  function readVirtual(address, size, id) {
    const offset = virtualToFileOffset(address);
    assert(
      'client-pe',
      id,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }
  function readUInt32Virtual(address, id) {
    return readVirtual(address, 4, id).readUInt32LE(0);
  }
  function readIatImportName(iatAddress, id) {
    const pointer = readUInt32Virtual(iatAddress, `${id}_iat_pointer`);
    const nameOffset = virtualToFileOffset((imageBase + pointer + 2) >>> 0);
    assert('client-pe', `${id}_hint_name_offset`, nameOffset >= 0, hex(pointer));
    return readCString(buffer, nameOffset);
  }
  function findAllText(needle) {
    const out = [];
    const start = textSection.rawOffset;
    const end = start + textSection.rawSize;
    let position = start;
    while ((position = buffer.indexOf(needle, position)) !== -1) {
      if (position >= start && position < end) {
        out.push({ address: (imageBase + 0x1000 + position - start) >>> 0 });
      }
      position += 1;
    }
    return out;
  }
  return {
    buffer,
    imageBase,
    sections,
    textSection,
    virtualToFileOffset,
    readVirtual,
    readIatImportName,
    findAllText,
  };
}

function parseElf(buffer, id) {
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
      addressAlignment: buffer.readUInt32LE(offset + 32),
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
  const importedSymbols = [];
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    const nameOffset = buffer.readUInt32LE(offset);
    const name = readCString(buffer, symbolStringTable.fileOffset + nameOffset);
    const info = buffer.readUInt8(offset + 12);
    const other = buffer.readUInt8(offset + 13);
    const symbol = {
      name,
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      type: info & 0x0f,
      bind: info >> 4,
      other,
      sectionIndex: buffer.readUInt16LE(offset + 14),
    };
    if (name && symbol.type === 2 && symbol.size > 0 && symbol.sectionIndex !== 0) {
      symbols.push(symbol);
    } else if (
      name &&
      symbol.type === 2 &&
      symbol.size > 0 &&
      symbol.sectionIndex === 0 &&
      symbol.value > 0
    ) {
      importedSymbols.push(symbol);
    }
  }
  symbols.sort((left, right) => left.value - right.value);
  const symbolsByAddress = new Map();
  for (const symbol of symbols) {
    symbolsByAddress.set(symbol.value, [
      ...(symbolsByAddress.get(symbol.value) || []),
      symbol,
    ]);
  }
  const importedSymbolsByAddress = new Map();
  for (const symbol of importedSymbols) {
    importedSymbolsByAddress.set(symbol.value, [
      ...(importedSymbolsByAddress.get(symbol.value) || []),
      symbol,
    ]);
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
  function readVirtual(address, size, id) {
    const offset = virtualToFileOffset(address);
    assert(
      'server-elf',
      id,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }
  function ownerOf(address) {
    const candidates = symbols.filter(
      (symbol) =>
        address >= symbol.value && address < symbol.value + symbol.size,
    );
    candidates.sort(
      (left, right) =>
        left.size - right.size ||
        left.name.length - right.name.length ||
        left.name.localeCompare(right.name),
    );
    return candidates[0] || null;
  }
  function symbolNamesAt(address) {
    return [
      ...new Set(
        [
          ...(symbolsByAddress.get(address) || []),
          ...(importedSymbolsByAddress.get(address) || []),
        ].map((symbol) => symbol.name),
      ),
    ].sort();
  }
  const symbolLookupCounts = new Map();
  function symbolByName(name) {
    const matches = symbols.filter((symbol) => symbol.name === name);
    const lookupCount = (symbolLookupCounts.get(name) || 0) + 1;
    symbolLookupCounts.set(name, lookupCount);
    assert(
      'server-elf',
      `${id}_symbol_${name}_count_${lookupCount}`,
      matches.length === 1,
      `${matches.length} == 1`,
    );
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
    symbolsByAddress,
    symbolNamesAt,
    symbolByName,
    virtualToFileOffset,
    readVirtual,
    ownerOf,
  };
}

const clientPe = parsePe(clientBuffer);
const zonedElf = parseElf(zonedBuffer, 'zoned');
const muxElf = parseElf(muxBuffer, 'mux');
const gamedElf = parseElf(gamedBuffer, 'gamed');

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
        'jo',
        'jno',
        'jb',
        'jae',
        'je',
        'jne',
        'jbe',
        'ja',
        'js',
        'jns',
        'jp',
        'jnp',
        'jl',
        'jge',
        'jle',
        'jg',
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
      'jo',
      'jno',
      'jb',
      'jae',
      'je',
      'jne',
      'jbe',
      'ja',
      'js',
      'jns',
      'jp',
      'jnp',
      'jl',
      'jge',
      'jle',
      'jg',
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

function decodeVirtualSpan(elfOrPe, address, size) {
  let fileOffset;
  if (elfOrPe.buffer === clientBuffer) {
    fileOffset = clientPe.virtualToFileOffset(address);
  } else {
    fileOffset = elfOrPe.virtualToFileOffset(address);
  }
  const base = (address - fileOffset) >>> 0;
  assert(
    'decode',
    `decode_mapped_${hex(address)}_${size}`,
    fileOffset >= 0,
    hex(address),
  );
  const instructions = [];
  let position = fileOffset;
  let invalidInstructions = 0;
  for (let count = 0; count < 20_000 && position < fileOffset + size; count += 1) {
    const instruction = decodeInstruction(elfOrPe.buffer, position, base);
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
    immediate: instruction.immediate === null ? null : instruction.immediate,
    immediateSize: instruction.immediateSize,
    width: instruction.width,
    memoryAccess: instruction.memoryAccess
      ? {
          mode: instruction.memoryAccess.mode,
          width: instruction.memoryAccess.width,
          baseReg: instruction.memoryAccess.baseReg,
          indexReg: instruction.memoryAccess.indexReg,
          scale: instruction.memoryAccess.scale,
          displacement:
            instruction.memoryAccess.displacement === null
              ? null
              : instruction.memoryAccess.displacement,
          absolute: instruction.memoryAccess.absolute,
        }
      : null,
    comparison: instruction.comparison,
    controlFlow: instruction.controlFlow,
    opcode: hex(instruction.opcode, 2),
    opcode2: instruction.opcode2 === null ? null : hex(instruction.opcode2, 2),
    modrm: instruction.modrm
      ? {
          mod: instruction.modrm.mod,
          regField: instruction.modrm.regField,
          rmField: instruction.modrm.rmField,
        }
      : null,
  };
}

function decodeElfSymbolSpan(elf, symbolName) {
  const symbol = elf.symbolByName(symbolName);
  const fileOffset = elf.virtualToFileOffset(symbol.value);
  assert(
    'server-elf',
    `${elf.id}_${symbolName}_mapped`,
    fileOffset >= 0 && fileOffset + symbol.size <= elf.buffer.length,
    `${hex(symbol.value)} + ${symbol.size}`,
  );
  const bytes = elf.buffer.subarray(fileOffset, fileOffset + symbol.size);
  const decoded = decodeVirtualSpan(elf, symbol.value, symbol.size);
  assertEqual(
    'decoder',
    `${elf.id}_${symbolName}_exact_boundary`,
    decoded.exactBoundary,
    true,
  );
  return {
    symbol: symbolName,
    start: hex(symbol.value),
    end: hex(symbol.value + symbol.size),
    bytes: symbol.size,
    sha256: sha256(bytes),
    fileOffset,
    invalidInstructions: decoded.invalidInstructions,
    instructions: decoded.instructions,
  };
}

function decodeClientSpan(start, end, id) {
  const size = end - start;
  assert('decoder', `client_span_${id}_order`, size > 0, `${hex(start)}..${hex(end)}`);
  const fileOffset = clientPe.virtualToFileOffset(start);
  assert(
    'decoder',
    `client_span_${id}_mapped`,
    fileOffset >= 0 && fileOffset + size <= clientBuffer.length,
    `${hex(start)} + ${size}`,
  );
  const bytes = clientBuffer.subarray(fileOffset, fileOffset + size);
  const decoded = decodeVirtualSpan(clientPe, start, size);
  return {
    id,
    start: hex(start),
    end: hex(end),
    bytes: size,
    sha256: sha256(bytes),
    fileOffset,
    invalidInstructions: decoded.invalidInstructions,
    instructions: decoded.instructions,
  };
}

function compactInstructionRows(instructions) {
  return instructions.map((instruction) => ({
    address: hex(instruction.address),
    bytes: instruction.bytes.toString('hex'),
    mnemonic: instruction.mnemonic,
    target: instruction.target === null ? null : hex(instruction.target),
    immediate: instruction.immediate,
    width: instruction.width,
    memoryAccess: instruction.memoryAccess
      ? `${instruction.memoryAccess.mode}:${instruction.memoryAccess.width}@${
          instruction.memoryAccess.displacement === null
            ? 'reg'
            : instruction.memoryAccess.displacement
        }`
      : null,
    comparison: instruction.comparison,
    controlFlow: instruction.controlFlow,
  }));
}

function readElfCString(elf, address, id) {
  const offset = elf.virtualToFileOffset(address);
  assert('server-elf', `${elf.id}_${id}_${address.toString(16)}_string_mapped`, offset >= 0, hex(address));
  return readCString(elf.buffer, offset);
}

function readClientCString(address, id) {
  const offset = clientPe.virtualToFileOffset(address);
  assert('client-pe', `${id}_${address.toString(16)}_string_mapped`, offset >= 0, hex(address));
  return readCString(clientBuffer, offset);
}

function readPeDWord(address, id) {
  return clientPe.readVirtual(address, 4, id).readUInt32LE(0);
}

function assertInstruction(span, address, expected, id) {
  const instruction = span.instructions.find((entry) => entry.address === address);
  assert('decode', id, Boolean(instruction), `${span.id || span.symbol}@${hex(address)}`);
  for (const [key, value] of Object.entries(expected)) {
    const actual = instruction[key];
    if (key === 'target') {
      assertEqual('decode', `${id}_${key}`, actual, value === null ? null : Number.parseInt(value, 16));
    } else {
      assertEqual('decode', `${id}_${key}`, actual, value);
    }
  }
  return instruction;
}

function clientAnchor(id, address, length, expectedHex, meaning) {
  const bytes = clientPe.readVirtual(address, length, `client_anchor_map_${id}`);
  assertEqual('anchors', `client_anchor_${id}`, bytes.toString('hex'), expectedHex);
  return {
    id,
    address: hex(address),
    bytes: length,
    hex: bytes.toString('hex'),
    sha256: sha256(bytes),
    meaning,
  };
}

function elfAnchor(elf, id, address, length, expectedHex, meaning) {
  const bytes = elf.readVirtual(address, length, `${elf.id}_anchor_map_${id}`);
  assertEqual('anchors', `${elf.id}_anchor_${id}`, bytes.toString('hex'), expectedHex);
  return {
    id,
    address: hex(address),
    bytes: length,
    hex: bytes.toString('hex'),
    sha256: sha256(bytes),
    meaning,
  };
}

function createRing(capacity) {
  return { capacity, head: 0, tail: 0, fullFlag: 0 };
}

function ringUsed(state) {
  if (state.fullFlag !== 0) return state.capacity;
  return state.tail >= state.head
    ? state.tail - state.head
    : state.capacity - state.head + state.tail;
}

function ringEnqueue(state, size) {
  const next = { ...state };
  const newTail = next.tail + size;
  if (newTail >= next.capacity) {
    return { ok: false, reason: 'bound-overflow', state: next };
  }
  next.tail = newTail;
  if (next.tail >= next.capacity) {
    next.tail -= next.capacity;
  }
  if (next.tail === next.head) {
    next.fullFlag = 1;
  }
  return { ok: true, reason: null, state: next };
}

function ringDequeue(state, size) {
  const next = { ...state };
  if (next.fullFlag !== 0) {
    if (!(size <= next.capacity)) {
      return { ok: false, reason: 'underflow', state: { ...next, head: 0, tail: 0, fullFlag: 0 } };
    }
  } else {
    const signedTail = next.tail - next.head;
    const available =
      signedTail >= 0 ? signedTail : next.capacity - next.head + next.tail;
    if (!(size <= available)) {
      return { ok: false, reason: 'underflow', state: { ...next, head: 0, tail: 0, fullFlag: 0 } };
    }
  }
  next.head += size;
  if (next.head >= next.capacity) {
    next.head -= next.capacity;
  }
  if (next.head === next.tail) {
    next.head = 0;
    next.tail = 0;
  }
  next.fullFlag = 0;
  return { ok: true, reason: null, state: next };
}

function modelLoginErrorCode(result) {
  if (result === 0) return { kind: 'success', uiCode: null, timerMs: 30000 };
  if (result === 12) return { kind: 'resource-message', uiCode: 0x3eb, timerMs: null };
  if (result === 1 || result === 5 || result === 9 || result === 10) {
    return { kind: 'error', uiCode: 0x0c, timerMs: null };
  }
  if (result === 6) return { kind: 'error', uiCode: 0x27, timerMs: null };
  if (result === 11) return { kind: 'error', uiCode: 0x32, timerMs: null };
  return { kind: 'error', uiCode: 0x28, timerMs: null };
}

function modelLoginResponse({ result, uid, existingKey, responseKey }) {
  const mapped = modelLoginErrorCode(result);
  if (result === 0) {
    return {
      mapped,
      returnedUid: uid,
      storedUid: uid,
      keyState: responseKey,
      keyTimerMs: 30000,
      retryTimerMs: uid === 0 ? 2000 : null,
      retryArmed: uid === 0,
      messagePosted: null,
    };
  }
  return {
    mapped,
    returnedUid: 0,
    storedUid: 0,
    keyState: existingKey,
    keyTimerMs: null,
    retryTimerMs: 2000,
    retryArmed: true,
    messagePosted: result === 12 ? { wParam: 0x3eb, lParam: 0 } : null,
  };
}

function modelCharListSlot(slot, requestedLanguageTag) {
  const usesAscii = slot.languageTag === requestedLanguageTag;
  return {
    usesAscii,
    nameBytesCopied: usesAscii ? 24 : 34,
    outputLanguageTag: usesAscii ? 0 : slot.languageTag,
    selectedName: usesAscii ? slot.asciiName : slot.unicodeName,
  };
}

function modelDeleteClient({ result, resourceAvailable, slots, charId }) {
  const initialSlots = [...slots];
  if (result !== 0 || !resourceAvailable) {
    return { modified: false, slots: initialSlots, refreshed: false };
  }
  const index = slots.findIndex((entry) => entry.charId === charId);
  if (index === -1) {
    return { modified: false, slots: initialSlots, refreshed: true };
  }
  const compacted = slots.filter((_, slotIndex) => slotIndex !== index);
  while (compacted.length < 5) compacted.push(null);
  return { modified: true, slots: compacted.slice(0, 5), refreshed: true };
}

function modelCreateChar({
  mode,
  asciiInvalid,
  unicodeInvalidResult,
  abuse,
  unicodeExists,
  baseStatusValid,
}) {
  const noNameCopy = {
    asciiNameBytesCopied: 0,
    alternateNameBytesCopied: 0,
    totalNameBytesCopied: 0,
  };
  if (asciiInvalid) return { result: 2, initialized: false, ...noNameCopy };
  if (unicodeInvalidResult === 1) return { result: 2, initialized: false, ...noNameCopy };
  if (abuse) return { result: 3, initialized: false, ...noNameCopy };
  if (unicodeExists) return { result: 1, initialized: false, ...noNameCopy };
  const nameCopy = {
    asciiNameBytesCopied: 24,
    alternateNameBytesCopied: mode === 0 ? 24 : 34,
    totalNameBytesCopied: mode === 0 ? 48 : 58,
  };
  if (!baseStatusValid) {
    return {
      result: 4,
      initialized: true,
      ...nameCopy,
      saved: false,
    };
  }
  return {
    result: 0,
    initialized: true,
    ...nameCopy,
    saved: true,
  };
}

function modelNameValidation({
  unicodeVariant,
  asciiInvalid,
  unicodeInvalidResult,
  abuse,
  existingAscii,
  existingUnicode,
}) {
  if (asciiInvalid) return 2;
  if (unicodeVariant && unicodeInvalidResult === 1) return 2;
  if (abuse) return 3;
  if (unicodeVariant) {
    if (existingUnicode) return 1;
    return 0;
  }
  if (existingAscii) return 1;
  return 0;
}

function modelDeleteServer({ markResult, guildFlag, requestBytes }) {
  const responseResult = markResult === 1 ? 0 : 3;
  const guildForwarded = markResult === 1 && guildFlag !== 0;
  return {
    responseResult,
    responseBeforeGuildForward: true,
    guildForwarded,
    guildForwardBytes: guildForwarded ? requestBytes : 0,
  };
}

function modelCertHexByte(code) {
  return code <= 0x60 ? code - 0x30 : code - 0x57;
}

function modelCertHex(value) {
  const bytes = Buffer.from(value, 'latin1');
  return Array.from({ length: 64 }, (_, index) => modelCertHexByte(bytes[index]) & 0xff);
}

function modelCharList3Auth({ publicKey, dbKeyAvailable, keyMatches }) {
  if (publicKey) {
    return {
      errorSent: false,
      dbLookupPerformed: false,
      hexComparePerformed: false,
      charListRequested: true,
      insertedKeySource: 'uninitialized-local-buffer',
      continuedAfterFailure: false,
    };
  }
  if (!dbKeyAvailable) {
    return {
      errorSent: true,
      dbLookupPerformed: true,
      hexComparePerformed: true,
      charListRequested: false,
      insertedKeySource: null,
      continuedAfterFailure: true,
    };
  }
  return {
    errorSent: !keyMatches,
    dbLookupPerformed: true,
    hexComparePerformed: true,
    charListRequested: keyMatches,
    insertedKeySource: keyMatches ? 'decoded-local-buffer' : null,
    continuedAfterFailure: !keyMatches,
  };
}

function modelMuxPacketRead({ readResult, declaredLength, magic }) {
  if (readResult < 0) return -2;
  if (readResult === 0) return -1;
  if (readResult <= 9) return -3;
  if (declaredLength + 8 !== readResult) return -3;
  const validLength = (((declaredLength - 4) & 0xffff) <= 500);
  if (!validLength || magic !== 0xb38c) return -3;
  return 0;
}

function modelZoneInfo({ requestedZone, status, zoneType, globalOffset }) {
  const lookupZone = status === 3 && requestedZone === 520 ? 599 : requestedZone;
  const groupMapped = lookupZone === 410 || zoneType === 0;
  const mappedZone = groupMapped ? Math.trunc(lookupZone / 100) * 100 + 99 : lookupZone;
  return {
    lookupZone,
    groupMapped,
    mappedZone,
    outputPort: (mappedZone + globalOffset) & 0xffff,
  };
}

function modelEnterZoneSequence({
  existingSession,
  charIdSessionPresent,
  sessionAllocated,
  takeoverOccursBeforeAuth,
  readPlayerOk = true,
  ticketValid,
  spawnCreated,
  reconnect,
}) {
  if (existingSession) return { result: 6, path: 'existing-session-rejected', sideEffects: [] };
  const sideEffects = [];
  if (charIdSessionPresent && takeoverOccursBeforeAuth) {
    sideEffects.push(
        'send_InformForcedDisconnect',
        'disconnect_existing_session',
        'add_session',
    );
  }
  if (!sessionAllocated) {
    return { result: 7, path: 'session-alloc-failed', sideEffects };
  }
  if (!readPlayerOk) {
    return { result: 9, path: 'read-player-failed', sideEffects };
  }
  if (!ticketValid) {
    return {
      result: 13,
      path: charIdSessionPresent ? 'takeover-before-auth-then-ticket-failed' : 'ticket-failed',
      sideEffects: [...sideEffects, 'auth-fail', 'delete_session', 'delete_player'],
    };
  }
  sideEffects.push('auth-pass');
  if (!spawnCreated) {
    return {
      result: 7,
      path: 'spawn-failed',
      sideEffects: [...sideEffects, 'delete_session', 'delete_player'],
    };
  }
  return {
    result: 0,
    path: reconnect ? 'reconnect-existing-player' : 'new-player-enter',
    sideEffects: [
      ...sideEffects,
      ...(reconnect
        ? ['send_enter_zone', 'send_change_target']
        : [
          'add_player',
          'make_spawn_player',
          'add_spawn',
          'gsend_up_enter_zone',
          'send_enter_zone',
          'process_make_player_ghost',
        ]),
    ],
  };
}

const CLIENT_SPAN_SPECS = Object.freeze([
  {
    id: 'login_scheduler',
    start: 0x00456f20,
    end: 0x00457122,
    role: 'login timer scheduler and 2s retry branch',
  },
  {
    id: 'login_response',
    start: 0x004573b0,
    end: 0x0045752e,
    role: '0x0033 response decode, UI result map, key copy and 30s timer',
  },
  {
    id: 'create_char_builder',
    start: 0x00440460,
    end: 0x00440603,
    role: '0x8341 create-character builder',
  },
  {
    id: 'delete_char_builder',
    start: 0x00440610,
    end: 0x0044066e,
    role: '0x8026 delete-character builder',
  },
  {
    id: 'delete_char_response',
    start: 0x00442240,
    end: 0x00442366,
    role: '0x0039 client delete response and five-slot compaction',
  },
]);

const CLIENT_SPANS = Object.fromEntries(
  CLIENT_SPAN_SPECS.map((spec) => {
    const span = decodeClientSpan(spec.start, spec.end, spec.id);
    assertEqual('decode', `client_span_${spec.id}_exact_boundary`, span.instructions.reduce(
      (cursor, instruction) => Math.max(cursor, instruction.address + instruction.length),
      spec.start,
    ), spec.end);
    assertEqual('decode', `client_span_${spec.id}_invalid_instructions`, span.invalidInstructions, 0);
    return [
      spec.id,
      {
        id: spec.id,
        role: spec.role,
        start: span.start,
        end: span.end,
        bytes: span.bytes,
        sha256: span.sha256,
        fileOffset: span.fileOffset,
        invalidInstructions: span.invalidInstructions,
        exactBoundary: true,
        instructions: compactInstructionRows(span.instructions),
      },
    ];
  }),
);

const ZONED_FUNCTION_NAMES = Object.freeze([
  'DoUpCreateChar',
  'DoUpCreateChar2',
  'process_up_create_char',
  'create_newchar',
  'DoUpDeleteChar',
  'mark_char_deleted',
  'read_charlist',
  'process_UpGetCharList',
  'read_lastchar',
  'DoUpGetCharList2',
  'DoUpGetCharList3',
  'read_lastchar',
  'is_public_certification_key',
  'get_user_certification_key',
  'find_certified_uid',
  'insert_certified_uid',
  'DoUpEnterZone',
  'DoUpEnterZone2',
  'process_UpEnterZone',
  'send_enter_zone',
  'disconnect_existing_session',
  'find_session_charid',
  'make_spawn_player',
  'DoUpGetZoneInfo',
  'get_zone_ip_port',
  'get_zone_type',
  'get_zoneid_for_position',
  'check_zone_status',
  'DoUpValidCharacterName',
  'DoUpValidCharacterName2',
  'DoCreateChar',
  'DoDeleteChar',
  'DoCharList2',
  'DoEndOfCharList',
  'DoErrCharList',
  'DoZoneInfo',
  'DoEnterZone',
].filter((name, index, values) => values.indexOf(name) === index));

const MUX_FUNCTION_NAMES = Object.freeze([
  'is_valid_pkt',
  'init_queue',
  'commit_enq',
  'commit_deq',
  'arrange_q',
  'get_deq_pos',
  'get_deq_pos_clnt',
  'process_parent_pkt',
  'process_child_pkt',
  'process_parent_q',
  'process_child_q',
  'skip_to_magic_number',
  'skip_to_routing_tag',
  'readn',
  'writen',
  'incoming_bytes',
]);

function decodeElfFunctionSet(elf, names, category) {
  return Object.fromEntries(
    names.map((name) => {
      const span = decodeElfSymbolSpan(elf, name);
      assertEqual('decode', `${category}_${name}_invalid_instructions`, span.invalidInstructions, 0);
      const finalInstruction = span.instructions[span.instructions.length - 1];
      assert(
        'decode',
        `${category}_${name}_last_instruction`,
        finalInstruction.address + finalInstruction.length === Number.parseInt(span.end, 16),
        `${hex(finalInstruction.address + finalInstruction.length)} == ${span.end}`,
      );
      return [
        name,
        {
          symbol: name,
          start: span.start,
          end: span.end,
          bytes: span.bytes,
          sha256: span.sha256,
          fileOffset: span.fileOffset,
          invalidInstructions: span.invalidInstructions,
          exactBoundary: true,
          instructions: compactInstructionRows(span.instructions),
        },
      ];
    }),
  );
}

const zonedSpans = decodeElfFunctionSet(zonedElf, ZONED_FUNCTION_NAMES, 'zoned');
const muxSpans = decodeElfFunctionSet(muxElf, MUX_FUNCTION_NAMES, 'mux');

function collectCallEdges(spanMap, elf) {
  const edges = [];
  for (const [caller, span] of Object.entries(spanMap)) {
    for (const instruction of span.instructions) {
      if (instruction.mnemonic !== 'call') continue;
      const target = instruction.target === null ? null : Number.parseInt(instruction.target, 16);
      edges.push({
        caller,
        site: instruction.address,
        target: target === null ? null : hex(target),
        targetSymbols: target === null ? [] : elf.symbolNamesAt(target),
        bytes: instruction.bytes,
      });
    }
  }
  return edges;
}

const zonedCallEdges = collectCallEdges(zonedSpans, zonedElf);
const muxCallEdges = collectCallEdges(muxSpans, muxElf);

function spanIdentity(span) {
  const { instructions, ...identity } = span;
  return {
    ...identity,
    instructionCount: instructions.length,
  };
}

function spanIdentities(spanMap) {
  return Object.fromEntries(
    Object.entries(spanMap).map(([key, span]) => [key, spanIdentity(span)]),
  );
}

const clientSpanIdentities = Object.fromEntries(
  Object.entries(CLIENT_SPANS).map(([key, span]) => [key, spanIdentity(span)]),
);
const zonedSpanIdentities = spanIdentities(zonedSpans);
const muxSpanIdentities = spanIdentities(muxSpans);

const clientAnchorSpecs = Object.freeze([
  ['login_clear_uid', 0x004570ba, 10, 'c705e4e6810000000000', 'scheduler clears global UID before retry call'],
  ['login_call_response', 0x004570ec, 5, 'e8bf020000', 'scheduler calls 0x004573b0'],
  ['login_retry_timer_ms', 0x004570ff, 5, '68d0070000', 'retry delay is 2000 ms'],
  ['login_retry_flag', 0x00457104, 4, 'c6436401', 'retry state flag set at object+0x64'],
  ['login_retry_settimer', 0x00457111, 6, 'ff1578e56600', 'scheduler calls SetTimer via IAT 0x0066e578'],
  ['login_result_cmp12', 0x004573de, 3, '83ff0c', 'response helper special-cases result 12'],
  ['login_success_timer_ms', 0x004574f9, 5, '6830750000', 'success branch arms 30000 ms timer'],
  ['login_success_settimer', 0x00457501, 6, 'ff1578e56600', 'success branch calls SetTimer'],
  ['login_key_generator_call', 0x0045750b, 5, 'e840510a00', 'success branch invokes 0x004fc650'],
  ['login_key_destination', 0x00457518, 5, 'bfa4e68100', 'destination global key buffer is 0x0081e6a4'],
  ['login_key_copy', 0x0045751d, 2, 'f3a5', 'copies 16 dwords / 64 bytes of key material'],
  ['create_builder_magic', 0x004405d2, 7, '66c744240c8cb3', 'create builder writes magic 0xb38c'],
  ['create_builder_length', 0x004405d9, 7, '66c744240e5c00', 'create builder declared length is 0x005c'],
  ['create_builder_opcode', 0x004405e0, 7, '66c74424104183', 'create builder opcode is 0x8341'],
  ['create_builder_bytes', 0x004405ef, 2, '6a60', 'create builder sends 96 wire bytes'],
  ['delete_builder_magic', 0x00440641, 7, '66c74424008cb3', 'delete builder writes magic 0xb38c'],
  ['delete_builder_length', 0x00440648, 7, '66c74424021000', 'delete builder declared length is 0x0010'],
  ['delete_builder_opcode', 0x0044064f, 7, '66c74424042680', 'delete builder opcode is 0x8026'],
  ['delete_builder_bytes', 0x0044065e, 2, '6a14', 'delete builder sends 20 wire bytes'],
  ['delete_response_result', 0x0044224a, 3, '8b4810', 'response reads result at packet+0x10'],
  ['delete_response_resource', 0x0044225f, 2, '6a15', 'client requests resource id 0x15'],
  ['delete_response_resource_call', 0x00442261, 5, 'e85a150800', 'calls 0x004c37c0 for resource 0x15'],
  ['delete_response_loop5', 0x004422a7, 8, 'c744241405000000', 'response scans five slots'],
  ['delete_response_charid_cmp', 0x004422b6, 3, '3b500c', 'slot comparison uses CharID'],
  ['delete_response_stride', 0x004422ff, 6, '81c6dc000000', 'slot stride is 0xdc'],
  ['delete_response_loop_branch', 0x00442341, 2, '75d4', 'five-slot loop continues'],
  ['delete_response_clear55', 0x0044234b, 5, 'b937000000', 'clears 55 dwords / one 220-byte tail slot'],
  ['delete_response_refresh_call', 0x00442357, 5, 'e88437ffff', 'calls 0x00435ae0(0) after compaction'],
  ['login_result_jump_targets', 0x00457530, 16, '8f74450096744500887445009d744500', 'four error UI targets'],
  ['login_result_jump_map', 0x00457540, 11, '0003030300010303000002', 'results 1..11 jump indexes'],
]);

const clientByteAnchors = clientAnchorSpecs.map(([id, address, length, expectedHex, meaning]) =>
  clientAnchor(id, address, length, expectedHex, meaning),
);

const zonedAnchorSpecs = Object.freeze([
  ['create2_copy60', 0x080e1116, 2, '6a3c', 'mode-1 wrapper copies 60 bytes of request'],
  ['create2_name_pointer', 0x080e1133, 3, '83c039', 'Unicode name source pointer is request+0x39'],
  ['create2_call_process', 0x080e1140, 5, 'e807000000', 'wrapper calls process_up_create_char'],
  ['create_ascii_gate', 0x080e116e, 5, 'e809ecffff', 'calls is_invalid_char_in_name'],
  ['create_unicode_gate', 0x080e1192, 5, 'e8f5ebffff', 'calls is_invalid_char_in_unicode_name'],
  ['create_unicode_cmp1', 0x080e119c, 3, '83f801', 'Unicode invalid gate compares return strictly to 1'],
  ['create_abuse_gate', 0x080e11c0, 5, 'e867edffff', 'calls is_abuse_in_name'],
  ['create_duplicate_gate', 0x080e11e6, 5, 'e855f1ffff', 'calls is_existing_unicode_name'],
  ['create_player_zero', 0x080e1207, 5, '6838f40000', 'zeroes 62520-byte player record'],
  ['create_mode_cmp', 0x080e1247, 4, '837d1000', 'mode argument selects name copy width'],
  ['create_mode_branch', 0x080e124b, 2, '7523', 'non-zero mode skips the 24-byte alternate-name branch'],
  ['create_ascii_copy24', 0x080e122c, 2, '6a18', 'unconditionally copies the 24-byte primary ASCII name'],
  ['create_unicode_copy34', 0x080e1273, 2, '6a22', 'mode 1 copies 34-byte Unicode name'],
  ['create_skillexp', 0x080e1317, 5, 'e8d0db0100', 'calls calc_req_skillexp'],
  ['create_warexp', 0x080e13e6, 5, 'e8d151feff', 'calls calc_req_warexp'],
  ['create_base_status', 0x080e1400, 5, 'e84bfbffff', 'calls is_valid_base_status'],
  ['create_error4', 0x080e140e, 10, 'c785980bffff04000000', 'base-status failure returns result 4'],
  ['create_default_skill', 0x080e143e, 5, 'e8255ef9ff', 'calls set_default_skill'],
  ['create_default_stat', 0x080e1450, 5, 'e8e34ef9ff', 'calls set_default_stat'],
  ['create_default_faction', 0x080e1462, 5, 'e88950f9ff', 'calls set_default_faction'],
  ['create_default_location', 0x080e147c, 5, 'e85f54f9ff', 'calls set_default_location'],
  ['create_default_item', 0x080e148e, 5, 'e89d58f9ff', 'calls set_default_item'],
  ['create_default_spellbook', 0x080e14a0, 5, 'e89b5ef9ff', 'calls set_default_spellbook'],
  ['create_default_shortcut', 0x080e1520, 5, 'e8f35ef9ff', 'calls set_default_shortcut'],
  ['create_newchar_call', 0x080e153c, 5, 'e86fd6f6ff', 'calls create_newchar'],
  ['create_request_save', 0x080e1553, 5, 'e800bef9ff', 'calls request_save_player'],
  ['create_save_player', 0x080e1565, 5, 'e8a6c1f9ff', 'calls save_player'],
  ['create_response_call', 0x080e15b9, 5, 'e84a060000', 'success/failure tail calls DoCreateChar'],
  ['delete_mark_call', 0x080e15ea, 5, 'e855e8f6ff', 'calls mark_char_deleted'],
  ['delete_mark_cmp1', 0x080e15f4, 3, '83f801', 'only mark_char_deleted == 1 is success'],
  ['delete_error3', 0x080e160f, 7, 'c745e803000000', 'mark failure returns result 3'],
  ['delete_success0', 0x080e162c, 7, 'c745e800000000', 'mark success returns result 0'],
  ['delete_guild_flag', 0x080e1648, 5, '6683781000', 'u16 request+0x10 gates guild forwarding'],
  ['delete_guild_copy20', 0x080e1652, 2, '6a14', 'guild forward copies 20-byte request'],
  ['delete_guild_call', 0x080e1670, 5, 'e8cbb20300', 'calls GDoUpDeleteCharGuildMember'],
  ['mark_sql_anchor', 0x0804fe73, 5, '68600d1408', 'mark_char_deleted uses SQL template 0x08140d60'],
  ['mark_mysql_query', 0x0804fe96, 5, 'e831570e00', 'calls mysql_query'],
  ['mark_query_fail', 0x0804fea2, 2, '7430', 'query failure returns 0'],
  ['mark_return1', 0x0804ffbd, 5, 'b801000000', 'post-query completion returns 1'],
  ['read_charlist_limit_cmp', 0x0804d962, 7, '83bde0dfffff05', 'compares row count with five'],
  ['read_charlist_clamp', 0x0804d97e, 10, 'c785e0dfffff05000000', 'clamps result count to five'],
  ['charlist_zero_big', 0x080e063b, 5, '6818c50400', 'process_UpGetCharList zeroes 312600 bytes'],
  ['charlist_read_call', 0x080e065e, 5, 'e8d1d1f6ff', 'calls read_charlist'],
  ['charlist_transport_zero', 0x080e06c1, 2, '6a22', 'response slot name area zeroed for 34 bytes'],
  ['charlist_slot_lang', 0x080e06f6, 5, '0fb744020c', 'reads language tag at slot+0xc'],
  ['charlist_request_lang_cmp', 0x080e06fb, 3, '3b4510', 'compares slot+0xc against request language tag'],
  ['charlist_ascii_branch', 0x080e06fe, 2, '754c', 'mismatch jumps to Unicode branch'],
  ['charlist_ascii_copy24', 0x080e0703, 2, '6a18', 'ASCII branch copies 24 bytes'],
  ['charlist_ascii_tag0', 0x080e0741, 9, '66c7851a3afbff0000', 'ASCII branch writes output tag 0'],
  ['charlist_unicode_copy34', 0x080e074f, 2, '6a22', 'Unicode branch copies 34 bytes'],
  ['charlist_unicode_tag', 0x080e07b1, 7, '6689851a3afbff', 'Unicode branch writes slot language tag'],
  ['charlist_zone_map', 0x080e0afb, 5, 'e8b0630000', 'calls get_zoneid_for_position'],
  ['charlist_lookcode_bound', 0x080e0c18, 4, '837dec1f', 'lookcode loop compares index with 31'],
  ['charlist_lookcode_branch', 0x080e0c1c, 2, '7e22', 'only index >31 sends DoCharList2'],
  ['charlist_response_call', 0x080e0c2b, 5, 'e8280e0000', 'calls DoCharList2 after 32 lookcodes'],
  ['charlist_item_lookcode', 0x080e0cb8, 5, 'e82f7cfaff', 'calls itemid_to_lookcode'],
  ['charlist_lastchar_call', 0x080e0cea, 5, 'e865dcf6ff', 'calls read_lastchar'],
  ['charlist_end_call', 0x080e0d10, 5, 'e8d30d0000', 'calls DoEndOfCharList'],
  ['getchar3_public_gate', 0x080e0d5c, 5, 'e8b7e6f6ff', 'calls is_public_certification_key'],
  ['getchar3_public_jump', 0x080e0d69, 6, '0f8489010000', 'public key jumps directly to 0x080e0ef8'],
  ['getchar3_db_key', 0x080e0d7f, 5, 'e8d8e6f6ff', 'calls get_user_certification_key'],
  ['getchar3_db_error', 0x080e0d9b, 5, 'e8d80d0000', 'lookup failure emits DoErrCharList and continues'],
  ['getchar3_hex_cutoff', 0x080e0de3, 3, '803860', 'hex decoder cutoff is 0x60'],
  ['getchar3_hex_digits', 0x080e0df7, 7, '83ad04ffffff30', 'hex branch subtracts 0x30'],
  ['getchar3_hex_letters', 0x080e0e0f, 7, '83ad04ffffff57', 'hex branch subtracts 0x57'],
  ['getchar3_memcmp64', 0x080e0eab, 2, '6a40', 'compares 64 decoded bytes'],
  ['getchar3_process_call', 0x080e0f0a, 5, 'e80df7ffff', 'calls process_UpGetCharList'],
  ['getchar3_insert_call', 0x080e0f24, 5, 'e8d7e8f6ff', 'calls insert_certified_uid mode 0'],
  ['getchar3_replace_call', 0x080e0f44, 5, 'e8b7e8f6ff', 'falls back to insert_certified_uid mode 1'],
  ['cert_key_sql', 0x0804f475, 5, '6880071408', 'cert key query uses SQL 0x08140780'],
  ['cert_key_mysql', 0x0804f498, 5, 'e82f610e00', 'calls mysql_query'],
  ['cert_key_copy128', 0x0804f5fa, 5, '6880000000', 'copies 128 bytes'],
  ['insert_cert_template', 0x0804f885, 5, '68e0081408', 'uses SQL template 0x081408e0'],
  ['insert_cert_mode', 0x0804f84f, 4, '837d1000', 'mode 0 insert, mode 1 replace'],
  ['insert_cert_query', 0x0804f8a8, 5, 'e81f5d0e00', 'calls mysql_query'],
  ['insert_cert_return1', 0x0804f9cd, 5, 'b801000000', 'query success returns 1'],
  ['enter_alloc_session', 0x0806b831, 5, '68243f0000', 'allocates 16164-byte session'],
  ['enter_takeover_lookup', 0x0806b8ec, 5, 'e86bbc0000', 'calls find_session_charid'],
  ['enter_takeover_inform', 0x0806b921, 5, 'e8aeb70700', 'sends forced disconnect before auth'],
  ['enter_takeover_disconnect', 0x0806b931, 5, 'e85afcffff', 'disconnects existing session before auth'],
  ['enter_add_session', 0x0806b93f, 5, 'e898bd0000', 'calls add_session'],
  ['enter_read_player', 0x0806b9e9, 5, 'e8facf0000', 'calls read_player'],
  ['enter_public_ticket', 0x0806b9fc, 5, 'e8173afeff', 'calls is_public_certification_key'],
  ['enter_find_ticket', 0x0806ba1f, 5, 'e8083cfeff', 'calls find_certified_uid'],
  ['enter_memcmp64', 0x0806bb85, 5, 'e856e3fdff', 'compares 64 ticket bytes'],
  ['enter_add_player', 0x0806bf3c, 5, 'e81fbb0000', 'calls add_player'],
  ['enter_make_spawn', 0x0806bf4a, 5, 'e829d60100', 'calls make_spawn_player'],
  ['enter_add_spawn', 0x0806bf67, 5, 'e8fcc80100', 'calls add_spawn'],
  ['enter_gamed_startuse', 0x0806c00b, 5, 'e88c440000', 'calls gsend_up_enter_zone'],
  ['enter_send_new', 0x0806c02f, 5, 'e814a70700', 'new enter sends enter-zone'],
  ['enter_ghost', 0x0806c059, 5, 'e892cc0a00', 'calls process_make_player_ghost'],
  ['enter_send_reconnect', 0x0806c348, 5, 'e8fba30700', 'reconnect path sends enter-zone'],
  ['enter_change_target', 0x0806c369, 5, 'e832b00700', 'reconnect path sends change-target'],
  ['enter_zone520_cmp', 0x0806bcd4, 9, '6681b8e40b00000802', 'compares forced zone with 520'],
  ['enter_zone503_cmp', 0x0806bce3, 10, '813d70731608f7010000', 'compares global server id with 503'],
  ['enter_zone599_cmp', 0x0806bd2b, 7, '813c1057020000', 'compares zone id with 599'],
  ['send_enter_zero76', 0x080e6770, 2, '6a4c', 'send_enter_zone zeroes 76 bytes'],
  ['send_enter_x', 0x080e67a4, 6, '8b8054010000', 'copies spawn+0x154'],
  ['send_enter_y', 0x080e67b0, 6, '8b8058010000', 'copies spawn+0x158'],
  ['send_enter_z', 0x080e67bc, 6, '8b805c010000', 'copies spawn+0x15c'],
  ['send_enter_name32', 0x080e67ef, 2, '6a20', 'copies 32-byte zone name'],
  ['send_enter_wrap', 0x080e682f, 5, 'e8e8f6ffff', 'calls DoEnterZone'],
  ['zoneinfo_status_test', 0x0806c79e, 4, '803c0203', 'checks zone_status_table entry against 3'],
  ['zoneinfo_520_test', 0x0806c7ab, 5, '3d08020000', 'compares requested zone with 520'],
  ['zoneinfo_lookup_normal', 0x0806c7c8, 5, 'e8df970700', 'lookup uses requested zone'],
  ['zoneinfo_lookup_599', 0x0806c7e7, 5, 'e8c0970700', 'status 3 plus 520 forces lookup 599'],
  ['zoneinfo_lookup_other', 0x0806c80a, 5, 'e89d970700', 'non-3 status looks up requested zone'],
  ['zoneinfo_sscanf', 0x0806c831, 5, '68db701408', 'parses IPv4 and port'],
  ['zoneinfo_response', 0x0806c8c8, 5, 'e8bf950700', 'calls DoZoneInfo'],
  ['zoneip_410_test', 0x080e5fcc, 7, '817d089a010000', 'zone 410 enters group mapping'],
  ['zoneip_type_test', 0x080e5fdb, 5, 'e8f80f0000', 'calls get_zone_type'],
  ['zoneip_magic', 0x080e5fec, 7, 'c745fc1f85eb51', 'division magic 0x51eb851f'],
  ['zoneip_plus99', 0x080e6015, 3, '83c063', 'group formula adds 99'],
  ['zoneip_global_add', 0x080e6021, 7, '6603154c9a3e08', 'adds u16 global at 0x083e9a4c'],
  ['check_zone_status_const', 0x080e5e84, 5, 'b801000000', 'check_zone_status always returns 1'],
  ['name1_upper', 0x080e048c, 5, 'e863a2f6ff', 'legacy validation uppercases name'],
  ['name1_invalid', 0x080e049e, 5, 'e8d9f8ffff', 'calls is_invalid_char_in_name'],
  ['name1_abuse', 0x080e04ca, 5, 'e85dfaffff', 'calls is_abuse_in_name'],
  ['name1_duplicate', 0x080e04ee, 5, 'e875fdffff', 'calls is_existing_name'],
  ['name1_response', 0x080e0519, 5, 'e8cef7ffff', 'calls DoValidCharacterName'],
  ['name2_ascii_copy', 0x080e0556, 5, 'e8f59bf6ff', 'copies 24-byte ASCII name to stack'],
  ['name2_unicode_invalid', 0x080e059a, 5, 'e8edf7ffff', 'calls is_invalid_char_in_unicode_name'],
  ['name2_unicode_cmp1', 0x080e05a4, 3, '83f801', 'Unicode invalid gate compares strictly to 1'],
  ['name2_abuse', 0x080e05c3, 5, 'e864f9ffff', 'calls is_abuse_in_name with ASCII buffer'],
  ['name2_duplicate', 0x080e05e6, 5, 'e855fdffff', 'checks only is_existing_unicode_name'],
  ['name2_response', 0x080e0611, 5, 'e8d6f6ffff', 'calls DoValidCharacterName'],
  ['resp_create_magic', 0x080e1c5e, 6, '66c740048cb3', 'DoCreateChar writes magic'],
  ['resp_create_length', 0x080e1c67, 6, '66c740061000', 'DoCreateChar declared length 16'],
  ['resp_create_opcode', 0x080e1c70, 6, '66c740083800', 'DoCreateChar opcode 0x0038'],
  ['resp_delete_magic', 0x080e1cee, 6, '66c740048cb3', 'DoDeleteChar writes magic'],
  ['resp_delete_length', 0x080e1cf7, 6, '66c740061000', 'DoDeleteChar declared length 16'],
  ['resp_delete_opcode', 0x080e1d00, 6, '66c740083900', 'DoDeleteChar opcode 0x0039'],
  ['resp_charlist_copy', 0x080e1a97, 5, '68dc000000', 'DoCharList2 copies 220 bytes'],
  ['resp_charlist_length', 0x080e1aba, 6, '66c74006d800', 'DoCharList2 declared length 216'],
  ['resp_charlist_opcode', 0x080e1ac3, 6, '66c74008fa00', 'DoCharList2 opcode 0x00fa'],
  ['resp_end_copy', 0x080e1b27, 2, '6a10', 'DoEndOfCharList copies 16 bytes'],
  ['resp_end_length', 0x080e1b47, 6, '66c740060c00', 'DoEndOfCharList declared length 12'],
  ['resp_end_opcode', 0x080e1b50, 6, '66c740083700', 'DoEndOfCharList opcode 0x0037'],
  ['resp_err_copy', 0x080e1bb7, 2, '6a10', 'DoErrCharList copies 16 bytes'],
  ['resp_err_length', 0x080e1bd7, 6, '66c740060c00', 'DoErrCharList declared length 12'],
  ['resp_err_opcode', 0x080e1be0, 6, '66c740083b00', 'DoErrCharList opcode 0x003b'],
  ['resp_zoneinfo_copy', 0x080e5ecb, 2, '6a10', 'DoZoneInfo copies 16 bytes'],
  ['resp_zoneinfo_length', 0x080e5eeb, 6, '66c740060c00', 'DoZoneInfo declared length 12'],
  ['resp_zoneinfo_opcode', 0x080e5ef4, 6, '66c740083a00', 'DoZoneInfo opcode 0x003a'],
  ['resp_enter_copy', 0x080e5f5b, 2, '6a4c', 'DoEnterZone copies 76 bytes'],
  ['resp_enter_length', 0x080e5f7b, 6, '66c740064800', 'DoEnterZone declared length 72'],
  ['resp_enter_opcode', 0x080e5f84, 6, '66c740080400', 'DoEnterZone opcode 0x0004'],
]);

const zonedByteAnchors = zonedAnchorSpecs.map(([id, address, length, expectedHex, meaning]) =>
  elfAnchor(zonedElf, id, address, length, expectedHex, meaning),
);

const muxAnchorSpecs = Object.freeze([
  ['validpkt_length', 0x0804a0e4, 4, '0fb74206', 'reads declared length at wire+6'],
  ['validpkt_sub4', 0x0804a0e8, 5, '05fcff0000', 'subtracts 4 from declared length'],
  ['validpkt_max500', 0x0804a0ed, 4, '663df401', 'unsigned compare against 500'],
  ['validpkt_magic', 0x0804a0f3, 6, '66817a048cb3', 'compares magic 0xb38c at wire+4'],
  ['queue_capacity', 0x0804ad6a, 5, 'b800000200', 'default queue capacity 131072'],
  ['queue_clear_full', 0x0804ad74, 7, 'c7430c00000000', 'initial full flag at queue+12'],
  ['queue_malloc', 0x0804ad90, 5, 'e88fa00000', 'calls malloc'],
  ['queue_bufoffset', 0x0804ada6, 3, '83c004', 'buffer pointer stored four bytes after allocation'],
  ['enq_capacity_cmp', 0x0804ae1b, 2, '3902', 'compares tail+size with capacity'],
  ['enq_strict_ge', 0x0804ae1d, 2, '7d19', 'strict >= triggers bound-overflow'],
  ['enq_wrap', 0x0804ae41, 2, '29c8', 'wraps tail by subtracting capacity'],
  ['enq_fullflag', 0x0804ae4e, 7, 'c7420c01000000', 'sets fullFlag when tail equals head'],
  ['deq_fullflag_test', 0x0804afe9, 4, '837b0c00', 'checks fullFlag'],
  ['deq_clear_headtail', 0x0804b04c, 7, 'c7430800000000', 'clears tail on underflow/empty'],
  ['deq_clear_fullflag', 0x0804b05a, 7, 'c7430c00000000', 'clears fullFlag on completion'],
  ['arrange_compact_limit', 0x0804ac71, 5, '3d00020000', 'head<tail compact threshold 512'],
  ['arrange_wrap_limit', 0x0804ace2, 5, '3d00020000', 'wrapped interval threshold 512'],
  ['arrange_flush', 0x0804ad52, 7, 'c7430c00000000', 'corrupt queue flush clears fullFlag'],
  ['deqpos_tag6', 0x0804ae69, 3, '83c106', 'routed view starts at offset 6'],
  ['deqpos_copy_cap', 0x0804aea2, 6, '81f900020000', 'single dequeue view copy capped at 512'],
  ['deqclnt_tag2', 0x0804af21, 3, '83c102', 'client view starts at offset 2'],
  ['deqclnt_xor_first', 0x0804af43, 4, '0fb64702', 'reads byte at buffer+2 for XOR'],
  ['deqclnt_xor_apply', 0x0804af47, 3, '320411', 'XOR-decodes routing prefix byte 0'],
  ['deqclnt_xor_second', 0x0804af62, 4, '0fb64703', 'reads byte at buffer+3 for XOR'],
  ['deqclnt_xor_apply2', 0x0804af66, 4, '32441101', 'XOR-decodes routing prefix byte 1'],
  ['parentpkt_read532', 0x08049827, 5, '6814020000', 'parent packet read request is 532 bytes'],
  ['parentpkt_min10', 0x08049880, 3, '83fa09', 'requires read count > 9'],
  ['parentpkt_declared', 0x08049885, 5, '0fb7442406', 'reads declared length from stack packet+6'],
  ['parentpkt_add8', 0x0804988a, 3, '83c008', 'compares declared+8 to read count'],
  ['parentpkt_findroute', 0x080498e1, 3, 'ff3424', 'uses routing tag for find_sk'],
  ['parentpkt_write', 0x0804992d, 5, 'e80e040100', 'writes declared+8 bytes to child'],
  ['childpkt_read532', 0x08049fe7, 5, '6814020000', 'child packet read request is 532 bytes'],
  ['childpkt_min10', 0x0804a040, 3, '83fa09', 'requires read count > 9'],
  ['childpkt_declared', 0x0804a045, 5, '0fb7442406', 'reads declared length from stack packet+6'],
  ['childpkt_add8', 0x0804a04a, 3, '83c008', 'compares declared+8 to read count'],
  ['childpkt_write', 0x0804a0b2, 5, 'e889fc0000', 'writes declared+8 bytes to parent'],
  ['parentq_route_missing', 0x08048a26, 5, 'e8f5130000', 'calls find_sk for parent queue routing'],
  ['parentq_a002_filter', 0x08048932, 6, '66817e0802a0', 'special route-0 filter tests opcode 0xa002'],
  ['parentq_select_timeout', 0x08048ac9, 8, 'c744241810270000', 'select timeout is 10000 ms'],
  ['parentq_select', 0x08048adb, 5, 'e880160100', 'calls select'],
  ['readn_loop', 0x0804a1f4, 2, '85db', 'loops until remaining becomes zero'],
  ['readn_syscall', 0x0804a1fb, 5, 'e810fb0000', 'calls read'],
  ['writen_msgnosignal', 0x0804a290, 5, '6800400000', 'send flag is MSG_NOSIGNAL 0x4000'],
  ['writen_send', 0x0804a298, 5, 'e883140100', 'calls send'],
  ['writen_eintr', 0x0804a2ab, 3, '833804', 'treats errno 4 as retryable'],
  ['writen_eagain', 0x0804a2b0, 3, '83380b', 'treats errno 11 as retryable'],
  ['incoming_ioctl', 0x0804a136, 5, '681b540000', 'FIONREAD ioctl request is 0x541b'],
  ['incoming_call', 0x0804a13f, 5, 'e8acff0000', 'calls ioctl'],
  ['incoming_error', 0x0804a151, 5, '6874cb0908', 'ioctl failure logs and returns 0'],
  ['skipmagic_lookup', 0x0804b345, 5, '6681388cb3', 'scans for magic 0xb38c'],
  ['skipmagic_log', 0x0804b389, 3, 'ff3424', 'passes discarded byte count to logger'],
  ['skiproute_add4', 0x0804b3c3, 3, '83c104', 'routed scan advances by four-byte route prefix'],
  ['skiproute_magic', 0x0804b3e3, 5, '6681388cb3', 'scans for magic at buffer+4'],
  ['skiproute_min6', 0x0804b41a, 3, '83f805', 'routed scan requires at least six bytes'],
]);

const muxByteAnchors = muxAnchorSpecs.map(([id, address, length, expectedHex, meaning]) =>
  elfAnchor(muxElf, id, address, length, expectedHex, meaning),
);

const e85Opcodes = dependencies.e85_opcode_registry.processes.zoned.registered;
const e85Bindings = [
  ['0x8024', 'DoUpGetCharList2', 0x080e0d1c],
  ['0x8025', 'DoUpCreateChar', 0x080e10e8],
  ['0x8026', 'DoUpDeleteChar', 0x080e15c4],
  ['0x8027', 'DoUpGetZoneInfo', 0x0806c784],
  ['0x8001', 'DoUpEnterZone', 0x0806b778],
  ['0x8065', 'DoUpGetCharList3', 0x080e0d44],
  ['0x8066', 'DoUpEnterZone2', 0x0806b798],
  ['0x8341', 'DoUpCreateChar2', 0x080e1108],
  ['0xa014', 'DoUpValidCharacterName', 0x080e0460],
  ['0xa06f', 'DoUpValidCharacterName2', 0x080e0524],
].map(([opcode, name, address]) => {
  const entry = e85Opcodes.find((candidate) => candidate.opcode === opcode);
  assert('registry', `e85_opcode_${opcode}_present`, Boolean(entry), opcode);
  assertEqual('registry', `e85_opcode_${opcode}_handler_count`, entry.handlers.length, 1);
  const handler = entry.handlers[0];
  assertEqual('registry', `e85_opcode_${opcode}_handler_name`, handler.name, name);
  assertEqual('registry', `e85_opcode_${opcode}_handler_address`, handler.address, address);
  const symbol = zonedElf.symbolByName(name);
  assertEqual('registry', `e85_opcode_${opcode}_symbol_size`, handler.symbolSize, symbol.size);
  const decodedSpan = zonedSpans[name];
  assert('registry', `e85_opcode_${opcode}_decoded_span_present`, Boolean(decodedSpan), name);
  assertEqual(
    'registry',
    `e85_opcode_${opcode}_decoded_span_sha256`,
    handler.symbolSpanSha256,
    decodedSpan.sha256,
  );
  return {
    opcode,
    handler: name,
    address: hex(address),
    end: decodedSpan.end,
    symbolSize: symbol.size,
    symbolSpanSha256: decodedSpan.sha256,
    registrySpanSha256: handler.symbolSpanSha256,
  };
});

const e95ByName = Object.fromEntries(
  dependencies.e95_downlink_registry.constructors.map((entry) => [entry.symbol, entry]),
);
const e95ResponseBindings = [
  [
    'DoCreateChar',
    '0x0038',
    20,
    ['0x080e1425@process_up_create_char', '0x080e15b9@process_up_create_char'],
  ],
  [
    'DoDeleteChar',
    '0x0039',
    20,
    ['0x080e1620@DoUpDeleteChar', '0x080e163d@DoUpDeleteChar'],
  ],
  ['DoCharList2', '0x00fa', 220, ['0x080e0c2b@process_UpGetCharList']],
  ['DoEndOfCharList', '0x0037', 16, ['0x080e0d10@process_UpGetCharList']],
  ['DoErrCharList', '0x003b', 16, ['0x080e0d9b@DoUpGetCharList3', '0x080e0eee@DoUpGetCharList3']],
  ['DoZoneInfo', '0x003a', 16, ['0x0806c8c8@DoUpGetZoneInfo']],
  ['DoEnterZone', '0x0004', 76, ['0x080e682f@send_enter_zone']],
  ['DoValidCharacterName', '0xa015', 16, ['0x080e0519@DoUpValidCharacterName', '0x080e0611@DoUpValidCharacterName2']],
].map(([symbol, opcode, wireBytes, expectedCallers]) => {
  const entry = e95ByName[symbol];
  assert('registry', `e95_${symbol}_present`, Boolean(entry), symbol);
  assertEqual('registry', `e95_${symbol}_opcode`, entry.opcode, opcode);
  assertEqual('registry', `e95_${symbol}_capacity`, entry.copyCapacityBytes, wireBytes);
  const callerSites = (entry.directCallerSites || []).map(
    (caller) => `${caller.site}@${caller.owner}`,
  );
  assertDeepEqual('registry', `e95_${symbol}_callers`, callerSites, expectedCallers);
  return {
    symbol,
    opcode,
    wireBytes,
    declaredLength: wireBytes - 4,
    process: entry.process,
    directCallerSites: entry.directCallerSites,
  };
});

const e95CrossServiceBindings = [
  [
    'GDoUpDeleteCharGuildMember',
    '0xa045',
    20,
    [
      '0x080e1670@DoUpDeleteChar',
      '0x080e18e0@process_deleted_guild_char',
    ],
  ],
  ['GDoUpEnterZone', '0xa003', 92, ['0x080705e2@gsend_up_enter_zone']],
].map(([symbol, opcode, wireBytes, expectedCallers]) => {
  const entry = e95ByName[symbol];
  assert('registry', `e95_cross_${symbol}_present`, Boolean(entry), symbol);
  assertEqual('registry', `e95_cross_${symbol}_opcode`, entry.opcode, opcode);
  assertEqual('registry', `e95_cross_${symbol}_capacity`, entry.copyCapacityBytes, wireBytes);
  assertDeepEqual(
    'registry',
    `e95_cross_${symbol}_callers`,
    (entry.directCallerSites || []).map((caller) => `${caller.site}@${caller.owner}`),
    expectedCallers,
  );
  return {
    symbol,
    opcode,
    wireBytes,
    declaredLength: wireBytes - 4,
    process: entry.process,
    directCallerSites: entry.directCallerSites,
  };
});

const serverStringSpecs = Object.freeze([
  ['read_charlist_where', zonedElf, 0x081400e0, '%s%lu and ServerID=%u and DeleteTime=0;'],
  ['read_charlist_missing', zonedElf, 0x08140140, 'read_charlist(): character(uid=%d) not exist\n'],
  ['read_charlist_too_many', zonedElf, 0x08140180, 'read_charlist(): too many characters(uid=%d)\n'],
  ['read_lastchar_where', zonedElf, 0x081401cb, '%s%lu and ServerID=%d'],
  ['cert_key_sql', zonedElf, 0x08140780, 'select CertificationKey from Account where UID=%lu'],
  ['find_cert_sql', zonedElf, 0x08140840, 'select CertificationKey from CertifiedUID where UID=%lu and ServerID=%u'],
  ['insert_cert_mode0', zonedElf, 0x081408c2, 'insert'],
  ['insert_cert_mode1', zonedElf, 0x081408c9, 'replace'],
  ['insert_cert_sql', zonedElf, 0x081408e0, "%s into CertifiedUID set ServerID=%u,UID=%lu,CertificationKey='%s'"],
  ['mark_char_sql', zonedElf, 0x08140d60, 'update IChar set DeleteTime=%lu,GuildID=0,GuildMemberID=0,GuildTitle=0 where ServerID=%u and CharID=%lu'],
  ['mux_route_missing', muxElf, 0x0809cea0, 'mux: routing target not found(invalid routing tag? %lx), packet dropped\n'],
  ['mux_parent_abnormal', muxElf, 0x0809cf00, 'abnormal data in parent queue, set queue empty'],
  ['mux_child_partial', muxElf, 0x0809cf40, 'mux: (from child)partial write(%d->%d)\n'],
  ['mux_child_garbage', muxElf, 0x0809cf80, 'garbages on child queue(rt=%lx)\n'],
  ['mux_child_abnormal', muxElf, 0x0809cfc0, 'abnormal data in child queue, set queue empty'],
  ['mux_truncated_up', muxElf, 0x0809d060, 'truncated upward packet(%d->%d)'],
  ['mux_truncated_down', muxElf, 0x0809d080, 'truncated downward packet(%d->%d)'],
  ['mux_invalid_skip', muxElf, 0x0809d240, 'invalid packet skipping %d garbage bytes'],
  ['mux_enq_overflow', muxElf, 0x0809d300, 'commit_enq() queue bound-overflow'],
  ['mux_skip_magic', muxElf, 0x0809d380, 'skip_to_magic_number(): garbage dropped(%d bytes)\n'],
  ['mux_skip_route', muxElf, 0x0809d3c0, 'skip_to_routing_tag(): garbage dropped(%d bytes)\n'],
  ['mux_deq_underflow', muxElf, 0x0809d40e, 'commit_deq() queue underflow'],
  ['mux_arrange_corrupt1', muxElf, 0x0809d42b, 'arrange_q(), queue corrupt, 1'],
  ['mux_arrange_corrupt2', muxElf, 0x0809d449, 'arrange_q(), queue corrupt, 2'],
  ['mux_arrange_flushed', muxElf, 0x0809d467, 'arrange_q(), queue flushed'],
]);

const referenceStrings = serverStringSpecs.map(([id, elf, address, expected]) => {
  const value = readElfCString(elf, address, id);
  assertEqual('strings', `${elf.id}_${id}`, value, expected);
  return {
    id,
    elf: elf.id,
    address: hex(address),
    value,
    bytes: Buffer.byteLength(value, 'latin1') + 1,
    sha256: sha256(Buffer.concat([Buffer.from(value, 'latin1'), Buffer.from([0])])),
  };
});

const clientIatBindings = [
  ['EnableWindow', 0x0066e558],
  ['KillTimer', 0x0066e564],
  ['SetTimer', 0x0066e578],
  ['PostMessageA', 0x0066e504],
  ['SendMessageA', 0x0066e4b4],
  ['strncpy', 0x0066e2d0],
  ['sprintf', 0x0066e2d4],
].map(([name, address]) => {
  const importedName = clientPe.readIatImportName(address, `iat_${name}_${hex(address)}`);
  assertEqual('client-pe', `iat_${name}_${hex(address)}`, importedName, name);
  return {
    name,
    address: hex(address),
    slotValue: hex(readPeDWord(address, `iat_slot_${name}_${hex(address)}`)),
  };
});

const e92FixturePath = path.join(
  projectRoot,
  'gayax-web',
  'output',
  'reverse-e92-protocol-capture',
  'sanitized-session.jsonl',
);
const e92FixtureBytes = fs.readFileSync(e92FixturePath);
const e92FixtureSha256 = sha256(e92FixtureBytes);
assertEqual('fixture', 'e92_fixture_bytes', e92FixtureBytes.length, 32289);
assertEqual(
  'fixture',
  'e92_fixture_sha256',
  e92FixtureSha256,
  '95a3822de18466224e2bb82f27a31c92fe9a305f728b3ac6a3699083fceccbfd',
);
const e92Records = e92FixtureBytes
  .toString('utf8')
  .trim()
  .split(/\r?\n/u)
  .map((line) => JSON.parse(line));
const e92Header = e92Records.find((record) => record.recordType === 'header');
assertEqual('fixture', 'e92_synthetic_only', e92Header.syntheticOnly, true);
assertEqual('fixture', 'e92_live_capture', e92Header.liveCapture, false);
const selectedE92Sequences = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const e92SelectedFrames = selectedE92Sequences.map((sequence) => {
  const frame = e92Records.find(
    (record) => record.recordType === 'frame' && record.sequence === sequence,
  );
  assert('fixture', `e92_sequence_${sequence}_present`, Boolean(frame), `sequence ${sequence}`);
  const wire = Buffer.from(frame.wireHex, 'hex');
  assertEqual('fixture', `e92_sequence_${sequence}_wire_sha`, sha256(wire), frame.wireSha256);
  assertEqual('fixture', `e92_sequence_${sequence}_wire_bytes`, wire.length, frame.wireBytes);
  return {
    sequence,
    symbol: frame.symbol,
    direction: frame.direction,
    opcode: frame.opcode,
    wireBytes: frame.wireBytes,
    declaredLength: frame.lengthField,
    wireSha256: frame.wireSha256,
    wireHex: frame.wireHex,
    syntheticOnly: true,
  };
});

const deterministicModels = {
  caveat:
    '以下输出由 verifier 内的纯 JS 模型计算，用于固化静态指令分支；不是执行原版客户端、zoned 或 mux 的结果。',
  clientLogin: {
    scheduler: {
      uidGlobal: '0x0081e6e4',
      clearsUidBeforeResponseCall: true,
      retryFlagOffset: '0x64',
      retryTimerId: 0x0b,
      retryTimerMs: 2000,
      successTimerId: 0x0a,
      successTimerMs: 30000,
      keyGlobal: '0x0081e6a4',
      keyBytesCopied: 64,
    },
    result0WithUid: modelLoginResponse({
      result: 0,
      uid: 17,
      existingKey: 'aa'.repeat(64),
      responseKey: 'bb'.repeat(64),
    }),
    result0WithZeroUid: modelLoginResponse({
      result: 0,
      uid: 0,
      existingKey: 'aa'.repeat(64),
      responseKey: 'cc'.repeat(64),
    }),
    result12: modelLoginResponse({
      result: 12,
      uid: 17,
      existingKey: 'aa'.repeat(64),
      responseKey: 'dd'.repeat(64),
    }),
    result6: modelLoginResponse({
      result: 6,
      uid: 17,
      existingKey: 'aa'.repeat(64),
      responseKey: 'ee'.repeat(64),
    }),
    resultMap: Array.from({ length: 14 }, (_, result) => ({
      result,
      ...modelLoginErrorCode(result),
    })),
  },
  charList: {
    asciiBranch: modelCharListSlot(
      { languageTag: 7, asciiName: 'A'.repeat(24), unicodeName: 'U'.repeat(17) },
      7,
    ),
    unicodeBranch: modelCharListSlot(
      { languageTag: 7, asciiName: 'A'.repeat(24), unicodeName: 'U'.repeat(17) },
      0,
    ),
  },
  clientDelete: {
    resourceMissing: modelDeleteClient({
      result: 0,
      resourceAvailable: false,
      slots: [{ charId: 1 }, { charId: 2 }, { charId: 3 }, null, null],
      charId: 2,
    }),
    compactMiddle: modelDeleteClient({
      result: 0,
      resourceAvailable: true,
      slots: [{ charId: 1 }, { charId: 2 }, { charId: 3 }, { charId: 4 }, { charId: 5 }],
      charId: 2,
    }),
    nonzeroResult: modelDeleteClient({
      result: 3,
      resourceAvailable: true,
      slots: [{ charId: 1 }, { charId: 2 }, null, null, null],
      charId: 2,
    }),
  },
  createChar: {
    asciiInvalid: modelCreateChar({
      mode: 0,
      asciiInvalid: true,
      unicodeInvalidResult: 0,
      abuse: false,
      unicodeExists: false,
      baseStatusValid: false,
    }),
    unicodeStrictOne: modelCreateChar({
      mode: 1,
      asciiInvalid: false,
      unicodeInvalidResult: 1,
      abuse: false,
      unicodeExists: false,
      baseStatusValid: false,
    }),
    unicodeOtherNonzeroAdmitted: modelCreateChar({
      mode: 1,
      asciiInvalid: false,
      unicodeInvalidResult: 2,
      abuse: false,
      unicodeExists: false,
      baseStatusValid: true,
    }),
    duplicate: modelCreateChar({
      mode: 0,
      asciiInvalid: false,
      unicodeInvalidResult: 0,
      abuse: false,
      unicodeExists: true,
      baseStatusValid: true,
    }),
    baseStatusFailure: modelCreateChar({
      mode: 0,
      asciiInvalid: false,
      unicodeInvalidResult: 0,
      abuse: false,
      unicodeExists: false,
      baseStatusValid: false,
    }),
    successAscii: modelCreateChar({
      mode: 0,
      asciiInvalid: false,
      unicodeInvalidResult: 0,
      abuse: false,
      unicodeExists: false,
      baseStatusValid: true,
    }),
    successUnicode: modelCreateChar({
      mode: 1,
      asciiInvalid: false,
      unicodeInvalidResult: 0,
      abuse: false,
      unicodeExists: false,
      baseStatusValid: true,
    }),
  },
  nameValidation: {
    legacyExistingAscii: modelNameValidation({
      unicodeVariant: false,
      asciiInvalid: false,
      unicodeInvalidResult: 0,
      abuse: false,
      existingAscii: true,
      existingUnicode: false,
    }),
    unicodeVariantIgnoresAsciiDuplicate: modelNameValidation({
      unicodeVariant: true,
      asciiInvalid: false,
      unicodeInvalidResult: 0,
      abuse: false,
      existingAscii: true,
      existingUnicode: false,
    }),
    unicodeStrictOne: modelNameValidation({
      unicodeVariant: true,
      asciiInvalid: false,
      unicodeInvalidResult: 1,
      abuse: false,
      existingAscii: false,
      existingUnicode: false,
    }),
  },
  serverDelete: {
    failure: modelDeleteServer({ markResult: 0, guildFlag: 1, requestBytes: 20 }),
    successNoGuild: modelDeleteServer({ markResult: 1, guildFlag: 0, requestBytes: 20 }),
    successGuild: modelDeleteServer({ markResult: 1, guildFlag: 1, requestBytes: 20 }),
  },
  certification: {
    lowercaseHex: modelCertHex('0123456789abcdef'.repeat(4)),
    uppercaseHex: modelCertHex('0123456789ABCDEF'.repeat(4)),
    publicKeyBypass: modelCharList3Auth({
      publicKey: true,
      dbKeyAvailable: false,
      keyMatches: false,
    }),
    lookupFailureContinues: modelCharList3Auth({
      publicKey: false,
      dbKeyAvailable: false,
      keyMatches: false,
    }),
    validTicket: modelCharList3Auth({
      publicKey: false,
      dbKeyAvailable: true,
      keyMatches: true,
    }),
  },
  enterZone: {
    existingSession: modelEnterZoneSequence({
      existingSession: true,
      charIdSessionPresent: true,
      sessionAllocated: false,
      takeoverOccursBeforeAuth: true,
      ticketValid: false,
      spawnCreated: false,
      reconnect: false,
    }),
    takeoverBeforeFailedAuth: modelEnterZoneSequence({
      existingSession: false,
      charIdSessionPresent: true,
      sessionAllocated: true,
      takeoverOccursBeforeAuth: true,
      ticketValid: false,
      spawnCreated: false,
      reconnect: false,
    }),
    ticketFailure: modelEnterZoneSequence({
      existingSession: false,
      charIdSessionPresent: false,
      sessionAllocated: true,
      takeoverOccursBeforeAuth: true,
      ticketValid: false,
      spawnCreated: false,
      reconnect: false,
    }),
    readPlayerFailure: modelEnterZoneSequence({
      existingSession: false,
      charIdSessionPresent: false,
      sessionAllocated: true,
      takeoverOccursBeforeAuth: true,
      readPlayerOk: false,
      ticketValid: true,
      spawnCreated: false,
      reconnect: false,
    }),
    spawnFailure: modelEnterZoneSequence({
      existingSession: false,
      charIdSessionPresent: false,
      sessionAllocated: true,
      takeoverOccursBeforeAuth: true,
      ticketValid: true,
      spawnCreated: false,
      reconnect: false,
    }),
    newEnter: modelEnterZoneSequence({
      existingSession: false,
      charIdSessionPresent: false,
      sessionAllocated: true,
      takeoverOccursBeforeAuth: true,
      ticketValid: true,
      spawnCreated: true,
      reconnect: false,
    }),
    reconnect: modelEnterZoneSequence({
      existingSession: false,
      charIdSessionPresent: false,
      sessionAllocated: true,
      takeoverOccursBeforeAuth: true,
      ticketValid: true,
      spawnCreated: true,
      reconnect: true,
    }),
  },
  zoneInfo: {
    status3Normal: modelZoneInfo({
      requestedZone: 399,
      status: 3,
      zoneType: 1,
      globalOffset: 0,
    }),
    status3Requested520: modelZoneInfo({
      requestedZone: 520,
      status: 3,
      zoneType: 1,
      globalOffset: 0,
    }),
    status1Requested520: modelZoneInfo({
      requestedZone: 520,
      status: 1,
      zoneType: 1,
      globalOffset: 0,
    }),
    groupMapped410: modelZoneInfo({
      requestedZone: 410,
      status: 3,
      zoneType: 1,
      globalOffset: 0,
    }),
    groupMappedTypeZero: modelZoneInfo({
      requestedZone: 123,
      status: 3,
      zoneType: 0,
      globalOffset: 2,
    }),
  },
  muxQueue: (() => {
    const empty = createRing(16);
    const enqueued = ringEnqueue(empty, 6);
    const wrapBoundary = ringEnqueue({ ...enqueued.state, head: 12, tail: 12 }, 6);
    const dequeued = ringDequeue(enqueued.state, 6);
    const underflow = ringDequeue(empty, 1);
    const boundOverflow = ringEnqueue(empty, 16);
    return {
      empty: { ...empty, used: ringUsed(empty) },
      enqueue6: { ...enqueued, used: ringUsed(enqueued.state) },
      wrapBoundary: { ...wrapBoundary, used: ringUsed(wrapBoundary.state) },
      dequeue6: { ...dequeued, used: ringUsed(dequeued.state) },
      underflow,
      boundOverflow,
    };
  })(),
  muxPacketRead: {
    readError: modelMuxPacketRead({ readResult: -1, declaredLength: 16, magic: 0xb38c }),
    eof: modelMuxPacketRead({ readResult: 0, declaredLength: 16, magic: 0xb38c }),
    shortRead: modelMuxPacketRead({ readResult: 9, declaredLength: 1, magic: 0xb38c }),
    splitPacketRejected: modelMuxPacketRead({ readResult: 20, declaredLength: 20, magic: 0xb38c }),
    lengthMin4: modelMuxPacketRead({ readResult: 12, declaredLength: 4, magic: 0xb38c }),
    lengthMax504: modelMuxPacketRead({ readResult: 512, declaredLength: 504, magic: 0xb38c }),
    lengthBelowMin: modelMuxPacketRead({ readResult: 11, declaredLength: 3, magic: 0xb38c }),
    lengthAboveMax: modelMuxPacketRead({ readResult: 513, declaredLength: 505, magic: 0xb38c }),
    magicMismatch: modelMuxPacketRead({ readResult: 20, declaredLength: 12, magic: 0 }),
    valid: modelMuxPacketRead({ readResult: 20, declaredLength: 12, magic: 0xb38c }),
  },
};

assertDeepEqual(
  'models',
  'model_login_result_map',
  deterministicModels.clientLogin.resultMap.map((entry) => [entry.result, entry.kind, entry.uiCode, entry.timerMs]),
  [
    [0, 'success', null, 30000],
    [1, 'error', 12, null],
    [2, 'error', 40, null],
    [3, 'error', 40, null],
    [4, 'error', 40, null],
    [5, 'error', 12, null],
    [6, 'error', 39, null],
    [7, 'error', 40, null],
    [8, 'error', 40, null],
    [9, 'error', 12, null],
    [10, 'error', 12, null],
    [11, 'error', 50, null],
    [12, 'resource-message', 1003, null],
    [13, 'error', 40, null],
  ],
);
assertEqual('models', 'model_zero_uid_retry', deterministicModels.clientLogin.result0WithZeroUid.retryTimerMs, 2000);
assertEqual('models', 'model_error_preserves_key', deterministicModels.clientLogin.result6.keyState, 'aa'.repeat(64));
assertDeepEqual(
  'models',
  'model_result12_message',
  deterministicModels.clientLogin.result12.messagePosted,
  { wParam: 0x3eb, lParam: 0 },
);
assertEqual('models', 'model_result12_retry', deterministicModels.clientLogin.result12.retryTimerMs, 2000);
assertEqual('models', 'model_ascii_branch_byname', deterministicModels.charList.asciiBranch.nameBytesCopied, 24);
assertEqual('models', 'model_unicode_branch_byname', deterministicModels.charList.unicodeBranch.outputLanguageTag, 7);
assertDeepEqual(
  'models',
  'model_delete_compaction',
  deterministicModels.clientDelete.compactMiddle.slots.map((entry) => entry && entry.charId),
  [1, 3, 4, 5, null],
);
assertDeepEqual(
  'models',
  'model_delete_resource_gate',
  deterministicModels.clientDelete.resourceMissing,
  {
    modified: false,
    slots: [{ charId: 1 }, { charId: 2 }, { charId: 3 }, null, null],
    refreshed: false,
  },
);
assertEqual('models', 'model_create_unicode_strict_one', deterministicModels.createChar.unicodeStrictOne.result, 2);
assertEqual('models', 'model_create_unicode_other_nonzero', deterministicModels.createChar.unicodeOtherNonzeroAdmitted.result, 0);
assertEqual('models', 'model_create_base_status_initialized', deterministicModels.createChar.baseStatusFailure.initialized, true);
assertEqual('models', 'model_create_ascii_invalid_no_copy', deterministicModels.createChar.asciiInvalid.totalNameBytesCopied, 0);
assertEqual('models', 'model_create_base_status_not_saved', deterministicModels.createChar.baseStatusFailure.saved, false);
assertEqual('models', 'model_create_base_status_still_copied', deterministicModels.createChar.baseStatusFailure.totalNameBytesCopied, 48);
assertEqual('models', 'model_create_success_ascii_primary_bytes', deterministicModels.createChar.successAscii.asciiNameBytesCopied, 24);
assertEqual('models', 'model_create_success_ascii_alternate_bytes', deterministicModels.createChar.successAscii.alternateNameBytesCopied, 24);
assertEqual('models', 'model_create_success_ascii_total_bytes', deterministicModels.createChar.successAscii.totalNameBytesCopied, 48);
assertEqual('models', 'model_create_success_unicode_primary_bytes', deterministicModels.createChar.successUnicode.asciiNameBytesCopied, 24);
assertEqual('models', 'model_create_success_unicode_alternate_bytes', deterministicModels.createChar.successUnicode.alternateNameBytesCopied, 34);
assertEqual('models', 'model_create_success_unicode_total_bytes', deterministicModels.createChar.successUnicode.totalNameBytesCopied, 58);
assertEqual('models', 'model_create_success_saved', deterministicModels.createChar.successUnicode.saved, true);
assertEqual('models', 'model_name2_ignores_ascii_duplicate', deterministicModels.nameValidation.unicodeVariantIgnoresAsciiDuplicate, 0);
assertEqual('models', 'model_server_delete_failure3', deterministicModels.serverDelete.failure.responseResult, 3);
assertEqual('models', 'model_server_delete_guild_flag0', deterministicModels.serverDelete.successNoGuild.guildForwarded, false);
assertEqual('models', 'model_server_delete_guild_flag1', deterministicModels.serverDelete.successGuild.guildForwarded, true);
assertEqual('models', 'model_server_delete_failure_no_guild_bytes', deterministicModels.serverDelete.failure.guildForwardBytes, 0);
assertEqual('models', 'model_hex_lowercase', deterministicModels.certification.lowercaseHex[15], 15);
assertEqual('models', 'model_hex_uppercase_bug', deterministicModels.certification.uppercaseHex[10], 17);
assertEqual('models', 'model_public_key_bypass', deterministicModels.certification.publicKeyBypass.charListRequested, true);
assertEqual('models', 'model_lookup_fail_continues', deterministicModels.certification.lookupFailureContinues.continuedAfterFailure, true);
assertEqual('models', 'model_valid_ticket_does_not_continue_after_failure', deterministicModels.certification.validTicket.continuedAfterFailure, false);
assertEqual('models', 'model_takeover_before_auth', deterministicModels.enterZone.takeoverBeforeFailedAuth.result, 13);
assertEqual('models', 'model_read_player_failure9', deterministicModels.enterZone.readPlayerFailure.result, 9);
assertEqual('models', 'model_reconnect_no_gamed_notice', deterministicModels.enterZone.reconnect.sideEffects.includes('gsend_up_enter_zone'), false);
assertEqual('models', 'model_zone520_lookup599', deterministicModels.zoneInfo.status3Requested520.lookupZone, 599);
assertEqual('models', 'model_zone520_status1_not_remapped', deterministicModels.zoneInfo.status1Requested520.lookupZone, 520);
assertEqual('models', 'model_zone_group_formula', deterministicModels.zoneInfo.groupMapped410.mappedZone, 499);
assertEqual('models', 'model_zone_type0_plus_offset', deterministicModels.zoneInfo.groupMappedTypeZero.outputPort, 201);
assertDeepEqual('models', 'model_ring_enqueue', deterministicModels.muxQueue.enqueue6.state, {
  capacity: 16,
  head: 0,
  tail: 6,
  fullFlag: 0,
});
assertEqual('models', 'model_ring_wrap_boundary_rejected', deterministicModels.muxQueue.wrapBoundary.ok, false);
assertDeepEqual('models', 'model_ring_wrap_boundary_state', deterministicModels.muxQueue.wrapBoundary.state, {
  capacity: 16,
  head: 12,
  tail: 12,
  fullFlag: 0,
});
assertEqual('models', 'model_ring_underflow_resets', deterministicModels.muxQueue.underflow.state.fullFlag, 0);
assertEqual('models', 'model_ring_bound_ge', deterministicModels.muxQueue.boundOverflow.ok, false);
assertEqual('models', 'model_packet_valid', deterministicModels.muxPacketRead.valid, 0);
assertEqual('models', 'model_packet_read_error', deterministicModels.muxPacketRead.readError, -2);
assertEqual('models', 'model_packet_eof', deterministicModels.muxPacketRead.eof, -1);
assertEqual('models', 'model_packet_split_rejected', deterministicModels.muxPacketRead.splitPacketRejected, -3);
assertEqual('models', 'model_packet_min4', deterministicModels.muxPacketRead.lengthMin4, 0);
assertEqual('models', 'model_packet_max504', deterministicModels.muxPacketRead.lengthMax504, 0);
assertEqual('models', 'model_packet_below_min', deterministicModels.muxPacketRead.lengthBelowMin, -3);
assertEqual('models', 'model_packet_above_max', deterministicModels.muxPacketRead.lengthAboveMax, -3);
assertEqual('models', 'model_packet_magic_mismatch', deterministicModels.muxPacketRead.magicMismatch, -3);

const fixtureDivergence = {
  path: 'gayax-web/output/reverse-e92-protocol-capture/sanitized-session.jsonl',
  bytes: e92FixtureBytes.length,
  sha256: e92FixtureSha256,
  syntheticOnly: true,
  liveCapture: false,
  selectedSequences: e92SelectedFrames.map((frame) => frame.sequence),
  sequence11: e92SelectedFrames.find((frame) => frame.sequence === 11),
  sequence13: e92SelectedFrames.find((frame) => frame.sequence === 13),
  createComparison: {
    canonicalBuilder: {
      opcode: 0x8341,
      declaredLength: 0x005c,
      wireBytes: 96,
      payloadBytes: 88,
    },
    syntheticFixtureSequence11: {
      opcode: 0x8025,
      declaredLength: 84,
      wireBytes: 88,
      payloadBytes: 80,
    },
    verdict:
      'E92 sequence 11 is a synthetic 0x8025 legacy-create fixture and cannot be treated as a canonical 0x8341 builder capture.',
  },
  deleteComparison: {
    canonicalBuilder: {
      opcode: 0x8026,
      declaredLength: 0x0010,
      wireBytes: 20,
      payloadBytes: 12,
    },
    syntheticFixtureSequence13: {
      opcode: 0x8026,
      declaredLength: 16,
      wireBytes: 20,
      payloadBytes: 12,
    },
    verdict:
      'Sequence 13 matches delete-char header and size, but remains synthetic and does not prove builder timecode or trailing byte values.',
  },
};

const contracts = {
  schema: 'gayax-e111-login-ui-mux-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    chain: ROUND.chain,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    primaryRoutes: ROUND.primaryRoutes,
    relatedRoutes: ROUND.relatedRoutes,
    status: ROUND.status,
  },
  evidenceBoundary: {
    staticOnly: true,
    runtimeClaim: false,
    scope:
      '客户端登录响应与重试调度、建角/删角 builder 与删角响应、zoned 建角/删角/名册/名称校验/认证票据/入世与 ZoneInfo，以及 mux 队列、包读取、路由与 socket I/O。',
    exclusions: [
      '原客户端/服务端/mux 启动、真实账号登录、MySQL 或网络抓包',
      '客户端模态框、资源、焦点、动画、3D 角色创建/删除体验与人物模型消费',
      'mux 在真实高并发、半包重排、断线、长连接和内核 EAGAIN 下的运行态行为',
      'Web 新游戏产品接线、协议 codec 消费、共享台账、Git 与 GitHub 更新',
    ],
    modelCaveat:
      '脚本内的 model* 与 E92 fixture 均为静态指令解释或纯合成数据，不是原版进程执行、真实抓包或产品验收结果。',
  },
  transportConventions: {
    commonHeaderBytes: 8,
    headerFields: [
      { offset: 0, bytes: 2, type: 'u16', name: 'magic', value: 0xb38c },
      { offset: 2, bytes: 2, type: 'u16', name: 'declaredLength' },
      { offset: 4, bytes: 2, type: 'u16', name: 'opcode' },
      { offset: 6, bytes: 2, type: 'u16', name: 'timecode' },
    ],
    wireBytesFormula: 'declaredLength + 4',
    payloadBytesFormula: 'declaredLength - 4',
    clientFrames: {
      createChar0x8341: {
        declaredLength: 0x005c,
        wireBytes: 96,
        payloadBytes: 88,
        builder: clientSpanIdentities.create_char_builder,
      },
      deleteChar0x8026: {
        declaredLength: 0x0010,
        wireBytes: 20,
        payloadBytes: 12,
        builder: clientSpanIdentities.delete_char_builder,
      },
    },
    serverResponses: e95ResponseBindings,
    crossServiceMessages: e95CrossServiceBindings,
  },
  clientLogin: {
    scheduler: {
      span: clientSpanIdentities.login_scheduler,
      branchOpcode: 0x0033,
      uidGlobal: '0x0081e6e4',
      clearsUidBeforeResponseCall: true,
      responseHelper: '0x004573b0',
      retryFlagOffset: '0x64',
      retryTimerId: 0x0b,
      retryTimerMs: 2000,
      setTimerIat: '0x0066e578',
      behavior:
        '响应 helper 返回 0 时设置对象+0x64重试标志并启动 id=0x0b/2000ms 定时器；返回非零 UID 时直接返回。',
    },
    response: {
      span: clientSpanIdentities.login_response,
      packetLayout: [
        { offset: '0x08', bytes: 64, name: 'certificationKey' },
        { offset: '0x48', bytes: 4, type: 'u32le', name: 'uid' },
        { offset: '0x4c', bytes: 4, type: 'u32le', name: 'result' },
        { offset: '0x50', bytes: 7, name: 'tailFields', source: 'E101' },
      ],
      successBranch: {
        result: 0,
        timerId: 0x0a,
        timerMs: 30000,
        keyGenerator: '0x004fc650',
        keyGlobal: '0x0081e6a4',
        keyCopyDwords: 16,
        keyCopyBytes: 64,
        returnedValue: 'packet uid',
      },
      resourceMessageBranch: {
        result: 12,
        resourceIds: [0x0a, 0x38],
        postMessage: { message: 0x111, wParam: 0x3eb, lParam: 0 },
        returnedValue: 0,
      },
      errorMapping: deterministicModels.clientLogin.resultMap,
      errorRetry:
        '所有错误与 result=0/UID=0 均返回 0，因此调度器再次启动 2000ms 重试；错误分支不覆盖已有 key 全局。',
      iatBindings: clientIatBindings,
    },
  },
  clientCharacterManagement: {
    createBuilder0x8341: {
      span: clientSpanIdentities.create_char_builder,
      opcode: 0x8341,
      declaredLength: 0x005c,
      wireBytes: 96,
      payloadBytes: 88,
      headerAnchors: [
        'create_builder_magic',
        'create_builder_length',
        'create_builder_opcode',
        'create_builder_bytes',
      ],
      serverAcceptedLayout: [
        { packetOffset: 8, payloadOffset: 0, bytes: 4, type: 'u32le', field: 'uid' },
        { packetOffset: 12, payloadOffset: 4, bytes: 1, type: 'u8', field: 'raw0c' },
        { packetOffset: 14, payloadOffset: 6, bytes: 2, type: 'u16le', field: 'raw0e' },
        { packetOffset: 16, payloadOffset: 8, bytes: 2, type: 'u16le', field: 'raw10' },
        { packetOffset: 18, payloadOffset: 10, bytes: 2, type: 'u16le', field: 'locationId' },
        { packetOffset: 20, payloadOffset: 12, bytes: 2, type: 'u16le', field: 'raw14' },
        { packetOffset: 22, payloadOffset: 14, bytes: 1, type: 'u8', field: 'raw16' },
        { packetOffset: 23, payloadOffset: 15, bytes: 1, type: 'u8', field: 'raw17' },
        { packetOffset: 24, payloadOffset: 16, bytes: 9, type: 'bytes', field: 'raw18To20' },
        { packetOffset: 33, payloadOffset: 25, bytes: 24, type: 'cstr24', field: 'name' },
        {
          packetOffset: 57,
          payloadOffset: 49,
          bytes: 34,
          type: 'cstr34',
          field: 'unicodeNameForCreateChar2',
        },
        { packetOffset: 84, payloadOffset: 76, bytes: 8, type: 'bytes', field: 'rawAt54To5b' },
        {
          packetOffset: 92,
          payloadOffset: 84,
          bytes: 4,
          type: 'u32le',
          field: 'languageDwordAt5c',
          handlerPacking:
            'DoUpCreateChar2 将 packet+0x5c 复制到本地记录+0x54，并把 packet+0x39 作为34字节 Unicode 名指针。',
        },
      ],
      uncertainty:
        '静态只固定头与总长；timecode 及 builder 未写尾部字节需运行态采样。E92 的 0x8025 88B fixture 与之不同。',
    },
    createWrapperLegacy0x8025: {
      span: zonedSpanIdentities.DoUpCreateChar,
      opcode: 0x8025,
      behavior:
        'DoUpCreateChar 直接调用 process_up_create_char(session, packet, 0, 0)；先无条件复制 packet+0x21 的24B主 ASCII 名，mode 0 再从 packet+0x39 复制24B到第二名称区（合计48B），语言字段取原始 packet+0x54。',
    },
    createWrapper2_0x8341: {
      span: zonedSpanIdentities.DoUpCreateChar2,
      opcode: 0x8341,
      behavior:
        '复制 packet 前0x3c字节到本地记录，将 packet+0x5c 的 dword 放入 local+0x54，并把 packet+0x39 作为 Unicode 名称指针；处理函数先无条件复制 packet+0x21 的24B主 ASCII 名，mode=1 再从该指针复制34B到第二名称区（合计58B）。',
    },
    deleteBuilder0x8026: {
      span: clientSpanIdentities.delete_char_builder,
      opcode: 0x8026,
      declaredLength: 0x0010,
      wireBytes: 20,
      payloadBytes: 12,
      fields: [
        { wireOffset: 8, bytes: 4, type: 'u32le', name: 'uid' },
        { wireOffset: 12, bytes: 4, type: 'u32le', name: 'charId' },
        { wireOffset: 16, bytes: 2, type: 'u16le', name: 'guildFlag' },
        { wireOffset: 18, bytes: 1, type: 'u8', name: 'trailingByte0x12' },
        { wireOffset: 19, bytes: 1, type: 'u8', name: 'trailingByte0x13' },
      ],
      timecode:
        'builder 静态未显式写 wire+6..+7；E92 synthetic sequence 13 的 0x400d 不能当作实机值。',
    },
    deleteResponse0x0039: {
      span: clientSpanIdentities.delete_char_response,
      responseOpcode: 0x0039,
      resultOffset: 'packet+0x10',
      gates: [
        'result != 0 -> immediate return',
        'FUN_004c37c0(0x15) == null -> immediate return; explains missing-resource delete no-op boundary',
      ],
      rosterMutation: {
        slots: 5,
        strideBytes: 0xdc,
        charIdOffset: 0x0c,
        behavior:
          '匹配槽清空后压缩后续槽位，清除尾部220字节槽，再调用 0x00435ae0(0) 刷新。',
        model: deterministicModels.clientDelete,
      },
    },
  },
  serverCharacterManagement: {
    opcodeBindings: e85Bindings.filter((entry) =>
      ['0x8024', '0x8025', '0x8026', '0x8341', '0xa014', '0xa06f'].includes(entry.opcode),
    ),
    createFlow: {
      span: zonedSpanIdentities.process_up_create_char,
      nameCopy: {
        primaryAscii: {
          sourcePacketOffset: '0x21',
          bytes: 24,
          unconditionalAfterGates: true,
        },
        alternate: {
          mode0: { sourcePacketOffset: '0x39', bytes: 24 },
          mode1: { source: 'arg3 Unicode pointer supplied as packet+0x39 by 0x8341 wrapper', bytes: 34 },
        },
        totals: { mode0: 48, mode1: 58 },
        model: deterministicModels.createChar,
      },
      orderedGates: [
        'ASCII 名称非法 -> result 2',
        'Unicode 非法检查严格 ==1 -> result 2；其它非零返回被放行',
        'abuse 检查 -> result 3',
        'Unicode 重名检查 -> result 1',
        '分配并清零 62520B player 后，复制 UID，并无条件复制 packet+0x21 的24B主 ASCII 名',
        '第二名称区按 mode 复制：mode0 从 packet+0x39 复制24B（合计48B）；mode1 从 Unicode 指针复制34B（合计58B）',
        'calc_req_skillexp / calc_req_warexp / is_valid_base_status；基础状态失败 -> result 4',
      ],
      initializationOrder: [
        'set_default_skill',
        'set_default_stat',
        'set_default_faction',
        'set_default_location',
        'set_default_item',
        'set_default_spellbook',
        'race/status 邻接默认步骤（由 span 调用边继续追踪）',
        'set_default_shortcut',
      ],
      persistence:
        '成功后 create_newchar -> request_save_player -> save_player；无论成功失败均调用 DoCreateChar 响应构造器。',
      results: {
        0: 'success',
        1: 'existing unicode name',
        2: 'invalid ASCII or Unicode name character',
        3: 'abuse name filter',
        4: 'invalid base status',
      },
      models: deterministicModels.createChar,
    },
    nameValidation: {
      legacy0xa014: {
        span: zonedSpanIdentities.DoUpValidCharacterName,
        behavior:
          'to_upper 后执行 ASCII 非法、abuse、is_existing_name；结果 2/3/1/0，并用 0xa015 响应。',
      },
      unicode0xa06f: {
        span: zonedSpanIdentities.DoUpValidCharacterName2,
        behavior:
          '复制24B ASCII 到 NUL 终止栈缓冲，Unicode 非法检查仅严格 ==1 报2，abuse 使用 ASCII 临时串，重名只查 Unicode。',
      },
      model: deterministicModels.nameValidation,
    },
    deleteFlow: {
      span: zonedSpanIdentities.DoUpDeleteChar,
      markFunction: zonedSpanIdentities.mark_char_deleted,
      resultMapping: { 1: 'response result 0', other: 'response result 3' },
      sql:
        'update IChar set DeleteTime=%lu,GuildID=0,GuildMemberID=0,GuildTitle=0 where ServerID=%u and CharID=%lu',
      sqlAuthorizationBoundary: 'SQL WHERE 条件不含 UID；只使用 ServerID 与 CharID。',
      mysqlFailureBoundary:
        'mysql_query 失败返回0；query 成功后的结果处理异常只记日志，仍返回1。',
      responseOrder: '先发送 DoDeleteChar，再在 u16(packet+0x10)!=0 时复制20B并转发 GDoUpDeleteCharGuildMember。',
      model: deterministicModels.serverDelete,
    },
    roster: {
      handler: zonedSpanIdentities.process_UpGetCharList,
      helpers: {
        read_charlist: zonedSpanIdentities.read_charlist,
        read_lastchar: zonedSpanIdentities.read_lastchar,
        get_zoneid_for_position: zonedSpanIdentities.get_zoneid_for_position,
        itemid_to_lookcode: zonedSpanIdentities.itemid_to_lookcode,
      },
      slotLimit: 5,
      slotStrideBytes: 0xdc,
      overflow:
        'read_charlist 查询当前 UID 且 DeleteTime=0 的角色；rows>5 记录 too many characters 并截断到5。',
      languageBranch:
        '若 u16(slot+0xc) 等于 request+0x10，复制24B ASCII 并输出 tag=0；否则复制34B Unicode 并保留原 tag。',
      extraFields:
        '每条包含 get_zoneid_for_position 结果与32个装备槽的 itemid_to_lookcode；仅索引>31时才发送 DoCharList2。',
      completion:
        '先计算32次 lookcode，再 DoCharList2、read_lastchar、DoEndOfCharList。',
      model: deterministicModels.charList,
    },
    certification: {
      handler: zonedSpanIdentities.DoUpGetCharList3,
      helpers: {
        is_public_certification_key: zonedSpanIdentities.is_public_certification_key,
        get_user_certification_key: zonedSpanIdentities.get_user_certification_key,
        find_certified_uid: zonedSpanIdentities.find_certified_uid,
        insert_certified_uid: zonedSpanIdentities.insert_certified_uid,
      },
      publicKeyPath:
        'is_public_certification_key(packet+0x14)==1 时跳到 0x080e0ef8，跳过 DB/hex/memcmp，随后把未初始化局部 key buffer 传给 insert_certified_uid。',
      dbFailurePath:
        'get_user_certification_key!=1 时发送 DoErrCharList 但不返回，仍继续 hex/compare 与后续流程。',
      hexDecoder: {
        rule: 'code <= 0x60 ? code-0x30 : code-0x57',
        lowercase: deterministicModels.certification.lowercaseHex,
        uppercase: deterministicModels.certification.uppercaseHex,
        boundary: '小写 [0-9a-f] 正确；大写 A-F 因 cutoff 落错分支。',
      },
      compare:
        '解码64字节后 memcmp64；不匹配发送 DoErrCharList 并返回；通过后 process_UpGetCharList，再 insert mode0，失败才 replace mode1 且忽略结果。',
      models: deterministicModels.certification,
    },
  },
  enterZoneAndZoneInfo: {
    inputOpcodes: e85Bindings.filter((entry) =>
      ['0x8001', '0x8027', '0x8065', '0x8066'].includes(entry.opcode),
    ),
    enterZone: {
      handler: zonedSpanIdentities.process_UpEnterZone,
      helperFunctions: [
        'process_UpEnterZone',
        'send_enter_zone',
        'disconnect_existing_session',
        'find_session_charid',
        'make_spawn_player',
        'find_certified_uid',
        'is_public_certification_key',
      ].map((name) => zonedSpanIdentities[name]),
      resultCodes: {
        0: 'success',
        6: 'duplicate session key',
        7: 'session/player/spawn allocation failure',
        9: 'read_player failure',
        13: 'ticket authentication failure',
      },
      ownershipOrder: [
        '同 session 指针/hash 已存在 -> result 6',
        '分配 session 16164B；失败 -> result 7',
        '同 CharID 旧 session 在票据认证前收到 forced disconnect reason=1 并被断开',
        '分配 player 62520B 并挂入 find_session_charid 重连锁；read_player 失败 -> result 9',
        'public-key 直接跳过 DB；否则 find_certified_uid + hex decode + memcmp64，失败 -> result 13 并清理',
        '新路径 add_player -> make_spawn_player -> add_spawn -> gsend_up_enter_zone -> send_enter_zone -> process_make_player_ghost',
        '已存在 player+spawn 的重连路径重新验票后，spawn+0x18c=0，只发送 send_enter_zone 与 send_change_target；不调用 gsend_up_enter_zone',
      ],
      spawnAllocationFailure: 'spawn 构造失败 -> result 7 并清理 session/player。',
      forcedZoneLogic: {
        status3Requested520: 'lookup zone 599',
        server503: '存在 503/599 与 520/599 兼容强制区分支',
      },
      upstreamFieldsFromE85: [
        { packetOffset: 8, payloadOffset: 0, bytes: 4, type: 'u32le', field: 'charId' },
        { packetOffset: 12, payloadOffset: 4, bytes: 2, type: 'u16le', field: 'langId' },
        { packetOffset: 14, payloadOffset: 6, bytes: 2, field: 'padding' },
        { packetOffset: 16, payloadOffset: 8, bytes: 4, type: 'in_addr', field: 'ipv4' },
        {
          packetOffset: 20,
          payloadOffset: 12,
          bytes: 64,
          type: 'tuple64',
          field: 'certification',
          appliesTo: '0x8066',
        },
      ],
      model: deterministicModels.enterZone,
    },
    enterZoneResponse: {
      sender: zonedSpanIdentities.send_enter_zone,
      wireBytes: 76,
      declaredLength: 72,
      zeroedBytes: 76,
      fields:
        '写入 result/status、CharID、spawn、zone；spawn 存在时复制 +0x154/+0x158/+0x15c 坐标，并 strncpy 32B zone name，最终调用 DoEnterZone。',
      anchors: [
        'send_enter_zero76',
        'send_enter_x',
        'send_enter_y',
        'send_enter_z',
        'send_enter_name32',
        'send_enter_wrap',
      ],
    },
    zoneInfo: {
      handler: zonedSpanIdentities.DoUpGetZoneInfo,
      helpers: {
        get_zone_ip_port: zonedSpanIdentities.get_zone_ip_port,
        get_zone_type: zonedSpanIdentities.get_zone_type,
        check_zone_status: zonedSpanIdentities.check_zone_status,
      },
      lookup: {
        status3Requested520: 599,
        status3Other: 'requested zone',
        otherStatus: 'requested zone',
      },
      portMapping: {
        groupCondition: 'lookupZone == 410 || get_zone_type(lookupZone) == 0',
        groupZoneFormula: 'floor(lookupZone / 100) * 100 + 99',
        outputPort: '(mappedZone + u16(0x083e9a4c)) & 0xffff',
      },
      parseAndStatus:
        'sscanf 解析 IPv4:port；check_zone_status 静态恒返回1；随后发送 DoZoneInfo。',
      model: deterministicModels.zoneInfo,
    },
  },
  muxTransport: {
    functions: muxSpanIdentities,
    packetValidity: {
      is_valid_pkt: muxSpanIdentities.is_valid_pkt,
      magic: 0xb38c,
      declaredLengthRange: { min: 4, max: 504 },
      rule: 'unsigned16(declaredLength - 4) <= 500',
      readBoundary:
        'process_parent_pkt/child_pkt 单次 read(fd, stack, 532)；n<=9 或 declaredLength+8 != n 返回 -3；不做流式半包缓存。',
    },
    queue: {
      init_queue: muxSpanIdentities.init_queue,
      capacityBytes: 131072,
      allocation: 'malloc(capacity+4)，buffer 指向 malloc+4',
      stateFields: ['capacity@0', 'head@4', 'tail@8', 'fullFlag@12'],
      commit_enq: {
        span: muxSpanIdentities.commit_enq,
        overflowRule: 'tail + size >= capacity 失败（不是 >）',
        deadWrapObservation:
          'wrap subtract 分支位于严格 >= 溢出检查之后；常规正长度路径被该检查截获，不能将 wrap 当作在线可达。',
        fullFlagRule: 'tail == head 时置 fullFlag=1',
      },
      commit_deq: {
        span: muxSpanIdentities.commit_deq,
        fullFlagRule: 'fullFlag!=0 时 size<=capacity 即可',
        normalRule: '否则比较 size 与环绕可用长度',
        underflowRule: 'underflow 清 head/tail/fullFlag 并返回0',
        emptyRule: '成功后 head==tail 时清空队列并清 fullFlag',
      },
      arrange_q: muxSpanIdentities.arrange_q,
      arrangeBoundary:
        '512 是 compact/corrupt 检查窗口上限，不是总容量 131072；corrupt/flushed 分支清队列。',
      model: deterministicModels.muxQueue,
    },
    views: {
      get_deq_pos: muxSpanIdentities.get_deq_pos,
      routedStartOffset: 6,
      copyCapBytes: 512,
      get_deq_pos_clnt: muxSpanIdentities.get_deq_pos_clnt,
      clientStartOffset: 2,
      clientXor:
        '客户端视图对 buffer+2 与 buffer+3 的两个前缀字节做 XOR，随后按 cap 512 复制。',
    },
    packetAndSocketIO: {
      parentpkt_readBytes: 532,
      childpkt_readBytes: 532,
      writeSizes: 'declaredLength + 8',
      routeZeroFilter: 'parent queue 在 0x08048932 对 route0 包测试 u16(+8)==0xa002',
      missingRoute:
        'routing target 查找失败时记录 mux_route_missing、丢弃/转接 0x8028 边界；须与 E85 0x8028 对齐。',
      selectTimeoutMs: 10000,
      readn: muxSpanIdentities.readn,
      writen: muxSpanIdentities.writen,
      writenFlags: 'MSG_NOSIGNAL=0x4000；EINTR=4 / EAGAIN=11 重试',
      incomingBytes: muxSpanIdentities.incoming_bytes,
      incomingIoctl: 'FIONREAD=0x541b；ioctl 失败记日志并返回0',
    },
    reliabilityBoundary: {
      hasApplicationAck: false,
      hasSequenceNumbers: false,
      hasRetransmission: false,
      notes:
        '静态路径只依赖 socket 写成功与队列提交；没有应用层 ACK/seq/重传，EAGAIN 重试可能热循环。',
    },
  },
  registryBindings: {
    e85: e85Bindings,
    e95Responses: e95ResponseBindings,
    e95CrossService: e95CrossServiceBindings,
    clientIat: clientIatBindings,
  },
  referenceStrings,
  syntheticFixtureAudit: fixtureDivergence,
  sharedInvariants: [
    '普通 wire 帧使用 magic 0xb38c、declaredLength、opcode、timecode 的 8B 公共头，wire=declaredLength+4；mux 单次读取路径额外按 declaredLength+8 校验并拒绝半包。',
    '客户端建角 canonical builder 是 0x8341/96B，E92 sequence 11 是 synthetic 0x8025/88B；两者不得混作实机抓包或互相覆盖。',
    '删角响应只有在 result==0 且资源 0x15 可用时才压缩五槽列表；server mark_char_deleted 的 SQL WHERE 不带 UID。',
    'EnterZone 同 CharID 旧会话在票据认证前被强踢；重连成功路径不重发 gsend_up_enter_zone；票据失败路径不得描述成无副作用。',
    'mux 的 512 是队列视图/整理窗口，131072 才是容量；没有应用层 ACK、序号与重传，任何流式拆包假设都必须另行取证。',
  ],
};

const findings = [
  {
    id: 'E111-F01',
    grade: 'A/B',
    title: '客户端 0x0033 登录调度、错误码、计时器与 64B key 合同已固定',
    statement:
      '调度器先清 UID 全局 0x0081e6e4 并调用 0x004573b0；返回0时置对象+0x64重试标志并启动 id=0x0b/2000ms 定时器。响应从 packet+0x08 读64B key、+0x48 UID、+0x4c result；result=0 启动 id=0x0a/30000ms、调用 0x004fc650 并复制16 dword 到 0x0081e6a4；result=12 以资源 0x0a/0x38 投递 0x111/0x3eb；错误映射为 1/5/9/10→0x0c、6→0x27、11→0x32、其余→0x28，错误保留既有 key。',
    evidence: [
      'client:0x00456f20..0x00457122',
      'client:0x004573b0..0x0045752e',
      'clientByteAnchors login_clear_uid..login_key_copy',
      'clientByteAnchors login_result_jump_targets/login_result_jump_map',
      'registry clientIatBindings',
      'model:modelLoginResponse',
    ],
    boundary: '窗口、模态框、资源显示和实际重试交互仍属运行态残余 E111-R01。',
  },
  {
    id: 'E111-F02',
    grade: 'A/B',
    title: '建角与删角客户端 builder 的长度、opcode 与未写字节边界',
    statement:
      '0x00440460 构造 0x8341 建角帧：magic 0xb38c、declaredLength 0x005c、wire=96；0x00440610 构造 0x8026 删角帧：declaredLength 0x0010、wire=20，字段位于 +8 UID、+0x0c CharID、+0x10 u16 guildFlag、+0x12/+0x13 单字节。删角 builder 静态未显式写 timecode（+6..+7），建角时码与尾部未完全确定。',
    evidence: [
      'client:0x00440460..0x00440603',
      'client:0x00440610..0x0044066e',
      'clientByteAnchors create_builder_magic..delete_builder_bytes',
      'e85 createChar/createChar2 fields',
      'model:createChar',
    ],
    boundary: 'E92 sequence 11 是 synthetic 0x8025/88B 夹具，不是 canonical 0x8341/96B 抓包，见 E111-F14。',
  },
  {
    id: 'E111-F03',
    grade: 'A/B',
    title: '客户端 0x0039 删角响应先过结果/资源门，再压缩五槽名册',
    statement:
      '删角响应读 packet+0x10 result，非0立即返回；调用 FUN_004c37c0(0x15) 取资源，返回空也立即返回（静态解释资源缺失时删除无效果）。通过后扫描5槽、stride 0xdc、CharID 位于 +0x0c；匹配槽清空并压缩后续槽，清尾220B，最后调用 0x00435ae0(0) 刷新。',
    evidence: [
      'client:0x00442240..0x00442366',
      'clientByteAnchors delete_response_result..delete_response_refresh_call',
      'model:modelDeleteClient',
    ],
    boundary: '资源 0x15 的运行时内容、可见刷新与界面动画未动态采样。',
  },
  {
    id: 'E111-F04',
    grade: 'A/B',
    title: 'zoned 建角双入口、状态门、错误码与返回顺序闭合',
    statement:
      'DoUpCreateChar(0x8025) 直接以 mode=0 调用 process_up_create_char；DoUpCreateChar2(0x8341) 复制60B、将 packet+0x5c dword 移至 local+0x54、Unicode 名取 packet+0x39 并以 mode=1 调用。流程：ASCII 非法→2；Unicode 非法仅严格==1→2；abuse→3；Unicode 重名→1；清零62520B player、复制 UID、无条件复制 packet+0x21 的24B主 ASCII 名，并复制第二名称区（mode0 从 packet+0x39 复制24B，合计48B；mode1 从 Unicode 指针复制34B，合计58B）、calc_req_skillexp、calc_req_warexp、is_valid_base_status 失败→4；默认能力/外观/物品等初始化并经 create_newchar/save_player 保存，最后始终构造 DoCreateChar。',
    evidence: [
      'zoned:0x080e10e8',
      'zoned:0x080e1108',
      'zoned:0x080e114c',
      'zonedByteAnchors create2_copy60..create_response_call',
      'e85Bindings 0x8025/0x8341',
      'model:modelCreateChar',
    ],
    boundary: '默认表中未逐一命名内容以及失败时 DB/分配器回滚仍依赖 E111-R04/R06。',
  },
  {
    id: 'E111-F05',
    grade: 'A/B',
    title: '新旧名称校验分支不对称且 Unicode 变体忽略 ASCII 重名',
    statement:
      'DoUpValidCharacterName(0xa014) 先 to_upper，再查 ASCII 非法、abuse 与 is_existing_name；DoUpValidCharacterName2(0xa06f) 复制24B ASCII 到 NUL 栈串，Unicode 非法检查只把严格==1视为非法，abuse 使用 ASCII 临时串，重名只调用 is_existing_unicode_name，不因 ASCII 重名拒绝。',
    evidence: [
      'zoned:0x080e0460',
      'zoned:0x080e0524',
      'zonedByteAnchors name1_upper..name2_response',
      'e85Bindings 0xa014/0xa06f',
      'model:modelNameValidation',
    ],
    boundary: '旧版与新版的实际 UI 调用时序、语言字段及在线可用性未采样。',
  },
  {
    id: 'E111-F06',
    grade: 'A/B',
    title: '删角 SQL 不含 UID，结果码与公会转发顺序固定',
    statement:
      'DoUpDeleteChar 调 mark_char_deleted(CharID)；SQL 为 update IChar set DeleteTime=%lu,GuildID=0,GuildMemberID=0,GuildTitle=0 where ServerID=%u and CharID=%lu，WHERE 不带 UID。mysql_query 失败返回0则响应3；query 成功但结果处理异常只记日志仍返回1则响应0。先构造 DoDeleteChar，再仅当 u16(request+0x10)!=0 时复制20B 并转发 GDoUpDeleteCharGuildMember。',
    evidence: [
      'zoned:0x080e15c4',
      'zoned:0x0804fe44',
      'zonedByteAnchors delete_mark_call..delete_guild_call',
      'zonedByteAnchors mark_sql_anchor..mark_return1',
      'serverStrings mark_char_sql',
      'model:modelDeleteServer',
    ],
    boundary: '真实 MySQL affected rows、并发删除与公会跨服消息在线结果属 E111-R04。',
  },
  {
    id: 'E111-F07',
    grade: 'A/B',
    title: '角色名册被截断为五槽，语言分支与 lookcode 循环边界精确',
    statement:
      'process_UpGetCharList 清 312600B 后调用 read_charlist，仅取当前 UID、DeleteTime=0，rows>5 记录 too many characters 并截断5。五槽每槽220B：语言 tag 与 request+0x10 相等时复制24B ASCII 并写输出 tag=0，否则复制34B Unicode 并保留 tag；另填 zone 与32个装备槽 lookcode，仅索引>31时发送 DoCharList2，随后 read_lastchar 与 DoEndOfCharList。',
    evidence: [
      'zoned:0x080e061c',
      'zoned:0x0804d834',
      'zoned:0x0804e954',
      'zonedByteAnchors read_charlist_limit_cmp..charlist_end_call',
      'serverStrings read_charlist_where/read_lastchar_where',
      'model:modelCharListSlot',
    ],
    boundary: 'get_zoneid_for_position、itemid_to_lookcode 与名册显示/选择消费仍属 E111-R06。',
  },
  {
    id: 'E111-F08',
    grade: 'A/B',
    title: '0x8065 票据验证存在公开 key、未初始化写入与继续/返回不一致',
    statement:
      'DoUpGetCharList3 的 public-key 分支直接跳到 0x080e0ef8，跳过 DB/hex/memcmp 并把未初始化局部 key buffer 交给 insert_certified_uid。非 public 分支在 get_user_certification_key!=1 时发 DoErrCharList 却不返回，继续比较；hex 规则 code<=0x60? code-0x30: code-0x57 导致大写 A-F 映射错误；memcmp 不匹配才发错并返回；通过后先 insert mode0，失败才 replace mode1 且忽略结果。',
    evidence: [
      'zoned:0x080e0d44',
      'zonedByteAnchors getchar3_public_gate..getchar3_replace_call',
      'zoned:0x0804f475..0x0804f9cd',
      'serverStrings cert_key_sql/find_cert_sql/insert_cert_sql',
      'model:modelCharList3Auth/modelCertHex',
    ],
    boundary: '未初始化栈值、旧 key 重用和缺陷在线可利用性尚未动态验证，列入 E111-R03。',
  },
  {
    id: 'E111-F09',
    grade: 'A/B',
    title: 'EnterZone 新进、重连与同 CharID 强踢顺序已闭合',
    statement:
      'process_UpEnterZone 对重复 session 返回6，新 session 分配16164B；同 CharID 旧 session 在票据认证前即发送 forced disconnect reason=1 并断开。read_player 失败→9；票据失败→13并清理；spawn失败→7。新路径发出 gsend_up_enter_zone(0xa003) 与 send_enter_zone(0x0004)；已有 player+spawn 的重连重新验票后只发送 send_enter_zone 与 send_change_target，不调用 gsend_up_enter_zone。',
    evidence: [
      'zoned:0x0806b7d4',
      'zonedByteAnchors enter_alloc_session..enter_change_target',
      'e85Bindings 0x8001/0x8066',
      'model:modelEnterZoneSequence',
    ],
    boundary: '并发双连接、失败清理与旧实体删除/抢占的在线结果属 E111-R07。',
  },
  {
    id: 'E111-F10',
    grade: 'A/B',
    title: 'EnterZone 响应与 ZoneInfo 端口/520→599 映射固定',
    statement:
      'send_enter_zone 清零76B，写 status/CharID/spawn/zone，spawn 存在时复制 +0x154/+0x158/+0x15c 坐标并复制32B zone name，最终调用 DoEnterZone(0x0004)。DoUpGetZoneInfo 在 status==3 且请求520时查599，否则查请求 zone；410或 type0 使用 floor(zone/100)*100+99，再加全局 u16 0x083e9a4c 得端口；sscanf 解析 IPv4:port，check_zone_status 静态恒返回1。',
    evidence: [
      'zoned:0x080e6748',
      'zoned:0x0806c784',
      'zoned:0x080e5e8c',
      'zonedByteAnchors send_enter_zero76..zoneinfo_response',
      'zonedByteAnchors zoneip_410_test..check_zone_status_const',
      'model:modelZoneInfo',
    ],
    boundary: '503/599/520 多分支时序、全局端口配置与真实 zone 状态表未运行验证，列入 E111-R07。',
  },
  {
    id: 'E111-F11',
    grade: 'A',
    title: 'E85 上行绑定与 E95 响应构造器在字节与调用点层一致',
    statement:
      '本轮校验10个 zoned 上行绑定（0x8024/0x8025/0x8026/0x8027/0x8001/0x8065/0x8066/0x8341/0xa014/0xa06f）与8个响应构造器：DoCreateChar/0x0038/20B、DoDeleteChar/0x0039/20B、DoCharList2/0x00fa/220B、DoEndOfCharList/0x0037/16B、DoErrCharList/0x003b/16B、DoZoneInfo/0x003a/16B、DoEnterZone/0x0004/76B、DoValidCharacterName/0xa015/16B；并核对直接调用点与 GDoUpDeleteCharGuildMember/0xa045、GDoUpEnterZone/0xa003 跨服务构造器。',
    evidence: [
      'registry e85Bindings 10项',
      'registry e95ResponseBindings 8项',
      'registry e95CrossServiceBindings 2项',
      'zonedByteAnchors resp_create_magic..resp_enter_opcode',
    ],
  },
  {
    id: 'E111-F12',
    grade: 'A/B',
    title: 'mux 有效包、容量、环形队列与单次读取边界精确',
    statement:
      'is_valid_pkt 要求 u16(+4)=0xb38c 且 unsigned16(declaredLength-4)<=500，即 declaredLength 4..504。init_queue 容量131072B、buffer=malloc+4、fullFlag 位于+12；commit_enq 在 tail+size>=capacity 时严格溢出，commit_deq 处理 fullFlag/环绕与 underflow 清空。process_parent_pkt/child_pkt 单次 read 532B，n<=9 或 declared+8!=n 返回-3，拒绝半包流式拼接。',
    evidence: [
      'mux:0x0804a0e0',
      'mux:0x0804ad60..0x0804b05a',
      'mux:0x08049827..0x0804a0b2',
      'muxByteAnchors validpkt_length..childpkt_write',
      'model:modelMuxPacketRead/modelRingEnqueue/modelRingDequeue',
    ],
    boundary: '512单次复制、半包与内核调度在真实负载下的行为仍属 E111-R08。',
  },
  {
    id: 'E111-F13',
    grade: 'A/B',
    title: 'mux 路由、队列整理、select 与 socket I/O 无应用层可靠性',
    statement:
      '队列视图 routed 从 buffer+6、client 从 buffer+2 并 XOR 两前缀字节，单次复制上限512；arrange_q 的512仅是 compact/corrupt 窗口，不是总容量。parent 队列有 route0 0xa002 过滤，缺路由走 mux_route_missing/0x8028 边界，parent select 超时10000ms；readn 循环，writen 使用 MSG_NOSIGNAL/EINTR4/EAGAIN11重试，incoming_bytes 用 FIONREAD；静态不存在 ACK、序列号或重传。',
    evidence: [
      'muxByteAnchors arrange_compact_limit..skiproute_min6',
      'muxByteAnchors parentq_a002_filter/parentq_select_timeout',
      'muxByteAnchors readn_loop/writen_send/writen_eagain/incoming_ioctl',
      'serverStrings mux_route_missing..mux_arrange_flushed',
    ],
    boundary: 'EAGAIN 热循环、select 超时与真实路由表/控制包在线行为属 E111-R08/R09。',
  },
  {
    id: 'E111-F14',
    grade: 'A/B',
    title: 'E92 夹具保持合成边界，0x8025 88B 不可替代 canonical 0x8341 96B',
    statement:
      'E92 sanitized-session.jsonl 的 header 明确 syntheticOnly=true、liveCapture=false；sequence 11 为 0x8025/84 declared/88 wire，和本轮 canonical 0x8341 builder（0x005c declared/96 wire）不同；sequence 13 删角尺寸20/16一致但仍为合成。脚本只将其用于边界核对，不得把夹具字段当作实机抓包。',
    evidence: [
      'fixture E92 header/sequences 8..17',
      'clientByteAnchors create_builder_magic..delete_builder_bytes',
      'syntheticFixtureAudit',
    ],
    boundary: '真实 builder 时码、尾部字节、栈残留与所有下行客户端消费仍未采样。',
  },
];

const residuals = [
  {
    id: 'E111-R01',
    grade: 'C',
    title: '客户端登录 GUI、资源与重试交互运行态',
    detail:
      '0x0033 的 UID/key/result/计时器与错误映射已闭合，但模态框、资源 0x0a/0x38、0x111/0x3eb 消息、焦点/按钮、重试点击和本地化文本未动态观察。',
    impact: '只能证明分支与计时器参数，不能宣称登录界面逐屏 1:1。',
    nextValidation: '在隔离账号服务逐一返回 0/1/5/6/9/10/11/12/0-with-zero-uid，记录窗口资源、计时器、重试与本地 UI 状态。',
    affectedRoutes: ['RR-01-U05'],
  },
  {
    id: 'E111-R02',
    grade: 'B',
    title: '建删角 builder 未写字节、时码与真实抓包',
    detail:
      '静态只固定 magic/declaredLength/opcode/总长及已观察字段；建角尾部、删角 +6..+7 timecode 未显式写，且 E92 是 synthetic 0x8025 88B/0x8026 20B。',
    impact: '不能确认线上补齐值、栈残留稳定性或不同构建版本下的字节一致性。',
    nextValidation: '在可控客户端调试器多次捕获 0x8341/0x8026 builder 原始 buffer，覆盖冷启动和栈污染，并与 zoned 解码逐字节对照。',
    affectedRoutes: ['RR-01-U05', 'RR-01-U07'],
  },
  {
    id: 'E111-R03',
    grade: 'B',
    title: '票据验证缺陷的在线可达性与影响',
    detail:
      'public-key 跳过 DB 且写未初始化 key、uppercase hex 映射错误、DB lookup 失败后继续、replace 结果忽略均为静态证据，但未执行真实票据生命周期/恶意包/多客户端场景。',
    impact: '不能确认这些缺陷在部署拓扑中的可利用性、是否影响既有角色或仅产生静态双响应。',
    nextValidation: '在隔离 zoned/MySQL 发送公开 key、大写/混大小写、错误/缺失 Account key、重复/并发 0x8065/0x8066 并审计 DB 与响应。',
    affectedRoutes: ['RR-01-U05', 'RR-01-U07'],
  },
  {
    id: 'E111-R04',
    grade: 'C',
    title: 'MySQL 失败域、affected rows 与并发一致性',
    detail:
      'mark_char_deleted 仅以 query 返回值判成功、query 后结果处理异常仍返回1；insert_certified_uid 失败忽略 replace；create_newchar/save_player 的深层事务与重复键/锁行为未在本轮执行。',
    impact: '无法断言删除、凭据、建角在断连、死锁、重复键、部分写和并发下达到持久一致。',
    nextValidation: '用隔离克隆库注入连接中断、query/store-result失败、affected=0/1/2、死锁与并发删除/建角，核对最终行与响应。',
    affectedRoutes: ['RR-01-U05', 'RR-01-U07'],
  },
  {
    id: 'E111-R05',
    grade: 'C',
    title: '客户端删角资源 0x15 与名册刷新表现',
    detail:
      'FUN_004c37c0(0x15) 空指针早退与五槽压缩/清尾已闭包，但资源缺失条件、刷新调用 0x00435ae0 的实际 UI 重建及删除失败提示未动态验证。',
    impact: '可以解释“删除无效果”的静态门，但不能保证可见反馈、选中角色和再次删除时序。',
    nextValidation: '在资源存在/缺失、result 0/3、删除中间/末尾槽和连续删除场景录制客户端状态与重试行为。',
    affectedRoutes: ['RR-01-U05'],
  },
  {
    id: 'E111-R06',
    grade: 'B',
    title: '建角默认内容、五槽上限与客户端/3D 消费',
    detail:
      '默认初始化调用顺序、名称/错误码、五槽截断与 lookcode 计算已锚定，但默认表每项取值、满五槽 UI 限制、角色模型/装备贴图与进入游戏流程尚未消费。',
    impact: '不能宣称完整建角、删角和选角大厅在客户端或 Web 中 1:1。',
    nextValidation: '拆分默认表 helper 与客户端建角/删角/选角 handler，完成 UI→协议→DB→模型预览的端到端验收。',
    affectedRoutes: ['RR-01-U05', 'RR-01-U07'],
  },
  {
    id: 'E111-R07',
    grade: 'B',
    title: 'EnterZone 抢占、503/599/520 分支与在线时序',
    detail:
      '新进/重连接口顺序、同 CharID 预认证强踢、读取/票据/spawn 失败码和 ZoneInfo 520→599/端口公式已静态闭合；真实 session 表、spawn/player 清理、全局端口与状态表未运行采样。',
    impact: '不能排除并发重连风暴、旧实体误删、跨区强制分流或异常超时造成的双活/掉线。',
    nextValidation: '在隔离 mux+zoned+MySQL 用双客户端重放同 CharID 新进/重连/错票/断线，记录强制断线帧、实体与日志。',
    affectedRoutes: ['RR-01-U07'],
  },
  {
    id: 'E111-R08',
    grade: 'B',
    title: 'mux 路由控制包、半包与 512/select/EAGAIN 运行态',
    detail:
      '单次 read(532) 与 declared+8 精确匹配、512 视图/整理窗口、route0 0xa002 过滤、缺路由 0x8028、select 10s 与 EAGAIN 重试已锚定，但真实 socket 阻断、粘包拆包、路由表和信号/错误日志未动态观察。',
    impact: '不能证明高延迟、碎片化或控制包交错下不会丢包、忙循环或误滤。',
    nextValidation: '用本地 mux 故障注入将 0x8028/0xa002、半包、超长包、并发路由和 EAGAIN 定时注入，核对队列与日志。',
    affectedRoutes: ['RR-01-U07'],
  },
  {
    id: 'E111-R09',
    grade: 'C',
    title: 'mux 无 ACK/序号/重传与背压并发',
    detail:
      '静态路径没有应用层 ACK、序号或重传；队列满、写失败、EAGAIN 热循环和客户端/子进程断开的端到端恢复未验证。',
    impact: '不能把静态收发成功当作可靠传输或跨进程至少一次/恰好一次语义。',
    nextValidation: '运行断连、短写、长时间不可读、背压和进程重启矩阵，核对队列/连接状态、重连策略与丢包账本。',
    affectedRoutes: ['RR-01-U07'],
  },
  {
    id: 'E111-R10',
    grade: 'D',
    title: 'Web/新游戏尚未消费 E111 合同',
    detail:
      '本轮仅写 E111 ignored 产物与 Obsidian 报告，未改产品协议层、登录/建删角 UI、角色名单、EnterZone、ZoneInfo 或 mux 实现。',
    impact: '静态发现不会自动修复当前 Web 的登录/建删角/选角/入世差异，也尚未形成 1:1 验收。',
    nextValidation: '正向路线按 E111 合同更新客户端/服务端协议、状态机与回归测试，并保留残余 ID 到关闭条件。',
    affectedRoutes: ['RR-01-U05', 'RR-01-U07'],
  },
];

const statusProposals = [
  {
    routeId: 'RR-01-U05',
    moduleId: 'RR-01',
    currentStatus: 'B-partial',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale:
      '记分卡在 E101 后已记为 B-partial。E111 补充客户端 0x0033 调度/响应、0x8341/0x8026 builder、0x0039 五槽删角响应、zoned 建删角/名册/名称校验与 0x8065 认证静态合同；真实 UI/资源/DB/在线行为与五槽/3D 消费仍开放，因此维持 B-partial。',
    residualIds: [
      'E111-R01',
      'E111-R02',
      'E111-R03',
      'E111-R04',
      'E111-R05',
      'E111-R06',
      'E111-R10',
    ],
  },
  {
    routeId: 'RR-01-U07',
    moduleId: 'RR-01',
    currentStatus: 'B-partial',
    proposedStatus: 'B-partial',
    proposalOnly: true,
    rationale:
      '记分卡在 E101 后已记为 B-partial。E111 补充 EnterZone 新进/重连/预认证强踢、send_enter_zone、ZoneInfo 520→599/端口公式及 mux 单读/队列/路由/I/O 静态合同；并发重连、真实 DB 与高负载 mux 仍属残余，因此维持 B-partial。',
    residualIds: [
      'E111-R02',
      'E111-R03',
      'E111-R04',
      'E111-R07',
      'E111-R08',
      'E111-R09',
      'E111-R10',
    ],
  },
];

const targetAcceptance = [
  {
    id: 'E111-TA01',
    grade: 'A/B',
    requirement:
      '客户端登录调度必须按 0x0033 合同先清 UID、处理 0→30s/key64/UID 返回、12→资源消息、错误码映射与 2s 重试，并保留既有 key；需以 UI/资源运行态测试补足 E111-R01。',
    residualIds: ['E111-R01', 'E111-R10'],
  },
  {
    id: 'E111-TA02',
    grade: 'A/B',
    requirement:
      '建角 builder 必须发送 0x8341/declared 0x005c/96B 并遵守 mode1 的 packet+0x39 Unicode 与 +0x5c 语言字段；删角 builder 必须发送 0x8026/declared 0x0010/20B。未知时码/尾部字节须显式记录并等待真实采样，不得用 E92 synthetic 0x8025 88B 替代。',
    residualIds: ['E111-R02', 'E111-R10'],
  },
  {
    id: 'E111-TA03',
    grade: 'A/B',
    requirement:
      '客户端 0x0039 删角响应必须先检查 result==0 与资源 0x15，再按 stride 0xdc/CharID+0x0c 在五槽中清除、压缩并清尾220B，最后调用刷新；资源缺失/失败路径不得误删槽位。',
    residualIds: ['E111-R05', 'E111-R10'],
  },
  {
    id: 'E111-TA04',
    grade: 'A/B',
    requirement:
      'zoned 建角必须保持 0x8025/0x8341 双入口、ASCII/Unicode 校验、abuse、Unicode 重名、62520B player 初始化、无条件复制24B主 ASCII 名与 mode0 24B/mode1 34B第二名称区复制（合计48B/58B）、默认表顺序、基础状态失败码4、create_newchar 保存与 DoCreateChar 响应顺序。',
    residualIds: ['E111-R04', 'E111-R06', 'E111-R10'],
  },
  {
    id: 'E111-TA05',
    grade: 'A/B',
    requirement:
      '名称校验必须分别复现 legacy 0xa014 的 to_upper/ASCII 重名路径和 0xa06f 的 Unicode 严格==1、ASCII abuse 及仅查 Unicode 重名差异，并用响应 0xa015 区分。',
    residualIds: ['E111-R06', 'E111-R10'],
  },
  {
    id: 'E111-TA06',
    grade: 'A/B',
    requirement:
      '删角服务端必须按 ServerID+CharID 执行不带 UID 的 mark_char_deleted SQL、以返回1/其它映射响应0/3、先发 DoDeleteChar，再按 u16(guildFlag)!=0 转发20B GDoUpDeleteCharGuildMember；DB 异常策略须由 E111-R04 补测。',
    residualIds: ['E111-R04', 'E111-R10'],
  },
  {
    id: 'E111-TA07',
    grade: 'A/B',
    requirement:
      '角色名册必须限制五槽，按语言 tag 分支复制24B ASCII/34B Unicode，计算 zone 与32装备 lookcode，仅索引>31发送 DoCharList2，并以 read_lastchar/DoEndOfCharList 收尾。',
    residualIds: ['E111-R06', 'E111-R10'],
  },
  {
    id: 'E111-TA08',
    grade: 'A/B',
    requirement:
      '0x8065 票据路径必须显式记录或复现 public-key 跳过、未初始化局部 key、仅小写 hex、lookup 失败继续与 replace 忽略等静态行为；产品若拒绝缺陷必须保留负向回归与审计，不得静默改写为成功。',
    residualIds: ['E111-R03', 'E111-R04', 'E111-R10'],
  },
  {
    id: 'E111-TA09',
    grade: 'A/B',
    requirement:
      'EnterZone 必须实现重复 session 6、分配/读取/spawn 7/9/13、同 CharID 预认证强踢、新进 gsend_up_enter_zone+send_enter_zone、已存在 player/spawn 重连 send_enter_zone+send_change_target，并覆盖 503/599/520 分支。',
    residualIds: ['E111-R07', 'E111-R10'],
  },
  {
    id: 'E111-TA10',
    grade: 'A/B',
    requirement:
      'ZoneInfo/mux 必须按 status3+520→599、410/type0 公式、全局端口偏移、send_enter_zone 76B 字段与 mux 单读/131072 队列/512窗口/路由/I/O 实现；无 ACK/序号/重传边界必须写入运行时合同而不是自行补造。',
    residualIds: ['E111-R07', 'E111-R08', 'E111-R09', 'E111-R10'],
  },
];

const implementationRequirements = [
  {
    id: 'E111-IR01',
    requirement:
      '客户端登录必须建模为独立状态机：清 UID→调用响应 helper→result/UID 分支→key64/UID/30s 或错误码/2s 重试，并保留错误不覆盖旧 key 的行为。',
  },
  {
    id: 'E111-IR02',
    requirement:
      '建角客户端发送 0x8341、declaredLength 0x005c、96B wire；服务端按 UID +0x08、未命名外观区 +0x0c..+0x20、24B ASCII +0x21、34B Unicode +0x39、语言 dword +0x5c 解码，并保留主 ASCII 名与第二名称区的两段复制语义。',
  },
  {
    id: 'E111-IR03',
    requirement:
      '删角客户端发送 0x8026、declaredLength 0x0010、20B wire，写 UID+8/CharID+0x0c/guildFlag+0x10/尾两字节；未写 timecode 必须由实机采样决定而非用夹具硬填。',
  },
  {
    id: 'E111-IR04',
    requirement:
      '客户端收到 0x0039 必须依次检查 result、资源 0x15，然后按五槽 stride 0xdc/CharID+0x0c 清除并压缩、清尾220B、刷新；任何早退不得改槽。',
  },
  {
    id: 'E111-IR05',
    requirement:
      '建角服务端必须依次执行 ASCII 非法、Unicode 非法（仅==1）、abuse、Unicode 重名、基础状态门，并实现错误码 0/1/2/3/4 与 0x8025/0x8341 mode 差异。',
  },
  {
    id: 'E111-IR06',
    requirement:
      '建角初始化必须保留 62520B player 清零、UID与名称复制（无条件主 ASCII 24B；mode0 第二名称区24B、合计48B；mode1 第二名称区34B、合计58B）、技能/经验/基础状态计算、默认 skill/stat/faction/location/item/spellbook/shortcut 顺序、create_newchar/request_save_player/save_player 与 DoCreateChar 调用。',
  },
  {
    id: 'E111-IR07',
    requirement:
      '两种名称校验必须保持行为差异：0xa014 走 to_upper/ASCII/abuse/is_existing_name；0xa06f 走 Unicode 非法严格==1、ASCII abuse、仅 is_existing_unicode_name，响应均为0xa015。',
  },
  {
    id: 'E111-IR08',
    requirement:
      '删角服务端必须用 ServerID+CharID 的 mark_char_deleted SQL（WHERE 不含 UID），严格按返回1映射0、其它映射3，随后发 DoDeleteChar，并在 guildFlag!=0 时转发20B GDoUpDeleteCharGuildMember。',
  },
  {
    id: 'E111-IR09',
    requirement:
      '角色名册必须最多五槽，按 request+0x10 与 slot+0xc 分支输出24B ASCII/tag0 或34B Unicode/原 tag，并填 zone 与32装备 lookcode、仅索引>31发 DoCharList2、最后读 lastchar/发 End。',
  },
  {
    id: 'E111-IR10',
    requirement:
      '0x8065 票据链必须记录公开 key 跳过、未初始化局部 key 与仅小写 hex 等静态事实；产品实现须提供显式拒绝/审计/回归边界，不允许以未初始化内存作为确定性凭证。',
  },
  {
    id: 'E111-IR11',
    requirement:
      'process_UpEnterZone 必须按 result 6/7/9/13/0 实现 session/player/spawn 清理、同 CharID 预认证强踢、新进 gsend_up_enter_zone+send_enter_zone 与重连仅 send_enter_zone+send_change_target。',
  },
  {
    id: 'E111-IR12',
    requirement:
      'send_enter_zone 必须清零76B并写状态/CharID/spawn/zone/坐标/32B名称；DoUpGetZoneInfo 必须保留 status3+request520→599、410或type0的 (zone/100)*100+99 公式及全局端口偏移。',
  },
  {
    id: 'E111-IR13',
    requirement:
      'mux 必须实现 declaredLength 4..504 的 magic/长度校验、131072B 环形队列严格溢出/环绕/underflow、512视图与整理上限、routed+6/client+2 XOR 视图、单次532B读取与 declared+8 精确长度。',
  },
  {
    id: 'E111-IR14',
    requirement:
      'mux 路由与 I/O 必须保留缺路由/0x8028、route0 0xa002 过滤、select 10s、MSG_NOSIGNAL、EINTR/EAGAIN 重试，并明确无 ACK/序号/重传的限制；所有 E111 发现需回到正向任务与版本映射。',
  },
];

for (const [index, finding] of findings.entries()) {
  assertEqual(
    'e111-metadata',
    `e111_finding_id_${index + 1}`,
    finding.id,
    `E111-F${String(index + 1).padStart(2, '0')}`,
  );
}
for (const [index, residual] of residuals.entries()) {
  assertEqual(
    'e111-metadata',
    `e111_residual_id_${index + 1}`,
    residual.id,
    `E111-R${String(index + 1).padStart(2, '0')}`,
  );
}
assertEqual('e111-metadata', 'e111_finding_count', findings.length, 14);
assertEqual('e111-metadata', 'e111_residual_count', residuals.length, 10);
assertEqual('e111-metadata', 'e111_status_proposal_count', statusProposals.length, 2);
assertEqual('e111-metadata', 'e111_target_acceptance_count', targetAcceptance.length, 10);
assertEqual(
  'e111-metadata',
  'e111_implementation_requirement_count',
  implementationRequirements.length,
  14,
);
assertDeepEqual(
  'e111-metadata',
  'e111_proposed_routes',
  statusProposals.map((entry) => entry.routeId),
  ['RR-01-U05', 'RR-01-U07'],
);
assertDeepEqual(
  'e111-metadata',
  'e111_status_current_b_partial',
  statusProposals.map((entry) => entry.currentStatus),
  ['B-partial', 'B-partial'],
);
assert(
  'e111-metadata',
  'e111_status_preserved_b_partial',
  statusProposals.every(
    (entry) =>
      entry.currentStatus === 'B-partial' &&
      entry.proposedStatus === 'B-partial' &&
      entry.proposalOnly === true,
  ),
  'all proposals preserve B-partial and proposalOnly',
);
assert(
  'e111-metadata',
  'e111_all_residual_refs_valid',
  [...statusProposals, ...targetAcceptance].every((entry) =>
    entry.residualIds.every((id) => residuals.some((residual) => residual.id === id)),
  ),
  'all residual ids exist',
);
assertEqual(
  'e111-metadata',
  'e111_client_span_count',
  Object.keys(CLIENT_SPANS).length,
  5,
);
assertEqual(
  'e111-metadata',
  'e111_zoned_function_count',
  Object.keys(zonedSpans).length,
  36,
);
assertEqual('e111-metadata', 'e111_mux_function_count', Object.keys(muxSpans).length, 16);
assertEqual('e111-metadata', 'e111_client_anchor_count', clientByteAnchors.length, 30);
assertEqual('e111-metadata', 'e111_zoned_anchor_count', zonedByteAnchors.length, 147);
assertEqual('e111-metadata', 'e111_mux_anchor_count', muxByteAnchors.length, 54);
assertEqual('e111-metadata', 'e111_reference_string_count', referenceStrings.length, 25);
assertEqual('e111-metadata', 'e111_e85_binding_count', e85Bindings.length, 10);
assertEqual('e111-metadata', 'e111_e95_response_count', e95ResponseBindings.length, 8);
assertEqual('e111-metadata', 'e111_e95_cross_service_count', e95CrossServiceBindings.length, 2);
assertEqual('e111-metadata', 'e111_e92_selected_frame_count', e92SelectedFrames.length, 10);
assert(
  'e111-metadata',
  'e111_call_edges_present',
  zonedCallEdges.length > 0 && muxCallEdges.length > 0,
  `${zonedCallEdges.length}/${muxCallEdges.length}`,
);
assertEqual(
  'e111-metadata',
  'e111_contract_schema',
  contracts.schema,
  'gayax-e111-login-ui-mux-contract-v1',
);
assertEqual(
  'e111-metadata',
  'e111_contract_shared_invariant_count',
  contracts.sharedInvariants.length,
  5,
);
assert(
  'e111-metadata',
  'e111_contract_boundary_static_only',
  contracts.evidenceBoundary.staticOnly === true &&
    contracts.evidenceBoundary.runtimeClaim === false,
  'staticOnly=true runtimeClaim=false',
);
assertEqual(
  'e111-metadata',
  'e111_fixture_sequence11_opcode',
  fixtureDivergence.sequence11.opcode,
  '0x8025',
);
assertEqual(
  'e111-metadata',
  'e111_fixture_sequence11_wire_bytes',
  fixtureDivergence.sequence11.wireBytes,
  88,
);
assertEqual(
  'e111-metadata',
  'e111_fixture_sequence11_declared',
  fixtureDivergence.sequence11.declaredLength,
  84,
);
assertEqual(
  'e111-metadata',
  'e111_fixture_sequence13_wire_bytes',
  fixtureDivergence.sequence13.wireBytes,
  20,
);

const contractsText = stableJson(contracts);
const residualsText = stableJson({
  schema: 'gayax-e111-login-ui-mux-residuals-v1',
  schemaVersion: SCHEMA_VERSION,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    chain: ROUND.chain,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    primaryRoutes: ROUND.primaryRoutes,
    relatedRoutes: ROUND.relatedRoutes,
    status: ROUND.status,
  },
  evidenceBoundary: contracts.evidenceBoundary,
  residuals,
  statusProposals,
  targetAcceptance,
  implementationRequirements,
});

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticExecution: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '本轮只读解析 canonical gayax.bin、zoned、mux、gamed 与冻结 E85/E86/E95/E101 产物，并读取 E92 synthetic fixture 做边界校验；只写 E111 专属 ignored 输出与 Obsidian 报告，未启动原客户端/服务端、未连接数据库或网络、未修改产品代码/共享台账/原始资源/Git/GitHub。',
};

const uniqueAssertionCountIncludingCurrentCheck = assertionIds.size + 1;
assert(
  'e111-metadata',
  'e111_assertion_ids_unique',
  assertionIds.size === assertionList.length,
  `${uniqueAssertionCountIncludingCurrentCheck} unique ids including current check`,
);
const assertionSummary = {
  total: assertionList.length,
  passed: assertionList.filter((entry) => entry.passed).length,
  failed: assertionList.filter((entry) => !entry.passed).length,
  failedIds: assertionList.filter((entry) => !entry.passed).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e111-login-ui-mux-evidence-v1.schema.json',
  title: 'Gayax E111 login, character UI, enter-zone, and mux contract evidence',
  description:
    'Deterministic read-only evidence for issue #58 covering RR-01-U05 and related RR-01-U07.',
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
    'evidenceLayers',
    'evidenceBoundary',
    'inputs',
    'dependencies',
    'scriptManifest',
    'binaryStructure',
    'functionEvidence',
    'callEdgeEvidence',
    'byteAnchors',
    'registryBindings',
    'referenceStrings',
    'syntheticFixture',
    'syntheticFixtureFrames',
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
    schema: { const: 'gayax-e111-login-ui-mux-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E111' },
    issue: { const: '#58' },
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
      additionalProperties: false,
      required: ['primary', 'related'],
      properties: {
        primary: { type: 'array', minItems: 1, maxItems: 1, items: { type: 'string' } },
        related: { type: 'array', minItems: 1, maxItems: 1, items: { type: 'string' } },
      },
    },
    status: { const: 'B-partial' },
    evidenceLayers: {
      type: 'object',
      additionalProperties: false,
      required: ['A', 'B', 'C', 'D'],
      properties: {
        A: { type: 'string', minLength: 1 },
        B: { type: 'string', minLength: 1 },
        C: { type: 'string', minLength: 1 },
        D: { type: 'string', minLength: 1 },
      },
    },
    evidenceBoundary: { type: 'object' },
    inputs: { type: 'array', minItems: 4, maxItems: 4 },
    dependencies: { type: 'array', minItems: 8, maxItems: 8 },
    scriptManifest: { $ref: '#/$defs/manifest' },
    binaryStructure: { type: 'object' },
    functionEvidence: {
      type: 'object',
      additionalProperties: false,
      required: ['client', 'zoned', 'mux'],
      properties: {
        client: {
          type: 'object',
          minProperties: 5,
          maxProperties: 5,
          additionalProperties: { type: 'object' },
        },
        zoned: {
          type: 'object',
          minProperties: 36,
          maxProperties: 36,
          additionalProperties: { type: 'object' },
        },
        mux: {
          type: 'object',
          minProperties: 16,
          maxProperties: 16,
          additionalProperties: { type: 'object' },
        },
      },
    },
    callEdgeEvidence: {
      type: 'object',
      additionalProperties: false,
      required: ['zoned', 'mux'],
      properties: {
        zoned: { type: 'array', minItems: 1 },
        mux: { type: 'array', minItems: 1 },
      },
    },
    byteAnchors: {
      type: 'object',
      additionalProperties: false,
      required: ['client', 'zoned', 'mux'],
      properties: {
        client: { type: 'array', minItems: 30, maxItems: 30 },
        zoned: { type: 'array', minItems: 147, maxItems: 147 },
        mux: { type: 'array', minItems: 54, maxItems: 54 },
      },
    },
    registryBindings: {
      type: 'object',
      additionalProperties: false,
      required: ['e85', 'e95Responses', 'e95CrossService', 'clientIat'],
      properties: {
        e85: { type: 'array', minItems: 10, maxItems: 10 },
        e95Responses: { type: 'array', minItems: 8, maxItems: 8 },
        e95CrossService: { type: 'array', minItems: 2, maxItems: 2 },
        clientIat: { type: 'array', minItems: 7, maxItems: 7 },
      },
    },
    referenceStrings: { type: 'array', minItems: 25, maxItems: 25 },
    syntheticFixture: { type: 'object' },
    syntheticFixtureFrames: { type: 'array', minItems: 10, maxItems: 10 },
    deterministicModels: { type: 'object' },
    contractManifest: { $ref: '#/$defs/manifest' },
    residualsManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    findings: {
      type: 'array',
      minItems: 14,
      maxItems: 14,
      items: {
        type: 'object',
        required: ['id', 'grade', 'title', 'statement', 'evidence'],
        properties: {
          id: { type: 'string', pattern: '^E111-F[0-9]{2}$' },
        },
      },
    },
    residuals: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: {
        type: 'object',
        required: [
          'id',
          'grade',
          'title',
          'detail',
          'impact',
          'nextValidation',
          'affectedRoutes',
        ],
        properties: {
          id: { type: 'string', pattern: '^E111-R[0-9]{2}$' },
        },
      },
    },
    statusProposals: {
      type: 'array',
      minItems: 2,
      maxItems: 2,
      items: {
        type: 'object',
        required: [
          'routeId',
          'moduleId',
          'currentStatus',
          'proposedStatus',
          'proposalOnly',
          'rationale',
          'residualIds',
        ],
        properties: {
          currentStatus: { const: 'B-partial' },
          proposedStatus: { const: 'B-partial' },
          proposalOnly: { const: true },
        },
      },
    },
    targetAcceptance: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: {
        type: 'object',
        required: ['id', 'grade', 'requirement', 'residualIds'],
        properties: {
          id: { type: 'string', pattern: '^E111-TA[0-9]{2}$' },
        },
      },
    },
    implementationRequirements: {
      type: 'array',
      minItems: 14,
      maxItems: 14,
      items: {
        type: 'object',
        required: ['id', 'requirement'],
        properties: {
          id: { type: 'string', pattern: '^E111-IR[0-9]{2}$' },
        },
      },
    },
    readonlyBoundary: { type: 'object' },
    assertions: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['category', 'id', 'passed', 'detail'],
        properties: {
          category: { type: 'string', minLength: 1 },
          id: { type: 'string', minLength: 1 },
          passed: { const: true },
          detail: { type: 'string' },
        },
      },
    },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'failedIds', 'uniqueIds'],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
        failedIds: { type: 'array', maxItems: 0 },
        uniqueIds: { type: 'integer', minimum: 1 },
      },
    },
  },
  $defs: {
    manifest: {
      type: 'object',
      additionalProperties: false,
      required: ['path', 'bytes', 'lines', 'sha256'],
      properties: {
        path: { type: 'string', minLength: 1 },
        bytes: { type: 'integer', minimum: 1 },
        lines: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
  },
};

const schemaText = stableJson(schema);
const schemaManifest = manifestFor(`${outputDirectoryRelative}/schema.json`, schemaText);
const contractsManifest = manifestFor(`${outputDirectoryRelative}/contract.json`, contractsText);
const residualsManifest = manifestFor(`${outputDirectoryRelative}/residuals.json`, residualsText);
const scriptManifest = manifestFor(scriptRelativePath, fs.readFileSync(scriptPath, 'utf8'));

const evidenceLayers = {
  A:
    'canonical PE32/ELF32 的路径/大小/SHA-256、5 个客户端 span、36 个 zoned 函数、16 个 mux 函数、231 个字节锚点、调用边、E85/E95 绑定、25 条字符串与 E92 synthetic fixture 身份。',
  B:
    '跨客户端 builder/响应、zoned handler/helper/response 与 mux queue/socket 的静态状态机、错误码、字段/长度/计时器、认证与路由合同；未执行分支仍保留 B。',
  C:
    '客户端 GUI/资源/焦点、MySQL/分配器失败、真实 EnterZone 并发与旧实体清理、mux 半包/select/EAGAIN/背压与无 ACK 运行态均未采样。',
  D:
    'Web/新游戏产品尚未消费 E111 协议、登录/建删角/选角/入世或 mux 合同。',
};

function binaryStructureFor(identity, elf) {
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
  };
}

const evidence = {
  schema: 'gayax-e111-login-ui-mux-evidence-v1',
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
    relatedRoutes: ROUND.relatedRoutes,
    status: ROUND.status,
  },
  routes: {
    primary: ROUND.primaryRoutes,
    related: ROUND.relatedRoutes,
  },
  status: ROUND.status,
  evidenceLayers,
  evidenceBoundary: contracts.evidenceBoundary,
  inputs: [
    clientResult.identity,
    zonedResult.identity,
    muxResult.identity,
    gamedResult.identity,
  ],
  dependencies: dependencyResults.map((entry) => entry.identity),
  scriptManifest,
  binaryStructure: {
    client: {
      identity: clientResult.identity,
      pe: {
        imageBase: hex(clientPe.imageBase),
        sectionCount: clientPe.sections.length,
        sections: clientPe.sections,
      },
    },
    zoned: binaryStructureFor(zonedResult.identity, zonedElf),
    mux: binaryStructureFor(muxResult.identity, muxElf),
    gamed: binaryStructureFor(gamedResult.identity, gamedElf),
  },
  functionEvidence: {
    client: clientSpanIdentities,
    zoned: zonedSpanIdentities,
    mux: muxSpanIdentities,
  },
  callEdgeEvidence: {
    zoned: zonedCallEdges,
    mux: muxCallEdges,
  },
  byteAnchors: {
    client: clientByteAnchors,
    zoned: zonedByteAnchors,
    mux: muxByteAnchors,
  },
  registryBindings: {
    e85: e85Bindings,
    e95Responses: e95ResponseBindings,
    e95CrossService: e95CrossServiceBindings,
    clientIat: clientIatBindings,
  },
  referenceStrings,
  syntheticFixture: fixtureDivergence,
  syntheticFixtureFrames: e92SelectedFrames,
  deterministicModels,
  contractManifest: contractsManifest,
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
  artifact: 'gayax-e111-login-ui-mux-manifest-v1',
  evidenceId: ROUND.evidenceId,
  chain: ROUND.chain,
  issue: ROUND.issue,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  routes: {
    primary: ROUND.primaryRoutes,
    related: ROUND.relatedRoutes,
  },
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  schema: schemaManifest,
  contract: contractsManifest,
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
  throw new Error('manifest unexpectedly includes a separate manifest hash field');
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

if (assertionSummary.failed !== 0 || assertionSummary.uniqueIds !== assertionSummary.total) {
  throw new Error(`assertion summary failed: ${stableJson(assertionSummary)}`);
}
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
    related: ROUND.relatedRoutes,
  },
  status: ROUND.status,
  assertions: {
    total: assertionSummary.total,
    passed: assertionSummary.passed,
    failed: assertionSummary.failed,
    uniqueIds: assertionSummary.uniqueIds,
  },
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
    clientSpans: Object.keys(CLIENT_SPANS).length,
    zonedFunctions: Object.keys(zonedSpans).length,
    muxFunctions: Object.keys(muxSpans).length,
    zonedCallEdges: zonedCallEdges.length,
    muxCallEdges: muxCallEdges.length,
    clientByteAnchors: clientByteAnchors.length,
    zonedByteAnchors: zonedByteAnchors.length,
    muxByteAnchors: muxByteAnchors.length,
    referenceStrings: referenceStrings.length,
    e85Bindings: e85Bindings.length,
    e95Responses: e95ResponseBindings.length,
    e95CrossService: e95CrossServiceBindings.length,
    clientIatBindings: clientIatBindings.length,
    syntheticFixtureFrames: e92SelectedFrames.length,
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
