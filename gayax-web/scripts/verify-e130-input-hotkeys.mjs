#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

const clientPath = process.env.GAYAX_E130_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E130_CLIENT_BIN)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const serverRoot = process.env.GAYAX_E130_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E130_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const serverPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function signed8(value) {
  return value & 0x80 ? value - 0x100 : value;
}

function signed32(value) {
  return value | 0;
}

function parseClientPe(buffer, assertFn) {
  assertFn(buffer.readUInt16LE(0) === 0x5a4d, 'client MZ header');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertFn(
    buffer.subarray(peOffset, peOffset + 4).toString('latin1') === 'PE\0\0',
    'client PE signature',
  );
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertFn(buffer.readUInt16LE(coffOffset) === 0x014c, 'client i386 machine');
  assertFn(buffer.readUInt16LE(optionalOffset) === 0x10b, 'client PE32 magic');
  assertFn(imageBase === 0x00400000, 'client image base');
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }

  function virtualToFileOffset(address) {
    const rva = address - imageBase;
    const section = sections.find(
      (candidate) =>
        rva >= candidate.virtualAddress
        && rva < candidate.virtualAddress
          + Math.max(candidate.virtualSize, candidate.rawSize),
    );
    return section ? section.rawOffset + rva - section.virtualAddress : -1;
  }

  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    if (offset < 0 || offset + size > buffer.length) {
      throw new Error(`client address out of range: 0x${address.toString(16)} + ${size}`);
    }
    return buffer.subarray(offset, offset + size);
  }

  function readUInt32(address) {
    return readVirtual(address, 4).readUInt32LE(0);
  }

  function readUInt16(address) {
    return readVirtual(address, 2).readUInt16LE(0);
  }

  function readUInt8(address) {
    return readVirtual(address, 1)[0];
  }

  return {
    imageBase,
    sections,
    virtualToFileOffset,
    readVirtual,
    readUInt32,
    readUInt16,
    readUInt8,
  };
}

function parseServerElf(buffer, assertFn) {
  assertFn(buffer.subarray(0, 4).toString('hex') === '7f454c46', 'server ELF magic');
  assertFn(buffer.readUInt8(4) === 1, 'server ELF32');
  assertFn(buffer.readUInt8(5) === 1, 'server ELF little-endian');
  assertFn(buffer.readUInt16LE(16) === 2, 'server ET_EXEC');
  assertFn(buffer.readUInt16LE(18) === 3, 'server EM_386');
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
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

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress
        && address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + address - segment.virtualAddress : -1;
  }

  return {
    buffer,
    segments,
    virtualToFileOffset,
  };
}

const REG32 = ['eax', 'ecx', 'edx', 'ebx', 'esp', 'ebp', 'esi', 'edi'];
const REG16 = ['ax', 'cx', 'dx', 'bx', 'sp', 'bp', 'si', 'di'];
const REG8 = ['al', 'cl', 'dl', 'bl', 'ah', 'ch', 'dh', 'bh'];
const SEGMENT = ['es', 'cs', 'ss', 'ds', 'fs', 'gs'];
const JCC = [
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
const CC = ['o', 'no', 'b', 'ae', 'e', 'ne', 'be', 'a', 's', 'ns', 'p', 'np', 'l', 'ge', 'le', 'g'];
const ALU = ['add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp'];

function regName(index, width) {
  if (width === 1) return REG8[index];
  if (width === 2) return REG16[index];
  return REG32[index];
}

function hex(value, width = 8) {
  const normalized = value >>> 0;
  return `0x${normalized.toString(16).padStart(width, '0')}`;
}

function parseModRm(buffer, cursor) {
  const modrmByte = buffer[cursor];
  let next = cursor + 1;
  const mod = modrmByte >> 6;
  const regField = (modrmByte >> 3) & 7;
  const rmField = modrmByte & 7;
  if (mod === 3) {
    return {
      cursor: next,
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
      displacementSize: 0,
      absolute: false,
    };
  }
  let baseReg = null;
  let indexReg = null;
  let scale = 1;
  let displacement = 0;
  let displacementSize = 0;
  let absolute = false;
  if (rmField === 4) {
    const sib = buffer[next];
    next += 1;
    const sibBase = sib & 7;
    const sibIndex = (sib >> 3) & 7;
    scale = 1 << (sib >> 6);
    if (sibIndex !== 4) indexReg = sibIndex;
    if (sibBase === 5 && mod === 0) {
      displacement = buffer.readInt32LE(next);
      next += 4;
      displacementSize = 4;
      absolute = indexReg === null;
    } else {
      baseReg = sibBase;
    }
  } else if (rmField === 5 && mod === 0) {
    displacement = buffer.readInt32LE(next);
    next += 4;
    displacementSize = 4;
    absolute = true;
  } else {
    baseReg = rmField;
  }
  if (mod === 1) {
    displacement = signed8(buffer[next]);
    next += 1;
    displacementSize = 1;
  } else if (mod === 2) {
    displacement = buffer.readInt32LE(next);
    next += 4;
    displacementSize = 4;
  }
  return {
    cursor: next,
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
    displacementSize,
    absolute,
  };
}

function formatMemory(modrm, prefix = '') {
  if (modrm.absolute && modrm.indexReg === null) {
    return `[${prefix}${hex(modrm.displacement)}]`;
  }
  const parts = [];
  if (modrm.baseReg !== null) parts.push(REG32[modrm.baseReg]);
  if (modrm.indexReg !== null) {
    parts.push(modrm.scale === 1 ? REG32[modrm.indexReg] : `${REG32[modrm.indexReg]}*${modrm.scale}`);
  }
  let text = parts.join('+');
  const displacement = modrm.displacement ?? 0;
  if (displacement !== 0 || parts.length === 0) {
    if (parts.length === 0) {
      text = hex(displacement);
    } else if (displacement < 0) {
      text += `-${hex(-displacement, 0)}`;
    } else {
      text += `+${hex(displacement, 0)}`;
    }
  }
  return `[${prefix}${text}]`;
}

function formatRm(modrm, width, prefix = '') {
  if (modrm.isMemory) {
    const sizeTag = width === 1 ? 'byte' : width === 2 ? 'word' : 'dword';
    return `${sizeTag} ${formatMemory(modrm, prefix)}`;
  }
  return regName(modrm.rmReg, width);
}

function decodeInstruction(buffer, position, fileOffsetToVirtualAddress) {
  const start = position;
  let cursor = position;
  let operandSize = 32;
  let addressSize = 32;
  let repeatPrefix = null;
  let lockPrefix = false;
  let segmentPrefix = '';
  let prefix66 = false;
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
      const names = new Map([
        [0x26, 'es:'],
        [0x2e, 'cs:'],
        [0x36, 'ss:'],
        [0x3e, 'ds:'],
        [0x64, 'fs:'],
        [0x65, 'gs:'],
      ]);
      segmentPrefix = names.get(byte);
      cursor += 1;
    } else {
      break;
    }
  }
  const instructionAddress = fileOffsetToVirtualAddress + start;
  const opcode = buffer[cursor];
  cursor += 1;
  const width = operandSize / 8;
  let opcode2 = null;
  let mnemonic = '';
  let operands = [];
  let immediate = null;
  let immediateSize = 0;
  let target = null;
  let modrm = null;
  let controlFlow = null;
  let memoryAccess = null;
  let pointerArithmetic = null;
  let comparison = null;
  let valid = true;
  let clearsTracking = false;
  let operation = null;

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
  const takeModRm = (rmWidth, accessMode = null) => {
    modrm = parseModRm(buffer, cursor);
    cursor = modrm.cursor;
    if (modrm.isMemory && accessMode) {
      memoryAccess = {
        mode: accessMode,
        width: rmWidth,
        baseReg: modrm.baseReg,
        indexReg: modrm.indexReg,
        scale: modrm.scale,
        displacement: modrm.displacement,
        absolute: modrm.absolute,
        segmentPrefix,
      };
    }
    return formatRm(modrm, rmWidth, segmentPrefix);
  };
  const readRelative = (size, name, flow) => {
    const displacement = size === 1 ? signed8(buffer[cursor]) : buffer.readInt32LE(cursor);
    cursor += size;
    target = (fileOffsetToVirtualAddress + cursor + displacement) >>> 0;
    mnemonic = name;
    operands = [hex(target)];
    controlFlow = flow;
  };

  if (opcode === 0x0f) {
    opcode2 = buffer[cursor];
    cursor += 1;
    const second = opcode2;
    if (second >= 0x80 && second <= 0x8f) {
      readRelative(4, JCC[second - 0x80], 'conditional');
    } else if ([0x05, 0x06, 0x08, 0x09, 0x0b, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x77, 0xaa].includes(second)) {
      const names = new Map([
        [0x05, 'syscall'],
        [0x06, 'clts'],
        [0x08, 'invd'],
        [0x09, 'wbinvd'],
        [0x0b, 'ud2'],
        [0x30, 'wrmsr'],
        [0x31, 'rdtsc'],
        [0x32, 'rdmsr'],
        [0x33, 'rdpmc'],
        [0x34, 'sysenter'],
        [0x35, 'sysexit'],
        [0x77, 'emms'],
        [0xaa, 'rsm'],
      ]);
      mnemonic = names.get(second);
    } else if ([0xb0, 0xb1].includes(second)) {
      mnemonic = 'cmpxchg';
      const rmWidth = second === 0xb0 ? 1 : width;
      const rmText = takeModRm(rmWidth, 'readwrite');
      operands = [rmText, regName(modrm.regField, rmWidth)];
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(second)) {
      const sourceWidth = second === 0xb6 || second === 0xbe ? 1 : 2;
      const rmText = takeModRm(sourceWidth, 'read');
      mnemonic = second >= 0xbe ? 'movsx' : 'movzx';
      operands = [regName(modrm.regField, width), rmText];
      operation = 'extend';
    } else if (second === 0xaf) {
      const rmText = takeModRm(width, 'read');
      mnemonic = 'imul';
      operands = [regName(modrm.regField, width), rmText];
    } else if (second >= 0x40 && second <= 0x4f) {
      const rmText = takeModRm(width, 'read');
      mnemonic = `cmov${CC[second - 0x40]}`;
      operands = [regName(modrm.regField, width), rmText];
    } else if (second >= 0x90 && second <= 0x9f) {
      const rmText = takeModRm(1, 'write');
      mnemonic = `set${CC[second - 0x90]}`;
      operands = [rmText];
    } else if ([0xa3, 0xab, 0xb3, 0xbb].includes(second)) {
      const rmWidth = second === 0xab || second === 0xb3 || second === 0xbb ? width : width;
      const rmText = takeModRm(second === 0xa3 || second === 0xab ? width : rmWidth, 'read');
      const names = new Map([
        [0xa3, 'bt'],
        [0xab, 'bts'],
        [0xb3, 'btr'],
        [0xbb, 'btc'],
      ]);
      mnemonic = names.get(second);
      operands = [rmText, regName(modrm.regField, width)];
      if (second !== 0xa3 && modrm.isMemory) memoryAccess.mode = 'readwrite';
    } else if ([0xa4, 0xa5, 0xac, 0xad].includes(second)) {
      const countImmediate = second === 0xa4 || second === 0xac;
      const rmWidth = second === 0xa4 || second === 0xac ? 1 : width;
      const rmText = takeModRm(rmWidth, 'readwrite');
      mnemonic = second === 0xa4 || second === 0xa5 ? 'shld' : 'shrd';
      operands = [rmText, regName(modrm.regField, rmWidth)];
      if (countImmediate) operands.push(`0x${readImmediate(1).toString(16)}`);
      else operands.push('cl');
    } else if ([0xba].includes(second)) {
      const rmText = takeModRm(width, 'read');
      const groupNames = ['bt', 'bts', 'btr', 'btc'];
      const group = modrm.regField;
      mnemonic = group >= 4 && group <= 7 ? groupNames[group - 4] : `group8-0fba-${group}`;
      operands = [rmText, `0x${readImmediate(1).toString(16)}`];
      if (group >= 5 && group <= 7 && modrm.isMemory) memoryAccess.mode = 'readwrite';
    } else if ([0xbc, 0xbd].includes(second)) {
      const rmText = takeModRm(width, 'read');
      mnemonic = second === 0xbc ? 'bsf' : 'bsr';
      operands = [regName(modrm.regField, width), rmText];
    } else if ([0xc0, 0xc1].includes(second)) {
      const rmWidth = second === 0xc0 ? 1 : width;
      const rmText = takeModRm(rmWidth, 'readwrite');
      mnemonic = 'xadd';
      operands = [rmText, regName(modrm.regField, rmWidth)];
    } else if ([0xc8, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xce, 0xcf].includes(second)) {
      mnemonic = 'bswap';
      const regIndex = second - 0xc8;
      operands = [regName(regIndex, 32)];
    } else if (second === 0xa2) {
      mnemonic = 'cpuid';
      clearsTracking = true;
    } else if ([0x70, 0x71, 0x72, 0x73].includes(second)) {
      const rmText = takeModRm(8, 'readwrite');
      mnemonic = `mmx-shift-${second.toString(16)}`;
      operands = [rmText, `0x${readImmediate(1).toString(16)}`];
    } else if ([0xc2, 0xc4, 0xc5, 0xc6].includes(second)) {
      const rmText = takeModRm(16, 'read');
      mnemonic = `sse-${second.toString(16)}`;
      operands = [`xmm${modrm.regField}`, rmText];
      if ([0xc2, 0xc6].includes(second)) operands.push(`0x${readImmediate(1).toString(16)}`);
    } else if (second === 0xc7) {
      const rmText = takeModRm(8, 'readwrite');
      mnemonic = 'cmpxchg8b';
      operands = [rmText];
    } else if (second >= 0x10 && second <= 0x17
      || second >= 0x28 && second <= 0x2f
      || second >= 0x50 && second <= 0x6f
      || second >= 0x74 && second <= 0x7f
      || second >= 0xd0 && second <= 0xff) {
      const rmText = takeModRm(16, 'read');
      mnemonic = `sse-${second.toString(16)}`;
      operands = [`xmm${modrm.regField}`, rmText];
    } else if ([0x18, 0x1f, 0x1e, 0xae].includes(second)) {
      const rmText = takeModRm(width, null);
      mnemonic = second === 0x1f ? 'nop' : second === 0x18 ? 'prefetch' : `misc-${second.toString(16)}`;
      operands = [rmText];
    } else {
      takeModRm(width, 'read');
      mnemonic = `op0f${second.toString(16)}`;
      operands = [formatRm(modrm, width, segmentPrefix)];
    }
  } else if (opcode <= 0x3f && (opcode & 7) < 4) {
    const operationIndex = opcode >> 3;
    const lowWidth = (opcode & 1) === 0 ? 1 : width;
    const directionRegisterFirst = (opcode & 2) !== 0;
    const rmText = takeModRm(lowWidth, directionRegisterFirst ? 'read' : 'readwrite');
    const regText = regName(modrm.regField, lowWidth);
    mnemonic = ALU[operationIndex];
    operands = directionRegisterFirst ? [regText, rmText] : [rmText, regText];
    if (operationIndex === 7) {
      comparison = { kind: 'cmp', width: lowWidth, immediate: null };
    } else if (operationIndex === 5 && modrm.mod === 3 && (opcode & 1) === 1) {
      pointerArithmetic = { operation: 'sub', register: modrm.rmReg, immediate: null };
    } else if (operationIndex === 0 && modrm.mod === 3 && (opcode & 1) === 1) {
      pointerArithmetic = { operation: 'add', register: modrm.rmReg, immediate: null };
    }
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    const value = readImmediate(1);
    const operationIndex = opcode >> 3;
    mnemonic = ALU[operationIndex];
    operands = ['al', `0x${value.toString(16)}`];
    if (opcode === 0x3c) comparison = { kind: 'cmp', width: 1, immediate: value, accumulator: true };
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    const value = readImmediate(width);
    const operationIndex = opcode >> 3;
    mnemonic = ALU[operationIndex];
    operands = [regName(0, width), `0x${value.toString(16)}`];
    if (opcode === 0x3d) comparison = { kind: 'cmp', width, immediate: value, accumulator: true };
    if (opcode === 0x05 || opcode === 0x2d) {
      pointerArithmetic = {
        operation: opcode === 0x05 ? 'add' : 'sub',
        register: 0,
        immediate: signed32(value),
      };
    }
  } else if (opcode >= 0x40 && opcode <= 0x47) {
    mnemonic = 'inc';
    operands = [regName(opcode - 0x40, width)];
    pointerArithmetic = { operation: 'inc', register: opcode - 0x40, immediate: 1 };
  } else if (opcode >= 0x48 && opcode <= 0x4f) {
    mnemonic = 'dec';
    operands = [regName(opcode - 0x48, width)];
    pointerArithmetic = { operation: 'dec', register: opcode - 0x48, immediate: -1 };
  } else if (opcode >= 0x50 && opcode <= 0x57) {
    mnemonic = 'push';
    operands = [regName(opcode - 0x50, width)];
  } else if (opcode >= 0x58 && opcode <= 0x5f) {
    mnemonic = 'pop';
    operands = [regName(opcode - 0x58, width)];
  } else if (opcode === 0x60) {
    mnemonic = 'pushad';
  } else if (opcode === 0x61) {
    mnemonic = 'popad';
    clearsTracking = true;
  } else if (opcode === 0x63) {
    const rmText = takeModRm(2, 'read');
    mnemonic = 'arpl';
    operands = [rmText, regName(modrm.regField, 2)];
  } else if (opcode === 0x68) {
    const value = readImmediate(width);
    mnemonic = 'push';
    operands = [`0x${value.toString(16)}`];
  } else if (opcode === 0x69 || opcode === 0x6b) {
    const rmText = takeModRm(width, 'read');
    mnemonic = 'imul';
    operands = [regName(modrm.regField, width), rmText];
    const value = readImmediate(opcode === 0x6b ? 1 : width);
    operands.push(hex(opcode === 0x6b ? signed8(value) >>> 0 : value));
  } else if (opcode === 0x6a) {
    const value = readImmediate(1);
    mnemonic = 'push';
    operands = [hex(signed8(value) >>> 0)];
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    readRelative(1, JCC[opcode - 0x70], 'conditional');
  } else if (opcode === 0x80 || opcode === 0x81 || opcode === 0x83) {
    const rmWidth = opcode === 0x80 ? 1 : width;
    const rmText = takeModRm(rmWidth, 'readwrite');
    const value = readImmediate(opcode === 0x81 ? width : 1);
    const normalized = opcode === 0x80 ? value : opcode === 0x83 ? signed8(value) : signed32(value);
    mnemonic = ALU[modrm.regField] ?? `group1-${modrm.regField}`;
    operands = [rmText, hex(normalized >>> 0)];
    if (modrm.regField === 7) comparison = { kind: 'cmp', width: rmWidth, immediate: normalized };
    if ((modrm.regField === 0 || modrm.regField === 5) && modrm.mod === 3 && width === 4) {
      pointerArithmetic = {
        operation: mnemonic,
        register: modrm.rmReg,
        immediate: normalized,
      };
    }
  } else if (opcode === 0x84 || opcode === 0x85) {
    const testWidth = opcode === 0x84 ? 1 : width;
    const rmText = takeModRm(testWidth, 'read');
    mnemonic = 'test';
    operands = [rmText, regName(modrm.regField, testWidth)];
    comparison = { kind: 'test', width: testWidth, immediate: null };
  } else if (opcode === 0x86 || opcode === 0x87) {
    const xchgWidth = opcode === 0x86 ? 1 : width;
    const rmText = takeModRm(xchgWidth, 'readwrite');
    mnemonic = 'xchg';
    operands = [rmText, regName(modrm.regField, xchgWidth)];
  } else if ([0x88, 0x89].includes(opcode)) {
    const movWidth = opcode === 0x88 ? 1 : width;
    const rmText = takeModRm(movWidth, 'write');
    mnemonic = 'mov';
    operands = [rmText, regName(modrm.regField, movWidth)];
  } else if ([0x8a, 0x8b].includes(opcode)) {
    const movWidth = opcode === 0x8a ? 1 : width;
    const rmText = takeModRm(movWidth, 'read');
    mnemonic = 'mov';
    operands = [regName(modrm.regField, movWidth), rmText];
  } else if (opcode === 0x8c || opcode === 0x8e) {
    const rmText = takeModRm(2, opcode === 0x8c ? 'write' : 'read');
    mnemonic = 'mov';
    operands = opcode === 0x8c
      ? [rmText, SEGMENT[modrm.regField]]
      : [SEGMENT[modrm.regField], rmText];
  } else if (opcode === 0x8d) {
    modrm = parseModRm(buffer, cursor);
    cursor = modrm.cursor;
    mnemonic = 'lea';
    operands = [regName(modrm.regField, width), formatMemory(modrm, segmentPrefix)];
  } else if (opcode === 0x8f) {
    const rmText = takeModRm(width, 'read');
    mnemonic = 'pop';
    operands = [rmText];
  } else if (opcode === 0x90) {
    mnemonic = 'nop';
  } else if (opcode >= 0x91 && opcode <= 0x97) {
    mnemonic = 'xchg';
    operands = [regName(opcode - 0x90, width), regName(0, width)];
  } else if ([0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f].includes(opcode)) {
    const names = new Map([
      [0x98, 'cwde'],
      [0x99, 'cdq'],
      [0x9b, 'fwait'],
      [0x9c, 'pushfd'],
      [0x9d, 'popfd'],
      [0x9e, 'sahf'],
      [0x9f, 'lahf'],
    ]);
    mnemonic = names.get(opcode);
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    const movWidth = opcode === 0xa0 || opcode === 0xa2 ? 1 : width;
    const address = readImmediate(4);
    modrm = {
      cursor,
      modrmByte: null,
      mod: 0,
      regField: 0,
      rmField: 5,
      rmReg: null,
      isMemory: true,
      baseReg: null,
      indexReg: null,
      scale: 1,
      displacement: address,
      displacementSize: 4,
      absolute: true,
    };
    const memory = formatMemory(modrm, segmentPrefix);
    mnemonic = 'mov';
    operands = opcode === 0xa0 || opcode === 0xa1
      ? [regName(0, movWidth), memory]
      : [memory, regName(0, movWidth)];
    memoryAccess = {
      mode: opcode === 0xa0 || opcode === 0xa1 ? 'read' : 'write',
      width: movWidth,
      baseReg: null,
      indexReg: null,
      scale: 1,
      displacement: address,
      absolute: true,
      segmentPrefix,
    };
  } else if ((opcode >= 0xa4 && opcode <= 0xa7) || (opcode >= 0xaa && opcode <= 0xaf)) {
    const names = new Map([
      [0xa4, 'movsb'],
      [0xa5, 'movsd'],
      [0xa6, 'cmpsb'],
      [0xa7, 'cmpsd'],
      [0xaa, 'stosb'],
      [0xab, 'stosd'],
      [0xac, 'lodsb'],
      [0xad, 'lodsd'],
      [0xae, 'scasb'],
      [0xaf, 'scasd'],
    ]);
    mnemonic = names.get(opcode);
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    const testWidth = opcode === 0xa8 ? 1 : width;
    const value = readImmediate(testWidth);
    mnemonic = 'test';
    operands = [regName(0, testWidth), hex(value)];
    comparison = { kind: 'test', width: testWidth, immediate: value, accumulator: true };
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    const value = readImmediate(1);
    mnemonic = 'mov';
    operands = [regName(opcode - 0xb0, 1), `0x${value.toString(16)}`];
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    const value = readImmediate(width);
    mnemonic = 'mov';
    operands = [regName(opcode - 0xb8, width), hex(value)];
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    const shiftWidth = opcode === 0xc0 ? 1 : width;
    const rmText = takeModRm(shiftWidth, 'readwrite');
    const value = readImmediate(1);
    const names = ['rol', 'ror', 'rcl', 'rcr', 'shl', 'shr', 'sal', 'sar'];
    mnemonic = names[modrm.regField] ?? `shift-${modrm.regField}`;
    operands = [rmText, `0x${value.toString(16)}`];
  } else if (opcode === 0xc2 || opcode === 0xca) {
    const value = readImmediate(2);
    mnemonic = 'ret';
    operands = [`0x${value.toString(16)}`];
    controlFlow = 'return';
  } else if (opcode === 0xc3 || opcode === 0xcb) {
    mnemonic = 'ret';
    controlFlow = 'return';
  } else if (opcode === 0xc4 || opcode === 0xc5 || opcode === 0x62) {
    const rmText = takeModRm(width, 'read');
    mnemonic = 'bound-or-les';
    operands = [regName(modrm.regField, width), rmText];
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    const movWidth = opcode === 0xc6 ? 1 : width;
    const rmText = takeModRm(movWidth, 'write');
    const value = readImmediate(movWidth);
    mnemonic = 'mov';
    operands = [rmText, hex(value)];
  } else if (opcode === 0xc8) {
    const size = readImmediate(2);
    const level = readImmediate(1);
    mnemonic = 'enter';
    operands = [`0x${size.toString(16)}`, `0x${level.toString(16)}`];
  } else if (opcode === 0xc9) {
    mnemonic = 'leave';
    clearsTracking = true;
  } else if (opcode === 0xcc) {
    mnemonic = 'int3';
  } else if (opcode === 0xcd) {
    const value = readImmediate(1);
    mnemonic = 'int';
    operands = [`0x${value.toString(16)}`];
  } else if (opcode === 0xce || opcode === 0xcf) {
    mnemonic = opcode === 0xce ? 'into' : 'iretd';
    controlFlow = 'return';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    const shiftWidth = opcode <= 0xd1 ? 1 : width;
    const rmText = takeModRm(shiftWidth, 'readwrite');
    const names = ['rol', 'ror', 'rcl', 'rcr', 'shl', 'shr', 'sal', 'sar'];
    mnemonic = names[modrm.regField] ?? `shift-${modrm.regField}`;
    operands = [rmText, opcode <= 0xd1 ? '1' : 'cl'];
    if (opcode <= 0xd1) readImmediate(0);
  } else if (opcode === 0xd4 || opcode === 0xd5) {
    const value = readImmediate(1);
    mnemonic = opcode === 0xd4 ? 'aam' : 'aad';
    operands = [`0x${value.toString(16)}`];
  } else if (opcode === 0xd6 || opcode === 0xd7) {
    mnemonic = opcode === 0xd6 ? 'salc' : 'xlat';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    modrm = parseModRm(buffer, cursor);
    cursor = modrm.cursor;
    const rmWidth = 10;
    const rmText = modrm.isMemory
      ? formatMemory(modrm, segmentPrefix)
      : `st(${modrm.rmField})`;
    mnemonic = `x87-${opcode.toString(16)}`;
    operands = [`st(${modrm.regField})`, rmText];
    if (modrm.isMemory) {
      memoryAccess = {
        mode: 'readwrite',
        width: rmWidth,
        baseReg: modrm.baseReg,
        indexReg: modrm.indexReg,
        scale: modrm.scale,
        displacement: modrm.displacement,
        absolute: modrm.absolute,
        segmentPrefix,
      };
    }
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    const size = 1;
    const displacement = signed8(buffer[cursor]);
    cursor += size;
    target = (fileOffsetToVirtualAddress + cursor + displacement) >>> 0;
    const names = ['loopne', 'loope', 'loop', 'jecxz'];
    mnemonic = names[opcode - 0xe0];
    operands = [hex(target)];
    controlFlow = 'conditional';
  } else if ([0xe4, 0xe5, 0xe6, 0xe7].includes(opcode)) {
    const value = readImmediate(1);
    mnemonic = opcode <= 0xe5 ? 'in' : 'out';
    operands = opcode <= 0xe5 ? [regName(0, width), `0x${value.toString(16)}`] : [`0x${value.toString(16)}`, regName(0, width)];
  } else if (opcode === 0xe8) {
    readRelative(4, 'call', 'call');
  } else if (opcode === 0xe9) {
    readRelative(4, 'jmp', 'unconditional');
  } else if (opcode === 0xea) {
    const targetValue = readImmediate(4);
    const segment = readImmediate(2);
    mnemonic = 'jmp-far';
    operands = [hex(targetValue), `0x${segment.toString(16)}`];
    controlFlow = 'unconditional';
  } else if (opcode === 0xeb) {
    const displacement = signed8(buffer[cursor]);
    cursor += 1;
    target = (fileOffsetToVirtualAddress + cursor + displacement) >>> 0;
    mnemonic = 'jmp';
    operands = [hex(target)];
    controlFlow = 'unconditional';
  } else if ([0xf1, 0xf4, 0xf5, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd].includes(opcode)) {
    const names = new Map([
      [0xf1, 'int1'],
      [0xf4, 'hlt'],
      [0xf5, 'cmc'],
      [0xf8, 'clc'],
      [0xf9, 'stc'],
      [0xfa, 'cli'],
      [0xfb, 'sti'],
      [0xfc, 'cld'],
      [0xfd, 'std'],
    ]);
    mnemonic = names.get(opcode);
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const unaryWidth = opcode === 0xf6 ? 1 : width;
    const rmText = takeModRm(unaryWidth, 'read');
    if (modrm.regField <= 1) {
      const value = readImmediate(unaryWidth);
      mnemonic = 'test';
      operands = [rmText, hex(value)];
      comparison = { kind: 'test', width: unaryWidth, immediate: value };
    } else {
      const names = ['test', 'test', 'not', 'neg', 'mul', 'imul', 'div', 'idiv'];
      mnemonic = names[modrm.regField];
      operands = [rmText];
      if (modrm.isMemory) memoryAccess.mode = modrm.regField === 2 ? 'readwrite' : 'read';
    }
  } else if (opcode === 0xfe || opcode === 0xff) {
    const unaryWidth = opcode === 0xfe ? 1 : width;
    const rmText = takeModRm(unaryWidth, 'read');
    const group = modrm.regField;
    if (group === 0 || group === 1) {
      mnemonic = group === 0 ? 'inc' : 'dec';
      operands = [rmText];
      if (modrm.mod === 3 && unaryWidth === 4) {
        pointerArithmetic = {
          operation: mnemonic,
          register: modrm.rmReg,
          immediate: group === 0 ? 1 : -1,
        };
      }
      if (modrm.isMemory) memoryAccess.mode = 'readwrite';
    } else if (group === 2 || group === 6) {
      mnemonic = group === 2 ? 'call' : 'push';
      operands = [rmText];
      if (group === 2) controlFlow = 'indirect-call';
    } else if (group === 4) {
      mnemonic = 'jmp';
      operands = [rmText];
      controlFlow = 'indirect-jump';
    } else {
      mnemonic = `group5-${group}`;
      operands = [rmText];
    }
  } else {
    valid = false;
    mnemonic = 'db';
    operands = [`0x${opcode.toString(16)}`];
  }

  const length = Math.max(1, cursor - start);
  const prefixText = `${lockPrefix ? 'lock ' : ''}${repeatPrefix ? `rep${repeatPrefix === 0xf2 ? 'ne' : ''} ` : ''}`;
  return {
    address: instructionAddress,
    start,
    length,
    bytes: buffer.subarray(start, start + length),
    opcode,
    opcode2,
    mnemonic,
    operands,
    text: `${prefixText}${mnemonic}${operands.length ? ` ${operands.join(', ')}` : ''}`,
    immediate,
    immediateSize,
    target,
    controlFlow,
    memoryAccess,
    pointerArithmetic,
    comparison,
    modrm,
    operandSize,
    addressSize,
    valid,
    clearsTracking,
    operation,
  };
}

function decodeSpan(clientPe, address, size) {
  const fileOffset = clientPe.virtualToFileOffset(address);
  if (fileOffset < 0) throw new Error(`unmapped span ${hex(address)}`);
  const end = fileOffset + size;
  let cursor = fileOffset;
  const instructions = [];
  while (cursor < end) {
    const instruction = decodeInstruction(clientPe.buffer, cursor, address - fileOffset);
    instructions.push(instruction);
    cursor += instruction.length;
    if (instruction.length <= 0) throw new Error('zero-length instruction');
  }
  return {
    address,
    size,
    exactBoundary: cursor === end,
    invalidCount: instructions.filter((instruction) => !instruction.valid).length,
    instructions,
  };
}

function parseDisasmArgs(argv) {
  const serverMode = argv.includes('--disasm-server');
  const index = argv.indexOf(serverMode ? '--disasm-server' : '--disasm');
  if (index < 0) return null;
  const addressText = argv[index + 1];
  const sizeText = argv[index + 2];
  if (!addressText || !sizeText) {
    throw new Error(
      `usage: ${serverMode ? '--disasm-server' : '--disasm'} 0xADDRESS 256`,
    );
  }
  return {
    address: Number.parseInt(addressText, 0) >>> 0,
    size: Number.parseInt(sizeText, 0),
    serverMode,
  };
}

function debugDisassemble() {
  const request = parseDisasmArgs(process.argv.slice(2));
  if (!request) return false;
  const binaryBuffer = fs.readFileSync(request.serverMode ? serverPath : clientPath);
  const binary = request.serverMode
    ? parseServerElf(binaryBuffer, (condition, message) => {
        if (!condition) throw new Error(message);
      })
    : parseClientPe(binaryBuffer, (condition, message) => {
        if (!condition) throw new Error(message);
      });
  binary.buffer = binaryBuffer;
  const span = decodeSpan(binary, request.address, request.size);
  for (const instruction of span.instructions) {
    process.stdout.write(
      `${hex(instruction.address)}  ${instruction.bytes.toString('hex').padEnd(24)}  ${instruction.text}\n`,
    );
  }
  process.stderr.write(
    `decoded ${span.instructions.length} instructions, ${span.invalidCount} invalid, exact=${span.exactBoundary}\n`,
  );
  return true;
}

if (debugDisassemble()) {
  process.exit(0);
}

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-19',
  index: 85,
  evidenceId: 'E130',
  issue: 83,
  routeKey: 'R85E130',
  primaryRoutes: Object.freeze(['RR-06', 'RR-07', 'RR-16']),
  relatedRoutes: Object.freeze([]),
  status: 'B-partial',
});

