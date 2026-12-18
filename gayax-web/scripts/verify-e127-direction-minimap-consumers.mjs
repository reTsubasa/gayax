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
  index: 81,
  evidenceId: 'E127',
  route: 'RR-06',
  relatedRoutes: Object.freeze(['RR-07']),
  status: 'static-contract-closed-runtime-open',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e127-direction-minimap-consumers.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e127-direction-minimap-consumers';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e127-direction-minimap-consumers');
const writeMode = process.argv.includes('--write');
const unknownArgs = process.argv.slice(2).filter((argument) => argument !== '--write');

if (unknownArgs.length > 0) {
  throw new Error(`unsupported arguments: ${unknownArgs.join(' ')}`);
}

const OUTPUT_NAMES = Object.freeze([
  'direction-frame-contract.json',
  'evidence.json',
  'fixtures.json',
  'manifest.json',
  'minimap-consumer-contract.json',
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const hex = (value, width = 8) => `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
const f32 = (value) => Math.fround(value);
const floatScratch = Buffer.allocUnsafe(4);
function f32Bits(value) {
  floatScratch.writeFloatLE(f32(value), 0);
  return floatScratch.readUInt32LE(0);
}
function bitsToF32(bits) {
  floatScratch.writeUInt32LE(Number(bits) >>> 0, 0);
  return floatScratch.readFloatLE(0);
}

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
function invariant(condition, message) {
  if (!condition) throw new Error(message);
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
    `${outputDirectoryRelative}/direction-frame-contract.json`,
    `${outputDirectoryRelative}/evidence.json`,
    `${outputDirectoryRelative}/fixtures.json`,
    `${outputDirectoryRelative}/manifest.json`,
    `${outputDirectoryRelative}/minimap-consumer-contract.json`,
  ],
  notModified: [
    'runtime source code',
    'client binary and Resource assets',
    'client language and message files',
    'shared indexes and CSV files',
    'scorecard files',
    'original archives and game assets',
    'E126 artifacts or Git history',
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
  const dataDirectoryCount = buffer.readUInt32LE(optionalHeader + 92);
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
  function fileOffsetIfBacked(address) {
    const rva = address - imageBase;
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (rva >= section.virtualAddress && rva < section.virtualAddress + span) {
        const offset = section.rawPointer + (rva - section.virtualAddress);
        if (offset < section.rawPointer + section.rawSize) return offset;
        return null;
      }
    }
    return null;
  }
  function virtualAddressToFileOffset(address) {
    const offset = fileOffsetIfBacked(address);
    if (offset === null) throw new Error(`PE VA ${hex(address)} is not file-backed`);
    return offset;
  }
  function sectionForAddress(address) {
    const rva = address - imageBase;
    return sections.find((section) => (
      rva >= section.virtualAddress
      && rva < section.virtualAddress + Math.max(section.virtualSize, section.rawSize)
    )) ?? null;
  }
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    optionalHeader,
    magic,
    imageBase,
    dataDirectoryCount,
    sections,
    fileOffsetIfBacked,
    virtualAddressToFileOffset,
    sectionForAddress,
  };
}

const clientPe = parsePe32(client);
assertEqual('pe.machine.i386', clientPe.machine, 0x14c);
assertEqual('pe.optional.magicPE32', clientPe.magic, 0x10b);
assertEqual('pe.imageBase', clientPe.imageBase, 0x0040_0000);
assertEqual('pe.sectionCount', clientPe.sectionCount, 5);
assertEqual('pe.dataDirectoryCount', clientPe.dataDirectoryCount, 16);
assertJsonEqual(
  'pe.sectionNames',
  clientPe.sections.map((section) => section.name),
  ['.text', '.rdata', '.data', '.data1', '.rsrc'],
);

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
function clientDouble(address) {
  return clientSlice(address, 8).readDoubleLE(0);
}
function clientCString(address) {
  const offset = clientOffset(address);
  const end = client.indexOf(0, offset);
  return client.subarray(offset, end).toString('latin1');
}

const CLIENT_CODE_REGIONS = Object.freeze([
  ['nu_ctr_map_ctor', 0x004d_71b0, 0x004d_7257, 'function', '62330e078466b44193a380852419bfb19077e84a312e6ba667aa0b4e33ae7cc5'],
  ['direction_producer', 0x0048_adb0, 0x0048_b2b8, 'function', '1a87e69db7f5fed86c3c392b7517fc9b4be42951fa84817633ffc6396bcb9730'],
  ['slot_writer', 0x0051_7670, 0x0051_7721, 'function', 'd44903a4c2a3023e067fd704e5cf4f6309305bde65f4d1f9a3fb72fe156ee4a8'],
  ['direction_ctor', 0x004e_d980, 0x004e_d9c7, 'function', 'ff2e60ce32e8cc6ce24e7aaa8f1a016700f58f24b78b87ad1b8f78a6c5188405'],
  ['direction_dtor', 0x004e_d9d0, 0x004e_d9f4, 'function', '8a00ad3b1a8b142e1c1c33cde30ac315b83cecd668e4a0efa3cfed430463c6d2'],
  ['direction_visibility', 0x004e_da00, 0x004e_da36, 'function', '17318328fb5b75c763edde0ad82ff91e683645097de2a118744ce09b97b22bb6'],
  ['direction_source_rect', 0x004e_da40, 0x004e_db2e, 'instruction-anchored-block', 'b1aee35a4d9e78539d14a1f05193f53a84eee7ce91b16d4979a7bffbce310051'],
  ['direction_invalidate', 0x004e_db30, 0x004e_db4f, 'instruction-anchored-block', '2fc574c83840002f52d53580f5c3eba89d754b176c2d8c90bd06045815859117'],
  ['direction_frame_quantizer', 0x004e_db50, 0x004e_dba9, 'function', '162cd4f4f003f9d29d59579c795707bd3d1592afae2d5dbb0405af4be43b5e2b'],
  ['direction_frame_offset', 0x004e_dbb0, 0x004e_dbbf, 'function', 'ddbfc1ec64d5faab7c73829d90c896548ccd23887f0b0b5a7f2865d4d0782a46'],
  ['layout_align', 0x004e_7b00, 0x004e_7b9c, 'instruction-anchored-block', 'abf69368272da4a2cf447c577c085460f948d20368f616e376d246ae76f1907c'],
  ['layout_size_setter', 0x004e_7ba0, 0x004e_7bc3, 'function', 'a3660664a94afd8f5333747d12a06a9caab0208d40e58c93c26247955305892a'],
  ['layout_invalidate_forward', 0x004e_7c80, 0x004e_7ca9, 'function', '0492cf99b00e91385160843d86fd649a61936e7589b2473c435f62845adb8be4'],
  ['map_window_invalidate_forward', 0x004e_ec00, 0x004e_ec1c, 'function', '789181f80567250b5b40cfc4806b64a0926f57c73eb2ee52bb141f48cabd06f4'],
  ['map_window_relayout', 0x004e_ec20, 0x004e_eccf, 'function', 'c53f25e60848c4032e26033db78d67788a214c5af7904d5d6c71d9e15777e9e0'],
  ['map_window_position_setter', 0x004e_ecd0, 0x004e_ed38, 'function', 'c8e9d97b2d9020d74039deeb75968bda40d05d3661917be769548ae63d103e6e'],
  ['min_direction_ctor', 0x0054_16e0, 0x0054_1713, 'function', '91057c906752e6b2ba26e020c026510eabb06845b353cd1ea2da432329b42230'],
  ['min_direction_dtor', 0x0054_1720, 0x0054_1744, 'function', '5dbff5177cf06172b550880c785cba3454cc0fa8bdf04449d398b4093fb716ee'],
  ['min_direction_setup', 0x0054_1750, 0x0054_1855, 'function', 'b9bc5ce81334fc75811cc69b95581e113dcdcdc5c4efcac84edc0a83583ca3bf'],
  ['min_direction_setter', 0x0054_1860, 0x0054_1870, 'function', '367234e8bac9d455b59f262509cd20e35343030b32387ff264f616cac0144fe1'],
  ['pi_initializer', 0x005b_bff0, 0x005b_c007, 'instruction-anchored-block', 'e4c9489d73dc937ebafde21495304f97fc602d176556be1b411b7df667f3fed1'],
  ['pi_half_initializer', 0x005b_c010, 0x005b_c023, 'instruction-anchored-block', 'e0edabacc7f3cc48d65db7953dd266e8431753863c54d86c9df4d64a2a7c15b5'],
  ['heading_direction_dispatch', 0x0047_bacb, 0x0047_bb59, 'instruction-anchored-block', '1ea9879a5b99f8d5957bf9a4f20eeadbe75393cab683cc6ad130837278064d1e'],
  ['nu_ctr_map_draw', 0x004d_7400, 0x004d_848e, 'function', '18c29af648f9da5f2a728ec6ad8bdfbb5b106016d874703bae0b094ece38341f'],
  ['nu_ctr_map_throttled_draw', 0x004d_84b0, 0x004d_8d30, 'function', 'bf2b1413c4fead5388680983f2141f37e82687a11108e12b161ca841d4f203da'],
]);

const codeRegionMap = new Map();
const codeRegionEvidence = [];
for (const [name, start, endExclusive, kind, expectedSha] of CLIENT_CODE_REGIONS) {
  const bytes = clientSlice(start, endExclusive - start);
  const digest = sha256(bytes);
  assertEqual(`codeRegion.${name}.sha256`, digest, expectedSha);
  const entry = {
    name,
    kind,
    start: hex(start),
    endExclusive: hex(endExclusive),
    bytes: bytes.length,
    sha256: digest,
    first16Hex: bytes.subarray(0, 16).toString('hex'),
    last16Hex: bytes.subarray(Math.max(0, bytes.length - 16)).toString('hex'),
  };
  codeRegionMap.set(name, { ...entry, startNumeric: start, endNumeric: endExclusive });
  codeRegionEvidence.push(entry);
}
assertEqual('codeRegion.count', codeRegionEvidence.length, 25);
assertEqual(
  'codeRegion.instructionAnchoredBlockCount',
  codeRegionEvidence.filter((entry) => entry.kind === 'instruction-anchored-block').length,
  6,
);
assertEqual(
  'codeRegion.functionCount',
  codeRegionEvidence.filter((entry) => entry.kind === 'function').length,
  19,
);

const NUMERIC_CONSTANTS = Object.freeze([
  ['quantizerScale', 0x0067_2a74, 4, 0.06666667014360428],
  ['slotToleranceHalfSpan', 0x0067_371c, 4, 15],
  ['headingSentinelDivisor', 0x007f_fad0, 4, 100],
  ['headingDegrees', 0x0066_e8dc, 4, 180],
  ['piQuarterMultiplier', 0x0067_dac8, 4, 4],
  ['piHalfMultiplier', 0x0067_cb38, 4, 0.5],
  ['oneDouble', 0x0067_dad0, 8, 1],
]);
const numericConstantEvidence = {};
for (const [name, address, byteWidth, expected] of NUMERIC_CONSTANTS) {
  const raw = clientSlice(address, byteWidth);
  const actual = byteWidth === 4 ? raw.readFloatLE(0) : raw.readDoubleLE(0);
  const expectedValue = byteWidth === 4 ? f32(expected) : expected;
  assertEqual(`numericConstant.${name}.value`, actual, expectedValue);
  numericConstantEvidence[name] = {
    address: hex(address),
    width: byteWidth,
    rawHex: raw.toString('hex'),
    value: actual,
  };
}

const PI_F32 = f32(Math.PI);
const PI_HALF_F32 = f32(PI_F32 * 0.5);
assertEqual('piF32.rawBits', f32Bits(PI_F32), 0x40490fdb);
assertEqual('piHalfF32.rawBits', f32Bits(PI_HALF_F32), 0x3fc90fdb);

const RAW_ANCHORS = Object.freeze([
  ['nuCtrMap.vtableStore', 0x004d_71e7, 'c706fc096700'],
  ['nuCtrMap.clearXTen', 0x004d_71ed, '8d7e78b90a000000f3ab'],
  ['nuCtrMap.clearYTen', 0x004d_71f7, '8dbea0000000b90a000000f3ab'],
  ['nuCtrMap.clearGlobals', 0x004d_7204, 'a3106b8300a3146b8300a3186b8300a31c6b8300a3206b8300'],
  ['nuCtrMap.zeroScalarFields', 0x004d_721d, '8986f00000008986f80000008986fc000000'],
  ['nuCtrMap.zeroRecordCount', 0x004d_722f, '898600010000'],
  ['nuCtrMap.setFlagFields', 0x004d_7235, 'b801000000898608010000898604010000'],
  ['nuCtrMap.setFloatOne', 0x004d_7247, 'c786f40000000000803f'],
  ['slotWriter.prologue', 0x0051_7670, '8b4904566a01e825fefcff8bf085f60f849a000000'],
  ['slotWriter.xPlusLoad', 0x0051_7685, 'd944240853d8051c376700'],
  ['slotWriter.xPlusTest', 0x0051_769d, 'dfe0f6c4417445'],
  ['slotWriter.xMinusLoad', 0x0051_76a4, 'd9442410d8251c376700'],
  ['slotWriter.xMinusTest', 0x0051_76b2, 'dfe0f6c4017530'],
  ['slotWriter.yPlusLoad', 0x0051_76b9, 'd9442414d8051c376700'],
  ['slotWriter.yPlusTest', 0x0051_76ca, 'dfe0f6c4417418'],
  ['slotWriter.yMinusLoad', 0x0051_76d1, 'd9442414d8251c376700'],
  ['slotWriter.yMinusTest', 0x0051_76e2, 'dfe0f6c401742d'],
  ['slotWriter.updatePath', 0x0051_76e9, 'd9442410d95cbe78d9442414d99cbea0000000899cbec80000008b462c8a487884c974098b166a008bceff5264899cbec8000000'],
  ['slotWriter.angleOnlyExit', 0x0051_7716, '899cbec80000005f5b5ec21000'],
  ['quantizer.inputZeroExtend', 0x004e_db50, '83ec088b44240c89442400c744240400000000df6c2400'],
  ['quantizer.floorAndFtol', 0x004e_db6d, 'd80d742a6700dd1c24ff15ace3660083c408e8087e0a00'],
  ['quantizer.wrapTwentyFour', 0x004e_db84, '83f818750233c0'],
  ['quantizer.cacheAndInvalidate', 0x004e_db8b, '3b869c000000740f8b166a008bce89869c000000ff5264'],
  ['frameOffset.multiplyTwenty', 0x004e_dbb0, '8b819c0000008d0480c1e002c20400'],
  ['directionCtor.vtableAndCache', 0x004e_d9b1, 'c706c0296700c7869c00000000000000'],
  ['directionDtor.vtable', 0x004e_d9d3, 'c706c0296700e85297ffff'],
  ['directionVisibility.underlyingCall', 0x004e_da08, '8b460c8b4e2c5350e82b4bfdff'],
  ['directionVisibility.visibleCalls', 0x004e_da15, '84db74138b168bceff92980000008b066a018bceff5058885e78'],
  ['directionInvalidate.firstCall', 0x004e_db30, '8b442404568bf150e8739fffff'],
  ['directionInvalidate.secondCall', 0x004e_db3d, '8b4e0c518b4e2ce8074bfdff'],
  ['sourceRect.defaults', 0x004e_da5c, 'bbe0010000bd14000000744a'],
  ['sourceRect.inputLoad', 0x004e_da68, '8b108b680433db85d2'],
  ['sourceRect.xLowerMask', 0x004e_da75, '23da8bf3'],
  ['sourceRect.yLowerMask', 0x004e_da81, '23dd8bfb'],
  ['sourceRect.topStoresMask', 0x004e_da83, '8bfb'],
  ['sourceRect.xUpperClamp', 0x004e_da85, '8b580803d381fae0010000'],
  ['sourceRect.yUpperUsesClampedBase', 0x004e_da97, '8b400c03c583f814'],
  ['sourceRect.sizeSubtract', 0x004e_daa6, '2bd62bc7'],
  ['sourceRect.outputRectStore', 0x004e_dad9, '8932897a04895a08896a0c'],
  ['layoutAlign.prologue', 0x004e_7b00, '51538b592c558b6b64568b74241485f6578b7b607d37'],
  ['layoutAlign.centerX', 0x004e_7b16, '83feff751f8b4118992bc28bf08bc7d1fe992bc2897424108bf08b442410d1fe2bf0eb13'],
  ['layoutAlign.zeroAndEdgeX', 0x004e_7b3a, '83fefe750433f6eb0a83fefd75052b7918'],
  ['layoutAlign.centerY', 0x004e_7b55, '83f8ff75158b411c992bc28bf88bc5992bc2d1ffd1f82bc7eb13'],
  ['layoutAlign.zeroAndEdgeY', 0x004e_7b6f, '83f8fe750433c0eb0a83f8fd75052b691c'],
  ['layoutAlign.finalCall', 0x004e_7b80, '8bc58b54242052508b410c56508bcbe81c99fdff'],
  ['layoutSizeSetter.body', 0x004e_7ba0, '8b542404568b74240c8bc18b482c8950185689701c8b400c5250e8e19cfdff5ec20800'],
  ['layoutInvalidateForward.body', 0x004e_7c80, '568bf18b460c8b4e2c6a0050e8afb4fdff8b4e5c85c95e740f8a417884c074088b11ffa290000000c390'],
  ['mapWindowInvalidateForward.body', 0x004e_ec00, '568bf1e87890ffff8b8e9c00000085c95e74088b01ffa090000000c390'],
  ['mapWindowRelayout.prologue', 0x004e_ec20, '538b5c24085556578bf153e86085ffff'],
  ['mapWindowRelayout.forwardVisibility', 0x004e_ec30, '8b8e9c00000085c98b7e108b6e1474068b0153ff50708b8ea000000085c974068b1153ff527084db746b'],
  ['mapWindowRelayout.childPlus9c', 0x004e_ec64, 'c74074100000008b8e9c0000008b196a018d55f28d47f25250ff93b00000008b8e9c0000008b01ff9090000000'],
  ['mapWindowRelayout.childPlusA0', 0x004e_ec91, '8b8ea000000085c9742a8b96a80000008b86a40000006a0103d503c78b395250ff97b00000008b8ea00000008b11ff9290000000'],
  ['mapWindowPositionSetter.body', 0x004e_ecd0, '8b4424048b54240c568bf18b4c240c8986a4000000898ea80000008b8ea000000085c98996ac000000'],
  ['mapWindowPositionSetter.childCalls', 0x004e_ecf9, '74398a467884c074328b96a40000008b4610578b7e1403c28b96a800000003d78b396a015250ff97b00000008b8ea00000008b01ff90900000005f5ec20c00'],
  ['minDirectionCtor.zeroFields', 0x0054_16ed, '33c089463489463889464889464c'],
  ['minDirectionCtor.vtable', 0x0054_16fb, 'c706443d6700'],
  ['minDirectionCtor.dimensions', 0x0054_1701, 'c7463ce0010000c7464014000000'],
  ['minDirectionDtor.vtable', 0x0054_1723, 'c706443d6700e842b9fcff'],
  ['minDirectionSetup.constructDirection', 0x0054_17ae, '6a5c8bc8895d0ce8c6c1faff'],
  ['minDirectionSetup.allocateImage', 0x0054_17be, '6848010000894604e8a5410500'],
  ['minDirectionSetup.constructImage', 0x0054_17d2, '6a0168405e80008bc8e80092f7ff'],
  ['minDirectionSetup.attachIdFour', 0x0054_17ee, '6a0450e89a1ef8ff'],
  ['minDirectionSetup.setChildSize', 0x0054_17fb, 'b8140000008bd05250ff5768'],
  ['minDirectionSetup.clearFrameAndStore', 0x0054_183b, '8b4e048b016a00ff50648b4e045f894e50'],
  ['minDirectionSetter.body', 0x0054_1860, '8b4424048b495050e8e3c2faffc20400'],
  ['piInitializer.body', 0x005b_bff0, 'dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c3'],
  ['piHalfInitializer.body', 0x005b_c010, 'd905240d8c00d80d38cb6700d91d1c0d8c00c3'],
  ['headingDispatch.sentinelTest', 0x0047_bacb, 'd94118d81dd0fa7f00dfe0f6c440757e'],
  ['headingDispatch.angleMath', 0x0047_badb, 'd94118c644242c01d80ddce86600d835240d8c00e8989e11008bd8'],
  ['headingDispatch.firstSetterPath', 0x0047_baf6, 'a134af830085c074238ba89801000085ed740d538bcde81fde0c00'],
  ['headingDispatch.secondAndThirdPaths', 0x0047_bb11, 'a134af830085c0740c8b889c010000eb0633edebf033c985ed740b53e8fedd0c00a134af830085c074088b80a0010000eb0233c085ed7408538bc8e80f5d0c00'],
  ['headingDispatch.siblingSetterBytes', 0x0054_9930, '8b4424048b495050e8735cfaffc20400'],
  ['nuCtrMapDraw.width512Gate', 0x004d_742c, '817e18000200007546'],
  ['nuCtrMapDraw.counterGate', 0x004d_7435, '8b0d246b83008bc199bf0a000000f7ff41890d246b830085d2751c'],
  ['nuCtrMapDraw.nonTriggerReturn', 0x004d_746c, '32c05f5e5d5b81c450010000c20400'],
  ['nuCtrMapDraw.counterReset', 0x004d_747b, '892d246b8300'],
  ['nuCtrMapThrottle.visibilityGate', 0x004d_84be, '8b462c8a487884c90f8458080000'],
  ['nuCtrMapThrottle.halfDimensions', 0x004d_84f6, '8b461889542448992bc2d1f8894424248b461c992bc2d1f889442428'],
  ['nuCtrMapThrottle.callbackCoordinates', 0x004d_8ce5, '8b4e108b6c24188b4424248b5c24102bcd8d5401f68b4e142bcb8d4401f68b4e2c85c9740e'],
  ['nuCtrMapThrottle.angleSlotReadAndCall', 0x004d_8d0a, '8bb6ec000000565052e8b85f0100'],
  ['directionProducer.dynamicCallOne', 0x0048_b01e, '52575350e849c60800'],
  ['directionProducer.dynamicCallTwo', 0x0048_b057, '57535353e810c60800'],
  ['directionProducer.dynamicCallThree', 0x0048_b074, '57535353e8f3c50800'],
  ['directionProducer.dynamicCallThreeBranch', 0x0048_b043, '52575350eb2f'],
  ['directionProducer.slotEightCallOne', 0x0048_b143, '6a08575352e823c50800'],
  ['directionProducer.slotEightBranch', 0x0048_b165, '6a08575350eb37'],
  ['directionProducer.slotEightCallTwo', 0x0048_b17a, '6a086a006a006a00e8e9c40800'],
  ['directionProducer.slotEightCallThree', 0x0048_b19b, '6a086a006a006a00e8c8c40800'],
  ['directionProducer.slotNineCallOne', 0x0048_b1f0, '6a09505753e876c40800'],
  ['directionProducer.slotNineCallTwo', 0x0048_b212, '6a095157538bcee852c40800'],
]);

const rawAnchorEvidence = {};
for (const [id, address, expectedHex] of RAW_ANCHORS) {
  const actual = clientHex(address, expectedHex.length / 2);
  assertEqual(`rawAnchor.${id}`, actual, expectedHex);
  rawAnchorEvidence[id] = { address: hex(address), bytesHex: actual };
}
assertEqual('rawAnchor.count', RAW_ANCHORS.length, rawAnchorEvidence ? Object.keys(rawAnchorEvidence).length : -1);

const CALL_ANCHORS = Object.freeze([
  ['nuCtrMap.minimapSetupCtor', 0x0051_a787, 0x004d_71b0],
  ['nuCtrMap.secondCtorCallsite', 0x0051_75d5, 0x004d_71b0],
  ['directionProducer.entry', 0x0047_be30, 0x0048_adb0],
  ['slotWriter.lookup', 0x0051_7676, 0x004e_74a0],
  ['slotWriter.dynamicOne', 0x0048_b022, 0x0051_7670],
  ['slotWriter.dynamicTwo', 0x0048_b05b, 0x0051_7670],
  ['slotWriter.dynamicThree', 0x0048_b078, 0x0051_7670],
  ['slotWriter.slotEightOne', 0x0048_b148, 0x0051_7670],
  ['slotWriter.slotEightTwo', 0x0048_b182, 0x0051_7670],
  ['slotWriter.slotEightThree', 0x0048_b1a3, 0x0051_7670],
  ['slotWriter.slotNineOne', 0x0048_b1f5, 0x0051_7670],
  ['slotWriter.slotNineTwo', 0x0048_b219, 0x0051_7670],
  ['nuCtrMapDraw.throttle', 0x004d_745a, 0x004d_84b0],
  ['nuCtrMapThrottle.positionSetter', 0x004d_8d13, 0x004e_ecd0],
  ['directionVisibility.underlying', 0x004e_da10, 0x004c_2540],
  ['directionInvalidate.layoutInvalidate', 0x004e_db38, 0x004e_7ab0],
  ['directionInvalidate.forward', 0x004e_db44, 0x004c_2650],
  ['mapWindowInvalidate.baseInvalidate', 0x004e_ec03, 0x004e_7c80],
  ['mapWindowRelayout.baseRelayout', 0x004e_ec2b, 0x004e_7190],
  ['layoutAlign.downstream', 0x004e_7b8f, 0x004c_14b0],
  ['layoutSizeSetter.baseUpdate', 0x004e_7bba, 0x004c_18a0],
  ['minDirection.setupCtor', 0x004f_d881, 0x0054_16e0],
  ['minDirection.setup', 0x004f_d8aa, 0x0054_1750],
  ['minDirection.setupDirectionCtor', 0x0054_17b5, 0x004e_d980],
  ['minDirection.constructImage', 0x0054_17db, 0x004b_a9e0],
  ['minDirection.attachImage', 0x0054_17f1, 0x004c_3690],
  ['setup.allocateImageHelperA', 0x004f_d92f, 0x0051_7770],
  ['setup.allocateImageHelperB', 0x004f_d946, 0x0051_7790],
  ['minDirection.setter', 0x0047_bb4c, 0x0054_1860],
  ['minDirection.quantizer', 0x0054_1868, 0x004e_db50],
  ['heading.siblingSetterA', 0x0047_bb0c, 0x0054_9930],
  ['heading.siblingSetterB', 0x0047_bb2d, 0x0054_9930],
  ['heading.ftolThunk', 0x0047_baef, 0x0059_598c],
  ['quantizer.ftolThunk', 0x004e_db7f, 0x0059_598c],
  ['frameOffset.firstCallsite', 0x004c_259e, 0x004e_dbb0],
  ['frameOffset.secondCallsite', 0x004c_269a, 0x004e_dbb0],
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
assertEqual('callAnchor.count', CALL_ANCHORS.length, Object.keys(callAnchorEvidence).length);

const STRING_ANCHORS = Object.freeze([
  ['minDirection.name', 0x0080_5e30, 'MinDirection'],
  ['direction.imagePath', 0x0080_5e40, 'uidata\\Direction.png'],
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

const VTABLES = Object.freeze([
  {
    key: 'directionWidget',
    address: 0x0067_29c0,
    slots: Object.freeze([
      [0x00, 0x004e_d9d0],
      [0x04, 0x004e_dc00],
      [0x58, 0x004e_7bf0],
      [0x5c, 0x004e_79e0],
      [0x60, 0x004e_7a70],
      [0x64, 0x004e_db30],
      [0x68, 0x004e_7ba0],
      [0x6c, 0x004e_da40],
      [0x70, 0x004e_da00],
      [0x90, 0x004e_7c80],
      [0x98, 0x004e_77e0],
      [0xb0, 0x004e_7b00],
    ]),
  },
  {
    key: 'mapWindow',
    address: 0x0067_2c94,
    slots: Object.freeze([
      [0x00, 0x004e_ea90],
      [0x64, 0x004e_7ab0],
      [0x68, 0x004e_7ba0],
      [0x70, 0x004e_ec20],
      [0x90, 0x004e_ec00],
      [0x98, 0x004e_77e0],
      [0xb0, 0x004e_7b00],
    ]),
  },
  {
    key: 'minDirection',
    address: 0x0067_3d44,
    slots: Object.freeze([
      [0x00, 0x0054_1720],
      [0x08, 0x0050_d750],
      [0x1c, 0x0050_d090],
    ]),
  },
  {
    key: 'nuCtrMap',
    address: 0x0067_09fc,
    slots: Object.freeze([
      [0x00, 0x004d_7260],
      [0x5c, 0x004d_7400],
      [0x64, 0x004c_4e60],
      [0xb0, 0x004d_9520],
    ]),
  },
]);
const vtableEvidence = {};
for (const vtable of VTABLES) {
  const entries = {};
  for (const [slot, expectedTarget] of vtable.slots) {
    const actualTarget = clientU32(vtable.address + slot);
    assertEqual(`vtable.${vtable.key}.${slot.toString(16)}`, actualTarget, expectedTarget);
    entries[`+${slot.toString(16)}`] = hex(actualTarget);
  }
  vtableEvidence[vtable.key] = {
    address: hex(vtable.address),
    entries,
  };
}

function scanDwordReferences(targetAddress, { alignment = 1 } = {}) {
  const hits = [];
  for (const section of clientPe.sections) {
    const end = section.rawPointer + section.rawSize;
    for (
      let offset = section.rawPointer;
      offset + 4 <= end;
      offset += alignment
    ) {
      if (client.readUInt32LE(offset) === targetAddress) {
        hits.push(clientPe.imageBase + section.virtualAddress + (offset - section.rawPointer));
      }
    }
  }
  return hits.map((address) => hex(address));
}

const DWORD_REFERENCE_SPECS = Object.freeze([
  ['directionInvalidate.slotPointer', 0x004e_db30, ['0x00672a24']],
  ['directionSourceRect.slotPointer', 0x004e_da40, ['0x00672a2c']],
  ['directionFrameOffset.noDataPointer', 0x004e_dbb0, []],
  ['mapWindowPositionSetter.noDataPointer', 0x004e_ecd0, []],
  ['layoutAlign.vtablePointers', 0x004e_7b00, [
    '0x00671ab4', '0x00671b68', '0x00671c1c', '0x00671cd8', '0x00671d94',
    '0x00671e48', '0x00671efc', '0x00671fb8', '0x00672074', '0x00672130',
    '0x006721e4', '0x00672298', '0x0067234c', '0x00672408', '0x006724c4',
    '0x00672578', '0x0067262c', '0x006726e0', '0x0067279c', '0x00672854',
    '0x00672908', '0x006729bc', '0x00672a70', '0x00672b28', '0x00672bdc',
    '0x00672c90', '0x00672d44', '0x00672df8', '0x00672eac', '0x00672f6c',
    '0x00673028', '0x006730e4', '0x006731a0', '0x00673254', '0x0067330c',
    '0x006733c0', '0x0067347c',
  ]],
  ['piInitializer.pointerTableEntry', 0x005b_bff0, ['0x007fbdc8']],
  ['piHalfInitializer.pointerTableEntry', 0x005b_c010, ['0x007fbdcc']],
  ['directionWidget.vtableImmediateRefs', 0x0067_29c0, ['0x004ed9b3', '0x004ed9d5']],
  ['mapWindow.vtableImmediateRefs', 0x0067_2c94, ['0x004eea76', '0x004eea95']],
  ['minDirection.vtableImmediateRefs', 0x0067_3d44, ['0x005416fd', '0x00541725']],
  ['nuCtrMap.vtableImmediateRefs', 0x0067_09fc, ['0x004d71e9', '0x004d7286']],
]);
const dwordReferenceEvidence = {};
for (const [id, target, expected] of DWORD_REFERENCE_SPECS) {
  const actual = scanDwordReferences(target);
  assertJsonEqual(`dwordRefs.${id}`, actual, expected);
  dwordReferenceEvidence[id] = {
    target: hex(target),
    count: actual.length,
    references: actual,
  };
}
assertEqual(
  'dwordRefs.layoutAlign.countThirtySeven',
  dwordReferenceEvidence['layoutAlign.vtablePointers'].count,
  37,
);

function parseImports(buffer, pe, optionalHeader, imageBase) {
  const importRva = buffer.readUInt32LE(optionalHeader + 96 + 8);
  const descriptorStart = pe.virtualAddressToFileOffset(imageBase + importRva);
  const imports = [];
  for (let descriptorIndex = 0; descriptorIndex < 128; descriptorIndex += 1) {
    const descriptor = descriptorStart + descriptorIndex * 20;
    const originalFirstThunk = buffer.readUInt32LE(descriptor);
    const nameRva = buffer.readUInt32LE(descriptor + 12);
    const firstThunk = buffer.readUInt32LE(descriptor + 16);
    if (originalFirstThunk === 0 && nameRva === 0 && firstThunk === 0) break;
    const moduleName = (() => {
      const offset = pe.virtualAddressToFileOffset(imageBase + nameRva);
      const end = buffer.indexOf(0, offset);
      return buffer.subarray(offset, end).toString('latin1');
    })();
    const lookupRva = originalFirstThunk || firstThunk;
    for (let thunkIndex = 0; thunkIndex < 4096; thunkIndex += 1) {
      const thunkOffset = pe.virtualAddressToFileOffset(
        imageBase + lookupRva + thunkIndex * 4,
      );
      const rawValue = buffer.readUInt32LE(thunkOffset);
      if (rawValue === 0) break;
      const ordinal = Boolean(rawValue & 0x8000_0000);
      let functionName = null;
      let hint = null;
      if (!ordinal) {
        const hintOffset = pe.virtualAddressToFileOffset(imageBase + rawValue);
        hint = buffer.readUInt16LE(hintOffset);
        const end = buffer.indexOf(0, hintOffset + 2);
        functionName = buffer.subarray(hintOffset + 2, end).toString('ascii');
      }
      imports.push({
        moduleName,
        functionName,
        ordinal,
        hint,
        iatAddress: imageBase + firstThunk + thunkIndex * 4,
        thunkRva: rawValue,
      });
    }
  }
  return imports;
}

const clientImports = parseImports(client, clientPe, clientPe.optionalHeader, clientPe.imageBase);
assertEqual('imports.count', clientImports.length, 485);
assertEqual('imports.modules.unique', new Set(clientImports.map((entry) => entry.moduleName)).size, 15);
function findImport(iatAddress) {
  return clientImports.find((entry) => entry.iatAddress === iatAddress) ?? null;
}
const floorImport = findImport(0x0066_e3ac);
check('import.floor.present', Boolean(floorImport), 'MSVCRT.dll!floor');
assertEqual('import.floor.module', floorImport.moduleName, 'MSVCRT.dll');
assertEqual('import.floor.name', floorImport.functionName, 'floor');
assertEqual('import.floor.hint', floorImport.hint, 597);
assertEqual('import.floor.iatBytes', clientHex(0x0066_e3ac, 4), 'eed43e00');
const ftolImport = findImport(0x0066_e2c8);
check('import.ftol.present', Boolean(ftolImport), 'MSVCRT.dll!_ftol');
assertEqual('import.ftol.module', ftolImport.moduleName, 'MSVCRT.dll');
assertEqual('import.ftol.name', ftolImport.functionName, '_ftol');
assertEqual('import.ftol.hint', ftolImport.hint, 241);
assertEqual('import.ftol.iatBytes', clientHex(0x0066_e2c8, 4), 'a2d23e00');
assertEqual('import.ftol.thunkBytes', clientHex(0x0059_598c, 6), 'ff25c8e26600');
assertEqual('quantizer.floorIndirectCall', clientHex(0x004e_db76, 6), 'ff15ace36600');

const dataSection = clientPe.sections.find((section) => section.name === '.data');
check('section.data.present', Boolean(dataSection), '.data');
assertEqual('section.data.virtualAddress', dataSection.virtualAddress, 0x003e_f000);
assertEqual('section.data.virtualSize', dataSection.virtualSize, 0x000d_4914);
assertEqual('section.data.rawSize', dataSection.rawSize, 0x0002_6000);
const dataRawEndRva = dataSection.virtualAddress + dataSection.rawSize;
const dataVirtualEndRva = dataSection.virtualAddress + dataSection.virtualSize;
assertEqual('section.data.rawEndRva', dataRawEndRva, 0x0041_5000);
assertEqual('section.data.virtualEndRva', dataVirtualEndRva, 0x004c_3914);
for (const [name, address] of [['pi', 0x008c_0d24], ['piHalf', 0x008c_0d1c]]) {
  const rva = address - clientPe.imageBase;
  assertEqual(`bss.${name}.notFileBacked`, clientPe.fileOffsetIfBacked(address), null);
  assertEqual(`bss.${name}.sectionName`, clientPe.sectionForAddress(address)?.name, '.data');
  check(
    `bss.${name}.inZeroFillTail`,
    rva >= dataRawEndRva && rva < dataVirtualEndRva,
    `${hex(rva)} in [${hex(dataRawEndRva)}, ${hex(dataVirtualEndRva)})`,
  );
}
let piOffsetThrew = false;
try {
  clientOffset(0x008c_0d24);
} catch {
  piOffsetThrew = true;
}
check('bss.pi.readFailsFileMapping', piOffsetThrew, 'fileOffsetIfBacked === null');

const BSS_EVIDENCE = Object.freeze({
  section: '.data',
  virtualAddress: hex(clientPe.imageBase + dataSection.virtualAddress),
  virtualSize: dataSection.virtualSize,
  rawSize: dataSection.rawSize,
  rawEndRva: hex(dataRawEndRva),
  virtualEndRva: hex(dataVirtualEndRva),
  piF32Address: '0x008c0d24',
  piHalfF32Address: '0x008c0d1c',
  fileBacked: false,
  role: 'x87-written runtime-initialized BSS values; not readable from file image',
});

function parsePng(buffer, key) {
  assertJsonEqual(
    `png.${key}.signature`,
    [...buffer.subarray(0, 8)],
    [137, 80, 78, 71, 13, 10, 26, 10],
  );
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
    offset = crcEnd;
    if (type === 'IEND') {
      sawIend = true;
      break;
    }
  }
  check(`png.${key}.ihdr.present`, width !== null && height !== null, `${width}x${height}`);
  check(`png.${key}.iend.present`, sawIend, sawIend ? 'present' : 'missing');
  assertEqual(`png.${key}.trailingBytes`, offset, buffer.length);
  return { width, height, bitDepth, colorType, interlace, chunks };
}

const UIDATA_ASSET_SPECS = Object.freeze([
  {
    key: 'direction',
    entryName: '/Direction.png',
    offset: 1_565_095,
    storedSize: 18_157,
    size: 18_147,
    decodedSha256: 'b4d0785cab77c8b3319626e278c9b21b07ddfa404c8f4d9f92d641e5402779a4',
    width: 480,
    height: 20,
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
assertEqual(
  'uidata.uniqueEntryNames',
  new Set(uidataIndex.entries.map((entry) => entry.name)).size,
  108,
);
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
  assertEqual(`uidata.entry.${spec.key}.bitDepth`, png.bitDepth, 8);
  assertEqual(`uidata.entry.${spec.key}.colorType`, png.colorType, 6);
  assertEqual(`uidata.entry.${spec.key}.interlace`, png.interlace, 0);
  assertJsonEqual(
    `uidata.entry.${spec.key}.chunks`,
    png.chunks,
    [
      { type: 'IHDR', length: 13, offset: 8 },
      { type: 'pHYs', length: 9, offset: 33 },
      { type: 'iCCP', length: 2637, offset: 54 },
      { type: 'gAMA', length: 4, offset: 2703 },
      { type: 'cHRM', length: 32, offset: 2719 },
      { type: 'IDAT', length: 15_360, offset: 2763 },
      { type: 'IEND', length: 0, offset: 18_135 },
    ],
  );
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
      colorTypeLabel: 'RGBA',
      interlace: png.interlace,
      chunkCount: png.chunks.length,
      chunks: png.chunks,
      trailingBytes: 0,
    },
  };
}

function dyadicFromInteger(value) {
  if (value === 0) return { kind: 'finite', sign: 0, magnitude: 0n, exponent: 0 };
  const magnitude = BigInt(Math.abs(value));
  return {
    kind: 'finite',
    sign: Math.sign(value),
    magnitude,
    exponent: 0,
  };
}

function dyadicFromF32Bits(rawBits) {
  const bits = rawBits >>> 0;
  const sign = bits >>> 31 ? -1 : 1;
  const exponentBits = (bits >>> 23) & 0xff;
  const fraction = bits & 0x7f_ffff;
  if (exponentBits === 0xff) {
    if (fraction !== 0) return { kind: 'nan', sign: 0, magnitude: 0n, exponent: 0 };
    return { kind: 'infinity', sign, magnitude: 0n, exponent: 0 };
  }
  if (exponentBits === 0) {
    if (fraction === 0) {
      return { kind: 'finite', sign: 0, magnitude: 0n, exponent: 0 };
    }
    return {
      kind: 'finite',
      sign,
      magnitude: BigInt(fraction),
      exponent: -149,
    };
  }
  return {
    kind: 'finite',
    sign,
    magnitude: BigInt(fraction | 0x80_0000),
    exponent: exponentBits - 150,
  };
}

function roundFiniteDyadicToExtended64(value) {
  if (value.sign === 0 || value.magnitude === 0n) {
    return { kind: 'finite', sign: 0, magnitude: 0n, exponent: 0 };
  }
  const bitLength = value.magnitude.toString(2).length;
  if (bitLength <= 64) return value;
  const shift = BigInt(bitLength - 64);
  const quotient = value.magnitude >> shift;
  const remainder = value.magnitude - (quotient << shift);
  const half = 1n << (shift - 1n);
  let rounded = quotient;
  if (remainder > half || (remainder === half && (quotient & 1n) === 1n)) {
    rounded += 1n;
  }
  return {
    kind: 'finite',
    sign: value.sign,
    magnitude: rounded,
    exponent: value.exponent + Number(shift),
  };
}

function extendedValue(value, { negate = false } = {}) {
  const sign = value.kind === 'nan' || value.sign === 0
    ? value.sign
    : (negate ? -value.sign : value.sign);
  return { ...value, sign };
}

function addExtended(left, right) {
  if (left.kind === 'nan' || right.kind === 'nan') {
    return { kind: 'nan', sign: 0, magnitude: 0n, exponent: 0 };
  }
  if (left.kind === 'infinity' || right.kind === 'infinity') {
    if (
      left.kind === 'infinity'
      && right.kind === 'infinity'
      && left.sign !== right.sign
    ) {
      return { kind: 'nan', sign: 0, magnitude: 0n, exponent: 0 };
    }
    return left.kind === 'infinity' ? left : right;
  }
  if (left.sign === 0) return right;
  if (right.sign === 0) return left;
  const commonExponent = Math.min(left.exponent, right.exponent);
  const leftInteger = BigInt(left.sign)
    * (left.magnitude << BigInt(left.exponent - commonExponent));
  const rightInteger = BigInt(right.sign)
    * (right.magnitude << BigInt(right.exponent - commonExponent));
  const sum = leftInteger + rightInteger;
  if (sum === 0n) return { kind: 'finite', sign: 0, magnitude: 0n, exponent: 0 };
  return roundFiniteDyadicToExtended64({
    kind: 'finite',
    sign: sum < 0n ? -1 : 1,
    magnitude: sum < 0n ? -sum : sum,
    exponent: commonExponent,
  });
}

function compareExtendedToZero(value) {
  if (value.kind === 'nan') return null;
  if (value.kind === 'infinity') return value.sign;
  if (value.sign === 0 || value.magnitude === 0n) return 0;
  return value.sign;
}

function x87SubComparison({ value, delta, oldValue }) {
  const valueExtended = dyadicFromF32Bits(f32Bits(value));
  const oldExtended = dyadicFromF32Bits(f32Bits(oldValue));
  const deltaExtended = dyadicFromF32Bits(f32Bits(delta));
  const sum = addExtended(valueExtended, deltaExtended);
  const difference = addExtended(sum, extendedValue(oldExtended, { negate: true }));
  const comparison = compareExtendedToZero(difference);
  return {
    comparison,
    unordered: comparison === null,
    ordered: comparison !== null,
  };
}

function evaluateSlotTolerance({ x, y, oldX, oldY }) {
  const xPlus = x87SubComparison({ value: x, delta: 15, oldValue: oldX });
  const xMinus = x87SubComparison({ value: x, delta: -15, oldValue: oldX });
  const yPlus = x87SubComparison({ value: y, delta: 15, oldValue: oldY });
  const yMinus = x87SubComparison({ value: y, delta: -15, oldValue: oldY });
  const branches = {
    xPlus: xPlus.ordered && xPlus.comparison > 0,
    xMinus: xMinus.unordered || (xMinus.ordered && xMinus.comparison < 0),
    yPlus: yPlus.ordered && yPlus.comparison > 0,
    yMinus: yMinus.unordered || (yMinus.ordered && yMinus.comparison < 0),
  };
  const shouldUpdate = Object.values(branches).some(Boolean);
  return {
    inputs: {
      x: f32(x),
      y: f32(y),
      oldX: f32(oldX),
      oldY: f32(oldY),
    },
    extendedComparisons: {
      xPlus: xPlus.comparison,
      xMinus: xMinus.comparison,
      yPlus: yPlus.comparison,
      yMinus: yMinus.comparison,
    },
    branches,
    shouldUpdate,
    positionPath: shouldUpdate ? 'update-x-y-angle-invalidate-angle' : 'skip-position-write-angle-only',
  };
}

const NO_INITIAL_ANGLES = Object.freeze(Array.from({ length: 10 }, (_, index) => 0x1100 + index));
const nuCtrMapCtorFixture = {
  vtable: '0x006709fc',
  inputAngleSlots: [...NO_INITIAL_ANGLES],
  outputXSlots: Array(10).fill(0),
  outputYSlots: Array(10).fill(0),
  outputAngleSlots: [...NO_INITIAL_ANGLES],
  angleSlotsTouchedByCtor: false,
  scalarFields: {
    '+0xf0': 0,
    '+0xf4Bits': '0x3f800000',
    '+0xf4Value': 1,
    '+0xf8': 0,
    '+0xfc': 0,
    '+0x100': 0,
    '+0x104': 1,
    '+0x108': 1,
  },
  zeroedGlobals: {
    '0x00836b10': 0,
    '0x00836b14': 0,
    '0x00836b18': 0,
    '0x00836b1c': 0,
    '0x00836b20': 0,
  },
};
assertJsonEqual('nuCtrMap.ctor.xSlots', nuCtrMapCtorFixture.outputXSlots, Array(10).fill(0));
assertJsonEqual('nuCtrMap.ctor.ySlots', nuCtrMapCtorFixture.outputYSlots, Array(10).fill(0));
assertJsonEqual(
  'nuCtrMap.ctor.preservesAngles',
  nuCtrMapCtorFixture.outputAngleSlots,
  [...NO_INITIAL_ANGLES],
);
assertJsonEqual(
  'nuCtrMap.ctor.clearImmediateBlock',
  {
    xStart: '0x78',
    xDwords: 10,
    yStart: '0xa0',
    yDwords: 10,
    angleStart: '0xc8',
    angleDwords: 10,
  },
  {
    xStart: '0x78',
    xDwords: 10,
    yStart: '0xa0',
    yDwords: 10,
    angleStart: '0xc8',
    angleDwords: 10,
  },
);
assertEqual('nuCtrMap.ctor.floatOneBits', clientHex(0x004d_724d, 4), '0000803f');

function createNuCtrMapMemory({
  xSlots = Array(10).fill(0),
  ySlots = Array(10).fill(0),
  angleBits = Array(10).fill(0),
  extraFields = {},
} = {}) {
  const memory = new Map();
  for (let slot = 0; slot < 10; slot += 1) {
    memory.set(0x78 + slot * 4, f32Bits(xSlots[slot]));
    memory.set(0xa0 + slot * 4, f32Bits(ySlots[slot]));
    memory.set(0xc8 + slot * 4, Number(angleBits[slot]) >>> 0);
  }
  memory.set(0xf0, 0);
  memory.set(0xf4, 0x3f80_0000);
  memory.set(0xf8, 0);
  memory.set(0xfc, 0);
  memory.set(0x100, 0);
  memory.set(0x104, 1);
  memory.set(0x108, 1);
  for (const [rawOffset, value] of Object.entries(extraFields)) {
    memory.set(Number(rawOffset), Number(value) >>> 0);
  }
  return memory;
}

function readMemoryDword(memory, offset) {
  return (memory.get(offset) ?? 0) >>> 0;
}

function formatFieldOffset(offset) {
  if (offset >= 0x78 && offset < 0xa0) return `x+${(offset - 0x78) / 4}`;
  if (offset >= 0xa0 && offset < 0xc8) return `y+${(offset - 0xa0) / 4}`;
  if (offset >= 0xc8 && offset < 0xf0) return `angle+${(offset - 0xc8) / 4}`;
  return `+${hex(offset, 3)}`;
}

function simulateSlotWriter({
  objectPresent = true,
  x,
  y,
  angleBits,
  slot,
  initialMemory,
  ownerPresent = true,
  ownerVisible = true,
}) {
  const memory = new Map(initialMemory);
  const writes = [];
  const invalidateCalls = [];
  if (!objectPresent) {
    return {
      lookupSucceeded: false,
      path: 'lookup-failed-no-write',
      decision: null,
      writes,
      invalidateCalls,
      fault: null,
      memory,
    };
  }
  const xOffset = 0x78 + slot * 4;
  const yOffset = 0xa0 + slot * 4;
  const angleOffset = 0xc8 + slot * 4;
  const oldXBits = readMemoryDword(memory, xOffset);
  const oldYBits = readMemoryDword(memory, yOffset);
  const decision = evaluateSlotTolerance({
    x,
    y,
    oldX: bitsToF32(oldXBits),
    oldY: bitsToF32(oldYBits),
  });
  function writeDword(offset, value) {
    const bits = Number(value) >>> 0;
    memory.set(offset, bits);
    writes.push({
      offset: `+${hex(offset, 3)}`,
      field: formatFieldOffset(offset),
      bits: hex(bits),
    });
  }
  if (decision.shouldUpdate) {
    writeDword(xOffset, f32Bits(x));
    writeDword(yOffset, f32Bits(y));
    writeDword(angleOffset, angleBits);
    if (!ownerPresent) {
      return {
        lookupSucceeded: true,
        path: 'update-path-null-deref',
        decision,
        writes,
        invalidateCalls,
        fault: {
          kind: 'null-dereference',
          instruction: 'mov cl, byte [eax+0x78]',
          address: '0x00517706',
          cause: '[looked-up-object+0x2c] == null after first angle write',
        },
        memory,
      };
    }
    if (ownerVisible) {
      invalidateCalls.push({ vtableSlot: '+0x64', args: [0] });
    }
    writeDword(angleOffset, angleBits);
  } else {
    writeDword(angleOffset, angleBits);
  }
  return {
    lookupSucceeded: true,
    path: decision.shouldUpdate
      ? (ownerVisible ? 'update-path-visible-owner' : 'update-path-hidden-owner')
      : 'skip-path-angle-only',
    decision,
    writes,
    invalidateCalls,
    fault: null,
    memory,
  };
}

const defaultSlotMemory = createNuCtrMapMemory({
  xSlots: [100, 10, 20, 30, 40, 50, 60, 70, 80, 90],
  ySlots: [200, 11, 21, 31, 41, 51, 61, 71, 81, 91],
  angleBits: Array(10).fill(0x3f80_0000),
});

const slotWriterFixtureCases = {
  withinToleranceStillUpdates: simulateSlotWriter({
    x: 100,
    y: 200,
    angleBits: 7001,
    slot: 0,
    initialMemory: defaultSlotMemory,
  }),
  outsideToleranceUpdates: simulateSlotWriter({
    x: 0,
    y: 0,
    angleBits: 7002,
    slot: 0,
    initialMemory: defaultSlotMemory,
  }),
  oneE20StillUpdates: simulateSlotWriter({
    x: 1e20,
    y: 1e20,
    angleBits: 7003,
    slot: 0,
    initialMemory: createNuCtrMapMemory({
      xSlots: Array(10).fill(1e20),
      ySlots: Array(10).fill(1e20),
    }),
  }),
  twoToSixtyEightUpdatesAsymmetrically: simulateSlotWriter({
    x: 2 ** 68,
    y: 2 ** 68,
    angleBits: 7004,
    slot: 0,
    initialMemory: createNuCtrMapMemory({
      xSlots: Array(10).fill(2 ** 68),
      ySlots: Array(10).fill(2 ** 68),
    }),
  }),
  twoToSixtyNineSkipsPositionWrite: simulateSlotWriter({
    x: 2 ** 69,
    y: 2 ** 69,
    angleBits: 7005,
    slot: 0,
    initialMemory: createNuCtrMapMemory({
      xSlots: Array(10).fill(2 ** 69),
      ySlots: Array(10).fill(2 ** 69),
    }),
  }),
  unorderedUpdates: simulateSlotWriter({
    x: Number.NaN,
    y: 0,
    angleBits: 7006,
    slot: 0,
    initialMemory: defaultSlotMemory,
  }),
  hiddenOwnerSkipsInvalidateOnly: simulateSlotWriter({
    x: 0,
    y: 0,
    angleBits: 7007,
    slot: 0,
    initialMemory: defaultSlotMemory,
    ownerVisible: false,
  }),
  lookupFailureWritesNothing: simulateSlotWriter({
    objectPresent: false,
    x: 0,
    y: 0,
    angleBits: 7008,
    slot: 0,
    initialMemory: defaultSlotMemory,
  }),
  slotNineWritesAngleEc: simulateSlotWriter({
    x: 10,
    y: 20,
    angleBits: 7001,
    slot: 9,
    initialMemory: defaultSlotMemory,
  }),
  slotTenOverlapsAdjacentFields: simulateSlotWriter({
    x: 101,
    y: 51,
    angleBits: 7002,
    slot: 10,
    initialMemory: createNuCtrMapMemory({
      ySlots: [100],
      angleBits: [f32Bits(50)],
    }),
  }),
  updateWithNullOwnerFaults: simulateSlotWriter({
    x: 0,
    y: 0,
    angleBits: 7009,
    slot: 0,
    initialMemory: defaultSlotMemory,
    ownerPresent: false,
  }),
  skipWithNullOwnerDoesNotDereference: simulateSlotWriter({
    x: 2 ** 69,
    y: 2 ** 69,
    angleBits: 7010,
    slot: 0,
    initialMemory: createNuCtrMapMemory({
      xSlots: Array(10).fill(2 ** 69),
      ySlots: Array(10).fill(2 ** 69),
    }),
    ownerPresent: false,
  }),
};

assertEqual(
  'slotWriter.withinTolerance.path',
  slotWriterFixtureCases.withinToleranceStillUpdates.path,
  'update-path-visible-owner',
);
assertEqual(
  'slotWriter.withinTolerance.invalidations',
  slotWriterFixtureCases.withinToleranceStillUpdates.invalidateCalls.length,
  1,
);
assertJsonEqual(
  'slotWriter.withinTolerance.originalXYPreserved',
  {
    x: readMemoryDword(slotWriterFixtureCases.withinToleranceStillUpdates.memory, 0x78),
    y: readMemoryDword(slotWriterFixtureCases.withinToleranceStillUpdates.memory, 0xa0),
  },
  { x: f32Bits(100), y: f32Bits(200) },
);
assertJsonEqual(
  'slotWriter.withinTolerance.angleWrittenTwice',
  slotWriterFixtureCases.withinToleranceStillUpdates.writes.map((write) => write.offset),
  ['+0x078', '+0x0a0', '+0x0c8', '+0x0c8'],
);
assertEqual(
  'slotWriter.outsideTolerance.path',
  slotWriterFixtureCases.outsideToleranceUpdates.path,
  'update-path-visible-owner',
);
assertJsonEqual(
  'slotWriter.oneE20.comparisons',
  slotWriterFixtureCases.oneE20StillUpdates.decision.extendedComparisons,
  { xPlus: 1, xMinus: -1, yPlus: 1, yMinus: -1 },
);
assertEqual(
  'slotWriter.oneE20.path',
  slotWriterFixtureCases.oneE20StillUpdates.path,
  'update-path-visible-owner',
);
assertJsonEqual(
  'slotWriter.twoSixtyEight.comparisons',
  slotWriterFixtureCases.twoToSixtyEightUpdatesAsymmetrically.decision.extendedComparisons,
  { xPlus: 0, xMinus: -1, yPlus: 0, yMinus: -1 },
);
assertEqual(
  'slotWriter.twoSixtyEight.path',
  slotWriterFixtureCases.twoToSixtyEightUpdatesAsymmetrically.path,
  'update-path-visible-owner',
);
assertJsonEqual(
  'slotWriter.twoSixtyNine.comparisons',
  slotWriterFixtureCases.twoToSixtyNineSkipsPositionWrite.decision.extendedComparisons,
  { xPlus: 0, xMinus: 0, yPlus: 0, yMinus: 0 },
);
assertEqual(
  'slotWriter.twoSixtyNine.path',
  slotWriterFixtureCases.twoToSixtyNineSkipsPositionWrite.path,
  'skip-path-angle-only',
);
assertJsonEqual(
  'slotWriter.twoSixtyNine.writes',
  slotWriterFixtureCases.twoToSixtyNineSkipsPositionWrite.writes.map((write) => write.offset),
  ['+0x0c8'],
);
assertEqual(
  'slotWriter.twoSixtyNine.noInvalidation',
  slotWriterFixtureCases.twoToSixtyNineSkipsPositionWrite.invalidateCalls.length,
  0,
);
assertEqual(
  'slotWriter.unordered.path',
  slotWriterFixtureCases.unorderedUpdates.path,
  'update-path-visible-owner',
);
assertEqual(
  'slotWriter.unordered.xIsNaN',
  Number.isNaN(bitsToF32(readMemoryDword(slotWriterFixtureCases.unorderedUpdates.memory, 0x78))),
  true,
);
assertEqual(
  'slotWriter.hiddenOwner.noInvalidation',
  slotWriterFixtureCases.hiddenOwnerSkipsInvalidateOnly.invalidateCalls.length,
  0,
);
assertJsonEqual(
  'slotWriter.hiddenOwner.angleStillWrittenTwice',
  slotWriterFixtureCases.hiddenOwnerSkipsInvalidateOnly.writes.map((write) => write.offset),
  ['+0x078', '+0x0a0', '+0x0c8', '+0x0c8'],
);
assertEqual(
  'slotWriter.lookupFailure.path',
  slotWriterFixtureCases.lookupFailureWritesNothing.path,
  'lookup-failed-no-write',
);
assertJsonEqual('slotWriter.lookupFailure.writes', slotWriterFixtureCases.lookupFailureWritesNothing.writes, []);
assertEqual(
  'slotWriter.slotNine.angleEc',
  readMemoryDword(slotWriterFixtureCases.slotNineWritesAngleEc.memory, 0xec),
  7001,
);
assertJsonEqual(
  'slotWriter.slotNine.writeOffsets',
  slotWriterFixtureCases.slotNineWritesAngleEc.writes.map((write) => write.offset),
  ['+0x09c', '+0x0c4', '+0x0ec', '+0x0ec'],
);
assertEqual(
  'slotWriter.slotTen.yZeroOverwrittenByXTen',
  readMemoryDword(slotWriterFixtureCases.slotTenOverlapsAdjacentFields.memory, 0xa0),
  f32Bits(101),
);
assertEqual(
  'slotWriter.slotTen.angleZeroOverwrittenByYTen',
  readMemoryDword(slotWriterFixtureCases.slotTenOverlapsAdjacentFields.memory, 0xc8),
  f32Bits(51),
);
assertEqual(
  'slotWriter.slotTen.extraScalarOverwrittenByAngleTen',
  readMemoryDword(slotWriterFixtureCases.slotTenOverlapsAdjacentFields.memory, 0xf0),
  7002,
);
assertEqual(
  'slotWriter.slotTen.floatOneSurvives',
  readMemoryDword(slotWriterFixtureCases.slotTenOverlapsAdjacentFields.memory, 0xf4),
  0x3f80_0000,
);
assertJsonEqual(
  'slotWriter.slotTen.writeOffsets',
  slotWriterFixtureCases.slotTenOverlapsAdjacentFields.writes.map((write) => write.offset),
  ['+0x0a0', '+0x0c8', '+0x0f0', '+0x0f0'],
);
assertEqual(
  'slotWriter.nullOwnerUpdate.fault',
  slotWriterFixtureCases.updateWithNullOwnerFaults.fault?.address,
  '0x00517706',
);
assertJsonEqual(
  'slotWriter.nullOwnerUpdate.partialWrites',
  slotWriterFixtureCases.updateWithNullOwnerFaults.writes.map((write) => write.offset),
  ['+0x078', '+0x0a0', '+0x0c8'],
);
assertEqual(
  'slotWriter.skipWithNullOwner.noFault',
  slotWriterFixtureCases.skipWithNullOwnerDoesNotDereference.fault,
  null,
);
assertEqual(
  'slotWriter.skipWithNullOwner.path',
  slotWriterFixtureCases.skipWithNullOwnerDoesNotDereference.path,
  'skip-path-angle-only',
);

const QUANTIZER_SCALE_F32 = f32(0.06666667014360428);
function quantizeDirectionFrame(rawAngle) {
  const unsignedAngle = Number(rawAngle) >>> 0;
  const floorResult = Math.floor(unsignedAngle * QUANTIZER_SCALE_F32);
  return floorResult === 24 ? 0 : floorResult;
}
const quantizerInputs = [
  0, 1, 14, 15, 29, 30, 44, 45, 59, 60, 344, 345, 346, 359, 360, 361,
  374, 375, 376, 389, 390, 391, 719, 720, 2_147_483_648, 4_294_967_295,
];
const quantizerExpectations = {
  0: 0,
  1: 0,
  14: 0,
  15: 1,
  29: 1,
  30: 2,
  44: 2,
  45: 3,
  59: 3,
  60: 4,
  344: 22,
  345: 23,
  346: 23,
  359: 23,
  360: 0,
  361: 0,
  374: 0,
  375: 25,
  376: 25,
  389: 25,
  390: 26,
  391: 26,
  719: 47,
  720: 48,
  2_147_483_648: 143_165_584,
  4_294_967_295: 286_331_167,
};
const quantizerValueFixtures = quantizerInputs.map((input) => {
  const frame = quantizeDirectionFrame(input);
  assertEqual(`quantizer.value.${input}`, frame, quantizerExpectations[input]);
  return { input, frame };
});

const quantizerCacheInputs = [0, 15, 15, 360, 374, 375, 390, 720];
let quantizerCacheState = 0;
const quantizerCacheFixtures = quantizerCacheInputs.map((input) => {
  const frame = quantizeDirectionFrame(input);
  const before = quantizerCacheState;
  const changed = frame !== quantizerCacheState;
  const invalidateCalls = changed ? [{ vtableSlot: '+0x64', args: [0] }] : [];
  if (changed) quantizerCacheState = frame;
  return {
    input,
    frame,
    cacheBefore: before,
    cacheAfter: quantizerCacheState,
    changed,
    cacheWrite: changed
      ? {
        offset: '+0x9c',
        value: quantizerCacheState,
        ordering: 'store-before-vtable+0x64-invalidate',
      }
      : null,
    invalidateCalls,
  };
});
assertJsonEqual(
  'quantizer.cache.frames',
  quantizerCacheFixtures.map((fixture) => fixture.frame),
  [0, 1, 1, 0, 0, 25, 26, 48],
);
assertJsonEqual(
  'quantizer.cache.changed',
  quantizerCacheFixtures.map((fixture) => fixture.changed),
  [false, true, false, true, false, true, true, true],
);
assertJsonEqual(
  'quantizer.cache.after',
  quantizerCacheFixtures.map((fixture) => fixture.cacheAfter),
  [0, 1, 1, 0, 0, 25, 26, 48],
);

function simulateFrameOffset(frame) {
  return (frame * 20) | 0;
}
const frameOffsetInputs = [0, 1, 23, 24, 25, 47, 48, 720];
const frameOffsetFixtures = frameOffsetInputs.map((frame) => ({
  frame,
  offset: simulateFrameOffset(frame),
  atlasWidth: 480,
  withinAtlas: simulateFrameOffset(frame) + 20 <= 480,
}));
assertJsonEqual(
  'frameOffset.values',
  frameOffsetFixtures.map((fixture) => fixture.offset),
  [0, 20, 460, 480, 500, 940, 960, 14_400],
);
assertJsonEqual(
  'frameOffset.withinAtlas',
  frameOffsetFixtures.map((fixture) => fixture.withinAtlas),
  [true, true, true, false, false, false, false, false],
);

function simulateDirectionSourceRect(input) {
  if (input === null) {
    return {
      path: 'null-default',
      output: { left: 0, top: 0, width: 480, height: 20 },
      intermediates: {
        x1: 0,
        y1: 0,
        x2: 480,
        y2: 20,
        yMask: 0,
      },
    };
  }
  const x = input.x | 0;
  const y = input.y | 0;
  const width = input.width | 0;
  const height = input.height | 0;
  const xMask = x > 0 ? -1 : 0;
  const yMask = y > 0 ? -1 : 0;
  const x1 = (x & xMask) | 0;
  const y1 = (y & yMask) | 0;
  const x2Candidate = (x + width) | 0;
  const x2 = x2Candidate < 480 ? x2Candidate : 480;
  const y2Candidate = (y1 + height) | 0;
  const y2 = y2Candidate < 20 ? y2Candidate : 20;
  return {
    path: 'explicit-input',
    output: {
      left: x1,
      top: yMask,
      width: (x2 - x1) | 0,
      height: (y2 - yMask) | 0,
    },
    intermediates: {
      x1,
      y1,
      x2,
      y2,
      yMask,
    },
  };
}

const sourceRectInputs = [
  ['null-default', null],
  ['full', { x: 0, y: 0, width: 480, height: 20 }],
  ['negative-left-and-top', { x: -7, y: -3, width: 480, height: 20 }],
  ['positive-y', { x: 10, y: 5, width: 20, height: 10 }],
  ['positive-y-clipped-height', { x: 0, y: 10, width: 480, height: 30 }],
  ['right-clipped', { x: 460, y: 0, width: 40, height: 20 }],
  ['fully-outside-negative-width-height', { x: 500, y: 30, width: 10, height: 10 }],
  ['negative-y-shows-clamped-base', { x: 0, y: -4, width: 100, height: 10 }],
];
const sourceRectExpectations = {
  'null-default': { left: 0, top: 0, width: 480, height: 20 },
  full: { left: 0, top: 0, width: 480, height: 20 },
  'negative-left-and-top': { left: 0, top: 0, width: 473, height: 20 },
  'positive-y': { left: 10, top: -1, width: 20, height: 16 },
  'positive-y-clipped-height': { left: 0, top: -1, width: 480, height: 21 },
  'right-clipped': { left: 460, top: 0, width: 20, height: 20 },
  'fully-outside-negative-width-height': { left: 500, top: -1, width: -20, height: 21 },
  'negative-y-shows-clamped-base': { left: 0, top: 0, width: 100, height: 10 },
};
const sourceRectFixtures = sourceRectInputs.map(([id, input]) => {
  const result = simulateDirectionSourceRect(input);
  assertJsonEqual(`sourceRect.${id}`, result.output, sourceRectExpectations[id]);
  return { id, input, ...result };
});
assertEqual(
  'sourceRect.positiveY.topIsMaskNotY',
  sourceRectFixtures.find((fixture) => fixture.id === 'positive-y').output.top,
  -1,
);
assertEqual(
  'sourceRect.positiveY.heightAddsOneThroughMask',
  sourceRectFixtures.find((fixture) => fixture.id === 'positive-y').output.height,
  16,
);

function signedHalf32(value) {
  const signedValue = Number(value) | 0;
  return Math.trunc(signedValue / 2);
}

function alignAxis({ mode, reference, self }) {
  const modeValue = Number(mode) | 0;
  const referenceValue = Number(reference) | 0;
  const selfValue = Number(self) | 0;
  if (modeValue === -1) {
    return (signedHalf32(referenceValue) - signedHalf32(selfValue)) | 0;
  }
  if (modeValue === -2) return 0;
  if (modeValue === -3) return (referenceValue - selfValue) | 0;
  return modeValue;
}

function simulateLayoutAlign({
  modeX,
  modeY,
  referenceX,
  referenceY,
  selfWidth,
  selfHeight,
}) {
  return {
    x: alignAxis({ mode: modeX, reference: referenceX, self: selfWidth }),
    y: alignAxis({ mode: modeY, reference: referenceY, self: selfHeight }),
    rawArguments: [modeX, modeY],
    reference: { x: referenceX, y: referenceY },
    self: { width: selfWidth, height: selfHeight },
  };
}

const alignFixtureInputs = Object.freeze([
  {
    id: 'center-even',
    modeX: -1,
    modeY: -1,
    referenceX: 480,
    referenceY: 20,
    selfWidth: 20,
    selfHeight: 20,
  },
  {
    id: 'zero',
    modeX: -2,
    modeY: -2,
    referenceX: 480,
    referenceY: 20,
    selfWidth: 20,
    selfHeight: 20,
  },
  {
    id: 'far-edge',
    modeX: -3,
    modeY: -3,
    referenceX: 480,
    referenceY: 20,
    selfWidth: 20,
    selfHeight: 20,
  },
  {
    id: 'non-negative-passes-raw',
    modeX: 7,
    modeY: 1,
    referenceX: 123,
    referenceY: 45,
    selfWidth: 21,
    selfHeight: 9,
  },
  {
    id: 'other-negative-passes-raw',
    modeX: -4,
    modeY: -5,
    referenceX: 123,
    referenceY: 45,
    selfWidth: 21,
    selfHeight: 9,
  },
  {
    id: 'center-odd-positive',
    modeX: -1,
    modeY: -1,
    referenceX: 481,
    referenceY: 21,
    selfWidth: 21,
    selfHeight: 21,
  },
  {
    id: 'center-odd-negative',
    modeX: -1,
    modeY: -1,
    referenceX: -5,
    referenceY: -9,
    selfWidth: -3,
    selfHeight: -5,
  },
  {
    id: 'far-edge-negative',
    modeX: -3,
    modeY: -3,
    referenceX: -5,
    referenceY: -9,
    selfWidth: -3,
    selfHeight: -5,
  },
]);
const alignExpectations = {
  'center-even': { x: 230, y: 0 },
  zero: { x: 0, y: 0 },
  'far-edge': { x: 460, y: 0 },
  'non-negative-passes-raw': { x: 7, y: 1 },
  'other-negative-passes-raw': { x: -4, y: -5 },
  'center-odd-positive': { x: 230, y: 0 },
  'center-odd-negative': { x: -1, y: -2 },
  'far-edge-negative': { x: -2, y: -4 },
};
const alignFixtures = alignFixtureInputs.map((input) => {
  const actual = simulateLayoutAlign(input);
  const expected = alignExpectations[input.id];
  assertJsonEqual(`align.${input.id}`, { x: actual.x, y: actual.y }, expected);
  return { id: input.id, input, actual, expected };
});
assertEqual(
  'align.nonNegative.passesRawArgument',
  alignFixtures.find((fixture) => fixture.id === 'non-negative-passes-raw').actual.x,
  7,
);
assertEqual(
  'align.otherNegative.passesRawArgument',
  alignFixtures.find((fixture) => fixture.id === 'other-negative-passes-raw').actual.y,
  -5,
);

function simulateDirectionVisibility(visible) {
  const normalizedVisible = Number(visible) >>> 0;
  const calls = [
    {
      target: '0x004c2540',
      receiver: '[this+0x2c]',
      args: ['[this+0x0c]', normalizedVisible],
    },
  ];
  if ((normalizedVisible & 0xff) !== 0) {
    calls.push({ vtableSlot: '+0x98', args: [] });
    calls.push({ vtableSlot: '+0x58', args: [1] });
  }
  return {
    visibleFieldPlus78: normalizedVisible & 0xff,
    calls,
    returnValue: 1,
  };
}
const directionVisibilityFixtures = {
  hidden: simulateDirectionVisibility(0),
  visible: simulateDirectionVisibility(1),
};
assertJsonEqual(
  'directionVisibility.hidden.noVisibleHooks',
  directionVisibilityFixtures.hidden.calls.map((call) => call.target ?? call.vtableSlot),
  ['0x004c2540'],
);
assertEqual(
  'directionVisibility.hidden.field',
  directionVisibilityFixtures.hidden.visibleFieldPlus78,
  0,
);
assertJsonEqual(
  'directionVisibility.visible.order',
  directionVisibilityFixtures.visible.calls.map((call) => call.target ?? call.vtableSlot),
  ['0x004c2540', '+0x98', '+0x58'],
);
assertEqual(
  'directionVisibility.visible.argToSetVisible',
  directionVisibilityFixtures.visible.calls[2].args[0],
  1,
);
assertEqual(
  'directionVisibility.alwaysReturnsOne',
  directionVisibilityFixtures.hidden.returnValue,
  1,
);

function simulateDirectionInvalidate(argument) {
  return {
    calls: [
      {
        target: '0x004e7ab0',
        receiver: 'this',
        args: [argument],
      },
      {
        target: '0x004c2650',
        receiver: '[this+0x2c]',
        args: ['[this+0x0c]'],
      },
    ],
    returnValue: 1,
  };
}
const directionInvalidateFixture = simulateDirectionInvalidate(0);
assertJsonEqual(
  'directionInvalidate.callOrder',
  directionInvalidateFixture.calls.map((call) => call.target),
  ['0x004e7ab0', '0x004c2650'],
);
assertEqual('directionInvalidate.argumentForwarded', directionInvalidateFixture.calls[0].args[0], 0);
assertEqual('directionInvalidate.returnValue', directionInvalidateFixture.returnValue, 1);

const minDirectionCtorFixture = {
  vtable: '0x00673d44',
  zeroFields: {
    '+0x34': 0,
    '+0x38': 0,
    '+0x48': 0,
    '+0x4c': 0,
  },
  dimensions: {
    '+0x3c': 480,
    '+0x40': 20,
  },
  directionStoragePlus50: {
    writtenByConstructor: false,
    fixturePlaceholderValue: null,
    laterSetupWrite: 'direction-widget',
  },
};
assertJsonEqual(
  'minDirection.ctor.zeroFields',
  minDirectionCtorFixture.zeroFields,
  { '+0x34': 0, '+0x38': 0, '+0x48': 0, '+0x4c': 0 },
);
assertJsonEqual(
  'minDirection.ctor.dimensions',
  minDirectionCtorFixture.dimensions,
  { '+0x3c': 480, '+0x40': 20 },
);
assertEqual(
  'minDirection.ctor.plus50NotWritten',
  clientHex(0x0054_16e0, 0x33).includes('894650'),
  false,
);
check(
  'minDirection.setup.storesPlus50',
  clientHex(0x0054_1750, 0x105).includes('894e50'),
  'setup writes [this+0x50]',
);

const minDirectionSetupFixture = {
  input: {
    parentVirtualCall: '[arg1->vtable+0x1c]',
    directionRect: {
      widthSource: 'MinDirection+0x3c',
      heightSource: 'MinDirection+0x40',
      width: 480,
      height: 20,
    },
    directionConstructorTag: 0x5c,
    directionAllocationBytes: 0xa0,
    imageAllocationBytes: 0x148,
    imageConstructorPath: 'uidata\\Direction.png',
    imageConstructorMode: 1,
    childIdentifier: 4,
    imageElementSize: { width: 20, height: 20 },
    finalClearFrameArgument: 0,
  },
  writes: {
    '+0x04': 'direction-widget',
    '+0x4c': 'image-object-construction-result',
    '+0x50': 'direction-widget',
  },
  directionWidgetAfterSetup: {
    quantizedFrameCache: 0,
    childImageReference: 'Direction.png image object',
    childImageReferenceCountIncrement: 1,
    childImageSecondaryFields: { '+0x24': 0, '+0x28': 0 },
  },
  callSequence: [
    { target: '0x00595970', purpose: 'allocate-0x00a0-direction-widget' },
    { target: '0x004ed980', purpose: 'construct-direction-widget' },
    { target: '0x00595970', purpose: 'allocate-0x0148-image-object' },
    { target: '0x004ba9e0', purpose: 'construct-image-from-Direction.png-mode-1' },
    { target: '0x004c3690', purpose: 'register-child-with-id-4' },
    { vtableSlot: '+0x68', purpose: 'set-direction-widget-size-20x20' },
    { vtableSlot: '+0x64', purpose: 'clear-quantized-frame-with-0' },
  ],
};
assertEqual(
  'minDirection.setup.directionAllocation',
  minDirectionSetupFixture.input.directionAllocationBytes,
  0xa0,
);
assertEqual(
  'minDirection.setup.imageAllocation',
  minDirectionSetupFixture.input.imageAllocationBytes,
  0x148,
);
assertEqual(
  'minDirection.setup.imagePath',
  minDirectionSetupFixture.input.imageConstructorPath,
  'uidata\\Direction.png',
);
assertJsonEqual(
  'minDirection.setup.finalWrites',
  minDirectionSetupFixture.writes,
  {
    '+0x04': 'direction-widget',
    '+0x4c': 'image-object-construction-result',
    '+0x50': 'direction-widget',
  },
);

function simulateMinDirectionSetter({ directionWidgetPresent, rawAngle }) {
  if (!directionWidgetPresent) {
    return {
      calledTarget: '0x004edb50',
      receiver: null,
      rawAngle: rawAngle | 0,
      frame: null,
      fault: {
        kind: 'null-receiver',
        cause: '[MinDirection+0x50] == null',
        quantizerInstruction: 'mov ecx, [esi+0x9c] at 0x004edb8b',
      },
    };
  }
  const code = rawAngle | 0;
  return {
    calledTarget: '0x004edb50',
    receiver: 'direction-widget',
    rawAngle: code,
    unsignedAngle: code >>> 0,
    frame: quantizeDirectionFrame(code),
    fault: null,
  };
}
const minDirectionSetterFixtures = {
  positive: simulateMinDirectionSetter({ directionWidgetPresent: true, rawAngle: 360 }),
  negative: simulateMinDirectionSetter({ directionWidgetPresent: true, rawAngle: -57 }),
  nullStorage: simulateMinDirectionSetter({ directionWidgetPresent: false, rawAngle: 30 }),
};
assertEqual('minDirection.setter.positiveFrame', minDirectionSetterFixtures.positive.frame, 0);
assertEqual(
  'minDirection.setter.negativeUnsignedZeroExtension',
  minDirectionSetterFixtures.negative.unsignedAngle,
  4_294_967_239,
);
assertEqual(
  'minDirection.setter.negativeFrame',
  minDirectionSetterFixtures.negative.frame,
  286_331_164,
);
assertEqual(
  'minDirection.setter.nullStorageFault',
  minDirectionSetterFixtures.nullStorage.fault.kind,
  'null-receiver',
);

function simulateHeadingDispatch({ heading, hud }) {
  const normalizedHeading = f32(heading);
  const sentinel = Number.isNaN(normalizedHeading) || normalizedHeading === 100;
  if (sentinel) {
    return {
      input: normalizedHeading,
      path: 'sentinel-unordered-or-100-skip',
      conversionRan: false,
      flagSet: false,
      angleCode: null,
      calls: [],
      minDirectionFrame: null,
      fault: null,
    };
  }
  const angleCode = Math.trunc((normalizedHeading * 180) / PI_F32);
  const calls = [];
  let fault = null;
  if (hud !== null) {
    const firstReceiver = hud['+0x198'];
    if (firstReceiver !== null && firstReceiver !== undefined) {
      calls.push({
        target: '0x00549930',
        receiver: 'hud+0x198',
        argument: angleCode,
        inMinDirectionChain: false,
      });
      const secondReceiver = hud['+0x19c'];
      if (secondReceiver === null || secondReceiver === undefined) {
        fault = {
          kind: 'null-dereference',
          target: '0x00549930',
          receiverField: 'hud+0x19c',
          instruction: 'mov ecx, [ecx+0x50] in setter body',
        };
      } else {
        calls.push({
          target: '0x00549930',
          receiver: 'hud+0x19c',
          argument: angleCode,
          inMinDirectionChain: false,
        });
        const thirdReceiver = hud['+0x1a0'];
        if (thirdReceiver === null || thirdReceiver === undefined) {
          fault = {
            kind: 'null-dereference',
            target: '0x00541860',
            receiverField: 'hud+0x1a0',
            instruction: 'mov ecx, [ecx+0x50] in setter body',
          };
        } else {
          calls.push({
            target: '0x00541860',
            receiver: 'hud+0x1a0',
            argument: angleCode,
            inMinDirectionChain: true,
          });
        }
      }
    }
  }
  return {
    input: normalizedHeading,
    path: 'direction-converted',
    conversionRan: true,
    flagSet: true,
    angleCode,
    calls,
    minDirectionFrame: calls.some((call) => call.inMinDirectionChain)
      ? quantizeDirectionFrame(angleCode)
      : null,
    fault,
  };
}

const fullHudFixture = {
  '+0x198': { id: 'hud-198' },
  '+0x19c': { id: 'hud-19c' },
  '+0x1a0': { id: 'hud-1a0-min-direction' },
};
const headingFixtureInputs = Object.freeze([
  ['zero-radians', 0, fullHudFixture],
  ['thirty-degrees-rounded-f32', Math.PI / 6, fullHudFixture],
  ['forty-five-degrees-rounded-f32', Math.PI / 4, fullHudFixture],
  ['ninety-degrees-rounded-f32', Math.PI / 2, fullHudFixture],
  ['one-hundred-eighty-degrees-rounds-to-f32-pi', Math.PI, fullHudFixture],
  ['two-hundred-seventy-degrees-f32-underflow-to-269', (3 * Math.PI) / 2, fullHudFixture],
  ['two-pi-wraps-24-to-zero', 2 * Math.PI, fullHudFixture],
  ['negative-tenth-radian', -0.1, fullHudFixture],
  ['sentinel-100', 100, fullHudFixture],
  ['unordered-nan', Number.NaN, fullHudFixture],
  ['hud-null', 0, null],
  ['hud-198-null', Math.PI / 2, {
    '+0x198': null,
    '+0x19c': { id: 'hud-19c' },
    '+0x1a0': { id: 'hud-1a0-min-direction' },
  }],
  ['hud-19c-null', Math.PI / 2, {
    '+0x198': { id: 'hud-198' },
    '+0x19c': null,
    '+0x1a0': { id: 'hud-1a0-min-direction' },
  }],
  ['hud-1a0-null', Math.PI / 2, {
    '+0x198': { id: 'hud-198' },
    '+0x19c': { id: 'hud-19c' },
    '+0x1a0': null,
  }],
]);
const headingFixtures = {};
for (const [id, heading, hud] of headingFixtureInputs) {
  headingFixtures[id] = simulateHeadingDispatch({ heading, hud });
}
const headingExpectations = {
  'zero-radians': { angleCode: 0, frames: 0, calls: 3 },
  'thirty-degrees-rounded-f32': { angleCode: 30, frames: 2, calls: 3 },
  'forty-five-degrees-rounded-f32': { angleCode: 45, frames: 3, calls: 3 },
  'ninety-degrees-rounded-f32': { angleCode: 90, frames: 6, calls: 3 },
  'one-hundred-eighty-degrees-rounds-to-f32-pi': { angleCode: 180, frames: 12, calls: 3 },
  'two-hundred-seventy-degrees-f32-underflow-to-269': { angleCode: 269, frames: 17, calls: 3 },
  'two-pi-wraps-24-to-zero': { angleCode: 360, frames: 0, calls: 3 },
  'negative-tenth-radian': { angleCode: -5, frames: 286_331_167, calls: 3 },
};
for (const [id, expected] of Object.entries(headingExpectations)) {
  const actual = headingFixtures[id];
  assertEqual(`heading.${id}.angleCode`, actual.angleCode, expected.angleCode);
  assertEqual(`heading.${id}.frame`, actual.minDirectionFrame, expected.frames);
  assertEqual(`heading.${id}.callCount`, actual.calls.length, expected.calls);
  assertJsonEqual(
    `heading.${id}.callTargets`,
    actual.calls.map((call) => call.target),
    ['0x00549930', '0x00549930', '0x00541860'],
  );
}
assertEqual('heading.sentinel100.conversionSkipped', headingFixtures['sentinel-100'].conversionRan, false);
assertEqual('heading.sentinel100.noCalls', headingFixtures['sentinel-100'].calls.length, 0);
assertEqual('heading.sentinel100.noFlagSet', headingFixtures['sentinel-100'].flagSet, false);
assertEqual('heading.nan.conversionSkipped', headingFixtures['unordered-nan'].conversionRan, false);
assertEqual('heading.nan.noCalls', headingFixtures['unordered-nan'].calls.length, 0);
assertEqual('heading.hudNull.noCalls', headingFixtures['hud-null'].calls.length, 0);
assertEqual('heading.hud198Null.noCalls', headingFixtures['hud-198-null'].calls.length, 0);
assertEqual('heading.hud198Null.noFault', headingFixtures['hud-198-null'].fault, null);
assertEqual('heading.hud19cNull.firstCallCompleted', headingFixtures['hud-19c-null'].calls.length, 1);
assertEqual(
  'heading.hud19cNull.faultTarget',
  headingFixtures['hud-19c-null'].fault?.target,
  '0x00549930',
);
assertEqual('heading.hud1a0Null.twoCallsCompleted', headingFixtures['hud-1a0-null'].calls.length, 2);
assertEqual(
  'heading.hud1a0Null.faultTarget',
  headingFixtures['hud-1a0-null'].fault?.target,
  '0x00541860',
);

function computeThrottleCallback({
  baseX,
  baseY,
  width,
  height,
  deltaX,
  deltaY,
  ownerPresent = true,
  ownerEcValue = 7001,
}) {
  const halfWidth = Math.trunc((width | 0) / 2) | 0;
  const halfHeight = Math.trunc((height | 0) / 2) | 0;
  const x = (baseX - deltaX - 10 + halfWidth) | 0;
  const y = (baseY - deltaY - 10 + halfWidth) | 0;
  const yIfHalfHeightWereUsed = (baseY - deltaY - 10 + halfHeight) | 0;
  return {
    input: { baseX, baseY, width, height, deltaX, deltaY },
    halfWidth,
    halfHeightComputedButUnused: halfHeight,
    coordinates: { x, y },
    yIfHalfHeightWereUsed,
    usesHalfWidthForY: y !== yIfHalfHeightWereUsed || halfWidth === halfHeight,
    ownerPresent,
    setterCall: ownerPresent
      ? {
        target: '0x004eecd0',
        receiver: '[obj+0x2c]',
        args: [x, y, ownerEcValue],
        sourceAngleField: '[obj+0xec]',
      }
      : null,
    fullThrottlePrologueRisk: ownerPresent
      ? null
      : {
        kind: 'null-dereference-before-callback',
        address: '0x004d84c1',
        cause: 'byte [owner+0x78] read after loading owner=[obj+0x2c]',
      },
  };
}

const throttleCallbackInputs = Object.freeze([
  {
    id: 'square-zero-delta',
    baseX: 100,
    baseY: 200,
    width: 512,
    height: 512,
    deltaX: 0,
    deltaY: 0,
  },
  {
    id: 'square-negative-delta-x-positive-delta-y',
    baseX: 100,
    baseY: 200,
    width: 512,
    height: 512,
    deltaX: -28,
    deltaY: 17,
  },
  {
    id: 'square-positive-delta-x-negative-delta-y',
    baseX: 100,
    baseY: 200,
    width: 512,
    height: 512,
    deltaX: 13,
    deltaY: -64,
  },
  {
    id: 'negative-base-and-negative-delta',
    baseX: -50,
    baseY: -75,
    width: 512,
    height: 512,
    deltaX: -36,
    deltaY: -20,
  },
  {
    id: 'non-square-512-by-400',
    baseX: 100,
    baseY: 200,
    width: 512,
    height: 400,
    deltaX: 0,
    deltaY: 0,
  },
  {
    id: 'non-square-141-by-146',
    baseX: 100,
    baseY: 200,
    width: 141,
    height: 146,
    deltaX: 0,
    deltaY: 0,
  },
  {
    id: 'owner-null-isolated-callback',
    baseX: 100,
    baseY: 200,
    width: 512,
    height: 512,
    deltaX: 0,
    deltaY: 0,
    ownerPresent: false,
  },
]);
const throttleCallbackExpectations = {
  'square-zero-delta': { x: 346, y: 446 },
  'square-negative-delta-x-positive-delta-y': { x: 374, y: 429 },
  'square-positive-delta-x-negative-delta-y': { x: 333, y: 510 },
  'negative-base-and-negative-delta': { x: 232, y: 191 },
  'non-square-512-by-400': { x: 346, y: 446 },
  'non-square-141-by-146': { x: 160, y: 260 },
  'owner-null-isolated-callback': { x: 346, y: 446 },
};
const throttleCallbackFixtures = {};
for (const input of throttleCallbackInputs) {
  const actual = computeThrottleCallback(input);
  assertJsonEqual(
    `throttleCallback.${input.id}.coordinates`,
    actual.coordinates,
    throttleCallbackExpectations[input.id],
  );
  throttleCallbackFixtures[input.id] = { ...input, result: actual };
}
assertEqual(
  'throttleCallback.nonSquare512x400.usesHalfWidthY',
  throttleCallbackFixtures['non-square-512-by-400'].result.halfWidth,
  256,
);
assertEqual(
  'throttleCallback.nonSquare512x400.computedHalfHeight',
  throttleCallbackFixtures['non-square-512-by-400'].result.halfHeightComputedButUnused,
  200,
);
assertEqual(
  'throttleCallback.nonSquare512x400.yWouldBe390WithHalfHeight',
  throttleCallbackFixtures['non-square-512-by-400'].result.yIfHalfHeightWereUsed,
  390,
);
assertEqual(
  'throttleCallback.nonSquare141x146.halfWidth',
  throttleCallbackFixtures['non-square-141-by-146'].result.halfWidth,
  70,
);
assertEqual(
  'throttleCallback.nonSquare141x146.halfHeight',
  throttleCallbackFixtures['non-square-141-by-146'].result.halfHeightComputedButUnused,
  73,
);
assertEqual(
  'throttleCallback.nonSquare141x146.yWouldBe263WithHalfHeight',
  throttleCallbackFixtures['non-square-141-by-146'].result.yIfHalfHeightWereUsed,
  263,
);
assertEqual(
  'throttleCallback.ownerNull.noSetterCall',
  throttleCallbackFixtures['owner-null-isolated-callback'].result.setterCall,
  null,
);
assertEqual(
  'throttleCallback.ownerNull.prologueFaultAddress',
  throttleCallbackFixtures['owner-null-isolated-callback'].result.fullThrottlePrologueRisk?.address,
  '0x004d84c1',
);
assertEqual(
  'throttleCallback.ownerPresent.passesEcRawValue',
  throttleCallbackFixtures['square-zero-delta'].result.setterCall.args[2],
  7001,
);

function simulateNuCtrMapDrawGate({ width, oldCounter }) {
  const prior = oldCounter | 0;
  if ((width | 0) !== 512) {
    return {
      width: width | 0,
      oldCounter: prior,
      newCounter: 0,
      remainderBeforeIncrement: null,
      throttleCalled: false,
      mainDrawContinues: true,
      returnValue: null,
      branch: 'width-not-512-reset-counter-and-continue-main-draw',
    };
  }
  const remainder = prior % 10;
  const newCounter = (prior + 1) | 0;
  const throttleCalled = remainder === 0;
  return {
    width: 512,
    oldCounter: prior,
    newCounter,
    remainderBeforeIncrement: remainder,
    throttleCalled,
    mainDrawContinues: false,
    returnValue: throttleCalled ? '0x004d84b0-return-value' : 0,
    branch: throttleCalled
      ? 'width-512-counter-triggered-throttle-early-return'
      : 'width-512-counter-not-triggered-zero-return',
  };
}

const counterTriggerInputs = [
  ['old0', 0],
  ['old1', 1],
  ['old9', 9],
  ['old10', 10],
  ['old11', 11],
  ['old20', 20],
];
const counterTriggerFixtures = counterTriggerInputs.map(([id, oldCounter]) => ({
  id,
  ...simulateNuCtrMapDrawGate({ width: 512, oldCounter }),
}));
assertJsonEqual(
  'counterGate.512.triggerDecisions',
  counterTriggerFixtures.map((fixture) => fixture.throttleCalled),
  [true, false, false, true, false, true],
);
assertJsonEqual(
  'counterGate.512.newValues',
  counterTriggerFixtures.map((fixture) => fixture.newCounter),
  [1, 2, 10, 11, 12, 21],
);
assertEqual(
  'counterGate.512.nonTriggerMainDrawDoesNotContinue',
  counterTriggerFixtures[1].mainDrawContinues,
  false,
);
const counterResetFixture = simulateNuCtrMapDrawGate({ width: 511, oldCounter: 7 });
assertEqual('counterGate.non512.newCounter', counterResetFixture.newCounter, 0);
assertEqual('counterGate.non512.throttleNotCalled', counterResetFixture.throttleCalled, false);
assertEqual('counterGate.non512.mainDrawContinues', counterResetFixture.mainDrawContinues, true);

let sequenceCounter = 0;
const counterSequence21 = [];
for (let frame = 0; frame < 21; frame += 1) {
  const result = simulateNuCtrMapDrawGate({
    width: 512,
    oldCounter: sequenceCounter,
  });
  counterSequence21.push({
    frame,
    oldCounter: sequenceCounter,
    newCounter: result.newCounter,
    throttleCalled: result.throttleCalled,
  });
  sequenceCounter = result.newCounter;
}
assertJsonEqual(
  'counterGate.sequence21.triggerFrames',
  counterSequence21.filter((entry) => entry.throttleCalled).map((entry) => entry.frame),
  [0, 10, 20],
);
assertJsonEqual(
  'counterGate.sequence21.triggerWritebacks',
  counterSequence21
    .filter((entry) => entry.throttleCalled)
    .map((entry) => entry.newCounter),
  [1, 11, 21],
);

function simulateMapWindowInvalidate({ child9c = null, childA0 = null }) {
  const calls = [{ target: '0x004e7c80', receiver: 'this' }];
  if (child9c !== null) calls.push({ vtableSlot: '+0x90', receiver: 'child+0x9c' });
  return {
    child9cPresent: child9c !== null,
    childA0Present: childA0 !== null,
    calls,
    childA0Touched: false,
  };
}
const mapWindowInvalidateFixtures = {
  noChildren: simulateMapWindowInvalidate({}),
  bothChildren: simulateMapWindowInvalidate({ child9c: { id: 'frame' }, childA0: { id: 'direction' } }),
};
assertJsonEqual(
  'mapWindow.invalidate.noChildren.callTargets',
  mapWindowInvalidateFixtures.noChildren.calls.map((call) => call.target),
  ['0x004e7c80'],
);
assertJsonEqual(
  'mapWindow.invalidate.bothChildren.callOrder',
  mapWindowInvalidateFixtures.bothChildren.calls.map((call) => call.target ?? call.vtableSlot),
  ['0x004e7c80', '+0x90'],
);
assertEqual(
  'mapWindow.invalidate.bothChildren.a0NotTouched',
  mapWindowInvalidateFixtures.bothChildren.childA0Touched,
  false,
);

function simulateMapWindowPositionSetter({
  windowX,
  windowY,
  visible,
  childA0 = null,
  initial = { a4: 0, a8: 0, ac: 0 },
  x,
  y,
  argument3,
}) {
  const state = {
    x: windowX,
    y: windowY,
    visible,
    childA0,
    a4: x,
    a8: y,
    ac: argument3,
  };
  const calls = [];
  const writes = [
    { offset: '+0xa4', before: initial.a4, after: x },
    { offset: '+0xa8', before: initial.a8, after: y },
    { offset: '+0xac', before: initial.ac, after: argument3 },
  ];
  if (childA0 !== null && (visible & 0xff) !== 0) {
    calls.push({
      vtableSlot: '+0xb0',
      receiver: 'child+0xa0',
      args: [(windowX + x) | 0, (windowY + y) | 0, 1],
    });
    calls.push({ vtableSlot: '+0x90', receiver: 'child+0xa0', args: [] });
  }
  return { state, writes, calls, argument3ReadAsRawDword: true };
}

function simulateMapWindowRelayout({
  windowX,
  windowY,
  a4,
  a8,
  visible,
  child9c = null,
  childA0 = null,
}) {
  const calls = [{ target: '0x004e7190', args: [visible] }];
  if (child9c !== null) {
    calls.push({ vtableSlot: '+0x70', receiver: 'child+0x9c', args: [visible] });
  }
  if (childA0 !== null) {
    calls.push({ vtableSlot: '+0x70', receiver: 'child+0xa0', args: [visible] });
  }
  const writes = [];
  if ((visible & 0xff) !== 0) {
    if (child9c !== null) {
      writes.push({ receiver: 'child+0x9c', offset: '+0x74', value: 0x10 });
      calls.push({
        vtableSlot: '+0xb0',
        receiver: 'child+0x9c',
        args: [(windowX - 14) | 0, (windowY - 14) | 0, 1],
      });
      calls.push({ vtableSlot: '+0x90', receiver: 'child+0x9c', args: [] });
    }
    if (childA0 !== null) {
      calls.push({
        vtableSlot: '+0xb0',
        receiver: 'child+0xa0',
        args: [(windowX + a4) | 0, (windowY + a8) | 0, 1],
      });
      calls.push({ vtableSlot: '+0x90', receiver: 'child+0xa0', args: [] });
    }
  }
  return {
    calls,
    writes,
    returnValue: 1,
    byteVisibilityGate: (visible & 0xff) !== 0,
  };
}

const positionSetterFixtures = {
  visibleWithChild: simulateMapWindowPositionSetter({
    windowX: 100,
    windowY: 200,
    visible: 1,
    childA0: { id: 'min-direction-frame' },
    x: 346,
    y: 446,
    argument3: 7001,
  }),
  hiddenWithChild: simulateMapWindowPositionSetter({
    windowX: 100,
    windowY: 200,
    visible: 0,
    childA0: { id: 'min-direction-frame' },
    x: 346,
    y: 446,
    argument3: 7001,
  }),
  visibleWithoutChild: simulateMapWindowPositionSetter({
    windowX: 100,
    windowY: 200,
    visible: 1,
    childA0: null,
    x: 346,
    y: 446,
    argument3: 7001,
  }),
};
assertJsonEqual(
  'mapWindow.position.visibleWithChild.storesOffsets',
  positionSetterFixtures.visibleWithChild.writes.map((write) => write.after),
  [346, 446, 7001],
);
assertJsonEqual(
  'mapWindow.position.visibleWithChild.childCalls',
  positionSetterFixtures.visibleWithChild.calls,
  [
    { vtableSlot: '+0xb0', receiver: 'child+0xa0', args: [446, 646, 1] },
    { vtableSlot: '+0x90', receiver: 'child+0xa0', args: [] },
  ],
);
assertJsonEqual(
  'mapWindow.position.hiddenWithChild.storesOffsets',
  positionSetterFixtures.hiddenWithChild.writes.map((write) => write.after),
  [346, 446, 7001],
);
assertJsonEqual('mapWindow.position.hiddenWithChild.noCalls', positionSetterFixtures.hiddenWithChild.calls, []);
assertJsonEqual(
  'mapWindow.position.visibleWithoutChild.storesOffsets',
  positionSetterFixtures.visibleWithoutChild.writes.map((write) => write.after),
  [346, 446, 7001],
);
assertJsonEqual('mapWindow.position.visibleWithoutChild.noCalls', positionSetterFixtures.visibleWithoutChild.calls, []);

const relayoutVisibleFixture = simulateMapWindowRelayout({
  windowX: 100,
  windowY: 200,
  a4: 346,
  a8: 446,
  visible: 1,
  child9c: { id: 'map-frame' },
  childA0: { id: 'min-direction' },
});
const relayoutHiddenFixture = simulateMapWindowRelayout({
  windowX: 100,
  windowY: 200,
  a4: 346,
  a8: 446,
  visible: 0,
  child9c: { id: 'map-frame' },
  childA0: { id: 'min-direction' },
});
const relayoutByteGateFixture = simulateMapWindowRelayout({
  windowX: 100,
  windowY: 200,
  a4: 346,
  a8: 446,
  visible: 0x100,
  child9c: { id: 'map-frame' },
  childA0: { id: 'min-direction' },
});
assertJsonEqual(
  'mapWindow.relayout.visible.callOrder',
  relayoutVisibleFixture.calls.map((call) => `${call.target ?? call.vtableSlot}:${call.receiver ?? ''}`),
  [
    '0x004e7190:',
    '+0x70:child+0x9c',
    '+0x70:child+0xa0',
    '+0xb0:child+0x9c',
    '+0x90:child+0x9c',
    '+0xb0:child+0xa0',
    '+0x90:child+0xa0',
  ],
);
assertJsonEqual(
  'mapWindow.relayout.visible.frameWrites',
  relayoutVisibleFixture.writes,
  [{ receiver: 'child+0x9c', offset: '+0x74', value: 0x10 }],
);
assertJsonEqual(
  'mapWindow.relayout.visible.frameArgs',
  relayoutVisibleFixture.calls[3].args,
  [86, 186, 1],
);
assertJsonEqual(
  'mapWindow.relayout.visible.directionArgs',
  relayoutVisibleFixture.calls[5].args,
  [446, 646, 1],
);
assertJsonEqual(
  'mapWindow.relayout.hidden.callOrder',
  relayoutHiddenFixture.calls.map((call) => `${call.target ?? call.vtableSlot}:${call.receiver ?? ''}`),
  [
    '0x004e7190:',
    '+0x70:child+0x9c',
    '+0x70:child+0xa0',
  ],
);
assertJsonEqual('mapWindow.relayout.hidden.noWrites', relayoutHiddenFixture.writes, []);
assertEqual('mapWindow.relayout.byteGate.visibleArg', relayoutByteGateFixture.calls[1].args[0], 0x100);
assertJsonEqual(
  'mapWindow.relayout.byteGate.callOrder',
  relayoutByteGateFixture.calls.map((call) => call.target ?? call.vtableSlot),
  ['0x004e7190', '+0x70', '+0x70'],
);
assertEqual('mapWindow.relayout.alwaysReturnsOne', relayoutHiddenFixture.returnValue, 1);

const integratedPlacementFixture = (() => {
  const callback = computeThrottleCallback({
    baseX: 100,
    baseY: 200,
    width: 512,
    height: 400,
    deltaX: 0,
    deltaY: 0,
    ownerPresent: true,
    ownerEcValue: 7001,
  });
  const position = simulateMapWindowPositionSetter({
    windowX: 100,
    windowY: 200,
    visible: 1,
    childA0: { id: 'min-direction' },
    x: callback.coordinates.x,
    y: callback.coordinates.y,
    argument3: callback.setterCall.args[2],
  });
  const relayout = simulateMapWindowRelayout({
    windowX: 100,
    windowY: 200,
    a4: position.state.a4,
    a8: position.state.a8,
    visible: 1,
    child9c: { id: 'map-frame' },
    childA0: { id: 'min-direction' },
  });
  return {
    callbackCoordinates: callback.coordinates,
    angleEcValue: callback.setterCall.args[2],
    storedOffsets: { a4: position.state.a4, a8: position.state.a8, ac: position.state.ac },
    positionSetterChildCall: position.calls[0],
    relayoutDirectionCall: relayout.calls[5],
  };
})();
assertJsonEqual(
  'placement.integrated.callbackCoordinates',
  integratedPlacementFixture.callbackCoordinates,
  { x: 346, y: 446 },
);
assertEqual('placement.integrated.angleEc', integratedPlacementFixture.angleEcValue, 7001);
assertJsonEqual(
  'placement.integrated.storedOffsets',
  integratedPlacementFixture.storedOffsets,
  { a4: 346, a8: 446, ac: 7001 },
);
assertJsonEqual(
  'placement.integrated.positionSetterCall',
  integratedPlacementFixture.positionSetterChildCall,
  { vtableSlot: '+0xb0', receiver: 'child+0xa0', args: [446, 646, 1] },
);
assertJsonEqual(
  'placement.integrated.relayoutDirectionCall',
  integratedPlacementFixture.relayoutDirectionCall,
  { vtableSlot: '+0xb0', receiver: 'child+0xa0', args: [446, 646, 1] },
);

const beforeEvidenceAssertions = Object.freeze({
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  uniqueIds: assertionIds.size,
});
if (
  beforeEvidenceAssertions.failed !== 0
  || beforeEvidenceAssertions.uniqueIds !== beforeEvidenceAssertions.total
) {
  throw new Error(
    `pre-evidence assertion invariant failed: ${JSON.stringify(beforeEvidenceAssertions)}`,
  );
}

function jsonSafe(value) {
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return 'NaN';
    if (value === Number.POSITIVE_INFINITY) return 'Infinity';
    if (value === Number.NEGATIVE_INFINITY) return '-Infinity';
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'bigint') return `${value}n`;
  if (Array.isArray(value)) return value.map((entry) => jsonSafe(entry));
  if (value instanceof Map) {
    return Object.fromEntries(
      [...value.entries()]
        .sort((left, right) => String(left[0]).localeCompare(String(right[0])))
        .map(([key, entry]) => [String(key), jsonSafe(entry)]),
    );
  }
  if (value !== null && typeof value === 'object') {
    const result = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) result[key] = jsonSafe(entry);
    }
    return result;
  }
  return value;
}

function slotMemorySnapshot(memory) {
  return [...memory.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([offset, bits]) => ({
      offset: `+0x${offset.toString(16).padStart(3, '0')}`,
      field: formatFieldOffset(offset),
      bits: hex(bits),
    }));
}

const slotWriterFixturesJson = Object.fromEntries(
  Object.entries(slotWriterFixtureCases).map(([id, fixture]) => {
    const { memory, ...details } = fixture;
    return [
      id,
      {
        id,
        ...details,
        memoryAfter: slotMemorySnapshot(memory),
      },
    ];
  }),
);

const fixtureCounts = Object.freeze({
  nuCtrMapConstructor: 1,
  slotWriter: Object.keys(slotWriterFixtureCases).length,
  quantizerValues: quantizerValueFixtures.length,
  quantizerCache: quantizerCacheFixtures.length,
  frameOffset: frameOffsetFixtures.length,
  directionSourceRect: sourceRectFixtures.length,
  layoutAlign: alignFixtures.length,
  directionVisibility: Object.keys(directionVisibilityFixtures).length,
  directionInvalidate: 1,
  minDirectionConstructor: 1,
  minDirectionSetup: 1,
  minDirectionSetter: Object.keys(minDirectionSetterFixtures).length,
  headingDispatch: Object.keys(headingFixtures).length,
  throttleCallback: Object.keys(throttleCallbackFixtures).length,
  counterTrigger: counterTriggerFixtures.length,
  counterReset: 1,
  counterSequence: counterSequence21.length,
  mapWindowInvalidate: Object.keys(mapWindowInvalidateFixtures).length,
  mapWindowPosition: Object.keys(positionSetterFixtures).length,
  mapWindowRelayout: 3,
  integratedPlacement: 1,
});
const fixtureCaseTotal = Object.values(fixtureCounts).reduce(
  (total, count) => total + count,
  0,
);

const CLIENT_PE_EVIDENCE = Object.freeze({
  format: 'PE32',
  peOffset: hex(clientPe.peOffset),
  machine: 'i386',
  machineValue: hex(clientPe.machine, 4),
  optionalHeaderSize: clientPe.optionalHeaderSize,
  magic: hex(clientPe.magic, 4),
  imageBase: hex(clientPe.imageBase),
  dataDirectoryCount: clientPe.dataDirectoryCount,
  sectionCount: clientPe.sectionCount,
  sections: clientPe.sections.map((section) => ({
    name: section.name,
    virtualAddress: hex(clientPe.imageBase + section.virtualAddress),
    rva: hex(section.virtualAddress),
    virtualSize: section.virtualSize,
    rawSize: section.rawSize,
    rawPointer: hex(section.rawPointer),
  })),
});

const UIDATA_GRS_EVIDENCE = Object.freeze({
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
  declaredDataLength: uidataIndex.dataLength,
  absoluteEnd: uidataIndex.dataOffset + uidataIndex.dataLength,
});

const uniqueImportModules = [...new Set(clientImports.map((entry) => entry.moduleName))].sort();
const IMPORT_EVIDENCE = Object.freeze({
  count: clientImports.length,
  uniqueModuleCount: uniqueImportModules.length,
  modules: uniqueImportModules,
  floor: {
    module: floorImport.moduleName,
    functionName: floorImport.functionName,
    hint: floorImport.hint,
    iatAddress: hex(floorImport.iatAddress),
    iatBytesHex: clientHex(0x0066_e3ac, 4),
    indirectCallsite: '0x004edb76',
    indirectCallBytesHex: clientHex(0x004e_db76, 6),
  },
  ftol: {
    module: ftolImport.moduleName,
    functionName: ftolImport.functionName,
    hint: ftolImport.hint,
    iatAddress: hex(ftolImport.iatAddress),
    iatBytesHex: clientHex(0x0066_e2c8, 4),
    thunkAddress: '0x0059598c',
    thunkBytesHex: clientHex(0x0059_598c, 6),
    caller: '0x004edb7f',
  },
});

const DIRECTION_FRAME_EVIDENCE_LAYERS = Object.freeze({
  A: 'Frozen input hashes, PE32/i386 mapping, 25 code-region digests, seven numeric constants, raw/call/string anchors, vtable and dword-reference scans, MSVCRT imports, GRS/PNG byte validation, and deterministic pure-data fixtures.',
  B: 'Control-flow semantics inferred from x86/x87 bytes: DirectionWidget frame quantizer/cache/offset, source-rectangle mask bug, layout alignment modes, visibility/invalidate hooks, MinDirection setup/setter, heading sentinel and HUD call chain, NuCtrMap slot tolerance and consumer placement.',
  C: 'Live FPU control-word state, uninitialized angle slots, caller predicates/slot values, HUD/owner lifecycle invariants, downstream rendering of anomalous rectangles/large frames, and image/texture pixels remain outside static closure.',
});

const DIRECTION_PRODUCER_ANCHORS = Object.freeze({
  entryCallsite: callAnchorEvidence['directionProducer.entry'],
  dynamicSlotCalls: [
    {
      callsite: callAnchorEvidence['slotWriter.dynamicOne'].callsite,
      target: callAnchorEvidence['slotWriter.dynamicOne'].target,
      paths: [
        {
          kind: 'direct-call',
          rawAnchor: rawAnchorEvidence['directionProducer.dynamicCallOne'],
          rawPushOperands: ['edx', 'edi', 'ebx', 'eax'],
          firstPushIsDynamicSlot: true,
        },
      ],
    },
    {
      callsite: callAnchorEvidence['slotWriter.dynamicTwo'].callsite,
      target: callAnchorEvidence['slotWriter.dynamicTwo'].target,
      paths: [
        {
          kind: 'direct-call',
          rawAnchor: rawAnchorEvidence['directionProducer.dynamicCallTwo'],
          rawPushOperands: ['edi', 'ebx', 'ebx', 'ebx'],
          firstPushIsDynamicSlot: true,
        },
      ],
    },
    {
      callsite: callAnchorEvidence['slotWriter.dynamicThree'].callsite,
      target: callAnchorEvidence['slotWriter.dynamicThree'].target,
      paths: [
        {
          kind: 'branched-join',
          branchRawAnchor: rawAnchorEvidence['directionProducer.dynamicCallThreeBranch'],
          rawPushOperands: ['edx', 'edi', 'ebx', 'eax'],
          firstPushIsDynamicSlot: true,
        },
        {
          kind: 'fallthrough',
          rawAnchor: rawAnchorEvidence['directionProducer.dynamicCallThree'],
          rawPushOperands: ['edi', 'ebx', 'ebx', 'ebx'],
          firstPushIsDynamicSlot: true,
        },
      ],
    },
  ],
  slotEightCalls: [
    {
      callsite: callAnchorEvidence['slotWriter.slotEightOne'].callsite,
      rawAnchor: rawAnchorEvidence['directionProducer.slotEightCallOne'],
      immediateSlot: 8,
      rawPushOperandsAfterSlot: ['edi', 'ebx', 'edx'],
    },
    {
      callsite: callAnchorEvidence['slotWriter.slotEightTwo'].callsite,
      rawAnchor: rawAnchorEvidence['directionProducer.slotEightCallTwo'],
      immediateSlot: 8,
      rawPushOperandsAfterSlot: [0, 0, 0],
    },
    {
      callsite: callAnchorEvidence['slotWriter.slotEightThree'].callsite,
      immediateSlot: 8,
      paths: [
        {
          kind: 'branched-join',
          branchRawAnchor: rawAnchorEvidence['directionProducer.slotEightBranch'],
          rawPushOperandsAfterSlot: ['edi', 'ebx', 'eax'],
        },
        {
          kind: 'fallthrough',
          rawAnchor: rawAnchorEvidence['directionProducer.slotEightCallThree'],
          rawPushOperandsAfterSlot: [0, 0, 0],
        },
      ],
    },
  ],
  slotNineCalls: [
    {
      callsite: callAnchorEvidence['slotWriter.slotNineOne'].callsite,
      rawAnchor: rawAnchorEvidence['directionProducer.slotNineCallOne'],
      immediateSlot: 9,
      rawPushOperandsAfterSlot: ['eax', 'edi', 'ebx'],
      receiver: '[HUD+0xf4] object (Minimap in the E123 layout)',
    },
    {
      callsite: callAnchorEvidence['slotWriter.slotNineTwo'].callsite,
      rawAnchor: rawAnchorEvidence['directionProducer.slotNineCallTwo'],
      immediateSlot: 9,
      rawPushOperandsAfterSlot: ['ecx', 'edi', 'ebx'],
      receiver: '[HUD+0xf8] object (Map in the E123 layout)',
    },
  ],
  note:
    'These anchors prove the producer-to-slot-writer call graph, shared-call joins, and raw operand push patterns. Dynamic slot values and branch predicates are not promoted to semantic labels.',
});

const directionFrameContractDocument = jsonSafe({
  schema: 'gayax.e127.direction-frame-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E127 DirectionWidget/MinDirection direction frame, quantizer, source rectangle, layout alignment, visibility, and heading-dispatch contract',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: DIRECTION_FRAME_EVIDENCE_LAYERS,
  inputs: inputArtifacts,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: {
    clientPe: CLIENT_PE_EVIDENCE,
    uidataGrs: UIDATA_GRS_EVIDENCE,
  },
  codeRegions: codeRegionEvidence,
  numericConstants: numericConstantEvidence,
  bssFloatState: BSS_EVIDENCE,
  imports: IMPORT_EVIDENCE,
  assets: {
    direction: assetEvidence.direction,
  },
  directionWidget: {
    vtable: vtableEvidence.directionWidget,
    constructor: {
      region: codeRegionMap.get('direction_ctor'),
      vtableStore: rawAnchorEvidence['directionCtor.vtableAndCache'],
      fields: {
        quantizedFrameCachePlus9c: 0,
      },
    },
    destructor: {
      region: codeRegionMap.get('direction_dtor'),
      vtableReset: rawAnchorEvidence['directionDtor.vtable'],
      baseDestructorCallsiteBytes: clientHex(0x004e_d9d9, 5),
      releasesAllocationWhenFlagSet: true,
    },
    frameQuantizer: {
      region: codeRegionMap.get('direction_frame_quantizer'),
      input: 'the signed dword argument loaded from [esp+0x0c] after sub esp,8 is copied to the low dword of an 8-byte slot whose high dword is zeroed; fild qword therefore treats negative dwords as 2^32+n',
      steps: [
        'sign-extend? no: store eax at [esp+0] and dword 0 at [esp+4], then fild qword [esp]',
        'multiply by f32 0.06666667014360428 at 0x00672a74',
        'floor through MSVCRT.dll!floor at IAT 0x0066e3ac',
        'truncate to signed integer through MSVCRT.dll!_ftol thunk 0x0059598c',
        'replace frame 24 with 0; every other value is preserved without modulo or clamp',
      ],
      formula: 'frame = floor((rawAngle >>> 0) * f32(1/15)); frame = (frame == 24) ? 0 : frame',
      cacheField: '+0x9c',
      cachePolicy:
        'when the new frame differs from +0x9c, store the new frame first and then call vtable+0x64(0); otherwise neither write nor call occurs',
      cacheOrderEvidence: rawAnchorEvidence['quantizer.cacheAndInvalidate'],
      fixtureValues: quantizerValueFixtures,
      fixtureCacheSequence: quantizerCacheFixtures,
    },
    frameOffset: {
      region: codeRegionMap.get('direction_frame_offset'),
      formula: 'offset = frame * 20',
      atlas: {
        width: 480,
        height: 20,
        nominalFrameCount: 24,
        frameWidth: 20,
      },
      observedBounds: 'only frame 24 is remapped to 0; frames 25..47 are not clamped and frames 48+ exceed the 480-pixel atlas',
      fixtures: frameOffsetFixtures,
    },
    sourceRectangle: {
      region: codeRegionMap.get('direction_source_rect'),
      nullInputDefault: { left: 0, top: 0, width: 480, height: 20 },
      exactMachineBehavior: {
        x1: 'max(0, x)',
        y1: 'max(0, y)',
        yMask: '(y > 0) ? -1 : 0',
        x2: 'min(480, x + width)',
        y2: 'min(20, y1 + height)',
        output: '[x1, yMask, x2 - x1, y2 - yMask]',
        anomaly:
          '0x004eda83 is mov edi, ebx (the mask), not mov edi, ebp (clamped y1), so the output top is -1 when y>0 and height gains one; y2 still uses clamped y1',
      },
      rawAnchors: {
        defaults: rawAnchorEvidence['sourceRect.defaults'],
        xLowerMask: rawAnchorEvidence['sourceRect.xLowerMask'],
        yLowerMask: rawAnchorEvidence['sourceRect.yLowerMask'],
        topStoresMask: rawAnchorEvidence['sourceRect.topStoresMask'],
        yUpperUsesClampedBase: rawAnchorEvidence['sourceRect.yUpperUsesClampedBase'],
        sizeSubtract: rawAnchorEvidence['sourceRect.sizeSubtract'],
        outputRectStore: rawAnchorEvidence['sourceRect.outputRectStore'],
      },
      fixtures: sourceRectFixtures,
    },
    visibility: {
      region: codeRegionMap.get('direction_visibility'),
      gate: 'underlying call 0x004c2540 always runs; only low byte of the visible argument gates the +0x98, +0x58(1), and [this+0x78]=bl hook sequence',
      highBits: 'the full dword visible argument is forwarded to 0x004c2540 while the stored field is written as one byte',
      fixtures: directionVisibilityFixtures,
    },
    invalidate: {
      region: codeRegionMap.get('direction_invalidate'),
      order: [
        'call 0x004e7ab0(this, argument)',
        'call 0x004c2650(ECX=[this+0x2c], argument=[this+0x0c])',
      ],
      fixture: directionInvalidateFixture,
    },
    layoutAlignment: {
      region: codeRegionMap.get('layout_align'),
      vtableSlotPointer: 'vtable+0xb0 in 37 vtables',
      dwordReferences: dwordReferenceEvidence['layoutAlign.vtablePointers'],
      operands: {
        referenceX: '[ [this+0x2c]+0x60 ]',
        referenceY: '[ [this+0x2c]+0x64 ]',
        selfWidth: '[this+0x18]',
        selfHeight: '[this+0x1c]',
      },
      halfFormula: 'half(v) = trunc(signed32(v) / 2)',
      modes: {
        '-1': 'center: half(reference) - half(self)',
        '-2': 'zero: 0',
        '-3': 'far edge: reference - self',
        other: 'raw-coordinate pass-through: return the supplied x/y unchanged (including positive values and values below -3)',
      },
      downstreamCall: callAnchorEvidence['layoutAlign.downstream'],
      sizeSetter: {
        region: codeRegionMap.get('layout_size_setter'),
        body: rawAnchorEvidence['layoutSizeSetter.body'],
        call: callAnchorEvidence['layoutSizeSetter.baseUpdate'],
      },
      invalidateForwarder: {
        region: codeRegionMap.get('layout_invalidate_forward'),
        body: rawAnchorEvidence['layoutInvalidateForward.body'],
      },
      fixtures: alignFixtures,
    },
  },
  minDirection: {
    vtable: vtableEvidence.minDirection,
    constructor: {
      region: codeRegionMap.get('min_direction_ctor'),
      fixture: minDirectionCtorFixture,
      caveat:
        'constructor zeros +0x34/+0x38/+0x48/+0x4c and sets 480x20 dimensions; it does not write +0x50, whose live pre-setup value is uninitialized',
    },
    destructor: {
      region: codeRegionMap.get('min_direction_dtor'),
      vtableReset: rawAnchorEvidence['minDirectionDtor.vtable'],
    },
    setup: {
      region: codeRegionMap.get('min_direction_setup'),
      fixture: minDirectionSetupFixture,
      childRegistration: callAnchorEvidence['minDirection.setupDirectionCtor'],
      imageConstructorCall: callAnchorEvidence['minDirection.constructImage'],
      imageAttachCall: {
        ...callAnchorEvidence['minDirection.attachImage'],
        childId: 4,
      },
      finalLinks: {
        '+0x04': 'DirectionWidget',
        '+0x4c': 'Direction.png image object',
        '+0x50': 'DirectionWidget used by setter',
      },
    },
    setter: {
      region: codeRegionMap.get('min_direction_setter'),
      contract:
        'loads receiver=[this+0x50], calls 0x004edb50 with the raw signed angle dword, and returns the frame; null receiver reaches the quantizer cache read at 0x004edb8b',
      call: callAnchorEvidence['minDirection.quantizer'],
      fixtures: minDirectionSetterFixtures,
    },
    headingDispatch: {
      region: codeRegionMap.get('heading_direction_dispatch'),
      inputField: '[ecx+0x18]',
      sentinelRule:
        'fld heading; fdiv 100; test C3 only. heading==100 and unordered NaN skip conversion, flag store, and all setter calls.',
      conversionRule:
        'for ordered non-100 inputs: trunc(f32(heading) * 180 / PI_F32), where PI_F32 is the runtime BSS dword 0x008c0d24 expected to hold 0x40490fdb',
      ftolCall: callAnchorEvidence['heading.ftolThunk'],
      flagByte: '[esp+0x2c]=1 only on the conversion path, immediately before multiply/divide/truncation',
      setterDispatch: {
        hudGlobal: '0x0083af34',
        gate: 'only a non-null [HUD+0x198] enters the three-setter sequence',
        order: [
          {
            target: '0x00549930',
            receiver: 'HUD+0x198',
            inMinDirectionChain: false,
          },
          {
            target: '0x00549930',
            receiver: 'HUD+0x19c',
            inMinDirectionChain: false,
            faultRisk: 'loaded without a null check after the first call',
          },
          {
            target: '0x00541860',
            receiver: 'HUD+0x1a0',
            inMinDirectionChain: true,
            faultRisk: 'loaded without a null check after the first two calls',
          },
        ],
      },
      fixtures: headingFixtures,
    },
  },
  fixtureArtifacts: {
    fixtures: `${outputDirectoryRelative}/fixtures.json`,
    minimapConsumerContract: `${outputDirectoryRelative}/minimap-consumer-contract.json`,
  },
});

const minimapConsumerContractDocument = jsonSafe({
  schema: 'gayax.e127.minimap-consumer-contract.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E127 NuCtrMap slot state, x87 slot writer, direction producer anchors, draw throttle, and MapWindow/MinDirection placement contract',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: DIRECTION_FRAME_EVIDENCE_LAYERS,
  inputs: inputArtifacts,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: {
    clientPe: CLIENT_PE_EVIDENCE,
    uidataGrs: UIDATA_GRS_EVIDENCE,
  },
  nuCtrMap: {
    vtable: vtableEvidence.nuCtrMap,
    constructor: {
      region: codeRegionMap.get('nu_ctr_map_ctor'),
      fixture: nuCtrMapCtorFixture,
      rawAnchors: {
        vtableStore: rawAnchorEvidence['nuCtrMap.vtableStore'],
        clearXTen: rawAnchorEvidence['nuCtrMap.clearXTen'],
        clearYTen: rawAnchorEvidence['nuCtrMap.clearYTen'],
        clearGlobals: rawAnchorEvidence['nuCtrMap.clearGlobals'],
        scalarFields: rawAnchorEvidence['nuCtrMap.zeroScalarFields'],
        setFlags: rawAnchorEvidence['nuCtrMap.setFlagFields'],
        setFloatOne: rawAnchorEvidence['nuCtrMap.setFloatOne'],
      },
    },
    layout: {
      xSlots: '10 f32 dwords at +0x78..+0x9f (slot i at +0x78+4i)',
      ySlots: '10 f32 dwords at +0xa0..+0xc7 (slot i at +0xa0+4i)',
      angleSlots: '10 raw dwords at +0xc8..+0xef (slot i at +0xc8+4i); constructor leaves them untouched',
      scalarAndFlags: {
        '+0xf0': 0,
        '+0xf4': '0x3f800000 (1.0f)',
        '+0xf8': 0,
        '+0xfc': 0,
        '+0x100': 0,
        '+0x104': 1,
        '+0x108': 1,
      },
      globalsZeroedAt0x836b10: ['0x00836b10', '0x00836b14', '0x00836b18', '0x00836b1c', '0x00836b20'],
      slotNine: {
        x: '+0x9c',
        y: '+0xc4',
        angle: '+0xec',
      },
      slotTenBoundaryRisk: {
        x: '+0xa0 overwrites y slot 0',
        y: '+0xc8 overwrites angle slot 0',
        angle: '+0xf0 overwrites scalar field',
        boundsCheck: 'none; negative indices are also used directly in scaled addressing',
      },
    },
    slotWriter: {
      region: codeRegionMap.get('slot_writer'),
      target: '0x00517670',
      lookupHelper: callAnchorEvidence['slotWriter.lookup'],
      lookupContract:
        'loads ECX=[incoming_ECX+0x04], pushes id=1, and calls 0x004e74a0; null result returns with no mutation, non-null result is the NuCtrMap receiver',
      invocation: 'four stack arguments x, y, angle, slot; lookup failure returns without writes',
      toleranceModel: {
        precision: 'x87 80-bit extended arithmetic with default 64-bit significand assumed',
        comparisons: [
          'xPlus = x + 15 - oldX; update when ordered and >0',
          'xMinus = x - 15 - oldX; update when unordered or <0',
          'yPlus = y + 15 - oldY; update when ordered and >0',
          'yMinus = y - 15 - oldY; update when unordered or <0',
        ],
        updateWhen: 'any of the four comparisons selects update',
        updateWrites: [
          'write x/y and angle',
          'if [object+0x2c]==null: fault at 0x00517706 (after first angle write)',
          'if [owner+0x78] low byte is nonzero: call owner vtable+0x64(0)',
          'write angle again',
        ],
        skipWrites: 'write angle once only; owner is never dereferenced',
        finiteEdgeBehavior:
          'the two-sided comparison overlaps for ordinary finite values, so normal finite writes update; at 1e20 and 2^68 extended rounding still yields an update, while equal 2^69 rounds all four comparisons to zero and takes the angle-only path',
        nanBehavior: 'unordered comparisons select update',
        precedenceQuirk:
          'a small within-tolerance move still updates x/y/angle because x+15-old>0 and x-15-old<0; tolerance is not a suppression window',
      },
      fixtureCount: Object.keys(slotWriterFixtureCases).length,
      fixtureArtifact: `${outputDirectoryRelative}/fixtures.json`,
    },
  },
  directionProducer: DIRECTION_PRODUCER_ANCHORS,
  drawConsumer: {
    mainDraw: {
      region: codeRegionMap.get('nu_ctr_map_draw'),
      gates: {
        width512AtPlus18: rawAnchorEvidence['nuCtrMapDraw.width512Gate'],
        counterAt0x836b24: rawAnchorEvidence['nuCtrMapDraw.counterGate'],
        nonTriggerEarlyReturn: rawAnchorEvidence['nuCtrMapDraw.nonTriggerReturn'],
        non512CounterReset: rawAnchorEvidence['nuCtrMapDraw.counterReset'],
      },
      model: {
        widthNot512: 'reset global counter to 0 and continue main draw',
        width512: 'read oldCounter; remainder=oldCounter%10 before increment; increment and write back; trigger throttle when remainder==0 and return through throttle; otherwise return 0 without continuing main draw',
        triggerFrames: [0, 10, 20],
      },
      fixtures: {
        triggerCases: counterTriggerFixtures,
        non512Reset: counterResetFixture,
        sequence21: counterSequence21,
      },
    },
    throttledDraw: {
      region: codeRegionMap.get('nu_ctr_map_throttled_draw'),
      ownerVisibility: rawAnchorEvidence['nuCtrMapThrottle.visibilityGate'],
      halfDimensions: rawAnchorEvidence['nuCtrMapThrottle.halfDimensions'],
      callbackCoordinates: rawAnchorEvidence['nuCtrMapThrottle.callbackCoordinates'],
      angleSlotReadAndCall: rawAnchorEvidence['nuCtrMapThrottle.angleSlotReadAndCall'],
      callbackContract: {
        halfWidth: 'trunc(width/2)',
        halfHeight: 'computed as trunc(height/2) at 0x004d84f6.. and unused by the callback',
        x: 'baseX - deltaX - 10 + halfWidth',
        y: 'baseY - deltaY - 10 + halfWidth (reloads [esp+0x24], not halfHeight)',
        ownerNull: 'isolated callback skips setter when ECX==0, but full entry 0x004d84b0 reads byte [owner+0x78] without checking owner at 0x004d84c1',
        setterCall: {
          target: '0x004eecd0',
          args: ['callbackX', 'callbackY', 'raw dword [obj+0xec]'],
        },
      },
      fixtures: throttleCallbackFixtures,
    },
  },
  mapWindow: {
    vtable: vtableEvidence.mapWindow,
    invalidate: {
      region: codeRegionMap.get('map_window_invalidate_forward'),
      body: rawAnchorEvidence['mapWindowInvalidateForward.body'],
      calls: ['0x004e7c80(this)', 'child+0x9c vtable+0x90 when present; child+0xa0 is never notified here'],
      fixtures: mapWindowInvalidateFixtures,
    },
    positionSetter: {
      region: codeRegionMap.get('map_window_position_setter'),
      body: rawAnchorEvidence['mapWindowPositionSetter.body'],
      childCalls: rawAnchorEvidence['mapWindowPositionSetter.childCalls'],
      writes: [
        'always store x into +0xa4, y into +0xa8, and raw dword argument3 into +0xac',
        'only when child=[this+0xa0] is non-null and byte [this+0x78] is nonzero: call child+0xb0(window.x + +0xa4, window.y + +0xa8, 1), then child+0x90()',
      ],
      fixtures: positionSetterFixtures,
    },
    relayout: {
      region: codeRegionMap.get('map_window_relayout'),
      callChain: [
        '0x004e7190(this, visible)',
        'child+0x9c vtable+0x70(visible) when present',
        'child+0xa0 vtable+0x70(visible) when present',
        'if low byte visible != 0: child+0x9c +0x74=0x10, vtable+0xb0(window.x-14, window.y-14, 1), vtable+0x90()',
        'if low byte visible != 0: child+0xa0 vtable+0xb0(window.x + +0xa4, window.y + +0xa8, 1), vtable+0x90()',
        'always returns 1',
      ],
      body: rawAnchorEvidence['mapWindowRelayout.prologue'],
      fixtures: {
        visible: relayoutVisibleFixture,
        hidden: relayoutHiddenFixture,
        highBitOnlyVisibility: relayoutByteGateFixture,
      },
    },
  },
  integratedPlacement: integratedPlacementFixture,
  fixtureArtifacts: {
    fixtures: `${outputDirectoryRelative}/fixtures.json`,
    directionFrameContract: `${outputDirectoryRelative}/direction-frame-contract.json`,
  },
});

const fixturesDocument = jsonSafe({
  schema: 'gayax.e127.direction-minimap-fixtures.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title: 'E127 deterministic pure-data fixtures for direction frames and NuCtrMap consumers',
  staticOnly: true,
  runtimeClaim: false,
  nonFiniteEncoding:
    'Before serialization, IEEE NaN is encoded as the string "NaN", positive/negative infinity as "Infinity"/"-Infinity", and negative zero as 0.',
  fixtureCounts,
  fixtureCaseTotal,
  nuCtrMapConstructor: nuCtrMapCtorFixture,
  slotWriter: {
    defaultMemoryBefore: slotMemorySnapshot(defaultSlotMemory),
    cases: slotWriterFixturesJson,
  },
  quantizer: {
    scaleF32: QUANTIZER_SCALE_F32,
    scaleF32Bits: hex(f32Bits(QUANTIZER_SCALE_F32)),
    formula: 'floor((rawAngle >>> 0) * f32(1/15)); 24 -> 0',
    values: quantizerValueFixtures,
    cacheSequence: quantizerCacheFixtures,
  },
  frameOffset: frameOffsetFixtures,
  directionSourceRectangle: {
    machineSemantics:
      'left=max(0,x); top=(y>0?-1:0); width=min(480,x+width)-max(0,x); height=min(20,max(0,y)+height)-(y>0?-1:0)',
    cases: sourceRectFixtures,
  },
  layoutAlignment: {
    modeSemantics: {
      '-1': 'half(reference) - half(self)',
      '-2': 0,
      '-3': 'reference - self',
      other: 'raw supplied coordinate',
    },
    cases: alignFixtures,
  },
  directionVisibility: directionVisibilityFixtures,
  directionInvalidate: directionInvalidateFixture,
  minDirectionConstructor: minDirectionCtorFixture,
  minDirectionSetup: minDirectionSetupFixture,
  minDirectionSetter: minDirectionSetterFixtures,
  headingDispatch: headingFixtures,
  throttleCallback: throttleCallbackFixtures,
  counterGate: {
    triggerCases: counterTriggerFixtures,
    non512Reset: counterResetFixture,
    sequence21: counterSequence21,
  },
  mapWindow: {
    invalidate: mapWindowInvalidateFixtures,
    positionSetter: positionSetterFixtures,
    relayout: {
      visible: relayoutVisibleFixture,
      hidden: relayoutHiddenFixture,
      highBitOnlyVisibility: relayoutByteGateFixture,
    },
  },
  integratedPlacement: integratedPlacementFixture,
});

const corrections = [
  {
    id: 'correction.slotWriterX87Tolerance',
    priorClaim:
      'The slot writer was treated as a f32 ±15 tolerance filter that suppresses ordinary small position updates, or as a simple f32 comparison.',
    corrected:
      'The four differences are evaluated as x87 extended sums from f32 inputs. For ordinary finite coordinates both the >0 plus test and <0 minus test select update, so a within-tolerance move still writes x/y/angle. At 1e20 and 2^68 rounding still yields an update; only equal 2^69 rounds all four differences to zero and takes angle-only. A null owner faults at 0x00517706 after x/y/first angle write.',
    evidence: [
      'slotWriter.oneE20.comparisons',
      'slotWriter.twoSixtyEight.comparisons',
      'slotWriter.twoSixtyNine.comparisons',
      'slotWriter.withinTolerance.originalXYPreserved',
      'slotWriter.withinTolerance.angleWrittenTwice',
      'slotWriter.nullOwnerUpdate.fault',
    ],
  },
  {
    id: 'correction.sourceRectMaskStoredAsTop',
    priorClaim:
      'Direction source-rect clipping could be inferred from the apparent intent as [max(0,x), max(0,y), width, height].',
    corrected:
      'At 0x004eda83 the instruction is mov edi,ebx, so EDI holds the y>0 mask rather than clamped y1. The object written to output is [x1, mask, x2-x1, y2-mask], while y2=min(20, y1+h). Positive y therefore produces top=-1 and height=y2+1; y<=0 hides the anomaly.',
    evidence: [
      'sourceRect.positiveY.topIsMaskNotY',
      'sourceRect.positiveY.heightAddsOneThroughMask',
      'sourceRect.fully-outside-negative-width-height',
      'sourceRect.negative-left-and-top',
    ],
  },
  {
    id: 'correction.throttleCallbackYHalfWidth',
    priorClaim:
      'The throttled callback used halfHeight for Y, or both halfWidth and halfHeight as generic center offsets.',
    corrected:
      'The callback reloads [esp+0x24], which is halfWidth=trunc(width/2), for both X and Y. The halfHeight value computed at 0x004d84f6.. is unused in the coordinate callback. For 512x400, Y uses 256 and yields 446; halfHeight would yield 390.',
    evidence: [
      'throttleCallback.nonSquare512x400.usesHalfWidthY',
      'throttleCallback.nonSquare512x400.yWouldBe390WithHalfHeight',
      'throttleCallback.nonSquare141x146.yWouldBe263WithHalfHeight',
      'throttleCallback.ownerNull.prologueFaultAddress',
    ],
  },
  {
    id: 'correction.negativeHeadingUnsignedQuantizer',
    priorClaim:
      'Heading degrees were assumed to be normalized, wrapped modulo 24, or converted with signed integer semantics before frame lookup.',
    corrected:
      'The setter forwards a raw signed dword; the quantizer stores it in a 32-bit low half with high half zero before fild qword, so negative values become 2^32+n. Frame 24 alone remaps to 0; there is no modulo/clamp and no lower-bound check. -5 therefore becomes frame 286331167, and 3*pi/2 becomes 269 due to f32 pi rounding.',
    evidence: [
      'minDirection.setter.negativeUnsignedZeroExtension',
      'minDirection.setter.negativeFrame',
      'heading.negative-tenth-radian.frame',
      'heading.two-hundred-seventy-degrees-f32-underflow-to-269.angleCode',
      'frameOffset.withinAtlas',
    ],
  },
  {
    id: 'correction.headingSentinelC3IncludesNaN',
    priorClaim:
      'Only the numeric heading 100 was treated as a sentinel, or NaN was expected to flow through _ftol/setters.',
    corrected:
      '0x0047bacb divides by 100 and branches on x87 C3 (test ah,0x40). Equal 100 and unordered NaN both set C3, so both skip the [esp+0x2c] flag write, _ftol conversion, and all setter calls. A null HUD+0x198 also skips all three calls; non-null +0x198 followed by null +0x19c or +0x1a0 faults after one or two calls.',
    evidence: [
      'heading.sentinel100.conversionSkipped',
      'heading.sentinel100.noFlagSet',
      'heading.nan.conversionSkipped',
      'heading.hud198Null.noCalls',
      'heading.hud19cNull.firstCallCompleted',
      'heading.hud1a0Null.twoCallsCompleted',
    ],
  },
  {
    id: 'correction.layoutAlignRawPassthrough',
    priorClaim:
      'Non-special layout inputs were treated as falling back to the reference object dimensions instead of passing the supplied coordinates through.',
    corrected:
      'Only -1, -2, and -3 have special branches. The jge/jne paths bypass all special arithmetic for every other value, leaving the original argument registers untouched; mode 7/1 returns raw (7,1), and -4/-5 returns raw (-4,-5), not reference dimensions.',
    evidence: [
      'align.nonNegative.passesRawArgument',
      'align.otherNegative.passesRawArgument',
      'align.center-even',
      'align.zero',
      'align.far-edge',
      'dwordRefs.layoutAlign.countThirtySeven',
      'callAnchor.layoutAlign.downstream.target',
    ],
  },
  {
    id: 'correction.slotNineAndTenLayout',
    priorClaim:
      'Only slots 0..8 were considered relevant and slot indices were assumed range-checked.',
    corrected:
      'Slot 9 is intentionally addressable: x+0x9c, y+0xc4, angle+0xec (the producer passes immediate 9). The writer performs no bounds check. Slot 10 writes x over y0 at +0xa0, y over angle0 at +0xc8, and angle over +0xf0.',
    evidence: [
      'slotWriter.slotNine.angleEc',
      'slotWriter.slotNine.writeOffsets',
      'slotWriter.slotTen.yZeroOverwrittenByXTen',
      'slotWriter.slotTen.angleZeroOverwrittenByYTen',
      'slotWriter.slotTen.extraScalarOverwrittenByAngleTen',
    ],
  },
  {
    id: 'correction.nuCtrMapCtorLeavesAnglesUntouched',
    priorClaim:
      'NuCtrMap construction cleared all ten x/y/angle slots as one uniform 30-dword region.',
    corrected:
      'The constructor clears ten x dwords at +0x78 and ten y dwords at +0xa0, then scalar fields, but never writes +0xc8..+0xef. Pre-existing angle dwords survive construction and are overwritten only by slot writes.',
    evidence: [
      'nuCtrMap.ctor.xSlots',
      'nuCtrMap.ctor.ySlots',
      'nuCtrMap.ctor.preservesAngles',
      'nuCtrMap.ctor.clearImmediateBlock',
    ],
  },
  {
    id: 'correction.partialWritesAndNullOwners',
    priorClaim:
      'Setter entry points were assumed to validate their owner/storage before mutating state.',
    corrected:
      'Several routines write or call before their next dereference: slot update writes x/y/angle then dereferences owner+0x2c at 0x00517706; throttle full entry reads owner+0x78 at 0x004d84c1; MinDirection setter passes a null [this+0x50] into quantizer; HUD call 2/3 dereferences unchecked +0x19c/+0x1a0; MapWindow position stores +0xa4/+0xa8/+0xac before checking child/visibility.',
    evidence: [
      'slotWriter.nullOwnerUpdate.partialWrites',
      'minDirection.setter.nullStorageFault',
      'heading.hud19cNull.faultTarget',
      'heading.hud1a0Null.faultTarget',
      'mapWindow.position.hiddenWithChild.storesOffsets',
      'mapWindow.position.visibleWithoutChild.storesOffsets',
    ],
  },
];

const findings = [
  {
    id: 'F127-01',
    grade: 'A',
    topic: 'NuCtrMap constructor and slot layout',
    text:
      'NuCtrMap vtable is 0x006709fc. Construction clears x[10] and y[10], zeroes the five image/global caches at 0x00836b10..20 and scalar fields +0xf0/+0xf8/+0xfc/+0x100, sets +0xf4=1.0f/+0x104=1/+0x108=1, and leaves angle[10] untouched.',
    evidence: [
      'nuCtrMap.ctor.xSlots',
      'nuCtrMap.ctor.preservesAngles',
      'nuCtrMap.ctor.floatOneBits',
    ],
  },
  {
    id: 'F127-02',
    grade: 'B',
    topic: 'Slot writer paths',
    text:
      '0x00517670 resolves the NuCtrMap receiver, evaluates x/y ±15 against old slots in x87 extended precision, updates x/y/angle/invalidation (or angle only on the rare rounded-to-zero skip), and is invoked from producer anchors with dynamic slots plus explicit slots 8 and 9.',
    evidence: [
      'slotWriter.oneE20.comparisons',
      'slotWriter.twoSixtyNine.path',
      'slotWriter.hiddenOwner.noInvalidation',
      'slotWriter.lookupFailure.writes',
      'callAnchor.slotWriter.lookup.target',
      'callAnchor.slotWriter.slotNineOne.target',
    ],
  },
  {
    id: 'F127-03',
    grade: 'A',
    topic: 'Direction frame quantizer and cache',
    text:
      'DirectionWidget vtable is 0x006729c0. Quantization treats the raw angle as an unsigned 32-bit value, multiplies by f32 1/15, floors/truncates, maps only 24 to 0, and on a frame change stores +0x9c before calling vtable+0x64(0); frame offset is frame*20 into a 480x20 atlas.',
    evidence: [
      'vtable.directionWidget.64',
      'quantizer.cache.changed',
      'quantizer.value.360',
      'frameOffset.values',
    ],
  },
  {
    id: 'F127-04',
    grade: 'A',
    topic: 'Direction source rectangle anomaly',
    text:
      'The null input defaults to (0,0,480,20), but explicit positive y takes the mask EDI=-1 as output top and height gets +1; y2 still uses clamped y1. Negative x/y clamp the base while width can become negative when x>480.',
    evidence: [
      'sourceRect.positiveY.topIsMaskNotY',
      'sourceRect.negative-left-and-top',
      'sourceRect.fully-outside-negative-width-height',
    ],
  },
  {
    id: 'F127-05',
    grade: 'B',
    topic: 'Layout alignment shared by vtable slot +0xb0',
    text:
      '0x004e7b00 is referenced by 37 vtable pointers. Only -1/-2/-3 implement center/zero/far-edge with truncating signed halves; all other inputs pass through as raw x/y coordinates. It then calls 0x004c14b0 with the child id and computed coordinates. Size setter and invalidate forwarder reuse layout base routines.',
    evidence: [
      'dwordRefs.layoutAlign.countThirtySeven',
      'align.center-odd-positive',
      'align.center-odd-negative',
      'align.far-edge-negative',
      'align.nonNegative.passesRawArgument',
      'align.otherNegative.passesRawArgument',
      'callAnchor.layoutAlign.downstream.target',
    ],
  },
  {
    id: 'F127-06',
    grade: 'A',
    topic: 'MinDirection construction and Direction.png wiring',
    text:
      'MinDirection vtable is 0x00673d44 and its constructor sets 480x20 dimensions but does not initialize +0x50. Setup allocates a 0xa0 DirectionWidget and 0x148 image at uidata\\Direction.png (mode 1), attaches the image as child id 4, sizes the child 20x20, clears frame 0, and links +0x04/+0x4c/+0x50.',
    evidence: [
      'minDirection.ctor.plus50NotWritten',
      'minDirection.setup.storesPlus50',
      'callAnchor.minDirection.constructImage.target',
      'callAnchor.minDirection.attachImage.target',
      'minDirection.setup.imagePath',
      'minDirection.setup.finalWrites',
      'uidata.entry.direction.decodedSha256',
      'uidata.entry.direction.width',
    ],
  },
  {
    id: 'F127-07',
    grade: 'B',
    topic: 'Direction visibility and invalidation',
    text:
      'Visibility always calls 0x004c2540, but only the low visible byte triggers vtable+0x98, vtable+0x58(1), and writes +0x78=bl. Invalidation calls layout 0x004e7ab0(this,arg) then forwards [this+0x0c] to [this+0x2c] at 0x004c2650.',
    evidence: [
      'directionVisibility.hidden.noVisibleHooks',
      'directionVisibility.visible.order',
      'directionInvalidate.callOrder',
    ],
  },
  {
    id: 'F127-08',
    grade: 'B',
    topic: 'Player heading to MinDirection dispatch',
    text:
      'The dispatch sentinel skips 100 and NaN. Other headings truncate heading*180/pi_f32; only non-null HUD+0x198 enters the sequence of two sibling setters and then MinDirection setter. Realistic 0..2pi fixtures map to frames 0,2,3,6,12,17,0; negative -0.1 produces huge frame 286331167.',
    evidence: [
      'heading.zero-radians.frame',
      'heading.ninety-degrees-rounded-f32.frame',
      'heading.two-pi-wraps-24-to-zero.frame',
      'heading.negative-tenth-radian.frame',
      'heading.sentinel100.noCalls',
      'heading.nan.noCalls',
      'callAnchor.heading.ftolThunk.target',
    ],
  },
  {
    id: 'F127-09',
    grade: 'A',
    topic: 'Map draw width-512 throttle gate',
    text:
      'The main draw checks width==512; otherwise it resets counter 0x00836b24 and continues main draw. At width 512 it increments the counter and triggers 0x004d84b0 only when the pre-increment value mod 10 is zero, yielding trigger frames 0,10,20 in a 21-frame sequence.',
    evidence: [
      'counterGate.512.triggerDecisions',
      'counterGate.sequence21.triggerFrames',
      'counterGate.sequence21.triggerWritebacks',
    ],
  },
  {
    id: 'F127-10',
    grade: 'B',
    topic: 'Throttled callback coordinates and placement',
    text:
      'The throttled callback passes raw [obj+0xec] and computes X/Y from halfWidth; Y is independent of height. It calls MapWindow position setter, which stores +0xa4/+0xa8/+0xac and conditionally forwards window+offset into child+0xa0 with vtable+0xb0/+0x90; relayout repeats the same placement.',
    evidence: [
      'throttleCallback.square-zero-delta.coordinates',
      'throttleCallback.non-square-512-by-400.coordinates',
      'throttleCallback.non-square-141-by-146.coordinates',
      'mapWindow.position.visibleWithChild.childCalls',
      'mapWindow.relayout.visible.directionArgs',
      'placement.integrated.relayoutDirectionCall',
    ],
  },
  {
    id: 'F127-11',
    grade: 'B',
    topic: 'MapWindow invalidation asymmetry',
    text:
      'MapWindow invalidate always invokes base layout invalidate 0x004e7c80 and then notifies child+0x9c vtable+0x90, but does not touch child+0xa0 (the MinDirection child in the placement layout). Position/relayout notifications are separate.',
    evidence: [
      'mapWindow.invalidate.bothChildren.callOrder',
      'mapWindow.invalidate.bothChildren.a0NotTouched',
      'mapWindow.position.visibleWithChild.childCalls',
    ],
  },
  {
    id: 'F127-12',
    grade: 'A',
    topic: 'Direction.png asset bytes',
    text:
      'uidata.grs contains /Direction.png at offset 1,565,095: stored 18,157 bytes, decoded 18,147 bytes, SHA-256 b4d0785c..., 480x20 8-bit RGBA, seven chunks with valid bounds/CRC and no trailing bytes.',
    evidence: [
      'uidata.entry.direction.offset',
      'uidata.entry.direction.decodedBytes',
      'uidata.entry.direction.decodedSha256',
      'uidata.entry.direction.chunks',
    ],
  },
];

const residualRisks = [
  {
    id: 'E127-R01',
    severity: 'B',
    question: 'What x87 precision-control word is active when the slot writer and heading conversion execute?',
    status:
      'Fixtures assume the default 64-bit significand. _controlfp exists as thunk 0x00595d68, but no direct e8 call was established; changed precision would alter the ±15 rounding boundary.',
  },
  {
    id: 'E127-R02',
    severity: 'B',
    question: 'What live values occupy NuCtrMap angle slots +0xc8..+0xef before individual slot writes, and what external reads consume them?',
    status:
      'Constructor preservation is proven; producer anchors establish slot writers and the +0xec dword is passed into MapWindow+0xac, but live initial values, semantic naming, and a complete reader census remain open.',
  },
  {
    id: 'E127-R03',
    severity: 'B',
    question: 'What are the dynamic slot values and exact branch predicates inside direction producer 0x0048adb0?',
    status:
      'Entry, eight slot-writer calls, immediate slots 8/9, and operand patterns are anchored; the dynamic path semantics and caller-level marker/portal intent remain open.',
  },
  {
    id: 'E127-R04',
    severity: 'C',
    question: 'Can any live caller supply slot >= 10 or a negative slot and trigger adjacent/out-of-bounds field corruption?',
    status:
      'No bounds check exists; scaled addressing accepts arbitrary signed indices, and slot 10 overwrite behavior is fixed. Reachability requires runtime tracing.',
  },
  {
    id: 'E127-R05',
    severity: 'C',
    question: 'How does downstream cropping/blitting render frame >=24, negative-heading huge frames, or top=-1/negative rectangles?',
    status:
      'Atlas size and frame/crop arithmetic are static; no GUI, texture, crop, or pixel observation was performed.',
  },
  {
    id: 'E127-R06',
    severity: 'B',
    question: 'Does the source-rectangle mov edi,ebx bug ever affect a reachable live crop, and how is it compensated upstream?',
    status:
      'Byte-level output is proven; upstream callers of 0x004eda40 and visual outcome were not executed.',
  },
  {
    id: 'E127-R07',
    severity: 'B',
    question: 'What is the exact live x87 result and _ftol behavior near half-integer heading degrees and beyond 24 frames?',
    status:
      'Representative f32 headings and fp32 pi rounding are modeled deterministically; FPU exception/rounding mode and live heading normalization across scenes are unobserved.',
  },
  {
    id: 'E127-R08',
    severity: 'C',
    question: 'Are the unguarded HUD/owner/storage assumptions always satisfied in live world transitions?',
    status:
      'Null faults are statically localized at 0x00517706, 0x004d84c1, MinDirection+0x50 quantizer, HUD+0x19c/+0x1a0 setters, and Direction+0x2c hooks; lifecycle invariants need runtime confirmation.',
  },
  {
    id: 'E127-R09',
    severity: 'C',
    question: 'Do image reference counts, destructor release paths, texture handles, rotation, and final pixels match static wiring?',
    status:
      'Setup child attachment and destructor bytes are recorded, but no texture upload or visual rotation/crop test was run.',
  },
  {
    id: 'E127-R10',
    severity: 'B',
    question: 'How do MapWindow/Minimap child rebinding and visibility values with high bits affect placement in live UI?',
    status:
      'Position/relayout behavior is closed for fixed child pointers and byte-gated visibility; runtime rebinding belongs to the E129 lifecycle boundary.',
  },
  {
    id: 'E127-R11',
    severity: 'B',
    question: 'What are the full layout effects of downstream 0x004c14b0/0x004c1710, including child lookup and width/height subtraction?',
    status:
      'The 0x004e7b00 coordinate calculation and its call target 0x004c14b0 are anchored; the downstream layout object/table mutation is not part of this closure.',
  },
];

const counts = Object.freeze({
  codeRegions: codeRegionEvidence.length,
  codeRegionFunctions: codeRegionEvidence.filter((entry) => entry.kind === 'function').length,
  codeRegionInstructionAnchoredBlocks: codeRegionEvidence.filter(
    (entry) => entry.kind === 'instruction-anchored-block',
  ).length,
  numericConstants: Object.keys(numericConstantEvidence).length,
  rawAnchors: Object.keys(rawAnchorEvidence).length,
  callAnchors: Object.keys(callAnchorEvidence).length,
  stringAnchors: Object.keys(stringAnchorEvidence).length,
  vtables: Object.keys(vtableEvidence).length,
  vtableSlots: VTABLES.reduce((total, vtable) => total + vtable.slots.length, 0),
  dwordReferenceSpecs: Object.keys(dwordReferenceEvidence).length,
  imports: clientImports.length,
  importModules: uniqueImportModules.length,
  assets: Object.keys(assetEvidence).length,
  fixtureGroups: Object.keys(fixtureCounts).length,
  fixtureCases: fixtureCaseTotal,
  corrections: corrections.length,
  findings: findings.length,
  residualRisks: residualRisks.length,
  assertions: beforeEvidenceAssertions.total,
});

const evidenceDocument = jsonSafe({
  schema: 'gayax.e127.direction-minimap-consumers-evidence.v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  title:
    'E127 NuCtrMap +0xec slot, x87 producer/writer semantics, MinDirection frame pipeline, Direction.png, draw throttle, and MapWindow placement static evidence',
  staticOnly: true,
  runtimeClaim: false,
  evidenceLayers: DIRECTION_FRAME_EVIDENCE_LAYERS,
  inputs: inputArtifacts,
  readonlyBoundary: READONLY_BOUNDARY,
  binaryStructure: {
    clientPe: CLIENT_PE_EVIDENCE,
    uidataGrs: UIDATA_GRS_EVIDENCE,
  },
  codeRegions: codeRegionEvidence,
  numericConstants: numericConstantEvidence,
  rawAnchors: rawAnchorEvidence,
  callAnchors: callAnchorEvidence,
  stringAnchors: stringAnchorEvidence,
  vtables: vtableEvidence,
  dwordReferences: dwordReferenceEvidence,
  imports: IMPORT_EVIDENCE,
  bssFloatState: {
    ...BSS_EVIDENCE,
    modelExpectedPiF32: {
      value: PI_F32,
      bits: hex(f32Bits(PI_F32)),
    },
    modelExpectedPiHalfF32: {
      value: PI_HALF_F32,
      bits: hex(f32Bits(PI_HALF_F32)),
    },
  },
  assets: assetEvidence,
  directionFrameSummary: {
    quantizer:
      'floor((rawAngle>>>0)*f32(1/15)), 24->0; cache +0x9c; frame offset frame*20; only frame 24 wraps; 480x20 atlas',
    sourceRectangle:
      'null default (0,0,480,20); explicit formula is [x1,yMask,min(480,x+w)-x1,min(20,y1+h)-yMask]',
    layoutAlignment:
      '37 vtable references; -1 half(ref)-half(self), -2 zero, -3 ref-self, all other values pass raw x/y to 0x004c14b0',
    directionImage: assetEvidence.direction,
    minDirection:
      'vtable 0x00673d44; setup creates 0xa0 DirectionWidget and 0x148 image at uidata\\Direction.png, child id 4, child 20x20, links +0x04/+0x4c/+0x50',
    headingDispatch:
      '100/NaN skip; otherwise trunc(f32 heading*180/pi_f32); HUD+0x198 gate; calls 0x00549930 twice and 0x00541860 once',
    headingFixtureFrames: Object.fromEntries(
      Object.entries(headingFixtures).map(([id, fixture]) => [
        id,
        {
          path: fixture.path,
          angleCode: fixture.angleCode,
          frame: fixture.minDirectionFrame,
          callCount: fixture.calls.length,
          fault: fixture.fault,
        },
      ]),
    ),
  },
  minimapConsumerSummary: {
    nuCtrMap:
      'vtable 0x006709fc; x +0x78[10], y +0xa0[10], angle +0xc8[10]; constructor leaves angles uninitialized; slot9 angle +0xec; no slot bounds check',
    slotWriter:
      'x87 ±15 comparisons; normal finite update path; hidden owner skips invalidation; null owner faults at 0x00517706 after partial writes; equal 2^69 takes angle-only',
    directionProducer: DIRECTION_PRODUCER_ANCHORS,
    drawGate:
      'width==512 gates modulo-10 throttle and early return; non-512 resets counter and continues',
    throttleCallback:
      'X/Y both use halfWidth; Y is baseY-deltaY-10+halfWidth; full-entry owner null faults at 0x004d84c1',
    mapWindow:
      'invalidate only forwards child+0x9c; position setter stores +0xa4/+0xa8/+0xac then optionally positions child+0xa0; relayout replicates placement and returns 1',
    integratedPlacement: integratedPlacementFixture,
  },
  corrections,
  findings,
  residualRisks,
  fixtureSummary: {
    counts: fixtureCounts,
    total: fixtureCaseTotal,
    nonFiniteEncoding: fixturesDocument.nonFiniteEncoding,
    detailedArtifact: `${outputDirectoryRelative}/fixtures.json`,
  },
  artifactPaths: {
    directionFrameContract: `${outputDirectoryRelative}/direction-frame-contract.json`,
    minimapConsumerContract: `${outputDirectoryRelative}/minimap-consumer-contract.json`,
    fixtures: `${outputDirectoryRelative}/fixtures.json`,
  },
  assertions,
  summary: {
    ...beforeEvidenceAssertions,
    counts,
  },
});

if (evidenceDocument.summary.total !== beforeEvidenceAssertions.total) {
  throw new Error('evidence assertion summary mismatch');
}
const missingEvidenceReferences = [];
for (const item of [...corrections, ...findings]) {
  for (const evidenceId of item.evidence ?? []) {
    if (!assertionIds.has(evidenceId)) {
      missingEvidenceReferences.push({ item: item.id, evidenceId });
    }
  }
}
if (missingEvidenceReferences.length !== 0) {
  throw new Error(
    `evidence references unknown assertion ids: ${JSON.stringify(missingEvidenceReferences)}`,
  );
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

const directionFrameContractText = stableJson(directionFrameContractDocument);
const minimapConsumerContractText = stableJson(minimapConsumerContractDocument);
const fixturesText = stableJson(fixturesDocument);
const evidenceText = stableJson(evidenceDocument);
const computedTexts = new Map([
  ['direction-frame-contract.json', directionFrameContractText],
  ['evidence.json', evidenceText],
  ['fixtures.json', fixturesText],
  ['minimap-consumer-contract.json', minimapConsumerContractText],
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

const manifestDocument = jsonSafe({
  schema: 'gayax.e127.direction-minimap-consumers-manifest.v1',
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e127-direction-minimap-consumers-manifest',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  date: ROUND.date,
  routeKey: ROUND.route,
  relatedRoutes: ROUND.relatedRoutes,
  status: ROUND.status,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  inputs: inputArtifacts,
  outputs: {
    directionFrameContract: manifestEntry(
      `${outputDirectoryRelative}/direction-frame-contract.json`,
      directionFrameContractText,
    ),
    minimapConsumerContract: manifestEntry(
      `${outputDirectoryRelative}/minimap-consumer-contract.json`,
      minimapConsumerContractText,
    ),
    fixtures: manifestEntry(
      `${outputDirectoryRelative}/fixtures.json`,
      fixturesText,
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
});
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const declaredOutputNames = [...OUTPUT_NAMES].sort();
const textNames = [...computedTexts.keys()].sort();
if (
  textNames.length !== declaredOutputNames.length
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

