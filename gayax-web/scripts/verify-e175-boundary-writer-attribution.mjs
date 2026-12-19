#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decodeTerrainPatch } from '../public/terrain-patch-codec.js';
import {
  composeClientTerrain,
  parseClientTerrainChunkName,
} from '../src/client-terrain-format.js';
import { decodeTerrainHeights } from '../src/terrain-format.js';
import { getTerrain } from '../src/terrain.js';
import { buildTerrainPatch } from '../src/terrain-patches.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

export const SCHEMA_VERSION = 1;

export const ROUND = Object.freeze({
  date: '2026-12-20',
  index: 154,
  evidenceId: 'E175',
  routeKey: 'R154E175',
  primaryRoutes: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-boundary-attribution-closed-provenance-open',
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  pixelVerified: false,
  networkAccess: false,
  sshAccess: false,
  dbAccess: false,
  vmOrGuiInvocation: false,
  serviceStartStop: false,
  injectionOrCapture: false,
  originalCodeExecution: false,
  productCodeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
});

const SOURCE_ZONE_IDS = Object.freeze([
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410,
]);
const TARGET_ZONE_ID = 499;
const WORLD_SCALE = 5;
const TILE_FUSE_SIZE = 1.5625;

const HEIGHT_SOURCE_PINS = Object.freeze({
  400: [821_762, '2a885d0853df5a66fe70e40f24410b46449290ec21ff1c549118ca39f71aa559'],
  401: [821_762, '5470c3cc47cf8daebca7ced7f63c5f2ab167e2f42e233b1bfd4b762321e404d2'],
  402: [821_762, '2e54337750dca0e881bc0b36582cad4fa4a332350eace29fa20fe6bef2bb0e88'],
  403: [821_762, '0942e6c837bf1a20fd147f09457379d5654085640a98f870be0326894808bbf1'],
  404: [821_762, '2e2542e96c9992d9050e36ea735d033614c00af37946264c44f596ced07d3890'],
  405: [821_762, '108ea10546cdc0ea665780331ff0c10fbbb7e7d36d75c33f4ace4a546a9fa5c9'],
  406: [821_762, '6a176c2deb41b70210bc67e83a62cd0a38b42c735519d7781c95b031143ac58d'],
  407: [821_762, '2f467a82588dca91761dbe6b3ce24741e59727a2d59873905e8c0515b6474c5b'],
  408: [821_762, 'ab2ed3bebf8867f307a423db9ac2343dbfd7d3dd985aced07ca980a66deb498d'],
  409: [821_762, '676d950ea43396cbb07deec9b942037d4138d18357d0ccdb6aef3e9a9739efed'],
  410: [821_762, '450e0f8037d28192ab614a87bf3944f63f3e70ace9fc6afbcb673be8115146e1'],
  499: [18_034_434, '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e'],
});

const TINFO_SOURCE_PINS = Object.freeze({
  400: [409_600, '91edec045e8a1e21837ad1ad9bba0856e184e3f3b4b390dafd1ea0834c097b2c'],
  401: [409_600, '1a5c8298b057a36e45c8454c579fbe0908e93547d25a50bdff96c70f0d4f36b9'],
  402: [409_600, '7551752a318fbcac68afd01c2574c84ec944e73914e6d97802dee2ce0f1bff22'],
  403: [409_600, '8ab3025e0035a5b5f6e524cac3bb5dbc29b8ac0436a9461144a4d3309ebfb0f0'],
  404: [409_600, 'fedb144f6fda9e2529b33fdab71c4c5c264d375c15451a1f9e63a9c99f290a2c'],
  405: [409_600, '27fd73f6b72ce5aced218feb64a30594fc1d2f7ff7e067834cfe3334359ebb24'],
  406: [409_600, 'bf5d764f9e72e847fd5ddb26004c39bf86d31e94bf8d8fd0ea62575c69733cf7'],
  407: [409_600, 'c41528cf78af8a86bf22c41e3c4ba10ef79c1902a776d226dea30c3df5eea69a'],
  408: [409_600, 'aea1c6e4fe27bb07f36a83ae56517ac0df9fd01450a9e8b351126391ed5cc2f2'],
  409: [409_600, 'dd6bae1af7c2dea78124ec24b6226f0b2c18df797e747e83be17dee9f5575341'],
  410: [409_600, 'dae1fb4274786d4751099ff49b331c71c9c2d1098f59f46d6013a2ea7ab7bd8d'],
  499: [9_011_200, 'eadac16d76de87d8dc64564e27425bc0bf7920cffd14a29a1d1bc5e01f3ea887'],
});

function rawInputSpec(kind, zoneId) {
  const [bytes, sha256Value] = kind === 'height'
    ? HEIGHT_SOURCE_PINS[zoneId]
    : TINFO_SOURCE_PINS[zoneId];
  const name = `${kind}${zoneId}.raw`;
  const role = zoneId === TARGET_ZONE_ID
    ? `fused-zone${TARGET_ZONE_ID}-${kind}`
    : `source-zone${zoneId}-${kind}`;
  return Object.freeze({
    id: `${kind}${zoneId}`,
    role,
    logicalPath: `server/home/game/newworld/zoned/${name}`,
    fallbackLogicalPath: `gayax-web/imports/gayax-server/zoned/${name}`,
    serverRelative: Object.freeze(['game', 'newworld', 'zoned', name]),
    bytes,
    sha256: sha256Value,
  });
}

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'content',
    role: 'frozen-server-content-and-zone-bounds',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  }),
  Object.freeze({
    id: 'terrainMetadata',
    role: 'frozen-server-terrain-metadata',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231_287,
    sha256: '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  }),
  Object.freeze({
    id: 'zone400Grs',
    role: 'original-client-zone400-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/400.grs',
    bytes: 8_481_489,
    sha256: '1fc0bdd677bd6b3c82c7c52da88ddf1954f2d91f6d09cf150cf000e4ed3c7bb7',
  }),
  Object.freeze({
    id: 'zone410Grs',
    role: 'original-client-zone410-grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/410.grs',
    bytes: 7_786_989,
    sha256: '0c8a80e540cc63da3aac9f2adf2b27e64fff6eca8c028aa03f14f419ad08c523',
  }),
  ...SOURCE_ZONE_IDS.map((zoneId) => rawInputSpec('height', zoneId)),
  rawInputSpec('height', TARGET_ZONE_ID),
  ...SOURCE_ZONE_IDS.map((zoneId) => rawInputSpec('tinfo', zoneId)),
  rawInputSpec('tinfo', TARGET_ZONE_ID),
  Object.freeze({
    id: 'fusezone',
    role: 'canonical-server-fusezone-elf32',
    logicalPath: 'server/home/game/newworld/zoned/fusezone',
    serverRelative: Object.freeze(['game', 'newworld', 'zoned', 'fusezone']),
    bytes: 228_571,
    sha256: '408819672f808714f4ebf519ca090d07845186db0ee5766e65304a77b7a0f179',
  }),
  Object.freeze({
    id: 'fusespawn',
    role: 'canonical-server-fusespawn-elf32',
    logicalPath: 'server/home/game/newworld/zoned/fusespawn',
    serverRelative: Object.freeze(['game', 'newworld', 'zoned', 'fusespawn']),
    bytes: 228_636,
    sha256: '3424b62bc1fbfeeaa86b14602bb43831ac7ce75a7bde357fbb94c1a47a34e544',
  }),
  Object.freeze({
    id: 'fuseScript',
    role: 'archived-server-fuse-command-script',
    logicalPath: 'server/home/game/newworld/zoned/fuse',
    serverRelative: Object.freeze(['game', 'newworld', 'zoned', 'fuse']),
    bytes: 266,
    sha256: '040766fd6de2acfa11ba506e45d4025cb729f9f88eaf901d2b3ad90d5099d4db',
  }),
  Object.freeze({
    id: 'fuse499Output',
    role: 'archived-fuse499-console-output',
    logicalPath: 'server/home/game/newworld/zoned/fuse499.out',
    serverRelative: Object.freeze(['game', 'newworld', 'zoned', 'fuse499.out']),
    bytes: 1_932_358,
    sha256: '973eda784256ce94463487cac49a87e5a093c4cb6371bb072d8c58eb23027d79',
  }),
  Object.freeze({
    id: 'serverMakefile',
    role: 'archived-server-zoned-makefile',
    logicalPath: 'server/home/game/newworld/zoned/Makefile',
    serverRelative: Object.freeze(['game', 'newworld', 'zoned', 'Makefile']),
    bytes: 27_693,
    sha256: '320f5cb02881f7f80a705de7d9d17a8fac1010e566399605ed430c8d0b9f4574',
  }),
  Object.freeze({
    id: 'fusezonePseudocode',
    role: 'archived-fusezone-ghidra-pseudocode',
    logicalPath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/fusezone.pseudocode.c',
    bytes: 410_033,
    sha256: '19cdf7d95b57fba921489180f298fad40d4329b1f6f929507504276aa54c994e',
  }),
  Object.freeze({
    id: 'fusezoneAssembly',
    role: 'archived-fusezone-ghidra-assembly',
    logicalPath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/fusezone.assembly.txt',
    bytes: 1_167_465,
    sha256: '73e07f2402110eab1f03d229b4e42720e2f6c481859ddc11dbf702977911c672',
  }),
  Object.freeze({
    id: 'fusezoneFunctions',
    role: 'archived-fusezone-function-table',
    logicalPath: 'gayax-web/output/reverse-map-grs-authority/ghidra/decompiled/fusezone.functions.tsv',
    bytes: 21_243,
    sha256: 'a223e18007b9c69238a48bdaab8b22cd937833d8580dbf0668370ff317e41093',
  }),
]);

export const INPUT_SPEC_BY_ID = Object.freeze(
  Object.fromEntries(INPUT_SPECS.map((spec) => [spec.id, spec])),
);

