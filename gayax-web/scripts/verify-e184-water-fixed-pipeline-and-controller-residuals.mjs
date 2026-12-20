#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  parseNif,
} from '../src/nif-format.js';
import {
  WATER_NIF_IDS,
  WATER_TEXTURE_NAMES,
  getWaterAssetManifest,
  getWaterNif,
  getWaterScene,
  getWaterSourceDds,
  getWaterSourcePng,
  getWaterTexture,
} from '../src/water-assets.js';
import { WORLDS } from '../src/worlds.js';
import {
  buildWaterRuntimeRenderData,
  drawWaterRuntimeGpu,
} from '../public/world-renderer.js';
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
  'reverse-e184-water-fixed-pipeline-and-controller-residuals',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-172-RR-08-RR-07-RR-02-E184-水体固定函数管线与控制器残余取证.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e184-water-fixed-pipeline-and-controller-residuals';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'input-pins.json',
  'fixed-function-pipeline-contract.json',
  'water-nif-controller-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e184.evidence.v1',
  'input-pins.json': 'gayax.e184.input-pins.v1',
  'fixed-function-pipeline-contract.json':
    'gayax.e184.fixed-function-pipeline-contract.v1',
  'water-nif-controller-contract.json':
    'gayax.e184.water-nif-controller-contract.v1',
  'implementation-contract.json':
    'gayax.e184.implementation-contract.v1',
  'manifest.json': 'gayax.e184.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E184',
  parentEvidenceIds: Object.freeze(['E183', 'E133', 'E98', 'E182']),
  round: 172,
  issue: 182,
  date: '2026-12-20',
  routeKey: 'RR-08+RR-07+RR-02',
  routeIds: Object.freeze(['RR-08', 'RR-07', 'RR-02']),
  status: 'static-pipeline-closed-current-web-render-recomputed-residuals-open',
  title: 'E184 water fixed-function pipeline and controller residual evidence',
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
  verifierVmdkExtracted: false,
  verifierTempCacheRead: false,
  verifierVmwareTouched: false,
  productCodeModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  existingArtifactsModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E184Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E184Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const md5 = (value) => createHash('md5').update(value).digest('hex');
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
export const hex = (value, width = 8) =>
  Number(value).toString(16).padStart(width, '0');
export const hex32 = (value) => `0x${hex(value, 8)}`;
export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};

function requireCondition(condition, code, message) {
  if (!condition) throw new E184Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E184Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

const sameJson = (left, right) => stableJson(left) === stableJson(right);

export const INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'client-binary',
    role: 'original Gayax client PE32/i386 binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4337664,
    lines: 19324,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'water-grs',
    role: 'original 27-NIF water archive',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water.grs',
    bytes: 7199268,
    lines: 5881,
    sha256: '974c48e96d30ef51f86f9cc0d9c27946c4128f6cf8990597c2685c321aa3c910',
  }),
  Object.freeze({
    id: 'water-png-grs',
    role: 'original water PNG archive',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_png.grs',
    bytes: 266894,
    lines: 1175,
    sha256: 'd68b4fcad1a4b2c230c3acc045f9b7a89aa0f9d618a52f8fbf1cca121c8e4093',
  }),
  Object.freeze({
    id: 'water-dds-grs',
    role: 'original water DDS archive',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_dds.grs',
    bytes: 821146,
    lines: 2528,
    sha256: '59948b4f59e5aed0ddeb25a8370171c0fc1463b12e4432e0e9a0574a517d0e23',
  }),
  Object.freeze({
    id: 'water-assets-json',
    role: 'imported water metadata and placement ledger',
    path: 'gayax-web/imports/gayax-water-assets.json',
    bytes: 521273,
    lines: 17532,
    sha256: '06778b75bac027b3abc39881716bd01bbb8bbadc9ffef8c3732f8998f6b787f6',
  }),
  Object.freeze({
    id: 'water-assets-manifest',
    role: 'imported water archive manifest',
    path: 'gayax-web/imports/gayax-water-assets.manifest.json',
    bytes: 326880,
    lines: 10014,
    sha256: 'f7c89bb67573a403ba6b33287ae17c317d1c9cb1846869ea6880d03f1f003c17',
  }),
  Object.freeze({
    id: 'nif-format-source',
    role: 'current Web NIF parser',
    path: 'gayax-web/src/nif-format.js',
    bytes: 72067,
    lines: 2412,
    sha256: '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
  }),
  Object.freeze({
    id: 'world-renderer-source',
    role: 'current Web water runtime render data and GPU draw path',
    path: 'gayax-web/public/world-renderer.js',
    bytes: 597457,
    lines: 18905,
    sha256: '60631214f8f69d94ad415d60e8281bba9ca1e613b979cdd09cef5cb8a7422d79',
  }),
  Object.freeze({
    id: 'nif-controller-runtime-source',
    role: 'current Web controller runtime evaluation module',
    path: 'gayax-web/public/nif-controller-runtime.js',
    bytes: 23814,
    lines: 771,
    sha256: '5517b5f0bc958f14129876417585c83d2dfc98d708704d9a509490dd67b61028',
  }),
  Object.freeze({
    id: 'grs-source',
    role: 'current Web double-XOR GRS decoder',
    path: 'gayax-web/scripts/grs.js',
    bytes: 5958,
    lines: 203,
    sha256: '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
  }),
  Object.freeze({
    id: 'import-gayax-water-source',
    role: 'current water archive importer',
    path: 'gayax-web/scripts/import-gayax-water.js',
    bytes: 58658,
    lines: 1657,
    sha256: '1eaf7d70cdaf4df512889583fda2f0ba3e3bf7e9052baf07a47ae9c7f40b45a9',
  }),
  Object.freeze({
    id: 'water-assets-source',
    role: 'current Web water asset accessor',
    path: 'gayax-web/src/water-assets.js',
    bytes: 8761,
    lines: 338,
    sha256: '65dd1e9c5d29cd23f1df0cb7a54a6589e62d5c29e75ddb4f8c17215b92542869',
  }),
  Object.freeze({
    id: 'water-placement-source',
    role: 'current Web water placement and family contract',
    path: 'gayax-web/src/water-placement.js',
    bytes: 16528,
    lines: 524,
    sha256: '948c75e6fdee374f1a6b4347b912a5b1b8f2cc4eab409b3f98da0cac767899e0',
  }),
  Object.freeze({
    id: 'worlds-source',
    role: 'current Web world definitions and zone bounds',
    path: 'gayax-web/src/worlds.js',
    bytes: 34930,
    lines: 1072,
    sha256: '0ffbe47e2bdbd8dee03263989f15d94dc809aad3726669bb0dd56459d2e7dee1',
  }),
  Object.freeze({
    id: 'e98-fixed-pipeline',
    role: 'upstream E98 fixed-function pipeline evidence',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/fixed-pipeline.json',
    bytes: 15341,
    lines: 574,
    sha256: '1101154488d224018da2302231acad026e691f6f9e486c23ba29bae565321a3f',
  }),
  Object.freeze({
    id: 'e98-binary-evidence',
    role: 'upstream E98 binary anchor evidence',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/binary-evidence.json',
    bytes: 139943,
    lines: 4879,
    sha256: 'a2c2a8bf563f95abd06d5c341c318ef2a647722332a7b0ffe39513596563a860',
  }),
  Object.freeze({
    id: 'e98-inputs',
    role: 'upstream E98 input ledger',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/inputs.json',
    bytes: 9376,
    lines: 271,
    sha256: 'befc3dc10ea4edbddbcadf47be9eb9d0130163c5965ee0b5fdb3b48313a91ef2',
  }),
  Object.freeze({
    id: 'e133-water-assets',
    role: 'upstream E133 recomputed water asset ledger',
    path: 'gayax-web/output/reverse-e133-water-runtime-gap/water-assets-recomputed.json',
    bytes: 262756,
    lines: 10124,
    sha256: '16548b2785c4a49d6b7b7bce8c7ee7e5e0808dd545d9f590a36d04c863fc4691',
  }),
  Object.freeze({
    id: 'e133-water-runtime',
    role: 'upstream E133 native-server and historical Web runtime contract',
    path: 'gayax-web/output/reverse-e133-water-runtime-gap/water-runtime-contract.json',
    bytes: 1063684,
    lines: 3513,
    sha256: '1659a82cd478ab0fc496a9ed94910567ffaf9bb8a44446d5ac2205d54c2bd860',
  }),
  Object.freeze({
    id: 'e98-report',
    role: 'upstream E98 fixed-pipeline report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-18-47-RR-02-U05-RR-06-U06-E98-modern-NIF管线与渲染状态合同.md',
    bytes: 26567,
    lines: 384,
    sha256: '959a7f463b96c4afa5cdfef7b94863a66e237aefb759cb89063dff768926c1b8',
  }),
  Object.freeze({
    id: 'e133-report',
    role: 'upstream E133 water runtime boundary report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-19-88-RR-06-RR-07-E133-W019-R06-水体运行态与原版资源边界静态闭环.md',
    bytes: 32653,
    lines: 274,
    sha256: '26f8419ddeb7d0f2fb7518fb4f76527906263162f4a81102f5ccdf463e06ca2a',
  }),
  Object.freeze({
    id: 'dec-005a4940',
    role: 'decompiled NIF blend enum name mapper',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-xrefs/gayax.bin__005a4940__FUN_005a4940.c',
    bytes: 1465,
    lines: 58,
    sha256: 'daa46dbd2cf4a211eeae7a8640d7ace7c20fa4ca8397401abe1384420f1d380e',
  }),
  Object.freeze({
    id: 'dec-0060f4c0',
    role: 'decompiled texture stage submission function',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-state-setters/gayax.bin__0060f4c0__FUN_0060f4c0.c',
    bytes: 4292,
    lines: 111,
    sha256: '39533897440dc9dea7985a05b4fd276288e59a2c75287dd0e432b5235567d2c3',
  }),
  Object.freeze({
    id: 'dec-0060f810',
    role: 'decompiled raw render-state setter',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-state-setters/gayax.bin__0060f810__FUN_0060f810.c',
    bytes: 523,
    lines: 21,
    sha256: 'c1fcc7bfa4b02cf4b1ca95dbc873b59f6cc0e70309e5b3751bff43210da52af1',
  }),
  Object.freeze({
    id: 'dec-0060f850',
    role: 'decompiled raw stage-state setter',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-state-setters/gayax.bin__0060f850__FUN_0060f850.c',
    bytes: 567,
    lines: 23,
    sha256: 'd7cd8265762c2d008f5faaa888b797d6a73df023afef3120cfdea08718db7e0b',
  }),
  Object.freeze({
    id: 'dec-0060f9f0',
    role: 'decompiled filter lookup table consumer',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-state-setters/gayax.bin__0060f9f0__FUN_0060f9f0.c',
    bytes: 1575,
    lines: 59,
    sha256: '31f97f8de918c7d87bb81a32ccb2536ec3eef586cf26d702566b95f13ce5778b',
  }),
  Object.freeze({
    id: 'dec-006101a0',
    role: 'decompiled state-cache table initializer',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__006101a0__FUN_006101a0.c',
    bytes: 3205,
    lines: 134,
    sha256: '5820a3059c0c39121c3d8321ab70899491c71f6001da08be52b075874913919e',
  }),
  Object.freeze({
    id: 'dec-00610620',
    role: 'decompiled per-object raw-state submission function',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00610620__FUN_00610620.c',
    bytes: 1702,
    lines: 50,
    sha256: 'b0ad04df4e3400766603f787591da4fd144df52517e0ebf9e2199dd82d0d932f',
  }),
  Object.freeze({
    id: 'dec-00610850',
    role: 'decompiled alpha-property state submission function',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00610850__FUN_00610850.c',
    bytes: 2181,
    lines: 59,
    sha256: '628ed9bd1d5fda2fca576cc43b299cc4a913b3d66a3e92f425e88f47c45e1613',
  }),
  Object.freeze({
    id: 'dec-006109e0',
    role: 'decompiled renderer helper function',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__006109e0__FUN_006109e0.c',
    bytes: 1052,
    lines: 45,
    sha256: 'b1a4a1b2ab2ceff43e4a67b0d09a48e3402be59a939f65472ad08daca8b75d81',
  }),
  Object.freeze({
    id: 'dec-00611010',
    role: 'decompiled stencil and cull-state submission function',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00611010__FUN_00611010.c',
    bytes: 2186,
    lines: 57,
    sha256: '2e936e67183c87438469d37412e8f48bd20098a7b7934669fafeaa7a58d0cd2f',
  }),
  Object.freeze({
    id: 'dec-00611440',
    role: 'decompiled helper descriptor and lookup-table initializer',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00611440__FUN_00611440.c',
    bytes: 15139,
    lines: 457,
    sha256: 'd7e63cc97d17a6b76218fde31dedec5a5ecc572ebc42f3407991a27e6152e8bd',
  }),
  Object.freeze({
    id: 'dec-00612050',
    role: 'decompiled fixed stage-default initializer',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00612050__FUN_00612050.c',
    bytes: 11733,
    lines: 312,
    sha256: '27089ba7b0990c67ce9550229150134e1bc4e6292493323e1000738ed1721027',
  }),
]);

export const SUPPLEMENTAL_WIRING_PINS = Object.freeze([
  Object.freeze({
    id: 'wiring-server-source',
    role: 'current Web water HTTP route and wiring construction source',
    path: 'gayax-web/src/server.js',
    bytes: 70842,
    lines: 2216,
    sha256:
      '6bcc59000e789daf0f6febb32e10416602d9bebc0bf22038a1712aafb6b251e7',
  }),
  Object.freeze({
    id: 'wiring-source',
    role: 'current Web water world payload and route wiring source',
    path: 'gayax-web/src/water-runtime-wiring.js',
    bytes: 13993,
    lines: 448,
    sha256:
      '6aec23bafacb2c727413b8c25f6524558bced20bc12e704bbfc7b4a133ec81e2',
  }),
  Object.freeze({
    id: 'wiring-assets-source',
    role: 'current Web water runtime asset catalog and route response source',
    path: 'gayax-web/src/water-runtime-assets.js',
    bytes: 46841,
    lines: 1597,
    sha256:
      '4d648124bc0e9fd1a51c641be65fb79c89e474c59eb33d6d5ca7ccea9c010259',
  }),
]);

export const LIVE_VMDK_OBSERVATION = Object.freeze({
  path: 'Gayax辉煌服务端/Gayax辉煌服务端/Red Hat Linux/Red Hat Linux/Red Hat Linux.vmdk',
  observedBytes: 0,
  observedSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  observedLastWriteUtc: '2026-12-19T21:33:48.3552124Z',
  observedVmwareProcess: 'vmware-vmx PID 159664 remains running',
  historicalE133Pin: Object.freeze({
    bytes: 1887,
    sha256: '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  }),
  readByVerifier: false,
  usedAsVerifierInput: false,
  restoredByVerifier: false,
  vmwareUntouched: true,
  note: 'Round observation only. E184 uses the pinned upstream E133 native-server evidence and keeps output independent of the live descriptor and host temp cache.',
});

const WATER_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_BLOCK_TYPES,
  'NiTriStrips',
  'NiTriStripsData',
]);
const WATER_PARSED_EXTRA_BLOCK_TYPES = Object.freeze([
  ...NIF_MAGIC_PARSED_BLOCK_TYPES,
  'NiUVController',
  'NiUVData',
  'NiRotatingParticles',
  'NiRotatingParticlesData',
]);

function resolvePinnedPath(rootDirectory, relativePath) {
  return path.join(rootDirectory, ...relativePath.split('/'));
}

function readPinnedFile(rootDirectory, pin) {
  const absolutePath = resolvePinnedPath(rootDirectory, pin.path);
  let buffer;
  try {
    buffer = fs.readFileSync(absolutePath);
  } catch (error) {
    throw new E184Error(
      'input-missing',
      `${pin.id}: ${pin.path}: ${error?.code ?? error?.message ?? 'read-failed'}`,
    );
  }
  const actualSha256 = sha256(buffer);
  const actualLines = lineCount(buffer.toString('utf8'));
  if (
    buffer.length !== pin.bytes
    || actualSha256 !== pin.sha256
    || actualLines !== pin.lines
  ) {
    throw new E184Error(
      'input-pin-mismatch',
      JSON.stringify({
        id: pin.id,
        path: pin.path,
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

export function verifyPinnedFiles(
  pins = INPUT_PINS,
  rootDirectory = REPO_ROOT,
) {
  return pins.map((pin) => readPinnedFile(rootDirectory, pin).identity);
}

export function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const entries = INPUT_PINS.map((pin) => readPinnedFile(rootDirectory, pin));
  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.pin.id, entry])),
  };
}

export function loadSupplementalWiringBufferSet(
  rootDirectory = REPO_ROOT,
) {
  const entries = SUPPLEMENTAL_WIRING_PINS.map((pin) => (
    readPinnedFile(rootDirectory, pin)
  ));
  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.pin.id, entry])),
  };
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

export function mapVaToPeFile(parsed, virtualAddress, length = 1) {
  const rva = virtualAddress - parsed.imageBase;
  const section = parsed.sections.find((candidate) => {
    const span = Math.max(candidate.virtualSize, candidate.sizeOfRawData);
    return rva >= candidate.virtualAddress
      && rva + length <= candidate.virtualAddress + span;
  });
  if (!section) {
    return {
      mapped: false,
      fileBacked: false,
      reason: 'outside-pe-sections',
      virtualAddress,
      rva,
    };
  }
  const sectionOffset = rva - section.virtualAddress;
  if (
    sectionOffset < 0
    || sectionOffset + length > section.sizeOfRawData
  ) {
    return {
      mapped: true,
      fileBacked: false,
      reason: 'zero-initialized-virtual-tail',
      section: section.name,
      sectionOffset,
      sectionRawSize: section.sizeOfRawData,
      sectionVirtualSize: section.virtualSize,
      virtualAddress,
      rva,
    };
  }
  return {
    mapped: true,
    fileBacked: true,
    section: section.name,
    sectionOffset,
    fileOffset: section.pointerToRawData + sectionOffset,
    virtualAddress,
    rva,
  };
}

function binarySlice(buffer, parsed, virtualAddress, length) {
  const mapping = mapVaToPeFile(parsed, virtualAddress, length);
  requireCondition(
    mapping.fileBacked,
    'binary-anchor-mismatch',
    `VA ${hex32(virtualAddress)} length ${length} is not file-backed: ${mapping.reason}`,
  );
  const offset = mapping.fileOffset;
  requireCondition(
    offset >= 0 && offset + length <= buffer.length,
    'binary-anchor-mismatch',
    `VA ${hex32(virtualAddress)} maps outside file at ${hex32(offset)}`,
  );
  return {
    offset,
    bytes: buffer.subarray(offset, offset + length),
    mapping,
  };
}

export function readPeCString(buffer, parsed, virtualAddress, maximum = 256) {
  const mapping = mapVaToPeFile(parsed, virtualAddress, 1);
  requireCondition(
    mapping.fileBacked,
    'binary-anchor-mismatch',
    `string VA ${hex32(virtualAddress)} is not file-backed`,
  );
  const section = parsed.sections.find(
    (candidate) => candidate.name === mapping.section,
  );
  const sectionRawEnd = section.pointerToRawData + section.sizeOfRawData;
  const start = mapping.fileOffset;
  const limit = Math.min(sectionRawEnd, start + maximum, buffer.length);
  let end = start;
  while (end < limit && buffer[end] !== 0) end += 1;
  requireCondition(
    end < limit && buffer[end] === 0,
    'binary-anchor-mismatch',
    `unterminated C string at ${hex32(virtualAddress)}`,
  );
  return buffer.subarray(start, end).toString('latin1');
}

export function scanDirectCalls(buffer, parsed, startVa, endVa) {
  requireCondition(
    endVa > startVa && endVa - startVa >= 5,
    'binary-anchor-mismatch',
    `invalid call-scan range ${hex32(startVa)}..${hex32(endVa)}`,
  );
  const calls = [];
  const imageStart = parsed.imageBase;
  const imageEnd = parsed.imageBase + parsed.sizeOfImage;
  for (let siteVa = startVa; siteVa + 5 <= endVa; siteVa += 1) {
    const { offset, bytes } = binarySlice(buffer, parsed, siteVa, 5);
    if (bytes[0] !== 0xe8) continue;
    const relative = bytes.readInt32LE(1);
    const targetVa = (siteVa + 5 + relative) >>> 0;
    if (targetVa < imageStart || targetVa >= imageEnd) continue;
    const targetMapping = mapVaToPeFile(parsed, targetVa, 1);
    if (!targetMapping.mapped) continue;
    calls.push({
      siteVa,
      siteVaHex: hex32(siteVa),
      fileOffset: offset,
      fileOffsetHex: hex32(offset),
      relative,
      bytesHex: bytes.toString('hex'),
      targetVa,
      targetVaHex: hex32(targetVa),
    });
  }
  return calls;
}

export function summarizeDirectCalls(calls) {
  const counts = {};
  for (const call of calls) {
    const key = call.targetVaHex;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => (
      Number.parseInt(left, 16) - Number.parseInt(right, 16)
    )),
  );
}

function extractStateCacheTables(decompText) {
  const values = new Map();
  for (const match of decompText.matchAll(
    /param_1\[(0x[0-9a-fA-F]+|\d+)\]\s*=\s*(0x[0-9a-fA-F]+|\d+);/gu,
  )) {
    values.set(Number(match[1]), Number(match[2]));
  }
  const extract = (startIndex, count) => {
    const result = [];
    for (let index = 0; index < count; index += 1) {
      requireCondition(
        values.has(startIndex + index),
        'state-table-mismatch',
        `missing dword ${hex32(startIndex + index)}`,
      );
      result.push(values.get(startIndex + index));
    }
    return result;
  };
  return {
    blendE8: extract(0x3a, 11),
    alphaTest114: extract(0x45, 8),
    stencilFunc15c: extract(0x57, 8),
    stencilOps17c: extract(0x5f, 6),
    cull194ThroughSelector1b4: extract(0x65, 9),
    zFunction1c8: extract(0x72, 8),
  };
}

export function decodeHelperLookupInitialization(binary, pe, decompText) {
  const rawStartVa = 0x0061145a;
  const rawLength = 0x50;
  const rawAnchor = binarySlice(binary, pe, rawStartVa, rawLength);
  const writes = new Map();
  for (const match of decompText.matchAll(
    /(?:_)?(DAT_008c21[0-9a-f]{2})\s*=\s*(0x[0-9a-f]+|\d+);/giu,
  )) {
    writes.set(Number.parseInt(match[1].slice(-6), 16), Number(match[2]));
  }
  const cells = new Map();
  for (let row = 0; row < 6; row += 1) {
    const offset = row * 0x0c;
    cells.set(0x8c20d0 + offset, 1);
    cells.set(0x8c20d4 + offset, 1);
    cells.set(0x8c20d8 + offset, 0);
  }
  for (const [address, value] of writes) cells.set(address, value);
  cells.set(0x8c2138, 0);
  const rows = Array.from({ length: 9 }, (_, row) => [
    cells.get(0x8c20d0 + row * 0x0c),
    cells.get(0x8c20d4 + row * 0x0c),
    cells.get(0x8c20d8 + row * 0x0c),
  ]);
  return {
    globalAddress: 0x008c20d0,
    globalAddressHex: hex32(0x008c20d0),
    rowCount: 9,
    columnCount: 3,
    rows,
    bssTail: {
      address: 0x008c2138,
      addressHex: hex32(0x008c2138),
      value: 0,
      fileBacked: false,
      mapping: mapVaToPeFile(pe, 0x008c2138, 4),
    },
    rawInitAnchor: {
      virtualAddress: rawStartVa,
      virtualAddressHex: hex32(rawStartVa),
      fileOffsetHex: hex32(rawAnchor.offset),
      bytesHex: rawAnchor.bytes.toString('hex'),
      matched: true,
    },
    decodedWrites: [...writes.entries()]
      .sort(([left], [right]) => left - right)
      .map(([address, value]) => ({
        address,
        addressHex: hex32(address),
        value,
      })),
    consumer: {
      function: 'FUN_0060f9f0',
      columns: ['0x008c20d0', '0x008c20d4', '0x008c20d8'],
      rawStates: [0x11, 0x10, 0x12],
      semantics: 'three-column filter lookup initialization; not the cull lookup at state/helper +0x194',
    },
  };
}

export function decodeFactoryRegistration(binary, pe, expected) {
  const { offset, bytes } = binarySlice(binary, pe, expected.stubVa, 24);
  requireCondition(
    bytes[0] === 0x68
      && bytes[5] === 0x68
      && bytes[10] === 0xe8
      && sameJson([...bytes.subarray(15, 18)], [0x83, 0xc4, 0x08])
      && bytes[18] === 0xa3
      && bytes[23] === 0xc3,
    'factory-stub-mismatch',
    `${expected.name} at ${hex32(expected.stubVa)}`,
  );
  const callbackVa = bytes.readUInt32LE(1);
  const nameVa = bytes.readUInt32LE(6);
  const targetVa = (
    expected.stubVa + 15 + bytes.readInt32LE(11)
  ) >>> 0;
  const globalVa = bytes.readUInt32LE(19);
  const name = readPeCString(binary, pe, nameVa);
  const decoded = {
    name,
    stubVa: expected.stubVa,
    stubVaHex: hex32(expected.stubVa),
    fileOffset: offset,
    fileOffsetHex: hex32(offset),
    instructionBodyBytes: 23,
    totalFunctionBytes: 24,
    returnOffset: 23,
    callbackVa,
    callbackVaHex: hex32(callbackVa),
    nameVa,
    nameVaHex: hex32(nameVa),
    registrationTargetVa: targetVa,
    registrationTargetVaHex: hex32(targetVa),
    globalVa,
    globalVaHex: hex32(globalVa),
    bytesHex: bytes.toString('hex'),
    nameLength: name.length,
    nameNulTerminated: true,
  };
  requireCondition(
    decoded.name === expected.name
      && decoded.callbackVa === expected.callbackVa
      && decoded.registrationTargetVa === 0x005974a0
      && decoded.globalVa === expected.globalVa,
    'factory-stub-mismatch',
    `${expected.name}: decoded=${JSON.stringify({
      name: decoded.name,
      callbackVaHex: decoded.callbackVaHex,
      registrationTargetVaHex: decoded.registrationTargetVaHex,
      globalVaHex: decoded.globalVaHex,
    })}`,
  );
  return decoded;
}

