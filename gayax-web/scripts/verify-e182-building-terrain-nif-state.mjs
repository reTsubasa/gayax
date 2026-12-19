#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e182-building-terrain-nif-state',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-168-RR-06-RR-07-RR-02-E182-原版NIF描述符与地形残余合同收口.md';
export const HISTORICAL_SOURCE_SNAPSHOT = Object.freeze({
  fixtureIdentifier: 'e181-e182-source-observation-v1',
  fixtureRoot: 'gayax-web/fixtures/e181-e182-source-observation-v1',
  indexPath:
    'gayax-web/fixtures/e181-e182-source-observation-v1/snapshot-index.json',
  originCommit: '22787ee',
  snapshotScope: 'historical-frozen-for-E181-E182',
  supersededBy: 'RF-W068',
  currentSourceDriftDoesNotInvalidateHistory: true,
});
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e182-building-terrain-nif-state';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'binary-state-contract.json',
  'nif-state-export-contract.json',
  'terrain-residual-matrix.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e182.evidence.v1',
  'binary-state-contract.json': 'gayax.e182.binary-state-contract.v1',
  'nif-state-export-contract.json':
    'gayax.e182.nif-state-export-contract.v1',
  'terrain-residual-matrix.json': 'gayax.e182.terrain-residual-matrix.v1',
  'implementation-contract.json': 'gayax.e182.implementation-contract.v1',
  'manifest.json': 'gayax.e182.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E182',
  parentEvidenceIds: Object.freeze(['E171', 'E119', 'E160', 'E179', 'E98']),
  round: 168,
  issue: 178,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-contract-closed-runtime-and-w060-residuals-open',
  title: 'E182 building terrain NIF descriptor and residual contract closure',
});

export const READONLY_BOUNDARY = Object.freeze({
  verifierStaticOnly: true,
  runtimeClaim: false,
  verifierNetworkUsed: false,
  verifierServiceStartStop: false,
  verifierDatabaseUsed: false,
  verifierGuiUsed: false,
  verifierClientExecuted: false,
  verifierServerExecuted: false,
  verifierCompilerExecuted: false,
  verifierBinaryExecuted: false,
  productCodeModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  existingW060ArtifactsModifiedByVerifier: false,
  existingE171ArtifactsModifiedByVerifier: false,
  existingE119ArtifactsModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E182Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E182Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const hex = (value, width = 8) =>
  Number(value).toString(16).padStart(width, '0');
export const hex32 = (value) => `0x${hex(value, 8)}`;
export const roundTo = (value, digits = 9) => {
  if (!Number.isFinite(value)) return value;
  const rounded = Number(value.toFixed(digits));
  return Object.is(rounded, -0) ? 0 : rounded;
};
export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};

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

export const stableJson = (value) =>
  `${JSON.stringify(canonicalize(value), null, 2)}\n`;

function requireCondition(condition, code, message) {
  if (!condition) throw new E182Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E182Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

export const INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'w060-report',
    role: 'RF-W060 frozen terrain/state baseline report',
    path: 'gayax-web/output/rf-w060-building-terrain-state/report.json',
    bytes: 2106631,
    lines: 65017,
    sha256: '12d62dd8e08d6e14b832d7d8b2718f2b63224312f2551aa6036b5038745d692f',
  }),
  Object.freeze({
    id: 'client-binary',
    role: 'original Gayax client PE32/i386 binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4337664,
    lines: 19324,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'environment-mesh',
    role: 'current Web environment NIF exporter',
    path: 'gayax-web/src/environment-mesh.js',
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/src/environment-mesh.js',
    originCommit: HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    bytes: 36679,
    lines: 1032,
    sha256: '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
  }),
  Object.freeze({
    id: 'world-renderer',
    role: 'current Web scene model and environment renderer',
    path: 'gayax-web/public/world-renderer.js',
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/public/world-renderer.js',
    originCommit: HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    bytes: 593495,
    lines: 18796,
    sha256: 'df176e6a977b523865b1ffbc14a59f4a2b395cb658ae94c7cf3a6da183d999ed',
  }),
  Object.freeze({
    id: 'w060-qa-source',
    role: 'RF-W060 static recomputation and verdict source',
    path: 'gayax-web/src/rf-w060-building-terrain-state-qa.js',
    bytes: 147336,
    lines: 4445,
    sha256: '05200135cac3dbc7de6b990703794e121c257014857a968a144c7b58a1538655',
  }),
  Object.freeze({
    id: 'e171-report',
    role: 'E171 single-sided raycast and cull state correction',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-151-RR-06-RR-07-RR-02-E171-单面三角求交与Cull状态链纠偏.md',
    bytes: 19613,
    lines: 324,
    sha256: 'bb10a6c8881b03b904d065f081726af0755630766e453eb6704f73e062c2b240',
  }),
  Object.freeze({
    id: 'e119-d3d-contract',
    role: 'E119 D3D8 render-state submission contract',
    path: 'gayax-web/output/reverse-e119-renderer-state-static/d3d-state-contract.json',
    bytes: 90564,
    lines: 2716,
    sha256: '655de1e89d8111af8433351dce7ff669126daad87d7a19723aab62c7b1086eb1',
  }),
]);

export const CLIENT_BINARY_PIN = INPUT_PINS.find(
  (pin) => pin.id === 'client-binary',
);

function resolvePinnedPath(rootDirectory, relativePath) {
  return path.join(rootDirectory, ...relativePath.split('/'));
}

function readPinnedFile(rootDirectory, pin) {
  const resolvedPath = pin.snapshotPath ?? pin.path;
  const absolutePath = resolvePinnedPath(
    rootDirectory,
    resolvedPath,
  );
  let buffer;
  try {
    buffer = fs.readFileSync(absolutePath);
  } catch (error) {
    throw new E182Error(
      'input-missing',
      `${pin.id}: ${resolvedPath}: ${error?.code ?? error?.message ?? 'read-failed'}`,
    );
  }
  const actualSha256 = sha256(buffer);
  const actualLines = lineCount(buffer.toString('utf8'));
  if (
    buffer.length !== pin.bytes
    || actualSha256 !== pin.sha256
    || actualLines !== pin.lines
  ) {
    throw new E182Error(
      'input-pin-mismatch',
      JSON.stringify({
        id: pin.id,
        path: resolvedPath,
        expectedBytes: pin.bytes,
        actualBytes: buffer.length,
        expectedLines: pin.lines,
        actualLines,
        expectedSha256: pin.sha256,
        actualSha256,
      }),
    );
  }
  return {
    pin,
    absolutePath,
    buffer,
    text: buffer.toString('utf8'),
    identity: {
      id: pin.id,
      role: pin.role,
      path: pin.path,
      bytes: buffer.length,
      lines: actualLines,
      sha256: actualSha256,
      matched: true,
    },
  };
}

function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const entries = INPUT_PINS.map((pin) => readPinnedFile(rootDirectory, pin));
  const byId = Object.fromEntries(entries.map((entry) => [entry.pin.id, entry]));
  return { entries, byId };
}

export function verifyPinnedFiles(
  pins = INPUT_PINS,
  rootDirectory = REPO_ROOT,
) {
  return pins.map((pin) => readPinnedFile(rootDirectory, pin).identity);
}

export function parsePe32(buffer) {
  requireCondition(
    buffer.length >= 0x100 && buffer.toString('ascii', 0, 2) === 'MZ',
    'binary-identity-mismatch',
    'missing MZ signature',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    peOffset + 24 < buffer.length
      && buffer.readUInt32LE(peOffset) === 0x00004550,
    'binary-identity-mismatch',
    `invalid PE signature at 0x${hex(peOffset)}`,
  );
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const entryPointRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  const sections = Array.from({ length: sectionCount }, (_, index) => {
    const offset = sectionTableOffset + index * 40;
    requireCondition(
      offset + 40 <= buffer.length,
      'binary-identity-mismatch',
      `section table ${index} is truncated`,
    );
    return {
      name: buffer
        .subarray(offset, offset + 8)
        .toString('ascii')
        .replaceAll('\0', ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      sizeOfRawData: buffer.readUInt32LE(offset + 16),
      pointerToRawData: buffer.readUInt32LE(offset + 20),
    };
  });
  return {
    peOffset,
    machine,
    sectionCount,
    optionalMagic,
    entryPointRva,
    entryPointVa: imageBase + entryPointRva,
    imageBase,
    sizeOfImage,
    sections,
  };
}

function vaToRawOffset(parsed, virtualAddress, length) {
  const rva = virtualAddress - parsed.imageBase;
  const section = parsed.sections.find((candidate) => {
    const span = Math.max(candidate.virtualSize, candidate.sizeOfRawData);
    return rva >= candidate.virtualAddress
      && rva + length <= candidate.virtualAddress + span;
  });
  requireCondition(
    section !== undefined,
    'binary-anchor-mismatch',
    `VA 0x${hex(virtualAddress)} length ${length} outside PE sections`,
  );
  return rva - section.virtualAddress + section.pointerToRawData;
}

function binarySlice(buffer, parsed, virtualAddress, length) {
  const offset = vaToRawOffset(parsed, virtualAddress, length);
  requireCondition(
    offset >= 0 && offset + length <= buffer.length,
    'binary-anchor-mismatch',
    `VA 0x${hex(virtualAddress)} maps to invalid raw offset 0x${hex(offset)}`,
  );
  return { offset, bytes: buffer.subarray(offset, offset + length) };
}

export function resolveDirectCall(buffer, parsed, siteVirtualAddress) {
  const { offset, bytes } = binarySlice(buffer, parsed, siteVirtualAddress, 5);
  requireCondition(
    bytes[0] === 0xe8,
    'binary-anchor-mismatch',
    `0x${hex(siteVirtualAddress)} is not an E8 direct call`,
  );
  const displacement = bytes.readInt32LE(1);
  return {
    siteVirtualAddress,
    fileOffset: offset,
    bytesHex: bytes.toString('hex'),
    targetVirtualAddress: (siteVirtualAddress + 5 + displacement) >>> 0,
  };
}

export const FUNCTION_PINS = Object.freeze([
  Object.freeze({
    name: 'FUN_00401da0',
    virtualAddress: 0x00401da0,
    bytes: 43,
    sha256: 'e2f1bab1aea33ee6a12f832edbb835fc6248dcc0204bb3a9466309e259bcc796',
  }),
  Object.freeze({
    name: 'FUN_00401dd0',
    virtualAddress: 0x00401dd0,
    bytes: 39,
    sha256: '91df2d1c8057856b038885eb7110f5ffe92dab97716f72d2d1e09f6055cf02f2',
  }),
  Object.freeze({
    name: 'FUN_005b2380',
    virtualAddress: 0x005b2380,
    bytes: 78,
    sha256: 'e12da875489c0b1c7a6cdb0bf592884e9348dd937d47da30e239dd926f66d540',
  }),
  Object.freeze({
    name: 'FUN_006008a0',
    virtualAddress: 0x006008a0,
    bytes: 4943,
    sha256: 'ee30a442bb5d145ed15918805e7d226b506262ac46a872e64203ad759ffddd97',
  }),
  Object.freeze({
    name: 'FUN_00608900',
    virtualAddress: 0x00608900,
    bytes: 940,
    sha256: '562e9d2e60859e70d5bec537b9d3c311302d13c16a18df675b14e4a7f2a435b4',
  }),
  Object.freeze({
    name: 'FUN_00601c80',
    virtualAddress: 0x00601c80,
    bytes: 204,
    sha256: '4790e682a94aa62c3a5133c0140d9779878493fef8a7f2f0ec9fbb1ec54bc3b4',
  }),
  Object.freeze({
    name: 'FUN_00601d50',
    virtualAddress: 0x00601d50,
    bytes: 243,
    sha256: 'f97f3d5adb2044be2e033ec0f362646a98c464d10617b758fc855701a6e7beb2',
  }),
  Object.freeze({
    name: 'FUN_006101a0',
    virtualAddress: 0x006101a0,
    bytes: 760,
    sha256: '1e5bcbe1826ae88a61b3bce3d4993ed7ee04ba66f582e1427af8ad47dce41be8',
  }),
  Object.freeze({
    name: 'FUN_00610580',
    virtualAddress: 0x00610580,
    bytes: 145,
    sha256: '1e6d0111b5be4cf6c66e1bcedd1332d086678a47c30bfa8813a86fd926dbd1f5',
  }),
  Object.freeze({
    name: 'FUN_00610620',
    virtualAddress: 0x00610620,
    bytes: 432,
    sha256: '298c925efc1df9a835fd409710c0e144865b903a04654cbe92247978f218a010',
  }),
  Object.freeze({
    name: 'FUN_00610a60',
    virtualAddress: 0x00610a60,
    bytes: 710,
    sha256: 'debae7dc3017331012465ed6d3d71a5dce7be0d5e20df4e5a5c37c9e85ef02ec',
  }),
  Object.freeze({
    name: 'FUN_00611010',
    virtualAddress: 0x00611010,
    bytes: 358,
    sha256: '7dcc603488d085e44288773edfe4a78181d318fac3538fe10c7642a448e429b0',
  }),
  Object.freeze({
    name: 'FUN_006111a0',
    virtualAddress: 0x006111a0,
    bytes: 247,
    sha256: 'd650177bfc03c7199d0434c4f1d6bd494aa63ffd47f5f510a13bf95ec1ea9e7b',
  }),
  Object.freeze({
    name: 'FUN_00611390',
    virtualAddress: 0x00611390,
    bytes: 175,
    sha256: 'c055c00ce14408be323f130c490d329b8a00f1d4351cf616503dbb6ad509d8c4',
  }),
  Object.freeze({
    name: 'FUN_00611440',
    virtualAddress: 0x00611440,
    bytes: 2452,
    sha256: 'af6510fa72ff6daea7d855ce03209c882baa62c1246645eba1b1a40cc3456520',
  }),
  Object.freeze({
    name: 'FUN_00611e00',
    virtualAddress: 0x00611e00,
    bytes: 220,
    sha256: 'e7344219da9d793d5bd79a30b1753fc358380daa95b189b0a60647b6a3a883a7',
  }),
  Object.freeze({
    name: 'FUN_00612050',
    virtualAddress: 0x00612050,
    bytes: 2367,
    sha256: '51a8b3a707429e949c4d601ea44943c96b2bd39c457c5a71cdd9bea5bda07722',
  }),
  Object.freeze({
    name: 'FUN_006129d0',
    virtualAddress: 0x006129d0,
    bytes: 234,
    sha256: 'bc90ae819e203f21a23c478965185a1b94653c33fae9d4ff632aa40d80a3fd48',
  }),
]);

const defineAnchor = (id, virtualAddress, bytesHex, meaning) =>
  Object.freeze({ id, virtualAddress, bytesHex, meaning });

export const RECEIVER_ANCHORS = Object.freeze([
  defineAnchor(
    'renderer.state-cache.init-and-store',
    0x006041c1,
    'e8bac300008b8e6c0500008b56145152898668050000',
    'renderer+0x568 receives the 0x121c state cache; renderer+0x0c is staged for the subsequent submit call',
  ),
  defineAnchor(
    'renderer.helper.factory-and-store',
    0x006042e5,
    'e8a6d0000089867c050000',
    'renderer+0x57c receives the 0xb38 helper returned by FUN_00611390',
  ),
  defineAnchor(
    'renderer.state-submit-object-select',
    0x006089d1,
    '8b460c8b8e6805000050e8407c0000',
    'FUN_00608900 passes renderer+0x0c to FUN_00610620 with ECX=renderer+0x568',
  ),
  defineAnchor(
    'helper.renderer-field',
    0x006111df,
    '898324020000',
    'helper+0x224 references the renderer',
  ),
  defineAnchor(
    'helper.renderer-backref',
    0x006111f0,
    '89987c050000',
    'renderer+0x57c references the helper',
  ),
  defineAnchor(
    'helper.renderer-14-reference',
    0x006111f0 + 0x16,
    '898328020000',
    'helper+0x228 receives a reference from renderer+0x14',
  ),
  defineAnchor(
    'helper.renderer-574-reference',
    0x0061121a,
    '898b000b0000',
    'helper+0xb00 receives the renderer-owned object at +0x574',
  ),
  defineAnchor(
    'helper.state-cache-field',
    0x00611222,
    '898300030000',
    'helper+0x300 references the state cache',
  ),
  defineAnchor(
    'helper.initializer-call',
    0x00611240,
    'e8fb010000',
    'FUN_006111a0 calls FUN_00611440 on the helper',
  ),
  defineAnchor(
    'helper.big-object-size',
    0x00611245,
    '68685c0000',
    'FUN_006111a0 allocates a 0x5c68-byte big object',
  ),
  defineAnchor(
    'big-object.helper-field',
    0x00612066,
    '89b0605c0000',
    'big object +0x5c60 references the helper',
  ),
  defineAnchor(
    'big-object.renderer-field',
    0x00612075,
    '8991585c0000',
    'big object +0x5c58 references the renderer',
  ),
  defineAnchor(
    'state-cache.zfunc-write',
    0x00610423,
    'c785c801000008000000',
    'state cache +0x1c8 receives 8',
  ),
  defineAnchor(
    'helper.zfunc-write',
    0x00611d7b,
    '89aec8010000',
    'helper +0x1c8 receives EBP=1',
  ),
]);

export const DIRECT_CALL_PINS = Object.freeze([
  Object.freeze({
    id: 'state-cache-factory',
    siteVirtualAddress: 0x006041c1,
    targetVirtualAddress: 0x00610580,
  }),
  Object.freeze({
    id: 'helper-factory',
    siteVirtualAddress: 0x006042e5,
    targetVirtualAddress: 0x00611390,
  }),
  Object.freeze({
    id: 'submit-object',
    siteVirtualAddress: 0x006089db,
    targetVirtualAddress: 0x00610620,
  }),
  Object.freeze({
    id: 'helper-initializer',
    siteVirtualAddress: 0x00611240,
    targetVirtualAddress: 0x00611440,
  }),
  Object.freeze({
    id: 'stencil-cull-submit',
    siteVirtualAddress: 0x006107a1,
    targetVirtualAddress: 0x00611010,
  }),
]);

export const REGISTER_CONSTANT_ANCHORS = Object.freeze([
  defineAnchor('reg.ebx', 0x006101a4, '33db', 'EBX = 0'),
  defineAnchor('reg.edi', 0x0061022b, 'bf03000000', 'EDI = 3'),
  defineAnchor('reg.esi', 0x0061031b, 'be01000000', 'ESI = 1'),
  defineAnchor('reg.ecx', 0x00610320, 'b906000000', 'ECX = 6'),
  defineAnchor('reg.eax', 0x00610325, 'b802000000', 'EAX = 2'),
  defineAnchor('reg.edx', 0x00610330, 'ba04000000', 'EDX = 4'),
]);

export const REGISTER_CONSTANTS = Object.freeze({
  EBX: 0,
  EDI: 3,
  ESI: 1,
  ECX: 6,
  EAX: 2,
  EDX: 4,
});

const defineWrite = (virtualAddress, bytesHex, offset, source, meaning) =>
  Object.freeze({ virtualAddress, bytesHex, offset, source, meaning });

export const STATE_CACHE_WRITE_ANCHORS = Object.freeze([
  defineWrite(0x0061023e, 'c785e800000002000000', 0x0e8, 2, 'state table +0xe8[0]'),
  defineWrite(0x00610248, 'c785ec00000001000000', 0x0ec, 1, 'state table +0xe8[1]'),
  defineWrite(0x00610252, '89bdf0000000', 0x0f0, 'EDI', 'state table +0xe8[2]'),
  defineWrite(0x00610258, 'c785f400000004000000', 0x0f4, 4, 'state table +0xe8[3]'),
  defineWrite(0x00610262, 'c785f800000009000000', 0x0f8, 9, 'state table +0xe8[4]'),
  defineWrite(0x0061026c, 'c785fc0000000a000000', 0x0fc, 10, 'state table +0xe8[5]'),
  defineWrite(0x00610276, 'c7850001000005000000', 0x100, 5, 'state table +0xe8[6]'),
  defineWrite(0x00610280, 'c7850401000006000000', 0x104, 6, 'state table +0xe8[7]'),
  defineWrite(0x0061028a, 'c7850801000007000000', 0x108, 7, 'state table +0xe8[8]'),
  defineWrite(0x00610294, 'c7850c01000008000000', 0x10c, 8, 'state table +0xe8[9]'),
  defineWrite(0x0061029e, 'c785100100000b000000', 0x110, 11, 'state table +0xe8[10]'),
  defineWrite(0x006103a1, 'c7851401000008000000', 0x114, 8, 'table +0x114[0]'),
  defineWrite(0x006103ab, '898518010000', 0x118, 'EAX', 'table +0x114[1]'),
  defineWrite(0x0061032a, '89bd1c010000', 0x11c, 'EDI', 'table +0x114[2]'),
  defineWrite(0x006103b1, '899520010000', 0x120, 'EDX', 'table +0x114[3]'),
  defineWrite(0x006103b7, 'c7852401000005000000', 0x124, 5, 'table +0x114[4]'),
  defineWrite(0x00610335, '898d28010000', 0x128, 'ECX', 'table +0x114[5]'),
  defineWrite(0x006103c1, 'c7852c01000007000000', 0x12c, 7, 'table +0x114[6]'),
  defineWrite(0x0061033b, '89b530010000', 0x130, 'ESI', 'table +0x114[7]'),
  defineWrite(0x0061034d, '89b55c010000', 0x15c, 'ESI', 'stencil tableA +0x15c[0]'),
  defineWrite(0x006103d5, '898560010000', 0x160, 'EAX', 'stencil tableA +0x15c[1]'),
  defineWrite(0x00610341, '89bd64010000', 0x164, 'EDI', 'stencil tableA +0x15c[2]'),
  defineWrite(0x006103db, '899568010000', 0x168, 'EDX', 'stencil tableA +0x15c[3]'),
  defineWrite(0x006103e1, 'c7856c01000005000000', 0x16c, 5, 'stencil tableA +0x15c[4]'),
  defineWrite(0x00610347, '898d70010000', 0x170, 'ECX', 'stencil tableA +0x15c[5]'),
  defineWrite(0x006103eb, 'c7857401000007000000', 0x174, 7, 'stencil tableA +0x15c[6]'),
  defineWrite(0x006103cb, 'c7857801000008000000', 0x178, 8, 'stencil tableA +0x15c[7]'),
  defineWrite(0x00610353, '89b57c010000', 0x17c, 'ESI', 'stencil tableB +0x17c[0]'),
  defineWrite(0x006103f5, '898580010000', 0x180, 'EAX', 'stencil tableB +0x17c[1]'),
  defineWrite(0x00610359, '89bd84010000', 0x184, 'EDI', 'stencil tableB +0x17c[2]'),
  defineWrite(0x006103fb, '899588010000', 0x188, 'EDX', 'stencil tableB +0x17c[3]'),
  defineWrite(0x00610401, 'c7858c01000005000000', 0x18c, 5, 'stencil tableB +0x17c[4]'),
  defineWrite(0x0061035f, '898d90010000', 0x190, 'ECX', 'stencil tableB +0x17c[5]'),
  defineWrite(0x0061040b, '898594010000', 0x194, 'EAX', 'cull tableC +0x194[0]'),
  defineWrite(0x00610371, '89bd98010000', 0x198, 'EDI', 'cull tableC +0x194[1]'),
  defineWrite(0x00610411, '89859c010000', 0x19c, 'EAX', 'cull tableC +0x194[2]'),
  defineWrite(0x00610377, '89bda0010000', 0x1a0, 'EDI', 'cull tableC +0x194[3]'),
  defineWrite(0x00610365, '89bda4010000', 0x1a4, 'EDI', 'cull tableC +0x194[4]'),
  defineWrite(0x00610417, '8985a8010000', 0x1a8, 'EAX', 'cull tableC +0x194[5]'),
  defineWrite(0x0061036b, '89b5ac010000', 0x1ac, 'ESI', 'cull tableC +0x194[6]'),
  defineWrite(0x0061037d, '89b5b0010000', 0x1b0, 'ESI', 'cull tableC +0x194[7]'),
  defineWrite(0x0061041d, '899db4010000', 0x1b4, 'EBX', 'cull selector +0x1b4'),
  defineWrite(0x00610423, 'c785c801000008000000', 0x1c8, 8, 'z-function table +0x1c8[0]'),
  defineWrite(0x0061042d, '8985cc010000', 0x1cc, 'EAX', 'z-function table +0x1c8[1]'),
  defineWrite(0x00610383, '89bdd0010000', 0x1d0, 'EDI', 'z-function table +0x1c8[2]'),
  defineWrite(0x00610433, '8995d4010000', 0x1d4, 'EDX', 'z-function table +0x1c8[3]'),
  defineWrite(0x00610439, 'c785d801000005000000', 0x1d8, 5, 'z-function table +0x1c8[4]'),
  defineWrite(0x00610389, '898ddc010000', 0x1dc, 'ECX', 'z-function table +0x1c8[5]'),
  defineWrite(0x00610443, 'c785e001000007000000', 0x1e0, 7, 'z-function table +0x1c8[6]'),
  defineWrite(0x0061038f, '89b5e4010000', 0x1e4, 'ESI', 'z-function table +0x1c8[7]'),
]);

export const GENERIC_DESCRIPTOR_ANCHORS = Object.freeze([
  defineAnchor('generic.vtable', 0x006102c5, 'c70690e86600', 'generic descriptor vtable 0x0066e890'),
  defineAnchor('generic.flags', 0x006102cb, '66c74614ec00', 'generic descriptor flags word = 0x00ec'),
  defineAnchor('generic.byte18', 0x006102d1, '885e18', 'generic descriptor byte +0x18 = 0'),
]);

const definePostOp = (kind, virtualAddress, bytesHex, fields = {}) =>
  Object.freeze({ kind, virtualAddress, bytesHex, ...fields });

const OR_BP_16 = definePostOp('or16', 0, '66096814', {
  operand: 1,
  operandSource: 'BP=1',
});

function withPostOpAddress(operation, virtualAddress) {
  return Object.freeze({ ...operation, virtualAddress });
}

export const HELPER_DESCRIPTOR_SPECS = Object.freeze([
  Object.freeze({
    slot: 0,
    offset: 0x1fc,
    baseStart: 0x006114c1,
    baseBytesHex:
      '53538bcf66895f14c70790e86600e8fc08dfff556a0f6a068bcfe8c008dfff6a056a0f6a078bcfe8b308dfff6a09538bcfe8d908dfff6a0a6a07538bcfe89d08dfff885f18eb',
    baseBytes: 70,
    byte18Address: 0x00611503,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      withPostOpAddress(OR_BP_16, 0x0061153b),
      definePostOp('and8', 0x00611545, '806014e1', { operand: 0x00e1 }),
      definePostOp('and16', 0x0061154f, '668160141ffe', { operand: 0xfe1f }),
    ]),
  }),
  Object.freeze({
    slot: 1,
    offset: 0x200,
    baseStart: 0x0061156a,
    byte18Address: 0x006115ac,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      withPostOpAddress(OR_BP_16, 0x006115e4),
      definePostOp(
        'maskOr16',
        0x006115ee,
        '668b481481e1edff000083c90c66894814',
        { andMask: 0xffed, orMask: 0x000c },
      ),
      definePostOp(
        'maskOr16',
        0x00611605,
        '668b501481e2fffe000080cae066895014',
        { andMask: 0xfeff, orMask: 0x00e0 },
      ),
    ]),
  }),
  Object.freeze({
    slot: 2,
    offset: 0x204,
    baseStart: 0x0061162b,
    byte18Address: 0x0061166d,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      withPostOpAddress(OR_BP_16, 0x006116a5),
      definePostOp(
        'maskOr16',
        0x006116af,
        '668b481481e1e3ff000083c90266894814',
        { andMask: 0xffe3, orMask: 0x0002 },
      ),
      definePostOp(
        'maskOr16',
        0x006116c6,
        '668b501481e25ffe000083ca4066895014',
        { andMask: 0xfe5f, orMask: 0x0040 },
      ),
    ]),
  }),
  Object.freeze({
    slot: 3,
    offset: 0x208,
    baseStart: 0x006116ec,
    byte18Address: 0x0061172e,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      definePostOp('and8', 0x00611766, '806014fe', { operand: 0x00fe }),
    ]),
  }),
  Object.freeze({
    slot: 4,
    offset: 0x20c,
    baseStart: 0x0061177f,
    byte18Address: 0x006117c1,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      withPostOpAddress(OR_BP_16, 0x006117f9),
      definePostOp(
        'maskOr16',
        0x00611803,
        '668b481481e1e3ff000083c90266894814',
        { andMask: 0xffe3, orMask: 0x0002 },
      ),
      definePostOp(
        'maskOr16',
        0x0061181a,
        '668b501481e25ffe000083ca4066895014',
        { andMask: 0xfe5f, orMask: 0x0040 },
      ),
      definePostOp('orHigh8', 0x00611831, '80481502', { operand: 0x02 }),
      definePostOp(
        'maskOrHigh8',
        0x0061183b,
        '668b481481e1fff3000080cd1066894814',
        { andMask: 0xf3ff, highOr: 0x10 },
      ),
      definePostOp('writeByte18', 0x00611852, 'c6421880', { value: 0x80 }),
    ]),
  }),
  Object.freeze({
    slot: 5,
    offset: 0x210,
    baseStart: 0x0061186b,
    byte18Address: 0x006118ad,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      definePostOp('and8', 0x006118e5, '806014fe', { operand: 0x00fe }),
    ]),
  }),
  Object.freeze({
    slot: 6,
    offset: 0x214,
    baseStart: 0x006118fe,
    byte18Address: 0x00611940,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      withPostOpAddress(OR_BP_16, 0x00611978),
      definePostOp(
        'maskOr16',
        0x00611982,
        '668b481481e1edff000083c90c66894814',
        { andMask: 0xffed, orMask: 0x000c },
      ),
      definePostOp(
        'maskOr16',
        0x00611999,
        '668b501481e2fffe000080cae066895014',
        { andMask: 0xfeff, orMask: 0x00e0 },
      ),
    ]),
  }),
  Object.freeze({
    slot: 7,
    offset: 0x218,
    baseStart: 0x006119bf,
    byte18Address: 0x00611a01,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      definePostOp('and8', 0x00611a39, '806014fe', { operand: 0x00fe }),
    ]),
  }),
  Object.freeze({
    slot: 8,
    offset: 0x21c,
    baseStart: 0x00611a52,
    byte18Address: 0x00611a94,
    hasLastBuilderCall: true,
    postOps: Object.freeze([
      withPostOpAddress(OR_BP_16, 0x00611aca),
      definePostOp('and8', 0x00611ad4, '806014e1', { operand: 0x00e1 }),
      definePostOp('and16', 0x00611ade, '668160141ffe', { operand: 0xfe1f }),
    ]),
  }),
  Object.freeze({
    slot: 9,
    offset: 0x220,
    baseStart: 0x00611b2d,
    baseBytesHex:
      '53538bcf66895f14c70790e86600e89002dfff556a0f6a068bcfe85402dfff6a056a0f6a078bcfe84702dfff6a09538bcfe86d02dfff806715e3885f18',
    baseBytes: 61,
    byte18Address: 0x00611b67,
    hasLastBuilderCall: false,
    postOps: Object.freeze([
      definePostOp('andHigh8', 0x00611b63, '806715e3', { operand: 0x00e3 }),
      definePostOp('writeByte18', 0x00611b67, '885f18', { value: 0 }),
      definePostOp('and8', 0x00611ba2, '806014fe', { operand: 0x00fe }),
    ]),
  }),
]);

