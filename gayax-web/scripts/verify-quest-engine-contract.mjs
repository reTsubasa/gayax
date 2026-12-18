#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-quest-engine-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e114-quest-engine';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const writeMode = process.argv.includes('--write');
const serverRoot = process.env.GAYAX_E114_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E114_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E114_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E114_CLIENT_BIN)
  : path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
const zonedPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned');
const gamedPath = path.join(serverRoot, 'game', 'newworld', 'zoned', 'gamed');
const accountdPath = path.join(serverRoot, 'accountd', 'account', 'zoned', 'accountd');
const zonedDataRoot = path.dirname(zonedPath);

const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 62,
  evidenceId: 'E114',
  issue: '#61',
  routes: Object.freeze({
    primary: Object.freeze(['RR-14-U06']),
    related: Object.freeze(['RR-14', 'RR-16']),
  }),
  status: 'B-partial',
});

const SCHEMA_ID = 'gayax-e114-quest-engine-evidence-v1';
const SCHEMA_DOCUMENT_ID = 'https://gayax.local/schemas/reverse-e114-quest-engine-evidence-v1.schema.json';
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'quest-engine-contract.json',
  'input-reward-contract.json',
  'protocol-chain-contract.json',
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
const assertionIds = new Map();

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

function parseHex(value) {
  return Number.parseInt(value, 16);
}

