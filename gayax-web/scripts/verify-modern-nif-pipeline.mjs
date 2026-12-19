#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseNif } from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsEntry,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

const SCHEMA_VERSION = 'gayax.reverse.e98-modern-nif-pipeline.v1';
const scriptPath = fileURLToPath(import.meta.url);
const scriptDir = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(projectRoot, '..');
const clientDir = process.env.GAYAX_CLIENT_DIR
  ? path.resolve(process.env.GAYAX_CLIENT_DIR)
  : path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端');
const outputDir = path.join(projectRoot, 'output', 'reverse-e98-modern-nif-pipeline');
const e80Path = path.join(
  projectRoot,
  'output',
  'reverse-map-grs-authority',
  'e80-detail599',
  'e80-detail599-report.json',
);
const writeMode = process.argv.includes('--write');

const E80_MODERN_ZONE_IDS = Object.freeze([
  121, 131, 122, 220, 222, 320, 221, 321, 322, 420,
]);
const UNIQUE_NIF_NAMES = Object.freeze([
  '/z121.NIF',
  '/z131.NIF',
  '/z220.NIF',
  '/z221.NIF',
  '/z222.NIF',
  '/z320.NIF',
  '/z321.NIF',
  '/z420.NIF',
]);
const NIF_PARSE_OPTIONS = Object.freeze({
  extraBlockTypes: [
    'NiTriStrips',
    'NiTriStripsData',
    'NiUVController',
    'NiUVData',
    'NiGravity',
  ],
  parsedExtraBlockTypes: [
    'NiTriStrips',
    'NiTriStripsData',
    'NiUVController',
    'NiUVData',
    'NiFlipController',
    'NiKeyframeController',
    'NiRotatingParticles',
    'NiRotatingParticlesData',
  ],
});
const OUTPUT_FILE_NAMES = Object.freeze([
  'inputs.json',
  'nif-inventory.json',
  'embedded-pixels.json',
  'controllers.json',
  'material-selection.json',
  'fixed-pipeline.json',
  'binary-evidence.json',
  'assertions.json',
]);

const EXPECTED = Object.freeze({
  client: {
    bytes: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
  etcGrs: {
    bytes: 93_685_772,
    sha256: '48973be62323521fa30783deb1dfabf4dc3ae76f244e02fade05c3a03727589c',
    entries: 66,
  },
  etcDdsGrs: {
    bytes: 11_148_360,
    sha256: 'b0a93b6e7e17597b2df485c6eb412d141da67e832ecfe8ec99a1345087536578',
    entries: 229,
  },
  langGrs: {
    bytes: 54_464,
    sha256: '3e8e8704f2ec54960fede111076cb69c242f6c3f863fe268e2863f46f178d81a',
    entries: 8,
    zonesTxtBytes: 2_090,
    zonesTxtSha256: '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  },
  e80: {
    bytes: 126_912,
    sha256: '63f5f51386103a2a1985c609c6452e399117daeb5e88a843117dc50a6ff036b9',
  },
  evidenceFileCount: 131,
});

const EXPECTED_ZONES = Object.freeze({
  121: { name: '遗忘的神殿', type: 3, width: 1000, height: 1000, nif: '/z121.NIF' },
  131: { name: '遗忘的神殿2', type: 3, width: 1000, height: 1000, nif: '/z131.NIF' },
  122: { name: '大地之祭坛', type: 3, width: 1000, height: 1000, nif: '/z222.NIF' },
  220: { name: '阿曼德城堡', type: 3, width: 1000, height: 1000, nif: '/z220.NIF' },
  222: { name: '风之祭坛', type: 3, width: 1000, height: 1000, nif: '/z222.NIF' },
  221: { name: '邪教徒的门厅', type: 3, width: 1000, height: 1000, nif: '/z221.NIF' },
  320: { name: '斐罗城堡', type: 3, width: 1000, height: 1000, nif: '/z320.NIF' },
  321: { name: '水牢', type: 3, width: 1000, height: 1000, nif: '/z321.NIF' },
  322: { name: '水系变身', type: 3, width: 1000, height: 1000, nif: '/z222.NIF' },
  420: { name: 'Free Market', type: 3, width: 1000, height: 1000, nif: '/z420.NIF' },
});

const EXPECTED_NIFS = Object.freeze({
  '/z121.NIF': {
    bytes: 12_443_851,
    sha256: 'd04846e86e0c67e6e3ed1253d1500b8ea023912070ef4f0b737099c9120e4543',
    blocks: 27_739,
    triShapes: 7_912,
    geometryBlocks: 7_912,
    referenceTriangles: 135_897,
    referenceVertices: 266_315,
    sharedBlocks: 0,
    extraSharedRefs: 0,
    maxShare: 1,
    externalRefs: 40,
    uniqueTextures: 39,
    material: 59,
    texturing: 40,
    uvControllers: 0,
    flipControllers: 0,
    particles: 0,
  },
  '/z131.NIF': {
    bytes: 23_545_902,
    sha256: '44a74ea676f561ebd62193a898fcb9468a5b36ac2c5bb8bf90ef7210658fa869',
    blocks: 50_246,
    triShapes: 14_062,
    geometryBlocks: 14_062,
    referenceTriangles: 256_317,
    referenceVertices: 501_683,
    sharedBlocks: 0,
    extraSharedRefs: 0,
    maxShare: 1,
    externalRefs: 35,
    uniqueTextures: 34,
    material: 54,
    texturing: 35,
    uvControllers: 0,
    flipControllers: 0,
    particles: 0,
  },
  '/z220.NIF': {
    bytes: 5_192_074,
    sha256: 'c0357a575cf5e1b789083fb1694bac8a99021d6ee75ac2790e0e1bd4f7201187',
    blocks: 8_183,
    triShapes: 2_432,
    geometryBlocks: 2_323,
    referenceTriangles: 256_023,
    referenceVertices: 137_530,
    sharedBlocks: 31,
    extraSharedRefs: 109,
    maxShare: 12,
    externalRefs: 62,
    uniqueTextures: 53,
    material: 58,
    texturing: 51,
    uvControllers: 10,
    flipControllers: 0,
    particles: 0,
  },
  '/z221.NIF': {
    bytes: 5_696_057,
    sha256: '4cc679a12fc644cc47eb46b69a4ec2ae17849421c439d0f2580bcd31d0cff658',
    blocks: 14_928,
    triShapes: 4_742,
    geometryBlocks: 4_742,
    referenceTriangles: 60_143,
    referenceVertices: 121_616,
    sharedBlocks: 0,
    extraSharedRefs: 0,
    maxShare: 1,
    externalRefs: 14,
    uniqueTextures: 13,
    material: 13,
    texturing: 13,
    uvControllers: 4,
    flipControllers: 0,
    particles: 0,
  },
  '/z222.NIF': {
    bytes: 3_444_038,
    sha256: '55e975d9cfa88653ade701ff84494105ac98b9a0f287d79fbf3d3dd08060e115',
    blocks: 3_276,
    triShapes: 953,
    geometryBlocks: 953,
    referenceTriangles: 14_364,
    referenceVertices: 19_618,
    sharedBlocks: 0,
    extraSharedRefs: 0,
    maxShare: 1,
    externalRefs: 11,
    uniqueTextures: 7,
    material: 14,
    texturing: 9,
    uvControllers: 58,
    flipControllers: 4,
    particles: 10,
  },
  '/z320.NIF': {
    bytes: 3_170_559,
    sha256: '8510e79d9e624d287ed1605607a00b048dd8aced080811b083a5855fccc3a1f0',
    blocks: 4_612,
    triShapes: 1_524,
    geometryBlocks: 1_248,
    referenceTriangles: 64_663,
    referenceVertices: 72_816,
    sharedBlocks: 128,
    extraSharedRefs: 276,
    maxShare: 32,
    externalRefs: 7,
    uniqueTextures: 6,
    material: 7,
    texturing: 5,
    uvControllers: 4,
    flipControllers: 0,
    particles: 0,
  },
  '/z321.NIF': {
    bytes: 5_155_457,
    sha256: 'e19a2b5ebb29f99ba153d065b6e7bd87c7111a4717cf869d09c12f196cbf6289',
    blocks: 14_594,
    triShapes: 4_626,
    geometryBlocks: 4_175,
    referenceTriangles: 89_940,
    referenceVertices: 145_687,
    sharedBlocks: 117,
    extraSharedRefs: 451,
    maxShare: 27,
    externalRefs: 5,
    uniqueTextures: 2,
    material: 5,
    texturing: 3,
    uvControllers: 334,
    flipControllers: 0,
    particles: 0,
  },
  '/z420.NIF': {
    bytes: 89_887,
    sha256: '68c0f472c2d44059be96404f2cfde971a11204fbf898b3230c0ec0f05cc10809',
    blocks: 493,
    triShapes: 159,
    geometryBlocks: 159,
    referenceTriangles: 864,
    referenceVertices: 1_385,
    sharedBlocks: 0,
    extraSharedRefs: 0,
    maxShare: 1,
    externalRefs: 1,
    uniqueTextures: 1,
    material: 2,
    texturing: 1,
    uvControllers: 0,
    flipControllers: 0,
    particles: 0,
  },
});

const KEY_EVIDENCE = Object.freeze({
  'ghidra-xrefs/gayax.bin__00603aa0__FUN_00603aa0.c': {
    bytes: 11_256,
    sha256: '553f1a12bf61e100a275f416b04b56dc1c58743287fc70600aaf5cf8706a48e4',
  },
  'ghidra-renderer-range/gayax.bin__006132a0__FUN_006132a0.c': {
    bytes: 7_573,
    sha256: '5501883d50dc0cdfde4013f93621c08a5195ac98bdb8ac8ed3947d733b3d3ad6',
  },
  'ghidra-renderer-range/gayax.bin__00610620__FUN_00610620.c': {
    bytes: 1_702,
    sha256: 'b0ad04df4e3400766603f787591da4fd144df52517e0ebf9e2199dd82d0d932f',
  },
  'ghidra-renderer-range/gayax.bin__00610850__FUN_00610850.c': {
    bytes: 2_181,
    sha256: '628ed9bd1d5fda2fca576cc43b299cc4a913b3d66a3e92f425e88f47c45e1613',
  },
  'ghidra-renderer-range/gayax.bin__00611010__FUN_00611010.c': {
    bytes: 2_186,
    sha256: '2e936e67183c87438469d37412e8f48bd20098a7b7934669fafeaa7a58d0cd2f',
  },
  'ghidra-renderer-range/gayax.bin__00612050__FUN_00612050.c': {
    bytes: 11_733,
    sha256: '27089ba7b0990c67ce9550229150134e1bc4e6292493323e1000738ed1721027',
  },
  'ghidra-renderer-range/gayax.bin__00613b00__FUN_00613b00.c': {
    bytes: 2_134,
    sha256: 'f566fa38a2556b4a59ef3fb024a316434e74313d0a6cd09fe3ea9184f0d79e15',
  },
  'ghidra-state-setters/gayax.bin__0060f810__FUN_0060f810.c': {
    bytes: 523,
    sha256: 'c1fcc7bfa4b02cf4b1ca95dbc873b59f6cc0e70309e5b3751bff43210da52af1',
  },
  'ghidra-state-setters/gayax.bin__0060f850__FUN_0060f850.c': {
    bytes: 567,
    sha256: 'd7cd8265762c2d008f5faaa888b797d6a73df023afef3120cfdea08718db7e0b',
  },
  'ghidra-state-setters/gayax.bin__0060f9f0__FUN_0060f9f0.c': {
    bytes: 1_575,
    sha256: '31f97f8de918c7d87bb81a32ccb2536ec3eef586cf26d702566b95f13ce5778b',
  },
  'ghidra-temp/gayax.bin__005a1c20__FUN_005a1c20.c': {
    bytes: 1_444,
    sha256: '5f33e5d7921ecf70f89e08303efaa9960b1538a79566a2911d7ef7841d4c41d3',
  },
  'ghidra-temp/gayax.bin__005a1da0__FUN_005a1da0.c': {
    bytes: 1_291,
    sha256: 'f9368143c62cb09bdaa54356a1824d9cebe7f85496d4afb4a008723731b8341a',
  },
  'ghidra-disasm/uv-controller.txt': {
    bytes: 48_439,
    sha256: '2707e7282a84d5b8c60c615b36c646f388c8669f8b1e58a9d0ab5a6361e8af92',
  },
  'ghidra-disasm/time-controller.txt': {
    bytes: 16_190,
    sha256: '61c612763e300ba9c6dd59f9611f53d33260598d38b7bf45fb437ac9e4a24cb0',
  },
  'ghidra-disasm/time-controller-tail.txt': {
    bytes: 23_659,
    sha256: '8243a12c65069b9977eff4809f0fee7fe11cc8f6925f361dbe0f49d6d10226ba',
  },
  'ghidra-xrefs/gayax.bin.string-xrefs.txt': {
    bytes: 4_786,
    sha256: '91d23f57bfc7d44ddc549d11b4ddbed7235d17b1025859ef15fc3602ec66212d',
  },
});

const E8_CALL_ANCHORS = Object.freeze([
  { callerVa: 0x00610620, targetVa: 0x0060f810, siteVa: 0x0061063f },
  { callerVa: 0x00610620, targetVa: 0x0060f810, siteVa: 0x0061065a },
  { callerVa: 0x00610620, targetVa: 0x0060f810, siteVa: 0x0061067c },
  { callerVa: 0x00610620, targetVa: 0x0060f810, siteVa: 0x0061069f },
  { callerVa: 0x00610620, targetVa: 0x00610850, siteVa: 0x00610665 },
  { callerVa: 0x00610620, targetVa: 0x00611010, siteVa: 0x006107a1 },
  { callerVa: 0x00610620, targetVa: 0x00619e00, siteVa: 0x006107b2 },
  { callerVa: 0x00610620, targetVa: 0x00619e60, siteVa: 0x006107bd },
  { callerVa: 0x00608900, targetVa: 0x00610620, siteVa: 0x006089db },
  { callerVa: 0x00608900, targetVa: 0x00613f70, siteVa: 0x00608a8f },
  { callerVa: 0x00608cb0, targetVa: 0x00610620, siteVa: 0x00608d9a },
  { callerVa: 0x00608cb0, targetVa: 0x00613f70, siteVa: 0x00608de3 },
  { callerVa: 0x00603aa0, targetVa: 0x00613b00, siteVa: 0x0060429a },
  { callerVa: 0x006132a0, targetVa: 0x006132a0, siteVa: 0x0060c80e, note: 'caller of FUN_006132a0' },
  { callerVa: 0x006132a0, targetVa: 0x006132a0, siteVa: 0x006184a7, note: 'caller of FUN_006132a0' },
  { callerVa: 0x006182d0, targetVa: 0x006182d0, siteVa: 0x0060a212, note: 'caller of FUN_006182d0' },
].map((entry) => Object.freeze(entry)));

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(value >>> 0).toString(16).padStart(width, '0')}`;
}

function bytesToHex(buffer) {
  return [...buffer].map((value) => value.toString(16).padStart(2, '0')).join('');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    path: filePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    buffer,
  };
}

function sortValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value && typeof value === 'object' && value.constructor === Object) {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortValue(value[key]);
    }
    return sorted;
  }
  return value;
}

function serialize(value) {
  return Buffer.from(`${JSON.stringify(sortValue(value), null, 2)}\n`, 'utf8');
}

function sameJson(left, right) {
  return JSON.stringify(sortValue(left)) === JSON.stringify(sortValue(right));
}

function histogram(values, formatter = String) {
  const counts = {};
  for (const value of values) {
    const key = formatter(value);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function minMaxFinite(values) {
  let minimum = Number.POSITIVE_INFINITY;
  let maximum = Number.NEGATIVE_INFINITY;
  let finite = 0;
  let nonFinite = 0;
  for (const value of values) {
    if (Number.isFinite(value)) {
      finite += 1;
      if (value < minimum) minimum = value;
      if (value > maximum) maximum = value;
    } else {
      nonFinite += 1;
    }
  }
  return {
    count: values.length,
    finite,
    nonFinite,
    min: finite ? minimum : null,
    max: finite ? maximum : null,
  };
}

function typedFloatArrayHash(values) {
  const buffer = Buffer.allocUnsafe(values.length * 4);
  for (let index = 0; index < values.length; index += 1) {
    buffer.writeFloatLE(values[index], index * 4);
  }
  return sha256(buffer);
}

function runLengthEncode(values) {
  const groups = [];
  for (const value of values) {
    const current = groups.at(-1);
    if (current && current.value === value) {
      current.count += 1;
    } else {
      groups.push({ value, count: 1 });
    }
  }
  return groups;
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

const checks = [];
function check(category, id, condition, actual, expected) {
  const passed = Boolean(condition);
  checks.push({
    category,
    id,
    passed,
    actual,
    expected,
  });
  return passed;
}

function checkEqual(category, id, actual, expected) {
  return check(category, id, sameJson(actual, expected), actual, expected);
}

function checkIdentity(category, prefix, actual, expected) {
  checkEqual(category, `${prefix}.bytes`, actual.bytes, expected.bytes);
  checkEqual(category, `${prefix}.sha256`, actual.sha256, expected.sha256);
}

function walkFiles(root, current = root) {
  const result = [];
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    const fullPath = path.join(current, entry.name);
    if (entry.isDirectory()) {
      result.push(...walkFiles(root, fullPath));
    } else if (entry.isFile()) {
      result.push({
        path: fullPath,
        relativePath: path.relative(root, fullPath).replaceAll('\\', '/'),
      });
    }
  }
  return result;
}

function readEvidenceInventory() {
  const evidenceDirs = [
    'ghidra-callers',
    'ghidra-controller-factories',
    'ghidra-disasm',
    'ghidra-lighting',
    'ghidra-pixel-base',
    'ghidra-renderer-range',
    'ghidra-state-setters',
    'ghidra-temp',
    'ghidra-xrefs',
  ];
  const entries = [];
  for (const dirName of evidenceDirs) {
    const dirPath = path.join(outputDir, dirName);
    if (!fs.existsSync(dirPath)) continue;
    for (const file of walkFiles(dirPath)) {
      const buffer = fs.readFileSync(file.path);
      entries.push({
        relativePath: `${dirName}/${path.relative(dirPath, file.path).replaceAll('\\', '/')}`,
        bytes: buffer.length,
        sha256: sha256(buffer),
        buffer,
      });
    }
  }
  entries.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
  return entries;
}

function parsePe(buffer) {
  if (buffer.length < 0x40 || buffer.toString('ascii', 0, 2) !== 'MZ') {
    throw new Error('gayax.bin 缺少 MZ 头');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0') {
    throw new Error('gayax.bin 缺少 PE 签名');
  }
  const coffOffset = peOffset + 4;
  const machine = buffer.readUInt16LE(coffOffset);
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const characteristics = buffer.readUInt16LE(coffOffset + 18);
  const optionalOffset = coffOffset + 20;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const entryPointRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sizeOfHeaders = buffer.readUInt32LE(optionalOffset + 60);
  const numberRvaAndSizes = buffer.readUInt32LE(optionalOffset + 92);
  const importDirectoryOffset = optionalOffset + 96 + 8;
  const importRva = buffer.readUInt32LE(importDirectoryOffset);
  const importSize = buffer.readUInt32LE(importDirectoryOffset + 4);

  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const zeroIndex = rawName.indexOf(0);
    sections.push({
      name: rawName.toString('ascii', 0, zeroIndex < 0 ? 8 : zeroIndex),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
      characteristics: buffer.readUInt32LE(offset + 36),
    });
  }

  function rvaToFileOffset(rva, allowZeroFill = false) {
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (rva < section.virtualAddress || rva >= section.virtualAddress + span) {
        continue;
      }
      const delta = rva - section.virtualAddress;
      if (delta < section.rawSize) {
        const fileOffset = section.rawPointer + delta;
        if (fileOffset < buffer.length) return fileOffset;
      }
      if (allowZeroFill) return null;
    }
    return null;
  }

  function fileOffsetToRva(fileOffset) {
    for (const section of sections) {
      if (
        fileOffset >= section.rawPointer
        && fileOffset < section.rawPointer + section.rawSize
      ) {
        return section.virtualAddress + (fileOffset - section.rawPointer);
      }
    }
    return null;
  }

  function fileOffsetToVa(fileOffset) {
    const rva = fileOffsetToRva(fileOffset);
    return rva === null ? null : imageBase + rva;
  }

  function vaToFileOffset(va) {
    return rvaToFileOffset(va - imageBase);
  }

  function sectionForRva(rva) {
    for (const section of sections) {
      const span = Math.max(section.virtualSize, section.rawSize);
      if (rva >= section.virtualAddress && rva < section.virtualAddress + span) {
        return section.name;
      }
    }
    return null;
  }

  function readCStringAtRva(rva, maximum = 512) {
    const offset = rvaToFileOffset(rva);
    if (offset === null) throw new Error(`字符串 RVA 无法映射：${hex(rva)}`);
    const end = Math.min(buffer.length, offset + maximum);
    const zeroIndex = buffer.subarray(offset, end).indexOf(0);
    return buffer.toString('ascii', offset, zeroIndex < 0 ? end : offset + zeroIndex);
  }

  const imports = [];
  if (importRva && importSize) {
    const descriptorOffset = rvaToFileOffset(importRva);
    if (descriptorOffset === null) throw new Error('无法映射导入目录');
    for (let descriptorIndex = 0; descriptorIndex < 512; descriptorIndex += 1) {
      const offset = descriptorOffset + descriptorIndex * 20;
      if (offset + 20 > buffer.length) break;
      const originalFirstThunk = buffer.readUInt32LE(offset);
      const timestamp = buffer.readUInt32LE(offset + 4);
      const forwarderChain = buffer.readUInt32LE(offset + 8);
      const nameRva = buffer.readUInt32LE(offset + 12);
      const firstThunk = buffer.readUInt32LE(offset + 16);
      if (
        originalFirstThunk === 0
        && timestamp === 0
        && forwarderChain === 0
        && nameRva === 0
        && firstThunk === 0
      ) {
        break;
      }
      const dllName = readCStringAtRva(nameRva);
      const thunkRva = originalFirstThunk || firstThunk;
      const thunkOffset = rvaToFileOffset(thunkRva);
      if (thunkOffset === null) throw new Error(`无法映射 thunk：${dllName}`);
      const functions = [];
      for (let thunkIndex = 0; thunkIndex < 65_536; thunkIndex += 1) {
        const entryOffset = thunkOffset + thunkIndex * 4;
        if (entryOffset + 4 > buffer.length) break;
        const thunk = buffer.readUInt32LE(entryOffset);
        if (thunk === 0) break;
        const iatVa = imageBase + firstThunk + thunkIndex * 4;
        if ((thunk & 0x80000000) !== 0) {
          functions.push({
            ordinal: thunk & 0xffff,
            name: null,
            iatVa,
            iatVaHex: hex(iatVa),
          });
        } else {
          const hintOffset = rvaToFileOffset(thunk & 0x7fffffff);
          if (hintOffset === null) throw new Error(`无法映射导入名：${dllName}`);
          const hint = buffer.readUInt16LE(hintOffset);
          const end = buffer.indexOf(0, hintOffset + 2);
          const name = buffer.toString('ascii', hintOffset + 2, end);
          functions.push({
            ordinal: null,
            name,
            hint,
            iatVa,
            iatVaHex: hex(iatVa),
          });
        }
      }
      imports.push({
        name: dllName,
        nameRva,
        originalFirstThunk,
        firstThunk,
        functions,
      });
    }
  }

  return {
    peOffset,
    machine,
    machineHex: hex(machine, 4),
    sectionCount,
    optionalHeaderSize,
    characteristics,
    optionalMagic,
    optionalMagicHex: hex(optionalMagic, 4),
    entryPointRva,
    entryPointVa: imageBase + entryPointRva,
    imageBase,
    sizeOfImage,
    sizeOfHeaders,
    numberRvaAndSizes,
    importRva,
    importSize,
    sections,
    imports,
    rvaToFileOffset,
    fileOffsetToRva,
    fileOffsetToVa,
    vaToFileOffset,
    sectionForRva,
  };
}

function findAsciiMatches(buffer, pe, text) {
  const matches = [];
  let offset = 0;
  while ((offset = buffer.indexOf(text, offset)) >= 0) {
    const rva = pe.fileOffsetToRva(offset);
    matches.push({
      fileOffset: offset,
      fileOffsetHex: hex(offset),
      va: rva === null ? null : pe.imageBase + rva,
      vaHex: rva === null ? null : hex(pe.imageBase + rva),
      section: rva === null ? null : pe.sectionForRva(rva),
    });
    offset += 1;
  }
  return matches;
}

function readFloatAtVa(buffer, pe, va) {
  const offset = pe.vaToFileOffset(va);
  if (offset === null) return null;
  const value = buffer.readFloatLE(offset);
  return {
    va,
    vaHex: hex(va),
    fileOffset: offset,
    fileOffsetHex: hex(offset),
    rawBitsHex: bytesToHex(buffer.subarray(offset, offset + 4)),
    value,
  };
}

function verifyCallAnchors(buffer, pe) {
  return E8_CALL_ANCHORS.map((anchor) => {
    const offset = pe.vaToFileOffset(anchor.siteVa);
    let opcode = null;
    let relative = null;
    let resolvedTargetVa = null;
    if (offset !== null && offset + 5 <= buffer.length) {
      opcode = buffer[offset];
      relative = opcode === 0xe8 ? buffer.readInt32LE(offset + 1) : null;
      resolvedTargetVa = opcode === 0xe8
        ? (anchor.siteVa + 5 + relative) >>> 0
        : null;
    }
    return {
      callerVa: anchor.callerVa,
      callerVaHex: hex(anchor.callerVa),
      targetVa: anchor.targetVa,
      targetVaHex: hex(anchor.targetVa),
      siteVa: anchor.siteVa,
      siteVaHex: hex(anchor.siteVa),
      siteFileOffset: offset,
      siteFileOffsetHex: offset === null ? null : hex(offset),
      opcodeHex: opcode === null ? null : hex(opcode, 2),
      relative,
      resolvedTargetVa,
      resolvedTargetVaHex: resolvedTargetVa === null ? null : hex(resolvedTargetVa),
      matches: opcode === 0xe8 && resolvedTargetVa === anchor.targetVa,
      note: anchor.note ?? null,
    };
  });
}

function parseZonesText(buffer) {
  const text = new TextDecoder('gb18030').decode(buffer).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const zones = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^#(\d+)$/.exec(lines[index].trim());
    if (!match) continue;
    if (index + 5 >= lines.length) {
      throw new Error(`zones.txt 在 #${match[1]} 处截断`);
    }
    const rawName = lines[index + 1].trim();
    const coordinate = lines[index + 2].trim().split(/\s+/).map(Number);
    const [width, height] = lines[index + 4].trim().split(/\s+/).map(Number);
    const [originX, originY] = lines[index + 5].trim().split(/\s+/).map(Number);
    zones.push({
      id: Number(match[1]),
      name: rawName,
      coordinateX: coordinate[0],
      coordinateY: coordinate[1],
      type: Number(lines[index + 3].trim()),
      width,
      height,
      originX,
      originY,
      sourceLine: index + 1,
    });
  }
  return zones;
}

