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

const SCRIPT_PATH = fileURLToPath(import.meta.url);

export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e207-zone299-map-ui-broadcast',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/'
  + '2026-12-20-199-RR-06-E207-'
  + 'Zone299主地图地区名方向标记与换区播报原版链静态闭环.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e207-zone299-map-ui-broadcast';

export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'zone299-map-ui-broadcast-contract.json',
  'implementation-requirements.json',
  'fixtures.json',
  'web-gap.json',
  'open-residuals.json',
  'report.md',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e207.evidence.v1',
  'zone299-map-ui-broadcast-contract.json':
    'gayax.e207.zone299-map-ui-broadcast-contract.v1',
  'implementation-requirements.json':
    'gayax.e207.implementation-requirements.v1',
  'fixtures.json': 'gayax.e207.fixtures.v1',
  'web-gap.json': 'gayax.e207.web-gap.v1',
  'open-residuals.json': 'gayax.e207.open-residuals.v1',
  'report.md': 'text/markdown',
  'manifest.json': 'gayax.e207.manifest.v1',
});

export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const ISSUE_MAPPING_STATUS =
  'provisional-reused-rr06-rr07-tracking-issue-root-mapping-pending';
export const ROUND = Object.freeze({
  evidenceId: 'E207',
  parentEvidenceIds: Object.freeze([
    'E123',
    'E126',
    'E127',
    'E129',
    'E197',
    'E200',
    'E201',
    'E202',
  ]),
  round: 199,
  issue: 201,
  issueMappingStatus: ISSUE_MAPPING_STATUS,
  date: '2026-12-20',
  routeKey: 'RR-06',
  routeIds: Object.freeze(['RR-06']),
  status:
    'static-zone299-map-ui-broadcast-contract-closed-runtime-open',
  evidenceGrade: 'A/B-original-static-C-current-web-diagnostics-runtime-open',
  title:
    'E207 Zone 299 主地图、地区名、方向标记与换区播报原版链静态闭环',
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  originalParityClaimed: false,
  networkUsed: false,
  sshUsed: false,
  serviceStartStop: false,
  databaseUsed: false,
  guiUsed: false,
  browserUsed: false,
  clientExecuted: false,
  serverExecuted: false,
  binaryExecuted: false,
  productCodeModified: false,
  existingEvidenceModified: false,
  sharedLedgerModified: false,
  versionModified: false,
  gitWritePerformed: false,
  githubWritePerformed: false,
  originalArchivesReadOnly: true,
});

export const E207_ERROR_CODES = Object.freeze({
  INPUT_MISSING: 'input-missing',
  INPUT_PIN_MISMATCH: 'input-pin-mismatch',
  BINARY_STRUCTURE_INVALID: 'binary-structure-invalid',
  ASSET_INVALID: 'asset-invalid',
  TABLE_INVALID: 'table-invalid',
  MODEL_INVARIANT: 'model-invariant',
  OUTPUT_DIRECTORY_INVALID: 'output-directory-invalid',
  OUTPUT_SHAPE_VIOLATION: 'output-shape-violation',
  OUTPUT_CONTENT_MISMATCH: 'output-content-mismatch',
  READBACK_INCOMPLETE: 'readback-incomplete',
  REPORT_MISSING: 'report-missing',
  REPORT_MISMATCH: 'report-mismatch',
  UNSUPPORTED_ARGUMENTS: 'unsupported-arguments',
});

export class E207Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E207Error';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) throw new E207Error(code, message);
}

export const sha256 = (value) => createHash('sha256')
  .update(value)
  .digest('hex');

export function lineCount(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input, 'utf8');
  if (buffer.length === 0) return 0;
  let count = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) count += 1;
  }
  if (buffer[buffer.length - 1] !== 0x0a) count += 1;
  return count;
}

export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export const stableJson = (value) => (
  `${JSON.stringify(canonicalize(value), null, 2)}\n`
);