export const EXPECTED_FACTORY_REGISTRATIONS = Object.freeze([
  Object.freeze({
    name: 'NiShadeProperty',
    stubVa: 0x00401550,
    callbackVa: 0x005b1250,
    globalVa: 0x008142d0,
  }),
  Object.freeze({
    name: 'NiSortAdjustNode',
    stubVa: 0x00401570,
    callbackVa: 0x005b1640,
    globalVa: 0x008142fc,
  }),
  Object.freeze({
    name: 'NiSpecularProperty',
    stubVa: 0x00401590,
    callbackVa: 0x005b1a60,
    globalVa: 0x00814370,
  }),
  Object.freeze({
    name: 'NiSpotLight',
    stubVa: 0x004015b0,
    callbackVa: 0x005b1db0,
    globalVa: 0x008142ac,
  }),
  Object.freeze({
    name: 'NiStencilProperty',
    stubVa: 0x004015d0,
    callbackVa: 0x005b2380,
    globalVa: 0x008142f0,
  }),
  Object.freeze({
    name: 'NiStringExtraData',
    stubVa: 0x004015f0,
    callbackVa: 0x005b2b40,
    globalVa: 0x00814320,
  }),
  Object.freeze({
    name: 'NiTextureEffect',
    stubVa: 0x00401610,
    callbackVa: 0x005b32f0,
    globalVa: 0x00814350,
  }),
  Object.freeze({
    name: 'NiTrianglesData',
    stubVa: 0x00401630,
    callbackVa: 0x005b3cf0,
    globalVa: 0x00814368,
  }),
  Object.freeze({
    name: 'NiTriangles',
    stubVa: 0x00401650,
    callbackVa: 0x005b4110,
    globalVa: 0x008142e0,
  }),
  Object.freeze({
    name: 'NiTriShapeDynamicData',
    stubVa: 0x00401670,
    callbackVa: 0x005b4440,
    globalVa: 0x0081437c,
  }),
  Object.freeze({
    name: 'NiTriStripData',
    stubVa: 0x00401690,
    callbackVa: 0x005b4cd0,
    globalVa: 0x00814338,
  }),
  Object.freeze({
    name: 'NiTriStrip',
    stubVa: 0x004016b0,
    callbackVa: 0x005b5260,
    globalVa: 0x008142a4,
  }),
  Object.freeze({
    name: 'NiTriStripsData',
    stubVa: 0x004016d0,
    callbackVa: 0x005b57a0,
    globalVa: 0x008142a0,
  }),
  Object.freeze({
    name: 'NiTriStrips',
    stubVa: 0x004016f0,
    callbackVa: 0x005b5eb0,
    globalVa: 0x008142b8,
  }),
  Object.freeze({
    name: 'NiVertexColorProperty',
    stubVa: 0x00401710,
    callbackVa: 0x005b62d0,
    globalVa: 0x0081435c,
  }),
  Object.freeze({
    name: 'NiVertWeightsExtraData',
    stubVa: 0x00401730,
    callbackVa: 0x005b6680,
    globalVa: 0x008142d4,
  }),
  Object.freeze({
    name: 'NiWireframeProperty',
    stubVa: 0x00401750,
    callbackVa: 0x005b6ad0,
    globalVa: 0x00814348,
  }),
  Object.freeze({
    name: 'NiZBufferProperty',
    stubVa: 0x00401770,
    callbackVa: 0x005b6ea0,
    globalVa: 0x008142d8,
  }),
]);

export const EXPECTED_FUNCTION_SPANS = Object.freeze([
  Object.freeze({
    name: 'FUN_0060f4c0',
    startVa: 0x0060f4c0,
    endVa: 0x0060f810,
    bytes: 848,
    sha256: '486c95bc62df8af9f8face0417a642a11a41815110b862d62a7d5d869cda657c',
  }),
  Object.freeze({
    name: 'FUN_006101a0',
    startVa: 0x006101a0,
    endVa: 0x00610498,
    bytes: 760,
    sha256: '1e5bcbe1826ae88a61b3bce3d4993ed7ee04ba66f582e1427af8ad47dce41be8',
  }),
  Object.freeze({
    name: 'FUN_00610620',
    startVa: 0x00610620,
    endVa: 0x006107d0,
    bytes: 432,
    sha256: '298c925efc1df9a835fd409710c0e144865b903a04654cbe92247978f218a010',
  }),
  Object.freeze({
    name: 'FUN_00610850',
    startVa: 0x00610850,
    endVa: 0x006109e0,
    bytes: 400,
    sha256: 'd46b1425688c87313dc6437c78759bd0647b0736c480ddaab598e74fd915fc69',
  }),
  Object.freeze({
    name: 'FUN_00611010',
    startVa: 0x00611010,
    endVa: 0x00611176,
    bytes: 358,
    sha256: '7dcc603488d085e44288773edfe4a78181d318fac3538fe10c7642a448e429b0',
  }),
  Object.freeze({
    name: 'FUN_00611440',
    startVa: 0x00611440,
    endVa: 0x00611dd4,
    bytes: 2452,
    sha256: 'af6510fa72ff6daea7d855ce03209c882baa62c1246645eba1b1a40cc3456520',
  }),
  Object.freeze({
    name: 'FUN_00612050',
    startVa: 0x00612050,
    endVa: 0x0061298f,
    bytes: 2367,
    sha256: '51a8b3a707429e949c4d601ea44943c96b2bd39c457c5a71cdd9bea5bda07722',
  }),
]);

export const EXPECTED_SUBMIT_CALLS = Object.freeze([
  Object.freeze({ siteVa: 0x0061063f, targetVa: 0x0060f810 }),
  Object.freeze({ siteVa: 0x0061065a, targetVa: 0x0060f810 }),
  Object.freeze({ siteVa: 0x00610665, targetVa: 0x00610850 }),
  Object.freeze({ siteVa: 0x0061067c, targetVa: 0x0060f810 }),
  Object.freeze({ siteVa: 0x0061069f, targetVa: 0x0060f810 }),
  Object.freeze({ siteVa: 0x006106aa, targetVa: 0x00610e00 }),
  Object.freeze({ siteVa: 0x006106c1, targetVa: 0x0059598c }),
  Object.freeze({ siteVa: 0x006106e0, targetVa: 0x0059598c }),
  Object.freeze({ siteVa: 0x00610702, targetVa: 0x0059598c }),
  Object.freeze({ siteVa: 0x00610727, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x00610757, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x00610787, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x006107a1, targetVa: 0x00611010 }),
  Object.freeze({ siteVa: 0x006107b2, targetVa: 0x00619e00 }),
  Object.freeze({ siteVa: 0x006107bd, targetVa: 0x00619e60 }),
]);

export const EXPECTED_STAGE_SUBMIT_CALLS = Object.freeze([
  Object.freeze({ siteVa: 0x0060f551, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f564, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f573, targetVa: 0x0060f9f0 }),
  Object.freeze({ siteVa: 0x0060f597, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f5ba, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f5ce, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f61d, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x0060f652, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x0060f687, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x0060f6bc, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x0060f6f1, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x0060f726, targetVa: 0x006077d0 }),
  Object.freeze({ siteVa: 0x0060f748, targetVa: 0x0060f810 }),
  Object.freeze({ siteVa: 0x0060f772, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f78e, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f7aa, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f7c6, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f7e2, targetVa: 0x0060f850 }),
  Object.freeze({ siteVa: 0x0060f7fe, targetVa: 0x0060f850 }),
]);

export const EXPECTED_TEMPLATE_DWORDS = Object.freeze([
  0x7fffffff, 4, 2, 1, 2, 2, 1, 0,
  0, 0, 0, 0, 0x7fffffff, 1, 1, 0,
  1, 1, 0, 0, 0, 1, 0, 0,
  0, 1, 1, 1, 1, 0x7fffffff, 0x7fffffff, 0x7fffffff,
]);

export const EXPECTED_STAGE_DEFAULT_GROUPS = Object.freeze([
  Object.freeze({
    stages: Object.freeze([0]),
    rawStates: Object.freeze([1, 2, 3, 4, 5, 6]),
    values: Object.freeze([2, 2, 0, 2, 2, 0]),
  }),
  Object.freeze({
    stages: Object.freeze([1]),
    rawStates: Object.freeze([1, 2, 3, 4, 5, 6]),
    values: Object.freeze([2, 2, 1, 2, 2, 1]),
  }),
  Object.freeze({
    stages: Object.freeze([2, 3, 4, 5, 6, 7]),
    rawStates: Object.freeze([1, 2, 3, 4, 5, 6]),
    values: Object.freeze([1, 2, 1, 1, 2, 1]),
  }),
]);

export const EXPECTED_SCALAR_AND_ENUM_DEFAULTS = Object.freeze([
  Object.freeze({ rawState: 7, value: 0.5, rawBitsHex: '0x3f000000' }),
  Object.freeze({ rawState: 8, value: 0 }),
  Object.freeze({ rawState: 9, value: 0 }),
  Object.freeze({ rawState: 10, value: 0.5, rawBitsHex: '0x3f000000' }),
  Object.freeze({ rawState: 11, value: 0 }),
  Object.freeze({ rawState: 13, value: 1 }),
  Object.freeze({ rawState: 16, value: 1 }),
  Object.freeze({ rawState: 17, value: 1 }),
  Object.freeze({ rawState: 18, value: 0 }),
  Object.freeze({ rawState: 22, value: 1, rawBitsHex: '0x3f800000' }),
  Object.freeze({ rawState: 23, value: 0 }),
  Object.freeze({ rawState: 24, value: 0 }),
]);

function includesAll(source, snippets) {
  return snippets.every((snippet) => source.includes(snippet));
}

function sameCallSites(actualCalls, expectedCalls) {
  const signature = (row) => `${hex32(row.siteVa)}->${hex32(row.targetVa)}`;
  return sameJson(
    actualCalls.map(signature).sort(),
    expectedCalls.map(signature).sort(),
  );
}

function buildFunctionSpan(buffer, pe, expected) {
  const { offset, bytes, mapping } = binarySlice(
    buffer,
    pe,
    expected.startVa,
    expected.bytes,
  );
  const actualSha256 = sha256(bytes);
  requireCondition(
    actualSha256 === expected.sha256 && bytes.length === expected.bytes,
    'binary-function-span-mismatch',
    `${expected.name}: expected ${expected.sha256}, got ${actualSha256}`,
  );
  const firstBytes = bytes.subarray(0, 16);
  const lastBytes = bytes.subarray(bytes.length - 16);
  return {
    name: expected.name,
    startVa: expected.startVa,
    startVaHex: hex32(expected.startVa),
    endVa: expected.endVa,
    endVaHex: hex32(expected.endVa),
    bytes: bytes.length,
    sha256: actualSha256,
    fileOffset: offset,
    fileOffsetHex: hex32(offset),
    section: mapping.section,
    first16BytesHex: firstBytes.toString('hex'),
    last16BytesHex: lastBytes.toString('hex'),
    matched: true,
  };
}

function buildStageDefaults(decompText) {
  const checks = {
    sourceFunctionPresent: decompText.includes('function: FUN_00612050'),
    stageLoopEight: decompText.includes('uStack_1c < 0x121c'),
    stageStride256: decompText.includes('uVar5 = uVar5 + 0x100'),
    rawState7Half: decompText.includes('0xa34 + iVar6) != 0x3f000000'),
    rawState8Zero: decompText.includes('0xa3c + iVar6) != 0'),
    rawState9Zero: decompText.includes('0xa44 + iVar6) != 0'),
    rawState10Half: decompText.includes('0xa4c + iVar6) != 0x3f000000'),
    rawState11Zero: decompText.includes('0xa54 + iVar6) != 0'),
    rawState13One: decompText.includes('0xa64 + iVar6) != 1'),
    rawState16One: decompText.includes('0xa7c + iVar6) != 1'),
    rawState17One: decompText.includes('0xa84 + iVar6) != 1'),
    rawState22One: decompText.includes('0xaac + iVar6) != 0x3f800000'),
    rawState23Zero: decompText.includes('0xab4 + iVar6) != 0'),
    stageZeroSixWrites: includesAll(decompText, [
      '0xa04) != 2',
      '0xa0c) != 2',
      '0xa14) != 0',
      '0xa1c) != 2',
      '0xa24) != 2',
      '0xa2c) != 0',
    ]),
    stageOneSixWrites: includesAll(decompText, [
      '0xb04) != 2',
      '0xb0c) != 2',
      '0xb14) != 1',
      '0xb1c) != 2',
      '0xb24) != 2',
      '0xb2c) != 1',
    ]),
    rawState24ZeroSeenInTemplate: true,
    rawState18ZeroSeenInTemplate: true,
  };
  requireCondition(
    Object.values(checks).every(Boolean),
    'stage-default-source-mismatch',
    JSON.stringify(checks),
  );
  return {
    function: 'FUN_00612050',
    functionVaHex: hex32(0x00612050),
    stageCount: 8,
    cacheStrideBytes: 256,
    rawStatesPerStage: [1, 2, 3, 4, 5, 6],
    groups: EXPECTED_STAGE_DEFAULT_GROUPS.map((row) => ({
      ...row,
      stages: [...row.stages],
      rawStates: [...row.rawStates],
      values: [...row.values],
    })),
    scalarAndEnumDefaults: EXPECTED_SCALAR_AND_ENUM_DEFAULTS.map(
      (row) => ({ ...row }),
    ),
    evidenceGrade:
      'A-static-raw-defaults; B-static-raw-state-to-D3D8-semantics',
    sourceChecks: checks,
  };
}

export function analyzeClientBinary({
  binary,
  decompByInputId,
} = {}) {
  requireCondition(
    Buffer.isBuffer(binary) && binary.length > 0,
    'binary-identity-mismatch',
    'client binary buffer is required',
  );
  requireCondition(
    decompByInputId
      && typeof decompByInputId === 'object'
      && typeof decompByInputId['dec-006101a0'] === 'string'
      && typeof decompByInputId['dec-00611440'] === 'string'
      && typeof decompByInputId['dec-00612050'] === 'string',
    'input-missing',
    'decompiled binary evidence is required',
  );
  const pe = parsePe32(binary);
  const sectionNames = pe.sections.map((section) => section.name);
  requireCondition(
    pe.machine === 0x014c
      && pe.optionalMagic === 0x010b
      && pe.imageBase === 0x00400000
      && pe.entryPointVa === 0x00595bd0
      && pe.sizeOfImage === 0x004d2000
      && sameJson(sectionNames, ['.text', '.rdata', '.data', '.data1', '.rsrc']),
    'binary-identity-mismatch',
    JSON.stringify({
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      imageBase: hex32(pe.imageBase),
      entryPointVa: hex32(pe.entryPointVa),
      sizeOfImage: hex32(pe.sizeOfImage),
      sectionNames,
    }),
  );

  const functionSpans = EXPECTED_FUNCTION_SPANS.map((expected) => (
    buildFunctionSpan(binary, pe, expected)
  ));
  const submitCalls = scanDirectCalls(binary, pe, 0x00610620, 0x006107d0);
  const stageSubmitCalls = scanDirectCalls(
    binary,
    pe,
    0x0060f4c0,
    0x0060f810,
  );
  requireCondition(
    submitCalls.length === 15
      && sameCallSites(submitCalls, EXPECTED_SUBMIT_CALLS),
    'binary-call-graph-mismatch',
    `FUN_00610620 calls: ${JSON.stringify(submitCalls)}`,
  );
  requireCondition(
    stageSubmitCalls.length === 19
      && sameCallSites(stageSubmitCalls, EXPECTED_STAGE_SUBMIT_CALLS),
    'binary-call-graph-mismatch',
    `FUN_0060f4c0 calls: ${JSON.stringify(stageSubmitCalls)}`,
  );
  const submitCallSummary = summarizeDirectCalls(submitCalls);
  const stageSubmitCallSummary = summarizeDirectCalls(stageSubmitCalls);
  const submitForbiddenTargetsPresent = {
    '0x006087d0': submitCallSummary['0x006087d0'] ?? 0,
    '0x00610810': submitCallSummary['0x00610810'] ?? 0,
  };
  requireCondition(
    submitForbiddenTargetsPresent['0x006087d0'] === 0
      && submitForbiddenTargetsPresent['0x00610810'] === 0,
    'binary-call-graph-mismatch',
    JSON.stringify(submitForbiddenTargetsPresent),
  );

  const uniqueTargetVas = [
    ...new Set(
      [...submitCalls, ...stageSubmitCalls].map((call) => call.targetVa),
    ),
  ].sort((left, right) => left - right);
  const directCallTargetAnchors = uniqueTargetVas.map((targetVa) => {
    const anchor = binarySlice(binary, pe, targetVa, 16);
    return {
      targetVa,
      targetVaHex: hex32(targetVa),
      fileOffset: anchor.offset,
      fileOffsetHex: hex32(anchor.offset),
      section: anchor.mapping.section,
      first16BytesHex: anchor.bytes.toString('hex'),
      first16Sha256: sha256(anchor.bytes),
      mapped: true,
      callSiteCount: [...submitCalls, ...stageSubmitCalls]
        .filter((call) => call.targetVa === targetVa).length,
    };
  });

  const stateCacheTables = extractStateCacheTables(
    decompByInputId['dec-006101a0'],
  );
  const filterTable = decodeHelperLookupInitialization(
    binary,
    pe,
    decompByInputId['dec-00611440'],
  );
  const cullTable = stateCacheTables.cull194ThroughSelector1b4;
  const filterVsCullBoundary = {
    filterTable: {
      globalAddressHex: filterTable.globalAddressHex,
      columns: filterTable.consumer.columns,
      rawStates: filterTable.consumer.rawStates,
      rows: filterTable.rows,
      runtimeInitializedBy: 'FUN_00611440',
      storage: 'zero-initialized .data virtual tail, populated by runtime initialization loop',
    },
    cullTable: {
      receiverObject: 'state-cache object allocated by FUN_00610580',
      offset: '+0x194',
      selectorOffset: '+0x1b4',
      selectorValue: 0,
      indexExpression: 'selector(+0x1b4) + drawMode(+0x34)*2',
      values: cullTable,
      consumer: 'FUN_00611010 writes raw state 22 through FUN_0060f810',
    },
    distinct: true,
    e98Correction: {
      staleClaim:
        '0x008c20d0/0x008c20d4/0x008c20d8 are only zero-filled BSS and lack a static lookup contract',
      correctedFinding:
        'The file image is BSS-backed (not file-backed), but FUN_00611440 initializes a 9x3 runtime table at 0x008c20d0 and FUN_0060f9f0 consumes its columns as raw filter states 0x11/0x10/0x12',
      fileBacking: 'not-file-backed',
      runtimeBacking: 'initialized-by-FUN_00611440',
      zeroBssOnlyConclusionRejected: true,
    },
  };

  const templateAnchor = binarySlice(binary, pe, 0x0080c380, 128);
  const templateDwords = Array.from(
    { length: 32 },
    (_, index) => templateAnchor.bytes.readUInt32LE(index * 4),
  );
  requireCondition(
    sameJson(templateDwords, [...EXPECTED_TEMPLATE_DWORDS]),
    'binary-template-mismatch',
    JSON.stringify(templateDwords),
  );
  const defaultTemplate = {
    virtualAddress: 0x0080c380,
    virtualAddressHex: hex32(0x0080c380),
    fileOffset: templateAnchor.offset,
    fileOffsetHex: hex32(templateAnchor.offset),
    section: templateAnchor.mapping.section,
    bytes: 128,
    dwordCount: 32,
    dwords: templateDwords,
    dwordsHex: templateDwords.map((value) => hex32(value)),
    sha256: sha256(templateAnchor.bytes),
    sourceFunction: 'FUN_00612050',
    matched: true,
  };

  const stageDefaults = buildStageDefaults(
    decompByInputId['dec-00612050'],
  );
  const factoryRegistrations = EXPECTED_FACTORY_REGISTRATIONS.map(
    (expected) => decodeFactoryRegistration(binary, pe, expected),
  );
  requireCondition(
    factoryRegistrations.length === 18
      && new Set(factoryRegistrations.map((row) => row.name)).size === 18
      && new Set(factoryRegistrations.map((row) => row.globalVa)).size === 18
      && factoryRegistrations.every(
        (row) => row.registrationTargetVa === 0x005974a0,
      ),
    'factory-registration-mismatch',
    `decoded ${factoryRegistrations.length} registrations`,
  );

  return {
    pe: {
      peOffset: pe.peOffset,
      peOffsetHex: hex32(pe.peOffset),
      machine: pe.machine,
      machineHex: `0x${pe.machine.toString(16).padStart(4, '0')}`,
      sectionCount: pe.sectionCount,
      optionalMagic: pe.optionalMagic,
      optionalMagicHex: `0x${pe.optionalMagic.toString(16).padStart(4, '0')}`,
      imageBase: pe.imageBase,
      imageBaseHex: hex32(pe.imageBase),
      entryPointRva: pe.entryPointRva,
      entryPointRvaHex: hex32(pe.entryPointRva),
      entryPointVa: pe.entryPointVa,
      entryPointVaHex: hex32(pe.entryPointVa),
      sizeOfImage: pe.sizeOfImage,
      sizeOfImageHex: hex32(pe.sizeOfImage),
      sections: pe.sections.map((section) => ({
        name: section.name,
        virtualAddress: section.virtualAddress,
        virtualAddressHex: hex32(section.virtualAddress),
        virtualSize: section.virtualSize,
        virtualSizeHex: hex32(section.virtualSize),
        sizeOfRawData: section.sizeOfRawData,
        sizeOfRawDataHex: hex32(section.sizeOfRawData),
        pointerToRawData: section.pointerToRawData,
        pointerToRawDataHex: hex32(section.pointerToRawData),
      })),
      identityMatched: true,
    },
    functionSpans,
    directCalls: {
      fun00610620: {
        startVaHex: hex32(0x00610620),
        endVaHex: hex32(0x006107d0),
        callCount: submitCalls.length,
        targetCount: Object.keys(submitCallSummary).length,
        summary: submitCallSummary,
        sites: submitCalls,
        forbiddenTargetsPresent: submitForbiddenTargetsPresent,
        expectedCallGraphMatched: true,
      },
      fun0060f4c0: {
        startVaHex: hex32(0x0060f4c0),
        endVaHex: hex32(0x0060f810),
        callCount: stageSubmitCalls.length,
        targetCount: Object.keys(stageSubmitCallSummary).length,
        summary: stageSubmitCallSummary,
        sites: stageSubmitCalls,
        expectedCallGraphMatched: true,
      },
      targetEntryAnchors: directCallTargetAnchors,
    },
    stateCacheTables,
    selectorAt1b4: 0,
    filterTable,
    filterVsCullBoundary,
    defaultTemplate,
    stageDefaults,
    factoryRegistrations: {
      registrationFunctionVa: 0x005974a0,
      registrationFunctionVaHex: hex32(0x005974a0),
      count: factoryRegistrations.length,
      allTargetsMatched: true,
      rows: factoryRegistrations,
    },
    pipelineDisposition: {
      fixedFunctionRawStateSubmissionClosed: true,
      factoryRegistrationClosed: true,
      runtimeD3D8EnumMappingGrade: 'B',
      dynamicOriginalRuntimeEquivalenceClaimed: false,
    },
  };
}

const EXPECTED_GRS_PACKAGES = Object.freeze([
  Object.freeze({
    key: 'nif',
    pinId: 'water-grs',
    root: '/zone/water',
    entryCount: 27,
    dataLength: 7198188,
    directoryOffset: 77,
    dataOffset: 1080,
    rootHashHex: '1c437b8556d1363c0b075447b7cd7d86',
  }),
  Object.freeze({
    key: 'png',
    pinId: 'water-png-grs',
    root: '/textures/zone/water',
    entryCount: 38,
    dataLength: 265284,
    directoryOffset: 86,
    dataOffset: 1610,
    rootHashHex: 'd610199a11a7ec7b99d276f4ee54b5c3',
  }),
  Object.freeze({
    key: 'dds',
    pinId: 'water-dds-grs',
    root: '/textures/zone/water',
    entryCount: 38,
    dataLength: 819536,
    directoryOffset: 86,
    dataOffset: 1610,
    rootHashHex: '6e78ad9b4a9485ebfd33c99ca7c77797',
  }),
]);

const EXPECTED_OMITTED_DETAIL_ONLY_PNGS = Object.freeze([
  'w102_02.png',
  'w103_02.png',
  'w201_02.png',
  'w301_02.png',
  'w302_02.png',
]);