export const DEFAULT_STATE_ANCHORS = Object.freeze([
  defineAnchor(
    'initializer.cull-2',
    0x00610b01,
    '8b46086a026a16508b08ff91c8000000',
    'FUN_00610a60 writes raw state 0x16 = 2',
  ),
  defineAnchor(
    'initializer.raw-18-0',
    0x00610c58,
    '53536a188bcee8adebffff',
    'FUN_00610a60 submits raw state 0x18 = 0',
  ),
  defineAnchor(
    'initializer.zfunc-8',
    0x00610c63,
    '536a086a178bcee8a1ebffff',
    'FUN_00610a60 submits raw state 0x17 = 8',
  ),
  defineAnchor(
    'initializer.zwrite-0',
    0x00610c6f,
    '53536a0e8bcee896ebffff',
    'FUN_00610a60 submits raw state 0x0e = 0',
  ),
  defineAnchor(
    'initializer.zenable-branch',
    0x00610cf0,
    '74128b86e0000000c1e804a801b8020000007505b80100000053506a078bcee8fceaffff',
    'FUN_00610a60 derives raw state 7 as 1 or 2, never zero',
  ),
  defineAnchor(
    'stencil.drawmode-default',
    0x005b23c6,
    '895e34',
    'NiStencilProperty constructor sets +0x34 drawMode = EBX = 0',
  ),
]);

export const CONSUMER_ANCHORS = Object.freeze([
  defineAnchor(
    'submit.descriptor-zwrite-zfunc',
    0x0061066a,
    '8b5f346a008bce8a5314d0ea83e201526a0ee88ff1ffff8b43188a4b14f6c1018b8486c80100007505b8080000006a00506a178bcee86cf1ffff8b',
    'descriptor flags drive raw 0x0e and 0x17; bit0 clear forces z-function 8; otherwise index stateCache+0x1c8 by descriptor +0x18',
  ),
  defineAnchor(
    'submit.tablec-cull-index',
    0x00611136,
    '8b53348b86b40100008d0c508b869c0200008bbc8e94010000',
    'cull value = tableC[selector + drawMode*2]',
  ),
  defineAnchor(
    'submit.cull-raw-state',
    0x00611164,
    '576a16568b16ff92c8000000',
    'cull value is submitted as raw state 0x16',
  ),
  defineAnchor(
    'helper.property-type-7',
    0x00611e1f,
    '83f807',
    'property type 7 selects the active object path',
  ),
  defineAnchor(
    'config-big-object-helper-read',
    0x00601d72,
    '8b89605c0000',
    'FUN_00601d50 reads helper+0x5c60 from the big object',
  ),
  defineAnchor(
    'config-helper-slot-index',
    0x00601d7b,
    '8d4cd11c',
    'FUN_00601d50 computes a helper descriptor slot address',
  ),
  defineAnchor(
    'config-descriptor-state-link',
    0x00601de4,
    '8bbc170c010000',
    'FUN_00601d50 links descriptor state through +0x10c17 offset',
  ),
  defineAnchor(
    'config-big-object-helper-read-2',
    0x00601e2f,
    '8b89605c0000',
    'FUN_00601d50 reads helper+0x5c60 on the completion path',
  ),
  defineAnchor(
    'config-descriptor-20c-read',
    0x006012e3,
    '8b890c020000',
    'FUN_006008a0 reads helper+0x20c',
  ),
  defineAnchor(
    'config-descriptor-214-read',
    0x0060130c,
    '8b8814020000',
    'FUN_006008a0 reads helper+0x214',
  ),
]);

export const HELPER_READ_ANCHORS = Object.freeze([
  defineAnchor('helper-read.01', 0x006009c5, '8b9c90fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.02', 0x00600b4e, '8bac81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.03', 0x00600be3, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.04', 0x00600c45, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.05', 0x00600d16, '8b9c90fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.06', 0x00600dab, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.07', 0x00600e39, '8bac8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.08', 0x00600ed9, '8b9c8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.09', 0x00600f60, '8bac90fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.10', 0x00600fe8, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.11', 0x0060106a, '8b9c90fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.12', 0x0060117f, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.13', 0x006011e6, '8bac8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.14', 0x00601248, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.15', 0x006013c5, '8bac81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.16', 0x00601460, '8bac81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.17', 0x00601522, '8bac8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.18', 0x00601615, '8bac8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.19', 0x00601716, '8b9c90fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.20', 0x006018a2, '8b848afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.21', 0x00601985, '8bac8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.22', 0x006019f0, '8bac90fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.23', 0x00601a7f, '8b9c81fc010000', 'helper descriptor read'),
  defineAnchor('helper-read.24', 0x00601b0e, '8b9c8afc010000', 'helper descriptor read'),
  defineAnchor('helper-read.25', 0x00601b90, '8b9c8afc010000', 'helper descriptor read'),
]);

function equalBytesHex(buffer, expectedHex) {
  return buffer.equals(Buffer.from(expectedHex, 'hex'));
}

function verifyAnchor(buffer, parsed, anchor) {
  const expected = Buffer.from(anchor.bytesHex, 'hex');
  const { offset, bytes } = binarySlice(
    buffer,
    parsed,
    anchor.virtualAddress,
    expected.length,
  );
  return {
    ...anchor,
    virtualAddressHex: hex32(anchor.virtualAddress),
    fileOffsetHex: hex32(offset),
    bytes: expected.length,
    matched: bytes.equals(expected),
  };
}

function verifyAnchors(buffer, parsed, anchors) {
  const verified = anchors.map((anchor) => verifyAnchor(buffer, parsed, anchor));
  const mismatches = verified.filter((anchor) => !anchor.matched);
  requireCondition(
    mismatches.length === 0,
    'binary-anchor-mismatch',
    JSON.stringify(mismatches),
  );
  return verified;
}

function verifyFunctions(buffer, parsed) {
  const rows = FUNCTION_PINS.map((pin) => {
    const { offset, bytes } = binarySlice(
      buffer,
      parsed,
      pin.virtualAddress,
      pin.bytes,
    );
    const actualSha256 = sha256(bytes);
    return {
      name: pin.name,
      virtualAddress: pin.virtualAddress,
      virtualAddressHex: hex32(pin.virtualAddress),
      fileOffsetHex: hex32(offset),
      bytes: pin.bytes,
      expectedSha256: pin.sha256,
      actualSha256,
      sha256: actualSha256,
      matched: actualSha256 === pin.sha256,
    };
  });
  const mismatches = rows.filter((row) => !row.matched);
  requireCondition(
    mismatches.length === 0,
    'binary-function-hash-mismatch',
    JSON.stringify(mismatches),
  );
  return rows;
}

function verifyDirectCalls(buffer, parsed) {
  const rows = DIRECT_CALL_PINS.map((pin) => {
    const resolved = resolveDirectCall(
      buffer,
      parsed,
      pin.siteVirtualAddress,
    );
    return {
      id: pin.id,
      siteVirtualAddress: pin.siteVirtualAddress,
      siteVirtualAddressHex: hex32(pin.siteVirtualAddress),
      fileOffsetHex: hex32(resolved.fileOffset),
      bytesHex: resolved.bytesHex,
      expectedTargetVirtualAddress: pin.targetVirtualAddress,
      expectedTargetVirtualAddressHex: hex32(pin.targetVirtualAddress),
      actualTargetVirtualAddress: resolved.targetVirtualAddress,
      actualTargetVirtualAddressHex: hex32(resolved.targetVirtualAddress),
      matched: resolved.targetVirtualAddress === pin.targetVirtualAddress,
    };
  });
  const mismatches = rows.filter((row) => !row.matched);
  requireCondition(
    mismatches.length === 0,
    'binary-direct-call-mismatch',
    JSON.stringify(mismatches),
  );
  return rows;
}

