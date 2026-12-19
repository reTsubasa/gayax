#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';

import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 74,
  evidenceId: 'E123',
  routeKey: 'RR-06-RR-07-E123',
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e123-zone-map-ui-announcement.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e123-zone-map-ui-announcement';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e123-zone-map-ui-announcement');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((arg) => arg !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'manifest.json',
  'zone-location-announcement-contract.json',
  'zone-map-ui-contract.json',
  'zone-data-fixtures.json',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, pass: Boolean(condition), detail: String(detail) });
  if (!condition) throw new Error(`${id}: ${detail}`);
}
function assertEqual(id, actual, expected, detail = null) {
  const pass = Object.is(actual, expected);
  check(id, pass, detail ?? `${actual} == ${expected}`);
}
function assertJsonEqual(id, actual, expected, detail = null) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  check(id, actualText === expectedText, detail ?? `${actualText} == ${expectedText}`);
}

const INPUT_SPECS = Object.freeze({
  client: {
    role: 'canonical-windows-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.bin'),
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  uidata: {
    role: 'canonical-client-ui-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'Resource',
      'Lang',
      '936',
      'uidata.grs',
    ),
    bytes: 15_916_169,
    sha256: 'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
  },
  config: {
    role: 'canonical-client-ini',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
    filePath: path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.ini'),
    bytes: 4_371,
    sha256: '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
  },
  locationText: {
    role: 'client-gbk-location-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/location.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'location.txt'),
    bytes: 2_097,
    sha256: '1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975',
  },
  zonesText: {
    role: 'client-gbk-zones-table',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  msgDat: {
    role: 'client-gbk-message-dat',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/dats/msg.dat',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-client',
      'lang',
      '936',
      'dats',
      'msg.dat',
    ),
    bytes: 794_640,
    sha256: '97a34f3d57f28455c1a644f42e726a045386148567e11dc1b861cd89e4d427ed',
  },
  msgDef: {
    role: 'client-gbk-message-definition',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/msgdef.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'msgdef.txt'),
    bytes: 24_111,
    sha256: 'e21b18f09c409301126f22989bac50ca53b1208e91cf9be4c96293c797312793',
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

const client = inputBuffers.client;
const uidataBuffer = inputBuffers.uidata;

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/zone-location-announcement-contract.json`,
    `${outputDirectoryRelative}/zone-map-ui-contract.json`,
    `${outputDirectoryRelative}/zone-data-fixtures.json`,
  ],
  notModified: [
    'runtime source code',
    'client binary and Resource assets',
    'client language and message files',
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
    'runtime load of the client binary',
  ],
});

function parsePe32(buffer) {
  check('pe.mz', buffer.toString('ascii', 0, 2) === 'MZ', buffer.subarray(0, 2).toString('ascii'));
  const peOffset = buffer.readUInt32LE(0x3c);
  check(
    'pe.signature',
    buffer.toString('ascii', peOffset, peOffset + 4) === 'PE\0\0',
    'PE\\0\\0',
  );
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
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    virtualAddressToFileOffset,
  };
}

const clientPe = parsePe32(client);
assertEqual('pe.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.optional.magicPE32', clientPe.magic, 0x10b);
assertEqual('pe.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.sectionCount', clientPe.sectionCount, 5);

function clientOffset(address) {
  return clientPe.virtualAddressToFileOffset(address);
}
function clientSlice(address, size) {
  const offset = clientOffset(address);
  return client.subarray(offset, offset + size);
}
function clientHex(address, size) {
  return clientSlice(address, size).toString('hex');
}
function clientU32(address) {
  return clientSlice(address, 4).readUInt32LE(0);
}
function clientFloat(address) {
  return clientSlice(address, 4).readFloatLE(0);
}
function clientCString(address) {
  const offset = clientOffset(address);
  const end = client.indexOf(0, offset);
  return client.subarray(offset, end).toString('latin1');
}

const CLIENT_CODE_REGIONS = Object.freeze([
  ['nu_ctr_map_ctor', 0x004d_71b0, 0x004d_7257, 'function', '62330e078466b44193a380852419bfb19077e84a312e6ba667aa0b4e33ae7cc5'],
  ['map_otf_draw', 0x004d_7400, 0x004d_848e, 'confirmed-code-interval', '18c29af648f9da5f2a728ec6ad8bdfbb5b106016d874703bae0b094ece38341f'],
  ['map_throttled_draw', 0x004d_84b0, 0x004d_8d30, 'function', 'bf2b1413c4fead5388680983f2141f37e82687a11108e12b161ca841d4f203da'],
  ['hud_ctor', 0x004f_d4b0, 0x004f_e969, 'function', '713483e14b92909be95f2c2a0f952f51700f0cadc88f94231a0c530dc6b3ca3a'],
  ['minimap_setup', 0x0051_a630, 0x0051_a944, 'function', 'e1f3c3f426c560a855cde71d352e53c953c964b1e532090ec47f5cd7cafd9c2b'],
  ['minimap_ext_writer', 0x0051_ab20, 0x0051_ab68, 'function', '667667ca0a7293d5f30332c26801db754a31881f8226d6c48da1d0660524dfb0'],
  ['map_frame_ctor', 0x0054_8ef0, 0x0054_8f1a, 'function', 'df12cbf0d4e4295b2b8ec868020802a37db54c9a2418b2f722c2f1b3825dac32'],
  ['map_frame_setup', 0x0054_8f50, 0x0054_904c, 'function', 'd162b69e0ee8ea4894f0d0164f280411b209cfeb8b63ac71abecce19436294ae'],
  ['map_ctor', 0x0051_7460, 0x0051_748a, 'function', 'f5e527d66cc4dbe81caa7b3bed57a5a912d2e01ca95d02df05e168fa8e8fee92'],
  ['map_setup', 0x0051_74c0, 0x0051_7602, 'function', '92e5185777f8ecc590e777a85fc910ecddeb015b5434775b037393142786ba16'],
  ['map_set_frame', 0x0051_7770, 0x0051_7784, 'function', 'd741b5556aee08bebf384760bd1d6c3d65cd3744af4ca1818dee9a859ccdf87f'],
  ['map_set_direction', 0x0051_7790, 0x0051_77a4, 'function', '73a5cfaea546c52ab5e1ccd5a9700a61351ce33d1f4fe40ca537e515e153ac74'],
  ['animation_schedule', 0x004f_a150, 0x004f_a1ef, 'function', 'e10db0701beed3425d25fba5ac47076f1924433498e96652287950fc1e04b451'],
  ['region_title_animation', 0x0055_5fc0, 0x0055_627d, 'function', 'fcfff8a4dbe9781c130bf27e8957b705e147f912789026961cfb177f25ea715c'],
  ['message_announce', 0x0050_23b0, 0x0050_2585, 'function', '63cd1b4d5560895ddce1eb6040c4eec77fd7c62f2fc14539da1404d54d79cd11'],
  ['message_render', 0x0050_0e20, 0x0050_1035, 'function', '4f52ba887930e87b349ba91d6e22a39fb6e677d096fb32cc7dd8621df0442aef'],
  ['message_template', 0x004f_b610, 0x004f_b62f, 'function', '945b28ed93a1dc1cb97b9103c78e452d8b25d0f6e492a1d5e17826b2572e79da'],
  ['message_color', 0x004f_b670, 0x004f_b694, 'function', 'eba299abc1b99bb0b633609b75dbf19a8b82de84abd18954d386e7ad357de846'],
  ['title_text_helper', 0x004f_3490, 0x004f_35bb, 'function', '795198c8041bbf25ee74c26cbf1db4a2e16570e12c05c30bf333e4bfccd0208e'],
  ['color_debug', 0x0048_ccf0, 0x0048_cddc, 'function', 'edd476df8c0cfd8a0afc3b42370a1d2fd100482775bcb2d450703e37484b62a0'],
  ['location_load', 0x0058_72e0, 0x0058_7634, 'function', '745277c3c538be2fd7ffc7a308f7b554fc4827eecc936811d7c5354a68b26519'],
  ['location_name_bind', 0x0058_7270, 0x0058_72d4, 'function', '9f96af707cb1b0264e5271810f77bd994a0467a72b37a73a050c01d01aae28f2'],
  ['location_name_reuse', 0x0058_71b0, 0x0058_726a, 'function', '74f5706f092f3a7af7aec088a445c190942ea42976d32a2a36fa884e6e72774c'],
  ['location_refresh', 0x0058_7b70, 0x0058_7dcf, 'function', '84525c3f57fee708a3e40edc9c6e57d84a537491f81cd8cd9dac6925b3b9adb4'],
  ['location_refresh_secondary', 0x0058_7dd0, 0x0058_7fcb, 'function', '4a4b50a70f5dd08137a2cebda65a5ba85ec0d756aa5261d9fc4fc42f424c82e0'],
  ['location_find_id', 0x0058_7790, 0x0058_77c5, 'function', '295b8c59e1a110dd488708e70c41a500e0621e57755719abb3554a5f845f75fb'],
  ['zone_bit0_getter', 0x0058_6360, 0x0058_6370, 'function', '3b201e748dc81c5c52ffeb3efba1e7b886879320c99169cb7876b20d80e712a2'],
  ['zone_flag0_getter', 0x0058_7040, 0x0058_7058, 'function', 'da02c6657945c0a33d36f16908344f75c8bd9d72af2be927674b924985947660'],
  ['zone_name_getter', 0x0058_7020, 0x0058_7034, 'function', '75b746e6d06cc06319be370900938aeed99d56104a896f3255a115672882f816'],
  ['config_load', 0x0050_4d40, 0x0050_6b88, 'function', 'bbc06fdbd78b21e698129b3bdab57bad28c8280f420e04a476e2b7ac68838491'],
  ['config_save', 0x0050_6c70, 0x0050_76dd, 'function', '120c3cf0c3d0388cd9f2511979dfc4414c67754c6aba754c8c8f17601b2b763d'],
  ['message_ring_push', 0x004d_ef40, 0x004d_f07f, 'function', '84bfccf8904afe42e985539c890f20fbf5f6dcd39dbd55b7842022e2305d522c'],
  ['region_refresh_main', 0x0047_bca1, 0x0047_bdcf, 'confirmed-code-interval', '13aabc1fee188c4a31e11c59ae99965cd120fb5a48811c86923a94ccdbd56569'],
]);

const codeRegionMap = new Map();
const codeRegionEvidence = [];
for (const [name, start, end, kind, expectedSha] of CLIENT_CODE_REGIONS) {
  const bytes = clientSlice(start, end - start);
  const digest = sha256(bytes);
  assertEqual(`codeRegion.${name}.sha256`, digest, expectedSha);
  const entry = {
    name,
    kind,
    start: hex(start),
    endExclusive: hex(end),
    bytes: bytes.length,
    sha256: digest,
    first16Hex: bytes.subarray(0, 16).toString('hex'),
  };
  codeRegionMap.set(name, { ...entry, startNumeric: start, endNumeric: end });
  codeRegionEvidence.push(entry);
}

const FLOAT_CONSTANTS = Object.freeze([
  ['minus2000', 0x0067_0aa8, -2000],
  ['zero', 0x0066_e904, 0],
  ['sixThousand', 0x0066_e9b0, 6000],
  ['nineThousandFiveHundred', 0x0067_0aa4, 9500],
  ['oneHundredThousand', 0x0067_0aa0, 100000],
  ['minus800', 0x0067_0a9c, -800],
  ['threeThousandTwoHundred', 0x0067_0a98, 3200],
  ['twoThousandSixHundred', 0x0067_0a94, 2600],
  ['fiveThousand', 0x0066_e9b4, 5000],
  ['nineThousand', 0x0067_0a90, 9000],
  ['fourThousand', 0x0067_0a8c, 4000],
  ['minus4000', 0x0067_0a88, -4000],
  ['minus400', 0x0067_0a84, -400],
  ['oneThousandSixHundred', 0x0067_0a80, 1600],
  ['sevenThousand', 0x0067_0a7c, 7000],
  ['twoHundred', 0x0066_ea5c, 200],
]);
const floatConstantsEvidence = {};
for (const [name, address, expected] of FLOAT_CONSTANTS) {
  const actual = clientFloat(address);
  assertEqual(`floatConstant.${name}.value`, actual, expected);
  floatConstantsEvidence[name] = {
    address: hex(address),
    rawHex: clientHex(address, 4),
    value: actual,
  };
}

const RAW_ANCHORS = Object.freeze([
  ['mapDraw.width512Gate', 0x004d_742c, '817e1800020000'],
  ['mapDraw.counterLoad', 0x004d_7435, '8b0d246b8300'],
  ['mapDraw.divisor10', 0x004d_743e, 'bf0a000000'],
  ['mapDraw.increment', 0x004d_7445, '41'],
  ['mapDraw.counterStore', 0x004d_7446, '890d246b8300'],
  ['mapDraw.throttleCall', 0x004d_745a, 'e851100000'],
  ['ge.exclude120', 0x004d_752b, '83fb79'],
  ['ge.exclude121', 0x004d_7530, '83fb78'],
  ['ge.exclude131', 0x004d_7535, '81fb83000000'],
  ['ge.pathMapGe', 0x004d_7558, '68901f8000'],
  ['ge.global', 0x004d_7564, 'a3106b8300'],
  ['ge.targetX', 0x004d_760d, 'c744242cd0070000'],
  ['ge.targetY', 0x004d_7615, 'c74424301c250000'],
  ['noImage.targetX', 0x004d_772e, 'c744242cd0070000'],
  ['noImage.targetY', 0x004d_7736, 'c744243010270000'],
  ['ep.exclude221', 0x004d_77c3, '81fbdd000000'],
  ['ep.exclude222', 0x004d_77cb, '81fbde000000'],
  ['ep.exclude122', 0x004d_77d3, '83fb7a'],
  ['ep.exclude322', 0x004d_77d8, '81fb42010000'],
  ['ep.pathMapEs', 0x004d_77fb, '687c1f8000'],
  ['ep.global', 0x004d_7807, 'a3186b8300'],
  ['ep.targetX', 0x004d_78b0, 'c744242c20030000'],
  ['ep.targetY', 0x004d_78b8, 'c7442430280a0000'],
  ['el.exclude321', 0x004d_7945, '81fb41010000'],
  ['el.exclude322', 0x004d_794d, '81fb42010000'],
  ['el.pathMapEl', 0x004d_7970, '68681f8000'],
  ['el.global', 0x004d_797c, 'a3146b8300'],
  ['el.targetX', 0x004d_7a25, 'c744242c78ecffff'],
  ['el.targetY', 0x004d_7a2d, 'c744243070170000'],
  ['es.exclude420', 0x004d_7aba, '81fba4010000'],
  ['es.pathMapEp', 0x004d_7b05, '68541f8000'],
  ['es.global', 0x004d_7b11, 'a3206b8300'],
  ['es.targetX', 0x004d_7b98, 'c744242ca00f0000'],
  ['es.targetY', 0x004d_7ba0, 'c744243040060000'],
  ['fr.pathMapFr', 0x004d_7c48, '68401f8000'],
  ['fr.global', 0x004d_7c54, 'a31c6b8300'],
  ['fr.targetXStoreEbp', 0x004d_7cdb, '896c242c'],
  ['fr.targetY', 0x004d_7cdf, 'c7442430581b0000'],
  ['throttle.geTargetX', 0x004d_85b8, 'bfee020000'],
  ['throttle.geTargetY', 0x004d_85bd, 'bd66040000'],
  ['throttle.epTargetX', 0x004d_8776, 'bfe2040000'],
  ['throttle.epTargetY', 0x004d_877b, 'bd52030000'],
  ['throttle.elTargetX', 0x004d_883f, 'bfe3040000'],
  ['throttle.elTargetY', 0x004d_8844, 'bdef020000'],
  ['throttle.esTargetX', 0x004d_8901, 'bfee020000'],
  ['throttle.frTargetX', 0x004d_89c7, 'bfdc050000'],
  ['throttle.frTargetY', 0x004d_89cc, 'bd46050000'],
  ['nuCtrMap.vtableImmediate', 0x004d_71e9, 'fc096700'],
  ['nuCtrMap.vtableSlot23', 0x0067_0a58, '00744d00'],
  ['map.namePush', 0x0051_7463, '68a0538000'],
  ['map.vtableImmediate', 0x0051_7482, 'e8366700'],
  ['map.windowId48', 0x0051_756a, '6a48'],
  ['map.nuCtrMapCall', 0x0051_75d5, 'e8d6fbfbff'],
  ['map.windowOwner54', 0x0051_75f6, '897154'],
  ['map.setFrameSlot9c', 0x0051_777b, '89889c000000'],
  ['map.setDirectionSlota0', 0x0051_779b, '8988a0000000'],
  ['mapFrame.namePush', 0x0054_8ef3, '68205f8000'],
  ['mapFrame.vtableImmediate', 0x0054_8f12, '7c3e6700'],
  ['mapFrame.windowId5d', 0x0054_8fb0, '6a5d'],
  ['mapFrame.imagePath', 0x0054_8fd6, '682c5f8000'],
  ['minimap.vtableImmediate', 0x0051_a5e7, '54376700'],
  ['minimap.imagePath', 0x0051_a700, '6848568000'],
  ['minimap.nuCtrMapWidth141', 0x0051_a773, 'bf8d000000'],
  ['minimap.nuCtrMapHeight146', 0x0051_a778, 'bb92000000'],
  ['minimap.nuCtrMapFlag1', 0x0051_a780, '6a01'],
  ['minimap.nuCtrMapCall', 0x0051_a787, 'e824cafbff'],
  ['config.useMinimapExtKey', 0x0050_4fde, '7c468000'],
  ['location.compare0x3a4', 0x0058_730b, '81ffa4030000'],
  ['location.rewrite0x3b5', 0x0058_7313, 'bfb5030000'],
  ['location.zero2800Bytes', 0x0058_72ec, 'b9bc020000'],
  ['location.commentPrefix', 0x0058_737a, '3c23'],
  ['location.terminator', 0x0058_737e, '3c24'],
  ['region.refresh.zoneBit0Test', 0x0047_bce0, '84c0'],
  ['region.refresh.whitelist120', 0x0047_bd87, '663d7800'],
  ['region.refresh.whitelist121', 0x0047_bd8d, '663d7900'],
  ['region.refresh.whitelist122', 0x0047_bd75, '663d7a00'],
  ['region.refresh.whitelist221', 0x0047_bd93, '663ddd00'],
  ['region.refresh.whitelist222', 0x0047_bd7b, '663dde00'],
  ['region.refresh.whitelist321', 0x0047_bd99, '663d4101'],
  ['region.refresh.whitelist322', 0x0047_bd81, '663d4201'],
  ['region.refresh.messageId26', 0x0047_bd38, '6a1a'],
  ['region.refresh.titleFont20', 0x0047_bd2b, '6a14'],
  ['titleAnimation.helperCall', 0x0055_5feb, 'e8a0d4f9ff'],
  ['titleAnimation.firstScheduleCall', 0x0055_6041, 'e80a41faff'],
  ['titleAnimation.lastScheduleCall', 0x0055_6272, 'e8d93efaff'],
  ['messageFilter.mode3Param1Zero', 0x0050_242f, '83f803'],
  ['messageFilter.mode3Param1Nonzero', 0x0050_2450, '83f803'],
  ['messageTemplate.fallback', 0x004f_b629, 'b8b0318000'],
  ['messageColor.indexFormula', 0x004f_b680, 'd0c1e20503d0'],
  ['messageRender.outputPrecondition', 0x0050_0ed3, '8b8be4000000'],
  ['messageRender.newlinePointer', 0x0050_0f6c, '68f4158000'],
  ['colorDebug.formatPointer', 0x0048_cd36, '04ff7f00'],
  ['zoneFlag0.mask', 0x0058_7055, '2401'],
]);

const rawAnchorEvidence = {};
for (const [id, address, expectedHex] of RAW_ANCHORS) {
  const actual = clientHex(address, expectedHex.length / 2);
  assertEqual(`rawAnchor.${id}`, actual, expectedHex);
  rawAnchorEvidence[id] = { address: hex(address), bytesHex: actual };
}

const CALL_ANCHORS = Object.freeze([
  ['mapDraw.throttle', 0x004d_745a, 0x004d_84b0],
  ['map.setup.nuCtrMap', 0x0051_75d5, 0x004d_71b0],
  ['minimap.setup.nuCtrMap', 0x0051_a787, 0x004d_71b0],
  ['mapFrame.setup.imageLoader', 0x0054_8fdd, 0x004b_a9e0],
  ['minimap.setup.imageLoader', 0x0051_a707, 0x004b_a9e0],
  ['hud.constructMinimap', 0x004f_d849, 0x0051_a5d0],
  ['hud.setupMinimap', 0x004f_d86c, 0x0051_a630],
  ['hud.constructMinDirection', 0x004f_d881, 0x0054_16e0],
  ['hud.setupMinDirection', 0x004f_d8aa, 0x0054_1750],
  ['hud.constructMapFrame', 0x004f_d8bf, 0x0054_8ef0],
  ['hud.setupMapFrame', 0x004f_d8e1, 0x0054_8f50],
  ['hud.constructMap', 0x004f_d8f6, 0x0051_7460],
  ['hud.setupMap', 0x004f_d918, 0x0051_74c0],
  ['hud.mapSetFrame', 0x004f_d92f, 0x0051_7770],
  ['hud.mapSetDirection', 0x004f_d946, 0x0051_7790],
  ['minimapExt.writerCaller', 0x0041_0544, 0x0051_ab20],
  ['regionRefresh.zoneBit0', 0x0047_bcdb, 0x0058_6360],
  ['regionRefresh.locationResolver', 0x0047_bd04, 0x0058_7b70],
  ['regionRefresh.titleAnimation', 0x0047_bd2e, 0x0055_5fc0],
  ['regionRefresh.messageAnnounce', 0x0047_bd3e, 0x0050_23b0],
  ['regionRefresh.whitelistName', 0x0047_bda5, 0x0058_7020],
  ['titleAnimation.titleHelper', 0x0055_5feb, 0x004f_3490],
  ['titleAnimation.firstSchedule', 0x0055_6041, 0x004f_a150],
  ['titleAnimation.lastSchedule', 0x0055_6272, 0x004f_a150],
]);
const callAnchorEvidence = {};
for (const [id, callAddress, expectedTarget] of CALL_ANCHORS) {
  const opcode = clientSlice(callAddress, 1)[0];
  assertEqual(`callAnchor.${id}.opcode`, opcode, 0xe8);
  const displacement = clientSlice(callAddress + 1, 4).readInt32LE(0);
  const target = (callAddress + 5 + displacement) >>> 0;
  assertEqual(`callAnchor.${id}.target`, hex(target), hex(expectedTarget));
  callAnchorEvidence[id] = {
    callsite: hex(callAddress),
    bytesHex: clientHex(callAddress, 5),
    target: hex(target),
  };
}

const STRING_ANCHORS = Object.freeze([
  ['map.name', 0x0080_53a0, 'Map'],
  ['mapFrame.name', 0x0080_5f20, 'MapFrame'],
  ['minimap.name', 0x0080_5640, 'Minimap'],
  ['mapFrame.path', 0x0080_5f2c, 'uidata\\MapFrame.png'],
  ['minimap.path', 0x0080_5648, 'uidata\\Minimap.png'],
  ['config.useMinimapExt', 0x0080_467c, 'UseMinimapExt'],
  ['location.pathLocale', 0x0080_8f80, 'lang/%d/location.txt'],
  ['location.pathDirect', 0x0080_8fa8, '/lang/%d/location.txt'],
  ['location.parseFormat', 0x0080_8f98, '%d %d %d %d %d'],
  ['message.emptyFallback', 0x0080_31b0, 'Empty Msg String'],
  ['message.debugFormat', 0x007f_ff04, 'index %i, r(%i) g(%i) b(%i)'],
  ['message.logFormat', 0x0080_3268, '[%04d-%02d-%02d %02d:%02d:%02d] %s\n'],
  ['title.fontFamily', 0x007f_f418, 'Arial'],
]);
const stringAnchorEvidence = {};
for (const [id, address, expected] of STRING_ANCHORS) {
  const actual = clientCString(address);
  assertEqual(`stringAnchor.${id}`, actual, expected);
  stringAnchorEvidence[id] = {
    address: hex(address),
    bytes: Buffer.byteLength(actual, 'latin1'),
    text: actual,
  };
}
assertJsonEqual(
  'stringAnchor.message.newline.bytes',
  [...clientSlice(0x0080_15f4, 2)],
  [0x0a, 0x00],
);
stringAnchorEvidence['message.newline'] = {
  address: hex(0x0080_15f4),
  bytes: 2,
  rawHex: clientHex(0x0080_15f4, 2),
  text: '\n',
};

const imagePathAddressEvidence = {};
for (const [region, address, expected] of [
  ['fr', 0x0080_1f40, 'uidata\\map-fr.png'],
  ['epWrongPick', 0x0080_1f54, 'uidata\\map-ep.png'],
  ['el', 0x0080_1f68, 'uidata\\map-el.png'],
  ['esWrongPick', 0x0080_1f7c, 'uidata\\map-es.png'],
  ['ge', 0x0080_1f90, 'uidata\\map-ge.png'],
]) {
  const actual = clientCString(address);
  assertEqual(`pathString.${region}`, actual, expected);
  imagePathAddressEvidence[region] = {
    address: hex(address),
    text: actual,
  };
}

const CLIENT_STRUCTURE = Object.freeze({
  peOffset: clientPe.peOffset,
  machine: clientPe.machine,
  sectionCount: clientPe.sectionCount,
  optionalHeaderSize: clientPe.optionalHeaderSize,
  magic: hex(clientPe.magic),
  imageBase: hex(clientPe.imageBase),
  sections: clientPe.sections,
});

function parsePng(buffer, key) {
  assertEqual(`png.${key}.signature`, buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  let offset = 8;
  let width = null;
  let height = null;
  let bitDepth = null;
  let colorType = null;
  let interlace = null;
  const chunks = [];
  let sawIend = false;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcEnd = dataEnd + 4;
    if (crcEnd > buffer.length) throw new Error(`truncated PNG chunk ${type}`);
    const storedCrc = buffer.readUInt32BE(dataEnd);
    const computedCrc = crc32(buffer.subarray(offset + 4, dataEnd)) >>> 0;
    check(
      `png.${key}.${type}.${offset}.crc`,
      storedCrc === computedCrc,
      `${hex(storedCrc)} == ${hex(computedCrc)}`,
    );
    chunks.push({ type, length, offset });
    if (type === 'IHDR') {
      width = buffer.readUInt32BE(dataStart);
      height = buffer.readUInt32BE(dataStart + 4);
      bitDepth = buffer[dataStart + 8];
      colorType = buffer[dataStart + 9];
      interlace = buffer[dataStart + 12];
    }
    if (type === 'IEND') {
      sawIend = true;
      offset = crcEnd;
      break;
    }
    offset = crcEnd;
  }
  check(`png.${key}.ihdr.present`, width !== null && height !== null, `${width}x${height}`);
  check(`png.${key}.iend.present`, sawIend, sawIend ? 'present' : 'missing');
  assertEqual(`png.${key}.trailingBytes`, offset, buffer.length);
  return { width, height, bitDepth, colorType, interlace, chunks };
}

const UIDATA_ASSET_SPECS = Object.freeze([
  {
    key: 'mapEl',
    entryName: '/map-el.png',
    offset: 2_495_706,
    storedSize: 1_911_401,
    size: 1_911_394,
    decodedSha256: 'ba960adada6a0042f78da7413936ea32e357e879edb0fe7d941de45990a10e33',
    width: 1251,
    height: 751,
    assetNameRegion: 'el',
    usedByCurrentRegion: 'el',
  },
  {
    key: 'mapEp',
    entryName: '/map-ep.png',
    offset: 4_407_100,
    storedSize: 756_542,
    size: 756_533,
    decodedSha256: '11188471c8cc90015e953445aaed2ca3a91c07ebdd256e344368d36b771fecf9',
    width: 750,
    height: 750,
    assetNameRegion: 'ep',
    usedByCurrentRegion: 'es',
  },
  {
    key: 'mapEs',
    entryName: '/map-es.png',
    offset: 5_163_633,
    storedSize: 2_129_792,
    size: 2_129_803,
    decodedSha256: 'a743339c841acc795bf7a9dcc3726a5a399d3f96d0643b6010221ed59b43c7b9',
    width: 1250,
    height: 850,
    assetNameRegion: 'es',
    usedByCurrentRegion: 'ep',
  },
  {
    key: 'mapFr',
    entryName: '/map-fr.png',
    offset: 7_293_436,
    storedSize: 3_833_740,
    size: 3_833_735,
    decodedSha256: 'de8a2154ac017862a652592d6b349b08918cc345f8cecb74696f6be99c55a215',
    width: 1500,
    height: 1350,
    assetNameRegion: 'fr',
    usedByCurrentRegion: 'fr',
  },
  {
    key: 'mapGe',
    entryName: '/map-ge.png',
    offset: 11_127_171,
    storedSize: 1_640_201,
    size: 1_640_194,
    decodedSha256: '6af85f4a985e33e5fa4837a93ed3ba8926858645ee22624c52b9250b2ba8818c',
    width: 750,
    height: 1126,
    assetNameRegion: 'ge',
    usedByCurrentRegion: 'ge',
  },
  {
    key: 'mapFrame',
    entryName: '/MapFrame.png',
    offset: 12_767_365,
    storedSize: 320_493,
    size: 320_480,
    decodedSha256: '00092869981551707acaa69e528c2f2896b20edb4c146f372d327de3d32d672d',
    width: 540,
    height: 540,
    assetNameRegion: 'ui-frame',
    usedByCurrentRegion: 'ui-frame',
  },
  {
    key: 'minimap',
    entryName: '/Minimap.png',
    offset: 13_211_141,
    storedSize: 5_823,
    size: 5_811,
    decodedSha256: '84e016c929fc263343ad344901bd697ef7bf62f599fbdfe43e7fa2f5866ca213',
    width: 141,
    height: 146,
    assetNameRegion: 'ui-minimap',
    usedByCurrentRegion: 'ui-minimap',
  },
]);

const uidataIndex = readGrsIndex(uidataBuffer);
assertEqual('uidata.magic', uidataIndex.magic, 'GAYAX GAME RESOURCE STORAGE v0.1');
assertEqual('uidata.version', uidataIndex.version, 0);
assertEqual('uidata.root', uidataIndex.root, '/uidata');
assertEqual('uidata.entryCount', uidataIndex.entries.length, 108);
assertEqual('uidata.directoryOffset', uidataIndex.directoryOffset, 73);
assertEqual('uidata.dataOffset', uidataIndex.dataOffset, 4_469);
assertEqual('uidata.declaredDataLength', uidataIndex.dataLength, 15_911_700);
assertEqual('uidata.absoluteEnd', uidataIndex.dataOffset + uidataIndex.dataLength, uidataBuffer.length);
assertEqual('uidata.uniqueEntryNames', new Set(uidataIndex.entries.map((entry) => entry.name)).size, 108);
assertEqual('uidata.rootHash.bytes', uidataIndex.rootHash.length, 16);
assertEqual('uidata.rootHash.hex', uidataIndex.rootHash.toString('hex'), 'c0df0bdaabe36d2d327788d13db5fbb6');

const uidataKeyStream = createKeyStream();
const uidataByName = new Map(uidataIndex.entries.map((entry) => [entry.name, entry]));
const assetEvidence = {};
for (const spec of UIDATA_ASSET_SPECS) {
  const entry = uidataByName.get(spec.entryName);
  check(`uidata.entry.${spec.key}.present`, Boolean(entry), spec.entryName);
  assertEqual(`uidata.entry.${spec.key}.offset`, entry.offset, spec.offset);
  assertEqual(`uidata.entry.${spec.key}.storedSize`, entry.storedSize, spec.storedSize);
  assertEqual(`uidata.entry.${spec.key}.size`, entry.size, spec.size);
  const decoded = decodeGrsResource(uidataBuffer, uidataIndex, entry, uidataKeyStream);
  assertEqual(`uidata.entry.${spec.key}.decodedBytes`, decoded.length, spec.size);
  assertEqual(`uidata.entry.${spec.key}.decodedSha256`, sha256(decoded), spec.decodedSha256);
  const png = parsePng(decoded, spec.key);
  assertEqual(`uidata.entry.${spec.key}.width`, png.width, spec.width);
  assertEqual(`uidata.entry.${spec.key}.height`, png.height, spec.height);
  assetEvidence[spec.key] = {
    entryName: spec.entryName,
    grsOffset: entry.offset,
    storedSize: entry.storedSize,
    decodedSize: entry.size,
    decodedSha256: sha256(decoded),
    png: {
      width: png.width,
      height: png.height,
      bitDepth: png.bitDepth,
      colorType: png.colorType,
      interlace: png.interlace,
      chunkTypes: [...new Set(png.chunks.map((chunk) => chunk.type))],
      chunkCount: png.chunks.length,
    },
    assetNameRegion: spec.assetNameRegion,
    usedByCurrentRegion: spec.usedByCurrentRegion,
  };
}

const uidataMapEntries = uidataIndex.entries
  .filter((entry) => /^\/map-(?:el|ep|es|fr|ge)\.png$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort();
assertJsonEqual(
  'uidata.mapEntrySet',
  uidataMapEntries,
  ['/map-el.png', '/map-ep.png', '/map-es.png', '/map-fr.png', '/map-ge.png'],
);
assertEqual(
  'uidata.baseMapEntryCount',
  uidataIndex.entries.filter((entry) => /^\/base\d+\.(?:png|dds)$/i.test(entry.name)).length,
  0,
);

function parseLocationText(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer);
  const lines = decoded.split(/\r?\n/);
  const records = [];
  let lineIndex = 0;
  while (lineIndex < lines.length) {
    const line = lines[lineIndex];
    if (line.startsWith('#')) {
      lineIndex += 1;
      continue;
    }
    if (line.startsWith('$')) break;
    if (line === '' && lineIndex >= lines.length - 1) break;
    const cn = line;
    const en = lines[lineIndex + 1];
    const columns = lines[lineIndex + 2]?.trim().split(/\s+/).map(Number) ?? [];
    if (columns.length !== 5 || columns.some((value) => !Number.isInteger(value))) {
      throw new Error(`location record parse failure at line ${lineIndex + 1}`);
    }
    const [x, y, third, radius, id] = columns;
    records.push({
      index: records.length,
      sourceLine: lineIndex + 1,
      cn,
      en,
      cnRef: `loc:${records.length}:cn`,
      enRef: `loc:${records.length}:en`,
      x,
      y,
      third,
      radius,
      id,
    });
    lineIndex += 3;
  }
  return { decoded, lines, records, terminatorLine: lineIndex + 1 };
}

const locationParsed = parseLocationText(inputBuffers.locationText);
const locationRecordSummary = (record) => ({
  index: record.index,
  sourceLine: record.sourceLine,
  cn: record.cn,
  en: record.en,
  x: record.x,
  y: record.y,
  third: record.third,
  radius: record.radius,
  id: record.id,
});
assertEqual('location.bytes', inputBuffers.locationText.length, 2097);
assertEqual('location.crlfCount', (locationParsed.decoded.match(/\r\n/g) ?? []).length, 142);
assertEqual('location.lineCount', locationParsed.lines.length, 143);
assertEqual('location.terminatorLine', locationParsed.terminatorLine, 142);
assertEqual('location.recordCount', locationParsed.records.length, 47);
assertEqual('location.uniqueIds', new Set(locationParsed.records.map((record) => record.id)).size, 47);
assertJsonEqual('location.record0', locationRecordSummary(locationParsed.records[0]), {
  index: 0,
  sourceLine: 1,
  cn: '肯塔城堡',
  en: 'kendar castle',
  x: -613,
  y: 9195,
  third: 0,
  radius: 0,
  id: 10101,
});
assertJsonEqual('location.record46', locationRecordSummary(locationParsed.records[46]), {
  index: 46,
  sourceLine: 139,
  cn: '乔尼据点',
  en: 'Journee Keep',
  x: 4310,
  y: 5720,
  third: 0,
  radius: 200,
  id: 1412,
});
assertJsonEqual('location.record3', {
  cn: locationParsed.records[3].cn,
  en: locationParsed.records[3].en,
  x: locationParsed.records[3].x,
  y: locationParsed.records[3].y,
  third: locationParsed.records[3].third,
  radius: locationParsed.records[3].radius,
  id: locationParsed.records[3].id,
}, {
  cn: '图本萨',
  en: 'trupenza',
  x: -1830,
  y: 8620,
  third: 0,
  radius: 200,
  id: 1101,
});
assertJsonEqual('location.record4', {
  cn: locationParsed.records[4].cn,
  en: locationParsed.records[4].en,
  x: locationParsed.records[4].x,
  y: locationParsed.records[4].y,
  radius: locationParsed.records[4].radius,
  id: locationParsed.records[4].id,
}, {
  cn: '哈尔克',
  en: 'hark',
  x: -1180,
  y: 8830,
  radius: 200,
  id: 1102,
});

const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);
function parseZonesText(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/, '');
  const lines = decoded.split(/\r?\n/);
  const records = [];
  for (let lineIndex = 0; lineIndex < lines.length;) {
    if (!lines[lineIndex].trim()) {
      lineIndex += 1;
      continue;
    }
    const idLine = lines[lineIndex];
    if (!idLine.startsWith('#')) throw new Error(`zones.txt line ${lineIndex + 1} is not #ZoneID`);
    const zoneId = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const originLine = lines[lineIndex + 4] ?? '';
    const sizeLine = lines[lineIndex + 5] ?? '';
    const [xMin, yMin] = originLine.trim().split(/\s+/).map(Number);
    const [width, height] = sizeLine.trim().split(/\s+/).map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    if (!Number.isInteger(zoneId) || ![xMin, yMin, width, height].every(Number.isInteger) || !PE_TYPE_BITS.has(type)) {
      throw new Error(`zones.txt parse failure at line ${lineIndex + 1}`);
    }
    const flags = (flagLine[0] === '1' ? 1 : 0) | (flagLine[2] === '1' ? 8 : 0);
    const typeBits = PE_TYPE_BITS.get(type);
    records.push({
      recordOrder: records.length,
      recordOffset: records.length * 44,
      zoneId,
      name,
      nameRef: `zone:${zoneId}`,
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
      sourceLine: lineIndex + 1,
    });
    lineIndex += 6;
  }
  return { decoded, lines, records };
}