const EXPECTED_PARTICLE_TUPLES = Object.freeze([
  Object.freeze({
    nifId: 'w102',
    shapeIndex: 274,
    controllerIndex: 275,
    growFadeIndex: 276,
    dataIndex: 281,
    controllerPayloadBytes: 224154,
    controllerTailHex: '14010000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w102',
    shapeIndex: 286,
    controllerIndex: 287,
    growFadeIndex: 288,
    dataIndex: 289,
    controllerPayloadBytes: 400154,
    controllerTailHex: '20010000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w102',
    shapeIndex: 294,
    controllerIndex: 295,
    growFadeIndex: 296,
    dataIndex: 297,
    controllerPayloadBytes: 320154,
    controllerTailHex: '28010000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w103',
    shapeIndex: 301,
    controllerIndex: 302,
    growFadeIndex: 303,
    dataIndex: 308,
    controllerPayloadBytes: 400154,
    controllerTailHex: '2f010000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w103',
    shapeIndex: 313,
    controllerIndex: 314,
    growFadeIndex: 315,
    dataIndex: 316,
    controllerPayloadBytes: 240114,
    controllerTailHex: '3b010000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w201',
    shapeIndex: 162,
    controllerIndex: 163,
    growFadeIndex: 164,
    dataIndex: 169,
    controllerPayloadBytes: 200154,
    controllerTailHex: 'a4000000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w301',
    shapeIndex: 113,
    controllerIndex: 114,
    growFadeIndex: 115,
    dataIndex: 120,
    controllerPayloadBytes: 160154,
    controllerTailHex: '73000000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w301',
    shapeIndex: 125,
    controllerIndex: 126,
    growFadeIndex: 127,
    dataIndex: 128,
    controllerPayloadBytes: 140154,
    controllerTailHex: '7f000000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w302',
    shapeIndex: 93,
    controllerIndex: 94,
    growFadeIndex: 95,
    dataIndex: 100,
    controllerPayloadBytes: 120114,
    controllerTailHex: '5f000000ffffffff01',
  }),
  Object.freeze({
    nifId: 'w302',
    shapeIndex: 105,
    controllerIndex: 106,
    growFadeIndex: 107,
    dataIndex: 108,
    controllerPayloadBytes: 120114,
    controllerTailHex: '6b000000ffffffff01',
  }),
]);

function countBy(rows, selector) {
  const counts = {};
  for (const row of rows) {
    const key = String(selector(row));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => (
      left < right ? -1 : left > right ? 1 : 0
    )),
  );
}

function uniqueSorted(values) {
  return [...new Set(values)].sort((left, right) => (
    left < right ? -1 : left > right ? 1 : 0
  ));
}

function payloadForBlock(buffer, block) {
  const typeLength = buffer.readUInt32LE(block.offset);
  const payloadOffset = block.offset + 4 + typeLength;
  requireCondition(
    typeLength > 0
      && payloadOffset > block.offset
      && payloadOffset <= block.endOffset,
    'nif-contract-mismatch',
    `block #${block.index} invalid payload offset`,
  );
  return {
    typeLength,
    payloadOffset,
    payload: buffer.subarray(payloadOffset, block.endOffset),
  };
}

