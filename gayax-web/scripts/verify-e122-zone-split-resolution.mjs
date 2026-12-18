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
  index: 73,
  evidenceId: 'E122',
  routeKey: 'RR-06-E122',
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e122-zone-split-resolution.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e122-zone-split-resolution';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e122-zone-split-resolution');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((arg) => arg !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'manifest.json',
  'split-resolution-contract.json',
  'zone-data-contract.json',
  'zone-status-zoningpoint-contract.json',
  'zones-runtimeflags-contract.json',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const normalizeNumber = (value) => (Object.is(value, -0) ? 0 : value);
const round = (value, digits = 6) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, pass: Boolean(condition), detail: String(detail) });
}
function assertEqual(id, actual, expected, detail = null) {
  const pass = Object.is(actual, expected);
  check(id, pass, detail ?? `${actual} == ${expected}`);
  if (!pass) {
    throw new Error(`${id}: ${actual} != ${expected}`);
  }
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  const pass = actualText === expectedText;
  check(id, pass, detail ?? `${actualText} == ${expectedText}`);
  if (!pass) {
    throw new Error(`${id}: JSON mismatch: actual=${actualText} expected=${expectedText}`);
  }
}

const INPUT_SPECS = Object.freeze({
  zoned: {
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(os.tmpdir(), 'gayax-re', 'server', 'home', 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  client: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  zoneDataFrm: {
    role: 'zonedata-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoneData.frm'),
    bytes: 9_409,
    sha256: '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  zoneDataMyd: {
    role: 'zonedata-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoneData.MYD'),
    bytes: 18_755,
    sha256: '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
  zoningPointFrm: {
    role: 'zoningpoint-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoningPoint.frm'),
    bytes: 9_112,
    sha256: '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  },
  zoningPointMyd: {
    role: 'zoningpoint-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld', 'ZoningPoint.MYD'),
    bytes: 6_930,
    sha256: 'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  },
  content: {
    role: 'archive-content-json',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  zonesText: {
    role: 'client-gbk-zones-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  zoningPointsJson: {
    role: 'archive-zoningpoint-json',
    logicalPath: 'gayax-web/imports/gayax-zoning-points.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-zoning-points.json'),
    bytes: 236_956,
    sha256: '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  },
  activeZoneList: {
    role: 'archived-test-zone-list',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'zone_list', 'test'),
    bytes: 93,
    sha256: 'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
  },
});

const inputBuffers = {};
const inputArtifacts = {};
for (const [key, spec] of Object.entries(INPUT_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  inputBuffers[key] = buffer;
  inputArtifacts[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  assertEqual(`input.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`input.${key}.sha256`, sha256(buffer), spec.sha256);
}

const zoned = inputBuffers.zoned;
const client = inputBuffers.client;
const content = JSON.parse(inputBuffers.content.toString('utf8'));
const zoningPointsJson = JSON.parse(inputBuffers.zoningPointsJson.toString('utf8'));

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/split-resolution-contract.json`,
    `${outputDirectoryRelative}/zone-data-contract.json`,
    `${outputDirectoryRelative}/zone-status-zoningpoint-contract.json`,
    `${outputDirectoryRelative}/zones-runtimeflags-contract.json`,
  ],
  notModified: [
    'runtime source code',
    'shared indexes and CSV files',
    'scorecard files',
    'original archives and game assets',
    'git history or branches',
  ],
  excludedActions: [
    'network access',
    'SSH',
    'VM boot or guest execution',
    'GUI interaction',
    'live database execution',
    'packet capture',
    'runtime load of the server binary',
  ],
});

// ---------------------------------------------------------------------------
// ELF/PE structure, function spans, SQL strings, call sites, and raw anchors
// ---------------------------------------------------------------------------

function parseElf32(buffer) {
  check(
    'elf.magic',
    buffer.subarray(0, 4).toString('hex') === '7f454c46',
    buffer.subarray(0, 4).toString('hex'),
  );
  assertEqual('elf.class32', buffer[4], 1);
  assertEqual('elf.littleEndian', buffer[5], 1);
  assertEqual('elf.executable', buffer.readUInt16LE(16), 2);
  assertEqual('elf.i386', buffer.readUInt16LE(18), 3);
  const phOffset = buffer.readUInt32LE(28);
  const shOffset = buffer.readUInt32LE(32);
  const phEntrySize = buffer.readUInt16LE(42);
  const phCount = buffer.readUInt16LE(44);
  const shEntrySize = buffer.readUInt16LE(46);
  const shCount = buffer.readUInt16LE(48);
  const shStringIndex = buffer.readUInt16LE(50);

  const programHeaders = [];
  for (let index = 0; index < phCount; index += 1) {
    const offset = phOffset + index * phEntrySize;
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }

  const sections = [];
  for (let index = 0; index < shCount; index += 1) {
    const offset = shOffset + index * shEntrySize;
    sections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionNames = sections[shStringIndex];
  for (const section of sections) {
    const start = sectionNames.fileOffset + section.nameOffset;
    section.name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
  }

  const symbolTable = sections.find((section) => section.name === '.symtab');
  const stringTable = sections[symbolTable.link];
  const symbols = [];
  for (let index = 0; index < symbolTable.size / symbolTable.entrySize; index += 1) {
    const offset = symbolTable.fileOffset + index * symbolTable.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (nameOffset === 0) continue;
    const nameStart = stringTable.fileOffset + nameOffset;
    const name = buffer.subarray(nameStart, buffer.indexOf(0, nameStart)).toString('latin1');
    const info = buffer[offset + 12];
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if ((info & 15) === 2 && value !== 0) {
      symbols.push({ name, value, size });
    }
  }

  function virtualAddressToFileOffset(address) {
    for (const header of programHeaders) {
      if (header.type !== 1) continue;
      if (
        address >= header.virtualAddress
        && address < header.virtualAddress + header.fileSize
      ) {
        return header.fileOffset + (address - header.virtualAddress);
      }
    }
    throw new Error(`ELF VA ${hex(address)} is not file-backed`);
  }
  return {
    programHeaders,
    sections,
    symbols,
    virtualAddressToFileOffset,
  };
}

const zonedElf = parseElf32(zoned);
const firstLoad = zonedElf.programHeaders.find((header) => header.type === 1);
assertEqual('elf.firstLoad.virtualAddress', firstLoad.virtualAddress, 0x0804_8000);
assertEqual('elf.firstLoad.fileOffset', firstLoad.fileOffset, 0);
assertEqual('elf.firstLoad.fileSize', firstLoad.fileSize, 1_172_706);
assertEqual('elf.firstLoad.memorySize', firstLoad.memorySize, 1_172_706);

function zonedSlice(address, size) {
  const offset = zonedElf.virtualAddressToFileOffset(address);
  return zoned.subarray(offset, offset + size);
}

function zonedBytesAt(address, size) {
  return zonedSlice(address, size).toString('hex');
}

const ZONED_FUNCTIONS = Object.freeze([
  ['read_zonedata_table', 0x0805_233c, 1054, 'feaf45272c50d9793c9c37bd63232b463b21c7ed28115133ecfc5cedc509c1e9'],
  ['count_zonedata_table', 0x0805_2244, 246, '7ea74b6b9eb4e70770f849ef00b7b742874573ea2bab54270786188b750d1d92'],
  ['read_zoning_points', 0x080e_57a0, 999, '235bebd26b0b906d3e3e876dfaacb8b06abea6e7068108dfc19998534b44f9ae'],
  ['read_zone_bounds', 0x080f_9300, 881, 'b320d997cdf4b7eb3d69d3aba74fc77e32569b3cd0b7ea0c548d7a3424b8cbaf'],
  ['get_player_locationid', 0x080e_6cc4, 110, '5521f482bf77c5da8b2c28b0306e28bbdb76f03d0d9cc856dac63ee53b8538c5'],
  ['is_combined_zone', 0x080e_6d34, 79, '5c08b29f4cfc6de594c6184133d08a19bbc6fcccf7644a53898106ae72c19351'],
  ['get_player_split_zoneid', 0x080e_6d84, 299, '5cb7d0b2402dc7035d56141f213986249b7f897e6a7cefed7b874b5128ade8ea'],
  ['get_zoneid_for_position', 0x080e_6eb0, 295, '36cbdf7274360174eafd12f9658da228a8e49abb131be6fe5f5573ffc2fc96d0'],
  ['get_zone_type', 0x080e_6fd8, 106, '469d44b1533f14acc7d320e3170b80a32dd7ec626c0b7602a1524a9cc9cd3930'],
  ['adjust_current_zone_location', 0x0807_2d34, 266, 'f7ce0716d38e9c8c4f29e56d6e595c877b216d4b5f3caf8da4e9a40cafb818ec'],
  ['adjust_current_zone_location_97', 0x0807_2e40, 298, 'e9bd359f0ad8add8abe75e650412fbec674258684f402a2a65054f15b6d0fc69'],
  ['GDoWhoList', 0x0807_2f6c, 240, '30f7aaafd6ecabb9f845e2f59a73a91a8f48b0ae446fcdc96ba006733403ab04'],
  ['GDoWhoList97', 0x0807_305c, 244, '90e239b4c146e712399ab3268257693358dfb224eb0817a83196a6bc02d8b849'],
  ['get_zoning_dest_zoneid', 0x080e_5b88, 753, '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1'],
  ['perform_localspawn', 0x0809_2c04, 710, 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76'],
  ['reset_zonestatus', 0x0805_eccc, 101, '659985874c5244b242fe98f3c1c164ab0bb88d8db3caa8f71a6694f687ff99c5'],
  ['shutdown_zone', 0x0805_f18c, 206, '6750e25f2164961f8fcecbf3445aa43950d957e1b343e422e44e52af2cc995b8'],
  ['check_and_process_closing_zone', 0x0806_42cc, 1011, 'b3badfb942c9b4f32122025223e38a59d96b2ffd95699c153382b879759900ee'],
  ['GDoZoneStatus', 0x0806_e1fc, 299, '0e4dd915ac023d547d559b7e32e24850f771190ac5d74b473bec4938390e2f39'],
  ['send_enter_zone', 0x080e_6748, 241, '1e007314897fa42c219e953000fdcd5dced5673579a518871ba6ca07f71b84d9'],
  ['system_msg_current_zone', 0x080d_e1cc, 314, '2315dbc84aeba3999efc86e3b6d3dd8b4ee9e18a47897e506d485c98f9fbe374'],
  ['process_UpGetCharList', 0x080e_061c, 1790, '014437e002fb07ffcc6374dfca50261ac1511dd7fef3ac15396db23ed2ebdd85'],
  ['get_zone_ip_port', 0x080e_5fac, 129, 'dc8eaf793ddeba1405e92cef5c7fd25c87fa16e2e0c271ce9d6814365bab7e34'],
]);

const zonedFunctionMap = new Map();
const zonedFunctionEvidence = [];
for (const [name, address, size, expectedSha] of ZONED_FUNCTIONS) {
  const symbolMatches = zonedElf.symbols.filter(
    (symbol) => symbol.value === address && symbol.size === size && symbol.name === name,
  );
  const bytes = zonedSlice(address, size);
  const digest = sha256(bytes);
  check(`function.${name}.symbol`, symbolMatches.length >= 1, `${symbolMatches.length}`);
  assertEqual(`function.${name}.sha256`, digest, expectedSha);
  const evidence = {
    name,
    address: hex(address),
    size,
    sha256: digest,
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
  };
  zonedFunctionMap.set(name, { ...evidence, addressNumeric: address, sizeNumeric: size });
  zonedFunctionEvidence.push(evidence);
}

const SQL_STRINGS = Object.freeze([
  {
    id: 'count_zonedata',
    address: 0x0814_18db,
    text: 'select count(*) from ZoneData',
    expectedTextLength: 29,
    expectedNulLength: 30,
    expectedSha256: 'bb40b1b110f1ed49f9d4f2f61f3b8585f8a6f2444e18678ca6fd1786677e6748',
    owner: 'count_zonedata_table',
    xref: 0x0805_2256,
  },
  {
    id: 'read_zonedata',
    address: 0x0814_1920,
    text:
      'select ZoneID, Name, x_min, y_min, x_max, y_max, x_org, y_org, z_org, Mode, Type+0, exp_mod, Nation+0, \t\tis_belong \t    from ZoneData \t    order by ZoneID limit %d',
    expectedTextLength: 163,
    expectedNulLength: 164,
    expectedSha256: 'c89002f232358ddcaede735ff2a87bae71e356696dec7414467f908310aaafe5',
    owner: 'read_zonedata_table',
    xref: 0x0805_2352,
  },
  {
    id: 'read_zone_bounds',
    address: 0x0815_9700,
    text: 'select x_min, y_min, x_max, y_max, Name, Motd from ZoneData where ZoneID=%hu',
    expectedTextLength: 76,
    expectedNulLength: 77,
    expectedSha256: 'a1bd94671d832cb02f97e4e707c582bcbf9a1ba97fa55dc2d1774dbacb662982',
    owner: 'read_zone_bounds',
    xref: 0x080f_9362,
  },
  {
    id: 'read_zoning_points',
    address: 0x0815_67e0,
    text:
      'SELECT ToZoneID, x_min, y_min, z_min, x_max, y_max, z_max, dx, dy, dz, dh, need_itemid, need_itemtype+0 FROM ZoningPoint WHERE ZoneID = %hu ORDER BY Priority LIMIT %d',
    expectedTextLength: 166,
    expectedNulLength: 167,
    expectedSha256: '2adadf2781a3f0efb357f3a664e37c0480477eb6490610a3d358113e47e6d3e0',
    owner: 'read_zoning_points',
    xref: 0x080e_57bd,
  },
]);

const sqlEvidence = {};
for (const spec of SQL_STRINGS) {
  const offset = zonedElf.virtualAddressToFileOffset(spec.address);
  const nulEnd = zoned.indexOf(0, offset);
  const withNul = zoned.subarray(offset, nulEnd + 1);
  const textBytes = zoned.subarray(offset, nulEnd);
  assertEqual(`sql.${spec.id}.text`, textBytes.toString('latin1'), spec.text);
  assertEqual(`sql.${spec.id}.textLength`, textBytes.length, spec.expectedTextLength);
  assertEqual(`sql.${spec.id}.nulLength`, withNul.length, spec.expectedNulLength);
  assertEqual(`sql.${spec.id}.sha256`, sha256(withNul), spec.expectedSha256);
  const pointerBytes = Buffer.alloc(4);
  pointerBytes.writeUInt32LE(spec.address, 0);
  const owner = zonedFunctionMap.get(spec.owner);
  const ownerBytes = zonedSlice(owner.addressNumeric, owner.sizeNumeric);
  const xrefOffset = spec.xref - owner.addressNumeric;
  check(
    `sql.${spec.id}.xrefBytes`,
    ownerBytes.subarray(xrefOffset, xrefOffset + 4).equals(pointerBytes),
    ownerBytes.subarray(xrefOffset, xrefOffset + 4).toString('hex'),
  );
  sqlEvidence[spec.id] = {
    address: hex(spec.address),
    fileOffset: hex(offset),
    owner: spec.owner,
    xref: hex(spec.xref),
    textByteLength: textBytes.length,
    nulTerminatedByteLength: withNul.length,
    sha256IncludingNul: sha256(withNul),
    text: spec.text,
    normalizedText: spec.text.replace(/\s+/g, ' ').trim(),
  };
}
check(
  'sql.zonedata.explicitOrderByZoneId',
  /order by ZoneID limit %d$/i.test(SQL_STRINGS.find((entry) => entry.id === 'read_zonedata').text),
  sqlEvidence.read_zonedata.normalizedText,
);
check(
  'sql.zoningpoint.explicitOrderByPriority',
  /ORDER BY Priority LIMIT %d$/.test(
    SQL_STRINGS.find((entry) => entry.id === 'read_zoning_points').text,
  ),
  sqlEvidence.read_zoning_points.normalizedText,
);

function sign8(value) {
  return (value << 24) >> 24;
}

function decodeInstruction(buffer, position, imageBase) {
  const instructionStart = position;
  let cursor = position;
  let operandSize = 32;
  while (true) {
    const byte = buffer[cursor];
    if (byte === 0x66) {
      operandSize = 16;
      cursor += 1;
    } else if ([0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65, 0x67, 0xf0, 0xf2, 0xf3].includes(byte)) {
      cursor += 1;
    } else {
      break;
    }
  }
  const opcode = buffer[cursor];
  cursor += 1;
  let mnemonic = '';
  let target = null;
  const skip = (bits = operandSize) => {
    cursor += bits / 8;
  };
  const decodeModRm = () => {
    const modRm = buffer[cursor];
    cursor += 1;
    const mod = modRm >> 6;
    const rm = modRm & 7;
    if (mod === 3) return modRm >> 3;
    if (rm === 4) {
      const sib = buffer[cursor];
      cursor += 1;
      if ((sib & 7) === 5 && mod === 0) cursor += 4;
    } else if (rm === 5 && mod === 0) {
      cursor += 4;
    }
    if (mod === 1) cursor += 1;
    else if (mod === 2) cursor += 4;
    return modRm >> 3;
  };

  if (opcode === 0x0f) {
    const opcode2 = buffer[cursor];
    cursor += 1;
    if (opcode2 >= 0x80 && opcode2 <= 0x8f) {
      const displacement = buffer.readInt32LE(cursor);
      cursor += 4;
      target = imageBase + cursor + displacement;
      mnemonic = 'jcc';
    } else if ([0x31, 0xa2, 0x05, 0x0b].includes(opcode2)) {
      mnemonic = `op0f${opcode2.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(opcode2)) {
      decodeModRm();
      mnemonic = opcode2 >= 0xbe ? 'movsx' : 'movzx';
    } else if (opcode2 === 0xaf) {
      decodeModRm();
      mnemonic = 'imul';
    } else if (
      (opcode2 >= 0x40 && opcode2 <= 0x4f)
      || (opcode2 >= 0x90 && opcode2 <= 0x9f)
      || opcode2 === 0xa3
      || opcode2 === 0xb3
      || opcode2 === 0xab
    ) {
      decodeModRm();
      mnemonic = `op0f${opcode2.toString(16)}`;
    } else if ([0xba, 0xc2, 0xc4, 0xc5, 0xc6].includes(opcode2)) {
      decodeModRm();
      skip(8);
      mnemonic = `op0f${opcode2.toString(16)}`;
    } else {
      decodeModRm();
      mnemonic = `op0f${opcode2.toString(16)}`;
    }
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    skip();
    mnemonic = 'mov';
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    skip(8);
    mnemonic = 'mov';
  } else if (
    (opcode >= 0x40 && opcode <= 0x5f)
    || opcode === 0x90
    || (opcode >= 0x91 && opcode <= 0x97)
    || (opcode >= 0xf8 && opcode <= 0xfd)
    || [0x60, 0x61, 0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f, 0xc3, 0xc8, 0xc9, 0xcb, 0xcc, 0xce, 0xcf].includes(opcode)
  ) {
    mnemonic = `op${opcode.toString(16)}`;
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    const displacement = sign8(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jcc';
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    skip(8);
    mnemonic = 'arithmetic';
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    skip();
    mnemonic = 'arithmetic';
  } else if (opcode <= 0x3b && (opcode & 7) < 6) {
    decodeModRm();
    mnemonic = 'arithmetic';
  } else if (opcode >= 0x80 && opcode <= 0x83) {
    decodeModRm();
    skip(opcode === 0x81 ? operandSize : 8);
    mnemonic = 'group1';
  } else if (opcode === 0x84 || opcode === 0x85) {
    decodeModRm();
    mnemonic = 'test';
  } else if (opcode === 0x86 || opcode === 0x87) {
    decodeModRm();
    mnemonic = 'xchg';
  } else if (opcode >= 0x88 && opcode <= 0x8b) {
    decodeModRm();
    mnemonic = 'mov';
  } else if (opcode === 0x8d) {
    decodeModRm();
    mnemonic = 'lea';
  } else if (opcode === 0x8f) {
    decodeModRm();
    mnemonic = 'pop';
  } else if (opcode === 0x68) {
    skip();
    mnemonic = 'push';
  } else if (opcode === 0x6a) {
    skip(8);
    mnemonic = 'push';
  } else if (opcode === 0x69) {
    decodeModRm();
    skip();
    mnemonic = 'imul';
  } else if (opcode === 0x6b) {
    decodeModRm();
    skip(8);
    mnemonic = 'imul';
  } else if (opcode === 0x63) {
    decodeModRm();
    mnemonic = 'arpl';
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    skip(32);
    mnemonic = 'mov';
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    skip(opcode === 0xa8 ? 8 : operandSize);
    mnemonic = 'test';
  } else if (opcode >= 0xa4 && opcode <= 0xaf) {
    mnemonic = 'string';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    decodeModRm();
    skip(8);
    mnemonic = 'shift';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    decodeModRm();
    mnemonic = 'shift';
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    decodeModRm();
    skip(opcode === 0xc6 ? 8 : operandSize);
    mnemonic = 'mov';
  } else if (opcode === 0xc2) {
    skip(16);
    mnemonic = 'ret';
  } else if (opcode === 0xcd) {
    skip(8);
    mnemonic = 'int';
  } else if (opcode === 0xe8 || opcode === 0xe9) {
    const displacement = buffer.readInt32LE(cursor);
    cursor += 4;
    target = imageBase + cursor + displacement;
    mnemonic = opcode === 0xe8 ? 'call' : 'jmp';
  } else if (opcode === 0xea) {
    skip(48);
    mnemonic = 'jmp';
  } else if (opcode === 0xeb) {
    const displacement = sign8(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jmp';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    const displacement = sign8(buffer[cursor]);
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'loop';
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const reg = decodeModRm();
    if (reg <= 1) skip(opcode === 0xf6 ? 8 : operandSize);
    mnemonic = 'unary';
  } else if (opcode === 0xfe || opcode === 0xff) {
    decodeModRm();
    mnemonic = 'group3';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    decodeModRm();
    mnemonic = 'x87';
  } else if (opcode <= 0x3f && (opcode & 7) >= 6) {
    mnemonic = `group${opcode.toString(16)}`;
  }
  if (!mnemonic) {
    return { length: 1, mnemonic: 'db', target: null };
  }
  return { length: Math.max(1, cursor - instructionStart), mnemonic, target };
}

const ZONED_IMAGE_BASE = 0x0804_8000;
function findContainingZonedSymbol(site) {
  let best = null;
  for (const symbol of zonedElf.symbols) {
    if (symbol.size === 0) continue;
    if (site >= symbol.value && site < symbol.value + symbol.size) {
      if (!best || symbol.size < best.size) best = symbol;
    }
  }
  return best;
}

function scanZonedCallsTo(targetAddresses) {
  const targetSet = new Set(targetAddresses);
  const bySite = new Map();
  for (const symbol of zonedElf.symbols) {
    if (!symbol.size) continue;
    let position = zonedElf.virtualAddressToFileOffset(symbol.value);
    const end = position + symbol.size;
    while (position < end) {
      const instruction = decodeInstruction(zoned, position, ZONED_IMAGE_BASE);
      const site = ZONED_IMAGE_BASE + position;
      if (instruction.mnemonic === 'call' && targetSet.has(instruction.target) && !bySite.has(site)) {
        const caller = findContainingZonedSymbol(site);
        bySite.set(site, {
          site,
          siteHex: hex(site),
          target: instruction.target,
          targetHex: hex(instruction.target),
          caller: caller ? `${caller.name}@${hex(caller.value)}` : null,
          bytesHex: zonedBytesAt(site, 5),
        });
      }
      position += instruction.length;
    }
  }
  return [...bySite.values()].sort((left, right) => left.site - right.site);
}

const EXPECTED_CALLS = Object.freeze({
  read_zone_bounds: {
    target: 0x080f_9300,
    sites: [0x0804_a773],
    callers: ['read_zone_data@0x0804a754'],
  },
  read_zonedata_table: {
    target: 0x0805_233c,
    sites: [0x0804_bc1b],
    callers: ['read_zone_data@0x0804a754'],
  },
  read_zoning_points: {
    target: 0x080e_57a0,
    sites: [0x0804_a783],
    callers: ['read_zone_data@0x0804a754'],
  },
  is_combined_zone: {
    target: 0x080e_6d34,
    sites: [0x0807_2e01, 0x0807_2f25],
    callers: ['adjust_current_zone_location@0x08072d34', 'adjust_current_zone_location_97@0x08072e40'],
  },
  get_player_split_zoneid: {
    target: 0x080e_6d84,
    sites: [0x0807_2e15, 0x0807_2f39],
    callers: ['adjust_current_zone_location@0x08072d34', 'adjust_current_zone_location_97@0x08072e40'],
  },
  get_zoneid_for_position: {
    target: 0x080e_6eb0,
    sites: [0x080e_0afb],
    callers: ['process_UpGetCharList@0x080e061c'],
  },
  get_zone_type: {
    target: 0x080e_6fd8,
    sites: [0x080e_5fdb, 0x080e_6ec1],
    callers: ['get_zone_ip_port@0x080e5fac', 'get_zoneid_for_position@0x080e6eb0'],
  },
  adjust_current_zone_location: {
    target: 0x0807_2d34,
    sites: [0x0807_3038],
    callers: ['GDoWhoList@0x08072f6c'],
  },
  adjust_current_zone_location_97: {
    target: 0x0807_2e40,
    sites: [0x0807_312c],
    callers: ['GDoWhoList97@0x0807305c'],
  },
  get_zoning_dest_zoneid: {
    target: 0x080e_5b88,
    sites: [0x0809_2dcd],
    callers: ['perform_localspawn@0x08092c04'],
  },
  system_msg_current_zone: {
    target: 0x080d_e1cc,
    sites: [0x0806_24fd, 0x0812_e74f, 0x0812_f015],
    callers: [
      'tick_castle_manage@0x0806240c',
      'change_castle_nation@0x0812e218',
      'process_castle_claim@0x0812ee68',
    ],
  },
  reset_zonestatus: {
    target: 0x0805_eccc,
    sites: [0x0805_efe1, 0x0805_f175, 0x0805_faa4, 0x0806_0241],
    callers: [
      'handle_up_output@0x0805ef70',
      'handle_up_input@0x0805f104',
      'old_game_loop@0x0805f98c',
      'old_game_loop@0x0805f98c',
    ],
  },
  report_zonestatus: {
    target: 0x0805_ed34,
    sites: [0x0805_f1a8, 0x0805_f3c1, 0x0805_f567, 0x0805_fabd, 0x0806_3cc4, 0x0806_4361],
    callers: [
      'shutdown_zone@0x0805f18c',
      'game_loop@0x0805f2a4',
      'game_loop@0x0805f2a4',
      'old_game_loop@0x0805f98c',
      'interpret_and_execute_eventeffect@0x080639ec',
      'check_and_process_closing_zone@0x080642cc',
    ],
  },
});

const directCallEvidence = {};
for (const [id, spec] of Object.entries(EXPECTED_CALLS)) {
  const hits = scanZonedCallsTo([spec.target]);
  assertJsonEqual(`calls.${id}.sites`, hits.map((hit) => hit.site), spec.sites);
  assertJsonEqual(`calls.${id}.callers`, hits.map((hit) => hit.caller), spec.callers);
  directCallEvidence[id] = hits;
}

const RAW_ANCHORS = Object.freeze([
  ['sql.zonedata.pointer', 0x0805_2352, '20191408'],
  ['sql.zoningpoint.pointer', 0x080e_57bd, 'e0671508'],
  ['combined.remainderCompare0x59', 0x080e_6d6f, '83f859'],
  ['split.blockDivisor100', 0x080e_6dda, 'c745f064000000'],
  ['split.tableStride0x30', 0x080e_6e70, '830030'],
  ['position.typeGateCall', 0x080e_6ec1, 'e812010000'],
  ['position.typeGateBranch', 0x080e_6ecb, '740b'],
  ['position.excludeX99', 0x080e_6f5c, '83f863'],
  ['type.recordOffset0x28', 0x080e_7011, '8b4028'],
  ['zoning.statusArray', 0x080e_5e18, 'ba80873e08'],
  ['zoning.targetStatusMustBe1', 0x080e_5e20, '803c1001'],
  ['zoning.statusMismatchSkip', 0x080e_5e24, '7522'],
  ['zoning.fallbackWritesZero', 0x080e_5e60, 'b800000000'],
  ['status.reset.limit599', 0x0805_ece0, '817dfc57020000'],
  ['status.reset.currentEqualsArg', 0x0805_ecff, '8a4508'],
  ['status.reset.writeArg', 0x0805_ed02, '88040a'],
  ['status.reset.writeZero', 0x0805_ed10, 'c6041000'],
  ['status.shutdown.arg0', 0x0805_f19a, '6a00'],
  ['status.closing.arg3', 0x0806_4353, '6a03'],
  ['status.zoneStatus.limit599', 0x0806_e220, '817df457020000'],
  ['status.zoneStatus.lowNibble', 0x0806_e255, '83e00f'],
  ['status.zoneStatus.lowWrite', 0x0806_e285, '880433'],
  ['status.zoneStatus.highNibble', 0x0806_e2c1, '25f0000000'],
  ['status.zoneStatus.highShift', 0x0806_e2c6, 'c0e804'],
  ['status.zoneStatus.highWrite', 0x0806_e2fc, '88041e'],
  ['status.zoneStatus.stride2', 0x0806_e317, '830002'],
  ['bounds.strncpyCall', 0x080f_9464, 'e8e70cf5ff'],
  ['bounds.strncpyLen480', 0x080f_9452, '68e0010000'],
  ['bounds.nameRow4', 0x080f_945a, '83c010'],
  ['bounds.globalNameDest', 0x080f_945f, '68e08b3e08'],
  ['enter.copy32', 0x080e_67ef, '6a20'],
  ['enter.globalNameSource', 0x080e_67f1, '68e08b3e08'],
  ['enter.strncpyCall', 0x080e_67fd, 'e84e39f6ff'],
  ['enter.strlenCall', 0x080e_680d, 'e82e36f6ff'],
]);

const rawAnchorEvidence = {};
for (const [id, address, expectedHex] of RAW_ANCHORS) {
  const actual = zonedBytesAt(address, expectedHex.length / 2);
  assertEqual(`anchor.${id}`, actual, expectedHex);
  rawAnchorEvidence[id] = { address: hex(address), bytesHex: actual };
}

check(
  'bounds.strncpy.targetIsStrncpy',
  zonedElf.symbols.some(
    (symbol) => symbol.name === 'strncpy@@GLIBC_2.0' && symbol.value === 0x0804_a150,
  ),
  'strncpy@@GLIBC_2.0@0x0804a150',
);
check(
  'enter.strlen.targetIsStrlen',
  zonedElf.symbols.some(
    (symbol) => symbol.name === 'strlen@@GLIBC_2.0' && symbol.value === 0x0804_9e40,
  ),
  'strlen@@GLIBC_2.0@0x08049e40',
);

const zonedStructure = {
  format: 'ELF32',
  class: 'ELFCLASS32',
  data: 'ELFDATA2LSB',
  type: 'ET_EXEC',
  machine: 'EM_386',
  entry: hex(zoned.readUInt32LE(24)),
  programHeaderCount: zoned.readUInt16LE(44),
  sectionCount: zoned.readUInt16LE(48),
  firstLoad: {
    virtualAddress: hex(firstLoad.virtualAddress),
    fileOffset: hex(firstLoad.fileOffset),
    fileSize: firstLoad.fileSize,
    memorySize: firstLoad.memorySize,
  },
  symbolCount: zonedElf.symbols.length,
};

// Client PE32 parsing and client-side zones.txt predicate/selector anchors.
function parsePe32(buffer) {
  check('pe.mz', buffer.toString('ascii', 0, 2) === 'MZ', buffer.subarray(0, 2).toString('ascii'));
  const peOffset = buffer.readUInt32LE(0x3c);
  check('pe.signature', buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0', 'PE\\0\\0');
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalHeader = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalHeader);
  const imageBase = buffer.readUInt32LE(optionalHeader + 28);
  const sectionTable = optionalHeader + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const header = sectionTable + index * 40;
    sections.push({
      name: buffer.toString('ascii', header, header + 8).replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(header + 8),
      virtualAddress: buffer.readUInt32LE(header + 12),
      rawSize: buffer.readUInt32LE(header + 16),
      rawPointer: buffer.readUInt32LE(header + 20),
    });
  }
  function virtualAddressToFileOffset(address) {
    const rva = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (rva >= section.virtualAddress && rva < section.virtualAddress + span) {
        const offset = section.rawPointer + (rva - section.virtualAddress);
        if (offset < section.rawPointer + section.rawSize) return offset;
      }
    }
    throw new Error(`PE VA ${hex(address)} is not file-backed`);
  }
  return { peOffset, machine, sectionCount, optionalHeaderSize, magic, imageBase, sections, virtualAddressToFileOffset };
}

const clientPe = parsePe32(client);
assertEqual('pe.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.optional.magicPE32', clientPe.magic, 0x10b);
assertEqual('pe.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.sectionCount', clientPe.sectionCount, 5);

function clientSlice(address, size) {
  const offset = clientPe.virtualAddressToFileOffset(address);
  return client.subarray(offset, offset + size);
}

const CLIENT_FUNCTIONS = Object.freeze([
  ['flag_bit0_getter', 0x0058_7040, 24, 'da02c6657945c0a33d36f16908344f75c8bd9d72af2be927674b924985947660'],
  ['flag_bit1_getter', 0x0058_7060, 26, '4524e3b10235cc76b3f3e2bd2db88ff46a19e04d2f0378d93194c6c5f52c879d'],
  ['flag_bit2_getter', 0x0058_7080, 27, 'e354060e7feefeb9f6786089c791b0460bd04df734a2225e98811a95cd31ca7e'],
  ['flag_bit3_getter', 0x0058_70a0, 27, '3980aba2283c4d9348d9c69ff95c43c1d6fe99dd20d7b5bc039cdda05117b8e3'],
  ['zone_selector', 0x0058_70c0, 104, 'b2b1f8194df58be471f07967037f30af9012310f48b43cf88d2a43f46a3d6d32'],
]);
const clientFunctionEvidence = [];
for (const [name, address, size, expectedSha] of CLIENT_FUNCTIONS) {
  const bytes = clientSlice(address, size);
  assertEqual(`clientFunction.${name}.sha256`, sha256(bytes), expectedSha);
  clientFunctionEvidence.push({
    name,
    address: hex(address),
    size,
    sha256: sha256(bytes),
    entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
  });
}

const CLIENT_ANCHORS = Object.freeze([
  ['zones.load.runtimeFlagBit1', 0x0058_6c8f, '80482201'],
  ['zones.load.runtimeFlagBit3', 0x0058_6ca5, '80482208'],
  ['zones.load.type1To2', 0x0058_6ccf, '80482202'],
  ['zones.load.type2To6', 0x0058_6ce4, '80482206'],
  ['zones.load.type3To4', 0x0058_6cf9, '80482204'],
  ['selector.recordStep0x2c', 0x0058_7103, '83c02c'],
  ['selector.tableEnd0x87341c', 0x0058_7107, '3d1c348700'],
  ['selector.flagsRequireBit1', 0x0058_70d2, 'f640fe02'],
  ['selector.xMinWord', 0x0058_70da, '668b08'],
  ['selector.xWidthWord', 0x0058_70e3, '668b6804'],
  ['selector.yMinWord', 0x0058_70ef, '668b4802'],
  ['selector.yHeightWord', 0x0058_70f9, '668b6806'],
  ['selector.lowerBoundInclusiveBranch', 0x0058_70dd, '3bce7722'],
  ['selector.upperBoundHalfOpenBranch', 0x0058_70e9, '3bf57316'],
  ['selector.noMatchReturnZero', 0x0058_7110, '33c05dc3'],
  ['flagBit0.and1', 0x0058_7055, '2401'],
  ['flagBit1.shiftAnd1', 0x0058_7075, 'd0e82401'],
  ['flagBit2.shiftAnd1', 0x0058_7095, 'c0e8022401'],
  ['flagBit3.shiftAnd1', 0x0058_70b5, 'c0e8032401'],
]);
const clientAnchorEvidence = {};
for (const [id, address, expectedHex] of CLIENT_ANCHORS) {
  const actual = clientSlice(address, expectedHex.length / 2).toString('hex');
  assertEqual(`clientAnchor.${id}`, actual, expectedHex);
  clientAnchorEvidence[id] = { address: hex(address), bytesHex: actual };
}

// ---------------------------------------------------------------------------
// Frozen table parsing
// ---------------------------------------------------------------------------

const zoneDataTable = readLegacyTableBuffers(
  inputBuffers.zoneDataFrm,
  inputBuffers.zoneDataMyd,
);
const zoningPointTable = readLegacyTableBuffers(
  inputBuffers.zoningPointFrm,
  inputBuffers.zoningPointMyd,
);

assertEqual('zoneData.recordLength', zoneDataTable.recordLength, 341);
assertEqual('zoneData.physicalRows', zoneDataTable.physicalRowCount, 55);
assertEqual('zoneData.activeRows', zoneDataTable.rows.length, 55);
assertEqual('zoneData.columnCount', zoneDataTable.columns.length, 23);
assertEqual('zoningPoint.recordLength', zoningPointTable.recordLength, 63);
assertEqual('zoningPoint.physicalRows', zoningPointTable.physicalRowCount, 110);
assertEqual('zoningPoint.activeRows', zoningPointTable.rows.length, 110);
assertEqual('zoningPoint.columnCount', zoningPointTable.columns.length, 17);

const ZONEDATA_COLUMNS = [
  'ZoneID', 'GameID', 'Name', 'ShortName', 'exp_mod', 'IP', 'Port',
  'x_min', 'y_min', 'x_max', 'y_max', 'Mode', 'MuxIP', 'MuxPort',
  'NetdIP', 'NetdPort', 'Type', 'Motd', 'x_org', 'y_org', 'z_org',
  'Nation', 'is_belong',
];
assertJsonEqual(
  'zoneData.columns',
  zoneDataTable.columns.map((column) => column.name),
  ['ZoneID', 'GameID', 'Name', 'ShortName', 'exp_mod', 'IP', 'Port', 'x_min', 'y_min', 'x_max', 'y_max', 'Mode', 'MuxIP', 'MuxPort', 'NetdIP', 'NetdPort', 'Type', 'Motd', 'x_org', 'y_org', 'z_org', 'Nation', 'is_belong'],
);
assertJsonEqual(
  'zoningPoint.columns',
  zoningPointTable.columns.map((column) => column.name),
  ['ZoneID', 'GameID', 'ToZoneID', 'x_min', 'y_min', 'z_min', 'x_max', 'y_max', 'z_max', 'dx', 'dy', 'dz', 'dh', 'ZPID', 'need_itemid', 'need_itemtype', 'Priority'],
);
assertEqual('zoneData.zoneIdRecordOffset', zoneDataTable.columns.find((column) => column.name === 'ZoneID').recordPosition, 2);
assertEqual('zoneData.zoneIdDataOffset', zoneDataTable.columns.find((column) => column.name === 'ZoneID').dataOffset, 1);
const primaryMarkerOffset = inputBuffers.zoneDataFrm.indexOf(Buffer.from('PRIMARY', 'latin1'));
assertEqual('zoneData.frm.primaryMarkerOffset', primaryMarkerOffset, 0x1021);
check('zoneData.frm.primaryMarkerText', inputBuffers.zoneDataFrm.subarray(primaryMarkerOffset, primaryMarkerOffset + 7).toString('latin1') === 'PRIMARY', 'PRIMARY');

const physicalZoneRows = zoneDataTable.rows.map((row, physicalIndex) => {
  const record = inputBuffers.zoneDataMyd.subarray(
    physicalIndex * zoneDataTable.recordLength,
    (physicalIndex + 1) * zoneDataTable.recordLength,
  );
  assertEqual(`zoneData.row.${physicalIndex}.status`, record[0], 0xff);
  return {
    ...row,
    physicalIndex,
    sourceOffset: physicalIndex * zoneDataTable.recordLength,
    sourceStatusByte: record[0],
    sourceRecordSha256: sha256(record),
  };
});
const runtimeZoneRows = [...physicalZoneRows].sort((left, right) => left.ZoneID - right.ZoneID);
assertEqual('zoneData.uniqueIds', new Set(runtimeZoneRows.map((row) => row.ZoneID)).size, 55);
const physicalOrder = physicalZoneRows.map((row) => row.ZoneID);
const runtimeOrder = runtimeZoneRows.map((row) => row.ZoneID);
check('zoneData.physicalOrderDiffersFromRuntime', JSON.stringify(physicalOrder) !== JSON.stringify(runtimeOrder), `${physicalOrder.length} vs ${runtimeOrder.length}`);
check('zoneData.runtimeOrderAscending', runtimeOrder.every((id, index) => index === 0 || runtimeOrder[index - 1] < id), runtimeOrder.join(','));

const activeZoneText = inputBuffers.activeZoneList.toString('utf8');
const activeMatch = activeZoneText.match(/^ZONES="(?<zones>[^"]+)"/m);
if (!activeMatch?.groups?.zones) throw new Error('zone_list/test does not contain ZONES assignment');
const activeZoneTokens = activeMatch.groups.zones
  .trim()
  .split(/\s+/)
  .filter(Boolean);
assertEqual('activeZones.rawTokenCount', activeZoneTokens.length, 18);
assertEqual('activeZones.placeholder000', activeZoneTokens[0], '000');
const activeZoneIds = activeZoneTokens
  .filter((token) => token !== '000')
  .map((token) => {
    const numeric = Number(token);
    if (!Number.isInteger(numeric) || numeric <= 0) {
      throw new Error(`invalid active zone token: ${token}`);
    }
    return numeric;
  });
assertEqual('activeZones.count', activeZoneIds.length, 17);
assertJsonEqual(
  'activeZones.ids',
  activeZoneIds,
  [120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410, 499, 599, 520],
);
const activeZoneSet = new Set(activeZoneIds);
const parentIds = [199, 299, 399, 499, 599];
const parentSet = new Set(parentIds);

const zonesText = new TextDecoder('gbk').decode(inputBuffers.zonesText);
const zoneLines = zonesText.replace(/^\uFEFF/, '').split(/\r?\n/);
const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
const clientZoneRows = [];
for (let lineIndex = 0; lineIndex < zoneLines.length;) {
  if (!zoneLines[lineIndex].trim()) {
    lineIndex += 1;
    continue;
  }
  const idLine = zoneLines[lineIndex];
  if (!idLine.startsWith('#')) throw new Error(`zones.txt line ${lineIndex + 1} is not #ZoneID`);
  const zoneId = Number(idLine.slice(1));
  const name = zoneLines[lineIndex + 1] ?? '';
  const flagLine = zoneLines[lineIndex + 2] ?? '';
  const typeLine = zoneLines[lineIndex + 3] ?? '';
  const originLine = zoneLines[lineIndex + 4] ?? '';
  const sizeLine = zoneLines[lineIndex + 5] ?? '';
  const [xMin, yMin] = originLine.trim().split(/\s+/).map(Number);
  const [width, height] = sizeLine.trim().split(/\s+/).map(Number);
  const type = Number.parseInt(typeLine[0] ?? '', 10);
  if (!Number.isInteger(zoneId) || ![xMin, yMin, width, height].every(Number.isInteger) || !PE_TYPE_BITS.has(type)) {
    throw new Error(`zones.txt parse failure: ${idLine}`);
  }
  const flags = (flagLine[0] === '1' ? 1 : 0) | (flagLine[2] === '1' ? 8 : 0);
  const typeBits = PE_TYPE_BITS.get(type);
  clientZoneRows.push({
    recordOrder: clientZoneRows.length,
    recordOffset: clientZoneRows.length * 44,
    zoneId,
    name,
    flagLine,
    typeLine,
    type,
    flags,
    typeBits,
    runtimeFlags: flags | typeBits,
    xMin,
    yMin,
    width,
    height,
    xMaxExclusive: xMin + width,
    yMaxExclusive: yMin + height,
    active17: activeZoneSet.has(zoneId),
  });
  lineIndex += 6;
}
assertEqual('zonesText.recordCount', clientZoneRows.length, 49);
assertEqual('zonesText.uniqueIds', new Set(clientZoneRows.map((row) => row.zoneId)).size, 49);
const clientZoneById = new Map(clientZoneRows.map((row) => [row.zoneId, row]));
const runtimeZoneById = new Map(runtimeZoneRows.map((row) => [row.ZoneID, row]));
const activeListRank = new Map(activeZoneIds.map((id, index) => [id, index]));

const contentZoneData = new Map((content.zoneData ?? []).map((zone) => [zone.zoneId, zone]));
assertEqual('content.zoneData.count', contentZoneData.size, 55);
for (const row of runtimeZoneRows) {
  const contentRow = contentZoneData.get(row.ZoneID);
  check(`content.zoneData.${row.ZoneID}.present`, Boolean(contentRow), contentRow ? 'present' : 'missing');
  if (contentRow) {
    const boundDeltas = {
      minX: contentRow.bounds.minX - row.x_min,
      minY: contentRow.bounds.minY - row.y_min,
      maxX: contentRow.bounds.maxX - row.x_max,
      maxY: contentRow.bounds.maxY - row.y_max,
    };
    check(
      `content.zoneData.${row.ZoneID}.bounds`,
      Object.values(boundDeltas).every((delta) => Math.abs(delta) <= 0.001),
      JSON.stringify({ bounds: contentRow.bounds, boundDeltas }),
    );
  }
}

const rawZoningRows = zoningPointTable.rows.map((row, physicalIndex) => {
  const record = inputBuffers.zoningPointMyd.subarray(
    physicalIndex * zoningPointTable.recordLength,
    (physicalIndex + 1) * zoningPointTable.recordLength,
  );
  assertEqual(`zoningPoint.row.${physicalIndex}.status`, record[0], 0xff);
  const jsonRow = zoningPointsJson.records[physicalIndex];
  const comparableFields = [
    'ZoneID', 'GameID', 'ToZoneID', 'x_min', 'y_min', 'z_min', 'x_max', 'y_max',
    'z_max', 'dx', 'dy', 'dz', 'dh', 'ZPID', 'need_itemid', 'need_itemtype', 'Priority',
  ];
  for (const field of comparableFields) {
    assertEqual(
      `zoningPoint.row.${physicalIndex}.${field}`,
      row[field],
      jsonRow[field],
    );
  }
  assertEqual(`zoningPoint.row.${physicalIndex}.jsonPhysicalIndex`, jsonRow.sourcePhysicalIndex, physicalIndex);
  assertEqual(`zoningPoint.row.${physicalIndex}.jsonOffset`, jsonRow.sourceOffset, physicalIndex * 63);
  assertEqual(`zoningPoint.row.${physicalIndex}.jsonSha`, jsonRow.sourceRecordSha256, sha256(record));
  return {
    ...row,
    sourcePhysicalIndex: physicalIndex,
    sourceOffset: physicalIndex * 63,
    sourceStatusByte: record[0],
    sourceRecordSha256: sha256(record),
    needItemTypeLabel: row.need_itemtype === 1 ? 'storage' : row.need_itemtype === 2 ? 'disappear' : 'unknown',
  };
});
assertEqual('zoningPoint.uniqueZpid', new Set(rawZoningRows.map((row) => row.ZPID)).size, 110);

// ---------------------------------------------------------------------------
// Pure data model for server split/position resolvers and boundary enumeration
// ---------------------------------------------------------------------------

const toZoneModel = (row) => ({
  ZoneID: row.ZoneID,
  x_min: row.x_min,
  y_min: row.y_min,
  x_max: row.x_max,
  y_max: row.y_max,
  Type: row.Type,
});
const runtimeModelRows = runtimeZoneRows.map(toZoneModel);
const physicalModelRows = physicalZoneRows.map(toZoneModel);
const runtimeModelById = new Map(runtimeModelRows.map((row) => [row.ZoneID, row]));

function pointInInclusiveBounds(row, x, y) {
  return x >= row.x_min && x <= row.x_max && y >= row.y_min && y <= row.y_max;
}
function pointInInclusiveBox3(row, x, y, z) {
  return (
    x >= row.x_min && x <= row.x_max
    && y >= row.y_min && y <= row.y_max
    && z >= row.z_min && z <= row.z_max
  );
}
function isCombinedZone(zoneId) {
  return ((zoneId % 100) > 89) ? 1 : 0;
}
function resolveSplitZone(zoneId, x, y, order = runtimeModelRows) {
  if (!isCombinedZone(zoneId)) return zoneId;
  const blockStart = Math.floor(zoneId / 100) * 100;
  for (const candidate of order) {
    if (candidate.ZoneID >= zoneId) continue;
    if (candidate.ZoneID < blockStart) continue;
    if (pointInInclusiveBounds(candidate, x, y)) return candidate.ZoneID;
  }
  return zoneId;
}
function lookupZoneType(zoneId, order = runtimeModelRows) {
  return order.find((row) => row.ZoneID === zoneId)?.Type ?? 0;
}
function resolvePositionZone(zoneId, x, y, order = runtimeModelRows) {
  if (lookupZoneType(zoneId, order) !== 0) return zoneId;
  for (const candidate of order) {
    if (Math.floor(candidate.ZoneID / 100) !== Math.floor(zoneId / 100)) continue;
    if ((candidate.ZoneID % 100) === 99) continue;
    if (pointInInclusiveBounds(candidate, x, y)) return candidate.ZoneID;
  }
  return zoneId;
}

const SERVER_FIXTURES = Object.freeze([
  ['combined.boundary89', false, isCombinedZone(89) === 1],
  ['combined.boundary90', true, isCombinedZone(90) === 1],
  ['combined.parent199', true, isCombinedZone(199) === 1],
  ['combined.parent499', true, isCombinedZone(499) === 1],
  ['combined.child420', false, isCombinedZone(420) === 1],
  ['split.499.410Interior', 410, resolveSplitZone(499, 12500, 27500)],
  ['split.499.410BottomBoundary400', 400, resolveSplitZone(499, 10000, 25000)],
  ['split.499.leftBoundary403', 403, resolveSplitZone(499, 10000, 25001)],
  ['split.499.leftUpper410', 410, resolveSplitZone(499, 10000, 28001)],
  ['split.499.rightBoundary407', 407, resolveSplitZone(499, 15000, 27500)],
  ['split.499.rightUpper410', 410, resolveSplitZone(499, 15000, 27501)],
  ['split.199.120ShadowedBy100', 100, resolveSplitZone(199, -3106.7750244140625, 45837.6015625)],
  ['split.199.121ShadowedBy101', 101, resolveSplitZone(199, -7418.125, 46131)],
  ['split.199.131LeftEdgeWins', 131, resolveSplitZone(199, -10000, 47501)],
  ['split.199.131RightEdgeLostTo100', 100, resolveSplitZone(199, -5000, 47501)],
  ['split.199.122OutsideParentWins', 122, resolveSplitZone(199, 13500, 5500)],
  ['split.299.221OnlyUpperRight', 221, resolveSplitZone(299, 6001, 6001)],
  ['split.299.221LeftBoundaryLost204', 204, resolveSplitZone(299, 6000, 6001)],
  ['split.299.221BottomBoundaryLost203', 203, resolveSplitZone(299, 6001, 6000)],
  ['split.299.220ShadowedBy200', 200, resolveSplitZone(299, -2436, 8920.5)],
  ['split.299.222ShadowedBy202', 202, resolveSplitZone(299, 15078.5, 7378.5)],
  ['split.399.321OutsideParentWins', 321, resolveSplitZone(399, 37500, 19999)],
  ['split.399.321AtParentEdgeLost303', 303, resolveSplitZone(399, 37500, 20000)],
  ['split.399.322OutsideParentWins', 322, resolveSplitZone(399, 13500, 5500)],
  ['split.599.520OutsideParentEastWins', 520, resolveSplitZone(599, -9999, 3000)],
  ['split.599.520ParentBoundaryLost501', 501, resolveSplitZone(599, -10000, 3000)],
  ['split.599.520ParentInteriorLost501', 501, resolveSplitZone(599, -12363.5, 3886.5)],
  ['position.499.sameAsSplit', 410, resolvePositionZone(499, 12500, 27500)],
  ['position.499.bottomBoundary400', 400, resolvePositionZone(499, 10000, 25000)],
  ['position.typeGate120', 120, resolvePositionZone(120, 12500, 27500)],
  ['position.typeGate121', 121, resolvePositionZone(121, -3106, 45837)],
  ['position.typeGateParent199Scans', 100, resolvePositionZone(199, -3106.7750244140625, 45837.6015625)],
  ['physicalOrder.499.410WitnessReturns420', 420, resolveSplitZone(499, 12500, 27500, physicalModelRows)],
  ['runtimeOrder.499.410WitnessReturns410', 410, resolveSplitZone(499, 12500, 27500, runtimeModelRows)],
]);
for (const [id, expected, actual] of SERVER_FIXTURES) {
  assertEqual(`fixture.${id}`, actual, expected);
}

function rectangleArea(rect) {
  return Math.max(0, rect.maxX - rect.minX) * Math.max(0, rect.maxY - rect.minY);
}
function rectFromZone(row) {
  return { minX: row.x_min, minY: row.y_min, maxX: row.x_max, maxY: row.y_max };
}
function intersectionRect(left, right) {
  const minX = Math.max(left.minX, right.minX);
  const minY = Math.max(left.minY, right.minY);
  const maxX = Math.min(left.maxX, right.maxX);
  const maxY = Math.min(left.maxY, right.maxY);
  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY };
}
function geometryRelation(child, parent, epsilon = 1e-6) {
  const inside = (
    child.x_min >= parent.x_min - epsilon
    && child.y_min >= parent.y_min - epsilon
    && child.x_max <= parent.x_max + epsilon
    && child.y_max <= parent.y_max + epsilon
  );
  const intersection = intersectionRect(rectFromZone(child), rectFromZone(parent));
  if (inside) return 'contained';
  if (!intersection || rectangleArea(intersection) === 0) return 'disjoint';
  return 'partial';
}
function axisAtoms(values) {
  const sorted = [...new Set(values)].sort((left, right) => left - right);
  const atoms = [];
  for (let index = 0; index < sorted.length; index += 1) {
    atoms.push({
      kind: 'point',
      low: sorted[index],
      high: sorted[index],
      representative: sorted[index],
      measure: 0,
    });
    if (index + 1 < sorted.length) {
      const next = sorted[index + 1];
      atoms.push({
        kind: 'interval',
        low: sorted[index],
        high: next,
        representative: (sorted[index] + next) / 2,
        measure: next - sorted[index],
      });
    }
  }
  return atoms;
}
function enumerateResolutionRegion(region, candidates, fallbackZoneId, order = candidates) {
  const xAtoms = axisAtoms([
    region.minX,
    region.maxX,
    ...candidates.flatMap((row) => [row.x_min, row.x_max]),
  ]);
  const yAtoms = axisAtoms([
    region.minY,
    region.maxY,
    ...candidates.flatMap((row) => [row.y_min, row.y_max]),
  ]);
  const winners = new Map();
  let totalArea = 0;
  for (const xAtom of xAtoms) {
    if (xAtom.representative < region.minX || xAtom.representative > region.maxX) continue;
    for (const yAtom of yAtoms) {
      if (yAtom.representative < region.minY || yAtom.representative > region.maxY) continue;
      const area = xAtom.measure * yAtom.measure;
      const winnerRow = order.find((row) => pointInInclusiveBounds(row, xAtom.representative, yAtom.representative));
      const winner = winnerRow?.ZoneID ?? fallbackZoneId;
      let entry = winners.get(winner);
      if (!entry) {
        entry = {
          zoneId: winner,
          area: 0,
          representativeWitness: null,
          atomCount: 0,
          pointAtomCount: 0,
          intervalAtomCount: 0,
        };
        winners.set(winner, entry);
      }
      entry.atomCount += 1;
      if (xAtom.kind === 'point' || yAtom.kind === 'point') {
        entry.pointAtomCount += 1;
      } else {
        entry.intervalAtomCount += 1;
      }
      if (area > 0) {
        entry.area += area;
        totalArea += area;
        if (
          !entry.representativeWitness
          || area > entry.representativeWitness.cellArea
        ) {
          entry.representativeWitness = {
            x: normalizeNumber(xAtom.representative),
            y: normalizeNumber(yAtom.representative),
            cellArea: normalizeNumber(area),
            xAtom: xAtom.kind,
            yAtom: yAtom.kind,
          };
        }
      }
    }
  }
  return {
    region,
    totalPositiveMeasureArea: normalizeNumber(totalArea),
    winners: [...winners.values()]
      .map((entry) => ({
        ...entry,
        area: normalizeNumber(entry.area),
        shareOfRegion: totalArea > 0 ? round(entry.area / totalArea, 9) : 0,
        positiveMeasure: entry.area > 0,
        boundaryOnly: entry.area === 0,
      }))
      .sort((left, right) => right.area - left.area || left.zoneId - right.zoneId),
  };
}

// ---------------------------------------------------------------------------
// ZoningPoint graph and status/target resolver model
// ---------------------------------------------------------------------------

const activeDirectedRows = rawZoningRows.filter(
  (row) => activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID),
);
assertEqual('activeGraph.directedRows', activeDirectedRows.length, 34);
const activeUndirectedEdges = new Map();
for (const row of activeDirectedRows) {
  const key = [row.ZoneID, row.ToZoneID].sort((a, b) => a - b).join('-');
  if (!activeUndirectedEdges.has(key)) activeUndirectedEdges.set(key, []);
  activeUndirectedEdges.get(key).push(row.ZPID);
}
assertEqual('activeGraph.undirectedEdges', activeUndirectedEdges.size, 17);
for (const [key, zpids] of activeUndirectedEdges) {
  const zones = key.split('-').map(Number);
  const forward = activeDirectedRows.some((row) => row.ZoneID === zones[0] && row.ToZoneID === zones[1]);
  const reverse = activeDirectedRows.some((row) => row.ZoneID === zones[1] && row.ToZoneID === zones[0]);
  check(`activeGraph.${key}.bidirectional`, forward && reverse, `${zpids.join(',')}`);
}

const old5Rows = rawZoningRows.filter(
  (row) => parentSet.has(row.ZoneID) && parentSet.has(row.ToZoneID),
);
assertEqual('old5.bothEndpoints', old5Rows.length, 12);
assertEqual('old5.eitherEndpoint', rawZoningRows.filter((row) => parentSet.has(row.ZoneID) || parentSet.has(row.ToZoneID)).length, 32);
assertEqual('old5.sourceEndpoint', rawZoningRows.filter((row) => parentSet.has(row.ZoneID)).length, 22);
assertEqual('old5.destinationEndpoint', rawZoningRows.filter((row) => parentSet.has(row.ToZoneID)).length, 22);

const legacy30Ids = [
  100, 101, 102, 103, 104,
  200, 201, 202, 203, 204,
  300, 301, 302, 303, 304,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
  500, 501, 502, 503,
];
const legacy30Set = new Set(legacy30Ids);
const legacy30Rows = rawZoningRows.filter(
  (row) => legacy30Set.has(row.ZoneID) && legacy30Set.has(row.ToZoneID),
);
assertEqual('legacy30.bothEndpointsRows', legacy30Rows.length, 62);
assertEqual('legacy30.sourceRows', rawZoningRows.filter((row) => legacy30Set.has(row.ZoneID)).length, 62);
assertEqual('legacy30.destinationRows', rawZoningRows.filter((row) => legacy30Set.has(row.ToZoneID)).length, 62);
assertEqual('legacy30.eitherRows', rawZoningRows.filter((row) => legacy30Set.has(row.ZoneID) || legacy30Set.has(row.ToZoneID)).length, 62);
assertEqual('legacy30.410Rows', rawZoningRows.filter((row) => row.ZoneID === 410 || row.ToZoneID === 410).length, 6);
assertJsonEqual(
  'legacy30.zeroIncidentIds',
  legacy30Ids.filter(
    (zoneId) => !rawZoningRows.some((row) => row.ZoneID === zoneId || row.ToZoneID === zoneId),
  ),
  [201, 202, 203],
);

const tickets = rawZoningRows.filter((row) => row.need_itemid !== 0);
assertJsonEqual(
  'tickets.zpids',
  tickets.map((row) => row.ZPID).sort((a, b) => a - b),
  [111, 112],
);
for (const row of tickets) {
  assertEqual(`ticket.${row.ZPID}.type`, row.need_itemtype, 2);
  assertEqual(`ticket.${row.ZPID}.label`, row.needItemTypeLabel, 'disappear');
}
check('tickets.item2030', content.itemDefinitions?.some((item) => item.id === 2030), '2030');
check('tickets.item2031', content.itemDefinitions?.some((item) => item.id === 2031), '2031');
assertEqual('tickets.othersZero', rawZoningRows.filter((row) => row.need_itemid === 0).length, 108);
assertEqual(
  'tickets.nonStorageAmongZeroId',
  rawZoningRows.filter((row) => row.need_itemid === 0 && row.need_itemtype !== 1).length,
  0,
);

const zoningPointRowsSortedBySource = new Map();
for (const row of rawZoningRows) {
  if (!zoningPointRowsSortedBySource.has(row.ZoneID)) zoningPointRowsSortedBySource.set(row.ZoneID, []);
  zoningPointRowsSortedBySource.get(row.ZoneID).push(row);
}
for (const rows of zoningPointRowsSortedBySource.values()) {
  rows.sort((left, right) => left.Priority - right.Priority || left.ZPID - right.ZPID);
  check(`zoningPoint.source.${rows[0].ZoneID}.limit10`, rows.length <= 10, rows.length);
}

function zoningBoxesOverlap(left, right) {
  return (
    left.x_min <= right.x_max && right.x_min <= left.x_max
    && left.y_min <= right.y_max && right.y_min <= left.y_max
    && left.z_min <= right.z_max && right.z_min <= left.z_max
  );
}
const zoningRowsByZpid = [...rawZoningRows].sort((left, right) => left.ZPID - right.ZPID);
const sameSourceSamePriorityOverlaps = [];
for (let leftIndex = 0; leftIndex < zoningRowsByZpid.length; leftIndex += 1) {
  for (let rightIndex = leftIndex + 1; rightIndex < zoningRowsByZpid.length; rightIndex += 1) {
    const left = zoningRowsByZpid[leftIndex];
    const right = zoningRowsByZpid[rightIndex];
    if (left.ZoneID !== right.ZoneID || left.Priority !== right.Priority) continue;
    if (!zoningBoxesOverlap(left, right)) continue;
    sameSourceSamePriorityOverlaps.push({
      ZoneID: left.ZoneID,
      priority: left.Priority,
      leftZPID: left.ZPID,
      leftToZoneID: left.ToZoneID,
      rightZPID: right.ZPID,
      rightToZoneID: right.ToZoneID,
    });
  }
}
assertEqual('zoningPoint.sameSourceSamePriorityOverlaps', sameSourceSamePriorityOverlaps.length, 8);
const old5SameSourceSamePriorityOverlaps = sameSourceSamePriorityOverlaps.filter((entry) =>
  parentSet.has(entry.ZoneID),
);
assertEqual('zoningPoint.old5SameSourceSamePriorityOverlaps', old5SameSourceSamePriorityOverlaps.length, 0);

function resolveZoningDestination(sourceZoneId, x, y, z, statuses, rowsOverride = null) {
  const rows = rowsOverride
    ?? [...(zoningPointRowsSortedBySource.get(sourceZoneId) ?? [])];
  const ordered = [...rows].sort((left, right) => left.Priority - right.Priority || left.ZPID - right.ZPID);
  const trace = [];
  for (const row of ordered) {
    const boundsMatch = pointInInclusiveBox3(row, x, y, z);
    const targetStatus = statuses[row.ToZoneID] ?? 0;
    const accepted = boundsMatch && targetStatus === 1;
    trace.push({
      ZPID: row.ZPID,
      ToZoneID: row.ToZoneID,
      Priority: row.Priority,
      boundsMatch,
      targetStatus,
      accepted,
    });
    if (accepted) {
      return {
        destinationZoneId: row.ToZoneID,
        selectedZPID: row.ZPID,
        delta: { dx: row.dx, dy: row.dy, dz: row.dz, dh: row.dh },
        sourceZoneId,
        trace,
      };
    }
  }
  return {
    destinationZoneId: sourceZoneId,
    selectedZPID: null,
    delta: { dx: 0, dy: 0, dz: 0, dh: 0 },
    sourceZoneId,
    trace,
  };
}

const statusFixtureStatuses = {
  120: 1,
  199: 1,
  599: 1,
  403: 1,
};
const zoningFixtures = {
  activeTicketless199To120Status1: resolveZoningDestination(
    199, -3106.7750244140625, 45837.6015625, 0, statusFixtureStatuses,
  ),
  activeTarget599Status1AtZpid112: resolveZoningDestination(
    199, -3423.199951171875, 41613.900390625, -145, statusFixtureStatuses,
  ),
  activeTarget599Status0AtZpid112: resolveZoningDestination(
    199, -3423.199951171875, 41613.900390625, -145, { 199: 1 },
  ),
  activeTarget599Status3AtZpid112: resolveZoningDestination(
    199, -3423.199951171875, 41613.900390625, -145, { 199: 1, 599: 3 },
  ),
  inactiveTarget403Status1StillEligibleAtZpid62: resolveZoningDestination(
    410, 8725, 27500, 1750, { 403: 1 },
  ),
  inactiveTarget403Status0AtZpid62: resolveZoningDestination(
    410, 8725, 27500, 1750, { 410: 1 },
  ),
  globalZpid112: rawZoningRows.find((row) => row.ZPID === 112),
  globalZpid111: rawZoningRows.find((row) => row.ZPID === 111),
  globalZpid110: rawZoningRows.find((row) => row.ZPID === 110),
};
assertEqual('fixture.zoning.120Status1Destination', zoningFixtures.activeTicketless199To120Status1.destinationZoneId, 120);
assertEqual('fixture.zoning.120Status1Zpid', zoningFixtures.activeTicketless199To120Status1.selectedZPID, 35);
assertEqual('fixture.zoning.599Status1Destination', zoningFixtures.activeTarget599Status1AtZpid112.destinationZoneId, 599);
assertEqual('fixture.zoning.599Status0Fallback', zoningFixtures.activeTarget599Status0AtZpid112.destinationZoneId, 199);
assertEqual('fixture.zoning.599Status3Fallback', zoningFixtures.activeTarget599Status3AtZpid112.destinationZoneId, 199);
assertEqual('fixture.zoning.410To403Status1NoActiveWhitelist', zoningFixtures.inactiveTarget403Status1StillEligibleAtZpid62.destinationZoneId, 403);
assertEqual('fixture.zoning.410To403Status0Fallback', zoningFixtures.inactiveTarget403Status0AtZpid62.destinationZoneId, 410);
assertEqual(
  'fixture.zoning.status3Skipped',
  zoningFixtures.activeTarget599Status3AtZpid112.trace.find((entry) => entry.ZPID === 112)?.targetStatus,
  3,
);

const syntheticPriorityRows = [
  {
    ZPID: 9002,
    Priority: 2,
    ToZoneID: 902,
    x_min: 0, x_max: 10, y_min: 0, y_max: 10, z_min: -10, z_max: 10,
    dx: 2, dy: 2, dz: 2, dh: 2,
  },
  {
    ZPID: 9001,
    Priority: 1,
    ToZoneID: 901,
    x_min: 0, x_max: 10, y_min: 0, y_max: 10, z_min: -10, z_max: 10,
    dx: 1, dy: 1, dz: 1, dh: 1,
  },
];
const syntheticPriorityFirst = resolveZoningDestination(10, 5, 5, 0, { 901: 1, 902: 1 }, syntheticPriorityRows);
const syntheticPrioritySkip = resolveZoningDestination(10, 5, 5, 0, { 901: 0, 902: 1 }, syntheticPriorityRows);
assertEqual('fixture.priority.firstSelectsPriority1', syntheticPriorityFirst.selectedZPID, 9001);
assertEqual('fixture.priority.skipSelectsPriority2', syntheticPrioritySkip.selectedZPID, 9002);
const realZpid99 = rawZoningRows.find((row) => row.ZPID === 99);
check(
  'zoningPoint.realPriority2IsNotSameBoxAsPriority1',
  zoningFixtures.globalZpid110.x_min !== realZpid99.x_min
    || zoningFixtures.globalZpid110.x_max !== realZpid99.x_max
    || zoningFixtures.globalZpid110.y_min !== realZpid99.y_min
    || zoningFixtures.globalZpid110.y_max !== realZpid99.y_max,
  'ZPID110 and ZPID99 have distinct trigger AABBs',
);

// ---------------------------------------------------------------------------
// Split-resolution group construction
// ---------------------------------------------------------------------------

const labelForMode = (raw) => (raw === 1 ? 'nonPK' : raw === 2 ? 'PK' : `unknown:${raw}`);
const labelForNation = (raw) => ({ 0: 'none', 1: 'gerenia', 2: 'esfargo', 3: 'elrunie', 4: 'warfield' }[raw] ?? `unknown:${raw}`);
const classificationFor = (zoneId) => {
  if (parentSet.has(zoneId)) return 'combined_parent';
  if (activeZoneSet.has(zoneId)) return 'active_independent_district';
  if (legacy30Set.has(zoneId)) return 'inactive_legacy_region_candidate';
  return 'inactive_dormant_candidate';
};

const splitGroups = parentIds.map((parentId) => {
  const parentRow = runtimeZoneById.get(parentId);
  const blockStart = Math.floor(parentId / 100) * 100;
  const candidateRows = runtimeModelRows.filter((row) => row.ZoneID >= blockStart && row.ZoneID < parentId);
  const candidateIds = candidateRows.map((row) => row.ZoneID);
  const parentBounds = rectFromZone(parentRow);
  const runtimeParent = enumerateResolutionRegion(parentBounds, candidateRows, parentId, candidateRows);
  const physicalCandidates = physicalModelRows.filter((row) => row.ZoneID >= blockStart && row.ZoneID < parentId);
  const physicalParent = enumerateResolutionRegion(parentBounds, physicalCandidates, parentId, physicalCandidates);
  return {
    parentId,
    parentRow,
    candidateRows,
    candidateIds,
    runtimeParent,
    physicalParent,
  };
});

for (const group of splitGroups) {
  assertEqual(`split.${group.parentId}.candidateOrder`, JSON.stringify(group.candidateIds), JSON.stringify([...group.candidateIds].sort((a, b) => a - b)));
  const runtimeIds = new Set(group.runtimeParent.winners.filter((entry) => entry.positiveMeasure).map((entry) => entry.zoneId));
  const positionByWitness = [];
  for (const entry of group.runtimeParent.winners) {
    if (!entry.representativeWitness) continue;
    const { x, y } = entry.representativeWitness;
    const split = resolveSplitZone(group.parentId, x, y);
    const position = resolvePositionZone(group.parentId, x, y);
    positionByWitness.push({ zoneId: entry.zoneId, x, y, split, position });
    assertEqual(`split.${group.parentId}.winner.${entry.zoneId}.split`, split, entry.zoneId);
    assertEqual(`split.${group.parentId}.winner.${entry.zoneId}.position`, position, entry.zoneId);
  }
  check(
    `split.${group.parentId}.resolverAgreement`,
    positionByWitness.every((item) => item.split === item.position),
    `${positionByWitness.length} witnesses`,
  );
  check(
    `split.${group.parentId}.hasPositiveWinners`,
    runtimeIds.size >= 1,
    [...runtimeIds].join(','),
  );
  group.resolverAgreement = {
    allWitnessesEqual: positionByWitness.every((item) => item.split === item.position),
    checkedWitnesses: positionByWitness.length,
  };
}

const group499 = splitGroups.find((group) => group.parentId === 499);
const physical420 = group499.physicalParent.winners.find((entry) => entry.zoneId === 420);
const physical410 = group499.physicalParent.winners.find((entry) => entry.zoneId === 410);
const runtime410 = group499.runtimeParent.winners.find((entry) => entry.zoneId === 410);
const runtime420 = group499.runtimeParent.winners.find((entry) => entry.zoneId === 420);
assertEqual('physicalOrder.499.420Area', physical420?.area, 25_000_000);
assertEqual('physicalOrder.499.410AbsentOrZero', physical410?.area ?? 0, 0);
assertEqual('runtimeOrder.499.410Area', runtime410?.area, 25_000_000);
assertEqual('runtimeOrder.499.420AbsentOrZero', runtime420?.area ?? 0, 0);

function findWinner(enumeration, zoneId) {
  return enumeration.winners.find((entry) => entry.zoneId === zoneId) ?? null;
}

const childProfiles = [];
for (const group of splitGroups) {
  const parentRow = group.parentRow;
  for (const child of group.candidateRows) {
    const ownEnumeration = enumerateResolutionRegion(
      rectFromZone(child),
      group.candidateRows,
      group.parentId,
      group.candidateRows,
    );
    const insideEntry = findWinner(group.runtimeParent, child.ZoneID);
    const insideArea = insideEntry?.positiveMeasure ? insideEntry.area : 0;
    const ownPositiveArea = ownEnumeration.winners
      .filter((entry) => entry.positiveMeasure)
      .reduce((sum, entry) => sum + entry.area, 0);
    assertEqual(`child.${child.ZoneID}.ownArea`, ownPositiveArea, rectangleArea(rectFromZone(child)));
    const currentRow = runtimeZoneById.get(child.ZoneID);
    const clientRow = clientZoneById.get(child.ZoneID) ?? null;
    const outgoing = rawZoningRows.filter((row) => row.ZoneID === child.ZoneID).sort((a, b) => a.ZPID - b.ZPID);
    const incoming = rawZoningRows.filter((row) => row.ToZoneID === child.ZoneID).sort((a, b) => a.ZPID - b.ZPID);
    const activeOutgoing = outgoing.filter((row) => activeZoneSet.has(row.ToZoneID));
    const activeIncoming = incoming.filter((row) => activeZoneSet.has(row.ZoneID));
    const relation = geometryRelation(child, parentRow);
    const ownWinners = ownEnumeration.winners.map((entry) => ({
      zoneId: entry.zoneId,
      area: entry.area,
      positiveMeasure: entry.positiveMeasure,
      boundaryOnly: entry.boundaryOnly,
      representativeWitness: entry.representativeWitness,
    }));
    const positiveOwnWinners = ownWinners.filter((entry) => entry.positiveMeasure);
    const selfOwn = positiveOwnWinners.find((entry) => entry.zoneId === child.ZoneID) ?? null;
    const previousWinners = positiveOwnWinners.filter((entry) => entry.zoneId !== child.ZoneID);
    const fullyShadowed = !selfOwn || selfOwn.area === 0;
    const combinedParentEdgeEvidence = rawZoningRows
      .filter(
        (row) => (row.ZoneID === group.parentId && row.ToZoneID === child.ZoneID)
          || (row.ZoneID === child.ZoneID && row.ToZoneID === group.parentId),
      )
      .sort((a, b) => a.ZPID - b.ZPID)
      .map((row) => ({
        ZPID: row.ZPID,
        from: row.ZoneID,
        to: row.ToZoneID,
        priority: row.Priority,
        triggerBox: {
          min: { x: row.x_min, y: row.y_min, z: row.z_min },
          max: { x: row.x_max, y: row.y_max, z: row.z_max },
        },
        delta: { dx: row.dx, dy: row.dy, dz: row.dz, dh: row.dh },
        ticket: {
          needItemId: row.need_itemid,
          needItemType: row.need_itemtype,
          needItemTypeLabel: row.needItemTypeLabel,
        },
      }));
    const parentSourceEdges = outgoing
      .filter((row) => row.ZoneID === group.parentId)
      .map((row) => {
        const x = (row.x_min + row.x_max) / 2;
        const y = (row.y_min + row.y_max) / 2;
        const resolved = resolveSplitZone(row.ZoneID, x, y);
        return {
          ZPID: row.ZPID,
          from: row.ZoneID,
          to: row.ToZoneID,
          triggerCenter: { x: round(x, 9), y: round(y, 9) },
          coordinateResolver: resolved,
          matchesTarget: resolved === row.ToZoneID,
        };
      });
    const directParentEntrance = incoming.some((row) => row.ZoneID === group.parentId);
    const transportRole =
      child.ZoneID === 410
        ? 'combined-zone-coordinate-member; raw ZoningPoint targets are inactive legacy zones'
        : activeZoneSet.has(child.ZoneID)
          ? 'active-district-with-direct-zoningpoint-edges'
          : incoming.length > 0 || outgoing.length > 0
            ? 'inactive-legacy-region-with-raw-zoningpoint-edges'
            : 'inactive-no-direct-zoningpoint-edge';
    const coordinateRole = fullyShadowed
      ? 'never-selected-within-own-aabb'
      : relation === 'disjoint'
        ? 'selectable-outside-parent-aabb'
        : relation === 'partial'
          ? 'selectable-partly-outside-parent-aabb'
          : selfOwn.area === rectangleArea(rectFromZone(child))
            ? 'selectable-across-own-aabb'
            : 'selectable-in-part-of-own-aabb';
    childProfiles.push({
      zoneId: child.ZoneID,
      parentId: group.parentId,
      classification: classificationFor(child.ZoneID),
      transportRole,
      coordinateRole,
      identity: {
        shortName: currentRow.ShortName,
        motd: currentRow.Motd,
        motdPresent: currentRow.Motd.length > 0,
        modeRaw: currentRow.Mode,
        modeLabel: labelForMode(currentRow.Mode),
        typeMaskRaw: currentRow.Type,
        expMod: currentRow.exp_mod,
        nationRaw: currentRow.Nation,
        nationLabel: labelForNation(currentRow.Nation),
        isBelong: currentRow.is_belong,
        origin: { x: currentRow.x_org, y: currentRow.y_org, z: currentRow.z_org },
        clientDisplayName: clientRow?.name ?? null,
        clientRuntimeFlags: clientRow?.runtimeFlags ?? null,
        clientSelectorEligible: (clientRow?.runtimeFlags ?? 0) & 2 ? true : false,
        active17: activeZoneSet.has(child.ZoneID),
        activeListRank: activeListRank.get(child.ZoneID) ?? null,
      },
      parentLayer: {
        parentId: group.parentId,
        parentBounds: parentBoundsObject(parentRow),
        childBounds: parentBoundsObject(child),
        relationToParent: relation,
        insideParentArea: rectangleArea(intersectionRect(rectFromZone(child), rectFromZone(parentRow)) ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 }),
        outsideParentArea: rectangleArea(rectFromZone(child)) - rectangleArea(intersectionRect(rectFromZone(child), rectFromZone(parentRow)) ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 }),
      },
      selectorLayer: {
        runtimeCandidateOrder: candidateOrdinal(group.candidateIds, child.ZoneID),
        withinParent: {
          winningArea: insideArea,
          shareOfChildRect: round(insideArea / rectangleArea(rectFromZone(child)), 9),
          representativeWitness: insideEntry?.representativeWitness ?? null,
          boundaryOnly: insideEntry ? insideEntry.boundaryOnly : false,
        },
        withinOwnRect: {
          positiveMeasureArea: ownPositiveArea,
          selfWinningArea: selfOwn?.area ?? 0,
          selfWinningShare: round((selfOwn?.area ?? 0) / rectangleArea(rectFromZone(child)), 9),
          fullyShadowedByEarlierCandidates: fullyShadowed,
          winners: ownWinners,
          earlierWinners: previousWinners.map((entry) => entry.zoneId),
        },
        outsideParentWinningArea: round((selfOwn?.area ?? 0) - insideArea, 6),
      },
      transportLayer: {
        incomingCount: incoming.length,
        outgoingCount: outgoing.length,
        activeIncomingCount: activeIncoming.length,
        activeOutgoingCount: activeOutgoing.length,
        directParentEntrance,
        incomingZPIDs: incoming.map((row) => row.ZPID),
        outgoingZPIDs: outgoing.map((row) => row.ZPID),
        incoming: incoming.map(serializeZoningRowSummary),
        outgoing: outgoing.map(serializeZoningRowSummary),
        parentLinkedRows: combinedParentEdgeEvidence,
        coordinateCounterexamplesAtParentTriggerCenters: parentSourceEdges,
        note:
          'ZoningPoint rows are the explicit transport graph; target execution requires status==1 for ToZoneID. Coordinate split/position functions are observed in who-list and char-list call sites, not as spawn_goto_zone callers.',
      },
    });
  }
}

function candidateOrdinal(candidateIds, zoneId) {
  const index = candidateIds.indexOf(zoneId);
  return index < 0 ? null : index + 1;
}
function parentBoundsObject(row) {
  return {
    minX: row.x_min,
    minY: row.y_min,
    maxX: row.x_max,
    maxY: row.y_max,
    width: row.x_max - row.x_min,
    height: row.y_max - row.y_min,
  };
}
function serializeZoningRowSummary(row) {
  return {
    ZPID: row.ZPID,
    from: row.ZoneID,
    to: row.ToZoneID,
    priority: row.Priority,
    triggerBox: {
      min: { x: row.x_min, y: row.y_min, z: row.z_min },
      max: { x: row.x_max, y: row.y_max, z: row.z_max },
    },
    delta: { dx: row.dx, dy: row.dy, dz: row.dz, dh: row.dh },
    needItemId: row.need_itemid,
    needItemType: row.need_itemtype,
    needItemTypeLabel: row.needItemTypeLabel,
    sourcePhysicalIndex: row.sourcePhysicalIndex,
    sourceOffset: row.sourceOffset,
    sourceRecordSha256: row.sourceRecordSha256,
  };
}

// Cross-check every real split trigger row sourced by an old-5 parent: the
// trigger center's coordinate resolver differs from the explicit ZP destination.
const parentSourcedRows = rawZoningRows.filter((row) => parentSet.has(row.ZoneID));
assertEqual('counterexample.parentSourcedRows', parentSourcedRows.length, 22);
const parentSourcedCounterexamples = parentSourcedRows
  .slice()
  .sort((a, b) => a.ZPID - b.ZPID)
  .map((row) => {
    const x = (row.x_min + row.x_max) / 2;
    const y = (row.y_min + row.y_max) / 2;
    const resolver = resolveSplitZone(row.ZoneID, x, y);
    const positionResolver = resolvePositionZone(row.ZoneID, x, y);
    return {
      ZPID: row.ZPID,
      from: row.ZoneID,
      to: row.ToZoneID,
      triggerCenter: { x: round(x, 9), y: round(y, 9) },
      splitResolver: resolver,
      positionResolver,
      explicitTargetDiffersFromCoordinateResolution: resolver !== row.ToZoneID,
    };
  });
check(
  'counterexample.all22ParentRowsDifferFromCoordinateResolver',
  parentSourcedCounterexamples.every(
    (entry) => entry.explicitTargetDiffersFromCoordinateResolution && entry.splitResolver === entry.positionResolver,
  ),
  `${parentSourcedCounterexamples.filter((entry) => entry.explicitTargetDiffersFromCoordinateResolution).length}/22`,
);

const nineParentTriggerExamples = parentSourcedCounterexamples.filter((entry) =>
  [35, 38, 39, 41, 45, 47, 51, 91, 106, 111, 112, 89].includes(entry.ZPID),
);
assertEqual('counterexample.selectedExamples', nineParentTriggerExamples.length, 12);

// ---------------------------------------------------------------------------
// Coordinate-independent classifications and conclusions
// ---------------------------------------------------------------------------

const profileByZone = new Map(childProfiles.map((profile) => [profile.zoneId, profile]));
const activeChildProfiles = childProfiles.filter((profile) => profile.classification === 'active_independent_district');
const inactiveLegacyProfiles = childProfiles.filter((profile) => profile.classification === 'inactive_legacy_region_candidate');
const inactiveDormantProfiles = childProfiles.filter((profile) => profile.classification === 'inactive_dormant_candidate');
assertEqual('classification.activeDistrictCount', activeChildProfiles.length, 12);
assertEqual('classification.inactiveLegacyRegionCount', inactiveLegacyProfiles.length, 29);
assertJsonEqual(
  'classification.inactiveDormantIds',
  inactiveDormantProfiles.map((profile) => profile.zoneId).sort((a, b) => a - b),
  [205, 420],
);
assertEqual('classification.parentCount', parentIds.length, 5);
assertEqual('classification.childProfileCount', childProfiles.length, 43);

const fullyShadowedActive = activeChildProfiles
  .filter((profile) => profile.selectorLayer.withinOwnRect.fullyShadowedByEarlierCandidates)
  .map((profile) => profile.zoneId)
  .sort((a, b) => a - b);
assertJsonEqual('shadowing.activeFullyShadowed', fullyShadowedActive, [120, 121, 220, 222, 320]);
assertEqual(
  'shadowing.420FullyShadowed',
  profileByZone.get(420).selectorLayer.withinOwnRect.fullyShadowedByEarlierCandidates,
  true,
);
assertEqual(
  'shadowing.205FullyShadowed',
  profileByZone.get(205).selectorLayer.withinOwnRect.fullyShadowedByEarlierCandidates,
  true,
);
assertEqual('shadowing.410PositiveArea', profileByZone.get(410).selectorLayer.withinParent.winningArea, 25_000_000);
assertEqual('shadowing.131PositiveArea', profileByZone.get(131).selectorLayer.withinParent.winningArea, 12_500_000);
assertEqual('shadowing.221PositiveArea', profileByZone.get(221).selectorLayer.withinParent.winningArea, 5_000_000);
assertEqual('shadowing.321OutsideOnlyArea', profileByZone.get(321).selectorLayer.outsideParentWinningArea, 5_000_000);
assertEqual('shadowing.520OutsideOnlyArea', profileByZone.get(520).selectorLayer.outsideParentWinningArea, 10_000_000);
assertEqual('shadowing.321InsideArea', profileByZone.get(321).selectorLayer.withinParent.winningArea, 0);
assertEqual('shadowing.520InsideArea', profileByZone.get(520).selectorLayer.withinParent.winningArea, 0);

// ---------------------------------------------------------------------------
// Client zones.txt selector contract
// ---------------------------------------------------------------------------

function resolveClientZone(records, x, y) {
  for (const record of records.slice(0, 100)) {
    if ((record.runtimeFlags & 2) === 0) continue;
    if (
      x >= record.xMin
      && x < record.xMaxExclusive
      && y >= record.yMin
      && y < record.yMaxExclusive
    ) {
      return record.zoneId;
    }
  }
  return 0;
}
const CLIENT_FIXTURES = [
  [965, 1006, 500, '500 wins first row in 599 overlap'],
  [975, 1006, 501, '501 wins x right half in overlap'],
  [965, 996, 502, '502 wins lower-left'],
  [975, 996, 503, '503 wins lower-right'],
  [965, 1000, 502, 'y=1000 lower row'],
  [965, 1020, 599, '599 wins only upper unshadowed strip'],
  [965, 1025, 599, '599 includes y=1025'],
  [965, 1026, 0, '599 half-open yMax excludes 1026'],
  [979, 1010, 501, '500 half-open xMax=970 leaves 979 to 501'],
  [980, 1010, 0, 'outside at x=980'],
  [1025, 1055, 410, '410 client selector region'],
  [1025, 1045, 400, 'legacy 400 precedes and shadows eligible 499 client record'],
  [1000, 1000, 0, 'zero-size special records do not select'],
  [12500, 27500, 0, 'server world coords are not client selector coords'],
];
const clientFixtureEvidence = CLIENT_FIXTURES.map(([x, y, expected, note]) => {
  const actual = resolveClientZone(clientZoneRows, x, y);
  assertEqual(`clientFixture.${x}.${y}`, actual, expected);
  return { x, y, expected, actual, note };
});

const client400 = clientZoneById.get(400);
const client499 = clientZoneById.get(499);
assertEqual('clientSelector.400Precedes499', client400.recordOrder < client499.recordOrder, true);
assertJsonEqual(
  'clientSelector.400And499SameRect',
  [client400.xMin, client400.yMin, client400.width, client400.height],
  [client499.xMin, client499.yMin, client499.width, client499.height],
);

const client599 = clientZoneById.get(599);
const zoneData599 = runtimeZoneById.get(599);
const client599ExpectedFromServer = {
  xMin: zoneData599.x_min / 500 + 1000,
  yMin: zoneData599.y_min / 500 + 1000,
  width: (zoneData599.x_max - zoneData599.x_min) / 500,
  height: (zoneData599.y_max - zoneData599.y_min) / 500,
};
assertJsonEqual('client599.convertedServerRect', client599ExpectedFromServer, {
  xMin: 960,
  yMin: 996,
  width: 20,
  height: 20,
});
assertJsonEqual(
  'client599.recordRect',
  { xMin: client599.xMin, yMin: client599.yMin, width: client599.width, height: client599.height },
  { xMin: 960, yMin: 1006, width: 20, height: 20 },
);
assertEqual('client599.yDisplacementInClientChunks', client599.yMin - client599ExpectedFromServer.yMin, 10);

const clientSelectorEligibleActive = activeZoneIds.filter((id) => {
  const row = clientZoneById.get(id);
  return row && (row.runtimeFlags & 2) !== 0;
});
assertJsonEqual(
  'clientSelector.activeEligibleIds',
  clientSelectorEligibleActive,
  [199, 299, 399, 410, 499, 599],
);

// ---------------------------------------------------------------------------
// Output contract assembly
// ---------------------------------------------------------------------------

const zoneDataRowsOutput = runtimeZoneRows.map((row) => {
  const clientRow = clientZoneById.get(row.ZoneID) ?? null;
  const parentId = parentIds.find((id) => Math.floor(row.ZoneID / 100) === Math.floor(id / 100)) ?? null;
  const parentRow = parentId ? runtimeZoneById.get(parentId) : null;
  return {
    runtimeOrder: runtimeOrder.indexOf(row.ZoneID) + 1,
    physicalIndex: row.physicalIndex,
    sourceOffset: row.sourceOffset,
    sourceStatusByte: row.sourceStatusByte,
    sourceRecordSha256: row.sourceRecordSha256,
    ZoneID: row.ZoneID,
    GameID: row.GameID,
    Name: row.Name,
    ShortName: row.ShortName,
    exp_mod: row.exp_mod,
    IP: row.IP,
    Port: row.Port,
    x_min: row.x_min,
    y_min: row.y_min,
    x_max: row.x_max,
    y_max: row.y_max,
    ModeRaw: row.Mode,
    ModeLabel: labelForMode(row.Mode),
    MuxIP: row.MuxIP,
    MuxPort: row.MuxPort,
    NetdIP: row.NetdIP,
    NetdPort: row.NetdPort,
    TypeMaskRaw: row.Type,
    Motd: row.Motd,
    motdPresent: row.Motd.length > 0,
    x_org: row.x_org,
    y_org: row.y_org,
    z_org: row.z_org,
    NationRaw: row.Nation,
    NationLabel: labelForNation(row.Nation),
    is_belong: row.is_belong,
    active17: activeZoneSet.has(row.ZoneID),
    activeListRank: activeListRank.get(row.ZoneID) ?? null,
    splitGroupParent: parentId,
    classification: parentSet.has(row.ZoneID)
      ? 'combined_parent'
      : parentId
        ? classificationFor(row.ZoneID)
        : 'base-world-row-outside-split-groups',
    geometryRelationToParent: parentRow ? geometryRelation(row, parentRow) : null,
    clientRecord: clientRow ? {
      recordOrder: clientRow.recordOrder + 1,
      name: clientRow.name,
      runtimeFlags: clientRow.runtimeFlags,
      selectorEligible: (clientRow.runtimeFlags & 2) !== 0,
      origin: { x: clientRow.xMin, y: clientRow.yMin },
      size: { width: clientRow.width, height: clientRow.height },
    } : null,
  };
});

const zoneDataContract = {
  schema: 'gayax.e122.zone-data-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  status: 'static-contract-closed',
  source: {
    frm: inputArtifacts.zoneDataFrm,
    myd: inputArtifacts.zoneDataMyd,
    contentJson: inputArtifacts.content,
    activeZoneList: inputArtifacts.activeZoneList,
    zonesText: inputArtifacts.zonesText,
  },
  tableParser: {
    recordLength: zoneDataTable.recordLength,
    physicalRowCount: zoneDataTable.physicalRowCount,
    activeRowCount: zoneDataTable.rows.length,
    activeStateRequirement: 0xff,
    uniqueZoneIdCount: 55,
    columnCount: zoneDataTable.columns.length,
    columns: zoneDataTable.columns.map((column) => ({
      name: column.name,
      type: column.type,
      recordPosition: column.recordPosition,
      dataOffset: column.dataOffset,
      recordWidth: column.recordWidth,
      intervalLabels: column.intervalLabels,
    })),
    primaryMarkerOffset: primaryMarkerOffset,
    primaryMarkerOffsetHex: hex(primaryMarkerOffset),
    primaryMarkerNote:
      'FRM contains the literal PRIMARY marker at 0x1021; exact MyISAM key-code interpretation is not asserted. Uniqueness (55/55 ZoneID) and the explicit runtime SQL ORDER BY are independently asserted.',
  },
  runtimeOrdering: {
    sql: sqlEvidence.read_zonedata,
    clause: 'order by ZoneID limit %d',
    physicalOrder,
    runtimeAscendingOrder: runtimeOrder,
    physicalEqualsRuntime: false,
    physicalOrderCorrection:
      'Physical MYD order is not runtime order: 420 appears physically before 400..410, but SELECT ... ORDER BY ZoneID yields 410 before 420.',
  },
  activeZoneList: {
    source: inputArtifacts.activeZoneList,
    rawTokens: activeZoneTokens,
    rawTokenCount: activeZoneTokens.length,
    leadingZeroPlaceholderToken: '000',
    ids: activeZoneIds,
    count: activeZoneIds.length,
    excludes: [420],
    contains: [410],
    scopeNote:
      'The archived zone_list/test is the recovered active deployment configuration in this snapshot. Its raw ZONES value has 18 tokens, including leading 000 with no ZoneData row; the established import contract filters 000 to yield the effective active17 set. This does not prove inactive legacy zones never ran historically.',
  },
  clientCoverage: {
    records: clientZoneRows.length,
    zoneDataOnlyIds: runtimeOrder.filter((id) => !clientZoneById.has(id)),
    clientOnlyIds: clientZoneRows.map((row) => row.zoneId).filter((id) => !runtimeZoneById.has(id)),
  },
  rows: zoneDataRowsOutput,
};

const splitResolutionContract = {
  schema: 'gayax.e122.split-resolution-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  status: 'static-contract-closed-runtime-open',
  semantics: {
    tableOrder: 'runtime ascending ZoneID from SQL ORDER BY ZoneID',
    bounds: 'closed interval: min <= value <= max',
    combinedRule: 'zone_id % 100 > 89',
    get_player_split_zoneid: {
      address: '0x080e6d84',
      candidatePredicate: 'candidate.ZoneID < currentZoneId AND candidate.ZoneID >= floor(currentZoneId/100)*100',
      boundsPredicate: 'x_min <= x <= x_max AND y_min <= y <= y_max',
      result: 'first match in runtime table order; otherwise current zone',
      observedCallers: ['adjust_current_zone_location', 'adjust_current_zone_location_97'],
    },
    get_zoneid_for_position: {
      address: '0x080e6eb0',
      preGate: 'get_zone_type(currentZoneId)==0; nonzero Type returns current zone immediately',
      candidatePredicate: 'floor(candidate.ZoneID/100)==floor(currentZoneId/100) AND candidate.ZoneID%100!=99',
      boundsPredicate: 'x_min <= x <= x_max AND y_min <= y <= y_max',
      result: 'first match in runtime table order; otherwise current zone',
      observedCaller: 'process_UpGetCharList@0x080e0afb',
    },
    transportBoundary:
      'Neither direct call-site set includes spawn_goto_zone/perform_localspawn; these functions are observed in who-list and char-list label/path contexts, not as an automatic zone-change action.',
  },
  enumerationMethod:
    'Every inclusive x/y boundary is partitioned into point atoms and open-interval atoms; point atoms contribute zero area but retain boundary ownership, and each cell is assigned to the first runtime-order inclusive AABB match.',
  parents: splitGroups.map((group) => ({
    parentId: group.parentId,
    parentBounds: parentBoundsObject(group.parentRow),
    parentTypeMaskRaw: group.parentRow.Type,
    parentActive17: activeZoneSet.has(group.parentId),
    candidateIds: group.candidateIds,
    candidateCount: group.candidateIds.length,
    runtimeParentWinners: group.runtimeParent.winners,
    runtimeParentArea: group.runtimeParent.totalPositiveMeasureArea,
    fallbackParent:
      group.runtimeParent.winners.find((entry) => entry.zoneId === group.parentId) ?? null,
    physicalOrderComparison: {
      physicalCandidateOrder: physicalModelRows
        .filter((row) => row.ZoneID >= Math.floor(group.parentId / 100) * 100 && row.ZoneID < group.parentId)
        .map((row) => row.ZoneID),
      winners: group.physicalParent.winners,
      differsFromRuntime:
        JSON.stringify(group.physicalParent.winners) !== JSON.stringify(group.runtimeParent.winners),
    },
    resolverAgreement: group.resolverAgreement,
    childProfiles: childProfiles.filter((profile) => profile.parentId === group.parentId),
  })),
  physicalOrderNegativeFixture: {
    parentId: 499,
    witness: { x: 12500, y: 27500 },
    physicalOrderResult: 420,
    runtimeOrderResult: 410,
    physicalOrderWinners: group499.physicalParent.winners,
    runtimeOrderWinners: group499.runtimeParent.winners,
    conclusion:
      'Using physical MYD order would falsely make 420 shadow 410; SQL ORDER BY ZoneID makes 410 win all 25,000,000 area units of its AABB, while 420 wins zero.',
  },
  boundaryFixtures: SERVER_FIXTURES.map(([id, expected, actual]) => ({ id, expected, actual })),
  childClassifications: {
    definitions: {
      combined_parent: 'One of the five combined parent zones ending in 99; active17 and has raw ZoningPoint edges.',
      active_independent_district: 'In archived active17, has an independent ZoneData row and client record, and has at least one incoming and one outgoing raw ZoningPoint row. 410 is special: its raw edges target only inactive legacy zones, while its active entry-like relation is combined-zone coordinate membership in 499.',
      inactive_legacy_region_candidate:
        'Not in archived active17, but part of the frozen E80 legacy30 set; has independent ZoneData/client identity. The set contains 62 internal raw ZoningPoint rows, while members 201/202/203 have no incident rows. It is not reducible to a purely visual overlay, although it is dormant under the archived active list.',
      inactive_dormant_candidate:
        'Not in archived active17 or the frozen legacy30 set; 205 and 420 have independent rows/client records but zero ZoningPoint rows and are fully shadowed by earlier coordinate candidates (200 and 410 respectively).',
    },
    activeIndependentDistrictIds: activeChildProfiles.map((profile) => profile.zoneId).sort((a, b) => a - b),
    inactiveLegacyRegionIds: inactiveLegacyProfiles.map((profile) => profile.zoneId).sort((a, b) => a - b),
    inactiveDormantIds: inactiveDormantProfiles.map((profile) => profile.zoneId).sort((a, b) => a - b),
    fullyShadowedActiveIds: fullyShadowedActive,
    coordinateOnlyOrDormantIds: [205, 420],
  },
  counterexamples: {
    parentSourcedCoordinateVsPortal: parentSourcedCounterexamples,
    selectedExamples: nineParentTriggerExamples,
    all22Differ: true,
  },
  findings: [
    'The five parent IDs 199/299/399/499/599 are active combined-zone parents and fallback zones, not the only regions with identity.',
    '120/121/220/222/320 are active independent districts with direct ZoningPoint rows but win zero area inside their own AABB under runtime ascending first-match because 100/101/200/202/300 shadow them.',
    '122 and 322 are active districts geometrically disjoint from their parent AABB; when called with the parent ID they win their own rectangles only because the resolver never tests parent bounds.',
    '131/221 win only part of their parent-region rectangles; 321 and 520 win only outside the parent AABB; 410 wins 25,000,000 area units and 420 wins zero due to exact same-bounds later ID.',
    'All 22 raw ZoningPoint rows sourced by an old-5 parent have trigger centers whose coordinate resolver differs from the explicit ToZoneID; explicit transport cannot be reconstructed from parent geometry.',
  ],
};

const statusAndZoningContract = {
  schema: 'gayax.e122.zone-status-zoningpoint-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  status: 'static-contract-closed-runtime-open',
  source: {
    frm: inputArtifacts.zoningPointFrm,
    myd: inputArtifacts.zoningPointMyd,
    json: inputArtifacts.zoningPointsJson,
    zoned: inputArtifacts.zoned,
  },
  tableParser: {
    recordLength: zoningPointTable.recordLength,
    physicalRowCount: zoningPointTable.physicalRowCount,
    activeRowCount: zoningPointTable.rows.length,
    uniqueZPIDCount: 110,
    columnCount: zoningPointTable.columns.length,
    columns: zoningPointTable.columns.map((column) => ({
      name: column.name,
      type: column.type,
      dataOffset: column.dataOffset,
      recordWidth: column.recordWidth,
      intervalLabels: column.intervalLabels,
    })),
    rawTableMatchesArchiveJson: true,
  },
  runtimeLoading: {
    sql: sqlEvidence.read_zoning_points,
    limit: 10,
    ordering: 'ORDER BY Priority',
    orderByTieBreak:
      'SQL specifies only ORDER BY Priority and no secondary key. The local pure-data fixture model sorts (Priority, ZPID) solely for deterministic simulation; eight same-source overlapping box pairs share Priority=1, so their actual returned order is not fixed by this query contract.',
    sameSourceSamePriorityOverlappingPairs: sameSourceSamePriorityOverlaps,
    maxRowsPerSourceInCurrentTable: Math.max(...[...zoningPointRowsSortedBySource.values()].map((rows) => rows.length)),
    priorityValues: [...new Set(rawZoningRows.map((row) => row.Priority))].sort((a, b) => a - b),
    priority2Rows: rawZoningRows.filter((row) => row.Priority === 2).map(serializeZoningRowSummary),
    realDataSameBoxTieNote:
      'The sole Priority=2 row (ZPID 110) is a 501->503 row with a distinct trigger AABB from ZPID 99 (Priority=1); no identical-AABB priority tie exists in the 110 rows. Priority behavior is additionally checked with an explicitly synthetic fixture.',
  },
  destinationResolver: {
    function: zonedFunctionEvidence.find((entry) => entry.name === 'get_zoning_dest_zoneid'),
    caller: directCallEvidence.get_zoning_dest_zoneid,
    applyFunction: {
      name: 'spawn_goto_zone',
      address: '0x080e60c0',
      note: 'perform_localspawn calls get_zoning_dest_zoneid and spawn_goto_zone; get_zoning_dest_zoneid returns current zone and zero delta when no row is accepted.',
    },
    matchRule:
      'closed inclusive x/y/z trigger box; rows ordered by Priority ascending with no SQL secondary key; LIMIT 10; local fixture simulation uses (Priority, ZPID)',
    targetGate: 'zonestatus[ToZoneID] == 1',
    onMissingOrBlocked: 'continue to later rows; if none accepted, write zero delta and return current source zone',
    ticketFieldsLoaded: ['need_itemid', 'need_itemtype+0'],
    ticketRows: tickets.map(serializeZoningRowSummary),
  },
  statusArrayContract: {
    globalAddress: '0x083e8780',
    indexRangeInclusive: [0, 599],
    entryCount: 600,
    noActive17Whitelist: true,
    resetZonestatus: {
      address: '0x0805eccc',
      behavior:
        'Iterates 0..599; writes arg to status[currentZoneId] and zero to every other entry. Call sites identified push arg=1.',
      callSites: directCallEvidence.reset_zonestatus,
      evidenceFromCallSites:
        'handle_up_output/handle_up_input/old_game_loop call sites pass immediate 1 before reset_zonestatus.',
    },
    reportZonestatus: {
      address: '0x0805ed34',
      callSites: directCallEvidence.report_zonestatus,
      reportedValuesObserved: {
        shutdown_zone: 0,
        check_and_process_closing_zone: 3,
        otherCallSites: 1,
      },
    },
    GDoZoneStatus: {
      function: zonedFunctionEvidence.find((entry) => entry.name === 'GDoZoneStatus'),
      behavior:
        'Reads 300 bytes and unpacks 600 nibbles into status[0..599] (low nibble then high nibble per byte), with no active17 membership filter.',
    },
  },
  graphSummary: {
    active17NodeCount: activeZoneIds.length,
    activeDirectedRowCount: activeDirectedRows.length,
    activeUndirectedEdgeCount: activeUndirectedEdges.size,
    activeIsolatedZones: activeZoneIds.filter(
      (id) => !activeDirectedRows.some((row) => row.ZoneID === id || row.ToZoneID === id),
    ),
    old5: {
      sourceRows: 22,
      destinationRows: 22,
      eitherRows: 32,
      bothEndpointRows: 12,
    },
    legacy30: {
      ids: legacy30Ids,
      bothEndpointRows: 62,
      sourceRows: 62,
      destinationRows: 62,
      eitherRows: 62,
      rowsTouching410: 6,
      note: '205 and 420 are intentionally outside this named frozen legacy30 scope; 205 is a duplicate shadowed candidate and 420 is the dormant Free Market candidate.',
    },
    perZoneDegrees: activeZoneIds
      .slice()
      .sort((a, b) => a - b)
      .map((zoneId) => ({
        zoneId,
        outgoingCount: rawZoningRows.filter((row) => row.ZoneID === zoneId).length,
        incomingCount: rawZoningRows.filter((row) => row.ToZoneID === zoneId).length,
        activeOutgoingCount: rawZoningRows.filter((row) => row.ZoneID === zoneId && activeZoneSet.has(row.ToZoneID)).length,
        activeIncomingCount: rawZoningRows.filter((row) => row.ToZoneID === zoneId && activeZoneSet.has(row.ZoneID)).length,
        outgoingZPIDs: rawZoningRows.filter((row) => row.ZoneID === zoneId).map((row) => row.ZPID).sort((a, b) => a - b),
        incomingZPIDs: rawZoningRows.filter((row) => row.ToZoneID === zoneId).map((row) => row.ZPID).sort((a, b) => a - b),
      })),
  },
  fixtures: {
    realAndSynthetic: Object.fromEntries(
      Object.entries(zoningFixtures).map(([key, value]) => [
        key,
        value && typeof value === 'object' && 'destinationZoneId' in value
          ? value
          : serializeZoningRowSummary(value),
      ]),
    ),
    syntheticPriorityRows: syntheticPriorityRows.map(serializeZoningRowSummary),
    syntheticPriorityFirst,
    syntheticPrioritySkip,
  },
  rows: rawZoningRows
    .slice()
    .sort((a, b) => a.ZPID - b.ZPID)
    .map((row) => ({
      ...serializeZoningRowSummary(row),
      zoneId: row.ZoneID,
      toZoneId: row.ToZoneID,
      gameId: row.GameID,
      sourceStatusByte: row.sourceStatusByte,
      activeSource: activeZoneSet.has(row.ZoneID),
      activeTarget: activeZoneSet.has(row.ToZoneID),
      bothActive17: activeZoneSet.has(row.ZoneID) && activeZoneSet.has(row.ToZoneID),
      bothLegacy30: legacy30Set.has(row.ZoneID) && legacy30Set.has(row.ToZoneID),
    })),
  findings: [
    'The recovered zoned binary loads at most 10 ZoningPoint rows per source zone with ORDER BY Priority, and get_zoning_dest_zoneid accepts a row only when target zonestatus==1.',
    'zonestatus is a 600-byte global table populated by local reset(1), shutdown(0)/closing(3) reports, and 300-byte packet nibble decoding; there is no hardcoded active17 whitelist in this gate.',
    '410 has three outgoing and three incoming raw rows involving only 400/403/407. If those old processes are not running and reporting status 1, its outgoing portal rows fall through; active17 membership alone does not create a direct 499<->410 ZoningPoint row.',
    'The real table has no identical-AABB Priority tie, but eight same-source overlapping box pairs share Priority=1 and SQL gives no tie-break key; a synthetic fixture covers Priority ordering separately.',
  ],
};

const runtimeFlagsContract = {
  schema: 'gayax.e122.zones-runtimeflags-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  status: 'static-contract-closed-runtime-open',
  source: {
    zonesText: inputArtifacts.zonesText,
    client: inputArtifacts.client,
  },
  decoding: {
    encoding: 'GBK',
    recordLines: 6,
    recordStrideBytesInClientRuntimeTable: 44,
    selectorScanLimit: 100,
    flagBitMapping: {
      bit0: 'flag line character 0 == "1"',
      bit3: 'flag line character 2 == "1"',
    },
    typeMapping: { 0: 0, 1: 2, 2: 6, 3: 4 },
    runtimeFlagsFormula: 'flags | typeBits',
    getterBitSemantics: {
      flag_bit0_getter: 'runtimeFlags & 1; missing record returns 0',
      flag_bit1_getter: 'runtimeFlags & 2; missing record returns 1',
      flag_bit2_getter: 'runtimeFlags & 4; missing record returns 1',
      flag_bit3_getter: 'runtimeFlags & 8; missing record returns 0',
    },
    semanticsBoundary:
      'The bit predicates and selector use are static; semantic labels for flags 0/2/3 are not inferred beyond their observed bit tests.',
  },
  binaryAnchors: {
    functions: clientFunctionEvidence,
    loadFunctionPrefix: {
      address: '0x00586b50',
      prefixEndExclusive: '0x00586dd4',
      prefixSize: 644,
      note: '0x00586dd4 is an in-function branch target, not a new function; no full-span hash is claimed.',
    },
    anchors: clientAnchorEvidence,
  },
  selectorContract: {
    function: 'FUN_005870c0@0x005870c0',
    gate: '(runtimeFlags & 2) != 0',
    rectangleRule: 'xMin <= x < xMin+width AND yMin <= y < yMin+height (half-open)',
    order: 'first matching record in zones.txt order, capped at 100 scanned entries',
    miss: 0,
    note: 'This client selector operates in client table coordinates and is distinct from server world-coordinate ZoneData/split resolvers.',
  },
  records: clientZoneRows.map((row) => ({
    ...row,
    activeListRank: activeListRank.get(row.zoneId) ?? null,
  })),
  fixtures: clientFixtureEvidence,
  serverVsClient599: {
    serverZoneDataRect: parentBoundsObject(zoneData599),
    convertedServerChunkRect: client599ExpectedFromServer,
    clientZonesTxtRect: { xMin: client599.xMin, yMin: client599.yMin, width: client599.width, height: client599.height },
    yDisplacementInChunks: client599.yMin - client599ExpectedFromServer.yMin,
    selectorResultInsideOverlap: 500,
    selectorResultFor599UnshadowedStrip: 599,
    conclusion:
      'The client record is shifted +10 chunks on Y relative to the 500-unit conversion of server ZoneData; 500/501 also shadow its first 10 rows. This discrepancy is preserved as data, not silently corrected.',
  },
  findings: [
    '49 zones.txt rows decode with exact flags/type mapping; 8 ZoneData ZoneIDs have no client row and 2 client IDs have no ZoneData row.',
    'Only among active17 are 199/299/399/410/499/599 eligible for FUN_005870c0 (runtimeFlags bit1 set); active 120/121/122/131/220/221/222/320/321/322/520 have bit1 clear. Eligibility does not imply selection: earlier legacy record 400 has the same client rectangle as 499 and shadows it.',
    'The client selector, server split/position resolvers, and explicit ZoningPoint graph are three distinct layers with different coordinate spaces and outcomes.',
  ],
};

const counts = {
  zoneDataRows: 55,
  zoneDataUniqueIds: 55,
  activeZones: 17,
  splitParents: 5,
  splitCandidateChildren: 43,
  activeIndependentDistricts: 12,
  inactiveLegacyRegions: 29,
  inactiveDormantCandidates: 2,
  clientZonesRows: 49,
  zoningPointRows: 110,
  activeDirectedZoningRows: 34,
  activeUndirectedEdges: 17,
  old5BothEndpointRows: 12,
  legacy30BothEndpointRows: 62,
  parentSourcedCounterexamples: 22,
};

const declaredOutputNames = [
  'evidence.json',
  'manifest.json',
  'split-resolution-contract.json',
  'zone-data-contract.json',
  'zone-status-zoningpoint-contract.json',
  'zones-runtimeflags-contract.json',
].sort();
assertJsonEqual('output.names', declaredOutputNames, [...OUTPUT_NAMES].sort());

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};
if (beforeEvidenceAssertions.failed !== 0) {
  throw new Error(`assertions failed: ${stableJson(assertions.filter((entry) => !entry.pass))}`);
}

const evidence = {
  schema: 'gayax.e122.zone-split-resolution-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  title: 'E122 ZoneData 55-row region identity, five split-resolution groups, and explicit ZoningPoint transport boundaries',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Frozen file hashes, ELF/PE structure, exact function-span hashes, SQL bytes and xrefs, direct call sites, raw instruction anchors, FRM/MYD row decoding, client zones.txt bytes, and deterministic pure-data fixtures.',
    B: 'Functional naming of fields and observed bit predicates; no runtime DB record, live process list, live zonestatus, or live network capture is claimed.',
    C: 'Current runtime deployment status of inactive zones, whether any legacy process can actually be launched, live MySQL tie ordering for same-Priority overlaps, Motd wire broadcasting, real portal execution in the Web build, and GUI/interaction behavior.',
  },
  inputs: inputArtifacts,
  binaryStructure: {
    zoned: zonedStructure,
    clientPe: {
      peOffset: clientPe.peOffset,
      machine: clientPe.machine,
      sectionCount: clientPe.sectionCount,
      optionalHeaderSize: clientPe.optionalHeaderSize,
      magic: hex(clientPe.magic),
      imageBase: hex(clientPe.imageBase),
      sections: clientPe.sections,
    },
  },
  strings: sqlEvidence,
  functions: zonedFunctionEvidence,
  directCalls: directCallEvidence,
  rawAnchors: rawAnchorEvidence,
  normalizationCorrections: [
    {
      id: 'correction.runtimeOrder',
      oldClaim: 'Physical MYD order 420 before 400..410 makes 420 shadow 410.',
      corrected:
        'read_zonedata_table SQL explicitly orders by ZoneID; runtime ascending order is 410 before 420, so 420 wins zero and 410 wins 25,000,000 within 499.',
      evidence: ['sql.read_zonedata', 'zoneData.runtimeOrdering', 'fixture.physicalOrder/499'],
    },
    {
      id: 'correction.120',
      oldClaim: '120 can win over 100 in the parent-199 interior.',
      corrected:
        '100 [-5000,45000]..[0,50000] fully contains 120 [-3577.4,45916.1]..[-2537.4,48166.1] and precedes it, so 120 wins zero inside its own AABB.',
      evidence: ['childProfiles.120', 'ZPID35'],
    },
    {
      id: 'correction.321',
      oldClaim: '321 never wins anywhere in the parent-399 scan.',
      corrected:
        '321 wins zero inside parent 399 (303 covers it), but wins 5,000,000 area units in its parent-exterior strip y in [19000,20000); at y=20000, 303 wins the inclusive boundary.',
      evidence: ['childProfiles.321', 'SERVER_FIXTURES'],
    },
    {
      id: 'correction.priorityTie',
      oldClaim: 'ZPID 110 duplicates ZPID 99 trigger box at Priority 2.',
      corrected:
        'Raw rows show ZPID 99 y_max=2950 and ZPID 110 y_min=3824: the boxes are disjoint. No real identical-AABB Priority tie exists; eight same-source overlapping box pairs do share Priority=1 and SQL gives no secondary sort key, so a synthetic fixture only covers distinct-priority ordering.',
      evidence: [
        'tableParser.rawTableMatchesArchiveJson',
        'runtimeLoading.sameSourceSamePriorityOverlappingPairs',
        'syntheticPriorityRows',
      ],
    },
    {
      id: 'correction.410BottomBoundary',
      oldClaim: 'A simple 410-only test treated its min boundary as returning 410.',
      corrected:
        'With the full runtime table, (10000,25000) returns 400; (10000,25001) returns 403; (15000,27500) returns 407; 410 wins the interior and upper boundary segments.',
      evidence: ['fixture.split.499.*'],
    },
  ],
  fourLayerModel: {
    layer1_bigZoneParent: {
      ids: parentIds,
      role: 'combined parent fallback region and transport hub; active17; is_combined_zone true; has direct ZoningPoint rows',
    },
    layer2_oldLegacyRegion: {
      ids: inactiveLegacyProfiles.map((profile) => profile.zoneId).sort((a, b) => a - b),
      role: 'inactive under archived active17 but real ZoneData/client identity; the legacy30 set contributes 62 internal raw ZoningPoint rows, though members 201/202/203 have no incident rows',
    },
    layer3_activeRegion: {
      ids: activeChildProfiles.map((profile) => profile.zoneId).sort((a, b) => a - b),
      role: 'active17 child regions with independent identity and raw ZoningPoint presence; coordinate visibility and transport entry differ by ID',
      specialCases: {
        activeButCoordinateShadowed: fullyShadowedActive,
        activeOutsideParentOnlySelection: [122, 321, 322, 520],
        activeCoordinateCombinedMemberOnly: [410],
        dormantCoordinateOnly: [205, 420],
      },
    },
    layer4_explicitTransport: {
      rawRows: 110,
      activeDirectedRows: activeDirectedRows.length,
      schema: 'ZoningPoint(ZoneID -> ToZoneID, trigger AABB, delta, ticket, Priority); target requires zonestatus==1',
      parentSourcedRowsThatDisagreeWithCoordinateResolution: parentSourcedCounterexamples.length,
      keyCounterexamples: nineParentTriggerExamples,
    },
  },
  findings: [
    {
      id: 'A.runtimeOrdering',
      grade: 'A',
      text: 'ZoneData has 55 active physical rows; runtime SQL explicitly orders by ZoneID ascending. Physical and runtime orders differ.',
    },
    {
      id: 'A.identity',
      grade: 'A',
      text: 'Each of the 48 rows in the five split groups has its own ZoneData bounds/name/Motd/type/mode fields and 49 zones.txt rows carry distinct client identities where present; splitting by parent map alone discards real region identity.',
    },
    {
      id: 'A.coordinateSelection',
      grade: 'A',
      text: 'get_player_split_zoneid and get_zoneid_for_position select first inclusive AABB match in runtime ascending order; both operate in who-list/char-list contexts, not as spawn_goto_zone callers.',
    },
    {
      id: 'A.transportGraph',
      grade: 'A',
      text: '110 raw ZoningPoint rows decode exactly; active17 has 34 directed rows/17 bidirectional edges; all 22 old-5-parent sourced rows have coordinate centers that do not resolve to their ToZoneID.',
    },
    {
      id: 'A.targetStatus',
      grade: 'A',
      text: 'get_zoning_dest_zoneid accepts only zonestatus[ToZoneID]==1; status storage is 600 entries without active17 whitelist.',
    },
    {
      id: 'B.payloadSemantics',
      grade: 'B',
      text: 'ZoningPoint deltas/tickets are data-level transport payloads; exact business effects of every ticket/portal path are outside this round.',
    },
    {
      id: 'C.runtimeActivation',
      grade: 'C',
      text: 'Whether inactive legacy zones or 420 ever ran, and whether any can be activated now, is not established by static tables and archived zone_list/test.',
    },
  ],
  residualResolution: [
    {
      id: 'E122-R01',
      severity: 'C',
      question: 'Do live zoned processes report status 1 for legacy targets such as 400/403/407 when entering from 410?',
      staticClosure: 'Status gate and report/reset packet paths are statically identified; no live status log is claimed.',
    },
    {
      id: 'E122-R02',
      severity: 'C',
      question: 'Is the Name/global name buffer copied into EnterZone ever overwritten by Motd or broadcast through system_msg_current_zone on entry?',
      staticClosure: 'read_zone_bounds selects Name/Motd, strncpy uses row[4] Name into 0x083e8be0; send_enter_zone copies 32 bytes from that buffer; system_msg_current_zone direct callers are only three castle functions. Motd wire broadcast is not closed.',
    },
    {
      id: 'E122-R03',
      severity: 'C',
      question: 'How does a live client/server enter and leave 410 under the active17 deployment given that its raw ZP targets are inactive legacy IDs?',
      staticClosure: '410 is a combined-zone coordinate member of 499 and has six raw rows (three in/three out) involving only 400/403/407; other runtime/protocol paths are not claimed.',
    },
    {
      id: 'E122-R04',
      severity: 'C',
      question: 'Should the Web runtime represent inactive legacy regions and 420 as selectable playable zones or dormant metadata?',
      staticClosure: 'Evidence distinguishes data identity, archived active deployment, coordinate selection, and explicit transport; product/runtime policy remains open.',
    },
    {
      id: 'E122-R05',
      severity: 'B',
      question: 'What row order does the live MySQL query return for the eight same-source overlapping ZoningPoint pairs that share Priority=1?',
      staticClosure: 'The SQL text specifies only ORDER BY Priority without a secondary key. Local fixtures use (Priority, ZPID) for deterministic simulation; actual live DB tie ordering is not claimed.',
    },
  ],
  motdIdentityBoundary: {
    whatIsProven: [
      'ZoneData stores per-zone Name, ShortName and Motd; SQL bounds query requests Name and Motd.',
      'zones.txt provides per-zone client display names for 49 records.',
      'send_enter_zone copies 32 bytes from global 0x083e8be0 into the EnterZone packet and measures it with strlen.',
      'The global 0x083e8be0 is filled by read_zone_bounds strncpy from row[4] (Name) with length 0x1e0.',
    ],
    whatIsNotProven: [
      'Motd is not shown to be copied from row[5] by read_zone_bounds in the inspected body.',
      'No EnterZone/zone-enter direct call to system_msg_current_zone was found; its only direct callers are castle-related functions.',
      'Therefore per-zone Motd storage/identity is proven, while automatic per-entry wire broadcast of Motd is not.',
    ],
    directCallersOfSystemMsgCurrentZone: directCallEvidence.system_msg_current_zone,
  },
  readonlyBoundary: READONLY_BOUNDARY,
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
};