export const f32 = (value) => Math.fround(value);
export const trunc = (value) => Math.trunc(value);
export const round = (value, digits = 6) => {
  const scale = 10 ** digits;
  return Math.round((value + Number.EPSILON) * scale) / scale;
};
export const hex32 = (value) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`
);
export const hexDword = (value) => (
  `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`
);
export const hexBytes = (buffer) => Buffer.from(buffer).toString('hex');

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/u,
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/u,
  /\bsk-[A-Za-z0-9_-]{24,}\b/u,
  /\bpassword\s*[:=]\s*["'][^"']{6,}["']/iu,
]);

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    requireCondition(
      !pattern.test(String(text)),
      E207_ERROR_CODES.MODEL_INVARIANT,
      `${label} contains a secret-like pattern`,
    );
  }
}

export function artifactIdentity(logicalPath, input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input, 'utf8');
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(buffer),
    sha256: sha256(buffer),
  };
}

export const REPO_INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'client-binary',
    role: 'original Gayax client PE32/i386 binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'uidata-grs',
    role: 'client uidata.grs containing regional maps and HUD textures',
    path:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Lang/936/uidata.grs',
    bytes: 15_916_169,
    sha256:
      'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
  }),
  Object.freeze({
    id: 'config-ini',
    role: 'client gayax.ini with Interface.Useminimapext=1',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
    bytes: 4_371,
    sha256:
      '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
  }),
  Object.freeze({
    id: 'zones-text',
    role: 'client GBK zones.txt table',
    path: 'gayax-web/imports/gayax-client/lang/936/zones.txt',
    bytes: 2_090,
    sha256:
      '6fb84a19439f8d443ea2fce9af3a9dbe620298c496007d3137838add721bacec',
  }),
  Object.freeze({
    id: 'location-text',
    role: 'client GBK location.txt table',
    path: 'gayax-web/imports/gayax-client/lang/936/location.txt',
    bytes: 2_097,
    sha256:
      '1a9f05233ad0cc20e3b98834a0d8fb28573ad26ad0d769b0e879301d38fe0975',
  }),
  Object.freeze({
    id: 'msg-dat',
    role: 'client GBK msg.dat message records',
    path: 'gayax-web/imports/gayax-client/lang/936/dats/msg.dat',
    bytes: 794_640,
    sha256:
      '97a34f3d57f28455c1a644f42e726a045386148567e11dc1b861cd89e4d427ed',
  }),
  Object.freeze({
    id: 'msgdef-text',
    role: 'client GBK msgdef.txt message definitions',
    path: 'gayax-web/imports/gayax-client/lang/936/msgdef.txt',
    bytes: 24_111,
    sha256:
      'e21b18f09c409301126f22989bac50ca53b1208e91cf9be4c96293c797312793',
  }),
  Object.freeze({
    id: 'client-map-json',
    role: 'archived client-map bounds and child metadata',
    path: 'gayax-web/imports/gayax-client-map.json',
    bytes: 251_819,
    sha256:
      'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  }),
  Object.freeze({
    id: 'public-map-ge',
    role: 'public map-ge decoded uidata asset',
    path: 'gayax-web/public/map-ge.png',
    bytes: 1_640_194,
    sha256:
      '6af85f4a985e33e5fa4837a93ed3ba8926858645ee22624c52b9250b2ba8818c',
  }),
  Object.freeze({
    id: 'public-map-ep',
    role: 'public map-ep decoded uidata asset',
    path: 'gayax-web/public/map-ep.png',
    bytes: 756_533,
    sha256:
      '11188471c8cc90015e953445aaed2ca3a91c07ebdd256e344368d36b771fecf9',
  }),
  Object.freeze({
    id: 'public-map-el',
    role: 'public map-el decoded uidata asset',
    path: 'gayax-web/public/map-el.png',
    bytes: 1_911_394,
    sha256:
      'ba960adada6a0042f78da7413936ea32e357e879edb0fe7d941de45990a10e33',
  }),
  Object.freeze({
    id: 'public-map-es',
    role: 'public map-es decoded uidata asset',
    path: 'gayax-web/public/map-es.png',
    bytes: 2_129_803,
    sha256:
      'a743339c841acc795bf7a9dcc3726a5a399d3f96d0643b6010221ed59b43c7b9',
  }),
  Object.freeze({
    id: 'public-map-fr',
    role: 'public map-fr decoded uidata asset',
    path: 'gayax-web/public/map-fr.png',
    bytes: 3_833_735,
    sha256:
      'de8a2154ac017862a652592d6b349b08918cc345f8cecb74696f6be99c55a215',
  }),
]);

export function verifyPinnedFiles(rootDirectory = REPO_ROOT) {
  const artifacts = {};
  const buffers = {};
  for (const pin of REPO_INPUT_PINS) {
    const absolutePath = path.join(
      rootDirectory,
      ...pin.path.split('/'),
    );
    requireCondition(
      fs.existsSync(absolutePath),
      E207_ERROR_CODES.INPUT_MISSING,
      `${pin.id}: ${pin.path}`,
    );
    const stat = fs.lstatSync(absolutePath);
    requireCondition(
      stat.isFile() && !stat.isSymbolicLink(),
      E207_ERROR_CODES.INPUT_MISSING,
      `${pin.id} must be a regular non-symlink file`,
    );
    const buffer = fs.readFileSync(absolutePath);
    requireCondition(
      buffer.length === pin.bytes,
      E207_ERROR_CODES.INPUT_PIN_MISMATCH,
      `${pin.id} bytes ${buffer.length} != ${pin.bytes}`,
    );
    requireCondition(
      sha256(buffer) === pin.sha256,
      E207_ERROR_CODES.INPUT_PIN_MISMATCH,
      `${pin.id} sha256 mismatch`,
    );
    buffers[pin.id] = buffer;
    artifacts[pin.id] = {
      role: pin.role,
      logicalPath: pin.path,
      bytes: buffer.length,
      sha256: pin.sha256,
    };
  }
  return { artifacts, buffers };
}

export const CLIENT_IMAGE_BASE = 0x0040_0000;
export const UIDATA_GRS_EXPECTED = Object.freeze({
  magic: 'GAYAX GAME RESOURCE STORAGE v0.1',
  version: 0,
  root: '/uidata',
  rootHashHex: 'c0df0bdaabe36d2d327788d13db5fbb6',
  entryCount: 108,
  directoryOffset: 73,
  dataOffset: 4469,
  dataLength: 15_911_700,
  absoluteEnd: 15_916_169,
});

export const UIDATA_ASSET_SPECS = Object.freeze([
  Object.freeze({
    key: 'mapGe',
    entryName: '/map-ge.png',
    grsOffset: 11_127_171,
    storedSizeField: 1_640_201,
    entrySize: 1_640_194,
    sha256:
      '6af85f4a985e33e5fa4837a93ed3ba8926858645ee22624c52b9250b2ba8818c',
    width: 750,
    height: 1126,
  }),
  Object.freeze({
    key: 'mapEp',
    entryName: '/map-ep.png',
    grsOffset: 4_407_100,
    storedSizeField: 756_542,
    entrySize: 756_533,
    sha256:
      '11188471c8cc90015e953445aaed2ca3a91c07ebdd256e344368d36b771fecf9',
    width: 750,
    height: 750,
  }),
  Object.freeze({
    key: 'mapEl',
    entryName: '/map-el.png',
    grsOffset: 2_495_706,
    storedSizeField: 1_911_401,
    entrySize: 1_911_394,
    sha256:
      'ba960adada6a0042f78da7413936ea32e357e879edb0fe7d941de45990a10e33',
    width: 1251,
    height: 751,
  }),
  Object.freeze({
    key: 'mapEs',
    entryName: '/map-es.png',
    grsOffset: 5_163_633,
    storedSizeField: 2_129_792,
    entrySize: 2_129_803,
    sha256:
      'a743339c841acc795bf7a9dcc3726a5a399d3f96d0643b6010221ed59b43c7b9',
    width: 1250,
    height: 850,
  }),
  Object.freeze({
    key: 'mapFr',
    entryName: '/map-fr.png',
    grsOffset: 7_293_436,
    storedSizeField: 3_833_740,
    entrySize: 3_833_735,
    sha256:
      'de8a2154ac017862a652592d6b349b08918cc345f8cecb74696f6be99c55a215',
    width: 1500,
    height: 1350,
  }),
  Object.freeze({
    key: 'mapFrame',
    entryName: '/MapFrame.png',
    grsOffset: 12_767_365,
    storedSizeField: 320_493,
    entrySize: 320_480,
    sha256:
      '00092869981551707acaa69e528c2f2896b20edb4c146f372d327de3d32d672d',
    width: 540,
    height: 540,
  }),
  Object.freeze({
    key: 'minimap',
    entryName: '/Minimap.png',
    grsOffset: 13_211_141,
    storedSizeField: 5_823,
    entrySize: 5_811,
    sha256:
      '84e016c929fc263343ad344901bd697ef7bf62f599fbdfe43e7fa2f5866ca213',
    width: 141,
    height: 146,
  }),
  Object.freeze({
    key: 'direction',
    entryName: '/Direction.png',
    grsOffset: 1_565_095,
    storedSizeField: 18_157,
    entrySize: 18_147,
    sha256:
      'b4d0785cab77c8b3319626e278c9b21b07ddfa404c8f4d9f92d641e5402779a4',
    width: 480,
    height: 20,
  }),
]);

function parsePng(buffer, label) {
  requireCondition(
    buffer.length >= 33,
    E207_ERROR_CODES.ASSET_INVALID,
    `${label}: PNG too small`,
  );
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  requireCondition(
    buffer.subarray(0, 8).equals(signature),
    E207_ERROR_CODES.ASSET_INVALID,
    `${label}: invalid PNG signature`,
  );
  let offset = 8;
  const chunkTypes = [];
  let ihdr = null;
  let sawIend = false;
  while (offset < buffer.length) {
    requireCondition(
      offset + 12 <= buffer.length,
      E207_ERROR_CODES.ASSET_INVALID,
      `${label}: truncated chunk header at ${offset}`,
    );
    const length = buffer.readUInt32BE(offset);
    const typeBuffer = buffer.subarray(offset + 4, offset + 8);
    const type = typeBuffer.toString('latin1');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcEnd = dataEnd + 4;
    requireCondition(
      crcEnd <= buffer.length,
      E207_ERROR_CODES.ASSET_INVALID,
      `${label}: truncated ${type} chunk`,
    );
    const data = buffer.subarray(dataStart, dataEnd);
    const storedCrc = buffer.readUInt32BE(dataEnd);
    const actualCrc = crc32(Buffer.concat([typeBuffer, data])) >>> 0;
    requireCondition(
      storedCrc === actualCrc,
      E207_ERROR_CODES.ASSET_INVALID,
      `${label}: CRC mismatch in ${type}`,
    );
    chunkTypes.push(type);
    if (type === 'IHDR') {
      requireCondition(
        length === 13 && ihdr === null,
        E207_ERROR_CODES.ASSET_INVALID,
        `${label}: invalid IHDR`,
      );
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
    }
    offset = crcEnd;
    if (type === 'IEND') {
      requireCondition(
        length === 0,
        E207_ERROR_CODES.ASSET_INVALID,
        `${label}: IEND length must be zero`,
      );
      sawIend = true;
      break;
    }
  }
  requireCondition(
    ihdr !== null && sawIend && offset === buffer.length,
    E207_ERROR_CODES.ASSET_INVALID,
    `${label}: incomplete PNG or trailing bytes`,
  );
  return {
    ...ihdr,
    chunkTypes,
    chunkCount: chunkTypes.length,
    trailingBytes: buffer.length - offset,
  };
}

export function analyzeUidata(uidataBuffer) {
  const index = readGrsIndex(uidataBuffer);
  requireCondition(
    index.magic === UIDATA_GRS_EXPECTED.magic,
    E207_ERROR_CODES.ASSET_INVALID,
    'uidata magic mismatch',
  );
  requireCondition(
    index.version === UIDATA_GRS_EXPECTED.version,
    E207_ERROR_CODES.ASSET_INVALID,
    'uidata version mismatch',
  );
  requireCondition(
    index.root === UIDATA_GRS_EXPECTED.root,
    E207_ERROR_CODES.ASSET_INVALID,
    'uidata root mismatch',
  );
  requireCondition(
    index.rootHash.toString('hex') === UIDATA_GRS_EXPECTED.rootHashHex,
    E207_ERROR_CODES.ASSET_INVALID,
    'uidata root hash mismatch',
  );
  requireCondition(
    index.entries.length === UIDATA_GRS_EXPECTED.entryCount,
    E207_ERROR_CODES.ASSET_INVALID,
    `uidata entry count ${index.entries.length}`,
  );
  requireCondition(
    index.directoryOffset === UIDATA_GRS_EXPECTED.directoryOffset
      && index.dataOffset === UIDATA_GRS_EXPECTED.dataOffset
      && index.dataLength === UIDATA_GRS_EXPECTED.dataLength
      && index.dataOffset + index.dataLength === uidataBuffer.length,
    E207_ERROR_CODES.ASSET_INVALID,
    'uidata offsets mismatch',
  );
  const keyStream = createKeyStream();
  const decoded = {};
  const publicBuffers = {};
  for (const spec of UIDATA_ASSET_SPECS) {
    const entry = index.entries.find((candidate) => (
      candidate.name === spec.entryName
    ));
    requireCondition(
      Boolean(entry),
      E207_ERROR_CODES.ASSET_INVALID,
      `missing ${spec.entryName}`,
    );
    requireCondition(
      entry.offset === spec.grsOffset
        && entry.storedSize === spec.storedSizeField
        && entry.size === spec.entrySize,
      E207_ERROR_CODES.ASSET_INVALID,
      `${spec.entryName} index fields mismatch`,
    );
    const buffer = decodeGrsResource(uidataBuffer, index, entry, keyStream);
    const digest = sha256(buffer);
    requireCondition(
      buffer.length === spec.entrySize && digest === spec.sha256,
      E207_ERROR_CODES.ASSET_INVALID,
      `${spec.entryName} decoded bytes mismatch`,
    );
    const png = parsePng(buffer, spec.entryName);
    requireCondition(
      png.width === spec.width
        && png.height === spec.height
        && png.bitDepth === 8
        && png.colorType === 6
        && png.interlace === 0,
      E207_ERROR_CODES.ASSET_INVALID,
      `${spec.entryName} PNG header mismatch`,
    );
    publicBuffers[spec.entryName] = buffer;
    decoded[spec.key] = {
      entryName: spec.entryName,
      grsOffset: entry.offset,
      storedSizeField: entry.storedSize,
      entrySize: entry.size,
      decodedSha256: digest,
      png,
    };
  }
  return {
    index: {
      magic: index.magic,
      version: index.version,
      root: index.root,
      rootHashHex: index.rootHash.toString('hex'),
      entryCount: index.entries.length,
      directoryOffset: index.directoryOffset,
      dataOffset: index.dataOffset,
      dataLength: index.dataLength,
      absoluteEnd: index.dataOffset + index.dataLength,
    },
    decoded,
    publicBuffers,
  };
}

export function parsePe32(buffer) {
  requireCondition(
    buffer.length >= 0x40 && buffer.readUInt16LE(0) === 0x5a4d,
    E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'missing MZ header',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    buffer.readUInt32LE(peOffset) === 0x0000_4550,
    E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'missing PE signature',
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const dataDirectoryCount = buffer.readUInt32LE(optionalOffset + 92);
  requireCondition(
    machine === 0x014c
      && magic === 0x010b
      && imageBase === CLIENT_IMAGE_BASE
      && sectionCount === 5,
    E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'unexpected PE32 layout',
  );
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const nul = rawName.indexOf(0);
    const name = rawName
      .subarray(0, nul === -1 ? rawName.length : nul)
      .toString('latin1');
    const virtualSize = buffer.readUInt32LE(offset + 8);
    const virtualAddress = buffer.readUInt32LE(offset + 12);
    const rawSize = buffer.readUInt32LE(offset + 16);
    const rawPointer = buffer.readUInt32LE(offset + 20);
    sections.push({
      name,
      virtualSize,
      virtualAddress,
      rawSize,
      rawPointer,
    });
  }
  function virtualAddressToFileOffset(address) {
    const rva = address - imageBase;
    const section = sections.find((candidate) => (
      rva >= candidate.virtualAddress
      && rva < candidate.virtualAddress + candidate.rawSize
    ));
    if (!section) {
      throw new E207Error(
        E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
        `${hex32(address)} is not backed by file bytes`,
      );
    }
    return section.rawPointer + (rva - section.virtualAddress);
  }
  return {
    format: 'PE32',
    peOffset,
    machine: 'i386',
    machineValue: `0x${machine.toString(16).padStart(4, '0')}`,
    optionalHeaderSize,
    magic: '0x010b',
    imageBase,
    sizeOfImage,
    dataDirectoryCount,
    sectionCount,
    sections,
    virtualAddressToFileOffset,
  };
}

export const CODE_REGIONS = Object.freeze([
  Object.freeze({
    name: 'nu_ctr_map_ctor',
    start: 0x004d_71b0,
    endExclusive: 0x004d_7257,
    sha256:
      '62330e078466b44193a380852419bfb19077e84a312e6ba667aa0b4e33ae7cc5',
  }),
  Object.freeze({
    name: 'nu_ctr_map_draw',
    start: 0x004d_7400,
    endExclusive: 0x004d_848e,
    sha256:
      '18c29af648f9da5f2a728ec6ad8bdfbb5b106016d874703bae0b094ece38341f',
  }),
  Object.freeze({
    name: 'nu_ctr_map_throttled_draw',
    start: 0x004d_84b0,
    endExclusive: 0x004d_8d30,
    sha256:
      'bf2b1413c4fead5388680983f2141f37e82687a11108e12b161ca841d4f203da',
  }),
  Object.freeze({
    name: 'direction_frame_quantizer',
    start: 0x004e_db50,
    endExclusive: 0x004e_dba9,
    sha256:
      '162cd4f4f003f9d29d59579c795707bd3d1592afae2d5dbb0405af4be43b5e2b',
  }),
  Object.freeze({
    name: 'direction_frame_offset',
    start: 0x004e_dbb0,
    endExclusive: 0x004e_dbbf,
    sha256:
      'ddbfc1ec64d5faab7c73829d90c896548ccd23887f0b0b5a7f2865d4d0782a46',
  }),
  Object.freeze({
    name: 'min_direction_ctor',
    start: 0x0054_16e0,
    endExclusive: 0x0054_1713,
    sha256:
      '91057c906752e6b2ba26e020c026510eabb06845b353cd1ea2da432329b42230',
  }),
  Object.freeze({
    name: 'min_direction_setup',
    start: 0x0054_1750,
    endExclusive: 0x0054_1855,
    sha256:
      'b9bc5ce81334fc75811cc69b95581e113dcdcdc5c4efcac84edc0a83583ca3bf',
  }),
  Object.freeze({
    name: 'min_direction_setter',
    start: 0x0054_1860,
    endExclusive: 0x0054_1870,
    sha256:
      '367234e8bac9d455b59f262509cd20e35343030b32387ff264f616cac0144fe1',
  }),
  Object.freeze({
    name: 'heading_direction_dispatch',
    start: 0x0047_bacb,
    endExclusive: 0x0047_bb59,
    sha256:
      '1ea9879a5b99f8d5957bf9a4f20eeadbe75393cab683cc6ad130837278064d1e',
  }),
  Object.freeze({
    name: 'region_refresh_main',
    start: 0x0047_bca1,
    endExclusive: 0x0047_bdcf,
    sha256:
      '13aabc1fee188c4a31e11c59ae99965cd120fb5a48811c86923a94ccdbd56569',
  }),
  Object.freeze({
    name: 'region_title_animation',
    start: 0x0055_5fc0,
    endExclusive: 0x0055_627d,
    sha256:
      'fcfff8a4dbe9781c130bf27e8957b705e147f912789026961cfb177f25ea715c',
  }),
  Object.freeze({
    name: 'title_text_helper',
    start: 0x004f_3490,
    endExclusive: 0x004f_35bb,
    sha256:
      '795198c8041bbf25ee74c26cbf1db4a2e16570e12c05c30bf333e4bfccd0208e',
  }),
  Object.freeze({
    name: 'message_announce',
    start: 0x0050_23b0,
    endExclusive: 0x0050_2585,
    sha256:
      '63cd1b4d5560895ddce1eb6040c4eec77fd7c62f2fc14539da1404d54d79cd11',
  }),
  Object.freeze({
    name: 'location_load',
    start: 0x0058_72e0,
    endExclusive: 0x0058_7634,
    sha256:
      '745277c3c538be2fd7ffc7a308f7b554fc4827eecc936811d7c5354a68b26519',
  }),
  Object.freeze({
    name: 'location_name_bind',
    start: 0x0058_7270,
    endExclusive: 0x0058_72d4,
    sha256:
      '9f96af707cb1b0264e5271810f77bd994a0467a72b37a73a050c01d01aae28f2',
  }),
  Object.freeze({
    name: 'location_name_reuse',
    start: 0x0058_71b0,
    endExclusive: 0x0058_726a,
    sha256:
      '74f5706f092f3a7af7aec088a445c190942ea42976d32a2a36fa884e6e72774c',
  }),
  Object.freeze({
    name: 'location_find_id',
    start: 0x0058_7790,
    endExclusive: 0x0058_77c5,
    sha256:
      '295b8c59e1a110dd488708e70c41a500e0621e57755719abb3554a5f845f75fb',
  }),
  Object.freeze({
    name: 'location_refresh',
    start: 0x0058_7b70,
    endExclusive: 0x0058_7dcf,
    sha256:
      '84525c3f57fee708a3e40edc9c6e57d84a537491f81cd8cd9dac6925b3b9adb4',
  }),
  Object.freeze({
    name: 'minimap_setup',
    start: 0x0051_a630,
    endExclusive: 0x0051_a944,
    sha256:
      'e1f3c3f426c560a855cde71d352e53c953c964b1e532090ec47f5cd7cafd9c2b',
  }),
  Object.freeze({
    name: 'minimap_ext_writer',
    start: 0x0051_ab20,
    endExclusive: 0x0051_ab68,
    sha256:
      '667667ca0a7293d5f30332c26801db754a31881f8226d6c48da1d0660524dfb0',
  }),
  Object.freeze({
    name: 'map_world_switch',
    start: 0x0051_aa40,
    endExclusive: 0x0051_ab12,
    sha256:
      '6df2005be1c39786a1479d08ade88ac330dc852a558f3ca6f9f0c1dc176962d8',
  }),
  Object.freeze({
    name: 'tier_lookup',
    start: 0x004f_c550,
    endExclusive: 0x004f_c5b8,
    sha256:
      'd2c129f639ab047cb980159316d0688f82a06b8945636af2d440104052e330a0',
  }),
  Object.freeze({
    name: 'tier_row_writer',
    start: 0x0051_ab70,
    endExclusive: 0x0051_ab8b,
    sha256:
      'd6fd66866b87caa216239b1129663e726ea54cf7309f4f226e83ec7c7732c6c3',
  }),
  Object.freeze({
    name: 'tier_flags_writer',
    start: 0x0051_ab90,
    endExclusive: 0x0051_abba,
    sha256:
      'ea88b4f4326a2d4a2b0c5ca43087c5c9a0351aea1965941e4042db5192d80610',
  }),
  Object.freeze({
    name: 'map_setup',
    start: 0x0051_74c0,
    endExclusive: 0x0051_7602,
    sha256:
      '92e5185777f8ecc590e777a85fc910ecddeb015b5434775b037393142786ba16',
  }),
]);

export const RAW_ANCHORS = Object.freeze([
  ['quantizer.zeroExtend', 0x004e_db50, '83ec088b44240c89442400c744240400000000df6c2400'],
  ['quantizer.floorAndFtol', 0x004e_db6d, 'd80d742a6700dd1c24ff15ace3660083c408e8087e0a00'],
  ['quantizer.wrapTwentyFour', 0x004e_db84, '83f818750233c0'],
  ['frameOffset.multiplyTwenty', 0x004e_dbb0, '8b819c0000008d0480c1e002c20400'],
  ['headingDispatch.sentinelTest', 0x0047_bacb, 'd94118d81dd0fa7f00dfe0f6c440757e'],
  ['headingDispatch.angleMath', 0x0047_badb, 'd94118c644242c01d80ddce86600d835240d8c00e8989e11008bd8'],
  ['minDirectionSetup.constructImage', 0x0054_17d2, '6a0168405e80008bc8e80092f7ff'],
  ['minDirectionSetup.attachIdFour', 0x0054_17ee, '6a0450e89a1ef8ff'],
  ['minDirectionSetup.clearFrameAndStore', 0x0054_183b, '8b4e048b016a00ff50648b4e045f894e50'],
  ['minDirectionSetter.body', 0x0054_1860, '8b4424048b495050e8e3c2faffc20400'],
  ['map.width512Gate', 0x004d_742c, '817e1800020000'],
  ['map.counterLoad', 0x004d_7435, '8b0d246b8300'],
  ['map.increment', 0x004d_7445, '41'],
  ['map.counterStore', 0x004d_7446, '890d246b8300'],
  ['map.counterReset', 0x004d_747b, '892d246b8300'],
  ['main.cropDivisorLoad', 0x004d_7d98, 'd90584ec6600'],
  ['main.cropScaleDivide', 0x004d_7da4, 'd8b6f4000000'],
  ['main.cropBorderScale', 0x004d_7dda, 'd986f4000000'],
  ['main.markerSubtractX', 0x004d_7f77, '2bfa'],
  ['extended.radialCompare', 0x004d_7fd8, 'dfe0f6c401'],
  ['extended.type2BuiltinLimit9', 0x004d_8104, '83fa09'],
  ['extended.builtinRenderedLimit9', 0x004d_8386, '83f809'],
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
  ['titleAnimation.firstScheduleCall', 0x0055_6041, 'e80a41faff'],
  ['titleAnimation.lastScheduleCall', 0x0055_6272, 'e8d93efaff'],
  ['location.storeRadius', 0x0058_746e, '894508'],
  ['location.storeIdWord', 0x0058_7474, '66894df0'],
  ['location.recordStride', 0x0058_7478, '83c51c'],
  ['location.acpCompare1252', 0x0058_7bda, '3de4040000'],
  ['location.radiusStrictTest', 0x0058_7c5e, 'dfe0f6c441'],
  ['useMinimapExt.writeKey', 0x0041_0533, '8d91d0b1b500'],
  ['useMinimapExt.writerCall', 0x0041_0544, 'e8d7a51000'],
  ['writer.storeBase', 0x0051_ab4f, '8988f8000000'],
  ['writer.storeIndex', 0x0051_ab59, '8990fc000000'],
  ['writer.storeCount', 0x0051_ab5f, '898800010000'],
  ['tierRow.lookupCall', 0x0051_ab75, 'e826c9fcff'],
  ['tierRow.storeField', 0x0051_ab82, '898808010000'],
]);

export const CALL_ANCHORS = Object.freeze([
  ['regionRefresh.zoneBit0', 0x0047_bcdb, 0x0058_6360, 'e880a61000'],
  ['regionRefresh.locationResolver', 0x0047_bd04, 0x0058_7b70, 'e867be1000'],
  ['regionRefresh.titleAnimation', 0x0047_bd2e, 0x0055_5fc0, 'e88da20d00'],
  ['regionRefresh.messageAnnounce', 0x0047_bd3e, 0x0050_23b0, 'e86d660800'],
  ['regionRefresh.whitelistName', 0x0047_bda5, 0x0058_7020, 'e876b21000'],
  ['titleAnimation.titleHelper', 0x0055_5feb, 0x004f_3490, 'e8a0d4f9ff'],
  ['titleAnimation.firstSchedule', 0x0055_6041, 0x004f_a150, 'e80a41faff'],
  ['titleAnimation.lastSchedule', 0x0055_6272, 0x004f_a150, 'e8d93efaff'],
  ['heading.siblingSetterA', 0x0047_bb0c, 0x0054_9930, 'e81fde0c00'],
  ['heading.siblingSetterB', 0x0047_bb2d, 0x0054_9930, 'e8fedd0c00'],
  ['heading.ftolThunk', 0x0047_baef, 0x0059_598c, 'e8989e1100'],
  ['minDirection.setter', 0x0047_bb4c, 0x0054_1860, 'e80f5d0c00'],
  ['minDirection.quantizer', 0x0054_1868, 0x004e_db50, 'e8e3c2faff'],
  ['minDirection.constructImage', 0x0054_17db, 0x004b_a9e0, 'e80092f7ff'],
  ['minDirection.attachImage', 0x0054_17f1, 0x004c_3690, 'e89a1ef8ff'],
  ['useMinimapExt.writer', 0x0041_0544, 0x0051_ab20, 'e8d7a51000'],
  ['minimapSetup.nuCtrMap', 0x0051_a787, 0x004d_71b0, 'e824cafbff'],
  ['minimapSetup.attachId1', 0x0051_a796, 0x004e_7410, 'e875ccfcff'],
  ['writer.lookupId1', 0x0051_ab25, 0x004e_74a0, 'e876c9fcff'],
  ['tierRowWriter.lookupId1', 0x0051_ab75, 0x004e_74a0, 'e826c9fcff'],
  ['tierFlagsWriter.lookupId1', 0x0051_ab95, 0x004e_74a0, 'e806c9fcff'],
  ['input.worldSwitch', 0x0051_a9cd, 0x0051_aa40, 'e86e000000'],
  ['worldSwitch.cue', 0x0051_aac9, 0x004f_a150, 'e882f6fdff'],
  ['map.throttle', 0x004d_745a, 0x004d_84b0, 'e851100000'],
  ['map.type45MarkerDraw', 0x004d_8036, 0x004b_b350, 'e81533feff'],
  ['map.type12MarkerDraw', 0x004d_8219, 0x004b_b350, 'e83231feff'],
  ['map.builtinMarkerDraw', 0x004d_8375, 0x004b_b350, 'e8d62ffeff'],
  ['map.type12TierLookup', 0x004d_8123, 0x004f_c550, 'e828440200'],
  ['throttle.callbackWriter', 0x004d_8d13, 0x004e_ecd0, 'e8b85f0100'],
]);

export const STRING_ANCHORS = Object.freeze([
  ['extended.debugFormat', 0x0080_1f30, '%i,%i,%i,%i '],
  ['region.fr.path', 0x0080_1f40, 'uidata\\map-fr.png'],
  ['region.esBranch.requestedEpPath', 0x0080_1f54, 'uidata\\map-ep.png'],
  ['region.el.path', 0x0080_1f68, 'uidata\\map-el.png'],
  ['region.epBranch.requestedEsPath', 0x0080_1f7c, 'uidata\\map-es.png'],
  ['region.ge.path', 0x0080_1f90, 'uidata\\map-ge.png'],
  ['config.useMinimapExt', 0x0080_467c, 'UseMinimapExt'],
  ['direction.imagePath', 0x0080_5e40, 'uidata\\Direction.png'],
  ['minDirection.name', 0x0080_5e30, 'MinDirection'],
  ['location.pathLocale', 0x0080_8f80, 'lang/%d/location.txt'],
  ['location.parseFormat', 0x0080_8f98, '%d %d %d %d %d'],
  ['location.pathDirect', 0x0080_8fa8, '/lang/%d/location.txt'],
  ['message.colorDebugFormat', 0x007f_ff04, 'index %i, r(%i) g(%i) b(%i)'],
]);

export function analyzeClientBinary(clientBuffer) {
  const pe = parsePe32(clientBuffer);
  const readAt = (address, size) => {
    const offset = pe.virtualAddressToFileOffset(address);
    requireCondition(
      offset + size <= clientBuffer.length,
      E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${hex32(address)} read outside binary`,
    );
    return clientBuffer.subarray(offset, offset + size);
  };
  const codeRegions = CODE_REGIONS.map((region) => {
    const size = region.endExclusive - region.start;
    const bytes = readAt(region.start, size);
    const digest = sha256(bytes);
    requireCondition(
      digest === region.sha256,
      E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${region.name} digest mismatch`,
    );
    return {
      name: region.name,
      start: `0x${region.start.toString(16).padStart(8, '0')}`,
      endExclusive: `0x${region.endExclusive.toString(16).padStart(8, '0')}`,
      bytes: size,
      sha256: digest,
      first16Hex: bytes.subarray(0, 16).toString('hex'),
      last16Hex: bytes.subarray(Math.max(0, size - 16)).toString('hex'),
    };
  });
  const rawAnchors = RAW_ANCHORS.map(([id, address, expectedHex]) => {
    const bytes = readAt(address, expectedHex.length / 2);
    requireCondition(
      bytes.toString('hex') === expectedHex,
      E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${id} raw anchor mismatch`,
    );
    return {
      id,
      address: `0x${address.toString(16).padStart(8, '0')}`,
      bytesHex: expectedHex,
    };
  });
  const callAnchors = CALL_ANCHORS.map(([
    id,
    callsite,
    expectedTarget,
    expectedHex,
  ]) => {
    const bytes = readAt(callsite, 5);
    const relative = bytes.readInt32LE(1);
    const target = callsite + 5 + relative;
    requireCondition(
      bytes.toString('hex') === expectedHex && target === expectedTarget,
      E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${id} call anchor mismatch`,
    );
    return {
      id,
      callsite: `0x${callsite.toString(16).padStart(8, '0')}`,
      bytesHex: expectedHex,
      target: `0x${target.toString(16).padStart(8, '0')}`,
    };
  });
  const stringAnchors = STRING_ANCHORS.map(([id, address, expected]) => {
    const expectedBytes = Buffer.from(expected, 'latin1');
    const bytes = readAt(address, expectedBytes.length);
    requireCondition(
      bytes.equals(expectedBytes),
      E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      `${id} string mismatch`,
    );
    return {
      id,
      address: `0x${address.toString(16).padStart(8, '0')}`,
      text: expected,
      bytes: expectedBytes.length,
    };
  });
  const colorTableAddress = 0x0080_24e8;
  const colorTable = readAt(colorTableAddress, 64 * 4);
  requireCondition(
    sha256(colorTable) ===
      '69dd3438091039a02bfceef23f91a695eb4f437c04381c1741187b93eb46176c',
    E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'color table digest mismatch',
  );
  const color4Raw = colorTable.readUInt32LE(4 * 4);
  requireCondition(
    hexDword(color4Raw) === '0xff8cfa3b',
    E207_ERROR_CODES.BINARY_STRUCTURE_INVALID,
    'color index 4 mismatch',
  );
  const tierTableAddress = 0x0080_2b60;
  const tierTableBytes = readAt(tierTableAddress, 8 * 16);
  const tierRows = Array.from({ length: 8 }, (_, row) => (
    Array.from({ length: 4 }, (__, column) => (
      tierTableBytes.readUInt32LE(row * 16 + column * 4)
    ))
  ));
  return {
    pe: {
      format: pe.format,
      peOffset: `0x${pe.peOffset.toString(16).padStart(8, '0')}`,
      machine: pe.machine,
      machineValue: pe.machineValue,
      optionalHeaderSize: pe.optionalHeaderSize,
      magic: pe.magic,
      imageBase: `0x${pe.imageBase.toString(16).padStart(8, '0')}`,
      sizeOfImage: pe.sizeOfImage,
      dataDirectoryCount: pe.dataDirectoryCount,
      sectionCount: pe.sectionCount,
      sections: pe.sections,
    },
    codeRegions,
    rawAnchors,
    callAnchors,
    stringAnchors,
    colorTable: {
      address: hex32(colorTableAddress),
      bytes: colorTable.length,
      sha256: sha256(colorTable),
      index4RawDword: hexDword(color4Raw),
      index4DebugRgb: [140, 59, 250],
    },
    tierTable: {
      address: hex32(tierTableAddress),
      bytes: tierTableBytes.length,
      sha256: sha256(tierTableBytes),
      rows: tierRows,
    },
    readAt,
  };
}

const PE_TYPE_BITS = new Map([[0, 0], [1, 2], [2, 6], [3, 4]]);

export function parseLocationText(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer);
  const lines = decoded.split(/\r?\n/u);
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
    const columns = lines[lineIndex + 2]
      ?.trim()
      .split(/\s+/u)
      .map(Number) ?? [];
    requireCondition(
      columns.length === 5
        && columns.every((value) => Number.isInteger(value)),
      E207_ERROR_CODES.TABLE_INVALID,
      `location parse failure at line ${lineIndex + 1}`,
    );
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
  return {
    decoded,
    lines,
    records,
    terminatorLine: lineIndex + 1,
  };
}

export function parseZonesText(buffer) {
  const decoded = new TextDecoder('gbk').decode(buffer).replace(/^\uFEFF/u, '');
  const lines = decoded.split(/\r?\n/u);
  const records = [];
  for (let lineIndex = 0; lineIndex < lines.length;) {
    if (!lines[lineIndex].trim()) {
      lineIndex += 1;
      continue;
    }
    const idLine = lines[lineIndex];
    requireCondition(
      idLine.startsWith('#'),
      E207_ERROR_CODES.TABLE_INVALID,
      `zones.txt line ${lineIndex + 1} missing #ZoneID`,
    );
    const zoneId = Number(idLine.slice(1));
    const name = lines[lineIndex + 1] ?? '';
    const flagLine = lines[lineIndex + 2] ?? '';
    const typeLine = lines[lineIndex + 3] ?? '';
    const originLine = lines[lineIndex + 4] ?? '';
    const sizeLine = lines[lineIndex + 5] ?? '';
    const [originX, originY] = originLine.trim().split(/\s+/u).map(Number);
    const [width, height] = sizeLine.trim().split(/\s+/u).map(Number);
    const type = Number.parseInt(typeLine[0] ?? '', 10);
    requireCondition(
      Number.isInteger(zoneId)
        && [originX, originY, width, height].every(Number.isInteger)
        && PE_TYPE_BITS.has(type),
      E207_ERROR_CODES.TABLE_INVALID,
      `zones.txt parse failure at line ${lineIndex + 1}`,
    );
    const flags = (flagLine[0] === '1' ? 1 : 0)
      | (flagLine[2] === '1' ? 8 : 0);
    records.push({
      index: records.length,
      zoneId,
      name,
      nameRef: `zone:${zoneId}`,
      flagLine,
      typeLine,
      type,
      runtimeFlags: flags | PE_TYPE_BITS.get(type),
      xMin: originX,
      yMin: originY,
      width,
      height,
    });
    lineIndex += 6;
  }
  return { decoded, lines, records };
}