const REGISTER_ANCHOR_DEFINITIONS = Object.freeze({
  'reg.ebx': Object.freeze({ register: 'EBX', kind: 'xor-self' }),
  'reg.edi': Object.freeze({ register: 'EDI', kind: 'mov-imm32' }),
  'reg.esi': Object.freeze({ register: 'ESI', kind: 'mov-imm32' }),
  'reg.ecx': Object.freeze({ register: 'ECX', kind: 'mov-imm32' }),
  'reg.eax': Object.freeze({ register: 'EAX', kind: 'mov-imm32' }),
  'reg.edx': Object.freeze({ register: 'EDX', kind: 'mov-imm32' }),
});

function decodeRegisterConstants(buffer, parsed) {
  const anchors = verifyAnchors(buffer, parsed, REGISTER_CONSTANT_ANCHORS);
  const registers = {};
  const rows = anchors.map((anchor) => {
    const definition = REGISTER_ANCHOR_DEFINITION_MAP[anchor.id];
    const raw = Buffer.from(anchor.bytesHex, 'hex');
    const value = definition.kind === 'xor-self' ? 0 : raw.readUInt32LE(1);
    registers[definition.register] = value;
    return {
      ...anchor,
      register: definition.register,
      kind: definition.kind,
      value,
      valueHex: `0x${value.toString(16)}`,
    };
  });
  return { registers, rows };
}

const REGISTER_ANCHOR_DEFINITION_MAP = Object.freeze(
  Object.fromEntries(
    Object.entries(REGISTER_ANCHOR_DEFINITIONS).map(([id, definition]) => [
      id,
      definition,
    ]),
  ),
);

function evaluateWriteSource(source, registers) {
  if (typeof source === 'number') return source;
  requireCondition(
    Object.hasOwn(registers, source),
    'state-descriptor-mismatch',
    `unknown register source ${source}`,
  );
  return registers[source];
}

function buildTable(rows, baseOffset, length, id) {
  const slots = rows
    .filter((row) => (
      row.offset >= baseOffset && row.offset < baseOffset + length * 4
    ))
    .sort((left, right) => left.offset - right.offset);
  const values = Array.from({ length }, (_, index) => {
    const row = slots.find(
      (candidate) => candidate.offset === baseOffset + index * 4,
    );
    requireCondition(
      row !== undefined,
      'state-descriptor-mismatch',
      `${id}: missing offset 0x${hex(baseOffset + index * 4)}`,
    );
    return row.value;
  });
  return { id, baseOffset: `0x${hex(baseOffset)}`, length, values, writes: slots };
}

function buildStateCacheInit(buffer, parsed) {
  const registerData = decodeRegisterConstants(buffer, parsed);
  const verifiedWrites = verifyAnchors(
    buffer,
    parsed,
    STATE_CACHE_WRITE_ANCHORS,
  ).map((anchor) => {
    const source = STATE_CACHE_WRITE_ANCHORS.find(
      (candidate) => candidate.virtualAddress === anchor.virtualAddress,
    ).source;
    return {
      ...anchor,
      offset: anchor.offset,
      offsetHex: `0x${hex(anchor.offset, 3)}`,
      source,
      value: evaluateWriteSource(source, registerData.registers),
    };
  });
  const tables = [
    buildTable(verifiedWrites, 0x0e8, 11, 'stateIndexTable'),
    buildTable(verifiedWrites, 0x114, 8, 'tableAt114'),
    buildTable(verifiedWrites, 0x15c, 8, 'stencilTableA'),
    buildTable(verifiedWrites, 0x17c, 6, 'stencilTableB'),
    buildTable(verifiedWrites, 0x194, 8, 'cullTableC'),
    buildTable(verifiedWrites, 0x1c8, 8, 'zFunctionTable'),
  ];
  const selectorWrite = verifiedWrites.find((row) => row.offset === 0x1b4);
  requireCondition(
    selectorWrite !== undefined,
    'state-descriptor-mismatch',
    'missing cull selector write',
  );
  const genericAnchors = verifyAnchors(
    buffer,
    parsed,
    GENERIC_DESCRIPTOR_ANCHORS,
  );
  const genericFlagsRaw = Buffer.from(
    GENERIC_DESCRIPTOR_ANCHORS.find((anchor) => anchor.id === 'generic.flags')
      .bytesHex,
    'hex',
  );
  const genericByte18Raw = Buffer.from(
    GENERIC_DESCRIPTOR_ANCHORS.find((anchor) => anchor.id === 'generic.byte18')
      .bytesHex,
    'hex',
  );
  const genericVtableRaw = Buffer.from(
    GENERIC_DESCRIPTOR_ANCHORS.find((anchor) => anchor.id === 'generic.vtable')
      .bytesHex,
    'hex',
  );
  return {
    registerConstants: registerData.rows,
    registerValues: registerData.registers,
    tables,
    selector: {
      baseOffset: '+0x1b4',
      value: selectorWrite.value,
      write: selectorWrite,
    },
    genericDescriptor: {
      storageOffset: '+0x140',
      allocationBytes: 0x1c,
      vtable: `0x${hex(genericVtableRaw.readUInt32LE(2), 6)}`,
      flags: genericFlagsRaw.readUInt16LE(4),
      flagsHex: `0x${hex(genericFlagsRaw.readUInt16LE(4), 4)}`,
      byte18: registerData.registers.EBX,
      byte18Source: 'BL=EBX=0',
      byte18InstructionBytesHex: genericByte18Raw.toString('hex'),
      anchors: genericAnchors,
    },
    verifiedWrites,
  };
}

function verifyBaseBlock(
  buffer,
  parsed,
  spec,
  anchors,
  prefix,
  byte18Bytes,
) {
  const prefixOffset = spec.baseStart;
  const offsetBytes = binarySlice(buffer, parsed, prefixOffset, prefix.length);
  requireCondition(
    offsetBytes.bytes.equals(prefix),
    'state-descriptor-mismatch',
    `0x${hex(spec.offset)}: base prefix mismatch at 0x${hex(prefixOffset)}`,
  );
  anchors.push({
    id: `descriptor.${hex(spec.offset)}.base-prefix`,
    virtualAddress: prefixOffset,
    virtualAddressHex: hex32(prefixOffset),
    fileOffsetHex: hex32(offsetBytes.offset),
    bytesHex: prefix.toString('hex'),
    bytes: prefix.length,
    matched: true,
  });
  const offsets = [
    [0x04, Buffer.from('66895f14', 'hex'), 'configured-flags'],
    [0x08, Buffer.from('c70790e86600', 'hex'), 'vtable'],
    [0x13, Buffer.from('556a0f6a068bcf', 'hex'), 'builder-6-at-shift-1'],
    [0x1f, Buffer.from('6a056a0f6a078bcf', 'hex'), 'builder-7-at-shift-5'],
    [0x2c, Buffer.from('6a09538bcf', 'hex'), 'builder-clear-bit-9'],
  ];
  if (spec.hasLastBuilderCall) {
    offsets.push([
      0x36,
      Buffer.from('6a0a6a07538bcf', 'hex'),
      'builder-clear-bits-10..12',
    ]);
  } else {
    offsets.push([
      0x36,
      Buffer.from('806715e3', 'hex'),
      'builder-and-high-byte-0xe3',
    ]);
  }
  offsets.push([
    spec.byte18Address - spec.baseStart,
    byte18Bytes,
    'byte18-zero',
  ]);
  for (const [relativeOffset, expected, meaning] of offsets) {
    const virtualAddress = spec.baseStart + relativeOffset;
    const checked = binarySlice(
      buffer,
      parsed,
      virtualAddress,
      expected.length,
    );
    requireCondition(
      checked.bytes.equals(expected),
      'state-descriptor-mismatch',
      `0x${hex(spec.offset)}: ${meaning} mismatch at 0x${hex(virtualAddress)}`,
    );
    anchors.push({
      id: `descriptor.${hex(spec.offset)}.${meaning}`,
      virtualAddress,
      virtualAddressHex: hex32(virtualAddress),
      fileOffsetHex: hex32(checked.offset),
      bytesHex: expected.toString('hex'),
      bytes: expected.length,
      matched: true,
    });
  }
  if (spec.baseBytesHex) {
    const fullExpected = Buffer.from(spec.baseBytesHex, 'hex');
    requireCondition(
      fullExpected.length === spec.baseBytes,
      'state-descriptor-mismatch',
      `0x${hex(spec.offset)}: base byte count declaration drift`,
    );
    const full = binarySlice(buffer, parsed, spec.baseStart, spec.baseBytes);
    requireCondition(
      full.bytes.equals(fullExpected),
      'state-descriptor-mismatch',
      `0x${hex(spec.offset)}: full base block mismatch`,
    );
    anchors.push({
      id: `descriptor.${hex(spec.offset)}.base-full`,
      virtualAddress: spec.baseStart,
      virtualAddressHex: hex32(spec.baseStart),
      fileOffsetHex: hex32(full.offset),
      bytesHex: fullExpected.toString('hex'),
      bytes: fullExpected.length,
      matched: true,
    });
  }
  return { prefixOffset, checkedOffsetCount: offsets.length + 1 };
}

function applyBaseBuilderCalls(hasLastBuilderCall) {
  const steps = [];
  let flags = 0;
  const pushStep = (operation, afterFlags) => {
    flags = afterFlags & 0xffff;
    steps.push({
      operation,
      afterFlags,
      afterFlagsHex: `0x${hex(flags, 4)}`,
    });
  };
  pushStep('clear-bit-0', flags & ~(1 << 0));
  pushStep('field-mask-4-shift-1-value-6', (flags & ~(0xf << 1)) | (6 << 1));
  pushStep('field-mask-4-shift-5-value-7', (flags & ~(0xf << 5)) | (7 << 5));
  pushStep('clear-bit-9', flags & ~(1 << 9));
  if (hasLastBuilderCall) {
    pushStep(
      'field-mask-3-shift-10-value-0',
      flags & ~(0x7 << 10),
    );
  } else {
    pushStep('and-high-byte-0xe3', flags & 0xe3ff);
  }
  return { flags, flagsHex: `0x${hex(flags, 4)}`, steps };
}

function applyDescriptorPostOp(operation, state) {
  const beforeFlags = state.flags;
  const beforeByte18 = state.byte18;
  switch (operation.kind) {
    case 'or16':
      state.flags = (state.flags | operation.operand) & 0xffff;
      break;
    case 'and8':
      state.flags = (state.flags & 0xff00)
        | ((state.flags & 0x00ff) & operation.operand);
      break;
    case 'and16':
      state.flags &= operation.operand;
      break;
    case 'maskOr16':
      state.flags = ((state.flags & operation.andMask) | operation.orMask) & 0xffff;
      break;
    case 'orHigh8':
      state.flags = (state.flags & 0x00ff)
        | ((((state.flags >> 8) & 0xff) | operation.operand) & 0xff) * 0x100;
      break;
    case 'maskOrHigh8': {
      const masked = state.flags & operation.andMask;
      const low = masked & 0x00ff;
      const high = ((masked >> 8) | operation.highOr) & 0xff;
      state.flags = low | (high << 8);
      break;
    }
    case 'andHigh8':
      state.flags = (state.flags & 0x00ff)
        | ((((state.flags >> 8) & 0xff) & operation.operand) << 8);
      break;
    case 'writeByte18':
      state.byte18 = operation.value;
      break;
    default:
      throw new E182Error(
        'state-descriptor-mismatch',
        `unknown post operation ${operation.kind}`,
      );
  }
  return {
    operation: operation.kind,
    virtualAddress: operation.virtualAddress,
    virtualAddressHex: hex32(operation.virtualAddress),
    bytesHex: operation.bytesHex,
    beforeFlagsHex: `0x${hex(beforeFlags, 4)}`,
    afterFlagsHex: `0x${hex(state.flags, 4)}`,
    beforeByte18: beforeByte18,
    afterByte18: state.byte18,
  };
}

function buildHelperDescriptors(buffer, parsed) {
  const rows = HELPER_DESCRIPTOR_SPECS.map((spec) => {
    const anchors = [];
    verifyBaseBlock(
      buffer,
      parsed,
      spec,
      anchors,
      Buffer.from('53538bcf66895f14c70790e86600', 'hex'),
      Buffer.from('885f18', 'hex'),
    );
    const base = applyBaseBuilderCalls(spec.hasLastBuilderCall);
    const state = { flags: base.flags, byte18: 0 };
    const trace = [];
    for (const operation of spec.postOps) {
      const expected = Buffer.from(operation.bytesHex, 'hex');
      const checked = binarySlice(
        buffer,
        parsed,
        operation.virtualAddress,
        expected.length,
      );
      requireCondition(
        checked.bytes.equals(expected),
        'state-descriptor-mismatch',
        `0x${hex(spec.offset)}: post op mismatch at 0x${hex(operation.virtualAddress)}`,
      );
      anchors.push({
        id: `descriptor.${hex(spec.offset)}.op.${trace.length + 1}`,
        virtualAddress: operation.virtualAddress,
        virtualAddressHex: hex32(operation.virtualAddress),
        fileOffsetHex: hex32(checked.offset),
        bytesHex: operation.bytesHex,
        bytes: expected.length,
        matched: true,
        meaning: operation.kind,
      });
      trace.push(applyDescriptorPostOp(operation, state));
    }
    return {
      slot: spec.slot,
      offset: `+0x${hex(spec.offset, 3)}`,
      offsetDecimal: spec.offset,
      baseStartHex: hex32(spec.baseStart),
      baseFlags: base.flags,
      baseFlagsHex: base.flagsHex,
      baseTrace: base.steps,
      initialByte18: 0,
      postOperations: trace,
      flags: state.flags,
      flagsHex: `0x${hex(state.flags, 4)}`,
      flagsDecimal: state.flags,
      byte18: state.byte18,
      byte18Hex: `0x${hex(state.byte18, 2)}`,
      anchors,
      baseBytesPinnedFull: Boolean(spec.baseBytesHex),
    };
  });
  return {
    templateCopy: {
      sourceFunction: 'FUN_006111a0',
      destinationOffset: '+0x22c',
      dwordCount: 0x35,
    },
    baseBuilderCalls: [
      'FUN_00401dd0(0, 0)',
      'FUN_00401da0(6, 0xf, 1)',
      'FUN_00401da0(7, 0xf, 5)',
      'FUN_00401dd0(0, 9)',
      'FUN_00401da0(0, 7, 10) for slots 0..8 only',
    ],
    executor: 'FUN_00611440',
    correction: {
      anchors: ['0x0061154f', '0x00611ade'],
      instruction: '66 81 60 14 1f fe',
      decodedOperation: 'and word ptr [eax+0x14], 0xfe1f',
      effect: 'slots +0x1fc and +0x21c become 0x0001 after the 16-bit mask; the E1 interim value is not final',
    },
    rows,
  };
}

function buildDefaultStateContract(buffer, parsed, stateCacheInit, helperDescriptors) {
  const anchors = verifyAnchors(buffer, parsed, DEFAULT_STATE_ANCHORS);
  const generic = stateCacheInit.genericDescriptor;
  const tableC = stateCacheInit.tables.find((table) => table.id === 'cullTableC');
  const zFunctionTable = stateCacheInit.tables.find(
    (table) => table.id === 'zFunctionTable',
  );
  const drawModeDefault = 0;
  const cullDefaultRaw = tableC.values[
    stateCacheInit.selector.value + drawModeDefault * 2
  ];
  const zWriteDefaultRaw = (generic.flags >> 1) & 1;
  const zFuncDefaultRaw = (generic.flags & 1) === 0
    ? 8
    : zFunctionTable.values[generic.byte18];
  const specialDescriptor = helperDescriptors.rows.find(
    (row) => row.offset === '+0x20c',
  );
  return {
    status: 'default-property-chain-closed-runtime-semantics-partial',
    anchors,
    resolvedDefaults: [
      {
        field: 'drawMode',
        value: drawModeDefault,
        evidenceGrade: 'A-static',
        proof:
          'FUN_005b2380 writes NiStencilProperty +0x34 = 0; selector is initialized independently to 0',
        runtimeActiveDescriptorSelectionProven: false,
      },
      {
        field: 'cullMode',
        rawValue: cullDefaultRaw,
        evidenceGrade: 'A-static-raw+B-api-alias',
        proof:
          `tableC[selector=${stateCacheInit.selector.value} + drawMode=${drawModeDefault}*2] = ${cullDefaultRaw}; FUN_00610a60 also initializes raw state 0x16 to 2`,
        runtimeDeviceObserved: false,
      },
      {
        field: 'zWriteEnable',
        rawValue: zWriteDefaultRaw,
        evidenceGrade: 'A-static-raw',
        proof:
          'generic descriptor flags 0x00ec has bit1 clear; FUN_00610620 submits raw state 0x0e with that bit',
        descriptorOverridePresent: true,
        runtimeDeviceObserved: false,
      },
      {
        field: 'zFunc',
        rawValue: zFuncDefaultRaw,
        evidenceGrade: 'A-static-raw+B-api-alias',
        proof:
          'generic descriptor flags bit0 is clear, so FUN_00610620 forces raw state 0x17 to 8; FUN_00610a60 also initializes raw 0x17 to 8',
        runtimeDeviceObserved: false,
      },
      {
        field: 'zEnable',
        rawAllowedValues: [1, 2],
        nonzero: true,
        exactRuntimeBranchValueProven: false,
        evidenceGrade: 'A-static-branch-domain',
        proof:
          'FUN_00610a60 selects 1 or 2 from byte +0xe4 and bit4 of +0xe0; both observed branches submit raw state 7 with a nonzero value',
        runtimeDeviceObserved: false,
      },
    ],
    d3d8AliasBoundary: {
      grade: 'B-api-alias',
      runtimeHeaderOrDeviceCaptureObserved: false,
      cullRaw: { 1: 'D3DCULL_NONE', 2: 'D3DCULL_CW', 3: 'D3DCULL_CCW' },
      zFuncRaw: { 8: 'D3DCMP_ALWAYS' },
      rawStateNames: {
        7: 'ZENABLE',
        14: 'ZWRITEENABLE',
        22: 'CULLMODE',
        23: 'ZFUNC',
      },
    },
    niStencilConstructorDefaults: {
      enabled: false,
      testFunction: 4,
      reference: 0,
      mask: 0xffffffff,
      failAction: 0,
      zFailAction: 0,
      passAction: 3,
      drawMode: 0,
    },
    specialDescriptorBoundary: {
      offset: specialDescriptor.offset,
      flags: specialDescriptor.flags,
      flagsHex: specialDescriptor.flagsHex,
      byte18: specialDescriptor.byte18,
      byte18Hex: specialDescriptor.byte18Hex,
      readerInstruction: 'mov eax, dword ptr [ebx+0x18]',
      zFunctionIndexExpression:
        'stateCache + 0x1c8 + descriptorDwordAt0x18 * 4',
      normalZFunctionTableRange: '+0x1c8..+0x1e4 (8 entries)',
      specialTargetOffsetAtByte18Only: '+0x3c8',
      downstreamConsumptionProven: false,
    },
    unresolved: [
      'runtime active descriptor selection across object property lists',
      'actual ZENABLE branch value and device behavior for raw 1 versus 2',
      'tail bytes at descriptor +0x19..+0x1b and downstream handling of byte +0x18 = 0x80',
      'live D3D8 setter calls, GPU rasterization, stencil/depth test effects, and pixel parity',
    ],
  };
}

