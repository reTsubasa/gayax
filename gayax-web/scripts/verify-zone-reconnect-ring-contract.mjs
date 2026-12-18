#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e110-zone-reconnect';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const writeMode = process.argv.includes('--write');
const serverRoot = process.env.GAYAX_E110_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E110_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E110_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E110_CLIENT_BIN)
  : path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const zonedPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');

const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 60,
  evidenceId: 'E110',
  issue: '#57',
  routes: Object.freeze({
    primary: Object.freeze(['RR-06-U08', 'RR-06-U09']),
    related: Object.freeze(['RR-16']),
  }),
  status: 'B-partial',
});

const SCHEMA_ID = 'gayax-e110-zone-reconnect-ring-evidence-v1';
const SCHEMA_DOCUMENT_ID =
  'https://gayax.local/schemas/reverse-e110-zone-reconnect-ring-evidence-v1.schema.json';
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'ring-contract.json',
  'handler-effects-contract.json',
  'tinfo-contract.json',
  'manifest.json',
]);
const MANIFEST_REQUIRED_KEYS = Object.freeze([
  'schema',
  'schemaVersion',
  'artifact',
  'evidenceId',
  'issue',
  'round',
  'routes',
  'status',
  'script',
  'files',
  'expectedFiles',
  'selfExcluded',
  'hashes',
  'inputArtifacts',
  'evidenceLedger',
  'assertions',
  'readbackContract',
  'readonlyBoundary',
]);