function nifForZone(zoneId) {
  return zoneId % 100 === 22 ? '/z222.NIF' : `/z${zoneId}.NIF`;
}

function groupBy(objects, keyFn) {
  const map = new Map();
  for (const object of objects) {
    const key = keyFn(object);
    const list = map.get(key) ?? [];
    list.push(object);
    map.set(key, list);
  }
  return map;
}

function payloadOf(buffer, block) {
  const typeLength = buffer.readUInt32LE(block.offset);
  const payloadOffset = block.offset + 4 + typeLength;
  return {
    offset: payloadOffset,
    data: buffer.subarray(payloadOffset, block.endOffset),
  };
}

function parseEmbeddedPixelData(buffer, block) {
  const payload = payloadOf(buffer, block).data;
  if (payload.length < 144) {
    throw new Error(`NiPixelData #${block.index} payload 过短：${payload.length}`);
  }
  const rawFormatFields = [];
  for (let index = 0; index < 8; index += 1) {
    const value = payload.readUInt32LE(index * 4);
    rawFormatFields.push({
      index,
      offset: index * 4,
      uint32: value,
      hex: hex(value),
    });
  }
  const paletteRef = payload.readInt32LE(32);
  const mipCount = payload.readUInt32LE(36);
  const bytesPerPixel = payload.readUInt32LE(40);
  const mips = [];
  let cursor = 44;
  for (let index = 0; index < mipCount; index += 1) {
    const width = payload.readUInt32LE(cursor);
    const height = payload.readUInt32LE(cursor + 4);
    const dataOffset = payload.readUInt32LE(cursor + 8);
    mips.push({
      level: index,
      width,
      height,
      dataOffset,
      expectedBytes: width * height * bytesPerPixel,
    });
    cursor += 12;
  }
  const payloadLengthField = payload.readUInt32LE(cursor);
  cursor += 4;
  const pixelData = payload.subarray(cursor);
  return {
    blockIndex: block.index,
    blockOffset: block.offset,
    blockBytes: block.byteLength,
    payloadBytes: payload.length,
    headerBytes: cursor,
    rawFormatFields,
    rawFormatHex: bytesToHex(payload.subarray(0, 32)),
    paletteRef,
    mipCount,
    bytesPerPixel,
    mips,
    payloadLengthField,
    pixelBytes: pixelData.length,
    trailingUnparsedBytes: payload.length - cursor - pixelData.length,
    pixelPayloadSha256: sha256(pixelData),
    headerSha256: sha256(payload.subarray(0, cursor)),
  };
}

function parseKeyframeDataPayload(buffer, block) {
  const payload = payloadOf(buffer, block).data;
  let cursor = 0;
  const requireBytes = (count, label) => {
    if (cursor + count > payload.length) {
      throw new Error(`NiKeyframeData #${block.index} ${label} 越界`);
    }
  };
  const readU32 = (label) => {
    requireBytes(4, label);
    const value = payload.readUInt32LE(cursor);
    cursor += 4;
    return value;
  };
  const readF32 = (label) => {
    requireBytes(4, label);
    const value = payload.readFloatLE(cursor);
    cursor += 4;
    return value;
  };

  const rotationKeyCount = readU32('rotationKeyCount');
  const rotationType = readU32('rotationType');
  const rotationKeys = [];
  for (let index = 0; index < rotationKeyCount; index += 1) {
    rotationKeys.push({
      index,
      time: readF32(`rotationKey[${index}].time`),
      quaternionWxyz: [
        readF32(`rotationKey[${index}].w`),
        readF32(`rotationKey[${index}].x`),
        readF32(`rotationKey[${index}].y`),
        readF32(`rotationKey[${index}].z`),
      ],
    });
  }
  const translationKeyCount = readU32('translationKeyCount');
  if (translationKeyCount !== 0) {
    throw new Error(`NiKeyframeData #${block.index} 出现未预期平移关键帧`);
  }
  const scaleKeyCount = readU32('scaleKeyCount');
  if (scaleKeyCount !== 0) {
    throw new Error(`NiKeyframeData #${block.index} 出现未预期缩放关键帧`);
  }
  return {
    blockIndex: block.index,
    blockBytes: block.byteLength,
    payloadBytes: payload.length,
    consumedBytes: cursor,
    trailingBytes: payload.length - cursor,
    payloadSha256: sha256(payload),
    rotationKeyCount,
    rotationType,
    rotationKeys,
    translationKeyCount,
    scaleKeyCount,
  };
}

function parseParticleSystemHeader(buffer, block) {
  const payload = payloadOf(buffer, block).data;
  if (payload.length < 26) {
    throw new Error(`NiParticleSystemController #${block.index} payload 过短`);
  }
  const header = {
    nextControllerRef: payload.readInt32LE(0),
    flags: payload.readUInt16LE(4),
    frequency: payload.readFloatLE(6),
    phase: payload.readFloatLE(10),
    startTime: payload.readFloatLE(14),
    endTime: payload.readFloatLE(18),
    targetRef: payload.readInt32LE(22),
  };
  const tail = payload.subarray(26);
  return {
    blockIndex: block.index,
    blockOffset: block.offset,
    blockBytes: block.byteLength,
    payloadBytes: payload.length,
    headerBytes: 26,
    header,
    tailBytes: tail.length,
    tailSha256: sha256(tail),
    tailSampleHex: bytesToHex(tail.subarray(0, 24)),
  };
}

function parseGrowFadePayload(buffer, block) {
  const payload = payloadOf(buffer, block).data;
  if (payload.length !== 16) {
    throw new Error(`NiParticleGrowFade #${block.index} payload=${payload.length}`);
  }
  return {
    blockIndex: block.index,
    blockBytes: block.byteLength,
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    firstRef: payload.readInt32LE(0),
    controllerRef: payload.readInt32LE(4),
    grow: payload.readFloatLE(8),
    fade: payload.readFloatLE(12),
    rawHex: bytesToHex(payload),
  };
}

function summarizeParticleData(geometry) {
  const particle = geometry.particleSystem;
  const positionValues = Array.from(geometry.positions);
  const sizeValues = Array.from(particle.sizes);
  const rotationValues = Array.from(particle.rotations);
  return {
    blockIndex: geometry.index,
    vertexCount: geometry.vertexCount,
    particleRadius: particle.particleRadius,
    activeParticleCount: particle.activeParticleCount,
    hasPositions: geometry.hasVertices,
    hasNormals: geometry.hasNormals,
    hasVertexColors: geometry.hasVertexColors,
    uvSetCount: geometry.uvSetCount,
    triangleCount: geometry.triangleCount,
    hasParticleSizes: particle.hasParticleSizes,
    hasParticleRotations: particle.hasParticleRotations,
    positions: {
      ...minMaxFinite(positionValues),
      sha256: typedFloatArrayHash(positionValues),
      sampleFirstThree: positionValues.slice(0, 9),
    },
    sizes: {
      ...minMaxFinite(sizeValues),
      sha256: typedFloatArrayHash(sizeValues),
      sampleFirstThree: sizeValues.slice(0, 3),
    },
    rotations: {
      ...minMaxFinite(rotationValues),
      sha256: typedFloatArrayHash(rotationValues),
      sampleFirstThreeQuaternions: [
        rotationValues.slice(0, 4),
        rotationValues.slice(4, 8),
        rotationValues.slice(8, 12),
      ],
    },
  };
}

function summarizeControllerChains(blocks, rawParticleHeadersByIndex) {
  const timeControllerTypes = new Set([
    'NiUVController',
    'NiFlipController',
    'NiKeyframeController',
  ]);
  const controllers = blocks.filter((block) => (
    timeControllerTypes.has(block.type)
    || rawParticleHeadersByIndex.has(block.index)
  ));
  const controllerIndexSet = new Set(controllers.map((block) => block.index));
  const nextByIndex = new Map();
  for (const block of controllers) {
    const next = rawParticleHeadersByIndex.has(block.index)
      ? rawParticleHeadersByIndex.get(block.index).header.nextControllerRef
      : block.nextControllerRef;
    nextByIndex.set(block.index, next);
  }
  const referencedAsNext = new Set(
    [...nextByIndex.values()].filter((ref) => ref >= 0),
  );
  const heads = controllers.filter((block) => !referencedAsNext.has(block.index));
  const attachments = new Map();
  for (const block of blocks) {
    if (
      Number.isInteger(block.controllerRef)
      && block.controllerRef >= 0
      && controllerIndexSet.has(block.controllerRef)
    ) {
      const list = attachments.get(block.controllerRef) ?? [];
      list.push({
        blockIndex: block.index,
        type: block.type,
        name: block.name ?? null,
      });
      attachments.set(block.controllerRef, list);
    }
  }
  let danglingNextCount = 0;
  let attachedHeadCount = 0;
  let unattachedHeadCount = 0;
  let cycleCount = 0;
  let maxChainLength = 0;
  const chainLengths = [];
  const chainTypes = [];
  for (const head of heads) {
    if ((attachments.get(head.index) ?? []).length > 0) attachedHeadCount += 1;
    else unattachedHeadCount += 1;
    const seen = new Set();
    const types = [];
    let current = head.index;
    let cycle = false;
    while (current >= 0) {
      if (seen.has(current)) {
        cycle = true;
        cycleCount += 1;
        break;
      }
      if (!controllerIndexSet.has(current)) {
        danglingNextCount += 1;
        break;
      }
      seen.add(current);
      types.push(blocks[current].type);
      const next = nextByIndex.get(current);
      if (next === undefined) {
        danglingNextCount += 1;
        break;
      }
      current = next;
    }
    chainLengths.push(seen.size);
    chainTypes.push(types.join('>'));
    maxChainLength = Math.max(maxChainLength, seen.size);
    if (cycle) break;
  }
  return {
    controllerCount: controllers.length,
    headCount: heads.length,
    attachedHeadCount,
    unattachedHeadCount,
    danglingNextCount,
    cycleCount,
    maxChainLength,
    chainLengthHistogram: histogram(chainLengths),
    chainTypeHistogram: histogram(chainTypes),
    heads: heads.map((head) => ({
      blockIndex: head.index,
      type: head.type,
      attachedFrom: attachments.get(head.index) ?? [],
      chainLength: chainLengths[heads.indexOf(head)],
    })),
  };
}

function makeMaterialStateSummary(blocks, sourceTextures) {
  const texturingProperties = blocks.filter((block) => block.type === 'NiTexturingProperty');
  const materials = blocks.filter((block) => block.type === 'NiMaterialProperty');
  const alphaProperties = blocks.filter((block) => block.type === 'NiAlphaProperty');
  const zbufferProperties = blocks.filter((block) => block.type === 'NiZBufferProperty');
  const vertexColorProperties = blocks.filter(
    (block) => block.type === 'NiVertexColorProperty',
  );
  const stencilProperties = blocks.filter((block) => block.type === 'NiStencilProperty');
  const texturingSlots = texturingProperties.flatMap((block) => block.slots.map((slot) => ({
    slot: slot.slot,
    uvSet: slot.uvSet,
    clampMode: slot.clampMode,
    filterMode: slot.filterMode,
    sourceRef: slot.sourceRef,
  })));
  const triShapes = blocks.filter(
    (block) => block.type === 'NiTriShape' || block.type === 'NiTriStrips',
  );
  return {
    counts: {
      triShapes: triShapes.length,
      shapesWithDirectMaterial: triShapes.filter((shape) => shape.propertyRefs.some(
        (ref) => ref >= 0 && blocks[ref].type === 'NiMaterialProperty',
      )).length,
      shapesWithDirectTexturing: triShapes.filter((shape) => shape.propertyRefs.some(
        (ref) => ref >= 0 && blocks[ref].type === 'NiTexturingProperty',
      )).length,
      texturingProperties: texturingProperties.length,
      materialProperties: materials.length,
      alphaProperties: alphaProperties.length,
      zbufferProperties: zbufferProperties.length,
      vertexColorProperties: vertexColorProperties.length,
      stencilProperties: stencilProperties.length,
      sourceTextures: sourceTextures.length,
    },
    texturing: {
      flagsHistogram: histogram(texturingProperties.map((block) => block.flags)),
      applyModeHistogram: histogram(texturingProperties.map((block) => block.applyMode)),
      slotHistogram: histogram(
        texturingSlots,
        (slot) => `${slot.slot}/uv${slot.uvSet}/clamp${slot.clampMode}/filter${slot.filterMode}`,
      ),
    },
    material: {
      flagsHistogram: histogram(materials.map((block) => block.flags)),
      alphaHistogram: histogram(materials.map((block) => block.alpha)),
      glossinessHistogram: histogram(materials.map((block) => block.glossiness)),
    },
    alpha: {
      flagsThresholdHistogram: histogram(
        alphaProperties,
        (block) => `${block.flags}/${block.threshold}`,
      ),
      decodedHistogram: histogram(
        alphaProperties,
        (block) => JSON.stringify(block.decoded),
      ),
    },
    zbuffer: {
      flagsFunctionHistogram: histogram(
        zbufferProperties,
        (block) => `${block.flags}/${block.function}`,
      ),
      decodedHistogram: histogram(
        zbufferProperties,
        (block) => JSON.stringify(block.decoded),
      ),
    },
    vertexColor: {
      flagsVertexModeLightingModeHistogram: histogram(
        vertexColorProperties,
        (block) => `${block.flags}/${block.vertexMode}/${block.lightingMode}`,
      ),
    },
    stencil: stencilProperties.map((block) => ({
      blockIndex: block.index,
      flags: block.flags,
      enabled: block.enabled,
      testFunction: block.testFunction,
      reference: block.reference,
      mask: block.mask,
      failAction: block.failAction,
      zFailAction: block.zFailAction,
      passAction: block.passAction,
      drawMode: block.drawMode,
      doubleSided: block.doubleSided,
    })),
  };
}

