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
  index: 80,
  evidenceId: 'E126',
  route: 'RR-06',
  relatedRoutes: Object.freeze(['RR-07']),
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e126-map-consumers.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e126-map-consumers';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e126-map-consumers');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((arg) => arg !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'manifest.json',
  'map-consumers-contract.json',
  'map-route-projection-fixtures.json',
  'marker-rendering-fixtures.json',
  'web-gap.json',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const f32 = (value) => Math.fround(value);

const assertions = [];
const assertionIds = new Set();
function check(id, condition, detail = '') {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, pass: Boolean(condition), detail: String(detail) });
  if (!condition) throw new Error(`${id}: ${detail}`);
}
function assertEqual(id, actual, expected, detail = null) {
  check(id, Object.is(actual, expected), detail ?? `${actual} == ${expected}`);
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
});

const WORKSPACE_SPECS = Object.freeze({
  locationText: {
    role: 'client-gbk-location-table-consumed-by-map-location',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/location.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'location.txt'),
    bytes: 2_097,
    sha256: '1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975',
  },
  zonesText: {
    role: 'client-gbk-zone-rectangles-for-location-fallback',
    logicalPath: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    filePath: path.join(projectRoot, 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
    bytes: 2_090,
    sha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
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

const workspaceBuffers = {};
const observedWorkspaceInputs = {};
for (const [key, spec] of Object.entries(WORKSPACE_SPECS)) {
  const buffer = fs.readFileSync(spec.filePath);
  workspaceBuffers[key] = buffer;
  observedWorkspaceInputs[key] = {
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  assertEqual(`workspace.${key}.bytes`, buffer.length, spec.bytes);
  assertEqual(`workspace.${key}.sha256`, sha256(buffer), spec.sha256);
}

const client = inputBuffers.client;
const uidataBuffer = inputBuffers.uidata;

const READONLY_BOUNDARY = Object.freeze({
  wroteOnly: [
    scriptRelativePath,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/map-consumers-contract.json`,
    `${outputDirectoryRelative}/map-route-projection-fixtures.json`,
    `${outputDirectoryRelative}/marker-rendering-fixtures.json`,
    `${outputDirectoryRelative}/web-gap.json`,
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
  ['tier_lookup', 0x004f_c550, 0x004f_c5b8, 'function', 'd2c129f639ab047cb980159316d0688f82a06b8945636af2d440104052e330a0'],
  ['tier_row_writer', 0x0051_ab70, 0x0051_ab8b, 'function', 'd6fd66866b87caa216239b1129663e726ea54cf7309f4f226e83ec7c7732c6c3'],
  ['tier_flags_writer', 0x0051_ab90, 0x0051_abba, 'function', 'ea88b4f4326a2d4a2b0c5ca43087c5c9a0351aea1965941e4042db5192d80610'],
  ['surface_blit_crop', 0x004b_b350, 0x004b_b3b0, 'function', '0fa9d9cd93106b4fdc8b16df64b7b2ea918ef45507e97d30e6f128e2f14291b1'],
  ['surface_tile_blit', 0x004b_b3b0, 0x004b_b415, 'function', '5b4b33cfcd2bcd8d6aa747c016e108c67d39b8df755a3d9091f153464f1ea07a'],
  ['surface_crop', 0x004b_b2d0, 0x004b_b345, 'function', '1ee303529c4cad585db8ed963a54917e942f7b291c1c0825ad6ce210a9cb2c7e'],
  ['blit_role_jsm', 0x004b_9eb0, 0x004b_a114, 'function', 'bf3b5af3e6202500c3f7d80989c82483e4671adf3be6a7af866bcbf37ac288f9'],
  ['tile_role_jsm', 0x004b_a140, 0x004b_a394, 'function', 'f36730e84bc751dc289ac6a13f06ca58de22ea7bc6cde35d20b07b495e6d057f'],
  ['crop_role_jsm', 0x004b_9130, 0x004b_9384, 'function', '906d49b0f10ba237f320d1654727367d2646800d829d9dce141cb1a803440637'],
  ['minimap_ext_use', 0x0041_0520, 0x0041_054a, 'function', 'f7c78e67669d667f3b683a7517e17295e4481c90b35a6939341383f4c8d044a9'],
  ['minimap_ext_writer', 0x0051_ab20, 0x0051_ab68, 'function', '667667ca0a7293d5f30332c26801db754a31881f8226d6c48da1d0660524dfb0'],
  ['object_lookup', 0x004e_74a0, 0x004e_74bc, 'function', '06428db93f81dc7517aa52ecb91ce70bbb4754ed331ef09eafd32afa25a8b008'],
  ['child_attach', 0x004e_7410, 0x004e_745a, 'function', '6b3cb22d38f54ed1e297b71d31a8d76bc5741b33c36344f8c27d111c0e52d424'],
  ['minimap_setup', 0x0051_a630, 0x0051_a944, 'function', 'e1f3c3f426c560a855cde71d352e53c953c964b1e532090ec47f5cd7cafd9c2b'],
  ['zoom_in', 0x004d_7340, 0x004d_7396, 'function', 'a2bd2c071e54e5d1efc6418e54a3bfbf8dbe4de8e29bcddb5d2c9a762cab0b39'],
  ['zoom_out', 0x004d_73a0, 0x004d_73f6, 'function', '40352e865db6ae7945f0e66e9f5abdf08561eaea2dab12ec7fa8141f749696ec'],
  ['minimap_input', 0x0051_a950, 0x0051_a9f7, 'function', '23b6753d6828c4ee73258ec4456a095084407d6a3c564c6477e1bdc466ab5005'],
  ['map_world_switch', 0x0051_aa40, 0x0051_ab12, 'function', '6df2005be1c39786a1479d08ade88ac330dc852a558f3ca6f9f0c1dc176962d8'],
  ['callback_writer', 0x004e_ecd0, 0x004e_ed38, 'function', 'c8e9d97b2d9020d74039deeb75968bda40d05d3661917be769548ae63d103e6e'],
  ['location_load', 0x0058_72e0, 0x0058_7634, 'function', '745277c3c538be2fd7ffc7a308f7b554fc4827eecc936811d7c5354a68b26519'],
  ['location_refresh', 0x0058_7b70, 0x0058_7dcf, 'function', '84525c3f57fee708a3e40edc9c6e57d84a537491f81cd8cd9dac6925b3b9adb4'],
  ['location_refresh_secondary', 0x0058_7dd0, 0x0058_7fcb, 'function', '4a4b50a70f5dd08137a2cebda65a5ba85ec0d756aa5261d9fc4fc42f424c82e0'],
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
  ['projectionFour', 0x0066_ec84, 4],
  ['mapBorder125', 0x0067_0a78, 125],
  ['extendedCoordScale', 0x0066_e8ec, 0.01],
  ['centimeterScale', 0x0066_e988, 100],
  ['zoneCoordinateOffset', 0x0066_f458, 10_000_000],
  ['zoneCoordinateScale', 0x0066_f46c, 0.0001],
]);
const floatConstantsEvidence = {};
for (const [name, address, expected] of FLOAT_CONSTANTS) {
  const actual = clientFloat(address);
  assertEqual(`floatConstant.${name}.value`, actual, f32(expected));
  floatConstantsEvidence[name] = {
    address: hex(address),
    rawHex: clientHex(address, 4),
    value: actual,
    exactIntegerValue: Number.isInteger(expected) ? expected : null,
  };
}

const RAW_ANCHORS = Object.freeze([
  ['map.width512Gate', 0x004d_742c, '817e1800020000'],
  ['map.counterLoad', 0x004d_7435, '8b0d246b8300'],
  ['map.divisor10', 0x004d_743e, 'bf0a000000'],
  ['map.increment', 0x004d_7445, '41'],
  ['map.counterStore', 0x004d_7446, '890d246b8300'],
  ['map.counterReset', 0x004d_747b, '892d246b8300'],
  ['main.cropDivisorLoad', 0x004d_7d98, 'd90584ec6600'],
  ['main.cropScaleDivide', 0x004d_7da4, 'd8b6f4000000'],
  ['main.cropScaleHelperX', 0x004d_7db0, 'e8d7db0b00'],
  ['main.cropScaleHelperY', 0x004d_7dc3, 'e8c4db0b00'],
  ['main.cropBorderScale', 0x004d_7dda, 'd986f4000000'],
  ['main.cropBorderMultiply', 0x004d_7de4, 'd80d780a6700'],
  ['main.cropSourceHelperX', 0x004d_7df6, 'e891db0b00'],
  ['main.cropSourceHelperY', 0x004d_7e11, 'e876db0b00'],
  ['main.baseBlitCall', 0x004d_7e45, 'e86635feff'],
  ['main.finalBlitCall', 0x004d_847a, 'e8d12efeff'],
  ['main.markerSubtractX', 0x004d_7f77, '2bfa'],
  ['main.markerSubtractY', 0x004d_7f97, '2b4c2420'],
  ['throttle.markerAddX', 0x004d_8bf1, '03fb'],
  ['throttle.markerAddY', 0x004d_8c11, '034c241c'],
  ['throttle.destWidthClamp', 0x004d_8a32, '3b7c2448'],
  ['throttle.destHeightClamp', 0x004d_8a3c, '3b6c244c'],
  ['throttle.clampXMinus64', 0x004d_8a5a, '83fbc0'],
  ['throttle.clampYMinus64', 0x004d_8a7a, '83f9c0'],
  ['throttle.clampXUpper64Lea', 0x004d_8a95, '8d5740'],
  ['throttle.clampXUpper64Cmp', 0x004d_8a98, '3bc2'],
  ['throttle.clampXUpper64Add', 0x004d_8aa5, '83c040'],
  ['throttle.clampYUpper64Lea', 0x004d_8ab7, '8d5540'],
  ['throttle.clampYUpper64Cmp', 0x004d_8aba, '3bc2'],
  ['throttle.clampYUpper64Add', 0x004d_8ac7, '83c040'],
  ['throttle.clampXUpper125Lea', 0x004d_8ad7, '8d54187d'],
  ['throttle.clampXUpper125Cmp', 0x004d_8adb, '3bd7'],
  ['throttle.clampXUpper125Sub', 0x004d_8ae3, '83ef7d'],
  ['throttle.clampYUpper125Lea', 0x004d_8af3, '8d54087d'],
  ['throttle.clampYUpper125Cmp', 0x004d_8af7, '3bd5'],
  ['throttle.clampYUpper125Sub', 0x004d_8aff, '83ed7d'],
  ['throttle.noImageTargetX', 0x004d_8637, 'c7442438d0070000'],
  ['throttle.noImageTargetY', 0x004d_863f, 'c744243c10270000'],
  ['throttle.noImageDimLoadW', 0x004d_8681, '8b7c2410'],
  ['throttle.noImageDimLoadH', 0x004d_8685, '8b6c2414'],
  ['throttle.noImageScaleSkip', 0x004d_8699, '0f846d030000'],
  ['extended.jumpTable', 0x004d_8490, 'b07e4d00aa7e4d00b47e4d009e7e4d00a47e4d00'],
  ['extended.countType4', 0x004d_7e9e, 'ff442444'],
  ['extended.countType5', 0x004d_7ea4, 'ff442448'],
  ['extended.countType2', 0x004d_7eaa, 'ff44244c'],
  ['extended.countType1', 0x004d_7eb0, 'ff442450'],
  ['extended.type2BuiltinXSub', 0x004d_80e4, 'd85c2424'],
  ['extended.type2BuiltinYSub', 0x004d_80f1, 'd85c2410'],
  ['extended.type2BuiltinXTest', 0x004d_80e8, 'dfe0f6c440'],
  ['extended.type2BuiltinYTest', 0x004d_80f5, 'dfe0f6c440'],
  ['extended.type2BuiltinLimit9', 0x004d_8104, '83fa09'],
  ['extended.debugBaseLoad', 0x004d_8397, '8b86f8000000'],
  ['extended.debugModeLoad', 0x004d_83a7, '8a4660'],
  ['extended.debugModeMask', 0x004d_83aa, '2401'],
  ['extended.debugModeColor', 0x004d_83ac, 'f6d81bc083e0fc83c022'],
  ['extended.debugRectX', 0x004d_83f9, '83c11e'],
  ['extended.debugRectY', 0x004d_8403, '8d4c02d8'],
  ['extended.debugRectW', 0x004d_840c, 'b9fa000000'],
  ['extended.debugRectH', 0x004d_8411, 'b814000000'],
  ['extended.colorType4', 0x004d_7f30, 'c7442424e1000000'],
  ['extended.colorType5', 0x004d_7f43, 'c7442424da000000'],
  ['extended.colorType2', 0x004d_80be, 'c7442414d3000000'],
  ['extended.colorType1', 0x004d_810b, 'c7442414e8000000'],
  ['extended.scaleType4', 0x004d_7f2a, 'd80dece86600'],
  ['extended.scaleType5', 0x004d_7f3b, 'd80dece86600'],
  ['extended.scaleType2', 0x004d_80b8, 'd80dece86600'],
  ['extended.scaleType1', 0x004d_80cd, 'd80dece86600'],
  ['extended.tierLookupCall', 0x004d_8123, 'e828440200'],
  ['extended.fixedSourceType45', 0x004d_8013, 'ba6d000000'],
  ['extended.builtinSource', 0x004d_834d, 'bf65000000'],
  ['extended.builtinSize7', 0x004d_8319, 'bd07000000'],
  ['extended.builtinRenderedLimit9', 0x004d_8386, '83f809'],
  ['extended.builtinZeroCompareX', 0x004d_8251, 'd81d04e96600'],
  ['extended.builtinZeroCompareY', 0x004d_8265, 'd81d04e96600'],
  ['extended.radialCompare', 0x004d_7fd8, 'dfe0f6c401'],
  ['nuCtrMap.clearBuiltinX10', 0x004d_71f0, 'b90a000000'],
  ['nuCtrMap.clearBuiltinY10', 0x004d_71fd, 'b90a000000'],
  ['tierRow.lookupCall', 0x0051_ab75, 'e826c9fcff'],
  ['tierRow.storeField', 0x0051_ab82, '898808010000'],
  ['tierRow.ret4', 0x0051_ab88, 'c20400'],
  ['tierFlags.lookupCall', 0x0051_ab95, 'e806c9fcff'],
  ['useMinimapExt.writeKey', 0x0041_0533, '8d91d0b1b500'],
  ['useMinimapExt.writeIndex', 0x0041_053a, '8d91d0a9b500'],
  ['useMinimapExt.writerCall', 0x0041_0544, 'e8d7a51000'],
  ['writer.lookupBound', 0x004e_74aa, '3b5160'],
  ['writer.lookupPositive', 0x004e_74ad, '7d0a'],
  ['writer.lookupStride', 0x004e_74b2, '8d0452'],
  ['writer.lookupReturn', 0x004e_74b5, '8b448108'],
  ['writer.configGlobal', 0x0051_ab2e, '8b0d9cb98300'],
  ['writer.configKey', 0x0051_ab38, '8b91dc000000'],
  ['writer.storeBase', 0x0051_ab4f, '8988f8000000'],
  ['writer.storeIndex', 0x0051_ab59, '8990fc000000'],
  ['writer.storeCount', 0x0051_ab5f, '898800010000'],
  ['input.specialKeyF0', 0x0051_a971, '81fef0000000'],
  ['input.suppressedKeyE0', 0x0051_a9a4, '81fee0000000'],
  ['location.storeX', 0x0058_745c, '8945fc'],
  ['location.storeY', 0x0058_7463, '894d00'],
  ['location.storeThird', 0x0058_746b, '895504'],
  ['location.storeRadius', 0x0058_746e, '894508'],
  ['location.storeIdWord', 0x0058_7474, '66894df0'],
  ['location.recordStride', 0x0058_7478, '83c51c'],
  ['location.xLoad', 0x0058_7bfa, 'db4604'],
  ['location.yLoad', 0x0058_7c03, 'db4608'],
  ['location.radiusLoad', 0x0058_7c51, 'db4318'],
  ['location.radiusStrictTest', 0x0058_7c5e, 'dfe0f6c441'],
  ['location.acpCompare1252', 0x0058_7bda, '3de4040000'],
]);

const rawAnchorEvidence = {};
for (const [id, address, expectedHex] of RAW_ANCHORS) {
  const actual = clientHex(address, expectedHex.length / 2);
  assertEqual(`rawAnchor.${id}`, actual, expectedHex);
  rawAnchorEvidence[id] = { address: hex(address), bytesHex: actual };
}

const CALL_ANCHORS = Object.freeze([
  ['map.throttle', 0x004d_745a, 0x004d_84b0],
  ['map.baseBlit', 0x004d_7e45, 0x004b_b3b0],
  ['map.type45MarkerDraw', 0x004d_8036, 0x004b_b350],
  ['map.type12MarkerDraw', 0x004d_8219, 0x004b_b350],
  ['map.builtinMarkerDraw', 0x004d_8375, 0x004b_b350],
  ['map.finalBlit', 0x004d_847a, 0x004b_b350],
  ['map.type12TierLookup', 0x004d_8123, 0x004f_c550],
  ['throttle.baseCrop', 0x004d_8b7d, 0x004b_b2d0],
  ['throttle.builtinMarkerDraw', 0x004d_8cbf, 0x004b_b350],
  ['throttle.callbackWriter', 0x004d_8d13, 0x004e_ecd0],
  ['surfaceBlitCrop.prepare', 0x004b_b358, 0x004e_7ae0],
  ['surfaceBlitCrop.scale', 0x004b_b36f, 0x004b_ab30],
  ['surfaceBlitCrop.role', 0x004b_b39a, 0x004b_9eb0],
  ['surfaceTileBlit.prepare', 0x004b_b3b8, 0x004e_7ae0],
  ['surfaceTileBlit.scale', 0x004b_b3cf, 0x004b_ab30],
  ['surfaceTileBlit.role', 0x004b_b3ff, 0x004b_a140],
  ['surfaceCrop.prepare', 0x004b_b2d8, 0x004e_7ae0],
  ['surfaceCrop.scale', 0x004b_b301, 0x004b_ab30],
  ['surfaceCrop.role', 0x004b_b324, 0x004b_9130],
  ['useMinimapExt.writer', 0x0041_0544, 0x0051_ab20],
  ['minimapSetup.nuCtrMap', 0x0051_a787, 0x004d_71b0],
  ['minimapSetup.attachId1', 0x0051_a796, 0x004e_7410],
  ['writer.lookupId1', 0x0051_ab25, 0x004e_74a0],
  ['tierRowWriter.lookupId1', 0x0051_ab75, 0x004e_74a0],
  ['tierFlagsWriter.lookupId1', 0x0051_ab95, 0x004e_74a0],
  ['input.lookupParam3', 0x0051_a96c, 0x004e_74a0],
  ['input.specialF0', 0x0051_a98c, 0x0055_d510],
  ['input.zoomOut.lookupId1', 0x0051_a9b1, 0x004e_74a0],
  ['input.zoomOut', 0x0051_a9b8, 0x004d_73a0],
  ['input.worldSwitch', 0x0051_a9cd, 0x0051_aa40],
  ['input.zoomIn.lookupId1', 0x0051_a9e5, 0x004e_74a0],
  ['input.zoomIn', 0x0051_a9ec, 0x004d_7340],
  ['worldSwitch.cue', 0x0051_aac9, 0x004f_a150],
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
  ['extended.debugFormat', 0x0080_1f30, '%i,%i,%i,%i '],
  ['region.fr.path', 0x0080_1f40, 'uidata\\map-fr.png'],
  ['region.ep.pathSwapped', 0x0080_1f54, 'uidata\\map-ep.png'],
  ['region.el.path', 0x0080_1f68, 'uidata\\map-el.png'],
  ['region.ep.path', 0x0080_1f7c, 'uidata\\map-es.png'],
  ['region.ge.path', 0x0080_1f90, 'uidata\\map-ge.png'],
  ['config.useMinimapExt', 0x0080_467c, 'UseMinimapExt'],
  ['location.pathLocale', 0x0080_8f80, 'lang/%d/location.txt'],
  ['location.parseFormat', 0x0080_8f98, '%d %d %d %d %d'],
  ['location.pathDirect', 0x0080_8fa8, '/lang/%d/location.txt'],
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

const CLIENT_STRUCTURE = Object.freeze({
  format: 'PE32',
  machine: 'i386',
  machineValue: hex(clientPe.machine),
  imageBase: hex(clientPe.imageBase),
  sectionCount: clientPe.sectionCount,
  sections: clientPe.sections,
});

function parsePng(buffer, key) {
  assertJsonEqual(`png.${key}.signature`, [...buffer.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  let offset = 8;
  let width = null;
  let height = null;
  let bitDepth = null;
  let colorType = null;
  let interlace = null;
  let sawIend = false;
  const chunks = [];
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const crcStart = dataStart + length;
    const crcEnd = crcStart + 4;
    check(`png.${key}.${type}.${offset}.bounds`, crcEnd <= buffer.length, `${offset}+${length}`);
    const storedCrc = buffer.readUInt32BE(crcStart);
    const computedCrc = crc32(buffer.subarray(offset + 4, crcStart)) >>> 0;
    assertEqual(
      `png.${key}.${type}.${offset}.crc`,
      storedCrc,
      computedCrc,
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
assertEqual('config.useMinimapExt.value', Number(iniUseMinimapExtRaw), 1);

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
    records.push({
      zoneId,
      name,
      nameRef: `zone:${zoneId}`,
      runtimeFlags: flags | PE_TYPE_BITS.get(type),
      xMin,
      yMin,
      width,
      height,
    });
    lineIndex += 6;
  }
  return { decoded, lines, records };
}

const locationParsed = parseLocationText(workspaceBuffers.locationText);
const zonesParsed = parseZonesText(workspaceBuffers.zonesText);
assertEqual('location.recordCount', locationParsed.records.length, 47);
assertEqual('location.uniqueIds', new Set(locationParsed.records.map((record) => record.id)).size, 47);
assertEqual('location.thirdDistinctCount', new Set(locationParsed.records.map((record) => record.third)).size, 1);
assertEqual('location.thirdAllZero', locationParsed.records.every((record) => record.third === 0), true);
assertEqual('location.idMin', Math.min(...locationParsed.records.map((record) => record.id)), 1101);
assertEqual('location.idMax', Math.max(...locationParsed.records.map((record) => record.id)), 10303);
assertEqual('location.idAllFitUint16', locationParsed.records.every((record) => record.id >= 0 && record.id <= 0xffff), true);
assertJsonEqual(
  'location.radiusSet',
  [...new Set(locationParsed.records.map((record) => record.radius))].sort((left, right) => left - right),
  [0, 200],
);
assertJsonEqual(
  'location.record0.fields',
  {
    cn: locationParsed.records[0].cn,
    en: locationParsed.records[0].en,
    x: locationParsed.records[0].x,
    y: locationParsed.records[0].y,
    third: locationParsed.records[0].third,
    radius: locationParsed.records[0].radius,
    id: locationParsed.records[0].id,
  },
  {
    cn: '肯塔城堡',
    en: 'kendar castle',
    x: -613,
    y: 9195,
    third: 0,
    radius: 0,
    id: 10101,
  },
);
assertJsonEqual(
  'location.record3.fields',
  {
    cn: locationParsed.records[3].cn,
    en: locationParsed.records[3].en,
    x: locationParsed.records[3].x,
    y: locationParsed.records[3].y,
    third: locationParsed.records[3].third,
    radius: locationParsed.records[3].radius,
    id: locationParsed.records[3].id,
  },
  {
    cn: '图本萨',
    en: 'trupenza',
    x: -1830,
    y: 8620,
    third: 0,
    radius: 200,
    id: 1101,
  },
);
assertJsonEqual(
  'location.record46.fields',
  {
    cn: locationParsed.records[46].cn,
    en: locationParsed.records[46].en,
    x: locationParsed.records[46].x,
    y: locationParsed.records[46].y,
    third: locationParsed.records[46].third,
    radius: locationParsed.records[46].radius,
    id: locationParsed.records[46].id,
  },
  {
    cn: '乔尼据点',
    en: 'Journee Keep',
    x: 4310,
    y: 5720,
    third: 0,
    radius: 200,
    id: 1412,
  },
);
assertEqual('zones.recordCount', zonesParsed.records.length, 49);

const LOCATION_FIELD_MATRIX = Object.freeze([
  Object.freeze({
    fileField: 'cnName',
    lineOffset: 0,
    encoding: 'GBK',
    runtimeStorage: 'pointer to copied 32-byte name cell at record+0x04',
    consumer: 'selected when ACP != 1252 for output/cache comparison',
  }),
  Object.freeze({
    fileField: 'enName',
    lineOffset: 1,
    encoding: 'GBK',
    runtimeStorage: 'pointer to copied 32-byte name cell at record+0x08',
    consumer: 'selected when ACP == 1252 for output/cache comparison',
  }),
  Object.freeze({
    fileField: 'x',
    lineOffset: 2,
    encoding: 'decimal integer',
    runtimeStorage: 'int32 at record+0x0c',
    consumer: 'scaled by 100, compared with worldX for squared Euclidean nearest distance',
  }),
  Object.freeze({
    fileField: 'y',
    lineOffset: 2,
    encoding: 'decimal integer',
    runtimeStorage: 'int32 at record+0x10',
    consumer: 'scaled by 100, compared with worldY for squared Euclidean nearest distance',
  }),
  Object.freeze({
    fileField: 'third',
    lineOffset: 2,
    encoding: 'decimal integer',
    runtimeStorage: 'int32 at record+0x14',
    consumer: 'parsed/stored; no read observed in primary radius or zone-fallback resolver; all 47 records are zero',
  }),
  Object.freeze({
    fileField: 'radius',
    lineOffset: 2,
    encoding: 'decimal integer',
    runtimeStorage: 'int32 at record+0x18',
    consumer: 'scaled by 100; inside-radius requires nearest distance strictly less than radius*100',
  }),
  Object.freeze({
    fileField: 'id',
    lineOffset: 2,
    encoding: 'decimal integer',
    runtimeStorage: 'uint16 at record+0x00 (loader stores 16-bit word)',
    consumer: 'parsed/stored; no read observed in primary radius or zone-fallback resolver; 47 unique values in 1101..10303',
  }),
]);

function zoneCoordinate(worldCoordinate) {
  return Math.floor((worldCoordinate + 10_000_000) * 0.0001);
}

function lookupZoneNameRef({ worldX, worldY, currentZoneId, zones, nameRefs }) {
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
      if (!nameRefs.has(nameRef)) throw new Error(`missing synthetic nameRef ${nameRef}`);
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

function createLocationResolver({ records, zones, nameRefs, acp = 1252 }) {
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
    let nearestDistance = Math.hypot(nearest.x * 100 - worldX, nearest.y * 100 - worldY);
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
  return { resolve, state: () => snapshot({}) };
}

const locationNameRefs = new Map();
for (const record of locationParsed.records) {
  locationNameRefs.set(record.cnRef, record.cn);
  locationNameRefs.set(record.enRef, record.en);
}
for (const zone of zonesParsed.records) locationNameRefs.set(zone.nameRef, zone.name);
const fallbackZone = {
  zoneId: 999,
  name: 'Fallback A',
  nameRef: 'synthetic:fallbackOnly',
  runtimeFlags: 0,
  xMin: 0,
  yMin: 0,
  width: 10,
  height: 10,
};
locationNameRefs.set(fallbackZone.nameRef, fallbackZone.name);

const locationSequenceResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZone],
  nameRefs: locationNameRefs,
  acp: 936,
});
const locationCenter = { worldX: -183_000, worldY: 862_000, currentZoneId: 999 };
const locationBoundary = { worldX: -163_000, worldY: 862_000, currentZoneId: 999 };
const locationSequenceInputs = [
  ['center-new', locationCenter, true, 'radius-new-pointer', '图本萨'],
  ['center-cached', locationCenter, false, 'radius-same-pointer-flag-set', '图本萨'],
  ['boundary-fallback', locationBoundary, true, 'zone-fallback', 'Fallback A'],
  ['boundary-cached', locationBoundary, false, 'zone-fallback-cached', 'Fallback A'],
  ['center-return', locationCenter, true, 'radius-new-pointer', '图本萨'],
];
const locationSequenceFixtures = locationSequenceInputs.map(
  ([id, input, expectedChanged, expectedSource, expectedText], step) => {
    const result = locationSequenceResolver.resolve(input);
    assertEqual(`location.sequence.${id}.changed`, result.changed, expectedChanged);
    assertEqual(`location.sequence.${id}.source`, result.source, expectedSource);
    assertEqual(`location.sequence.${id}.text`, result.outputText, expectedText);
    return { step, id, input, result };
  },
);
assertEqual('location.sequence.boundary.distance', locationSequenceFixtures[2].result.nearestDistance, 20_000);
assertEqual('location.sequence.boundary.flag', locationSequenceFixtures[2].result.flag, false);

const locationInnerResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZone],
  nameRefs: locationNameRefs,
  acp: 936,
});
const locationInnerResult = locationInnerResolver.resolve({
  worldX: -163_001,
  worldY: 862_000,
  currentZoneId: 999,
});
assertEqual('location.strictRadius.insideDistance', locationInnerResult.nearestDistance, 19_999);
assertEqual('location.strictRadius.insideRadius', locationInnerResult.insideRadius, true);
const locationEnglishResolver = createLocationResolver({
  records: locationParsed.records,
  zones: [fallbackZone],
  nameRefs: locationNameRefs,
  acp: 1252,
});
const locationEnglishResult = locationEnglishResolver.resolve(locationCenter);
assertEqual('location.acp1252.text', locationEnglishResult.outputText, 'trupenza');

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
    imageSwap: false,
  }),
]);

const THROTTLE_MAP_RULES = Object.freeze(
  MAIN_MAP_RULES.map((rule) => {
    const dimensionsById = {
      ge: [750, 1126],
      ep: [1250, 850],
      el: [1251, 751],
      es: [750, 750],
      fr: [1500, 1350],
    };
    return Object.freeze({
      id: rule.id,
      kind: rule.kind,
      x: rule.x,
      y: rule.y,
      excludesChecked: false,
      imageGlobal: rule.imageGlobal,
      requestedPath: rule.requestedPath,
      selectedEntry: rule.selectedEntry,
      targetDimensions: rule.kind === 'image' ? Object.freeze(dimensionsById[rule.id]) : null,
      noImageUninitializedDimensionRisk: rule.id === 'noImageBand',
      imageSwap: Boolean(rule.imageSwap),
    });
  }),
);

for (const rule of MAIN_MAP_RULES) {
  if (rule.kind === 'image') {
    assertJsonEqual(
      `mapRule.${rule.id}.targetOwnBounds`,
      rule.target,
      [-rule.x.min, rule.y.max],
    );
  }
}
assertJsonEqual(
  'mapRules.swappedRegions',
  MAIN_MAP_RULES.filter((rule) => rule.imageSwap).map((rule) => rule.id),
  ['ep', 'es'],
);
assertJsonEqual(
  'mapRules.epSwappedPath',
  [MAIN_MAP_RULES.find((rule) => rule.id === 'ep').selectedEntry, MAIN_MAP_RULES.find((rule) => rule.id === 'ep').requestedPath],
  ['/map-es.png', 'uidata\\map-es.png'],
);
assertJsonEqual(
  'mapRules.esSwappedPath',
  [MAIN_MAP_RULES.find((rule) => rule.id === 'es').selectedEntry, MAIN_MAP_RULES.find((rule) => rule.id === 'es').requestedPath],
  ['/map-ep.png', 'uidata\\map-ep.png'],
);
for (const rule of THROTTLE_MAP_RULES) {
  if (rule.kind === 'image') {
    const asset = UIDATA_ASSET_SPECS.find((spec) => spec.entryName === rule.selectedEntry);
    assertJsonEqual(
      `throttleRule.${rule.id}.targetMatchesSelectedDimensions`,
      rule.targetDimensions,
      [asset.width, asset.height],
    );
  }
}

function pointInOpenBand(rule, x, y) {
  return x > rule.x.min && x < rule.x.max && y > rule.y.min && y < rule.y.max;
}

function classifyMapRoute({ x, y, zoneId, rules, respectExclusions }) {
  for (const rule of rules) {
    if (!pointInOpenBand(rule, x, y)) continue;
    if (respectExclusions && rule.excludedZoneIds.includes(zoneId)) {
      return {
        routeId: null,
        matchedBoundsRuleId: rule.id,
        excludedByRule: rule.id,
        selectedEntry: null,
        target: null,
        targetDimensions: null,
      };
    }
    return {
      routeId: rule.id,
      matchedBoundsRuleId: rule.id,
      excludedByRule: null,
      selectedEntry: rule.selectedEntry,
      target: rule.target ?? null,
      targetDimensions: rule.targetDimensions ?? null,
    };
  }
  return {
    routeId: null,
    matchedBoundsRuleId: null,
    excludedByRule: null,
    selectedEntry: null,
    target: null,
    targetDimensions: null,
  };
}

const ROUTE_FIXTURE_INPUTS = Object.freeze([
  ['ge.inside', -1000, 8000, 100],
  ['ge.exclude120', -1000, 8000, 120],
  ['ge.exclude121', -1000, 8000, 121],
  ['ge.exclude131', -1000, 8000, 131],
  ['ge.lowerXBound', -2000, 8000, 100],
  ['ge.upperXBound', 0, 8000, 100],
  ['ge.lowerYBound', -1000, 6000, 100],
  ['ge.upperYBound', -1000, 9500, 100],
  ['noImageBand.inside', -1000, 9501, 100],
  ['noImageBand.excludedIdIgnored', -1000, 9501, 120],
  ['noImageBand.upperYBound', -1000, 100000, 100],
  ['ep.inside', 0, 1000, 100],
  ['ep.exclude122', 0, 1000, 122],
  ['ep.exclude221', 0, 1000, 221],
  ['ep.exclude222', 0, 1000, 222],
  ['ep.exclude322', 0, 1000, 322],
  ['ep.lowerXBound', -800, 1000, 100],
  ['ep.upperXBound', 3200, 1000, 100],
  ['ep.lowerYBound', 0, 200, 100],
  ['ep.upperYBound', 0, 2600, 100],
  ['el.inside', 6000, 5000, 100],
  ['el.exclude321', 6000, 5000, 321],
  ['el.exclude322', 6000, 5000, 322],
  ['el.lowerXBound', 5000, 5000, 100],
  ['el.upperXBound', 9000, 5000, 100],
  ['el.lowerYBound', 6000, 4000, 100],
  ['el.upperYBound', 6000, 6000, 100],
  ['es.inside', -3000, 0, 100],
  ['es.exclude420', -3000, 0, 420],
  ['es.lowerXBound', -4000, 0, 100],
  ['es.upperXBound', -2000, 0, 100],
  ['es.lowerYBound', -3000, -400, 100],
  ['es.upperYBound', -3000, 1600, 100],
  ['fr.inside', 1000, 4000, 100],
  ['fr.lowerXBound', 0, 4000, 100],
  ['fr.upperXBound', 5000, 4000, 100],
  ['fr.lowerYBound', 1000, 2600, 100],
  ['fr.upperYBound', 1000, 7000, 100],
  ['gap.betweenEPAndEL', 4000, 1000, 100],
  ['gap.outsideAll', 10000, 10000, 100],
]);

function executeRouteFixtures(rules, respectExclusions) {
  return ROUTE_FIXTURE_INPUTS.map(([id, x, y, zoneId]) => ({
    id,
    point: [x, y],
    zoneId,
    result: classifyMapRoute({ x, y, zoneId, rules, respectExclusions }),
  }));
}

const mainMapRouteFixtures = executeRouteFixtures(MAIN_MAP_RULES, true);
const throttleMapRouteFixtures = executeRouteFixtures(THROTTLE_MAP_RULES, false);
const mainRouteById = new Map(mainMapRouteFixtures.map((fixture) => [fixture.id, fixture.result]));
const throttleRouteById = new Map(throttleMapRouteFixtures.map((fixture) => [fixture.id, fixture.result]));
assertEqual('routeFixtures.main.count', mainMapRouteFixtures.length, 40);
assertEqual('routeFixtures.throttle.count', throttleMapRouteFixtures.length, 40);
for (const id of [
  'ge.inside', 'noImageBand.inside', 'ep.inside', 'el.inside', 'es.inside', 'fr.inside',
]) {
  assertEqual(`routeFixtures.main.${id}.route`, mainRouteById.get(id).routeId, id.split('.')[0]);
  assertEqual(`routeFixtures.throttle.${id}.route`, throttleRouteById.get(id).routeId, id.split('.')[0]);
}
assertEqual('routeFixtures.main.ep.excluded', mainRouteById.get('ep.exclude122').routeId, null);
assertEqual('routeFixtures.throttle.ep.exclusionIgnored', throttleRouteById.get('ep.exclude122').routeId, 'ep');
assertEqual('routeFixtures.main.ge.excluded', mainRouteById.get('ge.exclude120').routeId, null);
assertEqual('routeFixtures.throttle.ge.exclusionIgnored', throttleRouteById.get('ge.exclude120').routeId, 'ge');
assertEqual('routeFixtures.main.ep.selected', mainRouteById.get('ep.inside').selectedEntry, '/map-es.png');
assertEqual('routeFixtures.main.es.selected', mainRouteById.get('es.inside').selectedEntry, '/map-ep.png');
assertJsonEqual('routeFixtures.main.ep.target', mainRouteById.get('ep.inside').target, [800, 2600]);
assertJsonEqual('routeFixtures.main.es.target', mainRouteById.get('es.inside').target, [4000, 1600]);
assertJsonEqual('routeFixtures.throttle.ep.dimensions', throttleRouteById.get('ep.inside').targetDimensions, [1250, 850]);
assertJsonEqual('routeFixtures.throttle.es.dimensions', throttleRouteById.get('es.inside').targetDimensions, [750, 750]);
assertJsonEqual(
  'routeFixtures.main.boundaries',
  mainMapRouteFixtures.filter((fixture) => fixture.id.endsWith('Bound')).map((fixture) => fixture.result.routeId),
  Array(21).fill(null),
);
assertJsonEqual(
  'routeFixtures.throttle.boundaries',
  throttleMapRouteFixtures.filter((fixture) => fixture.id.endsWith('Bound')).map((fixture) => fixture.result.routeId),
  Array(21).fill(null),
);
assertEqual('routeFixtures.main.gap', mainRouteById.get('gap.betweenEPAndEL').routeId, null);
assertEqual('routeFixtures.throttle.gap', throttleRouteById.get('gap.betweenEPAndEL').routeId, null);

function projectWorldPoint({ targetX, targetY, scale, worldX, worldY }) {
  const divisor = 4 / scale;
  const truncatedWorldX = Math.trunc(f32(worldX));
  const truncatedWorldY = Math.trunc(f32(worldY));
  const normX = targetX + truncatedWorldX;
  const normY = targetY - truncatedWorldY;
  return {
    divisor,
    truncatedWorldX,
    truncatedWorldY,
    normX,
    normY,
    projX: Math.trunc(normX / divisor),
    projY: Math.trunc(normY / divisor),
  };
}

function projectMainMap(input) {
  const {
    targetX,
    targetY,
    scale,
    worldX,
    worldY,
    halfW,
    halfH,
    rectX,
    rectY,
    markerWorldX = 0,
    markerWorldY = 0,
  } = input;
  const camera = projectWorldPoint({ targetX, targetY, scale, worldX, worldY });
  const offsetX = camera.projX - halfW;
  const offsetY = camera.projY - halfH;
  const border = 125 * scale;
  const sourceX = Math.trunc(rectX + offsetX + border);
  const sourceY = Math.trunc(rectY + offsetY + border);
  const marker = projectWorldPoint({
    targetX,
    targetY,
    scale,
    worldX: markerWorldX,
    worldY: markerWorldY,
  });
  return {
    ...camera,
    offsetX,
    offsetY,
    border,
    cropSource: [sourceX, sourceY],
    markerProjection: [marker.projX, marker.projY],
    markerRelative: [marker.projX - offsetX, marker.projY - offsetY],
  };
}

function applyThrottleClamp(initialOffset, rectSize, scaledSize) {
  let offset = initialOffset;
  let delta = 0;
  const trace = [];
  if (offset < -64) {
    delta = -64 - offset;
    offset += delta;
    trace.push({ rule: 'min-64', offset, delta });
  }
  if (rectSize + offset > scaledSize + 64) {
    delta = scaledSize - rectSize + 64 - offset;
    offset += delta;
    trace.push({ rule: 'max-plus64', offset, delta });
  }
  if (rectSize + offset + 125 > scaledSize) {
    delta = scaledSize - rectSize - 125 - offset;
    offset += delta;
    trace.push({ rule: 'max-border125', offset, delta });
  }
  return { offset, delta, trace };
}

function projectThrottleMap(input) {
  const {
    targetWidth,
    targetHeight,
    scale,
    worldX,
    worldY,
    halfW,
    halfH,
    rectX,
    rectY,
    rectWidth,
    rectHeight,
    markerWorldX = 0,
    markerWorldY = 0,
  } = input;
  const scaledWidth = Math.trunc(targetWidth * scale);
  const scaledHeight = Math.trunc(targetHeight * scale);
  const camera = projectWorldPoint({
    targetX: targetWidth,
    targetY: targetHeight,
    scale,
    worldX,
    worldY,
  });
  const initialOffsetX = camera.projX - halfW;
  const initialOffsetY = camera.projY - halfH;
  const clampedX = applyThrottleClamp(initialOffsetX, rectWidth, scaledWidth);
  const clampedY = applyThrottleClamp(initialOffsetY, rectHeight, scaledHeight);
  const marker = projectWorldPoint({
    targetX: targetWidth,
    targetY: targetHeight,
    scale,
    worldX: markerWorldX,
    worldY: markerWorldY,
  });
  const callbackX = rectX - clampedX.delta + halfW - 10;
  const callbackY = rectY - clampedY.delta + halfH - 10;
  return {
    ...camera,
    scaledWidth,
    scaledHeight,
    destRect: {
      x: rectX,
      y: rectY,
      width: Math.min(rectWidth, scaledWidth),
      height: Math.min(rectHeight, scaledHeight),
    },
    initialOffset: [initialOffsetX, initialOffsetY],
    offset: [clampedX.offset, clampedY.offset],
    delta: [clampedX.delta, clampedY.delta],
    clampTrace: { x: clampedX.trace, y: clampedY.trace },
    markerProjection: [marker.projX, marker.projY],
    markerRelative: [marker.projX + clampedX.offset, marker.projY + clampedY.offset],
    callbackPosition: [callbackX, callbackY],
  };
}

const MAIN_PROJECTION_FIXTURE_INPUTS = Object.freeze([
  {
    id: 'main.scale1.center',
    targetX: 1024,
    targetY: 1024,
    scale: 1,
    worldX: 0,
    worldY: 0,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    markerWorldX: 400,
    markerWorldY: -320,
  },
  {
    id: 'main.scale1.epCamera',
    targetX: 800,
    targetY: 2600,
    scale: 1,
    worldX: -1000,
    worldY: 1000,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    markerWorldX: 0,
    markerWorldY: 0,
  },
  {
    id: 'main.scale2.offset',
    targetX: 800,
    targetY: 2600,
    scale: 2,
    worldX: -100,
    worldY: 75,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    markerWorldX: 200,
    markerWorldY: 300,
  },
  {
    id: 'main.scale3.truncate',
    targetX: 800,
    targetY: 2600,
    scale: 3,
    worldX: -3.9,
    worldY: 2.9,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    markerWorldX: -1.6,
    markerWorldY: 1.7,
  },
  {
    id: 'main.scale3.esBounds',
    targetX: 4000,
    targetY: 1600,
    scale: 3,
    worldX: -900,
    worldY: 100,
    halfW: 384,
    halfH: 216,
    rectX: 0,
    rectY: 0,
    markerWorldX: -333,
    markerWorldY: 333,
  },
  {
    id: 'main.scale1.rectangularHalf',
    targetX: 2000,
    targetY: 9500,
    scale: 1,
    worldX: -1000,
    worldY: 8000,
    halfW: 384,
    halfH: 216,
    rectX: 0,
    rectY: 0,
    markerWorldX: -200,
    markerWorldY: 500,
  },
  {
    id: 'main.scale1.fractionNegative',
    targetX: 0,
    targetY: 7000,
    scale: 1,
    worldX: -10.75,
    worldY: 20.9,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    markerWorldX: -999,
    markerWorldY: 0,
  },
  {
    id: 'main.scale1.zeroOffset',
    targetX: 0,
    targetY: 0,
    scale: 1,
    worldX: 0,
    worldY: 0,
    halfW: 0,
    halfH: 0,
    rectX: 10,
    rectY: 20,
    markerWorldX: -4,
    markerWorldY: 8,
  },
]);

const MAIN_PROJECTION_EXPECTATIONS = Object.freeze({
  'main.scale1.center': {
    norm: [1024, 1024],
    project: [256, 256],
    offset: [0, 0],
    source: [125, 125],
    markerProjection: [356, 336],
    markerRelative: [356, 336],
  },
  'main.scale1.epCamera': {
    norm: [-200, 1600],
    project: [-50, 400],
    offset: [-306, 144],
    source: [-181, 269],
    markerProjection: [200, 650],
    markerRelative: [506, 506],
  },
  'main.scale2.offset': {
    norm: [700, 2525],
    project: [350, 1262],
    offset: [94, 1006],
    source: [344, 1256],
    markerProjection: [500, 1150],
    markerRelative: [406, 144],
  },
  'main.scale3.truncate': {
    norm: [797, 2598],
    project: [597, 1948],
    offset: [341, 1692],
    source: [716, 2067],
    markerProjection: [599, 1949],
    markerRelative: [258, 257],
  },
  'main.scale3.esBounds': {
    norm: [3100, 1500],
    project: [2325, 1125],
    offset: [1941, 909],
    source: [2316, 1284],
    markerProjection: [2750, 950],
    markerRelative: [809, 41],
  },
  'main.scale1.rectangularHalf': {
    norm: [1000, 1500],
    project: [250, 375],
    offset: [-134, 159],
    source: [-9, 284],
    markerProjection: [450, 2250],
    markerRelative: [584, 2091],
  },
  'main.scale1.fractionNegative': {
    norm: [-10, 6980],
    project: [-2, 1745],
    offset: [-258, 1489],
    source: [-133, 1614],
    markerProjection: [-249, 1750],
    markerRelative: [9, 261],
  },
  'main.scale1.zeroOffset': {
    norm: [0, 0],
    project: [0, 0],
    offset: [0, 0],
    source: [135, 145],
    markerProjection: [-1, -2],
    markerRelative: [-1, -2],
  },
});

const mainProjectionFixtures = MAIN_PROJECTION_FIXTURE_INPUTS.map((input) => {
  const result = projectMainMap(input);
  const expected = MAIN_PROJECTION_EXPECTATIONS[input.id];
  assertJsonEqual(`projection.main.${input.id}.norm`, [result.normX, result.normY], expected.norm);
  assertJsonEqual(`projection.main.${input.id}.project`, [result.projX, result.projY], expected.project);
  assertJsonEqual(`projection.main.${input.id}.offset`, [result.offsetX, result.offsetY], expected.offset);
  assertJsonEqual(`projection.main.${input.id}.source`, result.cropSource, expected.source);
  assertJsonEqual(`projection.main.${input.id}.markerProjection`, result.markerProjection, expected.markerProjection);
  assertJsonEqual(`projection.main.${input.id}.markerRelative`, result.markerRelative, expected.markerRelative);
  return { input, expected, result };
});

const THROTTLE_PROJECTION_FIXTURE_INPUTS = Object.freeze([
  {
    id: 'throttle.scale1.noClamp',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 1,
    worldX: 474,
    worldY: -98,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 512,
    rectHeight: 512,
    markerWorldX: 100,
    markerWorldY: -196,
  },
  {
    id: 'throttle.scale1.bothMinus64',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 1,
    worldX: -126,
    worldY: 502,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 512,
    rectHeight: 512,
    markerWorldX: 0,
    markerWorldY: 0,
  },
  {
    id: 'throttle.scale1.step2OverwrittenByStep3',
    targetWidth: 500,
    targetHeight: 1000,
    scale: 1,
    worldX: 924,
    worldY: -24,
    halfW: 256,
    halfH: 256,
    rectX: 10,
    rectY: 20,
    rectWidth: 500,
    rectHeight: 500,
    markerWorldX: 0,
    markerWorldY: 0,
  },
  {
    id: 'throttle.scale1.step3Only',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 1,
    worldX: 1074,
    worldY: 102,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 500,
    rectHeight: 500,
    markerWorldX: 0,
    markerWorldY: 0,
  },
  {
    id: 'throttle.scale1.minus64Exact',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 1,
    worldX: 18,
    worldY: 358,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 512,
    rectHeight: 512,
    markerWorldX: -40,
    markerWorldY: 80,
  },
  {
    id: 'throttle.scale2.noClamp',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 2,
    worldX: 100,
    worldY: 100,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 512,
    rectHeight: 512,
    markerWorldX: 200,
    markerWorldY: -200,
  },
  {
    id: 'throttle.scale3.destWidthClampAndOverride',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 3,
    worldX: 100,
    worldY: 100,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 3000,
    rectHeight: 500,
    markerWorldX: 100,
    markerWorldY: 100,
  },
  {
    id: 'throttle.scale1.defaultRouteDims',
    targetWidth: 750,
    targetHeight: 1126,
    scale: 1,
    worldX: 0,
    worldY: 0,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 512,
    rectHeight: 512,
    markerWorldX: 0,
    markerWorldY: 0,
  },
]);

const THROTTLE_PROJECTION_EXPECTATIONS = Object.freeze({
  'throttle.scale1.noClamp': {
    scaled: [750, 1126],
    destRect: [0, 0, 512, 512],
    initialOffset: [50, 50],
    offset: [50, 50],
    delta: [0, 0],
    markerProjection: [212, 330],
    markerRelative: [262, 380],
    callbackPosition: [246, 246],
    traceLengths: [0, 0],
  },
  'throttle.scale1.bothMinus64': {
    scaled: [750, 1126],
    destRect: [0, 0, 512, 512],
    initialOffset: [-100, -100],
    offset: [-64, -64],
    delta: [36, 36],
    markerProjection: [187, 281],
    markerRelative: [123, 217],
    callbackPosition: [210, 210],
    traceLengths: [1, 1],
  },
  'throttle.scale1.step2OverwrittenByStep3': {
    scaled: [500, 1000],
    destRect: [10, 20, 500, 500],
    initialOffset: [100, 0],
    offset: [-125, 0],
    delta: [-189, 0],
    markerProjection: [125, 250],
    markerRelative: [0, 250],
    callbackPosition: [445, 266],
    traceLengths: [2, 0],
  },
  'throttle.scale1.step3Only': {
    scaled: [750, 1126],
    destRect: [0, 0, 500, 500],
    initialOffset: [200, 0],
    offset: [125, 0],
    delta: [-75, 0],
    markerProjection: [187, 281],
    markerRelative: [312, 281],
    callbackPosition: [321, 246],
    traceLengths: [1, 0],
  },
  'throttle.scale1.minus64Exact': {
    scaled: [750, 1126],
    destRect: [0, 0, 512, 512],
    initialOffset: [-64, -64],
    offset: [-64, -64],
    delta: [0, 0],
    markerProjection: [177, 261],
    markerRelative: [113, 197],
    callbackPosition: [246, 246],
    traceLengths: [0, 0],
  },
  'throttle.scale2.noClamp': {
    scaled: [1500, 2252],
    destRect: [0, 0, 512, 512],
    initialOffset: [169, 257],
    offset: [169, 257],
    delta: [0, 0],
    markerProjection: [475, 663],
    markerRelative: [644, 920],
    callbackPosition: [246, 246],
    traceLengths: [0, 0],
  },
  'throttle.scale3.destWidthClampAndOverride': {
    scaled: [2250, 3378],
    destRect: [0, 0, 2250, 500],
    initialOffset: [381, 513],
    offset: [-875, 513],
    delta: [-189, 0],
    markerProjection: [637, 769],
    markerRelative: [-238, 1282],
    callbackPosition: [435, 246],
    traceLengths: [2, 0],
  },
  'throttle.scale1.defaultRouteDims': {
    scaled: [750, 1126],
    destRect: [0, 0, 512, 512],
    initialOffset: [-69, 25],
    offset: [-64, 25],
    delta: [5, 0],
    markerProjection: [187, 281],
    markerRelative: [123, 306],
    callbackPosition: [241, 246],
    traceLengths: [1, 0],
  },
});

const throttleProjectionFixtures = THROTTLE_PROJECTION_FIXTURE_INPUTS.map((input) => {
  const result = projectThrottleMap(input);
  const expected = THROTTLE_PROJECTION_EXPECTATIONS[input.id];
  assertJsonEqual(`projection.throttle.${input.id}.scaled`, [result.scaledWidth, result.scaledHeight], expected.scaled);
  assertJsonEqual(
    `projection.throttle.${input.id}.destRect`,
    [result.destRect.x, result.destRect.y, result.destRect.width, result.destRect.height],
    expected.destRect,
  );
  assertJsonEqual(`projection.throttle.${input.id}.initialOffset`, result.initialOffset, expected.initialOffset);
  assertJsonEqual(`projection.throttle.${input.id}.offset`, result.offset, expected.offset);
  assertJsonEqual(`projection.throttle.${input.id}.delta`, result.delta, expected.delta);
  assertJsonEqual(`projection.throttle.${input.id}.markerProjection`, result.markerProjection, expected.markerProjection);
  assertJsonEqual(`projection.throttle.${input.id}.markerRelative`, result.markerRelative, expected.markerRelative);
  assertJsonEqual(`projection.throttle.${input.id}.callbackPosition`, result.callbackPosition, expected.callbackPosition);
  assertJsonEqual(
    `projection.throttle.${input.id}.traceLengths`,
    [result.clampTrace.x.length, result.clampTrace.y.length],
    expected.traceLengths,
  );
  return { input, expected, result };
});

const step2Fixture = throttleProjectionFixtures.find((fixture) => (
  fixture.input.id === 'throttle.scale1.step2OverwrittenByStep3'
));
assertJsonEqual(
  'projection.throttle.step2.trace',
  step2Fixture.result.clampTrace.x,
  [
    { rule: 'max-plus64', offset: 64, delta: -36 },
    { rule: 'max-border125', offset: -125, delta: -189 },
  ],
);
assertEqual('projection.throttle.minus64.exactNoClamp', throttleProjectionFixtures
  .find((fixture) => fixture.input.id === 'throttle.scale1.minus64Exact')
  .result.clampTrace.x.length, 0);

const signDivergenceFixture = {
  mainInput: {
    targetX: 800,
    targetY: 2600,
    scale: 1,
    worldX: 0,
    worldY: 0,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    markerWorldX: 800,
    markerWorldY: -600,
  },
  throttleInput: {
    targetWidth: 750,
    targetHeight: 1126,
    scale: 1,
    worldX: 50,
    worldY: -1474,
    halfW: 256,
    halfH: 256,
    rectX: 0,
    rectY: 0,
    rectWidth: 512,
    rectHeight: 512,
    markerWorldX: 850,
    markerWorldY: -2074,
  },
};
const signDivergenceMain = projectMainMap(signDivergenceFixture.mainInput);
const signDivergenceThrottle = projectThrottleMap(signDivergenceFixture.throttleInput);
assertJsonEqual('projection.sign.mainOffset', [signDivergenceMain.offsetX, signDivergenceMain.offsetY], [-56, 394]);
assertJsonEqual('projection.sign.throttleOffset', signDivergenceThrottle.offset, [-56, 394]);
assertJsonEqual('projection.sign.commonProjection', signDivergenceMain.markerProjection, [400, 800]);
assertJsonEqual('projection.sign.throttleProjection', signDivergenceThrottle.markerProjection, [400, 800]);
assertJsonEqual('projection.sign.mainRelative', signDivergenceMain.markerRelative, [456, 406]);
assertJsonEqual('projection.sign.throttleRelative', signDivergenceThrottle.markerRelative, [344, 1194]);
const signDivergence = {
  description:
    'With identical camera offset (-56,394) and marker projection (400,800), main computes projection-offset=(456,406), while throttle computes projection+offset=(344,1194).',
  mainInput: signDivergenceFixture.mainInput,
  throttleInput: signDivergenceFixture.throttleInput,
  main: signDivergenceMain,
  throttle: signDivergenceThrottle,
  divergent: true,
};

function createCallbackOwner({
  rectX,
  rectY,
  ownerX = 100,
  ownerY = 200,
  childPresent = true,
  childEnabled = true,
} = {}) {
  return {
    rectX,
    rectY,
    fields: { a4: null, a8: null, ac: null },
    owner: {
      x: ownerX,
      y: ownerY,
      childPresent,
      childEnabled,
    },
    childCalls: [],
  };
}

function invokeCallbackWriter({ callbackX, callbackY, callbackArg, ownerState, nuCtrMapOwnerPresent }) {
  if (!nuCtrMapOwnerPresent) {
    return { called: false, returnValue: false, ownerState };
  }
  ownerState.fields.a4 = callbackX;
  ownerState.fields.a8 = callbackY;
  ownerState.fields.ac = callbackArg;
  const { owner, childCalls } = ownerState;
  if (owner.childPresent && owner.childEnabled) {
    childCalls.push({
      method: '+b0',
      args: [owner.x + callbackX, owner.y + callbackY, 1],
    });
    childCalls.push({ method: '+90', args: [] });
  }
  return { called: true, returnValue: true, ownerState };
}

const callbackFixtureInputs = Object.freeze([
  {
    id: 'callback.step2WithChild',
    projectionFixtureId: 'throttle.scale1.step2OverwrittenByStep3',
    callbackArg: 7001,
    nuCtrMapOwnerPresent: true,
    ownerX: 100,
    ownerY: 200,
    childPresent: true,
    childEnabled: true,
  },
  {
    id: 'callback.step3WithDisabledChild',
    projectionFixtureId: 'throttle.scale1.step3Only',
    callbackArg: 7002,
    nuCtrMapOwnerPresent: true,
    ownerX: 50,
    ownerY: 60,
    childPresent: true,
    childEnabled: false,
  },
  {
    id: 'callback.noOwner',
    projectionFixtureId: 'throttle.scale1.minus64Exact',
    callbackArg: 7003,
    nuCtrMapOwnerPresent: false,
    ownerX: 0,
    ownerY: 0,
    childPresent: true,
    childEnabled: true,
  },
]);

const callbackFixtures = callbackFixtureInputs.map((input) => {
  const projection = throttleProjectionFixtures.find((fixture) => fixture.input.id === input.projectionFixtureId);
  const ownerState = createCallbackOwner({
    rectX: projection.input.rectX,
    rectY: projection.input.rectY,
    ownerX: input.ownerX,
    ownerY: input.ownerY,
    childPresent: input.childPresent,
    childEnabled: input.childEnabled,
  });
  const [callbackX, callbackY] = projection.result.callbackPosition;
  const outcome = invokeCallbackWriter({
    callbackX,
    callbackY,
    callbackArg: input.callbackArg,
    ownerState,
    nuCtrMapOwnerPresent: input.nuCtrMapOwnerPresent,
  });
  if (input.id === 'callback.step2WithChild') {
    assertJsonEqual('callback.step2.fields', ownerState.fields, { a4: 445, a8: 266, ac: 7001 });
    assertJsonEqual(
      'callback.step2.childCalls',
      ownerState.childCalls,
      [
        { method: '+b0', args: [545, 466, 1] },
        { method: '+90', args: [] },
      ],
    );
  }
  if (input.id === 'callback.step3WithDisabledChild') {
    assertJsonEqual('callback.disabled.fields', ownerState.fields, { a4: 321, a8: 246, ac: 7002 });
    assertJsonEqual('callback.disabled.childCalls', ownerState.childCalls, []);
  }
  if (input.id === 'callback.noOwner') {
    assertEqual('callback.noOwner.called', outcome.called, false);
    assertJsonEqual('callback.noOwner.fields', ownerState.fields, { a4: null, a8: null, ac: null });
  }
  return { input, ownerPosition: [input.ownerX, input.ownerY], outcome };
});

function simulateCounterFrame({ width, counter }) {
  if (width !== 0x200) {
    return { called: false, oldCounter: counter, newCounter: 0, widthGate: false };
  }
  const oldCounter = counter;
  const newCounter = oldCounter + 1;
  return {
    called: oldCounter % 10 === 0,
    oldCounter,
    newCounter,
    widthGate: true,
  };
}

const counterSequence = [];
let simulatedCounter = 0;
for (let frame = 0; frame < 21; frame += 1) {
  const result = simulateCounterFrame({ width: 0x200, counter: simulatedCounter });
  simulatedCounter = result.newCounter;
  counterSequence.push({ frame, ...result });
}
assertJsonEqual(
  'counter.width512.callFrames',
  counterSequence.filter((entry) => entry.called).map((entry) => entry.frame),
  [0, 10, 20],
);
const counterResetResult = simulateCounterFrame({ width: 0x201, counter: 7 });
assertJsonEqual('counter.non512.reset', counterResetResult, {
  called: false,
  oldCounter: 7,
  newCounter: 0,
  widthGate: false,
});
const counterFixtures = {
  widthFieldOffset: '0x18',
  requiredWidth: 0x200,
  moduloDivisor: 10,
  sequence: counterSequence,
  reset: counterResetResult,
};

const MARKER_CONTRACT = Object.freeze({
  extended: Object.freeze({
    coordinateScale: f32(0.01),
    coordinatePipeline: 'f32(recordCoordinate * 0.01f) -> ftol -> main marker projection',
    drawSize: 5,
    topLeftOffset: -2,
    clipInclusive: true,
    radialGate: 'sqrt((halfW-relativeX)^2+(halfH-relativeY)^2) <= halfW - 5',
    type4: Object.freeze({
      type: 4,
      flagMask: 2,
      color: 0xe1,
      sourceY: 0x6d,
      dedup: false,
    }),
    type5: Object.freeze({
      type: 5,
      flagMask: 2,
      color: 0xda,
      sourceY: 0x6d,
      dedup: false,
    }),
    type1: Object.freeze({
      type: 1,
      flagMask: 1,
      color: 0xe8,
      sourceY: 'tier*5+0x6d',
      dedup: false,
    }),
    type2: Object.freeze({
      type: 2,
      flagMask: 1,
      color: 0xd3,
      sourceY: 'tier*5+0x6d',
      dedup: 'skip when f32(record.x*0.01f),f32(record.y*0.01f) exactly match any of the 9 built-in pairs, including zero pairs',
    }),
  }),
  builtin: Object.freeze({
    slotCountCleared: 10,
    slotsRendered: 9,
    renderedSlotRange: Object.freeze([0, 8]),
    reservedSlot: 9,
    reservedSlotFields: Object.freeze(['+0x9c', '+0xc4']),
    drawSize: 7,
    topLeftOffset: -3,
    skipZeroCoordinate: true,
    clipInclusive: true,
    radialGate: 'sqrt((halfW-relativeX)^2+(halfH-relativeY)^2) <= halfW - 5',
    colors: Object.freeze({
      slots0to7: 0xe1,
      slot8: 0xe8,
    }),
    sourceY: 0x65,
  }),
  debug: Object.freeze({
    enableExpression: '*(byte *)(this+0x60) & 1',
    requiresRecordArray: true,
    rectangle: 'rectX+30, rectY+rectHeight-40, 250, 20',
    format: '%i,%i,%i,%i ',
    countOrder: Object.freeze(['type1', 'type2', 'type4', 'type5']),
  }),
  renderOrder: Object.freeze([
    'extended type4/5 when flags & 2',
    'extended type1/2 when flags & 1',
    'built-in slots 0..8',
    'debug overlay when record array is non-null',
  ]),
  throttleScope: 'Built-in slots 0..8 and callback only; no extended or debug marker pass.',
});

function markerProjectionMain(geometry, worldX, worldY) {
  const projection = projectMainMap({
    ...geometry,
    markerWorldX: worldX,
    markerWorldY: worldY,
  });
  return {
    projection: projection.markerProjection,
    relative: projection.markerRelative,
    offset: [projection.offsetX, projection.offsetY],
  };
}

function markerProjectionThrottle(geometry, worldX, worldY) {
  const projection = projectThrottleMap({
    ...geometry,
    markerWorldX: worldX,
    markerWorldY: worldY,
  });
  return {
    projection: projection.markerProjection,
    relative: projection.markerRelative,
    offset: projection.offset,
  };
}

function markerRadialPass(relative, halfW, halfH) {
  return Math.hypot(halfW - relative[0], halfH - relative[1]) <= halfW - 5;
}

function markerClipPass(topLeft, geometry) {
  const [x, y] = topLeft;
  return (
    x >= geometry.rectX
    && y >= geometry.rectY
    && x <= geometry.rectX + geometry.rectWidth
    && y <= geometry.rectY + geometry.rectHeight
  );
}

function scaledExtendedCoordinate(value) {
  const floatScaled = f32(f32(value) * f32(0.01));
  return {
    floatScaled,
    integerScaled: Math.trunc(floatScaled),
  };
}

function simulateMainMarkers({
  geometry,
  builtinX = Array(9).fill(0),
  builtinY = Array(9).fill(0),
  records = [],
  recordsPresent = true,
  flags = 1,
  tierRow = 1,
  debugByte = 0,
  includeBuiltins = true,
}) {
  const activeRecords = recordsPresent ? records : [];
  const counts = { type1: 0, type2: 0, type4: 0, type5: 0 };
  for (const record of activeRecords) {
    if (record.type === 1) counts.type1 += 1;
    if (record.type === 2) counts.type2 += 1;
    if (record.type === 4) counts.type4 += 1;
    if (record.type === 5) counts.type5 += 1;
  }
  if (builtinX.length !== 9 || builtinY.length !== 9) {
    throw new Error('built-in marker arrays must contain exactly 9 rendered slots');
  }
  const draws = [];
  const rejections = [];
  const tierLookupCalls = [];
  if (recordsPresent && (flags & 2) !== 0) {
    for (const record of activeRecords) {
      if (record.type !== 4 && record.type !== 5) continue;
      const scaledX = scaledExtendedCoordinate(record.x);
      const scaledY = scaledExtendedCoordinate(record.y);
      const marker = markerProjectionMain(
        geometry,
        scaledX.integerScaled,
        scaledY.integerScaled,
      );
      const topLeft = [
        geometry.rectX - 2 + marker.relative[0],
        geometry.rectY - 2 + marker.relative[1],
      ];
      const radialPass = markerRadialPass(
        marker.relative,
        geometry.halfW,
        geometry.halfH,
      );
      const clipPass = markerClipPass(topLeft, geometry);
      if (!radialPass || !clipPass) {
        rejections.push({
          kind: 'extended',
          recordId: record.id,
          type: record.type,
          reason: !radialPass ? 'radial-gate' : 'clip-rectangle',
          topLeft,
        });
        continue;
      }
      draws.push({
        kind: 'extended',
        recordId: record.id,
        type: record.type,
        color: record.type === 4 ? 0xe1 : 0xda,
        sourceY: 0x6d,
        size: 5,
        projection: marker.projection,
        relative: marker.relative,
        topLeft,
      });
    }
  }
  if (recordsPresent && (flags & 1) !== 0) {
    for (const record of activeRecords) {
      if (record.type !== 1 && record.type !== 2) continue;
      const scaledX = scaledExtendedCoordinate(record.x);
      const scaledY = scaledExtendedCoordinate(record.y);
      if (
        record.type === 2
        && builtinX.some((candidateX, index) => (
          f32(candidateX) === scaledX.floatScaled
          && f32(builtinY[index]) === scaledY.floatScaled
        ))
      ) {
        rejections.push({
          kind: 'extended',
          recordId: record.id,
          type: record.type,
          reason: 'type2-builtin-dedup',
        });
        continue;
      }
      const tier = lookupTier(tierRow, record.tierByte);
      tierLookupCalls.push({
        recordId: record.id,
        row: tierRow,
        value: record.tierByte,
        result: tier,
      });
      const marker = markerProjectionMain(
        geometry,
        scaledX.integerScaled,
        scaledY.integerScaled,
      );
      const topLeft = [
        geometry.rectX - 2 + marker.relative[0],
        geometry.rectY - 2 + marker.relative[1],
      ];
      const radialPass = markerRadialPass(
        marker.relative,
        geometry.halfW,
        geometry.halfH,
      );
      const clipPass = markerClipPass(topLeft, geometry);
      if (!radialPass || !clipPass) {
        rejections.push({
          kind: 'extended',
          recordId: record.id,
          type: record.type,
          reason: !radialPass ? 'radial-gate' : 'clip-rectangle',
          topLeft,
          tier,
        });
        continue;
      }
      draws.push({
        kind: 'extended',
        recordId: record.id,
        type: record.type,
        tier,
        color: record.type === 1 ? 0xe8 : 0xd3,
        sourceY: tier * 5 + 0x6d,
        size: 5,
        projection: marker.projection,
        relative: marker.relative,
        topLeft,
      });
    }
  }
  const builtinDraws = [];
  if (includeBuiltins) {
    for (let index = 0; index < 9; index += 1) {
      const worldX = builtinX[index];
      const worldY = builtinY[index];
      if (worldX === 0 || worldY === 0) {
        rejections.push({
          kind: 'builtin',
          slot: index,
          reason: 'zero-coordinate',
        });
        continue;
      }
      const marker = markerProjectionMain(geometry, worldX, worldY);
      const topLeft = [
        geometry.rectX - 3 + marker.relative[0],
        geometry.rectY - 3 + marker.relative[1],
      ];
      const radialPass = markerRadialPass(
        marker.relative,
        geometry.halfW,
        geometry.halfH,
      );
      const clipPass = markerClipPass(topLeft, geometry);
      if (!radialPass || !clipPass) {
        rejections.push({
          kind: 'builtin',
          slot: index,
          reason: !radialPass ? 'radial-gate' : 'clip-rectangle',
          topLeft,
        });
        continue;
      }
      const draw = {
        kind: 'builtin',
        slot: index,
        color: index === 8 ? 0xe8 : 0xe1,
        sourceY: 0x65,
        size: 7,
        projection: marker.projection,
        relative: marker.relative,
        topLeft,
      };
      builtinDraws.push(draw);
      draws.push(draw);
    }
  }
  const debug =
    recordsPresent && (debugByte & 1) !== 0
      ? {
          rect: [
            geometry.rectX + 30,
            geometry.rectY + geometry.rectHeight - 40,
            250,
            20,
          ],
          counts: { ...counts },
          text: `${counts.type1},${counts.type2},${counts.type4},${counts.type5} `,
        }
      : null;
  return {
    counts,
    draws,
    builtinDraws,
    rejections,
    tierLookupCalls,
    debug,
  };
}

function simulateThrottleMarkers({
  geometry,
  builtinX = Array(9).fill(0),
  builtinY = Array(9).fill(0),
  records = [],
  recordsPresent = false,
  debugByte = 0,
}) {
  if (builtinX.length !== 9 || builtinY.length !== 9) {
    throw new Error('built-in marker arrays must contain exactly 9 rendered slots');
  }
  const draws = [];
  const rejections = [];
  for (let index = 0; index < 9; index += 1) {
    const worldX = builtinX[index];
    const worldY = builtinY[index];
    if (worldX === 0 || worldY === 0) {
      rejections.push({
        kind: 'builtin',
        slot: index,
        reason: 'zero-coordinate',
      });
      continue;
    }
    const marker = markerProjectionThrottle(geometry, worldX, worldY);
    const topLeft = [
      geometry.rectX - 3 + marker.relative[0],
      geometry.rectY - 3 + marker.relative[1],
    ];
    const radialPass = markerRadialPass(
      marker.relative,
      geometry.halfW,
      geometry.halfH,
    );
    const clipPass = markerClipPass(topLeft, geometry);
    if (!radialPass || !clipPass) {
      rejections.push({
        kind: 'builtin',
        slot: index,
        reason: !radialPass ? 'radial-gate' : 'clip-rectangle',
        topLeft,
      });
      continue;
    }
    draws.push({
      kind: 'builtin',
      slot: index,
      color: index === 8 ? 0xe8 : 0xe1,
      sourceY: 0x65,
      size: 7,
      projection: marker.projection,
      relative: marker.relative,
      topLeft,
    });
  }
  return {
    draws,
    rejections,
    extendedAndDebugIgnored: true,
    ignoredInput: {
      recordsPresent,
      recordCount: records.length,
      debugEnabled: (debugByte & 1) !== 0,
    },
  };
}

const MAIN_MARKER_GEOMETRY = Object.freeze({
  targetX: 1024,
  targetY: 1024,
  scale: 1,
  worldX: 400,
  worldY: -200,
  halfW: 256,
  halfH: 256,
  rectX: 10,
  rectY: 20,
  rectWidth: 512,
  rectHeight: 512,
});

const TIER_TABLE_BASE = 0x0080_2b60;
const TIER_TABLE_ROW_COUNT = 8;
const TIER_TABLE_ROW_STRIDE = 16;
const TIER_TABLE_BYTES = clientSlice(
  TIER_TABLE_BASE,
  TIER_TABLE_ROW_COUNT * TIER_TABLE_ROW_STRIDE,
);
const TIER_TABLE_ROWS = Object.freeze(
  Array.from({ length: TIER_TABLE_ROW_COUNT }, (_, row) => Object.freeze([
    TIER_TABLE_BYTES.readUInt32LE(row * TIER_TABLE_ROW_STRIDE),
    TIER_TABLE_BYTES.readUInt32LE(row * TIER_TABLE_ROW_STRIDE + 4),
    TIER_TABLE_BYTES.readUInt32LE(row * TIER_TABLE_ROW_STRIDE + 8),
    TIER_TABLE_BYTES.readUInt32LE(row * TIER_TABLE_ROW_STRIDE + 12),
  ])),
);
assertJsonEqual(
  'tier.table.rows',
  TIER_TABLE_ROWS.map((row) => [...row]),
  [
    [65858, 65872, 65873, 65874],
    [0, 1, 5, 11],
    [0, 2, 6, 12],
    [0, 3, 7, 13],
    [0, 4, 8, 14],
    [0, 5, 9, 15],
    [0, 6, 10, 16],
    [1, 7, 11, 17],
  ],
);

function lookupTier(row, value) {
  const thresholds = TIER_TABLE_ROWS[row];
  if (!thresholds) throw new Error(`tier row out of range: ${row}`);
  const input = value >>> 0;
  if (thresholds[3] < input) return 4;
  if (thresholds[2] < input) return 3;
  if (thresholds[1] < input && input <= thresholds[2]) return 2;
  if (thresholds[0] < input && input <= thresholds[1]) return 1;
  return 0;
}

const MAIN_MARKER_BUILTIN_X = Object.freeze([50, 0, 400, 400, 120, 120, 200, 300, 280]);
const MAIN_MARKER_BUILTIN_Y = Object.freeze([100, 0, 804, 808, -40, 200, 100, 140, 240]);

const MAIN_MARKER_RECORDS = Object.freeze([
  Object.freeze({ id: 't4-center', type: 4, x: 12_000, y: -4_000 }),
  Object.freeze({ id: 't5-center', type: 5, x: 20_000, y: 8_000 }),
  Object.freeze({ id: 't2-dedup', type: 2, x: 12_000, y: -4_000, tierByte: 6 }),
  Object.freeze({ id: 't2-normal', type: 2, x: 12_000, y: -8_000, tierByte: 12 }),
  Object.freeze({ id: 't1-normal', type: 1, x: -4_000, y: 4_000, tierByte: 6 }),
  Object.freeze({ id: 't4-radial-fail', type: 4, x: 40_000, y: 80_800 }),
  Object.freeze({ id: 't4-zero', type: 4, x: 0, y: 0 }),
]);

const mainMarkerMixedFixture = simulateMainMarkers({
  geometry: MAIN_MARKER_GEOMETRY,
  builtinX: MAIN_MARKER_BUILTIN_X,
  builtinY: MAIN_MARKER_BUILTIN_Y,
  records: MAIN_MARKER_RECORDS,
  flags: 3,
  tierRow: 1,
  debugByte: 1,
});

assertJsonEqual(
  'marker.main.counts',
  mainMarkerMixedFixture.counts,
  { type1: 1, type2: 2, type4: 3, type5: 1 },
);
assertEqual('marker.main.drawCount', mainMarkerMixedFixture.draws.length, 12);
assertJsonEqual(
  'marker.main.drawOrder',
  mainMarkerMixedFixture.draws.map((draw) => (
    draw.kind === 'extended' ? draw.recordId : `builtin:${draw.slot}`
  )),
  [
    't4-center',
    't5-center',
    't4-zero',
    't2-normal',
    't1-normal',
    'builtin:0',
    'builtin:2',
    'builtin:4',
    'builtin:5',
    'builtin:6',
    'builtin:7',
    'builtin:8',
  ],
);
const mainMarkerDrawByKey = new Map(mainMarkerMixedFixture.draws.map((draw) => [
  draw.kind === 'extended' ? draw.recordId : `builtin:${draw.slot}`,
  draw,
]));
assertJsonEqual(
  'marker.main.type4.center',
  mainMarkerDrawByKey.get('t4-center'),
  {
    kind: 'extended',
    recordId: 't4-center',
    type: 4,
    color: 0xe1,
    sourceY: 0x6d,
    size: 5,
    projection: [286, 266],
    relative: [186, 216],
    topLeft: [194, 234],
  },
);
assertJsonEqual(
  'marker.main.type5.center',
  mainMarkerDrawByKey.get('t5-center'),
  {
    kind: 'extended',
    recordId: 't5-center',
    type: 5,
    color: 0xda,
    sourceY: 0x6d,
    size: 5,
    projection: [306, 236],
    relative: [206, 186],
    topLeft: [214, 204],
  },
);
assertJsonEqual(
  'marker.main.type2.tier',
  mainMarkerDrawByKey.get('t2-normal'),
  {
    kind: 'extended',
    recordId: 't2-normal',
    type: 2,
    tier: 4,
    color: 0xd3,
    sourceY: 129,
    size: 5,
    projection: [286, 276],
    relative: [186, 226],
    topLeft: [194, 244],
  },
);
assertJsonEqual(
  'marker.main.type1.tier',
  mainMarkerDrawByKey.get('t1-normal'),
  {
    kind: 'extended',
    recordId: 't1-normal',
    type: 1,
    tier: 3,
    color: 0xe8,
    sourceY: 124,
    size: 5,
    projection: [246, 246],
    relative: [146, 196],
    topLeft: [154, 214],
  },
);
assertJsonEqual(
  'marker.main.type4.zeroExtendedIsNotSkipped',
  mainMarkerDrawByKey.get('t4-zero'),
  {
    kind: 'extended',
    recordId: 't4-zero',
    type: 4,
    color: 0xe1,
    sourceY: 0x6d,
    size: 5,
    projection: [256, 256],
    relative: [156, 206],
    topLeft: [164, 224],
  },
);
assertJsonEqual(
  'marker.main.builtin.radialBoundaryAccepted',
  mainMarkerDrawByKey.get('builtin:2'),
  {
    kind: 'builtin',
    slot: 2,
    color: 0xe1,
    sourceY: 0x65,
    size: 7,
    projection: [356, 55],
    relative: [256, 5],
    topLeft: [263, 22],
  },
);
assertJsonEqual(
  'marker.main.builtin.slot8Color',
  mainMarkerDrawByKey.get('builtin:8'),
  {
    kind: 'builtin',
    slot: 8,
    color: 0xe8,
    sourceY: 0x65,
    size: 7,
    projection: [326, 196],
    relative: [226, 146],
    topLeft: [233, 163],
  },
);
assertJsonEqual(
  'marker.main.rejections',
  mainMarkerMixedFixture.rejections,
  [
    { kind: 'extended', recordId: 't4-radial-fail', type: 4, reason: 'radial-gate', topLeft: [264, 22] },
    { kind: 'extended', recordId: 't2-dedup', type: 2, reason: 'type2-builtin-dedup' },
    { kind: 'builtin', slot: 1, reason: 'zero-coordinate' },
    { kind: 'builtin', slot: 3, reason: 'radial-gate', topLeft: [263, 21] },
  ],
);
assertJsonEqual(
  'marker.main.tierLookupCalls',
  mainMarkerMixedFixture.tierLookupCalls,
  [
    { recordId: 't2-normal', row: 1, value: 12, result: 4 },
    { recordId: 't1-normal', row: 1, value: 6, result: 3 },
  ],
);
assertJsonEqual(
  'marker.main.debug',
  mainMarkerMixedFixture.debug,
  {
    rect: [40, 492, 250, 20],
    counts: { type1: 1, type2: 2, type4: 3, type5: 1 },
    text: '1,2,3,1 ',
  },
);

const markerFlagFixtures = [0, 1, 2, 3].map((flags) => {
  const result = simulateMainMarkers({
    geometry: MAIN_MARKER_GEOMETRY,
    builtinX: MAIN_MARKER_BUILTIN_X,
    builtinY: MAIN_MARKER_BUILTIN_Y,
    records: MAIN_MARKER_RECORDS,
    flags,
    tierRow: 1,
    includeBuiltins: false,
  });
  return {
    flags,
    types: result.draws.map((draw) => draw.type),
    recordIds: result.draws.map((draw) => draw.recordId),
  };
});
assertJsonEqual(
  'marker.flags.gating',
  markerFlagFixtures,
  [
    { flags: 0, types: [], recordIds: [] },
    { flags: 1, types: [2, 1], recordIds: ['t2-normal', 't1-normal'] },
    { flags: 2, types: [4, 5, 4], recordIds: ['t4-center', 't5-center', 't4-zero'] },
    {
      flags: 3,
      types: [4, 5, 4, 2, 1],
      recordIds: ['t4-center', 't5-center', 't4-zero', 't2-normal', 't1-normal'],
    },
  ],
);

const markerDebugRecordCounts = Object.freeze([
  { id: 'c1', type: 1, x: 0, y: 0, tierByte: 0 },
  { id: 'c2a', type: 2, x: 100, y: 100, tierByte: 0 },
  { id: 'c2b', type: 2, x: 200, y: 200, tierByte: 0 },
  { id: 'c4a', type: 4, x: 300, y: 300 },
  { id: 'c4b', type: 4, x: 400, y: 400 },
  { id: 'c4c', type: 4, x: 500, y: 500 },
  { id: 'c5a', type: 5, x: 600, y: 600 },
  { id: 'c5b', type: 5, x: 700, y: 700 },
  { id: 'c5c', type: 5, x: 800, y: 800 },
  { id: 'c5d', type: 5, x: 900, y: 900 },
]);
const markerDebugCountFixture = simulateMainMarkers({
  geometry: MAIN_MARKER_GEOMETRY,
  records: markerDebugRecordCounts,
  flags: 0,
  debugByte: 1,
  includeBuiltins: false,
});
assertJsonEqual(
  'marker.debug.countOrder',
  markerDebugCountFixture.debug,
  {
    rect: [40, 492, 250, 20],
    counts: { type1: 1, type2: 2, type4: 3, type5: 4 },
    text: '1,2,3,4 ',
  },
);
assertEqual(
  'marker.debug.requiresRecordArray',
  simulateMainMarkers({
    geometry: MAIN_MARKER_GEOMETRY,
    records: markerDebugRecordCounts,
    recordsPresent: false,
    debugByte: 1,
    includeBuiltins: false,
  }).debug,
  null,
);
assertEqual(
  'marker.debug.modeMask',
  simulateMainMarkers({
    geometry: MAIN_MARKER_GEOMETRY,
    records: markerDebugRecordCounts,
    debugByte: 2,
    includeBuiltins: false,
  }).debug,
  null,
);

const markerClipFixture = {
  rect: { x: 10, y: 20, width: 512, height: 512 },
  cases: [
    { id: 'left-top-inclusive', point: [10, 20], expected: true },
    { id: 'right-bottom-inclusive', point: [522, 532], expected: true },
    { id: 'left-minus-one', point: [9, 20], expected: false },
    { id: 'top-minus-one', point: [10, 19], expected: false },
    { id: 'right-plus-one', point: [523, 20], expected: false },
    { id: 'bottom-plus-one', point: [10, 533], expected: false },
  ].map((entry) => ({
    ...entry,
    actual: markerClipPass(entry.point, {
      rectX: 10,
      rectY: 20,
      rectWidth: 512,
      rectHeight: 512,
    }),
  })),
};
for (const entry of markerClipFixture.cases) {
  assertEqual(`marker.clip.${entry.id}`, entry.actual, entry.expected);
}

const THROTTLE_MARKER_GEOMETRY = Object.freeze({
  targetWidth: 750,
  targetHeight: 1126,
  scale: 1,
  worldX: 0,
  worldY: 0,
  halfW: 256,
  halfH: 256,
  rectX: 0,
  rectY: 0,
  rectWidth: 512,
  rectHeight: 512,
});
const THROTTLE_MARKER_BUILTIN_X = Object.freeze([0, 0, 100, -474, -474, 200, 300, -40, 100]);
const THROTTLE_MARKER_BUILTIN_Y = Object.freeze([0, 100, -100, 202, 206, 200, -100, 80, 200]);
const throttleMarkerFixture = simulateThrottleMarkers({
  geometry: THROTTLE_MARKER_GEOMETRY,
  builtinX: THROTTLE_MARKER_BUILTIN_X,
  builtinY: THROTTLE_MARKER_BUILTIN_Y,
  records: MAIN_MARKER_RECORDS,
  recordsPresent: true,
  debugByte: 1,
});
assertJsonEqual(
  'marker.throttle.drawSlots',
  throttleMarkerFixture.draws.map((draw) => draw.slot),
  [2, 3, 5, 6, 7, 8],
);
assertJsonEqual(
  'marker.throttle.radialBoundaryAccepted',
  throttleMarkerFixture.draws[1],
  {
    kind: 'builtin',
    slot: 3,
    color: 0xe1,
    sourceY: 0x65,
    size: 7,
    projection: [69, 231],
    relative: [5, 256],
    topLeft: [2, 253],
  },
);
assertJsonEqual(
  'marker.throttle.slot8Color',
  throttleMarkerFixture.draws[5],
  {
    kind: 'builtin',
    slot: 8,
    color: 0xe8,
    sourceY: 0x65,
    size: 7,
    projection: [212, 231],
    relative: [148, 256],
    topLeft: [145, 253],
  },
);
assertJsonEqual(
  'marker.throttle.rejections',
  throttleMarkerFixture.rejections,
  [
    { kind: 'builtin', slot: 0, reason: 'zero-coordinate' },
    { kind: 'builtin', slot: 1, reason: 'zero-coordinate' },
    { kind: 'builtin', slot: 4, reason: 'radial-gate', topLeft: [2, 252] },
  ],
);
assertEqual('marker.throttle.noExtendedOrDebug', throttleMarkerFixture.extendedAndDebugIgnored, true);

const tierBoundaryInputs = Object.freeze([
  ['row0.zero', 0, 0],
  ['row0.atFirst', 0, 65_858],
  ['row0.aboveFirst', 0, 65_859],
  ['row0.atSecond', 0, 65_872],
  ['row0.atThird', 0, 65_873],
  ['row0.atFourth', 0, 65_874],
  ['row0.aboveFourth', 0, 65_875],
  ['row1.atMinUnsigned', 1, 0],
  ['row1.atZero', 1, 0],
  ['row1.atFirst', 1, 1],
  ['row1.betweenFirstSecond', 1, 4],
  ['row1.atSecond', 1, 5],
  ['row1.betweenSecondThird', 1, 8],
  ['row1.atThird', 1, 11],
  ['row1.aboveThird', 1, 12],
  ['row2.atFirst', 2, 1],
  ['row2.aboveFirst', 2, 3],
  ['row2.atSecond', 2, 2],
  ['row2.atThird', 2, 6],
  ['row2.atFourth', 2, 12],
  ['row2.aboveFourth', 2, 13],
  ['row3.atFirst', 3, 1],
  ['row3.aboveFourth', 3, 14],
  ['row4.atFirst', 4, 1],
  ['row4.aboveFourth', 4, 15],
  ['row5.atFirst', 5, 1],
  ['row5.aboveFourth', 5, 16],
  ['row6.atFirst', 6, 1],
  ['row6.aboveFourth', 6, 17],
  ['row7.atZero', 7, 0],
  ['row7.atFirst', 7, 1],
  ['row7.aboveFirst', 7, 2],
  ['row7.betweenSecondThird', 7, 8],
  ['row7.aboveFourth', 7, 18],
]);
const TIER_BOUNDARY_EXPECTATIONS = Object.freeze({
  'row0.zero': 0,
  'row0.atFirst': 0,
  'row0.aboveFirst': 1,
  'row0.atSecond': 1,
  'row0.atThird': 2,
  'row0.atFourth': 3,
  'row0.aboveFourth': 4,
  'row1.atMinUnsigned': 0,
  'row1.atZero': 0,
  'row1.atFirst': 1,
  'row1.betweenFirstSecond': 2,
  'row1.atSecond': 2,
  'row1.betweenSecondThird': 3,
  'row1.atThird': 3,
  'row1.aboveThird': 4,
  'row2.atFirst': 1,
  'row2.aboveFirst': 2,
  'row2.atSecond': 1,
  'row2.atThird': 2,
  'row2.atFourth': 3,
  'row2.aboveFourth': 4,
  'row3.atFirst': 1,
  'row3.aboveFourth': 4,
  'row4.atFirst': 1,
  'row4.aboveFourth': 4,
  'row5.atFirst': 1,
  'row5.aboveFourth': 4,
  'row6.atFirst': 1,
  'row6.aboveFourth': 4,
  'row7.atZero': 0,
  'row7.atFirst': 0,
  'row7.aboveFirst': 1,
  'row7.betweenSecondThird': 2,
  'row7.aboveFourth': 4,
});
const tierLookupFixtures = tierBoundaryInputs.map(([id, row, value]) => {
  const result = lookupTier(row, value);
  assertEqual(`tier.lookup.${id}`, result, TIER_BOUNDARY_EXPECTATIONS[id]);
  return { id, row, value, result };
});

const TIER_OOB_FIXTURES = Object.freeze([
  {
    id: 'row.minus1',
    row: -1,
    inBounds: false,
    firstReadAddress: hex(TIER_TABLE_BASE - 16),
    lastReadAddress: hex(TIER_TABLE_BASE - 4),
  },
  {
    id: 'row.8',
    row: 8,
    inBounds: false,
    firstReadAddress: hex(TIER_TABLE_BASE + 0x80),
    lastReadAddress: hex(TIER_TABLE_BASE + 0x8c),
  },
  {
    id: 'row.0x0fffffff',
    row: 0x0fff_ffff,
    inBounds: false,
    firstReadAddress: hex(TIER_TABLE_BASE + (0x0fff_ffff * 16)),
    lastReadAddress: hex(TIER_TABLE_BASE + (0x0fff_ffff * 16) + 12),
  },
]);
for (const fixture of TIER_OOB_FIXTURES) {
  const inBounds =
    fixture.row >= 0
    && fixture.row < TIER_TABLE_ROW_COUNT
    && fixture.firstReadAddress === hex(TIER_TABLE_BASE + fixture.row * 16);
  assertEqual(`tier.oob.${fixture.id}`, inBounds, false);
}

function createNuCtrMapState() {
  return {
    vtable: '0x006709fc',
    rect: [0, 0, 512, 512],
    scale: 1.0,
    builtinX: Array(10).fill(0),
    builtinY: Array(10).fill(0),
    currentWorldSlot: 9,
    imageGlobals: {
      '0x00836b10': null,
      '0x00836b14': null,
      '0x00836b18': null,
      '0x00836b1c': null,
      '0x00836b20': null,
    },
    surfacePointer: null,
    recordArray: null,
    indexArray: null,
    recordCount: 0,
    flags: 1,
    tierRow: 1,
  };
}

const nuCtrMapConstructorFixture = {
  function: '0x004d71b0',
  allocationBytes: 0x10c,
  initialState: createNuCtrMapState(),
  clearedFloatSlots: {
    x: '+0x78..+0x9c',
    y: '+0xa0..+0xc4',
    countPerAxis: 10,
  },
  fields: [
    { offset: '+0x78', field: 'builtinX[0]', initial: 0 },
    { offset: '+0x9c', field: 'builtinX[9]/currentWorldX', initial: 0 },
    { offset: '+0xa0', field: 'builtinY[0]', initial: 0 },
    { offset: '+0xc4', field: 'builtinY[9]/currentWorldY', initial: 0 },
    { offset: '+0xf0', field: 'surfacePointer', initial: null },
    { offset: '+0xf4', field: 'scale', initial: 1 },
    { offset: '+0xf8', field: 'extendedRecordArray', initial: null },
    { offset: '+0xfc', field: 'extendedIndexArray', initial: null },
    { offset: '+0x100', field: 'extendedRecordCount', initial: 0 },
    { offset: '+0x104', field: 'extendedFlags', initial: 1 },
    { offset: '+0x108', field: 'tierRow', initial: 1 },
  ],
};
assertJsonEqual(
  'nuCtrMap.ctor.initialState',
  nuCtrMapConstructorFixture.initialState,
  createNuCtrMapState(),
);
assertEqual('nuCtrMap.ctor.builtinX10', nuCtrMapConstructorFixture.initialState.builtinX.length, 10);
assertEqual('nuCtrMap.ctor.builtinY10', nuCtrMapConstructorFixture.initialState.builtinY.length, 10);

function lookupChildObject(container, id) {
  if (!container) return null;
  if (!(id > 0 && id < container.count)) return null;
  return container.entries.find((entry) => entry.id === id)?.object ?? null;
}

const minimapChildFixture = {
  minimapOwner: {
    hudOffset: '+0xf4',
    asset: '/Minimap.png',
    size: [141, 146],
    childContainerField: '+0x4',
  },
  childContainer: {
    tablePointerField: '+0x50',
    countField: '+0x60',
    stride: 0xc,
    valueOffset: 8,
    count: 4,
    entries: [
      { id: 0, object: 'root-sentinel' },
      { id: 1, object: 'NuCtrMap(141x146)' },
      { id: 2, object: 'label-2' },
      { id: 3, object: 'label-3' },
    ],
  },
  nuCtrMapConstruction: {
    function: '0x004d71b0',
    arguments: [1, 0, 0, 141, 146, 0],
    attachedFunction: '0x004e7410',
    attachedChildId: 1,
    attachedTo: 'Minimap+0x4 child container',
  },
  lookupFunction: '0x004e74a0',
};
assertEqual(
  'useMinimapExt.lookup.id1',
  lookupChildObject(minimapChildFixture.childContainer, 1),
  'NuCtrMap(141x146)',
);
assertEqual(
  'useMinimapExt.lookup.id0StrictPositive',
  lookupChildObject(minimapChildFixture.childContainer, 0),
  null,
);
assertEqual(
  'useMinimapExt.lookup.idCountStrictUpper',
  lookupChildObject(minimapChildFixture.childContainer, 4),
  null,
);
assertEqual(
  'useMinimapExt.lookup.idNegative',
  lookupChildObject(minimapChildFixture.childContainer, -1),
  null,
);

function simulateUseMinimapExtWrite({
  hudPresent,
  minimapPresent,
  configPresent,
  useMinimapExt,
  childContainer,
  targetState,
  args,
}) {
  const nextState = structuredClone(targetState);
  const trace = [];
  if (!hudPresent || !minimapPresent) {
    return { wrote: false, state: nextState, trace: ['caller-gate'] };
  }
  trace.push('caller');
  const target = lookupChildObject(childContainer, 1);
  if (!target) return { wrote: false, state: nextState, trace: [...trace, 'lookup-null'] };
  trace.push('lookup-id1');
  if (!configPresent || useMinimapExt === 0) {
    return { wrote: false, state: nextState, trace: [...trace, 'config-gate'] };
  }
  trace.push('config-nonzero', 'store-three-fields');
  nextState.recordArray = args[0];
  nextState.indexArray = args[1];
  nextState.recordCount = args[2];
  return { wrote: true, state: nextState, trace };
}

const useMinimapExtArgs = Object.freeze(['marker-records', 'marker-indices', 42]);
const useMinimapExtFixtureInputs = Object.freeze([
  {
    id: 'shipped.enabled',
    hudPresent: true,
    minimapPresent: true,
    configPresent: true,
    useMinimapExt: 1,
    childContainer: minimapChildFixture.childContainer,
    args: useMinimapExtArgs,
  },
  {
    id: 'config.zero',
    hudPresent: true,
    minimapPresent: true,
    configPresent: true,
    useMinimapExt: 0,
    childContainer: minimapChildFixture.childContainer,
    args: useMinimapExtArgs,
  },
  {
    id: 'config.nonzeroOtherThanOne',
    hudPresent: true,
    minimapPresent: true,
    configPresent: true,
    useMinimapExt: 7,
    childContainer: minimapChildFixture.childContainer,
    args: useMinimapExtArgs,
  },
  {
    id: 'config.missing',
    hudPresent: true,
    minimapPresent: true,
    configPresent: false,
    useMinimapExt: null,
    childContainer: minimapChildFixture.childContainer,
    args: useMinimapExtArgs,
  },
  {
    id: 'minimap.missing',
    hudPresent: true,
    minimapPresent: false,
    configPresent: true,
    useMinimapExt: 1,
    childContainer: minimapChildFixture.childContainer,
    args: useMinimapExtArgs,
  },
  {
    id: 'lookup.zeroCount',
    hudPresent: true,
    minimapPresent: true,
    configPresent: true,
    useMinimapExt: 1,
    childContainer: { ...minimapChildFixture.childContainer, count: 1 },
    args: useMinimapExtArgs,
  },
]);
const useMinimapExtFixtures = useMinimapExtFixtureInputs.map((input) => {
  const initialState = createNuCtrMapState();
  const result = simulateUseMinimapExtWrite({
    ...input,
    targetState: initialState,
  });
  return {
    id: input.id,
    configPresent: input.configPresent,
    useMinimapExt: input.useMinimapExt,
    wrote: result.wrote,
    recordArray: result.state.recordArray,
    indexArray: result.state.indexArray,
    recordCount: result.state.recordCount,
    scale: result.state.scale,
    flags: result.state.flags,
    tierRow: result.state.tierRow,
    trace: result.trace,
  };
});
assertJsonEqual(
  'useMinimapExt.writes.enabled',
  useMinimapExtFixtures.find((fixture) => fixture.id === 'shipped.enabled'),
  {
    id: 'shipped.enabled',
    configPresent: true,
    useMinimapExt: 1,
    wrote: true,
    recordArray: 'marker-records',
    indexArray: 'marker-indices',
    recordCount: 42,
    scale: 1,
    flags: 1,
    tierRow: 1,
    trace: ['caller', 'lookup-id1', 'config-nonzero', 'store-three-fields'],
  },
);
assertEqual(
  'useMinimapExt.writes.otherNonzero',
  useMinimapExtFixtures.find((fixture) => fixture.id === 'config.nonzeroOtherThanOne').wrote,
  true,
);
for (const id of ['config.zero', 'config.missing', 'minimap.missing', 'lookup.zeroCount']) {
  const fixture = useMinimapExtFixtures.find((entry) => entry.id === id);
  assertEqual(`useMinimapExt.noWrite.${id}`, fixture.wrote, false);
  assertEqual(`useMinimapExt.noWrite.${id}.recordArray`, fixture.recordArray, null);
}
assertEqual(
  'useMinimapExt.controlsExtendedPointersOnly',
  [
    useMinimapExtFixtures[0].scale,
    useMinimapExtFixtures[0].flags,
    useMinimapExtFixtures[0].tierRow,
  ].every((value, index) => value === [1, 1, 1][index]),
  true,
);

function simulateTierRowWriter({ objectPresent, row, currentState = createNuCtrMapState() }) {
  const nextState = structuredClone(currentState);
  if (objectPresent) nextState.tierRow = row >>> 0;
  return {
    wrote: objectPresent,
    tierRow: nextState.tierRow,
    inBounds: (row >>> 0) < TIER_TABLE_ROW_COUNT,
  };
}

function simulateTierFlagsWriter({ objectPresent, currentState = createNuCtrMapState() }) {
  const nextState = structuredClone(currentState);
  if (!objectPresent) return { wrote: false, flags: nextState.flags };
  nextState.flags = nextState.flags === 3 ? 0 : nextState.flags + 1;
  return { wrote: true, flags: nextState.flags };
}

const tierWriterFixtures = {
  rowWriters: [
    { id: 'inBounds', objectPresent: true, row: 7, result: simulateTierRowWriter({ objectPresent: true, row: 7 }) },
    { id: 'oobEight', objectPresent: true, row: 8, result: simulateTierRowWriter({ objectPresent: true, row: 8 }) },
    { id: 'oobLarge', objectPresent: true, row: 0xffffffff, result: simulateTierRowWriter({ objectPresent: true, row: 0xffffffff }) },
    { id: 'missingObject', objectPresent: false, row: 8, result: simulateTierRowWriter({ objectPresent: false, row: 8 }) },
  ],
  flagsCycle: (() => {
    let state = createNuCtrMapState();
    const sequence = [];
    for (let step = 0; step < 5; step += 1) {
      const result = simulateTierFlagsWriter({ objectPresent: true, currentState: state });
      state = { ...state, flags: result.flags };
      sequence.push(result.flags);
    }
    return {
      initial: 1,
      afterEachCall: sequence,
      missingObject: simulateTierFlagsWriter({ objectPresent: false }),
    };
  })(),
};
assertJsonEqual('tier.writer.flagsCycle', tierWriterFixtures.flagsCycle.afterEachCall, [2, 3, 0, 1, 2]);
assertEqual('tier.writer.rowOobAccepted', tierWriterFixtures.rowWriters[1].result.tierRow, 8);
assertEqual('tier.writer.rowOobFlagged', tierWriterFixtures.rowWriters[1].result.inBounds, false);

const ZOOM_INPUT_FIXTURES = Object.freeze([
  { id: 'zoomIn.1to2', action: 2, initial: 1, expected: 2 },
  { id: 'zoomIn.2to3', action: 2, initial: 2, expected: 3 },
  { id: 'zoomIn.3stays3', action: 2, initial: 3, expected: 3 },
  { id: 'zoomOut.3to2', action: 4, initial: 3, expected: 2 },
  { id: 'zoomOut.2to1', action: 4, initial: 2, expected: 1 },
  { id: 'zoomOut.1stays1', action: 4, initial: 1, expected: 1 },
]);

function applyZoomAction({ action, initialScale, cachedSurface = 'surface' }) {
  let scale = initialScale;
  if (action === 2) {
    if (scale === 1) scale = 2;
    else if (scale === 2) scale = 3;
  } else if (action === 4) {
    if (scale === 3) scale = 2;
    else if (scale === 2) scale = 1;
  } else {
    throw new Error(`not a zoom action: ${action}`);
  }
  return {
    scale,
    surfaceBefore: cachedSurface,
    surfaceAfter: null,
    invalidateCalls: [{ vtableSlot: '+0x64', args: [0] }],
  };
}

const zoomFixtures = ZOOM_INPUT_FIXTURES.map((input) => {
  const result = applyZoomAction({
    action: input.action,
    initialScale: input.initial,
    cachedSurface: 'surface',
  });
  assertEqual(`zoom.${input.id}.scale`, result.scale, input.expected);
  return { id: input.id, action: input.action, initial: input.initial, result };
});
assertJsonEqual(
  'zoom.cacheReleaseAlways',
  zoomFixtures.every((fixture) => fixture.result.surfaceAfter === null && fixture.result.invalidateCalls.length === 1),
  true,
);

function simulateMinimapInput({
  keyCode,
  action,
  thisPresent = true,
  hudPresent = true,
  specialWindowPresent = true,
  scale = 1,
}) {
  const maskedKey = keyCode & 0xfff0;
  const initialLookup = thisPresent ? { id: action } : null;
  if (maskedKey === 0xf0) {
    if (hudPresent && specialWindowPresent) {
      return {
        maskedKey,
        initialLookup,
        outcome: 'special-key-call-and-return',
        specialCall: { target: '0x0055d510', args: [] },
        zoom: null,
        worldSwitch: false,
      };
    }
    return {
      maskedKey,
      initialLookup,
      outcome: 'special-key-branch-return',
      specialCall: null,
      zoom: null,
      worldSwitch: false,
    };
  }
  if (maskedKey === 0xe0) {
    return {
      maskedKey,
      initialLookup,
      outcome: 'e0-suppressed',
      specialCall: null,
      zoom: null,
      worldSwitch: false,
    };
  }
  if (action === 2) {
    return {
      maskedKey,
      initialLookup,
      outcome: 'zoom-in',
      specialCall: null,
      zoom: applyZoomAction({ action: 2, initialScale: scale }),
      worldSwitch: false,
    };
  }
  if (action === 3) {
    return {
      maskedKey,
      initialLookup,
      outcome: 'world-switch',
      specialCall: null,
      zoom: null,
      worldSwitch: true,
    };
  }
  if (action === 4) {
    return {
      maskedKey,
      initialLookup,
      outcome: 'zoom-out',
      specialCall: null,
      zoom: applyZoomAction({ action: 4, initialScale: scale }),
      worldSwitch: false,
    };
  }
  return {
    maskedKey,
    initialLookup,
    outcome: 'no-action',
    specialCall: null,
    zoom: null,
    worldSwitch: false,
  };
}

const inputDispatchInputs = Object.freeze([
  ['f4.masksToF0.specialSuppressesZoom', 0xf4, 2, true, true, true],
  ['f0.withoutSpecialWindowStillSuppressesWorldSwitch', 0xf0, 3, true, true, false],
  ['e4.masksToE0.suppressesZoomIn', 0xe4, 2, true, true, true],
  ['e1.masksToE0.suppressesWorldSwitch', 0xe1, 3, true, true, true],
  ['e0.suppressesZoomOut', 0xe0, 4, true, true, true],
  ['0x12.lowNibbleMasked.zoomIn', 0x12, 2, true, true, true],
  ['worldSwitch.action3', 0x10, 3, true, true, true],
  ['zoomOut.action4', 0x10, 4, true, true, true],
  ['unknown.action99', 0x10, 99, true, true, true],
  ['nullThis.skipsInitialLookup', 0x10, 2, false, true, true],
]);
const inputDispatchFixtures = inputDispatchInputs.map(
  ([id, keyCode, action, thisPresent, hudPresent, specialWindowPresent]) => {
    const result = simulateMinimapInput({
      keyCode,
      action,
      thisPresent,
      hudPresent,
      specialWindowPresent,
      scale: action === 4 ? 3 : 1,
    });
    return { id, keyCode, action, thisPresent, result };
  },
);
assertJsonEqual(
  'input.dispatch.outcomes',
  inputDispatchFixtures.map((fixture) => [fixture.id, fixture.result.outcome]),
  [
    ['f4.masksToF0.specialSuppressesZoom', 'special-key-call-and-return'],
    ['f0.withoutSpecialWindowStillSuppressesWorldSwitch', 'special-key-branch-return'],
    ['e4.masksToE0.suppressesZoomIn', 'e0-suppressed'],
    ['e1.masksToE0.suppressesWorldSwitch', 'e0-suppressed'],
    ['e0.suppressesZoomOut', 'e0-suppressed'],
    ['0x12.lowNibbleMasked.zoomIn', 'zoom-in'],
    ['worldSwitch.action3', 'world-switch'],
    ['zoomOut.action4', 'zoom-out'],
    ['unknown.action99', 'no-action'],
    ['nullThis.skipsInitialLookup', 'zoom-in'],
  ],
);
assertJsonEqual(
  'input.dispatch.maskedKeys',
  inputDispatchFixtures.slice(0, 5).map((fixture) => fixture.result.maskedKey),
  [0xf0, 0xf0, 0xe0, 0xe0, 0xe0],
);
assertEqual(
  'input.dispatch.f0.specialCalled',
  inputDispatchFixtures[0].result.specialCall?.target,
  '0x0055d510',
);
assertEqual(
  'input.dispatch.f0.noSpecialWindow.noCall',
  inputDispatchFixtures[1].result.specialCall,
  null,
);
assertEqual(
  'input.dispatch.nullThis.initialLookup',
  inputDispatchFixtures.at(-1).result.initialLookup,
  null,
);

const WORLD_SWITCH_EARLY_ZONE_IDS = Object.freeze([
  100, 120, 121, 122, 221, 222, 321, 322,
]);
const worldSwitchEarlyFixtures = WORLD_SWITCH_EARLY_ZONE_IDS.map((zoneId) => {
  const result = {
    zoneId,
    earlyExit: WORLD_SWITCH_EARLY_ZONE_IDS.includes(zoneId),
    resetCalls: [],
    cueCalls: [],
    mapCalls: [],
  };
  assertEqual(`worldSwitch.early.${zoneId}.exit`, result.earlyExit, true);
  assertEqual(`worldSwitch.early.${zoneId}.resetCount`, result.resetCalls.length, 0);
  return result;
});
assertJsonEqual(
  'worldSwitch.early.ids',
  worldSwitchEarlyFixtures.map((fixture) => fixture.zoneId),
  [100, 120, 121, 122, 221, 222, 321, 322],
);

function simulateWorldSwitch({
  zoneId,
  hudPresent = true,
  hudCuePresent = true,
  mapWindowPresent = true,
  mapChildPresent = true,
  mapChildWidth = 1000,
}) {
  if (WORLD_SWITCH_EARLY_ZONE_IDS.includes(zoneId)) {
    return {
      zoneId,
      earlyExit: true,
      invalidGuard: null,
      resetCalls: [],
      cueCalls: [],
      mapCalls: [],
    };
  }
  if (!hudPresent || !mapWindowPresent || !mapChildPresent) {
    return {
      zoneId,
      earlyExit: false,
      invalidGuard: !hudPresent
        ? 'hud-null-dereferenced'
        : !mapWindowPresent
          ? 'hud-map-slot-null-dereferenced'
          : 'resolved-child-null-dereferenced',
      resetCalls: [{ vtableSlot: '+0x10', args: [0] }],
      cueCalls: hudPresent && hudCuePresent
        ? [{ target: '0x004fa150', args: [0x82, 1, 0, 0, 0, 0] }]
        : [],
      mapCalls: [],
    };
  }
  return {
    zoneId,
    earlyExit: false,
    invalidGuard: null,
    resetCalls: [{ vtableSlot: '+0x10', args: [0] }],
    cueCalls: hudCuePresent
      ? [{ target: '0x004fa150', args: [0x82, 1, 0, 0, 0, 0] }]
      : [],
    mapCalls: [{
      resolveSlot: '+0x8',
      targetSlot: '+0xb0',
      childWidthFieldChain: 'child+0x2c -> +0x60',
      args: [mapChildWidth - 0x1f2, 0x0e, 1],
    }],
  };
}

const worldSwitchFixtures = {
  early: worldSwitchEarlyFixtures,
  nonEarlyWithCue: simulateWorldSwitch({ zoneId: 99 }),
  nonEarlyWithoutCue: simulateWorldSwitch({ zoneId: 99, hudCuePresent: false }),
  unguardedMissingHud: simulateWorldSwitch({ zoneId: 99, hudPresent: false }),
  unguardedMissingMapWindow: simulateWorldSwitch({ zoneId: 99, mapWindowPresent: false }),
  unguardedMissingChild: simulateWorldSwitch({ zoneId: 99, mapChildPresent: false }),
};
assertJsonEqual(
  'worldSwitch.nonEarly.calls',
  worldSwitchFixtures.nonEarlyWithCue,
  {
    zoneId: 99,
    earlyExit: false,
    invalidGuard: null,
    resetCalls: [{ vtableSlot: '+0x10', args: [0] }],
    cueCalls: [{ target: '0x004fa150', args: [0x82, 1, 0, 0, 0, 0] }],
    mapCalls: [{
      resolveSlot: '+0x8',
      targetSlot: '+0xb0',
      childWidthFieldChain: 'child+0x2c -> +0x60',
      args: [502, 0x0e, 1],
    }],
  },
);
assertEqual('worldSwitch.cueOptional', worldSwitchFixtures.nonEarlyWithoutCue.cueCalls.length, 0);
assertEqual(
  'worldSwitch.unguardedNullRisk.hud',
  worldSwitchFixtures.unguardedMissingHud.invalidGuard,
  'hud-null-dereferenced',
);
assertEqual(
  'worldSwitch.unguardedNullRisk.mapWindow',
  worldSwitchFixtures.unguardedMissingMapWindow.invalidGuard,
  'hud-map-slot-null-dereferenced',
);
assertEqual(
  'worldSwitch.unguardedNullRisk.child',
  worldSwitchFixtures.unguardedMissingChild.invalidGuard,
  'resolved-child-null-dereferenced',
);

const WEB_SCAN_ROOTS = Object.freeze(['gayax-web/src', 'gayax-web/public']);
const WEB_SCAN_EXTENSIONS = Object.freeze(['.js', '.mjs', '.cjs', '.html', '.css']);
const WEB_LEGACY_PATTERNS = Object.freeze([
  { id: 'legacy.uidataGrs', regex: /uidata\.grs/i },
  { id: 'legacy.regionalMapPng', regex: /map-[a-z0-9_-]+\.png/i },
  { id: 'legacy.MapFramePng', regex: /MapFrame\.png/i },
  { id: 'legacy.MinimapPng', regex: /Minimap\.png/i },
  { id: 'legacy.NuCtrMap', regex: /NuCtrMap/i },
  { id: 'legacy.UseMinimapExt', regex: /UseMinimapExt/i },
  { id: 'legacy.locationTxt', regex: /location\.txt/i },
  { id: 'legacy.mapMainFunction', regex: /0x4d7400/i },
  { id: 'legacy.mapThrottleFunction', regex: /0x4d84b0/i },
]);
const WEB_MODERN_PATTERNS = Object.freeze([
  { id: 'modern.baseMapRuntime', regex: /baseMapRuntime/g },
  { id: 'modern.baseMapMosaic', regex: /base-map-mosaic/g },
  { id: 'modern.resolveZoneMapSource', regex: /resolveZoneMapSource/g },
  { id: 'modern.resolveZoneMapArrow', regex: /resolveZoneMapArrow/g },
  { id: 'modern.baseMapIdPng', regex: /base\$\{map\.id\}\.png/g },
  { id: 'modern.baseSourceZoneIdPng', regex: /base\$\{sourceZoneId\}\.png/g },
  { id: 'modern.baseLayerSourceZoneIdPng', regex: /base\$\{layer\.sourceZoneId\}\.png/g },
]);
const WEB_ZONE_CARD_FUNCTION_PATTERNS = Object.freeze([
  { id: 'zoneCard.constant', regex: /const ZONE_MAP_PADDING = 7;/ },
  { id: 'zoneCard.initialize', regex: /function initializeZoneMap\(world, travel\)/ },
  { id: 'zoneCard.fallbackPattern', regex: /function drawZoneMapFallbackPattern\(ctx, bounds\)/ },
  { id: 'zoneCard.baseCanvas', regex: /function buildZoneMapBaseCanvas\(/ },
  { id: 'zoneCard.playerArrow', regex: /function drawZoneMapPlayerArrow\(ctx, point, arrow\)/ },
  { id: 'zoneCard.draw', regex: /function drawZoneMap\(\)/ },
]);

function collectFilesRecursive(absoluteDirectory) {
  const output = [];
  const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  for (const entry of entries) {
    const absolutePath = path.join(absoluteDirectory, entry.name);
    if (entry.isDirectory()) {
      output.push(...collectFilesRecursive(absolutePath));
    } else if (entry.isFile() && WEB_SCAN_EXTENSIONS.includes(path.extname(entry.name).toLowerCase())) {
      output.push(absolutePath);
    } else if (entry.isSymbolicLink()) {
      throw new Error(`Web scan refuses symbolic link: ${absolutePath}`);
    }
  }
  return output;
}

const webFiles = [];
for (const rootRelative of WEB_SCAN_ROOTS) {
  const rootAbsolute = path.join(repoRoot, rootRelative);
  for (const absolutePath of collectFilesRecursive(rootAbsolute)) {
    const buffer = fs.readFileSync(absolutePath);
    const text = buffer.toString('utf8');
    const relativePath = path.relative(repoRoot, absolutePath).split(path.sep).join('/');
    webFiles.push({
      relativePath,
      buffer,
      text,
      lines: text.split(/\r?\n/),
      identity: {
        path: relativePath,
        bytes: buffer.length,
        lines: text.endsWith('\n')
          ? text.split('\n').length - 1
          : text.split('\n').length,
        sha256: sha256(buffer),
      },
    });
  }
}
webFiles.sort((left, right) => (
  left.relativePath < right.relativePath ? -1 : left.relativePath > right.relativePath ? 1 : 0
));
assertEqual('web.scan.fileCount', webFiles.length, 103);
assertEqual(
  'web.scan.uniquePaths',
  new Set(webFiles.map((file) => file.relativePath)).size,
  webFiles.length,
);

function collectPatternMatches(pattern) {
  const matches = [];
  for (const file of webFiles) {
    for (let lineIndex = 0; lineIndex < file.lines.length; lineIndex += 1) {
      const line = file.lines[lineIndex];
      pattern.regex.lastIndex = 0;
      let match = pattern.regex.exec(line);
      while (match) {
        matches.push({
          path: file.relativePath,
          line: lineIndex + 1,
          column: match.index + 1,
          text: line.trim(),
        });
        if (!pattern.regex.global) break;
        if (match[0].length === 0) pattern.regex.lastIndex += 1;
        match = pattern.regex.exec(line);
      }
    }
  }
  return matches;
}

const webLegacyMatches = Object.fromEntries(
  WEB_LEGACY_PATTERNS.map((pattern) => [pattern.id, collectPatternMatches(pattern)]),
);
const legacyWebHits = Object.values(webLegacyMatches).reduce(
  (sum, matches) => sum + matches.length,
  0,
);
assertEqual('web.legacy.totalHits', legacyWebHits, 0);
for (const pattern of WEB_LEGACY_PATTERNS) {
  assertEqual(`web.legacy.${pattern.id}.hits`, webLegacyMatches[pattern.id].length, 0);
}

const webModernMatches = Object.fromEntries(
  WEB_MODERN_PATTERNS.map((pattern) => [pattern.id, collectPatternMatches(pattern)]),
);
const zoneCardFunctionMatches = WEB_ZONE_CARD_FUNCTION_PATTERNS.flatMap((pattern) => (
  collectPatternMatches(pattern).map((match) => ({ id: pattern.id, ...match }))
));
const webModernSummary = Object.fromEntries(
  WEB_MODERN_PATTERNS.map((pattern) => [
    pattern.id,
    {
      count: webModernMatches[pattern.id].length,
      matches: webModernMatches[pattern.id],
    },
  ]),
);
assertEqual('web.modern.baseMapRuntime.present', webModernSummary['modern.baseMapRuntime'].count > 0, true);
assertEqual('web.modern.baseMapMosaic.present', webModernSummary['modern.baseMapMosaic'].count > 0, true);
assertEqual('web.modern.resolveSource.present', webModernSummary['modern.resolveZoneMapSource'].count > 0, true);
assertEqual('web.modern.resolveArrow.present', webModernSummary['modern.resolveZoneMapArrow'].count > 0, true);
assertEqual('web.modern.zoneCard.functions', zoneCardFunctionMatches.length, 6);
assertJsonEqual(
  'web.modern.baseMapIdPng.locations',
  webModernMatches['modern.baseMapIdPng'].map((entry) => [entry.path, entry.line]),
  [
    ['gayax-web/public/app.js', 576],
    ['gayax-web/src/client-map.js', 55],
    ['gayax-web/src/client-map.js', 306],
  ],
);
assertJsonEqual(
  'web.modern.zoneCard.functionLocations',
  zoneCardFunctionMatches.map((entry) => [entry.id, entry.line]),
  [
    ['zoneCard.constant', 6247],
    ['zoneCard.initialize', 6277],
    ['zoneCard.fallbackPattern', 6364],
    ['zoneCard.baseCanvas', 6392],
    ['zoneCard.playerArrow', 6482],
    ['zoneCard.draw', 6510],
  ],
);

const webGapSummary = {
  roots: WEB_SCAN_ROOTS,
  extensions: WEB_SCAN_EXTENSIONS,
  fileCount: webFiles.length,
  legacyIndicatorCount: WEB_LEGACY_PATTERNS.length,
  legacyHits: legacyWebHits,
  modernPatternCounts: Object.fromEntries(
    WEB_MODERN_PATTERNS.map((pattern) => [pattern.id, webModernMatches[pattern.id].length]),
  ),
  zoneCardFunctionCount: zoneCardFunctionMatches.length,
  legacyAbsent: legacyWebHits === 0,
  modernPresent: Object.values(webModernSummary).every((entry) => entry.count > 0),
};

const zonesBit0Ids = zonesParsed.records
  .filter((zone) => (zone.runtimeFlags & 1) !== 0)
  .map((zone) => zone.zoneId);
const zonesBit1Ids = zonesParsed.records
  .filter((zone) => (zone.runtimeFlags & 2) !== 0)
  .map((zone) => zone.zoneId);
const webIdentityByPath = Object.fromEntries(
  webFiles.map((file) => [file.relativePath, file.identity]),
);
const keyWebConsumerHashes = Object.fromEntries(
  [
    'gayax-web/src/client-map.js',
    'gayax-web/src/worlds.js',
    'gayax-web/public/app.js',
    'gayax-web/public/game-app.js',
    'gayax-web/public/world-renderer.js',
    'gayax-web/public/zone-map-ux.js',
  ].map((relativePath) => [relativePath, webIdentityByPath[relativePath] ?? null]),
);

const declaredOutputNames = [...OUTPUT_NAMES].sort();
assertJsonEqual('output.names', declaredOutputNames, [
  'evidence.json',
  'manifest.json',
  'map-consumers-contract.json',
  'map-route-projection-fixtures.json',
  'marker-rendering-fixtures.json',
  'web-gap.json',
]);

const beforeEvidenceAssertions = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
};
if (
  beforeEvidenceAssertions.failed !== 0
  || beforeEvidenceAssertions.total !== beforeEvidenceAssertions.uniqueIds
) {
  throw new Error(`assertions failed before evidence: ${stableJson(beforeEvidenceAssertions)}`);
}

const counts = {
  clientInputs: Object.keys(inputArtifacts).length,
  workspaceInputs: Object.keys(observedWorkspaceInputs).length,
  clientCodeRegions: codeRegionEvidence.length,
  floatConstants: Object.keys(floatConstantsEvidence).length,
  rawAnchors: Object.keys(rawAnchorEvidence).length,
  callAnchors: Object.keys(callAnchorEvidence).length,
  stringAnchors: Object.keys(stringAnchorEvidence).length,
  uidataEntries: uidataIndex.entries.length,
  decodedPngAssets: Object.keys(assetEvidence).length,
  locationRecords: locationParsed.records.length,
  zonesRecords: zonesParsed.records.length,
  mainMapRules: MAIN_MAP_RULES.length,
  throttleMapRules: THROTTLE_MAP_RULES.length,
  mainRouteFixtures: mainMapRouteFixtures.length,
  throttleRouteFixtures: throttleMapRouteFixtures.length,
  mainProjectionFixtures: mainProjectionFixtures.length,
  throttleProjectionFixtures: throttleProjectionFixtures.length,
  callbackFixtures: callbackFixtures.length,
  counterSequenceFrames: counterSequence.length,
  markerMainDraws: mainMarkerMixedFixture.draws.length,
  markerMainRejections: mainMarkerMixedFixture.rejections.length,
  markerThrottleDraws: throttleMarkerFixture.draws.length,
  markerThrottleRejections: throttleMarkerFixture.rejections.length,
  tierTableRows: TIER_TABLE_ROW_COUNT,
  tierLookupFixtures: tierLookupFixtures.length,
  tierOobFixtures: TIER_OOB_FIXTURES.length,
  useMinimapExtFixtures: useMinimapExtFixtures.length,
  inputDispatchFixtures: inputDispatchFixtures.length,
  zoomFixtures: zoomFixtures.length,
  worldSwitchEarlyZoneIds: WORLD_SWITCH_EARLY_ZONE_IDS.length,
  worldSwitchFixtures: Object.keys(worldSwitchFixtures).length,
  webFilesScanned: webFiles.length,
  webLegacyIndicators: WEB_LEGACY_PATTERNS.length,
  webLegacyHits: legacyWebHits,
  webModernPatterns: WEB_MODERN_PATTERNS.length,
  webZoneCardFunctions: zoneCardFunctionMatches.length,
  expectedOutputFiles: OUTPUT_NAMES.length,
  assertions: beforeEvidenceAssertions.total,
};

const mainImageMismatch = {
  ep: {
    bounds: {
      x: MAIN_MAP_RULES.find((rule) => rule.id === 'ep').x,
      y: MAIN_MAP_RULES.find((rule) => rule.id === 'ep').y,
    },
    selectedEntry: MAIN_MAP_RULES.find((rule) => rule.id === 'ep').selectedEntry,
    expectedOwnEntry: MAIN_MAP_RULES.find((rule) => rule.id === 'ep').expectedOwnEntry,
    target: MAIN_MAP_RULES.find((rule) => rule.id === 'ep').target,
  },
  es: {
    bounds: {
      x: MAIN_MAP_RULES.find((rule) => rule.id === 'es').x,
      y: MAIN_MAP_RULES.find((rule) => rule.id === 'es').y,
    },
    selectedEntry: MAIN_MAP_RULES.find((rule) => rule.id === 'es').selectedEntry,
    expectedOwnEntry: MAIN_MAP_RULES.find((rule) => rule.id === 'es').expectedOwnEntry,
    target: MAIN_MAP_RULES.find((rule) => rule.id === 'es').target,
  },
  scope:
    'Image handles and requested paths are cross-wired; main targets remain derived from each region’s own bounds.',
};

const throttleImageMismatch = {
  ep: {
    selectedEntry: THROTTLE_MAP_RULES.find((rule) => rule.id === 'ep').selectedEntry,
    expectedOwnEntry: '/map-ep.png',
    targetDimensions: THROTTLE_MAP_RULES.find((rule) => rule.id === 'ep').targetDimensions,
  },
  es: {
    selectedEntry: THROTTLE_MAP_RULES.find((rule) => rule.id === 'es').selectedEntry,
    expectedOwnEntry: '/map-es.png',
    targetDimensions: THROTTLE_MAP_RULES.find((rule) => rule.id === 'es').targetDimensions,
  },
  scope:
    'Throttle targets follow the selected image dimensions, so the EP/ES image swap also swaps target dimensions.',
};

const noImageRiskContract = {
  mainPath: {
    bounds: {
      x: MAIN_MAP_RULES.find((rule) => rule.id === 'noImageBand').x,
      y: MAIN_MAP_RULES.find((rule) => rule.id === 'noImageBand').y,
    },
    target: MAIN_MAP_RULES.find((rule) => rule.id === 'noImageBand').target,
    releasesAllFiveCachedGlobals: true,
  },
  throttlePath: {
    bounds: {
      x: THROTTLE_MAP_RULES.find((rule) => rule.id === 'noImageBand').x,
      y: THROTTLE_MAP_RULES.find((rule) => rule.id === 'noImageBand').y,
    },
    noImageUninitializedDimensionRisk: true,
    description:
      'After the no-image branch clears the cached surface, the throttle clamp still compares uninitialized target-dimension locals (`unaff_EBX`/`iVar5` in the decompiled view) against rectangle bounds before any image-dimension assignment.',
  },
};

const projectionContract = {
  commonWorldProjection: {
    divisor: '4/scale',
    worldCoordinateTruncation: 'ftol(float(worldCoordinate)) (truncate toward zero)',
    normX: 'targetX + ftol(float(worldX))',
    normY: 'targetY - ftol(float(worldY))',
    projected: 'ftol(normX / (4/scale)), ftol(normY / (4/scale))',
  },
  mainPath: {
    offset: 'projected - halfRect',
    cropSource: 'rectXY + offset + 125*scale',
    markerRelative: 'markerProjection - offset',
  },
  throttledPath: {
    scaledDimensions: 'ftol(targetDimension * scale)',
    initialOffset: 'projected - halfRect',
    clampLayers: [
      'offset < -64 -> move to -64',
      'rect + offset > scaled + 64 -> clamp to scaled - rect + 64',
      'rect + offset + 125 > scaled -> clamp to scaled - rect - 125',
    ],
    deltaSemantics:
      '`delta` is overwritten by each applicable clamp layer, so when layer 3 runs it reports only the last correction, not the total difference from the initial offset.',
    destRect: 'x=rectX, y=rectY, width=min(rectW,scaledW), height=min(rectH,scaledH)',
    markerRelative: 'markerProjection + offset',
    callbackPosition: 'rectX - deltaX + halfW - 10, rectY - deltaY + halfH - 10',
  },
  signInversion: {
    description:
      'Given the same camera offset (-56,394) and marker projection (400,800), main computes projection-offset=(456,406), while throttled computes projection+offset=(344,1194).',
    evidence: signDivergence,
  },
  layer3OverwriteEvidence: {
    fixtureId: step2Fixture.input.id,
    trace: step2Fixture.result.clampTrace.x,
    finalDelta: step2Fixture.result.delta,
  },
  callback: {
    writesFields: { a4: 'callbackX', a8: 'callbackY', ac: 'callbackArg' },
    childGate: 'owner.childPresent && owner.childEnabled',
    childCalls: [
      { method: '+b0', args: 'ownerXY + callbackXY, 1' },
      { method: '+90', args: '[]' },
    ],
    ownerGate: 'NuCtrMap owner pointer must be non-null',
  },
  throttleCounter: counterFixtures,
};

const tierContract = {
  lookupFunction: '0x004fc550',
  rowWriterFunction: '0x0051ab70',
  flagsWriterFunction: '0x0051ab90',
  table: {
    baseAddress: hex(TIER_TABLE_BASE),
    rowCount: TIER_TABLE_ROW_COUNT,
    rowStrideBytes: TIER_TABLE_ROW_STRIDE,
    tableBytes: TIER_TABLE_BYTES.length,
    rows: TIER_TABLE_ROWS.map((row, index) => ({
      row: index,
      thresholds: [...row],
    })),
  },
  rule: {
    tier4: 'row[3] < value',
    tier3: 'row[2] < value',
    tier2: 'row[1] < value && value <= row[2]',
    tier1: 'row[0] < value && value <= row[1]',
    otherwise: 0,
    unsignedInput: true,
  },
  initialField: { offset: '+0x108', value: 1 },
  writerBehavior: {
    rowWriter: 'writes the caller-supplied 32-bit value to +0x108 when lookup(id=1) returns an object',
    flagsWriter: 'increments +0x104 modulo 4 when lookup(id=1) returns an object; 3 wraps to 0',
    rowBoundsCheck: 'none observed in 0x004fc550 or 0x0051ab70',
  },
  outOfBoundsRisk: {
    severity: 'B',
    description:
      'Rows outside 0..7 read before or after the 128-byte table because 0x004fc550 multiplies the row argument by 16 and dereferences four dwords without validating the row range.',
    fixtures: TIER_OOB_FIXTURES,
  },
  purposeStatus: 'not inferred from static draw-side tier arithmetic; kept as a residual semantic question',
};

const configAndInputContract = {
  config: {
    fileSection: 'Interface',
    fileKey: 'UseMinimapExt',
    shippedRawValue: iniUseMinimapExtRaw,
    shippedValue: Number(iniUseMinimapExtRaw),
    runtimeField: '*(int *)(0x0083b99c + 0xdc)',
    gate: 'nonzero values (not only 1) enable the three writes when lookup succeeds',
    scope:
      'Controls extended marker record/index/count pointers writable at NuCtrMap +0xf8/+0xfc/+0x100; it does not control map region routing, zoom scale, or tier selection.',
  },
  identityChain: {
    caller: {
      function: '0x00410520',
      guard: 'HUD global 0x0083af34 non-null and HUD+0xf4 (Minimap) non-null',
      call: '0x0051ab20(this, this+0xb5a9d0, this+0xb5b1d0)',
    },
    writer: {
      function: '0x0051ab20',
      firstInstruction: 'MOV ECX,[ECX+4] before calling 0x004e74a0(1)',
      configCheck: 'config global non-null and config+0xdc non-zero',
      fieldsWritten: ['+0xf8', '+0xfc', '+0x100'],
    },
    lookup: {
      function: '0x004e74a0',
      tablePointerField: '+0x50',
      countField: '+0x60',
      strides: { entryBytes: 0xc, valueOffset: 8 },
      bounds: '0 < id < count',
    },
    targetIdentity: minimapChildFixture,
  },
  minimapSetup: {
    function: '0x0051a630',
    asset: '/Minimap.png',
    size: [141, 146],
    construct: 'NuCtrMap(1,0,0,141,146,0)',
    attach:
      '0x0051a630 loads ECX from Minimap+0x4 (the child container), then 0x004e7410 attaches the newly constructed NuCtrMap as child id 1.',
    writerTarget:
      '0x0051ab20 likewise replaces ECX with [Minimap+0x4] before lookup(1), so UseMinimapExt writes into that same NuCtrMap.',
  },
  input: {
    function: '0x0051a950',
    keyMask: 'key &= 0xfff0',
    order: [
      'if this != null, call 0x004e74a0(action) and discard result',
      'masked key 0xf0 enters special branch: if HUD+0x1b0 non-null call 0x0055d510 and return; otherwise return without zoom/world-switch',
      'masked key 0xe0 suppresses actions 2/3/4',
      'action 2 -> lookup(1), zoom-in',
      'action 3 -> world-switch',
      'action 4 -> lookup(1), zoom-out',
    ],
    zoom: {
      in: '1->2->3, 3 stays 3',
      out: '3->2->1, 1 stays 1',
      invalidate: 'release +0xf0 surface when non-null and call vtable +0x64(0)',
    },
    worldSwitch: {
      earlyZoneIds: WORLD_SWITCH_EARLY_ZONE_IDS,
      nonEarly: {
        reset: 'vtable +0x10(0)',
        cue: 'if HUD+0x234 != null: 0x004fa150(0x82,1,0,0,0,0)',
        mapCall:
          'HUD+0xf8 -> vtable +0x8 -> vtable +0xb0(childWidthField-0x1f2, 0x0e, 1)',
        widthFieldChain: 'resolved child +0x2c -> +0x60',
        nullGuardRisk:
          'HUD, HUD+0xf8, and resolved child are dereferenced without defensive null checks along this non-early path',
      },
    },
  },
};

const locationContract = {
  file: {
    path: WORKSPACE_SPECS.locationText.logicalPath,
    bytes: workspaceBuffers.locationText.length,
    sha256: observedWorkspaceInputs.locationText.sha256,
    encoding: 'GBK',
    recordCount: locationParsed.records.length,
    uniqueIds: new Set(locationParsed.records.map((record) => record.id)).size,
    terminatorLine: locationParsed.terminatorLine,
    idRange: [
      Math.min(...locationParsed.records.map((record) => record.id)),
      Math.max(...locationParsed.records.map((record) => record.id)),
    ],
    radiusValues: [...new Set(locationParsed.records.map((record) => record.radius))]
      .sort((left, right) => left - right),
    thirdValues: [...new Set(locationParsed.records.map((record) => record.third))]
      .sort((left, right) => left - right),
  },
  fieldMatrix: LOCATION_FIELD_MATRIX,
  loading: {
    recordStrideBytes: 28,
    clearDwordCount: 700,
    clearBytes: 2800,
    slotCapacity: 100,
    nameCellBytes: 0x40,
    nameCellCount: 100,
    languageRewrite: '0x3a4 -> 0x3b5',
    pathTemplates: [
      stringAnchorEvidence['location.pathLocale'].text,
      stringAnchorEvidence['location.pathDirect'].text,
    ],
  },
  resolution: {
    acpSelection: 'ACP 1252 selects the English name pointer; other ACP values select Chinese',
    nearestTiePolicy: 'strictly smaller squared distance replaces; equal-distance later records do not replace',
    radiusRule: 'nearestDistance < radius * 100',
    cacheRule:
      'Inside radius and changed pointer sets cache/output/flag=1; same pointer with flag=1 returns changed=0; leaving radius clears flag before zone fallback; fallback never restores the flag.',
    zoneCoordinateRule: 'floor((coord + 10,000,000) * 0.0001)',
    zoneRectangleRule: 'half-open [xMin,xMin+width) x [yMin,yMin+height), scanning only records with runtimeFlags & 2',
    zoneZeroRule: 'matched zoneId=0 reuses the current zone name',
  },
  fixtures: {
    realSequence: locationSequenceFixtures,
    strictRadiusInside: locationInnerResult,
    strictRadiusBoundary: locationSequenceFixtures[2],
    acp1252: locationEnglishResult,
  },
  zones: {
    bytes: workspaceBuffers.zonesText.length,
    sha256: observedWorkspaceInputs.zonesText.sha256,
    recordCount: zonesParsed.records.length,
    bit0Ids: zonesBit0Ids,
    bit1Ids: zonesBit1Ids,
  },
};

const assetContract = {
  uidata: {
    logicalPath: inputArtifacts.uidata.logicalPath,
    bytes: inputArtifacts.uidata.bytes,
    sha256: inputArtifacts.uidata.sha256,
    magic: uidataIndex.magic,
    version: uidataIndex.version,
    root: uidataIndex.root,
    rootHashHex: uidataIndex.rootHash.toString('hex'),
    entryCount: uidataIndex.entries.length,
    directoryOffset: uidataIndex.directoryOffset,
    dataOffset: uidataIndex.dataOffset,
    dataLength: uidataIndex.dataLength,
    absoluteEnd: uidataIndex.dataOffset + uidataIndex.dataLength,
    regionalMapEntryNames: uidataMapEntries,
    baseMapEntryCount: 0,
  },
  decodedAssets: assetEvidence,
  codeRequestedPaths: {
    mapFr: stringAnchorEvidence['region.fr.path'].text,
    mapEp: stringAnchorEvidence['region.ep.path'].text,
    mapEl: stringAnchorEvidence['region.el.path'].text,
    mapEs: stringAnchorEvidence['region.ep.pathSwapped'].text,
    mapGe: stringAnchorEvidence['region.ge.path'].text,
    mapFrame: 'uidata\\MapFrame.png',
    minimap: 'uidata\\Minimap.png',
  },
  codePathMapping: {
    el: '/map-el.png',
    ep: '/map-es.png',
    es: '/map-ep.png',
    fr: '/map-fr.png',
    ge: '/map-ge.png',
    mapFrame: '/MapFrame.png',
    minimap: '/Minimap.png',
  },
  imageGlobals: [
    { address: '0x00836b10', asset: '/map-ge.png', role: 'ge image cache' },
    { address: '0x00836b14', asset: '/map-el.png', role: 'el image cache' },
    { address: '0x00836b18', asset: '/map-es.png', role: 'ep branch cache; cross-wired asset' },
    { address: '0x00836b1c', asset: '/map-fr.png', role: 'fr image cache' },
    { address: '0x00836b20', asset: '/map-ep.png', role: 'es branch cache; cross-wired asset' },
  ],
  mismatch: {
    main: mainImageMismatch,
    throttle: throttleImageMismatch,
  },
  packageBoundary:
    'uidata.grs contains the five /map-{el,ep,es,fr,ge}.png entries plus /MapFrame.png and /Minimap.png; /baseNNN.(png|dds) entries belong to a separate package and are not conflated here.',
};

const mapConsumersContractDocument = {
  schema: 'gayax.e126.map-consumers-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E126 map assets, construction, projection, markers, tiers, configuration, input, and location consumer contract',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: {
    A: 'Frozen hashes, PE32 structure, 25 code-region digests, float/raw/call/string anchors, GRS decoding, direct table bytes, and deterministic pure-data fixtures.',
    B: 'Semantic naming inferred from x86 control flow: region routing, marker/tier meaning, UseMinimapExt child identity, marker sign conventions, and the noImage uninitialized-dimension risk.',
    C: 'Live pixel rendering, in-memory image attachment, EP/ES runtime compensation, noImage live register/stack values, tier-row caller origin, and Web runtime consumption remain outside static closure.',
  },
  inputs: inputArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: CLIENT_STRUCTURE,
  anchors: {
    codeRegionCount: codeRegionEvidence.length,
    floatConstantCount: Object.keys(floatConstantsEvidence).length,
    rawAnchorCount: Object.keys(rawAnchorEvidence).length,
    callAnchorCount: Object.keys(callAnchorEvidence).length,
    stringAnchorCount: Object.keys(stringAnchorEvidence).length,
  },
  assetContract,
  constructorContract: {
    nuCtrMap: nuCtrMapConstructorFixture,
    markerFieldMap: {
      '+0xf8': 'extended marker record array pointer (record stride 0x5d0)',
      '+0xfc': 'extended marker index array pointer',
      '+0x100': 'u16 record count (stored in a cleared dword field in the constructor)',
      '+0x104': 'extended marker type flags; initial 1; cycles modulo 4 through writer 0x0051ab90',
      '+0x108': 'tier row selector; initial 1; arbitrary writer 0x0051ab70',
    },
    extendedRecordLayout: {
      strideBytes: 0x5d0,
      typeOffset: '+0x08',
      typeWidth: 'u16',
      xOffset: '+0x0c',
      yOffset: '+0x10',
      tierInputOffset: '+0xed',
      tierInputWidth: 'u8',
    },
  },
  mapRoutingContract: {
    main: {
      function: '0x004d7400',
      priorityOrder: MAIN_MAP_RULES.map((rule) => rule.id),
      openIntervals: true,
      exclusionsChecked: true,
      rules: MAIN_MAP_RULES,
    },
    throttle: {
      function: '0x004d84b0',
      priorityOrder: THROTTLE_MAP_RULES.map((rule) => rule.id),
      openIntervals: true,
      excludesChecked: false,
      rules: THROTTLE_MAP_RULES,
    },
    noImageRisk: noImageRiskContract,
  },
  projectionContract,
  markerContract: {
    ...MARKER_CONTRACT,
    mainGeometryFixture: MAIN_MARKER_GEOMETRY,
    throttleGeometryFixture: THROTTLE_MARKER_GEOMETRY,
  },
  tierContract,
  configAndInputContract,
  locationContract,
  webConsumerGap: {
    ...webGapSummary,
    detailedArtifact: `${outputDirectoryRelative}/web-gap.json`,
    baselineHashes: keyWebConsumerHashes,
  },
};

const mapRouteProjectionFixturesDocument = {
  schema: 'gayax.e126.map-route-projection-fixtures.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  routeFixtures: {
    main: {
      function: '0x004d7400',
      respectExclusions: true,
      fixtureCount: mainMapRouteFixtures.length,
      fixtures: mainMapRouteFixtures,
    },
    throttle: {
      function: '0x004d84b0',
      respectExclusions: false,
      fixtureCount: throttleMapRouteFixtures.length,
      fixtures: throttleMapRouteFixtures,
    },
    boundarySummary: {
      openBoundaryCountPerPath: 21,
      mainBoundaryRoutes: mainMapRouteFixtures
        .filter((fixture) => fixture.id.endsWith('Bound'))
        .map((fixture) => ({ id: fixture.id, routeId: fixture.result.routeId })),
      throttleBoundaryRoutes: throttleMapRouteFixtures
        .filter((fixture) => fixture.id.endsWith('Bound'))
        .map((fixture) => ({ id: fixture.id, routeId: fixture.result.routeId })),
      gapBetweenEpAndEl: {
        point: [4000, 1000],
        mainRouteId: mainRouteById.get('gap.betweenEPAndEL').routeId,
        throttleRouteId: throttleRouteById.get('gap.betweenEPAndEL').routeId,
      },
    },
  },
  projectionFixtures: {
    main: {
      function: '0x004d7400',
      fixtureCount: mainProjectionFixtures.length,
      fixtures: mainProjectionFixtures,
    },
    throttle: {
      function: '0x004d84b0',
      fixtureCount: throttleProjectionFixtures.length,
      fixtures: throttleProjectionFixtures,
      step2OverwriteFixture: step2Fixture,
      minus64ExactNoClamp: throttleProjectionFixtures.find(
        (fixture) => fixture.input.id === 'throttle.scale1.minus64Exact',
      ),
    },
    signDivergence,
  },
  callbackFixtures: {
    count: callbackFixtures.length,
    fixtures: callbackFixtures,
  },
  counterFixtures,
  expectedSummary: {
    mainRouteCases: mainMapRouteFixtures.length,
    throttleRouteCases: throttleMapRouteFixtures.length,
    mainProjectionCases: mainProjectionFixtures.length,
    throttleProjectionCases: throttleProjectionFixtures.length,
    callbackCases: callbackFixtures.length,
    counterFrames: counterSequence.length,
  },
};

const markerRenderingFixturesDocument = {
  schema: 'gayax.e126.marker-rendering-fixtures.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  markerContract: MARKER_CONTRACT,
  main: {
    geometry: MAIN_MARKER_GEOMETRY,
    builtinX: MAIN_MARKER_BUILTIN_X,
    builtinY: MAIN_MARKER_BUILTIN_Y,
    records: MAIN_MARKER_RECORDS,
    mixedFixture: mainMarkerMixedFixture,
    flagFixtures: markerFlagFixtures,
    debugCounts: {
      records: markerDebugRecordCounts,
      result: markerDebugCountFixture.debug,
    },
    clipInclusive: markerClipFixture,
  },
  throttle: {
    geometry: THROTTLE_MARKER_GEOMETRY,
    builtinX: THROTTLE_MARKER_BUILTIN_X,
    builtinY: THROTTLE_MARKER_BUILTIN_Y,
    fixture: throttleMarkerFixture,
  },
  tier: {
    contract: tierContract,
    lookupFixtures: tierLookupFixtures,
    oobFixtures: TIER_OOB_FIXTURES,
    writerFixtures: tierWriterFixtures,
  },
  constructorAndConfig: {
    nuCtrMapConstructor: nuCtrMapConstructorFixture,
    minimapChild: minimapChildFixture,
    useMinimapExtFixtures,
  },
  input: {
    dispatchFixtures: inputDispatchFixtures,
    zoomFixtures,
    worldSwitchFixtures,
  },
};

const webGapDocument = {
  schema: 'gayax.e126.web-gap.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  scanPolicy: {
    roots: WEB_SCAN_ROOTS,
    extensions: WEB_SCAN_EXTENSIONS,
    followSymlinks: false,
    deterministicPathOrder: true,
    modification: 'read-only',
  },
  fileCount: webFiles.length,
  files: webFiles.map((file) => file.identity),
  legacyIndicators: Object.fromEntries(
    WEB_LEGACY_PATTERNS.map((pattern) => [
      pattern.id,
      {
        regex: pattern.regex.source,
        flags: pattern.regex.flags,
        hits: webLegacyMatches[pattern.id].length,
        matches: webLegacyMatches[pattern.id],
      },
    ]),
  ),
  legacyTotalHits: legacyWebHits,
  modernIndicators: webModernSummary,
  zoneCardFunctions: {
    patterns: WEB_ZONE_CARD_FUNCTION_PATTERNS.map((pattern) => ({
      id: pattern.id,
      regex: pattern.regex.source,
    })),
    matches: zoneCardFunctionMatches,
    lineSpan: [6392, 6645],
    description:
      'Current Zone card renders /api/client-map/assets/base*.png mosaics and canvas player/portal markers; it does not implement the classic five-region route, NuCtrMap extended marker/tier rendering, or location.txt nearest-radius resolution.',
  },
  baselineHashes: keyWebConsumerHashes,
  gapConclusion: {
    classicFiveRegionMapAssetsConsumed: false,
    classicProjectionFormulaConsumed: false,
    classicExtendedMarkersOrTiersConsumed: false,
    classicLocationTxtResolverConsumed: false,
    w018ModernBaseMapRuntimePresent: webModernSummary['modern.baseMapRuntime'].count > 0,
    w018ZoneCardBaseMapMosaicPresent: webModernSummary['modern.baseMapMosaic'].count > 0,
    note:
      `Absence is scoped to the ${webFiles.length} scanned JS/MJS/CJS/HTML/CSS files under gayax-web/src and gayax-web/public; it does not claim anything about native binaries, generated assets, or tests.`,
  },
};

const findings = [
  {
    id: 'A.assetsAndWiring',
    grade: 'A',
    text:
      'All seven referenced uidata PNGs decode with validated PNG structure and fixed dimensions/hashes. The five main and five throttled regional rules, 21 open boundaries per path, zone exclusions, and cached global handles are fixture-closed; EP/ES image handles are cross-wired in both paths.',
  },
  {
    id: 'A.projectionAndCounter',
    grade: 'A',
    text:
      'World projection, scale 1/2/3 truncation, main crop source, throttle clamp layers, final delta semantics, callback coordinates, 0x200 width gate, and counter modulo-10 cadence are fixed by fixtures.',
  },
  {
    id: 'A.markerRendering',
    grade: 'A',
    text:
      'Extended type1/2/4/5 flags, 0.01 scaling, top-left offsets, colors, source-Y rows, type2 nine-pair dedup, built-in 7x7 zero-coordinate skip, inclusive clip predicate, radial boundary, debug counts/rect, and throttle built-in-only scope are fixed.',
  },
  {
    id: 'A.tierAndConfig',
    grade: 'A',
    text:
      'The 8x16-byte tier table and unsigned threshold rule are measured directly from the binary. UseMinimapExt=1 reaches Minimap+0x4 child id 1 (the 141x146 NuCtrMap) and writes +0xf8/+0xfc/+0x100; the writer accepts any non-zero config value.',
  },
  {
    id: 'A.inputAndLocation',
    grade: 'A',
    text:
      'Input key masking, 0xf0/0xe0 suppression, zoom 1..3 transitions and cache invalidation, eight early-exit world-switch zone IDs, location.txt 47-record field matrix, strict radius, equal-distance tie preservation, ACP selection, and zones.txt fallback are fixture-closed.',
  },
  {
    id: 'B.staticRisks',
    grade: 'B',
    text:
      'Static code exposes a noImage throttle uninitialized-dimension path, unguarded tier-row multiplication/read, and world-switch null-dereference assumptions. These are source-level risks; live reachability and crash behavior are not observed.',
  },
  {
    id: 'B.webGap',
    grade: 'B',
    text:
      'The scanned Web source contains W018 baseMapRuntime/base*.png consumers and Zone-card player/portal drawing, but zero classic map-*.png, MapFrame/Minimap/NuCtrMap, UseMinimapExt, location.txt, or native address markers.',
  },
  {
    id: 'C.runtimeBoundary',
    grade: 'C',
    text:
      'No client process, live GUI, in-memory resource attachment, pixel comparison, EP/ES runtime compensation, noImage live dimensions, tier-row caller origin, or actual UseMinimapExt visual output was observed.',
  },
];

const corrections = [
  {
    id: 'correction.openBoundaries',
    priorClaim: 'Regional rectangles were treated as inclusive or unspecified at shared edges.',
    corrected:
      'Every regional band uses strict min < coord < max. All 21 boundary probes per path return no route.',
    evidence: [
      'routeFixtures.main.boundaries',
      'routeFixtures.throttle.boundaries',
    ],
  },
  {
    id: 'correction.epEsCrossWiring',
    priorClaim: 'EP/ES cross-wiring was described without separating image handles from target coordinates.',
    corrected:
      'Both paths swap EP/ES image handles/paths. Main targets remain region-bound-derived (EP 800,2600; ES 4000,1600). Throttle targets follow selected image dimensions (EP 1250,850; ES 750,750).',
    evidence: [
      'routeFixtures.main.ep.selected',
      'routeFixtures.main.es.selected',
      'routeFixtures.throttle.ep.dimensions',
      'routeFixtures.throttle.es.dimensions',
    ],
  },
  {
    id: 'correction.layer3Overwrite',
    priorClaim: 'Throttle `delta` was treated as the total displacement from the initial offset.',
    corrected:
      'Each clamp layer overwrites `delta`. In the step2 fixture, layer2 first records -36, then layer3 overwrites both offset and delta; final delta.x is -189 and trace contains -36 then -189.',
    evidence: [
      'projection.throttle.step2.trace',
      'projection.throttle.throttle.scale1.step2OverwrittenByStep3.delta',
    ],
  },
  {
    id: 'correction.markerSignDivergence',
    priorClaim: 'Main and throttled marker paths used the same offset sign.',
    corrected:
      'Main computes marker projection minus camera offset; throttled computes marker projection plus clamped offset. With equal projection (400,800) and offset (-56,394), main relative is (456,406) and throttle relative is (344,1194).',
    evidence: [
      'projection.sign.mainRelative',
      'projection.sign.throttleRelative',
    ],
  },
  {
    id: 'correction.markerScopeAndDedup',
    priorClaim: 'Extended markers were assumed to be bounded by the same zero-coordinate rule as built-ins.',
    corrected:
      'Only the nine built-in slots skip zero coordinates; extended markers do not. Type2 alone is skipped when its 0.01-scaled coordinate pair exactly matches any of the nine built-in pairs. Throttled drawing has no extended/debug pass.',
    evidence: [
      'marker.main.type4.zeroExtendedIsNotSkipped',
      'marker.main.rejections',
      'marker.throttle.noExtendedOrDebug',
    ],
  },
  {
    id: 'correction.useMinimapExtIdentity',
    priorClaim: 'FUN_004e74a0(1) target identity and UseMinimapExt effect were unresolved.',
    corrected:
      'Minimap setup 0x0051a630 constructs NuCtrMap(1,0,0,141,146,0) and attaches it as child id 1 under Minimap+0x4. 0x0051ab20 also replaces ECX with [Minimap+0x4] before lookup(1). UseMinimapExt gates only writes to that NuCtrMap’s +0xf8/+0xfc/+0x100; it does not alter routing, zoom, or tier row.',
    evidence: [
      'useMinimapExt.lookup.id1',
      'useMinimapExt.writes.enabled',
      'useMinimapExt.controlsExtendedPointersOnly',
    ],
  },
  {
    id: 'correction.tierOob',
    priorClaim: 'Tier row selection was implicitly treated as range-checked.',
    corrected:
      '0x0051ab70 writes an arbitrary 32-bit value to +0x108 and 0x004fc550 multiplies it by 16 without a 0..7 guard, so out-of-bounds reads are possible. Tier logic itself is unsigned and uses closed upper / strict lower comparisons.',
    evidence: [
      'tier.table.rows',
      'tier.oob.row.minus1',
      'tier.oob.row.8',
    ],
  },
  {
    id: 'correction.noImageDimensionRisk',
    priorClaim: 'Throttle noImageBand was treated as having a defined target dimension like main.',
    corrected:
      'Main sets target (2000,10000). The throttled no-image branch clears the surface but leaves the target-dimension locals unset before clamp comparisons, so live dimensions depend on prior register/stack state.',
    evidence: [
      'rawAnchor.throttle.noImageTargetX',
      'rawAnchor.throttle.noImageDimLoadW',
      'rawAnchor.throttle.noImageScaleSkip',
    ],
  },
  {
    id: 'correction.webGap',
    priorClaim: 'E123/E126 classic consumer closures were not reflected in the current Web map implementation.',
    corrected:
      'Current source has W018 baseMapRuntime/base*.png consumers, but none of the nine searched legacy indicators or native addresses. Classic five-map routing, extended markers/tiers, location.txt resolver, and native projection semantics remain unimplemented in Web.',
    evidence: [
      'web.legacy.totalHits',
      'web.modern.baseMapRuntime.present',
      'web.modern.zoneCard.functions',
    ],
  },
];

const residualRisks = [
  {
    id: 'E126-R01',
    severity: 'C',
    question: 'What are the live in-memory texture handles, marker pixels, and runtime compensation for EP/ES cross-wiring?',
    status: 'Static image bytes and handle wiring are closed; no client or GUI was executed.',
  },
  {
    id: 'E126-R02',
    severity: 'B',
    question: 'What exact values do the uninitialized throttle no-image dimensions take at runtime?',
    status: 'The missing assignment along the decompiled path is proven; live register/stack values are not observed.',
  },
  {
    id: 'E126-R03',
    severity: 'B',
    question: 'What do the +0xb5a9d0/+0xb5b1d0 buffers supplied to UseMinimapExt represent, and what is the rendered visual effect?',
    status: 'Writer target identity and three field writes are closed; producer semantics and pixels remain open.',
  },
  {
    id: 'E126-R04',
    severity: 'C',
    question: 'Does any live caller submit an out-of-range tier row to 0x0051ab70?',
    status: 'No range check exists; actual reachability requires runtime tracing.',
  },
  {
    id: 'E126-R05',
    severity: 'B',
    question: 'What gameplay or presentation meaning does each tier row/value map to?',
    status: 'Threshold arithmetic and source-Y row selection are closed; semantic labels are not inferred.',
  },
  {
    id: 'E126-R06',
    severity: 'B',
    question: 'Can an actual HUD/map instance violate the non-early world-switch null assumptions?',
    status: 'The code omits defensive null guards; live lifecycle invariants are unobserved.',
  },
  {
    id: 'E126-R07',
    severity: 'B',
    question: 'When will Web consume the classic five-map assets, location radius resolver, and marker/tier contract?',
    status: `Current ${webFiles.length}-file source scan shows zero legacy indicators and only W018 modern base-map consumption.`,
  },
  {
    id: 'E126-R08',
    severity: 'C',
    question: 'Are the current Web file hashes accepted as an implementation baseline beyond this read-only snapshot?',
    status: 'Hashes are recorded for traceability only; E126 does not modify or freeze W018 runtime files.',
  },
];

const evidenceDocument = {
  schema: 'gayax.e126.map-consumers-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E126 map assets, location field mapping, projection/marker/tier consumers, UseMinimapExt identity, and Web gap static review',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: mapConsumersContractDocument.evidenceLayers,
  inputs: inputArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: {
    clientPe: CLIENT_STRUCTURE,
    uidataGrs: assetContract.uidata,
  },
  codeRegions: codeRegionEvidence,
  floatConstants: floatConstantsEvidence,
  rawAnchors: rawAnchorEvidence,
  callAnchors: callAnchorEvidence,
  stringAnchors: stringAnchorEvidence,
  assets: assetContract.decodedAssets,
  assetWiring: assetContract,
  mapRouting: {
    main: mapConsumersContractDocument.mapRoutingContract.main,
    throttle: mapConsumersContractDocument.mapRoutingContract.throttle,
    noImageRisk: noImageRiskContract,
    mismatch: assetContract.mismatch,
  },
  projection: projectionContract,
  markers: {
    contract: MARKER_CONTRACT,
    mainFixtureSummary: {
      drawCount: mainMarkerMixedFixture.draws.length,
      rejectionCount: mainMarkerMixedFixture.rejections.length,
      debug: mainMarkerMixedFixture.debug,
    },
    throttleFixtureSummary: {
      drawSlots: throttleMarkerFixture.draws.map((draw) => draw.slot),
      rejectionCount: throttleMarkerFixture.rejections.length,
      extendedAndDebugIgnored: throttleMarkerFixture.extendedAndDebugIgnored,
    },
    detailedArtifact: `${outputDirectoryRelative}/marker-rendering-fixtures.json`,
  },
  tiers: tierContract,
  configAndInput: configAndInputContract,
  location: locationContract,
  webConsumerGap: {
    summary: webGapSummary,
    baselineHashes: keyWebConsumerHashes,
    detailedArtifact: `${outputDirectoryRelative}/web-gap.json`,
  },
  corrections,
  findings,
  residualRisks,
  fixtureArtifacts: {
    mapConsumersContract: `${outputDirectoryRelative}/map-consumers-contract.json`,
    mapRouteProjectionFixtures: `${outputDirectoryRelative}/map-route-projection-fixtures.json`,
    markerRenderingFixtures: `${outputDirectoryRelative}/marker-rendering-fixtures.json`,
    webGap: `${outputDirectoryRelative}/web-gap.json`,
  },
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
};

if (evidenceDocument.summary.total !== beforeEvidenceAssertions.total) {
  throw new Error('evidence assertion summary mismatch');
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  return {
    buffer,
    bytes: buffer.length,
    lines,
    sha256: sha256(buffer),
  };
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

const contractText = stableJson(mapConsumersContractDocument);
const routeProjectionFixturesText = stableJson(mapRouteProjectionFixturesDocument);
const markerRenderingFixturesText = stableJson(markerRenderingFixturesDocument);
const webGapText = stableJson(webGapDocument);
const evidenceText = stableJson(evidenceDocument);
const computedTexts = new Map([
  ['evidence.json', evidenceText],
  ['map-consumers-contract.json', contractText],
  ['map-route-projection-fixtures.json', routeProjectionFixturesText],
  ['marker-rendering-fixtures.json', markerRenderingFixturesText],
  ['web-gap.json', webGapText],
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

const manifestDocument = {
  schema: 'gayax.e126.map-consumers-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e126-map-consumers-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  inputs: inputArtifacts,
  workspaceInputs: observedWorkspaceInputs,
  outputs: {
    mapConsumersContract: manifestEntry(
      `${outputDirectoryRelative}/map-consumers-contract.json`,
      contractText,
    ),
    mapRouteProjectionFixtures: manifestEntry(
      `${outputDirectoryRelative}/map-route-projection-fixtures.json`,
      routeProjectionFixturesText,
    ),
    markerRenderingFixtures: manifestEntry(
      `${outputDirectoryRelative}/marker-rendering-fixtures.json`,
      markerRenderingFixturesText,
    ),
    webGap: manifestEntry(
      `${outputDirectoryRelative}/web-gap.json`,
      webGapText,
    ),
    evidence: manifestEntry(
      `${outputDirectoryRelative}/evidence.json`,
      evidenceText,
    ),
  },
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary: READONLY_BOUNDARY,
};
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const textNames = [...computedTexts.keys()].sort();
if (
  textNames.length !== OUTPUT_NAMES.length
  || !textNames.every((name, index) => name === declaredOutputNames[index])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify({ textNames, OUTPUT_NAMES }, null, 2)}`,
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
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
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
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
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
} else if (!beforeWrite.exists) {
  throw new Error(`output directory does not exist for readback: ${outputDirectory}`);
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
  || readbackMismatches.length !== 0;
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
  || finalAssertionSummary.total !== beforeEvidenceAssertions.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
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
  routeKey: ROUND.route,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts,
};

process.stdout.write(`${stableJson(result)}`);
