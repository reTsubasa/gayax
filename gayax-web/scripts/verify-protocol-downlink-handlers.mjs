import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e95-protocol-downlink';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const tempServerRoot = path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const writeMode = process.argv.includes('--write');

const round = {
  date: '2026-12-18',
  index: 43,
  evidenceId: 'E95',
  routeId: 'RR-16-U02/U05/U06',
  linkId: 'C78',
};

const assertions = [];

function recordAssertion(id, passed, detail) {
  assertions.push({ id, passed: Boolean(passed), detail });
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  recordAssertion(id, passed, detail);
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function opcodeHex(value) {
  return `0x${(value & 0xffff).toString(16).padStart(4, '0')}`;
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function byteLength(value) {
  return Buffer.byteLength(value);
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  return haystack.split(needle).length - 1;
}

function countBufferOccurrences(buffer, needle) {
  let count = 0;
  let position = 0;
  while ((position = buffer.indexOf(needle, position)) !== -1) {
    count += 1;
    position += 1;
  }
  return count;
}

function signed8(value) {
  return (value << 24) >> 24;
}

const binarySpecs = [
  {
    id: 'accountd',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    defaultPath: path.join(tempServerRoot, 'accountd', 'account', 'zoned', 'accountd'),
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    defaultPath: path.join(tempServerRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    defaultPath: path.join(tempServerRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
];

const dependencySpecs = [
  {
    id: 'e85_registry',
    relativePath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
  {
    id: 'e85_evidence',
    relativePath: 'gayax-web/output/reverse-e85-protocol/evidence.json',
    bytes: 143_943,
    sha256: '7706f9113d39165768eff2139422bcb86bd0eb857beb42fbe94c5e86a4b52568',
  },
  {
    id: 'e86_schema',
    relativePath: 'gayax-web/output/reverse-e86-framing/schema.json',
    bytes: 33_068,
    sha256: '17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d',
  },
  {
    id: 'e86_evidence',
    relativePath: 'gayax-web/output/reverse-e86-framing/evidence.json',
    bytes: 85_393,
    sha256: '818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38',
  },
];

function loadInputs() {
  const binaries = new Map();
  for (const spec of binarySpecs) {
    const inputPath = spec.defaultPath;
    assert(`${spec.id}_exists`, fs.existsSync(inputPath), inputPath);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    binaries.set(spec.id, { ...spec, inputPath, data });
  }
  const dependencies = {};
  for (const spec of dependencySpecs) {
    const inputPath = path.join(projectRoot, spec.relativePath);
    assert(`${spec.id}_exists`, fs.existsSync(inputPath), inputPath);
    const data = fs.readFileSync(inputPath);
    assert(`${spec.id}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
    assert(`${spec.id}_sha256`, sha256(data) === spec.sha256, spec.sha256);
    dependencies[spec.id] = JSON.parse(data.toString('utf8'));
  }
  return { binaries, dependencies };
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

function parseElf(buffer, id) {
  assert(`${id}_elf_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF magic');
  assert(`${id}_elf32_le`, buffer.readUInt8(4) === 1 && buffer.readUInt8(5) === 1, 'ELF32 LE');
  assert(`${id}_elf_x86`, buffer.readUInt16LE(18) === 3, 'EM_386');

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
    const symbol = {
      name,
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      type: info & 0x0f,
      sectionIndex: buffer.readUInt16LE(offset + 14),
    };
    if (name && symbol.type === 2 && symbol.size > 0 && symbol.sectionIndex !== 0) {
      symbols.push(symbol);
    } else if (name && symbol.type === 2 && symbol.size > 0 && symbol.sectionIndex === 0 && symbol.value > 0) {
      importedSymbols.push(symbol);
    }
  }

  const symbolsByAddress = new Map();
  for (const symbol of symbols) {
    symbolsByAddress.set(symbol.value, [...(symbolsByAddress.get(symbol.value) || []), symbol]);
  }
  const importedSymbolsByAddress = new Map();
  for (const symbol of importedSymbols) {
    importedSymbolsByAddress.set(
      symbol.value,
      [...(importedSymbolsByAddress.get(symbol.value) || []), symbol],
    );
  }

  const textSection = sections.find((section) => section.name === '.text');
  const fileOffsetToVirtualAddress = textSection.address - textSection.fileOffset;

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress &&
        address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + (address - segment.virtualAddress) : -1;
  }

  function readVirtual(address, size) {
    const fileOffset = virtualToFileOffset(address);
    if (fileOffset < 0 || fileOffset + size > buffer.length) {
      throw new Error(`${id}: ${hex(address)} + ${size} outside file-backed segments`);
    }
    return buffer.subarray(fileOffset, fileOffset + size);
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

  function symbolNamesAt(address) {
    return [...new Set([
      ...(symbolsByAddress.get(address) || []),
      ...(importedSymbolsByAddress.get(address) || []),
    ].map((symbol) => symbol.name))].sort();
  }

  function symbolByName(name) {
    const matches = symbols.filter((symbol) => symbol.name === name);
    assert(`${id}_symbol_${name}_count`, matches.length === 1, `${matches.length} == 1`);
    return matches[0];
  }

  return {
    id,
    buffer,
    segments,
    sections,
    textSection,
    fileOffsetToVirtualAddress,
    symbols,
    symbolsByAddress,
    symbolNamesAt,
    symbolByName,
    virtualToFileOffset,
    readVirtual,
    ownerOf,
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
    target =
      fileOffsetToVirtualAddress +
      cursor +
      displacement;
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
    if ([0x07, 0x17, 0x1f].includes(opcode)) clearsTracking = false;
  } else if (opcode <= 0x3b && (opcode & 7) < 4) {
    const operationIndex = opcode >> 3;
    const lowWidth = (opcode & 1) === 0 ? 1 : width;
    decodeModRm(lowWidth, 'read', lowWidth);
    if (operationIndex === 7) {
      mnemonic = 'cmp';
      comparison = { kind: 'cmp', width: lowWidth, immediate: null };
      if (memoryAccess) memoryAccess.mode = 'read';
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
  } else if ([0x3c].includes(opcode) || [0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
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
    const operationIndex = modrm.regField;
    if (operationIndex === 7) {
      mnemonic = 'cmp';
      comparison = { kind: 'cmp', width: 1, immediate };
    } else {
      mnemonic = `group1-${operationIndex}`;
      if (memoryAccess) memoryAccess.mode = 'readwrite';
    }
  } else if (opcode === 0x81 || opcode === 0x83) {
    decodeModRm(width, 'read', width);
    readImmediate(opcode === 0x83 ? 1 : width);
    if (opcode === 0x83) {
      immediate = signed8(immediate);
      immediateSize = 1;
    }
    const operationIndex = modrm.regField;
    const operationNames = ['add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp'];
    mnemonic = operationNames[operationIndex] || `group1-${operationIndex}`;
    if (operationIndex === 7) {
      comparison = { kind: 'cmp', width, immediate };
    } else if ([0, 5].includes(operationIndex) && modrm.mod === 3 && width === 4) {
      pointerArithmetic = {
        operation: operationNames[operationIndex],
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
  } else if ([0xce, 0xcf].includes(opcode)) {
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
    const groupedWidth = decodeModRm(width, 'read', width);
    if (modrm.regField <= 1) {
      readImmediate(groupedWidth);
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

function decodeSpan(elf, address, size) {
  const fileOffset = elf.virtualToFileOffset(address);
  assert(`${elf.id}_decode_span_mapped_${hex(address)}`, fileOffset >= 0, hex(address));
  const end = fileOffset + size;
  const instructions = [];
  const invalidEntries = [];
  let position = fileOffset;
  let invalidInstructions = 0;
  while (position < end) {
    const instruction = decodeInstruction(elf.buffer, position, elf.fileOffsetToVirtualAddress);
    if (!instruction.valid) {
      invalidInstructions += 1;
      invalidEntries.push({
        address: hex(instruction.address),
        bytes: instruction.bytes.toString('hex'),
        previous: instructions.length > 0
          ? {
              address: hex(instructions[instructions.length - 1].address),
              bytes: instructions[instructions.length - 1].bytes.toString('hex'),
            }
          : null,
      });
    }
    instructions.push(instruction);
    position += instruction.length;
  }
  return {
    instructions,
    invalidInstructions,
    invalidEntries,
    exactBoundary: position === end,
    byteCount: size,
  };
}

function assertDecodedIntegrity(elf, label, decoded, symbol) {
  const instructionAddresses = new Set(
    decoded.instructions.map((instruction) => instruction.address),
  );
  const start = symbol.value;
  const end = start + symbol.size;
  const misalignedJumpTargets = [];
  const unresolvedCallTargets = [];
  for (const instruction of decoded.instructions) {
    if (
      (instruction.controlFlow === 'conditional' ||
        instruction.controlFlow === 'unconditional') &&
      instruction.target !== null &&
      instruction.target >= start &&
      instruction.target < end &&
      !instructionAddresses.has(instruction.target)
    ) {
      misalignedJumpTargets.push({
        site: hex(instruction.address),
        target: hex(instruction.target),
      });
    }
    if (
      instruction.controlFlow === 'call' &&
      elf.symbolNamesAt(instruction.target).length === 0
    ) {
      unresolvedCallTargets.push({
        site: hex(instruction.address),
        target: hex(instruction.target),
      });
    }
  }
  assert(
    `${elf.id}_decode_integrity_${label}`,
    misalignedJumpTargets.length === 0 && unresolvedCallTargets.length === 0,
    JSON.stringify({ misalignedJumpTargets, unresolvedCallTargets }),
  );
}

const CALL_CATEGORIES = [
  ['queue-commit', /commit_addto_queue/u],
  ['memory-copy', /^(l?mem(cpy|move|set)|strncpy|strlcpy|bcopy)$/u],
  ['logging-or-format', /^(nwlog|vfprintf|snprintf|sprintf|printf|log_)/u],
  ['notification', /^(send_|gsend_|notify_)/u],
  ['constructor', /^(G?Do[A-Z])/u],
  ['lookup', /^(find_|get_char|get_spawn|get_session|get_guild|get_group)/u],
  ['persistence', /(save|load|read_|update_|insert_|delete_|request_save|process_save)/u],
  ['timer-or-random', /(time|rand|pulse)/u],
  ['string-resource', /(string_|load_string)/u],
  ['analysis-hook', /^(mcount|monstartup)/u],
];

function classifyCall(elf, target) {
  const names = elf.symbolNamesAt(target);
  const plainNames = names.map((name) => name.replace(/@@.*$/u, ''));
  for (const [category, pattern] of CALL_CATEGORIES) {
    if (plainNames.some((name) => pattern.test(name))) return category;
  }
  const section = elf.sections.find(
    (candidate) =>
      target >= candidate.address && target < candidate.address + candidate.size,
  );
  if (section?.name === '.plt' || section?.name === '.plt.sec') return 'plt-import';
  if (target >= elf.textSection.address && target < elf.textSection.address + elf.textSection.size) {
    return 'internal-helper';
  }
  if (plainNames.length > 0) return 'external-symbol';
  return 'unresolved';
}

function makeConstructorCandidateSet(elf) {
  const magic = Buffer.from('66c740048cb3', 'hex');
  const occurrences = [];
  let position = 0;
  const textStart = elf.textSection.fileOffset;
  const textEnd = textStart + elf.textSection.size;
  while ((position = elf.buffer.indexOf(magic, position)) !== -1) {
    if (position >= textStart && position < textEnd) {
      occurrences.push(position);
    }
    position += 1;
  }
  const owners = new Map();
  for (const fileOffset of occurrences) {
    const address = elf.fileOffsetToVirtualAddress + fileOffset;
    const owner = elf.ownerOf(address);
    assert(`${elf.id}_magic_owner_${hex(address)}`, Boolean(owner), `${hex(address)} owner`);
    if (!owners.has(owner.value)) owners.set(owner.value, { symbol: owner, offsets: [] });
    owners.get(owner.value).offsets.push(address);
  }
  for (const { symbol, offsets } of owners.values()) {
    assert(`${elf.id}_magic_single_${symbol.name}`, offsets.length === 1, `${offsets.length} == 1`);
    assert(
      `${elf.id}_magic_symbol_prefix_${symbol.name}`,
      symbol.name.startsWith('Do') || symbol.name.startsWith('GDo'),
      symbol.name,
    );
  }
  return {
    occurrenceCount: occurrences.length,
    owners: [...owners.values()].sort((left, right) => left.symbol.value - right.symbol.value),
  };
}

function dynamicTermSignature(term) {
  if (term.constant !== undefined) return null;
  const widthName = term.width === 1 ? 'u8' : 'u16';
  return `${widthName}(arg2+${hex(term.offset, 2)})`;
}

function dynamicFormula(rule) {
  return rule.terms
    .map((term) => {
      if (term.constant !== undefined) return hex(term.constant, 2);
      const base = dynamicTermSignature(term);
      return term.scale && term.scale !== 1 ? `${base}*${term.scale}` : base;
    })
    .join(' + ');
}

function dynamicBounds(rule) {
  let base = 0;
  let naturalMax = 0;
  for (const term of rule.terms) {
    if (term.constant !== undefined) {
      base += term.constant;
      naturalMax += term.constant;
    } else {
      const scale = term.scale || 1;
      naturalMax += (term.width === 1 ? 0xff : 0xffff) * scale;
    }
  }
  return { base, naturalMax };
}

const DYNAMIC_LENGTH_RULES = [
  ['gamed', 'DoChannelMsg', 0xa008, [2, 0x12, 1, 0x28], '8b55fc8b450c668b401283c02866894206'],
  ['gamed', 'DoChannelMsg2', 0xa076, [2, 0x12, 1, 0x34], '8b55fc8b450c668b401283c03466894206'],
  ['gamed', 'DoMsgString', 0xa077, [2, 0x10, 1, 0x12], '8b55fc8b450c668b401083c01266894206'],
  ['gamed', 'DoMsgString2', 0xa081, [2, 0x12, 1, 0x12], '8b55fc8b450c668b401283c01266894206'],
  ['gamed', 'DoReportProcess', 0xa08f, [2, 0x2c, 1, 0x2a], '8b55fc8b450c668b402c83c02a66894206'],
  ['gamed', 'GDoGuildInfoMemberS', 0xa03c, [1, 0x0f, 32, 0x0c], '8b55fc8b450c0fb6400f89c0c1e00583c00c66894206'],
  ['gamed', 'GDoGuildInfoMemberS97', 0xa08a, [1, 0x0f, 42, 0x0c], '8b4dfc8b450c0fb6500f89d0c1e00201d0c1e00201d0d1e083c00c66894106'],
  ['gamed', 'GDoGuildInfoMemberL', 0xa03d, [1, 0x0f, 96, 0x0c], '8b4dfc8b450c0fb6500f89d0d1e001d0c1e00583c00c66894106'],
  ['gamed', 'GDoGuildInfoMemberL97', 0xa08b, [1, 0x0f, 26, 0x0c], '8b4dfc8b450c0fb6500f89d0d1e001d0c1e00201d0c1e00201d0d1e083c00c66894106'],
  ['gamed', 'GDoGuildMemberStatus', 0xa033, [1, 0x13, 4, 0x10], '8b55fc8b450c0fb640136bc00483c01066894206'],
  ['gamed', 'GDoGuildMemberAdd', 0xa03a, [1, 0x2c, 4, 0x2c], '8b55fc8b450c0fb6402c6bc00483c02c66894206'],
  ['gamed', 'GDoGuildMemberAdd97', 0xa089, [1, 0x36, 4, 0x36], '8b55fc8b450c0fb640366bc00483c03666894206'],
  ['gamed', 'GDoGuildMemberDelete', 0xa03f, [1, 0x11, 4, 0x10], '8b55fc8b450c0fb640116bc00483c01066894206'],
  ['gamed', 'GDoChannelMsgMultiDest', 0xa034, [1, 0x25, 4, 2, 0x26, 1, 0x24], '8b4dfc8b450c0fb640256bd0048b450c668b40268d041083c02466894106'],
  ['gamed', 'GDoChannelMsgMultiDest2', 0xa080, [1, 0x30, 4, 2, 0x32, 1, 0x30], '8b4dfc8b450c0fb640306bd0048b450c668b40328d041083c03066894106'],
  ['gamed', 'GDoGuildBoard', 0xa036, [1, 0x08, 4, 2, 0x0a, 1, 0x09], '8b4dfc8b450c0fb640086bd0048b450c668b400a8d041083c00966894106'],
  ['zoned', 'GDoUpReportProcessList', 0xa08e, [2, 0x2c, 1, 0x2a], '8b55fc8b450c668b402c83c02a66894206'],
  ['zoned', 'DoReportProcess', 0x0187, [2, 0x28, 1, 0x26], '8b55fc8b450c668b402883c02666894206'],
  ['zoned', 'DoNotifySkillInfo', 0x012b, [2, 0x0e, 1, 0x0c], '8b55fc8b450c668b400e83c00c66894206'],
  ['zoned', 'DoUpdateSkill', 0x0043, [2, 0x12, 1, 0x10], '8b55fc8b450c668b401283c01066894206'],
  ['zoned', 'DoProvideQuestDetail', 0x0195, [1, 0x1e, 1, 1, 0x1f, 1, 0x1c], '8b4dfc8b450c660fb6501e8b450c660fb6401f8d041083c01c66894106'],
  ['zoned', 'DoPlayerRunningQuest', 0x0191, [1, 0x42, 1, 1, 0x43, 1, 0x40], '8b4dfc8b450c660fb650428b450c660fb640438d041083c04066894106'],
  ['zoned', 'DoPlayerRunningQuestStep', 0x0192, [2, 0x12, 1, 0x11], '8b55fc8b450c668b401283c01166894206'],
  ['zoned', 'DoPlayerDoneQuest', 0x0190, [1, 0x42, 1, 1, 0x43, 1, 0x40], '8b4dfc8b450c660fb650428b450c660fb640438d041083c04066894106'],
  ['zoned', 'DoAutoRegisterQuest', 0x019d, [1, 0x42, 1, 1, 0x43, 1, 0x40], '8b4dfc8b450c660fb650428b450c660fb640438d041083c04066894106'],
  ['zoned', 'DoQuestStepAnswer', 0x0199, [1, 0x08, 1, 1, 0x09, 1, 1, 0x0a, 1, 1, 0x0b, 1, 1, 0x0c, 1, 0x0c], '8b4dfc8b450c660fb650088b450c660fb6400901c28b450c660fb6400a01c28b450c660fb6400b01c28b450c660fb6400c8d041083c00c66894106'],
  ['zoned', 'DoVisibilityHint', 0x0055, [1, 0x09, 2, 0x06], '8b55fc8b450c0fb640096bc00283c00666894206'],
  ['zoned', 'DoUpdatePlayerFaction', 0x00c5, [2, 0x08, 1, 0x06], '8b55fc8b450c668b400883c00666894206'],
  ['zoned', 'GDoUpChannelMsg', 0xa007, [2, 0x12, 1, 0x28], '8b55fc8b450c668b401283c02866894206'],
  ['zoned', 'GDoUpChannelMsg2', 0xa07f, [2, 0x12, 1, 0x34], '8b55fc8b450c668b401283c03466894206'],
  ['zoned', 'DoChannelMsg', 0x0023, [2, 0x0e, 1, 0x24], '8b55fc8b450c668b400e83c02466894206'],
  ['zoned', 'DoChannelMsg2', 0x00fc, [2, 0x0e, 1, 0x30], '8b55fc8b450c668b400e83c03066894206'],
  ['zoned', 'DoMsgString', 0x00ca, [2, 0x08, 1, 0x0e], '8b55fc8b450c668b400883c00e66894206'],
  ['zoned', 'DoMsgString2', 0x014d, [2, 0x0e, 1, 0x0e], '8b55fc8b450c668b400e83c00e66894206'],
  ['zoned', 'DoGuildInfoMemberS', 0x00d5, [1, 0x0b, 32, 0x08], '8b55fc8b450c0fb6400b89c0c1e00583c00866894206'],
  ['zoned', 'DoGuildInfoMemberS97', 0x0181, [1, 0x0b, 42, 0x08], '8b4dfc8b450c0fb6500b89d0c1e00201d0c1e00201d0d1e083c00866894106'],
  ['zoned', 'DoGuildInfoMemberL', 0x00d6, [1, 0x0b, 96, 0x08], '8b4dfc8b450c0fb6500b89d0d1e001d0c1e00583c00866894106'],
  ['zoned', 'DoGuildInfoMemberL97', 0x0182, [1, 0x0b, 26, 0x08], '8b4dfc8b450c0fb6500b89d0d1e001d0c1e00201d0c1e00201d0d1e083c00866894106'],
].map(([process, symbol, opcode, flatTerms, anchorHex], index) => {
  if (flatTerms.length % 3 !== 1) {
    throw new Error(`invalid dynamic term encoding for ${process}:${symbol}`);
  }
  const terms = [];
  for (let cursor = 0; cursor < flatTerms.length - 1; cursor += 3) {
    terms.push({
      width: flatTerms[cursor],
      offset: flatTerms[cursor + 1],
      scale: flatTerms[cursor + 2],
    });
  }
  terms.push({ constant: flatTerms[flatTerms.length - 1] });
  const rule = {
    id: `DL-${String(index + 1).padStart(2, '0')}`,
    process,
    symbol,
    opcode: opcodeHex(opcode),
    opcodeValue: opcode,
    terms,
    anchorHex,
  };
  rule.formula = dynamicFormula(rule);
  const bounds = dynamicBounds(rule);
  rule.baseDeclaredLengthBytes = bounds.base;
  rule.naturalMaxDeclaredLengthBytes = bounds.naturalMax;
  rule.wireTotalBytesFormula = `(${rule.formula}) + 4`;
  rule.payloadBytesFormula = `(${rule.formula}) - 4`;
  return rule;
});

const dynamicRuleByKey = new Map(
  DYNAMIC_LENGTH_RULES.map((rule) => [`${rule.process}:${rule.symbol}`, rule]),
);

function resolveCallSymbol(elf, name) {
  return elf.symbols.find((symbol) => symbol.name === name) || null;
}

function findPushImmediateBeforeCall(instructions, callIndex) {
  let start = 0;
  for (let index = callIndex - 1; index >= 0; index -= 1) {
    if (instructions[index].controlFlow) {
      start = index + 1;
      break;
    }
  }
  const pushImmediates = [];
  for (let index = start; index < callIndex; index += 1) {
    const instruction = instructions[index];
    if ((instruction.opcode === 0x68 || instruction.opcode === 0x6a) && instruction.immediate !== null) {
      pushImmediates.push({
        site: instruction.address,
        value: instruction.immediate,
        patternHex: instruction.bytes.toString('hex'),
      });
    }
  }
  return pushImmediates;
}

function extractConstructor(elf, symbol, e86SchemaMap) {
  const decoded = decodeSpan(elf, symbol.value, symbol.size);
  assert(
    `${elf.id}_constructor_decode_${symbol.name}`,
    decoded.invalidInstructions === 0 && decoded.exactBoundary,
    `invalid=${decoded.invalidInstructions} exact=${decoded.exactBoundary} entries=${JSON.stringify(decoded.invalidEntries.slice(0, 5))}`,
  );
  assertDecodedIntegrity(elf, `constructor_${symbol.name}`, decoded, symbol);
  const instructions = decoded.instructions;
  const headerStores = instructions.filter(
    (instruction) =>
      instruction.opcode === 0xc7 &&
      instruction.prefix66 &&
      instruction.modrm?.isMemory &&
      instruction.modrm.baseReg === 0 &&
      instruction.modrm.indexReg === null &&
      instruction.immediate !== null,
  );
  const magicStores = headerStores.filter((instruction) => instruction.modrm.displacement === 4);
  const lengthStores = headerStores.filter((instruction) => instruction.modrm.displacement === 6);
  const opcodeStores = headerStores.filter((instruction) => instruction.modrm.displacement === 8);
  assert(
    `${elf.id}_constructor_header_stores_${symbol.name}`,
    magicStores.length === 1 && opcodeStores.length === 1 && lengthStores.length <= 1,
    `magic=${magicStores.length} opcode=${opcodeStores.length} length=${lengthStores.length}`,
  );
  assert(
    `${elf.id}_constructor_magic_${symbol.name}`,
    magicStores[0].immediate === 0xb38c,
    hex(magicStores[0].immediate, 4),
  );

  const opcode = opcodeStores[0].immediate & 0xffff;
  const fixedLength = lengthStores.length === 1 ? lengthStores[0].immediate & 0xffff : null;
  const magicFileOffset = elf.virtualToFileOffset(symbol.value);
  const body = elf.buffer.subarray(magicFileOffset, magicFileOffset + symbol.size);
  const bodyHex = body.toString('hex');
  const magicPattern = magicStores[0].bytes.toString('hex');

  const calls = [];
  let queueCommit = null;
  let dataCopy = null;
  let timecodeCall = null;
  for (let index = 0; index < instructions.length; index += 1) {
    const instruction = instructions[index];
    if (instruction.controlFlow !== 'call' || instruction.target === null) continue;
    const names = elf.symbolNamesAt(instruction.target);
    const call = {
      site: hex(instruction.address),
      target: hex(instruction.target),
      targetAddress: instruction.target,
      symbols: names,
      category: classifyCall(elf, instruction.target),
      bytes: instruction.bytes.toString('hex'),
    };
    calls.push(call);
    if (names.some((name) => name.includes('commit_addto_queue'))) queueCommit = call;
    if (names.some((name) => name === 'lmemcpy')) {
      const pushes = findPushImmediateBeforeCall(instructions, index);
      assert(
        `${elf.id}_constructor_copy_push_${symbol.name}`,
        pushes.length === 1,
        `push immediates=${pushes.length}`,
      );
      dataCopy = {
        ...call,
        capacityBytes: pushes[0].value,
        capacityPushSite: hex(pushes[0].site),
        capacityPattern: pushes[0].patternHex,
      };
    }
    if (names.some((name) => name === 'get_timecode')) timecodeCall = call;
  }
  assert(
    `${elf.id}_constructor_commit_${symbol.name}`,
    Boolean(queueCommit),
    'commit_addto_queue missing',
  );

  let headerMode;
  let dynamicRule = null;
  let headerLength;
  let wireTotalBytes;
  let payloadBytes;
  let copyMode;
  if (fixedLength !== null) {
    headerMode = 'fixed';
    headerLength = fixedLength;
    wireTotalBytes = fixedLength + 4;
    payloadBytes = fixedLength - 4;
    if (dataCopy) {
      copyMode = 'lmemcpy-fixed';
      assert(
        `${elf.id}_constructor_copy_equals_wire_${symbol.name}`,
        dataCopy.capacityBytes === wireTotalBytes,
        `${dataCopy.capacityBytes} == ${wireTotalBytes}`,
      );
    } else if (payloadBytes === 0) {
      copyMode = 'header-only';
    } else {
      copyMode = 'manual-field-writes';
    }
  } else {
    headerMode = 'computed';
    dynamicRule = dynamicRuleByKey.get(`${elf.id}:${symbol.name}`);
    assert(
      `${elf.id}_constructor_dynamic_rule_${symbol.name}`,
      Boolean(dynamicRule),
      'dynamic length rule exists',
    );
    assert(
      `${elf.id}_constructor_dynamic_opcode_${symbol.name}`,
      dynamicRule.opcodeValue === opcode,
      `${hex(dynamicRule.opcodeValue, 4)} == ${hex(opcode, 4)}`,
    );
    assert(
      `${elf.id}_constructor_dynamic_anchor_${symbol.name}`,
      countOccurrences(bodyHex, dynamicRule.anchorHex) === 1,
      `${countOccurrences(bodyHex, dynamicRule.anchorHex)} == 1`,
    );
    assert(
      `${elf.id}_constructor_dynamic_copy_${symbol.name}`,
      Boolean(dataCopy),
      'dynamic constructor must call lmemcpy',
    );
    headerLength = dynamicRule.formula;
    wireTotalBytes = dynamicRule.wireTotalBytesFormula;
    payloadBytes = dynamicRule.payloadBytesFormula;
    copyMode = 'lmemcpy-computed-length';
  }

  const e86 = e86SchemaMap.get(`${elf.id}:${symbol.name}`) || null;
  let e86Match = null;
  let e86Correction = null;
  if (e86) {
    let e86HeaderLengthMatch;
    if (headerMode === 'fixed') {
      e86HeaderLengthMatch = String(e86.headerLength).toLowerCase() === hex(headerLength, 4);
    } else {
      const expectedDynamic = {
        'zoned:DoMsgString': { width: 2, offset: 0x08, addend: 0x0e },
        'zoned:DoMsgString2': { width: 2, offset: 0x0e, addend: 0x0e },
      }[`${elf.id}:${symbol.name}`];
      const expectedTerms = expectedDynamic
        ? [
            { width: expectedDynamic.width, offset: expectedDynamic.offset, scale: 1 },
            { constant: expectedDynamic.addend },
          ]
        : null;
      e86HeaderLengthMatch =
        Boolean(expectedTerms) &&
        JSON.stringify(dynamicRule.terms) === JSON.stringify(expectedTerms);
    }
    const encodedE86CopyCapacity = parseE86CopyPatternCapacity(e86.copyPattern);
    const copyPatternMatches = e86.copyPattern === dataCopy?.capacityPattern;
    const fixedCapacityDeclaredMatch = headerMode === 'fixed'
      ? e86.fixedCopyBytes === dataCopy?.capacityBytes
      : true;
    const dynamicCapacityDeclaredMatch = headerMode === 'computed'
      ? e86.fixedCopyBytes === dataCopy?.capacityBytes
      : true;
    e86Match = {
      opcode: e86.opcode === opcodeHex(opcode),
      headerMode: e86.headerMode === headerMode,
      headerLength: e86HeaderLengthMatch,
      copyPattern: copyPatternMatches,
      encodedCopyCapacity: encodedE86CopyCapacity === dataCopy?.capacityBytes,
      declaredFixedCopyBytes: fixedCapacityDeclaredMatch,
    };
    assert(
      `${elf.id}_e86_constructor_match_${symbol.name}`,
      e86Match.opcode &&
        e86Match.headerMode &&
        e86Match.headerLength &&
        e86Match.copyPattern &&
        e86Match.encodedCopyCapacity &&
        e86Match.declaredFixedCopyBytes,
      JSON.stringify(e86Match),
    );
    if (!dynamicCapacityDeclaredMatch) {
      e86Correction = {
        process: elf.id,
        symbol: symbol.name,
        field: 'fixedCopyBytes/dynamicMessageRules.copyBoundBytes',
        e86DeclaredValue: e86.fixedCopyBytes,
        actualDecodedCopyCapacityBytes: dataCopy.capacityBytes,
        e86CopyPattern: e86.copyPattern,
        e86EncodedCopyCapacity: encodedE86CopyCapacity,
        e86EncodedCopyCapacityMatches: encodedE86CopyCapacity === dataCopy.capacityBytes,
        correctionScope:
          'declared scalar field only; constructor instruction and copyPattern decode to the corrected capacity',
      };
    }
  }

  return {
    process: elf.id,
    symbol: symbol.name,
    address: hex(symbol.value),
    addressValue: symbol.value,
    symbolSize: symbol.size,
    spanSha256: sha256(body),
    entryFirst16Hex: body.subarray(0, Math.min(16, body.length)).toString('hex'),
    opcode: opcodeHex(opcode),
    opcodeValue: opcode,
    headerMode,
    headerLength,
    wireTotalBytes,
    payloadBytes,
    copyMode,
    copyCapacityBytes: dataCopy?.capacityBytes ?? null,
    dynamicRuleId: dynamicRule?.id ?? null,
    dynamicFormula: dynamicRule?.formula ?? null,
    magicPattern,
    lengthPattern: lengthStores[0]?.bytes.toString('hex') ?? dynamicRule?.anchorHex ?? null,
    opcodePattern: opcodeStores[0].bytes.toString('hex'),
    copyPattern: dataCopy ? dataCopy.capacityPattern : null,
    headerStores: {
      magicSite: hex(magicStores[0].address),
      lengthSite: lengthStores[0] ? hex(lengthStores[0].address) : null,
      opcodeSite: hex(opcodeStores[0].address),
    },
    sendPath: {
      queueCommit,
      dataCopy,
      timecodeCall,
      calls,
    },
    baseline: e86 ? 'E86' : 'E95-remainder',
    e86Match,
    e86Correction,
  };
}

function parseE86CopyPatternCapacity(patternHex) {
  if (!patternHex) return null;
  const bytes = Buffer.from(patternHex, 'hex');
  if (bytes[0] === 0x68 && bytes.length === 5) return bytes.readUInt32LE(1);
  if (bytes[0] === 0x6a && bytes.length === 2) return bytes[1];
  return null;
}

function buildConstructorBaseline(elfs, e86Schema) {
  const e86SchemaMap = new Map(
    e86Schema.constructors.map((entry) => [`${entry.process}:${entry.symbol}`, entry]),
  );
  assert('e86_schema_constructor_count', e86Schema.constructors.length === 40, `${e86Schema.constructors.length} == 40`);
  const constructors = [];
  const e86Corrections = [];
  const candidates = new Map();
  for (const spec of binarySpecs) {
    const elf = elfs.get(spec.id);
    const candidateSet = makeConstructorCandidateSet(elf);
    candidates.set(spec.id, candidateSet);
    for (const { symbol } of candidateSet.owners) {
      const constructor = extractConstructor(elf, symbol, e86SchemaMap);
      constructors.push(constructor);
      if (constructor.e86Correction) e86Corrections.push(constructor.e86Correction);
    }
  }

  const expectedCandidateCounts = { accountd: 6, gamed: 67, zoned: 350 };
  const expectedBaselineCounts = { accountd: 5, gamed: 4, zoned: 31 };
  for (const [process, expected] of Object.entries(expectedCandidateCounts)) {
    const actual = constructors.filter((entry) => entry.process === process).length;
    assert(`constructors_count_${process}`, actual === expected, `${actual} == ${expected}`);
    const occurrences = candidates.get(process).occurrenceCount;
    assert(`constructor_magic_occurrences_${process}`, occurrences === expected, `${occurrences} == ${expected}`);
  }
  for (const [process, expected] of Object.entries(expectedBaselineCounts)) {
    const actual = constructors.filter(
      (entry) => entry.process === process && entry.baseline === 'E86',
    ).length;
    assert(`e86_baseline_count_${process}`, actual === expected, `${actual} == ${expected}`);
  }
  assert('constructors_total_423', constructors.length === 423, `${constructors.length} == 423`);
  assert(
    'constructors_e86_40',
    constructors.filter((entry) => entry.baseline === 'E86').length === 40,
    '40',
  );
  assert(
    'constructors_remainder_383',
    constructors.filter((entry) => entry.baseline === 'E95-remainder').length === 383,
    '383',
  );
  assert(
    'constructors_fixed_385',
    constructors.filter((entry) => entry.headerMode === 'fixed').length === 385,
    '385',
  );
  assert(
    'constructors_dynamic_38',
    constructors.filter((entry) => entry.headerMode === 'computed').length === 38,
    '38',
  );
  assert(
    'constructors_lmemcpy_421',
    constructors.filter((entry) => Boolean(entry.copyCapacityBytes)).length === 421,
    '421',
  );

  const seenKeys = new Set();
  const seenOpcodes = new Set();
  for (const entry of constructors) {
    const key = `${entry.process}:${entry.symbol}`;
    const opcodeKey = `${entry.process}:${entry.opcode}`;
    assert(`constructor_key_unique_${key}`, !seenKeys.has(key), key);
    assert(`constructor_process_opcode_unique_${opcodeKey}`, !seenOpcodes.has(opcodeKey), opcodeKey);
    seenKeys.add(key);
    seenOpcodes.add(opcodeKey);
  }
  const globalOpcodes = new Set(constructors.map((entry) => entry.opcode));
  assert(
    'constructors_global_opcode_unique',
    globalOpcodes.size === constructors.length,
    `${globalOpcodes.size} == ${constructors.length}`,
  );
  assert(
    'e86_dynamic_copy_capacity_correction_count',
    e86Corrections.length === 1 &&
      e86Corrections[0].process === 'zoned' &&
      e86Corrections[0].symbol === 'DoMsgString2' &&
      e86Corrections[0].e86DeclaredValue === 500 &&
      e86Corrections[0].actualDecodedCopyCapacityBytes === 492,
    JSON.stringify(e86Corrections),
  );

  return { candidates, constructors, globalOpcodes, e86Corrections };
}

const PRIMARY_CHAIN_SPECS = [
  { process: 'accountd', opcode: 0x8022, handler: 'DoUpLogin', contract: 'login' },
  { process: 'accountd', opcode: 0x8023, handler: 'DoUpGetServerList99', contract: 'serverList' },
  { process: 'zoned', opcode: 0x8024, handler: 'DoUpGetCharList2', contract: 'characterListCreateDelete.getCharList2' },
  { process: 'zoned', opcode: 0x8025, handler: 'DoUpCreateChar', contract: 'characterListCreateDelete.createChar' },
  { process: 'zoned', opcode: 0x8026, handler: 'DoUpDeleteChar', contract: 'characterListCreateDelete.deleteChar' },
  { process: 'zoned', opcode: 0x8341, handler: 'DoUpCreateChar2', contract: 'characterListCreateDelete.createChar2' },
  { process: 'zoned', opcode: 0x8001, handler: 'DoUpEnterZone', contract: 'enterZone.basic' },
  { process: 'zoned', opcode: 0x8066, handler: 'DoUpEnterZone2', contract: 'enterZone.certified' },
  { process: 'zoned', opcode: 0x8005, handler: 'DoUpChangeVector', contract: 'movement' },
  { process: 'zoned', opcode: 0x8006, handler: 'DoUpStartAttack', contract: 'combat.attack' },
  { process: 'zoned', opcode: 0x8007, handler: 'DoUpStartCast', contract: 'combat.cast' },
  { process: 'zoned', opcode: 0x8345, handler: 'DoUpReplyPopUp', contract: 'popupAndDisconnect.replyPopup' },
  { process: 'zoned', opcode: 0x8028, handler: 'DoUpDisconnect', contract: 'popupAndDisconnect.disconnect' },
  { process: 'zoned', opcode: 0x8031, handler: 'DoUpSavePlayer', contract: 'popupAndDisconnect.savePlayer' },
  { process: 'gamed', opcode: 0xa001, handler: 'DoUpZoneStatus', contract: 'gamedControl.zoneStatus' },
  { process: 'gamed', opcode: 0xa099, handler: 'DoUpMoveServer', contract: 'gamedControl.moveServer' },
  { process: 'gamed', opcode: 0xa003, handler: 'DoUpEnterZone', contract: 'gamedControl.gamedEnterZone' },
];

function buildHandlerRegistry(elfs, registry, e85Evidence) {
  const primaryByKey = new Map();
  for (const spec of PRIMARY_CHAIN_SPECS) {
    const key = `${spec.process}:${spec.handler}`;
    assert(`primary_handler_key_unique_${key}`, !primaryByKey.has(key), key);
    primaryByKey.set(key, spec);
    const registered = registry.processes[spec.process].registered.find(
      (entry) => entry.opcodeValue === spec.opcode,
    );
    assert(
      `primary_handler_registration_${key}`,
      Boolean(registered?.handlers.some((handler) => handler.name === spec.handler)),
      `${opcodeHex(spec.opcode)} -> ${spec.handler}`,
    );
  }
  assert('primary_handler_count_17', primaryByKey.size === 17, `${primaryByKey.size} == 17`);
  const e85Text = JSON.stringify(e85Evidence.mainChainContracts);
  for (const spec of PRIMARY_CHAIN_SPECS) {
    assert(
      `primary_contract_evidence_${spec.process}_${spec.handler}`,
      e85Text.includes(spec.handler) || e85Text.includes(opcodeHex(spec.opcode)),
      spec.contract,
    );
  }

  const handlers = [];
  const perProcess = {};
  for (const spec of binarySpecs) {
    const elf = elfs.get(spec.id);
    const processRegistry = registry.processes[spec.id];
    const byName = new Map();
    for (const entry of processRegistry.registered) {
      for (let index = 0; index < entry.handlers.length; index += 1) {
        const handler = entry.handlers[index];
        if (!byName.has(handler.name)) {
          byName.set(handler.name, {
            handler,
            references: [],
          });
        }
        byName.get(handler.name).references.push({
          opcode: entry.opcode,
          opcodeValue: entry.opcodeValue,
          chainPosition: index + 1,
          chainLength: entry.handlers.length,
          chainKind: entry.chainKind,
        });
      }
    }
    perProcess[spec.id] = {
      registeredOpcodes: processRegistry.registered.length,
      uniqueHandlers: byName.size,
      handlerReferences: processRegistry.registered.reduce(
        (sum, entry) => sum + entry.handlers.length,
        0,
      ),
    };
    for (const [name, { handler, references }] of byName) {
      const symbol = elf.symbolByName(name);
      assert(`handler_symbol_address_${spec.id}_${name}`, symbol.value === handler.address, hex(handler.address));
      assert(`handler_symbol_size_${spec.id}_${name}`, symbol.size === handler.symbolSize, `${handler.symbolSize}`);
      handlers.push({
        process: spec.id,
        handler: name,
        symbol,
        references: references.sort(
          (left, right) => left.opcodeValue - right.opcodeValue || left.chainPosition - right.chainPosition,
        ),
      });
    }
  }

  assert('handler_total_unique_294', handlers.length === 294, `${handlers.length} == 294`);
  assert('handler_refs_296', handlers.reduce((sum, entry) => sum + entry.references.length, 0) === 296, '296');
  assert('accountd_unique_handlers_3', perProcess.accountd.uniqueHandlers === 3, '3');
  assert('gamed_unique_handlers_60', perProcess.gamed.uniqueHandlers === 60, '60');
  assert('zoned_unique_handlers_231', perProcess.zoned.uniqueHandlers === 231, '231');
  assert(
    'handlers_primary_17',
    handlers.filter((entry) => primaryByKey.has(`${entry.process}:${entry.handler}`)).length === 17,
    '17',
  );

  return { handlers, perProcess, primaryByKey };
}

function createTrackerState() {
  return Array.from({ length: 8 }, () => null);
}

function cloneTrackerState(state) {
  return [...state];
}

function pointerValue(value) {
  return value && (value.kind === 'packet-pointer' || value.kind === 'session-pointer')
    ? value
    : null;
}

function scalarValue(value) {
  return value && (
    value.kind === 'packet-scalar' ||
    value.kind === 'session-scalar' ||
    value.kind === 'constant'
  )
    ? value
    : null;
}

function invalidateRegister(state, register) {
  if (register !== null && register >= 0 && register < 8) state[register] = null;
}

function invalidatePartialRegister(state, register, width) {
  if (register === null || register === undefined) return;
  if (width === 4) return;
  invalidateRegister(state, register);
}

function resolveMemoryValue(state, memory, options = {}) {
  if (!memory || memory.absolute || memory.indexReg !== null) return null;
  const baseValue = state[memory.baseReg];
  const pointer = pointerValue(baseValue);
  if (!pointer) return null;
  const effectiveOffset = pointer.offset + memory.displacement;
  if (!options.allowFrameArguments) return {
    kind: pointer.kind === 'packet-pointer' ? 'packet' : 'session',
    offset: effectiveOffset,
    width: memory.width,
  };
  if (
    baseValue.kind === 'packet-pointer' &&
    baseValue.offset === 0 &&
    memory.baseReg === 5 &&
    effectiveOffset !== 0
  ) {
    return null;
  }
  return {
    kind: pointer.kind === 'packet-pointer' ? 'packet' : 'session',
    offset: effectiveOffset,
    width: memory.width,
  };
}

function resolveDirectArgumentLoad(instruction) {
  const modrm = instruction.modrm;
  if (!modrm?.isMemory || modrm.baseReg !== 5 || modrm.indexReg !== null) return null;
  if (modrm.displacement === 0x0c) return { kind: 'packet-pointer', offset: 0 };
  if (modrm.displacement === 0x08) return { kind: 'session-pointer', offset: 0 };
  return null;
}

function expressionForRegister(register) {
  return ['eax', 'ecx', 'edx', 'ebx', 'esp', 'ebp', 'esi', 'edi'][register] || `r${register}`;
}

function extractHandlerMetadata(elf, handlerEntry, primarySpec) {
  const decoded = decodeSpan(elf, handlerEntry.symbol.value, handlerEntry.symbol.size);
  assert(
    `${elf.id}_handler_decode_${handlerEntry.handler}`,
    decoded.invalidInstructions === 0 && decoded.exactBoundary,
    `invalid=${decoded.invalidInstructions} exact=${decoded.exactBoundary} entries=${JSON.stringify(decoded.invalidEntries.slice(0, 5))}`,
  );
  assertDecodedIntegrity(
    elf,
    `handler_${handlerEntry.handler}`,
    decoded,
    handlerEntry.symbol,
  );
  const instructions = decoded.instructions;
  const startAddress = handlerEntry.symbol.value;
  const endAddress = startAddress + handlerEntry.symbol.size;
  const jumpTargets = new Set();
  for (const instruction of instructions) {
    if (
      instruction.target !== null &&
      instruction.controlFlow &&
      instruction.controlFlow !== 'call'
    ) {
      if (instruction.target >= startAddress && instruction.target < endAddress) {
        jumpTargets.add(instruction.target);
      }
    }
  }

  let state = createTrackerState();
  const packetAccesses = [];
  const sessionAccesses = [];
  const comparisons = [];
  const directCalls = [];
  const branchSites = [];
  const loopCandidates = [];
  const returnSites = [];
  const indirectControlTransfers = [];
  const leaders = new Set([startAddress]);
  let basicBlockCount = 0;
  let conditionalJumpCount = 0;
  let unconditionalJumpCount = 0;
  let backwardBranchCount = 0;

  const recordAccess = (target, site, width, mode, source = 'register-indirect') => {
    if (!target) return null;
    const record = {
      offset: target.offset,
      width,
      mode,
      site: hex(site),
      source,
    };
    if (target.kind === 'packet') packetAccesses.push(record);
    else sessionAccesses.push(record);
    return record;
  };

  const recordComparison = (source, offset, width, kind, immediate, site, comparedRegister = null) => {
    comparisons.push({
      source,
      offset,
      width,
      kind,
      immediate: immediate ?? null,
      comparedRegister,
      site: hex(site),
    });
  };

  const invalidateByInstruction = (instruction) => {
    const { opcode, opcode2, modrm, width } = instruction;
    if (opcode >= 0xb8 && opcode <= 0xbf) invalidatePartialRegister(state, opcode - 0xb8, width);
    if (opcode >= 0xb0 && opcode <= 0xb7) {
      const low = opcode - 0xb0;
      invalidateRegister(state, low < 4 ? low : low - 4);
    }
    if (opcode >= 0x40 && opcode <= 0x4f) invalidateRegister(state, opcode & 7);
    if (opcode >= 0x58 && opcode <= 0x5f) invalidateRegister(state, opcode - 0x58);
    if (opcode >= 0x91 && opcode <= 0x97) {
      invalidateRegister(state, 0);
      invalidateRegister(state, opcode - 0x90);
    }
    if (opcode === 0x0f && opcode2 === 0xaf) invalidateRegister(state, modrm?.regField ?? null);
    if (opcode === 0x0f && opcode2 >= 0x90 && opcode2 <= 0x9f) {
      if (modrm && !modrm.isMemory) invalidateRegister(state, modrm.rmReg);
    }
    if (opcode === 0x0f && opcode2 >= 0x40 && opcode2 <= 0x4f) {
      invalidateRegister(state, modrm?.regField ?? null);
    }
    if ([0x69, 0x6b, 0x0f].includes(opcode) && opcode !== 0x0f) {
      invalidateRegister(state, modrm?.regField ?? null);
    }
    if (opcode === 0x0f) return;
    if (opcode >= 0xc0 && opcode <= 0xd3) {
      if (modrm && !modrm.isMemory) invalidateRegister(state, modrm.rmReg);
      if (modrm && modrm.isMemory) invalidateRegister(state, modrm.regField);
    }
    if (opcode === 0xff && modrm && modrm.regField <= 1 && !modrm.isMemory) {
      invalidateRegister(state, modrm.rmReg);
    }
    if (opcode === 0xf6 || opcode === 0xf7) {
      if (modrm && !modrm.isMemory && modrm.regField >= 2) {
        invalidateRegister(state, modrm.rmReg);
        if (modrm.regField >= 4) invalidateRegister(state, 0);
      }
    }
    if (opcode === 0x63 && modrm && !modrm.isMemory) invalidateRegister(state, modrm.rmReg);
    if (opcode === 0x8f && modrm && !modrm.isMemory) invalidateRegister(state, modrm.rmReg);
    if (opcode === 0x91) invalidateRegister(state, 0);
    if (opcode === 0x98 || opcode === 0x99) {
      invalidateRegister(state, 0);
      if (opcode === 0x99) invalidateRegister(state, 2);
    }
  };

  for (let index = 0; index < instructions.length; index += 1) {
    const instruction = instructions[index];
    if (instruction.address !== startAddress && jumpTargets.has(instruction.address)) {
      state = createTrackerState();
    }
    if (
      index > 0 &&
      ['conditional', 'unconditional', 'call', 'return', 'indirect-call', 'indirect-jump'].includes(
        instructions[index - 1].controlFlow,
      )
    ) {
      leaders.add(instruction.address);
    }
    if (instruction.target !== null && instruction.target >= startAddress && instruction.target < endAddress) {
      leaders.add(instruction.target);
    }

    if (instruction.controlFlow === 'call') {
      const names = elf.symbolNamesAt(instruction.target);
      directCalls.push({
        site: hex(instruction.address),
        target: hex(instruction.target),
        symbols: names,
        category: classifyCall(elf, instruction.target),
      });
      state = createTrackerState();
      continue;
    }
    if (instruction.controlFlow === 'indirect-call' || instruction.controlFlow === 'indirect-jump') {
      indirectControlTransfers.push({
        site: hex(instruction.address),
        kind: instruction.mnemonic,
      });
      state = createTrackerState();
      continue;
    }
    if (instruction.controlFlow === 'return') {
      returnSites.push(hex(instruction.address));
      state = createTrackerState();
      continue;
    }
    if (instruction.controlFlow === 'conditional' || instruction.controlFlow === 'unconditional') {
      const isConditional =
        instruction.controlFlow === 'conditional' ||
        (instruction.mnemonic === 'jcc' || instruction.mnemonic === 'loop');
      if (isConditional) conditionalJumpCount += 1;
      else unconditionalJumpCount += 1;
      branchSites.push({
        site: hex(instruction.address),
        kind: instruction.mnemonic,
        target: hex(instruction.target),
      });
      if (instruction.target !== null && instruction.target <= instruction.address) {
        backwardBranchCount += 1;
        loopCandidates.push({
          branchSite: hex(instruction.address),
          target: hex(instruction.target),
        });
      }
      state = createTrackerState();
      continue;
    }

    const opcode = instruction.opcode;
    const opcode2 = instruction.opcode2;
    const modrm = instruction.modrm;
    const width = instruction.width;
    const memoryTarget = resolveMemoryValue(state, instruction.memoryAccess);

    if (instruction.memoryAccess) {
      const access = recordAccess(
        memoryTarget,
        instruction.address,
        instruction.memoryAccess.width,
        instruction.memoryAccess.mode,
      );
      if (instruction.comparison && access) {
        recordComparison(
          access.kind === 'packet' || memoryTarget.kind === 'packet' ? 'packet' : 'session',
          memoryTarget.offset,
          instruction.memoryAccess.width,
          instruction.comparison.kind,
          instruction.immediate,
          instruction.address,
        );
      }
    }

    if (instruction.comparison && instruction.comparison.accumulator) {
      const accumulator = scalarValue(state[0]);
      if (accumulator) {
        const source = accumulator.kind === 'packet-scalar'
          ? 'packet'
          : accumulator.kind === 'session-scalar'
            ? 'session'
            : 'constant';
        recordComparison(
          source,
          accumulator.offset ?? null,
          accumulator.width ?? instruction.comparison.width,
          instruction.comparison.kind,
          instruction.immediate,
          instruction.address,
        );
      }
    }

    if (opcode === 0x8b && width === 4) {
      if (!modrm.isMemory) {
        state[modrm.regField] = state[modrm.rmReg];
        continue;
      }
      const directArgument = resolveDirectArgumentLoad(instruction);
      if (directArgument) {
        state[modrm.regField] = directArgument;
        continue;
      }
      if (memoryTarget) {
        state[modrm.regField] = {
          kind: memoryTarget.kind === 'packet' ? 'packet-scalar' : 'session-scalar',
          offset: memoryTarget.offset,
          width: memoryTarget.width,
        };
      } else {
        state[modrm.regField] = null;
      }
      continue;
    }

    if (opcode === 0x89 && width === 4) {
      if (!modrm.isMemory) {
        state[modrm.rmReg] = state[modrm.regField];
      }
      continue;
    }

    if ((opcode === 0x8a || opcode === 0x88) && modrm) {
      if (opcode === 0x8a && modrm.isMemory && memoryTarget) {
        state[modrm.regField] = {
          kind: memoryTarget.kind === 'packet' ? 'packet-scalar' : 'session-scalar',
          offset: memoryTarget.offset,
          width: 1,
        };
      } else if (opcode === 0x8a && !modrm.isMemory) {
        invalidateRegister(state, modrm.regField);
      } else if (modrm.isMemory) {
        const underlying = modrm.regField < 4 ? modrm.regField : modrm.regField - 4;
        invalidateRegister(state, underlying);
      }
      continue;
    }

    if (opcode === 0x8d && modrm) {
      const baseValue = state[modrm.baseReg];
      const basePointer = pointerValue(baseValue);
      if (
        basePointer &&
        modrm.indexReg === null &&
        !modrm.absolute
      ) {
        state[modrm.regField] = {
          kind: basePointer.kind,
          offset: basePointer.offset + modrm.displacement,
        };
      } else {
        state[modrm.regField] = null;
      }
      continue;
    }

    if (opcode === 0x0f && [0xb6, 0xb7, 0xbe, 0xbf].includes(opcode2) && modrm) {
      if (modrm.isMemory && memoryTarget) {
        const destinationWidth = instruction.prefix66 ? 2 : 4;
        if (destinationWidth === 4) {
          state[modrm.regField] = {
            kind: memoryTarget.kind === 'packet' ? 'packet-scalar' : 'session-scalar',
            offset: memoryTarget.offset,
            width: instruction.memoryAccess.width,
          };
        } else {
          invalidateRegister(state, modrm.regField);
        }
      } else {
        invalidateRegister(state, modrm.regField);
      }
      continue;
    }

    if (opcode >= 0xb8 && opcode <= 0xbf) {
      state[opcode - 0xb8] = {
        kind: 'constant',
        value: instruction.immediate,
        width,
      };
      continue;
    }

    if (opcode >= 0xb0 && opcode <= 0xb7) {
      const low = opcode - 0xb0;
      invalidateRegister(state, low < 4 ? low : low - 4);
      continue;
    }

    if (instruction.pointerArithmetic) {
      const register = instruction.pointerArithmetic.register;
      const current = state[register];
      if (current && instruction.pointerArithmetic.immediate !== null) {
        const delta = instruction.pointerArithmetic.operation === 'sub'
          ? -instruction.pointerArithmetic.immediate
          : instruction.pointerArithmetic.immediate;
        if (current.kind === 'packet-pointer' || current.kind === 'session-pointer') {
          state[register] = { ...current, offset: current.offset + delta };
        } else if (current.kind === 'constant') {
          state[register] = { ...current, value: (current.value + delta) >>> 0 };
        } else {
          state[register] = null;
        }
      }
      continue;
    }

    if (
      instruction.comparison &&
      modrm &&
      !modrm.isMemory &&
      modrm.mod === 3 &&
      (opcode === 0x84 || opcode === 0x85 || (opcode >= 0x80 && opcode <= 0x83))
    ) {
      const candidateRegisters = opcode === 0x84 || opcode === 0x85
        ? [modrm.rmReg]
        : [modrm.rmReg];
      for (const register of candidateRegisters) {
        const scalar = scalarValue(state[register]);
        if (!scalar) continue;
        const source = scalar.kind === 'packet-scalar'
          ? 'packet'
          : scalar.kind === 'session-scalar'
            ? 'session'
            : 'constant';
        recordComparison(
          source,
          scalar.offset ?? null,
          scalar.width ?? instruction.comparison.width,
          instruction.comparison.kind,
          instruction.immediate ?? (scalar.kind === 'constant' ? scalar.value : null),
          instruction.address,
          expressionForRegister(register),
        );
      }
    }

    if (
      (opcode === 0x84 || opcode === 0x85) &&
      modrm &&
      !modrm.isMemory &&
      modrm.regField === modrm.rmReg
    ) {
      const scalar = scalarValue(state[modrm.rmReg]);
      if (scalar) {
        const source = scalar.kind === 'packet-scalar'
          ? 'packet'
          : scalar.kind === 'session-scalar'
            ? 'session'
            : 'constant';
        recordComparison(
          source,
          scalar.offset ?? null,
          scalar.width ?? instruction.comparison.width,
          'test',
          null,
          instruction.address,
          expressionForRegister(modrm.rmReg),
        );
      }
    }

    if (
      opcode >= 0x00 &&
      opcode <= 0x3b &&
      (opcode & 7) < 4 &&
      opcode >> 3 === 7 &&
      modrm &&
      !modrm.isMemory
    ) {
      for (const register of [modrm.rmReg, modrm.regField]) {
        const scalar = scalarValue(state[register]);
        if (!scalar) continue;
        const source = scalar.kind === 'packet-scalar'
          ? 'packet'
          : scalar.kind === 'session-scalar'
            ? 'session'
            : 'constant';
        recordComparison(
          source,
          scalar.offset ?? null,
          scalar.width ?? width,
          'cmp',
          null,
          instruction.address,
          expressionForRegister(register),
        );
      }
    }

    if (
      opcode >= 0x00 &&
      opcode <= 0x3b &&
      opcode >> 3 !== 7
    ) {
      if (modrm && !modrm.isMemory) {
        if (opcode >> 3 === 6 && modrm.regField === modrm.rmReg) {
          state[modrm.rmReg] = { kind: 'constant', value: 0, width };
        } else {
          state[modrm.rmReg] = null;
        }
      }
      if (opcode === 0x01 && modrm && !modrm.isMemory) {
        state[modrm.regField] = null;
      }
      continue;
    }

    if (
      opcode === 0x89 ||
      opcode === 0x8b ||
      (opcode === 0x8d && modrm) ||
      opcode === 0x8a ||
      opcode === 0x88
    ) {
      continue;
    }

    invalidateByInstruction(instruction);
    if (
      instruction.clearsTracking ||
      instruction.repeatPrefix !== null ||
      (opcode >= 0xa4 && opcode <= 0xaf)
    ) {
      state = createTrackerState();
    }
  }

  const sortedLeaders = [...leaders].sort((left, right) => left - right);
  basicBlockCount = sortedLeaders.length;
  if (instructions.length === 0) basicBlockCount = 0;

  const callCountByCategory = Object.create(null);
  const callTargetCounts = new Map();
  for (const call of directCalls) {
    callCountByCategory[call.category] = (callCountByCategory[call.category] || 0) + 1;
    const key = call.target;
    callTargetCounts.set(key, (callTargetCounts.get(key) || 0) + 1);
  }
  const meaningfulInternalCalls = directCalls.filter(
    (call) => call.category !== 'analysis-hook',
  );
  const stub = meaningfulInternalCalls.length === 0 &&
    packetAccesses.length === 0 &&
    sessionAccesses.length === 0 &&
    comparisons.length === 0 &&
    branchSites.length === 0 &&
    instructionCountAtMost(instructions, 5) &&
    returnSites.length >= 1;
  const coverageTier = primarySpec
    ? 'primary-chain-detailed'
    : stub
      ? 'static-stub'
      : 'static-metadata-extracted';

  return {
    decode: {
      instructionCount: instructions.length,
      bytesDecoded: decoded.byteCount,
      invalidInstructions: decoded.invalidInstructions,
      exactBoundary: decoded.exactBoundary,
    },
    coverageTier,
    primaryContract: primarySpec?.contract ?? null,
    directCalls,
    indirectControlTransfers,
    branchSites,
    loopCandidates,
    returnSites,
    controlFlowSummary: {
      directCallCount: directCalls.length,
      meaningfulDirectCallCount: meaningfulInternalCalls.length,
      distinctCallTargetCount: callTargetCounts.size,
      conditionalJumpCount,
      unconditionalJumpCount,
      backwardBranchCount,
      returnCount: returnSites.length,
      indirectControlTransferCount: indirectControlTransfers.length,
      basicBlockCount,
      callCountByCategory,
    },
    packetAccesses,
    sessionAccesses,
    comparisons,
  };
}

function instructionCountAtMost(instructions, maximum) {
  return instructions.length <= maximum;
}

function scanGlobalReferences(elf) {
  const text = elf.textSection;
  const textBuffer = elf.buffer.subarray(text.fileOffset, text.fileOffset + text.size);
  const directCallMap = new Map();
  const directJumpMap = new Map();
  const immediateReferenceMap = new Map();
  for (let index = 0; index < textBuffer.length; index += 1) {
    const byte = textBuffer[index];
    if (byte !== 0xe8 && byte !== 0xe9) continue;
    const site = (text.address + index) >>> 0;
    const target = (site + 5 + textBuffer.readInt32LE(index + 1)) >>> 0;
    if (target < text.address || target >= text.address + text.size) continue;
    const map = byte === 0xe8 ? directCallMap : directJumpMap;
    map.set(target, [...(map.get(target) || []), site]);
  }

  const symbols = [...elf.symbols].sort(
    (left, right) =>
      left.value - right.value ||
      left.size - right.size ||
      left.name.localeCompare(right.name),
  );
  const decodedFunctions = [];
  const seenStarts = new Set();
  for (const symbol of symbols) {
    if (seenStarts.has(symbol.value)) continue;
    if (
      symbol.value >= text.address &&
      symbol.value + symbol.size <= text.address + text.size
    ) {
      seenStarts.add(symbol.value);
      decodedFunctions.push(symbol);
    }
  }
  for (const symbol of decodedFunctions) {
    const decoded = decodeSpan(elf, symbol.value, symbol.size);
    if (decoded.invalidInstructions !== 0 || !decoded.exactBoundary) continue;
    for (const instruction of decoded.instructions) {
      if (
        instruction.immediate !== null &&
        instruction.immediate >= text.address &&
        instruction.immediate < text.address + text.size
      ) {
        immediateReferenceMap.set(instruction.immediate, [
          ...(immediateReferenceMap.get(instruction.immediate) || []),
          {
            site: instruction.address,
            owner: elf.ownerOf(instruction.address)?.name ?? null,
          },
        ]);
      }
    }
  }

  const dataLiteralMap = new Map();
  for (const section of elf.sections) {
    if ((section.flags & 2) === 0 || section.type !== 1 || section.size === 0) continue;
    if (section.name === '.text' || section.name === '.plt' || section.name === '.plt.sec') continue;
    const contents = elf.buffer.subarray(section.fileOffset, section.fileOffset + section.size);
    for (let offset = 0; offset + 4 <= contents.length; offset += 1) {
      const value =
        contents[offset] |
        (contents[offset + 1] << 8) |
        (contents[offset + 2] << 16) |
        (contents[offset + 3] << 24);
      if (value < text.address || value >= text.address + text.size) continue;
      dataLiteralMap.set(value >>> 0, [
        ...(dataLiteralMap.get(value >>> 0) || []),
        {
          section: section.name,
          address: hex(section.address + offset),
          fileOffset: section.fileOffset + offset,
        },
      ]);
    }
  }

  return {
    directCallMap,
    directJumpMap,
    immediateReferenceMap,
    dataLiteralMap,
  };
}

function attachConstructorReferences(elf, constructors, globalReferences) {
  for (const constructor of constructors) {
    const target = constructor.addressValue;
    const callSites = (globalReferences.directCallMap.get(target) || []).map((site) => {
      const owner = elf.ownerOf(site);
      return {
        site: hex(site),
        kind: 'call',
        owner: owner?.name ?? null,
        ownerAddress: owner ? hex(owner.value) : null,
      };
    });
    const jumpSites = (globalReferences.directJumpMap.get(target) || []).map((site) => {
      const owner = elf.ownerOf(site);
      return {
        site: hex(site),
        kind: 'jmp',
        owner: owner?.name ?? null,
        ownerAddress: owner ? hex(owner.value) : null,
      };
    });
    const immediateSites = (globalReferences.immediateReferenceMap.get(target) || []).map((entry) => ({
      site: hex(entry.site),
      kind: 'immediate-address',
      owner: entry.owner,
      ownerAddress: null,
    }));
    const dataLiterals = (globalReferences.dataLiteralMap.get(target) || []).map((entry) => ({
      site: entry.address,
      kind: `data-literal:${entry.section}`,
      owner: null,
      ownerAddress: null,
    }));
    const references = [...callSites, ...jumpSites, ...immediateSites, ...dataLiterals].sort(
      (left, right) => left.site.localeCompare(right.site) || left.kind.localeCompare(right.kind),
    );
    constructor.directCallerSites = callSites;
    constructor.references = references;
    constructor.referenced = references.length > 0;
    constructor.reachability = references.length > 0
      ? 'statically-referenced'
      : 'no-static-call-jump-or-pointer-reference';
  }
}

function buildMainchainContracts(constructors, e86Schema) {
  const e86Keys = new Set(e86Schema.constructors.map((entry) => `${entry.process}:${entry.symbol}`));
  const selectedSpecs = [
    ['login-account', 'accountd', ['DoValidateLogin', 'DoLoginBoard', 'DoEndOfLoginBoard', 'DoServerList', 'DoServerList99', 'DoEndOfServerList']],
    ['character-select-create-delete', 'zoned', ['DoCharList', 'DoCharList2', 'DoEndOfCharList', 'DoErrCharList', 'DoCreateChar', 'DoDeleteChar']],
    ['enter-zone-and-zoning', 'gamed', ['DoZoneStatus', 'DoMoveServer']],
    ['enter-zone-and-zoning', 'zoned', ['DoZoneInfo', 'DoEnterZone', 'GDoUpEnterZone', 'DoConnectToZone', 'DoZoningState', 'GDoUpLeaveZone', 'DoZoneDespawn', 'DoZoneSpawn', 'DoZoneSpawn2', 'DoZoneSpawn3', 'DoZoneSpawn98', 'DoZoneSpawnToCorpse']],
    ['movement-and-spawn-state', 'zoned', ['DoChangeVector', 'DoChangeSpawnSpeed', 'DoChangeSpawnStat', 'DoChangeSpawnStatAll', 'DoSpawnLevitation', 'DoSpawnTransform', 'DoSpawnTransform98', 'DoSpawnChangeControl', 'DoResendTempSlot', 'DoChangeStatus']],
    ['combat-and-experience', 'zoned', ['DoBattleAction', 'DoBattleActionHead', 'DoBattleActionBody', 'DoActivateCast', 'DoDeactivateCast', 'DoStartCastMsg', 'DoCastHit', 'DoCasterHit', 'DoCastEnd', 'DoBadAttack', 'DoBadCast', 'DoNotifySpawnDamage', 'DoUpdateSpawnHp', 'DoUpdateSpawnMana', 'DoUpdateSpawnStamina', 'DoUpdateSpawnBuff', 'DoSpawnLostBuff', 'DoKillSpawn', 'DoPlayerKilled', 'DoUpdateExp', 'DoUpdateExpNew', 'DoGetExpAndSkillExp', 'DoNotifyLevelExp', 'DoNotifySelfLevelUp', 'DoUpdateSelfLevel', 'DoUpdateLevel', 'DoUpdateOtherLevel', 'DoNotifyOtherLevelUp', 'DoNotifyPartyLevelUp', 'DoNotifyLevelSkillWarExp', 'DoNotifyWarExp', 'DoNotifyWarLostExp', 'DoNotifyLevelLostExp', 'DoUpdateSkillPointExp']],
    ['disconnect-and-session-end', 'gamed', ['DoForcedDisconnect']],
    ['disconnect-and-session-end', 'zoned', ['DoDisconnect', 'DoInformForcedDisconnect']],
  ];
  const constructorByKey = new Map(
    constructors.map((entry) => [`${entry.process}:${entry.symbol}`, entry]),
  );
  const stages = [];
  const selectedKeys = new Set();
  for (const [stage, process, symbols] of selectedSpecs) {
    const entries = [];
    for (const symbol of symbols) {
      const key = `${process}:${symbol}`;
      const constructor = constructorByKey.get(key);
      assert(`mainchain_constructor_exists_${key}`, Boolean(constructor), key);
      assert(`mainchain_constructor_unique_${key}`, !selectedKeys.has(key), key);
      selectedKeys.add(key);
      entries.push({
        process,
        symbol,
        baseline: e86Keys.has(key) ? 'E86' : 'E95-remainder',
        opcode: constructor.opcode,
        headerMode: constructor.headerMode,
        headerLength: constructor.headerLength,
        wireTotalBytes: constructor.wireTotalBytes,
        payloadBytes: constructor.payloadBytes,
        copyMode: constructor.copyMode,
        copyCapacityBytes: constructor.copyCapacityBytes,
        dynamicRuleId: constructor.dynamicRuleId,
        dynamicFormula: constructor.dynamicFormula,
        payloadContract: constructor.copyCapacityBytes
          ? {
              kind: constructor.headerMode === 'fixed' ? 'opaque-source-record-copy' : 'computed-length-source-record-copy',
              sourceArgument: 'arg2',
              copiedCapacityBytes: constructor.copyCapacityBytes,
              fieldSemanticsStatus: e86Keys.has(key)
                ? e86Schema.payloadSchemas[symbol]
                  ? 'typed-schema-in-E86'
                  : 'constructor-only-in-E86-no-field-schema'
                : 'opaque-copy-not-yet-field-typed',
            }
          : {
              kind: constructor.copyMode,
              fieldSemanticsStatus: 'manual-or-header-only',
            },
        directCallers: constructor.directCallerSites,
        referenced: constructor.referenced,
      });
    }
    stages.push({ stage, process, entries });
  }
  return {
    selectionRule: 'explicit main-chain symbol selection; E86 rows are carried forward and verified, E95-remainder rows are newly inventoried; stage labels are name/contract based, not inferred runtime ordering',
    selectedCount: selectedKeys.size,
    e86Count: [...selectedKeys].filter((key) => e86Keys.has(key)).length,
    remainderCount: [...selectedKeys].filter((key) => !e86Keys.has(key)).length,
    stages,
    payloadBoundary:
      'E95 does not invent field names for opaque lmemcpy payloads. Only E86 typed schemas retain field names; newly inventoried fixed/dynamic constructors expose exact opcode, length formula, copy capacity, and call sites pending caller-source structure and client consumer proof.',
  };
}

function summarizeConstructors(constructors, candidates) {
  const perProcess = {};
  for (const spec of binarySpecs) {
    const processConstructors = constructors.filter((entry) => entry.process === spec.id);
    const baselineE86 = processConstructors.filter((entry) => entry.baseline === 'E86');
    const remainder = processConstructors.filter((entry) => entry.baseline === 'E95-remainder');
    perProcess[spec.id] = {
      magicOccurrences: candidates.get(spec.id).occurrenceCount,
      constructors: processConstructors.length,
      e86Baseline: baselineE86.length,
      e95Remainder: remainder.length,
      fixed: processConstructors.filter((entry) => entry.headerMode === 'fixed').length,
      computed: processConstructors.filter((entry) => entry.headerMode === 'computed').length,
      lmemcpyConstructors: processConstructors.filter((entry) => entry.copyCapacityBytes !== null).length,
      manualOrHeaderOnly: processConstructors.filter((entry) => entry.copyCapacityBytes === null).length,
      unreferenced: processConstructors.filter((entry) => !entry.referenced).length,
    };
  }
  return {
    totalConstructors: constructors.length,
    globallyUniqueOpcodes: new Set(constructors.map((entry) => entry.opcode)).size,
    fixedConstructors: constructors.filter((entry) => entry.headerMode === 'fixed').length,
    computedConstructors: constructors.filter((entry) => entry.headerMode === 'computed').length,
    lmemcpyConstructors: constructors.filter((entry) => entry.copyCapacityBytes !== null).length,
    headerOnlyConstructors: constructors.filter((entry) => entry.copyMode === 'header-only').length,
    manualFieldConstructors: constructors.filter((entry) => entry.copyMode === 'manual-field-writes').length,
    referencedConstructors: constructors.filter((entry) => entry.referenced).length,
    unreferencedConstructors: constructors.filter((entry) => !entry.referenced).length,
    perProcess,
  };
}

function summarizeHandlers(handlerMatrix) {
  const perProcess = {};
  for (const spec of binarySpecs) {
    const entries = handlerMatrix.handlers.filter((entry) => entry.process === spec.id);
    perProcess[spec.id] = {
      uniqueHandlers: entries.length,
      primaryChainDetailed: entries.filter((entry) => entry.staticState.coverageTier === 'primary-chain-detailed').length,
      staticMetadataExtracted: entries.filter((entry) => entry.staticState.coverageTier === 'static-metadata-extracted').length,
      staticStub: entries.filter((entry) => entry.staticState.coverageTier === 'static-stub').length,
      unresolved: entries.filter((entry) => entry.staticState.coverageTier === 'unresolved').length,
      decodeFailures: entries.filter((entry) => entry.staticState.decode.invalidInstructions !== 0).length,
      boundaryFailures: entries.filter((entry) => !entry.staticState.decode.exactBoundary).length,
      decodedInstructions: entries.reduce((sum, entry) => sum + entry.staticState.decode.instructionCount, 0),
      directCalls: entries.reduce((sum, entry) => sum + entry.staticState.controlFlowSummary.directCallCount, 0),
      packetAccessRecords: entries.reduce((sum, entry) => sum + entry.staticState.packetAccesses.length, 0),
      sessionAccessRecords: entries.reduce((sum, entry) => sum + entry.staticState.sessionAccesses.length, 0),
      comparisonRecords: entries.reduce((sum, entry) => sum + entry.staticState.comparisons.length, 0),
    };
  }
  return {
    totalUniqueHandlers: handlerMatrix.handlers.length,
    totalHandlerReferences: handlerMatrix.handlers.reduce((sum, entry) => sum + entry.opcodeReferences.length, 0),
    primaryChainDetailed: handlerMatrix.handlers.filter((entry) => entry.staticState.coverageTier === 'primary-chain-detailed').length,
    staticMetadataExtracted: handlerMatrix.handlers.filter((entry) => entry.staticState.coverageTier === 'static-metadata-extracted').length,
    staticStub: handlerMatrix.handlers.filter((entry) => entry.staticState.coverageTier === 'static-stub').length,
    unresolved: handlerMatrix.handlers.filter((entry) => entry.staticState.coverageTier === 'unresolved').length,
    decodeFailures: handlerMatrix.handlers.filter((entry) => entry.staticState.decode.invalidInstructions !== 0).length,
    perProcess,
  };
}

function buildArtifactPayloads(inputs, parsedElfs, constructorBaseline, handlerRegistry) {
  const { dependencies } = inputs;
  const registry = dependencies.e85_registry;
  const e85Evidence = dependencies.e85_evidence;
  const e86Schema = dependencies.e86_schema;
  const e86Evidence = dependencies.e86_evidence;

  let globalReferences = new Map();
  for (const spec of binarySpecs) {
    globalReferences.set(spec.id, scanGlobalReferences(parsedElfs.get(spec.id)));
  }
  for (const spec of binarySpecs) {
    attachConstructorReferences(
      parsedElfs.get(spec.id),
      constructorBaseline.constructors.filter((entry) => entry.process === spec.id),
      globalReferences.get(spec.id),
    );
  }

  const constructorSummary = summarizeConstructors(
    constructorBaseline.constructors,
    constructorBaseline.candidates,
  );
  const unreferenced = constructorBaseline.constructors
    .filter((entry) => !entry.referenced)
    .map((entry) => ({
      process: entry.process,
      symbol: entry.symbol,
      opcode: entry.opcode,
      address: entry.address,
      baseline: entry.baseline,
    }));
  const capacityOver504 = constructorBaseline.constructors
    .filter((entry) => (entry.copyCapacityBytes || 0) > 504)
    .map((entry) => ({
      process: entry.process,
      symbol: entry.symbol,
      opcode: entry.opcode,
      copyCapacityBytes: entry.copyCapacityBytes,
      headerMode: entry.headerMode,
      baseline: entry.baseline,
    }));
  const fixedLengthMaximum = Math.max(
    ...constructorBaseline.constructors
      .filter((entry) => entry.headerMode === 'fixed')
      .map((entry) => entry.wireTotalBytes),
  );
  const fixedLengthMinimum = Math.min(
    ...constructorBaseline.constructors
      .filter((entry) => entry.headerMode === 'fixed')
      .map((entry) => entry.wireTotalBytes),
  );
  const dynamicCapacityViolations = DYNAMIC_LENGTH_RULES.map((rule) => {
    const constructor = constructorBaseline.constructors.find(
      (entry) => entry.process === rule.process && entry.symbol === rule.symbol,
    );
    return {
      ruleId: rule.id,
      process: rule.process,
      symbol: rule.symbol,
      opcode: rule.opcode,
      formula: rule.formula,
      baseDeclaredLengthBytes: rule.baseDeclaredLengthBytes,
      naturalMaxDeclaredLengthBytes: rule.naturalMaxDeclaredLengthBytes,
      copyCapacityBytes: constructor.copyCapacityBytes,
      baseFitsCopyCapacity: rule.baseDeclaredLengthBytes <= constructor.copyCapacityBytes,
      naturalMaxExceedsCopyCapacity:
        rule.naturalMaxDeclaredLengthBytes > constructor.copyCapacityBytes,
    };
  });

  const downlinkRegistry = {
    schemaVersion: 1,
    round,
    sourceEvidence: {
      e85Registry: {
        path: dependencySpecs[0].relativePath,
        bytes: dependencySpecs[0].bytes,
        sha256: dependencySpecs[0].sha256,
      },
      e86Schema: {
        path: dependencySpecs[2].relativePath,
        bytes: dependencySpecs[2].bytes,
        sha256: dependencySpecs[2].sha256,
      },
    },
    extractionRule: {
      patternHex: '66c740048cb3',
      rule: 'smallest owning Do*/GDo* function in .text; one magic store per function; decoded x86 frame, length, copy and queue-commit instructions',
      codec: 'all constructor and handler spans decode byte-exact with zero db fallbacks',
    },
    e86Corrections: constructorBaseline.e86Corrections,
    summary: constructorSummary,
    domains: {
      fixedWireTotalBytes: {
        minimum: fixedLengthMinimum,
        maximum: fixedLengthMaximum,
      },
      unreferenced: {
        count: unreferenced.length,
        reason:
          'no direct call, direct jump, decoded immediate address, or allocated data literal reference found in the current ELF',
      },
      copyCapacityOver504: {
        count: capacityOver504.length,
        entries: capacityOver504,
      },
      dynamicFormulaCapacity: {
        ruleCount: dynamicCapacityViolations.length,
        rulesWithNaturalMaxAboveCapacity: dynamicCapacityViolations.filter(
          (entry) => entry.naturalMaxExceedsCopyCapacity,
        ).length,
        interpretationBoundary:
          'naturalMax is a width-only static bound, not an observed runtime input domain; constructors contain no static clamp of the computed length',
      },
    },
    dynamicLengthRules: DYNAMIC_LENGTH_RULES,
    dynamicFormulaCapacityChecks: dynamicCapacityViolations,
    unreferencedConstructors: unreferenced,
    constructors: constructorBaseline.constructors,
  };

  const handlerMatrix = {
    schemaVersion: 1,
    round,
    methodology: {
      tiers: {
        'primary-chain-detailed': 'handler is explicitly covered by E85 mainChainContracts and mapped through E85 registry',
        'static-metadata-extracted': 'decoded x86 call graph, control flow, conservative packet/session access provenance and comparisons extracted; full business state machine not claimed closed',
        'static-stub': 'only prologue/mcount/return with no packet/session access or business call in the decoded span',
        unresolved: 'decode or registry closure failure',
      },
      packetArgument: '[ebp+0xc], payload offset = packet offset - 8',
      sessionArgument: '[ebp+0x8]',
      dataflowBoundary:
        'conservative straight-line register provenance; tracking resets at calls, branches, indirect transfers and jump targets',
    },
    registryBaseline: handlerRegistry.perProcess,
    summary: null,
    handlers: handlerRegistry.handlers.map((entry) => {
      const primarySpec = handlerRegistry.primaryByKey.get(`${entry.process}:${entry.handler}`) || null;
      const staticState = extractHandlerMetadata(parsedElfs.get(entry.process), entry, primarySpec);
      return {
        process: entry.process,
        handler: entry.handler,
        address: hex(entry.symbol.value),
        symbolSize: entry.symbol.size,
        entryFirst16Hex: parsedElfs
          .get(entry.process)
          .readVirtual(entry.symbol.value, Math.min(16, entry.symbol.size))
          .toString('hex'),
        spanSha256: sha256(parsedElfs.get(entry.process).readVirtual(entry.symbol.value, entry.symbol.size)),
        opcodes: entry.references.map((reference) => reference.opcode),
        opcodeReferences: entry.references,
        staticState,
      };
    }),
  };
  handlerMatrix.summary = summarizeHandlers(handlerMatrix);

  const mainchainContracts = {
    schemaVersion: 1,
    round,
    ...buildMainchainContracts(constructorBaseline.constructors, e86Schema),
  };

  return { downlinkRegistry, handlerMatrix, mainchainContracts };
}

function main() {
  const inputs = loadInputs();
  const { dependencies } = inputs;
  const registry = dependencies.e85_registry;
  const e86Schema = dependencies.e86_schema;
  const e86Evidence = dependencies.e86_evidence;
  const parsedElfs = new Map();
  for (const spec of binarySpecs) {
    parsedElfs.set(spec.id, parseElf(inputs.binaries.get(spec.id).data, spec.id));
  }
  const constructorBaseline = buildConstructorBaseline(parsedElfs, inputs.dependencies.e86_schema);
  const handlerRegistry = buildHandlerRegistry(
    parsedElfs,
    inputs.dependencies.e85_registry,
    inputs.dependencies.e85_evidence,
  );

  const artifactPayloads = buildArtifactPayloads(
    inputs,
    parsedElfs,
    constructorBaseline,
    handlerRegistry,
  );
  const constructorSummary = artifactPayloads.downlinkRegistry.summary;

  for (const [process, summary] of Object.entries(artifactPayloads.handlerMatrix.summary.perProcess)) {
    assert(`handler_summary_${process}_total`, summary.uniqueHandlers === handlerRegistry.perProcess[process].uniqueHandlers, `${summary.uniqueHandlers}`);
    assert(`handler_summary_${process}_no_unresolved`, summary.unresolved === 0, `${summary.unresolved}`);
    assert(`handler_summary_${process}_no_decode_failures`, summary.decodeFailures === 0, `${summary.decodeFailures}`);
  }
  const handlerSummary = artifactPayloads.handlerMatrix.summary;
  assert('handler_summary_294', handlerSummary.totalUniqueHandlers === 294, `${handlerSummary.totalUniqueHandlers}`);
  assert('handler_summary_primary_17', handlerSummary.primaryChainDetailed === 17, `${handlerSummary.primaryChainDetailed}`);
  assert('handler_summary_static_stub_3', handlerSummary.staticStub === 3, `${handlerSummary.staticStub}`);
  assert('handler_summary_static_274', handlerSummary.staticMetadataExtracted === 274, `${handlerSummary.staticMetadataExtracted}`);
  assert(
    'handler_call_category_counts_exact',
    artifactPayloads.handlerMatrix.handlers.every((entry) => {
      const counts = Object.values(entry.staticState.controlFlowSummary.callCountByCategory);
      return counts.every(Number.isInteger) &&
        counts.reduce((sum, count) => sum + count, 0) ===
          entry.staticState.controlFlowSummary.directCallCount;
    }),
    'all direct calls assigned exactly one numeric category',
  );
  assert(
    'downlink_registry_423',
    artifactPayloads.downlinkRegistry.summary.totalConstructors === 423,
    '423',
  );
  assert(
    'downlink_registry_remainder_383',
    constructorBaseline.constructors.filter((entry) => entry.baseline === 'E95-remainder').length === 383,
    '383',
  );
  assert(
    'downlink_registry_referenced_plus_unreferenced',
    artifactPayloads.downlinkRegistry.summary.referencedConstructors +
      artifactPayloads.downlinkRegistry.summary.unreferencedConstructors === 423,
    '423',
  );

  const outputDefinitions = [
    ['downlinkRegistry', 'downlink-registry.json', artifactPayloads.downlinkRegistry],
    ['handlerMatrix', 'handler-matrix.json', artifactPayloads.handlerMatrix],
    ['mainchainContracts', 'mainchain-contracts.json', artifactPayloads.mainchainContracts],
  ];
  const serializedOutputs = {};
  const outputManifest = {};
  for (const [id, filename, payload] of outputDefinitions) {
    const text = stableJson(payload);
    serializedOutputs[id] = text;
    outputManifest[id] = {
      path: `${outputDirectoryRelative}/${filename}`,
      bytes: byteLength(text),
      lines: text.split('\n').length - 1,
      sha256: sha256(text),
    };
  }

  const unreferencedCount = artifactPayloads.downlinkRegistry.unreferencedConstructors.length;
  const capacityOver504 = artifactPayloads.downlinkRegistry.domains.copyCapacityOver504;
  const dynamicFormulaCapacity =
    artifactPayloads.downlinkRegistry.domains.dynamicFormulaCapacity;
  const fixedLengthMinimum =
    artifactPayloads.downlinkRegistry.domains.fixedWireTotalBytes.minimum;
  const fixedLengthMaximum =
    artifactPayloads.downlinkRegistry.domains.fixedWireTotalBytes.maximum;
  const findings = [
    {
      id: 'RR16-E95-01',
      grade: 'A',
      statement:
        '三进程共定位 423 个唯一 magic-frame 构造器（accountd 6、gamed 67、zoned 350），全部由 Do*/GDo* 唯一占有，423 个 opcode 在进程内及跨进程均无重复；E86 已覆盖 40 个，剩余 383 个为 accountd 1、gamed 63、zoned 319。',
    },
    {
      id: 'RR16-E95-02',
      grade: 'A',
      statement:
        '423 个构造器全部精确解码并直接调用 commit_addto_queue；421 个调用 lmemcpy（385 fixed 中 383 个固定拷贝，38 个动态长度），另有 DoUpNop（仅 8B wire 头）与 DoAppealResult（手动字段写）2 个无 lmemcpy 构造器；固定 wire 长度范围 ' +
        `${fixedLengthMinimum}..${fixedLengthMaximum} B。`,
    },
    {
      id: 'RR16-E95-03',
      grade: 'A',
      statement:
        `38 个动态长度构造器的公式、写入锚点和 copy capacity 已逐项锁定；${dynamicFormulaCapacity.rulesWithNaturalMaxAboveCapacity}/38 的仅按字段宽度推得的自然最大声明长度超过其 copy capacity，且构造器内没有静态 clamp。自然最大不是实测输入域，调用方约束仍需动态/数据流闭合。`,
    },
    {
      id: 'RR16-E95-04',
      grade: 'A',
      statement:
        `${unreferencedCount} 个构造器在当前 ELF 中无直接 call、直接 jmp、解码立即数地址或已分配数据字面量引用（主要由 zoned 的旧版 DoCharList/DoZoneSpawn/DoUpdateExp 等历史构造器构成）；它们仍各自调用 commit_addto_queue，不能自动计入可达路径。`,
    },
    {
      id: 'RR16-E95-05',
      grade: 'A',
      statement:
        `294 个唯一注册 handler 全量 byte-exact 解码（0 db fallback、0 边界漂移），对应 296 个 opcode 引用；其中 E85 主链详析 17 个，3 个为仅 prologue+mcount+ret 的 10B 静态桩（DoUpShutDownZoned/DoUpDuelMode/DoUpStopQuestStep），其余 274 个完成调用图、控制流与保守字段访问/比较元数据提取，而非完整业务状态机闭合。`,
    },
    {
      id: 'RR16-E95-06',
      grade: 'A/B',
      statement:
        '登录→选角→入世→移动→战斗→断线主链的剩余构造器均映射到精确 opcode、固定/动态长度、copy capacity、queue commit 与直接 caller；除 E86 8 个 typed payload schema 外，其余源结构拷贝仍为 opaque payload，未臆造字段名。',
    },
    {
      id: 'RR16-E95-07',
      grade: 'A',
      statement:
        `copy capacity 大于 504B 的构造器共 ${capacityOver504.count} 个；这是静态帧边界信号，需结合调用方输入域决定是否可产生超出 mux2/netd2 流式上限的 wire，不能由本轮静态数据直接判定在线可达或漏洞。`,
    },
    {
      id: 'RR16-E95-08',
      grade: 'A',
      statement:
        '发现并修正 E86 schema 一处声明值错误：zoned:DoMsgString2 的 fixedCopyBytes / dynamicMessageRules.copyBoundBytes 应为 492（不是 500）；E86 已记录的 copyPattern=68ec010000 本身编码 492，构造器指令与静态解码一致。DoMsgString 的 500B 容量无误。',
    },
  ];

  const residuals = [
    {
      id: 'RR16-E95-R1',
      grade: 'B/C',
      boundary:
        '294 个唯一 handler 中 17 个为 E85 主链详析，3 个为静态桩，274 个仅完成静态元数据提取；完整业务状态机、数据库事务结果和条件树等价性未闭合。',
      closeCondition:
        '按业务域分批逐 handler 重建控制流与数据流，结合表数据、客户端消费端与动态请求/响应证据闭合。',
    },
    {
      id: 'RR16-E95-R2',
      grade: 'B',
      boundary:
        '固定构造器的 lmemcpy payload 主要为调用方源记录不透明拷贝；除 E86 8 个 typed schema 外，本轮未恢复新构造器 payload 的字段语义。',
      closeCondition:
        '从 callers 与 source record 构造点做 backwards slice，并以客户端解析器/UI 字段交叉验证后再命名。',
    },
    {
      id: 'RR16-E95-R3',
      grade: 'B',
      boundary:
        `${unreferencedCount} 个构造器缺静态直接引用；可能存在被间接表初始化、死代码移除残留或只在其他构建/脚本中启用的路径，本轮未证明其运行态可达性。`,
      closeCondition:
        '结合动态覆盖率、函数指针/表项运行时写入与历史源码/构建差异逐项 classify；未闭合前不得把未引用构造器当在线协议。',
    },
    {
      id: 'RR16-E95-R4',
      grade: 'B',
      boundary:
        '38 个动态长度公式自然上界普遍依赖源字段实际域；构造器无 clamp，静态扫描不能判断调用方是否已限长，也不能证明可实际产生超长/超容量 wire。',
      closeCondition:
        '对每个动态构造器追踪源字段写点/DB 字符列长度/调用前置校验，或做受控隔离在线负向测试。',
    },
    {
      id: 'RR16-E95-R5',
      grade: 'B',
      boundary:
        '保守字段访问追踪在 call、branch、indirect transfer 与 jump target 处清空寄存器来源；可高置信捕获局部直达读写，但会漏掉跨基本块指针存活路径。',
      closeCondition:
        '以 SSA/反编译级 CFG+数据流重跑 274 个 handler，并把发现的读取偏移逐步升级为字段合同。',
    },
    {
      id: 'RR16-E95-R6',
      grade: 'C/D',
      boundary:
        '本轮仅静态二进制与既有 E85/E86 基线，不含真实在线抓包、动态重放或原服务/客户端执行，也未修改产品代码、共享 CSV/Markdown 或 Git/GitHub。',
      closeCondition:
        '隔离环境采集真实登录→选角→入世→移动→战斗→换图→断线抓包并与静态表差分；保持 D-open，直到双端/双跑证据闭合。',
    },
  ];
  const alignmentRequirements = [
    'RF-16C-01：新增下行帧必须使用 E86 的 length+4 wire / length+8 队列记录口径；不得把 lmemcpy 长度误写成 length+12。',
    'RF-16C-02：38 个动态长度帧必须按 E95 公式逐项实现并先在 handler/caller 边界验证源字段域；不得凭名字自行 clamp 或猜测最大字符串长度。',
    'RF-16C-03：421 个 lmemcpy 构造器先按 opaque payload 合同回归 opcode/length/copy 字节；只有 E86 8 个 typed schema 或未来有双端证据的字段才能命名。',
    'RF-16C-04：24 个无静态引用构造器不得自动接入“原版在线流程”；逐个完成动态可达性或明确标记 dead-legacy。',
    'RF-16C-05：三个 10B handler 在静态二进制中是 mcount-only 桩；实现方不得凭 handler 名自行补业务，需动态/源码证据确认是否版本裁剪。',
    'RF-16C-06：274 个 static-metadata handler 的调用图与比较锚点可作实现索引，但不得宣称完整状态机已完成；字段合同需继续收敛到 A/B 证据。',
  ];

  const evidence = {
    schemaVersion: 1,
    round,
    inputs: {
      binaries: binarySpecs.map((spec) => ({
        id: spec.id,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        sha256: spec.sha256,
      })),
      dependencies: dependencySpecs.map((spec) => ({
        id: spec.id,
        path: spec.relativePath,
        bytes: spec.bytes,
        sha256: spec.sha256,
      })),
    },
    outputs: outputManifest,
    assertionSummary: {
      total: assertions.length,
      passed: assertions.filter((entry) => entry.passed).length,
      failed: assertions.filter((entry) => !entry.passed).length,
    },
    constructorSummary: constructorSummary,
    e86Corrections: constructorBaseline.e86Corrections,
    handlerSummary: artifactPayloads.handlerMatrix.summary,
    mainchainSummary: {
      selectedCount: artifactPayloads.mainchainContracts.selectedCount,
      e86Count: artifactPayloads.mainchainContracts.e86Count,
      remainderCount: artifactPayloads.mainchainContracts.remainderCount,
    },
    e85e86Baseline: {
      e85RegisteredOpcodes: {
        accountd: registry.processes.accountd.registered.length,
        gamed: registry.processes.gamed.registered.length,
        zoned: registry.processes.zoned.registered.length,
      },
      e85UniqueHandlers: handlerRegistry.handlers.length,
      e85HandlerReferences: 296,
      e86Constructors: e86Schema.constructors.length,
      e86PayloadSchemas: Object.keys(e86Schema.payloadSchemas).length,
      e86EvidenceRound: e86Evidence.round,
    },
    findings,
    residuals,
    alignmentRequirements,
    assertions,
    readonlyBoundary: {
      originalImagesAndResources: 'read-only',
      productRuntimeCodeModified: false,
      sharedIndexesOrCsvModified: false,
      gitOrGithubMutatedByVerifier: false,
      remoteAccess: 'none; local file evidence and existing E85/E86 artifacts only',
    },
  };
  const evidenceText = stableJson(evidence);
  const evidenceManifest = {
    path: `${outputDirectoryRelative}/evidence.json`,
    bytes: byteLength(evidenceText),
    lines: evidenceText.split('\n').length - 1,
    sha256: sha256(evidenceText),
  };

  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const [id, filename] of outputDefinitions) {
      fs.writeFileSync(path.join(outputDirectory, filename), serializedOutputs[id], 'utf8');
    }
    fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), evidenceText, 'utf8');
  } else {
    const diskChecks = [
      ...outputDefinitions.map(([id, filename]) => [id, filename, serializedOutputs[id]]),
      ['evidence', 'evidence.json', evidenceText],
    ];
    for (const [id, filename, expected] of diskChecks) {
      const actualPath = path.join(outputDirectory, filename);
      assert(`readback_exists_${id}`, fs.existsSync(actualPath), actualPath);
      const actualText = fs.readFileSync(actualPath, 'utf8');
      assert(`readback_exact_${id}`, actualText === expected, `${sha256(actualText)} == ${sha256(expected)}`);
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: evidence.assertionSummary,
        outputs: {
          downlinkRegistry: outputManifest.downlinkRegistry,
          handlerMatrix: outputManifest.handlerMatrix,
          mainchainContracts: outputManifest.mainchainContracts,
          evidence: evidenceManifest,
        },
        constructors: constructorSummary,
        handlers: {
          total: artifactPayloads.handlerMatrix.summary.totalUniqueHandlers,
          primary: artifactPayloads.handlerMatrix.summary.primaryChainDetailed,
          staticMetadata: artifactPayloads.handlerMatrix.summary.staticMetadataExtracted,
          staticStubs: artifactPayloads.handlerMatrix.summary.staticStub,
          unresolved: artifactPayloads.handlerMatrix.summary.unresolved,
        },
        unreferencedConstructors: unreferencedCount,
        capacityOver504: capacityOver504.count,
      },
      null,
      2,
    ),
  );
}

main();