const scriptRelativePath = 'gayax-web/scripts/verify-e130-input-hotkeys.mjs';
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-85-RR-06-RR-07-RR-16-E130-客户端输入映射技能快捷键与协议派发静态合同.md';
const reportPath = path.join(repoRoot, reportRelativePath);
const oldReportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-85-RR-06-RR-07-RR-16-E130-客户端输入映射技能快捷键与协议派发静态合同.md';
const oldReportPath = path.join(repoRoot, oldReportRelativePath);
const outputDirectoryRelative = 'gayax-web/output/reverse-e130-input-hotkeys';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e130-input-hotkeys',
);
const writeMode = process.argv.includes('--write');
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const DEPENDENCY_SPECS = Object.freeze([
  {
    id: 'client',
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
    filePath: serverPath,
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'e102_script',
    role: 'frozen-e102-input-shortcut-verifier',
    logicalPath: 'gayax-web/scripts/verify-input-shortcuts-contract.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-input-shortcuts-contract.mjs'),
    bytes: 114_083,
    sha256: '3fc6991b5624ab4570da83ccd1c218c7af8f08f26c898bc78c1574d05932536b',
  },
  {
    id: 'e102_evidence',
    role: 'frozen-e102-input-shortcut-evidence',
    logicalPath: 'gayax-web/output/reverse-e102-input-shortcuts/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e102-input-shortcuts', 'evidence.json'),
    bytes: 198_695,
    sha256: '0025e678acde5665d4056d4956726c86d635e4d6d07ea7b7ca558864514c92dd',
  },
  {
    id: 'e102_report',
    role: 'frozen-e102-input-shortcut-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    ),
    bytes: 29_729,
    sha256: 'ea1a1f445940eca92aad656934b3d7b84b30ded54f7692b27da56897dcbb0b52',
  },
  {
    id: 'e118_script',
    role: 'frozen-e118-protocol-handler-verifier',
    logicalPath: 'gayax-web/scripts/verify-e118-protocol-handlers.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e118-protocol-handlers.mjs'),
    bytes: 244_049,
    sha256: '05715ca08d075de18fa11b6a8e82aabe6af88c2f652beef2c2235ac96234dc7b',
  },
  {
    id: 'e118_evidence',
    role: 'frozen-e118-protocol-handler-evidence',
    logicalPath: 'gayax-web/output/reverse-e118-protocol-handlers/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e118-protocol-handlers', 'evidence.json'),
    bytes: 644_931,
    sha256: 'e8998dbcde89158dcac2f79cef6ee6586b17eb95f561498e71e9b6a3aae050ae',
  },
  {
    id: 'e84_evidence',
    role: 'frozen-e84-combat-mob-evidence',
    logicalPath: 'gayax-web/output/reverse-e84-combat-mob/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e84-combat-mob', 'evidence.json'),
    bytes: 93_432,
    sha256: '230bd27249db2e13f8f8618ab7e1c5b9e6540d84b5a340e7848d9bcf4d564901',
  },
  {
    id: 'e95_evidence',
    role: 'frozen-e95-downlink-evidence',
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e95-protocol-downlink', 'evidence.json'),
    bytes: 1_513_324,
    sha256: '58247ee19b28909615a796ed1a6b7408c63cd3979be76fa4be6f9059aefa2ec2',
  },
  {
    id: 'e95_registry',
    role: 'frozen-e95-downlink-registry',
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e95-protocol-downlink',
      'downlink-registry.json',
    ),
    bytes: 1_433_288,
    sha256: '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  },
  {
    id: 'e95_matrix',
    role: 'frozen-e95-handler-matrix',
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e95-protocol-downlink',
      'handler-matrix.json',
    ),
    bytes: 1_813_556,
    sha256: '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5',
  },
  {
    id: 'e99_evidence',
    role: 'frozen-e99-skill-dat-evidence',
    logicalPath: 'gayax-web/output/reverse-e99-skill-dat-contract/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e99-skill-dat-contract', 'evidence.json'),
    bytes: 504_475,
    sha256: '3c4467fe9dec4396f5d17b04cda59ded6b15155f78f97451c7b3c448a1e0a080',
  },
  {
    id: 'e104_evidence',
    role: 'frozen-e104-mob-range-navigation-evidence',
    logicalPath: 'gayax-web/output/reverse-e104-mob-ranges-navigation/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e104-mob-ranges-navigation',
      'evidence.json',
    ),
    bytes: 172_523,
    sha256: '4029bb3fdff0fbcfaf2d511fc2ad12352fb982fddffe3dbeb44b2bb6d4a114ee',
  },
  {
    id: 'e120_evidence',
    role: 'frozen-e120-weapon-skill-damage-evidence',
    logicalPath: 'gayax-web/output/reverse-e120-weapon-skill-damage-static/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e120-weapon-skill-damage-static',
      'evidence.json',
    ),
    bytes: 275_887,
    sha256: 'c4fa5a56c0f663b31a59af6e2d73087b3966da4af814f63783881e2f8425f8bb',
  },
  {
    id: 'e120_script',
    role: 'frozen-e120-weapon-skill-damage-verifier',
    logicalPath: 'gayax-web/scripts/verify-e120-weapon-skill-damage-static.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e120-weapon-skill-damage-static.mjs'),
    bytes: 172_940,
    sha256: '56352b89c6a44eeca763d47d16610538bdf98a7e0474d0ce8b1379bcbdd83615',
  },
  {
    id: 'e125_evidence',
    role: 'frozen-e125-spawn-battle-cast-evidence',
    logicalPath: 'gayax-web/output/reverse-e125-spawn-battle-cast-static/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e125-spawn-battle-cast-static',
      'evidence.json',
    ),
    bytes: 306_572,
    sha256: '6a0f527e1e07ebce4bf0c4d8f31f8ce9db8224cabaacba60fd44033e971d24cc',
  },
  {
    id: 'e125_script',
    role: 'frozen-e125-spawn-battle-cast-verifier',
    logicalPath: 'gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e125-spawn-battle-cast-static.mjs'),
    bytes: 193_181,
    sha256: '224f8838ecd35dbc551515e6505ed24fbd4368922a8cdddd30984f7f8545e861',
  },
  {
    id: 'e127_evidence',
    role: 'frozen-e127-direction-minimap-evidence',
    logicalPath: 'gayax-web/output/reverse-e127-direction-minimap-consumers/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e127-direction-minimap-consumers',
      'evidence.json',
    ),
    bytes: 146_078,
    sha256: 'addec0e2b61f82926625cc30ab59afeea0912b8368fd0752613b5ded1f108939',
  },
  {
    id: 'e127_script',
    role: 'frozen-e127-direction-minimap-verifier',
    logicalPath: 'gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e127-direction-minimap-consumers.mjs'),
    bytes: 154_629,
    sha256: 'b2375a692d9562a982402bf233835f8760dd4ad83ccd8ac5922644c86d04a996',
  },
  {
    id: 'e128_evidence',
    role: 'frozen-e128-damage-hp-death-resource-evidence',
    logicalPath: 'gayax-web/output/reverse-e128-damage-hp-death-resource-static/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e128-damage-hp-death-resource-static',
      'evidence.json',
    ),
    bytes: 338_828,
    sha256: 'a45064c870c9f2d693d45b5e5b9445c69fab2857198b49b2ea34b53cf92ae58e',
  },
  {
    id: 'e128_script',
    role: 'frozen-e128-damage-hp-death-resource-verifier',
    logicalPath: 'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs',
    filePath: path.join(
      projectRoot,
      'scripts',
      'verify-e128-damage-hp-death-resource-static.mjs',
    ),
    bytes: 213_994,
    sha256: 'e43adf7b8116c0826d9b4363a167021759a9f3bd8b8da97983c4c3b270d5e4f7',
  },
  {
    id: 'e129_evidence',
    role: 'frozen-e129-map-residuals-evidence',
    logicalPath: 'gayax-web/output/reverse-e129-map-residuals/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e129-map-residuals', 'evidence.json'),
    bytes: 122_380,
    sha256: '44f596d6a1fca20b94c3092d43b676aa85107aea63bd0abda21a39ce82c7057c',
  },
  {
    id: 'e129_script',
    role: 'frozen-e129-map-residuals-verifier',
    logicalPath: 'gayax-web/scripts/verify-e129-map-residuals.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e129-map-residuals.mjs'),
    bytes: 102_620,
    sha256: '1474ff7f73c9ee53b69db25ce395b99114b29e6f8a42be0f899a25123cfeb54e',
  },
]);

const CLIENT_SECTION_SPECS = Object.freeze([
  ['text', '.text', 0x0026c962, 0x00001000, 0x0026d000, 0x00001000, '20329a5dc5f17011d95a4ad85d8aebcc904eedc89989a193f3b009a6d3b16826'],
  ['rdata', '.rdata', 0x00180e82, 0x0026e000, 0x00181000, 0x0026e000, '0631f9fb9d752e781997bcb2fac2f956b12116c6f9be485134cf585d959ead73'],
  ['data', '.data', 0x000d4914, 0x003ef000, 0x00026000, 0x003ef000, '9792b183f6f7832a2a751033a5c081750f51cf0cc1fa8664887981bd90dee0cd'],
  ['data1', '.data1', 0x00000920, 0x004c4000, 0x00001000, 0x00415000, '2f7b968454b20b9ed084a3116562c086fc9c6c784950558f345a1fd84d68ced6'],
  ['rsrc', '.rsrc', 0x0000cf78, 0x004c5000, 0x0000d000, 0x00416000, '960a1e7517e024b16179ad8ce49fa8f59e72ad080f2df13919a2d6be94ba9ac2'],
].map(([id, name, virtualSize, virtualAddress, rawSize, rawOffset, hash]) =>
  Object.freeze({ id, name, virtualSize, virtualAddress, rawSize, rawOffset, sha256: hash }),
));

const SERVER_SECTION_SPECS = Object.freeze([
  ['text', '.text', 1, 6, 0x0804a250, 0x002250, 1_004_384, '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f'],
  ['rodata', '.rodata', 1, 2, 0x0813f5e0, 0x0f75e0, 159_490, 'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7'],
  ['data', '.data', 1, 3, 0x08167000, 0x11f000, 77_472, '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd'],
  ['bss', '.bss', 8, 3, 0x0817a1c0, 0x1321c0, 398_805_760, null],
  ['stab', '.stab', 1, 0, 0, 0x1321c0, 1_134_036, 'c1cea722f73997031991c550c023a2d4d37e9d8bb8f5e781ae4bcd33a7110d39'],
  ['stabstr', '.stabstr', 3, 0, 0, 0x246f94, 849_598, '01ed33db1b79614200c46aa8a356bc38fc56a1491f59455ba9121e16b4b98c0e'],
  ['symtab', '.symtab', 2, 0, 0, 0x318cd0, 61_792, '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c'],
  ['strtab', '.strtab', 3, 0, 0, 0x327e30, 71_719, 'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891'],
].map(([id, name, type, flags, address, fileOffset, bytes, hash]) =>
  Object.freeze({ id, name, type, flags, address, fileOffset, bytes, sha256: hash }),
));

const CLIENT_SPAN_SPECS = Object.freeze([
  ['wndproc', 0x418960, 1974, '734493c71e16fddbbfe17cfccf6df9b8b2b68f3246f3ea2f925684e23e9d5951'],
  ['mouse_flag_convert', 0x41ac00, 115, '07f1e2068adc4741ef0aac7bab0a7ce4aaa832e880657c94194bd5a4d8006e0c'],
  ['button_set', 0x41ac80, 10, '352a4fca84f84434416fa2455424d8b04a999f071edf8ad814318c197209d928'],
  ['button_clear', 0x41ac90, 10, '2a3a212a0afc9b8585c76fb1bfa16c52093e7de00316712dd7f08fb5b9f96bec'],
  ['mouse_move_body', 0x478c30, 1515, '2bf4136f6ffce196790fd450b4bdca3dee3ff51cb4e013e4836cec02ce5612d6'],
  ['mouse_move_aligned', 0x478c30, 1520, '036ab8b7d3912a5388b055ad27968895ea06da633be2a73e12bf8816b0b649b7'],
  ['rmb_down_helper_body', 0x479860, 839, 'a4ad0aab333640e5eb2cfd89fe8dc12f48a251ccae8c4143f45847dc933b1ab7'],
  ['rmb_down_helper_aligned', 0x479860, 848, '175649756b8fba1e066594743d2e1a89be835c30c1e163c2f7f75d3e548fb59a'],
  ['lmb_up_helper_body', 0x479bb0, 1021, '112bf7a53f283280df07f647f0f68a6cf0e2a464621cf916bfee6059262b8338'],
  ['lmb_up_helper_aligned', 0x479bb0, 1024, '9c855d8d6482151d25565c8bb4be0bc55bb6ac94904ee45f5e9effae57044a69'],
  ['rmb_up_helper', 0x479fb0, 261, '79ceb4e936644bb1ac96a64438eda9c3b71933d1125541b2cfdb5b3d64644906'],
  ['blank_ground_interaction', 0x47a0e0, 836, '51845278e19de31afc77a92324a7d771b7ca3e11b8100696ed820f6b6af89d79'],
  ['blank_ground_callback', 0x47a430, 4, '3baa30f9fe81c66f439766d848622a480dfcd899854567168ae5cd08b2522817'],
  ['mouse_down', 0x47a440, 784, '75a8dbff6e2cfdc58e40f9b67af793ce6e46153c3fb2eedbee1b47a855bedb36'],
  ['mouse_up_body', 0x47a750, 663, '5835624b519f3d5609f65a07c6d993d196eef90a01f755755fa326e9ccb03af1'],
  ['mouse_up_aligned', 0x47a750, 704, '6f792733eb103def9e65d545ed763edb847df4d106af8e8ab5817cf862130c62'],
  ['mouse_dbl_body', 0x47aa10, 697, '360c3b0b01b0c91d2a53831fc36a76102a373c97c70e2ba58f86e2161af8ff25'],
  ['mouse_dbl_aligned', 0x47aa10, 704, 'eb136b666ea3d1f0fd0f8c389a21d98dc08efa8007569652a20652b18526d1fa'],
  ['mouse_wheel_body', 0x47acd0, 171, 'c80f608d808f9f03a6b5b12dae74c91ef5f82143e2d362bf2c818dac932c7263'],
  ['mouse_wheel_aligned', 0x47acd0, 176, '1623ec9b3977cac2df943a854360eeb5e97effde7906636f5ddac6add36ec45f'],
  ['panel_dispatch', 0x519ab0, 542, 'a397d47e61b16f1c46671e4de43cb62f2370a786a5ceac2c0d0a8d270be01f55'],
  ['panel_helper_common_body', 0x5199d0, 138, '82b893b672a428b7c098bde90e888816ab8164e01adc24c46e121bf60679b8d0'],
  ['panel_helper_common_aligned', 0x5199d0, 144, '5dd24acb53809587a87bc7ca0a9030e1eb1a94318ee722abb0b41356330e3182'],
  ['panel_helper_519a60', 0x519a60, 20, '0b03dff0b599ea998ac71ce8457c0f60894b557157c1b9015e0ddb54b17dc77c'],
  ['panel_helper_519a80', 0x519a80, 39, '8b8209ce795da13becf37ffa407565999b284236d6a8dc8f8cc5d529fcfd92a4'],
  ['slot_handler_018c_body', 0x465c60, 279, '61f936c37d5b4350787069382fb6f18790a1ef835f0b2da0b7534b39249c5c56'],
  ['slot_handler_018c_aligned', 0x465c60, 288, '0515795f117d393730fb81718cfb0926a41bc3074f57ce92b6a3825a65533f53'],
  ['slot_handler_008d_body', 0x465d80, 298, '75cc9fbff5e2fed0a5eac5dbb1c38c0f7d9bfd7493b1d0c78470daf46a0434b4'],
  ['slot_handler_008d_aligned', 0x465d80, 304, '3879940f1f5a07f09a21c8ada57379d49459a7c06949ccf1f4e8b8826f5e7843'],
  ['slot_handler_018b_body', 0x465eb0, 213, '154d044a5299176229029fe2cb327b8d460ced7b5cf8aa0d6f140e1229d9c456'],
  ['slot_handler_018b_aligned', 0x465eb0, 224, '8a94921c75bb2aa984256fd72b939a2220cff2eb92910424a1b90e575087335c'],
  ['hotbar_key_f481310', 0x481310, 52, '49b046e9e5e81ec7ca1ef77b56b5a417a27569c34760b6ba18f3028e3651833d'],
  ['hotbar_key_f481344', 0x481344, 163, '49bae7a738b811440aac62be685cbcb087f0d4e71ddfb99be799202d894b70ef'],
  ['hotbar_digit_branch', 0x48194f, 170, 'a501ecb81dd6743ae2342af567bdaa543dcb8e701a57edda943e9ff93d9f0c9f'],
  ['panel_action_481a3c', 0x481a3c, 56, '5f1783fa19f86dac3b9f8057deecb7dab9fc2c8d209e8ac1cf6ecd60fcc47560'],
  ['ui_action_48217e', 0x48217e, 59, '31acc2d798224cd7e74b763f18f3a16152bfa9b657d7cbe6ffb8bad7d1822f75'],
  ['mouse_action_480d57', 0x480d57, 137, '518670b88fd34f78c340aa85a6ea2d2812f15d2c7056de5aa3cdeb8c95155c90'],
  ['slot_activation_4886c0', 0x4886c0, 345, '525901fe79e4247a25bc44e93e4af6bcdfdc42f4472cd8ac52504c60fad3b7b1'],
  ['refresh_slots_51fbe0', 0x51fbe0, 1091, 'a8be0e7402cf739b694986f492161af1e68a70ae72961be827cec22cf9046c7d'],
  ['page_up_520050', 0x520050, 96, '38c45f134fb36998aad47da1c0a0a79943eb0940f09e26d61b0780da29d4be47'],
  ['page_down_5200b0', 0x5200b0, 86, '5442c3a587a44b77c95df9b494784c4f8c0c521d49d772d97202a07505cee9f8'],
  ['direct_page_setter_48d5e0', 0x48d5e0, 36, 'b53651da0ecbe5be9fa888a835de22f5d093fe883a5af8df86cf42e67b88bc1a'],
  ['page_setter_4f1870', 0x4f1870, 211, 'bfe98086ca5e30213ba32b912acf90cbdf58c2e7d48b05e599dbbf34e008b263'],
  ['skill_gate_4859b0', 0x4859b0, 602, 'f454f80657c3dcc4354d3c86a2ef9817b8986a413ea0123be676a847506529e7'],
  ['skill_lookup_4fac70', 0x4fac70, 108, 'fa970fe47e906a6bf7d0ac82df1a179193e42db1fc5e372d4cd8491d0fdc8394'],
  ['cooldown_lookup_4f90d0', 0x4f90d0, 51, '3c2b1184c740d8251a65ad6a2adcfb0c6608d47ae5e787152b8314956384fd10'],
  ['active_cast_lookup_4f9110', 0x4f9110, 41, '89234fdab506e513951857417b42be40874eafaaaa393eb059c8976519d45dbe'],
  ['client_8007_builder', 0x450b60, 107, 'ca22a3c2081ceaa1e8abf7e3075fabfbc72e076b53fe22a026d2d13eea321497'],
  ['client_8002_builder', 0x4502c0, 113, '052305063f8757fccbf3cedc1297c45c8f19b851c47f112e968d29d6d61f808a'],
].map(([name, address, bytes, hash]) =>
  Object.freeze({ binary: 'client', name, address, bytes, sha256: hash }),
));

const SERVER_SPAN_SPECS = Object.freeze([
  ['DoChangeShortcut', 0x0807351c, 144, '900fb0963032be1883ded75e41ca81a08e2561c35ceef743f877809408c916cc'],
  ['DoChangeShortcutItem', 0x080735ac, 141, 'e72fe4fc3ae782aa65372b0c24ced58f1309f4d0bc4e274b60f679619780948e'],
  ['DoPlayerShortcut', 0x08078718, 144, '00c5105df9162f6a1657d00b6203106b7c6aedf231c0d60beb06547f14a9b304'],
  ['DoPlayerShortcut97', 0x080787a8, 144, 'b3f8a1c9075f231289ce5f8b7d3b465d647afb3db7ba4197c25703c8c8ce7f84'],
  ['DoBeginShortcut', 0x08078838, 141, '1fe9df1f003c0a7ad0070ebe25ebd0e89ca1742a1e8fd9c5715ff0b0f7bbe9a4'],
  ['send_change_shortcutlist', 0x08073848, 165, '3ec30deb4fdce5fb7b3933ab39dfe59eeb82d8aa44d0703a83158c2a5cb08f26'],
  ['send_change_shortcutlist_item', 0x080738f0, 128, '6ec233ce4f24ce8b3d0eefe8b79f12163047603fb15f054948b174fcc2e38721'],
  ['send_player_shortcut', 0x080852d8, 410, '18c02c117a0a17e502f49fb4817f951a29498786b384d7b33d722e24b0ed6259'],
  ['send_player_shortcut97', 0x08085474, 526, '3ad179c2eb8121dd09501b927edc64e2f07c30d444150fdf2b2e8f18661d1838'],
].map(([name, address, bytes, hash]) =>
  Object.freeze({ binary: 'server', name, address, bytes, sha256: hash }),
));

const BYTE_ANCHOR_SPECS = Object.freeze([
  ['low_dispatch_head', 'client', 0x45c59d, '83c0d43dc40000000f87', 'low opcode dispatch subtracts 0x2c and accepts 0..0xc4 before class-table dispatch'],
  ['high_dispatch_head', 'client', 0x45e614, '050effffff3dd2000000', 'high opcode dispatch subtracts 0xf2 and accepts 0..0xd2 before class-table dispatch'],
  ['wrapper_008d', 'client', 0x45dfa9, '8b9424b40e0000528bcde8c87d0000', 'low opcode 0x008d wrapper calls 0x00465d80'],
  ['wrapper_018b', 'client', 0x45ef1d, '8b9424b40e0000528bcde8846f0000', 'high opcode 0x018b wrapper calls 0x00465eb0'],
  ['wrapper_018c', 'client', 0x45e6f6, '8b8424b40e0000508bcde85b750000', 'high opcode 0x018c wrapper calls 0x00465c60'],
  ['reset_handler_00a5', 'client', 0x45cce4, '38d60a008bbde400000081c7e863000033c0b932000000f3ab66', '0x00a5 reset path clears 101 u16 kinds and 101 dword slots after helper call'],
  ['page_up_520050', 'client', 0x520050, '568bf18b86980000008a88b400000084c9754b8a8e9c00000084c97541b101888e9c0000008b90b00000004283fa0a8990b00000007c0ac780b0000000000000008b86980000008848698b8e980000008b116a00ff52648bcee832fbffff5ec3', 'PageUp requires wrap=0 and flip=0, increments page modulo 10, sets flip/UI flag and refreshes'],
  ['page_down_5200b0', 'client', 0x5200b0, '568bf18b86980000008a88b400000084c975418a8e9c00000084c97437c6869c00000000ff88b0000000790ac780b0000000090000008b8698000000c64069018b8e980000008b116a00ff52648bcee8dcfaffff5ec3', 'PageDown requires wrap=0 and flip!=0, decrements with -1→9, sets flip/UI flag and refreshes'],
  ['page_setter_4f1870', 'client', 0x4f1870, '8b44240483ec2c568bf13986b00000000f84b600000085c00f8cae00000083f80a0f8da5000000576a018986b0000000e8fb3c000083c4048bf86a008d442418506a198bcee8a6f0ffff8b86b000000083f809740340eb0233c0508d4c240c68', 'direct page setter ignores the same page and rejects values below 0 or at least 10'],
  ['skill_gate_4859b0', 'client', 0x4859b0, '81ec800b0000568bf18b8ee4000000668b01663b81569c00005789742414741b6a036a4a6a006a00e8d3c9070083c4105f5e81c4800b0000c2080025ffff00008bc8c1e0052bc18b4e108d0440c1e004f78408f00000008f3a04000f85ee0100008b84248c0b0000663de9fd724b', 'skill gate requires self/current ID equality, then tests 0x00043a8f and the inclusive 0xfde9..0xfffe special range'],
  ['client_8007_header', 'client', 0x450b6b, '66c74424048cb374158b881cff0000e8f1490400e8084e1400668944240a8b86e4000000668b54241466c7442406080066c74424080780668b088b460466', '0x8007 client builder writes magic 0xb38c, declaredLength 8 and conditional pulse timecode'],
  ['client_8002_header', 'client', 0x4502c6, '837e34647e5e8b461485c066c74424048cb374158b881cff0000e88b520400e8a2561400668944240a8b86e4000000668b54241466c7442406080066c74424080280668b088b46046689', '0x8002 builder requires state strictly greater than 0x64 and writes magic 0xb38c, declaredLength 8 and opcode 0x8002'],
  ['digit_handler_head', 'client', 0x48194f, '8b942448030000f6c2088db0d3dfffff7430a134af830085c00f84942600008b88f000000085c90f848626000056e85e', 'Shift digit path checks manager/HUD before calling direct page setter; Ctrl/no-modifier share continuation'],
  ['digit_wrap_flag', 'client', 0x4819af, '80b9b4000000007441', 'Ctrl path branches on UI+0x98→+0xb4 wrap flag'],
  ['digit_next_page', 'client', 0x4819cc, '8b80b00000004083f80a7c02', 'wrap-enabled Ctrl increments page and falls back to 0 when the incremented value is at least 10'],
  ['digit_current_fallback', 'client', 0x4819f9, '85c074db8b80f000000085c074d18b80980000008b80b00000', 'no-wrap Ctrl and unmodified digit read current page, falling back to 0 only when manager/HUD is absent'],
  ['mouse_move_threshold', 'client', 0x479170, '8b96440300002bd783fa0a7f168b86480300002bc59933c22bc283f80a7f0433c0eb05b801000000', 'mouse move triggers on signed dx>10 or abs(dy)>10, both strict'],
  ['DoChangeShortcut_header', 'server', 0x08073575, '66c740048cb38b45fc66c740068c008b45fc66c740088d00', 'DoChangeShortcut writes magic 0xb38c, declared 0x8c and opcode 0x008d'],
  ['DoChangeShortcutItem_header', 'server', 0x08073602, '66c740048cb38b45fc66c7400614008b45fc66c740088b01', 'DoChangeShortcutItem writes magic 0xb38c, declared 0x14 and opcode 0x018b'],
  ['DoPlayerShortcut_header', 'server', 0x08078771, '66c740048cb38b45fc66c7400690008b45fc66c740084e00', 'DoPlayerShortcut writes magic 0xb38c, declared 0x90 and opcode 0x004e'],
  ['DoPlayerShortcut97_header', 'server', 0x08078801, '66c740048cb38b45fc66c7400698008b45fc66c740088c01', 'DoPlayerShortcut97 writes magic 0xb38c, declared 0x98 and opcode 0x018c'],
  ['DoBeginShortcut_header', 'server', 0x0807888e, '66c740048cb38b45fc66c7400606008b45fc66c74008a500', 'DoBeginShortcut writes magic 0xb38c, declared 0x06 and opcode 0x00a5'],
  ['send_player_shortcut_zero', 'server', 0x0808534b, '68940000006a00', 'send_player_shortcut zero-fills the full 0x94-byte per-entry source packet'],
  ['send_player_shortcut_loop', 'server', 0x0808533c, '837df4637e06', 'send_player_shortcut loop includes indices 0 through 99'],
  ['send_player_shortcut97_zero', 'server', 0x080854e7, '689c0000006a00', 'send_player_shortcut97 zero-fills the full 0x9c-byte per-entry source packet'],
  ['send_player_shortcut97_loop', 'server', 0x080854d8, '837df4637e06', 'send_player_shortcut97 loop includes indices 0 through 99'],
]);

const TABLE_SPECS = Object.freeze([
  ['input_vtable', 0x66f154, 40, '87bdad25d75c0a8af99c670f0b25c5eeca4b7455632a1f32b19d2cbda2087271'],
  ['low_class_table', 0x45fc90, 197, 'bb709764d4a6f0bf3bd83e84372fb66bb2ba28fe364b889a4e67887f2a294be4'],
  ['low_jump_table', 0x45fa94, 508, '83786775cd7df5ba88d09d569cf56487853d2d644e99c419d5987b975a42ce6b'],
  ['high_class_table', 0x45ff90, 211, '0ca393f01c8de479b53b181bf066c188bb6e0e1bea911b0e1d203d4c47a4521f'],
  ['high_jump_table_full', 0x45fd7c, 532, 'f8507c7a1187827bb7f0ca6865d859c3fcd2bdd8f8512c9dd5f4ee11e0739f93'],
  ['panel_jump_table', 0x519cd0, 76, '9c6e632dcc8d2880f12b640d99decafeba7f602046aaa2e935cc66c6e147c6dd'],
  ['rmb_up_jump_table', 0x47a0b8, 12, '9fe88ff5bff5336ba293182d722aac17890fedfa9ad823984465fd2021690d9f'],
  ['rmb_up_class_table', 0x47a0c4, 16, '335c16aa72151a866e913b39fbf3144e5892957fdd6dcb3c686906b9e8b2db74'],
]);

const CLIENT_CALL_SCAN_SPECS = Object.freeze([
  ['mouse_flag_convert', 0x41ac00, '418dc6,418e11,418e47,418e8d,418ed7,418f5e,418f96,418ff0,419048,419090'],
  ['button_set', 0x41ac80, '418dd3,418ee4,418fa3'],
  ['button_clear', 0x41ac90, '418e1e,418f6b,418ffd'],
  ['rmb_down_helper', 0x479860, '47a66c'],
  ['lmb_up_helper', 0x479bb0, '47a99b'],
  ['rmb_up_helper', 0x479fb0, '47a983'],
  ['blank_ground_interaction', 0x47a0e0, '47a6dd,47aba1'],
  ['panel_dispatch', 0x519ab0, '479916,479943,4799b0,4799dc,479a1e,479a4a,479ac9,479afd'],
  ['slot_handler_008d', 0x465d80, '45dfb3'],
  ['slot_handler_018b', 0x465eb0, '45ef27'],
  ['slot_handler_018c', 0x465c60, '45e700'],
  ['refresh_slots', 0x51fbe0, '45cd31,45cdea,465d6f,465e9f,465f7d,4f901b,4f90a1,4f91ad,51fab0,51fb67,5200a9,5200ff'],
  ['page_up', 0x520050, '47800a'],
  ['page_down', 0x5200b0, '478288'],
  ['direct_page_setter', 0x48d5e0, '48197d'],
  ['page_setter', 0x4f1870, '48d5ee,507f33,51f4a5'],
  ['slot_activation', 0x4886c0, '4819e5,481a28'],
  ['skill_gate', 0x4859b0, '481330,483443,48379a'],
  ['skill_lookup', 0x4fac70, '40356c,4037e6,404d95,44996a,44a658,44ac09,45de68,45df86,46bf0d,46c4c0,46d897,46dbbd,46f73f,485a7b,4a1b62,52147c,521b79,55778b,55784b,55a620,55b62d,55b6c4'],
  ['cooldown_lookup', 0x4f90d0, '44d2df,44d380,46c42e,46dbe7,485b1c,51fcdd,51fedf,5218f3'],
  ['active_cast_lookup', 0x4f9110, '485acf'],
  ['client_8002_builder', 0x4502c0, '47c7b7,480da1,480dcc,482632'],
  ['client_8007_builder', 0x450b60, '485bfa'],
  ['kind_mapper', 0x4face0, '465e6f,50ed05,51d07d'],
  ['gather_mapper_selector', 0x50a3a0, '488783,55c1d1'],
  ['string_length_helper', 0x50a3f0, '45cdba,465cdc,465e47'],
  ['reset_handler_00a5', 0x45cce3, ''],
  ['player_shortcut_handler_004e', 0x45cd43, ''],
  ['key_f481310', 0x481310, ''],
  ['key_f481344', 0x481344, ''],
  ['digit_branch', 0x48194f, ''],
  ['panel_action_481a3c', 0x481a3c, ''],
  ['ui_action_48217e', 0x48217e, ''],
  ['mouse_action_480d57', 0x480d57, ''],
  ['wndproc', 0x418960, ''],
  ['mouse_move', 0x478c30, ''],
  ['mouse_down', 0x47a440, ''],
  ['mouse_up', 0x47a750, ''],
  ['mouse_dbl', 0x47aa10, ''],
  ['mouse_wheel', 0x47acd0, ''],
  ['blank_ground_callback', 0x47a430, ''],
]);

const SERVER_CALL_SCAN_SPECS = Object.freeze([
  ['DoChangeShortcut', 0x0807351c, '080738e3'],
  ['DoChangeShortcutItem', 0x080735ac, '08073966'],
  ['DoPlayerShortcut', 0x08078718, '0808545b'],
  ['DoPlayerShortcut97', 0x080787a8, '0808566b'],
  ['DoBeginShortcut', 0x08078838, '0808532b,080854c7'],
  ['send_change_shortcutlist', 0x08073848, '08084099,080841f7,0809d91a'],
  ['send_change_shortcutlist_item', 0x080738f0, '0808442b,0808461c'],
  ['send_player_shortcut', 0x080852d8, ''],
  ['send_player_shortcut97', 0x08085474, '080630af,080ec96b,080ff479'],
]);

const assertions = [];
const assertionIds = new Set();

function addAssertion(area, id, statement, pass, observed) {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({
    id,
    area,
    statement,
    pass: Boolean(pass),
    observed,
  });
}

function addEqual(area, id, statement, actual, expected) {
  addAssertion(area, id, statement, isDeepStrictEqual(actual, expected), {
    actual,
    expected,
  });
}

function bytesHex(value) {
  return Buffer.from(value).toString('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  return { buffer, bytes: buffer.length, lines, sha256: sha256(buffer) };
}

function parseHexAddresses(csv) {
  if (!csv) return [];
  return csv.split(',').map((entry) => Number.parseInt(entry.trim(), 16) >>> 0);
}

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return { buffer, bytes: buffer.length, sha256: sha256(buffer) };
}

const dependencyEvidence = [];
const dependencyBuffers = new Map();
for (const spec of DEPENDENCY_SPECS) {
  const identity = fileIdentity(spec.filePath);
  dependencyBuffers.set(spec.id, identity.buffer);
  const matched = identity.bytes === spec.bytes && identity.sha256 === spec.sha256;
  addAssertion(
    'dependency',
    `dependency.${spec.id}`,
    `${spec.logicalPath} bytes and SHA-256 match the frozen identity`,
    matched,
    {
      logicalPath: spec.logicalPath,
      bytes: identity.bytes,
      sha256: identity.sha256,
      expected: { bytes: spec.bytes, sha256: spec.sha256 },
    },
  );
  dependencyEvidence.push({
    id: spec.id,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: identity.bytes,
    sha256: identity.sha256,
    matched,
  });
}

const parsedDependencies = Object.fromEntries(
  DEPENDENCY_SPECS
    .filter((spec) => spec.logicalPath.endsWith('.json'))
    .map((spec) => [spec.id, JSON.parse(dependencyBuffers.get(spec.id).toString('utf8'))]),
);

function normalizeFrozenSummary(evidence) {
  const summary = evidence.summary ?? evidence.assertionSummary ?? {};
  return {
    total:
      summary.total
      ?? summary.assertionCount
      ?? summary.counts?.assertions
      ?? null,
    passed:
      summary.passed
      ?? summary.passedAssertions
      ?? summary.counts?.assertions
      ?? null,
    failed:
      summary.failed
      ?? summary.failedAssertionCount
      ?? (Array.isArray(summary.failedAssertions) ? summary.failedAssertions.length : null)
      ?? (Array.isArray(summary.failedChecks) ? summary.failedChecks.length : null)
      ?? null,
    unique:
      summary.uniqueIds
      ?? summary.uniqueAssertionIds
      ?? summary.total
      ?? summary.assertionCount
      ?? summary.counts?.assertions
      ?? null,
    staticOnly:
      evidence.staticOnly
      ?? summary.staticOnly
      ?? summary.counts?.staticOnly
      ?? null,
    runtimeClaim:
      evidence.runtimeClaim
      ?? summary.runtimeClaim
      ?? summary.counts?.runtimeClaim
      ?? null,
  };
}

