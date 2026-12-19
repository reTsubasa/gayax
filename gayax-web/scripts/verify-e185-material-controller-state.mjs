#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { collectSceneLods, parseNif } from '../src/nif-format.js';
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
  'reverse-e185-material-controller-state',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-173-RR-06-RR-07-E185-材质Alpha控制器与粒子静态合同纠偏.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e185-material-controller-state';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'material-state-contract.json',
  'alpha-runtime-contract.json',
  'controller-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e185.evidence.v1',
  'material-state-contract.json': 'gayax.e185.material-state-contract.v1',
  'alpha-runtime-contract.json': 'gayax.e185.alpha-runtime-contract.v1',
  'controller-contract.json': 'gayax.e185.controller-contract.v1',
  'implementation-contract.json': 'gayax.e185.implementation-contract.v1',
  'manifest.json': 'gayax.e185.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E185',
  parentEvidenceIds: Object.freeze(['E181', 'E182', 'E160', 'E165', 'E98', 'E119']),
  round: 173,
  issue: 185,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07',
  routeIds: Object.freeze(['RR-06', 'RR-07']),
  status: 'static-contract-closed-runtime-residuals-open',
  title: 'E185 material alpha and controller static contract correction',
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
  existingE181ArtifactsModifiedByVerifier: false,
  existingE182ArtifactsModifiedByVerifier: false,
  existingE160ArtifactsModifiedByVerifier: false,
  existingE165ArtifactsModifiedByVerifier: false,
  existingE98ArtifactsModifiedByVerifier: false,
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

export class E185Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E185Error';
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
  if (!condition) throw new E185Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E185Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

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
    id: 'specials-grs',
    role: 'original TObjects specials.grs archive containing all E185 target NIFs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
    bytes: 25584414,
    lines: 88323,
    sha256: '2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2',
  }),
  Object.freeze({
    id: 'grs-source',
    role: 'current Web GRS index and archive decoder',
    path: 'gayax-web/scripts/grs.js',
    bytes: 5958,
    lines: 203,
    sha256: '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
  }),
  Object.freeze({
    id: 'nif-format',
    role: 'current Web NIF parser and scene inheritance resolver',
    path: 'gayax-web/src/nif-format.js',
    bytes: 72067,
    lines: 2412,
    sha256: '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
  }),
  Object.freeze({
    id: 'environment-mesh',
    role: 'current Web environment NIF exporter',
    path: 'gayax-web/src/environment-mesh.js',
    bytes: 38148,
    lines: 1058,
    sha256: '3c19c814ec9699172302f8e5285d137863620691f09f7c6ac123330f2166c117',
  }),
  Object.freeze({
    id: 'environment-nif-state',
    role: 'current Web environment raw NIF stencil and ZBuffer state contract',
    path: 'gayax-web/public/environment-nif-state.js',
    bytes: 24826,
    lines: 852,
    sha256: '7a8d90767f368c72f88d11c4d77e84715b28ab6e1069fe1a84e296ae9fa15bcf',
  }),
  Object.freeze({
    id: 'world-renderer',
    role: 'current Web environment renderer and primitive admission',
    path: 'gayax-web/public/world-renderer.js',
    bytes: 597457,
    lines: 18905,
    sha256: '60631214f8f69d94ad415d60e8281bba9ca1e613b979cdd09cef5cb8a7422d79',
  }),
  Object.freeze({
    id: 'nif-controller-runtime',
    role: 'current Web runtime controller sampling implementation',
    path: 'gayax-web/public/nif-controller-runtime.js',
    bytes: 23814,
    lines: 771,
    sha256: '5517b5f0bc958f14129876417585c83d2dfc98d708704d9a509490dd67b61028',
  }),
  Object.freeze({
    id: 'appearance-mesh',
    role: 'current Web equipment-only controller exporter',
    path: 'gayax-web/src/appearance-mesh.js',
    bytes: 21796,
    lines: 662,
    sha256: '4f49cc9047b091c431297ceb9ef311dba003c600b665a35780cbc6c32c67f756',
  }),
  Object.freeze({
    id: 'portal1-particle-contract',
    role: 'prior portal_1 candidate particle-layout reference',
    path: 'gayax-web/src/portal1-particle-contract.js',
    bytes: 107717,
    lines: 3234,
    sha256: '37a6fd652a2e8da5f5f71f34bfd416efc05155a4f0d995d0005763ba055deace',
  }),
  Object.freeze({
    id: 'e181-report',
    role: 'E181 map scatter export gap and NIF material contract report',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-20-167-RR-07-U06-RR-07-U03-RR-06-U06-E181-map-scatter-export-gap-and-material-contract.md',
    bytes: 15200,
    lines: 139,
    sha256: '7a51ff9bf8e87e243aa6ce935365e5ccb0360720dd905c6cb9036cbc3eef80ad',
  }),
  Object.freeze({
    id: 'e181-nif-contract',
    role: 'E181 frozen NIF visibility and material contract',
    path: 'gayax-web/output/reverse-e181-map-scatter-export-gap/nif-visibility-material-contract.json',
    bytes: 916490,
    lines: 32882,
    sha256: 'a2447faa87de1d91bf6bface572efe9d804b850aaf0872ce16c050ca4830cc10',
  }),
  Object.freeze({
    id: 'e181-implementation',
    role: 'E181 frozen implementation contract',
    path: 'gayax-web/output/reverse-e181-map-scatter-export-gap/implementation-contract.json',
    bytes: 22975,
    lines: 600,
    sha256: '8ea01d0a4d5a906d74f5622dba2d1ab8bfa50cdf3b2ec0cd9c2307c6f0f8fd95',
  }),
  Object.freeze({
    id: 'e182-report',
    role: 'E182 NIF descriptor and terrain residual contract report',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-20-168-RR-06-RR-07-RR-02-E182-原版NIF描述符与地形残余合同收口.md',
    bytes: 24382,
    lines: 352,
    sha256: '639f2ca84e0783c3fc2aa175003a2dd259cddd41d1bd7973884601c1c57a0637',
  }),
  Object.freeze({
    id: 'e182-binary-contract',
    role: 'E182 frozen binary state contract',
    path: 'gayax-web/output/reverse-e182-building-terrain-nif-state/binary-state-contract.json',
    bytes: 147534,
    lines: 4784,
    sha256: '8c3e5681cfbe136a1573745dda6e5ad426de98ba7e50a31103a3601ef223bd06',
  }),
  Object.freeze({
    id: 'e182-implementation',
    role: 'E182 frozen implementation contract',
    path: 'gayax-web/output/reverse-e182-building-terrain-nif-state/implementation-contract.json',
    bytes: 15837,
    lines: 367,
    sha256: '6cd969e27407abe7af1e00e87b3c81271afcded0d7739ff3d617aba48f35a51b',
  }),
  Object.freeze({
    id: 'e160-report',
    role: 'E160 fixed-function material stage and NIF state report',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-137-RR-06-RR-07-RR-02-E160-固定函数地面材质阶段与完整NIF状态静态闭环.md',
    bytes: 13456,
    lines: 212,
    sha256: 'c01f307a0c40310f4d8328a3e03cca1dc2310288089099e4d868c05f2fa2823a',
  }),
  Object.freeze({
    id: 'e160-residuals',
    role: 'E160 frozen open residual register',
    path: 'gayax-web/output/reverse-e160-fixed-function-material-state/residuals.json',
    bytes: 4974,
    lines: 123,
    sha256: 'cbcf57fd21f7c532e5e8f18ae0f1bbafa0ccc65df2b04f033450d2ac5f8fdbc6',
  }),
  Object.freeze({
    id: 'e165-residual-register',
    role: 'E165 portal runtime residual register',
    path: 'gayax-web/output/e165-reverse-portal-gate-matrix/e165-residual-register.json',
    bytes: 18790,
    lines: 663,
    sha256: '5abe695196615192bb9764cafdb62466500bf5b46c5c2a7a4e331fcc9d729755',
  }),
  Object.freeze({
    id: 'e98-controllers',
    role: 'E98 controller corpus including portal-family keyframe and particle values',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/controllers.json',
    bytes: 58618,
    lines: 2102,
    sha256: '4f0c1d717606765190f8fe9f83482bc4975fdf2d2f1e56b6113bae761f12d4da',
  }),
  Object.freeze({
    id: 'e98-fixed-pipeline',
    role: 'E98 fixed-function alpha, stencil and material source contract',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/fixed-pipeline.json',
    bytes: 15341,
    lines: 574,
    sha256: '1101154488d224018da2302231acad026e691f6f9e486c23ba29bae565321a3f',
  }),
  Object.freeze({
    id: 'e119-d3d-contract',
    role: 'E119 D3D8 raw-state submission contract',
    path: 'gayax-web/output/reverse-e119-renderer-state-static/d3d-state-contract.json',
    bytes: 90564,
    lines: 2716,
    sha256: '655de1e89d8111af8433351dce7ff669126daad87d7a19723aab62c7b1086eb1',
  }),
  Object.freeze({
    id: 'e119-residual-resolution',
    role: 'E119 runtime residual disposition register',
    path: 'gayax-web/output/reverse-e119-renderer-state-static/residual-resolution.json',
    bytes: 15520,
    lines: 446,
    sha256: '24495d33b34a5c44735404681e64edc05ca28e63ba5749ebedd0f723c768c394',
  }),
  Object.freeze({
    id: 'uv-disasm',
    role: 'E98 pinned UV controller disassembly evidence',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-disasm/uv-controller.txt',
    bytes: 48439,
    lines: 679,
    sha256: '2707e7282a84d5b8c60c615b36c646f388c8669f8b1e58a9d0ab5a6361e8af92',
  }),
  Object.freeze({
    id: 'time-disasm',
    role: 'E98 pinned time controller disassembly evidence',
    path: 'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-disasm/time-controller.txt',
    bytes: 16190,
    lines: 212,
    sha256: '61c612763e300ba9c6dd59f9611f53d33260598d38b7bf45fb437ac9e4a24cb0',
  }),
  Object.freeze({
    id: 'ghidra-00610850',
    role: 'Ghidra decompilation for FUN_00610850 alpha state submission',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00610850__FUN_00610850.c',
    bytes: 2181,
    lines: 59,
    sha256: '628ed9bd1d5fda2fca576cc43b299cc4a913b3d66a3e92f425e88f47c45e1613',
  }),
  Object.freeze({
    id: 'ghidra-00610620',
    role: 'Ghidra decompilation for FUN_00610620 fixed property submission',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00610620__FUN_00610620.c',
    bytes: 1702,
    lines: 50,
    sha256: 'b0ad04df4e3400766603f787591da4fd144df52517e0ebf9e2199dd82d0d932f',
  }),
  Object.freeze({
    id: 'ghidra-00611010',
    role: 'Ghidra decompilation for FUN_00611010 stencil and cull state submission',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00611010__FUN_00611010.c',
    bytes: 2186,
    lines: 57,
    sha256: '2e936e67183c87438469d37412e8f48bd20098a7b7934669fafeaa7a58d0cd2f',
  }),
  Object.freeze({
    id: 'ghidra-00613f70',
    role: 'Ghidra decompilation for FUN_00613f70 lighting and material-source selection',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-renderer-range/gayax.bin__00613f70__FUN_00613f70.c',
    bytes: 4162,
    lines: 121,
    sha256: 'ab2405bb64c343a3009691876d364556c48479069fc1c11b05ab6e3b44cbe533',
  }),
  Object.freeze({
    id: 'ghidra-00619c10',
    role: 'Ghidra decompilation for FUN_00619c10 lighting/material object copy',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-lighting/gayax.bin__00619c10__FUN_00619c10.c',
    bytes: 1194,
    lines: 40,
    sha256: 'e7cb3e4744fa3a5a2b432828c0f690d04c6164167f1a097d9254e1511facae8b',
  }),
  Object.freeze({
    id: 'ghidra-00619e00',
    role: 'Ghidra decompilation for FUN_00619e00 lighting object allocation and update',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-lighting/gayax.bin__00619e00__FUN_00619e00.c',
    bytes: 824,
    lines: 37,
    sha256: 'ed512ed30d8363fb1648c1be9c1b393476a113754b8954633da0107d5dd25da3',
  }),
  Object.freeze({
    id: 'ghidra-00619e60',
    role: 'Ghidra decompilation for FUN_00619e60 lighting object submission',
    path:
      'gayax-web/output/reverse-e98-modern-nif-pipeline/ghidra-lighting/gayax.bin__00619e60__FUN_00619e60.c',
    bytes: 323,
    lines: 15,
    sha256: '093820cd8115f6ff05da0f45d38044fc719a0087867a11d389304b02a4d12d12',
  }),
]);

export const CLIENT_BINARY_PIN = INPUT_PINS.find(
  (pin) => pin.id === 'client-binary',
);
export const SPECIALS_GRS_PIN = INPUT_PINS.find(
  (pin) => pin.id === 'specials-grs',
);

function resolvePinnedPath(rootDirectory, relativePath) {
  return path.join(rootDirectory, ...relativePath.split('/'));
}

function readPinnedFile(rootDirectory, pin) {
  const absolutePath = resolvePinnedPath(rootDirectory, pin.path);
  let buffer;
  try {
    buffer = fs.readFileSync(absolutePath);
  } catch (error) {
    throw new E185Error(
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
    throw new E185Error(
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

function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const entries = INPUT_PINS.map((pin) => readPinnedFile(rootDirectory, pin));
  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.pin.id, entry])),
  };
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

export const ALPHA_STATE_INDEX_TABLE = Object.freeze([
  2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11,
]);
export const ALPHA_TEST_FUNCTION_TABLE = Object.freeze([8, 2, 3, 4, 5, 6, 7, 1]);
export const STENCIL_TABLE_A = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
export const STENCIL_TABLE_B = Object.freeze([1, 2, 3, 4, 5, 6]);
export const CULL_TABLE_C = Object.freeze([2, 3, 2, 3, 3, 2, 1, 1]);
export const Z_FUNCTION_TABLE = Object.freeze([8, 2, 3, 4, 5, 6, 7, 1]);

export const BINARY_FUNCTION_SPECS = Object.freeze([
  Object.freeze({
    id: 'FUN_00610850',
    virtualAddress: 0x00610850,
    prefixBytes: 32,
    prefixSha256: 'a0d3eb53bc3d8cd2c3a753c537d150686c9060e1c4d107b91ccae9ab65089598',
    ghidraPinId: 'ghidra-00610850',
    markers: Object.freeze([
      'function: FUN_00610850',
      'param_1 + 0x13c',
      'param_1 + 0x2c4',
      'param_1 + 0xe8',
      'param_1 + 0x114',
      'param_2 + 0x14',
      'param_2 + 0x18',
      '0x1b',
      '0x13',
      '0x14',
      '0xf',
      '0x19',
      '0x18',
    ]),
    forbiddenMarkers: Object.freeze(['0x2000']),
  }),
  Object.freeze({
    id: 'FUN_00610620',
    virtualAddress: 0x00610620,
    prefixBytes: 32,
    prefixSha256: 'e9e01579817023703a5dff9a5dc4259ae63b8347f7579bbbb5d6671558417caf',
    ghidraPinId: 'ghidra-00610620',
    markers: Object.freeze([
      'function: FUN_00610620',
      'FUN_00610850',
      '0xe,',
      '0x1c8',
      '0x17',
      'FUN_00611010',
      'FUN_00619e00',
      'FUN_00619e60',
      'param_2 + 0x34',
      'uVar2 = 8',
    ]),
    forbiddenMarkers: Object.freeze([]),
  }),
  Object.freeze({
    id: 'FUN_00611010',
    virtualAddress: 0x00611010,
    prefixBytes: 32,
    prefixSha256: '7acc6ec219a5dfce433342d4991225dd91ad4af94a89a2e6ab1e2e26f99797cd',
    ghidraPinId: 'ghidra-00611010',
    markers: Object.freeze([
      'function: FUN_00611010',
      'param_1 + 0x194',
      'param_1 + 0x1b4',
      'param_2 + 0x34) * 2',
      '0x16',
      '0x34',
      '0x35',
      '0x36',
      '0x37',
      '0x38',
      '0x39',
      '0x3a',
    ]),
    forbiddenMarkers: Object.freeze([]),
  }),
  Object.freeze({
    id: 'FUN_00613f70',
    virtualAddress: 0x00613f70,
    prefixBytes: 32,
    prefixSha256: 'afc625aeb1c86c974198c989759c580541ece6c39d1e5460012c57c978bceb37',
    ghidraPinId: 'ghidra-00613f70',
    markers: Object.freeze([
      'function: FUN_00613f70',
      '0x89',
      '0x91',
      '0x93',
      '0x94',
      'FUN_00614360',
      'param_1 + 0x44',
      'param_1 + 0x45',
    ]),
    forbiddenMarkers: Object.freeze([]),
  }),
  Object.freeze({
    id: 'FUN_00619c10',
    virtualAddress: 0x00619c10,
    prefixBytes: 32,
    prefixSha256: 'dbcdad1fbf948827573714d796a2fc0efc5b0e7239e68756cebbec67b4cd3b03',
    ghidraPinId: 'ghidra-00619c10',
    markers: Object.freeze([
      'function: FUN_00619c10',
      'param_2 + 0x40',
      'param_2 + 0x44',
      'param_2 + 0x48',
      'param_2 + 0x4c',
      'param_2 + 0x50',
      'param_2 + 0x54',
      'return 1',
    ]),
    forbiddenMarkers: Object.freeze([]),
  }),
  Object.freeze({
    id: 'FUN_00619e00',
    virtualAddress: 0x00619e00,
    prefixBytes: 32,
    prefixSha256: '779cac71a13b267179a636c015a3beda6f706ca1ec2db9a2eaae054e690e0aa7',
    ghidraPinId: 'ghidra-00619e00',
    markers: Object.freeze([
      'function: FUN_00619e00',
      'operator_new(0x48)',
      'FUN_00619c10',
      'param_1 + 8',
    ]),
    forbiddenMarkers: Object.freeze([]),
  }),
  Object.freeze({
    id: 'FUN_00619e60',
    virtualAddress: 0x00619e60,
    prefixBytes: 32,
    prefixSha256: 'f5cf0949d3b172e272c7baf6a69f7ad5eef276552b5e3e8f3d5e8c091e09a9e3',
    ghidraPinId: 'ghidra-00619e60',
    markers: Object.freeze([
      'function: FUN_00619e60',
      'param_1 + 0xc',
      '(*param_2 + 0xa8)',
      'param_1 + 8',
    ]),
    forbiddenMarkers: Object.freeze([]),
  }),
]);

export const DIRECT_CALL_SPECS = Object.freeze([
  Object.freeze({
    siteVirtualAddress: 0x006089db,
    bytesHex: 'e8407c0000',
    targetVirtualAddress: 0x00610620,
  }),
  Object.freeze({
    siteVirtualAddress: 0x00610665,
    bytesHex: 'e8e6010000',
    targetVirtualAddress: 0x00610850,
  }),
  Object.freeze({
    siteVirtualAddress: 0x006107a1,
    bytesHex: 'e86a080000',
    targetVirtualAddress: 0x00611010,
  }),
  Object.freeze({
    siteVirtualAddress: 0x006107b2,
    bytesHex: 'e849960000',
    targetVirtualAddress: 0x00619e00,
  }),
  Object.freeze({
    siteVirtualAddress: 0x006107bd,
    bytesHex: 'e89e960000',
    targetVirtualAddress: 0x00619e60,
  }),
]);

export const ADDITIONAL_CODE_ANCHOR_SPECS = Object.freeze([
  Object.freeze({
    id: 'uv-runtime-entry',
    virtualAddress: 0x005f7dd0,
    prefixBytes: 32,
    prefixSha256: 'b70ef85699dedbd50930291a34c9e3dbed3f48957a70e1ea31ad4481e942c456',
  }),
  Object.freeze({
    id: 'uv-key-interpolator',
    virtualAddress: 0x005dcff0,
    prefixBytes: 32,
    prefixSha256: '25451f9d1f2e0c53189043b584335a79d4f5ffa9c4a433214fca4fc4f3424183',
  }),
  Object.freeze({
    id: 'uv-transform-consumer',
    virtualAddress: 0x005bf9d0,
    prefixBytes: 32,
    prefixSha256: '99aa898f31e5da56b9ac1f98079cf69c3d49cd71c4c6f4afe20b614dd49c873b',
  }),
]);

export const UV_DISASM_MARKERS = Object.freeze([
  '005f7dd0: SUB ESP,0x24',
  '005f7e21: CALL 0x005dcff0',
  '005f7e54: CALL 0x005dcff0',
  '005f7e87: CALL 0x005dcff0',
  '005f7eba: CALL 0x005dcff0',
  '005f7ef4: CALL 0x005bf9d0',
]);

export const TIME_DISASM_MARKERS = Object.freeze([
  '005c0900..005c0b20',
  '005c0a10: FLD float ptr [0x0067dac4]',
  '005c0a68: FMUL float ptr [ESI + 0xc]',
  '005c0ab6: CMP dword ptr [0x0080ac38],ECX',
]);

export function analyzeClientBinary(binaryEntry, pinned) {
  const buffer = binaryEntry.buffer;
  const parsed = parsePe32(buffer);
  requireCondition(
    parsed.machine === 0x014c
      && parsed.sectionCount === 5
      && parsed.optionalMagic === 0x010b
      && parsed.imageBase === 0x00400000
      && parsed.entryPointVa === 0x00595bd0
      && parsed.sizeOfImage === 0x004d2000
      && parsed.sections.map((section) => section.name).join(',')
        === '.text,.rdata,.data,.data1,.rsrc',
    'binary-identity-mismatch',
    JSON.stringify(parsed),
  );
  const functions = BINARY_FUNCTION_SPECS.map((spec) => {
    const { offset, bytes } = binarySlice(
      buffer,
      parsed,
      spec.virtualAddress,
      spec.prefixBytes,
    );
    const actualSha = sha256(bytes);
    requireCondition(
      actualSha === spec.prefixSha256,
      'binary-anchor-mismatch',
      `${spec.id}: prefix sha ${actualSha} != ${spec.prefixSha256}`,
    );
    const ghidraEntry = pinned.byId[spec.ghidraPinId];
    requireCondition(
      ghidraEntry !== undefined,
      'input-missing',
      `missing Ghidra pin ${spec.ghidraPinId}`,
    );
    const missingMarkers = spec.markers.filter(
      (marker) => !ghidraEntry.text.includes(marker),
    );
    const forbiddenMarkersPresent = spec.forbiddenMarkers.filter(
      (marker) => ghidraEntry.text.includes(marker),
    );
    requireCondition(
      missingMarkers.length === 0 && forbiddenMarkersPresent.length === 0,
      'binary-anchor-mismatch',
      JSON.stringify({ id: spec.id, missingMarkers, forbiddenMarkersPresent }),
    );
    return {
      id: spec.id,
      virtualAddress: hex32(spec.virtualAddress),
      fileOffset: offset,
      fileOffsetHex: hex32(offset),
      prefixBytes: spec.prefixBytes,
      prefixHex: bytes.toString('hex'),
      prefixSha256: actualSha,
      ghidraPath: ghidraEntry.pin.path,
      ghidraSha256: ghidraEntry.identity.sha256,
      markers: [...spec.markers],
      forbiddenMarkersChecked: [...spec.forbiddenMarkers],
      matched: true,
    };
  });
  const directCalls = DIRECT_CALL_SPECS.map((spec) => {
    const resolved = resolveDirectCall(buffer, parsed, spec.siteVirtualAddress);
    requireCondition(
      resolved.bytesHex === spec.bytesHex
        && resolved.targetVirtualAddress === spec.targetVirtualAddress,
      'binary-anchor-mismatch',
      JSON.stringify({ spec, resolved }),
    );
    return {
      siteVirtualAddress: hex32(spec.siteVirtualAddress),
      fileOffset: resolved.fileOffset,
      fileOffsetHex: hex32(resolved.fileOffset),
      bytesHex: resolved.bytesHex,
      targetVirtualAddress: hex32(resolved.targetVirtualAddress),
      matched: true,
    };
  });
  const additionalCodeAnchors = ADDITIONAL_CODE_ANCHOR_SPECS.map((spec) => {
    const { offset, bytes } = binarySlice(
      buffer,
      parsed,
      spec.virtualAddress,
      spec.prefixBytes,
    );
    const actualSha = sha256(bytes);
    requireCondition(
      actualSha === spec.prefixSha256,
      'binary-anchor-mismatch',
      `${spec.id}: prefix sha ${actualSha} != ${spec.prefixSha256}`,
    );
    return {
      id: spec.id,
      virtualAddress: hex32(spec.virtualAddress),
      fileOffset: offset,
      fileOffsetHex: hex32(offset),
      prefixBytes: spec.prefixBytes,
      prefixHex: bytes.toString('hex'),
      prefixSha256: actualSha,
      matched: true,
    };
  });
  const uvDisasmEntry = pinned.byId['uv-disasm'];
  const timeDisasmEntry = pinned.byId['time-disasm'];
  const uvMissing = UV_DISASM_MARKERS.filter(
    (marker) => !uvDisasmEntry.text.includes(marker),
  );
  const timeMissing = TIME_DISASM_MARKERS.filter(
    (marker) => !timeDisasmEntry.text.includes(marker),
  );
  requireCondition(
    uvMissing.length === 0 && timeMissing.length === 0,
    'binary-anchor-mismatch',
    JSON.stringify({ uvMissing, timeMissing }),
  );
  return {
    binary: {
      path: binaryEntry.pin.path,
      bytes: buffer.length,
      sha256: sha256(buffer),
      pe: {
        peOffset: parsed.peOffset,
        machine: hex32(parsed.machine),
        sectionCount: parsed.sectionCount,
        optionalMagic: hex32(parsed.optionalMagic),
        entryPointRva: hex32(parsed.entryPointRva),
        entryPointVa: hex32(parsed.entryPointVa),
        imageBase: hex32(parsed.imageBase),
        sizeOfImage: hex32(parsed.sizeOfImage),
        sections: parsed.sections.map((section) => ({
          name: section.name,
          virtualAddress: section.virtualAddress,
          virtualSize: section.virtualSize,
          pointerToRawData: section.pointerToRawData,
          sizeOfRawData: section.sizeOfRawData,
        })),
      },
    },
    functions,
    directCalls,
    additionalCodeAnchors,
    tables: {
      alphaStateIndexTable: [...ALPHA_STATE_INDEX_TABLE],
      alphaTestFunctionTable: [...ALPHA_TEST_FUNCTION_TABLE],
      stencilTableA: [...STENCIL_TABLE_A],
      stencilTableB: [...STENCIL_TABLE_B],
      cullTableC: [...CULL_TABLE_C],
      zFunctionTable: [...Z_FUNCTION_TABLE],
    },
    uvDisasm: {
      path: uvDisasmEntry.pin.path,
      sha256: uvDisasmEntry.identity.sha256,
      markers: [...UV_DISASM_MARKERS],
      allMarkersMatched: true,
    },
    timeDisasm: {
      path: timeDisasmEntry.pin.path,
      sha256: timeDisasmEntry.identity.sha256,
      markers: [...TIME_DISASM_MARKERS],
      allMarkersMatched: true,
    },
  };
}

export function verifyClientBinary(rootDirectory = REPO_ROOT) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  return analyzeClientBinary(pinned.byId['client-binary'], pinned);
}

const NIF_PARSE_OPTIONS = Object.freeze({
  extraBlockTypes: [
    'NiUVController',
    'NiUVData',
    'NiKeyframeController',
    'NiRotatingParticles',
  ],
  parsedExtraBlockTypes: [
    'NiUVController',
    'NiUVData',
    'NiKeyframeController',
    'NiRotatingParticles',
    'NiRotatingParticlesData',
  ],
});

const TARGET_NIF_SPECS = Object.freeze([
  Object.freeze({ name: 'ge_bearskin.NIF', e181TargetId: 20 }),
  Object.freeze({ name: 'ge_bearskin02.NIF', e181TargetId: 21 }),
  Object.freeze({ name: 'es_firecol.NIF', e181TargetId: 33 }),
  Object.freeze({ name: 'el_dg_obj01.NIF', e181TargetId: 69 }),
  Object.freeze({ name: 'el_dg_obj04.NIF', e181TargetId: 72 }),
  Object.freeze({ name: 'el_dg_obj05.NIF', e181TargetId: 73 }),
  Object.freeze({ name: 'el_dg_obj06.NIF', e181TargetId: 74 }),
]);

class PayloadReader {
  constructor(buffer, blockIndex, blockType) {
    this.buffer = buffer;
    this.offset = 0;
    this.blockIndex = blockIndex;
    this.blockType = blockType;
  }

  need(length, label) {
    requireCondition(
      Number.isInteger(length)
        && length >= 0
        && this.offset + length <= this.buffer.length,
      'nif-contract-mismatch',
      `${this.blockType}#${this.blockIndex} ${label} truncated at ${this.offset}`,
    );
  }

  u8(label) {
    this.need(1, label);
    return this.buffer.readUInt8(this.offset++);
  }

  bool(label) {
    const value = this.u8(label);
    requireCondition(
      value === 0 || value === 1,
      'nif-contract-mismatch',
      `${this.blockType}#${this.blockIndex} ${label}=${value}`,
    );
    return value === 1;
  }

  u16(label) {
    this.need(2, label);
    const value = this.buffer.readUInt16LE(this.offset);
    this.offset += 2;
    return value;
  }

  i16(label) {
    this.need(2, label);
    const value = this.buffer.readInt16LE(this.offset);
    this.offset += 2;
    return value;
  }