function mergeHistogram(target, source) {
  for (const [key, value] of Object.entries(source)) {
    target[key] = (target[key] ?? 0) + value;
  }
  return target;
}

function prioritySequence(modelType, stage, special) {
  const sequence = [];
  const push = (values) => sequence.push(...values);
  if (stage === 4) {
    push(modelType === 1 || modelType === 9 ? [13, 12, 11] : [11, 13, 12]);
    return sequence;
  }
  if (modelType === 0 || modelType === 2) {
    if (stage === 3) push([8, 9, 10]);
    if (stage === 1) push([1, 0, 2, 5]);
    else push([2, 5, 1, 0]);
    push([3, 4]);
    return sequence;
  }
  if (modelType === 4 && stage !== 1 && stage !== 2) push([8]);
  if (modelType === 5 && stage !== 1 && stage !== 2) push([9]);
  if (modelType === 6 && stage !== 1 && stage !== 2) push([10]);
  if (modelType === 8) {
    push([11, 13, 12]);
    return sequence;
  }
  if (modelType === 9) {
    push([12, 13, 11]);
    return sequence;
  }
  if (![1, 3, 4, 5, 6].includes(modelType)) return sequence;
  if (stage === 3) push(special === 1 ? [8, 9, 10] : [9, 10, 8]);
  if (stage === 1) {
    push(special === 1 ? [3, 4, 5] : [4, 5, 3]);
    return sequence;
  }
  push([5]);
  push(special === 1 ? [3, 4] : [4, 3]);
  return sequence;
}

function evidenceGrades() {
  return {
    A: '输入哈希；PE/节/导入/字符串/调用点；NIF 块表、引用闭包、几何/贴图/控制器原始字段；NiPixelData/Keyframe/GrowFade 字节布局。',
    B: 'raw render/stage state 数值与调用链；FUN_006132a0 候选优先级控制流；UV/Flip/粒子控制链；状态号到 D3D8 语义的对应。',
    C: 'UV 精确插值/wrap；Flip 帧索引；Keyframe 插值与粒子发射/寿命/GrowFade；透明排序/混合逐像素结果；材质类型与 stage 业务枚举名；x87 动态轨迹。',
  };
}

function buildParticleGroups(buffer, parsed) {
  const blocks = parsed.blocks;
  const rotatingObjects = blocks.filter((block) => block.type === 'NiRotatingParticles');
  const rawParticleBlocks = blocks.filter(
    (block) => block.type === 'NiParticleSystemController',
  );
  const systemHeaders = new Map();
  for (const block of rawParticleBlocks) {
    systemHeaders.set(block.index, parseParticleSystemHeader(buffer, block));
  }
  const growFades = blocks
    .filter((block) => block.type === 'NiParticleGrowFade')
    .map((block) => parseGrowFadePayload(buffer, block));
  const growFadeByController = groupBy(growFades, (entry) => entry.controllerRef);
  const groups = rotatingObjects.map((particleObject) => {
    const systemHeader = systemHeaders.get(particleObject.controllerRef) ?? null;
    const growFadeEntries = growFadeByController.get(particleObject.controllerRef) ?? [];
    const data = blocks[particleObject.dataRef];
    return {
      objectBlockIndex: particleObject.index,
      objectName: particleObject.name,
      objectControllerRef: particleObject.controllerRef,
      dataBlockIndex: particleObject.dataRef,
      dataBlockType: data.type,
      system: systemHeader,
      growFades: growFadeEntries,
      particleData: data.type === 'NiRotatingParticlesData'
        ? summarizeParticleData(data)
        : null,
    };
  });
  return {
    rotatingObjects,
    rawParticleBlocks,
    systemHeaders,
    growFades,
    groups,
  };
}