const zoneDataText = stableJson(zoneDataContract);
const splitResolutionText = stableJson(splitResolutionContract);
const statusAndZoningText = stableJson(statusAndZoningContract);
const runtimeFlagsText = stableJson(runtimeFlagsContract);
const evidenceText = stableJson(evidence);

function textManifest(relativePath, text) {
  const buffer = Buffer.from(text, 'utf8');
  return { path: relativePath, bytes: buffer.length, sha256: sha256(buffer) };
}

const zoneDataManifest = textManifest(
  `${outputDirectoryRelative}/zone-data-contract.json`,
  zoneDataText,
);
const splitResolutionManifest = textManifest(
  `${outputDirectoryRelative}/split-resolution-contract.json`,
  splitResolutionText,
);
const statusAndZoningManifest = textManifest(
  `${outputDirectoryRelative}/zone-status-zoningpoint-contract.json`,
  statusAndZoningText,
);
const runtimeFlagsManifest = textManifest(
  `${outputDirectoryRelative}/zones-runtimeflags-contract.json`,
  runtimeFlagsText,
);
const evidenceManifest = textManifest(`${outputDirectoryRelative}/evidence.json`, evidenceText);
const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptManifest = textManifest(scriptRelativePath, scriptText);

const manifest = {
  schema: 'gayax.e122.zone-split-resolution-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e122-zone-split-resolution-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  inputs: inputArtifacts,
  outputs: {
    zoneDataContract: zoneDataManifest,
    splitResolutionContract: splitResolutionManifest,
    statusAndZoningContract: statusAndZoningManifest,
    runtimeFlagsContract: runtimeFlagsManifest,
    evidence: evidenceManifest,
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    checkedFileCount: 6,
    manifestIncludesSelf: false,
    unexpectedTopLevelEntriesForbidden: true,
    evidenceExcludesSelfAndManifestHashes: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifest);

const outputTexts = {
  'evidence.json': evidenceText,
  'manifest.json': manifestText,
  'split-resolution-contract.json': splitResolutionText,
  'zone-data-contract.json': zoneDataText,
  'zone-status-zoningpoint-contract.json': statusAndZoningText,
  'zones-runtimeflags-contract.json': runtimeFlagsText,
};
const outputNames = Object.keys(outputTexts).sort();
if (JSON.stringify(outputNames) !== JSON.stringify(declaredOutputNames)) {
  throw new Error(`actual output names differ: ${JSON.stringify(outputNames)}`);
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
  const onDisk = fs.readFileSync(targetPath);
  const expected = serializedOutputs[fileName].buffer;
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      fileName,
      reason: onDisk.length !== expected.length ? 'length-mismatch' : 'byte-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}
const unexpectedEntries = fs.existsSync(outputDirectory)
  ? fs.readdirSync(outputDirectory, { withFileTypes: true })
      .filter((entry) => !outputNames.includes(entry.name))
      .map((entry) => ({ name: entry.name, kind: entry.isDirectory() ? 'directory' : 'file-or-other' }))
      .sort((left, right) => left.name.localeCompare(right.name))
  : [];
const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (finalAssertionSummary.failed !== 0 || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total) {
  throw new Error(`assertion summary failed: ${stableJson(finalAssertionSummary)}`);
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
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  assertions: finalAssertionSummary,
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
        { bytes: serializedOutputs[fileName].bytes, sha256: serializedOutputs[fileName].sha256 },
      ]),
    ),
  },
  counts,
};

process.stdout.write(`${stableJson(report)}`);