  u32(label) {
    this.need(4, label);
    const value = this.buffer.readUInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  i32(label) {
    this.need(4, label);
    const value = this.buffer.readInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  f32(label) {
    this.need(4, label);
    const value = this.buffer.readFloatLE(this.offset);
    this.offset += 4;
    return value;
  }

  string(label) {
    const length = this.u32(`${label}.length`);
    this.need(length, label);
    const value = this.buffer.toString('latin1', this.offset, this.offset + length);
    this.offset += length;
    return value;
  }

  vec3(label) {
    return [this.f32(`${label}[0]`), this.f32(`${label}[1]`), this.f32(`${label}[2]`)];
  }

  expectEnd() {
    requireCondition(
      this.offset === this.buffer.length,
      'nif-contract-mismatch',
      `${this.blockType}#${this.blockIndex} consumed ${this.offset}/${this.buffer.length}`,
    );
  }
}

function objectNetHeader(reader) {
  const name = reader.string('name');
  const extraDataRef = reader.i32('extraDataRef');
  const controllerRef = reader.i32('controllerRef');
  return { name, extraDataRef, controllerRef };
}

function parseObjectNetPropertyPayload(block) {
  const reader = new PayloadReader(
    block.payload,
    block.index,
    block.type,
  );
  const base = objectNetHeader(reader);
  if (block.type === 'NiAlphaProperty') {
    const flags = reader.u16('flags');
    const threshold = reader.u8('threshold');
    reader.expectEnd();
    return {
      ...base,
      flags,
      threshold,
      decoded: {
        blend: (flags & 0x0001) !== 0,
        sourceBlend: (flags >> 1) & 0x000f,
        destinationBlend: (flags >> 5) & 0x000f,
        test: (flags & 0x0200) !== 0,
        testFunction: (flags >> 10) & 0x0007,
        noSorter: (flags & 0x2000) !== 0,
      },
    };
  }
  if (block.type === 'NiMaterialProperty') {
    const flags = reader.u16('flags');
    const ambient = reader.vec3('ambient');
    const diffuse = reader.vec3('diffuse');
    const specular = reader.vec3('specular');
    const emissive = reader.vec3('emissive');
    const glossiness = reader.f32('glossiness');
    const alpha = reader.f32('alpha');
    reader.expectEnd();
    return {
      ...base,
      flags,
      ambient,
      diffuse,
      specular,
      emissive,
      glossiness,
      alpha,
    };
  }
  if (block.type === 'NiZBufferProperty') {
    const flags = reader.u16('flags');
    const functionCode = reader.u32('function');
    reader.expectEnd();
    return {
      ...base,
      flags,
      function: functionCode,
      decoded: {
        test: (flags & 0x0001) !== 0,
        write: (flags & 0x0002) !== 0,
        inlineFunction: (flags >> 2) & 0x0007,
      },
    };
  }
  if (block.type === 'NiVertexColorProperty') {
    const flags = reader.u16('flags');
    const vertexMode = reader.u32('vertexMode');
    const lightingMode = reader.u32('lightingMode');
    reader.expectEnd();
    return {
      ...base,
      flags,
      vertexMode,
      lightingMode,
    };
  }
  if (block.type === 'NiStencilProperty') {
    const flags = reader.u16('flags');
    const enabled = reader.bool('enabled');
    const testFunction = reader.u32('testFunction');
    const reference = reader.u32('reference');
    const mask = reader.u32('mask');
    const failAction = reader.u32('failAction');
    const zFailAction = reader.u32('zFailAction');
    const passAction = reader.u32('passAction');
    const drawMode = reader.u32('drawMode');
    reader.expectEnd();
    return {
      ...base,
      flags,
      enabled,
      testFunction,
      reference,
      mask,
      failAction,
      zFailAction,
      passAction,
      drawMode,
      doubleSided: drawMode === 3,
    };
  }
  if (block.type === 'NiTexturingProperty') {
    const flags = reader.u16('flags');
    const applyMode = reader.u32('applyMode');
    const textureCount = reader.u32('textureCount');
    const names = ['base', 'dark', 'detail', 'gloss', 'glow', 'bump'];
    const slots = [];
    for (let index = 0; index < textureCount; index += 1) {
      const slotName = names[index] ?? `decal${index - 6}`;
      if (!reader.bool(`${slotName}.present`)) continue;
      const sourceRef = reader.i32(`${slotName}.sourceRef`);
      const clampMode = reader.u32(`${slotName}.clampMode`);
      const filterMode = reader.u32(`${slotName}.filterMode`);
      const uvSet = reader.u32(`${slotName}.uvSet`);
      const ps2L = reader.i16(`${slotName}.ps2L`);
      const ps2K = reader.i16(`${slotName}.ps2K`);
      const slot = {
        slot: slotName,
        sourceRef,
        clampMode,
        filterMode,
        uvSet,
        ps2L,
        ps2K,
      };
      if (slotName === 'bump') {
        slot.bumpLumaScale = reader.f32('bump.lumaScale');
        slot.bumpLumaOffset = reader.f32('bump.lumaOffset');
        slot.bumpMatrix = [
          reader.f32('bump.matrix[0]'),
          reader.f32('bump.matrix[1]'),
          reader.f32('bump.matrix[2]'),
          reader.f32('bump.matrix[3]'),
        ];
      }
      slots.push(slot);
    }
    reader.expectEnd();
    return {
      ...base,
      flags,
      applyMode,
      textureCount,
      slots,
    };
  }
  reader.expectEnd();
  return { ...base };
}

function blockPayloadIdentity(decoded, block) {
  const typeLength = decoded.readUInt32LE(block.offset);
  const payloadOffset = block.offset + 4 + typeLength;
  requireCondition(
    payloadOffset >= block.offset && payloadOffset <= block.endOffset,
    'nif-contract-mismatch',
    `block #${block.index} invalid payload offset`,
  );
  const raw = decoded.subarray(block.offset, block.endOffset);
  const payload = decoded.subarray(payloadOffset, block.endOffset);
  return {
    blockIndex: block.index,
    type: block.type,
    rawOffset: block.offset,
    rawEndOffset: block.endOffset,
    rawBytes: raw.length,
    rawSha256: sha256(raw),
    typeLengthBytes: typeLength,
    payloadOffset,
    payloadBytes: payload.length,
    payloadSha256: sha256(payload),
    payloadHex: payload.length <= 64 ? payload.toString('hex') : null,
    payloadBuffer: payload,
  };
}

function plainBlockIdentity(row) {
  const {
    payloadBuffer,
    ...rest
  } = row;
  return rest;
}

function parseUvDataPayload(payload, blockIndex) {
  const reader = new PayloadReader(payload, blockIndex, 'NiUVData');
  const groups = [];
  let nonEmpty = 0;
  let totalKeys = 0;
  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const keyCount = reader.u32(`group[${groupIndex}].keyCount`);
    if (keyCount === 0) {
      groups.push({
        index: groupIndex,
        keyCount: 0,
        interpolation: null,
        interpolationKind: 'empty',
        keys: [],
      });
      continue;
    }
    nonEmpty += 1;
    const interpolation = reader.u32(`group[${groupIndex}].interpolation`);
    requireCondition(
      interpolation === 2,
      'nif-contract-mismatch',
      `unexpected UV interpolation ${interpolation}`,
    );
    const keys = Array.from({ length: keyCount }, (_, keyIndex) => {
      const key = [
        reader.f32(`group[${groupIndex}].key[${keyIndex}][0]`),
        reader.f32(`group[${groupIndex}].key[${keyIndex}][1]`),
        reader.f32(`group[${groupIndex}].key[${keyIndex}][2]`),
        reader.f32(`group[${groupIndex}].key[${keyIndex}][3]`),
      ];
      requireCondition(
        key.every(Number.isFinite),
        'nif-contract-mismatch',
        `non-finite UV key in block #${blockIndex}`,
      );
      return key;
    });
    totalKeys += keyCount;
    groups.push({
      index: groupIndex,
      keyCount,
      interpolation,
      interpolationKind: 'quadratic',
      keys,
    });
  }
  reader.expectEnd();
  return {
    keyGroupCount: groups.length,
    nonEmptyKeyGroupCount: nonEmpty,
    totalKeyCount: totalKeys,
    groups,
  };
}

function parseControllerHeaderPayload(payload, blockIndex, type, includeUvFields) {
  const reader = new PayloadReader(payload, blockIndex, type);
  const header = {
    nextControllerRef: reader.i32('nextControllerRef'),
    flags: reader.u16('flags'),
    frequency: reader.f32('frequency'),
    phase: reader.f32('phase'),
    startTime: reader.f32('startTime'),
    endTime: reader.f32('endTime'),
    targetRef: reader.i32('targetRef'),
  };
  if (includeUvFields) {
    header.uvFlags = reader.u16('uvFlags');
  }
  header.dataRef = reader.i32('dataRef');
  reader.expectEnd();
  return header;
}

function parseKeyframeDataPayload(payload, blockIndex) {
  const reader = new PayloadReader(payload, blockIndex, 'NiKeyframeData');
  const rotationKeyCount = reader.u32('rotationKeyCount');
  const translationKeyCount = reader.u32('translationKeyCount');
  const scaleKeyCount = reader.u32('scaleKeyCount');
  reader.expectEnd();
  return {
    payloadBytes: payload.length,
    payloadHex: payload.toString('hex'),
    rotationKeyCount,
    translationKeyCount,
    scaleKeyCount,
    allZero: payload.every((byte) => byte === 0),
    nonEmptyKeyCount:
      rotationKeyCount + translationKeyCount + scaleKeyCount,
    borrowedExternalKeyframeData: false,
  };
}

function parseParticleSystemPayload(payload, blockIndex) {
  requireCondition(
    payload.length >= 141,
    'nif-contract-mismatch',
    `NiParticleSystemController#${blockIndex} payload too short: ${payload.length}`,
  );
  const reader = new PayloadReader(payload, blockIndex, 'NiParticleSystemController');
  const header = {
    nextControllerRef: reader.i32('nextControllerRef'),
    flags: reader.u16('flags'),
    frequency: reader.f32('frequency'),
    phase: reader.f32('phase'),
    startTime: reader.f32('startTime'),
    endTime: reader.f32('endTime'),
    targetRef: reader.i32('targetRef'),
  };
  const headerBytes = reader.offset;
  const preStateOffset = headerBytes;
  const stateHeaderOffset = 137;
  const recordOffset = 141;
  const recordBytes = 40;
  const recordCount = payload.readUInt16LE(stateHeaderOffset);
  const activeCount = payload.readUInt16LE(stateHeaderOffset + 2);
  const trailingBytes = 13;
  const recordRegionEnd = recordOffset + recordCount * recordBytes;
  requireCondition(
    headerBytes === 26
      && recordRegionEnd + trailingBytes === payload.length
      && activeCount <= recordCount,
    'nif-contract-mismatch',
    JSON.stringify({
      blockIndex,
      headerBytes,
      recordCount,
      recordRegionEnd,
      activeCount,
      payloadBytes: payload.length,
    }),
  );
  const preState = payload.subarray(preStateOffset, stateHeaderOffset);
  const stateHeader = payload.subarray(stateHeaderOffset, recordOffset);
  const recordRegion = payload.subarray(recordOffset, recordRegionEnd);
  const trailing = payload.subarray(recordRegionEnd);
  let finiteRecordCount = 0;
  let nonFiniteRecordCount = 0;
  let outOfRangeSlotIndexCount = 0;
  let matchingSlotIndexCount = 0;
  let consecutiveSlotIndexPrefix = 0;
  let prefixOpen = true;
  let nonzeroRecordCount = 0;
  let zeroRecordCount = 0;
  const slotIndexes = new Set();
  for (let index = 0; index < recordCount; index += 1) {
    const record = recordRegion.subarray(
      index * recordBytes,
      (index + 1) * recordBytes,
    );
    let nonFiniteFloats = 0;
    for (let field = 0; field < 8; field += 1) {
      if (!Number.isFinite(record.readFloatLE(field * 4))) {
        nonFiniteFloats += 1;
      }
    }
    if (nonFiniteFloats === 0) finiteRecordCount += 1;
    else nonFiniteRecordCount += 1;
    const slotIndex = record.readUInt16LE(38);
    slotIndexes.add(slotIndex);
    if (slotIndex >= recordCount) outOfRangeSlotIndexCount += 1;
    if (slotIndex === index) {
      matchingSlotIndexCount += 1;
      if (prefixOpen) consecutiveSlotIndexPrefix += 1;
    } else {
      prefixOpen = false;
    }
    if (record.every((byte) => byte === 0)) zeroRecordCount += 1;
    else nonzeroRecordCount += 1;
  }
  const candidateOffsets = [
    26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70, 74, 78, 82, 86,
    91, 95, 99, 103,
  ];
  const candidateFields = candidateOffsets.map((offset) => ({
    offset,
    hex: payload.subarray(offset, offset + 4).toString('hex'),
    u32: payload.readUInt32LE(offset),
    i32: payload.readInt32LE(offset),
    f32: payload.readFloatLE(offset),
  }));
  return {
    payloadBytes: payload.length,
    headerBytes,
    header,
    preState: {
      offset: preStateOffset,
      bytes: preState.length,
      sha256: sha256(preState),
    },
    stateHeader: {
      offset: stateHeaderOffset,
      bytes: stateHeader.length,
      slotCount: recordCount,
      activeCount,
      hex: stateHeader.toString('hex'),
      sha256: sha256(stateHeader),
    },
    records: {
      offset: recordOffset,
      recordBytes,
      recordCount,
      regionBytes: recordRegion.length,
      regionSha256: sha256(recordRegion),
      finiteRecordCount,
      nonFiniteRecordCount,
      outOfRangeSlotIndexCount,
      matchingSlotIndexCount,
      consecutiveSlotIndexPrefix,
      nonzeroRecordCount,
      zeroRecordCount,
      uniqueSlotIndexCount: slotIndexes.size,
      slotIndexField: {
        offset: 38,
        widthBytes: 2,
        type: 'u16-candidate',
      },
      semantics: 'candidate-layout-not-full-particle-simulator',
    },
    trailing: {
      offset: recordRegionEnd,
      bytes: trailing.length,
      hex: trailing.toString('hex'),
      sha256: sha256(trailing),
    },
    candidateFieldsRegion: 'preState payload offsets 26..106 within opaque 111 B prefix',
    candidateFields,
    semantics: 'candidate-layout-not-full-particle-simulator',
  };
}

function parseGrowFadePayload(payload, blockIndex) {
  const reader = new PayloadReader(payload, blockIndex, 'NiParticleGrowFade');
  const nextControllerRef = reader.i32('nextControllerRef');
  const targetRef = reader.i32('targetRef');
  const grow = reader.f32('grow');
  const fade = reader.f32('fade');
  reader.expectEnd();
  return {
    payloadBytes: payload.length,
    nextControllerRef,
    targetRef,
    grow,
    fade,
  };
}

function parseRotatingParticlesDataPayload(payload, blockIndex) {
  const reader = new PayloadReader(payload, blockIndex, 'NiRotatingParticlesData');
  const vertexCount = reader.u16('vertexCount');
  const hasVertices = reader.bool('hasVertices');
  let positions = [];
  if (hasVertices) {
    reader.need(vertexCount * 12, 'vertices');
    positions = Array.from(
      { length: vertexCount },
      (_, index) => reader.vec3(`vertices[${index}]`),
    );
  }
  const hasNormals = reader.bool('hasNormals');
  if (hasNormals) {
    reader.need(vertexCount * 12, 'normals');
    reader.offset += vertexCount * 12;
  }
  const boundingSphereCenter = reader.vec3('boundingSphere.center');
  const boundingSphereRadius = reader.f32('boundingSphere.radius');
  const hasVertexColors = reader.bool('hasVertexColors');
  if (hasVertexColors) {
    reader.need(vertexCount * 16, 'vertexColors');
    reader.offset += vertexCount * 16;
  }
  const dataFlags = reader.u16('dataFlags');
  const uvSetCount = dataFlags & 0x003f;
  for (let setIndex = 0; setIndex < uvSetCount; setIndex += 1) {
    reader.need(vertexCount * 8, `uvSets[${setIndex}]`);
    reader.offset += vertexCount * 8;
  }
  const particleRadius = reader.f32('particleRadius');
  const activeParticleCount = reader.u16('activeParticleCount');
  const hasParticleSizes = reader.bool('hasParticleSizes');
  let sizes = [];
  if (hasParticleSizes) {
    sizes = Array.from(
      { length: vertexCount },
      (_, index) => reader.f32(`particleSizes[${index}]`),
    );
  }
  const hasParticleRotations = reader.bool('hasParticleRotations');
  let rotations = [];
  if (hasParticleRotations) {
    rotations = Array.from(
      { length: vertexCount },
      (_, index) => [
        reader.f32(`particleRotations[${index}][0]`),
        reader.f32(`particleRotations[${index}][1]`),
        reader.f32(`particleRotations[${index}][2]`),
        reader.f32(`particleRotations[${index}][3]`),
      ],
    );
  }
  reader.expectEnd();
  const identityQuaternions = rotations.filter(
    (value) => value[0] === 1 && value[1] === 0 && value[2] === 0 && value[3] === 0,
  );
  const activePositions = positions.slice(0, activeParticleCount);
  const activeSizes = sizes.slice(0, activeParticleCount);
  return {
    vertexCount,
    triangleCount: 0,
    hasVertices,
    hasNormals,
    finiteVertexPositionCount: positions
      .flat()
      .filter(Number.isFinite)
      .length,
    finiteActivePositionCount: activePositions
      .flat()
      .filter(Number.isFinite)
      .length,
    allActivePositionsFinite:
      activePositions.length === activeParticleCount
      && activePositions.every((position) => position.every(Number.isFinite)),
    boundingSphere: {
      center: boundingSphereCenter,
      radius: boundingSphereRadius,
    },
    hasVertexColors,
    dataFlags,
    uvSetCount,
    particleRadius,
    activeParticleCount,
    hasParticleSizes,
    particleSizeCount: sizes.length,
    allActiveSizesFinite:
      activeSizes.length === activeParticleCount
      && activeSizes.every(Number.isFinite),
    allActiveSizesPositive:
      activeSizes.length === activeParticleCount
      && activeSizes.every((size) => size > 0),
    activeParticleSizes: activeSizes,
    hasParticleRotations,
    particleRotationFloatCount: rotations.length * 4,
    particleQuaternionCount: rotations.length,
    identityQuaternionCount: identityQuaternions.length,
    allQuaternionsExactIdentity:
      rotations.length > 0 && identityQuaternions.length === rotations.length,
    firstRotation: rotations[0] ?? null,
  };
}

export function parseTargetNifs(grsEntry, pinned) {
  const grsBuffer = grsEntry.buffer;
  const index = readGrsIndex(grsBuffer);
  requireCondition(
    index.version === 0
      && index.dataLength === 25575585
      && index.root === '/tobjects/specials'
      && index.directoryOffset === 84
      && index.dataOffset === 8829
      && index.entries.length === 191
      && index.entries.filter((entry) => entry.name.toLowerCase().endsWith('.nif')).length
        === 190,
    'archive-contract-mismatch',
    JSON.stringify({
      version: index.version,
      dataLength: index.dataLength,
      root: index.root,
      directoryOffset: index.directoryOffset,
      dataOffset: index.dataOffset,
      entryCount: index.entries.length,
    }),
  );
  const keyStream = createKeyStream();
  const targets = TARGET_NIF_SPECS.map((spec) => {
    const entryIndex = index.entries.findIndex(
      (entry) => entry.name.toLowerCase() === `/${spec.name}`.toLowerCase(),
    );
    requireCondition(
      entryIndex >= 0,
      'archive-contract-mismatch',
      `missing archive entry /${spec.name}`,
    );
    const entry = index.entries[entryIndex];
    const decoded = decodeGrsResource(grsBuffer, index, entry, keyStream);
    const parsed = parseNif(decoded, NIF_PARSE_OPTIONS);
    const lods = collectSceneLods(parsed);
    const shapes = lods.flatMap((lod) => lod.shapes);
    const blockRows = parsed.blocks.map((block) => {
      const identity = blockPayloadIdentity(decoded, block);
      return {
        index: block.index,
        type: block.type,
        name: block.name ?? null,
        flags: block.flags ?? null,
        controllerRef: block.controllerRef ?? null,
        dataRef: block.dataRef ?? null,
        nextControllerRef: block.nextControllerRef ?? null,
        targetRef: block.targetRef ?? null,
        parsed: block.parsed === true,
        ...plainBlockIdentity(identity),
      };
    });
    return {
      spec,
      entry,
      entryIndex,
      decoded,
      parsed,
      lods,
      shapes,
      blockRows,
    };
  });
  return {
    index,
    keyStream,
    targets,
  };
}

function sameJson(left, right) {
  return stableJson(left) === stableJson(right);
}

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

function sumBy(rows, selector) {
  return rows.reduce((total, row) => total + selector(row), 0);
}

function blockRowFor(target, blockIndex) {
  const row = target.blockRows[blockIndex];
  requireCondition(
    row !== undefined && row.index === blockIndex,
    'nif-contract-mismatch',
    `${target.spec.name}: missing block identity #${blockIndex}`,
  );
  return row;
}

function payloadForBlock(target, blockIndex) {
  const row = blockRowFor(target, blockIndex);
  return target.decoded.subarray(row.payloadOffset, row.rawEndOffset);
}

function propertyEvidence(target, property) {
  if (property === null || property === undefined) return null;
  const row = blockRowFor(target, property.index);
  return {
    blockIndex: property.index,
    blockType: property.type,
    name: property.name ?? null,
    extraDataRef: property.extraDataRef ?? null,
    controllerRef: property.controllerRef ?? null,
    flags: property.flags ?? null,
    rawOffset: row.rawOffset,
    rawBytes: row.rawBytes,
    rawSha256: row.rawSha256,
    payloadOffset: row.payloadOffset,
    payloadBytes: row.payloadBytes,
    payloadSha256: row.payloadSha256,
    payloadHex: row.payloadHex,
  };
}

function propertyWithEvidence(target, property, fields) {
  return {
    ...propertyEvidence(target, property),
    ...fields,
  };
}

function shapeMaterialSummary(target, shape) {
  const geometry = shape.geometry;
  const shapeRow = blockRowFor(target, shape.blockIndex);
  const geometryRow = blockRowFor(target, geometry.index);
  return {
    blockIndex: shape.blockIndex,
    type: shapeRow.type,
    name: shape.name,
    flags: shape.flags,
    controllerRef: shape.controllerRef,
    dataRef: shapeRow.dataRef,
    propertyRefs: [...shape.propertyRefs],
    inheritedPropertyRefs: [...shape.inheritedPropertyRefs],
    effectivePropertyRefs: [...shape.effectivePropertyRefs],
    nodePath: [...shape.nodePath],
    ancestors: shape.ancestorNodes.map((node) => ({
      blockIndex: node.blockIndex,
      name: node.name,
      type: node.type,
      flags: node.flags,
      controllerRef: node.controllerRef,
      properties: [...node.properties],
      extraDataRef: node.extraDataRef,
      extraDataStrings: [...node.extraDataStrings],
      translation: [...node.translation],
    })),
    geometry: {
      blockIndex: geometryRow.index,
      type: geometryRow.type,
      rawOffset: geometryRow.rawOffset,
      rawBytes: geometryRow.rawBytes,
      rawSha256: geometryRow.rawSha256,
      payloadOffset: geometryRow.payloadOffset,
      payloadBytes: geometryRow.payloadBytes,
      payloadSha256: geometryRow.payloadSha256,
      vertexCount: geometry.vertexCount,
      triangleCount: geometry.triangleCount,
      uvSetCount: geometry.uvSetCount,
      dataFlags: geometry.dataFlags,
      hasVertices: geometry.hasVertices,
      hasNormals: geometry.hasNormals,
      hasVertexColors: geometry.hasVertexColors,
      boundingSphere: geometry.boundingSphere,
      invalidPositionFloatCount: geometry.invalidPositionFloatCount,
      invalidNormalFloatCount: geometry.invalidNormalFloatCount,
      invalidVertexColorFloatCount: geometry.invalidVertexColorFloatCount,
      invalidUvFloatCount: geometry.invalidUvFloatCount,
    },
    zBuffer: shape.zBuffer
      ? propertyWithEvidence(target, shape.zBuffer, {
        function: shape.zBuffer.function,
        decoded: shape.zBuffer.decoded,
      })
      : null,
    vertexColor: shape.vertexColor
      ? propertyWithEvidence(target, shape.vertexColor, {
        vertexMode: shape.vertexColor.vertexMode,
        lightingMode: shape.vertexColor.lightingMode,
      })
      : null,
    texturing: shape.texturing
      ? propertyWithEvidence(target, shape.texturing, {
        applyMode: shape.texturing.applyMode,
        textureCount: shape.texturing.textureCount,
        slots: shape.texturing.slots,
        resolvedSlots: shape.textureInfo.slots.map((slot) => ({
          slot: slot.slot,
          sourceRef: slot.sourceRef,
          clampMode: slot.clampMode,
          filterMode: slot.filterMode,
          uvSet: slot.uvSet,
          ps2L: slot.ps2L,
          ps2K: slot.ps2K,
          sourceFileName: slot.source?.sourceFileName ?? null,
          sourcePayloadSha256: slot.source
            ? blockRowFor(target, slot.source.index).payloadSha256
            : null,
        })),
      })
      : null,
    alpha: shape.alpha
      ? propertyWithEvidence(target, shape.alpha, {
        threshold: shape.alpha.threshold,
        decoded: shape.alpha.decoded,
      })
      : null,
    material: shape.material
      ? propertyWithEvidence(target, shape.material, {
        ambient: shape.material.ambient,
        diffuse: shape.material.diffuse,
        specular: shape.material.specular,
        emissive: shape.material.emissive,
        glossiness: shape.material.glossiness,
        alpha: shape.material.alpha,
      })
      : null,
    stencil: shape.stencil
      ? propertyWithEvidence(target, shape.stencil, {
        enabled: shape.stencil.enabled,
        testFunction: shape.stencil.testFunction,
        reference: shape.stencil.reference,
        mask: shape.stencil.mask,
        failAction: shape.stencil.failAction,
        zFailAction: shape.stencil.zFailAction,
        passAction: shape.stencil.passAction,
        drawMode: shape.stencil.drawMode,
        doubleSided: shape.stencil.doubleSided,
      })
      : null,
  };
}

function normalizedMaterialShapeRows(target) {
  return target.shapes.map((shape) => shapeMaterialSummary(target, shape));
}

export function buildMaterialStateContract({ grsEntry }) {
  const pinned = {
    entries: [],
    byId: {},
  };
  const parsed = parseTargetNifs(grsEntry, pinned);
  const targets = parsed.targets.map((target) => {
    const shapes = normalizedMaterialShapeRows(target);
    return {
      nifName: target.spec.name,
      e181TargetId: target.spec.e181TargetId,
      archive: {
        entryIndex: target.entryIndex,
        entryName: target.entry.name,
        timestamp: target.entry.timestamp,
        archiveOffset: target.entry.offset,
        storedBytes: target.entry.storedSize,
        decodedBytes: target.entry.size,
        archiveHashHex: target.entry.hash.toString('hex'),
        decodedSha256: sha256(target.decoded),
        decodedBytesActual: target.decoded.length,
      },
      blockCount: target.blockRows.length,
      blockTypes: target.blockRows.map((row) => row.type),
      blocks: target.blockRows,
      shapeCount: shapes.length,
      shapes,
      lodSummaries: target.lods.map((lod, index) => ({
        index,
        blockIndex: lod.blockIndex ?? null,
        name: lod.name ?? null,
        shapeCount: lod.shapes.length,
        shapeBlockIndexes: lod.shapes.map((shape) => shape.blockIndex),
      })),
    };
  });
  requireCondition(
    targets.length === 7 && targets.every((target) => target.shapeCount >= 1),
    'nif-contract-mismatch',
    JSON.stringify(targets.map((target) => [target.nifName, target.shapeCount])),
  );
  const allShapes = targets.flatMap((target) => (
    target.shapes.map((shape) => ({
      target,
      shape,
    }))
  ));
  const alphaCases = allShapes
    .filter(({ shape }) => shape.alpha !== null)
    .map(({ target, shape }) => ({
      nifName: target.nifName,
      e181TargetId: target.e181TargetId,
      shapeBlockIndex: shape.blockIndex,
      shapeName: shape.name,
      alpha: shape.alpha,
      material: shape.material,
      zBuffer: shape.zBuffer,
      vertexColor: shape.vertexColor,
      texturing: shape.texturing,
      stencil: shape.stencil,
      ancestorCount: shape.ancestors.length,
    }));
  const bear = targets.find((target) => target.nifName === 'ge_bearskin.NIF');
  const bear02 = targets.find((target) => target.nifName === 'ge_bearskin02.NIF');
  const bearEqualPayloadBlocks = bear.blocks
    .map((row, index) => (
      row.payloadSha256 === bear02.blocks[index]?.payloadSha256 ? index : null
    ))
    .filter((index) => index !== null);
  const bearEqualRawBlocks = bear.blocks
    .map((row, index) => (
      row.rawSha256 === bear02.blocks[index]?.rawSha256 ? index : null
    ))
    .filter((index) => index !== null);
  requireCondition(
    sameJson(bearEqualPayloadBlocks, [0, 1, 2, 5, 6, 8, 9])
      && sameJson(bearEqualRawBlocks, [0, 1, 2, 5, 6, 8, 9]),
    'nif-contract-mismatch',
    JSON.stringify({ bearEqualPayloadBlocks, bearEqualRawBlocks }),
  );
  const shapeCount = allShapes.length;
  const applyModes = countBy(allShapes, ({ shape }) => shape.texturing.applyMode);
  const vertexModes = countBy(allShapes, ({ shape }) => shape.vertexColor.vertexMode);
  const lightingModes = countBy(allShapes, ({ shape }) => shape.vertexColor.lightingMode);
  const zBufferFlags = countBy(allShapes, ({ shape }) => shape.zBuffer.flags);
  const zBufferFunctions = countBy(allShapes, ({ shape }) => shape.zBuffer.function);
  const alphaFlags = countBy(
    allShapes.filter(({ shape }) => shape.alpha !== null),
    ({ shape }) => shape.alpha.flags,
  );
  const darkSlotShapes = allShapes.filter(({ shape }) => (
    shape.texturing.slots.some((slot) => slot.slot === 'dark')
  ));
  requireCondition(
    shapeCount === 8
      && allShapes.every(({ shape }) => shape.stencil === null)
      && sameJson(applyModes, { 0: 4, 2: 4 })
      && sameJson(vertexModes, { 0: 7, 2: 1 })
      && sameJson(lightingModes, { 1: 8 })
      && sameJson(zBufferFlags, { 1: 1, 3: 7 })
      && sameJson(zBufferFunctions, { 3: 8 })
      && sameJson(alphaFlags, { 4109: 1, 13036: 2 })
      && darkSlotShapes.length === 4,
    'nif-contract-mismatch',
    JSON.stringify({
      shapeCount,
      applyModes,
      vertexModes,
      lightingModes,
      zBufferFlags,
      zBufferFunctions,
      alphaFlags,
      darkSlotShapeCount: darkSlotShapes.length,
    }),
  );
  return {
    archive: {
      path: grsEntry.pin.path,
      bytes: grsEntry.identity.bytes,
      lines: grsEntry.identity.lines,
      sha256: grsEntry.identity.sha256,
      version: parsed.index.version,
      dataLength: parsed.index.dataLength,
      root: parsed.index.root,
      directoryOffset: parsed.index.directoryOffset,
      dataOffset: parsed.index.dataOffset,
      entryCount: parsed.index.entries.length,
      nifEntryCount: parsed.index.entries.filter((entry) => (
        entry.name.toLowerCase().endsWith('.nif')
      )).length,
      targetEntryCount: targets.length,
    },
    aggregate: {
      targetCount: targets.length,
      blockCount: sumBy(targets, (target) => target.blockCount),
      shapeCount,
      vertexCount: sumBy(allShapes, ({ shape }) => shape.geometry.vertexCount),
      triangleCount: sumBy(allShapes, ({ shape }) => shape.geometry.triangleCount),
      uvSetCount: sumBy(allShapes, ({ shape }) => shape.geometry.uvSetCount),
      shapesWithVertexColors: allShapes.filter(({ shape }) => (
        shape.geometry.hasVertexColors
      )).length,
      shapesWithStencil: allShapes.filter(({ shape }) => shape.stencil !== null).length,
      shapesWithAlpha: allShapes.filter(({ shape }) => shape.alpha !== null).length,
      shapesWithMaterial: allShapes.filter(({ shape }) => shape.material !== null).length,
      shapesWithZBuffer: allShapes.filter(({ shape }) => shape.zBuffer !== null).length,
      shapesWithVertexColor: allShapes.filter(({ shape }) => (
        shape.vertexColor !== null
      )).length,
      shapesWithTexturing: allShapes.filter(({ shape }) => (
        shape.texturing !== null
      )).length,
      darkSlotShapes: darkSlotShapes.map(({ target, shape }) => ({
        nifName: target.nifName,
        shapeBlockIndex: shape.blockIndex,
        slots: shape.texturing.slots.map((slot) => slot.slot),
      })),
      applyModes,
      vertexModes,
      lightingModes,
      zBufferFlags,
      zBufferFunctions,
      alphaFlags,
    },
    targets,
    alphaCases,
    pairwiseTargetFacts: {
      bearPair: {
        targets: ['ge_bearskin.NIF', 'ge_bearskin02.NIF'],
        equalPayloadBlockIndexes: bearEqualPayloadBlocks,
        equalRawBlockIndexes: bearEqualRawBlocks,
        differingBlockIndexes: bear.blocks
          .map((_, index) => index)
          .filter((index) => !bearEqualPayloadBlocks.includes(index)),
        targetPropertyPayloadIdentity: {
          zBufferBlock: 1,
          vertexColorBlock: 2,
          texturingBlock: 6,
          alphaBlock: 8,
          materialBlock: 9,
          allEqual: [1, 2, 6, 8, 9].every((index) => (
            bearEqualPayloadBlocks.includes(index)
          )),
        },
      },
    },
    correctionFacts: {
      noStencilTargetCount: shapeCount,
      missingStencilDoesNotAuthorizeDefaultDrawMode:
        allShapes.every(({ shape }) => shape.stencil === null),
      bearAlphaFlags: 13036,
      bearAlphaIsTestOnly: true,
      particleAlphaFlags: 4109,
      particleAlphaIsBlendOnly: true,
      particleMaterialAlpha: 0.4000000059604645,
      particleEmissive: [1, 1, 1],
      superSprayZBufferFlags: 1,
      superSprayZBufferFunction: 3,
      defaultZBufferFlags: 3,
      defaultZBufferFunction: 3,
      inlineFunctionBitsAreAllZero:
        allShapes.every(({ shape }) => shape.zBuffer.decoded.inlineFunction === 0),
      explicitZBufferFunctionFieldIsThree:
        allShapes.every(({ shape }) => shape.zBuffer.function === 3),
      darkSlotsAreRealVisibleShapeSlots: darkSlotShapes.length === 4,
      darkSlotsUseUvSetOne: darkSlotShapes.every(({ shape }) => (
        shape.texturing.slots.find((slot) => slot.slot === 'dark')?.uvSet === 1
      )),
    },
    boundary: {
      staticNifFactsOnly: true,
      runtimeMaterialOrPixelResultObserved: false,
      noSorterConsumerClosed: false,
      explicitZBufferRuntimeObjectPathClosed: false,
      stencilAbsenceDefaultPathClosed: false,
    },
  };
}

function resolveAlphaFlags(flags, threshold, tables) {
  const blend = (flags & 0x0001) !== 0;
  const sourceBlend = (flags >> 1) & 0x000f;
  const destinationBlend = (flags >> 5) & 0x000f;
  const test = (flags & 0x0200) !== 0;
  const testFunction = (flags >> 10) & 0x0007;
  const noSorter = (flags & 0x2000) !== 0;
  return {
    flags,
    threshold,
    thresholdNormalized: roundTo(threshold / 255, 12),
    blend,
    test,
    sourceBlend,
    destinationBlend,
    testFunction,
    noSorter,
    rawTableProjection: {
      alphaBlendEnable: blend ? 1 : 0,
      sourceBlendRawState: blend
        ? tables.alphaStateIndexTable[sourceBlend]
        : null,
      destinationBlendRawState: blend
        ? tables.alphaStateIndexTable[destinationBlend]
        : null,
      alphaTestEnable: test ? 1 : 0,
      testFunctionRawState: test
        ? tables.alphaTestFunctionTable[testFunction]
        : null,
      alphaReferenceRawState: test ? threshold : null,
      noSorterRawBit: noSorter ? 0x2000 : 0,
    },
  };
}

function resolveExplicitZBuffer(flags, functionCode, tables) {
  const writeBit = (flags >> 1) & 1;
  const testBit = flags & 1;
  const zFunctionRaw = testBit
    ? tables.zFunctionTable[functionCode]
    : 8;
  return {
    flags,
    functionCode,
    writeBit,
    testBit,
    staticRaw14: writeBit,
    staticRaw23: zFunctionRaw,
    staticRaw14Hex: '0x0e',
    staticRaw23Hex: '0x17',
    runtimeObjectSelectionClosed: false,
  };
}

export function buildAlphaRuntimeContract({ binaryAnalysis, materialContract }) {
  const tables = binaryAnalysis.tables;
  const alphaCases = materialContract.alphaCases.map((row) => ({
    nifName: row.nifName,
    e181TargetId: row.e181TargetId,
    shapeBlockIndex: row.shapeBlockIndex,
    shapeName: row.shapeName,
    alpha: resolveAlphaFlags(row.alpha.flags, row.alpha.threshold, tables),
    material: {
      blockIndex: row.material.blockIndex,
      alpha: row.material.alpha,
      emissive: row.material.emissive,
      ambient: row.material.ambient,
      diffuse: row.material.diffuse,
      specular: row.material.specular,
      glossiness: row.material.glossiness,
    },
    zBuffer: resolveExplicitZBuffer(
      row.zBuffer.flags,
      row.zBuffer.function,
      tables,
    ),
    stencil: row.stencil,
  }));
  const bearCases = alphaCases.filter((row) => row.alpha.flags === 13036);
  const particleCase = alphaCases.find((row) => (
    row.nifName === 'es_firecol.NIF'
      && row.shapeBlockIndex === 16
  ));
  const defaultZShapes = materialContract.targets.flatMap((target) => (
    target.shapes.filter((shape) => shape.zBuffer.flags === 3).map((shape) => ({
      nifName: target.nifName,
      shapeBlockIndex: shape.blockIndex,
      zBuffer: resolveExplicitZBuffer(
        shape.zBuffer.flags,
        shape.zBuffer.function,
        tables,
      ),
    }))
  ));
  requireCondition(
    bearCases.length === 2
      && bearCases.every((row) => (
        row.alpha.test === true
          && row.alpha.blend === false
          && row.alpha.testFunction === 4
          && row.alpha.sourceBlend === 6
          && row.alpha.destinationBlend === 7
          && row.alpha.noSorter === true
          && row.alpha.rawTableProjection.alphaBlendEnable === 0
          && row.alpha.rawTableProjection.sourceBlendRawState === null
          && row.alpha.rawTableProjection.destinationBlendRawState === null
          && row.alpha.rawTableProjection.alphaTestEnable === 1
          && row.alpha.rawTableProjection.testFunctionRawState === 5
          && row.alpha.rawTableProjection.alphaReferenceRawState === 128
          && row.zBuffer.staticRaw14 === 1
          && row.zBuffer.staticRaw23 === 4
      ))
      && particleCase !== undefined
      && particleCase.alpha.test === false
      && particleCase.alpha.blend === true
      && particleCase.alpha.sourceBlend === 6
      && particleCase.alpha.destinationBlend === 0
      && particleCase.alpha.testFunction === 4
      && particleCase.alpha.noSorter === false
      && particleCase.alpha.rawTableProjection.alphaBlendEnable === 1
      && particleCase.alpha.rawTableProjection.sourceBlendRawState === 5
      && particleCase.alpha.rawTableProjection.destinationBlendRawState === 2
      && particleCase.alpha.rawTableProjection.alphaTestEnable === 0
      && particleCase.alpha.rawTableProjection.testFunctionRawState === null
      && particleCase.alpha.rawTableProjection.alphaReferenceRawState === null
      && particleCase.zBuffer.staticRaw14 === 0
      && particleCase.zBuffer.staticRaw23 === 4
      && defaultZShapes.length === 7
      && defaultZShapes.every((row) => (
        row.zBuffer.staticRaw14 === 1 && row.zBuffer.staticRaw23 === 4
      )),
    'alpha-runtime-contract-mismatch',
    JSON.stringify({
      bearCases,
      particleCase,
      defaultZShapeCount: defaultZShapes.length,
    }),
  );
  const functionRows = binaryAnalysis.functions.map((row) => ({
    id: row.id,
    virtualAddress: row.virtualAddress,
    fileOffset: row.fileOffset,
    prefixBytes: row.prefixBytes,
    prefixSha256: row.prefixSha256,
    ghidraPath: row.ghidraPath,
    ghidraSha256: row.ghidraSha256,
    markers: row.markers,
    forbiddenMarkersChecked: row.forbiddenMarkersChecked,
    matched: row.matched,
  }));
  return {
    binary: binaryAnalysis.binary,
    tables: {
      alphaStateIndexTable: tables.alphaStateIndexTable,
      alphaTestFunctionTable: tables.alphaTestFunctionTable,
      stencilTableA: tables.stencilTableA,
      stencilTableB: tables.stencilTableB,
      cullTableC: tables.cullTableC,
      zFunctionTable: tables.zFunctionTable,
      tableOffsets: {
        alphaStateIndex: '+0x0e8',
        alphaTestFunction: '+0x114',
        stencilA: '+0x15c',
        stencilB: '+0x17c',
        cull: '+0x194',
        selector: '+0x1b4',
        zFunction: '+0x1c8',
      },
    },
    functions: functionRows,
    directCalls: binaryAnalysis.directCalls,
    codeAnchors: binaryAnalysis.additionalCodeAnchors,
    alphaStateContract: {
      functionId: 'FUN_00610850',
      evidenceGrade: 'A-static-raw-state-formula+B-parent-D3D8-alias',
      decode: {
        blendBit: 0,
        sourceBlendBits: '[1..4]',
        sourceBlendExpression: '(flags >> 1) & 0x000f',
        destinationBlendBits: '[5..8]',
        destinationBlendExpression: '(flags >> 5) & 0x000f',
        testBit: 9,
        testMask: '0x0200',
        testFunctionBits: '[10..12]',
        testFunctionExpression: '(flags >> 10) & 0x0007',
        threshold: 'u8 object+0x18',
        noSorterBit: 13,
        noSorterMask: '0x2000',
      },
      rawStateWrites: [
        {
          rawState: 27,
          rawStateHex: '0x1b',
          source: 'flags & 0x0001',
          conditional: 'enable when blend true; disable when blend false',
        },
        {
          rawState: 19,
          rawStateHex: '0x13',
          source: 'alphaStateIndexTable[(flags >> 1) & 0x000f]',
          conditional: 'written inside blend=true branch',
        },
        {
          rawState: 20,
          rawStateHex: '0x14',
          source: 'alphaStateIndexTable[(flags >> 5) & 0x000f]',
          conditional: 'written inside blend=true branch',
        },
        {
          rawState: 15,
          rawStateHex: '0x0f',
          source: 'flags & 0x0200',
          conditional: 'enable when test true; helper-disabled when test false',
        },
        {
          rawState: 25,
          rawStateHex: '0x19',
          source: 'alphaTestFunctionTable[(flags >> 10) & 0x0007]',
          conditional: 'written inside test=true branch',
        },
        {
          rawState: 24,
          rawStateHex: '0x18',
          source: 'u8 threshold at object+0x18',
          conditional: 'written inside test=true branch',
        },
      ],
      noSorterObservation: {
        producerFieldDecoded: true,
        bitReadInPinnedDecompilation: false,
        consumerTraced: false,
        sortingBehaviorObserved: false,
        residualId: 'E185-R02',
      },
      nonInterchangeability: {
        bearTestDoesNotEnableBlend:
          bearCases.every((row) => row.alpha.test && !row.alpha.blend),
        particleBlendDoesNotEnableTest:
          particleCase.alpha.blend && !particleCase.alpha.test,
        testOnlySubmitsReferenceAndFunction:
          bearCases.every((row) => (
            row.alpha.rawTableProjection.testFunctionRawState === 5
            && row.alpha.rawTableProjection.alphaReferenceRawState === 128
            && row.alpha.rawTableProjection.sourceBlendRawState === null
          )),
        blendOnlySubmitsFactorsNotTestFields:
          particleCase.alpha.rawTableProjection.sourceBlendRawState === 5
            && particleCase.alpha.rawTableProjection.destinationBlendRawState === 2
            && particleCase.alpha.rawTableProjection.testFunctionRawState === null
            && particleCase.alpha.rawTableProjection.alphaReferenceRawState === null,
      },
    },
    targetCases: alphaCases,
    fixedPropertyContract: {
      functionId: 'FUN_00610620',
      callOrder: [
        'FUN_00610850',
        'FUN_0060f810',
        'FUN_00610e00',
        'FUN_00611010',
        'FUN_00619e00',
        'FUN_00619e60',
      ],
      explicitZBuffer: {
        expressions: {
          rawState14: '(flags >> 1) & 1',
          rawState23: '(flags & 1) ? zFunctionTable[function] : 8',
        },
        fieldOffsets: {
          flags: 'object+0x14',
          functionDword: 'object+0x18',
        },
        parentBGradeAliases: {
          rawState14: 'ZWRITEENABLE',
          rawState23: 'ZFUNC',
          rawState22: 'CULLMODE',
          aliasSource: 'E182 binary-state-contract',
          grade: 'B-api-alias-not-device-observed',
        },
        cases: {
          defaultZBufferFlags3Function3: {
            shapeCount: defaultZShapes.length,
            staticRaw14: 1,
            staticRaw23: 4,
          },
          superSprayFlags1Function3: {
            shapeCount: 1,
            staticRaw14: 0,
            staticRaw23: 4,
          },
        },
        doNotUseInlineFunctionBitsAsFunctionIndex: true,
        inlineBitsAreZeroOnAllTargets:
          materialContract.correctionFacts.inlineFunctionBitsAreAllZero,
        exactObjectConstructionAndDescriptorSelectionOpen: true,
        residualId: 'E185-R06',
      },
      stencilAndCull: {
        functionId: 'FUN_00611010',
        enabledCheck: 'object+0x18 byte',
        rawStateWrites: [
          { rawState: 56, rawStateHex: '0x38', source: 'stencilTableA[testFunction]' },
          { rawState: 57, rawStateHex: '0x39', source: 'reference at +0x20' },
          { rawState: 58, rawStateHex: '0x3a', source: 'mask at +0x24' },
          { rawState: 53, rawStateHex: '0x35', source: 'stencilTableB[failAction at +0x28]' },
          { rawState: 54, rawStateHex: '0x36', source: 'stencilTableB[zFailAction at +0x2c]' },
          { rawState: 55, rawStateHex: '0x37', source: 'stencilTableB[passAction at +0x30]' },
          { rawState: 52, rawStateHex: '0x34', source: 'enabled byte at +0x18' },
        ],
        cullExpression: 'cullTableC[selector(+0x1b4) + object.drawMode(+0x34) * 2]',
        targetStencilPresentCount: 0,
        defaultObjectAndLiveCullSelectionClosed: false,
        residualId: 'E185-R06',
      },
      lightingAndMaterialSubmission: {
        entryFunctionId: 'FUN_00613f70',
        lightingRawState: 137,
        lightingRawStateHex: '0x89',
        materialSourceRawStates: [145, 146, 147, 148],
        materialSourceRawStatesHex: ['0x91', '0x92', '0x93', '0x94'],
        branchFacts: {
          source0: 'disable 0x91/0x93/0x94',
          source1: 'enable 0x94, disable 0x93, set 0x91=0',
          source2: 'disable 0x94, enable 0x93 and 0x91',
        },
        objectCopyChain: [
          'FUN_00613f70 -> FUN_00614360',
          'FUN_00613f70 -> FUN_00619e00 -> FUN_00619c10',
          'FUN_00619e00 -> FUN_00619e60 -> device vtable +0xa8',
        ],
        parentEvidenceCrossCheck: 'E98 fixed-pipeline lightingAndMaterialSourceContract',
        perFieldFinalDeviceMaterialAndPixelBehaviorClosed: false,
        residualId: 'E185-R01',
      },
    },
    nonInterchangeableCases: {
      bear: {
        alphaFlags: 13036,
        meaning: 'alpha-test enabled; alpha blend disabled',
        materialAlpha: 1,
        materialEmissive: [0, 0, 0],
        zBufferFlags: 3,
      },
      superSpray: {
        alphaFlags: 4109,
        meaning: 'alpha blend enabled with source 6/destination 0; alpha test disabled',
        materialAlpha: 0.4000000059604645,
        materialEmissive: [1, 1, 1],
        zBufferFlags: 1,
      },
    },
    boundary: {
      staticOnly: true,
      rawDeviceStateSubmittedByOriginalClientObserved: false,
      finalMaterialDeviceStateObserved: false,
      sortedDrawOrderObserved: false,
      pixelResultObserved: false,
      parentResidualsStillOpen: [
        'E160-R01',
        'E160-R02',
        'E160-R03',
        'E112-R09',
        'E112-R10',
        'E112-R11',
      ],
    },
  };
}

function parsePinnedJson(pinned, id) {
  const entry = pinned.byId[id];
  requireCondition(
    entry !== undefined,
    'input-missing',
    `missing pinned JSON ${id}`,
  );
  try {
    return JSON.parse(entry.text);
  } catch (error) {
    throw new E185Error(
      'parent-evidence-mismatch',
      `${id}: ${error?.message ?? 'invalid JSON'}`,
    );
  }
}

export function loadParentEvidence(pinned) {
  return {
    e181Contract: parsePinnedJson(pinned, 'e181-nif-contract'),
    e181Implementation: parsePinnedJson(pinned, 'e181-implementation'),
    e182Binary: parsePinnedJson(pinned, 'e182-binary-contract'),
    e182Implementation: parsePinnedJson(pinned, 'e182-implementation'),
    e160Residuals: parsePinnedJson(pinned, 'e160-residuals'),
    e165Residuals: parsePinnedJson(pinned, 'e165-residual-register'),
    e98Controllers: parsePinnedJson(pinned, 'e98-controllers'),
    e98FixedPipeline: parsePinnedJson(pinned, 'e98-fixed-pipeline'),
    e119D3d: parsePinnedJson(pinned, 'e119-d3d-contract'),
    e119Residuals: parsePinnedJson(pinned, 'e119-residual-resolution'),
  };
}

function requireBlockOfType(target, blockIndex, type) {
  requireCondition(
    Number.isInteger(blockIndex)
      && blockIndex >= 0
      && blockIndex < target.blockRows.length,
    'controller-contract-mismatch',
    `${target.spec.name}: block ref ${blockIndex} out of range`,
  );
  const row = target.blockRows[blockIndex];
  requireCondition(
    row.index === blockIndex && row.type === type,
    'controller-contract-mismatch',
    `${target.spec.name}: block #${blockIndex} is ${row.type}, expected ${type}`,
  );
  return row;
}

function parseControllerBlock(target, controllerIndex, expectedType, includeUvFields) {
  const row = requireBlockOfType(target, controllerIndex, expectedType);
  const payload = payloadForBlock(target, controllerIndex);
  return {
    row,
    payload,
    fields: parseControllerHeaderPayload(
      payload,
      controllerIndex,
      expectedType,
      includeUvFields,
    ),
  };
}

function buildUvControllerRow({
  target,
  shapeBlockIndex,
  controllerBlockIndex,
  dataBlockIndex,
  expectedShapeControllerRef,
}) {
  const shape = target.shapes.find((row) => row.blockIndex === shapeBlockIndex);
  requireCondition(
    shape !== undefined,
    'controller-contract-mismatch',
    `${target.spec.name}: missing UV shape #${shapeBlockIndex}`,
  );
  const shapeRow = requireBlockOfType(target, shapeBlockIndex, 'NiTriShape');
  const controller = parseControllerBlock(
    target,
    controllerBlockIndex,
    'NiUVController',
    true,
  );
  const dataRow = requireBlockOfType(target, dataBlockIndex, 'NiUVData');
  const dataPayload = payloadForBlock(target, dataBlockIndex);
  const uvData = parseUvDataPayload(dataPayload, dataBlockIndex);
  requireCondition(
    shapeRow.controllerRef === expectedShapeControllerRef
      && shapeRow.controllerRef === controllerBlockIndex
      && controller.fields.targetRef === shapeBlockIndex
      && controller.fields.dataRef === dataBlockIndex
      && controller.fields.nextControllerRef === -1
      && controller.fields.flags === 12
      && controller.fields.frequency === 1
      && controller.fields.phase === 0
      && controller.fields.startTime === 0
      && controller.fields.endTime === 6.6666669845581055
      && controller.fields.uvFlags === 0
      && uvData.keyGroupCount === 4
      && uvData.nonEmptyKeyGroupCount === 1
      && uvData.totalKeyCount === 2
      && uvData.groups[0].keyCount === 0
      && uvData.groups[1].keyCount === 2
      && uvData.groups[1].interpolation === 2
      && uvData.groups[2].keyCount === 0
      && uvData.groups[3].keyCount === 0
      && sameJson(uvData.groups[1].keys, [
        [0, 0, 0, 1.0000001192092896],
        [6.6666669845581055, 1, 1.0000001192092896, 0],
      ]),
    'controller-contract-mismatch',
    JSON.stringify({
      nifName: target.spec.name,
      shapeBlockIndex,
      controllerBlockIndex,
      dataBlockIndex,
      shapeControllerRef: shapeRow.controllerRef,
      controller: controller.fields,
      uvData,
    }),
  );
  const texturing = shape.texturing;
  requireCondition(
    texturing !== null
      && texturing.applyMode === 0
      && texturing.slots.length === 2
      && texturing.slots[0].slot === 'base'
      && texturing.slots[0].uvSet === 0
      && texturing.slots[0].clampMode === 3
      && texturing.slots[0].filterMode === 2
      && texturing.slots[1].slot === 'dark'
      && texturing.slots[1].uvSet === 1
      && texturing.slots[1].clampMode === 3
      && texturing.slots[1].filterMode === 2,
    'controller-contract-mismatch',
    `${target.spec.name}: UV/dark slot contract drift`,
  );
  return {
    nifName: target.spec.name,
    e181TargetId: target.spec.e181TargetId,
    shapeBlockIndex,
    shapeName: shape.name,
    shapeControllerRef: shapeRow.controllerRef,
    controller: {
      ...propertyEvidence(target, {
        index: controllerBlockIndex,
        type: 'NiUVController',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: controller.row.flags,
      }),
      ...controller.fields,
    },
    data: {
      ...propertyEvidence(target, {
        index: dataBlockIndex,
        type: 'NiUVData',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: null,
      }),
      ...uvData,
    },
    texturing: {
      blockIndex: texturing.index,
      applyMode: texturing.applyMode,
      baseSlotPresent: true,
      darkSlotPresent: true,
      slots: texturing.slots,
    },
    targetGeometryUvSetCount: shape.geometry.uvSetCount,
    uvFlagsLessThanTargetUvSetCount:
      controller.fields.uvFlags < shape.geometry.uvSetCount,
    runtimeQuadraticWrapAndWritebackClosed: false,
    residualId: 'E185-R03',
  };
}

function buildKeyframeRow(target) {
  const shapeRow = requireBlockOfType(target, 6, 'NiTriShape');
  const ancestorRow = requireBlockOfType(target, 3, 'NiNode');
  requireCondition(
    shapeRow.controllerRef === 7
      && ancestorRow.name === 'Loft02'
      && ancestorRow.controllerRef === 4,
    'controller-contract-mismatch',
    JSON.stringify({ shapeControllerRef: shapeRow.controllerRef, ancestorRow }),
  );
  const controller = parseControllerBlock(
    target,
    4,
    'NiKeyframeController',
    false,
  );
  const dataRow = requireBlockOfType(target, 5, 'NiKeyframeData');
  const dataPayload = payloadForBlock(target, 5);
  const keyframeData = parseKeyframeDataPayload(dataPayload, 5);
  requireCondition(
    controller.fields.nextControllerRef === -1
      && controller.fields.flags === 12
      && controller.fields.frequency === 1
      && controller.fields.phase === 0
      && controller.fields.startTime === 0
      && controller.fields.endTime === 0
      && controller.fields.targetRef === 3
      && controller.fields.dataRef === 5
      && keyframeData.payloadBytes === 12
      && keyframeData.payloadHex === '000000000000000000000000'
      && keyframeData.allZero === true
      && keyframeData.rotationKeyCount === 0
      && keyframeData.translationKeyCount === 0
      && keyframeData.scaleKeyCount === 0
      && keyframeData.nonEmptyKeyCount === 0,
    'controller-contract-mismatch',
    JSON.stringify({ controller, keyframeData }),
  );
  const e98Keyframe = target._e98Controllers?.keyframe?.records ?? [];
  return {
    nifName: target.spec.name,
    e181TargetId: target.spec.e181TargetId,
    owner: 'ancestor',
    ancestor: {
      blockIndex: 3,
      type: ancestorRow.type,
      name: ancestorRow.name,
      flags: ancestorRow.flags,
      controllerRef: ancestorRow.controllerRef,
    },
    controller: {
      ...propertyEvidence(target, {
        index: 4,
        type: 'NiKeyframeController',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: controller.row.flags,
      }),
      ...controller.fields,
    },
    data: {
      ...propertyEvidence(target, {
        index: 5,
        type: 'NiKeyframeData',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: null,
      }),
      ...keyframeData,
    },
    contrastWithE98: {
      e98NonEmptyRecordCount: e98Keyframe.length,
      e98FirstRotationKeyCount:
        e98Keyframe[0]?.dataPayload?.rotationKeyCount ?? null,
      borrowingE98KeysProhibited: true,
    },
    emptySetPlaybackOrProductAdmissionClosed: false,
    residualId: 'E185-R05',
  };
}

function buildParticleRows(target, parentEvidence) {
  const shapeRow = requireBlockOfType(target, 16, 'NiRotatingParticles');
  requireCondition(
    shapeRow.controllerRef === 17
      && shapeRow.dataRef === 23
      && shapeRow.name === 'SuperSpray',
    'controller-contract-mismatch',
    JSON.stringify({ shapeRow }),
  );
  const systemRow = requireBlockOfType(
    target,
    17,
    'NiParticleSystemController',
  );
  const growFadeRow = requireBlockOfType(target, 18, 'NiParticleGrowFade');
  const dataRow = requireBlockOfType(target, 23, 'NiRotatingParticlesData');
  const systemPayload = payloadForBlock(target, 17);
  const growFadePayload = payloadForBlock(target, 18);
  const particlePayload = payloadForBlock(target, 23);
  const system = parseParticleSystemPayload(systemPayload, 17);
  const growFade = parseGrowFadePayload(growFadePayload, 18);
  const particleData = parseRotatingParticlesDataPayload(particlePayload, 23);
  requireCondition(
    system.header.nextControllerRef === -1
      && system.header.flags === 8
      && system.header.frequency === 1
      && system.header.phase === 0
      && system.header.startTime === 0
      && system.header.endTime === 3.3333334922790527
      && system.header.targetRef === 16
      && system.payloadBytes === 2354
      && system.payloadBytes === system.headerBytes + system.preState.bytes
        + system.stateHeader.bytes + system.records.regionBytes
        + system.trailing.bytes
      && system.preState.bytes === 111
      && system.stateHeader.slotCount === 55
      && system.stateHeader.activeCount === 9
      && system.records.recordBytes === 40
      && system.records.recordCount === 55
      && system.records.regionBytes === 2200
      && system.records.finiteRecordCount === 26
      && system.records.nonFiniteRecordCount === 29
      && system.records.outOfRangeSlotIndexCount === 40
      && system.records.matchingSlotIndexCount === 11
      && system.records.consecutiveSlotIndexPrefix === 11
      && system.records.uniqueSlotIndexCount === 24
      && system.records.nonzeroRecordCount === 55
      && system.records.zeroRecordCount === 0
      && system.trailing.bytes === 13
      && system.trailing.hex === 'ffffffff12000000ffffffff01'
      && growFade.nextControllerRef === -1
      && growFade.targetRef === 17
      && growFade.grow === 0.03333333507180214
      && growFade.fade === 0.6666666865348816
      && particleData.vertexCount === 55
      && particleData.triangleCount === 0
      && particleData.hasVertices === true
      && particleData.hasNormals === false
      && particleData.hasVertexColors === false
      && particleData.dataFlags === 0
      && particleData.uvSetCount === 0
      && particleData.particleRadius === 600
      && particleData.activeParticleCount === 9
      && particleData.hasParticleSizes === true
      && particleData.particleSizeCount === 55
      && particleData.allActiveSizesFinite === true
      && particleData.allActiveSizesPositive === true
      && particleData.allActivePositionsFinite === true
      && particleData.hasParticleRotations === true
      && particleData.particleRotationFloatCount === 220
      && particleData.particleQuaternionCount === 55
      && particleData.identityQuaternionCount === 55
      && particleData.allQuaternionsExactIdentity === true,
    'controller-contract-mismatch',
    JSON.stringify({ system, growFade, particleData }),
  );
  const e98Portal = parentEvidence.e98Controllers.particles?.groups?.[0] ?? null;
  requireCondition(
    e98Portal !== null
      && e98Portal.system?.header?.endTime === 16.666667938232422
      && e98Portal.growFades?.[0]?.grow === 0.3333333432674408
      && e98Portal.growFades?.[0]?.fade === 0.3333333432674408,
    'parent-evidence-mismatch',
    'E98 portal particle comparison pins are unavailable',
  );
  const activeCards = Math.min(
    particleData.vertexCount,
    particleData.activeParticleCount,
  );
  const synthesizedParticleExport = {
    derivation:
      'static-source-formula + raw finite active positions/positive sizes; product exporter not executed',
    cardsPerParticle: 3,
    cardCount: activeCards * 3,
    vertexCountPerCard: 4,
    triangleCountPerCard: 2,
    expectedWebVertexCount: activeCards * 3 * 4,
    expectedWebTriangleCount: activeCards * 3 * 2,
    expectedWebIndexCount: activeCards * 3 * 2 * 3,
    sourceVertexCount: particleData.vertexCount,
    sourceTriangleCount: particleData.triangleCount,
    parityStatus: 'not-runtime-parity-static-synthesis-only',
  };
  requireCondition(
    sameJson(synthesizedParticleExport, {
      derivation:
        'static-source-formula + raw finite active positions/positive sizes; product exporter not executed',
      cardsPerParticle: 3,
      cardCount: 27,
      vertexCountPerCard: 4,
      triangleCountPerCard: 2,
      expectedWebVertexCount: 108,
      expectedWebTriangleCount: 54,
      expectedWebIndexCount: 162,
      sourceVertexCount: 55,
      sourceTriangleCount: 0,
      parityStatus: 'not-runtime-parity-static-synthesis-only',
    }),
    'controller-contract-mismatch',
    JSON.stringify(synthesizedParticleExport),
  );
  return {
    nifName: target.spec.name,
    e181TargetId: target.spec.e181TargetId,
    shape: {
      blockIndex: 16,
      type: shapeRow.type,
      name: shapeRow.name,
      flags: replaceUndefinedWithNull(shapeRow.flags),
      controllerRef: shapeRow.controllerRef,
      dataRef: shapeRow.dataRef,
      inheritedPropertyRefs: [
        ...target.shapes.find((shape) => shape.blockIndex === 16)
          .inheritedPropertyRefs,
      ],
    },
    systemController: {
      ...propertyEvidence(target, {
        index: 17,
        type: 'NiParticleSystemController',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: systemRow.flags,
      }),
      ...system,
    },
    growFade: {
      ...propertyEvidence(target, {
        index: 18,
        type: 'NiParticleGrowFade',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: growFadeRow.flags,
      }),
      ...growFade,
    },
    particleData: {
      ...propertyEvidence(target, {
        index: 23,
        type: 'NiRotatingParticlesData',
        name: null,
        extraDataRef: null,
        controllerRef: null,
        flags: dataRow.flags,
      }),
      ...particleData,
    },
    portalOneCandidateLayoutComparison: {
      sharedLayout: {
        headerBytes: 26,
        preStateOffset: 26,
        preStateBytes: 111,
        stateHeaderOffset: 137,
        stateHeaderBytes: 4,
        recordOffset: 141,
        recordBytes: 40,
        trailingBytes: 13,
        trailingSha256: system.trailing.sha256,
        trailingHex: system.trailing.hex,
      },
      portalOneSourceContractTrailingSha256: e98Portal.system?.trailingSha256
        ?? 'ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264',
      esFirecolStats: {
        slotCount: system.stateHeader.slotCount,
        activeCount: system.stateHeader.activeCount,
        finiteRecordCount: system.records.finiteRecordCount,
        nonFiniteRecordCount: system.records.nonFiniteRecordCount,
        outOfRangeSlotIndexCount: system.records.outOfRangeSlotIndexCount,
        matchingSlotIndexCount: system.records.matchingSlotIndexCount,
        consecutiveSlotIndexPrefix: system.records.consecutiveSlotIndexPrefix,
        uniqueSlotIndexCount: system.records.uniqueSlotIndexCount,
        nonzeroRecordCount: system.records.nonzeroRecordCount,
        zeroRecordCount: system.records.zeroRecordCount,
      },
      semantics: 'candidate-layout-not-full-particle-simulator',
      noSimulatorOrEmissionClaim: true,
    },
    parentCorrections: {
      systemEndTime: 3.3333334922790527,
      e98PortalSystemEndTime: e98Portal.system.header.endTime,
      growFadeGrow: growFade.grow,
      growFadeFade: growFade.fade,
      e98PortalGrow: e98Portal.growFades[0].grow,
      e98PortalFade: e98Portal.growFades[0].fade,
      portalValuesMustNotBeExtrapolatedToEsFirecol: true,
      e185Rw040Correction: 'E145/RF-W040 0.3333333432674408 pair is portal-family-only',
      e181RawOnlyUpgradedToExactStaticParse: true,
    },
    synthesizedParticleExport,
    runtimeEmissionLifetimeMotionRandomnessClosed: false,
    residualId: 'E185-R04',
  };
}

function replaceUndefinedWithNull(value) {
  return value === undefined ? null : value;
}

export function buildControllerContract({
  materialContract,
  parentEvidence,
  pinned,
}) {
  const parsed = parseTargetNifs(pinned.byId['specials-grs'], pinned);
  const byName = Object.fromEntries(
    parsed.targets.map((target) => [target.spec.name, target]),
  );
  const uvTargets = [
    {
      nifName: 'el_dg_obj01.NIF',
      shapeBlockIndex: 6,
      controllerBlockIndex: 7,
      dataBlockIndex: 8,
      expectedShapeControllerRef: 7,
    },
    {
      nifName: 'el_dg_obj04.NIF',
      shapeBlockIndex: 4,
      controllerBlockIndex: 5,
      dataBlockIndex: 6,
      expectedShapeControllerRef: 5,
    },
    {
      nifName: 'el_dg_obj05.NIF',
      shapeBlockIndex: 4,
      controllerBlockIndex: 5,
      dataBlockIndex: 6,
      expectedShapeControllerRef: 5,
    },
    {
      nifName: 'el_dg_obj06.NIF',
      shapeBlockIndex: 4,
      controllerBlockIndex: 5,
      dataBlockIndex: 6,
      expectedShapeControllerRef: 5,
    },
  ];
  const uvControllers = uvTargets.map((spec) => buildUvControllerRow({
    target: byName[spec.nifName],
    ...spec,
  }));
  const keyframe = buildKeyframeRow({
    ...byName['el_dg_obj01.NIF'],
    _e98Controllers: parentEvidence.e98Controllers,
  });
  const particle = buildParticleRows(
    byName['es_firecol.NIF'],
    parentEvidence,
  );
  const e98Uv = parentEvidence.e98Controllers.uv;
  requireCondition(
    e98Uv?.summary?.controllerCount === 410
      && e98Uv?.summary?.interpolationType?.includes('quadratic')
      && parentEvidence.e98Controllers.keyframe?.records?.length === 1
      && parentEvidence.e98FixedPipeline?.uvAndTimeControllerBoundary !== undefined,
    'parent-evidence-mismatch',
    'E98 controller context drift',
  );
  return {
    uvControllers: {
      count: uvControllers.length,
      rows: uvControllers,
      allEndTime: 6.6666669845581055,
      allInterpolation: 'quadratic',
      sharedDataPayloadSha256:
        '5be7fa5eaa5ba2b7c4ebbe02ef89c574ae74ea81c58e49aeac0fc44c220d2ad6',
      runtimeBoundary: {
        exactQuadraticWrapPhaseAndWritebackClosed: false,
        uvDisassembly: {
          path: pinned.byId['uv-disasm'].pin.path,
          sha256: pinned.byId['uv-disasm'].identity.sha256,
          markers: [...UV_DISASM_MARKERS],
        },
        timeDisassembly: {
          path: pinned.byId['time-disasm'].pin.path,
          sha256: pinned.byId['time-disasm'].identity.sha256,
          markers: [...TIME_DISASM_MARKERS],
        },
        residualId: 'E185-R03',
      },
    },
    keyframe: {
      count: 1,
      row: keyframe,
      parentContrast: {
        e98Summary: parentEvidence.e98Controllers.keyframe.summary,
        e98RawKeyCountNotBorrowed: true,
      },
      residualId: 'E185-R05',
    },
    particle: {
      count: 1,
      row: particle,
      residualIds: ['E185-R04', 'E185-R06'],
    },
    implementationGap: {
      environmentExporterControllerSerialization: 'none',
      environmentRuntimeAnimationPresent: false,
      appearanceMeshEquipmentControllerSerialization: 'uv-controller-only',
      controllerRuntimePlaybackObserved: false,
      residualIds: ['E185-R03', 'E185-R04', 'E185-R05', 'E185-R07'],
    },
    aggregate: {
      targetShapeControllerRefs: materialContract.targets.flatMap((target) => (
        target.shapes
          .filter((shape) => shape.controllerRef !== -1)
          .map((shape) => ({
            nifName: target.nifName,
            shapeBlockIndex: shape.blockIndex,
            controllerRef: shape.controllerRef,
          }))
      )),
      uvControllerCount: uvControllers.length,
      keyframeControllerCount: 1,
      particleSystemControllerCount: 1,
      particleGrowFadeControllerCount: 1,
    },
    boundary: {
      staticOnly: true,
      runtimeAnimationObserved: false,
      originalClientPlaybackObserved: false,
      particleSimulatorImplementedByVerifier: false,
      e165R05StillOpen: true,
      e160RuntimeResidualsStillOpen: ['E160-R01', 'E160-R02', 'E160-R03'],
    },
  };
}

function sourceIdentity(entry) {
  return {
    path: entry.pin.path,
    bytes: entry.identity.bytes,
    lines: entry.identity.lines,
    sha256: entry.identity.sha256,
  };
}

function findJsFunctionRange(lines, functionName) {
  const pattern = new RegExp(
    `^\\s*(?:export\\s+)?function\\s+${functionName}\\s*\\(`,
  );
  const startIndex = lines.findIndex((line) => pattern.test(line));
  requireCondition(
    startIndex >= 0,
    'source-contract-mismatch',
    `missing function ${functionName}`,
  );
  let parenthesisDepth = 0;
  let sawParameterOpening = false;
  let bodyStarted = false;
  let braceDepth = 0;
  for (let index = startIndex; index < lines.length; index += 1) {
    for (const character of lines[index]) {
      if (!bodyStarted) {
        if (character === '(') {
          parenthesisDepth += 1;
          sawParameterOpening = true;
        } else if (character === ')' && sawParameterOpening) {
          parenthesisDepth -= 1;
        } else if (
          character === '{'
          && sawParameterOpening
          && parenthesisDepth === 0
        ) {
          bodyStarted = true;
          braceDepth = 1;
        }
      } else if (character === '{') {
        braceDepth += 1;
      } else if (character === '}') {
        braceDepth -= 1;
      }
    }
    if (bodyStarted && braceDepth === 0) {
      return { startLine: startIndex + 1, endLine: index + 1 };
    }
  }
  throw new E185Error(
    'source-contract-mismatch',
    `unterminated function ${functionName}`,
  );
}

function sourceLinesInRange(lines, range) {
  return lines.slice(range.startLine - 1, range.endLine);
}

function sourceRangeText(lines, range) {
  return sourceLinesInRange(lines, range).join('\n');
}

function linesMatching(lines, pattern) {
  const matches = [];
  for (let index = 0; index < lines.length; index += 1) {
    pattern.lastIndex = 0;
    if (pattern.test(lines[index])) matches.push(index + 1);
  }
  return matches;
}

function linesMatchingInRange(lines, range, pattern) {
  const matches = [];
  for (let index = range.startLine - 1; index < range.endLine; index += 1) {
    pattern.lastIndex = 0;
    if (pattern.test(lines[index])) matches.push(index + 1);
  }
  return matches;
}

function extractStringArrayConstant(text, constantName) {
  const pattern = new RegExp(
    `(?:export\\s+)?const\\s+${constantName}\\s*=\\s*Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\);`,
    'u',
  );
  const match = pattern.exec(text);
  requireCondition(
    match !== null,
    'source-contract-mismatch',
    `missing string array ${constantName}`,
  );
  return [...match[1].matchAll(/'([^']+)'/gu)].map((row) => row[1]);
}

function tokenPresence(text, tokens) {
  return Object.fromEntries(
    tokens.map((token) => [token, text.includes(token)]),
  );
}

function requireTokenPresence(text, tokens, label) {
  const presence = tokenPresence(text, tokens);
  const missing = Object.entries(presence)
    .filter(([, present]) => !present)
    .map(([token]) => token);
  requireCondition(
    missing.length === 0,
    'source-contract-mismatch',
    `${label} missing tokens: ${JSON.stringify(missing)}`,
  );
  return presence;
}

function requireTokenAbsence(text, tokens, label) {
  const present = tokens.filter((token) => text.includes(token));
  requireCondition(
    present.length === 0,
    'source-contract-mismatch',
    `${label} unexpected tokens: ${JSON.stringify(present)}`,
  );
  return Object.fromEntries(tokens.map((token) => [token, !text.includes(token)]));
}

export function buildSourceContract(pinned) {
  const environmentEntry = pinned.byId['environment-mesh'];
  const environmentRawStateEntry = pinned.byId['environment-nif-state'];
  const rendererEntry = pinned.byId['world-renderer'];
  const controllerRuntimeEntry = pinned.byId['nif-controller-runtime'];
  const appearanceEntry = pinned.byId['appearance-mesh'];
  const nifFormatEntry = pinned.byId['nif-format'];
  const portalEntry = pinned.byId['portal1-particle-contract'];
  requireCondition(
    environmentRawStateEntry !== undefined,
    'input-missing',
    'missing environment-nif-state pin',
  );
  const environmentLines = environmentEntry.text.split(/\r?\n/u);
  const environmentExtra = extractStringArrayConstant(
    environmentEntry.text,
    'ENVIRONMENT_EXTRA_BLOCK_TYPES',
  );
  const environmentParsedExtra = extractStringArrayConstant(
    environmentEntry.text,
    'ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES',
  );
  const environmentRanges = {
    synthesizeRotatingParticleGeometry: findJsFunctionRange(
      environmentLines,
      'synthesizeRotatingParticleGeometry',
    ),
    describeParticleGeometry: findJsFunctionRange(
      environmentLines,
      'describeParticleGeometry',
    ),
    buildGeometry: findJsFunctionRange(environmentLines, 'buildGeometry'),
    normalizeAlpha: findJsFunctionRange(environmentLines, 'normalizeAlpha'),
    buildEnvironmentMeshPackage: findJsFunctionRange(
      environmentLines,
      'buildEnvironmentMeshPackage',
    ),
  };
  const synthesizeText = sourceRangeText(
    environmentLines,
    environmentRanges.synthesizeRotatingParticleGeometry,
  );
  const describeParticleText = sourceRangeText(
    environmentLines,
    environmentRanges.describeParticleGeometry,
  );
  const buildGeometryText = sourceRangeText(
    environmentLines,
    environmentRanges.buildGeometry,
  );
  const normalizeAlphaText = sourceRangeText(
    environmentLines,
    environmentRanges.normalizeAlpha,
  );
  const buildPackageText = sourceRangeText(
    environmentLines,
    environmentRanges.buildEnvironmentMeshPackage,
  );
  const synthesizeTokens = requireTokenPresence(
    synthesizeText,
    [
      'const cardPlanes = [',
      'cards.length * cardPlanes.length * 4',
      'cards.length * cardPlanes.length * 2',
      'trianglePointCount: indices.length',
    ],
    'environment synthesizeRotatingParticleGeometry',
  );
  const describeTokens = requireTokenPresence(
    describeParticleText,
    [
      'synthesis: \'active-particle-three-plane-static-cards\'',
      'cardsPerParticle: 3',
    ],
    'environment describeParticleGeometry',
  );
  const buildGeometryTokens = requireTokenPresence(
    buildGeometryText,
    [
      'synthesizeRotatingParticleGeometry(geometry)',
      'geometry.uvSets?.[uvSetIndex] ?? geometry.uvSets?.[0]',
    ],
    'environment buildGeometry',
  );
  requireTokenAbsence(
    buildGeometryText,
    ['runtimeAnimation', 'uvController', 'sampleNif'],
    'environment buildGeometry',
  );
  const normalizeAlphaTokens = requireTokenPresence(
    normalizeAlphaText,
    [
      'flags:',
      'threshold:',
      'thresholdNormalized:',
      'test:',
      'blend:',
      'sourceBlend:',
      'destinationBlend:',
    ],
    'environment normalizeAlpha',
  );
  requireTokenAbsence(
    normalizeAlphaText,
    ['testFunction', 'noSorter'],
    'environment normalizeAlpha',
  );
  const buildPackageTokens = requireTokenPresence(
    buildPackageText,
    [
      'extractEnvironmentRawNifState(shape)',
      'explicitDoubleSided',
      'rawNifState.stencil',
      'drawMode === 3',
      'doubleSidedEvidence',
      'rawNifState,',
      'rawNifStateSummary',
      'emissive:',
      'rawNifStateGpuApplication:',
      'deferred-open-E182-R01-R02-R03-R04-R07-R08',
    ],
    'environment buildEnvironmentMeshPackage',
  );
  requireTokenAbsence(
    buildPackageText,
    [
      'testFunction',
      'noSorter',
      'applyMode',
      'vertexColor',
      'runtimeAnimation',
      'uvControllers',
      'sampleNifControllerTime',
      'dark:',
    ],
    'environment buildEnvironmentMeshPackage',
  );
  const environmentControllerBlocked = [
    'NiKeyframeController',
    'NiKeyframeData',
    'NiParticleSystemController',
    'NiParticleGrowFade',
  ].filter((type) => (
    !environmentExtra.includes(type)
    && !environmentParsedExtra.includes(type)
  ));
  requireCondition(
    environmentControllerBlocked.length === 4
      && environmentParsedExtra.includes('NiUVController')
      && environmentParsedExtra.includes('NiUVData')
      && environmentParsedExtra.includes('NiRotatingParticles')
      && environmentParsedExtra.includes('NiRotatingParticlesData'),
    'source-contract-mismatch',
    JSON.stringify({
      environmentExtra,
      environmentParsedExtra,
      environmentControllerBlocked,
    }),
  );
  const environmentDoubleSidedTrueLines = linesMatching(
    environmentLines,
    /^\s*doubleSided:\s*true,\s*$/u,
  );
  requireCondition(
    environmentDoubleSidedTrueLines.length === 0,
    'source-contract-mismatch',
    JSON.stringify(environmentDoubleSidedTrueLines),
  );

  const rawLines = environmentRawStateEntry.text.split(/\r?\n/u);
  const rawStateKeys = extractStringArrayConstant(
    environmentRawStateEntry.text,
    'RAW_STATE_KEYS',
  );
  const stencilKeys = extractStringArrayConstant(
    environmentRawStateEntry.text,
    'STENCIL_KEYS',
  );
  const zBufferKeys = extractStringArrayConstant(
    environmentRawStateEntry.text,
    'ZBUFFER_KEYS',
  );
  const rawExtractRange = findJsFunctionRange(
    rawLines,
    'extractEnvironmentRawNifState',
  );
  const rawExtractText = sourceRangeText(rawLines, rawExtractRange);
  const rawExtractTokens = requireTokenPresence(
    rawExtractText,
    ['shape?.stencil', 'shape?.zBuffer', 'shapeBlockIndex', 'drawMode'],
    'environment-nif-state extractEnvironmentRawNifState',
  );
  const rawConsumptionRange = findJsFunctionRange(
    rawLines,
    'buildRuntimeConsumptionContract',
  );
  const rawConsumptionText = sourceRangeText(rawLines, rawConsumptionRange);
  const rawConsumptionTokens = requireTokenPresence(
    rawConsumptionText,
    [
      'gpuVisibleStateApplied: false',
      'currentGpuPathUnchanged:',
      'cullFace: \'DISABLED\'',
      'depthFunction: \'LEQUAL\'',
      'depthMaskPolicy: \'opaque-true-blended-false\'',
      'appliedToGpu: false',
    ],
    'environment-nif-state buildRuntimeConsumptionContract',
  );
  const rawFieldsReadLines = linesMatching(
    rawLines,
    /rawFieldsRead:\s*\[.*'stencil'.*'zBuffer'/u,
  );
  requireCondition(
    sameJson(rawStateKeys, ['schema', 'shapeBlockIndex', 'stencil', 'zBuffer'])
      && sameJson(stencilKeys, [
        'blockIndex',
        'flags',
        'enabled',
        'testFunction',
        'reference',
        'mask',
        'failAction',
        'zFailAction',
        'passAction',
        'drawMode',
      ])
      && sameJson(zBufferKeys, ['blockIndex', 'flags', 'function'])
      && rawFieldsReadLines.length === 1,
    'source-contract-mismatch',
    JSON.stringify({
      rawStateKeys,
      stencilKeys,
      zBufferKeys,
      rawFieldsReadLines,
    }),
  );

  const rendererLines = rendererEntry.text.split(/\r?\n/u);
  const rendererRanges = {
    resolvePrimitiveAlpha: findJsFunctionRange(
      rendererLines,
      'resolvePrimitiveAlpha',
    ),
    resolveNativeBlendMode: findJsFunctionRange(
      rendererLines,
      'resolveNativeBlendMode',
    ),
    drawSceneModelOpaque: findJsFunctionRange(
      rendererLines,
      'drawSceneModelOpaque',
    ),
    drawSceneModelBlended: findJsFunctionRange(
      rendererLines,
      'drawSceneModelBlended',
    ),
    drawEnvironment: findJsFunctionRange(
      rendererLines,
      'drawEnvironment',
    ),
    drawEnvironmentBlendedPass: findJsFunctionRange(
      rendererLines,
      'drawEnvironmentBlendedPass',
    ),
  };
  const resolveAlphaText = sourceRangeText(
    rendererLines,
    rendererRanges.resolvePrimitiveAlpha,
  );
  const resolveAlphaTokens = requireTokenPresence(
    resolveAlphaText,
    ['const mask =', 'const blend =', 'let cutoff = 0', 'cutoff: clamp(cutoff, 0, 1)'],
    'world-renderer resolvePrimitiveAlpha',
  );
  requireTokenAbsence(
    resolveAlphaText,
    ['testFunction', 'noSorter'],
    'world-renderer resolvePrimitiveAlpha',
  );
  const nativeBlendText = sourceRangeText(
    rendererLines,
    rendererRanges.resolveNativeBlendMode,
  );
  const nativeBlendTokens = requireTokenPresence(
    nativeBlendText,
    ['if (!alphaBlend) return null', 'alpha?.blend !== true', 'sourceBlend', 'destinationBlend'],
    'world-renderer resolveNativeBlendMode',
  );
  const opaqueText = sourceRangeText(
    rendererLines,
    rendererRanges.drawSceneModelOpaque,
  );
  const blendedText = sourceRangeText(
    rendererLines,
    rendererRanges.drawSceneModelBlended,
  );
  const opaqueTokens = requireTokenPresence(
    opaqueText,
    [
      'gl.enable(gl.DEPTH_TEST);',
      'gl.depthFunc(gl.LEQUAL);',
      'gl.depthMask(true);',
      'gl.disable(gl.BLEND);',
      'gl.disable(gl.CULL_FACE);',
      'drawCharacterModelPass(',
    ],
    'world-renderer drawSceneModelOpaque',
  );
  requireTokenAbsence(
    opaqueText,
    ['rawNifState', 'stencil', 'zBuffer'],
    'world-renderer drawSceneModelOpaque',
  );
  const blendedTokens = requireTokenPresence(
    blendedText,
    [
      'gl.enable(gl.DEPTH_TEST);',
      'gl.depthFunc(gl.LEQUAL);',
      'gl.depthMask(false);',
      'gl.enable(gl.BLEND);',
      'gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);',
      'gl.disable(gl.CULL_FACE);',
      'drawCharacterModelPass(',
    ],
    'world-renderer drawSceneModelBlended',
  );
  requireTokenAbsence(
    blendedText,
    ['rawNifState', 'stencil', 'zBuffer'],
    'world-renderer drawSceneModelBlended',
  );
  const opaqueCullDisableLines = linesMatchingInRange(
    rendererLines,
    rendererRanges.drawSceneModelOpaque,
    /gl\.disable\(gl\.CULL_FACE\);/u,
  );
  const blendedCullDisableLines = linesMatchingInRange(
    rendererLines,
    rendererRanges.drawSceneModelBlended,
    /gl\.disable\(gl\.CULL_FACE\);/u,
  );
  requireCondition(
    opaqueCullDisableLines.length === 1
      && blendedCullDisableLines.length === 2,
    'source-contract-mismatch',
    JSON.stringify({ opaqueCullDisableLines, blendedCullDisableLines }),
  );
  const nativeMaterialLines = linesMatching(
    rendererLines,
    /const nativeMaterial = decoded\.category === 'equipment'/u,
  );
  requireCondition(
    nativeMaterialLines.length === 1
      && rendererLines
        .slice(nativeMaterialLines[0] - 1, nativeMaterialLines[0] + 1)
        .join(' ')
        .includes('Boolean(runtime)'),
    'source-contract-mismatch',
    JSON.stringify(nativeMaterialLines),
  );
  const rawRendererLines = linesMatching(
    rendererLines,
    /\brawNifState\b/u,
  );
  const rawInDrawPasses = [
    ...linesMatchingInRange(
      rendererLines,
      rendererRanges.drawSceneModelOpaque,
      /\brawNifState\b/u,
    ),
    ...linesMatchingInRange(
      rendererLines,
      rendererRanges.drawSceneModelBlended,
      /\brawNifState\b/u,
    ),
  ];
  requireCondition(
    rawInDrawPasses.length === 0,
    'source-contract-mismatch',
    JSON.stringify(rawInDrawPasses),
  );
  const emissiveLines = linesMatching(rendererLines, /\bemissive\b/u);
  const rawStateAnalysisCallLines = linesMatching(
    rendererLines,
    /analyzeEnvironmentRawNifStatePackage\(decoded/u,
  );
  requireCondition(
    emissiveLines.length === 2
      && rawStateAnalysisCallLines.length === 1,
    'source-contract-mismatch',
    JSON.stringify({ emissiveLines, rawStateAnalysisCallLines }),
  );

  const controllerRuntimeLines = controllerRuntimeEntry.text.split(/\r?\n/u);
  const controllerRuntimeRanges = {
    evaluateNifUvController: findJsFunctionRange(
      controllerRuntimeLines,
      'evaluateNifUvController',
    ),
    applyNifUvTransform: findJsFunctionRange(
      controllerRuntimeLines,
      'applyNifUvTransform',
    ),
    interpolateQuadratic: findJsFunctionRange(
      controllerRuntimeLines,
      'interpolateQuadratic',
    ),
    sampleNifKeyframes: findJsFunctionRange(
      controllerRuntimeLines,
      'sampleNifKeyframes',
    ),
    sampleNifControllerTime: findJsFunctionRange(
      controllerRuntimeLines,
      'sampleNifControllerTime',
    ),
    createNifRuntimeAnimationIndex: findJsFunctionRange(
      controllerRuntimeLines,
      'createNifRuntimeAnimationIndex',
    ),
    evaluateNifPrimitiveRuntime: findJsFunctionRange(
      controllerRuntimeLines,
      'evaluateNifPrimitiveRuntime',
    ),
  };
  const quadraticRuntimeText = sourceRangeText(
    controllerRuntimeLines,
    controllerRuntimeRanges.interpolateQuadratic,
  );
  const keyframeRuntimeText = sourceRangeText(
    controllerRuntimeLines,
    controllerRuntimeRanges.sampleNifKeyframes,
  );
  const controllerTimeText = sourceRangeText(
    controllerRuntimeLines,
    controllerRuntimeRanges.sampleNifControllerTime,
  );
  const controllerIndexText = sourceRangeText(
    controllerRuntimeLines,
    controllerRuntimeRanges.createNifRuntimeAnimationIndex,
  );
  const primitiveRuntimeText = sourceRangeText(
    controllerRuntimeLines,
    controllerRuntimeRanges.evaluateNifPrimitiveRuntime,
  );
  const keyframeRuntimeTokens = requireTokenPresence(
    `${quadraticRuntimeText}\n${keyframeRuntimeText}`,
    ['const quadratic =', 'backward', 'forward', 'interpolateQuadratic('],
    'nif-controller-runtime quadratic keyframe sampling',
  );
  const controllerTimeTokens = requireTokenPresence(
    controllerTimeText,
    ['inputTime * frequency + phase', 'positiveModulo', 'cycleType', 'playBackwards'],
    'nif-controller-runtime sampleNifControllerTime',
  );
  const controllerIndexTokens = requireTokenPresence(
    `${controllerIndexText}\n${primitiveRuntimeText}`,
    [
      'uvControllers',
      'runtimeAnimation.uvControllers',
      'animationIndex.uvControllers.get(',
      'evaluateNifUvController(',
    ],
    'nif-controller-runtime UV animation index and evaluation',
  );

  const appearanceLines = appearanceEntry.text.split(/\r?\n/u);
  const appearanceTypes = extractStringArrayConstant(
    appearanceEntry.text,
    'APPEARANCE_NIF_CONTROLLER_BLOCK_TYPES',
  );
  const appearanceDoubleSidedLines = linesMatching(
    appearanceLines,
    /^\s*doubleSided:\s*true,\s*$/u,
  );
  const appearanceRuntimeLines = linesMatching(
    appearanceLines,
    /\bruntimeAnimation\b/u,
  );
  requireCondition(
    sameJson(appearanceTypes, [
      'NiAlphaController',
      'NiFloatData',
      'NiPathController',
      'NiPosData',
      'NiUVController',
      'NiUVData',
    ])
      && appearanceDoubleSidedLines.length === 2
      && appearanceRuntimeLines.length >= 4,
    'source-contract-mismatch',
    JSON.stringify({
      appearanceTypes,
      appearanceDoubleSidedLines,
      appearanceRuntimeLines,
    }),
  );

  const nifFormatLines = nifFormatEntry.text.split(/\r?\n/u);
  const nifObservedTypes = extractStringArrayConstant(
    nifFormatEntry.text,
    'NIF_OBSERVED_BLOCK_TYPES',
  );
  const extraParserStart = nifFormatLines.findIndex((line) => (
    line.startsWith('const EXTRA_BLOCK_PARSERS =')
  ));
  requireCondition(
    extraParserStart >= 0,
    'source-contract-mismatch',
    'missing EXTRA_BLOCK_PARSERS',
  );
  const extraParserEnd = nifFormatLines.findIndex((line, index) => (
    index > extraParserStart && line === ']);'
  ));
  requireCondition(
    extraParserEnd > extraParserStart,
    'source-contract-mismatch',
    'unterminated EXTRA_BLOCK_PARSERS',
  );
  const extraParserText = nifFormatLines
    .slice(extraParserStart, extraParserEnd + 1)
    .join('\n');
  const extraParserTokens = requireTokenPresence(
    extraParserText,
    [
      "['NiKeyframeController', parseDataController]",
      "['NiUVController', parseUvController]",
      "['NiUVData', parseUvData]",
      "['NiRotatingParticlesData', parseRotatingParticlesData]",
    ],
    'nif-format EXTRA_BLOCK_PARSERS',
  );
  requireTokenAbsence(
    extraParserText,
    [
      "['NiKeyframeData',",
      "['NiParticleSystemController',",
      "['NiParticleGrowFade',",
    ],
    'nif-format EXTRA_BLOCK_PARSERS',
  );
  const nifFormatObservedRequired = [
    'NiAlphaProperty',
    'NiKeyframeController',
    'NiKeyframeData',
    'NiMaterialProperty',
    'NiParticleGrowFade',
    'NiParticleSystemController',
    'NiRotatingParticles',
    'NiRotatingParticlesData',
    'NiTexturingProperty',
    'NiVertexColorProperty',
    'NiZBufferProperty',
  ];
  requireCondition(
    nifFormatObservedRequired.every((type) => nifObservedTypes.includes(type)),
    'source-contract-mismatch',
    JSON.stringify({
      missing: nifFormatObservedRequired.filter((type) => (
        !nifObservedTypes.includes(type)
      )),
    }),
  );

  const portalText = portalEntry.text;
  const portalChecks = {
    stateHeaderOffset137: /stateHeaderOffset:\s*137,/u.test(portalText),
    recordOffset141: /recordOffset:\s*141,/u.test(portalText),
    recordBytes40: /recordBytes:\s*40,/u.test(portalText),
    preStateBytes111: /preStateBytes:\s*111,/u.test(portalText),
    trailingBytes13: /trailingBytes:\s*13,/u.test(portalText),
    trailingSha256: portalText.includes(
      'ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264',
    ),
    portalGrowFade333: portalText.includes('grow: 0.3333333432674408')
      && portalText.includes('fade: 0.3333333432674408'),
    candidateBoundary: portalText.includes(
      'candidate-layout-not-full-particle-simulator',
    ),
  };
  requireCondition(
    Object.values(portalChecks).every(Boolean),
    'source-contract-mismatch',
    JSON.stringify(portalChecks),
  );
  return {
    environmentMesh: {
      ...sourceIdentity(environmentEntry),
      extraBlockTypes: environmentExtra,
      parsedExtraBlockTypes: environmentParsedExtra,
      blockedControllerTypes: environmentControllerBlocked,
      ranges: environmentRanges,
      tokens: {
        synthesizeRotatingParticleGeometry: synthesizeTokens,
        describeParticleGeometry: describeTokens,
        buildGeometry: buildGeometryTokens,
        normalizeAlpha: normalizeAlphaTokens,
        buildEnvironmentMeshPackage: buildPackageTokens,
      },
      normalizeAlphaDroppedFields: ['testFunction', 'noSorter'],
      buildGeometryBaseUvOnly: true,
      particleSynthesisCardsPerParticle: 3,
      rawNifStatePreserved: true,
      rawNifStateFieldsPreserved: ['stencil', 'zBuffer'],
      materialStateMaterialFieldsPreserved: [
        'diffuse',
        'ambient',
        'specular',
        'emissive',
        'glossiness',
        'opacity',
      ],
      rawStateGpuApplication: 'deferred-open',
      doubleSidedTrueLines: environmentDoubleSidedTrueLines,
      explicitDoubleSidedFromStencilOrNull: true,
      testFunctionPreserved: false,
      noSorterPreserved: false,
      applyModePreserved: false,
      vertexColorPreserved: false,
      darkTextureSlotPreserved: false,
      environmentControllerSerialization: false,
      environmentRuntimeAnimationPresent: false,
    },
    environmentRawState: {
      ...sourceIdentity(environmentRawStateEntry),
      rawStateKeys,
      stencilKeys,
      zBufferKeys,
      rawFieldsReadLines,
      extractRange: rawExtractRange,
      consumptionRange: rawConsumptionRange,
      extractTokens: rawExtractTokens,
      consumptionTokens: rawConsumptionTokens,
      gpuVisibleStateApplied: false,
      cullModeAppliedToGpu: false,
      stencilAppliedToGpu: false,
      zBufferAppliedToGpu: false,
      blockers: [
        'E182-R01',
        'E182-R02',
        'E182-R03',
        'E182-R04',
        'E182-R07',
        'E182-R08',
      ],
    },
    worldRenderer: {
      ...sourceIdentity(rendererEntry),
      ranges: rendererRanges,
      tokens: {
        resolvePrimitiveAlpha: resolveAlphaTokens,
        resolveNativeBlendMode: nativeBlendTokens,
        drawSceneModelOpaque: opaqueTokens,
        drawSceneModelBlended: blendedTokens,
      },
      resolvePrimitiveAlphaDroppedFields: ['testFunction', 'noSorter'],
      nativeMaterialExpression:
        "decoded.category === 'equipment' || Boolean(runtime)",
      nativeMaterialLines,
      environmentWithoutRuntimeFallsBackToNonNativeMaterial: true,
      rawNifStateOccurrenceLines: rawRendererLines,
      rawNifStateReadByDrawPasses: rawInDrawPasses,
      rawNifStateGpuApplicationPresent: false,
      opaqueCullDisableLines,
      blendedCullDisableLines,
      opaqueDepthPolicy: {
        depthTest: true,
        depthFunction: 'LEQUAL',
        depthMask: true,
        blend: false,
        cullFace: 'DISABLED',
      },
      blendedDepthPolicy: {
        depthTest: true,
        depthFunction: 'LEQUAL',
        depthMask: false,
        blend: true,
        blendFunction: 'SRC_ALPHA, ONE_MINUS_SRC_ALPHA',
        cullFace: 'DISABLED',
      },
      environmentDrawRange: rendererRanges.drawEnvironment,
      environmentBlendedPassRange: rendererRanges.drawEnvironmentBlendedPass,
      rawStateAnalysisCallLines,
      emissiveOccurrenceLines: emissiveLines,
      emissiveShaderConsumed: false,
      runtimeAnimationConsumedForEquipmentOnly: true,
    },
    nifControllerRuntime: {
      ...sourceIdentity(controllerRuntimeEntry),
      ranges: controllerRuntimeRanges,
      tokens: {
        sampleNifKeyframes: keyframeRuntimeTokens,
        sampleNifControllerTime: controllerTimeTokens,
        createNifRuntimeAnimationIndex: controllerIndexTokens,
      },
      quadraticSamplingImplemented: true,
      timePhaseCycleImplemented: true,
      uvControllerIndexImplemented: true,
      controllerRuntimePlaybackObserved: false,
    },
    appearanceMesh: {
      ...sourceIdentity(appearanceEntry),
      controllerBlockTypes: appearanceTypes,
      hardcodedDoubleSidedTrueLines: appearanceDoubleSidedLines,
      runtimeAnimationLines: appearanceRuntimeLines,
      equipmentOnlyControllerExporter: true,
      environmentExporterNotUsingThisPath: true,
    },
    nifFormat: {
      ...sourceIdentity(nifFormatEntry),
      observedBlockTypes: nifObservedTypes,
      extraParserRange: {
        startLine: extraParserStart + 1,
        endLine: extraParserEnd + 1,
      },
      extraParserTokens,
      extraParsersPresent: [
        'NiKeyframeController',
        'NiUVController',
        'NiUVData',
        'NiRotatingParticlesData',
      ],
      extraParsersAbsent: [
        'NiKeyframeData',
        'NiParticleSystemController',
        'NiParticleGrowFade',
      ],
      targetRawOnlyTypes: ['NiKeyframeData', 'NiParticleSystemController', 'NiParticleGrowFade'],
    },
    portalOneParticle: {
      ...sourceIdentity(portalEntry),
      checks: portalChecks,
      candidateLayoutOnly: true,
    },
  };
}

function findRequiredById(rows, id, label) {
  const row = rows.find((candidate) => candidate.id === id);
  requireCondition(
    row !== undefined,
    'parent-evidence-mismatch',
    `${label}: missing ${id}`,
  );
  return row;
}

export function validateParentEvidence({
  pinned,
  parents,
  materialContract,
  alphaContract,
  controllerContract,
}) {
  const e181 = parents.e181Contract;
  requireCondition(
    e181.evidenceId === 'E181'
      && e181.runtimeClaim === false
      && e181.staticOnly === true
      && e181.archiveContract?.specialsGrs?.bytes
        === materialContract.archive.bytes
      && e181.archiveContract?.specialsGrs?.sha256
        === materialContract.archive.sha256
      && e181.archiveContract?.specialsEntryCount === 191
      && e181.archiveContract?.specialsNifCount === 190,
    'parent-evidence-mismatch',
    'E181 archive/runtime boundary mismatch',
  );
  const e181TargetChecks = materialContract.targets.map((target) => {
    const parentTarget = e181.targets.find(
      (row) => row.id === target.e181TargetId,
    );
    requireCondition(
      parentTarget !== undefined,
      'parent-evidence-mismatch',
      `E181 missing target ${target.nifName}`,
    );
    const targetMatches = (
      parentTarget.nifName === target.nifName
      && parentTarget.bytes === target.archive.decodedBytes
      && parentTarget.sha256 === target.archive.decodedSha256
      && parentTarget.nifBlockCount === target.blockCount
      && parentTarget.shapes.length === target.shapeCount
    );
    const shapeMatches = target.shapes.map((shape) => {
      const parentShape = parentTarget.shapes.find(
        (row) => row.shapeBlockIndex === shape.blockIndex,
      );
      requireCondition(
        parentShape !== undefined,
        'parent-evidence-mismatch',
        `E181 missing ${target.nifName} shape #${shape.blockIndex}`,
      );
      const alphaMatches = (
        (shape.alpha === null && parentShape.alpha === null)
        || (
          shape.alpha !== null
          && parentShape.alpha !== null
          && shape.alpha.flags === parentShape.alpha.flags
          && shape.alpha.threshold === parentShape.alpha.threshold
          && sameJson(shape.alpha.decoded, {
            blend: parentShape.alpha.blend,
            sourceBlend: parentShape.alpha.sourceBlend,
            destinationBlend: parentShape.alpha.destinationBlend,
            test: parentShape.alpha.test,
            testFunction: parentShape.alpha.testFunction,
            noSorter: parentShape.alpha.noSorter,
          })
        )
      );
      const zBufferMatches = (
        shape.zBuffer.flags === parentShape.zBuffer.flags
        && shape.zBuffer.function === parentShape.zBuffer.function
        && shape.zBuffer.decoded.test === parentShape.zBuffer.test
        && shape.zBuffer.decoded.write === parentShape.zBuffer.write
        && shape.zBuffer.decoded.inlineFunction
          === parentShape.zBuffer.inlineFunction
      );
      const materialMatches = (
        shape.material.flags === parentShape.material.flags
        && sameJson(shape.material.ambient, parentShape.material.ambient)
        && sameJson(shape.material.diffuse, parentShape.material.diffuse)
        && sameJson(shape.material.specular, parentShape.material.specular)
        && sameJson(shape.material.emissive, parentShape.material.emissive)
        && shape.material.glossiness === parentShape.material.glossiness
        && shape.material.alpha === parentShape.material.alpha
      );
      const texturingMatches = (
        shape.texturing.flags === parentShape.texturing.flags
        && shape.texturing.applyMode === parentShape.texturing.applyMode
        && shape.texturing.textureCount
          === parentShape.texturing.textureCountField
      );
      return {
        shapeBlockIndex: shape.blockIndex,
        flagsMatch: shape.flags === parentShape.flags,
        alphaMatches,
        zBufferMatches,
        materialMatches,
        texturingMatches,
        stencilMatches: shape.stencil === parentShape.stencil,
      };
    });
    requireCondition(
      targetMatches
        && shapeMatches.every((row) => (
          row.flagsMatch
          && row.alphaMatches
          && row.zBufferMatches
          && row.materialMatches
          && row.texturingMatches
          && row.stencilMatches
        )),
      'parent-evidence-mismatch',
      JSON.stringify({ nifName: target.nifName, targetMatches, shapeMatches }),
    );
    return {
      e181TargetId: target.e181TargetId,
      nifName: target.nifName,
      bytesMatch: true,
      sha256Match: true,
      blockCountMatch: true,
      shapeCountMatch: true,
      shapePropertiesMatch: true,
    };
  });
  const e181Alpha = e181.alphaAndBlendContract;
  requireCondition(
    e181Alpha.bearAlphaFlags === 13036
      && e181Alpha.bearThreshold === 128
      && e181Alpha.bearTest === true
      && e181Alpha.bearBlend === false
      && e181Alpha.bearSourceBlend === 6
      && e181Alpha.bearDestinationBlend === 7
      && e181Alpha.bearTestFunction === 4
      && e181Alpha.bearNoSorter === true
      && e181Alpha.particleAlphaFlags === 4109
      && e181Alpha.particleThreshold === 128
      && e181Alpha.particleTest === false
      && e181Alpha.particleBlend === true
      && e181Alpha.particleSourceBlend === 6
      && e181Alpha.particleDestinationBlend === 0
      && e181Alpha.particleTestFunction === 4
      && e181Alpha.particleNoSorter === false
      && e181Alpha.particleMaterialAlpha === 0.4000000059604645
      && sameJson(e181Alpha.particleMaterialEmissive, [1, 1, 1])
      && e181Alpha.runtimeBlendResultProven === false,
    'parent-evidence-mismatch',
    'E181 alpha contract mismatch',
  );
  const e181Controller = e181.controllerContract;
  requireCondition(
    e181Controller.totalOccurrenceCount === 6
      && e181Controller.shapeUvControllerCount === 4
      && e181Controller.shapeParticleControllerCount === 1
      && e181Controller.ancestorKeyframeControllerCount === 1
      && e181Controller.currentNifParserSupport?.NiUVController === 'parsed'
      && e181Controller.currentNifParserSupport?.NiUVData === 'parsed'
      && e181Controller.currentNifParserSupport?.NiParticleSystemController
        === 'raw-block-only'
      && e181Controller.currentNifParserSupport?.NiKeyframeController
        === 'raw-block-only'
      && e181Controller.currentExporterSerialization === 'none'
      && e181Controller.runtimeAnimationPlaybackProven === false,
    'parent-evidence-mismatch',
    'E181 controller contract mismatch',
  );
  const parentUvRows = e181Controller.shapeUvControllers;
  const e181UvMatches = controllerContract.uvControllers.rows.map((row) => {
    const parentRow = parentUvRows.find((candidate) => (
      candidate.targetId === row.e181TargetId
        && candidate.blockIndex === row.controller.blockIndex
    ));
    requireCondition(
      parentRow !== undefined
        && parentRow.sha256 === row.controller.rawSha256
        && parentRow.targetRef === row.controller.targetRef
        && parentRow.dataRef === row.controller.dataRef
        && parentRow.dataBlock?.sha256 === row.data.rawSha256
        && parentRow.dataBlock?.keyGroupCount === 4
        && parentRow.dataBlock?.nonEmptyKeyGroupCount === 1
        && parentRow.dataBlock?.totalKeyCount === 2
        && parentRow.dataBlock?.nonEmptyKeyGroups?.[0]?.interpolation === 2
        && sameJson(
          parentRow.dataBlock?.nonEmptyKeyGroups?.[0]?.values,
          row.data.groups[1].keys,
        ),
      'parent-evidence-mismatch',
      `E181 UV controller mismatch ${row.nifName}`,
    );
    return {
      nifName: row.nifName,
      controllerShaMatch: true,
      keysMatch: true,
    };
  });
  const parentParticle = e181Controller.shapeParticleControllers[0];
  const parentKeyframe = e181Controller.ancestorKeyframeControllers[0];
  requireCondition(
    parentParticle?.targetId === 33
      && parentParticle?.blockIndex === 17
      && parentParticle?.sha256
        === controllerContract.particle.row.systemController.rawSha256
      && parentParticle?.rawOnly === true
      && parentKeyframe?.targetId === 69
      && parentKeyframe?.blockIndex === 4
      && parentKeyframe?.sha256
        === controllerContract.keyframe.row.controller.rawSha256
      && parentKeyframe?.rawOnly === true
      && sameJson(e181.runtimeMaterialBoundary, {
        originalClientMaterialRendererObserved: false,
        originalClientControllerRuntimeObserved: false,
        originalClientVisibilityRuntimeObserved: false,
        originalClientCollisionRuntimeObserved: false,
        staticShapeFactsOnly: true,
        currentExporterParityProven: false,
      }),
    'parent-evidence-mismatch',
    'E181 raw-only/runtime boundary mismatch',
  );

  const e182 = parents.e182Binary;
  const e182Impl = parents.e182Implementation;
  requireCondition(
    e182.evidenceId === 'E182'
      && e182.runtimeClaim === false
      && sameJson(e182.stateCacheInit?.tables?.['0']?.values, [
        2, 1, 3, 4, 9, 10, 5, 6, 7, 8, 11,
      ])
      && sameJson(e182.stateCacheInit?.tables?.['1']?.values, [
        8, 2, 3, 4, 5, 6, 7, 1,
      ])
      && sameJson(e182.stateCacheInit?.tables?.['4']?.values, [
        2, 3, 2, 3, 3, 2, 1, 1,
      ])
      && sameJson(e182.stateCacheInit?.tables?.['5']?.values, [
        8, 2, 3, 4, 5, 6, 7, 1,
      ])
      && e182.consumerChain?.rawStates?.cull === 22
      && e182.consumerChain?.rawStates?.zWrite === 14
      && e182.consumerChain?.rawStates?.zFunc === 23
      && e182.defaultStateContract?.d3d8AliasBoundary
        ?.rawStateNames?.['14'] === 'ZWRITEENABLE'
      && e182.defaultStateContract?.d3d8AliasBoundary
        ?.rawStateNames?.['23'] === 'ZFUNC'
      && e182.defaultStateContract?.niStencilConstructorDefaults?.drawMode === 0
      && e182.defaultStateContract?.resolvedDefaults
        ?.find((row) => row.field === 'cullMode')?.rawValue === 2
      && e182.defaultStateContract?.resolvedDefaults
        ?.find((row) => row.field === 'zWriteEnable')?.rawValue === 0
      && e182.defaultStateContract?.resolvedDefaults
        ?.find((row) => row.field === 'zFunc')?.rawValue === 8
      && e182.defaultStateContract?.resolvedDefaults
        ?.find((row) => row.field === 'zEnable')?.exactRuntimeBranchValueProven
        === false,
    'parent-evidence-mismatch',
    'E182 binary raw-state contract mismatch',
  );
  const e182ResidualIds = e182Impl.residuals.map((row) => row.id);
  requireCondition(
    e182Impl.runtimeClaim === false
      && sameJson(e182ResidualIds, [
        'E182-R01',
        'E182-R02',
        'E182-R03',
        'E182-R04',
        'E182-R05',
        'E182-R06',
        'E182-R07',
        'E182-R08',
      ])
      && e182Impl.residuals.every((row) => row.status === 'open')
      && e182.openBoundaries?.some((row) => row.includes('runtime active descriptor selection')),
    'parent-evidence-mismatch',
    'E182 residual register drift',
  );

  const e160OpenIds = parents.e160Residuals.residuals
    .filter((row) => row.status === 'open')
    .map((row) => row.id);
  requireCondition(
    parents.e160Residuals.runtimeClaim === false
      && parents.e160Residuals.staticOnly === true
      && sameJson(e160OpenIds, ['E160-R01', 'E160-R02', 'E160-R03']),
    'parent-evidence-mismatch',
    JSON.stringify(e160OpenIds),
  );
  const e165R05 = parents.e165Residuals.residuals.find(
    (row) => row.id === 'E165-R05',
  );
  requireCondition(
    e165R05?.status === 'open'
      && e165R05?.runtimeClaim === false
      && e165R05?.requiredEvidenceGrade === 'R-runtime',
    'parent-evidence-mismatch',
    'E165-R05 drift',
  );
  requireCondition(
    parents.e98FixedPipeline.alphaStateContract?.functionVaHex === '0x00610850'
      && parents.e98FixedPipeline.alphaStateContract?.sourceChecks
        ?.noSorter === undefined
      && parents.e98FixedPipeline.alphaStateContract?.nifAlphaFlagDecoding
        ?.noSorter === 'flags & 0x2000'
      && sameJson(
        parents.e98FixedPipeline.alphaStateContract?.rawStateWrites?.map(
          (row) => row.rawState,
        ),
        [27, 19, 20, 15, 25, 24],
      )
      && parents.e98FixedPipeline.stencilAndCullStateContract
        ?.functionVaHex === '0x00611010'
      && parents.e98FixedPipeline.lightingAndMaterialSourceContract
        ?.lightingEnableRawState === 137
      && sameJson(
        parents.e98FixedPipeline.lightingAndMaterialSourceContract
          ?.materialSourceRawStates,
        [145, 146, 147, 148],
      )
      && parents.e98Controllers.uv?.summary?.controllerCount === 410
      && parents.e98Controllers.keyframe?.records?.length === 1
      && parents.e98Controllers.keyframe.records[0].dataPayload
        ?.rotationKeyCount === 4
      && parents.e98Controllers.particles?.groups?.[0]?.system?.header
        ?.endTime === 16.666667938232422
      && parents.e98Controllers.particles.groups[0].growFades[0].grow
        === 0.3333333432674408
      && parents.e98Controllers.particles.groups[0].growFades[0].fade
        === 0.3333333432674408,
    'parent-evidence-mismatch',
    'E98 alpha/controller parent facts mismatch',
  );
  const e119Rows = [
    'E112-R09',
    'E112-R10',
    'E112-R11',
  ].map((id) => findRequiredById(
    parents.e119Residuals.resolutions,
    id,
    'E119 residual resolution',
  ));
  requireCondition(
    e119Rows.every((row) => (
      row.disposition === 'open-static-refined'
        && row.proposedGrade === 'C'
        && row.stillOpen.length >= 2
    )),
    'parent-evidence-mismatch',
    JSON.stringify(e119Rows.map((row) => ({
      id: row.id,
      disposition: row.disposition,
    }))),
  );
  return {
    E181: {
      pinPath: pinned.byId['e181-nif-contract'].pin.path,
      pinSha256: pinned.byId['e181-nif-contract'].identity.sha256,
      targetCount: e181TargetChecks.length,
      targetChecks: e181TargetChecks,
      uvControllerMatches: e181UvMatches,
      alphaMatches: true,
      rawOnlyParticleAndKeyframeConfirmedInE181: true,
      runtimeBoundaryOpen: true,
    },
    E182: {
      pinPath: pinned.byId['e182-binary-contract'].pin.path,
      pinSha256: pinned.byId['e182-binary-contract'].identity.sha256,
      stateTablesMatch: true,
      rawStateAliasesMatch: true,
      genericDescriptorNotAutoAppliedToExplicitZBuffer: true,
      residualIdsOpen: e182ResidualIds,
      runtimeClaim: false,
    },
    E160: {
      pinPath: pinned.byId['e160-residuals'].pin.path,
      openResidualIds: e160OpenIds,
      runtimeClaim: false,
    },
    E165: {
      pinPath: pinned.byId['e165-residual-register'].pin.path,
      residualId: 'E165-R05',
      status: 'open',
      runtimeClaim: false,
    },
    E98: {
      pinPath: pinned.byId['e98-controllers'].pin.path,
      alphaFunction: '0x00610850',
      keyframeRotationKeyCount: 4,
      portalSystemEndTime: 16.666667938232422,
      portalGrowFade: [0.3333333432674408, 0.3333333432674408],
      portalValuesNotExtrapolated: true,
      residualBoundaryOpen: true,
    },
    E119: {
      pinPath: pinned.byId['e119-residual-resolution'].pin.path,
      openResidualIds: ['E112-R09', 'E112-R10', 'E112-R11'],
      allDispositionOpenStaticRefined: true,
    },
  };
}

export const E185_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E185-R01',
    title: 'Runtime material, alpha, additive, emissive and final pixel proof',
    area: 'material-alpha-runtime',
    status: 'open',
    requiredEvidenceGrade: 'R-runtime',
    summary:
      'Static raw-state formulas and NIF values are closed, but the original runtime material path, additive/emissive shader consumption, draw order and framebuffer result are not observed.',
    stillOpen: Object.freeze([
      'original client per-object raw-state and draw-call trace for alpha, zBuffer and lighting/material submission',
      'final shader or fixed-function consumption of emissive, additive and texture blend state',
      'framebuffer pixel comparison for bear test-only alpha, SuperSpray blend and dark-slot textured shapes',
    ]),
    linkedResidualIds: Object.freeze([
      'E160-R01',
      'E160-R02',
      'E160-R03',
      'E112-R09',
      'E112-R10',
      'E112-R11',
      'E165-R05',
    ]),
  }),
  Object.freeze({
    id: 'E185-R02',
    title: 'noSorter producer bit and consumer boundary',
    area: 'alpha-sorting',
    status: 'open',
    requiredEvidenceGrade: 'R-runtime',
    summary:
      'NiAlphaProperty flags 0x2000 is decoded from the producer definition and present on both bear shapes, but the pinned FUN_00610850 decompilation never reads it and no sorter consumer is traced.',
    stillOpen: Object.freeze([
      'instruction-level consumer of decoded noSorter in the original client',
      'sorting-key generation, transparent queue ordering and draw-order observation',
      'current Web sorter parity or explicit non-parity decision',
    ]),
    linkedResidualIds: Object.freeze(['E160-R01', 'E165-R05']),
  }),
  Object.freeze({
    id: 'E185-R03',
    title: 'UV controller exact runtime sampling, wrap, phase and writeback',
    area: 'uv-controller-runtime',
    status: 'open',
    requiredEvidenceGrade: 'R-runtime',
    summary:
      'Four UV controllers and their quadratic key data are parsed exactly, but exact runtime quadratic evaluation, cycle/wrap semantics, phase/end handling, per-UV-set writeback and 0x005bf9d0/0x005dcff0 per-frame results remain unobserved.',
    stillOpen: Object.freeze([
      'exact post-sampling result of 0x005bf9d0 and 0x005dcff0 for all four UV controllers',
      'wrap, clamp, phase, frequency and end-time behavior at and beyond 6.6666669845581055',
      'UV-set targeting, texture transform composition and per-frame writeback in the original renderer',
    ]),
    linkedResidualIds: Object.freeze(['E165-R05', 'E98-static-controller-boundary']),
  }),
  Object.freeze({
    id: 'E185-R04',
    title: 'SuperSpray full particle payload semantics and simulation',
    area: 'particle-runtime',
    status: 'open',
    requiredEvidenceGrade: 'R-runtime',
    summary:
      'The 2354-byte NiParticleSystemController payload shares the portal-family candidate layout, yet 29 of 55 candidate records are non-finite and 40 slot indexes are out of range; emission, lifetime, velocity, motion, color and randomness semantics are unproved.',
    stillOpen: Object.freeze([
      'field-by-field semantic decoding of the opaque 111-byte pre-state and 55 candidate records',
      'emission rate, birth/death lifetime, velocity, acceleration, rotation, size and color evolution',
      'deterministic and random state evolution across frames, including interaction with the 13-byte trailer',
    ]),
    linkedResidualIds: Object.freeze(['E165-R05', 'E160-R03']),
  }),
  Object.freeze({
    id: 'E185-R05',
    title: 'Empty keyframe playback and product admission',
    area: 'keyframe-controller-runtime',
    status: 'open',
    requiredEvidenceGrade: 'R-runtime',
    summary:
      'Ancestor / Loft02 points to a NiKeyframeController and 12-byte all-zero NiKeyframeData, so all key counts are zero; empty-set playback behavior and whether the controller must be admitted in product remain open.',
    stillOpen: Object.freeze([
      'original client behavior for zero-count rotation, translation and scale key lists',
      'transform reset, identity hold or inert-controller semantics',
      'product admission rule that must not borrow E98 portal rotation keys',
    ]),
    linkedResidualIds: Object.freeze(['E165-R05']),
  }),
  Object.freeze({
    id: 'E185-R06',
    title: 'No-stencil default path and explicit ZBuffer object selection',
    area: 'stencil-zbuffer-runtime',
    status: 'open',
    requiredEvidenceGrade: 'R-runtime',
    summary:
      'All eight target shapes have no explicit NiStencilProperty; seven carry NiZBufferProperty flags 3 and SuperSpray carries flags 1, with a dword function field of 3 while inline bits are zero. Default stencil/cull selection and explicit zBuffer object construction remain open.',
    stillOpen: Object.freeze([
      'original default descriptor, property list and live object path when NiStencilProperty is absent',
      'runtime drawMode, cull, stencil and ZENABLE/ZWRITEENABLE/ZFUNC state for every target',
      'per-object selection of explicit NiZBufferProperty without auto-applying generic descriptor defaults',
    ]),
    linkedResidualIds: Object.freeze([
      'E182-R01',
      'E182-R02',
      'E182-R03',
      'E182-R04',
      'E182-R07',
      'E182-R08',
    ]),
  }),
  Object.freeze({
    id: 'E185-R07',
    title: 'Environment exporter and consumer exact material/controller gap',
    area: 'web-environment-state-gap',
    status: 'open',
    requiredEvidenceGrade: 'A/B-static-plus-R-runtime',
    summary:
      'The environment exporter preserves only partial material fields and raw stencil/zBuffer audit state, drops alpha testFunction/noSorter, applyMode, vertex color, dark slot and all environment controllers, while the renderer does not read rawNifState in draw passes and uses equipment-only native/runtime controllers.',
    stillOpen: Object.freeze([
      'versioned export schema for complete material, alpha, zBuffer, stencil, vertex-color, apply-mode, dark-slot and controller data',
      'environment runtimeAnimation creation and sampling for UV, keyframe and particle controllers',
      'GPU application of exact per-object state with fixed-function fallback parity and rollback criteria',
    ]),
    linkedResidualIds: Object.freeze([
      'E182-R01',
      'E182-R02',
      'E182-R03',
      'E182-R04',
      'E182-R05',
      'E182-R06',
      'E182-R07',
      'E182-R08',
    ]),
  }),
]);