function buildConsumerChain(
  buffer,
  parsed,
  stateCacheInit,
  helperDescriptors,
) {
  const consumerAnchors = verifyAnchors(buffer, parsed, CONSUMER_ANCHORS);
  const helperReadAnchors = verifyAnchors(buffer, parsed, HELPER_READ_ANCHORS);
  const cullTable = stateCacheInit.tables.find(
    (table) => table.id === 'cullTableC',
  );
  const zFunctionTable = stateCacheInit.tables.find(
    (table) => table.id === 'zFunctionTable',
  );
  return {
    submitObjectFunction: 'FUN_00608900 -> FUN_00610620',
    stateCacheFunction: 'FUN_00610620',
    stateCacheFunctionHex: '0x00610620',
    receiverExpression: 'renderer+0x568',
    objectExpression: 'renderer+0x0c',
    descriptorAccess:
      'object+0x34 holds the descriptor; flags +0x14 control raw 0x0e and the bit0/table selector path for raw 0x17; dword +0x18 indexes stateCache+0x1c8',
    zWriteExpression: '(descriptor.flags >> 1) & 1',
    zFuncExpression:
      '(descriptor.flags & 1) ? zFunctionTable[descriptor.dword18] : 8',
    cullExpression:
      'cullTableC[selector(+0x1b4) + object.drawMode(+0x34) * 2]',
    selectedCullTable: cullTable,
    selectedZFunctionTable: zFunctionTable,
    stencilCullFunction: 'FUN_00611010',
    stencilCullFunctionHex: '0x00611010',
    stencilFields: {
      enabled: '+0x18',
      testFunction: '+0x1c',
      reference: '+0x20',
      mask: '+0x24',
      failAction: '+0x28',
      zFailAction: '+0x2c',
      passAction: '+0x30',
      drawMode: '+0x34',
    },
    rawStates: {
      cull: 0x16,
      zWrite: 0x0e,
      zFunc: 0x17,
      stencilEnable: 0x34,
      stencilFail: 0x35,
      stencilZFail: 0x36,
      stencilPass: 0x37,
      stencilTestFunction: 0x38,
      stencilReference: 0x39,
      stencilMask: 0x3a,
    },
    helperDescriptorCount: helperDescriptors.rows.length,
    helperReadAnchorCount: helperReadAnchors.length,
    helperReadAnchors,
    anchors: consumerAnchors,
  };
}

function validatePeExpectations(parsed) {
  const expectedSections = ['.text', '.rdata', '.data', '.data1', '.rsrc'];
  requireCondition(
    parsed.machine === 0x014c
      && parsed.sectionCount === 5
      && parsed.optionalMagic === 0x010b
      && parsed.imageBase === 0x00400000
      && parsed.entryPointVa === 0x00595bd0
      && parsed.sizeOfImage === 0x004d2000
      && parsed.sections.map((section) => section.name).join('|')
        === expectedSections.join('|'),
    'binary-identity-mismatch',
    JSON.stringify(parsed),
  );
  return parsed;
}

export function verifyClientBinary(rootDirectory = REPO_ROOT) {
  const entry = readPinnedFile(rootDirectory, CLIENT_BINARY_PIN);
  const parsed = validatePeExpectations(parsePe32(entry.buffer));
  return {
    file: entry.identity,
    pe: parsed,
  };
}

export function analyzeBinary(buffer) {
  const parsed = validatePeExpectations(parsePe32(buffer));
  const functions = verifyFunctions(buffer, parsed);
  const receiverAnchors = verifyAnchors(buffer, parsed, RECEIVER_ANCHORS);
  const directCalls = verifyDirectCalls(buffer, parsed);
  const stateCacheInit = buildStateCacheInit(buffer, parsed);
  const helperDescriptors = buildHelperDescriptors(buffer, parsed);
  const defaultStateContract = buildDefaultStateContract(
    buffer,
    parsed,
    stateCacheInit,
    helperDescriptors,
  );
  const consumerChain = buildConsumerChain(
    buffer,
    parsed,
    stateCacheInit,
    helperDescriptors,
  );
  const receiverOwnership = {
    resolved: true,
    conflictResolved: true,
    stateCache: {
      factory: 'FUN_00610580',
      allocationBytes: 0x121c,
      initializer: 'FUN_006101a0',
      rendererField: '+0x568',
      callSite: '0x006041c1',
      anchors: receiverAnchors.filter((anchor) => (
        anchor.id.startsWith('renderer.state-cache')
        || anchor.id === 'state-cache.zfunc-write'
      )),
    },
    helper: {
      factory: 'FUN_00611390',
      allocationBytes: 0xb38,
      initializer: 'FUN_006111a0',
      rendererField: '+0x57c',
      callSite: '0x006042e5',
      templateCopy: '+0x22c / 0x35 dwords',
      descriptorExecutor: 'FUN_00611440',
      descriptorSlots: helperDescriptors.rows.map((row) => row.offset),
      anchors: receiverAnchors.filter((anchor) => (
        anchor.id.startsWith('helper.')
        || anchor.id === 'helper.zfunc-write'
      )),
    },
    bigRuntimeObject: {
      allocationBytes: 0x5c68,
      storedAtHelperField: '+0x0c',
      helperBackReference: '+0x5c60',
      rendererBackReference: '+0x5c58',
      anchors: receiverAnchors.filter((anchor) => (
        anchor.id.startsWith('big-object.')
        || anchor.id === 'helper.big-object-size'
      )),
    },
    conflictingWriters: [
      {
        address: '0x00610423',
        function: 'FUN_006101a0',
        receiver: 'stateCache',
        receiverSlot: 'renderer+0x568',
        offset: '+0x1c8',
        value: 8,
      },
      {
        address: '0x00611d7b',
        function: 'FUN_00611440',
        receiver: 'helper',
        receiverSlot: 'renderer+0x57c',
        offset: '+0x1c8',
        value: 1,
      },
    ],
    conclusion:
      'The two +0x1c8 writes target distinct receiver objects initialized and cross-linked on separate renderer fields; they no longer conflict.',
    anchors: receiverAnchors,
  };
  return {
    pe: parsed,
    functions,
    directCalls,
    receiverOwnership,
    stateCacheInit,
    helperDescriptors,
    defaultStateContract,
    consumerChain,
    openBoundaries: [
      'runtime active descriptor selection',
      'ZENABLE exact branch and D3D8 device behavior',
      'descriptor byte18=0x80 downstream consumption',
      'client runtime capture and pixel parity',
    ],
  };
}

export const EXPECTED_W060_FAILURE_CODES = Object.freeze([
  'default-property-descriptor-chain-unresolved',
  'default-state-semantics-unproven',
  'environment-state-consumer-loss',
  'grounding-mismatch-candidates',
  'nif-state-export-fields-missing',
  'original-nif-state-semantics-not-established',
  'runtime-adjudication-required',
  'terrain-decomposition-residual-beyond-3m',
  'terrain-decomposition-unexplained',
]);

const EXPECTED_W060_COUNTS = Object.freeze({
  candidateCount: 883,
  classCounts: Object.freeze({
    'environment-group': 279,
    bridge: 52,
    building: 552,
  }),
  zoneCounts: Object.freeze({
    199: 220,
    299: 280,
    399: 150,
    410: 4,
    499: 153,
    599: 76,
  }),
  decompositionCounts: Object.freeze({
    anchorBelow3: 556,
    wholeGeometryBelow3: 362,
    worstVertexBelow3: 359,
    terrainRiseAtWorstVertexOver3: 228,
    anyTermExceeds3: 811,
    noTermExceeds3: 72,
    wholeGeometryOnlyWithoutWorstVertexBelow3: 3,
    residualBeyond3: 219,
  }),
});

function sameJson(left, right) {
  return JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right));
}

function sortedCounts(entries) {
  return Object.fromEntries(
    Object.entries(entries).sort(([left], [right]) => (
      left < right ? -1 : left > right ? 1 : 0
    )),
  );
}

function countBy(rows, selector) {
  const counts = {};
  for (const row of rows) {
    const key = String(selector(row));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return sortedCounts(counts);
}

export function validateW060Baseline(report) {
  requireCondition(
    report.schema === 'gayax-rf-w060-building-terrain-state-qa-v1'
      && report.schemaVersion === 1
      && report.workItem === 'RF-W060'
      && report.status === 'FAIL'
      && report.evidenceGrade === 'C',
    'w060-baseline-mismatch',
    'W060 report identity, status or evidence grade drift',
  );
  requireCondition(
    sameJson(report.failureCodes, EXPECTED_W060_FAILURE_CODES),
    'w060-baseline-mismatch',
    `failureCodes: ${JSON.stringify(report.failureCodes)}`,
  );
  const summary = report.summary;
  requireCondition(
    summary.rawCandidateCount === EXPECTED_W060_COUNTS.candidateCount
      && sameJson(summary.candidateClassCounts, EXPECTED_W060_COUNTS.classCounts)
      && sameJson(summary.candidateZoneCounts, EXPECTED_W060_COUNTS.zoneCounts)
      && sameJson(
        summary.decompositionCounts,
        EXPECTED_W060_COUNTS.decompositionCounts,
      )
      && report.terrainDecomposition.candidates.length
        === EXPECTED_W060_COUNTS.candidateCount,
    'w060-baseline-mismatch',
    'W060 candidate census or decomposition count drift',
  );
  const model = report.nifStateCensus.modelLevel;
  const lookup = report.nifStateCensus.lookupLevel;
  const stateExport = report.exportConsumerBoundary;
  requireCondition(
    model.referencedModelNifCount === 149
      && model.totalShapes === 6707
      && model.appCulledShapes === 5667
      && model.visibleShapes === 1040
      && model.visibleExplicitStencil === 21
      && model.visibleMissingStencil === 1019
      && model.visibleWithZBuffer === 1040
      && model.zBufferFlags['1'] === 10
      && model.zBufferFlags['3'] === 1030
      && lookup.componentModelLookupCount === 813
      && lookup.totalShapes === 12743
      && lookup.appCulledShapes === 10025
      && lookup.visibleShapes === 2718
      && lookup.visibleExplicitStencil === 58
      && lookup.visibleMissingStencil === 2660
      && lookup.visibleWithZBuffer === 2718
      && lookup.zBufferFlags['1'] === 25
      && lookup.zBufferFlags['3'] === 2693
      && lookup.zBufferFunctions['3'] === 2718
      && stateExport.export.groupAssetCount === 40
      && stateExport.export.exportedPrimitiveCount === 2718
      && stateExport.export.exportedMaterialCount === 2718
      && stateExport.export.exportedVertexCount === 289728
      && stateExport.export.allPrimitivesDoubleSided === true
      && stateExport.export.allMaterialsDoubleSided === true
      && stateExport.export.primitivesWithStencilField === 0
      && stateExport.export.primitivesWithZBufferField === 0
      && stateExport.export.primitivesWithDrawModeField === 0
      && stateExport.export.primitivesWithCullModeField === 0,
    'w060-baseline-mismatch',
    'W060 NIF state census or Web export loss baseline drift',
  );
  return {
    status: report.status,
    evidenceGrade: report.evidenceGrade,
    failureCodes: [...report.failureCodes],
    rawCandidateCount: summary.rawCandidateCount,
    candidateClassCounts: { ...summary.candidateClassCounts },
    candidateZoneCounts: { ...summary.candidateZoneCounts },
    decompositionCounts: { ...summary.decompositionCounts },
    modelLevel: structuredClone(model),
    lookupLevel: structuredClone(lookup),
    export: structuredClone(stateExport.export),
  };
}

function findLineNumbers(lines, pattern) {
  const matches = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (pattern.test(lines[index])) matches.push(index + 1);
    pattern.lastIndex = 0;
  }
  return matches;
}

function findFunctionRange(lines, functionName) {
  const pattern = new RegExp(
    `^\\s*(?:export\\s+)?function\\s+${functionName}\\s*\\(`,
  );
  const startIndex = lines.findIndex((line) => pattern.test(line));
  requireCondition(
    startIndex >= 0,
    'source-contract-mismatch',
    `missing function ${functionName}`,
  );
  let depth = 0;
  let seenOpeningBrace = false;
  for (let index = startIndex; index < lines.length; index += 1) {
    for (const character of lines[index]) {
      if (character === '{') {
        depth += 1;
        seenOpeningBrace = true;
      } else if (character === '}') {
        depth -= 1;
      }
    }
    if (seenOpeningBrace && depth === 0) {
      return { startLine: startIndex + 1, endLine: index + 1 };
    }
  }
  throw new E182Error(
    'source-contract-mismatch',
    `unterminated function ${functionName}`,
  );
}

function linesInRange(lines, startLine, endLine) {
  return lines.slice(startLine - 1, endLine);
}

function buildEnvironmentSourceContract(entry) {
  const lines = entry.text.split(/\r?\n/u);
  const doubleSidedLines = findLineNumbers(lines, /^\s*doubleSided:\s*true,\s*$/u);
  const stateTokenLines = findLineNumbers(
    lines,
    /\b(?:stencil|zBuffer|drawMode|cullMode)\b/iu,
  );
  requireCondition(
    sameJson(doubleSidedLines, [755, 777])
      && stateTokenLines.length === 0,
    'source-contract-mismatch',
    JSON.stringify({ doubleSidedLines, stateTokenLines }),
  );
  return {
    path: entry.pin.path,
    bytes: entry.identity.bytes,
    lines: entry.identity.lines,
    sha256: entry.identity.sha256,
    doubleSidedTrueLines: doubleSidedLines,
    stateTokenLineNumbers: stateTokenLines,
    stateTokenPattern: '\\b(?:stencil|zBuffer|drawMode|cullMode)\\b',
    currentExporterPreservesRawState: false,
  };
}

function buildRendererSourceContract(entry) {
  const lines = entry.text.split(/\r?\n/u);
  const ranges = Object.fromEntries(
    [
      'drawTerrain',
      'drawSceneModelOpaque',
      'drawSceneModelBlended',
      'drawEnvironment',
      'drawEnvironmentBlendedPass',
      'parseWaterZBufferProperty',
      'drawWaterRuntimeGpu',
    ].map((name) => [name, findFunctionRange(lines, name)]),
  );
  requireCondition(
    sameJson(ranges.drawTerrain, { startLine: 15498, endLine: 15673 })
      && sameJson(ranges.drawSceneModelOpaque, {
        startLine: 16288,
        endLine: 16301,
      })
      && sameJson(ranges.drawSceneModelBlended, {
        startLine: 16303,
        endLine: 16315,
      })
      && sameJson(ranges.drawEnvironment, {
        startLine: 16317,
        endLine: 16335,
      })
      && sameJson(ranges.drawEnvironmentBlendedPass, {
        startLine: 16337,
        endLine: 16342,
      })
      && sameJson(ranges.parseWaterZBufferProperty, {
        startLine: 911,
        endLine: 956,
      })
      && sameJson(ranges.drawWaterRuntimeGpu, {
        startLine: 8852,
        endLine: 8938,
      }),
    'source-contract-mismatch',
    JSON.stringify(ranges),
  );
  const environmentRanges = [
    ranges.drawTerrain,
    ranges.drawSceneModelOpaque,
    ranges.drawSceneModelBlended,
    ranges.drawEnvironment,
    ranges.drawEnvironmentBlendedPass,
  ];
  const environmentPropertyReferenceLines = [];
  for (const range of environmentRanges) {
    const slice = linesInRange(lines, range.startLine, range.endLine);
    slice.forEach((line, index) => {
      if (
        /stencil|zBuffer|drawMode|cullMode|materialState|\.depthTest|\.depthWrite|\.depthFunction|shape\.|entry\.material|material\./iu
          .test(line)
      ) {
        environmentPropertyReferenceLines.push(range.startLine + index);
      }
    });
  }
  environmentPropertyReferenceLines.sort((left, right) => left - right);
  requireCondition(
    environmentPropertyReferenceLines.length === 0,
    'source-contract-mismatch',
    JSON.stringify(environmentPropertyReferenceLines),
  );
  const cullDisableCalls = [];
  for (const [functionName, range] of [
    ['drawTerrain', ranges.drawTerrain],
    ['drawSceneModelOpaque', ranges.drawSceneModelOpaque],
    ['drawSceneModelBlended', ranges.drawSceneModelBlended],
  ]) {
    linesInRange(lines, range.startLine, range.endLine).forEach((line, index) => {
      if (line.includes('gl.disable(gl.CULL_FACE);')) {
        cullDisableCalls.push({
          functionName,
          line: range.startLine + index,
        });
      }
    });
  }
  requireCondition(
    sameJson(cullDisableCalls, [
      { functionName: 'drawTerrain', line: 15508 },
      { functionName: 'drawSceneModelOpaque', line: 16294 },
      { functionName: 'drawSceneModelBlended', line: 16310 },
      { functionName: 'drawSceneModelBlended', line: 16314 },
    ]),
    'source-contract-mismatch',
    JSON.stringify(cullDisableCalls),
  );
  const environmentCalls = {
    opaque: findLineNumbers(
      lines,
      /drawSceneModelOpaque\(entries, cameraEye, viewProjection\);/u,
    ).filter((line) => (
      line >= ranges.drawEnvironment.startLine
      && line <= ranges.drawEnvironment.endLine
    )),
    blended: findLineNumbers(
      lines,
      /drawSceneModelBlended\(entries, cameraEye, viewProjection\);/u,
    ).filter((line) => (
      line >= ranges.drawEnvironmentBlendedPass.startLine
      && line <= ranges.drawEnvironmentBlendedPass.endLine
    )),
  };
  requireCondition(
    sameJson(environmentCalls.opaque, [16334])
      && sameJson(environmentCalls.blended, [16341]),
    'source-contract-mismatch',
    JSON.stringify(environmentCalls),
  );
  const waterLines = lines.map((line, index) => ({
    line: index + 1,
    text: line,
  }));
  const waterReferenceLines = waterLines
    .filter(({ line, text }) => (
      line >= 1250
      && line <= 1410
      && (/zBuffer|parseWaterZBufferProperty/u.test(text))
    ))
    .map(({ line }) => line);
  requireCondition(
    waterReferenceLines.includes(1267)
      && waterReferenceLines.includes(1280)
      && waterReferenceLines.includes(1388)
      && waterReferenceLines.includes(1392),
    'source-contract-mismatch',
    JSON.stringify(waterReferenceLines),
  );
  return {
    path: entry.pin.path,
    bytes: entry.identity.bytes,
    lines: entry.identity.lines,
    sha256: entry.identity.sha256,
    ranges,
    cullDisableCalls,
    environmentCalls,
    environmentPropertyReferenceLines,
    environmentPathStencilOrDepthPropertyReference: false,
    waterSeparateZBufferContract: {
      present: true,
      parserRange: ranges.parseWaterZBufferProperty,
      drawRange: ranges.drawWaterRuntimeGpu,
      zBufferReferenceLines: waterReferenceLines,
      shapeZBbufferMetadataLine: 1267,
      parseCallLine: 1280,
      rawDepthWriteLine: 1388,
      depthFunctionCodeLine: 1392,
    },
  };
}