function normalizeHex(value) {
  return value.toLowerCase().replace(/\s+/gu, '');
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

function assert(category, id, condition, detail) {
  const passed = Boolean(condition);
  const existing = assertionIds.get(id);
  if (existing) {
    if (existing.passed === passed && existing.detail === detail) return;
    throw new Error(`Duplicate assertion id ${id}: ${existing.category}/${existing.detail} vs ${category}/${detail}`);
  }
  const entry = { category, id, passed, detail };
  assertionIds.set(id, entry);
  assertions.push(entry);
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function assertEqual(category, id, actual, expected) {
  assert(category, id, actual === expected, `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`);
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
        relativeAddress < candidate.virtualAddress + Math.max(candidate.virtualSize, candidate.rawSize),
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

  function readCString(address) {
    const offset = virtualToFileOffset(address);
    assert('pe', `client_string_${hex(address)}`, offset >= 0, `${hex(address)} readable`);
    const terminator = buffer.indexOf(0, offset);
    assert('pe', `client_string_terminated_${hex(address)}`, terminator >= 0, `${hex(address)} terminated`);
    return buffer.subarray(offset, terminator).toString('latin1');
  }

  function scanCalls(target, startAddress = imageBase + textSection.virtualAddress, endAddress = startAddress + textSection.rawSize) {
    const matches = [];
    const startOffset = textSection.rawOffset + (startAddress - (imageBase + textSection.virtualAddress));
    const endOffset = textSection.rawOffset + (endAddress - (imageBase + textSection.virtualAddress));
    for (let offset = startOffset; offset + 5 <= endOffset; offset += 1) {
      if (buffer[offset] !== 0xe8) continue;
      const address = imageBase + textSection.virtualAddress + (offset - textSection.rawOffset);
      const destination = (address + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
      if (destination === target) matches.push(address);
    }
    return matches;
  }

  function directCallTargetAt(site, maxDistance = 64) {
    for (let cursor = 0; cursor <= maxDistance; cursor += 1) {
      const instruction = readVirtual(site + cursor, 5, `call_scan_${site.toString(16)}_${cursor}`);
      if (instruction[0] === 0xe8) {
        return (site + cursor + 5 + instruction.readInt32LE(1)) >>> 0;
      }
    }
    return -1;
  }

  return { buffer, imageBase, sections, textSection, readVirtual, readCString, scanCalls, directCallTargetAt };
}

function parseElf(buffer, id) {
  assert('elf', `${id}_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF');
  assertEqual('elf', `${id}_class32`, buffer.readUInt8(4), 1);
  assertEqual('elf', `${id}_little_endian`, buffer.readUInt8(5), 1);
  assertEqual('elf', `${id}_machine_i386`, buffer.readUInt16LE(18), 3);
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
  const symbolTable = sections.find((section) => section.name === '.symtab');
  assert('elf', `${id}_text_present`, Boolean(textSection), '.text');
  assert('elf', `${id}_symtab_present`, Boolean(symbolTable), '.symtab');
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
    const type = info & 0x0f;
    if ((type === 1 || type === 2) && name) {
      symbols.push({
        name,
        address: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        binding: info >> 4,
        type,
        sectionIndex: buffer.readUInt16LE(offset + 14),
      });
    }
  }

  function virtualToFileOffset(address) {
    const segment = segments.find(
      (candidate) =>
        address >= candidate.virtualAddress && address < candidate.virtualAddress + candidate.fileSize,
    );
    return segment ? segment.fileOffset + address - segment.virtualAddress : -1;
  }

  function readVirtual(address, size, label = hex(address)) {
    const offset = virtualToFileOffset(address);
    assert(
      'elf',
      `${id}_virtual_${label}_${size}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    return buffer.subarray(offset, offset + size);
  }

  function readCString(address) {
    const offset = virtualToFileOffset(address);
    assert('elf', `${id}_cstring_${hex(address)}`, offset >= 0, `${hex(address)} readable`);
    const terminator = buffer.indexOf(0, offset);
    assert('elf', `${id}_cstring_terminated_${hex(address)}`, terminator >= 0, `${hex(address)} terminated`);
    return buffer.subarray(offset, terminator).toString('latin1');
  }

  function symbolsNamed(name) {
    return symbols.filter((symbol) => symbol.name === name);
  }

  function symbolExact(name, address = null) {
    const matches = address === null
      ? symbolsNamed(name)
      : symbolsNamed(name).filter((symbol) => symbol.address === address);
    assert('symbol', `${id}_symbol_${name}_${address === null ? 'any' : address.toString(16)}_unique`, matches.length === 1, `matches=${matches.length}`);
    return matches[0];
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

  function scanCallsWithin(address, size, target) {
    const matches = [];
    const startOffset = virtualToFileOffset(address);
    for (let offset = startOffset; offset + 5 <= startOffset + size; offset += 1) {
      if (buffer[offset] !== 0xe8) continue;
      const site = address + (offset - startOffset);
      const destination = (site + 5 + buffer.readInt32LE(offset + 1)) >>> 0;
      if (destination === target) matches.push(site);
    }
    return matches;
  }

  function callTargetAt(site) {
    const bytes = readVirtual(site, 5, `call_${site.toString(16)}`);
    assertEqual('call', `${id}_call_opcode_${hex(site)}`, bytes[0], 0xe8);
    return (site + 5 + bytes.readInt32LE(1)) >>> 0;
  }

  return {
    buffer,
    segments,
    sections,
    textSection,
    symbols,
    readVirtual,
    readCString,
    symbolsNamed,
    symbolExact,
    scanCalls,
    scanCallsWithin,
    callTargetAt,
  };
}

const inputSpecs = [
  {
    id: 'client_bin',
    role: 'client-binary',
    absolutePath: clientPath,
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  {
    id: 'zoned_bin',
    role: 'server-binary',
    absolutePath: zonedPath,
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'gamed_bin',
    role: 'server-binary',
    absolutePath: gamedPath,
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'accountd_bin',
    role: 'server-binary',
    absolutePath: accountdPath,
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'e85_opcode_registry',
    role: 'frozen-dependency',
    absolutePath: path.join(projectRoot, 'gayax-web', 'output', 'reverse-e85-protocol', 'opcode-registry.json'),
    logicalPath: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
    bytes: 150_222,
    sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
  },
  {
    id: 'e95_downlink_registry',
    role: 'frozen-dependency',
    absolutePath: path.join(projectRoot, 'gayax-web', 'output', 'reverse-e95-protocol-downlink', 'downlink-registry.json'),
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    bytes: 1_433_288,
    sha256: '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  },
  {
    id: 'e95_handler_matrix',
    role: 'frozen-dependency',
    absolutePath: path.join(projectRoot, 'gayax-web', 'output', 'reverse-e95-protocol-downlink', 'handler-matrix.json'),
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/handler-matrix.json',
    bytes: 1_813_556,
    sha256: '8843bb0f563b56052c60c71f51d04261b59642870276c0bd81876de090196bd5',
  },
  {
    id: 'e95_evidence',
    role: 'frozen-dependency',
    absolutePath: path.join(projectRoot, 'gayax-web', 'output', 'reverse-e95-protocol-downlink', 'evidence.json'),
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/evidence.json',
    bytes: 1_513_324,
    sha256: '58247ee19b28909615a796ed1a6b7408c63cd3979be76fa4be6f9059aefa2ec2',
  },
  {
    id: 'e95_mainchain_contracts',
    role: 'frozen-dependency',
    absolutePath: path.join(projectRoot, 'gayax-web', 'output', 'reverse-e95-protocol-downlink', 'mainchain-contracts.json'),
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/mainchain-contracts.json',
    bytes: 75_140,
    sha256: '79acc79aa86b8c642ff89fe1bc4331de2d182bf7997aa8db8310fdb8e0a70f23',
  },
  {
    id: 'chardev_sql',
    role: 'database-schema',
    absolutePath: path.join(projectRoot, 'gayax-web', 'imports', 'gayax-server', 'mysql', 'CharDev', 'CharDev.sql'),
    logicalPath: 'gayax-web/imports/gayax-server/mysql/CharDev/CharDev.sql',
    bytes: 73_761,
    sha256: '2f8dfb4dd0c5a23b019288c0dabeda9a252ebe338b4bfd2ea6727a6945962776',
  },
  {
    id: 'qst_100',
    role: 'quest-source-sample',
    absolutePath: path.join(zonedDataRoot, 'qst_files', '100.providing_stone_head.qst'),
    logicalPath: 'server/home/game/newworld/zoned/qst_files/100.providing_stone_head.qst',
    bytes: 1_618,
    sha256: '1f04c2fb6ebfad419abfa33f3345c26af694e36b18354404b9499d77692c5bc7',
  },
  {
    id: 'qst_124',
    role: 'quest-source-sample',
    absolutePath: path.join(zonedDataRoot, 'qst_files', '124.ita_errand.qst'),
    logicalPath: 'server/home/game/newworld/zoned/qst_files/124.ita_errand.qst',
    bytes: 2_150,
    sha256: '9c50862665e4df87c439d60f40568348f6656acc56b55b2ea9b385b4ae7e845a',
  },
  {
    id: 'qst_125',
    role: 'quest-source-sample',
    absolutePath: path.join(zonedDataRoot, 'qst_files', '125.mito_training.qst'),
    logicalPath: 'server/home/game/newworld/zoned/qst_files/125.mito_training.qst',
    bytes: 1_887,
    sha256: '4933165c948efc2c4e89c98237fdfbcf582a9aec57d51d6f3e91230a80ccb874',
  },
  {
    id: 'qst_manual',
    role: 'quest-tool-documentation',
    absolutePath: path.join(zonedDataRoot, 'qst_files', 'qsttool_manual.txt'),
    logicalPath: 'server/home/game/newworld/zoned/qst_files/qsttool_manual.txt',
    bytes: 7_521,
    sha256: 'd36f84d0738a8db940f165188d55b938840a2219018e45605c7d78978b15c3bb',
  },
  {
    id: 'compilequest_make',
    role: 'quest-tool-build-file',
    absolutePath: path.join(zonedDataRoot, 'compilequest.make'),
    logicalPath: 'server/home/game/newworld/zoned/compilequest.make',
    bytes: 95,
    sha256: '33e12cfea42ca91d3095f1445bfa98096ae651c0118747bf8d788e08d9a0337c',
  },
  {
    id: 'string_quest',
    role: 'quest-text-table',
    absolutePath: path.join(zonedDataRoot, 'string_quest.txt'),
    logicalPath: 'server/home/game/newworld/zoned/string_quest.txt',
    bytes: 7_669,
    sha256: '6009dbcd908195e6663c79a58cf3fbb3cd83cfc8183006b8d118411d800c7fb5',
  },
];

const loadedInputs = Object.fromEntries(inputSpecs.map((spec) => [spec.id, loadInput(spec)]));
const inputArtifacts = Object.fromEntries(
  inputSpecs.map((spec) => [spec.id, loadedInputs[spec.id].meta]),
);
const e85Registry = JSON.parse(loadedInputs.e85_opcode_registry.bytes.toString('utf8'));
const e95DownlinkRegistry = JSON.parse(loadedInputs.e95_downlink_registry.bytes.toString('utf8'));
const e95HandlerMatrix = JSON.parse(loadedInputs.e95_handler_matrix.bytes.toString('utf8'));
const e95Evidence = JSON.parse(loadedInputs.e95_evidence.bytes.toString('utf8'));
const e95MainchainContracts = JSON.parse(loadedInputs.e95_mainchain_contracts.bytes.toString('utf8'));
const charDevSqlText = loadedInputs.chardev_sql.bytes.toString('utf8');

assertEqual('dependency', 'e85_registry_schema', e85Registry.schema, 'gayax-e85-opcode-registry-v1');
assertEqual('dependency', 'e85_registry_round', e85Registry.round, 33);
assertEqual('dependency', 'e95_downlink_schema_version', e95DownlinkRegistry.schemaVersion, 1);
assertEqual('dependency', 'e95_handler_matrix_schema_version', e95HandlerMatrix.schemaVersion, 1);
assertEqual('dependency', 'e95_evidence_schema_version', e95Evidence.schemaVersion, 1);
assertEqual('dependency', 'e95_mainchain_schema_version', e95MainchainContracts.schemaVersion, 1);
assertEqual('dependency', 'e95_evidence_constructor_count', e95DownlinkRegistry.constructors.length, 423);
assertEqual('dependency', 'e95_evidence_handler_count', e95HandlerMatrix.handlers.length, 294);
assertEqual('dependency', 'e95_evidence_selected_count', e95MainchainContracts.selectedCount, 73);
assertEqual('dependency', 'e95_evidence_downlink_sha', e95Evidence.outputs.downlinkRegistry.sha256, inputArtifacts.e95_downlink_registry.sha256);
assertEqual('dependency', 'e95_evidence_handler_sha', e95Evidence.outputs.handlerMatrix.sha256, inputArtifacts.e95_handler_matrix.sha256);
assertEqual('dependency', 'e95_evidence_mainchain_sha', e95Evidence.outputs.mainchainContracts.sha256, inputArtifacts.e95_mainchain_contracts.sha256);

const client = parsePe(loadedInputs.client_bin.bytes);
const zoned = parseElf(loadedInputs.zoned_bin.bytes, 'zoned');
const gamed = parseElf(loadedInputs.gamed_bin.bytes, 'gamed');
const accountd = parseElf(loadedInputs.accountd_bin.bytes, 'accountd');

const functionSpecs = [
  { name: 'count_newquest_table', address: 0x08058f44, size: 254, sha256: 'b951009ad0d30eed2a4c029ef8b4f0207ee6aaf75472197740aa0971929f2ae7' },
  { name: 'read_newquest_table', address: 0x08059044, size: 1161, sha256: 'c034b8f3accbd53203ebebe31d9d60e887691d7d7680f6305d1768e62fa8c032' },
  { name: 'count_newqueststep_table', address: 0x080594d0, size: 254, sha256: '3c7a67bc8968f1f3ef8094e3dfefd1c52ca4a3e93beeb19e0d3d8ba4b41278dd' },
  { name: 'read_newqueststep_table', address: 0x080595d0, size: 1541, sha256: 'eb45158fad2321fda33bd2a061eb0ef5b9310e1cda68fc678ff67e581fb3e6b4' },
  { name: 'load_string_quest_title', address: 0x080581e8, size: 235, sha256: '3cfb1695b6ac2200e22af98bf590337b302cd6c9590f62aed3931b07301b348a' },
  { name: 'load_string_quest_desc', address: 0x080582d4, size: 235, sha256: '1cdfc85c10ba80cd9754db61b2ced375efcff17aa257b25ce6ef672cd59df66b' },
  { name: 'load_string_queststep_desc', address: 0x080583c0, size: 235, sha256: '40542073e89f8342f2dc7a6e3c0e53931e599bfcf8ade68bdee94e240357f023' },
  { name: 'load_string_queststep_question', address: 0x080584ac, size: 235, sha256: '85478a17ae2d855003ad8e048b9e97c502fc2fc841a788d12102f866bbb5a6ad' },
  { name: 'load_string_queststep_answer', address: 0x08058598, size: 235, sha256: '3d7cd2356e3e9c10be9fa580f23f69628b1479aa0c84735d6e9e579b17a9c64f' },
  { name: 'is_quest_instant', address: 0x080b185c, size: 35, sha256: 'f0d62d44135ba4c446c3a167ed9db2af5835cd4fb152d7130b32a894f07c0e8a' },
  { name: 'is_quest_completed', address: 0x080b1c50, size: 146, sha256: '39ec5f4b0fc4b5207467da8d8bc8a8f704edd7279ffca525e82fcd62b46a0c13' },
  { name: 'check_quest_runningidx', address: 0x080b1ce4, size: 91, sha256: '8bbffd373aec23881c51360965964c0bbb2540a38f48645aaa49761f1a0ee4d7' },
  { name: 'clear_running_quest', address: 0x080b1d40, size: 334, sha256: '9c4c5c7ac8ac37da4da73f291a85d9a77481c756a6ad3e17a92124f8a5039cf3' },
  { name: 'clr_player_runningquest', address: 0x080b1908, size: 54, sha256: '583ccdb4df0ff3be9991102753b6f2197f66e1b1ee7f32a4e12f9d30f77a6004' },
  { name: 'set_player_runningquest_nextstep', address: 0x080b1940, size: 54, sha256: '0deb7fa5aa81e643bfbb46c33190439da5bee4ea5fd6db869cebc28981fe76db' },
  { name: 'read_player_quest', address: 0x0807c1a0, size: 656, sha256: '0a5b6e8886ce2b17ea53052394f7fce9ee6195d0cb0dd800979296cc459945e6' },
  { name: 'save_player_quest', address: 0x08081ff0, size: 931, sha256: '385ad8fd3bb42020e8b457526186fb9537d9e64434471ea9d35b2f7e297d18ba' },
  { name: 'check_stepinput_runningquest', address: 0x080b1754, size: 263, sha256: 'd3585d7aa6217e3e0e24c20da4f8183ce06c3bff5a2cb7699d399d106e9f8c3c' },
  { name: 'is_matched_stepinput', address: 0x080b14d4, size: 639, sha256: '28d416e66de1ceab551ece7406db4e43db9b2abb4bfde1a28ae056521e8abbc3' },
  { name: 'process_stepinput_runningquest', address: 0x080b1ef4, size: 760, sha256: 'fbf89e5bed7de52c25c722a853835ae9385aa9cd541159705997826f616955e7' },
  { name: 'handle_queststep_input', address: 0x080b22cc, size: 108, sha256: '6976a3433922a7dee5c9fb31eb3361925f35a9951772bbd007df83d2c57b4c8b' },
  { name: 'handle_queststep_output', address: 0x080b2338, size: 34, sha256: 'bee5b1206c44624cc976c8e83b16166523eaecf583af7b564573eae41460e3fb' },
  { name: 'handle_queststep_reward', address: 0x080b24d0, size: 180, sha256: 'd72b0b2539957d6f2bbd63b86dd512488855b984d17f329f9397d2a7813840c7' },
  { name: 'give_player_quest_rewarditem', address: 0x080b235c, size: 371, sha256: '4362f1029f576abd405affcde8e5773001db8e8bf2736d700a9c0925371ea81b' },
  { name: 'do_skipped_stepinput', address: 0x080b21ec, size: 147, sha256: '3359dc0e2f2763c27bbb3d7416642a54e446c4be55e792126388ce2d6b5198b5' },
  { name: 'tick_update', address: 0x08062868, size: 1350, sha256: '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701' },
  { name: 'process_auto_register_quest', address: 0x080b3a84, size: 318, sha256: '4d1c2cd936597f6cedd7ff0f7c8517c38518d696cb22d01b442490fc03e9bff5' },
  { name: 'check_quest_execute_condition_for_player', address: 0x080b2f28, size: 195, sha256: '2c27d46d2626e258cef7640155a767bc2725830018f6486dbaa41f3a78bac276' },
  { name: 'is_valid_input_item', address: 0x080b141c, size: 183, sha256: 'd524e8065d4602b989dd5e2f711a3cddd0a10d5f8f8df3e3675b45d0de96634c' },
  { name: 'quest_input_item_money', address: 0x080b3c60, size: 299, sha256: '6c5db55a218180fcf8b277f944d122c281a7403dca5eb062ed584771e265251e' },
  { name: 'quest_input_killnpc', address: 0x080b3d8c, size: 367, sha256: '8558fc6241617f459fdf198eef213bbfece57eb7765f375663479609037f2a02' },
  { name: 'quest_input_gotommm', address: 0x080b3efc, size: 621, sha256: 'df5c46b89f0b00e9ca308cdace2d38d9771afdf8dc974b575683cd5466dbc25f' },
  { name: 'register_quest_mmm_idx', address: 0x080b1978, size: 728, sha256: 'fbd3abec4242e9102c77a7c7659dc3191ac6c5c47d72dc4c4d13ce7d56432212' },
  { name: 'process_UpEnterZone', address: 0x0806b7d4, size: 3256, sha256: '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55' },
  { name: 'player_level_up', address: 0x08085f04, size: 837, sha256: '8789cc8ee4003a944a245edf3d279425c1a971dd540e82aca75da67d60a86bf7' },
  { name: 'spawn_killed_spawn', address: 0x080bc22c, size: 1146, sha256: '76250e3c7300c26287ef6692066465183fdd98430de08cd0bf776fedc266957c' },
  { name: 'perform_localspawn', address: 0x08092c04, size: 710, sha256: 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76' },
  { name: 'DoUpGiveItem', address: 0x080ef9bc, size: 536, sha256: 'af1ea0494403cbb8fa75544df25a8af76589bd18d938c7fc09e942e437ae6468' },
  { name: 'send_providequest_list', address: 0x080b3048, size: 721, sha256: 'ec1ee53c9232da7a0346cd39faa917ac9ff7533a4a2b471b59d1172218149a5f' },
  { name: 'begin_quest_provider', address: 0x080b34b8, size: 201, sha256: '71610129ae26a442385776fdd65a9f22a46ceabd879a207c0203f7b94be1f69c' },
  { name: 'DoUpCloseProvideQuest', address: 0x080b3584, size: 174, sha256: '5bfa33f15acdf56c93651240188493421cc45122bf2c0b334e2e069f5ee7439c' },
  { name: 'terminate_providequest', address: 0x080b420c, size: 190, sha256: '68c7081c4133786d58f3b277f9dbb35efc33bfc6442cc0285a036f3476135a16' },
  { name: 'DoUpQuestCmd', address: 0x080b4178, size: 148, sha256: 'f8c315767de96c952822b85eb4471b83d244c2119fb7d722ffea6b4ae9738787' },
  { name: 'DoUpStopQuestStep', address: 0x080b416c, size: 10, sha256: '0038b94c99dd44c2965ab09e663968ad5659c79903d0567f152e6f77990d3995' },
  { name: 'DoUpRequestProvideQuestList', address: 0x080b3634, size: 114, sha256: '0de321874fefd8763cba18a24bd8c226d49ceb77407ae66479ad23d830ab5830' },
  { name: 'DoUpRequestProvideQuestDetail', address: 0x080b36a8, size: 182, sha256: '2eec82b5334c4c95b6613fa53ebb3613bc57e8558df59bb9da48eeb17a7fa219' },
  { name: 'DoUpRegisterProvideQuest', address: 0x080b3760, size: 179, sha256: '5158bb148c45b6d0133ca9d9ad4e0a7402b36bf3c159f08be5412f5ad540f16a' },
  { name: 'DoUpQuestStepAnswer', address: 0x080b3bc4, size: 156, sha256: '7091bc4f4ce171c74dffe29c69f2b628c5eb26b143df75e9d0210453dcd0bbdb' },
];

function verifyFunction(elf, spec) {
  const symbol = elf.symbolExact(spec.name, spec.address);
  assertEqual('function', `function_size_${spec.name}`, symbol.size, spec.size);
  const span = elf.readVirtual(spec.address, spec.size, `function_${spec.name}`);
  const digest = sha256(span);
  assertEqual('function', `function_sha256_${spec.name}`, digest, spec.sha256);
  return {
    name: spec.name,
    address: hex(spec.address),
    size: spec.size,
    sha256: digest,
    entryFirst16Hex: span.subarray(0, 16).toString('hex'),
    span,
    symbol,
  };
}

const functions = Object.fromEntries(
  functionSpecs.map((spec) => [spec.name, verifyFunction(zoned, spec)]),
);

function verifyOtherDispatch(elf, id, spec) {
  const symbol = elf.symbolExact(spec.name, spec.address);
  assertEqual('function', `${id}_dispatch_size`, symbol.size, spec.size);
  const span = elf.readVirtual(spec.address, spec.size, `${id}_dispatch`);
  assertEqual('function', `${id}_dispatch_sha256`, sha256(span), spec.sha256);
  return {
    name: spec.name,
    address: hex(spec.address),
    size: spec.size,
    sha256: spec.sha256,
    entryFirst16Hex: span.subarray(0, 16).toString('hex'),
  };
}

const dispatchFunctions = {
  zoned: verifyOtherDispatch(zoned, 'zoned', {
    name: 'interpret_single',
    address: 0x08068820,
    size: 9544,
    sha256: '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198',
  }),
  gamed: verifyOtherDispatch(gamed, 'gamed', {
    name: 'interpret_single',
    address: 0x0804fcec,
    size: 2736,
    sha256: '3445df6e72fb00ed8a66ccabec90ebaffef6bc73c3d279821627e95003415df6',
  }),
  accountd: verifyOtherDispatch(accountd, 'accountd', {
    name: 'interpret_single',
    address: 0x0804baa8,
    size: 264,
    sha256: '300de6c68c6b4b87bb13af86d5b7feb58e8fac691071fb66c974c571ee59c608',
  }),
};

function functionHex(name) {
  return functions[name].span.toString('hex');
}

function verifyCallSite(elf, id, site, target) {
  assertEqual('call', `${id}_site_${hex(site)}_target`, elf.callTargetAt(site), target);
}

function verifyOrderedCallSites(elf, id, spec, expectedSites) {
  for (const entry of expectedSites) {
    verifyCallSite(elf, `${id}_${entry.target}`, entry.site, parseHex(functions[entry.target].address));
  }
  const found = [];
  for (const site of expectedSites) {
    found.push(elf.scanCallsWithin(spec.address, spec.size, parseHex(functions[site.target].address)));
  }
  return found.flat().sort((left, right) => left - right);
}

const tableVirtual = 0x083e9828;
const tableCountVirtual = 0x083e9964;
const tableStepVirtual = 0x083e9a6c;
const tableStepCountVirtual = 0x083e97f0;

function cStringAddressBytes(address) {
  const value = Buffer.alloc(4);
  value.writeUInt32LE(address);
  return value.toString('hex');
}

const sqlAddresses = {
  newQuestCount: 0x081435a4,
  newQuestSelect: 0x081435e0,
  newQuestStepCount: 0x08143720,
  newQuestStepSelect: 0x08143760,
  questRead: 0x08148800,
  questInsert: 0x08148940,
  questUpdatePrefix: 0x0814ad20,
  questUpdateSecond: 0x0814ad48,
  questHex: 0x0814aa26,
  questStepAssign: 0x0814ad5b,
  questWhere: 0x08149780,
  fallbackTitle: 0x08142edc,
  fallbackDesc: 0x08142ef3,
  fallbackStepDesc: 0x08142f09,
  fallbackQuestion: 0x08142f23,
  fallbackAnswer: 0x08142f41,
};

const sqlStrings = {
  newQuestCount: zoned.readCString(sqlAddresses.newQuestCount),
  newQuestSelect: zoned.readCString(sqlAddresses.newQuestSelect),
  newQuestStepCount: zoned.readCString(sqlAddresses.newQuestStepCount),
  newQuestStepSelect: zoned.readCString(sqlAddresses.newQuestStepSelect),
  questRead: zoned.readCString(sqlAddresses.questRead),
  questInsert: zoned.readCString(sqlAddresses.questInsert),
  questUpdatePrefix: zoned.readCString(sqlAddresses.questUpdatePrefix),
  questUpdateSecond: zoned.readCString(sqlAddresses.questUpdateSecond),
  questHex: zoned.readCString(sqlAddresses.questHex),
  questStepAssign: zoned.readCString(sqlAddresses.questStepAssign),
  questWhere: zoned.readCString(sqlAddresses.questWhere),
  fallbackTitle: zoned.readCString(sqlAddresses.fallbackTitle),
  fallbackDesc: zoned.readCString(sqlAddresses.fallbackDesc),
  fallbackStepDesc: zoned.readCString(sqlAddresses.fallbackStepDesc),
  fallbackQuestion: zoned.readCString(sqlAddresses.fallbackQuestion),
  fallbackAnswer: zoned.readCString(sqlAddresses.fallbackAnswer),
};

assertEqual('quest-table', 'newquest_count_sql', sqlStrings.newQuestCount, 'select count(*) from NewQuest');
assertEqual('quest-table', 'newqueststep_count_sql', sqlStrings.newQuestStepCount, 'select count(*) from NewQuestStep');
assert('quest-table', 'newquest_select_shape', sqlStrings.newQuestSelect.startsWith('select QuestID, ProvideType+0, ProvideArg1, ProvideArg2,') && sqlStrings.newQuestSelect.includes('from NewQuest order by QuestID limit %d'), sqlStrings.newQuestSelect);
assert('quest-table', 'newqueststep_select_shape', sqlStrings.newQuestStepSelect.startsWith('select QuestStepID, QuestID, QuesterID, InputType+0,') && sqlStrings.newQuestStepSelect.includes('from NewQuestStep order by QuestStepID limit %d'), sqlStrings.newQuestStepSelect);
assertEqual('quest-table', 'fallback_title_string', sqlStrings.fallbackTitle, 'str_quest_title(id=%d)');
assertEqual('quest-table', 'fallback_desc_string', sqlStrings.fallbackDesc, 'str_quest_desc(id=%d)');
assertEqual('quest-table', 'fallback_stepdesc_string', sqlStrings.fallbackStepDesc, 'str_queststep_desc(id=%d)');
assertEqual('quest-table', 'fallback_question_string', sqlStrings.fallbackQuestion, 'str_queststep_question(id=%d)');
assertEqual('quest-table', 'fallback_answer_string', sqlStrings.fallbackAnswer, 'str_queststep_answer(id=%d)');
assertEqual('quest-table', 'quest_read_sql_prefix', sqlStrings.questRead.startsWith('select CompleteQuest1, CompleteQuest2, QuestStepID01'), true);
assertEqual('quest-table', 'quest_insert_sql_prefix', sqlStrings.questInsert, 'insert into ICharQuest set CharID=%lu, ServerID=%u');
assertEqual('quest-table', 'quest_update_prefix_sql', sqlStrings.questUpdatePrefix, 'update ICharQuest set CompleteQuest1=0x');
assertEqual('quest-table', 'quest_update_second_sql', sqlStrings.questUpdateSecond, ',CompleteQuest2=0x');
assertEqual('quest-table', 'quest_hex_format', sqlStrings.questHex, '%.2x');
assertEqual('quest-table', 'quest_step_assign_format', sqlStrings.questStepAssign, ',QuestStepID%.2d=%lu');
assertEqual('quest-table', 'quest_update_where', sqlStrings.questWhere, ' where CharID=%lu and ServerID=%u');

function parseSqlColumns(selectSql, tableName) {
  const start = selectSql.indexOf('select ') + 'select '.length;
  const end = selectSql.indexOf(` from ${tableName}`);
  return selectSql
    .slice(start, end)
    .split(',')
    .map((entry) => entry.trim().split(/\s+/u)[0].replace(/\+0$/u, ''));
}

const newQuestColumns = parseSqlColumns(sqlStrings.newQuestSelect, 'NewQuest');
const newQuestStepColumns = parseSqlColumns(sqlStrings.newQuestStepSelect, 'NewQuestStep');
assertEqual('quest-table', 'newquest_column_count', newQuestColumns.length, 17);
assertEqual('quest-table', 'newqueststep_column_count', newQuestStepColumns.length, 24);

const newQuestFields = [
  ['QuestID', 'id', 0x00, 4, 0x0805918c],
  ['ProvideType', 'provideType', 0x04, 1, 0x080591ba],
  ['ProvideArg1', 'provideArg1', 0x08, 4, 0x080591e9],
  ['ProvideArg2', 'provideArg2', 0x0c, 4, 0x08059218],
  ['ExeCndCharLevelMin', 'minLevel', 0x10, 1, 0x08059247],
  ['ExeCndCharLevelMax', 'maxLevel', 0x11, 1, 0x08059276],
  ['ExeCndRace', 'raceMask', 0x12, 1, 0x080592bb],
  ['ExeCndClass', 'classMask', 0x13, 1, 0x08059300],
  ['ExeCndPreQuestID', 'preQuestId', 0x14, 4, 0x0805932f],
  ['StartQuestStepID', 'startQuestStepId', 0x18, 4, 0x0805935e],
  ['Title', 'titleTextId', 0x1c, 4, 0x0805938d],
  ['Description1', 'desc1TextId', 0x20, 4, 0x080593bc],
  ['Description2', 'desc2TextId', 0x24, 4, 0x080593eb],
  ['RewardItem1', 'rewardItem1', 0x28, 4, 0x0805941a],
  ['RewardItem2', 'rewardItem2', 0x2c, 4, 0x08059449],
  ['RewardExp', 'rewardExp', 0x30, 4, 0x08059478],
  ['RewardMoney', 'rewardMoney', 0x34, 4, 0x080594a7],
].map(([column, name, offset, size, site]) => ({
  column,
  name,
  offset,
  size,
  loadSite: hex(site),
}));

const newQuestStepFields = [
  ['QuestStepID', 'stepId', 0x00, 4, 0x0805971c],
  ['QuestID', 'questId', 0x04, 4, 0x0805974e],
  ['QuesterID', 'questerId', 0x08, 4, 0x08059781],
  ['InputType', 'inputType', 0x24, 1, 0x080597b4],
  ['Question', 'questionTextId', 0x0c, 4, 0x080597e7],
  ['Answer1', 'answer1', 0x10, 4, 0x0805981a],
  ['Answer2', 'answer2', 0x14, 4, 0x0805984d],
  ['Answer3', 'answer3', 0x18, 4, 0x08059880],
  ['Answer4', 'answer4', 0x1c, 4, 0x080598b3],
  ['Answer5', 'answer5', 0x20, 4, 0x080598e6],
  ['OutputType', 'outputType', 0x25, 1, 0x08059919],
  ['OutputArg1', 'outputArg1', 0x28, 4, 0x0805994c],
  ['OutputArg2', 'outputArg2', 0x2c, 4, 0x0805997f],
  ['OutputArg3', 'outputArg3', 0x30, 4, 0x080599b2],
  ['Reply', 'replyTextId', 0x34, 4, 0x080599e5],
  ['RewardExp', 'rewardExp', 0x38, 4, 0x08059a18],
  ['RewardAdvnExp', 'rewardAdvnExp', 0x3c, 4, 0x08059a4b],
  ['RewardWarExp', 'rewardWarExp', 0x40, 4, 0x08059a7e],
  ['RewardMoney', 'rewardMoney', 0x44, 4, 0x08059ab1],
  ['RewardItem1', 'rewardItem1', 0x48, 4, 0x08059ae4],
  ['RewardItem2', 'rewardItem2', 0x4c, 4, 0x08059b17],
  ['RewardArt', 'rewardArt', 0x50, 4, 0x08059b4a],
  ['NextStepID', 'nextStepId', 0x54, 4, 0x08059b7d],
  ['Description', 'descriptionTextId', 0x58, 4, 0x08059bb0],
].map(([column, name, offset, size, site]) => ({
  column,
  name,
  offset,
  size,
  loadSite: hex(site),
}));

function verifyFieldStores(id, fields, columns) {
  assertDeepEqual('quest-table', `${id}_column_order`, fields.map((field) => field.column), columns);
  for (const field of fields) {
    const site = parseHex(field.loadSite);
    const siteBytes = zoned.readVirtual(site, field.offset === 0 ? 3 : 4, `${id}_${field.name}_store`);
    assert('quest-table', `${id}_${field.name}_store_opcode`, siteBytes[0] === 0x88 || siteBytes[0] === 0x89, siteBytes.toString('hex'));
    if (field.offset !== 0) {
      assertEqual('quest-table', `${id}_${field.name}_store_offset`, siteBytes[3], field.offset);
    }
  }
}

verifyFieldStores('newquest', newQuestFields, newQuestColumns);
verifyFieldStores('newqueststep', newQuestStepFields, newQuestStepColumns);
assertContains('quest-table', 'newquest_stride_56', functionHex('read_newquest_table'), 'c1e00329d08d14c5');
assertContains('quest-table', 'newqueststep_stride_92', functionHex('read_newqueststep_table'), 'd1e001d0c1e00329d08d1485');
assertEqual('quest-table', 'newquest_loaded_offsets', new Set(newQuestFields.map((field) => field.offset)).size, 17);
assertEqual('quest-table', 'newquest_characteristics_offset5_unloaded', newQuestFields.some((field) => field.offset === 5), false);
assertEqual('quest-table', 'newquest_table_symbol_address', zoned.symbolExact('newquest_table').address, tableVirtual);
assertEqual('quest-table', 'newquest_count_symbol_address', zoned.symbolExact('nNewQuestTable').address, tableCountVirtual);
assertEqual('quest-table', 'newqueststep_table_symbol_address', zoned.symbolExact('newqueststep_table').address, tableStepVirtual);
assertEqual('quest-table', 'newqueststep_count_symbol_address', zoned.symbolExact('nNewQuestStepTable').address, tableStepCountVirtual);
const newQuestCallerArgs = zoned.readVirtual(0x0804c648 - 20, 20, 'newquest_caller_args').toString('hex');
assertContains('quest-table', 'newquest_caller_table_arg', newQuestCallerArgs, cStringAddressBytes(tableVirtual));
assertContains('quest-table', 'newquest_caller_count_arg', newQuestCallerArgs, cStringAddressBytes(tableCountVirtual));
assertEqual('quest-table', 'newquest_caller_target', zoned.callTargetAt(0x0804c648), 0x08059044);
const newQuestStepCallerArgs = zoned.readVirtual(0x0804c6b8 - 25, 25, 'newqueststep_caller_args').toString('hex');
assertContains('quest-table', 'newqueststep_caller_table_arg', newQuestStepCallerArgs, cStringAddressBytes(tableStepVirtual));
assertContains('quest-table', 'newqueststep_caller_count_arg', newQuestStepCallerArgs, cStringAddressBytes(tableStepCountVirtual));
assertEqual('quest-table', 'newqueststep_caller_target', zoned.callTargetAt(0x0804c6b8), 0x080595d0);

const textLoaderSpecs = [
  {
    id: 'title',
    symbol: 'load_string_quest_title',
    stride: 0x44,
    stridePattern: 'c1e00401d0',
    globals: ['StringQuestTitleEn', 'StringQuestTitleCn', 'StringQuestTitleKr'],
    fallbackAddress: sqlAddresses.fallbackTitle,
  },
  {
    id: 'desc',
    symbol: 'load_string_quest_desc',
    stride: 0x104,
    stridePattern: 'c1e00601d0',
    globals: ['StringQuestDescEn', 'StringQuestDescCn', 'StringQuestDescKr'],
    fallbackAddress: sqlAddresses.fallbackDesc,
  },
  {
    id: 'step_desc',
    symbol: 'load_string_queststep_desc',
    stride: 0x104,
    stridePattern: 'c1e00601d0',
    globals: ['StringQuestStepDescEn', 'StringQuestStepDescCn', 'StringQuestStepDescKr'],
    fallbackAddress: sqlAddresses.fallbackStepDesc,
  },
  {
    id: 'question',
    symbol: 'load_string_queststep_question',
    stride: 0x104,
    stridePattern: 'c1e00601d0',
    globals: ['StringQuestStepQuestionEn', 'StringQuestStepQuestionCn', 'StringQuestStepQuestionKr'],
    fallbackAddress: sqlAddresses.fallbackQuestion,
  },
  {
    id: 'answer',
    symbol: 'load_string_queststep_answer',
    stride: 0x44,
    stridePattern: 'c1e00401d0',
    globals: ['StringQuestStepAnswerEn', 'StringQuestStepAnswerCn', 'StringQuestStepAnswerKr'],
    fallbackAddress: sqlAddresses.fallbackAnswer,
  },
];

const textLoaders = textLoaderSpecs.map((spec) => {
  const spanHex = functionHex(spec.symbol);
  assertContains('quest-table', `text_${spec.id}_language_1252`, spanHex, '817d0ce4040000');
  assertContains('quest-table', `text_${spec.id}_language_936`, spanHex, '817d0ca8030000');
  assertContains('quest-table', `text_${spec.id}_stride_${spec.stride}`, spanHex, spec.stridePattern);
  assertContains('quest-table', `text_${spec.id}_fallback_ref`, spanHex, cStringAddressBytes(spec.fallbackAddress));
  const globals = spec.globals.map((name, index) => {
    const symbol = zoned.symbolExact(name);
    assertContains('quest-table', `text_${spec.id}_global_${index}`, spanHex, cStringAddressBytes(symbol.address));
    return { language: ['en', 'cn', 'kr'][index], symbol: name, address: hex(symbol.address) };
  });
  return {
    id: spec.id,
    loader: spec.symbol,
    stride: spec.stride,
    explicitLanguageKeys: { '1252': 'en', '936': 'cn' },
    defaultTable: 'kr',
    globals,
    fallbackString: zoned.readCString(spec.fallbackAddress),
  };
});

assertContains('quest-table', 'char_mask_table', zoned.readVirtual(0x08167960, 8, 'quest_mask_table').toString('hex'), '0102040810204080');

function assertFunctionContains(category, id, functionName, pattern) {
  assertContains(category, id, functionHex(functionName), pattern);
}

function functionSliceHex(functionName, offset, size) {
  return functions[functionName].span.subarray(offset, offset + size).toString('hex');
}

const callEdgeEvidence = [];

function verifyNamedCall(id, site, targetName, options = {}) {
  const target = options.address ?? zoned.symbolExact(targetName).address;
  verifyCallSite(zoned, id, site, target);
  callEdgeEvidence.push({
    id,
    site: hex(site),
    target: targetName,
    targetAddress: hex(target),
  });
  return { site, target, targetName };
}

const externalFunctionAddresses = {
  atoi: zoned.symbolExact('atoi@@GLIBC_2.0').address,
  check_loreitem_spawn: zoned.symbolExact('check_loreitem_spawn').address,
  clear_running_quest: functions.clear_running_quest && parseHex(functions.clear_running_quest.address),
  find_newquest: zoned.symbolExact('find_newquest').address,
  find_newqueststep: zoned.symbolExact('find_newqueststep').address,
  give_player_exp: zoned.symbolExact('give_player_exp').address,
  give_player_itemid: zoned.symbolExact('give_player_itemid').address,
  increase_player_money: zoned.symbolExact('increase_player_money').address,
  lmemcpy: zoned.symbolExact('lmemcpy').address,
  mysql_affected_rows: zoned.symbolExact('mysql_affected_rows').address,
  mysql_error: zoned.symbolExact('mysql_error').address,
  mysql_fetch_lengths: zoned.symbolExact('mysql_fetch_lengths').address,
  mysql_fetch_row: zoned.symbolExact('mysql_fetch_row').address,
  mysql_free_result: zoned.symbolExact('mysql_free_result').address,
  mysql_num_fields: zoned.symbolExact('mysql_num_fields').address,
  mysql_num_rows: zoned.symbolExact('mysql_num_rows').address,
  mysql_query: zoned.symbolExact('mysql_query').address,
  mysql_store_result: zoned.symbolExact('mysql_store_result').address,
  nwlog: zoned.symbolExact('nwlog').address,
  request_save_player_quest: zoned.symbolExact('request_save_player_quest').address,
  send_CloseProvideQuest: zoned.symbolExact('send_CloseProvideQuest').address,
  send_QuestCmd: zoned.symbolExact('send_QuestCmd').address,
  send_auto_register_quest: zoned.symbolExact('send_auto_register_quest').address,
  send_player_quest_done: zoned.symbolExact('send_player_quest_done').address,
  send_player_quest_nextstep: zoned.symbolExact('send_player_quest_nextstep').address,
  send_providequest_detail: zoned.symbolExact('send_providequest_detail').address,
  spawn_say_id_mod: zoned.symbolExact('spawn_say_id_mod').address,
  sprintf: zoned.symbolExact('sprintf@@GLIBC_2.0').address,
  strcat: zoned.symbolExact('strcat@@GLIBC_2.0').address,
  delete_item_tempslot: zoned.symbolExact('delete_item_tempslot').address,
};

const persistenceContracts = {
  bitmap1: { address: '0x08167960', bytes: 8, value: '0102040810204080', playerOffset: '0x0000f220', length: 128 },
  bitmap2: { playerOffset: '0x0000f2a0', length: 128 },
  runningSlots: {
    playerOffset: '0x0000f320',
    count: 12,
    keyEncoding: 'questId * 1000 + stepId',
    indexCheck: 'index > 0x0c rejected; negative index is not rejected',
  },
  goalSlots: {
    count: 2,
    typeOffset: '0x0000f356',
    xOffset: '0x0000f358',
    yOffset: '0x0000f360',
    zOffset: '0x0000f368',
    distanceOffset: '0x0000f370',
    coordinateStrideBytes: 4,
    typeValueEncoding: 'runningSlotIndex + 1; 0 means free',
  },
  killSlots: {
    count: 3,
    typeOffset: '0x0000f350',
    countOffset: '0x0000f353',
    typeValueEncoding: 'runningSlotIndex + 1; 0 means free',
    stepKeyLookup: 'player+f31c + type*4 (equivalent to runningSlots[type-1])',
  },
  skippedLevelUp: { stateOffset: '0x0000f378', oldLevelOffset: '0x0000f379' },
  dirtyFlag: { playerOffset: '0x0000f3b8', mask: '0x00000100' },
};

assertFunctionContains('state', 'instant_threshold_gt_2048', 'is_quest_instant', '81 38 00 08 00 00 76 09 b8 01 00 00 00');
assertFunctionContains('state', 'completed_guard_zero', 'is_quest_completed', '83 7d 08 00 74 12 83 7d 0c 00 74 0c');
assertFunctionContains('state', 'completed_guard_gt_2048', 'is_quest_completed', '81 7d 0c 00 08 00 00 77 03 eb 1d 90 68');
assertFunctionContains('state', 'completed_assert_site', 'is_quest_completed', '68 ba 02 15 08 68 5c 02 00 00 68 cd 02 15 08 68 e0 02 15 08 e8');
assertFunctionContains('state', 'completed_bit_index_formula', 'is_quest_completed', '8b 45 0c 48 c1 e8 03 89 45 f8 8b 45 0c 83 e0 07 48 89 45 f4');
assertFunctionContains('state', 'completed_bit_mask_read', 'is_quest_completed', 'b8 60 79 16 08 8a 04 02 22 04 19 84 c0');
assertFunctionContains('state', 'running_slot_check_no_negative_lower_bound_clr', 'clr_player_runningquest', '83 7d 0c 0c 7e 0a b8 00 00 00 00 eb 1f');
assertFunctionContains('state', 'running_slot_check_no_negative_lower_bound_set', 'set_player_runningquest_nextstep', '83 7d 0c 0c 7e 0a b8 00 00 00 00 eb 1f');
assertFunctionContains('state', 'running_slot_base', 'clr_player_runningquest', '05 20 f3 00 00 c7 04 10 00 00 00 00');
assertFunctionContains('state', 'running_slot_store', 'set_player_runningquest_nextstep', '8d 90 20 f3 00 00 8b 45 10 89 04 0a');
assertFunctionContains('state', 'running_index_magic_divide', 'check_quest_runningidx', 'c7 45 f8 d3 4d 62 10 8b 45 f8 f7 e2 89 d0 c1 e8 06');
assertFunctionContains('state', 'running_index_scan_cap_12', 'check_quest_runningidx', 'c7 45 fc 00 00 00 00 90 83 7d fc 0b 7e 02 eb 38');
assertFunctionContains('state', 'running_index_compares_zero_without_empty_guard', 'check_quest_runningidx', '8b 45 f8 f7 e2 89 d0 c1 e8 06 3b 45 0c 75 07 8b 45 fc');
assertFunctionContains('state', 'clear_scan_cap_12', 'clear_running_quest', 'c7 45 c4 00 00 00 00 90 83 7d c4 0b 7e 06 e9 b1 00 00 00');
assertFunctionContains('state', 'clear_compacts_remaining', 'clear_running_quest', '8b 45 c0 89 c0 8d 1c 85 00 00 00 00 8d 45 c8 89 c1');
assertFunctionContains('state', 'clear_records_cleared_quest_id_temp_slot', 'clear_running_quest', 'c7 45 b4 d3 4d 62 10 8b 45 b4 f7 e2 89 d0 c1 e8 06 89 04 0b');
assertFunctionContains('state', 'clear_returns_cleared_count', 'clear_running_quest', '8b 45 c0 89 c0 8b 5d fc c9 c3');
assertFunctionContains('state', 'mask_shift_uses_id_minus_one', 'is_quest_completed', '8b 45 0c 48 c1 e8 03');
assertFunctionContains('persistence', 'read_uses_select_quest_sql', 'read_player_quest', cStringAddressBytes(sqlAddresses.questRead));
assertFunctionContains('persistence', 'read_uses_insert_quest_sql', 'read_player_quest', cStringAddressBytes(sqlAddresses.questInsert));
assertFunctionContains('persistence', 'read_copies_bitmap1_live_length', 'read_player_quest', '8b 45 08 05 20 f2 00 00 50 e8');
assertFunctionContains('persistence', 'read_copies_bitmap2_live_length', 'read_player_quest', '8b 45 08 05 a0 f2 00 00 50 e8');
assertFunctionContains('persistence', 'read_fetches_lengths', 'read_player_quest', 'ff b5 f0 db ff ff e8');
assertFunctionContains('persistence', 'read_slot_count_12', 'read_player_quest', '83 bd f4 db ff ff 0b 7e 03 eb 45');
assertFunctionContains('persistence', 'read_slot_loop_stride_4', 'read_player_quest', '89 c0 c1 e0 02 05 20 f3 00 00 89 0c 10');
assertFunctionContains('persistence', 'read_insert_returns_one', 'read_player_quest', 'b8 01 00 00 00 e9 1b 01 00 00');
assertFunctionContains('persistence', 'save_uses_update_prefix', 'save_player_quest', cStringAddressBytes(sqlAddresses.questUpdatePrefix));
assertFunctionContains('persistence', 'save_uses_update_second', 'save_player_quest', cStringAddressBytes(sqlAddresses.questUpdateSecond));
assertFunctionContains('persistence', 'save_uses_slot_format', 'save_player_quest', cStringAddressBytes(sqlAddresses.questStepAssign));
assertFunctionContains('persistence', 'save_uses_where', 'save_player_quest', cStringAddressBytes(sqlAddresses.questWhere));
assertFunctionContains('persistence', 'save_uses_hex_format', 'save_player_quest', cStringAddressBytes(sqlAddresses.questHex));
assertFunctionContains('persistence', 'save_bitmap1_loop_128', 'save_player_quest', '83 bd b4 db ff ff 7f 7e 03 eb 51');
assertFunctionContains('persistence', 'save_bitmap2_start_128', 'save_player_quest', 'c7 85 b4 db ff ff 80 00 00 00');
assertFunctionContains('persistence', 'save_bitmap2_loop_256', 'save_player_quest', '81 bd b4 db ff ff ff 00 00 00 7e 04 eb 52');
assertFunctionContains('persistence', 'save_slot_loop_12', 'save_player_quest', 'c7 85 b4 db ff ff 00 00 00 00 8d 76 00 83 bd b4 db ff ff 0b 7e 03 eb 59');
assertFunctionContains('persistence', 'save_slot_one_based_format_arg', 'save_player_quest', '8b 85 b4 db ff ff 40 50 68');

for (const [id, site, targetName] of [
  ['read_select_db', 0x0807c1c0, 'select_db_char'],
  ['read_sql_query', 0x0807c1f1, 'mysql_query'],
  ['read_store_result', 0x0807c234, 'mysql_store_result'],
  ['read_num_rows', 0x0807c261, 'mysql_num_rows'],
  ['read_free_after_empty', 0x0807c296, 'mysql_free_result'],
  ['read_insert_query', 0x0807c2cc, 'mysql_query'],
  ['read_fetch_row', 0x0807c31d, 'mysql_fetch_row'],
  ['read_free_after_row', 0x0807c33f, 'mysql_free_result'],
  ['read_fetch_lengths', 0x0807c35d, 'mysql_fetch_lengths'],
  ['read_copy_bitmap1', 0x0807c389, 'lmemcpy'],
  ['read_copy_bitmap2', 0x0807c3b3, 'lmemcpy'],
  ['read_atoi_slot_loop', 0x0807c3eb, 'atoi'],
  ['read_free_final', 0x0807c421, 'mysql_free_result'],
  ['save_mysql_query', 0x080821f4, 'mysql_query'],
  ['save_mysql_store_result', 0x08082238, 'mysql_store_result'],
  ['save_mysql_num_fields', 0x0808225a, 'mysql_num_fields'],
  ['save_mysql_affected_rows', 0x080822c8, 'mysql_affected_rows'],
  ['save_mysql_error', 0x08082357, 'mysql_error'],
  ['save_mysql_free_result', 0x08082381, 'mysql_free_result'],
]) {
  const address = externalFunctionAddresses[targetName];
  if (address !== undefined) {
    verifyNamedCall(id, site, targetName, { address });
  } else {
    const symbol = zoned.symbolExact(targetName).address;
    verifyNamedCall(id, site, targetName, { address: symbol });
  }
}

for (const site of [0x08082027, 0x0808206a, 0x080820ee, 0x08082166, 0x080821c4]) {
  verifyNamedCall(`save_sprintf_${site.toString(16)}`, site, 'sprintf', { address: externalFunctionAddresses.sprintf });
}
for (const site of [0x08082083, 0x080820a7, 0x08082107, 0x0808217f, 0x080821a5, 0x080821dd]) {
  verifyNamedCall(`save_strcat_${site.toString(16)}`, site, 'strcat', { address: externalFunctionAddresses.strcat });
}

const icharQuestDdlMatch = charDevSqlText.match(/CREATE TABLE ICharQuest \(([\s\S]*?)\) TYPE=InnoDB;/u);
assert('ddl', 'icharquest_table_present', Boolean(icharQuestDdlMatch), 'CREATE TABLE ICharQuest');
const icharQuestDdlColumns = icharQuestDdlMatch[1]
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('PRIMARY KEY'))
  .map((line) => line.split(/\s+/u)[0]);
assertDeepEqual('ddl', 'icharquest_columns', icharQuestDdlColumns, [
  'CharID',
  'CompleteQuest1',
  'CompleteQuest2',
  'ActiveQuest1Id',
  'ActiveQuest1Step',
  'ActiveQuest2Id',
  'ActiveQuest2Step',
  'ServerID',
]);
assertEqual('ddl', 'icharquest_has_no_queststep_columns', /QuestStepID/u.test(icharQuestDdlMatch[0]), false);
assertEqual('ddl', 'icharquest_complete_col_128', /CompleteQuest1 char\(128\) binary/u.test(icharQuestDdlMatch[0]), true);
assertEqual('ddl', 'icharquest_complete_col2_128', /CompleteQuest2 char\(128\) binary/u.test(icharQuestDdlMatch[0]), true);
assertEqual('ddl', 'rutime_read_declares_12_slots', sqlStrings.questRead.includes('QuestStepID01') && sqlStrings.questRead.includes('QuestStepID12'), true);
assertEqual('ddl', 'runtime_insert_omits_active_columns', sqlStrings.questInsert, 'insert into ICharQuest set CharID=%lu, ServerID=%u');

const inputTypeSpecs = [
  { value: 1, name: 'dclick', questerChecked: true, wire: 'no payload requirement', matcher: 'accepted type=1 -> 1; step types 2..4 -> 2; otherwise 0' },
  { value: 2, name: 'qna', questerChecked: true, wire: 'answer index in first dword; 0 is not rejected and tests index=-1', matcher: 'Answer1==0 auto-pass; else test dword at step+0x10+(answer-1)*4; answer 0 aliases Question at step+0x0c' },
  { value: 3, name: 'giveitem', questerChecked: true, wire: 'up to two (itemId,count) pairs into input', matcher: 'is_valid_input_item(step.Answer1..Answer4, input) with pair order interchangeable; mismatch/insufficient returns 2' },
  { value: 4, name: 'money', questerChecked: true, wire: 'money amount in first dword', matcher: 'input[0] == step.Answer1 exactly; mismatch returns 2' },
  { value: 5, name: 'gotoarea', questerChecked: false, wire: 'goal registration uses step Answer1..Answer4 as x/y/z/radius', matcher: 'step type 5 returns 1; quest_input_gotommm performs strict squared-distance check' },
  { value: 6, name: 'gotonpc', questerChecked: false, wire: 'goal registration resolves spawn+0x154/+0x158/+0x15c and radius from step Answer2', matcher: 'step type 6 returns 1; quest_input_gotommm performs strict squared-distance check' },
  { value: 7, name: 'getitem', questerChecked: false, wire: 'first input item plus two requirement pairs', matcher: 'input[0] must equal Answer1 or Answer3 else 0; counts each required item in inventory; shortfall returns 0' },
  { value: 8, name: 'killnpc', questerChecked: false, wire: 'mobId:min:max or (mobId,min,max)', matcher: 'all three dwords equal step.Answer1..Answer3 else 0; producer prechecks inclusive min/max and count' },
  { value: 9, name: 'levelup', questerChecked: false, wire: 'current level in first dword', matcher: 'input[0] == step.Answer1 else 0' },
];

const outputTypeSpecs = [
  { value: 2, observedEffect: 'none' },
  { value: 3, observedEffect: 'none' },
];

assertFunctionContains('qna', 'qna_auto_answer1_zero', 'is_matched_stepinput', '8b 45 18 83 78 10 00 75 0d b8 01 00 00 00');
assertFunctionContains('qna', 'qna_upper_bound_only_and_dec', 'is_matched_stepinput', '8b 45 14 83 38 05 77 20 8b 55 18 8b 45 14 8b 00 48 6b c0 04 83 c0 10 83 3c 10 00 74 0b');
assertFunctionContains('qna', 'qna_answer_zero_reads_step_plus_0c', 'is_matched_stepinput', '8b 00 48 6b c0 04 83 c0 10 83 3c 10 00');
assertFunctionContains('qna', 'quester_check_only_before_type_gt_four_split', 'is_matched_stepinput', '83 7d 10 04 0f 87 33 01 00 00 8b 55 18 8b 45 0c 3b 42 08');
assertFunctionContains('qna', 'money_exact_compare', 'is_matched_stepinput', '8b 45 14 8b 55 18 8b 00 3b 42 10 75 0b b8 01 00 00 00');
assertFunctionContains('qna', 'killnpc_three_dword_compare', 'is_matched_stepinput', '8b 45 14 8b 55 18 8b 00 3b 42 10 75 29 8b 45 14 83 c0 04 8b 55 18 8b 00 3b 42 14 75 19');
assertFunctionContains('qna', 'levelup_exact_compare', 'is_matched_stepinput', '83 7d 10 09 75 1e 8b 45 14 8b 55 18 8b 00 3b 42 10 75 09');
assertFunctionContains('qna', 'item_valid_pair_order_one', 'is_valid_input_item', '8b 45 08 8b 55 0c 8b 00 3b 02 75 48');
assertFunctionContains('qna', 'item_valid_pair_order_two', 'is_valid_input_item', '8b 45 08 8b 55 0c 83 c2 08 8b 00 3b 02 75 45');
assertFunctionContains('qna', 'item_count_ge_required', 'is_valid_input_item', '8b 45 08 83 c0 04 8b 55 0c 83 c2 04 8b 00 3b 02 72 2e');
assertFunctionContains('qna', 'giveitem_forward_to_valid_item', 'is_matched_stepinput', '83 7d 10 03 75 32 83 ec 08 8b 45 18 83 c0 10 50 ff 75 14');
assertFunctionContains('qna', 'getitem_first_input_item_precheck', 'is_matched_stepinput', '83 7d 10 07 0f 85 96 00 00 00 8b 45 14 8b 55 18 8b 00 3b 42 10 74 19 8b 45 14 8b 55 18 8b 00 3b 42 18 74 0c b8 00 00 00 00');
assertFunctionContains('qna', 'getitem_counts_two_requirements', 'is_matched_stepinput', '8b 45 18 8b 40 10 89 45 e8 83 ec 08 ff 75 e8 ff 75 08');
assertFunctionContains('qna', 'getitem_shortage_returns_zero', 'is_matched_stepinput', '83 c4 10 89 c0 83 f8 01 75 0d b8 01 00 00 00 e9 88 00 00 00 8d 76 00 b8 00 00 00 00 eb 7e');
assertFunctionContains('qna', 'killnpc_mismatch_returns_zero', 'is_matched_stepinput', '8b 45 14 83 c0 08 8b 55 18 8b 00 3b 42 18 75 09 b8 01 00 00 00 eb 43 89 f6 b8 00 00 00 00 eb 3a');
assertFunctionContains('qna', 'levelup_mismatch_returns_zero', 'is_matched_stepinput', '3b 42 10 75 09 b8 01 00 00 00 eb 1f 89 f6 b8 00 00 00 00 eb 16 90 83 7d 10 05 75 0a');

const inputCallFacts = [];
for (const [id, site, targetName, address] of [
  ['matched_giveitem_valid', 0x080b15d3, 'is_valid_input_item', parseHex(functions.is_valid_input_item.address)],
  ['matched_getitem_count_1', 0x080b1676, 'count_item_in_pl_items', zoned.symbolExact('count_item_in_pl_items').address],
  ['matched_getitem_count_2', 0x080b1695, 'count_item_in_pl_items', zoned.symbolExact('count_item_in_pl_items').address],
  ['matched_getitem_valid', 0x080b16b0, 'is_valid_input_item', parseHex(functions.is_valid_input_item.address)],
  ['input_clear_money_four_fields', 0x080b22d3, 'mcount@@GLIBC_2.0', zoned.symbolExact('mcount@@GLIBC_2.0').address],
  ['input_delete_temp_item', 0x080b2326, 'delete_item_tempslot', externalFunctionAddresses.delete_item_tempslot],
]) {
  inputCallFacts.push(verifyNamedCall(id, site, targetName, { address }));
}

assertFunctionContains('input-output', 'input_type4_clears_84c_858', 'handle_queststep_input', 'c7 80 58 08 00 00 00 00 00 00 c7 82 54 08 00 00 00 00 00 00 c7 81 50 08 00 00 00 00 00 00 c7 83 4c 08 00 00 00 00 00 00');
assertFunctionContains('input-output', 'input_type3_deletes_temp_slot', 'handle_queststep_input', '83 7d 0c 03 75 14 83 ec 0c 8b 45 08 8b 40 04 ff 70 0c e8');
assertFunctionContains('input-output', 'output_checks_only_type2_type3', 'handle_queststep_output', '80 78 25 02 75 03 eb 08 90 8b 45 0c 80 78 25 03 b8 01 00 00 00');
assertEqual('input-output', 'output_single_call_is_mcount_only', (functionHex('handle_queststep_output').match(/e8/gu) ?? []).length, 1);
assertFunctionContains('input-output', 'output_returns_one', 'handle_queststep_output', 'b8 01 00 00 00 5d c3');

assertFunctionContains('reward', 'reply_zero_gate', 'handle_queststep_reward', '83 78 34 00 74 16 6a 01 ff 75 fc 8b 45 0c ff 70 34 ff 75 f8 e8');
assertFunctionContains('reward', 'exp_zero_gate', 'handle_queststep_reward', '83 78 38 00 74 14 83 ec 08 8b 45 0c ff 70 38 ff 75 08 e8');
assertFunctionContains('reward', 'advn_war_read_no_call', 'handle_queststep_reward', '83 78 3c 00 8b 45 0c 83 78 40 00 8b 45 0c 83 78 44 00');
assertFunctionContains('reward', 'money_zero_gate', 'handle_queststep_reward', '83 78 44 00 74 16 83 ec 04 6a 01 8b 45 0c ff 70 44 ff 75 08 e8');
assertFunctionContains('reward', 'reward_item1_gate', 'handle_queststep_reward', '83 78 48 00 74 14 83 ec 04 ff 75 fc ff 75 0c ff 75 f8 e8');
assertFunctionContains('reward', 'reward_art_read_no_call', 'handle_queststep_reward', '83 78 50 00 b8 01 00 00 00');
assertFunctionContains('reward', 'reward_item_two_item_loop', 'give_player_quest_rewarditem', '83 7d f4 01 7e 02 eb 50');
assertFunctionContains('reward', 'reward_item_lore_precheck', 'give_player_quest_rewarditem', '83 7d f0 00 75 05 eb 27 8d 76 00 83 ec 08 ff 75 10 ff 75 f0 e8');
assertFunctionContains('reward', 'reward_item_backup_f438', 'give_player_quest_rewarditem', '68 38 f4 00 00 ff b5 a4 0b ff ff 8d 85 a8 0b ff ff 50 e8');
assertFunctionContains('reward', 'reward_item_dry_run_flag_one', 'give_player_quest_rewarditem', '6a 01 ff 75 f0 ff 75 10 ff 75 08 e8');
assertFunctionContains('reward', 'reward_item_dry_fail_restores_and_zero', 'give_player_quest_rewarditem', '89 42 14 b8 00 00 00 00 eb 6c');
assertFunctionContains('reward', 'reward_item_actual_run_flag_zero', 'give_player_quest_rewarditem', '6a 00 ff 75 f0 ff 75 10 ff 75 08 e8');
assertFunctionContains('reward', 'reward_item_actual_ignores_result', 'give_player_quest_rewarditem', '83 c4 10 8d 45 f4 ff 00 eb ba 89 f6 b8 01 00 00 00 c9 c3');

const rewardCallSites = [
  ['reward_reply', 0x080b2507, 'spawn_say_id_mod', externalFunctionAddresses.spawn_say_id_mod],
  ['reward_exp', 0x080b2524, 'give_player_exp', externalFunctionAddresses.give_player_exp],
  ['reward_money', 0x080b2551, 'increase_player_money', externalFunctionAddresses.increase_player_money],
  ['reward_item', 0x080b256e, 'give_player_quest_rewarditem', parseHex(functions.give_player_quest_rewarditem.address)],
  ['reward_item_lore', 0x080b23a9, 'check_loreitem_spawn', externalFunctionAddresses.check_loreitem_spawn],
  ['reward_item_backup', 0x080b23ed, 'lmemcpy', externalFunctionAddresses.lmemcpy],
  ['reward_item_dry', 0x080b243f, 'give_player_itemid', externalFunctionAddresses.give_player_itemid],
  ['reward_item_actual', 0x080b24b7, 'give_player_itemid', externalFunctionAddresses.give_player_itemid],
];
for (const [id, site, targetName, address] of rewardCallSites) {
  verifyNamedCall(id, site, targetName, { address });
}

assertFunctionContains('state-machine', 'nonconsume_flag_branch', 'process_stepinput_runningquest', '83 7d f8 01 75 63 8b 45 ec 80 78 24 02 75 16 83 ec 08 ff 75 ec ff 75 08 e8');
assertFunctionContains('state-machine', 'nonconsume_question_say_branch', 'process_stepinput_runningquest', '8b 45 ec 83 78 0c 00 74 16 6a 01 ff 75 e0 8b 45 ec ff 70 0c ff 75 dc e8');
assertFunctionContains('state-machine', 'nonconsume_sets_spawn_state_two', 'process_stepinput_runningquest', '8b 45 dc 83 b8 84 01 00 00 00 75 0d 8b 45 dc c7 80 84 01 00 00 02 00 00 00');
assertFunctionContains('state-machine', 'level_up_skipped_state_capture', 'process_stepinput_runningquest', '8b 45 08 8b 40 70 89 45 f4 83 ec 08 ff 75 ec ff 75 08 e8');
assertFunctionContains('state-machine', 'level_up_sets_skip_type_nine_and_old_level_plus_one', 'process_stepinput_runningquest', 'c6 80 78 f3 00 00 09 8b 55 08 8a 45 f4 40 88 82 79 f3 00 00');
assertFunctionContains('state-machine', 'next_step_terminal_split_lt10', 'process_stepinput_runningquest', '8b 45 ec 8b 40 54 89 45 f0 83 7d f0 09 0f 87 9b 00 00 00');
assertFunctionContains('state-machine', 'terminal_missing_newquest_returns_zero_after_reward', 'process_stepinput_runningquest', '83 7d e4 00 75 27 83 ec 04 8b 45 ec ff 70 04 8b 45 08 ff 30 68 a0 03 15 08 e8');
assertFunctionContains('state-machine', 'terminal_missing_newquest_saves_not_called', 'process_stepinput_runningquest', '83 c4 10 b8 00 00 00 00 e9 54 01 00 00');
assertFunctionContains('state-machine', 'next_step_nine_skips_completion', 'process_stepinput_runningquest', '83 7d f0 09 74 27 83 ec 0c ff 75 e4 e8');
assertFunctionContains('state-machine', 'qna_next_step_answer_adjustment', 'process_stepinput_runningquest', '83 7d 10 02 75 15 8b 45 ec 83 78 10 00 74 0c 8b 45 14 8b 00 03 45 f0 48 89 45 f0');
assertFunctionContains('state-machine', 'invalid_next_step_logs_and_jumps_to_save', 'process_stepinput_runningquest', '83 7d e8 00 75 1c 83 ec 04 ff 75 f0 8b 45 08 ff 30 68 00 04 15 08 e8');
assertFunctionContains('state-machine', 'valid_next_step_writes_slot_and_sends_next', 'process_stepinput_runningquest', '83 ec 04 ff 75 f0 ff 75 fc ff 75 08 e8');
assertFunctionContains('state-machine', 'qna_next_step_resends_question', 'process_stepinput_runningquest', '8b 45 e8 80 78 24 02 75 11 83 ec 08 ff 75 e8 ff 75 08 e8');
assertFunctionContains('state-machine', 'register_goal_kill_types_5_6_8', 'process_stepinput_runningquest', '8b 45 e8 80 78 24 05 74 15 8b 45 e8 80 78 24 06 74 0c 8b 45 e8 80 78 24 08 74 03 eb 15');
assertFunctionContains('state-machine', 'cleanup_clears_spawn_state_on_packet6_type4', 'process_stepinput_runningquest', '8b 45 dc 83 b8 84 01 00 00 02 75 17 8b 45 dc 66 83 78 06 04 75 0d 8b 45 dc c7 80 84 01 00 00 00 00 00 00');
assertFunctionContains('state-machine', 'cleanup_requests_save', 'process_stepinput_runningquest', '83 ec 0c ff 75 08 e8');
assertFunctionContains('state-machine', 'terminal_send_done_after_optional_completion', 'process_stepinput_runningquest', 'ff 75 f0 ff 75 fc ff 75 ec ff 75 08 e8');

const processStepInputCallSites = [
  ['skip_from_tick', 0x080b223c],
  ['answer_packet', 0x080b3c56],
  ['item_money_coin_path', 0x080b3cb1],
  ['item_money_items_path', 0x080b3d7c],
  ['killnpc_path', 0x080b3eaa],
  ['gotommm_path', 0x080b40bf],
  ['caller_0c6214', 0x080c6214],
  ['caller_0c6536', 0x080c6536],
  ['caller_0c8980', 0x080c8980],
  ['caller_0c8a4e', 0x080c8a4e],
  ['caller_0c9119', 0x080c9119],
  ['give_item_packet', 0x080e7ce6],
];
for (const [id, site] of processStepInputCallSites) {
  verifyNamedCall(`process_${id}`, site, 'process_stepinput_runningquest', {
    address: parseHex(functions.process_stepinput_runningquest.address),
  });
}

assertFunctionContains('state-machine', 'skipped_state_gate_nine', 'do_skipped_stepinput', '8b 45 08 80 b8 78 f3 00 00 09 75 4d');
assertFunctionContains('state-machine', 'skipped_compares_old_level_with_current_level', 'do_skipped_stepinput', '0f b6 90 79 f3 00 00 8b 45 08 3b 50 70 7e 16');
assertFunctionContains('state-machine', 'skipped_passes_single_byte_address_as_dword_pointer', 'do_skipped_stepinput', '8b 45 08 05 79 f3 00 00 50 6a 09 6a 00 ff 75 08 e8');
assertFunctionContains('state-machine', 'skipped_increments_old_level_byte', 'do_skipped_stepinput', '8b 45 08 fe 80 79 f3 00 00 eb b5');
assertFunctionContains('state-machine', 'skipped_failure_log_string', 'do_skipped_stepinput', cStringAddressBytes(0x08150460));

verifyNamedCall('tick_skips_to_do_skipped', 0x08062c4e, 'do_skipped_stepinput', {
  address: parseHex(functions.do_skipped_stepinput.address),
});

assertFunctionContains('condition', 'auto_requires_provide_type_two', 'process_auto_register_quest', '83 7d 0c 02 74 0b b8 00 00 00 00 e9 21 01 00 00');
assertFunctionContains('condition', 'auto_uses_56_byte_stride', 'process_auto_register_quest', '8b 55 f8 89 d0 c1 e0 03 29 d0 c1 e0 03 03 05 28 98 3e 08');
assertFunctionContains('condition', 'auto_checks_provide_arg1_and_level_arg2', 'process_auto_register_quest', '8b 45 fc 0f b6 40 04 3b 45 0c 75 68 8b 45 fc 8b 40 08 3b 45 10 75 5d');
assertEqual('condition', 'auto_ignores_provide_arg2_offset0c', functionHex('process_auto_register_quest').includes('8b45fc8b400c'), false);
assertFunctionContains('condition', 'auto_repeatable_bit_gate', 'process_auto_register_quest', '8b 45 fc 8a 40 05 83 e0 01 84 c0 75 23');
assertFunctionContains('condition', 'auto_starts_at_record_start_step', 'process_auto_register_quest', '83 ec 08 8b 45 fc ff 70 18 ff 75 08 e8');
assertFunctionContains('condition', 'auto_requests_save_before_auto_packet', 'process_auto_register_quest', '83 ec 0c ff 75 08 e8');

assertFunctionContains('condition', 'condition_level_min_check', 'check_quest_execute_condition_for_player', '8b 45 0c 8b 55 08 0f b6 52 10 39 50 70 7c 12');
assertFunctionContains('condition', 'condition_level_max_check', 'check_quest_execute_condition_for_player', '0f b6 52 11 39 50 70 7f 03 eb 0d');
assertFunctionContains('condition', 'condition_returns_one_level', 'check_quest_execute_condition_for_player', 'b8 01 00 00 00 e9 8b 00 00 00');
assertFunctionContains('condition', 'condition_race_mask_call', 'check_quest_execute_condition_for_player', '8b 45 08 0f b6 40 12 50 8b 45 0c 0f b6 40 4a 50 e8');
assertFunctionContains('condition', 'condition_returns_two_race', 'check_quest_execute_condition_for_player', '83 f8 01 74 0a b8 02 00 00 00 eb 60');
assertFunctionContains('condition', 'condition_class_mask_call', 'check_quest_execute_condition_for_player', '8b 45 08 0f b6 40 13 50 8b 45 0c 0f b7 40 56 50 e8');
assertFunctionContains('condition', 'condition_returns_three_class', 'check_quest_execute_condition_for_player', '83 f8 01 74 0a b8 03 00 00 00 eb 34');
assertFunctionContains('condition', 'condition_pre_quest_call', 'check_quest_execute_condition_for_player', '8b 45 08 83 78 14 00 74 23 83 ec 08 8b 45 08 ff 70 14 ff 75 0c e8');
assertFunctionContains('condition', 'condition_returns_four_prequest', 'check_quest_execute_condition_for_player', '83 f8 01 74 08 b8 04 00 00 00 eb 06 90 b8 00 00 00 00');

for (const [id, site, targetName] of [
  ['condition_race_bitflag', 0x080b2f73, 'bitflag_and_idx'],
  ['condition_class_bitflag', 0x080b2f9f, 'bitflag_and_idx'],
  ['condition_prequest_completed', 0x080b2fcd, 'is_quest_completed'],
]) {
  const address = targetName === 'is_quest_completed'
    ? parseHex(functions.is_quest_completed.address)
    : zoned.symbolExact(targetName).address;
  verifyNamedCall(id, site, targetName, { address });
}

for (const [id, site, targetName] of [
  ['auto_condition', 0x080b3aee, 'check_quest_execute_condition_for_player'],
  ['auto_running_idx', 0x080b3b0b, 'check_quest_runningidx'],
  ['auto_completed', 0x080b3b34, 'is_quest_completed'],
  ['auto_set_running', 0x080b3b6c, 'set_runningquest'],
  ['auto_save', 0x080b3ba2, 'request_save_player_quest'],
  ['auto_send', 0x080b3bb3, 'send_auto_register_quest'],
]) {
  const address = functions[targetName]
    ? parseHex(functions[targetName].address)
    : zoned.symbolExact(targetName).address;
  verifyNamedCall(id, site, targetName, { address });
}

for (const [id, site] of [
  ['enter_zone_auto', 0x0806c44b],
  ['level_up_auto', 0x08086214],
]) {
  verifyNamedCall(id, site, 'process_auto_register_quest', {
    address: parseHex(functions.process_auto_register_quest.address),
  });
}

assertFunctionContains('producer', 'item_money_checks_copper_type3', 'quest_input_item_money', '83 ec 08 6a 03 ff 75 f4 e8');
assertFunctionContains('producer', 'item_money_submits_money_type4', 'quest_input_item_money', '8d 45 ec 50 6a 04 8b 45 f0 ff b0 60 2e 00 00 ff 75 f4 e8');
assertFunctionContains('producer', 'item_money_scans_eight_type10_slots', 'quest_input_item_money', '83 7d d4 07 7e 02 eb 6c 83 ec 04 ff 75 d4 6a 0a ff 75 f4 e8');
assertFunctionContains('producer', 'item_money_caps_two_pairs', 'quest_input_item_money', '83 7d d0 02 75 05 eb 0b 8d 76 00 8d 45 d4 ff 00 eb 8d');
assertFunctionContains('producer', 'item_money_submits_item_type3_if_present', 'quest_input_item_money', '83 7d d8 00 74 1a 8d 45 d8 50 6a 03 8b 45 f0 ff b0 60 2e 00 00 ff 75 f4 e8');

assertFunctionContains('producer', 'kill_three_slots', 'quest_input_killnpc', 'c7 45 f4 00 00 00 00 90 83 7d f4 02 7e 06 e9 49 01 00 00');
assertFunctionContains('producer', 'kill_inclusive_range', 'quest_input_killnpc', '8b 55 d4 8b 45 0c 3b 42 10 0f 82 a1 00 00 00 8b 55 d4 8b 45 0c 3b 42 14 0f 87 92 00 00 00');
assertFunctionContains('producer', 'kill_count_increments_in_slot', 'quest_input_killnpc', '8b 45 08 8b 55 f4 81 c2 50 f3 00 00 83 c0 03 89 c0 fe 04 02');
assertFunctionContains('producer', 'kill_threshold_compare', 'quest_input_killnpc', '0f b6 04 02 39 41 18 77 59 83 ec 04 6a 10 8b 45 d4 83 c0 10 50 8d 45 d8 50 e8');
assertFunctionContains('producer', 'kill_clears_slot_type_and_count', 'quest_input_killnpc', 'c6 04 10 00 8b 45 08 8b 55 f4 81 c2 50 f3 00 00 83 c0 03 89 c0 c6 04 02 00 b8 01 00 00 00');

assertFunctionContains('producer', 'goto_two_goal_slots', 'quest_input_gotommm', 'c7 45 ec 00 00 00 00 89 f6 83 7d ec 01 7e 06 e9 35 02 00 00');
assertFunctionContains('producer', 'goto_uses_goal_slot_offsets', 'quest_input_gotommm', '81 c2 50 f3 00 00');
assertContains('producer', 'goto_uses_distance_slot_offsets', functionHex('quest_input_gotommm'), '05 70 f3 00 00');
assertContains('producer', 'goto_x87_unordered_indicator_check', functionHex('quest_input_gotommm'), 'df e0 80 e4 45 80 fc 01 74 05 e9 1c 01 00 00');
assertFunctionContains('producer', 'goto_submits_with_step_input_type', 'quest_input_gotommm', '6a 00 8b 45 e4 0f b6 40 24 50 6a 00 ff 75 f0 e8');
assertFunctionContains('producer', 'goto_clears_goal_slot_coords_and_distance', 'quest_input_gotommm', '89 02 89 03 89 45 d4 d9 45 d4 d9 16');

assertFunctionContains('producer', 'register_kill_input_type_eight_cap_three', 'register_quest_mmm_idx', '8b 45 10 80 78 24 08 75 6b c7 45 f8 00 00 00 00 83 7d f8 02 7e 02 eb 1c');
assertFunctionContains('producer', 'register_kill_slot_full_at_three', 'register_quest_mmm_idx', '83 7d f8 03 75 22 83 ec 08 8b 45 08 ff 30');
assertFunctionContains('producer', 'register_goal_input_type_six_cap_two', 'register_quest_mmm_idx', '8b 45 10 80 78 24 06 0f 85 37 01 00 00 c7 45 f8 00 00 00 00 83 7d f8 01 7e 02 eb 20');
assertFunctionContains('producer', 'register_goal_slot_full_at_two', 'register_quest_mmm_idx', '90 83 7d f8 02 75 22 83 ec 08 8b 45 08');
assertFunctionContains('producer', 'register_kill_writes_type_at_f350', 'register_quest_mmm_idx', '8b 4d 08 8b 55 f8 81 c2 50 f3 00 00 8a 45 0c 40 88 04 0a');
assertFunctionContains('producer', 'register_goal_type_occupancy_at_f356', 'register_quest_mmm_idx', '8b 45 08 8b 55 f8 81 c2 50 f3 00 00 83 c0 06 80 3c 02 00');
assertFunctionContains('producer', 'register_goal_type_write_at_f356', 'register_quest_mmm_idx', '8b 45 08 8b 4d f8 81 c1 50 f3 00 00 83 c0 06 89 c2 8a 45 0c 40 88 04 11');
assertFunctionContains('producer', 'register_goal_x_at_f358', 'register_quest_mmm_idx', '8d 88 50 f3 00 00 8d 42 08');
assertFunctionContains('producer', 'register_goal_y_at_f360', 'register_quest_mmm_idx', '8d 90 60 f3 00 00');
assertFunctionContains('producer', 'register_goal_z_at_f368', 'register_quest_mmm_idx', '8d 88 60 f3 00 00 8d 42 08');
assertFunctionContains('producer', 'register_goal_x_slot_stride_four', 'register_quest_mmm_idx', '8b 55 08 8b 45 f8 c1 e0 02 8d 88 50 f3 00 00 8d 42 08');
assertFunctionContains('producer', 'register_goal_y_slot_stride_four', 'register_quest_mmm_idx', '8b 4d 08 8b 45 f8 c1 e0 02 8d 90 60 f3 00 00');
assertFunctionContains('producer', 'register_goal_z_slot_stride_four', 'register_quest_mmm_idx', '8b 55 08 8b 45 f8 c1 e0 02 8d 88 60 f3 00 00 8d 42 08');
assertFunctionContains('producer', 'register_goal_radius_slot_stride_four', 'register_quest_mmm_idx', '8b 5d 08 8b 45 f8 c1 e0 02 8d 88 70 f3 00 00');
assertFunctionContains('producer', 'register_goal_spawn_coords', 'register_quest_mmm_idx', '8b 45 f4 8b 80 54 01 00 00 89 04 11');
assertFunctionContains('producer', 'register_goal_npc_coords', 'register_quest_mmm_idx', '8b 45 f4 8b 80 58 01 00 00 89 04 0a');
assertFunctionContains('producer', 'register_goal_area_coords', 'register_quest_mmm_idx', '8b 45 10 8b 40 10 ba 00 00 00 00 52 50');
assertFunctionContains('producer', 'kill_lookup_uses_type_plus_one_index', 'quest_input_killnpc', '8b 45 f4 05 50 f3 00 00 0f b6 04 10 6b c0 04 05 1c f3 00 00');
assertFunctionContains('producer', 'goal_compare_uses_strict_less_than', 'quest_input_gotommm', 'df e0 80 e4 45 80 fc 01 74 05 e9 1c 01 00 00');
assertFunctionContains('producer', 'clear_running_clears_original_slot', 'clear_running_quest', '83 3c 10 00 75 06 e9 89 00 00 00');

for (const [id, site, targetName] of [
  ['item_money_copper_check', 0x080b3c8c, 'copper_playermoney'],
  ['item_money_resend_on_coin_submit', 0x080b3cbf, 'resend_item_tempslot'],
  ['item_money_get_slot', 0x080b3d03, 'get_itemins_by_slottypeno'],
  ['kill_find_step', 0x080b3de4, 'find_newqueststep'],
  ['kill_copy_input16', 0x080b3e97, 'lmemcpy'],
  ['goto_find_step', 0x080b4058, 'find_newqueststep'],
]) {
  const address = functions[targetName]
    ? parseHex(functions[targetName].address)
    : zoned.symbolExact(targetName).address;
  verifyNamedCall(id, site, targetName, { address });
}

for (const [id, site, targetName] of [
  ['give_item_calls_item_money', 0x080efb80, 'quest_input_item_money'],
  ['spawn_killed_calls_killnpc', 0x080bc483, 'quest_input_killnpc'],
  ['localspawn_calls_gotommm', 0x08092e2a, 'quest_input_gotommm'],
]) {
  verifyNamedCall(id, site, targetName, {
    address: parseHex(functions[targetName].address),
  });
}

assertFunctionContains('provider', 'provide_list_skips_instant', 'send_providequest_list', '83 f8 01 75 05 e9 d2 00 00 00');
assertFunctionContains('provider', 'provide_list_requires_provider_type_one', 'send_providequest_list', '80 78 04 01 74 07 e9 c4 00 00 00');
assertFunctionContains('provider', 'provide_list_repeatable_bit_bypasses_completed', 'send_providequest_list', '8a 40 05 83 e0 01 84 c0 75 1b 83 ec 08 8b 45 f4 ff 30 ff 75 f0 e8');
assertFunctionContains('provider', 'provide_list_cap_64', 'send_providequest_list', '83 7d e0 40 75 1a 83 ec 08 8b 45 f0 ff 30');
assertFunctionContains('provider', 'provide_list_packet_capacity_504', 'send_providequest_list', '68 f8 01 00 00 6a 00 8d 85 d8 fb ff ff 50 e8');
assertFunctionContains('provider', 'provide_list_page_size_12', 'send_providequest_list', 'c7 85 d4 fb ff ff 0c 00 00 00');
assertFunctionContains('provider', 'provide_list_title_copy_36_bytes', 'send_providequest_list', '83 ec 04 6a 24 8b 45 ec ff 70 08');
assertFunctionContains('provider', 'provide_list_flushes_partial_page', 'send_providequest_list', '83 bd e0 fb ff ff 00 74 2e 8d 45 e4 ff 00');
assertFunctionContains('provider', 'begin_provider_requires_spawn_state_two', 'begin_quest_provider', '83 b8 84 01 00 00 02 75 13 8b 45 08 83 b8 88 01 00 00 0e 75 07');
assertFunctionContains('provider', 'begin_provider_increments_npc_refcount', 'begin_quest_provider', '8b 45 fc 66 ff 80 9a 2e 00 00');
assertFunctionContains('provider', 'begin_provider_sets_session_and_spawn_state', 'begin_quest_provider', '8b 45 0c c7 80 84 01 00 00 02 00 00 00 8b 55 08 8b 45 0c 89 42 28');
assertFunctionContains('provider', 'begin_provider_sets_packet6_type14_state', 'begin_quest_provider', '8b 45 08 c7 80 84 01 00 00 02 00 00 00 8b 45 08 c7 80 88 01 00 00 0e 00 00 00');
assertFunctionContains('provider', 'begin_provider_calls_send_list', 'begin_quest_provider', '83 ec 04 6a 01 ff 75 0c ff 75 08 e8');

const providerCallSpecs = [
  ['provider_turn_to_spawn', 0x080b34fd, 'turn_to_spawn'],
  ['provider_stop_path', 0x080b3512, 'stop_path_traversal_but_keep_turning'],
  ['provider_send_vector', 0x080b352a, 'send_change_vector_to_visible'],
  ['provider_send_list', 0x080b3577, 'send_providequest_list'],
  ['up_list_send_list', 0x080b369c, 'send_providequest_list'],
  ['up_detail_find_quest', 0x080b3715, 'find_newquest'],
  ['up_detail_condition', 0x080b3735, 'check_quest_execute_condition_for_player'],
  ['up_detail_send_detail', 0x080b3754, 'send_providequest_detail'],
  ['up_register_find_quest', 0x080b37cd, 'find_newquest'],
  ['up_register_condition', 0x080b37ed, 'check_quest_execute_condition_for_player'],
  ['up_register_apply', 0x080b3809, 'register_quest'],
  ['up_answer_process', 0x080b3c56, 'process_stepinput_runningquest'],
];
for (const [id, site, targetName] of providerCallSpecs) {
  const address = functions[targetName]
    ? parseHex(functions[targetName].address)
    : zoned.symbolExact(targetName).address;
  verifyNamedCall(id, site, targetName, { address });
}

for (const [id, site, targetName] of [
  ['list_lmemset_initial', 0x080b31ac, 'lmemset'],
  ['list_lmemset_page_reset', 0x080b32c3, 'lmemset'],
  ['list_load_title', 0x080b3229, 'load_string_quest_title'],
  ['list_strncpy_title', 0x080b3261, 'strncpy@@GLIBC_2.0'],
]) {
  const address = targetName.startsWith('load_string_quest_title')
    ? parseHex(functions.load_string_quest_title.address)
    : zoned.symbolExact(targetName).address;
  verifyNamedCall(id, site, targetName, { address });
}
assertEqual('provider', 'provide_list_cap_error_log_call', zoned.callTargetAt(0x080b313f), externalFunctionAddresses.nwlog);

assertEqual('provider', 'do_close_providequest_sends_zero_197', zoned.scanCallsWithin(
  parseHex(functions.DoUpCloseProvideQuest.address),
  functions.DoUpCloseProvideQuest.size,
  externalFunctionAddresses.send_CloseProvideQuest,
).length, 0);
assertFunctionContains('provider', 'do_close_decrements_npc_refcount', 'DoUpCloseProvideQuest', '8b 45 f4 66 ff 88 9a 2e 00 00');
assertFunctionContains('provider', 'do_close_clears_spawn_state', 'DoUpCloseProvideQuest', 'c7 80 84 01 00 00 00 00 00 00 8b 45 fc c7 80 88 01 00 00 00 00 00 00');
assertFunctionContains('provider', 'terminate_sends_close_packet', 'terminate_providequest', '83 ec 08 6a 01 8b 45 f0 ff 30 e8');
assertFunctionContains('provider', 'terminate_clears_state', 'terminate_providequest', 'c7 80 84 01 00 00 00 00 00 00 8b 45 08 c7 80 88 01 00 00 00 00 00 00');

assertFunctionContains('provider', 'do_close_no_close_packet_call', 'DoUpCloseProvideQuest', '55 89 e5 83 ec 18 e8 11 65 f9 ff 83 ec 0c ff 75 08 e8 f2 4f fd ff');
assertEqual('provider', 'terminate_send_close_call_target', zoned.callTargetAt(0x080b42c0), externalFunctionAddresses.send_CloseProvideQuest);
verifyNamedCall('terminate_find_session_spawn', 0x080b4244, 'find_session_spawnpointer', {
  address: zoned.symbolExact('find_session_spawnpointer').address,
});

assertFunctionContains('provider', 'quest_cmd_only_cmd_one', 'DoUpQuestCmd', '83 7d fc 00 74 6e 8b 45 fc 66 8b 40 04 25 fe ff 00 00 66 83 f8 02 75 5c 8b 45 fc 8b 40 14 89 45 f8 8b 45 0c 83 78 08 01 75 4a');
assertFunctionContains('provider', 'quest_cmd_calls_clear_running', 'DoUpQuestCmd', '83 ec 08 8b 45 0c ff 70 0c ff 75 f8 e8 6f db ff ff');
assertFunctionContains('provider', 'quest_cmd_sends_command', 'DoUpQuestCmd', '8b 45 f8 8b 40 04 ff 30 e8');
assertEqual('provider', 'quest_cmd_has_no_request_save_call', zoned.scanCallsWithin(
  parseHex(functions.DoUpQuestCmd.address),
  functions.DoUpQuestCmd.size,
  externalFunctionAddresses.request_save_player_quest,
).length, 0);
assertEqual('provider', 'quest_cmd_does_not_touch_goal_kill_block', functionHex('DoUpQuestCmd').includes('50f30000'), false);
verifyNamedCall('quest_cmd_clear_running', 0x080b41cc, 'clear_running_quest', {
  address: parseHex(functions.clear_running_quest.address),
});
assertEqual('provider', 'quest_cmd_send_target', zoned.callTargetAt(0x080b4202), externalFunctionAddresses.send_QuestCmd);
assertEqual('provider', 'stop_queststep_is_empty_stub', functionHex('DoUpStopQuestStep'), '5589e5e82c59f9ff5dc3');

function parseQuestSample(id) {
  const text = loadedInputs[id].bytes.toString('latin1');
  const questIdMatch = text.match(/\{questid=(\d+)\}/u);
  const steps = [...text.matchAll(/^\{queststep=([^}]+)\}/gmu)].map((match) => match[1]);
  const inputTypes = [...text.matchAll(/^\{inputtype=([^}]+)\}/gmu)].map((match) => match[1].trim());
  const nextCodes = steps
    .map((step) => step.split(':').slice(1))
    .flat()
    .filter(Boolean);
  return {
    id,
    questId: Number.parseInt(questIdMatch[1], 10),
    stepCount: steps.length,
    steps,
    inputTypes,
    inputTypeAliases: inputTypes.map((type) => (type === 'item' ? 'giveitem' : type)),
    nextCodes,
    characteristicsRepeatable: /\{characteristics=repeatable\}/u.test(text),
    hasUnsupportedRewardFields: /reward(?:advnexp|warexp|art)=/iu.test(text),
  };
}

const questSamples = [
  parseQuestSample('qst_100'),
  parseQuestSample('qst_124'),
  parseQuestSample('qst_125'),
];
assertDeepEqual('qst', 'sample_quest_ids', questSamples.map((sample) => sample.questId), [100, 124, 125]);
assertDeepEqual('qst', 'sample_step_counts', questSamples.map((sample) => sample.stepCount), [5, 8, 9]);
assertDeepEqual('qst', 'sample_100_types', questSamples[0].inputTypeAliases, ['qna', 'qna', 'qna', 'getitem', 'giveitem']);
assertDeepEqual('qst', 'sample_124_types', questSamples[1].inputTypeAliases, ['qna', 'qna', 'qna', 'qna', 'qna', 'money', 'giveitem', 'giveitem']);
assertDeepEqual('qst', 'sample_125_types', questSamples[2].inputTypeAliases, ['qna', 'qna', 'qna', 'killnpc', 'getitem', 'gotonpc', 'qna', 'levelup', 'giveitem']);
assertEqual('qst', 'all_samples_repeatable', questSamples.every((sample) => sample.characteristicsRepeatable), true);
assertEqual('qst', 'all_samples_no_advn_war_art_rewards', questSamples.every((sample) => !sample.hasUnsupportedRewardFields), true);
assertEqual('qst', 'samples_cover_seven_input_classes_across_samples', new Set(questSamples.flatMap((sample) => sample.inputTypeAliases)).size, 7);
assertEqual('qst', 'samples_cover_uselast_cancel_done_codes', ['uselast', 'cancel', 'done'].every((code) => questSamples.some((sample) => sample.nextCodes.includes(code))), true);

const manualTextLatin1 = loadedInputs.qst_manual.bytes.toString('latin1');
const manualAsciiTokens = new Set(manualTextLatin1.match(/[A-Za-z_]{3,}/gu) ?? []);
for (const token of ['repeatable', 'questid', 'inputtype', 'dclick', 'qna', 'giveitem', 'givemoney', 'gotoarea', 'gotonpc', 'getitem', 'killnpc', 'levelup', 'rewarditem', 'rewardexp', 'rewardmoney', 'rewardart', 'uselast', 'cancel', 'done']) {
  assert('qst', `manual_token_${token}`, manualAsciiTokens.has(token), token);
}
assertEqual('qst', 'manual_mentions_questid_1_to_1024', manualTextLatin1.toLowerCase().includes('1~1024') || manualTextLatin1.includes('1 ~ 1024'), true);
assertEqual('qst', 'manual_lists_five_string_tables', ['string_quest_title', 'string_quest_desc', 'string_queststep_desc', 'string_queststep_question', 'string_queststep_answer'].every((token) => manualAsciiTokens.has(token)), true);
assertEqual('qst', 'manual_mentions_compilequest', manualAsciiTokens.has('compilequest'), true);
assertEqual('qst', 'compilequest_make_exact', loadedInputs.compilequest_make.bytes.toString('latin1').trim(), 'gcc -DUNIX -lm -L/home/mysql/lib -I ../include -g -o qsttool compilequest.c -lmysqlclient -lz');
assert('qst', 'string_quest_has_rows', loadedInputs.string_quest.bytes.length > 0 && /string_quest/iu.test(loadedInputs.string_quest.bytes.toString('latin1')), `${loadedInputs.string_quest.bytes.length} B`);

const downlinkSpecs = [
  {
    opcode: 0x190, symbol: 'DoPlayerDoneQuest', address: 0x080b0b4c, size: 164,
    sha256: '0e9b2ae8eb1845226a394e758f9368b434915637597258cb6d950b3ef89d345b',
    headerMode: 'computed', headerLength: 'u8(arg2+0x42) + u8(arg2+0x43) + 0x40',
    wireTotalBytes: '(u8(arg2+0x42) + u8(arg2+0x43) + 0x40) + 4',
    payloadBytes: '(u8(arg2+0x42) + u8(arg2+0x43) + 0x40) - 4',
    copyCapacityBytes: 492, dynamicRuleId: 'DL-24',
    dynamicFormula: 'u8(arg2+0x42) + u8(arg2+0x43) + 0x40', copyMode: 'lmemcpy-computed-length',
  },
  {
    opcode: 0x191, symbol: 'DoPlayerRunningQuest', address: 0x080b0a10, size: 164,
    sha256: '7660cde78696d16b03afa83bddac6faca4a6dacbaa8fc3662d2ab4d37b769cb5',
    headerMode: 'computed', headerLength: 'u8(arg2+0x42) + u8(arg2+0x43) + 0x40',
    wireTotalBytes: '(u8(arg2+0x42) + u8(arg2+0x43) + 0x40) + 4',
    payloadBytes: '(u8(arg2+0x42) + u8(arg2+0x43) + 0x40) - 4',
    copyCapacityBytes: 492, dynamicRuleId: 'DL-22',
    dynamicFormula: 'u8(arg2+0x42) + u8(arg2+0x43) + 0x40', copyMode: 'lmemcpy-computed-length',
  },
  {
    opcode: 0x192, symbol: 'DoPlayerRunningQuestStep', address: 0x080b0ab4, size: 152,
    sha256: 'a6254bb48dcf5bd5d529e78fbd586ff8cc1650102cd76e4b4605589221d77fcc',
    headerMode: 'computed', headerLength: 'u16(arg2+0x12) + 0x11',
    wireTotalBytes: '(u16(arg2+0x12) + 0x11) + 4',
    payloadBytes: '(u16(arg2+0x12) + 0x11) - 4',
    copyCapacityBytes: 276, dynamicRuleId: 'DL-23',
    dynamicFormula: 'u16(arg2+0x12) + 0x11', copyMode: 'lmemcpy-computed-length',
  },
  {
    opcode: 0x193, symbol: 'DoEndOfPlayerQuest', address: 0x080b0d24, size: 141,
    sha256: '8da2f621805ea04aa30377b06548d4ddd9f6dc7430fbda6fa93a94c14bf8b04f',
    headerMode: 'fixed', headerLength: 4, wireTotalBytes: 8, payloadBytes: 0,
    copyCapacityBytes: 8, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x194, symbol: 'DoProvideQuestList', address: 0x080b08dc, size: 144,
    sha256: 'f58efd8cb7c6c808aa8b8de58ddc65f8939df8dc7e943e65a4463267fe60d73f',
    headerMode: 'fixed', headerLength: 500, wireTotalBytes: 504, payloadBytes: 496,
    copyCapacityBytes: 504, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x195, symbol: 'DoProvideQuestDetail', address: 0x080b096c, size: 164,
    sha256: '5874abd6f739690c8877746332c40d8c8310e7f337f177cacb614ebf992b0f4c',
    headerMode: 'computed', headerLength: 'u8(arg2+0x1e) + u8(arg2+0x1f) + 0x1c',
    wireTotalBytes: '(u8(arg2+0x1e) + u8(arg2+0x1f) + 0x1c) + 4',
    payloadBytes: '(u8(arg2+0x1e) + u8(arg2+0x1f) + 0x1c) - 4',
    copyCapacityBytes: 456, dynamicRuleId: 'DL-21',
    dynamicFormula: 'u8(arg2+0x1e) + u8(arg2+0x1f) + 0x1c', copyMode: 'lmemcpy-computed-length',
  },
  {
    opcode: 0x196, symbol: 'DoAckRegisterProvideQuest', address: 0x080b0db4, size: 144,
    sha256: '4581b014c93293e72792317f3c9509284a41e804461917cb0010eaa4f1e1e694',
    headerMode: 'fixed', headerLength: 268, wireTotalBytes: 272, payloadBytes: 264,
    copyCapacityBytes: 272, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x197, symbol: 'DoCloseProvideQuest', address: 0x080b084c, size: 141,
    sha256: '4fe53148075b9d523290e3a838e90d53462ef334aeb42cc1f11ee5b9e81b539b',
    headerMode: 'fixed', headerLength: 6, wireTotalBytes: 10, payloadBytes: 2,
    copyCapacityBytes: 10, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x198, symbol: 'DoQuestStepQuestion', address: 0x080b0e44, size: 144,
    sha256: 'f454cb3ba7dd74a11bcb713a0296f612ae017a8fa52064b72c293a7ccc450bc2',
    headerMode: 'fixed', headerLength: 308, wireTotalBytes: 312, payloadBytes: 304,
    copyCapacityBytes: 312, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x199, symbol: 'DoQuestStepAnswer', address: 0x080b0ed4, size: 194,
    sha256: '8144f258c35f686ca2c8abe8714c5dd0124663a3d8a5271924c872ea4d74cc21',
    headerMode: 'computed', headerLength: 'u8(arg2+0x08) + u8(arg2+0x09) + u8(arg2+0x0a) + u8(arg2+0x0b) + u8(arg2+0x0c) + 0x0c',
    wireTotalBytes: '(u8(arg2+0x08) + u8(arg2+0x09) + u8(arg2+0x0a) + u8(arg2+0x0b) + u8(arg2+0x0c) + 0x0c) + 4',
    payloadBytes: '(u8(arg2+0x08) + u8(arg2+0x09) + u8(arg2+0x0a) + u8(arg2+0x0b) + u8(arg2+0x0c) + 0x0c) - 4',
    copyCapacityBytes: 336, dynamicRuleId: 'DL-26',
    dynamicFormula: 'u8(arg2+0x08) + u8(arg2+0x09) + u8(arg2+0x0a) + u8(arg2+0x0b) + u8(arg2+0x0c) + 0x0c',
    copyMode: 'lmemcpy-computed-length',
  },
  {
    opcode: 0x19a, symbol: 'DoQuestStepNext', address: 0x080b0f98, size: 144,
    sha256: '94e9c2bbdef1f9f3c8d4f575158dc0bd06b5d39270281698008e175cc78d6145',
    headerMode: 'fixed', headerLength: 268, wireTotalBytes: 272, payloadBytes: 264,
    copyCapacityBytes: 272, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x19b, symbol: 'DoQuestStepDone', address: 0x080b1028, size: 141,
    sha256: 'fe23f6581ac7650f517f4aec1483b04beb1b3072b68cdef2188ddbf406138d32',
    headerMode: 'fixed', headerLength: 16, wireTotalBytes: 20, payloadBytes: 12,
    copyCapacityBytes: 20, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x19c, symbol: 'DoQuestCmd', address: 0x080b10b8, size: 141,
    sha256: 'f6102ee5a4d34ca47d75440b6f085060a041c441adb05d928fdb498ddcab2cb0',
    headerMode: 'fixed', headerLength: 20, wireTotalBytes: 24, payloadBytes: 16,
    copyCapacityBytes: 24, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
  {
    opcode: 0x19d, symbol: 'DoAutoRegisterQuest', address: 0x080b0bf0, size: 164,
    sha256: 'd2eeb5d138d3523b203a34d9c90df067fd64dec95c0efec0c15d03fc49328c58',
    headerMode: 'computed', headerLength: 'u8(arg2+0x42) + u8(arg2+0x43) + 0x40',
    wireTotalBytes: '(u8(arg2+0x42) + u8(arg2+0x43) + 0x40) + 4',
    payloadBytes: '(u8(arg2+0x42) + u8(arg2+0x43) + 0x40) - 4',
    copyCapacityBytes: 492, dynamicRuleId: 'DL-25',
    dynamicFormula: 'u8(arg2+0x42) + u8(arg2+0x43) + 0x40', copyMode: 'lmemcpy-computed-length',
  },
  {
    opcode: 0x19e, symbol: 'DoAutoRegisterQuestStep', address: 0x080b0c94, size: 144,
    sha256: '97b21de76d02dd60c59f879fc34db7ac0dd414aed665472fefddc1d45f0f4ef9',
    headerMode: 'fixed', headerLength: 268, wireTotalBytes: 272, payloadBytes: 264,
    copyCapacityBytes: 272, dynamicRuleId: null, dynamicFormula: null, copyMode: 'lmemcpy-fixed',
  },
];

const e95QuestRows = e95DownlinkRegistry.constructors.filter((entry) => entry.opcodeValue >= 0x190 && entry.opcodeValue <= 0x19e);
assertEqual('downlink', 'quest_downlink_rows_count', e95QuestRows.length, 15);
assertDeepEqual('downlink', 'quest_downlink_opcodes', e95QuestRows.map((entry) => entry.opcodeValue).sort((a, b) => a - b), downlinkSpecs.map((spec) => spec.opcode));

const verifiedDownlinks = downlinkSpecs.map((spec) => {
  const row = e95QuestRows.find((entry) => entry.opcodeValue === spec.opcode);
  assert('downlink', `row_${hex(spec.opcode)}`, Boolean(row), 'registry row');
  assertEqual('downlink', `row_${hex(spec.opcode)}_process`, row.process, 'zoned');
  assertEqual('downlink', `row_${hex(spec.opcode)}_symbol`, row.symbol, spec.symbol);
  assertEqual('downlink', `row_${hex(spec.opcode)}_address`, row.address, hex(spec.address));
  assertEqual('downlink', `row_${hex(spec.opcode)}_address_value`, row.addressValue, spec.address);
  assertEqual('downlink', `row_${hex(spec.opcode)}_size`, row.symbolSize, spec.size);
  assertEqual('downlink', `row_${hex(spec.opcode)}_sha`, row.spanSha256, spec.sha256);
  assertEqual('downlink', `row_${hex(spec.opcode)}_header_mode`, row.headerMode, spec.headerMode);
  assertEqual('downlink', `row_${hex(spec.opcode)}_header_length`, row.headerLength, spec.headerLength);
  assertEqual('downlink', `row_${hex(spec.opcode)}_wire`, row.wireTotalBytes, spec.wireTotalBytes);
  assertEqual('downlink', `row_${hex(spec.opcode)}_payload`, row.payloadBytes, spec.payloadBytes);
  assertEqual('downlink', `row_${hex(spec.opcode)}_copy_mode`, row.copyMode, spec.copyMode);
  assertEqual('downlink', `row_${hex(spec.opcode)}_copy_capacity`, row.copyCapacityBytes, spec.copyCapacityBytes);
  assertEqual('downlink', `row_${hex(spec.opcode)}_dynamic_rule`, row.dynamicRuleId, spec.dynamicRuleId);
  assertEqual('downlink', `row_${hex(spec.opcode)}_dynamic_formula`, row.dynamicFormula, spec.dynamicFormula);
  const symbol = zoned.symbolExact(spec.symbol, spec.address);
  assertEqual('downlink', `binary_${hex(spec.opcode)}_size`, symbol.size, spec.size);
  const span = zoned.readVirtual(spec.address, spec.size, `downlink_${spec.symbol}`);
  assertEqual('downlink', `binary_${hex(spec.opcode)}_sha`, sha256(span), spec.sha256);
  return {
    opcode: hex(spec.opcode, 4),
    opcodeValue: spec.opcode,
    symbol: spec.symbol,
    address: hex(spec.address),
    size: spec.size,
    spanSha256: spec.sha256,
    headerMode: spec.headerMode,
    headerLength: spec.headerLength,
    wireTotalBytes: spec.wireTotalBytes,
    payloadBytes: spec.payloadBytes,
    copyCapacityBytes: spec.copyCapacityBytes,
    dynamicRuleId: spec.dynamicRuleId,
    dynamicFormula: spec.dynamicFormula,
    directCallerSites: row.directCallerSites,
  };
});

for (const row of verifiedDownlinks) {
  for (const caller of row.directCallerSites) {
    const site = parseHex(caller.site);
    assertEqual(
      'downlink',
      `caller_${row.opcode}_${caller.site}`,
      zoned.callTargetAt(site),
      row.opcodeValue === 0x197 ? 0x080b084c : parseHex(row.address),
    );
  }
}

const dynamicQuestRules = e95DownlinkRegistry.dynamicLengthRules.filter((entry) => entry.opcodeValue >= 0x190 && entry.opcodeValue <= 0x19e);
assertEqual('downlink', 'dynamic_quest_rule_count', dynamicQuestRules.length, 6);
const dynamicCapacityRows = e95DownlinkRegistry.dynamicFormulaCapacityChecks.filter((entry) => parseHex(entry.opcode) >= 0x190 && parseHex(entry.opcode) <= 0x19e);
assertEqual('downlink', 'dynamic_capacity_rows_count', dynamicCapacityRows.length, 6);
for (const rule of dynamicQuestRules) {
  const row = verifiedDownlinks.find((entry) => entry.opcodeValue === rule.opcodeValue);
  const capacity = dynamicCapacityRows.find((entry) => entry.ruleId === rule.id);
  assertEqual('downlink', `rule_${rule.id}_symbol`, rule.symbol, row.symbol);
  assertEqual('downlink', `rule_${rule.id}_formula`, rule.formula, row.dynamicFormula);
  assertEqual('downlink', `rule_${rule.id}_capacity`, capacity.copyCapacityBytes, row.copyCapacityBytes);
  assertEqual('downlink', `rule_${rule.id}_base_fits`, capacity.baseFitsCopyCapacity, true);
  assertEqual('downlink', `rule_${rule.id}_max_exceeds`, capacity.naturalMaxExceedsCopyCapacity, true);
  assert('downlink', `rule_${rule.id}_max_gt_capacity`, capacity.naturalMaxDeclaredLengthBytes > capacity.copyCapacityBytes, `${capacity.naturalMaxDeclaredLengthBytes} > ${capacity.copyCapacityBytes}`);
  const constructorBytes = zoned.readVirtual(parseHex(row.address), row.size, `dynamic_${rule.id}`).toString('hex');
  assertContains('downlink', `rule_${rule.id}_anchor`, constructorBytes, rule.anchorHex);
}

const uplinkSpecs = [
  { opcode: 0x8385, symbol: 'DoUpRequestProvideQuestList' },
  { opcode: 0x8386, symbol: 'DoUpRequestProvideQuestDetail' },
  { opcode: 0x8387, symbol: 'DoUpRegisterProvideQuest' },
  { opcode: 0x8388, symbol: 'DoUpCloseProvideQuest' },
  { opcode: 0x8389, symbol: 'DoUpQuestStepAnswer' },
  { opcode: 0x838a, symbol: 'DoUpStopQuestStep' },
  { opcode: 0x838b, symbol: 'DoUpQuestCmd' },
].map((spec) => {
  const fn = functions[spec.symbol];
  assert('uplink', `function_present_${spec.symbol}`, Boolean(fn), spec.symbol);
  return {
    ...spec,
    address: parseHex(fn.address),
    size: fn.size,
    sha256: fn.sha256,
  };
});

assertEqual('uplink', 'process_count', Object.keys(e85Registry.processes).length, 3);
assertDeepEqual('uplink', 'process_names', Object.keys(e85Registry.processes), ['accountd', 'gamed', 'zoned']);
assertEqual('uplink', 'accountd_registered_count', e85Registry.processes.accountd.registered.length, 4);
assertEqual('uplink', 'gamed_registered_count', e85Registry.processes.gamed.registered.length, 60);
assertEqual('uplink', 'zoned_registered_count', e85Registry.processes.zoned.registered.length, 231);

for (const processName of ['accountd', 'gamed', 'zoned']) {
  const processInfo = e85Registry.processes[processName];
  assertDeepEqual('uplink', `${processName}_default_unknown`, processInfo.defaultAction, {
    behavior: 'unknown',
    handlers: ['DoUpUnknown'],
  });
  const elf = processName === 'accountd' ? accountd : processName === 'gamed' ? gamed : zoned;
  const dispatch = dispatchFunctions[processName];
  assertEqual('uplink', `${processName}_dispatch`, processInfo.dispatchFunction.name, 'interpret_single');
  assertEqual('uplink', `${processName}_dispatch_address`, hex(processInfo.dispatchFunction.address), dispatch.address);
  assertEqual('uplink', `${processName}_dispatch_size`, processInfo.dispatchFunction.symbolSize, dispatch.size);
  assertEqual('uplink', `${processName}_dispatch_sha`, processInfo.dispatchFunction.symbolSpanSha256, dispatch.sha256);
  assertEqual('uplink', `${processName}_dispatch_first16`, processInfo.dispatchFunction.entryFirst16Hex, dispatch.entryFirst16Hex);
  const unknown = elf.symbolExact('DoUpUnknown');
  assertEqual('uplink', `${processName}_unknown_handler_present`, typeof unknown.address, 'number');
}

for (const processName of ['accountd', 'gamed']) {
  const rows = e85Registry.processes[processName].registered.filter((entry) => entry.opcodeValue >= 0x8385 && entry.opcodeValue <= 0x838b);
  assertEqual('uplink', `${processName}_no_quest_opcode`, rows.length, 0);
}

const zonedQuestUplinks = e85Registry.processes.zoned.registered.filter((entry) => entry.opcodeValue >= 0x8385 && entry.opcodeValue <= 0x838b);
assertEqual('uplink', 'zoned_quest_uplink_rows', zonedQuestUplinks.length, 7);
assertDeepEqual('uplink', 'zoned_quest_opcodes', zonedQuestUplinks.map((entry) => entry.opcodeValue).sort((a, b) => a - b), uplinkSpecs.map((spec) => spec.opcode));

const verifiedUplinks = uplinkSpecs.map((spec) => {
  const row = zonedQuestUplinks.find((entry) => entry.opcodeValue === spec.opcode);
  assert('uplink', `row_${hex(spec.opcode, 4)}`, Boolean(row), 'registry row');
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_behavior`, row.behavior, 'dispatch');
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_chain_kind`, row.chainKind, 'direct');
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_handler_count`, row.handlers.length, 1);
  const handler = row.handlers[0];
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_handler_name`, handler.name, spec.symbol);
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_handler_address`, handler.address, spec.address);
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_handler_size`, handler.symbolSize, spec.size);
  assertEqual('uplink', `row_${hex(spec.opcode, 4)}_handler_sha`, handler.symbolSpanSha256, spec.sha256);
  assertEqual('uplink', `function_${spec.symbol}_sha`, functions[spec.symbol].sha256, spec.sha256);
  return {
    opcode: hex(spec.opcode, 4),
    opcodeValue: spec.opcode,
    symbol: spec.symbol,
    address: hex(spec.address),
    size: spec.size,
    spanSha256: spec.sha256,
  };
});

for (const [id, processName, site, targetName, expectedAddress] of [
  ['zoned_dispatch_unknown_call', 'zoned', 0x0806ad59, 'DoUpUnknown', 0x0806b49c],
  ['gamed_dispatch_unknown_call', 'gamed', 0x0805078d, 'DoUpUnknown', 0x08050d30],
  ['accountd_dispatch_unknown_call', 'accountd', 0x0804bba1, 'DoUpUnknown', 0x0804bcb4],
]) {
  const elf = processName === 'accountd' ? accountd : processName === 'gamed' ? gamed : zoned;
  const actual = elf.callTargetAt(site);
  assertEqual('uplink', id, actual, expectedAddress);
  assertEqual('uplink', `${id}_symbol`, elf.symbolExact(targetName, expectedAddress).address, expectedAddress);
}

const clientBuilders = [
  {
    opcode: 0x8385, command: 'questgrade', address: 0x004544c0, size: 90,
    sha256: 'e1c0c16552be5c0cd756c4e7f4e4cbd228156be32d6714f6932739bd210d2ea6',
    declared: 6, pushLength: 10, payloadCapacityBytes: 2, initializedPayloadBytes: 1,
    payloadPatterns: ['88 44 24 0c'], callers: [0x0047d491, 0x00488488],
  },
  {
    opcode: 0x8386, command: 'questid', address: 0x00454520, size: 90,
    sha256: 'c60d051fa42e768de5355dca658c63f559f818a5002c6b3ad0c6e755ad85cf40',
    declared: 8, pushLength: 12, payloadCapacityBytes: 4, initializedPayloadBytes: 4,
    payloadPatterns: ['89 44 24 0c'], callers: [0x0047d49f, 0x004884ea],
  },
  {
    opcode: 0x8387, command: 'regquest', address: 0x00454580, size: 90,
    sha256: 'dda14cbbc39adec373a91cec75b2fc8eeda6a2002ad7c179c0ad6f142b335035',
    declared: 12, pushLength: 16, payloadCapacityBytes: 8, initializedPayloadBytes: 4,
    payloadPatterns: ['89 44 24 0c'], callers: [0x0047d4ad, 0x0048854c],
  },
  {
    opcode: 0x8388, command: 'close', address: 0x004545e0, size: 82,
    sha256: 'e818f5b04791333069d8168766e1c3e63fcc96b2dbca027322893b476231d4b5',
    declared: 6, pushLength: 10, payloadCapacityBytes: 2, initializedPayloadBytes: 0,
    payloadPatterns: [], callers: [0x0047d4bb, 0x00488591],
  },
  {
    opcode: 0x8389, command: 'answer', address: 0x00454640, size: 90,
    sha256: '0c0d85edb53b647d903c0dc074ce88647acb4d6a59a58593015ea7ebe5036826',
    declared: 12, pushLength: 16, payloadCapacityBytes: 8, initializedPayloadBytes: 4,
    payloadPatterns: ['89 44 24 0c'], callers: [0x0047d4c9, 0x00488605],
  },
  {
    opcode: 0x838a, command: 'stop', address: 0x004546a0, size: 80,
    sha256: 'fb57a22b4d9d02a327b2de00aaffa4b17cb652ad6c00e3f5200165ff0a0ce1b6',
    declared: 4, pushLength: 8, payloadCapacityBytes: 0, initializedPayloadBytes: 0,
    payloadPatterns: [], callers: [0x0047d4d2, 0x00488627],
  },
  {
    opcode: 0x838b, command: 'clear', address: 0x00454700, size: 114,
    sha256: 'd661990a76d62b3c4eb221be5feef2f106c60f8f43fca030510164fac49fec77',
    declared: 20, pushLength: 24, payloadCapacityBytes: 16, initializedPayloadBytes: 16,
    payloadPatterns: ['89 44 24 0c', '89 4c 24 10', '89 54 24 14', '89 44 24 18'],
    callers: [0x0048868b],
  },
].map((builder) => {
  const span = client.readVirtual(builder.address, builder.size, `client_builder_${builder.opcode.toString(16)}`);
  const spanHex = span.toString('hex');
  const digest = sha256(span);
  assertEqual('client-builder', `builder_${hex(builder.opcode)}_sha`, digest, builder.sha256);
  assertEqual('client-builder', `builder_${hex(builder.opcode)}_declared_plus_four`, builder.pushLength, builder.declared + 4);
  assertEqual('client-builder', `builder_${hex(builder.opcode)}_payload_math`, builder.payloadCapacityBytes, builder.declared - 4);
  assertContains('client-builder', `builder_${hex(builder.opcode)}_magic`, spanHex, '66 c7 44 24 04 8c b3');
  assertContains(
    'client-builder',
    `builder_${hex(builder.opcode)}_declared`,
    spanHex,
    `66 c7 44 24 06 ${builder.declared.toString(16).padStart(2, '0')} 00`,
  );
  assertContains(
    'client-builder',
    `builder_${hex(builder.opcode)}_opcode`,
    spanHex,
    [
      '66 c7 44 24 08',
      (builder.opcode & 0xff).toString(16).padStart(2, '0'),
      (builder.opcode >> 8).toString(16).padStart(2, '0'),
    ].join(' '),
  );
  assertContains('client-builder', `builder_${hex(builder.opcode)}_timecode_store`, spanHex, '66 89 44 24 0a');
  assertContains(
    'client-builder',
    `builder_${hex(builder.opcode)}_push_length`,
    spanHex,
    `6a ${builder.pushLength.toString(16).padStart(2, '0')} 8d 44 24 08 50 ff 52 04`,
  );
  for (const [index, pattern] of builder.payloadPatterns.entries()) {
    assertContains('client-builder', `builder_${hex(builder.opcode)}_payload_write_${index}`, spanHex, pattern);
  }
  const initializedBytesFromPatterns = builder.payloadPatterns.reduce(
    (sum, pattern) => sum + (pattern.startsWith('88 ') ? 1 : 4),
    0,
  );
  assertEqual(
    'client-builder',
    `builder_${hex(builder.opcode)}_payload_pattern_byte_sum`,
    initializedBytesFromPatterns,
    builder.initializedPayloadBytes,
  );
  for (const pattern of builder.payloadPatterns) {
    assertEqual(
      'client-builder',
      `builder_${hex(builder.opcode)}_payload_write_once_${pattern.replaceAll(' ', '_')}`,
      spanHex.split(pattern.replaceAll(' ', '')).length - 1,
      1,
    );
  }
  if (builder.payloadPatterns.length === 0) {
    assert('client-builder', `builder_${hex(builder.opcode)}_no_payload_write`, !/(?:88|89) 44 24 0c/u.test(spanHex.replace(/../gu, '$& ')), 'no payload store at stack +0x0c');
  }
  for (const site of builder.callers) {
    assertEqual(
      'client-builder',
      `builder_${hex(builder.opcode)}_caller_${hex(site)}`,
      client.directCallTargetAt(site),
      builder.address,
    );
  }
  return {
    opcode: hex(builder.opcode, 4),
    opcodeValue: builder.opcode,
    command: builder.command,
    address: hex(builder.address),
    size: builder.size,
    spanSha256: digest,
    declaredLengthBytes: builder.declared,
    pushedWireBytes: builder.pushLength,
    expectedPayloadCapacityBytes: builder.payloadCapacityBytes,
    initializedPayloadBytes: builder.initializedPayloadBytes,
    uninitializedPayloadBytes: builder.payloadCapacityBytes - builder.initializedPayloadBytes,
    callerSites: builder.callers.map((site) => hex(site)),
  };
});

const clientCommandStrings = {
  questgrade: 0x007ffdf0,
  questid: 0x007ffde8,
  regquest: 0x007ffddc,
  close: 0x007ffdd4,
  answer: 0x007ffdcc,
  stop: 0x007ffdc4,
  clear: 0x007ffdbc,
  whitespace: 0x007ffb68,
  empty: 0x007ffb6a,
};
const clientCommandStringValues = {
  questgrade: client.readCString(clientCommandStrings.questgrade),
  questid: client.readCString(clientCommandStrings.questid),
  regquest: client.readCString(clientCommandStrings.regquest),
  close: client.readCString(clientCommandStrings.close),
  answer: client.readCString(clientCommandStrings.answer),
  stop: client.readCString(clientCommandStrings.stop),
  clear: client.readCString(clientCommandStrings.clear),
  whitespace: client.readCString(clientCommandStrings.whitespace),
  empty: client.readCString(clientCommandStrings.empty),
};
assertDeepEqual('client-command', 'command_strings', clientCommandStringValues, {
  questgrade: 'questgrade',
  questid: 'questid',
  regquest: 'regquest',
  close: 'close',
  answer: 'answer',
  stop: 'stop',
  clear: 'clear',
  whitespace: ' \t',
  empty: '',
});

const clientCommandParserAddress = 0x004883e0;
const clientCommandParserSize = 0x2b8;
const clientCommandParserSpan = client.readVirtual(clientCommandParserAddress, clientCommandParserSize, 'client_command_parser');
const clientCommandParserHex = clientCommandParserSpan.toString('hex');
for (const [name, address] of Object.entries(clientCommandStrings)) {
  assertContains('client-command', `parser_references_${name}`, clientCommandParserHex, cStringAddressBytes(address));
}
assertContains('client-command', 'parser_questgrade_range_1_6', clientCommandParserHex, '83 f8 01 0f 8c 14 02 00 00 83 f8 06 0f 8f 0b 02 00 00 50 8b cb e8 33 c0 fc ff');
assertContains('client-command', 'parser_close_boolean_one', clientCommandParserHex, '6a 01 8b cb e8 4a c0 fc ff');
assertContains('client-command', 'parser_answer_range_1_5', clientCommandParserHex, '83 f8 01 0f 8c 97 00 00 00 83 f8 05 0f 8f 8e 00 00 00 50 8b cb e8 36 c0 fc ff');
assertContains('client-command', 'parser_stop_call', clientCommandParserHex, '85 c0 75 0f 8b cb e8 74 c0 fc ff');
assertContains('client-command', 'parser_clear_args_1_quest_0_0', clientCommandParserHex, '6a 00 6a 00 50 6a 01 8b cb e8 70 c0 fc ff');
assertContains('client-command', 'parser_epilogue', clientCommandParserHex, '5f 5e 5d 5b 59 c2 08 00');
assertEqual('client-command', 'parser_entry_caller', client.directCallTargetAt(0x00482a01), clientCommandParserAddress);

const clientDispatchHandlerAddress = 0x0045e603;
const clientDispatchHandlerSpan = client.readVirtual(clientDispatchHandlerAddress, 128, 'client_dispatch_handler');
assertContains('client-command', 'client_dispatch_table_lookup', clientDispatchHandlerSpan.toString('hex'), '8b b4 24 b4 0e 00 00 33 d2 8a 90 90 ff 45 00 ff 24 95 7c fd 45 00');
const clientSelectorTableAddress = 0x0045ff90;
const clientJumpTableAddress = 0x0045fd7c;
const clientJumpTableEntries = 133;
const clientSharedEpilogueAddress = 0x0045fa32;
const clientSharedEpilogueHex = '5f5e5d5b81c4980e0000c21400';
const clientSelectorSpan = client.readVirtual(clientSelectorTableAddress + (0x190 - 0xf2), 13, 'client_selector_quest_range');
assertEqual('client-command', 'client_quest_selectors_190_to_19c', clientSelectorSpan.toString('hex'), '68696a6b6c6d6e6f7071727374');
assertEqual('client-command', 'client_quest_19d_selector', client.readVirtual(clientSelectorTableAddress + (0x19d - 0xf2), 1, 'client_selector_19d')[0], 132);
assertEqual('client-command', 'client_quest_19e_selector', client.readVirtual(clientSelectorTableAddress + (0x19e - 0xf2), 1, 'client_selector_19e')[0], 132);
assertEqual('client-command', 'client_selectors_19d_19e_inside_jump_table', 132 < clientJumpTableEntries, true);
assertEqual('client-command', 'client_19d_19e_slot', clientJumpTableAddress + 132 * 4, 0x0045ff8c);
assertEqual('client-command', 'client_19d_19e_slot_target', client.readVirtual(clientJumpTableAddress + 132 * 4, 4, 'client_jump_132').readUInt32LE(0), clientSharedEpilogueAddress);
assertEqual('client-command', 'client_19d_19e_target_shared_epilogue', client.readVirtual(clientSharedEpilogueAddress, 13, 'client_shared_epilogue').toString('hex'), clientSharedEpilogueHex);
assertEqual('client-command', 'client_selector_table_starts_after_jump_table', clientSelectorTableAddress, clientJumpTableAddress + clientJumpTableEntries * 4);
assertEqual('client-command', 'client_selector_table_starts_after_shared_slot', clientSelectorTableAddress, 0x0045ff90);

const clientTrampolines = [0x45f6f8, 0x45f714, 0x45f730, 0x45f74c, 0x45f768, 0x45f784, 0x45f7a0, 0x45f7bc, 0x45f7d8, 0x45f7f4, 0x45f810, 0x45f82c, 0x45f848];
const clientTrampolineTargets = [0x44ec30, 0x44ec50, 0x44ec70, 0x610840, 0x44ec90, 0x44ed40, 0x44edc0, 0x44ee00, 0x44ee30, 0x44ee80, 0x44ef10, 0x44ef50, 0x610840];
assertDeepEqual(
  'client-command',
  'client_quest_jump_targets',
  clientTrampolines.map((trampoline) => client.readVirtual(clientJumpTableAddress + (clientTrampolines.indexOf(trampoline) + 104) * 4, 4, `client_jump_${trampoline.toString(16)}`).readUInt32LE(0)),
  clientTrampolines,
);
for (const [index, trampoline] of clientTrampolines.entries()) {
  assertEqual('client-command', `client_trampoline_${index}_target`, client.directCallTargetAt(trampoline), clientTrampolineTargets[index]);
}

assertContains('client-command', 'client_registry_maps_10a_to_19d', client.readVirtual(0x00456853, 24, 'client_registry_10a_19d').toString('hex'), 'c7 84 24 38 01 00 00 0a 01 00 00 c7 84 24 3c 01 00 00 9d 01 00 00');
assertContains('client-command', 'client_registry_maps_10b_to_19e', client.readVirtual(0x00456870, 24, 'client_registry_10b_19e').toString('hex'), 'c7 84 24 44 01 00 00 0b 01 00 00 c7 84 24 48 01 00 00 9e 01 00 00');

const bitMasks = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80];

function questBitLocation(questId) {
  if (!Number.isInteger(questId) || questId <= 0 || questId > 0x800) {
    return { assertFailure: true, byteIndex: -1, bitIndex: -1 };
  }
  const zeroBased = questId - 1;
  return { assertFailure: false, byteIndex: zeroBased >>> 3, bitIndex: zeroBased & 7 };
}

function createCompletedBitmap(questIds) {
  const bytes = Buffer.alloc(256);
  for (const questId of questIds) {
    const location = questBitLocation(questId);
    if (!location.assertFailure) bytes[location.byteIndex] |= bitMasks[location.bitIndex];
  }
  return bytes;
}

function modelIsQuestCompleted(bitmap, questId) {
  const location = questBitLocation(questId);
  if (location.assertFailure) return { assertFailure: true, completed: false };
  return {
    assertFailure: false,
    completed: Boolean(bitmap[location.byteIndex] & bitMasks[location.bitIndex]),
  };
}

function modelIsQuestInstant(questId) {
  return questId > 0x800;
}

function slotIndexAcceptedByOriginal(index) {
  return !(index > 12);
}

function setRunningSlot(slots, index, key) {
  if (!slotIndexAcceptedByOriginal(index)) return { accepted: false, slots: [...slots], writtenOffset: null };
  const copy = [...slots];
  const targetOffset = 0xf320 + index * 4;
  if (index >= 0 && index < 12) copy[index] = key;
  return { accepted: true, slots: copy, writtenOffset: targetOffset };
}

function clearRunningSlot(slots, index) {
  return setRunningSlot(slots, index, 0);
}

function runningQuestIndex(slots, questId) {
  for (let index = 0; index < 12; index += 1) {
    const key = slots[index] ?? 0;
    if (Math.floor(key / 1000) === questId) return index;
  }
  return -1;
}

function clearRunningQuest(slots, questId) {
  const nextSlots = Array.from({ length: 12 }, (_, index) => slots[index] ?? 0);
  const clearedQuestIds = [];
  for (let index = 0; index < 12; index += 1) {
    const key = nextSlots[index];
    if (key === 0) break;
    const keyQuestId = Math.floor(key / 1000);
    if (questId === 0 || keyQuestId === questId) {
      clearedQuestIds.push(keyQuestId);
      nextSlots[index] = 0;
    }
  }
  return { slots: nextSlots, clearedCount: clearedQuestIds.length, clearedQuestIds };
}

function modelBitflagAndIdx(index, mask) {
  if (!Number.isInteger(index) || index < 1 || index > 32) return 0;
  return (((Number(mask) >>> 0) >>> (index - 1)) & 1) === 1 ? 1 : 0;
}

function modelCheckQuestCondition(record, player, isCompleted) {
  if (player.level < record.minLevel || player.level > record.maxLevel) return 1;
  if (modelBitflagAndIdx(player.race, record.raceMask) !== 1) return 2;
  if (modelBitflagAndIdx(player.classId, record.classMask) !== 1) return 3;
  if (record.preQuestId !== 0 && isCompleted(record.preQuestId) !== 1) return 4;
  return 0;
}

function modelIsValidInputItem(targetPairs, providedPairs) {
  const firstMatch = providedPairs[0].itemId === targetPairs[0].itemId &&
    providedPairs[0].count >= targetPairs[0].count &&
    providedPairs[1].itemId === targetPairs[1].itemId &&
    providedPairs[1].count >= targetPairs[1].count;
  const swappedMatch = providedPairs[0].itemId === targetPairs[1].itemId &&
    providedPairs[0].count >= targetPairs[1].count &&
    providedPairs[1].itemId === targetPairs[0].itemId &&
    providedPairs[1].count >= targetPairs[0].count;
  return firstMatch || swappedMatch;
}

function modelIsMatchedStepInput({ questerId, step, inputType, input = {} }) {
  if (inputType > 4) {
    if (step.inputType !== inputType) return 0;
    if (inputType === 7) {
      if (input.firstItemId !== step.answer1 && input.firstItemId !== step.answer3) return 0;
      const targetPairs = [
        { itemId: step.answer1, count: step.answer2 },
        { itemId: step.answer3, count: step.answer4 },
      ];
      const countFor = input.inventoryCount ?? (() => 0);
      const providedPairs = [
        { itemId: step.answer1, count: countFor(step.answer1) },
        { itemId: step.answer3, count: countFor(step.answer3) },
      ];
      return modelIsValidInputItem(targetPairs, providedPairs) ? 1 : 0;
    }
    if (inputType === 8) {
      const tuple = input.tuple ?? [];
      return tuple[0] === step.answer1 && tuple[1] === step.answer2 && tuple[2] === step.answer3 ? 1 : 0;
    }
    if (inputType === 9) return input.level === step.answer1 ? 1 : 0;
    return 1;
  }
  if (questerId !== step.questerId) return 0;
  if (inputType === 1) {
    if (step.inputType === 1) return 1;
    if (step.inputType === 2 || step.inputType === 3 || step.inputType === 4) return 2;
    return 0;
  }
  if (step.inputType !== inputType) return 0;
  if (inputType === 2) {
    if (step.answer1 === 0) return 1;
    const answer = (input.answer ?? 0) >>> 0;
    if (answer > 5) return 0;
    const stepDwords = [step.questionTextId, step.answer1, step.answer2, step.answer3, step.answer4, step.answer5];
    return stepDwords[answer] !== 0 ? 1 : 0;
  }
  if (inputType === 3) {
    const targetPairs = [
      { itemId: step.answer1, count: step.answer2 },
      { itemId: step.answer3, count: step.answer4 },
    ];
    const providedPairs = input.pairs ?? [];
    if (providedPairs.length < 2) return 2;
    return modelIsValidInputItem(targetPairs, providedPairs) ? 1 : 2;
  }
  if (inputType === 4) return input.money === step.answer1 ? 1 : 2;
  return 0;
}

function modelMoneyInput({ step, money, copperThreeValue, inventorySlots }) {
  const events = [];
  if (copperThreeValue !== 0) {
    const matched = modelIsMatchedStepInput({
      questerId: step.questerId,
      step,
      inputType: 4,
      input: { money },
    });
    events.push({ kind: 'process-stepinput', inputType: 4 });
    events.push({ kind: 'resend-item-temp-slot' });
    return { result: 1, submittedType: 4, matched, events };
  }
  const pairs = [];
  for (let index = 0; index < 8 && pairs.length < 2; index += 1) {
    const slot = inventorySlots[index];
    if (slot && slot.type === 10) pairs.push({ itemId: slot.itemId, count: slot.count });
  }
  const matched = pairs.length > 0
    ? modelIsMatchedStepInput({
      questerId: step.questerId,
      step,
      inputType: 3,
      input: { pairs: pairs.length === 1 ? [pairs[0], { itemId: 0, count: 0 }] : pairs },
    })
    : 0;
  if (pairs.length > 0) events.push({ kind: 'process-stepinput', inputType: 3 });
  return { result: 1, submittedType: pairs.length > 0 ? 3 : null, matched, events, pairs };
}

function modelRegisterQuestMmm({ step, runningIndex, killSlots, goalSlots, findNpcSpawn = () => null }) {
  const typeValue = (runningIndex + 1) & 0xff;
  if (step.inputType === 8) {
    const slotIndex = killSlots.findIndex((slot) => slot.type === 0);
    if (slotIndex === -1) return { ok: false, family: 'kill', reason: 'kill-slots-full' };
    killSlots[slotIndex] = { type: typeValue, count: 0 };
    return { ok: true, family: 'kill', slotIndex, typeValue };
  }
  const slotIndex = goalSlots.findIndex((slot) => slot.type === 0);
  if (slotIndex === -1) return { ok: false, family: 'goal', reason: 'goal-slots-full' };
  let coords;
  if (step.inputType === 6) {
    const npcSpawn = findNpcSpawn(step.answer1);
    if (!npcSpawn) return { ok: false, family: 'goal', reason: 'npc-spawn-not-found' };
    coords = { x: npcSpawn.x, y: npcSpawn.y, z: npcSpawn.z, radius: step.answer2 };
  } else {
    coords = { x: step.answer1, y: step.answer2, z: step.answer3, radius: step.answer4 };
  }
  goalSlots[slotIndex] = { type: typeValue, ...coords };
  return { ok: true, family: 'goal', slotIndex, coords, typeValue };
}

function modelKillNpc({ mobId, killSlots, runningSlots, findStep }) {
  for (let index = 0; index < 3; index += 1) {
    const slot = killSlots[index];
    if (!slot || slot.type === 0) continue;
    const runningKey = runningSlots[slot.type - 1] ?? 0;
    const step = findStep(runningKey);
    if (!step || step.inputType !== 8) continue;
    if (mobId < step.answer1 || mobId > step.answer2) continue;
    slot.count = (slot.count + 1) & 0xff;
    if (slot.count < (step.answer3 >>> 0)) continue;
    const tuple = [step.answer1, step.answer2, step.answer3];
    const events = [{ kind: 'process-stepinput', inputType: 8 }];
    slot.type = 0;
    slot.count = 0;
    events.push({ kind: 'clear-kill-slot' });
    return { triggered: true, slotIndex: index, tuple, events };
  }
  return { triggered: false, slotIndex: -1 };
}

function modelGotoMatch({ goalSlot, point }) {
  const dx = point.x - goalSlot.x;
  const dy = point.y - goalSlot.y;
  const dz = point.z - goalSlot.z;
  return dx * dx + dy * dy + dz * dz < goalSlot.radius * goalSlot.radius;
}

function modelGotoInput({ point, goalSlots, runningSlots, findStep }) {
  for (let index = 0; index < 2; index += 1) {
    const slot = goalSlots[index];
    if (!slot || slot.type === 0) continue;
    const runningKey = runningSlots[slot.type - 1] ?? 0;
    const step = findStep(runningKey);
    if (!step || (step.inputType !== 5 && step.inputType !== 6)) continue;
    if (!modelGotoMatch({ goalSlot: slot, point })) continue;
    const events = [{ kind: 'process-stepinput', inputType: step.inputType }, { kind: 'clear-goal-slot' }];
    goalSlots[index] = { type: 0, x: 0, y: 0, z: 0, radius: 0 };
    return { triggered: true, slotIndex: index, inputType: step.inputType, events };
  }
  return { triggered: false, slotIndex: -1, events: [] };
}

function modelProviderList({ records, player, isCompleted, isRunning }) {
  const selected = [];
  const skipped = [];
  let capSkipped = 0;
  for (const record of records) {
    let reason = null;
    if (record.questId > 0x800) reason = 'instant';
    else if (record.provideType !== 1) reason = 'provide-type-not-one';
    else if (modelCheckQuestCondition(record, player, isCompleted) !== 0) reason = 'condition';
    else if (isRunning(record.questId) >= 0) reason = 'running';
    else if (!record.repeatable && isCompleted(record.questId)) reason = 'completed';
    if (reason) {
      skipped.push({ questId: record.questId, reason });
      continue;
    }
    if (selected.length >= 64) {
      capSkipped += 1;
      skipped.push({ questId: record.questId, reason: 'cap-64' });
      continue;
    }
    selected.push({
      questId: record.questId,
      titleTextId: record.titleTextId,
      titleBytes: 36,
    });
  }
  const pages = [];
  for (let offset = 0; offset < selected.length; offset += 12) pages.push(selected.slice(offset, offset + 12));
  return {
    selected,
    pages,
    pageLengths: pages.map((page) => page.length),
    capSkipped,
    skipped,
    titleBytes: 36,
    packetCapacityBytes: 504,
    sendCount: pages.length,
    emptyNotSent: pages.length === 0,
  };
}

function modelAutoRegisterQuest({
  records,
  player,
  provideType,
  level,
  isCompleted,
  isRunning,
  setRunning = () => 0,
}) {
  if (provideType !== 2) return { result: 0, reason: 'provide-type-not-two', record: null };
  for (const record of records) {
    if (record.provideType !== 2) continue;
    if (record.provideArg1 !== level) continue;
    if (modelCheckQuestCondition(record, player, isCompleted) !== 0) continue;
    if (isRunning(record.questId) >= 0) continue;
    if (!record.repeatable && isCompleted(record.questId)) continue;
    const slotIndex = setRunning(record);
    if (slotIndex === -1) return { result: 0, reason: 'running-slots-full', record: null };
    return {
      result: 1,
      reason: null,
      record,
      slotIndex,
      startQuestStepId: record.startQuestStepId,
      events: ['request-save', 'send-auto-register'],
    };
  }
  return { result: 0, reason: 'no-eligible-record', record: null };
}

function modelReplaySkippedLevelPayload(levelBytes) {
  return Buffer.from(levelBytes).readUInt32LE(0);
}

function modelProcessStepInput({
  step,
  inputType = step.inputType,
  input = {},
  flag = 0,
  slotKey = step.questId * 1000 + step.stepId,
  runningSlotIndex = 0,
  levelBefore = 0,
  levelAfter = levelBefore,
  newQuest = null,
  findNextStep = () => null,
  killSlots = Array.from({ length: 3 }, () => ({ type: 0, count: 0 })),
  goalSlots = Array.from({ length: 2 }, () => ({ type: 0, x: 0, y: 0, z: 0, radius: 0 })),
  findNpcSpawn = () => null,
  spawn = { state: 0, word6: 0 },
  rewardHooks = {},
}) {
  const events = [];
  if (flag === 1) {
    if (step.inputType === 2) events.push({ kind: 'resend-question', stepId: step.id });
    else if (step.questionTextId !== 0) events.push({ kind: 'say', textId: step.questionTextId });
    if (spawn.state === 0) spawn.state = 2;
    return {
      result: 1,
      nonConsume: true,
      events,
      reward: null,
      slotAfter: slotKey,
      completionWritten: false,
      done: false,
      saved: false,
      skipLevelState: null,
      registration: null,
    };
  }
  events.push({ kind: 'handle-input', inputType });
  events.push({ kind: 'handle-output', outputType: step.outputType });
  const reward = modelApplyQuestReward(step, rewardHooks);
  events.push(...reward.events);
  const skipLevelState = levelAfter > levelBefore
    ? { state: 9, replayFrom: (levelBefore + 1) & 0xff }
    : null;
  const cleanup = () => {
    if (spawn.state === 2 && spawn.word6 === 4) {
      spawn.state = 0;
      events.push({ kind: 'clear-spawn-state' });
    }
    events.push({ kind: 'request-save' });
  };

  if (step.nextStepId <= 9) {
    if (!newQuest) {
      events.push({ kind: 'log-missing-newquest', questId: step.questId });
      return {
        result: 0,
        nonConsume: false,
        events,
        reward,
        slotAfter: slotKey,
        completionWritten: false,
        done: false,
        saved: false,
        skipLevelState,
        registration: null,
      };
    }
    events.push({ kind: 'clear-running-slot', slotKey });
    const completionWritten = step.nextStepId !== 9 && newQuest.questId <= 0x800;
    events.push({ kind: 'send-done', questId: newQuest.questId, completionWritten });
    cleanup();
    return {
      result: 1,
      nonConsume: false,
      events,
      reward,
      slotAfter: 0,
      completionWritten,
      done: true,
      saved: true,
      skipLevelState,
      registration: null,
    };
  }

  let effectiveNextStepId = step.nextStepId;
  if (inputType === 2 && step.answer1 !== 0) {
    effectiveNextStepId = (step.nextStepId + ((input.answer ?? 0) >>> 0) - 1) >>> 0;
  }
  events.push({ kind: 'resolve-next-step', requested: effectiveNextStepId });
  const nextStep = findNextStep(effectiveNextStepId);
  if (!nextStep) {
    events.push({ kind: 'log-invalid-next-step', requested: effectiveNextStepId });
    cleanup();
    return {
      result: 1,
      nonConsume: false,
      events,
      reward,
      slotAfter: slotKey,
      completionWritten: false,
      done: false,
      saved: true,
      skipLevelState,
      registration: null,
      invalidNextStep: true,
    };
  }
  const nextSlotKey = nextStep.questId * 1000 + nextStep.stepId;
  events.push({ kind: 'set-running-slot', slotKey: nextSlotKey });
  events.push({ kind: 'send-next-step', stepId: nextStep.id });
  if (nextStep.inputType === 2) events.push({ kind: 'resend-question', stepId: nextStep.id });
  let registration = null;
  if (nextStep.inputType === 5 || nextStep.inputType === 6 || nextStep.inputType === 8) {
    registration = modelRegisterQuestMmm({
      step: nextStep,
      runningIndex: runningSlotIndex,
      killSlots,
      goalSlots,
      findNpcSpawn,
    });
    events.push({ kind: 'register-mmm', ok: registration.ok, family: registration.family });
  }
  cleanup();
  return {
    result: 1,
    nonConsume: false,
    events,
    reward,
    slotAfter: nextSlotKey,
    completionWritten: false,
    done: false,
    saved: true,
    skipLevelState,
    registration,
  };
}

function modelReplaySkippedLevelUps(currentLevel, firstPendingLevel) {
  const levels = [];
  for (let level = firstPendingLevel; level <= currentLevel; level += 1) levels.push(level);
  return levels;
}

const bitmapFixtures = {
  populatedIds: [1, 8, 1024, 1025, 2048],
  bitmap: createCompletedBitmap([1, 8, 1024, 1025, 2048]),
};
assertDeepEqual(
  'fixture-bitmap',
  'boundary_bits',
  bitmapFixtures.populatedIds.map((id) => modelIsQuestCompleted(bitmapFixtures.bitmap, id)),
  bitmapFixtures.populatedIds.map(() => ({ assertFailure: false, completed: true })),
);
assertDeepEqual('fixture-bitmap', 'bit_one_location', questBitLocation(1), { assertFailure: false, byteIndex: 0, bitIndex: 0 });
assertDeepEqual('fixture-bitmap', 'bit_eight_location', questBitLocation(8), { assertFailure: false, byteIndex: 0, bitIndex: 7 });
assertDeepEqual('fixture-bitmap', 'bit_1025_location', questBitLocation(1025), { assertFailure: false, byteIndex: 128, bitIndex: 0 });
assertDeepEqual('fixture-bitmap', 'bit_2048_location', questBitLocation(2048), { assertFailure: false, byteIndex: 255, bitIndex: 7 });
assertEqual('fixture-bitmap', 'zero_asserts', modelIsQuestCompleted(bitmapFixtures.bitmap, 0).assertFailure, true);
assertEqual('fixture-bitmap', 'over_2048_asserts', modelIsQuestCompleted(bitmapFixtures.bitmap, 2049).assertFailure, true);
assertEqual('fixture-bitmap', 'instant_2048_false', modelIsQuestInstant(2048), false);
assertEqual('fixture-bitmap', 'instant_2049_true', modelIsQuestInstant(2049), true);

const runningFixtureSlots = [100001, 100002, 124003, 125004, 0, 0, 0, 0, 0, 0, 0, 0];
assertEqual('fixture-slots', 'find_quest_124', runningQuestIndex(runningFixtureSlots, 124), 2);
assertEqual('fixture-slots', 'find_quest_125', runningQuestIndex(runningFixtureSlots, 125), 3);
assertEqual('fixture-slots', 'missing_quest_returns_minus_one', runningQuestIndex(runningFixtureSlots, 999), -1);
const clearedRunning = clearRunningQuest(runningFixtureSlots, 100);
assertDeepEqual('fixture-slots', 'clear_leaves_holes_in_place', clearedRunning.slots.slice(0, 5), [0, 0, 124003, 125004, 0]);
assertEqual('fixture-slots', 'clear_returns_cleared_count_model', clearedRunning.clearedCount, 2);
assertDeepEqual('fixture-slots', 'clear_returns_cleared_quest_ids', clearedRunning.clearedQuestIds, [100, 100]);
assertEqual('fixture-slots', 'running_index_zero_matches_first_empty_slot', runningQuestIndex(runningFixtureSlots, 0), 4);
assertEqual('fixture-slots', 'index_12_accepted', slotIndexAcceptedByOriginal(12), true);
assertEqual('fixture-slots', 'index_13_rejected', slotIndexAcceptedByOriginal(13), false);
assertEqual('fixture-slots', 'index_negative_one_wrongly_accepted', slotIndexAcceptedByOriginal(-1), true);
assertEqual('fixture-slots', 'negative_one_written_offset', setRunningSlot(runningFixtureSlots, -1, 100001).writtenOffset, 0xf31c);
assertEqual('fixture-slots', 'replay_skipped_levels', modelReplaySkippedLevelUps(7, 5).join(','), '5,6,7');

const qnaStep = {
  id: 2,
  questId: 100,
  questerId: 50108,
  inputType: 2,
  questionTextId: 900,
  answer1: 5,
  answer2: 6,
  answer3: 7,
  answer4: 8,
  answer5: 9,
};
assertEqual('fixture-input', 'qna_auto_answer1_zero_model', modelIsMatchedStepInput({
  questerId: 50108,
  step: { ...qnaStep, answer1: 0 },
  inputType: 2,
  input: { answer: 99 },
}), 1);
assertEqual('fixture-input', 'qna_answer_zero_aliases_question_text', modelIsMatchedStepInput({
  questerId: 50108,
  step: qnaStep,
  inputType: 2,
  input: { answer: 0 },
}), 1);
assertEqual('fixture-input', 'qna_answer_zero_question_zero_rejected', modelIsMatchedStepInput({
  questerId: 50108,
  step: { ...qnaStep, questionTextId: 0 },
  inputType: 2,
  input: { answer: 0 },
}), 0);
assertEqual('fixture-input', 'qna_answer_one_uses_answer1', modelIsMatchedStepInput({
  questerId: 50108,
  step: qnaStep,
  inputType: 2,
  input: { answer: 1 },
}), 1);
assertEqual('fixture-input', 'qna_answer_six_rejected', modelIsMatchedStepInput({
  questerId: 50108,
  step: qnaStep,
  inputType: 2,
  input: { answer: 6 },
}), 0);
assertEqual('fixture-input', 'qna_quester_mismatch_rejected', modelIsMatchedStepInput({
  questerId: 1,
  step: qnaStep,
  inputType: 2,
  input: { answer: 1 },
}), 0);
assertEqual('fixture-input', 'dclick_step_type_one_returns_one', modelIsMatchedStepInput({
  questerId: 50108,
  step: { ...qnaStep, inputType: 1 },
  inputType: 1,
  input: {},
}), 1);
assertEqual('fixture-input', 'dclick_step_type_two_returns_two', modelIsMatchedStepInput({
  questerId: 50108,
  step: qnaStep,
  inputType: 1,
  input: {},
}), 2);
assertEqual('fixture-input', 'dclick_step_type_five_returns_zero', modelIsMatchedStepInput({
  questerId: 50108,
  step: { ...qnaStep, inputType: 5 },
  inputType: 1,
  input: {},
}), 0);

const itemStep = {
  id: 3,
  questId: 124,
  questerId: 50070,
  inputType: 3,
  questionTextId: 0,
  answer1: 101,
  answer2: 2,
  answer3: 202,
  answer4: 3,
  answer5: 0,
};
assertEqual('fixture-input', 'item_pairs_order_one', modelIsMatchedStepInput({
  questerId: 50070,
  step: itemStep,
  inputType: 3,
  input: { pairs: [{ itemId: 101, count: 2 }, { itemId: 202, count: 3 }] },
}), 1);
assertEqual('fixture-input', 'item_pairs_order_swapped', modelIsMatchedStepInput({
  questerId: 50070,
  step: itemStep,
  inputType: 3,
  input: { pairs: [{ itemId: 202, count: 3 }, { itemId: 101, count: 2 }] },
}), 1);
assertEqual('fixture-input', 'item_pairs_insufficient_count', modelIsMatchedStepInput({
  questerId: 50070,
  step: itemStep,
  inputType: 3,
  input: { pairs: [{ itemId: 101, count: 1 }, { itemId: 202, count: 3 }] },
}), 2);
assertEqual('fixture-input', 'money_exact_match', modelIsMatchedStepInput({
  questerId: 50070,
  step: { ...itemStep, inputType: 4, answer1: 8000 },
  inputType: 4,
  input: { money: 8000 },
}), 1);
assertEqual('fixture-input', 'money_greater_rejected', modelIsMatchedStepInput({
  questerId: 50070,
  step: { ...itemStep, inputType: 4, answer1: 8000 },
  inputType: 4,
  input: { money: 8001 },
}), 2);
assertEqual('fixture-input', 'getitem_counts_meet_requirements', modelIsMatchedStepInput({
  questerId: 50070,
  step: { ...itemStep, inputType: 7, answer1: 10285, answer2: 3, answer3: 10789, answer4: 2 },
  inputType: 7,
  input: { firstItemId: 10285, inventoryCount: (itemId) => (itemId === 10285 ? 4 : 2) },
}), 1);
assertEqual('fixture-input', 'getitem_shortage_rejected', modelIsMatchedStepInput({
  questerId: 50070,
  step: { ...itemStep, inputType: 7, answer1: 10285, answer2: 3, answer3: 10789, answer4: 2 },
  inputType: 7,
  input: { firstItemId: 10285, inventoryCount: (itemId) => (itemId === 10285 ? 2 : 2) },
}), 0);
assertEqual('fixture-input', 'killnpc_exact_tuple', modelIsMatchedStepInput({
  questerId: 0,
  step: { ...itemStep, inputType: 8, questerId: 0, answer1: 10565, answer2: 10567, answer3: 3 },
  inputType: 8,
  input: { tuple: [10565, 10567, 3] },
}), 1);
assertEqual('fixture-input', 'levelup_exact', modelIsMatchedStepInput({
  questerId: 0,
  step: { ...itemStep, inputType: 9, questerId: 0, answer1: 3 },
  inputType: 9,
  input: { level: 3 },
}), 1);
assertEqual('fixture-input', 'gotoarea_and_gotonpc_payload_deferred', [
  modelIsMatchedStepInput({
    questerId: 0,
    step: { ...itemStep, inputType: 5, questerId: 0 },
    inputType: 5,
    input: {},
  }),
  modelIsMatchedStepInput({
    questerId: 0,
    step: { ...itemStep, inputType: 6, questerId: 0 },
    inputType: 6,
    input: {},
  }),
].join(','), '1,1');

const moneyProducerFixture = {
  step: {
    id: 6,
    questId: 124,
    questerId: 50070,
    inputType: 4,
    answer1: 102,
  },
  inventorySlots: Array.from({ length: 8 }, (_, index) => ({ type: 10, itemId: 300 + index, count: index + 1 })),
};
const copperFirst = modelMoneyInput({
  step: moneyProducerFixture.step,
  money: 102,
  copperThreeValue: 102,
  inventorySlots: moneyProducerFixture.inventorySlots,
});
assertEqual('fixture-producer', 'money_producer_coin_path_type4', copperFirst.submittedType, 4);
assertEqual('fixture-producer', 'money_producer_coin_path_matched', copperFirst.matched, 1);
assertDeepEqual('fixture-producer', 'money_producer_coin_path_events', copperFirst.events, [
  { kind: 'process-stepinput', inputType: 4 },
  { kind: 'resend-item-temp-slot' },
]);
const itemFallback = modelMoneyInput({
  step: { ...moneyProducerFixture.step, inputType: 3, answer1: 300, answer2: 1, answer3: 301, answer4: 2 },
  copperThreeValue: 0,
  inventorySlots: moneyProducerFixture.inventorySlots,
});
assertEqual('fixture-producer', 'money_producer_item_path_type3', itemFallback.submittedType, 3);
assertEqual('fixture-producer', 'money_producer_caps_two_pairs', itemFallback.pairs.length, 2);
assertEqual('fixture-producer', 'money_producer_uses_first_two_slots', itemFallback.pairs.map((pair) => pair.itemId).join(','), '300,301');

const killRunningSlots = [100001, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const killStep = {
  id: 4,
  questId: 100,
  stepId: 1,
  inputType: 8,
  answer1: 10565,
  answer2: 10567,
  answer3: 3,
};
const killFindStep = (key) => (key === 100001 ? killStep : null);
const killSlotsFixture = [{ type: 1, count: 0 }, { type: 0, count: 0 }, { type: 0, count: 0 }];
const killOutOfRange = modelKillNpc({
  mobId: 10564,
  killSlots: killSlotsFixture,
  runningSlots: killRunningSlots,
  findStep: killFindStep,
});
assertEqual('fixture-producer', 'kill_out_of_range_ignored', killOutOfRange.triggered, false);
assertEqual('fixture-producer', 'kill_out_of_range_no_count', killSlotsFixture[0].count, 0);
modelKillNpc({
  mobId: 10565,
  killSlots: killSlotsFixture,
  runningSlots: killRunningSlots,
  findStep: killFindStep,
});
assertEqual('fixture-producer', 'kill_min_inclusive_count', killSlotsFixture[0].count, 1);
modelKillNpc({
  mobId: 10567,
  killSlots: killSlotsFixture,
  runningSlots: killRunningSlots,
  findStep: killFindStep,
});
assertEqual('fixture-producer', 'kill_max_inclusive_count', killSlotsFixture[0].count, 2);
const killThird = modelKillNpc({
  mobId: 10566,
  killSlots: killSlotsFixture,
  runningSlots: killRunningSlots,
  findStep: killFindStep,
});
assertEqual('fixture-producer', 'kill_third_triggers', killThird.triggered, true);
assertDeepEqual('fixture-producer', 'kill_trigger_clears_slot', killSlotsFixture[0], { type: 0, count: 0 });
assertDeepEqual('fixture-producer', 'kill_trigger_tuple', killThird.tuple, [10565, 10567, 3]);

const gotoRadius = { x: 10, y: 20, z: 30, radius: 5 };
assertEqual('fixture-producer', 'goto_distance_inside_radius_matches', modelGotoMatch({ goalSlot: gotoRadius, point: { x: 12, y: 23, z: 30 } }), true);
assertEqual('fixture-producer', 'goto_distance_equal_radius_rejected', modelGotoMatch({ goalSlot: gotoRadius, point: { x: 13, y: 24, z: 30 } }), false);
assertEqual('fixture-producer', 'goto_distance_greater_rejected', modelGotoMatch({ goalSlot: gotoRadius, point: { x: 14, y: 24, z: 30 } }), false);

function makeQuestStep(overrides = {}) {
  return {
    id: 1,
    questId: 100,
    questerId: 50070,
    inputType: 2,
    questionTextId: 900,
    answer1: 0,
    answer2: 0,
    answer3: 0,
    answer4: 0,
    answer5: 0,
    outputType: 0,
    replyTextId: 0,
    rewardExp: 0,
    rewardAdvnExp: 0,
    rewardWarExp: 0,
    rewardMoney: 0,
    rewardItem1: 0,
    rewardItem2: 0,
    rewardArt: 0,
    nextStepId: 9,
    ...overrides,
  };
}

function modelGiveQuestRewardItem(step, hooks = {}) {
  const items = [step.rewardItem1, step.rewardItem2].filter((itemId) => itemId !== 0);
  const isLore = hooks.isLore ?? (() => false);
  const dryRun = hooks.dryRun ?? (() => 0);
  const actual = hooks.actual ?? (() => 0);
  const events = [];
  const loreFailure = items.some((itemId) => isLore(itemId));
  if (loreFailure) return { result: 0, events, loreFailure: true, dryRunFailure: false };
  for (const itemId of items) {
    const result = dryRun(itemId);
    events.push({ kind: 'give-item-dry-run', itemId, result });
    if (result === -1) {
      return { result: 0, events, loreFailure: false, dryRunFailure: true };
    }
  }
  for (const itemId of items) {
    const result = actual(itemId);
    events.push({ kind: 'give-item-actual', itemId, result });
  }
  return { result: 1, events, loreFailure: false, dryRunFailure: false };
}

function modelApplyQuestReward(step, hooks = {}) {
  const events = [];
  if (step.replyTextId !== 0) events.push({ kind: 'say', textId: step.replyTextId });
  if (step.rewardExp !== 0) events.push({ kind: 'give-exp', amount: step.rewardExp });
  if (step.rewardMoney !== 0) events.push({ kind: 'give-money', amount: step.rewardMoney });
  let itemResult = null;
  if (step.rewardItem1 !== 0) {
    itemResult = modelGiveQuestRewardItem(step, hooks);
    events.push(...itemResult.events);
  }
  return {
    events,
    itemResult,
    ignoredFields: {
      rewardAdvnExp: step.rewardAdvnExp,
      rewardWarExp: step.rewardWarExp,
      rewardArt: step.rewardArt,
    },
    expGranted: step.rewardExp,
    moneyGranted: step.rewardMoney,
  };
}

const normalRewardStep = makeQuestStep({
  replyTextId: 9100,
  rewardExp: 15,
  rewardAdvnExp: 7,
  rewardWarExp: 8,
  rewardMoney: 80,
  rewardItem1: 111,
  rewardItem2: 222,
  rewardArt: 333,
});
const normalReward = modelApplyQuestReward(normalRewardStep);
assertDeepEqual('fixture-reward', 'normal_reward_event_order', normalReward.events.map((event) => event.kind), [
  'say',
  'give-exp',
  'give-money',
  'give-item-dry-run',
  'give-item-dry-run',
  'give-item-actual',
  'give-item-actual',
]);
assertDeepEqual('fixture-reward', 'normal_reward_items', normalReward.events.filter((event) => event.kind === 'give-item-actual').map((event) => event.itemId), [111, 222]);
assertEqual('fixture-reward', 'normal_reward_item_result', normalReward.itemResult.result, 1);
assertDeepEqual('fixture-reward', 'normal_reward_ignored_fields', normalReward.ignoredFields, {
  rewardAdvnExp: 7,
  rewardWarExp: 8,
  rewardArt: 333,
});

const item2Only = modelApplyQuestReward(makeQuestStep({ rewardItem1: 0, rewardItem2: 222, rewardExp: 10 }));
assertEqual('fixture-reward', 'item2_only_never_calls_reward_item_function', item2Only.itemResult, null);
assertEqual('fixture-reward', 'item2_only_no_item_events', item2Only.events.some((event) => event.kind.startsWith('give-item')), false);

const loreFailure = modelApplyQuestReward(makeQuestStep({
  rewardExp: 15,
  rewardMoney: 80,
  rewardItem1: 111,
  rewardItem2: 222,
}), { isLore: (itemId) => itemId === 222 });
assertEqual('fixture-reward', 'lore_failure_item_result_zero', loreFailure.itemResult.result, 0);
assertEqual('fixture-reward', 'lore_failure_no_item_calls', loreFailure.events.some((event) => event.kind.startsWith('give-item')), false);
assertEqual('fixture-reward', 'lore_failure_exp_money_remain', loreFailure.events.filter((event) => ['give-exp', 'give-money'].includes(event.kind)).length, 2);

const dryRunFailure = modelApplyQuestReward(makeQuestStep({
  rewardExp: 15,
  rewardMoney: 80,
  rewardItem1: 111,
  rewardItem2: 222,
}), { dryRun: (itemId) => (itemId === 222 ? -1 : 0) });
assertEqual('fixture-reward', 'dry_failure_result_zero', dryRunFailure.itemResult.result, 0);
assertEqual('fixture-reward', 'dry_failure_no_actual_calls', dryRunFailure.events.some((event) => event.kind === 'give-item-actual'), false);
assertDeepEqual('fixture-reward', 'dry_failure_events', dryRunFailure.events.filter((event) => event.kind.startsWith('give-item')).map((event) => `${event.kind}:${event.itemId}:${event.result}`), ['give-item-dry-run:111:0', 'give-item-dry-run:222:-1']);
assertEqual('fixture-reward', 'dry_failure_exp_money_remain', dryRunFailure.events.filter((event) => ['give-exp', 'give-money'].includes(event.kind)).length, 2);

const actualFailure = modelApplyQuestReward(makeQuestStep({
  rewardItem1: 111,
  rewardItem2: 222,
}), { actual: (itemId) => (itemId === 222 ? -1 : 0) });
assertEqual('fixture-reward', 'actual_failure_is_ignored', actualFailure.itemResult.result, 1);
assertDeepEqual('fixture-reward', 'actual_failure_still_attempts_both', actualFailure.events.filter((event) => event.kind === 'give-item-actual').map((event) => event.itemId), [111, 222]);

const prefixClearFixture = [100001, 100002, 124003, 125004, 0, 126005, 0, 0, 0, 0, 0, 0];
const prefixCleared = clearRunningQuest(prefixClearFixture, 0);
assertDeepEqual('fixture-slots', 'clear_zero_clears_nonzero_prefix', prefixCleared.slots.slice(0, 7), [0, 0, 0, 0, 0, 126005, 0]);
assertEqual('fixture-slots', 'clear_zero_cleared_count', prefixCleared.clearedCount, 4);
assertDeepEqual('fixture-slots', 'clear_zero_cleared_quest_ids', prefixCleared.clearedQuestIds, [100, 100, 124, 125]);
const missingClearFixture = [100001, 100002, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const missingCleared = clearRunningQuest(missingClearFixture, 999);
assertDeepEqual('fixture-slots', 'clear_missing_quest_preserves_slots', missingCleared.slots.slice(0, 3), [100001, 100002, 0]);
assertEqual('fixture-slots', 'clear_missing_quest_count_zero', missingCleared.clearedCount, 0);
assertDeepEqual('fixture-slots', 'clear_missing_quest_ids_empty', missingCleared.clearedQuestIds, []);
const index12Write = setRunningSlot(missingClearFixture, 12, 777001);
assertEqual('fixture-slots', 'index_12_write_accepted', index12Write.accepted, true);
assertEqual('fixture-slots', 'index_12_overlaps_kill_block_offset', index12Write.writtenOffset, 0xf350);
const index13Write = setRunningSlot(missingClearFixture, 13, 777001);
assertEqual('fixture-slots', 'index_13_write_rejected', index13Write.accepted, false);
assertEqual('fixture-slots', 'index_13_write_no_offset', index13Write.writtenOffset, null);

assertEqual('fixture-condition', 'bitflag_index_zero_rejected', modelBitflagAndIdx(0, 0xffffffff), 0);
assertEqual('fixture-condition', 'bitflag_index_one_reads_lsb', modelBitflagAndIdx(1, 0x00000001), 1);
assertEqual('fixture-condition', 'bitflag_index_32_reads_msb', modelBitflagAndIdx(32, 0x80000000), 1);
assertEqual('fixture-condition', 'bitflag_index_33_rejected', modelBitflagAndIdx(33, 0xffffffff), 0);
const conditionRecord = {
  minLevel: 10,
  maxLevel: 20,
  raceMask: 0x02,
  classMask: 0x80000000,
  preQuestId: 100,
};
const conditionPlayer = { level: 15, race: 2, classId: 32 };
const completedConditionQuests = new Set([100]);
const conditionCompleted = (id) => (completedConditionQuests.has(id) ? 1 : 0);
assertEqual('fixture-condition', 'condition_passes', modelCheckQuestCondition(conditionRecord, conditionPlayer, conditionCompleted), 0);
assertEqual('fixture-condition', 'condition_level_below', modelCheckQuestCondition(conditionRecord, { ...conditionPlayer, level: 9 }, conditionCompleted), 1);
assertEqual('fixture-condition', 'condition_level_above', modelCheckQuestCondition(conditionRecord, { ...conditionPlayer, level: 21 }, conditionCompleted), 1);
assertEqual('fixture-condition', 'condition_level_precedes_race', modelCheckQuestCondition(conditionRecord, { ...conditionPlayer, level: 9, race: 1 }, conditionCompleted), 1);
assertEqual('fixture-condition', 'condition_race_fail', modelCheckQuestCondition(conditionRecord, { ...conditionPlayer, race: 1 }, conditionCompleted), 2);
assertEqual('fixture-condition', 'condition_class_fail', modelCheckQuestCondition(conditionRecord, { ...conditionPlayer, classId: 31 }, conditionCompleted), 3);
assertEqual('fixture-condition', 'condition_pre_quest_fail', modelCheckQuestCondition(conditionRecord, conditionPlayer, () => 0), 4);
assertEqual('fixture-condition', 'condition_zero_pre_quest_skips_completion', modelCheckQuestCondition({ ...conditionRecord, preQuestId: 0 }, conditionPlayer, () => 0), 0);

assertEqual('fixture-input', 'qna_answer_five_allowed', modelIsMatchedStepInput({
  questerId: 50108,
  step: qnaStep,
  inputType: 2,
  input: { answer: 5 },
}), 1);
assertEqual('fixture-input', 'dclick_quester_mismatch_rejected', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...qnaStep, inputType: 1 },
  inputType: 1,
  input: {},
}), 0);
assertEqual('fixture-input', 'gotoarea_skips_quester_check', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 5, questerId: 50070 },
  inputType: 5,
  input: {},
}), 1);
assertEqual('fixture-input', 'gotonpc_skips_quester_check', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 6, questerId: 50070 },
  inputType: 6,
  input: {},
}), 1);
const getitemStep = {
  ...itemStep,
  inputType: 7,
  questerId: 50070,
  answer1: 10285,
  answer2: 3,
  answer3: 10789,
  answer4: 2,
};
const getitemCounts = (itemId) => (itemId === 10285 ? 4 : 2);
assertEqual('fixture-input', 'getitem_skips_quester_check', modelIsMatchedStepInput({
  questerId: 1,
  step: getitemStep,
  inputType: 7,
  input: { firstItemId: 10285, inventoryCount: getitemCounts },
}), 1);
assertEqual('fixture-input', 'getitem_accepts_second_requirement_as_first_input', modelIsMatchedStepInput({
  questerId: 50070,
  step: getitemStep,
  inputType: 7,
  input: { firstItemId: 10789, inventoryCount: getitemCounts },
}), 1);
assertEqual('fixture-input', 'getitem_rejects_unrelated_first_item', modelIsMatchedStepInput({
  questerId: 50070,
  step: getitemStep,
  inputType: 7,
  input: { firstItemId: 9999, inventoryCount: getitemCounts },
}), 0);
assertEqual('fixture-input', 'getitem_ignores_supplied_pair_quantity', modelIsMatchedStepInput({
  questerId: 50070,
  step: getitemStep,
  inputType: 7,
  input: {
    firstItemId: 10285,
    inventoryCount: getitemCounts,
    pairs: [{ itemId: 9999, count: 0 }, { itemId: 8888, count: 0 }],
  },
}), 1);
assertEqual('fixture-input', 'killnpc_skips_quester_check', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 8, questerId: 50070, answer1: 10565, answer2: 10567, answer3: 3 },
  inputType: 8,
  input: { tuple: [10565, 10567, 3] },
}), 1);
assertEqual('fixture-input', 'killnpc_mismatch_returns_zero_not_two', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 8, questerId: 50070, answer1: 10565, answer2: 10567, answer3: 3 },
  inputType: 8,
  input: { tuple: [10565, 10568, 3] },
}), 0);
assertEqual('fixture-input', 'levelup_skips_quester_check', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 9, questerId: 50070, answer1: 3 },
  inputType: 9,
  input: { level: 3 },
}), 1);
assertEqual('fixture-input', 'levelup_mismatch_returns_zero_not_two', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 9, questerId: 50070, answer1: 3 },
  inputType: 9,
  input: { level: 4 },
}), 0);
assertEqual('fixture-input', 'giveitem_quester_check_kept', modelIsMatchedStepInput({
  questerId: 1,
  step: itemStep,
  inputType: 3,
  input: { pairs: [{ itemId: 101, count: 2 }, { itemId: 202, count: 3 }] },
}), 0);
assertEqual('fixture-input', 'money_quester_check_kept', modelIsMatchedStepInput({
  questerId: 1,
  step: { ...itemStep, inputType: 4, answer1: 8000 },
  inputType: 4,
  input: { money: 8000 },
}), 0);