export function parseIniValue(buffer, section, key) {
  const lines = buffer.toString('latin1').split(/\r?\n/u);
  let currentSection = null;
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const trimmed = lines[lineIndex].trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1);
      continue;
    }
    if (currentSection?.toLowerCase() !== section.toLowerCase()) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;
    if (
      trimmed.slice(0, separator).trim().toLowerCase()
      === key.toLowerCase()
    ) {
      return {
        sourceLine: lineIndex + 1,
        rawLine: trimmed,
        key: trimmed.slice(0, separator).trim(),
        value: trimmed.slice(separator + 1).trim(),
      };
    }
  }
  return null;
}

export function parseMsgDat(buffer) {
  const header = {
    capacity: buffer.readUInt32LE(0),
    reserved: buffer.readUInt32LE(4),
  };
  const strideBytes = 264;
  const offset26 = 8 + 26 * strideBytes;
  const record26 = buffer.subarray(offset26, offset26 + strideBytes);
  const templateBytes = record26.subarray(12);
  const nul = templateBytes.indexOf(0);
  const end = nul === -1 ? templateBytes.length : nul;
  const templateRaw = templateBytes.subarray(0, end);
  const trailerStart = 8 + header.capacity * strideBytes;
  const trailer = buffer.subarray(trailerStart);
  return {
    header,
    strideBytes,
    physicalCapacityBytes: trailerStart,
    trailingBytes: trailer.length,
    trailerAllZero: trailer.every((byte) => byte === 0),
    record26: {
      offset: offset26,
      sequence: record26.readUInt32LE(0),
      normalColorIndex: record26.readUInt32LE(4),
      alternateColorIndex: record26.readUInt32LE(8),
      templateRawHex: templateRaw.toString('hex'),
      template: new TextDecoder('gbk').decode(templateRaw),
      recordSha256: sha256(record26),
    },
  };
}

export function parseMsgDef(buffer) {
  const decoded = new TextDecoder('gbk')
    .decode(buffer)
    .replace(/^\uFEFF/u, '');
  const lines = decoded.split(/\r?\n/u);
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
      primaryColorName: fields[0],
      alternateColorName: fields[1],
      template: fields.slice(2).join(','),
    });
  }
  return { lineCount: lines.length, records, commentCount };
}

export const PARENT_ZONE_ID = 299;
export const CHILD_ZONE_IDS = Object.freeze([200, 201, 202, 203, 204]);
export const PARENT_SERVER_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});
export const PARENT_MAP_BOUNDS = Object.freeze({
  minX: -800,
  minY: 200,
  maxX: 3200,
  maxY: 2600,
  width: 4000,
  height: 2400,
});
export const SPAWN_SERVER_POINT = Object.freeze({
  x: 14611.5,
  y: 9133.4,
});
export const SPAWN_MAP_POINT = Object.freeze({
  x: 2922.3,
  y: 1826.68,
});
export const SPAWN_CLIENT_WORLD_POINT = Object.freeze({
  x: 292230,
  y: 182668,
});

export function zoneCoordinate(rawClientWorldCoordinate) {
  return Math.floor((rawClientWorldCoordinate + 10_000_000) * 0.0001);
}

export const MAIN_MAP_RULES = Object.freeze([
  Object.freeze({
    id: 'ge',
    kind: 'image',
    x: Object.freeze({ min: -2000, max: 0 }),
    y: Object.freeze({ min: 6000, max: 9500 }),
    excludedZoneIds: Object.freeze([120, 121, 131]),
    requestedPath: 'uidata\\map-ge.png',
    selectedEntry: '/map-ge.png',
    target: Object.freeze([2000, 9500]),
  }),
  Object.freeze({
    id: 'noImageBand',
    kind: 'no-image',
    x: Object.freeze({ min: -2000, max: 0 }),
    y: Object.freeze({ min: 9500, max: 100000 }),
    excludedZoneIds: Object.freeze([]),
    requestedPath: null,
    selectedEntry: null,
    target: Object.freeze([2000, 10000]),
  }),
  Object.freeze({
    id: 'ep',
    kind: 'image',
    x: Object.freeze({ min: -800, max: 3200 }),
    y: Object.freeze({ min: 200, max: 2600 }),
    excludedZoneIds: Object.freeze([122, 221, 222, 322]),
    requestedPath: 'uidata\\map-es.png',
    selectedEntry: '/map-es.png',
    target: Object.freeze([800, 2600]),
  }),
  Object.freeze({
    id: 'el',
    kind: 'image',
    x: Object.freeze({ min: 5000, max: 9000 }),
    y: Object.freeze({ min: 4000, max: 6000 }),
    excludedZoneIds: Object.freeze([321, 322]),
    requestedPath: 'uidata\\map-el.png',
    selectedEntry: '/map-el.png',
    target: Object.freeze([-5000, 6000]),
  }),
  Object.freeze({
    id: 'es',
    kind: 'image',
    x: Object.freeze({ min: -4000, max: -2000 }),
    y: Object.freeze({ min: -400, max: 1600 }),
    excludedZoneIds: Object.freeze([420]),
    requestedPath: 'uidata\\map-ep.png',
    selectedEntry: '/map-ep.png',
    target: Object.freeze([4000, 1600]),
  }),
  Object.freeze({
    id: 'fr',
    kind: 'image',
    x: Object.freeze({ min: 0, max: 5000 }),
    y: Object.freeze({ min: 2600, max: 7000 }),
    excludedZoneIds: Object.freeze([]),
    requestedPath: 'uidata\\map-fr.png',
    selectedEntry: '/map-fr.png',
    target: Object.freeze([0, 7000]),
  }),
]);

export function classifyMapRoute({
  mapX,
  mapY,
  zoneId,
  rules = MAIN_MAP_RULES,
}) {
  for (const rule of rules) {
    const inBand = mapX > rule.x.min
      && mapX < rule.x.max
      && mapY > rule.y.min
      && mapY < rule.y.max;
    if (!inBand) continue;
    if (rule.excludedZoneIds.includes(zoneId)) {
      return {
        routeId: null,
        matchedBoundsRuleId: rule.id,
        excludedByRule: rule.id,
        selectedEntry: null,
        requestedPath: null,
        target: null,
      };
    }
    return {
      routeId: rule.id,
      matchedBoundsRuleId: rule.id,
      excludedByRule: null,
      selectedEntry: rule.selectedEntry,
      requestedPath: rule.requestedPath,
      target: rule.target ? [...rule.target] : null,
    };
  }
  return {
    routeId: null,
    matchedBoundsRuleId: null,
    excludedByRule: null,
    selectedEntry: null,
    requestedPath: null,
    target: null,
  };
}

export function lookupZoneFallback({
  rawClientWorldX,
  rawClientWorldY,
  currentZoneId,
  zones,
}) {
  const current = zones.find((zone) => zone.zoneId === currentZoneId);
  const zoneX = zoneCoordinate(rawClientWorldX);
  const zoneY = zoneCoordinate(rawClientWorldY);
  const base = {
    zoneX,
    zoneY,
    currentZoneId,
    currentName: current?.name ?? null,
    foundCurrent: Boolean(current),
  };
  if (!current) {
    return {
      ...base,
      scanned: false,
      matchedZoneId: null,
      matchedRecordIndex: null,
      name: null,
      nameRef: null,
    };
  }
  if ((current.runtimeFlags & 2) === 0) {
    return {
      ...base,
      scanned: false,
      matchedZoneId: current.zoneId,
      matchedRecordIndex: current.index,
      name: current.name,
      nameRef: current.nameRef,
    };
  }
  for (const candidate of zones) {
    if ((candidate.runtimeFlags & 2) === 0) continue;
    const inside = zoneX >= candidate.xMin
      && zoneX < candidate.xMin + candidate.width
      && zoneY >= candidate.yMin
      && zoneY < candidate.yMin + candidate.height;
    if (!inside) continue;
    return {
      ...base,
      scanned: true,
      matchedZoneId: candidate.zoneId,
      matchedRecordIndex: candidate.index,
      name: candidate.name,
      nameRef: candidate.nameRef,
    };
  }
  return {
    ...base,
    scanned: true,
    matchedZoneId: null,
    matchedRecordIndex: null,
    name: current.name,
    nameRef: current.nameRef,
  };
}