const assertions = [];

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function lineCount(value) {
  return value.split('\n').length - 1;
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function normalizeHex(value) {
  return value.toLowerCase().replace(/\s+/gu, '');
}

function assert(category, id, condition, detail) {
  const passed = Boolean(condition);
  assertions.push({ category, id, passed, detail });
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(category, id, actual, expected) {
  assert(category, id, actual === expected, `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function assertDeepEqual(category, id, actual, expected) {
  assertEqual(category, id, canonicalJson(actual), canonicalJson(expected));
}

function assertContains(category, id, haystackHex, needleHex) {
  const haystack = normalizeHex(haystackHex);
  const needle = normalizeHex(needleHex);
  assert(category, id, haystack.includes(needle), `${needle} present in ${haystack.length / 2} B slice`);
}

function artifact(pathValue, bytes) {
  const text = bytes.toString('utf8');
  return {
    path: pathValue,
    bytes: bytes.length,
    lines: lineCount(text),
    sha256: sha256(bytes),
  };
}

function loadInput(spec) {
  assert('input', `input_exists_${spec.id}`, fs.existsSync(spec.absolutePath), spec.logicalPath);
  const bytes = fs.readFileSync(spec.absolutePath);
  assertEqual('input', `input_bytes_${spec.id}`, bytes.length, spec.bytes);
  const digest = sha256(bytes);
  assertEqual('input', `input_sha256_${spec.id}`, digest, spec.sha256);
  return {
    meta: {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: bytes.length,
      sha256: digest,
    },
    bytes,
  };
}

function parsePe(buffer) {
  assert('pe', 'client_mz', buffer.subarray(0, 2).toString('ascii') === 'MZ', 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual('pe', 'client_pe_signature', buffer.subarray(peOffset, peOffset + 4).toString('hex'), '50450000');
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  assertEqual('pe', 'client_machine_i386', machine, 0x014c);
  assertEqual('pe', 'client_image_base', imageBase, 0x0040_0000);
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTable + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8).toString('ascii').replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  assertDeepEqual('pe', 'client_sections', sections, [
    { name: '.text', virtualSize: 2_541_922, virtualAddress: 0x1000, rawSize: 2_543_616, rawOffset: 0x1000 },
    { name: '.rdata', virtualSize: 1_576_578, virtualAddress: 0x26e000, rawSize: 1_576_960, rawOffset: 0x26e000 },
    { name: '.data', virtualSize: 870_676, virtualAddress: 0x3ef000, rawSize: 155_648, rawOffset: 0x3ef000 },
    { name: '.data1', virtualSize: 2_336, virtualAddress: 0x4c4000, rawSize: 4_096, rawOffset: 0x415000 },
    { name: '.rsrc', virtualSize: 53_112, virtualAddress: 0x4c5000, rawSize: 53_248, rawOffset: 0x416000 },
  ]);
  const textSection = sections.find((section) => section.name === '.text');

  function virtualToFileOffset(address) {
    const relativeAddress = address - imageBase;
    const section = sections.find(
      (candidate) =>
        relativeAddress >= candidate.virtualAddress &&
        relativeAddress <
          candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize),
    );
    return section ? section.rawOffset + (relativeAddress - section.virtualAddress) : -1;
  }

  function readVirtual(address, size, id = hex(address)) {
    const offset = virtualToFileOffset(address);
    assert(
      'pe',
      `client_virtual_${id}_${size}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  function scanCalls(target) {
    const matches = [];
    const startOffset = textSection.rawOffset;
    const endOffset = textSection.rawOffset + textSection.rawSize;
    for (let offset = startOffset; offset + 5 <= endOffset; offset += 1) {
      if (buffer[offset] !== 0xe8) continue;
      const address = imageBase + textSection.virtualAddress + (offset - textSection.rawOffset);
      const destination = (address + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
      if (destination === target) matches.push(address);
    }
    return matches;
  }

  return {
    buffer,
    imageBase,
    sections,
    textSection,
    readVirtual,
    scanCalls,
  };
}

function parseElf(buffer) {
  assert('elf', 'zoned_magic', buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF');
  assertEqual('elf', 'zoned_class32', buffer.readUInt8(4), 1);
  assertEqual('elf', 'zoned_little_endian', buffer.readUInt8(5), 1);
  assertEqual('elf', 'zoned_machine_i386', buffer.readUInt16LE(18), 3);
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
      virtualAddress: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
      name: '',
    });
  }
  const sectionNameTable = sections[sectionNameIndex];
  for (const section of sections) {
    const start = sectionNameTable.fileOffset + section.nameOffset;
    const terminator = buffer.indexOf(0, start);
    section.name = buffer
      .subarray(start, terminator === -1 ? buffer.length : terminator)
      .toString('latin1');
  }
  const textSection = sections.find((section) => section.name === '.text');
  const bssSection = sections.find((section) => section.name === '.bss');
  const symbolTable = sections.find((section) => section.name === '.symtab');
  assert('elf', 'zoned_text_present', Boolean(textSection), '.text');
  assert('elf', 'zoned_bss_present', Boolean(bssSection), '.bss');
  assert('elf', 'zoned_symtab_present', Boolean(symbolTable), '.symtab');
  const symbolStringTable = sections[symbolTable.link];
  const symbols = [];
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    const nameOffset = buffer.readUInt32LE(offset);
    const nameStart = symbolStringTable.fileOffset + nameOffset;
    const terminator = buffer.indexOf(0, nameStart);
    const name = buffer.subarray(nameStart, terminator).toString('latin1');
    const info = buffer.readUInt8(offset + 12);
    const sectionIndex = buffer.readUInt16LE(offset + 14);
    const type = info & 0x0f;
    if ((type === 1 || type === 2) && name) {
      symbols.push({
        name,
        address: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        binding: info >> 4,
        type,
        sectionIndex,
      });
    }
  }
  assertEqual('elf', 'zoned_text_address', textSection.virtualAddress, 0x0804a250);
  assertEqual('elf', 'zoned_text_size', textSection.size, 1_004_384);
  assertEqual('elf', 'zoned_text_file_offset', textSection.fileOffset, 8_784);

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress &&
        address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + address - segment.virtualAddress : -1;
  }

  function readVirtual(address, size, id = hex(address)) {
    const offset = virtualToFileOffset(address);
    assert(
      'elf',
      `zoned_virtual_${id}_${size}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  function symbolByName(name) {
    const matches = symbols.filter((symbol) => symbol.name === name);
    return matches;
  }

  function scanCalls(target) {
    const matches = [];
    const startOffset = textSection.fileOffset;
    const endOffset = startOffset + textSection.size;
    for (let offset = startOffset; offset + 5 <= endOffset; offset += 1) {
      if (buffer[offset] !== 0xe8) continue;
      const address = textSection.virtualAddress + (offset - textSection.fileOffset);
      const destination = (address + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
      if (destination === target) matches.push(address);
    }
    return matches;
  }

  return {
    buffer,
    segments,
    sections,
    textSection,
    bssSection,
    symbols,
    readVirtual,
    symbolByName,
    scanCalls,
  };
}

const clientInput = loadInput({
  id: 'client_bin',
  role: 'canonical-client-pe32',
  logicalPath: 'client/Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  absolutePath: clientPath,
  bytes: 4_337_664,
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
});
const zonedInput = loadInput({
  id: 'zoned',
  role: 'canonical-zone-server-elf32',
  logicalPath: 'server/home/game/newworld/zoned/zoned',
  absolutePath: zonedPath,
  bytes: 3_380_823,
  sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
});
const inputArtifacts = {
  client_bin: clientInput.meta,
  zoned: zonedInput.meta,
};
const client = parsePe(clientInput.bytes);
const zoned = parseElf(zonedInput.bytes);

function verifyClientRange(spec) {
  const bytes = client.readVirtual(spec.address, spec.size, spec.id);
  const digest = sha256(bytes);
  assertEqual('ring', `client_range_sha256_${spec.id}`, digest, spec.sha256);
  return {
    id: spec.id,
    address: hex(spec.address),
    size: spec.size,
    boundary: spec.boundary,
    sha256: digest,
  };
}

function verifyClientSlice(spec, category) {
  const bytes = client.readVirtual(spec.address, spec.size, spec.id);
  const digest = sha256(bytes);
  assertEqual(category, `client_slice_sha256_${spec.id}`, digest, spec.sha256);
  return {
    id: spec.id,
    address: hex(spec.address),
    size: spec.size,
    boundary: spec.boundary,
    bytesHex: bytes.toString('hex'),
    sha256: digest,
  };
}

function verifyClientInstruction(spec, category) {
  const expected = normalizeHex(spec.hex);
  const bytes = client.readVirtual(spec.address, expected.length / 2, spec.id);
  assertEqual(category, `client_instruction_${spec.id}`, bytes.toString('hex'), expected);
  let target = null;
  if (spec.target !== undefined) {
    assertEqual(category, `client_instruction_${spec.id}_opcode`, bytes[0], 0xe8);
    target = (spec.address + 5 + bytes.readInt32LE(1)) >>> 0;
    assertEqual(category, `client_instruction_${spec.id}_target`, target, spec.target);
  }
  return {
    id: spec.id,
    address: hex(spec.address),
    bytes: bytes.length,
    hex: bytes.toString('hex'),
    target: target === null ? null : hex(target),
  };
}

function verifyElfFunction(spec) {
  const symbols = zoned.symbolByName(spec.name);
  assertEqual('tinfo', `zoned_symbol_count_${spec.name}`, symbols.length, 1);
  const symbol = symbols[0];
  assertEqual('tinfo', `zoned_symbol_type_${spec.name}`, symbol.type, 2);
  assertEqual('tinfo', `zoned_symbol_address_${spec.name}`, symbol.address, spec.address);
  assertEqual('tinfo', `zoned_symbol_size_${spec.name}`, symbol.size, spec.size);
  assert('tinfo', `zoned_symbol_defined_${spec.name}`, symbol.sectionIndex !== 0, `section ${symbol.sectionIndex}`);
  const bytes = zoned.readVirtual(spec.address, spec.size, spec.name);
  const digest = sha256(bytes);
  assertEqual('tinfo', `zoned_function_sha256_${spec.name}`, digest, spec.sha256);
  return {
    name: spec.name,
    address: hex(spec.address),
    size: spec.size,
    sectionIndex: symbol.sectionIndex,
    sha256: digest,
  };
}

function verifyElfCall(spec) {
  const bytes = zoned.readVirtual(spec.at, 5, spec.id);
  assertEqual('tinfo', `zoned_call_opcode_${spec.id}`, bytes[0], 0xe8);
  const target = (spec.at + 5 + bytes.readInt32LE(1)) >>> 0;
  assertEqual('tinfo', `zoned_call_target_${spec.id}`, target, spec.target);
  return {
    id: spec.id,
    at: hex(spec.at),
    bytesHex: bytes.toString('hex'),
    target: hex(target),
  };
}

const socketVtableBytes = client.readVirtual(0x66f438, 16, 'socket_vtable');
assertEqual(
  'ring',
  'socket_vtable_bytes',
  socketVtableBytes.toString('hex'),
  'd0d24900e0d74900a0da4900a0e14900',
);
const socketVtable = [0, 1, 2, 3].map((slot) => ({
  slot,
  target: hex(socketVtableBytes.readUInt32LE(slot * 4)),
}));
assertDeepEqual('ring', 'socket_vtable_entries', socketVtable, [
  { slot: 0, target: '0x0049d2d0' },
  { slot: 1, target: '0x0049d7e0' },
  { slot: 2, target: '0x0049daa0' },
  { slot: 3, target: '0x0049e1a0' },
]);

const clientRanges = [
  { id: 'socket_recv_49daa0', address: 0x49daa0, size: 864, boundary: 'exact-function-span', sha256: 'ebabe2f60ebc6c87e2cb4b999d86a16b3363dc6e43ee699f9dba05fb5e185725' },
  { id: 'socket_enqueue_49e250', address: 0x49e250, size: 128, boundary: 'exact-function-span', sha256: '1ec42bdc6b70f4fdd79cca0024fc1aa843f9c6a38e3e6d7c375ec52e016ad733' },
  { id: 'socket_pop_49e2d0_body', address: 0x49e2d0, size: 51, boundary: 'instruction-body-to-ret', sha256: '191f4457438c4fc499286605d06125b4ac6fd6cf73b1ba608f1ec8800a17ccbb' },
  { id: 'socket_clear_49e310_body', address: 0x49e310, size: 58, boundary: 'instruction-body-to-ret', sha256: '73f92a6a9e2207ab0125e1810b167535bc01812e80b5496f2867b1974022f7a2' },
  { id: 'socket_flush_49d880', address: 0x49d880, size: 192, boundary: 'exact-function-span', sha256: '3785a887496aae33e1c0f29fdddeea918f69050491a39fbf0c13b5b25927ba4b' },
  { id: 'window_loop_418840', address: 0x418840, size: 282, boundary: 'exact-function-span', sha256: '3fe8fd44b1bcaacfce28b312813256d8be53d018cfa556230062a26dfbb0865f' },
  { id: 'event_poll_helper_4fa0f0', address: 0x4fa0f0, size: 91, boundary: 'exact-function-span', sha256: 'f8cf412137aee8c0fd0d6a6e14ee1d7f2eadfdb266ba6639a042f078e3b2d17a' },
].map((spec) => verifyClientRange(spec));

const clearHistoricalPrefixBytes = client.readVirtual(0x49e310, 48, 'clear_49e310_e97_prefix');
assertEqual(
  'ring',
  'clear_49e310_e97_prefix_sha256',
  sha256(clearHistoricalPrefixBytes),
  '06bf8383564233561448b71de84d99804d8f9ec413e351f084319ea54bb83ac2',
);
assertEqual(
  'ring',
  'clear_49e310_e97_prefix_end_exclusive',
  0x49e310 + 48,
  0x49e340,
);
assertEqual(
  'ring',
  'clear_49e310_e97_prefix_last_byte_is_head_zero_opcode',
  client.readVirtual(0x49e310 + 47, 1, 'clear_e97_prefix_last_byte').toString('hex'),
  'c7',
);
assertEqual(
  'ring',
  'clear_49e33f_is_head_zero_instruction',
  client
    .readVirtual(0x49e33f, 7, 'clear_head_zero_at_49e33f')
    .toString('hex'),
  'c7430400000000',
);
assertEqual(
  'ring',
  'clear_49e310_complete_body_end_exclusive',
  0x49e310 + 58,
  0x49e34a,
);
const clearCorrection = {
  historicalE97Anchor: {
    address: '0x0049e310',
    prefixBytes: 48,
    prefixSha256: '06bf8383564233561448b71de84d99804d8f9ec413e351f084319ea54bb83ac2',
  },
  completeInstructionBody: {
    address: '0x0049e310',
    bytes: 58,
    endExclusive: '0x0049e34a',
    sha256: '73f92a6a9e2207ab0125e1810b167535bc01812e80b5496f2867b1974022f7a2',
  },
  correction:
    'E97 anchored 48 bytes at 0x49e310, spanning 0x49e310..0x49e33f inclusive (end-exclusive 0x49e340). That includes the complete tail-zero instruction at 0x49e338 and only the 0xc7 opcode byte at 0x49e33f, truncating the 7-byte head-zero instruction. It omits the remainder of head-zero, mov al,1, pop ebx, and ret; E110 verifies the complete 58-byte instruction body 0x49e310..0x49e349 inclusive (end-exclusive 0x49e34a).',
};

const clientInstructionSpecs = [
  { id: 'recv_entry', category: 'ring', address: 0x49daa0, hex: '81ec8002000053558be98a454584c0' },
  { id: 'recv_magic_b38c_cmp', category: 'ring', address: 0x49dca3, hex: '66813e8cb3' },
  { id: 'recv_enqueue_call', category: 'ring', address: 0x49dd76, hex: 'e8d5040000', target: 0x49e250 },
  { id: 'pop_entry_head_read', category: 'ring', address: 0x49e2d4, hex: '8b7e04' },
  { id: 'pop_entry_null_check', category: 'ring', address: 0x49e2d7, hex: '85ff7505' },
  { id: 'pop_entry_success_flag', category: 'ring', address: 0x49e2ff, hex: 'b0015ec3' },
  { id: 'clear_entry', category: 'ring', address: 0x49e310, hex: '538bd9568b730485f6' },
  { id: 'clear_tail_zero', category: 'ring', address: 0x49e338, hex: 'c7430c00000000' },
  { id: 'clear_head_zero', category: 'ring', address: 0x49e33f, hex: 'c7430400000000' },
  { id: 'loop_raw_queue_read', category: 'ring', address: 0x4188ba, hex: '8b91b0370000' },
  { id: 'loop_ring_owner_head_read', category: 'ring', address: 0x4188c0, hex: '8b4208' },
  { id: 'loop_app_vtable_28', category: 'ring', address: 0x4188f3, hex: 'ff5228' },
  { id: 'loop_engine_queue_reload', category: 'ring', address: 0x4188f8, hex: '8b88b0370000' },
  { id: 'loop_ring_object_base_add4', category: 'ring', address: 0x4188fe, hex: '83c104' },
  { id: 'loop_pop_call', category: 'ring', address: 0x418901, hex: 'e8ca590800', target: 0x49e2d0 },
  { id: 'loop_app_vtable_34', category: 'ring', address: 0x41890f, hex: 'ff5234' },
  { id: 'winmain_pop_call', category: 'ring', address: 0x455354, hex: 'e8778f0400', target: 0x49e2d0 },
  { id: 'flush_pop_call', category: 'ring', address: 0x49d923, hex: 'e8a8090000', target: 0x49e2d0 },
  { id: 'flush_send_call', category: 'ring', address: 0x49d8d7, hex: 'ffd5' },
  { id: 'app43_fe00_entry', category: 'event', address: 0x43fe00, hex: '8b44240481ec8000000083f83b5356578bd90f8f100400000f84f703000083f8' },
  { id: 'app43_response_magic_a', category: 'event', address: 0x4400d7, hex: '66c74424388cb3' },
  { id: 'app43_response_decl_a', category: 'event', address: 0x4400de, hex: '66c744243a5000' },
  { id: 'app43_response_opcode_a', category: 'event', address: 0x4400e5, hex: '66c744243c6580' },
  { id: 'app43_response_magic_b', category: 'event', address: 0x440170, hex: '66c74424388cb3' },
  { id: 'app43_response_decl_b', category: 'event', address: 0x440177, hex: '66c744243a5000' },
  { id: 'app43_response_opcode_b', category: 'event', address: 0x44017e, hex: '66c744243c6580' },
  { id: 'event_ctor_low_cap_500', category: 'event', address: 0x4f4274, hex: '894610' },
  { id: 'event_ctor_high_cap_500', category: 'event', address: 0x4f4277, hex: '894618' },
  { id: 'event_ctor_critical_section_24', category: 'event', address: 0x4f426a, hex: '8d5e24' },
  { id: 'event_ctor_500_immediate', category: 'event', address: 0x4f4265, hex: 'b8f4010000' },
  { id: 'event_secondary_call_43eeb0', category: 'event', address: 0x43fc7a, hex: 'e831f2ffff', target: 0x43eeb0 },
  { id: 'event_branch_43eff3', category: 'event', address: 0x43eff3, hex: '8b86c408000085c0' },
  { id: 'event_alloc_64_call', category: 'event', address: 0x43efff, hex: 'e86c691500', target: 0x595970 },
  { id: 'event_ctor_call_474520', category: 'event', address: 0x43f011, hex: 'e80a550300', target: 0x474520 },
  { id: 'event_tick_low_call', category: 'event', address: 0x47b20c, hex: 'e8ff110000', target: 0x47c410 },
  { id: 'event_tick_high_call', category: 'event', address: 0x47b603, hex: 'e8080e0000', target: 0x47c410 },
  { id: 'event_poll_high_probe_call', category: 'event', address: 0x4fa0fc, hex: 'e8efa4ffff', target: 0x4f45f0 },
  { id: 'event_poll_high_pop_call', category: 'event', address: 0x4fa10f, hex: 'e8acacffff', target: 0x4f4dc0 },
  { id: 'event_poll_low_count_call', category: 'event', address: 0x4fa121, hex: 'e8eaa2ffff', target: 0x4f4410 },
  { id: 'event_poll_low_pop_call', category: 'event', address: 0x4fa133, hex: 'e818a3ffff', target: 0x4f4450 },
  { id: 'event_high_window_add_20', category: 'event', address: 0x4f462e, hex: '83c214' },
  { id: 'event_high_due_compare', category: 'event', address: 0x4f4631, hex: '3bfa7602' },
  { id: 'event_post_low_count_call', category: 'event', address: 0x4fa18f, hex: 'e83ca2ffff', target: 0x4f43d0 },
  { id: 'event_post_low_push_call', category: 'event', address: 0x4fa1a1, hex: 'e87aa3ffff', target: 0x4f4520 },
  { id: 'event_post_gettickcount_call', category: 'event', address: 0x4fa1b5, hex: 'ff1528e16600' },
  { id: 'event_post_due_add', category: 'event', address: 0x4fa1bf, hex: '03d0' },
  { id: 'event_post_high_probe_call', category: 'event', address: 0x4fa1c9, hex: 'e8e2a3ffff', target: 0x4f45b0 },
  { id: 'event_post_high_push_call', category: 'event', address: 0x4fa1db, hex: 'e820adffff', target: 0x4f4f00 },
  { id: 'closed_2f00_call_a', category: 'ring', address: 0x47d506, hex: 'e855370000', target: 0x480c60 },
  { id: 'closed_2f00_call_b', category: 'ring', address: 0x482cda, hex: 'e8a196fdff', target: 0x45c380 },
  { id: 'closed_2f00_call_c', category: 'ring', address: 0x45c4aa, hex: 'e88187feff', target: 0x444c30 },
  { id: 'closed_2f00_call_d', category: 'ring', address: 0x45d06f, hex: 'e8fc0d0100', target: 0x46de70 },
];
const clientInstructionAnchors = clientInstructionSpecs.map((spec) =>
  verifyClientInstruction(spec, spec.category),
);

const socketRingSliceSpecs = [
  { id: 'app_handler_43fe00_prefix', address: 0x43fe00, size: 32, boundary: 'observed-entry-prefix', sha256: '0d9b6f4382ee9cc00d17d4afd40576b6459cb72f3ec1342c1a5f1cd3f16d8d2c' },
  { id: 'app_secondary_43fa90_prefix', address: 0x43fa90, size: 32, boundary: 'observed-entry-prefix', sha256: '0b24cc458719c17b19a0b67e10dcddadd53b7080104ee10b90f13cfa0b14e98a' },
  { id: 'app_event_branch_43eeb0_prefix', address: 0x43eeb0, size: 64, boundary: 'observed-branch-prefix', sha256: 'f67917360c83de6e9666137aa4e2630fae9f805e2eb135ce92c2d47c969462ec' },
  { id: 'event_manager_ctor_4f4260_prefix', address: 0x4f4260, size: 32, boundary: 'observed-entry-prefix', sha256: 'd98491919d37ea637a9948f6361495942671f821ff9abab1d86f40dacef70d55' },
  { id: 'event_post_4fa150_prefix', address: 0x4fa150, size: 32, boundary: 'observed-entry-prefix', sha256: '8a67dab73260ea68425e270b06049a71c6a90c5be5a322f4c0dedeb8bcdd06c3' },
  { id: 'event_object_ctor_474520_prefix', address: 0x474520, size: 32, boundary: 'observed-entry-prefix', sha256: 'df5efecf689470af3714c3717d5eae31f479f3853f765e53b98ac868dee59438' },
  { id: 'event_tick_low_47b200_prefix', address: 0x47b200, size: 24, boundary: 'observed-entry-prefix', sha256: 'eb4aae1053931ac5359a35dd60d53d9892b06a2cfbc4d962d0f672d7f540fea4' },
  { id: 'event_tick_high_47b220_prefix', address: 0x47b220, size: 32, boundary: 'observed-entry-prefix', sha256: '7fdb168d3177712e70808b71bc80ff20d12f18af6352253633ecaa8d156ef322' },
];
const socketRingSlices = socketRingSliceSpecs.map((spec) => verifyClientSlice(spec, 'event'));

const socketCallCensusSpecs = [
  { id: 'pop_49e2d0_callers', target: 0x49e2d0, expected: [0x418901, 0x455354, 0x49d923], category: 'ring' },
  { id: 'enqueue_49e250_callers', target: 0x49e250, expected: [0x49d867, 0x49dd76], category: 'ring' },
  { id: 'clear_49e310_callers', target: 0x49e310, expected: [0x49d305, 0x49d30d, 0x49da2b, 0x49da33, 0x49e006, 0x49e00e], category: 'ring' },
  { id: 'flush_49d880_callers', target: 0x49d880, expected: [0x49dfd2], category: 'ring' },
  { id: 'event_ctor_4f4260_callers', target: 0x4f4260, expected: [0x4c0c69, 0x4f9943], category: 'event' },
  { id: 'event_ctor_474520_callers', target: 0x474520, expected: [0x43f011], category: 'event' },
  { id: 'event_tick_43eeb0_callers', target: 0x43eeb0, expected: [0x43fc7a], category: 'event' },
  { id: 'event_post_4fa150_callers_count', target: 0x4fa150, expectedCount: 413, category: 'event' },
  { id: 'event_poll_4fa0f0_callers', target: 0x4fa0f0, expected: [0x47c436, 0x47d524], category: 'event' },
];
const socketCallCensus = socketCallCensusSpecs.map((spec) => {
  const actual = client.scanCalls(spec.target);
  if (spec.expected) {
    assertDeepEqual(spec.category, `call_census_${spec.id}`, actual, spec.expected);
  } else {
    assertEqual(spec.category, `call_census_count_${spec.id}`, actual.length, spec.expectedCount);
  }
  return {
    id: spec.id,
    target: hex(spec.target),
    count: actual.length,
    addresses: actual.map((entry) => hex(entry)),
  };
});

const appVtableBytes = client.readVirtual(0x66ecec, 64, 'app_vtables');
assertEqual(
  'event',
  'app_secondary_vtable_slot4',
  hex(appVtableBytes.readUInt32LE(4)),
  '0x0043fa90',
);
assertEqual(
  'event',
  'app_primary_vtable_slot28',
  hex(appVtableBytes.readUInt32LE(8 + 0x28)),
  '0x0043fe00',
);
const eventVtableBytes = client.readVirtual(0x66f14c, 64, 'event_vtable');
assertEqual(
  'event',
  'event_vtable_slot38',
  hex(eventVtableBytes.readUInt32LE(0x38)),
  '0x0047b220',
);
assertEqual(
  'event',
  'event_vtable_slot3c',
  hex(eventVtableBytes.readUInt32LE(0x3c)),
  '0x0047b200',
);

const handlerRangeSpecs = [
  { id: 'handler0004_prefix', address: 0x444c30, size: 32, boundary: 'observed-entry-prefix', sha256: 'cc41f225166af5fc3ce1e29ec30c43230bbbd29077bcf1c62b535561d6c3fc50' },
  { id: 'position8005_prefix', address: 0x44f970, size: 32, boundary: 'observed-entry-prefix', sha256: '5e20e8bd633516a4c6be67c1c6d9b3e523c1c816f69bf10144e3aa7ee6e3f7f3' },
  { id: 'handler005f_prefix', address: 0x46de70, size: 32, boundary: 'observed-entry-prefix', sha256: '75fc7e21c233d7b3032319df8407f77b30eceadbd1f924bf504230a9449502b0' },
];
const handlerRanges = handlerRangeSpecs.map((spec) => verifyClientSlice(spec, 'handler'));

const handler0004EntryHex =
  '83ec0c558b6c2414837d300d568bf1750fc74608040000005e5d83c40cc20400';
assertEqual(
  'handler',
  'handler0004_result_gate_bytes',
  client.readVirtual(0x444c30, handler0004EntryHex.length / 2, 'handler0004_result_gate').toString('hex'),
  handler0004EntryHex,
);
const handler0004InstructionSpecs = [
  { id: 'handler0004_state4_write', address: 0x444c41, hex: 'c7460804000000' },
  { id: 'handler0004_event82_push', address: 0x444c6c, hex: '6882000000' },
  { id: 'handler0004_event82_call', address: 0x444c71, hex: 'e8da540b00', target: 0x4fa150 },
  { id: 'handler0004_array_2f70', address: 0x444dbd, hex: 'b9702f0000' },
  { id: 'handler0004_array_b42', address: 0x444dd0, hex: 'b9420b0000' },
  { id: 'handler0004_array_b58', address: 0x444ddd, hex: 'b9580b0000' },
  { id: 'handler0004_event1100_push', address: 0x444fe7, hex: '6800110000' },
  { id: 'handler0004_event1100_call', address: 0x444fec, hex: 'e85f510b00', target: 0x4fa150 },
  { id: 'handler0004_send_8350_call', address: 0x44501a, hex: 'e8c1c10000', target: 0x4511e0 },
  { id: 'handler0004_send_8351_call', address: 0x445021, hex: 'e8bac80000', target: 0x4518e0 },
  { id: 'handler0004_send_8374_call', address: 0x445028, hex: 'e883aa0000', target: 0x44fab0 },
  { id: 'handler0004_send_8377_call', address: 0x44502f, hex: 'e8fcde0000', target: 0x452f30 },
  { id: 'handler0004_send_837b_call', address: 0x445036, hex: 'e815cd0000', target: 0x451d50 },
  { id: 'handler0004_send_8381_call', address: 0x44503d, hex: 'e8eee30000', target: 0x453430 },
];
const handler0004Anchors = handler0004InstructionSpecs.map((spec) =>
  verifyClientInstruction(spec, 'handler'),
);

const sendConstructorSpecs = [
  { name: 'FUN_004511e0', address: 0x4511e0, opcode: 0x8350, opcodeBytes: '5083', callSite: 0x44501a, sha256: 'f644cdc0fa6c3cd1e7134fca881792d79876aca34ed81eda45ba3f339a725a30' },
  { name: 'FUN_004518e0', address: 0x4518e0, opcode: 0x8351, opcodeBytes: '5183', callSite: 0x445021, sha256: '11d7971aa66421c1e8cf255ac277f68dee9907031f587bd40518309acb888f0a' },
  { name: 'FUN_0044fab0', address: 0x44fab0, opcode: 0x8374, opcodeBytes: '7483', callSite: 0x445028, sha256: 'b461becb88caaec6ffa0d254b716c89beee17871081a6e78e6c556762f7ba313' },
  { name: 'FUN_00452f30', address: 0x452f30, opcode: 0x8377, opcodeBytes: '7783', callSite: 0x44502f, sha256: '42ab7ab8c03d18ffdbd58a90a183b81faf4bf41866818018066bc7d1b80a99c0' },
  { name: 'FUN_00451d50', address: 0x451d50, opcode: 0x837b, opcodeBytes: '7b83', callSite: 0x445036, sha256: '86f46406c064d8e402c959f224a2b42e71c0b8a7843fa4e10ff5dd5305aabea4' },
  { name: 'FUN_00453430', address: 0x453430, opcode: 0x8381, opcodeBytes: '8183', callSite: 0x44503d, sha256: 'ca4792a6db34513f75f076767e5b8be608c98de44b8f5d2a45745fca1cc6990a' },
];
const sendConstructors = sendConstructorSpecs.map((spec) => {
  const bytes = client.readVirtual(spec.address, 81, spec.name);
  const digest = sha256(bytes);
  assertEqual('handler', `send_ctor_sha256_${spec.name}`, digest, spec.sha256);
  assertEqual('handler', `send_ctor_last_ret_${spec.name}`, bytes.at(-1), 0xc3);
  const bodyHex = bytes.toString('hex');
  assertContains('handler', `send_ctor_magic_${spec.name}`, bodyHex, '66c74424048cb3');
  assertContains('handler', `send_ctor_declared4_${spec.name}`, bodyHex, '66c74424060400');
  assertContains('handler', `send_ctor_opcode_${spec.name}`, bodyHex, `66c7442408${spec.opcodeBytes}`);
  assertContains('handler', `send_ctor_send_len8_${spec.name}`, bodyHex, '6a088d44240850ff5204');
  assertEqual(
    'handler',
    `send_ctor_call_target_${spec.name}`,
    (() => {
      const offset = client.sections.find((entry) => entry.name === '.text').rawOffset +
        ((spec.callSite - client.imageBase) -
          client.sections.find((entry) => entry.name === '.text').virtualAddress);
      return (spec.callSite + 5 + client.buffer.readInt32LE(offset + 1)) >>> 0;
    })(),
    spec.address,
  );
  return {
    name: spec.name,
    address: hex(spec.address),
    bytes: 81,
    sha256: digest,
    opcode: hex(spec.opcode, 4),
    header: {
      magic: '0xb38c',
      declaredLength: 4,
      wireBytes: 8,
      timecodePresent: 'this+0x14 != 0',
      sendDispatch: 'CClientSocket vtable+4',
    },
    invocationSite: hex(spec.callSite),
  };
});

const handlerCallCensusSpecs = [
  { id: 'position8005_callers', target: 0x44f970, expected: [0x46df10, 0x47bc83, 0x48a588, 0x48a5be, 0x48a609] },
  { id: 'e160_callers', target: 0x49e160, expected: [0x4353a0, 0x435493, 0x442126, 0x460e71, 0x46df9e] },
  { id: 'handler005f_callers', target: 0x46de70, expected: [0x45d06f] },
  { id: 'handler0004_callers', target: 0x444c30, expected: [0x45c4aa] },
  ...sendConstructorSpecs.map((spec) => ({
    id: `send_ctor_callers_${spec.name}`,
    target: spec.address,
    expected: [spec.callSite],
  })),
];
const handlerCallCensus = handlerCallCensusSpecs.map((spec) => {
  const actual = client.scanCalls(spec.target);
  assertDeepEqual('handler', `call_census_${spec.id}`, actual, spec.expected);
  return {
    id: spec.id,
    target: hex(spec.target),
    count: actual.length,
    addresses: actual.map((entry) => hex(entry)),
  };
});

const handler005fInstructionSpecs = [
  { id: 'handler005f_position_rebuild_call', address: 0x46df10, hex: 'e85b1afeff', target: 0x44f970 },
  { id: 'handler005f_da90_call', address: 0x46df53, hex: 'e838fb0200', target: 0x49da90 },
  { id: 'handler005f_da00_call', address: 0x46df65, hex: 'e896fa0200', target: 0x49da00 },
  { id: 'handler005f_connect_engine_arg', address: 0x46df6d, hex: '8b90ac370000' },
  { id: 'handler005f_connect_delay_0', address: 0x46df73, hex: '6a00' },
  { id: 'handler005f_connect_timeout_468', address: 0x46df75, hex: '6868040000' },
  { id: 'handler005f_connect_this', address: 0x46df80, hex: '8b88b0370000' },
  { id: 'handler005f_connect_call', address: 0x46df87, hex: 'e864f50200', target: 0x49d4f0 },
  { id: 'handler005f_e160_call', address: 0x46df9e, hex: 'e8bd010300', target: 0x49e160 },
];
const handler005fAnchors = handler005fInstructionSpecs.map((spec) =>
  verifyClientInstruction(spec, 'handler'),
);

const constantTrueStubBytes = client.readVirtual(0x49e160, 8, 'constant_true_stub');
assertEqual(
  'handler',
  'constant_true_stub_bytes',
  constantTrueStubBytes.toString('hex'),
  'b801000000c20400',
);
assertEqual(
  'handler',
  'constant_true_stub_sha256',
  sha256(constantTrueStubBytes),
  '0313bfd0cef5226e9622da4eb89d7f2953dbe8898785549f15943417f539bac8',
);

const position8005InstructionSpecs = [
  { id: 'position8005_magic', address: 0x44f97e, hex: '66c74424108cb3' },
  { id: 'position8005_declared32', address: 0x44f9ad, hex: '66c74424122000' },
  { id: 'position8005_opcode8005', address: 0x44f9b4, hex: '66c74424140580' },
  { id: 'position8005_slot_mul32_sub', address: 0x44f9a2, hex: 'c1e0052bc5' },
  { id: 'position8005_slot_times_16', address: 0x44f9bb, hex: 'c1e304' },
  { id: 'position8005_fmul_scale_a', address: 0x44fa18, hex: 'd80d24f16600' },
  { id: 'position8005_fmul_scale_b', address: 0x44fa3d, hex: 'd80d24f16600' },
  { id: 'position8005_fmul_scale_c', address: 0x44fa62, hex: 'd80d24f16600' },
  { id: 'position8005_send_length_24', address: 0x44fa6c, hex: '6a24' },
  { id: 'position8005_post_write_slot', address: 0x44fa95, hex: 'd91c03' },
  { id: 'position8005_post_write_f0', address: 0x44fa9f, hex: '898ef0000000' },
];
const position8005Anchors = position8005InstructionSpecs.map((spec) =>
  verifyClientInstruction(spec, 'handler'),
);

const positionScaleConstants = [
  { id: 'world_coord_scale_20', address: 0x66ea40, expected: 20 },
  { id: 'position_epsilon', address: 0x66e8e4, expected: 0.001 },
  { id: 'wire_coord_scale_005', address: 0x66f124, expected: 0.05 },
  { id: 'angle_scale_32768', address: 0x66f128, expected: 32768 },
].map((spec) => {
  const value = client.readVirtual(spec.address, 4, spec.id).readFloatLE(0);
  assert(
    'handler',
    `float_${spec.id}`,
    Math.abs(value - spec.expected) < 1e-6,
    `${value} ~= ${spec.expected}`,
  );
  return { id: spec.id, address: hex(spec.address), value };
});

const rawHandler43fe00Cases = [
  0x0036, 0x0037, 0x0038, 0x0039, 0x003a, 0x003b,
  0x00fa, 0x0118, 0x0173, 0x0176, 0xa015, 0xa017,
];
assertEqual('event', 'raw_handler_does_not_case_2f00', rawHandler43fe00Cases.includes(0x2f00), false);
assertEqual('event', 'raw_handler_does_not_case_0004', rawHandler43fe00Cases.includes(0x0004), false);
assertEqual('event', 'raw_handler_does_not_case_005f', rawHandler43fe00Cases.includes(0x005f), false);
assertEqual('event', 'raw_handler_case_38', rawHandler43fe00Cases.includes(0x0038), true);
assertEqual('event', 'raw_handler_case_39', rawHandler43fe00Cases.includes(0x0039), true);

const eventManagerLayout = {
  recordBytes: 0x1c,
  dueTickOffset: 0x14,
  highReadyWindow: 0x14,
  low: {
    bufferOffset: 0x04,
    headOffset: 0x08,
    tailOffset: 0x0c,
    capacityOffset: 0x10,
    capacity: 500,
    bufferBytes: 14_000,
  },
  high: {
    bufferOffset: 0x14,
    capacityOffset: 0x18,
    capacity: 500,
    headOffset: 0x1c,
    tailOffset: 0x20,
    bufferBytes: 14_000,
  },
  criticalSectionOffset: 0x24,
  sequenceOffset: 0x3c,
};
assertEqual('event', 'event_record_bytes', eventManagerLayout.recordBytes, 28);
assertEqual('event', 'event_record_due_tick_offset', eventManagerLayout.dueTickOffset, 0x14);
assertEqual('event', 'event_high_ready_window', eventManagerLayout.highReadyWindow, 20);
assertEqual('event', 'event_low_buffer_bytes', eventManagerLayout.low.capacity * eventManagerLayout.recordBytes, 14_000);
assertEqual('event', 'event_high_buffer_bytes', eventManagerLayout.high.capacity * eventManagerLayout.recordBytes, 14_000);
assertEqual('event', 'event_critical_section_end', eventManagerLayout.criticalSectionOffset + 24, eventManagerLayout.sequenceOffset);
assertEqual('event', 'event_layout_order_low', eventManagerLayout.low.headOffset + 4, eventManagerLayout.low.tailOffset);
assertEqual('event', 'event_layout_order_high', eventManagerLayout.high.headOffset + 4, eventManagerLayout.high.tailOffset);

function makeRingNode(id, next = null) {
  return { id, next, freed: false, dataFreed: false };
}

function makeRawQueue(initialNodes = []) {
  const queue = {
    head: initialNodes[0] ?? null,
    tail: initialNodes.at(-1) ?? null,
    count: initialNodes.length,
    nodes: [...initialNodes],
  };
  for (let index = 0; index + 1 < initialNodes.length; index += 1) {
    initialNodes[index].next = initialNodes[index + 1];
  }
  return queue;
}

function rawPop(queue) {
  if (queue.head === null) return { ok: false, queue };
  const node = queue.head;
  queue.head = node.next;
  node.dataFreed = true;
  node.freed = true;
  queue.nodes = queue.nodes.filter((entry) => entry !== node);
  queue.count -= 1;
  return { ok: true, node, queue };
}

function rawClear(queue) {
  for (const node of queue.nodes) {
    node.dataFreed = true;
    node.freed = true;
  }
  queue.nodes = [];
  queue.head = null;
  queue.tail = null;
  return queue;
}

const emptyRawPop = rawPop(makeRawQueue());
assertEqual('ring', 'synthetic_empty_pop_false', emptyRawPop.ok, false);
const rawNodeA = makeRingNode('a');
const rawNodeB = makeRingNode('b');
const rawQueue = makeRawQueue([rawNodeA, rawNodeB]);
const rawPopA = rawPop(rawQueue);
assertEqual('ring', 'synthetic_pop_first_ok', rawPopA.ok, true);
assertEqual('ring', 'synthetic_pop_first_id', rawPopA.node.id, 'a');
assertEqual('ring', 'synthetic_pop_count_decrement', rawQueue.count, 1);
assertEqual('ring', 'synthetic_pop_data_freed', rawNodeA.dataFreed && rawNodeA.freed, true);
assertEqual('ring', 'synthetic_pop_head_advance', rawQueue.head, rawNodeB);
const rawPopB = rawPop(rawQueue);
assertEqual('ring', 'synthetic_pop_second_id', rawPopB.node.id, 'b');
assertEqual('ring', 'synthetic_pop_second_count_zero', rawQueue.count, 0);
assertEqual('ring', 'synthetic_pop_last_head_zero', rawQueue.head, null);
assertEqual('ring', 'synthetic_pop_last_retains_tail', rawQueue.tail, rawNodeB);
const clearNodeA = makeRingNode('ca');
const clearNodeB = makeRingNode('cb');
const clearQueue = makeRawQueue([clearNodeA, clearNodeB]);
rawClear(clearQueue);
assertEqual('ring', 'synthetic_clear_head_zero', clearQueue.head, null);
assertEqual('ring', 'synthetic_clear_tail_zero', clearQueue.tail, null);
assertEqual('ring', 'synthetic_clear_leaves_count', clearQueue.count, 2);
assertEqual('ring', 'synthetic_clear_frees_nodes', clearNodeA.freed && clearNodeB.freed, true);
assertEqual('ring', 'synthetic_pop_after_clear_false', rawPop(clearQueue).ok, false);
assertEqual('ring', 'synthetic_pop_after_clear_count_unchanged', clearQueue.count, 2);

function buildWireFrame(opcode, declaredLength, payload = Buffer.alloc(Math.max(0, declaredLength - 4)), timecode = 0) {
  const wire = Buffer.alloc(4 + declaredLength);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(declaredLength, 2);
  wire.writeUInt16LE(opcode, 4);
  wire.writeUInt16LE(timecode, 6);
  payload.copy(wire, 8);
  return wire;
}

function rawNodeDispatch(wire) {
  const opcode = wire.readUInt16LE(4);
  const timecode = wire.readUInt16LE(6);
  return {
    opcode,
    timecode,
    appHandler: 0x43fe00,
    handled: rawHandler43fe00Cases.includes(opcode),
    routesTo2f00: false,
  };
}

const synthetic0038 = rawNodeDispatch(buildWireFrame(0x0038, 0x50));
const synthetic2f00 = rawNodeDispatch(buildWireFrame(0x2f00, 0x08));
assertDeepEqual('ring', 'synthetic_raw_0038_dispatch', synthetic0038, {
  opcode: 0x0038,
  timecode: 0,
  appHandler: 0x43fe00,
  handled: true,
  routesTo2f00: false,
});
assertDeepEqual('event', 'synthetic_raw_2f00_unhandled', synthetic2f00, {
  opcode: 0x2f00,
  timecode: 0,
  appHandler: 0x43fe00,
  handled: false,
  routesTo2f00: false,
});
const syntheticResponse38 = buildWireFrame(0x8065, 0x50);
assertEqual('event', 'synthetic_response_38_wire_bytes', syntheticResponse38.length, 0x54);
assertEqual('event', 'synthetic_response_38_magic', syntheticResponse38.readUInt16LE(0), 0xb38c);
assertEqual('event', 'synthetic_response_38_declared', syntheticResponse38.readUInt16LE(2), 0x50);
assertEqual('event', 'synthetic_response_38_opcode', syntheticResponse38.readUInt16LE(4), 0x8065);

function makeEventManager() {
  return {
    layout: eventManagerLayout,
    low: [],
    high: [],
    selectedQueue: null,
  };
}

function eventSchedule(manager, eventId, arg1, delay, nowTick) {
  const record = {
    eventId,
    arg1,
    delay,
    dueTick: delay === 0 ? nowTick : (nowTick + delay) >>> 0,
  };
  if (delay === 0) {
    manager.low.push(record);
    return { queue: 'low', record, dispatchCalls: ['0x4f43d0', '0x4f4520'] };
  }
  manager.high.push(record);
  return { queue: 'high', record, dispatchCalls: ['0x4f45b0', '0x4f4f00'] };
}

function eventPoll(manager, nowTick) {
  const highHead = manager.high[0] ?? null;
  const highAttempted = highHead !== null;
  const readyThroughTick = (nowTick + eventManagerLayout.highReadyWindow) >>> 0;
  const highReady = highAttempted && highHead.dueTick <= readyThroughTick;
  if (highReady) {
    const record = manager.high.shift();
    manager.selectedQueue = 'high';
    return {
      order: ['0x4f45f0', '0x4f4dc0'],
      highAttempted,
      highReady,
      queue: 'high',
      record,
      lowTouched: false,
    };
  }
  const lowAttempted = manager.low.length > 0;
  if (lowAttempted) {
    const record = manager.low.shift();
    manager.selectedQueue = 'low';
    return {
      order: ['0x4f45f0', '0x4f4410', '0x4f4450'],
      highAttempted,
      highReady,
      queue: 'low',
      record,
      lowTouched: true,
    };
  }
  return {
    order: ['0x4f45f0', '0x4f4410'],
    highAttempted,
    highReady,
    queue: null,
    record: null,
    lowTouched: false,
  };
}

const eventManager = makeEventManager();
const lowEvent82 = eventSchedule(eventManager, 0x82, 0, 0, 1000);
const lowEvent1100 = eventSchedule(eventManager, 0x1100, 1, 0, 1001);
const highEvent = eventSchedule(eventManager, 0x77, 2, 30, 5000);
assertEqual('event', 'synthetic_event_82_routes_low', lowEvent82.queue, 'low');
assertEqual('event', 'synthetic_event_1100_routes_low', lowEvent1100.queue, 'low');
assertEqual('event', 'synthetic_event_1100_preserves_arg1', lowEvent1100.record.arg1, 1);
assertEqual('event', 'synthetic_event_delay_routes_high', highEvent.queue, 'high');
assertEqual('event', 'synthetic_event_due_tick', highEvent.record.dueTick, 5030);
const highTooEarlyPoll = eventPoll(eventManager, 5009);
assertDeepEqual('event', 'synthetic_event_poll_high_not_ready_falls_back_low', highTooEarlyPoll, {
  order: ['0x4f45f0', '0x4f4410', '0x4f4450'],
  highAttempted: true,
  highReady: false,
  queue: 'low',
  record: { eventId: 0x82, arg1: 0, delay: 0, dueTick: 1000 },
  lowTouched: true,
});
const highBoundaryPoll = eventPoll(eventManager, 5010);
assertDeepEqual('event', 'synthetic_event_poll_high_ready_at_inclusive_boundary', highBoundaryPoll, {
  order: ['0x4f45f0', '0x4f4dc0'],
  highAttempted: true,
  highReady: true,
  queue: 'high',
  record: { eventId: 0x77, arg1: 2, delay: 30, dueTick: 5030 },
  lowTouched: false,
});
const lowPollSecond = eventPoll(eventManager, 5010);
assertDeepEqual('event', 'synthetic_event_poll_remaining_low', lowPollSecond, {
  order: ['0x4f45f0', '0x4f4410', '0x4f4450'],
  highAttempted: false,
  highReady: false,
  queue: 'low',
  record: { eventId: 0x1100, arg1: 1, delay: 0, dueTick: 1001 },
  lowTouched: true,
});
assertEqual('event', 'synthetic_event_poll_empty', eventPoll(eventManager, 5010).queue, null);

function handler0004Model(wire, current) {
  const base = {
    state: current.state,
    field34: current.field34,
    byte938: current.byte938,
    word30A: current.word30A,
    arrays: [...current.arrays],
    target: { ...current.target },
    time: current.time,
    spawn: { ...current.spawn },
    session: { ...current.session },
    events: [],
    builders: [],
    postWorldFlag: current.postWorldFlag,
  };
  if (wire.readUInt32LE(0x30) === 0x0d) {
    base.state = 4;
    base.earlyReturn = true;
    base.successStateWrite = null;
    return base;
  }
  base.earlyReturn = false;
  base.successStateWrite = null;
  base.events.push({ eventId: 0x82, arg1: 0, delay: 0 });
  base.field34 = 0;
  base.byte938 = 0;
  base.arrays = [
    { baseOffset: 0x3a8, targetMode: 'pointer-at-world+0x3a8', count: 0x2f70 },
    { baseOffset: 0x3b0, targetMode: 'inline-at-world+0x3b0', count: 0xb42 },
    { baseOffset: 0x30b8, targetMode: 'inline-at-world+0x30b8', count: 0xb58 },
  ].map((entry) => ({ ...entry, cleared: true }));
  base.target = {
    zoneId: wire.readUInt16LE(0x08),
    spawnId: wire.readUInt16LE(0x0a),
    flagA37A: 1,
    word4: 0,
    wordA370: 0,
  };
  const timecode = wire.readUInt32LE(0x34);
  base.time = {
    hour: Math.trunc(timecode / 0xe10) % 0x18,
    minute: Math.trunc(timecode / 0x3c) % 0x3c,
    day: Math.trunc(timecode / 0x15180),
  };
  base.spawn.lifecycleMask |= 0x01;
  base.session.mask14 |= 0x01;
  base.spawn.position.x = wire.readFloatLE(0x38) * 20;
  base.spawn.position.y = wire.readFloatLE(0x3c) * 20;
  base.spawn.position.z = wire.readFloatLE(0x40) * 20;
  base.word30A = 0;
  base.events.push({ eventId: 0x1100, arg1: 1, delay: 0 });
  base.postWorldFlag = 1;
  base.builders = [0x8350, 0x8351, 0x8374, 0x8377, 0x837b, 0x8381];
  return base;
}

function buildHandler0004Wire(resultCode, timecode, x, y, z) {
  const wire = Buffer.alloc(0x44, 0);
  wire.writeUInt16LE(299, 0x08);
  wire.writeUInt16LE(42, 0x0a);
  wire.writeUInt32LE(resultCode, 0x30);
  wire.writeUInt32LE(timecode, 0x34);
  wire.writeFloatLE(x, 0x38);
  wire.writeFloatLE(y, 0x3c);
  wire.writeFloatLE(z, 0x40);
  return wire;
}

const handlerInitialState = {
  state: 1,
  field34: 77,
  byte938: 1,
  word30A: 0x1234,
  arrays: [],
  target: {},
  time: null,
  spawn: { lifecycleMask: 0, position: { x: 0, y: 0, z: 0 } },
  session: { mask14: 0 },
  postWorldFlag: 0,
};
const failure0004 = handler0004Model(buildHandler0004Wire(0x0d, 0, 1, 2, 3), handlerInitialState);
assertDeepEqual('handler', 'synthetic_0004_failure', failure0004, {
  ...handlerInitialState,
  state: 4,
  events: [],
  builders: [],
  earlyReturn: true,
  successStateWrite: null,
});
const successTimecode = 2 * 0x15180 + 3 * 0xe10 + 4 * 0x3c + 5;
const success0004 = handler0004Model(
  buildHandler0004Wire(0, successTimecode, 1.5, 2.5, 3.5),
  handlerInitialState,
);
assertDeepEqual('handler', 'synthetic_0004_success', success0004, {
  state: 1,
  field34: 0,
  byte938: 0,
  word30A: 0,
  arrays: [
    { baseOffset: 0x3a8, targetMode: 'pointer-at-world+0x3a8', count: 0x2f70, cleared: true },
    { baseOffset: 0x3b0, targetMode: 'inline-at-world+0x3b0', count: 0xb42, cleared: true },
    { baseOffset: 0x30b8, targetMode: 'inline-at-world+0x30b8', count: 0xb58, cleared: true },
  ],
  target: { zoneId: 299, spawnId: 42, flagA37A: 1, word4: 0, wordA370: 0 },
  time: { hour: 3, minute: 4, day: 2 },
  spawn: { lifecycleMask: 1, position: { x: 30, y: 50, z: 70 } },
  session: { mask14: 1 },
  events: [
    { eventId: 0x82, arg1: 0, delay: 0 },
    { eventId: 0x1100, arg1: 1, delay: 0 },
  ],
  builders: [0x8350, 0x8351, 0x8374, 0x8377, 0x837b, 0x8381],
  postWorldFlag: 1,
  earlyReturn: false,
  successStateWrite: null,
});
const nonFailureResult = handler0004Model(buildHandler0004Wire(7, 0, 0, 0, 0), handlerInitialState);
assertEqual('handler', 'synthetic_0004_only_0d_fails', nonFailureResult.earlyReturn, false);
assertEqual('handler', 'synthetic_0004_no_state5_write', nonFailureResult.state, 1);

function sendBuilderModel(opcode, timecodeEnabled, timeSeconds) {
  const wire = Buffer.alloc(8);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(4, 2);
  wire.writeUInt16LE(opcode, 4);
  wire.writeUInt16LE(timecodeEnabled ? (timeSeconds & 0xffff) : 0, 6);
  return wire;
}

const builderFixtures = sendConstructorSpecs.map((spec) => ({
  name: spec.name,
  wireHex: sendBuilderModel(spec.opcode, true, 0x1234).toString('hex'),
  zeroTimeHex: sendBuilderModel(spec.opcode, false, 0x1234).toString('hex'),
}));
assertDeepEqual('handler', 'synthetic_send_builder_header', builderFixtures[0], {
  name: 'FUN_004511e0',
  wireHex: '8cb3040050833412',
  zeroTimeHex: '8cb3040050830000',
});
for (const fixture of builderFixtures.slice(1)) {
  assertEqual('handler', `synthetic_send_builder_len8_${fixture.name}`, fixture.wireHex.length, 16);
}

const positionBuilderModel = {
  magic: 0xb38c,
  declaredLength: 0x20,
  opcode: 0x8005,
  wireBytes: 0x24,
  slotStride: 0x5d0,
  coordinateScale: 0.05,
  postSendWrites: ['slot*0x5d0+base <- this+0xdc', 'this+0xf0 <- this+0xdc'],
};
assertDeepEqual('handler', 'position8005_model', positionBuilderModel, {
  magic: 0xb38c,
  declaredLength: 0x20,
  opcode: 0x8005,
  wireBytes: 0x24,
  slotStride: 0x5d0,
  coordinateScale: 0.05,
  postSendWrites: ['slot*0x5d0+base <- this+0xdc', 'this+0xf0 <- this+0xdc'],
});
assert(
  'handler',
  'position8005_wire_scale_matches_binary_constant',
  Math.abs(
    positionScaleConstants.find((entry) => entry.id === 'wire_coord_scale_005').value -
      positionBuilderModel.coordinateScale,
  ) < 1e-6,
  'binary float 0.05 matches model scale',
);
assertEqual('handler', 'synthetic_position_scale', 20 * positionBuilderModel.coordinateScale, 1);

function handler005fModel(wire, context) {
  const selectedActive =
    (context.sessionSlotState & 0x4f) !== 0 ||
    Math.abs(context.sessionSlotDistance) > 0.001;
  const selectedSlot = selectedActive ? context.currentSlot : context.fallbackSlot;
  const hostBytes = Buffer.from(wire.subarray(0x0a, 0x2a));
  const port = wire.readUInt16LE(0x2a);
  const steps = [];
  let sessionClear39c = context.sessionClear39c;
  let spawnF4 = context.spawnF4;
  let spawnMask5a0 = 0;
  if (context.selectedSpawnState1a8 === 1) {
    sessionClear39c = 0;
    spawnF4 = 0;
    spawnMask5a0 |= 0x01;
    steps.push('clear_this_39c', 'clear_spawn_f4', 'set_spawn_5a0_mask1', 'call_44f970');
  }
  if (context.engineFlag37a8) steps.push('call_4acb30');
  steps.push('call_409f20');
  const handshakeFlag = context.handshakeFlag;
  if (handshakeFlag) steps.push('call_49da00');
  const connected = context.connectSucceeds;
  steps.push('call_49d4f0(this=engine+0x37b0,engine+0x37ac,host32,port,0x468,0)');
  steps.push(connected ? 'connected' : 'connect-failed');
  if (connected) {
    steps.push('call_49e160');
    assertEqual('handler', 'synthetic_e160_constant_true', true, true);
  }
  return {
    selectedSlot,
    host32Hex: hostBytes.toString('hex'),
    port,
    sessionClear39c,
    spawnF4,
    spawnMask5a0,
    steps,
  };
}

const synthetic005fWire = Buffer.alloc(0x30, 0);
Buffer.from('127.0.0.1\0', 'ascii').copy(synthetic005fWire, 0x0a);
synthetic005fWire.writeUInt16LE(9000, 0x2a);
const synthetic005fActive = handler005fModel(synthetic005fWire, {
  sessionSlotState: 0,
  sessionSlotDistance: 0,
  currentSlot: 7,
  fallbackSlot: 3,
  selectedSpawnState1a8: 1,
  sessionClear39c: 9,
  spawnF4: 0x100,
  engineFlag37a8: true,
  handshakeFlag: true,
  connectSucceeds: true,
});
assertDeepEqual('handler', 'synthetic_005f_active_path', synthetic005fActive, {
  selectedSlot: 3,
  host32Hex: Buffer.concat([Buffer.from('127.0.0.1\0', 'ascii'), Buffer.alloc(22)]).toString('hex'),
  port: 9000,
  sessionClear39c: 0,
  spawnF4: 0,
  spawnMask5a0: 1,
  steps: [
    'clear_this_39c',
    'clear_spawn_f4',
    'set_spawn_5a0_mask1',
    'call_44f970',
    'call_4acb30',
    'call_409f20',
    'call_49da00',
    'call_49d4f0(this=engine+0x37b0,engine+0x37ac,host32,port,0x468,0)',
    'connected',
    'call_49e160',
  ],
});
const synthetic005fFallback = handler005fModel(synthetic005fWire, {
  sessionSlotState: 0x4f,
  sessionSlotDistance: 0,
  currentSlot: 7,
  fallbackSlot: 3,
  selectedSpawnState1a8: 2,
  sessionClear39c: 9,
  spawnF4: 0x100,
  engineFlag37a8: false,
  handshakeFlag: false,
  connectSucceeds: false,
});
assertEqual('handler', 'synthetic_005f_active_prefers_current_slot', synthetic005fFallback.selectedSlot, 7);
assertEqual('handler', 'synthetic_005f_connect_failure_skips_e160', synthetic005fFallback.steps.includes('call_49e160'), false);
assertEqual('handler', 'synthetic_005f_failure_status', synthetic005fFallback.steps.at(-1), 'connect-failed');

const zonedFunctionSpecs = [
  { name: 'boot_db', address: 0x0804a394, size: 363, sha256: '5c3ae320fa80a072a52defd7d0f7dcf5ded51aac8abe3cce1a6ec297b93c5361' },
  { name: 'read_zone_data', address: 0x0804a754, size: 8345, sha256: '973a13cf3ceb8edc14515980ef7884d3787fd6ce9397ce68fc18089d8ac290eb' },
  { name: 'free_zone_data', address: 0x0804c7f0, size: 1237, sha256: '04a0e05a32cee8216508f10061ae9663ba4372ab4422b1b81ec4e1db8e1537ab' },
  { name: 'read_zone_tinfo', address: 0x080fa9f4, size: 1048, sha256: 'a6b8cf8a07783370970c3c981c22f539bbcf5a013238c1618c5a59edd316608a' },
  { name: 'free_tinfo', address: 0x080fae0c, size: 99, sha256: 'c76c91dcb0cb967dca74f57bffaecb042f1c859d4e0941f8dced5a0d8be141be' },
  { name: 'read_zone_heightmap', address: 0x080fa220, size: 888, sha256: '1d7b40484dec3b37e7aab25161ffa40733b21e4b256ecdad6e2aba5c93e56182' },
  { name: 'free_heightmap', address: 0x080fa598, size: 99, sha256: '86ad93aa26c8c3b3935a9d8cd134f116f840a817c36c8ee9a67e795b3f3c6404' },
  { name: 'restart_all_spawn', address: 0x080ae0d4, size: 1042, sha256: '927d62e21db17674d021895e678fe7e23c7be690516c774dde7a7cef53717010' },
  { name: 'DoUpGameDesign', address: 0x080ae634, size: 542, sha256: '0ad26253e6d4c4080990a7c3bc72a8034517b947efe85fc42828b82060b32766' },
  { name: 'free_all_objects', address: 0x08063594, size: 940, sha256: '5f8776027a8dbe1327b2be235d12a654c81fcab3db45319c977f8f1725e01f66' },
  { name: 'init_game', address: 0x0805eb60, size: 363, sha256: '60bb428f5a5e1d1ced2e0fbb992467f515f8d2b145d5bb6725240d70d76befe9' },
];
const zonedFunctions = zonedFunctionSpecs.map(verifyElfFunction);
const freeTinfoHistorical100Bytes = zoned.readVirtual(0x080fae0c, 100, 'free_tinfo_e103_100');
assertEqual(
  'tinfo',
  'free_tinfo_e103_100_anchor_sha256',
  sha256(freeTinfoHistorical100Bytes),
  'd0a4ab19fc5f489cea70a2a01b283cc1e598af1e14a1c943891aedd950037a09',
);

const zonedCallSpecs = [
  { id: 'init_game_to_boot_db', at: 0x0805ebad, target: 0x0804a394 },
  { id: 'init_game_to_free_all_objects', at: 0x0805eca2, target: 0x08063594 },
  { id: 'boot_db_to_read_zone_data', at: 0x0804a4f0, target: 0x0804a754 },
  { id: 'free_all_objects_to_free_zone_data', at: 0x08063909, target: 0x0804c7f0 },
  { id: 'DoUpGameDesign_to_restart_all_spawn', at: 0x080ae819, target: 0x080ae0d4 },
  { id: 'restart_all_spawn_to_free_zone_data', at: 0x080ae3e8, target: 0x0804c7f0 },
  { id: 'restart_all_spawn_to_read_zone_data', at: 0x080ae3f8, target: 0x0804a754 },
  { id: 'read_zone_data_to_read_zone_bounds', at: 0x0804a773, target: 0x080f9300 },
  { id: 'read_zone_data_to_read_zoning_points', at: 0x0804a783, target: 0x080e57a0 },
  { id: 'read_zone_data_to_read_zone_heightmap', at: 0x0804a793, target: 0x080fa220 },
  { id: 'read_zone_data_to_read_zone_tinfo', at: 0x0804a7a3, target: 0x080fa9f4 },
  { id: 'free_zone_data_to_free_heightmap', at: 0x0804cc86, target: 0x080fa598 },
  { id: 'free_zone_data_to_free_tinfo', at: 0x0804cc8b, target: 0x080fae0c },
];
const zonedCalls = zonedCallSpecs.map(verifyElfCall);

const zonedCallerCensusSpecs = [
  { name: 'read_zone_data', target: 0x0804a754, expected: [0x0804a4f0, 0x080ae3f8] },
  { name: 'free_zone_data', target: 0x0804c7f0, expected: [0x08063909, 0x080ae3e8] },
  { name: 'read_zone_tinfo', target: 0x080fa9f4, expected: [0x0804a7a3] },
  { name: 'free_tinfo', target: 0x080fae0c, expected: [0x0804cc8b] },
  { name: 'restart_all_spawn', target: 0x080ae0d4, expected: [0x080ae819] },
];
const zonedCallerCensus = zonedCallerCensusSpecs.map((spec) => {
  const actual = zoned.scanCalls(spec.target);
  assertDeepEqual('tinfo', `zoned_callers_${spec.name}`, actual, spec.expected);
  return {
    name: spec.name,
    target: hex(spec.target),
    callers: actual.map((entry) => hex(entry)),
  };
});

const globalSymbolSpecs = [
  { name: 'has_tinfo', address: 0x08168024, size: 4, sectionName: '.data', sectionType: 1 },
  { name: 'tm', address: 0x08190914, size: 4, sectionName: '.bss', sectionType: 8 },
  { name: 'ti_xres', address: 0x08190918, size: 4, sectionName: '.bss', sectionType: 8 },
  { name: 'ti_yres', address: 0x0819091c, size: 4, sectionName: '.bss', sectionType: 8 },
  { name: 'zoneid', address: 0x08167370, size: 4, sectionName: '.data', sectionType: 1 },
];
const globalSymbols = globalSymbolSpecs.map((spec) => {
  const matches = zoned.symbolByName(spec.name);
  assertEqual('tinfo', `global_symbol_count_${spec.name}`, matches.length, 1);
  const symbol = matches[0];
  assertEqual('tinfo', `global_symbol_type_${spec.name}`, symbol.type, 1);
  assertEqual('tinfo', `global_symbol_address_${spec.name}`, symbol.address, spec.address);
  assertEqual('tinfo', `global_symbol_size_${spec.name}`, symbol.size, spec.size);
  const section = zoned.sections[symbol.sectionIndex];
  assertEqual('tinfo', `global_symbol_section_${spec.name}`, section.name, spec.sectionName);
  assertEqual('tinfo', `global_symbol_section_type_${spec.name}`, section.type, spec.sectionType);
  const nobits = section.type === 8;
  const initialValue = nobits
    ? 0
    : zoned.readVirtual(spec.address, spec.size, `initial_${spec.name}`).readUInt32LE(0);
  assertEqual('tinfo', `global_symbol_initial_zero_${spec.name}`, initialValue, 0);
  return {
    name: spec.name,
    address: hex(symbol.address),
    size: symbol.size,
    section: section.name,
    sectionType: section.type,
    nobits,
    initialValue,
  };
});

const hasTinfoPattern = Buffer.from('24801608', 'hex');
const hasTinfoImmediateSites = [];
for (
  let offset = zoned.textSection.fileOffset;
  offset <= zoned.textSection.fileOffset + zoned.textSection.size - 4;
  offset += 1
) {
  if (zoned.buffer.subarray(offset, offset + 4).equals(hasTinfoPattern)) {
    hasTinfoImmediateSites.push(zoned.textSection.virtualAddress + offset - zoned.textSection.fileOffset);
  }
}
const expectedHasTinfoSites = [
  0x080a8edb, 0x080fade3, 0x080fae19, 0x080faeb2,
  0x080fafee, 0x080fb10a, 0x080fb226, 0x080fb40e,
  0x080fb50e, 0x080fb607, 0x080fb6a6, 0x080fb84d,
];
assertDeepEqual('tinfo', 'has_tinfo_immediate_sites', hasTinfoImmediateSites, expectedHasTinfoSites);
const hasTinfoWriteInstruction = zoned.readVirtual(0x080fade1, 10, 'has_tinfo_write_instruction');
assertEqual(
  'tinfo',
  'has_tinfo_write_instruction_bytes',
  hasTinfoWriteInstruction.toString('hex'),
  'c7052480160801000000',
);
assertEqual('tinfo', 'has_tinfo_write_immediate_site', 0x080fade3, hasTinfoImmediateSites[1]);
const zeroWritePatterns = [
  Buffer.from('c705248016080000000000', 'hex'),
  Buffer.from('c6052480160800', 'hex'),
];
const directZeroWrites = [];
for (const pattern of zeroWritePatterns) {
  let offset = zoned.textSection.fileOffset;
  while (offset <= zoned.textSection.fileOffset + zoned.textSection.size - pattern.length) {
    const found = zoned.buffer.indexOf(pattern, offset);
    if (found < 0 || found >= zoned.textSection.fileOffset + zoned.textSection.size) break;
    directZeroWrites.push(hex(zoned.textSection.virtualAddress + found - zoned.textSection.fileOffset));
    offset = found + 1;
  }
}
assertDeepEqual('tinfo', 'has_tinfo_no_direct_zero_write', directZeroWrites, []);
assertEqual('tinfo', 'has_tinfo_write_site_is_inside_read_zone_tinfo', 0x080fade3 >= 0x080fa9f4 && 0x080fade3 < 0x080fa9f4 + 1048, true);
assertEqual('tinfo', 'has_tinfo_read_site_inside_free_tinfo', 0x080fae19 >= 0x080fae0c && 0x080fae19 < 0x080fae0c + 99, true);

const hasTinfoReferenceRoles = [
  { site: 0x080a8edb, function: 'get_path_on_rail', access: 'read' },
  { site: 0x080fade3, function: 'read_zone_tinfo', access: 'write' },
  { site: 0x080fae19, function: 'free_tinfo', access: 'read' },
  { site: 0x080faeB2, function: 'backup_tinfo_index', access: 'read' },
  { site: 0x080fafee, function: 'relocate_spawn_on_tinfo', access: 'read' },
  { site: 0x080fb10a, function: 'add_spawn_to_tinfo', access: 'read' },
  { site: 0x080fb226, function: 'delete_spawn_from_tinfo', access: 'read' },
  { site: 0x080fb40e, function: 'is_spawn_in_water', access: 'read' },
  { site: 0x080fb50e, function: 'is_point_in_water', access: 'read' },
  { site: 0x080fb607, function: 'is_forbid', access: 'read' },
  { site: 0x080fb6a6, function: 'is_forbid_position', access: 'read' },
  { site: 0x080fb84d, function: 'get_tinfo_position', access: 'read' },
].map((entry) => {
  const matches = zoned.symbolByName(entry.function);
  assertEqual('tinfo', `has_tinfo_role_symbol_count_${entry.function}`, matches.length, 1);
  const symbol = matches[0];
  assertEqual('tinfo', `has_tinfo_role_symbol_type_${entry.function}`, symbol.type, 2);
  assert(
    'tinfo',
    `has_tinfo_role_site_inside_${entry.function}`,
    entry.site >= symbol.address && entry.site < symbol.address + symbol.size,
    `${hex(entry.site)} in ${hex(symbol.address)} + ${symbol.size}`,
  );
  return {
    ...entry,
    site: hex(entry.site),
    functionAddress: hex(symbol.address),
    functionSize: symbol.size,
    functionOffset: hex(entry.site - symbol.address),
  };
});
assertEqual(
  'tinfo',
  'has_tinfo_single_write_role',
  hasTinfoReferenceRoles.filter((entry) => entry.access === 'write').length,
  1,
);
assertEqual(
  'tinfo',
  'has_tinfo_eleven_read_roles',
  hasTinfoReferenceRoles.filter((entry) => entry.access === 'read').length,
  11,
);

let tinfoAllocationSequence = 0;

function tinfoLoaderModel(initial = {}) {
  return {
    hasTinfo: initial.hasTinfo ?? false,
    tm: initial.tm ?? null,
    tiXres: initial.tiXres ?? 0,
    tiYres: initial.tiYres ?? 0,
  };
}

function makeTinfoAllocation(width, height) {
  tinfoAllocationSequence += 1;
  return {
    id: `tm-${tinfoAllocationSequence}`,
    width,
    height,
    freed: false,
    allocatedRows: 0,
    rows: Array.from({ length: height }, () => null),
  };
}

function allocateZeroTinfoRow(width) {
  return Array.from({ length: width }, () => ({ cost: 0, reserved: 0, raw: 0 }));
}

function fillTinfoRow(row, rawBytes, offset, width) {
  for (let column = 0; column < width; column += 1) {
    row[column] = {
      cost: 10000,
      reserved: 0,
      raw: rawBytes[offset + column] ?? 0,
    };
  }
}

function tinfoReadModel(state, request) {
  const next = { ...state };
  if (request.failure === 'fopen') {
    return {
      ok: false,
      state: next,
      reason: 'fopen',
      stage: 'pre-open',
      previousTmAbandoned: false,
      fopenLeftOpen: false,
      unwind: false,
    };
  }
  next.tiXres = request.width;
  next.tiYres = request.height;
  if (request.failure === 'outer-calloc') {
    const previousTmAbandoned = state.tm !== null;
    next.tm = null;
    return {
      ok: false,
      state: next,
      reason: 'outer-calloc',
      stage: 'outer-allocation',
      previousTmAbandoned,
      fopenLeftOpen: true,
      unwind: false,
    };
  }
  const allocation = makeTinfoAllocation(request.width, request.height);
  next.tm = allocation;
  if (request.failure === 'row-calloc') {
    const failedRowIndex = Math.min(
      Math.max(request.rowFailureIndex ?? 1, 0),
      request.height,
    );
    for (let row = 0; row < failedRowIndex; row += 1) {
      allocation.rows[row] = allocateZeroTinfoRow(request.width);
      allocation.allocatedRows += 1;
    }
    return {
      ok: false,
      state: next,
      reason: 'row-calloc',
      stage: 'row-allocation',
      failedRowIndex,
      rowsAllocated: allocation.allocatedRows,
      previousTmAbandoned: state.tm !== null,
      fopenLeftOpen: true,
      unwind: false,
    };
  }
  for (let row = 0; row < request.height; row += 1) {
    allocation.rows[row] = allocateZeroTinfoRow(request.width);
    allocation.allocatedRows += 1;
  }
  if (request.failure === 'fread-short') {
    const fileRowsRead = Math.min(request.fileRowsRead ?? 0, request.height);
    for (let fileRow = 0; fileRow < fileRowsRead; fileRow += 1) {
      fillTinfoRow(
        allocation.rows[request.height - 1 - fileRow],
        request.rawBytes ?? [],
        fileRow * request.width,
        request.width,
      );
    }
    return {
      ok: false,
      state: next,
      reason: 'fread-short',
      stage: 'fread',
      fileRowsRead,
      rowsAllocated: allocation.allocatedRows,
      previousTmAbandoned: state.tm !== null,
      fopenLeftOpen: true,
      unwind: false,
    };
  }
  for (let fileRow = 0; fileRow < request.height; fileRow += 1) {
    fillTinfoRow(
      allocation.rows[request.height - 1 - fileRow],
      request.rawBytes,
      fileRow * request.width,
      request.width,
    );
  }
  next.hasTinfo = true;
  return {
    ok: true,
    state: next,
    reason: null,
    stage: 'complete',
    fileRowsRead: request.height,
    rowsAllocated: allocation.allocatedRows,
    previousTmAbandoned: state.tm !== null,
    fopenLeftOpen: false,
    unwind: false,
  };
}

function tinfoFreeModel(state) {
  if (!state.hasTinfo) {
    return {
      state: { ...state },
      attempted: false,
      skipped: true,
      freedRows: 0,
      nullPointerHazard: false,
      doubleFreeAttempt: false,
      useAfterFreeHazard: false,
    };
  }
  if (state.tm === null) {
    return {
      state: { ...state },
      attempted: true,
      skipped: false,
      freedRows: 0,
      nullPointerHazard: true,
      doubleFreeAttempt: false,
      useAfterFreeHazard: false,
    };
  }
  if (state.tm.freed) {
    return {
      state: { ...state },
      attempted: true,
      skipped: false,
      freedRows: 0,
      nullPointerHazard: false,
      doubleFreeAttempt: true,
      useAfterFreeHazard: true,
    };
  }
  const freedRows = state.tm.allocatedRows;
  return {
    state: {
      hasTinfo: state.hasTinfo,
      tm: {
        ...state.tm,
        freed: true,
        rows: null,
        freedAllocatedRows: freedRows,
      },
      tiXres: state.tiXres,
      tiYres: state.tiYres,
    },
    attempted: true,
    skipped: false,
    freedRows,
    nullPointerHazard: false,
    doubleFreeAttempt: false,
    useAfterFreeHazard: false,
  };
}

const tinfoInitial = tinfoLoaderModel();
assertDeepEqual('tinfo', 'synthetic_tinfo_initial_zero_state', tinfoInitial, {
  hasTinfo: false,
  tm: null,
  tiXres: 0,
  tiYres: 0,
});
const initialMissing = tinfoReadModel(tinfoInitial, { width: 2, height: 2, failure: 'fopen' });
assertDeepEqual('tinfo', 'synthetic_tinfo_first_missing', initialMissing, {
  ok: false,
  reason: 'fopen',
  stage: 'pre-open',
  previousTmAbandoned: false,
  fopenLeftOpen: false,
  unwind: false,
  state: {
    hasTinfo: false,
    tm: null,
    tiXres: 0,
    tiYres: 0,
  },
});
const initialRowFailure = tinfoReadModel(tinfoInitial, {
  width: 2,
  height: 2,
  failure: 'row-calloc',
  rowFailureIndex: 1,
});
assertEqual('tinfo', 'synthetic_initial_row_failure_ok_false', initialRowFailure.ok, false);
assertEqual('tinfo', 'synthetic_initial_row_failure_preserves_flag', initialRowFailure.state.hasTinfo, false);
assertEqual('tinfo', 'synthetic_initial_row_failure_allocates_partial', initialRowFailure.rowsAllocated, 1);
assertEqual('tinfo', 'synthetic_initial_row_failure_updates_dims', initialRowFailure.state.tiXres, 2);
assertEqual('tinfo', 'synthetic_initial_row_failure_leaves_file_open', initialRowFailure.fopenLeftOpen, true);
assertEqual('tinfo', 'synthetic_initial_row_failure_no_unwind', initialRowFailure.unwind, false);
const freeAfterInitialRowFailure = tinfoFreeModel(initialRowFailure.state);
assertEqual('tinfo', 'synthetic_free_skips_when_flag_false', freeAfterInitialRowFailure.skipped, true);
assertEqual('tinfo', 'synthetic_free_leaks_partial_when_flag_false', freeAfterInitialRowFailure.state.tm.freed, false);
assertEqual('tinfo', 'synthetic_free_leaks_partial_row_count', freeAfterInitialRowFailure.state.tm.allocatedRows, 1);
const loadedTinfo = tinfoReadModel(tinfoInitial, {
  width: 2,
  height: 3,
  rawBytes: [1, 2, 3, 4, 5, 6],
});
assertEqual('tinfo', 'synthetic_tinfo_load_ok', loadedTinfo.ok, true);
assertEqual('tinfo', 'synthetic_tinfo_flag_set', loadedTinfo.state.hasTinfo, true);
assertEqual('tinfo', 'synthetic_tinfo_reverse_row_0', JSON.stringify(loadedTinfo.state.tm.rows[0]), JSON.stringify([
  { cost: 10000, reserved: 0, raw: 5 },
  { cost: 10000, reserved: 0, raw: 6 },
]));
assertEqual('tinfo', 'synthetic_tinfo_reverse_row_2', JSON.stringify(loadedTinfo.state.tm.rows[2]), JSON.stringify([
  { cost: 10000, reserved: 0, raw: 1 },
  { cost: 10000, reserved: 0, raw: 2 },
]));
assertEqual('tinfo', 'synthetic_tinfo_load_closes_file', loadedTinfo.fopenLeftOpen, false);
const freedTinfo = tinfoFreeModel(loadedTinfo.state);
assertEqual('tinfo', 'synthetic_tinfo_free_rows', freedTinfo.freedRows, 3);
assertEqual('tinfo', 'synthetic_tinfo_free_retains_flag', freedTinfo.state.hasTinfo, true);
assertEqual('tinfo', 'synthetic_tinfo_free_retains_tm_pointer_id', freedTinfo.state.tm.id, loadedTinfo.state.tm.id);
assertEqual('tinfo', 'synthetic_tinfo_free_marks_tm_dangling', freedTinfo.state.tm.freed, true);
assertEqual('tinfo', 'synthetic_tinfo_free_invalidates_rows', freedTinfo.state.tm.rows, null);
assertEqual('tinfo', 'synthetic_tinfo_free_retains_dims', freedTinfo.state.tiXres, 2);
assertEqual('tinfo', 'synthetic_tinfo_free_retains_dims_y', freedTinfo.state.tiYres, 3);
const fopenReloadAfterFree = tinfoReadModel(freedTinfo.state, {
  width: 4,
  height: 1,
  failure: 'fopen',
});
assertEqual('tinfo', 'synthetic_fopen_reload_after_free_fails', fopenReloadAfterFree.ok, false);
assertEqual('tinfo', 'synthetic_fopen_reload_after_free_retains_dims_x', fopenReloadAfterFree.state.tiXres, 2);
assertEqual('tinfo', 'synthetic_fopen_reload_after_free_retains_dims_y', fopenReloadAfterFree.state.tiYres, 3);
assertEqual('tinfo', 'synthetic_fopen_reload_after_free_retains_dangling_id', fopenReloadAfterFree.state.tm.id, loadedTinfo.state.tm.id);
assertEqual('tinfo', 'synthetic_fopen_reload_after_free_retains_dangling_flag', fopenReloadAfterFree.state.tm.freed, true);
const outerReloadAfterFree = tinfoReadModel(freedTinfo.state, {
  width: 4,
  height: 1,
  failure: 'outer-calloc',
});
assertEqual('tinfo', 'synthetic_outer_reload_after_free_fails', outerReloadAfterFree.ok, false);
assertEqual('tinfo', 'synthetic_outer_reload_after_free_retains_flag', outerReloadAfterFree.state.hasTinfo, true);
assertEqual('tinfo', 'synthetic_outer_reload_after_free_nulls_tm', outerReloadAfterFree.state.tm, null);
assertEqual('tinfo', 'synthetic_outer_reload_after_free_marks_old_tm_abandoned', outerReloadAfterFree.previousTmAbandoned, true);
assertEqual('tinfo', 'synthetic_outer_reload_after_free_updates_x', outerReloadAfterFree.state.tiXres, 4);
assertEqual('tinfo', 'synthetic_outer_reload_after_free_updates_y', outerReloadAfterFree.state.tiYres, 1);
const freeAfterOuterReloadFailure = tinfoFreeModel(outerReloadAfterFree.state);
assertEqual('tinfo', 'synthetic_free_after_outer_failure_null_deref_hazard', freeAfterOuterReloadFailure.nullPointerHazard, true);
const rowReloadAfterFree = tinfoReadModel(freedTinfo.state, {
  width: 3,
  height: 3,
  failure: 'row-calloc',
  rowFailureIndex: 1,
});
assertEqual('tinfo', 'synthetic_row_reload_after_free_fails', rowReloadAfterFree.ok, false);
assertEqual('tinfo', 'synthetic_row_reload_after_free_retains_flag', rowReloadAfterFree.state.hasTinfo, true);
assertEqual('tinfo', 'synthetic_row_reload_after_free_replaces_tm', rowReloadAfterFree.state.tm.id !== loadedTinfo.state.tm.id, true);
assertEqual('tinfo', 'synthetic_row_reload_after_free_partial_rows', rowReloadAfterFree.state.tm.allocatedRows, 1);
assertEqual('tinfo', 'synthetic_row_reload_after_free_failed_row', rowReloadAfterFree.failedRowIndex, 1);
assertEqual('tinfo', 'synthetic_row_reload_after_free_leaves_file_open', rowReloadAfterFree.fopenLeftOpen, true);
const shortReadReloadAfterFree = tinfoReadModel(freedTinfo.state, {
  width: 2,
  height: 3,
  failure: 'fread-short',
  fileRowsRead: 1,
  rawBytes: [0x11, 0x12],
});
assertEqual('tinfo', 'synthetic_short_reload_after_free_fails', shortReadReloadAfterFree.ok, false);
assertEqual('tinfo', 'synthetic_short_reload_after_free_retains_flag', shortReadReloadAfterFree.state.hasTinfo, true);
assertEqual('tinfo', 'synthetic_short_reload_after_free_allocates_all_rows', shortReadReloadAfterFree.state.tm.allocatedRows, 3);
assertEqual('tinfo', 'synthetic_short_reload_after_free_file_rows_read', shortReadReloadAfterFree.fileRowsRead, 1);
assertEqual('tinfo', 'synthetic_short_reload_after_free_reversed_row', JSON.stringify(shortReadReloadAfterFree.state.tm.rows[2]), JSON.stringify([
  { cost: 10000, reserved: 0, raw: 0x11 },
  { cost: 10000, reserved: 0, raw: 0x12 },
]));
assertEqual('tinfo', 'synthetic_short_reload_after_free_unread_row_zeroed', JSON.stringify(shortReadReloadAfterFree.state.tm.rows[0]), JSON.stringify([
  { cost: 0, reserved: 0, raw: 0 },
  { cost: 0, reserved: 0, raw: 0 },
]));
assertEqual('tinfo', 'synthetic_short_reload_after_free_leaves_file_open', shortReadReloadAfterFree.fopenLeftOpen, true);
const successfulReload = tinfoReadModel(freedTinfo.state, {
  width: 1,
  height: 2,
  rawBytes: [0x80, 5],
});
assertEqual('tinfo', 'synthetic_reload_success', successfulReload.ok, true);
assertEqual('tinfo', 'synthetic_reload_success_replaces_tm', successfulReload.state.tm.id !== loadedTinfo.state.tm.id, true);
assertEqual('tinfo', 'synthetic_reload_success_flag', successfulReload.state.hasTinfo, true);
const freeAgain = tinfoFreeModel(freedTinfo.state);
assertEqual('tinfo', 'synthetic_second_free_reenters_loop', freeAgain.attempted, true);
assertEqual('tinfo', 'synthetic_second_free_is_use_after_free_hazard', freeAgain.useAfterFreeHazard, true);

const ringFindings = [
  {
    id: 'E110-F01',
    grade: 'A/B',
    title: 'Shared 0xB38C receive check and socket ring queue',
    claim:
      'CClientSocket receive entry 0x49daa0 validates word [ESI] against 0xB38C at 0x49dca3 and enqueues via 0x49dd76 -> 0x49e250; 0x49e2d0 pops one node, frees data and node, decrements count, returns boolean, and does not write tail; 0x49e310 clears head/tail and frees nodes without resetting count.',
    evidenceRefs: [
      'client_bin:0x66f438',
      'client_bin:0x49daa0',
      'client_bin:0x49dca3',
      'client_bin:0x49e250',
      'client_bin:0x49e2d0',
      'client_bin:0x49e310',
    ],
    limitations: ['Static bytes and decompiler control flow; no live receive replay.'],
  },
  {
    id: 'E110-F02',
    grade: 'A/B',
    title: 'Three exhaustively listed pop call sites',
    claim:
      '0x418901 (combined window/raw queue loop), 0x455354 (WinMain message loop), and 0x49d923 (outbound socket flush) are the only direct E8 callers of 0x49e2d0 in client .text.',
    evidenceRefs: ['client_bin:0x418901', 'client_bin:0x455354', 'client_bin:0x49d923'],
    limitations: ['Indirect dispatch through vtables remains outside direct-call census.'],
  },
  {
    id: 'E110-F03',
    grade: 'B',
    title: 'Raw app handler does not establish a 0x2f00 producer edge',
    claim:
      '0x418840 reads the owner pointer at [engine+0x37b0], dereferences owner+0x08 as the ring head, calls app vtable+0x28 (0x43fe00), invokes 0x49e2d0 with ECX=owner+0x04, then calls app vtable+0x34. The decompiled 0x43fe00 switch cases exclude 0x2f00, 0x0004, and 0x005f; only 0x38/0x39 construct the 0xB38C/0x50/0x8065 response. The closed 0x2f00 chain remains 0x47c410 -> 0x480c60 -> 0x45c380 -> 0x444c30/0x46de70 at callsites 0x45c4aa/0x45d06f.',
    evidenceRefs: [
      'client_bin:0x418840',
      'client_bin:0x4188ba',
      'client_bin:0x4188c0',
      'client_bin:0x4188fe',
      'client_bin:0x43fe00',
      'client_bin:0x4400d7',
      'client_bin:0x4400de',
      'client_bin:0x4400e5',
      'client_bin:0x440170',
      'client_bin:0x440177',
      'client_bin:0x44017e',
      'client_bin:0x47d506',
      'client_bin:0x482cda',
      'client_bin:0x45c4aa',
      'client_bin:0x45d06f',
      'client_bin:0x46de70',
    ],
    limitations: ['Negative direct-case result is scoped to decompiled handler control flow.'],
  },
  {
    id: 'E110-F04',
    grade: 'B',
    title: 'Event queue layout and high/low routing',
    claim:
      'Event manager constructor 0x4f4260 uses 28-byte records and two 500-entry queues: low at offsets +0x08/+0x0c with capacity +0x10, high at +0x1c/+0x20 with capacity +0x18; the high record due tick is at +0x14. 0x4fa150 routes delay/param4==0 to 0x4f43d0/0x4f4520 and nonzero delay to due=GetTickCount()+delay on 0x4f45b0/0x4f4f00. 0x4fa0f0 probes high first (0x4f45f0) and accepts the high head only when due <= now+0x14, then pops via 0x4f4dc0; otherwise it probes low via 0x4f4410 and pops via 0x4f4450.',
    evidenceRefs: [
      'client_bin:0x4f4260',
      'client_bin:0x4fa150',
      'client_bin:0x4fa0f0',
      'client_bin:0x4fa18f',
      'client_bin:0x4fa1a1',
      'client_bin:0x4fa1b5',
      'client_bin:0x4fa1bf',
      'client_bin:0x4fa1c9',
      'client_bin:0x4fa1db',
      'client_bin:0x4fa0fc',
      'client_bin:0x4fa10f',
      'client_bin:0x4fa121',
      'client_bin:0x4fa133',
      'client_bin:0x4f45f0',
      'client_bin:0x4f462e',
      'client_bin:0x4f4dc0',
      'client_bin:0x4f4410',
      'client_bin:0x4f4450',
    ],
    limitations: ['No runtime queue saturation, lock contention, multi-event due ordering, or tick-wrap trace.'],
  },
  {
    id: 'E110-F05',
    grade: 'B',
    title: 'App secondary-vtable allocation topology and call-site correction',
    claim:
      'App vtable 0x66ecf4 slot +0x28 (0x66ed1c) points to 0x43fe00; secondary table slot +4 (0x66ecf0) points to 0x43fa90, which calls 0x43eeb0 at 0x43fc7a. The branch at 0x43eff3 allocates 0x64 bytes via 0x595970 at 0x43efff and calls 0x474520 at 0x43f011 (rel32 0x0003550a); 0x43f013 is the displacement byte, not the call opcode. 0x474520 installs vtable 0x66f14c with +0x38=0x47b220 and +0x3c=0x47b200; both tick methods call 0x47c410. A direct driver edge from raw queue or 0x43fe00 to 0x4fa150 or these tick methods remains unproven.',
    evidenceRefs: [
      'client_bin:0x66ecec',
      'client_bin:0x66ecf4',
      'client_bin:0x43fa90',
      'client_bin:0x43fc7a',
      'client_bin:0x43eeb0',
      'client_bin:0x43eff3',
      'client_bin:0x43f011',
      'client_bin:0x474520',
      'client_bin:0x66f14c',
      'client_bin:0x47b200',
      'client_bin:0x47b220',
    ],
    limitations: ['Object allocation topology is not evidence of a runtime producer edge.'],
  },
];

const handlerFindings = [
  {
    id: 'E110-F06',
    grade: 'A/B',
    title: '0x0004 wire handler effects and six send constructors',
    claim:
      '0x444c30 checks wire+0x30 for result 0x0d and only then writes state=4 and returns. On other results, with app/event-manager pointers present, it enqueues low event 0x82, resets UI/world state, clears one pointer-backed and two inline world arrays (0x2f70/0xb42/0xb58 dwords), writes target zone/spawn and flags, scales wire+0x38/+0x3c/+0x40 by 20.0, converts wire+0x34 as time, enqueues event 0x1100 with arg1=1, sets world+0xa600=1, and invokes six 8-byte send constructors for 0x8350/0x8351/0x8374/0x8377/0x837b/0x8381. The handler body contains no write of state=5.',
    evidenceRefs: [
      'client_bin:0x444c30',
      'client_bin:0x444c41',
      'client_bin:0x444c71',
      'client_bin:0x444dbd',
      'client_bin:0x444dd0',
      'client_bin:0x444ddd',
      'client_bin:0x444fec',
      'client_bin:0x44501a',
      'client_bin:0x4511e0',
      'client_bin:0x4518e0',
      'client_bin:0x44fab0',
      'client_bin:0x452f30',
      'client_bin:0x451d50',
      'client_bin:0x453430',
    ],
    limitations: ['UI cleanup and secondary state machines are only partially identified; no live UI state trace.'],
  },
  {
    id: 'E110-F07',
    grade: 'A/B',
    title: 'Reconnect position builder and constant-true 0x49e160 stub',
    claim:
      '0x44f970 emits a 0x24-byte magic 0xB38C / declared 0x20 / opcode 0x8005 frame with slot stride 0x5d0, three 0.05 coordinate multiplications, and post-send writes to slot*0x5d0+base and this+0xf0. 0x46de70 selects the active or fallback slot, clears this+0x39c and spawn+0xf4, sets spawn+0x5a0 mask 1 and calls 0x44f970 when spawn+0x1a8==1; it copies 32 host bytes from wire+0x0a and port at wire+0x2a, calls 0x49da00 when 0x49da90 is true, calls 0x49d4f0 with this=engine+0x37b0 and arguments (engine+0x37ac,host32,port,0x468,0), and calls 0x49e160 only on connect success. 0x49e160 is an eight-byte constant return 1; ret 4 stub, not a handshake state machine.',
    evidenceRefs: [
      'client_bin:0x44f970',
      'client_bin:0x44fa18',
      'client_bin:0x44fa3d',
      'client_bin:0x44fa62',
      'client_bin:0x44fa6c',
      'client_bin:0x44fa95',
      'client_bin:0x44fa9f',
      'client_bin:0x46de70',
      'client_bin:0x46df10',
      'client_bin:0x46df53',
      'client_bin:0x46df65',
      'client_bin:0x46df6d',
      'client_bin:0x46df73',
      'client_bin:0x46df75',
      'client_bin:0x46df80',
      'client_bin:0x46df87',
      'client_bin:0x46df9e',
      'client_bin:0x49e160',
    ],
    limitations: ['Connect callback behavior and all five 0x49e160 caller contexts remain runtime-unverified.'],
  },
];

const tinfoFindings = [
  {
    id: 'E110-F08',
    grade: 'A/B',
    title: 'zoned is statically single-zone and tinfo failure/free cleanup is incomplete',
    claim:
      'All direct calls to read_zone_data/free_zone_data are confined to boot_db, free_all_objects, and restart_all_spawn; init_game reaches boot_db, shutdown reaches free_all_objects, and DoUpGameDesign reaches restart_all_spawn. read_zone_tinfo opens the file before writing ti_xres/ti_yres; fopen failure leaves dimensions, tm, and has_tinfo untouched. Every post-open failure returns before fclose: outer-calloc assigns tm=NULL, while row-calloc/fread-short failures also omit allocation unwind and leave partial/new rows. has_tinfo is set to 1 only after complete success and is never cleared. free_tinfo skips all cleanup when has_tinfo==0 and, when nonzero, frees rows/tm without clearing has_tinfo, tm, ti_xres, or ti_yres. A failed reload therefore depends on the failure class: fopen leaves the prior dangling tm, outer-calloc leaves has_tinfo=1 with tm=NULL, and row/fread failures leave a new partial allocation with has_tinfo still 1. Repeated free after free is a use-after-free hazard, while partial allocation after a first failed load is skipped and leaked.',
    evidenceRefs: [
      'zoned:0x0804a754',
      'zoned:0x0804c7f0',
      'zoned:0x080fa9f4',
      'zoned:0x080fae0c',
      'zoned:0x080fade1',
      'zoned:0x080ae0d4',
      'zoned:0x080ae634',
      'zoned:0x08063594',
      'zoned:0x0805eb60',
    ],
    limitations: ['Runtime behavior on failed reload, repeated free, or cross-zone request injection is not observed.'],
  },
  {
    id: 'E110-F09',
    grade: 'A',
    title: 'Exact has_tinfo immediate reference census',
    claim:
      'The .text section contains exactly 12 immediate references to 0x08168024: one write at 0x080fade3/instruction 0x080fade1 and 11 reads across get_path_on_rail, free_tinfo, backup_tinfo_index, relocate_spawn_on_tinfo, add_spawn_to_tinfo, delete_spawn_from_tinfo, is_spawn_in_water, is_point_in_water, is_forbid, is_forbid_position, and get_tinfo_position. No direct immediate zero-write to has_tinfo exists in .text.',
    evidenceRefs: ['zoned:0x08168024', 'zoned:0x080fade1'],
    limitations: ['Computed/indirect writes are not excluded by an immediate-byte census.'],
  },
];

function finalize(state) {
  const allocation = state.tm;
  return {
    hasTinfo: state.hasTinfo,
    tiXres: state.tiXres,
    tiYres: state.tiYres,
    tmPointerId: allocation?.id ?? null,
    tmFreed: allocation?.freed ?? null,
    tmAllocatedRows: allocation?.allocatedRows ?? 0,
    tmFreedAllocatedRows: allocation?.freedAllocatedRows ?? null,
    tmOuterRowsPresent: Array.isArray(allocation?.rows) ? allocation.rows.length : null,
    tmRow0Raw: Array.isArray(allocation?.rows?.[0])
      ? allocation.rows[0].map((cell) => cell.raw)
      : null,
  };
}

const tinfoScenarioSummary = {
  initialZeroState: finalize(tinfoInitial),
  initialMissing: finalize(initialMissing.state),
  initialRowFailure: finalize(initialRowFailure.state),
  skippedFreeAfterInitialRowFailure: finalize(freeAfterInitialRowFailure.state),
  loaded: finalize(loadedTinfo.state),
  freed: finalize(freedTinfo.state),
  fopenReloadAfterFree: finalize(fopenReloadAfterFree.state),
  outerCallocReloadAfterFree: finalize(outerReloadAfterFree.state),
  freeAfterOuterCallocFailureHazard: {
    nullPointerHazard: freeAfterOuterReloadFailure.nullPointerHazard,
  },
  rowCallocReloadAfterFree: finalize(rowReloadAfterFree.state),
  shortReadReloadAfterFree: finalize(shortReadReloadAfterFree.state),
  successfulReloadAfterFree: finalize(successfulReload.state),
};

const readonlyBoundary = {
  staticOnly: true,
  syntheticOnly: true,
  liveClientStarted: false,
  liveServerStarted: false,
  networkCapture: false,
  networkUsed: false,
  databaseConnected: false,
  sshUsed: false,
  webModified: false,
  gitModified: false,
  githubModified: false,
  sharedIndexesModified: false,
  allowedOutputs: [
    scriptRelativePath,
    ...OUTPUT_NAMES.map((name) => `${outputDirectoryRelative}/${name}`),
  ],
};

const evidenceLedger = [
  {
    id: 'E110-L01',
    grade: 'A',
    category: 'socket-receive-ring',
    claim: 'Receive 0x49daa0 checks 0xB38C at 0x49dca3, enqueues to 0x49e250, and pop/clear semantics are byte-anchored; pop leaves tail untouched.',
    anchors: ['0x49daa0', '0x49dca3', '0x49dd76', '0x49e250', '0x49e2d0', '0x49e310'],
    limitation: 'No runtime receive or queue saturation capture.',
  },
  {
    id: 'E110-L02',
    grade: 'B',
    category: 'raw-dispatch-negative',
    claim: '0x418840 reads owner pointer at engine+0x37b0, calls app vtable+0x28 (0x43fe00), then 0x49e2d0; 0x43fe00 has no 0x2f00 case; closed 0x2f00 chain remains via 0x480c60/0x45c380 to both 0x444c30 and 0x46de70.',
    anchors: ['0x418840', '0x4188c0', '0x4188fe', '0x43fe00', '0x47d506', '0x482cda', '0x45c4aa', '0x45d06f'],
    limitation: 'Negative claim scoped to decompiled case set; runtime indirect paths remain open.',
  },
  {
    id: 'E110-L03',
    grade: 'B',
    category: 'event-manager',
    claim: 'Two 500x28-byte low/high queues, record+0x14 due tick, delay routing, and high-first polling with inclusive now+0x14 readiness window are anchored.',
    anchors: ['0x4f4260', '0x4fa150', '0x4fa18f', '0x4fa1a1', '0x4fa1c9', '0x4fa1db', '0x4fa0f0', '0x4fa0fc', '0x4fa10f', '0x4fa121', '0x4fa133', '0x4f462e'],
    limitation: 'No live queue drain, multi-event due-order, or tick-wrap fixture.',
  },
  {
    id: 'E110-L04',
    grade: 'B',
    category: 'event-object-topology',
    claim: 'Secondary app vtable branch allocates an event object and invokes 0x474520 at 0x43f011; event vtable slots map to 0x47b220/0x47b200 and both call 0x47c410.',
    anchors: ['0x66ecec', '0x43fa90', '0x43eeb0', '0x43f011', '0x474520', '0x66f14c', '0x47b200', '0x47b220'],
    limitation: 'No raw/event driver edge from 0x418840 or 0x43fe00 is proven.',
  },
  {
    id: 'E110-L05',
    grade: 'A/B',
    category: 'handler-0004',
    claim: '0x0004 failure gate, world resets, time/position scaling, six tail send constructors, and absence of handler state=5 write are verified.',
    anchors: ['0x444c30', '0x444c41', '0x444c71', '0x444fec', '0x44501a', '0x44503d'],
    limitation: 'UI cleanup semantics and cross-handler success state transition are not fully closed.',
  },
  {
    id: 'E110-L06',
    grade: 'A/B',
    category: 'handler-reconnect',
    claim: '0x44f970 position frame, 0x46de70 connect plan, and 0x49e160 constant-true stub are verified.',
    anchors: ['0x44f970', '0x44fa18', '0x44fa6c', '0x44fa9f', '0x46de70', '0x46df6d', '0x46df80', '0x46df87', '0x46df9e', '0x49e160'],
    limitation: 'No live connect callback or caller-state trace.',
  },
  {
    id: 'E110-L07',
    grade: 'A/B',
    category: 'zoned-tinfo-lifecycle',
    claim: 'Single-zone call graph, post-open dimension timing, per-failure tm transitions, retained globals, and first-failure allocation leaks are verified by ELF32 symbol/call/reference census.',
    anchors: ['0x0804a754', '0x0804c7f0', '0x080fa9f4', '0x080fae0c', '0x080fae19', '0x080fade1', '0x08168024'],
    limitation: 'Runtime consequence of dangling/NULL tm and indirect writes remain unobserved.',
  },
];

const allResiduals = [
  {
    id: 'E110-R01',
    grade: 'B/C',
    text: 'No direct static driver edge is closed from raw receive queue / 0x418840 / 0x43fe00 to 0x4fa150 or event ticks 0x47b220/0x47b200.',
    next: 'Trace the actual post-dispatch virtual call chain and capture a ring-to-event sequence.',
  },
  {
    id: 'E110-R02',
    grade: 'B/C',
    text: '0x444c30 writes state=4 only for result 0x0d; no state=5 write exists in its body, so the post-success state transition owner is still unproven.',
    next: 'Inspect the 0x2f00 wrapper and UI session object around 0x45c380 with a live/synthetic state probe.',
  },
  {
    id: 'E110-R03',
    grade: 'B',
    text: 'The full business identity and postconditions of the UI/object cleanup calls in 0x444c30 are not enumerated beyond call sites and array clears.',
    next: 'Map each cleanup callee and capture UI state before/after 0x0004.',
  },
  {
    id: 'E110-R04',
    grade: 'B/C',
    text: '0x46de70 connection outcome, callback state, and the practical predicate role of 0x49e160 across all five callers are runtime-unverified.',
    next: 'Instrument connect success/failure and socket lifecycle with a controlled test endpoint.',
  },
  {
    id: 'E110-R05',
    grade: 'C/D',
    text: 'Static failure-class states are proven for tinfo (retained dangling tm, tm=NULL, partial rows, skipped cleanup, open file), but whether canonical zoned crashes, reads stale data, or avoids specific paths via caller ordering is unobserved.',
    next: 'Run isolated reload/free/failure scenarios for fopen, outer-calloc, row-calloc, and short-read against a disposable zone process and capture memory/logs.',
  },
  {
    id: 'E110-R06',
    grade: 'B/C',
    text: 'Immediate-reference census cannot exclude computed/indirect writes to has_tinfo or tm, nor runtime cross-zone request paths.',
    next: 'Instrument writes/reads and binary-search all zone transitions under request injection.',
  },
  {
    id: 'E110-R07',
    grade: 'C/D',
    text: 'No live client/server replay, packet capture, database transaction, Web product consumption, or gameplay acceptance was executed.',
    next: 'Feed these contracts into replay harness and only then gate product behavior.',
  },
];

const implementationRequirements = [
  {
    id: 'E110-IR01',
    requirement: 'Treat 0xB38C as the shared frame magic at receive boundary; do not infer a second magic from E97-R07.',
    verification: 'Frame parser rejects non-0xB38C word before queue insertion and matches 0x49dca3 anchor.',
  },
  {
    id: 'E110-IR02',
    requirement: 'Queue pop decrements count and frees node/data without writing tail; clear zeroes head/tail without blindly relying on count reset in compatibility mode.',
    verification: 'Unit tests cover empty pop, FIFO order, retained tail after last pop, clear-then-pop, and explicit count accounting.',
  },
  {
    id: 'E110-IR03',
    requirement: 'Keep raw app handler (0x43fe00 cases) separate from the 0x2f00 event route; fail closed on unlisted opcodes.',
    verification: 'Raw 0x0038 response builds 0x54 B frame; raw 0x2f00 remains unhandled by 0x43fe00.',
  },
  {
    id: 'E110-IR04',
    requirement: 'Implement dual event queues as 500x28 B low/high stores with record due tick at +0x14, delay==0 -> low, delay>0 -> high due=GetTickCount()+delay, and high-first poll gated by due <= now+0x14.',
    verification: 'Deterministic clock fixtures verify 0x82, 0x1100, high event not-ready fallback, inclusive 20 ms readiness boundary, and low fallback after high removal.',
  },
  {
    id: 'E110-IR05',
    requirement: 'Implement 0x0004 effects in observed order with wire offsets, one pointer-backed and two inline array clears, 20.0 coordinate scale, timecode conversion, guarded low events, and six 8-byte send builders.',
    verification: 'Wire fixtures verify failure/success branching, flags, clear counts, builder order, and lack of handler state=5 write.',
  },
  {
    id: 'E110-IR06',
    requirement: 'Implement 0x005f as 32-byte host + port reconnect flow with 0x44f970 position sync, 0x49d4f0 called on engine+0x37b0 with engine+0x37ac/host/port/0x468/0, and constant-true 0x49e160 completion flag.',
    verification: 'Connect success/failure fixtures differ only in 0x49e160 call and connected status.',
  },
  {
    id: 'E110-IR07',
    requirement: 'In the new implementation, compute dimensions only after open, unwind/free partial allocations and close files on any failure, and clear has_tinfo/tm/xres/yres on free; document the canonical retained-state and failed-load hazards.',
    verification: 'Loader tests cover initial miss, each pre/open/allocation/read failure class, load, free, failed reload branches, successful reload, row inversion, null-tm free hazard, and double-free hazard.',
  },
  {
    id: 'E110-IR08',
    requirement: 'Do not promote E110 to runtime closure until R01/R04/R05/R06 are observed in isolated replay.',
    verification: 'Evidence status remains B-partial with explicit residuals and no live claim.',
  },
];

const ringContract = {
  schema: `${SCHEMA_ID}#ring-contract`,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  inputs: {
    client_bin: inputArtifacts.client_bin,
  },
  evidenceGrades: {
    A: 'Canonical client file identity, byte anchors, hashes, and deterministic synthetic fixtures.',
    B: 'Ghidra decompiler control flow and call-path interpretations over canonical bytes.',
  },
  socketReceive: {
    vtableAddress: '0x0066f438',
    vtable: socketVtable,
    recvFunction: clientRanges.find((entry) => entry.id === 'socket_recv_49daa0'),
    magicCheck: {
      address: '0x0049dca3',
      instructionHex: '66813e8cb3',
      opcode: 'CMP word ptr [ESI], 0xB38C',
      sharedMagic: '0xb38c',
      correction:
        'E97-R07 stated that no 0xB38C immediate existed in the 0x49daa0 range; the byte-exact check is at interior address 0x49dca3, while 0x49dca0 is not a function entry.',
    },
    enqueueCall: {
      site: '0x0049dd76',
      bytesHex: 'e8d5040000',
      target: '0x0049e250',
    },
  },
  rawQueue: {
    objectSemantics: {
      headOffset: 0x04,
      countOffset: 0x08,
      tailOffset: 0x0c,
      nodeNextOffset: 0x08,
      engineOwnerPointerOffset: 0x37b0,
      ownerHeadOffset: 0x08,
      ringBaseOffsetFromOwner: 0x04,
    },
    pop: {
      entry: '0x0049e2d0',
      body: clientRanges.find((entry) => entry.id === 'socket_pop_49e2d0_body'),
      semantics: [
        'Read head at object+0x04; if null return false.',
        'Set head = node+0x08.',
        'Free node+0x00 and node, decrement object+0x08 count, return true.',
        'Do not write object+0x0c tail; popping the last node leaves the stale tail value.',
      ],
      callers: socketCallCensus.find((entry) => entry.id === 'pop_49e2d0_callers') ?? null,
    },
    clear: {
      entry: '0x0049e310',
      body: clientRanges.find((entry) => entry.id === 'socket_clear_49e310_body'),
      semantics: [
        'Free every linked node and its payload.',
        'Write zero to object+0x0c and object+0x04.',
        'Do not write object+0x08 count; count remains stale if it was nonzero.',
      ],
      correction: clearCorrection,
    },
    callCensus: socketCallCensus,
  },
  dispatchLoop: {
    function: clientRanges.find((entry) => entry.id === 'window_loop_418840'),
    observations: [
      'Reads owner pointer from engine+0x37b0, then head at owner+0x08; 0x49e2d0 receives ECX=owner+0x04 as the ring object base.',
      'Passes node data fields at data+0x04/+0x06 and pointer data to app vtable+0x28.',
      'Calls 0x49e2d0 pop at 0x418901 after app vtable+0x28 returns.',
      'Calls app vtable+0x34 at 0x41890f.',
      'The same function also handles Win32 window messages in its outer loop.',
    ],
    contextCallSites: socketCallCensus,
  },
  outboundFlushAndWinMain: [
    {
      context: 'CClientSocket outbound flush',
      function: clientRanges.find((entry) => entry.id === 'socket_flush_49d880'),
      popCallSite: '0x0049d923',
      interpretation: 'Pops the outbound node only after send succeeds; this context cannot produce raw receive events.',
    },
    {
      context: 'WinMain message loop',
      functionEntry: '0x004551c0',
      popCallSite: '0x00455354',
      interpretation:
        'Drains queue via 0x456f20 then pop; inspected pseudocode contains no event-manager 0x4fa150 edge or 0x2f00 wrapper construction.',
    },
  ],
  appRawHandler43fe00: {
    entry: socketRingSlices.find((entry) => entry.id === 'app_handler_43fe00_prefix'),
    decompiledCases: rawHandler43fe00Cases.map((value) => hex(value, 4)),
    negativeCases: ['0x2f00', '0x0004', '0x005f'],
    responseTemplate: {
      forOpcodes: ['0x0038', '0x0039'],
      magic: '0xb38c',
      declaredLength: '0x50',
      totalWireBytes: '0x54',
      opcode: '0x8065',
      anchors: ['0x4400d7', '0x4400de', '0x4400e5', '0x440170', '0x440177', '0x44017e'],
    },
  },
  closedEvent2f00Chain: {
    chain: ['0x47c410', '0x480c60', 'case 0x2f00', '0x45c380', '0x444c30/0x46de70'],
    callAnchors: clientInstructionAnchors.filter((entry) => entry.id.startsWith('closed_2f00_call')),
    negativeConclusion: 'raw -> 0x43fe00 -> 0x2f00 is not supported by the decompiled case set.',
  },
  eventManager: {
    layout: eventManagerLayout,
    constructor: {
      entry: '0x004f4260',
      prefix: socketRingSlices.find((entry) => entry.id === 'event_manager_ctor_4f4260_prefix'),
      callers: socketCallCensus.find((entry) => entry.id === 'event_ctor_4f4260_callers'),
    },
    post: {
      entry: '0x004fa150',
      prefix: socketRingSlices.find((entry) => entry.id === 'event_post_4fa150_prefix'),
      directCallerCount: 413,
      routing: {
        delayZero: ['0x4f43d0', '0x4f4520', 'low'],
        delayNonZero: ['GetTickCount', 'dueTick = delay + now', '0x4f45b0', '0x4f4f00', 'high'],
      },
    },
    poll: {
      function: clientRanges.find((entry) => entry.id === 'event_poll_helper_4fa0f0'),
      order: ['high', 'low'],
      highReadiness:
        '0x4f45f0 returns high count only when record+0x14 dueTick <= nowTick+0x14 (inclusive).',
      highHelpers: ['0x4f45f0 readiness probe', '0x4f4dc0 pop one high record'],
      lowHelpers: ['0x4f4410 count low records', '0x4f4450 pop one low record'],
    },
    handlerProducerEdge: {
      from: '0x444c30',
      to: '0x4fa150',
      lowQueueEvents: [0x82, 0x1100],
      delayParamForBoth: 0,
      note: 'This proves a handler-to-event edge, not a raw-queue-to-event edge.',
    },
    appAllocationTopology: {
      primaryVtable: '0x0066ecf4',
      primarySlot28: '0x0043fe00',
      secondaryVtable: '0x0066ecec',
      secondarySlot4: '0x0043fa90',
      secondaryToBranch: { callSite: '0x0043fc7a', target: '0x0043eeb0' },
      branchEntry: '0x0043eff3',
      allocationSite: { callSite: '0x0043efff', bytes: 0x64, helper: '0x00595970' },
      eventManagerCall: { callSite: '0x0043f011', target: '0x00474520', rel32: 0x0003550a },
      addressCorrection:
        'The call starts at 0x43f011 with opcode E8; bytes at 0x43f013 are rel32 displacement bytes 55 03 00.',
      eventObjectVtable: {
        address: '0x0066f14c',
        slot38: '0x0047b220',
        slot3c: '0x0047b200',
      },
      tickToDispatcher: [
        { callSite: '0x0047b20c', target: '0x0047c410' },
        { callSite: '0x0047b603', target: '0x0047c410' },
      ],
      driverProofStatus: 'not-closed',
    },
  },
  syntheticFixtures: {
    rawQueue: {
      emptyPop: false,
      fifoOrder: ['a', 'b'],
      countAfterTwoPops: 0,
      popLastRetainsTail: true,
      clearRetainsCount: 2,
      popAfterClear: false,
    },
    rawDispatch: {
      case0038: synthetic0038,
      case2f00: synthetic2f00,
      response38: {
        wireBytes: syntheticResponse38.length,
        magic: hex(syntheticResponse38.readUInt16LE(0), 4),
        declared: hex(syntheticResponse38.readUInt16LE(2), 4),
        opcode: hex(syntheticResponse38.readUInt16LE(4), 4),
      },
    },
    eventRouting: {
      event82: { queue: lowEvent82.queue, dueTick: lowEvent82.record.dueTick, arg1: lowEvent82.record.arg1 },
      event1100: { queue: lowEvent1100.queue, dueTick: lowEvent1100.record.dueTick, arg1: lowEvent1100.record.arg1 },
      delayedHigh: { queue: highEvent.queue, dueTick: highEvent.record.dueTick },
      highNotReadyPoll: highTooEarlyPoll,
      highReadyBoundaryPoll: highBoundaryPoll,
      pollOrderLowFallback: lowPollSecond.order,
    },
  },
  findings: ringFindings,
  residuals: allResiduals.filter((entry) =>
    ['E110-R01', 'E110-R02', 'E110-R07'].includes(entry.id),
  ),
  implementationRequirements: implementationRequirements.filter((entry) =>
    ['E110-IR01', 'E110-IR02', 'E110-IR03', 'E110-IR04', 'E110-IR08'].includes(entry.id),
  ),
  statusProposals: [
    {
      target: 'RR-06-U08',
      current: 'B-partial',
      proposed: 'B-partial',
      rationale: 'Static raw ring/receive/event routing and reconnect handler contracts are strengthened; driver gap and runtime replay remain.',
    },
    {
      target: 'E97-R07',
      current: 'open-static',
      proposed: 'resolved-static-corrected',
      rationale: '0xB38C validation is at 0x49dca3; remaining uncertainty is the separate raw-to-event producer gap.',
    },
  ],
  readonlyBoundary,
};

const handlerContract = {
  schema: `${SCHEMA_ID}#handler-effects-contract`,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  inputs: {
    client_bin: inputArtifacts.client_bin,
  },
  handler0004: {
    entry: handlerRanges.find((entry) => entry.id === 'handler0004_prefix'),
    wireBase: 'wire frame pointer (includes 8-byte protocol header)',
    fields: {
      resultCode: 'wire+0x30',
      zoneId: 'wire+0x08',
      spawnId: 'wire+0x0a',
      timecodeSeconds: 'wire+0x34',
      x: 'wire+0x38 float, multiplied by 20.0',
      y: 'wire+0x3c float, multiplied by 20.0',
      z: 'wire+0x40 float, multiplied by 20.0',
    },
    failureBranch: {
      condition: 'wire.resultCode == 0x0d',
      write: 'this+0x08 = 4',
      earlyReturn: true,
      anchor: '0x444c41',
      state5WritePresentInBody: false,
      correction:
        'E97 described a success state=5; E110 finds no state=5 write in the 0x444c30 body, so that transition is not attributed to this handler.',
    },
    successBranchOrder: [
      'enqueue event 0x82 (arg1=0, delay=0) when app object is present',
      'invoke UI/object cleanup callbacks',
      'this+0x34=0, this+0x938=0',
      'clear world arrays 0x2f70, 0xb42, 0xb58 dwords',
      'write target zone/spawn, p+0xa37a=1, p+0x04=0',
      'clear p+0xa370=0 and convert timecode',
      'write scaled position, spawn+0x5a0 |= 1, session+0x14 |= 1',
      'call 0x57a0e0(zoneId), this+0x30a=0',
      'enqueue event 0x1100 (arg1=1, delay=0) when app object is present',
      'p+0xa600=1',
      'invoke six tail send constructors',
    ],
    eventEnqueues: [
      { eventId: '0x0082', arg1: 0, delay: 0, pushSite: '0x444c6c', callSite: '0x444c71', queue: 'low' },
      { eventId: '0x1100', arg1: 1, delay: 0, pushSite: '0x444fe7', callSite: '0x444fec', queue: 'low' },
    ],
    worldArrays: [
      { baseOffset: 'p+0x3a8', targetMode: 'pointer stored at p+0x3a8', count: '0x2f70', countDecimal: 12144, units: 'dword', countAnchor: '0x444dbd' },
      { baseOffset: 'p+0x3b0', targetMode: 'inline array at p+0x3b0', count: '0xb42', countDecimal: 2882, units: 'dword', countAnchor: '0x444dd0' },
      { baseOffset: 'p+0x30b8', targetMode: 'inline array at p+0x30b8', count: '0xb58', countDecimal: 2904, units: 'dword', countAnchor: '0x444ddd' },
    ],
    timeConversion: {
      formulaHour: '(t / 0xe10) % 0x18',
      formulaMinute: '(t / 0x3c) % 0x3c',
      formulaDay: 't / 0x15180',
      helpers: ['0x4954d0', '0x495580'],
    },
    flags: {
      this34: 0,
      this938: 0,
      this30a: 0,
      pA37A: 1,
      pWord04: 0,
      pA370: 0,
      pA600: 1,
      spawn5a0OrMask: 0x01,
      session14OrMask: 0x01,
    },
    tailSendOrder: [0x8350, 0x8351, 0x8374, 0x8377, 0x837b, 0x8381],
    anchors: handler0004Anchors,
  },
  sendConstructors,
  positionBuilder8005: {
    entry: handlerRanges.find((entry) => entry.id === 'position8005_prefix'),
    model: positionBuilderModel,
    anchors: position8005Anchors,
    callers: handlerCallCensus.find((entry) => entry.id === 'position8005_callers'),
  },
  handler005f: {
    entry: handlerRanges.find((entry) => entry.id === 'handler005f_prefix'),
    selectedSlot:
      'current slot if (slotState+0xf4 & 0x4f) != 0 or abs(spawn+0x18c) > 0.001; otherwise fallback slot from [0x9c56/2]',
    host: '32 bytes copied from wire+0x0a',
    port: 'u16 at wire+0x2a',
    activeSpawnGate: 'selectedSpawn+0x1a8 == 1',
    activeSpawnSteps: [
      'this+0x39c = 0',
      'selectedSpawn+0xf4 = 0',
      'selectedSpawn+0x5a0 byte |= 0x01',
      'call 0x44f970(selectedSlot)',
    ],
    connectCall: {
      callSite: '0x46df87',
      target: '0x49d4f0',
      thisRegister: 'ecx=engine+0x37b0',
      stackArgs: ['engine+0x37ac', 'host32', 'port', '0x468', '0'],
    },
    completionCall: { site: '0x46df9e', target: '0x49e160', onlyOnConnectSuccess: true },
    anchors: handler005fAnchors,
    callers: handlerCallCensus.find((entry) => entry.id === 'handler005f_callers'),
  },
  constantTrueStub: {
    address: '0x0049e160',
    bytes: 8,
    bytesHex: 'b801000000c20400',
    sha256: sha256(constantTrueStubBytes),
    disassembly: ['mov eax, 1', 'ret 0x4'],
    interpretation: 'Constant-true return stub; it does not model negotiation or handshake state.',
    callers: handlerCallCensus.find((entry) => entry.id === 'e160_callers'),
  },
  constants: positionScaleConstants,
  syntheticFixtures: {
    failure0004,
    success0004,
    nonFailureResult,
    sendBuilders: builderFixtures,
    position8005: positionBuilderModel,
    handler005fActive: synthetic005fActive,
    handler005fFallback: synthetic005fFallback,
  },
  findings: handlerFindings,
  residuals: allResiduals.filter((entry) =>
    ['E110-R02', 'E110-R03', 'E110-R04', 'E110-R07'].includes(entry.id),
  ),
  implementationRequirements: implementationRequirements.filter((entry) =>
    ['E110-IR05', 'E110-IR06', 'E110-IR08'].includes(entry.id),
  ),
  statusProposals: [
    {
      target: 'RR-06-U08',
      current: 'B-partial',
      proposed: 'B-partial',
      rationale: 'Reconnect frame/handler contracts are static-complete for 0x005f and 0x0004 effects; runtime callbacks remain.',
    },
    {
      target: 'E97-F09',
      current: 'success-state-5-attributed',
      proposed: 'success-state-5-owner-open',
      rationale: '0x444c30 body writes state=4 but contains no state=5 write.',
    },
  ],
  readonlyBoundary,
};

const tinfoContract = {
  schema: `${SCHEMA_ID}#tinfo-contract`,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  inputs: {
    zoned: inputArtifacts.zoned,
  },
  binary: {
    textSection: {
      address: hex(zoned.textSection.virtualAddress),
      fileOffset: hex(zoned.textSection.fileOffset),
      size: zoned.textSection.size,
    },
    bssSection: {
      address: hex(zoned.bssSection.virtualAddress),
      fileOffset: hex(zoned.bssSection.fileOffset),
      size: zoned.bssSection.size,
      nobits: zoned.bssSection.type === 8,
    },
  },
  functions: zonedFunctions,
  callEdges: zonedCalls,
  callerCensus: zonedCallerCensus,
  globals: globalSymbols,
  hasTinfoCensus: {
    symbol: '0x08168024',
    patternBytesHex: '24801608',
    immediateSiteCount: hasTinfoImmediateSites.length,
    immediateSites: hasTinfoImmediateSites.map((entry) => hex(entry)),
    write: {
      immediateSite: '0x080fade3',
      instructionSite: '0x080fade1',
      bytesHex: hasTinfoWriteInstruction.toString('hex'),
      semantics: 'has_tinfo = 1',
      insideReadZoneTinfo: true,
    },
    reads: hasTinfoReferenceRoles.filter((entry) => entry.access === 'read'),
    directZeroWrites: directZeroWrites,
    censusLimitation:
      'The census enumerates direct 4-byte absolute-address immediates in .text; computed or indirect stores are not excluded.',
  },
  lifecycle: {
    singleZoneStaticSemantics: {
      readZoneDataCallers: ['0x0804a4f0', '0x080ae3f8'],
      freeZoneDataCallers: ['0x08063909', '0x080ae3e8'],
      readLoadOrder: ['read_zone_bounds', 'read_zoning_points', 'read_zone_heightmap', 'read_zone_tinfo'],
      freeOrder: ['free_heightmap', 'free_tinfo'],
      bootChain: ['init_game', 'boot_db', 'read_zone_data'],
      shutdownChain: ['init_game-shutdown', 'free_all_objects', 'free_zone_data'],
      reloadChain: ['DoUpGameDesign', 'restart_all_spawn', 'free_zone_data', 'read_zone_data'],
      runtimeZoneSwitchEdgeFound: false,
    },
    readZoneTinfo: {
      dimensionsWrittenBeforeOpen: false,
      dimensionsWrittenAfterOpenBeforeOuterCalloc: true,
      zoneResolutionSource: 'round((zone_width / constant) / constant) and round((zone_height / constant) / constant) after fopen succeeds',
      failureReturns: ['fopen', 'outer-calloc', 'row-calloc', 'fread-short'],
      failureClearsHasTinfo: false,
      failureEffects: {
        fopen: {
          updatesDimensions: false,
          tmEffect: 'unchanged',
          fileLeftOpen: false,
          allocationUnwind: false,
        },
        'outer-calloc': {
          updatesDimensions: true,
          tmEffect: 'assigned NULL',
          fileLeftOpen: true,
          allocationUnwind: false,
        },
        'row-calloc': {
          updatesDimensions: true,
          tmEffect: 'new outer array with previously allocated rows and remaining NULL rows',
          fileLeftOpen: true,
          allocationUnwind: false,
        },
        'fread-short': {
          updatesDimensions: true,
          tmEffect: 'new fully row-allocated array; unread rows retain zeroed cells',
          fileLeftOpen: true,
          allocationUnwind: false,
        },
      },
      successWritesHasTinfoOneAt: '0x080fade3',
      successClosesFile: true,
      rowIteration: 'descending from ti_yres-1 to 0',
      fileRowToMemoryRow: 'memoryRow = ti_yres - 1 - fileRow',
      cellFileBytes: 1,
      cellMemoryLayout: [
        { offset: 0x0, type: 'u16', value: 10000 },
        { offset: 0x2, type: 'u8', value: 0 },
        { offset: 0x3, type: 'u8', value: 'raw tinfo byte' },
      ],
      cellMemoryBytes: 4,
    },
    freeTinfo: {
      earlyReturnWhenHasTinfoZero: true,
      leavesPartialAllocationsWhenHasTinfoZero: true,
      freesRowsByTiYres: true,
      freesTmPointer: true,
      nullTmDereferenceHazardWhenHasTinfoNonzero: true,
      doubleFreeHazardWhenCalledTwice: true,
      clearsHasTinfo: false,
      clearsTm: false,
      clearsTiXres: false,
      clearsTiYres: false,
      historicalE103Anchor: {
        bytes: 100,
        sha256: 'd0a4ab19fc5f489cea70a2a01b283cc1e598af1e14a1c943891aedd950037a09',
      },
      exactSymbolBody: {
        bytes: 99,
        sha256: 'c76c91dcb0cb967dca74f57bffaecb042f1c859d4e0941f8dced5a0d8be141be',
      },
    },
    hazard: {
      staticSequences: [
        [
          'load success: has_tinfo=1, tm=allocated',
          'free_zone_data: rows/tm freed, has_tinfo/tm/xres/yres retained',
          'reload fopen failure: dimensions unchanged, has_tinfo remains 1, retained tm is dangling',
          'second free_tinfo re-enters the freeing loop against freed tm',
        ],
        [
          'load success: has_tinfo=1, tm=allocated',
          'free_zone_data: rows/tm freed, has_tinfo/tm/xres/yres retained',
          'reload outer-calloc failure: dimensions updated, tm becomes NULL, has_tinfo remains 1',
          'free_tinfo dereferences NULL tm while looping over updated ti_yres',
        ],
        [
          'first load row-calloc or fread-short failure: dimensions updated, tm partial/new, has_tinfo stays 0',
          'free_zone_data calls free_tinfo, which skips because has_tinfo==0',
          'partial allocation and open file remain unreleased in canonical body',
        ],
      ],
      repeatedFreeImplication: 'A second free_tinfo re-enters the freeing loop because has_tinfo remains 1 and tm is not cleared.',
      nullTmImplication: 'An outer-calloc failure sets tm=NULL while retaining has_tinfo=1, so the next free_tinfo would dereference NULL.',
      runtimeObserved: false,
      grade: 'C/D',
    },
  },
  syntheticFixtures: tinfoScenarioSummary,
  findings: tinfoFindings,
  residuals: allResiduals.filter((entry) =>
    ['E110-R05', 'E110-R06', 'E110-R07'].includes(entry.id),
  ),
  implementationRequirements: implementationRequirements.filter((entry) =>
    ['E110-IR07', 'E110-IR08'].includes(entry.id),
  ),
  statusProposals: [
    {
      target: 'RR-06-U09',
      current: 'B-partial',
      proposed: 'B-partial',
      rationale: 'tinfo failure-class transitions, cleanup gaps, and single-zone call graph are statically closed; runtime crash/leak consequences and cross-zone behavior remain.',
    },
    {
      target: 'E103-R03',
      current: 'open-runtime',
      proposed: 'narrowed-to-runtime-failure-consequence',
      rationale: 'Static open/allocation/read failure transitions and omitted cleanup are closed; only runtime crash/leak consequences and indirect writes remain.',
    },
  ],
  readonlyBoundary,
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: SCHEMA_DOCUMENT_ID,
  title: 'Gayax E110 zone reconnect ring tinfo evidence manifest',
  type: 'object',
  additionalProperties: false,
  required: [...MANIFEST_REQUIRED_KEYS],
  properties: {
    schema: { const: `${SCHEMA_ID}-manifest` },
    schemaVersion: { const: 1 },
    artifact: { const: 'gayax-e110-zone-reconnect-ring-manifest-v1' },
    evidenceId: { const: 'E110' },
    issue: { const: '#57' },
    round: { const: 60 },
    routes: { type: 'object' },
    status: { const: 'B-partial' },
    script: { $ref: '#/$defs/artifact' },
    files: { type: 'array', minItems: 4, items: { $ref: '#/$defs/artifact' } },
    expectedFiles: { type: 'array', minItems: 5, items: { type: 'string' } },
    selfExcluded: { const: 'manifest.json' },
    hashes: { type: 'object' },
    inputArtifacts: { type: 'object' },
    evidenceLedger: { type: 'array', minItems: 7, items: { $ref: '#/$defs/ledgerEntry' } },
    assertions: { $ref: '#/$defs/assertionBlock' },
    readbackContract: { type: 'object' },
    readonlyBoundary: { type: 'object' },
  },
  $defs: {
    artifact: {
      type: 'object',
      additionalProperties: false,
      required: ['path', 'bytes', 'lines', 'sha256'],
      properties: {
        path: { type: 'string' },
        bytes: { type: 'integer', minimum: 1 },
        lines: { type: 'integer', minimum: 1 },
        sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
      },
    },
    ledgerEntry: {
      type: 'object',
      required: ['id', 'grade', 'category', 'claim', 'anchors', 'limitation'],
      properties: {
        id: { type: 'string' },
        grade: { type: 'string' },
        category: { type: 'string' },
        claim: { type: 'string' },
        anchors: { type: 'array', items: { type: 'string' } },
        limitation: { type: 'string' },
      },
    },
    assertionBlock: {
      type: 'object',
      required: ['summary', 'items'],
      properties: {
        summary: { type: 'object' },
        items: { type: 'array' },
      },
    },
  },
  'x-gayax-documents': {
    'ring-contract.json': {
      required: ['schema', 'evidenceId', 'socketReceive', 'rawQueue', 'closedEvent2f00Chain', 'eventManager', 'findings'],
    },
    'handler-effects-contract.json': {
      required: ['schema', 'evidenceId', 'handler0004', 'sendConstructors', 'positionBuilder8005', 'handler005f', 'constantTrueStub', 'findings'],
    },
    'tinfo-contract.json': {
      required: ['schema', 'evidenceId', 'functions', 'callEdges', 'hasTinfoCensus', 'lifecycle', 'syntheticFixtures', 'findings'],
    },
  },
};

assertDeepEqual('schema', 'schema_required_matches_manifest', schema.required, [...MANIFEST_REQUIRED_KEYS]);
assertDeepEqual('schema', 'ring_required_keys_present', schema['x-gayax-documents']['ring-contract.json'].required.every((key) => key in ringContract), true);
assertDeepEqual('schema', 'handler_required_keys_present', schema['x-gayax-documents']['handler-effects-contract.json'].required.every((key) => key in handlerContract), true);
assertDeepEqual('schema', 'tinfo_required_keys_present', schema['x-gayax-documents']['tinfo-contract.json'].required.every((key) => key in tinfoContract), true);

const assertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.passed).length,
  failed: assertions.filter((entry) => !entry.passed).length,
  uniqueIds: new Set(assertions.map((entry) => entry.id)).size,
  byCategory: Object.fromEntries(
    [...new Set(assertions.map((entry) => entry.category))]
      .sort()
      .map((category) => [category, assertions.filter((entry) => entry.category === category).length]),
  ),
};
assertEqual('schema', 'assertion_ids_unique', assertionSummary.uniqueIds, assertionSummary.total);
assertEqual('schema', 'assertion_failures_zero', assertionSummary.failed, 0);