export const FUSE_EXPECTED = Object.freeze({
  commandZones: SOURCE_ZONE_IDS,
  targetZoneId: TARGET_ZONE_ID,
  heightRows: 2817,
  heightColumns: 3201,
  tinfoRows: 2816,
  tinfoColumns: 3200,
  heightTileFloat: 1.5625,
  heightCoordinateDivisor: 5,
  tinfoCoordinateDivisor: 5,
  heightTileImmediateHex: 'c785bcfaffff0000c83f',
  tinfoTileImmediateHex: 'c785bcfaffff0000c83f',
  heightFiveReferenceHex: 'dd05c8a80508',
  tinfoFiveReferenceHex: 'dd0530a90508',
  fiveReferenceCount: 8,
  heightOffsets: Object.freeze([
    Object.freeze({ zoneId: 400, offsetX: 1280, offsetY: 1536 }),
    Object.freeze({ zoneId: 401, offsetX: 0, offsetY: 2816 }),
    Object.freeze({ zoneId: 402, offsetX: 0, offsetY: 2176 }),
    Object.freeze({ zoneId: 403, offsetX: 640, offsetY: 1920 }),
    Object.freeze({ zoneId: 404, offsetX: 640, offsetY: 1280 }),
    Object.freeze({ zoneId: 405, offsetX: 768, offsetY: 640 }),
    Object.freeze({ zoneId: 406, offsetX: 1408, offsetY: 640 }),
    Object.freeze({ zoneId: 407, offsetX: 1920, offsetY: 1856 }),
    Object.freeze({ zoneId: 408, offsetX: 2560, offsetY: 2176 }),
    Object.freeze({ zoneId: 409, offsetX: 2560, offsetY: 1536 }),
    Object.freeze({ zoneId: 410, offsetX: 1280, offsetY: 2176 }),
  ]),
  tinfoOffsets: Object.freeze([
    Object.freeze({ zoneId: 400, offsetX: 1280, offsetY: 1535 }),
    Object.freeze({ zoneId: 401, offsetX: 0, offsetY: 2815 }),
    Object.freeze({ zoneId: 402, offsetX: 0, offsetY: 2175 }),
    Object.freeze({ zoneId: 403, offsetX: 640, offsetY: 1919 }),
    Object.freeze({ zoneId: 404, offsetX: 640, offsetY: 1279 }),
    Object.freeze({ zoneId: 405, offsetX: 768, offsetY: 639 }),
    Object.freeze({ zoneId: 406, offsetX: 1408, offsetY: 639 }),
    Object.freeze({ zoneId: 407, offsetX: 1920, offsetY: 1855 }),
    Object.freeze({ zoneId: 408, offsetX: 2560, offsetY: 2175 }),
    Object.freeze({ zoneId: 409, offsetX: 2560, offsetY: 1535 }),
    Object.freeze({ zoneId: 410, offsetX: 1280, offsetY: 2175 }),
  ]),
});

export const BOUNDARY_EXPECTED = Object.freeze({
  targetHeightRawRow: 1280,
  targetHeightDecodedRow: 1536,
  targetHeightGridY: 1536,
  targetHeightZoneLocalY: 12000,
  targetHeightWorldY: 25000,
  targetHeightClientY: 500000,
  centralHeightXStartInclusive: 1280,
  centralHeightXEndInclusive: 1920,
  centralTinfoXStartInclusive: 1280,
  centralTinfoXEndExclusive: 1920,
  composedZone400Row: 640,
  composedZone410Row: 0,
  diffCount: 109,
  exactInSpan: 10,
  diffXStart: 514,
  diffXEnd: 632,
  equalXStart: 582,
  equalXEnd: 591,
  diffSumAbs: 7542,
  diffSignedSum400Minus410: -1598,
  diffMinAbs: 2,
  diffMaxAbs: 200,
  globalXStartInclusive: 1794,
  globalXEndInclusive: 1912,
  worldXStart: 14015.625,
  worldXEnd: 14937.5,
  clientXStart: 280312.5,
  clientXEnd: 298750,
  targetHeightRawByteStart: 8_198_148,
  targetHeightRawByteEndInclusive: 8_198_385,
  height410RawByteStart: 821_508,
  height410RawByteEndInclusive: 821_745,
  height400RawByteStart: 1_028,
  height400RawByteEndInclusive: 1_265,
  grs410FullExact: 404_694,
  grs410FullDifferent: 6_187,
  grs410FullSumAbs: 738_764,
  grs410FullMaxAbs: 390,
  grs410ServerGreater: 5_722,
  grs410ServerLess: 465,
  grs410MeanAbs: 1.7979999075158015,
  grs410MinSigned: -134,
  grs410MaxSigned: 390,
  patch2316Sha256: 'e9b822440d5ee9ffbdf74d86605733146ed2cf56efd20a20cccb92d6a3ffc30f',
  patch2824Sha256: '7034e860ece4bca6c827f1a5db7e19eb18cb6ec3079016eedff9708358af3e81',
  patch2924Sha256: 'd7e2c9009fa7533e362fc3a4a4077b3f168f3a5f95e7c8759d832456948b6d0e',
});

const MODULE_PATH = fileURLToPath(import.meta.url);
const WEB_ROOT = path.resolve(path.dirname(MODULE_PATH), '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');
const SERVER_ROOT = process.env.GAYAX_E175_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E175_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function hex(value, width = 8) {
  return `0x${Number(value).toString(16).padStart(width, '0')}`;
}

function canonicalize(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map((entry) => canonicalize(entry));
  if (typeof value !== 'object') return String(value);
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, canonicalize(entry)]),
  );
}

export function stablePrettyJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

export class EvidenceIntegrityError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'EvidenceIntegrityError';
    this.code = 'EVIDENCE_INPUT_MISMATCH';
    this.details = details;
  }
}

export function assertPinnedInput(id, buffer) {
  const spec = INPUT_SPEC_BY_ID[id];
  if (!spec) {
    throw new EvidenceIntegrityError(`Unknown input id: ${id}`, { id });
  }
  if (!Buffer.isBuffer(buffer)) {
    throw new EvidenceIntegrityError(`Input ${id} must be a Buffer`, { id });
  }
  if (buffer.length !== spec.bytes) {
    throw new EvidenceIntegrityError(
      `Input ${id} length mismatch: ${buffer.length} !== ${spec.bytes}`,
      {
        id,
        expectedBytes: spec.bytes,
        observedBytes: buffer.length,
      },
    );
  }
  const digest = sha256(buffer);
  if (digest !== spec.sha256) {
    throw new EvidenceIntegrityError(
      `Input ${id} SHA-256 mismatch: ${digest} !== ${spec.sha256}`,
      {
        id,
        expectedSha256: spec.sha256,
        observedSha256: digest,
      },
    );
  }
  return {
    id,
    logicalPath: spec.logicalPath,
    bytes: buffer.length,
    sha256: digest,
    role: spec.role,
  };
}

function resolveInputPath(spec) {
  if (spec.serverRelative) {
    const primary = path.join(SERVER_ROOT, ...spec.serverRelative);
    if (fs.existsSync(primary)) return primary;
    if (spec.fallbackLogicalPath) {
      return path.join(REPO_ROOT, ...spec.fallbackLogicalPath.split('/'));
    }
  }
  return path.join(REPO_ROOT, ...spec.logicalPath.split('/'));
}

function readInputBuffer(spec, overrides) {
  if (Object.hasOwn(overrides, spec.id)) {
    return overrides[spec.id];
  }
  const filePath = resolveInputPath(spec);
  if (!fs.existsSync(filePath)) {
    throw new EvidenceIntegrityError(`Missing input ${spec.id}`, {
      id: spec.id,
      logicalPath: spec.logicalPath,
    });
  }
  return fs.readFileSync(filePath);
}

export function parseElf32(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 52) {
    throw new Error('ELF32 buffer is too small');
  }
  if (!buffer.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))) {
    throw new Error('missing ELF magic');
  }
  if (buffer[4] !== 1 || buffer[5] !== 1) {
    throw new Error('expected little-endian ELF32');
  }
  const machine = buffer.readUInt16LE(18);
  const entry = buffer.readUInt32LE(24);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    programHeaders.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }
  const rawSections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    rawSections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const readCString = (base, offset) => {
    let end = offset;
    while (end < buffer.length && buffer[end] !== 0) end += 1;
    return buffer.subarray(offset, end).toString('latin1');
  };
  const sectionNameTable = rawSections[sectionNameIndex];
  const sections = rawSections.map((section) => ({
    ...section,
    name: readCString(sectionNameTable.fileOffset, sectionNameTable.fileOffset + section.nameOffset),
  }));
  const symbolTable = sections.find((section) => section.type === 2);
  if (!symbolTable) throw new Error('ELF32 symbol table not found');
  const stringTable = sections[symbolTable.link];
  const symbols = [];
  for (
    let offset = symbolTable.fileOffset;
    offset < symbolTable.fileOffset + symbolTable.size;
    offset += 16
  ) {
    const nameOffset = buffer.readUInt32LE(offset);
    symbols.push({
      name: readCString(stringTable.fileOffset, stringTable.fileOffset + nameOffset),
      value: buffer.readUInt32LE(offset + 4),
      size: buffer.readUInt32LE(offset + 8),
      info: buffer[offset + 12],
      other: buffer[offset + 13],
      sectionIndex: buffer.readUInt16LE(offset + 14),
    });
  }
  return {
    machine,
    entry,
    programHeaders,
    sections,
    symbols,
  };
}

export function resolveElfVa(elf, virtualAddress) {
  for (const segment of elf.programHeaders) {
    if (
      segment.type === 1
      && virtualAddress >= segment.virtualAddress
      && virtualAddress < segment.virtualAddress + segment.fileSize
    ) {
      return segment.fileOffset + virtualAddress - segment.virtualAddress;
    }
  }
  throw new Error(`No ELF segment maps ${hex(virtualAddress)}`);
}

function readElfBytes(buffer, elf, virtualAddress, length) {
  const offset = resolveElfVa(elf, virtualAddress);
  return buffer.subarray(offset, offset + length);
}

