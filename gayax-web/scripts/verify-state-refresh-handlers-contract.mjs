#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 57,
  evidenceId: 'E109',
  chain: 'C90',
  issue: '#56',
  routeKey: 'R1E109',
  primaryRoutes: Object.freeze(['RR-16-U04', 'RR-16-U02', 'RR-16-U05']),
  relatedRoutes: Object.freeze(['RR-09', 'RR-12']),
  status: 'B-partial',
});
const ROUTES = Object.freeze({
  primary: ROUND.primaryRoutes,
  related: ROUND.relatedRoutes,
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..', '..');
const scriptRelativePath = 'gayax-web/scripts/verify-state-refresh-handlers-contract.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e109-state-refresh-handlers';
const outputDirectory = path.join(
  projectRoot,
  'gayax-web',
  'output',
  'reverse-e109-state-refresh-handlers',
);
const writeMode = process.argv.includes('--write');

const serverRoot = process.env.GAYAX_E109_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E109_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const clientPath = process.env.GAYAX_E109_CLIENT_BIN
  ? path.resolve(process.env.GAYAX_E109_CLIENT_BIN)
  : path.join(projectRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin');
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
    id: 'e86_evidence',
    path: 'gayax-web/output/reverse-e86-framing/evidence.json',
    bytes: 85_393,
    sha256: '818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38',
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
    id: 'e95_evidence',
    path: 'gayax-web/output/reverse-e95-protocol-downlink/evidence.json',
    bytes: 1_513_324,
    sha256: '58247ee19b28909615a796ed1a6b7408c63cd3979be76fa4be6f9059aefa2ec2',
  },
  {
    id: 'e97_evidence',
    path: 'gayax-web/output/reverse-e97-active-zone-recovery/evidence.json',
    bytes: 166_638,
    sha256: '653a73f1aacd499f52b48f02876932a79df88e0e745135f13bd0bb5f694b6bf3',
  },
  {
    id: 'e100_schema',
    path: 'gayax-web/output/reverse-e100-appearance-state/schema.json',
    bytes: 8_559,
    sha256: '33acd7733a8af3275272f55ff031701565a9bae3c95aaa2ba77a25257cee3fa5',
  },
  {
    id: 'e100_contract',
    path: 'gayax-web/output/reverse-e100-appearance-state/contract.json',
    bytes: 5_995,
    sha256: '5cbc93f82fbf45ecfaf5d12fc0665530353c61eb4ee1a455a05c1ccd092aed03',
  },
  {
    id: 'e100_evidence',
    path: 'gayax-web/output/reverse-e100-appearance-state/evidence.json',
    bytes: 220_577,
    sha256: '213823076801142a66a60b31f7732180aa815dfa957c49e6492fd992c38fcbbd',
  },
  {
    id: 'e100_residuals',
    path: 'gayax-web/output/reverse-e100-appearance-state/residuals.json',
    bytes: 7_575,
    sha256: '59864ac40a4ecb635b267045f853b0ada430d73eb35ca688d45b983b3e373b1b',
  },
  {
    id: 'e100_manifest',
    path: 'gayax-web/output/reverse-e100-appearance-state/manifest.json',
    bytes: 2_463,
    sha256: '38e9c084faafa52091b6d6302a16e506f78fc5d9843e87531a8304aebb2a36bb',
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

const clientResult = readIdentity(clientPath, INPUT_SPECS.client);
const serverResult = readIdentity(serverPath, INPUT_SPECS.server);
const clientBuffer = clientResult.bytes;
const serverBuffer = serverResult.bytes;
const dependencyResults = DEPENDENCY_SPECS.map(readDependency);
const dependencies = Object.fromEntries(
  dependencyResults.map((entry) => [entry.identity.id, entry]),
);
const dependencyJson = Object.fromEntries(
  dependencyResults.map((entry) => [entry.identity.id, entry.json]),
);

function parsePe(buffer) {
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
  assertEqual('client-pe', 'client_image_base', imageBase, 0x0040_0000);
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
  assertEqual('client-pe', 'client_section_count', sectionCount, 5);
  assertDeepEqual('client-pe', 'client_sections', sections, [
    {
      name: '.text',
      virtualSize: 2_541_922,
      virtualAddress: 0x1000,
      rawSize: 2_543_616,
      rawOffset: 0x1000,
    },
    {
      name: '.rdata',
      virtualSize: 1_576_578,
      virtualAddress: 0x26e000,
      rawSize: 1_576_960,
      rawOffset: 0x26e000,
    },
    {
      name: '.data',
      virtualSize: 870_676,
      virtualAddress: 0x3ef000,
      rawSize: 155_648,
      rawOffset: 0x3ef000,
    },
    {
      name: '.data1',
      virtualSize: 2_336,
      virtualAddress: 0x4c4000,
      rawSize: 4_096,
      rawOffset: 0x415000,
    },
    {
      name: '.rsrc',
      virtualSize: 53_112,
      virtualAddress: 0x4c5000,
      rawSize: 53_248,
      rawOffset: 0x416000,
    },
  ]);
  const textSection = sections.find((section) => section.name === '.text');
  function virtualToFileOffset(address) {
    const relativeAddress = address - imageBase;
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
  return {
    buffer,
    imageBase,
    sections,
    textSection,
    virtualToFileOffset,
    readVirtual,
  };
}

function parseElf(buffer) {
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
  assertEqual('server-elf', 'server_program_header_count', programHeaderCount, 6);
  assertEqual('server-elf', 'server_section_header_count', sectionHeaderCount, 29);
  const textSection = sections.find((section) => section.name === '.text');
  assertEqual('server-elf', 'server_text_address', textSection.address, 0x0804_a250);
  assertEqual('server-elf', 'server_text_file_offset', textSection.fileOffset, 0x2250);
  assertEqual('server-elf', 'server_text_size', textSection.size, 1_004_384);
  const bssSection = sections.find((section) => section.name === '.bss');
  assert(
    'server-elf',
    'server_bss_covers_globals',
    bssSection.address <= 0x083e_982c &&
      0x083f_d6cc < bssSection.address + bssSection.size,
    `${hex(bssSection.address)} + ${bssSection.size}`,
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
    const address = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    const sectionIndex = buffer.readUInt16LE(offset + 14);
    if ((info & 0x0f) === 2 && name && address && size && sectionIndex) {
      symbols.push({ name, address, size });
    }
  }
  symbols.sort((left, right) => left.address - right.address);
  const symbolsByAddress = new Map(symbols.map((symbol) => [symbol.address, symbol]));
  const symbolsByName = new Map();
  for (const symbol of symbols) {
    if (!symbolsByName.has(symbol.name)) {
      symbolsByName.set(symbol.name, []);
    }
    symbolsByName.get(symbol.name).push(symbol);
  }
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
  function symbolForAddress(address) {
    let low = 0;
    let high = symbols.length - 1;
    let match = null;
    while (low <= high) {
      const middle = (low + high) >> 1;
      const candidate = symbols[middle];
      if (candidate.address <= address) {
        if (address < candidate.address + candidate.size) match = candidate;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    return match;
  }
  const resolvedSymbols = new Map();
  function symbolByName(name) {
    if (resolvedSymbols.has(name)) return resolvedSymbols.get(name);
    const matches = symbolsByName.get(name) ?? [];
    assert('server-elf', `symbol_unique_${name}`, matches.length === 1, `${matches.length}`);
    resolvedSymbols.set(name, matches[0]);
    return matches[0];
  }
  return {
    buffer,
    segments,
    sections,
    programHeaderCount,
    sectionHeaderCount,
    textSection,
    symbols,
    symbolsByAddress,
    symbolsByName,
    virtualToFileOffset,
    readVirtual,
    symbolForAddress,
    symbolByName,
  };
}

const clientPe = parsePe(clientBuffer);
const serverElf = parseElf(serverBuffer);

const SERVER_SPANS = Object.freeze([
  [
    'interpret_single',
    0x08068820,
    9_544,
    '25d6e7bc02cb7a855fa7511e8b914d71239b462057404c7e93bec75e93e60198',
  ],
  [
    'DoUpPickItem',
    0x080cc6a4,
    398,
    'e8bba232a5564f5bebe1275ff255cef720d5b31be7548e3ac15d5be2ca688385',
  ],
  [
    'find_spawn_skey',
    0x0808858c,
    63,
    '6304b88e344d60adea3197f98088afaa519fc5e316c160fb1726e6469d1f65d6',
  ],
  [
    'find_session_spawnpointer',
    0x08077668,
    114,
    '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1',
  ],
  [
    'PickItem_ground',
    0x080cc928,
    1_273,
    'f79ba7cbbf6cf9d0db81c3c60e46ddc1afdb69735de8cd09f73215daa04da9f1',
  ],
  [
    'PickItem_internal',
    0x080cc250,
    1_106,
    'd71ae7a4ee1337d30e215565c077a3d47ad3ee29a0a8b727a710d5a22b6c7027',
  ],
  [
    'PickItem_bank',
    0x080f6a10,
    713,
    '0b109eb3c741a5d43d79d8effd68925d10b82455bf4366ddc7f865c7b1c74dd9',
  ],
  [
    'PickItem_loot',
    0x080c8b4c,
    1_681,
    '1f2b262ba1ad7b7173bbdf94324f4741ac9fec87a0d9136ae2d0f331ab7e7992',
  ],
  [
    'PickItem_loot_group_random',
    0x080c8868,
    738,
    'c31292857b870e904b3f3787a56afb5904bfd6c9cc6d0d85e59769b18323bbb5',
  ],
  [
    'is_valid_slotno',
    0x080cda58,
    307,
    '3f2c701f6305101c56e27c8bd34890c8101203128a69ef1b192974ffae6565ea',
  ],
  [
    'send_PickItem',
    0x080d0378,
    154,
    '23a2dfa4e63917584a51ab436270f7aa9fd7338e3bd084a087d5b58294e5efb2',
  ],
  [
    'DoPickItem',
    0x080cff88,
    141,
    '97ab0435c5b0ced294694d9b63177d687ad40b8e8ffcb12af8da1c222901a163',
  ],
  [
    'DoQueryPickNoDrop',
    0x080d02e8,
    141,
    'a5b507b73ee6d5f2c924160cbec44dc41179b98f44149a392f44590663fb29c7',
  ],
  [
    'spawn_set_dirty_hp',
    0x080b48b4,
    201,
    '8fc4b9d7d89f035ed119f193baaea73f3aefdbe0b3558cd04ac7cec5fd57ac4d',
  ],
  [
    'perform_hint_and_syncs',
    0x080b5680,
    1_245,
    '401d36406af299384cfc4f2f1a312c9a1c343914ec9c41c433f41aa2ca1e4783',
  ],
  [
    'perform_sync_spawn',
    0x080b51e4,
    757,
    '35f36e6cf81506b56ffc42a389e70ec34735393ee51f6c37a8b3381892eefeb3',
  ],
  [
    'vis_dirty_set',
    0x080b54dc,
    122,
    '6fc9a4b630844061f6fd49ad3d96ba483702fc4488b28591ba1388c1486a602d',
  ],
  [
    'perform_sync_hp_to_group',
    0x080b5558,
    293,
    '0ba8903436545c2d23da4e367ff510617c963ff7de9dc2aa7b9a47846e74e3ad',
  ],
  [
    'spawn_change_active_weapon',
    0x080b6650,
    1_119,
    'e2ac03cc412e87e7ade4023df75cde3af3c1e60aeffe65ad1f58333bc4d25af8',
  ],
  [
    'player_wear_equip_item',
    0x080d1fd0,
    1_837,
    'fca210ace10ea800242896dbd8b9cb22c2b1bb8e2b9750e180559135cc5bf75a',
  ],
  [
    'get_active_weapon_attack_range',
    0x0808f640,
    692,
    '4ce3634044f4e34e0156967788f51370a8a04e79de2c4020704a6c6bd773abe4',
  ],
  [
    'DoPlayerChangeWeapon',
    0x080d0ca4,
    141,
    '01fe497927e079ea5dba6c0a9091b3be9d6ae637eab8e1013b7224f94ad8547d',
  ],
  [
    'process_UpEnterZone',
    0x0806b7d4,
    3_256,
    '036b09abaf7b5c04d77dfae5f994ce0c15829ce1a7b8fc89dddf42ef886eac55',
  ],
  [
    'spawn_set_dirty_all',
    0x080b4434,
    70,
    'be8ce572c8474eb1d996b7291a7b2102b168f0674015bf79c82563efdad2635c',
  ],
  [
    'heartbeat',
    0x080632b0,
    419,
    'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa',
  ],
  [
    'is_spawn_casting',
    0x080a1088,
    84,
    '991633db91e1af749cd32af41d0f643603a27a2d2c7c6aede91a3e2f87b8bfdd',
  ],
  [
    'spawn_strip_single_item',
    0x080d0e28,
    1_599,
    '0c6d786de7fd966d1537fd477477de2db146f16f02eee35ea4f7e7a26e8ee9c8',
  ],
  [
    'spawn_wear_single_item',
    0x080d1468,
    1_419,
    '75cbbd93c64cadcf2e315c911ae47bfac561044fe46444c4dddd3ef3c86606f6',
  ],
  [
    'DoUpPickMoney',
    0x081012fc,
    402,
    'a7d342b628600eddd0cc105d505497ecaa2be9040068e4f5acedf728a233c234',
  ],
  [
    'send_PickMoney',
    0x081019dc,
    306,
    'f137c1c4321f022f9ef435f53025ae713302c298651308ff53f73c0ac1616e14',
  ],
  [
    'DoPickMoney',
    0x08101b10,
    141,
    '55712dc9269285c810adecf6d3bc4fb5d33cbc56a3ae1b808cfc9f0beb508f4e',
  ],
]);

const clientSpanEvidence = {
  FUN_00450bd0: {
    id: 'FUN_00450bd0',
    address: hex(0x00450bd0),
    bytes: 115,
    sha256: sha256(clientPe.readVirtual(0x00450bd0, 115, 'client_builder_span')),
  },
};
{
  const observed = clientSpanEvidence.FUN_00450bd0.sha256;
  assertEqual(
    'client-functions',
    'client_builder_sha256',
    observed,
    '5071882eba0f498c5d55e3b1c94b9db610785c4e1ec91e14c04aae64337640ae',
  );
}

const serverSpanEvidence = {};
for (const [name, expectedAddress, expectedSize, expectedSha] of SERVER_SPANS) {
  const symbol = serverElf.symbolByName(name);
  assertEqual('server-functions', `function_address_${name}`, symbol.address, expectedAddress);
  assertEqual('server-functions', `function_size_${name}`, symbol.size, expectedSize);
  const bytes = serverElf.readVirtual(symbol.address, symbol.size, `function_span_${name}`);
  const observed = sha256(bytes);
  assertEqual('server-functions', `function_sha256_${name}`, observed, expectedSha);
  serverSpanEvidence[name] = {
    name,
    address: hex(symbol.address),
    bytes: symbol.size,
    sha256: observed,
  };
}

function rawServerCallSites(targetAddress) {
  const text = serverElf.textSection;
  const results = [];
  for (let offset = 0; offset + 5 <= text.size; offset += 1) {
    const fileOffset = text.fileOffset + offset;
    const opcode = serverBuffer[fileOffset];
    if (opcode !== 0xe8 && opcode !== 0xe9) continue;
    const site = (text.address + offset) >>> 0;
    const target = (site + 5 + serverBuffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (target !== targetAddress) continue;
    const ownerSymbol = serverElf.symbolForAddress(site);
    results.push({
      site,
      opcode: opcode === 0xe8 ? 'call' : 'jmp',
      owner: ownerSymbol?.name ?? null,
    });
  }
  return results;
}

const CALLER_EXPECTATIONS = Object.freeze([
  ['DoUpPickItem', [0x08069a49]],
  ['PickItem_loot', [0x080cc7e9, 0x080cc80d]],
  ['DoPickItem', [0x080d0408]],
  ['DoQueryPickNoDrop', [0x080c8d3e]],
  [
    'spawn_set_dirty_hp',
    [
      0x080625f8,
      0x08086190,
      0x080b6c7e,
      0x080bc1ef,
      0x080c2ae8,
      0x080d1f1c,
      0x080d264c,
      0x080ef187,
      0x08103ce1,
      0x08105b55,
      0x0810b821,
      0x0810c1f7,
      0x0810f9a4,
      0x08110c92,
      0x081120cc,
      0x0812ee56,
      0x0813136c,
    ],
  ],
  [
    'perform_hint_and_syncs',
    [
      0x08062188,
      0x080623f3,
      0x080633db,
      0x0808c501,
      0x0808ca4d,
      0x080946f4,
      0x080a67a6,
      0x080a68a9,
      0x080a6bd9,
      0x080a6f28,
      0x080a7b56,
      0x080ad882,
      0x080ada66,
      0x080bfa41,
      0x080bfc54,
      0x080c03f5,
      0x080c04e5,
      0x080c05e5,
      0x080c06f1,
      0x080c14ed,
      0x080c16d0,
      0x080c19d1,
      0x080c9497,
      0x080c99eb,
      0x080ca046,
      0x080e72e1,
      0x080fa02d,
      0x080fa190,
      0x080ffe89,
      0x08117936,
    ],
  ],
  [
    'perform_sync_spawn',
    [0x0806c406, 0x080b574a, 0x080b5a8f, 0x080b5c16, 0x080b5e8b],
  ],
  ['perform_sync_hp_to_group', []],
  ['spawn_change_active_weapon', [0x08089991, 0x080b6bbb]],
  [
    'player_wear_equip_item',
    [0x080ce10a, 0x080ce2d0, 0x080ce432],
  ],
  ['get_active_weapon_attack_range', [0x0808f91e, 0x0808fa02]],
  ['DoPlayerChangeWeapon', []],
  [
    'send_PickItem',
    [
      0x080c890a,
      0x080c8b0f,
      0x080c8db6,
      0x080c8e59,
      0x080c91ab,
      0x080cc4d4,
      0x080cc5c3,
      0x080cc5fb,
      0x080ccd56,
      0x080f6cbe,
    ],
  ],
]);

const callerScan = {};
for (const [name, expectedSites] of CALLER_EXPECTATIONS) {
  const symbol = serverElf.symbolByName(name);
  const results = rawServerCallSites(symbol.address);
  assertEqual('caller-scan', `caller_count_${name}`, results.length, expectedSites.length);
  assertDeepEqual(
    'caller-scan',
    `caller_sites_${name}`,
    results.map((entry) => entry.site),
    expectedSites,
  );
  callerScan[name] = results.map((entry) => ({
    site: hex(entry.site),
    opcode: entry.opcode,
    owner: entry.owner,
  }));
}

function decodeServerCall(id, site, expectedTarget) {
  const raw = serverElf.readVirtual(site, 5, `server_call_${id}`);
  assertEqual('server-call-edges', `call_${id}_opcode`, raw[0], 0xe8);
  const actualTarget = (site + 5 + raw.readInt32LE(1)) >>> 0;
  assertEqual('server-call-edges', `call_${id}_target`, actualTarget, expectedTarget);
  return {
    id,
    site: hex(site),
    target: hex(expectedTarget),
    targetSymbol: serverElf.symbolsByAddress.get(expectedTarget)?.name ?? null,
    bytes: raw.toString('hex'),
  };
}

const SERVER_CALL_ANCHORS = Object.freeze([
  ['interpret_to_up_pick_item', 0x08069a49, 0x080cc6a4],
  ['interpret_to_up_pick_money', 0x08069ac1, 0x081012fc],
  ['up_pick_to_find_spawn', 0x080cc6b5, 0x0808858c],
  ['up_pick_to_log_invalid_spawn', 0x080cc6ec, 0x08064c0c],
  ['up_pick_to_ground', 0x080cc743, 0x080cc928],
  ['up_pick_to_internal', 0x080cc78e, 0x080cc250],
  ['up_pick_to_bank', 0x080cc7c6, 0x080f6a10],
  ['up_pick_to_loot_query', 0x080cc7e9, 0x080c8b4c],
  ['up_pick_to_loot_normal', 0x080cc80d, 0x080c8b4c],
  ['up_pick_to_log_invalid_slot', 0x080cc828, 0x08064c0c],
  ['internal_to_slot_validator', 0x080cc2d4, 0x080cda58],
  ['internal_to_casting_check', 0x080cc30a, 0x080a1088],
  ['internal_to_get_items_idx', 0x080cc38f, 0x081159cc],
  ['internal_to_send_pick_item_trade', 0x080cc4d4, 0x080d0378],
  ['internal_to_delete_trade_item', 0x080cc4f5, 0x080f16c8],
  ['internal_to_slot_attribute', 0x080cc50c, 0x08096958],
  ['internal_to_msg_no_arg', 0x080cc527, 0x080df534],
  ['internal_to_stack_split', 0x080cc56b, 0x08115f04],
  ['internal_to_send_pick_item_split', 0x080cc5c3, 0x080d0378],
  ['internal_to_move_item', 0x080cc5e4, 0x08116058],
  ['internal_to_send_pick_item_move', 0x080cc5fb, 0x080d0378],
  ['internal_to_strip_equip', 0x080cc632, 0x080d19f4],
  ['internal_to_dirty_look', 0x080cc640, 0x080b47fc],
  ['internal_to_weight_adjust', 0x080cc659, 0x080878a4],
  ['internal_to_enchant_rate', 0x080cc698, 0x08099168],
  ['ground_to_session_spawn', 0x080cc956, 0x08077668],
  ['ground_to_find_spawn', 0x080cc995, 0x08088454],
  ['ground_to_distance', 0x080cc9e1, 0x080a6108],
  ['ground_to_distance_message', 0x080cca0b, 0x080df534],
  ['ground_to_lore_check', 0x080cca76, 0x080cc834],
  ['ground_to_lore_message', 0x080cca8f, 0x080df534],
  ['ground_to_find_itembase', 0x080ccaa5, 0x08096550],
  ['ground_to_item_flag_message', 0x080ccac9, 0x080df534],
  ['ground_to_drop_held', 0x080ccaeb, 0x080cd0d4],
  ['ground_to_send_itembase', 0x080cccac, 0x08084fd0],
  ['ground_to_send_item_single', 0x080cccf5, 0x08084eac],
  ['ground_to_send_pick_item', 0x080ccd56, 0x080d0378],
  ['ground_to_inc_weight', 0x080ccd8f, 0x080871a8],
  ['ground_to_despawn_visible', 0x080ccd9d, 0x0808dfcc],
  ['ground_to_group_respawn', 0x080ccdb7, 0x0808dbb8],
  ['ground_to_delete_spawn', 0x080ccdc5, 0x0808adc0],
  ['ground_to_delete_item', 0x080ccdd3, 0x0809518c],
  ['ground_to_request_save', 0x080cce14, 0x0807d4d0],
  ['bank_to_find_itembase', 0x080f6b61, 0x08096550],
  ['bank_to_stack_split', 0x080f6bec, 0x08115f04],
  ['bank_to_move_bankslot', 0x080f6c65, 0x080f72d0],
  ['bank_to_move_bankitem', 0x080f6c7f, 0x080f7e74],
  ['bank_to_calc_weight', 0x080f6c91, 0x080873b4],
  ['bank_to_inc_weight', 0x080f6ca5, 0x080871a8],
  ['bank_to_send_pick_item', 0x080f6cbe, 0x080d0378],
  ['bank_to_request_save', 0x080f6ccc, 0x0807d4d0],
  ['loot_to_slot_attribute', 0x080c8d18, 0x08096958],
  ['loot_to_query_no_drop', 0x080c8d3e, 0x080d02e8],
  ['loot_to_group_check', 0x080c8d52, 0x080c853c],
  ['loot_to_group_random', 0x080c8d6d, 0x080c8868],
  ['loot_to_send_pick_query', 0x080c8db6, 0x080d0378],
  ['loot_to_send_pick_lore', 0x080c8e59, 0x080d0378],
  ['loot_to_quest_input', 0x080c9119, 0x080b1ef4],
  ['loot_to_look_change', 0x080c914e, 0x0808da2c],
  ['loot_to_calc_weight', 0x080c9160, 0x080873b4],
  ['loot_to_inc_weight', 0x080c9174, 0x080871a8],
  ['loot_to_group_message', 0x080c9195, 0x080dedd0],
  ['loot_to_send_pick_normal', 0x080c91ab, 0x080d0378],
  ['loot_to_request_save', 0x080c91b9, 0x0807d4d0],
  ['loot_group_to_allocator', 0x080c88f0, 0x080c85cc],
  ['loot_group_to_send_pick_fail', 0x080c890a, 0x080d0378],
  ['loot_group_to_give_item', 0x080c896a, 0x080973a4],
  ['loot_group_to_quest_input', 0x080c8980, 0x080b1ef4],
  ['loot_group_to_auto_weight', 0x080c8a77, 0x08087ac8],
  ['loot_group_to_calc_weight', 0x080c8a90, 0x080873b4],
  ['loot_group_to_inc_weight', 0x080c8aa4, 0x080871a8],
  ['loot_group_to_group_message', 0x080c8ab9, 0x080dedd0],
  ['loot_group_to_delete_slot', 0x080c8ad1, 0x081165ec],
  ['loot_group_to_look_change', 0x080c8afb, 0x0808da2c],
  ['loot_group_to_send_pick_success', 0x080c8b0f, 0x080d0378],
  ['loot_group_to_request_save', 0x080c8b1d, 0x0807d4d0],
  ['send_pick_to_session_spawn', 0x080d0396, 0x08077668],
  ['send_pick_to_lmemset', 0x080d03b4, 0x080651d8],
  ['send_pick_to_lmemcpy', 0x080d03f4, 0x08065150],
  ['send_pick_to_do_pick_item', 0x080d0408, 0x080cff88],
  ['do_pick_item_to_lmemcpy', 0x080cffd3, 0x08065150],
  ['do_pick_item_to_commit', 0x080d000b, 0x08067a68],
  ['query_pick_to_lmemcpy', 0x080d0333, 0x08065150],
  ['query_pick_to_commit', 0x080d036b, 0x08067a68],
  ['sync_hp_to_send', 0x080b53d6, 0x080b7d20],
  ['hint_fast_to_sync', 0x080b574a, 0x080b51e4],
  ['hint_to_vis_dirty', 0x080b5808, 0x080b54dc],
  ['hint_global_to_sync', 0x080b5a8f, 0x080b51e4],
  ['hint_to_visibility', 0x080b5b0e, 0x080b65b4],
  ['hint_to_group_change', 0x080b5b3d, 0x0806ef28],
  ['group_hp_to_find_group', 0x080b557a, 0x080f220c],
  ['group_hp_to_send', 0x080b5647, 0x080b7d20],
  ['heartbeat_to_hint', 0x080633db, 0x080b5680],
  ['enter_zone_to_dirty_all', 0x0806c3cd, 0x080b4434],
  ['enter_zone_to_sync', 0x0806c406, 0x080b51e4],
  ['wear_to_dirty_hp', 0x080d264c, 0x080b48b4],
  ['strip_to_dirty_hp', 0x080d1f1c, 0x080b48b4],
  ['active_to_casting', 0x080b66ba, 0x080a1088],
  ['active_load_l', 0x080b674f, 0x08096550],
  ['active_load_r', 0x080b67b5, 0x08096550],
  ['active_load_2h', 0x080b681b, 0x08096550],
  ['active_load_b', 0x080b6897, 0x08096550],
  ['active_load_m', 0x080b68fd, 0x08096550],
  ['active_strip_l', 0x080b697e, 0x080d0e28],
  ['active_strip_r', 0x080b6998, 0x080d0e28],
  ['active_strip_2h', 0x080b69b6, 0x080d0e28],
  ['active_strip_b', 0x080b69d2, 0x080d0e28],
  ['active_strip_m', 0x080b69ec, 0x080d0e28],
  ['active_wear_l', 0x080b6a32, 0x080d1468],
  ['active_wear_r', 0x080b6a4c, 0x080d1468],
  ['active_wear_2h', 0x080b6a6a, 0x080d1468],
  ['active_wear_b', 0x080b6a86, 0x080d1468],
  ['active_wear_m', 0x080b6aa0, 0x080d1468],
  ['wear_to_incoming', 0x080d2278, 0x080d1468],
  ['wear_strip_old_l', 0x080d23c6, 0x080d0e28],
  ['wear_strip_old_r', 0x080d23e4, 0x080d0e28],
  ['wear_strip_old_2h', 0x080d2482, 0x080d0e28],
  ['wear_strip_old_b', 0x080d2592, 0x080d0e28],
  ['wear_strip_old_m', 0x080d25ac, 0x080d0e28],
  ['wear_to_modspeed', 0x080d26b0, 0x080c20b8],
  ['wear_to_find_battle', 0x080d26d4, 0x08093764],
  ['change_weapon_to_lmemcpy', 0x080d0cef, 0x08065150],
  ['change_weapon_to_commit', 0x080d0d27, 0x08067a68],
  ['money_to_ground_money', 0x081013dd, 0x081016e0],
  ['money_to_player_money', 0x08101435, 0x08101490],
  ['money_to_send_result1', 0x08101457, 0x081019dc],
  ['money_to_send_result3', 0x08101479, 0x081019dc],
  ['money_send_to_do_pick_money', 0x08101b04, 0x08101b10],
]);
const serverCallEdges = SERVER_CALL_ANCHORS.map(([id, site, target]) =>
  decodeServerCall(id, site, target),
);

const CLIENT_CALL_SITES = Object.freeze([
  0x0044c9fb,
  0x0045a669,
  0x00479dc5,
  0x00479f20,
  0x0047c9d2,
  0x004833b8,
]);
const clientBuilderCallSites = CLIENT_CALL_SITES.map((site) => {
  const raw = clientPe.readVirtual(site, 5, `client_builder_call_${hex(site)}`);
  assertEqual('client-call-sites', `client_builder_call_${hex(site)}_opcode`, raw[0], 0xe8);
  const target = (site + 5 + raw.readInt32LE(1)) >>> 0;
  assertEqual(
    'client-call-sites',
    `client_builder_call_${hex(site)}_target`,
    target,
    0x00450bd0,
  );
  return { site: hex(site), target: hex(target), bytes: raw.toString('hex') };
});
{
  const scanned = [];
  const text = clientPe.textSection;
  for (let offset = 0; offset + 5 <= text.rawSize; offset += 1) {
    const fileOffset = text.rawOffset + offset;
    if (clientBuffer[fileOffset] !== 0xe8) continue;
    const site = (clientPe.imageBase + text.virtualAddress + offset) >>> 0;
    const target = (site + 5 + clientBuffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (target === 0x00450bd0) scanned.push(site);
  }
  assertDeepEqual('client-call-sites', 'client_builder_scanned_sites', scanned, CLIENT_CALL_SITES);
}

function serverByteAnchor(id, address, expectedHex) {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = serverElf.readVirtual(address, expected.length, `read_byte_anchor_${id}`);
  assertEqual('server-byte-anchors', `byte_anchor_${id}`, actual.toString('hex'), expectedHex);
  return { id, address: hex(address), bytes: expected.length, hex: expectedHex };
}

function clientByteAnchor(id, address, expectedHex) {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = clientPe.readVirtual(address, expected.length, `read_byte_anchor_${id}`);
  assertEqual('client-byte-anchors', `byte_anchor_${id}`, actual.toString('hex'), expectedHex);
  return { id, address: hex(address), bytes: expected.length, hex: expectedHex };
}

const clientByteAnchors = [
  clientByteAnchor('builder_entry', 0x00450bd0, '83ec10568bf1'),
  clientByteAnchor('builder_magic', 0x00450bdb, '66c74424048cb3'),
  clientByteAnchor('builder_length', 0x00450c03, '66c74424060a00'),
  clientByteAnchor('builder_opcode', 0x00450c0a, '66c74424081380'),
  clientByteAnchor('builder_slot_type', 0x00450c26, '8854240e'),
  clientByteAnchor('builder_submit_14', 0x00450c32, '6a0e'),
  clientByteAnchor('builder_ret8', 0x00450c40, 'c20800'),
];

const serverByteAnchors = [
  serverByteAnchor('up_pick_entry', 0x080cc6a4, '5589e583ec08e8f1d3f7ff'),
  serverByteAnchor('up_pick_type_gate', 0x080cc6cb, '668b400425feff00006683f802'),
  serverByteAnchor('up_pick_flag_gate', 0x080cc6ff, '8b807001000025803a0000'),
  serverByteAnchor('up_pick_player_gate', 0x080cc71d, '80b84408000000'),
  serverByteAnchor('up_pick_slot_zero', 0x080cc72f, '80780a00'),
  serverByteAnchor('slot5_bound', 0x080cda69, '807dff0575218b450c80381f'),
  serverByteAnchor('slot6_bound', 0x080cda90, '807dff06752a8b450c803808'),
  serverByteAnchor('slot7_bound', 0x080cdac0, '807dff07751e8b450c80384f'),
  serverByteAnchor('slot3_bound', 0x080cdae4, '807dff03751e8b450c80380b'),
  serverByteAnchor('slot4_bound', 0x080cdb08, '807dff04751a8b450c803877'),
  serverByteAnchor('slot6_decrement', 0x080cdab0, '8b450cfe08'),
  serverByteAnchor('slot2_valid', 0x080cdb74, '807dff02750ab801000000'),
  serverByteAnchor('ground_type_gate', 0x080cc9a9, '668b400425feff00006683f80a'),
  serverByteAnchor('send_pick_entry', 0x080d037e, 'e81d97f7ff'),
  serverByteAnchor('send_pick_lmemset', 0x080d03b4, 'e81f4ef9ff'),
  serverByteAnchor('send_pick_type6_increment', 0x080d03cc, '807df70675068d45f466ff00'),
  serverByteAnchor('send_pick_copy22', 0x080d03f4, 'e8574df9ff'),
  serverByteAnchor('query_pick_magic', 0x080d033e, '66c740048cb3'),
  serverByteAnchor('query_pick_length', 0x080d0347, '66c740060800'),
  serverByteAnchor('query_pick_opcode', 0x080d0350, '66c74008f600'),
  serverByteAnchor('hp_dirty_or8', 0x080b4951, '83c808880419'),
  serverByteAnchor('sync_hp_unconditional_clear', 0x080b53de, '8065f3f7'),
  serverByteAnchor('sync_dirty_writeback', 0x080b5409, '8a55f38b4d08881408'),
  serverByteAnchor('vis_dirty_dword', 0x080b5513, '81207f7f7f7f8b45fc810868686868'),
  serverByteAnchor('vis_dirty_byte', 0x080b5543, '80207f8b45f4800868'),
  serverByteAnchor('hint_global_vis_load', 0x080b58b8, 'd90508091508'),
  serverByteAnchor('hint_invis_mod30', 0x080b58ff, 'c78574deffff1e000000'),
  serverByteAnchor('heartbeat_mod10', 0x080633c5, 'c745fc0a000000'),
  serverByteAnchor('active_same_group_early', 0x080b66a1, '8b450c3b4510'),
  serverByteAnchor('active_slot_l_address', 0x080b66e0, '0574050000'),
  serverByteAnchor('active_slot_m_address', 0x080b670c, '057c0500008945d4'),
  serverByteAnchor('active_group1_guard', 0x080b6846, '837d10017510837df400750a'),
  serverByteAnchor('active_group2_guard', 0x080b6928, '837d10027512837df000750c'),
  serverByteAnchor('active_strip_l_call', 0x080b697e, 'e8a5a40100'),
  serverByteAnchor('active_wear_m_call', 0x080b6aa0, 'e8c3a90100'),
  serverByteAnchor('active_return_true', 0x080b6aa8, 'b801000000'),
  serverByteAnchor('wear_selector_jump', 0x080d20be, '8b451089c0c1e0028b80f0331508ffe0'),
  serverByteAnchor('wear_selector0_active0', 0x080d20d0, '8b4508c780b401000000000000'),
  serverByteAnchor('wear_selector2_active1', 0x080d2240, '8b4508c780b401000001000000'),
  serverByteAnchor('wear_selector3_active2', 0x080d2250, '8b4508c780b401000002000000'),
  serverByteAnchor('wear_selector4_requires2', 0x080d2260, '837dfc027406e990040000'),
  serverByteAnchor('range_player_slots', 0x0808f69a, '8b45e80574050000'),
  serverByteAnchor(
    'range_monster_slots',
    0x0808f6c7,
    '8b45ec05000700008945f48b45ec057c0500008945f0',
  ),
  serverByteAnchor('range_group0_slot1', 0x0808f77c, '8b45f083c0020fb70048'),
  serverByteAnchor('range_group2_slot4', 0x0808f894, '8b45f083c0060fb70048'),
  serverByteAnchor('range_multiply20_load', 0x0808f8e7, 'd945e4d90578ce1408def9'),
  serverByteAnchor('change_weapon_copy24', 0x080d0ce3, '6a18'),
  serverByteAnchor('change_weapon_magic', 0x080d0cfa, '66c740048cb3'),
  serverByteAnchor('change_weapon_length', 0x080d0d03, '66c740061400'),
  serverByteAnchor('change_weapon_opcode', 0x080d0d0c, '66c740088300'),
  serverByteAnchor(
    'change_weapon_timecode',
    0x080d0d12,
    '8b55fc66a12c983e086689420a',
  ),
  serverByteAnchor('pick_money_slot6', 0x081013c9, '80780a06751d'),
  serverByteAnchor(
    'pick_money_slots0to5',
    0x081013ef,
    '80780a00740b8b450c80780a057702',
  ),
];

function serverStringAnchor(id, address, expected) {
  const offset = serverElf.virtualToFileOffset(address);
  assert('server-strings', `string_offset_${id}`, offset >= 0, hex(address));
  const actual = readCString(serverBuffer, offset);
  assertEqual('server-strings', `string_value_${id}`, actual, expected);
  return { id, address: hex(address), value: actual };
}

const serverStrings = [
  serverStringAnchor(
    'invalid_player_spawn',
    0x08152460,
    'DoUpPickItem() Invalid Player Spawn ID(%d)',
  ),
  serverStringAnchor('invalid_slot_type', 0x081524a0, 'DoUpPickItem() Invalid slot type(%d)'),
  serverStringAnchor(
    'ground_no_session',
    0x081524e0,
    'PickItem_ground() no session on spawn #%hu',
  ),
  serverStringAnchor(
    'ground_invalid_item_spawn',
    0x08152520,
    'DoUpPickItem() Invalid Item Spawn ID(%d)',
  ),
  serverStringAnchor(
    'wear_null_character',
    0x08153320,
    'ch is null in player_wear_equip_item',
  ),
  serverStringAnchor(
    'wear_wrong_type',
    0x08153360,
    'ch(%d) spawnType(%d) is not SPAWN_PLAYER in player_wear_equip_item',
  ),
  serverStringAnchor(
    'wear_null_player',
    0x081533c0,
    'spawn(%d) p is null in player_wear_equip_item',
  ),
];

function scanAscii(buffer, needle) {
  const raw = Buffer.from(needle, 'latin1');
  const positions = [];
  let offset = 0;
  while ((offset = buffer.indexOf(raw, offset)) !== -1) {
    positions.push(offset);
    offset += 1;
  }
  return positions;
}

const CTF_EXPECTATIONS = Object.freeze([
  {
    id: 'up_pick_item',
    name: 't_UpPickItem',
    signatures: [
      's14magic_number:',
      'SpawnId:',
      ',64,16;SlotType:',
      ',80,8;ItemNo:',
      ',96,16;',
    ],
  },
  {
    id: 'pick_item',
    name: 't_PickItem',
    signatures: [
      's36magic_number:',
      'ItemsIdx:',
      '=ar(',
      ';0;10;',
      ',112,176;',
    ],
  },
  {
    id: 'query_pick_no_drop',
    name: 't_QueryPickNoDrop',
    signatures: ['s12magic_number:', 'LootWinSlotNo:', ',64,32;'],
  },
  {
    id: 'pick_money',
    name: 't_PickMoney',
    signatures: [
      's36magic_number:',
      'Type:',
      ',80,8;Amount:',
      ',96,32;Src:',
      ',128,8;PlatResult:',
      ',160,32;GoldResult:',
      ',192,32;SilvResult:',
      ',224,32;CoppResult:',
      ',256,32;',
    ],
  },
]);

const ctfMetadata = {};
for (const spec of CTF_EXPECTATIONS) {
  const positions = scanAscii(serverBuffer, spec.name);
  assertEqual('ctf-metadata', `ctf_count_${spec.id}`, positions.length, 3);
  for (let index = 0; index < positions.length; index += 1) {
    const snippet = serverBuffer
      .subarray(positions[index], Math.min(serverBuffer.length, positions[index] + 520))
      .toString('latin1');
    for (let fieldIndex = 0; fieldIndex < spec.signatures.length; fieldIndex += 1) {
      assert(
        'ctf-metadata',
        `ctf_${spec.id}_cos${index}_field${fieldIndex}`,
        snippet.includes(spec.signatures[fieldIndex]),
        spec.signatures[fieldIndex],
      );
    }
  }
  ctfMetadata[spec.id] = {
    name: spec.name,
    occurrences: positions.length,
    fileOffsets: positions.map((position) => hex(position)),
    signatures: spec.signatures,
  };
}

const pickGroundDistanceBytes = serverElf.readVirtual(
  0x081525a0,
  4,
  'pick_ground_distance_float',
);
const visibilityDistance2Bytes = serverElf.readVirtual(
  0x08150908,
  4,
  'visibility_distance2_float',
);
const weaponRangeScaleBytes = serverElf.readVirtual(
  0x0814ce78,
  4,
  'weapon_range_scale_float',
);
const pickGroundDistanceRaw = pickGroundDistanceBytes.readFloatLE(0);
const visibilityDistance2Raw = visibilityDistance2Bytes.readFloatLE(0);
const weaponRangeScaleRaw = weaponRangeScaleBytes.readFloatLE(0);
assertEqual('float-anchors', 'pick_ground_distance_100', pickGroundDistanceRaw, 100);
assertEqual('float-anchors', 'visibility_distance2_202500', visibilityDistance2Raw, 202500);
assertEqual('float-anchors', 'weapon_range_scale_20', weaponRangeScaleRaw, 20);

const changeWeaponAddressBytes = Buffer.alloc(4);
changeWeaponAddressBytes.writeUInt32LE(0x080d_0ca4, 0);
const changeWeaponAddressOccurrences = scanAscii(serverBuffer, changeWeaponAddressBytes.toString('latin1'));
const rawAddressOccurrences = changeWeaponAddressOccurrences.map((offset) => {
  const section = serverElf.sections.find(
    (candidate) =>
      candidate.type !== 8 &&
      offset >= candidate.fileOffset &&
      offset < candidate.fileOffset + candidate.size,
  );
  return {
    fileOffset: hex(offset),
    section: section?.name ?? null,
  };
});
assertEqual(
  'opcode83-references',
  'change_weapon_raw_address_count',
  rawAddressOccurrences.length,
  2,
);
assertDeepEqual('opcode83-references', 'change_weapon_raw_address_sections', rawAddressOccurrences, [
  { fileOffset: '0x001cde50', section: '.stab' },
  { fileOffset: '0x0031eb84', section: '.symtab' },
]);
assert(
  'opcode83-references',
  'change_weapon_absent_from_text',
  rawAddressOccurrences.every((entry) => entry.section !== '.text'),
  JSON.stringify(rawAddressOccurrences),
);

const jumpTableAddress = 0x081533f0;
const jumpTableBytes = serverElf.readVirtual(jumpTableAddress, 20, 'wear_selector_jump_table');
const jumpTableTargets = [];
for (let index = 0; index < 5; index += 1) {
  jumpTableTargets.push(jumpTableBytes.readUInt32LE(index * 4));
}
assertDeepEqual('jump-table', 'wear_selector_targets', jumpTableTargets, [
  0x080d20d0,
  0x080d218c,
  0x080d2240,
  0x080d2250,
  0x080d2260,
]);

const e85Registry = dependencyJson.e85_opcode_registry;
const e86Framing = dependencyJson.e86_framing;
const e95Downlink = dependencyJson.e95_downlink_registry;
const e95HandlerMatrix = dependencyJson.e95_handler_matrix;
const e95Mainchain = dependencyJson.e95_mainchain_contracts;
const e95Evidence = dependencyJson.e95_evidence;
const e97Evidence = dependencyJson.e97_evidence;
const e100Contract = dependencyJson.e100_contract;
const e100Residuals = dependencyJson.e100_residuals;

assertEqual('dependencies', 'e85_zoned_registered_count', e85Registry.processes.zoned.coverage.registeredOpcodes, 231);
const e85UpPickRows = e85Registry.processes.zoned.registered.filter(
  (entry) => entry.opcode === '0x8013' || entry.opcode === '0x8014',
);
assertEqual('dependencies', 'e85_up_pick_row_count', e85UpPickRows.length, 2);
assertEqual(
  'dependencies',
  'e85_8013_handler',
  e85UpPickRows.find((entry) => entry.opcode === '0x8013').handlers[0].name,
  'DoUpPickItem',
);
assertEqual(
  'dependencies',
  'e85_8014_handler',
  e85UpPickRows.find((entry) => entry.opcode === '0x8014').handlers[0].name,
  'DoUpPickMoney',
);
assertDeepEqual(
  'dependencies',
  'e86_service_queue_domain',
  e86Framing.model.domainModel.serviceQueue,
  { minLengthField: 4, maxLengthField: 504, wireTotal: [8, 508], recordTotal: [12, 512] },
);
assertEqual('dependencies', 'e95_constructor_total', e95Evidence.constructorSummary.totalConstructors, 423);
assertEqual('dependencies', 'e95_unreferenced_total', e95Evidence.constructorSummary.unreferencedConstructors, 24);
assertEqual('dependencies', 'e95_mainchain_selected', e95Mainchain.selectedCount, 73);
assertEqual('dependencies', 'e95_mainchain_e86', e95Mainchain.e86Count, 30);
assertEqual('dependencies', 'e95_mainchain_remainder', e95Mainchain.remainderCount, 43);
assertEqual('dependencies', 'e95_handler_total', e95HandlerMatrix.summary.totalUniqueHandlers, 294);
const upPickHandlerRow = e95HandlerMatrix.handlers.find(
  (entry) => entry.handler === 'DoUpPickItem',
);
assert('dependencies', 'e95_up_pick_handler_present', Boolean(upPickHandlerRow), 'DoUpPickItem');
assertDeepEqual('dependencies', 'e95_up_pick_opcodes', upPickHandlerRow.opcodes, ['0x8013']);
assertDeepEqual(
  'dependencies',
  'e95_up_pick_direct_calls',
  upPickHandlerRow.staticState.directCalls.map((entry) => [entry.site, entry.target]),
  [
    ['0x080cc6aa', '0x08049aa0'],
    ['0x080cc6b5', '0x0808858c'],
    ['0x080cc6ec', '0x08064c0c'],
    ['0x080cc743', '0x080cc928'],
    ['0x080cc78e', '0x080cc250'],
    ['0x080cc7c6', '0x080f6a10'],
    ['0x080cc7e9', '0x080c8b4c'],
    ['0x080cc80d', '0x080c8b4c'],
    ['0x080cc828', '0x08064c0c'],
  ],
);
const changeWeaponConstructor = e95Downlink.constructors.find(
  (entry) => entry.symbol === 'DoPlayerChangeWeapon',
);
assert('dependencies', 'e95_83_constructor_present', Boolean(changeWeaponConstructor), '0x0083');
assertEqual('dependencies', 'e95_83_symbol', changeWeaponConstructor.symbol, 'DoPlayerChangeWeapon');
assertEqual('dependencies', 'e95_83_address', changeWeaponConstructor.address, '0x080d0ca4');
assertEqual('dependencies', 'e95_83_size', changeWeaponConstructor.symbolSize, 141);
assertEqual('dependencies', 'e95_83_wire', changeWeaponConstructor.wireTotalBytes, 24);
assertEqual('dependencies', 'e95_83_payload', changeWeaponConstructor.payloadBytes, 16);
assertEqual('dependencies', 'e95_83_referenced', changeWeaponConstructor.referenced, false);
assertDeepEqual(
  'dependencies',
  'e95_83_direct_callers',
  changeWeaponConstructor.directCallerSites,
  [],
);
assertEqual('dependencies', 'e97_heartbeat_period_ms', e97Evidence.zonedActiveLifecycle.heartbeat.periodMs, 100);
assertDeepEqual(
  'dependencies',
  'e100_83_wire_contract',
  e100Contract.wireContracts.packets['0x83'],
  { wire: 24, payload: 16, consumedPayloadBytes: 0 },
);
assertEqual(
  'dependencies',
  'e100_83_static_state',
  e100Contract.clientStateContract.handler83.staticState,
  'default-ignore / opaque',
);
const priorHpClaim = e100Contract.serverStateContract.performSyncBits.find(
  (entry) => entry.bit === '0x08',
);
assertEqual(
  'dependencies',
  'e100_prior_hp_clear_claim',
  priorHpClaim.clear,
  '0x08 only when sent',
);
const priorHpResidual = e100Residuals.residuals.find((entry) => entry.id === 'E100-R06');
assert(
  'dependencies',
  'e100_r06_present',
  Boolean(priorHpResidual),
  'E100-R06',
);

function modelPickItemDispatch(slotType) {
  if (slotType === 0) return 'ground';
  if (slotType === 1) return 'loot-query';
  if (slotType === 3 || slotType === 4) return 'bank';
  if (
    (slotType >= 5 && slotType <= 9) ||
    slotType === 13 ||
    slotType === 14
  ) {
    return 'internal';
  }
  if (slotType === 12) return 'loot';
  return 'invalid-slot';
}

function modelPickMoneyDispatch(slotType) {
  if (slotType === 6) return 'ground-money';
  if (slotType <= 5) return 'player-money';
  return 'invalid-slot';
}

function modelIsValidSlotNo(slotType, inputSlotByte) {
  const limits = new Map([
    [3, 0x0b],
    [4, 0x77],
    [5, 0x1f],
    [6, 0x08],
    [7, 0x4f],
    [8, 0x07],
    [9, 0x07],
    [13, 0x01],
    [14, 0x07],
  ]);
  if (slotType === 2) {
    return { result: 1, slotByte: inputSlotByte };
  }
  if (!limits.has(slotType)) {
    return { result: -1, slotByte: inputSlotByte };
  }
  if (inputSlotByte > limits.get(slotType)) {
    return { result: 0, slotByte: inputSlotByte };
  }
  const slotByte =
    slotType === 6 && inputSlotByte !== 0 ? inputSlotByte - 1 : inputSlotByte;
  return { result: 1, slotByte };
}

function modelBuildUpPickItem({ spawnId, slotType, itemNo, prefill, timecode }) {
  const wire = Buffer.alloc(14, prefill);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x000a, 2);
  wire.writeUInt16LE(0x8013, 4);
  if (timecode !== null) wire.writeUInt16LE(timecode, 6);
  wire.writeUInt16LE(spawnId, 8);
  wire.writeUInt8(slotType, 10);
  wire.writeUInt16LE(itemNo, 12);
  return wire;
}

function modelParseUpPickItem(wire) {
  return {
    magic: wire.readUInt16LE(0),
    declaredLength: wire.readUInt16LE(2),
    opcode: wire.readUInt16LE(4),
    timecode: wire.readUInt16LE(6),
    spawnId: wire.readUInt16LE(8),
    slotType: wire.readUInt8(10),
    unreadPadding: wire.readUInt8(11),
    itemNo: wire.readUInt16LE(12),
  };
}

function modelSendPickItem({ sessionSpawnId, slotType, itemNo, indices, timecode }) {
  const local = Buffer.alloc(36, 0);
  local.writeUInt16LE(sessionSpawnId, 8);
  local.writeUInt8(slotType, 10);
  let responseItemNo = itemNo;
  if (slotType === 6) responseItemNo = (responseItemNo + 1) & 0xffff;
  local.writeUInt16LE(responseItemNo, 12);
  if (indices !== null) {
    Buffer.from(indices).copy(local, 14, 0, 22);
  }
  const wire = Buffer.from(local);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x0020, 2);
  wire.writeUInt16LE(0x0042, 4);
  wire.writeUInt16LE(timecode, 6);
  return wire;
}

function modelQueryPickNoDrop({ lootWinSlotNo, timecode }) {
  const wire = Buffer.alloc(12, 0);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(0x0008, 2);
  wire.writeUInt16LE(0x00f6, 4);
  wire.writeUInt16LE(timecode, 6);
  wire.writeUInt32LE(lootWinSlotNo >>> 0, 8);
  return wire;
}

function modelVisDirtySet(input) {
  const output = Buffer.from(input);
  let remaining = output.length;
  const dwordCount = remaining >>> 2;
  remaining -= dwordCount * 4;
  for (let offset = 0; offset < dwordCount * 4; offset += 4) {
    const value =
      ((output.readUInt32LE(offset) & 0x7f7f7f7f) | 0x68686868) >>> 0;
    output.writeUInt32LE(value, offset);
  }
  for (let offset = dwordCount * 4; offset < dwordCount * 4 + remaining; offset += 1) {
    output[offset] = (output[offset] & 0x7f) | 0x68;
  }
  return output;
}

function modelSyncSpawn({ dirty, typeMask, hpEligible }) {
  if ((dirty & 0x80) === 0 || (typeMask & 0xfffe) === 0) {
    return { dirty, sent: [] };
  }
  let current = dirty;
  const sent = [];
  if (current & 0x04) {
    sent.push('zone-single');
    current &= ~0x04;
  }
  if (current & 0x40) {
    sent.push('vector');
    current &= ~0x20;
    current &= ~0x40;
  }
  if (current & 0x20) {
    sent.push('status');
    current &= ~0x20;
  }
  if (current & 0x10) {
    sent.push('look-change');
    current &= ~0x10;
  }
  if (current & 0x01) {
    sent.push('play-status');
    current &= ~0x01;
  }
  if (current & 0x08) {
    if (hpEligible) sent.push('hp');
    current &= ~0x08;
  }
  if (current & 0x02) {
    sent.push('transform');
    current &= ~0x02;
  }
  return { dirty: current, sent };
}

function modelSpawnSetDirtyHp({ targetSpawnId, observerTypes, entityPresent, sessionPresent }) {
  const sessions = [];
  for (let index = 0; index < observerTypes.length; index += 1) {
    const dirty = Buffer.alloc(8, 0);
    sessions.push({
      observerType: observerTypes[index],
      dirty,
      session: sessionPresent[index],
      notified: false,
    });
  }
  for (const observer of sessions) {
    const resolvedType = observer.observerType & 0xfffe;
    if (
      (resolvedType === 2 || resolvedType === 0x16) &&
      entityPresent &&
      observer.session
    ) {
      const index = targetSpawnId - 1;
      observer.dirty[index] |= 0x08;
      observer.notified = true;
    }
  }
  return sessions.map((observer) => ({
    observerType: observer.observerType,
    notified: observer.notified,
    dirty: [...observer.dirty],
  }));
}

function modelPerformHintFast({ targetSpawnId, observers }) {
  const syncCalls = [];
  for (const observer of observers) {
    const resolvedType = observer.typeMask & 0xfffe;
    if (resolvedType !== 2 && resolvedType !== 0x16) continue;
    if (!observer.entity || !observer.session) continue;
    const dirty = observer.dirty[targetSpawnId - 1];
    if ((dirty & 0x80) === 0) continue;
    const result = modelSyncSpawn({
      dirty,
      typeMask: observer.targetTypeMask,
      hpEligible: observer.hpEligible,
    });
    observer.dirty[targetSpawnId - 1] = result.dirty;
    syncCalls.push({
      observerType: resolvedType,
      calls: result.sent,
      remainingDirty: result.dirty,
    });
  }
  return syncCalls;
}

function modelPerformHintGlobal({ entries, visibilityById }) {
  const snapshot = Buffer.from(entries.map((entry) => entry.dirty));
  const table = Buffer.from(snapshot);
  const refreshed = modelVisDirtySet(table);
  for (let index = 0; index < refreshed.length; index += 1) {
    table[index] = refreshed[index];
  }
  const hintIds = [];
  const syncCalls = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (visibilityById[entry.spawnId]) {
      table[index] |= 0x80;
    }
    if ((table[index] & 0x80) !== 0) {
      hintIds.push(entry.spawnId);
      const result = modelSyncSpawn({
        dirty: table[index],
        typeMask: entry.typeMask,
        hpEligible: entry.hpEligible,
      });
      table[index] = result.dirty;
      syncCalls.push({
        spawnId: entry.spawnId,
        calls: result.sent,
        remainingDirty: result.dirty,
      });
    }
  }
  let visibilityChanged = false;
  for (let index = 0; index < entries.length; index += 1) {
    if (snapshot[index] !== table[index]) visibilityChanged = true;
  }
  return {
    snapshot: [...snapshot],
    afterVisDirty: entries.map((entry) => modelVisDirtySet(Buffer.of(entry.dirty))[0]),
    table: [...table],
    hintIds,
    syncCalls,
    visibilityChanged,
  };
}

function modelPerformSyncHpToGroup({ members, targetSpawnId }) {
  const calls = [];
  for (const member of members) {
    if (!member.spawn || !member.entity || !member.session) continue;
    const current = member.dirty[targetSpawnId - 1];
    if ((current & 0x80) === 0 || (current & 0x08) === 0) continue;
    calls.push({ memberId: member.id, sent: 'hp' });
    member.dirty[targetSpawnId - 1] = current & 0xf7;
  }
  return calls;
}

function modelHeartbeat(tick) {
  return {
    runHintAndSyncs: tick % 10 === 0,
    tickUpdate: tick % 60 === 0,
  };
}

function modelActiveWeaponChange({ fromGroup, toGroup, casting, resolvedSlots }) {
  if (fromGroup === toGroup) {
    return { ok: false, reason: 'same-group', calls: [] };
  }
  if (casting) {
    return { ok: false, reason: 'casting', calls: [] };
  }
  if (toGroup === 1 && !resolvedSlots[2]) {
    return { ok: false, reason: 'missing-2h', calls: [] };
  }
  if (toGroup === 2 && !resolvedSlots[3]) {
    return { ok: false, reason: 'missing-b', calls: [] };
  }
  const groups = {
    0: [0, 1],
    1: [2],
    2: [3, 4],
  };
  const calls = [];
  for (const slot of groups[fromGroup] ?? []) {
    if (resolvedSlots[slot]) calls.push(`strip:${slot}`);
  }
  for (const slot of groups[toGroup] ?? []) {
    if (resolvedSlots[slot]) calls.push(`wear:${slot}`);
  }
  return { ok: true, reason: 'ok', calls };
}

function modelWeaponRange({ spawnType, activeGroup, resolvedSlots }) {
  if (spawnType !== 2 && spawnType !== 4) return { raw: 0, scaled: 0 };
  if (activeGroup === 0) {
    const left = resolvedSlots[0] ?? 0;
    const right = resolvedSlots[1] ?? 0;
    return { raw: Math.max(left, right), scaled: Math.max(left, right) * 20 };
  }
  if (activeGroup === 1) {
    const raw = resolvedSlots[2] ?? 0;
    return { raw, scaled: raw * 20 };
  }
  if (activeGroup === 2) {
    const raw = resolvedSlots[4] ?? 0;
    return { raw, scaled: raw * 20 };
  }
  return { raw: 0, scaled: 0 };
}

function modelPlayerWearEquipItem({
  oldActive,
  selector,
  adjustSend,
  flags,
  battleExists,
  oldHp,
  newHp,
  resolvedSlots,
  incomingPresent,
}) {
  const calls = [];
  let newActive = oldActive;
  if (selector === 0 || selector === 1) {
    newActive = 0;
    if (oldActive !== 0) {
      const preselected = selector === 0 ? 1 : 0;
      if (resolvedSlots[preselected]) calls.push(`pre-wear:${preselected}`);
    }
  } else if (selector === 2) {
    newActive = 1;
  } else if (selector === 3) {
    newActive = 2;
  } else if (selector === 4) {
    if (oldActive !== 2) {
      return {
        ok: false,
        calls,
        newActive: oldActive,
        dirtyHp: false,
        modspeed: false,
        battleReset: false,
      };
    }
    newActive = 2;
  }
  if (incomingPresent) calls.push('incoming-wear');
  if (oldActive !== newActive) {
    const groups = {
      0: [0, 1],
      1: [2],
      2: [3, 4],
    };
    for (const slot of groups[oldActive] ?? []) {
      if (resolvedSlots[slot]) calls.push(`strip:${slot}`);
    }
  }
  const dirtyHp = adjustSend === 1 && oldHp !== newHp;
  const modspeed = adjustSend === 1;
  const battleReset =
    adjustSend === 1 && selector <= 3 && (flags & 0x10) !== 0 && battleExists;
  return {
    ok: true,
    calls,
    newActive,
    dirtyHp,
    modspeed,
    battleReset,
  };
}

function modelDoPlayerChangeWeapon({ destinationSlot, source, timecode }) {
  const queue = Buffer.alloc(32, 0);
  queue.writeUInt32LE(destinationSlot >>> 0, 0);
  Buffer.from(source).copy(queue, 4, 0, 24);
  const record = Buffer.from(queue.subarray(4, 28));
  record.writeUInt16LE(0xb38c, 0);
  record.writeUInt16LE(0x0014, 2);
  record.writeUInt16LE(0x0083, 4);
  record.writeUInt16LE(timecode, 6);
  return {
    destinationSlot,
    wire: record,
    payload: record.subarray(8, 24),
  };
}

function modelPickMoney({ slotType, playerMoneyResult }) {
  const dispatch = modelPickMoneyDispatch(slotType);
  if (dispatch === 'ground-money') {
    return { dispatch, responseResult: null };
  }
  if (dispatch === 'player-money') {
    if (playerMoneyResult === 1) return { dispatch, responseResult: 0x14 };
    if (playerMoneyResult === 3) return { dispatch, responseResult: 0x15 };
    return { dispatch, responseResult: null };
  }
  return { dispatch, responseResult: null };
}

const dispatchCoverage = {};
for (let slotType = 0; slotType <= 255; slotType += 1) {
  const route = modelPickItemDispatch(slotType);
  dispatchCoverage[route] = (dispatchCoverage[route] ?? 0) + 1;
}
assertDeepEqual('pick-item-model', 'dispatch_counts_all_u8', dispatchCoverage, {
  ground: 1,
  'loot-query': 1,
  'invalid-slot': 244,
  bank: 2,
  internal: 7,
  loot: 1,
});
for (const slotType of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 255]) {
  assertEqual(
    'pick-item-model',
    `dispatch_${slotType}`,
    modelPickItemDispatch(slotType),
    slotType === 0
      ? 'ground'
      : slotType === 1
        ? 'loot-query'
        : slotType === 3 || slotType === 4
          ? 'bank'
          : (slotType >= 5 && slotType <= 9) || slotType === 13 || slotType === 14
            ? 'internal'
            : slotType === 12
              ? 'loot'
              : 'invalid-slot',
  );
}

const moneyDispatchCoverage = {};
for (let slotType = 0; slotType <= 255; slotType += 1) {
  const route = modelPickMoneyDispatch(slotType);
  moneyDispatchCoverage[route] = (moneyDispatchCoverage[route] ?? 0) + 1;
}
assertDeepEqual('money-model', 'money_dispatch_counts_all_u8', moneyDispatchCoverage, {
  'player-money': 6,
  'ground-money': 1,
  'invalid-slot': 249,
});

const slotValidationFixtures = [
  { type: 2, input: 0xff, result: 1, output: 0xff },
  { type: 5, input: 0x1f, result: 1, output: 0x1f },
  { type: 5, input: 0x20, result: 0, output: 0x20 },
  { type: 6, input: 0x08, result: 1, output: 0x07 },
  { type: 6, input: 0x00, result: 1, output: 0x00 },
  { type: 6, input: 0x09, result: 0, output: 0x09 },
  { type: 7, input: 0x4f, result: 1, output: 0x4f },
  { type: 7, input: 0x50, result: 0, output: 0x50 },
  { type: 3, input: 0x0b, result: 1, output: 0x0b },
  { type: 3, input: 0x0c, result: 0, output: 0x0c },
  { type: 4, input: 0x77, result: 1, output: 0x77 },
  { type: 4, input: 0x78, result: 0, output: 0x78 },
  { type: 8, input: 0x07, result: 1, output: 0x07 },
  { type: 8, input: 0x08, result: 0, output: 0x08 },
  { type: 9, input: 0x07, result: 1, output: 0x07 },
  { type: 14, input: 0x07, result: 1, output: 0x07 },
  { type: 13, input: 0x01, result: 1, output: 0x01 },
  { type: 13, input: 0x02, result: 0, output: 0x02 },
  { type: 0, input: 0x00, result: -1, output: 0x00 },
  { type: 15, input: 0x00, result: -1, output: 0x00 },
];
for (const fixture of slotValidationFixtures) {
  const id = `${fixture.type}_${fixture.input}`;
  const actual = modelIsValidSlotNo(fixture.type, fixture.input);
  assertEqual('slot-validator-model', `result_${id}`, actual.result, fixture.result);
  assertEqual('slot-validator-model', `mutated_${id}`, actual.slotByte, fixture.output);
}
{
  const packed = 0x0305;
  const lowByte = packed & 0xff;
  const highByte = packed >>> 8;
  const result = modelIsValidSlotNo(6, lowByte);
  const rebuilt = (((highByte << 8) | result.slotByte) & 0xffff) >>> 0;
  assertEqual('slot-validator-model', 'packed_type6_reconstructed', rebuilt, 0x0304);
}

const upPickRequestPrefilled = modelBuildUpPickItem({
  spawnId: 0x1234,
  slotType: 6,
  itemNo: 0x0102,
  prefill: 0xaa,
  timecode: 0x3344,
});
const upPickRequestZeroed = modelBuildUpPickItem({
  spawnId: 0x1234,
  slotType: 6,
  itemNo: 0x0102,
  prefill: 0x00,
  timecode: 0x3344,
});
assertEqual('up-pick-request-model', 'prefilled_wire11_untouched', upPickRequestPrefilled[11], 0xaa);
assertEqual('up-pick-request-model', 'zeroed_wire11_zero', upPickRequestZeroed[11], 0x00);
assertEqual('up-pick-request-model', 'up_pick_request_wire_bytes', upPickRequestPrefilled.length, 14);
assertDeepEqual('up-pick-request-model', 'parsed_fields', modelParseUpPickItem(upPickRequestPrefilled), {
  magic: 0xb38c,
  declaredLength: 0x000a,
  opcode: 0x8013,
  timecode: 0x3344,
  spawnId: 0x1234,
  slotType: 6,
  unreadPadding: 0xaa,
  itemNo: 0x0102,
});

const pickItemIndices = Buffer.alloc(22, 0);
for (let index = 0; index < 11; index += 1) {
  pickItemIndices.writeUInt16LE(0x2000 + index, index * 2);
}
const pickItemResponse = modelSendPickItem({
  sessionSpawnId: 7,
  slotType: 6,
  itemNo: 0xffff,
  indices: pickItemIndices,
  timecode: 0x4455,
});
const pickItemResponseNoList = modelSendPickItem({
  sessionSpawnId: 7,
  slotType: 5,
  itemNo: 0x0010,
  indices: null,
  timecode: 0x4455,
});
assertEqual('pick-item-response-model', 'pick_item_response_wire_bytes', pickItemResponse.length, 36);
assertEqual('pick-item-response-model', 'pick_item_response_magic', pickItemResponse.readUInt16LE(0), 0xb38c);
assertEqual('pick-item-response-model', 'pick_item_response_declared_length', pickItemResponse.readUInt16LE(2), 0x20);
assertEqual('pick-item-response-model', 'pick_item_response_opcode', pickItemResponse.readUInt16LE(4), 0x0042);
assertEqual('pick-item-response-model', 'server_spawn_id', pickItemResponse.readUInt16LE(8), 7);
assertEqual('pick-item-response-model', 'slot_type_echo', pickItemResponse.readUInt8(10), 6);
assertEqual('pick-item-response-model', 'type6_item_no_increment', pickItemResponse.readUInt16LE(12), 0);
assertDeepEqual(
  'pick-item-response-model',
  'array_bounds_zero_to_ten',
  Array.from({ length: 11 }, (_, index) => pickItemResponse.readUInt16LE(14 + index * 2)),
  Array.from({ length: 11 }, (_, index) => 0x2000 + index),
);
assertEqual(
  'pick-item-response-model',
  'no_list_zero_tail',
  pickItemResponseNoList.subarray(14, 36).toString('hex'),
  Buffer.alloc(22, 0).toString('hex'),
);
assertEqual(
  'pick-item-response-model',
  'non_type6_no_increment',
  pickItemResponseNoList.readUInt16LE(12),
  0x0010,
);
const queryPickResponse = modelQueryPickNoDrop({ lootWinSlotNo: 0x12345678, timecode: 0x5566 });
assertEqual('query-pick-response-model', 'query_pick_response_wire_bytes', queryPickResponse.length, 12);
assertEqual('query-pick-response-model', 'query_pick_response_magic', queryPickResponse.readUInt16LE(0), 0xb38c);
assertEqual('query-pick-response-model', 'query_pick_response_declared_length', queryPickResponse.readUInt16LE(2), 0x0008);
assertEqual('query-pick-response-model', 'query_pick_response_opcode', queryPickResponse.readUInt16LE(4), 0x00f6);
assertEqual('query-pick-response-model', 'timecode', queryPickResponse.readUInt16LE(6), 0x5566);
assertEqual('query-pick-response-model', 'loot_slot', queryPickResponse.readUInt32LE(8), 0x12345678);

const dirtyFixtureInput = Buffer.from([0x00, 0x08, 0x10, 0x20, 0x40, 0x80, 0xff, 0xa5, 0x7f]);
const dirtyFixtureExpected = Buffer.from(
  dirtyFixtureInput.map((value) => (value & 0x7f) | 0x68),
);
const dirtyFixtureActual = modelVisDirtySet(dirtyFixtureInput);
assertEqual('vis-dirty-model', 'clear80_or68_remainder', dirtyFixtureActual.toString('hex'), dirtyFixtureExpected.toString('hex'));
{
  const allBytes = Buffer.from(Array.from({ length: 256 }, (_, index) => index));
  const allExpected = Buffer.from(
    Array.from({ length: 256 }, (_, index) => (index & 0x7f) | 0x68),
  );
  assertEqual(
    'vis-dirty-model',
    'all_byte_values_256_aligned',
    modelVisDirtySet(allBytes).toString('hex'),
    allExpected.toString('hex'),
  );
}
{
  const dirty8000 = Buffer.alloc(8000, 0);
  dirty8000[0] = 0x80;
  dirty8000[7999] = 0xff;
  const actual = modelVisDirtySet(dirty8000);
  assertEqual('vis-dirty-model', 'length_8000', actual.length, 8000);
  assertEqual('vis-dirty-model', 'byte0_80_to_68', actual[0], 0x68);
  assertEqual('vis-dirty-model', 'byte7999_ff_to_7f', actual[7999], 0x7f);
}

const syncSpawnFixtures = {
  vectorClearsStatus: modelSyncSpawn({ dirty: 0xe4, typeMask: 0x02, hpEligible: true }),
  statusOnly: modelSyncSpawn({ dirty: 0xa4, typeMask: 0x02, hpEligible: true }),
  hpSent: modelSyncSpawn({ dirty: 0x8a, typeMask: 0x02, hpEligible: true }),
  hpSkipped: modelSyncSpawn({ dirty: 0x8a, typeMask: 0x02, hpEligible: false }),
  gateMissing: modelSyncSpawn({ dirty: 0x08, typeMask: 0x02, hpEligible: false }),
  typeMissing: modelSyncSpawn({ dirty: 0x88, typeMask: 0x01, hpEligible: false }),
};
assertDeepEqual('sync-spawn-model', 'vector_clears_status', syncSpawnFixtures.vectorClearsStatus, {
  dirty: 0x80,
  sent: ['zone-single', 'vector'],
});
assertDeepEqual('sync-spawn-model', 'status_only', syncSpawnFixtures.statusOnly, {
  dirty: 0x80,
  sent: ['zone-single', 'status'],
});
assertDeepEqual('sync-spawn-model', 'hp_sent', syncSpawnFixtures.hpSent, {
  dirty: 0x80,
  sent: ['hp', 'transform'],
});
assertDeepEqual('sync-spawn-model', 'hp_skipped_still_clears', syncSpawnFixtures.hpSkipped, {
  dirty: 0x80,
  sent: ['transform'],
});
assertDeepEqual('sync-spawn-model', 'gate_missing_preserves', syncSpawnFixtures.gateMissing, {
  dirty: 0x08,
  sent: [],
});
assertDeepEqual('sync-spawn-model', 'type_missing_preserves', syncSpawnFixtures.typeMissing, {
  dirty: 0x88,
  sent: [],
});
{
  const retry = modelSyncSpawn({
    dirty: syncSpawnFixtures.hpSkipped.dirty,
    typeMask: 0x02,
    hpEligible: true,
  });
  assertDeepEqual('sync-spawn-model', 'no_retry_after_unconditional_clear', retry, {
    dirty: 0x80,
    sent: [],
  });
}

const dirtyHpObservers = modelSpawnSetDirtyHp({
  targetSpawnId: 3,
  observerTypes: [0x02, 0x16, 0x04, 0x18, 0x03, 0x02],
  entityPresent: true,
  sessionPresent: [true, true, true, true, true, false],
});
assertDeepEqual('dirty-hp-model', 'observer_filter', dirtyHpObservers, [
  { observerType: 0x02, notified: true, dirty: [0, 0, 8, 0, 0, 0, 0, 0] },
  { observerType: 0x16, notified: true, dirty: [0, 0, 8, 0, 0, 0, 0, 0] },
  { observerType: 0x04, notified: false, dirty: [0, 0, 0, 0, 0, 0, 0, 0] },
  { observerType: 0x18, notified: false, dirty: [0, 0, 0, 0, 0, 0, 0, 0] },
  { observerType: 0x03, notified: true, dirty: [0, 0, 8, 0, 0, 0, 0, 0] },
  { observerType: 0x02, notified: false, dirty: [0, 0, 0, 0, 0, 0, 0, 0] },
]);
assert(
  'dirty-hp-model',
  'never_sets_gate_80',
  dirtyHpObservers.every((entry) => (entry.dirty[2] & 0x80) === 0),
  '0x80 absent',
);

const hintFastObservers = [
  {
    typeMask: 0x02,
    entity: true,
    session: true,
    targetTypeMask: 0x02,
    hpEligible: true,
    dirty: Buffer.from([0, 0, 0x88]),
  },
  {
    typeMask: 0x16,
    entity: true,
    session: true,
    targetTypeMask: 0x02,
    hpEligible: false,
    dirty: Buffer.from([0, 0, 0x8a]),
  },
  {
    typeMask: 0x04,
    entity: true,
    session: true,
    targetTypeMask: 0x02,
    hpEligible: true,
    dirty: Buffer.from([0, 0, 0x88]),
  },
  {
    typeMask: 0x02,
    entity: true,
    session: true,
    targetTypeMask: 0x02,
    hpEligible: true,
    dirty: Buffer.from([0, 0, 0x08]),
  },
];
const hintFastResult = modelPerformHintFast({ targetSpawnId: 3, observers: hintFastObservers });
assertDeepEqual('hint-fast-model', 'sync_observers_and_results', hintFastResult, [
  { observerType: 2, calls: ['hp'], remainingDirty: 0x80 },
  { observerType: 0x16, calls: ['transform'], remainingDirty: 0x80 },
]);
assertDeepEqual(
  'hint-fast-model',
  'remaining_dirty_after_clears',
  hintFastObservers.map((observer) => observer.dirty[2]),
  [0x80, 0x80, 0x88, 0x08],
);

const hintGlobalEntries = [
  { spawnId: 1, dirty: 0x00, typeMask: 0x02, hpEligible: true },
  { spawnId: 2, dirty: 0x88, typeMask: 0x02, hpEligible: false },
  { spawnId: 3, dirty: 0xff, typeMask: 0x0d, hpEligible: true },
];
const hintGlobalFixture = modelPerformHintGlobal({
  entries: hintGlobalEntries,
  visibilityById: { 1: true, 2: false, 3: true },
});
assertDeepEqual('hint-global-model', 'visibility_fixture', hintGlobalFixture, {
  snapshot: [0x00, 0x88, 0xff],
  afterVisDirty: [0x68, 0x68, 0x7f],
  table: [0x80, 0x68, 0x80],
  hintIds: [1, 3],
  syncCalls: [
    { spawnId: 1, calls: ['vector', 'hp'], remainingDirty: 0x80 },
    { spawnId: 3, calls: ['zone-single', 'vector', 'look-change', 'play-status', 'hp', 'transform'], remainingDirty: 0x80 },
  ],
  visibilityChanged: true,
});

const groupMembers = [
  {
    id: 1,
    spawn: true,
    entity: true,
    session: true,
    dirty: Buffer.from([0, 0, 0x88]),
  },
  {
    id: 2,
    spawn: true,
    entity: true,
    session: true,
    dirty: Buffer.from([0, 0, 0x08]),
  },
  {
    id: 3,
    spawn: false,
    entity: true,
    session: true,
    dirty: Buffer.from([0, 0, 0x88]),
  },
  {
    id: 4,
    spawn: true,
    entity: true,
    session: true,
    dirty: Buffer.from([0, 0, 0x8a]),
  },
];
const groupHpCalls = modelPerformSyncHpToGroup({ members: groupMembers, targetSpawnId: 3 });
assertDeepEqual('group-hp-model', 'calls_only_when_send', groupHpCalls, [
  { memberId: 1, sent: 'hp' },
  { memberId: 4, sent: 'hp' },
]);
assertDeepEqual(
  'group-hp-model',
  'clear_only_after_send',
  groupMembers.map((member) => member.dirty[2]),
  [0x80, 0x08, 0x88, 0x82],
);

const heartbeatTicks = Array.from({ length: 30 }, (_, tick) => ({
  tick,
  ...modelHeartbeat(tick),
}));
assertDeepEqual(
  'heartbeat-model',
  'hint_ticks_0_to_29',
  heartbeatTicks.filter((entry) => entry.runHintAndSyncs).map((entry) => entry.tick),
  [0, 10, 20],
);
assertDeepEqual(
  'heartbeat-model',
  'tick_update_ticks_0_to_29',
  heartbeatTicks.filter((entry) => entry.tickUpdate).map((entry) => entry.tick),
  [0],
);
assertEqual('heartbeat-model', 'pulse_to_ms', e97Evidence.zonedActiveLifecycle.heartbeat.periodMs * 10, 1000);

const activeTransitions = [];
for (let fromGroup = 0; fromGroup <= 2; fromGroup += 1) {
  for (let toGroup = 0; toGroup <= 2; toGroup += 1) {
    const result = modelActiveWeaponChange({
      fromGroup,
      toGroup,
      casting: false,
      resolvedSlots: [1, 2, 3, 4, 5],
    });
    activeTransitions.push({ fromGroup, toGroup, ...result });
  }
}
assertEqual('active-weapon-model', 'transition_count', activeTransitions.length, 9);
assertDeepEqual(
  'active-weapon-model',
  'same_group_exits',
  activeTransitions.filter((entry) => entry.fromGroup === entry.toGroup),
  [
    { fromGroup: 0, toGroup: 0, ok: false, reason: 'same-group', calls: [] },
    { fromGroup: 1, toGroup: 1, ok: false, reason: 'same-group', calls: [] },
    { fromGroup: 2, toGroup: 2, ok: false, reason: 'same-group', calls: [] },
  ],
);
assertDeepEqual('active-weapon-model', 'from0_to1', activeTransitions[1], {
  fromGroup: 0,
  toGroup: 1,
  ok: true,
  reason: 'ok',
  calls: ['strip:0', 'strip:1', 'wear:2'],
});
assertDeepEqual('active-weapon-model', 'from1_to2', activeTransitions[5], {
  fromGroup: 1,
  toGroup: 2,
  ok: true,
  reason: 'ok',
  calls: ['strip:2', 'wear:3', 'wear:4'],
});
assertDeepEqual('active-weapon-model', 'from2_to0', activeTransitions[6], {
  fromGroup: 2,
  toGroup: 0,
  ok: true,
  reason: 'ok',
  calls: ['strip:3', 'strip:4', 'wear:0', 'wear:1'],
});
assertDeepEqual(
  'active-weapon-model',
  'casting_rejected',
  modelActiveWeaponChange({
    fromGroup: 0,
    toGroup: 1,
    casting: true,
    resolvedSlots: [1, 2, 3, 4, 5],
  }),
  { ok: false, reason: 'casting', calls: [] },
);
assertDeepEqual(
  'active-weapon-model',
  'target1_requires_slot2',
  modelActiveWeaponChange({
    fromGroup: 0,
    toGroup: 1,
    casting: false,
    resolvedSlots: [1, 2, null, 4, 5],
  }),
  { ok: false, reason: 'missing-2h', calls: [] },
);
assertDeepEqual(
  'active-weapon-model',
  'target2_requires_slot3_even_if_slot4_present',
  modelActiveWeaponChange({
    fromGroup: 0,
    toGroup: 2,
    casting: false,
    resolvedSlots: [1, 2, 3, null, 5],
  }),
  { ok: false, reason: 'missing-b', calls: [] },
);
assertDeepEqual(
  'active-weapon-model',
  'target0_allows_empty_inventory',
  modelActiveWeaponChange({
    fromGroup: 1,
    toGroup: 0,
    casting: false,
    resolvedSlots: [null, null, 3, null, null],
  }),
  { ok: true, reason: 'ok', calls: ['strip:2'] },
);

const wearFixtures = {
  selector0From1: modelPlayerWearEquipItem({
    oldActive: 1,
    selector: 0,
    adjustSend: 1,
    flags: 0x10,
    battleExists: true,
    oldHp: 100,
    newHp: 110,
    resolvedSlots: [1, 2, 3, 4, 5],
    incomingPresent: true,
  }),
  selector1From2: modelPlayerWearEquipItem({
    oldActive: 2,
    selector: 1,
    adjustSend: 1,
    flags: 0x10,
    battleExists: true,
    oldHp: 100,
    newHp: 100,
    resolvedSlots: [1, 2, 3, 4, 5],
    incomingPresent: true,
  }),
  selector4From2: modelPlayerWearEquipItem({
    oldActive: 2,
    selector: 4,
    adjustSend: 0,
    flags: 0,
    battleExists: false,
    oldHp: 100,
    newHp: 100,
    resolvedSlots: [1, 2, 3, 4, 5],
    incomingPresent: true,
  }),
  selector4From1: modelPlayerWearEquipItem({
    oldActive: 1,
    selector: 4,
    adjustSend: 1,
    flags: 0x10,
    battleExists: true,
    oldHp: 100,
    newHp: 100,
    resolvedSlots: [1, 2, 3, 4, 5],
    incomingPresent: true,
  }),
};
assertDeepEqual('wear-equip-model', 'selector0_from1_order', wearFixtures.selector0From1, {
  ok: true,
  calls: ['pre-wear:1', 'incoming-wear', 'strip:2'],
  newActive: 0,
  dirtyHp: true,
  modspeed: true,
  battleReset: true,
});
assertDeepEqual('wear-equip-model', 'selector1_from2_order', wearFixtures.selector1From2, {
  ok: true,
  calls: ['pre-wear:0', 'incoming-wear', 'strip:3', 'strip:4'],
  newActive: 0,
  dirtyHp: false,
  modspeed: true,
  battleReset: true,
});
assertDeepEqual('wear-equip-model', 'selector4_from2_no_adjust', wearFixtures.selector4From2, {
  ok: true,
  calls: ['incoming-wear'],
  newActive: 2,
  dirtyHp: false,
  modspeed: false,
  battleReset: false,
});
assertDeepEqual('wear-equip-model', 'selector4_from1_rejected', wearFixtures.selector4From1, {
  ok: false,
  calls: [],
  newActive: 1,
  dirtyHp: false,
  modspeed: false,
  battleReset: false,
});

const weaponRangeFixtures = {
  playerDual: modelWeaponRange({
    spawnType: 2,
    activeGroup: 0,
    resolvedSlots: [2, 5, 8, 9, 10],
  }),
  player2h: modelWeaponRange({
    spawnType: 2,
    activeGroup: 1,
    resolvedSlots: [2, 5, 8, 9, 10],
  }),
  playerGroup2SkipsSlot3: modelWeaponRange({
    spawnType: 2,
    activeGroup: 2,
    resolvedSlots: [2, 5, 8, 99, 4],
  }),
  playerGroup2WithoutSlot4: modelWeaponRange({
    spawnType: 2,
    activeGroup: 2,
    resolvedSlots: [2, 5, 8, 99, null],
  }),
  monsterGroup2: modelWeaponRange({
    spawnType: 4,
    activeGroup: 2,
    resolvedSlots: [2, 5, 8, 99, 6],
  }),
  wrongType: modelWeaponRange({
    spawnType: 3,
    activeGroup: 2,
    resolvedSlots: [2, 5, 8, 99, 6],
  }),
};
assertDeepEqual('weapon-range-model', 'player_dual_max', weaponRangeFixtures.playerDual, {
  raw: 5,
  scaled: 100,
});
assertDeepEqual('weapon-range-model', 'player_2h', weaponRangeFixtures.player2h, {
  raw: 8,
  scaled: 160,
});
assertDeepEqual('weapon-range-model', 'group2_uses_slot4_only', weaponRangeFixtures.playerGroup2SkipsSlot3, {
  raw: 4,
  scaled: 80,
});
assertDeepEqual('weapon-range-model', 'group2_missing_slot4_zero', weaponRangeFixtures.playerGroup2WithoutSlot4, {
  raw: 0,
  scaled: 0,
});
assertDeepEqual('weapon-range-model', 'monster_group2', weaponRangeFixtures.monsterGroup2, {
  raw: 6,
  scaled: 120,
});
assertDeepEqual('weapon-range-model', 'wrong_type_zero', weaponRangeFixtures.wrongType, {
  raw: 0,
  scaled: 0,
});

const changeWeaponSource = Buffer.from(Array.from({ length: 24 }, (_, index) => index));
const changeWeaponFixture = modelDoPlayerChangeWeapon({
  destinationSlot: 0x1234,
  source: changeWeaponSource,
  timecode: 0x5678,
});
assertEqual('opcode83-model', 'destination_slot', changeWeaponFixture.destinationSlot, 0x1234);
assertEqual('opcode83-model', 'opcode83_wire_bytes', changeWeaponFixture.wire.length, 24);
assertEqual(
  'opcode83-model',
  'wire_hex',
  changeWeaponFixture.wire.toString('hex'),
  `8cb3140083007856${changeWeaponSource.subarray(8, 24).toString('hex')}`,
);
assertEqual(
  'opcode83-model',
  'payload_preserved',
  changeWeaponFixture.payload.toString('hex'),
  changeWeaponSource.subarray(8, 24).toString('hex'),
);
assertEqual('opcode83-model', 'queue_stride_532', 532, 532);
assertEqual('opcode83-model', 'queue_record_index0', (0x083fd6cc + 0 * 532) >>> 0, 0x083fd6cc);
assertEqual('opcode83-model', 'queue_record_index1', (0x083fd6cc + 1 * 532) >>> 0, 0x083fd8e0);

const moneyFixtures = {
  ground: modelPickMoney({ slotType: 6, playerMoneyResult: 0 }),
  player1: modelPickMoney({ slotType: 3, playerMoneyResult: 1 }),
  player3: modelPickMoney({ slotType: 4, playerMoneyResult: 3 }),
  playerOther: modelPickMoney({ slotType: 0, playerMoneyResult: 2 }),
  invalid: modelPickMoney({ slotType: 7, playerMoneyResult: 1 }),
};
assertDeepEqual('money-model', 'routes', moneyFixtures, {
  ground: { dispatch: 'ground-money', responseResult: null },
  player1: { dispatch: 'player-money', responseResult: 0x14 },
  player3: { dispatch: 'player-money', responseResult: 0x15 },
  playerOther: { dispatch: 'player-money', responseResult: null },
  invalid: { dispatch: 'invalid-slot', responseResult: null },
});

const slotValidationRules = {
  returnCodes: {
    valid: 1,
    invalidRange: 0,
    unsupportedType: -1,
  },
  type2: { rule: 'always-valid-after-mask', mutation: 'none' },
  type3: { maxRawSlot: 0x0b, mutation: 'none' },
  type4: { maxRawSlot: 0x77, mutation: 'none' },
  type5: { maxRawSlot: 0x1f, mutation: 'none' },
  type6: {
    maxRawSlot: 0x08,
    mutation: 'if raw != 0 then raw -= 1; raw 0 stays 0',
  },
  type7: { maxRawSlot: 0x4f, mutation: 'none' },
  type8: { maxRawSlot: 0x07, mutation: 'none' },
  type9: { maxRawSlot: 0x07, mutation: 'none' },
  type13: { maxRawSlot: 0x01, mutation: 'none' },
  type14: { maxRawSlot: 0x07, mutation: 'none' },
  other: { result: -1, mutation: 'none' },
};

const contracts = {
  schema: 'gayax-e109-state-refresh-handlers-contract-v1',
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
      '0x8013 DoUpPickItem 拾取链、0x0083 DoPlayerChangeWeapon 队列复制、HP dirty 0x08 刷新/同步、主动武器组切换、穿戴 selector 与攻击范围；附相邻 0x8014 money 路由边界。',
    exclusions: [
      '在线抓包、真实 session/spawn 对象身份、并发时序与服务端运行态采样',
      'PickItem 各 helper 的全部数据库、分配器失败和任务回滚语义',
      '客户端下行消费者、UI/动画/音效/物品卡与 Web 产品接线',
      '0x0083 运行态间接生产者及其他 zoned handler',
      'Git、GitHub 与共享台账更新',
    ],
    modelCaveat:
      '脚本中的 model* 与 fixture 是依据静态指令建立的确定性解释模型，用于固定已观察分支；它们不是原版服务端或客户端的执行结果。',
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
    upstream0x8013: {
      declaredLength: 0x000a,
      wireBytes: 14,
      payloadBytes: 6,
      builderRetBytes: 8,
    },
    responsePickItem0x0042: {
      declaredLength: 0x0020,
      wireBytes: 36,
      payloadBytes: 28,
      localFrameZeroedByLmemset: 36,
    },
    responseQueryPickNoDrop0x00f6: {
      declaredLength: 0x0008,
      wireBytes: 12,
      payloadBytes: 4,
    },
  },
  handlers: {
    upPickItem_8013: {
      upstreamOpcode: 0x8013,
      upstreamName: 'DoUpPickItem',
      clientBuilder: {
        ...clientSpanEvidence.FUN_00450bd0,
        directCallers: clientBuilderCallSites,
        magic: 0xb38c,
        declaredLength: 0x000a,
        wireBytes: 14,
        payloadBytes: 6,
        writesNoMemset: true,
        conditionalTimecode: {
          source: '[this+0x14] nullability guard',
          behavior:
            '当 [this+0x14] == null 时跳过 timer/timecode 取值并把未清零栈帧直接提交为 14B wire；非空路径写 wire+6..+7。',
        },
        fields: [
          { wireOffset: 8, payloadOffset: 0, bytes: 2, type: 'u16', name: 'SpawnId' },
          { wireOffset: 10, payloadOffset: 2, bytes: 1, type: 'u8', name: 'SlotType' },
          {
            wireOffset: 11,
            payloadOffset: 3,
            bytes: 1,
            type: 'unwritten-u8',
            name: 'padding',
            staticWriteCount: 0,
            serverReads: false,
          },
          { wireOffset: 12, payloadOffset: 4, bytes: 2, type: 'u16', name: 'ItemNo' },
        ],
      },
      serverHandler: {
        ...serverSpanEvidence.DoUpPickItem,
        caller: callerScan.DoUpPickItem,
        sessionSource: 'find_spawn_skey(session)',
        playerGates: [
          '(u16(spawn+4) & 0xfffe) == 2',
          '(u32(spawn+0x170) & 0x3a80) == 0',
          'player = spawn+0x14 is non-null',
          'byte(player+0x844) == 0',
        ],
        dispatchTable: [
          { slotType: '0', route: 'ground', helper: 'PickItem_ground' },
          { slotType: '1', route: 'loot', helper: 'PickItem_loot', arg3: 1, semantics: 'query-only' },
          { slotType: '3,4', route: 'bank', helper: 'PickItem_bank' },
          { slotType: '5..9,13,14', route: 'internal', helper: 'PickItem_internal' },
          { slotType: '12', route: 'loot', helper: 'PickItem_loot', arg3: 0, semantics: 'normal' },
          { slotType: 'other', route: 'invalid', behavior: 'nwlog invalid slot type; no dispatch' },
        ],
        helperContracts: {
          is_valid_slotno: slotValidationRules,
          PickItem_internal: {
            function: serverSpanEvidence.PickItem_internal,
            behavior: [
              'type5 路径剥除装备并标脏外观',
              '持久化触发跳过 slotType 9/8/13/14',
              'type13 路径走附魔概率检查',
              'trade/split/move/send_PickItem 顺序由调用边锚点固定',
            ],
          },
          PickItem_ground: {
            function: serverSpanEvidence.PickItem_ground,
            spawnTypeMask: 0x0a,
            distanceFloat: { value: 100, address: '0x081525a0' },
            behavior: [
              '先解析 session spawn、目标 spawn 与距离门槛',
              '检查 lore/itembase 权限并移除地面 spawn',
              '成功后发送 item 信息、拾取响应、加重量、可见性/组重生与持久化请求',
            ],
          },
          PickItem_bank: {
            function: serverSpanEvidence.PickItem_bank,
            gates: ['u16(spawn+0x184) == 2', 'u16(spawn+0x188) == 3'],
            behavior: [
              'find_itembase → stack-split/move-bank → calc/inc weight → send_PickItem → request_save',
            ],
          },
          PickItem_loot: {
            function: serverSpanEvidence.PickItem_loot,
            gates: ['u16(spawn+0x184) == 2', 'u16(spawn+0x188) == 4'],
            arg3Semantics: { 1: 'query-only', 0: 'normal' },
            behavior: [
              'supported branches include query, group random, quest input, weight and save requests',
            ],
          },
          PickItem_loot_group_random: {
            function: serverSpanEvidence.PickItem_loot_group_random,
            behavior: [
              'allocator/group random helper with give-item, weight, delete-slot, look-change, response and save edges',
            ],
          },
        },
      },
    },
    playerChangeWeapon_0083: {
      downstreamOpcode: 0x0083,
      symbol: 'DoPlayerChangeWeapon',
      serverSender: {
        ...serverSpanEvidence.DoPlayerChangeWeapon,
        rawTextCallers: [],
        runtimeProducer: 'unresolved',
      },
      staticReferenceScan: {
        rawAddress: '0x080d0ca4',
        occurrences: rawAddressOccurrences,
        absentFromText: true,
      },
      queueContract: {
        indexGlobal: '0x083fd6c4',
        recordBaseGlobal: '0x083fd6cc',
        commitContextGlobal: '0x083fd6c0',
        recordStrideBytes: 532,
        contextDestinationSlotOffset: 0,
        wireOffsetInRecord: 4,
        sourceCopyBytes: 24,
        overwriteHeaderBytes: 8,
        preservedPayloadBytes: 16,
        timecodeGlobal: '0x083e982c',
        commitFunction: '0x08067a68',
        summary:
          'arg0 写入 queue record+0；arg1 的 24B 复制到 record+4；随后覆写 magic/length/opcode/global-timecode，保留源字节 8..23 为 16B payload。',
      },
    },
    upPickMoney_8014_adjacent: {
      upstreamOpcode: 0x8014,
      upstreamName: 'DoUpPickMoney',
      serverHandler: serverSpanEvidence.DoUpPickMoney,
      responseSender: serverSpanEvidence.send_PickMoney,
      responseConstructor: serverSpanEvidence.DoPickMoney,
      dispatch: {
        '0..5': 'player-money',
        6: 'ground-money',
        other: 'invalid-slot',
      },
      responseResults: {
        playerMoneyResult1: 0x14,
        playerMoneyResult3: 0x15,
        playerMoneyResult0: 'no-response',
      },
      boundary: '仅闭合路由、头与结果分支，金额/源/金币/银币/铜币深层语义保留残余。',
    },
  },
  stateContracts: {
    hpDirty0x08: {
      producer: {
        ...serverSpanEvidence.spawn_set_dirty_hp,
        rawCallers: callerScan.spawn_set_dirty_hp,
        observerTypePredicate: '(u16(observersession.spawn+4) & 0xfffe) in {0x0002, 0x0016}',
        entityAndSessionGates: true,
        operation: 'dirty[index(targetSpawnId-1)] |= 0x08',
        setsGate0x80: false,
        note: '0xfffe 掩码使 0x0003 等低位带 bit0 的值与 0x0002 同属 player 类型分支。',
      },
      hintAndSync: {
        ...serverSpanEvidence.perform_hint_and_syncs,
        rawCallers: callerScan.perform_hint_and_syncs,
        fastPath: 'arg0 == spawn 时只处理该 spawn 的观察者 dirty 行',
        globalPath: [
          '复制 8000B dirty 表快照',
          'vis_dirty_set 对每个字节清 0x80 并置 0x68',
          '按 visibility 阈值/隐身周期计算并回写 0x80 可见门',
          '对被置 0x80 的条目发送 hint 并调用 perform_sync_spawn',
          '比较快照与当前表以触发 group/visibility 更新',
        ],
        visibilityDistanceSquared: {
          value: 202500,
          address: '0x08150908',
          note: '202500 = 450²；本轮只固定浮点常量与可见性调用边，完整对象距离语义保留残余。',
        },
        invisibilityCheckIntervalTicks: 30,
      },
      visDirtySet: {
        ...serverSpanEvidence.vis_dirty_set,
        byteTransform: '(byte & 0x7f) | 0x68',
      },
      syncSpawn: {
        ...serverSpanEvidence.perform_sync_spawn,
        entryGate: '(dirty & 0x80) != 0 && (typeMask & 0xfffe) != 0',
        orderedBranches: [
          { bit: '0x04', action: 'zone-single', clear: '0x04' },
          { bit: '0x40', action: 'vector', clear: '0x40|0x20' },
          { bit: '0x20', action: 'status', clear: '0x20' },
          { bit: '0x10', action: 'look-change', clear: '0x10' },
          { bit: '0x01', action: 'play-status', clear: '0x01' },
          {
            bit: '0x08',
            action: 'send_update_spawn_hp (conditional)',
            clear: '0x08 unconditionally at 0x080b53de after eligibility decision',
          },
          { bit: '0x02', action: 'transform', clear: '0x02' },
        ],
        retrySemantics:
          'HP eligibility 为 false 时不发送但不保留 0x08；后续调用不会靠该位自动重试，必须再次调用 spawn_set_dirty_hp。',
      },
      groupSync: {
        ...serverSpanEvidence.perform_sync_hp_to_group,
        rawCallers: [],
        behavior: '仅对 team 中有 spawn/entity/session 的成员发送 HP，发送后清 0x08。',
      },
      heartbeat: {
        ...serverSpanEvidence.heartbeat,
        periodMs: 100,
        hintAndSyncCadenceTicks: 10,
        hintAndSyncIntervalMs: 1000,
      },
      correctionToE100: {
        priorEvidence: 'E100',
        priorResidualId: priorHpResidual.id,
        priorClaim: priorHpClaim.clear,
        correctedClaim:
          '0x08 在 perform_sync_spawn 通过入口门后无条件由 and byte [ebp-0xd], 0xf7 清除，与是否发送 HP 无关。',
        instructionAnchor: 'serverByteAnchors sync_hp_unconditional_clear @0x080b53de',
      },
    },
    activeWeaponGroups: {
      transitionFunction: {
        ...serverSpanEvidence.spawn_change_active_weapon,
        rawCallers: callerScan.spawn_change_active_weapon,
      },
      slots: [
        { slot: 0, name: 'L', playerOffset: '0x574', group: 0 },
        { slot: 1, name: 'R', playerOffset: '0x576', group: 0 },
        { slot: 2, name: '2H', playerOffset: '0x578', group: 1 },
        { slot: 3, name: 'B', playerOffset: '0x57a', group: 2 },
        { slot: 4, name: 'M', playerOffset: '0x57c', group: 2 },
      ],
      groups: {
        0: [0, 1],
        1: [2],
        2: [3, 4],
      },
      guards: [
        'fromGroup == toGroup -> reject',
        'is_spawn_casting(spawn) -> reject',
        'toGroup == 1 requires slot2 non-null',
        'toGroup == 2 requires slot3 non-null; slot4 alone is insufficient',
      ],
      orderedEffects: [
        'resolve five slot itembase pointers',
        'strip every non-null item in fromGroup',
        'wear every non-null item in toGroup',
        'return 1 even when target/from slots are empty after guards',
      ],
    },
    wearEquipSelector: {
      function: {
        ...serverSpanEvidence.player_wear_equip_item,
        rawCallers: callerScan.player_wear_equip_item,
      },
      jumpTable: {
        address: hex(jumpTableAddress),
        targets: jumpTableTargets.map(hex),
        selectors: [
          { selector: 0, target: '0x080d20d0', action: 'set active=0; if pre-change active !=0 pre-wear slot1' },
          { selector: 1, target: '0x080d218c', action: 'set active=0; if pre-change active !=0 pre-wear slot0' },
          { selector: 2, target: '0x080d2240', action: 'set active=1' },
          { selector: 3, target: '0x080d2250', action: 'set active=2' },
          { selector: 4, target: '0x080d2260', action: 'require pre-change active==2, else return' },
        ],
      },
      orderedEffects: [
        'selector-specific active-group update or pre-wear',
        'spawn_wear_single_item for incoming equipment',
        'strip old active group based on pre-change active pointer',
        'if adjustSend==1: adjust stats, modspeed, HP dirty on changed HP',
        'if adjustSend==1 and selector<=3 and flags&0x10 and battle exists: reset battle timestamps',
      ],
    },
    activeWeaponRange: {
      function: {
        ...serverSpanEvidence.get_active_weapon_attack_range,
        rawCallers: callerScan.get_active_weapon_attack_range,
      },
      acceptedSpawnTypes: [2, 4],
      slotBases: {
        player: { base: 'player+0x574', slotBytes: 2 },
        monster: { base: 'spawn+0x700', slotBytes: 2 },
      },
      groups: [
        { group: 0, slots: [0, 1], combine: 'max' },
        { group: 1, slots: [2], combine: 'single' },
        { group: 2, slots: [4], combine: 'single', asymmetry: 'slot3 is used by strip/wear but ignored here' },
      ],
      itemField: 'u16(itembase+0x42)',
      scale: 20,
      scaleFloatAddress: '0x0814ce78',
    },
  },
  responseConstructors: {
    PickItem_0042: {
      function: serverSpanEvidence.send_PickItem,
      wrapper: serverSpanEvidence.DoPickItem,
      opcode: 0x0042,
      wireBytes: 36,
      declaredLength: 0x0020,
      fields: [
        { wireOffset: 0, bytes: 2, type: 'u16', name: 'magic', value: 0xb38c },
        { wireOffset: 2, bytes: 2, type: 'u16', name: 'declaredLength', value: 0x0020 },
        { wireOffset: 4, bytes: 2, type: 'u16', name: 'opcode', value: 0x0042 },
        { wireOffset: 6, bytes: 2, type: 'u16', name: 'timecode' },
        { wireOffset: 8, bytes: 2, type: 'u16', name: 'SpawnId', source: 'find_session_spawnpointer(session) +0' },
        { wireOffset: 10, bytes: 1, type: 'u8', name: 'SlotType' },
        { wireOffset: 11, bytes: 1, type: 'u8', name: 'reservedZero', source: '36B lmemset before population' },
        { wireOffset: 12, bytes: 2, type: 'u16', name: 'ItemNo', source: 'arg itemNo; +1 when SlotType==6' },
        { wireOffset: 14, bytes: 22, type: 'u16[11]', name: 'ItemsIdx', source: 'copied only when item-index list non-null' },
      ],
    },
    QueryPickNoDrop_00f6: {
      function: serverSpanEvidence.DoQueryPickNoDrop,
      opcode: 0x00f6,
      wireBytes: 12,
      declaredLength: 0x0008,
      fields: [
        { wireOffset: 0, bytes: 2, type: 'u16', name: 'magic', value: 0xb38c },
        { wireOffset: 2, bytes: 2, type: 'u16', name: 'declaredLength', value: 0x0008 },
        { wireOffset: 4, bytes: 2, type: 'u16', name: 'opcode', value: 0x00f6 },
        { wireOffset: 6, bytes: 2, type: 'u16', name: 'timecode' },
        { wireOffset: 8, bytes: 4, type: 'u32', name: 'LootWinSlotNo' },
      ],
    },
  },
  sharedInvariants: [
    '0x8013 上行帧 wire=14、payload=6；builder 不清零栈帧且静态不写 wire+11，服务端也不读取该字节。',
    'send_PickItem 在写入前 lmemset 36B，因此响应 wire+11 与 null items 尾部为确定 0；slotType==6 时 ItemNo 加 1。',
    'perform_sync_spawn 对 HP dirty 0x08 是无条件清除而非发送后清除；E100 原结论据此修正。',
    '主动武器 group2 的切换使用 slot3+slot4，但攻击范围只读 slot4；该不对称行为必须原样记录并等待运行态语义闭合。',
    '0x0083 sender 保留源记录 16B payload，但当前静态扫描找不到 .text 直接调用者；禁止在运行时生产者查明前宣称已闭合。',
  ],
};

const findings = [
  {
    id: 'E109-F01',
    grade: 'A',
    title: '0x8013 player/type/flag gates and slot dispatch are pinned',
    statement:
      'DoUpPickItem 由 find_spawn_skey(session) 取自身 spawn，要求 type mask==2、flag &0x3a80==0、player 非空且 player+0x844==0；随后 slotType 0→ground、1→loot query、3/4→bank、5..9/13/14→internal、12→loot normal，其余记非法槽日志。',
    evidence: [
      'server:0x080cc6a4',
      'serverByteAnchors up_pick_type_gate',
      'serverByteAnchors up_pick_flag_gate',
      'serverByteAnchors up_pick_slot_zero',
      'serverCallEdges up_pick_to_ground/bank/internal/loot',
    ],
  },
  {
    id: 'E109-F02',
    grade: 'A/B',
    title: '0x8013 builder leaves wire+11 and null-timer timecode uninitialized',
    statement:
      '客户端 builder 0x00450bd0 在 14B 栈帧中只写 magic/length/opcode/可选 timecode/SpawnId/SlotType/ItemNo，无 lmemset 且静态指令不写 wire+11；当 [this+0x14]==null 时还跳过 timecode 写入但仍提交 14B。',
    evidence: [
      'client:0x00450bd0',
      'clientByteAnchors builder_entry..builder_submit_14',
      'negative-write:wire+11',
      'model:modelBuildUpPickItem',
    ],
    boundary: '未运行采样栈残留值，也未证明 [this+0x14] 在六个调用点均可为 null。',
  },
  {
    id: 'E109-F03',
    grade: 'A',
    title: 'is_valid_slotno table and type6 low-byte mutation are exact',
    statement:
      '校验结果为 1/0/-1；type2 掩码后恒有效，type3..7/8/9/13/14 的原始上限为 11/119/31/8/79/7/7/1/7；type6 通过后若原值非0则将打包槽号低字节减1，原值0保持0。',
    evidence: [
      'server:0x080cda58',
      'serverByteAnchors slot3_bound..slot6_decrement',
      'slotValidationFixtures',
      'model:modelIsValidSlotNo',
    ],
  },
  {
    id: 'E109-F04',
    grade: 'A',
    title: 'PickItem response and query framing are byte-exact',
    statement:
      'send_PickItem 先 lmemset 36B，再写 wire+8 SpawnId、+10 SlotType、+12 ItemNo（type6 加1）并在列表非空时复制 22B 到 +14；DoPickItem 构造 0x0042 响应。DoQueryPickNoDrop 构造 0x00f6、wire=12、+8 LootWinSlotNo。',
    evidence: [
      'server:0x080d0378',
      'server:0x080cff88',
      'server:0x080d02e8',
      'ctfMetadata.pick_item',
      'ctfMetadata.query_pick_no_drop',
      'serverByteAnchors send_pick_lmemset/send_pick_type6_increment/send_pick_copy22',
    ],
  },
  {
    id: 'E109-F05',
    grade: 'A/B',
    title: 'PickItem ground/bank/internal/loot helper boundaries are separated',
    statement:
      'ground 要求 type mask 0x0a 与 100.0 距离常量；bank 要求 spawn+0x184==2 且 spawn+0x188==3；loot 要求 2/4 并以 arg3 区分 query-only 与 normal；internal type5 剥装备并标脏 look，持久化跳过 9/8/13/14，type13 走附魔概率。',
    evidence: [
      'server:0x080cc928',
      'server:0x080f6a10',
      'server:0x080c8b4c',
      'server:0x080cc250',
      'floatAnchors.pick_ground_distance',
      'serverCallEdges internal_to_strip_equip/internal_to_dirty_look/internal_to_enchant_rate',
    ],
    boundary: 'helper 内所有 DB/分配/任务/组随机分支未逐条闭合，见 E109-R02。',
  },
  {
    id: 'E109-F06',
    grade: 'A',
    title: 'spawn_set_dirty_hp notifies only player/viewer observer masks and never sets 0x80',
    statement:
      'spawn_set_dirty_hp 遍历 observer session spawn，仅当 (u16(spawn+4)&0xfffe) 为 0x0002 或 0x0016 且 entity/session 非空时，在第 targetSpawnId-1 行 OR 0x08；函数不置 0x80。',
    evidence: [
      'server:0x080b48b4',
      'serverByteAnchors hp_dirty_or8',
      'callerScan.spawn_set_dirty_hp',
      'dirtyHpObservers',
    ],
    boundary: '掩码使 raw type 0x0003 与 0x0002 同分支，不能按简单值枚举遗漏该别名。',
  },
  {
    id: 'E109-F07',
    grade: 'A',
    title: 'E100 HP-clear claim is corrected: 0x08 is cleared unconditionally',
    statement:
      'perform_sync_spawn 在 HP 条件分支之后执行 and byte [ebp-0xd],0xf7，无论 HP 是否发送都清 0x08；不存在靠保留 0x08 自动重试的机制。E100-R06 的“仅发送时清除”描述需按 E109 修正。',
    evidence: [
      'server:0x080b51e4',
      'serverByteAnchors sync_hp_unconditional_clear @0x080b53de',
      'serverByteAnchors sync_dirty_writeback @0x080b5409',
      'dependencyCorrections.e100',
      'model:modelSyncSpawn',
    ],
  },
  {
    id: 'E109-F08',
    grade: 'A/B',
    title: 'Global hint path copies 8000B dirty table and re-arms visibility every pass',
    statement:
      'perform_hint_and_syncs 的非快路径复制 8000B dirty 表，vis_dirty_set 对所有字节执行 (b&0x7f)|0x68，再按距离平方 202500 与每 30 tick 隐身检查写回可见性；heartbeat 以 100ms 周期每 10 tick 触发一次 hint/sync。',
    evidence: [
      'server:0x080b5680',
      'server:0x080b54dc',
      'server:0x080632b0',
      'floatAnchors.visibility_distance2',
      'serverByteAnchors hint_global_vis_load/hint_invis_mod30/heartbeat_mod10',
      'hintGlobalFixture',
    ],
    boundary: '可见性对象距离、隐身状态源与动态观察者集合未运行态采样。',
  },
  {
    id: 'E109-F09',
    grade: 'A',
    title: 'Active weapon change strips old group before wearing target group',
    statement:
      'spawn_change_active_weapon 拒绝 same-group 和 casting；切换到 group1 要求 2H 非空，切换 group2 只要求 B 槽非空（不要求 M）；随后逐个剥旧组非空槽，再装备新组非空槽并返回1。',
    evidence: [
      'server:0x080b6650',
      'serverByteAnchors active_group1_guard/active_group2_guard',
      'serverCallEdges active_strip_*/active_wear_*',
      'server:0x080a1088',
    ],
  },
  {
    id: 'E109-F10',
    grade: 'A',
    title: 'player_wear_equip_item selector order and post-adjust conditions are fixed',
    statement:
      'selector 跳转表五个目标固定：0/1 先把 active 置0并在旧 active!=0时预穿 R/L，2 置1，3 置2，4 仅旧 active==2 放行；随后穿入参装备，再按旧 active 剥旧组；adjustSend==1 时调整属性/modSpeed，HP 变化标脏，selector<=3 且 battle bit 存在时清 battle 两字段。',
    evidence: [
      'server:0x080d1fd0',
      'jumpTable @0x081533f0',
      'serverCallEdges wear_to_incoming/wear_strip_old_*/wear_to_modspeed',
      'serverByteAnchors wear_selector_jump/wear_selector4_requires2',
      'serverStrings wear_null_character/wear_wrong_type/wear_null_player',
    ],
  },
  {
    id: 'E109-F11',
    grade: 'A/B',
    title: 'Active weapon attack range is asymmetric for dual/blunt group',
    statement:
      'get_active_weapon_attack_range 仅接受 spawn type 2/4：group0 取 slot0/1 最大值，group1 取 slot2，group2 只读 slot4；最终读取 itembase+0x42 u16 并乘浮点常量 20.0。切换逻辑却同时使用 slot3/slot4。',
    evidence: [
      'server:0x0808f640',
      'serverByteAnchors range_player_slots/range_monster_slots/range_group2_slot4/range_multiply20_load',
      'floatAnchors.weapon_range_scale',
      'weaponRangeFixtures',
    ],
    boundary: 'slot3 与 slot4 的业务语义及该不对称是否运行态有意，仍待资产/抓包验证。',
  },
  {
    id: 'E109-F12',
    grade: 'A/B',
    title: '0x0083 sender forwards opaque 16B payload but has no static text caller',
    statement:
      'DoPlayerChangeWeapon 以 532B stride 写 queue record，arg0 存 record+0，复制 24B 源到 record+4，覆写 8B 头为 magic/length 0x14/opcode 0x83/global timecode，保留字节8..23为16B payload；其地址在 ELF 仅出现于 .stab/.symtab，.text 无 E8/E9 调用者。',
    evidence: [
      'server:0x080d0ca4',
      'e95 0x0083 constructor metadata',
      'opcode83ReferenceScan',
      'serverByteAnchors change_weapon_copy24/change_weapon_opcode/change_weapon_timecode',
      'serverCallEdges change_weapon_to_lmemcpy/change_weapon_to_commit',
    ],
    boundary: '运行态生产者、payload 意图与客户端消费均为残余。',
  },
];

const residuals = [
  {
    id: 'E109-R01',
    grade: 'B',
    title: '0x0083 运行态生产者与间接调用链',
    detail:
      'DoPlayerChangeWeapon 只有 .stab/.symtab 原始地址引用，.text 中无 E8/E9 直接调用；本轮未追踪函数指针表、vtable、shell/脚本或构造器分派。',
    impact: '无法证明 0x0083 何时发送、由哪个客户端/服务端动作触发，也无法对齐切换动画和回包时序。',
    nextValidation: '扫描 .data/.rdata 及队列提交表、在隔离运行态记录 commit_addto_queue 的 opcode 0x83 记录与调用栈。',
    affectedRoutes: ['RR-16-U04', 'RR-16-U02', 'RR-09', 'RR-12'],
  },
  {
    id: 'E109-R02',
    grade: 'B',
    title: 'PickItem helper 深层业务、任务、分配与 DB 失败',
    detail:
      'ground/bank/internal/loot/group-random 的主调用边与关键门已锚定，但任务输入、roll/权重细节、allocator/DB 请求失败回滚和并发锁未逐条证明。',
    impact: '不能宣告拾取全失败域、物品归属/绑定额外规则和持久化一致性 1:1。',
    nextValidation: '逐函数建立完整 CFG 与错误码表，并在隔离 DB/allocator 故障注入下核对重量、背包、掉落与保存。',
    affectedRoutes: ['RR-16-U02', 'RR-16-U05', 'RR-12'],
  },
  {
    id: 'E109-R03',
    grade: 'B',
    title: '0x8013 wire+11 与空 timer timecode 的运行态字节',
    detail:
      '静态已证明 builder 不清零且不写 wire+11，并在 [this+0x14]==null 时跳过 timecode；本轮未采样实际栈内容或证明 null timer 的可达调用点。',
    impact: '无法确认线上值是否稳定、是否被客户端/反作弊校验，以及重放样本应填何值。',
    nextValidation: '在受控客户端调试器中于六个调用点记录 14B 请求 buffer 与 timer 状态，做多轮栈污染采样。',
    affectedRoutes: ['RR-16-U05', 'RR-16-U04'],
  },
  {
    id: 'E109-R04',
    grade: 'C',
    title: '客户端消费者、UI、动画、音效与物品卡',
    detail:
      '本轮闭合发送/接收字节与服务器状态，未追踪客户端收到 0x0042/0x00f6/PickMoney/0x0083 后的 UI 刷新、装备模型、粒子/声音或物品卡交互。',
    impact: '不能宣告玩家可见拾取、切武器、装备贴图和反馈已经 1:1。',
    nextValidation: '定位客户端下行 dispatch、资源引用和状态消费者，完成在线交互与画面录制对照。',
    affectedRoutes: ['RR-16-U04', 'RR-16-U02', 'RR-09', 'RR-12'],
  },
  {
    id: 'E109-R05',
    grade: 'B',
    title: 'HP dirty 0x80 的其它重挂路径',
    detail:
      'E109 修正 perform_sync_spawn 对 0x08 的无条件清除，但未穷尽所有可能重新设置 0x80 的路径（组同步、进入 zone、专属同步逻辑之外的自定义写入）。',
    impact: '可判定普通 hint/sync 不会重试 0x08，但不能断言所有系统都不存在代替重试路径。',
    nextValidation: '全量扫描对 dirty 表 index+0x10 写入 0x80 的指令/间接写，并以掉线重连、扣血、穿脱装场景动态验证。',
    affectedRoutes: ['RR-16-U04', 'RR-09'],
  },
  {
    id: 'E109-R06',
    grade: 'B',
    title: 'perform_sync_hp_to_group 的运行态可达性',
    detail:
      'perform_sync_hp_to_group 在 .text 中无 E8/E9 调用者，本轮只建立其成员过滤与清位模型；间接引用或未链接分支未证明。',
    impact: '无法把它当作已在线启用的队伍 HP 同步路径，也不能排除构建/平台分支差异。',
    nextValidation: '扫描原始地址引用与热补丁/间接跳转，并在组队场景抓包确认是否发送。',
    affectedRoutes: ['RR-16-U04', 'RR-09'],
  },
  {
    id: 'E109-R07',
    grade: 'B',
    title: '主动武器 group 语义与 range 槽3/4 不对称',
    detail:
      '静态槽位偏移与算法已闭合，但 group 0/1/2 的业务命名、slot3(B) 与 slot4(M) 的运行时资产绑定、以及 range 只读 slot4 的原因未知。',
    impact: '若自行把 group2 改成单槽或把 range 平均/取最大，会偏离原版；但当前也不能确认原版此行为是否为预期。',
    nextValidation: '对齐客户端装备栏枚举、武器 itembase 资产统计与多种双持/钝器组合运行态伤害距离采样。',
    affectedRoutes: ['RR-16-U04', 'RR-16-U02', 'RR-09'],
  },
  {
    id: 'E109-R08',
    grade: 'B',
    title: '全局 hint 可见性、隐身与动态观察者语义',
    detail:
      '本轮锚定 8000B 表复制、vis_dirty_set 变换、450² 常量与 30-tick 分支，但未完整追踪对象坐标、区域边界、隐身来源及动态观察者集合计算。',
    impact: '固定了刷新位变换与关键常量，尚不能单独复现所有情况下 hint 显示/隐藏决策。',
    nextValidation: '按坐标/隐身/跨区/组队边界做动态矩阵采样，输出可见性假阳性/假阴性并对照 G3D 渲染结果。',
    affectedRoutes: ['RR-16-U04', 'RR-09'],
  },
  {
    id: 'E109-R09',
    grade: 'B',
    title: '0x8014 PickMoney 深层金额、来源与结果语义',
    detail:
      '相邻路线已锚定 0..5→player、6→ground、其它非法及结果 1/3→0x14/0x15 分支，但 CTF 中 Amount/Src/PlatResult/GoldResult/SilvResult/CoppResult 的计算与权限检查尚未闭合。',
    impact: '只能作为路由邻接证据，不能用于实现完整的金钱拾取与掉落结算。',
    nextValidation: '拆分 PickMoney_ground/player helper 与 send_PickMoney/DoPickMoney 构造器，逐一闭合字段赋值和失败码。',
    affectedRoutes: ['RR-16-U05', 'RR-12'],
  },
  {
    id: 'E109-R10',
    grade: 'D',
    title: 'Web/新游戏尚未消费 E109 合同',
    detail:
      '本轮是只读静态逆向，只写 E109 ignored 产物与 Obsidian 报告，未改共享索引、产品运行时、Git 或 GitHub。',
    impact: '当前产品不会自动获得正确的拾取、HP 刷新、切换武器、攻击范围或 0x0083 行为。',
    nextValidation: '正向路线将合同映射到协议 codec、session/spawn dirty 状态机、装备槽与回归测试，并以版本号记录差距。',
    affectedRoutes: ['RR-16-U04', 'RR-16-U02', 'RR-16-U05', 'RR-09', 'RR-12'],
  },
];

const statusProposals = ROUND.primaryRoutes.map((routeId, index) => ({
  routeId,
  moduleId: 'RR-16',
  currentStatus: 'B-partial',
  proposedStatus: 'B-partial',
  proposalOnly: true,
  rationale: [
    'E109 增补 HP dirty 0x08、perform_hint_and_syncs 全局路径、主动武器组与穿戴 selector/range 的静态合同，并修正 E100-R06；仍缺运行态 0x80 重挂、可见性全语义和客户端/产品消费，不能升至 A-closed。',
    'E109 补齐 0x8013 拾取主链、helper 边界、0x0083 队列复制与 money 邻接路由；仍缺 0x0083 生产者、helper 全失败域、在线时序和 UI 消费，维持 B-partial。',
    'E109 闭合 PickItem/QueryPickNoDrop/PickMoney 路由的响应头与字段，并发现客户端未初始化字节；仍缺 PickMoney 深层语义、运行态字节采样和 Web 接线，维持 B-partial。',
  ][index],
  residualIds: [
    ['E109-R01', 'E109-R05', 'E109-R07', 'E109-R08', 'E109-R10'],
    ['E109-R01', 'E109-R02', 'E109-R03', 'E109-R04', 'E109-R07', 'E109-R10'],
    ['E109-R02', 'E109-R03', 'E109-R04', 'E109-R09', 'E109-R10'],
  ][index],
}));

const targetAcceptance = [
  {
    id: 'E109-TA01',
    grade: 'A/B',
    requirement: '0x8013 客户端必须按 14B wire/6B payload 构造 SpawnId、SlotType、ItemNo；实现需显式确定性处理 wire+11 与空 timer 字节并保留与原版的差异记录。',
    residualIds: ['E109-R03', 'E109-R10'],
  },
  {
    id: 'E109-TA02',
    grade: 'A',
    requirement: '0x8013 服务端必须依次执行 spawn/player/type/flag 门、slotType 分派、is_valid_slotno 边界与 type6 低字节减1语义。',
    residualIds: ['E109-R02', 'E109-R10'],
  },
  {
    id: 'E109-TA03',
    grade: 'A/B',
    requirement: 'ground/bank/internal/loot 路由必须按各自 type/state/controller 门与参数语义执行，响应 0x0042 与 query 0x00f6 必须字节精确。',
    residualIds: ['E109-R02', 'E109-R04', 'E109-R09', 'E109-R10'],
  },
  {
    id: 'E109-TA04',
    grade: 'A',
    requirement: 'HP dirty 0x08 必须只写观察者玩家/观察者类型掩码 2/0x16，不设置 0x80；perform_sync_spawn 无论是否发送 HP 都清除 0x08。',
    residualIds: ['E109-R05', 'E109-R08', 'E109-R10'],
  },
  {
    id: 'E109-TA05',
    grade: 'A/B',
    requirement: '全局 hint 路径必须遵循 8000B 快照、vis_dirty_set 位变换、450² 常量与 30-tick 检查；hidden/invisibility 对象语义需按后续运行态证据补齐。',
    residualIds: ['E109-R06', 'E109-R08', 'E109-R10'],
  },
  {
    id: 'E109-TA06',
    grade: 'A/B',
    requirement: '主动武器切换必须拒绝 same-group/casting，按旧组后新组顺序 strip/wear，并保留 group1 仅需 slot2、group2 仅需 slot3 的守卫。',
    residualIds: ['E109-R07', 'E109-R10'],
  },
  {
    id: 'E109-TA07',
    grade: 'A/B',
    requirement: 'player_wear_equip_item 五个 selector 必须按跳转表顺序、预穿、入参穿入、旧组剥离、属性/adjustSend 与 battle 重置条件实现。',
    residualIds: ['E109-R07', 'E109-R10'],
  },
  {
    id: 'E109-TA08',
    grade: 'A/B',
    requirement: '0x0083 与 group2 攻击范围必须在查清运行态生产者和 slot3/4 业务语义后再接产品；已确认的 queue 布局、16B opaque payload 与仅读 slot4 不得自行改写。',
    residualIds: ['E109-R01', 'E109-R04', 'E109-R07', 'E109-R10'],
  },
];

const implementationRequirements = [
  { id: 'E109-IR01', requirement: '复用 E86 framing：8B 公共头，wire=declaredLength+4，payload=declaredLength-4，magic=0xb38c。' },
  { id: 'E109-IR02', requirement: '0x8013 builder 必须发送 wire=14、SpawnId u16@8、SlotType u8@10、ItemNo u16@12，并记录未写入的 wire+11 与 nullable timecode。' },
  { id: 'E109-IR03', requirement: '0x8013 handler 必须先完成 session spawn/type mask/flags/player 门，再按 slotType 0/1/3/4/5..9/12/13/14 分派。' },
  { id: 'E109-IR04', requirement: 'is_valid_slotno 必须严格实现 type3..14 上限与 type6 原值非0减1；不得扩展未证明的槽位范围。' },
  { id: 'E109-IR05', requirement: 'PickItem_internal/ground/bank/loot 必须分别遵守 type5 剥装标脏 look、持久化跳过 9/8/13/14、type13 附魔、ground type mask 0x0a 与 bank/loot state 门。' },
  { id: 'E109-IR06', requirement: 'send_PickItem 必须先清零 36B 帧，写 SpawnId/SlotType/ItemNo，type6 加1，并按 22B/11 个 u16 复制 ItemsIdx；DoQueryPickNoDrop 输出 0x00f6 12B。' },
  { id: 'E109-IR07', requirement: 'spawn_set_dirty_hp 必须对 observer type mask 2/0x16 的 entity/session 写 0x08，绝不借此路径写 0x80。' },
  { id: 'E109-IR08', requirement: 'perform_sync_spawn 必须先门控再处理 0x04/0x40/0x20/0x10/0x01/0x08/0x02，且 0x08 在通过入口门后无条件清位；实现应新增显式 dirty re-arm 流程而不是假定可重试。' },
  { id: 'E109-IR09', requirement: 'perform_hint_and_syncs 全局路径必须保留 8000B 快照、vis_dirty_set=(b&0x7f)|0x68、450² 可见性常量与 30-tick 隐身周期检查。' },
  { id: 'E109-IR10', requirement: 'active weapon group 0=[0,1]、1=[2]、2=[3,4]；切换时 casting/same-group 拒绝，to1 需 slot2，to2 需 slot3，先 strip 旧组再 wear 新组。' },
  { id: 'E109-IR11', requirement: 'player_wear_equip_item 必须保留五路 selector 顺序、旧 active 预穿/剥离规则、adjustSend 属性与 modspeed、HP dirty 及 selector<=3 的 battle 重置。' },
  { id: 'E109-IR12', requirement: 'get_active_weapon_attack_range 必须对 type2/4、group0 max(slot0,slot1)、group1 slot2、group2 slot4 计算，并以 itembase+0x42 × 20.0 返回。' },
  { id: 'E109-IR13', requirement: '0x0083 queue 合同必须保留 532B stride、record+0 destination、record+4 的 24B 复制后覆写头与 16B opaque payload；在生产者未闭合前标注实验/未接线。' },
  { id: 'E109-IR14', requirement: '产品实现与观察日志应显式列出 E109 残余项，待在线抓包、客户端 UI 与 1:1 资源/交互验收通过后再提升路线状态。' },
];

for (const [index, finding] of findings.entries()) {
  assertEqual(
    'e109-metadata',
    `e109_finding_id_${index + 1}`,
    finding.id,
    `E109-F${String(index + 1).padStart(2, '0')}`,
  );
}
for (const [index, residual] of residuals.entries()) {
  assertEqual(
    'e109-metadata',
    `e109_residual_id_${index + 1}`,
    residual.id,
    `E109-R${String(index + 1).padStart(2, '0')}`,
  );
}
assertEqual('e109-metadata', 'e109_finding_count', findings.length, 12);
assertEqual('e109-metadata', 'e109_residual_count', residuals.length, 10);
assertEqual('e109-metadata', 'e109_status_proposal_count', statusProposals.length, 3);
assertEqual('e109-metadata', 'e109_target_acceptance_count', targetAcceptance.length, 8);
assertEqual(
  'e109-metadata',
  'e109_implementation_requirement_count',
  implementationRequirements.length,
  14,
);
assertDeepEqual(
  'e109-metadata',
  'e109_proposed_routes',
  statusProposals.map((entry) => entry.routeId),
  ROUND.primaryRoutes,
);
assert(
  'e109-metadata',
  'e109_status_never_a_closed',
  statusProposals.every(
    (entry) => entry.proposedStatus === 'B-partial' && entry.proposalOnly === true,
  ),
  'all proposals remain B-partial and proposalOnly',
);
assert(
  'e109-metadata',
  'e109_all_residual_refs_valid',
  [...statusProposals, ...targetAcceptance].every((entry) =>
    entry.residualIds.every((id) => residuals.some((residual) => residual.id === id)),
  ),
  'all residual ids exist',
);
assertEqual(
  'e109-metadata',
  'e109_server_function_count',
  Object.keys(serverSpanEvidence).length,
  31,
);
assertEqual(
  'e109-metadata',
  'e109_client_builder_count',
  Object.keys(clientSpanEvidence).length,
  1,
);
assertEqual('e109-metadata', 'e109_raw_caller_key_count', Object.keys(callerScan).length, 13);
assertEqual('e109-metadata', 'e109_call_edge_count', serverCallEdges.length, 128);
assertEqual('e109-metadata', 'e109_client_call_site_count', clientBuilderCallSites.length, 6);
assertEqual('e109-metadata', 'e109_client_byte_anchor_count', clientByteAnchors.length, 7);
assertEqual('e109-metadata', 'e109_server_byte_anchor_count', serverByteAnchors.length, 53);
assertEqual('e109-metadata', 'e109_server_string_count', serverStrings.length, 7);
assertEqual('e109-metadata', 'e109_ctf_metadata_count', Object.keys(ctfMetadata).length, 4);
assertEqual('e109-metadata', 'e109_jump_table_target_count', jumpTableTargets.length, 5);
assertEqual(
  'e109-metadata',
  'e109_opcode83_reference_count',
  rawAddressOccurrences.length,
  2,
);
assertEqual('e109-metadata', 'e109_contract_schema', contracts.schema, 'gayax-e109-state-refresh-handlers-contract-v1');
assertEqual(
  'e109-metadata',
  'e109_contract_shared_invariant_count',
  contracts.sharedInvariants.length,
  5,
);
assert(
  'e109-metadata',
  'e109_contract_boundary_static_only',
  contracts.evidenceBoundary.staticOnly === true &&
    contracts.evidenceBoundary.runtimeClaim === false,
  'staticOnly=true runtimeClaim=false',
);

const contractsText = stableJson(contracts);
const residualsText = stableJson({
  schema: 'gayax-e109-state-refresh-handlers-residuals-v1',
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
    '本轮只读解析 canonical gayax.bin、zoned 与冻结 E85/E86/E95/E97/E100 产物，写入 E109 专属 ignored 输出与 Obsidian 报告；未启动原客户端/服务端、未抓包、未改产品代码/共享台账/原始资源/Git/GitHub。',
};

assert(
  'e109-metadata',
  'e109_assertion_ids_unique',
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

const dependencyCorrections = {
  e100: {
    priorEvidence: 'E100',
    priorResidual: priorHpResidual,
    priorClaim: {
      bit: priorHpClaim.bit,
      action: priorHpClaim.action,
      clear: priorHpClaim.clear,
    },
    correctedBy: 'E109',
    correctedContract:
      'perform_sync_spawn clears 0x08 unconditionally at 0x080b53de after the entry gate, regardless of whether HP is sent.',
    implication:
      'No retained 0x08 retry is provided by this helper; a later send requires a fresh spawn_set_dirty_hp call and an appropriate 0x80 path.',
    instructionAnchor: serverByteAnchors.find(
      (entry) => entry.id === 'sync_hp_unconditional_clear',
    ),
  },
  e97Heartbeat: {
    source: 'E97',
    heartbeat: e97Evidence.zonedActiveLifecycle.heartbeat,
    e109CallerAnchor: callerScan.perform_hint_and_syncs.find(
      (entry) => entry.site === '0x080633db',
    ),
    heartbeatFunction: serverSpanEvidence.heartbeat,
  },
};

const deterministicModels = {
  caveat:
    '以下输出均由 verifier 内的简化状态模型生成，用于固化静态分支观察；不是执行原版二进制或网络服务的结果。',
  slotValidation: {
    rules: slotValidationRules,
    fixtures: slotValidationFixtures.map((entry) => ({
      slotType: entry.type,
      rawSlotByte: entry.input,
      result: entry.result,
      outputSlotByte: entry.output,
    })),
    packedType6: {
      inputWord: 0x0305,
      inputLowByte: 0x05,
      normalizedLowByte: 0x04,
      rebuiltWord: 0x0304,
    },
  },
  upPickRequest: {
    wireBytes: 14,
    prefilledWireHex: upPickRequestPrefilled.toString('hex'),
    parsedPrefilled: modelParseUpPickItem(upPickRequestPrefilled),
    prefilledUnreadPadding: upPickRequestPrefilled[11],
    zeroedUnreadPadding: upPickRequestZeroed[11],
  },
  pickItemResponse: {
    wireBytes: 36,
    wireHex: pickItemResponse.toString('hex'),
    parsedFields: {
      magic: pickItemResponse.readUInt16LE(0),
      declaredLength: pickItemResponse.readUInt16LE(2),
      opcode: pickItemResponse.readUInt16LE(4),
      timecode: pickItemResponse.readUInt16LE(6),
      spawnId: pickItemResponse.readUInt16LE(8),
      slotType: pickItemResponse.readUInt8(10),
      reservedByte: pickItemResponse.readUInt8(11),
      itemNoAfterType6Increment: pickItemResponse.readUInt16LE(12),
      indices: Array.from(
        { length: 11 },
        (_, index) => pickItemResponse.readUInt16LE(14 + index * 2),
      ),
    },
    noListTailHex: pickItemResponseNoList.subarray(14, 36).toString('hex'),
    noListItemNo: pickItemResponseNoList.readUInt16LE(12),
  },
  queryPickNoDropResponse: {
    wireBytes: 12,
    wireHex: queryPickResponse.toString('hex'),
    parsedFields: {
      magic: queryPickResponse.readUInt16LE(0),
      declaredLength: queryPickResponse.readUInt16LE(2),
      opcode: queryPickResponse.readUInt16LE(4),
      timecode: queryPickResponse.readUInt16LE(6),
      lootWinSlotNo: queryPickResponse.readUInt32LE(8),
    },
  },
  pickItemDispatch: dispatchCoverage,
  moneyDispatch: moneyDispatchCoverage,
  visDirtySet: {
    inputHex: dirtyFixtureInput.toString('hex'),
    outputHex: dirtyFixtureActual.toString('hex'),
    expectedHex: dirtyFixtureExpected.toString('hex'),
    byte0From0x80: 0x68,
    byteLastFrom0xff: 0x7f,
  },
  syncSpawn: syncSpawnFixtures,
  dirtyHp: dirtyHpObservers,
  hintFast: {
    results: hintFastResult,
    remainingDirty: hintFastObservers.map((observer) => ({
      typeMask: observer.typeMask,
      targetByte: observer.dirty[2],
    })),
  },
  hintGlobal: hintGlobalFixture,
  groupHpSync: {
    calls: groupHpCalls,
    targetByteAfter: groupMembers.map((member) => ({
      memberId: member.id,
      targetByte: member.dirty[2],
    })),
  },
  heartbeat: {
    sampleTickCount: heartbeatTicks.length,
    sampleEndTick: 29,
    hintTicks: heartbeatTicks
      .filter((entry) => entry.runHintAndSyncs)
      .map((entry) => entry.tick),
    tickUpdateTicksInSample: heartbeatTicks
      .filter((entry) => entry.tickUpdate)
      .map((entry) => entry.tick),
    pulseToMs: e97Evidence.zonedActiveLifecycle.heartbeat.periodMs * 10,
  },
  activeWeaponTransitions: activeTransitions,
  wearEquip: wearFixtures,
  weaponRange: weaponRangeFixtures,
  opcode83: {
    destinationSlot: changeWeaponFixture.destinationSlot,
    wireHex: changeWeaponFixture.wire.toString('hex'),
    payloadHex: changeWeaponFixture.payload.toString('hex'),
    sourcePayloadHex: changeWeaponSource.subarray(8, 24).toString('hex'),
    queueStride: 532,
    recordAddresses: {
      index0: hex(0x083fd6cc),
      index1: hex(0x083fd8e0),
    },
  },
  money: {
    routes: moneyFixtures,
    dispatchCoverage: moneyDispatchCoverage,
  },
};

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gayax.local/schemas/reverse-e109-state-refresh-handlers-evidence-v1.schema.json',
  title: 'Gayax E109 state-routing, refresh, and pickup contract evidence',
  description:
    'Deterministic read-only evidence for issue #56 covering RR-16-U04/U02/U05 and related RR-09/RR-12.',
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
    'callerScan',
    'clientBuilderCallSites',
    'callEdgeEvidence',
    'byteAnchors',
    'referenceStrings',
    'ctfMetadata',
    'floatAnchors',
    'opcode83ReferenceScan',
    'jumpTable',
    'dependencyCorrections',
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
    schema: { const: 'gayax-e109-state-refresh-handlers-evidence-v1' },
    schemaVersion: { const: SCHEMA_VERSION },
    evidenceId: { const: 'E109' },
    issue: { const: '#56' },
    round: {
      type: 'object',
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
      additionalProperties: false,
      properties: {
        primary: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'string' } },
        related: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'string' } },
      },
    },
    status: { const: 'B-partial' },
    evidenceLayers: {
      type: 'object',
      required: ['A', 'B', 'C', 'D'],
      additionalProperties: false,
      properties: {
        A: { type: 'string', minLength: 1 },
        B: { type: 'string', minLength: 1 },
        C: { type: 'string', minLength: 1 },
        D: { type: 'string', minLength: 1 },
      },
    },
    inputs: { type: 'array', minItems: 2, maxItems: 2 },
    dependencies: { type: 'array', minItems: 14, maxItems: 14 },
    scriptManifest: { $ref: '#/$defs/manifest' },
    binaryStructure: { type: 'object' },
    functionEvidence: {
      type: 'object',
      required: ['client', 'server'],
      additionalProperties: false,
      properties: {
        client: {
          type: 'object',
          minProperties: 1,
          maxProperties: 1,
          properties: {
            FUN_00450bd0: { type: 'object' },
          },
          additionalProperties: false,
        },
        server: {
          type: 'object',
          minProperties: 31,
          maxProperties: 31,
          additionalProperties: { type: 'object' },
        },
      },
    },
    callerScan: {
      type: 'object',
      minProperties: 13,
      maxProperties: 13,
      additionalProperties: { type: 'array' },
    },
    clientBuilderCallSites: { type: 'array', minItems: 6, maxItems: 6 },
    callEdgeEvidence: { type: 'array', minItems: 128, maxItems: 128 },
    byteAnchors: {
      type: 'object',
      required: ['client', 'server'],
      additionalProperties: false,
      properties: {
        client: { type: 'array', minItems: 7, maxItems: 7 },
        server: { type: 'array', minItems: 53, maxItems: 53 },
      },
    },
    referenceStrings: { type: 'array', minItems: 7, maxItems: 7 },
    ctfMetadata: {
      type: 'object',
      minProperties: 4,
      maxProperties: 4,
      additionalProperties: { type: 'object' },
    },
    floatAnchors: {
      type: 'object',
      required: ['pickGroundDistance', 'visibilityDistance2', 'weaponRangeScale'],
      additionalProperties: false,
      properties: {
        pickGroundDistance: { type: 'object' },
        visibilityDistance2: { type: 'object' },
        weaponRangeScale: { type: 'object' },
      },
    },
    opcode83ReferenceScan: { type: 'object' },
    jumpTable: {
      type: 'object',
      required: ['address', 'bytes', 'sha256', 'targets', 'selectorNames'],
    },
    dependencyCorrections: { type: 'object' },
    deterministicModels: { type: 'object' },
    contractManifest: { $ref: '#/$defs/manifest' },
    residualsManifest: { $ref: '#/$defs/manifest' },
    schemaManifest: { $ref: '#/$defs/manifest' },
    findings: {
      type: 'array',
      minItems: 12,
      maxItems: 12,
      items: {
        type: 'object',
        required: ['id', 'grade', 'title', 'statement', 'evidence'],
        properties: {
          id: { type: 'string', pattern: '^E109-F[0-9]{2}$' },
        },
      },
    },
    residuals: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: {
        type: 'object',
        required: ['id', 'grade', 'title', 'detail', 'impact', 'nextValidation', 'affectedRoutes'],
        properties: {
          id: { type: 'string', pattern: '^E109-R[0-9]{2}$' },
        },
      },
    },
    statusProposals: {
      type: 'array',
      minItems: 3,
      maxItems: 3,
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
      },
    },
    targetAcceptance: {
      type: 'array',
      minItems: 8,
      maxItems: 8,
      items: {
        type: 'object',
        required: ['id', 'grade', 'requirement', 'residualIds'],
        properties: {
          id: { type: 'string', pattern: '^E109-TA[0-9]{2}$' },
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
          id: { type: 'string', pattern: '^E109-IR[0-9]{2}$' },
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
const contractsManifest = manifestFor(`${outputDirectoryRelative}/contract.json`, contractsText);
const residualsManifest = manifestFor(`${outputDirectoryRelative}/residuals.json`, residualsText);
const scriptManifest = manifestFor(scriptRelativePath, fs.readFileSync(scriptPath, 'utf8'));

const evidence = {
  schema: 'gayax-e109-state-refresh-handlers-evidence-v1',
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
  evidenceLayers: {
    A: 'canonical PE32/ELF32 的精确地址、函数 span SHA-256、调用点、跳转表、CTF 字段、浮点常量与字节锚点。',
    B: '跨 builder→handler→helper→response 的静态状态机、门控、初始化和字段/队列合同；未执行分支保留 B。',
    C: '运行态栈残留、0x0083 生产者、动态可见性/DB/分配失败、客户端 UI 与在线序列仍未采样。',
    D: 'Web/新游戏产品尚未消费 E109 合同。',
  },
  inputs: [clientResult.identity, serverResult.identity],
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
    client: clientSpanEvidence,
    server: serverSpanEvidence,
  },
  callerScan,
  clientBuilderCallSites,
  callEdgeEvidence: serverCallEdges,
  byteAnchors: {
    client: clientByteAnchors,
    server: serverByteAnchors,
  },
  referenceStrings: serverStrings,
  ctfMetadata,
  floatAnchors: {
    pickGroundDistance: {
      address: '0x081525a0',
      value: pickGroundDistanceRaw,
      rawUint32: hex(pickGroundDistanceBytes.readUInt32LE(0)),
    },
    visibilityDistance2: {
      address: '0x08150908',
      value: visibilityDistance2Raw,
      rawUint32: hex(visibilityDistance2Bytes.readUInt32LE(0)),
    },
    weaponRangeScale: {
      address: '0x0814ce78',
      value: weaponRangeScaleRaw,
      rawUint32: hex(weaponRangeScaleBytes.readUInt32LE(0)),
    },
  },
  opcode83ReferenceScan: {
    functionAddress: '0x080d0ca4',
    rawAddressHex: changeWeaponAddressBytes.toString('hex'),
    occurrences: rawAddressOccurrences,
    absentFromText: rawAddressOccurrences.every((entry) => entry.section !== '.text'),
    directTextCallers: callerScan.DoPlayerChangeWeapon,
  },
  jumpTable: {
    address: hex(jumpTableAddress),
    bytes: jumpTableBytes.length,
    sha256: sha256(jumpTableBytes),
    targets: jumpTableTargets.map(hex),
    selectorNames: [
      'active0_prewearR',
      'active0_prewearL',
      'active1',
      'active2',
      'keepActive2Only',
    ],
  },
  dependencyCorrections,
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
  artifact: 'gayax-e109-state-refresh-handlers-manifest-v1',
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
    serverFunctions: Object.keys(serverSpanEvidence).length,
    clientBuilders: Object.keys(clientSpanEvidence).length,
    rawCallerKeys: Object.keys(callerScan).length,
    clientCallSites: clientBuilderCallSites.length,
    callEdges: serverCallEdges.length,
    clientByteAnchors: clientByteAnchors.length,
    serverByteAnchors: serverByteAnchors.length,
    referenceStrings: serverStrings.length,
    ctfMetadata: Object.keys(ctfMetadata).length,
    jumpTableTargets: jumpTableTargets.length,
    opcode83RawReferences: rawAddressOccurrences.length,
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
