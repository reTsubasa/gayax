#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 70,
  evidenceId: 'E118',
  issue: null,
  routeKey: 'R70E118',
  primaryRoutes: Object.freeze(['RR-16-U02', 'RR-16-U05']),
  relatedRoutes: Object.freeze(['RR-16-U04', 'RR-16-U06']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e118-protocol-handlers.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e118-protocol-handlers';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e118-protocol-handlers');
const writeMode = process.argv.includes('--write');
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const clientPath = path.join(
  repoRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);
const serverRoot = process.env.GAYAX_E118_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E118_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const zonedPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');

const inputSpecs = Object.freeze([
  {
    id: 'client_bin',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: clientPath,
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: zonedPath,
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
]);

const dependencySpecs = Object.freeze([
  {
    id: 'e85_opcode_registry',
    logicalPath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e85-protocol', 'opcode-registry.json'),
    bytes: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
  {
    id: 'e86_framing',
    logicalPath: 'gayax-web/output/reverse-e86-framing/framing.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e86-framing', 'framing.json'),
    bytes: 7_543,
    sha256: '0ba717aa537efc259d6484142b4133e5289c1af02a8446c8af16a7a8788fc5b8',
  },
  {
    id: 'e86_schema',
    logicalPath: 'gayax-web/output/reverse-e86-framing/schema.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e86-framing', 'schema.json'),
    bytes: 33_068,
    sha256: '17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d',
  },
  {
    id: 'e95_handler_matrix',
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e95-protocol-downlink', 'handler-matrix.json'),
    bytes: 1_813_556,
    sha256: '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5',
  },
  {
    id: 'e95_downlink_registry',
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e95-protocol-downlink', 'downlink-registry.json'),
    bytes: 1_433_288,
    sha256: '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  },
  {
    id: 'e109_evidence',
    logicalPath: 'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e109-state-refresh-handlers', 'evidence.json'),
    bytes: 290_770,
    sha256: 'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f',
  },
]);

const assertions = [];
const assertionIds = new Set();
function addAssertion(area, id, statement, pass, observed) {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, area, statement, pass: Boolean(pass), observed });
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value) {
  return `0x${(value >>> 0).toString(16).padStart(8, '0')}`;
}