const zonesParsed = parseZonesText(inputBuffers.zonesText);
assertEqual('zones.recordCount', zonesParsed.records.length, 49);
assertEqual('zones.uniqueIds', new Set(zonesParsed.records.map((record) => record.zoneId)).size, 49);
const zoneById = new Map(zonesParsed.records.map((record) => [record.zoneId, record]));

const BIT0_ZONE_IDS = Object.freeze([107, 120, 121, 131, 122, 221, 222, 321, 322, 420, 520]);
const BIT0_WHITELIST_IDS = Object.freeze([120, 121, 122, 221, 222, 321, 322]);
assertJsonEqual(
  'zones.bit0.ids',
  zonesParsed.records.filter((record) => (record.runtimeFlags & 1) !== 0).map((record) => record.zoneId),
  [...BIT0_ZONE_IDS],
);
assertJsonEqual(
  'zones.bit0.differenceFromWhitelist',
  BIT0_ZONE_IDS.filter((id) => !BIT0_WHITELIST_IDS.includes(id)),
  [107, 131, 420, 520],
);
assertJsonEqual(
  'zones.bit0.whitelistCoveredByBit0',
  BIT0_WHITELIST_IDS.filter((id) => !BIT0_ZONE_IDS.includes(id)),
  [],
);
const bit0ZoneEvidence = BIT0_ZONE_IDS.map((zoneId) => {
  const zone = zoneById.get(zoneId);
  check(`zones.bit0.${zoneId}.present`, Boolean(zone), String(zoneId));
  assertEqual(`zones.bit0.${zoneId}.noBitOne`, zone.runtimeFlags & 2, 0);
  assertEqual(`zones.bit0.${zoneId}.zeroArea`, zone.width * zone.height, 0);
  return {
    zoneId,
    name: zone.name,
    flagLine: zone.flagLine,
    typeLine: zone.typeLine,
    runtimeFlags: zone.runtimeFlags,
    hasBit0: (zone.runtimeFlags & 1) !== 0,
    hasBit1: (zone.runtimeFlags & 2) !== 0,
    rectangle: [zone.xMin, zone.yMin, zone.width, zone.height],
    inDirectNameWhitelist: BIT0_WHITELIST_IDS.includes(zoneId),
  };
});
const bit0DifferenceEvidence = bit0ZoneEvidence
  .filter((zone) => !zone.inDirectNameWhitelist)
  .map((zone) => ({
    zoneId: zone.zoneId,
    name: zone.name,
    reason:
      'runtimeFlags bit0 is set but this ID is absent from the seven direct FUN_00587020 comparisons; the bit0=1 branch reaches no resolver/title/0x1a call and returns without an observed name update.',
  }));