export function buildNifStateExportContract({
  w060Report,
  environmentEntry,
  rendererEntry,
}) {
  const model = structuredClone(w060Report.nifStateCensus.modelLevel);
  const lookup = structuredClone(w060Report.nifStateCensus.lookupLevel);
  const exportData = structuredClone(w060Report.exportConsumerBoundary.export);
  const gates = structuredClone(w060Report.exportConsumerBoundary.gates);
  const environmentSource = buildEnvironmentSourceContract(environmentEntry);
  const rendererSource = buildRendererSourceContract(rendererEntry);
  return {
    rawStateCensus: {
      source: 'pinned RF-W060 report',
      modelLevel: model,
      lookupLevel: lookup,
      consistency: structuredClone(w060Report.nifStateCensus.consistency),
    },
    visibilityStateGap: {
      visibleShapes: lookup.visibleShapes,
      explicitStencilShapes: lookup.visibleExplicitStencil,
      missingStencilShapes: lookup.visibleMissingStencil,
      zBufferCoveredShapes: lookup.visibleWithZBuffer,
      explicitStencilStates: { ...lookup.stencilStates },
      zBufferFlags: { ...lookup.zBufferFlags },
      zBufferFunctions: { ...lookup.zBufferFunctions },
      explicitVisibleStencilAllDisabledDrawMode3:
        lookup.stencilStates['enabled=false|drawMode=3|flags=0']
          === lookup.visibleExplicitStencil,
    },
    exportAggregate: {
      groupAssetCount: exportData.groupAssetCount,
      exportedPrimitiveCount: exportData.exportedPrimitiveCount,
      exportedMaterialCount: exportData.exportedMaterialCount,
      exportedVertexCount: exportData.exportedVertexCount,
      allPrimitivesDoubleSided: exportData.allPrimitivesDoubleSided,
      allMaterialsDoubleSided: exportData.allMaterialsDoubleSided,
      primitivesWithStencilField: exportData.primitivesWithStencilField,
      primitivesWithZBufferField: exportData.primitivesWithZBufferField,
      primitivesWithDrawModeField: exportData.primitivesWithDrawModeField,
      primitivesWithCullModeField: exportData.primitivesWithCullModeField,
      hardcodedDoubleSidedLineNumbers:
        [...exportData.hardcodedDoubleSidedLineNumbers],
      environmentMeshStateTokenLineNumbers:
        [...exportData.environmentMeshStateTokenLineNumbers],
      rawVisibleShapes: exportData.rawVisibleShapes,
      rawExplicitVisibleStencilShapes:
        exportData.rawExplicitVisibleStencilShapes,
      rawVisibleShapesWithZBuffer: exportData.rawVisibleShapesWithZBuffer,
      exportVisibleShapeCountMatchesRaw:
        exportData.exportVisibleShapeCountMatchesRaw,
      missingFieldCoverage: {
        stencil: exportData.exportedPrimitiveCount
          - exportData.primitivesWithStencilField,
        zBuffer: exportData.exportedPrimitiveCount
          - exportData.primitivesWithZBufferField,
        drawMode: exportData.exportedPrimitiveCount
          - exportData.primitivesWithDrawModeField,
        cullMode: exportData.exportedPrimitiveCount
          - exportData.primitivesWithCullModeField,
      },
    },
    sourceContract: {
      environmentMesh: environmentSource,
      worldRenderer: rendererSource,
    },
    w060Gates: gates,
    verdict: {
      exportFieldsMissing: true,
      environmentConsumerLossPresent: true,
      rawVisibleStatePreservedInWeb: false,
      separateWaterZBufferContractPresent: true,
      currentExporterParityProven: false,
      runtimeMaterialPixelParityProven: false,
    },
    boundary:
      'Static export/consumer loss only: NIF raw stencil/ZBuffer descriptors are available in the pinned census, but 2718 environment primitives export none of the fields and the environment renderer path disables culling without consuming per-primitive state. Water has a separate ZBuffer contract and is not evidence of environment state retention.',
  };
}

function normalizeTriggerCodes(triggers) {
  const codes = [];
  if (triggers.supportFloating) codes.push('support-floating');
  if (triggers.terrainPenetration) codes.push('terrain-penetration');
  if (triggers.unevenSupport) codes.push('uneven-support');
  if (triggers.bridgeCandidate) codes.push('bridge-candidate');
  return codes.join('+');
}

function driverFor(geometryExcursion, terrainRise) {
  const geometryOver = geometryExcursion > 3;
  const terrainOver = terrainRise > 3;
  if (geometryOver && terrainOver) return 'terrain-rise+geometry-excursion';
  if (terrainOver) return 'terrain-rise-only';
  if (geometryOver) return 'geometry-excursion-only';
  return 'neither';
}

function numericStats(rows, selector) {
  const values = rows.map(selector);
  return {
    count: values.length,
    min: roundTo(Math.min(...values), 9),
    max: roundTo(Math.max(...values), 9),
    mean: roundTo(
      values.reduce((total, value) => total + value, 0) / values.length,
      9,
    ),
  };
}

function compareResidualAscending(left, right) {
  if (left.residualVsAnchorPlusMin !== right.residualVsAnchorPlusMin) {
    return left.residualVsAnchorPlusMin - right.residualVsAnchorPlusMin;
  }
  return left.instanceId < right.instanceId
    ? -1
    : left.instanceId > right.instanceId
      ? 1
      : 0;
}

function compareResidualDescending(left, right) {
  if (left.residualVsAnchorPlusMin !== right.residualVsAnchorPlusMin) {
    return right.residualVsAnchorPlusMin - left.residualVsAnchorPlusMin;
  }
  return left.instanceId < right.instanceId
    ? -1
    : left.instanceId > right.instanceId
      ? 1
      : 0;
}

function normalizeTerrainRow(row) {
  const geometryExcursion = row.worstGeometryOffset
    - row.wholeMinOffsetFromElevation;
  const terrainRise = -row.worstTerrainDelta;
  const supportDerivedResidual = row.supportGapMin
    - (row.anchorGap + row.wholeMinOffsetFromElevation);
  const termDerivedResidual = geometryExcursion - terrainRise;
  const supportIdentityError = supportDerivedResidual
    - row.residualVsAnchorPlusMin;
  const termIdentityError = termDerivedResidual
    - row.residualVsAnchorPlusMin;
  const triggerCodes = normalizeTriggerCodes(row.triggers);
  const expectedTerms = {
    anchorBelowTerrain: row.anchorGap < -3,
    geometryBelowOrigin: row.wholeMinOffsetFromElevation < -3,
    worstVertexBelowOrigin: row.worstGeometryOffset < -3,
    terrainRiseAtWorstVertex: row.worstTerrainDelta < -3,
  };
  requireCondition(
    triggerCodes === row.triggerCodes.join('+')
      && sameJson(expectedTerms, row.termsExceed3),
    'terrain-residual-contract-mismatch',
    `${row.instanceId}: trigger or threshold flag drift`,
  );
  return {
    instanceId: row.instanceId,
    zoneId: row.zoneId,
    assetId: row.assetId,
    assetClass: row.assetClass,
    sourceZoneId: row.sourceZoneId,
    flags: row.flags,
    componentCount: row.componentCount,
    worstComponentIndex: row.worstComponentIndex,
    supportGapMin: row.supportGapMin,
    anchorGap: row.anchorGap,
    wholeMinOffsetFromElevation: row.wholeMinOffsetFromElevation,
    worstGeometryOffset: row.worstGeometryOffset,
    worstTerrainDelta: row.worstTerrainDelta,
    residualVsAnchorPlusMin: row.residualVsAnchorPlusMin,
    geometryExcursion: roundTo(geometryExcursion, 9),
    terrainRise: roundTo(terrainRise, 9),
    supportDerivedResidual: roundTo(supportDerivedResidual, 9),
    termDerivedResidual: roundTo(termDerivedResidual, 9),
    supportIdentityError: roundTo(supportIdentityError, 9),
    termIdentityError: roundTo(termIdentityError, 9),
    maxIdentityError: roundTo(
      Math.max(Math.abs(supportIdentityError), Math.abs(termIdentityError)),
      9,
    ),
    termsExceed3: { ...row.termsExceed3 },
    triggers: { ...row.triggers },
    triggerCodes: [...row.triggerCodes],
    driver: driverFor(geometryExcursion, terrainRise),
  };
}

export function buildTerrainResidualMatrix(w060Report) {
  validateW060Baseline(w060Report);
  const sourceCandidates = w060Report.terrainDecomposition.candidates;
  const normalized = sourceCandidates.map(normalizeTerrainRow);
  const recomputedCounts = {
    anchorBelow3: normalized.filter(
      (row) => row.termsExceed3.anchorBelowTerrain,
    ).length,
    wholeGeometryBelow3: normalized.filter(
      (row) => row.termsExceed3.geometryBelowOrigin,
    ).length,
    worstVertexBelow3: normalized.filter(
      (row) => row.termsExceed3.worstVertexBelowOrigin,
    ).length,
    terrainRiseAtWorstVertexOver3: normalized.filter(
      (row) => row.termsExceed3.terrainRiseAtWorstVertex,
    ).length,
    anyTermExceeds3: normalized.filter((row) => (
      row.termsExceed3.anchorBelowTerrain
      || row.termsExceed3.worstVertexBelowOrigin
      || row.termsExceed3.terrainRiseAtWorstVertex
    )).length,
    noTermExceeds3: normalized.filter((row) => !(
      row.termsExceed3.anchorBelowTerrain
      || row.termsExceed3.worstVertexBelowOrigin
      || row.termsExceed3.terrainRiseAtWorstVertex
    )).length,
    wholeGeometryOnlyWithoutWorstVertexBelow3: normalized.filter((row) => (
      row.termsExceed3.geometryBelowOrigin
      && !row.termsExceed3.worstVertexBelowOrigin
    )).length,
    residualBeyond3: normalized.filter(
      (row) => row.residualVsAnchorPlusMin < -3,
    ).length,
  };
  requireCondition(
    sameJson(recomputedCounts, EXPECTED_W060_COUNTS.decompositionCounts)
      && sameJson(
        countBy(normalized, (row) => row.assetClass),
        EXPECTED_W060_COUNTS.classCounts,
      )
      && sameJson(
        countBy(normalized, (row) => row.zoneId),
        Object.fromEntries(
          Object.entries(EXPECTED_W060_COUNTS.zoneCounts)
            .map(([zone, count]) => [String(zone), count]),
        ),
      ),
    'terrain-residual-contract-mismatch',
    JSON.stringify({ recomputedCounts }),
  );
  const maxIdentityError = Math.max(
    ...normalized.map((row) => row.maxIdentityError),
  );
  requireCondition(
    maxIdentityError <= 0.000002,
    'terrain-residual-contract-mismatch',
    `identity error ${maxIdentityError}`,
  );
  const residualBeyond3 = normalized
    .filter((row) => row.residualVsAnchorPlusMin < -3)
    .sort(compareResidualAscending);
  const noTermExceeds3 = normalized
    .filter((row) => !(
      row.termsExceed3.anchorBelowTerrain
      || row.termsExceed3.worstVertexBelowOrigin
      || row.termsExceed3.terrainRiseAtWorstVertex
    ))
    .sort(compareResidualAscending);
  const terrainRiseOver3OutsideResidualBeyond3 = normalized
    .filter((row) => (
      row.termsExceed3.terrainRiseAtWorstVertex
      && row.residualVsAnchorPlusMin >= -3
    ))
    .sort(compareResidualDescending);
  const wholeGeometryOnlyWithoutWorstVertexBelow3 = normalized
    .filter((row) => (
      row.termsExceed3.geometryBelowOrigin
      && !row.termsExceed3.worstVertexBelowOrigin
    ))
    .sort((left, right) => (
      left.instanceId < right.instanceId
        ? -1
        : left.instanceId > right.instanceId
          ? 1
          : 0
    ));
  const residualGeometryBands = {
    belowMinus3: residualBeyond3.filter(
      (row) => row.geometryExcursion < -3,
    ).length,
    withinMinus3To3: residualBeyond3.filter(
      (row) => Math.abs(row.geometryExcursion) <= 3,
    ).length,
    above3: residualBeyond3.filter(
      (row) => row.geometryExcursion > 3,
    ).length,
  };
  const quadrants = countBy(residualBeyond3, (row) => row.driver);
  return {
    source: {
      id: 'w060-report',
      path: INPUT_PINS.find((pin) => pin.id === 'w060-report').path,
      bytes: INPUT_PINS.find((pin) => pin.id === 'w060-report').bytes,
      sha256: INPUT_PINS.find((pin) => pin.id === 'w060-report').sha256,
      status: w060Report.status,
      evidenceGrade: w060Report.evidenceGrade,
    },
    thresholdMeters: 3,
    formulas: {
      geometryExcursion:
        'worstGeometryOffset - wholeMinOffsetFromElevation',
      terrainRise: '-worstTerrainDelta',
      termResidual:
        'geometryExcursion - terrainRise = worstGeometryOffset - wholeMinOffsetFromElevation + worstTerrainDelta',
      supportIdentity:
        'supportGapMin - (anchorGap + wholeMinOffsetFromElevation)',
      residualThreshold: 'residualVsAnchorPlusMin < -3',
      identityTolerance: 0.000002,
    },
    baseline: {
      rawCandidateCount: normalized.length,
      classCounts: countBy(normalized, (row) => row.assetClass),
      zoneCounts: countBy(normalized, (row) => row.zoneId),
      decompositionCounts: recomputedCounts,
      maximumReportedIdentityError: roundTo(maxIdentityError, 9),
      identityWithinTolerance: true,
    },
    residualBeyond3: {
      count: residualBeyond3.length,
      definition: 'residualVsAnchorPlusMin < -3',
      zoneCounts: countBy(residualBeyond3, (row) => row.zoneId),
      classCounts: countBy(residualBeyond3, (row) => row.assetClass),
      triggerCounts: countBy(
        residualBeyond3,
        (row) => normalizeTriggerCodes(row.triggers),
      ),
      driverCounts: quadrants,
      residualStats: numericStats(
        residualBeyond3,
        (row) => row.residualVsAnchorPlusMin,
      ),
      geometryExcursionStats: numericStats(
        residualBeyond3,
        (row) => row.geometryExcursion,
      ),
      terrainRiseStats: numericStats(
        residualBeyond3,
        (row) => row.terrainRise,
      ),
      allTerrainRiseOver3: residualBeyond3.every(
        (row) => row.terrainRise > 3,
      ),
      geometryExcursionBands: residualGeometryBands,
      driverConclusion:
        'all 219 rows have terrainRise > 3; 215 are terrain-rise-only and 4 have both terrain rise and positive geometry excursion over 3',
      top10: residualBeyond3.slice(0, 10),
      rows: residualBeyond3,
    },
    noTermExceeds3: {
      count: noTermExceeds3.length,
      definition:
        'anchorBelowTerrain, worstVertexBelowOrigin and terrainRiseAtWorstVertex are all false',
      zoneCounts: countBy(noTermExceeds3, (row) => row.zoneId),
      classCounts: countBy(noTermExceeds3, (row) => row.assetClass),
      triggerCounts: countBy(
        noTermExceeds3,
        (row) => normalizeTriggerCodes(row.triggers),
      ),
      residualStats: numericStats(
        noTermExceeds3,
        (row) => row.residualVsAnchorPlusMin,
      ),
      geometryExcursionStats: numericStats(
        noTermExceeds3,
        (row) => row.geometryExcursion,
      ),
      allResidualWithinMinus3: noTermExceeds3.every(
        (row) => row.residualVsAnchorPlusMin >= -3,
      ),
      rows: noTermExceeds3,
    },
    terrainRiseOver3OutsideResidualBeyond3: {
      count: terrainRiseOver3OutsideResidualBeyond3.length,
      explanation:
        'nine candidates have terrainRise > 3 but positive geometry excursion offsets the term residual to at least -3',
      rows: terrainRiseOver3OutsideResidualBeyond3,
    },
    wholeGeometryOnlyWithoutWorstVertexBelow3: {
      count: wholeGeometryOnlyWithoutWorstVertexBelow3.length,
      explanation:
        'whole geometry extends below -3 while the identified worst vertex is above -3; rows are retained verbatim',
      rows: wholeGeometryOnlyWithoutWorstVertexBelow3,
    },
    adjudicationBoundary: {
      staticDecompositionOnly: true,
      runtimeTerrainOrCollisionObserved: false,
      productMutationAuthorized: false,
      residualBeyond3StillPresentInW060: true,
    },
  };
}

const FAILURE_RESOLUTION_SPECS = Object.freeze([
  Object.freeze({
    id: 'E182-F01',
    code: 'default-property-descriptor-chain-unresolved',
    status: 'closed',
    resolution:
      'Receiver ownership is resolved: FUN_00610580 builds the 0x121c state cache at renderer+0x568, FUN_00611390 builds the 0xb38 helper at renderer+0x57c, and the two +0x1c8 writes target different objects. The generic descriptor, tableC and z-function table are statically recovered.',
    requiredNextEvidence:
      'None for static topology; live active-descriptor selection remains under separate runtime residual boundaries.',
  }),
  Object.freeze({
    id: 'E182-F02',
    code: 'default-state-semantics-unproven',
    status: 'partial',
    resolution:
      'Static defaults are established for drawMode=0, cull raw=2, z-write raw=0 and z-function raw=8; ZENABLE raw is statically 1 or 2 (always nonzero). Exact ZENABLE branch selection and live device/pixel semantics remain open.',
    requiredNextEvidence:
      'Original-client runtime trace of descriptor selection, ZENABLE branch selection, live D3D8 setter calls and pixel output.',
  }),
  Object.freeze({
    id: 'E182-F03',
    code: 'environment-state-consumer-loss',
    status: 'open',
    resolution:
      'The loss remains: environment primitives carry no stencil/ZBuffer/drawMode/cullMode fields and environment/terrain draw paths disable CULL_FACE without per-primitive state consumption. Water has a separate ZBuffer contract only.',
    requiredNextEvidence:
      'Implement and verify per-primitive environment state consumption without flattening explicit NIF state.',
  }),
  Object.freeze({
    id: 'E182-F04',
    code: 'grounding-mismatch-candidates',
    status: 'partial',
    resolution:
      'All 883 candidates are decomposed. Every one of the 219 residual<-3 rows has terrainRise>3 (215 terrain-rise-only, 4 with positive geometry excursion also over 3), and all 72 no-term rows stay at or above -3.',
    requiredNextEvidence:
      'Runtime support/contact adjudication before any building placement, terrain or collision mutation.',
  }),
  Object.freeze({
    id: 'E182-F05',
    code: 'nif-state-export-fields-missing',
    status: 'open',
    resolution:
      'The export gap remains: 2718 visible lookup shapes include 58 explicit stencil descriptors and 2718 ZBuffer descriptors, while all 2718 exported primitives have zero stencil/ZBuffer/drawMode/cullMode fields and hardcode doubleSided=true at environment-mesh.js lines 755 and 777.',
    requiredNextEvidence:
      'Versioned exporter and schema change that preserves raw state fields and rejects silent omission.',
  }),
  Object.freeze({
    id: 'E182-F06',
    code: 'original-nif-state-semantics-not-established',
    status: 'partial',
    resolution:
      'Static raw NIF state, default descriptors, table mapping and export loss are now fixed. Original runtime state selection, descriptor byte18=0x80 consumption and rendered pixel effects are not established.',
    requiredNextEvidence:
      'Original-client NIF load/render capture, D3D8 state trace and pixel comparison.',
  }),
  Object.freeze({
    id: 'E182-F07',
    code: 'runtime-adjudication-required',
    status: 'open',
    resolution:
      'No client, GPU, service or database runtime was executed; all E182 evidence remains grade C static analysis.',
    requiredNextEvidence:
      'Authorized runtime capture and adjudication for state defaults and terrain residuals.',
  }),
  Object.freeze({
    id: 'E182-F08',
    code: 'terrain-decomposition-residual-beyond-3m',
    status: 'partial',
    resolution:
      'The 219 rows remain as the W060 failure cohort. Their term residuals are fully named, but static decomposition does not decide runtime support, collision or placement.',
    requiredNextEvidence:
      'Per-row runtime/triangle-contact adjudication for the retained 219-row matrix.',
  }),
  Object.freeze({
    id: 'E182-F09',
    code: 'terrain-decomposition-unexplained',
    status: 'closed',
    resolution:
      'No unexplained threshold residual remains: all 72 rows whose anchor, worst-vertex and terrain-rise terms are within 3 m have residual between -2.612175 and 1.251709, and all 219 rows below -3 have terrainRise>3.',
    requiredNextEvidence:
      'None for static threshold decomposition; runtime adjudication is tracked separately.',
  }),
]);