const frozenDependencyChecks = {
  e84: normalizeFrozenSummary(parsedDependencies.e84_evidence),
  e95: normalizeFrozenSummary(parsedDependencies.e95_evidence),
  e99: normalizeFrozenSummary(parsedDependencies.e99_evidence),
  e102: normalizeFrozenSummary(parsedDependencies.e102_evidence),
  e104: normalizeFrozenSummary(parsedDependencies.e104_evidence),
  e118: normalizeFrozenSummary(parsedDependencies.e118_evidence),
  e120: normalizeFrozenSummary(parsedDependencies.e120_evidence),
  e125: normalizeFrozenSummary(parsedDependencies.e125_evidence),
  e127: normalizeFrozenSummary(parsedDependencies.e127_evidence),
  e128: normalizeFrozenSummary(parsedDependencies.e128_evidence),
  e129: normalizeFrozenSummary(parsedDependencies.e129_evidence),
};

const expectedFrozenTotals = Object.freeze({
  e84: 227,
  e95: 11904,
  e99: 1547,
  e102: 890,
  e104: 1015,
  e118: 637,
  e120: 308,
  e125: 183,
  e127: 518,
  e128: 275,
  e129: 364,
});
addAssertion(
  'dependency',
  'dependency.frozen_summaries_preserved',
  'all 11 frozen evidence summaries remain fully passed with matching assertion totals',
  Object.entries(expectedFrozenTotals).every(([id, total]) => {
    const summary = frozenDependencyChecks[id];
    return summary.total === total
      && summary.passed === total
      && summary.failed === 0
      && summary.unique === total;
  }),
  frozenDependencyChecks,
);

const frozenStaticBoundaries = {
  e118: {
    staticOnly: parsedDependencies.e118_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e118_evidence.runtimeClaim,
  },
  e120: {
    staticOnly: parsedDependencies.e120_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e120_evidence.runtimeClaim,
  },
  e125: {
    staticOnly: parsedDependencies.e125_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e125_evidence.runtimeClaim,
  },
  e127: {
    staticOnly: parsedDependencies.e127_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e127_evidence.runtimeClaim,
  },
  e128: {
    staticOnly: parsedDependencies.e128_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e128_evidence.runtimeClaim,
  },
  e129: {
    staticOnly: parsedDependencies.e129_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e129_evidence.runtimeClaim,
  },
};
addAssertion(
  'dependency',
  'dependency.frozen_static_boundaries_preserved',
  'frozen static-only evidence keeps staticOnly=true and runtimeClaim=false',
  Object.values(frozenStaticBoundaries).every(
    (entry) => entry.staticOnly === true && entry.runtimeClaim === false,
  ),
  frozenStaticBoundaries,
);

const frozenE95Structures = {
  registry: {
    totalConstructors: parsedDependencies.e95_registry.summary.totalConstructors,
    globallyUniqueOpcodes: parsedDependencies.e95_registry.summary.globallyUniqueOpcodes,
    referencedConstructors: parsedDependencies.e95_registry.summary.referencedConstructors,
    unreferencedConstructors: parsedDependencies.e95_registry.summary.unreferencedConstructors,
  },
  matrix: {
    totalUniqueHandlers: parsedDependencies.e95_matrix.summary.totalUniqueHandlers,
    totalHandlerReferences: parsedDependencies.e95_matrix.summary.totalHandlerReferences,
    unresolved: parsedDependencies.e95_matrix.summary.unresolved,
    decodeFailures: parsedDependencies.e95_matrix.summary.decodeFailures,
  },
  e118Counts: {
    assertionCount: parsedDependencies.e118_evidence.summary.assertionCount,
    passedAssertions: parsedDependencies.e118_evidence.summary.passedAssertions,
    handlerCount: parsedDependencies.e118_evidence.summary.handlerCount,
    downlinkConstructorCount:
      parsedDependencies.e118_evidence.summary.downlinkConstructorCount,
  },
};
addAssertion(
  'dependency',
  'dependency.frozen_protocol_structure_preserved',
  'frozen E95 registry/matrix and E118 handler counts retain protocol baseline identities',
  frozenE95Structures.registry.totalConstructors === 423
    && frozenE95Structures.registry.globallyUniqueOpcodes === 423
    && frozenE95Structures.registry.referencedConstructors === 399
    && frozenE95Structures.registry.unreferencedConstructors === 24
    && frozenE95Structures.matrix.totalUniqueHandlers === 294
    && frozenE95Structures.matrix.totalHandlerReferences === 296
    && frozenE95Structures.matrix.unresolved === 0
    && frozenE95Structures.matrix.decodeFailures === 0
    && frozenE95Structures.e118Counts.handlerCount === 5
    && frozenE95Structures.e118Counts.downlinkConstructorCount === 5,
  frozenE95Structures,
);

const clientBuffer = dependencyBuffers.get('client');
const serverBuffer = dependencyBuffers.get('zoned');
if (!clientBuffer || !serverBuffer) {
  throw new Error('canonical client/server dependencies are unavailable');
}

const clientPe = parseClientPe(clientBuffer, (condition, message) => {
  if (!condition) throw new Error(message);
});
const serverElf = parseServerElf(serverBuffer, (condition, message) => {
  if (!condition) throw new Error(message);
});

const peOffset = clientBuffer.readUInt32LE(0x3c);
const clientHeader = {
  mzMagic: clientBuffer.subarray(0, 2).toString('latin1'),
  peOffset,
  peSignature: clientBuffer.subarray(peOffset, peOffset + 4).toString('latin1'),
  machine: clientBuffer.readUInt16LE(peOffset + 4),
  sectionCount: clientBuffer.readUInt16LE(peOffset + 6),
  optionalMagic: clientBuffer.readUInt16LE(peOffset + 24),
  entryPoint: clientBuffer.readUInt32LE(peOffset + 24 + 16),
  imageBase: clientPe.imageBase,
};
addAssertion(
  'binary.client',
  'pe.identity.pe32_i386_5_sections',
  'client is PE32/i386 at image base 0x00400000 with entry point 0x00195bd0 and five sections',
  clientHeader.mzMagic === 'MZ'
    && clientHeader.peSignature === 'PE\0\0'
    && clientHeader.machine === 0x014c
    && clientHeader.sectionCount === 5
    && clientHeader.optionalMagic === 0x010b
    && clientHeader.entryPoint === 0x00195bd0
    && clientHeader.imageBase === 0x00400000,
  {
    mzMagic: clientHeader.mzMagic,
    peOffset: clientHeader.peOffset,
    peSignature: 'PE\\0\\0',
    machine: clientHeader.machine,
    sectionCount: clientHeader.sectionCount,
    optionalMagic: clientHeader.optionalMagic,
    entryPoint: hex(clientHeader.entryPoint),
    imageBase: hex(clientHeader.imageBase),
  },
);

const clientSectionEvidence = CLIENT_SECTION_SPECS.map((spec) => {
  const actual = clientPe.sections.find((section) => section.name === spec.name);
  const actualSha = actual
    ? sha256(clientBuffer.subarray(actual.rawOffset, actual.rawOffset + actual.rawSize))
    : null;
  const matched =
    actual !== undefined
    && actual.virtualSize === spec.virtualSize
    && actual.virtualAddress === spec.virtualAddress
    && actual.rawSize === spec.rawSize
    && actual.rawOffset === spec.rawOffset
    && actualSha === spec.sha256;
  addAssertion(
    'binary.client.section',
    `pe.section.${spec.id}`,
    `${spec.name} virtual/raw bounds and raw-span SHA-256 match`,
    matched,
    {
      actual: actual
        ? {
            name: actual.name,
            virtualSize: actual.virtualSize,
            virtualAddress: hex(actual.virtualAddress),
            rawSize: actual.rawSize,
            rawOffset: hex(actual.rawOffset, 6),
            sha256: actualSha,
          }
        : null,
      expected: {
        name: spec.name,
        virtualSize: spec.virtualSize,
        virtualAddress: hex(spec.virtualAddress),
        rawSize: spec.rawSize,
        rawOffset: hex(spec.rawOffset, 6),
        sha256: spec.sha256,
      },
    },
  );
  return {
    id: spec.id,
    name: actual?.name ?? spec.name,
    virtualSize: actual?.virtualSize ?? null,
    virtualAddress: actual ? hex(actual.virtualAddress) : null,
    rawSize: actual?.rawSize ?? null,
    rawOffset: actual ? hex(actual.rawOffset, 6) : null,
    sha256: actualSha,
    matched,
  };
});
addAssertion(
  'binary.client.section',
  'pe.section_census',
  'exactly five client PE sections match the expected ordered section list',
  isDeepStrictEqual(
    clientPe.sections.map((section) => section.name),
    CLIENT_SECTION_SPECS.map((spec) => spec.name),
  )
    && clientSectionEvidence.every((entry) => entry.matched),
  {
    count: clientSectionEvidence.length,
    sections: clientSectionEvidence.map((entry) => entry.name),
    mismatches: clientSectionEvidence.filter((entry) => !entry.matched).map((entry) => entry.id),
  },
);

const elfHeader = {
  magic: serverBuffer.subarray(0, 4).toString('hex'),
  elfClass: serverBuffer.readUInt8(4),
  endianness: serverBuffer.readUInt8(5),
  type: serverBuffer.readUInt16LE(16),
  machine: serverBuffer.readUInt16LE(18),
  entry: serverBuffer.readUInt32LE(24),
  programHeaderOffset: serverBuffer.readUInt32LE(28),
  programHeaderEntrySize: serverBuffer.readUInt16LE(42),
  programHeaderCount: serverBuffer.readUInt16LE(44),
  sectionHeaderOffset: serverBuffer.readUInt32LE(32),
  sectionHeaderEntrySize: serverBuffer.readUInt16LE(46),
  sectionHeaderCount: serverBuffer.readUInt16LE(48),
  sectionNameStringIndex: serverBuffer.readUInt16LE(50),
};
addAssertion(
  'binary.server',
  'elf.identity.elf32_le_i386',
  'zoned is a little-endian ELF32 i386 executable with entry 0x0804a250',
  elfHeader.magic === '7f454c46'
    && elfHeader.elfClass === 1
    && elfHeader.endianness === 1
    && elfHeader.type === 2
    && elfHeader.machine === 3
    && elfHeader.entry === 0x0804a250
    && elfHeader.programHeaderCount === 6
    && elfHeader.sectionHeaderCount === 29,
  {
    magic: elfHeader.magic,
    elfClass: elfHeader.elfClass,
    endianness: elfHeader.endianness,
    type: elfHeader.type,
    machine: elfHeader.machine,
    entry: hex(elfHeader.entry),
    programHeaderCount: elfHeader.programHeaderCount,
    sectionHeaderCount: elfHeader.sectionHeaderCount,
  },
);

const elfSegments = [];
for (let index = 0; index < elfHeader.programHeaderCount; index += 1) {
  const offset = elfHeader.programHeaderOffset + index * elfHeader.programHeaderEntrySize;
  elfSegments.push({
    index,
    type: serverBuffer.readUInt32LE(offset),
    fileOffset: serverBuffer.readUInt32LE(offset + 4),
    virtualAddress: serverBuffer.readUInt32LE(offset + 8),
    physicalAddress: serverBuffer.readUInt32LE(offset + 12),
    fileSize: serverBuffer.readUInt32LE(offset + 16),
    memorySize: serverBuffer.readUInt32LE(offset + 20),
    flags: serverBuffer.readUInt32LE(offset + 24),
    alignment: serverBuffer.readUInt32LE(offset + 28),
  });
}
const executableLoadSegments = elfSegments.filter(
  (segment) => segment.type === 1 && (segment.flags & 1) !== 0,
);
const writableDataLoadSegment = elfSegments.find(
  (segment) => segment.type === 1 && segment.virtualAddress === 0x08167000,
);
const dataVaddrEnd =
  writableDataLoadSegment.virtualAddress + writableDataLoadSegment.memorySize;
const bssStart =
  writableDataLoadSegment.virtualAddress + writableDataLoadSegment.fileSize;
addAssertion(
  'binary.server',
  'elf.segments.two_pt_load',
  'ELF has six program headers, including one executable and one writable data PT_LOAD with expected bounds',
  elfSegments.length === 6
    && elfSegments.filter((segment) => segment.type === 1).length === 2
    && executableLoadSegments.length === 1
    && executableLoadSegments[0].fileOffset === 0
    && executableLoadSegments[0].virtualAddress === 0x08048000
    && executableLoadSegments[0].fileSize === 1_172_706
    && writableDataLoadSegment.fileOffset === 0x11f000
    && writableDataLoadSegment.fileSize === 78_272
    && writableDataLoadSegment.memorySize === 398_884_032
    && bssStart === 0x0817a1c0
    && dataVaddrEnd === 0x1fdcecc0,
  {
    programHeaderCount: elfSegments.length,
    executableLoadSegments,
    dataSegment: writableDataLoadSegment,
    bssStart: hex(bssStart),
    dataVaddrEnd: hex(dataVaddrEnd),
  },
);

function virtualToFileOffset(virtualAddress, length = 1) {
  for (const segment of elfSegments) {
    if (
      segment.type === 1
      && virtualAddress >= segment.virtualAddress
      && virtualAddress + length <= segment.virtualAddress + segment.fileSize
    ) {
      return segment.fileOffset + (virtualAddress - segment.virtualAddress);
    }
  }
  throw new Error(`unmapped ELF address ${hex(virtualAddress)} length ${length}`);
}

function serverBytesAt(virtualAddress, length) {
  const offset = virtualToFileOffset(virtualAddress, length);
  return serverBuffer.subarray(offset, offset + length);
}

const elfSections = [];
for (let index = 0; index < elfHeader.sectionHeaderCount; index += 1) {
  const offset = elfHeader.sectionHeaderOffset + index * elfHeader.sectionHeaderEntrySize;
  elfSections.push({
    index,
    nameOffset: serverBuffer.readUInt32LE(offset),
    type: serverBuffer.readUInt32LE(offset + 4),
    flags: serverBuffer.readUInt32LE(offset + 8),
    address: serverBuffer.readUInt32LE(offset + 12),
    fileOffset: serverBuffer.readUInt32LE(offset + 16),
    bytes: serverBuffer.readUInt32LE(offset + 20),
    link: serverBuffer.readUInt32LE(offset + 24),
    info: serverBuffer.readUInt32LE(offset + 28),
    alignment: serverBuffer.readUInt32LE(offset + 32),
    entrySize: serverBuffer.readUInt32LE(offset + 36),
  });
}
const sectionStringTable = elfSections[elfHeader.sectionNameStringIndex];
for (const section of elfSections) {
  let end = section.nameOffset;
  while (
    end < sectionStringTable.bytes
    && serverBuffer[sectionStringTable.fileOffset + end] !== 0
  ) {
    end += 1;
  }
  section.name = serverBuffer
    .subarray(
      sectionStringTable.fileOffset + section.nameOffset,
      sectionStringTable.fileOffset + end,
    )
    .toString('ascii');
}

const serverSectionEvidence = SERVER_SECTION_SPECS.map((spec) => {
  const actual = elfSections.find((section) => section.name === spec.name);
  const actualBytes = actual?.bytes ?? -1;
  const actualType = actual?.type ?? -1;
  const actualFlags = actual?.flags ?? -1;
  const actualAddress = actual?.address ?? -1;
  const actualFileOffset = actual?.fileOffset ?? -1;
  const noBits = actualType === 8;
  const actualSha = noBits
    ? null
    : actual
      ? sha256(serverBuffer.subarray(actualFileOffset, actualFileOffset + actualBytes))
      : null;
  const matched =
    actual !== undefined
    && actualType === spec.type
    && actualFlags === spec.flags
    && actualAddress === spec.address
    && actualFileOffset === spec.fileOffset
    && actualBytes === spec.bytes
    && (noBits ? spec.sha256 === null : actualSha === spec.sha256);
  addAssertion(
    'binary.server.section',
    `elf.section.${spec.id}`,
    `${spec.name} type, flags, bounds and ${noBits ? 'NOBITS identity' : 'SHA-256'} match`,
    matched,
    {
      actual: actual
        ? {
            type: actualType,
            flags: actualFlags,
            address: hex(actualAddress),
            fileOffset: hex(actualFileOffset, 6),
            bytes: actualBytes,
            sha256: actualSha,
          }
        : null,
      expected: {
        type: spec.type,
        flags: spec.flags,
        address: hex(spec.address),
        fileOffset: hex(spec.fileOffset, 6),
        bytes: spec.bytes,
        sha256: spec.sha256,
      },
    },
  );
  return {
    id: spec.id,
    name: spec.name,
    type: actualType,
    flags: actualFlags,
    address: hex(actualAddress),
    fileOffset: hex(actualFileOffset, 6),
    bytes: actualBytes,
    sha256: actualSha,
    matched,
  };
});
addAssertion(
  'binary.server.section',
  'elf.section_census',
  'all eight target ELF sections match and the binary retains 29 sections',
  elfSections.length === 29
    && serverSectionEvidence.every((entry) => entry.matched),
  {
    totalSections: elfSections.length,
    matchedSections: serverSectionEvidence.filter((entry) => entry.matched).length,
    mismatches: serverSectionEvidence.filter((entry) => !entry.matched).map((entry) => entry.id),
  },
);

const functionEvidence = [...CLIENT_SPAN_SPECS, ...SERVER_SPAN_SPECS].map((spec) => {
  const actualBytes =
    spec.binary === 'client'
      ? clientPe.readVirtual(spec.address, spec.bytes)
      : serverBytesAt(spec.address, spec.bytes);
  const actualSha = sha256(actualBytes);
  const matched = actualSha === spec.sha256;
  addAssertion(
    'binary.span',
    `span.${spec.binary}.${spec.name}`,
    `${spec.binary} ${spec.name} ${spec.bytes}-byte span matches its SHA-256`,
    matched,
    {
      binary: spec.binary,
      address: hex(spec.address),
      bytes: spec.bytes,
      sha256: actualSha,
      expectedSha256: spec.sha256,
    },
  );
  return {
    binary: spec.binary,
    name: spec.name,
    address: hex(spec.address),
    bytes: spec.bytes,
    sha256: actualSha,
    matched,
  };
});
for (const binaryName of ['client', 'server']) {
  const entries = functionEvidence.filter((entry) => entry.binary === binaryName);
  addAssertion(
    'binary.span',
    `span.${binaryName}.census`,
    `all ${entries.length} ${binaryName} required code spans match their full byte hashes`,
    entries.every((entry) => entry.matched),
    {
      binary: binaryName,
      count: entries.length,
      mismatches: entries.filter((entry) => !entry.matched).map((entry) => entry.name),
    },
  );
}

const byteAnchorEvidence = BYTE_ANCHOR_SPECS.map(
  ([name, binaryName, address, hexBytes, semantics]) => {
    const expected = Buffer.from(hexBytes, 'hex');
    const actual =
      binaryName === 'client'
        ? clientPe.readVirtual(address, expected.length)
        : serverBytesAt(address, expected.length);
    const actualHex = bytesHex(actual);
    const matched = actualHex === hexBytes;
    addAssertion(
      'binary.anchor',
      `anchor.${binaryName}.${name}`,
      `${name} byte anchor matches: ${semantics}`,
      matched,
      {
        binary: binaryName,
        address: hex(address),
        bytes: expected.length,
        expectedHex: hexBytes,
        actualHex,
        semantics,
      },
    );
    return {
      name,
      binary: binaryName,
      address: hex(address),
      bytes: expected.length,
      rawHex: actualHex,
      expectedHex: hexBytes,
      semantics,
      matched,
    };
  },
);

const tableEvidence = TABLE_SPECS.map(([name, address, bytes, expectedSha]) => {
  const actual = clientPe.readVirtual(address, bytes);
  const actualSha = sha256(actual);
  const matched = actualSha === expectedSha;
  addAssertion(
    'binary.client.table',
    `table.${name}`,
    `${name} ${bytes}-byte table matches its SHA-256`,
    matched,
    {
      address: hex(address),
      bytes,
      sha256: actualSha,
      expectedSha256: expectedSha,
    },
  );
  return {
    name,
    address: hex(address),
    bytes,
    sha256: actualSha,
    rawHex: actualSha === expectedSha ? bytesHex(actual) : null,
    matched,
  };
});

function clientU32(address) {
  return clientPe.readUInt32(address);
}

function readPointerTable(address, count) {
  return Array.from({ length: count }, (_, index) => clientU32(address + index * 4));
}

const inputVtablePointers = readPointerTable(0x66f154, 10);
const expectedInputVtablePointers = [
  0x476c30,
  0x477c00,
  0x477b80,
  0x477c60,
  0x478210,
  0x47a440,
  0x47a750,
  0x478c30,
  0x47acd0,
  0x47aa10,
];
addEqual(
  'binary.client.table',
  'structure.input_vtable_slots',
  'input vtable slots match the exact ten handler pointers, including down/up/move/wheel/dbl at +0x14..+0x24',
  inputVtablePointers.map((address) => hex(address)),
  expectedInputVtablePointers.map((address) => hex(address)),
);

const lowClassBytes = clientPe.readVirtual(0x45fc90, 197);
const lowJumpTable = readPointerTable(0x45fa94, 127);
const highClassBytes = clientPe.readVirtual(0x45ff90, 211);
const highJumpTable = readPointerTable(0x45fd7c, 133);

function extractOpcodeDispatch(mode, opcodes) {
  const mapping = opcodes.map((opcode) => {
    const index = mode === 'low' ? opcode - 0x2c : opcode - 0xf2;
    const classIndex =
      mode === 'low' ? lowClassBytes[index] : highClassBytes[index];
    const jumpTable = mode === 'low' ? lowJumpTable : highJumpTable;
    const target = jumpTable[classIndex];
    return {
      opcode: hex(opcode, 4),
      index,
      classIndex,
      target: hex(target),
    };
  });
  return mapping;
}

const lowOpcodeMappings = extractOpcodeDispatch('low', [0x004e, 0x008d, 0x00a5]);
const highOpcodeMappings = extractOpcodeDispatch('high', [0x018b, 0x018c]);
const expectedLowOpcodeMappings = [
  { opcode: '0x004e', index: 0x22, classIndex: 0x11, target: '0x0045cd43' },
  { opcode: '0x008d', index: 0x61, classIndex: 0x3d, target: '0x0045dfa9' },
  { opcode: '0x00a5', index: 0x79, classIndex: 0x4f, target: '0x0045cce3' },
];
const expectedHighOpcodeMappings = [
  { opcode: '0x018b', index: 0x99, classIndex: 0x64, target: '0x0045ef1d' },
  { opcode: '0x018c', index: 0x9a, classIndex: 0x65, target: '0x0045e6f6' },
];
addEqual(
  'binary.client.dispatch',
  'dispatch.low_required_opcodes',
  'low dispatch resolves 0x004e to 0x45cd43, 0x008d to wrapper 0x45dfa9, and 0x00a5 to reset 0x45cce3',
  lowOpcodeMappings,
  expectedLowOpcodeMappings,
);
addEqual(
  'binary.client.dispatch',
  'dispatch.high_required_opcodes',
  'high dispatch resolves 0x018b to wrapper 0x45ef1d and 0x018c to wrapper 0x45e6f6',
  highOpcodeMappings,
  expectedHighOpcodeMappings,
);
addAssertion(
  'binary.client.dispatch',
  'dispatch.table_extent_classes',
  'low table has 127 classes (508 B), while high table has 133 classes (532 B) ending exactly before its class table',
  lowJumpTable.length === 127
    && highJumpTable.length === 133
    && Math.max(...lowClassBytes) === 126
    && Math.max(...highClassBytes) === 132
    && 0x45fd7c + 133 * 4 === 0x45ff90,
  {
    lowJumpTableEntries: lowJumpTable.length,
    lowJumpTableBytes: lowJumpTable.length * 4,
    lowMaxClass: Math.max(...lowClassBytes),
    highJumpTableEntries: highJumpTable.length,
    highJumpTableBytes: highJumpTable.length * 4,
    highMaxClass: Math.max(...highClassBytes),
    highTableEnd: hex(0x45fd7c + 133 * 4),
    highClassTableAddress: hex(0x45ff90),
  },
);

function resolveWrapperTarget(address, wrapperBytes) {
  const wrapper = Buffer.from(wrapperBytes, 'hex');
  const callOffset = wrapper.length - 5;
  if (wrapper[callOffset] !== 0xe8) {
    throw new Error(`wrapper at ${hex(address)} has no terminal rel32 CALL`);
  }
  return (address + callOffset + 5 + wrapper.readInt32LE(callOffset + 1)) >>> 0;
}

const wrapperResolutions = [
  {
    name: '0x008d_wrapper',
    address: 0x45dfa9,
    target: resolveWrapperTarget(
      0x45dfa9,
      '8b9424b40e0000528bcde8c87d0000',
    ),
  },
  {
    name: '0x018b_wrapper',
    address: 0x45ef1d,
    target: resolveWrapperTarget(
      0x45ef1d,
      '8b9424b40e0000528bcde8846f0000',
    ),
  },
  {
    name: '0x018c_wrapper',
    address: 0x45e6f6,
    target: resolveWrapperTarget(
      0x45e6f6,
      '8b8424b40e0000508bcde85b750000',
    ),
  },
];
addEqual(
  'binary.client.dispatch',
  'dispatch.wrapper_call_targets',
  'the 0x008d, 0x018b and 0x018c wrappers resolve to 0x465d80, 0x465eb0 and 0x465c60',
  wrapperResolutions.map((entry) => ({
    name: entry.name,
    address: hex(entry.address),
    target: hex(entry.target),
  })),
  [
    { name: '0x008d_wrapper', address: '0x0045dfa9', target: '0x00465d80' },
    { name: '0x018b_wrapper', address: '0x0045ef1d', target: '0x00465eb0' },
    { name: '0x018c_wrapper', address: '0x0045e6f6', target: '0x00465c60' },
  ],
);

const panelJumpTargets = readPointerTable(0x519cd0, 19);
const expectedPanelJumpTargets = [
  0x519acd,
  0x519b0e,
  0x519b5e,
  0x519bc0,
  0x519bcc,
  0x519bd8,
  0x519be4,
  0x519c32,
  0x519c3e,
  0x519c4b,
  0x519c58,
  0x519c64,
  0x519c7c,
  0x519c7c,
  0x519c7c,
  0x519c7c,
  0x519c7c,
  0x519c7c,
  0x519c71,
];
addEqual(
  'binary.client.dispatch',
  'dispatch.panel_jump_targets',
  'panel dispatch cases 0..18 match exact jump targets; 12..17 share 0x519c7c and 18 targets 0x519c71',
  panelJumpTargets.map((address) => hex(address)),
  expectedPanelJumpTargets.map((address) => hex(address)),
);

const rmbUpJumpTargets = readPointerTable(0x47a0b8, 3);
const rmbUpClassBytes = [...clientPe.readVirtual(0x47a0c4, 16)];
addEqual(
  'binary.client.dispatch',
  'dispatch.rmb_up_tables',
  'RMB-up jump targets and 16 normalized class entries match the exact static tables',
  {
    targets: rmbUpJumpTargets.map((address) => hex(address)),
    classes: rmbUpClassBytes,
  },
  {
    targets: ['0x0047a084', '0x0047a048', '0x0047a0af'],
    classes: [0, 2, 2, 0, 2, 2, 2, 0, 2, 2, 2, 2, 2, 2, 2, 1],
  },
);

function scanDirectCalls(binaryName, targetSpecs) {
  const targetMap = new Map(
    targetSpecs.map(([name, address]) => [address >>> 0, { name, callers: [] }]),
  );
  const rawStart =
    binaryName === 'client'
      ? clientPe.sections.find((section) => section.name === '.text').rawOffset
      : executableLoadSegments[0].fileOffset;
  const rawSize =
    binaryName === 'client'
      ? clientPe.sections.find((section) => section.name === '.text').rawSize
      : executableLoadSegments[0].fileSize;
  const runtimeBase =
    binaryName === 'client'
      ? clientPe.imageBase + clientPe.sections.find((section) => section.name === '.text').virtualAddress
      : executableLoadSegments[0].virtualAddress;
  const buffer = binaryName === 'client' ? clientBuffer : serverBuffer;
  for (let offset = 0; offset + 5 <= rawSize; offset += 1) {
    if (buffer[rawStart + offset] !== 0xe8) continue;
    const relative = buffer.readInt32LE(rawStart + offset + 1);
    const source = (runtimeBase + offset) >>> 0;
    const target = (source + 5 + relative) >>> 0;
    const entry = targetMap.get(target);
    if (entry) entry.callers.push(source);
  }
  return Object.fromEntries(
    [...targetMap.values()].map((entry) => [
      entry.name,
      {
        callers: entry.callers,
      },
    ]),
  );
}

const directCallScan = {
  client: scanDirectCalls('client', CLIENT_CALL_SCAN_SPECS),
  server: scanDirectCalls('server', SERVER_CALL_SCAN_SPECS),
};
const callScanEvidence = [];
for (const [binaryName, specs] of [
  ['client', CLIENT_CALL_SCAN_SPECS],
  ['server', SERVER_CALL_SCAN_SPECS],
]) {
  for (const [name, target, expectedCsv] of specs) {
    const actual = directCallScan[binaryName][name];
    const expectedCallers = parseHexAddresses(expectedCsv);
    const matched =
      actual.callers.length === expectedCallers.length
      && actual.callers.every((caller, index) => caller === expectedCallers[index]);
    addAssertion(
      'binary.calls',
      `call_scan.${binaryName}.${name}`,
      `${binaryName} ${name} direct rel32 CALL set matches exactly (${expectedCallers.length})`,
      matched,
      {
        binary: binaryName,
        target: hex(target),
        count: actual.callers.length,
        callers: actual.callers.map((caller) => hex(caller)),
        expectedCallers: expectedCallers.map((caller) => hex(caller)),
      },
    );
    callScanEvidence.push({
      binary: binaryName,
      name,
      target: hex(target),
      count: actual.callers.length,
      callers: actual.callers.map((caller) => hex(caller)),
      expectedCallers: expectedCallers.map((caller) => hex(caller)),
      matched,
    });
  }
}
addAssertion(
  'binary.calls',
  'call_scan.census',
  `all ${callScanEvidence.length} direct-call target sets match exactly`,
  callScanEvidence.every((entry) => entry.matched),
  {
    targetCount: callScanEvidence.length,
    directCallEdges: callScanEvidence.reduce((sum, entry) => sum + entry.count, 0),
    mismatches: callScanEvidence.filter((entry) => !entry.matched).map((entry) => `${entry.binary}:${entry.name}`),
  },
);

const MODEL_CONSTANTS = Object.freeze({
  clientImageBase: 0x00400000,
  mouseButtonMap: Object.freeze({ 1: 'left', 2: 'middle', 3: 'right' }),
  mouseFlagRules: Object.freeze([
    Object.freeze({ source: 'raw:0x08', target: 0x01 }),
    Object.freeze({ source: 'ui-check-key:0x12', target: 0x02 }),
    Object.freeze({ source: 'windows-key:0x5b|0x5c', target: 0x04 }),
    Object.freeze({ source: 'raw:0x04', target: 0x08 }),
    Object.freeze({ source: 'raw:0x01', target: 0x10 }),
    Object.freeze({ source: 'raw:0x02', target: 0x20 }),
    Object.freeze({ source: 'raw:0x10', target: 0x40 }),
  ]),
  mouseMoveThreshold: 10,
  hotbarPages: 10,
  hotbarVisibleSlots: 100,
  provisionedSlotArrays: 101,
  stringSlotBytes: 129,
  stringPayloadBytes: 128,
  stringPageStride: 1290,
  offsets: Object.freeze({
    uiPageEventFlag: 0x69,
    slotKindArray: 0x63e8,
    slotDataArray: 0x64b4,
    gatheringRecords: 0x6648,
    stringSlots: 0x6970,
    stringReady: 0x69f0,
    queueRoot: 0x83fd6c0,
    queueWriteIndex: 0x83fd6c4,
    queueRecordBase: 0x83fd6cc,
    queueStride: 532,
    timecode: 0x83e982c,
  }),
  skill: Object.freeze({
    gateMask: 0x00043a8f,
    specialMin: 0xfde9,
    specialMax: 0xfffe,
    targetBlockedBit: 0x8000,
    recordStride: 0xb70,
    recordCopyDwords: 0x2dc,
    prerequisiteScanLimit: 131,
    learnedStride: 0x58,
  }),
  clientFrames: Object.freeze({
    magic: 0xb38c,
    declaredLength: 8,
    wireLength: 12,
    selectTargetOpcode: 0x8002,
    castOpcode: 0x8007,
    selectTargetGuard: 0x64,
  }),
  serverFrames: Object.freeze({
    magic: 0xb38c,
    senderLoopInclusiveMax: 0x63,
    constructorCopyTarget: 0x08065150,
    queueCommitTarget: 0x08067a68,
  }),
});

function modelMouseFlagConversion({
  rawFlags = 0,
  uiCheckKey = false,
  windowsKeys = [],
}) {
  let flags = 0;
  const trace = [];
  if ((rawFlags & 0x08) !== 0) {
    flags |= 0x01;
    trace.push('raw:0x08->0x01');
  }
  if (uiCheckKey) {
    flags |= 0x02;
    trace.push('ui-check:0x12->0x02');
  }
  if (windowsKeys.includes(0x5b) || windowsKeys.includes(0x5c)) {
    flags |= 0x04;
    trace.push('windows-key:0x5b|0x5c->0x04');
  }
  if ((rawFlags & 0x04) !== 0) {
    flags |= 0x08;
    trace.push('raw:0x04->0x08');
  }
  if ((rawFlags & 0x01) !== 0) {
    flags |= 0x10;
    trace.push('raw:0x01->0x10');
  }
  if ((rawFlags & 0x02) !== 0) {
    flags |= 0x20;
    trace.push('raw:0x02->0x20');
  }
  if ((rawFlags & 0x10) !== 0) {
    flags |= 0x40;
    trace.push('raw:0x10->0x40');
  }
  return { flags, trace };
}

function modelMouseButtonState({ button, operation, table = [0, 0, 0] }) {
  const next = [...table];
  const index = button - 1;
  const inRange = Number.isInteger(index) && index >= 0 && index < next.length;
  if (inRange) next[index] = operation === 'set' ? 1 : 0;
  return {
    button,
    operation,
    index,
    inRange,
    uncheckedOutOfRangeWrite: !inRange,
    before: table,
    after: inRange ? next : table,
  };
}