assertJsonEqual(
  'zones.bit0.differenceEvidence.ids',
  bit0DifferenceEvidence.map((zone) => zone.zoneId),
  [107, 131, 420, 520],
);

function parseMsgDat(buffer) {
  assertEqual('msgDat.header.capacity', buffer.readUInt32LE(0), 3000);
  assertEqual('msgDat.header.reserved', buffer.readUInt32LE(4), 0);
  assertEqual('msgDat.recordLength', 264, 264);
  assertEqual('msgDat.physicalCapacityBytes', 8 + 3000 * 264, 792_008);
  assertEqual('msgDat.trailingBytes', buffer.length - (8 + 3000 * 264), 2_632);
  const trailer = buffer.subarray(8 + 3000 * 264);
  check('msgDat.trailerAllZero', trailer.every((byte) => byte === 0), String(trailer.length));
  const records = [];
  let activeCount = 0;
  let lastNonZeroIndex = -1;
  for (let index = 0; index < 3000; index += 1) {
    const offset = 8 + index * 264;
    const record = buffer.subarray(offset, offset + 264);
    const sequence = record.readUInt32LE(0);
    const normalColorIndex = record.readUInt32LE(4);
    const alternateColorIndex = record.readUInt32LE(8);
    const templateBytes = record.subarray(12);
    const templateNul = templateBytes.indexOf(0);
    const templateEnd = templateNul === -1 ? templateBytes.length : templateNul;
    const templateRaw = templateBytes.subarray(0, templateEnd);
    const nonzero = record.some((byte) => byte !== 0);
    if (nonzero) {
      activeCount += 1;
      lastNonZeroIndex = index;
      assertEqual(`msgDat.record.${index}.sequence`, sequence, index);
    }
    if (record.some((byte) => byte !== 0) || [0, 26, 471].includes(index)) {
      records.push({
        index,
        offset,
        sequence,
        normalColorIndex,
        alternateColorIndex,
        templateRawHex: templateRaw.toString('hex'),
        template: new TextDecoder('gbk').decode(templateRaw),
        templateNulTerminatedBytes: templateEnd + 1,
        recordSha256: sha256(record),
      });
    }
  }
  let lastNonZeroByte = -1;
  for (let index = buffer.length - 1; index >= 0; index -= 1) {
    if (buffer[index] !== 0) {
      lastNonZeroByte = index;
      break;
    }
  }
  return {
    records,
    activeCount,
    lastNonZeroIndex,
    lastNonZeroByte,
    trailingAllZeroBytes: buffer.length - lastNonZeroByte - 1,
    trailerSha256: sha256(trailer),
  };
}

const msgDatParsed = parseMsgDat(inputBuffers.msgDat);
assertEqual('msgDat.activeRecordCount', msgDatParsed.activeCount, 472);
assertEqual('msgDat.lastNonZeroRecordIndex', msgDatParsed.lastNonZeroIndex, 471);
assertEqual('msgDat.lastNonZeroByte', msgDatParsed.lastNonZeroByte, 124_367);
assertEqual('msgDat.trailingAllZeroBytes', msgDatParsed.trailingAllZeroBytes, 670_272);
assertEqual('msgDat.trailerSha256', msgDatParsed.trailerSha256, '1afc4dc9a7aecbfbce4a992cf570812b46d677b0148b9ef646c38fe9d01c6b01');
const msgRecord26 = msgDatParsed.records.find((record) => record.index === 26);
assertEqual('msgDat.record26.offset', msgRecord26.offset, 6_872);
assertEqual('msgDat.record26.sequence', msgRecord26.sequence, 26);
assertEqual('msgDat.record26.normalColorIndex', msgRecord26.normalColorIndex, 4);
assertEqual('msgDat.record26.alternateColorIndex', msgRecord26.alternateColorIndex, 4);
assertEqual('msgDat.record26.template', msgRecord26.template, '进入%s地区。');
assertEqual('msgDat.record26.templateRawHex', msgRecord26.templateRawHex, 'bdf8c8eb2573b5d8c7f8a1a3');
assertEqual('msgDat.record26.recordSha256', msgRecord26.recordSha256, '399532e289a0983a318caf54b0e728a7071d59a152c009eae17d35869dd1382f');

function parseMsgDef(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/, '');
  const lines = decoded.split(/\r?\n/);
  const records = [];
  let commentCount = 0;
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    if (line === '') continue;
    if (line.startsWith('#')) {
      commentCount += 1;
      continue;
    }
    const fields = line.split(',').map((field) => field.trim());
    records.push({
      index: records.length,
      sourceLine: lineIndex + 1,
      rawLine: line,
      primaryColorName: fields[0],
      alternateColorName: fields[1],
      template: fields.slice(2).join(','),
    });
  }
  return { lines, records, commentCount };
}

const msgDefParsed = parseMsgDef(inputBuffers.msgDef);
assertEqual('msgDef.lineCount', msgDefParsed.lines.length, 508);
assertEqual('msgDef.recordCount', msgDefParsed.records.length, 472);
assertEqual('msgDef.commentCount', msgDefParsed.commentCount, 35);
assertEqual('msgDef.record26.sourceLine', msgDefParsed.records[26].sourceLine, 36);
assertEqual('msgDef.record26.primaryColorName', msgDefParsed.records[26].primaryColorName, 'CLOG_GREEN');
assertEqual('msgDef.record26.alternateColorName', msgDefParsed.records[26].alternateColorName, 'CLOG_GREEN');
assertEqual('msgDef.record26.template', msgDefParsed.records[26].template, '进入%s地区。');
assertEqual('msgDef.record26.matchesMsgDat', msgDefParsed.records[26].template, msgRecord26.template);

const COLOR_TABLE_START = 0x0080_24e8;
const COLOR_TABLE_BYTES = 64 * 4;
const colorTableBytes = clientSlice(COLOR_TABLE_START, COLOR_TABLE_BYTES);
assertEqual(
  'colorTable.sha256',
  sha256(colorTableBytes),
  '69dd3438091039a02bfceef23f91a695eb4f437c04381c1741187b93eb46176c',
);
const colorIndexOf = (index) => colorTableBytes.readUInt32LE(index * 4);
const rawColor4 = colorIndexOf(4);
assertEqual('colorTable.index4.raw', hex(rawColor4), '0xff8cfa3b');
const color4Debug = Object.freeze({
  index: 4,
  rawDwordHex: hex(rawColor4),
  rawDwordDecimal: rawColor4,
  alpha: (rawColor4 >>> 24) & 0xff,
  displayRed: (rawColor4 >>> 16) & 0xff,
  displayGreen: rawColor4 & 0xff,
  displayBlue: (rawColor4 >>> 8) & 0xff,
});
assertJsonEqual('color4Debug', color4Debug, {
  index: 4,
  rawDwordHex: '0xff8cfa3b',
  rawDwordDecimal: 4_287_429_179,
  alpha: 255,
  displayRed: 140,
  displayGreen: 59,
  displayBlue: 250,
});
assertEqual('colorDebug.formatString', clientCString(0x007f_ff04), 'index %i, r(%i) g(%i) b(%i)');

function parseIniValue(buffer, section, key) {
  const lines = buffer.toString('latin1').split(/\r?\n/);
  let currentSection = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1);
      continue;
    }
    if (currentSection?.toLowerCase() !== section.toLowerCase()) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    if (trimmed.slice(0, separator).trim().toLowerCase() === key.toLowerCase()) {
      return trimmed.slice(separator + 1).trim();
    }
  }
  return null;
}

const iniUseMinimapExtRaw = parseIniValue(inputBuffers.config, 'Interface', 'UseMinimapExt');
assertEqual('config.useMinimapExt.raw', iniUseMinimapExtRaw, '1');
const iniUseMinimapExt = Number(iniUseMinimapExtRaw);
assertEqual('config.useMinimapExt.value', iniUseMinimapExt, 1);

const nameRefText = new Map();
for (const record of locationParsed.records) {
  nameRefText.set(record.cnRef, record.cn);
  nameRefText.set(record.enRef, record.en);
}
for (const zone of zonesParsed.records) {
  nameRefText.set(zone.nameRef, zone.name);
}

function zoneCoordinate(worldCoordinate) {
  return Math.floor((worldCoordinate + 10_000_000) * 0.0001);
}

function lookupZoneNameRef({
  worldX,
  worldY,
  currentZoneId,
  zones,
  nameRefs,
}) {
  const current = zones.find((zone) => zone.zoneId === currentZoneId);
  if (!current) {
    return {
      foundCurrent: false,
      scanned: false,
      zoneX: zoneCoordinate(worldX),
      zoneY: zoneCoordinate(worldY),
      matchedRecordIndex: null,
      matchedZoneId: null,
      nameRef: null,
    };
  }
  if ((current.runtimeFlags & 2) === 0) {
    return {
      foundCurrent: true,
      scanned: false,
      zoneX: zoneCoordinate(worldX),
      zoneY: zoneCoordinate(worldY),
      matchedRecordIndex: null,
      matchedZoneId: current.zoneId,
      nameRef: current.nameRef,
    };
  }
  const zoneX = zoneCoordinate(worldX);
  const zoneY = zoneCoordinate(worldY);
  for (let index = 0; index < zones.length; index += 1) {
    const candidate = zones[index];
    if ((candidate.runtimeFlags & 2) === 0) continue;
    if (
      zoneX >= candidate.xMin
      && zoneX < candidate.xMin + candidate.width
      && zoneY >= candidate.yMin
      && zoneY < candidate.yMin + candidate.height
    ) {
      const matchedZoneId = candidate.zoneId;
      const nameRef = matchedZoneId === 0 ? current.nameRef : candidate.nameRef;
      if (!nameRefs.has(nameRef)) {
        throw new Error(`missing synthetic nameRef ${nameRef}`);
      }
      return {
        foundCurrent: true,
        scanned: true,
        zoneX,
        zoneY,
        matchedRecordIndex: index,
        matchedZoneId,
        nameRef,
      };
    }
  }
  return {
    foundCurrent: true,
    scanned: true,
    zoneX,
    zoneY,
    matchedRecordIndex: null,
    matchedZoneId: null,
    nameRef: current.nameRef,
  };
}