export function buildFailureResolutionRows() {
  return FAILURE_RESOLUTION_SPECS.map((spec) => ({
    ...spec,
    w060FailureStillPresent: true,
    w060ReportFailureCount: EXPECTED_W060_FAILURE_CODES.length,
  }));
}

function summarizeFailureResolution(rows) {
  return {
    total: rows.length,
    closed: rows.filter((row) => row.status === 'closed').length,
    partial: rows.filter((row) => row.status === 'partial').length,
    open: rows.filter((row) => row.status === 'open').length,
    allW060FailureCodesStillPresentInBaseline: rows.every(
      (row) => row.w060FailureStillPresent === true,
    ),
  };
}

function validateParentEvidence(e171Entry, d3dEntry) {
  const e171Markers = [
    'FUN_00611010',
    'FUN_00610580',
    'FUN_006101a0',
    'tableC',
    'drawMode=3',
    'doubleSided',
    'NiStencilProperty',
  ];
  const missingE171Markers = e171Markers.filter(
    (marker) => !e171Entry.text.includes(marker),
  );
  requireCondition(
    missingE171Markers.length === 0,
    'parent-evidence-mismatch',
    JSON.stringify(missingE171Markers),
  );
  let d3d;
  try {
    d3d = JSON.parse(d3dEntry.text);
  } catch {
    throw new E182Error(
      'parent-evidence-mismatch',
      'E119 D3D state contract is not valid JSON',
    );
  }
  const submit = d3d.stateSubmissionClosure?.submitStencilCullState;
  const rawPushStates = (submit?.orderedRawPushSites ?? [])
    .map((row) => row.immediate);
  requireCondition(
    d3d.schema === 'gayax.e119.d3d-state-contract.v1'
      && d3d.evidenceId === 'E119'
      && submit?.functionVa === '0x00611010'
      && submit?.cull?.rawState === 22
      && rawPushStates.includes(22)
      && (submit?.orderedDeviceCalls ?? []).some(
        (row) => row.id === 'd3d.stencil_cull.vcall.cull_mode'
          && row.site === '0x0061116a',
      ),
    'parent-evidence-mismatch',
    JSON.stringify({
      schema: d3d.schema,
      functionVa: submit?.functionVa,
      cull: submit?.cull,
      rawPushStates,
    }),
  );
  return {
    E171: {
      path: e171Entry.pin.path,
      bytes: e171Entry.identity.bytes,
      sha256: e171Entry.identity.sha256,
      requiredMarkers: e171Markers,
      allMarkersMatched: true,
      tableCFormulaPreserved: true,
      singleSidedRaycastSeparatedFromRenderCull: true,
    },
    E119: {
      path: d3dEntry.pin.path,
      bytes: d3dEntry.identity.bytes,
      sha256: d3dEntry.identity.sha256,
      schema: d3d.schema,
      evidenceId: d3d.evidenceId,
      submitFunctionVa: submit.functionVa,
      cullRawState: submit.cull.rawState,
      cullRawPushState22: true,
      cullVcallSite: '0x0061116a',
      formulaCorrectionCarriedFromE171:
        'selector + drawMode*2, not object+0x34 bit1 selects second row',
    },
  };
}

const E182_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E182-R01',
    status: 'open',
    boundary:
      'Runtime active descriptor selection across property lists and FUN_00611e00 type-7/fallback branches.',
  }),
  Object.freeze({
    id: 'E182-R02',
    status: 'open',
    boundary:
      'Actual ZENABLE raw branch value (1 versus 2), D3D8 enum/device behavior and depth-test outcome.',
  }),
  Object.freeze({
    id: 'E182-R03',
    status: 'open',
    boundary:
      'Descriptor +0x20c byte +0x18=0x80 consumption, uninitialized tail bytes +0x19..+0x1b, and helper +0x2bc/+0x30c selector path.',
  }),
  Object.freeze({
    id: 'E182-R04',
    status: 'open',
    boundary:
      'Original-client NIF state, stencil and ZBuffer runtime semantics plus pixel parity.',
  }),
  Object.freeze({
    id: 'E182-R05',
    status: 'open',
    boundary:
      'Current Web export/consumer loss for 2718 environment primitives and 58 explicit visible stencil descriptors.',
  }),
  Object.freeze({
    id: 'E182-R06',
    status: 'open',
    boundary:
      'Runtime support/contact adjudication of the 219 residual<-3 rows and retained 72 within-threshold rows.',
  }),
  Object.freeze({
    id: 'E182-R07',
    status: 'open',
    boundary:
      'Authoritative D3D8 header/ABI evidence for enum aliases currently graded B.',
  }),
  Object.freeze({
    id: 'E182-R08',
    status: 'open',
    boundary:
      'Authorized product migration and acceptance for state preservation, terrain placement and collision changes.',
  }),
]);

const E182_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E182-I01',
    status: 'required-before-runtime-closure',
    requirement:
      'Preserve raw descriptor flags/byte18, tableC, zFunctionTable and all ten helper descriptor values in versioned contracts.',
    acceptance:
      'Golden verifier reproduces the exact bit trace, including +0x1fc/+0x21c=0x0001 and +0x20c=0x1243/byte18=0x80, before any migration.',
  }),
  Object.freeze({
    id: 'E182-I02',
    status: 'required-before-runtime-closure',
    requirement:
      'Extend NIF export schemas so stencil enabled/drawMode and ZBuffer flags/function survive for every environment primitive.',
    acceptance:
      'All 58 explicit stencil descriptors and all 2718 ZBuffer descriptors remain byte-for-byte auditable after export, with no hardcoded doubleSided substitution.',
  }),
  Object.freeze({
    id: 'E182-I03',
    status: 'required-before-runtime-closure',
    requirement:
      'Restore environment consumer state instead of disabling culling globally while ignoring per-primitive stencil/depth metadata.',
    acceptance:
      'Renderer state selection follows tableC[selector+drawMode*2] and raw Z/stencil fields; water retains its independently validated ZBuffer path.',
  }),
  Object.freeze({
    id: 'E182-I04',
    status: 'required-before-runtime-closure',
    requirement:
      'Adjudicate descriptor byte18=0x80 and ZENABLE 1-versus-2 branches against original-client runtime evidence.',
    acceptance:
      'Runtime trace resolves active descriptor choice, out-of-range table indexing behavior and live D3D8 state values without claiming from static bytes alone.',
  }),
  Object.freeze({
    id: 'E182-I05',
    status: 'required-before-runtime-closure',
    requirement:
      'Adjudicate the 219 residual<-3 terrain rows and 72 within-threshold rows with runtime or triangle-contact evidence.',
    acceptance:
      'Per-row dispositions cite evidence and never infer placement, terrain height or collision changes solely from static support-band screening.',
  }),
  Object.freeze({
    id: 'E182-I06',
    status: 'required-before-runtime-closure',
    requirement:
      'Keep RF-W060 status FAIL and all nine failure codes intact until runtime and migration evidence close them.',
    acceptance:
      'No report marks W060 PASS, runtime parity or original semantics closed from E182 static evidence.',
  }),
  Object.freeze({
    id: 'E182-I07',
    status: 'required-before-runtime-closure',
    requirement:
      'Add failing drift gates for input pins, binary hashes, instruction anchors, descriptor simulation and 219/72 row membership.',
    acceptance:
      'Any binary, source, W060 baseline or state-table mutation fails closed before writing artifacts.',
  }),
  Object.freeze({
    id: 'E182-I08',
    status: 'required-before-runtime-closure',
    requirement:
      'Perform product changes only in a separately authorized versioned change with evidence, fingerprints, rollback and acceptance.',
    acceptance:
      'A later change binds exact artifacts, tests, runtime evidence, issue/version ledger and rollback criteria before deployment.',
  }),
]);

function buildImplementationContract({
  w060Baseline,
  binaryAnalysis,
  nifContract,
  terrainMatrix,
  parentCrossCheck,
  reportPath,
}) {
  const failureResolution = buildFailureResolutionRows();
  return {
    w060Baseline: {
      status: w060Baseline.status,
      evidenceGrade: w060Baseline.evidenceGrade,
      failureCodeCount: w060Baseline.failureCodes.length,
      failureCodes: [...w060Baseline.failureCodes],
      preservedWithoutMutation: true,
      upgradedToPass: false,
      runtimeClaim: false,
    },
    failureResolution,
    failureResolutionSummary: summarizeFailureResolution(failureResolution),
    staticQuestionsClosedThisRound: [
      'receiver ownership and dual +0x1c8 writer conflict resolution',
      'state cache tables, generic descriptor and helper descriptor bit-level recovery',
      'default drawMode/cull/z-write/z-function chain and exact unresolved runtime branches',
      'NIF raw-state census versus Web export and environment consumer loss',
      '219/72 terrain residual decomposition, driver counts and identity tolerance',
    ],
    parentCrossCheck,
    binaryContractSummary: {
      functionCount: binaryAnalysis.functions.length,
      helperDescriptorCount: binaryAnalysis.helperDescriptors.rows.length,
      helperDescriptorFlags: binaryAnalysis.helperDescriptors.rows.map(
        (row) => row.flags,
      ),
      helperDescriptorByte18: binaryAnalysis.helperDescriptors.rows.map(
        (row) => row.byte18,
      ),
      receiverConflictResolved: binaryAnalysis.receiverOwnership.conflictResolved,
    },
    nifExportGapSummary: {
      visibleShapes: nifContract.visibilityStateGap.visibleShapes,
      explicitStencilShapes:
        nifContract.visibilityStateGap.explicitStencilShapes,
      missingStencilShapes: nifContract.visibilityStateGap.missingStencilShapes,
      zBufferCoveredShapes: nifContract.visibilityStateGap.zBufferCoveredShapes,
      exportedPrimitives:
        nifContract.exportAggregate.exportedPrimitiveCount,
      missingFieldCoverage: nifContract.exportAggregate.missingFieldCoverage,
      environmentConsumerLossPresent:
        nifContract.verdict.environmentConsumerLossPresent,
    },
    terrainResidualSummary: {
      rawCandidates: terrainMatrix.baseline.rawCandidateCount,
      residualBeyond3: terrainMatrix.residualBeyond3.count,
      noTermExceeds3: terrainMatrix.noTermExceeds3.count,
      drivers: terrainMatrix.residualBeyond3.driverCounts,
      terrainRiseOver3OutsideResidualBeyond3:
        terrainMatrix.terrainRiseOver3OutsideResidualBeyond3.count,
      wholeGeometryOnlyWithoutWorstVertexBelow3:
        terrainMatrix.wholeGeometryOnlyWithoutWorstVertexBelow3.count,
    },
    residuals: E182_RESIDUALS.map((row) => ({ ...row })),
    residualSummary: {
      total: E182_RESIDUALS.length,
      open: E182_RESIDUALS.filter((row) => row.status === 'open').length,
      closedThisRound: 0,
      ids: E182_RESIDUALS.map((row) => row.id),
    },
    implementationRequirements: E182_IMPLEMENTATION_REQUIREMENTS.map(
      (row) => ({ ...row }),
    ),
    dependencyOrder: [
      'freeze E182 verifier, tests and artifacts',
      'resolve runtime descriptor, ZENABLE and byte18=0x80 branches',
      'preserve raw NIF stencil/ZBuffer fields in export schema',
      'restore environment consumer state and cull semantics without collapsing explicit values',
      'adjudicate the 219 terrain residual rows with runtime/contact evidence',
      'authorize versioned product change, rollback and final acceptance',
    ],
    prohibitedClaims: [
      'RF-W060 is PASS or its nine failure codes were removed',
      'E182 provides runtime, client, GPU, pixel or original-parity proof',
      'B-grade D3D8 enum aliases replace live header/device evidence',
      'doubleSided=true is equivalent to the raw NiStencil or cull state',
      'render cull tableC rewrites the separate single-sided raycast predicate',
      'water ZBuffer handling proves environment state preservation',
      'descriptor byte18=0x80 is inferred to be a valid in-table index',
      'static terrain decomposition authorizes terrain, placement or collision mutation',
      'the ten helper descriptors share one final flags value',
    ],
    acceptanceCommands: [
      'node --check gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs',
      'node --check gayax-web/test/e182-building-terrain-nif-state.test.js',
      'node gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs --write',
      'node gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs --verify',
      'node gayax-web/scripts/verify-e182-building-terrain-nif-state.mjs',
      'node --test gayax-web/test/e182-building-terrain-nif-state.test.js',
    ],
    report: {
      path: reportPath,
      outputSetMember: false,
    },
    runtimeClaim: false,
    evidenceGrade: 'C',
  };
}

function buildEvidenceDocument({
  pinnedInputs,
  w060Baseline,
  binaryAnalysis,
  nifContract,
  terrainMatrix,
  implementationContract,
}) {
  const failureSummary = implementationContract.failureResolutionSummary;
  return {
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readonlyBoundary: { ...READONLY_BOUNDARY },
    inputPins: structuredClone(pinnedInputs),
    baselineW060: structuredClone(w060Baseline),
    closureSummary: {
      receiverConflictResolved:
        binaryAnalysis.receiverOwnership.conflictResolved,
      descriptorCount: binaryAnalysis.helperDescriptors.rows.length,
      helperDescriptorFlags:
        binaryAnalysis.helperDescriptors.rows.map((row) => row.flags),
      helperDescriptorByte18:
        binaryAnalysis.helperDescriptors.rows.map((row) => row.byte18),
      defaultPropertyChainStatus:
        binaryAnalysis.defaultStateContract.status,
      nifExportGapStillPresent:
        nifContract.verdict.exportFieldsMissing,
      environmentConsumerLossStillPresent:
        nifContract.verdict.environmentConsumerLossPresent,
      terrainResidualBeyond3:
        terrainMatrix.residualBeyond3.count,
      terrainNoTermExceeds3:
        terrainMatrix.noTermExceeds3.count,
      terrainUnexplainedThresholdResidual: 0,
    },
    failureResolutionSummary: failureSummary,
    totals: {
      inputPins: pinnedInputs.length,
      binaryFunctions: binaryAnalysis.functions.length,
      helperDescriptors: binaryAnalysis.helperDescriptors.rows.length,
      helperReadAnchors: binaryAnalysis.consumerChain.helperReadAnchorCount,
      rawTerrainCandidates: terrainMatrix.baseline.rawCandidateCount,
      terrainResidualBeyond3: terrainMatrix.residualBeyond3.count,
      terrainNoTermExceeds3: terrainMatrix.noTermExceeds3.count,
      terrainRiseOver3OutsideResidualBeyond3:
        terrainMatrix.terrainRiseOver3OutsideResidualBeyond3.count,
      wholeGeometryOnlyWithoutWorstVertexBelow3:
        terrainMatrix.wholeGeometryOnlyWithoutWorstVertexBelow3.count,
      rawVisibleNifShapes:
        nifContract.visibilityStateGap.visibleShapes,
      explicitVisibleStencilShapes:
        nifContract.visibilityStateGap.explicitStencilShapes,
      visibleShapesMissingStencil:
        nifContract.visibilityStateGap.missingStencilShapes,
      visibleZBufferShapes:
        nifContract.visibilityStateGap.zBufferCoveredShapes,
      exportedEnvironmentPrimitives:
        nifContract.exportAggregate.exportedPrimitiveCount,
      w060FailureCodes: w060Baseline.failureCodes.length,
      failureResolutionClosed: failureSummary.closed,
      failureResolutionPartial: failureSummary.partial,
      failureResolutionOpen: failureSummary.open,
      openResiduals: implementationContract.residualSummary.open,
      implementationRequirements:
        implementationContract.implementationRequirements.length,
    },
  };
}

function artifactBase(fileName, artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    purpose,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    generatedAt: GENERATED_AT,
    evidenceGrade: 'C',
    staticOnly: true,
    runtimeClaim: false,
  };
}

function expectCheck(checks, id, condition, detail = '') {
  checks.push({
    id,
    pass: Boolean(condition),
    detail: condition ? '' : detail,
  });
}

function exactTableValues(table) {
  return table?.values ?? [];
}