function modelWndprocMouseRoute(message) {
  const routes = {
    'mouse-move': { vtableSlot: 0x1c, handler: '0x00478c30' },
    'mouse-down': { vtableSlot: 0x14, handler: '0x0047a440' },
    'mouse-up': { vtableSlot: 0x18, handler: '0x0047a750' },
    'mouse-wheel': { vtableSlot: 0x20, handler: '0x0047acd0' },
    'mouse-dblclick': { vtableSlot: 0x24, handler: '0x0047aa10' },
  };
  return routes[message] ?? { vtableSlot: null, handler: null };
}

function modelMouseMove({
  currentX,
  currentY,
  pressX,
  pressY,
  flags,
}) {
  const dx = signed32(currentX - pressX);
  const dy = signed32(currentY - pressY);
  const thresholdExceeded = dx > 10 || Math.abs(dy) > 10;
  return {
    flagsStoredAt33c: flags,
    rightHeldForDrag: (flags & 0x20) !== 0,
    leftHeldWithoutShift: (flags & 0x10) !== 0 && (flags & 0x08) === 0,
    dx,
    dy,
    thresholdExceeded,
  };
}

function modelMouseButtonDispatch({
  event,
  button,
  flags = 0,
  overlayBlocked = false,
  hitCount = 0,
  hitTargetId = 0,
  doubleSubtype = null,
}) {
  if (overlayBlocked) return { event, button, action: 'overlay-blocked' };
  if (event === 'mouse-down') {
    if (button === 3) return { event, button, action: 'rmb-down-helper', handler: '0x00479860' };
    if (button === 3 - 2) {
      if ((flags & 0x08) !== 0 && hitCount === 0) {
        return {
          event,
          button,
          action: 'shift-lmb-no-hit-return',
          result: false,
        };
      }
      if (hitCount === 0) {
        return {
          event,
          button,
          action: 'blank-ground-interaction',
          handler: '0x0047a0e0',
        };
      }
      return {
        event,
        button,
        action: 'target-action',
        actionId: 0x2037,
        targetId: hitTargetId,
      };
    }
    if (button === 2) return { event, button, action: 'middle-state-reset' };
    return { event, button, action: 'none' };
  }
  if (event === 'mouse-up') {
    if (button === 3) return { event, button, action: 'rmb-up-helper', handler: '0x00479fb0' };
    if (button === 1 && (flags & 0x08) !== 0 && hitCount === 0) {
      return {
        event,
        button,
        action: 'target-action',
        actionId: 0x2037,
        targetId: 0,
        reason: 'shift-lmb-no-hit-zero-target',
      };
    }
    if (button === 1) return { event, button, action: 'lmb-up-helper', handler: '0x00479bb0' };
    return { event, button, action: 'none' };
  }
  if (event === 'mouse-dblclick') {
    if (button === 3) return { event, button, action: 'rmb-return-false', result: false };
    if (button !== 1) return { event, button, action: 'none' };
    if (hitCount === 0) {
      if ((flags & 0x08) !== 0) return { event, button, action: 'shift-no-blank-return' };
      return { event, button, action: 'blank-ground-interaction', handler: '0x0047a0e0' };
    }
    if (doubleSubtype === 1) {
      return {
        event,
        button,
        action: 'target-action',
        actionId: 0x2037,
        targetId: hitTargetId,
      };
    }
    if (doubleSubtype === 2 || doubleSubtype === 4) {
      return { event, button, action: 'call-00450750', subtype: doubleSubtype };
    }
    return { event, button, action: 'call-00452a40', subtype: doubleSubtype };
  }
  return { event, button, action: 'unsupported' };
}

function modelMouseWheel({ delta, initialMask = 0, overlayBlocked = false }) {
  if (overlayBlocked) {
    return {
      storedMask: initialMask,
      event: null,
      args: null,
      returnValue: 0,
      trace: ['overlay-blocked'],
    };
  }
  if (delta < 0) {
    return {
      storedMask: initialMask | 0x40,
      event: 0x4008,
      args: [0x1000, 1, 0, 0, 0],
      returnValue: 0,
      trace: ['delta<0', 'mask|0x40', 'event:0x4008'],
    };
  }
  return {
    storedMask: initialMask | 0x80,
    event: 0x4009,
    args: [0x1000, 1, 0, 0, 0],
    returnValue: 0,
    trace: ['delta>=0', 'mask|0x80', 'event:0x4009'],
  };
}

function modelPanelDispatch(caseIndex) {
  if (!Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex > 18) {
    return {
      caseIndex,
      perCaseChildDispatch: false,
      childOffset: null,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'out-of-range-shared-tail',
    };
  }
  if (caseIndex <= 6) {
    return {
      caseIndex,
      perCaseChildDispatch: true,
      childOffset: `0x${(0x48 + caseIndex * 4).toString(16)}`,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'per-case-widget-handler',
    };
  }
  if (caseIndex <= 11) {
    return {
      caseIndex,
      perCaseChildDispatch: true,
      childOffset: `0x${(0x48 + caseIndex * 4).toString(16)}`,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'direct-child-common-helper',
    };
  }
  if (caseIndex <= 17) {
    return {
      caseIndex,
      perCaseChildDispatch: false,
      childOffset: null,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'shared-tail-without-child-dispatch',
    };
  }
  return {
    caseIndex,
    perCaseChildDispatch: true,
    childOffset: '0x78',
    entersSharedTail: true,
    sharedTailAddress: '0x00519c7c',
    outcome: 'direct-child-common-helper',
  };
}

function modelRmbDownTarget({
  targetId,
  selfId,
  managerWithD8,
  targetFlagWord = 0,
  category = 0,
  panelPresent = true,
}) {
  if (targetId === 0) {
    return {
      targetId,
      path: 'ground-right-drag',
      rightDragStateField: '0x320',
      cursorFlagField: '0x375',
    };
  }
  if (!managerWithD8) return { targetId, path: 'fallthrough-without-manager' };
  const selfPath = targetId === selfId;
  const categorized = category >= 1 && category <= 3;
  if (!selfPath && !categorized) return { targetId, path: 'fallthrough-unclassified' };
  if (!selfPath && (targetFlagWord & 0x200) !== 0) {
    return {
      targetId,
      path: 'abort-target-flag-0x200',
      flagged: true,
    };
  }
  if (!panelPresent) return { targetId, path: 'fallthrough-panel-null' };
  return {
    targetId,
    path: 'panel-dispatch',
    panelHandler: '0x00519ab0',
    selfPath,
    category,
  };
}

function modelRmbUpUiTarget({ targetType, uiManagerPresent }) {
  if (!uiManagerPresent) {
    return { targetType, uiManagerPresent, className: null, target: null };
  }
  let classIndex;
  if (
    targetType === 0x200 ||
    targetType === 0x400 ||
    targetType === 0x800 ||
    targetType === 0x1000 ||
    targetType === 0x2000
  ) classIndex = 0;
  else if (targetType >= 1 && targetType <= 16) classIndex = rmbUpClassBytes[targetType - 1];
  else classIndex = 2;
  const target = rmbUpJumpTargets[classIndex];
  return {
    targetType,
    uiManagerPresent,
    className: classIndex,
    target: hex(target),
    helper:
      classIndex === 0
        ? 'call-005014d0'
        : classIndex === 1
          ? 'special-player-flag-check'
          : 'shared-return-true',
  };
}

function modelDirectPageSetter({ page, currentPage, uiPresent = true }) {
  if (!uiPresent) return { accepted: false, changed: false, page: currentPage, event: null };
  if (page === currentPage) {
    return { accepted: true, changed: false, page: currentPage, event: null };
  }
  if (!Number.isInteger(page) || page < 0 || page >= 10) {
    return {
      accepted: false,
      changed: false,
      page: currentPage,
      event: null,
      rejectedOutOfRange: true,
    };
  }
  return {
    accepted: true,
    changed: true,
    page,
    event: 'ui-page-change',
    wrapDisplayHandled: true,
  };
}

function modelDigitHotbar({
  flags,
  digitIndex,
  managerPresent,
  hudPresent,
  currentPage,
  wrapEnabled,
}) {
  const usable = managerPresent && hudPresent;
  let page = 0;
  let action;
  let setter = null;
  let slot = null;
  const trace = [];

  if ((flags & 0x08) !== 0) {
    trace.push('modifier:shift');
    if (!usable) {
      trace.push('missing-manager-or-hud:return');
      return {
        outcome: 'shift-noop',
        page: currentPage,
        slot: null,
        setter: null,
        trace,
      };
    }
    setter = modelDirectPageSetter({
      page: digitIndex,
      currentPage,
      uiPresent: true,
    });
    trace.push(`direct-page-setter:${digitIndex}`);
    return {
      outcome: 'shift-page-set',
      page: setter.page,
      slot: null,
      setter,
      trace,
    };
  }

  if ((flags & 0x02) !== 0) {
    trace.push('modifier:ctrl');
    if (!usable) {
      page = 0;
      trace.push('missing-manager-or-hud:page0');
    } else if (!wrapEnabled) {
      page = currentPage;
      trace.push('wrap-disabled:keep-current');
    } else {
      const incremented = currentPage + 1;
      page = incremented >= 10 ? 0 : incremented;
      trace.push(incremented >= 10 ? 'wrap:current+1>=10->0' : 'wrap:current+1');
    }
    action = 'activate-slot';
  } else {
    trace.push('modifier:none');
    page = usable ? currentPage : 0;
    trace.push(usable ? 'read-current-page' : 'missing-manager-or-hud:page0');
    action = 'activate-slot';
  }
  slot = page * 10 + digitIndex;
  trace.push(`slot:${page}*10+${digitIndex}=${slot}`, 'call:0x004886c0');
  return {
    outcome: action,
    page,
    slot,
    setter,
    trace,
  };
}

function modelPageWrapper({
  direction,
  page,
  wrapEnabled,
  flipFlag,
  uiPresent = true,
}) {
  if (!uiPresent) {
    return { changed: false, page, flipFlag, refreshCalled: false, trace: ['ui-missing'] };
  }
  if (wrapEnabled) {
    return {
      changed: false,
      page,
      flipFlag,
      refreshCalled: false,
      trace: ['wrap-enabled:return'],
    };
  }
  if (direction === 'up') {
    if (flipFlag !== 0) {
      return {
        changed: false,
        page,
        flipFlag,
        refreshCalled: false,
        trace: ['up:flip-nonzero:return'],
      };
    }
    let next = page + 1;
    if (next >= 10) next = 0;
    return {
      changed: true,
      page: next,
      flipFlag: 1,
      uiEventFlag69: 1,
      uiVtableCall: '0x64',
      refreshCalled: true,
      trace: ['up', 'flip:0->1', `page:${page}->${next}`, 'refresh'],
    };
  }
  if (direction === 'down') {
    if (flipFlag === 0) {
      return {
        changed: false,
        page,
        flipFlag,
        refreshCalled: false,
        trace: ['down:flip-zero:return'],
      };
    }
    let next = page - 1;
    if (next < 0) next = 9;
    return {
      changed: true,
      page: next,
      flipFlag: 0,
      uiEventFlag69: 1,
      uiVtableCall: '0x64',
      refreshCalled: true,
      trace: ['down', 'flip:1->0', `page:${page}->${next}`, 'refresh'],
    };
  }
  return {
    changed: false,
    page,
    flipFlag,
    refreshCalled: false,
    trace: ['invalid-direction'],
  };
}

function modelHotbarLayout() {
  const slotLayout = (slotIndex) => ({
    slotIndex,
    activeRange: slotIndex >= 0 && slotIndex <= 99,
    provisionedRange: slotIndex >= 0 && slotIndex <= 100,
    page: Math.floor(slotIndex / 10),
    slotInPage: slotIndex % 10,
    kindAddress: hex(0x63e8 + slotIndex * 2),
    dataAddress: hex(0x64b4 + slotIndex * 4),
    gatheringAddress: hex(0x6648 + slotIndex * 8),
    stringAddress: hex(0x6970 + slotIndex * 129),
    readyAddress: hex(0x69f0 + slotIndex * 129),
  });
  return {
    activeSlotCount: 100,
    provisionedSlotCount: 101,
    kindArrayBytesPerEntry: 2,
    dataArrayBytesPerEntry: 4,
    gatheringStride: 8,
    stringStride: 129,
    pageStringStride: 1290,
    resetClearBytes: {
      kindArray: 202,
      dataArray: 404,
    },
    samples: [0, 9, 10, 99, 100].map(slotLayout),
  };
}

function modelRefreshSlots({ page, wrapEnabled }) {
  const pages = [page];
  if (wrapEnabled) pages.push((page + 1) % 10);
  const slots = pages.flatMap((entry) =>
    Array.from({ length: 10 }, (_, position) => entry * 10 + position),
  );
  return {
    page,
    wrapEnabled,
    pages,
    slots,
    slotCount: slots.length,
    firstStringAddress: hex(0x6970 + slots[0] * 129),
    secondPageStringAddress:
      pages.length > 1 ? hex(0x6970 + pages[1] * 10 * 129) : null,
    trace: [`page:${page}`, ...(wrapEnabled ? [`next:${(page + 1) % 10}`] : []), 'refresh-10-per-page'],
  };
}

function makeSlotState() {
  return {
    kind: Array.from({ length: 101 }, (_, index) => index + 1),
    data: Array.from({ length: 101 }, (_, index) => 0x1000 + index),
    stringHex: Array.from({ length: 101 }, () => 'aa'.repeat(128)),
    ready: Array.from({ length: 101 }, () => 1),
    gathering: Array.from({ length: 101 }, (_, index) => ({
      ptr: 0x4000 + index,
      field4: 0x11,
      field6: 0x22,
    })),
    refreshCalls: 0,
  };
}

function modelIncomingSlotHandler({
  opcode,
  slotIndex,
  kind = 0,
  rawData = 0,
  text = '',
  stringComputedLength = null,
  gatheringPtr = 0x6000,
  gatheringField4 = 0x33,
  gatheringField6 = 0x44,
  mappedKindValue = 0x7000,
  gatherFirstMap = 0x8000,
  gatherSecondMap = 0x9000,
  managerPresent = true,
  hudPresent = true,
  state = makeSlotState(),
}) {
  const trace = [];
  const withinProvisionedArray =
    Number.isInteger(slotIndex) && slotIndex >= 0 && slotIndex <= 100;
  const withinActiveRange =
    Number.isInteger(slotIndex) && slotIndex >= 0 && slotIndex <= 99;
  if (opcode === 0x00a5) {
    trace.push('call:0x0050a320');
    state.kind = Array.from({ length: 101 }, () => 0);
    state.data = Array.from({ length: 101 }, () => 0);
    trace.push('clear-kind:101*u16', 'clear-data:101*dword');
    if (managerPresent && hudPresent) {
      state.refreshCalls += 1;
      trace.push('call:0x0051fbe0');
    }
    return {
      opcode: hex(opcode, 4),
      slotIndex: null,
      trace,
      state,
      uncheckedOobWrite: false,
    };
  }

  if (!withinProvisionedArray) {
    trace.push(`unchecked-write:index=${slotIndex}`);
    return {
      opcode: hex(opcode, 4),
      slotIndex,
      withinProvisionedArray,
      withinActiveRange,
      uncheckedOobWrite: true,
      trace,
      state,
    };
  }

  const stringBytes = Buffer.alloc(128, 0);
  Buffer.from(text, 'ascii').copy(stringBytes, 0, 0, 128);
  const stringHex = bytesHex(stringBytes);
  const finalStringLength =
    stringComputedLength ?? Math.min(128, Buffer.byteLength(text, 'ascii'));
  let finalKind = kind;
  let finalData = rawData;
  const gatherBefore = { ...state.gathering[slotIndex] };

  if (opcode === 0x004e) {
    state.kind[slotIndex] = kind;
    state.data[slotIndex] = rawData;
    trace.push('write-kind', 'write-raw-data');
    if (kind === 0xffff) {
      state.stringHex[slotIndex] = stringHex;
      state.ready[slotIndex] = 0;
      state.data[slotIndex] = finalStringLength;
      finalData = finalStringLength;
      trace.push('kind:ffff', 'copy128:packet+0x14', 'ready:0', 'call:0x0050a3f0', 'write-length');
    }
    trace.push('call:0x00465f90');
  } else if (opcode === 0x008d) {
    state.kind[slotIndex] = kind;
    state.data[slotIndex] = 0;
    state.gathering[slotIndex] = { ptr: 0, field4: 0, field6: 0 };
    trace.push('write-kind', 'zero-gathering-fields');
    if (kind === 0xffff) {
      state.stringHex[slotIndex] = stringHex;
      state.ready[slotIndex] = 0;
      state.data[slotIndex] = finalStringLength;
      finalData = finalStringLength;
      trace.push('kind:ffff', 'copy128:packet+0x10', 'ready:0', 'call:0x0050a3f0', 'write-length');
    } else if (kind !== 0) {
      state.data[slotIndex] = mappedKindValue;
      finalData = mappedKindValue;
      trace.push('kind:non-sentinel', 'call:0x004face0', 'write-mapped-data');
    } else {
      finalData = 0;
      trace.push('kind:0', 'write-zero-data');
    }
  } else if (opcode === 0x018b) {
    state.kind[slotIndex] = kind;
    state.gathering[slotIndex] = {
      ptr: gatheringPtr,
      field4: gatheringField4,
      field6: gatheringField6,
    };
    state.data[slotIndex] = 0;
    trace.push('write-kind', 'write-gathering-fields');
    if (kind === 0xfffe) {
      const first = rawData === 0xf0000 ? 0xf0000 : gatherFirstMap;
      finalData = first < 0xf0000 ? gatherSecondMap : first;
      state.data[slotIndex] = finalData;
      trace.push('kind:fffe', 'call:0x004fc030');
      if (first < 0xf0000) trace.push('threshold<0xf0000', 'call:0x004fa520');
      trace.push('write-mapped-data');
    } else {
      finalData = 0;
      trace.push('kind:non-fffe', 'write-zero-data');
    }
  } else if (opcode === 0x018c) {
    state.kind[slotIndex] = kind;
    state.data[slotIndex] = rawData;
    trace.push('write-kind', 'write-raw-data');
    if (kind === 0xffff) {
      state.stringHex[slotIndex] = stringHex;
      state.ready[slotIndex] = 0;
      state.data[slotIndex] = finalStringLength;
      finalData = finalStringLength;
      trace.push('kind:ffff', 'copy128:packet+0x1a', 'ready:0', 'call:0x0050a3f0', 'write-length');
    } else if (kind === 0xfffe) {
      state.gathering[slotIndex] = {
        ptr: gatheringPtr,
        field4: gatheringField4,
        field6: gatheringField6,
      };
      const first = gatheringPtr === 0xf0000 ? 0xf0000 : gatherFirstMap;
      finalData = first < 0xf0000 ? gatherSecondMap : first;
      state.data[slotIndex] = finalData;
      trace.push(
        'kind:fffe',
        'write-gathering-fields:packet+0x14/+0x18/+0x19',
        'call:0x004fc030',
      );
      if (first < 0xf0000) trace.push('threshold<0xf0000', 'call:0x004fa520');
      trace.push('write-mapped-data');
    } else {
      trace.push('kind:non-sentinel', 'preserve-raw-data-and-gathering');
    }
  } else {
    trace.push('unsupported-opcode');
  }

  const refreshCalled = managerPresent && hudPresent;
  if (refreshCalled) {
    state.refreshCalls += 1;
    trace.push('call:0x0051fbf0');
  }
  return {
    opcode: hex(opcode, 4),
    slotIndex,
    withinProvisionedArray,
    withinActiveRange,
    uncheckedOobWrite: false,
    finalKind,
    finalData,
    gatherBefore,
    gatherAfter: { ...state.gathering[slotIndex] },
    stringHex: state.stringHex[slotIndex],
    ready: state.ready[slotIndex],
    refreshCalled,
    trace,
    state,
  };
}

function modelSkillGate(input) {
  const trace = [];
  if (input.selfSpawnId !== input.currentSpawnId) {
    trace.push('self-id!=current-id', 'log:0x0000004a');
    return {
      outcome: 'logged-self-id-mismatch',
      logCode: 0x4a,
      trace,
    };
  }
  trace.push('self-id==current-id');
  if ((input.blockedMaskWord & 0x00043a8f) !== 0) {
    trace.push('blocked-mask-nonzero', 'silent-return');
    return {
      outcome: 'silent-blocked-mask',
      blockedBits: input.blockedMaskWord & 0x00043a8f,
      trace,
    };
  }
  if (input.skillId >= 0xfde9 && input.skillId <= 0xfffe) {
    trace.push('special-range', 'call:0x004f7f40');
    const lookupResult = input.specialLookupResult ?? 0;
    const event = input.hudPresent
      ? { handler: '0x004fa150', args: [lookupResult, 0, 1, 0, 0, 0] }
      : null;
    if (event) trace.push('ui-event:0x004fa150');
    return {
      outcome: 'special-range-ui-return',
      specialLookupResult: lookupResult,
      uiEvent: event,
      trace,
    };
  }
  trace.push('normal-range', 'call:0x004fac70');
  if (!input.skillLookupFound) {
    trace.push('skill-lookup-false', 'silent-return');
    return { outcome: 'silent-skill-not-found', trace };
  }
  if ((input.targetFlagWord & 0x8000) !== 0) {
    trace.push('target-flag:0x8000', 'error:0x000000a8');
    return { outcome: 'error-target-blocked', errorCode: 0xa8, trace };
  }
  trace.push('target-flag-clear');
  if (input.activeManagerPresent && input.activeSkillId !== 0) {
    trace.push('call:0x004f9110', `active:${input.activeSkillId}`);
    if (input.activeSkillId === input.skillId) {
      trace.push('active-same-skill', 'silent-return');
      return { outcome: 'silent-active-same-skill', trace };
    }
    trace.push('active-different-skill', 'error:0x0000009c');
    return { outcome: 'error-active-different-skill', errorCode: 0x9c, trace };
  }
  if (input.activeManagerPresent) trace.push('active:0');

  if (input.cooldownManagerPresent) {
    trace.push('call:0x004f90d0', `cooldown-result:${input.cooldownResult}`);
    if (input.cooldownResult === 2) {
      trace.push('cooldown:2', 'silent-return');
      return { outcome: 'silent-cooldown', trace };
    }
  }
  if (input.targetId === 0 && (input.mode === 4 || input.mode === 5)) {
    trace.push(`target:0-mode:${input.mode}`, 'error:0x0000006b');
    return { outcome: 'error-targetless-mode', errorCode: 0x6b, trace };
  }

  const prerequisiteChecks = [];
  let allPrerequisitesPassed = true;
  for (let index = 0; index < 4; index += 1) {
    const prerequisite = input.prerequisites[index] ?? { id: 0, requiredLevel: 0 };
    if (prerequisite.id === 0) {
      prerequisiteChecks.push({ index, id: 0, passed: true, scanned: 0 });
      continue;
    }
    let passed = false;
    let scanned = 0;
    const requiredLevel = signed8(prerequisite.requiredLevel & 0xff);
    for (
      let learnedIndex = 0;
      learnedIndex < Math.min(input.learned.length, 131);
      learnedIndex += 1
    ) {
      scanned += 1;
      const learned = input.learned[learnedIndex];
      if (learned.id !== prerequisite.id) continue;
      if (learned.level >= requiredLevel) {
        passed = true;
        break;
      }
    }
    if (!passed) allPrerequisitesPassed = false;
    prerequisiteChecks.push({
      index,
      id: prerequisite.id,
      requiredLevel: prerequisite.requiredLevel,
      passed,
      scanned,
    });
  }
  if (!allPrerequisitesPassed) {
    trace.push('prerequisite-failed', 'error:0x000000aa');
    return {
      outcome: 'error-prerequisite',
      errorCode: 0xaa,
      prerequisiteChecks,
      trace,
    };
  }
  trace.push('prerequisites-ok', 'call:0x00450b60');
  return {
    outcome: 'success-send-8007',
    sentBuilder: '0x00450b60',
    prerequisiteChecks,
    trace,
  };
}

function modelSkillLookupLayout() {
  return {
    recordStride: '0xb70',
    copiedDwords: '0x2dc',
    copiedBytes: 0x2dc * 4,
    specialMin: '0xfde9',
    specialMax: '0xfffe',
    gateMask: '0x00043a8f',
    activeVectorStride: '0x0c',
    activeFlagOffset: '0x00',
    activeSkillOffset: '0x04',
    cooldownVectorStride: '0x0c',
    cooldownSkillOffset: '0x00',
    prerequisiteRecordStride: '0x58',
    prerequisiteIdOffset: '0x00',
    prerequisiteLevelOffset: '0x10',
    prerequisiteScanLimit: 131,
  };
}

function modelClientSkillFrame({
  opcode,
  state,
  selfId,
  argument,
  timecode = 0,
  transportPresent = true,
  uninitializedSeed = 0,
}) {
  if (opcode === 0x8002 && !(state > 0x64)) {
    return {
      sent: false,
      opcode: hex(opcode, 4),
      state,
      guard: 'signed state <= 0x64',
      wireHex: null,
    };
  }
  if (![0x8002, 0x8007].includes(opcode)) {
    throw new Error(`unsupported client skill frame opcode: ${hex(opcode, 4)}`);
  }
  const wire = Buffer.alloc(12, uninitializedSeed);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(8, 2);
  wire.writeUInt16LE(opcode, 4);
  if (transportPresent) wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(selfId & 0xffff, 8);
  wire.writeUInt16LE(argument & 0xffff, 10);
  return {
    sent: true,
    opcode: hex(opcode, 4),
    opcodeWireHex: wire.subarray(4, 6).toString('hex'),
    state,
    guard: opcode === 0x8002 ? 'signed state > 0x64' : 'unconditional',
    transportPresent,
    timecodeBytesProduced: transportPresent,
    uninitializedRanges: transportPresent
      ? []
      : [{ wireOffset: 6, bytes: 2, note: 'timecode producer-unwritten for null transport' }],
    declaredLength: 8,
    wireLength: 12,
    selfId,
    argument,
    timecode: transportPresent ? timecode & 0xffff : null,
    wireHex: wire.toString('hex'),
    trace: [
      opcode === 0x8002 ? 'guard:state>0x64' : 'no-condition-guard',
      'header:b38c/0008',
      transportPresent ? 'timecode:written' : 'timecode:unwritten',
      'selfId:+8',
      'argument:+10',
    ],
  };
}

const CONSTRUCTOR_SPECS = Object.freeze([
  {
    name: 'DoChangeShortcut',
    address: 0x0807351c,
    anchorName: 'DoChangeShortcut_header',
    opcode: 0x008d,
    declaredLength: 0x8c,
    wireBytes: 0x90,
    copyEncoding: '6890000000',
  },
  {
    name: 'DoChangeShortcutItem',
    address: 0x080735ac,
    anchorName: 'DoChangeShortcutItem_header',
    opcode: 0x018b,
    declaredLength: 0x14,
    wireBytes: 0x18,
    copyEncoding: '6a18',
  },
  {
    name: 'DoPlayerShortcut',
    address: 0x08078718,
    anchorName: 'DoPlayerShortcut_header',
    opcode: 0x004e,
    declaredLength: 0x90,
    wireBytes: 0x94,
    copyEncoding: '6894000000',
  },
  {
    name: 'DoPlayerShortcut97',
    address: 0x080787a8,
    anchorName: 'DoPlayerShortcut97_header',
    opcode: 0x018c,
    declaredLength: 0x98,
    wireBytes: 0x9c,
    copyEncoding: '689c000000',
  },
  {
    name: 'DoBeginShortcut',
    address: 0x08078838,
    anchorName: 'DoBeginShortcut_header',
    opcode: 0x00a5,
    declaredLength: 0x06,
    wireBytes: 0x0a,
    copyEncoding: '6a0a',
  },
]);

function resolveRel32At(buffer, callFileOffset, virtualAddress) {
  return (virtualAddress + 5 + buffer.readInt32LE(callFileOffset + 1)) >>> 0;
}

function inspectConstructorSpan(spec) {
  const spanMeta = functionEvidence.find(
    (entry) => entry.binary === 'server' && entry.name === spec.name,
  );
  const span = serverBytesAt(spec.address, spanMeta.bytes);
  const callTargets = [];
  for (let offset = 0; offset + 5 <= span.length; offset += 1) {
    if (span[offset] !== 0xe8) continue;
    callTargets.push(hex(resolveRel32At(span, offset, spec.address + offset)));
  }
  const anchor = byteAnchorEvidence.find(
    (entry) => entry.binary === 'server' && entry.name === spec.anchorName,
  );
  const expectedHeader = Buffer.from([
    0x66, 0xc7, 0x40, 0x04, 0x8c, 0xb3,
  ]);
  const actualHeader = anchor ? Buffer.from(anchor.rawHex, 'hex') : Buffer.alloc(0);
  const headerMatched =
    anchor?.matched === true
    && actualHeader.subarray(0, 6).equals(expectedHeader)
    && span.includes(Buffer.from(spec.copyEncoding, 'hex'))
    && span.includes(Buffer.from('66a12c983e08', 'hex'))
    && span.includes(Buffer.from('68c0d63f08', 'hex'))
    && callTargets.includes('0x08065150')
    && callTargets.includes('0x08067a68');
  addAssertion(
    'binary.server.constructor',
    `constructor.${spec.name}`,
    `${spec.name} span contains its copy-size encoding, fixed header, timecode read, queue root and memcpy/commit calls`,
    headerMatched,
    {
      address: hex(spec.address),
      wireBytes: spec.wireBytes,
      declaredLength: spec.declaredLength,
      opcode: hex(spec.opcode, 4),
      copyEncoding: spec.copyEncoding,
      callTargets,
      anchorMatched: anchor?.matched === true,
    },
  );
  return {
    name: spec.name,
    address: hex(spec.address),
    wireBytes: spec.wireBytes,
    declaredLength: spec.declaredLength,
    opcode: hex(spec.opcode, 4),
    copyEncoding: spec.copyEncoding,
    callTargets: [...new Set(callTargets)],
    matched: headerMatched,
  };
}

const constructorSpanEvidence = CONSTRUCTOR_SPECS.map(inspectConstructorSpan);

function slotAddresses(slotIndex) {
  const recordAddress =
    0x83fd6cc + slotIndex * MODEL_CONSTANTS.offsets.queueStride;
  return {
    slotIndex,
    recordAddress: hex(recordAddress),
    wireAddress: hex(recordAddress + 4),
    queueRoot: hex(0x83fd6c0),
  };
}