function createLocationResolver({
  records,
  zones,
  nameRefs,
  acp = 1252,
}) {
  let cacheRef = null;
  let flag = false;
  let outputRef = null;

  function snapshot(extra) {
    return {
      ...extra,
      cacheRef,
      outputRef,
      outputText: outputRef === null ? null : nameRefs.get(outputRef) ?? null,
      flag,
    };
  }

  function resolve({ worldX, worldY, currentZoneId }) {
    if (records.length === 0) {
      return snapshot({
        changed: false,
        source: 'empty-location-table',
        nearestIndex: null,
        nearestRef: null,
        nearestDistance: null,
        insideRadius: false,
      });
    }
    let nearest = records[0];
    let nearestDistance = Math.hypot(
      nearest.x * 100 - worldX,
      nearest.y * 100 - worldY,
    );
    for (let index = 0; index < records.length; index += 1) {
      const candidate = records[index];
      const distance = Math.hypot(candidate.x * 100 - worldX, candidate.y * 100 - worldY);
      if (distance < nearestDistance) {
        nearest = candidate;
        nearestDistance = distance;
      }
    }
    const candidateRef = acp === 1252 ? nearest.enRef : nearest.cnRef;
    const insideRadius = nearestDistance < nearest.radius * 100;
    if (!insideRadius) flag = false;
    if (insideRadius) {
      if (candidateRef !== cacheRef) {
        cacheRef = candidateRef;
        flag = true;
        outputRef = candidateRef;
        return snapshot({
          changed: true,
          source: 'radius-new-pointer',
          nearestIndex: nearest.index,
          nearestRef: candidateRef,
          nearestDistance,
          insideRadius,
        });
      }
      if (flag) {
        return snapshot({
          changed: false,
          source: 'radius-same-pointer-flag-set',
          nearestIndex: nearest.index,
          nearestRef: candidateRef,
          nearestDistance,
          insideRadius,
        });
      }
    }
    const fallback = lookupZoneNameRef({
      worldX,
      worldY,
      currentZoneId,
      zones,
      nameRefs,
    });
    if (fallback.nameRef !== null && fallback.nameRef !== cacheRef) {
      cacheRef = fallback.nameRef;
      outputRef = fallback.nameRef;
      return snapshot({
        changed: true,
        source: insideRadius ? 'radius-same-pointer-flag-clear-zone' : 'zone-fallback',
        nearestIndex: nearest.index,
        nearestRef: candidateRef,
        nearestDistance,
        insideRadius,
        fallback,
      });
    }
    return snapshot({
      changed: false,
      source: insideRadius ? 'radius-same-pointer-flag-clear-zone-cached' : 'zone-fallback-cached',
      nearestIndex: nearest.index,
      nearestRef: candidateRef,
      nearestDistance,
      insideRadius,
      fallback,
    });
  }
  return {
    resolve,
    state: () => snapshot({}),
  };
}

function evaluateMessageFilter({
  mode,
  currentZoneId,
  param1,
  param2,
  members = [],
}) {
  const fallbackColorIndex = 0x10;
  const effectiveMembers = [];
  for (const member of members.slice(0, 8)) {
    if (member === 0) break;
    effectiveMembers.push(member);
  }
  if (param1 === 0) {
    const effectiveMode = mode === 3 ? 0 : mode;
    const groupMatch = true;
    const membership1 = false;
    const membership2 = false;
    const alternateColor = currentZoneId === param2;
    let delivered = false;
    if (effectiveMode === 0) delivered = true;
    else if (effectiveMode === 1) delivered = groupMatch;
    else if (effectiveMode === 2) delivered = true;
    return {
      delivered,
      effectiveMode,
      groupMatch,
      membership1,
      membership2,
      alternateColor,
      colorLookupCalled: true,
      colorRecordCode: alternateColor ? 'alternate' : 'primary',
      fallbackColorIndex,
    };
  }
  if (mode === 3) {
    return {
      delivered: false,
      effectiveMode: 3,
      groupMatch: false,
      membership1: effectiveMembers.includes(param1),
      membership2: effectiveMembers.includes(param2),
      alternateColor: false,
      colorLookupCalled: false,
      colorRecordCode: 'not-evaluated',
      fallbackColorIndex,
    };
  }
  let groupMatch = false;
  let membership1 = false;
  let membership2 = false;
  let alternateColor = false;
  if (currentZoneId === param1 || currentZoneId === param2) {
    groupMatch = true;
    alternateColor = currentZoneId === param2;
  } else {
    membership1 = effectiveMembers.includes(param1);
    membership2 = effectiveMembers.includes(param2);
    alternateColor = membership2;
  }
  let delivered = false;
  if (mode === 0) delivered = true;
  else if (mode === 1) delivered = groupMatch;
  else if (mode === 2) delivered = groupMatch || membership1 || membership2;
  const colorLookupCalled = groupMatch || membership1 || membership2;
  return {
    delivered,
    effectiveMode: mode,
    groupMatch,
    membership1,
    membership2,
    alternateColor,
    colorLookupCalled,
    colorRecordCode: colorLookupCalled
      ? (alternateColor ? 'alternate' : 'primary')
      : 'default-index-0x10',
    fallbackColorIndex,
  };
}

const MAIN_MAP_RULES = Object.freeze([
  Object.freeze({
    id: 'ge',
    kind: 'image',
    x: Object.freeze({ min: -2000, max: 0 }),
    y: Object.freeze({ min: 6000, max: 9500 }),
    excludedZoneIds: Object.freeze([120, 121, 131]),
    imageGlobal: '0x00836b10',
    requestedPath: 'uidata\\map-ge.png',
    selectedEntry: '/map-ge.png',
    expectedOwnEntry: '/map-ge.png',
    target: Object.freeze([2000, 9500]),
    targetDerivedFromOwnBounds: true,
    imageSwap: false,
  }),
  Object.freeze({
    id: 'noImageBand',
    kind: 'no-image',
    x: Object.freeze({ min: -2000, max: 0 }),
    y: Object.freeze({ min: 9500, max: 100000 }),
    excludedZoneIds: Object.freeze([]),
    imageGlobal: null,
    requestedPath: null,
    selectedEntry: null,
    expectedOwnEntry: null,
    target: Object.freeze([2000, 10000]),
    targetDerivedFromOwnBounds: false,
    imageSwap: false,
    releasesAllFiveCachedGlobals: true,
  }),
  Object.freeze({
    id: 'ep',
    kind: 'image',
    x: Object.freeze({ min: -800, max: 3200 }),
    y: Object.freeze({ min: 200, max: 2600 }),
    excludedZoneIds: Object.freeze([122, 221, 222, 322]),
    imageGlobal: '0x00836b18',
    requestedPath: 'uidata\\map-es.png',
    selectedEntry: '/map-es.png',
    expectedOwnEntry: '/map-ep.png',
    target: Object.freeze([800, 2600]),
    targetDerivedFromOwnBounds: true,
    imageSwap: true,
  }),
  Object.freeze({
    id: 'el',
    kind: 'image',
    x: Object.freeze({ min: 5000, max: 9000 }),
    y: Object.freeze({ min: 4000, max: 6000 }),
    excludedZoneIds: Object.freeze([321, 322]),
    imageGlobal: '0x00836b14',
    requestedPath: 'uidata\\map-el.png',
    selectedEntry: '/map-el.png',
    expectedOwnEntry: '/map-el.png',
    target: Object.freeze([-5000, 6000]),
    targetDerivedFromOwnBounds: true,
    imageSwap: false,
  }),
  Object.freeze({
    id: 'es',
    kind: 'image',
    x: Object.freeze({ min: -4000, max: -2000 }),
    y: Object.freeze({ min: -400, max: 1600 }),
    excludedZoneIds: Object.freeze([420]),
    imageGlobal: '0x00836b20',
    requestedPath: 'uidata\\map-ep.png',
    selectedEntry: '/map-ep.png',
    expectedOwnEntry: '/map-es.png',
    target: Object.freeze([4000, 1600]),
    targetDerivedFromOwnBounds: true,
    imageSwap: true,
  }),
  Object.freeze({
    id: 'fr',
    kind: 'image',
    x: Object.freeze({ min: 0, max: 5000 }),
    y: Object.freeze({ min: 2600, max: 7000 }),
    excludedZoneIds: Object.freeze([]),
    imageGlobal: '0x00836b1c',
    requestedPath: 'uidata\\map-fr.png',
    selectedEntry: '/map-fr.png',
    expectedOwnEntry: '/map-fr.png',
    target: Object.freeze([0, 7000]),
    targetDerivedFromOwnBounds: true,
    imageSwap: false,
  }),
]);

const THROTTLE_MAP_RULES = Object.freeze(
  MAIN_MAP_RULES.map((rule) => {
    if (rule.id === 'ge') {
      return Object.freeze({
        id: rule.id,
        x: rule.x,
        y: rule.y,
        excludesChecked: false,
        imageGlobal: rule.imageGlobal,
        selectedEntry: rule.selectedEntry,
        target: Object.freeze([750, 1126]),
        targetMatchesSelectedDimensions: true,
      });
    }
    if (rule.id === 'noImageBand') {
      return Object.freeze({
        id: rule.id,
        x: rule.x,
        y: rule.y,
        excludesChecked: false,
        imageGlobal: null,
        selectedEntry: null,
        target: null,
        targetMatchesSelectedDimensions: null,
        clearsExistingBrushTexture: true,
      });
    }
    if (rule.id === 'ep') {
      return Object.freeze({
        id: rule.id,
        x: rule.x,
        y: rule.y,
        excludesChecked: false,
        imageGlobal: rule.imageGlobal,
        selectedEntry: '/map-es.png',
        target: Object.freeze([1250, 850]),
        targetMatchesSelectedDimensions: true,
      });
    }
    if (rule.id === 'el') {
      return Object.freeze({
        id: rule.id,
        x: rule.x,
        y: rule.y,
        excludesChecked: false,
        imageGlobal: rule.imageGlobal,
        selectedEntry: '/map-el.png',
        target: Object.freeze([1251, 751]),
        targetMatchesSelectedDimensions: true,
      });
    }
    if (rule.id === 'es') {
      return Object.freeze({
        id: rule.id,
        x: rule.x,
        y: rule.y,
        excludesChecked: false,
        imageGlobal: rule.imageGlobal,
        selectedEntry: '/map-ep.png',
        target: Object.freeze([750, 750]),
        targetMatchesSelectedDimensions: true,
      });
    }
    return Object.freeze({
      id: rule.id,
      x: rule.x,
      y: rule.y,
      excludesChecked: false,
      imageGlobal: rule.imageGlobal,
      selectedEntry: '/map-fr.png',
      target: Object.freeze([1500, 1350]),
      targetMatchesSelectedDimensions: true,
    });
  }),
);

function pointInOpenBand(rule, x, y) {
  return x > rule.x.min && x < rule.x.max && y > rule.y.min && y < rule.y.max;
}

function classifyMapRoute({
  x,
  y,
  zoneId,
  rules,
  respectExclusions,
}) {
  for (const rule of rules) {
    if (!pointInOpenBand(rule, x, y)) continue;
    if (respectExclusions && rule.excludedZoneIds.includes(zoneId)) {
      return {
        routeId: null,
        matchedBoundsRuleId: rule.id,
        excludedByRule: rule.id,
        selectedEntry: null,
        target: null,
      };
    }
    return {
      routeId: rule.id,
      matchedBoundsRuleId: rule.id,
      excludedByRule: null,
      selectedEntry: rule.selectedEntry,
      target: rule.target,
    };
  }
  return {
    routeId: null,
    matchedBoundsRuleId: null,
    excludedByRule: null,
    selectedEntry: null,
    target: null,
  };
}

function assertTargetFromOwnBounds(rule) {
  return JSON.stringify(rule.target) === JSON.stringify([-rule.x.min, rule.y.max]);
}
for (const rule of MAIN_MAP_RULES) {
  if (rule.kind === 'image') {
    check(`mapRule.${rule.id}.targetOwnBounds`, assertTargetFromOwnBounds(rule), JSON.stringify(rule.target));
  }
}
assertJsonEqual(
  'mapRules.onlyEpEsSwapped',
  MAIN_MAP_RULES.filter((rule) => rule.imageSwap).map((rule) => rule.id),
  ['ep', 'es'],
);
assertJsonEqual(
  'mapRules.epOwnBoundsTarget',
  MAIN_MAP_RULES.find((rule) => rule.id === 'ep').target,
  [800, 2600],
);
assertJsonEqual(
  'mapRules.esOwnBoundsTarget',
  MAIN_MAP_RULES.find((rule) => rule.id === 'es').target,
  [4000, 1600],
);

const nameRefsWithFixtures = new Map(nameRefText);
for (const [ref, text] of [
  ['synthetic:first', 'First Place'],
  ['synthetic:second', 'Second Place'],
  ['synthetic:fallbackA', 'Fallback A'],
  ['synthetic:fallbackB', 'Fallback B'],
  ['zone:zeroSentinel', 'Zero Sentinel'],
  ['zone:noBitOne', 'No Bit One'],
  ['zone:alpha', 'Alpha Zone'],
  ['zone:beta', 'Beta Zone'],
  ['zone:gamma', 'Gamma Zone'],
  ['zone:delta', 'Delta Zone'],
  ['zone:fallbackOnly', 'Fallback Only'],
]) {
  nameRefsWithFixtures.set(ref, text);
}

const syntheticLocationRecords = [
  {
    index: 0,
    cn: '第一个地点',
    en: 'First Place',
    cnRef: 'synthetic:first',
    enRef: 'synthetic:first',
    x: 0,
    y: 0,
    third: 0,
    radius: 1000,
    id: 90001,
  },
  {
    index: 1,
    cn: '第二个地点',
    en: 'Second Place',
    cnRef: 'synthetic:second',
    enRef: 'synthetic:second',
    x: 1000,
    y: 0,
    third: 0,
    radius: 1000,
    id: 90002,
  },
];

const locationTieResolver = createLocationResolver({
  records: syntheticLocationRecords,
  zones: [],
  nameRefs: nameRefsWithFixtures,
  acp: 1252,
});
const locationTieResult = locationTieResolver.resolve({
  worldX: 50_000,
  worldY: 0,
  currentZoneId: 0,
});
assertEqual('fixture.location.equidistant.changed', locationTieResult.changed, true);
assertEqual('fixture.location.equidistant.nearestIndex', locationTieResult.nearestIndex, 0);
assertEqual('fixture.location.equidistant.outputText', locationTieResult.outputText, 'First Place');
assertEqual('fixture.location.equidistant.distance', locationTieResult.nearestDistance, 50_000);

const fallbackZoneA = {
  zoneId: 999,
  name: 'Fallback A',
  nameRef: 'zone:fallbackOnly',
  runtimeFlags: 0,
  xMin: 0,
  yMin: 0,
  width: 10,
  height: 10,
};
nameRefsWithFixtures.set(fallbackZoneA.nameRef, fallbackZoneA.name);
const realLocationResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZoneA],
  nameRefs: nameRefsWithFixtures,
  acp: 936,
});
const locationCenter = { worldX: -183_000, worldY: 862_000, currentZoneId: 999 };
const locationBoundary = { worldX: -163_000, worldY: 862_000, currentZoneId: 999 };
const locationSequence = [
  { input: locationCenter, expectedChanged: true, expectedSource: 'radius-new-pointer' },
  { input: locationCenter, expectedChanged: false, expectedSource: 'radius-same-pointer-flag-set' },
  { input: locationBoundary, expectedChanged: true, expectedSource: 'zone-fallback' },
  { input: locationBoundary, expectedChanged: false, expectedSource: 'zone-fallback-cached' },
  { input: locationCenter, expectedChanged: true, expectedSource: 'radius-new-pointer' },
];
const locationSequenceEvidence = [];
for (let index = 0; index < locationSequence.length; index += 1) {
  const step = locationSequence[index];
  const result = realLocationResolver.resolve(step.input);
  assertEqual(`fixture.location.sequence.${index}.changed`, result.changed, step.expectedChanged);
  assertEqual(`fixture.location.sequence.${index}.source`, result.source, step.expectedSource);
  locationSequenceEvidence.push({
    step: index,
    input: step.input,
    result,
  });
}
assertEqual('fixture.location.sequence.0.name', locationSequenceEvidence[0].result.outputText, '图本萨');
assertEqual('fixture.location.sequence.2.name', locationSequenceEvidence[2].result.outputText, 'Fallback A');
assertEqual('fixture.location.sequence.2.flag', locationSequenceEvidence[2].result.flag, false);
assertEqual('fixture.location.sequence.2.distance', locationSequenceEvidence[2].result.nearestDistance, 20_000);

const innerRadiusResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZoneA],
  nameRefs: nameRefsWithFixtures,
  acp: 936,
});
const innerRadiusResult = innerRadiusResolver.resolve({
  worldX: -163_001,
  worldY: 862_000,
  currentZoneId: 999,
});
assertEqual('fixture.location.strictRadius.inside.changed', innerRadiusResult.changed, true);
assertEqual('fixture.location.strictRadius.inside.distance', innerRadiusResult.nearestDistance, 19_999);
assertEqual('fixture.location.strictRadius.inside.insideRadius', innerRadiusResult.insideRadius, true);

const englishResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZoneA],
  nameRefs: nameRefsWithFixtures,
  acp: 1252,
});
const englishResult = englishResolver.resolve(locationCenter);
assertEqual('fixture.location.acp1252.name', englishResult.outputText, 'trupenza');
assertEqual('fixture.location.acp1252.ref', englishResult.outputRef, 'loc:3:en');

const locationDResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZoneA],
  nameRefs: nameRefsWithFixtures,
  acp: 936,
});
const locationDResult = locationDResolver.resolve({
  worldX: locationParsed.records[4].x * 100,
  worldY: locationParsed.records[4].y * 100,
  currentZoneId: 999,
});
assertEqual('fixture.location.record4.name', locationDResult.outputText, '哈尔克');
assertEqual('fixture.location.record4.index', locationDResult.nearestIndex, 4);