assertEqual('fixture-producer', 'money_producer_coin_result_one', copperFirst.result, 1);
const noCopperNoItems = modelMoneyInput({
  step: moneyProducerFixture.step,
  copperThreeValue: 0,
  inventorySlots: Array.from({ length: 8 }, () => ({ type: 1, itemId: 1, count: 1 })),
});
assertEqual('fixture-producer', 'money_producer_no_slots_result_one', noCopperNoItems.result, 1);
assertEqual('fixture-producer', 'money_producer_no_slots_no_submit', noCopperNoItems.submittedType, null);
assertDeepEqual('fixture-producer', 'money_producer_no_slots_no_events', noCopperNoItems.events, []);
const nineType10Slots = Array.from({ length: 9 }, (_, index) => ({ type: 10, itemId: 400 + index, count: 1 }));
const moneySlotWindow = modelMoneyInput({
  step: { ...moneyProducerFixture.step, inputType: 3, answer1: 400, answer2: 1, answer3: 401, answer4: 1 },
  copperThreeValue: 0,
  inventorySlots: nineType10Slots,
});
assertEqual('fixture-producer', 'money_producer_scans_first_eight_only', moneySlotWindow.pairs.length, 2);
assertDeepEqual('fixture-producer', 'money_producer_window_items', moneySlotWindow.pairs.map((pair) => pair.itemId), [400, 401]);
assertEqual('fixture-producer', 'money_producer_fallback_matched', moneySlotWindow.matched, 1);

