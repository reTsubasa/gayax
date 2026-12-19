#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 58,
  evidenceId: 'E108',
  issue: '#55',
  routeKey: 'R1E108',
  linkId: 'C92',
  primaryRoutes: Object.freeze(['RR-15-U03', 'RR-15-U04', 'RR-15-U06']),
  relatedRoutes: Object.freeze(['RR-15-U07']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e108-persistence-lease-security';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const serverRoot = process.env.GAYAX_E108_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E108_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const writeMode = process.argv.includes('--write');

const readonlyBoundary = Object.freeze({
  staticOnly: true,
  originalProcessesLaunched: false,
  mysqlOrNetworkUsed: false,
  liveCapturePerformed: false,
  dynamicFaultInjectionPerformed: false,
  originalCredentialValuesEmitted: false,
  productRuntimeModified: false,
  originalAssetsModified: false,
  sharedCsvOrMarkdownIndexesModified: false,
  gitOrGithubMutated: false,
  note:
    '本轮只读解析 canonical zoned/gamed/accountd/GameStartStop、22 份生命周期脚本、zone_list/test 与冻结 E85/E93 产物；只写 E108 专属输出和轮次报告。未启动原服务、未连接或写入 MySQL、未抓包、未做运行态故障注入，也未改产品运行时代码、原资源、共享索引、Git 或 GitHub。',
});

const assertions = [];
const assertionIds = new Set();

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function byteLength(value) {
  return Buffer.byteLength(value);
}

function lineCount(value) {
  return value.split('\n').length - 1;
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function recordAssertion(id, passed, detail) {
  if (assertionIds.has(id)) {
    throw new Error(`duplicate assertion id: ${id}`);
  }
  assertionIds.add(id);
  assertions.push({ id, passed: Boolean(passed), detail });
}

function assert(id, condition, detail) {
  const passed = Boolean(condition);
  recordAssertion(id, passed, detail);
  if (!passed) throw new Error(`${id}: ${detail}`);
}

function readCString(buffer, start) {
  const end = buffer.indexOf(0, start);
  return buffer.subarray(start, end === -1 ? buffer.length : end).toString('latin1');
}

function resolveServerPath(relativePath) {
  const inputPath = path.join(serverRoot, relativePath);
  assert(
    `input_exists_${relativePath.replaceAll('/', '_')}`,
    fs.existsSync(inputPath),
    relativePath,
  );
  return inputPath;
}

function readPinnedFile(inputPath, spec, idPrefix = spec.id) {
  assert(`${idPrefix}_exists`, fs.existsSync(inputPath), inputPath);
  const data = fs.readFileSync(inputPath);
  assert(`${idPrefix}_bytes`, data.length === spec.bytes, `${data.length} == ${spec.bytes}`);
  assert(`${idPrefix}_sha256`, sha256(data) === spec.sha256, spec.sha256);
  return data;
}

const binarySpecs = [
  {
    id: 'zoned',
    role: 'canonical',
    relativePath: 'game/newworld/zoned/zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'gamed',
    role: 'canonical',
    relativePath: 'game/newworld/zoned/gamed',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'accountd',
    role: 'canonical',
    relativePath: 'accountd/account/zoned/accountd',
    logicalPath: 'server/home/accountd/account/zoned/accountd',
    bytes: 745_234,
    sha256: 'ee12f674fc62a9138ab184552cc9ae7cf7e6e4ea1c02cacb75e911d8a29a2648',
  },
  {
    id: 'accountd_alternate_game_build',
    role: 'excluded-alternate-build',
    relativePath: 'game/newworld/zoned/accountd',
    logicalPath: 'server/home/game/newworld/zoned/accountd',
    bytes: 895_056,
    sha256: 'f890f2884c4395e1d498c1b568cae556bb23432e97347e650411634c348a914e',
  },
  {
    id: 'game_start_stop',
    role: 'canonical-static',
    relativePath: 'game/newworld/zoned/GameStartStop',
    logicalPath: 'server/home/game/newworld/zoned/GameStartStop',
    bytes: 199_458,
    sha256: '85ad92da0d9e14fb0e2f3ffe54ecc0b2600c5f0e119168f430e963bf8892b0a9',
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
    id: 'e93_source_identity',
    relativePath: 'gayax-web/output/reverse-e93-recovery-lease/source-identity.json',
    bytes: 15_741,
    sha256: '4c238beb3a5d83feeaa45c39803e34160f590022348dd284276c9acfdbd3caff',
  },
];

const zoneListSpec = {
  id: 'zone_list_test',
  relativePath: 'game/newworld/zoned/zone_list/test',
  logicalPath: 'server/home/game/newworld/zoned/zone_list/test',
  bytes: 93,
  sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  expectedZones: [
    '000',
    '120',
    '121',
    '122',
    '131',
    '199',
    '220',
    '221',
    '222',
    '299',
    '320',
    '321',
    '322',
    '399',
    '410',
    '499',
    '599',
    '520',
  ],
};

const scriptScanExpectations = Object.freeze({
  game_start: {
    sleeps: [1, 1, 1],
    broadCredentialLines: [2, 37],
    dbCredentialLines: [2, 37],
  },
  game_stop: { sleeps: [5], broadCredentialLines: [], dbCredentialLines: [] },
  game_stop_all_zoned: {
    sleeps: [15, 15, 5, 5],
    broadCredentialLines: [],
    dbCredentialLines: [],
  },
  game_stop_start: {
    sleeps: [1, 1, 1, 5],
    broadCredentialLines: [24, 41],
    dbCredentialLines: [24, 41],
  },
  game_stop_reset: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  game_restart_all: { sleeps: [5, 5, 5], broadCredentialLines: [], dbCredentialLines: [] },
  game_restart_zoned: { sleeps: [5], broadCredentialLines: [], dbCredentialLines: [] },
  game_reset_all_zoned: { sleeps: [1, 1, 1], broadCredentialLines: [], dbCredentialLines: [] },
  game_kill_all_zoned: { sleeps: [1, 1, 1], broadCredentialLines: [], dbCredentialLines: [] },
  game_fast_reset: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  game_start_zoned: { sleeps: [1], broadCredentialLines: [], dbCredentialLines: [] },
  game_start_netd: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  game_start_mux: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  game_start_mux2: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  game_start_gamed: {
    sleeps: [],
    broadCredentialLines: [1, 2],
    dbCredentialLines: [],
  },
  game_start_accountd: {
    sleeps: [],
    broadCredentialLines: [1, 2],
    dbCredentialLines: [],
  },
  accountd_wrapper_start: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  accountd_wrapper_stop: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  accountd_start: {
    sleeps: [],
    broadCredentialLines: [2],
    dbCredentialLines: [2],
  },
  accountd_stop: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  accountd_stop_reset: { sleeps: [], broadCredentialLines: [], dbCredentialLines: [] },
  accountd_reset_all_zoned: {
    sleeps: [1, 1, 1],
    broadCredentialLines: [],
    dbCredentialLines: [],
  },
});

const nestedSleepLowerBounds = Object.freeze({
  game_start: 21,
  game_stop: 555,
  game_stop_start: 576,
  game_restart_all: 100,
  game_restart_zoned: 90,
  game_reset_all_zoned: 20,
  game_kill_all_zoned: 20,
  game_start_zoned: 18,
  game_stop_all_zoned: 550,
  game_stop_reset: 20,
  accountd_stop_reset: 20,
});

const functionSpecs = {
  zoned: [
    ['delete_char_corpses', 0x0804fb90, 691, 'b5ed39d3dee47a3c40ff619aef730c1d64e171e3c0e9f3d2446e3618dd46ce83'],
    ['delete_char', 0x0805045c, 1424, '65fedb9a507a26278158fe7a2f4fbb75409ace4841d394d3fbd73b225ec87fa8'],
    ['save_player', 0x0807d710, 937, 'b5600e515a2b3303a1df7c30542ef53f2e5c03759b720219567bfd0a1e400b41'],
    ['save_both_players', 0x0807dabc, 960, '82d1c6a145f365d751993cb7313ce5cb518eff456e9fe3133e30038a5902d338'],
    ['create_newchar', 0x0804ebb0, 2150, 'fdacdd6d98b2811f9e942907701a84c1dced988186c8748962b8ac1337b31398'],
    ['save_player_corpse', 0x08082394, 108, 'fd3396f165b253624dd06bb23a044565a3958474b38b2949f42cb49f86900aba'],
    ['save_player_corpse_basic', 0x08082400, 566, 'a2ae3d4fe51ba3b991d205902853665329985698ff64c39dc995cd0111c2a9c1'],
    ['save_player_corpse_item', 0x08082638, 2138, 'cbcde6f088fd6ca3a180e21d2079678073288e692c9e81d819eefd6ef4504c35'],
    ['db_log', 0x08119a9c, 195, 'a2cc03e8484a3e9f85d0680ad2f1595dbc338524c4ec101294a2ccb67b7e64a4'],
    ['disconnect_existing_session', 0x0806b590, 488, '9c8db0459a178713ec808b9a735c8e72fded83d8614854b46af9f40927bb09ad'],
    ['DoUpBuyItem', 0x080d4768, 1027, 'd189fbade50e18cc1c099b75ef4322cc11c0fe7deabcaf553e288746277846fb'],
    ['DoUpDestroyHeld', 0x080cd8e4, 369, 'f43c1e46eae0f9b7f323d1e3d93d157c3592b3dc45ade71dfd46ac46c4c72c5e'],
    ['DoUpSellItem', 0x080d4c5c, 771, '6b3d78808979482dcfd2a79125f33ee4be518143e5c526e4f58129599ddc2816'],
    ['DoUpSummonSpawn', 0x0808fab4, 296, '8febcef7b0cdfcb35006efc499dcdc2ef82cdb59ee51e57d92ec9d9cbe32c6c6'],
    ['drop_helditem_announce', 0x080cd0d4, 496, '8e72e75c3b6528cc7d6f9e1da1b8a2b9624c81bfefd1e42457524924d3807dae'],
    ['free_all_objects', 0x08063594, 940, '5f8776027a8dbe1327b2be235d12a654c81fcab3db45319c977f8f1725e01f66'],
    ['perform_on_zoning_state', 0x08062f74, 826, 'e47e5447ae7169c2a8234eb9c42df26a4d954fde876985f2e256439d822ddf5e'],
    ['PickItem_ground', 0x080cc928, 1273, 'f79ba7cbbf6cf9d0db81c3c60e46ddc1afdb69735de8cd09f73215daa04da9f1'],
    ['player_level_up', 0x08085f04, 837, '8789cc8ee4003a944a245edf3d279425c1a971dd540e82aca75da67d60a86bf7'],
    ['process_buy_item_stall', 0x080d94b8, 818, '9ab2bd5a500796a6c95cb31b718d3cff2e6b4b3b41f5f6a03fdb2bf0918dfade'],
    ['real_disconnect', 0x0806c8d4, 451, 'ec3dd728b54acd1d48e435d24ec685d95418e20789b31dbd2a16e6a1acbe5185'],
    ['send_item_tempslot_with_recSlotInfo', 0x080f0834, 1948, '444fa7d44dd04f921e548f7b342dc84377ae72e6505bd8b55458ee30d1f5589e'],
    ['count_hackmodule_table', 0x08055988, 246, '4a109892d8a85278c5c009c58315d29ccab9793cc2c47479c18f027a44786c63'],
    ['read_hackmodule_table', 0x08055a80, 457, '456726f7b1df3b85480a9c403158abdd136088f19c7d72e2ddd2df78bd14e0ae'],
    ['check_hackmoduel_in_table', 0x0805587c, 267, '18fd874841bb1492efa67a56217c3007be494ed652dffad583bc01ebaf79c412'],
    ['read_zone_data', 0x0804a754, 8345, '973a13cf3ceb8edc14515980ef7884d3787fd6ce9397ce68fc18089d8ac290eb'],
    ['DoUpGMMode', 0x08074480, 131, '18d1251b15a4a1eb5b930efbed8ad325235f1fb5c5455a6ab7f0a18c9d62d85a'],
    ['DoUpReportProcess', 0x08075c6c, 736, '9e592079db64b87de04f3be297756a253c430e76b16feae7ea88ffe720ae9fe7'],
    ['GDoReportProcess', 0x0807623c, 245, '517d04fc077f3634247240c8cf5da871ebeca9ec8592865059e2a648efdb3ed9'],
    ['begin_transaction', 0x0804d70c, 87, 'aec1a96613b3e58826de8f307b2dd0fa3150f85bf28b1d75715579c96c02cbee'],
    ['rollback_transaction', 0x0804d764, 103, '47916791951fed203ba8e4df32074cf81cb6d29dc7cc53068709fe69e2b0c768'],
    ['commit_transaction', 0x0804d7cc, 103, 'c734707603332885ddb61d8f0a07c9ca854bfe7bc5b64fe84a7c9af42ac98c25'],
  ],
  gamed: [
    ['db_log', 0x08066468, 203, '09bd422ae97cf0fbb3e3546438051824932c1e711641e4697abadb8193bb12eb'],
    ['DoUpGMCmd', 0x0805b914, 311, 'd260f2a2107def503f56ba41a1022b9dac92a3a681fc74cd6bdc84c49dad8ac0'],
    ['DoUpGMCmd97', 0x0805ba4c, 383, '96d8d22c07ae5792bed576003fb3762820bb3dcfa19f16414bcde1824fe2c432'],
    ['DoUpGmCmdNumber', 0x0805c0a8, 313, '6e6112b2f971e3c5dddd07cc6601cf4352b6aa43d8c0b4bb665f9cfed47e1993'],
    ['DoUpRequestInfo', 0x08050ec8, 620, '6ce0e9e9322d92b7c73d0848e142b8cda9151976085e1d1d4523c4e2c75f7537'],
    ['DoUpReportProcess', 0x08055edc, 237, 'bfb1566ecb976946ab79274bdb5c811c3d223fc7e727ca9659a3034c4aa75c38'],
    ['interpret_single', 0x0804fcec, 2736, '3445df6e72fb00ed8a66ccabec90ebaffef6bc73c3d279821627e95003415df6'],
    ['begin_transaction', 0x0805f7b8, 91, '941f0572b796044b96a482250abd0f0d3585e4bfd6a6c0ea1544252e6f5e2327'],
    ['rollback_transaction', 0x0805f814, 107, '106046046ef34cf0cd1bf57762341891c3968db8c90d23d53b61b3929d861a70'],
    ['commit_transaction', 0x0805f880, 107, '083fc2a4423dae00c20f8373863f0259cf786f19c4377c0c78ac1cd03b392069'],
  ],
  game_start_stop: [
    ['init_db', 0x08049670, 91, '999536867d5771509755798561fa018e181274465e29d082a54a0c3c4c2ad81c'],
    ['do_read_serverdata_in_account', 0x080496cc, 424, 'ad62d15245e320c582c5a47edb00141c39c46a914f8513b34dba915c7ad7b0a8'],
    ['do_run_script_with_serverdata', 0x08049874, 255, 'ffa801f23e5648ec521ef2efa15a16fc4115a41ebe98a05e20f0bd8fb3f18262'],
    ['do_write_serverdata_in_account', 0x08049974, 67, 'd59c45856fd97ffaeafe2279438d1e76673e17b6f39481bf0cdfd4c230798a43'],
    ['do_demon_serverdata_in_account', 0x080499b8, 115, '87969bc1be93901f0e6a883d98d527cc7c9564c0823815d371caa4b74d385cb8'],
    ['signal_setup', 0x08049a2c, 38, 'a0e7cc75b0bd61472619f3e15ea54aeca6c0d9f9c51d958b315d3582a06f2bfd'],
    ['main', 0x08049a54, 598, '049dd0a93898fbc3841d7924a20763268c4ec832207fe56b7e394fe2ebe16ef4'],
  ],
};

function parseElf(buffer, id) {
  assert(`${id}_elf_magic`, buffer.subarray(0, 4).toString('hex') === '7f454c46', 'ELF magic');
  assert(
    `${id}_elf32_le_x86`,
    buffer.readUInt8(4) === 1 && buffer.readUInt8(5) === 1 && buffer.readUInt16LE(18) === 3,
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

  const symbolTable = sections.find((section) => section.name === '.symtab');
  assert(`${id}_symtab_present`, Boolean(symbolTable), '.symtab');
  const symbolStringTable = sections[symbolTable.link];
  const allSymbols = [];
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
    if ((info & 0x0f) === 2 && name && address > 0) {
      allSymbols.push({ name, address, size, sectionIndex });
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

  function fileOffsetToVirtualAddress(offset) {
    const segment = segments.find(
      (candidate) =>
        offset >= candidate.fileOffset && offset < candidate.fileOffset + candidate.fileSize,
    );
    return segment ? segment.virtualAddress + (offset - segment.fileOffset) : -1;
  }

  const virtualReadCache = new Map();
  function readVirtual(address, size) {
    const cacheKey = `${address}:${size}`;
    if (virtualReadCache.has(cacheKey)) return virtualReadCache.get(cacheKey);
    const offset = virtualToFileOffset(address);
    assert(
      `${id}_virtual_read_${hex(address)}_${size}`,
      offset >= 0 && offset + size <= buffer.length,
      `${hex(address)} + ${size}`,
    );
    const value = buffer.subarray(offset, offset + size);
    virtualReadCache.set(cacheKey, value);
    return value;
  }

  const virtualCStringCache = new Map();
  function readVirtualCString(address) {
    if (virtualCStringCache.has(address)) return virtualCStringCache.get(address);
    const offset = virtualToFileOffset(address);
    assert(`${id}_virtual_string_${hex(address)}`, offset >= 0, hex(address));
    const value = readCString(buffer, offset);
    virtualCStringCache.set(address, value);
    return value;
  }

  const definedSymbols = allSymbols.filter((symbol) => symbol.sectionIndex !== 0 && symbol.size > 0);
  const callableByAddress = new Map();
  for (const symbol of allSymbols) {
    callableByAddress.set(symbol.address, [
      ...(callableByAddress.get(symbol.address) || []),
      symbol.name,
    ]);
  }
  for (const [address, names] of callableByAddress) {
    callableByAddress.set(address, [...new Set(names)].sort());
  }

  const textSection = sections.find((section) => section.name === '.text');
  assert(`${id}_text_present`, Boolean(textSection), '.text');

  function definedSymbolsByName(name) {
    return definedSymbols.filter((symbol) => symbol.name === name);
  }

  const symbolByNameCache = new Map();
  function symbolByName(name) {
    if (symbolByNameCache.has(name)) return symbolByNameCache.get(name);
    const matches = definedSymbolsByName(name);
    assert(`${id}_symbol_${name}_unique`, matches.length === 1, `${matches.length} matches`);
    symbolByNameCache.set(name, matches[0]);
    return matches[0];
  }

  const anySymbolByNameCache = new Map();
  function anySymbolByName(name) {
    if (anySymbolByNameCache.has(name)) return anySymbolByNameCache.get(name);
    const matches = allSymbols.filter((symbol) => symbol.name === name);
    assert(`${id}_any_symbol_${name}_unique`, matches.length === 1, `${matches.length} matches`);
    anySymbolByNameCache.set(name, matches[0]);
    return matches[0];
  }

  function symbolExists(name) {
    return allSymbols.some((symbol) => symbol.name === name);
  }

  function stringInstances(needle) {
    const encoded = Buffer.from(needle, 'latin1');
    const instances = [];
    let offset = 0;
    while ((offset = buffer.indexOf(encoded, offset)) !== -1) {
      const after = offset + encoded.length;
      if (after < buffer.length && buffer[after] === 0) {
        instances.push({
          address: fileOffsetToVirtualAddress(offset),
          offset,
          value: readCString(buffer, offset),
        });
      }
      offset += 1;
    }
    return instances;
  }

  const requiredStringCache = new Map();
  function requireString(needle) {
    if (requiredStringCache.has(needle)) return requiredStringCache.get(needle);
    const instances = stringInstances(needle).filter((instance) => instance.address > 0);
    assert(
      `${id}_string_exists_${sha256(needle).slice(0, 10)}`,
      instances.length > 0,
      needle,
    );
    requiredStringCache.set(needle, instances);
    return instances;
  }

  return {
    id,
    buffer,
    segments,
    sections,
    textSection,
    allSymbols,
    definedSymbols,
    callableByAddress,
    virtualToFileOffset,
    fileOffsetToVirtualAddress,
    readVirtual,
    readVirtualCString,
    definedSymbolsByName,
    symbolByName,
    anySymbolByName,
    symbolExists,
    stringInstances,
    requireString,
  };
}

function scanDirectCalls(elf, span) {
  const calls = [];
  for (let offset = 0; offset + 5 <= span.bytes.length; offset += 1) {
    if (span.bytes[offset] !== 0xe8) continue;
    const site = span.address + offset;
    const target = (site + 5 + span.bytes.readInt32LE(offset + 1)) >>> 0;
    const names = elf.callableByAddress.get(target);
    if (!names) continue;
    calls.push({ offset, site: hex(site), target: hex(target), names });
  }
  return calls;
}

function countCallSitesInText(elf, targetAddress) {
  const sites = [];
  const text = elf.textSection;
  for (let index = 0; index + 5 <= text.size; index += 1) {
    const fileOffset = text.fileOffset + index;
    if (elf.buffer[fileOffset] !== 0xe8) continue;
    const site = text.address + index;
    const target = (site + 5 + elf.buffer.readInt32LE(fileOffset + 1)) >>> 0;
    if (target === targetAddress) sites.push(site);
  }
  return sites;
}

function directCallSitesTo(elf, targetAddress) {
  const sites = [];
  for (const symbol of elf.definedSymbols) {
    if (
      symbol.address < elf.textSection.address ||
      symbol.address + symbol.size > elf.textSection.address + elf.textSection.size
    ) {
      continue;
    }
    const fileOffset = elf.virtualToFileOffset(symbol.address);
    if (fileOffset < 0) continue;
    const bytes = elf.buffer.subarray(fileOffset, fileOffset + symbol.size);
    for (let offset = 0; offset + 5 <= bytes.length; offset += 1) {
      if (bytes[offset] !== 0xe8) continue;
      const site = symbol.address + offset;
      const target = (site + 5 + bytes.readInt32LE(offset + 1)) >>> 0;
      if (target === targetAddress) {
        sites.push({
          function: symbol.name,
          offset,
          site,
          siteHex: hex(site),
        });
      }
    }
  }
  return sites.sort(
    (left, right) =>
      left.site - right.site ||
      left.function.localeCompare(right.function) ||
      left.offset - right.offset,
  );
}

function directCallersByFunction(elf, targetAddress) {
  const grouped = new Map();
  for (const site of directCallSitesTo(elf, targetAddress)) {
    const entries = grouped.get(site.function) || [];
    entries.push(site);
    grouped.set(site.function, entries);
  }
  return [...grouped.entries()]
    .map(([name, sites]) => ({
      name,
      offsets: sites.map((entry) => entry.offset),
      sites: sites.map((entry) => entry.siteHex),
      count: sites.length,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function findCallName(call, allowedNames) {
  return (
    allowedNames.find((name) =>
      call.names.some((candidate) => candidate === name || candidate.startsWith(`${name}@`)),
    ) || null
  );
}

function callsByNames(fn, allowedNames) {
  return fn.calls
    .map((call) => {
      const name = findCallName(call, allowedNames);
      return name ? { offset: call.offset, name, site: call.site, target: call.target } : null;
    })
    .filter(Boolean);
}

function callsTo(fn, name) {
  return fn.calls.filter((call) =>
    call.names.some((candidate) => candidate === name || candidate.startsWith(`${name}@`)),
  );
}

function findPatternOffsets(span, hexPattern) {
  const pattern = Buffer.from(hexPattern.replaceAll(' ', ''), 'hex');
  const offsets = [];
  for (let index = 0; index + pattern.length <= span.bytes.length; index += 1) {
    if (span.bytes.subarray(index, index + pattern.length).equals(pattern)) offsets.push(index);
  }
  return offsets;
}

function requirePattern(span, hexPattern, id, expectedCount = null) {
  const offsets = findPatternOffsets(span, hexPattern);
  assert(
    id,
    expectedCount === null ? offsets.length > 0 : offsets.length === expectedCount,
    `${hexPattern} offsets=${offsets.map((offset) => `+${hex(offset, 4)}`).join(',') || 'none'}`,
  );
  return offsets;
}

function requireAbsentPattern(span, hexPattern, id) {
  const offsets = findPatternOffsets(span, hexPattern);
  assert(id, offsets.length === 0, `${hexPattern} offsets=${offsets.map((offset) => `+${hex(offset, 4)}`).join(',')}`);
  return offsets;
}

function assertBytesAt(fn, offset, hexPattern, id) {
  const normalized = hexPattern.replaceAll(' ', '');
  const expected = Buffer.from(normalized, 'hex');
  const actual = fn.bytes.subarray(offset, offset + expected.length);
  assert(
    id,
    actual.length === expected.length && actual.equals(expected),
    `+${hex(offset, 4)} expected=${normalized} actual=${actual.toString('hex')}`,
  );
}

function assertCallOffsets(fn, name, expectedOffsets, idPrefix) {
  const actualOffsets = callsTo(fn, name).map((call) => call.offset);
  assert(
    `${idPrefix}_${name}_call_offsets`,
    JSON.stringify(actualOffsets) === JSON.stringify(expectedOffsets),
    actualOffsets.map((offset) => `+${hex(offset, 4)}`).join(',') || 'none',
  );
  return actualOffsets;
}

function sequenceEquals(entries, expected) {
  return (
    entries.length === expected.length &&
    entries.every((entry, index) => entry.name === expected[index])
  );
}

function findFourByteValueInSegments(elf, value, fileBackedOnly = true) {
  const encoded = Buffer.alloc(4);
  encoded.writeUInt32LE(value >>> 0);
  const matches = [];
  const segments = fileBackedOnly
    ? elf.segments.filter((segment) => segment.fileSize > 0)
    : [];
  if (fileBackedOnly) {
    for (const segment of segments) {
      const bytes = elf.buffer.subarray(segment.fileOffset, segment.fileOffset + segment.fileSize);
      let position = 0;
      while ((position = bytes.indexOf(encoded, position)) !== -1) {
        matches.push({
          fileOffset: segment.fileOffset + position,
          virtualAddress: segment.virtualAddress + position,
        });
        position += 1;
      }
    }
  } else {
    let position = 0;
    while ((position = elf.buffer.indexOf(encoded, position)) !== -1) {
      matches.push({
        fileOffset: position,
        virtualAddress: elf.fileOffsetToVirtualAddress(position),
      });
      position += 1;
    }
  }
  return matches;
}

function requireFunctionStringReference(elf, fn, needle, id) {
  const instances = elf.requireString(needle);
  const referenced = instances.filter((instance) => {
    const encoded = Buffer.alloc(4);
    encoded.writeUInt32LE(instance.address);
    return fn.bytes.includes(encoded);
  });
  assert(id, referenced.length > 0, `${needle} -> ${referenced.map((entry) => hex(entry.address)).join(',') || 'unreferenced'}`);
  return referenced;
}

function requireFunctionStringPrefixReference(elf, fn, prefix, id) {
  const encoded = Buffer.from(prefix, 'latin1');
  const matches = [];
  let offset = 0;
  while ((offset = elf.buffer.indexOf(encoded, offset)) !== -1) {
    const virtualAddress = elf.fileOffsetToVirtualAddress(offset);
    if (virtualAddress > 0) {
      const value = readCString(elf.buffer, offset);
      const pointer = Buffer.alloc(4);
      pointer.writeUInt32LE(virtualAddress);
      if (fn.bytes.includes(pointer)) {
        matches.push({ address: hex(virtualAddress), value });
      }
    }
    offset += 1;
  }
  assert(
    id,
    matches.length > 0,
    `${prefix} -> ${matches.map((entry) => entry.address).join(',') || 'unreferenced'}`,
  );
  return matches;
}

function readPointerArray(elf, address, count) {
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    const pointer = elf.readVirtual(address + index * 4, 4).readUInt32LE(0);
    rows.push({
      index,
      pointer: hex(pointer),
      value: elf.readVirtualCString(pointer),
    });
  }
  return rows;
}

function tokenMatches(elf, pattern) {
  const symbolMatches = elf.allSymbols
    .map((symbol) => symbol.name)
    .filter((name) => pattern.test(name));
  const asciiText = elf.buffer.toString('latin1');
  const stringMatches = [...asciiText.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))]
    .slice(0, 20)
    .map((match) => match[0]);
  return {
    symbolCount: symbolMatches.length,
    stringCount: stringMatches.length,
    strings: [...new Set(stringMatches)].slice(0, 10),
  };
}

function loadInputs() {
  const binaries = new Map();
  const binaryRecords = [];
  for (const spec of binarySpecs) {
    const inputPath = resolveServerPath(spec.relativePath);
    const data = readPinnedFile(inputPath, spec);
    binaryRecords.push({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: spec.sha256,
    });
    if (spec.role === 'canonical' || spec.role === 'canonical-static') {
      binaries.set(spec.id, parseElf(data, spec.id));
    }
  }

  const canonicalAccountd = binarySpecs.find((spec) => spec.id === 'accountd');
  const alternateAccountd = binarySpecs.find(
    (spec) => spec.id === 'accountd_alternate_game_build',
  );
  assert(
    'accountd_builds_distinct',
    canonicalAccountd.bytes !== alternateAccountd.bytes &&
      canonicalAccountd.sha256 !== alternateAccountd.sha256,
    `${canonicalAccountd.sha256} != ${alternateAccountd.sha256}`,
  );

  const dependencies = {};
  for (const spec of dependencySpecs) {
    const inputPath = path.join(projectRoot, spec.relativePath);
    const data = readPinnedFile(inputPath, {
      ...spec,
      id: spec.id,
    });
    dependencies[spec.id] = JSON.parse(data.toString('utf8'));
  }

  const zoneListData = readPinnedFile(resolveServerPath(zoneListSpec.relativePath), {
    ...zoneListSpec,
    id: zoneListSpec.id,
  });
  const zoneListText = zoneListData.toString('latin1');
  const zoneMatch = zoneListText.match(/ZONES="([^"]+)"/);
  assert('zone_list_parse', Boolean(zoneMatch), zoneMatch ? zoneMatch[0] : 'no ZONES assignment');
  const zones = zoneMatch[1].trim().split(/\s+/);
  assert(
    'zone_list_exact_ids',
    JSON.stringify(zones) === JSON.stringify(zoneListSpec.expectedZones),
    zones.join(','),
  );

  const lifecycleSpecs = dependencies.e93_source_identity.lifecycleScripts;
  assert('lifecycle_script_count', Array.isArray(lifecycleSpecs) && lifecycleSpecs.length === 22, `${lifecycleSpecs?.length}`);
  assert(
    'lifecycle_script_paths_unique',
    new Set(lifecycleSpecs.map((spec) => spec.relativePath)).size === lifecycleSpecs.length,
    `${new Set(lifecycleSpecs.map((spec) => spec.relativePath)).size} unique`,
  );

  const broadCredentialPattern =
    /(mysql|mysqldump|password|passwd|(^|\s)-p[^\s]|user\s*=|password\s*=)/i;
  const dbCredentialPattern = /(mysql|mysqldump|password|passwd|user\s*=|password\s*=)/i;
  const setMinusE = /^\s*set\s+-e\b/m;
  const forbiddenLifecycleOps = /mysqldump|backup|restore|rollback|health|readiness/i;
  const sleepPattern = /^\s*sleep\s+(\d+)\s*$/gm;
  const lifecycleRecords = [];

  for (const spec of lifecycleSpecs) {
    const scanKey = spec.id.replaceAll('-', '_');
    const inputPath = resolveServerPath(spec.relativePath);
    const data = readPinnedFile(inputPath, {
      id: spec.id,
      bytes: spec.byteLength,
      sha256: spec.sha256,
    });
    const text = data.toString('latin1');
    const lines = text.split('\n');
    const sleeps = [...text.matchAll(sleepPattern)].map((match) => Number(match[1]));
    const broadLines = [];
    const dbLines = [];
    for (let index = 0; index < lines.length; index += 1) {
      if (broadCredentialPattern.test(lines[index])) broadLines.push(index + 1);
      if (dbCredentialPattern.test(lines[index])) dbLines.push(index + 1);
    }
    const expected = scriptScanExpectations[scanKey];
    assert(`lifecycle_${scanKey}_expectation_present`, Boolean(expected), scanKey);
    assert(
      `lifecycle_${scanKey}_sleeps`,
      JSON.stringify(sleeps) === JSON.stringify(expected.sleeps),
      sleeps.join(','),
    );
    assert(
      `lifecycle_${scanKey}_broad_credential_lines`,
      JSON.stringify(broadLines) === JSON.stringify(expected.broadCredentialLines),
      broadLines.join(','),
    );
    assert(
      `lifecycle_${scanKey}_db_credential_lines`,
      JSON.stringify(dbLines) === JSON.stringify(expected.dbCredentialLines),
      dbLines.join(','),
    );
    assert(`lifecycle_${scanKey}_no_set_minus_e`, !setMinusE.test(text), 'set -e absent');
    assert(`lifecycle_${scanKey}_no_dollar_question`, !text.includes('$?'), '$? absent');
    assert(
      `lifecycle_${scanKey}_no_health_backup_ops`,
      !forbiddenLifecycleOps.test(text),
      'health/readiness/backup/restore/rollback absent',
    );
    lifecycleRecords.push({
      id: scanKey,
      sourceId: spec.id,
      logicalPath: spec.logicalPath,
      bytes: spec.byteLength,
      sha256: spec.sha256,
      sleeps,
      broadCredentialLikeLineCount: broadLines.length,
      broadCredentialLikeLineNumbers: broadLines,
      dbCredentialLikeLineCount: dbLines.length,
      dbCredentialLikeLineNumbers: dbLines,
      contentRedacted: true,
      hasSetMinusE: false,
      hasDollarQuestion: false,
      hasHealthOrBackupOps: false,
    });
  }

  const lifecycleById = Object.fromEntries(
    lifecycleRecords.map((record) => [record.id, record]),
  );
  const stopAllZonedSleeps =
    (lifecycleById.game_stop_all_zoned.sleeps[0] +
      lifecycleById.game_stop_all_zoned.sleeps[1]) *
      zones.length +
    lifecycleById.game_stop_all_zoned.sleeps
      .slice(2)
      .reduce((sum, value) => sum + value, 0);
  const computedNestedSleepLowerBounds = {
    game_start:
      lifecycleById.game_start.sleeps.reduce((sum, value) => sum + value, 0) +
      lifecycleById.game_start_zoned.sleeps[0] * zones.length,
    game_stop:
      lifecycleById.game_stop.sleeps.reduce((sum, value) => sum + value, 0) +
      stopAllZonedSleeps,
    game_stop_start:
      stopAllZonedSleeps +
      lifecycleById.game_stop_start.sleeps.reduce((sum, value) => sum + value, 0) +
      lifecycleById.game_start_zoned.sleeps[0] * zones.length,
    game_restart_all:
      lifecycleById.game_restart_all.sleeps[0] * zones.length +
      lifecycleById.game_restart_all.sleeps.slice(1).reduce((sum, value) => sum + value, 0),
    game_restart_zoned: lifecycleById.game_restart_zoned.sleeps[0] * zones.length,
    game_reset_all_zoned:
      lifecycleById.game_reset_all_zoned.sleeps[0] * zones.length +
      lifecycleById.game_reset_all_zoned.sleeps.slice(1).reduce((sum, value) => sum + value, 0),
    game_kill_all_zoned:
      lifecycleById.game_kill_all_zoned.sleeps[0] * zones.length +
      lifecycleById.game_kill_all_zoned.sleeps.slice(1).reduce((sum, value) => sum + value, 0),
    game_start_zoned: lifecycleById.game_start_zoned.sleeps[0] * zones.length,
    game_stop_all_zoned: stopAllZonedSleeps,
    game_stop_reset: lifecycleById.game_reset_all_zoned.sleeps[0] * zones.length +
      lifecycleById.game_reset_all_zoned.sleeps.slice(1).reduce((sum, value) => sum + value, 0),
    accountd_stop_reset:
      lifecycleById.accountd_reset_all_zoned.sleeps[0] * zones.length +
      lifecycleById.accountd_reset_all_zoned.sleeps.slice(1).reduce((sum, value) => sum + value, 0),
  };
  for (const [key, expected] of Object.entries(nestedSleepLowerBounds)) {
    assert(
      `nested_sleep_lower_bound_${key}`,
      computedNestedSleepLowerBounds[key] === expected,
      `${computedNestedSleepLowerBounds[key]} == ${expected}`,
    );
  }

  return {
    binaries,
    binaryRecords,
    dependencies,
    lifecycleRecords,
    zoneList: {
      ...zoneListSpec,
      parsedZones: zones,
    },
    computedNestedSleepLowerBounds,
  };
}

function verifyFunctions(binaries) {
  const functions = {};
  for (const [processId, specs] of Object.entries(functionSpecs)) {
    const elf = binaries.get(processId);
    functions[processId] = {};
    for (const [name, address, size, expectedSha256] of specs) {
      const symbol = elf.symbolByName(name);
      assert(`${processId}_${name}_address`, symbol.address === address, hex(symbol.address));
      assert(`${processId}_${name}_size`, symbol.size === size, String(symbol.size));
      const offset = elf.virtualToFileOffset(symbol.address);
      assert(`${processId}_${name}_mapped`, offset >= 0, String(offset));
      const bytes = elf.buffer.subarray(offset, offset + size);
      const actualSha256 = sha256(bytes);
      assert(`${processId}_${name}_span_sha256`, actualSha256 === expectedSha256, actualSha256);
      const calls = scanDirectCalls(elf, { address, bytes });
      functions[processId][name] = {
        process: processId,
        name,
        address,
        addressHex: hex(address),
        size,
        spanSha256: actualSha256,
        entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
        bytes,
        calls,
      };
    }
  }
  return functions;
}

function functionRecord(fn) {
  return {
    process: fn.process,
    name: fn.name,
    address: fn.addressHex,
    size: fn.size,
    spanSha256: fn.spanSha256,
    entryFirst16Hex: fn.entryFirst16Hex,
    callCount: fn.calls.length,
    calls: fn.calls.map((call) => ({
      offset: call.offset,
      offsetHex: hex(call.offset, 4),
      site: call.site,
      target: call.target,
      names: call.names,
    })),
  };
}

function relativeTargetOffset(fn, offset) {
  const opcode = fn.bytes[offset];
  if (opcode === 0xeb || (opcode >= 0x70 && opcode <= 0x7f)) {
    return offset + 2 + fn.bytes.readInt8(offset + 1);
  }
  if (opcode === 0x0f && fn.bytes[offset + 1] >= 0x80 && fn.bytes[offset + 1] <= 0x8f) {
    return offset + 6 + fn.bytes.readInt32LE(offset + 2);
  }
  throw new Error(`not a relative branch at +${hex(offset, 4)}`);
}

function assertBranchTarget(fn, offset, expectedTarget, id) {
  const actualTarget = relativeTargetOffset(fn, offset);
  assert(
    id,
    actualTarget === expectedTarget,
    `+${hex(offset, 4)} -> +${hex(actualTarget, 4)} expected +${hex(expectedTarget, 4)}`,
  );
  return actualTarget;
}

function assertCallAtOffset(fn, offset, allowedNames, id) {
  const call = fn.calls.find((entry) => entry.offset === offset);
  assert(id, Boolean(call), `call at +${hex(offset, 4)}`);
  assert(
    `${id}_target`,
    Boolean(findCallName(call, allowedNames)),
    `${allowedNames.join('|')} vs ${call?.names.join('|') || 'none'}`,
  );
  return call;
}

function assertPrecedingBytes(fn, callOffset, hexPattern, id) {
  const normalized = hexPattern.replaceAll(' ', '');
  const expected = Buffer.from(normalized, 'hex');
  const start = callOffset - expected.length;
  const actual = start >= 0 ? fn.bytes.subarray(start, callOffset) : Buffer.alloc(0);
  assert(
    id,
    actual.length === expected.length && actual.equals(expected),
    `+${hex(start, 4)}..+${hex(callOffset, 4)} expected=${normalized} actual=${actual.toString('hex')}`,
  );
}

function callSiteKey(entry) {
  return `${entry.function}@+0x${entry.offset.toString(16)}`;
}

function verifyGmRegistryAndIngress(inputs, functions) {
  const zoned = inputs.binaries.get('zoned');
  const gamed = inputs.binaries.get('gamed');
  const registry = inputs.dependencies.e85_registry;
  const z = functions.zoned;
  const g = functions.gamed;

  assert(
    'e85_registered_opcode_baseline',
    registry.processes.accountd.registered.length === 4 &&
      registry.processes.gamed.registered.length === 60 &&
      registry.processes.zoned.registered.length === 231,
    `${registry.processes.accountd.registered.length}/${registry.processes.gamed.registered.length}/${registry.processes.zoned.registered.length}`,
  );

  const registryChecks = [
    ['gamed', '0xa061', 'DoUpGMCmd', 'DoUpGMCmd'],
    ['gamed', '0xa092', 'DoUpGMCmd97', 'DoUpGMCmd97'],
    ['gamed', '0xa07b', 'DoUpGmCmdNumber', 'DoUpGmCmdNumber'],
    ['gamed', '0xa084', 'DoUpRequestInfo', 'DoUpRequestInfo'],
    ['gamed', '0xa08e', 'DoUpReportProcess', 'DoUpReportProcess'],
    ['zoned', '0x8342', 'DoUpGMMode', 'DoUpGMMode'],
    ['zoned', '0x837a', 'DoUpReportProcess', 'DoUpReportProcess'],
    ['zoned', '0xa08f', 'GDoReportProcess', 'GDoReportProcess'],
  ];
  const registryRows = [];
  for (const [processId, opcode, handlerName, localFunctionName] of registryChecks) {
    const entry = registry.processes[processId].registered.find(
      (candidate) => candidate.opcode === opcode,
    );
    assert(`${processId}_${opcode}_registered`, Boolean(entry), opcode);
    const handler = entry.handlers.find((candidate) => candidate.name === handlerName);
    assert(`${processId}_${opcode}_${handlerName}`, Boolean(handler), handlerName);
    const elf = inputs.binaries.get(processId);
    const symbol = elf.symbolByName(handlerName);
    const fn = functions[processId][localFunctionName];
    assert(
      `${processId}_${opcode}_${handlerName}_registry_identity`,
      handler.address === symbol.address &&
        handler.symbolSize === symbol.size &&
        handler.symbolSpanSha256 === fn.spanSha256,
      `${hex(handler.address)}/${handler.symbolSize}/${handler.symbolSpanSha256}`,
    );
    const loadedRefs = findFourByteValueInSegments(elf, handler.address, true);
    const allRefs = findFourByteValueInSegments(elf, handler.address, false);
    assert(
      `${processId}_${opcode}_${handlerName}_no_loaded_pointer_ref`,
      loadedRefs.length === 0,
      `${loadedRefs.length}/${allRefs.length} refs`,
    );
    registryRows.push({
      process: processId,
      opcode,
      handler: handlerName,
      address: hex(symbol.address),
      size: symbol.size,
      spanSha256: fn.spanSha256,
      loadedSegmentPointerRefCount: loadedRefs.length,
      unfilteredPointerRefCount: allRefs.length,
    });
  }

  const interpretGmCalls = callsByNames(g.interpret_single, [
    'DoUpGMCmd',
    'DoUpGMCmd97',
    'DoUpGmCmdNumber',
  ]);
  assert(
    'gamed_interpret_single_gm_call_order',
    sequenceEquals(interpretGmCalls, ['DoUpGMCmd', 'DoUpGMCmd97', 'DoUpGmCmdNumber']),
    interpretGmCalls.map((entry) => entry.name).join(','),
  );
  assert(
    'gamed_interpret_single_gm_call_offsets',
    JSON.stringify(interpretGmCalls.map((entry) => entry.offset)) ===
      JSON.stringify([0x865, 0x87d, 0xa51]),
    interpretGmCalls.map((entry) => `+${hex(entry.offset, 4)}`).join(','),
  );
  const requestInfoCalls = callsTo(g.interpret_single, 'DoUpRequestInfo');
  const reportCalls = callsTo(g.interpret_single, 'DoUpReportProcess');
  assert(
    'gamed_interpret_single_request_info_offset',
    requestInfoCalls.length === 1 && requestInfoCalls[0].offset === 0x75d,
    requestInfoCalls.map((entry) => `+${hex(entry.offset, 4)}`).join(','),
  );
  assert(
    'gamed_interpret_single_report_offset',
    reportCalls.length === 1 && reportCalls[0].offset === 0xa79,
    reportCalls.map((entry) => `+${hex(entry.offset, 4)}`).join(','),
  );

  const gamedGmHandlers = [];
  for (const name of ['DoUpGMCmd', 'DoUpGMCmd97', 'DoUpGmCmdNumber']) {
    const fn = g[name];
    const findCalls = callsTo(fn, 'find_char_in_zone');
    const flagLiterals = findPatternOffsets(fn, '96000000');
    assert(
      `gamed_${name}_find_char_once`,
      findCalls.length === 1 && findCalls[0].offset === 0x17,
      findCalls.map((entry) => `+${hex(entry.offset, 4)}`).join(','),
    );
    assert(
      `gamed_${name}_no_player_gm_flag_literal`,
      flagLiterals.length === 0,
      flagLiterals.map((offset) => `+${hex(offset, 4)}`).join(','),
    );
    gamedGmHandlers.push({
      name,
      address: fn.addressHex,
      spanSha256: fn.spanSha256,
      findCharInZoneCalls: findCalls.map((entry) => ({
        offset: entry.offset,
        offsetHex: hex(entry.offset, 4),
      })),
      localPlayerGmFlagCheck: false,
      playerPlus0x96LiteralCount: flagLiterals.length,
    });
  }

  const gmModePatterns = [
    requirePattern(
      z.DoUpGMMode,
      '80b8960000000075',
      'zoned_gm_mode_player_gate',
      1,
    ),
    requirePattern(
      z.DoUpGMMode,
      '3a82960000007409',
      'zoned_gm_mode_request_level_compare',
      1,
    ),
  ];
  assert(
    'zoned_gm_mode_flag_literal_count',
    findPatternOffsets(z.DoUpGMMode, '96000000').length === 2,
    String(findPatternOffsets(z.DoUpGMMode, '96000000').length),
  );

  return {
    registryBaseline: {
      accountd: 4,
      gamed: 60,
      zoned: 231,
    },
    registryRows,
    interpretSingle: {
      address: g.interpret_single.addressHex,
      spanSha256: g.interpret_single.spanSha256,
      gmCalls: interpretGmCalls.map((entry) => ({
        name: entry.name,
        offset: entry.offset,
        offsetHex: hex(entry.offset, 4),
        site: entry.site,
        target: entry.target,
      })),
      requestInfoCallOffsetHex: hex(requestInfoCalls[0].offset, 4),
      reportCallOffsetHex: hex(reportCalls[0].offset, 4),
    },
    gamedGmHandlers,
    zonedGmMode: {
      address: z.DoUpGMMode.addressHex,
      spanSha256: z.DoUpGMMode.spanSha256,
      flagGatePatternOffsets: gmModePatterns[0].map((offset) => hex(offset, 4)),
      levelComparePatternOffsets: gmModePatterns[1].map((offset) => hex(offset, 4)),
      localPlayerGmFlagCheck: true,
    },
    caveat:
      'These are client-opcode registry entries and local handler bodies. Runtime upstream mux/netd filtering or authorization was not observed.',
  };
}

function verifyDeleteCharAndCorpses(functions, binaries) {
  const z = functions.zoned;
  const zonedElf = binaries.get('zoned');
  const corpses = z.delete_char_corpses;
  const deleteChar = z.delete_char;

  const corpseQueries = [
    'select PlayerCorpseId from PlayerCorpse where ServerID=%u and CharID=%lu',
    'delete from PlayerCorpseEquipCarry where PlayerCorpseID=%s',
    'delete from PlayerCorpseItem where PlayerCorpseID=%s',
    'delete from PlayerCorpse where CharID=%lu',
  ];
  corpseQueries.forEach((query, index) => {
    requireFunctionStringReference(
      zonedElf,
      corpses,
      query,
      `delete_char_corpses_query_ref_${index}`,
    );
  });

  assertCallOffsets(corpses, 'mysql_query', [0x3a, 0x196, 0x1f5, 0x26e], 'delete_char_corpses');
  assertCallOffsets(corpses, 'mysql_store_result', [0x80], 'delete_char_corpses');
  assertCallOffsets(corpses, 'mysql_num_rows', [0xd5], 'delete_char_corpses');
  assertCallOffsets(corpses, 'mysql_fetch_row', [0x149], 'delete_char_corpses');
  assertCallOffsets(corpses, 'mysql_free_result', [0x23d], 'delete_char_corpses');

  assertBytesAt(corpses, 0x6e, 'b801000000', 'delete_char_corpses_query_error_returns_one');
  assertBytesAt(corpses, 0xbf, 'b801000000', 'delete_char_corpses_null_store_returns_one');
  assertBytesAt(corpses, 0x2a2, 'b801000000', 'delete_char_corpses_final_error_returns_one');
  assertBytesAt(
    corpses,
    0x2ac,
    'b801000000c9c3',
    'delete_char_corpses_single_return_corridor_one',
  );
  requireAbsentPattern(
    corpses,
    'b800000000',
    'delete_char_corpses_has_no_zero_return',
  );
  assertBranchTarget(corpses, 0x46, 0x78, 'delete_char_corpses_query_success_branch');
  assertBranchTarget(corpses, 0x97, 0xcc, 'delete_char_corpses_store_success_branch');
  assertBranchTarget(corpses, 0x1a2, 0x1c7, 'delete_char_corpses_equip_error_continues_branch');
  assertBranchTarget(corpses, 0x201, 0x226, 'delete_char_corpses_item_error_continues_branch');
  assertBranchTarget(corpses, 0x27a, 0x2ac, 'delete_char_corpses_final_delete_branch');
  assertBranchTarget(corpses, 0x2a7, 0x2b1, 'delete_char_corpses_epilogue_jump');
  assert(
    'delete_char_corpses_single_leave_ret',
    JSON.stringify(findPatternOffsets(corpses, 'c9c3')) === JSON.stringify([0x2b1]),
    findPatternOffsets(corpses, 'c9c3').map((offset) => hex(offset, 4)).join(','),
  );

  const deleteQueries = [
    'delete from IChar where CharID=',
    'select PlayerCorpseId from PlayerCorpse where ServerID=%u and CharID=%lu',
    'delete from PlayerCorpseItem where ServerID=%u and PlayerCorpseID=%s',
    'delete from %s where ServerID=%u and CharID=%lu',
    'select count(*) from IChar where ServerID=%u and UID=%lu and DeleteTime=0',
    'delete from Realm where ServerID=%u and UID=%lu',
  ];
  deleteQueries.forEach((query, index) => {
    requireFunctionStringReference(
      zonedElf,
      deleteChar,
      query,
      `delete_char_query_ref_${index}`,
    );
  });

  assertCallOffsets(deleteChar, 'begin_transaction', [0x13], 'delete_char');
  assertCallOffsets(
    deleteChar,
    'rollback_transaction',
    [0x2fa, 0x3bf, 0x440, 0x471, 0x4b3, 0x558, 0x578],
    'delete_char',
  );
  assertCallOffsets(deleteChar, 'delete_char_corpses', [0x56a], 'delete_char');
  assertCallOffsets(deleteChar, 'commit_transaction', [0x584], 'delete_char');

  assertBytesAt(deleteChar, 0x58, '742e', 'delete_char_initial_query_success_branch');
  assertBytesAt(deleteChar, 0x7d, 'b800000000', 'delete_char_initial_query_error_returns_zero');
  assertBytesAt(deleteChar, 0x82, 'e907050000', 'delete_char_initial_error_skips_rollback');
  assertBytesAt(deleteChar, 0x1b1, '7429', 'delete_char_corpse_select_success_branch');
  assertBytesAt(deleteChar, 0x1d6, 'e952010000', 'delete_char_corpse_select_error_continues');
  assertBranchTarget(
    deleteChar,
    0x1fb,
    0x32d,
    'delete_char_corpse_null_store_continues',
  );
  assertBytesAt(deleteChar, 0x574, '85c0', 'delete_char_helper_result_test');
  assertBytesAt(deleteChar, 0x576, '750c', 'delete_char_helper_success_branch');
  assertCallAtOffset(
    deleteChar,
    0x578,
    ['rollback_transaction'],
    'delete_char_helper_failure_rollback_site',
  );
  assertBytesAt(deleteChar, 0x589, 'b801000000c9c3', 'delete_char_commit_ignored_returns_one');

  const childTables = readPointerArray(zonedElf, 0x08167320, 11);
  const expectedChildTables = [
    'ICharBuff',
    'ICharEquipCarryBank',
    'ICharFaction',
    'ICharHeldItem',
    'ICharItem',
    'ICharQuest',
    'ICharRecast',
    'ICharSkill',
    'ICharSpellBook',
    'ICharFriends',
    'IgnoreList',
  ];
  assert(
    'delete_char_child_table_pointer_array',
    JSON.stringify(childTables.map((entry) => entry.value)) === JSON.stringify(expectedChildTables),
    childTables.map((entry) => entry.value).join(','),
  );
  assert(
    'delete_char_references_child_table_array',
    deleteChar.bytes.includes(Buffer.from('20731608', 'hex')),
    '0x08167320 immediate',
  );

  return {
    deleteCharCorpses: {
      ...functionRecord(corpses),
      queryReferences: corpseQueries,
      queryStoreFetchDeleteCallOffsets: {
        mysql_query: [0x3a, 0x196, 0x1f5, 0x26e].map((offset) => hex(offset, 4)),
        mysql_store_result: [0x80].map((offset) => hex(offset, 4)),
        mysql_fetch_row: [0x149].map((offset) => hex(offset, 4)),
      },
      failurePaths: [
        {
          path: 'corpse-select-query-error',
          site: '+0x003a',
          branchSite: '+0x0046',
          logs: true,
          continues: false,
          returned: 1,
          returnSite: '+0x006e',
        },
        {
          path: 'corpse-select-null-store-result',
          site: '+0x0080',
          branchSite: '+0x0097',
          logs: true,
          continues: false,
          returned: 1,
          returnSite: '+0x00bf',
        },
        {
          path: 'equip-delete-query-error',
          site: '+0x0196',
          branchSite: '+0x01a2',
          logs: true,
          continues: true,
          nextSite: '+0x01f5',
        },
        {
          path: 'item-delete-query-error',
          site: '+0x01f5',
          branchSite: '+0x0201',
          logs: true,
          continues: true,
          nextSite: '+0x0226',
        },
        {
          path: 'corpse-delete-query-error',
          site: '+0x026e',
          branchSite: '+0x027a',
          logs: true,
          continues: false,
          returned: 1,
          returnSite: '+0x02ac',
        },
        {
          path: 'all-success',
          returned: 1,
          returnSite: '+0x02ac',
        },
      ],
      singleReturn: {
        site: '+0x02b1',
        instruction: 'mov eax,1; leave; ret',
        zeroReturnPresent: false,
        rollbackCallerBranchReachable: false,
      },
    },
    deleteChar: {
      ...functionRecord(deleteChar),
      queryReferences: deleteQueries,
      beginOffsetHex: '+0x0013',
      rollbackOffsetsHex: [
        0x2fa,
        0x3bf,
        0x440,
        0x471,
        0x4b3,
        0x558,
        0x578,
      ].map((offset) => hex(offset, 4)),
      corpseHelperCallOffsetHex: '+0x056a',
      corpseHelperRollbackOffsetHex: '+0x0578',
      commitOffsetHex: '+0x0584',
      commitReturnIgnored: true,
      firstDeleteQueryErrorReturnsZeroWithoutRollback: {
        querySite: '+0x004c',
        branchSite: '+0x0058',
        returnSite: '+0x007d',
        jumpSite: '+0x0082',
      },
      corpseSelectFailure:
        'query error at +0x01a5 and null store_result at +0x01e4 both continue to +0x032d without rollback',
      childTables,
      helperFailureRollbackUnreachableReason:
        'delete_char_corpses has no zero return; delete_char tests EAX at +0x0574 and only rolls back at +0x0578 when EAX is zero',
      ignoredBeginCommitResults: true,
    },
  };
}

function verifySaveOrderAndRearm(functions) {
  const z = functions.zoned;
  const savePlayer = z.save_player;
  const saveBoth = z.save_both_players;

  const savePlayerSteps = [
    'save_player_money',
    'save_player_level_exp',
    'save_player_craftskill',
    'save_player_craftart',
    'save_player_name',
    'save_player_basic',
    'save_player_skill',
    'save_player_faction',
    'save_player_spellbook',
    'save_player_buffing',
    'save_player_item',
    'save_player_shortcut',
    'save_player_recast',
    'save_player_quest',
  ];
  const saveBothSteps = [
    'save_player_basic',
    'save_player_skill',
    'save_player_faction',
    'save_player_spellbook',
    'save_player_buffing',
    'save_player_item',
    'save_player_shortcut',
    'save_player_recast',
    'save_player_quest',
  ];

  const savePlayerStepsObserved = callsByNames(savePlayer, savePlayerSteps);
  assert(
    'save_player_14_step_order',
    sequenceEquals(savePlayerStepsObserved, savePlayerSteps),
    savePlayerStepsObserved.map((entry) => entry.name).join(','),
  );
  const savePlayerRollbacks = [0x58, 0x8e, 0xc6, 0xfe, 0x136, 0x16c, 0x1a0, 0x1d4, 0x208, 0x23c, 0x270, 0x2a4, 0x2da, 0x312];
  assertCallOffsets(savePlayer, 'begin_transaction', [0x28], 'save_player');
  assertCallOffsets(savePlayer, 'select_db_char', [0x2d], 'save_player');
  assertCallOffsets(savePlayer, 'rollback_transaction', savePlayerRollbacks, 'save_player');
  assertCallOffsets(savePlayer, 'commit_transaction', [0x39d], 'save_player');
  const savePlayerTxShape = callsByNames(savePlayer, [
    'begin_transaction',
    'select_db_char',
    ...savePlayerSteps,
    'rollback_transaction',
    'commit_transaction',
  ]);
  assert(
    'save_player_transaction_call_count',
    savePlayerTxShape.length === 31,
    String(savePlayerTxShape.length),
  );
  assert(
    'save_player_begin_select_adjacent_ignored_result',
    savePlayerTxShape[0].name === 'begin_transaction' &&
      savePlayerTxShape[1].name === 'select_db_char' &&
      savePlayerTxShape[0].offset + 5 === savePlayerTxShape[1].offset,
    `begin +${hex(savePlayerTxShape[0].offset, 4)}; select +${hex(savePlayerTxShape[1].offset, 4)}`,
  );
  let savePlayerRollbackPairs = true;
  for (let index = 0; index < savePlayerSteps.length; index += 1) {
    if (
      savePlayerTxShape[2 + index * 2].name !== savePlayerSteps[index] ||
      savePlayerTxShape[3 + index * 2].name !== 'rollback_transaction'
    ) {
      savePlayerRollbackPairs = false;
    }
  }
  assert(
    'save_player_step_rollback_pairing',
    savePlayerRollbackPairs,
    '14 step/rollback pairs',
  );

  assertBytesAt(
    savePlayer,
    0x327,
    'c780b8f3000000000000',
    'save_player_dirty_mask_cleared_before_commit',
  );
  assertBytesAt(savePlayer, 0x334, '83e020', 'save_player_old_item_bit_test');
  assertBranchTarget(savePlayer, 0x339, 0x390, 'save_player_no_old_item_bit_branch');
  assertBranchTarget(savePlayer, 0x342, 0x390, 'save_player_missing_spawn_no_rearm_branch');
  assertBranchTarget(savePlayer, 0x34e, 0x378, 'save_player_missing_session_rearm_branch');
  assertBranchTarget(savePlayer, 0x360, 0x378, 'save_player_status_2_rearm_branch');
  assertBranchTarget(savePlayer, 0x372, 0x378, 'save_player_status_5_rearm_branch');
  assertBytesAt(savePlayer, 0x384, '83ca20', 'save_player_item_rearm_sets_bit_20');
  assertBytesAt(
    savePlayer,
    0x393,
    'c780bcf3000000000000',
    'save_player_clear_pulse_only_when_not_rearmed',
  );
  assert(
    'save_player_commit_after_clear_and_rearm',
    callsTo(savePlayer, 'commit_transaction')[0].offset === 0x39d &&
      0x327 < 0x39d &&
      0x393 < 0x39d,
    'clear +0x0327, pulse clear +0x0393, commit +0x039d',
  );
  assertBytesAt(savePlayer, 0x3a2, 'b801000000c9c3', 'save_player_commit_result_ignored_returns_one');

  const saveBothFirstRound = callsByNames(saveBoth, saveBothSteps);
  assert(
    'save_both_18_step_order',
    sequenceEquals(saveBothFirstRound, [...saveBothSteps, ...saveBothSteps]),
    saveBothFirstRound.map((entry) => entry.name).join(','),
  );
  const saveBothRollbacks = [0x72, 0x98, 0xbc, 0xe0, 0x104, 0x128, 0x14c, 0x170, 0x194, 0x1b8, 0x1dc, 0x200, 0x224, 0x248, 0x26c, 0x290, 0x2b4, 0x2d8];
  assertCallOffsets(saveBoth, 'begin_transaction', [0x54], 'save_both_players');
  assertCallOffsets(saveBoth, 'select_db_char', [0x59], 'save_both_players');
  assertCallOffsets(saveBoth, 'rollback_transaction', saveBothRollbacks, 'save_both_players');
  assertCallOffsets(saveBoth, 'commit_transaction', [0x2e8], 'save_both_players');
  const saveBothTxShape = callsByNames(saveBoth, [
    'begin_transaction',
    'select_db_char',
    ...saveBothSteps,
    'rollback_transaction',
    'commit_transaction',
  ]);
  assert(
    'save_both_transaction_call_count',
    saveBothTxShape.length === 39,
    String(saveBothTxShape.length),
  );
  assert(
    'save_both_begin_select_adjacent_ignored_result',
    saveBothTxShape[0].name === 'begin_transaction' &&
      saveBothTxShape[1].name === 'select_db_char' &&
      saveBothTxShape[0].offset + 5 === saveBothTxShape[1].offset,
    `begin +${hex(saveBothTxShape[0].offset, 4)}; select +${hex(saveBothTxShape[1].offset, 4)}`,
  );
  let saveBothRollbackPairs = true;
  for (let index = 0; index < saveBothSteps.length * 2; index += 1) {
    if (
      saveBothTxShape[2 + index * 2].name !== saveBothSteps[index % saveBothSteps.length] ||
      saveBothTxShape[3 + index * 2].name !== 'rollback_transaction'
    ) {
      saveBothRollbackPairs = false;
    }
  }
  assert(
    'save_both_step_rollback_pairing',
    saveBothRollbackPairs,
    '18 step/rollback pairs',
  );

  assertBytesAt(
    saveBoth,
    0x2ed,
    '8b4508c780b8f3000000000000',
    'save_both_commit_then_clear_player_one_mask',
  );
  assertBytesAt(
    saveBoth,
    0x2fa,
    '8b450cc780b8f3000000000000',
    'save_both_commit_then_clear_player_two_mask',
  );
  assertBranchTarget(saveBoth, 0x30f, 0x354, 'save_both_p1_no_old_item_bit_branch');
  assertBranchTarget(saveBoth, 0x318, 0x33c, 'save_both_p1_missing_spawn_rearm_branch');
  assertBranchTarget(saveBoth, 0x324, 0x33c, 'save_both_p1_missing_session_rearm_branch');
  assertBranchTarget(saveBoth, 0x336, 0x33c, 'save_both_p1_status_2_rearm_branch');
  assertBytesAt(saveBoth, 0x348, '83ca20', 'save_both_p1_sets_item_bit_20');
  assertBytesAt(
    saveBoth,
    0x357,
    'c780bcf3000000000000',
    'save_both_p1_clears_pulse_when_not_rearmed',
  );
  assertBranchTarget(saveBoth, 0x369, 0x3ac, 'save_both_p2_no_old_item_bit_branch');
  assertBranchTarget(saveBoth, 0x372, 0x394, 'save_both_p2_missing_spawn_rearm_branch');
  assertBranchTarget(saveBoth, 0x37e, 0x394, 'save_both_p2_missing_session_rearm_branch');
  assertBranchTarget(saveBoth, 0x390, 0x394, 'save_both_p2_status_2_rearm_branch');
  assertBytesAt(saveBoth, 0x3a0, '83ca20', 'save_both_p2_sets_item_bit_20');
  assertBytesAt(
    saveBoth,
    0x3af,
    'c780bcf3000000000000',
    'save_both_p2_clears_pulse_when_not_rearmed',
  );
  requireAbsentPattern(
    saveBoth,
    '83b88401000005',
    'save_both_no_status_5_rearm_comparator',
  );
  assertBytesAt(saveBoth, 0x3b9, 'b801000000c9c3', 'save_both_commit_result_ignored_returns_one');

  return {
    savePlayer: {
      ...functionRecord(savePlayer),
      stepOrder: savePlayerSteps,
      rollbackOffsetsHex: savePlayerRollbacks.map((offset) => hex(offset, 4)),
      beginOffsetHex: '+0x0028',
      selectOffsetHex: '+0x002d',
      clearDirtyMaskOffsetHex: '+0x0327',
      itemRearmDecisionOffsetsHex: {
        oldBitTest: '+0x0334',
        spawnMissingNoRearm: '+0x0342',
        sessionMissingRearm: '+0x034e',
        status2Rearm: '+0x0360',
        status5Rearm: '+0x0372',
      },
      clearPulseOffsetHex: '+0x0393',
      commitOffsetHex: '+0x039d',
      commitResultIgnored: true,
      returnOffsetHex: '+0x03a2',
      itemRearmPredicate:
        'old dirty bit 0x20 && player+4 spawn != null && (spawn+0xc session == null || session+0x184 in {2,5})',
      order: ['clear dirty mask', 'item rearm decision', 'commit (result ignored)', 'return 1'],
    },
    saveBothPlayers: {
      ...functionRecord(saveBoth),
      playerStepOrder: saveBothSteps,
      rollbackOffsetsHex: saveBothRollbacks.map((offset) => hex(offset, 4)),
      beginOffsetHex: '+0x0054',
      selectOffsetHex: '+0x0059',
      commitOffsetHex: '+0x02e8',
      clearMasksOffsetsHex: ['+0x02f0', '+0x02fd'],
      itemRearmDecisionOffsetsHex: {
        playerOneOldBitTest: '+0x030a',
        playerOneSpawnMissingRearm: '+0x0318',
        playerOneSessionMissingRearm: '+0x0324',
        playerOneStatus2Rearm: '+0x0336',
        playerOnePulseClear: '+0x0357',
        playerTwoOldBitTest: '+0x0364',
        playerTwoSpawnMissingRearm: '+0x0372',
        playerTwoSessionMissingRearm: '+0x037e',
        playerTwoStatus2Rearm: '+0x0390',
        playerTwoPulseClear: '+0x03af',
      },
      commitResultIgnored: true,
      returnOffsetHex: '+0x03b9',
      itemRearmPredicate:
        'old dirty bit 0x20 && (player+4 spawn == null || spawn+0xc session == null || session+0x184 == 2); status 5 clears pulse',
      order: ['commit (result ignored)', 'clear both dirty masks', 'per-player item rearm decision', 'return 1'],
    },
  };
}

function verifyCreateNewchar(functions, binaries) {
  const z = functions.zoned;
  const zonedElf = binaries.get('zoned');
  const createNewchar = z.create_newchar;

  requireFunctionStringReference(
    zonedElf,
    createNewchar,
    "select nativename from IChar where ServerID=%u and nativename='%s' and DeleteTime=0;",
    'create_newchar_nativename_select_ref',
  );
  requireFunctionStringReference(
    zonedElf,
    createNewchar,
    "select CharID from IChar where ServerID=%u and nativename='%s' and DeleteTime=0;",
    'create_newchar_charid_select_ref',
  );
  const charInsert = requireFunctionStringPrefixReference(
    zonedElf,
    createNewchar,
    'insert into IChar set ServerID=%u, UID=%lu,nativename=',
    'create_newchar_ichar_insert_ref',
  );
  const childInsert = requireFunctionStringReference(
    zonedElf,
    createNewchar,
    'insert into %s set ServerID=%u,CharID=%lu',
    'create_newchar_child_insert_ref',
  );

  assertCallOffsets(createNewchar, 'select_db_char', [0xe], 'create_newchar');
  assertCallOffsets(createNewchar, 'begin_transaction', [0x13], 'create_newchar');
  assertCallOffsets(
    createNewchar,
    'rollback_transaction',
    [0x638, 0x688, 0x6e6, 0x74a, 0x827],
    'create_newchar',
  );
  assertCallOffsets(createNewchar, 'commit_transaction', [0x844], 'create_newchar');
  assertCallOffsets(createNewchar, 'db_log', [0x857], 'create_newchar');

  const noRollbackEarlyExits = [
    {
      path: 'initial-nativename-select-query-error',
      returnSite: '+0x0075',
      jumpSite: '+0x007a',
    },
    {
      path: 'initial-nativename-select-store-result-null',
      returnSite: '+0x00c0',
      jumpSite: '+0x00c5',
    },
    {
      path: 'duplicate-nativename-row-present',
      returnSite: '+0x011a',
      jumpSite: '+0x011f',
    },
    {
      path: 'ichar-insert-query-error',
      returnSite: '+0x04e0',
      jumpSite: '+0x04e5',
    },
  ];
  for (const [index, exit] of noRollbackEarlyExits.entries()) {
    const offset = Number.parseInt(exit.returnSite.replace(/^\+0x/u, ''), 16);
    const jumpOffset = Number.parseInt(exit.jumpSite.replace(/^\+0x/u, ''), 16);
    assertBytesAt(
      createNewchar,
      offset,
      'b800000000',
      `create_newchar_early_zero_${index}`,
    );
    assert(
      `create_newchar_early_jump_${index}`,
      createNewchar.bytes[jumpOffset] === 0xe9,
      `jmp at ${exit.jumpSite}`,
    );
  }

  assertBytesAt(
    createNewchar,
    0x544,
    '83bde8f1ffff00',
    'create_newchar_first_result_null_check',
  );
  assertCallAtOffset(
    createNewchar,
    0x566,
    ['mysql_free_result'],
    'create_newchar_first_result_free',
  );
  assertBranchTarget(createNewchar, 0x56e, 0x5c1, 'create_newchar_nonnull_result_jump');
  assertBytesAt(
    createNewchar,
    0x5c1,
    '83bde8f1ffff00',
    'create_newchar_same_result_second_null_check',
  );
  assertCallAtOffset(
    createNewchar,
    0x5d3,
    ['mysql_free_result'],
    'create_newchar_second_result_free_same_path',
  );

  const childTables = readPointerArray(zonedElf, 0x081672e8, 4);
  const expectedChildTables = [
    'ICharEquipCarryBank',
    'ICharFaction',
    'ICharSkill',
    'ICharSpellBook',
  ];
  assert(
    'create_newchar_child_table_pointer_array',
    JSON.stringify(childTables.map((entry) => entry.value)) === JSON.stringify(expectedChildTables),
    childTables.map((entry) => entry.value).join(','),
  );
  assert(
    'create_newchar_references_child_table_array',
    createNewchar.bytes.includes(Buffer.from('e8721608', 'hex')),
    '0x081672e8 immediate',
  );
  assertBytesAt(
    createNewchar,
    0x849,
    '83ec0c6a106a036a016a03ff7508',
    'create_newchar_db_log_arguments_player_3_1_3_16',
  );
  assertBytesAt(
    createNewchar,
    0x85c,
    '83c420b801000000c9c3',
    'create_newchar_post_commit_audit_then_returns_one',
  );

  return {
    ...functionRecord(createNewchar),
    queryReferences: [
      "select nativename from IChar where ServerID=%u and nativename='%s' and DeleteTime=0;",
      "select CharID from IChar where ServerID=%u and nativename='%s' and DeleteTime=0;",
      charInsert[0].value,
      childInsert[0].value,
    ],
    beginOffsetHex: '+0x0013',
    rollbackOffsetsHex: [0x638, 0x688, 0x6e6, 0x74a, 0x827].map((offset) => hex(offset, 4)),
    commitOffsetHex: '+0x0844',
    postCommitDbLogOffsetHex: '+0x0857',
    postCommitDbLogArguments: {
      rawStackArguments: [3, 1, 3, 16],
      interpretation: 'ObjectType=3, Object=1, Action=3, Cause=16',
    },
    noRollbackEarlyExits,
    childTables,
    sameResultDoubleFree: {
      firstFreeOffsetHex: '+0x0566',
      secondFreeOffsetHex: '+0x05d3',
      sharedResultLocal: '[ebp-0x0e08]',
      path:
        'non-null store_result -> log -> first mysql_free_result -> jump +0x05c1 -> still non-null -> second mysql_free_result',
    },
    beginResultIgnored: true,
    commitResultIgnored: true,
  };
}

function verifyCorpseSave(functions, binaries) {
  const z = functions.zoned;
  const zonedElf = binaries.get('zoned');
  const wrapper = z.save_player_corpse;
  const basic = z.save_player_corpse_basic;
  const item = z.save_player_corpse_item;

  assertCallOffsets(wrapper, 'begin_transaction', [0x18], 'save_player_corpse');
  assertCallOffsets(wrapper, 'save_player_corpse_basic', [0x23], 'save_player_corpse');
  assertCallOffsets(
    wrapper,
    'rollback_transaction',
    [0x31, 0x54],
    'save_player_corpse',
  );
  assertCallOffsets(wrapper, 'save_player_corpse_item', [0x46], 'save_player_corpse');
  assertCallOffsets(wrapper, 'commit_transaction', [0x60], 'save_player_corpse');
  assertBytesAt(wrapper, 0x65, 'b801000000c9c3', 'save_player_corpse_commit_ignored_returns_one');

  requireFunctionStringReference(
    zonedElf,
    basic,
    'replace into PlayerCorpse set ServerID=%u, PlayerCorpseId=%lu, CharID=%lu, ZoneID=%u, model=%u, plat=%lu, gold=%lu, silver=%lu, copper=%lu',
    'save_player_corpse_basic_replace_ref',
  );
  assertCallOffsets(basic, 'mysql_query', [0x117], 'save_player_corpse_basic');
  assertCallOffsets(basic, 'mysql_store_result', [0x158], 'save_player_corpse_basic');
  assertCallOffsets(basic, 'mysql_num_fields', [0x178], 'save_player_corpse_basic');
  assertCallOffsets(basic, 'mysql_affected_rows', [0x1dc], 'save_player_corpse_basic');
  assertCallOffsets(basic, 'mysql_free_result', [0x227], 'save_player_corpse_basic');
  assertBranchTarget(basic, 0x121, 0x150, 'save_player_corpse_basic_query_success_branch');
  assertBytesAt(
    basic,
    0x144,
    'b800000000',
    'save_player_corpse_basic_query_error_returns_zero',
  );
  assertBytesAt(basic, 0x1c1, 'eb52', 'save_player_corpse_basic_unexpected_rows_continue');
  assertBytesAt(basic, 0x22f, 'b801000000c9c3', 'save_player_corpse_basic_other_paths_return_one');

  requireFunctionStringReference(
    zonedElf,
    item,
    'replace into PlayerCorpseEquipCarry set ServerID=%u, PlayerCorpseID=%lu',
    'save_player_corpse_item_equip_replace_ref',
  );
  requireFunctionStringReference(
    zonedElf,
    item,
    'delete from PlayerCorpseItem where ServerID=%u and PlayerCorpseID=%lu',
    'save_player_corpse_item_delete_ref',
  );
  const itemInsert = requireFunctionStringPrefixReference(
    zonedElf,
    item,
    'insert into PlayerCorpseItem set ServerID=%u, PlayerCorpseID=%lu',
    'save_player_corpse_item_insert_ref',
  );
  assertCallOffsets(
    item,
    'mysql_query',
    [0x1a7, 0x35f, 0x6b9],
    'save_player_corpse_item',
  );
  assertCallOffsets(
    item,
    'mysql_affected_rows',
    [0x27c, 0x78c],
    'save_player_corpse_item',
  );
  assertBytesAt(
    item,
    0xe,
    'c785f0deffff00000000',
    'save_player_corpse_item_result_flag_init_zero',
  );
  assertBytesAt(item, 0x2c2, '83f002', 'save_player_corpse_item_compare_affected_rows_two');
  assertBranchTarget(item, 0x2cd, 0x2e8, 'save_player_corpse_item_rows_two_sets_result');
  assertBytesAt(
    item,
    0x2e8,
    'c785f0deffff01000000',
    'save_player_corpse_item_rows_two_result_one',
  );
  assertBytesAt(item, 0x7d2, '83f001', 'save_player_corpse_item_compare_affected_rows_one');
  assertBranchTarget(item, 0x7dd, 0x7f8, 'save_player_corpse_item_rows_one_sets_result');
  assertBytesAt(
    item,
    0x7f8,
    'c785f0deffff01000000',
    'save_player_corpse_item_rows_one_result_one',
  );
  assertBytesAt(
    item,
    0x850,
    '8b85f0deffff89c0c9c3',
    'save_player_corpse_item_returns_result_flag',
  );

  return {
    wrapper: {
      ...functionRecord(wrapper),
      callOrder: [
        'begin_transaction',
        'save_player_corpse_basic',
        'rollback_transaction',
        'save_player_corpse_item',
        'rollback_transaction',
        'commit_transaction',
      ],
      callOffsetsHex: {
        begin: '+0x0018',
        basic: '+0x0023',
        basicRollback: '+0x0031',
        item: '+0x0046',
        itemRollback: '+0x0054',
        commit: '+0x0060',
      },
      beginResultIgnored: true,
      commitResultIgnored: true,
    },
    basic: {
      ...functionRecord(basic),
      queryErrorReturnsZero: { site: '+0x0117', returnSite: '+0x0144' },
      unexpectedResultRows:
        'non-null mysql_store_result logs and frees at +0x0227, then returns 1 at +0x022f',
      affectedRowsPathReturnsOne: true,
      returnOneSite: '+0x022f',
    },
    item: {
      ...functionRecord(item),
      queryReferences: [
        'replace into PlayerCorpseEquipCarry set ServerID=%u, PlayerCorpseID=%lu',
        'delete from PlayerCorpseItem where ServerID=%u and PlayerCorpseID=%lu',
        itemInsert[0].value,
      ],
      resultFlagLocal: '[ebp-0x210f]',
      resultFlagInitializedZeroAt: '+0x000e',
      expectedAffectedRows: [
        {
          query: 'replace into PlayerCorpseEquipCarry',
          expected: 2,
          compareOffset: '+0x02c2',
          setResultOneOffset: '+0x02e8',
        },
        {
          query: 'insert into PlayerCorpseItem',
          expected: 1,
          compareOffset: '+0x07d2',
          setResultOneOffset: '+0x07f8',
        },
      ],
      otherAffectedCountsLeaveResultZero: true,
      resultReturnOffset: '+0x0850',
    },
  };
}

function verifyICharLogCensus(functions, binaries) {
  const z = functions.zoned;
  const g = functions.gamed;
  const accountdElf = binaries.get('accountd');
  const zonedDbLog = z.db_log;
  const gamedDbLog = g.db_log;
  const sql =
    'insert into ICharLog set ServerID=%u,time=now(),ZoneID=%d,xPos=%f,yPos=%f,zPos=%f,CharID=%lu,ObjectType=%d,Object=%lu,Action=%d,Cause=%d';

  requireFunctionStringReference(
    binaries.get('zoned'),
    zonedDbLog,
    sql,
    'zoned_db_log_insert_template_ref',
  );
  requireFunctionStringReference(
    binaries.get('gamed'),
    gamedDbLog,
    sql,
    'gamed_db_log_insert_template_ref',
  );
  assertCallOffsets(
    zonedDbLog,
    'select_db_char',
    [0xe],
    'zoned_db_log',
  );
  assertCallOffsets(zonedDbLog, 'mysql_query', [0x86], 'zoned_db_log');
  assert(
    'zoned_db_log_no_store_or_affected_rows',
    callsTo(zonedDbLog, 'mysql_store_result').length === 0 &&
      callsTo(zonedDbLog, 'mysql_affected_rows').length === 0,
    'no store_result/affected_rows',
  );
  assertBytesAt(zonedDbLog, 0xb3, 'b801000000eb07', 'zoned_db_log_query_error_returns_one');
  assertBytesAt(zonedDbLog, 0xbc, 'b800000000c9c3', 'zoned_db_log_query_success_returns_zero');

  assertCallOffsets(gamedDbLog, 'select_db_char', [0x16], 'gamed_db_log');
  assertCallOffsets(gamedDbLog, 'mysql_query', [0x8d], 'gamed_db_log');
  assert(
    'gamed_db_log_no_store_or_affected_rows',
    callsTo(gamedDbLog, 'mysql_store_result').length === 0 &&
      callsTo(gamedDbLog, 'mysql_affected_rows').length === 0,
    'no store_result/affected_rows',
  );
  assertBytesAt(gamedDbLog, 0xba, 'b801000000eb08', 'gamed_db_log_query_error_returns_one');
  assertBytesAt(gamedDbLog, 0xc4, 'b800000000c9c3', 'gamed_db_log_query_success_returns_zero');

  const expectedSites = [
    {
      functionName: 'create_newchar',
      offset: 0x857,
      pattern: '83ec0c6a106a036a016a03ff7508',
      objectType: 3,
      object: '1',
      action: 3,
      cause: 16,
      tuple: '(3,1,3,16)',
    },
    {
      functionName: 'disconnect_existing_session',
      offset: 0x1d0,
      pattern: '83ec0c6a046a028b45f0ff70086a01ff75f0',
      objectType: 1,
      object: 'id',
      action: 2,
      cause: 4,
      tuple: '(1,id,2,4)',
    },
    {
      functionName: 'DoUpBuyItem',
      offset: 0x3f9,
      pattern: '83ec0c6a086a03ffb530fcffff6a02ff75ec',
      objectType: 2,
      object: 'item',
      action: 3,
      cause: 8,
      tuple: '(2,item,3,8)',
    },
    {
      functionName: 'DoUpDestroyHeld',
      offset: 0x102,
      pattern: '83ec0c6a0f6a048b45ccff70086a02ff75d4',
      objectType: 2,
      object: 'item',
      action: 4,
      cause: 15,
      tuple: '(2,item,4,15)',
    },
    {
      functionName: 'DoUpSellItem',
      offset: 0x2f9,
      pattern: '83ec0c6a096a04ffb530fcffff6a02ff75ec',
      objectType: 2,
      object: 'item',
      action: 4,
      cause: 9,
      tuple: '(2,item,4,9)',
    },
    {
      functionName: 'DoUpSummonSpawn',
      offset: 0x11e,
      pattern: '83ec0c6a046a038b450cff700c6a028b45fcff7014',
      objectType: 2,
      object: 'item',
      action: 3,
      cause: 4,
      tuple: '(2,item,3,4)',
    },
    {
      functionName: 'drop_helditem_announce',
      offset: 0x1b4,
      pattern: '83ec0c6a0b6a048b45f4ff70086a02ff75ec',
      objectType: 2,
      object: 'item',
      action: 4,
      cause: 11,
      tuple: '(2,item,4,11)',
    },
    {
      functionName: 'free_all_objects',
      offset: 0x16f,
      pattern: '83ec0c6a056a028b45c8ff70086a01ff75c8',
      objectType: 1,
      object: 'id',
      action: 2,
      cause: 5,
      tuple: '(1,id,2,5)',
    },
    {
      functionName: 'perform_on_zoning_state',
      offset: 0x310,
      pattern: '83ec0c6a016a018b45f4ff70086a01ff75f4',
      objectType: 1,
      object: 'id',
      action: 1,
      cause: 1,
      tuple: '(1,id,1,1)',
    },
    {
      functionName: 'PickItem_ground',
      offset: 0x4c4,
      pattern: '83ec0c6a0a6a038b45a8ff306a02ff75b0',
      objectType: 2,
      object: 'item',
      action: 3,
      cause: 10,
      tuple: '(2,item,3,10)',
    },
    {
      functionName: 'player_level_up',
      offset: 0x32a,
      pattern: '83ec0c6a106a038b45f0ff70706a03ff75f0',
      objectType: 3,
      object: '[player+0x70]',
      action: 3,
      cause: 16,
      tuple: '(3,[player+0x70],3,16)',
    },
    {
      functionName: 'process_buy_item_stall',
      offset: 0x30e,
      pattern: '83ec0c6a086a03ffb570ffffff6a02ff75f0',
      objectType: 2,
      object: 'item',
      action: 3,
      cause: 8,
      tuple: '(2,item,3,8)',
    },
    {
      functionName: 'process_buy_item_stall',
      offset: 0x328,
      pattern: '83ec0c6a096a04ffb570ffffff6a02ff75ec',
      objectType: 2,
      object: 'item',
      action: 4,
      cause: 9,
      tuple: '(2,item,4,9)',
    },
    {
      functionName: 'real_disconnect',
      offset: 0x1ab,
      pattern: '83ec0c6a036a028b45fcff70086a01ff75fc',
      objectType: 1,
      object: 'id',
      action: 2,
      cause: 3,
      tuple: '(1,id,2,3)',
    },
    {
      functionName: 'send_item_tempslot_with_recSlotInfo',
      offset: 0x182,
      pattern: '83ec0c6a076a038b45e4ff70086a02ff75dc',
      objectType: 2,
      object: 'item',
      action: 3,
      cause: 7,
      tuple: '(2,item,3,7)',
    },
    {
      functionName: 'send_item_tempslot_with_recSlotInfo',
      offset: 0x19c,
      pattern: '83ec0c6a076a048b45e4ff70086a02ff75e0',
      objectType: 2,
      object: 'item',
      action: 4,
      cause: 7,
      tuple: '(2,item,4,7)',
    },
  ];

  const actualSites = directCallSitesTo(binaries.get('zoned'), zonedDbLog.address);
  const actualKeys = actualSites.map(callSiteKey).sort();
  const expectedKeys = expectedSites
    .map((entry) => `${entry.functionName}@+0x${entry.offset.toString(16)}`)
    .sort();
  assert(
    'ichar_log_direct_site_count_16',
    actualSites.length === 16,
    String(actualSites.length),
  );
  assert(
    'ichar_log_direct_function_count_14',
    new Set(actualSites.map((entry) => entry.function)).size === 14,
    String(new Set(actualSites.map((entry) => entry.function)).size),
  );
  assert(
    'ichar_log_exact_site_keys',
    JSON.stringify(actualKeys) === JSON.stringify(expectedKeys),
    `${actualKeys.join(',')} | ${expectedKeys.join(',')}`,
  );

  const expectedSitesByKey = new Map(
    expectedSites.map((entry) => [
      `${entry.functionName}@+0x${entry.offset.toString(16)}`,
      entry,
    ]),
  );
  const siteDetails = [];
  for (const site of actualSites) {
    const expected = expectedSitesByKey.get(callSiteKey(site));
    const fn = z[site.function];
    assertPrecedingBytes(
      fn,
      site.offset,
      expected.pattern,
      `ichar_log_site_pattern_${site.function}_${site.offset.toString(16)}`,
    );
    assertBytesAt(
      fn,
      site.offset + 5,
      '83c420',
      `ichar_log_site_flags_clobbered_${site.function}_${site.offset.toString(16)}`,
    );
    const tailBytes = fn.bytes.subarray(site.offset + 5, site.offset + 10).toString('hex');
    siteDetails.push({
      function: site.function,
      offset: site.offset,
      offsetHex: hex(site.offset, 4),
      site: site.siteHex,
      tuple: expected.tuple,
      objectType: expected.objectType,
      object: expected.object,
      action: expected.action,
      cause: expected.cause,
      pushPattern: expected.pattern,
      postCallPrefixHex: tailBytes,
      immediateTailReturnOfDbLog: tailBytes === '83c420c9c3',
    });
  }

  const tailReturnKeys = siteDetails
    .filter((entry) => entry.immediateTailReturnOfDbLog)
    .map((entry) => `${entry.function}@+0x${entry.offset.toString(16)}`)
    .sort();
  const expectedTailReturnKeys = [
    'DoUpBuyItem@+0x3f9',
    'DoUpSellItem@+0x2f9',
    'DoUpSummonSpawn@+0x11e',
    'process_buy_item_stall@+0x328',
  ].sort();
  assert(
    'ichar_log_immediate_tail_return_sites',
    JSON.stringify(tailReturnKeys) === JSON.stringify(expectedTailReturnKeys),
    tailReturnKeys.join(','),
  );

  const gamedSites = directCallSitesTo(binaries.get('gamed'), gamedDbLog.address);
  assert('gamed_db_log_zero_direct_callers', gamedSites.length === 0, String(gamedSites.length));
  assert(
    'accountd_no_db_log_symbol',
    !accountdElf.symbolExists('db_log'),
    'no db_log symbol',
  );

  return {
    dbLogFunctions: {
      zoned: {
        ...functionRecord(zonedDbLog),
        returnContract: '0 on mysql_query success, 1 on mysql_query error',
        queryResultOrAffectedRowsChecked: false,
        transactionWrapped: false,
      },
      gamed: {
        ...functionRecord(gamedDbLog),
        returnContract: '0 on mysql_query success, 1 on mysql_query error',
        queryResultOrAffectedRowsChecked: false,
        transactionWrapped: false,
      },
      accountd: {
        symbolPresent: false,
      },
    },
    sqlTemplate: sql,
    writePointCensus: {
      zonedDirectSites: siteDetails.length,
      zonedDirectFunctions: new Set(siteDetails.map((entry) => entry.function)).size,
      gamedDirectSites: gamedSites.length,
      accountdDirectSites: 0,
      sites: siteDetails.sort(
        (left, right) =>
          left.function.localeCompare(right.function) || left.offset - right.offset,
      ),
      immediateTailReturnSites: tailReturnKeys,
      returnHandling:
        'All 16 call sites discard EAX flags via the post-call stack cleanup; four immediate tail-return wrappers propagate db_log EAX, while no call site tests, branches on, or handles the result.',
    },
  };
}

function verifyHackModuleBoundary(functions, binaries) {
  const z = functions.zoned;
  const zonedElf = binaries.get('zoned');
  const count = z.count_hackmodule_table;
  const read = z.read_hackmodule_table;
  const check = z.check_hackmoduel_in_table;
  const readZone = z.read_zone_data;

  const countQuery = 'select count(*) from HackModuleList';
  const readQuery = 'select ID,ModuleName from HackModuleList order by ID limit %d';
  const countError = 'count_hackmodule_table() %s';
  const readError = 'read_hackmodule_table() %s';
  const detectionLog = '[HACKDETECT] name = %s';
  const allocationError = 'SYSERR: hackmodule_table(). malloc fail';

  requireFunctionStringReference(
    zonedElf,
    count,
    countQuery,
    'count_hackmodule_query_reference',
  );
  requireFunctionStringReference(
    zonedElf,
    count,
    countError,
    'count_hackmodule_error_reference',
  );
  requireFunctionStringReference(
    zonedElf,
    read,
    readQuery,
    'read_hackmodule_query_reference',
  );
  requireFunctionStringReference(
    zonedElf,
    read,
    readError,
    'read_hackmodule_error_reference',
  );
  requireFunctionStringReference(
    zonedElf,
    check,
    detectionLog,
    'check_hackmodule_detection_log_reference',
  );
  requireFunctionStringReference(
    zonedElf,
    readZone,
    allocationError,
    'read_zone_data_hackmodule_allocation_error_reference',
  );

  assertCallOffsets(
    count,
    'mysql_query',
    [0x34],
    'count_hackmodule',
  );
  assertCallOffsets(
    count,
    'mysql_store_result',
    [0x78],
    'count_hackmodule',
  );
  assertCallOffsets(
    count,
    'mysql_fetch_row',
    [0x9a],
    'count_hackmodule',
  );
  assertCallOffsets(
    count,
    'mysql_free_result',
    [0xb3, 0xe4],
    'count_hackmodule',
  );
  assertCallOffsets(
    count,
    'atoi',
    [0xcc],
    'count_hackmodule',
  );
  assertBytesAt(
    count,
    0x65,
    'b800000000',
    'count_hackmodule_query_error_zero',
  );
  assertBytesAt(
    count,
    0x8b,
    'b800000000',
    'count_hackmodule_null_result_zero',
  );
  assertBytesAt(
    count,
    0xbb,
    'b800000000',
    'count_hackmodule_null_row_zero',
  );
  assert(
    'count_hackmodule_single_epilogue',
    findPatternOffsets(count, 'c9c3').length === 1 &&
      findPatternOffsets(count, 'c9c3')[0] === 0xf4,
    findPatternOffsets(count, 'c9c3').map((offset) => hex(offset, 4)).join(','),
  );

  assertCallOffsets(read, 'sprintf', [0x20], 'read_hackmodule');
  assertCallOffsets(read, 'mysql_query', [0x37], 'read_hackmodule');
  assertCallOffsets(read, 'mysql_store_result', [0x7c], 'read_hackmodule');
  assertCallOffsets(read, 'mysql_num_rows', [0xa2], 'read_hackmodule');
  assertCallOffsets(read, 'mysql_fetch_row', [0xfe], 'read_hackmodule');
  assertCallOffsets(read, 'atoi', [0x120], 'read_hackmodule');
  assertCallOffsets(read, 'memcpy', [0x164], 'read_hackmodule');
  assertCallOffsets(read, 'mysql_free_result', [0x1ba], 'read_hackmodule');
  assertCallOffsets(read, 'nwlog', [0x60, 0x19f], 'read_hackmodule');
  assertBytesAt(read, 0x68, 'b800000000', 'read_hackmodule_query_error_zero');
  assertBytesAt(read, 0x8f, 'b800000000', 'read_hackmodule_null_result_zero');
  assertBytesAt(
    read,
    0x131,
    'c1e00401d08d148500000000',
    'read_hackmodule_record_stride_17',
  );
  assertBytesAt(read, 0x146, '6a40', 'read_hackmodule_name_copy_bound_64');
  assertBytesAt(read, 0x160, '83c004', 'read_hackmodule_name_destination_plus_4');
  assert(
    'read_hackmodule_structure_size_68',
    read.bytes.includes(Buffer.from('c1e00401d08d148500000000', 'hex')),
    '17 * sizeof(uint32_t) = 0x44',
  );
  assert(
    'read_hackmodule_single_epilogue',
    findPatternOffsets(read, 'c9c3').length === 1 &&
      findPatternOffsets(read, 'c9c3')[0] === 0x1c7,
    findPatternOffsets(read, 'c9c3').map((offset) => hex(offset, 4)).join(','),
  );

  assertCallOffsets(check, 'memset', [0x26], 'check_hackmodule');
  assertCallOffsets(check, 'memcpy', [0x3e], 'check_hackmodule');
  assertCallOffsets(check, 'toupper', [0x6f], 'check_hackmodule');
  assertCallOffsets(check, 'strncmp', [0xcc], 'check_hackmodule');
  assertCallOffsets(check, 'nwlog', [0xeb], 'check_hackmodule');
  assertBytesAt(
    check,
    0x9b,
    '3b0518983e08',
    'check_hackmodule_count_global_compare',
  );
  assertBytesAt(
    check,
    0xf3,
    'b801000000eb0f',
    'check_hackmodule_match_returns_one',
  );
  assertBytesAt(
    check,
    0x104,
    'b800000000c9c3',
    'check_hackmodule_skip_or_miss_returns_zero',
  );

  const countCalls = callsTo(readZone, 'count_hackmodule_table');
  const readCalls = callsTo(readZone, 'read_hackmodule_table');
  assert(
    'read_zone_data_hackmodule_loader_call_counts',
    countCalls.length === 1 && readCalls.length === 1,
    `${countCalls.length}/${readCalls.length}`,
  );
  assertCallOffsets(
    readZone,
    'count_hackmodule_table',
    [0x16cb],
    'read_zone_data',
  );
  assertCallAtOffset(
    readZone,
    0x16e2,
    ['calloc'],
    'read_zone_data_module_table_calloc_site',
  );
  assertCallOffsets(
    readZone,
    'read_hackmodule_table',
    [0x1723],
    'read_zone_data',
  );
  assertCallAtOffset(
    readZone,
    0x170f,
    ['exit'],
    'read_zone_data_module_allocation_exit_site',
  );
  assertBytesAt(
    readZone,
    0x16d2,
    'a318983e08',
    'read_zone_data_stores_module_count_global',
  );
  assertBytesAt(
    readZone,
    0x16ec,
    'a3589a3e08',
    'read_zone_data_stores_module_table_global',
  );
  assertBytesAt(readZone, 0x16f6, '85c0', 'read_zone_data_allocation_null_test');
  assertBytesAt(readZone, 0x170d, '6a02', 'read_zone_data_allocation_exit_code_2');
  assertBytesAt(
    readZone,
    0x1728,
    '83c410c745f000000000',
    'read_zone_data_ignores_read_result_and_enters_log_loop',
  );

  return {
    functions: {
      count: {
        ...functionRecord(count),
        query: countQuery,
        errorFormat: countError,
        failureReturns: [0x65, 0x8b, 0xbb].map((offset) => ({
          offsetHex: hex(offset, 4),
          value: 0,
        })),
        result: 'atoi(row[0]) after one mysql_fetch_row; query/store/fetch errors return 0',
      },
      read: {
        ...functionRecord(read),
        query: readQuery,
        errorFormat: readError,
        rowCopy: {
          recordSizeDevice: 0x44,
          recordSizeExpression: '17 * 4 bytes',
          idFieldOffset: 0,
          nameFieldOffset: 4,
          nameCopyBound: 0x40,
          rowCountLocalOffsetHex: '+0x00ae',
          memcpyOffsetHex: '+0x0164',
          logFormat: detectionLog,
        },
        failureReturns: [0x68, 0x8f].map((offset) => ({
          offsetHex: hex(offset, 4),
          value: 0,
        })),
        result: 'returns mysql_num_rows low 32 bits after copying parser rows',
      },
      check: {
        ...functionRecord(check),
        inputBufferSize: 0x100,
        uppercaseNormalization: 'memcpy 0x100 bytes then toupper each byte',
        countGlobal: '0x083e9818',
        tableGlobal: '0x083e9a58',
        comparisonOffsetsHex: {
          countCompare: '+0x009b',
          strncmp: '+0x00cc',
          matchLog: '+0x00eb',
          returnOne: '+0x00f3',
          returnZero: '+0x0104',
        },
        result: 'returns 1 on first case-normalized name match and logs [HACKDETECT], otherwise 0',
      },
      readZoneDataLoader: {
        ...functionRecord(readZone),
        callOffsetsHex: {
          count: '+0x16cb',
          storeCount: '+0x16d2',
          calloc: '+0x16e2',
          storeTable: '+0x16ec',
          nullExit: '+0x170f',
          read: '+0x1723',
        },
        allocation: 'calloc(count, 0x44) into 0x083e9a58; NULL logs and calls exit(2)',
        readResultHandling:
          'read_hackmodule_table return is ignored; after +0x1723 only add esp and log-loop initialization follow',
      },
    },
    globals: {
      count: '0x083e9818',
      table: '0x083e9a58',
    },
    failOpenBoundary: {
      countOrReadFailure:
        'count_hackmodule_table and read_hackmodule_table return 0 on query/result/fetch errors; read_zone_data does not distinguish error from empty and ignores read_hackmodule_table return.',
      countZeroAllocation:
        'calloc(0, 0x44) is allocator-dependent: a non-NULL result leaves count=0 and an empty table, so check returns 0 (fail-open); a NULL result terminates the zoned process with exit(2).',
      allocationNondeterminism: true,
      detectionTrustBoundary:
        'check_hackmoduel_in_table only matches a supplied name against the self-reported HackModuleList snapshot and cannot prove module absence or process integrity.',
    },
  };
}

function verifyTransactionsEscapeCrypto(inputs, functions) {
  const zElf = inputs.binaries.get('zoned');
  const gElf = inputs.binaries.get('gamed');
  const aElf = inputs.binaries.get('accountd');
  const gssElf = inputs.binaries.get('game_start_stop');
  const z = functions.zoned;
  const g = functions.gamed;

  const transactionExpectations = [
    ['begin_transaction', 5],
    ['rollback_transaction', 46],
    ['commit_transaction', 5],
  ];
  const zonedTransactions = {};
  for (const [name, expectedCount] of transactionExpectations) {
    const fn = z[name];
    const sites = directCallSitesTo(zElf, fn.address);
    const textCount = countCallSitesInText(zElf, fn.address).length;
    assert(
      `zoned_${name}_direct_site_count_${expectedCount}`,
      sites.length === expectedCount,
      String(sites.length),
    );
    assert(
      `zoned_${name}_text_site_count_${expectedCount}`,
      textCount === expectedCount,
      String(textCount),
    );
    zonedTransactions[name] = {
      ...functionRecord(fn),
      directCallSiteCount: sites.length,
      textCallSiteCount: textCount,
      callers: directCallersByFunction(zElf, fn.address),
      sites: sites.map((site) => ({
        function: site.function,
        offset: site.offset,
        offsetHex: hex(site.offset, 4),
        site: site.siteHex,
      })),
    };
  }

  const gamedTransactions = {};
  for (const name of [
    'begin_transaction',
    'rollback_transaction',
    'commit_transaction',
  ]) {
    const fn = g[name];
    const sites = directCallSitesTo(gElf, fn.address);
    const textCount = countCallSitesInText(gElf, fn.address).length;
    const loadedRefs = findFourByteValueInSegments(gElf, fn.address, true);
    assert(
      `gamed_${name}_no_direct_callers`,
      sites.length === 0 && textCount === 0,
      `${sites.length}/${textCount}`,
    );
    assert(
      `gamed_${name}_no_loaded_pointer_refs`,
      loadedRefs.length === 0,
      String(loadedRefs.length),
    );
    gamedTransactions[name] = {
      ...functionRecord(fn),
      directCallSiteCount: sites.length,
      textCallSiteCount: textCount,
      loadedSegmentPointerRefCount: loadedRefs.length,
    };
  }

  const accountdTransactions = {};
  for (const name of [
    'begin_transaction',
    'rollback_transaction',
    'commit_transaction',
  ]) {
    const present = aElf.symbolExists(name);
    assert(`accountd_no_${name}_symbol`, !present, name);
    accountdTransactions[name] = { symbolPresent: present };
  }

  const primitiveRules = [
    ['lease', /\blease\b/i],
    ['fencing', /\bfencing\b/i],
    ['epoch', /\bepoch\b/i],
    ['idempotency', /\bidempoten\w*/i],
    ['journal', /\bjournal\b/i],
    [
      'persistence_token',
      /\b(?:persistence|save|lease|fencing|migration)[_-]?token\b/i,
    ],
    ['compare_and_swap', /\b(?:cas|compare[_-]?and[_-]?swap)\b/i],
  ];
  const canonicalElves = [
    ['zoned', zElf],
    ['gamed', gElf],
    ['accountd', aElf],
    ['game_start_stop', gssElf],
  ];
  const tokenCensus = {};
  for (const [processId, elf] of canonicalElves) {
    tokenCensus[processId] = {};
    for (const [ruleId, pattern] of primitiveRules) {
      const matches = tokenMatches(elf, pattern);
      assert(
        `${processId}_${ruleId}_primitive_tokens_absent`,
        matches.symbolCount === 0 && matches.stringCount === 0,
        `${matches.symbolCount}/${matches.stringCount}`,
      );
      tokenCensus[processId][ruleId] = matches;
    }
  }
  const bareTokenMatches = tokenMatches(zElf, /\btoken\b/i);
  assert(
    'zoned_bare_token_only_parser_debug_artifact',
    bareTokenMatches.symbolCount === 0 && bareTokenMatches.stringCount === 1,
    `${bareTokenMatches.symbolCount}/${bareTokenMatches.stringCount}`,
  );

  const escapeSpecs = [
    ['zoned', zElf, 0x08135aa8, 0x08135acc],
    ['gamed', gElf, 0x08078b18, 0x08078b3c],
    ['accountd', aElf, 0x080566e8, 0x0805670c],
  ];
  const escapeImports = [];
  for (const [processId, elf, escapeAddress, realEscapeAddress] of escapeSpecs) {
    for (const [functionName, expectedAddress, symbolName] of [
      ['mysql_escape_string', escapeAddress, 'mysql_escape_string'],
      [
        'mysql_real_escape_string',
        realEscapeAddress,
        'mysql_real_escape_string',
      ],
    ]) {
      const symbol = elf.symbolByName(symbolName);
      assert(
        `${processId}_${functionName}_address`,
        symbol.address === expectedAddress,
        `${hex(symbol.address)} != ${hex(expectedAddress)}`,
      );
      const directCallers = directCallSitesTo(elf, expectedAddress);
      const textCallers = countCallSitesInText(elf, expectedAddress);
      assert(
        `${processId}_${functionName}_zero_callers`,
        directCallers.length === 0 && textCallers.length === 0,
        `${directCallers.length}/${textCallers.length}`,
      );
      escapeImports.push({
        process: processId,
        function: functionName,
        address: hex(expectedAddress),
        size: symbol.size,
        directCallSiteCount: directCallers.length,
        textCallSiteCount: textCallers.length,
      });
    }
  }

  const accountdKdfPattern =
    /\b(?:md5|sha(?:1|224|256|384|512)?|crypt(?:_r)?|bcrypt|pw_encrypt)\b/i;
  const accountdApplicationKdfTokens = tokenMatches(aElf, accountdKdfPattern);
  assert(
    'accountd_application_kdf_tokens_absent',
    accountdApplicationKdfTokens.symbolCount === 0 &&
      accountdApplicationKdfTokens.stringCount === 0,
    `${accountdApplicationKdfTokens.symbolCount}/${accountdApplicationKdfTokens.stringCount}`,
  );
  const accountdPasswordNamedSymbols = aElf.allSymbols
    .map((symbol) => symbol.name)
    .filter((name) => /password/i.test(name))
    .sort();
  assert(
    'accountd_mysql_client_password_symbols_identified',
    JSON.stringify(accountdPasswordNamedSymbols) ===
      JSON.stringify([
        'get_salt_from_password',
        'hash_password',
        'make_password_from_salt',
        'make_scrambled_password',
      ]),
    accountdPasswordNamedSymbols.join(','),
  );

  const lifecycleRecords = inputs.lifecycleRecords;
  const broadScripts = lifecycleRecords.filter(
    (record) => record.broadCredentialLikeLineCount > 0,
  );
  const dbScripts = lifecycleRecords.filter(
    (record) => record.dbCredentialLikeLineCount > 0,
  );
  const portOnlyWrappers = lifecycleRecords.filter(
    (record) =>
      record.broadCredentialLikeLineCount > 0 &&
      record.dbCredentialLikeLineCount === 0,
  );
  const broadLineCount = broadScripts.reduce(
    (total, record) => total + record.broadCredentialLikeLineCount,
    0,
  );
  const dbLineCount = dbScripts.reduce(
    (total, record) => total + record.dbCredentialLikeLineCount,
    0,
  );
  assert(
    'lifecycle_broad_credential_scan_5_scripts_9_lines',
    broadScripts.length === 5 && broadLineCount === 9,
    `${broadScripts.length}/${broadLineCount}`,
  );
  assert(
    'lifecycle_db_credential_scan_3_scripts_5_lines',
    dbScripts.length === 3 && dbLineCount === 5,
    `${dbScripts.length}/${dbLineCount}`,
  );
  assert(
    'lifecycle_port_only_wrappers_are_not_db_credentials',
    portOnlyWrappers.length === 2 &&
      JSON.stringify(portOnlyWrappers.map((record) => record.id).sort()) ===
        JSON.stringify(['game_start_accountd', 'game_start_gamed']) &&
      portOnlyWrappers.every(
        (record) =>
          JSON.stringify(record.broadCredentialLikeLineNumbers) === '[1,2]',
      ),
    portOnlyWrappers
      .map((record) => `${record.id}:${record.broadCredentialLikeLineNumbers.join(',')}`)
      .join('|'),
  );

  return {
    transactions: {
      zoned: zonedTransactions,
      gamed: gamedTransactions,
      accountd: accountdTransactions,
    },
    leasePrimitiveTokenCensus: {
      classification: 'static symbol/string token search only; absence does not prove absence of indirect protocol behavior',
      rules: primitiveRules.map(([ruleId, pattern]) => ({
        id: ruleId,
        regex: pattern.source,
      })),
      processes: tokenCensus,
      bareTokenDiagnostic: {
        process: 'zoned',
        ...bareTokenMatches,
        interpretation:
          'single match is a debug-info local variable from the glob-pattern compiler, not a persistence lease/fencing token',
      },
    },
    escapeImports,
    accountdCredentialBoundary: {
      applicationKdfPattern: accountdKdfPattern.source,
      applicationKdfTokens: accountdApplicationKdfTokens,
      mysqlClientPasswordNamedSymbols: accountdPasswordNamedSymbols,
      interpretation:
        'The four password-named accountd symbols are libmysqlclient client-auth helpers; the canonical application has no MD5/SHA/crypt/bcrypt/pw_encrypt KDF token and no escape helper callers. This re-anchors E96 plaintext-log/plaintext-compare/raw-concatenation findings but does not claim runtime exploitability.',
    },
    lifecycleCredentialBoundary: {
      totalScripts: lifecycleRecords.length,
      broadCredentialLike: {
        scriptCount: broadScripts.length,
        lineCount: broadLineCount,
        scripts: broadScripts.map((record) => ({
          id: record.id,
          logicalPath: record.logicalPath,
          lineNumbers: record.broadCredentialLikeLineNumbers,
          contentRedacted: true,
        })),
      },
      explicitDatabaseCredentialLike: {
        scriptCount: dbScripts.length,
        lineCount: dbLineCount,
        scripts: dbScripts.map((record) => ({
          id: record.id,
          logicalPath: record.logicalPath,
          lineNumbers: record.dbCredentialLikeLineNumbers,
          contentRedacted: true,
        })),
      },
      portOnlyBroadMatches: portOnlyWrappers.map((record) => ({
        id: record.id,
        logicalPath: record.logicalPath,
        lineNumbers: record.broadCredentialLikeLineNumbers,
        reason: 'tiny launch wrappers match -p<port> only; not database credential-like lines',
      })),
      credentialValuesEmitted: false,
    },
  };
}

function verifyGameStartStop(inputs, functions) {
  const gssElf = inputs.binaries.get('game_start_stop');
  const g = functions.game_start_stop;
  const initDb = g.init_db;
  const doRead = g.do_read_serverdata_in_account;
  const doRun = g.do_run_script_with_serverdata;
  const doWrite = g.do_write_serverdata_in_account;
  const doDemon = g.do_demon_serverdata_in_account;
  const mainFn = g.main;

  const readQuery =
    'select CharDevServerID,stoparg1,stoparg2,auto+0 from ServerData where ServerID=%d';
  const stopCommand = './stop %d %d';
  const startCommand = './start %s %d %d';
  const startCommandWithArg = './start %s %d %d %s';
  const popenMode = 'w';
  const writeQuery =
    "update ServerData set realStatus='up', auto='auto-stay', stoparg1=0, stoparg2=0 where ServerID=%d";

  requireFunctionStringReference(
    gssElf,
    doRead,
    readQuery,
    'game_start_stop_read_query_reference',
  );
  requireFunctionStringReference(
    gssElf,
    doRun,
    stopCommand,
    'game_start_stop_stop_command_reference',
  );
  requireFunctionStringReference(
    gssElf,
    doRun,
    startCommand,
    'game_start_stop_start_command_reference',
  );
  requireFunctionStringReference(
    gssElf,
    doRun,
    startCommandWithArg,
    'game_start_stop_start_command_with_arg_reference',
  );
  requireFunctionStringReference(
    gssElf,
    doRun,
    popenMode,
    'game_start_stop_popen_mode_reference',
  );
  requireFunctionStringReference(
    gssElf,
    doWrite,
    writeQuery,
    'game_start_stop_write_query_reference',
  );

  assertCallOffsets(initDb, 'mysql_init', [0x0e], 'init_db');
  assertCallOffsets(initDb, 'mysql_real_connect', [0x3d], 'init_db');
  assertBytesAt(
    initDb,
    0x4b,
    'b800000000',
    'init_db_connect_failure_returns_zero',
  );
  assertBytesAt(
    initDb,
    0x54,
    'b801000000',
    'init_db_connect_success_returns_one',
  );

  assertCallOffsets(doRead, 'sprintf', [0x32], 'do_read_serverdata');
  assertCallOffsets(doRead, 'mysql_query', [0x49], 'do_read_serverdata');
  assertCallOffsets(doRead, 'mysql_store_result', [0x6c], 'do_read_serverdata');
  assertCallOffsets(doRead, 'mysql_num_rows', [0x99], 'do_read_serverdata');
  assertCallOffsets(doRead, 'mysql_fetch_row', [0xe5], 'do_read_serverdata');
  assertCallOffsets(
    doRead,
    'mysql_free_result',
    [0xca, 0x107, 0x199],
    'do_read_serverdata',
  );
  assertCallOffsets(
    doRead,
    'atoi',
    [0x127, 0x144, 0x162, 0x180],
    'do_read_serverdata',
  );
  assertBytesAt(doRead, 0x57, 'b800000000', 'do_read_query_error_zero');
  assertBytesAt(doRead, 0x85, 'b800000000', 'do_read_null_result_zero');
  assertBytesAt(doRead, 0xd2, 'b800000000', 'do_read_empty_result_zero');
  assertBytesAt(doRead, 0x10f, 'b800000000', 'do_read_null_row_zero');
  assertBytesAt(
    doRead,
    0x1a1,
    'b801000000c9c3',
    'do_read_success_returns_one',
  );

  assertCallOffsets(doRun, 'sprintf', [0x31, 0xa2, 0xcb], 'do_run_script');
  assertCallOffsets(doRun, 'popen', [0x48, 0xe2], 'do_run_script');
  assertCallOffsets(doRun, 'pclose', [0x5b, 0xf5], 'do_run_script');
  assertBytesAt(doRun, 0x13, '83780c02', 'do_run_auto_2_compare');
  assertBranchTarget(doRun, 0x17, 0x68, 'do_run_auto_2_else_branch');
  assertBytesAt(doRun, 0x6b, '83780c03', 'do_run_auto_3_compare');
  assertBranchTarget(doRun, 0x6f, 0xfd, 'do_run_non_auto_3_epilogue');
  assertBytesAt(
    doRun,
    0x75,
    '833d80b6060800',
    'do_run_optional_start_argument_global_test',
  );
  assertBytesAt(
    doRun,
    0x4d,
    '83c41089c08945f4',
    'do_run_auto_2_stores_popen_pointer_without_null_test',
  );
  assertBytesAt(
    doRun,
    0xe7,
    '83c41089c08945f4',
    'do_run_auto_3_stores_popen_pointer_without_null_test',
  );

  assertCallOffsets(doWrite, 'sprintf', [0x1e], 'do_write_serverdata');
  assertCallOffsets(doWrite, 'mysql_query', [0x35], 'do_write_serverdata');
  assertBytesAt(
    doWrite,
    0x3d,
    '89c085c0c9c3',
    'do_write_propagates_mysql_query_result',
  );

  assertCallOffsets(doDemon, 'init_db', [0x0d], 'do_demon');
  assertCallOffsets(doDemon, 'bzero', [0x25], 'do_demon');
  assertCallOffsets(
    doDemon,
    'do_read_serverdata_in_account',
    [0x34],
    'do_demon',
  );
  assertCallOffsets(
    doDemon,
    'do_run_script_with_serverdata',
    [0x54],
    'do_demon',
  );
  assertCallOffsets(
    doDemon,
    'do_write_serverdata_in_account',
    [0x5c],
    'do_demon',
  );
  assertCallOffsets(doDemon, 'mysql_close', [0x69], 'do_demon');
  assertBytesAt(doDemon, 0x14, '85c0', 'do_demon_init_db_result_test');
  assertBranchTarget(doDemon, 0x16, 0x1c, 'do_demon_init_db_success_branch');
  assertBranchTarget(doDemon, 0x18, 0x71, 'do_demon_init_db_failure_epilogue');
  assertBytesAt(doDemon, 0x41, '837df400', 'do_demon_read_result_test');
  assertBranchTarget(doDemon, 0x45, 0x5c, 'do_demon_read_failure_skips_run');
  assertBytesAt(doDemon, 0x47, '837de401', 'do_demon_auto_1_test');
  assertBranchTarget(doDemon, 0x4b, 0x5c, 'do_demon_auto_1_skips_run');
  assertBytesAt(
    doDemon,
    0x59,
    '83c410',
    'do_demon_run_to_write_no_result_branch',
  );
  assertBytesAt(
    doDemon,
    0x61,
    '83ec0c',
    'do_demon_write_result_ignored_before_close',
  );

  assertCallOffsets(mainFn, 'signal_setup', [0x238], 'game_start_stop_main');
  assertCallOffsets(
    mainFn,
    'do_demon_serverdata_in_account',
    [0x240],
    'game_start_stop_main',
  );
  assertCallOffsets(mainFn, 'sleep', [0x24a], 'game_start_stop_main');
  assertBytesAt(mainFn, 0x248, '6a78', 'game_start_stop_main_sleep_120');
  assertBranchTarget(mainFn, 0x252, 0x240, 'game_start_stop_main_poll_loop');

  const controlGuardTokens = tokenMatches(
    gssElf,
    /\b(?:health|readiness|probe|retry|backoff|lease|epoch|fencing|journal)\b/i,
  );
  assert(
    'game_start_stop_no_health_or_lease_tokens',
    controlGuardTokens.symbolCount === 0 && controlGuardTokens.stringCount === 0,
    `${controlGuardTokens.symbolCount}/${controlGuardTokens.stringCount}`,
  );

  return {
    queryStrings: {
      read: readQuery,
      stop: stopCommand,
      start: startCommand,
      startWithOptionalArgument: startCommandWithArg,
      popenMode,
      write: writeQuery,
    },
    functions: {
      initDb: {
        ...functionRecord(initDb),
        result: '1 when mysql_real_connect is non-NULL, otherwise 0',
      },
      doRead: {
        ...functionRecord(doRead),
        fieldMapping: [
          { outputOffset: 0, column: 'CharDevServerID' },
          { outputOffset: 4, column: 'stoparg1' },
          { outputOffset: 8, column: 'stoparg2' },
          { outputOffset: 12, column: 'auto+0' },
        ],
        failureResults:
          'query error, NULL store_result, zero rows, or NULL fetch_row return 0',
        successResult: '1 after four atoi conversions and mysql_free_result',
      },
      doRun: {
        ...functionRecord(doRun),
        branching: {
          auto2: 'formats ./stop %d %d, popen(...,"w"), passes pointer to pclose',
          auto3: 'formats ./start %s %d %d[ optional global arg], popen(...,"w"), passes pointer to pclose',
          other: 'no command',
        },
        commandMode: popenMode,
        popenResultsChecked: false,
        pcloseResultsChecked: false,
      },
      doWrite: {
        ...functionRecord(doWrite),
        callers: 'called unconditionally after read=0/auto=1 or after run; return value ignored by do_demon',
        mysqlQueryResultPropagated: true,
      },
      doDemon: {
        ...functionRecord(doDemon),
        order: [
          'init_db',
          'bzero(ServerDataRecord, 0x10)',
          'do_read_serverdata_in_account',
          'if init_db ok and read ok and auto != 1: do_run_script_with_serverdata',
          'do_write_serverdata_in_account (result ignored)',
          'mysql_close',
        ],
        initDbFailure:
          'jumps to epilogue before read/run/write/mysql_close',
        readFailureOrAuto1:
          'skips do_run_script_with_serverdata but still executes do_write_serverdata_in_account and mysql_close',
        writeAlwaysAfterInit:
          'write executes for read failure, auto=1, auto=2, auto=3, and other auto values; its mysql_query result is ignored',
      },
      main: {
        ...functionRecord(mainFn),
        pollIntervalSeconds: 120,
        loop:
          'signal_setup, do_demon_serverdata_in_account, sleep(120), branch back to do_demon',
        productionDaemonLoop: true,
      },
    },
    readinessBoundary: {
      healthOrReadinessGatePresent: false,
      commandResultChecked: false,
      writeResultCheckedByCaller: false,
      controlGuardTokens,
      interpretation:
        'GameStartStop is an un-gated polling command bridge, not a verified lease/health/readiness controller.',
    },
  };
}

function manifestFor(relativePath, value) {
  const text = Buffer.isBuffer(value) ? value.toString('utf8') : value;
  return {
    path: relativePath,
    bytes: byteLength(text),
    lines: lineCount(text),
    sha256: sha256(text),
  };
}

function buildSyntheticFixtures() {
  const fixtures = [
    {
      id: 'E108-FX01',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'delete_char corpse helper rollback reachability',
      input: { corpseHelperReturn: 0, helperHasZeroReturn: false },
      observedStatic: {
        deleteCharResultTest: '+0x0574',
        rollbackSite: '+0x0578',
        rollbackReachableWhenHelperReturnsOne: false,
      },
      targetContract: {
        structuredHelperFailureRequired: true,
        rollbackRequiredOnFailure: true,
        returnValueOnFailure: 0,
      },
    },
    {
      id: 'E108-FX02',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'delete_char early query failure rollback',
      input: { initialDeleteQuery: 'synthetic-failure' },
      observedStatic: {
        returnSite: '+0x007d',
        skippedRollbackJump: '+0x0082',
        returnValue: 0,
      },
      targetContract: { rollbackCalled: true, returnValue: 0 },
    },
    {
      id: 'E108-FX03',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'persistent commit failure must not clear dirty state',
      input: { commitResult: false },
      observedStatic: {
        savePlayerClearsDirtyBeforeCommit: true,
        savePlayerReturnsOneOnCommitFailure: true,
      },
      targetContract: { retainsDirtyMask: true, returnsFailure: true },
    },
    {
      id: 'E108-FX04',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'item rearm and pulse-clear matrix',
      cases: [
        {
          api: 'save_player',
          oldDirtyBit20: true,
          spawnPresent: true,
          sessionNull: false,
          sessionState: 2,
          expectedRearm: true,
        },
        {
          api: 'save_player',
          oldDirtyBit20: true,
          spawnPresent: true,
          sessionNull: false,
          sessionState: 5,
          expectedRearm: true,
        },
        {
          api: 'save_player',
          oldDirtyBit20: true,
          spawnPresent: false,
          expectedRearm: false,
          expectedPulseClear: true,
        },
        {
          api: 'save_both_players',
          oldDirtyBit20: true,
          spawnPresent: true,
          sessionNull: false,
          sessionState: 2,
          expectedRearm: true,
        },
        {
          api: 'save_both_players',
          oldDirtyBit20: true,
          spawnPresent: true,
          sessionNull: false,
          sessionState: 5,
          expectedRearm: false,
          expectedPulseClear: true,
        },
      ],
    },
    {
      id: 'E108-FX05',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'create_newchar atomic rollback and single free',
      input: {
        failurePoint: 'one-of-four-documented-early-exits',
        resultLocalStillNonNull: true,
      },
      observedStatic: {
        earlyExitRollbackSites: [],
        sameResultFreeSites: ['+0x0566', '+0x05d3'],
      },
      targetContract: {
        rollbackCount: 1,
        freeCount: 1,
        childInsertTables: 4,
        postCommitAuditOutcomeExplicit: true,
      },
    },
    {
      id: 'E108-FX06',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'corpse item save affected-row semantics',
      input: { affectedRows: [2, 1, 0] },
      observedStatic: {
        resultFlag: [1, 1, 0],
        wrapperCommitResultIgnored: true,
        wrapperReturns: 1,
      },
      targetContract: {
        wrapperCommitFailureReturnsFailure: true,
        affectedRowsExplicitlyClassified: true,
      },
    },
    {
      id: 'E108-FX07',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'ICharLog direct-site census',
      input: { canonicalProcess: 'zoned' },
      observedStatic: {
        directSites: 16,
        directFunctions: 14,
        gamedDirectSites: 0,
        accountdHasDbLogSymbol: false,
        immediateTailReturnSites: 4,
        resultHandlingSites: 0,
      },
      targetContract: {
        auditFailurePolicyExplicit: true,
        structuredAuditSeparateFromICharLog: true,
      },
    },
    {
      id: 'E108-FX08',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'HackModuleList failure-domain matrix',
      cases: [
        {
          input: 'count-query-error',
          observedCount: 0,
          observedReadInvoked: true,
          originalResult: 'allocator-dependent fail-open',
          targetResult: 'startup-fail-closed',
        },
        {
          input: 'count-zero-nonnull-allocation',
          observedCount: 0,
          observedCheckResult: 0,
          originalResult: 'fail-open',
          targetResult: 'startup-fail-closed-or-explicit-empty-policy',
        },
        {
          input: 'count-zero-null-allocation',
          observedAction: 'exit(2)',
          originalResult: 'process-terminates',
          targetResult: 'startup-fail-closed-with-structured-error',
        },
      ],
    },
    {
      id: 'E108-FX09',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'target cross-zone lease/fencing/idempotency matrix',
      cases: [
        { ownerEpoch: 4, token: 8, leaseExpired: false, retryKeySeen: false, expected: 'commit' },
        { ownerEpoch: 4, token: 7, leaseExpired: false, retryKeySeen: false, expected: 'reject-stale-token' },
        { ownerEpoch: 4, token: 8, leaseExpired: true, retryKeySeen: false, expected: 'reject-expired-lease' },
        { ownerEpoch: 4, token: 8, leaseExpired: false, retryKeySeen: true, expected: 'idempotent-replay' },
      ],
      targetContract: {
        durableStateMachine: true,
        requiredFields: [
          'migration_id',
          'account_uid',
          'char_id',
          'source_zone',
          'target_zone',
          'owner_epoch',
          'lease_expires_at',
          'fencing_token',
          'state',
          'idempotency_key',
          'committed_position',
        ],
      },
    },
    {
      id: 'E108-FX10',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'target GM authorization and immutable audit',
      cases: [
        { ingressAuth: false, rbacAllowed: true, replay: false, expected: 'deny-before-handler' },
        { ingressAuth: true, rbacAllowed: false, replay: false, expected: 'deny-rbac' },
        { ingressAuth: true, rbacAllowed: true, replay: false, expected: 'allow-and-audit' },
        { ingressAuth: true, rbacAllowed: true, replay: true, expected: 'reject-replay' },
      ],
      targetContract: {
        auditFields: ['actor', 'requestId', 'source', 'target', 'before', 'after', 'outcome', 'integrity'],
      },
    },
    {
      id: 'E108-FX11',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'redacted lifecycle credential classification',
      input: {
        broadCredentialLikeScripts: 5,
        broadCredentialLikeLines: 9,
        explicitDatabaseCredentialScripts: 3,
        explicitDatabaseCredentialLines: 5,
        portOnlyWrappers: 2,
      },
      targetContract: {
        valuesEmitted: false,
        inlineDatabaseCredentialCount: 0,
        protectedSecretInjection: true,
        rotationRecorded: true,
      },
    },
    {
      id: 'E108-FX12',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'GameStartStop auto-state and readiness behavior',
      cases: [
        { initDb: false, read: 0, auto: 0, expectedObserved: ['no-write', 'no-close'] },
        { initDb: true, read: 0, auto: 0, expectedObserved: ['no-run', 'write', 'close'] },
        { initDb: true, read: 1, auto: 1, expectedObserved: ['no-run', 'write', 'close'] },
        { initDb: true, read: 1, auto: 2, expectedObserved: ['stop-popen', 'write', 'close'] },
        { initDb: true, read: 1, auto: 3, expectedObserved: ['start-popen', 'write', 'close'] },
      ],
      targetContract: {
        commandExitStatusChecked: true,
        mysqlResultChecked: true,
        healthOrReadinessGate: true,
        fixedSleepReplacedOrBounded: true,
      },
    },
    {
      id: 'E108-FX13',
      syntheticOnly: true,
      executedAgainstOriginal: false,
      topic: 'transaction, escape and password KDF static boundary',
      input: {
        canonicalElves: 4,
        escapeExportCallers: 0,
        applicationKdfTokens: 0,
      },
      observedStatic: {
        zonedTransactionCounts: { begin: 5, rollback: 46, commit: 5 },
        gamedTransactionWrapperRefs: 0,
        accountdTransactionWrappers: 0,
        persistencePrimitiveTokens: 0,
      },
      targetContract: {
        parameterizedSqlOnly: true,
        recognizedPasswordKdf: true,
        plaintextCredentialLogging: false,
      },
    },
  ];
  return {
    syntheticOnly: true,
    fixtureCount: fixtures.length,
    executionMode: 'declarative-static-not-executed-against-original',
    fixtures,
  };
}

function buildFindings() {
  return [
    {
      id: 'E108-F01',
      grade: 'A',
      routes: ['RR-15-U03', 'RR-15-U04'],
      statement:
        'zoned delete_char_corpses (0x0804fb90, 691 B) has one leave/ret at +0x02b1 and no zero-return path; all query/store/fetch/delete branches converge on mov eax,1 at +0x02ac. Therefore delete_char +0x0578 rollback is statically unreachable although +0x0574 tests EAX.',
      relatedResidualIds: ['E108-R01', 'E108-R08'],
    },
    {
      id: 'E108-F02',
      grade: 'A',
      routes: ['RR-15-U03', 'RR-15-U04'],
      statement:
        'delete_char (0x0805045c, 1424 B) begins at +0x0013, has seven rollback sites, calls delete_char_corpses at +0x056a and commit_transaction at +0x0584, then returns 1 at +0x0589 while ignoring begin/commit results. Initial delete query error returns 0 at +0x007d and jumps to +0x0087 without rollback; corpse select query/null-result errors continue; the 11-table child array is 0x08167320.',
      relatedResidualIds: ['E108-R01', 'E108-R08'],
    },
    {
      id: 'E108-F03',
      grade: 'A',
      routes: ['RR-15-U03'],
      statement:
        'save_player (0x0807d710, 937 B) executes 14 exact save steps with rollback/return-0 on failure, but clears dirty mask +0xf3b8 at +0x0327 before item-rearm/commit +0x039d; commit result is ignored and +0x03a2 returns 1. Item dirty bit 0x20 rearms for old bit+spawn present and session missing or status 2/5; otherwise +0xf3bc pulse is cleared.',
      relatedResidualIds: ['E108-R01', 'E108-R07'],
    },
    {
      id: 'E108-F04',
      grade: 'A',
      routes: ['RR-15-U03', 'RR-15-U04'],
      statement:
        'save_both_players (0x0807dabc, 960 B) executes 18 save steps, commits at +0x02e8, then clears both dirty masks at +0x02f0/+0x02fd before return 1 at +0x03b9; commit result is ignored. Per-player item rearm checks old bit 0x20 with missing spawn/session or status 2; status 5 explicitly clears the pulse and does not rearm.',
      relatedResidualIds: ['E108-R01'],
    },
    {
      id: 'E108-F05',
      grade: 'A',
      routes: ['RR-15-U03', 'RR-15-U04'],
      statement:
        'create_newchar (0x0804ebb0, 2150 B) has four zero-return early exits at +0x0075/+0x00c0/+0x011a/+0x04e0 with no explicit rollback, two mysql_free_result calls on the same result local at +0x0566/+0x05d3, four child tables at 0x081672e8, ignored begin/commit results, and a post-commit db_log(3,1,3,16) at +0x0857 before returning 1.',
      relatedResidualIds: ['E108-R01', 'E108-R08'],
    },
    {
      id: 'E108-F06',
      grade: 'A',
      routes: ['RR-15-U03', 'RR-15-U04'],
      statement:
        'save_player_corpse wrapper begins at +0x0018, rolls back basic/item failures, ignores commit at +0x0060 and returns 1 at +0x0065. save_player_corpse_basic returns 0 only on query error and 1 on other paths; item save initializes its result flag to 0 at +0x000e, sets 1 only for affected-rows=2 at +0x02e8 and affected-rows=1 at +0x07f8, and returns that flag at +0x0850.',
      relatedResidualIds: ['E108-R01', 'E108-R08'],
    },
    {
      id: 'E108-F07',
      grade: 'A',
      routes: ['RR-15-U03', 'RR-15-U04'],
      statement:
        'ICharLog has 16 direct zoned call sites across 14 functions, zero direct gamed call sites, and no db_log symbol in canonical accountd. Four sites immediately tail-return db_log EAX after stack cleanup (DoUpBuyItem +0x03f9, DoUpSellItem +0x02f9, DoUpSummonSpawn +0x011e, process_buy_item_stall +0x0328); no site tests, branches on, or handles the result.',
      relatedResidualIds: ['E108-R06'],
    },
    {
      id: 'E108-F08',
      grade: 'A/B',
      routes: ['RR-15-U06'],
      statement:
        'HackModule count/read helpers return 0 on query/store/fetch errors; read_zone_data stores count 0x083e9818 and calloc(count,0x44) table 0x083e9a58, exits(2) only on NULL allocation, and ignores read_hackmodule_table return at +0x1723. calloc(0,0x44) is allocator-dependent: non-NULL yields count=0 empty table and check_hackmoduel_in_table returns 0 (fail-open), while NULL terminates. check uppercases a 256-byte name, compares case-normalized rows, logs only on hit, and cannot prove a clean client.',
      relatedResidualIds: ['E108-R04'],
    },
    {
      id: 'E108-F09',
      grade: 'A',
      routes: ['RR-15-U06'],
      statement:
        'E85 registry identity matches eight GM/report ops (gamed 0xa061/0xa092/0xa07b/0xa084/0xa08e; zoned 0x8342/0x837a/0xa08f), each with zero loaded-segment pointer refs. Gamed DoUpGMCmd/97/Number call find_char_in_zone once and contain no player+0x96 literal; zoned DoUpGMMode contains two player+0x96 gates.',
      relatedResidualIds: ['E108-R03'],
    },
    {
      id: 'E108-F10',
      grade: 'A',
      routes: ['RR-15-U04', 'RR-15-U07'],
      statement:
        'Canonical zoned .text has 5 begin_transaction, 46 rollback_transaction and 5 commit_transaction direct calls. Gamed defines wrappers at 0x0805f7b8/0x0805f814/0x0805f880 but has 0 direct callers, 0 text call sites and 0 loaded pointer refs; canonical accountd has none. Wrapper result flags do not make callers enforce rollback/commit outcomes.',
      relatedResidualIds: ['E108-R01', 'E108-R02'],
    },
    {
      id: 'E108-F11',
      grade: 'A',
      routes: ['RR-15-U04', 'RR-15-U06'],
      statement:
        'All four canonical binaries contain zero lease/fencing/epoch/idempotency/journal/persistence-token/compare-and-swap tokens (one bare token only in a zoned glob-pattern debug local). mysql_escape_string and mysql_real_escape_string exports have zero callers across zoned/gamed/accountd. Canonical accountd has no MD5/SHA/crypt/bcrypt/pw_encrypt application KDF token; four password-named symbols belong to libmysqlclient client authentication and are not application password hashing.',
      relatedResidualIds: ['E108-R02', 'E108-R07'],
    },
    {
      id: 'E108-F12',
      grade: 'A',
      routes: ['RR-15-U06', 'RR-15-U07'],
      statement:
        'Across 22 lifecycle scripts, 5 scripts/9 lines match the broad credential-like scan, while the explicit database-credential subset is 3 scripts/5 lines; two tiny wrappers match only -p<port> (game_start_gamed/game_start_accountd lines 1-2) and are not DB credentials. No script has set -e, $?, backup/restore/rollback/health/readiness, and nested fixed-sleep floors are start=21s, stop=555s, stop_start=576s; values are never emitted.',
      relatedResidualIds: ['E108-R05', 'E108-R07'],
    },
    {
      id: 'E108-F13',
      grade: 'A',
      routes: ['RR-15-U07', 'RR-15-U04'],
      statement:
        'GameStartStop do_demon checks init_db, reads four ServerData fields, skips run when read fails or auto=1, always writes realStatus=up/auto=auto-stay/stoparg1=0/stoparg2=0 after init succeeds, then closes. do_write propagates mysql_query EAX but do_demon ignores it; do_run popen/pclose pointers/results are unchecked; main loops every 120s; no health/readiness/lease tokens exist.',
      relatedResidualIds: ['E108-R05'],
    },
  ];
}

function buildCorrections() {
  return [
    {
      id: 'E108-C01',
      corrects: ['RR15-E96-03'],
      route: 'RR-15-U03',
      correction:
        'save_both_players does more than "only status 2 rearm": status 5 explicitly clears the pulse at both per-player tails (+0x0357/+0x03af), while status 2 sets item dirty bit 0x20 (+0x0348/+0x03a0). Keep save_player statuses {2,5} distinct from save_both status-5 pulse-clear semantics.',
      evidence: ['E108-F03', 'E108-F04'],
    },
    {
      id: 'E108-C02',
      corrects: ['E93 GameStartStop write-result wording', 'RR15-E96-11'],
      route: 'RR-15-U07',
      correction:
        'GameStartStop write helper does propagate mysql_query EAX (+0x003f), but do_demon ignores the return and proceeds to mysql_close; init_db failure skips write/close, while read failure or auto=1 skips run but still writes. The durable conclusion remains no checked readiness/health gate.',
      evidence: ['E108-F13'],
    },
    {
      id: 'E108-C03',
      corrects: ['E93 credential-script count interpretation', 'RR15-E96-11'],
      route: 'RR-15-U06',
      correction:
        'Broad lifecycle credential-like scanning yields 5 scripts/9 lines, but two of those scripts are tiny -p<port> launch wrappers. Explicit database-credential-like lines are 3 scripts/5 lines; reports must distinguish the two counts and continue emitting no values.',
      evidence: ['E108-F12'],
    },
    {
      id: 'E108-C04',
      corrects: ['RR15-E96-05/06 transaction failure-domain coverage'],
      route: 'RR-15-U04',
      correction:
        'The 5/46/5 zoned transaction count does not imply every failure rolls back: delete_char +0x0578 rollback depends on a helper that cannot return 0, initial delete query error skips rollback, and save_player_corpse ignores commit and returns 1. The rollback call census and reachable failure semantics must be reported separately.',
      evidence: ['E108-F01', 'E108-F02', 'E108-F06', 'E108-F10'],
    },
    {
      id: 'E108-C05',
      corrects: ['RR15-E96-R5 ICharLog enumeration boundary'],
      route: 'RR-15-U06',
      correction:
        'The direct ICharLog write census is now closed at 16 zoned sites/14 functions, gamed 0, accountd no symbol; four wrappers propagate EAX by immediate tail return, yet no call site branches on it. This closes the direct-site enumeration gap but not business taxonomy, retention, or structured GM audit.',
      evidence: ['E108-F07'],
    },
  ];
}

function buildResiduals() {
  return [
    {
      id: 'E108-R01',
      grade: 'C/D',
      title: 'Isolated database failure injection for persistence transactions',
      routes: ['RR-15-U03', 'RR-15-U04'],
      boundary:
        'No MySQL connection, schema mutation, lock-wait test, connection drop, commit/rollback failure injection, or crash-point replay was performed. Reachability, atomicity and state drift are derived from static control flow only.',
      closeCondition:
        'On an isolated clone, fail each query/begin/commit point in save_player, save_both_players, create_newchar, delete_char and corpse save, verify exact rows, dirty bits, returned flags and recovery state.',
    },
    {
      id: 'E108-R02',
      grade: 'C/D',
      title: 'Cross-zone durable ownership, fencing and recovery semantics',
      routes: ['RR-15-U04', 'RR-15-U07'],
      boundary:
        'No lease/fencing/epoch/idempotency/journal implementation token was found in the canonical binaries; GameStartStop and the E93 synthetic lease matrix are not a running durable lease service. No online cross-zone handoff or crash takeover was exercised.',
      closeCondition:
        'Run a two-owner churn test against the target migration state machine with stale tokens, expired leases, duplicate requests, process kill and restart, then verify committed position and single active owner.',
    },
    {
      id: 'E108-R03',
      grade: 'C/D',
      title: 'Upstream GM authorization, replay and audit enforcement',
      routes: ['RR-15-U06'],
      boundary:
        'Zero loaded pointer refs and handler-local checks are static facts; mux/netd/session-layer filtering, operator authentication, replay handling and tamper resistance were not observed end to end.',
      closeCondition:
        'Exercise accountd→gamed→zoned GM flows in isolation with authorized and unauthorized sessions, replay, forged fields, audit write failure and tamper checks.',
    },
    {
      id: 'E108-R04',
      grade: 'C/D',
      title: 'HackModule failure injection and independent anti-cheat telemetry',
      routes: ['RR-15-U06'],
      boundary:
        'calloc(0,0x44), SQL errors and fetch-null branches are statically identified, but allocator behavior, module-list update semantics, real client reports and bypass/false-positive rates were not executed.',
      closeCondition:
        'Inject DB error, zero-row, allocation failure and malformed row cases in isolation; collect allowed and synthetic unsafe client reports through the wire chain and measure enforcement and error rates.',
    },
    {
      id: 'E108-R05',
      grade: 'C/D',
      title: 'GameStartStop runtime, readiness and recovery drill',
      routes: ['RR-15-U07'],
      boundary:
        'The 120s loop, fixed sleep floors, popen/pclose and SQL update paths are static. No lifecycle script was executed against production, no health/readiness probe exists, and actual restore/PITR/soak/rollback-drill evidence remains absent.',
      closeCondition:
        'In an isolated staging clone, run supervised start/stop/failure injection with command exit capture, MySQL result checks, bounded drain and readiness probes; execute measured recovery/restore and rollback drills.',
    },
    {
      id: 'E108-R06',
      grade: 'B/C',
      title: 'ICharLog business taxonomy, retention and audit separation',
      routes: ['RR-15-U06'],
      boundary:
        'Direct site offsets/tuples are enumerated, but business enum names, write failure policy, access control, retention and whether any external pipeline consumes ICharLog were not dynamically established. It remains a character-action log, not structured GM audit.',
      closeCondition:
        'Map every tuple to domain events, inspect schema/retention/permissions and inject db_log failures; then compare with target immutable GM audit requirements.',
    },
    {
      id: 'E108-R07',
      grade: 'C',
      title: 'Plaintext credential surface and secret-rotation closure',
      routes: ['RR-15-U06'],
      boundary:
        'E108 confirms 3 lifecycle scripts with explicit DB credential-like lines and reanchors E96 plaintext-log/raw-SQL/KDF gaps, but does not emit values, inspect live secret stores, rotate credentials or execute a deployment-secret attack.',
      closeCondition:
        'Remove inline scripts, rotate exposed database credentials, verify protected secret injection/redaction, migrate password verification to a recognized KDF and confirm parameterized SQL on an isolated deployment.',
    },
    {
      id: 'E108-R08',
      grade: 'C/D',
      title: 'Memory-safety and SQL row-semantics dynamic confirmation',
      routes: ['RR-15-U03', 'RR-15-U04'],
      boundary:
        'The create_newchar same-result double-free path and affected-row branches of corpse save are exact static code facts, but no sanitizer, allocator fault or real MySQL row-count/trigger/constraint scenario was executed.',
      closeCondition:
        'Run isolated sanitizer and allocator-failure tests for create_newchar, plus controlled affected-row cases (0/1/2 and unexpected) for corpse saves against a cloned schema.',
    },
  ];
}

function buildStatusProposals() {
  return [
    {
      routeId: 'RR-15-U03',
      current: 'B-partial',
      proposed: 'B-partial',
      action: 'hold',
      rationale:
        'E108 deepens save/delete/create/corpse failure-domain closure and corrects rearm semantics, but dynamic transaction, memory-safety and commit-failure tests remain open; do not promote to A-closed.',
      residualIds: ['E108-R01', 'E108-R07', 'E108-R08'],
    },
    {
      routeId: 'RR-15-U04',
      current: 'B-partial',
      proposed: 'B-partial',
      action: 'hold',
      rationale:
        'Static transaction call graph and missing durable ownership/fencing/idempotency/journal primitives are now byte-anchored; real cross-zone handoff, lease recovery and foreign-key/row semantics remain C/D.',
      residualIds: ['E108-R01', 'E108-R02', 'E108-R08'],
    },
    {
      routeId: 'RR-15-U06',
      current: 'B-partial',
      proposed: 'B-partial',
      action: 'hold',
      rationale:
        'GM registry/ingress, HackModule fail-open boundary, escape/KDF token search, ICharLog census and credential scan are closed statically; upstream enforcement, telemetry, taxonomy, rotation and runtime defects remain open.',
      residualIds: ['E108-R03', 'E108-R04', 'E108-R06', 'E108-R07'],
    },
    {
      routeId: 'RR-15-U07',
      current: 'C-lead',
      proposed: 'C-lead',
      action: 'hold',
      rationale:
        'GameStartStop is now fully anchored as an unchecked polling command bridge with no health/readiness gate, but measured restore/PITR, failure injection/soak and deployed rollback still remain D gates.',
      residualIds: ['E108-R02', 'E108-R05'],
    },
  ];
}

function buildTargetAcceptance() {
  return [
    {
      id: 'E108-T01',
      syntheticOnly: true,
      title: 'Delete-character rollback and helper failure semantics',
      evidence: ['E108-F01', 'E108-F02'],
      objective:
        'Every detectable query/corpse-helper failure must follow an explicit rollback/return contract; success/no-corpses/failure must be distinct.',
      mustPass: [
        'corpse helper has an explicit zero/failure path exercised by caller',
        'initial delete query error calls rollback exactly once',
        'failed transaction returns 0 and preserves retriable state',
      ],
    },
    {
      id: 'E108-T02',
      syntheticOnly: true,
      title: 'Create-character atomic persistence and single-free',
      evidence: ['E108-F05'],
      objective:
        'All error branches rollback, free resources once and only report success after checked commit.',
      mustPass: [
        'four early-exit categories invoke rollback',
        'same MySQL result local is freed at most once',
        'post-commit audit failure policy is explicit and observable',
      ],
    },
    {
      id: 'E108-T03',
      syntheticOnly: true,
      title: 'Checked commit and dirty-mask retention',
      evidence: ['E108-F03', 'E108-F04'],
      objective:
        'Dirty state is cleared only after confirmed commit; failed commit returns failure and remains retryable.',
      mustPass: [
        'commit false retains dirty mask and pulse',
        'caller observes failure and retries safely',
        'no success return after failed begin/commit',
      ],
    },
    {
      id: 'E108-T04',
      syntheticOnly: true,
      title: 'Explicit item-rearm and status-5 pulse matrix',
      evidence: ['E108-F03', 'E108-F04'],
      objective:
        'Persistence APIs expose deterministic rearm/pulse rules and do not conflate save_player status 5 with save_both_players status 5.',
      mustPass: [
        'save_player {2,5} rearm covered',
        'save_both status 2 rearm covered',
        'save_both status 5 pulse-clear covered',
        'missing spawn/session cases covered',
      ],
    },
    {
      id: 'E108-T05',
      syntheticOnly: true,
      title: 'Corpse save affected-row and wrapper atomicity',
      evidence: ['E108-F06'],
      objective:
        'Wrapper returns failure on commit failure and affected rows (0/1/2/unexpected) are explicitly classified.',
      mustPass: [
        'affected rows 2 and 1 produce documented results',
        '0 and unexpected rows cannot silently succeed',
        'no orphaned corpse/equip/item rows after failure',
      ],
    },
    {
      id: 'E108-T06',
      syntheticOnly: true,
      title: 'Durable cross-zone migration lease and fencing',
      evidence: ['E108-F10', 'E108-F11'],
      objective:
        'Character transfer and last position commit atomically under one active owner epoch/fencing token with idempotent recovery.',
      mustPass: [
        'stale fencing token is rejected',
        'expired lease can recover without stale owner commit',
        'duplicate request is idempotent',
        'crash/restart reconciles committed_position',
      ],
    },
    {
      id: 'E108-T07',
      syntheticOnly: true,
      title: 'HackModule load fail-closed and detection auditability',
      evidence: ['E108-F08'],
      objective:
        'Database/allocation errors cannot silently become empty-list allow decisions; detection path exposes observability.',
      mustPass: [
        'DB error and zero-row states are distinguishable',
        'calloc(0,0x44) policy is explicit',
        'module match/miss/error metrics are observable',
        'self-report is not treated as proof of clean client',
      ],
    },
    {
      id: 'E108-T08',
      syntheticOnly: true,
      title: 'Per-process GM authorization and immutable audit',
      evidence: ['E108-F07', 'E108-F09'],
      objective:
        'Every ingress proves authorization and writes structured outcome-bound audit independent of ICharLog.',
      mustPass: [
        'missing auth is denied before handler',
        'RBAC denial and replay rejection are audited',
        'audit includes actor/requestId/source/target/before/after/outcome/integrity',
        'ICharLog write failure policy is explicit',
      ],
    },
    {
      id: 'E108-T09',
      syntheticOnly: true,
      title: 'Credential hygiene, KDF and SQL parameterization',
      evidence: ['E108-F11', 'E108-F12'],
      objective:
        'Remove inline DB credentials, rotate exposed values, prohibit plaintext logging/raw interpolation and require recognized password KDF.',
      mustPass: [
        '0 lifecycle scripts with inline database credentials',
        '0 plaintext password log paths',
        'parameterized or strictly allowlisted SQL only',
        'recognized password KDF verified by test vector',
      ],
    },
    {
      id: 'E108-T10',
      syntheticOnly: true,
      title: 'Supervised GameStartStop with readiness and recovery proof',
      evidence: ['E108-F13'],
      objective:
        'Start/stop bridge checks command and DB outcomes, observes readiness and records measured recovery/rollback.',
      mustPass: [
        'popen exit status/timeouts checked',
        'mysql update result checked and failure closes state',
        'health/readiness gate prevents realStatus=up before ready',
        'measured recovery, restore/PITR and rollback drill evidence captured',
      ],
    },
  ];
}

function buildImplementationRequirements() {
  return [
    {
      id: 'E108-I01',
      title: 'Structured delete-character failure contract',
      requirement:
        'Refactor delete_char/delete_char_corpses so query, no-corpse and partial-delete outcomes are distinct; invoke rollback on every failure and never return success from a helper whose failure branch is unreachable.',
      findingIds: ['E108-F01', 'E108-F02'],
      residualIds: ['E108-R01'],
      acceptanceId: 'E108-T01',
    },
    {
      id: 'E108-I02',
      title: 'Atomic single-free create-character',
      requirement:
        'Rollback all create_newchar error paths, remove the same-result double free, check begin/commit/query results and define deterministic post-commit audit failure handling.',
      findingIds: ['E108-F05'],
      residualIds: ['E108-R01', 'E108-R08'],
      acceptanceId: 'E108-T02',
    },
    {
      id: 'E108-I03',
      title: 'Commit-confirmed dirty-state transitions',
      requirement:
        'Clear dirty masks only after checked transaction commit; on begin/commit rollback failure, return failure, preserve retryable dirty/pulse state and emit structured error context.',
      findingIds: ['E108-F03', 'E108-F04', 'E108-F10'],
      residualIds: ['E108-R01'],
      acceptanceId: 'E108-T03',
    },
    {
      id: 'E108-I04',
      title: 'Explicit persistence rearm policy',
      requirement:
        'Encode save_player {2,5} and save_both {2 rearm, 5 pulse-clear} as an explicit matrix with tests, including missing spawn/session and old-bit cases.',
      findingIds: ['E108-F03', 'E108-F04'],
      residualIds: ['E108-R01'],
      acceptanceId: 'E108-T04',
    },
    {
      id: 'E108-I05',
      title: 'Checked corpse-save outcome contract',
      requirement:
        'Make corpse wrapper commit result observable, classify affected rows 0/1/2/unexpected, and preserve symmetric rollback/cleanup for corpse, equipment and item rows.',
      findingIds: ['E108-F06'],
      residualIds: ['E108-R08'],
      acceptanceId: 'E108-T05',
    },
    {
      id: 'E108-I06',
      title: 'Durable cross-zone migration state machine',
      requirement:
        'Implement durable migration records with owner_epoch, lease_expires_at, fencing_token, idempotency_key, committed_position and recovery reconciliation; stale owners must never commit.',
      findingIds: ['E108-F10', 'E108-F11'],
      residualIds: ['E108-R02'],
      acceptanceId: 'E108-T06',
    },
    {
      id: 'E108-I07',
      title: 'Fail-closed HackModule initialization',
      requirement:
        'Differentiate DB error, empty table, zero-allocation and fetch failure; never treat count=0 from an error as a clean list, avoid allocator-dependent behavior and emit structured load diagnostics.',
      findingIds: ['E108-F08'],
      residualIds: ['E108-R04'],
      acceptanceId: 'E108-T07',
    },
    {
      id: 'E108-I08',
      title: 'Server-authoritative detection enforcement',
      requirement:
        'Do not rely solely on client-supplied HackModuleList reports; add independent server-side movement/behavior checks, explicit enforcement policy and measurable telemetry.',
      findingIds: ['E108-F08', 'E108-F09'],
      residualIds: ['E108-R03', 'E108-R04'],
      acceptanceId: 'E108-T07',
    },
    {
      id: 'E108-I09',
      title: 'Per-ingress RBAC, replay protection and immutable audit',
      requirement:
        'Every accountd/gamed/zoned GM ingress must independently authenticate and authorize the session/request, reject replay and emit immutable audit with actor/requestId/source/target/before/after/outcome/integrity; separate from ICharLog.',
      findingIds: ['E108-F07', 'E108-F09'],
      residualIds: ['E108-R03', 'E108-R06'],
      acceptanceId: 'E108-T08',
    },
    {
      id: 'E108-I10',
      title: 'Credential hygiene, KDF and parameterized SQL',
      requirement:
        'Remove and rotate inline DB credentials, inject secrets from protected storage, eliminate plaintext password logging and raw SQL interpolation, and use a recognized password KDF.',
      findingIds: ['E108-F11', 'E108-F12'],
      residualIds: ['E108-R07'],
      acceptanceId: 'E108-T09',
    },
    {
      id: 'E108-I11',
      title: 'Supervised lifecycle and recovery controls',
      requirement:
        'Make GameStartStop capture popen/pclose and MySQL outcomes, enforce timeouts and readiness before realStatus=up, replace ambient fixed sleeps with bounded drain where possible and retain measured recovery/rollback evidence.',
      findingIds: ['E108-F13'],
      residualIds: ['E108-R02', 'E108-R05'],
      acceptanceId: 'E108-T10',
    },
  ];
}

function buildEvidenceSchema() {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://gayax.local/schemas/reverse-e108-persistence-lease-security-evidence-v1.schema.json',
    title: 'Gayax E108 persistence failure-domain, cross-zone lease and security closure evidence',
    description:
      'Deterministic read-only evidence for issue #55 covering RR-15-U03/U04/U06/U07.',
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
      'binaryStructure',
      'functionEvidence',
      'gmRegistryIngress',
      'deletionFailureDomain',
      'saveOrderRearm',
      'createNewcharFailureDomain',
      'corpseSaveFailureDomain',
      'icharLogCensus',
      'hackModuleBoundary',
      'transactionEscapeCryptoBoundary',
      'gameStartStop',
      'scriptManifest',
      'contractManifest',
      'residualsManifest',
      'schemaManifest',
      'findings',
      'corrections',
      'residuals',
      'statusProposals',
      'targetAcceptance',
      'implementationRequirements',
      'syntheticFixtures',
      'readonlyBoundary',
      'assertions',
      'summary',
    ],
    properties: {
      schema: { const: 'gayax-e108-persistence-lease-security-evidence-v1' },
      schemaVersion: { const: SCHEMA_VERSION },
      evidenceId: { const: 'E108' },
      issue: { const: '#55' },
      round: { type: 'object' },
      routes: { type: 'object' },
      status: { const: 'B-partial' },
      evidenceLayers: { type: 'object' },
      inputs: { type: 'object' },
      binaryStructure: { type: 'object' },
      functionEvidence: { type: 'object', minProperties: 3 },
      gmRegistryIngress: { type: 'object' },
      deletionFailureDomain: { type: 'object' },
      saveOrderRearm: { type: 'object' },
      createNewcharFailureDomain: { type: 'object' },
      corpseSaveFailureDomain: { type: 'object' },
      icharLogCensus: { type: 'object' },
      hackModuleBoundary: { type: 'object' },
      transactionEscapeCryptoBoundary: { type: 'object' },
      gameStartStop: { type: 'object' },
      scriptManifest: { $ref: '#/$defs/manifest' },
      contractManifest: { $ref: '#/$defs/manifest' },
      residualsManifest: { $ref: '#/$defs/manifest' },
      schemaManifest: { $ref: '#/$defs/manifest' },
      findings: { type: 'array', minItems: 13, maxItems: 13 },
      corrections: { type: 'array', minItems: 5, maxItems: 5 },
      residuals: { type: 'array', minItems: 8, maxItems: 8 },
      statusProposals: { type: 'array', minItems: 4, maxItems: 4 },
      targetAcceptance: { type: 'array', minItems: 10, maxItems: 10 },
      implementationRequirements: { type: 'array', minItems: 11, maxItems: 11 },
      syntheticFixtures: {
        type: 'object',
        required: ['syntheticOnly', 'fixtureCount', 'fixtures'],
        properties: {
          syntheticOnly: { const: true },
          fixtureCount: { type: 'integer', minimum: 13 },
          fixtures: {
            type: 'array',
            minItems: 13,
            items: {
              type: 'object',
              required: ['id', 'syntheticOnly', 'executedAgainstOriginal'],
              properties: {
                id: { type: 'string', pattern: '^E108-FX[0-9]{2}$' },
                syntheticOnly: { const: true },
                executedAgainstOriginal: { const: false },
              },
            },
          },
        },
      },
      readonlyBoundary: { type: 'object' },
      assertions: { type: 'array', minItems: 1 },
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
}

function main() {
  const inputs = loadInputs();
  const functions = verifyFunctions(inputs.binaries);
  const gm = verifyGmRegistryAndIngress(inputs, functions);
  const deletion = verifyDeleteCharAndCorpses(functions, inputs.binaries);
  const save = verifySaveOrderAndRearm(functions);
  const create = verifyCreateNewchar(functions, inputs.binaries);
  const corpse = verifyCorpseSave(functions, inputs.binaries);
  const icharLog = verifyICharLogCensus(functions, inputs.binaries);
  const hackModule = verifyHackModuleBoundary(functions, inputs.binaries);
  const transactions = verifyTransactionsEscapeCrypto(inputs, functions);
  const gameStartStop = verifyGameStartStop(inputs, functions);

  const findings = buildFindings();
  const corrections = buildCorrections();
  const residuals = buildResiduals();
  const statusProposals = buildStatusProposals();
  const targetAcceptance = buildTargetAcceptance();
  const implementationRequirements = buildImplementationRequirements();
  const syntheticFixtures = buildSyntheticFixtures();
  const schema = buildEvidenceSchema();

  const findingIds = new Set(findings.map((entry) => entry.id));
  const correctionIds = new Set(corrections.map((entry) => entry.id));
  const residualIds = new Set(residuals.map((entry) => entry.id));
  const requirementIds = new Set(implementationRequirements.map((entry) => entry.id));
  const acceptanceIds = new Set(targetAcceptance.map((entry) => entry.id));
  const allowedRouteIds = new Set([
    'RR-15-U03',
    'RR-15-U04',
    'RR-15-U06',
    'RR-15-U07',
  ]);

  assert('findings_count_13', findings.length === 13, String(findings.length));
  assert(
    'finding_ids_unique',
    findingIds.size === findings.length,
    `${findingIds.size}/${findings.length}`,
  );
  assert(
    'corrections_count_5',
    corrections.length === 5,
    String(corrections.length),
  );
  assert(
    'correction_ids_unique',
    correctionIds.size === corrections.length,
    `${correctionIds.size}/${corrections.length}`,
  );
  assert('residuals_count_8', residuals.length === 8, String(residuals.length));
  assert(
    'residual_ids_unique',
    residualIds.size === residuals.length,
    `${residualIds.size}/${residuals.length}`,
  );
  assert(
    'implementation_requirements_count_11',
    implementationRequirements.length === 11,
    String(implementationRequirements.length),
  );
  assert(
    'implementation_requirement_ids_unique',
    requirementIds.size === implementationRequirements.length,
    `${requirementIds.size}/${implementationRequirements.length}`,
  );
  assert(
    'target_acceptance_count_10',
    targetAcceptance.length === 10,
    String(targetAcceptance.length),
  );
  assert(
    'target_acceptance_ids_unique',
    acceptanceIds.size === targetAcceptance.length,
    `${acceptanceIds.size}/${targetAcceptance.length}`,
  );
  assert(
    'status_proposals_count_4',
    statusProposals.length === 4,
    String(statusProposals.length),
  );
  assert(
    'status_proposal_routes_exact',
    JSON.stringify(statusProposals.map((entry) => [entry.routeId, entry.proposed])) ===
      JSON.stringify([
        ['RR-15-U03', 'B-partial'],
        ['RR-15-U04', 'B-partial'],
        ['RR-15-U06', 'B-partial'],
        ['RR-15-U07', 'C-lead'],
      ]),
    statusProposals
      .map((entry) => `${entry.routeId}:${entry.proposed}`)
      .join(','),
  );

  const invalidFindingRefs = [];
  const invalidResidualRefs = [];
  for (const entry of findings) {
    for (const residualId of entry.relatedResidualIds || []) {
      if (!residualIds.has(residualId)) invalidResidualRefs.push(`${entry.id}->${residualId}`);
    }
  }
  for (const entry of corrections) {
    for (const findingId of entry.evidence || []) {
      if (!findingIds.has(findingId)) invalidFindingRefs.push(`${entry.id}->${findingId}`);
    }
  }
  for (const entry of residuals) {
    for (const routeId of entry.routes || []) {
      if (!allowedRouteIds.has(routeId)) invalidResidualRefs.push(`${entry.id}->${routeId}`);
    }
  }
  for (const entry of targetAcceptance) {
    for (const findingId of entry.evidence || []) {
      if (!findingIds.has(findingId)) invalidFindingRefs.push(`${entry.id}->${findingId}`);
    }
  }
  for (const entry of implementationRequirements) {
    for (const findingId of entry.findingIds || []) {
      if (!findingIds.has(findingId)) invalidFindingRefs.push(`${entry.id}->${findingId}`);
    }
    for (const residualId of entry.residualIds || []) {
      if (!residualIds.has(residualId)) invalidResidualRefs.push(`${entry.id}->${residualId}`);
    }
    if (!acceptanceIds.has(entry.acceptanceId)) {
      invalidFindingRefs.push(`${entry.id}->${entry.acceptanceId}`);
    }
  }
  for (const entry of statusProposals) {
    for (const residualId of entry.residualIds || []) {
      if (!residualIds.has(residualId)) {
        invalidResidualRefs.push(`${entry.routeId}->${residualId}`);
      }
    }
  }
  assert(
    'artifact_finding_and_acceptance_references_valid',
    invalidFindingRefs.length === 0,
    invalidFindingRefs.join(',') || 'all valid',
  );
  assert(
    'artifact_residual_and_route_references_valid',
    invalidResidualRefs.length === 0,
    invalidResidualRefs.join(',') || 'all valid',
  );

  assert(
    'synthetic_fixture_count_13',
    syntheticFixtures.fixtureCount === 13 &&
      syntheticFixtures.fixtures.length === 13,
    `${syntheticFixtures.fixtureCount}/${syntheticFixtures.fixtures.length}`,
  );
  assert(
    'synthetic_fixtures_all_synthetic_only',
    syntheticFixtures.syntheticOnly === true &&
      syntheticFixtures.fixtures.every(
        (entry) =>
          entry.syntheticOnly === true &&
          entry.executedAgainstOriginal === false,
      ),
    'all fixtures syntheticOnly=true and declared non-executed',
  );
  assert(
    'synthetic_fixture_ids_exact',
    JSON.stringify(syntheticFixtures.fixtures.map((entry) => entry.id)) ===
      JSON.stringify(
        Array.from({ length: 13 }, (_, index) => `E108-FX${String(index + 1).padStart(2, '0')}`),
      ),
    syntheticFixtures.fixtures.map((entry) => entry.id).join(','),
  );

  const round = {
    date: ROUND.date,
    index: ROUND.index,
    evidenceId: ROUND.evidenceId,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    linkId: ROUND.linkId,
    primaryRoutes: ROUND.primaryRoutes,
    relatedRoutes: ROUND.relatedRoutes,
    status: ROUND.status,
  };
  const routes = {
    primary: ROUND.primaryRoutes,
    related: ROUND.relatedRoutes,
  };
  const binaryStructure = Object.fromEntries(
    [...inputs.binaries.entries()].map(([processId, elf]) => [
      processId,
      {
        id: processId,
        symbolCount: elf.allSymbols.length,
        definedSymbolCount: elf.definedSymbols.length,
        segmentCount: elf.segments.length,
        sectionCount: elf.sections.length,
        textSection: {
          address: hex(elf.textSection.address),
          fileOffset: hex(elf.textSection.fileOffset),
          bytes: elf.textSection.size,
        },
      },
    ]),
  );
  const functionEvidence = Object.fromEntries(
    Object.entries(functions).map(([processId, entries]) => [
      processId,
      Object.fromEntries(
        Object.entries(entries).map(([name, fn]) => [name, functionRecord(fn)]),
      ),
    ]),
  );
  const inputEvidence = {
    binaries: inputs.binaryRecords,
    dependencies: dependencySpecs.map((spec) => ({
      id: spec.id,
      path: spec.relativePath,
      bytes: spec.bytes,
      sha256: spec.sha256,
    })),
    zoneList: {
      id: inputs.zoneList.id,
      logicalPath: inputs.zoneList.logicalPath,
      bytes: inputs.zoneList.bytes,
      sha256: inputs.zoneList.sha256,
      parsedZones: inputs.zoneList.parsedZones,
    },
    lifecycleScripts: inputs.lifecycleRecords,
    computedNestedSleepLowerBounds: inputs.computedNestedSleepLowerBounds,
  };

  const schemaText = stableJson(schema);
  const schemaManifest = manifestFor(`${outputDirectoryRelative}/schema.json`, schemaText);

  const contract = {
    schema: 'gayax-e108-persistence-lease-security-contract-v1',
    schemaVersion: SCHEMA_VERSION,
    round,
    scope: [
      {
        routeId: 'RR-15-U03',
        title: 'Persistence failure domains, dirty-mask ordering and return contracts',
        findings: ['E108-F01', 'E108-F02', 'E108-F03', 'E108-F04', 'E108-F05', 'E108-F06', 'E108-F07'],
      },
      {
        routeId: 'RR-15-U04',
        title: 'Transaction, cross-zone ownership and recovery boundaries',
        findings: ['E108-F02', 'E108-F04', 'E108-F05', 'E108-F06', 'E108-F10', 'E108-F11'],
      },
      {
        routeId: 'RR-15-U06',
        title: 'GM ingress, HackModule, ICharLog and credential security',
        findings: ['E108-F07', 'E108-F08', 'E108-F09', 'E108-F11', 'E108-F12'],
      },
      {
        routeId: 'RR-15-U07',
        title: 'GameStartStop control bridge and lifecycle readiness boundary',
        findings: ['E108-F10', 'E108-F12', 'E108-F13'],
      },
    ],
    sourceIdentity: {
      binaries: inputs.binaryRecords,
      dependencies: inputEvidence.dependencies,
      zoneList: inputEvidence.zoneList,
      lifecycleScriptCount: inputs.lifecycleRecords.length,
      lifecycleCredentialBoundary: transactions.lifecycleCredentialBoundary,
    },
    persistenceFailureDomain: {
      deletion,
      saveOrderAndRearm: save,
      createNewchar: create,
      corpseSave: corpse,
      icharLog,
    },
    hackModuleBoundary: hackModule,
    gmRegistryIngress: gm,
    transactionEscapeCryptoBoundary: transactions,
    gameStartStop,
    targetContract: {
      statusProposals,
      corrections,
      targetAcceptance,
      implementationRequirements,
      note:
        'Lease/fencing/epoch/idempotency/journal and failure-domain corrections are target implementation requirements; they are not claims that the original binaries already implement those mechanisms.',
    },
    syntheticFixtures,
    readonlyBoundary,
  };
  const contractText = stableJson(contract);
  const contractManifest = manifestFor(
    `${outputDirectoryRelative}/persistence-security-contract.json`,
    contractText,
  );

  const residualsArtifact = {
    schema: 'gayax-e108-persistence-lease-security-residuals-v1',
    schemaVersion: SCHEMA_VERSION,
    round,
    corrections,
    residuals,
    statusProposals,
    targetAcceptance,
    implementationRequirements,
    syntheticFixtures: {
      syntheticOnly: true,
      fixtureCount: syntheticFixtures.fixtureCount,
      executionMode: syntheticFixtures.executionMode,
    },
  };
  const residualsText = stableJson(residualsArtifact);
  const residualsManifest = manifestFor(
    `${outputDirectoryRelative}/residuals.json`,
    residualsText,
  );
  const scriptManifest = manifestFor(
    'gayax-web/scripts/verify-persistence-lease-security-closure.mjs',
    fs.readFileSync(scriptPath, 'utf8'),
  );

  const assertionSummaryBeforeUniqueId = {
    total: assertions.length,
    passed: assertions.filter((entry) => entry.passed).length,
    failed: assertions.filter((entry) => !entry.passed).length,
    failedIds: assertions
      .filter((entry) => !entry.passed)
      .map((entry) => entry.id),
    uniqueIds: assertionIds.size,
  };
  assert(
    'assertion_ids_unique',
    assertionIds.size === assertions.length &&
      assertionSummaryBeforeUniqueId.failed === 0,
    `${assertionIds.size}/${assertions.length}/${assertionSummaryBeforeUniqueId.failed}`,
  );
  const assertionSummary = {
    total: assertions.length,
    passed: assertions.filter((entry) => entry.passed).length,
    failed: assertions.filter((entry) => !entry.passed).length,
    failedIds: assertions
      .filter((entry) => !entry.passed)
      .map((entry) => entry.id),
    uniqueIds: assertionIds.size,
  };

  const evidence = {
    schema: 'gayax-e108-persistence-lease-security-evidence-v1',
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    issue: ROUND.issue,
    round,
    routes,
    status: ROUND.status,
    evidenceLayers: {
      A: 'Canonical ELF32 addresses, byte/span SHA-256, call sites, string references and control-flow branches.',
      'A/B': 'Exact static anchors plus bounded semantic interpretation where runtime allocator/DB behavior remains unexecuted.',
      'B/C': 'Cross-process or lifecycle inference with partial runtime validation still open.',
      'C/D': 'Not executed: MySQL fault injection, allocator/memory safety, online cross-zone lease, GM/anti-cheat end-to-end and recovery/rollback drills.',
    },
    inputs: inputEvidence,
    binaryStructure,
    functionEvidence,
    gmRegistryIngress: gm,
    deletionFailureDomain: deletion,
    saveOrderRearm: save,
    createNewcharFailureDomain: create,
    corpseSaveFailureDomain: corpse,
    icharLogCensus: icharLog,
    hackModuleBoundary: hackModule,
    transactionEscapeCryptoBoundary: transactions,
    gameStartStop,
    scriptManifest,
    contractManifest,
    residualsManifest,
    schemaManifest,
    findings,
    corrections,
    residuals,
    statusProposals,
    targetAcceptance,
    implementationRequirements,
    syntheticFixtures,
    readonlyBoundary,
    assertions,
    summary: assertionSummary,
  };
  const evidenceText = stableJson(evidence);
  const evidenceManifest = manifestFor(`${outputDirectoryRelative}/evidence.json`, evidenceText);

  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    artifact: 'gayax-e108-persistence-lease-security-manifest-v1',
    evidenceId: ROUND.evidenceId,
    issue: ROUND.issue,
    round: ROUND.index,
    routeKey: ROUND.routeKey,
    linkId: ROUND.linkId,
    routes,
    generatedBy: scriptManifest.path,
    script: scriptManifest,
    schema: schemaManifest,
    persistenceSecurityContract: contractManifest,
    residuals: residualsManifest,
    evidence: evidenceManifest,
    expectedFiles: [
      'evidence.json',
      'manifest.json',
      'persistence-security-contract.json',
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
    'evidence.json': evidenceText,
    'manifest.json': manifestText,
    'persistence-security-contract.json': contractText,
    'residuals.json': residualsText,
    'schema.json': schemaText,
  };
  const outputNames = Object.keys(outputTexts).sort();
  const serializedOutputs = Object.fromEntries(
    outputNames.map((fileName) => {
      const buffer = Buffer.from(outputTexts[fileName], 'utf8');
      return [
        fileName,
        {
          buffer,
          bytes: buffer.length,
          sha256: sha256(buffer),
        },
      ];
    }),
  );

  if (assertionSummary.failed !== 0 || assertionSummary.uniqueIds !== assertionSummary.total) {
    throw new Error(`assertion summary failed: ${stableJson(assertionSummary)}`);
  }
  if (outputNames.length !== 5) {
    throw new Error(`expected 5 output files, got ${outputNames.length}`);
  }

  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const fileName of outputNames) {
      fs.writeFileSync(
        path.join(outputDirectory, fileName),
        serializedOutputs[fileName].buffer,
      );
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
    routes,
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
      corrections: corrections.length,
      residuals: residuals.length,
      statusProposals: statusProposals.length,
      targetAcceptance: targetAcceptance.length,
      implementationRequirements: implementationRequirements.length,
      fixtures: syntheticFixtures.fixtures.length,
      binaryInputs: inputs.binaryRecords.length,
      lifecycleScripts: inputs.lifecycleRecords.length,
      serverFunctions:
        Object.keys(functionEvidence.zoned).length +
        Object.keys(functionEvidence.gamed).length +
        Object.keys(functionEvidence.game_start_stop).length,
      icharLogDirectSites: icharLog.writePointCensus.zonedDirectSites,
      icharLogDirectFunctions: icharLog.writePointCensus.zonedDirectFunctions,
      zonedTransactionSites: Object.fromEntries(
        ['begin_transaction', 'rollback_transaction', 'commit_transaction'].map(
          (name) => [
            name,
            transactions.transactions.zoned[name].directCallSiteCount,
          ],
        ),
      ),
    },
  };

  process.stdout.write(`${stableJson(report)}`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error.stack || error}\n`);
  process.stderr.write(
    `E108 assertions: ${assertions.filter((entry) => entry.passed).length}/${assertions.length} passed; ${
      assertions.filter((entry) => !entry.passed).length
    } failed\n`,
  );
  process.exitCode = 1;
}