const samePointerFallbackZone = {
  zoneId: 998,
  name: '图本萨',
  nameRef: 'loc:3:cn',
  runtimeFlags: 0,
  xMin: 0,
  yMin: 0,
  width: 10,
  height: 10,
};
const samePointerResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [samePointerFallbackZone],
  nameRefs: nameRefsWithFixtures,
  acp: 936,
});
const samePointerSteps = [
  { input: locationCenter, currentZoneId: 998 },
  { input: locationBoundary, currentZoneId: 998 },
  { input: locationCenter, currentZoneId: 998 },
].map((entry) => samePointerResolver.resolve({ ...entry.input, currentZoneId: entry.currentZoneId }));
assertEqual('fixture.location.samePointer.step0.changed', samePointerSteps[0].changed, true);
assertEqual('fixture.location.samePointer.step0.flag', samePointerSteps[0].flag, true);
assertEqual('fixture.location.samePointer.step1.changed', samePointerSteps[1].changed, false);
assertEqual('fixture.location.samePointer.step1.flag', samePointerSteps[1].flag, false);
assertEqual('fixture.location.samePointer.step2.changed', samePointerSteps[2].changed, false);
assertEqual('fixture.location.samePointer.step2.source', samePointerSteps[2].source, 'radius-same-pointer-flag-clear-zone-cached');

const zoneAlpha = {
  zoneId: 100,
  name: 'Alpha Zone',
  nameRef: 'zone:alpha',
  runtimeFlags: 2,
  xMin: 1000,
  yMin: 1000,
  width: 10,
  height: 10,
};
const zoneBeta = {
  zoneId: 200,
  name: 'Beta Zone',
  nameRef: 'zone:beta',
  runtimeFlags: 2,
  xMin: 1010,
  yMin: 1000,
  width: 10,
  height: 10,
};
const zoneNoBitOne = {
  zoneId: 300,
  name: 'No Bit One',
  nameRef: 'zone:noBitOne',
  runtimeFlags: 4,
  xMin: 1000,
  yMin: 1000,
  width: 20,
  height: 20,
};
const zoneZeroSentinel = {
  zoneId: 0,
  name: 'Zero Sentinel',
  nameRef: 'zone:zeroSentinel',
  runtimeFlags: 2,
  xMin: 1000,
  yMin: 1000,
  width: 5,
  height: 5,
};
const zoneDelta = {
  zoneId: 400,
  name: 'Delta Zone',
  nameRef: 'zone:delta',
  runtimeFlags: 2,
  xMin: 1000,
  yMin: 1010,
  width: 10,
  height: 10,
};
const zoneGamma = {
  zoneId: 500,
  name: 'Gamma Zone',
  nameRef: 'zone:gamma',
  runtimeFlags: 2,
  xMin: 999,
  yMin: 1000,
  width: 1,
  height: 10,
};

const zoneLookupCases = [
  {
    id: 'lowerBoundInclusiveFirstWins',
    zones: [zoneAlpha, zoneBeta],
    worldX: 0,
    worldY: 0,
    currentZoneId: 100,
    expected: {
      zoneX: 1000,
      zoneY: 1000,
      scanned: true,
      matchedRecordIndex: 0,
      matchedZoneId: 100,
      ref: 'zone:alpha',
    },
  },
  {
    id: 'upperBoundExclusiveNextRowWins',
    zones: [zoneAlpha, zoneBeta],
    worldX: 100_000,
    worldY: 0,
    currentZoneId: 100,
    expected: {
      zoneX: 1010,
      zoneY: 1000,
      scanned: true,
      matchedRecordIndex: 1,
      matchedZoneId: 200,
      ref: 'zone:beta',
    },
  },
  {
    id: 'negativeWorldCoordinateConversion',
    zones: [zoneGamma, zoneAlpha],
    worldX: -1,
    worldY: 0,
    currentZoneId: 500,
    expected: {
      zoneX: 999,
      zoneY: 1000,
      scanned: true,
      matchedRecordIndex: 0,
      matchedZoneId: 500,
      ref: 'zone:gamma',
    },
  },
  {
    id: 'yUpperBoundExclusiveNextRowWins',
    zones: [zoneAlpha, zoneDelta],
    worldX: 0,
    worldY: 100_000,
    currentZoneId: 100,
    expected: {
      zoneX: 1000,
      zoneY: 1010,
      scanned: true,
      matchedRecordIndex: 1,
      matchedZoneId: 400,
      ref: 'zone:delta',
    },
  },
  {
    id: 'runtimeFlagsBitOneRequired',
    zones: [zoneNoBitOne, zoneAlpha],
    worldX: 0,
    worldY: 0,
    currentZoneId: 100,
    expected: {
      zoneX: 1000,
      zoneY: 1000,
      scanned: true,
      matchedRecordIndex: 1,
      matchedZoneId: 100,
      ref: 'zone:alpha',
    },
  },
  {
    id: 'zoneIdZeroUsesCurrentName',
    zones: [zoneZeroSentinel, zoneAlpha],
    worldX: 0,
    worldY: 0,
    currentZoneId: 100,
    expected: {
      zoneX: 1000,
      zoneY: 1000,
      scanned: true,
      matchedRecordIndex: 0,
      matchedZoneId: 0,
      ref: 'zone:alpha',
    },
  },
  {
    id: 'noMatchFallsBackCurrent',
    zones: [zoneAlpha],
    worldX: 100_000,
    worldY: 100_000,
    currentZoneId: 100,
    expected: {
      zoneX: 1010,
      zoneY: 1010,
      scanned: true,
      matchedRecordIndex: null,
      matchedZoneId: null,
      ref: 'zone:alpha',
    },
  },
  {
    id: 'currentWithoutBitOneSkipsScan',
    zones: [zoneAlpha, zoneNoBitOne],
    worldX: 0,
    worldY: 0,
    currentZoneId: 300,
    expected: {
      zoneX: 1000,
      zoneY: 1000,
      scanned: false,
      matchedRecordIndex: null,
      matchedZoneId: 300,
      ref: 'zone:noBitOne',
    },
  },
];

const zoneLookupFixtureEvidence = [];
for (const fixture of zoneLookupCases) {
  const actual = lookupZoneNameRef({
    zones: fixture.zones,
    worldX: fixture.worldX,
    worldY: fixture.worldY,
    currentZoneId: fixture.currentZoneId,
    nameRefs: nameRefsWithFixtures,
  });
  assertEqual(`fixture.zoneLookup.${fixture.id}.foundCurrent`, actual.foundCurrent, true);
  assertEqual(`fixture.zoneLookup.${fixture.id}.zoneX`, actual.zoneX, fixture.expected.zoneX);
  assertEqual(`fixture.zoneLookup.${fixture.id}.zoneY`, actual.zoneY, fixture.expected.zoneY);
  assertEqual(`fixture.zoneLookup.${fixture.id}.scanned`, actual.scanned, fixture.expected.scanned);
  assertEqual(
    `fixture.zoneLookup.${fixture.id}.matchedRecordIndex`,
    actual.matchedRecordIndex,
    fixture.expected.matchedRecordIndex,
  );
  assertEqual(`fixture.zoneLookup.${fixture.id}.matchedZoneId`, actual.matchedZoneId, fixture.expected.matchedZoneId);
  assertEqual(`fixture.zoneLookup.${fixture.id}.ref`, actual.nameRef, fixture.expected.ref);
  zoneLookupFixtureEvidence.push({
    id: fixture.id,
    input: {
      worldX: fixture.worldX,
      worldY: fixture.worldY,
      currentZoneId: fixture.currentZoneId,
      zones: fixture.zones.map((zone) => ({
        zoneId: zone.zoneId,
        runtimeFlags: zone.runtimeFlags,
        xMin: zone.xMin,
        yMin: zone.yMin,
        width: zone.width,
        height: zone.height,
      })),
    },
    result: {
      ...actual,
      nameText: nameRefsWithFixtures.get(actual.nameRef),
    },
  });
}

const messageFilterInputs = [
  { id: 'param1zero.mode0', mode: 0, currentZoneId: 10, param1: 0, param2: 0, members: [] },
  { id: 'param1zero.mode0.zoneMissingAlternate', mode: 0, currentZoneId: 0, param1: 0, param2: 0, members: [] },
  { id: 'param1zero.mode1', mode: 1, currentZoneId: 10, param1: 0, param2: 0, members: [] },
  { id: 'param1zero.mode2', mode: 2, currentZoneId: 10, param1: 0, param2: 0, members: [] },
  { id: 'param1zero.mode3Normalized', mode: 3, currentZoneId: 10, param1: 0, param2: 0, members: [] },
  { id: 'mode0.all', mode: 0, currentZoneId: 10, param1: 20, param2: 30, members: [] },
  { id: 'mode1.unrelatedDropped', mode: 1, currentZoneId: 10, param1: 20, param2: 30, members: [] },
  { id: 'mode1.currentIsParam1', mode: 1, currentZoneId: 20, param1: 20, param2: 30, members: [] },
  { id: 'mode1.currentIsParam2', mode: 1, currentZoneId: 30, param1: 20, param2: 30, members: [] },
  { id: 'mode1.memberOnlyDropped', mode: 1, currentZoneId: 10, param1: 20, param2: 30, members: [20] },
  { id: 'mode2.memberParam1Passes', mode: 2, currentZoneId: 10, param1: 20, param2: 30, members: [20] },
  { id: 'mode2.memberParam2PassesAlternate', mode: 2, currentZoneId: 10, param1: 20, param2: 30, members: [30] },
  { id: 'mode2.neitherMemberDropped', mode: 2, currentZoneId: 10, param1: 20, param2: 30, members: [40] },
  { id: 'mode3.param1NonzeroDropped', mode: 3, currentZoneId: 20, param1: 20, param2: 30, members: [20, 30] },
];
const expectedMessageDelivered = {
  'param1zero.mode0': true,
  'param1zero.mode0.zoneMissingAlternate': true,
  'param1zero.mode1': true,
  'param1zero.mode2': true,
  'param1zero.mode3Normalized': true,
  'mode0.all': true,
  'mode1.unrelatedDropped': false,
  'mode1.currentIsParam1': true,
  'mode1.currentIsParam2': true,
  'mode1.memberOnlyDropped': false,
  'mode2.memberParam1Passes': true,
  'mode2.memberParam2PassesAlternate': true,
  'mode2.neitherMemberDropped': false,
  'mode3.param1NonzeroDropped': false,
};
const messageFilterFixtures = messageFilterInputs.map((input) => {
  const result = evaluateMessageFilter(input);
  assertEqual(
    `fixture.messageFilter.${input.id}.delivered`,
    result.delivered,
    expectedMessageDelivered[input.id],
  );
  if (input.id === 'param1zero.mode3Normalized') {
    assertEqual(`fixture.messageFilter.${input.id}.effectiveMode`, result.effectiveMode, 0);
  }
  if (input.id === 'param1zero.mode0') {
    assertEqual(`fixture.messageFilter.${input.id}.colorLookupCalled`, result.colorLookupCalled, true);
    assertEqual(`fixture.messageFilter.${input.id}.colorRecordCode`, result.colorRecordCode, 'primary');
  }
  if (input.id === 'param1zero.mode0.zoneMissingAlternate') {
    assertEqual(`fixture.messageFilter.${input.id}.alternate`, result.alternateColor, true);
    assertEqual(`fixture.messageFilter.${input.id}.colorRecordCode`, result.colorRecordCode, 'alternate');
  }
  if (input.id === 'mode0.all') {
    assertEqual(`fixture.messageFilter.${input.id}.colorLookupCalled`, result.colorLookupCalled, false);
    assertEqual(
      `fixture.messageFilter.${input.id}.colorRecordCode`,
      result.colorRecordCode,
      'default-index-0x10',
    );
  }
  if (input.id === 'mode1.currentIsParam2') {
    assertEqual(`fixture.messageFilter.${input.id}.alternate`, result.alternateColor, true);
  }
  if (input.id === 'mode2.memberParam2PassesAlternate') {
    assertEqual(`fixture.messageFilter.${input.id}.alternate`, result.alternateColor, true);
  }
  return { input, result };
});

function executeMapFixtures(rules, respectExclusions) {
  const cases = [];
  const add = (id, x, y, zoneId) => {
    cases.push({
      id,
      point: [x, y],
      zoneId,
      result: classifyMapRoute({ x, y, zoneId, rules, respectExclusions }),
    });
  };
  add('ge.inside', -1000, 8000, 100);
  add('ge.exclude120', -1000, 8000, 120);
  add('ge.exclude121', -1000, 8000, 121);
  add('ge.exclude131', -1000, 8000, 131);
  add('ge.lowerXBound', -2000, 8000, 100);
  add('ge.upperXBound', 0, 8000, 100);
  add('ge.lowerYBound', -1000, 6000, 100);
  add('ge.upperYBound', -1000, 9500, 100);
  add('noImageBand.inside', -1000, 9501, 100);
  add('noImageBand.excludedIdIgnored', -1000, 9501, 120);
  add('noImageBand.upperYBound', -1000, 100000, 100);
  add('ep.inside', 0, 1000, 100);
  add('ep.exclude122', 0, 1000, 122);
  add('ep.exclude221', 0, 1000, 221);
  add('ep.exclude222', 0, 1000, 222);
  add('ep.exclude322', 0, 1000, 322);
  add('ep.lowerXBound', -800, 1000, 100);
  add('ep.upperXBound', 3200, 1000, 100);
  add('ep.lowerYBound', 0, 200, 100);
  add('ep.upperYBound', 0, 2600, 100);
  add('el.inside', 6000, 5000, 100);
  add('el.exclude321', 6000, 5000, 321);
  add('el.exclude322', 6000, 5000, 322);
  add('el.lowerXBound', 5000, 5000, 100);
  add('el.upperXBound', 9000, 5000, 100);
  add('el.lowerYBound', 6000, 4000, 100);
  add('el.upperYBound', 6000, 6000, 100);
  add('es.inside', -3000, 0, 100);
  add('es.exclude420', -3000, 0, 420);
  add('es.lowerXBound', -4000, 0, 100);
  add('es.upperXBound', -2000, 0, 100);
  add('es.lowerYBound', -3000, -400, 100);
  add('es.upperYBound', -3000, 1600, 100);
  add('fr.inside', 1000, 4000, 100);
  add('fr.lowerXBound', 0, 4000, 100);
  add('fr.upperXBound', 5000, 4000, 100);
  add('fr.lowerYBound', 1000, 2600, 100);
  add('fr.upperYBound', 1000, 7000, 100);
  add('gap.insideEPFootprint', 1000, 1000, 100);
  add('gap.outsideAll', 10_000, 10_000, 100);
  return cases;
}

const mainMapRouteFixtures = executeMapFixtures(MAIN_MAP_RULES, true);
const mainRouteById = new Map(mainMapRouteFixtures.map((fixture) => [fixture.id, fixture.result]));
assertEqual('fixture.mainMap.ge.route', mainRouteById.get('ge.inside').routeId, 'ge');
assertEqual('fixture.mainMap.ge.excluded', mainRouteById.get('ge.exclude120').routeId, null);
assertEqual('fixture.mainMap.noImage.route', mainRouteById.get('noImageBand.inside').routeId, 'noImageBand');
assertEqual('fixture.mainMap.noImage.noExclusion', mainRouteById.get('noImageBand.excludedIdIgnored').routeId, 'noImageBand');
assertEqual('fixture.mainMap.ep.route', mainRouteById.get('ep.inside').routeId, 'ep');
assertEqual('fixture.mainMap.ep.excluded', mainRouteById.get('ep.exclude122').routeId, null);
assertEqual('fixture.mainMap.el.route', mainRouteById.get('el.inside').routeId, 'el');
assertEqual('fixture.mainMap.el.excluded', mainRouteById.get('el.exclude321').routeId, null);
assertEqual('fixture.mainMap.es.route', mainRouteById.get('es.inside').routeId, 'es');
assertEqual('fixture.mainMap.es.excluded', mainRouteById.get('es.exclude420').routeId, null);
assertEqual('fixture.mainMap.fr.route', mainRouteById.get('fr.inside').routeId, 'fr');
assertJsonEqual(
  'fixture.mainMap.openBoundary.allExcluded',
  [
    'ge.lowerXBound',
    'ge.upperXBound',
    'ge.lowerYBound',
    'ge.upperYBound',
    'noImageBand.upperYBound',
    'ep.lowerXBound',
    'ep.upperXBound',
    'ep.lowerYBound',
    'ep.upperYBound',
    'el.lowerXBound',
    'el.upperXBound',
    'el.lowerYBound',
    'el.upperYBound',
    'es.lowerXBound',
    'es.upperXBound',
    'es.lowerYBound',
    'es.upperYBound',
    'fr.lowerXBound',
    'fr.upperXBound',
    'fr.lowerYBound',
    'fr.upperYBound',
  ].map((id) => mainRouteById.get(id).routeId),
  Array(21).fill(null),
);
assertEqual('fixture.mainMap.ep.selectedEntry', mainRouteById.get('ep.inside').selectedEntry, '/map-es.png');
assertJsonEqual('fixture.mainMap.ep.target', mainRouteById.get('ep.inside').target, [800, 2600]);
assertEqual('fixture.mainMap.es.selectedEntry', mainRouteById.get('es.inside').selectedEntry, '/map-ep.png');
assertJsonEqual('fixture.mainMap.es.target', mainRouteById.get('es.inside').target, [4000, 1600]);