export const E185_IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E185-I01',
    priority: 'P0',
    residualIds: Object.freeze(['E185-R01', 'E185-R02', 'E185-R06', 'E185-R07']),
    requirement:
      'Version the environment material-state export schema so alpha testFunction/noSorter, explicit zBuffer fields, stencil presence/absence, applyMode, vertex colors, lighting mode, dark texture slot and emissive survive without inventing defaults.',
    acceptanceEvidence:
      'A static fixture round-trips all eight E185 shapes and every raw alpha/zBuffer/vertex/texture/material field with no value collapse; absent stencil remains explicit absence.',
    prohibitedShortcut:
      'Do not synthesize NiStencilProperty drawMode=0 or apply doubleSided=true as a substitute for material state.',
  }),
  Object.freeze({
    id: 'E185-I02',
    priority: 'P0',
    residualIds: Object.freeze(['E185-R01', 'E185-R02']),
    requirement:
      'Keep bear alpha-test-only state and SuperSpray alpha-blend-only state separate, and treat noSorter as a documented producer bit with an explicit unresolved consumer policy until runtime evidence exists.',
    acceptanceEvidence:
      'Static assertions preserve flags 13036 versus 4109, test/blend raw-state projections and noSorter=true versus false; product sorting changes cite dedicated consumer evidence.',
    prohibitedShortcut:
      'Do not enable blend for bear, enable alpha test for SuperSpray or infer draw order from flags 0x2000.',
  }),
  Object.freeze({
    id: 'E185-I03',
    priority: 'P0',
    residualIds: Object.freeze(['E185-R06']),
    requirement:
      'Resolve explicit NiZBufferProperty object construction and runtime selection separately from generic descriptor defaults before applying ZWRITEENABLE/ZFUNC values to environment draws.',
    acceptanceEvidence:
      'A per-object descriptor trace or equivalent static proof identifies the selected property object and resulting raw 0x0e/0x17 values for both flags=3 and flags=1 targets.',
    prohibitedShortcut:
      'Do not replace explicit NiZBufferProperty values with generic flags 0x00ec defaults, and do not treat inline zero bits as function index 3.',
  }),
  Object.freeze({
    id: 'E185-I04',
    priority: 'P1',
    residualIds: Object.freeze(['E185-R03', 'E185-R07']),
    requirement:
      'Bind UV controller playback to the native time/frequency/phase lifecycle and prove quadratic sampling, wrap/clamp, UV-set selection and writeback semantics for the four parsed target controllers.',
    acceptanceEvidence:
      'Frame-sampled outputs at start, mid-cycle, end=6.6666669845581055 and wrap boundaries match the original client and current runtime evaluator after explicit contract reconciliation.',
    prohibitedShortcut:
      'Do not claim the static quadratic keys prove exact per-frame 0x005bf9d0/0x005dcff0 or multi-UV-set results.',
  }),
  Object.freeze({
    id: 'E185-I05',
    priority: 'P1',
    residualIds: Object.freeze(['E185-R04', 'E185-R07']),
    requirement:
      'Decode the SuperSpray NiParticleSystemController payload and implement or gate particle emission, lifetime, motion, size/color animation and randomness as a separate simulator contract.',
    acceptanceEvidence:
      'A parser plus deterministic simulation fixture accounts for active particles, birth/death cadence, transforms and random-state behavior across boundary frames.',
    prohibitedShortcut:
      'Do not present the 55-record candidate layout, 27 static cards or 108 vertices as a full SuperSpray simulation or original-product parity.',
  }),
  Object.freeze({
    id: 'E185-I06',
    priority: 'P1',
    residualIds: Object.freeze(['E185-R05', 'E185-R07']),
    requirement:
      'Decide empty keyframe behavior from original-client evidence and encode an explicit product admission policy instead of borrowing unrelated E98 animation keys.',
    acceptanceEvidence:
      'The zero-count / Loft02 controller is observed or statically traced through playback, with identity-hold, reset or inert semantics recorded and tested.',
    prohibitedShortcut:
      'Do not import E98 portal rotation keys or mark the empty controller runtime-closed from static zero counts.',
  }),
  Object.freeze({
    id: 'E185-I07',
    priority: 'P0',
    residualIds: Object.freeze(['E185-R01', 'E185-R02', 'E185-R06', 'E185-R07']),
    requirement:
      'Produce runtime or device-capture evidence for the chosen environment material and alpha path, including emissive/additive behavior, sorting order, property selection and pixels.',
    acceptanceEvidence:
      'One opaque bear fixture and one blended SuperSpray fixture capture raw state calls, draw order, shader/fixed-function inputs and framebuffer output with hooks isolating each unresolved state.',
    prohibitedShortcut:
      'Do not upgrade E185, E160, E112 or E165 runtime residuals using only static disassembly or Web source inspection.',
  }),
  Object.freeze({
    id: 'E185-I08',
    priority: 'P1',
    residualIds: Object.freeze(['E185-R07']),
    requirement:
      'Implement environment runtimeAnimation wiring and exact state consumption behind a versioned contract with feature gating, rollback and dual-run comparison against the current renderer.',
    acceptanceEvidence:
      'Environment packages instantiate and sample UV/keyframe/particle controllers and draw passes consume audited raw state; a reproducible rollback and per-fixture comparison report are attached.',
    prohibitedShortcut:
      'Do not mutate product code during evidence rounds or claim the equipment-only runtime path covers environment meshes.',
  }),
  Object.freeze({
    id: 'E185-I09',
    priority: 'P2',
    residualIds: Object.freeze([
      'E160-R01',
      'E160-R02',
      'E160-R03',
      'E165-R05',
      'E112-R09',
      'E112-R10',
      'E112-R11',
    ]),
    requirement:
      'Keep parent residual dispositions synchronized and close them only when their own runtime acceptance fixtures are satisfied.',
    acceptanceEvidence:
      'Updated parent registers link exact E185 runtime evidence without silently changing parent grades, claims or shared ledgers.',
    prohibitedShortcut:
      'Do not mark E160-R01/R02/R03, E165-R05 or E112-R09/R10/R11 closed from E185 static contracts.',
  }),
]);