function modelServerConstructor(
  spec,
  { slotIndex = 0, route = 0x00112233, source, timecode = 0x1234 },
) {
  if (!Buffer.isBuffer(source) || source.length !== spec.wireBytes) {
    throw new Error(`${spec.name} fixture must supply exactly ${spec.wireBytes} source bytes`);
  }
  const wire = Buffer.from(source);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(spec.declaredLength, 2);
  wire.writeUInt16LE(spec.opcode, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  return {
    name: spec.name,
    slot: slotAddresses(slotIndex),
    route: hex(route),
    magic: hex(0xb38c, 4),
    declaredLength: spec.declaredLength,
    declaredPlusFour: spec.declaredLength + 4,
    wireBytes: spec.wireBytes,
    opcode: hex(spec.opcode, 4),
    timecode: hex(timecode & 0xffff, 4),
    headerHex: wire.subarray(0, 8).toString('hex'),
    wireHex: wire.toString('hex'),
    payloadHex: wire.subarray(8).toString('hex'),
  };
}

function padAscii128(text, seed = 0) {
  const result = Buffer.alloc(128, seed);
  Buffer.from(text, 'ascii').copy(result, 0, 0, 128);
  return result;
}

function modelSendChangeShortcutList({
  lookupSucceeded,
  objectId = 0x1122,
  fields = [0x3344, 0x5566, 0x7788],
  text = null,
  seed = 0x00,
}) {
  if (!lookupSucceeded) {
    return {
      sent: false,
      source: null,
      uninitializedPayloadRanges: [],
      trace: ['lookup-null:return'],
    };
  }
  const source = Buffer.alloc(0x90, seed);
  source.writeUInt16LE(objectId, 8);
  source.writeUInt16LE(fields[0], 10);
  source.writeUInt16LE(fields[1], 12);
  source.writeUInt16LE(fields[2], 14);
  if (text !== null) padAscii128(text).copy(source, 16);
  return {
    sent: true,
    source,
    sourceHex: source.toString('hex'),
    uninitializedPayloadRanges:
      text === null ? [{ sourceOffset: 16, wireOffset: 16, bytes: 128, note: 'text pointer null; producer does not clear source buffer' }] : [],
    trace: [
      'lookup-ok',
      'write-u16:+8/+10/+12/+14',
      text === null ? 'text-null:leave+16..143' : 'copy128:+16',
      'call:0x0807351c',
    ],
  };
}

function modelSendChangeShortcutListItem({
  lookupSucceeded,
  objectId = 0x0201,
  fieldA = 0x0003,
  fieldB = 0x0004,
  fieldC = 0x0005,
  fieldD = 0x00000006,
  byteE = 0x07,
  byteF = 0x08,
  seed = 0x00,
}) {
  if (!lookupSucceeded) {
    return {
      sent: false,
      source: null,
      uninitializedPayloadRanges: [],
      trace: ['lookup-null:return'],
    };
  }
  const source = Buffer.alloc(0x18, seed);
  source.writeUInt16LE(objectId & 0xffff, 8);
  source.writeUInt16LE(fieldA & 0xffff, 10);
  source.writeUInt16LE(fieldB & 0xffff, 12);
  source.writeUInt16LE(fieldC & 0xffff, 14);
  source.writeUInt32LE(fieldD >>> 0, 16);
  source.writeUInt8(byteE & 0xff, 20);
  source.writeUInt8(byteF & 0xff, 21);
  return {
    sent: true,
    source,
    sourceHex: source.toString('hex'),
    uninitializedPayloadRanges: [
      { sourceOffset: 22, wireOffset: 22, payloadOffset: 14, bytes: 2, note: 'alignment bytes producer-unwritten' },
    ],
    trace: [
      'lookup-ok',
      'write:+8..+21',
      'leave:+22..+23',
      'call:0x080735ac',
    ],
  };
}

function createShortcutTableFixture() {
  const entries = Array.from({ length: 100 }, () => ({
    id: 0,
    objectField: 0,
    secondDword: 0,
    byteA: 0,
    byteB: 0,
    text: '',
  }));
  entries[1] = {
    id: 0x0101,
    objectField: 0x11111111,
    secondDword: 0x22222222,
    byteA: 0x41,
    byteB: 0x42,
    text: 'ENTRY-ONE',
  };
  entries[99] = {
    id: 0x0102,
    objectField: 0x33333333,
    secondDword: 0x44444444,
    byteA: 0x43,
    byteB: 0x44,
    text: 'ENTRY-NINETY-NINE',
  };
  return entries;
}

function modelSendPlayerShortcut(entries) {
  const beginPacket = Buffer.alloc(10, 0);
  const sentFrames = [];
  for (let index = 0; index <= 0x63; index += 1) {
    const entry = entries[index];
    if (entry.id === 0) continue;
    const packet = Buffer.alloc(0x94, 0);
    packet.writeUInt16LE(index, 10);
    packet.writeUInt16LE(entry.id, 12);
    packet.writeUInt32LE(entry.objectField >>> 0, 16);
    padAscii128(entry.text).copy(packet, 20);
    sentFrames.push({
      index,
      packet,
      packetHex: packet.toString('hex'),
      wireBuilder: '0x08078718',
    });
  }
  return {
    beginPacketHex: beginPacket.toString('hex'),
    beginBuilder: '0x08078838',
    loopMin: 0,
    loopMax: 99,
    packetZeroBytes: 0x94,
    sentFrames,
    sentIndices: sentFrames.map((entry) => entry.index),
    trace: ['memset10:begin', 'call:DoBeginShortcut', 'loop:0..99', 'memset0x94:each-nonzero', 'call:DoPlayerShortcut'],
  };
}

function modelSendPlayerShortcut97(entries) {
  const beginPacket = Buffer.alloc(10, 0);
  const sentFrames = [];
  for (let index = 0; index <= 0x63; index += 1) {
    const entry = entries[index];
    if (entry.id === 0) continue;
    const packet = Buffer.alloc(0x9c, 0);
    packet.writeUInt16LE(index, 10);
    packet.writeUInt16LE(entry.id, 12);
    packet.writeUInt32LE(entry.objectField >>> 0, 16);
    packet.writeUInt32LE(entry.secondDword >>> 0, 20);
    packet.writeUInt8(entry.byteA & 0xff, 24);
    packet.writeUInt8(entry.byteB & 0xff, 25);
    padAscii128(entry.text).copy(packet, 26);
    sentFrames.push({
      index,
      packet,
      packetHex: packet.toString('hex'),
      wireBuilder: '0x080787a8',
    });
  }
  return {
    beginPacketHex: beginPacket.toString('hex'),
    beginBuilder: '0x08078838',
    loopMin: 0,
    loopMax: 99,
    packetZeroBytes: 0x9c,
    sentFrames,
    sentIndices: sentFrames.map((entry) => entry.index),
    trace: ['memset10:begin', 'call:DoBeginShortcut', 'loop:0..99', 'memset0x9c:each-nonzero', 'call:DoPlayerShortcut97'],
  };
}

const wndprocModelFixtures = {
  mouseFlagsAll: modelMouseFlagConversion({
    rawFlags: 0x1f,
    uiCheckKey: true,
    windowsKeys: [0x5b],
  }),
  mouseFlagsRawOnly: modelMouseFlagConversion({ rawFlags: 0x1f }),
  mouseFlagsNone: modelMouseFlagConversion({}),
  buttonMap: { ...MODEL_CONSTANTS.mouseButtonMap },
  buttonSet: modelMouseButtonState({ button: 2, operation: 'set' }),
  buttonClear: modelMouseButtonState({
    button: 2,
    operation: 'clear',
    table: [0, 1, 0],
  }),
  buttonOutOfRange: modelMouseButtonState({ button: 4, operation: 'set' }),
  routes: Object.fromEntries(
    ['mouse-move', 'mouse-down', 'mouse-up', 'mouse-wheel', 'mouse-dblclick'].map(
      (message) => [message, modelWndprocMouseRoute(message)],
    ),
  ),
};

const mouseModelFixtures = {
  threshold: Object.fromEntries(
    [
      ['dx10_dy0', 100 + 10, 100, 100, 100, 0x10],
      ['dx11_dy0', 111, 100, 100, 100, 0x10],
      ['dxM20_dy0', 80, 100, 100, 100, 0x10],
      ['dx0_dy10', 100, 110, 100, 100, 0x20],
      ['dx0_dyM11', 100, 89, 100, 100, 0x20],
      ['dx0_dy11', 100, 111, 100, 100, 0x20],
    ].map(([name, currentX, currentY, pressX, pressY, flags]) => [
      name,
      modelMouseMove({ currentX, currentY, pressX, pressY, flags }),
    ]),
  ),
  leftWithoutShift: modelMouseMove({
    currentX: 111,
    currentY: 100,
    pressX: 100,
    pressY: 100,
    flags: 0x10,
  }),
  leftWithShift: modelMouseMove({
    currentX: 111,
    currentY: 100,
    pressX: 100,
    pressY: 100,
    flags: 0x18,
  }),
  down: {
    rmb: modelMouseButtonDispatch({ event: 'mouse-down', button: 3 }),
    lmbHit: modelMouseButtonDispatch({
      event: 'mouse-down',
      button: 1,
      hitCount: 1,
      hitTargetId: 0x1234,
    }),
    lmbNoHit: modelMouseButtonDispatch({
      event: 'mouse-down',
      button: 1,
      hitCount: 0,
    }),
    shiftLmbNoHit: modelMouseButtonDispatch({
      event: 'mouse-down',
      button: 1,
      flags: 0x08,
      hitCount: 0,
    }),
    overlay: modelMouseButtonDispatch({
      event: 'mouse-down',
      button: 3,
      overlayBlocked: true,
    }),
  },
  up: {
    rmb: modelMouseButtonDispatch({ event: 'mouse-up', button: 3 }),
    lmb: modelMouseButtonDispatch({ event: 'mouse-up', button: 1 }),
    shiftLmbNoHit: modelMouseButtonDispatch({
      event: 'mouse-up',
      button: 1,
      flags: 0x08,
      hitCount: 0,
    }),
  },
  dbl: {
    rmb: modelMouseButtonDispatch({ event: 'mouse-dblclick', button: 3, hitCount: 1 }),
    lmbNoHit: modelMouseButtonDispatch({ event: 'mouse-dblclick', button: 1, hitCount: 0 }),
    shiftLmbNoHit: modelMouseButtonDispatch({
      event: 'mouse-dblclick',
      button: 1,
      flags: 0x08,
      hitCount: 0,
    }),
    subtype1: modelMouseButtonDispatch({
      event: 'mouse-dblclick',
      button: 1,
      hitCount: 1,
      hitTargetId: 0x55,
      doubleSubtype: 1,
    }),
    subtype2: modelMouseButtonDispatch({
      event: 'mouse-dblclick',
      button: 1,
      hitCount: 1,
      doubleSubtype: 2,
    }),
    subtype4: modelMouseButtonDispatch({
      event: 'mouse-dblclick',
      button: 1,
      hitCount: 1,
      doubleSubtype: 4,
    }),
    subtype3: modelMouseButtonDispatch({
      event: 'mouse-dblclick',
      button: 1,
      hitCount: 1,
      doubleSubtype: 3,
    }),
  },
  wheel: {
    negative: modelMouseWheel({ delta: -1, initialMask: 0 }),
    zero: modelMouseWheel({ delta: 0, initialMask: 0 }),
    positive: modelMouseWheel({ delta: 1, initialMask: 0x40 }),
    overlay: modelMouseWheel({ delta: -1, initialMask: 0x40, overlayBlocked: true }),
  },
  panel: Object.fromEntries(
    [0, 1, 6, 7, 11, 12, 17, 18, 19].map((caseIndex) => [
      `case${caseIndex}`,
      modelPanelDispatch(caseIndex),
    ]),
  ),
  rmbDown: {
    ground: modelRmbDownTarget({
      targetId: 0,
      selfId: 1,
      managerWithD8: true,
      category: 0,
    }),
    selfPanel: modelRmbDownTarget({
      targetId: 1,
      selfId: 1,
      managerWithD8: true,
      targetFlagWord: 0x200,
      category: 0,
      panelPresent: true,
    }),
    otherPanel: modelRmbDownTarget({
      targetId: 0x22,
      selfId: 1,
      managerWithD8: true,
      targetFlagWord: 0x10,
      category: 2,
      panelPresent: true,
    }),
    flaggedAbort: modelRmbDownTarget({
      targetId: 0x22,
      selfId: 1,
      managerWithD8: true,
      targetFlagWord: 0x200,
      category: 2,
      panelPresent: true,
    }),
    noManager: modelRmbDownTarget({
      targetId: 0x22,
      selfId: 1,
      managerWithD8: false,
      category: 2,
    }),
  },
  rmbUp: Object.fromEntries(
    [1, 2, 4, 8, 16, 0x200, 0x400, 0x800, 0x1000, 0x2000, 0x1234].map((targetType) => [
      `type_${targetType.toString(16)}`,
      modelRmbUpUiTarget({ targetType, uiManagerPresent: true }),
    ]),
  ),
};

addEqual(
  'model.input',
  'wndproc.mouse_flag_conversion',
  'all seven mouse flag sources map exactly to 0x01/0x02/0x04/0x08/0x10/0x20/0x40',
  {
    all: wndprocModelFixtures.mouseFlagsAll.flags,
    rawOnly: wndprocModelFixtures.mouseFlagsRawOnly.flags,
    none: wndprocModelFixtures.mouseFlagsNone.flags,
    trace: wndprocModelFixtures.mouseFlagsAll.trace,
  },
  {
    all: 0x7f,
    rawOnly: 0x79,
    none: 0,
    trace: [
      'raw:0x08->0x01',
      'ui-check:0x12->0x02',
      'windows-key:0x5b|0x5c->0x04',
      'raw:0x04->0x08',
      'raw:0x01->0x10',
      'raw:0x02->0x20',
      'raw:0x10->0x40',
    ],
  },
);
addEqual(
  'model.input',
  'wndproc.button_map_and_state',
  'mouse buttons map 1/2/3 to left/middle/right and state writers set/clear byte [table+button-1]',
  {
    map: wndprocModelFixtures.buttonMap,
    set: wndprocModelFixtures.buttonSet.after,
    clear: wndprocModelFixtures.buttonClear.after,
    oob: wndprocModelFixtures.buttonOutOfRange.uncheckedOutOfRangeWrite,
  },
  {
    map: { 1: 'left', 2: 'middle', 3: 'right' },
    set: [0, 1, 0],
    clear: [0, 0, 0],
    oob: true,
  },
);
addEqual(
  'model.input',
  'wndproc.mouse_vtable_routes',
  'WNDPROC mouse messages route through exact vtable slots +0x14/+0x18/+0x1c/+0x20/+0x24',
  wndprocModelFixtures.routes,
  {
    'mouse-move': { vtableSlot: 0x1c, handler: '0x00478c30' },
    'mouse-down': { vtableSlot: 0x14, handler: '0x0047a440' },
    'mouse-up': { vtableSlot: 0x18, handler: '0x0047a750' },
    'mouse-wheel': { vtableSlot: 0x20, handler: '0x0047acd0' },
    'mouse-dblclick': { vtableSlot: 0x24, handler: '0x0047aa10' },
  },
);
addEqual(
  'model.mouse',
  'mouse_move.threshold_and_state_flags',
  'mouse move stores flags, derives right-drag and left-without-Shift states, and uses signed dx>10 or abs(dy)>10',
  {
    threshold: Object.fromEntries(
      Object.entries(mouseModelFixtures.threshold).map(([name, value]) => [
        name,
        value.thresholdExceeded,
      ]),
    ),
    leftWithoutShift: {
      flags: mouseModelFixtures.leftWithoutShift.flagsStoredAt33c,
      left: mouseModelFixtures.leftWithoutShift.leftHeldWithoutShift,
      right: mouseModelFixtures.leftWithoutShift.rightHeldForDrag,
    },
    leftWithShift: mouseModelFixtures.leftWithShift.leftHeldWithoutShift,
  },
  {
    threshold: {
      dx10_dy0: false,
      dx11_dy0: true,
      dxM20_dy0: false,
      dx0_dy10: false,
      dx0_dyM11: true,
      dx0_dy11: true,
    },
    leftWithoutShift: { flags: 0x10, left: true, right: false },
    leftWithShift: false,
  },
);
addEqual(
  'model.mouse',
  'mouse_down_up_dbl_dispatch',
  'mouse down/up/double-click routes preserve RMB helpers, Shift no-hit suppression, blank-ground fallback and subtype actions',
  {
    down: mouseModelFixtures.down,
    up: mouseModelFixtures.up,
    dbl: mouseModelFixtures.dbl,
  },
  {
    down: {
      rmb: { event: 'mouse-down', button: 3, action: 'rmb-down-helper', handler: '0x00479860' },
      lmbHit: {
        event: 'mouse-down',
        button: 1,
        action: 'target-action',
        actionId: 0x2037,
        targetId: 0x1234,
      },
      lmbNoHit: {
        event: 'mouse-down',
        button: 1,
        action: 'blank-ground-interaction',
        handler: '0x0047a0e0',
      },
      shiftLmbNoHit: {
        event: 'mouse-down',
        button: 1,
        action: 'shift-lmb-no-hit-return',
        result: false,
      },
      overlay: { event: 'mouse-down', button: 3, action: 'overlay-blocked' },
    },
    up: {
      rmb: { event: 'mouse-up', button: 3, action: 'rmb-up-helper', handler: '0x00479fb0' },
      lmb: { event: 'mouse-up', button: 1, action: 'lmb-up-helper', handler: '0x00479bb0' },
      shiftLmbNoHit: {
        event: 'mouse-up',
        button: 1,
        action: 'target-action',
        actionId: 0x2037,
        targetId: 0,
        reason: 'shift-lmb-no-hit-zero-target',
      },
    },
    dbl: {
      rmb: { event: 'mouse-dblclick', button: 3, action: 'rmb-return-false', result: false },
      lmbNoHit: {
        event: 'mouse-dblclick',
        button: 1,
        action: 'blank-ground-interaction',
        handler: '0x0047a0e0',
      },
      shiftLmbNoHit: {
        event: 'mouse-dblclick',
        button: 1,
        action: 'shift-no-blank-return',
      },
      subtype1: {
        event: 'mouse-dblclick',
        button: 1,
        action: 'target-action',
        actionId: 0x2037,
        targetId: 0x55,
      },
      subtype2: {
        event: 'mouse-dblclick',
        button: 1,
        action: 'call-00450750',
        subtype: 2,
      },
      subtype4: {
        event: 'mouse-dblclick',
        button: 1,
        action: 'call-00450750',
        subtype: 4,
      },
      subtype3: {
        event: 'mouse-dblclick',
        button: 1,
        action: 'call-00452a40',
        subtype: 3,
      },
    },
  },
);
addEqual(
  'model.mouse',
  'mouse_wheel.overlay_and_masks',
  'wheel negative delta sets 0x40/event 0x4008, nonnegative sets 0x80/event 0x4009, always returns zero and skips when overlay blocks',
  mouseModelFixtures.wheel,
  {
    negative: {
      storedMask: 0x40,
      event: 0x4008,
      args: [0x1000, 1, 0, 0, 0],
      returnValue: 0,
      trace: ['delta<0', 'mask|0x40', 'event:0x4008'],
    },
    zero: {
      storedMask: 0x80,
      event: 0x4009,
      args: [0x1000, 1, 0, 0, 0],
      returnValue: 0,
      trace: ['delta>=0', 'mask|0x80', 'event:0x4009'],
    },
    positive: {
      storedMask: 0xc0,
      event: 0x4009,
      args: [0x1000, 1, 0, 0, 0],
      returnValue: 0,
      trace: ['delta>=0', 'mask|0x80', 'event:0x4009'],
    },
    overlay: {
      storedMask: 0x40,
      event: null,
      args: null,
      returnValue: 0,
      trace: ['overlay-blocked'],
    },
  },
);
addEqual(
  'model.mouse',
  'panel_dispatch.cases_and_shared_tail',
  'panel cases 0..11 and 18 select child pointers +0x48..+0x78; cases 12..17 skip child dispatch but still enter shared tail 0x519c7c',
  mouseModelFixtures.panel,
  {
    case0: {
      caseIndex: 0,
      perCaseChildDispatch: true,
      childOffset: '0x48',
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'per-case-widget-handler',
    },
    case1: {
      caseIndex: 1,
      perCaseChildDispatch: true,
      childOffset: '0x4c',
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'per-case-widget-handler',
    },
    case6: {
      caseIndex: 6,
      perCaseChildDispatch: true,
      childOffset: '0x60',
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'per-case-widget-handler',
    },
    case7: {
      caseIndex: 7,
      perCaseChildDispatch: true,
      childOffset: '0x64',
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'direct-child-common-helper',
    },
    case11: {
      caseIndex: 11,
      perCaseChildDispatch: true,
      childOffset: '0x74',
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'direct-child-common-helper',
    },
    case12: {
      caseIndex: 12,
      perCaseChildDispatch: false,
      childOffset: null,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'shared-tail-without-child-dispatch',
    },
    case17: {
      caseIndex: 17,
      perCaseChildDispatch: false,
      childOffset: null,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'shared-tail-without-child-dispatch',
    },
    case18: {
      caseIndex: 18,
      perCaseChildDispatch: true,
      childOffset: '0x78',
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'direct-child-common-helper',
    },
    case19: {
      caseIndex: 19,
      perCaseChildDispatch: false,
      childOffset: null,
      entersSharedTail: true,
      sharedTailAddress: '0x00519c7c',
      outcome: 'out-of-range-shared-tail',
    },
  },
);
addEqual(
  'model.mouse',
  'rmb_down_and_rmb_up_target_paths',
  'RMB down classifies ground/self/category targets and 0x200 flag, while RMB up maps 0x200..0x2000 and type 1..16 through the exact class table',
  {
    down: mouseModelFixtures.rmbDown,
    up: Object.fromEntries(
      Object.entries(mouseModelFixtures.rmbUp).map(([name, value]) => [
        name,
        { className: value.className, target: value.target, helper: value.helper },
      ]),
    ),
  },
  {
    down: {
      ground: {
        targetId: 0,
        path: 'ground-right-drag',
        rightDragStateField: '0x320',
        cursorFlagField: '0x375',
      },
      selfPanel: {
        targetId: 1,
        path: 'panel-dispatch',
        panelHandler: '0x00519ab0',
        selfPath: true,
        category: 0,
      },
      otherPanel: {
        targetId: 0x22,
        path: 'panel-dispatch',
        panelHandler: '0x00519ab0',
        selfPath: false,
        category: 2,
      },
      flaggedAbort: {
        targetId: 0x22,
        path: 'abort-target-flag-0x200',
        flagged: true,
      },
      noManager: { targetId: 0x22, path: 'fallthrough-without-manager' },
    },
    up: {
      type_1: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_2: { className: 2, target: '0x0047a0af', helper: 'shared-return-true' },
      type_4: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_8: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_10: { className: 1, target: '0x0047a048', helper: 'special-player-flag-check' },
      type_200: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_400: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_800: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_1000: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_2000: { className: 0, target: '0x0047a084', helper: 'call-005014d0' },
      type_1234: { className: 2, target: '0x0047a0af', helper: 'shared-return-true' },
    },
  },
);

const hotbarModelFixtures = {
  layout: modelHotbarLayout(),
  digit: {
    shiftPage5: modelDigitHotbar({
      flags: 0x08,
      digitIndex: 5,
      managerPresent: true,
      hudPresent: true,
      currentPage: 2,
      wrapEnabled: true,
    }),
    shiftSamePage: modelDigitHotbar({
      flags: 0x08,
      digitIndex: 5,
      managerPresent: true,
      hudPresent: true,
      currentPage: 5,
      wrapEnabled: true,
    }),
    shiftMissingUi: modelDigitHotbar({
      flags: 0x08,
      digitIndex: 5,
      managerPresent: false,
      hudPresent: false,
      currentPage: 2,
      wrapEnabled: true,
    }),
    ctrlWrap3: modelDigitHotbar({
      flags: 0x02,
      digitIndex: 7,
      managerPresent: true,
      hudPresent: true,
      currentPage: 3,
      wrapEnabled: true,
    }),
    ctrlNoWrap9: modelDigitHotbar({
      flags: 0x02,
      digitIndex: 1,
      managerPresent: true,
      hudPresent: true,
      currentPage: 9,
      wrapEnabled: false,
    }),
    ctrlWrap9: modelDigitHotbar({
      flags: 0x02,
      digitIndex: 1,
      managerPresent: true,
      hudPresent: true,
      currentPage: 9,
      wrapEnabled: true,
    }),
    ctrlMissingUi: modelDigitHotbar({
      flags: 0x02,
      digitIndex: 4,
      managerPresent: true,
      hudPresent: false,
      currentPage: 7,
      wrapEnabled: true,
    }),
    plainCurrent6: modelDigitHotbar({
      flags: 0,
      digitIndex: 4,
      managerPresent: true,
      hudPresent: true,
      currentPage: 6,
      wrapEnabled: false,
    }),
    plainMissingUi: modelDigitHotbar({
      flags: 0,
      digitIndex: 8,
      managerPresent: false,
      hudPresent: false,
      currentPage: 6,
      wrapEnabled: true,
    }),
  },
  setter: {
    outOfRangeNegative: modelDirectPageSetter({ page: -1, currentPage: 3 }),
    outOfRangeTen: modelDirectPageSetter({ page: 10, currentPage: 3 }),
    same: modelDirectPageSetter({ page: 3, currentPage: 3 }),
    changed: modelDirectPageSetter({ page: 9, currentPage: 3 }),
  },
  pages: {
    up0: modelPageWrapper({ direction: 'up', page: 0, wrapEnabled: false, flipFlag: 0 }),
    up9: modelPageWrapper({ direction: 'up', page: 9, wrapEnabled: false, flipFlag: 0 }),
    upBlockedWrap: modelPageWrapper({ direction: 'up', page: 2, wrapEnabled: true, flipFlag: 0 }),
    upBlockedFlip: modelPageWrapper({ direction: 'up', page: 2, wrapEnabled: false, flipFlag: 1 }),
    down0: modelPageWrapper({ direction: 'down', page: 0, wrapEnabled: false, flipFlag: 1 }),
    downBlockedFlip: modelPageWrapper({ direction: 'down', page: 2, wrapEnabled: false, flipFlag: 0 }),
    downBlockedWrap: modelPageWrapper({ direction: 'down', page: 2, wrapEnabled: true, flipFlag: 1 }),
  },
  refresh: {
    page3NoWrap: modelRefreshSlots({ page: 3, wrapEnabled: false }),
    page3Wrap: modelRefreshSlots({ page: 3, wrapEnabled: true }),
    page9Wrap: modelRefreshSlots({ page: 9, wrapEnabled: true }),
  },
};

addEqual(
  'model.hotbar',
  'hotbar.layout_slots_and_arrays',
  'hotbar exposes 100 active slots, provisions 101 array entries, and uses exact kind/data/gathering/string/ready offsets and 1290-byte page stride',
  hotbarModelFixtures.layout,
  {
    activeSlotCount: 100,
    provisionedSlotCount: 101,
    kindArrayBytesPerEntry: 2,
    dataArrayBytesPerEntry: 4,
    gatheringStride: 8,
    stringStride: 129,
    pageStringStride: 1290,
    resetClearBytes: { kindArray: 202, dataArray: 404 },
    samples: [
      {
        slotIndex: 0,
        activeRange: true,
        provisionedRange: true,
        page: 0,
        slotInPage: 0,
        kindAddress: '0x000063e8',
        dataAddress: '0x000064b4',
        gatheringAddress: '0x00006648',
        stringAddress: '0x00006970',
        readyAddress: '0x000069f0',
      },
      {
        slotIndex: 9,
        activeRange: true,
        provisionedRange: true,
        page: 0,
        slotInPage: 9,
        kindAddress: '0x000063fa',
        dataAddress: '0x000064d8',
        gatheringAddress: '0x00006690',
        stringAddress: '0x00006df9',
        readyAddress: '0x00006e79',
      },
      {
        slotIndex: 10,
        activeRange: true,
        provisionedRange: true,
        page: 1,
        slotInPage: 0,
        kindAddress: '0x000063fc',
        dataAddress: '0x000064dc',
        gatheringAddress: '0x00006698',
        stringAddress: '0x00006e7a',
        readyAddress: '0x00006efa',
      },
      {
        slotIndex: 99,
        activeRange: true,
        provisionedRange: true,
        page: 9,
        slotInPage: 9,
        kindAddress: '0x000064ae',
        dataAddress: '0x00006640',
        gatheringAddress: '0x00006960',
        stringAddress: '0x00009b53',
        readyAddress: '0x00009bd3',
      },
      {
        slotIndex: 100,
        activeRange: false,
        provisionedRange: true,
        page: 10,
        slotInPage: 0,
        kindAddress: '0x000064b0',
        dataAddress: '0x00006644',
        gatheringAddress: '0x00006968',
        stringAddress: '0x00009bd4',
        readyAddress: '0x00009c54',
      },
    ],
  },
);
addEqual(
  'model.hotbar',
  'hotbar.digit_modifier_and_wrap_matrix',
  'digit handler preserves Shift page setter, Ctrl wrap/no-wrap behavior, unmodified current page, null fallback and page*10+digit slot calculation',
  hotbarModelFixtures.digit,
  {
    shiftPage5: {
      outcome: 'shift-page-set',
      page: 5,
      slot: null,
      setter: {
        accepted: true,
        changed: true,
        page: 5,
        event: 'ui-page-change',
        wrapDisplayHandled: true,
      },
      trace: ['modifier:shift', 'direct-page-setter:5'],
    },
    shiftSamePage: {
      outcome: 'shift-page-set',
      page: 5,
      slot: null,
      setter: { accepted: true, changed: false, page: 5, event: null },
      trace: ['modifier:shift', 'direct-page-setter:5'],
    },
    shiftMissingUi: {
      outcome: 'shift-noop',
      page: 2,
      slot: null,
      setter: null,
      trace: ['modifier:shift', 'missing-manager-or-hud:return'],
    },
    ctrlWrap3: {
      outcome: 'activate-slot',
      page: 4,
      slot: 47,
      setter: null,
      trace: ['modifier:ctrl', 'wrap:current+1', 'slot:4*10+7=47', 'call:0x004886c0'],
    },
    ctrlNoWrap9: {
      outcome: 'activate-slot',
      page: 9,
      slot: 91,
      setter: null,
      trace: ['modifier:ctrl', 'wrap-disabled:keep-current', 'slot:9*10+1=91', 'call:0x004886c0'],
    },
    ctrlWrap9: {
      outcome: 'activate-slot',
      page: 0,
      slot: 1,
      setter: null,
      trace: ['modifier:ctrl', 'wrap:current+1>=10->0', 'slot:0*10+1=1', 'call:0x004886c0'],
    },
    ctrlMissingUi: {
      outcome: 'activate-slot',
      page: 0,
      slot: 4,
      setter: null,
      trace: ['modifier:ctrl', 'missing-manager-or-hud:page0', 'slot:0*10+4=4', 'call:0x004886c0'],
    },
    plainCurrent6: {
      outcome: 'activate-slot',
      page: 6,
      slot: 64,
      setter: null,
      trace: ['modifier:none', 'read-current-page', 'slot:6*10+4=64', 'call:0x004886c0'],
    },
    plainMissingUi: {
      outcome: 'activate-slot',
      page: 0,
      slot: 8,
      setter: null,
      trace: ['modifier:none', 'missing-manager-or-hud:page0', 'slot:0*10+8=8', 'call:0x004886c0'],
    },
  },
);
addEqual(
  'model.hotbar',
  'hotbar.page_setter_and_wrappers',
  'direct setter rejects out-of-range pages/ignores same page, while PageUp/PageDown obey wrap and flip gates and modulo boundaries',
  {
    setter: hotbarModelFixtures.setter,
    pages: hotbarModelFixtures.pages,
  },
  {
    setter: {
      outOfRangeNegative: {
        accepted: false,
        changed: false,
        page: 3,
        event: null,
        rejectedOutOfRange: true,
      },
      outOfRangeTen: {
        accepted: false,
        changed: false,
        page: 3,
        event: null,
        rejectedOutOfRange: true,
      },
      same: { accepted: true, changed: false, page: 3, event: null },
      changed: {
        accepted: true,
        changed: true,
        page: 9,
        event: 'ui-page-change',
        wrapDisplayHandled: true,
      },
    },
    pages: {
      up0: {
        changed: true,
        page: 1,
        flipFlag: 1,
        uiEventFlag69: 1,
        uiVtableCall: '0x64',
        refreshCalled: true,
        trace: ['up', 'flip:0->1', 'page:0->1', 'refresh'],
      },
      up9: {
        changed: true,
        page: 0,
        flipFlag: 1,
        uiEventFlag69: 1,
        uiVtableCall: '0x64',
        refreshCalled: true,
        trace: ['up', 'flip:0->1', 'page:9->0', 'refresh'],
      },
      upBlockedWrap: {
        changed: false,
        page: 2,
        flipFlag: 0,
        refreshCalled: false,
        trace: ['wrap-enabled:return'],
      },
      upBlockedFlip: {
        changed: false,
        page: 2,
        flipFlag: 1,
        refreshCalled: false,
        trace: ['up:flip-nonzero:return'],
      },
      down0: {
        changed: true,
        page: 9,
        flipFlag: 0,
        uiEventFlag69: 1,
        uiVtableCall: '0x64',
        refreshCalled: true,
        trace: ['down', 'flip:1->0', 'page:0->9', 'refresh'],
      },
      downBlockedFlip: {
        changed: false,
        page: 2,
        flipFlag: 0,
        refreshCalled: false,
        trace: ['down:flip-zero:return'],
      },
      downBlockedWrap: {
        changed: false,
        page: 2,
        flipFlag: 1,
        refreshCalled: false,
        trace: ['wrap-enabled:return'],
      },
    },
  },
);
addEqual(
  'model.hotbar',
  'hotbar.refresh_ranges',
  'slot refresh scans current page (10 slots) and, when wrap is enabled, next page modulo 10 (another 10 slots)',
  hotbarModelFixtures.refresh,
  {
    page3NoWrap: {
      page: 3,
      wrapEnabled: false,
      pages: [3],
      slots: [30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
      slotCount: 10,
      firstStringAddress: '0x0000788e',
      secondPageStringAddress: null,
      trace: ['page:3', 'refresh-10-per-page'],
    },
    page3Wrap: {
      page: 3,
      wrapEnabled: true,
      pages: [3, 4],
      slots: [30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49],
      slotCount: 20,
      firstStringAddress: '0x0000788e',
      secondPageStringAddress: '0x00007d98',
      trace: ['page:3', 'next:4', 'refresh-10-per-page'],
    },
    page9Wrap: {
      page: 9,
      wrapEnabled: true,
      pages: [9, 0],
      slots: [90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      slotCount: 20,
      firstStringAddress: '0x000096ca',
      secondPageStringAddress: '0x00006970',
      trace: ['page:9', 'next:0', 'refresh-10-per-page'],
    },
  },
);

const slotResetModel = modelIncomingSlotHandler({ opcode: 0x00a5 });
const slot004eStringModel = modelIncomingSlotHandler({
  opcode: 0x004e,
  slotIndex: 3,
  kind: 0xffff,
  rawData: 0xdeadbeef,
  text: 'SKILL-A',
  stringComputedLength: 7,
});
const slot004eRawModel = modelIncomingSlotHandler({
  opcode: 0x004e,
  slotIndex: 4,
  kind: 0x004e,
  rawData: 0x12345678,
});
const slot008dStringModel = modelIncomingSlotHandler({
  opcode: 0x008d,
  slotIndex: 5,
  kind: 0xffff,
  text: 'TEXT-008D',
  stringComputedLength: 9,
});
const slot008dZeroModel = modelIncomingSlotHandler({
  opcode: 0x008d,
  slotIndex: 6,
  kind: 0,
  rawData: 0xabcdef01,
});
const slot008dMappedModel = modelIncomingSlotHandler({
  opcode: 0x008d,
  slotIndex: 7,
  kind: 0x004e,
  rawData: 0x2222,
  mappedKindValue: 0x9001,
});
const slot018bMappedModel = modelIncomingSlotHandler({
  opcode: 0x018b,
  slotIndex: 8,
  kind: 0xfffe,
  rawData: 0x1234,
  gatherFirstMap: 0x8000,
  gatherSecondMap: 0x9000,
});
const slot018bThresholdModel = modelIncomingSlotHandler({
  opcode: 0x018b,
  slotIndex: 9,
  kind: 0xfffe,
  rawData: 0xf0000,
  gatherFirstMap: 0x8000,
  gatherSecondMap: 0x9000,
});
const slot018bOtherModel = modelIncomingSlotHandler({
  opcode: 0x018b,
  slotIndex: 10,
  kind: 0x004e,
  rawData: 0xabcdef01,
});
const slot018cStringModel = modelIncomingSlotHandler({
  opcode: 0x018c,
  slotIndex: 11,
  kind: 0xffff,
  text: 'TEXT-018C',
  stringComputedLength: 9,
});
const slot018cGatherModel = modelIncomingSlotHandler({
  opcode: 0x018c,
  slotIndex: 12,
  kind: 0xfffe,
  rawData: 0x1234,
  gatheringPtr: 0x34567890,
  gatheringField4: 0x55,
  gatheringField6: 0x66,
});
const slot018cOtherModel = modelIncomingSlotHandler({
  opcode: 0x018c,
  slotIndex: 13,
  kind: 0x004e,
  rawData: 0x87654321,
});
const slotOobModels = [0x004e, 0x008d, 0x018b, 0x018c].map((opcode) =>
  modelIncomingSlotHandler({
    opcode,
    slotIndex: 101,
    kind: 0xffff,
    rawData: 1,
  }),
);
const slot100Model = modelIncomingSlotHandler({
  opcode: 0x004e,
  slotIndex: 100,
  kind: 0x004e,
  rawData: 0x42,
});
const slotRefreshAbsentModel = modelIncomingSlotHandler({
  opcode: 0x004e,
  slotIndex: 1,
  kind: 0x004e,
  rawData: 0x42,
  managerPresent: true,
  hudPresent: false,
});

const slotModelFixtures = {
  offsets: {
    incomingFieldCandidates: {
      '0x004e': { slot: '+0x0a', kind: '+0x0c', data: '+0x10', text: '+0x14' },
      '0x008d': { slot: '+0x0a', kind: '+0x0e', text: '+0x10' },
      '0x018b': { slot: '+0x0a', kind: '+0x0e', data: '+0x10', gatherBytes: '+0x14/+0x15' },
      '0x018c': { slot: '+0x0a', kind: '+0x0c', data: '+0x10', gatherPtr: '+0x14', text: '+0x1a' },
    },
  },
  reset: {
    kindSummary: [slotResetModel.state.kind.length, slotResetModel.state.kind.every((value) => value === 0)],
    dataSummary: [slotResetModel.state.data.length, slotResetModel.state.data.every((value) => value === 0)],
    refreshCalls: slotResetModel.state.refreshCalls,
    trace: slotResetModel.trace,
  },
  op004eString: slot004eStringModel,
  op004eRaw: slot004eRawModel,
  op008dString: slot008dStringModel,
  op008dZero: slot008dZeroModel,
  op008dMapped: slot008dMappedModel,
  op018bMapped: slot018bMappedModel,
  op018bThreshold: slot018bThresholdModel,
  op018bOther: slot018bOtherModel,
  op018cString: slot018cStringModel,
  op018cGather: slot018cGatherModel,
  op018cOther: slot018cOtherModel,
  slot100: slot100Model,
  oob: slotOobModels.map((entry) => ({
    opcode: entry.opcode,
    slotIndex: entry.slotIndex,
    uncheckedOobWrite: entry.uncheckedOobWrite,
  })),
  refreshAbsent: {
    refreshCalled: slotRefreshAbsentModel.refreshCalled,
    refreshCalls: slotRefreshAbsentModel.state.refreshCalls,
  },
};

addEqual(
  'model.slots',
  'slot_handlers.reset_and_refresh',
  '0x00a5 invokes helper 0x50a320, clears 101 u16 kinds and 101 dwords, then refreshes only when manager/HUD are present',
  {
    reset: slotModelFixtures.reset,
    refreshAbsent: slotModelFixtures.refreshAbsent,
  },
  {
    reset: {
      kindSummary: [101, true],
      dataSummary: [101, true],
      refreshCalls: 1,
      trace: ['call:0x0050a320', 'clear-kind:101*u16', 'clear-data:101*dword', 'call:0x0051fbe0'],
    },
    refreshAbsent: { refreshCalled: false, refreshCalls: 0 },
  },
);
addEqual(
  'model.slots',
  'slot_handlers.string_and_raw_branches',
  '0x004e/0x008d/0x018c string sentinel copies 128 bytes from their exact packet offsets and writes recomputed length; non-string paths preserve opcode-specific behavior',
  {
    op004eString: {
      kind: slot004eStringModel.finalKind,
      data: slot004eStringModel.finalData,
      ready: slot004eStringModel.ready,
      textPrefix: slot004eStringModel.state.stringHex[3].slice(0, 14),
      textSuffix: slot004eStringModel.state.stringHex[3].slice(-4),
    },
    op004eRaw: {
      kind: slot004eRawModel.finalKind,
      data: slot004eRawModel.finalData,
      gatherChanged: !isDeepStrictEqual(
        slot004eRawModel.gatherBefore,
        slot004eRawModel.gatherAfter,
      ),
    },
    op008dString: {
      data: slot008dStringModel.finalData,
      ready: slot008dStringModel.ready,
      gatherAfter: slot008dStringModel.gatherAfter,
      textPrefix: slot008dStringModel.state.stringHex[5].slice(0, 18),
    },
    op008dZero: {
      data: slot008dZeroModel.finalData,
      gatherAfter: slot008dZeroModel.gatherAfter,
      traceIncludesZero: slot008dZeroModel.trace.includes('kind:0'),
    },
    op008dMapped: {
      data: slot008dMappedModel.finalData,
      trace: slot008dMappedModel.trace,
    },
    op018cString: {
      data: slot018cStringModel.finalData,
      ready: slot018cStringModel.ready,
      textPrefix: slot018cStringModel.state.stringHex[11].slice(0, 18),
      trace: slot018cStringModel.trace,
    },
    op018cOther: {
      data: slot018cOtherModel.finalData,
      gatherBefore: slot018cOtherModel.gatherBefore,
      gatherAfter: slot018cOtherModel.gatherAfter,
      trace: slot018cOtherModel.trace,
    },
  },
  {
    op004eString: {
      kind: 0xffff,
      data: 7,
      ready: 0,
      textPrefix: '534b494c4c2d41',
      textSuffix: '0000',
    },
    op004eRaw: {
      kind: 0x004e,
      data: 0x12345678,
      gatherChanged: false,
    },
    op008dString: {
      data: 9,
      ready: 0,
      gatherAfter: { ptr: 0, field4: 0, field6: 0 },
      textPrefix: '544558542d30303844',
    },
    op008dZero: {
      data: 0,
      gatherAfter: { ptr: 0, field4: 0, field6: 0 },
      traceIncludesZero: true,
    },
    op008dMapped: {
      data: 0x9001,
      trace: [
        'write-kind',
        'zero-gathering-fields',
        'kind:non-sentinel',
        'call:0x004face0',
        'write-mapped-data',
        'call:0x0051fbf0',
      ],
    },
    op018cString: {
      data: 9,
      ready: 0,
      textPrefix: '544558542d30313843',
      trace: [
        'write-kind',
        'write-raw-data',
        'kind:ffff',
        'copy128:packet+0x1a',
        'ready:0',
        'call:0x0050a3f0',
        'write-length',
        'call:0x0051fbf0',
      ],
    },
    op018cOther: {
      data: 0x87654321,
      gatherBefore: { ptr: 0x400d, field4: 0x11, field6: 0x22 },
      gatherAfter: { ptr: 0x400d, field4: 0x11, field6: 0x22 },
      trace: [
        'write-kind',
        'write-raw-data',
        'kind:non-sentinel',
        'preserve-raw-data-and-gathering',
        'call:0x0051fbf0',
      ],
    },
  },
);
addEqual(
  'model.slots',
  'slot_handlers.gathering_and_mapping',
  '0x018b/0x018c gathering branches write stride-8 fields, call 0x4fc030 and apply 0x4fa520 only when mapped value is below 0xf0000',
  {
    op018bMapped: {
      finalData: slot018bMappedModel.finalData,
      gather: slot018bMappedModel.gatherAfter,
      trace: slot018bMappedModel.trace,
    },
    op018bThreshold: {
      finalData: slot018bThresholdModel.finalData,
      trace: slot018bThresholdModel.trace,
    },
    op018bOther: {
      finalData: slot018bOtherModel.finalData,
      gather: slot018bOtherModel.gatherAfter,
      trace: slot018bOtherModel.trace,
    },
    op018cGather: {
      finalData: slot018cGatherModel.finalData,
      gather: slot018cGatherModel.gatherAfter,
      trace: slot018cGatherModel.trace,
    },
  },
  {
    op018bMapped: {
      finalData: 0x9000,
      gather: { ptr: 0x6000, field4: 0x33, field6: 0x44 },
      trace: [
        'write-kind',
        'write-gathering-fields',
        'kind:fffe',
        'call:0x004fc030',
        'threshold<0xf0000',
        'call:0x004fa520',
        'write-mapped-data',
        'call:0x0051fbf0',
      ],
    },
    op018bThreshold: {
      finalData: 0xf0000,
      trace: [
        'write-kind',
        'write-gathering-fields',
        'kind:fffe',
        'call:0x004fc030',
        'write-mapped-data',
        'call:0x0051fbf0',
      ],
    },
    op018bOther: {
      finalData: 0,
      gather: { ptr: 0x6000, field4: 0x33, field6: 0x44 },
      trace: [
        'write-kind',
        'write-gathering-fields',
        'kind:non-fffe',
        'write-zero-data',
        'call:0x0051fbf0',
      ],
    },
    op018cGather: {
      finalData: 0x9000,
      gather: { ptr: 0x34567890, field4: 0x55, field6: 0x66 },
      trace: [
        'write-kind',
        'write-raw-data',
        'kind:fffe',
        'write-gathering-fields:packet+0x14/+0x18/+0x19',
        'call:0x004fc030',
        'threshold<0xf0000',
        'call:0x004fa520',
        'write-mapped-data',
        'call:0x0051fbf0',
      ],
    },
  },
);
addEqual(
  'model.slots',
  'slot_handlers.provisioned_and_oob_indexes',
  'slot index 100 remains inside the 101-entry provisioned arrays while index 101 is an unchecked out-of-bounds write for all four incoming handlers',
  {
    slot100: {
      withinProvisionedArray: slot100Model.withinProvisionedArray,
      withinActiveRange: slot100Model.withinActiveRange,
      uncheckedOobWrite: slot100Model.uncheckedOobWrite,
    },
    oob: slotModelFixtures.oob,
  },
  {
    slot100: {
      withinProvisionedArray: true,
      withinActiveRange: false,
      uncheckedOobWrite: false,
    },
    oob: [
      { opcode: '0x004e', slotIndex: 101, uncheckedOobWrite: true },
      { opcode: '0x008d', slotIndex: 101, uncheckedOobWrite: true },
      { opcode: '0x018b', slotIndex: 101, uncheckedOobWrite: true },
      { opcode: '0x018c', slotIndex: 101, uncheckedOobWrite: true },
    ],
  },
);

function makeSkillInput(overrides = {}) {
  return {
    selfSpawnId: 0x0201,
    currentSpawnId: 0x0201,
    blockedMaskWord: 0,
    skillId: 0x004e,
    specialLookupResult: 0x77,
    hudPresent: true,
    skillLookupFound: true,
    targetFlagWord: 0,
    activeManagerPresent: true,
    activeSkillId: 0,
    cooldownManagerPresent: true,
    cooldownResult: 0,
    targetId: 0x1234,
    mode: 0,
    prerequisites: [
      { id: 0, requiredLevel: 0 },
      { id: 0, requiredLevel: 0 },
      { id: 0, requiredLevel: 0 },
      { id: 0, requiredLevel: 0 },
    ],
    learned: [],
    ...overrides,
  };
}

const skillGateInputs = {
  selfMismatch: makeSkillInput({ currentSpawnId: 0x0202 }),
  blockedMask: makeSkillInput({ blockedMaskWord: 0x00043a8f }),
  blockedMaskUnrelatedBit: makeSkillInput({ blockedMaskWord: 0x00000100 }),
  specialFirst: makeSkillInput({ skillId: 0xfde9, specialLookupResult: 0x31 }),
  specialLast: makeSkillInput({ skillId: 0xfffe, specialLookupResult: 0x32 }),
  specialNoHud: makeSkillInput({ skillId: 0xfffd, hudPresent: false }),
  beforeSpecialNormal: makeSkillInput({ skillId: 0xfde8 }),
  afterSpecialNormal: makeSkillInput({ skillId: 0xffff }),
  notFound: makeSkillInput({ skillLookupFound: false }),
  targetBlocked: makeSkillInput({ targetFlagWord: 0x8000, activeSkillId: 0x0099 }),
  activeSame: makeSkillInput({ activeSkillId: 0x004e }),
  activeDifferent: makeSkillInput({ activeSkillId: 0x0099 }),
  cooldownSilent: makeSkillInput({ cooldownResult: 2 }),
  cooldownPass: makeSkillInput({ cooldownResult: 1 }),
  targetlessMode4: makeSkillInput({ targetId: 0, mode: 4 }),
  targetlessMode5: makeSkillInput({ targetId: 0, mode: 5 }),
  targetlessMode3: makeSkillInput({ targetId: 0, mode: 3 }),
  targetedMode4: makeSkillInput({ targetId: 0x1234, mode: 4 }),
  prereqAbsent: makeSkillInput({
    prerequisites: [{ id: 0x77, requiredLevel: 4 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }],
    learned: [{ id: 0x10, level: 10 }],
  }),
  prereqLow: makeSkillInput({
    prerequisites: [{ id: 0x77, requiredLevel: 5 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }],
    learned: [{ id: 0x77, level: 4 }],
  }),
  prereqBoundaryEqual: makeSkillInput({
    prerequisites: [{ id: 0x77, requiredLevel: 5 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }],
    learned: [{ id: 0x77, level: 5 }],
  }),
  prereqScan130: makeSkillInput({
    prerequisites: [{ id: 0x77, requiredLevel: 1 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }],
    learned: Array.from({ length: 131 }, (_, index) => ({
      id: index === 130 ? 0x77 : index + 0x100,
      level: 1,
    })),
  }),
  prereqScanBeyond131: makeSkillInput({
    prerequisites: [{ id: 0x77, requiredLevel: 1 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }, { id: 0, requiredLevel: 0 }],
    learned: Array.from({ length: 132 }, (_, index) => ({
      id: index === 131 ? 0x77 : index + 0x100,
      level: 1,
    })),
  }),
  prereqMixedFailure: makeSkillInput({
    prerequisites: [
      { id: 0x77, requiredLevel: 5 },
      { id: 0x88, requiredLevel: 2 },
      { id: 0x99, requiredLevel: 1 },
      { id: 0xaa, requiredLevel: 1 },
    ],
    learned: [
      { id: 0x77, level: 4 },
      { id: 0x88, level: 2 },
      { id: 0x99, level: 1 },
      { id: 0xaa, level: 1 },
    ],
  }),
  prereqSignedNegative: makeSkillInput({
    prerequisites: [
      { id: 0x77, requiredLevel: 0xff },
      { id: 0, requiredLevel: 0 },
      { id: 0, requiredLevel: 0 },
      { id: 0, requiredLevel: 0 },
    ],
    learned: [{ id: 0x77, level: 0 }],
  }),
};
const skillGateResults = Object.fromEntries(
  Object.entries(skillGateInputs).map(([name, input]) => [name, modelSkillGate(input)]),
);

const skillGateFixtures = {
  layout: modelSkillLookupLayout(),
  outcomes: Object.fromEntries(
    Object.entries(skillGateResults).map(([name, result]) => [name, result.outcome]),
  ),
  selected: {
    selfMismatch: skillGateResults.selfMismatch,
    blockedMask: skillGateResults.blockedMask,
    specialFirst: skillGateResults.specialFirst,
    specialLast: skillGateResults.specialLast,
    specialNoHud: skillGateResults.specialNoHud,
    beforeSpecialNormal: skillGateResults.beforeSpecialNormal,
    afterSpecialNormal: skillGateResults.afterSpecialNormal,
    targetBlocked: skillGateResults.targetBlocked,
    activeSame: skillGateResults.activeSame,
    activeDifferent: skillGateResults.activeDifferent,
    cooldownSilent: skillGateResults.cooldownSilent,
    targetlessMode4: skillGateResults.targetlessMode4,
    prereqLow: skillGateResults.prereqLow,
    prereqScan130: skillGateResults.prereqScan130,
    prereqScanBeyond131: skillGateResults.prereqScanBeyond131,
  },
};

addEqual(
  'model.skill',
  'skill_gate.validation_order_and_outcomes',
  'skill gate preserves exact ordered outcomes across ID, mask, special range, lookup, target flag, active cast, cooldown, targetless mode and prerequisite checks',
  skillGateFixtures.outcomes,
  {
    selfMismatch: 'logged-self-id-mismatch',
    blockedMask: 'silent-blocked-mask',
    blockedMaskUnrelatedBit: 'success-send-8007',
    specialFirst: 'special-range-ui-return',
    specialLast: 'special-range-ui-return',
    specialNoHud: 'special-range-ui-return',
    beforeSpecialNormal: 'success-send-8007',
    afterSpecialNormal: 'success-send-8007',
    notFound: 'silent-skill-not-found',
    targetBlocked: 'error-target-blocked',
    activeSame: 'silent-active-same-skill',
    activeDifferent: 'error-active-different-skill',
    cooldownSilent: 'silent-cooldown',
    cooldownPass: 'success-send-8007',
    targetlessMode4: 'error-targetless-mode',
    targetlessMode5: 'error-targetless-mode',
    targetlessMode3: 'success-send-8007',
    targetedMode4: 'success-send-8007',
    prereqAbsent: 'error-prerequisite',
    prereqLow: 'error-prerequisite',
    prereqBoundaryEqual: 'success-send-8007',
    prereqScan130: 'success-send-8007',
    prereqScanBeyond131: 'error-prerequisite',
    prereqMixedFailure: 'error-prerequisite',
    prereqSignedNegative: 'success-send-8007',
  },
);
addEqual(
  'model.skill',
  'skill_gate.error_codes_and_special_event',
  'gate emits 0x4a log, 0xa8/0x9c/0x6b/0xaa errors, and special-branch UI event arguments from the 0x4f7f40 lookup result',
  {
    selfMismatch: {
      logCode: skillGateResults.selfMismatch.logCode,
      trace: skillGateResults.selfMismatch.trace,
    },
    targetBlocked: skillGateResults.targetBlocked.errorCode,
    activeDifferent: skillGateResults.activeDifferent.errorCode,
    targetlessMode4: skillGateResults.targetlessMode4.errorCode,
    prereqLow: skillGateResults.prereqLow.errorCode,
    specialFirst: skillGateResults.specialFirst.uiEvent,
    specialLast: skillGateResults.specialLast.uiEvent,
    specialNoHud: skillGateResults.specialNoHud.uiEvent,
  },
  {
    selfMismatch: {
      logCode: 0x4a,
      trace: ['self-id!=current-id', 'log:0x0000004a'],
    },
    targetBlocked: 0xa8,
    activeDifferent: 0x9c,
    targetlessMode4: 0x6b,
    prereqLow: 0xaa,
    specialFirst: {
      handler: '0x004fa150',
      args: [0x31, 0, 1, 0, 0, 0],
    },
    specialLast: {
      handler: '0x004fa150',
      args: [0x32, 0, 1, 0, 0, 0],
    },
    specialNoHud: null,
  },
);
addEqual(
  'model.skill',
  'skill_gate.prerequisite_scan_limits',
  'prerequisite scan completes all four slots before failure, sign-extends the required level, accepts index 130 within 131 records and ignores record 131',
  {
    equal: {
      outcome: skillGateResults.prereqBoundaryEqual.outcome,
      checks: skillGateResults.prereqBoundaryEqual.prerequisiteChecks,
    },
    low: {
      outcome: skillGateResults.prereqLow.outcome,
      checks: skillGateResults.prereqLow.prerequisiteChecks,
    },
    scan130: {
      outcome: skillGateResults.prereqScan130.outcome,
      scanned: skillGateResults.prereqScan130.prerequisiteChecks[0].scanned,
    },
    scan132: {
      outcome: skillGateResults.prereqScanBeyond131.outcome,
      scanned: skillGateResults.prereqScanBeyond131.prerequisiteChecks[0].scanned,
    },
    mixedFailure: {
      outcome: skillGateResults.prereqMixedFailure.outcome,
      checks: skillGateResults.prereqMixedFailure.prerequisiteChecks,
    },
    signedNegative: {
      outcome: skillGateResults.prereqSignedNegative.outcome,
      checks: skillGateResults.prereqSignedNegative.prerequisiteChecks,
    },
    layout: skillGateFixtures.layout,
  },
  {
    equal: {
      outcome: 'success-send-8007',
      checks: [
        { index: 0, id: 0x77, requiredLevel: 5, passed: true, scanned: 1 },
        { index: 1, id: 0, passed: true, scanned: 0 },
        { index: 2, id: 0, passed: true, scanned: 0 },
        { index: 3, id: 0, passed: true, scanned: 0 },
      ],
    },
    low: {
      outcome: 'error-prerequisite',
      checks: [
        { index: 0, id: 0x77, requiredLevel: 5, passed: false, scanned: 1 },
        { index: 1, id: 0, passed: true, scanned: 0 },
        { index: 2, id: 0, passed: true, scanned: 0 },
        { index: 3, id: 0, passed: true, scanned: 0 },
      ],
    },
    scan130: { outcome: 'success-send-8007', scanned: 131 },
    scan132: { outcome: 'error-prerequisite', scanned: 131 },
    mixedFailure: {
      outcome: 'error-prerequisite',
      checks: [
        { index: 0, id: 0x77, requiredLevel: 5, passed: false, scanned: 4 },
        { index: 1, id: 0x88, requiredLevel: 2, passed: true, scanned: 2 },
        { index: 2, id: 0x99, requiredLevel: 1, passed: true, scanned: 3 },
        { index: 3, id: 0xaa, requiredLevel: 1, passed: true, scanned: 4 },
      ],
    },
    signedNegative: {
      outcome: 'success-send-8007',
      checks: [
        { index: 0, id: 0x77, requiredLevel: 255, passed: true, scanned: 1 },
        { index: 1, id: 0, passed: true, scanned: 0 },
        { index: 2, id: 0, passed: true, scanned: 0 },
        { index: 3, id: 0, passed: true, scanned: 0 },
      ],
    },
    layout: {
      recordStride: '0xb70',
      copiedDwords: '0x2dc',
      copiedBytes: 0x2dc * 4,
      specialMin: '0xfde9',
      specialMax: '0xfffe',
      gateMask: '0x00043a8f',
      activeVectorStride: '0x0c',
      activeFlagOffset: '0x00',
      activeSkillOffset: '0x04',
      cooldownVectorStride: '0x0c',
      cooldownSkillOffset: '0x00',
      prerequisiteRecordStride: '0x58',
      prerequisiteIdOffset: '0x00',
      prerequisiteLevelOffset: '0x10',
      prerequisiteScanLimit: 131,
    },
  },
);

const clientFrameFixtures = {
  selectGuard100: modelClientSkillFrame({
    opcode: 0x8002,
    state: 100,
    selfId: 0x0201,
    argument: 0x004e,
    timecode: 0x1234,
  }),
  selectGuardNegative: modelClientSkillFrame({
    opcode: 0x8002,
    state: -1,
    selfId: 0x0201,
    argument: 0x004e,
    timecode: 0x1234,
  }),
  select101: modelClientSkillFrame({
    opcode: 0x8002,
    state: 101,
    selfId: 0x0201,
    argument: 0x004e,
    timecode: 0x1234,
  }),
  castAlways: modelClientSkillFrame({
    opcode: 0x8007,
    state: 0,
    selfId: 0x0201,
    argument: 0x004e,
    timecode: 0x1234,
  }),
  castNullTransport: modelClientSkillFrame({
    opcode: 0x8007,
    state: 0,
    selfId: 0x0201,
    argument: 0x004e,
    timecode: 0x1234,
    transportPresent: false,
    uninitializedSeed: 0,
  }),
};

addEqual(
  'model.protocol.client',
  'client_frames.guard_endian_and_transport',
  '0x8002 sends only for signed state>0x64, 0x8007 is unconditional, opcodes encode little-endian (0280/0780), and null transport leaves timecode unwritten',
  {
    selectGuard100: {
      sent: clientFrameFixtures.selectGuard100.sent,
      wireHex: clientFrameFixtures.selectGuard100.wireHex,
    },
    selectGuardNegative: {
      sent: clientFrameFixtures.selectGuardNegative.sent,
      wireHex: clientFrameFixtures.selectGuardNegative.wireHex,
    },
    select101: {
      sent: clientFrameFixtures.select101.sent,
      opcodeWireHex: clientFrameFixtures.select101.opcodeWireHex,
      wireHex: clientFrameFixtures.select101.wireHex,
    },
    castAlways: {
      sent: clientFrameFixtures.castAlways.sent,
      opcodeWireHex: clientFrameFixtures.castAlways.opcodeWireHex,
      wireHex: clientFrameFixtures.castAlways.wireHex,
    },
    castNullTransport: {
      sent: clientFrameFixtures.castNullTransport.sent,
      timecodeBytesProduced: clientFrameFixtures.castNullTransport.timecodeBytesProduced,
      uninitializedRanges: clientFrameFixtures.castNullTransport.uninitializedRanges,
      zeroSeedWireHex: clientFrameFixtures.castNullTransport.wireHex,
    },
  },
  {
    selectGuard100: { sent: false, wireHex: null },
    selectGuardNegative: { sent: false, wireHex: null },
    select101: {
      sent: true,
      opcodeWireHex: '0280',
      wireHex: '8cb308000280341201024e00',
    },
    castAlways: {
      sent: true,
      opcodeWireHex: '0780',
      wireHex: '8cb308000780341201024e00',
    },
    castNullTransport: {
      sent: true,
      timecodeBytesProduced: false,
      uninitializedRanges: [
        { wireOffset: 6, bytes: 2, note: 'timecode producer-unwritten for null transport' },
      ],
      zeroSeedWireHex: '8cb308000780000001024e00',
    },
  },
);

const shortcutTableFixture = createShortcutTableFixture();
const changeListFixture = modelSendChangeShortcutList({
  lookupSucceeded: true,
  text: null,
  seed: 0x00,
});
const changeListSeededFixture = modelSendChangeShortcutList({
  lookupSucceeded: true,
  text: null,
  seed: 0xa5,
});
const changeListItemFixture = modelSendChangeShortcutListItem({
  lookupSucceeded: true,
  seed: 0x00,
});
const changeListItemSeededFixture = modelSendChangeShortcutListItem({
  lookupSucceeded: true,
  seed: 0xa5,
});
const playerShortcutFixture = modelSendPlayerShortcut(shortcutTableFixture);
const playerShortcut97Fixture = modelSendPlayerShortcut97(shortcutTableFixture);

const beginSource = Buffer.alloc(10, 0);
const constructorFixtures = {
  DoChangeShortcut: modelServerConstructor(CONSTRUCTOR_SPECS[0], {
    slotIndex: 0,
    route: 0x00112233,
    source: changeListSeededFixture.source,
    timecode: 0x1234,
  }),
  DoChangeShortcutItem: modelServerConstructor(CONSTRUCTOR_SPECS[1], {
    slotIndex: 1,
    route: 0x00112233,
    source: changeListItemSeededFixture.source,
    timecode: 0x1234,
  }),
  DoPlayerShortcut: modelServerConstructor(CONSTRUCTOR_SPECS[2], {
    slotIndex: 2,
    route: 0x00112233,
    source: playerShortcutFixture.sentFrames[0].packet,
    timecode: 0x1234,
  }),
  DoPlayerShortcut97: modelServerConstructor(CONSTRUCTOR_SPECS[3], {
    slotIndex: 3,
    route: 0x00112233,
    source: playerShortcut97Fixture.sentFrames[0].packet,
    timecode: 0x1234,
  }),
  DoBeginShortcut: modelServerConstructor(CONSTRUCTOR_SPECS[4], {
    slotIndex: 4,
    route: 0x00112233,
    source: beginSource,
    timecode: 0x1234,
  }),
};

const serverProtocolFixtures = {
  constructors: constructorFixtures,
  constructorSpecs: constructorSpanEvidence,
  slotAddresses: [
    slotAddresses(0),
    slotAddresses(1),
    slotAddresses(149999),
  ],
  sendChangeShortcutList: {
    zeroSeed: {
      sent: changeListFixture.sent,
      sourcePrefixHex: changeListFixture.sourceHex.slice(0, 32),
      uninitializedPayloadRanges: changeListFixture.uninitializedPayloadRanges,
      trace: changeListFixture.trace,
    },
    a5Seed: {
      sourcePrefixHex: changeListSeededFixture.sourceHex.slice(0, 32),
      tailHex: changeListSeededFixture.sourceHex.slice(-16),
      uninitializedPayloadRanges: changeListSeededFixture.uninitializedPayloadRanges,
    },
  },
  sendChangeShortcutListItem: {
    zeroSeed: {
      sourceHex: changeListItemFixture.sourceHex,
      uninitializedPayloadRanges: changeListItemFixture.uninitializedPayloadRanges,
      trace: changeListItemFixture.trace,
    },
    a5Seed: {
      sourceHex: changeListItemSeededFixture.sourceHex,
      uninitializedPayloadRanges: changeListItemSeededFixture.uninitializedPayloadRanges,
    },
  },
  sendPlayerShortcut: {
    beginPacketHex: playerShortcutFixture.beginPacketHex,
    loopMin: playerShortcutFixture.loopMin,
    loopMax: playerShortcutFixture.loopMax,
    packetZeroBytes: playerShortcutFixture.packetZeroBytes,
    sentIndices: playerShortcutFixture.sentIndices,
    sentCount: playerShortcutFixture.sentFrames.length,
    firstPayloadFields: {
      index: playerShortcutFixture.sentFrames[0].packet.readUInt16LE(10),
      id: playerShortcutFixture.sentFrames[0].packet.readUInt16LE(12),
      objectField: playerShortcutFixture.sentFrames[0].packet.readUInt32LE(16),
      textPrefixHex: playerShortcutFixture.sentFrames[0].packet.subarray(20, 30).toString('hex'),
      trailingTextBytes: playerShortcutFixture.sentFrames[0].packet.subarray(138).toString('hex'),
    },
    trace: playerShortcutFixture.trace,
  },
  sendPlayerShortcut97: {
    beginPacketHex: playerShortcut97Fixture.beginPacketHex,
    loopMin: playerShortcut97Fixture.loopMin,
    loopMax: playerShortcut97Fixture.loopMax,
    packetZeroBytes: playerShortcut97Fixture.packetZeroBytes,
    sentIndices: playerShortcut97Fixture.sentIndices,
    sentCount: playerShortcut97Fixture.sentFrames.length,
    firstPayloadFields: {
      index: playerShortcut97Fixture.sentFrames[0].packet.readUInt16LE(10),
      id: playerShortcut97Fixture.sentFrames[0].packet.readUInt16LE(12),
      objectField: playerShortcut97Fixture.sentFrames[0].packet.readUInt32LE(16),
      secondDword: playerShortcut97Fixture.sentFrames[0].packet.readUInt32LE(20),
      byteA: playerShortcut97Fixture.sentFrames[0].packet.readUInt8(24),
      byteB: playerShortcut97Fixture.sentFrames[0].packet.readUInt8(25),
      textPrefixHex: playerShortcut97Fixture.sentFrames[0].packet.subarray(26, 36).toString('hex'),
      trailingTextBytes: playerShortcut97Fixture.sentFrames[0].packet.subarray(154).toString('hex'),
    },
    trace: playerShortcut97Fixture.trace,
  },
};

addEqual(
  'model.protocol.server',
  'server_constructors.header_and_queue_layout',
  'all five constructors emit magic 0xb38c, exact declared/opcode fields, 0x083e982c timecode and 532-byte queue-slot arithmetic',
  {
    constructors: Object.fromEntries(
      Object.entries(constructorFixtures).map(([name, value]) => [
        name,
        {
          slot: value.slot,
          magic: value.magic,
          declaredLength: value.declaredLength,
          declaredPlusFour: value.declaredPlusFour,
          wireBytes: value.wireBytes,
          opcode: value.opcode,
          timecode: value.timecode,
          headerHex: value.headerHex,
        },
      ]),
    ),
    slotAddresses: serverProtocolFixtures.slotAddresses,
  },
  {
    constructors: {
      DoChangeShortcut: {
        slot: { slotIndex: 0, recordAddress: '0x083fd6cc', wireAddress: '0x083fd6d0', queueRoot: '0x083fd6c0' },
        magic: '0xb38c',
        declaredLength: 0x8c,
        declaredPlusFour: 0x90,
        wireBytes: 0x90,
        opcode: '0x008d',
        timecode: '0x1234',
        headerHex: '8cb38c008d003412',
      },
      DoChangeShortcutItem: {
        slot: { slotIndex: 1, recordAddress: '0x083fd8e0', wireAddress: '0x083fd8e4', queueRoot: '0x083fd6c0' },
        magic: '0xb38c',
        declaredLength: 0x14,
        declaredPlusFour: 0x18,
        wireBytes: 0x18,
        opcode: '0x018b',
        timecode: '0x1234',
        headerHex: '8cb314008b013412',
      },
      DoPlayerShortcut: {
        slot: { slotIndex: 2, recordAddress: '0x083fdaf4', wireAddress: '0x083fdaf8', queueRoot: '0x083fd6c0' },
        magic: '0xb38c',
        declaredLength: 0x90,
        declaredPlusFour: 0x94,
        wireBytes: 0x94,
        opcode: '0x004e',
        timecode: '0x1234',
        headerHex: '8cb390004e003412',
      },
      DoPlayerShortcut97: {
        slot: { slotIndex: 3, recordAddress: '0x083fdd08', wireAddress: '0x083fdd0c', queueRoot: '0x083fd6c0' },
        magic: '0xb38c',
        declaredLength: 0x98,
        declaredPlusFour: 0x9c,
        wireBytes: 0x9c,
        opcode: '0x018c',
        timecode: '0x1234',
        headerHex: '8cb398008c013412',
      },
      DoBeginShortcut: {
        slot: { slotIndex: 4, recordAddress: '0x083fdf1c', wireAddress: '0x083fdf20', queueRoot: '0x083fd6c0' },
        magic: '0xb38c',
        declaredLength: 0x06,
        declaredPlusFour: 0x0a,
        wireBytes: 0x0a,
        opcode: '0x00a5',
        timecode: '0x1234',
        headerHex: '8cb30600a5003412',
      },
    },
    slotAddresses: [
      { slotIndex: 0, recordAddress: '0x083fd6cc', wireAddress: '0x083fd6d0', queueRoot: '0x083fd6c0' },
      { slotIndex: 1, recordAddress: '0x083fd8e0', wireAddress: '0x083fd8e4', queueRoot: '0x083fd6c0' },
      { slotIndex: 149999, recordAddress: '0x0d017b78', wireAddress: '0x0d017b7c', queueRoot: '0x083fd6c0' },
    ],
  },
);
addEqual(
  'model.protocol.server',
  'server_senders.initialization_padding_and_loop_bounds',
  'change-list senders leave null-text or alignment bytes producer-unwritten; player senders zero 0x94/0x9c buffers, send 0x0a begin packet, loop 0..99 and populate exact fields',
  {
    changeListZero: serverProtocolFixtures.sendChangeShortcutList.zeroSeed,
    changeListA5: serverProtocolFixtures.sendChangeShortcutList.a5Seed,
    changeItemZero: serverProtocolFixtures.sendChangeShortcutListItem.zeroSeed,
    changeItemA5: serverProtocolFixtures.sendChangeShortcutListItem.a5Seed,
    player: serverProtocolFixtures.sendPlayerShortcut,
    player97: serverProtocolFixtures.sendPlayerShortcut97,
  },
  {
    changeListZero: {
      sent: true,
      sourcePrefixHex: '00000000000000002211443366558877',
      uninitializedPayloadRanges: [
        { sourceOffset: 16, wireOffset: 16, bytes: 128, note: 'text pointer null; producer does not clear source buffer' },
      ],
      trace: ['lookup-ok', 'write-u16:+8/+10/+12/+14', 'text-null:leave+16..143', 'call:0x0807351c'],
    },
    changeListA5: {
      sourcePrefixHex: 'a5a5a5a5a5a5a5a52211443366558877',
      tailHex: 'a5a5a5a5a5a5a5a5',
      uninitializedPayloadRanges: [
        { sourceOffset: 16, wireOffset: 16, bytes: 128, note: 'text pointer null; producer does not clear source buffer' },
      ],
    },
    changeItemZero: {
      sourceHex: '000000000000000001020300040005000600000007080000',
      uninitializedPayloadRanges: [
        { sourceOffset: 22, wireOffset: 22, payloadOffset: 14, bytes: 2, note: 'alignment bytes producer-unwritten' },
      ],
      trace: ['lookup-ok', 'write:+8..+21', 'leave:+22..+23', 'call:0x080735ac'],
    },
    changeItemA5: {
      sourceHex: 'a5a5a5a5a5a5a5a50102030004000500060000000708a5a5',
      uninitializedPayloadRanges: [
        { sourceOffset: 22, wireOffset: 22, payloadOffset: 14, bytes: 2, note: 'alignment bytes producer-unwritten' },
      ],
    },
    player: {
      beginPacketHex: '00000000000000000000',
      loopMin: 0,
      loopMax: 99,
      packetZeroBytes: 0x94,
      sentIndices: [1, 99],
      sentCount: 2,
      firstPayloadFields: {
        index: 1,
        id: 0x0101,
        objectField: 0x11111111,
        textPrefixHex: '454e5452592d4f4e4500',
        trailingTextBytes: '00000000000000000000',
      },
      trace: [
        'memset10:begin',
        'call:DoBeginShortcut',
        'loop:0..99',
        'memset0x94:each-nonzero',
        'call:DoPlayerShortcut',
      ],
    },
    player97: {
      beginPacketHex: '00000000000000000000',
      loopMin: 0,
      loopMax: 99,
      packetZeroBytes: 0x9c,
      sentIndices: [1, 99],
      sentCount: 2,
      firstPayloadFields: {
        index: 1,
        id: 0x0101,
        objectField: 0x11111111,
        secondDword: 0x22222222,
        byteA: 0x41,
        byteB: 0x42,
        textPrefixHex: '454e5452592d4f4e4500',
        trailingTextBytes: '0000',
      },
      trace: [
        'memset10:begin',
        'call:DoBeginShortcut',
        'loop:0..99',
        'memset0x9c:each-nonzero',
        'call:DoPlayerShortcut97',
      ],
    },
  },
);

function inspectReportFile(filePath, relativePath) {
  let stat = null;
  let lstatError = null;
  try {
    stat = fs.lstatSync(filePath);
  } catch (error) {
    lstatError = error;
  }
  const regularFile = Boolean(stat?.isFile());
  const symbolicLink = Boolean(stat?.isSymbolicLink());
  const existsRegular = Boolean(stat && !symbolicLink && regularFile);
  if (!existsRegular) {
    return {
      relativePath,
      existsRegular: false,
      regularFile,
      symbolicLink,
      lstatErrorCode: lstatError?.code ?? null,
      secondReadErrorCode: null,
      buffer: null,
      text: null,
      identity: null,
      identityValid: false,
      lengthConsistent: false,
      utf8RoundTrip: false,
      readbackMatches: false,
    };
  }

  let buffer = null;
  let readError = null;
  try {
    buffer = fs.readFileSync(filePath);
  } catch (error) {
    readError = error;
  }
  if (!buffer) {
    return {
      relativePath,
      existsRegular,
      regularFile,
      symbolicLink,
      lstatErrorCode: lstatError?.code ?? null,
      readErrorCode: readError?.code ?? null,
      secondReadErrorCode: null,
      buffer: null,
      text: null,
      identity: null,
      identityValid: false,
      lengthConsistent: false,
      utf8RoundTrip: false,
      readbackMatches: false,
    };
  }

  const text = buffer.toString('utf8');
  const textIdentity = identityForText(text);
  const identity = {
    path: relativePath,
    bytes: buffer.length,
    lines: textIdentity.lines,
    sha256: sha256(buffer),
  };
  const utf8RoundTrip = textIdentity.buffer.equals(buffer);
  const lengthConsistent = Buffer.byteLength(text, 'utf8') === buffer.length;
  const identityValid =
    buffer.length > 0
    && /^[0-9a-f]{64}$/.test(identity.sha256)
    && utf8RoundTrip
    && lengthConsistent;

  let secondBuffer = null;
  let secondReadError = null;
  try {
    secondBuffer = fs.readFileSync(filePath);
  } catch (error) {
    secondReadError = error;
  }
  const secondIdentity = secondBuffer
    ? {
        path: relativePath,
        bytes: secondBuffer.length,
        lines: identityForText(secondBuffer.toString('utf8')).lines,
        sha256: sha256(secondBuffer),
      }
    : null;
  const readbackMatches = Boolean(
    secondBuffer
    && secondBuffer.equals(buffer)
    && secondIdentity.bytes === identity.bytes
    && secondIdentity.lines === identity.lines
    && secondIdentity.sha256 === identity.sha256,
  );
  return {
    relativePath,
    existsRegular,
    regularFile,
    symbolicLink,
    lstatErrorCode: lstatError?.code ?? null,
    readErrorCode: null,
    secondReadErrorCode: secondReadError?.code ?? null,
    buffer,
    text,
    identity,
    identityValid,
    lengthConsistent,
    utf8RoundTrip,
    readbackMatches,
  };
}

function inspectPathAbsence(filePath) {
  try {
    const stat = fs.lstatSync(filePath);
    return {
      absent: false,
      errorCode: null,
      kind: stat.isSymbolicLink()
        ? 'symlink'
        : stat.isDirectory()
          ? 'directory'
          : stat.isFile()
            ? 'regular-file'
            : 'other',
    };
  } catch (error) {
    return {
      absent: error?.code === 'ENOENT',
      errorCode: error?.code ?? null,
      kind: null,
    };
  }
}

const reportInspection = inspectReportFile(reportPath, reportRelativePath);
const oldReportInspection = inspectPathAbsence(oldReportPath);
const reportText = reportInspection.text ?? '';
const reportContentChecks = {
  headingAligned: reportText.startsWith('# E130：'),
  evidenceIdAligned: reportText.includes(`- 证据编号：${ROUND.evidenceId}`),
  dateAligned: reportText.includes(`- 生成日期：${ROUND.date}`),
  reportPathAligned: reportText.includes(reportRelativePath),
  oldPathMentionAbsent: !reportText.includes(oldReportRelativePath),
};
const reportContentAligned = Object.values(reportContentChecks).every(Boolean);

addAssertion(
  'report',
  'report.path.exists_regular',
  'current-date E130 report exists as a regular non-symlink file',
  reportInspection.existsRegular,
  {
    path: reportRelativePath,
    regularFile: reportInspection.regularFile,
    symbolicLink: reportInspection.symbolicLink,
    lstatErrorCode: reportInspection.lstatErrorCode,
  },
);
addAssertion(
  'report',
  'report.identity.sha256_valid',
  'report bytes decode to nonempty UTF-8 and produce a valid SHA-256 identity',
  reportInspection.identityValid,
  {
    path: reportRelativePath,
    sha256HexValid:
      reportInspection.identity !== null
      && /^[0-9a-f]{64}$/.test(reportInspection.identity.sha256),
    nonEmpty: (reportInspection.buffer?.length ?? 0) > 0,
    utf8RoundTrip: reportInspection.utf8RoundTrip,
    lengthConsistent: reportInspection.lengthConsistent,
  },
);
addAssertion(
  'report',
  'report.identity.readback_matches',
  'immediate report re-read matches the first byte buffer and SHA-256 identity',
  reportInspection.readbackMatches,
  {
    path: reportRelativePath,
    byteExact: reportInspection.readbackMatches,
    secondReadErrorCode: reportInspection.secondReadErrorCode,
  },
);
addAssertion(
  'report',
  'report.content.date_path_and_heading_aligned',
  'report heading, evidence ID, generation date, and report path match E130',
  reportContentAligned,
  reportContentChecks,
);
addAssertion(
  'report',
  'report.path.old_e130_absent',
  'old 2026-12-18 E130 report path is absent',
  oldReportInspection.absent,
  {
    path: oldReportRelativePath,
    errorCode: oldReportInspection.errorCode,
    kind: oldReportInspection.kind,
  },
);

const assertionSummaryBeforeEvidence = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (
  assertionSummaryBeforeEvidence.failed !== 0
  || assertionSummaryBeforeEvidence.uniqueIds !== assertionSummaryBeforeEvidence.total
) {
  throw new Error(
    `pre-evidence assertion failure: ${JSON.stringify(
      {
        summary: assertionSummaryBeforeEvidence,
        failures: assertions.filter((entry) => !entry.pass),
      },
      null,
      2,
    )}`,
  );
}

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  networkAccess: false,
  sshAccess: false,
  dbAccess: false,
  vmOrGuiInvocation: false,
  serviceStartStop: false,
  injectionOrCapture: false,
  originalCodeExecution: false,
  syntheticExecution: false,
  productCodeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读核验 canonical client PE32 与 zoned ELF32，以及既有冻结证据/报告/脚本；只在复算器内运行确定性模型与黄金夹具，未执行原始代码，未启动客户端/服务，未联网/SSH/DB/VM/GUI，未抓包/注入/写库，未修改产品代码、共享路线图/记分卡或 Git。',
};

const scope = {
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  title:
    'Client mouse/input routing, hotbar and incoming shortcut handlers, skill gate/prerequisite flow, and shortcut protocol framing/dispatch',
  strategy:
    'Byte-verified client PE32 and server ELF32 spans/anchors/tables/direct-call scans plus deterministic in-script state models and golden boundary fixtures; no original binary or server code is executed.',
  primaryRoutes: ROUND.primaryRoutes,
  relatedRoutes: ROUND.relatedRoutes,
  functionSpans: functionEvidence.map((entry) => `${entry.binary}:${entry.name}`),
  frozenDependencies: dependencyEvidence.map((entry) => entry.id),
  mainClaimAreas: [
    'client WNDPROC input vtable routing, mouse flag conversion, button map/state, signed movement threshold, mouse button/double-click/wheel dispatch',
    'RMB-down target/panel routing, panel dispatch cases and shared tail, and RMB-up 16-byte class-table target mapping',
    'hotbar digit/Shift/Ctrl/wrap matrix, direct page setter, PageUp/PageDown gates, 100-active/101-provisioned layout and refresh ranges',
    'incoming 0x004e/0x008d/0x018b/0x018c/0x00a5 slot handlers, string/gathering sentinel branches, refresh calls and unchecked index boundaries',
    'skill gate ordered ID/mask/special/lookup/active/cooldown/target/prerequisite gates, error codes and client 0x8002/0x8007 frames',
    'server shortcut constructors 0x004e/0x008d/0x00a5/0x018b/0x018c, 532-byte queue slot arithmetic and 0x083e982c timecode',
    'server change-list/item/player-shortcut sender loops, field writes, explicit zero-fill and producer-unwritten ranges',
    'frozen dependency preservation and deterministic five-file readback with strict directory-shape enforcement',
  ],
  explicitNonClaims: [
    'No runtime execution, original-code replay, live capture, network/SSH/DB/VM/GUI use, service start/stop, packet capture, or database write.',
    'No claim of live Windows focus, modal/IME, auto-repeat, polling cadence, UI hit-test, cooldown/prerequisite data or server recipient state.',
    'No claim that producer-unwritten bytes, unchecked out-of-range slot writes, null UI pointers or server/socket failures behave equivalently at runtime.',
    'No claim of complete downstream UI/gameplay effects, queue concurrency/drain, or Web integration; Issue #83 body and route unit IDs were not locally available.',
    'No shared roadmap/scorecard/issue/product/Git mutation and no change from B-partial.',
  ],
};

const evidenceBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  originalCodeReplay: false,
  syntheticExecution: false,
  summary:
    'Static PE32/ELF32 span/anchor/table/call-scan verification plus deterministic in-script models; no original-code execution, live capture, remote/database access, or product/shared-index/Git mutation.',
};

const routeStatusProposals = [
  {
    route: 'RR-06',
    unitIds: null,
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Mouse route/threshold/dispatch, hotbar digit/page/slot refresh, incoming slot handlers and skill-gate prerequisites are statically anchored and fixture-checked; live focus/UI state, callback consequences, reachability and Web input behavior remain blocked.',
  },
  {
    route: 'RR-07',
    unitIds: null,
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'RMB target/panel routing and incoming hotbar/skill dispatch are byte-anchored; live scene hit resolution, downstream event side effects, data-source state and server/client ordering remain blocked.',
  },
  {
    route: 'RR-16',
    unitIds: null,
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Client 0x8002/0x8007 frames and server shortcut constructors/senders are exact at queue and payload level; online capture, producer-unwritten bytes, queue concurrency/drain, broader handlers and Web consumers remain blocked.',
  },
];

const routeContract = {
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  primaryRoutes: ROUND.primaryRoutes,
  relatedRoutes: ROUND.relatedRoutes,
  unitIds: null,
  proposalOnly: true,
  routeStatusProposals,
  relatedRoutesUnchanged: ROUND.relatedRoutes,
  relatedRoutesNote:
    'Route IDs are retained at module level because Issue #83 body and local route-to-unit mapping are unavailable. E130 proposes no status transition and modifies no shared roadmap, scorecard, CSV, issue or Git state.',
};

const dependencyById = Object.fromEntries(
  dependencyEvidence.map((entry) => [entry.id, entry]),
);
const dependencyCrossChecks = {
  allFrozenDependenciesMatched: dependencyEvidence.every((entry) => entry.matched),
  canonicalBinaries: {
    client: dependencyById.client,
    zoned: dependencyById.zoned,
  },
  frozenSummaries: frozenDependencyChecks,
  protocolBaseline: frozenE95Structures,
  frozenStaticBoundaries,
  boundaryNotes: {
    e102:
      'E102 keymap/WNDPROC/input action producer evidence remains byte-identical; E130 adds the mouse/hotbar/slot/skill-gate and shortcut-wire dispatch layer without rewriting E102.',
    e118:
      'E118 five shortcut-related client/server handler and constructor anchors remain frozen; E130 extends the 0x004e/0x008d/0x00a5/0x018b/0x018c constructor/sender pair with exact loop and field fixtures.',
    e84:
      'E84 combat/mob evidence remains immutable and is used only as frozen protocol/business baseline context.',
    e95:
      'E95 registry/matrix totals (423 constructors, 294 handlers, 0 unresolved) remain unchanged; E130 does not reclassify opaque payloads or handler reachability.',
    e99:
      'E99 skill-data evidence remains frozen; E130 models the client skill gate and bounded learned/prerequisite scan rather than rewriting skill data.',
    e104:
      'E104 mob-range/navigation evidence remains frozen and is not modified by the input/shortcut closure.',
    e120:
      'E120 weapon/skill damage evidence remains frozen; E130 does not change damage, skill cost or cast mechanics.',
    e125:
      'E125 spawn/battle/cast evidence remains frozen; E130 references its server baseline without changing residuals.',
    e127:
      'E127 direction/minimap evidence remains frozen; E130 does not change map, camera or minimap consumers.',
    e128:
      'E128 damage/HP/death/resource evidence remains frozen; E130 adds no damage/resource claim and preserves its static boundaries.',
    e129:
      'E129 map-residual evidence remains frozen; E130 input/protocol work does not modify its dual-track conclusions or residuals.',
  },
};

const findings = [
  {
    id: 'E130-F01',
    area: 'client-dispatch-and-mouse-envelope',
    grade: 'A',
    statement:
      'The client PE32 identity, required spans/anchors/tables and opcode dispatch chain are exact: low 0x004e/0x008d/0x00a5 resolve to 0x45cd43/0x45dfa9/0x45cce3, high 0x018b/0x018c resolve to 0x45ef1d/0x45e6f6, and the wrappers terminate at 0x465eb0/0x465c60/0x465d80. The high jump table is 133 entries (532 B), ending at its class table 0x45ff90.',
    evidence: [
      'pe.section_census',
      'span.client.wndproc',
      'table.low_jump_table',
      'table.high_jump_table_full',
      'dispatch.low_required_opcodes',
      'dispatch.high_required_opcodes',
      'dispatch.table_extent_classes',
      'dispatch.wrapper_call_targets',
    ],
  },
  {
    id: 'E130-F02',
    area: 'wndproc-mouse-routing',
    grade: 'A',
    statement:
      'Input vtable slots map mouse down/up/move/wheel/double-click to 0x47a440/0x47a750/0x478c30/0x47acd0/0x47aa10. Mouse flags convert through seven exact source-to-target rules, buttons 1/2/3 map to left/middle/right, movement triggers only on signed dx>10 or abs(dy)>10, and click/wheel fixtures preserve Shift suppression, blank-ground fallback, subtype actions and return-zero behavior.',
    evidence: [
      'structure.input_vtable_slots',
      'wndproc.mouse_flag_conversion',
      'wndproc.button_map_and_state',
      'wndproc.mouse_vtable_routes',
      'mouse_move.threshold_and_state_flags',
      'mouse_down_up_dbl_dispatch',
      'mouse_wheel.overlay_and_masks',
      'anchor.client.mouse_move_threshold',
    ],
  },
  {
    id: 'E130-F03',
    area: 'rmb-panel-target-dispatch',
    grade: 'A/B',
    statement:
      'RMB-down classifies ground drag, self/category panel targets and target flag 0x200 before dispatching 0x519ab0; panel cases 0..11 and 18 select child pointers +0x48..+0x78, while cases 12..17 skip child dispatch yet still enter shared tail 0x519c7c. RMB-up maps 0x200..0x2000 to class 0/0x47a084 and types 1..16 through the exact 16-byte class table, with unknown values returning through class 2/0x47a0af.',
    evidence: [
      'dispatch.panel_jump_targets',
      'dispatch.rmb_up_tables',
      'panel_dispatch.cases_and_shared_tail',
      'rmb_down_and_rmb_up_target_paths',
    ],
  },
  {
    id: 'E130-F04',
    area: 'hotbar-pages-and-layout',
    grade: 'A/B',
    statement:
      'Hotbar state exposes 100 active slots but provisions 101 array entries: kind u16 at 0x63e8, data dword at 0x64b4, gathering stride 8 at 0x6648, 129-byte strings at 0x6970, ready bytes at +0x80 and 1290-byte page stride. Digit handling preserves Shift page setting, Ctrl wrap/no-wrap and page*10+digit activation; PageUp/PageDown obey wrap and flip gates; refresh scans one page or two when wrap is enabled.',
    evidence: [
      'hotbar.layout_slots_and_arrays',
      'hotbar.digit_modifier_and_wrap_matrix',
      'hotbar.page_setter_and_wrappers',
      'hotbar.refresh_ranges',
      'anchor.client.page_up_520050',
      'anchor.client.page_down_5200b0',
      'anchor.client.page_setter_4f1870',
      'anchor.client.digit_wrap_flag',
      'anchor.client.digit_next_page',
      'anchor.client.digit_current_fallback',
    ],
  },
  {
    id: 'E130-F05',
    area: 'incoming-slot-handlers',
    grade: 'A/B',
    statement:
      'Incoming 0x00a5 calls 0x50a320, clears 101 u16 kinds and 101 dwords, then refreshes when manager/HUD exist. The 0x004e/0x008d/0x018c string sentinel 0xffff copies 128 bytes from exact packet offsets and writes recomputed length; 0x008d zeroes data/gathering and maps nonzero kinds, 0x018b writes gathering fields and zeroes non-0xfffe data, and 0x018c gathering kind 0xfffe maps from +0x14/+0x18/+0x19. Index 100 is provisioned; index 101 is unchecked for all four handlers.',
    evidence: [
      'dispatch.low_required_opcodes',
      'dispatch.high_required_opcodes',
      'dispatch.wrapper_call_targets',
      'slot_handlers.reset_and_refresh',
      'slot_handlers.string_and_raw_branches',
      'slot_handlers.gathering_and_mapping',
      'slot_handlers.provisioned_and_oob_indexes',
      'anchor.client.reset_handler_00a5',
    ],
  },
  {
    id: 'E130-F06',
    area: 'skill-gate-and-prerequisites',
    grade: 'A/B',
    statement:
      'The skill gate preserves the ordered self/current ID check, blocked mask 0x00043a8f, special range 0xfde9..0xfffe, normal lookup 0x4fac70, target flag 0x8000, active-cast checks, cooldown result 2, targetless mode 4/5 error, and four-prerequisite scan. Required level is signed 8-bit, learned records use stride 0x58, and at most 131 entries are scanned before failure.',
    evidence: [
      'span.client.skill_gate_4859b0',
      'anchor.client.skill_gate_4859b0',
      'skill_gate.validation_order_and_outcomes',
      'skill_gate.error_codes_and_special_event',
      'skill_gate.prerequisite_scan_limits',
      'call_scan.client.skill_gate',
      'call_scan.client.skill_lookup',
      'call_scan.client.cooldown_lookup',
      'call_scan.client.active_cast_lookup',
    ],
  },
  {
    id: 'E130-F07',
    area: 'client-shortcut-frames',
    grade: 'A',
    statement:
      'Client frame 0x8002 emits only when signed state>100, while 0x8007 is unconditional. Both encode magic 0xb38c, declared length 8, wire length 12 and little-endian opcodes 0x0280/0x0780; a null transport leaves the two timecode bytes at +6..+7 producer-unwritten.',
    evidence: [
      'anchor.client.client_8002_header',
      'anchor.client.client_8007_header',
      'client_frames.guard_endian_and_transport',
    ],
  },
  {
    id: 'E130-F08',
    area: 'server-constructors-and-queue',
    grade: 'A',
    statement:
      'All five server shortcut constructors write magic 0xb38c, their exact declared lengths/opcodes, uint16 timecode from 0x083e982c and call memcpy 0x08065150 plus commit 0x08067a68. Queue records use root 0x083fd6c0, base 0x083fd6cc, stride 532 and wire offset +4; slot 149999 maps to record 0x0d017b78 and wire 0x0d017b7c.',
    evidence: [
      'anchor.server.DoChangeShortcut_header',
      'anchor.server.DoChangeShortcutItem_header',
      'anchor.server.DoPlayerShortcut_header',
      'anchor.server.DoPlayerShortcut97_header',
      'anchor.server.DoBeginShortcut_header',
      'constructor.DoChangeShortcut',
      'constructor.DoChangeShortcutItem',
      'constructor.DoPlayerShortcut',
      'constructor.DoPlayerShortcut97',
      'constructor.DoBeginShortcut',
      'server_constructors.header_and_queue_layout',
    ],
  },
  {
    id: 'E130-F09',
    area: 'server-change-list-senders',
    grade: 'A/B',
    statement:
      'Change-list sender writes object/fields at source +8/+10/+12/+14 and leaves +16..+143 producer-unwritten when text is null. Change-list-item sender writes +8..+21 and leaves alignment bytes +22..+23 producer-unwritten; both delegate to their exact 0x90/0x18-byte constructors.',
    evidence: [
      'span.server.send_change_shortcutlist',
      'span.server.send_change_shortcutlist_item',
      'call_scan.server.send_change_shortcutlist',
      'call_scan.server.send_change_shortcutlist_item',
      'server_senders.initialization_padding_and_loop_bounds',
    ],
  },
  {
    id: 'E130-F10',
    area: 'server-player-shortcut-senders',
    grade: 'A/B',
    statement:
      'Both player-shortcut senders emit a zeroed 10-byte DoBeginShortcut packet, loop indices 0..99, allocate/zero a 0x94 or 0x9c source packet per nonzero entry and populate index/id/object/text (+20 or +26); the 97 variant also writes second dword +20 and bytes +24/+25 before calling its exact constructor.',
    evidence: [
      'span.server.send_player_shortcut',
      'span.server.send_player_shortcut97',
      'anchor.server.send_player_shortcut_zero',
      'anchor.server.send_player_shortcut_loop',
      'anchor.server.send_player_shortcut97_zero',
      'anchor.server.send_player_shortcut97_loop',
      'call_scan.server.send_player_shortcut',
      'call_scan.server.send_player_shortcut97',
      'server_senders.initialization_padding_and_loop_bounds',
    ],
  },
  {
    id: 'E130-F11',
    area: 'binary-and-dependency-cross-checks',
    grade: 'A',
    statement: `All ${dependencyEvidence.length} frozen dependencies match exact bytes/SHA-256; client PE32 has five verified sections, server ELF32 has six program headers/eight target sections, all ${functionEvidence.length} spans, ${byteAnchorEvidence.length} anchors, ${tableEvidence.length} tables and ${callScanEvidence.length} direct-call target sets pass, with ${frozenE95Structures.registry.totalConstructors} constructors/${frozenE95Structures.matrix.totalUniqueHandlers} handlers preserved from the frozen protocol baseline.`,
    evidence: [
      'dependency.frozen_summaries_preserved',
      'dependency.frozen_static_boundaries_preserved',
      'dependency.frozen_protocol_structure_preserved',
      'pe.section_census',
      'elf.segments.two_pt_load',
      'elf.section_census',
      'call_scan.census',
    ],
  },
  {
    id: 'E130-F12',
    area: 'static-boundary-and-publication',
    grade: 'A/B',
    statement:
      'All deterministic fixtures are in-script interpretations of verified spans/tables; findings retain staticOnly=true/runtimeClaim=false, route proposals remain B-partial with unitIds=null, and publication is limited to five strict-key JSON artifacts with manifest self-exclusion, no evidence manifest hash, unexpected/non-regular/symlink rejection and byte-exact readback.',
    evidence: [
      'dependency.frozen_static_boundaries_preserved',
      'call_scan.census',
      'server_senders.initialization_padding_and_loop_bounds',
      'evidence.summary',
    ],
  },
];

const corrections = [
  {
    id: 'E130-C01',
    topic: 'high opcode jump-table extent and dispatch',
    corrected:
      'The high jump table at 0x45fd7c is 532 B / 133 entries and ends exactly at the 211-byte class table 0x45ff90. Opcode 0x018b maps via index 0x99/class 0x64 to wrapper 0x45ef1d -> 0x465eb0; 0x018c maps via index 0x9a/class 0x65 to 0x45e6f6 -> 0x465c60.',
    evidence: [
      'dispatch.high_required_opcodes',
      'dispatch.table_extent_classes',
      'dispatch.wrapper_call_targets',
      'table.high_jump_table_full',
    ],
  },
  {
    id: 'E130-C02',
    topic: 'RMB-up target class routing',
    corrected:
      'RMB-up uses 0x200..0x2000 as class 0 (0x47a084), types 1..16 through the 16-byte class table at 0x47a0c4, and unknown values as class 2 (0x47a0af); class 1 / type 10 or 16 reaches 0x47a048. The model no longer folds those classes to one shared target.',
    evidence: [
      'dispatch.rmb_up_tables',
      'rmb_down_and_rmb_up_target_paths',
    ],
  },
  {
    id: 'E130-C03',
    topic: 'mouse movement threshold',
    corrected:
      'Movement exceeds threshold only on signed dx>10 or abs(dy)>10. Thus dx=10 and dy=+/-10 are false, negative dx alone never triggers this comparison, and negative dy=-11 is true.',
    evidence: [
      'anchor.client.mouse_move_threshold',
      'mouse_move.threshold_and_state_flags',
    ],
  },
  {
    id: 'E130-C04',
    topic: 'hotbar array capacities and field arithmetic',
    corrected:
      'The hotbar has 100 active slots but 101 provisioned entries. Slot 99 maps to data 0x6640, gather 0x6960, string 0x9b53, ready 0x9bd3; provision-only slot 100 maps to data 0x6644, gather 0x6968, string 0x9bd4, ready 0x9c54. String stride is 129, ready offset +0x80 and page string stride 1290.',
    evidence: [
      'hotbar.layout_slots_and_arrays',
      'anchor.client.page_up_520050',
      'anchor.client.page_down_5200b0',
    ],
  },
  {
    id: 'E130-C05',
    topic: 'hotbar refresh page spans',
    corrected:
      'Refresh starts at current page*10 and covers 10 slots; when wrap is enabled it also covers the next page modulo 10. Exact first string addresses are page 3 = 0x788e, page 4 = 0x7d98, page 9 = 0x96ca and wrapped page 0 = 0x6970.',
    evidence: [
      'hotbar.refresh_ranges',
      'anchor.client.page_up_520050',
      'anchor.client.page_down_5200b0',
    ],
  },
  {
    id: 'E130-C06',
    topic: 'incoming slot zero and gathering branches',
    corrected:
      '0x008d always zeroes data/gathering first: kind 0 writes data 0, kind 0xffff writes string length, and other kinds write the mapped kind value. 0x018b writes gathering fields and writes data 0 for every non-0xfffe kind. 0x018c writes gathering fields only in kind 0xfffe and maps its pointer from packet +0x14/+0x18/+0x19; other kinds preserve raw data/gathering.',
    evidence: [
      'slot_handlers.string_and_raw_branches',
      'slot_handlers.gathering_and_mapping',
      'slot_handlers.provisioned_and_oob_indexes',
    ],
  },
  {
    id: 'E130-C07',
    topic: 'skill prerequisite scan and signed level',
    corrected:
      'All four prerequisite slots are scanned before the final 0xaa failure; required level is sign-extended from byte +0x10, learned records use stride 0x58, and the scan limit is 131 entries (indices 0..130), so a match at record 131 is ignored.',
    evidence: [
      'skill_gate.validation_order_and_outcomes',
      'skill_gate.prerequisite_scan_limits',
      'anchor.client.skill_gate_4859b0',
    ],
  },
  {
    id: 'E130-C08',
    topic: 'server queue terminal slot arithmetic',
    corrected:
      'With record base 0x083fd6cc and stride 532, slot 149999 is record 0x0d017b78 and wire 0x0d017b7c; the 4-byte target prefix precedes each wire packet.',
    evidence: [
      'server_constructors.header_and_queue_layout',
      'constructor.DoPlayerShortcut',
      'constructor.DoPlayerShortcut97',
    ],
  },
  {
    id: 'E130-C09',
    topic: 'server constructor constants and sender loops',
    corrected:
      'All constructors copy to 0x08065150, commit via 0x08067a68, read uint16 timecode from 0x083e982c and read their queue root from 0x083fd6c0. Player senders explicitly zero 0x94/0x9c packet buffers and loop indices 0..99 inclusive; the begin packet is 10 zero bytes.',
    evidence: [
      'anchor.server.DoChangeShortcut_header',
      'anchor.server.DoPlayerShortcut97_header',
      'server_constructors.header_and_queue_layout',
      'server_senders.initialization_padding_and_loop_bounds',
    ],
  },
  {
    id: 'E130-C10',
    topic: 'panel cases 12..17 shared tail',
    corrected:
      'Panel cases 12..17 have no per-case child dispatch/child pointer (+null) but their jump-table entries all still target 0x519c7c; they are not early returns that bypass the shared tail.',
    evidence: [
      'dispatch.panel_jump_targets',
      'panel_dispatch.cases_and_shared_tail',
    ],
  },
  {
    id: 'E130-C11',
    topic: 'producer-unwritten shortcut bytes',
    corrected:
      'Change-list text-null leaves source/wire +16..+143 producer-unwritten; change-list-item leaves alignment bytes +22..+23 producer-unwritten. Zero-vs-0xa5 seeded fixtures prove those bytes are not explicitly cleared/written and explain exact byte differences.',
    evidence: [
      'server_senders.initialization_padding_and_loop_bounds',
      'span.server.send_change_shortcutlist',
      'span.server.send_change_shortcutlist_item',
    ],
  },
  {
    id: 'E130-C12',
    topic: 'client frame guard and null-transport timecode',
    corrected:
      '0x8002 requires signed state strictly greater than 100 (100 and -1 do not send), while 0x8007 sends unconditionally. With a null transport, the two timecode bytes at wire +6..+7 are producer-unwritten rather than an asserted zero.',
    evidence: [
      'anchor.client.client_8002_header',
      'anchor.client.client_8007_header',
      'client_frames.guard_endian_and_transport',
    ],
  },
];

const residuals = [
  {
    id: 'E130-R01',
    grade: 'A/B',
    status: 'blocked',
    area: 'live-input-ordering-repeat-and-focus',
    question:
      'How do WNDPROC message order, auto-repeat, async key polling, focus changes, modal dialogs and IME behavior compose at runtime?',
    blocker:
      'The static routes and gates are byte-anchored, but no original-client input trace, focus transition or repeat timing was captured.',
    staticClosure:
      'E102 remains frozen for key/focus/IME producers; E130 models only the mouse/hotbar/skill paths with explicit synthetic flags and state.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R02',
    grade: 'B',
    status: 'blocked',
    area: 'live-ui-hit-test-and-overlay-state',
    question:
      'What concrete overlay state, hit list, selected panel, target flags, manager pointer and UI event handlers exist during mouse and hotbar actions?',
    blocker:
      'Static branch tables and sentinel gates are closed, but live UI object graphs, hit counts, panel children and callback effects were not observed.',
    staticClosure:
      'Synthetic branch fixtures fix route decisions, child offsets, shared-tail entry and helper addresses without inventing live targets or side effects.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R03',
    grade: 'A/B',
    status: 'blocked',
    area: 'live-hotbar-skill-data-and-state',
    question:
      'What actual shortcut entries, learned-skill records, cooldown vector entries, active-cast state and prerequisite values populate live hotbar/client structures?',
    blocker:
      'Array strides, address arithmetic and bounded scans are byte-verified, but no live memory snapshot or server/client state trace was collected.',
    staticClosure:
      'Models use explicit arrays/records and isolate index, sentinel, signed-level and scan-limit behavior; unobserved live data is not assumed.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R04',
    grade: 'B',
    status: 'blocked',
    area: 'transport-timecode-and-packet-delivery',
    question:
      'How do timecode reads, null transport, socket sends, queue write/commit races, retransmission and packet loss behave in original processes?',
    blocker:
      'Client frame bytes and server queue arithmetic are verified statically, but transport presence, timecode evolution, queue concurrency and online delivery were not executed or captured.',
    staticClosure:
      'Fixtures preserve exact frame bytes, 532-byte record arithmetic and explicitly mark producer-unwritten values; no delivery or ordering guarantee is claimed.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R05',
    grade: 'B',
    status: 'blocked',
    area: 'server-sender-upstream-data-and-recipients',
    question:
      'How are shortcut tables populated and resolved, which object/session state supplies sender fields, and which recipients receive each shortcut packet in a live zone?',
    blocker:
      'Constructor/sender spans, direct callers and field offsets are exact, but upstream table lookup, state population and recipient routing were not dynamically traced.',
    staticClosure:
      'Sender models take explicit table/lookup inputs and preserve field offsets, zero-fill and loop bounds without assuming live recipient semantics.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R06',
    grade: 'B',
    status: 'blocked',
    area: 'unchecked-index-null-pointer-and-ub-boundaries',
    question:
      'What are the live fault, memory-safety and gameplay consequences of server slot indices beyond 100, mouse button indices outside 1..3, and null manager/HUD/panel/transport pointers?',
    blocker:
      'The missing guards are visible statically, but no original-code execution, fuzz trace or memory inspection was performed.',
    staticClosure:
      'Models surface unchecked slot index 101 and out-of-range button writes explicitly and keep null/missing pointers as gated synthetic outcomes rather than runtime claims.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R07',
    grade: 'A',
    status: 'blocked',
    area: 'producer-unwritten-wire-bytes',
    question:
      'What bytes actually appear on the wire for change-list text-null +16..+143, change-item alignment +22..+23 and null-transport client timecode +6..+7?',
    blocker:
      'The producer does not initialize those ranges; zero and 0xa5 fixtures isolate that fact, but real stack/heap residue and online frames were not captured.',
    staticClosure:
      'Artifacts explicitly identify every uninitialized range and never treat seeded-zero fixtures as proof of live zero bytes.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R08',
    grade: 'B',
    status: 'blocked',
    area: 'downstream-ui-gameplay-effects',
    question:
      'Which animation, camera, skill acceptance/rejection, cooldown UI, target action, blank-ground interaction and panel/world effects follow each input route in a live client/server pair?',
    blocker:
      'Dispatch targets and gate outcomes are fixed, but downstream callbacks and live state transitions were not decompiled/executed as end-to-end behavior.',
    staticClosure:
      'Findings stop at anchored helper targets, error codes and explicit branch outcomes; downstream gameplay behavior remains outside E130.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E130-R09',
    grade: 'C',
    status: 'blocked',
    area: 'route-units-web-and-static-only-boundary',
    question:
      'Which route units should consume E130, how should Web implement the contracts, and can these artifacts support runtime/online/production-equivalence claims?',
    blocker:
      'Issue #83 body and route-to-unit mapping are unavailable locally; no product/Web code was changed, and no original binary, service, capture or browser acceptance was run.',
    staticClosure:
      'Route proposals use route IDs with unitIds=null and remain B-partial; every artifact keeps staticOnly=true/runtimeClaim=false and publication is confined to static evidence.',
    staticOnly: true,
    runtimeClaim: false,
  },
];

const acceptanceTargets = [
  'Verify all 23 frozen dependencies byte-for-byte and confirm prior evidence summaries, static boundaries and E95/E118 protocol baselines remain preserved.',
  'Verify client PE32 and server ELF32 headers/segments/sections, all required full-span hashes, byte anchors, tables, direct-call target sets and constructor scans.',
  'Verify low/high opcode dispatch, wrapper call targets, 127/133-entry table extents, panel jump targets and RMB-up class/jump tables.',
  'Replay WNDPROC mouse flag/button/vtable routes, movement threshold, click/double-click/wheel outcomes, RMB-down paths and panel shared-tail cases.',
  'Replay hotbar digit Shift/Ctrl/wrap matrix, direct setter rejection/same-page behavior, PageUp/PageDown gates, layout addresses and refresh page ranges.',
  'Replay 0x00a5 reset plus 0x004e/0x008d/0x018b/0x018c string/raw/gathering/mapping/OOB slot models.',
  'Replay skill-gate ordered outcomes, all error codes and special UI event, prerequisite equal/low/131-limit/signed fixtures and layout constants.',
  'Replay client 0x8002/0x8007 frames including signed guard, little-endian opcodes, 12-byte wire shape and null-transport unwritten timecode.',
  'Replay all five server constructors, exact headers/timecode/copy/commit calls, queue slot 0/1/149999 arithmetic and shortcut sender loops/unwritten ranges.',
  'Emit exactly five deterministic byte-readback artifacts with strict key profiles, no manifest self-hash, no evidence manifest hash, no unexpected/symlink/non-regular entries, and maintain B-partial/staticOnly/runtimeClaim boundaries.',
];

const implementationRequirements = [
  'Preserve the seven mouse-flag mappings, button 1/2/3 naming and vtable routes +0x14/+0x18/+0x1c/+0x20/+0x24; validate any Web button index before indexing a three-byte state table.',
  'Implement mouse movement threshold exactly as signed dx>10 OR abs(dy)>10; do not make dx symmetric, and preserve right-held/left-without-Shift derivations.',
  'Preserve RMB-down ground/self/category/0x200/panel gates and RMB-up 0x200..0x2000 plus 16-byte class mapping; route unknown values to 0x47a0af and class 1 to 0x47a048.',
  'Keep panel cases 0..11 and 18 child-pointer dispatch distinct from cases 12..17, while ensuring every in-range case still enters shared tail 0x519c7c.',
  'Implement digit shortcuts without collapsing modifiers: Shift sets page only with manager/HUD, Ctrl respects wrap and modulo 10, plain digits read current page, and slot=page*10+digit.',
  'Preserve page setter bounds [0,10), same-page no-op, PageUp/PageDown wrap/flip gates and slot-refresh current/next-page modulo-10 ranges.',
  'Model hotbar storage as 100 active slots over 101 provisioned entries with exact addresses/strides; Web accessors must reject slot indices outside 0..99 even where the original static handler lacks a bound.',
  'Preserve incoming handler semantics: 0x00a5 clears 101 kinds/data; 0x004e/0x008d/0x018c string kind 0xffff uses exact packet offsets; 0x008d kind-0 data zero; 0x018b non-0xfffe data zero; 0x018c gathering mapping originates at packet +0x14/+0x18/+0x19.',
  'Enforce server slot index guard in any reimplementation because the four incoming helpers otherwise write unchecked at index 101 and beyond.',
  'Preserve skill-gate order and messages/codes: log 0x4a, silent blocked/not-found/same-active/cooldown, errors 0xa8/0x9c/0x6b/0xaa, special-range UI event, four prerequisites, signed required level and scan limit 131 with stride 0x58.',
  'Keep client 0x8002 strictly guarded by signed state>100 and 0x8007 unconditional; use little-endian magic/length/opcode/timecode/selfId/argument layout and define an explicit policy for null-transport timecode.',
  'Keep all five constructors on magic 0xb38c, declared+4 wire length, exact opcode/declared values, uint16 timecode at 0x083e982c, 532-byte queue stride and memcpy/commit targets.',
  'Keep change-list sender uninitialized semantics explicit: text-null +16..+143 and item alignment +22..+23 are not producer-written; tests must not conflate zero-seeded fixtures with guaranteed wire zeroes.',
  'Keep player senders at begin-packet 10 zero bytes, loop 0..99, per-entry 0x94/0x9c zero-fill, and exact field offsets including 0x018c second dword/byteA/byteB/text.',
  'Preserve frozen E102/E118/E95 dependencies and all prior report/evidence identities; do not rewrite old residuals or infer broader handler/reachability closure from E130.',
  'Keep Issue #83/route unit mapping unresolved (`unitIds: null`), maintain all three route proposals at B-partial and never promote shared documentation, Web integration or runtime claims from this static round.',
];

const residualByGrade = residuals.reduce((counts, entry) => {
  counts[entry.grade] = (counts[entry.grade] ?? 0) + 1;
  return counts;
}, {});
const residualSummary = {
  total: residuals.length,
  status: residuals.every((entry) => entry.status === 'blocked')
    ? 'all-blocked'
    : 'mixed',
  byGrade: residualByGrade,
  ids: residuals.map((entry) => entry.id),
  allStaticOnly: residuals.every((entry) => entry.staticOnly === true),
  allRuntimeClaimFalse: residuals.every((entry) => entry.runtimeClaim === false),
};

function compactSlotModel(model) {
  return {
    opcode: model.opcode ?? null,
    slotIndex: model.slotIndex ?? null,
    withinProvisionedArray: model.withinProvisionedArray ?? null,
    withinActiveRange: model.withinActiveRange ?? null,
    uncheckedOutOfRangeWrite: model.uncheckedOobWrite ?? null,
    finalKind: model.finalKind ?? null,
    finalData: model.finalData ?? null,
    gatheringBefore: model.gatherBefore ?? null,
    gatheringAfter: model.gatherAfter ?? null,
    stringHex: model.stringHex ?? null,
    ready: model.ready ?? null,
    refreshCalled: model.refreshCalled ?? null,
    trace: model.trace ?? [],
  };
}

const slotGoldenFixtures = {
  offsets: slotModelFixtures.offsets,
  reset: slotModelFixtures.reset,
  op004eString: compactSlotModel(slot004eStringModel),
  op004eRaw: compactSlotModel(slot004eRawModel),
  op008dString: compactSlotModel(slot008dStringModel),
  op008dZero: compactSlotModel(slot008dZeroModel),
  op008dMapped: compactSlotModel(slot008dMappedModel),
  op018bMapped: compactSlotModel(slot018bMappedModel),
  op018bThreshold: compactSlotModel(slot018bThresholdModel),
  op018bOther: compactSlotModel(slot018bOtherModel),
  op018cString: compactSlotModel(slot018cStringModel),
  op018cGather: compactSlotModel(slot018cGatherModel),
  op018cOther: compactSlotModel(slot018cOtherModel),
  slot100: compactSlotModel(slot100Model),
  refreshAbsent: slotModelFixtures.refreshAbsent,
  oob: slotModelFixtures.oob,
};

const skillGateGoldenFixtures = {
  layout: skillGateFixtures.layout,
  outcomes: skillGateFixtures.outcomes,
  selected: skillGateFixtures.selected,
};

const goldenFixtures = {
  wndproc: wndprocModelFixtures,
  mouse: mouseModelFixtures,
  hotbar: hotbarModelFixtures,
  incomingSlots: slotGoldenFixtures,
  skillGate: skillGateGoldenFixtures,
  clientFrames: clientFrameFixtures,
  serverConstructors: constructorFixtures,
  serverSenders: serverProtocolFixtures,
};

const inputContract = {
  mouseFlagRules: MODEL_CONSTANTS.mouseFlagRules,
  buttonMap: MODEL_CONSTANTS.mouseButtonMap,
  mouseMoveThreshold: MODEL_CONSTANTS.mouseMoveThreshold,
  vtableRoutes: wndprocModelFixtures.routes,
  flagFixtures: {
    all: wndprocModelFixtures.mouseFlagsAll,
    rawOnly: wndprocModelFixtures.mouseFlagsRawOnly,
    none: wndprocModelFixtures.mouseFlagsNone,
  },
  buttonFixtures: {
    set: wndprocModelFixtures.buttonSet,
    clear: wndprocModelFixtures.buttonClear,
    outOfRange: wndprocModelFixtures.buttonOutOfRange,
  },
  moveFixtures: mouseModelFixtures.threshold,
  clickDownUpDouble: {
    down: mouseModelFixtures.down,
    up: mouseModelFixtures.up,
    dbl: mouseModelFixtures.dbl,
  },
  wheelFixtures: mouseModelFixtures.wheel,
  panelDispatch: {
    jumpTableAddress: '0x00519cd0',
    jumpTableBytes: 76,
    targets: panelJumpTargets.map((address) => hex(address)),
    cases: mouseModelFixtures.panel,
    sharedTail: '0x00519c7c',
  },
  rmbDown: mouseModelFixtures.rmbDown,
  rmbUp: {
    jumpTableAddress: '0x0047a0b8',
    classTableAddress: '0x0047a0c4',
    jumpTargets: rmbUpJumpTargets.map((address) => hex(address)),
    classEntries: rmbUpClassBytes,
    fixtures: mouseModelFixtures.rmbUp,
  },
};

const hotbarContract = {
  layout: hotbarModelFixtures.layout,
  digitMatrix: hotbarModelFixtures.digit,
  directPageSetter: hotbarModelFixtures.setter,
  pageWrappers: hotbarModelFixtures.pages,
  refresh: hotbarModelFixtures.refresh,
};

const incomingSlotContract = {
  dispatchMapping: {
    '0x004e': { target: '0x0045cd43', role: 'direct-player-shortcut-handler' },
    '0x008d': { target: '0x0045dfa9', wrapperTarget: '0x00465d80', role: 'change-shortcut-handler' },
    '0x00a5': { target: '0x0045cce3', role: 'reset-handler' },
    '0x018b': { target: '0x0045ef1d', wrapperTarget: '0x00465eb0', role: 'change-shortcut-item-handler' },
    '0x018c': { target: '0x0045e6f6', wrapperTarget: '0x00465c60', role: 'player-shortcut97-handler' },
  },
  fieldOffsets: slotModelFixtures.offsets,
  reset: slotModelFixtures.reset,
  branches: {
    op004eString: slotGoldenFixtures.op004eString,
    op004eRaw: slotGoldenFixtures.op004eRaw,
    op008dString: slotGoldenFixtures.op008dString,
    op008dZero: slotGoldenFixtures.op008dZero,
    op008dMapped: slotGoldenFixtures.op008dMapped,
    op018bMapped: slotGoldenFixtures.op018bMapped,
    op018bThreshold: slotGoldenFixtures.op018bThreshold,
    op018bOther: slotGoldenFixtures.op018bOther,
    op018cString: slotGoldenFixtures.op018cString,
    op018cGather: slotGoldenFixtures.op018cGather,
    op018cOther: slotGoldenFixtures.op018cOther,
  },
  indexBoundary: {
    provisionedSlotCount: 101,
    activeSlotCount: 100,
    slot100: slotGoldenFixtures.slot100,
    outOfBounds101: slotGoldenFixtures.oob,
  },
  refreshAbsent: slotGoldenFixtures.refreshAbsent,
};

const skillGateContract = {
  layout: skillGateFixtures.layout,
  validationOrder: [
    'selfSpawnId == currentSpawnId else log 0x4a',
    'blockedMaskWord & 0x00043a8f == 0 else silent return',
    'skillId in 0xfde9..0xfffe -> call 0x004f7f40 and optional UI event 0x004fa150',
    'normal skillId -> call 0x004fac70 else silent not-found',
    'targetFlagWord & 0x8000 == 0 else error 0xa8',
    'active cast same -> silent; different -> error 0x9c',
    'cooldown result 2 -> silent',
    'targetId==0 && mode in {4,5} -> error 0x6b',
    'scan all four prerequisites with signed level and <=131 learned entries else error 0xaa',
    'success -> call 0x00450b60 for client frame 0x8007',
  ],
  specialRange: { min: '0xfde9', max: '0xfffe', lookupHelper: '0x004f7f40' },
  errorCodes: {
    selfMismatchLog: '0x0000004a',
    targetBlocked: '0x000000a8',
    activeDifferent: '0x0000009c',
    targetlessMode: '0x0000006b',
    prerequisite: '0x000000aa',
  },
  outcomes: skillGateFixtures.outcomes,
  errorsAndSpecialEvent: skillGateGoldenFixtures.selected,
  prerequisiteScan: {
    slotCount: 4,
    requiredLevel: 'signed byte at +0x10',
    learnedStride: '0x58',
    scanLimit: 131,
    fixtures: {
      absent: skillGateResults.prereqAbsent,
      low: skillGateResults.prereqLow,
      boundaryEqual: skillGateResults.prereqBoundaryEqual,
      scan130: skillGateResults.prereqScan130,
      scanBeyond131: skillGateResults.prereqScanBeyond131,
    },
  },
};

const clientProtocolContract = {
  commonFrame: {
    magic: '0xb38c',
    declaredLength: 8,
    wireLength: 12,
    timecodeOffset: 6,
    selfIdOffset: 8,
    argumentOffset: 10,
  },
  selectTarget: {
    opcode: '0x8002',
    opcodeWireHex: '0280',
    guard: 'signed state > 100',
    builder: '0x004502c0',
    fixture: clientFrameFixtures.select101,
  },
  cast: {
    opcode: '0x8007',
    opcodeWireHex: '0780',
    guard: 'unconditional',
    builder: '0x00450b60',
    fixture: clientFrameFixtures.castAlways,
  },
  transportBoundary: {
    absent: clientFrameFixtures.castNullTransport,
    unwrittenRange: { wireOffset: 6, bytes: 2 },
  },
};

const serverProtocolContract = {
  commonHeader: {
    magic: '0xb38c',
    wireFormula: 'declaredLength + 4',
    timecodeAddress: '0x083e982c',
    copyTarget: '0x08065150',
    commitTarget: '0x08067a68',
  },
  constructors: serverProtocolFixtures.constructors,
  constructorScan: constructorSpanEvidence,
  queue: {
    root: '0x083fd6c0',
    recordBase: '0x083fd6cc',
    stride: 532,
    wireOffset: 4,
    slotAddresses: serverProtocolFixtures.slotAddresses,
  },
  changeListSender: serverProtocolFixtures.sendChangeShortcutList,
  changeListItemSender: serverProtocolFixtures.sendChangeShortcutListItem,
  playerShortcutSender: serverProtocolFixtures.sendPlayerShortcut,
  playerShortcut97Sender: serverProtocolFixtures.sendPlayerShortcut97,
};

const binaryContract = {
  canonicalBinaries: [dependencyById.client, dependencyById.zoned],
  clientPe: {
    header: clientHeader,
    sections: clientSectionEvidence,
  },
  serverElf: {
    header: elfHeader,
    programHeaders: elfSegments,
    executableLoadSegments,
    writableDataLoadSegment,
    bssStart: hex(bssStart),
    dataVaddrEnd: hex(dataVaddrEnd),
    sections: serverSectionEvidence,
  },
  functionSpans: functionEvidence,
  byteAnchors: byteAnchorEvidence,
  tables: tableEvidence,
  dispatch: {
    inputVtablePointers: inputVtablePointers.map((address) => hex(address)),
    lowOpcodeMappings,
    highOpcodeMappings,
    wrapperResolutions: wrapperResolutions.map((entry) => ({
      name: entry.name,
      address: hex(entry.address),
      target: hex(entry.target),
    })),
    panelJumpTargets: panelJumpTargets.map((address) => hex(address)),
    rmbUpJumpTargets: rmbUpJumpTargets.map((address) => hex(address)),
    rmbUpClassBytes,
  },
  directCallSets: callScanEvidence,
  constructorScan: constructorSpanEvidence,
};

const dependencyContract = {
  verifiedDependencies: dependencyEvidence,
  crossChecks: dependencyCrossChecks,
};

const summaryCounts = {
  dependencies: dependencyEvidence.length,
  clientSections: clientSectionEvidence.length,
  serverTargetSections: serverSectionEvidence.length,
  functionSpans: functionEvidence.length,
  byteAnchors: byteAnchorEvidence.length,
  tables: tableEvidence.length,
  directCallTargets: callScanEvidence.length,
  directCallEdges: callScanEvidence.reduce((sum, entry) => sum + entry.count, 0),
  constructors: constructorSpanEvidence.length,
  findings: findings.length,
  corrections: corrections.length,
  residuals: residuals.length,
  routeStatusProposals: routeStatusProposals.length,
  acceptanceTargets: acceptanceTargets.length,
  implementationRequirements: implementationRequirements.length,
  deterministicModelFamilies: 8,
};

const contractDocument = {
  schema: 'gayax-e130-input-hotkeys-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  evidenceBoundary,
  routeContract,
  scope,
  binaryContract,
  inputContract,
  hotbarContract,
  incomingSlotContract,
  skillGateContract,
  clientProtocolContract,
  serverProtocolContract,
  dependencyContract,
  findings,
  corrections,
  goldenFixtures,
  acceptanceTargets,
  implementationRequirements,
  residuals: residualSummary,
  readonlyBoundary,
};

const residualsDocument = {
  schema: 'gayax-e130-input-hotkeys-residuals-v1',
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
    byGrade: residualByGrade,
    liveRuntimeAvailable: false,
    reasonCodes: [
      'no-original-code-execution',
      'no-live-capture',
      'no-live-ui-or-input-state',
      'no-live-skill-hotbar-data',
      'producer-unwritten-bytes-unobserved',
      'transport-and-queue-concurrency-unobserved',
      'unchecked-index-and-null-boundaries-unexecuted',
      'issue-body-and-route-unit-map-unavailable',
      'web-integration-unobserved',
    ],
  },
};