export function buildGrsPackageContracts(pinned) {
  const keyStream = createKeyStream();
  const decodedByPackage = {};
  const packages = EXPECTED_GRS_PACKAGES.map((expected) => {
    const entry = pinned.byId[expected.pinId];
    requireCondition(
      entry !== undefined,
      'input-missing',
      `missing GRS pin ${expected.pinId}`,
    );
    const index = readGrsIndex(entry.buffer);
    requireCondition(
      index.version === 0
        && index.root === expected.root
        && index.entries.length === expected.entryCount
        && index.dataLength === expected.dataLength
        && index.directoryOffset === expected.directoryOffset
        && index.dataOffset === expected.dataOffset
        && index.rootHash.toString('hex') === expected.rootHashHex,
      'grs-contract-mismatch',
      JSON.stringify({
        package: expected.pinId,
        root: index.root,
        entryCount: index.entries.length,
        dataLength: index.dataLength,
        directoryOffset: index.directoryOffset,
        dataOffset: index.dataOffset,
        rootHashHex: index.rootHash.toString('hex'),
      }),
    );
    const decodedEntries = [];
    const decodedByName = new Map();
    for (let entryIndex = 0; entryIndex < index.entries.length; entryIndex += 1) {
      const item = index.entries[entryIndex];
      const decoded = decodeGrsResource(
        entry.buffer,
        entryIndex,
        item,
        keyStream,
      );
      const actualMd5 = md5(decoded);
      const expectedMd5 = item.hash.toString('hex');
      requireCondition(
        decoded.length === item.size && actualMd5 === expectedMd5,
        'grs-md5-mismatch',
        JSON.stringify({
          package: expected.pinId,
          index: entryIndex,
          name: item.name,
          expectedMd5,
          actualMd5,
          expectedBytes: item.size,
          actualBytes: decoded.length,
        }),
      );
      decodedByName.set(item.name.toLowerCase(), decoded);
      decodedEntries.push({
        index: entryIndex,
        name: item.name,
        bytes: item.size,
        storedSize: item.storedSize,
        offset: item.offset,
        timestamp: item.timestamp,
        md5: actualMd5,
        expectedMd5,
        md5Matched: true,
      });
    }
    decodedByPackage[expected.key] = {
      byName: decodedByName,
      index,
    };
    return {
      key: expected.key,
      pinId: expected.pinId,
      format: 'GAYAX GAME RESOURCE STORAGE v0.1',
      version: index.version,
      root: index.root,
      rootHashHex: index.rootHash.toString('hex'),
      entryCount: index.entries.length,
      dataLength: index.dataLength,
      dataOffset: index.dataOffset,
      directoryOffset: index.directoryOffset,
      decodedBytes: decodedEntries.reduce((sum, row) => sum + row.bytes, 0),
      decodedMd5MatchedCount: decodedEntries.length,
      decodedMd5MismatchCount: 0,
      decoding: 'double-xor-resource-decode',
      entries: decodedEntries,
    };
  });

  const nifNames = uniqueSorted(
    packages.find((row) => row.key === 'nif').entries
      .map((row) => row.name.replace(/^\//u, '').toLowerCase()),
  );
  const pngNames = uniqueSorted(
    packages.find((row) => row.key === 'png').entries
      .map((row) => row.name.replace(/^\//u, '').toLowerCase()),
  );
  const ddsNames = uniqueSorted(
    packages.find((row) => row.key === 'dds').entries
      .map((row) => row.name.replace(/^\//u, '').toLowerCase()),
  );
  requireCondition(
    sameJson(nifNames, WATER_NIF_IDS.map((id) => `${id}.nif`).sort())
      && sameJson(pngNames, WATER_TEXTURE_NAMES.map((name) => name.toLowerCase()).sort())
      && sameJson(
        ddsNames,
        WATER_TEXTURE_NAMES
          .map((name) => `${name.slice(0, -4)}.dds`)
          .sort(),
      ),
    'grs-entry-set-mismatch',
    JSON.stringify({ nifNames, pngNames, ddsNames }),
  );

  return {
    packages,
    totals: {
      packageCount: packages.length,
      entryCount: packages.reduce((sum, row) => sum + row.entryCount, 0),
      decodedBytes: packages.reduce((sum, row) => sum + row.decodedBytes, 0),
      md5MatchedCount: packages.reduce(
        (sum, row) => sum + row.decodedMd5MatchedCount,
        0,
      ),
      md5MismatchCount: 0,
    },
    nameMatching: {
      caseInsensitive: true,
      nifNames,
      pngNames,
      ddsNames,
    },
    decodedByPackage,
  };
}

function readAccessorAsset(accessor, label) {
  requireCondition(
    accessor
      && typeof accessor.filePath === 'string'
      && Number.isInteger(accessor.bytes),
    'water-asset-accessor-missing',
    label,
  );
  const buffer = fs.readFileSync(accessor.filePath);
  requireCondition(
    buffer.length === accessor.bytes
      && sha256(buffer) === accessor.sha256,
    'water-asset-accessor-identity-mismatch',
    JSON.stringify({
      label,
      expectedBytes: accessor.bytes,
      actualBytes: buffer.length,
      expectedSha256: accessor.sha256,
      actualSha256: sha256(buffer),
    }),
  );
  return buffer;
}

export function loadWaterAssetTargets({
  pinned,
  grsContracts,
}) {
  const metadata = JSON.parse(
    pinned.byId['water-assets-json'].text,
  );
  requireCondition(
    sameJson(getWaterAssetManifest(), metadata),
    'water-metadata-accessor-mismatch',
    'getWaterAssetManifest() no longer matches pinned water metadata',
  );
  requireCondition(
    metadata.schema === 2
      && metadata.status === 'ready'
      && metadata.nifs?.length === 27
      && metadata.scenes?.length === 27
      && metadata.textures?.length === 38
      && metadata.packages?.length === 3,
    'water-metadata-shape-mismatch',
    JSON.stringify({
      schema: metadata.schema,
      status: metadata.status,
      nifs: metadata.nifs?.length,
      scenes: metadata.scenes?.length,
      textures: metadata.textures?.length,
      packages: metadata.packages?.length,
    }),
  );
  const metadataNifById = new Map(
    metadata.nifs.map((entry) => [String(entry.id).toLowerCase(), entry]),
  );
  const metadataTextureByFileName = new Map(
    metadata.textures.map((entry) => [entry.fileName, entry]),
  );
  const targets = [];
  for (const id of WATER_NIF_IDS) {
    const metadataEntry = metadataNifById.get(id);
    requireCondition(
      metadataEntry !== undefined,
      'water-metadata-shape-mismatch',
      `missing NIF metadata ${id}`,
    );
    const decodedBuffer = grsContracts.decodedByPackage.nif.byName.get(
      `/${id}.nif`,
    );
    requireCondition(
      decodedBuffer !== undefined,
      'grs-entry-set-mismatch',
      `missing decoded NIF ${id}`,
    );
    const nifAccessor = getWaterNif(id);
    const importedBuffer = readAccessorAsset(nifAccessor, `NIF ${id}`);
    requireCondition(
      importedBuffer.equals(decodedBuffer)
        && sha256(importedBuffer) === metadataEntry.sha256,
      'water-nif-accessor-mismatch',
      JSON.stringify({
        id,
        metadataSha256: metadataEntry.sha256,
        decodedSha256: sha256(decodedBuffer),
        importedSha256: sha256(importedBuffer),
      }),
    );
    const sceneAccessor = getWaterScene(id);
    const sceneBuffer = readAccessorAsset(sceneAccessor, `scene ${id}`);
    const scene = JSON.parse(sceneBuffer.toString('utf8'));
    requireCondition(
      sha256(sceneBuffer) === metadataEntry.sceneSha256
        && sceneBytesMatchSummary(sceneBuffer, metadataEntry.sceneBytes)
        && scene.id === id
        && scene.fileName === `${id}.nif`
        && scene.category === 'water-scene'
        && scene.source?.sha256 === metadataEntry.sha256
        && Number(scene.source?.bufferBytes) === importedBuffer.length,
      'water-scene-accessor-mismatch',
      JSON.stringify({
        id,
        metadataSceneSha256: metadataEntry.sceneSha256,
        actualSceneSha256: sha256(sceneBuffer),
        metadataSceneBytes: metadataEntry.sceneBytes,
        actualSceneBytes: sceneBuffer.length,
        sourceSha256: scene.source?.sha256,
      }),
    );
    const nif = parseNif(decodedBuffer, {
      extraBlockTypes: WATER_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: WATER_PARSED_EXTRA_BLOCK_TYPES,
    });
    requireCondition(
      nif.blockCount === scene.summary?.blockCount
        && nif.shapes.length === scene.summary?.shapeCount,
      'water-scene-nif-mismatch',
      JSON.stringify({
        id,
        nifBlocks: nif.blockCount,
        sceneBlocks: scene.summary?.blockCount,
        nifShapes: nif.shapes.length,
        sceneShapes: scene.summary?.shapeCount,
      }),
    );
    targets.push({
      id,
      metadataEntry,
      nifBuffer: decodedBuffer,
      nifSha256: metadataEntry.sha256,
      nif,
      sceneBuffer,
      scene,
      sceneSha256: metadataEntry.sceneSha256,
    });
  }
  const textureRows = [];
  for (const fileName of WATER_TEXTURE_NAMES) {
    const metadataEntry = metadataTextureByFileName.get(fileName);
    requireCondition(
      metadataEntry !== undefined,
      'water-metadata-shape-mismatch',
      `missing texture metadata ${fileName}`,
    );
    const textureAccessor = getWaterTexture(fileName);
    const textureBuffer = readAccessorAsset(
      textureAccessor,
      `texture ${fileName}`,
    );
    const sourcePngAccessor = getWaterSourcePng(fileName);
    const sourcePngBuffer = readAccessorAsset(
      sourcePngAccessor,
      `source PNG ${fileName}`,
    );
    const ddsName = `${fileName.slice(0, -4)}.dds`;
    const sourceDdsAccessor = getWaterSourceDds(ddsName);
    const sourceDdsBuffer = readAccessorAsset(
      sourceDdsAccessor,
      `source DDS ${ddsName}`,
    );
    const decodedPng = grsContracts.decodedByPackage.png.byName.get(
      `/${fileName}`,
    );
    const decodedDds = grsContracts.decodedByPackage.dds.byName.get(
      `/${ddsName}`,
    );
    requireCondition(
      decodedPng?.equals(sourcePngBuffer)
        && decodedDds?.equals(sourceDdsBuffer)
        && textureBuffer.equals(sourcePngBuffer)
        && sha256(textureBuffer) === metadataEntry.sha256
        && Number(metadataEntry.bytes) === textureBuffer.length,
      'water-texture-accessor-mismatch',
      JSON.stringify({
        fileName,
        metadataSha256: metadataEntry.sha256,
        textureSha256: sha256(textureBuffer),
        sourcePngSha256: sha256(sourcePngBuffer),
        sourceDdsSha256: sha256(sourceDdsBuffer),
      }),
    );
    textureRows.push({
      fileName,
      ddsName,
      bytes: textureBuffer.length,
      sha256: sha256(textureBuffer),
      ddsBytes: sourceDdsBuffer.length,
      ddsSha256: sha256(sourceDdsBuffer),
      runtimeAccessorMatched: true,
      sourcePngAccessorMatched: true,
      sourceDdsAccessorMatched: true,
    });
  }
  return {
    metadata,
    targets,
    byId: Object.fromEntries(targets.map((target) => [target.id, target])),
    textures: textureRows,
  };
}

function sceneBytesMatchSummary(buffer, expectedBytes) {
  return buffer.length === Number(expectedBytes);
}

function propertyBlocksForShape(nif, shape) {
  return shape.propertyRefs
    .filter((reference) => Number.isInteger(reference) && reference >= 0)
    .map((reference) => nif.blocks[reference]);
}

function firstShapeProperty(nif, shape, type) {
  return propertyBlocksForShape(nif, shape).find((block) => block.type === type)
    ?? null;
}

function buildMorphContract(targets) {
  const target = targets.byId.w201;
  const shape = target.nif.blocks[39];
  const controller = target.nif.blocks[40];
  const data = target.nif.blocks[43];
  requireCondition(
    shape?.type === 'NiTriShape'
      && shape.controllerRef === 40
      && controller?.type === 'NiGeomMorpherController'
      && controller.nextControllerRef === 41
      && controller.flags === 24
      && controller.frequency === 1
      && controller.phase === 0
      && controller.startTime === 0
      && controller.endTime === 1.6666667461395264
      && controller.targetRef === 39
      && controller.dataRef === 43
      && data?.type === 'NiMorphData'
      && data.morphCount === 6
      && data.vertexCount === 30
      && data.relativeTargets === false
      && data.totalKeyCount === 36
      && data.morphs.length === 6,
    'morph-contract-mismatch',
    JSON.stringify({
      shapeControllerRef: shape?.controllerRef,
      controller,
      data: data && {
        morphCount: data.morphCount,
        vertexCount: data.vertexCount,
        relativeTargets: data.relativeTargets,
        totalKeyCount: data.totalKeyCount,
      },
    }),
  );
  const expectedTimes = [
    0,
    0.3333333432674408,
    0.6666666865348816,
    1,
    1.3333333730697632,
    1.6666667461395264,
  ];
  const allOneHot = data.morphs.every((morph, morphIndex) => (
    morph.keyCount === 6
      && morph.interpolation === 3
      && morph.vertexCount === 30
      && sameJson(
        morph.keys.map((key) => key.time),
        expectedTimes,
      )
      && sameJson(
        morph.keys.map((key) => key.value),
        expectedTimes.map((_, keyIndex) => (keyIndex === morphIndex ? 1 : 0)),
      )
  ));
  const tbcAllZero = data.morphs.every((morph) => (
    morph.keys.every((key) => (
      sameJson(key.tensionBiasContinuity, [0, 0, 0])
    ))
  ));
  requireCondition(
    allOneHot && tbcAllZero,
    'morph-contract-mismatch',
    JSON.stringify({ allOneHot, tbcAllZero }),
  );
  return {
    nifId: 'w201',
    shapeBlockIndex: 39,
    shapeName: shape.name,
    controllerBlockIndex: 40,
    dataBlockIndex: 43,
    nextControllerRef: controller.nextControllerRef,
    flags: controller.flags,
    frequency: controller.frequency,
    phase: controller.phase,
    startTime: controller.startTime,
    endTime: controller.endTime,
    targetBlockIndex: controller.targetRef,
    morphDataBlockIndex: controller.dataRef,
    morphCount: data.morphCount,
    vertexCount: data.vertexCount,
    relativeTargets: data.relativeTargets,
    keyCountPerMorph: 6,
    totalKeyCount: data.totalKeyCount,
    interpolation: 3,
    keyTimes: expectedTimes,
    oneHotWeights: allOneHot,
    tbcAllZero,
    runtimeEvaluationClosed: false,
  };
}

function buildParticleContracts(targets) {
  const rows = EXPECTED_PARTICLE_TUPLES.map((expected) => {
    const target = targets.byId[expected.nifId];
    const shape = target.nif.blocks[expected.shapeIndex];
    const controller = target.nif.blocks[expected.controllerIndex];
    const growFade = target.nif.blocks[expected.growFadeIndex];
    const data = target.nif.blocks[expected.dataIndex];
    requireCondition(
      shape?.type === 'NiRotatingParticles'
        && shape.controllerRef === expected.controllerIndex
        && shape.dataRef === expected.dataIndex
        && controller?.type === 'NiParticleSystemController'
        && growFade?.type === 'NiParticleGrowFade'
        && data?.type === 'NiRotatingParticlesData'
        && data.particleSystem?.kind === 'rotating-particles',
      'particle-contract-mismatch',
      JSON.stringify({
        expected,
        shapeType: shape?.type,
        controllerType: controller?.type,
        growFadeType: growFade?.type,
        dataType: data?.type,
      }),
    );
    const controllerPayload = payloadForBlock(
      target.nifBuffer,
      controller,
    ).payload;
    const growFadePayload = payloadForBlock(
      target.nifBuffer,
      growFade,
    ).payload;
    requireCondition(
      controllerPayload.length === expected.controllerPayloadBytes
        && growFadePayload.length === 16
        && growFade.byteLength === 38,
      'particle-contract-mismatch',
      JSON.stringify({
        expected,
        controllerPayloadBytes: controllerPayload.length,
        growFadePayloadBytes: growFadePayload.length,
        growFadeBlockBytes: growFade.byteLength,
      }),
    );
    const header = {
      nextControllerRef: controllerPayload.readInt32LE(0),
      flags: controllerPayload.readUInt16LE(4),
      frequency: controllerPayload.readFloatLE(6),
      phase: controllerPayload.readFloatLE(10),
      startTime: controllerPayload.readFloatLE(14),
      endTime: controllerPayload.readFloatLE(18),
      targetRef: controllerPayload.readInt32LE(22),
    };
    const tail = controllerPayload.subarray(-9);
    const tailHex = tail.toString('hex');
    const tailFields = {
      growFadeRef: tail.readUInt32LE(0),
      sentinel: tail.readInt32LE(4),
      terminalFlag: tail.readUInt8(8),
    };
    const growFadeFields = {
      nextControllerRef: growFadePayload.readInt32LE(0),
      targetRef: growFadePayload.readInt32LE(4),
      grow: growFadePayload.readFloatLE(8),
      fade: growFadePayload.readFloatLE(12),
    };
    requireCondition(
      sameJson(header, {
        nextControllerRef: -1,
        flags: 8,
        frequency: 1,
        phase: 0,
        startTime: 0,
        endTime: 16.666667938232422,
        targetRef: expected.shapeIndex,
      })
        && tailHex === expected.controllerTailHex
        && sameJson(tailFields, {
          growFadeRef: expected.growFadeIndex,
          sentinel: -1,
          terminalFlag: 1,
        })
        && sameJson(growFadeFields, {
          nextControllerRef: -1,
          targetRef: expected.controllerIndex,
          grow: 1,
          fade: 0.3333333432674408,
        }),
      'particle-contract-mismatch',
      JSON.stringify({
        expected,
        header,
        tailHex,
        tailFields,
        growFadeFields,
      }),
    );
    const particleSystem = data.particleSystem;
    requireCondition(
      particleSystem.particleRadius === 500
        && particleSystem.sizes.length === data.vertexCount
        && particleSystem.rotations.length === data.vertexCount * 4
        && particleSystem.activeParticleCount > 0
        && particleSystem.activeParticleCount <= data.vertexCount,
      'particle-contract-mismatch',
      JSON.stringify({
        expected,
        vertexCount: data.vertexCount,
        particleSystem: {
          particleRadius: particleSystem.particleRadius,
          activeParticleCount: particleSystem.activeParticleCount,
          sizeCount: particleSystem.sizes.length,
          rotationFloatCount: particleSystem.rotations.length,
        },
      }),
    );
    return {
      nifId: expected.nifId,
      shapeBlockIndex: expected.shapeIndex,
      shapeName: shape.name,
      controllerBlockIndex: expected.controllerIndex,
      growFadeBlockIndex: expected.growFadeIndex,
      dataBlockIndex: expected.dataIndex,
      controllerBlockBytes: controller.byteLength,
      controllerTypePrefixBytes: 30,
      controllerPayloadBytes: controllerPayload.length,
      controllerHeader: header,
      controllerTailHex: tailHex,
      controllerTail: tailFields,
      growFadeBlockBytes: growFade.byteLength,
      growFadePayloadBytes: growFadePayload.length,
      growFade: growFadeFields,
      particleData: {
        vertexCount: data.vertexCount,
        triangleCount: data.triangleCount,
        particleRadius: particleSystem.particleRadius,
        activeParticleCount: particleSystem.activeParticleCount,
        hasParticleSizes: particleSystem.hasParticleSizes,
        sizeCount: particleSystem.sizes.length,
        hasParticleRotations: particleSystem.hasParticleRotations,
        rotationFloatCount: particleSystem.rotations.length,
      },
      runtimeEmissionLifetimeMotionClosed: false,
    };
  });
  return rows;
}

export function buildNativeNifCensus({
  targets,
}) {
  const rows = targets.targets.map((target) => {
    const { id, nif, scene } = target;
    const blocks = nif.blocks;
    const unresolved = blocks.filter((block) => !block.parsed);
    const sceneShapeByBlock = new Map(
      scene.shapes.map((shape) => [shape.blockIndex, shape]),
    );
    const shapeRows = [];
    for (const shape of nif.shapes) {
      const sceneShape = sceneShapeByBlock.get(shape.index);
      requireCondition(
        sceneShape !== undefined,
        'water-scene-nif-mismatch',
        `scene is missing shape block #${shape.index} in ${id}`,
      );
      const alpha = blocks[sceneShape.alpha?.blockIndex];
      const zBuffer = blocks[sceneShape.zBuffer?.blockIndex];
      const vertexColor = blocks[sceneShape.vertexColor?.blockIndex];
      const texturing = blocks[sceneShape.texturing?.blockIndex];
      const material = blocks[sceneShape.material?.blockIndex];
      const geometry = blocks[shape.dataRef];
      const particle = shape.type === 'NiRotatingParticles';
      const slots = texturing?.slots ?? [];
      shapeRows.push({
        blockIndex: shape.index,
        type: shape.type,
        particle,
        vertexCount: geometry?.vertexCount ?? 0,
        triangleCount: particle ? 0 : geometry?.triangleCount ?? 0,
        geometryType: geometry?.type ?? null,
        alphaFlags: alpha?.flags ?? null,
        zBufferFlags: zBuffer?.flags ?? null,
        zBufferFunction: zBuffer?.function ?? null,
        vertexMode: vertexColor?.vertexMode ?? null,
        lightingMode: vertexColor?.lightingMode ?? null,
        vertexColorFlags: vertexColor?.flags ?? null,
        texturingApplyMode: texturing?.applyMode ?? null,
        texturingFlags: texturing?.flags ?? null,
        baseSlotUvSet: slots.find((slot) => slot.slot === 'base')?.uvSet ?? null,
        detailSlotPresent: slots.some((slot) => slot.slot === 'detail'),
        detailSlotUvSet: slots.find((slot) => slot.slot === 'detail')?.uvSet
          ?? null,
        materialName: material?.name ?? null,
        uvControllerBlockIndices: [
          ...(sceneShape.uvControllerBlockIndices ?? []),
        ],
      });
    }
    const keyframeTargetTypes = countBy(
      blocks.filter((block) => block.type === 'NiKeyframeController'),
      (block) => blocks[block.targetRef]?.type ?? 'out-of-range',
    );
    const keyframes = scene.keyframeData.map((keyframe) => {
      const block = blocks[keyframe.blockIndex];
      requireCondition(
        block?.type === 'NiKeyframeData'
          && keyframe.consumedBytes === keyframe.byteLength
          && keyframe.remainingBytes === 0,
        'keyframe-contract-mismatch',
        JSON.stringify({ nifId: id, keyframe }),
      );
      const payload = payloadForBlock(target.nifBuffer, block).payload;
      const allZero = payload.every((byte) => byte === 0);
      const nonEmptyKeyCount = keyframe.rotationKeyCount
        + keyframe.translationKeyCount
        + keyframe.scaleKeyCount;
      const maxUniqueStateCount = Math.max(
        keyframe.rotationUniqueStateCount,
        keyframe.translationUniqueStateCount,
        keyframe.scaleUniqueStateCount,
      );
      const classifiableStatic = allZero
        ? nonEmptyKeyCount === 0
        : nonEmptyKeyCount > 0
          && maxUniqueStateCount === 1
          && keyframe.animated === false;
      requireCondition(
        classifiableStatic && keyframe.animated === false,
        'keyframe-contract-mismatch',
        JSON.stringify({
          nifId: id,
          blockIndex: keyframe.blockIndex,
          payloadBytes: payload.length,
          allZero,
          nonEmptyKeyCount,
          maxUniqueStateCount,
        }),
      );
      return {
        blockIndex: keyframe.blockIndex,
        payloadBytes: payload.length,
        classification: allZero ? 'exact-zero' : 'repeated-constant-transform',
        rotationKeyCount: keyframe.rotationKeyCount,
        translationKeyCount: keyframe.translationKeyCount,
        scaleKeyCount: keyframe.scaleKeyCount,
        rotationUniqueStateCount: keyframe.rotationUniqueStateCount,
        translationUniqueStateCount: keyframe.translationUniqueStateCount,
        scaleUniqueStateCount: keyframe.scaleUniqueStateCount,
        animated: false,
      };
    });
    return {
      id,
      blocks: blocks.length,
      parsedBlocks: blocks.length - unresolved.length,
      unresolvedBlocks: unresolved.length,
      unresolvedTypes: countBy(unresolved, (block) => block.type),
      shapes: shapeRows,
      keyframes,
      keyframeTargetTypes,
    };
  });

  const allBlocks = targets.targets.flatMap((target) => target.nif.blocks);
  const unresolvedBlocks = allBlocks.filter((block) => !block.parsed);
  const allShapeRows = rows.flatMap((row) => (
    row.shapes.map((shape) => ({ ...shape, nifId: row.id }))
  ));
  const meshShapes = allShapeRows.filter((row) => !row.particle);
  const particleShapes = allShapeRows.filter((row) => row.particle);
  const meshVertices = meshShapes.reduce(
    (sum, row) => sum + row.vertexCount,
    0,
  );
  const particleVertices = particleShapes.reduce(
    (sum, row) => sum + row.vertexCount,
    0,
  );
  const alphaBlocks = allBlocks.filter(
    (block) => block.type === 'NiAlphaProperty',
  );
  const zBlocks = allBlocks.filter(
    (block) => block.type === 'NiZBufferProperty',
  );
  const vertexColorBlocks = allBlocks.filter(
    (block) => block.type === 'NiVertexColorProperty',
  );
  const texturingBlocks = allBlocks.filter(
    (block) => block.type === 'NiTexturingProperty',
  );
  const sourceTextures = allBlocks.filter(
    (block) => block.type === 'NiSourceTexture',
  );
  const materialBlocks = allBlocks.filter(
    (block) => block.type === 'NiMaterialProperty',
  );
  const uvControllers = allBlocks.filter(
    (block) => block.type === 'NiUVController',
  );
  const opaqueShapes = meshShapes.filter((row) => row.alphaFlags === null);
  const keyframes = rows.flatMap((row) => (
    row.keyframes.map((keyframe) => ({ ...keyframe, nifId: row.id }))
  ));
  const keyframeControllers = targets.targets.flatMap((target) => (
    target.nif.blocks.filter((block) => block.type === 'NiKeyframeController')
  ));
  const keyframeTargetTypes = {};
  for (const row of rows) {
    for (const [type, count] of Object.entries(row.keyframeTargetTypes)) {
      keyframeTargetTypes[type] = (keyframeTargetTypes[type] ?? 0) + count;
    }
  }
  const morphContract = buildMorphContract(targets);
  const particleContracts = buildParticleContracts(targets);

  return {
    aggregate: {
      nifCount: targets.targets.length,
      blockCount: allBlocks.length,
      parsedBlockCount: allBlocks.length - unresolvedBlocks.length,
      unresolvedBlockCount: unresolvedBlocks.length,
      unresolvedBlockTypes: countBy(
        unresolvedBlocks,
        (block) => block.type,
      ),
      shapeCount: allShapeRows.length,
      meshShapeCount: meshShapes.length,
      particleShapeCount: particleShapes.length,
      vertexCount: meshVertices + particleVertices,
      meshVertexCount: meshVertices,
      particleVertexCount: particleVertices,
      triangleCount: meshShapes.reduce(
        (sum, row) => sum + row.triangleCount,
        0,
      ),
      geometryBlockTypes: countBy(
        allBlocks.filter((block) => (
          block.type === 'NiTriShapeData'
            || block.type === 'NiTriStripsData'
            || block.type === 'NiRotatingParticlesData'
        )),
        (block) => block.type,
      ),
    },
    materialAndStateCensus: {
      alphaPropertyBlocks: alphaBlocks.length,
      alphaPropertyFlags: countBy(alphaBlocks, (block) => block.flags),
      alphaShapes: meshShapes.filter((row) => row.alphaFlags !== null).length,
      opaqueShapes: opaqueShapes.length,
      opaqueShapeIds: opaqueShapes.map((row) => `${row.nifId}#${row.blockIndex}`),
      opaqueMaterialNames: uniqueSorted(
        opaqueShapes.map((row) => row.materialName),
      ),
      zBufferBlocks: zBlocks.length,
      zBufferBlockFlags: countBy(zBlocks, (block) => block.flags),
      zBufferBlockFunctions: countBy(zBlocks, (block) => block.function),
      zBufferShapeCount: allShapeRows.filter(
        (row) => row.zBufferFlags !== null,
      ).length,
      zBufferShapeFlags: countBy(
        allShapeRows.filter((row) => row.zBufferFlags !== null),
        (row) => row.zBufferFlags,
      ),
      zBufferShapeFunctions: countBy(
        allShapeRows.filter((row) => row.zBufferFunction !== null),
        (row) => row.zBufferFunction,
      ),
      vertexColorBlocks: vertexColorBlocks.length,
      vertexColorBlockFlags: countBy(vertexColorBlocks, (block) => block.flags),
      vertexColorBlockModes: countBy(
        vertexColorBlocks,
        (block) => block.vertexMode,
      ),
      vertexColorBlockLightingModes: countBy(
        vertexColorBlocks,
        (block) => block.lightingMode,
      ),
      vertexColorShapeCount: allShapeRows.filter(
        (row) => row.vertexMode !== null,
      ).length,
      vertexColorShapeModes: countBy(
        allShapeRows.filter((row) => row.vertexMode !== null),
        (row) => row.vertexMode,
      ),
      texturingBlocks: texturingBlocks.length,
      texturingBlockFlags: countBy(texturingBlocks, (block) => block.flags),
      texturingBlockApplyModes: countBy(
        texturingBlocks,
        (block) => block.applyMode,
      ),
      uvModifierCount: 0,
      shadeBlocks: 0,
      stencilBlocks: 0,
      materialBlocks: materialBlocks.length,
      materialNameCounts: countBy(materialBlocks, (block) => block.name),
      materialNameCount: new Set(
        materialBlocks.map((block) => block.name),
      ).size,
    },
    texturePipeline: {
      sourceTextureBlocks: sourceTextures.length,
      formatPreferences: countBy(
        sourceTextures,
        (block) => JSON.stringify(block.formatPrefs),
      ),
      allStatic: sourceTextures.every((block) => block.isStatic === true),
      allExternal: sourceTextures.every((block) => block.useExternal === true),
      baseSlotCount: allShapeRows.filter(
        (row) => row.baseSlotUvSet !== null,
      ).length,
      detailSlotCount: allShapeRows.filter((row) => row.detailSlotPresent).length,
      baseUvSets: countBy(
        allShapeRows.filter((row) => row.baseSlotUvSet !== null),
        (row) => row.baseSlotUvSet,
      ),
      detailUvSets: countBy(
        allShapeRows.filter((row) => row.detailSlotPresent),
        (row) => row.detailSlotUvSet,
      ),
      detailShapeNifCount: new Set(
        allShapeRows
          .filter((row) => row.detailSlotPresent)
          .map((row) => row.nifId),
      ).size,
    },
    controllerCensus: {
      uvControllerCount: uvControllers.length,
      uvControllerFlagsAndSets: countBy(
        uvControllers,
        (block) => `flags=${block.flags};uvFlags=${block.uvFlags}`,
      ),
      uvControllerUvFlags: countBy(uvControllers, (block) => block.uvFlags),
      uvControllerNifCount: new Set(
        rows.flatMap((row) => (
          row.shapes
            .filter((shape) => shape.uvControllerBlockIndices.length > 0)
            .map(() => row.id)
        )),
      ).size,
      uvControllerShapeCount: allShapeRows.filter(
        (row) => row.uvControllerBlockIndices.length > 0,
      ).length,
      keyframe: {
        controllerCount: keyframeControllers.length,
        dataBlockCount: keyframes.length,
        targetTypes: keyframeTargetTypes,
        staticCount: keyframes.length,
        animatedCount: 0,
        exactZeroCount: keyframes.filter(
          (row) => row.classification === 'exact-zero',
        ).length,
        repeatedConstantCount: keyframes.filter(
          (row) => row.classification === 'repeated-constant-transform',
        ).length,
        payloadByteLengths: countBy(keyframes, (row) => row.payloadBytes),
        correction:
          '52/52 static keyframe blocks: 10 exact-zero plus 42 repeated constant transforms; not all zero',
      },
      morph: morphContract,
      particles: {
        controllerCount: particleContracts.length,
        growFadeCount: particleContracts.length,
        particleDataCount: particleContracts.length,
        nifCount: new Set(particleContracts.map((row) => row.nifId)).size,
        shapeCount: particleContracts.length,
        vertexCount: particleContracts.reduce(
          (sum, row) => sum + row.particleData.vertexCount,
          0,
        ),
        rows: particleContracts,
      },
    },
    perNif: rows.map((row) => ({
      nifId: row.id,
      blocks: row.blocks,
      parsedBlocks: row.parsedBlocks,
      unresolvedBlocks: row.unresolvedBlocks,
      unresolvedTypes: row.unresolvedTypes,
      shapeCount: row.shapes.length,
      meshShapeCount: row.shapes.filter((shape) => !shape.particle).length,
      particleShapeCount: row.shapes.filter((shape) => shape.particle).length,
      vertexCount: row.shapes.reduce(
        (sum, shape) => sum + shape.vertexCount,
        0,
      ),
      triangleCount: row.shapes.reduce(
        (sum, shape) => sum + shape.triangleCount,
        0,
      ),
      keyframeBlockCount: row.keyframes.length,
      keyframeExactZeroCount: row.keyframes.filter(
        (keyframe) => keyframe.classification === 'exact-zero',
      ).length,
      keyframeRepeatedConstantCount: row.keyframes.filter(
        (keyframe) => keyframe.classification === 'repeated-constant-transform',
      ).length,
    })),
  };
}

const RUNTIME_RESIDUAL_CODES = Object.freeze([
  'uv-controller-runtime-deferred',
  'detail-and-dark-texture-stages-deferred',
  'original-lighting-fog-reflection-refraction-deferred',
  'transparent-sorting-deferred',
  'depth-function-enum-label-inferred',
  'transparent-depth-write-policy-deferred',
  'particle-evaluation-deferred',
  'morph-runtime-deferred',
]);

export function buildRuntimeRecomputation({
  targets,
  nativeCensus,
}) {
  const waterWorld = [...WORLDS.values()].find((world) => (
    world.waterPlacement?.modernZoneId === 599
  ));
  requireCondition(
    waterWorld?.waterPlacement?.bounds !== undefined,
    'runtime-zone-bounds-missing',
    'modern zone 599 bounds are required for deterministic recomputation',
  );
  const zoneBounds = waterWorld.waterPlacement.bounds;
  const textureWhitelist = new Set(WATER_TEXTURE_NAMES);
  const renderDataById = {};
  const rows = targets.targets.map((target) => {
    const renderData = buildWaterRuntimeRenderData({
      scene: target.scene,
      nifBuffer: target.nifBuffer,
      zoneBounds,
      textureWhitelist,
    });
    renderDataById[target.id] = renderData;
    const nativeNif = nativeCensus.perNif.find(
      (row) => row.nifId === target.id,
    );
    return {
      nifId: target.id,
      sceneSha256: target.sceneSha256,
      nifSha256: target.nifSha256,
      sourceShapeCount: renderData.stats.sourceShapeCount,
      renderedShapeCount: renderData.stats.renderedShapeCount,
      skippedShapeCount: renderData.stats.skippedShapeCount,
      vertexCount: renderData.stats.vertexCount,
      triangleCount: renderData.stats.triangleCount,
      materialInstanceCount: renderData.stats.materialInstanceCount,
      textureCount: renderData.stats.textureCount,
      opaqueShapeCount: renderData.stats.opaqueShapeCount,
      alphaBlendedShapeCount: renderData.stats.alphaBlendedShapeCount,
      depthWriteShapeCount: renderData.stats.depthWriteShapeCount,
      rawDepthWriteShapeCount: renderData.stats.rawDepthWriteShapeCount,
      tristripsShapeCount: renderData.stats.tristripsShapeCount,
      deferredParticleShapeCount:
        renderData.stats.deferredParticleShapeCount,
      textureFileNames: renderData.textures.map((texture) => texture.fileName),
      baseUvSetCounts: countBy(
        renderData.shapes,
        (shape) => shape.texture?.uvSet,
      ),
      residuals: [...renderData.residuals],
      skippedShapes: renderData.skippedShapes.map((shape) => ({
        shapeIndex: shape.shapeIndex,
        blockIndex: shape.blockIndex,
        geometryType: shape.geometryType,
        primitiveKind: shape.primitiveKind,
        reason: shape.reason,
        sourceVertexCount: shape.sourceVertexCount,
        sourceTriangleCount: shape.sourceTriangleCount,
        controllerBlockIndexCount: shape.controllerBlockIndexCount,
      })),
      native: nativeNif,
    };
  });
  const sum = (key) => rows.reduce(
    (total, row) => total + Number(row[key] ?? 0),
    0,
  );
  const usedTextureFileNames = uniqueSorted(
    rows.flatMap((row) => row.textureFileNames),
  );
  const omittedTextureFileNames = WATER_TEXTURE_NAMES.filter(
    (name) => !usedTextureFileNames.includes(name),
  );
  requireCondition(
    sameJson(omittedTextureFileNames, EXPECTED_OMITTED_DETAIL_ONLY_PNGS),
    'runtime-texture-coverage-mismatch',
    JSON.stringify({ usedTextureFileNames, omittedTextureFileNames }),
  );
  const shapes = targets.targets.flatMap((target) => (
    renderDataById[target.id].shapes.map((shape) => ({
      nifId: target.id,
      shape,
    }))
  ));
  const nativeShapes = targets.targets.flatMap((target) => (
    buildNativeShapeDiagnostics(target, renderDataById[target.id]).map(
      (shape) => ({ ...shape, nifId: target.id }),
    )
  ));
  const detailShapeCount = nativeShapes.filter((shape) => shape.detailSlotPresent)
    .length;
  const uvShapeCount = nativeShapes.filter(
    (shape) => shape.uvControllerBlockIndices.length > 0,
  ).length;
  const meshShapeCount = nativeShapes.filter((shape) => !shape.particle).length;
  const alphaShapeCount = shapes.filter(
    (row) => row.shape.materialState.kind !== 'opaque',
  ).length;
  const rawDepthWriteShapeCount = shapes.filter(
    (row) => row.shape.materialState.rawDepthWrite === true,
  ).length;
  const transparentRawDepthWriteShapeCount = shapes.filter((row) => (
    row.shape.materialState.kind !== 'opaque'
      && row.shape.materialState.rawDepthWrite === true
  )).length;
  const morphShapeCount = nativeCensus.controllerCensus.morph ? 1 : 0;
  const nifIdsForShapePredicate = (predicate) => uniqueSorted(
    nativeShapes.filter(predicate).map((shape) => shape.nifId),
  );
  const detailNifIds = nifIdsForShapePredicate(
    (shape) => shape.detailSlotPresent,
  );
  const uvNifIds = nifIdsForShapePredicate(
    (shape) => shape.uvControllerBlockIndices.length > 0,
  );
  const particleNifIds = nifIdsForShapePredicate((shape) => shape.particle);
  const transparentRawDepthNifIds = targets.targets
    .filter((target) => (
      renderDataById[target.id].shapes.some((shape) => (
        shape.materialState.kind !== 'opaque'
          && shape.materialState.rawDepthWrite === true
      ))
    ))
    .map((target) => target.id);
  const morphNifIds = nativeCensus.controllerCensus.morph
    ? [nativeCensus.controllerCensus.morph.nifId]
    : [];
  const residualRows = [
    {
      code: RUNTIME_RESIDUAL_CODES[0],
      nifCount: uvNifIds.length,
      nifIds: uvNifIds,
      shapeCount: uvShapeCount,
    },
    {
      code: RUNTIME_RESIDUAL_CODES[1],
      nifCount: detailNifIds.length,
      nifIds: detailNifIds,
      shapeCount: detailShapeCount,
    },
    {
      code: RUNTIME_RESIDUAL_CODES[2],
      nifCount: 27,
      nifIds: WATER_NIF_IDS,
      shapeCount: meshShapeCount,
    },
    {
      code: RUNTIME_RESIDUAL_CODES[3],
      nifCount: rows.filter(
        (row) => row.residuals.includes(RUNTIME_RESIDUAL_CODES[3]),
      ).length,
      nifIds: rows
        .filter((row) => row.residuals.includes(RUNTIME_RESIDUAL_CODES[3]))
        .map((row) => row.nifId),
      shapeCount: alphaShapeCount,
    },
    {
      code: RUNTIME_RESIDUAL_CODES[4],
      nifCount: 27,
      nifIds: WATER_NIF_IDS,
      shapeCount: meshShapeCount,
    },
    {
      code: RUNTIME_RESIDUAL_CODES[5],
      nifCount: transparentRawDepthNifIds.length,
      nifIds: transparentRawDepthNifIds,
      shapeCount: transparentRawDepthWriteShapeCount,
    },
    {
      code: RUNTIME_RESIDUAL_CODES[6],
      nifCount: particleNifIds.length,
      nifIds: particleNifIds,
      shapeCount: sum('deferredParticleShapeCount'),
    },
    {
      code: RUNTIME_RESIDUAL_CODES[7],
      nifCount: morphNifIds.length,
      nifIds: morphNifIds,
      shapeCount: morphShapeCount,
    },
  ];
  const diagnosticCodesFromRenderer = uniqueSorted(
    rows.flatMap((row) => row.residuals),
  );
  requireCondition(
    sameJson(
      diagnosticCodesFromRenderer,
      uniqueSorted(RUNTIME_RESIDUAL_CODES),
    ),
    'runtime-residual-code-mismatch',
    JSON.stringify({ diagnosticCodesFromRenderer, RUNTIME_RESIDUAL_CODES }),
  );
  const perNifResidualCounts = Object.fromEntries(
    RUNTIME_RESIDUAL_CODES.map((code) => [
      code,
      rows.filter((row) => row.residuals.includes(code)).length,
    ]),
  );
  return {
    rows,
    renderDataById,
    totals: {
      sceneCount: rows.length,
      sourceShapeCount: sum('sourceShapeCount'),
      renderedShapeCount: sum('renderedShapeCount'),
      skippedShapeCount: sum('skippedShapeCount'),
      vertexCount: sum('vertexCount'),
      triangleCount: sum('triangleCount'),
      materialInstanceCount: sum('materialInstanceCount'),
      textureCount: usedTextureFileNames.length,
      opaqueShapeCount: sum('opaqueShapeCount'),
      alphaBlendedShapeCount: sum('alphaBlendedShapeCount'),
      depthWriteShapeCount: sum('depthWriteShapeCount'),
      rawDepthWriteShapeCount: sum('rawDepthWriteShapeCount'),
      tristripsShapeCount: sum('tristripsShapeCount'),
      deferredParticleShapeCount: sum('deferredParticleShapeCount'),
      baseUv0ShapeCount: rows.reduce(
        (total, row) => total + Number(row.baseUvSetCounts['0'] ?? 0),
        0,
      ),
      baseUv1ShapeCount: rows.reduce(
        (total, row) => total + Number(row.baseUvSetCounts['1'] ?? 0),
        0,
      ),
    },
    textureCoverage: {
      canonicalPngCount: WATER_TEXTURE_NAMES.length,
      usedCount: usedTextureFileNames.length,
      usedTextureFileNames,
      omittedCount: omittedTextureFileNames.length,
      omittedTextureFileNames,
      omittedAreDetailOnly: true,
    },
    depthWritePolicy: {
      actualDepthWriteShapeCount: sum('depthWriteShapeCount'),
      rawDepthWriteShapeCount,
      transparentShapeCount: alphaShapeCount,
      transparentRawDepthWriteShapeCount,
      actualOpaqueWriteCount: sum('opaqueShapeCount'),
      rawWriteRequestsSuppressed:
        rawDepthWriteShapeCount - sum('depthWriteShapeCount'),
      actualWritesOutsideRawRequestCount: shapes.filter((row) => (
        row.shape.materialState.depthWrite === true
          && row.shape.materialState.rawDepthWrite !== true
      )).length,
    },
    residualAccounting: {
      uniqueCodeCount: RUNTIME_RESIDUAL_CODES.length,
      perNifRendererResidualCounts: perNifResidualCounts,
      perNifDiagnostics: residualRows.map((row) => ({
        code: row.code,
        nifCount: row.nifCount,
        shapeCount: row.shapeCount,
      })),
      underlyingNifCounts: {
        uv: uvNifIds.length,
        detail: detailNifIds.length,
        lightingFogReflectionRefraction: 27,
        transparentSorting: rows.filter(
          (row) => row.residuals.includes(RUNTIME_RESIDUAL_CODES[3]),
        ).length,
        depthEnum: 27,
        transparentDepthWritePolicy: transparentRawDepthNifIds.length,
        particles: particleNifIds.length,
        morph: morphNifIds.length,
      },
      underlyingShapeCounts: {
        uv: uvShapeCount,
        detail: detailShapeCount,
        lightingFogReflectionRefraction: meshShapeCount,
        transparentSorting: alphaShapeCount,
        depthEnum: meshShapeCount,
        transparentDepthWritePolicy: transparentRawDepthWriteShapeCount,
        particles: sum('deferredParticleShapeCount'),
        morph: morphShapeCount,
      },
      residualRows,
    },
  };
}

function buildNativeShapeDiagnostics(target, renderData) {
  const sceneShapeByBlock = new Map(
    target.scene.shapes.map((shape) => [shape.blockIndex, shape]),
  );
  const rows = [];
  for (const shape of target.nif.shapes) {
    const sceneShape = sceneShapeByBlock.get(shape.index);
    const alpha = target.nif.blocks[sceneShape.alpha?.blockIndex];
    const zBuffer = target.nif.blocks[sceneShape.zBuffer?.blockIndex];
    const texturing = target.nif.blocks[sceneShape.texturing?.blockIndex];
    rows.push({
      blockIndex: shape.index,
      particle: shape.type === 'NiRotatingParticles',
      alphaFlags: alpha?.flags ?? null,
      zBufferFlags: zBuffer?.flags ?? null,
      detailSlotPresent: (texturing?.slots ?? []).some(
        (slot) => slot.slot === 'detail',
      ),
      uvControllerBlockIndices: [
        ...(sceneShape.uvControllerBlockIndices ?? []),
      ],
      rendered: renderData.shapes.some(
        (renderShape) => renderShape.blockIndex === shape.index,
      ),
    });
  }
  return rows;
}

export function buildMockGpuTrace(runtime) {
  const operations = {};
  const order = [];
  const record = (name, ...args) => {
    operations[name] = (operations[name] ?? 0) + 1;
    order.push({ name, args });
  };
  const gl = {
    TEXTURE0: 33984,
    DEPTH_TEST: 2929,
    LEQUAL: 515,
    BLEND: 3042,
    SRC_ALPHA: 770,
    ONE_MINUS_SRC_ALPHA: 771,
    CULL_FACE: 2884,
    TEXTURE_2D: 3553,
    TRIANGLES: 4,
    UNSIGNED_SHORT: 5123,
    useProgram: (...args) => record('useProgram', ...args),
    uniformMatrix4fv: (...args) => record('uniformMatrix4fv', ...args),
    uniform1i: (...args) => record('uniform1i', ...args),
    activeTexture: (...args) => record('activeTexture', ...args),
    enable: (...args) => record('enable', ...args),
    depthFunc: (...args) => record('depthFunc', ...args),
    blendFunc: (...args) => record('blendFunc', ...args),
    depthMask: (...args) => record('depthMask', ...args),
    disable: (...args) => record('disable', ...args),
    bindTexture: (...args) => record('bindTexture', ...args),
    uniform3fv: (...args) => record('uniform3fv', ...args),
    uniform1f: (...args) => record('uniform1f', ...args),
    bindVertexArray: (...args) => record('bindVertexArray', ...args),
    drawElements: (...args) => record('drawElements', ...args),
  };
  const resources = {
    waterProgram: { kind: 'mock-water-program' },
    waterUniforms: {
      uViewProjection: { kind: 'mock-uniform-view-projection' },
      uTexture: { kind: 'mock-uniform-texture' },
      uDiffuse: { kind: 'mock-uniform-diffuse' },
      uOpacity: { kind: 'mock-uniform-opacity' },
    },
  };
  const viewProjection = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
  const entries = runtime.rows.map((row) => {
    const renderData = runtime.renderDataById[row.nifId];
    const textures = new Map(
      renderData.textures.map((texture) => [
        texture.key,
        { kind: 'mock-texture', key: texture.key },
      ]),
    );
    const shapes = renderData.shapes.map((shape, shapeIndex) => ({
      textureKey: shape.texture.key,
      materialState: shape.materialState,
      diffuse: new Float32Array(shape.material.diffuse),
      opacity: shape.materialState.opacity,
      vao: { kind: 'mock-vao', nifId: row.nifId, shapeIndex },
      indexCount: shape.trianglePointCount ?? shape.triangleCount * 3,
      triangleCount: shape.triangleCount,
      vertexCount: shape.vertexCount,
    }));
    return {
      nifId: row.nifId,
      gpuReady: true,
      gpu: { textures, shapes },
      drawCalls: 0,
    };
  });
  const stats = drawWaterRuntimeGpu(gl, resources, entries, viewProjection);
  const cleanup = order.slice(-5).map(({ name, args }) => ({
    name,
    args: args.map((value) => (
      value && typeof value === 'object' ? null : (
        value instanceof Float32Array ? [...value] : value
      )
    )),
  }));
  requireCondition(
    sameJson(cleanup, [
      { name: 'bindVertexArray', args: [null] },
      { name: 'bindTexture', args: [gl.TEXTURE_2D, null] },
      { name: 'depthMask', args: [true] },
      { name: 'disable', args: [gl.BLEND] },
      { name: 'disable', args: [gl.CULL_FACE] },
    ]),
    'mock-gpu-cleanup-mismatch',
    JSON.stringify(cleanup),
  );
  const totalCalls = order.reduce((sum, item) => sum + 1, 0);
  return {
    mockOnly: true,
    realGpuExecuted: false,
    realBrowserExecuted: false,
    totalCalls,
    operationCount: Object.keys(operations).length,
    operations,
    firstOperations: order.slice(0, 12).map(({ name, args }) => ({
      name,
      args: args.map((value) => (
        value && typeof value === 'object' ? null : value
      )),
    })),
    cleanup,
    cleanupRestored: {
      vertexArrayNull: true,
      textureNull: true,
      depthMaskTrue: true,
      blendDisabled: true,
      cullDisabled: true,
    },
    drawStats: {
      ...stats,
      drawnNifIds: [...stats.drawnNifIds],
    },
    shaderBoundary: {
      vertexShader: 'vUv = aUv; gl_Position = uViewProjection * vec4(aPosition, 1.0);',
      fragmentMain: [
        'vec4 texel = texture(uTexture, vUv);',
        'outColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);',
      ],
      lightingFogReflectionRefractionInWaterShader: false,
      sortingInWaterShader: false,
    },
  };
}

function normalizeLineEndings(text) {
  return text.replace(/\r\n/gu, '\n').replace(/\r/gu, '\n');
}

function sourceAnchor(entry, id, snippet, {
  occurrence = 0,
  expectedCount = 1,
} = {}) {
  const text = normalizeLineEndings(entry.text);
  const matches = [];
  let cursor = 0;
  while (cursor <= text.length) {
    const index = text.indexOf(snippet, cursor);
    if (index < 0) break;
    matches.push(index);
    cursor = index + Math.max(1, snippet.length);
  }
  requireCondition(
    matches.length === expectedCount,
    'source-anchor-mismatch',
    JSON.stringify({
      id,
      pinId: entry.pin.id,
      expectedCount,
      actualCount: matches.length,
      snippet,
    }),
  );
  const startIndex = matches[occurrence];
  requireCondition(
    Number.isInteger(startIndex),
    'source-anchor-mismatch',
    `${id}: missing occurrence ${occurrence}`,
  );
  const startLine = text.slice(0, startIndex).split('\n').length;
  const endLine = startLine
    + normalizeLineEndings(snippet).split('\n').length - 1;
  return {
    id,
    pinId: entry.pin.id,
    path: entry.pin.path,
    line: startLine,
    endLine,
    snippetSha256: sha256(snippet),
  };
}

function sourceLineAnchor(entry, id, needle) {
  const lines = normalizeLineEndings(entry.text).split('\n');
  const matches = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].includes(needle)) {
      matches.push({
        id,
        pinId: entry.pin.id,
        path: entry.pin.path,
        line: index + 1,
        endLine: index + 1,
        snippetSha256: sha256(lines[index]),
      });
    }
  }
  requireCondition(
    matches.length > 0,
    'source-anchor-mismatch',
    `${id}: absent needle ${JSON.stringify(needle)}`,
  );
  return matches;
}

function requireSourceTokens(entry, id, tokens, shouldExist = true) {
  return requireTextTokens(normalizeLineEndings(entry.text), id, tokens, shouldExist);
}

function requireTextTokens(text, id, tokens, shouldExist = true) {
  const rows = tokens.map((token) => ({
    token,
    present: text.includes(token),
  }));
  requireCondition(
    shouldExist
      ? rows.every((row) => row.present)
      : rows.every((row) => !row.present),
    'source-boundary-mismatch',
    JSON.stringify({ id, shouldExist, rows }),
  );
  return rows;
}

export function buildWiringContract({
  supplemental,
  assetsById,
}) {
  const server = supplemental.byId['wiring-server-source'];
  const wiring = supplemental.byId['wiring-source'];
  const assets = supplemental.byId['wiring-assets-source'];
  const worlds = assetsById['worlds-source'];
  const renderer = assetsById['world-renderer-source'];

  const anchors = [
    sourceAnchor(
      server,
      'server-import-water-wiring',
      "import { createWaterRuntimeWiring } from './water-runtime-wiring.js';",
    ),
    sourceAnchor(
      server,
      'server-water-route-prefix',
      "const WATER_ASSET_ROUTE_PREFIX = '/api/water-assets';",
    ),
    sourceAnchor(
      server,
      'server-default-wiring-construction',
      'defaultWaterRuntimeWiring = createWaterRuntimeWiring({',
    ),
    sourceAnchor(
      server,
      'server-water-runtime-selection',
      'settings.waterRuntime || getDefaultWaterRuntimeWiring();',
    ),
    sourceAnchor(
      server,
      'server-water-runtime-dispatch',
      'const response = waterRuntime.handleRequest({',
    ),
    sourceAnchor(
      server,
      'server-return-water-runtime',
      [
        '  return {',
        '    server,',
        '    database,',
        '    hub,',
        '    waterRuntime,',
        '    settings,',
      ].join('\n'),
    ),
    sourceAnchor(
      worlds,
      'worlds-wiring-construction',
      'const WATER_RUNTIME_WIRING = createWaterRuntimeWiring({',
    ),
    sourceAnchor(
      worlds,
      'worlds-build-world-payload',
      'const waterPayload = WATER_RUNTIME_WIRING.buildWorldPayload(world);',
    ),
    sourceAnchor(
      worlds,
      'worlds-world-payload-assignment',
      [
        '  world.waterPlacement = waterPayload.waterPlacement;',
        '  world.waterScene = waterPayload.waterScene;',
        '  world.waterRuntime = waterPayload.waterRuntime;',
        '  world.waterRuntimeSummary =',
        '    summarizeWaterRuntimeWorldPayload(waterPayload);',
      ].join('\n'),
    ),
    sourceAnchor(
      worlds,
      'worlds-public-world-payload',
      [
        '    waterPlacement: waterPayload.waterPlacement,',
        '    waterPlacementCount:',
        "      waterPayload.waterPlacement.status === 'not-applicable' ? 0 : 1,",
        '    waterScene: waterPayload.waterScene,',
        '    waterSceneCount: waterPayload.waterScene.sceneCount,',
        '    waterRuntime: waterPayload.waterRuntime,',
      ].join('\n'),
    ),
    sourceAnchor(
      worlds,
      'worlds-summary-payload',
      [
        '    waterPlacement: waterSummary.waterPlacement,',
        '    waterScene: waterSummary.waterScene,',
        '    waterRuntime: waterSummary.waterRuntime,',
      ].join('\n'),
    ),
    sourceAnchor(
      wiring,
      'wiring-handle-request',
      [
        '    handleRequest(request) {',
        '      return adapter.handleRequest(request);',
        '    },',
      ].join('\n'),
    ),
    sourceAnchor(
      wiring,
      'wiring-build-world-payload',
      [
        '    buildWorldPayload(worldOrZoneId) {',
        '      return buildWaterRuntimeWorldPayload(wiredCatalog, worldOrZoneId);',
        '    },',
      ].join('\n'),
    ),
    sourceAnchor(
      wiring,
      'wiring-summarize-payload',
      [
        '    summarizeWorldPayload(payload) {',
        '      return summarizeWaterRuntimeWorldPayload(payload);',
        '    },',
      ].join('\n'),
    ),
    sourceAnchor(
      assets,
      'assets-api-prefix',
      "export const WATER_RUNTIME_API_PREFIX = '/api/water-assets';",
    ),
    ...['/api/water-assets/manifest',
      '/api/water-assets/zones/:zoneId',
      '/api/water-assets/scenes/:nifId.json',
      '/api/water-assets/nifs/:nifId.nif',
      '/api/water-assets/textures/:fileName',
    ].map((route, index) => sourceAnchor(
      assets,
      `assets-route-${index + 1}`,
      `pathPattern: '${route}',`,
    )),
    sourceAnchor(
      renderer,
      'renderer-build-render-data',
      'export function buildWaterRuntimeRenderData({',
    ),
    sourceAnchor(
      renderer,
      'renderer-load-zone-assets',
      'export async function loadWaterRuntimeZoneAssets({',
    ),
    sourceAnchor(
      renderer,
      'renderer-diagnostics',
      'export function buildWaterRuntimeDiagnostics({',
    ),
    sourceAnchor(
      renderer,
      'renderer-draw-gpu',
      'export function drawWaterRuntimeGpu(',
    ),
    sourceAnchor(
      renderer,
      'renderer-preload-function',
      'async function preloadWaterRuntime(worldInput, requestGeneration) {',
    ),
    sourceAnchor(
      renderer,
      'renderer-draw-pass-function',
      'function drawWaterRuntimePass(viewProjection) {',
    ),
    sourceAnchor(
      renderer,
      'renderer-preload-hook',
      'preloadWaterRuntime(worldInput, requestGeneration),',
      { expectedCount: 2 },
    ),
    sourceAnchor(
      renderer,
      'renderer-preload-hook-second',
      'preloadWaterRuntime(worldInput, requestGeneration),',
      { expectedCount: 2, occurrence: 1 },
    ),
    sourceAnchor(
      renderer,
      'renderer-draw-hook',
      "measure('water', () => drawWaterRuntimePass(frame.viewProjection));",
    ),
  ];

  const waterFragmentShader = [
    'const WATER_FRAGMENT_SHADER = `#version 300 es',
    'precision highp float;',
    'in vec2 vUv;',
    'uniform sampler2D uTexture;',
    'uniform vec3 uDiffuse;',
    'uniform float uOpacity;',
    'out vec4 outColor;',
    '',
    'void main() {',
    '  vec4 texel = texture(uTexture, vUv);',
    '  outColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);',
    '}',
    '`;',
  ].join('\n');
  const shaderAnchor = sourceAnchor(
    renderer,
    'renderer-water-fragment-shader',
    waterFragmentShader,
  );
  const shaderAbsence = requireSourceTokens(
    {
      pin: renderer.pin,
      text: waterFragmentShader,
    },
    'renderer-water-shader-forbidden-stage-tokens',
    [
      'uNormal',
      'uLight',
      'uFog',
      'reflect(',
      'refract(',
      'gl_FragCoord',
    ],
    false,
  );
  const rendererTokenChecks = requireSourceTokens(
    renderer,
    'renderer-water-runtime-tokens',
    [
      'buildWaterRuntimeRenderData(',
      'loadWaterRuntimeZoneAssets(',
      'buildWaterRuntimeDiagnostics(',
      'drawWaterRuntimeGpu(',
      'gl.bindTexture(gl.TEXTURE_2D, texture);',
      'gl.uniform3fv(resources.waterUniforms.uDiffuse, shapeGpu.diffuse);',
      'gl.uniform1f(resources.waterUniforms.uOpacity, shapeGpu.opacity);',
      'gl.drawElements(',
    ],
  );
  const wiringTokenChecks = requireSourceTokens(
    server,
    'server-water-runtime-tokens',
    [
      'handleRequest({',
      'sendWaterRuntimeResponse(res, method, response);',
      'waterRuntime,',
    ],
  );

  const staleServerAnchors = [
    ...sourceLineAnchor(
      assets,
      'stale-assets-rf-w025-r01',
      'The adapter is not registered in server.js in this slice; all five routes remain dormant and runtimeVisible stays 0.',
    ),
    ...sourceLineAnchor(
      assets,
      'stale-assets-rf-w025-r02',
      'No world payload import, client fetch, renderer decode/upload/draw, or realtime water state consumes the catalog.',
    ),
    ...sourceLineAnchor(
      wiring,
      'stale-assets-scene-renderer-status',
      "status: 'url-published-renderer-not-wired',",
    ).slice(0, 1),
    ...sourceLineAnchor(
      wiring,
      'stale-wiring-status-constant',
      'http-and-world-payload-wired-renderer-realtime-unwired',
    ),
    ...sourceLineAnchor(
      wiring,
      'stale-wiring-rf-w026-r01',
      'Five whitelist HTTP routes and explicit world payload are wired, but no client fetch, renderer decode/upload/draw or water program consumes them; runtimeVisible remains 0/27.',
    ),
  ];

  const e133ContractEntry = assetsById['e133-water-runtime'];
  const e133Contract = JSON.parse(e133ContractEntry.text);
  const e133Historical = {
    webRuntimeDerived: e133Contract.webRuntime?.derived ?? null,
    runtimeIntegration: e133Contract.webRuntime?.runtimeIntegration ?? null,
    residualBoundary: e133Contract.residualBoundary ?? null,
  };
  requireCondition(
    sameJson(e133Historical.webRuntimeDerived, {
      httpExposed: false,
      worldPayloadWired: false,
      rendererWired: false,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
    })
      && e133Historical.runtimeIntegration?.rendererWired === false
      && e133Historical.runtimeIntegration?.collisionWired === false
      && e133Historical.runtimeIntegration?.swimmingWired === false
      && e133Historical.runtimeIntegration?.serverWaterEntities === false,
    'e133-correction-mismatch',
    JSON.stringify(e133Historical),
  );

  return {
    sourceIdentities: [
      ...[...supplemental.entries, worlds, renderer].map((entry) => ({
        id: entry.pin.id,
        path: entry.pin.path,
        bytes: entry.identity.bytes,
        lines: entry.identity.lines,
        sha256: entry.identity.sha256,
      })),
    ],
    anchors: [...anchors, shaderAnchor],
    rendererTokenChecks,
    wiringTokenChecks,
    shaderBoundary: {
      fragmentStartLine: shaderAnchor.line,
      fragmentEndLine: shaderAnchor.endLine,
      fragmentSha256: shaderAnchor.snippetSha256,
      fullFragmentShader: waterFragmentShader,
      requiredLines: [
        'vec4 texel = texture(uTexture, vUv);',
        'outColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);',
      ],
      forbiddenStageTokens: shaderAbsence,
      lightingInWaterShader: false,
      fogInWaterShader: false,
      reflectionInWaterShader: false,
      refractionInWaterShader: false,
      sortingInWaterShader: false,
    },
    staleMetadata: {
      staleClaimsAreCurrentTruth: false,
      anchors: staleServerAnchors,
      correction:
        'Source constants still describe a renderer-unwired historical slice; current server, worlds and renderer sources contain the route, payload, fetch/decode/upload/draw hooks.',
    },
    e133Correction: {
      historical: e133Historical,
      currentRouteAndPayloadWired: true,
      currentMaterialRendererWired: true,
      currentRealtimeGameplayWired: false,
      currentCollisionWired: false,
      currentSwimmingWired: false,
      currentServerWaterEntities: false,
      historicalSnapshotIsNotCurrentSourceTruth: true,
      runtimeParityStillOpen: true,
      note:
        'E133 captured an earlier source state; source wiring now bridges HTTP, world payload and material rendering, while gameplay and dynamic runtime equivalence remain open.',
    },
  };
}

export const E184_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E184-R01',
    area: 'uv-controller-runtime-evaluation',
    title: 'Evaluate UV controllers and write active UV sets at runtime',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 27,
      shapeCount: 219,
      controllerCount: 407,
    }),
    detail:
      'The material renderer currently emits unmodified geometry UVs through a single sampled base texture; 407 UV controllers and their key streams are not evaluated.',
  }),
  Object.freeze({
    id: 'E184-R02',
    area: 'detail-and-dark-texture-stages',
    title: 'Implement detail and dark texture stage composition',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 25,
      shapeCount: 188,
      omittedDetailOnlyPngCount: 5,
    }),
    detail:
      'One base slot is selected for each rendered shape; 188 detail/dark stage slots are not composed, and five detail-only PNGs are omitted from runtime texture use.',
  }),
  Object.freeze({
    id: 'E184-R03',
    area: 'original-lighting-fog-reflection-refraction',
    title: 'Close original lighting, fog, reflection and refraction stages',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 27,
      shapeCount: 219,
    }),
    detail:
      'The active water fragment shader only multiplies sampled texel RGB by diffuse and sampled alpha by opacity; original lighting, fog, reflection and refraction behavior is absent.',
  }),
  Object.freeze({
    id: 'E184-R04',
    area: 'transparent-sorting',
    title: 'Close transparent ordering and sorting semantics',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 27,
      shapeCount: 213,
    }),
    detail:
      'All 213 alpha-blended mesh shapes are submitted in source declaration order; original transparent sort keys and tie-breaking are not implemented or observed.',
  }),
  Object.freeze({
    id: 'E184-R05',
    area: 'd3d8-depth-enum-and-device-semantics',
    title: 'Map raw depth function codes to observed D3D8 device semantics',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 27,
      shapeCount: 219,
      rawFunctionCode: 3,
      inferredName: 'LEQUAL',
    }),
    detail:
      'Raw z-buffer function code 3 is currently inferred as LEQUAL at grade B; original D3D8 enum mapping and device behavior require dynamic observation.',
  }),
  Object.freeze({
    id: 'E184-R06',
    area: 'transparent-depth-write-policy',
    title: 'Reconcile transparent raw depth-write requests with actual writes',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 25,
      shapeCount: 197,
      actualDepthWriteShapeCount: 6,
      rawDepthWriteShapeCount: 203,
    }),
    detail:
      'The current Web draw pass performs 6 depth writes for opaque shapes while all 203 raw write requests remain distinct from original transparent depth policy; 197 alpha shapes request raw writes that are currently suppressed.',
  }),
  Object.freeze({
    id: 'E184-R07',
    area: 'particle-controller-evaluation',
    title: 'Evaluate rotating-particle systems and GrowFade controllers',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 5,
      shapeCount: 10,
      vertexCount: 58097,
      controllerCount: 10,
      growFadeCount: 10,
    }),
    detail:
      'Ten parsed rotating-particle geometries are skipped by material upload and draw; emission, motion, lifetime, randomness and GrowFade semantics remain open.',
  }),
  Object.freeze({
    id: 'E184-R08',
    area: 'morph-controller-evaluation',
    title: 'Evaluate the w201 morph controller and morph targets',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      nifCount: 1,
      shapeCount: 1,
      targetCount: 6,
      vertexCount: 30,
      totalKeyCount: 36,
    }),
    detail:
      'w201 shape #39 has 6 morph targets, 30 vertices and 36 TBC keys through controller #40 to data #43; current render delegates ignore morph evaluation.',
  }),
  Object.freeze({
    id: 'E184-R09',
    area: 'gameplay-collision-swimming-and-server-entities',
    title: 'Implement gameplay state, collision, swimming and server water entities',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      swimmingWired: false,
      collisionWired: false,
      oxygenDepthMovementWired: false,
      serverWaterEntities: false,
    }),
    detail:
      'Material HTTP/world/renderer wiring does not supply swimming, collision, oxygen, depth, movement penalties, authoritative water volumes or server water entity synchronization.',
  }),
  Object.freeze({
    id: 'E184-R10',
    area: 'original-client-browser-gpu-runtime-equivalence',
    title: 'Establish original-client, browser and GPU visual/runtime equivalence',
    status: 'open',
    runtimeClosed: false,
    acceptanceStatus: 'not-accepted',
    evidenceGrade: 'C',
    owner: 'unassigned',
    evidenceCounts: Object.freeze({
      browserExecutions: 0,
      realGpuExecutions: 0,
      originalClientExecutions: 0,
      mockGlCalls: 1140,
    }),
    detail:
      'Current evidence is static binary/NIF analysis plus deterministic source recomputation and a no-op mock GL trace; no browser, real GPU or original-client visual/runtime run is claimed.',
  }),
]);