export function createLocationResolver({
  records,
  zones,
  acp = 936,
}) {
  let cacheRef = null;
  let radiusFlag = false;
  let outputRef = null;
  const nameFor = (ref) => {
    if (ref === null) return null;
    if (ref.startsWith('loc:')) {
      const [, indexText, locale] = ref.split(':');
      const record = records[Number(indexText)];
      return locale === 'en' ? record.en : record.cn;
    }
    const zone = zones.find((candidate) => candidate.nameRef === ref);
    return zone?.name ?? null;
  };
  const snapshot = (extra) => ({
    ...extra,
    cacheRef,
    outputRef,
    outputText: nameFor(outputRef),
    radiusFlag,
  });
  function resolve({ rawClientWorldX, rawClientWorldY, currentZoneId }) {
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
      nearest.x * 100 - rawClientWorldX,
      nearest.y * 100 - rawClientWorldY,
    );
    for (const candidate of records) {
      const distance = Math.hypot(
        candidate.x * 100 - rawClientWorldX,
        candidate.y * 100 - rawClientWorldY,
      );
      if (distance < nearestDistance) {
        nearest = candidate;
        nearestDistance = distance;
      }
    }
    const candidateRef = acp === 1252 ? nearest.enRef : nearest.cnRef;
    const insideRadius = nearestDistance < nearest.radius * 100;
    if (!insideRadius) radiusFlag = false;
    if (insideRadius) {
      if (candidateRef !== cacheRef) {
        cacheRef = candidateRef;
        radiusFlag = true;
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
      if (radiusFlag) {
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
    const fallback = lookupZoneFallback({
      rawClientWorldX,
      rawClientWorldY,
      currentZoneId,
      zones,
    });
    if (fallback.nameRef !== null && fallback.nameRef !== cacheRef) {
      cacheRef = fallback.nameRef;
      outputRef = fallback.nameRef;
      return snapshot({
        changed: true,
        source: insideRadius
          ? 'radius-same-pointer-flag-clear-zone'
          : 'zone-fallback',
        nearestIndex: nearest.index,
        nearestRef: candidateRef,
        nearestDistance,
        insideRadius,
        fallback,
      });
    }
    return snapshot({
      changed: false,
      source: insideRadius
        ? 'radius-same-pointer-flag-clear-zone-cached'
        : 'zone-fallback-cached',
      nearestIndex: nearest.index,
      nearestRef: candidateRef,
      nearestDistance,
      insideRadius,
      fallback,
    });
  }
  return { resolve, snapshot: () => snapshot({}) };
}

export function projectWorldPoint({
  targetX,
  targetY,
  scale,
  worldX,
  worldY,
}) {
  const divisor = 4 / scale;
  const truncatedWorldX = trunc(f32(worldX));
  const truncatedWorldY = trunc(f32(worldY));
  const normX = targetX + truncatedWorldX;
  const normY = targetY - truncatedWorldY;
  return {
    divisor,
    truncatedWorldX,
    truncatedWorldY,
    normX,
    normY,
    projX: trunc(normX / divisor),
    projY: trunc(normY / divisor),
  };
}

export function projectMainMap({
  targetX,
  targetY,
  scale,
  worldX,
  worldY,
  halfW,
  halfH,
  rectX = 0,
  rectY = 0,
  markerMapX = 0,
  markerMapY = 0,
}) {
  const camera = projectWorldPoint({
    targetX,
    targetY,
    scale,
    worldX,
    worldY,
  });
  const offsetX = camera.projX - halfW;
  const offsetY = camera.projY - halfH;
  const border = 125 * scale;
  const marker = projectWorldPoint({
    targetX,
    targetY,
    scale,
    worldX: markerMapX,
    worldY: markerMapY,
  });
  return {
    ...camera,
    offsetX,
    offsetY,
    border,
    cropSource: [
      trunc(rectX + offsetX + border),
      trunc(rectY + offsetY + border),
    ],
    markerProjection: [marker.projX, marker.projY],
    markerRelative: [
      marker.projX - offsetX,
      marker.projY - offsetY,
    ],
  };
}

export const DIRECTION_FRAME_COUNT = 24;
export const DIRECTION_FRAME_SIZE = 20;
export const DIRECTION_QUANTIZER_SCALE_F32 = f32(1 / 15);
export const PI_F32 = f32(Math.PI);

export function quantizeDirectionFrame(rawAngle) {
  const unsignedAngle = Number(rawAngle) >>> 0;
  const frame = Math.floor(unsignedAngle * DIRECTION_QUANTIZER_SCALE_F32);
  return frame === 24 ? 0 : frame;
}

export function simulateHeadingDispatch(heading, hudPresent = true) {
  const normalizedHeading = f32(heading);
  if (Number.isNaN(normalizedHeading) || normalizedHeading === 100) {
    return {
      input: Number.isNaN(normalizedHeading)
        ? 'NaN'
        : normalizedHeading,
      sentinelSkipped: true,
      angleCode: null,
      frame: null,
      atlasOffset: null,
      calls: [],
    };
  }
  const angleCode = trunc((normalizedHeading * 180) / PI_F32);
  const calls = hudPresent
    ? [
      { target: '0x00549930', receiver: 'hud+0x198' },
      { target: '0x00549930', receiver: 'hud+0x19c' },
      { target: '0x00541860', receiver: 'hud+0x1a0' },
    ]
    : [];
  const frame = hudPresent ? quantizeDirectionFrame(angleCode) : null;
  return {
    input: normalizedHeading,
    sentinelSkipped: false,
    angleCode,
    frame,
    atlasOffset: frame === null ? null : frame * DIRECTION_FRAME_SIZE,
    calls,
  };
}

export function lookupTier(rows, row, value) {
  const thresholds = rows[row];
  requireCondition(
    Boolean(thresholds),
    E207_ERROR_CODES.MODEL_INVARIANT,
    `tier row out of range: ${row}`,
  );
  const input = value >>> 0;
  if (input > thresholds[3]) return 4;
  if (input > thresholds[2]) return 3;
  if (input > thresholds[1]) return 2;
  if (input > thresholds[0]) return 1;
  return 0;
}

function scaledExtendedCoordinate(value) {
  const floatScaled = f32(f32(value) * f32(0.01));
  return {
    floatScaled,
    integerScaled: trunc(floatScaled),
  };
}

export function simulateExtendedMarkers({
  geometry,
  builtinMapX,
  builtinMapY,
  records,
  flags,
  tierRow,
  tierRows,
  debugByte = 0,
}) {
  requireCondition(
    builtinMapX.length === 9 && builtinMapY.length === 9,
    E207_ERROR_CODES.MODEL_INVARIANT,
    'builtin marker arrays must have 9 rendered slots',
  );
  const counts = { type1: 0, type2: 0, type4: 0, type5: 0 };
  for (const record of records) {
    if (record.type === 1) counts.type1 += 1;
    if (record.type === 2) counts.type2 += 1;
    if (record.type === 4) counts.type4 += 1;
    if (record.type === 5) counts.type5 += 1;
  }
  const radialPass = (relative) => (
    Math.hypot(
      geometry.halfW - relative[0],
      geometry.halfH - relative[1],
    ) <= geometry.halfW - 5
  );
  const clipPass = (topLeft) => (
    topLeft[0] >= geometry.rectX
    && topLeft[1] >= geometry.rectY
    && topLeft[0] <= geometry.rectX + geometry.rectWidth
    && topLeft[1] <= geometry.rectY + geometry.rectHeight
  );
  const projectRecord = (record) => {
    const scaledX = scaledExtendedCoordinate(record.x);
    const scaledY = scaledExtendedCoordinate(record.y);
    const projected = projectMainMap({
      ...geometry,
      markerMapX: scaledX.integerScaled,
      markerMapY: scaledY.integerScaled,
    });
    return {
      scaledX,
      scaledY,
      projection: projected.markerProjection,
      relative: projected.markerRelative,
    };
  };
  const draws = [];
  const rejections = [];
  const tierLookupCalls = [];
  if ((flags & 2) !== 0) {
    for (const record of records) {
      if (record.type !== 4 && record.type !== 5) continue;
      const marker = projectRecord(record);
      const topLeft = [
        geometry.rectX - 2 + marker.relative[0],
        geometry.rectY - 2 + marker.relative[1],
      ];
      const radial = radialPass(marker.relative);
      const clipped = clipPass(topLeft);
      if (!radial || !clipped) {
        rejections.push({
          recordId: record.id,
          reason: !radial ? 'radial-gate' : 'clip-rectangle',
        });
        continue;
      }
      draws.push({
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
  if ((flags & 1) !== 0) {
    for (const record of records) {
      if (record.type !== 1 && record.type !== 2) continue;
      const marker = projectRecord(record);
      if (
        record.type === 2
        && builtinMapX.some((candidateX, index) => (
          f32(candidateX) === marker.scaledX.floatScaled
          && f32(builtinMapY[index]) === marker.scaledY.floatScaled
        ))
      ) {
        rejections.push({
          recordId: record.id,
          reason: 'type2-builtin-dedup',
        });
        continue;
      }
      const tier = lookupTier(tierRows, tierRow, record.tierByte);
      tierLookupCalls.push({
        recordId: record.id,
        row: tierRow,
        value: record.tierByte,
        tier,
      });
      const topLeft = [
        geometry.rectX - 2 + marker.relative[0],
        geometry.rectY - 2 + marker.relative[1],
      ];
      const radial = radialPass(marker.relative);
      const clipped = clipPass(topLeft);
      if (!radial || !clipped) {
        rejections.push({
          recordId: record.id,
          reason: !radial ? 'radial-gate' : 'clip-rectangle',
          tier,
        });
        continue;
      }
      draws.push({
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
  for (let index = 0; index < 9; index += 1) {
    const mapX = builtinMapX[index];
    const mapY = builtinMapY[index];
    if (mapX === 0 || mapY === 0) {
      rejections.push({
        slot: index,
        reason: 'zero-coordinate',
      });
      continue;
    }
    const projected = projectMainMap({
      ...geometry,
      markerMapX: mapX,
      markerMapY: mapY,
    });
    const topLeft = [
      geometry.rectX - 3 + projected.markerRelative[0],
      geometry.rectY - 3 + projected.markerRelative[1],
    ];
    const radial = radialPass(projected.markerRelative);
    const clipped = clipPass(topLeft);
    if (!radial || !clipped) {
      rejections.push({
        slot: index,
        reason: !radial ? 'radial-gate' : 'clip-rectangle',
      });
      continue;
    }
    draws.push({
      slot: index,
      color: index === 8 ? 0xe8 : 0xe1,
      sourceY: 0x65,
      size: 7,
      projection: projected.markerProjection,
      relative: projected.markerRelative,
      topLeft,
    });
  }
  return {
    counts,
    draws,
    rejections,
    tierLookupCalls,
    debug: (debugByte & 1) !== 0
      ? {
        rect: [
          geometry.rectX + 30,
          geometry.rectY + geometry.rectHeight - 40,
          250,
          20,
        ],
        counts,
        text: `${counts.type1},${counts.type2},${counts.type4},${counts.type5} `,
      }
      : null,
  };
}

export function simulateMainMapThrottle({ width, frames }) {
  let counter = 0;
  const decisions = [];
  for (let frame = 0; frame < frames; frame += 1) {
    if (width !== 512) {
      const oldCounter = counter;
      counter = 0;
      decisions.push({
        frame,
        called: false,
        oldCounter,
        newCounter: counter,
        widthGate: false,
      });
      continue;
    }
    const oldCounter = counter;
    const called = oldCounter % 10 === 0;
    counter += 1;
    decisions.push({
      frame,
      called,
      oldCounter,
      newCounter: counter,
      widthGate: true,
    });
  }
  return { decisions, finalCounter: counter };
}

export const WORLD_SWITCH_EARLY_ZONE_IDS = Object.freeze([
  100, 120, 121, 122, 221, 222, 321, 322,
]);

export function simulateWorldSwitch({ zoneId, resolvedWidth }) {
  if (WORLD_SWITCH_EARLY_ZONE_IDS.includes(zoneId)) {
    return {
      zoneId,
      earlyReturn: true,
      resetCalled: false,
      cueCalled: false,
      placementArgs: null,
    };
  }
  return {
    zoneId,
    earlyReturn: false,
    resetCalled: true,
    cueCalled: true,
    placementArgs: [resolvedWidth - 498, 14, 1],
  };
}

export const TITLE_ANIMATION_Y = Object.freeze([
  10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0,
]);
export const TITLE_ANIMATION_DELAYS = Object.freeze([
  100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800,
  4900, 5000,
]);
export const TITLE_ANIMATION_STEPS = Object.freeze(
  TITLE_ANIMATION_Y.map((y, index) => Object.freeze({
    step: index + 1,
    x: 0x80,
    y,
    thirdArgument: 0x49,
    delayArgument: TITLE_ANIMATION_DELAYS[index],
    fifthArgument: 0,
    sixthArgument: 0,
  })),
);

export const DIRECT_NAME_WHITELIST = Object.freeze([
  120, 121, 122, 221, 222, 321, 322,
]);

export const RELEVANT_LOCATION_IDS = Object.freeze([
  10201, 10202, 10203,
  1201, 1202, 1203, 1204, 1205, 1206, 1207, 1208, 1209,
]);

export const EXPECTED_CONTRACT_CONSTANTS = Object.freeze({
  parentPostRate: 6,
  childPostRate: 6,
  timeStep: 0.05,
  locationRadiusBoundaryInclusive: false,
  messageId: 26,
  titleStepCount: 14,
  directionFrameCount: 24,
  directionFrameDegrees: 15,
  directionAtlasWidth: 480,
  directionAtlasHeight: 20,
  builtinMarkerSlotCountRendered: 9,
  builtinMarkerSlotCountCleared: 10,
  tierRowCount: 8,
});

export const EXPECTED_ZONE_FALLBACK_DISTRIBUTION = Object.freeze({
  parentChunkCenters: 960,
  matchedByZone: Object.freeze({
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
  }),
  fallbackToCurrent299: 460,
});

export const EXPECTED_CHILD_BOUNDS = Object.freeze({
  200: Object.freeze({
    minX: -4000,
    minY: 5500,
    maxX: 1000,
    maxY: 10500,
    width: 5000,
    height: 5000,
  }),
  201: Object.freeze({
    minX: 11000,
    minY: 8000,
    maxX: 16000,
    maxY: 13000,
    width: 5000,
    height: 5000,
  }),
  202: Object.freeze({
    minX: 11000,
    minY: 3000,
    maxX: 16000,
    maxY: 8000,
    width: 5000,
    height: 5000,
  }),
  203: Object.freeze({
    minX: 6000,
    minY: 1000,
    maxX: 11000,
    maxY: 6000,
    width: 5000,
    height: 5000,
  }),
  204: Object.freeze({
    minX: 1000,
    minY: 3000,
    maxX: 6000,
    maxY: 8000,
    width: 5000,
    height: 5000,
  }),
});

export const EXPECTED_CHILD_LOCAL_RECTS = Object.freeze({
  200: Object.freeze({ x: 0, y: 4500, width: 5000, height: 5000 }),
  201: Object.freeze({ x: 15000, y: 7000, width: 5000, height: 5000 }),
  202: Object.freeze({ x: 15000, y: 2000, width: 5000, height: 5000 }),
  203: Object.freeze({ x: 10000, y: 0, width: 5000, height: 5000 }),
  204: Object.freeze({ x: 5000, y: 2000, width: 5000, height: 5000 }),
});

export const EXPECTED_ROUTE_SUMMARY = Object.freeze({
  routeId: 'ep',
  requestedPath: 'uidata\\map-es.png',
  selectedEntry: '/map-es.png',
  target: Object.freeze([800, 2600]),
  targetDimensions: Object.freeze([1250, 850]),
});

export const BUILD_MARKER_GEOMETRY = Object.freeze({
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
export const BUILD_MARKER_BUILTIN_X = Object.freeze([
  50, 0, 400, 400, 120, 120, 200, 300, 280,
]);
export const BUILD_MARKER_BUILTIN_Y = Object.freeze([
  100, 0, 804, 808, -40, 200, 100, 140, 240,
]);
export const BUILD_MARKER_RECORDS = Object.freeze([
  Object.freeze({ id: 't4-center', type: 4, x: 12000, y: -4000 }),
  Object.freeze({ id: 't5-center', type: 5, x: 20000, y: 8000 }),
  Object.freeze({ id: 't2-dedup', type: 2, x: 12000, y: -4000, tierByte: 6 }),
  Object.freeze({ id: 't2-normal', type: 2, x: 12000, y: -8000, tierByte: 12 }),
  Object.freeze({ id: 't1-normal', type: 1, x: -4000, y: 4000, tierByte: 6 }),
  Object.freeze({ id: 't4-radial-fail', type: 4, x: 40000, y: 80800 }),
  Object.freeze({ id: 't4-zero', type: 4, x: 0, y: 0 }),
]);

function assertionCollector() {
  const entries = [];
  const ids = new Set();
  function check(id, condition, detail = '') {
    requireCondition(
      !ids.has(id),
      E207_ERROR_CODES.MODEL_INVARIANT,
      `duplicate assertion id: ${id}`,
    );
    ids.add(id);
    entries.push({
      id,
      pass: Boolean(condition),
      detail: String(detail),
    });
    requireCondition(
      Boolean(condition),
      E207_ERROR_CODES.MODEL_INVARIANT,
      `${id}: ${detail}`,
    );
  }
  function equal(id, actual, expected, detail = null) {
    check(
      id,
      Object.is(actual, expected),
      detail ?? `${actual} == ${expected}`,
    );
  }
  function jsonEqual(id, actual, expected, detail = null) {
    const actualText = JSON.stringify(actual);
    const expectedText = JSON.stringify(expected);
    check(id, actualText === expectedText, detail ?? `${actualText} == ${expectedText}`);
  }
  return { entries, check, equal, jsonEqual };
}

export function buildArtifacts(rootDirectory = REPO_ROOT) {
  const checks = assertionCollector();
  const {
    check,
    equal,
    jsonEqual,
  } = checks;

  const pinned = verifyPinnedFiles(rootDirectory);
  equal('pins.count', REPO_INPUT_PINS.length, 13);
  for (const pin of REPO_INPUT_PINS) {
    check(
      `pin.${pin.id}`,
      pinned.artifacts[pin.id].sha256 === pin.sha256,
      pin.path,
    );
  }

  const clientAnalysis = analyzeClientBinary(pinned.buffers['client-binary']);
  equal('pe.peOffset', clientAnalysis.pe.peOffset, '0x00000148');
  equal('pe.machine', clientAnalysis.pe.machineValue, '0x014c');
  equal('pe.imageBase', clientAnalysis.pe.imageBase, '0x00400000');
  equal('pe.sectionCount', clientAnalysis.pe.sectionCount, 5);
  equal('codeRegions.count', clientAnalysis.codeRegions.length, 25);
  equal('rawAnchors.count', clientAnalysis.rawAnchors.length, 46);
  equal('callAnchors.count', clientAnalysis.callAnchors.length, 29);
  equal('stringAnchors.count', clientAnalysis.stringAnchors.length, 13);
  jsonEqual('tierRows.values', clientAnalysis.tierTable.rows, [
    [65858, 65872, 65873, 65874],
    [0, 1, 5, 11],
    [0, 2, 6, 12],
    [0, 3, 7, 13],
    [0, 4, 8, 14],
    [0, 5, 9, 15],
    [0, 6, 10, 16],
    [1, 7, 11, 17],
  ]);

  const uidataAnalysis = analyzeUidata(pinned.buffers['uidata-grs']);
  equal('uidata.entryCount', uidataAnalysis.index.entryCount, 108);
  equal('uidata.assetCount', Object.keys(uidataAnalysis.decoded).length, 8);
  const publicByEntryName = new Map([
    ['/map-ge.png', pinned.buffers['public-map-ge']],
    ['/map-ep.png', pinned.buffers['public-map-ep']],
    ['/map-el.png', pinned.buffers['public-map-el']],
    ['/map-es.png', pinned.buffers['public-map-es']],
    ['/map-fr.png', pinned.buffers['public-map-fr']],
  ]);
  for (const [entryName, publicBuffer] of publicByEntryName) {
    check(
      `uidata.publicEquality.${entryName}`,
      publicBuffer.equals(uidataAnalysis.publicBuffers[entryName]),
      `${sha256(publicBuffer)} == ${sha256(uidataAnalysis.publicBuffers[entryName])}`,
    );
  }

  const zonesParsed = parseZonesText(pinned.buffers['zones-text']);
  const locationParsed = parseLocationText(pinned.buffers['location-text']);
  const msgDatParsed = parseMsgDat(pinned.buffers['msg-dat']);
  const msgDefParsed = parseMsgDef(pinned.buffers['msgdef-text']);
  const useMinimapExtSetting = parseIniValue(
    pinned.buffers['config-ini'],
    'Interface',
    'UseMinimapExt',
  );
  const clientMap = JSON.parse(
    pinned.buffers['client-map-json'].toString('utf8'),
  );

  equal('zones.recordCount', zonesParsed.records.length, 49);
  equal(
    'zones.uniqueIds',
    new Set(zonesParsed.records.map((record) => record.zoneId)).size,
    49,
  );
  const zoneById = new Map(
    zonesParsed.records.map((record) => [record.zoneId, record]),
  );
  const parentZone = zoneById.get(PARENT_ZONE_ID);
  const child200Zone = zoneById.get(200);
  check('zones.299.present', Boolean(parentZone), '299');
  equal('zones.299.runtimeFlags', parentZone.runtimeFlags, 6);
  equal('zones.299.bit0', parentZone.runtimeFlags & 1, 0);
  equal('zones.299.name', parentZone.name, '辽野之国');
  jsonEqual('zones.299.rect', [
    parentZone.xMin,
    parentZone.yMin,
    parentZone.width,
    parentZone.height,
  ], [992, 1011, 10, 10]);
  jsonEqual('zones.200.rect', [
    child200Zone.xMin,
    child200Zone.yMin,
    child200Zone.width,
    child200Zone.height,
  ], [992, 1011, 10, 10]);
  check(
    'zones.200.precedes299',
    child200Zone.index < parentZone.index,
    `${child200Zone.index} < ${parentZone.index}`,
  );
  for (const childId of CHILD_ZONE_IDS) {
    const zone = zoneById.get(childId);
    check(`zones.${childId}.present`, Boolean(zone), String(childId));
    equal(`zones.${childId}.runtimeFlags`, zone.runtimeFlags, 6);
  }
  jsonEqual(
    'zones.bit0SetIds',
    zonesParsed.records
      .filter((record) => (record.runtimeFlags & 1) !== 0)
      .map((record) => record.zoneId),
    [107, 120, 121, 131, 122, 221, 222, 321, 322, 420, 520],
  );

  equal('location.recordCount', locationParsed.records.length, 47);
  equal(
    'location.uniqueIds',
    new Set(locationParsed.records.map((record) => record.id)).size,
    47,
  );
  equal(
    'location.thirdAllZero',
    locationParsed.records.every((record) => record.third === 0),
    true,
  );
  const relevantLocations = locationParsed.records.filter((record) => (
    record.x >= PARENT_MAP_BOUNDS.minX
    && record.x <= PARENT_MAP_BOUNDS.maxX
    && record.y >= PARENT_MAP_BOUNDS.minY
    && record.y <= PARENT_MAP_BOUNDS.maxY
  ));
  jsonEqual(
    'location.relevantIds',
    relevantLocations.map((record) => record.id),
    [...RELEVANT_LOCATION_IDS],
  );
  equal('location.relevantCount', relevantLocations.length, 12);
  const locationById = new Map(
    locationParsed.records.map((record) => [record.id, record]),
  );
  jsonEqual(
    'location.viyorva',
    {
      cn: locationById.get(1201).cn,
      en: locationById.get(1201).en,
      x: locationById.get(1201).x,
      y: locationById.get(1201).y,
      radius: locationById.get(1201).radius,
    },
    { cn: '维奥瓦', en: 'viyorva', x: 3043, y: 1799, radius: 200 },
  );
  for (const recordId of RELEVANT_LOCATION_IDS) {
    const record = locationById.get(recordId);
    check(
      `location.relevant.${recordId}`,
      Boolean(record),
      String(recordId),
    );
  }

  equal('msgDat.header.capacity', msgDatParsed.header.capacity, 3000);
  equal('msgDat.header.reserved', msgDatParsed.header.reserved, 0);
  equal('msgDat.stride', msgDatParsed.strideBytes, 264);
  equal('msgDat.trailingBytes', msgDatParsed.trailingBytes, 2632);
  equal('msgDat.trailerAllZero', msgDatParsed.trailerAllZero, true);
  equal('msgDat.record26.offset', msgDatParsed.record26.offset, 6872);
  equal('msgDat.record26.sequence', msgDatParsed.record26.sequence, 26);
  equal(
    'msgDat.record26.normalColorIndex',
    msgDatParsed.record26.normalColorIndex,
    4,
  );
  equal(
    'msgDat.record26.alternateColorIndex',
    msgDatParsed.record26.alternateColorIndex,
    4,
  );
  equal(
    'msgDat.record26.template',
    msgDatParsed.record26.template,
    '进入%s地区。',
  );
  equal(
    'msgDat.record26.templateRawHex',
    msgDatParsed.record26.templateRawHex,
    'bdf8c8eb2573b5d8c7f8a1a3',
  );
  equal(
    'msgDat.record26.recordSha256',
    msgDatParsed.record26.recordSha256,
    '399532e289a0983a318caf54b0e728a7071d59a152c009eae17d35869dd1382f',
  );
  equal('msgDef.recordCount', msgDefParsed.records.length, 472);
  equal('msgDef.commentCount', msgDefParsed.commentCount, 35);
  equal('msgDef.record26.sourceLine', msgDefParsed.records[26].sourceLine, 36);
  equal(
    'msgDef.record26.primaryColorName',
    msgDefParsed.records[26].primaryColorName,
    'CLOG_GREEN',
  );
  equal(
    'msgDef.record26.alternateColorName',
    msgDefParsed.records[26].alternateColorName,
    'CLOG_GREEN',
  );
  equal(
    'msgDef.record26.template',
    msgDefParsed.records[26].template,
    '进入%s地区。',
  );
  check('config.useMinimapExt.present', Boolean(useMinimapExtSetting), '');
  equal(
    'config.useMinimapExt.rawKey',
    useMinimapExtSetting.key,
    'Useminimapext',
  );
  equal('config.useMinimapExt.value', useMinimapExtSetting.value, '1');
  equal(
    'config.useMinimapExt.sourceLine',
    useMinimapExtSetting.sourceLine,
    58,
  );

  const worldBaseMap299 = clientMap.worldBaseMaps
    .find((entry) => String(entry.worldZoneId) === '299');
  check('clientMap.worldBaseMaps299', Boolean(worldBaseMap299), '299');
  jsonEqual(
    'clientMap.worldBaseMaps299.worldBounds',
    worldBaseMap299.worldBounds,
    { ...PARENT_SERVER_BOUNDS },
  );
  jsonEqual(
    'clientMap.worldBaseMaps299.expectedMembers',
    worldBaseMap299.expectedMemberZoneIds,
    [...CHILD_ZONE_IDS].map(String),
  );
  equal('clientMap.worldBaseMaps299.layerCount', worldBaseMap299.layers.length, 5);
  const clientMapLayerById = new Map(
    worldBaseMap299.layers.map((layer) => [Number(layer.id), layer]),
  );
  for (const childId of CHILD_ZONE_IDS) {
    const layer = clientMapLayerById.get(childId);
    jsonEqual(
      `clientMap.child.${childId}.bounds`,
      layer.bounds,
      { ...EXPECTED_CHILD_BOUNDS[childId] },
    );
    jsonEqual(
      `clientMap.child.${childId}.localRect`,
      layer.localRect,
      { ...EXPECTED_CHILD_LOCAL_RECTS[childId] },
    );
  }

  equal(
    'mapping.parent.width',
    PARENT_SERVER_BOUNDS.width / 5,
    PARENT_MAP_BOUNDS.width,
  );
  equal(
    'mapping.parent.height',
    PARENT_SERVER_BOUNDS.height / 5,
    PARENT_MAP_BOUNDS.height,
  );
  jsonEqual('spawn.clientWorld', {
    x: SPAWN_SERVER_POINT.x * 20,
    y: SPAWN_SERVER_POINT.y * 20,
  }, { ...SPAWN_CLIENT_WORLD_POINT });
  jsonEqual('spawn.map', {
    x: round(SPAWN_SERVER_POINT.x / 5),
    y: round(SPAWN_SERVER_POINT.y / 5),
  }, { ...SPAWN_MAP_POINT });

  const epRoute = classifyMapRoute({
    mapX: SPAWN_MAP_POINT.x,
    mapY: SPAWN_MAP_POINT.y,
    zoneId: PARENT_ZONE_ID,
  });
  equal('route.299.spawn.routeId', epRoute.routeId, 'ep');
  equal('route.299.spawn.selectedEntry', epRoute.selectedEntry, '/map-es.png');
  equal('route.299.spawn.requestedPath', epRoute.requestedPath, 'uidata\\map-es.png');
  jsonEqual('route.299.spawn.target', epRoute.target, [800, 2600]);

  const routeCases = Object.freeze([
    ['parent.minCorner', -800, 200, 299, null],
    ['parent.maxCorner', 3200, 2600, 299, null],
    ['parent.minX.maxY', -800, 2600, 299, null],
    ['parent.maxX.minY', 3200, 200, 299, null],
    ['justInside.minCorner', -799, 201, 299, 'ep'],
    ['justInside.maxCorner', 3199, 2599, 299, 'ep'],
    ['exclude.122', 0, 1000, 122, null],
    ['exclude.221', 0, 1000, 221, null],
    ['exclude.222', 0, 1000, 222, null],
    ['exclude.322', 0, 1000, 322, null],
    ['ep.esCrossWired.point', 0, 1000, 100, 'ep'],
    ['es.epCrossWired.point', -3000, 0, 100, 'es'],
  ]);
  const routeProbeResults = routeCases.map(([id, mapX, mapY, zoneId, expected]) => {
    const result = classifyMapRoute({ mapX, mapY, zoneId });
    equal(`route.probe.${id}.routeId`, result.routeId, expected);
    return {
      id,
      mapPoint: [mapX, mapY],
      zoneId,
      result,
    };
  });
  const esCrossWired = routeProbeResults.find(
    (entry) => entry.id === 'es.epCrossWired.point',
  );
  equal(
    'route.es.selectedSwap',
    esCrossWired.result.selectedEntry,
    '/map-ep.png',
  );
  jsonEqual(
    'route.es.target',
    esCrossWired.result.target,
    [4000, 1600],
  );

  const parentChunkCols = 40;
  const parentChunkRows = 24;
  const chunkWidth = PARENT_MAP_BOUNDS.width / parentChunkCols;
  const chunkHeight = PARENT_MAP_BOUNDS.height / parentChunkRows;
  const chunkRouteCounts = {};
  const zoneFallbackCounts = {};
  const chunkCenters = [];
  for (let row = 0; row < parentChunkRows; row += 1) {
    for (let column = 0; column < parentChunkCols; column += 1) {
      const mapX = PARENT_MAP_BOUNDS.minX + (column + 0.5) * chunkWidth;
      const mapY = PARENT_MAP_BOUNDS.minY + (row + 0.5) * chunkHeight;
      const route = classifyMapRoute({
        mapX,
        mapY,
        zoneId: PARENT_ZONE_ID,
      });
      chunkRouteCounts[route.routeId] = (
        chunkRouteCounts[route.routeId] ?? 0
      ) + 1;
      const fallback = lookupZoneFallback({
        rawClientWorldX: mapX * 100,
        rawClientWorldY: mapY * 100,
        currentZoneId: PARENT_ZONE_ID,
        zones: zonesParsed.records,
      });
      const key = fallback.matchedZoneId === null
        ? 'current299'
        : String(fallback.matchedZoneId);
      zoneFallbackCounts[key] = (zoneFallbackCounts[key] ?? 0) + 1;
      chunkCenters.push({
        column,
        row,
        mapX,
        mapY,
        routeId: route.routeId,
        fallbackName: fallback.name,
        matchedZoneId: fallback.matchedZoneId,
      });
    }
  }
  equal('parentChunk.count', chunkCenters.length, 960);
  jsonEqual('parentChunk.routes', chunkRouteCounts, { ep: 960 });
  jsonEqual('parentChunk.zoneFallbackCounts', zoneFallbackCounts, {
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
    current299: 460,
  });

  const childCenterResults = CHILD_ZONE_IDS.map((childId) => {
    const bounds = EXPECTED_CHILD_BOUNDS[childId];
    const serverX = (bounds.minX + bounds.maxX) / 2;
    const serverY = (bounds.minY + bounds.maxY) / 2;
    const mapX = serverX / 5;
    const mapY = serverY / 5;
    const route = classifyMapRoute({
      mapX,
      mapY,
      zoneId: PARENT_ZONE_ID,
    });
    const fallback = lookupZoneFallback({
      rawClientWorldX: serverX * 20,
      rawClientWorldY: serverY * 20,
      currentZoneId: PARENT_ZONE_ID,
      zones: zonesParsed.records,
    });
    equal(`child.${childId}.center.route`, route.routeId, 'ep');
    equal(`child.${childId}.center.fallbackZoneId`, fallback.matchedZoneId, childId);
    equal(
      `child.${childId}.center.fallbackName`,
      fallback.name,
      zoneById.get(childId).name,
    );
    return {
      zoneId: childId,
      serverCenter: [serverX, serverY],
      mapCenter: [mapX, mapY],
      routeId: route.routeId,
      matchedZoneId: fallback.matchedZoneId,
      resolvedName: fallback.name,
    };
  });

  const spawnProjection = projectMainMap({
    targetX: 800,
    targetY: 2600,
    scale: 1,
    worldX: SPAWN_MAP_POINT.x,
    worldY: SPAWN_MAP_POINT.y,
    halfW: 256,
    halfH: 256,
    markerMapX: SPAWN_MAP_POINT.x,
    markerMapY: SPAWN_MAP_POINT.y,
  });
  equal('projection.spawn.projX', spawnProjection.projX, 930);
  equal('projection.spawn.projY', spawnProjection.projY, 193);
  jsonEqual(
    'projection.spawn.offset',
    [spawnProjection.offsetX, spawnProjection.offsetY],
    [674, -63],
  );
  jsonEqual(
    'projection.spawn.cropSource',
    spawnProjection.cropSource,
    [799, 62],
  );
  jsonEqual(
    'projection.spawn.markerRelative',
    spawnProjection.markerRelative,
    [256, 256],
  );
  const webPixel = {
    x: 125 + trunc((800 + trunc(f32(SPAWN_MAP_POINT.x))) / 4),
    y: 125 + trunc((2600 - trunc(f32(SPAWN_MAP_POINT.y))) / 4),
  };
  jsonEqual(
    'projection.spawn.webMatchesCropOrigin',
    [
      webPixel.x - spawnProjection.cropSource[0],
      webPixel.y - spawnProjection.cropSource[1],
    ],
    [256, 256],
  );
  const viewportProbePoints = [
    [-799, 201],
    [3199, 201],
    [-799, 2599],
    [3199, 2599],
  ].map(([mapX, mapY]) => {
    const pixel = {
      x: 125 + trunc((800 + trunc(f32(mapX))) / 4),
      y: 125 + trunc((2600 - trunc(f32(mapY))) / 4),
    };
    check(
      `projection.viewport.${mapX}.${mapY}`,
      pixel.x >= 125
        && pixel.x < 1250 - 125
        && pixel.y >= 125
        && pixel.y < 850 - 125,
      JSON.stringify(pixel),
    );
    return { mapPoint: [mapX, mapY], pixel };
  });

  const realResolver = createLocationResolver({
    records: locationParsed.records,
    zones: zonesParsed.records,
    acp: 936,
  });
  const locationSequenceInputs = [
    {
      id: 'spawn.first',
      rawClientWorldX: SPAWN_CLIENT_WORLD_POINT.x,
      rawClientWorldY: SPAWN_CLIENT_WORLD_POINT.y,
      currentZoneId: 299,
      expectedChanged: true,
      expectedSource: 'radius-new-pointer',
      expectedText: '维奥瓦',
    },
    {
      id: 'spawn.cached',
      rawClientWorldX: SPAWN_CLIENT_WORLD_POINT.x,
      rawClientWorldY: SPAWN_CLIENT_WORLD_POINT.y,
      currentZoneId: 299,
      expectedChanged: false,
      expectedSource: 'radius-same-pointer-flag-set',
      expectedText: '维奥瓦',
    },
    {
      id: 'boundary.exact20000',
      rawClientWorldX: 284300,
      rawClientWorldY: 179900,
      currentZoneId: 299,
      expectedChanged: true,
      expectedSource: 'zone-fallback',
      expectedText: '戈兰蒂峡谷',
    },
    {
      id: 'boundary.cached',
      rawClientWorldX: 284300,
      rawClientWorldY: 179900,
      currentZoneId: 299,
      expectedChanged: false,
      expectedSource: 'zone-fallback-cached',
      expectedText: '戈兰蒂峡谷',
    },
    {
      id: 'uncoveredParent',
      rawClientWorldX: -70000,
      rawClientWorldY: 30000,
      currentZoneId: 299,
      expectedChanged: true,
      expectedSource: 'zone-fallback',
      expectedText: '辽野之国',
    },
  ];
  const locationSequence = locationSequenceInputs.map((input, step) => {
    const result = realResolver.resolve(input);
    equal(`location.sequence.${input.id}.changed`, result.changed, input.expectedChanged);
    equal(`location.sequence.${input.id}.source`, result.source, input.expectedSource);
    equal(`location.sequence.${input.id}.name`, result.outputText, input.expectedText);
    return {
      step,
      id: input.id,
      input: {
        rawClientWorldX: input.rawClientWorldX,
        rawClientWorldY: input.rawClientWorldY,
        currentZoneId: input.currentZoneId,
      },
      result: {
        changed: result.changed,
        source: result.source,
        nearestIndex: result.nearestIndex,
        nearestDistance: round(result.nearestDistance, 6),
        insideRadius: result.insideRadius,
        outputText: result.outputText,
        radiusFlag: result.radiusFlag,
        zoneX: result.fallback?.zoneX ?? null,
        zoneY: result.fallback?.zoneY ?? null,
        fallbackZoneId: result.fallback?.matchedZoneId ?? null,
      },
    };
  });
  equal(
    'location.spawn.distance',
    round(locationSequence[0].result.nearestDistance, 6),
    12383.324432,
  );
  equal(
    'location.boundary.distance',
    locationSequence[2].result.nearestDistance,
    20000,
  );
  equal(
    'location.boundary.insideRadius',
    locationSequence[2].result.insideRadius,
    false,
  );
  equal(
    'location.uncovered.zoneX',
    locationSequence[4].result.zoneX,
    993,
  );
  equal(
    'location.uncovered.zoneY',
    locationSequence[4].result.zoneY,
    1003,
  );

  const strictInsideResolver = createLocationResolver({
    records: locationParsed.records,
    zones: zonesParsed.records,
    acp: 936,
  });
  const strictInside = strictInsideResolver.resolve({
    rawClientWorldX: 284301,
    rawClientWorldY: 179900,
    currentZoneId: 299,
  });
  equal('location.strictInside.distance', strictInside.nearestDistance, 19999);
  equal('location.strictInside.insideRadius', strictInside.insideRadius, true);
  equal('location.strictInside.name', strictInside.outputText, '维奥瓦');
  const englishResolver = createLocationResolver({
    records: locationParsed.records,
    zones: zonesParsed.records,
    acp: 1252,
  });
  const englishSpawn = englishResolver.resolve({
    rawClientWorldX: SPAWN_CLIENT_WORLD_POINT.x,
    rawClientWorldY: SPAWN_CLIENT_WORLD_POINT.y,
    currentZoneId: 299,
  });
  equal('location.acp1252.name', englishSpawn.outputText, 'viyorva');

  jsonEqual(
    'title.ySequence',
    [...TITLE_ANIMATION_Y],
    [10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0],
  );
  jsonEqual(
    'title.delaySequence',
    [...TITLE_ANIMATION_DELAYS],
    [100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800, 4900, 5000],
  );
  equal('title.stepCount', TITLE_ANIMATION_STEPS.length, 14);
  const announcement = {
    messageId: 26,
    template: msgDatParsed.record26.template,
    resolvedName: '维奥瓦',
    text: msgDatParsed.record26.template.replace('%s', '维奥瓦'),
    normalColorIndex: msgDatParsed.record26.normalColorIndex,
    alternateColorIndex: msgDatParsed.record26.alternateColorIndex,
    colorRawDword: clientAnalysis.colorTable.index4RawDword,
  };
  equal('announcement.text', announcement.text, '进入维奥瓦地区。');
  equal('announcement.messageId', announcement.messageId, 26);
  equal('announcement.colorRawDword', announcement.colorRawDword, '0xff8cfa3b');
  equal('announcement.whitelistCount', DIRECT_NAME_WHITELIST.length, 7);
  check(
    'announcement.299.notWhitelist',
    !DIRECT_NAME_WHITELIST.includes(PARENT_ZONE_ID),
    '299',
  );
  check(
    'announcement.299.bit0Clear',
    (parentZone.runtimeFlags & 1) === 0,
    String(parentZone.runtimeFlags),
  );

  const headingInputs = Object.freeze([
    ['zero', 0, 0, 0],
    ['30deg', Math.PI / 6, 30, 2],
    ['45deg', Math.PI / 4, 45, 3],
    ['90deg', Math.PI / 2, 90, 6],
    ['180deg', Math.PI, 180, 12],
    ['270degStep', (3 * Math.PI) / 2, 269, 17],
    ['360degWrap', 2 * Math.PI, 360, 0],
    ['negativeAnomaly', -0.1, -5, 286331167],
  ]);
  const headingFixtures = headingInputs.map(([id, radians, angleCode, frame]) => {
    const result = simulateHeadingDispatch(radians, true);
    equal(`heading.${id}.angleCode`, result.angleCode, angleCode);
    equal(`heading.${id}.frame`, result.frame, frame);
    equal(`heading.${id}.calls`, result.calls.length, 3);
    return {
      id,
      inputRadians: radians,
      result,
    };
  });
  const sentinel100 = simulateHeadingDispatch(100, true);
  const sentinelNaN = simulateHeadingDispatch(Number.NaN, true);
  const hudNull = simulateHeadingDispatch(0, false);
  equal('heading.sentinel100.skipped', sentinel100.sentinelSkipped, true);
  equal('heading.sentinel100.calls', sentinel100.calls.length, 0);
  equal('heading.nan.skipped', sentinelNaN.sentinelSkipped, true);
  equal('heading.hudNull.calls', hudNull.calls.length, 0);
  equal('heading.hudNull.frame', hudNull.frame, null);

  const quantizerCases = [
    [0, 0],
    [14, 0],
    [15, 1],
    [344, 22],
    [345, 23],
    [359, 23],
    [360, 0],
    [374, 0],
    [375, 25],
    [-5, 286331167],
  ].map(([input, expected]) => {
    const frame = quantizeDirectionFrame(input);
    equal(`quantizer.frame.${input}`, frame, expected);
    return { input, frame, atlasOffset: frame * 20 };
  });
  check(
    'quantizer.frame24OnlyWrap',
    quantizeDirectionFrame(360) === 0
      && quantizeDirectionFrame(375) === 25,
    'only exact 24 wraps',
  );

  const markerFixture = simulateExtendedMarkers({
    geometry: BUILD_MARKER_GEOMETRY,
    builtinMapX: [...BUILD_MARKER_BUILTIN_X],
    builtinMapY: [...BUILD_MARKER_BUILTIN_Y],
    records: BUILD_MARKER_RECORDS,
    flags: 3,
    tierRow: 1,
    tierRows: clientAnalysis.tierTable.rows,
    debugByte: 1,
  });
  jsonEqual('markers.mixed.counts', markerFixture.counts, {
    type1: 1,
    type2: 2,
    type4: 3,
    type5: 1,
  });
  jsonEqual(
    'markers.mixed.drawIds',
    markerFixture.draws.map((draw) => (
      draw.recordId ?? `builtin${draw.slot}`
    )),
    [
      't4-center',
      't5-center',
      't4-zero',
      't2-normal',
      't1-normal',
      'builtin0',
      'builtin2',
      'builtin4',
      'builtin5',
      'builtin6',
      'builtin7',
      'builtin8',
    ],
  );
  jsonEqual(
    'markers.mixed.rejections',
    markerFixture.rejections.map((entry) => ({
      id: entry.recordId ?? `builtin${entry.slot}`,
      reason: entry.reason,
    })),
    [
      { id: 't4-radial-fail', reason: 'radial-gate' },
      { id: 't2-dedup', reason: 'type2-builtin-dedup' },
      { id: 'builtin1', reason: 'zero-coordinate' },
      { id: 'builtin3', reason: 'radial-gate' },
    ],
  );
  jsonEqual('markers.mixed.debug', markerFixture.debug, {
    rect: [40, 492, 250, 20],
    counts: {
      type1: 1,
      type2: 2,
      type4: 3,
      type5: 1,
    },
    text: '1,2,3,1 ',
  });
  const tierBoundaryInputs = [
    ['row1.0', 1, 0, 0],
    ['row1.1', 1, 1, 1],
    ['row1.2', 1, 2, 2],
    ['row1.5', 1, 5, 2],
    ['row1.6', 1, 6, 3],
    ['row1.11', 1, 11, 3],
    ['row1.12', 1, 12, 4],
    ['row7.0', 7, 0, 0],
    ['row7.1', 7, 1, 0],
    ['row7.2', 7, 2, 1],
    ['row7.17', 7, 17, 3],
    ['row7.18', 7, 18, 4],
  ].map(([id, row, value, expected]) => {
    const result = lookupTier(clientAnalysis.tierTable.rows, row, value);
    equal(`tier.lookup.${id}`, result, expected);
    return { id, row, value, result };
  });

  const counter512 = simulateMainMapThrottle({ width: 512, frames: 21 });
  jsonEqual(
    'throttle.512.triggerFrames',
    counter512.decisions
      .filter((entry) => entry.called)
      .map((entry) => entry.frame),
    [0, 10, 20],
  );
  const counter141 = simulateMainMapThrottle({ width: 141, frames: 21 });
  equal(
    'throttle.141.triggerCount',
    counter141.decisions.filter((entry) => entry.called).length,
    0,
  );
  equal('throttle.141.finalCounter', counter141.finalCounter, 0);

  const worldSwitch299 = simulateWorldSwitch({
    zoneId: 299,
    resolvedWidth: 512,
  });
  equal('worldSwitch.299.earlyReturn', worldSwitch299.earlyReturn, false);
  equal('worldSwitch.299.resetCalled', worldSwitch299.resetCalled, true);
  equal('worldSwitch.299.cueCalled', worldSwitch299.cueCalled, true);
  jsonEqual(
    'worldSwitch.299.placement',
    worldSwitch299.placementArgs,
    [14, 14, 1],
  );
  const worldSwitch200 = simulateWorldSwitch({
    zoneId: 200,
    resolvedWidth: 512,
  });
  equal('worldSwitch.200.earlyReturn', worldSwitch200.earlyReturn, false);
  check(
    'worldSwitch.earlyIds.exclude299AndChildren',
    ![299, 200, 201, 202, 203, 204].some((id) => (
      WORLD_SWITCH_EARLY_ZONE_IDS.includes(id)
    )),
    'none are early IDs',
  );
  const minimapExtWrite = {
    configEnabled: Number(useMinimapExtSetting.value) !== 0,
    childId: 1,
    writes: {
      '+0xf8': 'record-base-pointer',
      '+0xfc': 'id-array-pointer',
      '+0x100': 'count-pointer',
    },
    mapDimensions: [141, 146],
    changesRoute: false,
    changesZoom: false,
    changesTier: false,
  };
  check(
    'minimapExt.effective',
    minimapExtWrite.configEnabled
      && minimapExtWrite.childId === 1
      && minimapExtWrite.changesRoute === false,
    JSON.stringify(minimapExtWrite),
  );

  const routeContract = {
    serverBounds: { ...PARENT_SERVER_BOUNDS },
    mapBounds: { ...PARENT_MAP_BOUNDS },
    clientWorldPerServerUnit: 20,
    mapUnitsPerServerUnit: 0.2,
    conversion:
      'clientWorld = serverWorld * 20; mapCoord = clientWorld / 100 = serverWorld / 5',
    zoneFallbackConversion:
      'zoneCoord = floor((rawClientWorld + 10000000) * 0.0001)',
    rulePriority: MAIN_MAP_RULES.map((rule) => rule.id),
    boundarySemantics: 'strict open interval; lower and upper bounds excluded',
    region299: {
      ...EXPECTED_ROUTE_SUMMARY,
      branchName: 'ep',
      branchRequestedPath: 'uidata\\map-es.png',
      originalBranchOwnPath: 'uidata\\map-ep.png',
      branchTarget: [800, 2600],
      selectedAssetDimensions: [1250, 850],
      targetOwnBoundsRelation: 'target = [-x.min, y.max] of ep band',
      exclusionIds: [122, 221, 222, 322],
      effectiveWebLabel: 'es',
      effectiveWebAsset: '/map-es.png',
      effectiveWebTarget: [800, 2600],
      effectiveAssetAndTargetMatchOriginal: true,
      warning:
        'Do not mechanically rename current Web 299 selector es to ep; it already resolves to the original effective asset /map-es.png and target (800,2600).',
    },
    routeProbeResults,
    parentChunkRouteCounts: chunkRouteCounts,
  };

  const zoneLocationContract = {
    parentZone: {
      zoneId: 299,
      name: parentZone.name,
      runtimeFlags: parentZone.runtimeFlags,
      rect: [parentZone.xMin, parentZone.yMin, parentZone.width, parentZone.height],
      flagLine: parentZone.flagLine,
      typeLine: parentZone.typeLine,
      bit0Clear: (parentZone.runtimeFlags & 1) === 0,
      bit1Set: (parentZone.runtimeFlags & 2) !== 0,
    },
    children: CHILD_ZONE_IDS.map((childId) => {
      const zone = zoneById.get(childId);
      return {
        zoneId: childId,
        name: zone.name,
        runtimeFlags: zone.runtimeFlags,
        rect: [zone.xMin, zone.yMin, zone.width, zone.height],
      };
    }),
    parentRecordShadowedByEarlier200: {
      shadowed: true,
      earlierZoneId: 200,
      identicalRect: true,
      consequence:
        'A parent-rect coordinate selects zone 200 first; the #299 record is never the first candidate match.',
    },
    parentChunkFallbackDistribution: {
      chunkCount: 960,
      matchedByZone: {
        200: 100,
        201: 100,
        202: 100,
        203: 100,
        204: 100,
      },
      fallbackToCurrent299: 460,
    },
    childCenterResults,
    relevantLocations: relevantLocations.map((record) => ({
      id: record.id,
      cn: record.cn,
      en: record.en,
      x: record.x,
      y: record.y,
      radius: record.radius,
      rawClientWorldCenter: [record.x * 100, record.y * 100],
    })),
    nearestSemantics: {
      formula:
        'sqrt((record.x*100 - rawClientWorldX)^2 + (record.y*100 - rawClientWorldY)^2)',
      tieBreaker: 'strict less-than keeps earlier record',
      insideRadius: 'distance < radius * 100 (exact equality is outside)',
      localeSelection: {
        acp1252: 'enName',
        otherAcp: 'cnName',
      },
      fallback: {
        currentRequiresRuntimeFlagsBit1: true,
        candidateRequiresRuntimeFlagsBit1: true,
        rectSemantics: 'half-open [xMin,xMin+width) x [yMin,yMin+height)',
        scanOrder: 'zones.txt order, first match',
        noMatch: 'reuse current zone name',
      },
    },
    fixtures: {
      spawn: locationSequence[0],
      exactBoundary: locationSequence[2],
      uncoveredParent: locationSequence[4],
      strictInside: {
        rawClientWorldPoint: [284301, 179900],
        distance: strictInside.nearestDistance,
        insideRadius: strictInside.insideRadius,
        name: strictInside.outputText,
      },
      englishAcp1252AtSpawn: englishSpawn.outputText,
      spawnNearestDistance: round(locationSequence[0].result.nearestDistance, 6),
    },
  };

  const broadcastContract = {
    refreshFunction: '0x0047bca1..0x0047bdcf',
    bit0Branch: {
      bit0Clear: {
        sequence: [
          'call location resolver 0x00587b70',
          'return if unchanged',
          'run 14-step title animation 0x00555fc0',
          'call announcement 0x005023b0(0,0,26,resolvedName)',
        ],
        callAnchors: {
          locationResolver: '0x0047bd04 -> 0x00587b70',
          titleAnimation: '0x0047bd2e -> 0x00555fc0',
          announcement: '0x0047bd3e -> 0x005023b0',
        },
      },
      bit0Set: {
        directNameWhitelist: [...DIRECT_NAME_WHITELIST],
        unlistedBehavior:
          'no location resolver, title animation, or message 26 call',
        listedBehavior:
          'direct zone-name getter 0x00587020 updates UI name; no title/message 26',
      },
      zone299AndChildren: {
        runtimeFlags: 6,
        bit0Set: false,
        entersLocationResolverBranch: true,
        eligibleForAnnouncementOnNameChange: true,
      },
    },
    titleAnimation: {
      function: '0x00555fc0..0x0055627d',
      stepCount: 14,
      steps: [...TITLE_ANIMATION_STEPS],
      style: {
        fontFamily: 'Arial',
        fontArgument: 20,
        colorRaw: '0xff00c800',
        x: 0x80,
        thirdArgument: 0x49,
      },
      scheduler:
        'all 14 due records registered against GetTickCount()+delayArgument; delays are due offsets from a shared base, not serial waits',
    },
    messageAnnouncement: {
      messageId: 26,
      datRecordOffset: 6872,
      datRecordStride: 264,
      template: msgDatParsed.record26.template,
      templateRawHex: msgDatParsed.record26.templateRawHex,
      msgDefSourceLine: 36,
      normalColorIndex: 4,
      alternateColorIndex: 4,
      colorRawDword: clientAnalysis.colorTable.index4RawDword,
      colorDebugRgb: [140, 59, 250],
      composedExample: announcement,
      ringPush: {
        type: 1,
        elementStrideBytes: 12,
        wrapsAtCapacity: true,
        newlineSplitsMessage: true,
      },
    },
    staticAnnouncementChain:
      'name changed in location branch -> title animation + message 26 "进入%s地区。"',
  };

  const directionContract = {
    asset: uidataAnalysis.decoded.direction,
    frameCount: 24,
    frameDimensions: [20, 20],
    atlasDimensions: [480, 20],
    quantizer: {
      function: '0x004edb50..0x004edba9',
      rawAngleTreatment: 'zero-extend 32-bit angle, multiply by f32(1/15), floor/truncate',
      exactWrapRule: 'only result 24 maps to 0; no generic modulo by 24',
      scaleF32: DIRECTION_QUANTIZER_SCALE_F32,
      cases: quantizerCases,
    },
    frameOffset: {
      function: '0x004edbb0..0x004edbbf',
      formula: 'frame * 20',
      validRangeForAtlas: '0..23',
      invalidExample: {
        frame: 25,
        offset: 500,
        withinAtlas: false,
      },
    },
    headingDispatch: {
      function: '0x0047bacb..0x0047bb59',
      sentinel: 'skip when heading == 100 or unordered/NaN',
      angle:
        'angleCode = trunc(f32(headingRadians) * 180 / f32(pi))',
      callOrder: [
        '0x00549930 receiver hud+0x198',
        '0x00549930 receiver hud+0x19c',
        '0x00541860 receiver hud+0x1a0 (MinDirection)',
      ],
      realisticRangeFrames: '0..23 correspond to 15 degrees per frame',
      anomaly:
        'angles >=360 or negative signed values are not clamped; 360 wraps only because frame 24 maps to 0, negative values sign-extend into huge frames',
      fixtures: headingFixtures,
      sentinel100,
      sentinelNaN,
      hudNull,
    },
    minDirection: {
      childId: 4,
      image: uidataAnalysis.decoded.direction.entryName,
      minDirectionName: 'MinDirection',
      directionImagePath: 'uidata\\Direction.png',
      setupFunction: '0x00541750..0x00541855',
      setterFunction: '0x00541860..0x00541870',
    },
  };

  const markersAndTiersContract = {
    mainMap: {
      constructorArguments: [1, 0, 0, 512, 512, 0],
      drawFunction: '0x004d7400..0x004d848e',
      throttlePolicy:
        'only when current width == 512; calls throttle 0x004d84b0 when pre-increment counter % 10 == 0; otherwise resets counter to 0',
      throttleFixture: counter512,
      otherWidthFixture: counter141,
    },
    minimap: {
      constructorArguments: [1, 0, 0, 141, 146, 0],
      childId: 1,
      image: uidataAnalysis.decoded.minimap.entryName,
      UseMinimapExtSetting: useMinimapExtSetting,
      writer: minimapExtWrite,
      drawBehavior:
        'width 141 fails the width==512 throttle gate; route, target and tier are unchanged by UseMinimapExt',
    },
    extendedMarkers: {
      coordinateScale: 0.01,
      coordinatePipeline:
        'f32(recordCoordinate * f32(0.01)) -> trunc -> main projection',
      renderOrder: [
        'extended type4/5 when flags & 2',
        'extended type1/2 when flags & 1',
        'builtin slots 0..8',
        'debug overlay when records present and flag byte bit0 set',
      ],
      types: {
        type4: { flagMask: 2, color: 0xe1, sourceY: 0x6d, size: 5, dedup: false },
        type5: { flagMask: 2, color: 0xda, sourceY: 0x6d, size: 5, dedup: false },
        type1: {
          flagMask: 1,
          color: 0xe8,
          sourceY: 'tier*5+0x6d',
          size: 5,
          dedup: false,
        },
        type2: {
          flagMask: 1,
          color: 0xd3,
          sourceY: 'tier*5+0x6d',
          size: 5,
          dedup:
            'skip when f32(recordCoordinate*0.01f) equals any of the 9 built-in map coordinates',
        },
      },
      builtin: {
        slotsCleared: 10,
        slotsRendered: 9,
        reservedSlot: 9,
        skipZeroCoordinate: true,
        colors: { slots0to7: 0xe1, slot8: 0xe8 },
        sourceY: 0x65,
        size: 7,
      },
      radialGate:
        'sqrt((halfW-relativeX)^2 + (halfH-relativeY)^2) <= halfW - 5',
      clipRectangle: 'inclusive on all four edges',
      tierTable: clientAnalysis.tierTable,
      tierBoundaryFixtures: tierBoundaryInputs,
      mixedFixture: markerFixture,
    },
    worldSwitch: {
      function: '0x0051aa40..0x0051ab12',
      earlyZoneIds: [...WORLD_SWITCH_EARLY_ZONE_IDS],
      nonEarlySequence: [
        'reset via vtable+0x10(0)',
        'cue 0x004fa150(0x82,1,0,0,0,0) when HUD+0x234 is non-null',
        'resolve map via vtable+0x08 and read resolved+0x2c size',
        'place via vtable+0xb0(width-498, 14, 1)',
      ],
      widthConstantSubtracted: 498,
      zone299: worldSwitch299,
      zone200: worldSwitch200,
    },
  };

  const implementationRequirements = [
    {
      id: 'IR-E207-01',
      priority: 'P0',
      area: '地图资产路由',
      originalEvidence: [
        '0x004d7400 main route priority ge,noImageBand,ep,el,es,fr',
        'region.ep.path=uidata\\map-es.png; ep band [-800,3200]x[200,2600]',
        'Zone 299 bounds [-4000,16000]x[1000,13000] map to [-800,3200]x[200,2600]',
      ],
      requirement:
        '按父区坐标命中 ep 分支并读取 /map-es.png，使用 target (800,2600)；不得按区域名称猜测文件，也不得把当前有效资产改名后误换成 /map-ep.png。',
      acceptance:
        '边界点严格不命中；299 内部点、960/960 父区 chunk 中心、5 个子区中心、出生点均返回 ep；/map-es.png 解码哈希与 1250x850 尺寸匹配。',
      evidenceRefs: [
        'route.299.spawn.routeId',
        'route.probe.parent.minCorner.routeId',
        'route.probe.parent.maxCorner.routeId',
        'parentChunk.routes',
      ],
    },
    {
      id: 'IR-E207-02',
      priority: 'P0',
      area: '主地图投影',
      originalEvidence: [
        'main crop: divisor=4/scale; ftol(f32(worldCoord)); targetX+x,targetY-y; +125 border',
        'Map NuCtrMap(1,0,0,512,512,0); target (800,2600); asset 1250x850',
      ],
      requirement:
        '实现原版主投影：mapCoord=server/5，f32 后向零截断，按 (targetX+x,targetY-y)/4 投影，并以 125px 边框裁切到 512 主视口。',
      acceptance:
        '出生点投影 (930,193)、cropSource (799,62)、标记相对 (256,256)；Web 像素 (1055,318) 相对裁切源也是 (256,256)；父区内部四点落入 [125,width-125)x[125,height-125)。',
      evidenceRefs: [
        'projection.spawn.cropSource',
        'projection.spawn.webMatchesCropOrigin',
        'projection.viewport.-799.201',
        'projection.viewport.3199.2599',
      ],
    },
    {
      id: 'IR-E207-03',
      priority: 'P0',
      area: '地区名解析',
      originalEvidence: [
        '0x00587b70 nearest point + strict radius + zone fallback',
        'location record scale 100; distance < radius*100; earlier record wins tie',
        'zones fallback uses runtimeFlags bit1 and first half-open rect match',
      ],
      requirement:
        '按 location 最近点、严格半径和 zones.txt 顺序回退解析地区名；无效/未覆盖点复用当前 Zone 名；不得把边界距离 20000 算入半径。',
      acceptance:
        '出生点解析维奥瓦(12383.324432)，同点重查不公告；284300/179900 距离恰 20000 回退到 201 戈兰蒂峡谷；未覆盖父区点回退辽野之国；ACP1252 选择英文名。',
      evidenceRefs: [
        'location.spawn.distance',
        'location.boundary.distance',
        'location.uncovered.zoneX',
        'location.acp1252.name',
      ],
    },
    {
      id: 'IR-E207-04',
      priority: 'P1',
      area: 'Zone 子区选择与父区覆盖',
      originalEvidence: [
        'zones.txt 49 rows; #200 precedes #299 with same rect (992,1011,10,10)',
        '960 parent chunk centers distribute 100/100/100/100/100 to 200..204 and 460 unmatched',
      ],
      requirement:
        '保留原版扫描顺序与父区未覆盖语义；不得按文件编号或现代地图 UI 的“所属国家”强行把 460 个未覆盖块归属某个子区。',
      acceptance:
        '父区记录永远被更早的 #200 遮蔽；chunk 分布精确为 200..204 各 100 与 current299 460；五子区中心名称与 zones.txt 一致。',
      evidenceRefs: [
        'zones.200.precedes299',
        'parentChunk.zoneFallbackCounts',
        'child.200.center.fallbackName',
        'child.204.center.fallbackName',
      ],
    },
    {
      id: 'IR-E207-05',
      priority: 'P0',
      area: '换区名称刷新分支',
      originalEvidence: [
        '0x0047bca1 tests current zone runtimeFlags bit0',
        '299/200..204 runtimeFlags=6 so bit0=0 enters location resolver branch',
        'bit0=1 whitelist is only 120,121,122,221,222,321,322',
      ],
      requirement:
        '按 runtimeFlags bit0 分流：299 与 200..204 必须走 location 名称解析和公告链；bit0=1 白名单外不得误触发表标题或消息。',
      acceptance:
        '299/200..204 全部 bit0Clear 且 bit1Set；白名单精确七项；静态名称变化链推导出 14 步动画与消息 26。',
      evidenceRefs: [
        'zones.299.bit0',
        'announcement.299.notWhitelist',
        'callAnchor.regionRefresh.locationResolver',
        'callAnchor.regionRefresh.messageAnnounce',
      ],
    },
    {
      id: 'IR-E207-06',
      priority: 'P0',
      area: '换区标题动画',
      originalEvidence: [
        '0x00555fc0 schedules 14 title steps through 0x004fa150',
        'Y sequence 10,50,70,100,90,80,70,60,50,40,30,20,10,0',
        'delays 100..400 then 4100..5000, shared queue registration',
      ],
      requirement:
        '名称变化时执行原版 14 步标题动画：x=0x80、字号20、颜色0xff00c800，并按原版 due 偏移注册，不串行累加 delay。',
      acceptance:
        '14 步 Y、delay、x/font/color 常量完全一致；只有名称变化且非空时才播放。',
      evidenceRefs: [
        'title.ySequence',
        'title.delaySequence',
        'title.stepCount',
        'callAnchor.titleAnimation.firstSchedule',
      ],
    },
    {
      id: 'IR-E207-07',
      priority: 'P0',
      area: '换区文本播报',
      originalEvidence: [
        'FUN_005023b0(0,0,0x1a,resolvedName)',
        'msg.dat record 26 offset 6872, template 进入%s地区。; msgdef line 36 CLOG_GREEN',
        'normal/alternate color index 4, raw 0xff8cfa3b',
      ],
      requirement:
        '使用消息 ID 26 与精确模板“进入%s地区。”、双颜色索引 4 发送换区文本；按换行拆分为聊天环元素。',
      acceptance:
        '解析 msg.dat/msgdef 得到相同模板、颜色和 sha；维奥瓦组合为“进入维奥瓦地区。”；只在名称改变时触发。',
      evidenceRefs: [
        'msgDat.record26.template',
        'msgDef.record26.sourceLine',
        'announcement.text',
        'announcement.colorRawDword',
      ],
    },
    {
      id: 'IR-E207-08',
      priority: 'P1',
      area: '主地图与 Minimap 分工',
      originalEvidence: [
        'Map uses 512x512 NuCtrMap; Minimap child id1 uses 141x146',
        'width==512 gates throttle; UseMinimapExt writes +0xf8/+0xfc/+0x100 only',
      ],
      requirement:
        '主地图 512 与 Minimap 141x146 使用同一原版路由/缩放模型；UseMinimapExt 只扩展记录数组，不改变路由、zoom 或 tier。',
      acceptance:
        '512 路径 trigger frames=0/10/20；141 路径不触发 throttle；配置值 1 写入 child 1 三字段且路由保持 ep。',
      evidenceRefs: [
        'throttle.512.triggerFrames',
        'throttle.141.triggerCount',
        'minimapExt.effective',
        'config.useMinimapExt.value',
      ],
    },
    {
      id: 'IR-E207-09',
      priority: 'P1',
      area: '方向箭头',
      originalEvidence: [
        'MinDirection child id4 uses uidata\\Direction.png 480x20 = 24 frames of 20x20',
        'heading sentinel 100/NaN; angle=trunc(heading*180/pi_f32)',
        'quantizer uses f32(1/15), only 24->0, offset=frame*20',
      ],
      requirement:
        '箭头渲染改用 Direction.png 的 20px 帧图集，并复现 heading sentinel、角度截断、15°量化、24->0 特例和源偏移；不得继续仅用自建 CSS 三角形。',
      acceptance:
        '0/30/45/90/180/269/360 度和 -0.1 异常夹具分别产出原版帧；100/NaN 跳过；帧偏移与图集像素哈希可回读。',
      evidenceRefs: [
        'quantizer.frame.360',
        'quantizer.frame.-5',
        'heading.360degWrap.frame',
        'heading.sentinel100.skipped',
      ],
    },
    {
      id: 'IR-E207-10',
      priority: 'P1',
      area: '标记与 Tier',
      originalEvidence: [
        'extended marker types 4/5 gate flags&2, types 1/2 gate flags&1',
        'tier table 8x16 bytes at 0x00802b60; type2 dedups against 9 builtins',
        'radial gate, inclusive clip, render order and 5/7px draw sizes',
      ],
      requirement:
        '地图标记必须按原版 record type/flags/tier/去重/径向门/裁切与顺序绘制；不得把 Web 当前所有 mob/player/portal 无条件直接画在同一层。',
      acceptance:
        '混合夹具计数 1/2/3/1，绘制 ID 与拒绝原因完全匹配；tier 边界值 12 条通过；槽位 9 保留不绘制。',
      evidenceRefs: [
        'markers.mixed.drawIds',
        'markers.mixed.rejections',
        'tier.lookup.row1.12',
        'tier.lookup.row7.18',
      ],
    },
    {
      id: 'IR-E207-11',
      priority: 'P1',
      area: '进入 Zone 的地图切换',
      originalEvidence: [
        '0x0051aa40 early IDs 100,120,121,122,221,222,321,322',
        '299/200..204 are not early IDs',
        'non-early path resets, cues 0x4fa150, resolves child and places at (width-498,14,1)',
      ],
      requirement:
        '从外部进入 299 必须执行原始 reset/cue/resolve/placement；子区 200..204 属于父区内部 selector，不应被当成独立服务端 Zone 强行触发外部切图。',
      acceptance:
        '299 与 200..204 均不在 early 列表；512 宽 placement 为 (14,14,1)，1000 宽为 (502,14,1)。',
      evidenceRefs: [
        'worldSwitch.299.placement',
        'worldSwitch.earlyIds.exclude299AndChildren',
        'worldSwitch.299.cueCalled',
      ],
    },
    {
      id: 'IR-E207-12',
      priority: 'P0',
      area: 'Web 对齐与命名治理',
      originalEvidence: [
        'current Web regionMaps 299 = [辽野之国, es, 800, 2600]',
        'projectRegionPoint already uses /5 + f32 trunc + /4 + 125 border',
        'no live Direction.png atlas, UseMinimapExt record pipeline, or original marker/tier ordering in main map draw',
      ],
      requirement:
        '保留当前 299 有效资产与投影，不为追求字面一致误改 map-es；将标签/路由、方向图集、扩展标记与 world switch 逐项替换为原版合同，并补运行态观测。',
      acceptance:
        'Web 静态投影夹具一致；命名不再产生误配风险；Direction.png 与标记管线可观测；运行态截图/交互与客户端对照闭环。',
      evidenceRefs: [
        'projection.spawn.webMatchesCropOrigin',
        'webGap.G04',
        'webGap.G05',
        'webGap.G06',
      ],
    },
  ];

  const webGap = {
    schema: OUTPUT_SCHEMAS['web-gap.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    observationPolicy: {
      basis:
        'Source inspection on 2026-12-20. Product files are intentionally not pinned here because forward work may change them without invalidating this reverse contract.',
      sourcePaths: [
        'gayax-web/public/game-app.js',
        'gayax-web/public/zone-map-ux.js',
        'gayax-web/public/rf-w043-zone-announcement-contract.js',
        'gayax-web/public/rf-w044-classic-title-animation.js',
      ],
    },
    gaps: [
      {
        id: 'G01',
        severity: 'warning',
        topic: '299 selector label is misleading but effective asset/target are correct',
        observed:
          'game-app.js regionMaps uses [辽野之国, es, 800, 2600]; it loads /map-es.png and projects against (800,2600).',
        originalAuthority:
          'Original band is named ep, requests uidata\\map-es.png, and uses (800,2600).',
        conclusion:
          'Do not rename es to ep without decoupling label from path; effective asset and target are currently aligned.',
      },
      {
        id: 'G02',
        severity: 'info',
        topic: 'Projection arithmetic matches the static spawn witness',
        observed:
          'projectRegionPoint uses server/5, Math.fround + Math.trunc, /4, targetX+, targetY-, and 125 border.',
        originalAuthority:
          '0x004d7400 uses ftol(f32(coord)), divisor=4/scale, and 125*scale border.',
        conclusion:
          'Spawn marker aligns at (256,256) relative to cropSource; runtime pixels remain unverified.',
      },
      {
        id: 'G03',
        severity: 'high',
        topic: 'Hard-coded parent selector replaces original route priority/exclusions',
        observed:
          'Current region map eligibility is a fixed Set plus parentZoneId lookup; it does not evaluate ge/noImage/ep/el/es/fr open bands and exclusion IDs.',
        originalAuthority:
          '0x004d7400 evaluates six ordered open-interval bands with per-band excludedZoneIds.',
        conclusion:
          'Works for current eligible Zone 299, but is not the original generic map router.',
      },
      {
        id: 'G04',
        severity: 'high',
        topic: 'Arrow is custom CSS/Canvas rotation instead of Direction.png atlas',
        observed:
          'zone-map-ux.js computes Math.atan2(dirX,-dirY); game-app.js draws a custom triangle and rotates a ▲ pointer.',
        originalAuthority:
          'MinDirection child 4 uses /Direction.png (480x20, 24 frames), sentinel 100/NaN, f32 1/15 quantization, exact 24->0 wrap, frame*20 source offset.',
        conclusion:
          'Geometry direction may look similar, but 15-degree frame semantics and original atlas pixels are absent.',
      },
      {
        id: 'G05',
        severity: 'high',
        topic: 'Extended marker/tier pipeline is absent from main map draw',
        observed:
          'fallback draw loops draw every mob, every other player, and every portal directly; no record array, UseMinimapExt field, flags, tier, type2 dedup, radial gate, or 5/7px source rules.',
        originalAuthority:
          'E207 contract defines type4/5 flags&2, type1/2 flags&1, 8-row tier table, builtin 9 slots, debug overlay and ordered draws.',
        conclusion:
          'Marker density, colors, priority and occluded/out-of-range filtering cannot be 1:1.',
      },
      {
        id: 'G06',
        severity: 'medium',
        topic: 'W043/W044 name refresh and title schedule exist, runtime parity unobserved',
        observed:
          'game-app.js calls resolveZoneRefresh; rf-w044 supplies 14-step title schedule and DOM wiring.',
        originalAuthority:
          'E207 statically closes bit0 branch, resolver callsite, 14-step schedule and msg 26 template/color.',
        conclusion:
          'Do not claim runtime completion until real client transitions are captured and compared.',
      },
      {
        id: 'G07',
        severity: 'medium',
        topic: 'World switch reset/cue/placement is not modeled by fixed regional selector',
        observed:
          'Current Web initializes region map on world change through regionMaps/eligibility; no 0x51aa40 early-ID list or (width-498,14,1) placement contract.',
        originalAuthority:
          'Original non-early IDs reset, cue, resolve map child and place at width-498,14; early IDs return.',
        conclusion:
          'External enter-299 and internal child 200..204 transitions should be separated and tested against the original lifecycle.',
      },
      {
        id: 'G08',
        severity: 'medium',
        topic: 'Parent worldBaseMaps metadata is secondary, not original map authority',
        observed:
          'client-map.json has worldBaseMaps[299] with five child layers and 52.0833% derived coverage, but no original regional map route metadata.',
        originalAuthority:
          'Original main map uses one regional image /map-es.png with target (800,2600), not a five-layer child mosaic.',
        conclusion:
          'Use worldBaseMaps only for terrain/scene metadata; do not let it drive the classic main-map/region-name route.',
      },
    ],
  };

  const openResiduals = {
    schema: OUTPUT_SCHEMAS['open-residuals.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: 'runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    residuals: [
      {
        id: 'E207-R01',
        status: 'open',
        area: 'location refresh cadence',
        question:
          'How often the live client calls 0x0047bca1 and what initial location cache/flag values exist at login or zone transfer?',
        staticLimit: 'Static code defines resolver state semantics but not caller tick cadence or first-frame cache contents.',
        requiredEvidence:
          'Runtime breakpoint/capture across login, child-boundary crossing, exact-radius crossing and zone transfer.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R02',
        status: 'open',
        area: 'title/message rendering',
        question:
          'What exact pixels, layering, lifetime, wrapping and color conversion result from the 14-step title and msg 26?',
        staticLimit: 'Byte anchors, palette raw dword and msg templates are closed; live renderer output is not.',
        requiredEvidence:
          'Client frame capture with timestamps and 14 due-step timestamps for a real name change.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R03',
        status: 'open',
        area: 'marker record producer and visuals',
        question:
          'Which live systems populate marker records, tier rows and flags for Zone 299, and how do their sprites appear on the client?',
        staticLimit: 'Consumer ordering, flags, tier lookup and geometry are frozen; producer identity/order/cadence and pixels remain open.',
        requiredEvidence:
          'Runtime memory dump of +0xf8/+0xfc/+0x100, +0x104/+0x108, plus client screenshot matched to records.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R04',
        status: 'open',
        area: 'heading producer inputs',
        question:
          'Which heading sources reach 0x0047bacb, whether 100/NaN sentinels occur in live motion, and how negative/large angles are guarded upstream?',
        staticLimit: 'Dispatch/conversion/quantizer are closed, but producer predicates and real heading ranges are not.',
        requiredEvidence:
          'Runtime trace of heading at 0x0047bacb and MinDirection frame at 0x00541860 while walking/turning.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R05',
        status: 'open',
        area: 'world switch resolved width',
        question:
          'What is the live resolved Map child width when entering Zone 299 from outside, and is placement observed at (14,14,1)?',
        staticLimit: 'Formula (width-498,14,1) and early IDs are closed; live resolved size/hierarchy is not.',
        requiredEvidence:
          'Trace 0x0051aa40 calls and vtable+0xb0 arguments during real zone entry.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R06',
        status: 'open',
        area: 'UseMinimapExt live payload',
        question:
          'What exact record/index/count contents are written for Zone 299 with Useminimapext=1, and in what order?',
        staticLimit: 'Writer destination and three fields are closed; producer arrays are not.',
        requiredEvidence:
          'Runtime write log at 0x0051ab20 and dump of child+0xf8/+0xfc/+0x100.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R07',
        status: 'open',
        area: 'non-unit scale and zoom',
        question:
          'Whether Zone 299 runtime ever changes map scale from 1 and how 125*scale border/clamp interacts with zoom actions.',
        staticLimit: 'Scale-one projection is exact; live zoom state and input sequence are not.',
        requiredEvidence:
          'Trace 0x004d7400 and zoom wrappers while pressing Minimap zoom controls.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R08',
        status: 'open',
        area: 'anomalous quantizer frames and source-rect bug',
        question:
          'Whether production guards prevent negative angles (frame 286331167) and positive-y source-rectangle anomaly from reaching blitters.',
        staticLimit:
          'Anomalies are proven in code; upstream guards and downstream behavior are runtime-dependent.',
        requiredEvidence:
          'Trace quantizer inputs and source rectangle calls at 0x004edb50/0x004eda40 in live movement.',
        blockingForStaticContract: false,
      },
      {
        id: 'E207-R09',
        status: 'open',
        area: 'current Web runtime parity',
        question:
          'Whether current Web screenshots and interactions match the frozen E207 contract after forward changes.',
        staticLimit: 'This round is static-only and deliberately leaves product files unpinned.',
        requiredEvidence:
          'Forward track supplies versioned browser screenshots, DOM/canvas telemetry and asset/record mapping against E207.',
        blockingForStaticContract: false,
      },
    ],
  };

  const fixtures = {
    schema: OUTPUT_SCHEMAS['fixtures.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    coordinateFixtures: {
      spawnServer: { ...SPAWN_SERVER_POINT },
      spawnClientWorld: { ...SPAWN_CLIENT_WORLD_POINT },
      spawnMap: { ...SPAWN_MAP_POINT },
      parentServerBounds: { ...PARENT_SERVER_BOUNDS },
      parentMapBounds: { ...PARENT_MAP_BOUNDS },
    },
    routeFixtures: {
      probes: routeProbeResults,
      parentChunkCount: chunkCenters.length,
      parentChunkRouteCounts: chunkRouteCounts,
      parentChunkSamples: [
        chunkCenters[0],
        chunkCenters[parentChunkCols - 1],
        chunkCenters[chunkCenters.length - parentChunkCols],
        chunkCenters[chunkCenters.length - 1],
      ],
    },
    projectionFixtures: {
      spawn: spawnProjection,
      webPixel,
      webRelativeToCropSource: [
        webPixel.x - spawnProjection.cropSource[0],
        webPixel.y - spawnProjection.cropSource[1],
      ],
      viewportProbePoints,
    },
    locationFixtures: {
      sequence: locationSequence,
      strictInside: {
        rawClientWorldPoint: [284301, 179900],
        nearestDistance: strictInside.nearestDistance,
        insideRadius: strictInside.insideRadius,
        outputText: strictInside.outputText,
      },
      englishAcp1252: englishSpawn.outputText,
    },
    childFallbackFixtures: childCenterResults,
    broadcastFixtures: {
      announcement,
      titleSteps: TITLE_ANIMATION_STEPS,
    },
    directionFixtures: {
      quantizerCases,
      headingFixtures,
      sentinel100,
      sentinelNaN,
      hudNull,
    },
    markerFixtures: {
      mixed: markerFixture,
      tierBoundaryInputs,
    },
    lifecycleFixtures: {
      throttle512: counter512,
      throttle141: counter141,
      worldSwitch299,
      worldSwitch200,
      minimapExtWrite,
    },
  };

  const contract = {
    schema: OUTPUT_SCHEMAS['zone299-map-ui-broadcast-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    status: ROUND.status,
    title: ROUND.title,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    scope: {
      zoneId: 299,
      zoneName: '辽野之国',
      childZoneIds: [...CHILD_ZONE_IDS],
      closedTopics: [
        'original main-map route and Zone 299 ep->/map-es.png selection',
        'main map projection and spawn witness',
        'location nearest-point, strict radius, zone fallback and child distribution',
        'Zone 299 bit0=0 refresh branch, 14-step title and msg 26 announcement',
        'Direction.png atlas, heading dispatch and 15-degree quantization',
        'UseMinimapExt writer, marker types/flags/tier/render order and world switch',
      ],
      runtimeOpenTopics: [
        'caller cadence/cache initialization',
        'live title/chat pixels and timing',
        'live marker producers and payloads',
        'live heading inputs and guards',
        'live map hierarchy/placement and zoom',
        'current Web runtime parity',
      ],
    },
    constants: EXPECTED_CONTRACT_CONSTANTS,
    routeContract,
    zoneLocationContract,
    broadcastContract,
    directionContract,
    markersAndTiersContract,
  };

  const requirementsDocument = {
    schema: OUTPUT_SCHEMAS['implementation-requirements.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    requirements: implementationRequirements,
    acceptanceGates: [
      'Independent verifier must reproduce all 13 pins, PE32 layout, 25 code-region digests, 46 raw anchors, 29 call anchors, 13 string anchors and eight decoded uidata PNGs.',
      'Zone 299 route, projection, location fallback, broadcast, direction, marker/tier and world-switch fixtures must all pass with byte-identical readback.',
      'Forward implementation must preserve the effective original /map-es.png target (800,2600) for Zone 299 while removing misleading selector/path coupling.',
      'No runtime/native parity claim is allowed until E207-R01..R09 are closed with client runtime evidence.',
    ],
  };

  const knownRequirementRefs = new Set([
    ...checks.entries.map((entry) => entry.id),
    ...webGap.gaps.flatMap((gap) => [gap.id, `webGap.${gap.id}`]),
    ...clientAnalysis.callAnchors.map((anchor) => `callAnchor.${anchor.id}`),
  ]);
  const unresolvedRequirementRefs = implementationRequirements.flatMap(
    (requirement) => requirement.evidenceRefs
      .filter((ref) => !knownRequirementRefs.has(ref))
      .map((ref) => `${requirement.id}:${ref}`),
  );
  check(
    'fixtures.requirementEvidenceRefs',
    unresolvedRequirementRefs.length === 0,
    unresolvedRequirementRefs.length === 0
      ? JSON.stringify(implementationRequirements.map((item) => item.id))
      : JSON.stringify(unresolvedRequirementRefs),
  );
  check(
    'webGap.count',
    webGap.gaps.length === 8,
    String(webGap.gaps.length),
  );
  check(
    'residuals.count',
    openResiduals.residuals.length === 9,
    String(openResiduals.residuals.length),
  );
  const totalAssertionCount = checks.entries.length + 2;
  check(
    'assertion.minimum',
    totalAssertionCount >= 160,
    String(totalAssertionCount),
  );
  const finalAssertionCount = checks.entries.length + 1;

  const evidence = {
    schema: OUTPUT_SCHEMAS['evidence.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    evidenceGrade: ROUND.evidenceGrade,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    readonlyBoundary: READONLY_BOUNDARY,
    inputs: pinned.artifacts,
    binaryStructure: clientAnalysis.pe,
    codeRegions: clientAnalysis.codeRegions,
    rawAnchors: clientAnalysis.rawAnchors,
    callAnchors: clientAnalysis.callAnchors,
    stringAnchors: clientAnalysis.stringAnchors,
    colorTable: clientAnalysis.colorTable,
    tierTable: clientAnalysis.tierTable,
    uidata: {
      grsIndex: uidataAnalysis.index,
      decodedAssets: uidataAnalysis.decoded,
      publicMapAssetsEqualDecoded: Object.fromEntries(
        [...publicByEntryName.keys()].map((entryName) => [entryName, true]),
      ),
    },
    parsedTables: {
      zones: {
        bytes: pinned.buffers['zones-text'].length,
        sha256: sha256(pinned.buffers['zones-text']),
        recordCount: zonesParsed.records.length,
        bit0SetIds: zonesParsed.records
          .filter((record) => (record.runtimeFlags & 1) !== 0)
          .map((record) => record.zoneId),
        zone299: zoneLocationContract.parentZone,
        children: zoneLocationContract.children,
        parentRecordShadowedByEarlier200:
          zoneLocationContract.parentRecordShadowedByEarlier200,
      },
      location: {
        bytes: pinned.buffers['location-text'].length,
        sha256: sha256(pinned.buffers['location-text']),
        recordCount: locationParsed.records.length,
        uniqueIds: new Set(locationParsed.records.map((record) => record.id)).size,
        relevantLocations: zoneLocationContract.relevantLocations,
      },
      msgDat: msgDatParsed,
      msgDef: {
        bytes: pinned.buffers['msgdef-text'].length,
        sha256: sha256(pinned.buffers['msgdef-text']),
        lineCount: msgDefParsed.lineCount,
        recordCount: msgDefParsed.records.length,
        commentCount: msgDefParsed.commentCount,
        record26: msgDefParsed.records[26],
      },
      config: {
        bytes: pinned.buffers['config-ini'].length,
        sha256: sha256(pinned.buffers['config-ini']),
        useMinimapExt: useMinimapExtSetting,
      },
      clientMap: {
        bytes: pinned.buffers['client-map-json'].length,
        sha256: sha256(pinned.buffers['client-map-json']),
        worldBaseMap299: {
          worldZoneId: worldBaseMap299.worldZoneId,
          worldZoneName: worldBaseMap299.worldZoneName,
          worldBounds: worldBaseMap299.worldBounds,
          expectedMemberZoneIds: worldBaseMap299.expectedMemberZoneIds,
          layerCount: worldBaseMap299.layers.length,
          coverage: worldBaseMap299.coverage,
        },
      },
    },
    contractDigest: {
      route: routeContract.region299,
      zoneFallbackDistribution:
        zoneLocationContract.parentChunkFallbackDistribution,
      spawnProjection,
      spawnLocation: locationSequence[0],
      announcement,
      quantizerCaseCount: quantizerCases.length,
      markerDrawCount: markerFixture.draws.length,
      markerRejectionCount: markerFixture.rejections.length,
      implementationRequirementCount: implementationRequirements.length,
      openResidualCount: openResiduals.residuals.length,
    },
    assertionSummary: {
      preManifestAssertions: checks.entries.length,
      postManifestSelfExclusionAssertions: 1,
      totalAssertions: finalAssertionCount,
      pendingAfterManifest: ['manifest.selfExcluded'],
    },
    assertions: checks.entries,
  };

  const report = renderReport({
    evidence,
    contract,
    requirementsDocument,
    webGap,
    openResiduals,
    fixtures,
    totalAssertionCount: finalAssertionCount,
  });

  const contentDocuments = {
    'evidence.json': evidence,
    'zone299-map-ui-broadcast-contract.json': contract,
    'implementation-requirements.json': requirementsDocument,
    'fixtures.json': fixtures,
    'web-gap.json': webGap,
    'open-residuals.json': openResiduals,
  };
  const expectedTexts = new Map();
  for (const [name, document] of Object.entries(contentDocuments)) {
    expectedTexts.set(name, stableJson(document));
  }
  expectedTexts.set('report.md', report);
  const expectedBuffers = new Map();
  for (const [name, text] of expectedTexts) {
    const buffer = Buffer.from(text, 'utf8');
    assertNoSecretPatterns(text, name);
    expectedBuffers.set(name, buffer);
  }
  const manifestFiles = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const buffer = expectedBuffers.get(name);
    manifestFiles[name] = {
      schema: OUTPUT_SCHEMAS[name],
      bytes: buffer.length,
      lines: lineCount(buffer),
      sha256: sha256(buffer),
    };
  }
  const manifest = {
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    artifact: 'gayax-e207-zone299-map-ui-broadcast-manifest',
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    issueMappingStatus: ROUND.issueMappingStatus,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files: manifestFiles,
    selfExcluded: 'manifest.json',
    manifestIncludesSelf: false,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputName: 'report.md',
      outputSetMember: true,
      externalCopyRequired: true,
      externalCopyByteIdentical: true,
    },
    totals: {
      inputPins: REPO_INPUT_PINS.length,
      codeRegions: clientAnalysis.codeRegions.length,
      rawAnchors: clientAnalysis.rawAnchors.length,
      callAnchors: clientAnalysis.callAnchors.length,
      stringAnchors: clientAnalysis.stringAnchors.length,
      decodedAssets: Object.keys(uidataAnalysis.decoded).length,
      assertions: finalAssertionCount,
      implementationRequirements: implementationRequirements.length,
      webGaps: webGap.gaps.length,
      openResiduals: openResiduals.residuals.length,
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };
  const manifestText = stableJson(manifest);
  assertNoSecretPatterns(manifestText, 'manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts.set('manifest.json', manifestText);
  expectedBuffers.set('manifest.json', manifestBuffer);
  const manifestDigest = sha256(manifestBuffer);
  check(
    'manifest.selfExcluded',
    !manifestFiles['manifest.json']
      && !expectedTexts.get('evidence.json').includes(manifestDigest),
    manifestDigest,
  );
  requireCondition(
    checks.entries.length === finalAssertionCount,
    E207_ERROR_CODES.MODEL_INVARIANT,
    `assertion count ${checks.entries.length} != ${finalAssertionCount}`,
  );

  return {
    expectedTexts,
    expectedBuffers,
    assertions: checks.entries,
    totals: manifest.totals,
  };
}

function markdownTable(headers, rows) {
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(`| ${row.map((cell) => String(cell).replace(/\|/gu, '\\|')).join(' | ')} |`);
  }
  return lines.join('\n');
}

function renderReport({
  evidence,
  contract,
  requirementsDocument,
  webGap,
  openResiduals,
  fixtures,
  totalAssertionCount,
}) {
  const lines = [];
  lines.push(`# ${ROUND.title}`);
  lines.push('');
  lines.push(`- 证据轮次：\`${ROUND.evidenceId}\` / round \`${ROUND.round}\` / ${ROUND.date}`);
  lines.push(`- 路线：\`${ROUND.routeKey}\``);
  lines.push('- 范围：Zone 299「辽野之国」及子区 200..204 的主地图、地区名、方向箭头、地图标记与换区播报。');
  lines.push('- 结论级别：原版静态合同闭环；`staticOnly=true`、`runtimeClaim=false`。');
  lines.push(`- 关联前序：${ROUND.parentEvidenceIds.map((id) => `\`${id}\``).join('、')}`);
  lines.push('');
  lines.push('## 结论摘要');
  lines.push('');
  lines.push('1. **Zone 299 的有效主地图就是 `/map-es.png` + target `(800,2600)`。** 原版父区 bounds `[-4000,16000]×[1000,13000]` 换算为地图坐标 `[-800,3200]×[200,2600]`，严格命中 `ep` 分支；该分支原版代码请求 `uidata\\map-es.png`，虽然命名与 `es` 分支交叉，但 299 的有效资产与目标不存在歧义。');
  lines.push('2. **当前 Web 的 299 投影算术与原版主投影静态对齐。** 出生点 map `(2922.3,1826.68)` 得到 projection `(930,193)`、cropSource `(799,62)`、marker relative `(256,256)`；Web 像素 `(1055,318)` 相对 cropSource 同样为 `(256,256)`。不能机械把当前标签 `es` 改成 `ep`，否则会误配为 `/map-ep.png`。');
  lines.push('3. **地区名链已闭环为“最近点 + 严格半径 + zones 顺序回退 + bit0 分支”。** 出生点半径内为「维奥瓦」；距离恰好 `20000` 已在半径外，回退到更早的 201「戈兰蒂峡谷」；未覆盖点复用当前 299「辽野之国」。');
  lines.push('4. **换区播报在静态链上明确。** 299/200..204 的 `runtimeFlags=6`，bit0 为 0，进入 location resolver；名称变化后执行 14 步标题动画，再发送消息 26「进入%s地区。」，normal/alternate 颜色索引均为 4。');
  lines.push('5. **方向与标记仍未在 Web 中按原版实现。** 原版箭头来自 `/Direction.png` 24 帧图集与 15°量化；当前 Web 仍是自建 Canvas/CSS 旋转。原版扩展标记有 flags、tier、去重、径向门和绘制顺序；当前 Web 直接画全部 mob/player/portal。');
  lines.push('');
  lines.push('## 原版主地图链');
  lines.push('');
  lines.push(markdownTable(
    ['项目', '原版结果', '静态验收'],
    [
      ['服务端/客户端/地图坐标', '`clientWorld=server×20`；`mapCoord=clientWorld/100=server/5`', '299 父区 `[-800,3200]×[200,2600]`'],
      ['路由优先级', '`ge → noImageBand → ep → el → es → fr`', '六段均为严格开区间'],
      ['299 命中', `\`${EXPECTED_ROUTE_SUMMARY.routeId}\`` , `\`${EXPECTED_ROUTE_SUMMARY.selectedEntry}\` / target \`(800,2600)\``],
      ['资产', '/map-es.png 1250×850（来自 uidata.grs，与 public 字节一致）', `sha256 \`${uidataAnalysisDigest(evidence, 'mapEs')}\``],
      ['父区中心穷举', '960 个 40×24 chunk 中心全部命中 `ep`', '`ep=960`, `null=0`'],
      ['边界', '父区四条边 `x=-800/3200`, `y=200/2600` 均不命中', '无外扩、无边界包含'],
    ],
  ));
  lines.push('');
  lines.push('### 主投影与出生点数值');
  lines.push('');
  lines.push('```text');
  lines.push('divisor = 4 / scale');
  lines.push('truncatedWorldX = trunc(f32(worldX))');
  lines.push('truncatedWorldY = trunc(f32(worldY))');
  lines.push('projX = trunc((targetX + truncatedWorldX) / divisor)');
  lines.push('projY = trunc((targetY - truncatedWorldY) / divisor)');
  lines.push('offset = projection - halfRect');
  lines.push('cropSource = rectXY + offset + 125 * scale');
  lines.push('markerRelative = markerProjection - offset');
  lines.push('```');
  lines.push('');
  lines.push(markdownTable(
    ['值', 'X', 'Y'],
    [
      ['出生点 server', `${SPAWN_SERVER_POINT.x}`, `${SPAWN_SERVER_POINT.y}`],
      ['出生点 clientWorld', `${SPAWN_CLIENT_WORLD_POINT.x}`, `${SPAWN_CLIENT_WORLD_POINT.y}`],
      ['出生点 map', `${SPAWN_MAP_POINT.x}`, `${SPAWN_MAP_POINT.y}`],
      ['原版 projection', '930', '193'],
      ['offset', '674', '-63'],
      ['cropSource', '799', '62'],
      ['原版 marker relative', '256', '256'],
      ['Web pixel', '1055', '318'],
      ['Web pixel - cropSource', '256', '256'],
    ],
  ));
  lines.push('');
  lines.push('## 地区名解析链');
  lines.push('');
  lines.push('- `location.txt`：47 条唯一记录；坐标乘 100 后与 raw clientWorld 比较；扫描保持原表顺序，距离相等时先出现的记录获胜；半径条件为严格 `distance < radius*100`。');
  lines.push('- `zones.txt`：49 条。子区矩形采用 `zoneCoord = floor((rawClientWorld + 10000000) * 0.0001)` 与半开区间。');
  lines.push('- `#299` 记录与更早的 `#200` 同为 `(992,1011,10,10)`，因此父区记录永远被 `#200` 先行遮蔽；未覆盖块则按当前 Zone 返回「辽野之国」。');
  lines.push('');
  lines.push(markdownTable(
    ['Zone', '名称', 'zones rect', 'run flags', '父区 chunk 数'],
    [
      ['200', '威灵山脉', '`(992,1011,10,10)`', '6', '100'],
      ['201', '戈兰蒂峡谷', '`(1022,1016,10,10)`', '6', '100'],
      ['202', '梅萨海岸', '`(1022,1006,10,10)`', '6', '100'],
      ['203', '格拉泰平野', '`(1012,1002,10,10)`', '6', '100'],
      ['204', '阿尔凯高原', '`(1002,1006,10,10)`', '6', '100'],
      ['299', '辽野之国', '`(992,1011,10,10)` 被 #200 遮蔽', '6', '460（未覆盖回退）'],
    ],
  ));
  lines.push('');
  lines.push(markdownTable(
    ['夹具', 'raw clientWorld', '最近点/距离', '结果'],
    [
      ['出生点', '`(292230,182668)`', '1201 维奥瓦 / `12383.324432`', '`维奥瓦`（半径内）'],
      ['西侧内点', '`(284301,179900)`', '1201 维奥瓦 / `19999`', '`维奥瓦`'],
      ['精确边界', '`(284300,179900)`', '1201 维奥瓦 / `20000`', '`戈兰蒂峡谷`（201 回退）'],
      ['父区未覆盖点', '`(-70000,30000)`', '半径外', '`辽野之国`（复用当前 299）'],
    ],
  ));
  lines.push('');
  lines.push('## 换区名称与播报链');
  lines.push('');
  lines.push('- 0x0047bca1 读取当前 Zone `runtimeFlags bit0`。299/200..204 均为 `6`，因此 bit0=0，进入 location resolver。');
  lines.push('- bit0=1 的直接名称白名单只有 `120,121,122,221,222,321,322`；该分支不调用 resolver、标题动画或消息 26。');
  lines.push('- 名称变化路径：`resolver changed` → `0x00555fc0` 14 步标题动画 → `0x005023b0(0,0,0x1a,resolvedName)`。');
  lines.push('- 消息 26：`msg.dat` offset `6872`，stride `264`，GBK 模板 `进入%s地区。`；`msgdef.txt` 第 36 行；normal/alternate 颜色索引均 4，原始 dword `0xff8cfa3b`。');
  lines.push('');
  lines.push(markdownTable(
    ['步骤', 'Y', 'delay(ms)'],
    TITLE_ANIMATION_STEPS.map((step) => [step.step, step.y, step.delayArgument]),
  ));
  lines.push('');
  lines.push('14 个 due 记录都基于同一个 `GetTickCount()` 基准注册到高优先级队列；`delay` 是相对基准的偏移，不能串行累加。');
  lines.push('');
  lines.push('## 方向箭头与图集');
  lines.push('');
  lines.push('- 原版资产：`/Direction.png`，`480×20` RGBA，24 帧，每帧 `20×20`；解码 SHA-256 `b4d0785cab77c8b3319626e278c9b21b07ddfa404c8f4d9f92d641e5402779a4`。');
  lines.push('- `MinDirection` 位于 child id 4；heading 输入 100 或 NaN 时跳过。');
  lines.push('- 角度：`angle = trunc(f32(headingRad) * 180 / f32(pi))`；量化：`frame = floor((angle >>> 0) * f32(1/15))`，只有结果恰为 24 时归零。');
  lines.push('');
  lines.push(markdownTable(
    ['输入角度', 'angleCode', 'frame', 'atlas offset'],
    headingFixturesForReport(fixtures).map((entry) => [
      entry.id,
      entry.result.angleCode,
      entry.result.frame,
      entry.result.atlasOffset,
    ]),
  ));
  lines.push('');
  lines.push('负角度不会被钳制：`-0.1 rad` 得到 unsigned frame `286331167`；360° 仅因 `24→0` 特例回零，25 帧以上会越出 480px 图集。');
  lines.push('');
  lines.push('## 主地图、Minimap、标记与 World Switch');
  lines.push('');
  lines.push('- 主 Map：`NuCtrMap(1,0,0,512,512,0)`；宽度恰为 512 时，计数器加一后仅在旧计数 `%10==0` 的帧调用 throttle。21 帧夹具触发帧为 `0/10/20`。');
  lines.push('- Minimap：child id 1，`NuCtrMap(1,0,0,141,146,0)`；宽度 141 不触发 512 throttle。`Interface.Useminimapext=1` 仅向 child 1 写 `+0xf8/+0xfc/+0x100` 三个记录字段，不改变 route/zoom/tier。');
  lines.push('- 扩展标记顺序：`type4/5(flags&2)` → `type1/2(flags&1)` → builtin 槽 0..8 → debug（records 非空且 bit0=1）。builtin 槽 9 被清零但保留不绘制。');
  lines.push('- 径向门：`sqrt((halfW-relX)^2 + (halfH-relY)^2) <= halfW-5`；裁切四边包含。扩展标记 5px；builtin 7px。type2 对 9 个 builtin 坐标以 `f32(coord*0.01f)` 去重。');
  lines.push('- Tier 表位于 `0x00802b60`，8 行×16 字节；边界规则为上界严格大于，tier 0..4。');
  lines.push('- 外切 299 的 world switch 不在早退集合 `100,120,121,122,221,222,321,322`，依次执行 reset、cue、resolved child 与 `(width-498,14,1)` placement；512 宽结果为 `(14,14,1)`。');
  lines.push('');
  lines.push('## 当前 Web 对齐差距');
  lines.push('');
  lines.push(markdownTable(
    ['编号', '级别', '当前观察', '原版要求', '结论'],
    webGap.gaps.map((gap) => [
      gap.id,
      gap.severity,
      gap.observed,
      gap.originalAuthority,
      gap.conclusion,
    ]),
  ));
  lines.push('');
  lines.push('## 正向实现要求');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '优先级', '领域', '实现要求', '验收'],
    requirementsDocument.requirements.map((item) => [
      item.id,
      item.priority,
      item.area,
      item.requirement,
      item.acceptance,
    ]),
  ));
  lines.push('');
  lines.push('## 运行态未闭环项');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '领域', '待确认问题', '所需观测'],
    openResiduals.residuals.map((item) => [
      item.id,
      item.area,
      item.question,
      item.requiredEvidence,
    ]),
  ));
  lines.push('');
  lines.push('## 可重复验证');
  lines.push('');
  lines.push('```powershell');
  lines.push('node gayax-web/scripts/verify-e207-zone299-map-ui-broadcast.mjs --write');
  lines.push('node gayax-web/scripts/verify-e207-zone299-map-ui-broadcast.mjs');
  lines.push('node --test gayax-web/test/e207-zone299-map-ui-broadcast.test.js');
  lines.push('```');
  lines.push('');
  lines.push(`- 输入 pin：${evidence.inputs ? Object.keys(evidence.inputs).length : 0} 个。`);
  lines.push(`- 原版代码区：${evidence.codeRegions.length} 个；raw/call/string anchors：${evidence.rawAnchors.length}/${evidence.callAnchors.length}/${evidence.stringAnchors.length}。`);
  lines.push(`- 校验断言：${totalAssertionCount} 条全部通过。`);
  lines.push(`- 输出文件：${OUTPUT_NAMES.map((name) => `\`${name}\``).join('、')}；manifest 自排除自身。`);
  lines.push('');
  lines.push('## 只读约束');
  lines.push('');
  lines.push('本轮未联网、未 SSH、未启动服务、未运行客户端/服务端/浏览器、未修改产品代码、旧证据、共享台账、评分卡或版本文件，也未执行 Git 写操作。所有运行态像素、节奏、producer 与当前 Web parity 仍保持 open。');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function uidataAnalysisDigest(evidence, key) {
  return evidence.uidata.decodedAssets[key].decodedSha256;
}

function headingFixturesForReport(fixtures) {
  return fixtures.directionFixtures.headingFixtures;
}

export function inspectOutputDirectory(directory) {
  const resolved = path.resolve(directory);
  if (!fs.existsSync(resolved)) {
    return {
      directory: resolved,
      exists: false,
      entries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
      unexpectedEntries: [],
      unsafeEntries: [],
    };
  }
  const stat = fs.lstatSync(resolved);
  requireCondition(
    stat.isDirectory() && !stat.isSymbolicLink(),
    E207_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
    `${resolved} must be a real directory`,
  );
  const names = fs.readdirSync(resolved).sort();
  const unsafeEntries = [];
  for (const name of names) {
    const entryPath = path.join(resolved, name);
    const entryStat = fs.lstatSync(entryPath);
    if (!entryStat.isFile() || entryStat.isSymbolicLink()) {
      unsafeEntries.push(name);
    }
  }
  const expectedSet = new Set(OUTPUT_NAMES);
  return {
    directory: resolved,
    exists: true,
    entries: names,
    missingExpectedEntries: OUTPUT_NAMES.filter((name) => !names.includes(name)),
    unexpectedEntries: names.filter((name) => !expectedSet.has(name)),
    unsafeEntries,
  };
}

export function rejectUnsafeOutputShape(shape) {
  requireCondition(
    shape.unexpectedEntries.length === 0,
    E207_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
    `unexpected entries: ${shape.unexpectedEntries.join(', ')}`,
  );
  requireCondition(
    shape.unsafeEntries.length === 0,
    E207_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
    `unsafe entries: ${shape.unsafeEntries.join(', ')}`,
  );
}

export function verifyExpectedOutputs(
  directory,
  expectedTexts,
  expectedBuffers,
) {
  const shape = inspectOutputDirectory(directory);
  requireCondition(
    shape.exists,
    E207_ERROR_CODES.READBACK_INCOMPLETE,
    `missing output directory: ${shape.directory}`,
  );
  rejectUnsafeOutputShape(shape);
  requireCondition(
    shape.missingExpectedEntries.length === 0,
    E207_ERROR_CODES.READBACK_INCOMPLETE,
    `missing: ${shape.missingExpectedEntries.join(', ')}`,
  );
  requireCondition(
    shape.entries.length === OUTPUT_NAMES.length,
    E207_ERROR_CODES.READBACK_INCOMPLETE,
    `entry count ${shape.entries.length}`,
  );
  const entries = [];
  for (const name of OUTPUT_NAMES) {
    const filePath = path.join(directory, name);
    const buffer = fs.readFileSync(filePath);
    const expected = expectedBuffers.get(name);
    requireCondition(
      buffer.equals(expected),
      E207_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
      `${name} byte mismatch`,
    );
    requireCondition(
      buffer.toString('utf8') === expectedTexts.get(name),
      E207_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
      `${name} text mismatch`,
    );
    entries.push({
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
    });
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

function assertManagedSibling(targetPath, parentDirectory, prefix) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedParent = path.resolve(parentDirectory);
  requireCondition(
    path.dirname(resolvedTarget) === resolvedParent
      && path.basename(resolvedTarget).startsWith(prefix),
    E207_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
    `unsafe managed path: ${resolvedTarget}`,
  );
}

function safeRemoveManagedDirectory(targetPath, parentDirectory, prefix) {
  if (!fs.existsSync(targetPath)) return;
  assertManagedSibling(targetPath, parentDirectory, prefix);
  fs.rmSync(targetPath, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}

export function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e207-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e207-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = path.join(
    parentDirectory,
    `${outputBaseName}.gayax-e207-backup-${process.pid}-${Date.now()}`,
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  try {
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(stageDirectory, name),
        built.expectedBuffers.get(name),
      );
    }
    verifyExpectedOutputs(
      stageDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const initialShape = inspectOutputDirectory(resolvedOutput);
    rejectUnsafeOutputShape(initialShape);
    if (initialShape.exists) {
      requireCondition(
        !fs.existsSync(backupDirectory),
        E207_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
        'backup collision',
      );
      fs.renameSync(resolvedOutput, backupDirectory);
      movedExisting = true;
    }
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    committed = true;
    if (movedExisting) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch {
        committed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      fs.renameSync(backupDirectory, resolvedOutput);
      movedExisting = false;
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting) {
      safeRemoveManagedDirectory(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
    }
  }
}

export function writeReportAtomically(reportPath, expectedReportBuffer) {
  const resolvedReport = path.resolve(reportPath);
  const parentDirectory = path.dirname(resolvedReport);
  const baseName = path.basename(resolvedReport);
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stagePath = path.join(
    parentDirectory,
    `.gayax-e207-report-stage-${process.pid}-${Date.now()}-${baseName}`,
  );
  const backupPath = path.join(
    parentDirectory,
    `.gayax-e207-report-backup-${process.pid}-${Date.now()}-${baseName}`,
  );
  let movedExisting = false;
  let movedStage = false;
  try {
    fs.writeFileSync(stagePath, expectedReportBuffer);
    if (fs.existsSync(resolvedReport)) {
      const stat = fs.lstatSync(resolvedReport);
      requireCondition(
        stat.isFile() && !stat.isSymbolicLink(),
        E207_ERROR_CODES.REPORT_MISMATCH,
        `${resolvedReport} must be a regular non-symlink file`,
      );
      fs.renameSync(resolvedReport, backupPath);
      movedExisting = true;
    }
    fs.renameSync(stagePath, resolvedReport);
    movedStage = true;
    const readback = fs.readFileSync(resolvedReport);
    requireCondition(
      readback.equals(expectedReportBuffer),
      E207_ERROR_CODES.REPORT_MISMATCH,
      `${resolvedReport} readback mismatch`,
    );
    if (movedExisting) fs.rmSync(backupPath, { force: true });
  } catch (error) {
    if (movedStage && fs.existsSync(resolvedReport)) {
      fs.rmSync(resolvedReport, { force: true });
    }
    if (movedExisting && !fs.existsSync(resolvedReport)) {
      fs.renameSync(backupPath, resolvedReport);
    }
    throw error;
  } finally {
    if (fs.existsSync(stagePath)) fs.rmSync(stagePath, { force: true });
    if (fs.existsSync(backupPath)) fs.rmSync(backupPath, { force: true });
  }
}

export function verifyReportCopy(reportPath, expectedReportBuffer) {
  const resolved = path.resolve(reportPath);
  requireCondition(
    fs.existsSync(resolved),
    E207_ERROR_CODES.REPORT_MISSING,
    resolved,
  );
  const stat = fs.lstatSync(resolved);
  requireCondition(
    stat.isFile() && !stat.isSymbolicLink(),
    E207_ERROR_CODES.REPORT_MISMATCH,
    `${resolved} must be a regular non-symlink file`,
  );
  const actual = fs.readFileSync(resolved);
  requireCondition(
    actual.equals(expectedReportBuffer),
    E207_ERROR_CODES.REPORT_MISMATCH,
    `${resolved} differs from output/report.md`,
  );
  return artifactIdentity('external/report.md', actual);
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E207Error(
    E207_ERROR_CODES.UNSUPPORTED_ARGUMENTS,
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E207_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E207_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const reportPath = process.env.GAYAX_E207_REPORT_PATH
      ? path.resolve(process.env.GAYAX_E207_REPORT_PATH)
      : path.join(REPO_ROOT, ...REPORT_RELATIVE_PATH.split('/'));
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E207Error(
        E207_ERROR_CODES.READBACK_INCOMPLETE,
        JSON.stringify(initialShape),
      );
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
      writeReportAtomically(
        reportPath,
        built.expectedBuffers.get('report.md'),
      );
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const reportCopy = verifyReportCopy(
      reportPath,
      built.expectedBuffers.get('report.md'),
    );
    const outputIdentity = Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        artifactIdentity(
          `${OUTPUT_LOGICAL_ROOT}/${name}`,
          built.expectedBuffers.get(name),
        ),
      ]),
    );
    const result = {
      mode: writeMode ? 'write' : 'readback',
      evidenceId: ROUND.evidenceId,
      parentEvidenceIds: [...ROUND.parentEvidenceIds],
      round: ROUND.round,
      issue: ROUND.issue,
      issueMappingStatus: ROUND.issueMappingStatus,
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      staticOnly: true,
      runtimeClaim: false,
      assertions: {
        total: built.assertions.length,
        passed: built.assertions.filter((entry) => entry.pass).length,
        failed: built.assertions.filter((entry) => !entry.pass).length,
        ids: built.assertions.map((entry) => entry.id),
      },
      readback: {
        checked: readback.checked,
        matched: readback.matched,
        entries: readback.entries,
        manifestSelfExcluded: true,
      },
      report: {
        path: REPORT_RELATIVE_PATH,
        externalCopyVerified: true,
        externalCopy: reportCopy,
      },
      files: outputIdentity,
      manifest: {
        bytes: outputIdentity['manifest.json'].bytes,
        lines: outputIdentity['manifest.json'].lines,
        sha256: outputIdentity['manifest.json'].sha256,
      },
      totals: built.totals,
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E207Error) {
      process.stderr.write(`${error.name}: ${error.message}\n`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  const scriptPath = path.resolve(SCRIPT_PATH);
  const entryPath = path.resolve(process.argv[1]);
  return process.platform === 'win32'
    ? scriptPath.toLowerCase() === entryPath.toLowerCase()
    : scriptPath === entryPath;
}

if (isDirectExecution()) {
  runMain();
}