const killSlotFactory = () => Array.from({ length: 3 }, () => ({ type: 0, count: 0 }));
const goalSlotFactory = () => Array.from({ length: 2 }, () => ({ type: 0, x: 0, y: 0, z: 0, radius: 0 }));
const killRegistrationSlots = killSlotFactory();
const killRegistrationStep = {
  ...makeQuestStep({ id: 8, inputType: 8, answer1: 10565, answer2: 10567, answer3: 2 }),
};
const killRegistration = modelRegisterQuestMmm({
  step: killRegistrationStep,
  runningIndex: 4,
  killSlots: killRegistrationSlots,
  goalSlots: goalSlotFactory(),
});
assertEqual('fixture-producer', 'register_kill_success', killRegistration.ok, true);
assertEqual('fixture-producer', 'register_kill_writes_type_index_plus_one', killRegistrationSlots[0].type, 5);
assertEqual('fixture-producer', 'register_kill_initial_count_zero', killRegistrationSlots[0].count, 0);
modelRegisterQuestMmm({
  step: killRegistrationStep,
  runningIndex: 5,
  killSlots: killRegistrationSlots,
  goalSlots: goalSlotFactory(),
});
modelRegisterQuestMmm({
  step: killRegistrationStep,
  runningIndex: 6,
  killSlots: killRegistrationSlots,
  goalSlots: goalSlotFactory(),
});
const killRegistrationFull = modelRegisterQuestMmm({
  step: killRegistrationStep,
  runningIndex: 7,
  killSlots: killRegistrationSlots,
  goalSlots: goalSlotFactory(),
});
assertEqual('fixture-producer', 'register_kill_cap_third_ok', killRegistrationFull.ok, false);
assertEqual('fixture-producer', 'register_kill_full_reason', killRegistrationFull.reason, 'kill-slots-full');
assertDeepEqual('fixture-producer', 'register_kill_types_preserved', killRegistrationSlots.map((slot) => slot.type), [5, 6, 7]);
const goalAreaSlots = goalSlotFactory();
const goalAreaStep = makeQuestStep({ id: 9, inputType: 5, answer1: 101, answer2: 202, answer3: 303, answer4: 44 });
const goalAreaRegistration = modelRegisterQuestMmm({
  step: goalAreaStep,
  runningIndex: 2,
  killSlots: killSlotFactory(),
  goalSlots: goalAreaSlots,
});
assertEqual('fixture-producer', 'register_goal_area_success', goalAreaRegistration.ok, true);
assertDeepEqual('fixture-producer', 'register_goal_area_coords_model', goalAreaSlots[0], {
  type: 3,
  x: 101,
  y: 202,
  z: 303,
  radius: 44,
});
const goalAreaSecond = modelRegisterQuestMmm({
  step: { ...goalAreaStep, answer1: 102, answer2: 203, answer3: 304, answer4: 45 },
  runningIndex: 3,
  killSlots: killSlotFactory(),
  goalSlots: goalAreaSlots,
});
assertEqual('fixture-producer', 'register_goal_area_second_ok', goalAreaSecond.ok, true);
const goalAreaFull = modelRegisterQuestMmm({
  step: goalAreaStep,
  runningIndex: 4,
  killSlots: killSlotFactory(),
  goalSlots: goalAreaSlots,
});
assertEqual('fixture-producer', 'register_goal_cap_third_fails', goalAreaFull.ok, false);
assertEqual('fixture-producer', 'register_goal_full_reason', goalAreaFull.reason, 'goal-slots-full');
const goalNpcSlots = goalSlotFactory();
const goalNpcStep = makeQuestStep({ id: 10, inputType: 6, answer1: 50070, answer2: 55, answer3: 999, answer4: 888 });
const goalNpcRegistration = modelRegisterQuestMmm({
  step: goalNpcStep,
  runningIndex: 1,
  killSlots: killSlotFactory(),
  goalSlots: goalNpcSlots,
  findNpcSpawn: (npcId) => (npcId === 50070 ? { x: 11, y: 22, z: 33 } : null),
});
assertEqual('fixture-producer', 'register_goal_npc_success', goalNpcRegistration.ok, true);
assertDeepEqual('fixture-producer', 'register_goal_npc_uses_spawn_coords_and_answer2_radius', goalNpcSlots[0], {
  type: 2,
  x: 11,
  y: 22,
  z: 33,
  radius: 55,
});
const goalNpcMissingSlots = goalSlotFactory();
const goalNpcMissing = modelRegisterQuestMmm({
  step: goalNpcStep,
  runningIndex: 1,
  killSlots: killSlotFactory(),
  goalSlots: goalNpcMissingSlots,
  findNpcSpawn: () => null,
});
assertEqual('fixture-producer', 'register_goal_npc_missing_fails', goalNpcMissing.ok, false);
assertEqual('fixture-producer', 'register_goal_npc_missing_reason', goalNpcMissing.reason, 'npc-spawn-not-found');
assertEqual('fixture-producer', 'register_goal_npc_missing_leaves_slot_free', goalNpcMissingSlots[0].type, 0);