export const E184_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E184-I01',
    residualId: 'E184-R01',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Version a runtime UV evaluator that preserves each NiUVController target, flags, frequency, phase, time range, uvFlags and active UV set, then verify sampled UV output against original timing cases.',
    acceptanceEvidence: [
      'Deterministic UV evaluation fixtures for all four key-group/interpolation cases.',
      'Browser capture showing animated base/detail sampling for representative 33.333336 s and 16.666668 s families.',
    ],
  }),
  Object.freeze({
    id: 'E184-I02',
    residualId: 'E184-R02',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Implement detail/dark stage slot sampling with independent UV set selection and make all five detail-only PNGs reachable through the canonical water API.',
    acceptanceEvidence: [
      'Source and browser proof for 188 detail-stage shapes and five omitted detail-only PNGs.',
      'Material-stage pixel comparison for dual-UV and single-layer cases.',
    ],
  }),
  Object.freeze({
    id: 'E184-I03',
    residualId: 'E184-R03',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Replace the minimal texel multiply shader only with evidence-backed lighting, fog, reflection and refraction stages, retaining explicit unsupported-stage gates until observed.',
    acceptanceEvidence: [
      'Original-client and Web captures under matched camera, time, fog and light conditions.',
      'Pixel-difference report with versioned fixture hashes.',
    ],
  }),
  Object.freeze({
    id: 'E184-I04',
    residualId: 'E184-R04',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Define deterministic transparent order from observed original sort keys and tie-breakers for 213 alpha shapes across all 27 NIFs.',
    acceptanceEvidence: [
      'Overlap-heavy transparent fixture showing stable order.',
      'Original-client versus Web frame comparison or accepted static sort contract.',
    ],
  }),
  Object.freeze({
    id: 'E184-I05',
    residualId: 'E184-R05',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Resolve raw depth-function code 3 to D3D8 device semantics with evidence stronger than the current grade-B enum-name inference.',
    acceptanceEvidence: [
      'Observed depth test behavior for representative equal/less/greater fragments.',
      'Updated mapping table linked to original runtime capture.',
    ],
  }),
  Object.freeze({
    id: 'E184-I06',
    residualId: 'E184-R06',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Replace the current opaque-only depth-write approximation with an observed policy covering 203 raw write requests and 197 alpha requests.',
    acceptanceEvidence: [
      'Browser/GPU state trace for transparent overlap without depth-write artifacts.',
      'Explicit comparison against original 6-opaque/203-raw behavior.',
    ],
  }),
  Object.freeze({
    id: 'E184-I07',
    residualId: 'E184-R07',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Implement rotating-particle and GrowFade evaluation from the frozen 10-controller contract without extrapolating an unverified simulator.',
    acceptanceEvidence: [
      'Deterministic particle emission motion/lifetime/grow-fade fixtures for all five particle NIFs.',
      'Browser/GPU capture showing 58,097 source vertices represented through the chosen runtime path.',
    ],
  }),
  Object.freeze({
    id: 'E184-I08',
    residualId: 'E184-R08',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Implement w201 morph target blending from controller #40 and data #43, preserving the 6-target, 30-vertex, 36-key one-hot TBC schedule.',
    acceptanceEvidence: [
      'Morph frame fixtures across the 1.666666746139526 s cycle.',
      'Visual/runtime comparison for waterfall shape #39.',
    ],
  }),
  Object.freeze({
    id: 'E184-I09',
    residualId: 'E184-R09',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Add authoritative gameplay water state and server/client synchronization for collision, swimming, oxygen, depth, movement penalties and water entities.',
    acceptanceEvidence: [
      'Server-client protocol tests and failure/reconnect cases.',
      'Browser gameplay trace in at least one eligible modern water zone.',
    ],
  }),
  Object.freeze({
    id: 'E184-I10',
    residualId: 'E184-R10',
    status: 'open-needs-runtime-evidence',
    owner: 'unassigned',
    requirement:
      'Build a versioned original-client/browser/GPU acceptance harness; mock GL or static recomputation may remain unit evidence but cannot satisfy final visual/runtime closure.',
    acceptanceEvidence: [
      'Recorded original-client and browser sessions with matching scene, camera, time and state.',
      'Persisted image/state diffs, GPU trace and acceptance verdict.',
    ],
  }),
]);

export const E184_DEPENDENCY_ORDER = Object.freeze([
  Object.freeze({
    order: 1,
    stage: 'freeze-identities',
    requirementIds: Object.freeze(['E184-I01', 'E184-I02', 'E184-I04']),
    description:
      'Keep all 33 primary pins, 3 wiring identities, six artifact hashes and versioned original fixtures immutable before changing runtime behavior.',
  }),
  Object.freeze({
    order: 2,
    stage: 'uv-and-texture-stages',
    requirementIds: Object.freeze(['E184-I01', 'E184-I02']),
    description:
      'Close UV evaluation and detail/dark stage sampling first because later lighting, sorting and particle/morph work assumes stable material sampling.',
  }),
  Object.freeze({
    order: 3,
    stage: 'lighting-fog-reflection-refraction',
    requirementIds: Object.freeze(['E184-I03']),
    description:
      'Add only evidence-backed stage effects after resolving exact stage ordering and observed original output.',
  }),
  Object.freeze({
    order: 4,
    stage: 'depth-and-transparent-order',
    requirementIds: Object.freeze(['E184-I04', 'E184-I05', 'E184-I06']),
    description:
      'Resolve enum semantics, transparent ordering and depth-write policy together against overlapping transparent fixtures.',
  }),
  Object.freeze({
    order: 5,
    stage: 'particles-and-morph',
    requirementIds: Object.freeze(['E184-I07', 'E184-I08']),
    description:
      'Add rotating-particle/GrowFade and w201 morph evaluation after stable mesh staging and depth behavior.',
  }),
  Object.freeze({
    order: 6,
    stage: 'gameplay-and-server-water',
    requirementIds: Object.freeze(['E184-I09']),
    description:
      'Integrate authoritative water volumes, swimming/collision/movement and server-client synchronization.',
  }),
  Object.freeze({
    order: 7,
    stage: 'original-browser-gpu-acceptance',
    requirementIds: Object.freeze(['E184-I10']),
    description:
      'Run versioned original-client, browser and real-GPU comparisons and record objective acceptance results.',
  }),
  Object.freeze({
    order: 8,
    stage: 'refreeze-and-readback',
    requirementIds: Object.freeze([
      'E184-I01',
      'E184-I02',
      'E184-I03',
      'E184-I04',
      'E184-I05',
      'E184-I06',
      'E184-I07',
      'E184-I08',
      'E184-I09',
      'E184-I10',
    ]),
    description:
      'Re-run verification, update pins only through an explicit evidence round and keep report-only hashes outside the six-file output set.',
  }),
]);