export const E185_PROHIBITED_CLAIMS = Object.freeze([
  'E185 proves original runtime material, draw order, device state or pixels',
  'E185 proves the noSorter consumer or transparent sorting behavior',
  'E185 proves exact UV quadratic wrap, phase and per-frame writeback results',
  'E185 is a full SuperSpray particle simulator or emission/lifetime parity claim',
  'empty zero-count keyframe data proves playback or product admission',
  'absence of NiStencilProperty proves default drawMode, cull or GPU behavior',
  'generic descriptor defaults override explicit NiZBufferProperty flags or dword function',
  'bear alpha-test-only state and SuperSpray alpha-blend-only state are interchangeable',
  'E98 or RF-W040 portal GrowFade 0.3333333432674408 values extrapolate to es_firecol',
  'E98 portal rotation keys can be borrowed for the el_dg_obj01 empty keyframe controller',
  'preserving rawNifState or doubleSided evidence applies environment GPU cull/stencil/zBuffer state',
  'the 27-card static particle synthesis proves particle motion or product parity',
  'E185 closes E160/E165/E112 residuals or authorizes direct product-code mutation',
]);

export const E185_DEPENDENCY_ORDER = Object.freeze([
  'Freeze E185 verifier, tests, six artifacts and report.',
  'Capture original runtime property, alpha, zBuffer, cull and pixel evidence for material R01/R02/R06.',
  'Prove UV runtime sampling, wrap/phase and writeback for R03.',
  'Decode and validate SuperSpray payload semantics and simulation for R04.',
  'Prove empty keyframe playback or inert admission for R05.',
  'Implement versioned complete environment export, runtimeAnimation and exact GPU state consumption for R07.',
  'Reconcile parent residual registers and authorize versioned product change with rollback and acceptance.',
]);