const killOverflowSlots = [{ type: 1, count: 255 }, { type: 0, count: 0 }, { type: 0, count: 0 }];
const killOverflow = modelKillNpc({
  mobId: 10565,
  killSlots: killOverflowSlots,
  runningSlots: killRunningSlots,
  findStep: killFindStep,
});
assertEqual('fixture-producer', 'kill_count_wraps_byte_to_zero', killOverflowSlots[0].count, 0);
assertEqual('fixture-producer', 'kill_overflow_does_not_trigger', killOverflow.triggered, false);
const killSecondSlotStep = {
  ...killStep,
  questId: 200,
  stepId: 2,
  answer3: 1,
};
const killSecondSlots = [{ type: 1, count: 0 }, { type: 2, count: 0 }, { type: 0, count: 0 }];
const killSecond = modelKillNpc({
  mobId: 10565,
  killSlots: killSecondSlots,
  runningSlots: [100001, 200002, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  findStep: (key) => (key === 200002 ? killSecondSlotStep : { ...killStep, inputType: 2 }),
});
assertEqual('fixture-producer', 'kill_skips_wrong_type_then_triggers_second', killSecond.slotIndex, 1);
assertDeepEqual('fixture-producer', 'kill_second_slot_cleared', killSecondSlots[1], { type: 0, count: 0 });
assertDeepEqual('fixture-producer', 'kill_trigger_event_order', killThird.events.map((event) => event.kind), [
  'process-stepinput',
  'clear-kill-slot',
]);

const gotoInputSlots = [{ type: 1, x: 10, y: 20, z: 30, radius: 5 }, { type: 0, x: 0, y: 0, z: 0, radius: 0 }];
const gotoAreaStep = { ...makeQuestStep({ id: 11, inputType: 5 }) };
const gotoTriggered = modelGotoInput({
  point: { x: 12, y: 23, z: 30 },
  goalSlots: gotoInputSlots,
  runningSlots: [100011, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  findStep: (key) => (key === 100011 ? gotoAreaStep : null),
});
assertEqual('fixture-producer', 'goto_input_inside_triggers', gotoTriggered.triggered, true);
assertDeepEqual('fixture-producer', 'goto_input_clears_goal_slot', gotoInputSlots[0], { type: 0, x: 0, y: 0, z: 0, radius: 0 });
assertDeepEqual('fixture-producer', 'goto_input_event_order', gotoTriggered.events.map((event) => event.kind), [
  'process-stepinput',
  'clear-goal-slot',
]);
const gotoBoundarySlots = [{ type: 1, x: 10, y: 20, z: 30, radius: 5 }, { type: 0, x: 0, y: 0, z: 0, radius: 0 }];
const gotoBoundary = modelGotoInput({
  point: { x: 13, y: 24, z: 30 },
  goalSlots: gotoBoundarySlots,
  runningSlots: [100011, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  findStep: () => gotoAreaStep,
});
assertEqual('fixture-producer', 'goto_input_boundary_rejected', gotoBoundary.triggered, false);
assertEqual('fixture-producer', 'goto_input_boundary_slot_kept', gotoBoundarySlots[0].type, 1);
const gotoSecondSlots = [{ type: 1, x: 0, y: 0, z: 0, radius: 1 }, { type: 2, x: 50, y: 60, z: 70, radius: 5 }];
const gotoNpcStep = { ...makeQuestStep({ id: 12, questId: 200, stepId: 1, inputType: 6 }) };
const gotoSecond = modelGotoInput({
  point: { x: 51, y: 62, z: 70 },
  goalSlots: gotoSecondSlots,
  runningSlots: [100011, 200001, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  findStep: (key) => (key === 200001 ? gotoNpcStep : { ...gotoAreaStep, inputType: 3 }),
});
assertEqual('fixture-producer', 'goto_input_skips_wrong_type_slot', gotoSecond.slotIndex, 1);
assertEqual('fixture-producer', 'goto_input_npc_type_preserved', gotoSecond.inputType, 6);

function makeProviderRecord(questId, overrides = {}) {
  return {
    questId,
    provideType: 1,
    provideArg1: 0,
    provideArg2: 0,
    minLevel: 1,
    maxLevel: 100,
    raceMask: 0x01,
    classMask: 0x01,
    preQuestId: 0,
    startQuestStepId: questId * 10 + 1,
    titleTextId: 9000 + questId,
    repeatable: false,
    ...overrides,
  };
}

const providerPlayer = { level: 10, race: 1, classId: 1 };
const providerEligible = Array.from({ length: 65 }, (_, index) => makeProviderRecord(index + 1));
const providerCapResult = modelProviderList({
  records: providerEligible,
  player: providerPlayer,
  isCompleted: () => 0,
  isRunning: () => -1,
});
assertEqual('fixture-provider', 'provider_cap_selects_64', providerCapResult.selected.length, 64);
assertEqual('fixture-provider', 'provider_cap_skips_one', providerCapResult.capSkipped, 1);
assertDeepEqual('fixture-provider', 'provider_page_lengths_65', providerCapResult.pageLengths, [12, 12, 12, 12, 12, 4]);
assertEqual('fixture-provider', 'provider_page_count_65', providerCapResult.sendCount, 6);
assertEqual('fixture-provider', 'provider_page_title_BYTES', providerCapResult.titleBytes, 36);
assertEqual('fixture-provider', 'provider_packet_capacity', providerCapResult.packetCapacityBytes, 504);
assertDeepEqual('fixture-provider', 'provider_cap_skip_reason', providerCapResult.skipped[0], { questId: 65, reason: 'cap-64' });
const providerEmptyResult = modelProviderList({
  records: [],
  player: providerPlayer,
  isCompleted: () => 0,
  isRunning: () => -1,
});
assertDeepEqual('fixture-provider', 'provider_empty_page_lengths', providerEmptyResult.pageLengths, []);
assertEqual('fixture-provider', 'provider_empty_not_sent', providerEmptyResult.emptyNotSent, true);
const providerSkipCompleted = new Set([83, 84]);
const providerRunning = new Set([82]);
const providerSkipResult = modelProviderList({
  records: [
    makeProviderRecord(2049),
    makeProviderRecord(80, { provideType: 2 }),
    makeProviderRecord(81, { minLevel: 11 }),
    makeProviderRecord(82),
    makeProviderRecord(83, { repeatable: false }),
    makeProviderRecord(84, { repeatable: true }),
  ],
  player: providerPlayer,
  isCompleted: (id) => (providerSkipCompleted.has(id) ? 1 : 0),
  isRunning: (id) => (providerRunning.has(id) ? 0 : -1),
});
assertDeepEqual('fixture-provider', 'provider_skip_reasons_ordered', providerSkipResult.skipped.map((entry) => entry.reason), [
  'instant',
  'provide-type-not-one',
  'condition',
  'running',
  'completed',
]);
assertDeepEqual('fixture-provider', 'provider_repeatable_completed_selected', providerSkipResult.selected.map((entry) => entry.questId), [84]);

const autoEligibleRecord = makeProviderRecord(300, {
  provideType: 2,
  provideArg1: 10,
  provideArg2: 999,
  startQuestStepId: 3001,
});
const autoCalls = [];
const autoResult = modelAutoRegisterQuest({
  records: [
    makeProviderRecord(299, { provideType: 1, provideArg1: 10 }),
    makeProviderRecord(298, { provideType: 2, provideArg1: 9 }),
    autoEligibleRecord,
  ],
  player: providerPlayer,
  provideType: 2,
  level: 10,
  isCompleted: () => 0,
  isRunning: () => -1,
  setRunning: (record) => {
    autoCalls.push(record.questId);
    return 3;
  },
});
assertEqual('fixture-provider', 'auto_matches_provide_arg1_level', autoResult.result, 1);
assertEqual('fixture-provider', 'auto_ignores_provide_arg2', autoResult.record.questId, 300);
assertEqual('fixture-provider', 'auto_writes_start_step', autoResult.startQuestStepId, 3001);
assertEqual('fixture-provider', 'auto_slot_index', autoResult.slotIndex, 3);
assertDeepEqual('fixture-provider', 'auto_set_running_calls', autoCalls, [300]);
assertDeepEqual('fixture-provider', 'auto_event_order', autoResult.events, ['request-save', 'send-auto-register']);
assertEqual('fixture-provider', 'auto_rejects_wrong_provide_type', modelAutoRegisterQuest({
  records: [autoEligibleRecord],
  player: providerPlayer,
  provideType: 1,
  level: 10,
  isCompleted: () => 0,
  isRunning: () => -1,
  setRunning: () => 0,
}).reason, 'provide-type-not-two');
const autoRunningFull = modelAutoRegisterQuest({
  records: [autoEligibleRecord],
  player: providerPlayer,
  provideType: 2,
  level: 10,
  isCompleted: () => 0,
  isRunning: () => -1,
  setRunning: () => -1,
});
assertEqual('fixture-provider', 'auto_running_slots_full_result', autoRunningFull.result, 0);
assertEqual('fixture-provider', 'auto_running_slots_full_reason', autoRunningFull.reason, 'running-slots-full');
const autoRepeatableCompleted = modelAutoRegisterQuest({
  records: [makeProviderRecord(301, { provideType: 2, provideArg1: 10, repeatable: true })],
  player: providerPlayer,
  provideType: 2,
  level: 10,
  isCompleted: (id) => (id === 301 ? 1 : 0),
  isRunning: () => -1,
  setRunning: () => 2,
});
assertEqual('fixture-provider', 'auto_repeatable_completed_accepted', autoRepeatableCompleted.result, 1);
const autoCompletedSkipped = modelAutoRegisterQuest({
  records: [makeProviderRecord(302, { provideType: 2, provideArg1: 10, repeatable: false })],
  player: providerPlayer,
  provideType: 2,
  level: 10,
  isCompleted: (id) => (id === 302 ? 1 : 0),
  isRunning: () => -1,
  setRunning: () => 2,
});
assertEqual('fixture-provider', 'auto_unloaded_repeatable_completed_skipped', autoCompletedSkipped.reason, 'no-eligible-record');

assertEqual('fixture-state', 'skipped_level_payload_zero_tail', modelReplaySkippedLevelPayload([5, 0, 0, 0]), 5);
assertEqual('fixture-state', 'skipped_level_payload_adjacent_byte_contaminates_dword', modelReplaySkippedLevelPayload([5, 1, 0, 0]), 261);

const dynamicProtocolFixture = Object.fromEntries(dynamicQuestRules.map((rule) => {
  const capacity = dynamicCapacityRows.find((row) => row.ruleId === rule.id);
  return [rule.id, {
    ruleId: rule.id,
    opcode: hex(rule.opcodeValue, 4),
    baseDeclaredLengthBytes: rule.baseDeclaredLengthBytes,
    naturalMaxDeclaredLengthBytes: rule.naturalMaxDeclaredLengthBytes,
    baseWireBytes: rule.baseDeclaredLengthBytes + 4,
    naturalMaxWireBytes: rule.naturalMaxDeclaredLengthBytes + 4,
    basePayloadBytes: rule.baseDeclaredLengthBytes - 4,
    naturalMaxPayloadBytes: rule.naturalMaxDeclaredLengthBytes - 4,
    copyCapacityBytes: capacity.copyCapacityBytes,
    baseFitsCopyCapacity: capacity.baseFitsCopyCapacity,
    naturalMaxExceedsCopyCapacity: capacity.naturalMaxExceedsCopyCapacity,
  }];
}));
assertDeepEqual('fixture-protocol', 'dynamic_protocol_ranges', Object.fromEntries(
  Object.entries(dynamicProtocolFixture).map(([id, entry]) => [id, [
    entry.baseDeclaredLengthBytes,
    entry.naturalMaxDeclaredLengthBytes,
    entry.copyCapacityBytes,
  ]]),
), {
  'DL-21': [28, 538, 456],
  'DL-22': [64, 574, 492],
  'DL-23': [17, 65552, 276],
  'DL-24': [64, 574, 492],
  'DL-25': [64, 574, 492],
  'DL-26': [12, 1287, 336],
});
assertEqual('fixture-protocol', 'dynamic_wire_is_declared_plus_four', Object.values(dynamicProtocolFixture).every(
  (entry) => entry.baseWireBytes === entry.baseDeclaredLengthBytes + 4 &&
    entry.naturalMaxWireBytes === entry.naturalMaxDeclaredLengthBytes + 4,
), true);
assertEqual('fixture-protocol', 'dynamic_payload_is_declared_minus_four', Object.values(dynamicProtocolFixture).every(
  (entry) => entry.basePayloadBytes === entry.baseDeclaredLengthBytes - 4 &&
    entry.naturalMaxPayloadBytes === entry.naturalMaxDeclaredLengthBytes - 4,
), true);
assertEqual('fixture-protocol', 'dynamic_all_base_fit', Object.values(dynamicProtocolFixture).every((entry) => entry.baseFitsCopyCapacity), true);
assertEqual('fixture-protocol', 'dynamic_all_natural_max_exceed', Object.values(dynamicProtocolFixture).every((entry) => entry.naturalMaxExceedsCopyCapacity), true);

function modelUplinkRoute(processName, opcodeValue) {
  const processInfo = e85Registry.processes[processName];
  const row = processInfo.registered.find((entry) => entry.opcodeValue === opcodeValue);
  if (!row) {
    return { process: processName, opcode: hex(opcodeValue, 4), action: 'unknown', handler: 'DoUpUnknown' };
  }
  return {
    process: processName,
    opcode: hex(opcodeValue, 4),
    action: row.behavior,
    chainKind: row.chainKind,
    handlers: row.handlers.map((handler) => handler.name),
  };
}
const uplinkRoutingFixture = Object.fromEntries(['accountd', 'gamed', 'zoned'].map((processName) => [
  processName,
  Object.fromEntries(uplinkSpecs.map((spec) => [hex(spec.opcode, 4), modelUplinkRoute(processName, spec.opcode)])),
]));
assertEqual('fixture-protocol', 'uplink_accountd_all_unknown', Object.values(uplinkRoutingFixture.accountd).every((entry) => entry.action === 'unknown'), true);
assertEqual('fixture-protocol', 'uplink_gamed_all_unknown', Object.values(uplinkRoutingFixture.gamed).every((entry) => entry.action === 'unknown'), true);
assertEqual('fixture-protocol', 'uplink_zoned_all_direct', Object.values(uplinkRoutingFixture.zoned).every(
  (entry) => entry.action === 'dispatch' && entry.chainKind === 'direct' && entry.handlers.length === 1,
), true);
function modelDownlinkRoute(opcodeValue) {
  const spec = verifiedDownlinks.find((entry) => entry.opcodeValue === opcodeValue);
  if (!spec) return null;
  return {
    process: 'zoned',
    opcode: spec.opcode,
    symbol: spec.symbol,
    address: spec.address,
    wireTotalBytes: spec.wireTotalBytes,
    payloadBytes: spec.payloadBytes,
    dynamicRuleId: spec.dynamicRuleId,
  };
}
assertEqual('fixture-protocol', 'downlink_route_15_rows', downlinkSpecs.filter((spec) => modelDownlinkRoute(spec.opcode) !== null).length, 15);
assertEqual('fixture-protocol', 'downlink_route_boundary_lower_unknown', modelDownlinkRoute(0x18f), null);
assertEqual('fixture-protocol', 'downlink_route_boundary_upper_unknown', modelDownlinkRoute(0x19f), null);
assertEqual('fixture-protocol', 'downlink_wire_is_payload_plus_eight', verifiedDownlinks.every(
  (row) => (row.headerMode === 'computed'
    ? typeof row.wireTotalBytes === 'string' && typeof row.payloadBytes === 'string'
    : row.payloadBytes + 8 === row.wireTotalBytes),
), true);

const clientBuilderCoverage = clientBuilders.map((builder) => ({
  opcode: builder.opcode,
  command: builder.command,
  declaredLengthBytes: builder.declaredLengthBytes,
  expectedPayloadCapacityBytes: builder.expectedPayloadCapacityBytes,
  initializedPayloadBytes: builder.initializedPayloadBytes,
  uninitializedPayloadBytes: builder.uninitializedPayloadBytes,
}));
assertDeepEqual('fixture-protocol', 'client_builder_uninitialized_coverage', clientBuilderCoverage.map(
  (entry) => [entry.opcode, entry.uninitializedPayloadBytes],
), [
  ['0x8385', 1],
  ['0x8386', 0],
  ['0x8387', 4],
  ['0x8388', 2],
  ['0x8389', 4],
  ['0x838a', 0],
  ['0x838b', 0],
]);
assertEqual('fixture-protocol', 'client_builder_uninitialized_total_11', clientBuilderCoverage.reduce(
  (sum, entry) => sum + entry.uninitializedPayloadBytes,
  0,
), 11);
const clientSelectorRouting = clientTrampolines.map((trampoline, index) => {
  const opcode = 0x190 + index;
  const selector = client.readVirtual(clientSelectorTableAddress + (opcode - 0xf2), 1, `client_selector_${hex(opcode)}`)[0];
  const jumpTarget = client.readVirtual(clientJumpTableAddress + selector * 4, 4, `client_jump_target_${hex(opcode)}`).readUInt32LE(0);
  return {
    opcode: hex(opcode, 4),
    selector,
    jumpTarget: hex(jumpTarget),
    trampoline: hex(trampoline),
    callTarget: hex(client.directCallTargetAt(trampoline)),
  };
});
assertDeepEqual('fixture-protocol', 'client_selector_routing_190_to_19c', clientSelectorRouting.map((entry) => entry.selector), [
  104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116,
]);
assertEqual('fixture-protocol', 'client_selector_targets_are_trampolines', clientSelectorRouting.every(
  (entry, index) => entry.jumpTarget === entry.trampoline &&
    entry.callTarget === hex(clientTrampolineTargets[index]),
), true);
const clientNoopRouting = [0x19d, 0x19e].map((opcode) => {
  const selector = client.readVirtual(clientSelectorTableAddress + (opcode - 0xf2), 1, `client_noop_selector_${hex(opcode)}`)[0];
  const jumpTarget = client.readVirtual(clientJumpTableAddress + selector * 4, 4, `client_noop_target_${hex(opcode)}`).readUInt32LE(0);
  return { opcode: hex(opcode, 4), selector, jumpTarget: hex(jumpTarget), behavior: 'shared-epilogue-no-op' };
});
assertDeepEqual('fixture-protocol', 'client_noop_routes', clientNoopRouting, [
  { opcode: '0x019d', selector: 132, jumpTarget: '0x0045fa32', behavior: 'shared-epilogue-no-op' },
  { opcode: '0x019e', selector: 132, jumpTarget: '0x0045fa32', behavior: 'shared-epilogue-no-op' },
]);

const nonConsumeQnaSpawn = { state: 0, word6: 4 };
const nonConsumeQnaStep = makeQuestStep({
  id: 2,
  questId: 100,
  stepId: 2,
  inputType: 2,
  questionTextId: 900,
  rewardExp: 15,
  replyTextId: 9100,
  rewardMoney: 80,
});
const nonConsumeQna = modelProcessStepInput({
  step: nonConsumeQnaStep,
  inputType: 2,
  input: { answer: 1 },
  flag: 1,
  slotKey: 100002,
  spawn: nonConsumeQnaSpawn,
});
assertEqual('fixture-state-machine', 'flag1_result_one', nonConsumeQna.result, 1);
assertEqual('fixture-state-machine', 'flag1_nonconsume_marker', nonConsumeQna.nonConsume, true);
assertDeepEqual('fixture-state-machine', 'flag1_qna_resend_event_order', nonConsumeQna.events, [
  { kind: 'resend-question', stepId: 2 },
]);
assertEqual('fixture-state-machine', 'flag1_no_reward', nonConsumeQna.reward, null);
assertEqual('fixture-state-machine', 'flag1_slot_unchanged', nonConsumeQna.slotAfter, 100002);
assertEqual('fixture-state-machine', 'flag1_no_completion', nonConsumeQna.completionWritten, false);
assertEqual('fixture-state-machine', 'flag1_not_done', nonConsumeQna.done, false);
assertEqual('fixture-state-machine', 'flag1_not_saved', nonConsumeQna.saved, false);
assertEqual('fixture-state-machine', 'flag1_spawn_state_zero_to_two', nonConsumeQnaSpawn.state, 2);
const nonConsumeSaySpawn = { state: 2, word6: 4 };
const nonConsumeSay = modelProcessStepInput({
  step: makeQuestStep({ id: 3, inputType: 1, questionTextId: 901, rewardExp: 10 }),
  inputType: 1,
  flag: 1,
  spawn: nonConsumeSaySpawn,
});
assertDeepEqual('fixture-state-machine', 'flag1_non_qna_says_question', nonConsumeSay.events, [
  { kind: 'say', textId: 901 },
]);
assertEqual('fixture-state-machine', 'flag1_spawn_state_already_two_kept', nonConsumeSaySpawn.state, 2);
const nonConsumeSilent = modelProcessStepInput({
  step: makeQuestStep({ id: 4, inputType: 1, questionTextId: 0 }),
  inputType: 1,
  flag: 1,
  spawn: { state: 0, word6: 4 },
});
assertDeepEqual('fixture-state-machine', 'flag1_question_zero_no_say', nonConsumeSilent.events, []);

const terminalStep = makeQuestStep({
  id: 2,
  questId: 100,
  stepId: 2,
  inputType: 2,
  questionTextId: 900,
  outputType: 3,
  replyTextId: 9100,
  rewardExp: 15,
  rewardAdvnExp: 7,
  rewardWarExp: 8,
  rewardMoney: 80,
  rewardItem1: 111,
  rewardItem2: 222,
  rewardArt: 333,
  nextStepId: 4,
});
const terminalSpawn = { state: 2, word6: 4 };
const terminalResult = modelProcessStepInput({
  step: terminalStep,
  inputType: 2,
  input: { answer: 1 },
  runningSlotIndex: 1,
  slotKey: 100002,
  levelBefore: 4,
  levelAfter: 5,
  newQuest: { questId: 100, stepId: 9 },
  spawn: terminalSpawn,
  rewardHooks: {
    dryRun: () => 0,
    actual: () => 0,
  },
});
assertEqual('fixture-state-machine', 'terminal_result_one', terminalResult.result, 1);
assertDeepEqual('fixture-state-machine', 'terminal_event_order', terminalResult.events.map((event) => event.kind), [
  'handle-input',
  'handle-output',
  'say',
  'give-exp',
  'give-money',
  'give-item-dry-run',
  'give-item-dry-run',
  'give-item-actual',
  'give-item-actual',
  'clear-running-slot',
  'send-done',
  'clear-spawn-state',
  'request-save',
]);
assertDeepEqual('fixture-state-machine', 'terminal_ignored_reward_fields', terminalResult.reward.ignoredFields, {
  rewardAdvnExp: 7,
  rewardWarExp: 8,
  rewardArt: 333,
});
assertEqual('fixture-state-machine', 'terminal_clears_slot', terminalResult.slotAfter, 0);
assertEqual('fixture-state-machine', 'terminal_writes_completion', terminalResult.completionWritten, true);
assertEqual('fixture-state-machine', 'terminal_done', terminalResult.done, true);
assertEqual('fixture-state-machine', 'terminal_saved', terminalResult.saved, true);
assertDeepEqual('fixture-state-machine', 'terminal_skip_level_state', terminalResult.skipLevelState, {
  state: 9,
  replayFrom: 5,
});
assertEqual('fixture-state-machine', 'terminal_clears_spawn_state', terminalSpawn.state, 0);
assertEqual('fixture-state-machine', 'terminal_cleanup_before_save', terminalResult.events.at(-1).kind, 'request-save');

const terminalNoLevelChange = modelProcessStepInput({
  step: terminalStep,
  newQuest: { questId: 100, stepId: 9 },
  levelBefore: 5,
  levelAfter: 5,
});
assertEqual('fixture-state-machine', 'terminal_no_level_change_skip_null', terminalNoLevelChange.skipLevelState, null);
const nextNineResult = modelProcessStepInput({
  step: { ...terminalStep, nextStepId: 9 },
  newQuest: { questId: 101, stepId: 9 },
});
assertEqual('fixture-state-machine', 'terminal_next_nine_done', nextNineResult.done, true);
assertEqual('fixture-state-machine', 'terminal_next_nine_skips_completion', nextNineResult.completionWritten, false);
assertEqual('fixture-state-machine', 'terminal_next_nine_clears_slot', nextNineResult.slotAfter, 0);
const terminalQuestBoundary = modelProcessStepInput({
  step: { ...terminalStep, nextStepId: 4 },
  newQuest: { questId: 2048, stepId: 9 },
});
assertEqual('fixture-state-machine', 'terminal_quest_2048_writes_completion', terminalQuestBoundary.completionWritten, true);
const terminalInstantQuest = modelProcessStepInput({
  step: { ...terminalStep, nextStepId: 4 },
  newQuest: { questId: 2049, stepId: 9 },
});
assertEqual('fixture-state-machine', 'terminal_instant_2049_skips_completion', terminalInstantQuest.completionWritten, false);
assertEqual('fixture-state-machine', 'terminal_instant_still_done', terminalInstantQuest.done, true);

const missingNewQuestSpawn = { state: 2, word6: 4 };
const missingNewQuestStep = makeQuestStep({
  id: 2,
  questId: 100,
  stepId: 2,
  inputType: 2,
  replyTextId: 9100,
  rewardExp: 15,
  rewardMoney: 80,
  rewardItem1: 111,
  rewardItem2: 222,
  nextStepId: 4,
});
const missingNewQuestResult = modelProcessStepInput({
  step: missingNewQuestStep,
  inputType: 2,
  input: { answer: 1 },
  slotKey: 100002,
  levelBefore: 4,
  levelAfter: 5,
  newQuest: null,
  spawn: missingNewQuestSpawn,
  rewardHooks: { dryRun: () => 0, actual: () => 0 },
});
assertEqual('fixture-state-machine', 'terminal_missing_newquest_result_zero', missingNewQuestResult.result, 0);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_reward_granted', missingNewQuestResult.reward.expGranted, 15);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_money_granted', missingNewQuestResult.reward.moneyGranted, 80);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_slot_unchanged', missingNewQuestResult.slotAfter, 100002);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_not_done', missingNewQuestResult.done, false);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_not_saved', missingNewQuestResult.saved, false);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_logged', missingNewQuestResult.events.some(
  (event) => event.kind === 'log-missing-newquest',
), true);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_no_save_log', missingNewQuestResult.events.some(
  (event) => event.kind === 'request-save',
), false);
assertEqual('fixture-state-machine', 'terminal_missing_newquest_spawn_kept', missingNewQuestSpawn.state, 2);
assertDeepEqual('fixture-state-machine', 'terminal_missing_newquest_skip_state', missingNewQuestResult.skipLevelState, {
  state: 9,
  replayFrom: 5,
});
const missingNewQuestReplay = modelProcessStepInput({
  step: missingNewQuestStep,
  inputType: 2,
  input: { answer: 1 },
  slotKey: 100002,
  newQuest: null,
  rewardHooks: { dryRun: () => 0, actual: () => 0 },
});
assertEqual('fixture-state-machine', 'terminal_missing_newquest_reward_repeatable', missingNewQuestResult.reward.expGranted + missingNewQuestReplay.reward.expGranted, 30);