export function verifyArtifactInvariants({
  evidence,
  binaryStateContract,
  nifStateExportContract,
  terrainResidualMatrix,
  implementationContract,
}) {
  const checks = [];
  const expectedMetadata = (document) => (
    document.schemaVersion === SCHEMA_VERSION
      && document.evidenceId === ROUND.evidenceId
      && sameJson(document.parentEvidenceIds, ROUND.parentEvidenceIds)
      && document.round === ROUND.round
      && document.issue === ROUND.issue
      && document.date === ROUND.date
      && document.routeKey === ROUND.routeKey
      && sameJson(document.routeIds, ROUND.routeIds)
      && document.status === ROUND.status
      && document.generatedAt === GENERATED_AT
      && document.evidenceGrade === 'C'
      && document.staticOnly === true
      && document.runtimeClaim === false
  );
  expectCheck(
    checks,
    'E182-A001-evidence-identity',
    expectedMetadata(evidence)
      && evidence.schema === OUTPUT_SCHEMAS['evidence.json'],
    'evidence metadata drift',
  );
  expectCheck(
    checks,
    'E182-A002-readonly-boundary',
    evidence.readonlyBoundary?.verifierStaticOnly === true
      && evidence.readonlyBoundary?.runtimeClaim === false
      && evidence.readonlyBoundary?.verifierNetworkUsed === false
      && evidence.readonlyBoundary?.verifierServiceStartStop === false
      && evidence.readonlyBoundary?.verifierDatabaseUsed === false
      && evidence.readonlyBoundary?.verifierGuiUsed === false
      && evidence.readonlyBoundary?.verifierClientExecuted === false
      && evidence.readonlyBoundary?.productCodeModifiedByVerifier === false
      && evidence.readonlyBoundary?.existingW060ArtifactsModifiedByVerifier
        === false
      && evidence.readonlyBoundary?.gitWritePerformedByVerifier === false,
    JSON.stringify(evidence.readonlyBoundary),
  );
  expectCheck(
    checks,
    'E182-A003-input-pins',
    evidence.inputPins?.length === 7
      && new Set(evidence.inputPins.map((pin) => pin.id)).size === 7
      && new Set(evidence.inputPins.map((pin) => pin.path)).size === 7
      && evidence.inputPins.every((pin) => (
        pin.matched === true
        && pin.bytes > 0
        && pin.sha256.length === 64
      ))
      && sameJson(
        evidence.inputPins.map((pin) => [
          pin.id,
          pin.path,
          pin.bytes,
          pin.lines,
          pin.sha256,
        ]),
        INPUT_PINS.map((pin) => [
          pin.id,
          pin.path,
          pin.bytes,
          pin.lines,
          pin.sha256,
        ]),
      ),
    'input pin identity drift',
  );
  expectCheck(
    checks,
    'E182-A004-w060-baseline-fail',
    evidence.baselineW060?.status === 'FAIL'
      && evidence.baselineW060?.evidenceGrade === 'C'
      && sameJson(
        evidence.baselineW060?.failureCodes,
        EXPECTED_W060_FAILURE_CODES,
      )
      && evidence.totals?.w060FailureCodes === 9,
    'W060 baseline must stay FAIL with nine codes',
  );
  expectCheck(
    checks,
    'E182-A005-failure-resolution-partition',
    implementationContract.failureResolution?.length === 9
      && implementationContract.failureResolutionSummary?.closed === 2
      && implementationContract.failureResolutionSummary?.partial === 4
      && implementationContract.failureResolutionSummary?.open === 3
      && implementationContract.failureResolution.every(
        (row) => row.w060FailureStillPresent === true,
      )
      && implementationContract.failureResolution.filter(
        (row) => row.status === 'closed',
      ).map((row) => row.code).join('|')
        === [
          'default-property-descriptor-chain-unresolved',
          'terrain-decomposition-unexplained',
        ].join('|'),
    JSON.stringify(implementationContract.failureResolutionSummary),
  );
  expectCheck(
    checks,
    'E182-A006-evidence-totals',
    evidence.totals?.inputPins === 7
      && evidence.totals?.binaryFunctions === 18
      && evidence.totals?.helperDescriptors === 10
      && evidence.totals?.rawTerrainCandidates === 883
      && evidence.totals?.terrainResidualBeyond3 === 219
      && evidence.totals?.terrainNoTermExceeds3 === 72
      && evidence.totals?.visibleShapesMissingStencil === 2660
      && evidence.totals?.explicitVisibleStencilShapes === 58
      && evidence.totals?.failureResolutionClosed === 2
      && evidence.totals?.failureResolutionPartial === 4
      && evidence.totals?.failureResolutionOpen === 3,
    JSON.stringify(evidence.totals),
  );
  expectCheck(
    checks,
    'E182-A007-binary-metadata',
    expectedMetadata(binaryStateContract)
      && binaryStateContract.schema
        === OUTPUT_SCHEMAS['binary-state-contract.json'],
    'binary contract metadata drift',
  );
  expectCheck(
    checks,
    'E182-A008-client-binary-pe',
    binaryStateContract.clientBinary?.bytes === 4337664
      && binaryStateContract.clientBinary?.sha256
        === CLIENT_BINARY_PIN.sha256
      && binaryStateContract.pe?.machine === 0x014c
      && binaryStateContract.pe?.sectionCount === 5
      && binaryStateContract.pe?.optionalMagic === 0x010b
      && binaryStateContract.pe?.imageBase === 0x00400000
      && binaryStateContract.pe?.entryPointVa === 0x00595bd0
      && sameJson(
        binaryStateContract.pe?.sections?.map((section) => section.name),
        ['.text', '.rdata', '.data', '.data1', '.rsrc'],
      ),
    'client binary identity drift',
  );
  expectCheck(
    checks,
    'E182-A009-binary-functions',
    binaryStateContract.functions?.length === 18
      && new Set(binaryStateContract.functions.map((row) => row.name)).size
        === 18
      && binaryStateContract.functions.every(
        (row) => row.matched === true && row.sha256 === row.expectedSha256,
      ),
    'function pins drift',
  );
  expectCheck(
    checks,
    'E182-A010-direct-calls',
    binaryStateContract.directCalls?.length === 5
      && binaryStateContract.directCalls.every((row) => row.matched === true)
      && binaryStateContract.directCalls.find(
        (row) => row.id === 'state-cache-factory',
      )?.actualTargetVirtualAddressHex === '0x00610580'
      && binaryStateContract.directCalls.find(
        (row) => row.id === 'helper-factory',
      )?.actualTargetVirtualAddressHex === '0x00611390',
    'direct call targets drift',
  );
  expectCheck(
    checks,
    'E182-A011-receiver-conflict-resolution',
    binaryStateContract.receiverOwnership?.conflictResolved === true
      && binaryStateContract.receiverOwnership?.stateCache?.rendererField
        === '+0x568'
      && binaryStateContract.receiverOwnership?.stateCache?.allocationBytes
        === 0x121c
      && binaryStateContract.receiverOwnership?.helper?.rendererField
        === '+0x57c'
      && binaryStateContract.receiverOwnership?.helper?.allocationBytes
        === 0xb38
      && sameJson(
        binaryStateContract.receiverOwnership?.conflictingWriters?.map(
          (row) => [row.function, row.offset, row.value],
        ),
        [
          ['FUN_006101a0', '+0x1c8', 8],
          ['FUN_00611440', '+0x1c8', 1],
        ],
      ),
    'receiver ownership resolution drift',
  );
  expectCheck(
    checks,
    'E182-A012-big-object-links',
    binaryStateContract.receiverOwnership?.bigRuntimeObject
      ?.allocationBytes === 0x5c68
      && binaryStateContract.receiverOwnership?.bigRuntimeObject
        ?.helperBackReference === '+0x5c60'
      && binaryStateContract.receiverOwnership?.bigRuntimeObject
        ?.rendererBackReference === '+0x5c58',
    'big object wiring drift',
  );
  const tables = Object.fromEntries(
    (binaryStateContract.stateCacheInit?.tables ?? []).map((table) => [
      table.id,
      table,
    ]),
  );
  expectCheck(
    checks,
    'E182-A013-state-index-table',
    sameJson(exactTableValues(tables.stateIndexTable), [
      2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11,
    ]),
    JSON.stringify(tables.stateIndexTable),
  );
  expectCheck(
    checks,
    'E182-A014-table-114',
    sameJson(exactTableValues(tables.tableAt114), [8, 2, 3, 4, 5, 6, 7, 1]),
    JSON.stringify(tables.tableAt114),
  );
  expectCheck(
    checks,
    'E182-A015-stencil-table-a',
    sameJson(exactTableValues(tables.stencilTableA), [1, 2, 3, 4, 5, 6, 7, 8]),
    JSON.stringify(tables.stencilTableA),
  );
  expectCheck(
    checks,
    'E182-A016-stencil-table-b',
    sameJson(exactTableValues(tables.stencilTableB), [1, 2, 3, 4, 5, 6]),
    JSON.stringify(tables.stencilTableB),
  );
  expectCheck(
    checks,
    'E182-A017-cull-table-c',
    sameJson(exactTableValues(tables.cullTableC), [2, 3, 2, 3, 3, 2, 1, 1]),
    JSON.stringify(tables.cullTableC),
  );
  expectCheck(
    checks,
    'E182-A018-z-function-table',
    sameJson(exactTableValues(tables.zFunctionTable), [8, 2, 3, 4, 5, 6, 7, 1]),
    JSON.stringify(tables.zFunctionTable),
  );
  expectCheck(
    checks,
    'E182-A019-generic-descriptor',
    binaryStateContract.stateCacheInit?.selector?.value === 0
      && binaryStateContract.stateCacheInit?.genericDescriptor?.vtable
        === '0x66e890'
      && binaryStateContract.stateCacheInit?.genericDescriptor?.flags === 0xec
      && binaryStateContract.stateCacheInit?.genericDescriptor?.byte18 === 0,
    JSON.stringify(binaryStateContract.stateCacheInit?.genericDescriptor),
  );
  const descriptors = binaryStateContract.helperDescriptors?.rows ?? [];
  expectCheck(
    checks,
    'E182-A020-helper-descriptor-offsets',
    descriptors.length === 10
      && sameJson(
        descriptors.map((row) => row.offset),
        [
          '+0x1fc', '+0x200', '+0x204', '+0x208', '+0x20c',
          '+0x210', '+0x214', '+0x218', '+0x21c', '+0x220',
        ],
      ),
    JSON.stringify(descriptors.map((row) => row.offset)),
  );
  expectCheck(
    checks,
    'E182-A021-helper-descriptor-flags',
    sameJson(
      descriptors.map((row) => row.flags),
      [1, 237, 67, 236, 4675, 236, 237, 236, 1, 236],
    ),
    JSON.stringify(descriptors.map((row) => row.flags)),
  );
  expectCheck(
    checks,
    'E182-A022-helper-descriptor-byte18',
    sameJson(
      descriptors.map((row) => row.byte18),
      [0, 0, 0, 0, 0x80, 0, 0, 0, 0, 0],
    ),
    JSON.stringify(descriptors.map((row) => row.byte18)),
  );
  const descriptor1fc = descriptors.find((row) => row.offset === '+0x1fc');
  const descriptor20c = descriptors.find((row) => row.offset === '+0x20c');
  const descriptor21c = descriptors.find((row) => row.offset === '+0x21c');
  expectCheck(
    checks,
    'E182-A023-helper-bit-trace-correction',
    descriptor1fc?.postOperations?.[1]?.afterFlagsHex === '0x00e1'
      && descriptor1fc?.postOperations?.[2]?.afterFlagsHex === '0x0001'
      && descriptor21c?.postOperations?.[2]?.afterFlagsHex === '0x0001'
      && descriptor20c?.postOperations?.at(-1)?.afterFlagsHex === '0x1243'
      && descriptor20c?.postOperations?.at(-1)?.afterByte18 === 0x80
      && binaryStateContract.helperDescriptors?.correction?.decodedOperation
        === 'and word ptr [eax+0x14], 0xfe1f',
    'descriptor bit-trace correction drift',
  );
  expectCheck(
    checks,
    'E182-A024-helper-base-builder',
    descriptors.every((row) => row.baseFlags === 0xec)
      && descriptors.every((row) => row.baseTrace?.length === 5)
      && descriptors.filter((row) => row.baseBytesPinnedFull).length === 2,
    JSON.stringify(descriptors.map((row) => row.baseFlags)),
  );
  const defaults = Object.fromEntries(
    (binaryStateContract.defaultStateContract?.resolvedDefaults ?? []).map(
      (row) => [row.field, row],
    ),
  );
  expectCheck(
    checks,
    'E182-A025-default-state',
    defaults.drawMode?.value === 0
      && defaults.cullMode?.rawValue === 2
      && defaults.zWriteEnable?.rawValue === 0
      && defaults.zFunc?.rawValue === 8
      && sameJson(defaults.zEnable?.rawAllowedValues, [1, 2])
      && defaults.zEnable?.nonzero === true
      && defaults.zEnable?.exactRuntimeBranchValueProven === false,
    JSON.stringify(defaults),
  );
  expectCheck(
    checks,
    'E182-A026-d3d8-alias-boundary',
    binaryStateContract.defaultStateContract?.d3d8AliasBoundary?.grade
      === 'B-api-alias'
      && binaryStateContract.defaultStateContract?.d3d8AliasBoundary
        ?.runtimeHeaderOrDeviceCaptureObserved === false
      && binaryStateContract.defaultStateContract?.d3d8AliasBoundary?.cullRaw
        ?.['2'] === 'D3DCULL_CW',
    JSON.stringify(binaryStateContract.defaultStateContract?.d3d8AliasBoundary),
  );
  expectCheck(
    checks,
    'E182-A027-special-descriptor-boundary',
    binaryStateContract.defaultStateContract?.specialDescriptorBoundary
      ?.byte18Hex === '0x80'
      && binaryStateContract.defaultStateContract?.specialDescriptorBoundary
        ?.specialTargetOffsetAtByte18Only === '+0x3c8'
      && binaryStateContract.defaultStateContract?.specialDescriptorBoundary
        ?.downstreamConsumptionProven === false,
    JSON.stringify(
      binaryStateContract.defaultStateContract?.specialDescriptorBoundary,
    ),
  );
  expectCheck(
    checks,
    'E182-A028-consumer-expressions',
    binaryStateContract.consumerChain?.zWriteExpression
      === '(descriptor.flags >> 1) & 1'
      && binaryStateContract.consumerChain?.zFuncExpression
        === '(descriptor.flags & 1) ? zFunctionTable[descriptor.dword18] : 8'
      && binaryStateContract.consumerChain?.cullExpression
        === 'cullTableC[selector(+0x1b4) + object.drawMode(+0x34) * 2]',
    JSON.stringify(binaryStateContract.consumerChain),
  );
  expectCheck(
    checks,
    'E182-A029-helper-read-anchors',
    binaryStateContract.consumerChain?.helperReadAnchorCount === 25
      && binaryStateContract.consumerChain?.helperReadAnchors?.length === 25
      && binaryStateContract.consumerChain.helperReadAnchors.every(
        (row) => row.matched === true,
      ),
    'helper read anchors drift',
  );
  expectCheck(
    checks,
    'E182-A030-binary-open-boundaries',
    binaryStateContract.openBoundaries?.length === 4,
    JSON.stringify(binaryStateContract.openBoundaries),
  );
  expectCheck(
    checks,
    'E182-A031-nif-metadata',
    expectedMetadata(nifStateExportContract)
      && nifStateExportContract.schema
        === OUTPUT_SCHEMAS['nif-state-export-contract.json'],
    'NIF contract metadata drift',
  );
  expectCheck(
    checks,
    'E182-A032-nif-model-census',
    nifStateExportContract.rawStateCensus?.modelLevel?.referencedModelNifCount
      === 149
      && nifStateExportContract.rawStateCensus?.modelLevel?.totalShapes === 6707
      && nifStateExportContract.rawStateCensus?.modelLevel?.appCulledShapes
        === 5667
      && nifStateExportContract.rawStateCensus?.modelLevel?.visibleShapes
        === 1040
      && nifStateExportContract.rawStateCensus?.modelLevel
        ?.visibleExplicitStencil === 21,
    JSON.stringify(nifStateExportContract.rawStateCensus?.modelLevel),
  );
  expectCheck(
    checks,
    'E182-A033-nif-lookup-census',
    nifStateExportContract.rawStateCensus?.lookupLevel
      ?.componentModelLookupCount === 813
      && nifStateExportContract.rawStateCensus?.lookupLevel?.totalShapes
        === 12743
      && nifStateExportContract.rawStateCensus?.lookupLevel?.appCulledShapes
        === 10025
      && nifStateExportContract.rawStateCensus?.lookupLevel?.visibleShapes
        === 2718
      && nifStateExportContract.rawStateCensus?.lookupLevel
        ?.visibleExplicitStencil === 58
      && nifStateExportContract.rawStateCensus?.lookupLevel
        ?.visibleMissingStencil === 2660
      && nifStateExportContract.rawStateCensus?.lookupLevel
        ?.visibleWithZBuffer === 2718,
    JSON.stringify(nifStateExportContract.rawStateCensus?.lookupLevel),
  );
  expectCheck(
    checks,
    'E182-A034-nif-stencil-cohort',
    nifStateExportContract.visibilityStateGap?.explicitStencilShapes === 58
      && nifStateExportContract.visibilityStateGap?.missingStencilShapes
        === 2660
      && nifStateExportContract.visibilityStateGap?.zBufferCoveredShapes
        === 2718
      && nifStateExportContract.visibilityStateGap
        ?.explicitStencilStates?.['enabled=false|drawMode=3|flags=0'] === 58
      && nifStateExportContract.visibilityStateGap?.zBufferFlags?.['1'] === 25
      && nifStateExportContract.visibilityStateGap?.zBufferFlags?.['3'] === 2693
      && nifStateExportContract.visibilityStateGap?.zBufferFunctions?.['3']
        === 2718,
    JSON.stringify(nifStateExportContract.visibilityStateGap),
  );
  expectCheck(
    checks,
    'E182-A035-nif-export-aggregate',
    nifStateExportContract.exportAggregate?.groupAssetCount === 40
      && nifStateExportContract.exportAggregate?.exportedPrimitiveCount
        === 2718
      && nifStateExportContract.exportAggregate?.exportedMaterialCount
        === 2718
      && nifStateExportContract.exportAggregate?.exportedVertexCount
        === 289728
      && nifStateExportContract.exportAggregate?.allPrimitivesDoubleSided
        === true
      && nifStateExportContract.exportAggregate?.allMaterialsDoubleSided
        === true,
    JSON.stringify(nifStateExportContract.exportAggregate),
  );
  expectCheck(
    checks,
    'E182-A036-nif-missing-field-coverage',
    sameJson(nifStateExportContract.exportAggregate?.missingFieldCoverage, {
      stencil: 2718,
      zBuffer: 2718,
      drawMode: 2718,
      cullMode: 2718,
    }),
    JSON.stringify(nifStateExportContract.exportAggregate?.missingFieldCoverage),
  );
  expectCheck(
    checks,
    'E182-A037-environment-exporter-source',
    sameJson(
      nifStateExportContract.sourceContract?.environmentMesh
        ?.doubleSidedTrueLines,
      [755, 777],
    )
      && nifStateExportContract.sourceContract?.environmentMesh
        ?.stateTokenLineNumbers?.length === 0
      && nifStateExportContract.sourceContract?.environmentMesh
        ?.currentExporterPreservesRawState === false,
    JSON.stringify(nifStateExportContract.sourceContract?.environmentMesh),
  );
  expectCheck(
    checks,
    'E182-A038-renderer-function-ranges',
    sameJson(
      nifStateExportContract.sourceContract?.worldRenderer?.ranges
        ?.drawTerrain,
      { startLine: 15498, endLine: 15673 },
    )
      && sameJson(
        nifStateExportContract.sourceContract?.worldRenderer?.ranges
          ?.drawSceneModelOpaque,
        { startLine: 16288, endLine: 16301 },
      )
      && sameJson(
        nifStateExportContract.sourceContract?.worldRenderer?.ranges
          ?.drawSceneModelBlended,
        { startLine: 16303, endLine: 16315 },
      ),
    JSON.stringify(nifStateExportContract.sourceContract?.worldRenderer?.ranges),
  );
  expectCheck(
    checks,
    'E182-A039-cull-disable-calls',
    sameJson(
      nifStateExportContract.sourceContract?.worldRenderer?.cullDisableCalls,
      [
        { functionName: 'drawTerrain', line: 15508 },
        { functionName: 'drawSceneModelOpaque', line: 16294 },
        { functionName: 'drawSceneModelBlended', line: 16310 },
        { functionName: 'drawSceneModelBlended', line: 16314 },
      ],
    ),
    JSON.stringify(
      nifStateExportContract.sourceContract?.worldRenderer?.cullDisableCalls,
    ),
  );
  expectCheck(
    checks,
    'E182-A040-environment-no-property-state',
    nifStateExportContract.sourceContract?.worldRenderer
      ?.environmentPropertyReferenceLines?.length === 0
      && nifStateExportContract.sourceContract?.worldRenderer
        ?.environmentPathStencilOrDepthPropertyReference === false
      && sameJson(
        nifStateExportContract.sourceContract?.worldRenderer
          ?.environmentCalls,
        { opaque: [16334], blended: [16341] },
      ),
    JSON.stringify(nifStateExportContract.sourceContract?.worldRenderer),
  );
  expectCheck(
    checks,
    'E182-A041-water-separate-zbuffer',
    nifStateExportContract.sourceContract?.worldRenderer
      ?.waterSeparateZBufferContract?.present === true
      && nifStateExportContract.sourceContract.worldRenderer
        .waterSeparateZBufferContract?.shapeZBbufferMetadataLine === 1267
      && nifStateExportContract.sourceContract.worldRenderer
        .waterSeparateZBufferContract?.rawDepthWriteLine === 1388,
    JSON.stringify(
      nifStateExportContract.sourceContract?.worldRenderer
        ?.waterSeparateZBufferContract,
    ),
  );
  expectCheck(
    checks,
    'E182-A042-nif-verdict-boundary',
    nifStateExportContract.verdict?.exportFieldsMissing === true
      && nifStateExportContract.verdict?.environmentConsumerLossPresent
        === true
      && nifStateExportContract.verdict?.currentExporterParityProven === false
      && nifStateExportContract.verdict?.runtimeMaterialPixelParityProven
        === false,
    JSON.stringify(nifStateExportContract.verdict),
  );
  expectCheck(
    checks,
    'E182-A043-terrain-metadata',
    expectedMetadata(terrainResidualMatrix)
      && terrainResidualMatrix.schema
        === OUTPUT_SCHEMAS['terrain-residual-matrix.json'],
    'terrain matrix metadata drift',
  );
  expectCheck(
    checks,
    'E182-A044-terrain-baseline',
    terrainResidualMatrix.baseline?.rawCandidateCount === 883
      && sameJson(
        terrainResidualMatrix.baseline?.classCounts,
        EXPECTED_W060_COUNTS.classCounts,
      )
      && sameJson(
        terrainResidualMatrix.baseline?.zoneCounts,
        Object.fromEntries(
          Object.entries(EXPECTED_W060_COUNTS.zoneCounts)
            .map(([zone, count]) => [String(zone), count]),
        ),
      )
      && sameJson(
        terrainResidualMatrix.baseline?.decompositionCounts,
        EXPECTED_W060_COUNTS.decompositionCounts,
      ),
    JSON.stringify(terrainResidualMatrix.baseline),
  );
  expectCheck(
    checks,
    'E182-A045-terrain-identity',
    terrainResidualMatrix.baseline?.identityWithinTolerance === true
      && terrainResidualMatrix.baseline?.maximumReportedIdentityError
        <= 0.000002,
    String(terrainResidualMatrix.baseline?.maximumReportedIdentityError),
  );
  expectCheck(
    checks,
    'E182-A046-residual-count',
    terrainResidualMatrix.residualBeyond3?.count === 219
      && terrainResidualMatrix.residualBeyond3?.rows?.length === 219
      && terrainResidualMatrix.residualBeyond3.rows.every(
        (row) => row.residualVsAnchorPlusMin < -3,
      ),
    JSON.stringify({
      count: terrainResidualMatrix.residualBeyond3?.count,
      rows: terrainResidualMatrix.residualBeyond3?.rows?.length,
    }),
  );
  expectCheck(
    checks,
    'E182-A047-residual-zones',
    sameJson(terrainResidualMatrix.residualBeyond3?.zoneCounts, {
      199: 30,
      299: 83,
      399: 47,
      499: 52,
      599: 7,
    }),
    JSON.stringify(terrainResidualMatrix.residualBeyond3?.zoneCounts),
  );
  expectCheck(
    checks,
    'E182-A048-residual-classes',
    sameJson(terrainResidualMatrix.residualBeyond3?.classCounts, {
      bridge: 40,
      building: 138,
      'environment-group': 41,
    }),
    JSON.stringify(terrainResidualMatrix.residualBeyond3?.classCounts),
  );
  expectCheck(
    checks,
    'E182-A049-residual-triggers',
    sameJson(terrainResidualMatrix.residualBeyond3?.triggerCounts, {
      'support-floating': 2,
      'support-floating+uneven-support': 2,
      'terrain-penetration': 157,
      'terrain-penetration+bridge-candidate': 39,
      'terrain-penetration+uneven-support': 17,
      'terrain-penetration+uneven-support+bridge-candidate': 1,
      'uneven-support': 1,
    }),
    JSON.stringify(terrainResidualMatrix.residualBeyond3?.triggerCounts),
  );
  expectCheck(
    checks,
    'E182-A050-residual-drivers',
    sameJson(terrainResidualMatrix.residualBeyond3?.driverCounts, {
      'terrain-rise+geometry-excursion': 4,
      'terrain-rise-only': 215,
    }),
    JSON.stringify(terrainResidualMatrix.residualBeyond3?.driverCounts),
  );
  expectCheck(
    checks,
    'E182-A051-residual-stats',
    terrainResidualMatrix.residualBeyond3?.residualStats?.min === -415.467116
      && terrainResidualMatrix.residualBeyond3?.residualStats?.max
        === -3.009276
      && terrainResidualMatrix.residualBeyond3?.residualStats?.count === 219,
    JSON.stringify(terrainResidualMatrix.residualBeyond3?.residualStats),
  );
  expectCheck(
    checks,
    'E182-A052-all-residual-terrain-rise',
    terrainResidualMatrix.residualBeyond3?.allTerrainRiseOver3 === true
      && terrainResidualMatrix.residualBeyond3?.rows?.every(
        (row) => row.terrainRise > 3,
      ),
    'residual rows must all have terrainRise>3',
  );
  expectCheck(
    checks,
    'E182-A053-geometry-excursion-bands',
    sameJson(
      terrainResidualMatrix.residualBeyond3?.geometryExcursionBands,
      { above3: 4, belowMinus3: 0, withinMinus3To3: 215 },
    ),
    JSON.stringify(
      terrainResidualMatrix.residualBeyond3?.geometryExcursionBands,
    ),
  );
  expectCheck(
    checks,
    'E182-A054-top10-order',
    terrainResidualMatrix.residualBeyond3?.top10?.length === 10
      && terrainResidualMatrix.residualBeyond3.top10[0].instanceId
        === '399:z301:574'
      && terrainResidualMatrix.residualBeyond3.top10[0]
        .residualVsAnchorPlusMin === -415.467116
      && terrainResidualMatrix.residualBeyond3.top10[9].instanceId
        === '299:z201:69'
      && terrainResidualMatrix.residualBeyond3.top10[9]
        .residualVsAnchorPlusMin === -166.644102,
    JSON.stringify(terrainResidualMatrix.residualBeyond3?.top10),
  );
  expectCheck(
    checks,
    'E182-A055-no-term-census',
    terrainResidualMatrix.noTermExceeds3?.count === 72
      && terrainResidualMatrix.noTermExceeds3?.rows?.length === 72
      && sameJson(terrainResidualMatrix.noTermExceeds3?.zoneCounts, {
        199: 24,
        299: 29,
        399: 4,
        410: 4,
        499: 9,
        599: 2,
      })
      && sameJson(terrainResidualMatrix.noTermExceeds3?.classCounts, {
        building: 56,
        'environment-group': 16,
      })
      && sameJson(terrainResidualMatrix.noTermExceeds3?.triggerCounts, {
        'support-floating': 23,
        'terrain-penetration': 45,
        'uneven-support': 4,
      }),
    JSON.stringify(terrainResidualMatrix.noTermExceeds3),
  );
  expectCheck(
    checks,
    'E182-A056-no-term-threshold',
    terrainResidualMatrix.noTermExceeds3?.allResidualWithinMinus3 === true
      && terrainResidualMatrix.noTermExceeds3?.residualStats?.min
        === -2.612175
      && terrainResidualMatrix.noTermExceeds3?.residualStats?.max
        === 1.251709,
    JSON.stringify(terrainResidualMatrix.noTermExceeds3?.residualStats),
  );
  expectCheck(
    checks,
    'E182-A057-crossovers',
    terrainResidualMatrix.terrainRiseOver3OutsideResidualBeyond3?.count === 9
      && terrainResidualMatrix.terrainRiseOver3OutsideResidualBeyond3?.rows
        ?.length === 9
      && terrainResidualMatrix.terrainRiseOver3OutsideResidualBeyond3.rows
        .every((row) => row.residualVsAnchorPlusMin >= -3),
    JSON.stringify(
      terrainResidualMatrix.terrainRiseOver3OutsideResidualBeyond3,
    ),
  );
  expectCheck(
    checks,
    'E182-A058-whole-geometry-only',
    terrainResidualMatrix.wholeGeometryOnlyWithoutWorstVertexBelow3?.count
      === 3
      && sameJson(
        terrainResidualMatrix.wholeGeometryOnlyWithoutWorstVertexBelow3.rows
          .map((row) => row.instanceId),
        ['299:z201:615', '399:z301:338', '399:z301:398'],
      ),
    JSON.stringify(
      terrainResidualMatrix.wholeGeometryOnlyWithoutWorstVertexBelow3,
    ),
  );
  expectCheck(
    checks,
    'E182-A059-terrain-adjudication-boundary',
    terrainResidualMatrix.adjudicationBoundary
      ?.runtimeTerrainOrCollisionObserved === false
      && terrainResidualMatrix.adjudicationBoundary?.productMutationAuthorized
        === false
      && terrainResidualMatrix.adjudicationBoundary
        ?.residualBeyond3StillPresentInW060 === true,
    JSON.stringify(terrainResidualMatrix.adjudicationBoundary),
  );
  expectCheck(
    checks,
    'E182-A060-implementation-metadata',
    expectedMetadata(implementationContract)
      && implementationContract.schema
        === OUTPUT_SCHEMAS['implementation-contract.json'],
    'implementation metadata drift',
  );
  expectCheck(
    checks,
    'E182-A061-parent-crosscheck',
    implementationContract.parentCrossCheck?.E171?.allMarkersMatched === true
      && implementationContract.parentCrossCheck?.E119?.cullRawState === 22
      && implementationContract.parentCrossCheck?.E119?.cullRawPushState22
        === true,
    JSON.stringify(implementationContract.parentCrossCheck),
  );
  expectCheck(
    checks,
    'E182-A062-residual-and-requirements',
    implementationContract.staticQuestionsClosedThisRound?.length === 5
      && implementationContract.residuals?.length === 8
      && implementationContract.residuals.every(
        (row) => row.status === 'open',
      )
      && implementationContract.residualSummary?.closedThisRound === 0
      && implementationContract.implementationRequirements?.length === 8
      && implementationContract.implementationRequirements.every(
        (row) => row.status === 'required-before-runtime-closure',
      ),
    JSON.stringify(implementationContract.residualSummary),
  );
  expectCheck(
    checks,
    'E182-A063-dependency-claims-and-commands',
    implementationContract.dependencyOrder?.length === 6
      && implementationContract.prohibitedClaims?.length === 9
      && implementationContract.acceptanceCommands?.length === 6
      && implementationContract.runtimeClaim === false
      && implementationContract.w060Baseline?.upgradedToPass === false,
    JSON.stringify({
      dependencyOrder: implementationContract.dependencyOrder?.length,
      prohibitedClaims: implementationContract.prohibitedClaims?.length,
      acceptanceCommands: implementationContract.acceptanceCommands?.length,
    }),
  );
  expectCheck(
    checks,
    'E182-A064-cross-document-totals',
    evidence.totals?.binaryFunctions
      === binaryStateContract.functions?.length
      && evidence.totals?.helperDescriptors === descriptors.length
      && evidence.totals?.terrainResidualBeyond3
        === terrainResidualMatrix.residualBeyond3?.count
      && evidence.totals?.terrainNoTermExceeds3
        === terrainResidualMatrix.noTermExceeds3?.count
      && evidence.totals?.exportedEnvironmentPrimitives
        === nifStateExportContract.exportAggregate?.exportedPrimitiveCount,
    JSON.stringify(evidence.totals),
  );
  const failed = checks.filter((check) => !check.pass);
  if (failed.length > 0) {
    throw new E182Error('artifact-invariant-failed', JSON.stringify(failed));
  }
  return {
    assertions: {
      total: checks.length,
      passed: checks.length,
      failed: 0,
      uniqueIds: new Set(checks.map((check) => check.id)).size,
    },
    results: checks,
  };
}