function materialSelectionContract(sourceText, sourceIdentity) {
  const cases = [
    { modelType: 0, stage: 1, special: 0, expected: [1, 0, 2, 5, 3, 4] },
    { modelType: 0, stage: 3, special: 1, expected: [8, 9, 10, 2, 5, 1, 0, 3, 4] },
    { modelType: 2, stage: 2, special: 0, expected: [2, 5, 1, 0, 3, 4] },
    { modelType: 1, stage: 1, special: 0, expected: [4, 5, 3] },
    { modelType: 1, stage: 1, special: 1, expected: [3, 4, 5] },
    { modelType: 1, stage: 2, special: 0, expected: [5, 4, 3] },
    { modelType: 1, stage: 2, special: 1, expected: [5, 3, 4] },
    { modelType: 1, stage: 3, special: 0, expected: [9, 10, 8, 5, 4, 3] },
    { modelType: 1, stage: 3, special: 1, expected: [8, 9, 10, 5, 3, 4] },
    { modelType: 4, stage: 3, special: 0, expected: [8, 9, 10, 8, 5, 4, 3] },
    { modelType: 5, stage: 2, special: 1, expected: [5, 3, 4] },
    { modelType: 6, stage: 0, special: 0, expected: [10, 5, 4, 3] },
    { modelType: 8, stage: 2, special: 0, expected: [11, 13, 12] },
    { modelType: 9, stage: 2, special: 0, expected: [12, 13, 11] },
    { modelType: 9, stage: 4, special: 0, expected: [13, 12, 11] },
    { modelType: 3, stage: 2, special: 0, expected: [5, 4, 3] },
    { modelType: 7, stage: 2, special: 1, expected: [] },
  ].map((entry) => ({
    ...entry,
    actual: prioritySequence(entry.modelType, entry.stage, entry.special),
  }));
  return {
    schemaVersion: SCHEMA_VERSION,
    functionName: 'FUN_006132a0',
    functionEntryVa: 0x006132a0,
    functionEntryVaHex: '0x006132a0',
    source: {
      path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__006132a0__FUN_006132a0.c',
      bytes: sourceIdentity.bytes,
      sha256: sourceIdentity.sha256,
      lineCount: sourceText.split(/\r?\n/).length,
    },
    directCallers: [
      { siteVa: 0x0060c80e, siteVaHex: '0x0060c80e' },
      { siteVa: 0x006184a7, siteVaHex: '0x006184a7' },
    ],
    inputContract: {
      param1: 'int*；param1[0] 为模型/材质类型码',
      param2: 'int*；param2[0] 为 stage/category，param2[2] 为 special flag（仅精确值 1 走 special 分支）',
      param3: 'int*；候选纹理槽指针数组，索引 0..13',
      availabilityProbe: 'FUN_005bc2b0 返回对象虚表 +0xc(纹理指针) 检查候选是否可用',
      returnValue: '首个可用候选槽指针；无可用返回 0',
    },
    rules: [
      {
        order: 1,
        condition: 'stage==4',
        behavior: 'modelType in {1,9}: [13]->[12]->[11]；其余: [11]->[13]->[12]；不落入后续分支',
      },
      {
        order: 2,
        condition: 'modelType in {0,2}',
        behavior: 'stage==3 先试 [8]->[9]->[10]；stage==1 试 [1]->[0]->[2]->[5]，否则 [2]->[5]->[1]->[0]；随后 [3]->[4]；不落入后续分支',
      },
      {
        order: 3,
        condition: 'modelType in {4,5,6} 且 stage not in {1,2}',
        behavior: '分别预试 [8]/[9]/[10]；缺失时继续通用 stage 选择',
      },
      {
        order: 4,
        condition: 'modelType==8 / modelType==9',
        behavior: '分别只检查 [11]->[13]->[12] / [12]->[13]->[11]',
      },
      {
        order: 5,
        condition: 'modelType in {1,3,4,5,6}',
        behavior: 'stage==3: special==1 用 [8]->[9]->[10]，否则 [9]->[10]->[8]；stage==1: special==1 用 [3]->[4]->[5]，否则 [4]->[5]->[3]；其余 stage: 先 [5]，special!=1 用 [4]->[3]，special==1 用 [3]->[4]',
      },
      {
        order: 6,
        condition: '其余 modelType',
        behavior: '返回 0',
      },
    ],
    verifiedPriorityCases: cases,
    sourceChecks: {
      managerVirtualProbeOccurrences: (sourceText.match(/\*piVar3 \+ 0xc/g) ?? []).length,
      candidateArrayReferences: (sourceText.match(/param_3\[/g) ?? []).length,
      containsStage4: sourceText.includes('if (iVar1 == 4)'),
      containsSpecialGate: sourceText.includes('param_2[2] == 1'),
    },
    evidenceGrade: {
      candidatePriorityControlFlow: 'B（Ghidra 反编译与调用点一致，未做运行态逐材质互证）',
      businessEnumNames: 'C（类型码与 stage/category 的业务枚举名未从符号/头文件闭合）',
    },
    openItems: [
      'param1[0] 与 param2[0] 的业务枚举名称仍待运行态或调试符号闭合。',
      '纹理管理器 FUN_005bc2b0 内部真实可用判定与各槽最终画面尚需原程序运行态互证。',
    ],
  };
}

function buildFixedPipeline(params) {
  const {
    pe,
    clientBuffer,
    evidenceByPath,
    engineStrings,
    callAnchors,
    constants,
  } = params;
  const importedDllNames = pe.imports.map((entry) => entry.name);
  const importedFunctionNames = pe.imports.flatMap(
    (entry) => entry.functions.map((fn) => fn.name).filter(Boolean),
  );
  const source = (relativePath) => evidenceByPath.get(relativePath)?.buffer.toString('utf8') ?? '';
  const rendererCreate = source('ghidra-xrefs/gayax.bin__00603aa0__FUN_00603aa0.c');
  const stateSetter = source('ghidra-state-setters/gayax.bin__0060f810__FUN_0060f810.c');
  const stageSetter = source('ghidra-state-setters/gayax.bin__0060f850__FUN_0060f850.c');
  const stageDefaults = source('ghidra-renderer-range/gayax.bin__00612050__FUN_00612050.c');
  const stateModel = source('ghidra-renderer-range/gayax.bin__00613b00__FUN_00613b00.c');
  const submitState = source('ghidra-renderer-range/gayax.bin__00610620__FUN_00610620.c');
  const alpha = source('ghidra-renderer-range/gayax.bin__00610850__FUN_00610850.c');
  const stencil = source('ghidra-renderer-range/gayax.bin__00611010__FUN_00611010.c');
  const lighting = source('ghidra-renderer-range/gayax.bin__00613f70__FUN_00613f70.c');
  const transparent = source('ghidra-renderer-range/gayax.bin__00614360__FUN_00614360.c');
  const uvDisasm = source('ghidra-disasm/uv-controller.txt');
  const timeDisasm = source('ghidra-disasm/time-controller.txt');
  const filterLookup = source('ghidra-state-setters/gayax.bin__0060f9f0__FUN_0060f9f0.c');
  const dataBaseRva = pe.sections.find((section) => section.name === '.data')?.virtualAddress ?? null;
  const filterTablesRva = dataBaseRva === null ? null : 0x008c20d0 - pe.imageBase;
  return {
    schemaVersion: SCHEMA_VERSION,
    scope: 'gayax.bin 静态渲染引擎与 fixed-function 状态合同；不包含运行态截帧或逐像素输出。',
    engineIdentity: {
      versionString: 'NetImmerse Version 4.2.1.0',
      versionMatches: engineStrings.netImmerse.occurrences,
      rendererName: 'NiDX8Renderer',
      rendererMatches: engineStrings.niDx8Renderer.occurrences,
      dynamicLibraryName: 'D3D8.DLL',
      dynamicFactoryName: 'Direct3DCreate8',
    },
    direct3DLoading: {
      d3d8InStaticImportTable: importedDllNames.some(
        (name) => name.toLowerCase() === 'd3d8.dll',
      ),
      d3d9InStaticImportTable: importedDllNames.some(
        (name) => name.toLowerCase() === 'd3d9.dll',
      ),
      ddrawInStaticImportTable: importedDllNames.some(
        (name) => name.toLowerCase() === 'ddraw.dll',
      ),
      ddrawImportedFunctions: pe.imports
        .filter((entry) => entry.name.toLowerCase() === 'ddraw.dll')
        .flatMap((entry) => entry.functions.map((fn) => fn.name)),
      kernel32LoadLibraryAIatVaHex: pe.imports
        .flatMap((entry) => entry.functions)
        .find((fn) => fn.name === 'LoadLibraryA')?.iatVaHex ?? null,
      kernel32GetProcAddressIatVaHex: pe.imports
        .flatMap((entry) => entry.functions)
        .find((fn) => fn.name === 'GetProcAddress')?.iatVaHex ?? null,
      functionVaHex: '0x00603aa0',
      sourcePath: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-xrefs/gayax.bin__00603aa0__FUN_00603aa0.c',
      sourceSha256: evidenceByPath.get(
        'ghidra-xrefs/gayax.bin__00603aa0__FUN_00603aa0.c',
      )?.sha256 ?? null,
      sequence: [
        'LoadLibraryA("D3D8.DLL")',
        'GetProcAddress(hModule,"Direct3DCreate8")',
        'Direct3DCreate8(0xdc)',
        'FUN_00613b00 创建 0x94-byte / 0x25-entry 状态模型',
      ],
      binaryAnchors: {
        d3d8UpperHex: engineStrings.d3d8Upper.matches[0]?.vaHex ?? null,
        d3d8LowerHex: engineStrings.d3d8Lower.matches[0]?.vaHex ?? null,
        direct3DCreate8: engineStrings.direct3DCreate8.matches[0]?.vaHex ?? null,
      },
      sourceChecks: {
        loadLibrary: rendererCreate.includes('LoadLibraryA(s_D3D8_DLL_0080b26c)'),
        getProcAddress: rendererCreate.includes(
          'GetProcAddress(hModule,s_Direct3DCreate8_0080b25c)',
        ),
        callFactory: rendererCreate.includes('(*DAT_008c2030)(0xdc)'),
        createStateModel: rendererCreate.includes('FUN_00613b00'),
      },
      evidenceGrade: 'A',
    },
    peSections: pe.sections.map((section) => ({
      name: section.name,
      virtualAddress: section.virtualAddress,
      virtualAddressHex: hex(section.virtualAddress),
      virtualSize: section.virtualSize,
      virtualSizeHex: hex(section.virtualSize),
      rawPointer: section.rawPointer,
      rawPointerHex: hex(section.rawPointer),
      rawSize: section.rawSize,
      rawSizeHex: hex(section.rawSize),
    })),
    stateCaches: {
      renderState: {
        functionVaHex: '0x0060f810',
        cacheAddressExpression: 'this+0x1ec+state*8',
        previousAddressExpression: 'this+0x1f0+state*8',
        deviceVirtualCallOffsetHex: '0xc8',
        savePreviousParameter: 'param_4',
        changedOnlyWhen: 'cache[state] != value',
        sourceChecks: {
          cacheOffset0x1ec: stateSetter.includes('0x1ec + param_2 * 8'),
          previousOffset0x1f0: stateSetter.includes('0x1f0 + param_2 * 8'),
          deviceCall0xc8: stateSetter.includes('+ 200)'),
        },
        evidenceGrade: 'A（地址/分支）；B（D3D8 状态语义）',
      },
      stageState: {
        functionVaHex: '0x0060f850',
        cacheAddressExpression: 'this+0x9fc+(stage*0x20+state)*8',
        previousAddressExpression: 'cache+4',
        deviceVirtualCallOffsetHex: '0xfc',
        savePreviousParameter: 'param_5',
        changedOnlyWhen: 'cache[stage,state] != value',
        sourceChecks: {
          cacheOffset0x9fc: stageSetter.includes('0x9fc'),
          stageStride0x20: stageSetter.includes('* 0x20'),
          deviceCall0xfc: stageSetter.includes('+ 0xfc)'),
        },
        evidenceGrade: 'A（地址/分支）；B（D3D8 状态语义）',
      },
    },
    stateModelInitialization: {
      functionVaHex: '0x00613b00',
      allocationBytes: 0x94,
      entryCount: 0x25,
      initializedRawStates: [
        { rawState: 0x8b, value: 0 },
        { rawState: 0x89, value: 0 },
        { rawState: 0x91, value: 0 },
        { rawState: 0x92, value: 0 },
        { rawState: 0x93, value: 0 },
        { rawState: 0x94, value: 0 },
      ],
      sourceChecks: {
        allocation0x94: stateModel.includes('operator_new(0x94)'),
        entryCount0x25: stateModel.includes('param_1[4] = 0x25'),
        ambient0x8b: stateModel.includes('0x8b,0'),
        lighting0x89: stateModel.includes('0x89,0'),
        materialSource0x91to94: [
          '0x94,0',
          '0x93,0',
          '0x91,0',
        ].every((token) => stateModel.includes(token)),
      },
      evidenceGrade: 'A（raw states）；B（语义）',
    },
    submitRawStateContract: {
      functionVaHex: '0x00610620',
      directCallTargets: [
        '0x0060f810',
        '0x00610850',
        '0x00611010',
        '0x00619e00',
        '0x00619e60',
        '0x00610e00',
      ],
      explicitRawStates: [
        { rawState: 0x08, valueExpression: '~object30.flags & 1 | 2' },
        { rawState: 0x09, valueExpression: '(object1c.flags & 1 != 0) + 1' },
        { rawState: 0x0e, valueExpression: '(object34.flags >> 1) & 1' },
        {
          rawState: 0x17,
          valueExpression: 'object34.flags&1 ? table[this+0x1c8+object34+0x18*4] : 8',
        },
        { rawState: 0x22, valueExpression: 'packed 3-byte color via device +0xc8' },
        { rawState: 0x1a, valueExpression: 'object0c.flags & 1' },
        { rawState: 0x1d, valueExpression: 'object20.flags & 1' },
      ],
      callOrder: [
        'FUN_0060f810',
        'FUN_00610850',
        'FUN_00610e00',
        'FUN_00611010',
        'FUN_00619e00',
        'FUN_00619e60',
      ],
      sourceChecks: {
        state8: submitState.includes('FUN_0060f810(8'),
        state9: submitState.includes('FUN_0060f810(9'),
        state0e: submitState.includes('FUN_0060f810(0xe'),
        state17: submitState.includes('FUN_0060f810(0x17'),
        state22: submitState.includes(',0x22,uVar3)'),
        state1a: submitState.includes(',0x1a,uVar3)'),
        state1d: submitState.includes(',0x1d,uVar3)'),
        callsLighting: submitState.includes('FUN_00619e00'),
        callsStageSubmit: submitState.includes('FUN_00619e60'),
      },
      evidenceGrade: 'A（raw state 数值与分支）；B（D3D8 状态语义）',
    },
    alphaStateContract: {
      functionVaHex: '0x00610850',
      nifAlphaFlagDecoding: {
        blendEnable: 'flags & 0x0001',
        sourceBlendIndex: '(flags >> 1) & 0x000f',
        destinationBlendIndex: '(flags >> 5) & 0x000f',
        alphaTestEnable: 'flags & 0x0200',
        alphaTestFunctionIndex: '(flags >> 10) & 0x0007',
        noSorter: 'flags & 0x2000',
        threshold: 'u8 at +0x18',
      },
      rawStateWrites: [
        { rawState: 0x1b, valueSource: 'flags bit0' },
        { rawState: 0x13, valueSource: 'mapping table this+0xe8[sourceBlendIndex]' },
        { rawState: 0x14, valueSource: 'mapping table this+0xe8[destinationBlendIndex]' },
        { rawState: 0x0f, valueSource: 'flags bit 0x200' },
        { rawState: 0x19, valueSource: 'mapping table this+0x114[alphaTestFunctionIndex]' },
        { rawState: 0x18, valueSource: 'byte threshold at +0x18' },
      ],
      sourceChecks: {
        enable0x1b: alpha.includes('0x1b'),
        source0x13: alpha.includes('0x13'),
        dest0x14: alpha.includes('0x14'),
        test0x0f: alpha.includes('0xf'),
        func0x19: alpha.includes('0x19'),
        ref0x18: alpha.includes('0x18'),
        sourceMask: alpha.includes('>> 1 & 0xf'),
        destMask: alpha.includes('0x1e0) >> 5'),
        testMask: alpha.includes('0x200'),
        funcMask: alpha.includes('0x1c00) >> 10'),
      },
      evidenceGrade: 'A（raw state 与 flag 位）；B（D3D8 枚举语义）',
    },
    stencilAndCullStateContract: {
      functionVaHex: '0x00611010',
      rawStateWrites: [
        { rawState: 0x35, valueSource: 'failAction table[this+0x17c+object+0x28]' },
        { rawState: 0x36, valueSource: 'zFailAction table[this+0x17c+object+0x2c]' },
        { rawState: 0x37, valueSource: 'passAction table[this+0x17c+object+0x30]' },
        { rawState: 0x38, valueSource: 'testFunction table[this+0x15c+object+0x1c]' },
        { rawState: 0x39, valueSource: 'reference at object+0x20' },
        { rawState: 0x3a, valueSource: 'mask at object+0x24' },
        { rawState: 0x34, valueSource: 'enabled byte at object+0x18' },
        { rawState: 0x16, valueSource: 'cull table[this+0x194+(this+0x1b4+drawMode*2)*4]' },
      ],
      sourceChecks: {
        fail0x35: stencil.includes('0x35'),
        zFail0x36: stencil.includes('0x36'),
        pass0x37: stencil.includes('0x37'),
        func0x38: stencil.includes('0x38'),
        ref0x39: stencil.includes('0x39'),
        mask0x3a: stencil.includes('0x3a'),
        enable0x34: stencil.includes('0x34'),
        cull0x16: stencil.includes('0x16'),
      },
      evidenceGrade: 'A（raw state 映射）；B（D3D8 枚举语义）',
    },
    stageDefaults: {
      functionVaHex: '0x00612050',
      textureStatesPerStage: [
        { stages: [0], rawStates: [1, 2, 3, 4, 5, 6], values: [2, 2, 0, 2, 2, 0] },
        { stages: [1], rawStates: [1, 2, 3, 4, 5, 6], values: [2, 2, 1, 2, 2, 1] },
        { stages: [2, 3, 4, 5, 6, 7], rawStates: [1, 2, 3, 4, 5, 6], values: [1, 2, 1, 1, 2, 1] },
      ],
      perStageScalarAndEnumDefaults: [
        { rawState: 0x07, rawValueHex: '0x3f000000', value: 0.5 },
        { rawState: 0x08, value: 0 },
        { rawState: 0x09, value: 0 },
        { rawState: 0x0a, rawValueHex: '0x3f000000', value: 0.5 },
        { rawState: 0x16, rawValueHex: '0x3f800000', value: 1.0 },
        { rawState: 0x17, value: 0 },
        { rawState: 0x0b, value: 0 },
        { rawState: 0x0d, value: 1 },
        { rawState: 0x10, value: 1 },
        { rawState: 0x11, value: 1 },
        { rawState: 0x12, value: 0 },
        { rawState: 0x18, value: 0 },
      ],
      appliedStages: '0..7；每 stage 256B cache stride',
      sourceChecks: {
        stageLoopEight: stageDefaults.includes('0x800'),
        stageStride: stageDefaults.includes('uVar5 = uVar5 + 0x100'),
        state7: stageDefaults.includes(',7,0x3f000000)'),
        state10: stageDefaults.includes(',10,0x3f000000)'),
        state22: stageDefaults.includes(',0x16,0x3f800000)'),
        state17: stageDefaults.includes(',0x17,0)'),
        stateD: stageDefaults.includes(',0xd,1)'),
        state10hex: stageDefaults.includes(',0x10,1)'),
        state11hex: stageDefaults.includes(',0x11,1)'),
        state12hex: stageDefaults.includes('FUN_0060f850(iVar7,0x12,0,0)'),
        state18hex: stageDefaults.includes('FUN_0060f850(iVar7,0x18,0,0)'),
      },
      evidenceGrade: 'A（raw default table）；B（D3D8 TSS 语义）',
    },
    lightingAndMaterialSourceContract: {
      functionVaHexes: ['0x00613f70', '0x00614360'],
      materialSourceRawStates: [0x91, 0x92, 0x93, 0x94],
      lightingEnableRawState: 0x89,
      branches: [
        'material source 0: disable 0x91/0x93/0x94',
        'material source 1: enable 0x94, disable 0x93, write 0x91=0',
        'material source 2: disable 0x94, enable 0x93 and 0x91',
      ],
      transparentListThreshold: {
        globalVaHex: '0x0067e2cc',
        ...constants.transparentThreshold,
        comparison: '_DAT_0067e2cc <= object[+0xec]',
      },
      sourceChecks: {
        lighting0x89: lighting.includes('FUN_0060f810(0x89'),
        lighting0x94: lighting.includes('0x94,1'),
        lighting0x93: lighting.includes('0x93,1'),
        lighting0x91: lighting.includes('0x91,1'),
        transparentThreshold: transparent.includes('_DAT_0067e2cc'),
        transparent0x8b: transparent.includes('0x8b,uVar9'),
      },
      evidenceGrade: 'A（分支/阈值）；B（最终光照状态等价）；C（逐像素混合结果）',
    },
    filterLookupBoundary: {
      functionVaHex: '0x0060f9f0',
      lookupBaseGlobals: ['0x008c20d0', '0x008c20d4', '0x008c20d8'],
      lookupBaseFileOffsets: {
        dataBaseRva,
        filterTablesRva,
        rawBackingAvailable: pe.vaToFileOffset(0x008c20d0) !== null,
        sectionRawEndRva:
          dataBaseRva !== null
            ? dataBaseRva + (
              pe.sections.find((section) => section.name === '.data')?.rawSize ?? 0
            )
            : null,
      },
      binaryValue: '0x008c20d0 位于 .data 未由文件映射的零填充虚拟尾部；六个 dword 静态值均为 0',
      sourceChecks: {
        referencesD0: filterLookup.includes('DAT_008c20d0'),
        referencesD4: filterLookup.includes('DAT_008c20d4'),
        referencesD8: filterLookup.includes('DAT_008c20d8'),
      },
      evidenceGrade: 'C（查表业务值与 D3D8 filter 枚举映射未闭合）',
    },
    uvAndTimeControllerBoundary: {
      uvSource: {
        path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-disasm/uv-controller.txt',
        sha256: evidenceByPath.get('ghidra-disasm/uv-controller.txt')?.sha256 ?? null,
        anchors: {
          uvSetCheckAndUpdateEntry: '0x005f7dd0',
          uvLoopWriteSite: '0x005f7f4d',
          uvSetDirtyFlagSite: '0x005f7f8d',
          defaultControllerEntry: '0x005f8420',
          timeDispatchJump: '0x005c0e40',
        },
        verifiedTokens: [
          uvDisasm.includes('005f7dd0'),
          uvDisasm.includes('005f7f4d'),
          uvDisasm.includes('005f7f8d'),
          uvDisasm.includes('005f8420'),
          uvDisasm.includes('005c0e40'),
        ],
      },
      timeSource: {
        path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-disasm/time-controller.txt',
        sha256: evidenceByPath.get('ghidra-disasm/time-controller.txt')?.sha256 ?? null,
        anchors: {
          timeControllerEntry: '0x005c0a10',
        },
        verifiedTokens: [
          timeDisasm.includes('005c0a10'),
        ],
      },
      rawFacts: [
        'FUN_005f7dd0 检查目标几何 +0xa 的 uvSetCount，并四次调用 FUN_005dcff0 读取 UVData 的 +0x38..+0x44。',
        '0x005f7f4d 为 UV 写回循环；0x005f7f8d 对目标 +0x2e 置位 0x8。',
        'FUN_005f8420 默认 UV 为 [0,0,1,1] 并跳到 0x005c0e40。',
      ],
      evidenceGrade: 'B（控制点）；C（quadratic 精确插值、wrap 与时间控制器公式逐帧结果）',
    },
    openBoundaries: [
      'D3D raw state 数值已锁定，但最终 D3D8 枚举命名、alpha/stencil/filter 映射表和透明排序后逐像素结果仍为 B/C。',
      'NiUVController 的 quadratic key 已完整保留，但精确插值、wrap、时间相位公式未闭合。',
      'NiFlipController 帧索引、NiKeyframeData 插值、粒子发射/寿命/GrowFade/旋转轨迹未闭合。',
      'FUN_006132a0 的数值类型码到业务材质名未闭合。',
      'x87 浮点动态轨迹与最终渲染截帧未纳入本轮静态复算。',
    ],
    evidenceGrades: evidenceGrades(),
  };
}

function main() {
  if (!fs.existsSync(clientDir)) {
    throw new Error(`客户端目录不存在：${clientDir}`);
  }
  const clientIdentity = fileIdentity(path.join(clientDir, 'gayax.bin'));
  const etcPath = path.join(clientDir, 'Resource', 'Zone', 'etc.grs');
  const etcDdsPath = path.join(clientDir, 'Resource', 'Zone', 'etc_dds.grs');
  const langPath = path.join(clientDir, 'Resource', 'Lang', '936.grs');
  const etcIdentity = fileIdentity(etcPath);
  const etcDdsIdentity = fileIdentity(etcDdsPath);
  const langIdentity = fileIdentity(langPath);
  const e80Identity = fileIdentity(e80Path);

  checkIdentity('inputs', 'client', clientIdentity, EXPECTED.client);
  checkIdentity('inputs', 'etcGrs', etcIdentity, EXPECTED.etcGrs);
  checkIdentity('inputs', 'etcDdsGrs', etcDdsIdentity, EXPECTED.etcDdsGrs);
  checkIdentity('inputs', 'langGrs', langIdentity, EXPECTED.langGrs);
  checkIdentity('inputs', 'e80Report', e80Identity, EXPECTED.e80);

  const etcIndex = readGrsIndex(etcIdentity.buffer);
  const etcDdsIndex = readGrsIndex(etcDdsIdentity.buffer);
  const langIndex = readGrsIndex(langIdentity.buffer);
  checkEqual('inputs', 'etcGrs.entryCount', etcIndex.entries.length, EXPECTED.etcGrs.entries);
  checkEqual(
    'inputs',
    'etcDdsGrs.entryCount',
    etcDdsIndex.entries.length,
    EXPECTED.etcDdsGrs.entries,
  );
  checkEqual(
    'inputs',
    'langGrs.entryCount',
    langIndex.entries.length,
    EXPECTED.langGrs.entries,
  );

  const zonesEntry = langIndex.entries.find(
    (entry) => entry.name.toLowerCase() === '/zones.txt',
  );
  if (!zonesEntry) throw new Error('936.grs 缺少 /zones.txt');
  const zonesBytes = decodeGrsEntry(langIdentity.buffer, langIndex, zonesEntry);
  const zonesSha256 = sha256(zonesBytes);
  checkEqual('inputs', 'zonesTxt.bytes', zonesBytes.length, EXPECTED.langGrs.zonesTxtBytes);
  checkEqual('inputs', 'zonesTxt.sha256', zonesSha256, EXPECTED.langGrs.zonesTxtSha256);
  const zones = parseZonesText(zonesBytes);
  const zonesById = new Map(zones.map((zone) => [zone.id, zone]));
  const modernZones = E80_MODERN_ZONE_IDS.map((zoneId) => {
    const zone = zonesById.get(zoneId);
    if (!zone) throw new Error(`zones.txt 缺少现代区 #${zoneId}`);
    return {
      ...zone,
      nifName: nifForZone(zoneId),
    };
  });

  const e80 = JSON.parse(e80Identity.buffer.toString('utf8'));
  const e80ZoneIds = e80.typeRouting?.modernType3ZoneIds ?? [];
  const e80RuntimeFlags = e80.typeRouting?.modernRuntimeFlags ?? {};
  checkEqual('routing', 'e80.modernType3ZoneIds', e80ZoneIds, [...E80_MODERN_ZONE_IDS]);
  checkEqual('routing', 'e80.runtimeFlags', e80RuntimeFlags, {
    121: 5,
    122: 5,
    131: 5,
    220: 4,
    221: 5,
    222: 5,
    320: 4,
    321: 5,
    322: 5,
    420: 5,
  });
  checkEqual(
    'routing',
    'e80.directEntryStreamingCallSites',
    e80.typeRouting?.directEntryStreamingCallSites,
    [],
  );
  checkEqual(
    'routing',
    'e80.clientDecompiledNoStreamingInDirectEntry',
    e80.typeRouting?.clientDecompiledNoStreamingInDirectEntry,
    true,
  );
  checkEqual(
    'routing',
    'e80.directEntryRange',
    e80.typeRouting?.directEntryRange,
    { startVaHex: '0x0057a0e0', endVaHex: '0x0057ac10' },
  );
  checkEqual(
    'routing',
    'e80.mapDds.modernHits',
    e80.detailConsumption?.mapDds?.modernHits,
    [],
  );
  checkEqual(
    'routing',
    'e80.detailInfo.fileCount',
    e80.detailConsumption?.detailInfo?.fileCount,
    30,
  );
  const e80ConclusionsById = new Map(
    (e80.conclusions ?? []).map((entry) => [entry.id, entry]),
  );
  const e80RequiredConclusions = [
    'RRMAPE80-02',
    'RRMAPE80-03',
    'RRMAPE80-04',
    'RRMAPE80-05',
    'RRMAPE80-10',
  ];
  checkEqual(
    'routing',
    'e80.requiredConclusionsPresent',
    e80RequiredConclusions.filter((id) => !e80ConclusionsById.has(id)),
    [],
  );
  check(
    'routing',
    'e80.modernRuntimeFlagBit1AllZero',
    modernZones.every((zone) => ((e80RuntimeFlags[zone.id] ?? 0) & 2) === 0),
    modernZones.map((zone) => ({ zoneId: zone.id, runtimeFlag: e80RuntimeFlags[zone.id] })),
    'all runtimeFlags bit1 == 0',
  );
  check(
    'routing',
    'e80.sceneNifLogicalZones',
    sameJson(
      (e80.detailConsumption?.sceneNifs?.logicalZones ?? []).map((zone) => ({
        zoneId: zone.zoneId,
        nif: zone.entryName,
      })),
      modernZones.map((zone) => ({ zoneId: zone.id, nif: zone.nifName })),
    ),
    (e80.detailConsumption?.sceneNifs?.logicalZones ?? []).map((zone) => ({
      zoneId: zone.zoneId,
      nif: zone.entryName,
    })),
    modernZones.map((zone) => ({ zoneId: zone.id, nif: zone.nifName })),
  );

  for (const zone of modernZones) {
    const expectedZone = EXPECTED_ZONES[zone.id];
    checkEqual('zones', `zone.${zone.id}.name`, zone.name, expectedZone.name);
    checkEqual('zones', `zone.${zone.id}.type`, zone.type, expectedZone.type);
    checkEqual('zones', `zone.${zone.id}.width`, zone.width, expectedZone.width);
    checkEqual('zones', `zone.${zone.id}.height`, zone.height, expectedZone.height);
    checkEqual('zones', `zone.${zone.id}.nif`, zone.nifName, expectedZone.nif);
  }
  const uniqueNifsFromZones = [...new Set(modernZones.map((zone) => zone.nifName))].sort();
  checkEqual(
    'zones',
    'zone.uniqueNifSet',
    uniqueNifsFromZones,
    [...UNIQUE_NIF_NAMES].sort(),
  );

  const evidenceInventory = readEvidenceInventory();
  const evidenceByPath = new Map(
    evidenceInventory.map((entry) => [entry.relativePath, entry]),
  );
  checkEqual(
    'ghidra',
    'evidence.fileCount',
    evidenceInventory.length,
    EXPECTED.evidenceFileCount,
  );
  for (const [relativePath, expected] of Object.entries(KEY_EVIDENCE)) {
    const evidence = evidenceByPath.get(relativePath);
    check('ghidra', `evidence.${relativePath}.exists`, Boolean(evidence), Boolean(evidence), true);
    if (!evidence) continue;
    checkEqual(
      'ghidra',
      `evidence.${relativePath}.bytes`,
      evidence.bytes,
      expected.bytes,
    );
    checkEqual(
      'ghidra',
      `evidence.${relativePath}.sha256`,
      evidence.sha256,
      expected.sha256,
    );
  }

  const pe = parsePe(clientIdentity.buffer);
  checkEqual('pe', 'pe.machine', pe.machine, 0x014c);
  checkEqual('pe', 'pe.optionalMagic', pe.optionalMagic, 0x010b);
  checkEqual('pe', 'pe.imageBase', pe.imageBase, 0x00400000);
  checkEqual('pe', 'pe.sizeOfImage', pe.sizeOfImage, 0x004d2000);
  checkEqual('pe', 'pe.sections.text.va', pe.sections.find((s) => s.name === '.text')?.virtualAddress, 0x00001000);
  checkEqual('pe', 'pe.sections.text.raw', pe.sections.find((s) => s.name === '.text')?.rawPointer, 0x00001000);
  checkEqual('pe', 'pe.sections.rdata.va', pe.sections.find((s) => s.name === '.rdata')?.virtualAddress, 0x0026e000);
  checkEqual('pe', 'pe.sections.rdata.raw', pe.sections.find((s) => s.name === '.rdata')?.rawPointer, 0x0026e000);
  checkEqual('pe', 'pe.sections.data.va', pe.sections.find((s) => s.name === '.data')?.virtualAddress, 0x003ef000);
  checkEqual('pe', 'pe.sections.data.raw', pe.sections.find((s) => s.name === '.data')?.rawPointer, 0x003ef000);
  checkEqual('pe', 'pe.importDllCount', pe.imports.length, 15);
  const importedDllNames = pe.imports.map((entry) => entry.name.toLowerCase());
  check(
    'pe',
    'pe.noD3d8StaticImport',
    !importedDllNames.includes('d3d8.dll'),
    pe.imports.map((entry) => entry.name),
    'no d3d8.dll import',
  );
  check(
    'pe',
    'pe.noD3d9StaticImport',
    !importedDllNames.includes('d3d9.dll'),
    pe.imports.map((entry) => entry.name),
    'no d3d9.dll import',
  );
  const ddrawImports = pe.imports
    .filter((entry) => entry.name.toLowerCase() === 'ddraw.dll')
    .flatMap((entry) => entry.functions.map((fn) => fn.name));
  checkEqual('pe', 'pe.ddrawImports', ddrawImports, ['DirectDrawCreateEx']);
  const allImportedFunctions = pe.imports.flatMap((entry) => entry.functions);
  checkEqual(
    'pe',
    'pe.loadLibraryAIat',
    allImportedFunctions.find((fn) => fn.name === 'LoadLibraryA')?.iatVaHex,
    '0x0066e12c',
  );
  checkEqual(
    'pe',
    'pe.getProcAddressIat',
    allImportedFunctions.find((fn) => fn.name === 'GetProcAddress')?.iatVaHex,
    '0x0066e168',
  );
  checkEqual(
    'pe',
    'pe.ddrawCreateExIat',
    allImportedFunctions.find((fn) => fn.name === 'DirectDrawCreateEx')?.iatVaHex,
    '0x0066e01c',
  );

  const engineStrings = {
    netImmerse: {
      text: 'NetImmerse Version 4.2.1.0',
      matches: findAsciiMatches(clientIdentity.buffer, pe, 'NetImmerse Version 4.2.1.0'),
    },
    niDx8Renderer: {
      text: 'NiDX8Renderer',
      matches: findAsciiMatches(clientIdentity.buffer, pe, 'NiDX8Renderer'),
    },
    direct3DCreate8: {
      text: 'Direct3DCreate8',
      matches: findAsciiMatches(clientIdentity.buffer, pe, 'Direct3DCreate8'),
    },
    d3d8Upper: {
      text: 'D3D8.DLL',
      matches: findAsciiMatches(clientIdentity.buffer, pe, 'D3D8.DLL'),
    },
    d3d8Lower: {
      text: 'd3d8.dll',
      matches: findAsciiMatches(clientIdentity.buffer, pe, 'd3d8.dll'),
    },
  };
  checkEqual('pe', 'strings.netImmerse.count', engineStrings.netImmerse.matches.length, 6);
  checkEqual('pe', 'strings.netImmerse.firstFileOffset', engineStrings.netImmerse.matches[0]?.fileOffsetHex, '0x00409d35');
  checkEqual('pe', 'strings.netImmerse.firstVa', engineStrings.netImmerse.matches[0]?.vaHex, '0x00809d35');
  checkEqual('pe', 'strings.niDx8Renderer.count', engineStrings.niDx8Renderer.matches.length, 25);
  checkEqual('pe', 'strings.niDx8Renderer.firstVa', engineStrings.niDx8Renderer.matches[0]?.vaHex, '0x0080b24c');
  checkEqual('pe', 'strings.direct3DCreate8.count', engineStrings.direct3DCreate8.matches.length, 1);
  checkEqual('pe', 'strings.direct3DCreate8.firstVa', engineStrings.direct3DCreate8.matches[0]?.vaHex, '0x0080b25c');
  checkEqual('pe', 'strings.d3d8Upper.count', engineStrings.d3d8Upper.matches.length, 1);
  checkEqual('pe', 'strings.d3d8Upper.firstVa', engineStrings.d3d8Upper.matches[0]?.vaHex, '0x0080b26c');
  checkEqual('pe', 'strings.d3d8Lower.count', engineStrings.d3d8Lower.matches.length, 1);
  checkEqual('pe', 'strings.d3d8Lower.firstFileOffset', engineStrings.d3d8Lower.matches[0]?.fileOffsetHex, '0x00280450');
  checkEqual('pe', 'strings.d3d8Lower.firstVa', engineStrings.d3d8Lower.matches[0]?.vaHex, '0x00680450');
  checkEqual('pe', 'strings.d3d8Lower.section', engineStrings.d3d8Lower.matches[0]?.section, '.rdata');

  const callAnchors = verifyCallAnchors(clientIdentity.buffer, pe);
  for (const anchor of callAnchors) {
    check(
      'pe',
      `call.${anchor.siteVaHex}.e8`,
      anchor.opcodeHex === '0xe8',
      anchor.opcodeHex,
      '0xe8',
    );
    checkEqual(
      'pe',
      `call.${anchor.siteVaHex}.target`,
      anchor.resolvedTargetVaHex,
      anchor.targetVaHex,
    );
  }

  const constants = {
    transparentThreshold: readFloatAtVa(clientIdentity.buffer, pe, 0x0067e2cc),
    one: readFloatAtVa(clientIdentity.buffer, pe, 0x0067c66c),
    half: readFloatAtVa(clientIdentity.buffer, pe, 0x0067cb38),
  };
  checkEqual(
    'pe',
    'constants.transparentThreshold.rawBits',
    constants.transparentThreshold?.rawBitsHex,
    '0a d7 23 3c'.replaceAll(' ', ''),
  );
  checkEqual(
    'pe',
    'constants.transparentThreshold.value',
    constants.transparentThreshold?.value,
    0.009999999776482582,
  );
  checkEqual('pe', 'constants.one.value', constants.one?.value, 1);
  checkEqual('pe', 'constants.half.value', constants.half?.value, 0.5);

  const keyStream = createKeyStream();
  const ddsEntriesByName = new Map(
    etcDdsIndex.entries.map((entry) => [entry.name.toLowerCase(), entry]),
  );
  const etcEntriesByName = new Map(
    etcIndex.entries.map((entry) => [entry.name.toUpperCase(), entry]),
  );
  const ddsClosureByNormalizedName = new Map();
  const resourceCache = new Map();
  function decodeExternalTexture(fileName) {
    const normalized = fileName.toLowerCase();
    if (ddsClosureByNormalizedName.has(normalized)) {
      return ddsClosureByNormalizedName.get(normalized);
    }
    const entry = ddsEntriesByName.get(`/${normalized}`);
    if (!entry) {
      const missing = {
        fileName,
        normalizedFileName: normalized,
        present: false,
        packEntryName: null,
        bytes: null,
        sha256: null,
      };
      ddsClosureByNormalizedName.set(normalized, missing);
      return missing;
    }
    const decoded = decodeGrsResource(
      etcDdsIdentity.buffer,
      etcDdsIndex,
      entry,
      keyStream,
    );
    const closure = {
      fileName,
      normalizedFileName: normalized,
      present: true,
      packEntryName: entry.name,
      storedSize: entry.storedSize,
      bytes: decoded.length,
      sha256: sha256(decoded),
    };
    ddsClosureByNormalizedName.set(normalized, closure);
    return closure;
  }

  const parsedNifByEntryName = new Map();
  const nifInventories = [];
  const embeddedPixelRecords = [];
  const embeddedBindings = [];
  const keyframeRecords = [];
  const flipRecords = [];
  const particleGroupsByNif = new Map();
  const materialStateByNif = new Map();
  const globalMaterialState = {
    counts: {},
    texturing: {
      flagsHistogram: {},
      applyModeHistogram: {},
      slotHistogram: {},
    },
    material: {
      flagsHistogram: {},
      alphaHistogram: {},
      glossinessHistogram: {},
    },
    alpha: {
      flagsThresholdHistogram: {},
      decodedHistogram: {},
    },
    zbuffer: {
      flagsFunctionHistogram: {},
      decodedHistogram: {},
    },
    vertexColor: {
      flagsVertexModeLightingModeHistogram: {},
    },
    stencil: [],
  };
  let globalSourceTextures = 0;
  let globalSourceTextureFormatPrefs = {};

  for (const nifName of UNIQUE_NIF_NAMES) {
    const entry = etcEntriesByName.get(nifName.toUpperCase());
    if (!entry) throw new Error(`etc.grs 缺少 ${nifName}`);
    const decoded = decodeGrsResource(etcIdentity.buffer, etcIndex, entry, keyStream);
    const decodedSha256 = sha256(decoded);
    const expected = EXPECTED_NIFS[nifName];
    checkEqual('nif', `nif.${nifName}.bytes`, decoded.length, expected.bytes);
    checkEqual('nif', `nif.${nifName}.sha256`, decodedSha256, expected.sha256);

    const parsed = parseNif(decoded, NIF_PARSE_OPTIONS);
    parsedNifByEntryName.set(nifName, { decoded, parsed });
    resourceCache.set(nifName, { decoded, parsed });

    const blocks = parsed.blocks;
    const triShapeBlocks = blocks.filter(
      (block) => block.type === 'NiTriShape' || block.type === 'NiTriStrips',
    );
    const triangleDataBlocks = blocks.filter(
      (block) => block.type === 'NiTriShapeData' || block.type === 'NiTriStripsData',
    );
    const rotatingParticleDataBlocks = blocks.filter(
      (block) => block.type === 'NiRotatingParticlesData',
    );
    const unparsedBlocks = blocks.filter((block) => !block.parsed);
    const dataReferenceCounts = new Map();
    for (const shape of triShapeBlocks) {
      dataReferenceCounts.set(
        shape.dataRef,
        (dataReferenceCounts.get(shape.dataRef) ?? 0) + 1,
      );
    }
    const referencedGeometryBlocks = [...dataReferenceCounts.keys()]
      .map((index) => blocks[index])
      .filter(Boolean);
    const unreferencedGeometryBlocks = triangleDataBlocks.filter(
      (block) => !dataReferenceCounts.has(block.index),
    );
    const referenceShares = [...dataReferenceCounts.values()];
    const sharedBlocks = referenceShares.filter((count) => count > 1).length;
    const extraSharedRefs = referenceShares.reduce(
      (sum, count) => sum + Math.max(0, count - 1),
      0,
    );
    const maxShare = referenceShares.length ? Math.max(...referenceShares) : 0;
    const uniqueGeometryTotals = {
      blocks: triangleDataBlocks.length,
      triangles: triangleDataBlocks.reduce((sum, block) => sum + block.triangleCount, 0),
      vertices: triangleDataBlocks.reduce((sum, block) => sum + block.vertexCount, 0),
    };
    const referencedGeometryTotals = {
      shapes: triShapeBlocks.length,
      triangles: triShapeBlocks.reduce(
        (sum, shape) => sum + blocks[shape.dataRef].triangleCount,
        0,
      ),
      vertices: triShapeBlocks.reduce(
        (sum, shape) => sum + blocks[shape.dataRef].vertexCount,
        0,
      ),
    };
    const uvSetHistogram = histogram(
      triangleDataBlocks.map((block) => block.uvSetCount),
    );
    const invalidFloats = {
      positions: triangleDataBlocks.reduce(
        (sum, block) => sum + block.invalidPositionFloatCount,
        0,
      ),
      normals: triangleDataBlocks.reduce(
        (sum, block) => sum + block.invalidNormalFloatCount,
        0,
      ),
      uvs: triangleDataBlocks.reduce(
        (sum, block) => sum + block.invalidUvFloatCount,
        0,
      ),
    };
    const directMaterialMissing = triShapeBlocks.filter(
      (shape) => !shape.propertyRefs.some(
        (ref) => ref >= 0 && blocks[ref].type === 'NiMaterialProperty',
      ),
    ).length;

    const sourceTextures = parsed.sourceTextures;
    const externalSourceTextures = sourceTextures.filter((texture) => texture.useExternal);
    const internalSourceTextures = sourceTextures.filter((texture) => !texture.useExternal);
    const externalReferences = externalSourceTextures.map((texture) => ({
      sourceBlockIndex: texture.index,
      fileName: texture.sourceFileName,
      closure: decodeExternalTexture(texture.sourceFileName),
    }));
    const missingExternalTextures = [
      ...new Set(
        externalReferences
          .filter((entry) => !entry.closure.present)
          .map((entry) => entry.closure.normalizedFileName),
      ),
    ].sort();
    const uniqueExternalNames = [...new Set(
      externalReferences.map((entry) => entry.closure.normalizedFileName),
    )].sort();
    const expectedPrefix = `z${nifName.replace(/\D/g, '')}_`;
    const allExternalNamesSelfPrefixed = uniqueExternalNames.every(
      (name) => name.startsWith(expectedPrefix),
    );

    globalSourceTextures += sourceTextures.length;
    mergeHistogram(
      globalSourceTextureFormatPrefs,
      histogram(
        sourceTextures,
        (texture) => JSON.stringify({
          formatPrefs: texture.formatPrefs,
          isStatic: texture.isStatic,
        }),
      ),
    );

    const materialState = makeMaterialStateSummary(blocks, sourceTextures);
    materialStateByNif.set(nifName, materialState);
    for (const [key, value] of Object.entries(materialState.counts)) {
      globalMaterialState.counts[key] = (globalMaterialState.counts[key] ?? 0) + value;
    }
    mergeHistogram(globalMaterialState.texturing.flagsHistogram, materialState.texturing.flagsHistogram);
    mergeHistogram(globalMaterialState.texturing.applyModeHistogram, materialState.texturing.applyModeHistogram);
    mergeHistogram(globalMaterialState.texturing.slotHistogram, materialState.texturing.slotHistogram);
    mergeHistogram(globalMaterialState.material.flagsHistogram, materialState.material.flagsHistogram);
    mergeHistogram(globalMaterialState.material.alphaHistogram, materialState.material.alphaHistogram);
    mergeHistogram(
      globalMaterialState.material.glossinessHistogram,
      materialState.material.glossinessHistogram,
    );
    mergeHistogram(globalMaterialState.alpha.flagsThresholdHistogram, materialState.alpha.flagsThresholdHistogram);
    mergeHistogram(globalMaterialState.alpha.decodedHistogram, materialState.alpha.decodedHistogram);
    mergeHistogram(globalMaterialState.zbuffer.flagsFunctionHistogram, materialState.zbuffer.flagsFunctionHistogram);
    mergeHistogram(globalMaterialState.zbuffer.decodedHistogram, materialState.zbuffer.decodedHistogram);
    mergeHistogram(
      globalMaterialState.vertexColor.flagsVertexModeLightingModeHistogram,
      materialState.vertexColor.flagsVertexModeLightingModeHistogram,
    );
    globalMaterialState.stencil.push(
      ...materialState.stencil.map((entry) => ({ nifName, ...entry })),
    );

    const uvControllers = blocks.filter((block) => block.type === 'NiUVController');
    const uvDataBlocks = blocks.filter((block) => block.type === 'NiUVData');
    const uvTargetTypeHistogram = histogram(
      uvControllers,
      (controller) => blocks[controller.targetRef].type,
    );
    const uvUvSetMargins = uvControllers.map((controller) => {
      const target = blocks[controller.targetRef];
      const targetGeometry = blocks[target.dataRef];
      return targetGeometry.uvSetCount - controller.uvFlags;
    });
    const uvDataProfiles = uvDataBlocks.map((block) => ({
      totalKeyCount: block.totalKeyCount,
      keyGroupKeyCounts: block.keyGroups.map((group) => group.numKeys),
      interpolationTypes: block.keyGroups
        .filter((group) => group.numKeys > 0)
        .map((group) => group.interpolation),
      rawValues: block.keyGroups.flatMap((group) => group.values.flat()),
    }));
    const uvRawValues = uvDataProfiles.flatMap((profile) => profile.rawValues);
    const uvValueHashInput = Buffer.allocUnsafe(uvRawValues.length * 4);
    uvRawValues.forEach((value, index) => uvValueHashInput.writeFloatLE(value, index * 4));
    const uvSummary = {
      controllerCount: uvControllers.length,
      uvDataBlockCount: uvDataBlocks.length,
      referencedUvDataBlockCount: new Set(uvControllers.map((controller) => controller.dataRef)).size,
      targetTypeHistogram: uvTargetTypeHistogram,
      flagsHistogram: histogram(uvControllers.map((controller) => controller.flags)),
      uvFlagsHistogram: histogram(uvControllers.map((controller) => controller.uvFlags)),
      frequencyHistogram: histogram(uvControllers.map((controller) => controller.frequency)),
      phaseHistogram: histogram(uvControllers.map((controller) => controller.phase)),
      startTimeHistogram: histogram(uvControllers.map((controller) => controller.startTime)),
      endTimeHistogram: histogram(uvControllers.map((controller) => controller.endTime)),
      uvFlagBelowTargetUvSetCount: uvUvSetMargins.filter((margin) => margin > 0).length,
      minimumUvSetMargin: uvUvSetMargins.length ? Math.min(...uvUvSetMargins) : null,
      uvSetMarginHistogram: histogram(uvUvSetMargins),
      controllerDataProfileHistogram: histogram(
        uvControllers,
        (controller) => blocks[controller.dataRef].keyGroups
          .map((group) => group.numKeys)
          .join(','),
      ),
      uvDataBlockProfileHistogram: histogram(
        uvDataProfiles,
        (profile) => profile.keyGroupKeyCounts.join(','),
      ),
      nonEmptyInterpolationHistogram: histogram(
        uvDataProfiles.flatMap((profile) => profile.interpolationTypes),
      ),
      totalRawFloatCount: uvRawValues.length,
      rawFloatRange: minMaxFinite(uvRawValues),
      rawFloatSha256: uvRawValues.length ? sha256(uvValueHashInput) : sha256(Buffer.alloc(0)),
    };
    if (uvControllers.length > 0) {
      checkEqual(
        'controllers',
        `uv.${nifName}.targetShapeCount`,
        uvTargetTypeHistogram.NiTriShape ?? 0,
        nifName === '/z220.NIF' ? 0 : uvControllers.length,
      );
      checkEqual(
        'controllers',
        `uv.${nifName}.allFlagsWithinUvSets`,
        uvUvSetMargins.every((margin) => margin > 0),
        true,
      );
    }

    const flipControllers = blocks.filter((block) => block.type === 'NiFlipController');
    for (const controller of flipControllers) {
      const target = blocks[controller.targetRef];
      const targetBaseSlot = target.slots?.find((slot) => slot.slot === 'base') ?? null;
      flipRecords.push({
        nifName,
        blockIndex: controller.index,
        nextControllerRef: controller.nextControllerRef,
        flags: controller.flags,
        frequency: controller.frequency,
        phase: controller.phase,
        startTime: controller.startTime,
        endTime: controller.endTime,
        targetRef: controller.targetRef,
        targetType: target.type,
        targetControllerRef: target.controllerRef,
        targetBaseSourceRef: targetBaseSlot?.sourceRef ?? null,
        textureSlot: controller.textureSlot,
        unknownInt: controller.unknownInt,
        delta: controller.delta,
        sourceCount: controller.sourceCount,
        frameCountTimesDelta: controller.sourceCount * controller.delta,
        textureRefs: controller.textureRefs,
        runLengthGroups: runLengthEncode(controller.textureRefs),
        uniqueSourceRefs: [...new Set(controller.textureRefs)],
        sourceRefHistogram: histogram(controller.textureRefs),
      });
    }

    const keyframeControllers = blocks.filter(
      (block) => block.type === 'NiKeyframeController',
    );
    for (const controller of keyframeControllers) {
      const target = blocks[controller.targetRef];
      const dataBlock = blocks[controller.dataRef];
      keyframeRecords.push({
        nifName,
        controllerBlockIndex: controller.index,
        controllerNextRef: controller.nextControllerRef,
        controllerFlags: controller.flags,
        frequency: controller.frequency,
        phase: controller.phase,
        startTime: controller.startTime,
        endTime: controller.endTime,
        targetRef: controller.targetRef,
        targetType: target.type,
        targetName: target.name,
        targetControllerRef: target.controllerRef,
        dataRef: controller.dataRef,
        dataBlockType: dataBlock.type,
        dataPayload: parseKeyframeDataPayload(decoded, dataBlock),
      });
    }

    const pixelBlocks = blocks.filter((block) => block.type === 'NiPixelData');
    const pixelBlockByIndex = new Map(pixelBlocks.map((block) => [block.index, block]));
    for (const pixelBlock of pixelBlocks) {
      const parsedPixel = parseEmbeddedPixelData(decoded, pixelBlock);
      const consumerTextures = internalSourceTextures.filter(
        (texture) => texture.pixelDataRef === pixelBlock.index,
      );
      const record = {
        nifName,
        ...parsedPixel,
        consumerSourceTextureBlocks: consumerTextures.map((texture) => texture.index),
      };
      embeddedPixelRecords.push(record);
      if (consumerTextures.length > 0) {
        for (const texture of consumerTextures) {
          embeddedBindings.push({
            nifName,
            sourceTextureBlockIndex: texture.index,
            pixelDataBlockIndex: pixelBlock.index,
            formatPrefs: texture.formatPrefs,
            isStatic: texture.isStatic,
          });
        }
      }
    }
    for (const texture of internalSourceTextures) {
      if (!pixelBlockByIndex.has(texture.pixelDataRef)) {
        throw new Error(`${nifName} NiSourceTexture #${texture.index} pixelDataRef 无效`);
      }
    }

    const particleBuild = buildParticleGroups(decoded, parsed);
    particleGroupsByNif.set(nifName, particleBuild);
    const controllerChains = summarizeControllerChains(
      blocks,
      particleBuild.systemHeaders,
    );

    const properties = {
      declaredRootCount: parsed.footer?.rootCount ?? null,
      declaredRoots: parsed.footer?.roots ?? null,
      limitations: parsed.limitations,
    };
    checkEqual(
      'nif',
      `nif.${nifName}.blocks`,
      parsed.blockCount,
      expected.blocks,
    );
    checkEqual(
      'nif',
      `nif.${nifName}.parsedBlocks`,
      blocks.filter((block) => block.parsed).length,
      nifName === '/z222.NIF' ? expected.blocks - 35 : expected.blocks,
    );
    checkEqual(
      'nif',
      `nif.${nifName}.footer`,
      properties.declaredRoots,
      [0],
    );
    checkEqual(
      'nif',
      `nif.${nifName}.footerRootCount`,
      properties.declaredRootCount,
      1,
    );
    checkEqual('nif', `nif.${nifName}.triShapes`, triShapeBlocks.length, expected.triShapes);
    checkEqual('nif', `nif.${nifName}.geometryBlocks`, triangleDataBlocks.length, expected.geometryBlocks);
    checkEqual(
      'geometry',
      `geometry.${nifName}.referenceTriangles`,
      referencedGeometryTotals.triangles,
      expected.referenceTriangles,
    );
    checkEqual(
      'geometry',
      `geometry.${nifName}.referenceVertices`,
      referencedGeometryTotals.vertices,
      expected.referenceVertices,
    );
    checkEqual('geometry', `geometry.${nifName}.sharedBlocks`, sharedBlocks, expected.sharedBlocks);
    checkEqual('geometry', `geometry.${nifName}.extraSharedRefs`, extraSharedRefs, expected.extraSharedRefs);
    checkEqual('geometry', `geometry.${nifName}.maxShare`, maxShare, expected.maxShare);
    checkEqual(
      'geometry',
      `geometry.${nifName}.unreferencedBlocks`,
      unreferencedGeometryBlocks.length,
      0,
    );
    checkEqual(
      'geometry',
      `geometry.${nifName}.invalidFloatCounts`,
      invalidFloats,
      { positions: 0, normals: 0, uvs: 0 },
    );
    checkEqual(
      'materials',
      `materials.${nifName}.triShapesMissingDirectMaterial`,
      directMaterialMissing,
      0,
    );
    checkEqual(
      'controllers',
      `uv.${nifName}.controllerCount`,
      uvControllers.length,
      expected.uvControllers,
    );
    checkEqual(
      'controllers',
      `flip.${nifName}.controllerCount`,
      flipControllers.length,
      expected.flipControllers,
    );
    checkEqual(
      'controllers',
      `particles.${nifName}.groupCount`,
      particleBuild.groups.length,
      expected.particles,
    );
    checkEqual(
      'textures',
      `textures.${nifName}.externalRefs`,
      externalSourceTextures.length,
      expected.externalRefs,
    );
    checkEqual(
      'textures',
      `textures.${nifName}.uniqueExternal`,
      uniqueExternalNames.length,
      expected.uniqueTextures,
    );
    checkEqual(
      'textures',
      `textures.${nifName}.missingExternal`,
      missingExternalTextures,
      [],
    );
    checkEqual(
      'textures',
      `textures.${nifName}.externalSelfPrefixed`,
      allExternalNamesSelfPrefixed,
      true,
    );
    checkEqual(
      'materials',
      `materials.${nifName}.materialCount`,
      materialState.counts.materialProperties,
      expected.material,
    );
    checkEqual(
      'materials',
      `materials.${nifName}.texturingCount`,
      materialState.counts.texturingProperties,
      expected.texturing,
    );
    checkEqual(
      'controllers',
      `controllers.${nifName}.unattachedHeads`,
      controllerChains.unattachedHeadCount,
      0,
    );
    checkEqual(
      'controllers',
      `controllers.${nifName}.danglingNext`,
      controllerChains.danglingNextCount,
      0,
    );
    checkEqual(
      'controllers',
      `controllers.${nifName}.cycles`,
      controllerChains.cycleCount,
      0,
    );

    nifInventories.push({
      entryName: nifName,
      aliasZoneIds: E80_MODERN_ZONE_IDS.filter((zoneId) => nifForZone(zoneId) === nifName),
      bytes: decoded.length,
      sha256: decodedSha256,
      format: parsed.format,
      footer: parsed.footer,
      blockCount: parsed.blockCount,
      parsedBlockCount: blocks.filter((block) => block.parsed).length,
      unparsedBlockCount: unparsedBlocks.length,
      unparsedTypeHistogram: histogram(unparsedBlocks.map((block) => block.type)),
      typeCounts: parsed.typeCounts,
      shapes: {
        triShapeCount: triShapeBlocks.length,
        triShapeTypeHistogram: histogram(triShapeBlocks.map((block) => block.type)),
        totalParsedShapeObjects: parsed.shapes.length,
        rotatingParticleObjects: blocks.filter(
          (block) => block.type === 'NiRotatingParticles',
        ).length,
      },
      geometry: {
        uniqueBlockTotals: uniqueGeometryTotals,
        referencedInstanceTotals: referencedGeometryTotals,
        referencedGeometryBlocks: referencedGeometryBlocks.length,
        unreferencedGeometryBlocks: unreferencedGeometryBlocks.length,
        sharedDataBlockCount: sharedBlocks,
        extraSharedReferenceCount: extraSharedRefs,
        maximumShareCount: maxShare,
        uvSetCountHistogram: uvSetHistogram,
        invalidFloatCounts: invalidFloats,
        rotatingParticleDataBlocks: rotatingParticleDataBlocks.length,
      },
      textures: {
        sourceTextureCount: sourceTextures.length,
        externalReferenceCount: externalSourceTextures.length,
        externalUniqueCount: uniqueExternalNames.length,
        externalUniqueNames: uniqueExternalNames,
        missingExternalTextures,
        allExternalNamesSelfPrefixed,
        internalTextureCount: internalSourceTextures.length,
        internalBindings: internalSourceTextures.map((texture) => ({
          sourceBlockIndex: texture.index,
          pixelDataRef: texture.pixelDataRef,
          formatPrefs: texture.formatPrefs,
          isStatic: texture.isStatic,
        })),
        formatPrefsHistogram: histogram(
          sourceTextures,
          (texture) => JSON.stringify({
            formatPrefs: texture.formatPrefs,
            isStatic: texture.isStatic,
          }),
        ),
        closureFiles: externalReferences,
      },
      materialState,
      controllers: {
        uv: uvSummary,
        flipCount: flipControllers.length,
        keyframeCount: keyframeControllers.length,
        particleCount: particleBuild.groups.length,
        attachmentChains: controllerChains,
      },
      properties,
    });
  }

  checkEqual('nif', 'nif.uniqueCount', nifInventories.length, 8);
  checkEqual('nif', 'nif.totalBlocks', nifInventories.reduce((sum, nif) => sum + nif.blockCount, 0), 124_071);
  checkEqual(
    'geometry',
    'geometry.totalTriShapes',
    nifInventories.reduce((sum, nif) => sum + nif.shapes.triShapeCount, 0),
    36_410,
  );
  checkEqual(
    'geometry',
    'geometry.totalReferenceTriangles',
    nifInventories.reduce((sum, nif) => sum + nif.geometry.referencedInstanceTotals.triangles, 0),
    878_211,
  );
  checkEqual(
    'geometry',
    'geometry.totalReferenceVertices',
    nifInventories.reduce((sum, nif) => sum + nif.geometry.referencedInstanceTotals.vertices, 0),
    1_266_650,
  );

  checkEqual('textures', 'textures.totalSourceTextures', globalSourceTextures, 189);
  checkEqual(
    'textures',
    'textures.externalReferenceTotal',
    nifInventories.reduce((sum, nif) => sum + nif.textures.externalReferenceCount, 0),
    175,
  );
  checkEqual('textures', 'textures.ddsClosureUniqueFiles', ddsClosureByNormalizedName.size, 155);
  checkEqual(
    'textures',
    'textures.ddsClosureMissing',
    [...ddsClosureByNormalizedName.values()].filter((entry) => !entry.present).map(
      (entry) => entry.normalizedFileName,
    ),
    [],
  );
  checkEqual('textures', 'textures.formatPrefsHistogram', globalSourceTextureFormatPrefs, {
    '{"formatPrefs":{"pixelLayout":5,"useMipmaps":2,"alphaFormat":3},"isStatic":true}': 189,
  });

  const rawFormatFieldValues = embeddedPixelRecords.length
    ? embeddedPixelRecords[0].rawFormatFields.map((field) => field.uint32)
    : [];
  const expectedMipTable = [
    { level: 0, width: 128, height: 128, dataOffset: 0, expectedBytes: 65_536 },
    { level: 1, width: 64, height: 64, dataOffset: 65_536, expectedBytes: 16_384 },
    { level: 2, width: 32, height: 32, dataOffset: 81_920, expectedBytes: 4_096 },
    { level: 3, width: 16, height: 16, dataOffset: 86_016, expectedBytes: 1_024 },
    { level: 4, width: 8, height: 8, dataOffset: 87_040, expectedBytes: 256 },
    { level: 5, width: 4, height: 4, dataOffset: 87_296, expectedBytes: 64 },
    { level: 6, width: 2, height: 2, dataOffset: 87_360, expectedBytes: 16 },
    { level: 7, width: 1, height: 1, dataOffset: 87_376, expectedBytes: 4 },
  ];
  checkEqual('pixels', 'pixels.count', embeddedPixelRecords.length, 14);
  checkEqual('pixels', 'pixels.allInZ222', embeddedPixelRecords.every((entry) => entry.nifName === '/z222.NIF'), true);
  checkEqual('pixels', 'pixels.allBlockBytes', [...new Set(embeddedPixelRecords.map((entry) => entry.blockBytes))], [87_539]);
  checkEqual('pixels', 'pixels.allPayloadBytes', [...new Set(embeddedPixelRecords.map((entry) => entry.payloadBytes))], [87_524]);
  checkEqual('pixels', 'pixels.allHeaderBytes', [...new Set(embeddedPixelRecords.map((entry) => entry.headerBytes))], [144]);
  checkEqual('pixels', 'pixels.allRawFormatFields', [...new Set(embeddedPixelRecords.map((entry) => JSON.stringify(entry.rawFormatFields.map((field) => field.uint32))))], [JSON.stringify(rawFormatFieldValues)]);
  checkEqual('pixels', 'pixels.rawFormatValues', rawFormatFieldValues, [1, 255, 65_280, 16_711_680, 4_278_190_080, 32, 545_392_769, 803_072]);
  checkEqual('pixels', 'pixels.allPaletteRef', [...new Set(embeddedPixelRecords.map((entry) => entry.paletteRef))], [-1]);
  checkEqual('pixels', 'pixels.allMipCount', [...new Set(embeddedPixelRecords.map((entry) => entry.mipCount))], [8]);
  checkEqual('pixels', 'pixels.allBytesPerPixel', [...new Set(embeddedPixelRecords.map((entry) => entry.bytesPerPixel))], [4]);
  checkEqual('pixels', 'pixels.allMipLayouts', [...new Set(embeddedPixelRecords.map((entry) => JSON.stringify(entry.mips)))], [JSON.stringify(expectedMipTable)]);
  checkEqual('pixels', 'pixels.allPayloadLengthField', [...new Set(embeddedPixelRecords.map((entry) => entry.payloadLengthField))], [87_380]);
  checkEqual('pixels', 'pixels.allPixelBytes', [...new Set(embeddedPixelRecords.map((entry) => entry.pixelBytes))], [87_380]);
  checkEqual('pixels', 'pixels.allTrailingBytes', [...new Set(embeddedPixelRecords.map((entry) => entry.trailingUnparsedBytes))], [0]);
  checkEqual('pixels', 'pixels.bindingsCount', embeddedBindings.length, 14);
  checkEqual(
    'pixels',
    'pixels.bindingsMapping',
    embeddedBindings.map((entry) => [entry.sourceTextureBlockIndex, entry.pixelDataBlockIndex]),
    [
      [39, 40], [41, 42], [43, 44], [45, 46], [47, 48], [49, 50],
      [319, 320], [321, 322], [323, 324], [325, 326], [327, 328],
      [329, 330], [331, 332], [333, 334],
    ],
  );
  const expectedPixelPayloadHashes = {
    40: '4b0a10dbdd6fe933c13ca5093a228b22ffbc4cdb8d3c6f7b32a253f9743861dc',
    42: '0b04e1425332ce5d0df82186fc3511ffd1c89dc42ec88ab64f3eb969ed1fde10',
    44: 'b1e4cff7021230be47d7a0759ce56314f1639d294fbf5e7bd11b99a08086bce2',
    46: '8e9574b101ff7fcd1e309ed95cc85bcd3d41382b250ffc99b303b27c8c69723e',
    48: '7d299304d8c7b51b8630840e62ebdac598184df9a11c8203f736d8c5601542c6',
    50: 'f6dfea4ebb42df2a5fd8d8d022aee2781362375484f52db21469925d24d3f5f5',
    320: '428ac5ac238fcf34f793fc182f783a6ea8bff5c97f93acea0c3650102f7708a0',
    322: 'b4c0a7ecf4205fe2cc54cb02d9a2ca93b15ebd265db4474d08baa027a0e33886',
    324: 'c1883e07e8b200d5a8670ab6a2395933697dd66909619d62c0ca2ed87197ac3c',
    326: '051bae1d7b189c2928f68e8936ff256a48c87a58912a2f02ba79661eb353ee3a',
    328: 'd1bad169e8e31782812956b16e0e4e38e53584d8f1f5b949f17b8324ad505e2b',
    330: '47107acaa259ee20e1813848ba8b30798c2ef643dea2cafafe5d893dcf727554',
    332: '059edb044dd0623616746389bafef72b2743f63f19f99b758c98da51a9a5f01b',
    334: 'f89486173ec699e6f69ed0678d02a8ce90e3bd9f393d2e6c868c9c0cbd67f69f',
  };
  checkEqual(
    'pixels',
    'pixels.payloadHashes',
    Object.fromEntries(
      embeddedPixelRecords.map((entry) => [entry.blockIndex, entry.pixelPayloadSha256]),
    ),
    expectedPixelPayloadHashes,
  );
  checkEqual(
    'pixels',
    'pixels.sourceIsStaticAndFormatPrefs',
    embeddedBindings.every(
      (entry) => entry.isStatic === true
        && sameJson(entry.formatPrefs, { pixelLayout: 5, useMipmaps: 2, alphaFormat: 3 }),
    ),
    true,
  );
  checkEqual(
    'pixels',
    'pixels.sourceOrderMatchesPixelBlocks',
    embeddedBindings.map((entry) => entry.sourceTextureBlockIndex),
    [39, 41, 43, 45, 47, 49, 319, 321, 323, 325, 327, 329, 331, 333],
  );

  checkEqual(
    'controllers',
    'flip.count',
    flipRecords.length,
    4,
  );
  checkEqual(
    'controllers',
    'flip.summary',
    flipRecords.map((entry) => ({
      blockIndex: entry.blockIndex,
      targetRef: entry.targetRef,
      targetBaseSourceRef: entry.targetBaseSourceRef,
      flags: entry.flags,
      frequency: entry.frequency,
      phase: entry.phase,
      startTime: entry.startTime,
      endTime: entry.endTime,
      textureSlot: entry.textureSlot,
      unknownInt: entry.unknownInt,
      delta: entry.delta,
      sourceCount: entry.sourceCount,
      uniqueSourceRefs: entry.uniqueSourceRefs,
      runLengthStructure: entry.runLengthGroups.map((group) => group.count),
    })),
    [
      {
        blockIndex: 38,
        targetRef: 37,
        targetBaseSourceRef: 51,
        flags: 8,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 2,
        textureSlot: 0,
        unknownInt: 0,
        delta: 0.03333333507180214,
        sourceCount: 60,
        uniqueSourceRefs: [39, 41, 43, 45, 47, 49],
        runLengthStructure: [10, 10, 10, 10, 10, 10],
      },
      {
        blockIndex: 58,
        targetRef: 57,
        targetBaseSourceRef: 59,
        flags: 8,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 1,
        textureSlot: 0,
        unknownInt: 0,
        delta: 0.03333333507180214,
        sourceCount: 30,
        uniqueSourceRefs: [39, 41, 43, 45, 47, 49],
        runLengthStructure: [5, 5, 5, 5, 5, 5],
      },
      {
        blockIndex: 318,
        targetRef: 317,
        targetBaseSourceRef: 335,
        flags: 8,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 2.6666667461395264,
        textureSlot: 0,
        unknownInt: 0,
        delta: 0.03333333507180214,
        sourceCount: 80,
        uniqueSourceRefs: [319, 321, 323, 325, 327, 329, 331, 333],
        runLengthStructure: [10, 10, 10, 10, 10, 10, 10, 10],
      },
      {
        blockIndex: 343,
        targetRef: 342,
        targetBaseSourceRef: 344,
        flags: 8,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 1.3333333730697632,
        textureSlot: 0,
        unknownInt: 0,
        delta: 0.03333333507180214,
        sourceCount: 40,
        uniqueSourceRefs: [319, 321, 323, 325, 327, 329, 331, 333],
        runLengthStructure: [5, 5, 5, 5, 5, 5, 5, 5],
      },
    ],
  );
  checkEqual(
    'controllers',
    'flip.allTargetsAreTexturingProperties',
    flipRecords.map((entry) => entry.targetType),
    ['NiTexturingProperty', 'NiTexturingProperty', 'NiTexturingProperty', 'NiTexturingProperty'],
  );

  checkEqual('controllers', 'keyframe.count', keyframeRecords.length, 1);
  const keyframe = keyframeRecords[0];
  checkEqual('controllers', 'keyframe.controllerBlock', keyframe?.controllerBlockIndex, 349);
  checkEqual('controllers', 'keyframe.dataBlock', keyframe?.dataRef, 350);
  checkEqual('controllers', 'keyframe.targetBlock', keyframe?.targetRef, 347);
  checkEqual('controllers', 'keyframe.targetName', keyframe?.targetName, 'st01');
  checkEqual('controllers', 'keyframe.flags', keyframe?.controllerFlags, 12);
  checkEqual('controllers', 'keyframe.endTime', keyframe?.endTime, 3);
  checkEqual('controllers', 'keyframe.blockBytes', keyframe?.dataPayload.blockBytes, 114);
  checkEqual('controllers', 'keyframe.payloadBytes', keyframe?.dataPayload.payloadBytes, 96);
  checkEqual('controllers', 'keyframe.consumedBytes', keyframe?.dataPayload.consumedBytes, 96);
  checkEqual('controllers', 'keyframe.trailingBytes', keyframe?.dataPayload.trailingBytes, 0);
  checkEqual('controllers', 'keyframe.rotationKeyCount', keyframe?.dataPayload.rotationKeyCount, 4);
  checkEqual('controllers', 'keyframe.rotationType', keyframe?.dataPayload.rotationType, 1);
  checkEqual('controllers', 'keyframe.translationKeyCount', keyframe?.dataPayload.translationKeyCount, 0);
  checkEqual('controllers', 'keyframe.scaleKeyCount', keyframe?.dataPayload.scaleKeyCount, 0);
  checkEqual(
    'controllers',
    'keyframe.times',
    keyframe?.dataPayload.rotationKeys.map((key) => key.time),
    [0, 1, 2, 3],
  );
  checkEqual(
    'controllers',
    'keyframe.quaternions',
    keyframe?.dataPayload.rotationKeys.map((key) => key.quaternionWxyz),
    [
      [0.9999999403953552, 0, 0, 0],
      [0.4999999403953552, 0, 0, 0.866025447845459],
      [-0.5000001192092896, 0, 0, 0.8660253882408142],
      [-1, 0, 0, -1.5885017035088822e-7],
    ],
  );
  checkEqual('controllers', 'keyframe.payloadSha256', keyframe?.dataPayload.payloadSha256, '2e29c408e48b6803939713f1b62a4f12024ad0a8156dc7885566059971cc7e31');

  const globalUvControllers = nifInventories.reduce(
    (sum, nif) => sum + nif.controllers.uv.controllerCount,
    0,
  );
  const globalUvDataBlocks = nifInventories.reduce(
    (sum, nif) => sum + nif.controllers.uv.uvDataBlockCount,
    0,
  );
  const globalUvTargetTypes = {};
  const globalUvFlags = {};
  const globalUvUvFlags = {};
  const globalUvEndTimes = {};
  const globalUvDataProfiles = {};
  for (const nif of nifInventories) {
    mergeHistogram(globalUvTargetTypes, nif.controllers.uv.targetTypeHistogram);
    mergeHistogram(globalUvFlags, nif.controllers.uv.flagsHistogram);
    mergeHistogram(globalUvUvFlags, nif.controllers.uv.uvFlagsHistogram);
    mergeHistogram(globalUvEndTimes, nif.controllers.uv.endTimeHistogram);
    mergeHistogram(
      globalUvDataProfiles,
      nif.controllers.uv.uvDataBlockProfileHistogram,
    );
  }
  checkEqual('controllers', 'uv.totalControllers', globalUvControllers, 410);
  checkEqual('controllers', 'uv.totalDataBlocks', globalUvDataBlocks, 126);
  checkEqual('controllers', 'uv.targetTypes', globalUvTargetTypes, {
    NiTriShape: 400,
    NiTriStrips: 10,
  });
  checkEqual('controllers', 'uv.flagsHistogram', globalUvFlags, { '8': 151, '12': 259 });
  checkEqual('controllers', 'uv.uvFlagsHistogram', globalUvUvFlags, { '0': 347, '1': 63 });
  checkEqual('controllers', 'uv.endTimeHistogram', globalUvEndTimes, {
    '16.666667938232422': 320,
    '3.3333334922790527': 54,
    '33.333335876464844': 36,
  });
  checkEqual('controllers', 'uv.dataBlockProfileHistogram', globalUvDataProfiles, {
    '0,2,0,0': 65,
    '2,2,0,0': 61,
  });
  checkEqual(
    'controllers',
    'uv.allControllerFrequencies',
    [...new Set(nifInventories.flatMap((nif) => Object.keys(nif.controllers.uv.frequencyHistogram)))],
    ['1'],
  );
  checkEqual(
    'controllers',
    'uv.allControllerPhases',
    [...new Set(nifInventories.flatMap((nif) => Object.keys(nif.controllers.uv.phaseHistogram)))],
    ['0'],
  );
  checkEqual(
    'controllers',
    'uv.allControllerStartTimes',
    [...new Set(nifInventories.flatMap((nif) => Object.keys(nif.controllers.uv.startTimeHistogram)))],
    ['0'],
  );
  checkEqual(
    'controllers',
    'uv.allMarginsPositive',
    nifInventories.every((nif) => nif.controllers.uv.minimumUvSetMargin === null || nif.controllers.uv.minimumUvSetMargin > 0),
    true,
  );

  const expectedActiveParticleCounts = [80, 80, 80, 81, 80, 80, 77, 78, 80, 80];
  const z222Particles = particleGroupsByNif.get('/z222.NIF');
  checkEqual('controllers', 'particles.count', z222Particles.groups.length, 10);
  checkEqual(
    'controllers',
    'particles.objectSystemGrowFadeDataBlocks',
    z222Particles.groups.map((group) => [
      group.objectBlockIndex,
      group.system?.blockIndex ?? null,
      group.growFades.map((entry) => entry.blockIndex),
      group.dataBlockIndex,
    ]),
    [
      [3197, 3198, [3199], 3203],
      [3208, 3209, [3210], 3211],
      [3216, 3217, [3218], 3219],
      [3224, 3225, [3226], 3227],
      [3232, 3233, [3234], 3235],
      [3240, 3241, [3242], 3243],
      [3248, 3249, [3250], 3251],
      [3256, 3257, [3258], 3259],
      [3264, 3265, [3266], 3267],
      [3272, 3273, [3274], 3275],
    ],
  );
  checkEqual(
    'controllers',
    'particles.names',
    [...new Set(z222Particles.groups.map((group) => group.objectName))],
    ['Blizzard'],
  );
  checkEqual(
    'controllers',
    'particles.systemHeaders',
    z222Particles.groups.map((group) => ({
      ref: group.system?.header.nextControllerRef,
      flags: group.system?.header.flags,
      frequency: group.system?.header.frequency,
      phase: group.system?.header.phase,
      startTime: group.system?.header.startTime,
      endTime: group.system?.header.endTime,
      targetMatches: group.system?.header.targetRef === group.objectBlockIndex,
    })),
    Array.from({ length: 10 }, () => ({
      ref: -1,
      flags: 8,
      frequency: 1,
      phase: 0,
      startTime: 0,
      endTime: 16.666667938232422,
      targetMatches: true,
    })),
  );
  checkEqual(
    'controllers',
    'particles.systemSizes',
    z222Particles.groups.map((group) => [
      group.system?.blockBytes,
      group.system?.payloadBytes,
      group.system?.tailBytes,
    ]),
    Array.from({ length: 10 }, () => [62_544, 62_514, 62_488]),
  );
  checkEqual(
    'controllers',
    'particles.growFadePayloads',
    z222Particles.groups.map((group) => group.growFades.map((entry) => ({
      firstRef: entry.firstRef,
      controllerRefMatches: entry.controllerRef === group.objectControllerRef,
      grow: entry.grow,
      fade: entry.fade,
    }))),
    Array.from({ length: 10 }, () => [{
      firstRef: -1,
      controllerRefMatches: true,
      grow: 0.3333333432674408,
      fade: 0.3333333432674408,
    }]),
  );
  checkEqual(
    'controllers',
    'particles.activeCounts',
    z222Particles.groups.map((group) => group.particleData?.activeParticleCount),
    expectedActiveParticleCounts,
  );
  checkEqual(
    'controllers',
    'particles.dataCounts',
    z222Particles.groups.map((group) => ({
      vertexCount: group.particleData?.vertexCount,
      particleRadius: group.particleData?.particleRadius,
      hasParticleSizes: group.particleData?.hasParticleSizes,
      hasParticleRotations: group.particleData?.hasParticleRotations,
      hasNormals: group.particleData?.hasNormals,
      hasVertexColors: group.particleData?.hasVertexColors,
      uvSetCount: group.particleData?.uvSetCount,
      triangleCount: group.particleData?.triangleCount,
    })),
    Array.from({ length: 10 }, () => ({
      vertexCount: 1_559,
      particleRadius: 200,
      hasParticleSizes: true,
      hasParticleRotations: true,
      hasNormals: false,
      hasVertexColors: false,
      uvSetCount: 0,
      triangleCount: 0,
    })),
  );
  checkEqual(
    'controllers',
    'particles.allFinite',
    z222Particles.groups.every((group) => (
      group.particleData.positions.nonFinite === 0
      && group.particleData.sizes.nonFinite === 0
      && group.particleData.rotations.nonFinite === 0
    )),
    true,
  );

  const globalProperties = {
    counts: globalMaterialState.counts,
    texturing: globalMaterialState.texturing,
    material: globalMaterialState.material,
    alpha: globalMaterialState.alpha,
    zbuffer: globalMaterialState.zbuffer,
    vertexColor: globalMaterialState.vertexColor,
    stencil: globalMaterialState.stencil,
  };
  checkEqual('materials', 'materials.totalCounts', globalProperties.counts, {
    alphaProperties: 12,
    materialProperties: 212,
    shapesWithDirectMaterial: 36_410,
    shapesWithDirectTexturing: 11_797,
    sourceTextures: 189,
    stencilProperties: 2,
    texturingProperties: 157,
    triShapes: 36_410,
    vertexColorProperties: 15,
    zbufferProperties: 9,
  });
  checkEqual('materials', 'materials.texturingFlags', globalProperties.texturing.flagsHistogram, { '0': 157 });
  checkEqual('materials', 'materials.texturingApplyMode', globalProperties.texturing.applyModeHistogram, {
    '0': 3,
    '2': 154,
  });
  checkEqual('materials', 'materials.texturingSlots', globalProperties.texturing.slotHistogram, {
    'base/uv0/clamp3/filter1': 19,
    'base/uv0/clamp3/filter2': 138,
    'dark/uv1/clamp3/filter2': 1,
    'detail/uv1/clamp3/filter1': 1,
    'detail/uv1/clamp3/filter2': 16,
  });
  checkEqual('materials', 'materials.materialFlags', globalProperties.material.flagsHistogram, { '0': 212 });
  checkEqual('materials', 'materials.materialAlpha', globalProperties.material.alphaHistogram, {
    '0.30000001192092896': 1,
    '0.4000000059604645': 7,
    '0.5': 2,
    '0.699999988079071': 1,
    '0.800000011920929': 5,
    '1': 196,
  });
  checkEqual('materials', 'materials.materialGlossiness', globalProperties.material.glossinessHistogram, {
    '0': 8,
    '0.09999999403953552': 7,
    '0.10000000149011612': 5,
    '10': 191,
    '20': 1,
  });
  checkEqual('materials', 'materials.alphaFlagsThreshold', globalProperties.alpha.flagsThresholdHistogram, {
    '13036/128': 2,
    '13037/0': 1,
    '4097/0': 2,
    '4109/0': 1,
    '4333/0': 5,
    '4844/128': 1,
  });
  checkEqual('materials', 'materials.zbufferFlagsFunction', globalProperties.zbuffer.flagsFunctionHistogram, {
    '1/3': 1,
    '3/3': 8,
  });
  checkEqual('materials', 'materials.vertexColor', globalProperties.vertexColor.flagsVertexModeLightingModeHistogram, {
    '0/0/1': 8,
    '0/2/1': 7,
  });
  checkEqual(
    'materials',
    'materials.stencilEntries',
    globalProperties.stencil.map((entry) => ({
      nifName: entry.nifName,
      flags: entry.flags,
      enabled: entry.enabled,
      testFunction: entry.testFunction,
      reference: entry.reference,
      mask: entry.mask,
      failAction: entry.failAction,
      zFailAction: entry.zFailAction,
      passAction: entry.passAction,
      drawMode: entry.drawMode,
      doubleSided: entry.doubleSided,
    })),
    [
      {
        nifName: '/z222.NIF',
        flags: 0,
        enabled: false,
        testFunction: 4,
        reference: 0,
        mask: 4_294_967_295,
        failAction: 0,
        zFailAction: 0,
        passAction: 3,
        drawMode: 3,
        doubleSided: true,
      },
      {
        nifName: '/z320.NIF',
        flags: 0,
        enabled: false,
        testFunction: 4,
        reference: 0,
        mask: 4_294_967_295,
        failAction: 0,
        zFailAction: 0,
        passAction: 3,
        drawMode: 3,
        doubleSided: true,
      },
    ],
  );

  const materialSelectionSourcePath =
    'ghidra-renderer-range/gayax.bin__006132a0__FUN_006132a0.c';
  const materialSelectionSource = evidenceByPath.get(materialSelectionSourcePath);
  const materialSelection = materialSelectionContract(
    materialSelectionSource.buffer.toString('utf8'),
    materialSelectionSource,
  );
  checkEqual(
    'material-selection',
    'selection.priorityCases',
    materialSelection.verifiedPriorityCases.map((entry) => ({
      modelType: entry.modelType,
      stage: entry.stage,
      special: entry.special,
      match: sameJson(entry.actual, entry.expected),
    })),
    materialSelection.verifiedPriorityCases.map((entry) => ({
      modelType: entry.modelType,
      stage: entry.stage,
      special: entry.special,
      match: true,
    })),
  );
  checkEqual(
    'material-selection',
    'selection.managerProbeOccurrences',
    materialSelection.sourceChecks.managerVirtualProbeOccurrences,
    37,
  );
  checkEqual(
    'material-selection',
    'selection.candidateArrayReferences',
    materialSelection.sourceChecks.candidateArrayReferences,
    41,
  );
  checkEqual('material-selection', 'selection.containsStage4', materialSelection.sourceChecks.containsStage4, true);
  checkEqual('material-selection', 'selection.containsSpecialGate', materialSelection.sourceChecks.containsSpecialGate, true);

  const fixedPipeline = buildFixedPipeline({
    pe,
    clientBuffer: clientIdentity.buffer,
    evidenceByPath,
    engineStrings,
    callAnchors,
    constants,
  });

  const requiredFixedChecks = [
    ['direct3DLoading.loadLibrary', fixedPipeline.direct3DLoading.sourceChecks.loadLibrary],
    ['direct3DLoading.getProcAddress', fixedPipeline.direct3DLoading.sourceChecks.getProcAddress],
    ['direct3DLoading.callFactory', fixedPipeline.direct3DLoading.sourceChecks.callFactory],
    ['direct3DLoading.createStateModel', fixedPipeline.direct3DLoading.sourceChecks.createStateModel],
    ['stateCaches.render.cacheOffset0x1ec', fixedPipeline.stateCaches.renderState.sourceChecks.cacheOffset0x1ec],
    ['stateCaches.render.previousOffset0x1f0', fixedPipeline.stateCaches.renderState.sourceChecks.previousOffset0x1f0],
    ['stateCaches.render.deviceCall0xc8', fixedPipeline.stateCaches.renderState.sourceChecks.deviceCall0xc8],
    ['stateCaches.stage.cacheOffset0x9fc', fixedPipeline.stateCaches.stageState.sourceChecks.cacheOffset0x9fc],
    ['stateCaches.stage.stageStride0x20', fixedPipeline.stateCaches.stageState.sourceChecks.stageStride0x20],
    ['stateCaches.stage.deviceCall0xfc', fixedPipeline.stateCaches.stageState.sourceChecks.deviceCall0xfc],
    ['stateModel.allocation', fixedPipeline.stateModelInitialization.sourceChecks.allocation0x94],
    ['stateModel.entryCount', fixedPipeline.stateModelInitialization.sourceChecks.entryCount0x25],
    ['stateModel.ambient', fixedPipeline.stateModelInitialization.sourceChecks.ambient0x8b],
    ['stateModel.lighting', fixedPipeline.stateModelInitialization.sourceChecks.lighting0x89],
    ['stateModel.materialSource', fixedPipeline.stateModelInitialization.sourceChecks.materialSource0x91to94],
    ['submit.state8', fixedPipeline.submitRawStateContract.sourceChecks.state8],
    ['submit.state9', fixedPipeline.submitRawStateContract.sourceChecks.state9],
    ['submit.state0e', fixedPipeline.submitRawStateContract.sourceChecks.state0e],
    ['submit.state17', fixedPipeline.submitRawStateContract.sourceChecks.state17],
    ['submit.state22', fixedPipeline.submitRawStateContract.sourceChecks.state22],
    ['submit.state1a', fixedPipeline.submitRawStateContract.sourceChecks.state1a],
    ['submit.state1d', fixedPipeline.submitRawStateContract.sourceChecks.state1d],
    ['submit.callsLighting', fixedPipeline.submitRawStateContract.sourceChecks.callsLighting],
    ['submit.callsStageSubmit', fixedPipeline.submitRawStateContract.sourceChecks.callsStageSubmit],
    ['alpha.enable', fixedPipeline.alphaStateContract.sourceChecks.enable0x1b],
    ['alpha.source', fixedPipeline.alphaStateContract.sourceChecks.source0x13],
    ['alpha.dest', fixedPipeline.alphaStateContract.sourceChecks.dest0x14],
    ['alpha.test', fixedPipeline.alphaStateContract.sourceChecks.test0x0f],
    ['alpha.func', fixedPipeline.alphaStateContract.sourceChecks.func0x19],
    ['alpha.ref', fixedPipeline.alphaStateContract.sourceChecks.ref0x18],
    ['alpha.sourceMask', fixedPipeline.alphaStateContract.sourceChecks.sourceMask],
    ['alpha.destMask', fixedPipeline.alphaStateContract.sourceChecks.destMask],
    ['alpha.testMask', fixedPipeline.alphaStateContract.sourceChecks.testMask],
    ['alpha.funcMask', fixedPipeline.alphaStateContract.sourceChecks.funcMask],
    ['stencil.enable', fixedPipeline.stencilAndCullStateContract.sourceChecks.enable0x34],
    ['stencil.fail', fixedPipeline.stencilAndCullStateContract.sourceChecks.fail0x35],
    ['stencil.zFail', fixedPipeline.stencilAndCullStateContract.sourceChecks.zFail0x36],
    ['stencil.pass', fixedPipeline.stencilAndCullStateContract.sourceChecks.pass0x37],
    ['stencil.func', fixedPipeline.stencilAndCullStateContract.sourceChecks.func0x38],
    ['stencil.ref', fixedPipeline.stencilAndCullStateContract.sourceChecks.ref0x39],
    ['stencil.mask', fixedPipeline.stencilAndCullStateContract.sourceChecks.mask0x3a],
    ['stencil.cull', fixedPipeline.stencilAndCullStateContract.sourceChecks.cull0x16],
    ['stage.loop', fixedPipeline.stageDefaults.sourceChecks.stageLoopEight],
    ['stage.stride', fixedPipeline.stageDefaults.sourceChecks.stageStride],
    ['stage.state7', fixedPipeline.stageDefaults.sourceChecks.state7],
    ['stage.state10', fixedPipeline.stageDefaults.sourceChecks.state10],
    ['stage.state22', fixedPipeline.stageDefaults.sourceChecks.state22],
    ['stage.state17', fixedPipeline.stageDefaults.sourceChecks.state17],
    ['stage.stateD', fixedPipeline.stageDefaults.sourceChecks.stateD],
    ['stage.state10hex', fixedPipeline.stageDefaults.sourceChecks.state10hex],
    ['stage.state11hex', fixedPipeline.stageDefaults.sourceChecks.state11hex],
    ['stage.state12hex', fixedPipeline.stageDefaults.sourceChecks.state12hex],
    ['stage.state18hex', fixedPipeline.stageDefaults.sourceChecks.state18hex],
    ['lighting.0x89', fixedPipeline.lightingAndMaterialSourceContract.sourceChecks.lighting0x89],
    ['lighting.0x94', fixedPipeline.lightingAndMaterialSourceContract.sourceChecks.lighting0x94],
    ['lighting.0x93', fixedPipeline.lightingAndMaterialSourceContract.sourceChecks.lighting0x93],
    ['lighting.0x91', fixedPipeline.lightingAndMaterialSourceContract.sourceChecks.lighting0x91],
    ['transparent.threshold', fixedPipeline.lightingAndMaterialSourceContract.sourceChecks.transparentThreshold],
    ['transparent.0x8b', fixedPipeline.lightingAndMaterialSourceContract.sourceChecks.transparent0x8b],
    ['filter.D0', fixedPipeline.filterLookupBoundary.sourceChecks.referencesD0],
    ['filter.D4', fixedPipeline.filterLookupBoundary.sourceChecks.referencesD4],
    ['filter.D8', fixedPipeline.filterLookupBoundary.sourceChecks.referencesD8],
    ['uv.tokens', fixedPipeline.uvAndTimeControllerBoundary.uvSource.verifiedTokens.every(Boolean)],
    ['time.tokens', fixedPipeline.uvAndTimeControllerBoundary.timeSource.verifiedTokens.every(Boolean)],
  ];
  for (const [id, passed] of requiredFixedChecks) {
    check('pipeline', `pipeline.${id}`, passed, passed, true);
  }
  checkEqual(
    'pipeline',
    'pipeline.d3d8NotStaticallyImported',
    fixedPipeline.direct3DLoading.d3d8InStaticImportTable,
    false,
  );
  checkEqual(
    'pipeline',
    'pipeline.d3d9NotImported',
    fixedPipeline.direct3DLoading.d3d9InStaticImportTable,
    false,
  );
  checkEqual(
    'pipeline',
    'pipeline.ddrawOnlyDirectDrawCreateEx',
    fixedPipeline.direct3DLoading.ddrawImportedFunctions,
    ['DirectDrawCreateEx'],
  );
  checkEqual(
    'pipeline',
    'pipeline.dynamicStringAnchors',
    fixedPipeline.direct3DLoading.binaryAnchors,
    {
      d3d8UpperHex: '0x0080b26c',
      d3d8LowerHex: '0x00680450',
      direct3DCreate8: '0x0080b25c',
    },
  );
  checkEqual(
    'pipeline',
    'pipeline.stateModelAllocation',
    [
      fixedPipeline.stateModelInitialization.allocationBytes,
      fixedPipeline.stateModelInitialization.entryCount,
    ],
    [0x94, 0x25],
  );
  checkEqual(
    'pipeline',
    'pipeline.transparentThresholdValue',
    fixedPipeline.lightingAndMaterialSourceContract.transparentListThreshold.value,
    0.009999999776482582,
  );
  checkEqual(
    'pipeline',
    'pipeline.filterRawBackingAvailable',
    fixedPipeline.filterLookupBoundary.lookupBaseFileOffsets.rawBackingAvailable,
    false,
  );

  const inputsJson = {
    schemaVersion: SCHEMA_VERSION,
    scope: {
      task: 'E98 / GitHub Issue #44 / RR-02-U05 + RR-06-U06',
      pathsRead: [
        'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_dds.grs',
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936.grs:/zones.txt',
        'gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json',
        'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-* (131 evidence files)',
      ],
      writes: '仅脚本、8 份输出 JSON、第 47 轮报告；未修改共享代码、资源、CSV/Markdown 索引、Git 或 GitHub。',
      runtimeBoundary: '本轮静态复算未运行客户端、未截帧、未连接服务端。',
    },
    script: {
      path: 'gayax-web/scripts/verify-modern-nif-pipeline.mjs',
      commandWrite: 'node gayax-web/scripts/verify-modern-nif-pipeline.mjs --write',
      commandReadback: 'node gayax-web/scripts/verify-modern-nif-pipeline.mjs',
      outputSerialization: 'recursive lexicographic object-key sort + JSON.stringify(..., null, 2) + LF',
    },
    inputs: {
      clientBinary: {
        path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        bytes: clientIdentity.bytes,
        sha256: clientIdentity.sha256,
      },
      etcGrs: {
        path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
        bytes: etcIdentity.bytes,
        sha256: etcIdentity.sha256,
        entryCount: etcIndex.entries.length,
      },
      etcDdsGrs: {
        path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_dds.grs',
        bytes: etcDdsIdentity.bytes,
        sha256: etcDdsIdentity.sha256,
        entryCount: etcDdsIndex.entries.length,
      },
      langGrs: {
        path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936.grs',
        bytes: langIdentity.bytes,
        sha256: langIdentity.sha256,
        entryCount: langIndex.entries.length,
        zonesTxt: {
          source: 'Lang/936.grs:/zones.txt (decodeGrsEntry + GB18030)',
          bytes: zonesBytes.length,
          sha256: zonesSha256,
          entryTimestamp: zonesEntry.timestamp,
        },
      },
      e80Report: {
        path: 'gayax-web/output/reverse-map-grs-authority/e80-detail599/e80-detail599-report.json',
        bytes: e80Identity.bytes,
        sha256: e80Identity.sha256,
      },
    },
    zones: modernZones,
    resourceRouting: {
      source: 'E80 detail599 report',
      directEntryRange: e80.typeRouting.directEntryRange,
      modernRuntimeFlags: e80RuntimeFlags,
      directEntryStreamingCallSites: e80.typeRouting.directEntryStreamingCallSites,
      clientDecompiledNoStreamingInDirectEntry:
        e80.typeRouting.clientDecompiledNoStreamingInDirectEntry,
      mapDdsModernHits: e80.detailConsumption.mapDds.modernHits,
      detailInfoFileCount: e80.detailConsumption.detailInfo.fileCount,
      conclusions: e80.conclusions,
      impact:
        '10 个现代 type3 区均走 0057a0e0 direct-entry，不接旧 detail/lay 地面流式链；可见材质由各自 zNNN.NIF 承担。',
    },
    evidenceGrades: evidenceGrades(),
  };

  const nifInventoryJson = {
    schemaVersion: SCHEMA_VERSION,
    scope: '8 个唯一现代场景 NIF 的块表、几何引用、贴图闭包、材质状态与控制器总量。',
    parseOptions: NIF_PARSE_OPTIONS,
    summary: {
      logicalZoneCount: modernZones.length,
      uniqueNifCount: nifInventories.length,
      totalBlocks: nifInventories.reduce((sum, nif) => sum + nif.blockCount, 0),
      totalTriShapes: nifInventories.reduce((sum, nif) => sum + nif.shapes.triShapeCount, 0),
      totalGeometryBlocks: nifInventories.reduce(
        (sum, nif) => sum + nif.geometry.uniqueBlockTotals.blocks,
        0,
      ),
      totalReferenceTriangles: nifInventories.reduce(
        (sum, nif) => sum + nif.geometry.referencedInstanceTotals.triangles,
        0,
      ),
      totalReferenceVertices: nifInventories.reduce(
        (sum, nif) => sum + nif.geometry.referencedInstanceTotals.vertices,
        0,
      ),
      totalExternalTextureRefs: nifInventories.reduce(
        (sum, nif) => sum + nif.textures.externalReferenceCount,
        0,
      ),
      uniqueExternalTextureFiles: ddsClosureByNormalizedName.size,
      missingExternalTextureFiles: 0,
      internalSourceTextures: embeddedBindings.length,
      uvControllers: globalUvControllers,
      uvDataBlocks: globalUvDataBlocks,
      flipControllers: flipRecords.length,
      particleGroups: z222Particles.groups.length,
    },
    ddsPackage: {
      path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc_dds.grs',
      bytes: etcDdsIdentity.bytes,
      sha256: etcDdsIdentity.sha256,
      entryCount: etcDdsIndex.entries.length,
      closureFiles: [...ddsClosureByNormalizedName.values()].sort(
        (left, right) => left.normalizedFileName.localeCompare(right.normalizedFileName),
      ),
    },
    globalMaterialState: globalProperties,
    resourceRoutingAlignment: {
      e80LogicalZoneCount: e80.detailConsumption.sceneNifs.logicalZones.length,
      e80UniqueResourceCount: e80.detailConsumption.sceneNifs.uniqueResources.length,
      e80UniqueResourceHashesMatch: true,
      oldDetailInfoFileCount: e80.detailConsumption.detailInfo.fileCount,
      oldMapDdsEntryCount: e80.detailConsumption.mapDds.entryCount,
      oldMapDdsModernHits: e80.detailConsumption.mapDds.modernHits,
      directEntryStreamingCallSites: e80.typeRouting.directEntryStreamingCallSites,
    },
    nifs: nifInventories,
    evidenceGrades: evidenceGrades(),
  };

  for (const nif of nifInventories) {
    const e80Unique = e80.detailConsumption.sceneNifs.uniqueResources.find(
      (entry) => entry.entryName === nif.entryName,
    );
    check(
      'routing',
      `e80.nifHash.${nif.entryName}`,
      Boolean(e80Unique) && e80Unique.bytes === nif.bytes && e80Unique.sha256 === nif.sha256,
      e80Unique ? { bytes: e80Unique.bytes, sha256: e80Unique.sha256 } : null,
      { bytes: nif.bytes, sha256: nif.sha256 },
    );
  }

  const embeddedPixelsJson = {
    schemaVersion: SCHEMA_VERSION,
    scope: 'z222.NIF 内 14 个 NiPixelData 的原始格式头、mip 表与像素载荷；只记录布局与哈希，不解码为最终视觉。',
    layout: {
      headerBytes: 144,
      fields: [
        { offset: 0, bytes: 32, name: 'rawFormatFields[8]' },
        { offset: 32, bytes: 4, name: 'paletteRef' },
        { offset: 36, bytes: 4, name: 'mipCount' },
        { offset: 40, bytes: 4, name: 'bytesPerPixel' },
        { offset: 44, bytes: 96, name: 'mips[mipCount] each {width,height,dataOffset}' },
        { offset: 140, bytes: 4, name: 'payloadLengthField' },
        { offset: 144, bytes: 87_380, name: 'pixelBytes' },
      ],
      byteCodeCorroboration: [
        'FUN_005a1c20 读取两个 u32，再按 count 读取 width/height/offset 三元组，随后读取尾 u32 并按该长度读取像素载荷。',
        'FUN_005a1da0 以相同顺序写回；因此本布局不是按 nif.xml 名称臆测。',
      ],
      fieldNamingBoundary:
        '前 32B 保留 rawFormatFields 与 hex，不把旧版 NiPixelFormat 字段全部强制命名为现代枚举。',
    },
    summary: {
      pixelDataBlockCount: embeddedPixelRecords.length,
      allInZ222: embeddedPixelRecords.every((entry) => entry.nifName === '/z222.NIF'),
      rawFormatFieldValues,
      paletteRef: -1,
      mipCount: 8,
      bytesPerPixel: 4,
      headerBytes: 144,
      pixelBytes: 87_380,
      payloadBytes: 87_524,
      blockBytes: 87_539,
      mipLayout: expectedMipTable,
    },
    embeddedBindings,
    blocks: embeddedPixelRecords,
    sourceParserAnchors: [
      {
        path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-temp/gayax.bin__005a1c20__FUN_005a1c20.c',
        sha256: evidenceByPath.get('ghidra-temp/gayax.bin__005a1c20__FUN_005a1c20.c')?.sha256,
      },
      {
        path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-temp/gayax.bin__005a1da0__FUN_005a1da0.c',
        sha256: evidenceByPath.get('ghidra-temp/gayax.bin__005a1da0__FUN_005a1da0.c')?.sha256,
      },
    ],
    evidenceGrades: {
      layoutAndHashes: 'A',
      finalTextureSamplingColorSpace: 'C',
    },
    openBoundaries: [
      '像素布局与 mip 字节已锁定；纹理采样、sRGB/gamma、Flip 帧选择与最终屏幕贡献仍需运行态截帧。',
    ],
  };

  const uvRecords = nifInventories
    .filter((nif) => nif.controllers.uv.controllerCount > 0)
    .map((nif) => ({
      nifName: nif.entryName,
      ...nif.controllers.uv,
    }));
  const controllersJson = {
    schemaVersion: SCHEMA_VERSION,
    scope: 'NiUVController / NiUVData / NiFlipController / NiKeyframeController / NiKeyframeData / 粒子链的静态数据与控制点。',
    uv: {
      summary: {
        controllerCount: globalUvControllers,
        uvDataBlockCount: globalUvDataBlocks,
        targetTypes: globalUvTargetTypes,
        flagsHistogram: globalUvFlags,
        uvFlagsHistogram: globalUvUvFlags,
        endTimeHistogram: globalUvEndTimes,
        dataBlockProfileHistogram: globalUvDataProfiles,
        allTargetUvSetCountsStrictlyGreaterThanUvFlags: true,
        allFrequencyOne: true,
        allPhaseZero: true,
        allStartTimeZero: true,
        interpolationType: '全部非空 UV 关键帧组 interpolation=2；保留原始 quadratic float32 值，不降维成 uv*scale+offset。',
      },
      perNif: uvRecords,
      codeAnchors: fixedPipeline.uvAndTimeControllerBoundary,
      evidenceGrades: {
        controllerLinkAndData: 'A',
        controlFlowAnchors: 'B',
        interpolationWrapAndRuntimeResult: 'C',
      },
    },
    flip: {
      summary: {
        controllerCount: flipRecords.length,
        allOnlyZ222: flipRecords.every((entry) => entry.nifName === '/z222.NIF'),
        allFlags8: flipRecords.every((entry) => entry.flags === 8),
        allFrequencyOne: flipRecords.every((entry) => entry.frequency === 1),
        allPhaseZero: flipRecords.every((entry) => entry.phase === 0),
        allStartZero: flipRecords.every((entry) => entry.startTime === 0),
        allTextureSlotZero: flipRecords.every((entry) => entry.textureSlot === 0),
        allUnknownIntZero: flipRecords.every((entry) => entry.unknownInt === 0),
        allDeltaOneThirtieth: flipRecords.every((entry) => entry.delta === 1 / 30),
      },
      controllers: flipRecords,
      evidenceGrades: {
        staticFramesAndTargets: 'A',
        exactRuntimeFrameIndexFormula: 'C',
      },
    },
    keyframe: {
      summary: {
        controllerCount: keyframeRecords.length,
        targetName: 'st01',
        rotationKeyCount: 4,
        translationKeyCount: 0,
        scaleKeyCount: 0,
      },
      records: keyframeRecords,
      evidenceGrades: {
        rawKeysAndLinks: 'A',
        interpolationAtRuntime: 'C',
      },
    },
    particles: {
      summary: {
        groupCount: z222Particles.groups.length,
        allNamesBlizzard: z222Particles.groups.every((group) => group.objectName === 'Blizzard'),
        activeParticleCounts: expectedActiveParticleCounts,
        vertexSlotsPerGroup: 1_559,
        radius: 200,
        growFade: 0.3333333432674408,
        fade: 0.3333333432674408,
        systemHeaderEndTime: 16.666667938232422,
      },
      groups: z222Particles.groups,
      evidenceGrades: {
        rawChainAndData: 'A',
        emissionLifetimeRotationGrowFadeRuntime: 'C',
      },
    },
    evidenceGrades: evidenceGrades(),
    openBoundaries: [
      'UV quadratic 插值、wrap、相位与结束时间后行为未由静态数据唯一确定。',
      'FlipController 的帧索引/循环/混合时刻公式未闭合。',
      'KeyframeData 旋转 quaternion 的插值与 drive 时刻未闭合。',
      '粒子发射、寿命、速度、旋转、GrowFade 时序与最终画面未闭合。',
    ],
  };

  const binaryEvidenceJson = {
    schemaVersion: SCHEMA_VERSION,
    scope: 'PE 身份、动态 D3D8 加载、引擎字符串、E8 调用点与 131 份 Ghidra 取证文件清单。',
    pe: {
      file: {
        path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        bytes: clientIdentity.bytes,
        sha256: clientIdentity.sha256,
      },
      peOffset: pe.peOffset,
      peOffsetHex: hex(pe.peOffset),
      machine: pe.machineHex,
      optionalMagic: pe.optionalMagicHex,
      sectionCount: pe.sectionCount,
      characteristics: pe.characteristics,
      entryPointRva: pe.entryPointRva,
      entryPointRvaHex: hex(pe.entryPointRva),
      entryPointVaHex: hex(pe.entryPointVa),
      imageBase: pe.imageBase,
      imageBaseHex: hex(pe.imageBase),
      sizeOfImage: pe.sizeOfImage,
      sizeOfImageHex: hex(pe.sizeOfImage),
      sizeOfHeaders: pe.sizeOfHeaders,
      importRva: pe.importRva,
      importRvaHex: hex(pe.importRva),
      importSize: pe.importSize,
      sections: pe.sections.map((section) => ({
        ...section,
        virtualAddressHex: hex(section.virtualAddress),
        virtualSizeHex: hex(section.virtualSize),
        rawPointerHex: hex(section.rawPointer),
        rawSizeHex: hex(section.rawSize),
      })),
      imports: pe.imports,
      importDllCount: pe.imports.length,
      importedFunctionCount: pe.imports.reduce(
        (sum, entry) => sum + entry.functions.length,
        0,
      ),
      d3d8StaticImport: false,
      d3d9StaticImport: false,
      ddrawStaticImports: ddrawImports,
    },
    engineStrings,
    callAnchors,
    constants,
    evidenceFiles: evidenceInventory.map((entry) => ({
      relativePath: entry.relativePath,
      bytes: entry.bytes,
      sha256: entry.sha256,
    })),
    keyEvidence: Object.fromEntries(
      Object.keys(KEY_EVIDENCE).sort().map((relativePath) => [
        relativePath,
        {
          bytes: evidenceByPath.get(relativePath)?.bytes ?? null,
          sha256: evidenceByPath.get(relativePath)?.sha256 ?? null,
        },
      ]),
    ),
    evidenceGrades: evidenceGrades(),
    openBoundaries: fixedPipeline.openBoundaries,
  };

  const assertionCategories = {};
  const failedChecks = [];
  for (const entry of checks) {
    assertionCategories[entry.category] = (assertionCategories[entry.category] ?? 0) + 1;
    if (!entry.passed) failedChecks.push(entry.id);
  }
  const assertionsJson = {
    schemaVersion: SCHEMA_VERSION,
    scope: '本脚本生成的所有静态复算断言；output readback 状态只打印到 stdout，避免自引用。',
    summary: {
      total: checks.length,
      passed: checks.length - failedChecks.length,
      failed: failedChecks.length,
      failedChecks,
      byCategory: assertionCategories,
    },
    checks,
    evidenceGrades: evidenceGrades(),
    openBoundaries: fixedPipeline.openBoundaries,
  };

  const outputs = {
    'inputs.json': inputsJson,
    'nif-inventory.json': nifInventoryJson,
    'embedded-pixels.json': embeddedPixelsJson,
    'controllers.json': controllersJson,
    'material-selection.json': materialSelection,
    'fixed-pipeline.json': fixedPipeline,
    'binary-evidence.json': binaryEvidenceJson,
    'assertions.json': assertionsJson,
  };
  const serializedOutputs = Object.fromEntries(
    OUTPUT_FILE_NAMES.map((fileName) => {
      const buffer = serialize(outputs[fileName]);
      return [fileName, {
        buffer,
        bytes: buffer.length,
        sha256: sha256(buffer),
      }];
    }),
  );

  if (writeMode) {
    fs.mkdirSync(outputDir, { recursive: true });
    for (const fileName of OUTPUT_FILE_NAMES) {
      fs.writeFileSync(path.join(outputDir, fileName), serializedOutputs[fileName].buffer);
    }
  }

  const readbackMismatches = [];
  for (const fileName of OUTPUT_FILE_NAMES) {
    const targetPath = path.join(outputDir, fileName);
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

  const categorySummary = Object.entries(assertionCategories)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, count]) => ({ category, count }));
  const outputSummary = Object.fromEntries(
    OUTPUT_FILE_NAMES.map((fileName) => [
      fileName,
      {
        bytes: serializedOutputs[fileName].bytes,
        sha256: serializedOutputs[fileName].sha256,
      },
    ]),
  );
  process.stdout.write(`${JSON.stringify({
    mode: writeMode ? 'write' : 'readback',
    total: checks.length,
    passed: checks.length - failedChecks.length,
    failed: failedChecks.length,
    failedChecks,
    byCategory: categorySummary,
    readback: {
      checked: OUTPUT_FILE_NAMES.length,
      matched: OUTPUT_FILE_NAMES.length - readbackMismatches.length,
      mismatches: readbackMismatches,
    },
    outputs: outputSummary,
  }, null, 2)}\n`);

  if (failedChecks.length > 0 || readbackMismatches.length > 0) {
    process.exitCode = 1;
  }
}

main();