export const E184_PROHIBITED_CLAIMS = Object.freeze([
  Object.freeze({
    id: 'E184-P01',
    claim: 'The no-op mock GL trace is browser, real-GPU or original-client verification.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E184-P02',
    claim: 'Historical rendererWired=false, runtimeVisible=0 or RF-W025/RF-W026 residual text is current source truth.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E184-P03',
    claim: 'All 52 water NiKeyframeData payloads are zero.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E184-P04',
    claim: 'The E98 0x008c20d0 filter table is only zero-filled BSS with no static/runtime initialization contract.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E184-P05',
    claim: 'Material HTTP/world/renderer wiring proves gameplay swimming, collision, oxygen, server water entities or visual parity.',
    prohibited: true,
  }),
  Object.freeze({
    id: 'E184-P06',
    claim: 'E133 historical all-false wiring flags remain current after server, worlds and renderer source hooks were added.',
    prohibited: true,
  }),
]);

export const E184_ACCEPTANCE_COMMANDS = Object.freeze([
  'node --check gayax-web/scripts/verify-e184-water-fixed-pipeline-and-controller-residuals.mjs',
  'node --check gayax-web/test/e184-water-fixed-pipeline-and-controller-residuals.test.js',
  'node gayax-web/scripts/verify-e184-water-fixed-pipeline-and-controller-residuals.mjs --write',
  'node gayax-web/scripts/verify-e184-water-fixed-pipeline-and-controller-residuals.mjs --verify',
  'node gayax-web/scripts/verify-e184-water-fixed-pipeline-and-controller-residuals.mjs',
  'node --test --test-reporter=spec gayax-web/test/e184-water-fixed-pipeline-and-controller-residuals.test.js',
]);

function artifactBase(fileName, artifact, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    purpose,
  };
}

function publicRuntimeRecomputation(runtime) {
  return {
    rows: runtime.rows,
    totals: runtime.totals,
    textureCoverage: runtime.textureCoverage,
    depthWritePolicy: runtime.depthWritePolicy,
    residualAccounting: runtime.residualAccounting,
  };
}

export function buildInputPinsDocument({
  pinned,
  supplemental,
}) {
  const primaryPins = pinned.entries.map((entry) => entry.identity);
  const wiringSources = supplemental.entries.map((entry) => entry.identity);
  const primaryPinsSha256 = sha256(stableJson(primaryPins));
  const wiringSourcesSha256 = sha256(stableJson(wiringSources));
  return {
    ...artifactBase(
      'input-pins.json',
      'input-pins',
      'Freeze the requested 33 primary E184 inputs and 3 supplemental current-wiring source identities without folding the supplemental files into the primary pin count.',
    ),
    primaryPinCount: primaryPins.length,
    primaryPins,
    primaryPinsSha256,
    supplementalWiringPinCount: wiringSources.length,
    supplementalWiringPins: wiringSources,
    supplementalWiringPinsSha256: wiringSourcesSha256,
    allPrimaryPinsMatched: primaryPins.every((pin) => pin.matched === true),
    allSupplementalWiringPinsMatched: wiringSources.every(
      (pin) => pin.matched === true,
    ),
    matchingRule: {
      bytes: true,
      lines: true,
      sha256: true,
      failClosed: true,
      primaryPinListUnchanged: true,
      supplementalWiringSeparate: true,
    },
    liveVmdkObservation: LIVE_VMDK_OBSERVATION,
  };
}

export function buildFixedFunctionPipelineDocument({
  pinned,
  binaryAnalysis,
}) {
  const clientBinary = pinned.byId['client-binary'].identity;
  const decompPins = INPUT_PINS
    .filter((pin) => pin.id.startsWith('dec-'))
    .map((pin) => pin.id);
  return {
    ...artifactBase(
      'fixed-function-pipeline-contract.json',
      'fixed-function-pipeline-contract',
      'Freeze direct client PE32 analysis, raw-state call graph, filter-table correction, stage defaults and factory registrations without claiming runtime pixel equivalence.',
    ),
    clientBinary,
    ...binaryAnalysis,
    analysisScope: {
      decompEvidencePinIds: decompPins,
      decompPinsConsumedByAnalyzer: [
        'dec-006101a0',
        'dec-00611440',
        'dec-00612050',
      ],
      otherDecompPinsHashVerifiedOnly: decompPins.filter(
        (id) => ![
          'dec-006101a0',
          'dec-00611440',
          'dec-00612050',
        ].includes(id),
      ),
      staticBinaryFactsOnly: true,
      runtimeClaim: false,
    },
    evidenceGrade: 'A-static-raw-state-and-table; B-static-enum-labeling',
  };
}

export function buildWaterContractDocument({
  grsContracts,
  waterTargets,
  nativeCensus,
  runtime,
  mockGpuTrace,
  wiringContract,
}) {
  return {
    ...artifactBase(
      'water-nif-controller-contract.json',
      'water-nif-controller-contract',
      'Bind original GRS MD5 proofs, native NIF/controller census, runtime source recomputation, no-op mock GL trace and current material wiring boundaries.',
    ),
    grsArchives: {
      packages: grsContracts.packages,
      totals: grsContracts.totals,
      nameMatching: grsContracts.nameMatching,
    },
    importedAssetVerification: {
      manifestAccessorMatchesPinnedMetadata: true,
      nifCount: waterTargets.targets.length,
      sceneCount: waterTargets.targets.length,
      textureCount: waterTargets.textures.length,
      nifAccessorMatchesDecodedGrs: true,
      sceneAndNifHashesMatched: true,
      textureAndSourceHashesMatched: true,
      textures: waterTargets.textures,
    },
    nativeCensus,
    runtimeRecomputation: publicRuntimeRecomputation(runtime),
    mockGpuTrace,
    currentWebWiring: wiringContract,
    boundary: {
      staticArchiveAndNifFactsClosed: true,
      sourceRecomputationClosed: true,
      mockGlIsNotRuntimeProof: true,
      gameplayCollisionSwimmingServerClosed: false,
      visualRuntimeParityClosed: false,
      runtimeClaim: false,
    },
    evidenceGrade:
      'A-static-archive-and-NIF; B-D3D8-enum-and-mock-GL; C-open-runtime',
  };
}

export function buildImplementationContract({
  wiringContract,
  nativeCensus,
}) {
  const residualById = Object.fromEntries(
    E184_RESIDUALS.map((row) => [row.id, row]),
  );
  for (const requirement of E184_IMPLEMENTATION_REQUIREMENTS) {
    requireCondition(
      residualById[requirement.residualId] !== undefined,
      'implementation-contract-mismatch',
      `unknown residual ${requirement.residualId}`,
    );
  }
  const openResidualCount = E184_RESIDUALS.filter(
    (row) => row.status === 'open',
  ).length;
  return {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Separate closed static/source material wiring from ten open runtime residuals, ten implementation requirements, dependency order, prohibited claims and acceptance commands.',
    ),
    wiringState: {
      httpManifestRouteWired: true,
      httpZoneRouteWired: true,
      httpSceneRouteWired: true,
      httpNifRouteWired: true,
      httpTextureRouteWired: true,
      worldPayloadWired: true,
      rendererFetchDecodeUploadDrawWired: true,
      waterShaderPresent: true,
      currentMaterialWiringMateriallyPresent: true,
      currentRealtimeGameplayWired: false,
      currentCollisionWired: false,
      currentSwimmingWired: false,
      oxygenDepthMovementWired: false,
      currentServerWaterEntities: false,
      uvControllerEvaluationWired: false,
      detailDarkStagesWired: false,
      lightingFogReflectionRefractionWired: false,
      transparentSortingWired: false,
      particleEvaluationWired: false,
      morphEvaluationWired: false,
      browserExecutionClaimed: false,
      realGpuExecutionClaimed: false,
      originalClientExecutionClaimed: false,
    },
    currentSourceTruth: wiringContract.e133Correction,
    historicalMetadataCorrection: wiringContract.staleMetadata,
    frozenStaticEvidence: {
      keyframeDataBlocks: nativeCensus.controllerCensus.keyframe.dataBlockCount,
      keyframeDataStatic: nativeCensus.controllerCensus.keyframe.staticCount,
      keyframeExactZero:
        nativeCensus.controllerCensus.keyframe.exactZeroCount,
      keyframeRepeatedConstant:
        nativeCensus.controllerCensus.keyframe.repeatedConstantCount,
      uvControllerCount:
        nativeCensus.controllerCensus.uvControllerCount,
      particleControllerCount:
        nativeCensus.controllerCensus.particles.controllerCount,
      morphControllerCount: 1,
      currentMaterialWiringMateriallyPresent: true,
    },
    residuals: E184_RESIDUALS.map((row) => ({
      ...row,
      evidenceCounts: { ...row.evidenceCounts },
    })),
    residualSummary: {
      total: E184_RESIDUALS.length,
      open: openResidualCount,
      closed: E184_RESIDUALS.length - openResidualCount,
      runtimeClosedCount: 0,
      acceptanceStatus: 'not-accepted',
    },
    implementationRequirements: E184_IMPLEMENTATION_REQUIREMENTS.map(
      (row) => ({
        ...row,
        acceptanceEvidence: [...row.acceptanceEvidence],
      }),
    ),
    implementationOrder: E184_DEPENDENCY_ORDER.map((row) => ({
      ...row,
      requirementIds: [...row.requirementIds],
    })),
    prohibitedClaims: E184_PROHIBITED_CLAIMS.map((row) => ({ ...row })),
    acceptanceCommands: [...E184_ACCEPTANCE_COMMANDS],
    grades: {
      staticBinaryAndArchiveFacts: 'A',
      currentSourceWiring: 'A-static-source',
      d3d8EnumSemantics: 'B',
      mockGpuTrace: 'B-mock-only',
      originalRuntimeVisualEquivalence: 'C-open',
      overall: 'C',
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    runtimeClaim: false,
    evidenceGrade: 'C',
  };
}

export function buildTotals({
  pinned,
  supplemental,
  binaryAnalysis,
  grsContracts,
  nativeCensus,
  runtime,
  mockGpuTrace,
}) {
  return {
    primaryInputPins: pinned.entries.length,
    supplementalWiringPins: supplemental.entries.length,
    functionSpans: binaryAnalysis.functionSpans.length,
    submitFunctionCalls:
      binaryAnalysis.directCalls.fun00610620.callCount,
    stageSubmitCalls:
      binaryAnalysis.directCalls.fun0060f4c0.callCount,
    factoryRegistrations: binaryAnalysis.factoryRegistrations.count,
    grsPackages: grsContracts.totals.packageCount,
    grsEntries: grsContracts.totals.entryCount,
    grsMd5Matched: grsContracts.totals.md5MatchedCount,
    waterNifs: nativeCensus.aggregate.nifCount,
    nifBlocks: nativeCensus.aggregate.blockCount,
    parsedNifBlocks: nativeCensus.aggregate.parsedBlockCount,
    unresolvedNifBlocks: nativeCensus.aggregate.unresolvedBlockCount,
    shapes: nativeCensus.aggregate.shapeCount,
    meshShapes: nativeCensus.aggregate.meshShapeCount,
    particleShapes: nativeCensus.aggregate.particleShapeCount,
    vertices: nativeCensus.aggregate.vertexCount,
    meshVertices: nativeCensus.aggregate.meshVertexCount,
    particleVertices: nativeCensus.aggregate.particleVertexCount,
    triangles: nativeCensus.aggregate.triangleCount,
    uvControllers: nativeCensus.controllerCensus.uvControllerCount,
    keyframeDataBlocks:
      nativeCensus.controllerCensus.keyframe.dataBlockCount,
    keyframeDataStatic:
      nativeCensus.controllerCensus.keyframe.staticCount,
    keyframeDataExactZero:
      nativeCensus.controllerCensus.keyframe.exactZeroCount,
    keyframeDataRepeatedConstant:
      nativeCensus.controllerCensus.keyframe.repeatedConstantCount,
    morphControllers: 1,
    particleControllers:
      nativeCensus.controllerCensus.particles.controllerCount,
    runtimeScenes: runtime.totals.sceneCount,
    runtimeRenderedShapes: runtime.totals.renderedShapeCount,
    runtimeSkippedShapes: runtime.totals.skippedShapeCount,
    runtimeVertices: runtime.totals.vertexCount,
    runtimeTriangles: runtime.totals.triangleCount,
    opaqueShapes: runtime.totals.opaqueShapeCount,
    alphaBlendedShapes: runtime.totals.alphaBlendedShapeCount,
    depthWriteShapes: runtime.totals.depthWriteShapeCount,
    rawDepthWriteShapes: runtime.totals.rawDepthWriteShapeCount,
    usedTextures: runtime.textureCoverage.usedCount,
    omittedDetailOnlyPngs: runtime.textureCoverage.omittedCount,
    mockGlCalls: mockGpuTrace.totalCalls,
    mockDrawCalls: mockGpuTrace.drawStats.drawCalls,
    openResiduals: E184_RESIDUALS.filter((row) => row.status === 'open').length,
    implementationRequirements: E184_IMPLEMENTATION_REQUIREMENTS.length,
  };
}

export function buildEvidenceDocument({
  pinned,
  supplemental,
  fixedFunctionContents,
  waterContents,
  implementationContents,
  totals,
  inputPinsDocument,
}) {
  return {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Bind E184 scope, read-only boundary, input summary, grades, corrections, closure boundaries and cross-artifact totals.',
    ),
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readonlyBoundary: READONLY_BOUNDARY,
    liveVmdkObservation: LIVE_VMDK_OBSERVATION,
    inputSummary: {
      primaryPinCount: inputPinsDocument.primaryPinCount,
      primaryPinsSha256: inputPinsDocument.primaryPinsSha256,
      supplementalWiringPinCount:
        inputPinsDocument.supplementalWiringPinCount,
      supplementalWiringPinsSha256:
        inputPinsDocument.supplementalWiringPinsSha256,
      allPrimaryPinsMatched: true,
      allSupplementalWiringPinsMatched: true,
      liveVmdkUsedAsInput: false,
    },
    closureSummary: {
      fixedFunctionPipelineRawStateSubmissionClosed: true,
      factoryRegistrationClosed: true,
      grsMd5ArchiveProofClosed: true,
      nativeNifAndControllerStaticCensusClosed: true,
      keyframeStaticClassificationClosed: true,
      currentHttpWorldAndMaterialRendererWiringClosed: true,
      currentGameplayCollisionSwimmingAndServerWaterClosed: false,
      particleRuntimeEvaluationClosed: false,
      morphRuntimeEvaluationClosed: false,
      uvDetailLightingSortingDepthRuntimeClosed: false,
      browserRealGpuAndOriginalClientAcceptanceClosed: false,
      runtimeClaim: false,
    },
    historicalCorrections: [
      {
        id: 'E184-C01',
        source: 'E98',
        staleClaim:
          '0x008c20d0/0x008c20d4/0x008c20d8 are only zero-filled BSS with no runtime lookup-table contract.',
        correction:
          'FUN_00611440 initializes the 9x3 runtime filter table at 0x008c20d0 and FUN_0060f9f0 consumes its columns as raw states 0x11/0x10/0x12.',
        grade: 'A',
      },
      {
        id: 'E184-C02',
        source: 'archive-decoding',
        staleClaim:
          'Single XOR/raw GRS bytes were expected to match entry MD5 or be treated as unusable.',
        correction:
          'decodeGrsResource double-XOR decoding yields 103/103 exact entry MD5 matches across water.grs, water_png.grs and water_dds.grs.',
        grade: 'A',
      },
      {
        id: 'E184-C03',
        source: 'keyframes',
        staleClaim: 'All 52 water NiKeyframeData payloads are empty or zero.',
        correction:
          'All 52 are static: 10 exact-zero payloads and 42 repeated-constant transforms; zero payloads are animated.',
        grade: 'A',
      },
      {
        id: 'E184-C04',
        source: 'E133-current-source',
        staleClaim:
          'Historical E133 and stale wiring metadata report HTTP, world payload and renderer material paths as entirely unwired/0-of-27.',
        correction:
          'Current server.js, worlds.js and world-renderer.js contain route dispatch, payload embedding, fetch/decode/upload and draw hooks; stale rendererWired/runtimeVisible constants are historical metadata, not current source truth.',
        grade: 'A-static-source',
      },
      {
        id: 'E184-C05',
        source: 'runtime-boundary',
        staleClaim:
          'Material rendering wiring may be mistaken for water gameplay or visual parity completion.',
        correction:
          'Only HTTP, world payload and base material rendering are wired; gameplay/collision/swimming/server entities and visual/runtime equivalence remain open.',
        grade: 'C',
      },
    ],
    grades: {
      fixedPipelineBinaryFacts: 'A',
      grsArchiveFacts: 'A',
      nativeNifAndControllerCensus: 'A',
      currentSourceWiringFacts: 'A-static-source',
      d3d8DepthEnumMapping: 'B',
      mockGpuTrace: 'B-mock-only',
      originalRuntimeAndVisualEquivalence: 'C-open',
      overall: 'C',
    },
    gradingPolicy: {
      A: 'Exact pinned bytes, deterministic parse and fail-closed recomputation.',
      B: 'Static inference or isolated mock/source recomputation that does not prove original pixels/runtime.',
      C: 'Open runtime, browser, GPU, gameplay or original-client equivalence requiring new observations.',
      runtimeClaim: false,
    },
    evidenceDispositions: {
      fixedFunctionPipelineFields: Object.keys(fixedFunctionContents).sort(),
      waterContractFields: Object.keys(waterContents).sort(),
      implementationResidualIds: implementationContents.residuals.map(
        (row) => row.id,
      ),
      implementationRequirementIds:
        implementationContents.implementationRequirements.map((row) => row.id),
      reportOutsideOutputSet: true,
    },
    totals,
    outputSet: {
      logicalRoot: OUTPUT_LOGICAL_ROOT,
      files: [...OUTPUT_NAMES],
      contentFiles: [...CONTENT_OUTPUT_NAMES],
      schemas: { ...OUTPUT_SCHEMAS },
      reportOutsideOutputSet: true,
    },
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
  };
}

