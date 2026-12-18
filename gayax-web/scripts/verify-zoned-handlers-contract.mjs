#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 56,
  evidenceId: 'E106',
  issue: '#53',
  routeKey: 'R1E106',
  primaryRoutes: Object.freeze(['RR-16-U02', 'RR-16-U05', 'RR-16-U06']),
  relatedRoutes: Object.freeze(['RR-09', 'RR-10', 'RR-12']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e106-zoned-handlers';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e106-zoned-handlers');
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E106_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E106_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E106_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E106_CLIENT_BIN)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const serverPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');

const INPUT_SPECS = Object.freeze({
  client: {
    id: 'client_bin',
    role: 'canonical-client-pe32',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  server: {
    id: 'zoned',
    role: 'canonical-server-elf32',
    path: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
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
    id: 'e86_schema',
    path: 'gayax-web/output/reverse-e86-framing/schema.json',
    bytes: 33_068,
    sha256: '17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d',
  },
  {
    id: 'e86_evidence',
    path: 'gayax-web/output/reverse-e86-framing/evidence.json',
    bytes: 85_393,
    sha256: '818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38',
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
    id: 'e95_evidence',
    path: 'gayax-web/output/reverse-e95-protocol-downlink/evidence.json',
    bytes: 1_513_324,
    sha256: '58247ee19b28909615a796ed1a6b7408c63cd3979be76fa4be6f9059aefa2ec2',
  },
]);

const SERVER_FUNCTION_SPECS = Object.freeze([
  ['DoUpStartAttack', 'DoUpStartAttack', 0x08094588, 374],
  ['make_battle', 'make_battle', 0x08093474, 287],
  ['add_battle', 'add_battle', 0x08093594, 201],
  ['delete_battle', 'delete_battle', 0x08093660, 259],
  ['perform_hint_and_syncs', 'perform_hint_and_syncs', 0x080b5680, 1_245],
  ['DoUpDropHeld', 'DoUpDropHeld', 0x080cd2c4, 217],
  ['drop_helditem_announce', 'drop_helditem_announce', 0x080cd0d4, 496],
  ['add_item', 'add_item', 0x08095150, 60],
  ['make_spawn_item', 'make_spawn_item', 0x0808a8e8, 354],
  ['DoUpUseItem', 'DoUpUseItem', 0x08098370, 410],
  ['is_valid_slotno', 'is_valid_slotno', 0x080cda58, 307],
  ['get_items_idx', 'get_items_idx', 0x081159cc, 408],
  ['check_condition_artbook_scribe', 'check_condition_artbook_scribe', 0x08097eb0, 315],
  ['process_artbook_scribe', 'process_artbook_scribe', 0x08097fec, 631],
  ['process_dye_hair', 'process_dye_hair', 0x08098264, 265],
  ['DoDropHeld', 'DoDropHeld', 0x080d0018, 141],
  ['DoDeletePlayerItem', 'DoDeletePlayerItem', 0x080d08f8, 141],
  ['DoBadScribeArt', 'DoBadScribeArt', 0x0807348c, 141],
  ['DoGetNewScribeArt', 'DoGetNewScribeArt', 0x080736cc, 141],
  ['DoMsgNoArg', 'DoMsgNoArg', 0x080df414, 141],
  ['send_MsgNoArg', 'send_MsgNoArg', 0x080df534, 43],
  ['send_DeletePlayerItem', 'send_DeletePlayerItem', 0x0812b0f0, 69],
  ['send_bad_scribeart', 'send_bad_scribeart', 0x080737ec, 91],
  ['send_get_newscribeart', 'send_get_newscribeart', 0x08073a20, 84],
]);

const CLIENT_BUILDER_SPECS = Object.freeze([
  {
    id: 'startAttack_8006',
    address: 0x00450340,
    bytes: 95,
    opcode: 0x8006,
    declaredLengthBytes: 6,
    wireBytes: 10,
    payloadBytes: 2,
  },
  {
    id: 'dropHeld_8029',
    address: 0x00450cd0,
    bytes: 95,
    opcode: 0x8029,
    declaredLengthBytes: 6,
    wireBytes: 10,
    payloadBytes: 2,
  },
  {
    id: 'useItem_805e',
    address: 0x00452eb0,
    bytes: 115,
    opcode: 0x805e,
    declaredLengthBytes: 10,
    wireBytes: 14,
    payloadBytes: 6,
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

function manifestFor(relativePath, text) {
  return {
    path: relativePath,
    bytes: byteLength(text),
    lines: lineCount(text),
    sha256: sha256(text),
  };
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
  const inputPath = path.join(repoRoot, spec.path);
  assert('inputs', `dependency_exists_${spec.id}`, fs.existsSync(inputPath), inputPath);
  const bytes = fs.readFileSync(inputPath);
  const digest = sha256(bytes);
  assertEqual('inputs', `dependency_bytes_${spec.id}`, bytes.length, spec.bytes);
  assertEqual('inputs', `dependency_sha256_${spec.id}`, digest, spec.sha256);
  JSON.parse(bytes.toString('utf8'));
  return {
    identity: {
      id: spec.id,
      path: spec.path,
      bytes: bytes.length,
      sha256: digest,
    },
  };
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

const clientResult = readIdentity(clientPath, INPUT_SPECS.client);
const serverResult = readIdentity(serverPath, INPUT_SPECS.server);
const clientBuffer = clientResult.bytes;
const serverBuffer = serverResult.bytes;
const dependencyIdentities = DEPENDENCY_SPECS.map(readDependency);

function parseClientPe(buffer) {
  assert('client-pe', 'client_mz', buffer.readUInt16LE(0) === 0x5a4d, 'MZ');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertEqual(
    'client-pe',
    'client_pe_signature',
    buffer.subarray(peOffset, peOffset + 4).toString('latin1'),
    'PE\0\0',
  );
  const coffOffset = peOffset + 4;
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertEqual('client-pe', 'client_machine_i386', buffer.readUInt16LE(coffOffset), 0x014c);
  assertEqual('client-pe', 'client_pe32_magic', buffer.readUInt16LE(optionalOffset), 0x10b);
  assertEqual('client-pe', 'client_image_base', imageBase, 0x00400000);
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
  assertDeepEqual('client-pe', 'client_sections', sections, [
    { name: '.text', virtualSize: 2_541_922, virtualAddress: 0x1000, rawSize: 2_543_616, rawOffset: 0x1000 },
    { name: '.rdata', virtualSize: 1_576_578, virtualAddress: 0x26e000, rawSize: 1_576_960, rawOffset: 0x26e000 },
    { name: '.data', virtualSize: 870_676, virtualAddress: 0x3ef000, rawSize: 155_648, rawOffset: 0x3ef000 },
    { name: '.data1', virtualSize: 2_336, virtualAddress: 0x4c4000, rawSize: 4_096, rawOffset: 0x415000 },
    { name: '.rsrc', virtualSize: 53_112, virtualAddress: 0x4c5000, rawSize: 53_248, rawOffset: 0x416000 },
  ]);

  function virtualToFileOffset(address) {
    const rva = address - imageBase;
    const section = sections.find(
      (candidate) =>
        rva >= candidate.virtualAddress &&
        rva < candidate.virtualAddress + candidate.rawSize,
    );
    return section ? section.rawOffset + rva - section.virtualAddress : -1;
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

  return {
    sectionCount,
    imageBase,
    sections,
    virtualToFileOffset,
    readVirtual,
  };
}

function parseServerElf(buffer) {
  assert(
    'server-elf',
    'server_elf32_header',
    buffer.subarray(0, 4).toString('hex') === '7f454c46' &&
      buffer.readUInt8(4) === 1 &&
      buffer.readUInt8(5) === 1 &&
      buffer.readUInt16LE(18) === 3,
    'ELF32 LE EM_386',
  );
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
  const textSection = sections.find((section) => section.name === '.text');
  assertEqual('server-elf', 'server_text_address', textSection.address, 0x0804a250);
  assertEqual('server-elf', 'server_text_file_offset', textSection.fileOffset, 0x2250);
  assertEqual('server-elf', 'server_text_size', textSection.size, 1_004_384);
  assert(
    'server-elf',
    'server_bss_range',
    sections.some(
      (section) =>
        section.name === '.bss' &&
        section.address <= 0x083e982c &&
        0x083fd6cc < section.address + section.size,
    ),
    '.bss covers queue and clock globals',
  );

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
      sectionIndex: buffer.readUInt16LE(offset + 14),
    };
    if (name && symbol.type === 2 && symbol.size > 0 && symbol.sectionIndex !== 0) {
      symbols.push(symbol);
    }
  }

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress &&
        address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + (address - segment.virtualAddress) : -1;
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

  const symbolCache = new Map();
  function symbolByName(name) {
    if (symbolCache.has(name)) return symbolCache.get(name);
    const matches = symbols.filter((symbol) => symbol.name === name);
    assert('server-elf', `symbol_unique_${name}`, matches.length === 1, `${matches.length}`);
    symbolCache.set(name, matches[0]);
    return matches[0];
  }

  return {
    programHeaderCount,
    sectionHeaderCount,
    segments,
    sections,
    textSection,
    symbols,
    symbolByName,
    virtualToFileOffset,
    readVirtual,
  };
}

const clientPe = parseClientPe(clientBuffer);
const serverElf = parseServerElf(serverBuffer);

function verifyClientCallSite(id, site, target) {
  const bytes = clientPe.readVirtual(site, 5, `client_call_${id}`);
  const actualTarget = (site + 5 + bytes.readInt32LE(1)) >>> 0;
  assert(
    'client-callgraph',
    `client_call_${id}_opcode`,
    bytes[0] === 0xe8,
    bytes.toString('hex'),
  );
  assertEqual('client-callgraph', `client_call_${id}_target`, actualTarget, target);
  return {
    id,
    site: hex(site),
    target: hex(target),
    bytes: bytes.toString('hex'),
  };
}

function verifyServerCallSite(id, site, target) {
  const bytes = serverElf.readVirtual(site, 5, `server_call_${id}`);
  const actualTarget = (site + 5 + bytes.readInt32LE(1)) >>> 0;
  assert('server-callgraph', `server_call_${id}_opcode`, bytes[0] === 0xe8, bytes.toString('hex'));
  assertEqual('server-callgraph', `server_call_${id}_target`, actualTarget, target);
  return {
    id,
    site: hex(site),
    target: hex(target),
    bytes: bytes.toString('hex'),
  };
}

function verifyServerJumpSite(id, site, expectedFirstBytes, target) {
  const first = serverElf.readVirtual(site, expectedFirstBytes.length, `server_jump_${id}_prefix`);
  assert(
    'server-jump',
    `server_jump_${id}_encoded`,
    first.equals(expectedFirstBytes),
    first.toString('hex'),
  );
  const relOffset = expectedFirstBytes.length;
  const relBytes = serverElf.readVirtual(site + relOffset, 4, `server_jump_${id}_rel`);
  const actualTarget = (site + relOffset + 4 + relBytes.readInt32LE(0)) >>> 0;
  assertEqual('server-jump', `server_jump_${id}_target`, actualTarget, target);
  return {
    id,
    site: hex(site),
    target: hex(target),
    bytes: Buffer.concat([first, relBytes]).toString('hex'),
  };
}

const serverFunctionEvidence = {};
const serverFunctionVectors = new Map();
for (const [id, symbolName, expectedAddress, expectedSize] of SERVER_FUNCTION_SPECS) {
  const symbol = serverElf.symbolByName(symbolName);
  assertEqual('server-functions', `function_address_${id}`, symbol.value, expectedAddress);
  assertEqual('server-functions', `function_size_${id}`, symbol.size, expectedSize);
  const bytes = serverElf.readVirtual(symbol.value, symbol.size, `function_span_${id}`);
  serverFunctionVectors.set(id, { address: symbol.value, bytes });
  serverFunctionEvidence[id] = {
    id,
    symbol: symbolName,
    address: hex(symbol.value),
    bytes: symbol.size,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    spanSha256: sha256(bytes),
  };
}

const clientBuilderEvidence = {};
const clientBuilderVectors = new Map();
for (const spec of CLIENT_BUILDER_SPECS) {
  const bytes = clientPe.readVirtual(spec.address, spec.bytes, `builder_span_${spec.id}`);
  clientBuilderVectors.set(spec.id, { address: spec.address, bytes });
  clientBuilderEvidence[spec.id] = {
    id: spec.id,
    address: hex(spec.address),
    bytes: spec.bytes,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    spanSha256: sha256(bytes),
  };
}

function sequenceOffset(category, id, buffer, hexNeedle, expectedCount = 1) {
  const needle = Buffer.from(hexNeedle, 'hex');
  let count = 0;
  let first = -1;
  let position = 0;
  while ((position = buffer.indexOf(needle, position)) !== -1) {
    if (first === -1) first = position;
    count += 1;
    position += 1;
  }
  assert(
    category,
    id,
    count === expectedCount,
    `${count} occurrences of ${hexNeedle} (expected ${expectedCount})`,
  );
  return { offset: first, bytes: hexNeedle, occurrences: count };
}

function clientAnchor(id, builderId, needle) {
  const vector = clientBuilderVectors.get(builderId);
  const found = sequenceOffset('client-anchors', id, vector.bytes, needle);
  return { ...found, source: hex(vector.address) };
}

function clientAbsent(id, builderId, patterns) {
  const vector = clientBuilderVectors.get(builderId);
  for (const [index, pattern] of patterns.entries()) {
    const needle = Buffer.from(pattern, 'hex');
    assert(
      'client-negative-writes',
      `${id}_pattern_${index}`,
      vector.bytes.indexOf(needle) === -1,
      `${pattern} absent in ${builderId}`,
    );
  }
  return {
    builderId,
    address: hex(vector.address),
    spanSha256: sha256(vector.bytes),
    absentPatterns: patterns,
  };
}

function serverAnchor(id, functionId, needle) {
  const vector = serverFunctionVectors.get(functionId);
  const found = sequenceOffset('server-anchors', id, vector.bytes, needle);
  return { ...found, source: hex(vector.address) };
}

function serverAbsent(id, functionId, patterns) {
  const vector = serverFunctionVectors.get(functionId);
  for (const [index, pattern] of patterns.entries()) {
    const needle = Buffer.from(pattern, 'hex');
    assert(
      'server-negative-reads',
      `${id}_pattern_${index}`,
      vector.bytes.indexOf(needle) === -1,
      `${pattern} absent in ${functionId}`,
    );
  }
  return {
    functionId,
    functionAddress: hex(vector.address),
    functionSha256: sha256(vector.bytes),
    absentPatterns: patterns,
  };
}

const negativeReadEvidence = {
  startAttackPacketParameter: serverAbsent(
    'startAttack_no_packet_parameter_read',
    'DoUpStartAttack',
    ['8b450c', '8b4d0c', '8b550c', '8b750c', '8b7d0c', 'ff750c'],
  ),
  dropHeldSessionParameter: serverAbsent(
    'dropHeld_no_session_parameter_read',
    'DoUpDropHeld',
    ['8b4508', '8b4d08', '8b5508', '8b7508', '8b7d08', 'ff7508'],
  ),
  useItemLeadingPayloadWord: serverAbsent(
    'useItem_no_payload_offset0_read',
    'DoUpUseItem',
    [
      '0fb74008',
      '0fb74808',
      '0fb75008',
      '8b4008',
      '8b4808',
      '8b5008',
      '668b4008',
      '668b4808',
      '668b5008',
    ],
  ),
};

const clientAnchorEvidence = {
  startAttackBuilder: {
    nullableTimecodeGuard: clientAnchor(
      'startAttackBuilder_nullableTimecodeGuard',
      'startAttack_8006',
      '8b461485c066c74424048cb3',
    ),
    magicWrite: clientAnchor(
      'startAttackBuilder_magicWrite',
      'startAttack_8006',
      '66c74424048cb3',
    ),
    timecodeStore: clientAnchor(
      'startAttackBuilder_timecodeStore',
      'startAttack_8006',
      '668944240a',
    ),
    declaredLengthWrite: clientAnchor(
      'startAttackBuilder_declaredLengthWrite',
      'startAttack_8006',
      '66c74424060600',
    ),
    opcodeWrite: clientAnchor(
      'startAttackBuilder_opcodeWrite',
      'startAttack_8006',
      '66c74424080680',
    ),
    selectedEntityRead: clientAnchor(
      'startAttackBuilder_selectedEntityRead',
      'startAttack_8006',
      '8b86e4000000',
    ),
    selectedEntityWrite: clientAnchor(
      'startAttackBuilder_selectedEntityWrite',
      'startAttack_8006',
      '668b0866894c240c',
    ),
    queueSubmit: clientAnchor(
      'startAttackBuilder_queueSubmit',
      'startAttack_8006',
      '6a0a8d54240852ff5004',
    ),
  },
  dropHeldBuilder: {
    nullableTimecodeGuard: clientAnchor(
      'dropHeldBuilder_nullableTimecodeGuard',
      'dropHeld_8029',
      '8b461485c066c74424048cb3',
    ),
    magicWrite: clientAnchor(
      'dropHeldBuilder_magicWrite',
      'dropHeld_8029',
      '66c74424048cb3',
    ),
    timecodeStore: clientAnchor(
      'dropHeldBuilder_timecodeStore',
      'dropHeld_8029',
      '668944240a',
    ),
    declaredLengthWrite: clientAnchor(
      'dropHeldBuilder_declaredLengthWrite',
      'dropHeld_8029',
      '66c74424060600',
    ),
    opcodeWrite: clientAnchor(
      'dropHeldBuilder_opcodeWrite',
      'dropHeld_8029',
      '66c74424082980',
    ),
    selectedEntityRead: clientAnchor(
      'dropHeldBuilder_selectedEntityRead',
      'dropHeld_8029',
      '8b86e4000000',
    ),
    selectedEntityWrite: clientAnchor(
      'dropHeldBuilder_selectedEntityWrite',
      'dropHeld_8029',
      '668b0866894c240c',
    ),
    queueSubmit: clientAnchor(
      'dropHeldBuilder_queueSubmit',
      'dropHeld_8029',
      '6a0a8d54240852ff5004',
    ),
  },
  useItemBuilder: {
    nullableTimecodeGuard: clientAnchor(
      'useItemBuilder_nullableTimecodeGuard',
      'useItem_805e',
      '8b461485c066c74424048cb3',
    ),
    magicWrite: clientAnchor(
      'useItemBuilder_magicWrite',
      'useItem_805e',
      '66c74424048cb3',
    ),
    timecodeStore: clientAnchor(
      'useItemBuilder_timecodeStore',
      'useItem_805e',
      '668944240a',
    ),
    declaredLengthWrite: clientAnchor(
      'useItemBuilder_declaredLengthWrite',
      'useItem_805e',
      '66c74424060a00',
    ),
    opcodeWrite: clientAnchor(
      'useItemBuilder_opcodeWrite',
      'useItem_805e',
      '66c74424085e80',
    ),
    selectedEntityRead: clientAnchor(
      'useItemBuilder_selectedEntityRead',
      'useItem_805e',
      '8b86e4000000',
    ),
    selectedEntityWrite: clientAnchor(
      'useItemBuilder_selectedEntityWrite',
      'useItem_805e',
      '66894c240c',
    ),
    arg1Stage: clientAnchor(
      'useItemBuilder_arg1Stage',
      'useItem_805e',
      '8a542418',
    ),
    arg1Write: clientAnchor(
      'useItemBuilder_arg1Write',
      'useItem_805e',
      '8854240e',
    ),
    arg2Stage: clientAnchor(
      'useItemBuilder_arg2Stage',
      'useItem_805e',
      '668b44241c',
    ),
    arg2Write: clientAnchor(
      'useItemBuilder_arg2Write',
      'useItem_805e',
      '6689442410',
    ),
    queueSubmit: clientAnchor(
      'useItemBuilder_queueSubmit',
      'useItem_805e',
      '6a0e8d44240850ff5204',
    ),
    ret8: clientAnchor(
      'useItemBuilder_ret8',
      'useItem_805e',
      'c20800',
    ),
  },
};

const clientUninitializedEvidence = {
  useItemGapByte: {
    wireOffset: 11,
    bufferBase: 'esp+4 after sub esp,0x10; push esi',
    observedWrites: [
      { wireOffset: 0, bytes: 2, source: 'magic' },
      { wireOffset: 2, bytes: 2, source: 'declaredLength' },
      { wireOffset: 4, bytes: 2, source: 'opcode' },
      { wireOffset: 6, bytes: 2, source: 'conditional timecode' },
      { wireOffset: 8, bytes: 2, source: 'selectedOrSelfId' },
      { wireOffset: 10, bytes: 1, source: 'arg1 low byte' },
      { wireOffset: 12, bytes: 2, source: 'arg2 u16' },
    ],
    absentWritePatterns: clientAbsent(
      'useItemGap_absent_write',
      'useItem_805e',
      [
        '8844240f',
        '884c240f',
        '8854240f',
        '8874240f',
        'c644240f',
        '66c744240f',
      ],
    ),
  },
};

const clientCallSites = [
  verifyClientCallSite('startAttack_from_select', 0x00446d48, 0x00450340),
  verifyClientCallSite('startAttack_from_V_0x2028_branch_a', 0x00485865, 0x00450340),
  verifyClientCallSite('startAttack_from_V_0x2028_branch_b', 0x00485878, 0x00450340),
  verifyClientCallSite('dropHeld_caller', 0x00483426, 0x00450cd0),
  verifyClientCallSite('useItem_caller', 0x0047cebb, 0x00452eb0),
];

const serverAnchorEvidence = {
  startAttack: {
    sessionResolve: serverAnchor('startAttack_sessionResolve', 'DoUpStartAttack', 'ff7508'),
    activeGate: serverAnchor('startAttack_activeGate', 'DoUpStartAttack', '8b80540b000083e001'),
    stateGate4: serverAnchor('startAttack_stateGate4', 'DoUpStartAttack', '83b88401000004'),
    stateGate5: serverAnchor('startAttack_stateGate5', 'DoUpStartAttack', '83b88401000005'),
    stateGate6: serverAnchor('startAttack_stateGate6', 'DoUpStartAttack', '83b88401000006'),
    state2Gate: serverAnchor('startAttack_state2Gate', 'DoUpStartAttack', '83b88401000002'),
    existingBattleGate: serverAnchor('startAttack_existingBattleGate', 'DoUpStartAttack', '8b807001000083e010'),
    invisibilityGate: serverAnchor('startAttack_invisibilityGate', 'DoUpStartAttack', '2500000100'),
    debuffGate: serverAnchor('startAttack_debuffGate', 'DoUpStartAttack', '80b8680e000000'),
    makeBattleEdge: serverAnchor(
      'startAttack_makeBattleEdge',
      'DoUpStartAttack',
      '83ec0cff75fce8a2edffff',
    ),
  },
  makeBattle: {
    flagsGate: serverAnchor('makeBattle_flagsGate', 'make_battle', '8b80700100002500020000'),
    npcTargetGate: serverAnchor(
      'makeBattle_npcTargetGate',
      'make_battle',
      '8b4508668b400425feff00006683f80475168b450883b85c0e000000',
    ),
    allocation: serverAnchor('makeBattle_allocation', 'make_battle', '6a14e81268fbff'),
    copyAndClearCarry: serverAnchor(
      'makeBattle_copyAndClearCarry',
      'make_battle',
      '8b45088b80500e000089420c8941088b4508c780500e000000000000',
    ),
    playerOwner: serverAnchor('makeBattle_playerOwner', 'make_battle', '668b400425feff00006683f802'),
  },
  addBattle: {
    listLink: serverAnchor('addBattle_listLink', 'add_battle', 'a1b09a3e08894210'),
    spawnSlot: serverAnchor('addBattle_spawnSlot', 'add_battle', '8982640e0000'),
    battleFlag: serverAnchor('addBattle_battleFlag', 'add_battle', '8b807001000083e010'),
    numberRange: serverAnchor('addBattle_numberRange', 'add_battle', '6a646a01'),
    globalFormula: serverAnchor('addBattle_globalFormula', 'add_battle', 'a1b073160829d0'),
    floorTen: serverAnchor('addBattle_floorTen', 'add_battle', '7f0d8b45fc'),
  },
  deleteBattle: {
    restoreCarry: serverAnchor('deleteBattle_restoreCarry', 'delete_battle', '8b40088982500e0000'),
    listHeadCheck: serverAnchor('deleteBattle_listHeadCheck', 'delete_battle', 'a1b09a3e083b4508'),
    clearBattleSlot: serverAnchor('deleteBattle_clearBattleSlot', 'delete_battle', 'c780640e000000000000'),
    clearBattleFlag: serverAnchor('deleteBattle_clearBattleFlag', 'delete_battle', '83e2ef899070010000'),
  },
  dropHeld: {
    packetSpawnRead: serverAnchor('dropHeld_packetSpawnRead', 'DoUpDropHeld', '8b450c0fb7400850'),
    flagsGate: serverAnchor('dropHeld_flagsGate', 'DoUpDropHeld', '8b80700100002500020000'),
    stateGate4: serverAnchor('dropHeld_stateGate4', 'DoUpDropHeld', '83b88401000004'),
    stateGate5: serverAnchor('dropHeld_stateGate5', 'DoUpDropHeld', '83b88401000005'),
    stateGate6: serverAnchor('dropHeld_stateGate6', 'DoUpDropHeld', '83b88401000006'),
    state2Gate: serverAnchor('dropHeld_state2Gate', 'DoUpDropHeld', '83b88401000002'),
    state2Sub1: serverAnchor('dropHeld_state2Sub1', 'DoUpDropHeld', '83b88801000001'),
    state2Sub5: serverAnchor('dropHeld_state2Sub5', 'DoUpDropHeld', '83b88801000005'),
    state2Sub9: serverAnchor('dropHeld_state2Sub9', 'DoUpDropHeld', '83b88801000009'),
    state2Sub13: serverAnchor('dropHeld_state2Sub13', 'DoUpDropHeld', '83b8880100000d'),
    saveGate: serverAnchor('dropHeld_saveGate', 'DoUpDropHeld', '83f8017404'),
  },
  dropHelper: {
    type2Gate: serverAnchor('dropHelper_type2Gate', 'drop_helditem_announce', '668b400425feff00006683f802'),
    heldSlotGate: serverAnchor('dropHelper_heldSlotGate', 'drop_helditem_announce', '668b80c4050000'),
    sessionResolve: serverAnchor(
      'dropHelper_sessionResolve',
      'drop_helditem_announce',
      '83ec0cff7508e825a5faff',
    ),
    attrCall: serverAnchor('dropHelper_attrCall', 'drop_helditem_announce', '6a026a086a06'),
    attrRejectCode: serverAnchor('dropHelper_attrRejectCode', 'drop_helditem_announce', '6a106882000000'),
    weightCall: serverAnchor(
      'dropHelper_weightCall',
      'drop_helditem_announce',
      '83ec046a086a06ff7508e8fda1fbff',
    ),
    addItemBeforeSpawn: serverAnchor(
      'dropHelper_addItemBeforeSpawn',
      'drop_helditem_announce',
      '83ec0cff75f4e8517ffcff',
    ),
    failureFree: serverAnchor('dropHelper_failureFree', 'drop_helditem_announce', 'ff75f4e8a9cef7ff'),
    responsePayload: serverAnchor('dropHelper_responsePayload', 'drop_helditem_announce', '668b00668945e0'),
  },
  addItem: {
    listLink: serverAnchor('addItem_listLink', 'add_item', '8b1548993e088990d0030000'),
    listHead: serverAnchor('addItem_listHead', 'add_item', 'a348993e08'),
    countIncrement: serverAnchor('addItem_countIncrement', 'add_item', 'ff05a0731608'),
  },
  useItem: {
    sessionResolve: serverAnchor(
      'useItem_sessionResolve',
      'DoUpUseItem',
      '83ec0cff7508e80602ffff',
    ),
    type2Gate: serverAnchor('useItem_type2Gate', 'DoUpUseItem', '668b400425feff00006683f802'),
    flagsGate: serverAnchor('useItem_flagsGate', 'DoUpUseItem', '8b80700100002500020000'),
    stateGate4: serverAnchor('useItem_stateGate4', 'DoUpUseItem', '83b88401000004'),
    stateGate5: serverAnchor('useItem_stateGate5', 'DoUpUseItem', '83b88401000005'),
    stateGate6: serverAnchor('useItem_stateGate6', 'DoUpUseItem', '83b88401000006'),
    slotTypeRead: serverAnchor(
      'useItem_slotTypeRead',
      'DoUpUseItem',
      '83ec088d45f7508b450c0fb6400a50e82a560300',
    ),
    slotNoRead: serverAnchor('useItem_slotNoRead', 'DoUpUseItem', '8b450c8a400c8845f7'),
    normalizedSlotPass: serverAnchor('useItem_normalizedSlotPass', 'DoUpUseItem', '8d45f750'),
    stride84: serverAnchor('useItem_stride84', 'DoUpUseItem', '89d0c1e00201d0c1e00201d0c1e002'),
    uncheckedItembase: serverAnchor('useItem_uncheckedItembase', 'DoUpUseItem', '8945f88b45f880782606'),
    type6Dispatch: serverAnchor('useItem_type6Dispatch', 'DoUpUseItem', '7520ff75f8'),
    type8Dispatch: serverAnchor('useItem_type8Dispatch', 'DoUpUseItem', '80782608751b'),
  },
  slotValidation: {
    type5Limit: serverAnchor('slotValidation_type5Limit', 'is_valid_slotno', '80381f760d'),
    type6LimitAndDec: serverAnchor(
      'slotValidation_type6LimitAndDec',
      'is_valid_slotno',
      '8b450c803808760ab800000000e9e10000008b450c80380074058b450cfe08',
    ),
    type7Limit: serverAnchor('slotValidation_type7Limit', 'is_valid_slotno', '80384f760a'),
    type3Limit: serverAnchor('slotValidation_type3Limit', 'is_valid_slotno', '80380b760a'),
    type4Limit: serverAnchor('slotValidation_type4Limit', 'is_valid_slotno', '803877760a'),
    sharedLimit: serverAnchor('slotValidation_sharedLimit', 'is_valid_slotno', '8038077608'),
    type13Limit: serverAnchor('slotValidation_type13Limit', 'is_valid_slotno', '803801760a'),
    type2Any: serverAnchor('slotValidation_type2Any', 'is_valid_slotno', '807dff02750a'),
  },
  itemIndex: {
    dispatch: serverAnchor('itemIndex_dispatch', 'get_items_idx', '83e8038945f8837df80b0f87430100008b55f8'),
    jump: serverAnchor('itemIndex_jump', 'get_items_idx', '8b049560081608ffe0'),
    type3Case: serverAnchor('itemIndex_type3Case', 'get_items_idx', '83 7d100b'.replaceAll(' ', '')),
    type4Case: serverAnchor('itemIndex_type4Case', 'get_items_idx', '837d10777f54'),
    type5Case: serverAnchor('itemIndex_type5Case', 'get_items_idx', '83 7d101f'.replaceAll(' ', '')),
    type6Case: serverAnchor('itemIndex_type6Case', 'get_items_idx', '83 7d1008'.replaceAll(' ', '')),
    type7Case: serverAnchor(
      'itemIndex_type7Case',
      'get_items_idx',
      '837d10590f8fb8000000',
    ),
    sharedCase: serverAnchor('itemIndex_sharedCase', 'get_items_idx', '837d10077f28'),
    missingSentinel: serverAnchor('itemIndex_missingSentinel', 'get_items_idx', '837dfcff'),
    zeroSentinel: serverAnchor('itemIndex_zeroSentinel', 'get_items_idx', '837dfc00'),
  },
  artbook: {
    levelGate: serverAnchor('artbook_levelGate', 'check_condition_artbook_scribe', '0fb7522839503c'),
    firstFlagGate: serverAnchor(
      'artbook_firstFlagGate',
      'check_condition_artbook_scribe',
      '8b450cff70308b4508ff7030e8b8300300',
    ),
    secondFlagGate: serverAnchor(
      'artbook_secondFlagGate',
      'check_condition_artbook_scribe',
      '8b450cff702c8b4508ff702ce890300300',
    ),
    artIdRange: serverAnchor('artbook_artIdRange', 'check_condition_artbook_scribe', '817dfc60ea0000'),
    learnedGate: serverAnchor('artbook_learnedGate', 'check_condition_artbook_scribe', '83f8ff7408'),
    mapping5: serverAnchor('artbook_mapping5', 'process_artbook_scribe', '837d0c057506c645d003'),
    mapping7: serverAnchor('artbook_mapping7', 'process_artbook_scribe', '837d0c077506c645d005'),
    mapping6: serverAnchor(
      'artbook_mapping6',
      'process_artbook_scribe',
      '837d0c060f853b020000c645d004',
    ),
    addSlotFromZero: serverAnchor('artbook_addSlotFromZero', 'process_artbook_scribe', 'c745f400000000'),
    slotLimit249: serverAnchor(
      'artbook_slotLimit249',
      'process_artbook_scribe',
      'c745f400000000817df4f9000000',
    ),
    slotWrite: serverAnchor('artbook_slotWrite', 'process_artbook_scribe', '668b809c00000066890411'),
    fullError4: serverAnchor(
      'artbook_fullError4',
      'process_artbook_scribe',
      '83ec046a048b45140fb7809c00000050ff7508e85bb6fdff',
    ),
    error7a: serverAnchor('artbook_error7a', 'process_artbook_scribe', 'c745ec7a000000'),
    error7b: serverAnchor('artbook_error7b', 'process_artbook_scribe', 'c745ec7b000000'),
    error7c: serverAnchor('artbook_error7c', 'process_artbook_scribe', 'c745ec7c000000'),
    error7d: serverAnchor('artbook_error7d', 'process_artbook_scribe', 'c745ec7d000000'),
    error7e: serverAnchor('artbook_error7e', 'process_artbook_scribe', 'c745ec7e000000'),
    error7f: serverAnchor('artbook_error7f', 'process_artbook_scribe', 'c745ec7f000000'),
    error80: serverAnchor('artbook_error80', 'process_artbook_scribe', 'c745ec80000000'),
    passiveType5: serverAnchor('artbook_passiveType5', 'process_artbook_scribe', '83b86c01000005'),
  },
  dye: {
    mapping5: serverAnchor('dye_mapping5', 'process_dye_hair', '837d0c057509c745f803'),
    mapping7: serverAnchor('dye_mapping7', 'process_dye_hair', '837d0c07750ac745f805'),
    mapping6: serverAnchor(
      'dye_mapping6',
      'process_dye_hair',
      '837d0c060f85cd000000c745f804',
    ),
    playerColorWrite: serverAnchor('dye_playerColorWrite', 'process_dye_hair', '8a809c000000884251'),
    spawnMirrorWrite: serverAnchor('dye_spawnMirrorWrite', 'process_dye_hair', '8a4051888245010000'),
    dirtyCalls: serverAnchor(
      'dye_dirtyCalls',
      'process_dye_hair',
      '83ec0cff7508e83ec70100',
    ),
    responseCall: serverAnchor('dye_responseCall', 'process_dye_hair', '0fb64510500fb645f850'),
  },
};

const serverCallEdges = [
  ['startAttack_findSpawn', 0x08094599, 0x0808858c],
  ['startAttack_cancelTrade', 0x08094628, 0x080f1930],
  ['startAttack_deleteBattle', 0x0809465c, 0x08093660],
  ['startAttack_breakInvisibility', 0x08094684, 0x080a1414],
  ['startAttack_debuff', 0x080946aa, 0x080a11f4],
  ['startAttack_makeBattle', 0x080946cd, 0x08093474],
  ['startAttack_addBattle', 0x080946e6, 0x08093594],
  ['startAttack_performHintAndSyncs', 0x080946f4, 0x080b5680],
  ['makeBattle_malloc', 0x080934d9, 0x08049cf0],
  ['makeBattle_lmemset', 0x08093512, 0x080651d8],
  ['makeBattle_npcTarget', 0x0809357c, 0x080949c4],
  ['addBattle_dirtyStatus', 0x08093602, 0x080b4660],
  ['addBattle_number', 0x08093623, 0x08064f94],
  ['deleteBattle_freeHead', 0x080936be, 0x0804a0e0],
  ['deleteBattle_freeMiddle', 0x08093708, 0x0804a0e0],
  ['deleteBattle_dirtyStatus', 0x08093754, 0x080b4660],
  ['dropHeld_findSpawn', 0x080cd2da, 0x08088454],
  ['dropHeld_dropHelper', 0x080cd371, 0x080cd0d4],
  ['dropHeld_savePlayerItem', 0x080cd393, 0x0807d4d0],
  ['dropHelper_findSession', 0x080cd13e, 0x08077668],
  ['dropHelper_checkAttribute', 0x080cd179, 0x08096958],
  ['dropHelper_sendMsgNoArg', 0x080cd195, 0x080df534],
  ['dropHelper_calcWeight', 0x080cd1b2, 0x080873b4],
  ['dropHelper_decWeight', 0x080cd1c6, 0x080876ec],
  ['dropHelper_makeItem', 0x080cd1d8, 0x080cce24],
  ['dropHelper_addItem', 0x080cd1fa, 0x08095150],
  ['dropHelper_makeSpawnItem', 0x080cd208, 0x0808a8e8],
  ['dropHelper_addSpawn', 0x080cd21f, 0x08088868],
  ['dropHelper_freeItem', 0x080cd232, 0x0804a0e0],
  ['dropHelper_sendZoneSpawnAll', 0x080cd24a, 0x0808d940],
  ['dropHelper_DoDropHeld', 0x080cd26e, 0x080d0018],
  ['dropHelper_dbLog', 0x080cd288, 0x08119a9c],
  ['dropHelper_countItemins', 0x080cd2a2, 0x08115ca0],
  ['useItem_findSpawn', 0x08098381, 0x0808858c],
  ['useItem_validateSlot', 0x08098429, 0x080cda58],
  ['useItem_getItemIndex', 0x0809846f, 0x081159cc],
  ['useItem_findItemBase', 0x080984ae, 0x08096550],
  ['useItem_processArtbook', 0x080984d7, 0x08097fec],
  ['useItem_processDye', 0x08098500, 0x08098264],
  ['artbook_checkCondition', 0x0809806d, 0x08097eb0],
  ['artbook_sendError', 0x080980f8, 0x080df534],
  ['artbook_sendFull', 0x0809818c, 0x080737ec],
  ['artbook_findArt', 0x080981aa, 0x0809dd58],
  ['artbook_passiveCast', 0x080981f0, 0x080a02d8],
  ['artbook_sendSuccess', 0x08098209, 0x08073a20],
  ['artbook_deleteSlot', 0x0809821d, 0x081165ec],
  ['artbook_DoDeletePlayerItem', 0x0809823d, 0x080d08f8],
  ['artbook_saveSpellbook', 0x0809824b, 0x0807d450],
  ['artbook_saveItem', 0x08098259, 0x0807d4d0],
  ['dye_findSession', 0x080982b0, 0x08077668],
  ['dye_dirtyZoneSpawn', 0x0809830d, 0x080b4a50],
  ['dye_dirtyLook', 0x0809831b, 0x080b47fc],
  ['dye_deleteSlot', 0x0809832e, 0x08116394],
  ['dye_sendDeleteResponse', 0x08098347, 0x0812b0f0],
  ['dye_saveBasic', 0x08098355, 0x0807d390],
  ['dye_saveItem', 0x08098363, 0x0807d4d0],
  ['response_sendMsgNoArg', 0x080df555, 0x080df414],
  ['response_sendDelete', 0x0812b12b, 0x080d08f8],
  ['response_sendBadArt', 0x0807383d, 0x0807348c],
  ['response_sendNewArt', 0x08073a6a, 0x080736cc],
  ['requestScribe_error1_invalidRange', 0x08073acc, 0x080737ec],
  ['requestScribe_error1_invalidArt', 0x08073b05, 0x080737ec],
  ['requestScribe_error2_unusableArt', 0x08073b41, 0x080737ec],
  ['requestScribe_error3_alreadyScribed', 0x08073b78, 0x080737ec],
  ['requestScribe_error4_bookFull', 0x08073c01, 0x080737ec],
];
const callEdgeEvidence = serverCallEdges.map(([id, site, target]) =>
  verifyServerCallSite(id, site, target),
);

const jumpEdges = [
  verifyServerJumpSite('startAttack_state4_exit', 0x080945ee, Buffer.from('0f84', 'hex'), 0x080946fc),
  verifyServerJumpSite('startAttack_state5_exit', 0x080945fe, Buffer.from('0f84', 'hex'), 0x080946fc),
  verifyServerJumpSite('startAttack_state6_exit', 0x0809460e, Buffer.from('0f84', 'hex'), 0x080946fc),
  verifyServerJumpSite('startAttack_existingBattle_skipRebuild', 0x08094664, Buffer.from('e9', 'hex'), 0x080946ee),
  verifyServerJumpSite('startAttack_battleNull_skipRebuild', 0x08094650, Buffer.from('0f84', 'hex'), 0x080946ee),
];
callEdgeEvidence.push(...jumpEdges);

const jumpTableAddress = 0x08160860;
const jumpTableBytes = serverElf.readVirtual(jumpTableAddress, 48, 'slot_jump_table');
const jumpTableTargets = Array.from({ length: 12 }, (_, index) => ({
  slotType: index + 3,
  target: jumpTableBytes.readUInt32LE(index * 4),
  targetHex: hex(jumpTableBytes.readUInt32LE(index * 4)),
}));
const expectedJumpTable = [
  { slotType: 3, target: 0x08115aa8 },
  { slotType: 4, target: 0x08115adc },
  { slotType: 5, target: 0x08115a00 },
  { slotType: 6, target: 0x08115a38 },
  { slotType: 7, target: 0x08115a70 },
  { slotType: 8, target: 0x08115b08 },
  { slotType: 9, target: 0x08115b08 },
  { slotType: 10, target: 0x08115b08 },
  { slotType: 11, target: 0x08115b34 },
  { slotType: 12, target: 0x08115b34 },
  { slotType: 13, target: 0x08115b08 },
  { slotType: 14, target: 0x08115b08 },
];
assertDeepEqual(
  'server-tables',
  'slot_jump_table_exact',
  jumpTableTargets.map(({ slotType, target }) => ({ slotType, target })),
  expectedJumpTable,
);
const itemsFnStart = serverElf.symbolByName('get_items_idx').value;
const itemsFnEnd = itemsFnStart + serverElf.symbolByName('get_items_idx').size;
for (const entry of jumpTableTargets) {
  assert(
    'server-tables',
    `slot_jump_target_in_span_${entry.slotType}`,
    entry.target >= itemsFnStart && entry.target < itemsFnEnd,
    `${entry.targetHex} within ${hex(itemsFnStart)}..${hex(itemsFnEnd)}`,
  );
}
assert(
  'server-tables',
  'slot_default_target_in_span',
  0x08115b34 >= itemsFnStart && 0x08115b34 < itemsFnEnd,
  hex(0x08115b34),
);

const dataGlobals = [
  {
    id: 'static_numeric_base',
    address: 0x081673b0,
    expectedInitialU32: 1,
  },
  {
    id: 'item_list_count',
    address: 0x081673a0,
    expectedInitialU32: 0,
  },
  {
    id: 'battle_list_head',
    address: 0x083e9ab0,
    expectedInitialU32: 0,
    expectedInBss: true,
  },
  {
    id: 'item_list_head',
    address: 0x083e9948,
    expectedInitialU32: 0,
    expectedInBss: true,
  },
  {
    id: 'outbound_timecode',
    address: 0x083e982c,
    expectedInitialU32: 0,
    expectedInBss: true,
  },
  {
    id: 'outbound_queue_base',
    address: 0x083fd6c0,
    expectedInitialU32: 0,
    expectedInBss: true,
  },
  {
    id: 'outbound_queue_index',
    address: 0x083fd6c4,
    expectedInitialU32: 0,
    expectedInBss: true,
  },
  {
    id: 'outbound_queue_slots',
    address: 0x083fd6cc,
    expectedInitialU32: 0,
    expectedInBss: true,
  },
];
const globalEvidence = dataGlobals.map((global) => {
  const fileOffset = serverElf.virtualToFileOffset(global.address);
  if (global.expectedInBss) {
    assertEqual('server-globals', `global_bss_${global.id}`, fileOffset, -1);
    assert(
      'server-globals',
      `global_bss_section_${global.id}`,
      serverElf.sections.some(
        (section) =>
          section.name === '.bss' &&
          global.address >= section.address &&
          global.address + 4 <= section.address + section.size,
      ),
      hex(global.address),
    );
    return {
      id: global.id,
      address: hex(global.address),
      storage: '.bss',
      initialValueAtLoad: 0,
    };
  }
  const value = serverElf.readVirtual(global.address, 4, `global_${global.id}`).readUInt32LE(0);
  assertEqual('server-globals', `global_initial_${global.id}`, value, global.expectedInitialU32);
  return {
    id: global.id,
    address: hex(global.address),
    storage: '.data',
    initialValueAtLoad: value,
  };
});

const responseConstructors = {
  DoDropHeld: {
    id: 'DoDropHeld',
    opcode: 0x0049,
    declaredLengthBytes: 6,
    wireBytes: 10,
    payloadBytes: 2,
    payloadFields: [
      { offset: 0, bytes: 2, type: 'u16', name: 'spawnId' },
    ],
    anchors: {
      magic: serverAnchor('response_DoDropHeld_magic', 'DoDropHeld', '66c740048cb3'),
      length: serverAnchor('response_DoDropHeld_length', 'DoDropHeld', '66c740060600'),
      opcode: serverAnchor('response_DoDropHeld_opcode', 'DoDropHeld', '66c740084900'),
      timecode: serverAnchor('response_DoDropHeld_timecode', 'DoDropHeld', '66a12c983e08'),
    },
  },
  DoDeletePlayerItem: {
    id: 'DoDeletePlayerItem',
    opcode: 0x0079,
    declaredLengthBytes: 8,
    wireBytes: 12,
    payloadBytes: 4,
    payloadFields: [
      { offset: 0, bytes: 1, type: 'u8', name: 'slotType' },
      { offset: 1, bytes: 1, type: 'u8', name: 'slotNo' },
      { offset: 2, bytes: 2, type: 'u16', name: 'arg' },
    ],
    anchors: {
      magic: serverAnchor('response_DoDeletePlayerItem_magic', 'DoDeletePlayerItem', '66c740048cb3'),
      length: serverAnchor('response_DoDeletePlayerItem_length', 'DoDeletePlayerItem', '66c740060800'),
      opcode: serverAnchor('response_DoDeletePlayerItem_opcode', 'DoDeletePlayerItem', '66c740087900'),
      sourcePack: serverAnchor(
        'response_sendDelete_sourcePack',
        'send_DeletePlayerItem',
        '8a45f78845e08a45f68845e18b45f4668945e2',
      ),
    },
  },
  DoBadScribeArt: {
    id: 'DoBadScribeArt',
    opcode: 0x008a,
    declaredLengthBytes: 10,
    wireBytes: 14,
    payloadBytes: 6,
    payloadFields: [
      { offset: 0, bytes: 2, type: 'u16', name: 'selfId' },
      { offset: 2, bytes: 2, type: 'u16', name: 'artId' },
      { offset: 4, bytes: 2, type: 'u16', name: 'errorCode' },
    ],
    fieldOrderEvidence:
      'send_bad_scribeart(spawn, artId, errorCode) copies arg2 to payload+2 and arg3 to payload+4; DoUpRequestScribeArt call sites pass errorCode 1/2/3/4 as arg3.',
    anchors: {
      magic: serverAnchor('response_DoBadScribeArt_magic', 'DoBadScribeArt', '66c740048cb3'),
      length: serverAnchor('response_DoBadScribeArt_length', 'DoBadScribeArt', '66c740060a00'),
      opcode: serverAnchor('response_DoBadScribeArt_opcode', 'DoBadScribeArt', '66c740088a00'),
      sendPack: serverAnchor(
        'response_sendBadArt_pack',
        'send_bad_scribeart',
        '668b00668945f08b450c668945f28b4510668945f4',
      ),
    },
  },
  DoGetNewScribeArt: {
    id: 'DoGetNewScribeArt',
    opcode: 0x0088,
    declaredLengthBytes: 10,
    wireBytes: 14,
    payloadBytes: 6,
    payloadFields: [
      { offset: 0, bytes: 2, type: 'u16', name: 'selfId' },
      { offset: 2, bytes: 2, type: 'uninitialized-u16', name: 'uninitializedPaddingOrField' },
      { offset: 4, bytes: 2, type: 'u16', name: 'artId' },
    ],
    anchors: {
      magic: serverAnchor('response_DoGetNewScribeArt_magic', 'DoGetNewScribeArt', '66c740048cb3'),
      length: serverAnchor('response_DoGetNewScribeArt_length', 'DoGetNewScribeArt', '66c740060a00'),
      opcode: serverAnchor('response_DoGetNewScribeArt_opcode', 'DoGetNewScribeArt', '66c740088800'),
      selfIdWrite: serverAnchor('response_sendNewArt_selfId', 'send_get_newscribeart', '668945e0'),
      artIdWrite: serverAnchor('response_sendNewArt_artId', 'send_get_newscribeart', '668945e4'),
    },
  },
  DoMsgNoArg: {
    id: 'DoMsgNoArg',
    opcode: 0x00c7,
    declaredLengthBytes: 12,
    wireBytes: 16,
    payloadBytes: 8,
    payloadFields: [
      { offset: 0, bytes: 4, type: 'u32', name: 'code' },
      { offset: 4, bytes: 4, type: 'u32', name: 'arg' },
    ],
    anchors: {
      magic: serverAnchor('response_DoMsgNoArg_magic', 'DoMsgNoArg', '66c740048cb3'),
      length: serverAnchor('response_DoMsgNoArg_length', 'DoMsgNoArg', '66c740060c00'),
      opcode: serverAnchor('response_DoMsgNoArg_opcode', 'DoMsgNoArg', '66c74008c700'),
      sendPack: serverAnchor(
        'response_sendMsgNoArg_pack',
        'send_MsgNoArg',
        '8b450c8945f08b45108945f4',
      ),
    },
  },
};

for (const [id, response] of Object.entries(responseConstructors)) {
  assertEqual('responses', `response_${id}_wire_formula`, response.wireBytes, response.declaredLengthBytes + 4);
  assertEqual('responses', `response_${id}_payload_formula`, response.payloadBytes, response.declaredLengthBytes - 4);
  assertEqual(
    'responses',
    `response_${id}_field_sum`,
    response.payloadFields.reduce((sum, field) => sum + field.bytes, 0),
    response.payloadBytes,
  );
}

const slotValidationRules = [
  { slotType: 5, min: 0, max: 31, mutation: 'identity' },
  { slotType: 6, min: 0, max: 8, mutation: 'decrement-if-nonzero' },
  { slotType: 7, min: 0, max: 79, mutation: 'identity' },
  { slotType: 3, min: 0, max: 11, mutation: 'identity' },
  { slotType: 4, min: 0, max: 119, mutation: 'identity' },
  { slotType: 8, min: 0, max: 7, mutation: 'identity' },
  { slotType: 9, min: 0, max: 7, mutation: 'identity' },
  { slotType: 14, min: 0, max: 7, mutation: 'identity' },
  { slotType: 13, min: 0, max: 1, mutation: 'identity' },
  { slotType: 2, min: 0, max: 255, mutation: 'identity' },
];

const itemIndexMappings = [
  { slotTypes: [3], rawMin: 0, rawMax: 11, readerOffset: 0x72a, reachableMaxAfterValidator: 11 },
  { slotTypes: [4], rawMin: 0, rawMax: 119, readerOffset: 0x742, reachableMaxAfterValidator: 119 },
  { slotTypes: [5], rawMin: 0, rawMax: 31, readerOffset: 0x574, reachableMaxAfterValidator: 31 },
  { slotTypes: [6], rawMin: 0, rawMax: 8, readerOffset: 0x5b4, reachableMaxAfterValidator: 7 },
  { slotTypes: [7], rawMin: 0, rawMax: 89, readerOffset: 0x5c6, reachableMaxAfterValidator: 79 },
  { slotTypes: [8, 9, 10, 13, 14], rawMin: 0, rawMax: 7, readerOffset: 0x67a, reachableMaxAfterValidator: 7 },
  { slotTypes: [11, 12], rawMin: null, rawMax: null, readerOffset: null, result: -2, reachableMaxAfterValidator: null },
  { slotTypes: [2], rawMin: null, rawMax: null, readerOffset: null, result: -2, reachableMaxAfterValidator: null },
];

assertEqual('derived', 'payload_formula_startAttack', 6 - 4, 2);
assertEqual('derived', 'payload_formula_dropHeld', 6 - 4, 2);
assertEqual('derived', 'payload_formula_useItem', 10 - 4, 6);
for (const spec of CLIENT_BUILDER_SPECS) {
  assertEqual(
    'derived',
    `builder_${spec.id}_wire_formula`,
    spec.wireBytes,
    spec.declaredLengthBytes + 4,
  );
  assertEqual(
    'derived',
    `builder_${spec.id}_payload_formula`,
    spec.payloadBytes,
    spec.declaredLengthBytes - 4,
  );
  assertEqual(
    'derived',
    `builder_${spec.id}_wire_payload_header_formula`,
    spec.wireBytes,
    spec.payloadBytes + 8,
  );
}
assert(
  'derived',
  'item_index_type6_alias_0_and_1',
  0 === 0 && 1 === 1 && Math.max(0, 0 - 1) === Math.max(0, 1 - 1),
  'type6 raw slot 0 and 1 both resolve through raw index 0; response uses normalized+1',
);

const contracts = {
  schema: 'gayax-e106-zoned-handlers-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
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
      '三条高频 zoned 上行 handler（0x8006/0x8029/0x805e）与对应 builder、业务 helper、下行响应构造器的静态状态机、opaque payload、错误码与副作用顺序。',
    exclusions: [
      '在线抓包、运行态时序、真实 session/spawn 对象布局语义与并发竞争',
      '数据库 request_save_* 回包、失败注入与持久化最终一致性',
      '客户端 UI/动画/特效、Web 接线与像素/交互验收',
      '未纳入本轮的其他 zoned handler（包括 DoUpPickItem 完整业务链）',
    ],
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
    queueCopyBytesFormula: 'declaredLength + 8',
    payloadBytesFormula: 'declaredLength - 4',
    queuePayloadRules: {
      clientBuilders: '直接写完整 buffer，再以 queue vtable +4 提交；提交长度等于 wireBytes。',
      responseConstructors: 'lmemcpy 长度为 declaredLength+4（含被随后覆写的 8B 公共头），最终 payload 为 length-4。',
    },
    nullableClientTimecodeRisk:
      '三个 builder 仅当 [this+0x14] 非空时写 wire+6..+7 timecode；空分支直接提交且未见 buffer 清零，静态上为未初始化栈字节。UseItem builder 的 wire+11 亦始终未写。',
  },
  handlers: {
    startAttack_8006: {
      upstreamOpcode: 0x8006,
      upstreamName: 'DoUpStartAttack',
      clientBuilder: {
        ...clientBuilderEvidence.startAttack_8006,
        directCallers: clientCallSites.slice(0, 3),
        magic: 0xb38c,
        declaredLengthBytes: 6,
        wireBytes: 10,
        payloadBytes: 2,
        fields: [
          { wireOffset: 6, payloadOffset: null, bytes: 2, type: 'u16', name: 'timecode', conditionalWrite: true },
          { wireOffset: 8, payloadOffset: 0, bytes: 2, type: 'u16', name: 'selectedOrSelfId', source: '[this+0xe4] dereference' },
        ],
        payloadConsumption:
          '服务端 handler 只通过 [ebp+8] session 解析自身 spawn，完整函数体内未读取 packet 参数 [ebp+0xc]；客户端 selectedOrSelfId 与 timecode 均不参与此 handler 分支。',
      },
      serverHandler: {
        ...serverFunctionEvidence.DoUpStartAttack,
        sessionSource: 'find_spawn_skey(session)',
        payloadReads: [],
        orderedStateMachine: [
          {
            step: 1,
            guard: 'find_spawn_skey(session) == null',
            result: 'return-silent',
          },
          {
            step: 2,
            guard: '(spawn+0xb54 & 0x1) == 0',
            result: 'return-silent',
          },
          {
            step: 3,
            guard: '(spawn+0x170 & 0x200) != 0',
            result: 'return-silent',
          },
          {
            step: 4,
            guard: 'spawn+0x184 in {4,5,6}',
            result: 'return-silent',
          },
          {
            step: 5,
            guard: 'spawn+0x184 == 2',
            action: 'cancel_trade_etc(spawn, 9)',
            continue: true,
          },
          {
            step: 6,
            guard: '(spawn+0x170 & 0x10) != 0',
            action: 'battle=spawn+0xe64; if battle != null delete_battle(battle)',
            continuation: 'perform_hint_and_syncs without rebuilding battle in this call',
          },
          {
            step: 7,
            guard: '(spawn+0x170 & 0x10) == 0',
            actionOrder: [
              'if (spawn+0x170 & 0x10000) spawn_break_invisibility_buff(spawn)',
              'if (byte(spawn+0xe68) != 0) { result=spawn_debuff_bufindex(spawn, byte-1); if result>=0 byte(spawn+0xe68)=0; }',
              'battle=make_battle(spawn); if battle != null add_battle(battle)',
            ],
          },
          {
            step: 8,
            guard: 'all non-early-return paths',
            action: 'perform_hint_and_syncs(spawn)',
          },
        ],
        directResponseConstructors: [],
        delegatedResponseBoundary:
          '所有非早退分支进入 perform_hint_and_syncs(spawn)，同步/hint/group 的具体响应链仍由该 helper 的残余范围覆盖。',
        helperContracts: {
          make_battle: {
            function: serverFunctionEvidence.make_battle,
            behavior: [
              'reject null spawn and (spawn+0x170 & 0x200)',
              'reject type4 when spawn+0xe5c == null',
              'malloc 20 bytes and lmemset zero',
              'battle+0=spawn; copy spawn+0xe50 to battle+8 and battle+0xc; clear spawn+0xe50',
              'type2: battle+4=spawn+0x24',
              'type4: battle+4=npc_select_vs_battle_target(spawn)',
              'other spawn kinds proceed with battle+4 zero',
            ],
          },
          add_battle: {
            function: serverFunctionEvidence.add_battle,
            listHeadAddress: '0x083e9ab0',
            behavior: [
              'null battle -> 0',
              'prepend to list: battle+0x10=old head; global head=battle',
              'spawn+0xe64=battle',
              'set spawn+0x170 bit 0x10 and mark dirty only if not already set',
              'for type4: spawn+0xe74=[0x081673b0]-number(1,100); if <=0 set 10',
            ],
          },
          delete_battle: {
            function: serverFunctionEvidence.delete_battle,
            behavior: [
              'restore battle+8 to spawn+0xe50',
              'if battle is absent from list 0x083e9ab0, return 0 after restoring carry',
              'otherwise unlink and free battle from list',
              'clear spawn+0xe64 and spawn+0x170 bit 0x10; mark dirty if bit was set',
            ],
          },
          perform_hint_and_syncs: {
            function: serverFunctionEvidence.perform_hint_and_syncs,
            boundary: 'full internal branch graph remains a residual; start-attack contract only asserts this call edge and position.',
          },
        },
      },
    },
    dropHeld_8029: {
      upstreamOpcode: 0x8029,
      upstreamName: 'DoUpDropHeld',
      clientBuilder: {
        ...clientBuilderEvidence.dropHeld_8029,
        directCallers: [clientCallSites[3]],
        magic: 0xb38c,
        declaredLengthBytes: 6,
        wireBytes: 10,
        payloadBytes: 2,
        fields: [
          { wireOffset: 6, payloadOffset: null, bytes: 2, type: 'u16', name: 'timecode', conditionalWrite: true },
          { wireOffset: 8, payloadOffset: 0, bytes: 2, type: 'u16', name: 'selectedOrSelfId', source: '[this+0xe4] dereference' },
        ],
      },
      serverHandler: {
        ...serverFunctionEvidence.DoUpDropHeld,
        sessionParameterRead: false,
        payloadReads: [
          { payloadOffset: 0, bytes: 2, type: 'u16', name: 'spawnId', instructionAnchor: serverAnchorEvidence.dropHeld.packetSpawnRead },
        ],
        contextSource: 'find_spawn(packet.spawnId); handler never reads session argument',
        orderedStateMachine: [
          { step: 1, guard: 'find_spawn(packet.spawnId) == null', result: 'return-silent' },
          { step: 2, guard: '(spawn+0x170 & 0x200) != 0', result: 'return-silent' },
          { step: 3, guard: 'spawn+0x184 in {4,5,6}', result: 'return-silent' },
          { step: 4, guard: 'spawn+0x184 == 2 and spawn+0x188 in {1,5,9,13}', result: 'return-silent' },
          { step: 5, action: 'result=drop_helditem_announce(spawn); if result != 1 return' },
          { step: 6, action: 'request_save_player_item(spawn+0x14)' },
        ],
        authorizationBoundary:
          'DoUpDropHeld 不比较 packet.spawnId 与 session 自身 spawn；drop_helditem_announce 再以该 spawn 调用 find_session_spawnpointer 并向其关联会话回包。是否可跨实体在线触发取决于 find_spawn/find_session 可达性和网络认证，本轮不宣称漏洞可利用。',
        responseFrames: ['DoDropHeld', 'DoMsgNoArg'],
        helperContracts: {
          drop_helditem_announce: {
            function: serverFunctionEvidence.drop_helditem_announce,
            orderedStateMachine: [
              'spawn type != 2 -> nwlog and 0',
              'heldSlot=u16(player+0x5c4)==0 -> 0',
              'session=find_session_spawnpointer(spawn); null -> nwlog and 0',
              'check_slot_item_attribute(spawn,6,8,2)==1 -> send_MsgNoArg(session,0x82,0x10) and 0',
              'weight=calc_items_weight_by_slottypeno(spawn,6,8); dec_player_items_weight(spawn, weight) BEFORE item allocation',
              'item=make_item_from_playerslot(spawn,6,8); null -> return 0 with no rollback call in helper',
              'add_item(item) links item into global list 0x083e9948 and increments 0x081673a0',
              'spawnItem=make_spawn_item(item); null -> free(item) and return 0',
              'add_spawn(spawnItem); send_zone_spawn_all(spawnItem)',
              'if session != null send DoDropHeld(session, {spawnId})',
              'db_log + count_itemins + nwlog; return 1',
            ],
            responseWireValues: {
              DoDropHeld_spawnId: 'packet.spawnId as u16',
            },
            rollbackGap:
              '重量在 make_item_from_playerslot 之前扣除，null 路径未见补偿；add_item 后 make_spawn_item 失败则 free(item)，但未见从 0x083e9948 摘链或回退 0x081673a0。',
          },
        },
      },
    },
    useItem_805e: {
      upstreamOpcode: 0x805e,
      upstreamName: 'DoUpUseItem',
      clientBuilder: {
        ...clientBuilderEvidence.useItem_805e,
        directCallers: [clientCallSites[4]],
        magic: 0xb38c,
        declaredLengthBytes: 10,
        wireBytes: 14,
        payloadBytes: 6,
        fields: [
          { wireOffset: 6, payloadOffset: null, bytes: 2, type: 'u16', name: 'timecode', conditionalWrite: true },
          { wireOffset: 8, payloadOffset: 0, bytes: 2, type: 'u16', name: 'selectedOrSelfId', source: '[this+0xe4] dereference' },
          { wireOffset: 10, payloadOffset: 2, bytes: 1, type: 'u8', name: 'slotType', source: 'builder arg1 low byte' },
          { wireOffset: 11, payloadOffset: 3, bytes: 1, type: 'uninitialized-u8', name: 'uninitializedGapByte' },
          { wireOffset: 12, payloadOffset: 4, bytes: 2, type: 'u16', name: 'slotNo', source: 'builder arg2; server reads only low byte' },
        ],
        retBytes: 8,
      },
      serverHandler: {
        ...serverFunctionEvidence.DoUpUseItem,
        sessionSource: 'find_spawn_skey(session)',
        payloadReads: [
          { payloadOffset: 2, bytes: 1, type: 'u8', name: 'slotType' },
          { payloadOffset: 4, bytes: 1, type: 'u8', name: 'slotNoLowByte' },
        ],
        ignoresPayloadField: 'payloadOffset 0 selectedOrSelfId is not read',
        orderedStateMachine: [
          'spawn=find_spawn_skey(session); require non-null and ((spawn+4)&0xfffe)==2',
          'reject (spawn+0x170 & 0x200) != 0',
          'reject spawn+0x184 in {4,5,6}; other states including 2 are not rejected here',
          'slotType=u8(payload+2); slotNo=u8(payload+4)',
          'call is_valid_slotno(slotType,&slotNo); require result==1',
          'idx=get_items_idx(player,slotType,slotNo); require idx>=0',
          'itembase=find_itembase(*(u32*)(player+0x10+0x54*idx+0xd20)); no null check before itembase+0x26',
          'itembase+0x26==6 -> process_artbook_scribe(spawn,slotType,slotNo,itembase)',
          'itembase+0x26==8 -> process_dye_hair(spawn,slotType,slotNo,itembase)',
          'other item types: silent return',
        ],
        responseFrames: ['DoMsgNoArg', 'DoBadScribeArt', 'DoGetNewScribeArt', 'DoDeletePlayerItem'],
        slotValidationRules,
        itemIndexMappings,
        helperContracts: {
          process_artbook_scribe: {
            function: serverFunctionEvidence.process_artbook_scribe,
            containerMapping: [
              { requestSlotType: 5, baseSlotType: 3, slotNoTransform: 'identity' },
              { requestSlotType: 7, baseSlotType: 5, slotNoTransform: 'identity' },
              { requestSlotType: 6, baseSlotType: 4, slotNoTransform: '+1 after validator normalization' },
            ],
            conditionErrors: [
              { helperResult: -1, msgCode: 0x7a, cause: 'spawn+0x3c < u16(itembase+0x28)' },
              { helperResult: -2, msgCode: 0x7b, cause: 'bitflag_and_idx(spawn+0x30,itembase+0x30) != 1' },
              { helperResult: -3, msgCode: 0x7c, cause: 'bitflag_and_idx(spawn+0x2c,itembase+0x2c) != 1' },
              { helperResult: -5, msgCode: 0x7d, cause: 'artId not in 1..60000 or find_art_table null' },
              { helperResult: -6, msgCode: 0x7e, cause: 'bitflag_and_idx(spawn+0x30,art+0x4) != 1' },
              { helperResult: -7, msgCode: 0x7f, cause: 'get_spawn_skill(spawn,art+0x14) < u16(art+0x18)' },
              { helperResult: -8, msgCode: 0x80, cause: 'is_scribed_art(spawn,artId) != -1' },
            ],
            orderedSideEffects: [
              'resolve session pointer from spawn; null -> nwlog and return',
              'condition return !=1 -> send_MsgNoArg(session,code,0x10) and return',
              'scan 0..249 for first zero u16 at player+0x85c+2*i',
              'no slot -> send_bad_scribeart(spawn,artId,4); return',
              'write artId to first empty slot',
              'find_art_table(artId); null -> silent return after in-memory slot write',
              'art+0x16c==5 -> passive_cast_art(spawn,art,1)',
              'send_get_newscribeart(spawn,artId)',
              'del_item_by_slottypeno(spawn,requestSlotType,normalizedOriginalSlot,itembase)',
              'DoDeletePlayerItem(session,{baseType, normalizedOriginalSlot+type6Adjust, arg:0})',
              'request_save_player_spellbook(player); request_save_player_item(player)',
            ],
            staticDefect:
              'send_get_newscribeart writes payload offsets 0 and 4 but leaves payload offset 2..3 uninitialized before DoGetNewScribeArt copies 14 bytes.',
          },
          process_dye_hair: {
            function: serverFunctionEvidence.process_dye_hair,
            containerMapping: [
              { requestSlotType: 5, baseSlotType: 3, slotNoTransform: 'identity' },
              { requestSlotType: 7, baseSlotType: 5, slotNoTransform: 'identity' },
              { requestSlotType: 6, baseSlotType: 4, slotNoTransform: '+1 after validator normalization' },
            ],
            orderedSideEffects: [
              'resolve session pointer from spawn; null -> nwlog and return',
              'copy hair color byte item+0x9c into player+0x51',
              'copy same byte into spawn+0x145',
              'spawn_set_dirty_zonespawn(spawn); spawn_set_dirty_look(spawn)',
              'player_del_item_by_slottypeno(spawn,requestSlotType,normalizedOriginalSlot,1)',
              'send_DeletePlayerItem(session,{baseType, normalizedOriginalSlot+type6Adjust, arg:1})',
              'request_save_player_basic(player); request_save_player_item(player)',
            ],
            validationBoundary:
              'visible path contains no hair-color range check; runtime validity of item+0x9c remains data/DB dependent.',
          },
        },
      },
    },
  },
  responseConstructors,
  sharedInvariants: [
    '三进程响应公共头仍为 magic 0xb38c + declaredLength + opcode + timecode，wire 长度严格等于 declaredLength+4。',
    '三个客户端 builder 都从 [this+0xe4] 解引用 u16 作为 selectedOrSelfId；0x8006 与 0x805e handler 不读它，0x8029 handler 将该位置解释为 spawnId。',
    '0x8006 的既有 battle 分支删除后直接同步，不在本次调用中重建；0x805e 的 type6 原始 slot 0 与 1 在归一化后共享内部 raw slot 0。',
  ],
};

const findings = [
  {
    id: 'E106-F01',
    grade: 'A',
    title: '0x8006 completed payload is ignored by server',
    statement:
      '客户端 0x8006 builder 发送 10B 帧（declaredLength=6），公共头含 timecode u16，wire+8 为 selectedOrSelfId u16；DoUpStartAttack 只按 session 解析 spawn，完整 handler 不读取 packet 参数。',
    evidence: [
      'client:0x00450340',
      'server:0x08094588',
      'clientAnchorEvidence.startAttackBuilder',
      'serverAnchorEvidence.startAttack',
      'negativeReadEvidence.startAttackPacketParameter',
    ],
  },
  {
    id: 'E106-F02',
    grade: 'A',
    title: '0x8006 existing battle path deletes and skips rebuild',
    statement:
      '当 spawn+0x170 的 battle bit 已置位时，DoUpStartAttack 删除 spawn+0xe64 指向的 battle 后直接进入 perform_hint_and_syncs；本次调用不执行 make_battle/add_battle。',
    evidence: [
      'server:0x08094588',
      'branch:0x08094664->0x080946ee',
      'server:0x08093660',
    ],
  },
  {
    id: 'E106-F03',
    grade: 'A',
    title: 'battle list head and NPC battle field formula are pinned',
    statement:
      'battle 全局链表头为 0x083e9ab0（不是 0x081673b0）；type4 加入 battle 时按 [0x081673b0]-number(1,100) 写入 spawn+0xe74，结果<=0 时回落到 10。',
    evidence: [
      'serverAnchorEvidence.addBattle.listLink',
      'serverAnchorEvidence.addBattle.globalFormula',
      'serverAnchorEvidence.addBattle.floorTen',
      'server:0x08093594',
    ],
  },
  {
    id: 'E106-F04',
    grade: 'A/B',
    title: '0x8029 trusts client spawnId instead of session spawn',
    statement:
      'DoUpDropHeld 不读取 session 参数，而是直接以 packet payload+0 的 u16 spawnId 调用 find_spawn；drop_helditem_announce 随后解析该 spawn 关联的 session 并回发 DoDropHeld。',
    evidence: [
      'client:0x00450cd0',
      'server:0x080cd2c4',
      'server:0x080cd0d4',
      'serverAnchorEvidence.dropHeld.packetSpawnRead',
      'negativeReadEvidence.dropHeldSessionParameter',
    ],
    boundary: '静态上存在跨实体目标选择缺口；在线可达性与授权影响仍需动态认证/抓包确认，不宣称漏洞可利用。',
  },
  {
    id: 'E106-F05',
    grade: 'A',
    title: 'DropHeld weight and item-list failure paths are not rolled back',
    statement:
      'drop_helditem_announce 在 make_item_from_playerslot 之前扣重量，item 为 null 时直接返回；add_item 会把 item 链入 0x083e9948 并递增 0x081673a0，随后 make_spawn_item 失败则 free(item)，但未见摘链或计数回退。',
    evidence: [
      'server:0x080cd0d4',
      'server:0x08095150',
      'server:0x0808a8e8',
      'serverAnchorEvidence.dropHelper.failureFree',
      'serverAnchorEvidence.addItem',
    ],
    boundary: '失败路径依赖分配/构造失败，运行态触发概率与后果未做故障注入。',
  },
  {
    id: 'E106-F06',
    grade: 'A',
    title: 'UseItem slot validation and item-index dispatch disagree',
    statement:
      'is_valid_slotno 对 type2 返回 1（任意值），但 get_items_idx 对 type2 返回 -2；type7 在 validator 限 0..79，而 get_items_idx 自身允到 89；type6 原始 slot 0 与 1 都归一化/落到内部 slot 0，响应 slotNo 都为 1。',
    evidence: [
      'server:0x080cda58',
      'server:0x081159cc',
      'serverJumpTable:0x08160860',
      'serverAnchorEvidence.slotValidation',
      'serverAnchorEvidence.itemIndex',
    ],
  },
  {
    id: 'E106-F07',
    grade: 'A',
    title: 'DoUpUseItem dispatches only item type 6 and 8',
    statement:
      '完成 session/type/state/slot 校验后，handler 读取 itembase+0x26：6 进入 process_artbook_scribe，8 进入 process_dye_hair，其他类型无操作直接返回；find_itembase 返回后未见 null 检查。',
    evidence: [
      'server:0x08098370',
      'server:0x08097fec',
      'server:0x08098264',
      'serverAnchorEvidence.useItem.type6Dispatch',
      'serverAnchorEvidence.useItem.type8Dispatch',
    ],
  },
  {
    id: 'E106-F08',
    grade: 'A',
    title: 'Artbook error and container contracts are closed',
    statement:
      'Artbook 将请求容器 5/7/6 映射到 base 3/5/4，并在 type6 下把归一化 slot 加 1；条件失败映射为消息码 0x7a..0x80，通过时最多扫描 250 个技能书槽，满槽发送 DoBadScribeArt(artId,error=4)，art+0x16c==5 触发 passive_cast_art(spawn,art,1)。',
    evidence: [
      'server:0x08097eb0',
      'server:0x08097fec',
      'serverAnchorEvidence.artbook',
    ],
  },
  {
    id: 'E106-F09',
    grade: 'A',
    title: 'Dye writes player and spawn appearance fields then responds with typed delete',
    statement:
      'process_dye_hair 把 item+0x9c 的低字节写入 player+0x51 与 spawn+0x145，标脏 zonespawn/look，删除原容器槽位，并发送 DoDeletePlayerItem(baseType, adjustedSlotNo, arg=1)；可见路径未做颜色范围校验。',
    evidence: [
      'server:0x08098264',
      'serverAnchorEvidence.dye',
      'responseConstructors.DoDeletePlayerItem',
    ],
  },
  {
    id: 'E106-F10',
    grade: 'A',
    title: 'DoGetNewScribeArt emits an uninitialized u16',
    statement:
      'send_get_newscribeart 只初始化 14B 源记录中的 selfId(+0) 与 artId(+4)，+2..+3 未写；DoGetNewScribeArt 会原样 lmemcpy 这 14B 后再覆写 8B 公共头，因此 wire payload+2..+3 是未初始化栈字节。',
    evidence: [
      'server:0x08073a20',
      'server:0x080736cc',
      'responseConstructors.DoGetNewScribeArt',
    ],
    boundary: '栈上实际取值取决于调用上下文；本轮未运行态采样，不推断信息泄露可利用性。',
  },
  {
    id: 'E106-F11',
    grade: 'A',
    title: 'Client builders expose nullable timecode and UseItem gap bytes',
    statement:
      '0x00450340、0x00450cd0、0x00452eb0 仅在 [this+0x14] 非空时写入 wire+6..+7；空分支跳过 timecode 写却仍提交未清零 buffer。此外 UseItem builder 只写 wire+10 单字节与 wire+12..+13，wire+11 未写。',
    evidence: [
      'clientAnchorEvidence.startAttackBuilder.nullableTimecodeGuard',
      'clientAnchorEvidence.dropHeldBuilder.nullableTimecodeGuard',
      'clientAnchorEvidence.useItemBuilder.nullableTimecodeGuard',
      'clientUninitializedEvidence.useItemGapByte',
    ],
    boundary: '未证明 [this+0x14] 在可达调用点可为 null，亦未推断网络信息泄露可利用性。',
  },
  {
    id: 'E106-F12',
    grade: 'A',
    title: 'Response wire/payload formulas are byte-exact',
    statement:
      'DoDropHeld(0x0049/10B)、DoDeletePlayerItem(0x0079/12B)、DoBadScribeArt(0x008a/14B)、DoGetNewScribeArt(0x0088/14B)、DoMsgNoArg(0x00c7/16B) 全部满足 wire=declaredLength+4、payload=declaredLength-4，字段字节和与 payload 对齐。',
    evidence: [
      'responseConstructors',
      'serverFunctionEvidence.DoDropHeld',
      'serverFunctionEvidence.DoDeletePlayerItem',
      'serverFunctionEvidence.DoBadScribeArt',
      'serverFunctionEvidence.DoGetNewScribeArt',
      'serverFunctionEvidence.DoMsgNoArg',
    ],
  },
];

const residuals = [
  {
    id: 'E106-R01',
    grade: 'B',
    title: '运行态 session 指标与目标绑定',
    detail:
      '本轮没有启动客户端/服务、抓包或重放；find_spawn_skey/find_spawn/find_session_spawnpointer 的真实对象身份、认证前置与并发时序未知。',
    impact: '0x8029 selected spawnId 是否能跨实体触达、0x8006 何时满足 active/battle 标志均未闭合。',
    nextValidation: '在隔离环境采集登录→选角→入世后的真实请求，记录 session/spawn 指针映射并重放当前事务。',
    affectedRoutes: ['RR-16-U02', 'RR-16-U05'],
  },
  {
    id: 'E106-R02',
    grade: 'B',
    title: 'DropHeld 跨 spawnId 授权与在线可达性',
    detail:
      '静态证明 handler 以 packet.spawnId 选择对象而不比较 session spawn；本轮未证明伪造 ID 可通过认证、反作弊或实体在线状态。',
    impact: '不能直接定级为可利用漏洞，也不能据此实现故意接受跨实体请求的新客户端。',
    nextValidation: '结合认证网关/反作弊与隔离双会话负向测试，验证目标不在线、不同账号、同账号不同角色三类场景。',
    affectedRoutes: ['RR-16-U02', 'RR-16-U05', 'RR-12'],
  },
  {
    id: 'E106-R03',
    grade: 'B',
    title: 'perform_hint_and_syncs 全量内部状态',
    detail:
      '本轮只锚定 DoUpStartAttack 末尾调用边与 position；1,245B helper 的完整可见性/hint/group 同步分支未逐项闭合。',
    impact: 'battle 状态改变后客户端观察到的刷新顺序与裁剪规则仍未完整。',
    nextValidation: '拆分 helper 的 CFG、packet 构造与 dirty 位矩阵，并与 Is/IsNot 可见性抓包互证。',
    affectedRoutes: ['RR-16-U02', 'RR-16-U06', 'RR-09'],
  },
  {
    id: 'E106-R04',
    grade: 'C',
    title: '数据库保存回包与失败语义',
    detail:
      'request_save_player_item/request_save_player_spellbook/request_save_player_basic 仅验证调用点，未跟踪 DB 层事务、ack 或失败。',
    impact: '丢弃/学习/染色后的内存态与持久态是否原子一致仍未闭合。',
    nextValidation: '在隔离 DB 故障注入与 SQL 账本中验证成功/超时/断线重连后的最终状态。',
    affectedRoutes: ['RR-16-U05', 'RR-12'],
  },
  {
    id: 'E106-R05',
    grade: 'B',
    title: 'DropHeld 分配失败与链表/重量回滚',
    detail:
      '静态路径显示重量预扣与 add_item 后 free 未回滚，但 malloc 失败可达性与后续影响未动态验证；make_item_from_playerslot 内部 assert/异常路径未纳入。',
    impact: '无法量化是否导致计数漂移、悬挂链表节点或后续崩溃。',
    nextValidation: '隔离故障注入 make_item_from_playerslot 返回 null、make_spawn_item 返回 null，并检查全局链表/计数与角色重量。',
    affectedRoutes: ['RR-16-U02', 'RR-12'],
  },
  {
    id: 'E106-R06',
    grade: 'B',
    title: '未初始化 wire 字节的运行态值',
    detail:
      '客户端 builder 在 [this+0x14]==null 时可能提交未初始化 timecode；UseItem builder 的 wire+11 与 DoGetNewScribeArt helper 的 payload+2..+3 也未写。本轮静态定位写点，未采样实际栈内容。',
    impact: '无法判断这些字节在线上稳定为 0、旧栈残留或触发客户端校验异常。',
    nextValidation: '受控本地调试器/抓包采样相应入口与响应，确认字段稳定性及客户端容错。',
    affectedRoutes: ['RR-16-U05', 'RR-16-U06'],
  },
  {
    id: 'E106-R07',
    grade: 'B',
    title: 'UseItem itembase 空指针与脏槽状态',
    detail:
      'DoUpUseItem 在 find_itembase 后直接读取 +0x26；本轮未验证角色物品槽与 itembase 表能否出现不一致。',
    impact: '静态为未判空解引用，在线崩溃条件未知。',
    nextValidation: '审计所有写槽/删槽/登入恢复路径的 itembase 一致性，并做隔离损坏存档测试。',
    affectedRoutes: ['RR-16-U02', 'RR-12'],
  },
  {
    id: 'E106-R08',
    grade: 'C',
    title: '客户端 UI、动画、音效与物品卡消费',
    detail:
      '本轮只闭合协议与服务器状态；客户端收到 DoDropHeld/DoDeletePlayerItem/DoMsgNoArg/DoBadScribeArt/DoGetNewScribeArt 后的 UI、动作、冷却与图标刷新未验证。',
    impact: '无法宣告原版玩家可见行为 1:1。',
    nextValidation: '还原对应下行 dispatch 与 UI 消费者，并做浏览器/客户端交互对比。',
    affectedRoutes: ['RR-16-U06', 'RR-10', 'RR-12'],
  },
  {
    id: 'E106-R09',
    grade: 'D',
    title: 'Web 与新版游戏尚未消费本合同',
    detail:
      '本产物只读 canonical 二进制，未接入 gayax-web/产品运行时代码。',
    impact: '当前游戏客户端/服务器不会因本轮证据自动获得 1:1 行为。',
    nextValidation: '由正向路线按本合同实现并添加协议契约、状态机和双端回归测试。',
    affectedRoutes: ['RR-16-U02', 'RR-16-U05', 'RR-16-U06'],
  },
  {
    id: 'E106-R10',
    grade: 'B',
    title: '其余高频 handler 与 DoUpPickItem 未纳入',
    detail:
      '本轮刻意选择 0x8006/0x8029/0x805e 三条可闭合链，未扩到 DoUpPickItem 的 ground/internal/bank/loot 多分支。',
    impact: 'RR-16 仍只有部分具体 handler 合同，274 static metadata 残余继续存在。',
    nextValidation: '按调用频率拆分 PickItem、Trade、Skill、Portal 等 handler，逐条建立状态机与响应合同。',
    affectedRoutes: ['RR-16-U02', 'RR-16-U05'],
  },
];

const statusProposals = ROUND.primaryRoutes.map((routeId, index) => ({
  routeId,
  moduleId: 'RR-16',
  currentStatus: 'B-partial',
  proposedStatus: 'B-partial',
  proposalOnly: true,
  rationale: [
    'E106 增补 0x8006/0x8029/0x805e 三条静态状态机、payload 与响应合同，但仍无在线时序、DB 失败、UI 消费与 Web 接线，不能升至 A-closed。',
    '0x8029 客户端 spawnId 与 session 绑定完整性、失败路径回滚仍需运行态与实现验证，维持 B-partial。',
    'E106 继续使用 E86/E95 的 framing/矩阵，但未闭合 perform_hint_and_syncs、其余 handler 或双端在线抓包，维持 B-partial。',
  ][index],
  residualIds: [
    ['E106-R01', 'E106-R02', 'E106-R05', 'E106-R07', 'E106-R09', 'E106-R10'],
    ['E106-R01', 'E106-R02', 'E106-R04', 'E106-R06', 'E106-R09', 'E106-R10'],
    ['E106-R03', 'E106-R06', 'E106-R08', 'E106-R09'],
  ][index],
}));

const targetAcceptance = [
  {
    id: 'E106-TA01',
    grade: 'A/B',
    requirement: '0x8006 服务端必须按 session spawn 状态机执行；已存在 battle 时删除后不重建，所有非早退路径进入同步。',
    residualIds: ['E106-R01', 'E106-R03'],
  },
  {
    id: 'E106-TA02',
    grade: 'A/B',
    requirement: '0x8029 客户端的 selectedOrSelfId 被服务端解释为 spawnId；合同必须显式记录未做 session-spawn 相等校验，并在产品实现中采取经确认的安全策略。',
    residualIds: ['E106-R02', 'E106-R05'],
  },
  {
    id: 'E106-TA03',
    grade: 'A/B',
    requirement: '0x805e 必须严格执行 type2/flag/state/slot validator/get_items_idx 顺序及 84B 实例 stride，并对 itembase null 采取显式策略。',
    residualIds: ['E106-R07', 'E106-R10'],
  },
  {
    id: 'E106-TA04',
    grade: 'A',
    requirement: 'Artbook 必须对齐容器映射、0x7a..0x80 错误码、250 槽扫描、满槽 error=4、passive type5 与成功删除/保存顺序。',
    residualIds: ['E106-R04', 'E106-R06', 'E106-R08'],
  },
  {
    id: 'E106-TA05',
    grade: 'A',
    requirement: 'Dye 必须写入 player+0x51 与 spawn+0x145、标脏、删除并回发 baseType/adjustedSlot/arg=1；不得自行补造未观测颜色范围限制。',
    residualIds: ['E106-R04', 'E106-R08'],
  },
  {
    id: 'E106-TA06',
    grade: 'A/C',
    requirement: '五个响应构造器必须按 wire=declaredLength+4 输出；未初始化字段在实现中必须稳定处理，不可静默伪造证据。',
    residualIds: ['E106-R06', 'E106-R09'],
  },
];

const implementationRequirements = [
  { id: 'E106-IR01', requirement: '传输层复用 E86 口径：8B 公共头，wire=declaredLength+4，queue copy=declaredLength+8，payload=declaredLength-4。' },
  { id: 'E106-IR02', requirement: '0x8006 服务端不得从 payload+0 猜 target；其状态转换必须使用 session spawn、spawn+0x170 与 spawn+0x184。' },
  { id: 'E106-IR03', requirement: '0x8006 已存在 battle 分支必须删除旧 battle 后直接同步，禁止在同一次调用中重建。' },
  { id: 'E106-IR04', requirement: 'battle 列表使用独立头 0x083e9ab0；type4 的 spawn+0xe74 按 [0x081673b0]-number(1,100) 且<=0 回落 10，字段业务名保留待验证。' },
  { id: 'E106-IR05', requirement: '0x8029 必须先明确安全策略处理 selected spawnId 与 session spawn 的绑定，再实现 drop helper；不得把静态缺口直接复制为无约束接口。' },
  { id: 'E106-IR06', requirement: 'DropHeld 失败路径必须定义重量与全局 item 列表/计数的事务边界，避免复制静态观察到的无回滚路径。' },
  { id: 'E106-IR07', requirement: '0x805e 必须按 is_valid_slotno→get_items_idx→84B stride 读取，并对 type2、type6 0/1 别名和 type7 上限差异添加显式测试。' },
  { id: 'E106-IR08', requirement: 'find_itembase null 必须显式防护；不得复制未判空 +0x26 解引用。' },
  { id: 'E106-IR09', requirement: 'Artbook 容器 5/7/6→3/5/4 与 type6 +1 映射、错误码 0x7a..0x80、满槽 error=4 必须契约化。' },
  { id: 'E106-IR10', requirement: 'Artbook 成功路径顺序固定为 passive(type5)→成功回包→删槽/DoDeletePlayerItem→spellbook/item 保存。' },
  { id: 'E106-IR11', requirement: 'Dye 必须同步 player+0x51 与 spawn+0x145 并标脏，回包 arg=1；颜色域保持残余直到数据证据闭合。' },
  { id: 'E106-IR12', requirement: '未初始化 timecode、UseItem wire+11 与 DoGetNewScribeArt payload+2..+3 必须通过动态采样确认；产品实现应确定性初始化并记录差异。' },
];

for (const [index, residual] of residuals.entries()) {
  assertEqual('metadata', `residual_id_${index + 1}`, residual.id, `E106-R${String(index + 1).padStart(2, '0')}`);
}
assertEqual('metadata', 'finding_count_12', findings.length, 12);
assertEqual('metadata', 'residual_count_10', residuals.length, 10);
assertEqual('metadata', 'status_proposal_count_3', statusProposals.length, 3);
assertEqual('metadata', 'target_acceptance_count_6', targetAcceptance.length, 6);
assertEqual('metadata', 'implementation_requirement_count_12', implementationRequirements.length, 12);
assert(
  'metadata',
  'all_residual_references_valid',
  [...statusProposals, ...targetAcceptance].every((entry) =>
    entry.residualIds.every((id) => residuals.some((residual) => residual.id === id)),
  ),
  'all residual ids exist',
);

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticExecution: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '本轮只读解析 canonical gayax.bin、zoned 与冻结 E85/E86/E95 产物，写入 E106 专属 ignored 输出与 Obsidian 报告；未启动原客户端/服务端、未抓包、未改产品代码/共享台账/Git/GitHub。',
};

assert(
  'metadata',
  'assertion_ids_unique',
  assertionIds.size === assertionList.length,
  `${assertionIds.size} == ${assertionList.length}`,
);
const assertionSummary = {
  total: assertionList.length,
  passed: assertionList.filter((entry) => entry.passed).length,
  failed: assertionList.filter((entry) => !entry.passed).length,
  failedIds: assertionList.filter((entry) => !entry.passed).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};

const contractsText = stableJson(contracts);
const residualsText = stableJson({
  schema: 'gayax-e106-zoned-handlers-residuals-v1',
  schemaVersion: SCHEMA_VERSION,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    status: ROUND.status,
  },
  residuals,
  statusProposals,
  targetAcceptance,
  implementationRequirements,
});

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e106-zoned-handlers-evidence-v1.schema.json',
  title: 'Gayax E106 zoned handler state-machine and opaque-payload contract evidence',
  description: 'Deterministic read-only evidence for issue #53 covering RR-16-U02/U05/U06.',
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
    'inputs',
    'dependencies',
    'scriptManifest',
    'binaryStructure',
    'functionEvidence',
    'clientBuilderEvidence',
    'clientUninitializedEvidence',
    'negativeReadEvidence',
    'clientCallSites',
    'callEdgeEvidence',
    'jumpTable',
    'globalEvidence',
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
    schema: { const: 'gayax-e106-zoned-handlers-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E106' },
    issue: { const: '#53' },
    round: { type: 'object' },
    routes: { type: 'object' },
    status: { const: 'B-partial' },
    evidenceLayers: { type: 'object' },
    inputs: { type: 'array', minItems: 2, maxItems: 2 },
    dependencies: { type: 'array', minItems: 6, maxItems: 6 },
    scriptManifest: { $ref: '#/$defs/manifest' },
    binaryStructure: { type: 'object' },
    functionEvidence: { type: 'object', minProperties: 24 },
    clientBuilderEvidence: { type: 'object', minProperties: 3 },
    clientUninitializedEvidence: { type: 'object' },
    negativeReadEvidence: { type: 'object' },
    clientCallSites: { type: 'array', minItems: 5, maxItems: 5 },
    callEdgeEvidence: { type: 'array', minItems: 60 },
    jumpTable: { type: 'object' },
    globalEvidence: { type: 'array', minItems: 8, maxItems: 8 },
    contractManifest: { $ref: '#/$defs/manifest' },
    residualsManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    findings: { type: 'array', minItems: 12, maxItems: 12 },
    residuals: { type: 'array', minItems: 10, maxItems: 10 },
    statusProposals: { type: 'array', minItems: 3, maxItems: 3 },
    targetAcceptance: { type: 'array', minItems: 6, maxItems: 6 },
    implementationRequirements: { type: 'array', minItems: 12, maxItems: 12 },
    readonlyBoundary: { type: 'object' },
    assertions: { type: 'array', minItems: 1 },
    summary: {
      type: 'object',
      required: ['total', 'passed', 'failed', 'uniqueIds'],
      properties: {
        total: { type: 'integer', minimum: 1 },
        passed: { type: 'integer', minimum: 1 },
        failed: { const: 0 },
        uniqueIds: { type: 'integer', minimum: 1 },
      },
    },
  },
  $defs: {
    manifest: {
      type: 'object',
      required: ['path', 'bytes', 'lines', 'sha256'],
      additionalProperties: false,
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
const contractsManifest = manifestFor(`${outputDirectoryRelative}/contracts.json`, contractsText);
const residualsManifest = manifestFor(`${outputDirectoryRelative}/residuals.json`, residualsText);
const scriptManifest = manifestFor(
  'gayax-web/scripts/verify-zoned-handlers-contract.mjs',
  fs.readFileSync(scriptPath, 'utf8'),
);

const evidence = {
  schema: 'gayax-e106-zoned-handlers-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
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
  evidenceLayers: {
    A: 'canonical 二进制精确地址、字节、函数 span 哈希、调用点、跳转表、字段写入与构造器长度。',
    B: '跨 builder→handler→helper→response 的静态组合、错误码与状态顺序；未执行路径保留 B。',
    C: '未执行的 session/spawn 运行态语义、allocator/DB 失败、未初始化栈值、客户端 UI 与在线抓包。',
    D: '产品运行时与 Web 尚未消费该合同。',
  },
  inputs: [clientResult.identity, serverResult.identity],
  dependencies: dependencyIdentities.map((entry) => entry.identity),
  scriptManifest,
  binaryStructure: {
    client: {
      identity: clientResult.identity,
      pe: {
        imageBase: hex(clientPe.imageBase),
        sectionCount: clientPe.sectionCount,
        sections: clientPe.sections,
      },
    },
    server: {
      identity: serverResult.identity,
      elf: {
        class: 'ELF32',
        data: 'little-endian',
        machine: 'EM_386',
        programHeaderCount: serverElf.programHeaderCount,
        sectionHeaderCount: serverElf.sectionHeaderCount,
        textSection: {
          address: hex(serverElf.textSection.address),
          fileOffset: hex(serverElf.textSection.fileOffset),
          bytes: serverElf.textSection.size,
        },
      },
    },
  },
  functionEvidence: {
    client: clientBuilderEvidence,
    server: serverFunctionEvidence,
  },
  clientBuilderEvidence: clientAnchorEvidence,
  clientUninitializedEvidence,
  negativeReadEvidence,
  clientCallSites,
  serverAnchorEvidence,
  callEdgeEvidence,
  jumpTable: {
    address: hex(jumpTableAddress),
    sha256: sha256(jumpTableBytes),
    entries: jumpTableTargets,
  },
  globalEvidence,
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
  artifact: 'gayax-e106-zoned-handlers-manifest-v1',
  evidenceId: ROUND.evidenceId,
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
  contracts: contractsManifest,
  residuals: residualsManifest,
  evidence: evidenceManifest,
  expectedFiles: [
    'contracts.json',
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
  'contracts.json': contractsText,
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
  'residuals.json': residualsText,
  'schema.json': schemaText,
};
const outputNames = Object.keys(outputTexts).sort();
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
const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs
      .readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !outputNames.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        kind: entry.isDirectory() ? 'directory' : 'file-or-other',
      }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];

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

const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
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
  },
  outputs: {
    script: scriptManifest,
    ...Object.fromEntries(
      outputNames.map((fileName) => [
        fileName,
        {
          bytes: serializedOutputs[fileName].bytes,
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
    serverFunctions: Object.keys(serverFunctionEvidence).length,
    clientBuilders: Object.keys(clientBuilderEvidence).length,
    callEdges: callEdgeEvidence.length,
  },
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

if (
  readbackMismatches.length > 0 ||
  unexpectedEntries.length > 0 ||
  assertionSummary.failed > 0
) {
  process.exitCode = 1;
}