function hexBytes(buffer) {
  return Buffer.from(buffer).toString('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function assertEqual(area, id, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  addAssertion(area, id, `${id} equals expected`, pass, { actual, expected });
  return pass;
}

function assertTrue(area, id, statement, condition, observed) {
  addAssertion(area, id, statement, condition, observed);
  return Boolean(condition);
}

function signed8(value) {
  return value >= 0x80 ? value - 0x100 : value;
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

function identityForFile(filePath, spec) {
  const exists = fs.existsSync(filePath);
  addAssertion('inputs', `input.${spec.id}.exists`, `${spec.id} exists`, exists, filePath);
  if (!exists) return null;
  const buffer = fs.readFileSync(filePath);
  const digest = sha256(buffer);
  const matched = buffer.length === spec.bytes && digest === spec.sha256;
  addAssertion('inputs', `input.${spec.id}.identity`, `${spec.id} bytes and SHA-256 match`, matched, {
    bytes: buffer.length,
    sha256: digest,
  });
  return {
    buffer,
    identity: {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: buffer.length,
      sha256: digest,
      matched,
    },
  };
}

const inputResults = inputSpecs.map((spec) => identityForFile(spec.filePath, spec));
const clientResult = inputResults[0];
const zonedResult = inputResults[1];
if (!clientResult || !zonedResult) throw new Error('canonical inputs are unavailable');
const clientBuffer = clientResult.buffer;
const zonedBuffer = zonedResult.buffer;

const dependencyResults = [];
for (const spec of dependencySpecs) {
  const exists = fs.existsSync(spec.filePath);
  addAssertion('dependencies', `dependency.${spec.id}.exists`, `${spec.id} exists`, exists, spec.filePath);
  if (!exists) continue;
  const buffer = fs.readFileSync(spec.filePath);
  const digest = sha256(buffer);
  const matched = buffer.length === spec.bytes && digest === spec.sha256;
  addAssertion('dependencies', `dependency.${spec.id}.identity`, `${spec.id} bytes and SHA-256 match`, matched, {
    bytes: buffer.length,
    sha256: digest,
  });
  dependencyResults.push({
    buffer,
    json: JSON.parse(buffer.toString('utf8')),
    identity: {
      id: spec.id,
      logicalPath: spec.logicalPath,
      bytes: buffer.length,
      sha256: digest,
      matched,
    },
  });
}
if (dependencyResults.length !== dependencySpecs.length) {
  throw new Error('one or more frozen dependencies are unavailable');
}
const dependencyById = Object.fromEntries(
  dependencyResults.map((entry) => [entry.identity.id, entry]),
);

function parsePe(buffer) {
  assertEqual('client-pe', 'pe.mz', buffer.readUInt16LE(0), 0x5a4d);
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual(
    'client-pe',
    'pe.signature',
    buffer.subarray(peOffset, peOffset + 4).toString('latin1'),
    'PE\0\0',
  );
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertEqual('client-pe', 'pe.machine', buffer.readUInt16LE(coffOffset), 0x014c);
  assertEqual('client-pe', 'pe.pe32', buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client-pe', 'pe.image_base', imageBase, 0x0040_0000);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  assertEqual('client-pe', 'pe.section_count', sectionCount, 5);
  assertEqual('client-pe', 'pe.text_section', sections[0], {
    name: '.text',
    virtualSize: 2_541_922,
    virtualAddress: 0x1000,
    rawSize: 2_543_616,
    rawOffset: 0x1000,
  });
  const textSection = sections[0];
  function virtualToFileOffset(address) {
    const relativeAddress = address - imageBase;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress
        && relativeAddress < candidate.virtualAddress + candidate.rawSize,
    );
    return section ? section.rawOffset + relativeAddress - section.virtualAddress : -1;
  }
  function readVirtual(address, size, id) {
    const offset = virtualToFileOffset(address);
    const pass = offset >= 0 && offset + size <= buffer.length;
    addAssertion('client-pe', id, `${id} maps ${hex(address)}`, pass, { address: hex(address), size });
    if (!pass) throw new Error(`unmapped client virtual range ${hex(address)} + ${size}`);
    return buffer.subarray(offset, offset + size);
  }
  function readIatImportName(iatAddress, id) {
    const pointer = readVirtual(iatAddress, 4, `${id}.iat_pointer`).readUInt32LE(0);
    const nameAddress = (imageBase + pointer + 2) >>> 0;
    const nameOffset = virtualToFileOffset(nameAddress);
    addAssertion('client-pe', `${id}.name_offset`, `${id} import-name offset is mapped`, nameOffset >= 0, {
      iatAddress: hex(iatAddress),
      pointer: hex(pointer),
      nameAddress: hex(nameAddress),
    });
    return readCString(buffer, nameOffset);
  }
  return {
    buffer,
    imageBase,
    sections,
    textSection,
    fileOffsetToVirtualAddress: imageBase + textSection.virtualAddress - textSection.rawOffset,
    virtualToFileOffset,
    readVirtual,
    readIatImportName,
  };
}

function parseElf(buffer) {
  const headerPass =
    buffer.subarray(0, 4).toString('hex') === '7f454c46'
    && buffer.readUInt8(4) === 1
    && buffer.readUInt8(5) === 1
    && buffer.readUInt16LE(18) === 3;
  assertTrue('server-elf', 'elf.header', 'ELF32 LE EM_386 header', headerPass, {
    magic: buffer.subarray(0, 4).toString('hex'),
    class: buffer.readUInt8(4),
    data: buffer.readUInt8(5),
    machine: buffer.readUInt16LE(18),
  });
  assertEqual('server-elf', 'elf.type', buffer.readUInt16LE(16), 2);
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
      flags: buffer.readUInt32LE(offset + 24),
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
      entrySize: buffer.readUInt32LE(offset + 36),
      name: '',
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    section.name = readCString(buffer, sectionNameTable.fileOffset + section.nameOffset);
  }
  const textSection = sections.find((section) => section.name === '.text');
  assertEqual('server-elf', 'elf.text_address', textSection.address, 0x0804_a250);
  assertEqual('server-elf', 'elf.text_file_offset', textSection.fileOffset, 0x2250);
  assertEqual('server-elf', 'elf.text_size', textSection.size, 1_004_384);
  assertEqual('server-elf', 'elf.program_header_count', programHeaderCount, 6);
  assertEqual('server-elf', 'elf.section_header_count', sectionHeaderCount, 29);
  const symbolTable = sections.find((section) => section.name === '.symtab');
  const stringTable = sections[symbolTable.link];
  const symbols = [];
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    const nameOffset = buffer.readUInt32LE(offset);
    const name = readCString(buffer, stringTable.fileOffset + nameOffset);
    const info = buffer.readUInt8(offset + 12);
    const symbol = {
      name,
      canonicalName: name.replace(/@.*$/u, ''),
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      type: info & 0x0f,
      bind: info >> 4,
      other: buffer.readUInt8(offset + 13),
      sectionIndex: buffer.readUInt16LE(offset + 14),
    };
    if (name && symbol.type === 2) symbols.push(symbol);
  }
  const definedSymbols = symbols.filter(
    (symbol) => symbol.size > 0 && symbol.sectionIndex !== 0,
  );
  const symbolsByAddress = new Map();
  for (const symbol of symbols) {
    if (!symbol.value) continue;
    const list = symbolsByAddress.get(symbol.value) ?? [];
    list.push(symbol);
    symbolsByAddress.set(symbol.value, list);
  }
  const symbolsByName = new Map();
  for (const symbol of definedSymbols) {
    const list = symbolsByName.get(symbol.canonicalName) ?? [];
    list.push(symbol);
    symbolsByName.set(symbol.canonicalName, list);
  }
  function symbolByName(name) {
    const matches = symbolsByName.get(name) ?? [];
    addAssertion('server-elf', `symbol.${name}.count`, `${name} resolves uniquely`, matches.length === 1, matches.length);
    if (matches.length !== 1) throw new Error(`symbol ${name} count=${matches.length}`);
    return matches[0];
  }
  function symbolsAt(address) {
    return symbolsByAddress.get(address) ?? [];
  }
  function canonicalNameAt(address) {
    const list = symbolsAt(address).filter((symbol) => symbol.canonicalName);
    const exact = list.find((symbol) => !symbol.name.includes('@'));
    return (exact ?? list[0])?.canonicalName ?? null;
  }
  function fileOffsetForVirtual(address) {
    for (const segment of segments) {
      if (address >= segment.virtualAddress && address < segment.virtualAddress + segment.fileSize) {
        return segment.fileOffset + (address - segment.virtualAddress);
      }
    }
    return -1;
  }
  function readVirtual(address, size, id) {
    const offset = fileOffsetForVirtual(address);
    const pass = offset >= 0 && offset + size <= buffer.length;
    addAssertion('server-elf', id, `${id} maps ${hex(address)}`, pass, { address: hex(address), size });
    if (!pass) throw new Error(`unmapped server virtual range ${hex(address)} + ${size}`);
    return buffer.subarray(offset, offset + size);
  }
  function readString(address, id) {
    const offset = fileOffsetForVirtual(address);
    const pass = offset >= 0;
    addAssertion('server-elf', id, `${id} maps string ${hex(address)}`, pass, hex(address));
    return readCString(buffer, offset);
  }
  return {
    buffer,
    programHeaderOffset,
    programHeaderEntrySize,
    programHeaderCount,
    segments,
    sections,
    textSection,
    fileOffsetToVirtualAddress: textSection.address - textSection.fileOffset,
    symbols,
    definedSymbols,
    symbolsByAddress,
    symbolsAt,
    symbolByName,
    canonicalNameAt,
    readVirtual,
    readString,
    fileOffsetForVirtual,
  };
}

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
  let operation = null;
  let target = null;
  let immediate = null;
  let immediateSize = 0;
  let modrm = null;
  let width = operandSize / 8;
  let memoryWidth = null;
  let memoryAccess = null;
  let comparison = null;
  let pointerArithmetic = null;
  let controlFlow = null;
  let clearsTracking = false;
  let valid = true;
  const instructionAddress = fileOffsetToVirtualAddress + start;
  const decodeModRm = (operandWidth, accessMode = null, trackWidth = operandWidth) => {
    modrm = parseModRm(buffer, cursor, operandSize);
    cursor = modrm.cursor;
    memoryWidth = trackWidth;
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
      readRelative(4, 'jcc');
      controlFlow = 'conditional';
    } else if ([0x05, 0x06, 0x07, 0x08, 0x09, 0x0b, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x77, 0xaa].includes(second)) {
      mnemonic = `op0f${second.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(second)) {
      width = second === 0xb6 || second === 0xbe ? 1 : 2;
      memoryWidth = width;
      decodeModRm(width, 'read', width);
      mnemonic = second >= 0xbe ? 'movsx' : 'movzx';
      operation = 'extend';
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
      clearsTracking = true;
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
      pointerArithmetic = { operation: 'sub', register: modrm.rmReg, immediate: null };
      mnemonic = 'sub';
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    } else if (operationIndex === 0 && (opcode & 1) === 1 && modrm.mod === 3) {
      pointerArithmetic = { operation: 'add', register: modrm.rmReg, immediate: null };
      mnemonic = 'add';
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    } else {
      mnemonic = `alu${operationIndex}`;
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    }
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    width = 1;
    readImmediate(1);
    mnemonic = opcode === 0x3c ? 'cmp' : 'alu-imm';
    if (opcode === 0x3c) comparison = { kind: 'cmp', width: 1, immediate, accumulator: true };
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    readImmediate(width);
    mnemonic = opcode === 0x3d ? 'cmp' : 'alu-imm';
    if (opcode === 0x3d) comparison = { kind: 'cmp', width, immediate, accumulator: true };
    if (opcode === 0x05 || opcode === 0x2d) {
      pointerArithmetic = {
        operation: opcode === 0x05 ? 'add' : 'sub',
        register: 0,
        immediate,
      };
    }
  } else if (opcode >= 0x40 && opcode <= 0x47) {
    pointerArithmetic = { operation: 'inc', register: opcode - 0x40, immediate: 1 };
    mnemonic = 'inc';
  } else if (opcode >= 0x48 && opcode <= 0x4f) {
    pointerArithmetic = { operation: 'dec', register: opcode - 0x48, immediate: -1 };
    mnemonic = 'dec';
  } else if (opcode >= 0x50 && opcode <= 0x57) {
    mnemonic = 'push';
  } else if (opcode >= 0x58 && opcode <= 0x5f) {
    mnemonic = 'pop';
  } else if (opcode === 0x60) {
    mnemonic = 'pushad';
  } else if (opcode === 0x61) {
    mnemonic = 'popad';
    clearsTracking = true;
  } else if (opcode === 0x63) {
    width = 2;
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
    readRelative(1, 'jcc');
    controlFlow = 'conditional';
  } else if (opcode === 0x80 || opcode === 0x82) {
    decodeModRm(1, 'read', 1);
    readImmediate(1);
    if (modrm.regField === 7) {
      mnemonic = 'cmp';
      comparison = { kind: 'cmp', width: 1, immediate };
    } else {
      mnemonic = `group1-${modrm.regField}`;
      if (memoryAccess) memoryAccess.mode = 'readwrite';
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
    if (modrm.regField === 7) {
      comparison = { kind: 'cmp', width, immediate };
    } else if ([0, 5].includes(modrm.regField) && modrm.mod === 3 && width === 4) {
      pointerArithmetic = {
        operation: mnemonic,
        register: modrm.rmReg,
        immediate,
      };
    } else if (memoryAccess) {
      memoryAccess.mode = 'readwrite';
    }
  } else if (opcode === 0x84 || opcode === 0x85) {
    width = opcode === 0x84 ? 1 : width;
    decodeModRm(width, 'read', width);
    mnemonic = 'test';
    comparison = { kind: 'test', width, immediate: null };
  } else if (opcode === 0x86 || opcode === 0x87) {
    width = opcode === 0x86 ? 1 : width;
    decodeModRm(width, 'readwrite', width);
    mnemonic = 'xchg';
  } else if ([0x88, 0x89].includes(opcode)) {
    width = opcode === 0x88 ? 1 : width;
    decodeModRm(width, 'write', width);
    mnemonic = 'mov-store';
  } else if ([0x8a, 0x8b].includes(opcode)) {
    width = opcode === 0x8a ? 1 : width;
    decodeModRm(width, 'read', width);
    mnemonic = 'mov-load';
  } else if (opcode === 0x8c || opcode === 0x8e) {
    width = 2;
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
    memoryWidth = width;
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
    operation = 'mov-imm-byte';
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
    clearsTracking = true;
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
  } else if (opcode === 0xd6 || opcode === 0xd7) {
    mnemonic = opcode === 0xd6 ? 'salc' : 'xlat';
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
      if (modrm.isMemory) memoryAccess.mode = modrm.regField === 2 ? 'readwrite' : 'read';
    }
  } else if (opcode === 0xfe || opcode === 0xff) {
    width = opcode === 0xfe ? 1 : width;
    decodeModRm(width, 'read', width);
    const group = modrm.regField;
    if (group === 0 || group === 1) {
      mnemonic = group === 0 ? 'inc' : 'dec';
      if (modrm.mod === 3 && width === 4) {
        pointerArithmetic = {
          operation: mnemonic,
          register: modrm.rmReg,
          immediate: group === 0 ? 1 : -1,
        };
      }
      if (modrm.isMemory) memoryAccess.mode = 'readwrite';
    } else if (group === 2 || group === 6) {
      mnemonic = group === 2 ? 'call-indirect' : 'push';
      if (group === 2) controlFlow = 'indirect-call';
    } else if (group === 4) {
      mnemonic = 'jmp-indirect';
      controlFlow = 'indirect-jump';
    } else {
      mnemonic = `group5-${group}`;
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
    operation,
    target,
    immediate,
    immediateSize,
    width,
    memoryWidth,
    memoryAccess,
    comparison,
    pointerArithmetic,
    controlFlow,
    modrm,
    prefix66,
    repeatPrefix,
    lockPrefix,
    addressSize,
    valid,
    start,
    clearsTracking,
  };
}

function decodeSpan(fileBuffer, fileStart, addressStart, size) {
  const instructions = [];
  let invalidInstructions = 0;
  let position = fileStart;
  const end = fileStart + size;
  while (position < end) {
    const instruction = decodeInstruction(fileBuffer, position, addressStart - fileStart);
    instructions.push(instruction);
    if (!instruction.valid) invalidInstructions += 1;
    position += instruction.length;
  }
  return {
    instructions,
    invalidInstructions,
    exactBoundary: position === end,
    byteCount: size,
  };
}

const clientPe = parsePe(clientBuffer);
const serverElf = parseElf(zonedBuffer);

const CLIENT_IMAGE_BASE = clientPe.imageBase;
const SERVER_TEXT_DELTA = serverElf.textSection.address - serverElf.textSection.fileOffset;
const PACKET_MAGIC = 0xb38c;
const QUEUE_OBJECT_BASE = 0x083f_d6c0;
const QUEUE_COUNT_ADDRESS = 0x083f_d6c4;
const QUEUE_RECORD_BASE = 0x083f_d6cc;
const QUEUE_RECORD_STRIDE = 532;
const SERVER_TIMECODE_ADDRESS = 0x083e_982c;

function clientFileOffset(address) {
  return clientPe.virtualToFileOffset(address);
}

function rawClientBytes(address, size) {
  const offset = clientFileOffset(address);
  if (offset < 0 || offset + size > clientBuffer.length) {
    throw new Error(`unmapped client range ${hex(address)} + ${size}`);
  }
  return clientBuffer.subarray(offset, offset + size);
}

function rawServerBytes(address, size) {
  const offset = serverElf.fileOffsetForVirtual(address);
  if (offset < 0 || offset + size > zonedBuffer.length) {
    throw new Error(`unmapped server range ${hex(address)} + ${size}`);
  }
  return zonedBuffer.subarray(offset, offset + size);
}

function assertRawBytes(area, id, address, expectedHex, reader = rawServerBytes) {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = reader(address, expected.length);
  const actualHex = hexBytes(actual);
  addAssertion(area, id, `${id} matches raw bytes at ${hex(address)}`, actualHex === expectedHex, {
    address: hex(address),
    bytes: actualHex,
    expected: expectedHex,
  });
  return actual;
}

function decodeClientSpan(id, address, size) {
  const offset = clientFileOffset(address);
  if (offset < 0) throw new Error(`unmapped client span ${id} at ${hex(address)}`);
  return decodeSpan(clientBuffer, offset, address, size);
}

function decodeServerSpan(id, address, size) {
  const offset = serverElf.fileOffsetForVirtual(address);
  if (offset < 0) throw new Error(`unmapped server span ${id} at ${hex(address)}`);
  return decodeSpan(zonedBuffer, offset, address, size);
}

function instructionEvidence(instruction) {
  return {
    address: hex(instruction.address),
    bytes: hexBytes(instruction.bytes),
    mnemonic: instruction.mnemonic,
    target: instruction.target === null ? null : hex(instruction.target),
    immediate: instruction.immediate === null ? null : instruction.immediate,
    controlFlow: instruction.controlFlow,
    memoryAccess: instruction.memoryAccess,
  };
}

function directCallEvidence(decoded) {
  return decoded.instructions
    .filter((instruction) => instruction.mnemonic === 'call')
    .map((instruction) => ({
      site: hex(instruction.address),
      bytes: hexBytes(instruction.bytes),
      target: hex(instruction.target),
      targetName: serverElf.canonicalNameAt(instruction.target),
      targetSymbols: (serverElf.symbolsAt(instruction.target) ?? []).map((symbol) => symbol.name),
    }));
}

function indirectCallEvidence(decoded) {
  return decoded.instructions
    .filter((instruction) => instruction.controlFlow === 'indirect-call')
    .map(instructionEvidence);
}

function meaningfulCallNames(calls) {
  return calls
    .map((call) => call.targetName)
    .filter((name) => name && name !== 'mcount');
}

function assertHexEqual(area, id, actualBytes, expectedHex, context = null) {
  const actual = hexBytes(actualBytes);
  addAssertion(area, id, `${id} matches ${expectedHex}`, actual === expectedHex, {
    bytes: actual,
    expected: expectedHex,
    context,
  });
  return actual === expectedHex;
}

function residueBytes(size, seed) {
  const buffer = Buffer.alloc(size);
  for (let index = 0; index < size; index += 1) {
    buffer[index] = (seed + index * 13) & 0xff;
  }
  return buffer;
}

function strncpyBuffer128(source) {
  const bytes = Buffer.isBuffer(source) ? source : Buffer.from(source, 'utf8');
  const output = Buffer.alloc(128);
  let cursor = 0;
  for (; cursor < 128; cursor += 1) {
    if (cursor >= bytes.length) {
      throw new Error('strncpy fixture source must contain NUL or at least 128 bytes');
    }
    const value = bytes[cursor];
    if (value === 0) break;
    output[cursor] = value;
  }
  if (cursor === 128 && bytes.length < 128) {
    throw new Error('unterminated short strncpy fixture source');
  }
  return output;
}

const clientBuilders = [
  {
    id: 'client_802f_destroy_held',
    opcode: 0x802f,
    opcodeHex: '0x802f',
    handler: 'DoUpDestroyHeld',
    address: 0x0045_2320,
    size: 0x60,
    sha256: 'd14796044cac44d5d25df971da25904d02552b8a8d990c8544e6890c0630feed',
    wireBytes: 10,
    declaredLength: 6,
    payloadBytes: 2,
    returnImmediate: null,
    anchors: [
      ['timecode_guard', 0x0045_2326, '8b461485c0'],
      ['magic_store', 0x0045_232b, '66c74424048cb3'],
      ['spawn_load', 0x0045_2349, '8b86e4000000'],
      ['length_store', 0x0045_2352, '66c74424060600'],
      ['opcode_store', 0x0045_2359, '66c74424082f80'],
      ['spawn_store', 0x0045_2360, '668b0866894c240c'],
      ['send_size', 0x0045_2370, '6a0a'],
    ],
  },
  {
    id: 'client_8030_take_held',
    opcode: 0x8030,
    opcodeHex: '0x8030',
    handler: 'DoUpTakeHeld',
    address: 0x0045_0c50,
    size: 0x71,
    sha256: '93fc92ce0e251c04ebf36be7d50d27d6049da357a0f50e71ac189e4d05039c66',
    wireBytes: 12,
    declaredLength: 8,
    payloadBytes: 4,
    returnImmediate: 8,
    anchors: [
      ['timecode_guard', 0x0045_0c56, '8b461485c0'],
      ['magic_store', 0x0045_0c5b, '66c74424048cb3'],
      ['spawn_load', 0x0045_0c79, '8b86e4000000'],
      ['slot_type_arg_load', 0x0045_0c7f, '8a542414'],
      ['length_store', 0x0045_0c83, '66c74424060800'],
      ['opcode_store', 0x0045_0c8a, '66c74424083080'],
      ['slot_index_arg_load', 0x0045_0c94, '8a442418'],
      ['spawn_store', 0x0045_0c98, '66894c240c'],
      ['slot_index_store', 0x0045_0ca0, '8844240f'],
      ['slot_type_store', 0x0045_0ca4, '8854240e'],
      ['send_size', 0x0045_0cb0, '6a0c'],
      ['ret_complete', 0x0045_0cbe, 'c20800'],
    ],
  },
  {
    id: 'client_8033_fixed',
    opcode: 0x8033,
    opcodeHex: '0x8033',
    handler: 'DoUpPlayerShortcut',
    address: 0x0045_07f0,
    size: 0x90,
    sha256: '3f55b6b732a0e4f888aa7b31a9bc0024f036a8ed153bb8acba492587ce3fa9c5',
    wireBytes: 142,
    declaredLength: 138,
    payloadBytes: 134,
    returnImmediate: 8,
    anchors: [
      ['timecode_guard', 0x0045_07f9, '8b461485c0'],
      ['magic_store', 0x0045_07fe, '66c74424048cb3'],
      ['spawn_load', 0x0045_081c, '8b86e4000000'],
      ['macro_arg_load', 0x0045_0822, '668b942498000000'],
      ['length_store', 0x0045_082a, '66c74424068a00'],
      ['opcode_store', 0x0045_0831, '66c74424083380'],
      ['item_arg_load', 0x0045_083b, '668b84249c000000'],
      ['spawn_store', 0x0045_0843, '66894c240c'],
      ['item_store', 0x0045_084b, '6689442410'],
      ['macro_store', 0x0045_0850, '668954240e'],
      ['send_size', 0x0045_085d, '688e000000'],
    ],
  },
  {
    id: 'client_8033_array',
    opcode: 0x8033,
    opcodeHex: '0x8033',
    handler: 'DoUpPlayerShortcut',
    address: 0x0045_0910,
    size: 0xa0,
    sha256: '94f8b0fe3619bdfa95a4ffa15ef567a6b467d6f6cb2eee6a1b8015de9a680432',
    wireBytes: 142,
    declaredLength: 138,
    payloadBytes: 134,
    returnImmediate: 8,
    anchors: [
      ['timecode_guard', 0x0045_0919, '8b461485c0'],
      ['magic_store', 0x0045_091e, '66c74424048cb3'],
      ['spawn_load', 0x0045_093c, '8b86e4000000'],
      ['macro_arg_load', 0x0045_0942, '668b942498000000'],
      ['length_store', 0x0045_094a, '66c74424068a00'],
      ['opcode_store', 0x0045_0951, '66c74424083380'],
      ['text_arg_load', 0x0045_095b, '8b84249c000000'],
      ['strncpy_size', 0x0045_0962, '6880000000'],
      ['spawn_store', 0x0045_0967, '66894c2410'],
      ['text_source_push', 0x0045_096c, '50'],
      ['text_dest_lea', 0x0045_096d, '8d4c241a'],
      ['macro_store', 0x0045_0972, '668954241a'],
      ['sentinel_store', 0x0045_0977, '66c744241cffff'],
      ['strncpy_iat_call', 0x0045_097e, 'ff15d0e26600'],
      ['send_size', 0x0045_0992, '688e000000'],
    ],
  },
  {
    id: 'client_8384_shortcut_item',
    opcode: 0x8384,
    opcodeHex: '0x8384',
    handler: 'DoUpPlayerShortcutItem',
    address: 0x0045_0880,
    size: 0x90,
    sha256: 'de0ebddcbd53a23f7fff0479980262fb84d1fe755d10622e55fab38bd377e265',
    wireBytes: 16,
    declaredLength: 12,
    payloadBytes: 8,
    returnImmediate: 8,
    anchors: [
      ['timecode_guard', 0x0045_0886, '8b461485c0'],
      ['magic_store', 0x0045_088b, '66c74424048cb3'],
      ['spawn_load', 0x0045_08a9, '8b86e4000000'],
      ['macro_arg_load', 0x0045_08af, '668b542418'],
      ['length_store', 0x0045_08b4, '66c74424060c00'],
      ['opcode_store', 0x0045_08bb, '66c74424088483'],
      ['packed_arg_load', 0x0045_08c5, '8b44241c'],
      ['spawn_store', 0x0045_08c9, '66894c240c'],
      ['macro_store', 0x0045_08ce, '668954240e'],
      ['arg_repack', 0x0045_08d3, '8b560433c98acc'],
      ['sentinel_store', 0x0045_08da, '66c7442410feff'],
      ['slot_type_store', 0x0045_08e1, '88442412'],
      ['slot_index_store', 0x0045_08e5, '884c2413'],
      ['send_size', 0x0045_08f1, '6a10'],
    ],
  },
  {
    id: 'client_8108_delete_shortcut',
    opcode: 0x8108,
    opcodeHex: '0x8108',
    handler: 'DoUpDeletePlayerShortcut',
    address: 0x0045_09b0,
    size: 0x70,
    sha256: '1ceeb98d66914f87de328bfd02554cc642376738629e39d88dd912ae8fb349f6',
    wireBytes: 12,
    declaredLength: 8,
    payloadBytes: 4,
    returnImmediate: 4,
    anchors: [
      ['timecode_guard', 0x0045_09b6, '8b461485c0'],
      ['magic_store', 0x0045_09bb, '66c74424048cb3'],
      ['spawn_load', 0x0045_09d9, '8b86e4000000'],
      ['macro_arg_load', 0x0045_09df, '668b542414'],
      ['length_store', 0x0045_09e4, '66c74424060800'],
      ['opcode_store', 0x0045_09eb, '66c74424080881'],
      ['spawn_store', 0x0045_09f8, '66894c240c'],
      ['macro_store', 0x0045_09fd, '668954240e'],
      ['send_size', 0x0045_0a0a, '6a0c'],
    ],
  },
];
const clientBuilderById = Object.fromEntries(clientBuilders.map((builder) => [builder.id, builder]));

const clientBuildersVerified = clientBuilders.map((builder) => {
  const bytes = rawClientBytes(builder.address, builder.size);
  const spanSha256 = sha256(bytes);
  addAssertion(
    'client-builders',
    `client.builder.${builder.id}.identity`,
    `${builder.id} span bytes and SHA-256 match`,
    bytes.length === builder.size && spanSha256 === builder.sha256,
    { address: hex(builder.address), bytes: builder.size, sha256: spanSha256 },
  );
  const decoded = decodeClientSpan(builder.id, builder.address, builder.size);
  addAssertion(
    'client-builders',
    `client.builder.${builder.id}.decode`,
    `${builder.id} decodes to one exact instruction boundary with no invalid bytes`,
    decoded.invalidInstructions === 0 && decoded.exactBoundary,
    {
      instructionCount: decoded.instructions.length,
      invalidInstructions: decoded.invalidInstructions,
      exactBoundary: decoded.exactBoundary,
      byteCount: decoded.byteCount,
    },
  );
  const last = [...decoded.instructions]
    .reverse()
    .find((instruction) => instruction.mnemonic !== 'nop');
  const trailingPaddingBytes = decoded.instructions
    .slice(decoded.instructions.indexOf(last) + 1)
    .reduce((total, instruction) => total + instruction.bytes.length, 0);
  const trailingPaddingHex = hexBytes(
    bytes.subarray(bytes.length - trailingPaddingBytes),
  );
  addAssertion(
    'client-builders',
    `client.builder.${builder.id}.ret_contract`,
    `${builder.id} ends with the expected ret form`,
    last.mnemonic === 'ret' && last.immediate === builder.returnImmediate,
    {
      last: instructionEvidence(last),
      expectedImmediate: builder.returnImmediate,
      trailingPaddingBytes,
      trailingPaddingHex,
    },
  );
  for (const [role, address, expectedHex] of builder.anchors) {
    assertRawBytes(
      'client-builders',
      `client.builder.${builder.id}.${role}`,
      address,
      expectedHex,
      rawClientBytes,
    );
  }
  addAssertion(
    'client-builders',
    `client.builder.${builder.id}.frame_contract`,
    `${builder.id} emits ${builder.wireBytes} bytes with declared length ${builder.declaredLength}`,
    builder.wireBytes === builder.declaredLength + 4
      && builder.payloadBytes === builder.declaredLength - 4,
    {
      wireBytes: builder.wireBytes,
      declaredLength: builder.declaredLength,
      payloadBytes: builder.payloadBytes,
    },
  );
  return {
    ...builder,
    addressHex: hex(builder.address),
    spanSha256,
    decoded,
    directCalls: directCallEvidence(decoded),
    indirectCalls: indirectCallEvidence(decoded),
  };
});

const corrected8030Span = {
  initialCandidate: {
    bytes: 0x70,
    expectedRetTail: 'c208',
    sha256: '71b3254c90c7f3bf86620475abb43c9b807bb4aff39e7ac33ca48eb7b8d705f1',
    defect: 'truncates the final zero byte of ret imm16 (c2 08 00)',
  },
  canonical: {
    bytes: 0x71,
    retSite: '0x00450cbe',
    retBytes: 'c20800',
    sha256: clientBuilderById.client_8030_take_held.sha256,
    reason: 'decodeSpan ends exactly after the third byte of ret 8 at 0x00450cc0',
  },
};
assertEqual(
  'client-builders',
  'client.builder.client_8030_take_held.corrected_span',
  {
    bytes: clientBuilderById.client_8030_take_held.size,
    sha256: clientBuilderById.client_8030_take_held.sha256,
    retBytes: hexBytes(rawClientBytes(0x0045_0cbe, 3)),
  },
  {
    bytes: 0x71,
    sha256: '93fc92ce0e251c04ebf36be7d50d27d6049da357a0f50e71ac189e4d05039c66',
    retBytes: 'c20800',
  },
);

const clientCallSites = [
  { site: 0x0048_308f, builderId: 'client_802f_destroy_held', bytes: 'e88cf2fcff' },
  { site: 0x0047_9cd3, builderId: 'client_8030_take_held', bytes: 'e8786ffdff' },
  { site: 0x0047_c5e7, builderId: 'client_8030_take_held', bytes: 'e86446fdff' },
  { site: 0x0047_c885, builderId: 'client_8033_fixed', bytes: 'e8663ffdff' },
  { site: 0x0047_c539, builderId: 'client_8033_array', bytes: 'e8d243fdff' },
  { site: 0x0047_d04f, builderId: 'client_8384_shortcut_item', bytes: 'e82c38fdff' },
  { site: 0x0047_c8bf, builderId: 'client_8108_delete_shortcut', bytes: 'e8ec40fdff' },
  { site: 0x0047_d060, builderId: 'client_8108_delete_shortcut', bytes: 'e84b39fdff' },
].map((site) => {
  const bytes = rawClientBytes(site.site, 5);
  const target = (site.site + 5 + bytes.readInt32LE(1)) >>> 0;
  const builder = clientBuilderById[site.builderId];
  addAssertion(
    'client-call-sites',
    `client.callsite.${site.builderId}.${site.site.toString(16)}.bytes`,
    `client call site ${hex(site.site)} has the pinned raw E8 bytes`,
    hexBytes(bytes) === site.bytes,
    { site: hex(site.site), bytes: hexBytes(bytes), expected: site.bytes },
  );
  addAssertion(
    'client-call-sites',
    `client.callsite.${site.builderId}.${site.site.toString(16)}.target`,
    `client call site ${hex(site.site)} resolves to ${builder.handler}`,
    target === builder.address,
    { site: hex(site.site), target: hex(target), expected: hex(builder.address) },
  );
  return { ...site, siteHex: hex(site.site), target: hex(target), targetHandler: builder.handler };
});

const strncpyIatAddress = 0x0066_e2d0;
const strncpyImportName = clientPe.readIatImportName(
  strncpyIatAddress,
  'client.iat.strncpy',
);
const strncpyIatPointer = clientPe.readVirtual(
  strncpyIatAddress,
  4,
  'client.iat.strncpy.value',
).readUInt32LE(0);
const strncpyIatNameAddress = (CLIENT_IMAGE_BASE + strncpyIatPointer + 2) >>> 0;
addAssertion(
  'client-iat',
  'client.iat.strncpy.name',
  '0x0066e2d0 resolves specifically to strncpy',
  strncpyImportName === 'strncpy',
  { importName: strncpyImportName },
);
addAssertion(
  'client-iat',
  'client.iat.strncpy.layout',
  'strncpy IAT pointer/name addresses match the PE hint-name record',
  strncpyIatPointer === 0x003e_d2b6 && strncpyIatNameAddress === 0x007e_d2b8,
  { pointer: hex(strncpyIatPointer), nameAddress: hex(strncpyIatNameAddress) },
);
const strncpyIndirectCall = decodeClientSpan('client.iat.strncpy.callsite', 0x0045_097e, 6)
  .instructions[0];
addAssertion(
  'client-iat',
  'client.iat.strncpy.indirect_call',
  '0x0045097e is an indirect call through the exact strncpy IAT slot',
  strncpyIndirectCall.controlFlow === 'indirect-call'
    && strncpyIndirectCall.memoryAccess?.absolute === true
    && strncpyIndirectCall.memoryAccess?.displacement === strncpyIatAddress
    && hexBytes(strncpyIndirectCall.bytes) === 'ff15d0e26600',
  instructionEvidence(strncpyIndirectCall),
);

function clientSpawnId(value) {
  if (value === null || value === undefined) {
    throw new Error('client builder dereferences [[this+0xe4]] without a null guard');
  }
  if (typeof value === 'number') return value & 0xffff;
  if (Buffer.isBuffer(value)) {
    if (value.length < 2) throw new Error('spawn object buffer must be at least 2 bytes');
    return value.readUInt16LE(0) & 0xffff;
  }
  return Number(value.spawnId) & 0xffff;
}

function buildClientModel(builderId, options = {}) {
  const builder = clientBuilderById[builderId];
  const seed = options.residueSeed ?? 0xc3;
  const wire = residueBytes(builder.wireBytes, seed);
  const residue = Buffer.from(wire);
  wire.writeUInt16LE(PACKET_MAGIC, 0);
  wire.writeUInt16LE(builder.declaredLength, 2);
  wire.writeUInt16LE(builder.opcode, 4);
  if (options.timerPresent) {
    wire.writeUInt16LE((options.timerValue ?? 0x1234) & 0xffff, 6);
  }
  const spawnId = clientSpawnId(options.spawnObject);
  wire.writeUInt16LE(spawnId, 8);

  if (builderId === 'client_802f_destroy_held') {
    return { wire, residue, fields: { spawnId } };
  }
  if (builderId === 'client_8030_take_held') {
    wire.writeUInt8((options.slotType ?? 0) & 0xff, 10);
    wire.writeUInt8((options.slotIndex ?? 0) & 0xff, 11);
    return {
      wire,
      residue,
      fields: { spawnId, slotType: wire[10], slotIndex: wire[11] },
    };
  }
  if (builderId === 'client_8033_fixed') {
    wire.writeUInt16LE((options.macroId ?? 0) & 0xffff, 10);
    wire.writeUInt16LE((options.itemId ?? 0) & 0xffff, 12);
    return {
      wire,
      residue,
      fields: {
        spawnId,
        macroId: wire.readUInt16LE(10),
        itemId: wire.readUInt16LE(12),
        untouchedTail: Buffer.from(wire.subarray(14, 142)),
      },
    };
  }
  if (builderId === 'client_8033_array') {
    wire.writeUInt16LE((options.macroId ?? 0) & 0xffff, 10);
    wire.writeUInt16LE(0xffff, 12);
    strncpyBuffer128(options.textSource ?? Buffer.from('\0')).copy(wire, 14);
    return {
      wire,
      residue,
      fields: {
        spawnId,
        macroId: wire.readUInt16LE(10),
        sentinel: wire.readUInt16LE(12),
        text: Buffer.from(wire.subarray(14, 142)),
      },
    };
  }
  if (builderId === 'client_8384_shortcut_item') {
    const arg1 = (options.arg1 ?? 0) & 0xffff;
    const arg2 = (options.arg2 ?? 0) >>> 0;
    wire.writeUInt16LE(arg1, 10);
    wire.writeUInt16LE(0xfffe, 12);
    wire.writeUInt8(arg2 & 0xff, 14);
    wire.writeUInt8((arg2 >>> 8) & 0xff, 15);
    return {
      wire,
      residue,
      fields: {
        spawnId,
        arg1,
        sentinel: wire.readUInt16LE(12),
        slotType: wire[14],
        slotIndex: wire[15],
        ignoredHigh16Bits: (arg2 & 0xffff0000) >>> 0,
      },
    };
  }
  if (builderId === 'client_8108_delete_shortcut') {
    wire.writeUInt16LE((options.macroId ?? 0) & 0xffff, 10);
    return {
      wire,
      residue,
      fields: { spawnId, macroId: wire.readUInt16LE(10) },
    };
  }
  throw new Error(`unknown client builder model: ${builderId}`);
}

const clientBuilderModels = {};
for (const builder of clientBuilders) {
  const presentOptions = {
    timerPresent: true,
    timerValue: 0x1234,
    spawnObject: { spawnId: 0xbeef },
    slotType: 0x12,
    slotIndex: 0x34,
    macroId: 0x2345,
    itemId: 0x6789,
    textSource: Buffer.from('alpha\0ignored', 'utf8'),
    arg1: 0x89ab,
    arg2: 0xabcd_9876,
    residueSeed: 0xc3,
  };
  const present = buildClientModel(builder.id, presentOptions);
  const absent = buildClientModel(builder.id, {
    ...presentOptions,
    timerPresent: false,
    residueSeed: 0x5a,
  });
  addAssertion(
    'client-models',
    `fixture.client.${builder.id}.timer_present`,
    `${builder.id} writes timer 0x1234 when [this+0x14] is non-null`,
    present.wire.readUInt16LE(0) === PACKET_MAGIC
      && present.wire.readUInt16LE(2) === builder.declaredLength
      && present.wire.readUInt16LE(4) === builder.opcode
      && present.wire.readUInt16LE(6) === 0x1234
      && present.wire.readUInt16LE(8) === 0xbeef,
    {
      hex: hexBytes(present.wire),
      fields: present.fields,
    },
  );
  addAssertion(
    'client-models',
    `fixture.client.${builder.id}.timer_absent_residue`,
    `${builder.id} skips the timecode store when [this+0x14] is null, preserving stack residue at wire+6..+7`,
    absent.wire.readUInt16LE(6) === absent.residue.readUInt16LE(6)
      && absent.wire.readUInt16LE(6) !== 0x1234,
    {
      hex: hexBytes(absent.wire),
      actualTimecodeBytes: absent.wire.subarray(6, 8).toString('hex'),
      expectedResidue: absent.residue.subarray(6, 8).toString('hex'),
    },
  );
  clientBuilderModels[builder.id] = { present, absent };
}

const fixedShortcutFixture = clientBuilderModels.client_8033_fixed;
addAssertion(
  'client-models',
  'fixture.client.8033_fixed.trailing_residue',
  '0x8033 fixed builder preserves all 128 bytes of untouched stack residue at wire+14..+141',
  hexBytes(fixedShortcutFixture.present.fields.untouchedTail)
    === hexBytes(fixedShortcutFixture.present.residue.subarray(14, 142)),
  {
    tailHex: hexBytes(fixedShortcutFixture.present.fields.untouchedTail),
    expectedResidueHex: hexBytes(fixedShortcutFixture.present.residue.subarray(14, 142)),
  },
);

const arrayShortcutFixture = clientBuilderModels.client_8033_array;
addAssertion(
  'client-models',
  'fixture.client.8033_array.strncpy',
  '0x8033 array builder records sentinel 0xffff and strncpy-pads the 128-byte text field',
  arrayShortcutFixture.present.wire.readUInt16LE(10) === 0x2345
    && arrayShortcutFixture.present.wire.readUInt16LE(12) === 0xffff
    && arrayShortcutFixture.present.wire.subarray(14, 19).toString('latin1') === 'alpha'
    && arrayShortcutFixture.present.wire[19] === 0
    && arrayShortcutFixture.present.wire.subarray(20, 142).every((byte) => byte === 0),
  {
    macroId: arrayShortcutFixture.present.wire.readUInt16LE(10),
    sentinel: `0x${arrayShortcutFixture.present.wire.readUInt16LE(12).toString(16)}`,
    textHeadHex: arrayShortcutFixture.present.wire.subarray(14, 32).toString('hex'),
  },
);

const shortcutItemFixture = clientBuilderModels.client_8384_shortcut_item;
addAssertion(
  'client-models',
  'fixture.client.8384.repack',
  '0x8384 stores arg1 at +10, 0xfffe at +12, and only arg2 low16 little-endian at +14..+15',
  shortcutItemFixture.present.wire.readUInt16LE(10) === 0x89ab
    && shortcutItemFixture.present.wire.readUInt16LE(12) === 0xfffe
    && shortcutItemFixture.present.wire[14] === 0x76
    && shortcutItemFixture.present.wire[15] === 0x98
    && shortcutItemFixture.present.fields.ignoredHigh16Bits === 0xabcd0000,
  {
    hex: hexBytes(shortcutItemFixture.present.wire),
    fields: shortcutItemFixture.present.fields,
  },
);

const serverFunctionSpecs = [
  {
    id: 'DoUpDestroyHeld',
    role: 'handler',
    opcode: 0x802f,
    address: 0x080c_d8e4,
    size: 369,
    sha256: 'f43c1e46eae0f9b7f323d1e3d93d157c3592b3dc45ade71dfd46ac46c4c72c5e',
    expectedCalls: [
      'find_spawn_skey',
      'nwlog',
      'get_itemins_by_slottypeno',
      'db_log',
      'del_item_by_slottypeno',
      'DoDestroyHeld',
      'request_save_player_item',
      'nwlog',
    ],
  },
  {
    id: 'DoUpTakeHeld',
    role: 'handler',
    opcode: 0x8030,
    address: 0x080c_db8c,
    size: 1032,
    sha256: 'f381f01a42e07ea244ad96646bb855f35505f03a83d1c57f76deeaa1ae3ab5d0',
    expectedCalls: [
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
    ],
  },
  {
    id: 'DoUpPlayerShortcut',
    role: 'handler',
    opcode: 0x8033,
    address: 0x0808_40b4,
    size: 347,
    sha256: '8ecb467de1ffc857bc3b1d21220b9200818c7ff46fa9a6235ddb0dcd63a3cdca',
    expectedCalls: [
      'find_session',
      'nwlog',
      'nwlog',
      'nwlog',
      'strncpy',
      'send_change_shortcutlist',
      'request_save_player_shortcut',
    ],
  },
  {
    id: 'DoUpPlayerShortcutItem',
    role: 'handler',
    opcode: 0x8384,
    address: 0x0808_4210,
    size: 612,
    sha256: 'a2bf290e4e80fb51a0486a69846421853d411ec1f2970100f0cbbdd6b3c6ab29',
    expectedCalls: [
      'find_session',
      'nwlog',
      'nwlog',
      'nwlog',
      'lmemset',
      'get_items_idx',
      'get_itemins_by_items_idx',
      'send_change_shortcutlist_item',
      'nwlog',
      'request_save_player_shortcut',
    ],
  },
  {
    id: 'DoUpDeletePlayerShortcut',
    role: 'handler',
    opcode: 0x8108,
    address: 0x0808_3e30,
    size: 641,
    sha256: '6d5e51d92049174284db9a909fe2925be829f10cdb7c0b62ac7521f3f09fc6ee',
    expectedCalls: [
      'find_session',
      'nwlog',
      'nwlog',
      'nwlog',
      'get_itemins_by_slottypeno',
      'nwlog',
      'nwlog',
      'lmemset',
      'send_change_shortcutlist',
      'request_save_player_shortcut',
    ],
  },
  {
    id: 'DoDestroyHeld',
    role: 'constructor',
    address: 0x080d_00a8,
    size: 141,
    sha256: '9d3031f6a5ee9d98dae599ed35c64e815810a8fe368d14d74fe41c4537c195e0',
    expectedCalls: ['lmemcpy', 'commit_addto_queue'],
  },
  {
    id: 'DoTakeHeld',
    role: 'constructor',
    address: 0x080d_0138,
    size: 141,
    sha256: '7c1875f3edbec2e4e8aca849e208e539f7940303d214af18cacd475a36f81075',
    expectedCalls: ['lmemcpy', 'commit_addto_queue'],
  },
  {
    id: 'DoTakeHeldBank',
    role: 'constructor',
    address: 0x080f_6300,
    size: 141,
    sha256: '767ac89f57286f92308d8e089b6456dd95fb37940ac67ed1cd6424c1487857e7',
    expectedCalls: ['lmemcpy', 'commit_addto_queue'],
  },
  {
    id: 'DoChangeShortcut',
    role: 'constructor',
    address: 0x0807_351c,
    size: 144,
    sha256: '900fb0963032be1883ded75e41ca81a08e2561c35ceef743f877809408c916cc',
    expectedCalls: ['lmemcpy', 'commit_addto_queue'],
  },
  {
    id: 'DoChangeShortcutItem',
    role: 'constructor',
    address: 0x0807_35ac,
    size: 141,
    sha256: 'e72fe4fc3ae782aa65372b0c24ced58f1309f4d0bc4e274b60f679619780948e',
    expectedCalls: ['lmemcpy', 'commit_addto_queue'],
  },
  {
    id: 'find_session',
    role: 'helper',
    address: 0x0807_7520,
    size: 58,
    sha256: 'bbe0755192e338e3ef32500d3f41c7419500301235a87d10b663c20f26ebe336',
    expectedCalls: [],
  },
  {
    id: 'find_session_spawnpointer',
    role: 'helper',
    address: 0x0807_7668,
    size: 114,
    sha256: '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1',
    expectedCalls: ['nwlog'],
  },
  {
    id: 'find_spawn_skey',
    role: 'helper',
    address: 0x0808_858c,
    size: 63,
    sha256: '6304b88e344d60adea3197f98088afaa519fc5e316c160fb1726e6469d1f65d6',
    expectedCalls: ['find_session'],
  },
  {
    id: 'is_valid_slotno',
    role: 'helper',
    address: 0x080c_da58,
    size: 307,
    sha256: '3f2c701f6305101c56e27c8bd34890c8101203128a69ef1b192974ffae6565ea',
    expectedCalls: [],
  },
  {
    id: 'is_spawn_casting',
    role: 'helper',
    address: 0x080a_1088,
    size: 84,
    sha256: '991633db91e1af749cd32af41d0f643603a27a2d2c7c6aede91a3e2f87b8bfdd',
    expectedCalls: [],
  },
  {
    id: 'send_TakeHeld',
    role: 'helper',
    address: 0x080c_edec,
    size: 117,
    sha256: '6329960be9ea05f526a22e50fe1ea1e776afa3b1e16df0e5102046498458207c',
    expectedCalls: ['find_session_spawnpointer', 'DoTakeHeld'],
  },
  {
    id: 'send_TakeHeldBank',
    role: 'helper',
    address: 0x080f_6854,
    size: 183,
    sha256: 'aae7ce954d282b4b57a54b6900b608454d2aaf5554061e02f2ae67186edfe5de',
    expectedCalls: [
      'find_session_spawnpointer',
      'lmemset',
      'lmemcpy',
      'lmemcpy',
      'DoTakeHeldBank',
    ],
  },
  {
    id: 'send_change_shortcutlist',
    role: 'helper',
    address: 0x0807_3848,
    size: 165,
    sha256: '3ec30deb4fdce5fb7b3933ab39dfe59eeb82d8aa44d0703a83158c2a5cb08f26',
    expectedCalls: ['find_session_spawnpointer', 'strncpy', 'DoChangeShortcut'],
  },
  {
    id: 'send_change_shortcutlist_item',
    role: 'helper',
    address: 0x0807_38f0,
    size: 128,
    sha256: '6ec233ce4f24ce8b3d0eefe8b79f12163047603fb15f054948b174fcc2e38721',
    expectedCalls: ['find_session_spawnpointer', 'DoChangeShortcutItem'],
  },
  {
    id: 'set_and_send_change_shortcutlist_item',
    role: 'helper',
    address: 0x0808_4474,
    size: 437,
    sha256: '25d06d7138bcc99bb0db64821554dfb3c422923090c4be054e17e207e9dd7950',
    expectedCalls: [
      'nwlog',
      'nwlog',
      'lmemset',
      'send_change_shortcutlist_item',
    ],
  },
  {
    id: 'take_helditem_auto',
    role: 'helper',
    address: 0x080c_df94,
    size: 548,
    sha256: 'b7cfa0cfe4692181414a4d4c336ce47e974808ab3a1fc287696b226ab3ee92c3',
    expectedCalls: [
      'get_itemins_by_slottypeno',
      'find_itembase',
      'is_spawn_casting',
      'find_equipslots_for_item',
      'get_itemins_by_slottypeno',
      'stack_merge_from_held',
      'send_TakeHeld',
      'send_TakeHeld',
      'player_wear_equip_item',
      'itemid_to_lookcode',
      'spawn_set_dirty_look',
      'autoinventory_helditem',
      'find_session_spawnpointer',
      'send_MsgNoArg',
      'send_TakeHeld',
    ],
  },
  {
    id: 'take_helditem_equip',
    role: 'helper',
    address: 0x080c_e1b8,
    size: 724,
    sha256: 'd4c807470251fac555bdbe288cf034e5ed9e70dd6eee7bd8420e15ca0070abe3',
    expectedCalls: [
      'get_itemins_by_slottypeno',
      'find_itembase',
      'is_player_item_equipable',
      'get_itemins_by_slottypeno',
      'send_TakeHeld',
      'player_wear_equip_item',
      'itemid_to_lookcode',
      'spawn_set_dirty_look',
      'stack_merge_from_held',
      'send_TakeHeld',
      'send_TakeHeld',
      'send_TakeHeld',
      'find_itembase',
      'player_strip_equip_item',
      'player_wear_equip_item',
      'itemid_to_lookcode',
      'spawn_set_dirty_look',
      'send_TakeHeld',
    ],
  },
  {
    id: 'take_helditem_cslot',
    role: 'helper',
    address: 0x080c_e48c,
    size: 541,
    sha256: 'b5f0196518c522ffe59031906ceea1f6f348930985a62a7781674082a1419bde',
    expectedCalls: [
      'get_itemins_by_slottypeno',
      'set_and_send_change_shortcutlist_item',
      'send_TakeHeld',
      'move_item_internal',
      'find_itembase',
      'stack_merge_from_held',
      'send_TakeHeld',
      'send_TakeHeld',
      'is_spawn_casting',
      'set_and_send_change_shortcutlist_item',
      'send_TakeHeld',
      'swap_item_internal',
    ],
  },
  {
    id: 'take_helditem_citem',
    role: 'helper',
    address: 0x080c_e6ac,
    size: 863,
    sha256: '9d883ec95326e43ef2016cb1910481ecaedf47c01ef211f70ff5ffaeadc67d5f',
    expectedCalls: [
      'get_items_idx',
      'find_itembase',
      'send_TakeHeld',
      'nwlog',
      'get_itemins_by_slottypeno',
      'find_itembase',
      'send_TakeHeld',
      'set_and_send_change_shortcutlist_item',
      'send_TakeHeld',
      'move_item_internal',
      'adjust_player_itemsweight_by_takingto_carryitem',
      'get_itemins_by_slottypeno',
      'find_itembase',
      'adjust_player_itemsweight_by_takingto_carryitem',
      'stack_merge_from_held',
      'send_TakeHeld',
      'send_TakeHeld',
      'set_and_send_change_shortcutlist_item',
      'send_TakeHeld',
      'swap_item_internal',
      'adjust_player_itemsweight_by_swap_held_carryitem',
    ],
  },
  {
    id: 'take_helditem_bslot',
    role: 'helper',
    address: 0x080f_6cdc,
    size: 902,
    sha256: '2cdeca49ee581fbd81c56e7941cea27200589bd7e8813517feda046ab1099331',
    expectedCalls: [
      'get_itemins_by_slottypeno',
      'find_itembase',
      'send_MsgNoArg',
      'send_MsgNoArg',
      'get_itemins_by_slottypeno',
      'find_itembase',
      'send_MsgNoArg',
      'send_MsgNoArg',
      'lmemset',
      'lmemset',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'move_item_held_to_bankslot',
      'send_TakeHeldBank',
      'get_itemins_by_slottypeno',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'stack_merge_from_held',
      'send_TakeHeldBank',
      'send_TakeHeldBank',
      'calc_items_weight_by_slottypeno',
      'calc_items_weight_by_slottypeno',
      'inc_dec_player_items_weight',
      'swap_item_held_to_bankslot',
      'send_TakeHeldBank',
    ],
  },
  {
    id: 'take_helditem_bitem',
    role: 'helper',
    address: 0x080f_797c,
    size: 969,
    sha256: 'da1d04e9e496d46707ef8fddf466a6cb74e8d41a92f39a390e2024d146099dbd',
    expectedCalls: [
      'get_itemins_by_slottypeno',
      'find_itembase',
      'send_MsgNoArg',
      'send_MsgNoArg',
      'get_itemins_by_slottypeno',
      'nwlog',
      'find_itembase',
      'nwlog',
      'send_TakeHeldBank',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'move_item_held_to_bankitem',
      'send_TakeHeldBank',
      'get_itemins_by_slottypeno',
      'calc_items_weight_by_slottypeno',
      'dec_player_items_weight',
      'stack_merge_from_held',
      'send_TakeHeldBank',
      'send_TakeHeldBank',
      'calc_items_weight_by_slottypeno',
      'calc_items_weight_by_slottypeno',
      'inc_dec_player_items_weight',
      'swap_item_held_to_bankitem',
      'send_TakeHeldBank',
    ],
  },
  {
    id: 'take_helditem_tslot',
    role: 'helper',
    address: 0x080c_ea0c,
    size: 992,
    sha256: 'e8468ce90cb54e868bb18920d34dd5b29da554305908e202b2e56b04e22b7a2a',
    expectedCalls: [
      'get_itemins_by_slottypeno',
      'find_itembase',
      'send_MsgNoArg',
      'send_MsgNoArg',
      'is_trading',
      'send_TakeHeld',
      'send_FixTrade',
      'send_FixTrade',
      'lmemset',
      'DoPopUpWindow',
      'nwlog',
      'nwlog',
      'nwlog',
      'move_item_internal',
      'send_TakeHeld',
      'get_itemins_by_slottypeno',
      'nwlog',
      'stack_merge_from_held',
      'send_TakeHeld',
      'send_TakeHeld',
      'swap_item_internal',
      'send_TakeHeld',
      'process_enchant_preview_rate',
      'send_AddTradeItem',
    ],
  },
];

const serverFunctionById = Object.fromEntries(
  serverFunctionSpecs.map((spec) => [spec.id, spec]),
);

const serverFunctionEvidence = serverFunctionSpecs.map((spec) => {
  const symbol = serverElf.symbolByName(spec.id);
  addAssertion(
    'server-functions',
    `server.function.${spec.id}.symbol_identity`,
    `${spec.id} ELF symbol address and size match the pinned raw span`,
    symbol.value === spec.address && symbol.size === spec.size,
    {
      symbolAddress: hex(symbol.value),
      symbolSize: symbol.size,
      expectedAddress: hex(spec.address),
      expectedSize: spec.size,
    },
  );
  const bytes = rawServerBytes(spec.address, spec.size);
  const spanSha256 = sha256(bytes);
  addAssertion(
    'server-functions',
    `server.function.${spec.id}.identity`,
    `${spec.id} span bytes and SHA-256 match`,
    bytes.length === spec.size && spanSha256 === spec.sha256,
    {
      address: hex(spec.address),
      bytes: bytes.length,
      sha256: spanSha256,
    },
  );
  const decoded = decodeServerSpan(spec.id, spec.address, spec.size);
  addAssertion(
    'server-functions',
    `server.function.${spec.id}.decode`,
    `${spec.id} decodes to one exact instruction boundary without invalid bytes`,
    decoded.invalidInstructions === 0 && decoded.exactBoundary,
    {
      instructionCount: decoded.instructions.length,
      invalidInstructions: decoded.invalidInstructions,
      exactBoundary: decoded.exactBoundary,
      byteCount: decoded.byteCount,
    },
  );
  const calls = directCallEvidence(decoded);
  const meaningfulCalls = meaningfulCallNames(calls);
  assertEqual(
    'server-calls',
    `server.function.${spec.id}.meaningful_calls`,
    meaningfulCalls,
    spec.expectedCalls,
  );
  return {
    ...spec,
    addressHex: hex(spec.address),
    entryFirst16Hex: hexBytes(bytes.subarray(0, 16)),
    spanSha256,
    decoded,
    directCalls: calls,
    indirectCalls: indirectCallEvidence(decoded),
    meaningfulCalls,
  };
});
const serverFunctionEvidenceById = Object.fromEntries(
  serverFunctionEvidence.map((entry) => [entry.id, entry]),
);

const findSessionCorrection = {
  previousCandidateBytes: 78,
  previousCandidateSha256: 'e8d8a8b28b2357e73688a5147d8bdbe8a408df4488255ec52fca2c498d5b16a1',
  canonicalBytes: 58,
  canonicalSha256: serverFunctionById.find_session.sha256,
  endExclusive: '0x0807755a',
  nextSymbol: 'find_session_charid',
  nextSymbolAddress: '0x0807755c',
  alignmentPaddingHex: '89f6',
  reason: 'ELF st_size is 58 bytes; 0x0807755a..0x0807755b are alignment padding before find_session_charid',
};
assertEqual(
  'server-corrections',
  'server.find_session.canonical_span',
  {
    bytes: serverFunctionById.find_session.size,
    sha256: sha256(rawServerBytes(serverFunctionById.find_session.address, 58)),
    tailHex: hexBytes(rawServerBytes(0x0807_7558, 2)),
    alignmentHex: hexBytes(rawServerBytes(0x0807_755a, 2)),
    nextSymbolAddress: hex(serverElf.symbolByName('find_session_charid').value),
  },
  {
    bytes: 58,
    sha256: 'bbe0755192e338e3ef32500d3f41c7419500301235a87d10b663c20f26ebe336',
    tailHex: 'c9c3',
    alignmentHex: '89f6',
    nextSymbolAddress: '0x0807755c',
  },
);

const dispatchCallSites = [
  {
    site: 0x0806_9a79,
    bytes: 'e8663e0600',
    handler: 'DoUpDestroyHeld',
    opcode: 0x802f,
  },
  {
    site: 0x0806_9aa9,
    bytes: 'e8de400600',
    handler: 'DoUpTakeHeld',
    opcode: 0x8030,
  },
  {
    site: 0x0806_8b77,
    bytes: 'e838b50100',
    handler: 'DoUpPlayerShortcut',
    opcode: 0x8033,
  },
  {
    site: 0x0806_9e51,
    bytes: 'e8baa30100',
    handler: 'DoUpPlayerShortcutItem',
    opcode: 0x8384,
  },
  {
    site: 0x0806_9e69,
    bytes: 'e8c29f0100',
    handler: 'DoUpDeletePlayerShortcut',
    opcode: 0x8108,
  },
].map((entry) => {
  const raw = rawServerBytes(entry.site, 5);
  const target = (entry.site + 5 + raw.readInt32LE(1)) >>> 0;
  const spec = serverFunctionById[entry.handler];
  addAssertion(
    'server-dispatch',
    `server.dispatch.${entry.handler}.bytes`,
    `${entry.handler} dispatch site ${hex(entry.site)} matches its raw E8 instruction`,
    hexBytes(raw) === entry.bytes,
    { site: hex(entry.site), bytes: hexBytes(raw), expected: entry.bytes },
  );
  addAssertion(
    'server-dispatch',
    `server.dispatch.${entry.handler}.target`,
    `${entry.handler} dispatch site resolves to ${hex(spec.address)}`,
    target === spec.address,
    {
      site: hex(entry.site),
      target: hex(target),
      expected: hex(spec.address),
      opcode: `0x${entry.opcode.toString(16).padStart(4, '0')}`,
    },
  );
  return { ...entry, siteHex: hex(entry.site), targetHex: hex(target) };
});

const e85Registry = dependencyById.e85_opcode_registry.json;
const e86Framing = dependencyById.e86_framing.json;
const e86Schema = dependencyById.e86_schema.json;
const e95Handlers = dependencyById.e95_handler_matrix.json;
const e95Downlink = dependencyById.e95_downlink_registry.json;
const e109Evidence = dependencyById.e109_evidence.json;

const handlerFunctionSpecs = serverFunctionSpecs.filter(
  (spec) => spec.role === 'handler',
);
const e85CrossChecks = handlerFunctionSpecs.map((spec) => {
  const matching = e85Registry.processes.zoned.registered.filter(
    (entry) => entry.opcodeValue === spec.opcode,
  );
  const row = matching[0];
  addAssertion(
    'e85-cross-check',
    `e85.opcode.${spec.id}.unique`,
    `E85 maps ${hex(spec.opcode)} uniquely to ${spec.id}`,
    matching.length === 1
      && row.handlers.length === 1
      && row.opcode === `0x${spec.opcode.toString(16).padStart(4, '0')}`
      && row.behavior === 'dispatch'
      && row.chainKind === 'direct'
      && row.handlers[0].name === spec.id
      && row.handlers[0].address === spec.address
      && row.handlers[0].symbolSize === spec.size
      && row.handlers[0].symbolSpanSha256 === spec.sha256,
    {
      matches: matching.length,
      entry: row,
    },
  );
  return {
    opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
    handler: spec.id,
    matches: matching.length,
  };
});

const e95HandlerCrossChecks = handlerFunctionSpecs.map((spec) => {
  const matching = e95Handlers.handlers.filter(
    (entry) => entry.process === 'zoned' && entry.handler === spec.id,
  );
  const row = matching[0];
  const decodedCalls = serverFunctionEvidenceById[spec.id].directCalls.map(
    (call) => ({ site: call.site, target: call.target }),
  );
  const e95Calls = row
    ? row.staticState.directCalls.map((call) => ({
      site: call.site,
      target: call.target,
    }))
    : [];
  const decodedBranches = serverFunctionEvidenceById[spec.id].decoded.instructions
    .filter(
      (instruction) =>
        instruction.controlFlow === 'conditional'
        || instruction.controlFlow === 'unconditional',
    )
    .map((instruction) => ({
      site: hex(instruction.address),
      target: hex(instruction.target),
    }));
  const e95Branches = row
    ? row.staticState.branchSites.map((branch) => ({
      site: branch.site,
      target: branch.target,
    }))
    : [];
  addAssertion(
    'e95-cross-check',
    `e95.handler.${spec.id}.metadata`,
    `E95 handler row matches ${spec.id} metadata and static-metadata-extracted tier`,
    matching.length === 1
      && row.process === 'zoned'
      && row.address === hex(spec.address)
      && row.symbolSize === spec.size
      && row.spanSha256 === spec.sha256
      && row.opcodes.length === 1
      && row.opcodes[0] === `0x${spec.opcode.toString(16).padStart(4, '0')}`
      && row.staticState.coverageTier === 'static-metadata-extracted',
    {
      matches: matching.length,
      address: row?.address,
      symbolSize: row?.symbolSize,
      spanSha256: row?.spanSha256,
      opcodes: row?.opcodes,
      coverageTier: row?.staticState?.coverageTier,
    },
  );
  assertEqual(
    'e95-cross-check',
    `e95.handler.${spec.id}.direct_call_sites`,
    decodedCalls,
    e95Calls,
  );
  assertEqual(
    'e95-cross-check',
    `e95.handler.${spec.id}.branch_sites`,
    decodedBranches,
    e95Branches,
  );
  return {
    handler: spec.id,
    directCallCount: e95Calls.length,
    branchCount: e95Branches.length,
    coverageTier: row?.staticState?.coverageTier ?? null,
  };
});

const downlinkSpecs = [
  {
    symbol: 'DoDestroyHeld',
    opcode: 0x004a,
    declaredLength: 6,
    wireTotalBytes: 10,
    payloadBytes: 2,
    copySite: 0x080d_00f3,
    capacityPushSite: 0x080d_00e7,
    capacityPattern: '6a0a',
    magicSite: 0x080d_00fe,
    lengthSite: 0x080d_0107,
    opcodeSite: 0x080d_0110,
    commitSite: 0x080d_012b,
    magicPattern: '66c740048cb3',
    lengthPattern: '66c740060600',
    opcodePattern: '66c740084a00',
    copyPattern: 'e85850f9ff',
    commitPattern: 'e83879f9ff',
    caller: {
      site: '0x080cda25',
      owner: 'DoUpDestroyHeld',
      ownerAddress: '0x080cd8e4',
    },
  },
  {
    symbol: 'DoTakeHeld',
    opcode: 0x004b,
    declaredLength: 10,
    wireTotalBytes: 14,
    payloadBytes: 6,
    copySite: 0x080d_0183,
    capacityPushSite: 0x080d_0177,
    capacityPattern: '6a0e',
    magicSite: 0x080d_018e,
    lengthSite: 0x080d_0197,
    opcodeSite: 0x080d_01a0,
    commitSite: 0x080d_01bb,
    magicPattern: '66c740048cb3',
    lengthPattern: '66c740060a00',
    opcodePattern: '66c740084b00',
    copyPattern: 'e8c84ff9ff',
    commitPattern: 'e8a878f9ff',
    caller: {
      site: '0x080cee57',
      owner: 'send_TakeHeld',
      ownerAddress: '0x080cedec',
    },
  },
  {
    symbol: 'DoTakeHeldBank',
    opcode: 0x00a0,
    declaredLength: 54,
    wireTotalBytes: 58,
    payloadBytes: 50,
    copySite: 0x080f_634b,
    capacityPushSite: 0x080f_633f,
    capacityPattern: '6a3a',
    magicSite: 0x080f_6356,
    lengthSite: 0x080f_635f,
    opcodeSite: 0x080f_6368,
    commitSite: 0x080f_6383,
    magicPattern: '66c740048cb3',
    lengthPattern: '66c740063600',
    opcodePattern: '66c74008a000',
    copyPattern: 'e800eef6ff',
    commitPattern: 'e8e016f7ff',
    caller: {
      site: '0x080f6901',
      owner: 'send_TakeHeldBank',
      ownerAddress: '0x080f6854',
    },
  },
  {
    symbol: 'DoChangeShortcut',
    opcode: 0x008d,
    declaredLength: 140,
    wireTotalBytes: 144,
    payloadBytes: 136,
    copySite: 0x0807_356a,
    capacityPushSite: 0x0807_355b,
    capacityPattern: '6890000000',
    magicSite: 0x0807_3575,
    lengthSite: 0x0807_357e,
    opcodeSite: 0x0807_3587,
    commitSite: 0x0807_35a2,
    magicPattern: '66c740048cb3',
    lengthPattern: '66c740068c00',
    opcodePattern: '66c740088d00',
    copyPattern: 'e8e11bffff',
    commitPattern: 'e8c144ffff',
    caller: {
      site: '0x080738e3',
      owner: 'send_change_shortcutlist',
      ownerAddress: '0x08073848',
    },
  },
  {
    symbol: 'DoChangeShortcutItem',
    opcode: 0x018b,
    declaredLength: 20,
    wireTotalBytes: 24,
    payloadBytes: 16,
    copySite: 0x0807_35f7,
    capacityPushSite: 0x0807_35eb,
    capacityPattern: '6a18',
    magicSite: 0x0807_3602,
    lengthSite: 0x0807_360b,
    opcodeSite: 0x0807_3614,
    commitSite: 0x0807_362f,
    magicPattern: '66c740048cb3',
    lengthPattern: '66c740061400',
    opcodePattern: '66c740088b01',
    copyPattern: 'e8541bffff',
    commitPattern: 'e83444ffff',
    caller: {
      site: '0x08073966',
      owner: 'send_change_shortcutlist_item',
      ownerAddress: '0x080738f0',
    },
  },
];

const e95DownlinkCrossChecks = downlinkSpecs.map((spec) => {
  const matching = e95Downlink.constructors.filter(
    (entry) => entry.process === 'zoned' && entry.symbol === spec.symbol,
  );
  const row = matching[0];
  const decoded = serverFunctionEvidenceById[spec.symbol].decoded;
  const copyInstruction = decoded.instructions.find(
    (instruction) => instruction.address === spec.copySite,
  );
  const commitInstruction = decoded.instructions.find(
    (instruction) => instruction.address === spec.commitSite,
  );
  const expectedCopyTarget = 0x0806_5150;
  const expectedCommitTarget = 0x0806_7a68;
  addAssertion(
    'e95-downlink',
    `e95.downlink.${spec.symbol}.metadata`,
    `E95 downlink metadata matches ${spec.symbol} opcode, lengths, and constructor hash`,
    matching.length === 1
      && row.address === hex(serverFunctionById[spec.symbol].address)
      && row.symbolSize === serverFunctionById[spec.symbol].size
      && row.spanSha256 === serverFunctionById[spec.symbol].sha256
      && row.opcodeValue === spec.opcode
      && row.headerMode === 'fixed'
      && row.headerLength === spec.declaredLength
      && row.wireTotalBytes === spec.wireTotalBytes
      && row.payloadBytes === spec.payloadBytes
      && row.copyCapacityBytes === spec.wireTotalBytes
      && row.baseline === 'E95-remainder'
      && row.e86Match === null
      && row.e86Correction === null,
    {
      matches: matching.length,
      address: row?.address,
      symbolSize: row?.symbolSize,
      opcode: row?.opcode,
      baseline: row?.baseline,
      e86Match: row?.e86Match,
      e86Correction: row?.e86Correction,
    },
  );
  addAssertion(
    'e95-downlink',
    `e95.downlink.${spec.symbol}.send_path`,
    `E95 sendPath and header stores match raw ${spec.symbol} anchors`,
    row.sendPath.dataCopy.site === hex(spec.copySite)
      && row.sendPath.dataCopy.target === hex(expectedCopyTarget)
      && row.sendPath.dataCopy.bytes === spec.copyPattern
      && row.sendPath.dataCopy.capacityBytes === spec.wireTotalBytes
      && row.sendPath.dataCopy.capacityPushSite === hex(spec.capacityPushSite)
      && row.sendPath.dataCopy.capacityPattern === spec.capacityPattern
      && row.sendPath.queueCommit.site === hex(spec.commitSite)
      && row.sendPath.queueCommit.target === hex(expectedCommitTarget)
      && row.sendPath.queueCommit.bytes === spec.commitPattern
      && row.headerStores.magicSite === hex(spec.magicSite)
      && row.headerStores.lengthSite === hex(spec.lengthSite)
      && row.headerStores.opcodeSite === hex(spec.opcodeSite)
      && row.magicPattern === spec.magicPattern
      && row.lengthPattern === spec.lengthPattern
      && row.opcodePattern === spec.opcodePattern
      && row.copyPattern === spec.capacityPattern
      && copyInstruction?.controlFlow === 'call'
      && copyInstruction?.target === expectedCopyTarget
      && hexBytes(copyInstruction?.bytes ?? Buffer.alloc(0)) === spec.copyPattern
      && commitInstruction?.controlFlow === 'call'
      && commitInstruction?.target === expectedCommitTarget
      && hexBytes(commitInstruction?.bytes ?? Buffer.alloc(0)) === spec.commitPattern,
    {
      sendPath: row.sendPath,
      headerStores: row.headerStores,
      copyRaw: copyInstruction ? hexBytes(copyInstruction.bytes) : null,
      commitRaw: commitInstruction ? hexBytes(commitInstruction.bytes) : null,
    },
  );
  addAssertion(
    'e95-downlink',
    `e95.downlink.${spec.symbol}.direct_caller`,
    `E95 direct caller for ${spec.symbol} matches its raw call edge`,
    row.directCallerSites.length === 1
      && row.directCallerSites[0].site === spec.caller.site
      && row.directCallerSites[0].owner === spec.caller.owner
      && row.directCallerSites[0].ownerAddress === spec.caller.ownerAddress,
    row.directCallerSites,
  );
  for (const [role, address, expectedHex] of [
    ['capacity_push', spec.capacityPushSite, spec.capacityPattern],
    ['magic_store', spec.magicSite, spec.magicPattern],
    ['length_store', spec.lengthSite, spec.lengthPattern],
    ['opcode_store', spec.opcodeSite, spec.opcodePattern],
    ['data_copy_call', spec.copySite, spec.copyPattern],
    ['commit_call', spec.commitSite, spec.commitPattern],
  ]) {
    assertRawBytes(
      'downlink-anchors',
      `downlink.${spec.symbol}.${role}`,
      address,
      expectedHex,
    );
  }
  return {
    symbol: spec.symbol,
    opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
    declaredLength: spec.declaredLength,
    wireTotalBytes: spec.wireTotalBytes,
    payloadBytes: spec.payloadBytes,
    queueRecordBytes: spec.wireTotalBytes + 4,
    baseline: row.baseline,
  };
});

const e86ServiceQueue = e86Framing.model.domainModel.serviceQueue;
const e86Wire = e86Schema.wire;
const expectedE86Offsets = [
  { offset: 0, size: 2, type: 'u16le', field: 'magic', value: '0xB38C' },
  { offset: 2, size: 2, type: 'u16le', field: 'length', note: 'wire total bytes = length + 4' },
  { offset: 4, size: 2, type: 'u16le', field: 'opcode' },
  { offset: 6, size: 2, type: 'u16le', field: 'timecode' },
];
assertEqual(
  'e86-cross-check',
  'e86.framing.service_queue_domain',
  e86ServiceQueue,
  {
    minLengthField: 4,
    maxLengthField: 504,
    wireTotal: [8, 508],
    recordTotal: [12, 512],
  },
);
assertEqual(
  'e86-cross-check',
  'e86.schema.wire_header',
  {
    headerBytes: e86Wire.headerBytes,
    offsets: e86Wire.offsets,
    serviceQueueRoute: e86Wire.routesAndRecords[0],
  },
  {
    headerBytes: 8,
    offsets: expectedE86Offsets,
    serviceQueueRoute: {
      layer: 'service_queue',
      routingTagBytes: 4,
      wireBytes: 'length+4',
      recordBytes: 'length+8',
    },
  },
);
addAssertion(
  'e86-cross-check',
  'e86.framing.process_input_plan',
  'E86 service queue read plan confirms route4 + header8 then length bytes and length+8 output',
  e86Framing.framing.processInputReadPlan[0]
    === 'read exactly 8 bytes into slot+0x0c: routingTag[4] + magic[2] + length[2]'
    && e86Framing.framing.processInputReadPlan[1]
      === 'validate magic == 0xB38C and 3 < length < 0x1F9'
    && e86Framing.framing.processInputReadPlan[2]
      === 'read exactly length bytes into slot+0x14 (wire opcode/timecode/payload remainder)'
    && e86Framing.framing.processInputReadPlan[3]
      === 'queue record size is length+8; process_output emits iov_len=length+8 starting at routingTag',
  e86Framing.framing.processInputReadPlan,
);
addAssertion(
  'e86-cross-check',
  'e86.constructors.not_in_e86_baseline',
  'All five E118 downlink constructors are E95-remainder entries and absent from the E86 baseline constructor list',
  downlinkSpecs.every(
    (spec) =>
      !e86Schema.constructors.some(
        (entry) => entry.process === 'zoned' && entry.symbol === spec.symbol,
      ),
  ),
  {
    removedFromBaseline: downlinkSpecs.map((spec) => spec.symbol),
    e86ZonedConstructorCount: e86Schema.constructors.filter(
      (entry) => entry.process === 'zoned',
    ).length,
  },
);
assertEqual(
  'e86-cross-check',
  'e86.e118_downlink_lengths_fit_service_domain',
  e95DownlinkCrossChecks.map((entry) => ({
    symbol: entry.symbol,
    declaredInRange:
      entry.declaredLength >= e86ServiceQueue.minLengthField
      && entry.declaredLength <= e86ServiceQueue.maxLengthField,
    wireInRange:
      entry.wireTotalBytes >= e86ServiceQueue.wireTotal[0]
      && entry.wireTotalBytes <= e86ServiceQueue.wireTotal[1],
    recordInRange:
      entry.queueRecordBytes >= e86ServiceQueue.recordTotal[0]
      && entry.queueRecordBytes <= e86ServiceQueue.recordTotal[1],
  })),
  downlinkSpecs.map((spec) => ({
    symbol: spec.symbol,
    declaredInRange: true,
    wireInRange: true,
    recordInRange: true,
  })),
);

addAssertion(
  'e109-boundary',
  'e109.dependency_identity_only',
  'E109 is used only as a frozen identity/dependency boundary and does not receive shared route or scorecard mutation claims',
  e109Evidence.evidenceId === 'E109'
    && e109Evidence.readonlyBoundary.staticOnly === true
    && ROUND.primaryRoutes.includes('RR-16-U02')
    && ROUND.primaryRoutes.includes('RR-16-U05'),
  {
    evidenceId: e109Evidence.evidenceId,
    staticOnly: e109Evidence.readonlyBoundary.staticOnly,
    sharedIndexesModified: false,
  },
);

function matchesExpectedSubset(actual, expected) {
  if (Array.isArray(expected)) {
    return Array.isArray(actual)
      && actual.length === expected.length
      && expected.every((value, index) => matchesExpectedSubset(actual[index], value));
  }
  if (expected && typeof expected === 'object') {
    if (!actual || typeof actual !== 'object') return false;
    return Object.entries(expected).every(([key, value]) =>
      matchesExpectedSubset(actual[key], value));
  }
  return Object.is(actual, expected);
}

function assertDecodedServerInstruction(area, id, functionId, address, expected, statement) {
  const entry = serverFunctionEvidenceById[functionId];
  const instruction = entry?.decoded.instructions.find(
    (candidate) => candidate.address === address,
  );
  const actual = instruction
    ? {
      address: instruction.address,
      bytes: hexBytes(instruction.bytes),
      mnemonic: instruction.mnemonic,
      operation: instruction.operation,
      controlFlow: instruction.controlFlow,
      target: instruction.target,
      immediate: instruction.immediate,
      comparison: instruction.comparison,
      memoryAccess: instruction.memoryAccess,
    }
    : null;
  addAssertion(
    area,
    id,
    statement,
    actual !== null && matchesExpectedSubset(actual, expected),
    { functionId, expected, actual },
  );
}

const queueLayout = Object.freeze({
  callerSlotBytes: 4,
  wireHeaderBytes: 8,
  wireStartsAtRecordOffset: 4,
  recordStrideBytes: 532,
  globalObjectAddress: 0x083f_d6c0,
  globalCountAddress: 0x083f_d6c4,
  globalRecordBaseAddress: 0x083f_d6cc,
  globalTimecodeAddress: 0x083e_982c,
  formulaPattern:
    '8b15c4d63f0889d0c1e00301d0d1e001d08d14c50000000029c28d04950000000005ccd63f08',
  timecodePattern: '66a12c983e086689420a',
});

function queueRecordAddress(index) {
  return (queueLayout.globalRecordBaseAddress + index * queueLayout.recordStrideBytes) >>> 0;
}

const queueFormulaAnchors = [
  ['DoDestroyHeld', 0x080d_00b3],
  ['DoTakeHeld', 0x080d_0143],
  ['DoTakeHeldBank', 0x080f_630b],
  ['DoChangeShortcut', 0x0807_3527],
  ['DoChangeShortcutItem', 0x0807_35b7],
];
for (const [functionId, address] of queueFormulaAnchors) {
  assertRawBytes(
    'queue-layout',
    `queue.${functionId}.stride_formula`,
    address,
    queueLayout.formulaPattern,
  );
}

const queueObjectPushAnchors = [
  ['DoDestroyHeld', 0x080d_0126],
  ['DoTakeHeld', 0x080d_01b6],
  ['DoTakeHeldBank', 0x080f_637e],
  ['DoChangeShortcut', 0x0807_359d],
  ['DoChangeShortcutItem', 0x0807_362a],
];
for (const [functionId, address] of queueObjectPushAnchors) {
  assertRawBytes(
    'queue-layout',
    `queue.${functionId}.object_pointer_push`,
    address,
    '68c0d63f08',
  );
}

const queueTimecodeAnchors = [
  ['DoDestroyHeld', 0x080d_0119],
  ['DoTakeHeld', 0x080d_01a9],
  ['DoTakeHeldBank', 0x080f_6371],
  ['DoChangeShortcut', 0x0807_3590],
  ['DoChangeShortcutItem', 0x0807_361d],
];
for (const [functionId, address] of queueTimecodeAnchors) {
  assertRawBytes(
    'queue-layout',
    `queue.${functionId}.timecode_copy`,
    address,
    queueLayout.timecodePattern,
  );
}

addAssertion(
  'queue-layout',
  'queue.record_stride_geometry',
  'Queue record arithmetic is count*532 + 0x083fd6cc with caller/context at +0 and wire at +4',
  queueRecordAddress(0) === 0x083f_d6cc
    && queueRecordAddress(1) === 0x083f_d8e0
    && queueRecordAddress(1) - queueRecordAddress(0) === 0x214
    && queueLayout.globalCountAddress === 0x083f_d6c4
    && queueLayout.wireStartsAtRecordOffset === 4
    && queueLayout.globalTimecodeAddress === 0x083e_982c,
  {
    stride: queueLayout.recordStrideBytes,
    countGlobal: hex(queueLayout.globalCountAddress),
    recordBaseGlobal: hex(queueLayout.globalRecordBaseAddress),
    record0: hex(queueRecordAddress(0)),
    record1: hex(queueRecordAddress(1)),
  },
);

const e109Opcode83Model = e109Evidence.deterministicModels.opcode83;
assertEqual(
  'queue-cross-check',
  'e109.queue_stride_and_records',
  {
    stride: e109Opcode83Model.queueStride,
    index0: e109Opcode83Model.recordAddresses.index0,
    index1: e109Opcode83Model.recordAddresses.index1,
  },
  {
    stride: 532,
    index0: hex(queueRecordAddress(0)),
    index1: hex(queueRecordAddress(1)),
  },
);

const queueHeaderCapacity = {
  recordBytes: queueLayout.recordStrideBytes,
  callerSlotBytes: queueLayout.callerSlotBytes,
  maxServiceWireBytes: e86ServiceQueue.wireTotal[1],
  maxServiceRecordBytes: e86ServiceQueue.recordTotal[1],
};
assertTrue(
  'queue-cross-check',
  'e86.queue_capacity_fits_532',
  'E86 maximum queued service record (512 B) fits the pinned 532 B zoned record stride with 20 B spare',
  queueHeaderCapacity.recordBytes === 532
    && queueHeaderCapacity.maxServiceRecordBytes === 512
    && queueHeaderCapacity.recordBytes - queueHeaderCapacity.maxServiceRecordBytes === 20
    && queueLayout.wireStartsAtRecordOffset + queueHeaderCapacity.maxServiceWireBytes
      <= queueHeaderCapacity.recordBytes,
  queueHeaderCapacity,
);

const serverLogAnchors = [
  {
    id: 'DoUpDestroyHeld.spawn_missing',
    functionId: 'DoUpDestroyHeld',
    pushSite: 0x080c_d913,
    pushBytes: '6860271508',
    address: 0x0815_2760,
    text: 'DoUpDestroyHeld(): spawn(id=%d) not found',
  },
  {
    id: 'DoUpDestroyHeld.deleted',
    functionId: 'DoUpDestroyHeld',
    pushSite: 0x080c_da46,
    pushBytes: '68a0271508',
    address: 0x0815_27a0,
    text: 'destroy held item: CharId=%lu, %d iteminstance deleted.',
  },
  {
    id: 'DoUpTakeHeld.invalid_slot',
    functionId: 'DoUpTakeHeld',
    pushSite: 0x080c_dbcb,
    pushBytes: '68e0271508',
    address: 0x0815_27e0,
    text: 'DoUpTakeHeld() invalid SlotNo(%d) in SlotType(%d)',
  },
  {
    id: 'DoUpTakeHeld.invalid_spawn',
    functionId: 'DoUpTakeHeld',
    pushSite: 0x080c_dc16,
    pushBytes: '6820281508',
    address: 0x0815_2820,
    text: 'DoUpTakeHeld() invalid spawn with session key %d',
  },
  {
    id: 'DoUpTakeHeld.null_iins',
    functionId: 'DoUpTakeHeld',
    pushSite: 0x080c_dc99,
    pushBytes: '6860281508',
    address: 0x0815_2860,
    text: '<ITEM>DoUpTakeHeld(): CharID=%lu, helditem not empty but has null iins.',
  },
  {
    id: 'DoUpTakeHeld.null_itembase',
    functionId: 'DoUpTakeHeld',
    pushSite: 0x080c_dcd6,
    pushBytes: '68c0281508',
    address: 0x0815_28c0,
    text: '<ITEM>DoUpTakeHeld(): CharID=%lu, helditem(itemid %lu) has null itembase',
  },
  {
    id: 'DoUpTakeHeld.invalid_type',
    functionId: 'DoUpTakeHeld',
    pushSite: 0x080c_df63,
    pushBytes: '6820291508',
    address: 0x0815_2920,
    text: 'DoUpTakeHeld(): invalid slot type %d',
  },
  {
    id: 'DoUpPlayerShortcut.session_missing',
    functionId: 'DoUpPlayerShortcut',
    pushSite: 0x0808_40de,
    pushBytes: '68a0b91408',
    address: 0x0814_b9a0,
    text: 'DoUpPlayerShortcut(): session key(%d) not found',
  },
  {
    id: 'DoUpPlayerShortcut.spawn_missing',
    functionId: 'DoUpPlayerShortcut',
    pushSite: 0x0808_410a,
    pushBytes: '68e0b91408',
    address: 0x0814_b9e0,
    text: 'DoUpPlayerShortcut(): spawn(id=%d) not found',
  },
  {
    id: 'DoUpPlayerShortcut.invalid_macro',
    functionId: 'DoUpPlayerShortcut',
    pushSite: 0x0808_4131,
    pushBytes: '6820ba1408',
    address: 0x0814_ba20,
    text: 'DoUpPlayerShortcut(): Invalid MacroId(%hu)',
  },
  {
    id: 'DoUpPlayerShortcutItem.session_missing',
    functionId: 'DoUpPlayerShortcutItem',
    pushSite: 0x0808_4242,
    pushBytes: '68a0b91408',
    address: 0x0814_b9a0,
    text: 'DoUpPlayerShortcut(): session key(%d) not found',
  },
  {
    id: 'DoUpPlayerShortcutItem.spawn_missing',
    functionId: 'DoUpPlayerShortcutItem',
    pushSite: 0x0808_426e,
    pushBytes: '68e0b91408',
    address: 0x0814_b9e0,
    text: 'DoUpPlayerShortcut(): spawn(id=%d) not found',
  },
  {
    id: 'DoUpPlayerShortcutItem.invalid_macro',
    functionId: 'DoUpPlayerShortcutItem',
    pushSite: 0x0808_4295,
    pushBytes: '6820ba1408',
    address: 0x0814_ba20,
    text: 'DoUpPlayerShortcut(): Invalid MacroId(%hu)',
  },
  {
    id: 'DoUpPlayerShortcutItem.success',
    functionId: 'DoUpPlayerShortcutItem',
    pushSite: 0x0808_4454,
    pushBytes: '6860ba1408',
    address: 0x0814_ba60,
    text: '[ITEMSHORTCUT] macroid %lu, ItemId %lu, slottype %u, slotIdx %lu',
  },
  {
    id: 'DoUpDeletePlayerShortcut.session_missing',
    functionId: 'DoUpDeletePlayerShortcut',
    pushSite: 0x0808_3e68,
    pushBytes: '68e0b71408',
    address: 0x0814_b7e0,
    text: 'DoUpDeletePlayerShortcut(): session key(%d) not found',
  },
  {
    id: 'DoUpDeletePlayerShortcut.spawn_missing',
    functionId: 'DoUpDeletePlayerShortcut',
    pushSite: 0x0808_3e8e,
    pushBytes: '6820b81408',
    address: 0x0814_b820,
    text: 'DoUpDeletePlayerShortcut(): spawn not found',
  },
  {
    id: 'DoUpDeletePlayerShortcut.invalid_macro',
    functionId: 'DoUpDeletePlayerShortcut',
    pushSite: 0x0808_3eb5,
    pushBytes: '6860b81408',
    address: 0x0814_b860,
    text: 'DoUpDeletePlayerShortcut(): Invalid MacroId(%hu)',
  },
  {
    id: 'DoUpDeletePlayerShortcut.item_mismatch',
    functionId: 'DoUpDeletePlayerShortcut',
    pushSite: 0x0808_3f4f,
    pushBytes: '68a0b81408',
    address: 0x0814_b8a0,
    text: '[ITEMSHORTCUT] error on DoUpDeletePlayerShortcut iteminstance itemId= %lu, different at shortcut itemId= %lu',
  },
  {
    id: 'DoUpDeletePlayerShortcut.item_missing',
    functionId: 'DoUpDeletePlayerShortcut',
    pushSite: 0x0808_3f87,
    pushBytes: '6820b91408',
    address: 0x0814_b920,
    text: '[ITEMSHORTCUT] error on DoUpDeletePlayerShortcut iteminstance not found Id = %lu, Type = %u, Idx = %u',
  },
  {
    id: 'setShortcutItem.invalid_macro',
    functionId: 'set_and_send_change_shortcutlist_item',
    pushSite: 0x0808_44c3,
    pushBytes: '68c0ba1408',
    address: 0x0814_bac0,
    text: '[SHORTCUT] charid %lu error shorcut index %d',
  },
  {
    id: 'setShortcutItem.previous_mismatch',
    functionId: 'set_and_send_change_shortcutlist_item',
    pushSite: 0x0808_452e,
    pushBytes: '6800bb1408',
    address: 0x0814_bb00,
    text: '[SHORTCUT] error on previd-%d and exist-sid-%lu  is different (CharID %lu nativename %s)',
  },
  {
    id: 'find_session_spawnpointer.null_pdata',
    functionId: 'find_session_spawnpointer',
    pushSite: 0x0807_76b9,
    pushBytes: '68607a1408',
    address: 0x0814_7a60,
    text: 'player spawn(id=%hu) has NULL pdata',
  },
  {
    id: 'take_helditem_citem.invalid_bag',
    functionId: 'take_helditem_citem',
    pushSite: 0x080c_e774,
    pushBytes: '6860291508',
    address: 0x0815_2960,
    text: 'take_helditem_citem(spawn=%d,slot_no=%d), NULL ibCSlot or not a bag',
  },
  {
    id: 'take_helditem_bitem.null_iins',
    functionId: 'take_helditem_bitem',
    pushSite: 0x080f_7a93,
    pushBytes: '68a0901508',
    address: 0x0815_90a0,
    text: 'take_helditem_bitem(spawn=%d,slot_no=%d), bag is null iteminstance.',
  },
  {
    id: 'take_helditem_bitem.not_bag',
    functionId: 'take_helditem_bitem',
    pushSite: 0x080f_7b23,
    pushBytes: '6800911508',
    address: 0x0815_9100,
    text: 'take_helditem_bitem(spawn=%d,slot_no=%d), not a bag',
  },
  {
    id: 'take_helditem_tslot.quest_mode',
    functionId: 'take_helditem_tslot',
    pushSite: 0x080c_ebe6,
    pushBytes: '68c0291508',
    address: 0x0815_29c0,
    text: 'take_helditem_tslot(): slot type is quest, but spawn %d is not in give mode',
  },
  {
    id: 'take_helditem_tslot.enchant_mode',
    functionId: 'take_helditem_tslot',
    pushSite: 0x080c_ec22,
    pushBytes: '68202a1508',
    address: 0x0815_2a20,
    text: 'take_helditem_tslot(): slot type is enchant, but spawn %d is not in enchant mode',
  },
  {
    id: 'take_helditem_tslot.craft_mode',
    functionId: 'take_helditem_tslot',
    pushSite: 0x080c_ec5e,
    pushBytes: '68802a1508',
    address: 0x0815_2a80,
    text: 'take_helditem_tslot(): slot type is craft, but spawn %d is not in craft prepare mode',
  },
  {
    id: 'take_helditem_tslot.null_iins',
    functionId: 'take_helditem_tslot',
    pushSite: 0x080c_ecf1,
    pushBytes: '68e02a1508',
    address: 0x0815_2ae0,
    text: '<ITEM>take_helditem_tslot(): CharID=%lu, tempslot[%d] has null iins.',
  },
];
for (const spec of serverLogAnchors) {
  const resolved = serverElf.readString(spec.address, `server.log.${spec.id}.mapping`);
  assertTrue(
    'server-logs',
    `server.log.${spec.id}.text`,
    `${spec.functionId} references the pinned format string at ${hex(spec.address)}`,
    resolved === spec.text,
    { address: hex(spec.address), resolved },
  );
  assertRawBytes(
    'server-logs',
    `server.log.${spec.id}.push`,
    spec.pushSite,
    spec.pushBytes,
  );
}

const shortcutLayout = Object.freeze({
  playerArrayOffset: 0x0000_b9d0,
  macroStrideBytes: 0x8c,
  mainIdOffset: 0x08,
  mainTextOffset: 0x0a,
  mainTextBytes: 128,
  itemIdOffset: 0x8c,
  itemTypeOffset: 0x90,
  itemIndexOffset: 0x91,
});

function shortcutBaseAddress(macroId) {
  return (
    shortcutLayout.playerArrayOffset
    + (macroId & 0xffff) * shortcutLayout.macroStrideBytes
  ) >>> 0;
}

const shortcutLayoutCorrection = {
  priorCandidateItemIdOffset: 0x80,
  priorCandidateTextOverlapBytes: 4,
  canonicalItemIdOffset: 0x8c,
  canonicalTextOverlapBytes: 0,
  reason:
    'The item-ID store adds player+0xc to macro*0x8c+0xba50, giving B+0x8c; main text ends at B+0x8a exclusive.',
};

assertEqual(
  'shortcut-layout',
  'shortcut.layout_geometry',
  {
    base0: hex(shortcutBaseAddress(0)),
    mainId0: hex(shortcutBaseAddress(0) + shortcutLayout.mainIdOffset),
    mainTextStart0: hex(shortcutBaseAddress(0) + shortcutLayout.mainTextOffset),
    mainTextEndExclusive0: hex(
      shortcutBaseAddress(0)
        + shortcutLayout.mainTextOffset
        + shortcutLayout.mainTextBytes,
    ),
    itemId0: hex(shortcutBaseAddress(0) + shortcutLayout.itemIdOffset),
    itemType0: hex(shortcutBaseAddress(0) + shortcutLayout.itemTypeOffset),
    itemIndex0: hex(shortcutBaseAddress(0) + shortcutLayout.itemIndexOffset),
    nextMacroBase1: hex(shortcutBaseAddress(1)),
  },
  {
    base0: '0x0000b9d0',
    mainId0: '0x0000b9d8',
    mainTextStart0: '0x0000b9da',
    mainTextEndExclusive0: '0x0000ba5a',
    itemId0: '0x0000ba5c',
    itemType0: '0x0000ba60',
    itemIndex0: '0x0000ba61',
    nextMacroBase1: '0x0000ba5c',
  },
);

assertEqual(
  'shortcut-layout',
  'shortcut.layout_correction',
  {
    itemIdOffset: shortcutLayout.itemIdOffset,
    textOverlapBytes: shortcutLayout.mainTextOffset
      + shortcutLayout.mainTextBytes
      > shortcutLayout.itemIdOffset
      ? shortcutLayout.mainTextOffset
        + shortcutLayout.mainTextBytes
        - shortcutLayout.itemIdOffset
      : 0,
    itemIdEqualsNextMacroBase:
      shortcutLayout.itemIdOffset === shortcutLayout.macroStrideBytes,
  },
  {
    itemIdOffset: shortcutLayoutCorrection.canonicalItemIdOffset,
    textOverlapBytes: shortcutLayoutCorrection.canonicalTextOverlapBytes,
    itemIdEqualsNextMacroBase: true,
  },
);

const shortcutLayoutRawAnchors = [
  [
    'main_base_and_id',
    0x0808_4144,
    '8b45f88b40148945f48b4df48b450c0fb7500a89d0c1e00301d0c1e00229d0c1e00205d0b90000668b440808668945f28b4df48b450c',
  ],
  [
    'item_id_store',
    0x0808_43c1,
    '8b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d8850ba00008d430c89c28b45ec8b400889',
  ],
  [
    'item_type_and_index_initial_store',
    0x0808_4303,
    '8b4de88b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d9050ba00008b450c8a400e88440a108b4de88b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d9050ba00008b450c8a400f8844',
  ],
  [
    'text_zero_destination',
    0x0808_4355,
    '83ec0468800000006a008b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0020345e805dab9000050',
  ],
  [
    'delete_main_base_and_item_lookup',
    0x0808_3edc,
    '8b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0020345f405d8b900008945e8',
  ],
  [
    'delete_item_clear_address',
    0x0808_3fd4,
    '05d0b9000066c744080800008b4df48b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d9050ba0000',
  ],
];
for (const [role, address, expectedHex] of shortcutLayoutRawAnchors) {
  assertRawBytes(
    'shortcut-layout',
    `shortcut.raw.${role}`,
    address,
    expectedHex,
  );
}

const itemContainerOffsets = Object.freeze([
  {
    functionId: 'take_helditem_equip',
    slotType: 5,
    anchorAddress: 0x080c_e25a,
    anchorPattern: '8b4df80fb645ff6bc0028d90700500008d410489c066833c02000f85',
    absoluteBaseOffset: 0x574,
  },
  {
    functionId: 'take_helditem_cslot',
    slotType: 6,
    anchorAddress: 0x080c_e4ce,
    anchorPattern: '8b4df80fb645ff6bc0028d90b00500008d410489c066833c',
    absoluteBaseOffset: 0x5b4,
  },
  {
    functionId: 'take_helditem_citem',
    slotType: 7,
    anchorAddress: 0x080c_e82b,
    anchorPattern: '8b4df40fb645fb6bc0028d90c00500008d410689c06683',
    absoluteBaseOffset: 0x5c6,
  },
  {
    functionId: 'take_helditem_bslot',
    slotType: 3,
    anchorAddress: 0x080f_6e7e,
    anchorPattern: '8b4df00fb645f76bc0028d90200700008d410a66833c020075',
    absoluteBaseOffset: 0x72a,
  },
  {
    functionId: 'take_helditem_bitem',
    slotType: 4,
    anchorAddress: 0x080f_7b60,
    anchorPattern: '8b4df40fb645fb6bc0028d90400700008d410266833c020075',
    absoluteBaseOffset: 0x742,
  },
  {
    functionId: 'take_helditem_tslot',
    slotType: 8,
    anchorAddress: 0x080c_ec70,
    anchorPattern: '8b4df00fb645f66bc0028d90700600008d410a89c066833c',
    absoluteBaseOffset: 0x67a,
  },
]);
for (const spec of itemContainerOffsets) {
  assertRawBytes(
    'item-slot-addresses',
    `slot_address.${spec.functionId}`,
    spec.anchorAddress,
    spec.anchorPattern,
  );
}
assertEqual(
  'item-slot-addresses',
  'slot_address.matrix',
  itemContainerOffsets.map((spec) => ({
    functionId: spec.functionId,
    slotType: spec.slotType,
    baseOffset: hex(spec.absoluteBaseOffset),
  })),
  [
    { functionId: 'take_helditem_equip', slotType: 5, baseOffset: '0x00000574' },
    { functionId: 'take_helditem_cslot', slotType: 6, baseOffset: '0x000005b4' },
    { functionId: 'take_helditem_citem', slotType: 7, baseOffset: '0x000005c6' },
    { functionId: 'take_helditem_bslot', slotType: 3, baseOffset: '0x0000072a' },
    { functionId: 'take_helditem_bitem', slotType: 4, baseOffset: '0x00000742' },
    { functionId: 'take_helditem_tslot', slotType: 8, baseOffset: '0x0000067a' },
  ],
);

const decodedHandlerAnchors = [
  {
    id: 'destroy.spawn_missing_to_lookup_ok',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_d906,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_d928 },
  },
  {
    id: 'destroy.flag_0x200_guard_passes_zero',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_d938,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_d940 },
  },
  {
    id: 'destroy.state4_reject_target',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_d94a,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_da53 },
  },
  {
    id: 'destroy.state2_branch_to_dead_checks',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_d97a,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_d9ac },
  },
  {
    id: 'destroy.delete_must_return_nonzero',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_da09,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_da10 },
  },
  {
    id: 'take.valid_slotno_equals_one',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dbb3,
    expected: {
      mnemonic: 'cmp',
      immediate: 1,
      comparison: { kind: 'cmp', width: 4, immediate: 1 },
    },
  },
  {
    id: 'take.spawn_kind_low_bit_clear_equals_two',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dc00,
    expected: { mnemonic: 'alu-imm', immediate: 0xfffe },
  },
  {
    id: 'take.spawn_flags_mask_0x3a80',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dc31,
    expected: { mnemonic: 'alu-imm', immediate: 0x3a80 },
  },
  {
    id: 'take.type5_casting_index_gt4',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dd3c,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_dd44 },
  },
  {
    id: 'take.type5_casting_index_le4_exit',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dd3e,
    expected: { controlFlow: 'unconditional', target: 0x080c_df92 },
  },
  {
    id: 'take.battle_blocking_match_exit',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dd7b,
    expected: { controlFlow: 'unconditional', target: 0x080c_df92 },
  },
  {
    id: 'take.type6_not_casting_bypasses_held_type_guard',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_ddcb,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x080c_de1c },
  },
  {
    id: 'take.type6_casting_held_type2_exit',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_de15,
    expected: { controlFlow: 'unconditional', target: 0x080c_df92 },
  },
  {
    id: 'take.type7_battle_match_exit',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_de9c,
    expected: { controlFlow: 'unconditional', target: 0x080c_df92 },
  },
  {
    id: 'take.invalid_type_log_branch',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_df70,
    expected: { controlFlow: 'unconditional', target: 0x080c_df92 },
  },
  {
    id: 'shortcut.macro_99_branch',
    functionId: 'DoUpPlayerShortcut',
    address: 0x0808_4124,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x0808_4144 },
  },
  {
    id: 'shortcut.strncpy_call',
    functionId: 'DoUpPlayerShortcut',
    address: 0x0808_41cd,
    expected: { mnemonic: 'call', controlFlow: 'call', target: 0x0804_a150 },
  },
  {
    id: 'shortcut.save_call',
    functionId: 'DoUpPlayerShortcut',
    address: 0x0808_4205,
    expected: { mnemonic: 'call', controlFlow: 'call', target: 0x0807_d510 },
  },
  {
    id: 'shortcut_item.negative_lookup_jns',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_43a1,
    expected: { bytes: '7905', mnemonic: 'jcc', controlFlow: 'conditional', target: 0x0808_43a8 },
  },
  {
    id: 'shortcut_item.negative_lookup_returns_partial',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_43a3,
    expected: { bytes: 'e9c7000000', controlFlow: 'unconditional', target: 0x0808_446f },
  },
  {
    id: 'shortcut_item.item_id_store',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_43e8,
    expected: { bytes: '890411', mnemonic: 'mov-store' },
  },
  {
    id: 'shortcut_item.macro_plus_one_store',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_43f6,
    expected: { bytes: '66894214', mnemonic: 'mov-store' },
  },
  {
    id: 'delete.session_guard',
    functionId: 'DoUpDeletePlayerShortcut',
    address: 0x0808_3e60,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x0808_3e7c },
  },
  {
    id: 'delete.iins_missing_still_clears',
    functionId: 'DoUpDeletePlayerShortcut',
    address: 0x0808_3f2a,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x0808_3f68 },
  },
  {
    id: 'delete.item_mismatch_still_clears_binding',
    functionId: 'DoUpDeletePlayerShortcut',
    address: 0x0808_3f3b,
    expected: { mnemonic: 'jcc', controlFlow: 'conditional', target: 0x0808_3f5c },
  },
];
for (const spec of decodedHandlerAnchors) {
  assertDecodedServerInstruction(
    'server-decoded-anchors',
    `server.decoded.${spec.id}`,
    spec.functionId,
    spec.address,
    spec.expected,
    `${spec.functionId} at ${hex(spec.address)} matches its pinned decoded control/data semantics`,
  );
}

function strncpyBytes(source, size) {
  const input = Buffer.isBuffer(source) ? source : Buffer.from(source);
  const output = Buffer.alloc(size);
  const firstNul = input.subarray(0, Math.min(input.length, size)).indexOf(0);
  if (firstNul === -1 && input.length < size) {
    throw new Error('strncpy fixture source must contain NUL or at least destination size');
  }
  const copyLength = firstNul === -1 ? Math.min(input.length, size) : firstNul;
  input.copy(output, 0, 0, copyLength);
  return output;
}

function buildQueueRecordModel({
  spec,
  index,
  callerPointer,
  wireDraft,
  residueSeed = 0xb7,
  timecode = 0x9abc,
}) {
  const untouched = residueBytes(queueLayout.recordStrideBytes, residueSeed);
  const record = Buffer.from(untouched);
  record.writeUInt32LE(callerPointer >>> 0, 0);
  if (wireDraft.length !== spec.wireTotalBytes) {
    throw new Error(`wire draft for ${spec.symbol} has ${wireDraft.length} bytes`);
  }
  wireDraft.copy(record, queueLayout.wireStartsAtRecordOffset);
  record.writeUInt16LE(PACKET_MAGIC, 4);
  record.writeUInt16LE(spec.declaredLength, 6);
  record.writeUInt16LE(spec.opcode, 8);
  record.writeUInt16LE(timecode & 0xffff, 10);
  return {
    record,
    untouched,
    wire: record.subarray(4, 4 + spec.wireTotalBytes),
    recordAddress: queueRecordAddress(index),
    callerPointer: callerPointer >>> 0,
    recordIndex: index,
    timecode,
  };
}

const payloadHelperAnchors = [
  [
    'send_TakeHeld',
    'response_fields_and_type6_increment',
    0x080c_ee33,
    '807df70675058d45f6fe008a45f68845e3',
  ],
  [
    'send_TakeHeld',
    'null_session_guard',
    0x080c_ee1d,
    '837dd400743c8b45',
  ],
  [
    'send_TakeHeldBank',
    'zero_58_and_base_fields',
    0x080f_688e,
    '6a3a6a008d45a850',
  ],
  [
    'send_TakeHeldBank',
    'response_fields',
    0x080f_68a4,
    '668945b08a45f78845b28a45f68845b38b45f466',
  ],
  [
    'send_TakeHeldBank',
    'optional_22_byte_records',
    0x080f_68bb,
    '837d1800741783ec046a16ff75188d45a883c00e50e87be8f6ff83c410837d1c00741783ec046a16ff75',
  ],
  [
    'send_TakeHeldBank',
    'null_session_guard',
    0x080f_6885,
    '837da400747e83ec',
  ],
  [
    'send_change_shortcutlist',
    'spawn_guard_and_session_lookup',
    0x0807_3856,
    '837d08007508e98a0000008d760083ec0cff7508e8f93d000083c41089c0898564ffffff83bd64ffffff',
  ],
  [
    'send_change_shortcutlist',
    'base_fields_and_optional_128_text',
    0x0807_3889,
    '66898570ffffff8b450c66898572ffffff8b451066898574ffffff8b451466898576ffffff83',
  ],
  [
    'send_change_shortcutlist',
    'null_text_skip_and_strncpy',
    0x0807_38ae,
    '837d1800741d83ec046880000000ff75188d8568ffffff83c01050e88268fdff83c4',
  ],
  [
    'send_change_shortcutlist',
    'null_session_guard',
    0x0807_387a,
    '83bd64ffffff0074688b4508668b0066',
  ],
  [
    'send_change_shortcutlist_item',
    'all_fields_through_21',
    0x0807_3929,
    '8b4508668b00668945d08b450c668945d28b4510668945d48b4514668945d68b45188945d88a45f78845dc8a45f68845dd83ec088d45c8508b45c4ff30e841fcff',
  ],
  [
    'send_change_shortcutlist_item',
    'null_spawn_guard',
    0x0807_3907,
    '837d08007503eb5f9083ec0cff7508e84d3d0000',
  ],
  [
    'send_change_shortcutlist_item',
    'null_session_guard',
    0x0807_3923,
    '837dc40074458b4508668b006689',
  ],
  [
    'DoUpDestroyHeld',
    'response_spawn_from_packet_8',
    0x080c_da10,
    '8b450c668b4008668945e083ec088d45d850ff7508e87e26',
  ],
];
for (const [functionId, role, address, expectedHex] of payloadHelperAnchors) {
  assertRawBytes(
    'payload-helper-anchors',
    `payload.raw.${functionId}.${role}`,
    address,
    expectedHex,
  );
}

const destroyPayloadDraft = residueBytes(10, 0x31);
destroyPayloadDraft.writeUInt16LE(0xbeef, 8);
const destroyPayloadModel = buildQueueRecordModel({
  spec: downlinkSpecs.find((spec) => spec.symbol === 'DoDestroyHeld'),
  index: 0,
  callerPointer: 0x1122_3344,
  wireDraft: destroyPayloadDraft,
  residueSeed: 0x91,
  timecode: 0x1357,
});
addAssertion(
  'payload-models',
  'payload.destroy.spawn_from_packet_wire8',
  'DoDestroyHeld payload carries packet wire+8 u16 at wire+8 and constructor header/caller slots are canonical',
  destroyPayloadModel.wire.readUInt16LE(8) === 0xbeef
    && destroyPayloadModel.record.readUInt32LE(0) === 0x1122_3344
    && destroyPayloadModel.wire.readUInt16LE(0) === PACKET_MAGIC
    && destroyPayloadModel.wire.readUInt16LE(2) === 6
    && destroyPayloadModel.wire.readUInt16LE(4) === 0x004a
    && destroyPayloadModel.wire.readUInt16LE(6) === 0x1357,
  {
    recordAddress: hex(destroyPayloadModel.recordAddress),
    callerPointer: hex(destroyPayloadModel.record.readUInt32LE(0)),
    wireHex: hexBytes(destroyPayloadModel.wire),
  },
);

function buildTakeHeldPayloadModel({
  spawnId,
  slotType,
  normalizedSlotIndex,
  result,
  residueSeed = 0x52,
  sessionResolved = true,
}) {
  if (!sessionResolved) {
    return {
      queued: false,
      wireDraft: null,
      fields: null,
    };
  }
  const wireDraft = residueBytes(14, residueSeed);
  const responseSlotIndex = (
    (normalizedSlotIndex & 0xff) + (slotType === 6 ? 1 : 0)
  ) & 0xff;
  wireDraft.writeUInt16LE(spawnId & 0xffff, 8);
  wireDraft.writeUInt8(slotType & 0xff, 10);
  wireDraft.writeUInt8(responseSlotIndex, 11);
  wireDraft.writeInt16LE(result, 12);
  return {
    queued: true,
    wireDraft,
    fields: {
      spawnId: wireDraft.readUInt16LE(8),
      slotType: wireDraft[10],
      normalizedSlotIndex: normalizedSlotIndex & 0xff,
      responseSlotIndex,
      result: wireDraft.readInt16LE(12),
    },
  };
}

const takeHeldType6Request0 = buildTakeHeldPayloadModel({
  spawnId: 0x3456,
  slotType: 6,
  normalizedSlotIndex: 0,
  result: 7,
});
const takeHeldType6Request1 = buildTakeHeldPayloadModel({
  spawnId: 0x3456,
  slotType: 6,
  normalizedSlotIndex: 0,
  result: 7,
});
const takeHeldType5Request31 = buildTakeHeldPayloadModel({
  spawnId: 0x3456,
  slotType: 5,
  normalizedSlotIndex: 31,
  result: -1,
});
const takeHeldNullSession = buildTakeHeldPayloadModel({
  spawnId: 0x3456,
  slotType: 5,
  normalizedSlotIndex: 31,
  result: -1,
  sessionResolved: false,
});
assertTrue(
  'payload-models',
  'payload.take_held.type6_collision_and_response_increment',
  'Type-6 indices 0 and 1 normalize to 0 and send_TakeHeld increments both back to response index 1',
  takeHeldType6Request0.fields.responseSlotIndex === 1
    && takeHeldType6Request1.fields.responseSlotIndex === 1
    && hexBytes(takeHeldType6Request0.wireDraft)
      === hexBytes(takeHeldType6Request1.wireDraft),
  {
    request0: takeHeldType6Request0.fields,
    request1: takeHeldType6Request1.fields,
  },
);
assertTrue(
  'payload-models',
  'payload.take_held.non_type6_index_and_signed_result',
  'Non-type-6 response preserves the requested index and encodes the signed result at wire+12',
  takeHeldType5Request31.fields.responseSlotIndex === 31
    && takeHeldType5Request31.fields.result === -1
    && hexBytes(takeHeldType5Request31.wireDraft.subarray(8, 14))
      === '5634051fffff',
  {
    fields: takeHeldType5Request31.fields,
    payloadHex: hexBytes(takeHeldType5Request31.wireDraft.subarray(8, 14)),
  },
);
assertTrue(
  'payload-models',
  'payload.take_held.null_session_suppresses_response',
  'send_TakeHeld returns before constructing a response when find_session_spawnpointer yields null',
  takeHeldNullSession.queued === false
    && takeHeldNullSession.wireDraft === null
    && takeHeldNullSession.fields === null,
  {
    queued: takeHeldNullSession.queued,
    wireDraft: takeHeldNullSession.wireDraft,
  },
);
const takeHeldType5Record = buildQueueRecordModel({
  spec: downlinkSpecs.find((spec) => spec.symbol === 'DoTakeHeld'),
  index: 3,
  callerPointer: 0x5566_7788,
  wireDraft: takeHeldType5Request31.wireDraft,
  residueSeed: 0xb4,
  timecode: 0x579b,
});
assertTrue(
  'payload-models',
  'payload.take_held.constructor_record',
  'DoTakeHeld copies 14 wire bytes after the caller slot, rewrites the header, and leaves the remaining 514 bytes untouched',
  takeHeldType5Record.wire.slice(8).equals(takeHeldType5Request31.wireDraft.subarray(8))
    && takeHeldType5Record.record.subarray(18, 532)
      .equals(takeHeldType5Record.untouched.subarray(18, 532))
    && takeHeldType5Record.record.readUInt32LE(0) === 0x5566_7788
    && takeHeldType5Record.record.readUInt16LE(4) === PACKET_MAGIC
    && takeHeldType5Record.record.readUInt16LE(6) === 10
    && takeHeldType5Record.record.readUInt16LE(8) === 0x004b
    && takeHeldType5Record.record.readUInt16LE(10) === 0x579b,
  {
    recordAddress: hex(takeHeldType5Record.recordAddress),
    wireTotalBytes: 14,
    untouchedTailBytes: 514,
  },
);

function buildBankPayloadModel({
  spawnId,
  arg2,
  arg3,
  result,
  optionalA = null,
  optionalB = null,
}) {
  const wireDraft = Buffer.alloc(58);
  wireDraft.writeUInt16LE(spawnId & 0xffff, 8);
  wireDraft.writeUInt8(arg2 & 0xff, 10);
  wireDraft.writeUInt8(arg3 & 0xff, 11);
  wireDraft.writeInt16LE(result, 12);
  if (optionalA !== null) {
    if (optionalA.length !== 22) throw new Error('optionalA must be 22 bytes');
    Buffer.from(optionalA).copy(wireDraft, 14);
  }
  if (optionalB !== null) {
    if (optionalB.length !== 22) throw new Error('optionalB must be 22 bytes');
    Buffer.from(optionalB).copy(wireDraft, 36);
  }
  return {
    wireDraft,
    recordModel: buildQueueRecordModel({
      spec: downlinkSpecs.find((spec) => spec.symbol === 'DoTakeHeldBank'),
      index: 1,
      callerPointer: 0x2233_4455,
      wireDraft,
      residueSeed: 0xa2,
      timecode: 0x2468,
    }),
  };
}

const bankRecordA = residueBytes(22, 0x21);
const bankRecordB = residueBytes(22, 0x61);
const bankAbsent = buildBankPayloadModel({
  spawnId: 0x5678,
  arg2: 0x12,
  arg3: 0x34,
  result: -2,
});
const bankPresentA = buildBankPayloadModel({
  spawnId: 0x5678,
  arg2: 0x12,
  arg3: 0x34,
  result: -2,
  optionalA: bankRecordA,
});
const bankPresentBoth = buildBankPayloadModel({
  spawnId: 0x5678,
  arg2: 0x12,
  arg3: 0x34,
  result: -2,
  optionalA: bankRecordA,
  optionalB: bankRecordB,
});
assertTrue(
  'payload-models',
  'payload.take_held_bank.zero_default_and_optional_chunks',
  '58-byte bank local is zeroed; absent optional records stay zero and present 22-byte chunks copy to wire+14 and wire+36',
  bankAbsent.wireDraft.subarray(14, 58).every((byte) => byte === 0)
    && hexBytes(bankPresentA.wireDraft.subarray(14, 36)) === hexBytes(bankRecordA)
    && bankPresentA.wireDraft.subarray(36, 58).every((byte) => byte === 0)
    && hexBytes(bankPresentBoth.wireDraft.subarray(14, 36)) === hexBytes(bankRecordA)
    && hexBytes(bankPresentBoth.wireDraft.subarray(36, 58)) === hexBytes(bankRecordB)
    && bankPresentBoth.wireDraft.readUInt16LE(8) === 0x5678
    && bankPresentBoth.wireDraft[10] === 0x12
    && bankPresentBoth.wireDraft[11] === 0x34
    && bankPresentBoth.wireDraft.readInt16LE(12) === -2,
  {
    presentAHead: hexBytes(bankPresentA.wireDraft.subarray(8, 40)),
    presentBothTail: hexBytes(bankPresentBoth.wireDraft.subarray(36, 58)),
  },
);
addAssertion(
  'payload-models',
  'payload.take_held_bank.constructor_record',
  'DoTakeHeldBank copies 58 bytes after the caller slot, rewrites the header, and leaves the remaining 470 bytes untouched',
  bankPresentBoth.recordModel.wire.slice(8).equals(bankPresentBoth.wireDraft.subarray(8))
    && bankPresentBoth.recordModel.record.subarray(62, 532)
      .equals(bankPresentBoth.recordModel.untouched.subarray(62, 532))
    && bankPresentBoth.recordModel.record.readUInt32LE(0) === 0x2233_4455
    && bankPresentBoth.recordModel.record.readUInt16LE(4) === PACKET_MAGIC
    && bankPresentBoth.recordModel.record.readUInt16LE(6) === 54
    && bankPresentBoth.recordModel.record.readUInt16LE(8) === 0x00a0
    && bankPresentBoth.recordModel.record.readUInt16LE(10) === 0x2468,
  {
    recordAddress: hex(bankPresentBoth.recordModel.recordAddress),
    wireTotalBytes: 58,
    untouchedTailBytes: 470,
  },
);

function buildShortcutPayloadModel({
  spawnId,
  field10,
  field12,
  field14,
  textSource,
  residueSeed = 0x6d,
}) {
  const wireDraft = residueBytes(144, residueSeed);
  wireDraft.writeUInt16LE(spawnId & 0xffff, 8);
  wireDraft.writeUInt16LE(field10 & 0xffff, 10);
  wireDraft.writeUInt16LE(field12 & 0xffff, 12);
  wireDraft.writeUInt16LE(field14 & 0xffff, 14);
  if (textSource !== null && textSource !== undefined) {
    strncpyBytes(textSource, 128).copy(wireDraft, 16);
  }
  return {
    wireDraft,
    textCopied: textSource !== null && textSource !== undefined,
    recordModel: buildQueueRecordModel({
      spec: downlinkSpecs.find((spec) => spec.symbol === 'DoChangeShortcut'),
      index: 2,
      callerPointer: 0x3344_5566,
      wireDraft,
      residueSeed: 0xb3,
      timecode: 0x3579,
    }),
  };
}

const shortcutNullText = buildShortcutPayloadModel({
  spawnId: 0x6789,
  field10: 0x2345,
  field12: 0xab01,
  field14: 0xfffe,
  textSource: null,
  residueSeed: 0x6d,
});
const shortcutPopulatedText = buildShortcutPayloadModel({
  spawnId: 0x6789,
  field10: 0x2345,
  field12: 0xab01,
  field14: 0xfffe,
  textSource: Buffer.from('快捷栏A\0ignored-tail', 'utf8'),
  residueSeed: 0x6d,
});
const shortcutResidueTail = residueBytes(144, 0x6d).subarray(16, 144);
addAssertion(
  'payload-models',
  'payload.shortcut.null_text_preserves_stack_residue',
  'When send_change_shortcutlist receives a null text pointer it skips strncpy and preserves 128 bytes of stack residue at wire+16..+143',
  !shortcutNullText.textCopied
    && shortcutNullText.wireDraft.subarray(16, 144).equals(shortcutResidueTail)
    && hexBytes(shortcutNullText.wireDraft.subarray(16, 32))
      === hexBytes(shortcutResidueTail.subarray(0, 16)),
  {
    tailHeadHex: hexBytes(shortcutNullText.wireDraft.subarray(16, 32)),
    residueHeadHex: hexBytes(shortcutResidueTail.subarray(0, 16)),
  },
);
addAssertion(
  'payload-models',
  'payload.shortcut.nonnull_text_strncpy_and_fields',
  'A non-null shortcut text source is strncpy-padded to 128 bytes, with u16 fields at wire+8/+10/+12/+14',
  shortcutPopulatedText.textCopied
    && shortcutPopulatedText.wireDraft.readUInt16LE(8) === 0x6789
    && shortcutPopulatedText.wireDraft.readUInt16LE(10) === 0x2345
    && shortcutPopulatedText.wireDraft.readUInt16LE(12) === 0xab01
    && shortcutPopulatedText.wireDraft.readUInt16LE(14) === 0xfffe
    && shortcutPopulatedText.wireDraft.subarray(16, 26).toString('utf8')
      === '快捷栏A'
    && shortcutPopulatedText.wireDraft[26] === 0
    && shortcutPopulatedText.wireDraft.subarray(27, 144).every((byte) => byte === 0)
    && shortcutPopulatedText.recordModel.record.subarray(148, 532)
      .equals(shortcutPopulatedText.recordModel.untouched.subarray(148, 532)),
  {
    fieldHeadHex: hexBytes(shortcutPopulatedText.wireDraft.subarray(8, 32)),
    recordAddress: hex(shortcutPopulatedText.recordModel.recordAddress),
    untouchedTailBytes: 384,
  },
);

function buildShortcutItemPayloadModel({
  spawnId,
  macroId,
  previousMainId,
  packetItemId,
  itemInstanceId,
  slotType,
  slotIndex,
  residueSeed = 0x47,
}) {
  const wireDraft = residueBytes(24, residueSeed);
  wireDraft.writeUInt16LE(spawnId & 0xffff, 8);
  wireDraft.writeUInt16LE(macroId & 0xffff, 10);
  wireDraft.writeUInt16LE(previousMainId & 0xffff, 12);
  wireDraft.writeUInt16LE(packetItemId & 0xffff, 14);
  wireDraft.writeUInt32LE(itemInstanceId >>> 0, 16);
  wireDraft.writeUInt8(slotType & 0xff, 20);
  wireDraft.writeUInt8(slotIndex & 0xff, 21);
  return {
    wireDraft,
    recordModel: buildQueueRecordModel({
      spec: downlinkSpecs.find((spec) => spec.symbol === 'DoChangeShortcutItem'),
      index: 4,
      callerPointer: 0x4455_6677,
      wireDraft,
      residueSeed: 0xc4,
      timecode: 0x468a,
    }),
  };
}

const shortcutItemPayload = buildShortcutItemPayloadModel({
  spawnId: 0x789a,
  macroId: 0x1234,
  previousMainId: 0xbeef,
  packetItemId: 0xfffe,
  itemInstanceId: 0x89ab_cdef,
  slotType: 0x56,
  slotIndex: 0x78,
  residueSeed: 0x47,
});
addAssertion(
  'payload-models',
  'payload.shortcut_item.fields_and_trailing_residue',
  'DoChangeShortcutItem payload fills wire+8..+21 and leaves wire+22..+23 as server stack residue',
  shortcutItemPayload.wireDraft.readUInt16LE(8) === 0x789a
    && shortcutItemPayload.wireDraft.readUInt16LE(10) === 0x1234
    && shortcutItemPayload.wireDraft.readUInt16LE(12) === 0xbeef
    && shortcutItemPayload.wireDraft.readUInt16LE(14) === 0xfffe
    && shortcutItemPayload.wireDraft.readUInt32LE(16) === 0x89ab_cdef
    && shortcutItemPayload.wireDraft[20] === 0x56
    && shortcutItemPayload.wireDraft[21] === 0x78
    && hexBytes(shortcutItemPayload.wireDraft.subarray(22, 24)) === '6572',
  {
    payloadHex: hexBytes(shortcutItemPayload.wireDraft.subarray(8, 24)),
    trailingResidueHex: hexBytes(shortcutItemPayload.wireDraft.subarray(22, 24)),
    recordAddress: hex(shortcutItemPayload.recordModel.recordAddress),
  },
);
addAssertion(
  'payload-models',
  'payload.shortcut_item.record_preserves_tail_residue',
  'DoChangeShortcutItem constructor copies 24 wire bytes and leaves the record tail beyond wire+24 untouched',
  shortcutItemPayload.recordModel.record.subarray(28, 532)
    .equals(shortcutItemPayload.recordModel.untouched.subarray(28, 532))
    && shortcutItemPayload.recordModel.record.readUInt32LE(0) === 0x4455_6677
    && shortcutItemPayload.recordModel.record.readUInt16LE(4) === PACKET_MAGIC
    && shortcutItemPayload.recordModel.record.readUInt16LE(6) === 20
    && shortcutItemPayload.recordModel.record.readUInt16LE(8) === 0x018b
    && shortcutItemPayload.recordModel.record.readUInt16LE(10) === 0x468a
    && shortcutItemPayload.recordModel.record.readUInt16LE(26) === 0x7265,
  {
    recordAddress: hex(shortcutItemPayload.recordModel.recordAddress),
    recordTailResidueHex: shortcutItemPayload.recordModel.record
      .subarray(26, 28).toString('hex'),
    untouchedTailBytes: 504,
  },
);

const slotValidationRules = Object.freeze({
  2: Object.freeze({ min: 0, max: 255, mutation: 'identity' }),
  3: Object.freeze({ min: 0, max: 11, mutation: 'identity' }),
  4: Object.freeze({ min: 0, max: 119, mutation: 'identity' }),
  5: Object.freeze({ min: 0, max: 31, mutation: 'identity' }),
  6: Object.freeze({ min: 0, max: 8, mutation: 'decrement-if-nonzero' }),
  7: Object.freeze({ min: 0, max: 79, mutation: 'identity' }),
  8: Object.freeze({ min: 0, max: 7, mutation: 'identity' }),
  9: Object.freeze({ min: 0, max: 7, mutation: 'identity' }),
  13: Object.freeze({ min: 0, max: 1, mutation: 'identity' }),
  14: Object.freeze({ min: 0, max: 7, mutation: 'identity' }),
});

function modelIsValidSlotno(slotType, slotNoByte) {
  const original = slotNoByte & 0xff;
  let slotNoAfter = original;
  const rule = slotValidationRules[slotType];
  if (!rule) return { result: -1, original, slotNoAfter, mutated: false };
  if (slotType === 6) {
    if (original > 8) return { result: 0, original, slotNoAfter, mutated: false };
    if (original !== 0) slotNoAfter -= 1;
    return { result: 1, original, slotNoAfter, mutated: original !== 0 };
  }
  return {
    result: original <= rule.max ? 1 : 0,
    original,
    slotNoAfter,
    mutated: false,
  };
}

const slotValidatorExpectedRows = [
  { slotType: 2, slotNo: 255, result: 1, after: 255 },
  { slotType: 3, slotNo: 11, result: 1, after: 11 },
  { slotType: 3, slotNo: 12, result: 0, after: 12 },
  { slotType: 4, slotNo: 119, result: 1, after: 119 },
  { slotType: 4, slotNo: 120, result: 0, after: 120 },
  { slotType: 5, slotNo: 31, result: 1, after: 31 },
  { slotType: 5, slotNo: 32, result: 0, after: 32 },
  { slotType: 6, slotNo: 0, result: 1, after: 0 },
  { slotType: 6, slotNo: 1, result: 1, after: 0 },
  { slotType: 6, slotNo: 8, result: 1, after: 7 },
  { slotType: 6, slotNo: 9, result: 0, after: 9 },
  { slotType: 7, slotNo: 79, result: 1, after: 79 },
  { slotType: 7, slotNo: 80, result: 0, after: 80 },
  { slotType: 8, slotNo: 7, result: 1, after: 7 },
  { slotType: 8, slotNo: 8, result: 0, after: 8 },
  { slotType: 9, slotNo: 7, result: 1, after: 7 },
  { slotType: 9, slotNo: 8, result: 0, after: 8 },
  { slotType: 13, slotNo: 1, result: 1, after: 1 },
  { slotType: 13, slotNo: 2, result: 0, after: 2 },
  { slotType: 14, slotNo: 7, result: 1, after: 7 },
  { slotType: 14, slotNo: 8, result: 0, after: 8 },
  { slotType: 0, slotNo: 0, result: -1, after: 0 },
  { slotType: 1, slotNo: 0, result: -1, after: 0 },
  { slotType: 10, slotNo: 0, result: -1, after: 0 },
  { slotType: 11, slotNo: 0, result: -1, after: 0 },
  { slotType: 12, slotNo: 0, result: -1, after: 0 },
  { slotType: 15, slotNo: 0, result: -1, after: 0 },
];
const slotValidatorRawAnchors = [
  [
    'type5_limit_0x1f',
    0x080c_da69,
    '807dff0575218b450c80381f760db800000000e9',
  ],
  [
    'type6_limit_0x08_and_decrement',
    0x080c_da90,
    '807dff06752a8b450c803808760ab800000000e9e10000008b450c80380074058b450cfe',
  ],
  [
    'type7_limit_0x4f',
    0x080c_dac0,
    '807dff07751e8b450c80384f760ab800000000e9b1000000b8010000',
  ],
  [
    'type3_limit_0x0b',
    0x080c_dae4,
    '807dff03751e8b450c80380b760ab800000000e98d000000b8010000',
  ],
  [
    'type4_limit_0x77',
    0x080c_db08,
    '807dff04751a8b450c803877760ab800000000eb6c8d7600b801',
  ],
  [
    'shared_types_8_9_14_limit_0x07',
    0x080c_db28,
    '807dff08740e807dff097408807dff0e7402eb188b450c8038077608b800000000eb',
  ],
  [
    'type13_limit_0x01',
    0x080c_db54,
    '807dff0d751a8b450c803801760ab800000000eb208d7600b801',
  ],
  [
    'type2_limit_0xff',
    0x080c_db74,
    '807dff02750ab801000000eb088d7600',
  ],
];
for (const [role, address, expectedHex] of slotValidatorRawAnchors) {
  assertRawBytes(
    'slot-validator-model',
    `slot_validator.raw.${role}`,
    address,
    expectedHex,
  );
}
addAssertion(
  'slot-validator-model',
  'slot_validator.type6_decrement_instruction_window',
  'The type-6 validator compares against 8, returns failure for values above 8, then decrements nonzero accepted bytes in place',
  rawServerBytes(
    0x080c_da90,
    Buffer.from(
      '807dff06752a8b450c803808760ab800000000e9e10000008b450c80380074058b450cfe',
      'hex',
    ).length,
  ).equals(
    Buffer.from(
      '807dff06752a8b450c803808760ab800000000e9e10000008b450c80380074058b450cfe',
      'hex',
    ),
  ),
  {
    address: '0x080cda90',
    branch: { opcode: '76 0a', meaning: 'jbe +0x0a when slotNo <= 8' },
    decrementWindow: '0x080cdaab: 80 38 00 74 05 8b 45 0c fe 08',
  },
);
assertEqual(
  'slot-validator-model',
  'slot_validator.full_boundary_matrix',
  slotValidatorExpectedRows.map((row) => {
    const slotNoBuffer = Buffer.from([row.slotNo]);
    const outcome = modelIsValidSlotno(row.slotType, slotNoBuffer[0]);
    if (outcome.mutated) slotNoBuffer[0] = outcome.slotNoAfter;
    return {
      slotType: row.slotType,
      slotNo: row.slotNo,
      result: outcome.result,
      slotNoAfter: slotNoBuffer[0],
    };
  }),
  slotValidatorExpectedRows.map((row) => ({
    slotType: row.slotType,
    slotNo: row.slotNo,
    result: row.result,
    slotNoAfter: row.after,
  })),
);
addAssertion(
  'slot-validator-model',
  'slot_validator.type6_in_place_mutation',
  'is_valid_slotno mutates only the type-6 slot byte in place, decrementing nonzero values 1..8 and leaving 0 and invalid values unchanged',
  [0, 1, 8, 9].every((slotNo) => {
    const packet = Buffer.from([slotNo]);
    const result = modelIsValidSlotno(6, packet[0]);
    if (result.mutated) packet[0] = result.slotNoAfter;
    return packet[0] === Math.max(0, slotNo - (slotNo <= 8 ? 1 : 0));
  }),
  {
    zero: modelIsValidSlotno(6, 0),
    one: modelIsValidSlotno(6, 1),
    eight: modelIsValidSlotno(6, 8),
    nine: modelIsValidSlotno(6, 9),
  },
);

const takeHeldResultMatrix = [
  { slotType: 6, scenario: { targetNonzero: false, sameItem: false, stackable: false, targetCount: 0, heldCount: 1 }, expected: { operation: 'move', result: -1, marker: 6 } },
  { slotType: 6, scenario: { targetNonzero: true, sameItem: true, stackable: true, targetCount: 60, heldCount: 39 }, expected: { operation: 'merge', result: 99, marker: 6 } },
  { slotType: 6, scenario: { targetNonzero: true, sameItem: true, stackable: true, targetCount: 60, heldCount: 40 }, expected: { operation: 'overflow', result: 0, marker: 0x4a } },
  { slotType: 6, scenario: { targetNonzero: true, sameItem: false, stackable: false, targetCount: 1, heldCount: 1 }, expected: { operation: 'swap', result: -2, marker: 6 } },
  { slotType: 7, scenario: { targetNonzero: false, sameItem: false, stackable: false, targetCount: 0, heldCount: 1 }, expected: { operation: 'move', result: -1, marker: 7 } },
  { slotType: 7, scenario: { targetNonzero: true, sameItem: true, stackable: true, targetCount: 60, heldCount: 39 }, expected: { operation: 'merge', result: 99, marker: 7 } },
  { slotType: 7, scenario: { targetNonzero: true, sameItem: true, stackable: true, targetCount: 60, heldCount: 40 }, expected: { operation: 'overflow', result: 0, marker: 0x4a } },
  { slotType: 7, scenario: { targetNonzero: true, sameItem: false, stackable: false, targetCount: 1, heldCount: 1 }, expected: { operation: 'swap', result: -2, marker: 7 } },
  { slotType: 8, scenario: { targetNonzero: false, sameItem: false, stackable: false, targetCount: 0, heldCount: 1 }, expected: { operation: 'move', result: -1, marker: 8 } },
  { slotType: 8, scenario: { targetNonzero: true, sameItem: true, stackable: true, targetCount: 90, heldCount: 9 }, expected: { operation: 'merge', result: 99, marker: 8 } },
  { slotType: 8, scenario: { targetNonzero: true, sameItem: true, stackable: true, targetCount: 90, heldCount: 10 }, expected: { operation: 'overflow', result: 0, marker: 0x4a } },
  { slotType: 8, scenario: { targetNonzero: true, sameItem: false, stackable: false, targetCount: 1, heldCount: 1 }, expected: { operation: 'swap', result: -2, marker: 8 } },
];

function modelTakeHeldResult(scenario, slotType) {
  if (!scenario.targetNonzero) {
    return { operation: 'move', result: -1, marker: slotType };
  }
  if (scenario.sameItem && scenario.stackable) {
    const total = scenario.targetCount + scenario.heldCount;
    if (total <= 99) return { operation: 'merge', result: total, marker: slotType };
    return { operation: 'overflow', result: 0, marker: 0x4a };
  }
  return { operation: 'swap', result: -2, marker: slotType };
}

assertEqual(
  'take-held-result-model',
  'take_held.empty_merge_overflow_swap_matrix',
  takeHeldResultMatrix.map((row) => ({
    slotType: row.slotType,
    result: modelTakeHeldResult(row.scenario, row.slotType),
  })),
  takeHeldResultMatrix.map((row) => ({
    slotType: row.slotType,
    result: row.expected,
  })),
);

const resultMatrixRawAnchors = [
  ['take_helditem_cslot', 'empty_result_minus1', 0x080c_e51c, '6aff0fb645ff506a06'],
  ['take_helditem_cslot', 'merge_threshold_99', 0x080c_e5c8, '837de8637f32'],
  ['take_helditem_cslot', 'overflow_marker_0x4a', 0x080c_e600, '6a006a006a4aff7508e8de070000'],
  ['take_helditem_cslot', 'occupied_marker_minus2', 0x080c_e67a, '6afe0fb645ff506a06ff7508'],
  ['take_helditem_citem', 'empty_result_minus1', 0x080c_e87d, '6aff0fb645fb506a07ff7508'],
  ['take_helditem_citem', 'merge_threshold_99', 0x080c_e92b, '66837dde63774e'],
  ['take_helditem_citem', 'overflow_marker_0x4a', 0x080c_e980, '6a006a006a4aff7508e85e040000'],
  ['take_helditem_citem', 'occupied_marker_minus2', 0x080c_e9c6, '6afe0fb645fb506a07ff7508'],
  ['take_helditem_tslot', 'empty_result_minus1', 0x080c_eca5, '6aff0fb645f6500fb645f750ff7508'],
  ['take_helditem_tslot', 'merge_threshold_99', 0x080c_ed33, '837de4637f33'],
  ['take_helditem_tslot', 'overflow_marker_0x4a', 0x080c_ed6c, '6a006a006a4aff7508e872000000'],
  ['take_helditem_tslot', 'occupied_marker_minus2', 0x080c_ed99, '6afe0fb645f6500fb645f750ff7508'],
];
for (const [functionId, role, address, expectedHex] of resultMatrixRawAnchors) {
  assertRawBytes(
    'take-held-result-model',
    `take_held.raw.${functionId}.${role}`,
    address,
    expectedHex,
  );
}

function modelTradeStateGate({ heldState, counterpartyState }) {
  if (heldState === 3 || counterpartyState === 3) {
    return {
      outcome: 'fixed-marker',
      response: { marker: 0x34, slotIndex: 0, result: 0 },
      mutations: [],
      fixTradeTargets: [],
      popupPayloadRef: null,
      addTradeItemPending: false,
    };
  }
  if (heldState === 2 || counterpartyState === 2) {
    return {
      outcome: 'reset-to-one-and-popup',
      response: null,
      mutations: [
        { target: 'held', offset: 0x95, from: heldState, to: 1 },
        { target: 'counterparty', offset: 0x95, from: counterpartyState, to: 1 },
      ],
      fixTradeTargets: ['held', 'counterparty'],
      popupPayloadRef: 4,
      addTradeItemPending: true,
    };
  }
  return {
    outcome: 'continue',
    response: null,
    mutations: [],
    fixTradeTargets: [],
    popupPayloadRef: null,
    addTradeItemPending: false,
  };
}

assertEqual(
  'trade-state-model',
  'trade.type9_state3_or_state2_bitwise_gate',
  [
    { heldState: 3, counterpartyState: 0 },
    { heldState: 0, counterpartyState: 3 },
    { heldState: 2, counterpartyState: 0 },
    { heldState: 0, counterpartyState: 2 },
    { heldState: 1, counterpartyState: 1 },
  ].map((entry) => ({
    input: entry,
    result: modelTradeStateGate(entry),
  })),
  [
    {
      input: { heldState: 3, counterpartyState: 0 },
      result: {
        outcome: 'fixed-marker',
        response: { marker: 0x34, slotIndex: 0, result: 0 },
        mutations: [],
        fixTradeTargets: [],
        popupPayloadRef: null,
        addTradeItemPending: false,
      },
    },
    {
      input: { heldState: 0, counterpartyState: 3 },
      result: {
        outcome: 'fixed-marker',
        response: { marker: 0x34, slotIndex: 0, result: 0 },
        mutations: [],
        fixTradeTargets: [],
        popupPayloadRef: null,
        addTradeItemPending: false,
      },
    },
    {
      input: { heldState: 2, counterpartyState: 0 },
      result: {
        outcome: 'reset-to-one-and-popup',
        response: null,
        mutations: [
          { target: 'held', offset: 0x95, from: 2, to: 1 },
          { target: 'counterparty', offset: 0x95, from: 0, to: 1 },
        ],
        fixTradeTargets: ['held', 'counterparty'],
        popupPayloadRef: 4,
        addTradeItemPending: true,
      },
    },
    {
      input: { heldState: 0, counterpartyState: 2 },
      result: {
        outcome: 'reset-to-one-and-popup',
        response: null,
        mutations: [
          { target: 'held', offset: 0x95, from: 0, to: 1 },
          { target: 'counterparty', offset: 0x95, from: 2, to: 1 },
        ],
        fixTradeTargets: ['held', 'counterparty'],
        popupPayloadRef: 4,
        addTradeItemPending: true,
      },
    },
    {
      input: { heldState: 1, counterpartyState: 1 },
      result: {
        outcome: 'continue',
        response: null,
        mutations: [],
        fixTradeTargets: [],
        popupPayloadRef: null,
        addTradeItemPending: false,
      },
    },
  ],
);

const tradeRawAnchors = [
  [
    'trade.state3_or_guard_and_marker_0x34',
    0x080c_eb02,
    '8b45f080b89500000003740e8b45ec80b895000000037402eb186a006a006a34ff7508e8c2020000',
  ],
  [
    'trade.state2_or_guard_and_reset',
    0x080c_eb34,
    '8b45f080b8950000000274108b45ec80b895000000027404eb6689f68b45f0c680950000000183ec086a00ff7508e8a10a020083c4108b45ecc680950000000183ec086a00ff75e8e8870a020083c410',
  ],
  [
    'trade.popup_struct_and_flag',
    0x080c_eb84,
    '83ec046a186a008d45a850e84466f9ff83c41066c745b0040083ec088d45a8508b45ec8b4004ff30e88355faff83c410',
  ],
  [
    'trade.add_trade_item_tail',
    0x080c_edb0,
    '807df70d751583ec046a01ff75f08b45d0ff30e8d0acfcff83c410837de000741983ec040fb645f650ff75088b4508ff7028e86d270200',
  ],
];
for (const [role, address, expectedHex] of tradeRawAnchors) {
  assertRawBytes(
    'trade-state-model',
    `trade.raw.${role}`,
    address,
    expectedHex,
  );
}

const tslotModeGates = Object.freeze([
  { slotType: 8, state: 2, substate: 5 },
  { slotType: 13, state: 2, substate: 9 },
  { slotType: 14, state: 2, substate: 13 },
]);
function modelTslotModeAllowed(slotType, state, substate) {
  if (slotType === 9) return { kind: 'trade', allowed: true };
  const gate = tslotModeGates.find((entry) => entry.slotType === slotType);
  if (!gate) return { kind: 'invalid', allowed: false };
  return {
    kind: 'mode',
    allowed: state === gate.state && substate === gate.substate,
    expected: [gate.state, gate.substate],
  };
}
assertEqual(
  'trade-state-model',
  'trade.tslot_mode_gates',
  [
    modelTslotModeAllowed(8, 2, 5),
    modelTslotModeAllowed(8, 2, 9),
    modelTslotModeAllowed(13, 2, 9),
    modelTslotModeAllowed(13, 2, 5),
    modelTslotModeAllowed(14, 2, 13),
    modelTslotModeAllowed(14, 2, 14),
  ],
  [
    { kind: 'mode', allowed: true, expected: [2, 5] },
    { kind: 'mode', allowed: false, expected: [2, 5] },
    { kind: 'mode', allowed: true, expected: [2, 9] },
    { kind: 'mode', allowed: false, expected: [2, 9] },
    { kind: 'mode', allowed: true, expected: [2, 13] },
    { kind: 'mode', allowed: false, expected: [2, 13] },
  ],
);
assertEqual(
  'trade-state-model',
  'trade.tslot_mode_gate_matrix',
  tslotModeGates,
  [
    { slotType: 8, state: 2, substate: 5 },
    { slotType: 13, state: 2, substate: 9 },
    { slotType: 14, state: 2, substate: 13 },
  ],
);

function createShortcutFixture(macroId = 5, seed = 0x3d) {
  const baseOffset = shortcutBaseAddress(macroId);
  const bytes = Buffer.alloc(0x94, seed);
  return {
    macroId,
    baseOffset,
    baseAddressHex: hex(baseOffset),
    bytes,
    readMainId() {
      return bytes.readUInt16LE(shortcutLayout.mainIdOffset);
    },
    writeMainId(value) {
      bytes.writeUInt16LE(value & 0xffff, shortcutLayout.mainIdOffset);
    },
    readText() {
      return Buffer.from(
        bytes.subarray(
          shortcutLayout.mainTextOffset,
          shortcutLayout.mainTextOffset + shortcutLayout.mainTextBytes,
        ),
      );
    },
    writeText(value) {
      strncpyBytes(value, shortcutLayout.mainTextBytes).copy(
        bytes,
        shortcutLayout.mainTextOffset,
      );
    },
    zeroText() {
      bytes.fill(
        0,
        shortcutLayout.mainTextOffset,
        shortcutLayout.mainTextOffset + shortcutLayout.mainTextBytes,
      );
    },
    readItemInstanceId() {
      return bytes.readUInt32LE(shortcutLayout.itemIdOffset);
    },
    writeItemInstanceId(value) {
      bytes.writeUInt32LE(value >>> 0, shortcutLayout.itemIdOffset);
    },
    readItemType() {
      return bytes[shortcutLayout.itemTypeOffset];
    },
    writeItemType(value) {
      bytes[shortcutLayout.itemTypeOffset] = value & 0xff;
    },
    readItemIndex() {
      return bytes[shortcutLayout.itemIndexOffset];
    },
    writeItemIndex(value) {
      bytes[shortcutLayout.itemIndexOffset] = value & 0xff;
    },
  };
}

function modelDestroyHeld(input) {
  if (!input.sessionSpawnExists) {
    return { outcome: 'log-spawn-missing', effects: ['nwlog:spawn-missing'], response: null };
  }
  if ((input.flags170 & 0x200) !== 0) {
    return { outcome: 'return-silent-flag', effects: [], response: null };
  }
  if ([4, 5, 6].includes(input.state184)) {
    return { outcome: 'return-silent-state', effects: [], response: null };
  }
  if (input.state184 === 2 && [1, 5, 9].includes(input.substate188)) {
    return {
      outcome: 'return-silent-state2-substate',
      effects: [],
      response: null,
    };
  }
  if (!input.heldLookupHashItem) {
    return { outcome: 'return-silent-held-missing', effects: [], response: null };
  }
  if (!input.deleteReturnsNonzero) {
    return { outcome: 'return-silent-delete-failed', effects: [], response: null };
  }
  return {
    outcome: 'success',
    effects: [
      'db_log',
      'del_item_by_slottypeno',
      'response:DoDestroyHeld',
      'request_save_player_item',
      'nwlog:deleted',
    ],
    response: { opcode: 0x004a, spawnId: input.packetSpawnId & 0xffff },
  };
}

const destroyHeldModelCases = [
  {
    id: 'success_packet_spawn',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 2,
      substate188: 13,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 0xbeef,
    },
    expected: {
      outcome: 'success',
      effects: [
        'db_log',
        'del_item_by_slottypeno',
        'response:DoDestroyHeld',
        'request_save_player_item',
        'nwlog:deleted',
      ],
      response: { opcode: 0x004a, spawnId: 0xbeef },
    },
  },
  {
    id: 'missing_spawn',
    input: {
      sessionSpawnExists: false,
      flags170: 0,
      state184: 0,
      substate188: 0,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: {
      outcome: 'log-spawn-missing',
      effects: ['nwlog:spawn-missing'],
      response: null,
    },
  },
  {
    id: 'flag_0x200',
    input: {
      sessionSpawnExists: true,
      flags170: 0x200,
      state184: 0,
      substate188: 0,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: { outcome: 'return-silent-flag', effects: [], response: null },
  },
  {
    id: 'state_4',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 4,
      substate188: 0,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: { outcome: 'return-silent-state', effects: [], response: null },
  },
  {
    id: 'state_5',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 5,
      substate188: 0,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: { outcome: 'return-silent-state', effects: [], response: null },
  },
  {
    id: 'state_6',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 6,
      substate188: 0,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: { outcome: 'return-silent-state', effects: [], response: null },
  },
  {
    id: 'state2_substate_1',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 2,
      substate188: 1,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: {
      outcome: 'return-silent-state2-substate',
      effects: [],
      response: null,
    },
  },
  {
    id: 'state2_substate_5',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 2,
      substate188: 5,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: {
      outcome: 'return-silent-state2-substate',
      effects: [],
      response: null,
    },
  },
  {
    id: 'state2_substate_9',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 2,
      substate188: 9,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: {
      outcome: 'return-silent-state2-substate',
      effects: [],
      response: null,
    },
  },
  {
    id: 'held_missing',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 0,
      substate188: 0,
      heldLookupHashItem: false,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    },
    expected: { outcome: 'return-silent-held-missing', effects: [], response: null },
  },
  {
    id: 'delete_failed',
    input: {
      sessionSpawnExists: true,
      flags170: 0,
      state184: 0,
      substate188: 0,
      heldLookupHashItem: true,
      deleteReturnsNonzero: false,
      packetSpawnId: 1,
    },
    expected: { outcome: 'return-silent-delete-failed', effects: [], response: null },
  },
];
assertEqual(
  'handler-state-models',
  'destroy_held.state_machine_fixtures',
  destroyHeldModelCases.map((entry) => ({
    id: entry.id,
    result: modelDestroyHeld(entry.input),
  })),
  destroyHeldModelCases.map((entry) => ({
    id: entry.id,
    result: entry.expected,
  })),
);
assertTrue(
  'handler-state-models',
  'destroy_held.state2_substate13_not_in_destroy_reject_list',
  'DoUpDestroyHeld rejects state-2 substates {1,5,9} only; substate 13 is not on this specific guard and reaches later checks',
  [1, 5, 9].every((value) =>
    modelDestroyHeld({
      sessionSpawnExists: true,
      flags170: 0,
      state184: 2,
      substate188: value,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    }).outcome === 'return-silent-state2-substate')
    && modelDestroyHeld({
      sessionSpawnExists: true,
      flags170: 0,
      state184: 2,
      substate188: 13,
      heldLookupHashItem: true,
      deleteReturnsNonzero: true,
      packetSpawnId: 1,
    }).outcome === 'success',
  { rejected: [1, 5, 9], proceeds: [13] },
);

function modelTakeHeld(input) {
  const validation = modelIsValidSlotno(input.slotType, input.slotIndex);
  const normalizedSlotIndex = validation.slotNoAfter;
  if (validation.result !== 1) {
    return {
      outcome: 'log-invalid-slot',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: 'DoUpTakeHeld(): invalid SlotNo(%d) in SlotType(%d)',
      tailSave: false,
      response: null,
    };
  }
  if (!input.sessionSpawnExists || input.spawnTypeMasked !== 2) {
    return {
      outcome: 'log-invalid-spawn',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: 'DoUpTakeHeld() invalid spawn with session key %d',
      tailSave: false,
      response: null,
    };
  }
  if ((input.flags170 & 0x3a80) !== 0) {
    return {
      outcome: 'return-silent-flags',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: null,
      tailSave: false,
      response: null,
    };
  }
  if (input.heldIndex < 0) {
    return {
      outcome: 'return-silent-held-index',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: null,
      tailSave: false,
      response: null,
    };
  }
  if (!input.heldInstanceExists || !input.heldInstanceIdNonzero) {
    return {
      outcome: 'log-null-held-instance',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: '<ITEM>DoUpTakeHeld(): CharID=%lu, helditem not empty but has null iins.',
      tailSave: false,
      response: null,
    };
  }
  if (!input.itembaseExists) {
    return {
      outcome: 'log-null-itembase',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: '<ITEM>DoUpTakeHeld(): CharID=%lu, helditem(itemid %lu) has null itembase',
      tailSave: false,
      response: null,
    };
  }
  const battleSlotMatches = input.casting
    && input.battleActive
    && input.battleTargetSlotType === input.slotType
    && input.battleTargetSlotIndex === normalizedSlotIndex;
  if (input.slotType === 5 && input.casting) {
    if (normalizedSlotIndex <= 4 || battleSlotMatches) {
      return {
        outcome: 'return-silent-casting-type5',
        validation,
        normalizedSlotIndex,
        helper: null,
        log: null,
        tailSave: false,
        response: null,
      };
    }
  }
  if (input.slotType === 6 && input.casting) {
    if (battleSlotMatches || input.heldInstanceType26 === 2) {
      return {
        outcome: 'return-silent-casting-type6',
        validation,
        normalizedSlotIndex,
        helper: null,
        log: null,
        tailSave: false,
        response: null,
      };
    }
  }
  if (input.slotType === 7 && input.casting && battleSlotMatches) {
    return {
      outcome: 'return-silent-casting-type7',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: null,
      tailSave: false,
      response: null,
    };
  }
  const dispatch = Object.freeze({
    2: { helper: 'take_helditem_auto', tailSave: true },
    3: { helper: 'take_helditem_bslot', tailSave: true },
    4: { helper: 'take_helditem_bitem', tailSave: true },
    5: { helper: 'take_helditem_equip', tailSave: true },
    6: { helper: 'take_helditem_cslot', tailSave: true },
    7: { helper: 'take_helditem_citem', tailSave: true },
    8: { helper: 'take_helditem_tslot', tailSave: false },
    9: { helper: 'take_helditem_tslot', tailSave: false },
    13: { helper: 'take_helditem_tslot', tailSave: false },
    14: { helper: 'take_helditem_tslot', tailSave: false },
  });
  const selected = dispatch[input.slotType];
  if (!selected) {
    return {
      outcome: 'log-invalid-type',
      validation,
      normalizedSlotIndex,
      helper: null,
      log: 'DoUpTakeHeld(): invalid slot type %d',
      tailSave: false,
      response: null,
    };
  }
  return {
    outcome: 'dispatch',
    validation,
    normalizedSlotIndex,
    helper: selected.helper,
    log: null,
    tailSave: selected.tailSave,
    response: {
      spawnId: input.packetSpawnId & 0xffff,
      slotType: input.slotType,
      slotIndex: normalizedSlotIndex,
    },
  };
}

const baseTakeHeldInput = {
  sessionSpawnExists: true,
  spawnTypeMasked: 2,
  packetSpawnId: 0x4567,
  flags170: 0,
  slotType: 2,
  slotIndex: 0,
  heldIndex: 0,
  heldInstanceExists: true,
  heldInstanceIdNonzero: true,
  heldInstanceType26: 1,
  itembaseExists: true,
  casting: false,
  battleActive: false,
  battleTargetSlotType: null,
  battleTargetSlotIndex: null,
};
const takeHeldModelCases = [
  {
    id: 'invalid_slot_type10',
    input: { ...baseTakeHeldInput, slotType: 10 },
    expected: {
      outcome: 'log-invalid-slot',
      normalizedSlotIndex: 0,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'invalid_spawn_type',
    input: { ...baseTakeHeldInput, spawnTypeMasked: 4 },
    expected: {
      outcome: 'log-invalid-spawn',
      normalizedSlotIndex: 0,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'flag_mask_0x3a80',
    input: { ...baseTakeHeldInput, flags170: 0x80 },
    expected: {
      outcome: 'return-silent-flags',
      normalizedSlotIndex: 0,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'held_index_minus2',
    input: { ...baseTakeHeldInput, heldIndex: -2 },
    expected: {
      outcome: 'return-silent-held-index',
      normalizedSlotIndex: 0,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'held_instance_null',
    input: { ...baseTakeHeldInput, heldInstanceExists: false },
    expected: {
      outcome: 'log-null-held-instance',
      normalizedSlotIndex: 0,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'itembase_null',
    input: { ...baseTakeHeldInput, itembaseExists: false },
    expected: {
      outcome: 'log-null-itembase',
      normalizedSlotIndex: 0,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'dispatch_type2_auto_save',
    input: baseTakeHeldInput,
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 0,
      helper: 'take_helditem_auto',
      tailSave: true,
    },
  },
  {
    id: 'dispatch_type3_bslot_save',
    input: { ...baseTakeHeldInput, slotType: 3, slotIndex: 11 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 11,
      helper: 'take_helditem_bslot',
      tailSave: true,
    },
  },
  {
    id: 'dispatch_type4_bitem_save',
    input: { ...baseTakeHeldInput, slotType: 4, slotIndex: 119 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 119,
      helper: 'take_helditem_bitem',
      tailSave: true,
    },
  },
  {
    id: 'dispatch_type5_equip_save',
    input: { ...baseTakeHeldInput, slotType: 5, slotIndex: 31 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 31,
      helper: 'take_helditem_equip',
      tailSave: true,
    },
  },
  {
    id: 'dispatch_type6_cslot_response_increment',
    input: { ...baseTakeHeldInput, slotType: 6, slotIndex: 1 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 0,
      helper: 'take_helditem_cslot',
      tailSave: true,
      responseSlotIndex: 1,
    },
  },
  {
    id: 'dispatch_type7_citem_save',
    input: { ...baseTakeHeldInput, slotType: 7, slotIndex: 79 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 79,
      helper: 'take_helditem_citem',
      tailSave: true,
    },
  },
  {
    id: 'dispatch_type8_tslot_no_tail_save',
    input: { ...baseTakeHeldInput, slotType: 8, slotIndex: 7 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 7,
      helper: 'take_helditem_tslot',
      tailSave: false,
    },
  },
  {
    id: 'dispatch_type9_tslot_no_tail_save',
    input: { ...baseTakeHeldInput, slotType: 9, slotIndex: 7 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 7,
      helper: 'take_helditem_tslot',
      tailSave: false,
    },
  },
  {
    id: 'dispatch_type13_tslot_no_tail_save',
    input: { ...baseTakeHeldInput, slotType: 13, slotIndex: 1 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 1,
      helper: 'take_helditem_tslot',
      tailSave: false,
    },
  },
  {
    id: 'dispatch_type14_tslot_no_tail_save',
    input: { ...baseTakeHeldInput, slotType: 14, slotIndex: 7 },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 7,
      helper: 'take_helditem_tslot',
      tailSave: false,
    },
  },
  {
    id: 'casting_type5_index4_exit',
    input: { ...baseTakeHeldInput, slotType: 5, slotIndex: 4, casting: true },
    expected: {
      outcome: 'return-silent-casting-type5',
      normalizedSlotIndex: 4,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'casting_type5_index5_continue',
    input: { ...baseTakeHeldInput, slotType: 5, slotIndex: 5, casting: true },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 5,
      helper: 'take_helditem_equip',
      tailSave: true,
    },
  },
  {
    id: 'casting_type5_battle_match_exit',
    input: {
      ...baseTakeHeldInput,
      slotType: 5,
      slotIndex: 7,
      casting: true,
      battleActive: true,
      battleTargetSlotType: 5,
      battleTargetSlotIndex: 7,
    },
    expected: {
      outcome: 'return-silent-casting-type5',
      normalizedSlotIndex: 7,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'casting_type6_battle_match_exit',
    input: {
      ...baseTakeHeldInput,
      slotType: 6,
      slotIndex: 3,
      casting: true,
      battleActive: true,
      battleTargetSlotType: 6,
      battleTargetSlotIndex: 2,
    },
    expected: {
      outcome: 'return-silent-casting-type6',
      normalizedSlotIndex: 2,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'casting_type6_held_type2_exit',
    input: {
      ...baseTakeHeldInput,
      slotType: 6,
      slotIndex: 3,
      casting: true,
      heldInstanceType26: 2,
    },
    expected: {
      outcome: 'return-silent-casting-type6',
      normalizedSlotIndex: 2,
      helper: null,
      tailSave: false,
    },
  },
  {
    id: 'noncasting_type6_held_type2_continues',
    input: {
      ...baseTakeHeldInput,
      slotType: 6,
      slotIndex: 3,
      casting: false,
      heldInstanceType26: 2,
    },
    expected: {
      outcome: 'dispatch',
      normalizedSlotIndex: 2,
      helper: 'take_helditem_cslot',
      tailSave: true,
    },
  },
  {
    id: 'casting_type7_battle_match_exit',
    input: {
      ...baseTakeHeldInput,
      slotType: 7,
      slotIndex: 9,
      casting: true,
      battleActive: true,
      battleTargetSlotType: 7,
      battleTargetSlotIndex: 9,
    },
    expected: {
      outcome: 'return-silent-casting-type7',
      normalizedSlotIndex: 9,
      helper: null,
      tailSave: false,
    },
  },
];
assertEqual(
  'handler-state-models',
  'take_held.state_machine_fixtures',
  takeHeldModelCases.map((entry) => {
    const result = modelTakeHeld(entry.input);
    const observed = {
      outcome: result.outcome,
      normalizedSlotIndex: result.normalizedSlotIndex,
      helper: result.helper,
      tailSave: result.tailSave,
    };
    if (entry.expected.responseSlotIndex !== undefined) {
      observed.responseSlotIndex = (
        result.normalizedSlotIndex + (entry.input.slotType === 6 ? 1 : 0)
      ) & 0xff;
    }
    return { id: entry.id, observed };
  }),
  takeHeldModelCases.map((entry) => ({
    id: entry.id,
    observed: {
      outcome: entry.expected.outcome,
      normalizedSlotIndex: entry.expected.normalizedSlotIndex,
      helper: entry.expected.helper,
      tailSave: entry.expected.tailSave,
      ...(entry.expected.responseSlotIndex === undefined
        ? {}
        : { responseSlotIndex: entry.expected.responseSlotIndex }),
    },
  })),
);

const validatorTypes = Object.keys(slotValidationRules).map(Number).sort((a, b) => a - b);
const dispatchedTypes = [2, 3, 4, 5, 6, 7, 8, 9, 13, 14];
assertEqual(
  'handler-state-models',
  'take_held.validator_and_dispatch_coverage',
  {
    validatedTypes: validatorTypes,
    dispatchedTypes,
    validatedButUndispatched: validatorTypes.filter(
      (slotType) => !dispatchedTypes.includes(slotType),
    ),
  },
  {
    validatedTypes: [2, 3, 4, 5, 6, 7, 8, 9, 13, 14],
    dispatchedTypes: [2, 3, 4, 5, 6, 7, 8, 9, 13, 14],
    validatedButUndispatched: [],
  },
);

function modelShortcutUpdate(fixture, input) {
  const before = {
    mainId: fixture.readMainId(),
    text: fixture.readText(),
    itemInstanceId: fixture.readItemInstanceId(),
  };
  if (!input.sessionExists) {
    return { outcome: 'log-session-missing', mutated: false, saved: false };
  }
  if (!input.spawnExists) {
    return { outcome: 'log-spawn-missing', mutated: false, saved: false };
  }
  if (input.macroId > 99) {
    return { outcome: 'log-macro-invalid', mutated: false, saved: false };
  }
  const oldMainId = fixture.readMainId();
  fixture.writeMainId(input.packetMainId);
  fixture.writeText(input.packetText);
  return {
    outcome: 'success',
    mutated: true,
    saved: true,
    before,
    response: {
      spawnId: input.packetSpawnId,
      macroId: input.macroId,
      previousMainId: oldMainId,
      packetMainId: input.packetMainId,
      textSource: input.packetText,
    },
    effects: [
      'write B+0x08 mainId',
      'strncpy B+0x0a 128 bytes',
      'send_change_shortcutlist',
      'request_save_player_shortcut',
    ],
  };
}

const shortcutStateFixture = createShortcutFixture(5, 0x3d);
shortcutStateFixture.writeMainId(0x1111);
shortcutStateFixture.writeText(Buffer.from('old\0', 'utf8'));
const shortcutStateUpdate = modelShortcutUpdate(shortcutStateFixture, {
  sessionExists: true,
  spawnExists: true,
  macroId: 5,
  packetSpawnId: 0x4567,
  packetMainId: 0x2222,
  packetText: Buffer.from('new-shortcut\0tail', 'utf8'),
});
assertTrue(
  'handler-state-models',
  'shortcut.success_mutation_and_response_args',
  'DoUpPlayerShortcut captures B+8, writes packet main ID and strncpy text, then sends previousMainId/packetMainId/text and saves',
  shortcutStateUpdate.outcome === 'success'
    && shortcutStateUpdate.before.mainId === 0x1111
    && shortcutStateFixture.readMainId() === 0x2222
    && shortcutStateFixture.readText().subarray(0, 12).toString('utf8')
      === 'new-shortcut'
    && shortcutStateFixture.readText()[12] === 0
    && shortcutStateFixture.readText().subarray(13).every((byte) => byte === 0)
    && shortcutStateUpdate.response.previousMainId === 0x1111
    && shortcutStateUpdate.response.packetMainId === 0x2222
    && shortcutStateUpdate.saved === true,
  {
    before: shortcutStateUpdate.before.mainId,
    after: shortcutStateFixture.readMainId(),
    response: shortcutStateUpdate.response,
    effects: shortcutStateUpdate.effects,
  },
);

for (const [id, override, expectedOutcome] of [
  ['session_missing', { sessionExists: false }, 'log-session-missing'],
  ['spawn_missing', { sessionExists: true, spawnExists: false }, 'log-spawn-missing'],
  ['macro_100', { sessionExists: true, spawnExists: true, macroId: 100 }, 'log-macro-invalid'],
]) {
  const fixture = createShortcutFixture(5, 0x2b);
  fixture.writeMainId(0x1234);
  const before = fixture.bytes.toString('hex');
  const result = modelShortcutUpdate(fixture, {
    sessionExists: true,
    spawnExists: true,
    macroId: 5,
    packetSpawnId: 1,
    packetMainId: 2,
    packetText: Buffer.from('ignored\0'),
    ...override,
  });
  assertTrue(
    'handler-state-models',
    `shortcut.guard.${id}`,
    `0x8033 guard ${id} logs and returns before mutation/save`,
    result.outcome === expectedOutcome
      && result.mutated === false
      && result.saved === false
      && fixture.bytes.toString('hex') === before,
    { outcome: result.outcome, unchanged: fixture.bytes.toString('hex') === before },
  );
}

function modelShortcutItemUpdate(fixture, input) {
  if (!input.sessionExists) {
    return { outcome: 'log-session-missing', mutated: false, sent: false, saved: false };
  }
  if (!input.spawnExists) {
    return { outcome: 'log-spawn-missing', mutated: false, sent: false, saved: false };
  }
  if (input.macroId > 99) {
    return { outcome: 'log-macro-invalid', mutated: false, sent: false, saved: false };
  }
  const before = {
    mainId: fixture.readMainId(),
    textHex: fixture.readText().toString('hex'),
    itemInstanceId: fixture.readItemInstanceId(),
    itemType: fixture.readItemType(),
    itemIndex: fixture.readItemIndex(),
  };
  const oldMainId = fixture.readMainId();
  fixture.writeMainId(input.packetWire12);
  fixture.writeItemType(input.packetWire14);
  fixture.writeItemIndex(input.packetWire15);
  fixture.zeroText();
  const afterPrestore = {
    mainId: fixture.readMainId(),
    textHex: fixture.readText().toString('hex'),
    itemInstanceId: fixture.readItemInstanceId(),
    itemType: fixture.readItemType(),
    itemIndex: fixture.readItemIndex(),
  };
  if (input.heldIndex < 0) {
    return {
      outcome: 'partial-mutation-on-negative-held-lookup',
      mutated: true,
      sent: false,
      saved: false,
      oldMainId,
      before,
      afterPrestore,
      heldIndexResult: input.heldIndex,
    };
  }
  if (input.heldInstance === null) {
    return {
      outcome: 'unchecked-null-iteminstance-dereference',
      mutated: true,
      sent: false,
      saved: false,
      oldMainId,
      before,
      afterPrestore,
    };
  }
  fixture.writeItemInstanceId(input.heldInstance.instanceId);
  const boundMacroIndex = (input.macroId + 1) & 0xffff;
  const response = {
    spawnId: input.packetSpawnId,
    macroId: input.macroId,
    previousMainId: oldMainId,
    packetWire12: input.packetWire12,
    itemInstanceId: input.heldInstance.instanceId,
    slotType: input.packetWire14,
    slotIndex: input.packetWire15,
  };
  return {
    outcome: 'success',
    mutated: true,
    sent: true,
    saved: true,
    oldMainId,
    before,
    afterPrestore,
    effect: {
      shortcutItemInstanceId: fixture.readItemInstanceId(),
      heldInstanceBoundMacroIndex: boundMacroIndex,
      slotTypeByte90: fixture.readItemType(),
      slotIndexByte91: fixture.readItemIndex(),
    },
    response,
  };
}

const shortcutItemPartialFixture = createShortcutFixture(5, 0x5c);
shortcutItemPartialFixture.writeMainId(0x1122);
shortcutItemPartialFixture.writeItemInstanceId(0x3344_5566);
shortcutItemPartialFixture.writeItemType(0x77);
shortcutItemPartialFixture.writeItemIndex(0x88);
const shortcutItemPartialResult = modelShortcutItemUpdate(shortcutItemPartialFixture, {
  sessionExists: true,
  spawnExists: true,
  macroId: 5,
  packetSpawnId: 0x4567,
  packetWire12: 0xfffe,
  packetWire14: 0x12,
  packetWire15: 0x34,
  heldIndex: -2,
  heldInstance: null,
});
assertTrue(
  'handler-state-models',
  'shortcut_item.negative_lookup_partial_mutation',
  '0x8384 writes mainId/byte90/byte91 and zeroes 128-byte text before get_items_idx; held lookup -2 returns with partial mutation and no send/save',
  shortcutItemPartialResult.outcome === 'partial-mutation-on-negative-held-lookup'
    && shortcutItemPartialResult.heldIndexResult === -2
    && shortcutItemPartialResult.before.mainId === 0x1122
    && shortcutItemPartialResult.afterPrestore.mainId === 0xfffe
    && shortcutItemPartialResult.afterPrestore.itemInstanceId === 0x3344_5566
    && shortcutItemPartialResult.afterPrestore.itemType === 0x12
    && shortcutItemPartialResult.afterPrestore.itemIndex === 0x34
    && shortcutItemPartialResult.afterPrestore.textHex
      === Buffer.alloc(128).toString('hex')
    && shortcutItemPartialResult.sent === false
    && shortcutItemPartialResult.saved === false,
  {
    outcome: shortcutItemPartialResult.outcome,
    before: shortcutItemPartialResult.before,
    afterPrestore: shortcutItemPartialResult.afterPrestore,
    sent: shortcutItemPartialResult.sent,
    saved: shortcutItemPartialResult.saved,
  },
);

const shortcutItemSuccessFixture = createShortcutFixture(7, 0x6e);
shortcutItemSuccessFixture.writeMainId(0x1122);
shortcutItemSuccessFixture.writeItemInstanceId(0x0102_0304);
const shortcutItemSuccessResult = modelShortcutItemUpdate(shortcutItemSuccessFixture, {
  sessionExists: true,
  spawnExists: true,
  macroId: 7,
  packetSpawnId: 0x4567,
  packetWire12: 0xfffe,
  packetWire14: 0x56,
  packetWire15: 0x78,
  heldIndex: 0,
  heldInstance: { instanceId: 0x89ab_cdef },
});
assertTrue(
  'handler-state-models',
  'shortcut_item.success_item_instance_and_binding',
  'After positive held lookup 0x8384 writes iins+8 to B+0x8c, sets bound macro index macro+1, sends, logs, and saves',
  shortcutItemSuccessResult.outcome === 'success'
    && shortcutItemSuccessResult.oldMainId === 0x1122
    && shortcutItemSuccessResult.effect.shortcutItemInstanceId === 0x89ab_cdef
    && shortcutItemSuccessResult.effect.heldInstanceBoundMacroIndex === 8
    && shortcutItemSuccessResult.effect.slotTypeByte90 === 0x56
    && shortcutItemSuccessResult.effect.slotIndexByte91 === 0x78
    && shortcutItemSuccessResult.response.previousMainId === 0x1122
    && shortcutItemSuccessResult.response.packetWire12 === 0xfffe
    && shortcutItemSuccessResult.response.itemInstanceId === 0x89ab_cdef
    && shortcutItemSuccessResult.sent === true
    && shortcutItemSuccessResult.saved === true,
  {
    outcome: shortcutItemSuccessResult.outcome,
    effect: shortcutItemSuccessResult.effect,
    response: shortcutItemSuccessResult.response,
    sent: shortcutItemSuccessResult.sent,
    saved: shortcutItemSuccessResult.saved,
  },
);

const shortcutItemNullFixture = createShortcutFixture(3, 0x7f);
shortcutItemNullFixture.writeMainId(0x9001);
const shortcutItemNullResult = modelShortcutItemUpdate(shortcutItemNullFixture, {
  sessionExists: true,
  spawnExists: true,
  macroId: 3,
  packetSpawnId: 1,
  packetWire12: 0xfffe,
  packetWire14: 0x01,
  packetWire15: 0x02,
  heldIndex: 1,
  heldInstance: null,
});
assertEqual(
  'handler-state-models',
  'shortcut_item.unchecked_null_iteminstance_deref',
  {
    outcome: shortcutItemNullResult.outcome,
    guardBetweenLookupAndDeref: false,
    sent: shortcutItemNullResult.sent,
    saved: shortcutItemNullResult.saved,
  },
  {
    outcome: 'unchecked-null-iteminstance-dereference',
    guardBetweenLookupAndDeref: false,
    sent: false,
    saved: false,
  },
);
const shortcutItemNullDerefWindow = decodeServerSpan(
  'shortcut_item.null_deref.window',
  0x0808_43e2,
  9,
);
assertEqual(
  'handler-state-models',
  'shortcut_item.unchecked_null_iteminstance_deref_instructions',
  shortcutItemNullDerefWindow.instructions.map(instructionEvidence),
  [
    {
      address: '0x080843e2',
      bytes: '8b45ec',
      mnemonic: 'mov-load',
      target: null,
      immediate: null,
      controlFlow: null,
      memoryAccess: {
        mode: 'read',
        width: 4,
        baseReg: 5,
        indexReg: null,
        scale: 1,
        displacement: -20,
        absolute: false,
      },
    },
    {
      address: '0x080843e5',
      bytes: '8b4008',
      mnemonic: 'mov-load',
      target: null,
      immediate: null,
      controlFlow: null,
      memoryAccess: {
        mode: 'read',
        width: 4,
        baseReg: 0,
        indexReg: null,
        scale: 1,
        displacement: 8,
        absolute: false,
      },
    },
    {
      address: '0x080843e8',
      bytes: '890411',
      mnemonic: 'mov-store',
      target: null,
      immediate: null,
      controlFlow: null,
      memoryAccess: {
        mode: 'write',
        width: 4,
        baseReg: 1,
        indexReg: 2,
        scale: 1,
        displacement: 0,
        absolute: false,
      },
    },
  ],
);
addAssertion(
  'handler-state-models',
  'shortcut_item.no_guard_between_lookup_and_deref',
  'From positive held lookup return through item instance load and shortcut slot store, the instruction window contains no conditional or unconditional branch',
  shortcutItemNullDerefWindow.instructions.every(
    (instruction) => instruction.controlFlow === null,
  )
    && shortcutItemNullDerefWindow.instructions.length === 3,
  {
    start: '0x080843e2',
    end: '0x080843e8',
    instructions: shortcutItemNullDerefWindow.instructions.map(
      instructionEvidence,
    ),
  },
);

function modelDeleteShortcut(fixture, input) {
  if (!input.sessionExists) {
    return { outcome: 'log-session-missing', response: null, saved: false };
  }
  if (!input.spawnExists) {
    return { outcome: 'log-spawn-missing', response: null, saved: false };
  }
  if (input.macroId > 99) {
    return { outcome: 'log-macro-invalid', response: null, saved: false };
  }
  if (!input.playerExists) {
    return { outcome: 'return-silent-player-missing', response: null, saved: false };
  }
  const oldMainId = fixture.readMainId();
  const logged = [];
  let heldBindingCleared = false;
  if (input.itemLookup === null) {
    logged.push('nwlog:shortcut-item-missing');
  } else {
    if (input.itemLookup.instanceId !== fixture.readItemInstanceId()) {
      logged.push('nwlog:shortcut-item-instance-mismatch');
    }
    input.itemLookup.boundMacroIndex = 0;
    heldBindingCleared = true;
  }
  fixture.writeMainId(0);
  fixture.writeItemInstanceId(0);
  fixture.writeItemType(0);
  fixture.writeItemIndex(0);
  fixture.zeroText();
  return {
    outcome: 'cleared-and-sent',
    logged,
    heldBindingCleared,
    response: {
      spawnId: input.packetSpawnId,
      macroId: input.macroId,
      previousMainId: oldMainId,
      field14: 0,
      textSource: null,
    },
    saved: true,
    state: {
      mainId: fixture.readMainId(),
      textHex: fixture.readText().toString('hex'),
      itemInstanceId: fixture.readItemInstanceId(),
      itemType: fixture.readItemType(),
      itemIndex: fixture.readItemIndex(),
    },
  };
}

const deleteShortcutCases = [
  {
    id: 'matched_item',
    lookup: { instanceId: 0x3344_5566, boundMacroIndex: 6 },
    expectedLogged: [],
    expectedHeldBindingCleared: true,
  },
  {
    id: 'mismatched_item',
    lookup: { instanceId: 0xdead_beef, boundMacroIndex: 6 },
    expectedLogged: ['nwlog:shortcut-item-instance-mismatch'],
    expectedHeldBindingCleared: true,
  },
  {
    id: 'missing_item',
    lookup: null,
    expectedLogged: ['nwlog:shortcut-item-missing'],
    expectedHeldBindingCleared: false,
  },
];
const deleteShortcutObserved = deleteShortcutCases.map((entry) => {
  const fixture = createShortcutFixture(4, 0x4e);
  fixture.writeMainId(0x1111);
  fixture.writeItemInstanceId(0x3344_5566);
  fixture.writeItemType(0x05);
  fixture.writeItemIndex(0x06);
  const inputLookup = entry.lookup === null ? null : { ...entry.lookup };
  const result = modelDeleteShortcut(fixture, {
    sessionExists: true,
    spawnExists: true,
    playerExists: true,
    macroId: 4,
    packetSpawnId: 0x4567,
    itemLookup: inputLookup,
  });
  return {
    id: entry.id,
    outcome: result.outcome,
    logged: result.logged,
    heldBindingCleared: result.heldBindingCleared,
    lookupBoundMacroAfter: inputLookup?.boundMacroIndex ?? null,
    response: result.response,
    saved: result.saved,
    state: result.state,
  };
});
assertEqual(
  'handler-state-models',
  'delete_shortcut.match_mismatch_missing_matrix',
  deleteShortcutObserved,
  deleteShortcutCases.map((entry) => ({
    id: entry.id,
    outcome: 'cleared-and-sent',
    logged: entry.expectedLogged,
    heldBindingCleared: entry.expectedHeldBindingCleared,
    lookupBoundMacroAfter: entry.lookup === null ? null : 0,
    response: {
      spawnId: 0x4567,
      macroId: 4,
      previousMainId: 0x1111,
      field14: 0,
      textSource: null,
    },
    saved: true,
    state: {
      mainId: 0,
      textHex: Buffer.alloc(128).toString('hex'),
      itemInstanceId: 0,
      itemType: 0,
      itemIndex: 0,
    },
  })),
);

const deleteNullTextResponse = buildShortcutPayloadModel({
  spawnId: 0x4567,
  field10: 4,
  field12: 0x1111,
  field14: 0,
  textSource: null,
  residueSeed: 0x71,
});
assertTrue(
  'handler-state-models',
  'delete_shortcut.response_uses_null_text_residue_path',
  'DeleteShortcut calls send_change_shortcutlist with a null text pointer, so the 128-byte response tail follows the null-text stack-residue path',
  deleteNullTextResponse.wireDraft.subarray(16, 144)
    .equals(residueBytes(144, 0x71).subarray(16, 144))
    && deleteNullTextResponse.wireDraft.readUInt16LE(12) === 0x1111
    && deleteNullTextResponse.wireDraft.readUInt16LE(14) === 0,
  {
    fieldHeadHex: hexBytes(deleteNullTextResponse.wireDraft.subarray(8, 32)),
    residueHeadHex: hexBytes(
      deleteNullTextResponse.wireDraft.subarray(16, 32),
    ),
  },
);

const stateRawAnchors = [
  [
    'shortcut_item.prestore_main_type_index_before_lookup',
    0x0808_4322,
    '8b450c8a400e88440a108b4de88b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d9050ba00008b450c8a400f88440a1183ec046880',
  ],
  [
    'shortcut_item.lookup_and_unchecked_iteminstance_deref',
    0x0808_4390,
    'e83716090083c41089c08945f0837df0007905e9c700000083ec08ff75f0ff75e8e8921a090083c41089c08945ec8b5de88b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d8850ba00008d430c89c28b45ec8b40088904118b55ec8b450c668b40',
  ],
  [
    'shortcut_item.iins_bound_macro_store',
    0x0808_43f4,
    '0a406689421483ec048b450c0fb6400f508b',
  ],
  [
    'delete_shortcut.item_mismatch_log_and_binding_clear',
    0x0808_3f24,
    '45ec837dec00743c8b45ec8b55e88b40083b8284000000741f83ec048b45e8ffb0840000008b45ecff700868a0b81408e8b30cfeff83c4108b45ec66c740',
  ],
  [
    'delete_shortcut.missing_item_log',
    0x0808_3f68,
    '8b45e80fb68089000000508b45e80fb68088000000508b45e8ffb0840000006820b91408e87b0cfeff83c4108b4d',
  ],
  [
    'delete_shortcut.clear_shortcut_fields',
    0x0808_3fe0,
    '8b4df48b450c0fb7500a89d0c1e00301d0c1e00229d0c1e0028d9050ba00008d410c89c0c70402000000008b4df48b450c',
  ],
  [
    'send_change_shortcutlist_item.store_through_21',
    0x0807_3929,
    '8b4508668b00668945d08b450c668945d28b4510668945d48b4514668945d68b45188945d88a45f78845dc8a45f68845dd83ec088d45c8508b45c4ff30e841fcff',
  ],
];
for (const [role, address, expectedHex] of stateRawAnchors) {
  assertRawBytes(
    'handler-state-anchors',
    `state.raw.${role}`,
    address,
    expectedHex,
  );
}

const stateDecodedAnchors = [
  {
    id: 'destroy.db_log_call',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_d9e6,
    expected: { controlFlow: 'call', target: 0x0811_9a9c, bytes: 'e8b1c00400' },
  },
  {
    id: 'destroy.delete_call',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_d9f8,
    expected: { controlFlow: 'call', target: 0x0811_65ec, bytes: 'e8ef8b0400' },
  },
  {
    id: 'destroy.response_call',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_da25,
    expected: { controlFlow: 'call', target: 0x080d_00a8, bytes: 'e87e260000' },
  },
  {
    id: 'destroy.save_call',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_da33,
    expected: { controlFlow: 'call', target: 0x0807_d4d0, bytes: 'e898fafaff' },
  },
  {
    id: 'destroy.success_log_call',
    functionId: 'DoUpDestroyHeld',
    address: 0x080c_da4b,
    expected: { controlFlow: 'call', target: 0x0806_4c0c, bytes: 'e8bc71f9ff' },
  },
  {
    id: 'take.auto_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dcf7,
    expected: { controlFlow: 'call', target: 0x080c_df94 },
  },
  {
    id: 'take.auto_tail_save',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dd05,
    expected: { controlFlow: 'call', target: 0x0807_d4d0 },
  },
  {
    id: 'take.equip_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dd8e,
    expected: { controlFlow: 'call', target: 0x080c_e1b8 },
  },
  {
    id: 'take.equip_tail_save',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dd9c,
    expected: { controlFlow: 'call', target: 0x0807_d4d0 },
  },
  {
    id: 'take.cslot_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_de2a,
    expected: { controlFlow: 'call', target: 0x080c_e48c },
  },
  {
    id: 'take.cslot_tail_save',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_de38,
    expected: { controlFlow: 'call', target: 0x0807_d4d0 },
  },
  {
    id: 'take.citem_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_deb2,
    expected: { controlFlow: 'call', target: 0x080c_e6ac },
  },
  {
    id: 'take.citem_tail_save',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dec0,
    expected: { controlFlow: 'call', target: 0x0807_d4d0 },
  },
  {
    id: 'take.bslot_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_dee7,
    expected: { controlFlow: 'call', target: 0x080f_6cdc },
  },
  {
    id: 'take.bslot_tail_save',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_def5,
    expected: { controlFlow: 'call', target: 0x0807_d4d0 },
  },
  {
    id: 'take.bitem_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_df1b,
    expected: { controlFlow: 'call', target: 0x080f_797c },
  },
  {
    id: 'take.bitem_tail_save',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_df29,
    expected: { controlFlow: 'call', target: 0x0807_d4d0 },
  },
  {
    id: 'take.tslot_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_df8a,
    expected: { controlFlow: 'call', target: 0x080c_ea0c },
  },
  {
    id: 'take.invalid_type_log_call',
    functionId: 'DoUpTakeHeld',
    address: 0x080c_df68,
    expected: { controlFlow: 'call', target: 0x0806_4c0c },
  },
  {
    id: 'shortcut.send_call',
    functionId: 'DoUpPlayerShortcut',
    address: 0x0808_41f7,
    expected: { controlFlow: 'call', target: 0x0807_3848 },
  },
  {
    id: 'shortcut_item.held_lookup_call',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_4390,
    expected: { controlFlow: 'call', target: 0x0811_59cc },
  },
  {
    id: 'shortcut_item.get_itemins_call',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_43b1,
    expected: { controlFlow: 'call', target: 0x0811_5e48 },
  },
  {
    id: 'shortcut_item.send_call',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_442b,
    expected: { controlFlow: 'call', target: 0x0807_38f0 },
  },
  {
    id: 'shortcut_item.log_call',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_4459,
    expected: { controlFlow: 'call', target: 0x0806_4c0c },
  },
  {
    id: 'shortcut_item.save_call',
    functionId: 'DoUpPlayerShortcutItem',
    address: 0x0808_4467,
    expected: { controlFlow: 'call', target: 0x0807_d510 },
  },
  {
    id: 'delete.item_lookup_call',
    functionId: 'DoUpDeletePlayerShortcut',
    address: 0x0808_3f19,
    expected: { controlFlow: 'call', target: 0x0811_5e80 },
  },
  {
    id: 'delete.send_call',
    functionId: 'DoUpDeletePlayerShortcut',
    address: 0x0808_4099,
    expected: { controlFlow: 'call', target: 0x0807_3848 },
  },
  {
    id: 'delete.save_call',
    functionId: 'DoUpDeletePlayerShortcut',
    address: 0x0808_40a7,
    expected: { controlFlow: 'call', target: 0x0807_d510 },
  },
  {
    id: 'trade.reject_send_call',
    functionId: 'take_helditem_tslot',
    address: 0x080c_eb25,
    expected: { controlFlow: 'call', target: 0x080c_edec },
  },
  {
    id: 'trade.first_fix_call',
    functionId: 'take_helditem_tslot',
    address: 0x080c_eb62,
    expected: { controlFlow: 'call', target: 0x080e_f608 },
  },
  {
    id: 'trade.second_fix_call',
    functionId: 'take_helditem_tslot',
    address: 0x080c_eb7c,
    expected: { controlFlow: 'call', target: 0x080e_f608 },
  },
  {
    id: 'trade.popup_call',
    functionId: 'take_helditem_tslot',
    address: 0x080c_ebac,
    expected: { controlFlow: 'call', target: 0x0807_4134 },
  },
  {
    id: 'trade.enchant_preview_call',
    functionId: 'take_helditem_tslot',
    address: 0x080c_edc3,
    expected: { controlFlow: 'call', target: 0x0809_9a98 },
  },
  {
    id: 'trade.add_trade_item_call',
    functionId: 'take_helditem_tslot',
    address: 0x080c_ede2,
    expected: { controlFlow: 'call', target: 0x080f_1554 },
  },
];
for (const spec of stateDecodedAnchors) {
  assertDecodedServerInstruction(
    'handler-state-anchors',
    `state.decoded.${spec.id}`,
    spec.functionId,
    spec.address,
    spec.expected,
    `${spec.functionId} at ${hex(spec.address)} matches its pinned state-machine call edge`,
  );
}

const takeHeldTailSaveAddresses = serverFunctionEvidenceById.DoUpTakeHeld.directCalls
  .filter((call) => call.target === '0x0807d4d0')
  .map((call) => call.site);
assertEqual(
  'handler-state-anchors',
  'take_held.exact_tail_save_sites',
  takeHeldTailSaveAddresses,
  [
    '0x080cdd05',
    '0x080cdd9c',
    '0x080cde38',
    '0x080cdec0',
    '0x080cdef5',
    '0x080cdf29',
  ],
);
assertEqual(
  'handler-state-anchors',
  'destroy_held.effect_order_call_sites',
  serverFunctionEvidenceById.DoUpDestroyHeld.directCalls
    .filter((call) =>
      [
        '0x08119a9c',
        '0x081165ec',
        '0x080d00a8',
        '0x0807d4d0',
        '0x08064c0c',
      ].includes(call.target))
    .map((call) => ({ site: call.site, target: call.target })),
  [
    { site: '0x080cd918', target: '0x08064c0c' },
    { site: '0x080cd9e6', target: '0x08119a9c' },
    { site: '0x080cd9f8', target: '0x081165ec' },
    { site: '0x080cda25', target: '0x080d00a8' },
    { site: '0x080cda33', target: '0x0807d4d0' },
    { site: '0x080cda4b', target: '0x08064c0c' },
  ],
);

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  networkAccess: false,
  guiOrVmInvocation: false,
  syntheticExecution: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读分析 canonical client PE、zoned ELF 与既有冻结 JSON 依赖，并运行脚本内确定性纯函数/字节模型；未抓包、未连接原服务、未登录/写库/启停服务、未调用 GUI/VM、未修改产品代码、共享路线图/记分卡/CSV/Issue/Projects 或 Git。',
};

const findings = [
  {
    id: 'E118-F01',
    grade: 'A',
    statement:
      '五个高频客户端入口与 zoned handler 一一锚定：0x802f→DoUpDestroyHeld(0x080cd8e4)、0x8030→DoUpTakeHeld(0x080cdb8c)、0x8033→DoUpPlayerShortcut(0x080840b4)、0x8384→DoUpPlayerShortcutItem(0x08084210)、0x8108→DoUpDeletePlayerShortcut(0x08083e30)。',
    boundary: '入口与函数体为静态字节/调用边证据，不构成在线路由可达性或并发结论。',
  },
  {
    id: 'E118-F02',
    grade: 'A',
    statement:
      'zoned 下行的 532 B 队列记录槽位已闭合：recordBase=0x083fd6cc、stride=0x214，index0=0x083fd6cc、index1=0x083fd8e0；记录 +0 为 caller/context，wire 从 +4 开始，+4..+7 为 magic/declaredLength、+8..+11 为 opcode/timecode；E86 最大 512 B service record 仍留 20 B 余量。',
    boundary: '队列生产者/消费者并发与队列满/回绕运行态未采样。',
  },
  {
    id: 'E118-F03',
    grade: 'A',
    statement:
      '客户端 builder 契约修正并锁定：0x802f/0x8030/0x8033(fixed+array)/0x8384/0x8108 的 10/12/142/142/16/12 B wire framing 与 call sites 全部匹配；0x8030 完整函数为 0x71 B 且以 ret 8（c2 08 00）结束，其余 span 在尾部 0x90 nop 对齐后仍以对应 ret 8/ret 结束；0x8033 array 通过 IAT 0x0066e2d0 调 strncpy 填充 128 B，0x8384 把 low16(arg2) 写到 wire+14..+15 并固定 wire+12=0xfffe。',
    boundary: '未验证客户端 timer-null 分支实际可达性及下游 UI 对残留字节的容忍度。',
  },
  {
    id: 'E118-F04',
    grade: 'A',
    statement:
      '五个下行构造器的 opcode、长度与 header/data-copy/commit 字节锚点全部匹配：DoDestroyHeld(0x004a,10/6/2)、DoTakeHeld(0x004b,14/10/6)、DoTakeHeldBank(0x00a0,58/54/50)、DoChangeShortcut(0x008d,144/140/136)、DoChangeShortcutItem(0x018b,24/20/16)，并均以 E86 长度域与 caller 锚点交叉校验。',
    boundary: '下行客户端消费与乱序/截断容错未采样。',
  },
  {
    id: 'E118-F05',
    grade: 'A',
    statement:
      'is_valid_slotno 边界矩阵已锁定：type2≤255、type3≤11、type4≤119、type5≤31、type6≤8 且非零输入原地减一、type7≤79、type8/9/14≤7、type13≤1；未知 type 返回 -1。所有上限与 type6 减一窗口均有原始指令字节锚点。',
    boundary: '上层 helper 对 type6 归一化后索引的保存/响应语义只在静态模型中闭合。',
  },
  {
    id: 'E118-F06',
    grade: 'A',
    statement:
      'DoUpDestroyHeld 的门控与副作用顺序为：session spawn 查找→flags+0x170 bit0x200 拒绝→state+0x184∈{4,5,6} 或 state2/substate∈{1,5,9} 静默返回→held hash item/delete 检查→db_log→del_item_by_slottypeno→DoDestroyHeld 响应→request_save_player_item→nwlog；响应 spawnId 取自 packet wire+8，而非 session spawn。',
    boundary: 'state2/substate13 仅证明未命中这条局部拒绝表，不代表全链成功；DB 失败补偿与 packet/session 差异的实际安全影响未宣称。',
  },
  {
    id: 'E118-F07',
    grade: 'A',
    statement:
      'DoUpTakeHeld 先做 slot 校验与 session/spawn 门（masked type=2、flags+0x170 & 0x3a80=0），再按 held/iins/itembase 与施法/战斗目标门分派：type2 auto、type3 bslot、type4 bitem、type5 equip、type6 cslot、type7 citem 由 handler 尾部保存；type8/9/13/14 进 tslot 且 handler 无共同尾部保存。六个尾部 save 站点精确为 0x080cdd05/dd9c/de38/dec0/def5/df29。',
    boundary: '重量 helper、交易/附魔 helper 内部与各 DB 保存成功/失败结果保持残余。',
  },
  {
    id: 'E118-F08',
    grade: 'A',
    statement:
      'take_helditem 结果矩阵与响应编码已闭合：目标空→result=-1/marker=slotType；同物品可堆叠且合计≤99→返回合计（可 99）；超过 99→result=0/marker=0x4a；占用不同物品→swap result=-2/marker=slotType。send_TakeHeld 对 type6 将归一化 slotNo 加一并写回响应，故原始索引 0 与 1 均归一化为 0、响应索引均编码为 1。',
    boundary: '交换/合并的具体容器与重量副作用及持久化失败域未运行态验证。',
  },
  {
    id: 'E118-F09',
    grade: 'A',
    statement:
      'take_helditem_tslot 的交易门为位或语义：任一方 +0x95==3 时发 marker 0x34/slotIndex0/result0 的固定 TakeHeld 响应；任一方 +0x95==2 时双方状态置 1，连续两次 send_FixTrade、发送 popup（payloadRef=4 并置后续标志），尾端再走 process_enchant_preview_rate 与 send_AddTradeItem。type8/13/14 的 tslot mode 门分别为 (state,substate)=(2,5)/(2,9)/(2,13)，type9 为交易分支。',
    boundary: 'FixTrade/AddTradeItem/附魔预览内部及在线状态竞争未闭合。',
  },
  {
    id: 'E118-F10',
    grade: 'A',
    statement:
      '快捷栏布局候选由 itemId=B+0x80（与 128 B text 重叠 4 B）修正为 B+0x8c：B=player+macroId*0x8c+0xb9d0，mainId=B+0x08、text=B+0x0a..+0x89、itemId=B+0x8c..+0x8f、itemType=B+0x90、itemIndex=B+0x91；text 无重叠，且 itemId 起点等于下一 macro 基址。',
    boundary: '尾字段与下一 macro 基址的跨槽别名、序列化/边界保存语义仍为显式残余。',
  },
  {
    id: 'E118-F11',
    grade: 'A',
    statement:
      'DoUpPlayerShortcutItem(0x8384) 在 held lookup 前即写 mainId=B+0x08、itemType=B+0x90、itemIndex=B+0x91 并清零 128 B text；负 held 索引（如 -2）直接退出，留下部分变更且不发送/不保存。正查找到 iins 后无分支直接读 [iins+8] 并写入 B+0x8c，随后把 held iins 的绑定 macro index 设为 macro+1，再发送、记录日志并保存。',
    boundary: '0xfffe 标记语义、部分变更可观察后果与 null-iins 解引用仅作静态事实，不宣称可利用性或运行态崩溃。',
  },
  {
    id: 'E118-F12',
    grade: 'A/B',
    statement:
      'DoUpDeletePlayerShortcut 在 item lookup 缺失或不匹配时仍清零快捷栏主/item 字段与 text，并在 lookup 非空时把 held binding 置 0；响应调用 send_change_shortcutlist 时 text 指针为空，因此 128 B 尾段落入 null-text stack-residue 路径。DoChangeShortcut/Item 与 TakeHeldBank 的未写尾部同样由确定性字节模型钉住。',
    boundary: '客户端如何消费 null-text 残留及尾部残留、以及 DB/并发结果仍未运行态闭环。',
  },
];

const residuals = [
  [
    'E118-R01',
    'A/B',
    '客户端 timer-null 分支可达性与未写栈残留（timecode +6..+7、0x8033 fixed 128 B、0x8384 高位截断）',
    '静态 builder 只锚定 wire 写入；需在原客户端或等价二进制回放中确认 timer-null 可达性、栈初值与实际发送/消费容错。',
  ],
  [
    'E118-R02',
    'A/B',
    '0x8384 固定 wire+12=0xfffe 标记的服务端校验/业务含义',
    '客户端 0x8384 固定写 0xfffe，服务端 handler 对该字段的完整接受/拒绝域未闭合；需抓包覆盖合法与异常 marker 并核对服务端日志/DB 结果。',
  ],
  [
    'E118-R03',
    'A',
    '0x8384 负 held 查找的部分变更与正查找后的未判空 iins 解引用',
    '静态模型已固定写入顺序与无分支窗口；需隔离故障注入确认部分变更是否可观察、null iins 是否可达及进程级后果，不作漏洞可利用性判断。',
  ],
  [
    'E118-R04',
    'A/B',
    '快捷栏 itemId/type/index 位于 B+0x8c..+0x91 与下一 macro 基址的别名及宏 99 边界',
    '需核对 canonical 结构体定义、全量序列化/反序列化和内存分配边界，确认尾字段是否被相邻 macro 或越界路径读写。',
  ],
  [
    'E118-R05',
    'A/B',
    'packet SpawnId 与 session spawn 在响应/路由中的不一致',
    'DoUpDestroyHeld 等响应直接复制 packet spawn，而查找依赖 session；本轮只记录静态差异，不宣称可利用性，需隔离双会话与伪造 SpawnId 负测确认授权与日志影响。',
  ],
  [
    'E118-R06',
    'B',
    'take_helditem_tslot 的交易状态机后续：FixTrade、popup、附魔预览与 AddTradeItem 精确条件/时序',
    '已锁定 state3/state2 入口与调用顺序，但 helper 内部、事务提交、失败回滚和客户端弹窗消费仍需动态抓包与故障注入。',
  ],
  [
    'E118-R07',
    'B',
    'process_enchant_preview_rate 与交易物品构造的完整数据流和结果码',
    '当前仅锚定调用边与尾端条件；附魔率、物品实例字段、双方可见结果及异常分支未闭合。',
  ],
  [
    'E118-R08',
    'B',
    '重量 helper（calc_items_weight_by_slottypeno、dec/inc_player_items_weight）的精确公式、溢出与回滚',
    'handler 调用点已固定，但重量计算/校验/失败补偿的内部算法与数据边界未完整恢复。',
  ],
  [
    'E118-R09',
    'B',
    'db_log、del_item_by_slottypeno、request_save_player_item/shortcut 的持久化结果与失败重试',
    '调用顺序与返回值门已静态锚定；DB 错误码、部分提交、重试和重连后的权威状态未采样。',
  ],
  [
    'E118-R10',
    'B',
    '客户端/UI 对 0xfffe、null-text 残留及快捷栏响应帧的消费合同',
    '需恢复客户端 handler/UI 解析并对残留字节、畸形长度和非法 marker 做隔离容错测试。',
  ],
  [
    'E118-R11',
    'B',
    '多会话/多 tick 下的快捷栏、held item、交易与队列并发顺序',
    '静态调用序列不提供锁、重入、并发保存或队列满/回绕语义；需受控并发抓包与确定性回放。',
  ],
  [
    'E118-R12',
    'C',
    '运行态证据与共享台账边界',
    '本轮严格为 staticOnly=true、runtimeClaim=false，未执行客户端/服务端、未抓包、未写库、未修改共享路线图/记分卡/CSV/Issue/Projects；运行态结论须另轮隔离验证。',
  ],
].map(([id, grade, question, blocker]) => ({
  id,
  grade,
  status: 'blocked',
  question,
  blocker,
  staticOnly: true,
  runtimeClaim: false,
}));

const acceptanceTargets = [
  [
    'E118-TA01',
    'A',
    '五个入站 opcode 的客户端 builder、server dispatch、handler 符号/长度/SHA-256 与 framing 必须保持一致，并显式标记客户端未写残留。',
    'E118-R01/R10',
  ],
  [
    'E118-TA02',
    'A',
    '队列记录固定 532 B、caller+0/wire+4、index0/1 地址与 20 B 余量；所有下行构造器按 10/14/58/144/24 B 输出且只写已锚定范围。',
    'E118-R10/R11',
  ],
  [
    'E118-TA03',
    'A',
    'slot validator 与 type6 原地减一矩阵不可放宽或改写；响应编码必须复现 type6 归一化后加一（0/1→响应 1）。',
    'E118-R03',
  ],
  [
    'E118-TA04',
    'A',
    'DestroyHeld/TakeHeld 的门控顺序、分派表、结果矩阵和尾部保存站点必须按静态合同实现；不得把 packet spawn 与 session spawn 无说明地等同。',
    'E118-R05/R08/R09',
  ],
  [
    'E118-TA05',
    'A',
    'trade state3/state2 门、两种 FixTrade、popup、附魔预览与 AddTradeItem 调用顺序，以及 type8/13/14 tslot mode (2,5)/(2,9)/(2,13) 必须保留。',
    'E118-R06/R07/R11',
  ],
  [
    'E118-TA06',
    'A',
    '快捷栏布局必须使用修正后的 B+0x8c itemId/B+0x90 type/B+0x91 index，并禁止沿用与 text 重叠的 B+0x80 候选。',
    'E118-R04',
  ],
  [
    'E118-TA07',
    'A/B',
    '0x8384/0x8108 的部分变更、null deref、绑定清零和 null-text 栈残留须明确建模为静态边界；实现前不得把 0xfffe 或残留字段当作已验证协议值。',
    'E118-R02/R03/R10',
  ],
  [
    'E118-TA08',
    'B/C',
    '接入前用隔离原服/客户端回放补齐运行态 golden；在所有 blocker 关闭前保持 B-partial、staticOnly=true、runtimeClaim=false。',
    'E118-R01/R02/R09/R11/R12',
  ],
].map(([id, grade, requirement, residualRefs]) => ({
  id,
  grade,
  requirement,
  residualRefs,
}));

const implementationRequirements = [
  [
    'E118-IR01',
    '所有新增 handler 映射必须同时校验 opcode、client builder call site、server dispatch E8 site、ELF symbol address/size 与函数体 SHA-256；不一致时拒绝生成合同。',
  ],
  [
    'E118-IR02',
    '队列写端显式使用 count*532+0x083fd6cc、caller+0/wire+4，并保留 +4/+8/+10 的 magic/declaredLength/opcode/timecode 布局；不得把 E86 512 B service record 与 532 B zoned record 混写。',
  ],
  [
    'E118-IR03',
    'slot 校验严格实现各 type 上限与 type6 非零原地减一；响应层保留 type6 归一化后加一，禁止把原始 0/1 输入错误地当作不同响应槽。',
  ],
  [
    'E118-IR04',
    'DoUpTakeHeld 必须依次执行 slot 校验、session/spawn/flags、held/iins/itembase、施法/战斗门、type 分派；仅 type2..7 走 handler 尾部保存，type8/9/13/14  delegated 到 tslot 路径。',
  ],
  [
    'E118-IR05',
    'DoUpDestroyHeld 必须保持 flags/state/substate 拒绝表与 db_log→delete→response→save→log 顺序，并显式区分 packet 响应 spawnId 与 session 查找 spawn。',
  ],
  [
    'E118-IR06',
    'take/swap 结果必须使用 -1/合计/0 marker 0x4a/-2 marker slotType 的确定性矩阵，不得把溢出与空槽或普通交换折叠为同一结果。',
  ],
  [
    'E118-IR07',
    'trade state3/state2 门按双方字段位或执行；状态置 1、两次 FixTrade、popup payloadRef=4 与尾端 AddTradeItem 顺序不可交换，tslot mode 门必须保持 (2,5)/(2,9)/(2,13)。',
  ],
  [
    'E118-IR08',
    '快捷栏偏移必须固定为 B=player+macro*0x8c+0xb9d0、mainId+8、text+0xa、itemId+0x8c、type+0x90、index+0x91；禁止写回 B+0x80 旧候选。',
  ],
  [
    'E118-IR09',
    '0x8384 必须以 held lookup 前后分阶段建模：预写 main/type/index 并清零 text，负查找保留 partial mutation；正查找后不得在 null iins 情况下继续解引用，产品实现应补显式失败处理。',
  ],
  [
    'E118-IR10',
    '0x8108 在 item 缺失或不匹配时仍须按静态合同记录并清理快捷栏，且响应 text 使用 null 指针语义；产品实现不得依赖未初始化的 128 B 栈内容。',
  ],
  [
    'E118-IR11',
    '所有客户端 builder 未写字节、0x8384 的 0xfffe、服务端 wire+22..+23 尾部及 null-text 路径在实现中必须显式填充/拒绝，不得把静态残留值升级为协议常量。',
  ],
  [
    'E118-IR12',
    '在隔离运行态关闭交易/附魔/重量/DB/并发与 SpawnId 差异前，仅允许发布静态合同、确定性夹具和 block 残余；禁止宣称 runtimeClaim 或修改共享路线/记分卡。',
  ],
].map(([id, requirement]) => ({
  id,
  requirement,
  status: 'implementation-contract',
  runtimeClaim: false,
}));

const routeContract = {
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  primaryRoutes: ROUND.primaryRoutes,
  relatedRoutes: ROUND.relatedRoutes,
  proposalOnly: true,
  statusProposal: {
    from: 'B-partial',
    to: 'B-partial',
    reason:
      '五组高频 handler 的 client/server framing、队列几何、槽位校验、快捷栏布局、结果矩阵、交易门与确定性状态机已静态闭环；客户端残留、0x8384 异常域、辅助 helper/DB 与在线并发仍 blocked。',
  },
};

const evidenceBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticExecution: false,
  networkAccess: false,
  productRuntimeModified: false,
  originalAssetsModified: false,
  sharedIndexesModified: false,
  gitMutated: false,
  summary:
    '仅读取 canonical client PE、zoned ELF 与 E85/E86/E95/E109 冻结 JSON，并执行脚本内确定性纯函数与字节模型；不构成客户端/服务端运行结果。',
};

const handlerContracts = handlerFunctionSpecs.map((spec) => ({
  handler: spec.id,
  opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
  serverAddress: hex(spec.address),
  serverSpanBytes: spec.size,
  serverSpanSha256: spec.sha256,
  clientBuilders: clientBuilders
    .filter((builder) => builder.handler === spec.id)
    .map((builder) => ({
      id: builder.id,
      address: hex(builder.address),
      spanBytes: builder.size,
      spanSha256: builder.sha256,
      wireBytes: builder.wireBytes,
      declaredLength: builder.declaredLength,
      payloadBytes: builder.payloadBytes,
    })),
  directCallCount: serverFunctionEvidenceById[spec.id].directCalls.length,
  expectedMeaningfulCalls: spec.expectedCalls,
}));

const protocolAndFramingContract = {
  magic: '0xb38c',
  clientWireHeader: [
    { offset: 0, bytes: 2, field: 'magic' },
    { offset: 2, bytes: 2, field: 'declaredLength', formula: 'wireBytes-4' },
    { offset: 4, bytes: 2, field: 'opcode' },
    { offset: 6, bytes: 2, field: 'timecode', status: 'written only when client timer pointer is non-null; otherwise stack residue' },
    { offset: 8, bytes: 2, field: 'spawnId' },
  ],
  serverQueueWireHeader: [
    { recordOffset: 4, bytes: 2, field: 'magic' },
    { recordOffset: 6, bytes: 2, field: 'declaredLength' },
    { recordOffset: 8, bytes: 2, field: 'opcode' },
    { recordOffset: 10, bytes: 2, field: 'timecode' },
  ],
  clientIngressBuilders: clientBuilders.map((builder) => ({
    id: builder.id,
    opcode: builder.opcodeHex,
    handler: builder.handler,
    wireBytes: builder.wireBytes,
    declaredLength: builder.declaredLength,
    payloadBytes: builder.payloadBytes,
    returnImmediate: builder.returnImmediate,
  })),
  downlinkConstructors: e95DownlinkCrossChecks,
  e86ServiceQueue,
};

const queueContract = {
  layout: queueLayout,
  queueHeaderCapacity,
  strideGeometry: {
    record0: hex(queueRecordAddress(0)),
    record1: hex(queueRecordAddress(1)),
    delta: queueRecordAddress(1) - queueRecordAddress(0),
    callerOffset: 0,
    wireOffset: 4,
  },
  writeSideEffects: [
    'copy wire payload after caller slot',
    'push global queue object pointer',
    'rewrite magic/declaredLength/opcode',
    'copy global server timecode at 0x083e982c',
    'commit_addto_queue',
  ],
};

const shortcutContract = {
  baseFormula: 'player + (macroId & 0xffff)*0x8c + 0xb9d0',
  layout: shortcutLayout,
  correction: shortcutLayoutCorrection,
  macroBoundary: {
    sharedItemTailOffsets: ['0x8c', '0x90', '0x91'],
    nextMacroBaseEqualsItemId: true,
    textOverlapBytes: 0,
  },
  heldBinding: {
    successSetsHeldBoundMacroIndex: 'macroId+1 (u16)',
    deleteClearsBoundMacroIndexToZeroWhenLookupExists: true,
  },
};

const slotValidatorContract = {
  rules: slotValidationRules,
  resultMeaning: { accepted: 1, rejected: 0, unknownType: -1 },
  type6: {
    maxAcceptedInput: 8,
    mutation: 'if input in 1..8, decrement in place; input 0 remains 0; input >8 returns 0 without mutation',
    responseEncoding: 'send_TakeHeld adds 1 to normalized type6 slot index',
  },
  boundaryFixtures: slotValidatorExpectedRows,
};

const stateMachineContracts = {
  destroyHeld: {
    orderedGates: [
      'session spawn exists; otherwise log and return',
      'spawn+0x170 & 0x200 == 0; otherwise silent return',
      'spawn+0x184 not in {4,5,6}; otherwise silent return',
      '(spawn+0x184,spawn+0x188) != (2,{1,5,9}); otherwise silent return',
      'held lookup hash item exists; otherwise silent return',
      'delete returns nonzero; otherwise silent return',
      'db_log -> del_item -> DoDestroyHeld response -> request_save_player_item -> nwlog',
    ],
    responseSpawnSource: 'packet wire+8',
    lookupSpawnSource: 'session spawn pointer',
    effectCallSites: serverFunctionEvidenceById.DoUpDestroyHeld.directCalls
      .filter((call) =>
        [
          '0x08119a9c',
          '0x081165ec',
          '0x080d00a8',
          '0x0807d4d0',
          '0x08064c0c',
        ].includes(call.target),
      )
      .map((call) => ({ site: call.site, target: call.target })),
  },
  takeHeld: {
    orderedGates: [
      'is_valid_slotno',
      'session spawn exists and masked spawn type == 2',
      'spawn+0x170 & 0x3a80 == 0',
      'held index >= 0',
      'held iins exists and instance id nonzero',
      'itembase exists',
      'casting/battle-target guards for slot types 5/6/7',
      'slot-type dispatch',
    ],
    dispatch: {
      2: { helper: 'take_helditem_auto', handlerTailSave: true },
      3: { helper: 'take_helditem_bslot', handlerTailSave: true },
      4: { helper: 'take_helditem_bitem', handlerTailSave: true },
      5: { helper: 'take_helditem_equip', handlerTailSave: true },
      6: { helper: 'take_helditem_cslot', handlerTailSave: true },
      7: { helper: 'take_helditem_citem', handlerTailSave: true },
      8: { helper: 'take_helditem_tslot', handlerTailSave: false },
      9: { helper: 'take_helditem_tslot', handlerTailSave: false },
      13: { helper: 'take_helditem_tslot', handlerTailSave: false },
      14: { helper: 'take_helditem_tslot', handlerTailSave: false },
    },
    exactHandlerTailSaveSites: takeHeldTailSaveAddresses,
    resultMatrix: takeHeldResultMatrix,
    type6ResponseCollision: {
      rawRequests: [0, 1],
      normalizedSlotIndex: 0,
      responseSlotIndex: 1,
    },
  },
  tradeGate: {
    state3EitherSide: 'send_TakeHeld marker 0x34, slotIndex 0, result 0',
    state2EitherSide: 'set both +0x95=1; send_FixTrade held/counterparty; popup payloadRef=4; later process_enchant_preview_rate and send_AddTradeItem',
    tslotModeGates,
  },
  shortcutMain: {
    guards: ['session exists', 'spawn exists', 'macroId <= 99'],
    mutation: 'write B+0x08 mainId and strncpy B+0x0a 128-byte text, preserving item binding bytes',
    response: 'previousMainId, packetMainId, packetText via send_change_shortcutlist',
  },
  shortcutItem: {
    guards: ['session exists', 'spawn exists', 'macroId <= 99'],
    preLookupMutation: 'B+0x08=wire+12, B+0x90=wire+14, B+0x91=wire+15, zero B+0x0a..+0x89',
    negativeLookup: 'return with partial mutation, no send, no save',
    positiveNullInstance: 'unchecked dereference of iins+8',
    successMutation: 'B+0x8c=iins+8; held iins bound macro index=macroId+1; send, log, save',
  },
  deleteShortcut: {
    guards: ['session exists', 'spawn exists', 'macroId <= 99', 'player exists'],
    clearMutation: 'B+0x08=0, B+0x0a..+0x89=0, B+0x8c..+0x91=0',
    heldBinding: 'if item lookup exists, clear bound macro index even when instance id mismatches',
    response: 'send_change_shortcutlist with null text pointer',
  },
};

const payloadContracts = [
  {
    opcode: '0x802f',
    direction: 'client-to-server',
    clientBuilder: 'client_802f_destroy_held',
    payload: 'wire+8 u16 spawnId; byte 0..9 frame contains only header plus spawn id',
  },
  {
    opcode: '0x8030',
    direction: 'client-to-server',
    clientBuilder: 'client_8030_take_held',
    payload: 'u16 spawnId at +8, u8 slotType at +10, u8 slotNo at +11; server mutates slotNo byte in place for type6',
  },
  {
    opcode: '0x8033',
    direction: 'client-to-server',
    clientBuilder: 'client_8033_fixed / client_8033_array',
    payload: 'u16 spawnId +8, u16 macroId +10, then either u16 itemId +12 + 128 B residue or u16 0xffff +12 + strncpy(text,128) +14',
  },
  {
    opcode: '0x8384',
    direction: 'client-to-server',
    clientBuilder: 'client_8384_shortcut_item',
    payload: 'u16 spawnId +8, u16 macroId +10, fixed 0xfffe +12, u8 slotType +14, u8 slotIndex +15; arg2 high 16 bits ignored',
  },
  {
    opcode: '0x8108',
    direction: 'client-to-server',
    clientBuilder: 'client_8108_delete_shortcut',
    payload: 'u16 spawnId +8, u16 macroId +10',
  },
  ...downlinkSpecs.map((spec) => ({
    opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
    direction: 'server-to-client',
    constructor: spec.symbol,
    wireTotalBytes: spec.wireTotalBytes,
    declaredLength: spec.declaredLength,
    payloadBytes: spec.payloadBytes,
    caller: spec.caller,
  })),
];

const contractDocument = {
  schema: 'gayax-e118-protocol-handlers-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  routeContract,
  evidenceBoundary,
  handlerContracts,
  protocolAndFramingContract,
  queueContract,
  shortcutContract,
  slotValidatorContract,
  stateMachineContracts,
  payloadContracts,
  findings,
  residuals,
  acceptanceTargets,
  implementationRequirements,
  statusProposals: [
    {
      route: 'RR-16-U02',
      current: 'B-partial',
      proposal: 'B-partial',
      reason:
        '高频 inventory/shortcut handler 状态机与结果矩阵静态闭环增补，但客户端残留、交易/附魔/重量 helper、DB 与并发仍 blocked。',
    },
    {
      route: 'RR-16-U05',
      current: 'B-partial',
      proposal: 'B-partial',
      reason:
        '五组上下行 framing、队列 stride 与 builder/dispatch 字节锚点闭合，但 0xfffe marker、packet/session SpawnId 差异与客户端消费未运行态验证。',
    },
    {
      route: 'RR-16-U04',
      current: 'B-partial',
      proposal: 'B-partial',
      reason: '作为快捷栏/拾取状态合同关联路由，未改变共享状态。',
    },
    {
      route: 'RR-16-U06',
      current: 'B-partial',
      proposal: 'B-partial',
      reason: '作为物品/交易辅助链关联路由，未改变共享状态。',
    },
  ],
  readonlyBoundary,
};

function portableValue(value) {
  if (Buffer.isBuffer(value)) {
    return { bytes: value.length, hex: hexBytes(value) };
  }
  if (Array.isArray(value)) {
    return value.map(portableValue);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== undefined)
        .map(([key, entry]) => [key, portableValue(entry)]),
    );
  }
  return value;
}

function decodedSummary(decoded) {
  return {
    instructionCount: decoded.instructions.length,
    invalidInstructions: decoded.invalidInstructions,
    exactBoundary: decoded.exactBoundary,
    byteCount: decoded.byteCount,
    conditionalBranchCount: decoded.instructions.filter(
      (instruction) => instruction.controlFlow === 'conditional',
    ).length,
    unconditionalBranchCount: decoded.instructions.filter(
      (instruction) => instruction.controlFlow === 'unconditional',
    ).length,
    callCount: decoded.instructions.filter(
      (instruction) => instruction.controlFlow === 'call',
    ).length,
  };
}

const clientBuildersEvidence = clientBuildersVerified.map((builder) => ({
  id: builder.id,
  opcode: builder.opcodeHex,
  handler: builder.handler,
  address: builder.addressHex,
  size: builder.size,
  sha256: builder.sha256,
  wireBytes: builder.wireBytes,
  declaredLength: builder.declaredLength,
  payloadBytes: builder.payloadBytes,
  returnImmediate: builder.returnImmediate,
  decoded: decodedSummary(builder.decoded),
  directCalls: builder.directCalls,
  indirectCalls: builder.indirectCalls,
  anchors: builder.anchors.map(([role, address, expectedHex]) => ({
    role,
    address: hex(address),
    expectedHex,
  })),
}));

const serverFunctionsEvidence = serverFunctionEvidence.map((entry) => ({
  id: entry.id,
  role: entry.role,
  opcode: entry.opcode === undefined ? null : `0x${entry.opcode.toString(16).padStart(4, '0')}`,
  address: entry.addressHex,
  size: entry.size,
  sha256: entry.spanSha256,
  entryFirst16Hex: entry.entryFirst16Hex,
  decoded: decodedSummary(entry.decoded),
  directCalls: entry.directCalls,
  indirectCalls: entry.indirectCalls,
  meaningfulCalls: entry.meaningfulCalls,
}));

const rawAnchorGroups = {
  clientBuilderAnchors: clientBuildersVerified.reduce(
    (total, builder) => total + builder.anchors.length,
    0,
  ),
  clientCallSites: clientCallSites.length,
  clientIatAnchors: 1,
  serverDispatchSites: dispatchCallSites.length,
  serverLogAnchors: serverLogAnchors.length,
  queueFormulaAnchors: queueFormulaAnchors.length,
  queueObjectPushAnchors: queueObjectPushAnchors.length,
  queueTimecodeAnchors: queueTimecodeAnchors.length,
  shortcutLayoutRawAnchors: shortcutLayoutRawAnchors.length,
  itemContainerOffsets: itemContainerOffsets.length,
  decodedHandlerAnchors: decodedHandlerAnchors.length,
  payloadHelperAnchors: payloadHelperAnchors.length,
  slotValidatorRawAnchors: slotValidatorRawAnchors.length,
  resultMatrixRawAnchors: resultMatrixRawAnchors.length,
  tradeRawAnchors: tradeRawAnchors.length,
  stateRawAnchors: stateRawAnchors.length,
  stateDecodedAnchors: stateDecodedAnchors.length,
  downlinkRawAnchors: downlinkSpecs.length * 6,
};
const rawAnchorTotal = Object.values(rawAnchorGroups).reduce(
  (total, count) => total + count,
  0,
);

const binaryEvidence = {
  clientPe: {
    imageBase: clientPe.imageBase,
    sections: clientPe.sections,
    textSection: clientPe.textSection,
    fileOffsetToVirtualAddress: clientPe.fileOffsetToVirtualAddress,
  },
  serverElf: {
    programHeaderOffset: serverElf.programHeaderOffset,
    programHeaderEntrySize: serverElf.programHeaderEntrySize,
    programHeaderCount: serverElf.programHeaderCount,
    segments: serverElf.segments,
    textSection: serverElf.textSection,
    sectionCount: serverElf.sections.length,
    symbolCount: serverElf.symbols.length,
    definedSymbolCount: serverElf.definedSymbols.length,
    fileOffsetToVirtualAddress: SERVER_TEXT_DELTA,
  },
  clientBuilders: clientBuildersEvidence,
  clientCallSites: clientCallSites.map((entry) => ({
    site: entry.siteHex,
    builderId: entry.builderId,
    bytes: entry.bytes,
    target: entry.target,
    targetHandler: entry.targetHandler,
  })),
  clientIat: {
    iatAddress: hex(strncpyIatAddress),
    importName: strncpyImportName,
    pointer: hex(strncpyIatPointer),
    nameAddress: hex(strncpyIatNameAddress),
    callsite: instructionEvidence(strncpyIndirectCall),
  },
  serverFunctions: serverFunctionsEvidence,
  dispatchCallSites: dispatchCallSites.map((entry) => ({
    site: entry.siteHex,
    bytes: entry.bytes,
    handler: entry.handler,
    opcode: `0x${entry.opcode.toString(16).padStart(4, '0')}`,
    target: entry.targetHex,
  })),
  serverLogs: serverLogAnchors.map((entry) => ({
    id: entry.id,
    functionId: entry.functionId,
    pushSite: hex(entry.pushSite),
    pushBytes: entry.pushBytes,
    stringAddress: hex(entry.address),
    text: entry.text,
  })),
  rawAnchorGroups,
  rawAnchorTotal,
  shortcuts: {
    layout: shortcutLayout,
    correction: shortcutLayoutCorrection,
    rawAnchors: shortcutLayoutRawAnchors.map(([role, address, expectedHex]) => ({
      role,
      address: hex(address),
      expectedHex,
    })),
    itemContainerOffsets: itemContainerOffsets.map((spec) => ({
      ...spec,
      anchorAddress: hex(spec.anchorAddress),
      absoluteBaseOffset: hex(spec.absoluteBaseOffset),
    })),
  },
  handlerDecodedAnchors: decodedHandlerAnchors.map((spec) => ({
    ...spec,
    address: hex(spec.address),
    expected: {
      ...spec.expected,
      target:
        spec.expected.target === undefined
          ? undefined
          : hex(spec.expected.target),
    },
  })),
  payloadHelperAnchors: payloadHelperAnchors.map(
    ([functionId, role, address, expectedHex]) => ({
      functionId,
      role,
      address: hex(address),
      expectedHex,
    }),
  ),
  corrections: {
    client8030: corrected8030Span,
    serverFindSession: findSessionCorrection,
    shortcutLayout: shortcutLayoutCorrection,
  },
};

const protocolEvidence = {
  clientBuilders: clientBuildersEvidence,
  serverHandlers: handlerFunctionSpecs.map((spec) => ({
    handler: spec.id,
    opcode: `0x${spec.opcode.toString(16).padStart(4, '0')}`,
    address: hex(spec.address),
    size: spec.size,
    sha256: spec.sha256,
    expectedCalls: spec.expectedCalls,
  })),
  e85CrossChecks,
  e95HandlerCrossChecks,
  e95DownlinkCrossChecks,
  e86CrossChecks: {
    serviceQueue: e86ServiceQueue,
    wire: e86Wire,
    processInputReadPlan: e86Framing.framing.processInputReadPlan,
    expectedOffsets: expectedE86Offsets,
  },
  queue: {
    layout: queueLayout,
    record0: hex(queueRecordAddress(0)),
    record1: hex(queueRecordAddress(1)),
    headerCapacity: queueHeaderCapacity,
    formulas: queueFormulaAnchors.map(([symbol, address]) => ({
      symbol,
      address: hex(address),
    })),
    objectPushSites: queueObjectPushAnchors.map(([symbol, address]) => ({
      symbol,
      address: hex(address),
    })),
    timecodeSites: queueTimecodeAnchors.map(([symbol, address]) => ({
      symbol,
      address: hex(address),
    })),
  },
  downlink: downlinkSpecs,
  handlerDecodedAnchors: decodedHandlerAnchors.map((spec) => ({
    ...spec,
    address: hex(spec.address),
    expected: {
      ...spec.expected,
      target:
        spec.expected.target === undefined
          ? undefined
          : hex(spec.expected.target),
    },
  })),
  stateRawAnchors: stateRawAnchors.map(([role, address, expectedHex]) => ({
    role,
    address: hex(address),
    expectedHex,
  })),
  stateDecodedAnchors: stateDecodedAnchors.map((spec) => ({
    ...spec,
    address: hex(spec.address),
    expected: {
      ...spec.expected,
      target:
        spec.expected.target === undefined
          ? undefined
          : hex(spec.expected.target),
    },
  })),
  slotValidatorRawAnchors: slotValidatorRawAnchors.map(
    ([role, address, expectedHex]) => ({
      role,
      address: hex(address),
      expectedHex,
    }),
  ),
  resultMatrixRawAnchors: resultMatrixRawAnchors.map(
    ([functionId, role, address, expectedHex]) => ({
      functionId,
      role,
      address: hex(address),
      expectedHex,
    }),
  ),
  tradeRawAnchors: tradeRawAnchors.map(([role, address, expectedHex]) => ({
    role,
    address: hex(address),
    expectedHex,
  })),
};

const shortcutGuardSpecs = [
  ['session_missing', { sessionExists: false }, 'log-session-missing'],
  [
    'spawn_missing',
    { sessionExists: true, spawnExists: false },
    'log-spawn-missing',
  ],
  [
    'macro_100',
    { sessionExists: true, spawnExists: true, macroId: 100 },
    'log-macro-invalid',
  ],
];
const shortcutGuardModels = shortcutGuardSpecs.map(
  ([id, override, expectedOutcome]) => {
    const fixture = createShortcutFixture(5, 0x2b);
    fixture.writeMainId(0x1234);
    const beforeHex = fixture.bytes.toString('hex');
    const result = modelShortcutUpdate(fixture, {
      sessionExists: true,
      spawnExists: true,
      macroId: 5,
      packetSpawnId: 1,
      packetMainId: 2,
      packetText: Buffer.from('ignored\0'),
      ...override,
    });
    return {
      id,
      expectedOutcome,
      outcome: result.outcome,
      mutated: result.mutated,
      saved: result.saved,
      stateUnchanged: fixture.bytes.toString('hex') === beforeHex,
    };
  },
);

const tradeStateInputs = [
  { heldState: 3, counterpartyState: 0 },
  { heldState: 0, counterpartyState: 3 },
  { heldState: 2, counterpartyState: 0 },
  { heldState: 0, counterpartyState: 2 },
  { heldState: 1, counterpartyState: 1 },
];

const deterministicModels = {
  clientBuilders: Object.fromEntries(
    Object.entries(clientBuilderModels).map(([id, models]) => [
      id,
      {
        present: {
          wireHex: hexBytes(models.present.wire),
          fields: models.present.fields,
        },
        absent: {
          wireHex: hexBytes(models.absent.wire),
          fields: models.absent.fields,
          timecodeHex: hexBytes(models.absent.wire.subarray(6, 8)),
          residueTimecodeHex: hexBytes(models.absent.residue.subarray(6, 8)),
        },
      },
    ]),
  ),
  queueRecordModels: {
    stride: queueLayout.recordStrideBytes,
    record0: hex(queueRecordAddress(0)),
    record1: hex(queueRecordAddress(1)),
    callerSlotBytes: queueLayout.callerSlotBytes,
    wireStartsAtRecordOffset: queueLayout.wireStartsAtRecordOffset,
    headerCapacity: queueHeaderCapacity,
  },
  payloadModels: {
    destroyHeld: {
      recordAddress: hex(destroyPayloadModel.recordAddress),
      callerPointer: hex(destroyPayloadModel.record.readUInt32LE(0)),
      wireHex: hexBytes(destroyPayloadModel.wire),
      payloadSpawnId: destroyPayloadModel.wire.readUInt16LE(8),
    },
    takeHeld: {
      type6Request0: takeHeldType6Request0,
      type6Request1: takeHeldType6Request1,
      type5Request31: takeHeldType5Request31,
      nullSession: takeHeldNullSession,
      constructorRecord: {
        recordAddress: hex(takeHeldType5Record.recordAddress),
        callerPointer: hex(takeHeldType5Record.record.readUInt32LE(0)),
        wireHex: hexBytes(takeHeldType5Record.wire),
        untouchedTailBytes: takeHeldType5Record.record
          .subarray(18, 532)
          .equals(takeHeldType5Record.untouched.subarray(18, 532))
          ? 514
          : 0,
      },
    },
    takeHeldBank: {
      absent: {
        wireHex: hexBytes(bankAbsent.wireDraft),
      },
      presentA: {
        wireHex: hexBytes(bankPresentA.wireDraft),
        optionalAHex: hexBytes(bankPresentA.wireDraft.subarray(14, 36)),
        optionalBTailHex: hexBytes(bankPresentA.wireDraft.subarray(36, 58)),
      },
      presentBoth: {
        wireHex: hexBytes(bankPresentBoth.wireDraft),
        optionalAHex: hexBytes(bankPresentBoth.wireDraft.subarray(14, 36)),
        optionalBHex: hexBytes(bankPresentBoth.wireDraft.subarray(36, 58)),
        recordAddress: hex(bankPresentBoth.recordModel.recordAddress),
        untouchedTailBytes: bankPresentBoth.recordModel.record
          .subarray(62, 532)
          .equals(bankPresentBoth.recordModel.untouched.subarray(62, 532))
          ? 470
          : 0,
      },
    },
    shortcut: {
      nullText: {
        fieldHeadHex: hexBytes(shortcutNullText.wireDraft.subarray(8, 32)),
        residueTailHeadHex: hexBytes(shortcutResidueTail.subarray(0, 24)),
        fullWireHex: hexBytes(shortcutNullText.wireDraft),
      },
      populatedText: {
        fieldHeadHex: hexBytes(
          shortcutPopulatedText.wireDraft.subarray(8, 32),
        ),
        fullWireHex: hexBytes(shortcutPopulatedText.wireDraft),
        recordAddress: hex(shortcutPopulatedText.recordModel.recordAddress),
        untouchedTailBytes: shortcutPopulatedText.recordModel.record
          .subarray(148, 532)
          .equals(
            shortcutPopulatedText.recordModel.untouched.subarray(148, 532),
          )
          ? 384
          : 0,
      },
    },
    shortcutItem: {
      wireHex: hexBytes(shortcutItemPayload.wireDraft),
      payloadHex: hexBytes(shortcutItemPayload.wireDraft.subarray(8, 24)),
      trailingResidueHex: hexBytes(
        shortcutItemPayload.wireDraft.subarray(22, 24),
      ),
      recordAddress: hex(shortcutItemPayload.recordModel.recordAddress),
      recordTailResidueHex: hexBytes(
        shortcutItemPayload.recordModel.record.subarray(26, 28),
      ),
      untouchedTailBytes: shortcutItemPayload.recordModel.record
        .subarray(28, 532)
        .equals(shortcutItemPayload.recordModel.untouched.subarray(28, 532))
        ? 504
        : 0,
    },
  },
  slotValidator: {
    rules: slotValidationRules,
    matrix: slotValidatorExpectedRows,
    type6Mutation: [0, 1, 8, 9].map((slotNo) => ({
      input: slotNo,
      result: modelIsValidSlotno(6, slotNo),
    })),
  },
  takeHeldResultMatrix,
  tradeStateGate: tradeStateInputs.map((input) => ({
    input,
    result: modelTradeStateGate(input),
  })),
  tslotModeGates: tslotModeGates.map((gate) => ({
    ...gate,
    result: modelTslotModeAllowed(gate.slotType, gate.state, gate.substate),
  })),
  destroyHeldStateMachine: destroyHeldModelCases.map((entry) => ({
    id: entry.id,
    input: entry.input,
    result: modelDestroyHeld(entry.input),
  })),
  takeHeldStateMachine: takeHeldModelCases.map((entry) => ({
    id: entry.id,
    input: entry.input,
    result: modelTakeHeld(entry.input),
  })),
  shortcutStateMachine: {
    success: shortcutStateUpdate,
    guards: shortcutGuardModels,
  },
  shortcutItemStateMachine: {
    partialMutation: shortcutItemPartialResult,
    success: shortcutItemSuccessResult,
    nullInstance: shortcutItemNullResult,
    nullDerefInstructions: shortcutItemNullDerefWindow.instructions.map(
      instructionEvidence,
    ),
  },
  deleteShortcutStateMachine: {
    cases: deleteShortcutObserved,
    nullTextResponse: {
      fieldHeadHex: hexBytes(deleteNullTextResponse.wireDraft.subarray(8, 32)),
      residueHeadHex: hexBytes(
        deleteNullTextResponse.wireDraft.subarray(16, 32),
      ),
    },
  },
};

const assertionAreaCounts = Object.fromEntries(
  [...new Set(assertions.map((assertion) => assertion.area))]
    .sort()
    .map((area) => [
      area,
      assertions.filter((assertion) => assertion.area === area).length,
    ]),
);

const dataCensus = {
  inputs: inputSpecs.map((spec) => ({
    id: spec.id,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: spec.bytes,
    sha256: spec.sha256,
  })),
  dependencies: dependencySpecs.map((spec) => ({
    id: spec.id,
    logicalPath: spec.logicalPath,
    bytes: spec.bytes,
    sha256: spec.sha256,
  })),
  counts: {
    clientBuilders: clientBuilders.length,
    clientBuilderOpcodes: new Set(clientBuilders.map((builder) => builder.opcode)).size,
    clientCallSites: clientCallSites.length,
    serverFunctionSpans: serverFunctionEvidence.length,
    handlerFunctions: handlerFunctionSpecs.length,
    constructorFunctions: serverFunctionEvidence.filter(
      (entry) => entry.role === 'constructor',
    ).length,
    helperFunctions: serverFunctionEvidence.filter(
      (entry) => entry.role === 'helper',
    ).length,
    dispatchSites: dispatchCallSites.length,
    downlinkConstructors: downlinkSpecs.length,
    slotValidatorTypes: Object.keys(slotValidationRules).length,
    slotValidatorRows: slotValidatorExpectedRows.length,
    takeHeldResultRows: takeHeldResultMatrix.length,
    destroyHeldModelCases: destroyHeldModelCases.length,
    takeHeldModelCases: takeHeldModelCases.length,
    deleteShortcutCases: deleteShortcutCases.length,
    assertions: assertions.length,
    uniqueAssertionIds: assertionIds.size,
    rawAnchors: rawAnchorTotal,
  },
  assertionAreaCounts,
};

const scope = {
  included: [
    'client PE call sites/builders for 0x802f, 0x8030, 0x8033, 0x8384, 0x8108',
    'zoned dispatch and handler function spans for DoUpDestroyHeld, DoUpTakeHeld, DoUpPlayerShortcut, DoUpPlayerShortcutItem, DoUpDeletePlayerShortcut',
    'five downlink constructors and 532-byte queue record layout',
    'slot validator, take-held dispatch/result matrices, trade/tslot state gates',
    'shortcut layout correction, partial-mutation/null-deref model, and deletion/null-text response model',
    'E85/E86/E95/E109 frozen dependency cross-checks and explicit residual boundary',
  ],
  excluded: [
    'live client/server execution, packet capture, database writes, service start/restart',
    'GUI/VM invocation, network probing, injected or attached process execution',
    'complete trade/enchant/weight helper implementations',
    'client/UI consumption of stack residue and unreleased validation of 0xfffe',
    'multi-client concurrency and transaction failure semantics',
  ],
  modelCaveat:
    'deterministicModels 是将静态字节/控制流固化为纯函数夹具的解释模型，不是 canonical 客户端或服务端运行结果，也不构成 runtimeClaim。',
};

const residualsDocument = {
  schema: 'gayax-e118-protocol-handlers-residuals-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  date: ROUND.date,
  round: ROUND.index,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  residuals,
  blockedSummary: {
    total: residuals.length,
    allStatusBlocked: residuals.every((entry) => entry.status === 'blocked'),
    liveRuntimeAvailable: false,
    reasonCodes: [
      'no-runtime-execution',
      'no-live-capture',
      'client-residue-unobserved',
      'marker-0xfffe-unvalidated',
      'helper-internals-open',
      'persistence-failure-unobserved',
      'concurrency-unobserved',
    ],
  },
};

const schemaDocument = {
  schema: 'gayax-e118-protocol-handlers-schema-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  description:
    'Static handler/ABI contract, deterministic byte/state models, evidence, residuals, and readback manifest for E118.',
  requiredTopLevelFiles: OUTPUT_NAMES,
  profiles: {
    'contract.json': [
      'schema',
      'schemaVersion',
      'round',
      'routeContract',
      'evidenceBoundary',
      'handlerContracts',
      'protocolAndFramingContract',
      'queueContract',
      'shortcutContract',
      'slotValidatorContract',
      'stateMachineContracts',
      'payloadContracts',
      'findings',
      'residuals',
      'acceptanceTargets',
      'implementationRequirements',
      'statusProposals',
      'readonlyBoundary',
    ],
    'evidence.json': [
      'schema',
      'schemaVersion',
      'round',
      'scope',
      'staticOnly',
      'runtimeClaim',
      'inputArtifacts',
      'dependencyArtifacts',
      'binaryEvidence',
      'protocolEvidence',
      'dataCensus',
      'deterministicModels',
      'findings',
      'residuals',
      'implementationRequirements',
      'assertions',
      'summary',
      'readonlyBoundary',
    ],
    'residuals.json': [
      'schema',
      'schemaVersion',
      'evidenceId',
      'date',
      'round',
      'status',
      'staticOnly',
      'runtimeClaim',
      'residuals',
      'blockedSummary',
    ],
    'manifest.json': [
      'schemaVersion',
      'artifact',
      'evidenceId',
      'round',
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
  },
  constraints: {
    uniqueAssertionIds: true,
    deterministicJson: true,
    byteExactReadback: true,
    manifestExcludesSelf: true,
    unexpectedTopLevelEntriesForbidden: true,
    symlinkTopLevelEntriesForbidden: true,
    runtimeClaimMustRemainFalse: true,
    staticOnlyMustRemainTrue: true,
  },
};

const evidenceDocument = {
  schema: 'gayax-e118-protocol-handlers-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  scope,
  staticOnly: true,
  runtimeClaim: false,
  inputArtifacts: inputResults.map((entry) => entry.identity),
  dependencyArtifacts: dependencyResults.map((entry) => entry.identity),
  binaryEvidence,
  protocolEvidence,
  dataCensus,
  deterministicModels,
  findings,
  residuals,
  implementationRequirements,
  assertions,
  summary: {
    assertionCount: assertions.length,
    passedAssertions: assertions.filter((assertion) => assertion.pass).length,
    failedAssertions: assertions
      .filter((assertion) => !assertion.pass)
      .map((assertion) => assertion.id),
    uniqueAssertionIds: assertionIds.size,
    clientBuilderCount: clientBuilders.length,
    clientCallSiteCount: clientCallSites.length,
    serverFunctionSpanCount: serverFunctionEvidence.length,
    handlerCount: handlerFunctionSpecs.length,
    downlinkConstructorCount: downlinkSpecs.length,
    rawAnchorTotal,
    rawAnchorGroups,
    findingCount: findings.length,
    residualCount: residuals.length,
    acceptanceTargetCount: acceptanceTargets.length,
    implementationRequirementCount: implementationRequirements.length,
    staticOnly: true,
    runtimeClaim: false,
  },
  readonlyBoundary,
};

const failedAssertions = assertions.filter((assertion) => !assertion.pass);
if (failedAssertions.length > 0) {
  throw new Error(`assertions failed: ${JSON.stringify(failedAssertions, null, 2)}`);
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    path: null,
    bytes: buffer.length,
    lines: text.endsWith('\n')
      ? text.split('\n').length - 1
      : text.split('\n').length,
    sha256: sha256(buffer),
  };
}

const schemaText = stableJson(portableValue(schemaDocument));
const contractText = stableJson(portableValue(contractDocument));
const evidenceText = stableJson(portableValue(evidenceDocument));
const residualsText = stableJson(portableValue(residualsDocument));

const computedTexts = new Map([
  ['schema.json', schemaText],
  ['contract.json', contractText],
  ['evidence.json', evidenceText],
  ['residuals.json', residualsText],
]);

function manifestEntry(name, text, relativePath) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
  };
}

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptIdentity = identityForText(scriptText);
const manifestDocument = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e118-protocol-handlers-manifest-v1',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedBy: scriptRelativePath,
  script: {
    path: scriptRelativePath,
    bytes: scriptIdentity.bytes,
    lines: scriptIdentity.lines,
    sha256: scriptIdentity.sha256,
  },
  schema: manifestEntry(
    'schema.json',
    schemaText,
    `${outputDirectoryRelative}/schema.json`,
  ),
  contract: manifestEntry(
    'contract.json',
    contractText,
    `${outputDirectoryRelative}/contract.json`,
  ),
  evidence: manifestEntry(
    'evidence.json',
    evidenceText,
    `${outputDirectoryRelative}/evidence.json`,
  ),
  residuals: manifestEntry(
    'residuals.json',
    residualsText,
    `${outputDirectoryRelative}/residuals.json`,
  ),
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedTopLevelEntriesForbidden: true,
    symlinkTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary,
};
const manifestText = stableJson(portableValue(manifestDocument));
computedTexts.set('manifest.json', manifestText);

function inspectDirectory() {
  if (!fs.existsSync(outputDirectory)) {
    return {
      exists: false,
      entries: [],
      unexpectedEntries: [],
      nonFiles: [],
    };
  }
  const entries = fs.readdirSync(outputDirectory).sort();
  const unexpectedEntries = entries.filter(
    (entry) => !OUTPUT_NAMES.includes(entry),
  );
  const nonFiles = entries.filter((entry) => {
    const full = path.join(outputDirectory, entry);
    return fs.lstatSync(full).isSymbolicLink() || !fs.statSync(full).isFile();
  });
  return { exists: true, entries, unexpectedEntries, nonFiles };
}

if (writeMode) {
  const before = inspectDirectory();
  if (before.unexpectedEntries.length > 0 || before.nonFiles.length > 0) {
    throw new Error(`unexpected output entries: ${JSON.stringify(before)}`);
  }
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of OUTPUT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), computedTexts.get(name), {
      encoding: 'utf8',
    });
  }
}

const after = inspectDirectory();
const mismatches = [];
for (const name of OUTPUT_NAMES) {
  const target = path.join(outputDirectory, name);
  if (!fs.existsSync(target)) {
    mismatches.push({ entry: name, reason: 'missing' });
    continue;
  }
  const actual = fs.readFileSync(target, 'utf8');
  const expected = computedTexts.get(name);
  if (actual !== expected) {
    mismatches.push({
      entry: name,
      reason: 'content-mismatch',
      actualBytes: Buffer.byteLength(actual, 'utf8'),
      expectedBytes: Buffer.byteLength(expected, 'utf8'),
      actualSha256: sha256(actual),
      expectedSha256: sha256(expected),
    });
  }
}

if (
  mismatches.length > 0
  || after.unexpectedEntries.length > 0
  || after.nonFiles.length > 0
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        mismatches,
        after,
      },
      null,
      2,
    ),
  );
}

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertionCount: assertions.length,
  assertionsPassed: assertions.filter((assertion) => assertion.pass).length,
  failedAssertions: failedAssertions.length,
  uniqueAssertionIds: assertionIds.size,
  checked: OUTPUT_NAMES.length,
  matched: OUTPUT_NAMES.length - mismatches.length,
  mismatches,
  unexpectedEntries: after.unexpectedEntries,
  nonFileExpectedEntries: after.nonFiles,
  script: {
    path: scriptRelativePath,
    bytes: scriptIdentity.bytes,
    lines: scriptIdentity.lines,
    sha256: scriptIdentity.sha256,
  },
  files: Object.fromEntries(
    OUTPUT_NAMES.map((name) => {
      const text = computedTexts.get(name);
      const identity = identityForText(text);
      return [
        name,
        {
          bytes: identity.bytes,
          lines: identity.lines,
          sha256: identity.sha256,
        },
      ];
    }),
  ),
};
console.log(JSON.stringify(result, null, 2));