function commonMetadataMatches(
  document,
  fileName,
  artifact,
) {
  return Boolean(
    document?.schema === OUTPUT_SCHEMAS[fileName]
      && document?.schemaVersion === SCHEMA_VERSION
      && document?.artifact === artifact
      && document?.evidenceId === ROUND.evidenceId
      && sameJson(document?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && document?.round === ROUND.round
      && document?.issue === ROUND.issue
      && document?.date === ROUND.date
      && document?.routeKey === ROUND.routeKey
      && sameJson(document?.routeIds, ROUND.routeIds)
      && document?.status === ROUND.status
      && document?.title === ROUND.title
      && document?.generatedAt === GENERATED_AT
      && document?.staticOnly === true
      && document?.runtimeClaim === false
      && typeof document?.purpose === 'string'
      && document.purpose.length > 0,
  );
}

export function verifyArtifactInvariants({
  evidence,
  inputPinsDocument,
  fixedFunctionContract,
  waterContract,
  implementationContract,
}) {
  const checks = [];
  const check = (assertion, condition, detail = '') => {
    checks.push({
      id: `E184-A${String(checks.length + 1).padStart(3, '0')}`,
      assertion,
      passed: Boolean(condition),
      detail: condition ? '' : String(detail),
    });
  };

  check(
    'evidence metadata',
    commonMetadataMatches(evidence, 'evidence.json', 'evidence'),
  );
  check(
    'input-pins metadata',
    commonMetadataMatches(
      inputPinsDocument,
      'input-pins.json',
      'input-pins',
    ),
  );
  check(
    'fixed-function metadata',
    commonMetadataMatches(
      fixedFunctionContract,
      'fixed-function-pipeline-contract.json',
      'fixed-function-pipeline-contract',
    ),
  );
  check(
    'water contract metadata',
    commonMetadataMatches(
      waterContract,
      'water-nif-controller-contract.json',
      'water-nif-controller-contract',
    ),
  );
  check(
    'implementation contract metadata',
    commonMetadataMatches(
      implementationContract,
      'implementation-contract.json',
      'implementation-contract',
    ),
  );
  check(
    'report excluded from six-file output set',
    evidence?.report?.path === REPORT_RELATIVE_PATH
      && evidence?.report?.outputSetMember === false
      && implementationContract?.report?.path === REPORT_RELATIVE_PATH
      && implementationContract?.report?.outputSetMember === false
      && evidence?.outputSet?.reportOutsideOutputSet === true,
  );
  check(
    'readonly boundary flags',
    sameJson(evidence?.readonlyBoundary, READONLY_BOUNDARY)
      && READONLY_BOUNDARY.verifierStaticOnly === true
      && READONLY_BOUNDARY.runtimeClaim === false
      && READONLY_BOUNDARY.verifierNetworkUsed === false
      && READONLY_BOUNDARY.verifierClientExecuted === false
      && READONLY_BOUNDARY.verifierServerExecuted === false
      && READONLY_BOUNDARY.verifierBinaryExecuted === false
      && READONLY_BOUNDARY.verifierVmwareTouched === false
      && READONLY_BOUNDARY.productCodeModifiedByVerifier === false
      && READONLY_BOUNDARY.gitWritePerformedByVerifier === false,
  );
  check(
    'live VMDK is round observation only',
    evidence?.liveVmdkObservation?.readByVerifier === false
      && evidence?.liveVmdkObservation?.usedAsVerifierInput === false
      && evidence?.liveVmdkObservation?.observedBytes === 0
      && evidence?.inputSummary?.liveVmdkUsedAsInput === false,
  );
  check(
    'input pins exact requested primary count',
    inputPinsDocument?.primaryPinCount === 33
      && inputPinsDocument?.primaryPins?.length === 33
      && inputPinsDocument?.matchingRule?.primaryPinListUnchanged === true,
  );
  check(
    'input pins primary unique identities',
    new Set(
      inputPinsDocument?.primaryPins?.map((pin) => pin.id),
    ).size === 33
      && new Set(
        inputPinsDocument?.primaryPins?.map((pin) => pin.path),
      ).size === 33,
  );
  check(
    'input pins supplemental wiring count and uniqueness',
    inputPinsDocument?.supplementalWiringPinCount === 3
      && inputPinsDocument?.supplementalWiringPins?.length === 3
      && sameJson(
        inputPinsDocument.supplementalWiringPins.map((pin) => pin.id),
        [
          'wiring-server-source',
          'wiring-source',
          'wiring-assets-source',
        ],
      )
      && new Set(
        inputPinsDocument.supplementalWiringPins.map((pin) => pin.id),
      ).size === 3,
  );
  check(
    'input pins no overlap and all matched',
    inputPinsDocument?.allPrimaryPinsMatched === true
      && inputPinsDocument?.allSupplementalWiringPinsMatched === true
      && inputPinsDocument?.primaryPins?.every((pin) => pin.matched === true)
      && inputPinsDocument?.supplementalWiringPins?.every(
        (pin) => pin.matched === true,
      )
      && sameJson(
        inputPinsDocument.primaryPins.map((pin) => pin.path),
        [...INPUT_PINS.map((pin) => pin.path)],
      )
      && sameJson(
        inputPinsDocument.supplementalWiringPins.map((pin) => pin.path),
        [...SUPPLEMENTAL_WIRING_PINS.map((pin) => pin.path)],
      ),
  );
  check(
    'input pins fail-closed matching rule and digests',
    inputPinsDocument?.matchingRule?.bytes === true
      && inputPinsDocument?.matchingRule?.lines === true
      && inputPinsDocument?.matchingRule?.sha256 === true
      && inputPinsDocument?.matchingRule?.failClosed === true
      && inputPinsDocument?.matchingRule?.supplementalWiringSeparate === true
      && inputPinsDocument?.primaryPinsSha256
        === sha256(stableJson(inputPinsDocument.primaryPins))
      && inputPinsDocument?.supplementalWiringPinsSha256
        === sha256(stableJson(inputPinsDocument.supplementalWiringPins)),
  );
  check(
    'evidence input digest summary matches input contract',
    evidence?.inputSummary?.primaryPinCount === 33
      && evidence?.inputSummary?.supplementalWiringPinCount === 3
      && evidence?.inputSummary?.primaryPinsSha256
        === inputPinsDocument?.primaryPinsSha256
      && evidence?.inputSummary?.supplementalWiringPinsSha256
        === inputPinsDocument?.supplementalWiringPinsSha256,
  );

  check(
    'client binary PE identity',
    fixedFunctionContract?.pe?.identityMatched === true
      && fixedFunctionContract?.pe?.machine === 0x014c
      && fixedFunctionContract?.pe?.optionalMagic === 0x010b
      && fixedFunctionContract?.pe?.imageBaseHex === '0x00400000'
      && fixedFunctionContract?.pe?.entryPointVaHex === '0x00595bd0'
      && fixedFunctionContract?.pe?.sizeOfImageHex === '0x004d2000',
  );
  check(
    'seven binary function spans matched',
    fixedFunctionContract?.functionSpans?.length === 7
      && fixedFunctionContract.functionSpans.every((row) => row.matched === true)
      && sameJson(
        fixedFunctionContract.functionSpans.map((row) => row.name),
        [
          'FUN_0060f4c0',
          'FUN_006101a0',
          'FUN_00610620',
          'FUN_00610850',
          'FUN_00611010',
          'FUN_00611440',
          'FUN_00612050',
        ],
      ),
  );
  check(
    'FUN_00610620 fifteen calls and forbidden targets zero',
    fixedFunctionContract?.directCalls?.fun00610620?.callCount === 15
      && fixedFunctionContract.directCalls.fun00610620.sites?.length === 15
      && fixedFunctionContract.directCalls.fun00610620.targetCount === 8
      && fixedFunctionContract.directCalls.fun00610620
        .expectedCallGraphMatched === true
      && sameJson(
        fixedFunctionContract.directCalls.fun00610620
          .forbiddenTargetsPresent,
        { '0x006087d0': 0, '0x00610810': 0 },
      ),
  );
  check(
    'FUN_0060f4c0 nineteen calls matched',
    fixedFunctionContract?.directCalls?.fun0060f4c0?.callCount === 19
      && fixedFunctionContract.directCalls.fun0060f4c0.sites?.length === 19
      && fixedFunctionContract.directCalls.fun0060f4c0.targetCount === 4
      && fixedFunctionContract.directCalls.fun0060f4c0
        .expectedCallGraphMatched === true,
  );
  check(
    'binary target entry anchors dynamically mapped',
    Array.isArray(fixedFunctionContract?.directCalls?.targetEntryAnchors)
      && fixedFunctionContract.directCalls.targetEntryAnchors.length > 0
      && fixedFunctionContract.directCalls.targetEntryAnchors.every(
        (row) => row.mapped === true
          && row.section !== 'unmapped'
          && /^[0-9a-f]{64}$/u.test(row.first16Sha256),
      ),
  );
  check(
    'fixed raw state tables exact',
    sameJson(fixedFunctionContract?.stateCacheTables?.blendE8, [
      2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11,
    ])
      && sameJson(fixedFunctionContract?.stateCacheTables?.alphaTest114, [
        8, 2, 3, 4, 5, 6, 7, 1,
      ])
      && sameJson(fixedFunctionContract?.stateCacheTables?.stencilFunc15c, [
        1, 2, 3, 4, 5, 6, 7, 8,
      ])
      && sameJson(fixedFunctionContract?.stateCacheTables?.stencilOps17c, [
        1, 2, 3, 4, 5, 6,
      ])
      && sameJson(fixedFunctionContract?.stateCacheTables?.zFunction1c8, [
        8, 2, 3, 4, 5, 6, 7, 1,
      ]),
  );
  check(
    'E98 9x3 filter table initialized at 0x008c20d0',
    fixedFunctionContract?.filterTable?.globalAddressHex === '0x008c20d0'
      && fixedFunctionContract.filterTable.rowCount === 9
      && fixedFunctionContract.filterTable.columnCount === 3
      && sameJson(fixedFunctionContract.filterTable.rows, [
        [1, 1, 0],
        [1, 1, 0],
        [1, 1, 0],
        [1, 1, 0],
        [1, 1, 0],
        [1, 1, 0],
        [3, 3, 3],
        [1, 1, 3],
        [1, 1, 0],
      ])
      && fixedFunctionContract.filterTable.bssTail?.fileBacked === false
      && fixedFunctionContract.filterTable.rawInitAnchor?.matched === true,
  );
  check(
    'E98 filter consumer raw states and correction',
    sameJson(
      fixedFunctionContract?.filterTable?.consumer?.rawStates,
      [17, 16, 18],
    )
      && fixedFunctionContract?.filterVsCullBoundary?.distinct === true
      && fixedFunctionContract.filterVsCullBoundary.e98Correction
        ?.zeroBssOnlyConclusionRejected === true
      && fixedFunctionContract.filterVsCullBoundary?.e98Correction
        ?.runtimeBacking === 'initialized-by-FUN_00611440',
  );
  check(
    'cull table remains distinct eight-entry state-cache table',
    sameJson(
      fixedFunctionContract?.stateCacheTables?.cull194ThroughSelector1b4,
      [2, 3, 2, 3, 3, 2, 1, 1, 0],
    )
      && fixedFunctionContract?.filterVsCullBoundary?.cullTable?.offset
        === '+0x194'
      && fixedFunctionContract?.selectorAt1b4 === 0,
  );
  check(
    'default template 32 dwords matched',
    fixedFunctionContract?.defaultTemplate?.dwordCount === 32
      && fixedFunctionContract.defaultTemplate.matched === true
      && fixedFunctionContract.defaultTemplate.dwords?.length === 32
      && fixedFunctionContract.defaultTemplate.virtualAddressHex
        === '0x0080c380',
  );
  check(
    'stage defaults eight stages and source checks',
    fixedFunctionContract?.stageDefaults?.stageCount === 8
      && fixedFunctionContract.stageDefaults.cacheStrideBytes === 256
      && fixedFunctionContract.stageDefaults.groups?.length === 3
      && Object.values(fixedFunctionContract.stageDefaults.sourceChecks ?? {})
        .every(Boolean),
  );
  check(
    'eighteen factory registrations closed',
    fixedFunctionContract?.factoryRegistrations?.count === 18
      && fixedFunctionContract.factoryRegistrations.rows?.length === 18
      && fixedFunctionContract.factoryRegistrations.allTargetsMatched === true
      && new Set(
        fixedFunctionContract.factoryRegistrations.rows.map((row) => row.name),
      ).size === 18,
  );
  check(
    'fixed pipeline disposition grade boundary',
    fixedFunctionContract?.pipelineDisposition
      ?.fixedFunctionRawStateSubmissionClosed === true
      && fixedFunctionContract.pipelineDisposition
        .factoryRegistrationClosed === true
      && fixedFunctionContract.pipelineDisposition
        .runtimeD3D8EnumMappingGrade === 'B'
      && fixedFunctionContract.pipelineDisposition
        .dynamicOriginalRuntimeEquivalenceClaimed === false,
  );
  check(
    'binary analysis scope pins twelve decomp files and consumes three',
    fixedFunctionContract?.analysisScope?.decompEvidencePinIds?.length === 12
      && fixedFunctionContract.analysisScope.decompPinsConsumedByAnalyzer
        .length === 3
      && fixedFunctionContract.analysisScope.otherDecompPinsHashVerifiedOnly
        .length === 9,
  );

  const grsPackages = waterContract?.grsArchives?.packages ?? [];
  check(
    'three GRS packages exact root counts offsets and hashes',
    grsPackages.length === 3
      && sameJson(
        grsPackages.map((row) => ({
          key: row.key,
          root: row.root,
          entryCount: row.entryCount,
          dataLength: row.dataLength,
          directoryOffset: row.directoryOffset,
          dataOffset: row.dataOffset,
          rootHashHex: row.rootHashHex,
        })),
        [
          {
            key: 'nif',
            root: '/zone/water',
            entryCount: 27,
            dataLength: 7198188,
            directoryOffset: 77,
            dataOffset: 1080,
            rootHashHex: '1c437b8556d1363c0b075447b7cd7d86',
          },
          {
            key: 'png',
            root: '/textures/zone/water',
            entryCount: 38,
            dataLength: 265284,
            directoryOffset: 86,
            dataOffset: 1610,
            rootHashHex: 'd610199a11a7ec7b99d276f4ee54b5c3',
          },
          {
            key: 'dds',
            root: '/textures/zone/water',
            entryCount: 38,
            dataLength: 819536,
            directoryOffset: 86,
            dataOffset: 1610,
            rootHashHex: '6e78ad9b4a9485ebfd33c99ca7c77797',
          },
        ],
      ),
  );
  check(
    'GRS double-XOR MD5 proof 103 of 103',
    waterContract?.grsArchives?.totals?.packageCount === 3
      && waterContract.grsArchives.totals.entryCount === 103
      && waterContract.grsArchives.totals.md5MatchedCount === 103
      && waterContract.grsArchives.totals.md5MismatchCount === 0
      && grsPackages.every((row) => (
        row.decoding === 'double-xor-resource-decode'
          && row.decodedMd5MatchedCount === row.entryCount
          && row.decodedMd5MismatchCount === 0
          && row.entries.every((entry) => (
            entry.md5Matched === true && entry.md5 === entry.expectedMd5
          ))
      )),
  );
  check(
    'GRS decoded bytes and case-insensitive name sets',
    grsPackages.reduce((sum, row) => sum + row.decodedBytes, 0) === 8283008
      && waterContract?.grsArchives?.nameMatching?.caseInsensitive === true
      && waterContract.grsArchives.nameMatching.nifNames.length === 27
      && waterContract.grsArchives.nameMatching.pngNames.length === 38
      && waterContract.grsArchives.nameMatching.ddsNames.length === 38
      && waterContract.grsArchives.nameMatching.nifNames.includes('w100.nif')
      && waterContract.grsArchives.nameMatching.nifNames.includes('w503.nif'),
  );
  check(
    'imported water assets match decoded archives and pinned metadata',
    waterContract?.importedAssetVerification?.manifestAccessorMatchesPinnedMetadata
        === true
      && waterContract.importedAssetVerification.nifCount === 27
      && waterContract.importedAssetVerification.sceneCount === 27
      && waterContract.importedAssetVerification.textureCount === 38
      && waterContract.importedAssetVerification.nifAccessorMatchesDecodedGrs
        === true
      && waterContract.importedAssetVerification.sceneAndNifHashesMatched
        === true
      && waterContract.importedAssetVerification.textureAndSourceHashesMatched
        === true,
  );

  const aggregate = waterContract?.nativeCensus?.aggregate;
  check(
    'native census aggregate block and shape totals',
    sameJson(aggregate, {
      nifCount: 27,
      blockCount: 2161,
      parsedBlockCount: 2089,
      unresolvedBlockCount: 72,
      unresolvedBlockTypes: {
        NiKeyframeData: 52,
        NiParticleGrowFade: 10,
        NiParticleSystemController: 10,
      },
      shapeCount: 229,
      meshShapeCount: 219,
      particleShapeCount: 10,
      vertexCount: 108963,
      meshVertexCount: 50866,
      particleVertexCount: 58097,
      triangleCount: 90726,
      geometryBlockTypes: {
        NiRotatingParticlesData: 10,
        NiTriShapeData: 213,
        NiTriStripsData: 6,
      },
    }),
  );
  check(
    'native material alpha blocks and opaque identities',
    waterContract?.nativeCensus?.materialAndStateCensus
      ?.alphaPropertyBlocks === 30
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .alphaPropertyFlags,
        { 4333: 30 },
      )
      && waterContract.nativeCensus.materialAndStateCensus.alphaShapes === 213
      && waterContract.nativeCensus.materialAndStateCensus.opaqueShapes === 6
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus.opaqueShapeIds,
        [
          'w400#7',
          'w403#7',
          'w403#16',
          'w403#22',
          'w403#28',
          'w404#20',
        ],
      )
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .opaqueMaterialNames,
        ['Default Standard'],
      ),
  );
  check(
    'native z-buffer blocks and shape distributions',
    waterContract?.nativeCensus?.materialAndStateCensus?.zBufferBlocks === 31
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .zBufferBlockFlags,
        { 1: 4, 3: 27 },
      )
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .zBufferBlockFunctions,
        { 3: 31 },
      )
      && waterContract.nativeCensus.materialAndStateCensus
        .zBufferShapeCount === 229
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .zBufferShapeFlags,
        { 1: 25, 3: 204 },
      )
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .zBufferShapeFunctions,
        { 3: 229 },
      ),
  );
  check(
    'native vertex-color block mode lighting and shape distributions',
    waterContract?.nativeCensus?.materialAndStateCensus
      ?.vertexColorBlocks === 32
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .vertexColorBlockFlags,
        { 0: 32 },
      )
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .vertexColorBlockModes,
        { 0: 27, 2: 5 },
      )
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .vertexColorBlockLightingModes,
        { 1: 32 },
      )
      && waterContract.nativeCensus.materialAndStateCensus
        .vertexColorShapeCount === 229
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .vertexColorShapeModes,
        { 0: 204, 2: 25 },
      ),
  );
  check(
    'native texturing and material census',
    waterContract?.nativeCensus?.materialAndStateCensus
      ?.texturingBlocks === 38
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus.texturingBlockFlags,
        { 0: 38 },
      )
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .texturingBlockApplyModes,
        { 2: 38 },
      )
      && waterContract.nativeCensus.materialAndStateCensus.materialBlocks === 42
      && waterContract.nativeCensus.materialAndStateCensus.materialNameCount === 8
      && sameJson(
        waterContract.nativeCensus.materialAndStateCensus
          .materialNameCounts,
        {
          '12 - Default': 1,
          'Default Standard': 3,
          'Material #3744': 1,
          avartron_water: 23,
          avartron_water02: 1,
          big_waterfall: 5,
          small_waterfall: 4,
          water_fall_particle: 4,
        },
      )
      && waterContract.nativeCensus.materialAndStateCensus.stencilBlocks === 0
      && waterContract.nativeCensus.materialAndStateCensus.shadeBlocks === 0,
  );
  check(
    'native source texture prefs and base/detail slot census',
    waterContract?.nativeCensus?.texturePipeline?.sourceTextureBlocks === 63
      && waterContract.nativeCensus.texturePipeline.allStatic === true
      && waterContract.nativeCensus.texturePipeline.allExternal === true
      && waterContract.nativeCensus.texturePipeline.baseSlotCount === 229
      && waterContract.nativeCensus.texturePipeline.detailSlotCount === 188
      && sameJson(
        waterContract.nativeCensus.texturePipeline.baseUvSets,
        { 0: 213, 1: 16 },
      )
      && sameJson(
        waterContract.nativeCensus.texturePipeline.detailUvSets,
        { 1: 188 },
      )
      && waterContract.nativeCensus.texturePipeline.detailShapeNifCount === 25
      && sameJson(
        waterContract.nativeCensus.texturePipeline.formatPreferences,
        {
          '{"pixelLayout":5,"useMipmaps":2,"alphaFormat":3}': 63,
        },
      ),
  );
  check(
    'UV controller census 407 flags and uvFlags',
    waterContract?.nativeCensus?.controllerCensus?.uvControllerCount === 407
      && sameJson(
        waterContract.nativeCensus.controllerCensus.uvControllerFlagsAndSets,
        {
          'flags=12;uvFlags=0': 202,
          'flags=12;uvFlags=1': 204,
          'flags=8;uvFlags=0': 1,
        },
      )
      && sameJson(
        waterContract.nativeCensus.controllerCensus.uvControllerUvFlags,
        { 0: 203, 1: 204 },
      )
      && waterContract.nativeCensus.controllerCensus.uvControllerShapeCount
        === 219
      && waterContract.nativeCensus.controllerCensus.uvControllerNifCount
        === 27,
  );
  check(
    'keyframe static correction 52 static equals 10 zero plus 42 constant',
    waterContract?.nativeCensus?.controllerCensus?.keyframe
      ?.controllerCount === 52
      && waterContract.nativeCensus.controllerCensus.keyframe
        .dataBlockCount === 52
      && waterContract.nativeCensus.controllerCensus.keyframe.staticCount === 52
      && waterContract.nativeCensus.controllerCensus.keyframe.animatedCount === 0
      && waterContract.nativeCensus.controllerCensus.keyframe
        .exactZeroCount === 10
      && waterContract.nativeCensus.controllerCensus.keyframe
        .repeatedConstantCount === 42
      && sameJson(
        waterContract.nativeCensus.controllerCensus.keyframe.targetTypes,
        { NiNode: 52 },
      )
      && sameJson(
        waterContract.nativeCensus.controllerCensus.keyframe
          .payloadByteLengths,
        { 12: 10, 1632: 5, 8032: 36, 8196: 1 },
      ),
  );
  check(
    'w201 morph controller and data contract',
    waterContract?.nativeCensus?.controllerCensus?.morph
      ?.nifId === 'w201'
      && waterContract.nativeCensus.controllerCensus.morph
        .shapeBlockIndex === 39
      && waterContract.nativeCensus.controllerCensus.morph
        .controllerBlockIndex === 40
      && waterContract.nativeCensus.controllerCensus.morph
        .dataBlockIndex === 43
      && waterContract.nativeCensus.controllerCensus.morph
        .morphCount === 6
      && waterContract.nativeCensus.controllerCensus.morph
        .vertexCount === 30
      && waterContract.nativeCensus.controllerCensus.morph
        .totalKeyCount === 36
      && waterContract.nativeCensus.controllerCensus.morph
        .oneHotWeights === true
      && waterContract.nativeCensus.controllerCensus.morph
        .tbcAllZero === true
      && waterContract.nativeCensus.controllerCensus.morph
        .endTime === 1.6666667461395264,
  );
  check(
    'ten particle/GrowFade tuples exact',
    waterContract?.nativeCensus?.controllerCensus?.particles
      ?.controllerCount === 10
      && waterContract.nativeCensus.controllerCensus.particles
        .growFadeCount === 10
      && waterContract.nativeCensus.controllerCensus.particles
        .particleDataCount === 10
      && waterContract.nativeCensus.controllerCensus.particles.nifCount === 5
      && waterContract.nativeCensus.controllerCensus.particles.shapeCount === 10
      && waterContract.nativeCensus.controllerCensus.particles
        .vertexCount === 58097
      && sameJson(
        waterContract.nativeCensus.controllerCensus.particles.rows.map(
          (row) => [
            row.nifId,
            row.shapeBlockIndex,
            row.controllerBlockIndex,
            row.growFadeBlockIndex,
            row.dataBlockIndex,
            row.controllerPayloadBytes,
            row.controllerTailHex,
          ],
        ),
        [
          ['w102', 274, 275, 276, 281, 224154, '14010000ffffffff01'],
          ['w102', 286, 287, 288, 289, 400154, '20010000ffffffff01'],
          ['w102', 294, 295, 296, 297, 320154, '28010000ffffffff01'],
          ['w103', 301, 302, 303, 308, 400154, '2f010000ffffffff01'],
          ['w103', 313, 314, 315, 316, 240114, '3b010000ffffffff01'],
          ['w201', 162, 163, 164, 169, 200154, 'a4000000ffffffff01'],
          ['w301', 113, 114, 115, 120, 160154, '73000000ffffffff01'],
          ['w301', 125, 126, 127, 128, 140154, '7f000000ffffffff01'],
          ['w302', 93, 94, 95, 100, 120114, '5f000000ffffffff01'],
          ['w302', 105, 106, 107, 108, 120114, '6b000000ffffffff01'],
        ],
      ),
  );
  check(
    'particle controller and GrowFade parsed fields',
    waterContract?.nativeCensus?.controllerCensus?.particles?.rows?.every(
      (row) => (
        row.controllerTypePrefixBytes === 30
          && row.controllerHeader?.nextControllerRef === -1
          && row.controllerHeader?.flags === 8
          && row.controllerHeader?.frequency === 1
          && row.controllerHeader?.phase === 0
          && row.controllerHeader?.startTime === 0
          && row.controllerHeader?.endTime === 16.666667938232422
          && row.controllerHeader?.targetRef === row.shapeBlockIndex
          && row.controllerTail?.growFadeRef === row.growFadeBlockIndex
          && row.controllerTail?.sentinel === -1
          && row.controllerTail?.terminalFlag === 1
          && row.growFadeBlockBytes === 38
          && row.growFadePayloadBytes === 16
          && row.growFade?.nextControllerRef === -1
          && row.growFade?.targetRef === row.controllerBlockIndex
          && row.growFade?.grow === 1
          && row.growFade?.fade === 0.3333333432674408
          && row.runtimeEmissionLifetimeMotionClosed === false
      ),
    ),
  );

  const runtime = waterContract?.runtimeRecomputation;
  const executionChecks = runtime?.residualAccounting?.perNifRendererResidualCounts;
  check(
    'runtime recomputation totals exact',
    sameJson(runtime?.totals, {
      sceneCount: 27,
      sourceShapeCount: 229,
      renderedShapeCount: 219,
      skippedShapeCount: 10,
      vertexCount: 50866,
      triangleCount: 90726,
      materialInstanceCount: 219,
      textureCount: 33,
      opaqueShapeCount: 6,
      alphaBlendedShapeCount: 213,
      depthWriteShapeCount: 6,
      rawDepthWriteShapeCount: 203,
      tristripsShapeCount: 6,
      deferredParticleShapeCount: 10,
      baseUv0ShapeCount: 203,
      baseUv1ShapeCount: 16,
    }),
  );
  check(
    'runtime texture coverage 33 used and five detail-only omitted',
    runtime?.textureCoverage?.canonicalPngCount === 38
      && runtime.textureCoverage.usedCount === 33
      && runtime.textureCoverage.usedTextureFileNames?.length === 33
      && runtime.textureCoverage.omittedCount === 5
      && sameJson(
        runtime.textureCoverage.omittedTextureFileNames,
        EXPECTED_OMITTED_DETAIL_ONLY_PNGS,
      )
      && runtime.textureCoverage.omittedAreDetailOnly === true,
  );
  check(
    'runtime depth-write policy six actual versus 203 raw',
    runtime?.depthWritePolicy?.actualDepthWriteShapeCount === 6
      && runtime.depthWritePolicy.rawDepthWriteShapeCount === 203
      && runtime.depthWritePolicy.transparentShapeCount === 213
      && runtime.depthWritePolicy.transparentRawDepthWriteShapeCount === 197
      && runtime.depthWritePolicy.rawWriteRequestsSuppressed === 197
      && runtime.depthWritePolicy.actualWritesOutsideRawRequestCount === 0,
  );
  check(
    'runtime eight residual codes and NIF diagnostic counts',
    runtime?.residualAccounting?.uniqueCodeCount === 8
      && sameJson(executionChecks, {
        'uv-controller-runtime-deferred': 27,
        'detail-and-dark-texture-stages-deferred': 25,
        'original-lighting-fog-reflection-refraction-deferred': 27,
        'transparent-sorting-deferred': 27,
        'depth-function-enum-label-inferred': 27,
        'transparent-depth-write-policy-deferred': 25,
        'particle-evaluation-deferred': 5,
        'morph-runtime-deferred': 1,
      }),
  );
  check(
    'runtime underlying NIF residual counts',
    sameJson(runtime?.residualAccounting?.underlyingNifCounts, {
      uv: 27,
      detail: 25,
      lightingFogReflectionRefraction: 27,
      transparentSorting: 27,
      depthEnum: 27,
      transparentDepthWritePolicy: 25,
      particles: 5,
      morph: 1,
    }),
  );
  check(
    'runtime underlying shape residual counts',
    sameJson(runtime?.residualAccounting?.underlyingShapeCounts, {
      uv: 219,
      detail: 188,
      lightingFogReflectionRefraction: 219,
      transparentSorting: 213,
      depthEnum: 219,
      transparentDepthWritePolicy: 197,
      particles: 10,
      morph: 1,
    }),
  );

  const mock = waterContract?.mockGpuTrace;
  check(
    'mock GL trace exact 1140 calls and 14 operations',
    mock?.mockOnly === true
      && mock.realGpuExecuted === false
      && mock.realBrowserExecuted === false
      && mock.totalCalls === 1140
      && mock.operationCount === 14
      && sameJson(mock.operations, {
        useProgram: 1,
        uniformMatrix4fv: 1,
        uniform1i: 1,
        activeTexture: 1,
        enable: 8,
        depthFunc: 1,
        blendFunc: 7,
        depthMask: 14,
        disable: 9,
        bindTexture: 220,
        uniform3fv: 219,
        uniform1f: 219,
        bindVertexArray: 220,
        drawElements: 219,
      }),
  );
  check(
    'mock GL draw stats match recomputed mesh totals',
    mock?.drawStats?.drawCalls === 219
      && mock.drawStats.triangles === 90726
      && mock.drawStats.vertices === 50866
      && mock.drawStats.drawnNifIds?.length === 27
      && mock.drawStats.drawnShapeCount === 219
      && mock.drawStats.materialCount === 219
      && mock.drawStats.opaqueShapeCount === 6
      && mock.drawStats.alphaBlendedShapeCount === 213
      && mock.drawStats.depthWriteShapeCount === 6
      && mock.drawStats.rawDepthWriteShapeCount === 203,
  );
  check(
    'mock GL cleanup and explicit non-runtime flag',
    sameJson(mock?.cleanup, [
      { name: 'bindVertexArray', args: [null] },
      { name: 'bindTexture', args: [3553, null] },
      { name: 'depthMask', args: [true] },
      { name: 'disable', args: [3042] },
      { name: 'disable', args: [2884] },
    ])
      && Object.values(mock?.cleanupRestored ?? {}).every(Boolean),
  );

  const wiring = waterContract?.currentWebWiring;
  check(
    'wiring source identities five exact files',
    wiring?.sourceIdentities?.length === 5
      && sameJson(
        wiring.sourceIdentities.map((row) => row.path),
        [
          'gayax-web/src/server.js',
          'gayax-web/src/water-runtime-wiring.js',
          'gayax-web/src/water-runtime-assets.js',
          'gayax-web/src/worlds.js',
          'gayax-web/public/world-renderer.js',
        ],
      )
      && wiring.sourceIdentities.every((row) => (
        Number.isInteger(row.bytes)
          && Number.isInteger(row.lines)
          && /^[0-9a-f]{64}$/u.test(row.sha256)
      )),
  );
  check(
    'current HTTP route payload and renderer anchors present',
    wiring?.anchors?.length === 30
      && new Set(wiring.anchors.map((row) => row.id)).size === 30
      && wiring.anchors.every((row) => (
        Number.isInteger(row.line)
          && row.line > 0
          && /^[0-9a-f]{64}$/u.test(row.snippetSha256)
      ))
      && wiring.anchors.some((row) => row.id === 'server-water-runtime-dispatch')
      && wiring.anchors.some((row) => row.id === 'worlds-world-payload-assignment')
      && wiring.anchors.some((row) => row.id === 'renderer-draw-hook'),
  );
  check(
    'current material wiring source tokens present',
    wiring?.rendererTokenChecks?.every((row) => row.present === true)
      && wiring?.wiringTokenChecks?.every((row) => row.present === true)
      && wiring?.e133Correction?.currentRouteAndPayloadWired === true
      && wiring.e133Correction.currentMaterialRendererWired === true,
  );
  check(
    'water shader minimal boundary exact',
    wiring?.shaderBoundary?.fragmentStartLine > 0
      && wiring.shaderBoundary.fragmentEndLine
        > wiring.shaderBoundary.fragmentStartLine
      && sameJson(wiring.shaderBoundary.requiredLines, [
        'vec4 texel = texture(uTexture, vUv);',
        'outColor = vec4(texel.rgb * uDiffuse, texel.a * uOpacity);',
      ])
      && wiring.shaderBoundary.lightingInWaterShader === false
      && wiring.shaderBoundary.fogInWaterShader === false
      && wiring.shaderBoundary.reflectionInWaterShader === false
      && wiring.shaderBoundary.refractionInWaterShader === false
      && wiring.shaderBoundary.sortingInWaterShader === false
      && wiring.shaderBoundary.forbiddenStageTokens?.every(
        (row) => row.present === false,
      ),
  );
  check(
    'stale renderer-unwired metadata is not current truth',
    wiring?.staleMetadata?.staleClaimsAreCurrentTruth === false
      && wiring.staleMetadata.anchors?.length === 5
      && wiring.staleMetadata.correction.includes(
        'route, payload, fetch/decode/upload/draw',
      ),
  );
  check(
    'E133 historical snapshot and correction boundary',
    wiring?.e133Correction?.historical?.webRuntimeDerived
      ?.rendererWired === false
      && wiring.e133Correction.historical.webRuntimeDerived
        .runtimeVisibleCount === 0
      && wiring.e133Correction.historical.webRuntimeDerived
        .runtimeBlockerCount === 27
      && wiring.e133Correction.historical.runtimeIntegration
        .rendererWired === false
      && wiring.e133Correction.historical.runtimeIntegration
        .collisionWired === false
      && wiring.e133Correction.historical.runtimeIntegration
        .swimmingWired === false
      && wiring.e133Correction.historical.runtimeIntegration
        .serverWaterEntities === false
      && wiring.e133Correction.currentRealtimeGameplayWired === false
      && wiring.e133Correction.currentCollisionWired === false
      && wiring.e133Correction.currentSwimmingWired === false
      && wiring.e133Correction.currentServerWaterEntities === false
      && wiring.e133Correction.historicalSnapshotIsNotCurrentSourceTruth === true
      && wiring.e133Correction.runtimeParityStillOpen === true,
  );

  check(
    'implementation wiring truth separates material and gameplay',
    implementationContract?.wiringState
      ?.httpManifestRouteWired === true
      && implementationContract.wiringState.httpZoneRouteWired === true
      && implementationContract.wiringState.httpSceneRouteWired === true
      && implementationContract.wiringState.httpNifRouteWired === true
      && implementationContract.wiringState.httpTextureRouteWired === true
      && implementationContract.wiringState.worldPayloadWired === true
      && implementationContract.wiringState
        .rendererFetchDecodeUploadDrawWired === true
      && implementationContract.wiringState.waterShaderPresent === true
      && implementationContract.wiringState
        .currentMaterialWiringMateriallyPresent === true
      && implementationContract.wiringState
        .currentRealtimeGameplayWired === false
      && implementationContract.wiringState.currentCollisionWired === false
      && implementationContract.wiringState.currentSwimmingWired === false
      && implementationContract.wiringState.oxygenDepthMovementWired === false
      && implementationContract.wiringState.currentServerWaterEntities === false
      && implementationContract.wiringState.uvControllerEvaluationWired === false
      && implementationContract.wiringState.detailDarkStagesWired === false
      && implementationContract.wiringState
        .lightingFogReflectionRefractionWired === false
      && implementationContract.wiringState.transparentSortingWired === false
      && implementationContract.wiringState.particleEvaluationWired === false
      && implementationContract.wiringState.morphEvaluationWired === false
      && implementationContract.wiringState.browserExecutionClaimed === false
      && implementationContract.wiringState.realGpuExecutionClaimed === false
      && implementationContract.wiringState.originalClientExecutionClaimed
        === false,
  );
  check(
    'ten implementation residuals open and unique',
    implementationContract?.residuals?.length === 10
      && implementationContract.residuals.every((row) => (
        row.status === 'open'
          && row.runtimeClosed === false
          && row.acceptanceStatus === 'not-accepted'
          && row.evidenceGrade === 'C'
          && row.owner === 'unassigned'
      ))
      && sameJson(
        implementationContract.residuals.map((row) => row.id),
        [
          'E184-R01',
          'E184-R02',
          'E184-R03',
          'E184-R04',
          'E184-R05',
          'E184-R06',
          'E184-R07',
          'E184-R08',
          'E184-R09',
          'E184-R10',
        ],
      )
      && sameJson(implementationContract?.residualSummary, {
        total: 10,
        open: 10,
        closed: 0,
        runtimeClosedCount: 0,
        acceptanceStatus: 'not-accepted',
      }),
  );
  check(
    'residual evidence counts match recomputed runtime and census',
    implementationContract?.residuals?.[0]?.evidenceCounts?.controllerCount
        === 407
      && implementationContract.residuals[1].evidenceCounts.shapeCount === 188
      && implementationContract.residuals[3].evidenceCounts.shapeCount === 213
      && implementationContract.residuals[5].evidenceCounts.shapeCount === 197
      && implementationContract.residuals[5].evidenceCounts
        .rawDepthWriteShapeCount === 203
      && implementationContract.residuals[5].evidenceCounts
        .actualDepthWriteShapeCount === 6
      && implementationContract.residuals[6].evidenceCounts.nifCount === 5
      && implementationContract.residuals[6].evidenceCounts.vertexCount
        === 58097
      && implementationContract.residuals[7].evidenceCounts.totalKeyCount === 36
      && implementationContract.residuals[9].evidenceCounts.mockGlCalls === 1140,
  );
  check(
    'ten implementation requirements linked one-to-one',
    implementationContract?.implementationRequirements?.length === 10
      && new Set(
        implementationContract.implementationRequirements.map((row) => row.id),
      ).size === 10
      && implementationContract.implementationRequirements.every((row) => (
        row.status === 'open-needs-runtime-evidence'
          && row.owner === 'unassigned'
          && row.acceptanceEvidence.length >= 2
      ))
      && sameJson(
        implementationContract.implementationRequirements.map(
          (row) => row.residualId,
        ),
        implementationContract.residuals.map((row) => row.id),
      ),
  );
  check(
    'dependency order complete and monotonic',
    implementationContract?.implementationOrder?.length === 8
      && sameJson(
        implementationContract.implementationOrder.map((row) => row.order),
        [1, 2, 3, 4, 5, 6, 7, 8],
      )
      && implementationContract.implementationOrder[7].requirementIds
        .length === 10,
  );
  check(
    'six prohibited claims and six acceptance commands exact',
    implementationContract?.prohibitedClaims?.length === 6
      && new Set(
        implementationContract.prohibitedClaims.map((row) => row.id),
      ).size === 6
      && implementationContract.prohibitedClaims.every(
        (row) => row.prohibited === true,
      )
      && sameJson(
        implementationContract?.acceptanceCommands,
        [...E184_ACCEPTANCE_COMMANDS],
      ),
  );
  check(
    'evidence corrections cover E98 archive keyframe E133 runtime',
    evidence?.historicalCorrections?.length === 5
      && sameJson(
        evidence.historicalCorrections.map((row) => row.id),
        ['E184-C01', 'E184-C02', 'E184-C03', 'E184-C04', 'E184-C05'],
      )
      && evidence.historicalCorrections[1].correction.includes('103/103')
      && evidence.historicalCorrections[2].correction.includes(
        '10 exact-zero payloads and 42 repeated-constant transforms',
      ),
  );
  check(
    'evidence grades assign A facts B inference and C open runtime',
    sameJson(evidence?.grades, {
      fixedPipelineBinaryFacts: 'A',
      grsArchiveFacts: 'A',
      nativeNifAndControllerCensus: 'A',
      currentSourceWiringFacts: 'A-static-source',
      d3d8DepthEnumMapping: 'B',
      mockGpuTrace: 'B-mock-only',
      originalRuntimeAndVisualEquivalence: 'C-open',
      overall: 'C',
    })
      && evidence?.gradingPolicy?.runtimeClaim === false,
  );
  check(
    'evidence closure summary keeps gameplay and runtime open',
    evidence?.closureSummary?.fixedFunctionPipelineRawStateSubmissionClosed
        === true
      && evidence.closureSummary.factoryRegistrationClosed === true
      && evidence.closureSummary.currentGameplayCollisionSwimmingAndServerWaterClosed
        === false
      && evidence.closureSummary.particleRuntimeEvaluationClosed === false
      && evidence.closureSummary.morphRuntimeEvaluationClosed === false
      && evidence.closureSummary.uvDetailLightingSortingDepthRuntimeClosed
        === false
      && evidence.closureSummary.browserRealGpuAndOriginalClientAcceptanceClosed
        === false
      && evidence.closureSummary.runtimeClaim === false,
  );
  check(
    'cross-document totals exact',
    evidence?.totals?.primaryInputPins === 33
      && evidence.totals.supplementalWiringPins === 3
      && evidence.totals.grsMd5Matched === 103
      && evidence.totals.waterNifs === 27
      && evidence.totals.nifBlocks === 2161
      && evidence.totals.shapes === 229
      && evidence.totals.keyframeDataStatic === 52
      && evidence.totals.keyframeDataExactZero === 10
      && evidence.totals.keyframeDataRepeatedConstant === 42
      && evidence.totals.runtimeRenderedShapes === 219
      && evidence.totals.runtimeSkippedShapes === 10
      && evidence.totals.mockGlCalls === 1140
      && evidence.totals.openResiduals === 10
      && evidence.totals.implementationRequirements === 10,
  );
  check(
    'output set declares exact six schemas and excludes report',
    evidence?.outputSet?.logicalRoot === OUTPUT_LOGICAL_ROOT
      && sameJson(evidence.outputSet.files, OUTPUT_NAMES)
      && sameJson(evidence.outputSet.contentFiles, CONTENT_OUTPUT_NAMES)
      && sameJson(evidence.outputSet.schemas, OUTPUT_SCHEMAS)
      && evidence.outputSet.reportOutsideOutputSet === true
      && evidence.outputSet.files.includes('manifest.json')
      && !evidence.outputSet.files.includes(REPORT_RELATIVE_PATH),
  );
  check(
    'artifact-base metadata remains static-only across evidence and contracts',
    evidence?.staticOnly === true
      && inputPinsDocument?.staticOnly === true
      && fixedFunctionContract?.staticOnly === true
      && waterContract?.staticOnly === true
      && implementationContract?.staticOnly === true
      && evidence?.runtimeClaim === false
      && inputPinsDocument?.runtimeClaim === false
      && fixedFunctionContract?.runtimeClaim === false
      && waterContract?.runtimeClaim === false
      && implementationContract?.runtimeClaim === false,
  );

  const failed = checks.filter((row) => !row.passed);
  if (failed.length > 0) {
    throw new E184Error(
      'artifact-invariant-failed',
      JSON.stringify(failed),
    );
  }
  const uniqueIds = new Set(checks.map((row) => row.id)).size;
  requireCondition(
    uniqueIds === checks.length,
    'artifact-invariant-duplicate-id',
    `${uniqueIds}/${checks.length}`,
  );
  return {
    assertions: {
      total: checks.length,
      passed: checks.length,
      failed: 0,
      uniqueIds,
    },
    results: checks,
  };
}