function symbolByName(elf, name) {
  return elf.symbols.find((symbol) => symbol.name === name) ?? null;
}

function scanDirectCalls(buffer, elf, symbol, targetNames) {
  const targets = new Map(
    targetNames
      .map((name) => symbolByName(elf, name))
      .filter(Boolean)
      .map((target) => [target.value, target.name]),
  );
  const fileOffset = resolveElfVa(elf, symbol.value);
  const calls = [];
  for (let delta = 0; delta <= symbol.size - 5; delta += 1) {
    if (buffer[fileOffset + delta] !== 0xe8) continue;
    const callVa = symbol.value + delta;
    const targetVa = callVa + 5 + buffer.readInt32LE(fileOffset + delta + 1);
    if (!targets.has(targetVa)) continue;
    calls.push({
      callVa,
      callVaHex: hex(callVa),
      bytesHex: buffer
        .subarray(fileOffset + delta, fileOffset + delta + 5)
        .toString('hex'),
      targetVa,
      targetVaHex: hex(targetVa),
      targetName: targets.get(targetVa),
    });
  }
  return calls;
}

function countBytePattern(buffer, patternHex) {
  const pattern = Buffer.from(patternHex, 'hex');
  let count = 0;
  let cursor = 0;
  while (cursor <= buffer.length - pattern.length) {
    const found = buffer.indexOf(pattern, cursor);
    if (found === -1) break;
    count += 1;
    cursor = found + 1;
  }
  return count;
}

export function parseClientZoneGrs(buffer) {
  const index = readGrsIndex(buffer);
  const keyStream = createKeyStream();
  const counts = {};
  let parsedEntries = 0;
  const terrainChunks = [];
  for (const entry of index.entries) {
    const parsed = parseClientTerrainChunkName(entry.name);
    if (!parsed) continue;
    parsedEntries += 1;
    counts[parsed.kind] = (counts[parsed.kind] ?? 0) + 1;
    if (!['h', 'w', 't', 'lay'].includes(parsed.kind)) continue;
    terrainChunks.push({
      ...parsed,
      name: entry.name,
      data: decodeGrsResource(buffer, index, entry, keyStream),
    });
  }
  return {
    index,
    counts,
    parsedEntries,
    terrainChunks,
    composed: composeClientTerrain(terrainChunks),
  };
}

function zoneBoundsById(content) {
  const bounds = new Map();
  for (const zoneId of [...SOURCE_ZONE_IDS, TARGET_ZONE_ID]) {
    const zone = content.zones.find((entry) => String(entry.id) === String(zoneId));
    if (!zone?.server?.bounds) {
      throw new Error(`Missing ZoneData bounds for zone ${zoneId}`);
    }
    bounds.set(zoneId, zone.server.bounds);
  }
  return bounds;
}

function computeOffsets(bounds) {
  const target = bounds.get(TARGET_ZONE_ID);
  const heightOffsets = [];
  const tinfoOffsets = [];
  for (const zoneId of SOURCE_ZONE_IDS) {
    const source = bounds.get(zoneId);
    heightOffsets.push({
      zoneId,
      offsetX: Math.round(
        ((source.minX / WORLD_SCALE) - (target.minX / WORLD_SCALE))
          / TILE_FUSE_SIZE,
      ),
      offsetY: Math.round(
        ((source.maxY / WORLD_SCALE) - (target.minY / WORLD_SCALE))
          / TILE_FUSE_SIZE,
      ),
    });
    tinfoOffsets.push({
      zoneId,
      offsetX: Math.round(
        ((source.minX / WORLD_SCALE) - (target.minX / WORLD_SCALE))
          / TILE_FUSE_SIZE,
      ),
      offsetY: Math.round(
        (((source.maxY / WORLD_SCALE) - 1) - (target.minY / WORLD_SCALE))
          / TILE_FUSE_SIZE,
      ),
    });
  }
  return { heightOffsets, tinfoOffsets };
}

export function reconstructHeight499(buffers, heightOffsets, order = SOURCE_ZONE_IDS) {
  const offsets = new Map(heightOffsets.map((entry) => [entry.zoneId, entry]));
  const output = Buffer.alloc(FUSE_EXPECTED.heightColumns * FUSE_EXPECTED.heightRows * 2);
  for (const zoneId of order) {
    const source = buffers[`height${zoneId}`];
    const placement = offsets.get(zoneId);
    for (let sourceRow = 0; sourceRow < 641; sourceRow += 1) {
      const internalRow = placement.offsetY - sourceRow;
      if (internalRow < 0 || internalRow >= FUSE_EXPECTED.heightRows) {
        throw new RangeError(`height row out of range: Zone ${zoneId}, row ${sourceRow}`);
      }
      const outputRow = FUSE_EXPECTED.heightRows - 1 - internalRow;
      source.copy(
        output,
        (outputRow * FUSE_EXPECTED.heightColumns + placement.offsetX) * 2,
        sourceRow * 641 * 2,
        (sourceRow + 1) * 641 * 2,
      );
    }
  }
  return output;
}

export function reconstructTinfo499(buffers, tinfoOffsets, order = SOURCE_ZONE_IDS) {
  const offsets = new Map(tinfoOffsets.map((entry) => [entry.zoneId, entry]));
  const output = Buffer.alloc(
    FUSE_EXPECTED.tinfoColumns * FUSE_EXPECTED.tinfoRows,
    0x80,
  );
  for (const zoneId of order) {
    const source = buffers[`tinfo${zoneId}`];
    const placement = offsets.get(zoneId);
    for (let sourceRow = 0; sourceRow < 640; sourceRow += 1) {
      const internalRow = placement.offsetY - sourceRow;
      if (internalRow < 0 || internalRow >= FUSE_EXPECTED.tinfoRows) {
        throw new RangeError(`tinfo row out of range: Zone ${zoneId}, row ${sourceRow}`);
      }
      const outputRow = FUSE_EXPECTED.tinfoRows - 1 - internalRow;
      source.copy(
        output,
        outputRow * FUSE_EXPECTED.tinfoColumns + placement.offsetX,
        sourceRow * 640,
        (sourceRow + 1) * 640,
      );
    }
  }
  return output;
}

function rowWriters(offsets, targetRows, internalRow, sourceSpan, targetXStart, targetXEndExclusive) {
  const writers = [];
  offsets.forEach((placement, order) => {
    const sourceRow = placement.offsetY - internalRow;
    if (sourceRow < 0 || sourceRow >= sourceSpan) return;
    const xStart = placement.offsetX;
    const xEndExclusive = placement.offsetX + sourceSpan;
    const intersectionStart = Math.max(xStart, targetXStart);
    const intersectionEndExclusive = Math.min(xEndExclusive, targetXEndExclusive);
    writers.push({
      zoneId: placement.zoneId,
      order,
      sourceRow,
      sourceXRange: [xStart, xEndExclusive],
      intersectsCentral: intersectionStart < intersectionEndExclusive,
      intersectionRange: intersectionStart < intersectionEndExclusive
        ? [intersectionStart, intersectionEndExclusive]
        : null,
    });
  });
  const lastWriterByColumn = new Array(targetXEndExclusive - targetXStart).fill(null);
  for (const writer of writers) {
    if (!writer.intersectsCentral) continue;
    const [start, endExclusive] = writer.intersectionRange;
    for (let x = start; x < endExclusive; x += 1) {
      lastWriterByColumn[x - targetXStart] = writer.zoneId;
    }
  }
  const distinctLastWriters = [...new Set(lastWriterByColumn.filter((entry) => entry !== null))];
  return {
    targetRows,
    internalRow,
    writers,
    centralWriters: writers.filter((entry) => entry.intersectsCentral),
    distinctLastWriters,
    lastWriterByColumn,
  };
}

function compareHeightRows(
  left,
  leftRow,
  leftWidth,
  leftXStart,
  right,
  rightRow,
  rightWidth,
  rightXStart,
  xCount = 641,
) {
  let exact = 0;
  let different = 0;
  let sumAbs = 0;
  let signedSumLeftMinusRight = 0;
  let minAbs = Number.POSITIVE_INFINITY;
  let maxAbs = 0;
  let leftGreater = 0;
  let leftLess = 0;
  const diffColumns = [];
  const equalColumns = [];
  for (let offset = 0; offset < xCount; offset += 1) {
    const leftColumn = leftXStart + offset;
    const rightColumn = rightXStart + offset;
    const leftValue = left.readUInt16LE(
      (leftRow * leftWidth + leftColumn) * 2,
    );
    const rightValue = right.readUInt16LE(
      (rightRow * rightWidth + rightColumn) * 2,
    );
    const difference = leftValue - rightValue;
    if (difference === 0) {
      equalColumns.push(offset);
      exact += 1;
      continue;
    }
    different += 1;
    sumAbs += Math.abs(difference);
    signedSumLeftMinusRight += difference;
    minAbs = Math.min(minAbs, Math.abs(difference));
    maxAbs = Math.max(maxAbs, Math.abs(difference));
    if (difference > 0) leftGreater += 1;
    else leftLess += 1;
    diffColumns.push(offset);
  }
  return {
    total: xCount,
    exact,
    different,
    sumAbs,
    signedSumLeftMinusRight,
    minAbs: Number.isFinite(minAbs) ? minAbs : null,
    maxAbs,
    leftGreater,
    leftLess,
    diffColumns,
    equalColumns,
  };
}

function compareRawHeightBuffers(
  left,
  leftRow,
  leftWidth,
  leftXStart,
  right,
  rightRow,
  rightWidth,
  rightXStart,
  xCount,
) {
  const rowMetrics = compareHeightRows(
    left,
    leftRow,
    leftWidth,
    leftXStart,
    right,
    rightRow,
    rightWidth,
    rightXStart,
    xCount,
  );
  return {
    total: rowMetrics.total,
    exact: rowMetrics.exact,
    different: rowMetrics.different,
    sumAbs: rowMetrics.sumAbs,
    signedSumLeftMinusRight: rowMetrics.signedSumLeftMinusRight,
    minAbs: rowMetrics.minAbs,
    maxAbs: rowMetrics.maxAbs,
    leftGreater: rowMetrics.leftGreater,
    leftLess: rowMetrics.leftLess,
    diffColumns: rowMetrics.diffColumns,
    equalColumns: rowMetrics.equalColumns,
  };
}