const requestedNextSteps = [];
const qnaNextStep = makeQuestStep({
  id: 14,
  questId: 100,
  stepId: 14,
  inputType: 2,
  questionTextId: 999,
});
const qnaNextResult = modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, answer1: 5, nextStepId: 12 }),
  inputType: 2,
  input: { answer: 3 },
  runningSlotIndex: 1,
  slotKey: 100002,
  findNextStep: (stepId) => {
    requestedNextSteps.push(stepId);
    return stepId === 14 ? qnaNextStep : null;
  },
});
assertDeepEqual('fixture-state-machine', 'qna_next_step_adjusted_request', requestedNextSteps, [14]);
assertEqual('fixture-state-machine', 'qna_next_step_result_one', qnaNextResult.result, 1);
assertEqual('fixture-state-machine', 'qna_next_step_writes_new_slot', qnaNextResult.slotAfter, 100014);
assertDeepEqual('fixture-state-machine', 'qna_next_step_events', qnaNextResult.events.map((event) => event.kind), [
  'handle-input',
  'handle-output',
  'resolve-next-step',
  'set-running-slot',
  'send-next-step',
  'resend-question',
  'request-save',
]);
assertEqual('fixture-state-machine', 'qna_next_step_resend_id', qnaNextResult.events.find(
  (event) => event.kind === 'resend-question',
).stepId, 14);
const qnaNextNoAdjust = [];
const qnaAnswer1Zero = modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, answer1: 0, nextStepId: 12 }),
  inputType: 2,
  input: { answer: 99 },
  findNextStep: (stepId) => {
    qnaNextNoAdjust.push(stepId);
    return { id: stepId, questId: 100, stepId, inputType: 9 };
  },
});
assertDeepEqual('fixture-state-machine', 'qna_next_no_adjust_when_answer1_zero', qnaNextNoAdjust, [12]);
assertEqual('fixture-state-machine', 'qna_answer1_zero_result_one', qnaAnswer1Zero.result, 1);
const qnaAnswerZeroUnderflow = [];
modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, answer1: 5, nextStepId: 12 }),
  inputType: 2,
  input: { answer: 0 },
  findNextStep: (stepId) => {
    qnaAnswerZeroUnderflow.push(stepId);
    return { id: stepId, questId: 100, stepId, inputType: 9 };
  },
});
assertDeepEqual('fixture-state-machine', 'qna_answer_zero_adjusts_next_to_eleven', qnaAnswerZeroUnderflow, [11]);
const nonQnaAdjust = [];
modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 1, answer1: 5, nextStepId: 12 }),
  inputType: 1,
  input: { answer: 3 },
  findNextStep: (stepId) => {
    nonQnaAdjust.push(stepId);
    return { id: stepId, questId: 100, stepId, inputType: 9 };
  },
});
assertDeepEqual('fixture-state-machine', 'non_qna_does_not_adjust_next', nonQnaAdjust, [12]);