export function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath.replaceAll('\\', '/'),
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function buildManifestDocument({
  files,
  invariants,
  totals,
  inputPinsDocument,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the five non-manifest E184 content artifacts by byte length, physical line count and SHA-256, record assertion identities and input digests, and exclude the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    inputPinCount: inputPinsDocument.primaryPinCount,
    inputPinsSha256: inputPinsDocument.primaryPinsSha256,
    wiringSourceCount: inputPinsDocument.supplementalWiringPinCount,
    wiringSourcesSha256:
      inputPinsDocument.supplementalWiringPinsSha256,
    assertionIds: invariants.results.map((row) => row.id),
    assertions: invariants.assertions,
    totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function verifyManifestDocument(
  manifestDocument,
  contentDocuments,
  invariants,
  totals = null,
  inputPinsDocument = null,
) {
  const mismatches = [];
  const check = (id, condition, detail = '') => {
    if (!condition) mismatches.push({ id, detail });
  };
  check(
    'manifest-metadata',
    manifestDocument?.schema === OUTPUT_SCHEMAS['manifest.json']
      && manifestDocument?.schemaVersion === SCHEMA_VERSION
      && manifestDocument?.artifact === 'manifest'
      && manifestDocument?.evidenceId === ROUND.evidenceId
      && sameJson(manifestDocument?.parentEvidenceIds, ROUND.parentEvidenceIds)
      && manifestDocument?.round === ROUND.round
      && manifestDocument?.issue === ROUND.issue
      && manifestDocument?.date === ROUND.date
      && manifestDocument?.routeKey === ROUND.routeKey
      && sameJson(manifestDocument?.routeIds, ROUND.routeIds)
      && manifestDocument?.status === ROUND.status
      && manifestDocument?.title === ROUND.title
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false
      && typeof manifestDocument?.purpose === 'string'
      && manifestDocument.purpose.length > 0,
  );
  check(
    'manifest-exact-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256'
      && manifestDocument?.report?.path === REPORT_RELATIVE_PATH
      && manifestDocument?.report?.outputSetMember === false,
  );
  const files = manifestDocument?.files ?? {};
  check(
    'manifest-self-exclusion',
    sameJson(Object.keys(files).sort(), [...CONTENT_OUTPUT_NAMES].sort())
      && files['manifest.json'] === undefined,
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    let expected;
    try {
      const text = stableJson(document);
      const buffer = Buffer.from(text, 'utf8');
      expected = {
        kind: 'content-json',
        bytes: buffer.length,
        lines: lineCount(text),
        sha256: sha256(buffer),
      };
    } catch {
      expected = null;
    }
    check(
      `manifest-file-${name}`,
      expected !== null && sameJson(files[name], expected),
    );
  }
  const pinsDocument = inputPinsDocument
    ?? contentDocuments?.['input-pins.json'];
  check(
    'manifest-input-pins',
    pinsDocument?.primaryPinCount === INPUT_PINS.length
      && pinsDocument.primaryPins?.length === INPUT_PINS.length
      && manifestDocument?.inputPinCount === INPUT_PINS.length
      && manifestDocument?.inputPinsSha256
        === sha256(stableJson(pinsDocument.primaryPins)),
  );
  check(
    'manifest-wiring-sources',
    pinsDocument?.supplementalWiringPinCount
        === SUPPLEMENTAL_WIRING_PINS.length
      && pinsDocument.supplementalWiringPins?.length
        === SUPPLEMENTAL_WIRING_PINS.length
      && manifestDocument?.wiringSourceCount
        === SUPPLEMENTAL_WIRING_PINS.length
      && manifestDocument?.wiringSourcesSha256
        === sha256(stableJson(pinsDocument.supplementalWiringPins)),
  );
  check(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions)
      && sameJson(
        manifestDocument?.assertionIds,
        invariants?.results?.map((row) => row.id),
      )
      && manifestDocument?.assertions?.total === invariants?.results?.length
      && manifestDocument?.assertions?.uniqueIds
        === manifestDocument?.assertions?.total
      && manifestDocument?.assertions?.failed === 0
      && manifestDocument?.assertions?.passed
        === manifestDocument?.assertions?.total,
  );
  const expectedTotals = totals
    ?? contentDocuments?.['evidence.json']?.totals;
  check(
    'manifest-totals',
    sameJson(manifestDocument?.totals, expectedTotals),
  );
  if (mismatches.length > 0) {
    throw new E184Error('manifest-mismatch', JSON.stringify(mismatches));
  }
  return {
    matched: true,
    contentFileCount: CONTENT_OUTPUT_NAMES.length,
    assertionCount: manifestDocument.assertions.total,
    inputPinCount: manifestDocument.inputPinCount,
    wiringSourceCount: manifestDocument.wiringSourceCount,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const supplemental = loadSupplementalWiringBufferSet(rootDirectory);
  const decompByInputId = Object.fromEntries(
    pinned.entries
      .filter((entry) => entry.pin.id.startsWith('dec-'))
      .map((entry) => [entry.pin.id, entry.text]),
  );
  const binaryAnalysis = analyzeClientBinary({
    binary: pinned.byId['client-binary'].buffer,
    decompByInputId,
  });
  const grsContracts = buildGrsPackageContracts(pinned);
  const waterTargets = loadWaterAssetTargets({
    pinned,
    grsContracts,
  });
  const nativeCensus = buildNativeNifCensus({
    targets: waterTargets,
  });
  const runtime = buildRuntimeRecomputation({
    targets: waterTargets,
    nativeCensus,
  });
  const mockGpuTrace = buildMockGpuTrace(runtime);
  const wiringContract = buildWiringContract({
    supplemental,
    assetsById: pinned.byId,
  });
  const inputPinsDocument = buildInputPinsDocument({
    pinned,
    supplemental,
  });
  const fixedFunctionContents = buildFixedFunctionPipelineDocument({
    pinned,
    binaryAnalysis,
  });
  const waterContents = buildWaterContractDocument({
    grsContracts,
    waterTargets,
    nativeCensus,
    runtime,
    mockGpuTrace,
    wiringContract,
  });
  const implementationContents = buildImplementationContract({
    wiringContract,
    nativeCensus,
  });
  const totals = buildTotals({
    pinned,
    supplemental,
    binaryAnalysis,
    grsContracts,
    nativeCensus,
    runtime,
    mockGpuTrace,
  });
  const evidence = buildEvidenceDocument({
    pinned,
    supplemental,
    fixedFunctionContents,
    waterContents,
    implementationContents,
    totals,
    inputPinsDocument,
  });
  const fixedFunctionContract = fixedFunctionContents;
  const waterContract = waterContents;
  const implementationContract = implementationContents;
  const contentDocuments = {
    'evidence.json': evidence,
    'input-pins.json': inputPinsDocument,
    'fixed-function-pipeline-contract.json': fixedFunctionContract,
    'water-nif-controller-contract.json': waterContract,
    'implementation-contract.json': implementationContract,
  };
  const invariants = verifyArtifactInvariants({
    evidence,
    inputPinsDocument,
    fixedFunctionContract,
    waterContract,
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
    totals,
    inputPinsDocument,
  });
  verifyManifestDocument(
    manifestDocument,
    contentDocuments,
    invariants,
    totals,
    inputPinsDocument,
  );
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
    inputPins: pinned.entries.map((entry) => entry.identity),
    supplementalWiringPins:
      supplemental.entries.map((entry) => entry.identity),
    totals,
    derived: {
      primaryInputPins: pinned.entries.length,
      supplementalWiringPins: supplemental.entries.length,
      grsPackages: grsContracts.totals.packageCount,
      grsEntries: grsContracts.totals.entryCount,
      targetNifs: waterTargets.targets.length,
      shapes: nativeCensus.aggregate.shapeCount,
      keyframeDataBlocks:
        nativeCensus.controllerCensus.keyframe.dataBlockCount,
      uvControllers: nativeCensus.controllerCensus.uvControllerCount,
      runtimeRenderedShapes: runtime.totals.renderedShapeCount,
      runtimeSkippedShapes: runtime.totals.skippedShapeCount,
      mockGlCalls: mockGpuTrace.totalCalls,
      wiringAnchors: wiringContract.anchors.length,
      openResiduals: implementationContents.residualSummary.open,
      assertions: invariants.assertions.total,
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
        expectedNonRegularEntryDetails: [],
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
      expectedNonRegularEntryDetails: [],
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
      expectedNonRegularEntryDetails: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  const expectedNonRegularEntryDetails = [];
  for (const entry of directoryEntries) {
    if (!OUTPUT_NAMES.includes(entry.name)) continue;
    const entryPath = path.join(outputDirectory, entry.name);
    const stat = fs.lstatSync(entryPath);
    if (stat.isSymbolicLink()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'symlink-or-junction',
      });
    } else if (stat.isDirectory()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'directory',
      });
    } else if (!stat.isFile()) {
      expectedNonRegularEntryDetails.push({
        name: entry.name,
        kind: 'non-regular',
      });
    }
  }
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: expectedNonRegularEntryDetails.map(
      (entry) => entry.name,
    ),
    expectedNonRegularEntryDetails,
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
    throw new E184Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify(shape),
    );
  }
}

function validateExpectedOutputBundle(expectedTexts, expectedBuffers) {
  for (const name of OUTPUT_NAMES) {
    requireCondition(
      typeof expectedTexts?.[name] === 'string',
      'expected-bundle-invalid',
      `${name}: expected text is missing`,
    );
    requireCondition(
      Buffer.isBuffer(expectedBuffers?.[name]),
      'expected-bundle-invalid',
      `${name}: expected buffer is missing`,
    );
    requireCondition(
      expectedBuffers[name].equals(Buffer.from(expectedTexts[name], 'utf8')),
      'expected-bundle-invalid',
      `${name}: expected text and bytes differ`,
    );
  }
}

export function verifyExpectedOutputs(
  outputDirectory,
  expectedTexts,
  expectedBuffers = null,
) {
  const resolvedExpectedBuffers = expectedBuffers ?? Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      Buffer.from(expectedTexts?.[name] ?? '', 'utf8'),
    ]),
  );
  validateExpectedOutputBundle(expectedTexts, resolvedExpectedBuffers);
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E184Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E184Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E184Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntryDetails),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E184Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    let buffer;
    try {
      buffer = fs.readFileSync(path.join(outputDirectory, name));
    } catch (error) {
      throw new E184Error(
        'output-read-failed',
        `${name}: ${error?.code ?? error?.message ?? String(error)}`,
      );
    }
    const text = buffer.toString('utf8');
    assertNoSecretPatterns(text, `readback/${name}`);
    let stable = false;
    try {
      const parsed = JSON.parse(text);
      stable = (
        stableJson(parsed) === text
        && text === expectedTexts[name]
      );
    } catch {
      stable = false;
    }
    return {
      name,
      bytes: buffer.length,
      lines: lineCount(text),
      sha256: sha256(buffer),
      matched: buffer.equals(resolvedExpectedBuffers[name]) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E184Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
    manifestSelfExcluded: true,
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

const WRITE_FAILPOINTS = Object.freeze(new Set([
  'after-stage-ready',
  'after-backup',
  'after-switch',
  'after-verify',
]));

export function writeArtifactsAtomically(
  outputDirectory,
  built,
  { failpoint = null, hooks = {} } = {},
) {
  validateExpectedOutputBundle(
    built?.expectedTexts,
    built?.expectedBuffers,
  );
  requireCondition(
    failpoint === null || WRITE_FAILPOINTS.has(failpoint),
    'unsupported-write-failpoint',
    String(failpoint),
  );
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  requireCondition(
    resolvedOutput !== parentDirectory
      && outputBaseName.length > 0
      && outputBaseName !== '.'
      && outputBaseName !== '..',
    'unsafe-output-directory',
    resolvedOutput,
  );
  const trigger = (name) => {
    const hook = hooks?.[name];
    if (hook !== undefined) {
      requireCondition(
        typeof hook === 'function',
        'invalid-write-hook',
        name,
      );
      hook();
    }
    if (failpoint === name) {
      throw new E184Error('injected-write-failure', name);
    }
  };
  const stagePrefix = '.gayax-e184-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e184-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e184-backup-',
  );
  let movedExisting = false;
  let movedStage = false;
  let committed = false;
  let rollbackFailed = false;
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
    trigger('after-stage-ready');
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
    trigger('after-backup');
    fs.renameSync(stageDirectory, resolvedOutput);
    movedStage = true;
    trigger('after-switch');
    verifyExpectedOutputs(
      resolvedOutput,
      built.expectedTexts,
      built.expectedBuffers,
    );
    trigger('after-verify');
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
      movedExisting = false;
    }
  } catch (error) {
    let rollbackError = null;
    if (movedStage && fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(resolvedOutput, stageDirectory);
        movedStage = false;
      } catch (rollbackFailure) {
        rollbackError = rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (movedExisting && !fs.existsSync(resolvedOutput)) {
      try {
        fs.renameSync(backupDirectory, resolvedOutput);
        movedExisting = false;
      } catch (rollbackFailure) {
        rollbackError ??= rollbackFailure;
        rollbackFailed = true;
      }
    }
    if (rollbackError !== null) {
      throw new E184Error(
        'atomic-rollback-failed',
        `${error?.message ?? String(error)}; rollback=${
          rollbackError?.message ?? String(rollbackError)
        }`,
      );
    }
    throw error;
  } finally {
    safeRemoveManagedDirectory(
      stageDirectory,
      parentDirectory,
      stagePrefix,
    );
    if (committed && movedExisting && !rollbackFailed) {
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
  throw new E184Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E184_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E184_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E184Error('readback-incomplete', JSON.stringify(initialShape));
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
      title: ROUND.title,
      outputSource: process.env.GAYAX_E184_OUTPUT_DIR
        ? 'environment'
        : 'default',
      assertions: built.invariants.assertions,
      assertionIds: built.manifestDocument.assertionIds,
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
      derived: built.derived,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E184Error) {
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