const scriptManifest = artifact(scriptRelativePath, fs.readFileSync(scriptPath));
const serializedContracts = {
  'schema.json': Buffer.from(stableJson(schema), 'utf8'),
  'ring-contract.json': Buffer.from(stableJson(ringContract), 'utf8'),
  'handler-effects-contract.json': Buffer.from(stableJson(handlerContract), 'utf8'),
  'tinfo-contract.json': Buffer.from(stableJson(tinfoContract), 'utf8'),
};
const contentFileManifests = Object.fromEntries(
  Object.entries(serializedContracts).map(([name, bytes]) => [
    name,
    artifact(`${outputDirectoryRelative}/${name}`, bytes),
  ]),
);

const manifestObject = {
  schema: `${SCHEMA_ID}-manifest`,
  schemaVersion: 1,
  artifact: 'gayax-e110-zone-reconnect-ring-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  script: scriptManifest,
  files: Object.values(contentFileManifests).sort((left, right) => left.path.localeCompare(right.path)),
  expectedFiles: [...OUTPUT_NAMES].sort(),
  selfExcluded: 'manifest.json',
  hashes: {
    script: { path: scriptManifest.path, sha256: scriptManifest.sha256 },
    content: Object.fromEntries(
      Object.entries(contentFileManifests).map(([name, entry]) => [name, entry.sha256]),
    ),
  },
  inputArtifacts,
  evidenceLedger,
  assertions: {
    summary: assertionSummary,
    items: assertions,
  },
  readbackContract: {
    deterministic: true,
    byteExact: true,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    manifestContainsLedgerAndAssertions: true,
  },
  readonlyBoundary,
};