const throttleMapRouteFixtures = executeMapFixtures(THROTTLE_MAP_RULES, false);
const throttleRouteById = new Map(throttleMapRouteFixtures.map((fixture) => [fixture.id, fixture.result]));
assertEqual('fixture.throttle.ge.route', throttleRouteById.get('ge.inside').routeId, 'ge');
assertEqual('fixture.throttle.ge.exclusionIgnored', throttleRouteById.get('ge.exclude120').routeId, 'ge');
assertEqual('fixture.throttle.noImage.route', throttleRouteById.get('noImageBand.inside').routeId, 'noImageBand');
assertEqual('fixture.throttle.ep.route', throttleRouteById.get('ep.inside').routeId, 'ep');
assertEqual('fixture.throttle.ep.exclusionIgnored', throttleRouteById.get('ep.exclude122').routeId, 'ep');
assertEqual('fixture.throttle.el.route', throttleRouteById.get('el.inside').routeId, 'el');
assertEqual('fixture.throttle.es.route', throttleRouteById.get('es.inside').routeId, 'es');
assertEqual('fixture.throttle.fr.route', throttleRouteById.get('fr.inside').routeId, 'fr');
assertEqual('fixture.throttle.fr.exclusionIgnored', throttleRouteById.get('ge.exclude120').routeId, 'ge');

const uiGeometry = Object.freeze({
  nuCtrMap: Object.freeze({
    vtable: '0x006709fc',
    drawSlotDecimal: 23,
    drawSlotByteOffset: '0x5c',
    drawVtableEntry: hex(clientU32(0x0067_09fc + 0x5c)),
    ctor: codeRegionMap.get('nu_ctr_map_ctor'),
    drawCodeRegion: codeRegionMap.get('map_otf_draw'),
    constructorClearsImageGlobals: [
      '0x00836b10',
      '0x00836b14',
      '0x00836b18',
      '0x00836b1c',
      '0x00836b20',
    ],
    imageGlobals: Object.freeze({
      '0x00836b10': '/map-ge.png',
      '0x00836b14': '/map-el.png',
      '0x00836b18': '/map-es.png',
      '0x00836b1c': '/map-fr.png',
      '0x00836b20': '/map-ep.png',
    }),
  }),
  fullMap: Object.freeze({
    name: 'Map',
    vtable: '0x006736e8',
    hudSlot: '0xf8',
    ctor: codeRegionMap.get('map_ctor'),
    setup: codeRegionMap.get('map_setup'),
    initialSize: Object.freeze([512, 512]),
    windowId: 0x48,
    nuCtrMapArguments: Object.freeze([1, 0, 0, 512, 512, 0]),
    windowOwnerOffset: '0x54',
    mountedChildren: Object.freeze({
      mapFrameWindowOffset: '0x9c',
      minDirectionWindowOffset: '0xa0',
    }),
  }),
  mapFrame: Object.freeze({
    name: 'MapFrame',
    vtable: '0x00673e7c',
    hudSlot: '0xfc',
    ctor: codeRegionMap.get('map_frame_ctor'),
    setup: codeRegionMap.get('map_frame_setup'),
    size: Object.freeze([540, 540]),
    windowId: 0x5d,
    resourcePath: 'uidata\\MapFrame.png',
    createsNuCtrMap: false,
    windowOwnerOffset: '0x54',
  }),
  minimap: Object.freeze({
    name: 'Minimap',
    vtable: '0x00673754',
    hudSlot: '0xf4',
    setup: codeRegionMap.get('minimap_setup'),
    setupCall: callAnchorEvidence['hud.setupMinimap'],
    nuCtrMapArguments: Object.freeze([1, 0, 0, 141, 146, 0]),
    resourcePath: 'uidata\\Minimap.png',
    labels: Object.freeze({
      count: 3,
      positions: Object.freeze([
        [0x10c, 0x1b4],
        [0x11c, 0x1b4],
        [0x12e, 0x1b4],
      ]),
    }),
    reboundControls: Object.freeze({
      offset9c: 'HUD +0x19c child',
      offseta0: 'MinDirection child',
    }),
  }),
  minDirection: Object.freeze({
    hudSlot: '0x1a0',
    setup: 'FUN_005416e0 / FUN_00541750',
    boundToMapOffset: '0xa0',
  }),
  hudMounting: Object.freeze({
    ctor: codeRegionMap.get('hud_ctor'),
    calls: Object.freeze({
      constructMinimap: callAnchorEvidence['hud.constructMinimap'],
      setupMinimap: callAnchorEvidence['hud.setupMinimap'],
      constructMinDirection: callAnchorEvidence['hud.constructMinDirection'],
      setupMinDirection: callAnchorEvidence['hud.setupMinDirection'],
      constructMapFrame: callAnchorEvidence['hud.constructMapFrame'],
      setupMapFrame: callAnchorEvidence['hud.setupMapFrame'],
      constructMap: callAnchorEvidence['hud.constructMap'],
      setupMap: callAnchorEvidence['hud.setupMap'],
      mapSetFrame: callAnchorEvidence['hud.mapSetFrame'],
      mapSetDirection: callAnchorEvidence['hud.mapSetDirection'],
    }),
    bindingOrder: Object.freeze([
      'HUD constructs Minimap at +0xf4, MinDirection at +0x1a0, MapFrame at +0xfc, and Map at +0xf8.',
      'MapFrame window is written to Map window +0x9c through FUN_00517770.',
      'MinDirection window is written to Map window +0xa0 through FUN_00517790.',
      'Later HUD initialization rebinds Minimap child +0x9c to HUD +0x19c child and +0xa0 to MinDirection child.',
    ]),
  }),
});
assertEqual('uiGeometry.nuCtrMap.slot23', uiGeometry.nuCtrMap.drawVtableEntry, '0x004d7400');
assertEqual('uiGeometry.nuCtrMap.vtable', uiGeometry.nuCtrMap.vtable, hex(clientU32(0x004d_71e9)));
assertEqual('uiGeometry.fullMap.vtable', uiGeometry.fullMap.vtable, hex(clientU32(0x0051_7482)));
assertEqual('uiGeometry.mapFrame.vtable', uiGeometry.mapFrame.vtable, hex(clientU32(0x0054_8f12)));
assertEqual('uiGeometry.minimap.vtable', uiGeometry.minimap.vtable, hex(clientU32(0x0051_a5e7)));
assertJsonEqual('uiGeometry.fullMap.size', uiGeometry.fullMap.initialSize, [512, 512]);
assertJsonEqual('uiGeometry.mapFrame.size', uiGeometry.mapFrame.size, [540, 540]);
assertJsonEqual('uiGeometry.minimap.nuCtrMapArguments', uiGeometry.minimap.nuCtrMapArguments, [1, 0, 0, 141, 146, 0]);
assertEqual(
  'uiGeometry.assetDimensionMapFrame',
  `${assetEvidence.mapFrame.png.width}x${assetEvidence.mapFrame.png.height}`,
  '540x540',
);
assertEqual(
  'uiGeometry.assetDimensionMinimap',
  `${assetEvidence.minimap.png.width}x${assetEvidence.minimap.png.height}`,
  '141x146',
);

const configContract = Object.freeze({
  section: 'Interface',
  key: 'UseMinimapExt',
  readFunction: 'GetPrivateProfileIntA@0x00504d40',
  writeFunction: 'WritePrivateProfileStringA@0x00506c70',
  defaultWhenAbsent: 0,
  storageOffset: '0xdc',
  saveOnlyWhenNonZero: true,
  writerFunction: codeRegionMap.get('minimap_ext_writer'),
  writerCaller: '0x00410544',
  canonicalShippedValueRaw: iniUseMinimapExtRaw,
  canonicalShippedValue: iniUseMinimapExt,
  effectsClosedHere: false,
});

const mapUiContract = {
  schema: 'gayax.e123.zone-map-ui-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  staticOnly: true,
  uiGeometry,
  configUseMinimapExt: configContract,
  assetWiring: {
    sourcePackage: inputArtifacts.uidata,
    grsIndex: {
      magic: uidataIndex.magic,
      version: uidataIndex.version,
      root: uidataIndex.root,
      rootHashBytes: uidataIndex.rootHash.length,
      rootHashHex: uidataIndex.rootHash.toString('hex'),
      entryCount: uidataIndex.entries.length,
      directoryOffset: uidataIndex.directoryOffset,
      dataOffset: uidataIndex.dataOffset,
      dataLength: uidataIndex.dataLength,
    },
    selectedEntries: assetEvidence,
    resourcePathMapping: [
      { codePath: 'uidata\\map-ge.png', packageEntry: '/map-ge.png' },
      { codePath: 'uidata\\map-el.png', packageEntry: '/map-el.png' },
      { codePath: 'uidata\\map-es.png', packageEntry: '/map-es.png' },
      { codePath: 'uidata\\map-ep.png', packageEntry: '/map-ep.png' },
      { codePath: 'uidata\\map-fr.png', packageEntry: '/map-fr.png' },
      { codePath: 'uidata\\MapFrame.png', packageEntry: '/MapFrame.png' },
      { codePath: 'uidata\\Minimap.png', packageEntry: '/Minimap.png' },
    ],
    packageMapEntryNames: uidataMapEntries,
    baseMapEntriesInUidataPackage: 0,
    note: 'The five regional map paths and two UI paths match decoded PNG entries under uidata.grs root /uidata; this closes static archive compatibility, not a live GUI load.',
  },
  mainMapOtf: {
    codeRegion: codeRegionMap.get('map_otf_draw'),
    dispatchEvidence: 'NuCtrMap vtable slot 23 calls 0x004d7400.',
    throttleGate: {
      widthFieldOffset: '0x18',
      requiredWidth: 0x200,
      counterAddress: '0x00836b24',
      divisor: 10,
      counterUpdatedBeforeRemainderTest: true,
      throttleCall: callAnchorEvidence['mapDraw.throttle'],
      callOnlyWhenCounterModulo10IsZero: true,
    },
    boundarySemantics: {
      lower: 'strictly greater',
      upper: 'strictly less',
      intervals: 'open',
    },
    priorityOrder: MAIN_MAP_RULES.map((rule) => rule.id),
    regionRules: MAIN_MAP_RULES,
    noImageBand: MAIN_MAP_RULES.find((rule) => rule.id === 'noImageBand'),
    mismatchSummary: {
      swappedImagePairs: [
        {
          coordinateRegion: 'ep',
          expectedOwnImage: '/map-ep.png',
          configuredImage: '/map-es.png',
          targetPoint: [800, 2600],
          targetRelation: 'target equals [-xMin,yMax] of the ep coordinate region',
        },
        {
          coordinateRegion: 'es',
          expectedOwnImage: '/map-es.png',
          configuredImage: '/map-ep.png',
          targetPoint: [4000, 1600],
          targetRelation: 'target equals [-xMin,yMax] of the es coordinate region',
        },
      ],
      conclusion:
        'Only the EP and ES image handles/paths are cross-wired. Their main-path targets remain derived from their own coordinate-region bounds and are not swapped.',
    },
    floatConstants: floatConstantsEvidence,
  },
  throttledMapDraw: {
    codeRegion: codeRegionMap.get('map_throttled_draw'),
    sourceImages: 'Reuses the five cached image handles from 0x00836b10/14/18/1c/20; it does not re-read paths.',
    zoneExclusionsChecked: false,
    outsideAllBandsReturnsZero: true,
    priorityOrder: THROTTLE_MAP_RULES.map((rule) => rule.id),
    regionRules: THROTTLE_MAP_RULES,
    mismatchSummary: {
      ep: {
        cachedHandle: '0x00836b18',
        selectedEntry: '/map-es.png',
        target: [1250, 850],
        consequence: 'EP region reuses the ES image handle and the target pair matching ES image pixels.',
      },
      es: {
        cachedHandle: '0x00836b20',
        selectedEntry: '/map-ep.png',
        target: [750, 750],
        consequence: 'ES region reuses the EP image handle and the target pair matching EP image pixels.',
      },
    },
    noImageBand: {
      clearsExistingBrushTexture: true,
      leavesNoNewImageHandle: true,
    },
  },
  residuals: [
    'The exact runtime visual impact of UseMinimapExt and the semantic identity of the object returned by FUN_004e74a0(1) remain outside E123.',
    'Whether later runtime logic, config, or another draw path compensates for the EP/ES image swap in a live client is not proven.',
    'Live GUI output and actual in-memory texture loading are not observed; archive compatibility and code constants are static.',
  ],
};

for (const rule of THROTTLE_MAP_RULES) {
  if (rule.id === 'noImageBand') {
    assertEqual('fixture.throttle.noImage.target', rule.target, null);
    continue;
  }
  const selectedAsset = Object.values(assetEvidence).find((asset) => asset.entryName === rule.selectedEntry);
  check(`fixture.throttle.${rule.id}.selectedAssetPresent`, Boolean(selectedAsset), rule.selectedEntry);
  assertJsonEqual(`fixture.throttle.${rule.id}.target`, rule.target, [
    selectedAsset.png.width,
    selectedAsset.png.height,
  ]);
}
assertEqual(
  'config.useMinimapExt.writerCaller',
  callAnchorEvidence['minimapExt.writerCaller'].callsite,
  configContract.writerCaller,
);

const TITLE_ANIMATION_Y = Object.freeze([
  10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0,
]);
const TITLE_ANIMATION_DELAYS = Object.freeze([
  100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800, 4900, 5000,
]);
assertEqual('titleAnimation.stepCount', TITLE_ANIMATION_Y.length, 14);
assertEqual('titleAnimation.delayCount', TITLE_ANIMATION_DELAYS.length, 14);
const titleAnimationSteps = TITLE_ANIMATION_Y.map((y, index) => ({
  step: index + 1,
  x: 0x80,
  y,
  thirdArgument: 0x49,
  delayArgument: TITLE_ANIMATION_DELAYS[index],
  fifthArgument: 0,
  sixthArgument: 0,
}));