function compareComposedHeightRowToRaw(composedBuffer, composedRow, rawBuffer, rawRow) {
  let exact = 0;
  let different = 0;
  let sumAbs = 0;
  let signedSumComposedMinusRaw = 0;
  let minSigned = Number.POSITIVE_INFINITY;
  let maxSigned = Number.NEGATIVE_INFINITY;
  let maxAbs = 0;
  let rawGreater = 0;
  let rawLess = 0;
  for (let column = 0; column < 641; column += 1) {
    const composedValue = composedBuffer.readUInt16LE(
      (composedRow * 641 + column) * 2,
    );
    const rawValue = rawBuffer.readUInt16LE((rawRow * 641 + column) * 2);
    const serverMinusClient = rawValue - composedValue;
    if (serverMinusClient === 0) {
      exact += 1;
      continue;
    }
    different += 1;
    sumAbs += Math.abs(serverMinusClient);
    signedSumComposedMinusRaw -= serverMinusClient;
    minSigned = Math.min(minSigned, serverMinusClient);
    maxSigned = Math.max(maxSigned, serverMinusClient);
    maxAbs = Math.max(maxAbs, Math.abs(serverMinusClient));
    if (serverMinusClient > 0) rawGreater += 1;
    else rawLess += 1;
  }
  return {
    total: 641,
    exact,
    different,
    sumAbs,
    signedSumComposedMinusRaw,
    minSigned,
    maxSigned,
    maxAbs,
    rawGreater,
    rawLess,
  };
}

function compareClientComposedToServer410(composed410, raw410) {
  let exact = 0;
  let different = 0;
  let sumAbs = 0;
  let maxAbs = 0;
  let serverGreater = 0;
  let serverLess = 0;
  let minSigned = Number.POSITIVE_INFINITY;
  let maxSigned = Number.NEGATIVE_INFINITY;
  for (let row = 0; row < 641; row += 1) {
    for (let column = 0; column < 641; column += 1) {
      const clientValue = composed410.readUInt16LE((row * 641 + column) * 2);
      const serverValue = raw410.readUInt16LE(((640 - row) * 641 + column) * 2);
      const serverMinusClient = serverValue - clientValue;
      if (serverMinusClient === 0) {
        exact += 1;
        continue;
      }
      different += 1;
      sumAbs += Math.abs(serverMinusClient);
      maxAbs = Math.max(maxAbs, Math.abs(serverMinusClient));
      minSigned = Math.min(minSigned, serverMinusClient);
      maxSigned = Math.max(maxSigned, serverMinusClient);
      if (serverMinusClient > 0) serverGreater += 1;
      else serverLess += 1;
    }
  }
  return {
    total: 410_881,
    exact,
    different,
    sumAbs,
    meanAbs: sumAbs / 410_881,
    maxAbs,
    serverGreater,
    serverLess,
    minSigned,
    maxSigned,
  };
}

function compareByteSlices(left, leftOffset, right, rightOffset, length) {
  let equal = 0;
  let different = 0;
  for (let index = 0; index < length; index += 1) {
    if (left[leftOffset + index] === right[rightOffset + index]) equal += 1;
    else different += 1;
  }
  return { length, equal, different };
}

function parseFuseScript(buffer) {
  const lines = buffer.toString('utf8').split(/\r?\n/).filter((line) => line.trim());
  const targetLines = lines.filter((line) => /(?:^|\s)499(?:\s|$)/.test(line));
  const targetLine = targetLines.length === 1 ? targetLines[0].trim() : null;
  const tokens = targetLine
    ? targetLine.split(/\s+/).filter((token) => !token.startsWith('>'))
    : [];
  const parsedZoneTokens = tokens.slice(1).map((token) => Number(token));
  const integerZoneTokens = parsedZoneTokens.filter(Number.isInteger);
  return {
    lineCount: lines.length,
    target500Lines: targetLines.length,
    targetLine,
    executable: tokens[0] ?? null,
    zones: integerZoneTokens.slice(0, -1),
    targetZoneId: integerZoneTokens.at(-1) ?? null,
    redirect: targetLine?.includes('> fuse499.out') ?? false,
  };
}