function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({ files, invariants, totals }) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the five non-manifest E182 content artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    assertions: invariants.assertions,
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const pinnedIdentities = pinned.entries.map((entry) => entry.identity);
  const w060Entry = pinned.byId['w060-report'];
  const clientEntry = pinned.byId['client-binary'];
  const environmentEntry = pinned.byId['environment-mesh'];
  const rendererEntry = pinned.byId['world-renderer'];
  const e171Entry = pinned.byId['e171-report'];
  const e119Entry = pinned.byId['e119-d3d-contract'];
  let w060Report;
  try {
    w060Report = JSON.parse(w060Entry.text);
  } catch {
    throw new E182Error(
      'w060-baseline-mismatch',
      'RF-W060 report is not valid JSON',
    );
  }
  const w060Baseline = validateW060Baseline(w060Report);
  const binaryAnalysis = analyzeBinary(clientEntry.buffer);
  const nifContents = buildNifStateExportContract({
    w060Report,
    environmentEntry,
    rendererEntry,
  });
  const terrainContents = buildTerrainResidualMatrix(w060Report);
  const parentCrossCheck = validateParentEvidence(e171Entry, e119Entry);
  const implementationContents = buildImplementationContract({
    w060Baseline,
    binaryAnalysis,
    nifContract: nifContents,
    terrainMatrix: terrainContents,
    parentCrossCheck,
    reportPath: REPORT_RELATIVE_PATH,
  });
  const binaryContents = {
    clientBinary: {
      path: clientEntry.pin.path,
      bytes: clientEntry.identity.bytes,
      lines: clientEntry.identity.lines,
      sha256: clientEntry.identity.sha256,
    },
    pe: binaryAnalysis.pe,
    receiverOwnership: binaryAnalysis.receiverOwnership,
    functions: binaryAnalysis.functions,
    directCalls: binaryAnalysis.directCalls,
    stateCacheInit: binaryAnalysis.stateCacheInit,
    helperDescriptors: binaryAnalysis.helperDescriptors,
    defaultStateContract: binaryAnalysis.defaultStateContract,
    consumerChain: binaryAnalysis.consumerChain,
    openBoundaries: binaryAnalysis.openBoundaries,
  };
  const evidenceDocument = buildEvidenceDocument({
    pinnedInputs: pinnedIdentities,
    w060Baseline,
    binaryAnalysis,
    nifContract: nifContents,
    terrainMatrix: terrainContents,
    implementationContract: implementationContents,
  });
  const binaryStateContract = {
    ...artifactBase(
      'binary-state-contract.json',
      'binary-state-contract',
      'Freeze client binary identity, receiver ownership, state-cache tables, helper descriptor bit simulation, default property behavior and per-object submission expressions.',
    ),
    ...binaryContents,
  };
  const nifStateExportContract = {
    ...artifactBase(
      'nif-state-export-contract.json',
      'nif-state-export-contract',
      'Freeze the pinned NIF raw-state census against current Web export coverage and source-level environment consumer loss.',
    ),
    ...nifContents,
  };
  const terrainResidualMatrix = {
    ...artifactBase(
      'terrain-residual-matrix.json',
      'terrain-residual-matrix',
      'Recompute the 219 residual<-3 rows, 72 no-term rows and boundary crossovers from the pinned RF-W060 static report.',
    ),
    ...terrainContents,
  };
  const implementationContract = {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Map the nine W060 failures to closed/partial/open dispositions and bind residual requirements, ordering and prohibited claims.',
    ),
    ...implementationContents,
  };
  const evidence = {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Bind E182 read-only inputs, baseline, closure summary, failure dispositions and totals.',
    ),
    ...evidenceDocument,
  };
  const contentDocuments = {
    'evidence.json': evidence,
    'binary-state-contract.json': binaryStateContract,
    'nif-state-export-contract.json': nifStateExportContract,
    'terrain-residual-matrix.json': terrainResidualMatrix,
    'implementation-contract.json': implementationContract,
  };
  const invariants = verifyArtifactInvariants({
    evidence,
    binaryStateContract,
    nifStateExportContract,
    terrainResidualMatrix,
    implementationContract,
  });
  const expectedTexts = {};
  const expectedBuffers = {};
  const nonManifestIdentities = {};
  for (const name of CONTENT_OUTPUT_NAMES) {
    const text = stableJson(contentDocuments[name]);
    assertNoSecretPatterns(text, `output/${name}`);
    const buffer = Buffer.from(text, 'utf8');
    expectedTexts[name] = text;
    expectedBuffers[name] = buffer;
    nonManifestIdentities[name] = {
      kind: 'content-json',
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
    };
  }
  const manifestDocument = buildManifestDocument({
    files: nonManifestIdentities,
    invariants,
    totals: evidence.totals,
  });
  const manifestText = stableJson(manifestDocument);
  assertNoSecretPatterns(manifestText, 'output/manifest.json');
  const manifestBuffer = Buffer.from(manifestText, 'utf8');
  expectedTexts['manifest.json'] = manifestText;
  expectedBuffers['manifest.json'] = manifestBuffer;
  return {
    expectedTexts,
    expectedBuffers,
    contentDocuments,
    manifestDocument,
    invariants,
    inputPins: pinnedIdentities,
    totals: evidence.totals,
    derived: {
      matrixRows: terrainContents.residualBeyond3.count,
      noTermRows: terrainContents.noTermExceeds3.count,
      helperDescriptors: binaryContents.helperDescriptors.rows.length,
      nifVisibleShapes: nifContents.visibilityStateGap.visibleShapes,
      exportedEnvironmentPrimitives:
        nifContents.exportAggregate.exportedPrimitiveCount,
    },
  };
}

export function inspectOutputDirectory(outputDirectory) {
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
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: directoryEntries
      .filter((entry) => (
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile())
      ))
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entryNames.includes(name),
    ),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E182Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E182Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E182Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E182Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E182Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    const expectedBuffer = expectedBuffers?.[name]
      ?? Buffer.from(expectedTexts[name], 'utf8');
    let stable = true;
    try {
      const parsed = JSON.parse(text);
      stable = stableJson(parsed) === expectedTexts[name];
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E182Error('output-content-mismatch', JSON.stringify(mismatches));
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
    'unsafe-temp-path',
    resolvedTarget,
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

function uniqueSiblingPath(parentDirectory, baseName, marker) {
  const token = `${process.pid}-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`;
  return path.join(parentDirectory, `${baseName}${marker}${token}`);
}

function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e182-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e182-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e182-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  try {
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(stageDirectory, name),
        built.expectedBuffers[name],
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
        'backup-path-collision',
        backupDirectory,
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
      assertManagedSibling(
        backupDirectory,
        parentDirectory,
        backupPrefix,
      );
      fs.rmSync(backupDirectory, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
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

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E182Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E182_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E182_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E182Error('readback-incomplete', JSON.stringify(initialShape));
    }
    const built = buildArtifacts();
    if (writeMode) {
      writeArtifactsAtomically(outputDirectory, built);
    }
    const readback = verifyExpectedOutputs(
      outputDirectory,
      built.expectedTexts,
      built.expectedBuffers,
    );
    const outputIdentity = Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        artifactIdentity(
          `${OUTPUT_LOGICAL_ROOT}/${name}`,
          built.expectedBuffers[name],
        ),
      ]),
    );
    const manifestIdentity = outputIdentity['manifest.json'];
    const result = {
      mode: writeMode ? 'write' : 'readback',
      evidenceId: ROUND.evidenceId,
      parentEvidenceIds: [...ROUND.parentEvidenceIds],
      round: ROUND.round,
      issue: ROUND.issue,
      date: ROUND.date,
      routeKey: ROUND.routeKey,
      routeIds: [...ROUND.routeIds],
      status: ROUND.status,
      assertions: built.invariants.assertions,
      readback: {
        checked: readback.checked,
        matched: readback.matched,
        entries: readback.entries,
        manifestSelfExcluded: true,
      },
      files: outputIdentity,
      manifest: {
        bytes: manifestIdentity.bytes,
        lines: manifestIdentity.lines,
        sha256: manifestIdentity.sha256,
      },
      totals: built.totals,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E182Error) {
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