const announcementContract = {
  schema: 'gayax.e123.zone-location-announcement-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  staticOnly: true,
  locationTable: {
    input: inputArtifacts.locationText,
    encoding: 'GBK (static TextDecoder decode)',
    lineCount: locationParsed.lines.length,
    crlfCount: (locationParsed.decoded.match(/\r\n/g) ?? []).length,
    recordCount: locationParsed.records.length,
    uniqueIds: new Set(locationParsed.records.map((record) => record.id)).size,
    terminatorLine: locationParsed.terminatorLine,
    fields: ['cnName', 'enName', 'x', 'y', 'third', 'radius', 'id'],
    coordinateScale: 100,
    firstRecord: locationRecordSummary(locationParsed.records[0]),
    thirdRecord: locationRecordSummary(locationParsed.records[3]),
    fourthRecord: locationRecordSummary(locationParsed.records[4]),
    lastRecord: locationRecordSummary(locationParsed.records[46]),
    loader: {
      codeRegion: codeRegionMap.get('location_load'),
      recordArrayAddress: '0x0086eed8',
      recordArrayClearBytes: 2_800,
      recordArrayClearDwords: 700,
      recordCapacity: 100,
      recordStrideBytes: 28,
      nameBuffers: {
        start: '0x008709b0',
        clearBytes: 6_400,
        clearDwords: 0x640,
        strideBytes: 0x40,
      },
      pathTemplates: {
        filesystem: 'lang/%d/location.txt',
        virtualFilesystem: '/lang/%d/location.txt',
      },
      languageRewrite: {
        from: '0x3a4',
        to: '0x3b5',
        instructionAnchor: rawAnchorEvidence['location.compare0x3a4'],
        rewriteAnchor: rawAnchorEvidence['location.rewrite0x3b5'],
      },
      numericFormat: stringAnchorEvidence['location.parseFormat'],
      commentPrefix: '#',
      terminatorPrefix: '$',
    },
    nearestPoint: {
      resolverCodeRegion: codeRegionMap.get('location_refresh'),
      relatedCodeRegions: [
        codeRegionMap.get('location_name_bind'),
        codeRegionMap.get('location_name_reuse'),
        codeRegionMap.get('location_find_id'),
        codeRegionMap.get('location_refresh_secondary'),
      ],
      distanceFormula: 'sqrt((record.x * 100 - worldX)^2 + (record.y * 100 - worldY)^2)',
      scanStartsAtFirstRecord: true,
      tieBreaker: 'strict less-than keeps the earlier record',
      insideRadiusComparison: 'distance < radius * 100',
      radiusBoundaryInclusive: false,
      localeSelection: {
        getAcpCall: 'GetACP()',
        chineseAcp: '0x4e4',
        chineseSelects: 'cnName pointer',
        otherAcpSelects: 'enName pointer',
      },
      cache: {
        cachedPointerAddress: '0x0087354c',
        changedFlagAddress: '0x00873550',
        newInRadiusPointer: 'sets changed=1, flag=1 and writes the selected name pointer',
        sameInRadiusPointerWithFlagSet: 'returns changed=0 without re-running zone fallback',
        outsideRadius: 'clears flag=0 before zone fallback',
        zoneFallbackOnPointerChange: 'updates cached pointer and returns changed=1 while flag remains 0 in the fallback path',
      },
      fallback: {
        coordinateConversion: 'ftol((worldCoordinate + 10000000) * 0.0001)',
        currentZoneRequiresRuntimeFlagsBit1: true,
        candidateRequiresRuntimeFlagsBit1: true,
        rectangleSemantics: 'half-open [xMin,xMin+width) x [yMin,yMin+height)',
        scanOrder: 'zones.txt record order, first match',
        zoneIdZero: 'reuses current zone name pointer',
        currentRecordMissing: 'returns no change without scanning',
        noMatch: 'reuses current zone name pointer',
      },
    },
  },
  zoneRefreshRouting: {
    codeRegion: codeRegionMap.get('region_refresh_main'),
    bit0Test: {
      getterCall: callAnchorEvidence['regionRefresh.zoneBit0'],
      branchInstruction: rawAnchorEvidence['region.refresh.zoneBit0Test'],
      bit0SetZoneIds: [...BIT0_ZONE_IDS],
      bit0SetZones: bit0ZoneEvidence,
      allBit0SetZonesLackBit1: bit0ZoneEvidence.every((zone) => !zone.hasBit1),
      allBit0SetZonesHaveZeroArea: bit0ZoneEvidence.every(
        (zone) => zone.rectangle[2] === 0 && zone.rectangle[3] === 0,
      ),
    },
    directNameWhitelist: {
      zoneIds: [...BIT0_WHITELIST_IDS],
      getterCall: callAnchorEvidence['regionRefresh.whitelistName'],
      comparisonAnchors: {
        120: rawAnchorEvidence['region.refresh.whitelist120'],
        121: rawAnchorEvidence['region.refresh.whitelist121'],
        122: rawAnchorEvidence['region.refresh.whitelist122'],
        221: rawAnchorEvidence['region.refresh.whitelist221'],
        222: rawAnchorEvidence['region.refresh.whitelist222'],
        321: rawAnchorEvidence['region.refresh.whitelist321'],
        322: rawAnchorEvidence['region.refresh.whitelist322'],
      },
      action: 'calls FUN_00587020 and updates the current UI name; no location resolver, title animation, or 0x1a announcement call is present in this branch',
    },
    bit0NotInWhitelist: bit0DifferenceEvidence,
    bit0ClearBranch: {
      calls: {
        locationResolver: callAnchorEvidence['regionRefresh.locationResolver'],
        titleAnimation: callAnchorEvidence['regionRefresh.titleAnimation'],
        announcement: callAnchorEvidence['regionRefresh.messageAnnounce'],
      },
      actionOrder: [
        'Call location resolver with current world coordinates and current zone ID.',
        'If the resolver reports no change, return without title or announcement work.',
        'On a reported change, invoke the title animation and then FUN_005023b0(0,0,0x1a,resolvedName).',
      ],
      announcementCallArguments: {
        param1: 0,
        param2: 0,
        messageId: 0x1a,
        variadicNameArgument: 'resolved zone name pointer',
        callAnchor: callAnchorEvidence['regionRefresh.messageAnnounce'],
      },
    },
  },
  titleAnimation: {
    codeRegion: codeRegionMap.get('region_title_animation'),
    caller: callAnchorEvidence['regionRefresh.titleAnimation'],
    titleHelper: codeRegionMap.get('title_text_helper'),
    titleHelperCall: callAnchorEvidence['titleAnimation.titleHelper'],
    titleHelperArguments: {
      text: 'resolved zone name pointer',
      fontArgument: 0x14,
      colorRaw: '0xff00c800',
      fontFamily: stringAnchorEvidence['title.fontFamily'].text,
      fontWeight: 700,
      acpSource: 'client ACP global or GetACP()',
    },
    scheduleFunction: codeRegionMap.get('animation_schedule'),
    firstScheduleCall: callAnchorEvidence['titleAnimation.firstSchedule'],
    lastScheduleCall: callAnchorEvidence['titleAnimation.lastSchedule'],
    scheduleGuard: 'decompiled body checks global 0x0083af34 and its +0x234 field before each schedule call',
    scheduleCount: titleAnimationSteps.length,
    scheduleSteps: titleAnimationSteps,
  },
  messageAnnouncement: {
    announce: codeRegionMap.get('message_announce'),
    render: codeRegionMap.get('message_render'),
    template: codeRegionMap.get('message_template'),
    color: codeRegionMap.get('message_color'),
    ringPush: codeRegionMap.get('message_ring_push'),
    messageId: 0x1a,
    messageIdDecimal: 26,
    templateRecord: {
      sourceDat: inputArtifacts.msgDat,
      sourceDefinition: inputArtifacts.msgDef,
      datRecordOffset: msgRecord26.offset,
      datRecordBytes: 264,
      datSequence: msgRecord26.sequence,
      normalColorIndex: msgRecord26.normalColorIndex,
      alternateColorIndex: msgRecord26.alternateColorIndex,
      templateRawHex: msgRecord26.templateRawHex,
      template: msgRecord26.template,
      datRecordSha256: msgRecord26.recordSha256,
      defSourceLine: msgDefParsed.records[26].sourceLine,
      defPrimaryColorName: msgDefParsed.records[26].primaryColorName,
      defAlternateColorName: msgDefParsed.records[26].alternateColorName,
    },
    datLayout: {
      headerBytes: 8,
      capacity: inputBuffers.msgDat.readUInt32LE(0),
      reserved: inputBuffers.msgDat.readUInt32LE(4),
      recordStrideBytes: 264,
      physicalTableBytes: 792_008,
      trailingBytes: 2_632,
      activeRecords: msgDatParsed.activeCount,
      lastNonZeroRecordIndex: msgDatParsed.lastNonZeroIndex,
      lastNonZeroByte: msgDatParsed.lastNonZeroByte,
      trailingAllZeroBytes: msgDatParsed.trailingAllZeroBytes,
      trailerAllZero: true,
    },
    msgDefinition: {
      bytes: inputBuffers.msgDef.length,
      lineCount: msgDefParsed.lines.length,
      recordCount: msgDefParsed.records.length,
      commentCount: msgDefParsed.commentCount,
    },
    tableLookupMapping: {
      templateExpression: 'DAT_00839f14 + 0x0c + messageId * 0x108',
      templateFallbackString: stringAnchorEvidence['message.emptyFallback'].text,
      colorExpression: 'DAT_00839f14 + 4 + ((alternate ? 1 : 0) + messageId * 0x42) * 4',
      strideMatchesParsedDatRecord: 264,
      templateOffsetMatchesParsedDatRecord: 12,
      normalColorOffset: 4,
      alternateColorOffset: 8,
    },
    colorIndex4: {
      ...color4Debug,
      debugFormat: stringAnchorEvidence['message.debugFormat'].text,
      caveat: 'The debug formatter extracts r/g/b as 140/59/250 in its own channel order; this is not asserted to equal standard COLORREF channel semantics.',
    },
    filterModel: {
      currentZoneSource: 'first unsigned short read from the current-zone object pointer; missing object resolves to 0',
      groupMembership: {
        byteLimit: 8,
        zeroTerminated: true,
        usesSeparateListsForParam1AndParam2: true,
      },
      param1ZeroSpecialCase: {
        mode3RewrittenTo: 0,
        groupMatchForcedTrue: true,
        membershipLookupsSkipped: true,
        deliverModes: [0, 1, 2],
        alternateColorRule: 'currentZoneId == param2',
        colorLookupAlwaysCalled: true,
      },
      param1Nonzero: {
        mode3: 'returns before delivery or color lookup',
        mode0: 'delivers regardless of group or membership',
        mode1: 'delivers only when currentZoneId equals param1 or param2',
        mode2: 'delivers when mode1 group matches or either zero-terminated membership list contains param1 or param2',
        alternateColorRule: 'when group matches, currentZoneId == param2; otherwise membership of param2',
      },
      colorLookup: {
        calledOnParam1Zero: true,
        calledOnGroupMatch: true,
        calledOnMembershipMatch: true,
        skippedWhenNoGroupOrMembershipMatch: true,
        skippedForMode3WithNonzeroParam1: true,
        defaultColorIndexWhenSkipped: 0x10,
        selector: 'FUN_004fb670(messageId, alternate)',
      },
    },
    renderPipeline: {
      initialPrecondition: 'rendered text non-null with a byte >= 0x21, and HUD text sink pointer at +0xe4 non-null',
      newlineByteAnchor: stringAnchorEvidence['message.newline'],
      newlineSplit: true,
      optionalLogFileOffset: '0x23c',
      logFormat: stringAnchorEvidence['message.logFormat'].text,
      ringPushArguments: 'line text and address of selected 4-byte color entry',
      ringElementStrideBytes: 12,
      ringElementFields: ['type=1', 'colorDword', 'mallocText'],
      ringCapacityByteOffset: '0x88',
      ringWriteCursorByteOffset: '0x94',
      ringCountByteOffset: '0x9c',
      ringArrayByteOffset: '0xa0',
      ringDirtyFlagByteOffset: '0x90',
      ringFallbackColorByteOffset: '0x34',
      ringWrapsAtCapacity: true,
      ringReplacesPreviousSlotTextBeforeStore: true,
    },
  },
  codeRegionReferences: [
    'location_load',
    'location_name_bind',
    'location_name_reuse',
    'location_refresh',
    'location_refresh_secondary',
    'location_find_id',
    'zone_bit0_getter',
    'zone_flag0_getter',
    'zone_name_getter',
    'region_refresh_main',
    'title_text_helper',
    'animation_schedule',
    'region_title_animation',
    'message_announce',
    'message_render',
    'message_template',
    'message_color',
    'message_ring_push',
    'color_debug',
  ].map((name) => codeRegionMap.get(name)),
  fixtureCoverage: {
    locationCases: [
      'realLocationResolutionSequence',
      'strictRadiusInsideAndExactBoundary',
      'equidistantEarlierRecordTie',
      'acp1252EnglishVsChineseSelection',
      'record4NearestPoint',
      'samePointerFallbackFlagBehavior',
    ],
    zoneLookupCases: zoneLookupCases.map((entry) => entry.id),
    messageFilterCases: messageFilterInputs.map((entry) => entry.id),
  },
  residuals: [
    'The exact live visual effect of UseMinimapExt and FUN_004e74a0(1) object identity is deferred to E126.',
    'The purpose of the all-zero tail in msg.dat beyond the 472 active records is not proven.',
    'Debug RGB extraction is recorded as observed channel extraction, not asserted as standard win32 COLORREF semantics.',
    'Static file layout and code paths are closed; live client configuration, memory loading, and rendered pixels are not observed.',
  ],
};

assertEqual('announcement.location.recordCount', announcementContract.locationTable.recordCount, 47);
assertEqual(
  'announcement.location.loaderStrideMatchesCapacity',
  announcementContract.locationTable.loader.recordCapacity
    * announcementContract.locationTable.loader.recordStrideBytes,
  announcementContract.locationTable.loader.recordArrayClearBytes,
);
assertEqual('announcement.location.loaderCapacity', announcementContract.locationTable.loader.recordCapacity, 100);
assertEqual('announcement.zoneRouting.bit0Count', announcementContract.zoneRefreshRouting.bit0Test.bit0SetZoneIds.length, 11);
assertEqual(
  'announcement.zoneRouting.whitelistCount',
  announcementContract.zoneRefreshRouting.directNameWhitelist.zoneIds.length,
  7,
);
assertJsonEqual(
  'announcement.zoneRouting.differenceIds',
  announcementContract.zoneRefreshRouting.bit0NotInWhitelist.map((entry) => entry.zoneId),
  [107, 131, 420, 520],
);
assertEqual('announcement.title.scheduleCount', announcementContract.titleAnimation.scheduleCount, 14);
assertEqual(
  'announcement.message.recordOffset',
  announcementContract.messageAnnouncement.templateRecord.datRecordOffset,
  6_872,
);
assertEqual(
  'announcement.message.tableStrideMatchesDat',
  announcementContract.messageAnnouncement.tableLookupMapping.strideMatchesParsedDatRecord,
  264,
);
assertJsonEqual(
  'announcement.title.ySequence',
  announcementContract.titleAnimation.scheduleSteps.map((step) => step.y),
  [...TITLE_ANIMATION_Y],
);
assertJsonEqual(
  'announcement.title.delaySequence',
  announcementContract.titleAnimation.scheduleSteps.map((step) => step.delayArgument),
  [...TITLE_ANIMATION_DELAYS],
);

const mainExclusionCases = [];
const throttleExclusionCases = [];
for (const rule of MAIN_MAP_RULES) {
  for (const excludedZoneId of rule.excludedZoneIds) {
    const fixtureId = `${rule.id}.exclude${excludedZoneId}`;
    const mainFixture = mainMapRouteFixtures.find((entry) => entry.id === fixtureId);
    const throttleFixture = throttleMapRouteFixtures.find((entry) => entry.id === fixtureId);
    check(`fixture.mainMap.${fixtureId}.present`, Boolean(mainFixture), fixtureId);
    check(`fixture.throttle.${fixtureId}.present`, Boolean(throttleFixture), fixtureId);
    assertEqual(`fixture.mainMap.${fixtureId}.route`, mainFixture.result.routeId, null);
    assertEqual(`fixture.mainMap.${fixtureId}.excludedByRule`, mainFixture.result.excludedByRule, rule.id);
    assertEqual(`fixture.throttle.${fixtureId}.route`, throttleFixture.result.routeId, rule.id);
    mainExclusionCases.push({
      id: fixtureId,
      ruleId: rule.id,
      excludedZoneId,
      result: mainFixture.result,
    });
    throttleExclusionCases.push({
      id: fixtureId,
      ruleId: rule.id,
      excludedZoneId,
      result: throttleFixture.result,
    });
  }
}
assertEqual('fixture.mainMap.exclusionCoverage', mainExclusionCases.length, 10);
assertEqual('fixture.throttle.exclusionCoverage', throttleExclusionCases.length, 10);

const samePointerFallbackEvidence = [
  {
    step: 0,
    input: { ...locationCenter, currentZoneId: 998 },
    result: samePointerSteps[0],
  },
  {
    step: 1,
    input: { ...locationBoundary, currentZoneId: 998 },
    result: samePointerSteps[1],
  },
  {
    step: 2,
    input: { ...locationCenter, currentZoneId: 998 },
    result: samePointerSteps[2],
  },
];
assertEqual('fixture.location.strictRadius.exactBoundaryDistance', locationSequenceEvidence[2].result.nearestDistance, 20_000);
assertEqual('fixture.location.strictRadius.exactBoundaryInside', locationSequenceEvidence[2].result.insideRadius, false);
assertEqual('fixture.location.strictRadius.insideDistance', innerRadiusResult.nearestDistance, 19_999);
assertEqual('fixture.location.strictRadius.insideFlag', innerRadiusResult.insideRadius, true);
assertEqual('fixture.location.samePointer.step1.distance', samePointerSteps[1].nearestDistance, 20_000);
assertEqual('fixture.location.samePointer.step1.source', samePointerSteps[1].source, 'zone-fallback-cached');
assertEqual('fixture.location.samePointer.step2.flag', samePointerSteps[2].flag, false);
assertEqual('fixture.zoneLookup.count', zoneLookupFixtureEvidence.length, 8);
assertEqual('fixture.messageFilter.count', messageFilterFixtures.length, 14);
assertEqual('fixture.mainMap.count', mainMapRouteFixtures.length, 40);
assertEqual('fixture.throttle.count', throttleMapRouteFixtures.length, 40);

const locationCases = {
  realRecordSequence: locationSequenceEvidence,
  strictRadiusBoundary: {
    rule: 'distance < radius * 100',
    inside: {
      input: { worldX: -163_001, worldY: 862_000, currentZoneId: 999 },
      result: innerRadiusResult,
    },
    exactBoundary: {
      input: { worldX: -163_000, worldY: 862_000, currentZoneId: 999 },
      result: locationSequenceEvidence[2].result,
    },
  },
  equidistantEarlierWins: {
    records: syntheticLocationRecords,
    input: { worldX: 50_000, worldY: 0, currentZoneId: 0 },
    result: locationTieResult,
  },
  acpSelection: {
    chineseAcp: '0x4e4',
    otherAcp: 'selects English pointer',
    chinese: locationSequenceEvidence[0].result,
    english: englishResult,
  },
  record4NearestPoint: {
    input: {
      worldX: locationParsed.records[4].x * 100,
      worldY: locationParsed.records[4].y * 100,
      currentZoneId: 999,
    },
    result: locationDResult,
  },
  samePointerFallback: samePointerFallbackEvidence,
};

const zoneDataFixtures = {
  schema: 'gayax.e123.zone-data-fixtures.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  staticOnly: true,
  locationCases,
  zoneLookupFixtureEvidence,
  messageFilterFixtures,
  mainMapRouteFixtures,
  throttleMapRouteFixtures,
  exclusionCoverage: {
    main: mainExclusionCases,
    throttle: throttleExclusionCases,
  },
  expectedSummary: {
    locationRealSequenceSteps: locationSequenceEvidence.length,
    locationStrictRadiusCases: 2,
    locationEquidistantCases: 1,
    locationAcpSelectionCases: 2,
    locationNearestRecord4Cases: 1,
    locationSamePointerFallbackSteps: samePointerFallbackEvidence.length,
    zoneLookupCases: zoneLookupFixtureEvidence.length,
    messageFilterCases: messageFilterFixtures.length,
    mainMapRouteCases: mainMapRouteFixtures.length,
    mainMapExclusionCases: mainExclusionCases.length,
    throttleMapRouteCases: throttleMapRouteFixtures.length,
    throttleExclusionCases: throttleExclusionCases.length,
  },
};

assertJsonEqual(
  'fixture.expectedSummary',
  zoneDataFixtures.expectedSummary,
  {
    locationRealSequenceSteps: 5,
    locationStrictRadiusCases: 2,
    locationEquidistantCases: 1,
    locationAcpSelectionCases: 2,
    locationNearestRecord4Cases: 1,
    locationSamePointerFallbackSteps: 3,
    zoneLookupCases: 8,
    messageFilterCases: 14,
    mainMapRouteCases: 40,
    mainMapExclusionCases: 10,
    throttleMapRouteCases: 40,
    throttleExclusionCases: 10,
  },
);

const declaredOutputNames = [...OUTPUT_NAMES].sort();
assertJsonEqual('output.names', declaredOutputNames, [
  'evidence.json',
  'manifest.json',
  'zone-data-fixtures.json',
  'zone-location-announcement-contract.json',
  'zone-map-ui-contract.json',
]);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};
if (beforeEvidenceAssertions.failed !== 0 || beforeEvidenceAssertions.total !== beforeEvidenceAssertions.uniqueIds) {
  throw new Error(`assertions failed before evidence: ${stableJson(beforeEvidenceAssertions)}`);
}