const goalNextStep = makeQuestStep({
  id: 20,
  questId: 100,
  stepId: 20,
  inputType: 5,
  answer1: 10,
  answer2: 20,
  answer3: 30,
  answer4: 5,
});
const goalNextSlots = goalSlotFactory();
const goalNextResult = modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, nextStepId: 20 }),
  inputType: 2,
  input: { answer: 1 },
  runningSlotIndex: 2,
  slotKey: 100002,
  goalSlots: goalNextSlots,
  findNextStep: (stepId) => (stepId === 20 ? goalNextStep : null),
});
assertEqual('fixture-state-machine', 'goal_next_registration_ok', goalNextResult.registration.ok, true);
assertEqual('fixture-state-machine', 'goal_next_registration_family', goalNextResult.registration.family, 'goal');
assertEqual('fixture-state-machine', 'goal_next_registration_type', goalNextSlots[0].type, 3);
assertEqual('fixture-state-machine', 'goal_next_saved_after_registration', goalNextResult.saved, true);
assertEqual('fixture-state-machine', 'goal_next_register_event', goalNextResult.events.some(
  (event) => event.kind === 'register-mmm' && event.ok === true && event.family === 'goal',
), true);

const npcNextStep = makeQuestStep({
  id: 21,
  questId: 100,
  stepId: 21,
  inputType: 6,
  answer1: 50070,
  answer2: 40,
});
const npcNextSlots = goalSlotFactory();
const npcNextResult = modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, nextStepId: 21 }),
  inputType: 2,
  input: { answer: 1 },
  runningSlotIndex: 4,
  slotKey: 100002,
  goalSlots: npcNextSlots,
  findNextStep: (stepId) => (stepId === 21 ? npcNextStep : null),
  findNpcSpawn: (id) => (id === 50070 ? { x: 7, y: 8, z: 9 } : null),
});
assertEqual('fixture-state-machine', 'npc_next_registration_ok', npcNextResult.registration.ok, true);
assertDeepEqual('fixture-state-machine', 'npc_next_goal_slot', npcNextSlots[0], {
  type: 5,
  x: 7,
  y: 8,
  z: 9,
  radius: 40,
});

const killNextStep = makeQuestStep({
  id: 22,
  questId: 100,
  stepId: 22,
  inputType: 8,
  answer1: 10565,
  answer2: 10567,
  answer3: 2,
});
const killNextSlots = killSlotFactory();
const killNextResult = modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, nextStepId: 22 }),
  inputType: 2,
  input: { answer: 1 },
  runningSlotIndex: 7,
  slotKey: 100002,
  killSlots: killNextSlots,
  findNextStep: (stepId) => (stepId === 22 ? killNextStep : null),
});
assertEqual('fixture-state-machine', 'kill_next_registration_ok', killNextResult.registration.ok, true);
assertEqual('fixture-state-machine', 'kill_next_registration_family', killNextResult.registration.family, 'kill');
assertEqual('fixture-state-machine', 'kill_next_type_running_index_plus_one', killNextSlots[0].type, 8);
const killNextFullSlots = [{ type: 1, count: 0 }, { type: 2, count: 0 }, { type: 3, count: 0 }];
const killNextFullResult = modelProcessStepInput({
  step: makeQuestStep({ id: 2, questId: 100, stepId: 2, inputType: 2, nextStepId: 22 }),
  inputType: 2,
  input: { answer: 1 },
  runningSlotIndex: 7,
  slotKey: 100002,
  killSlots: killNextFullSlots,
  findNextStep: (stepId) => (stepId === 22 ? killNextStep : null),
});
assertEqual('fixture-state-machine', 'kill_next_registration_failure_ignored', killNextFullResult.registration.ok, false);
assertEqual('fixture-state-machine', 'kill_next_failure_still_result_one', killNextFullResult.result, 1);
assertEqual('fixture-state-machine', 'kill_next_failure_still_saved', killNextFullResult.saved, true);
assertEqual('fixture-state-machine', 'kill_next_full_slots_unchanged', killNextFullSlots.every(
  (slot, index) => slot.type === index + 1 && slot.count === 0,
), true);

const invalidNextSpawn = { state: 2, word6: 4 };
const invalidNextStep = makeQuestStep({
  id: 2,
  questId: 100,
  stepId: 2,
  inputType: 2,
  replyTextId: 9100,
  rewardExp: 15,
  rewardMoney: 80,
  rewardItem1: 111,
  rewardItem2: 222,
  nextStepId: 12,
});
const invalidNextResult = modelProcessStepInput({
  step: invalidNextStep,
  inputType: 2,
  input: { answer: 1 },
  slotKey: 100002,
  spawn: invalidNextSpawn,
  findNextStep: () => null,
  rewardHooks: { dryRun: () => 0, actual: () => 0 },
});
assertEqual('fixture-state-machine', 'invalid_next_result_one', invalidNextResult.result, 1);
assertEqual('fixture-state-machine', 'invalid_next_flag', invalidNextResult.invalidNextStep, true);
assertEqual('fixture-state-machine', 'invalid_next_reward_granted', invalidNextResult.reward.expGranted, 15);
assertEqual('fixture-state-machine', 'invalid_next_slot_unchanged', invalidNextResult.slotAfter, 100002);
assertEqual('fixture-state-machine', 'invalid_next_not_done', invalidNextResult.done, false);
assertEqual('fixture-state-machine', 'invalid_next_saved', invalidNextResult.saved, true);
assertEqual('fixture-state-machine', 'invalid_next_clears_spawn', invalidNextSpawn.state, 0);
assertEqual('fixture-state-machine', 'invalid_next_reward_before_log', invalidNextResult.events.findIndex(
  (event) => event.kind === 'give-exp',
) < invalidNextResult.events.findIndex((event) => event.kind === 'log-invalid-next-step'), true);
assertEqual('fixture-state-machine', 'invalid_next_save_last', invalidNextResult.events.at(-1).kind, 'request-save');
const invalidNextReplay = modelProcessStepInput({
  step: invalidNextStep,
  inputType: 2,
  input: { answer: 1 },
  slotKey: 100002,
  findNextStep: () => null,
  rewardHooks: { dryRun: () => 0, actual: () => 0 },
});
assertEqual('fixture-state-machine', 'invalid_next_reward_repeatable_across_calls', invalidNextResult.reward.expGranted + invalidNextReplay.reward.expGranted, 30);
const invalidNextOtherSpawn = { state: 2, word6: 3 };
const invalidNextOtherResult = modelProcessStepInput({
  step: invalidNextStep,
  inputType: 2,
  input: { answer: 1 },
  slotKey: 100002,
  spawn: invalidNextOtherSpawn,
  findNextStep: () => null,
  rewardHooks: { dryRun: () => 0, actual: () => 0 },
});
assertEqual('fixture-state-machine', 'cleanup_nonmatching_spawn_kept', invalidNextOtherSpawn.state, 2);
assertEqual('fixture-state-machine', 'cleanup_nonmatching_no_clear_event', invalidNextOtherResult.events.some(
  (event) => event.kind === 'clear-spawn-state',
), false);

const readonlyBoundary = {
  staticOnly: true,
  syntheticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  liveClientStarted: false,
  liveServerStarted: false,
  networkCapture: false,
  networkUsed: false,
  databaseConnected: false,
  sshUsed: false,
  productRuntimeModified: false,
  webModified: false,
  sharedIndexesModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  gitModified: false,
  githubMutated: false,
  githubModified: false,
  allowedOutputs: [
    scriptRelativePath,
    ...OUTPUT_NAMES.map((name) => `${outputDirectoryRelative}/${name}`),
    'Gayax逆向知识库/06-分析轮次/2026-12-18-62-RR-14-U06-E114-任务引擎静态闭环.md',
  ],
};

const evidenceLedger = [
  {
    id: 'E114-L01',
    grade: 'A/B',
    category: 'quest-table-loader',
    claim: 'NewQuest 56-byte rows load 17 declared columns while offset +5 characteristics/repeatable is absent; NewQuestStep 92-byte rows load 24 columns; five localized string loaders use fixed strides and fallback strings; ICharQuest DDL omits QuestStepID01..12 used by runtime SQL.',
    anchors: [
      '0x083e9828', '0x083e9964', '0x083e9a6c', '0x083e97f0',
      '0x08059044', '0x080595d0', '0x081435e0', '0x08143760',
      '0x08148800', '0x0814ad20', '0x0814ad5b',
    ],
    limitation: 'No full NewQuest/NewQuestStep row census or live DB schema migration was executed.',
  },
  {
    id: 'E114-L02',
    grade: 'A/B',
    category: 'player-quest-state',
    claim: 'Completion uses two 128-byte bitmaps with a one-based 1..2048 bit mapping; 12 running slots use questId*1000+stepId; clear_running_quest clears matching slots in place without compaction, stops at the first empty slot, and returns the cleared count.',
    anchors: [
      '0x08167960', '0x080b1ce4', '0x080b1d40', '0x080b1908',
      '0x080b1940', '0x0807c1a0', '0x08081ff0',
    ],
    limitation: 'Runtime memory layout and direct SQL consequences are inferred from static spans.',
  },
  {
    id: 'E114-L03',
    grade: 'A/B',
    category: 'input-matching',
    claim: 'All nine InputType paths are byte-anchored; types 5..9 branch before questerId comparison; QNA answer 0 aliases step+0x0c; getitem prechecks the first input item ID then uses inventory counts; mismatch returns differ for getitem/killnpc/levelup versus giveitem/money.',
    anchors: ['0x080b14d4', '0x080b141c', '0x080b3efc'],
    limitation: 'Only static instruction order and deterministic synthetic fixtures establish matcher behavior.',
  },
  {
    id: 'E114-L04',
    grade: 'A',
    category: 'reward-contract',
    claim: 'process_stepinput_runningquest handles input, output, and reward in that order; reward semantics serialize reply, exp, money, and RewardItem1-gated item awards while ignoring RewardAdvnExp, RewardWarExp, RewardArt, and RewardItem2-only award.',
    anchors: ['0x080b22cc', '0x080b2338', '0x080b24d0', '0x080b235c'],
    limitation: 'No live inventory/money state transition or rollback behavior was observed.',
  },
  {
    id: 'E114-L05',
    grade: 'A/B',
    category: 'producer-state',
    claim: 'Money, killnpc, gotommm, and register_quest_mmm_idx producers are anchored: copper-first type4 plus resend, inclusive mob range and byte counter, strict squared-distance goal check, kill cap 3, goal cap 2, type=runningSlotIndex+1, and skipped-level single-byte input pointer delivery.',
    anchors: [
      '0x080b3c60', '0x080b3d8c', '0x080b3efc', '0x080b1978',
      '0x080b21ec', '0x080b22cc',
    ],
    limitation: 'Spawn state and goal/kill registrations are modeled without live object lifetime tracing.',
  },
  {
    id: 'E114-L06',
    grade: 'A/B',
    category: 'step-state-machine',
    claim: 'process_stepinput_runningquest is statically closed for flag=1 non-consume responses, level-skip capture, terminal NextStepID<=9 handling, QNA next-step adjustment, invalid-next-step reward retention, type 5/6/8 registration, spawn cleanup, and final save ordering.',
    anchors: ['0x080b1ef4', '0x080b1c50', '0x080b1754', '0x080b223c'],
    limitation: 'Concurrent callers, transaction boundaries, and crash/restart recovery were not executed.',
  },
  {
    id: 'E114-L07',
    grade: 'A/B',
    category: 'provider-auto-lifecycle',
    claim: 'Provider list sends at most 64 titles across 12-entry/504-byte pages; auto-register requires ProvideType=2 and ProvideArg1==level, ignores ProvideArg2, and saves before sending; quest command/stop/close/terminate lifecycle gaps are anchored.',
    anchors: [
      '0x080b3a84', '0x080b3048', '0x080b34b8', '0x080b3584',
      '0x080b420c', '0x080b4178', '0x080b416c',
    ],
    limitation: 'Provider UI session state and cross-client concurrency remain runtime-open.',
  },
  {
    id: 'E114-L08',
    grade: 'A/B',
    category: 'protocol-client-chain',
    claim: 'Quest protocol closure covers 15 downlink constructors, 7 zoned uplinks with unknown default on all processes, 6 dynamic-length rules, 7 client builders with exact declared/push lengths, and a 133-entry dispatch jump table where 0x19d/0x19e selector 132 resolves to the shared epilogue no-op.',
    anchors: [
      '0x080b084c', '0x080b08dc', '0x080b0b4c', '0x080b0f98',
      '0x080b4178', '0x080b420c', '0x004544c0', '0x00454700',
      '0x0045e603', '0x0045fd7c', '0x0045ff90', '0x0045fa32',
    ],
    limitation: 'No packet capture or live client/server round trip was executed.',
  },
];

const allFindings = [
  {
    id: 'E114-F01',
    category: 'table-loader',
    severity: 'high',
    summary: 'NewQuest loader reads 17 fields from a 56-byte row but never loads offset +5 characteristics/repeatable.',
    consequence: 'Runtime repeatable checks always observe zero unless another path writes the record; Repeatable QST declarations cannot work as authored.',
    anchors: ['0x08059044', '0x083e9828'],
  },
  {
    id: 'E114-F02',
    category: 'table-loader',
    severity: 'medium',
    summary: 'Five text tables load language 1252/936 explicitly and default to Korean, with 68-byte or 260-byte strides and id=%d fallback strings.',
    consequence: 'Quest text implementation must preserve table stride, language selection, and fallback behavior.',
    anchors: ['0x080581e8', '0x08058598'],
  },
  {
    id: 'E114-F03',
    category: 'persistence',
    severity: 'high',
    summary: 'Runtime read/save SQL accesses QuestStepID01..QuestStepID12, but canonical ICharQuest DDL has only eight columns and none of those slots.',
    consequence: 'Persistence against the canonical schema depends on unstated schema drift or runtime SQL failure handling.',
    anchors: ['0x08148800', '0x0814ad5b', '0x08081ff0'],
  },
  {
    id: 'E114-F04',
    category: 'state',
    severity: 'medium',
    summary: 'Completion bitmaps cover IDs 1..2048; is_quest_completed asserts on questId 0 or >2048.',
    consequence: 'Invalid or instant quest IDs trigger an assertion instead of a normal boolean result.',
    anchors: ['0x08167960', '0x080b1c50'],
  },
  {
    id: 'E114-F05',
    category: 'state',
    severity: 'high',
    summary: 'Running-slot index validation rejects only index > 12; negative indexes proceed and index 12 reaches the kill-slot block offset.',
    consequence: 'A malformed index can corrupt nearby player quest state; original code does not enforce a zero lower bound.',
    anchors: ['0x080b1908', '0x080b1940', '0x080b1ce4'],
  },
  {
    id: 'E114-F06',
    category: 'state',
    severity: 'high',
    summary: 'clear_running_quest clears matching entries in place, leaves holes, stops at the first zero slot, and questId=0 clears the nonzero prefix.',
    consequence: 'Slots are not compacted; subsequent index lookups preserve the original hole positions, and questId=0 is a wildcard command.',
    anchors: ['0x080b1d40', '0x080b1ce4'],
  },
  {
    id: 'E114-F07',
    category: 'matcher',
    severity: 'high',
    summary: 'is_matched_stepinput checks questerId only for InputType<=4; getitem, killnpc, levelup, gotoarea, and gotonpc bypass questerId validation.',
    consequence: 'Inputs for high-numbered types can satisfy a step regardless of the caller quester identity.',
    anchors: ['0x080b14d4'],
  },
  {
    id: 'E114-F08',
    category: 'matcher',
    severity: 'medium',
    summary: 'QNA answer index 0 is accepted and evaluates step+0x10+(-1)*4, aliasing the Question dword at step+0x0c.',
    consequence: 'A non-question value can satisfy an answer if Question is nonzero; the bound check only rejects >5.',
    anchors: ['0x080b14d4'],
  },
  {
    id: 'E114-F09',
    category: 'matcher',
    severity: 'medium',
    summary: 'getitem prechecks only input[0] against Answer1/Answer3, then counts required items from inventory; input pairs and supplied quantities are not used for validation.',
    consequence: 'The client-visible pair payload is partly advisory; inventory counts and the first item ID decide matching.',
    anchors: ['0x080b14d4'],
  },
  {
    id: 'E114-F10',
    category: 'producer',
    severity: 'medium',
    summary: 'quest_input_item_money submits type4 before resending temp items; otherwise scans first eight type10 slots for at most two pairs and submits type3 only when pairs exist.',
    consequence: 'Money/item submission follows a fixed producer order and ignores slots beyond the first eight for fallback pairs.',
    anchors: ['0x080b3c60'],
  },
  {
    id: 'E114-F11',
    category: 'producer',
    severity: 'medium',
    summary: 'Kill slots cap at three with inclusive mob min/max and 8-bit count wrapping; goal slots cap at two and use strict dist^2 < radius^2.',
    consequence: 'Exact-radius positions do not trigger goals; count wrap at 255 can suppress a kill threshold check.',
    anchors: ['0x080b3d8c', '0x080b3efc', '0x080b1978'],
  },
  {
    id: 'E114-F12',
    category: 'producer',
    severity: 'medium',
    summary: 'register_quest_mmm_idx encodes kill/goal slot occupancy as runningSlotIndex+1, resolves type6 NPC coordinates from spawn+0x154/158/15c, and treats slot-full/NPC-missing as failures.',
    consequence: 'Registration depends on both a free typed slot and, for type6, a live NPC spawn lookup.',
    anchors: ['0x080b1978'],
  },
  {
    id: 'E114-F13',
    category: 'reward',
    severity: 'high',
    summary: 'Reward order is reply, exp, money, then item award; only RewardItem1 gates the dual-item routine, while RewardItem2-only, RewardAdvnExp, RewardWarExp, RewardArt, and output args have no gameplay effect.',
    consequence: 'A step declaring only RewardItem2, advancement exp, war exp, or art reward silently grants none of those fields.',
    anchors: ['0x080b24d0', '0x080b235c', '0x080b2338'],
  },
  {
    id: 'E114-F14',
    category: 'reward',
    severity: 'high',
    summary: 'Reward item lore/dry-run failure does not roll back exp or money already granted; actual give-player-item results are ignored.',
    consequence: 'Partial reward application can occur while the state machine still reports success.',
    anchors: ['0x080b24d0', '0x080b235c'],
  },
  {
    id: 'E114-F15',
    category: 'state-machine',
    severity: 'high',
    summary: 'ProcessStepInput applies rewards before terminal/next-step side effects; NextStepID<=9 terminals require NewQuest, clear the running slot and optionally write completion, then send done and save.',
    consequence: 'Terminal completion is conditional on NewQuest presence and NextStepID!=9; missing NewQuest changes control flow after rewards.',
    anchors: ['0x080b1ef4'],
  },
  {
    id: 'E114-F16',
    category: 'state-machine',
    severity: 'high',
    summary: 'Invalid next-step lookup returns success after rewards and save without clearing the current slot; terminal missing NewQuest returns zero after rewards without clearing or saving.',
    consequence: 'Repeated attempts can re-award step rewards, creating a reward duplication exploit.',
    anchors: ['0x080b1ef4'],
  },
  {
    id: 'E114-F17',
    category: 'state-machine',
    severity: 'high',
    summary: 'Skipped-level replay passes &player+0xf379 as a dword input pointer and advances only the single old-level byte.',
    consequence: 'Correct replay depends on the adjacent three bytes at f37a..f37c remaining zero; nonzero adjacent data corrupts the fed level value.',
    anchors: ['0x080b21ec'],
  },
  {
    id: 'E114-F18',
    category: 'provider',
    severity: 'medium',
    summary: 'Provider list excludes instant, non-type1, condition-failed, running, completed nonrepeatable entries, caps at 64, and emits 12-entry pages with 36-byte titles into a 504-byte packet buffer.',
    consequence: 'An empty eligible set sends no list packet, and >64 eligible entries are truncated.',
    anchors: ['0x080b3048'],
  },
  {
    id: 'E114-F19',
    category: 'provider',
    severity: 'medium',
    summary: 'Auto-register only accepts ProvideType=2, matches ProvideArg1 to level, ignores ProvideArg2, filters by condition/running/completion/repeatable, writes StartQuestStepID, then saves and sends.',
    consequence: 'ProvideArg2 is inert in this path and save ordering is part of the observable contract.',
    anchors: ['0x080b3a84'],
  },
  {
    id: 'E114-F20',
    category: 'lifecycle',
    severity: 'high',
    summary: 'DoUpQuestCmd does not request save or clear kill/goal blocks; DoUpCloseProvideQuest does not send 0x197; DoUpStopQuestStep is an empty stub.',
    consequence: 'Command/stop/close behavior is asymmetric with terminate/save paths and can leave persistent or UI state divergent.',
    anchors: ['0x080b4178', '0x080b416c', '0x080b3584', '0x080b420c'],
  },
  {
    id: 'E114-F21',
    category: 'protocol',
    severity: 'medium',
    summary: '15 downlink and 7 uplink quest opcodes route through zoned; six dynamic constructors compute declared length from payload counts but natural maximum lengths exceed copy capacities.',
    consequence: 'Large payload counts can overflow fixed constructor copy buffers unless caller data is bounded elsewhere.',
    anchors: ['0x080b08dc', '0x080b0b4c', '0x080b420c'],
  },
  {
    id: 'E114-F22',
    category: 'client',
    severity: 'high',
    summary: 'Client registry maps 0x10a/0x10b to 0x19d/0x19e, but the 133-entry dispatch table maps both selectors 132 to the shared epilogue at 0x45fa32, making those handlers no-ops; seven builders leave 11 payload bytes uninitialized in total.',
    consequence: 'Client-side handling for auto-register quest messages does not reach the expected handlers, and wire tails may contain stale stack bytes.',
    anchors: ['0x00456853', '0x0045fd7c', '0x0045ff90', '0x0045fa32', '0x004544c0'],
  },
  {
    id: 'E114-F23',
    category: 'repo-integration',
    severity: 'high',
    summary: 'Current Web gameplay still exposes the temporary sandbox-frontier-trial quest flow rather than consuming E114 contracts or original QST/DB data.',
    consequence: 'Static closure is not gameplay implementation; the positive track has not integrated this task engine contract.',
    anchors: ['gayax-web/src/npc-gameplay.js:26', 'gayax-web/src/realtime.js:1608', 'gayax-web/src/db.js:926'],
  },
];

const allResiduals = [
  {
    id: 'E114-R01',
    grade: 'B',
    category: 'table-loader',
    text: 'NewQuest characteristics/repeatable at offset +5 is not loaded; no runtime mechanism restoring it was found.',
    next: 'Diff loader against database row bytes and test Repeatable quest selection/listing with a real NewQuest dataset.',
  },
  {
    id: 'E114-R02',
    grade: 'B/C',
    category: 'persistence',
    text: 'ICharQuest DDL lacks QuestStepID01..12 while runtime read/save SQL references them.',
    next: 'Inspect deployed database schema/migrations and capture actual query success/failure behavior.',
  },
  {
    id: 'E114-R03',
    grade: 'B',
    category: 'matcher',
    text: 'QNA answer index 0 reads Question at step+0x0c instead of rejecting input.',
    next: 'Confirm client command parser output and whether production steps ever provide nonzero Question with answer 0.',
  },
  {
    id: 'E114-R04',
    grade: 'B/C',
    category: 'state',
    text: 'Running slot index guard rejects only >12; negative indexes can write f31c and index 12 overlaps f350.',
    next: 'Reproduce invalid-index packets in an isolated process and decide compatibility versus fail-closed handling.',
  },
  {
    id: 'E114-R05',
    grade: 'B',
    category: 'matcher',
    text: 'InputType 5..9 bypasses questerId matching.',
    next: 'Trace all producers of these input types to confirm whether caller identity is constrained elsewhere.',
  },
  {
    id: 'E114-R06',
    grade: 'B',
    category: 'matcher',
    text: 'getitem validates only the first input item ID and recomputes required counts from inventory; supplied pairs/quantities are ignored.',
    next: 'Capture a live getitem step result with mismatched pair payloads to confirm client/server behavior.',
  },
  {
    id: 'E114-R07',
    grade: 'B',
    category: 'producer',
    text: 'Goal completion uses strict squared-distance < radius squared, so exactly-on-boundary coordinates do not trigger.',
    next: 'Capture coordinates at the boundary in a deterministic harness and verify x87 rounding for non-integer values.',
  },
  {
    id: 'E114-R08',
    grade: 'B/C',
    category: 'state-machine',
    text: 'Skipped-level replay feeds &f379 as a 32-bit pointer and depends on f37a..f37c being zero.',
    next: 'Verify zero invariant across player allocation and level-up paths, then test corrupted-tail behavior in isolation.',
  },
  {
    id: 'E114-R09',
    grade: 'B',
    category: 'state',
    text: 'is_quest_completed asserts on questId=0 or >2048.',
    next: 'Identify callers that can pass invalid/instant IDs and observe assertion handling in a disposable runtime.',
  },
  {
    id: 'E114-R10',
    grade: 'B/C',
    category: 'state-machine',
    text: 'Invalid next-step paths reward and save without consuming the slot; terminal missing NewQuest rewards without clearing/saving.',
    next: 'Replay both malformed-data paths in a test process to quantify duplicate reward exposure and crash/assert behavior.',
  },
  {
    id: 'E114-R11',
    grade: 'B',
    category: 'lifecycle',
    text: 'QuestCmd omits save and kill/goal cleanup, CloseProvideQuest omits 0x197, and StopQuestStep is empty.',
    next: 'Trace client UI expectations and cross-handler state transitions for these commands under live sessions.',
  },
  {
    id: 'E114-R12',
    grade: 'B',
    category: 'reward',
    text: 'OutputType 2/3 and output args have no gameplay effect; RewardAdvnExp/WarExp/Art and RewardItem2-only are ignored.',
    next: 'Check whether another caller consumes those fields or QST compiler maps them elsewhere.',
  },
  {
    id: 'E114-R13',
    grade: 'B',
    category: 'reward',
    text: 'Lore/dry-run reward failures do not roll back exp/money and actual item give results are ignored.',
    next: 'Run isolated reward failure injections against inventory capacity and lore-item conditions.',
  },
  {
    id: 'E114-R14',
    grade: 'B',
    category: 'producer',
    text: 'Kill/goal registration failures and full-slot results are ignored by process_stepinput_runningquest.',
    next: 'Observe quest progression when slots are saturated or type6 NPC spawn lookup fails.',
  },
  {
    id: 'E114-R15',
    grade: 'B',
    category: 'state',
    text: 'clear_running_quest leaves holes and treats questId=0 as a prefix wildcard; check_quest_runningidx(0) matches an empty slot.',
    next: 'Exercise zero-quest and sparse-slot cases against real persistence round trips.',
  },
  {
    id: 'E114-R16',
    grade: 'B',
    category: 'client',
    text: 'Client registry maps 0x10a/0x10b to 0x19d/0x19e but dispatch selector 132 reaches shared epilogue no-op.',
    next: 'Capture live client rendering/state transitions for auto-register quest packets and confirm UI handles them elsewhere.',
  },
  {
    id: 'E114-R17',
    grade: 'B',
    category: 'client',
    text: 'Seven client builders leave 11 payload bytes uninitialized across their stack frames.',
    next: 'Capture emitted packet bytes under varying stack contents to determine whether uninitialized tails leak or are ignored.',
  },
  {
    id: 'E114-R18',
    grade: 'B/C',
    category: 'protocol',
    text: 'Six dynamic length rules have natural maxima exceeding fixed copy capacities (e.g. DL-23 65,552 vs 276).',
    next: 'Determine producer-side bounds and exercise maximum lengths in an isolated packet constructor harness.',
  },
  {
    id: 'E114-R19',
    grade: 'C',
    category: 'coverage',
    text: 'Quest samples cover only qst_files 100,124,125 plus manual/tool/string table; full QST corpus and DB row counts are not enumerated.',
    next: 'Run a deterministic full-corpus parse/cross-reference and load ledger for every QST/NewQuest/NewQuestStep row.',
  },
  {
    id: 'E114-R20',
    grade: 'C/D',
    category: 'repo-integration',
    text: 'Web still uses temporary sandbox-frontier-trial quests; no E114 contract is wired into product runtime.',
    next: 'Replace temporary quest logic with data-driven task engine only after runtime contracts and full corpus checks are available.',
  },
  {
    id: 'E114-R21',
    grade: 'C/D',
    category: 'runtime',
    text: 'No live client/server, network capture, SSH, database connection, or dynamic failure injection was executed.',
    next: 'Use a disposable replay environment to verify packet framing, persistence, concurrency, and recovery paths.',
  },
];

const implementationRequirements = [
  {
    id: 'E114-IR01',
    area: 'table-loader',
    requirement: 'Load NewQuest and NewQuestStep with exact strides/field offsets, prove repeatable handling against real data, and preserve five localized text-table loaders/fallback strings.',
    verification: 'Full-corpus table diff and round-trip load fixture matching 17/24 field maps and stride 56/92.',
    findingIds: ['E114-F01', 'E114-F02', 'E114-R01', 'E114-R19'],
  },
  {
    id: 'E114-IR02',
    area: 'persistence',
    requirement: 'Align ICharQuest runtime SQL with the actual DDL before claiming durable task persistence; do not silently drop QuestStepID01..12.',
    verification: 'Schema migration/read-save integration test on the canonical database snapshot.',
    findingIds: ['E114-F03', 'E114-R02'],
  },
  {
    id: 'E114-IR03',
    area: 'state',
    requirement: 'Implement two 128-byte completion bitmaps with one-based 1..2048 indexing and explicit handling for invalid/instant quest IDs.',
    verification: 'Boundary tests for IDs 0,1,8,1024,1025,2048,2049.',
    findingIds: ['E114-F04', 'E114-R09'],
  },
  {
    id: 'E114-IR04',
    area: 'state',
    requirement: 'Implement the 12-slot running list, 3 kill slots, 2 goal slots, sparse clear semantics, and running index/type encoding documented by E114.',
    verification: 'Slot fixture models holes, questId=0 prefix clear, type=runningIndex+1, and invalid-index policy.',
    findingIds: ['E114-F05', 'E114-F06', 'E114-F12', 'E114-R04', 'E114-R15'],
  },
  {
    id: 'E114-IR05',
    area: 'matcher',
    requirement: 'Match all nine InputTypes exactly, including questerId scope, QNA index behavior, inventory-based getitem checks, and return-code distinctions.',
    verification: 'Table-driven tests for all nine types, quester mismatch, boundary answers, item counts, kill tuples, and levels.',
    findingIds: ['E114-F07', 'E114-F08', 'E114-F09', 'E114-R03', 'E114-R05', 'E114-R06'],
  },
  {
    id: 'E114-IR06',
    area: 'producer',
    requirement: 'Implement money, killnpc, goto, and goal registration producers with exact event ordering, inclusive mob bounds, strict goal boundary, and slot caps.',
    verification: 'Fixture vectors cover copper/item money paths, byte count wrap, strict radius boundary, seven-slot registration, and type6 spawn lookup.',
    findingIds: ['E114-F10', 'E114-F11', 'E114-F12', 'E114-R07', 'E114-R14'],
  },
  {
    id: 'E114-IR07',
    area: 'reward',
    requirement: 'Apply reward order reply -> exp -> money -> RewardItem1-gated items and document the original no-rollback/ignored-field behavior until a deliberate compatibility decision is made.',
    verification: 'Tests for item order, RewardItem2-only, lore/dry-run failure, actual failure, and ignored fields.',
    findingIds: ['E114-F13', 'E114-F14', 'E114-R12', 'E114-R13'],
  },
  {
    id: 'E114-IR08',
    area: 'state-machine',
    requirement: 'Implement flag=1 non-consume responses, terminal <=9 branching, QNA next-step adjustment, registration types 5/6/8, cleanup, and save-last ordering.',
    verification: 'State-machine fixtures assert exact event ordering and outputs for terminal, next, invalid-next, and cleanup paths.',
    findingIds: ['E114-F15', 'E114-F16', 'E114-F17', 'E114-R08', 'E114-R10'],
  },
  {
    id: 'E114-IR09',
    area: 'provider',
    requirement: 'Implement provider list filtering/cap64/12-item pages/36-byte titles/504-byte packet and auto-register ProvideType=2/ProvideArg1==level/ignored ProvideArg2/save-then-send.',
    verification: 'Provider fixture covers 65 eligible records, all skip reasons, empty list, level match, repeatable completion, and full slots.',
    findingIds: ['E114-F18', 'E114-F19'],
  },
  {
    id: 'E114-IR10',
    area: 'lifecycle',
    requirement: 'Implement quest command, close-provider, stop, and terminate behavior only after resolving the E114 lifecycle gaps against live UI expectations.',
    verification: 'Callback/send/save assertions for all four handlers plus reconnect/terminate scenario.',
    findingIds: ['E114-F20', 'E114-R11'],
  },
  {
    id: 'E114-IR11',
    area: 'protocol',
    requirement: 'Wire 15 downlink constructors and 7 zoned uplinks with DL-21..26 dynamic declared-length formulas and copy-capacity guards.',
    verification: 'Byte-identical framing/model tests at minimum/maximum/oversize and unknown-opcode fallback.',
    findingIds: ['E114-F21', 'E114-R18'],
  },
  {
    id: 'E114-IR12',
    area: 'client',
    requirement: 'Match client builder wire lengths/command parser and implement the observed 133-entry dispatch behavior, including explicit handling for 0x19d/0x19e no-op routes.',
    verification: 'Packet builder snapshots and selector-to-handler routing tests for 0x190..0x19e.',
    findingIds: ['E114-F22', 'E114-R16', 'E114-R17'],
  },
  {
    id: 'E114-IR13',
    area: 'repo-integration',
    requirement: 'Retire temporary sandbox-frontier-trial quest flow and consume E114 contracts/data only after corpus and runtime prerequisites are met.',
    verification: 'Web tests use original quest IDs/data and no temporary quest definitions remain.',
    findingIds: ['E114-F23', 'E114-R20'],
  },
  {
    id: 'E114-IR14',
    area: 'runtime',
    requirement: 'Validate E114 statically derived behavior in a disposable client/server replay environment with real persistence and packet capture.',
    verification: 'Replay transcript, DB state diff, and failure-injection report linked back to E114 residuals.',
    findingIds: ['E114-R21'],
  },
];