const schemaDocument = {
  schema: 'gayax-e130-input-hotkeys-schema-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  description:
    'Static client input routing, hotbar and shortcut handler, skill gate/prerequisite, client/server shortcut framing and queue contract, deterministic evidence, residuals, and readback manifest for E130.',
  requiredTopLevelFiles: OUTPUT_NAMES,
  profiles: {
    'contract.json': [
      'schema',
      'schemaVersion',
      'round',
      'evidenceBoundary',
      'routeContract',
      'scope',
      'binaryContract',
      'inputContract',
      'hotbarContract',
      'incomingSlotContract',
      'skillGateContract',
      'clientProtocolContract',
      'serverProtocolContract',
      'dependencyContract',
      'findings',
      'corrections',
      'goldenFixtures',
      'acceptanceTargets',
      'implementationRequirements',
      'residuals',
      'readonlyBoundary',
    ],
    'evidence.json': [
      'schema',
      'schemaVersion',
      'round',
      'scope',
      'staticOnly',
      'runtimeClaim',
      'dependencies',
      'binaryEvidence',
      'deterministicModels',
      'findings',
      'corrections',
      'routeStatusProposals',
      'acceptanceTargets',
      'implementationRequirements',
      'residuals',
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
      'report',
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
    reportArtifactTableVerified: true,
    reportIdentityReadbackRequired: true,
    oldReportPathAbsentRequired: true,
    manifestExcludesSelf: true,
    evidenceExcludesManifestHash: true,
    unexpectedTopLevelEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    routeUnitIdsMustRemainNull: true,
    runtimeClaimMustRemainFalse: true,
    staticOnlyMustRemainTrue: true,
  },
};

const evidenceDocument = {
  schema: 'gayax-e130-input-hotkeys-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  scope,
  staticOnly: true,
  runtimeClaim: false,
  dependencies: dependencyEvidence,
  binaryEvidence: {
    clientPe: {
      header: clientHeader,
      sections: clientSectionEvidence,
    },
    serverElf: {
      header: elfHeader,
      programHeaders: elfSegments,
      executableLoadSegments,
      writableDataLoadSegment,
      sections: serverSectionEvidence,
      bssStart: hex(bssStart),
      dataVaddrEnd: hex(dataVaddrEnd),
    },
    functionSpans: functionEvidence,
    byteAnchors: byteAnchorEvidence,
    tables: tableEvidence,
    dispatch: {
      inputVtablePointers: inputVtablePointers.map((address) => hex(address)),
      lowOpcodeMappings,
      highOpcodeMappings,
      wrapperResolutions: wrapperResolutions.map((entry) => ({
        name: entry.name,
        address: hex(entry.address),
        target: hex(entry.target),
      })),
      panelJumpTargets: panelJumpTargets.map((address) => hex(address)),
      rmbUpJumpTargets: rmbUpJumpTargets.map((address) => hex(address)),
      rmbUpClassBytes,
    },
    directCallScan: callScanEvidence,
    constructorScan: constructorSpanEvidence,
  },
  deterministicModels: {
    caveat:
      'These fixtures are deterministic in-script interpretations anchored to PE32/ELF32 spans, tables, anchors and frozen prior evidence; they are not original client/server execution and do not create a runtime claim.',
    constants: MODEL_CONSTANTS,
    fixtures: goldenFixtures,
    approximationNotes: [
      'Client and server transports, UI managers, HUDs, panel children, shortcut tables, learned-skill records and cooldown/active-cast vectors are synthetic state fixtures, not live process probes.',
      'Zero-seeded wire fixtures make expected payload fields readable, but producer-unwritten ranges must not be interpreted as guaranteed zeros.',
      'The prerequisite model sign-extends the stored required-level byte and scans indices 0..130 with stride 0x58; x86 memory layout is modeled as explicit synthetic records.',
      'No original code, network stack, remote service, queue consumer or Web input handler was executed.',
    ],
    modelCoverage: [
      'WNDPROC mouse flags, button map/state, vtable routes, movement threshold and mouse click/wheel dispatch',
      'RMB-down target/panel decisions, panel cases/shared tail and RMB-up class-table mapping',
      'Hotbar page/digit/modifier/wrap matrix, direct setter, wrappers and refresh ranges',
      'Incoming 0x00a5 reset and 0x004e/0x008d/0x018b/0x018c string/raw/gathering/mapping/index boundaries',
      'Skill gate ordered outcomes, error codes, special-range UI event and four-prerequisite scan limits',
      'Client 0x8002/0x8007 frame guard, endianness, payload fields and null-transport range',
      'Five server constructors, queue slot arithmetic and header/timecode/copy/commit bytes',
      'Server change-list/item/player shortcut sender zero-fill, field offsets, loops and unwritten ranges',
    ],
  },
  findings,
  corrections,
  routeStatusProposals,
  acceptanceTargets,
  implementationRequirements,
  residuals,
  assertions,
  summary: {
    assertionCount: assertionSummaryBeforeEvidence.total,
    passedAssertions: assertionSummaryBeforeEvidence.passed,
    failedAssertionCount: assertionSummaryBeforeEvidence.failed,
    failedAssertionIds: assertionSummaryBeforeEvidence.failedIds,
    uniqueAssertionIds: assertionSummaryBeforeEvidence.uniqueIds,
    ...summaryCounts,
    staticOnly: true,
    runtimeClaim: false,
    status: ROUND.status,
  },
  readonlyBoundary,
};

function assertExactKeys(label, value, expectedKeys) {
  const actualKeys = Object.keys(value);
  if (!isDeepStrictEqual(actualKeys, expectedKeys)) {
    throw new Error(
      `${label} keys mismatch: ${JSON.stringify(
        { actualKeys, expectedKeys },
        null,
        2,
      )}`,
    );
  }
}

assertExactKeys('schema.json', schemaDocument, [
  'schema',
  'schemaVersion',
  'evidenceId',
  'description',
  'requiredTopLevelFiles',
  'profiles',
  'constraints',
]);
assertExactKeys(
  'contract.json',
  contractDocument,
  schemaDocument.profiles['contract.json'],
);
assertExactKeys(
  'evidence.json',
  evidenceDocument,
  schemaDocument.profiles['evidence.json'],
);
assertExactKeys(
  'residuals.json',
  residualsDocument,
  schemaDocument.profiles['residuals.json'],
);
if (
  !isDeepStrictEqual(residualsDocument.residuals, residuals)
  || residualsDocument.staticOnly !== true
  || residualsDocument.runtimeClaim !== false
  || evidenceDocument.staticOnly !== true
  || evidenceDocument.runtimeClaim !== false
  || evidenceDocument.round.status !== 'B-partial'
  || residualsDocument.status !== 'B-partial'
  || contractDocument.round.status !== 'B-partial'
  || ROUND.issue !== 83
) {
  throw new Error(
    'static-only, runtime-claim, B-partial, or issue boundary failed',
  );
}
for (const residual of residualsDocument.residuals) {
  if (
    residual.staticOnly !== true
    || residual.runtimeClaim !== false
    || residual.status !== 'blocked'
    || typeof residual.id !== 'string'
    || typeof residual.question !== 'string'
    || typeof residual.blocker !== 'string'
    || typeof residual.staticClosure !== 'string'
  ) {
    throw new Error(
      `invalid residual contract: ${JSON.stringify(residual, null, 2)}`,
    );
  }
}
if (
  !isDeepStrictEqual(
    routeStatusProposals.map((entry) => entry.route),
    ROUND.primaryRoutes,
  )
  || routeStatusProposals.some(
    (entry) =>
      entry.unitIds !== null
      || entry.from !== 'B-partial'
      || entry.to !== 'B-partial'
      || entry.action !== 'maintain',
  )
  || routeContract.unitIds !== null
  || !isDeepStrictEqual(routeContract.relatedRoutesUnchanged, ROUND.relatedRoutes)
  || routeContract.proposalOnly !== true
) {
  throw new Error('route proposal boundary failed');
}
if (
  evidenceDocument.summary.assertionCount !== assertionSummaryBeforeEvidence.total
  || evidenceDocument.summary.passedAssertions !== assertionSummaryBeforeEvidence.passed
  || evidenceDocument.summary.failedAssertionCount !== 0
  || evidenceDocument.summary.uniqueAssertionIds !==
    assertionSummaryBeforeEvidence.uniqueIds
) {
  throw new Error('evidence assertion summary mismatch');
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

const schemaText = stableJson(schemaDocument);
const contractText = stableJson(contractDocument);
const evidenceText = stableJson(evidenceDocument);
const residualsText = stableJson(residualsDocument);
const computedTexts = new Map([
  ['schema.json', schemaText],
  ['contract.json', contractText],
  ['evidence.json', evidenceText],
  ['residuals.json', residualsText],
]);

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptTextForIdentity = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: scriptTextForIdentity.endsWith('\n')
    ? scriptTextForIdentity.split('\n').length - 1
    : scriptTextForIdentity.split('\n').length,
  sha256: sha256(scriptBuffer),
};

const reportArtifactIdentities = [
  scriptIdentity,
  ...OUTPUT_NAMES
    .filter((fileName) => fileName !== 'manifest.json')
    .map((fileName) => {
      const identity = identityForText(computedTexts.get(fileName));
      return {
        path: `${outputDirectoryRelative}/${fileName}`,
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      };
    }),
].map((identity) => ({
  path: identity.path,
  bytes: identity.bytes,
  lines: identity.lines,
  sha256: identity.sha256,
}));

function inspectReportArtifactTable() {
  const structuralErrors = [];
  if (!reportInspection.existsRegular) {
    structuralErrors.push('report-missing-or-nonregular');
  }
  if (!reportInspection.identityValid) {
    structuralErrors.push('report-identity-invalid');
  }
  if (!reportInspection.readbackMatches) {
    structuralErrors.push('report-readback-mismatch');
  }
  if (!reportContentAligned) {
    structuralErrors.push('report-content-mismatch');
  }
  if (!oldReportInspection.absent) {
    structuralErrors.push('old-report-path-present');
  }
  const artifactErrors = [];
  if (structuralErrors.length !== 0 || reportInspection.text === null) {
    return {
      matched: false,
      structuralErrors,
      artifactErrors,
      verifiedArtifacts: 0,
      expectedArtifacts: reportArtifactIdentities.length,
    };
  }

  const expectedByPath = new Map(
    reportArtifactIdentities.map((entry) => [entry.path, entry]),
  );
  const rowsByPath = new Map();
  const rowPattern =
    /^\|\s*`([^`]+)`\s*\|\s*([\d,]+)\s*\|\s*([\d,]+)\s*\|\s*`([0-9a-f]{64})`\s*\|$/;
  for (const line of reportInspection.text.split(/\r?\n/)) {
    const match = rowPattern.exec(line.trim());
    if (!match || !expectedByPath.has(match[1])) continue;
    const rows = rowsByPath.get(match[1]) ?? [];
    rows.push({
      path: match[1],
      bytes: Number(match[2].replaceAll(',', '')),
      lines: Number(match[3].replaceAll(',', '')),
      sha256: match[4],
    });
    rowsByPath.set(match[1], rows);
  }

  let verifiedArtifacts = 0;
  for (const expected of reportArtifactIdentities) {
    const rows = rowsByPath.get(expected.path) ?? [];
    if (rows.length !== 1) {
      artifactErrors.push({
        path: expected.path,
        code:
          rows.length === 0
            ? 'artifact-row-missing'
            : 'artifact-row-duplicate',
        rowCount: rows.length,
      });
      continue;
    }
    const row = rows[0];
    const mismatchedFields = ['bytes', 'lines', 'sha256'].filter(
      (field) => row[field] !== expected[field],
    );
    if (mismatchedFields.length !== 0) {
      artifactErrors.push({
        path: expected.path,
        code: 'artifact-row-mismatch',
        fields: mismatchedFields,
        expected: {
          bytes: expected.bytes,
          lines: expected.lines,
          sha256: expected.sha256,
        },
        actual: row,
      });
      continue;
    }
    verifiedArtifacts += 1;
  }

  return {
    matched:
      structuralErrors.length === 0
      && artifactErrors.length === 0
      && verifiedArtifacts === reportArtifactIdentities.length,
    structuralErrors,
    artifactErrors,
    verifiedArtifacts,
    expectedArtifacts: reportArtifactIdentities.length,
  };
}

const reportArtifactGate = inspectReportArtifactTable();
if (reportArtifactGate.structuralErrors.length !== 0) {
  throw new Error(
    JSON.stringify(
      {
        code: 'E130_REPORT_STRUCTURAL_GATE_FAILED',
        reportArtifactGate,
      },
      null,
      2,
    ),
  );
}
if (!reportArtifactGate.matched && !writeMode) {
  throw new Error(
    JSON.stringify(
      {
        code: 'E130_REPORT_ARTIFACT_GATE_FAILED',
        message:
          'Report artifact rows do not match the current script and content JSON artifacts. Run --write after synchronizing the report.',
        reportArtifactGate,
      },
      null,
      2,
    ),
  );
}

const manifestDocument = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e130-input-hotkeys-manifest-v1',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  schema: manifestEntry(`${outputDirectoryRelative}/schema.json`, schemaText),
  contract: manifestEntry(`${outputDirectoryRelative}/contract.json`, contractText),
  evidence: manifestEntry(`${outputDirectoryRelative}/evidence.json`, evidenceText),
  residuals: manifestEntry(`${outputDirectoryRelative}/residuals.json`, residualsText),
  report: {
    path: reportInspection.identity.path,
    bytes: reportInspection.identity.bytes,
    lines: reportInspection.identity.lines,
    sha256: reportInspection.identity.sha256,
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedTopLevelEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    reportArtifactTableVerified: true,
    reportIdentityIncluded: true,
    reportIdentityReadbackRequired: true,
    oldReportPathAbsentRequired: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary,
};
assertExactKeys(
  'manifest.json',
  manifestDocument,
  schemaDocument.profiles['manifest.json'],
);
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
if (reportInspection.text.includes(manifestHash)) {
  throw new Error('report unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const textNames = [...computedTexts.keys()];
if (
  textNames.length !== OUTPUT_NAMES.length
  || !isDeepStrictEqual(textNames, [...OUTPUT_NAMES])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify(
      { textNames, OUTPUT_NAMES },
      null,
      2,
    )}`,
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
  const dirents = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = dirents
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = dirents
    .filter(
      (entry) =>
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile()),
    )
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entries.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries,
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
  if (
    !afterWrite.exists
    || afterWrite.missingExpectedEntries.includes(fileName)
  ) {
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

const reportAfterWrite = inspectReportFile(reportPath, reportRelativePath);
const oldReportAfterWrite = inspectPathAbsence(oldReportPath);
const reportReadback = {
  path: reportRelativePath,
  expectedBytes: manifestDocument.report.bytes,
  expectedLines: manifestDocument.report.lines,
  expectedSha256: manifestDocument.report.sha256,
  bytes: reportAfterWrite.identity?.bytes ?? null,
  lines: reportAfterWrite.identity?.lines ?? null,
  sha256: reportAfterWrite.identity?.sha256 ?? null,
  existsRegular: reportAfterWrite.existsRegular,
  byteExact: Boolean(
    reportAfterWrite.buffer
    && reportInspection.buffer
    && reportAfterWrite.buffer.equals(reportInspection.buffer),
  ),
  manifestIdentityMatches: Boolean(
    reportAfterWrite.identity
    && reportAfterWrite.identity.path === manifestDocument.report.path
    && reportAfterWrite.identity.bytes === manifestDocument.report.bytes
    && reportAfterWrite.identity.lines === manifestDocument.report.lines
    && reportAfterWrite.identity.sha256 === manifestDocument.report.sha256,
  ),
  oldPathAbsent: oldReportAfterWrite.absent,
  matched: false,
};
reportReadback.matched =
  reportReadback.existsRegular
  && reportReadback.byteExact
  && reportReadback.manifestIdentityMatches
  && reportReadback.oldPathAbsent;

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation =
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0
  || !reportReadback.matched;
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
          report: reportReadback,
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
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    reportChecked: 1,
    reportMatched: reportReadback.matched ? 1 : 0,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  report: {
    ...reportReadback,
    artifactRowsExpected: reportArtifactGate.expectedArtifacts,
    artifactRowsVerified: reportArtifactGate.verifiedArtifacts,
    artifactRowsMatched: reportArtifactGate.matched,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts: summaryCounts,
};

process.stdout.write(`${stableJson(result)}`);