const counts = {
  inputFiles: Object.keys(inputArtifacts).length,
  clientCodeRegions: codeRegionEvidence.length,
  floatConstants: Object.keys(floatConstantsEvidence).length,
  rawAnchors: Object.keys(rawAnchorEvidence).length,
  callAnchors: Object.keys(callAnchorEvidence).length,
  stringAnchors: Object.keys(stringAnchorEvidence).length,
  uidataEntries: uidataIndex.entries.length,
  decodedPngAssets: Object.keys(assetEvidence).length,
  locationRecords: locationParsed.records.length,
  zonesRecords: zonesParsed.records.length,
  bit0Zones: BIT0_ZONE_IDS.length,
  directNameWhitelist: BIT0_WHITELIST_IDS.length,
  messageDatActiveRecords: msgDatParsed.activeCount,
  messageDefRecords: msgDefParsed.records.length,
  titleAnimationSteps: titleAnimationSteps.length,
  mainMapRules: MAIN_MAP_RULES.length,
  throttleMapRules: THROTTLE_MAP_RULES.length,
  locationSequenceSteps: locationSequenceEvidence.length,
  zoneLookupFixtures: zoneLookupFixtureEvidence.length,
  messageFilterFixtures: messageFilterFixtures.length,
  mainMapRouteFixtures: mainMapRouteFixtures.length,
  throttleMapRouteFixtures: throttleMapRouteFixtures.length,
  mainMapExclusionCases: mainExclusionCases.length,
  throttleExclusionCases: throttleExclusionCases.length,
  expectedOutputFiles: OUTPUT_NAMES.length,
  assertions: beforeEvidenceAssertions.total,
};

const evidence = {
  schema: 'gayax.e123.zone-map-ui-announcement-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  title: 'E123 zone announcement, NuCtrMap/MapFrame/Minimap wiring, and regional map image routing static review',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Frozen hashes, PE32 structure, 33 code-span SHA-256 values, float/raw/call/string anchors, GRS double-XOR PNG decoding, parsed location/zones/msg files, and deterministic pure-data fixtures.',
    B: 'Functional meaning inferred from decompiled x86 control flow and archive-to-code path correspondence: map routing semantics, UI mounting lifecycle, announcement formatting, and UseMinimapExt gating.',
    C: 'Live GUI pixels, actual in-memory asset loading, runtime compensation for EP/ES image cross-wiring, live config effect, exact FUN_004e74a0(1) identity, and msg.dat tail purpose remain outside static closure.',
  },
  inputs: inputArtifacts,
  binaryStructure: {
    clientPe: CLIENT_STRUCTURE,
    uidataGrs: {
      bytes: uidataBuffer.length,
      magic: uidataIndex.magic,
      version: uidataIndex.version,
      root: uidataIndex.root,
      rootHashBytes: uidataIndex.rootHash.length,
      rootHashHex: uidataIndex.rootHash.toString('hex'),
      entryCount: uidataIndex.entries.length,
      directoryOffset: uidataIndex.directoryOffset,
      dataOffset: uidataIndex.dataOffset,
      dataLength: uidataIndex.dataLength,
      absoluteEnd: uidataIndex.dataOffset + uidataIndex.dataLength,
      uniqueEntryNames: new Set(uidataIndex.entries.map((entry) => entry.name)).size,
      mapEntryNames: uidataMapEntries,
      baseMapEntryCount: 0,
    },
  },
  codeRegions: codeRegionEvidence,
  floatConstants: floatConstantsEvidence,
  rawAnchors: rawAnchorEvidence,
  callAnchors: callAnchorEvidence,
  stringAnchors: stringAnchorEvidence,
  imagePathAddressEvidence,
  assets: {
    source: inputArtifacts.uidata,
    selectedPngEntries: assetEvidence,
    codePathMapping: mapUiContract.assetWiring.resourcePathMapping,
    decoding: 'decodeGrsResource applies the GRS key stream twice; each decoded payload is validated by PNG signature, chunk CRCs, IHDR/IEND, exact byte length, and SHA-256.',
    packageBoundary:
      'uidata.grs contains the five /map-{el,ep,es,fr,ge}.png entries and /MapFrame.png + /Minimap.png; baseNNN map_png.grs assets belong to a separate package and are not conflated here.',
  },
  uiLifecycle: {
    nuCtrMap: mapUiContract.uiGeometry.nuCtrMap,
    fullMap: mapUiContract.uiGeometry.fullMap,
    mapFrame: mapUiContract.uiGeometry.mapFrame,
    minimap: mapUiContract.uiGeometry.minimap,
    minDirection: mapUiContract.uiGeometry.minDirection,
    hudMounting: mapUiContract.uiGeometry.hudMounting,
    useMinimapExt: configContract,
  },
  mapRouting: {
    mainMapOtf: {
      codeRegion: codeRegionMap.get('map_otf_draw'),
      priorityOrder: MAIN_MAP_RULES.map((rule) => rule.id),
      openIntervals: true,
      throttleGate: mapUiContract.mainMapOtf.throttleGate,
      regionRules: MAIN_MAP_RULES,
      mismatchSummary: mapUiContract.mainMapOtf.mismatchSummary,
    },
    throttledMapDraw: {
      codeRegion: codeRegionMap.get('map_throttled_draw'),
      priorityOrder: THROTTLE_MAP_RULES.map((rule) => rule.id),
      excludesChecked: false,
      regionRules: THROTTLE_MAP_RULES,
    },
    boundaryFixtureCount: mainMapRouteFixtures.length,
    openBoundaryFixtureIds: mainMapRouteFixtures
      .filter((fixture) => fixture.result.routeId === null && fixture.id.endsWith('Bound'))
      .map((fixture) => fixture.id),
  },
  announcementChain: {
    locationTable: announcementContract.locationTable,
    zoneRefreshRouting: announcementContract.zoneRefreshRouting,
    titleAnimation: announcementContract.titleAnimation,
    messageAnnouncement: announcementContract.messageAnnouncement,
  },
  fixtureSummary: zoneDataFixtures.expectedSummary,
  corrections: [
    {
      id: 'correction.openBoundaries',
      oldClaim: 'Regional map rectangles were treated as inclusive or unspecified at shared edges.',
      corrected:
        'Main path checks every band as strictly greater than min and strictly less than max. Shared edges and all 21 tested boundary coordinates fall through to no result.',
      evidence: [
        'fixture.mainMap.openBoundary.allExcluded',
        'fixture.throttle.openBoundary.allExcluded',
        'mapRule.ge..fr',
      ],
    },
    {
      id: 'correction.epEsSwapScope',
      oldClaim: 'EP/ES cross-wiring was described without separating image handles from target coordinates.',
      corrected:
        'Only the EP/ES image handles and requested paths are swapped. Main-path targets remain derived from each region’s own bounds: EP=(800,2600), ES=(4000,1600). Throttle-path targets follow the selected image dimensions: EP uses /map-es.png with (1250,850), ES uses /map-ep.png with (750,750).',
      evidence: [
        'mainMapOtf.mismatchSummary',
        'throttledMapDraw.mismatchSummary',
        'fixture.mainMap.ep.target',
        'fixture.throttle.ep.target',
      ],
    },
    {
      id: 'correction.minimapVtable',
      oldClaim: 'Minimap shared Map’s 0x006736e8 vtable identity.',
      corrected:
        'Minimap constructor 0x0051a5d0 writes vtable 0x00673754; Map writes 0x006736e8 and MapFrame writes 0x00673e7c. Minimap setup independently loads /Minimap.png and constructs a 141x146 NuCtrMap.',
      evidence: [
        'rawAnchor.minimap.vtableImmediate',
        'uiGeometry.minimap.vtable',
        'uiGeometry.mapFrame.vtable',
      ],
    },
    {
      id: 'correction.bitGates',
      oldClaim: 'zones.txt runtimeFlags bit1 selection gate and the 0x0047bca1 announcement branch were conflated.',
      corrected:
        'The zone selector gate uses runtimeFlags bit1, while region-refresh routing tests bit0. All 11 bit0 zones have bit1 clear and a zero-area rectangle. The seven-ID whitelist covers only bit0=1 direct name refresh; 107/131/420/520 are bit0=1 but not whitelisted, while bit0=0 enters the resolver/title/0x1a path.',
      evidence: [
        'zones.bit0.ids',
        'zones.bit0.differenceFromWhitelist',
        'announcementContract.zoneRefreshRouting',
      ],
    },
    {
      id: 'correction.locationStrictRadiusAndFallback',
      oldClaim: 'Radius boundary equality was ambiguous and fallback pointer changes were treated as setting the in-radius flag.',
      corrected:
        'Distance is compared with strict < radius*100; distance 20000 for radius 200 is outside, 19999 is inside. Leaving radius clears the in-radius flag. Zone fallback may update cache/output when the pointer changes, but it does not restore that flag.',
      evidence: [
        'locationCases.strictRadiusBoundary',
        'locationCases.samePointerFallback',
        'locationCases.realRecordSequence',
      ],
    },
    {
      id: 'correction.messageColorDefault',
      oldClaim: 'Every delivered mode-0 message selected the record primary color.',
      corrected:
        'When param1 is nonzero and current zone plus both membership scans miss, FUN_004fb670 is skipped and local color index 0x10 remains. param1=0 always takes the color lookup path; alternate selection compares current zone to param2 or tests membership of param2.',
      evidence: [
        'fixture.messageFilter.mode0.all.colorRecordCode',
        'fixture.messageFilter.param1zero.mode0.zoneMissingAlternate',
        'messageAnnouncement.filterModel',
      ],
    },
    {
      id: 'correction.grsIndexOffsets',
      oldClaim: 'GRS directory start and data start could be conflated.',
      corrected:
        'uidata.grs header version is 0, directory starts at byte 73, data starts at byte 4469, declared data length is 15911700, and the data end equals the 15916169-byte file end.',
      evidence: [
        'uidata.version',
        'uidata.directoryOffset',
        'uidata.dataOffset',
        'uidata.declaredDataLength',
      ],
    },
  ],
  findings: [
    {
      id: 'A.assets',
      grade: 'A',
      text: 'All seven referenced uidata PNG paths resolve to decoded entries with validated PNG structure and exact dimensions: map-el 1251x751, map-ep 750x750, map-es 1250x850, map-fr 1500x1350, map-ge 750x1126, MapFrame 540x540, Minimap 141x146.',
    },
    {
      id: 'A.mapRouting',
      grade: 'A',
      text: 'NuCtrMap vtable slot 23 dispatches to 0x004d7400; the width=0x200 counter-gated path calls 0x004d84b0 once per modulo-10 tick. Both use six ordered open bands including the no-image band.',
    },
    {
      id: 'A.epEsMismatch',
      grade: 'A',
      text: 'EP and ES image selections are cross-wired in both draw paths. Main targets still follow their own bounds, while throttle targets equal the dimensions of the selected (swapped) image.',
    },
    {
      id: 'A.uiLifecycle',
      grade: 'A',
      text: 'HUD constructs Minimap(+0xf4), MinDirection(+0x1a0), MapFrame(+0xfc), and Map(+0xf8). Map initially embeds MapFrame and MinDirection windows; later initialization rebinds Minimap +0x9c/+0xa0.',
    },
    {
      id: 'A.useMinimapExt',
      grade: 'A',
      text: 'UseMinimapExt is read from [Interface] into config+0xdc with default 0, saved only when nonzero, and shipped as 1. FUN_0051ab20 gates three writes through FUN_004e74a0(1) on both that field and a non-null returned object.',
    },
    {
      id: 'A.locationAndRefresh',
      grade: 'A',
      text: 'location.txt has 47 records; the loader remaps 0x3a4 to 0x3b5, the resolver uses strict radius and preserving tie semantics, and region refresh separates bit0=0 title/announcement from bit0=1 whitelist name refresh.',
    },
    {
      id: 'A.messageId26',
      grade: 'A',
      text: 'Message 0x1a resolves to GBK template 进入%s地区。 at msg.dat offset 6872 with color index 4, and the refresh call supplies name, param1=0, param2=0. The message body filters modes and fallback color index were fixture-checked.',
    },
    {
      id: 'A.titleAnimation',
      grade: 'A',
      text: 'The region title animation invokes FUN_004f3490(name,0x14,0xff00c800) and schedules 14 FUN_004fa150 steps with exact y and delay sequences.',
    },
    {
      id: 'B.runtimeSemantics',
      grade: 'B',
      text: 'The exact visual effect of UseMinimapExt, FUN_004e74a0(1) object identity, actual renderer color-channel handling, message tail semantics, and potential live compensation for EP/ES cross-wiring are not proven.',
    },
    {
      id: 'C.liveRuntime',
      grade: 'C',
      text: 'No client process, live config state, in-memory resource registration, rendered pixels, or live network-driven zone change was observed.',
    },
  ],
  residualResolution: [
    {
      id: 'E123-R01',
      severity: 'C',
      question:
        'What object does FUN_004e74a0(1) return, and what exact visual change does UseMinimapExt apply?',
      staticClosure:
        'FUN_0051ab20 caller and three gated writes at +0xf8/+0xfc/+0x100 are identified; object semantics and visual result remain for E126/runtime observation.',
    },
    {
      id: 'E123-R02',
      severity: 'C',
      question: 'Does a live client load the same uidata entries into the expected runtime texture slots without alteration?',
      staticClosure:
        'Decoded archive bytes, dimensions, path strings, and image globals are closed; in-memory loading and rendered output are not observed.',
    },
    {
      id: 'E123-R03',
      severity: 'B',
      question: 'Does later runtime logic or configuration compensate for the EP/ES image cross-wiring in a live client?',
      staticClosure:
        'Cross-wiring is proven in both 0x004d7400 and 0x004d84b0. No compensation path is claimed either way.',
    },
    {
      id: 'E123-R04',
      severity: 'C',
      question: 'What is the intended purpose of the zero-filled tail after msg.dat active record 471?',
      staticClosure:
        'Exact active count, last nonzero byte, zero trailer bytes, and all-zero trailer are measured; semantic intent is not inferred.',
    },
    {
      id: 'E123-R05',
      severity: 'B',
      question: 'Do the observed debug RGB channel extractions match the renderer’s real color output?',
      staticClosure:
        'Raw color dword 0xff8cfa3b and debug extraction r=140/g=59/b=250 are recorded without equating them to standard COLORREF.',
    },
    {
      id: 'E123-R06',
      severity: 'C',
      question: 'What is the live value/save cycle of UseMinimapExt and which runtime caller actually invokes the writer?',
      staticClosure:
        'Shipped value 1, config field, caller at 0x00410544, and writer gate are static; live execution is unobserved.',
    },
    {
      id: 'E123-R07',
      severity: 'C',
      question: 'How do world coordinates project to terminal/minimap markers and door points?',
      staticClosure:
        'Explicitly handed to E126; E123 closes regional map selection, UI construction, location-name fallback, and announcement routing only.',
    },
  ],
  scopeHandoff: {
    owner: 'E126',
    items: [
      'world-coordinate to minimap/full-map projection and marker/door rendering',
      'UseMinimapExt downstream landscape and FUN_004e74a0(1) semantic identity',
      'live map consumer projection checks',
    ],
  },
  readonlyBoundary: READONLY_BOUNDARY,
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
};

const zoneLocationAnnouncementContractText = stableJson(announcementContract);
const zoneMapUiContractText = stableJson(mapUiContract);
const zoneDataFixturesText = stableJson(zoneDataFixtures);
const evidenceText = stableJson(evidence);

function textManifest(relativePath, text) {
  const buffer = Buffer.from(text, 'utf8');
  return { path: relativePath, bytes: buffer.length, sha256: sha256(buffer) };
}

const zoneLocationAnnouncementContractManifest = textManifest(
  `${outputDirectoryRelative}/zone-location-announcement-contract.json`,
  zoneLocationAnnouncementContractText,
);
const zoneMapUiContractManifest = textManifest(
  `${outputDirectoryRelative}/zone-map-ui-contract.json`,
  zoneMapUiContractText,
);
const zoneDataFixturesManifest = textManifest(
  `${outputDirectoryRelative}/zone-data-fixtures.json`,
  zoneDataFixturesText,
);
const evidenceManifest = textManifest(`${outputDirectoryRelative}/evidence.json`, evidenceText);
const scriptManifest = textManifest(scriptRelativePath, fs.readFileSync(scriptPath, 'utf8'));

const manifest = {
  schema: 'gayax.e123.zone-map-ui-announcement-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e123-zone-map-ui-announcement-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  generatedBy: scriptManifest.path,
  script: scriptManifest,
  inputs: inputArtifacts,
  outputs: {
    zoneLocationAnnouncementContract: zoneLocationAnnouncementContractManifest,
    zoneMapUiContract: zoneMapUiContractManifest,
    zoneDataFixtures: zoneDataFixturesManifest,
    evidence: evidenceManifest,
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    checkedFileCount: OUTPUT_NAMES.length,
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
  'zone-data-fixtures.json': zoneDataFixturesText,
  'zone-location-announcement-contract.json': zoneLocationAnnouncementContractText,
  'zone-map-ui-contract.json': zoneMapUiContractText,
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
if (
  finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
  || finalAssertionSummary.total !== beforeEvidenceAssertions.total
) {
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

process.stdout.write(stableJson(report));