const statusProposals = [
  {
    target: 'RR-14-U06',
    current: 'D-open',
    proposed: 'B-partial',
    rationale: 'Static table, state, matcher, reward, producer, provider, state-machine, uplink/downlink, and client chain contracts are closed with deterministic fixtures; runtime/DB/live replay, full corpus, and Web integration remain open.',
    proposalOnly: true,
  },
];

const commonContractMeta = {
  schemaVersion: 1,
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  date: ROUND.date,
  routes: ROUND.routes,
  status: ROUND.status,
  staticOnly: true,
  syntheticOnly: true,
  runtimeClaim: false,
};

const functionInventory = Object.values(functions).map((entry) => ({
  name: entry.name,
  address: entry.address,
  size: entry.size,
  sha256: entry.sha256,
  entryFirst16Hex: entry.entryFirst16Hex,
}));
const dispatchFunctionInventory = Object.values(dispatchFunctions).map((entry) => ({
  name: entry.name,
  address: entry.address,
  size: entry.size,
  sha256: entry.sha256,
  entryFirst16Hex: entry.entryFirst16Hex,
}));
const callEdgeInventory = callEdgeEvidence
  .map((entry) => ({ ...entry }))
  .sort((left, right) => parseHex(left.site) - parseHex(right.site) || left.target.localeCompare(right.target));

const functionFindings = (categories) => allFindings.filter((entry) => categories.includes(entry.category));
const functionResiduals = (categories) => allResiduals.filter((entry) => categories.includes(entry.category));
const functionRequirements = (categories) => implementationRequirements.filter((entry) =>
  entry.findingIds.some((findingId) => {
    const finding = allFindings.find((candidate) => candidate.id === findingId);
    if (finding) return categories.includes(finding.category);
    const residual = allResiduals.find((candidate) => candidate.id === findingId);
    return residual && categories.includes(residual.category);
  }),
);

const questEngineCategories = [
  'table-loader',
  'persistence',
  'state',
  'state-machine',
  'provider',
  'lifecycle',
  'repo-integration',
  'coverage',
  'runtime',
];
const inputRewardCategories = ['matcher', 'reward', 'producer', 'state-machine'];
const protocolCategories = ['protocol', 'client'];

const questTableContract = {
  sqlAddresses: Object.fromEntries(Object.entries(sqlAddresses).map(([name, address]) => [name, hex(address)])),
  sqlStrings,
  newQuest: {
    tableSymbol: 'newquest_table',
    tableAddress: hex(tableVirtual),
    countSymbol: 'nNewQuestTable',
    countAddress: hex(tableCountVirtual),
    rowStrideBytes: 56,
    declaredColumnCount: newQuestColumns.length,
    declaredColumns: newQuestColumns,
    loadedFieldCount: newQuestFields.length,
    unloadedCharacteristicsOffset: 5,
    unloadedRepeatableBit: true,
    loadedFields: newQuestFields,
  },
  newQuestStep: {
    tableSymbol: 'newqueststep_table',
    tableAddress: hex(tableStepVirtual),
    countSymbol: 'nNewQuestStepTable',
    countAddress: hex(tableStepCountVirtual),
    rowStrideBytes: 92,
    declaredColumnCount: newQuestStepColumns.length,
    declaredColumns: newQuestStepColumns,
    loadedFieldCount: newQuestStepFields.length,
    loadedFields: newQuestStepFields,
  },
  icharQuest: {
    ddlColumns: icharQuestDdlColumns,
    ddlHasQuestStepColumns: false,
    completeQuestColumns: ['CompleteQuest1 char(128) binary', 'CompleteQuest2 char(128) binary'],
    runtimeReadDeclaresSlots: 12,
    runtimeRead: sqlStrings.questRead,
    runtimeInsert: sqlStrings.questInsert,
    runtimeUpdatePrefix: sqlStrings.questUpdatePrefix,
    runtimeUpdateSecond: sqlStrings.questUpdateSecond,
    runtimeStepAssignFormat: sqlStrings.questStepAssign,
    runtimeWhere: sqlStrings.questWhere,
  },
  textTables: {
    loaders: textLoaders,
    languages: { explicit: { '1252': 'en', '936': 'cn' }, default: 'kr' },
    fallbackStrings: {
      title: sqlStrings.fallbackTitle,
      desc: sqlStrings.fallbackDesc,
      stepDesc: sqlStrings.fallbackStepDesc,
      question: sqlStrings.fallbackQuestion,
      answer: sqlStrings.fallbackAnswer,
    },
  },
  samples: questSamples,
  pathTool: {
    compileCommand: loadedInputs.compilequest_make.bytes.toString('latin1').trim(),
    manualTokensVerified: [
      'repeatable', 'questid', 'inputtype', 'dclick', 'qna', 'giveitem',
      'givemoney', 'gotoarea', 'gotonpc', 'getitem', 'killnpc', 'levelup',
      'rewarditem', 'rewardexp', 'rewardmoney', 'rewardart', 'uselast',
      'cancel', 'done', 'compilequest',
    ],
    manualQuestIdRange: '1..1024',
    stringTableNames: [
      'string_quest_title',
      'string_quest_desc',
      'string_queststep_desc',
      'string_queststep_question',
      'string_queststep_answer',
    ],
  },
};

const persistenceStateContract = {
  ...persistenceContracts,
  bitMasks,
  completionSemantics: {
    encoding: 'one-based questId: byte=(questId-1)>>3, bit=(questId-1)&7',
    validRange: [1, 2048],
    instantThreshold: 'questId > 0x800',
    invalidAssertions: [0, 2049],
  },
  clearSemantics: {
    inPlace: true,
    compacts: false,
    stopsAtFirstEmpty: true,
    wildcardQuestIdZero: true,
    returnedFields: ['clearedCount', 'clearedQuestIds'],
  },
  runningIndexSemantics: {
    keyEncoding: 'questId * 1000 + stepId',
    scansAll12Slots: true,
    zeroQuestIdMatchesEmptySlot: true,
    guard: 'index > 12 rejected; negative and index 12 are not rejected',
  },
  skippedLevelPayload: {
    pointerExpression: '&player+0xf379 passed as 32-bit input pointer',
    readsDwordRange: 'f379..f37c',
    adjacentZeroDependency: true,
    replayLevelSequence: 'oldLevel+1 .. currentLevel inclusive',
  },
};

const providerLifecycleContract = {
  providerList: {
    filters: [
      'skip instant questId > 0x800',
      'require ProvideType == 1',
      'require execute-condition result == 0',
      'skip already running',
      'skip completed unless repeatable',
    ],
    maxSelected: 64,
    pageSize: 12,
    titleBytes: 36,
    packetCapacityBytes: 504,
    emptyListSendsNoPacket: true,
    capSkippedCount: providerCapResult.capSkipped,
  },
  autoRegister: {
    entryRequiresProvideType: 2,
    recordRequiresProvideType: 2,
    matchesProvideArg1ToLevel: true,
    provideArg2Ignored: true,
    filters: ['condition==0', 'not running', 'not completed unless repeatable'],
    writesStartQuestStepId: true,
    eventOrder: ['request-save', 'send-auto-register'],
    fullSlotResult: 0,
  },
  lifecycle: {
    beginQuestProvider: 'requires spawn state=2 and packet6 type=14, increments spawn NPCSessionCount, installs session, sends list',
    sendProvideQuestList: 'builds per-page provider list packets only when eligible list non-empty',
    DoUpCloseProvideQuest: 'decrements NPCSessionCount and clears spawn state; does not call send_CloseProvideQuest',
    terminateProvideQuest: 'sends close packet and clears state',
    DoUpQuestCmd: 'accepts command/quest id path, calls clear_running_quest and sends command; no request-save and no kill/goal cleanup',
    DoUpStopQuestStep: '10-byte empty stub',
  },
};

const stateMachineContract = {
  dispatchOrder: [
    'flag==1 non-consume branch',
    'handle_queststep_input',
    'handle_queststep_output',
    'handle_queststep_reward',
    'capture level-skip state',
    'terminal NextStepID<=9 or resolve NextStepID>9',
    'optional register_quest_mmm_idx for next types 5/6/8',
    'cleanup spawn state and request_save',
  ],
  flag1NonConsume: {
    inputType2: 'resend QNA and set spawn state 0->2',
    otherInput: 'say Question text only if nonzero; set spawn state 0->2',
    noReward: true,
    noSave: true,
    noSlotConsumption: true,
  },
  terminalBranch: {
    condition: 'NextStepID <= 9',
    missingNewQuest: 'return 0 after reward; slot unchanged; no cleanup/save',
    presentNewQuest: 'clear running slot, optionally write completion, send done, cleanup, save',
    completionCondition: 'NextStepID != 9 && newQuest.questId <= 0x800',
  },
  nextStepBranch: {
    condition: 'NextStepID > 9',
    qnaAdjustment: 'inputType==2 && step.Answer1!=0 -> requestedNext = NextStepID + input.answer - 1 (uint32)',
    invalidLookup: 'return 1 after reward/save/cleanup with current slot unchanged',
    validLookup: 'set new slot, send next, resend QNA if type2, register type5/6/8 ignoring failure, cleanup, save',
  },
  cleanup: {
    condition: 'spawn.state == 2 && spawn.word6 == 4',
    effect: 'spawn.state = 0 before request_save',
  },
  levelSkip: {
    when: 'levelAfter > levelBefore',
    stateOffset: '0xf378 = 9',
    oldLevelOffset: '0xf379 = (uint8)(levelBefore + 1)',
  },
};

const questEngineSyntheticFixtures = {
  bitmap: {
    populatedIds: bitmapFixtures.populatedIds,
    boundaries: {
      zeroAsserts: true,
      over2048Asserts: true,
      instant2048: false,
      instant2049: true,
    },
  },
  slots: {
    locateQuest124: runningQuestIndex(runningFixtureSlots, 124),
    locateQuest125: runningQuestIndex(runningFixtureSlots, 125),
    locateZeroFirstEmpty: runningQuestIndex(runningFixtureSlots, 0),
    clearQuest100Slots: clearedRunning.slots,
    clearQuest100Count: clearedRunning.clearedCount,
    clearQuest100Ids: clearedRunning.clearedQuestIds,
    clearZeroPrefixSlots: prefixCleared.slots,
    clearZeroPrefixCount: prefixCleared.clearedCount,
    clearZeroPrefixIds: prefixCleared.clearedQuestIds,
    index12Offset: index12Write.writtenOffset,
    index13Rejected: index13Write.accepted === false,
    negativeIndexOffset: setRunningSlot(runningFixtureSlots, -1, 100001).writtenOffset,
  },
  conditions: {
    record: conditionRecord,
    player: conditionPlayer,
    outcomes: {
      valid: 0,
      levelBelow: 1,
      levelAbove: 1,
      race: 2,
      class: 3,
      preQuest: 4,
    },
  },
  provider: {
    cap64Selected: providerCapResult.selected.length,
    pageLengths: providerCapResult.pageLengths,
    capSkipped: providerCapResult.capSkipped,
    skipReasons: providerSkipResult.skipped.map((entry) => entry.reason),
    repeatableSelected: providerSkipResult.selected.map((entry) => entry.questId),
    emptyNotSent: providerEmptyResult.emptyNotSent,
  },
  autoRegister: {
    selectedQuestId: autoResult.record.questId,
    selectedStepId: autoResult.startQuestStepId,
    slotIndex: autoResult.slotIndex,
    events: autoResult.events,
    rejectsWrongProvideType: true,
    fullSlotsResult: autoRunningFull.result,
    repeatableCompletedAccepted: autoRepeatableCompleted.result,
    unloadedRepeatableCompletedSkipped: autoCompletedSkipped.reason,
  },
  lifecycle: providerLifecycleContract.lifecycle,
};

const questEngineContract = {
  schema: 'gayax-e114-quest-engine-contract-v1',
  artifact: 'gayax-e114-quest-engine-contract-v1',
  ...commonContractMeta,
  sourceScope: {
    engines: ['zoned', 'gamed', 'accountd', 'gayax.bin'],
    questSamples: questSamples.map((sample) => sample.questId),
    functionCount: functionInventory.length,
    callEdgeCount: callEdgeInventory.length,
    assertionCountAtBuild: assertions.length,
  },
  inputs: inputArtifacts,
  functions: functionInventory,
  dispatchFunctions: dispatchFunctionInventory,
  callEdges: callEdgeInventory,
  tables: questTableContract,
  persistenceState: persistenceStateContract,
  providerLifecycle: providerLifecycleContract,
  stateMachine: stateMachineContract,
  syntheticFixtures: questEngineSyntheticFixtures,
  findings: functionFindings(questEngineCategories),
  residuals: functionResiduals(questEngineCategories),
  implementationRequirements: functionRequirements(questEngineCategories),
  statusProposals,
  readonlyBoundary,
};

const inputRewardSyntheticFixtures = {
  inputMatcher: {
    qna: {
      answer1ZeroAutoPass: 1,
      answerZeroReadsQuestion: 1,
      answerZeroQuestionZeroRejected: 0,
      answerOneAllowed: 1,
      answerFiveAllowed: 1,
      answerSixRejected: 0,
      questerMismatchRejected: 0,
    },
    questerScope: {
      giveitemMismatch: 0,
      moneyMismatch: 0,
      gotoareaMismatch: 1,
      gotonpcMismatch: 1,
      getitemMismatch: 1,
      killnpcMismatch: 1,
      levelupMismatch: 1,
    },
    getitem: {
      countsMeetRequirements: 1,
      shortage: 0,
      secondRequirementFirstItemAccepted: 1,
      unrelatedFirstItemRejected: 0,
      suppliedPairsIgnored: 1,
    },
    killnpc: {
      exactTuple: 1,
      mismatch: 0,
    },
    levelup: {
      exact: 1,
      mismatch: 0,
    },
  },
  reward: {
    normalOrder: normalReward.events.map((event) => event.kind),
    normalItems: normalReward.events
      .filter((event) => event.kind === 'give-item-actual')
      .map((event) => event.itemId),
    ignoredFields: normalReward.ignoredFields,
    rewardItem2OnlySkipped: item2Only.itemResult === null,
    loreFailureLeavesExpMoney: loreFailure.events.filter((event) =>
      ['give-exp', 'give-money'].includes(event.kind)).length,
    dryRunFailureNoActual: !dryRunFailure.events.some((event) => event.kind === 'give-item-actual'),
    actualFailureIgnored: actualFailure.itemResult.result === 1,
  },
  producers: {
    money: {
      copperPathOrder: copperFirst.events.map((event) => event.kind),
      copperPathMatched: copperFirst.matched,
      noSlotsResult: noCopperNoItems.result,
      noSlotsSubmittedType: noCopperNoItems.submittedType,
      fallbackPairItems: moneySlotWindow.pairs.map((pair) => pair.itemId),
      fallbackMatched: moneySlotWindow.matched,
    },
    kill: {
      outOfRange: killOutOfRange.triggered,
      minMaxCounts: [1, 2],
      thirdTriggered: killThird.triggered,
      thirdTuple: killThird.tuple,
      thirdEvents: killThird.events.map((event) => event.kind),
      byteCountWrapToZero: killOverflowSlots[0].count,
      byteOverflowDoesNotTrigger: killOverflow.triggered === false,
      secondSlotTrigger: killSecond.slotIndex,
    },
    goto: {
      inside: modelGotoMatch({ goalSlot: gotoRadius, point: { x: 12, y: 23, z: 30 } }),
      boundaryEqualRadius: modelGotoMatch({ goalSlot: gotoRadius, point: { x: 13, y: 24, z: 30 } }),
      outside: modelGotoMatch({ goalSlot: gotoRadius, point: { x: 14, y: 24, z: 30 } }),
      triggerEvents: gotoTriggered.events.map((event) => event.kind),
      secondSlotIndex: gotoSecond.slotIndex,
    },
    register: {
      killTypesFilled: killRegistrationSlots.map((slot) => slot.type),
      killFourthFails: killRegistrationFull.reason,
      goalAreaCoords: goalAreaSlots[0],
      goalThirdFails: goalAreaFull.reason,
      goalNpcCoords: goalNpcSlots[0],
      goalNpcMissingReason: goalNpcMissing.reason,
    },
  },
  stateMachine: {
    flag1: {
      qnaEvents: nonConsumeQna.events,
      sayEvents: nonConsumeSay.events,
      noReward: nonConsumeQna.reward === null,
      noSave: nonConsumeQna.saved === false,
      spawnStateAfter: nonConsumeQnaSpawn.state,
    },
    terminal: {
      eventOrder: terminalResult.events.map((event) => event.kind),
      slotAfter: terminalResult.slotAfter,
      completionWritten: terminalResult.completionWritten,
      done: terminalResult.done,
      saved: terminalResult.saved,
      skipLevelState: terminalResult.skipLevelState,
      spawnStateAfter: terminalSpawn.state,
      nextNineCompletion: nextNineResult.completionWritten,
      instant2049Completion: terminalInstantQuest.completionWritten,
    },
    missingNewQuest: {
      result: missingNewQuestResult.result,
      rewardExp: missingNewQuestResult.reward.expGranted,
      slotAfter: missingNewQuestResult.slotAfter,
      done: missingNewQuestResult.done,
      saved: missingNewQuestResult.saved,
      logged: missingNewQuestResult.events.some((event) => event.kind === 'log-missing-newquest'),
      replayRewardTotal: missingNewQuestResult.reward.expGranted + missingNewQuestReplay.reward.expGranted,
    },
    qnaNext: {
      adjustedRequest: requestedNextSteps,
      noAdjustWhenAnswer1Zero: qnaNextNoAdjust,
      answerZeroAdjustedTo: qnaAnswerZeroUnderflow,
      nonQnaRequested: nonQnaAdjust,
      newSlot: qnaNextResult.slotAfter,
      resendStepId: qnaNextResult.events.find((event) => event.kind === 'resend-question').stepId,
    },
    nextRegistration: {
      goalOk: goalNextResult.registration.ok,
      goalType: goalNextSlots[0].type,
      npcGoal: npcNextSlots[0],
      killType: killNextSlots[0].type,
      killFailureIgnoredResult: killNextFullResult.result,
      killFailureStillSaved: killNextFullResult.saved,
      killFailureRegistrationOk: killNextFullResult.registration.ok,
    },
    invalidNext: {
      result: invalidNextResult.result,
      rewardExp: invalidNextResult.reward.expGranted,
      slotAfter: invalidNextResult.slotAfter,
      done: invalidNextResult.done,
      saved: invalidNextResult.saved,
      spawnStateAfter: invalidNextSpawn.state,
      replayRewardTotal: invalidNextResult.reward.expGranted + invalidNextReplay.reward.expGranted,
      nonmatchingSpawnKept: invalidNextOtherSpawn.state,
      clearEventOnNonmatchingSpawn: invalidNextOtherResult.events.some((event) => event.kind === 'clear-spawn-state'),
    },
    skippedLevelPayload: {
      zeroTail: modelReplaySkippedLevelPayload([5, 0, 0, 0]),
      nonzeroAdjacentByte: modelReplaySkippedLevelPayload([5, 1, 0, 0]),
      replaySequence: modelReplaySkippedLevelUps(7, 5),
    },
  },
};

const inputRewardContract = {
  schema: 'gayax-e114-input-reward-contract-v1',
  artifact: 'gayax-e114-input-reward-contract-v1',
  ...commonContractMeta,
  inputTypes: inputTypeSpecs,
  outputTypes: outputTypeSpecs,
  matcherContract: {
    questerCheckSplit: 'inputType <= 4 compares questerId before type dispatch; inputType > 4 enters high-type switch first',
    returnCodes: {
      matched: 1,
      giveitemOrMoneyMismatch: 2,
      dclickStepTypes2To4: 2,
      getitemMismatchOrShortage: 0,
      killnpcMismatch: 0,
      levelupMismatch: 0,
      otherMismatch: 0,
    },
    qnaAnswerZeroAlias: {
      indexExpression: 'answer - 1',
      effectiveField: 'step+0x0c (Question)',
      acceptedUpperBound: 5,
      lowerBoundCheckPresent: false,
    },
    getitemSelection: {
      firstItemPrecheck: 'input[0] == Answer1 || input[0] == Answer3',
      countsSource: 'count_item_in_pl_items per required item',
      ignoresInputPairQuantities: true,
    },
  },
  rewardContract: {
    order: ['reply', 'exp', 'money', 'reward-item'],
    itemGate: 'RewardItem1 != 0 gates give_player_quest_rewarditem',
    itemLoop: ['RewardItem1', 'RewardItem2'],
    itemPreconditions: ['lore check', 'dry-run give_player_itemid(flag=1) for both items', 'actual give_player_itemid(flag=0) for both items'],
    failureBehavior: {
      loreFailure: 'item routine returns 0; exp/money already granted are not rolled back',
      dryRunFailure: 'second dry-run failure returns 0; no actual calls; exp/money remain',
      actualFailure: 'actual return values are ignored; loop still attempts both items; routine returns 1',
    },
    ignoredFields: ['OutputArg1', 'OutputArg2', 'OutputArg3', 'RewardAdvnExp', 'RewardWarExp', 'RewardArt', 'RewardItem2-only'],
    outputHandler: 'only OutputType 2 or 3 calls mcount and returns 1; no gameplay mutation anchored',
  },
  producerContracts: {
    money: inputRewardSyntheticFixtures.producers.money,
    kill: {
      slots: 3,
      typeLookup: 'runningSlots[type-1] via player+f31c+type*4',
      mobRange: 'inclusive Answer1..Answer2',
      counter: 'byte increment at killSlot+3; wraps modulo 256',
      threshold: 'trigger when counter >= Answer3',
      order: ['copy tuple', 'process-stepinput type8', 'clear type and count'],
      ...inputRewardSyntheticFixtures.producers.kill,
    },
    goto: {
      slots: 2,
      acceptsStepTypes: [5, 6],
      distanceTest: 'float/x87 squared distance < radius^2 (strict)',
      order: ['process-stepinput step.inputType', 'clear type/x/y/z/radius'],
      ...inputRewardSyntheticFixtures.producers.goto,
    },
    register: {
      supportedTypes: [5, 6, 8],
      killCap: 3,
      goalCap: 2,
      typeEncoding: '(uint8)(runningSlotIndex + 1); 0 reserved free',
      type6SpawnOffsets: { x: 'spawn+0x154', y: 'spawn+0x158', z: 'spawn+0x15c', radius: 'step.Answer2' },
      ...inputRewardSyntheticFixtures.producers.register,
    },
  },
  stateMachine: stateMachineContract,
  syntheticFixtures: inputRewardSyntheticFixtures,
  findings: functionFindings(inputRewardCategories),
  residuals: functionResiduals(inputRewardCategories),
  implementationRequirements: functionRequirements(inputRewardCategories),
  readonlyBoundary,
};

const clientDispatchContract = {
  handlerAddress: hex(clientDispatchHandlerAddress),
  jumpTableAddress: hex(clientJumpTableAddress),
  jumpTableEntries: clientJumpTableEntries,
  selectorTableAddress: hex(clientSelectorTableAddress),
  sharedEpilogueAddress: hex(clientSharedEpilogueAddress),
  sharedEpilogueHex: clientSharedEpilogueHex,
  selectorRange190To19c: clientSelectorRouting,
  selectorNoopRoutes: clientNoopRouting,
  registryMappings: {
    '0x10a': '0x19d',
    '0x10b': '0x19e',
  },
  interpretation: '0x19d/0x19e are inside the 133-entry table at selector 132 and jump directly to the shared epilogue at 0x45fa32; they return without executing a quest handler.',
};

const protocolChainContract = {
  schema: 'gayax-e114-protocol-chain-contract-v1',
  artifact: 'gayax-e114-protocol-chain-contract-v1',
  ...commonContractMeta,
  downlinks: {
    count: verifiedDownlinks.length,
    rows: verifiedDownlinks,
    dynamicRules: dynamicProtocolFixture,
    dynamicFormulaCapacityChecks: dynamicCapacityRows,
  },
  uplinks: {
    count: verifiedUplinks.length,
    rows: verifiedUplinks,
    processCounts: {
      accountd: e85Registry.processes.accountd.registered.length,
      gamed: e85Registry.processes.gamed.registered.length,
      zoned: e85Registry.processes.zoned.registered.length,
    },
    registryRows: zonedQuestUplinks,
    routingFixture: uplinkRoutingFixture,
    unknownFallback: {
      accountd: 'DoUpUnknown',
      gamed: 'DoUpUnknown',
      zoned: 'DoUpUnknown',
    },
    dispatchFunctions: dispatchFunctionInventory,
  },
  client: {
    builders: clientBuilderCoverage,
    builderDetails: clientBuilders,
    uninitializedPayloadBytesTotal: clientBuilderCoverage.reduce(
      (sum, entry) => sum + entry.uninitializedPayloadBytes,
      0,
    ),
    commandStrings: clientCommandStringValues,
    parser: {
      address: hex(clientCommandParserAddress),
      size: clientCommandParserSize,
      questGradeRange: [1, 6],
      answerRange: [1, 5],
      closeBoolean: 1,
      stopCommand: 'stop',
      clearArgs: 'quest=0,arg2=0,arg3=0',
    },
    dispatch: clientDispatchContract,
  },
  syntheticFixtures: {
    dynamicProtocol: dynamicProtocolFixture,
    uplinkRouting: uplinkRoutingFixture,
    downlinkRoutes: downlinkSpecs.map((spec) => modelDownlinkRoute(spec.opcode)),
    clientBuilderUninitializedBytes: clientBuilderCoverage.map((entry) => [
      entry.opcode,
      entry.uninitializedPayloadBytes,
    ]),
    clientSelectorRouting,
    clientNoopRouting,
  },
  findings: functionFindings(protocolCategories),
  residuals: functionResiduals(protocolCategories),
  implementationRequirements: functionRequirements(protocolCategories),
  readonlyBoundary,
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: SCHEMA_DOCUMENT_ID,
  title: 'Gayax E114 quest engine static evidence manifest',
  type: 'object',
  additionalProperties: false,
  required: [...MANIFEST_REQUIRED_KEYS],
  properties: {
    schema: { const: `${SCHEMA_ID}-manifest` },
    schemaVersion: { const: 1 },
    artifact: { const: 'gayax-e114-quest-engine-manifest-v1' },
    evidenceId: { const: ROUND.evidenceId },
    issue: { const: ROUND.issue },
    round: { const: ROUND.index },
    routes: { type: 'object' },
    status: { const: ROUND.status },
    script: { $ref: '#/$defs/artifact' },
    files: { type: 'array', minItems: 4, items: { $ref: '#/$defs/artifact' } },
    expectedFiles: { type: 'array', minItems: 5, items: { type: 'string' } },
    selfExcluded: { const: 'manifest.json' },
    hashes: { type: 'object' },
    inputArtifacts: { type: 'object' },
    evidenceLedger: { type: 'array', minItems: 8, items: { $ref: '#/$defs/ledgerEntry' } },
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
    'quest-engine-contract.json': {
      required: [
        'schema', 'schemaVersion', 'artifact', 'evidenceId', 'issue', 'round',
        'routes', 'status', 'tables', 'persistenceState', 'stateMachine',
        'functions', 'callEdges', 'findings', 'residuals',
        'implementationRequirements', 'readonlyBoundary',
      ],
    },
    'input-reward-contract.json': {
      required: [
        'schema', 'schemaVersion', 'artifact', 'evidenceId', 'issue', 'round',
        'routes', 'status', 'inputTypes', 'outputTypes', 'matcherContract',
        'rewardContract', 'producerContracts', 'stateMachine', 'findings',
        'residuals', 'implementationRequirements', 'readonlyBoundary',
      ],
    },
    'protocol-chain-contract.json': {
      required: [
        'schema', 'schemaVersion', 'artifact', 'evidenceId', 'issue', 'round',
        'routes', 'status', 'downlinks', 'uplinks', 'client', 'findings',
        'residuals', 'implementationRequirements', 'readonlyBoundary',
      ],
    },
  },
};

assertDeepEqual('schema', 'schema_required_matches_manifest', schema.required, [...MANIFEST_REQUIRED_KEYS]);
assertDeepEqual('schema', 'quest_engine_required_keys_present', schema['x-gayax-documents']['quest-engine-contract.json'].required.every(
  (key) => Object.hasOwn(questEngineContract, key),
), true);
assertDeepEqual('schema', 'input_reward_required_keys_present', schema['x-gayax-documents']['input-reward-contract.json'].required.every(
  (key) => Object.hasOwn(inputRewardContract, key),
), true);
assertDeepEqual('schema', 'protocol_chain_required_keys_present', schema['x-gayax-documents']['protocol-chain-contract.json'].required.every(
  (key) => Object.hasOwn(protocolChainContract, key),
), true);
assertEqual('schema', 'function_inventory_matches_specs', functionInventory.length, functionSpecs.length);
assertEqual('schema', 'input_artifact_count', Object.keys(inputArtifacts).length, inputSpecs.length);
assertEqual('schema', 'findings_have_unique_ids', new Set(allFindings.map((entry) => entry.id)).size, allFindings.length);
assertEqual('schema', 'residuals_have_unique_ids', new Set(allResiduals.map((entry) => entry.id)).size, allResiduals.length);
assertEqual('schema', 'requirements_have_unique_ids', new Set(implementationRequirements.map((entry) => entry.id)).size, implementationRequirements.length);
assertEqual('schema', 'ledger_has_unique_ids', new Set(evidenceLedger.map((entry) => entry.id)).size, evidenceLedger.length);

const preFinalAssertionTotal = assertions.length;
const preFinalAssertionUnique = new Set(assertions.map((entry) => entry.id)).size;
const duplicateAssertionIds = [...assertions.reduce((counts, entry) => {
  counts.set(entry.id, (counts.get(entry.id) ?? 0) + 1);
  return counts;
}, new Map()).entries()].filter(([, count]) => count > 1);
assert(
  'schema',
  'assertion_ids_unique',
  preFinalAssertionUnique === preFinalAssertionTotal,
  `${preFinalAssertionUnique} == ${preFinalAssertionTotal}; duplicates=${JSON.stringify(duplicateAssertionIds)}`,
);
assertEqual('schema', 'assertion_failures_zero', assertions.filter((entry) => !entry.passed).length, 0);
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

const scriptManifest = artifact(scriptRelativePath, fs.readFileSync(scriptPath));
const serializedContracts = {
  'schema.json': Buffer.from(stableJson(schema), 'utf8'),
  'quest-engine-contract.json': Buffer.from(stableJson(questEngineContract), 'utf8'),
  'input-reward-contract.json': Buffer.from(stableJson(inputRewardContract), 'utf8'),
  'protocol-chain-contract.json': Buffer.from(stableJson(protocolChainContract), 'utf8'),
};
const contentFileNamesSorted = Object.keys(serializedContracts).sort();
const contentFileManifests = Object.fromEntries(
  contentFileNamesSorted.map((name) => [
    name,
    artifact(`${outputDirectoryRelative}/${name}`, serializedContracts[name]),
  ]),
);

const manifestObject = {
  schema: `${SCHEMA_ID}-manifest`,
  schemaVersion: 1,
  artifact: 'gayax-e114-quest-engine-manifest-v1',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  script: scriptManifest,
  files: contentFileNamesSorted.map((name) => contentFileManifests[name]),
  expectedFiles: [...OUTPUT_NAMES].sort(),
  selfExcluded: 'manifest.json',
  hashes: {
    script: { path: scriptManifest.path, sha256: scriptManifest.sha256 },
    content: Object.fromEntries(
      contentFileNamesSorted.map((name) => [name, contentFileManifests[name].sha256]),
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
    expectedReadbackMatchCount: OUTPUT_NAMES.length,
    writeModeIdempotent: true,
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
  OUTPUT_NAMES.map((fileName) => [
    fileName,
    artifact(`${outputDirectoryRelative}/${fileName}`, serializedOutputs[fileName]),
  ]),
);
const report = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  round: ROUND.index,
  routes: ROUND.routes,
  status: ROUND.status,
  findings: allFindings.length,
  residuals: allResiduals.length,
  evidenceLedger: evidenceLedger.length,
  implementationRequirements: implementationRequirements.length,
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