function parseFuse499Output(buffer) {
  const lines = buffer.toString('utf8').split(/\r?\n/);
  const nonEmpty = lines.filter((line) => line.trim().length > 0);
  const headerMatch = /^nr_zones=(\d+), target_zoneid=(\d+)$/.exec(
    nonEmpty[0]?.trim() ?? '',
  );
  const zones = (nonEmpty[1] ?? '').trim().split(/\s+/)
    .map((token) => Number(token))
    .filter(Number.isInteger);
  const lineCount = lines.length - (lines.at(-1) === '' ? 1 : 0);
  return {
    lineCount,
    header: nonEmpty[0]?.trim() ?? null,
    nrZones: headerMatch ? Number(headerMatch[1]) : null,
    targetZoneId: headerMatch ? Number(headerMatch[2]) : null,
    zones,
    targetZoneMarkerCount: (buffer.toString('latin1').match(/TargetZone /g) ?? []).length,
    offsetMarkerCount: (buffer.toString('latin1').match(/ Zone \d+, offset=\(/g) ?? []).length,
    spawnGroupMarkerCount: (buffer.toString('latin1').match(/SpawnGroup\(/g) ?? []).length,
    npcSpawnMarkerCount: (buffer.toString('latin1').match(/NPCSpawn\(/g) ?? []).length,
  };
}

function parseMakefile(buffer) {
  const text = buffer.toString('latin1');
  return {
    fusezoneObjectRule: /FUSEZONEFILES\s*=\s*fusezone\.o/.test(text),
    fusespawnObjectRule: /FUSESPAWNFILES\s*=\s*fusespawn\.o/.test(text),
    fusezoneTargetSeparate: /^fusezone:\s*\$\(FUSEZONEFILES\)/m.test(text),
    fusespawnTargetSeparate: /^fusespawn:\s*\$\(FUSESPAWNFILES\)/m.test(text),
  };
}

function analyzeFuseBinary(buffer, binaryId) {
  const elf = parseElf32(buffer);
  const isFusezone = binaryId === 'fusezone';
  const expectedSymbols = isFusezone
    ? [
        ['fuse_heightmap', 0x0804af94, 1_876, 'ecdde2c3bf00e3bb0c01f14d8fd72291c27a3f02473da404496434ad5a0e5385'],
        ['fuse_tinfo', 0x0804b6e8, 1_904, '7535625c2fe81e171380f112c7f8e1f210fe9ea1eeb017a67902ae82db8f02f7'],
        ['main', 0x0804be58, 423, 'bbebb73f9ee6b1cbcbb6d49900a7d9bb7b095913a5ec136032d80aa6cfa9b294'],
      ]
    : [
        ['fuse_rail', 0x08049868, 1_562, '46a4400edfa8182459c83b33d045ec83dc5cb9d5ed91842295788b6189cf3497'],
        ['fuse_spawn', 0x0804a8f4, 1_715, '44e7d6e2968dcacfedffd15a51adbd61ca03c9a6c60b5761a957efd82102154c'],
        ['fuse_heightmap', 0x0804afa8, 1_876, 'd0009d9fc8c214f93c4398fb7836b91d93d9b640511ece041d345e6fbb4ea0f8'],
        ['fuse_tinfo', 0x0804b6fc, 1_904, '82612c301b814d7218c6c5bccf23c143187aa9d9f288c850eefbcd8610377463'],
        ['main', 0x0804be6c, 423, '8f90a5339dfdca58a46c21342ae5c17ced426b4e04ae17001a8a230c48cb2ee9'],
      ];
  const symbols = expectedSymbols.map(([name, va, size, digest]) => {
    const symbol = symbolByName(elf, name);
    const fileOffset = symbol ? resolveElfVa(elf, symbol.value) : null;
    const observedSha256 = symbol
      ? sha256(buffer.subarray(fileOffset, fileOffset + symbol.size))
      : null;
    return {
      name,
      expectedVa: hex(va),
      observedVa: symbol ? hex(symbol.value) : null,
      expectedSize: size,
      observedSize: symbol?.size ?? null,
      expectedSha256: digest,
      observedSha256,
    };
  });
  const mainSymbol = symbolByName(elf, 'main');
  const targetNames = isFusezone
    ? ['init_db', 'fuse_heightmap', 'fuse_tinfo']
    : ['init_db', 'fuse_rail', 'fuse_spawn'];
  const calls = mainSymbol
    ? scanDirectCalls(buffer, elf, mainSymbol, targetNames)
    : [];
  const heightCalls = mainSymbol
    ? scanDirectCalls(buffer, elf, mainSymbol, ['fuse_heightmap'])
    : [];
  const tinfoCalls = mainSymbol
    ? scanDirectCalls(buffer, elf, mainSymbol, ['fuse_tinfo'])
    : [];
  return {
    binaryId,
    bytes: buffer.length,
    sha256: sha256(buffer),
    machine: elf.machine,
    entryVa: hex(elf.entry),
    symbols,
    mainDirectCalls: calls,
    mainCallsHeightmap: heightCalls,
    mainCallsTinfo: tinfoCalls,
  };
}

export function verifyE175BoundaryWriterAttribution(options = {}) {
  const overrides = options.inputBuffers ?? {};
  const inputs = [];
  const buffers = {};
  for (const spec of INPUT_SPECS) {
    const buffer = readInputBuffer(spec, overrides);
    const pinned = assertPinnedInput(spec.id, buffer);
    inputs.push({
      ...pinned,
      expectedBytes: spec.bytes,
      expectedSha256: spec.sha256,
      observedBytes: buffer.length,
      observedSha256: pinned.sha256,
    });
    buffers[spec.id] = buffer;
  }
  const checks = [];
  const fixtures = [];

  function check(id, pass, detail = null) {
    const entry = { id, pass: Boolean(pass), detail };
    checks.push(entry);
    return Boolean(pass);
  }

  function fixture(id, pass, detail = null) {
    const entry = { id, pass: Boolean(pass), detail };
    fixtures.push(entry);
    return Boolean(pass);
  }

  const content = JSON.parse(buffers.content.toString('utf8'));
  const terrainMetadata = JSON.parse(buffers.terrainMetadata.toString('utf8'));
  const bounds = zoneBoundsById(content);
  const computedOffsets = computeOffsets(bounds);
  check(
    'bounds.height-offsets',
    JSON.stringify(computedOffsets.heightOffsets)
      === JSON.stringify(FUSE_EXPECTED.heightOffsets),
    computedOffsets.heightOffsets,
  );
  check(
    'bounds.tinfo-offsets',
    JSON.stringify(computedOffsets.tinfoOffsets)
      === JSON.stringify(FUSE_EXPECTED.tinfoOffsets),
    computedOffsets.tinfoOffsets,
  );
  const targetBounds = bounds.get(TARGET_ZONE_ID);
  check(
    'bounds.target-zone499',
    targetBounds.minX === 0
      && targetBounds.minY === 13000
      && targetBounds.maxX === 25000
      && targetBounds.maxY === 35000,
    targetBounds,
  );
  const terrain499 = terrainMetadata.zones.find(
    (entry) => String(entry.id) === String(TARGET_ZONE_ID),
  );
  check(
    'terrain.zone499-dimensions',
    terrain499?.mapWidth === 25000
      && terrain499?.mapHeight === 22000
      && terrain499?.width === 3200
      && terrain499?.height === 2816,
    terrain499 ?? null,
  );

  const fuseScript = parseFuseScript(buffers.fuseScript);
  const fuse499Output = parseFuse499Output(buffers.fuse499Output);
  const makefile = parseMakefile(buffers.serverMakefile);
  check(
    'provenance.fuse-script-target499',
    fuseScript.target500Lines === 1
      && fuseScript.executable === './fusespawn'
      && JSON.stringify(fuseScript.zones) === JSON.stringify(SOURCE_ZONE_IDS)
      && fuseScript.targetZoneId === 499
      && fuseScript.redirect,
    fuseScript,
  );
  check(
    'provenance.fuse499-header',
    fuse499Output.nrZones === 11
      && fuse499Output.targetZoneId === 499
      && JSON.stringify(fuse499Output.zones) === JSON.stringify(SOURCE_ZONE_IDS),
    fuse499Output,
  );
  check(
    'provenance.fuse499-is-spawn-only-output',
    fuse499Output.targetZoneMarkerCount === 0
      && fuse499Output.offsetMarkerCount === 0
      && fuse499Output.spawnGroupMarkerCount > 0
      && fuse499Output.npcSpawnMarkerCount > 0,
    {
      targetZoneMarkerCount: fuse499Output.targetZoneMarkerCount,
      offsetMarkerCount: fuse499Output.offsetMarkerCount,
      spawnGroupMarkerCount: fuse499Output.spawnGroupMarkerCount,
      npcSpawnMarkerCount: fuse499Output.npcSpawnMarkerCount,
    },
  );
  check(
    'provenance.makefile-separate-targets',
    Object.values(makefile).every(Boolean),
    makefile,
  );

  const fusezone = analyzeFuseBinary(buffers.fusezone, 'fusezone');
  const fusespawn = analyzeFuseBinary(buffers.fusespawn, 'fusespawn');
  for (const analysis of [fusezone, fusespawn]) {
    for (const symbol of analysis.symbols) {
      check(
        `elf.${analysis.binaryId}.${symbol.name}`,
        symbol.observedVa === symbol.expectedVa
          && symbol.observedSize === symbol.expectedSize
          && symbol.observedSha256 === symbol.expectedSha256,
        symbol,
      );
    }
  }
  check(
    'elf.fusezone.main-calls-height-tinfo',
    fusezone.mainDirectCalls.length === 3
      && JSON.stringify(fusezone.mainDirectCalls.map((entry) => entry.targetName))
        === JSON.stringify(['init_db', 'fuse_heightmap', 'fuse_tinfo']),
    fusezone.mainDirectCalls,
  );
  check(
    'elf.fusespawn.main-calls-rail-spawn-only',
    fusespawn.mainDirectCalls.length === 3
      && JSON.stringify(fusespawn.mainDirectCalls.map((entry) => entry.targetName))
        === JSON.stringify(['init_db', 'fuse_rail', 'fuse_spawn'])
      && fusespawn.mainCallsHeightmap.length === 0
      && fusespawn.mainCallsTinfo.length === 0,
    {
      directCalls: fusespawn.mainDirectCalls,
      heightCalls: fusespawn.mainCallsHeightmap,
      tinfoCalls: fusespawn.mainCallsTinfo,
    },
  );

  const elfFusezone = parseElf32(buffers.fusezone);
  const heightFiveBytes = readElfBytes(buffers.fusezone, elfFusezone, 0x0805a8c8, 8);
  const tinfoFiveBytes = readElfBytes(buffers.fusezone, elfFusezone, 0x0805a930, 8);
  const heightTileBytes = readElfBytes(buffers.fusezone, elfFusezone, 0x0804afa2, 10);
  const tinfoTileBytes = readElfBytes(buffers.fusezone, elfFusezone, 0x0804b6f6, 10);
  const heightSymbol = symbolByName(elfFusezone, 'fuse_heightmap');
  const tinfoSymbol = symbolByName(elfFusezone, 'fuse_tinfo');
  const heightBody = readElfBytes(
    buffers.fusezone,
    elfFusezone,
    heightSymbol.value,
    heightSymbol.size,
  );
  const tinfoBody = readElfBytes(
    buffers.fusezone,
    elfFusezone,
    tinfoSymbol.value,
    tinfoSymbol.size,
  );
  const constants = {
    height: {
      fiveVa: '0x0805a8c8',
      fiveBytesHex: heightFiveBytes.toString('hex'),
      fiveValue: heightFiveBytes.readDoubleLE(0),
      tileInstructionVa: '0x0804afa2',
      tileInstructionHex: heightTileBytes.toString('hex'),
      tileFloat: heightTileBytes.readFloatLE(6),
      fiveReferencePatternHex: FUSE_EXPECTED.heightFiveReferenceHex,
      fiveReferenceCount: countBytePattern(heightBody, FUSE_EXPECTED.heightFiveReferenceHex),
    },
    tinfo: {
      fiveVa: '0x0805a930',
      fiveBytesHex: tinfoFiveBytes.toString('hex'),
      fiveValue: tinfoFiveBytes.readDoubleLE(0),
      tileInstructionVa: '0x0804b6f6',
      tileInstructionHex: tinfoTileBytes.toString('hex'),
      tileFloat: tinfoTileBytes.readFloatLE(6),
      fiveReferencePatternHex: FUSE_EXPECTED.tinfoFiveReferenceHex,
      fiveReferenceCount: countBytePattern(tinfoBody, FUSE_EXPECTED.tinfoFiveReferenceHex),
    },
  };
  check(
    'fuse.constants-height',
    constants.height.fiveValue === 5
      && constants.height.tileInstructionHex === FUSE_EXPECTED.heightTileImmediateHex
      && constants.height.tileFloat === FUSE_EXPECTED.heightTileFloat
      && constants.height.fiveReferenceCount === FUSE_EXPECTED.fiveReferenceCount,
    constants.height,
  );
  check(
    'fuse.constants-tinfo',
    constants.tinfo.fiveValue === 5
      && constants.tinfo.tileInstructionHex === FUSE_EXPECTED.tinfoTileImmediateHex
      && constants.tinfo.tileFloat === FUSE_EXPECTED.heightTileFloat
      && constants.tinfo.fiveReferenceCount === FUSE_EXPECTED.fiveReferenceCount,
    constants.tinfo,
  );

  const reconstructedHeight = reconstructHeight499(
    buffers,
    computedOffsets.heightOffsets,
  );
  const reconstructedTinfo = reconstructTinfo499(
    buffers,
    computedOffsets.tinfoOffsets,
  );
  const heightByteDiff = compareByteSlices(
    reconstructedHeight,
    0,
    buffers.height499,
    0,
    buffers.height499.length,
  );
  const tinfoByteDiff = compareByteSlices(
    reconstructedTinfo,
    0,
    buffers.tinfo499,
    0,
    buffers.tinfo499.length,
  );
  check(
    'reconstruction.height499-zero-diff',
    reconstructedHeight.equals(buffers.height499),
    heightByteDiff,
  );
  check(
    'reconstruction.tinfo499-zero-diff',
    reconstructedTinfo.equals(buffers.tinfo499),
    tinfoByteDiff,
  );

  const heightInternalRow = FUSE_EXPECTED.heightRows - 1
    - BOUNDARY_EXPECTED.targetHeightRawRow;
  const heightWriters = rowWriters(
    FUSE_EXPECTED.heightOffsets,
    FUSE_EXPECTED.heightRows,
    heightInternalRow,
    641,
    BOUNDARY_EXPECTED.centralHeightXStartInclusive,
    BOUNDARY_EXPECTED.centralHeightXEndInclusive + 1,
  );
  const centralHeightWriters = heightWriters.centralWriters.map((entry) => ({
    zoneId: entry.zoneId,
    order: entry.order,
    sourceRow: entry.sourceRow,
    intersectionRange: entry.intersectionRange,
  }));
  check(
    'writer.height-central-writers',
    JSON.stringify(centralHeightWriters.map((entry) => entry.zoneId))
      === JSON.stringify([400, 403, 407, 410])
      && JSON.stringify(
        heightWriters.distinctLastWriters,
      ) === JSON.stringify([410]),
    {
      internalRow: heightInternalRow,
      centralWriters: centralHeightWriters,
      distinctLastWriters: heightWriters.distinctLastWriters,
    },
  );
  check(
    'writer.height-all-central-columns-last410',
    heightWriters.lastWriterByColumn.every((zoneId) => zoneId === 410),
    {
      columns: heightWriters.lastWriterByColumn.length,
      unique: heightWriters.distinctLastWriters,
    },
  );

  const swappedHeight = reconstructHeight499(
    buffers,
    computedOffsets.heightOffsets,
    [410, 401, 402, 403, 404, 405, 406, 407, 408, 409, 400],
  );
  const swappedHeightDiff = compareHeightRows(
    swappedHeight,
    1280,
    3201,
    1280,
    buffers.height499,
    1280,
    3201,
    1280,
    641,
  );
  const swappedHeightByteDiff = compareByteSlices(
    swappedHeight,
    0,
    buffers.height499,
    0,
    buffers.height499.length,
  );
  fixture(
    '01-source-order-swap-exposes-109',
    swappedHeightDiff.different === 109
      && swappedHeightDiff.diffColumns[0] === 514
      && swappedHeightDiff.diffColumns.at(-1) === 632
      && swappedHeightByteDiff.different === 140,
    {
      pointComparison: {
        exact: swappedHeightDiff.exact,
        different: swappedHeightDiff.different,
        firstDiffX: swappedHeightDiff.diffColumns[0],
        lastDiffX: swappedHeightDiff.diffColumns.at(-1),
      },
      byteComparison: swappedHeightByteDiff,
    },
  );

  const canonicalTargetRow = compareRawHeightBuffers(
    buffers.height499,
    1280,
    3201,
    1280,
    buffers.height410,
    640,
    641,
    0,
    641,
  );
  const targetVs400Row = compareRawHeightBuffers(
    buffers.height499,
    1280,
    3201,
    1280,
    buffers.height400,
    0,
    641,
    0,
    641,
  );
  const source410Vs400 = compareRawHeightBuffers(
    buffers.height410,
    640,
    641,
    0,
    buffers.height400,
    0,
    641,
    0,
    641,
  );
  check(
    'boundary.target-row-equals-410-source-row',
    canonicalTargetRow.exact === 641 && canonicalTargetRow.different === 0,
    canonicalTargetRow,
  );
  check(
    'boundary.target-row-differs-from-400-by-109',
    targetVs400Row.exact === 532
      && targetVs400Row.different === 109
      && targetVs400Row.signedSumLeftMinusRight === 1598,
    targetVs400Row,
  );
  check(
    'boundary.source410-row-differs-from-400-by-109',
    source410Vs400.exact === 532
      && source410Vs400.different === 109
      && source410Vs400.signedSumLeftMinusRight === 1598,
    source410Vs400,
  );

  const zone400Grs = parseClientZoneGrs(buffers.zone400Grs);
  const zone410Grs = parseClientZoneGrs(buffers.zone410Grs);
  check(
    'grs.zone400-container',
    zone400Grs.parsedEntries === zone400Grs.index.entries.length
      && JSON.stringify(zone400Grs.composed.bounds)
        === JSON.stringify({
          minX: 1020,
          maxX: 1029,
          minY: 1040,
          maxY: 1049,
          width: 10,
          height: 10,
        })
      && JSON.stringify(zone400Grs.composed.tiles)
        === JSON.stringify({ width: 640, height: 640 }),
    {
      parsedEntries: zone400Grs.parsedEntries,
      entryCount: zone400Grs.index.entries.length,
      counts: zone400Grs.counts,
      bounds: zone400Grs.composed.bounds,
    },
  );
  check(
    'grs.zone410-container',
    zone410Grs.parsedEntries === zone410Grs.index.entries.length
      && zone410Grs.index.root === '/zone/410'
      && zone410Grs.index.rootHash.toString('hex') === '8ed663c1c551209a9d459df21a0bb4c7'
      && zone410Grs.index.entries.length === 497
      && JSON.stringify(zone410Grs.composed.bounds)
        === JSON.stringify({
          minX: 1020,
          maxX: 1029,
          minY: 1050,
          maxY: 1059,
          width: 10,
          height: 10,
        })
      && JSON.stringify(zone410Grs.composed.tiles)
        === JSON.stringify({ width: 640, height: 640 }),
    {
      root: zone410Grs.index.root,
      rootHash: zone410Grs.index.rootHash.toString('hex'),
      entryCount: zone410Grs.index.entries.length,
      counts: zone410Grs.counts,
      bounds: zone410Grs.composed.bounds,
    },
  );

  const client400SouthVsClient410North = compareRawHeightBuffers(
    zone400Grs.composed.heightRaw,
    640,
    641,
    0,
    zone410Grs.composed.heightRaw,
    0,
    641,
    0,
    641,
  );
  const client410NorthVsRaw410North = compareRawHeightBuffers(
    zone410Grs.composed.heightRaw,
    0,
    641,
    0,
    buffers.height410,
    640,
    641,
    0,
    641,
  );
  const client410SouthVsRaw410South = compareRawHeightBuffers(
    zone410Grs.composed.heightRaw,
    640,
    641,
    0,
    buffers.height410,
    0,
    641,
    0,
    641,
  );
  const client410NorthVsRaw400South = compareRawHeightBuffers(
    zone410Grs.composed.heightRaw,
    0,
    641,
    0,
    buffers.height400,
    0,
    641,
    0,
    641,
  );
  check(
    'grs.400-410-shared-edge-exact',
    client400SouthVsClient410North.exact === 641
      && client400SouthVsClient410North.different === 0
      && client410NorthVsRaw400South.exact === 641
      && client410NorthVsRaw400South.different === 0,
    {
      client400SouthVsClient410North,
      client410NorthVsRaw400South,
    },
  );
  check(
    'grs.410-north-edge-differs-from-server-by-109',
    client410NorthVsRaw410North.exact === 532
      && client410NorthVsRaw410North.different === 109
      && client410NorthVsRaw410North.leftGreater === 48
      && client410NorthVsRaw410North.leftLess === 61
      && client410NorthVsRaw410North.sumAbs === 7542
      && client410NorthVsRaw410North.minAbs === 2
      && client410NorthVsRaw410North.maxAbs === 200,
    client410NorthVsRaw410North,
  );
  check(
    'grs.410-south-edge-exact',
    client410SouthVsRaw410South.exact === 641
      && client410SouthVsRaw410South.different === 0,
    client410SouthVsRaw410South,
  );
  const wrongRowOrientation = compareRawHeightBuffers(
    zone410Grs.composed.heightRaw,
    640,
    641,
    0,
    buffers.height410,
    640,
    641,
    0,
    641,
  );
  fixture(
    '02-row-orientation-mistake-fails-closed',
    wrongRowOrientation.exact === 0
      && wrongRowOrientation.different === 641
      && wrongRowOrientation.maxAbs === 8740,
    wrongRowOrientation,
  );

  const fullClient410VsServer410 = compareClientComposedToServer410(
    zone410Grs.composed.heightRaw,
    buffers.height410,
  );
  check(
    'grs.410-full-parity',
    fullClient410VsServer410.exact === 404_694
      && fullClient410VsServer410.different === 6_187
      && fullClient410VsServer410.sumAbs === 738_764
      && fullClient410VsServer410.maxAbs === 390
      && fullClient410VsServer410.serverGreater === 5_722
      && fullClient410VsServer410.serverLess === 465
      && fullClient410VsServer410.minSigned === -134
      && fullClient410VsServer410.maxSigned === 390,
    fullClient410VsServer410,
  );

  const server499Decoded = decodeTerrainHeights(buffers.height499, terrain499);
  const fuseCompare = {
    total: 0,
    exact: 0,
    different: 0,
    rowsExactThrough: 0,
    diffRows: [],
    diffMinX: Number.POSITIVE_INFINITY,
    diffMaxX: -1,
    diffSumAbs: 0,
    diffSignedSum: 0,
    diffMinAbs: Number.POSITIVE_INFINITY,
    diffMaxAbs: 0,
    equalInsideSpan: [],
    diffColumns: [],
  };
  const diffRows = new Set();
  for (let row = 0; row < 641; row += 1) {
    let rowHasDifference = false;
    for (let column = 0; column < 641; column += 1) {
      fuseCompare.total += 1;
      const clientValue = zone400Grs.composed.heightRaw.readUInt16LE(
        (row * 641 + column) * 2,
      );
      const fusedValue = server499Decoded[
        (896 + row) * 3201 + 1280 + column
      ];
      const difference = clientValue - fusedValue;
      if (difference === 0) {
        fuseCompare.exact += 1;
        continue;
      }
      rowHasDifference = true;
      fuseCompare.different += 1;
      fuseCompare.diffSumAbs += Math.abs(difference);
      fuseCompare.diffSignedSum += difference;
      fuseCompare.diffMinAbs = Math.min(fuseCompare.diffMinAbs, Math.abs(difference));
      fuseCompare.diffMaxAbs = Math.max(fuseCompare.diffMaxAbs, Math.abs(difference));
      fuseCompare.diffMinX = Math.min(fuseCompare.diffMinX, column);
      fuseCompare.diffMaxX = Math.max(fuseCompare.diffMaxX, column);
      diffRows.add(row);
    }
    if (!rowHasDifference) fuseCompare.rowsExactThrough = row;
  }
  fuseCompare.diffRows = [...diffRows];
  for (let column = 0; column < 641; column += 1) {
    const clientValue = zone400Grs.composed.heightRaw.readUInt16LE(
      (640 * 641 + column) * 2,
    );
    const fusedValue = server499Decoded[(896 + 640) * 3201 + 1280 + column];
    if (clientValue !== fusedValue) {
      fuseCompare.diffColumns.push(column);
    } else if (column >= fuseCompare.diffMinX && column <= fuseCompare.diffMaxX) {
      fuseCompare.equalInsideSpan.push(column);
    }
  }
  check(
    'fused.zone400-composed-diff-109',
    fuseCompare.exact === 410_772
      && fuseCompare.different === 109
      && fuseCompare.rowsExactThrough === 639
      && JSON.stringify(fuseCompare.diffRows) === JSON.stringify([640])
      && fuseCompare.diffMinX === 514
      && fuseCompare.diffMaxX === 632
      && fuseCompare.diffSumAbs === 7542
      && fuseCompare.diffSignedSum === -1598
      && fuseCompare.diffMinAbs === 2
      && fuseCompare.diffMaxAbs === 200,
    fuseCompare,
  );
  check(
    'fused.equal-inside-span-582-591',
    JSON.stringify(fuseCompare.equalInsideSpan)
      === JSON.stringify([582, 583, 584, 585, 586, 587, 588, 589, 590, 591]),
    fuseCompare.equalInsideSpan,
  );
  const diffSet = fuseCompare.diffColumns.join(',');
  const diffSetHash = sha256(diffSet);
  const client410DiffColumns = client410NorthVsRaw410North.diffColumns.join(',');
  const source410DiffColumns = source410Vs400.diffColumns.join(',');
  const targetVs400DiffColumns = targetVs400Row.diffColumns.join(',');
  check(
    'fused.diff-set-identical-across-four-pairs',
    diffSet === client410DiffColumns
      && diffSet === source410DiffColumns
      && diffSet === targetVs400DiffColumns,
    {
      count: fuseCompare.diffColumns.length,
      sha256: diffSetHash,
    },
  );

  const targetHeightRawBytes = compareByteSlices(
    buffers.height499,
    BOUNDARY_EXPECTED.targetHeightRawByteStart,
    buffers.height400,
    BOUNDARY_EXPECTED.height400RawByteStart,
    BOUNDARY_EXPECTED.targetHeightRawByteEndInclusive
      - BOUNDARY_EXPECTED.targetHeightRawByteStart + 1,
  );
  check(
    'boundary.raw-byte-offsets',
    targetVs400Row.total === 641
      && targetHeightRawBytes.length === 238
      && targetHeightRawBytes.equal > 0
      && targetHeightRawBytes.different > 0
      && BOUNDARY_EXPECTED.height410RawByteStart === (640 * 641 + 514) * 2
      && BOUNDARY_EXPECTED.targetHeightRawByteStart === (1280 * 3201 + 1794) * 2,
    {
      targetHeightRawBytes,
      diffCount: targetVs400Row.different,
    },
  );

  const tinfoInternal1279 = FUSE_EXPECTED.tinfoRows - 1 - 1279;
  const tinfoInternal1280 = FUSE_EXPECTED.tinfoRows - 1 - 1280;
  const tinfoWriters1279 = rowWriters(
    FUSE_EXPECTED.tinfoOffsets,
    FUSE_EXPECTED.tinfoRows,
    tinfoInternal1279,
    640,
    BOUNDARY_EXPECTED.centralTinfoXStartInclusive,
    BOUNDARY_EXPECTED.centralTinfoXEndExclusive,
  );
  const tinfoWriters1280 = rowWriters(
    FUSE_EXPECTED.tinfoOffsets,
    FUSE_EXPECTED.tinfoRows,
    tinfoInternal1280,
    640,
    BOUNDARY_EXPECTED.centralTinfoXStartInclusive,
    BOUNDARY_EXPECTED.centralTinfoXEndExclusive,
  );
  const tinfoCentral1279Vs410 = compareByteSlices(
    buffers.tinfo499,
    1279 * 3200 + 1280,
    buffers.tinfo410,
    639 * 640,
    640,
  );
  const tinfoCentral1280Vs400 = compareByteSlices(
    buffers.tinfo499,
    1280 * 3200 + 1280,
    buffers.tinfo400,
    0,
    640,
  );
  check(
    'tinfo.boundary-writers',
    JSON.stringify(tinfoWriters1279.centralWriters.map((entry) => entry.zoneId))
      === JSON.stringify([410])
      && tinfoWriters1279.centralWriters[0].sourceRow === 639
      && JSON.stringify(tinfoWriters1280.centralWriters.map((entry) => entry.zoneId))
        === JSON.stringify([400])
      && tinfoWriters1280.centralWriters[0].sourceRow === 0,
    {
      row1279Internal: tinfoInternal1279,
      row1279: tinfoWriters1279.centralWriters,
      row1280Internal: tinfoInternal1280,
      row1280: tinfoWriters1280.centralWriters,
    },
  );
  check(
    'tinfo.boundary-byte-parity',
    tinfoCentral1279Vs410.length === 640
      && tinfoCentral1279Vs410.different === 0
      && tinfoCentral1280Vs400.length === 640
      && tinfoCentral1280Vs400.different === 0,
    {
      row1279Vs410Row639: tinfoCentral1279Vs410,
      row1280Vs400Row0: tinfoCentral1280Vs400,
    },
  );

  const webTerrain = getTerrain('499');
  const patch2316 = buildTerrainPatch(webTerrain, 23, 16);
  const patch2823 = buildTerrainPatch(webTerrain, 28, 23);
  const patch2824 = buildTerrainPatch(webTerrain, 28, 24);
  const patch2923 = buildTerrainPatch(webTerrain, 29, 23);
  const patch2924 = buildTerrainPatch(webTerrain, 29, 24);
  const decoded2823 = decodeTerrainPatch(patch2823.buffer);
  const decoded2824 = decodeTerrainPatch(patch2824.buffer);
  const decoded2923 = decodeTerrainPatch(patch2923.buffer);
  const decoded2924 = decodeTerrainPatch(patch2924.buffer);
  const atHeights = (decoded, column, row) => decoded.heights[row * 65 + column];
  let vertical28 = 0;
  let vertical29 = 0;
  let horizontal2829 = 0;
  for (let index = 0; index < 65; index += 1) {
    if (atHeights(decoded2824, index, 0) === atHeights(decoded2823, index, 64)) {
      vertical28 += 1;
    }
    if (atHeights(decoded2924, index, 0) === atHeights(decoded2923, index, 64)) {
      vertical29 += 1;
    }
    if (atHeights(decoded2824, 64, index) === atHeights(decoded2924, 0, index)) {
      horizontal2829 += 1;
    }
  }
  let patch2824Parity = 0;
  let patch2924Parity = 0;
  for (let row = 0; row < 65; row += 1) {
    for (let column = 0; column < 65; column += 1) {
      if (
        atHeights(decoded2824, column, row)
          === server499Decoded[(1536 + row) * 3201 + 1792 + column]
      ) {
        patch2824Parity += 1;
      }
      if (
        atHeights(decoded2924, column, row)
          === server499Decoded[(1536 + row) * 3201 + 1856 + column]
      ) {
        patch2924Parity += 1;
      }
    }
  }
  check(
    'patch.seam-stability',
    vertical28 === 65
      && vertical29 === 65
      && horizontal2829 === 65
      && patch2824Parity === 4225
      && patch2924Parity === 4225,
    {
      vertical28,
      vertical29,
      horizontal2829,
      patch2824Parity,
      patch2924Parity,
    },
  );
  check(
    'patch.hashes',
    sha256(patch2316.buffer) === BOUNDARY_EXPECTED.patch2316Sha256
      && sha256(patch2824.buffer) === BOUNDARY_EXPECTED.patch2824Sha256
      && sha256(patch2924.buffer) === BOUNDARY_EXPECTED.patch2924Sha256,
    {
      patch2316: sha256(patch2316.buffer),
      patch2824: sha256(patch2824.buffer),
      patch2924: sha256(patch2924.buffer),
    },
  );

  fixture(
    '03-fusezone-height-byte-exact',
    reconstructedHeight.equals(buffers.height499),
    heightByteDiff,
  );
  fixture(
    '04-fusezone-tinfo-byte-exact',
    reconstructedTinfo.equals(buffers.tinfo499),
    tinfoByteDiff,
  );
  fixture(
    '05-109-points-existing-source-disagreement',
    source410Vs400.different === 109
      && targetVs400Row.different === 109
      && client410NorthVsRaw410North.different === 109
      && fuseCompare.different === 109
      && diffSet === source410DiffColumns
      && diffSet === targetVs400DiffColumns
      && diffSet === client410DiffColumns,
    {
      count: 109,
      diffSetSha256: diffSetHash,
      range: [514, 632],
      equalInsideRange: [582, 591],
    },
  );
  fixture(
    '06-client-grs-shared-edge-consistent',
    client400SouthVsClient410North.different === 0
      && client410NorthVsRaw400South.different === 0
      && client410SouthVsRaw410South.different === 0,
    {
      client400SouthVsClient410North,
      client410NorthVsRaw400South,
      client410SouthVsRaw410South,
    },
  );
  fixture(
    '07-fusespawn-main-excludes-height-tinfo',
    fusespawn.mainCallsHeightmap.length === 0
      && fusespawn.mainCallsTinfo.length === 0
      && fuse499Output.targetZoneMarkerCount === 0
      && fuse499Output.offsetMarkerCount === 0,
    {
      mainDirectCalls: fusespawn.mainDirectCalls.map((entry) => entry.targetName),
      outputMarkers: {
        targetZone: fuse499Output.targetZoneMarkerCount,
        offset: fuse499Output.offsetMarkerCount,
      },
    },
  );
  fixture(
    '08-tinfo-disjoint-cell-row-boundary',
    tinfoWriters1279.distinctLastWriters.join(',') === '410'
      && tinfoWriters1280.distinctLastWriters.join(',') === '400'
      && tinfoCentral1279Vs410.different === 0
      && tinfoCentral1280Vs400.different === 0,
    {
      row1279LastWriters: tinfoWriters1279.distinctLastWriters,
      row1280LastWriters: tinfoWriters1280.distinctLastWriters,
    },
  );
  fixture(
    '09-boundary-patch-seams-clean',
    vertical28 === 65
      && vertical29 === 65
      && horizontal2829 === 65
      && patch2824Parity === 4225
      && patch2924Parity === 4225,
    {
      vertical28,
      vertical29,
      horizontal2829,
      patch2824Parity,
      patch2924Parity,
    },
  );

  const residuals = [
    {
      id: 'E175-R01',
      status: 'open',
      detail:
        '服务端 height410.raw 北边界相对客户端 410.grs/400.grs 共享边的 109 点编辑或版本来源未闭合。',
    },
    {
      id: 'E175-R02',
      status: 'open',
      detail:
        '归档 fuse 脚本调用 fusespawn，而 fusespawn.main 仅调用 fuse_rail/fuse_spawn；现存 height499/tinfo499 的原始生成命令链未由该输出证明。',
    },
    {
      id: 'E175-R03',
      status: 'open',
      detail:
        '本轮只做静态字节、ELF、GRS 与 Web patch 对账；运行态高度权威、碰撞选择及最终像素效果不在证明范围。',
    },
  ];
  const implementationRequirements = [
    {
      id: 'E175-Q01',
      requirement:
        '保留 height499 现有字节，不在正向代码中以经验偏移或手工覆盖 109 点来掩盖源数据分歧。',
    },
    {
      id: 'E175-Q02',
      requirement:
        'Web 地形、碰撞与运行态高度若需二选一，必须先补原版运行态权威或上游修复决策，不能把静态复算直接宣称为运行态结论。',
    },
    {
      id: 'E175-Q03',
      requirement:
        '后续若重建组合区，须明确记录实际执行的是 fusezone 还是 fusespawn；不得以 fuse499.out 作为 height499/tinfo499 生成日志。',
    },
  ];

  const passed = checks.filter((entry) => entry.pass).length;
  const failed = checks.length - passed;
  const fixturePassed = fixtures.filter((entry) => entry.pass).length;
  return {
    schemaVersion: SCHEMA_VERSION,
    round: ROUND,
    readonlyBoundary: READONLY_BOUNDARY,
    scope: {
      targetZoneId: TARGET_ZONE_ID,
      sourceZoneIds: SOURCE_ZONE_IDS,
      boundaryRawRow: BOUNDARY_EXPECTED.targetHeightRawRow,
      boundaryDecodedRow: BOUNDARY_EXPECTED.targetHeightDecodedRow,
      ownership: 'independent-static-attribution-E173-remains-parent-chain',
    },
    verification: {
      status: failed === 0 ? 'PASS' : 'FAIL',
      checkCount: checks.length,
      passed,
      failed,
      fixtureCount: fixtures.length,
      fixturePassed,
    },
    inputs,
    provenance: {
      fuseScript,
      fuse499Output,
      makefile,
      fusezone,
      fusespawn,
      interpretation: {
        heightTinfoGeneratorContract:
          'fusezone.main directly calls fuse_heightmap then fuse_tinfo; its row/reverse-write formula reconstructs both targets byte-for-byte.',
        archivedScriptCallsOnlySpawn:
          'fuse calls fusespawn; fusespawn.main direct business targets are init_db, fuse_rail, fuse_spawn and contain no call to fuse_heightmap/fuse_tinfo; fuse499.out has spawn markers only.',
        residual:
          'Original command history that produced existing height499/tinfo499 is not proven by fuse499.out.',
      },
    },
    fuseContract: {
      constants,
      offsets: computedOffsets,
      reconstruction: {
        height: {
          bytes: reconstructedHeight.length,
          sha256: sha256(reconstructedHeight),
          targetSha256: sha256(buffers.height499),
          zeroDiff: reconstructedHeight.equals(buffers.height499),
          byteComparison: heightByteDiff,
        },
        tinfo: {
          bytes: reconstructedTinfo.length,
          sha256: sha256(reconstructedTinfo),
          targetSha256: sha256(buffers.tinfo499),
          zeroDiff: reconstructedTinfo.equals(buffers.tinfo499),
          byteComparison: tinfoByteDiff,
        },
      },
    },
    lastWriter: {
      heightRawRow: BOUNDARY_EXPECTED.targetHeightRawRow,
      heightDecodedRow: BOUNDARY_EXPECTED.targetHeightDecodedRow,
      internalBufferRow: heightInternalRow,
      heightCentralRangeInclusive: [
        BOUNDARY_EXPECTED.centralHeightXStartInclusive,
        BOUNDARY_EXPECTED.centralHeightXEndInclusive,
      ],
      heightWriters: centralHeightWriters,
      heightDistinctLastWriters: heightWriters.distinctLastWriters,
      sourceOrderSwapNegative: {
        exact: swappedHeightDiff.exact,
        different: swappedHeightDiff.different,
        firstDiffX: swappedHeightDiff.diffColumns[0],
        lastDiffX: swappedHeightDiff.diffColumns.at(-1),
        fullByteDifferent: swappedHeightByteDiff.different,
      },
    },
    boundaryParity: {
      targetHeightRawVs410Raw: canonicalTargetRow,
      targetHeightRawVs400Raw: targetVs400Row,
      source410Vs400: source410Vs400,
      diffColumnsSha256: diffSetHash,
      rowCoordinates: {
        rawRow: BOUNDARY_EXPECTED.targetHeightRawRow,
        decodedRow: BOUNDARY_EXPECTED.targetHeightDecodedRow,
        gridY: BOUNDARY_EXPECTED.targetHeightGridY,
        zone499LocalY: BOUNDARY_EXPECTED.targetHeightZoneLocalY,
        absoluteWorldY: BOUNDARY_EXPECTED.targetHeightWorldY,
        clientY: BOUNDARY_EXPECTED.targetHeightClientY,
        globalXRangeInclusive: [
          BOUNDARY_EXPECTED.globalXStartInclusive,
          BOUNDARY_EXPECTED.globalXEndInclusive,
        ],
        absoluteWorldXRange: [
          BOUNDARY_EXPECTED.worldXStart,
          BOUNDARY_EXPECTED.worldXEnd,
        ],
        clientXRange: [
          BOUNDARY_EXPECTED.clientXStart,
          BOUNDARY_EXPECTED.clientXEnd,
        ],
      },
      rawByteOffsets: {
        height499: [
          BOUNDARY_EXPECTED.targetHeightRawByteStart,
          BOUNDARY_EXPECTED.targetHeightRawByteEndInclusive,
        ],
        height410: [
          BOUNDARY_EXPECTED.height410RawByteStart,
          BOUNDARY_EXPECTED.height410RawByteEndInclusive,
        ],
        height400: [
          BOUNDARY_EXPECTED.height400RawByteStart,
          BOUNDARY_EXPECTED.height400RawByteEndInclusive,
        ],
      },
    },
    clientGrs: {
      zone400: {
        bytes: buffers.zone400Grs.length,
        sha256: sha256(buffers.zone400Grs),
        entryCount: zone400Grs.index.entries.length,
        counts: zone400Grs.counts,
        bounds: zone400Grs.composed.bounds,
        tiles: zone400Grs.composed.tiles,
        vertices: zone400Grs.composed.vertices,
        heightSha256: sha256(zone400Grs.composed.heightRaw),
      },
      zone410: {
        bytes: buffers.zone410Grs.length,
        sha256: sha256(buffers.zone410Grs),
        root: zone410Grs.index.root,
        rootHash: zone410Grs.index.rootHash.toString('hex'),
        entryCount: zone410Grs.index.entries.length,
        directoryOffset: zone410Grs.index.directoryOffset,
        dataOffset: zone410Grs.index.dataOffset,
        dataLength: zone410Grs.index.dataLength,
        counts: zone410Grs.counts,
        bounds: zone410Grs.composed.bounds,
        tiles: zone410Grs.composed.tiles,
        vertices: zone410Grs.composed.vertices,
        heightSha256: sha256(zone410Grs.composed.heightRaw),
      },
      sharedEdgeParity: {
        client400SouthVsClient410North,
        client410NorthVsRaw400South,
        client410SouthVsRaw410South,
      },
      northEdgeDisagreement: client410NorthVsRaw410North,
      fullClient410VsServer410: {
        ...fullClient410VsServer410,
        meanAbs: fullClient410VsServer410.meanAbs,
      },
      wrongRowOrientationNegative: wrongRowOrientation,
    },
    fusedZone400Comparison: {
      ...fuseCompare,
      diffColumnsSha256: diffSetHash,
    },
    tinfoOwnership: {
      rawRow1279: {
        internalBufferRow: tinfoInternal1279,
        decodedRow: 2815 - 1279,
        centralSource: 'tinfo410.raw row 639',
        sourceDecodedRow: 0,
        writers: tinfoWriters1279.centralWriters,
        distinctLastWriters: tinfoWriters1279.distinctLastWriters,
        parity: tinfoCentral1279Vs410,
      },
      rawRow1280: {
        internalBufferRow: tinfoInternal1280,
        decodedRow: 2815 - 1280,
        centralSource: 'tinfo400.raw row 0',
        sourceDecodedRow: 639,
        writers: tinfoWriters1280.centralWriters,
        distinctLastWriters: tinfoWriters1280.distinctLastWriters,
        parity: tinfoCentral1280Vs400,
      },
      interpretation:
        'tinfo cells are 640x640 with offsetY=(source.maxY/5-1-target.minY/5)/1.5625; adjacent boundary rows are disjoint and do not reuse the 641x641 height overwrite rule.',
    },
    patchSeams: {
      patch2316: {
        bytes: patch2316.buffer.length,
        sha256: sha256(patch2316.buffer),
      },
      patch2824: {
        bytes: patch2824.buffer.length,
        sha256: sha256(patch2824.buffer),
      },
      patch2924: {
        bytes: patch2924.buffer.length,
        sha256: sha256(patch2924.buffer),
      },
      vertical28Matches65: vertical28,
      vertical29Matches65: vertical29,
      horizontal2829Matches65: horizontal2829,
      patch2824Height499Parity: patch2824Parity,
      patch2924Height499Parity: patch2924Parity,
    },
    implementationRequirements,
    residuals,
    fixtures,
    checks,
  };
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(MODULE_PATH)
) {
  const report = verifyE175BoundaryWriterAttribution();
  process.stdout.write(stablePrettyJson(report));
  process.exitCode = report.verification.failed === 0 ? 0 : 1;
}