function buildImplementationContract({
  sourceContract,
  parentCrossCheck,
  materialContract,
  alphaContract,
  controllerContract,
  reportPath,
}) {
  return {
    staticQuestionsClosedThisRound: [
      'seven target NIF raw material, alpha, zBuffer, stencil, vertex-color and texture-slot census',
      'FUN_00610850 alpha-test/blend raw-state formula, non-interchangeability and noSorter producer caveat',
      'FUN_00610620 explicit NiZBufferProperty raw 0x0e/0x17 formulas without generic-default conflation',
      'FUN_00611010 cull/stencil and FUN_00613f70 lighting/material submission anchors',
      'four UV controllers, empty / Loft02 keyframe, SuperSpray endTime/GrowFade and 55-record candidate layout',
      'current environment exporter, renderer, controller-runtime and NIF parser source gaps',
      'parent E181/E182/E160/E165/E98/E119 boundary reconciliation',
    ],
    sourceStateSummary: {
      environmentMesh: {
        path: sourceContract.environmentMesh.path,
        bytes: sourceContract.environmentMesh.bytes,
        lines: sourceContract.environmentMesh.lines,
        sha256: sourceContract.environmentMesh.sha256,
        rawNifStatePreserved: true,
        rawStateGpuApplication: 'deferred-open',
        testFunctionPreserved: false,
        noSorterPreserved: false,
        applyModePreserved: false,
        vertexColorPreserved: false,
        darkTextureSlotPreserved: false,
        environmentControllerSerialization: false,
        environmentRuntimeAnimationPresent: false,
      },
      environmentRawState: {
        path: sourceContract.environmentRawState.path,
        bytes: sourceContract.environmentRawState.bytes,
        lines: sourceContract.environmentRawState.lines,
        sha256: sourceContract.environmentRawState.sha256,
        gpuVisibleStateApplied: false,
        blockers: [...sourceContract.environmentRawState.blockers],
      },
      worldRenderer: {
        path: sourceContract.worldRenderer.path,
        bytes: sourceContract.worldRenderer.bytes,
        lines: sourceContract.worldRenderer.lines,
        sha256: sourceContract.worldRenderer.sha256,
        rawNifStateGpuApplicationPresent: false,
        environmentWithoutRuntimeFallsBackToNonNativeMaterial: true,
        emissiveShaderConsumed: false,
        runtimeAnimationConsumedForEquipmentOnly: true,
      },
      nifControllerRuntime: {
        path: sourceContract.nifControllerRuntime.path,
        bytes: sourceContract.nifControllerRuntime.bytes,
        lines: sourceContract.nifControllerRuntime.lines,
        sha256: sourceContract.nifControllerRuntime.sha256,
        quadraticSamplingImplemented: true,
        timePhaseCycleImplemented: true,
        uvControllerIndexImplemented: true,
        controllerRuntimePlaybackObserved: false,
      },
      nifFormat: {
        path: sourceContract.nifFormat.path,
        bytes: sourceContract.nifFormat.bytes,
        lines: sourceContract.nifFormat.lines,
        sha256: sourceContract.nifFormat.sha256,
        extraParsersPresent: [
          ...sourceContract.nifFormat.extraParsersPresent,
        ],
        targetRawOnlyTypes: [
          ...sourceContract.nifFormat.targetRawOnlyTypes,
        ],
      },
    },
    materialContractSummary: {
      targets: materialContract.aggregate.targetCount,
      blocks: materialContract.aggregate.blockCount,
      shapes: materialContract.aggregate.shapeCount,
      vertices: materialContract.aggregate.vertexCount,
      triangles: materialContract.aggregate.triangleCount,
      uvSets: materialContract.aggregate.uvSetCount,
      shapesWithStencil: materialContract.aggregate.shapesWithStencil,
      shapesWithAlpha: materialContract.aggregate.shapesWithAlpha,
      darkSlotShapes: materialContract.aggregate.darkSlotShapes.length,
      bearAlphaFlags: 13036,
      particleAlphaFlags: 4109,
      explicitZBufferFlags: { ...materialContract.aggregate.zBufferFlags },
    },
    alphaContractSummary: {
      functionCount: alphaContract.functions.length,
      directCallCount: alphaContract.directCalls.length,
      codeAnchorCount: alphaContract.codeAnchors.length,
      targetCaseCount: alphaContract.targetCases.length,
      noSorterProducerDecoded: true,
      noSorterBitReadInPinnedDecompilation: false,
      noSorterConsumerTraced: false,
      runtimeMaterialOrPixelsObserved: false,
      parentResidualsStillOpen: [
        ...alphaContract.boundary.parentResidualsStillOpen,
      ],
    },
    controllerContractSummary: {
      uvControllers: controllerContract.uvControllers.count,
      keyframeControllers: controllerContract.keyframe.count,
      particleControllers: controllerContract.particle.count,
      particleGrowFadeControllers:
        controllerContract.aggregate.particleGrowFadeControllerCount,
      particleSlotCount: controllerContract.particle.row.systemController.stateHeader.slotCount,
      particleActiveCount:
        controllerContract.particle.row.systemController.stateHeader.activeCount,
      particleFiniteRecordCount:
        controllerContract.particle.row.systemController.records.finiteRecordCount,
      particleNonFiniteRecordCount:
        controllerContract.particle.row.systemController.records.nonFiniteRecordCount,
      keyframeKeyCount:
        controllerContract.keyframe.row.data.nonEmptyKeyCount,
      uvEndTime: controllerContract.uvControllers.allEndTime,
      particleSystemEndTime:
        controllerContract.particle.row.systemController.header.endTime,
      particleGrowFade: [
        controllerContract.particle.row.growFade.grow,
        controllerContract.particle.row.growFade.fade,
      ],
      synthesizedCards:
        controllerContract.particle.row.synthesizedParticleExport.cardCount,
      synthesizedVertices:
        controllerContract.particle.row.synthesizedParticleExport.expectedWebVertexCount,
      synthesizedIndices:
        controllerContract.particle.row.synthesizedParticleExport.expectedWebIndexCount,
      candidateLayoutOnly: true,
      runtimeAnimationObserved: false,
    },
    parentEvidenceCrossCheck: parentCrossCheck,
    residuals: E185_RESIDUALS.map((row) => ({
      ...row,
      stillOpen: [...row.stillOpen],
      linkedResidualIds: [...row.linkedResidualIds],
    })),
    residualSummary: {
      total: E185_RESIDUALS.length,
      open: E185_RESIDUALS.filter((row) => row.status === 'open').length,
      closedThisRound: 0,
      ids: E185_RESIDUALS.map((row) => row.id),
    },
    implementationRequirements: E185_IMPLEMENTATION_REQUIREMENTS.map(
      (row) => ({
        ...row,
        residualIds: [...row.residualIds],
      }),
    ),
    dependencyOrder: [...E185_DEPENDENCY_ORDER],
    prohibitedClaims: [...E185_PROHIBITED_CLAIMS],
    acceptanceCommands: [
      'node --check gayax-web/scripts/verify-e185-material-controller-state.mjs',
      'node --check gayax-web/test/e185-material-controller-state.test.js',
      'node gayax-web/scripts/verify-e185-material-controller-state.mjs --write',
      'node gayax-web/scripts/verify-e185-material-controller-state.mjs --verify',
      'node gayax-web/scripts/verify-e185-material-controller-state.mjs',
      'node --test --test-reporter=spec gayax-web/test/e185-*.test.js',
    ],
    report: {
      path: reportPath,
      outputSetMember: false,
    },
    runtimeClaim: false,
    staticOnly: true,
    evidenceGrade: 'C',
  };
}