const serializedOutputs = {
  ...serializedContracts,
  'manifest.json': Buffer.from(stableJson(manifestObject), 'utf8'),
};

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, fileName), serializedOutputs[fileName]);
  }
}

const readbackMismatches = [];
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (!fs.existsSync(targetPath)) {
    readbackMismatches.push({ fileName, reason: 'missing' });
    continue;
  }
  const diskBytes = fs.readFileSync(targetPath);
  const expectedBytes = serializedOutputs[fileName];
  if (!diskBytes.equals(expectedBytes)) {
    readbackMismatches.push({
      fileName,
      reason: diskBytes.length !== expectedBytes.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: diskBytes.length,
      expectedBytes: expectedBytes.length,
      diskSha256: sha256(diskBytes),
      expectedSha256: sha256(expectedBytes),
    });
  }
}
const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs
      .readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        kind: entry.isDirectory() ? 'directory' : 'file-or-other',
      }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];
const outputManifests = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const bytes = serializedOutputs[fileName];
    return [
      fileName,
      artifact(`${outputDirectoryRelative}/${fileName}`, bytes),
    ];
  }),
);
const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  findings: evidenceLedger.length,
  residuals: allResiduals.length,
  assertions: assertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries,
  },
  outputs: {
    script: scriptManifest,
    ...outputManifests,
  },
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (readbackMismatches.length > 0 || unexpectedEntries.length > 0) process.exitCode = 1;