function buildEvidenceDocument({
  pinnedInputs,
  materialContract,
  alphaContract,
  controllerContract,
  sourceContract,
  parentCrossCheck,
  implementationContract,
}) {
  const residualSummary = implementationContract.residualSummary;
  return {
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readonlyBoundary: { ...READONLY_BOUNDARY },
    inputPins: structuredClone(pinnedInputs),
    sourceStateContract: structuredClone(sourceContract),
    closureSummary: {
      materialStateCensusClosed: true,
      alphaProducerFormulaClosed: true,
      alphaProducerConsumersClosed: false,
      explicitZBufferFormulaClosed: true,
      explicitZBufferRuntimeSelectionClosed: false,
      noStencilDefaultPathClosed: false,
      uvStaticKeysClosed: true,
      uvRuntimePlaybackClosed: false,
      keyframeStaticZeroCountClosed: true,
      keyframePlaybackAdmissionClosed: false,
      particleCandidateLayoutClosed: true,
      particleSimulationClosed: false,
      environmentExporterFullStateClosed: false,
      environmentRendererGpuStateClosed: false,
      parentResidualsStillOpen: [
        'E160-R01',
        'E160-R02',
        'E160-R03',
        'E165-R05',
        'E112-R09',
        'E112-R10',
        'E112-R11',
      ],
      openResidualIds: [...residualSummary.ids],
    },
    correctionHighlights: {
      noStencilShapes: materialContract.aggregate.shapesWithStencil,
      bearAlphaTestOnly: true,
      bearAlphaNoSorterProducerOnly: true,
      particleAlphaBlendOnly: true,
      superSprayZBufferFlags: 1,
      defaultZBufferFlags: 3,
      genericDescriptorNotAutoAppliedToExplicitZBuffer: true,
      darkSlotsRetainedOnlyAsNifEvidence:
        materialContract.correctionFacts.darkSlotsUseUvSetOne,
      uvKeyframeRuntimeNotProven: true,
      emptyKeyframeNotBorrowedFromE98: true,
      portalGrowFadeNotExtrapolated: true,
      superSprayGrowFade:
        controllerContract.particle.row.parentCorrections.growFadeGrow,
      particleCandidateLayoutOnly: true,
      environmentRawStateAuditOnly:
        !sourceContract.environmentRawState.gpuVisibleStateApplied,
    },
    parentCrossCheck,
    residualSummary: {
      ...residualSummary,
      ids: [...residualSummary.ids],
    },
    totals: {
      inputPins: pinnedInputs.length,
      binaryFunctions: alphaContract.functions.length,
      directCalls: alphaContract.directCalls.length,
      additionalCodeAnchors: alphaContract.codeAnchors.length,
      targetNifs: materialContract.aggregate.targetCount,
      targetBlocks: materialContract.aggregate.blockCount,
      shapes: materialContract.aggregate.shapeCount,
      vertices: materialContract.aggregate.vertexCount,
      triangles: materialContract.aggregate.triangleCount,
      uvSets: materialContract.aggregate.uvSetCount,
      alphaShapes: materialContract.aggregate.shapesWithAlpha,
      stencilShapes: materialContract.aggregate.shapesWithStencil,
      darkSlotShapes: materialContract.aggregate.darkSlotShapes.length,
      uvControllers: controllerContract.uvControllers.count,
      keyframeControllers: controllerContract.keyframe.count,
      particleControllers: controllerContract.particle.count,
      particleGrowFadeControllers:
        controllerContract.aggregate.particleGrowFadeControllerCount,
      particleSlotCount:
        controllerContract.particle.row.systemController.stateHeader.slotCount,
      particleActiveCount:
        controllerContract.particle.row.systemController.stateHeader.activeCount,
      particleFiniteRecords:
        controllerContract.particle.row.systemController.records.finiteRecordCount,
      particleNonFiniteRecords:
        controllerContract.particle.row.systemController.records.nonFiniteRecordCount,
      particleOutOfRangeSlotIndexes:
        controllerContract.particle.row.systemController.records.outOfRangeSlotIndexCount,
      particleSynthesizedCards:
        controllerContract.particle.row.synthesizedParticleExport.cardCount,
      particleSynthesizedVertices:
        controllerContract.particle.row.synthesizedParticleExport.expectedWebVertexCount,
      particleSynthesizedTriangles:
        controllerContract.particle.row.synthesizedParticleExport.expectedWebTriangleCount,
      particleSynthesizedIndices:
        controllerContract.particle.row.synthesizedParticleExport.expectedWebIndexCount,
      openResiduals: residualSummary.open,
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

export function verifyArtifactInvariants({
  evidence,
  materialStateContract,
  alphaRuntimeContract,
  controllerContract,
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
      && typeof document.purpose === 'string'
      && document.purpose.length > 0
  );
  const expectedDocs = {
    'evidence.json': evidence,
    'material-state-contract.json': materialStateContract,
    'alpha-runtime-contract.json': alphaRuntimeContract,
    'controller-contract.json': controllerContract,
    'implementation-contract.json': implementationContract,
  };
  const identityMatchesPin = (identity, pinId) => {
    const pin = INPUT_PINS.find((row) => row.id === pinId);
    return (
      pin !== undefined
      && identity?.path === pin.path
      && identity?.bytes === pin.bytes
      && identity?.lines === pin.lines
      && identity?.sha256 === pin.sha256
    );
  };

  expectCheck(
    checks,
    'E185-A001-evidence-identity',
    expectedMetadata(evidence)
      && evidence.schema === OUTPUT_SCHEMAS['evidence.json']
      && evidence.artifact === 'evidence',
    'evidence metadata drift',
  );
  expectCheck(
    checks,
    'E185-A002-readonly-boundary',
    Object.entries(READONLY_BOUNDARY).every(([key, value]) => (
      evidence.readonlyBoundary?.[key] === value
    ))
      && evidence.readonlyBoundary?.verifierStaticOnly === true
      && evidence.readonlyBoundary?.runtimeClaim === false
      && evidence.readonlyBoundary?.productCodeModifiedByVerifier === false
      && evidence.readonlyBoundary?.gitWritePerformedByVerifier === false,
    JSON.stringify(evidence.readonlyBoundary),
  );
  expectCheck(
    checks,
    'E185-A003-input-pins',
    evidence.inputPins?.length === 32
      && new Set(evidence.inputPins.map((pin) => pin.id)).size === 32
      && new Set(evidence.inputPins.map((pin) => pin.path)).size === 32
      && evidence.inputPins.every((pin) => (
        pin.matched === true
        && pin.bytes > 0
        && pin.lines > 0
        && pin.sha256.length === 64
      ))
      && sameJson(
        evidence.inputPins.map((pin) => [
          pin.id,
          pin.role,
          pin.path,
          pin.bytes,
          pin.lines,
          pin.sha256,
        ]),
        INPUT_PINS.map((pin) => [
          pin.id,
          pin.role,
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
    'E185-A004-evidence-totals',
    evidence.totals?.inputPins === 32
      && evidence.totals?.binaryFunctions === 7
      && evidence.totals?.directCalls === 5
      && evidence.totals?.additionalCodeAnchors === 3
      && evidence.totals?.targetNifs === 7
      && evidence.totals?.targetBlocks === 96
      && evidence.totals?.shapes === 8
      && evidence.totals?.vertices === 833
      && evidence.totals?.triangles === 934
      && evidence.totals?.uvSets === 12
      && evidence.totals?.alphaShapes === 3
      && evidence.totals?.stencilShapes === 0
      && evidence.totals?.darkSlotShapes === 4
      && evidence.totals?.uvControllers === 4
      && evidence.totals?.keyframeControllers === 1
      && evidence.totals?.particleControllers === 1
      && evidence.totals?.particleSlotCount === 55
      && evidence.totals?.particleActiveCount === 9
      && evidence.totals?.particleFiniteRecords === 26
      && evidence.totals?.particleNonFiniteRecords === 29
      && evidence.totals?.particleOutOfRangeSlotIndexes === 40
      && evidence.totals?.particleSynthesizedCards === 27
      && evidence.totals?.particleSynthesizedVertices === 108
      && evidence.totals?.particleSynthesizedTriangles === 54
      && evidence.totals?.particleSynthesizedIndices === 162
      && evidence.totals?.openResiduals === 7
      && evidence.totals?.implementationRequirements === 9,
    JSON.stringify(evidence.totals),
  );
  expectCheck(
    checks,
    'E185-A005-evidence-closure-summary',
    evidence.closureSummary?.materialStateCensusClosed === true
      && evidence.closureSummary?.alphaProducerFormulaClosed === true
      && evidence.closureSummary?.alphaProducerConsumersClosed === false
      && evidence.closureSummary?.explicitZBufferFormulaClosed === true
      && evidence.closureSummary?.explicitZBufferRuntimeSelectionClosed === false
      && evidence.closureSummary?.noStencilDefaultPathClosed === false
      && evidence.closureSummary?.uvStaticKeysClosed === true
      && evidence.closureSummary?.uvRuntimePlaybackClosed === false
      && evidence.closureSummary?.keyframeStaticZeroCountClosed === true
      && evidence.closureSummary?.keyframePlaybackAdmissionClosed === false
      && evidence.closureSummary?.particleCandidateLayoutClosed === true
      && evidence.closureSummary?.particleSimulationClosed === false
      && evidence.closureSummary?.environmentExporterFullStateClosed === false
      && evidence.closureSummary?.environmentRendererGpuStateClosed === false
      && sameJson(evidence.closureSummary?.openResidualIds, [
        'E185-R01',
        'E185-R02',
        'E185-R03',
        'E185-R04',
        'E185-R05',
        'E185-R06',
        'E185-R07',
      ]),
    JSON.stringify(evidence.closureSummary),
  );
  expectCheck(
    checks,
    'E185-A006-material-identity',
    expectedMetadata(materialStateContract)
      && materialStateContract.schema
        === OUTPUT_SCHEMAS['material-state-contract.json']
      && materialStateContract.artifact === 'material-state-contract',
    'material contract metadata drift',
  );
  expectCheck(
    checks,
    'E185-A007-material-archive',
    materialStateContract.archive?.path === SPECIALS_GRS_PIN.path
      && materialStateContract.archive?.bytes === 25584414
      && materialStateContract.archive?.lines === 88323
      && materialStateContract.archive?.sha256 === SPECIALS_GRS_PIN.sha256
      && materialStateContract.archive?.version === 0
      && materialStateContract.archive?.dataLength === 25575585
      && materialStateContract.archive?.root === '/tobjects/specials'
      && materialStateContract.archive?.directoryOffset === 84
      && materialStateContract.archive?.dataOffset === 8829
      && materialStateContract.archive?.entryCount === 191
      && materialStateContract.archive?.nifEntryCount === 190
      && materialStateContract.archive?.targetEntryCount === 7,
    JSON.stringify(materialStateContract.archive),
  );
  const materialAggregate = materialStateContract.aggregate;
  expectCheck(
    checks,
    'E185-A008-material-aggregate',
    materialAggregate?.targetCount === 7
      && materialAggregate?.blockCount === 96
      && materialAggregate?.shapeCount === 8
      && materialAggregate?.vertexCount === 833
      && materialAggregate?.triangleCount === 934
      && materialAggregate?.uvSetCount === 12
      && materialAggregate?.shapesWithVertexColors === 1
      && materialAggregate?.shapesWithStencil === 0
      && materialAggregate?.shapesWithAlpha === 3
      && materialAggregate?.shapesWithMaterial === 8
      && materialAggregate?.shapesWithZBuffer === 8
      && materialAggregate?.shapesWithVertexColor === 8
      && materialAggregate?.shapesWithTexturing === 8,
    JSON.stringify(materialAggregate),
  );
  const expectedTargets = [
    ['ge_bearskin.NIF', 20, 11, 1, 1548, '90c990cb67a7fd0dea0947a96c6e9addbe8180e4882271882f0af1bfbd5f795f'],
    ['ge_bearskin02.NIF', 21, 11, 1, 1552, '6a18756555d023c258e10d86dc3dcfb6fae08cd218a0524b96e2507068006634'],
    ['es_firecol.NIF', 33, 24, 2, 20185, 'b2441f06160fc36c867b85ccf565b49d48d91399c8695dcde4b0adea8b3b8e41'],
    ['el_dg_obj01.NIF', 69, 14, 1, 10091, '903c40b2b93c6793c7ce91f38233d6fd86429c7b30aed7a41066ed649bfd568d'],
    ['el_dg_obj04.NIF', 72, 12, 1, 7492, '9547410d9f1ca348f51487a9583391c0bb2ae59b4059fa0fff8ac767e01f2f07'],
    ['el_dg_obj05.NIF', 73, 12, 1, 6542, '0eb0dc25fc8252f5311fb52261e7c958b122134b2ce4e49dfae7ab5ad30034ca'],
    ['el_dg_obj06.NIF', 74, 12, 1, 6559, '5a63fc18ca812b173af7928053f1a4cab76e5b7017ea5caf5fa8248f29df9ac0'],
  ];
  expectCheck(
    checks,
    'E185-A009-material-targets',
    sameJson(
      materialStateContract.targets?.map((target) => [
        target.nifName,
        target.e181TargetId,
        target.blockCount,
        target.shapeCount,
        target.archive.decodedBytes,
        target.archive.decodedSha256,
      ]),
      expectedTargets,
    ),
    JSON.stringify(materialStateContract.targets?.map((target) => [
      target.nifName,
      target.e181TargetId,
      target.blockCount,
      target.shapeCount,
      target.archive.decodedBytes,
      target.archive.decodedSha256,
    ])),
  );
  expectCheck(
    checks,
    'E185-A010-material-modes-and-presence',
    sameJson(materialAggregate?.applyModes, { 0: 4, 2: 4 })
      && sameJson(materialAggregate?.vertexModes, { 0: 7, 2: 1 })
      && sameJson(materialAggregate?.lightingModes, { 1: 8 })
      && sameJson(materialAggregate?.zBufferFlags, { 1: 1, 3: 7 })
      && sameJson(materialAggregate?.zBufferFunctions, { 3: 8 })
      && sameJson(materialAggregate?.alphaFlags, { 4109: 1, 13036: 2 }),
    JSON.stringify({
      applyModes: materialAggregate?.applyModes,
      vertexModes: materialAggregate?.vertexModes,
      lightingModes: materialAggregate?.lightingModes,
      zBufferFlags: materialAggregate?.zBufferFlags,
      zBufferFunctions: materialAggregate?.zBufferFunctions,
      alphaFlags: materialAggregate?.alphaFlags,
    }),
  );
  expectCheck(
    checks,
    'E185-A011-material-bear-pair',
    sameJson(
      materialStateContract.pairwiseTargetFacts?.bearPair
        ?.equalPayloadBlockIndexes,
      [0, 1, 2, 5, 6, 8, 9],
    )
      && sameJson(
        materialStateContract.pairwiseTargetFacts?.bearPair
          ?.equalRawBlockIndexes,
        [0, 1, 2, 5, 6, 8, 9],
      )
      && sameJson(
        materialStateContract.pairwiseTargetFacts?.bearPair
          ?.differingBlockIndexes,
        [3, 4, 7, 10],
      )
      && materialStateContract.pairwiseTargetFacts?.bearPair
        ?.targetPropertyPayloadIdentity?.allEqual === true,
    JSON.stringify(materialStateContract.pairwiseTargetFacts),
  );
  expectCheck(
    checks,
    'E185-A012-material-dark-slots',
    sameJson(
      materialAggregate?.darkSlotShapes,
      [
        {
          nifName: 'el_dg_obj01.NIF',
          shapeBlockIndex: 6,
          slots: ['base', 'dark'],
        },
        {
          nifName: 'el_dg_obj04.NIF',
          shapeBlockIndex: 4,
          slots: ['base', 'dark'],
        },
        {
          nifName: 'el_dg_obj05.NIF',
          shapeBlockIndex: 4,
          slots: ['base', 'dark'],
        },
        {
          nifName: 'el_dg_obj06.NIF',
          shapeBlockIndex: 4,
          slots: ['base', 'dark'],
        },
      ],
    )
      && materialStateContract.correctionFacts
        ?.darkSlotsAreRealVisibleShapeSlots === true
      && materialStateContract.correctionFacts?.darkSlotsUseUvSetOne === true,
    JSON.stringify(materialAggregate?.darkSlotShapes),
  );
  expectCheck(
    checks,
    'E185-A013-material-correction-facts',
    materialStateContract.correctionFacts?.noStencilTargetCount === 8
      && materialStateContract.correctionFacts
        ?.missingStencilDoesNotAuthorizeDefaultDrawMode === true
      && materialStateContract.correctionFacts?.bearAlphaFlags === 13036
      && materialStateContract.correctionFacts?.bearAlphaIsTestOnly === true
      && materialStateContract.correctionFacts?.particleAlphaFlags === 4109
      && materialStateContract.correctionFacts?.particleAlphaIsBlendOnly === true
      && materialStateContract.correctionFacts?.particleMaterialAlpha
        === 0.4000000059604645
      && sameJson(
        materialStateContract.correctionFacts?.particleEmissive,
        [1, 1, 1],
      )
      && materialStateContract.correctionFacts?.superSprayZBufferFlags === 1
      && materialStateContract.correctionFacts?.superSprayZBufferFunction === 3
      && materialStateContract.correctionFacts?.defaultZBufferFlags === 3
      && materialStateContract.correctionFacts?.defaultZBufferFunction === 3
      && materialStateContract.correctionFacts
        ?.inlineFunctionBitsAreAllZero === true
      && materialStateContract.correctionFacts
        ?.explicitZBufferFunctionFieldIsThree === true,
    JSON.stringify(materialStateContract.correctionFacts),
  );
  expectCheck(
    checks,
    'E185-A014-material-boundary',
    materialStateContract.boundary?.staticNifFactsOnly === true
      && materialStateContract.boundary
        ?.runtimeMaterialOrPixelResultObserved === false
      && materialStateContract.boundary?.noSorterConsumerClosed === false
      && materialStateContract.boundary
        ?.explicitZBufferRuntimeObjectPathClosed === false
      && materialStateContract.boundary?.stencilAbsenceDefaultPathClosed
        === false,
    JSON.stringify(materialStateContract.boundary),
  );

  expectCheck(
    checks,
    'E185-A015-alpha-identity',
    expectedMetadata(alphaRuntimeContract)
      && alphaRuntimeContract.schema
        === OUTPUT_SCHEMAS['alpha-runtime-contract.json']
      && alphaRuntimeContract.artifact === 'alpha-runtime-contract',
    'alpha contract metadata drift',
  );
  expectCheck(
    checks,
    'E185-A016-alpha-binary-identity',
    alphaRuntimeContract.binary?.bytes === 4337664
      && alphaRuntimeContract.binary?.sha256 === CLIENT_BINARY_PIN.sha256
      && alphaRuntimeContract.binary?.pe?.machine === '0x0000014c'
      && alphaRuntimeContract.binary?.pe?.sectionCount === 5
      && alphaRuntimeContract.binary?.pe?.optionalMagic === '0x0000010b'
      && alphaRuntimeContract.binary?.pe?.imageBase === '0x00400000'
      && alphaRuntimeContract.binary?.pe?.entryPointVa === '0x00595bd0'
      && sameJson(
        alphaRuntimeContract.binary?.pe?.sections?.map((row) => row.name),
        ['.text', '.rdata', '.data', '.data1', '.rsrc'],
      )
      && alphaRuntimeContract.functions?.length === 7
      && alphaRuntimeContract.directCalls?.length === 5
      && alphaRuntimeContract.codeAnchors?.length === 3,
    JSON.stringify({
      binary: alphaRuntimeContract.binary,
      functions: alphaRuntimeContract.functions?.length,
      directCalls: alphaRuntimeContract.directCalls?.length,
      codeAnchors: alphaRuntimeContract.codeAnchors?.length,
    }),
  );
  expectCheck(
    checks,
    'E185-A017-alpha-tables',
    sameJson(
      alphaRuntimeContract.tables?.alphaStateIndexTable,
      ALPHA_STATE_INDEX_TABLE,
    )
      && sameJson(
        alphaRuntimeContract.tables?.alphaTestFunctionTable,
        ALPHA_TEST_FUNCTION_TABLE,
      )
      && sameJson(alphaRuntimeContract.tables?.stencilTableA, STENCIL_TABLE_A)
      && sameJson(alphaRuntimeContract.tables?.stencilTableB, STENCIL_TABLE_B)
      && sameJson(alphaRuntimeContract.tables?.cullTableC, CULL_TABLE_C)
      && sameJson(
        alphaRuntimeContract.tables?.zFunctionTable,
        Z_FUNCTION_TABLE,
      )
      && sameJson(alphaRuntimeContract.tables?.tableOffsets, {
        alphaStateIndex: '+0x0e8',
        alphaTestFunction: '+0x114',
        stencilA: '+0x15c',
        stencilB: '+0x17c',
        cull: '+0x194',
        selector: '+0x1b4',
        zFunction: '+0x1c8',
      }),
    JSON.stringify(alphaRuntimeContract.tables),
  );
  expectCheck(
    checks,
    'E185-A018-alpha-direct-calls',
    alphaRuntimeContract.directCalls?.every((row) => row.matched === true)
      && sameJson(
        alphaRuntimeContract.directCalls?.map((row) => [
          row.siteVirtualAddress,
          row.bytesHex,
          row.targetVirtualAddress,
        ]),
        [
          ['0x006089db', 'e8407c0000', '0x00610620'],
          ['0x00610665', 'e8e6010000', '0x00610850'],
          ['0x006107a1', 'e86a080000', '0x00611010'],
          ['0x006107b2', 'e849960000', '0x00619e00'],
          ['0x006107bd', 'e89e960000', '0x00619e60'],
        ],
      ),
    JSON.stringify(alphaRuntimeContract.directCalls),
  );
  expectCheck(
    checks,
    'E185-A019-alpha-function-anchors',
    sameJson(
      alphaRuntimeContract.functions?.map((row) => row.id),
      [
        'FUN_00610850',
        'FUN_00610620',
        'FUN_00611010',
        'FUN_00613f70',
        'FUN_00619c10',
        'FUN_00619e00',
        'FUN_00619e60',
      ],
    )
      && alphaRuntimeContract.functions?.every((row) => (
        row.matched === true
        && row.prefixSha256.length === 64
        && row.ghidraSha256.length === 64
        && row.markers.length > 0
      ))
      && alphaRuntimeContract.codeAnchors?.every((row) => (
        row.matched === true && row.prefixSha256.length === 64
      )),
    'function or code anchor mismatch',
  );
  const alphaContract = alphaRuntimeContract.alphaStateContract;
  expectCheck(
    checks,
    'E185-A020-alpha-decode-and-writes',
    alphaContract?.functionId === 'FUN_00610850'
      && alphaContract.decode?.blendBit === 0
      && alphaContract.decode?.sourceBlendExpression
        === '(flags >> 1) & 0x000f'
      && alphaContract.decode?.destinationBlendExpression
        === '(flags >> 5) & 0x000f'
      && alphaContract.decode?.testMask === '0x0200'
      && alphaContract.decode?.testFunctionExpression
        === '(flags >> 10) & 0x0007'
      && alphaContract.decode?.threshold === 'u8 object+0x18'
      && alphaContract.decode?.noSorterBit === 13
      && alphaContract.decode?.noSorterMask === '0x2000'
      && sameJson(
        alphaContract.rawStateWrites?.map((row) => [
          row.rawState,
          row.source,
          row.conditional,
        ]),
        [
          [27, 'flags & 0x0001', 'enable when blend true; disable when blend false'],
          [19, 'alphaStateIndexTable[(flags >> 1) & 0x000f]', 'written inside blend=true branch'],
          [20, 'alphaStateIndexTable[(flags >> 5) & 0x000f]', 'written inside blend=true branch'],
          [15, 'flags & 0x0200', 'enable when test true; helper-disabled when test false'],
          [25, 'alphaTestFunctionTable[(flags >> 10) & 0x0007]', 'written inside test=true branch'],
          [24, 'u8 threshold at object+0x18', 'written inside test=true branch'],
        ],
      )
      && alphaContract.noSorterObservation?.producerFieldDecoded === true
      && alphaContract.noSorterObservation?.bitReadInPinnedDecompilation
        === false
      && alphaContract.noSorterObservation?.consumerTraced === false
      && alphaContract.noSorterObservation?.sortingBehaviorObserved === false
      && alphaContract.noSorterObservation?.residualId === 'E185-R02',
    JSON.stringify(alphaContract),
  );
  const bearCases = alphaRuntimeContract.targetCases?.filter((row) => (
    row.alpha.flags === 13036
  ));
  expectCheck(
    checks,
    'E185-A021-alpha-bear-case',
    bearCases?.length === 2
      && bearCases.every((row) => (
        row.alpha.threshold === 128
        && row.alpha.thresholdNormalized === 0.501960784314
        && row.alpha.test === true
        && row.alpha.blend === false
        && row.alpha.sourceBlend === 6
        && row.alpha.destinationBlend === 7
        && row.alpha.testFunction === 4
        && row.alpha.noSorter === true
        && row.alpha.rawTableProjection.alphaBlendEnable === 0
        && row.alpha.rawTableProjection.sourceBlendRawState === null
        && row.alpha.rawTableProjection.destinationBlendRawState === null
        && row.alpha.rawTableProjection.alphaTestEnable === 1
        && row.alpha.rawTableProjection.testFunctionRawState === 5
        && row.alpha.rawTableProjection.alphaReferenceRawState === 128
        && row.zBuffer.flags === 3
        && row.zBuffer.functionCode === 3
        && row.zBuffer.writeBit === 1
        && row.zBuffer.testBit === 1
        && row.zBuffer.staticRaw14 === 1
        && row.zBuffer.staticRaw23 === 4
        && row.material.alpha === 1
        && sameJson(row.material.emissive, [0, 0, 0])
      )),
    JSON.stringify(bearCases),
  );
  const particleAlphaCase = alphaRuntimeContract.targetCases?.find((row) => (
    row.nifName === 'es_firecol.NIF' && row.shapeBlockIndex === 16
  ));
  expectCheck(
    checks,
    'E185-A022-alpha-particle-case',
    particleAlphaCase?.alpha.threshold === 128
      && particleAlphaCase?.alpha.test === false
      && particleAlphaCase?.alpha.blend === true
      && particleAlphaCase?.alpha.sourceBlend === 6
      && particleAlphaCase?.alpha.destinationBlend === 0
      && particleAlphaCase?.alpha.testFunction === 4
      && particleAlphaCase?.alpha.noSorter === false
      && particleAlphaCase?.alpha.rawTableProjection.alphaBlendEnable === 1
      && particleAlphaCase?.alpha.rawTableProjection.sourceBlendRawState === 5
      && particleAlphaCase?.alpha.rawTableProjection.destinationBlendRawState
        === 2
      && particleAlphaCase?.alpha.rawTableProjection.alphaTestEnable === 0
      && particleAlphaCase?.alpha.rawTableProjection.testFunctionRawState
        === null
      && particleAlphaCase?.alpha.rawTableProjection.alphaReferenceRawState
        === null
      && particleAlphaCase?.zBuffer.flags === 1
      && particleAlphaCase?.zBuffer.functionCode === 3
      && particleAlphaCase?.zBuffer.writeBit === 0
      && particleAlphaCase?.zBuffer.testBit === 1
      && particleAlphaCase?.zBuffer.staticRaw14 === 0
      && particleAlphaCase?.zBuffer.staticRaw23 === 4
      && particleAlphaCase?.material.alpha === 0.4000000059604645
      && sameJson(particleAlphaCase?.material.emissive, [1, 1, 1]),
    JSON.stringify(particleAlphaCase),
  );
  expectCheck(
    checks,
    'E185-A023-alpha-default-z',
    alphaRuntimeContract.fixedPropertyContract?.explicitZBuffer?.cases
      ?.defaultZBufferFlags3Function3?.shapeCount === 7
      && alphaRuntimeContract.fixedPropertyContract.explicitZBuffer.cases
        .defaultZBufferFlags3Function3.staticRaw14 === 1
      && alphaRuntimeContract.fixedPropertyContract.explicitZBuffer.cases
        .defaultZBufferFlags3Function3.staticRaw23 === 4
      && alphaRuntimeContract.fixedPropertyContract.explicitZBuffer.cases
        .superSprayFlags1Function3?.shapeCount === 1
      && alphaRuntimeContract.fixedPropertyContract.explicitZBuffer.cases
        .superSprayFlags1Function3.staticRaw14 === 0
      && alphaRuntimeContract.fixedPropertyContract.explicitZBuffer.cases
        .superSprayFlags1Function3.staticRaw23 === 4
      && alphaRuntimeContract.fixedPropertyContract.explicitZBuffer
        .inlineBitsAreZeroOnAllTargets === true,
    JSON.stringify(alphaRuntimeContract.fixedPropertyContract?.explicitZBuffer),
  );
  expectCheck(
    checks,
    'E185-A024-alpha-non-interchangeability',
    alphaContract?.nonInterchangeability?.bearTestDoesNotEnableBlend === true
      && alphaContract.nonInterchangeability.particleBlendDoesNotEnableTest
        === true
      && alphaContract.nonInterchangeability
        .testOnlySubmitsReferenceAndFunction === true
      && alphaContract.nonInterchangeability
        .blendOnlySubmitsFactorsNotTestFields === true
      && alphaRuntimeContract.nonInterchangeableCases?.bear?.alphaFlags
        === 13036
      && alphaRuntimeContract.nonInterchangeableCases?.bear
        ?.materialEmissive?.join(',') === '0,0,0'
      && alphaRuntimeContract.nonInterchangeableCases?.superSpray
        ?.alphaFlags === 4109
      && alphaRuntimeContract.nonInterchangeableCases?.superSpray
        ?.materialAlpha === 0.4000000059604645
      && alphaRuntimeContract.nonInterchangeableCases?.superSpray
        ?.materialEmissive?.join(',') === '1,1,1',
    JSON.stringify(alphaContract?.nonInterchangeability),
  );
  const explicitZ = alphaRuntimeContract.fixedPropertyContract?.explicitZBuffer;
  expectCheck(
    checks,
    'E185-A025-alpha-z-object-boundary',
    explicitZ?.expressions?.rawState14 === '(flags >> 1) & 1'
      && explicitZ.expressions.rawState23
        === '(flags & 1) ? zFunctionTable[function] : 8'
      && explicitZ.fieldOffsets?.flags === 'object+0x14'
      && explicitZ.fieldOffsets?.functionDword === 'object+0x18'
      && sameJson(explicitZ.parentBGradeAliases, {
        rawState14: 'ZWRITEENABLE',
        rawState23: 'ZFUNC',
        rawState22: 'CULLMODE',
        aliasSource: 'E182 binary-state-contract',
        grade: 'B-api-alias-not-device-observed',
      })
      && explicitZ.doNotUseInlineFunctionBitsAsFunctionIndex === true
      && explicitZ.exactObjectConstructionAndDescriptorSelectionOpen === true
      && explicitZ.residualId === 'E185-R06',
    JSON.stringify(explicitZ),
  );
  const fixedProps = alphaRuntimeContract.fixedPropertyContract;
  expectCheck(
    checks,
    'E185-A026-alpha-stencil-cull-contract',
    sameJson(fixedProps?.callOrder, [
      'FUN_00610850',
      'FUN_0060f810',
      'FUN_00610e00',
      'FUN_00611010',
      'FUN_00619e00',
      'FUN_00619e60',
    ])
      && fixedProps?.stencilAndCull?.functionId === 'FUN_00611010'
      && sameJson(
        fixedProps?.stencilAndCull?.rawStateWrites?.map((row) => [
          row.rawState,
          row.source,
        ]),
        [
          [56, 'stencilTableA[testFunction]'],
          [57, 'reference at +0x20'],
          [58, 'mask at +0x24'],
          [53, 'stencilTableB[failAction at +0x28]'],
          [54, 'stencilTableB[zFailAction at +0x2c]'],
          [55, 'stencilTableB[passAction at +0x30]'],
          [52, 'enabled byte at +0x18'],
        ],
      )
      && fixedProps.stencilAndCull.cullExpression
        === 'cullTableC[selector(+0x1b4) + object.drawMode(+0x34) * 2]'
      && fixedProps.stencilAndCull.targetStencilPresentCount === 0
      && fixedProps.stencilAndCull.defaultObjectAndLiveCullSelectionClosed
        === false
      && fixedProps.stencilAndCull.residualId === 'E185-R06',
    JSON.stringify(fixedProps?.stencilAndCull),
  );
  expectCheck(
    checks,
    'E185-A027-alpha-lighting-material-contract',
    fixedProps?.lightingAndMaterialSubmission?.entryFunctionId
      === 'FUN_00613f70'
      && fixedProps.lightingAndMaterialSubmission.lightingRawState === 137
      && fixedProps.lightingAndMaterialSubmission.lightingRawStateHex
        === '0x89'
      && sameJson(
        fixedProps.lightingAndMaterialSubmission.materialSourceRawStates,
        [145, 146, 147, 148],
      )
      && sameJson(
        fixedProps.lightingAndMaterialSubmission.materialSourceRawStatesHex,
        ['0x91', '0x92', '0x93', '0x94'],
      )
      && fixedProps.lightingAndMaterialSubmission.branchFacts?.source0
        === 'disable 0x91/0x93/0x94'
      && fixedProps.lightingAndMaterialSubmission.branchFacts?.source1
        === 'enable 0x94, disable 0x93, set 0x91=0'
      && fixedProps.lightingAndMaterialSubmission.branchFacts?.source2
        === 'disable 0x94, enable 0x93 and 0x91'
      && sameJson(
        fixedProps.lightingAndMaterialSubmission.objectCopyChain,
        [
          'FUN_00613f70 -> FUN_00614360',
          'FUN_00613f70 -> FUN_00619e00 -> FUN_00619c10',
          'FUN_00619e00 -> FUN_00619e60 -> device vtable +0xa8',
        ],
      )
      && fixedProps.lightingAndMaterialSubmission
        .perFieldFinalDeviceMaterialAndPixelBehaviorClosed === false
      && fixedProps.lightingAndMaterialSubmission.residualId === 'E185-R01',
    JSON.stringify(fixedProps?.lightingAndMaterialSubmission),
  );
  expectCheck(
    checks,
    'E185-A028-alpha-boundary',
    alphaRuntimeContract.boundary?.staticOnly === true
      && alphaRuntimeContract.boundary
        ?.rawDeviceStateSubmittedByOriginalClientObserved === false
      && alphaRuntimeContract.boundary?.finalMaterialDeviceStateObserved
        === false
      && alphaRuntimeContract.boundary?.sortedDrawOrderObserved === false
      && alphaRuntimeContract.boundary?.pixelResultObserved === false
      && sameJson(alphaRuntimeContract.boundary?.parentResidualsStillOpen, [
        'E160-R01',
        'E160-R02',
        'E160-R03',
        'E112-R09',
        'E112-R10',
        'E112-R11',
      ]),
    JSON.stringify(alphaRuntimeContract.boundary),
  );

  expectCheck(
    checks,
    'E185-A029-controller-identity',
    expectedMetadata(controllerContract)
      && controllerContract.schema === OUTPUT_SCHEMAS['controller-contract.json']
      && controllerContract.artifact === 'controller-contract',
    'controller metadata drift',
  );
  expectCheck(
    checks,
    'E185-A030-uv-controllers',
    controllerContract.uvControllers?.count === 4
      && controllerContract.uvControllers.allEndTime
        === 6.6666669845581055
      && controllerContract.uvControllers.allInterpolation === 'quadratic'
      && controllerContract.uvControllers.sharedDataPayloadSha256
        === '5be7fa5eaa5ba2b7c4ebbe02ef89c574ae74ea81c58e49aeac0fc44c220d2ad6'
      && sameJson(
        controllerContract.uvControllers.rows.map((row) => [
          row.nifName,
          row.e181TargetId,
          row.shapeBlockIndex,
          row.controller.blockIndex,
          row.data.blockIndex,
          row.controller.rawSha256,
          row.controller.dataRef,
          row.controller.targetRef,
          row.controller.frequency,
          row.controller.phase,
          row.controller.startTime,
          row.controller.endTime,
          row.controller.uvFlags,
          row.data.rawSha256,
          row.targetGeometryUvSetCount,
          row.uvFlagsLessThanTargetUvSetCount,
        ]),
        [
          [
            'el_dg_obj01.NIF',
            69,
            6,
            7,
            8,
            'f27a7639deef869d949701815c58f9456ce4c9d2cbb2d1ac99e6b042eece74b1',
            8,
            6,
            1,
            0,
            0,
            6.6666669845581055,
            0,
            'da9ef4f3ba9288b035746ed05c1bb67b179e37664f7f97453fe86a73f2479675',
            2,
            true,
          ],
          [
            'el_dg_obj04.NIF',
            72,
            4,
            5,
            6,
            '4842ffe07aa13a8f3bc35e211e36ad4d020f158ad4106f87a8060eb8a05983fa',
            6,
            4,
            1,
            0,
            0,
            6.6666669845581055,
            0,
            'da9ef4f3ba9288b035746ed05c1bb67b179e37664f7f97453fe86a73f2479675',
            2,
            true,
          ],
          [
            'el_dg_obj05.NIF',
            73,
            4,
            5,
            6,
            '4842ffe07aa13a8f3bc35e211e36ad4d020f158ad4106f87a8060eb8a05983fa',
            6,
            4,
            1,
            0,
            0,
            6.6666669845581055,
            0,
            'da9ef4f3ba9288b035746ed05c1bb67b179e37664f7f97453fe86a73f2479675',
            2,
            true,
          ],
          [
            'el_dg_obj06.NIF',
            74,
            4,
            5,
            6,
            '4842ffe07aa13a8f3bc35e211e36ad4d020f158ad4106f87a8060eb8a05983fa',
            6,
            4,
            1,
            0,
            0,
            6.6666669845581055,
            0,
            'da9ef4f3ba9288b035746ed05c1bb67b179e37664f7f97453fe86a73f2479675',
            2,
            true,
          ],
        ],
      ),
    JSON.stringify(controllerContract.uvControllers?.rows?.map((row) => ({
      nifName: row.nifName,
      controllerSha: row.controller?.rawSha256,
      dataSha: row.data?.rawSha256,
    }))),
  );
  const uvRows = controllerContract.uvControllers?.rows ?? [];
  expectCheck(
    checks,
    'E185-A031-uv-key-data',
    uvRows.length === 4
      && uvRows.every((row) => (
        row.data.payloadBytes === 52
        && row.data.keyGroupCount === 4
        && row.data.nonEmptyKeyGroupCount === 1
        && row.data.totalKeyCount === 2
        && row.data.groups[0].keyCount === 0
        && row.data.groups[2].keyCount === 0
        && row.data.groups[3].keyCount === 0
        && row.data.groups[1].interpolation === 2
        && row.data.groups[1].interpolationKind === 'quadratic'
        && sameJson(row.data.groups[1].keys, [
          [0, 0, 0, 1.0000001192092896],
          [6.6666669845581055, 1, 1.0000001192092896, 0],
        ])
      )),
    JSON.stringify(uvRows.map((row) => row.data?.payloadSha256)),
  );
  expectCheck(
    checks,
    'E185-A032-uv-runtime-boundary',
    controllerContract.uvControllers?.runtimeBoundary
      ?.exactQuadraticWrapPhaseAndWritebackClosed === false
      && controllerContract.uvControllers.runtimeBoundary.uvDisassembly?.path
        === INPUT_PINS.find((pin) => pin.id === 'uv-disasm').path
      && controllerContract.uvControllers.runtimeBoundary.uvDisassembly?.sha256
        === INPUT_PINS.find((pin) => pin.id === 'uv-disasm').sha256
      && controllerContract.uvControllers.runtimeBoundary.timeDisassembly?.sha256
        === INPUT_PINS.find((pin) => pin.id === 'time-disasm').sha256
      && sameJson(
        controllerContract.uvControllers.runtimeBoundary.uvDisassembly?.markers,
        UV_DISASM_MARKERS,
      )
      && sameJson(
        controllerContract.uvControllers.runtimeBoundary.timeDisassembly
          ?.markers,
        TIME_DISASM_MARKERS,
      )
      && controllerContract.uvControllers.runtimeBoundary.residualId
        === 'E185-R03',
    JSON.stringify(controllerContract.uvControllers?.runtimeBoundary),
  );
  const keyframeRow = controllerContract.keyframe?.row;
  expectCheck(
    checks,
    'E185-A033-keyframe-empty-contract',
    controllerContract.keyframe?.count === 1
      && keyframeRow?.nifName === 'el_dg_obj01.NIF'
      && keyframeRow.owner === 'ancestor'
      && keyframeRow.ancestor?.blockIndex === 3
      && keyframeRow.ancestor?.type === 'NiNode'
      && keyframeRow.ancestor?.name === 'Loft02'
      && keyframeRow.ancestor?.flags === 436
      && keyframeRow.ancestor?.controllerRef === 4
      && keyframeRow.controller?.blockIndex === 4
      && keyframeRow.controller?.targetRef === 3
      && keyframeRow.controller?.dataRef === 5
      && keyframeRow.controller?.endTime === 0
      && keyframeRow.data?.blockIndex === 5
      && keyframeRow.data?.payloadBytes === 12
      && keyframeRow.data?.payloadHex === '000000000000000000000000'
      && keyframeRow.data?.rotationKeyCount === 0
      && keyframeRow.data?.translationKeyCount === 0
      && keyframeRow.data?.scaleKeyCount === 0
      && keyframeRow.data?.allZero === true
      && keyframeRow.data?.nonEmptyKeyCount === 0
      && keyframeRow.data?.borrowedExternalKeyframeData === false
      && keyframeRow.emptySetPlaybackOrProductAdmissionClosed === false
      && controllerContract.keyframe.parentContrast?.e98Summary
        ?.rotationKeyCount === 4
      && controllerContract.keyframe.parentContrast?.e98RawKeyCountNotBorrowed
        === true
      && controllerContract.keyframe.residualId === 'E185-R05',
    JSON.stringify(controllerContract.keyframe),
  );
  const particleRow = controllerContract.particle?.row;
  const system = particleRow?.systemController;
  expectCheck(
    checks,
    'E185-A034-particle-system-header',
    controllerContract.particle?.count === 1
      && particleRow?.nifName === 'es_firecol.NIF'
      && particleRow.shape?.blockIndex === 16
      && particleRow.shape?.name === 'SuperSpray'
      && particleRow.shape?.controllerRef === 17
      && particleRow.shape?.dataRef === 23
      && system?.blockIndex === 17
      && system?.rawBytes === 2384
      && system?.payloadBytes === 2354
      && system?.rawSha256
        === '97127217a035d2762f6128d0934e5a8dfc66b1b319ee12fb8e2378700c87147f'
      && system?.payloadSha256
        === '0e59f15fc0d09a66fe7f59b020532c8f86becadc997b46a5bd5dc9b3a8af61fe'
      && system?.headerBytes === 26
      && system?.header?.endTime === 3.3333334922790527
      && system?.header?.targetRef === 16
      && system?.preState?.offset === 26
      && system?.preState?.bytes === 111
      && system?.preState?.sha256
        === '14f78d780a27f8fc4788a179fafac99fe74d3f4007d1f9dd97bc193ab4d7af7b'
      && system?.stateHeader?.offset === 137
      && system?.stateHeader?.bytes === 4
      && system?.stateHeader?.slotCount === 55
      && system?.stateHeader?.activeCount === 9
      && system?.stateHeader?.hex === '37000900'
      && system?.trailing?.offset === 2341
      && system?.trailing?.bytes === 13
      && system?.trailing?.sha256
        === 'ec8f9299c91bdd0f38c397ddf4ac7cf95b4dbc06ffb954c7443abdac57666264',
    JSON.stringify(system),
  );
  expectCheck(
    checks,
    'E185-A035-particle-record-census',
    system?.records?.offset === 141
      && system.records.recordBytes === 40
      && system.records.recordCount === 55
      && system.records.regionBytes === 2200
      && system.records.regionSha256
        === '7319dc8c108a36c1d3322fc76a79385fd3b70ac90d02b9bd181f40e34b22beb5'
      && system.records.finiteRecordCount === 26
      && system.records.nonFiniteRecordCount === 29
      && system.records.outOfRangeSlotIndexCount === 40
      && system.records.matchingSlotIndexCount === 11
      && system.records.consecutiveSlotIndexPrefix === 11
      && system.records.nonzeroRecordCount === 55
      && system.records.zeroRecordCount === 0
      && system.records.uniqueSlotIndexCount === 24
      && system.records.slotIndexField?.offset === 38
      && system.records.slotIndexField?.widthBytes === 2
      && system.records.slotIndexField?.type === 'u16-candidate'
      && system.records.semantics === 'candidate-layout-not-full-particle-simulator',
    JSON.stringify(system?.records),
  );
  const candidateFields = system?.candidateFields ?? [];
  expectCheck(
    checks,
    'E185-A036-particle-candidate-fields',
    candidateFields.length === 20
      && sameJson(
        candidateFields
          .filter((row) => [
            26, 30, 34, 38, 42, 46, 78, 82, 86, 91, 95, 99, 103,
          ].includes(row.offset))
          .map((row) => [row.offset, row.hex, row.f32]),
        [
          [26, '00009643', 300],
          [30, '00001643', 150],
          [34, 'c2b8323e', 0.1745329201221466],
          [38, 'f3665f3f', 0.8726646304130554],
          [42, '00000000', 0],
          [46, 'f366df3f', 1.7453292608261108],
          [78, '00001644', 600],
          [82, '000080bf', -1],
          [86, '5655d540', 6.6666669845581055],
          [91, '6666e640', 7.199999809265137],
          [95, 'abaaaa3f', 1.3333333730697632],
          [99, 'abaaaa3e', 0.3333333432674408],
          [103, '01000000', 1.401298464324817e-45],
        ],
      )
      && system.semantics === 'candidate-layout-not-full-particle-simulator',
    JSON.stringify(candidateFields),
  );
  expectCheck(
    checks,
    'E185-A037-particle-growfade-corrections',
    particleRow?.growFade?.blockIndex === 18
      && particleRow.growFade.targetRef === 17
      && particleRow.growFade.payloadBytes === 16
      && particleRow.growFade.grow === 0.03333333507180214
      && particleRow.growFade.fade === 0.6666666865348816
      && particleRow.parentCorrections?.systemEndTime
        === 3.3333334922790527
      && particleRow.parentCorrections?.e98PortalSystemEndTime
        === 16.666667938232422
      && particleRow.parentCorrections?.e98PortalGrow
        === 0.3333333432674408
      && particleRow.parentCorrections?.e98PortalFade
        === 0.3333333432674408
      && particleRow.parentCorrections?.portalValuesMustNotBeExtrapolatedToEsFirecol
        === true
      && particleRow.parentCorrections?.e181RawOnlyUpgradedToExactStaticParse
        === true
      && particleRow.runtimeEmissionLifetimeMotionRandomnessClosed === false
      && particleRow.residualId === 'E185-R04',
    JSON.stringify({
      growFade: particleRow?.growFade,
      corrections: particleRow?.parentCorrections,
    }),
  );
  expectCheck(
    checks,
    'E185-A038-particle-data',
    particleRow?.particleData?.blockIndex === 23
      && particleRow.particleData.rawBytes === 1818
      && particleRow.particleData.payloadBytes === 1791
      && particleRow.particleData.vertexCount === 55
      && particleRow.particleData.triangleCount === 0
      && particleRow.particleData.hasVertices === true
      && particleRow.particleData.hasNormals === false
      && particleRow.particleData.finiteVertexPositionCount === 165
      && particleRow.particleData.finiteActivePositionCount === 27
      && particleRow.particleData.allActivePositionsFinite === true
      && sameJson(particleRow.particleData.boundingSphere, {
        center: [8.037857055664062, 0.90472412109375, 185.70721435546875],
        radius: 369.8062744140625,
      })
      && particleRow.particleData.hasVertexColors === false
      && particleRow.particleData.uvSetCount === 0
      && particleRow.particleData.particleRadius === 600
      && particleRow.particleData.activeParticleCount === 9
      && particleRow.particleData.hasParticleSizes === true
      && particleRow.particleData.particleSizeCount === 55
      && particleRow.particleData.allActiveSizesFinite === true
      && particleRow.particleData.allActiveSizesPositive === true
      && particleRow.particleData.hasParticleRotations === true
      && particleRow.particleData.particleQuaternionCount === 55
      && particleRow.particleData.identityQuaternionCount === 55
      && particleRow.particleData.allQuaternionsExactIdentity === true,
    JSON.stringify(particleRow?.particleData),
  );
  expectCheck(
    checks,
    'E185-A039-particle-synthesis',
    particleRow?.synthesizedParticleExport?.cardsPerParticle === 3
      && particleRow.synthesizedParticleExport.cardCount === 27
      && particleRow.synthesizedParticleExport.vertexCountPerCard === 4
      && particleRow.synthesizedParticleExport.triangleCountPerCard === 2
      && particleRow.synthesizedParticleExport.expectedWebVertexCount === 108
      && particleRow.synthesizedParticleExport.expectedWebTriangleCount === 54
      && particleRow.synthesizedParticleExport.expectedWebIndexCount === 162
      && particleRow.synthesizedParticleExport.sourceVertexCount === 55
      && particleRow.synthesizedParticleExport.sourceTriangleCount === 0
      && particleRow.synthesizedParticleExport.parityStatus
        === 'not-runtime-parity-static-synthesis-only'
      && particleRow.portalOneCandidateLayoutComparison?.noSimulatorOrEmissionClaim
        === true
      && particleRow.portalOneCandidateLayoutComparison?.semantics
        === 'candidate-layout-not-full-particle-simulator',
    JSON.stringify(particleRow?.synthesizedParticleExport),
  );
  expectCheck(
    checks,
    'E185-A040-controller-gaps-and-boundaries',
    sameJson(controllerContract.aggregate?.targetShapeControllerRefs, [
      { nifName: 'es_firecol.NIF', shapeBlockIndex: 16, controllerRef: 17 },
      { nifName: 'el_dg_obj01.NIF', shapeBlockIndex: 6, controllerRef: 7 },
      { nifName: 'el_dg_obj04.NIF', shapeBlockIndex: 4, controllerRef: 5 },
      { nifName: 'el_dg_obj05.NIF', shapeBlockIndex: 4, controllerRef: 5 },
      { nifName: 'el_dg_obj06.NIF', shapeBlockIndex: 4, controllerRef: 5 },
    ])
      && controllerContract.aggregate?.uvControllerCount === 4
      && controllerContract.aggregate?.keyframeControllerCount === 1
      && controllerContract.aggregate?.particleSystemControllerCount === 1
      && controllerContract.aggregate?.particleGrowFadeControllerCount === 1
      && controllerContract.implementationGap
        ?.environmentExporterControllerSerialization === 'none'
      && controllerContract.implementationGap?.environmentRuntimeAnimationPresent
        === false
      && controllerContract.implementationGap
        ?.appearanceMeshEquipmentControllerSerialization === 'uv-controller-only'
      && controllerContract.implementationGap?.controllerRuntimePlaybackObserved
        === false
      && sameJson(controllerContract.implementationGap?.residualIds, [
        'E185-R03',
        'E185-R04',
        'E185-R05',
        'E185-R07',
      ])
      && controllerContract.boundary?.staticOnly === true
      && controllerContract.boundary?.runtimeAnimationObserved === false
      && controllerContract.boundary?.particleSimulatorImplementedByVerifier
        === false
      && controllerContract.boundary?.e165R05StillOpen === true
      && sameJson(controllerContract.boundary?.e160RuntimeResidualsStillOpen, [
        'E160-R01',
        'E160-R02',
        'E160-R03',
      ]),
    JSON.stringify({
      aggregate: controllerContract.aggregate,
      implementationGap: controllerContract.implementationGap,
      boundary: controllerContract.boundary,
    }),
  );

  expectCheck(
    checks,
    'E185-A041-source-identity-and-environment-mesh',
    identityMatchesPin(evidence.sourceStateContract?.environmentMesh, 'environment-mesh')
      && identityMatchesPin(implementationContract.sourceStateSummary?.environmentMesh, 'environment-mesh')
      && sameJson(
        evidence.sourceStateContract?.environmentMesh?.parsedExtraBlockTypes,
        [
          'NiUVController',
          'NiUVData',
          'NiDirectionalLight',
          'NiShadeProperty',
          'NiPalette',
          'NiGeomMorpherController',
          'NiMorphData',
          'NiRotatingParticles',
          'NiRotatingParticlesData',
        ],
      )
      && sameJson(
        evidence.sourceStateContract?.environmentMesh?.blockedControllerTypes,
        [
          'NiKeyframeController',
          'NiKeyframeData',
          'NiParticleSystemController',
          'NiParticleGrowFade',
        ],
      )
      && evidence.sourceStateContract?.environmentMesh?.rawNifStatePreserved
        === true
      && evidence.sourceStateContract?.environmentMesh
        ?.rawStateGpuApplication === 'deferred-open'
      && evidence.sourceStateContract?.environmentMesh?.doubleSidedTrueLines
        ?.length === 0
      && evidence.sourceStateContract?.environmentMesh
        ?.explicitDoubleSidedFromStencilOrNull === true
      && evidence.sourceStateContract?.environmentMesh?.particleSynthesisCardsPerParticle
        === 3
      && evidence.sourceStateContract?.environmentMesh?.testFunctionPreserved
        === false
      && evidence.sourceStateContract?.environmentMesh?.noSorterPreserved
        === false
      && evidence.sourceStateContract?.environmentMesh?.applyModePreserved
        === false
      && evidence.sourceStateContract?.environmentMesh?.vertexColorPreserved
        === false
      && evidence.sourceStateContract?.environmentMesh?.darkTextureSlotPreserved
        === false
      && evidence.sourceStateContract?.environmentMesh
        ?.environmentControllerSerialization === false
      && evidence.sourceStateContract?.environmentMesh
        ?.environmentRuntimeAnimationPresent === false,
    JSON.stringify(evidence.sourceStateContract?.environmentMesh),
  );
  expectCheck(
    checks,
    'E185-A042-source-environment-raw-state',
    identityMatchesPin(
      evidence.sourceStateContract?.environmentRawState,
      'environment-nif-state',
    )
      && sameJson(
        evidence.sourceStateContract?.environmentRawState?.rawStateKeys,
        ['schema', 'shapeBlockIndex', 'stencil', 'zBuffer'],
      )
      && sameJson(
        evidence.sourceStateContract?.environmentRawState?.stencilKeys,
        [
          'blockIndex',
          'flags',
          'enabled',
          'testFunction',
          'reference',
          'mask',
          'failAction',
          'zFailAction',
          'passAction',
          'drawMode',
        ],
      )
      && sameJson(
        evidence.sourceStateContract?.environmentRawState?.zBufferKeys,
        ['blockIndex', 'flags', 'function'],
      )
      && evidence.sourceStateContract?.environmentRawState
        ?.gpuVisibleStateApplied === false
      && evidence.sourceStateContract?.environmentRawState?.cullModeAppliedToGpu
        === false
      && evidence.sourceStateContract?.environmentRawState?.stencilAppliedToGpu
        === false
      && evidence.sourceStateContract?.environmentRawState?.zBufferAppliedToGpu
        === false
      && sameJson(
        evidence.sourceStateContract?.environmentRawState?.blockers,
        [
          'E182-R01',
          'E182-R02',
          'E182-R03',
          'E182-R04',
          'E182-R07',
          'E182-R08',
        ],
      )
      && evidence.sourceStateContract?.environmentRawState
        ?.rawFieldsReadLines?.length === 1,
    JSON.stringify(evidence.sourceStateContract?.environmentRawState),
  );
  const renderer = evidence.sourceStateContract?.worldRenderer;
  expectCheck(
    checks,
    'E185-A043-source-world-renderer',
    identityMatchesPin(renderer, 'world-renderer')
      && sameJson(renderer?.resolvePrimitiveAlphaDroppedFields, [
        'testFunction',
        'noSorter',
      ])
      && renderer?.nativeMaterialExpression
        === "decoded.category === 'equipment' || Boolean(runtime)"
      && renderer?.environmentWithoutRuntimeFallsBackToNonNativeMaterial
        === true
      && renderer?.rawNifStateReadByDrawPasses?.length === 0
      && renderer?.rawNifStateGpuApplicationPresent === false
      && renderer?.opaqueCullDisableLines?.length === 1
      && renderer?.blendedCullDisableLines?.length === 2
      && sameJson(renderer?.opaqueDepthPolicy, {
        depthTest: true,
        depthFunction: 'LEQUAL',
        depthMask: true,
        blend: false,
        cullFace: 'DISABLED',
      })
      && sameJson(renderer?.blendedDepthPolicy, {
        depthTest: true,
        depthFunction: 'LEQUAL',
        depthMask: false,
        blend: true,
        blendFunction: 'SRC_ALPHA, ONE_MINUS_SRC_ALPHA',
        cullFace: 'DISABLED',
      })
      && renderer?.emissiveOccurrenceLines?.length === 2
      && renderer?.emissiveShaderConsumed === false
      && renderer?.runtimeAnimationConsumedForEquipmentOnly === true
      && renderer?.rawStateAnalysisCallLines?.length === 1,
    JSON.stringify(renderer),
  );
  expectCheck(
    checks,
    'E185-A044-source-runtime-and-parser',
    identityMatchesPin(
      evidence.sourceStateContract?.nifControllerRuntime,
      'nif-controller-runtime',
    )
      && evidence.sourceStateContract?.nifControllerRuntime
        ?.quadraticSamplingImplemented === true
      && evidence.sourceStateContract?.nifControllerRuntime
        ?.timePhaseCycleImplemented === true
      && evidence.sourceStateContract?.nifControllerRuntime
        ?.uvControllerIndexImplemented === true
      && evidence.sourceStateContract?.nifControllerRuntime
        ?.controllerRuntimePlaybackObserved === false
      && identityMatchesPin(
        evidence.sourceStateContract?.appearanceMesh,
        'appearance-mesh',
      )
      && evidence.sourceStateContract?.appearanceMesh
        ?.hardcodedDoubleSidedTrueLines?.length === 2
      && evidence.sourceStateContract?.appearanceMesh?.equipmentOnlyControllerExporter
        === true
      && evidence.sourceStateContract?.appearanceMesh
        ?.environmentExporterNotUsingThisPath === true
      && identityMatchesPin(evidence.sourceStateContract?.nifFormat, 'nif-format')
      && sameJson(
        evidence.sourceStateContract?.nifFormat?.extraParsersPresent,
        [
          'NiKeyframeController',
          'NiUVController',
          'NiUVData',
          'NiRotatingParticlesData',
        ],
      )
      && sameJson(
        evidence.sourceStateContract?.nifFormat?.extraParsersAbsent,
        [
          'NiKeyframeData',
          'NiParticleSystemController',
          'NiParticleGrowFade',
        ],
      )
      && sameJson(
        evidence.sourceStateContract?.nifFormat?.targetRawOnlyTypes,
        [
          'NiKeyframeData',
          'NiParticleSystemController',
          'NiParticleGrowFade',
        ],
      ),
    JSON.stringify({
      runtime: evidence.sourceStateContract?.nifControllerRuntime,
      parser: evidence.sourceStateContract?.nifFormat,
    }),
  );
  expectCheck(
    checks,
    'E185-A045-source-portal-candidate',
    identityMatchesPin(
      evidence.sourceStateContract?.portalOneParticle,
      'portal1-particle-contract',
    )
      && evidence.sourceStateContract?.portalOneParticle?.candidateLayoutOnly
        === true
      && Object.values(
        evidence.sourceStateContract?.portalOneParticle?.checks ?? {},
      ).every(Boolean),
    JSON.stringify(evidence.sourceStateContract?.portalOneParticle),
  );
  expectCheck(
    checks,
    'E185-A046-source-no-sorter-gap',
    evidence.sourceStateContract?.environmentMesh?.noSorterPreserved === false
      && evidence.sourceStateContract?.worldRenderer
        ?.resolvePrimitiveAlphaDroppedFields?.includes('noSorter') === true
      && evidence.sourceStateContract?.environmentMesh?.testFunctionPreserved
        === false
      && evidence.sourceStateContract?.worldRenderer
        ?.resolvePrimitiveAlphaDroppedFields?.includes('testFunction') === true
      && alphaContract.noSorterObservation?.bitReadInPinnedDecompilation
        === false
      && alphaContract.noSorterObservation?.consumerTraced === false
      && materialStateContract.boundary?.noSorterConsumerClosed === false,
    'noSorter gap not preserved',
  );

  const parent = evidence.parentCrossCheck;
  expectCheck(
    checks,
    'E185-A047-parent-cross-check',
    parent?.E181?.targetCount === 7
      && parent.E181.targetChecks?.length === 7
      && parent.E181.uvControllerMatches?.length === 4
      && parent.E181.alphaMatches === true
      && parent.E181.runtimeBoundaryOpen === true
      && parent.E182?.stateTablesMatch === true
      && parent.E182?.rawStateAliasesMatch === true
      && parent.E182?.genericDescriptorNotAutoAppliedToExplicitZBuffer === true
      && sameJson(parent.E182?.residualIdsOpen, [
        'E182-R01',
        'E182-R02',
        'E182-R03',
        'E182-R04',
        'E182-R05',
        'E182-R06',
        'E182-R07',
        'E182-R08',
      ])
      && sameJson(parent.E160?.openResidualIds, [
        'E160-R01',
        'E160-R02',
        'E160-R03',
      ])
      && parent.E165?.residualId === 'E165-R05'
      && parent.E165?.status === 'open'
      && parent.E98?.alphaFunction === '0x00610850'
      && parent.E98?.keyframeRotationKeyCount === 4
      && parent.E98?.portalSystemEndTime === 16.666667938232422
      && sameJson(parent.E98?.portalGrowFade, [
        0.3333333432674408,
        0.3333333432674408,
      ])
      && parent.E98?.portalValuesNotExtrapolated === true
      && sameJson(parent.E119?.openResidualIds, [
        'E112-R09',
        'E112-R10',
        'E112-R11',
      ]),
    JSON.stringify(parent),
  );
  expectCheck(
    checks,
    'E185-A048-implementation-identity-residuals',
    expectedMetadata(implementationContract)
      && implementationContract.schema
        === OUTPUT_SCHEMAS['implementation-contract.json']
      && implementationContract.artifact === 'implementation-contract'
      && implementationContract.residuals?.length === 7
      && implementationContract.residualSummary?.total === 7
      && implementationContract.residualSummary?.open === 7
      && implementationContract.residualSummary?.closedThisRound === 0
      && implementationContract.residuals.every((row) => (
        row.status === 'open'
        && row.stillOpen.length >= 3
        && row.linkedResidualIds.length >= 1
      ))
      && sameJson(implementationContract.residualSummary.ids, [
        'E185-R01',
        'E185-R02',
        'E185-R03',
        'E185-R04',
        'E185-R05',
        'E185-R06',
        'E185-R07',
      ]),
    JSON.stringify(implementationContract.residualSummary),
  );
  const requirementIds = implementationContract.implementationRequirements
    ?.map((row) => row.id) ?? [];
  const residualIds = implementationContract.residuals?.map((row) => row.id)
    ?? [];
  const parentResidualIds = new Set([
    'E160-R01',
    'E160-R02',
    'E160-R03',
    'E165-R05',
    'E112-R09',
    'E112-R10',
    'E112-R11',
  ]);
  expectCheck(
    checks,
    'E185-A049-implementation-requirements-and-claims',
    implementationContract.implementationRequirements?.length === 9
      && new Set(requirementIds).size === 9
      && implementationContract.implementationRequirements.every((row) => (
        row.residualIds.length > 0
        && row.residualIds.every((id) => (
          residualIds.includes(id) || parentResidualIds.has(id)
        ))
      ))
      && implementationContract.dependencyOrder?.length === 7
      && implementationContract.prohibitedClaims?.length === 13
      && implementationContract.prohibitedClaims.join('\n')
        .includes('noSorter consumer')
      && implementationContract.prohibitedClaims.join('\n')
        .includes('full SuperSpray particle simulator')
      && implementationContract.prohibitedClaims.join('\n')
        .includes('explicit NiZBufferProperty')
      && implementationContract.prohibitedClaims.join('\n')
        .includes('portal GrowFade')
      && implementationContract.prohibitedClaims.join('\n')
        .includes('product-code mutation'),
    JSON.stringify({
      requirementIds,
      dependencies: implementationContract.dependencyOrder?.length,
      claims: implementationContract.prohibitedClaims?.length,
    }),
  );
  expectCheck(
    checks,
    'E185-A050-implementation-summaries',
    implementationContract.sourceStateSummary?.environmentMesh
      ?.rawNifStatePreserved === true
      && implementationContract.sourceStateSummary?.environmentRawState
        ?.gpuVisibleStateApplied === false
      && implementationContract.sourceStateSummary?.worldRenderer
        ?.rawNifStateGpuApplicationPresent === false
      && implementationContract.materialContractSummary?.targets === 7
      && implementationContract.materialContractSummary?.shapes === 8
      && implementationContract.materialContractSummary?.shapesWithStencil === 0
      && implementationContract.materialContractSummary?.darkSlotShapes === 4
      && implementationContract.alphaContractSummary?.functionCount === 7
      && implementationContract.alphaContractSummary?.targetCaseCount === 3
      && implementationContract.alphaContractSummary?.noSorterProducerDecoded
        === true
      && implementationContract.alphaContractSummary
        ?.noSorterBitReadInPinnedDecompilation === false
      && implementationContract.alphaContractSummary?.runtimeMaterialOrPixelsObserved
        === false
      && implementationContract.controllerContractSummary?.uvControllers === 4
      && implementationContract.controllerContractSummary?.keyframeControllers
        === 1
      && implementationContract.controllerContractSummary?.particleControllers
        === 1
      && implementationContract.controllerContractSummary?.particleSlotCount
        === 55
      && implementationContract.controllerContractSummary?.particleActiveCount
        === 9
      && implementationContract.controllerContractSummary
        ?.particleFiniteRecordCount === 26
      && implementationContract.controllerContractSummary
        ?.particleNonFiniteRecordCount === 29
      && implementationContract.controllerContractSummary
        ?.synthesizedCards === 27
      && implementationContract.controllerContractSummary
        ?.synthesizedVertices === 108
      && implementationContract.controllerContractSummary
        ?.synthesizedIndices === 162
      && implementationContract.controllerContractSummary?.candidateLayoutOnly
        === true
      && implementationContract.controllerContractSummary
        ?.runtimeAnimationObserved === false
      && implementationContract.parentEvidenceCrossCheck?.E181?.targetCount
        === 7,
    JSON.stringify(implementationContract),
  );
  expectCheck(
    checks,
    'E185-A051-evidence-corrections-and-cross-totals',
    evidence.correctionHighlights?.noStencilShapes === 0
      && evidence.correctionHighlights?.bearAlphaTestOnly === true
      && evidence.correctionHighlights?.bearAlphaNoSorterProducerOnly === true
      && evidence.correctionHighlights?.particleAlphaBlendOnly === true
      && evidence.correctionHighlights?.superSprayZBufferFlags === 1
      && evidence.correctionHighlights?.darkSlotsRetainedOnlyAsNifEvidence
        === true
      && evidence.correctionHighlights?.emptyKeyframeNotBorrowedFromE98
        === true
      && evidence.correctionHighlights?.portalGrowFadeNotExtrapolated === true
      && evidence.correctionHighlights?.superSprayGrowFade
        === 0.03333333507180214
      && evidence.correctionHighlights?.particleCandidateLayoutOnly === true
      && evidence.correctionHighlights?.environmentRawStateAuditOnly === true
      && evidence.totals?.shapes === materialStateContract.aggregate?.shapeCount
      && evidence.totals?.uvControllers
        === controllerContract.uvControllers?.count
      && evidence.totals?.particleSlotCount
        === controllerContract.particle.row.systemController.stateHeader.slotCount
      && evidence.totals?.openResiduals
        === implementationContract.residualSummary?.open
      && evidence.totals?.implementationRequirements
        === implementationContract.implementationRequirements?.length,
    JSON.stringify({
      corrections: evidence.correctionHighlights,
      totals: evidence.totals,
    }),
  );
  expectCheck(
    checks,
    'E185-A052-report-exclusion',
    evidence.report?.path === REPORT_RELATIVE_PATH
      && evidence.report?.outputSetMember === false
      && implementationContract.report?.path === REPORT_RELATIVE_PATH
      && implementationContract.report?.outputSetMember === false
      && implementationContract.acceptanceCommands?.some((command) => (
        command.includes('e185-material-controller-state.test.js')
      ))
      && implementationContract.acceptanceCommands?.length === 6,
    JSON.stringify(Object.fromEntries(
      Object.entries(expectedDocs).map(([name, document]) => [
        name,
        document.report,
      ]),
    )),
  );
  expectCheck(
    checks,
    'E185-A053-cross-document-static-doctrine',
    Object.values(expectedDocs).every((document) => (
      document.evidenceGrade === 'C'
        && document.staticOnly === true
        && document.runtimeClaim === false
    )),
    'runtime claim or evidence grade drift',
  );
  expectCheck(
    checks,
    'E185-A054-source-all-identity-matches',
    [
      ['environmentMesh', 'environment-mesh'],
      ['environmentRawState', 'environment-nif-state'],
      ['worldRenderer', 'world-renderer'],
      ['nifControllerRuntime', 'nif-controller-runtime'],
      ['appearanceMesh', 'appearance-mesh'],
      ['nifFormat', 'nif-format'],
      ['portalOneParticle', 'portal1-particle-contract'],
    ].every(([field, pinId]) => (
      identityMatchesPin(evidence.sourceStateContract?.[field], pinId)
    )),
    'source identity pin mismatch',
  );
  expectCheck(
    checks,
    'E185-A055-target-hashes-and-totals-consistency',
    materialStateContract.targets?.every((target) => (
      target.archive.decodedBytesActual === target.archive.decodedBytes
        && target.archive.decodedSha256.length === 64
        && target.archive.archiveHashHex.length === 32
    ))
      && materialStateContract.aggregate?.targetCount
        === materialStateContract.targets?.length
      && materialStateContract.aggregate?.shapeCount
        === materialStateContract.targets?.reduce(
          (total, target) => total + target.shapeCount,
          0,
        )
      && materialStateContract.aggregate?.blockCount
        === materialStateContract.targets?.reduce(
          (total, target) => total + target.blockCount,
          0,
        )
      && controllerContract.aggregate?.targetShapeControllerRefs?.length === 5
      && controllerContract.aggregate?.uvControllerCount
        === evidence.totals?.uvControllers,
    JSON.stringify(materialStateContract.aggregate),
  );
  expectCheck(
    checks,
    'E185-A056-output-artifact-contract-metadata',
    Object.entries(expectedDocs).every(([name, document]) => (
      document.schema === OUTPUT_SCHEMAS[name]
        && expectedMetadata(document)
    ))
      && sameJson(Object.keys(expectedDocs), CONTENT_OUTPUT_NAMES)
      && OUTPUT_NAMES.length === 6
      && OUTPUT_NAMES.includes('manifest.json')
      && !Object.keys(expectedDocs).includes('manifest.json'),
    JSON.stringify(Object.fromEntries(
      Object.entries(expectedDocs).map(([name, document]) => [
        name,
        { schema: document.schema, artifact: document.artifact },
      ]),
    )),
  );

  const failed = checks.filter((check) => !check.pass);
  if (failed.length > 0) {
    throw new E185Error('artifact-invariant-failed', JSON.stringify(failed));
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
      'Bind the five non-manifest E185 content artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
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

export function verifyManifestDocument(
  manifestDocument,
  contentDocuments,
  invariants,
  totals,
) {
  const failures = [];
  const expectManifest = (id, condition, detail = '') => {
    if (!condition) failures.push({ id, detail });
  };
  expectManifest(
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
      && manifestDocument?.generatedAt === GENERATED_AT
      && manifestDocument?.evidenceGrade === 'C'
      && manifestDocument?.staticOnly === true
      && manifestDocument?.runtimeClaim === false,
  );
  expectManifest(
    'manifest-output-set',
    sameJson(manifestDocument?.expectedFiles, OUTPUT_NAMES)
      && manifestDocument?.fileCount === OUTPUT_NAMES.length
      && sameJson(manifestDocument?.contentFiles, CONTENT_OUTPUT_NAMES)
      && manifestDocument?.selfExcluded === true
      && manifestDocument?.manifestSelfHashIncluded === false
      && manifestDocument?.hashAlgorithm === 'sha256',
  );
  expectManifest(
    'manifest-self-exclusion',
    manifestDocument?.files !== undefined
      && sameJson(Object.keys(manifestDocument.files), CONTENT_OUTPUT_NAMES)
      && manifestDocument.files['manifest.json'] === undefined,
  );
  for (const name of CONTENT_OUTPUT_NAMES) {
    const document = contentDocuments?.[name];
    const text = document === undefined ? '' : stableJson(document);
    const buffer = Buffer.from(text, 'utf8');
    const identity = manifestDocument?.files?.[name];
    expectManifest(
      `manifest-file-${name}`,
      identity?.kind === 'content-json'
        && identity?.bytes === buffer.length
        && identity?.lines === lineCount(text)
        && identity?.sha256 === sha256(buffer),
    );
  }
  expectManifest(
    'manifest-assertions',
    sameJson(manifestDocument?.assertions, invariants?.assertions),
  );
  expectManifest(
    'manifest-totals',
    sameJson(manifestDocument?.totals, totals),
  );
  expectManifest(
    'manifest-report',
    manifestDocument?.report?.path === REPORT_RELATIVE_PATH
      && manifestDocument?.report?.outputSetMember === false,
  );
  if (failures.length > 0) {
    throw new E185Error('manifest-mismatch', JSON.stringify(failures));
  }
  return {
    checked: CONTENT_OUTPUT_NAMES.length,
    matched: CONTENT_OUTPUT_NAMES.length,
    manifestSelfExcluded: true,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const pinnedIdentities = pinned.entries.map((entry) => entry.identity);
  const binaryAnalysis = analyzeClientBinary(
    pinned.byId['client-binary'],
    pinned,
  );
  const materialContract = buildMaterialStateContract({
    grsEntry: pinned.byId['specials-grs'],
  });
  const alphaContract = buildAlphaRuntimeContract({
    binaryAnalysis,
    materialContract,
  });
  const parents = loadParentEvidence(pinned);
  const rawControllerContract = buildControllerContract({
    materialContract,
    parentEvidence: parents,
    pinned,
  });
  const sourceContract = buildSourceContract(pinned);
  const parentCrossCheck = validateParentEvidence({
    pinned,
    parents,
    materialContract,
    alphaContract,
    controllerContract: rawControllerContract,
  });
  const implementationContents = buildImplementationContract({
    sourceContract,
    parentCrossCheck,
    materialContract,
    alphaContract,
    controllerContract: rawControllerContract,
    reportPath: REPORT_RELATIVE_PATH,
  });
  const evidenceDocument = buildEvidenceDocument({
    pinnedInputs: pinnedIdentities,
    materialContract,
    alphaContract,
    controllerContract: rawControllerContract,
    sourceContract,
    parentCrossCheck,
    implementationContract: implementationContents,
  });
  const materialStateContents = {
    ...materialContract,
    sourceBoundary: {
      nifParser: {
        extraParserTypes: [
          'NiUVController',
          'NiUVData',
          'NiKeyframeController',
          'NiRotatingParticlesData',
        ],
        rawOnlyTypes: [
          'NiKeyframeData',
          'NiParticleSystemController',
          'NiParticleGrowFade',
        ],
      },
      runtimeMaterialOrPixelClaim: false,
    },
  };
  const alphaRuntimeContents = {
    ...alphaContract,
    sourceBoundary: {
      environmentDropsTestFunctionAndNoSorter: true,
      rendererDropsTestFunctionAndNoSorter: true,
      rawNifStateNotAppliedByEnvironmentDrawPasses: true,
      runtimeClaim: false,
    },
  };
  const controllerContents = {
    ...rawControllerContract,
    sourceBoundary: {
      environmentControllerSerialization: 'none',
      environmentRuntimeAnimationPresent: false,
      equipmentOnlyControllerRuntime: true,
      runtimePlaybackClaim: false,
    },
  };
  const evidence = {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Bind E185 read-only inputs, source-state gaps, correction highlights, parent cross-checks, residuals and totals.',
    ),
    ...evidenceDocument,
  };
  const materialStateContract = {
    ...artifactBase(
      'material-state-contract.json',
      'material-state-contract',
      'Freeze the seven target NIF material, alpha, explicit zBuffer, stencil-absence, vertex-color, apply-mode, lighting and texture-slot census.',
    ),
    ...materialStateContents,
  };
  const alphaRuntimeContract = {
    ...artifactBase(
      'alpha-runtime-contract.json',
      'alpha-runtime-contract',
      'Bind client binary alpha/zBuffer/stencil/cull/lighting raw-state formulas to target alpha and material cases without claiming runtime pixels.',
    ),
    ...alphaRuntimeContents,
  };
  const controllerContract = {
    ...artifactBase(
      'controller-contract.json',
      'controller-contract',
      'Freeze exact UV controller keys, empty / Loft02 keyframe data, SuperSpray endTime/GrowFade, candidate particle records and static synthesis formula.',
    ),
    ...controllerContents,
  };
  const implementationContract = {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Map E185 static closures to seven open residuals, nine implementation requirements, dependency order, prohibited claims and acceptance commands.',
    ),
    ...implementationContents,
  };
  const contentDocuments = {
    'evidence.json': evidence,
    'material-state-contract.json': materialStateContract,
    'alpha-runtime-contract.json': alphaRuntimeContract,
    'controller-contract.json': controllerContract,
    'implementation-contract.json': implementationContract,
  };
  const invariants = verifyArtifactInvariants({
    evidence,
    materialStateContract,
    alphaRuntimeContract,
    controllerContract,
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
  verifyManifestDocument(
    manifestDocument,
    contentDocuments,
    invariants,
    evidence.totals,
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
    inputPins: pinnedIdentities,
    totals: evidence.totals,
    derived: {
      targetNifs: materialContract.aggregate.targetCount,
      shapes: materialContract.aggregate.shapeCount,
      uvControllers: rawControllerContract.uvControllers.count,
      alphaCases: materialContract.alphaCases.length,
      particleSlots:
        rawControllerContract.particle.row.systemController.stateHeader.slotCount,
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
    throw new E185Error(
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
    throw new E185Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E185Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E185Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E185Error(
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
    throw new E185Error('output-content-mismatch', JSON.stringify(mismatches));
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

export function writeArtifactsAtomically(outputDirectory, built) {
  const resolvedOutput = path.resolve(outputDirectory);
  const parentDirectory = path.dirname(resolvedOutput);
  const outputBaseName = path.basename(resolvedOutput);
  const stagePrefix = '.gayax-e185-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e185-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e185-backup-',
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
  throw new E185Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E185_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E185_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E185Error('readback-incomplete', JSON.stringify(initialShape));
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
    if (error instanceof E185Error) {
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

