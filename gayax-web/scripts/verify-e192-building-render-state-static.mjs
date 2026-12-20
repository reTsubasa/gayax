#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decodePrimitiveGeometry } from '../public/character-mesh-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from '../src/environment-mesh.js';
import { parseGobBuffer } from '../src/environment-layout.js';
import { collectSceneLods, parseNif } from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from './grs.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e192-building-render-state-static',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-178-RR-06-RR-07-RR-02-E192-建筑挂载与原始渲染状态静态收口.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e192-building-render-state-static';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'probe-mount-state-matrix.json',
  'descriptor-boundary-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e192.evidence.v1',
  'probe-mount-state-matrix.json':
    'gayax.e192.probe-mount-state-matrix.v1',
  'descriptor-boundary-contract.json':
    'gayax.e192.descriptor-boundary-contract.v1',
  'implementation-contract.json':
    'gayax.e192.implementation-contract.v1',
  'manifest.json': 'gayax.e192.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E192',
  parentEvidenceIds: Object.freeze(['E148', 'E162', 'E181', 'E182', 'RF-W072']),
  round: 178,
  issue: 203,
  date: '2026-12-20',
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-parent-mount-and-raw-state-closed-runtime-open',
  title: 'E192 building parent mount and raw render state static closure',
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
  verifierBinaryExecuted: false,
  productCodeModifiedByVerifier: false,
  existingEvidenceModifiedByVerifier: false,
  sharedLedgerModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

export const INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'w072-report',
    path: 'gayax-web/output/forward-rf-w072-building-penetration-browser-qa/report.json',
    bytes: 410517,
    lines: 12550,
    sha256: 'c90debc4da9ffb9a229021dd6ed4eeda9fcaaea418c91e9af4723cd3273c7024',
  }),
  Object.freeze({
    id: 'client-binary',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4337664,
    lines: 19324,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    id: 'building-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    bytes: 19561585,
    lines: 65802,
    sha256: '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  }),
  Object.freeze({
    id: 'objects-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs',
    bytes: 22783145,
    lines: 73547,
    sha256: '7bf3cbb8476342d8ab8ef641a5c5829357a61df8f5e24733fbda717fdd4baf8d',
  }),
  Object.freeze({
    id: 'group0-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/group0.grs',
    bytes: 29989,
    lines: 100,
    sha256: 'cfd78770b3eb171ee6767337c361abd60b0cc6703c1ba2a2c5390eddab8876bb',
  }),
  Object.freeze({
    id: 'e182-binary-state-contract',
    path: 'gayax-web/output/reverse-e182-building-terrain-nif-state/binary-state-contract.json',
    bytes: 147534,
    lines: 4784,
    sha256: '8c3e5681cfbe136a1573745dda6e5ad426de98ba7e50a31103a3601ef223bd06',
  }),
  Object.freeze({
    id: 'package-bridge02',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/building-es-bridge02.json',
    bytes: 62789,
    lines: 1641,
    sha256: '627d010ca79a525bbbb3f43a800d2c2ea7e47789c42a74a49779b24ec529f7c2',
  }),
  Object.freeze({
    id: 'package-titanbridge02',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/building-es-titanbridge02.json',
    bytes: 294124,
    lines: 6001,
    sha256: '8a925864e1720ff07009b64d8bcdc82ed2526a95d610ca73e07b605c929e5cb2',
  }),
  Object.freeze({
    id: 'package-stone02',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/building-es-stone02.json',
    bytes: 15669,
    lines: 379,
    sha256: 'dbf3e3b3f0433c82b724eaa1b30191ef78708bae22dff7a56a02bd8452ea4d02',
  }),
  Object.freeze({
    id: 'package-group-el-well02',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/group-el-well02.json',
    bytes: 357198,
    lines: 7497,
    sha256: '10d866836e1e1ff72ef3fb4bf98cc0646985d878753ec5021d35be1fb07a9e5d',
  }),
  Object.freeze({
    id: 'package-group-ge-ep01',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/group-ge-ep01.json',
    bytes: 37314,
    lines: 899,
    sha256: '142359675712213b51a977378f71e0962f27c079bac661424cc7e68e964e35a7',
  }),
  Object.freeze({
    id: 'objects-table',
    path: 'gayax-web/imports/gayax-tobjects/text/objects/objects.txt',
    bytes: 9302,
    lines: 349,
    sha256: '8aa88dc5e6a6b3635182fcd77e5c22f15420f55a2ff4358e832043edc85f8173',
  }),
  Object.freeze({
    id: 'group0-table',
    path: 'gayax-web/imports/gayax-tobjects/text/group0/group0.txt',
    bytes: 879,
    lines: 50,
    sha256: '0649b78d5a3f50a2ed8585cf08724cdb54f47503f27bd408dfa7780b44f00df3',
  }),
]);

export const ASSET_SPECS = Object.freeze([
  Object.freeze({
    assetId: 'building-es-bridge02',
    probeId: 'zone299-user-point-bridge02-456',
    zoneId: '299',
    instanceId: '299:z201:456',
    kind: 'building',
    archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    packagePath: 'gayax-web/imports/gayax-environment-assets/meshes/building-es-bridge02.json',
    components: Object.freeze([
      Object.freeze({ componentIndex: 0, componentId: '/es_bridge02.NIF', entryName: '/es_bridge02.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs', expectedBytes: 144148, expectedSha256: '19f0deac23501349865b41ed6fc227ba9fd31a4fa4e91b3ee2b738a9deb056eb' }),
    ]),
    expectedBlockCount: 740,
    expectedTraversedShapeCount: 235,
    expectedVisibleShapeCount: 9,
    contact: Object.freeze({ componentIndex: 0, primitiveId: 'c00-l0-p0001', shapeBlockIndex: 18 }),
  }),
  Object.freeze({
    assetId: 'building-es-titanbridge02',
    probeId: 'zone299-spawn-titanbridge02-48',
    zoneId: '299',
    instanceId: '299:z201:48',
    kind: 'building',
    archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    packagePath: 'gayax-web/imports/gayax-environment-assets/meshes/building-es-titanbridge02.json',
    components: Object.freeze([
      Object.freeze({ componentIndex: 0, componentId: '/es_titanbridge02.NIF', entryName: '/es_titanbridge02.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs', expectedBytes: 226443, expectedSha256: '6cf69e8dbd1a0c574e5dc8fcaa1dd11ddaf85a8378b36bacb323fd03ecf7e8ad' }),
    ]),
    expectedBlockCount: 637,
    expectedTraversedShapeCount: 188,
    expectedVisibleShapeCount: 37,
    contact: Object.freeze({ componentIndex: 0, primitiveId: 'c00-l0-p0010', shapeBlockIndex: 517 }),
  }),
  Object.freeze({
    assetId: 'building-es-stone02',
    probeId: 'zone299-stone02-72-cliff',
    zoneId: '299',
    instanceId: '299:z201:72',
    kind: 'building',
    archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    packagePath: 'gayax-web/imports/gayax-environment-assets/meshes/building-es-stone02.json',
    components: Object.freeze([
      Object.freeze({ componentIndex: 0, componentId: '/es_stone02.NIF', entryName: '/es_stone02.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs', expectedBytes: 15218, expectedSha256: 'f802abfe699cb04e1abb5feb3fc469409cc6dea200aa421d986e8842f06ed472' }),
    ]),
    expectedBlockCount: 89,
    expectedTraversedShapeCount: 27,
    expectedVisibleShapeCount: 1,
    contact: Object.freeze({ componentIndex: 0, primitiveId: 'c00-l0-p0000', shapeBlockIndex: 5 }),
  }),
  Object.freeze({
    assetId: 'group-el-well02',
    probeId: 'zone399-well02-400-slope',
    zoneId: '399',
    instanceId: '399:z303:400',
    kind: 'building-group',
    archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs',
    packagePath: 'gayax-web/imports/gayax-environment-assets/meshes/group-el-well02.json',
    gob: Object.freeze({
      archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/group0.grs',
      entryName: '/el_well02.gob',
      expectedBytes: 112,
      expectedSha256: 'd7c582497f27cca819789bdec5e021874a50680f02efb01bcfd6041ccdf73ce9',
    }),
    components: Object.freeze([
      Object.freeze({ componentIndex: 0, componentId: '3:229:0', entryName: '/el_curtain01.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 26217, expectedSha256: 'a3649fe6eb67b71dd5944fcc1703612b805ae8e5eaadc3ef1d78568998f6e45d' }),
      Object.freeze({ componentIndex: 1, componentId: '3:225:1', entryName: '/el_curtain.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 51810, expectedSha256: 'bbc611294e9df184c973815501af7cef7dd27e29ad0589b0039b6b566a8d4f44' }),
      Object.freeze({ componentIndex: 2, componentId: '3:225:2', entryName: '/el_curtain.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 51810, expectedSha256: 'bbc611294e9df184c973815501af7cef7dd27e29ad0589b0039b6b566a8d4f44' }),
      Object.freeze({ componentIndex: 3, componentId: '3:225:3', entryName: '/el_curtain.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 51810, expectedSha256: 'bbc611294e9df184c973815501af7cef7dd27e29ad0589b0039b6b566a8d4f44' }),
    ]),
    expectedBlockCount: 408,
    expectedTraversedShapeCount: 106,
    expectedVisibleShapeCount: 47,
    contact: Object.freeze({ componentIndex: 3, primitiveId: 'c03-l0-p0041', shapeBlockIndex: 38 }),
  }),
  Object.freeze({
    assetId: 'group-ge-ep01',
    probeId: 'zone599-ep01-130-red-sand',
    zoneId: '599',
    instanceId: '599:z503:130',
    kind: 'building-group',
    archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs',
    packagePath: 'gayax-web/imports/gayax-environment-assets/meshes/group-ge-ep01.json',
    gob: Object.freeze({
      archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/group0.grs',
      entryName: '/ge_ep01.gob',
      expectedBytes: 112,
      expectedSha256: '39c475984817802cf25685e999b954203f3248031ddc68534b8b67b8f87a76fe',
    }),
    components: Object.freeze([
      Object.freeze({ componentIndex: 0, componentId: '3:282:0', entryName: '/ep_epic09_05.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 4203, expectedSha256: '5863126d8e26ab71218709a0d2bbcd89f0462c16d4c7431bfd94e54782f779b3' }),
      Object.freeze({ componentIndex: 1, componentId: '3:282:1', entryName: '/ep_epic09_05.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 4203, expectedSha256: '5863126d8e26ab71218709a0d2bbcd89f0462c16d4c7431bfd94e54782f779b3' }),
      Object.freeze({ componentIndex: 2, componentId: '3:282:2', entryName: '/ep_epic09_05.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 4203, expectedSha256: '5863126d8e26ab71218709a0d2bbcd89f0462c16d4c7431bfd94e54782f779b3' }),
      Object.freeze({ componentIndex: 3, componentId: '3:282:3', entryName: '/ep_epic09_05.NIF', archivePath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/objects.grs', expectedBytes: 4203, expectedSha256: '5863126d8e26ab71218709a0d2bbcd89f0462c16d4c7431bfd94e54782f779b3' }),
    ]),
    expectedBlockCount: 56,
    expectedTraversedShapeCount: 8,
    expectedVisibleShapeCount: 4,
    contact: Object.freeze({ componentIndex: 2, primitiveId: 'c02-l0-p0002', shapeBlockIndex: 5 }),
  }),
]);

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E192Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E192Error';
    this.code = code;
  }
}

export const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');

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
  if (!condition) throw new E192Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      throw new E192Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

function identityFromBuffer(buffer, label = 'buffer') {
  const text = buffer.toString('utf8');
  return {
    label,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

export function verifyPinnedFiles(rootDirectory = REPO_ROOT) {
  return INPUT_PINS.map((pin) => {
    const absolutePath = path.join(rootDirectory, ...pin.path.split('/'));
    requireCondition(
      fs.existsSync(absolutePath),
      'input-missing',
      pin.path,
    );
    const buffer = fs.readFileSync(absolutePath);
    const actual = identityFromBuffer(buffer, pin.id);
    requireCondition(
      actual.bytes === pin.bytes
        && actual.lines === pin.lines
        && actual.sha256 === pin.sha256,
      'input-pin-mismatch',
      `${pin.path}: expected ${pin.bytes}/${pin.lines}/${pin.sha256}; `
        + `actual ${actual.bytes}/${actual.lines}/${actual.sha256}`,
    );
    return {
      id: pin.id,
      path: pin.path,
      bytes: actual.bytes,
      lines: actual.lines,
      sha256: actual.sha256,
    };
  });
}

function multiplyMatrix4(left, right) {
  const result = new Array(16).fill(0);
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      let sum = 0;
      for (let index = 0; index < 4; index += 1) {
        sum += left[row * 4 + index] * right[index * 4 + column];
      }
      result[row * 4 + column] = sum;
    }
  }
  return result;
}

function identityMatrix4() {
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
}

function nifBlockMatrix(block) {
  const rotation = block.rotation;
  const scale = block.scale;
  const translation = block.translation;
  return [
    rotation[0] * scale, rotation[1] * scale, rotation[2] * scale, translation[0],
    rotation[3] * scale, rotation[4] * scale, rotation[5] * scale, translation[1],
    rotation[6] * scale, rotation[7] * scale, rotation[8] * scale, translation[2],
    0, 0, 0, 1,
  ];
}

function clientTransformMatrix({ x, y, z, yaw, scale, flags }) {
  const yawCosine = Math.cos(yaw);
  const yawSine = Math.sin(yaw);
  let rotation;
  if (flags === 0) {
    rotation = [
      yawCosine, yawSine, 0,
      -yawSine, yawCosine, 0,
      0, 0, 1,
    ];
  } else {
    const quarterTurn = (flags & 0xff) % 4;
    const axisCosine = quarterTurn === 0
      ? 1
      : quarterTurn === 2
        ? -1
        : 0;
    const axisSine = quarterTurn === 1
      ? 1
      : quarterTurn === 3
        ? -1
        : 0;
    const axisRotation = (flags & 0x8000) === 0
      ? [
        1, 0, 0,
        0, axisCosine, axisSine,
        0, -axisSine, axisCosine,
      ]
      : [
        axisCosine, 0, -axisSine,
        0, 1, 0,
        axisSine, 0, axisCosine,
      ];
    const yawRotation = [
      yawCosine, yawSine, 0,
      -yawSine, yawCosine, 0,
      0, 0, 1,
    ];
    rotation = [
      yawRotation[0] * axisRotation[0]
        + yawRotation[1] * axisRotation[3]
        + yawRotation[2] * axisRotation[6],
      yawRotation[0] * axisRotation[1]
        + yawRotation[1] * axisRotation[4]
        + yawRotation[2] * axisRotation[7],
      yawRotation[0] * axisRotation[2]
        + yawRotation[1] * axisRotation[5]
        + yawRotation[2] * axisRotation[8],
      yawRotation[3] * axisRotation[0]
        + yawRotation[4] * axisRotation[3]
        + yawRotation[5] * axisRotation[6],
      yawRotation[3] * axisRotation[1]
        + yawRotation[4] * axisRotation[4]
        + yawRotation[5] * axisRotation[7],
      yawRotation[3] * axisRotation[2]
        + yawRotation[4] * axisRotation[5]
        + yawRotation[5] * axisRotation[8],
      yawRotation[6] * axisRotation[0]
        + yawRotation[7] * axisRotation[3]
        + yawRotation[8] * axisRotation[6],
      yawRotation[6] * axisRotation[1]
        + yawRotation[7] * axisRotation[4]
        + yawRotation[8] * axisRotation[7],
      yawRotation[6] * axisRotation[2]
        + yawRotation[7] * axisRotation[5]
        + yawRotation[8] * axisRotation[8],
    ];
  }
  return [
    rotation[0] * scale, rotation[1] * scale, rotation[2] * scale, x,
    rotation[3] * scale, rotation[4] * scale, rotation[5] * scale, y,
    rotation[6] * scale, rotation[7] * scale, rotation[8] * scale, z,
    0, 0, 0, 1,
  ];
}

function transformPoint(matrix, point) {
  const [x, y, z] = point;
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3],
    matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7],
    matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11],
  ];
}

function determinant3(matrix) {
  return (
    matrix[0] * (matrix[5] * matrix[10] - matrix[6] * matrix[9])
    - matrix[1] * (matrix[4] * matrix[10] - matrix[6] * matrix[8])
    + matrix[2] * (matrix[4] * matrix[9] - matrix[5] * matrix[8])
  );
}

function shapesEqual(left, right, tolerance = 1e-9) {
  return left.length === right.length
    && left.every((value, index) => (
      Math.abs(value - right[index]) <= tolerance
    ));
}

function isCollisionBranchName(name) {
  const normalized = String(name ?? '').trim().toLowerCase();
  if (!normalized) return false;
  const tokens = normalized.split(/[_\s-]+/u).filter(Boolean);
  if (
    tokens.some((token) => (
      /^(?:ncol|ncollision|nocollsion|nocollision)\d*$/iu.test(token)
    ))
  ) {
    return false;
  }
  return tokens.some((token) => (
    /^col\d*$/iu.test(token)
    || /^coll(?:ision|sion|ison|siion|isoin)[a-z0-9]*$/iu.test(token)
  ));
}

function isRenderVisibleShape(shape) {
  if ((Number(shape.flags) & 1) !== 0) return false;
  return !shape.ancestorNames.some(isCollisionBranchName);
}

function shapeTextures(shape) {
  const base = shape.textureInfo?.base?.file ?? null;
  if (base?.pngFileName) return base;
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) return slot.file;
  }
  return null;
}

function rawNifState(shape) {
  return {
    schema: 1,
    shapeBlockIndex: shape.blockIndex,
    stencil: shape.stencil
      ? {
        blockIndex: shape.stencil.index,
        flags: shape.stencil.flags,
        enabled: shape.stencil.enabled,
        testFunction: shape.stencil.testFunction,
        reference: shape.stencil.reference,
        mask: shape.stencil.mask,
        failAction: shape.stencil.failAction,
        zFailAction: shape.stencil.zFailAction,
        passAction: shape.stencil.passAction,
        drawMode: shape.stencil.drawMode,
      }
      : null,
    zBuffer: shape.zBuffer
      ? {
        blockIndex: shape.zBuffer.index,
        flags: shape.zBuffer.flags,
        function: shape.zBuffer.function,
      }
      : null,
  };
}

function reconstructShapeWorldMatrix(parsed, shape) {
  let matrix = identityMatrix4();
  const chain = [];
  for (const ancestor of shape.ancestorNodes) {
    const block = parsed.blocks[ancestor.blockIndex];
    const local = nifBlockMatrix(block);
    matrix = multiplyMatrix4(matrix, local);
    chain.push({
      blockIndex: block.index,
      name: block.name || block.type,
      type: block.type,
      controllerRef: block.controllerRef,
      localMatrix: local,
      worldMatrix: matrix,
    });
  }
  const shapeBlock = parsed.blocks[shape.blockIndex];
  const local = nifBlockMatrix(shapeBlock);
  matrix = multiplyMatrix4(matrix, local);
  chain.push({
    blockIndex: shapeBlock.index,
    name: shapeBlock.name || shapeBlock.type,
    type: shapeBlock.type,
    controllerRef: shapeBlock.controllerRef,
    localMatrix: local,
    worldMatrix: matrix,
  });
  requireCondition(
    shapesEqual(matrix, shape.worldMatrix),
    'nif-parent-chain-drift',
    `shape block ${shape.blockIndex}: reconstructed ${matrix.join(',')} `
      + `!= parsed ${shape.worldMatrix.join(',')}`,
  );
  return { matrix, chain };
}

function buildExpectedGeometry(geometry, worldMatrix, uvSetIndex) {
  const invalidVertices = new Set(geometry.invalidPositionVertexIndices ?? []);
  const uvSet = geometry.uvSets?.[uvSetIndex] ?? geometry.uvSets?.[0] ?? null;
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (geometry.hasNormals) {
      const offset = vertex * 3;
      if (
        !Number.isFinite(geometry.normals[offset])
        || !Number.isFinite(geometry.normals[offset + 1])
        || !Number.isFinite(geometry.normals[offset + 2])
      ) {
        invalidVertices.add(vertex);
      }
    }
    if (uvSet) {
      const offset = vertex * 2;
      if (!Number.isFinite(uvSet[offset]) || !Number.isFinite(uvSet[offset + 1])) {
        invalidVertices.add(vertex);
      }
    }
  }
  const keptTriangles = [];
  for (let triangle = 0; triangle < geometry.triangleCount; triangle += 1) {
    const offset = triangle * 3;
    const a = geometry.indices[offset];
    const b = geometry.indices[offset + 1];
    const c = geometry.indices[offset + 2];
    if (
      invalidVertices.has(a)
      || invalidVertices.has(b)
      || invalidVertices.has(c)
    ) {
      continue;
    }
    keptTriangles.push(a, b, c);
  }
  const used = new Uint8Array(geometry.vertexCount);
  for (const index of keptTriangles) used[index] = 1;
  const sourceToOutput = new Int32Array(geometry.vertexCount).fill(-1);
  let outputVertexCount = 0;
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (!used[vertex] || invalidVertices.has(vertex)) continue;
    sourceToOutput[vertex] = outputVertexCount;
    outputVertexCount += 1;
  }
  const positions = new Float32Array(outputVertexCount * 3);
  const indices = new Uint16Array(keptTriangles.length);
  for (let sourceVertex = 0; sourceVertex < geometry.vertexCount; sourceVertex += 1) {
    const outputVertex = sourceToOutput[sourceVertex];
    if (outputVertex < 0) continue;
    const sourceOffset = sourceVertex * 3;
    const outputOffset = outputVertex * 3;
    const point = transformPoint(worldMatrix, [
      geometry.positions[sourceOffset],
      geometry.positions[sourceOffset + 1],
      geometry.positions[sourceOffset + 2],
    ]);
    positions[outputOffset] = point[0];
    positions[outputOffset + 1] = point[2];
    positions[outputOffset + 2] = point[1];
  }
  for (let index = 0; index < keptTriangles.length; index += 1) {
    indices[index] = sourceToOutput[keptTriangles[index]];
  }
  if (determinant3(worldMatrix) > 0) {
    for (let triangle = 0; triangle < indices.length; triangle += 3) {
      const swapped = indices[triangle + 1];
      indices[triangle + 1] = indices[triangle + 2];
      indices[triangle + 2] = swapped;
    }
  }
  return { positions, indices };
}

function parseObjectTable(rootDirectory) {
  const tablePath = path.join(
    rootDirectory,
    'gayax-web',
    'imports',
    'gayax-tobjects',
    'text',
    'objects',
    'objects.txt',
  );
  const records = new Map();
  for (const rawLine of fs.readFileSync(tablePath, 'utf8').split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const [idText, fileName] = line.split(/\s+/u);
    const id = Number(idText);
    requireCondition(
      Number.isInteger(id) && id >= 0 && fileName,
      'objects-table-invalid',
      line,
    );
    requireCondition(
      !records.has(id),
      'objects-table-duplicate-id',
      String(id),
    );
    records.set(id, fileName);
  }
  return records;
}

function canonicalCategoryCounts(parsed) {
  return Object.fromEntries(
    Object.entries(parsed.typeCounts).sort(([left], [right]) => (
      left < right ? -1 : left > right ? 1 : 0
    )),
  );
}

function loadGrsEntries(rootDirectory, archivePath, keyStream, cache) {
  const resolvedArchivePath = path.join(
    rootDirectory,
    ...archivePath.split('/'),
  );
  if (!cache.has(resolvedArchivePath)) {
    cache.set(resolvedArchivePath, readGrsFile(resolvedArchivePath));
  }
  return cache.get(resolvedArchivePath);
}

function decodeGrsEntry({
  rootDirectory,
  archivePath,
  entryName,
  keyStream,
  cache,
}) {
  const { buffer, index } = loadGrsEntries(
    rootDirectory,
    archivePath,
    keyStream,
    cache,
  );
  const entry = index.entries.find((candidate) => (
    candidate.name === entryName
  ));
  requireCondition(
    Boolean(entry),
    'grs-entry-missing',
    `${archivePath}: ${entryName}`,
  );
  return decodeGrsResource(buffer, index, entry, keyStream);
}

function analyzeBinaryContract(rootDirectory) {
  const binaryBuffer = fs.readFileSync(
    path.join(
      rootDirectory,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'gayax.bin',
    ),
  );
  const contractPath = path.join(
    rootDirectory,
    'gayax-web',
    'output',
    'reverse-e182-building-terrain-nif-state',
    'binary-state-contract.json',
  );
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));

  const functionNames = [
    'FUN_00608900',
    'FUN_00610620',
    'FUN_00610a60',
    'FUN_00611010',
    'FUN_00611e00',
  ];
  const functions = functionNames.map((name) => {
    const entry = contract.functions.find((candidate) => candidate.name === name);
    requireCondition(
      Boolean(entry) && entry.matched === true,
      'e182-function-missing',
      name,
    );
    const fileOffset = Number.parseInt(entry.fileOffsetHex, 16);
    const slice = binaryBuffer.subarray(fileOffset, fileOffset + entry.bytes);
    const actualSha256 = sha256(slice);
    requireCondition(
      slice.length === entry.bytes && actualSha256 === entry.sha256,
      'binary-function-pin-mismatch',
      `${name}: ${actualSha256} != ${entry.sha256}`,
    );
    return {
      name,
      virtualAddressHex: entry.virtualAddressHex,
      fileOffsetHex: entry.fileOffsetHex,
      bytes: entry.bytes,
      sha256: actualSha256,
    };
  });

  const selectedAnchorIds = new Set([
    ...contract.defaultStateContract.anchors.map((anchor) => anchor.id),
    'submit.descriptor-zwrite-zfunc',
    'submit.tablec-cull-index',
    'submit.cull-raw-state',
    'helper.property-type-7',
  ]);
  const anchors = [
    ...contract.defaultStateContract.anchors,
    ...contract.consumerChain.anchors,
  ]
    .filter((anchor) => selectedAnchorIds.has(anchor.id))
    .map((anchor) => {
      const fileOffset = Number.parseInt(anchor.fileOffsetHex, 16);
      const slice = binaryBuffer.subarray(fileOffset, fileOffset + anchor.bytes);
      const actualHex = slice.toString('hex');
      requireCondition(
        anchor.matched === true && actualHex === anchor.bytesHex,
        'binary-anchor-mismatch',
        `${anchor.id}: ${actualHex} != ${anchor.bytesHex}`,
      );
      return {
        id: anchor.id,
        virtualAddressHex: anchor.virtualAddressHex,
        fileOffsetHex: anchor.fileOffsetHex,
        bytes: anchor.bytes,
        bytesHex: actualHex,
        meaning: anchor.meaning,
      };
    });

  const cullTable = contract.consumerChain.selectedCullTable;
  const zFunctionTable = contract.consumerChain.selectedZFunctionTable;
  requireCondition(
    JSON.stringify(cullTable.values) === JSON.stringify([2, 3, 2, 3, 3, 2, 1, 1]),
    'cull-table-mismatch',
    JSON.stringify(cullTable.values),
  );
  requireCondition(
    JSON.stringify(zFunctionTable.values) === JSON.stringify([8, 2, 3, 4, 5, 6, 7, 1]),
    'z-function-table-mismatch',
    JSON.stringify(zFunctionTable.values),
  );

  const descriptorRows = contract.helperDescriptors.rows.map((row) => ({
    slot: row.slot,
    offset: row.offset,
    flags: row.flags,
    flagsHex: row.flagsHex,
    byte18: row.byte18,
  }));
  const special = descriptorRows.find((row) => row.offset === '+0x20c');
  requireCondition(
    special?.flags === 0x1243
      && special?.byte18 === 0x80
      && descriptorRows.filter((row) => row.flags === 0x00ec).length === 4,
    'descriptor-row-mismatch',
    JSON.stringify(descriptorRows),
  );

  return {
    contractPath:
      'gayax-web/output/reverse-e182-building-terrain-nif-state/binary-state-contract.json',
    functions,
    anchors,
    cullTable: {
      values: [...cullTable.values],
      baseOffset: cullTable.baseOffset,
    },
    zFunctionTable: {
      values: [...zFunctionTable.values],
      baseOffset: zFunctionTable.baseOffset,
    },
    descriptorRows,
    genericDescriptor: {
      flags: 0x00ec,
      flagsHex: '0x00ec',
      byte18: 0,
      matchingSlots: descriptorRows
        .filter((row) => row.flags === 0x00ec && row.byte18 === 0)
        .map((row) => row.slot),
    },
    specialDescriptor: special,
    niStencilConstructorDefaults:
      contract.defaultStateContract.niStencilConstructorDefaults,
    d3d8AliasBoundary:
      contract.defaultStateContract.d3d8AliasBoundary,
    resolvedDefaults:
      contract.defaultStateContract.resolvedDefaults,
  };
}

function analyzeW072Report(rootDirectory) {
  const reportPath = path.join(
    rootDirectory,
    'gayax-web',
    'output',
    'forward-rf-w072-building-penetration-browser-qa',
    'report.json',
  );
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  requireCondition(
    report.schema === 'gayax-rf-w072-building-penetration-browser-qa-v1'
      && report.probes?.length === 5
      && report.summary?.probes === 5
      && report.summary?.targetDrawMatched === 5,
    'w072-report-invalid',
    JSON.stringify(report.summary),
  );
  const byId = new Map(report.probes.map((probe) => [probe.id, probe]));
  for (const spec of ASSET_SPECS) {
    const probe = byId.get(spec.probeId);
    requireCondition(
      Boolean(probe)
        && probe.zoneId === spec.zoneId
        && probe.instanceId === spec.instanceId
        && probe.assetId === spec.assetId,
      'w072-probe-identity-mismatch',
      spec.probeId,
    );
  }
  return report;
}

function analyzeAsset({
  rootDirectory,
  spec,
  keyStream,
  archiveCache,
  objectTable,
  w072Report,
}) {
  const packagePath = path.join(rootDirectory, ...spec.packagePath.split('/'));
  const packageBuffer = fs.readFileSync(packagePath);
  const meshPackage = JSON.parse(packageBuffer.toString('utf8'));
  requireCondition(
    meshPackage.assetId === spec.assetId
      && meshPackage.lods?.length === 1
      && meshPackage.lods[0].primitives?.length === spec.expectedVisibleShapeCount,
    'package-shape-mismatch',
    `${spec.assetId}: ${meshPackage.lods?.[0]?.primitives?.length}`,
  );
  requireCondition(
    meshPackage.coordinateSystem?.normalization?.policy === 'preserve-origin'
      && meshPackage.coordinateSystem.normalization.translation.every(
        (value) => value === 0,
      ),
    'package-normalization-unexpected',
    spec.assetId,
  );

  const parsedNifByEntry = new Map();
  const entryIdentities = [];
  for (const component of spec.components) {
    if (!parsedNifByEntry.has(component.entryName)) {
      const buffer = decodeGrsEntry({
        rootDirectory,
        archivePath: component.archivePath,
        entryName: component.entryName,
        keyStream,
        cache: archiveCache,
      });
      const identity = identityFromBuffer(buffer, component.entryName);
      requireCondition(
        identity.bytes === component.expectedBytes
          && identity.sha256 === component.expectedSha256,
        'nif-entry-pin-mismatch',
        `${component.entryName}: ${identity.bytes}/${identity.sha256}`,
      );
      const parsed = parseNif(buffer, {
        extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
        parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
      });
      const lod = collectSceneLods(parsed)[0];
      const visibleShapes = lod.shapes.filter(isRenderVisibleShape);
      parsedNifByEntry.set(component.entryName, {
        identity,
        parsed,
        lod,
        visibleShapes,
      });
      entryIdentities.push({
        entryName: component.entryName,
        archivePath: component.archivePath,
        ...identity,
        blockCount: parsed.blockCount,
        traversedShapeCount: lod.shapes.length,
        visibleShapeCount: visibleShapes.length,
        stencilPropertyBlockCount:
          parsed.typeCounts.NiStencilProperty ?? 0,
        zBufferPropertyBlockCount:
          parsed.typeCounts.NiZBufferProperty ?? 0,
      });
    }
  }

  let gobRecords = null;
  let gobIdentity = null;
  if (spec.gob) {
    const gobBuffer = decodeGrsEntry({
      rootDirectory,
      archivePath: spec.gob.archivePath,
      entryName: spec.gob.entryName,
      keyStream,
      cache: archiveCache,
    });
    gobIdentity = {
      archivePath: spec.gob.archivePath,
      entryName: spec.gob.entryName,
      ...identityFromBuffer(gobBuffer, spec.gob.entryName),
    };
    requireCondition(
      gobIdentity.bytes === spec.gob.expectedBytes
        && gobIdentity.sha256 === spec.gob.expectedSha256,
      'gob-entry-pin-mismatch',
      spec.gob.entryName,
    );
    gobRecords = parseGobBuffer(gobBuffer);
    requireCondition(
      gobRecords.length === spec.components.length,
      'gob-component-count-mismatch',
      `${spec.assetId}: ${gobRecords.length}`,
    );
    for (const record of gobRecords) {
      requireCondition(
        record.type === 3,
        'gob-component-type-unexpected',
        `${spec.assetId}: ${record.type}`,
      );
      const fileName = objectTable.get(record.id);
      requireCondition(Boolean(fileName), 'objects-table-id-missing', String(record.id));
      const expected = spec.components[record.componentIndex];
      requireCondition(
        expected
          && expected.entryName === `/${fileName}`
          && expected.componentId === `3:${record.id}:${record.componentIndex}`,
        'gob-component-mapping-mismatch',
        `${spec.assetId}: ${record.componentIndex} ${record.id} ${fileName}`,
      );
    }
  } else {
    gobRecords = spec.components.map((component) => ({
      componentIndex: component.componentIndex,
      type: null,
      id: null,
      flags: 0,
      raw: null,
    }));
  }

  const primitivesByComponentAndBlock = new Map();
  for (const primitive of meshPackage.lods[0].primitives) {
    const key = `${primitive.componentIndex}:${primitive.shapeBlockIndex}`;
    requireCondition(
      !primitivesByComponentAndBlock.has(key),
      'package-primitive-duplicate',
      `${spec.assetId}: ${key}`,
    );
    primitivesByComponentAndBlock.set(key, primitive);
  }

  const shapeRows = [];
  let outputPrimitiveIndex = 0;
  let totalVertices = 0;
  let totalTriangles = 0;
  let totalPositionValues = 0;
  let totalIndexValues = 0;
  let maximumPositionAbsError = 0;
  let indexMismatchCount = 0;
  let matchedContact = null;
  let traversedShapeCount = 0;
  let visibleShapeCount = 0;
  let skippedVisibilityShapeCount = 0;

  for (const component of spec.components) {
    const raw = parsedNifByEntry.get(component.entryName);
    const gobRecord = gobRecords.find((record) => (
      record.componentIndex === component.componentIndex
    ));
    const componentMatrix = gobRecord.raw
      ? clientTransformMatrix({
        ...gobRecord.raw,
        flags: gobRecord.flags,
      })
      : identityMatrix4();
    for (const shape of raw.visibleShapes) {
      const reconstructed = reconstructShapeWorldMatrix(raw.parsed, shape);
      const combinedMatrix = multiplyMatrix4(
        componentMatrix,
        reconstructed.matrix,
      );
      const primitive = primitivesByComponentAndBlock.get(
        `${component.componentIndex}:${shape.blockIndex}`,
      );
      requireCondition(
        Boolean(primitive),
        'package-primitive-missing',
        `${spec.assetId}: ${component.componentIndex}:${shape.blockIndex}`,
      );
      const fixturePrimitiveId =
        `c${String(component.componentIndex).padStart(2, '0')}`
        + `-l0-p${String(outputPrimitiveIndex).padStart(4, '0')}`;
      requireCondition(
        primitive.id === fixturePrimitiveId,
        'package-primitive-order-mismatch',
        `${spec.assetId}: ${primitive.id} != ${fixturePrimitiveId}`,
      );
      requireCondition(
        Boolean(shapeTextures(shape)),
        'rendered-shape-texture-missing',
        `${component.entryName}: ${shape.blockIndex}`,
      );
      const uvSetIndex = shape.textureInfo?.base?.uvSet ?? 0;
      const expectedGeometry = buildExpectedGeometry(
        shape.geometry,
        combinedMatrix,
        uvSetIndex,
      );
      const actualGeometry = decodePrimitiveGeometry(primitive);
      requireCondition(
        actualGeometry.positions.length === expectedGeometry.positions.length
          && actualGeometry.indices.length === expectedGeometry.indices.length,
        'mounted-geometry-length-mismatch',
        `${spec.assetId}: ${primitive.id}`,
      );
      let positionMaxAbsError = 0;
      for (let index = 0; index < expectedGeometry.positions.length; index += 1) {
        positionMaxAbsError = Math.max(
          positionMaxAbsError,
          Math.abs(
            actualGeometry.positions[index] - expectedGeometry.positions[index],
          ),
        );
      }
      requireCondition(
        positionMaxAbsError === 0,
        'mounted-vertex-mismatch',
        `${spec.assetId}: ${primitive.id}: ${positionMaxAbsError}`,
      );
      let primitiveIndexMismatches = 0;
      for (let index = 0; index < expectedGeometry.indices.length; index += 1) {
        if (actualGeometry.indices[index] !== expectedGeometry.indices[index]) {
          primitiveIndexMismatches += 1;
        }
      }
      requireCondition(
        primitiveIndexMismatches === 0,
        'mounted-index-mismatch',
        `${spec.assetId}: ${primitive.id}: ${primitiveIndexMismatches}`,
      );
      const state = rawNifState(shape);
      requireCondition(
        shape.flags === 132
          && state.stencil === null
          && state.zBuffer?.blockIndex === 1
          && state.zBuffer?.flags === 3
          && state.zBuffer?.function === 3
          && shape.controllerRef === -1
          && shape.materialControllerRef === -1
          && shape.ancestorNodes.every((node) => node.controllerRef === -1)
          && shape.underBillboard === false
          && shape.billboard === null,
        'shape-static-state-mismatch',
        `${component.entryName}: ${shape.blockIndex}`,
      );

      maximumPositionAbsError = Math.max(
        maximumPositionAbsError,
        positionMaxAbsError,
      );
      indexMismatchCount += primitiveIndexMismatches;
      totalVertices += expectedGeometry.positions.length / 3;
      totalTriangles += expectedGeometry.indices.length / 3;
      totalPositionValues += expectedGeometry.positions.length;
      totalIndexValues += expectedGeometry.indices.length;

      const row = {
        componentIndex: component.componentIndex,
        componentId: component.componentId,
        entryName: component.entryName,
        shapeBlockIndex: shape.blockIndex,
        primitiveId: primitive.id,
        name: shape.name || null,
        nodePath: [...shape.nodePath],
        flags: shape.flags,
        propertyRefs: [...shape.propertyRefs],
        effectivePropertyRefs: [...shape.effectivePropertyRefs],
        inheritedPropertyRefs: [...shape.inheritedPropertyRefs],
        controllerRef: shape.controllerRef,
        materialControllerRef: shape.materialControllerRef,
        ancestorControllers: shape.ancestorNodes.map((node) => node.controllerRef),
        underBillboard: shape.underBillboard,
        rawNifState: state,
        sourceVertexCount: shape.geometry.vertexCount,
        sourceTriangleCount: shape.geometry.triangleCount,
        outputVertexCount: expectedGeometry.positions.length / 3,
        outputTriangleCount: expectedGeometry.indices.length / 3,
        mountMatrices: {
          shapeWorld: reconstructed.matrix,
          component: componentMatrix,
          combined: combinedMatrix,
        },
        exactGeometryMatch: {
          positions: true,
          indices: true,
          maxPositionAbsError: positionMaxAbsError,
          indexMismatchCount: primitiveIndexMismatches,
        },
      };
      shapeRows.push(row);
      if (
        spec.contact.componentIndex === component.componentIndex
        && spec.contact.shapeBlockIndex === shape.blockIndex
      ) {
        matchedContact = {
          shape,
          primitive,
          row,
          component,
          gobRecord,
          reconstructed,
        };
      }
      outputPrimitiveIndex += 1;
    }
    traversedShapeCount += raw.lod.shapes.length;
    visibleShapeCount += raw.visibleShapes.length;
    skippedVisibilityShapeCount += raw.lod.shapes.length - raw.visibleShapes.length;
  }

  const parsedTypeCounts = {};
  for (const component of spec.components) {
    const raw = parsedNifByEntry.get(component.entryName);
    for (const [type, count] of Object.entries(raw.parsed.typeCounts)) {
      parsedTypeCounts[type] = (parsedTypeCounts[type] ?? 0) + count;
    }
  }
  requireCondition(
    traversedShapeCount === spec.expectedTraversedShapeCount
      && visibleShapeCount === spec.expectedVisibleShapeCount
      && shapeRows.length === spec.expectedVisibleShapeCount,
    'asset-shape-census-mismatch',
    `${spec.assetId}: ${traversedShapeCount}/${visibleShapeCount}/${shapeRows.length}`,
  );
  let totalBlocks = 0;
  for (const component of spec.components) {
    totalBlocks += parsedNifByEntry.get(component.entryName).parsed.blockCount;
  }
  requireCondition(
    totalBlocks === spec.expectedBlockCount,
    'asset-block-count-mismatch',
    `${spec.assetId}: ${totalBlocks}`,
  );

  const w072Probe = w072Report.probes.find((probe) => (
    probe.id === spec.probeId
  ));
  const observed = w072Probe.observed;
  requireCondition(
    observed.targetDrawMatch?.drawStates?.cullFaceEnabled?.every((value) => value === false)
      && observed.targetDrawMatch.drawStates.depthTestEnabled?.every((value) => value === true)
      && observed.targetDrawMatch.drawStates.depthMask?.every((value) => value === true)
      && observed.targetDrawMatch.drawStates.depthFunc?.every((value) => value === 515)
      && observed.targetDrawMatch.drawStates.blendEnabled?.every((value) => value === false)
      && observed.targetDrawMatch.drawStates.stencilTestEnabled?.every((value) => value === false),
    'w072-web-draw-state-drift',
    spec.probeId,
  );
  requireCondition(
    observed.rawNif?.runtimePackage?.rawNifStateSchema === null
      && observed.rawNif?.runtimePackage?.consumerApplied === false
      && observed.rawNif?.freshPackage?.rawNifStateSummary?.missingStencilPrimitives
        === spec.expectedVisibleShapeCount
      && observed.rawNif?.freshPackage?.rawNifStateSummary?.explicitStencilPrimitives
        === 0
      && observed.rawNif?.freshPackage?.rawNifStateSummary?.zBufferPrimitives
        === spec.expectedVisibleShapeCount,
    'w072-raw-state-summary-drift',
    spec.probeId,
  );
  requireCondition(
    w072Probe.classification?.originalParityClaimed === false
      && w072Probe.classification?.confirmedOriginalDefect === false
      && w072Probe.classification?.productChangesAuthorized === false,
    'w072-boundary-drift',
    spec.probeId,
  );
  requireCondition(Boolean(matchedContact), 'contact-shape-missing', spec.probeId);
  requireCondition(
    matchedContact.primitive.id === spec.contact.primitiveId
      && observed.rawNif.contactPrimitive.primitiveId === spec.contact.primitiveId
      && observed.targetGeometry.contactTriangle.primitiveId === spec.contact.primitiveId
      && observed.targetGeometry.contactTriangle.componentIndex
        === spec.contact.componentIndex
      && observed.targetGeometry.contactTriangle.shapeBlockIndex
        === spec.contact.shapeBlockIndex,
    'contact-probe-primitive-mismatch',
    spec.probeId,
  );

  const contact = matchedContact;
  const combinedTranslation = [
    contact.row.mountMatrices.combined[3],
    contact.row.mountMatrices.combined[7],
    contact.row.mountMatrices.combined[11],
  ];
  const combinedTranslationWeb = [
    combinedTranslation[0],
    combinedTranslation[2],
    combinedTranslation[1],
  ];
  const contactProbe = {
    probeId: spec.probeId,
    zoneId: spec.zoneId,
    instanceId: spec.instanceId,
    assetId: spec.assetId,
    kind: spec.kind,
    packagePath: spec.packagePath,
    package: identityFromBuffer(packageBuffer, spec.assetId),
    runtimeRawNifStateSchema: observed.rawNif.runtimePackage.rawNifStateSchema,
    runtimeConsumerStatus: observed.rawNif.runtimePackage.consumerStatus,
    freshRawNifStateSummary: observed.rawNif.freshPackage.rawNifStateSummary,
    contact: {
      componentIndex: spec.contact.componentIndex,
      componentId: contact.component.componentId,
      entryName: contact.component.entryName,
      shapeBlockIndex: spec.contact.shapeBlockIndex,
      primitiveId: spec.contact.primitiveId,
      nodePath: [...contact.shape.nodePath],
      flags: contact.shape.flags,
      propertyRefs: [...contact.shape.propertyRefs],
      effectivePropertyRefs: [...contact.shape.effectivePropertyRefs],
      inheritedPropertyRefs: [...contact.shape.inheritedPropertyRefs],
      controllerRef: contact.shape.controllerRef,
      materialControllerRef: contact.shape.materialControllerRef,
      ancestorControllers: contact.shape.ancestorNodes.map(
        (node) => node.controllerRef,
      ),
      underBillboard: contact.shape.underBillboard,
      rawNifState: contact.row.rawNifState,
      sourceVertexCount: contact.row.sourceVertexCount,
      sourceTriangleCount: contact.row.sourceTriangleCount,
      outputVertexCount: contact.row.outputVertexCount,
      outputTriangleCount: contact.row.outputTriangleCount,
      exactGeometryMatch: contact.row.exactGeometryMatch,
      parentChain: contact.reconstructed.chain.map((node) => ({
        blockIndex: node.blockIndex,
        name: node.name,
        type: node.type,
        controllerRef: node.controllerRef,
        localMatrix: node.localMatrix,
        worldMatrix: node.worldMatrix,
      })),
      componentTransform: contact.gobRecord.raw
        ? {
          raw: { ...contact.gobRecord.raw },
          flags: contact.gobRecord.flags,
          matrix: contact.row.mountMatrices.component,
        }
        : {
          raw: null,
          flags: 0,
          matrix: contact.row.mountMatrices.component,
        },
      combinedMatrix: contact.row.mountMatrices.combined,
      combinedClientTranslation: combinedTranslation,
      combinedWebTranslation: combinedTranslationWeb,
    },
    webObserved: {
      drawStates: observed.targetDrawMatch.drawStates,
      bestMatrixMaxAbsError: observed.targetDrawMatch.best.matrixMaxAbsError,
      translation: observed.targetDrawMatch.best.translation,
      sourceElevation: observed.sourceElevation,
      classification: w072Probe.classification,
    },
  };

  return {
    asset: {
      assetId: spec.assetId,
      kind: spec.kind,
      packagePath: spec.packagePath,
      package: identityFromBuffer(packageBuffer, spec.assetId),
      gob: gobIdentity,
      entries: entryIdentities,
      rawTypeCounts: canonicalCategoryCounts({
        typeCounts: parsedTypeCounts,
        blockCount: totalBlocks,
      }),
      census: {
        components: spec.components.length,
        blockCount: totalBlocks,
        traversedShapeCount,
        visibleRenderedShapeCount: visibleShapeCount,
        skippedVisibilityShapeCount,
        stencilPropertyBlockCount:
          parsedTypeCounts.NiStencilProperty ?? 0,
        zBufferPropertyBlockCount:
          parsedTypeCounts.NiZBufferProperty ?? 0,
        controllerBackedRenderedShapes: shapeRows.filter((row) => (
          row.controllerRef !== -1
            || row.materialControllerRef !== -1
            || row.ancestorControllers.some((ref) => ref !== -1)
        )).length,
        billboardRenderedShapes: shapeRows.filter((row) => row.underBillboard).length,
        explicitStencilShapes: shapeRows.filter((row) => row.rawNifState.stencil !== null).length,
        missingStencilShapes: shapeRows.filter((row) => row.rawNifState.stencil === null).length,
        zBufferShapesWithFlags3Function3: shapeRows.filter((row) => (
          row.rawNifState.zBuffer?.flags === 3
            && row.rawNifState.zBuffer?.function === 3
        )).length,
      },
      geometryVerification: {
        matchedShapeCount: shapeRows.length,
        vertexCount: totalVertices,
        triangleCount: totalTriangles,
        positionValuesCompared: totalPositionValues,
        indexValuesCompared: totalIndexValues,
        maximumPositionAbsError,
        indexMismatchCount,
        exactVertexMatch: maximumPositionAbsError === 0,
        exactIndexMatch: indexMismatchCount === 0,
      },
      shapes: shapeRows,
    },
    contactProbe,
  };
}

function analyzeBinaryDescriptorBoundary(binary) {
  return {
    status: 'static-default-chain-closed-runtime-and-active-selection-open',
    functions: binary.functions,
    anchors: binary.anchors,
    rawStateTables: {
      cullTableC: binary.cullTable,
      zFunctionTable: binary.zFunctionTable,
      rawStateIds: {
        zWrite: 14,
        cull: 22,
        zFunc: 23,
        stencilEnable: 52,
        stencilFail: 53,
        stencilZFail: 54,
        stencilPass: 55,
        stencilTestFunction: 56,
        stencilReference: 57,
        stencilMask: 58,
      },
    },
    helperDescriptors: binary.descriptorRows,
    genericDescriptor: binary.genericDescriptor,
    specialDescriptor: binary.specialDescriptor,
    niStencilConstructorDefaults: binary.niStencilConstructorDefaults,
    derivedDefaultContract: {
      status: 'conditional-on-default-descriptor-path-runtime-selection-open',
      drawMode: 0,
      cullModeRaw: 2,
      cullModeD3d8Alias: 'D3DCULL_CW',
      cullEvidenceGrade: 'A-static-raw + B-api-alias',
      zEnableAllowedRaw: [1, 2],
      zEnableNonZero: true,
      zWriteRaw: 0,
      zFuncRaw: 8,
      zFuncD3d8Alias: 'D3DCMP_ALWAYS',
      zFuncEvidenceGrade: 'A-static-raw + B-api-alias',
      drawModeEvidenceGrade: 'A-static',
      zEnableEvidenceGrade: 'A-static-branch-domain',
    },
    d3d8AliasBoundary: binary.d3d8AliasBoundary,
    closedStaticClaims: [
      'FUN_00610620 descriptor flags drive ZWRITE raw 0x0e and ZFUNC raw 0x17; bit0 clear selects forced raw 8',
      'FUN_00611010 computes cull from tableC[selector + drawMode*2] and submits raw 0x16',
      'generic helper descriptor 0x00ec has flags bit0=0, bit1=0 and byte18=0',
      'NiStencilProperty constructor default drawMode is 0; raw visible NIF shapes in this probe set do not carry NiStencilProperty',
      'special helper descriptor +0x20c is flags 0x1243 and byte18 0x80',
    ],
    openRuntimeClaims: [
      'active property/descriptor selection across object property chains and missing-stencil fallback',
      'exact ZENABLE branch value 1 versus 2 and D3D8 device semantics',
      'downstream handling of special descriptor byte18=0x80 and descriptor tail bytes +0x19..+0x1b',
      'live D3D8 setter capture, GPU rasterization, stencil/depth outcome and pixel parity',
      'original-client parent mount and pivot semantics at runtime',
      'current Web runtime consumption/migration of raw NIF state',
    ],
  };
}

function buildMountStateDocument(assetResults, binaryBoundary) {
  const probes = assetResults.map((entry) => entry.contactProbe);
  const assets = assetResults.map((entry) => entry.asset);
  return {
    artifact: 'probe-mount-state-matrix',
    schema: OUTPUT_SCHEMAS['probe-mount-state-matrix.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Rebuild five probe parent chains and all 98 rendered shapes from original GRS/NIF/GOB bytes, compare every mounted vertex and triangle index with the current exported meshes, and freeze raw-state/controller census without authorizing product mutation.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'A-static',
    corrections: [
      {
        id: 'E192-C01',
        issue:
          'Prior shorthand attributed group-el-well02 contact component to /el_curtain01.NIF.',
        corrected:
          'Probe 399:z303:400 contact primitive c03-l0-p0041 belongs to GOB component 3, type 3 id 225, /el_curtain.NIF, shape block 38.',
      },
    ],
    summary: {
      probes: probes.length,
      assets: assets.length,
      distinctNifEntries: [...new Set(
        assets.flatMap((asset) => asset.entries.map((entry) => entry.entryName)),
      )].length,
      blocks: assets.reduce((sum, asset) => sum + asset.census.blockCount, 0),
      traversedShapes: assets.reduce(
        (sum, asset) => sum + asset.census.traversedShapeCount,
        0,
      ),
      renderedShapes: assets.reduce(
        (sum, asset) => sum + asset.census.visibleRenderedShapeCount,
        0,
      ),
      vertices: assets.reduce(
        (sum, asset) => sum + asset.geometryVerification.vertexCount,
        0,
      ),
      triangles: assets.reduce(
        (sum, asset) => sum + asset.geometryVerification.triangleCount,
        0,
      ),
      exactVertexMatchedShapes: assets.reduce(
        (sum, asset) => sum
          + asset.shapes.filter((shape) => shape.exactGeometryMatch.positions).length,
        0,
      ),
      exactIndexMatchedShapes: assets.reduce(
        (sum, asset) => sum
          + asset.shapes.filter((shape) => shape.exactGeometryMatch.indices).length,
        0,
      ),
      explicitStencilShapes: assets.reduce(
        (sum, asset) => sum + asset.census.explicitStencilShapes,
        0,
      ),
      missingStencilShapes: assets.reduce(
        (sum, asset) => sum + asset.census.missingStencilShapes,
        0,
      ),
      zBufferFlags3Function3Shapes: assets.reduce(
        (sum, asset) => sum + asset.census.zBufferShapesWithFlags3Function3,
        0,
      ),
      controllerBackedRenderedShapes: assets.reduce(
        (sum, asset) => sum + asset.census.controllerBackedRenderedShapes,
        0,
      ),
      billboardRenderedShapes: assets.reduce(
        (sum, asset) => sum + asset.census.billboardRenderedShapes,
        0,
      ),
      maximumPositionAbsError: Math.max(
        0,
        ...assets.map((asset) => asset.geometryVerification.maximumPositionAbsError),
      ),
      indexMismatchCount: assets.reduce(
        (sum, asset) => sum + asset.geometryVerification.indexMismatchCount,
        0,
      ),
    },
    rawStateBoundary: {
      renderedShapeRawState: {
        stencil: 'preserved-null-no-default',
        zBuffer: 'preserved-block1-flags3-function3',
      },
      descriptorBoundaryStatus: binaryBoundary.status,
    },
    assets,
    probes,
  };
}

function buildDescriptorDocument(assetResults, binary, w072Report) {
  const probes = assetResults.map((entry) => entry.contactProbe);
  const summary = {
    probes: probes.length,
    rawVisibleShapes: assetResults.reduce(
      (sum, entry) => sum + entry.asset.shapes.length,
      0,
    ),
    explicitStencilShapes: 0,
    missingStencilShapes: assetResults.reduce(
      (sum, entry) => sum + entry.asset.shapes.length,
      0,
    ),
    zBufferShapes: assetResults.reduce(
      (sum, entry) => sum + entry.asset.shapes.length,
      0,
    ),
    exactMountedShapes: assetResults.reduce(
      (sum, entry) => sum + entry.asset.shapes.length,
      0,
    ),
    webCullNoneProbes: probes.filter((probe) => (
      probe.webObserved.drawStates.cullFaceEnabled.every((value) => value === false)
    )).length,
    webDepthTestTrueProbes: probes.filter((probe) => (
      probe.webObserved.drawStates.depthTestEnabled.every((value) => value === true)
    )).length,
    webDepthMaskTrueProbes: probes.filter((probe) => (
      probe.webObserved.drawStates.depthMask.every((value) => value === true)
    )).length,
    webDepthFuncLequalProbes: probes.filter((probe) => (
      probe.webObserved.drawStates.depthFunc.every((value) => value === 515)
    )).length,
    webStencilFalseProbes: probes.filter((probe) => (
      probe.webObserved.drawStates.stencilTestEnabled.every((value) => value === false)
    )).length,
    runtimeClaimsClosed: 0,
  };
  return {
    artifact: 'descriptor-boundary-contract',
    schema: OUTPUT_SCHEMAS['descriptor-boundary-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Bind the five W072 probe raw-NIF state observations to the pinned E182 binary anchors, tableC, default descriptor path, D3D8 alias boundary and unresolved active-descriptor/runtime dimensions.',
    status: 'static-default-chain-crosschecked-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    staticEvidenceGrade: 'A-static + B-api-alias',
    runtimeEvidenceGrade: 'C/open',
    binary: analyzeBinaryDescriptorBoundary(binary),
    rawNifProbeCensus: {
      allRenderedShapesHaveNoStencilProperty: true,
      allRenderedShapesHaveZBufferBlock1Flags3Function3: true,
      allRenderedShapesHaveNoControllerOrBillboard: true,
      note:
        'The raw shapes carry no NiStencilProperty; that absence must not be replaced by an assumed runtime default descriptor before active-chain selection is captured.',
    },
    currentWebObserved: {
      sourceReport:
        'gayax-web/output/forward-rf-w072-building-penetration-browser-qa/report.json',
      reportSchema: w072Report.schema,
      drawStateByProbe: probes.map((probe) => ({
        probeId: probe.probeId,
        drawStates: probe.webObserved.drawStates,
        bestMatrixMaxAbsError: probe.webObserved.bestMatrixMaxAbsError,
      })),
      interpretation: {
        cull: 'web-observed cullFaceEnabled=false (no culling); original derived default raw 2 aliases to D3DCULL_CW at B grade, but active descriptor/runtime selection remains open',
        depth: 'web-observed depthTestEnabled=true/depthMask=true/LEQUAL(515); original default-derived nonzero ZENABLE mirrors test-on only coarsely, while ZWRITE raw 0 and ZFUNC raw 8 remain conditional on the active descriptor path',
        stencil: 'web-observed stencilTestEnabled=false; raw NIF stencil is null, so runtime fallback/default use is not proven',
        productActionAuthorized: false,
      },
      rawVsWebGapDisposition: probes.map((probe) => ({
        probeId: probe.probeId,
        parentMountExact: true,
        rawNifStatePreservedInFreshExport:
          probe.freshRawNifStateSummary.missingStencilPrimitives
            === assetResults.find((entry) => entry.contactProbe.probeId === probe.probeId).asset.shapes.length,
        runtimePackageContainsRawState: probe.runtimeRawNifStateSchema === 1,
        originalRuntimeParityClaimed: false,
        confirmedOriginalDefect: false,
        productChangesAuthorized: false,
      })),
    },
    evidenceGrades: {
      A_static: [
        'five original GRS/NIF/GOB parent-chain mounts and 98 mounted shape geometries',
        'raw property/controller/billboard census for all rendered shapes',
        'binary function hashes, tableC writes, zFunctionTable writes, generic/special descriptor rows and byte anchors',
      ],
      B_api_alias: [
        'raw cull 2 -> D3DCULL_CW and raw zFunction 8 -> D3DCMP_ALWAYS',
      ],
      C_open: [
        'active descriptor selection and missing-stencil fallback',
        'runtime ZENABLE 1 versus 2, D3D8 device state and pixel parity',
        'special descriptor byte18=0x80 downstream handling',
        'original runtime parent/pivot and collision semantics',
      ],
    },
    summary,
  };
}

const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E192-R01',
    status: 'open',
    boundary:
      'Active property/descriptor selection, especially fallback when raw NIF has no NiStencilProperty.',
  }),
  Object.freeze({
    id: 'E192-R02',
    status: 'open',
    boundary:
      'Exact ZENABLE 1-versus-2 branch, ZWRITE/ZFUNC device behavior and D3D8 type/state capture.',
  }),
  Object.freeze({
    id: 'E192-R03',
    status: 'open',
    boundary:
      'Special helper descriptor +0x20c byte18=0x80 and +0x19..+0x1b downstream consumption.',
  }),
  Object.freeze({
    id: 'E192-R04',
    status: 'open',
    boundary:
      'Original-client live draw-state, GPU rasterization, pixel/ray parity and same-camera adjudication.',
  }),
  Object.freeze({
    id: 'E192-R05',
    status: 'open',
    boundary:
      'Original runtime parent mount, pivot and collision semantics beyond byte-exact static transform replay.',
  }),
  Object.freeze({
    id: 'E192-R06',
    status: 'open',
    boundary:
      'Current runtime package lacks rawNifState; product consumer migration and versioned rollback remain unapproved.',
  }),
]);

function buildImplementationDocument(assetResults, mountDocument) {
  return {
    artifact: 'implementation-contract',
    schema: OUTPUT_SCHEMAS['implementation-contract.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Translate E192 static proof into bounded implementation requirements, acceptance gates, open runtime capture requirements and fail-closed rollback rules without modifying product behavior.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    closedStaticQuestions: [
      'Do the five probe contact primitives map to the correct original GOB/NIF component and shape block?',
      'Does the current exported mesh preserve exact float32 mounted vertices and triangle indices for all 98 rendered shapes?',
      'Do all target rendered shapes carry no stencil property, uniform ZBuffer block 1 flags 3 function 3, no controllers and no billboard?',
      'Are the E182 binary functions, tableC/zFunctionTable, generic descriptor, special descriptor and default-path anchors stable?',
      'What exactly remains open before original runtime cull/depth/stencil parity or product mutation can be claimed?',
    ],
    implementationRequirements: [
      {
        id: 'E192-I01',
        status: 'static-contract-closed',
        requirement:
          'Treat GOB/NIF parent chain composition and exported mounted geometry as frozen source evidence for the five probes and all 98 rendered shapes.',
        acceptance:
          'Independent GRS/NIF/GOB reconstruction matches every current model float32 position and triangle index with zero mismatch.',
        failureFallback:
          'Any byte, matrix, vertex or index drift fails E192 readback before writes; retain current runtime assets and do not regenerate geometry.',
      },
      {
        id: 'E192-I02',
        status: 'static-contract-closed',
        requirement:
          'Keep raw stencil presence/null and ZBuffer fields per shape; never default a missing NiStencilProperty into an asserted original runtime state.',
        acceptance:
          'Census reports 98 missing-stencil and 98 ZBuffer(1,3,3) rendered shapes with feature/version provenance.',
        failureFallback:
          'If raw-state census changes, freeze artifact and re-open issue before any consumer change.',
      },
      {
        id: 'E192-I03',
        status: 'required-before-product-change',
        requirement:
          'Capture original-client active descriptor/property-list selection for the five contact draws, including whether missing stencil selects a default path.',
        acceptance:
          'Per-probe original trace names the active property/descriptor source and records generated cull/Z/stencil raw states.',
        failureFallback:
          'Without live active-chain capture, keep E192-R01/R04 open and do not alter Web cull/depth/stencil defaults.',
      },
      {
        id: 'E192-I04',
        status: 'required-before-product-change',
        requirement:
          'Capture original ZENABLE branch, descriptor byte18=0x80 handling and live D3D8 device values before implementing derived cull/depth/stencil parity.',
        acceptance:
          'Same-fault/same-camera original trace resolves raw 1-vs-2 ZENABLE, byte18 downstream path, cull and depth/stencil values, then compares pixels/ray attribution with Web.',
        failureFallback:
          'If runtime capture is unavailable or contradictory, retain static contract only and do not claim 1:1 parity.',
      },
      {
        id: 'E192-I05',
        status: 'required-before-product-change',
        requirement:
          'Verify original runtime parent mount/pivot/collision semantics for the five contact probes before changing placement, terrain anchoring or collision.',
        acceptance:
          'Original runtime matrix/contact evidence agrees with or explicitly supersedes static parent-chain result; any product fix names exact asset/component/shape and rollback.',
        failureFallback:
          'Do not terrain-reanchor, deform or move assets solely because current Web visibly intersects terrain.',
      },
      {
        id: 'E192-I06',
        status: 'required-before-product-change',
        requirement:
          'Preserve E192 raw state through product export and consumer changes in a separate versioned forward change.',
        acceptance:
          'Fresh export retains rawNifState and renderer consumes explicit contract; version ledger maps feature/fix, regression matrix and rollback.',
        failureFallback:
          'If export/consumer acceptance fails, restore prior asset bundle and behavior; E192 verifier must remain independent.',
      },
    ],
    runtimeCapturePlan: [
      {
        order: 1,
        target:
          'Instrument or trace active property/descriptor selection in FUN_00608900/FUN_00611e00/FUN_00610620/FUN_00611010 for each W072 contact draw.',
      },
      {
        order: 2,
        target:
          'Capture effective raw states 0x0e,0x16,0x17,0x34..0x3a and live D3D8 device state at the target draw.',
      },
      {
        order: 3,
        target:
          'Capture original parent-world matrix and terrain/collision contact for each five probe instance.',
      },
      {
        order: 4,
        target:
          'Render same-camera original/Web frames; compare draw attribution, pixel delta and geometry/terrain contact.',
      },
    ],
    residuals: RESIDUALS.map((row) => ({ ...row })),
    residualSummary: {
      total: RESIDUALS.length,
      open: RESIDUALS.length,
      closedThisRound: 0,
      ids: RESIDUALS.map((row) => row.id),
    },
    failureResolution: [
      {
        condition: 'input pin bytes/lines/SHA mismatch',
        action: 'exit 1 before write; preserve current output directory unchanged',
      },
      {
        condition: 'NIF/GOB/GRS mapping, parent-chain or mounted geometry mismatch',
        action: 'exit 1; no product mutation; root re-audits archive/source drift',
      },
      {
        condition: 'output directory missing, extra, non-regular or content mismatch on verify',
        action: 'exit 1; no automatic overwrite in readback mode',
      },
      {
        condition: 'original runtime capture unavailable',
        action: 'keep E192-R01..R06 open; static findings remain evidence only',
      },
      {
        condition: 'runtime disproves static-derived cull/depth/stencil behavior',
        action: 'open separate versioned forward change with per-asset rollback after evidence review',
      },
    ],
    failureResolutionSummary: {
      failClosedBeforeWrite: true,
      productMutationInThisRound: false,
      staticReviewRequiredOnDrift: true,
      runtimeUnavailableDisposition: 'keep-open-no-product-change',
    },
    dependencyOrder: [
      'freeze E192 raw archive, parent mount and state contract',
      'obtain active descriptor and live D3D8 runtime trace for five probes',
      'resolve ZENABLE and byte18=0x80 semantics',
      'capture original runtime parent/pivot/collision and same-camera frames',
      'authorize separate versioned export/consumer change and rollback',
    ],
    prohibitedClaims: [
      'current Web cull/depth/stencil rendering is original parity',
      'missing NiStencilProperty proves a specific runtime fallback',
      'raw cull 2 is a confirmed runtime device value without live capture',
      'raw ZENABLE 1 and 2 are indistinguishable at runtime',
      'descriptor byte18=0x80 is proven valid or invalid downstream',
      'static parent mount proves runtime collision or visibility correctness',
      'visible terrain intersection proves an original asset defect or authorizes geometry edits',
      'E192 modifies product code, release version or issue state',
    ],
    acceptanceCommands: [
      'node --check gayax-web/scripts/verify-e192-building-render-state-static.mjs',
      'node --check gayax-web/test/e192-building-render-state-static.test.js',
      'node gayax-web/scripts/verify-e192-building-render-state-static.mjs --write',
      'node gayax-web/scripts/verify-e192-building-render-state-static.mjs --verify',
      'node gayax-web/scripts/verify-e192-building-render-state-static.mjs',
      'node --test gayax-web/test/e192-building-render-state-static.test.js',
    ],
    totals: {
      probes: mountDocument.summary.probes,
      renderedShapes: mountDocument.summary.renderedShapes,
      vertices: mountDocument.summary.vertices,
      triangles: mountDocument.summary.triangles,
      implementationRequirements: 6,
      openResiduals: RESIDUALS.length,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

function buildEvidenceDocument({
  pinnedInputs,
  mountDocument,
  descriptorDocument,
  implementationDocument,
}) {
  return {
    artifact: 'evidence',
    schema: OUTPUT_SCHEMAS['evidence.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Close the static E192 parent-mount and raw NIF render-state boundary for five W072 contact probes, while keeping active descriptor selection, runtime D3D8/GPU behavior and product migration open.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    evidenceGradeBreakdown: {
      parentMountAndRawNifCensus: 'A-static',
      binaryDefaultPathAndTables: 'A-static',
      d3d8EnumAliases: 'B-api-alias',
      runtimeAndPixelParity: 'C-open',
    },
    readonlyBoundary: { ...READONLY_BOUNDARY },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    inputPins: pinnedInputs,
    correction: mountDocument.corrections[0],
    closureSummary: {
      staticQuestionsClosed:
        implementationDocument.closedStaticQuestions.length,
      implementationRequirements:
        implementationDocument.implementationRequirements.length,
      openResiduals: implementationDocument.residualSummary.open,
      rawActiveDescriptorSelectionClosed: false,
      runtimeD3d8OrGpuParityClosed: false,
      productChangesAuthorized: false,
      issueClosureRecommended: false,
    },
    rawNifStateSummary: descriptorDocument.rawNifProbeCensus,
    binaryContractSummary: descriptorDocument.binary.derivedDefaultContract,
    webObservedSummary: descriptorDocument.currentWebObserved.interpretation,
    totals: {
      inputPins: pinnedInputs.length,
      probes: mountDocument.summary.probes,
      assets: mountDocument.summary.assets,
      distinctNifEntries: mountDocument.summary.distinctNifEntries,
      nifBlocks: mountDocument.summary.blocks,
      traversedShapes: mountDocument.summary.traversedShapes,
      renderedShapes: mountDocument.summary.renderedShapes,
      vertices: mountDocument.summary.vertices,
      triangles: mountDocument.summary.triangles,
      exactVertexMatchedShapes: mountDocument.summary.exactVertexMatchedShapes,
      exactIndexMatchedShapes: mountDocument.summary.exactIndexMatchedShapes,
      explicitStencilShapes: mountDocument.summary.explicitStencilShapes,
      missingStencilShapes: mountDocument.summary.missingStencilShapes,
      zBufferFlags3Function3Shapes:
        mountDocument.summary.zBufferFlags3Function3Shapes,
      controllerBackedRenderedShapes:
        mountDocument.summary.controllerBackedRenderedShapes,
      billboardRenderedShapes:
        mountDocument.summary.billboardRenderedShapes,
      binaryFunctionsPinned: descriptorDocument.binary.functions.length,
      binaryAnchorsChecked: descriptorDocument.binary.anchors.length,
      implementationRequirements:
        implementationDocument.implementationRequirements.length,
      openResiduals: implementationDocument.residualSummary.open,
      runtimeClaimsClosed: descriptorDocument.summary.runtimeClaimsClosed,
    },
    openResidualIds: [...implementationDocument.residuals.map((row) => row.id)],
    failureResolutionSummary:
      implementationDocument.failureResolutionSummary,
  };
}

function artifactIdentity(logicalPath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: logicalPath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function buildManifest({
  contentBuffers,
  totals,
  pins,
}) {
  const files = Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => [
      name,
      {
        bytes: contentBuffers[name].length,
        lines: lineCount(contentBuffers[name].toString('utf8')),
        sha256: sha256(contentBuffers[name]),
        kind: 'content-json',
      },
    ]),
  );
  return {
    artifact: 'manifest',
    schema: OUTPUT_SCHEMAS['manifest.json'],
    schemaVersion: SCHEMA_VERSION,
    evidenceId: ROUND.evidenceId,
    parentEvidenceIds: [...ROUND.parentEvidenceIds],
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    generatedAt: GENERATED_AT,
    purpose:
      'Bind the four E192 non-manifest artifacts by byte count, physical line count and SHA-256 while excluding this manifest hash from itself.',
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    evidenceGrade: 'C',
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    hashAlgorithm: 'sha256',
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    expectedFiles: [...OUTPUT_NAMES],
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    files,
    inputPinCount: pins.length,
    assertions: {
      passed: 10,
      failed: 0,
      total: 10,
      ids: [
        'inputs-pinned',
        'five-probes-present',
        'five-assets-present',
        'all-visible-shapes-rebuilt',
        'exact-vertices',
        'exact-indices',
        'raw-state-census',
        'binary-anchors',
        'runtime-boundary-open',
        'manifest-self-excluded',
      ],
    },
    totals,
  };
}

export function buildArtifacts({ rootDirectory = REPO_ROOT } = {}) {
  const pinnedInputs = verifyPinnedFiles(rootDirectory);
  const binary = analyzeBinaryContract(rootDirectory);
  const w072Report = analyzeW072Report(rootDirectory);
  const keyStream = createKeyStream();
  const archiveCache = new Map();
  const objectTable = parseObjectTable(rootDirectory);
  const assetResults = ASSET_SPECS.map((spec) => analyzeAsset({
    rootDirectory,
    spec,
    keyStream,
    archiveCache,
    objectTable,
    w072Report,
  }));
  const descriptorDocument = buildDescriptorDocument(
    assetResults,
    binary,
    w072Report,
  );
  const mountDocument = buildMountStateDocument(
    assetResults,
    descriptorDocument.binary,
  );
  const implementationDocument = buildImplementationDocument(
    assetResults,
    mountDocument,
  );
  const evidenceDocument = buildEvidenceDocument({
    pinnedInputs,
    mountDocument,
    descriptorDocument,
    implementationDocument,
  });
  const documents = {
    'evidence.json': evidenceDocument,
    'probe-mount-state-matrix.json': mountDocument,
    'descriptor-boundary-contract.json': descriptorDocument,
    'implementation-contract.json': implementationDocument,
  };
  const contentBuffers = Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => [
      name,
      Buffer.from(stableJson(documents[name]), 'utf8'),
    ]),
  );
  const totals = evidenceDocument.totals;
  const manifest = buildManifest({
    contentBuffers,
    totals,
    pins: pinnedInputs,
  });
  const expectedTexts = {
    ...Object.fromEntries(
      CONTENT_OUTPUT_NAMES.map((name) => [
        name,
        contentBuffers[name].toString('utf8'),
      ]),
    ),
    'manifest.json': stableJson(manifest),
  };
  const expectedBuffers = {
    ...contentBuffers,
    'manifest.json': Buffer.from(expectedTexts['manifest.json'], 'utf8'),
  };
  for (const [name, text] of Object.entries(expectedTexts)) {
    assertNoSecretPatterns(text, name);
  }
  return {
    documents: {
      ...documents,
      'manifest.json': manifest,
    },
    expectedTexts,
    expectedBuffers,
    totals,
    invariants: {
      assertions: manifest.assertions,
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
    throw new E192Error(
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
    throw new E192Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E192Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E192Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E192Error(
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
    throw new E192Error('output-content-mismatch', JSON.stringify(mismatches));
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
  const stagePrefix = '.gayax-e192-stage-';
  const backupPrefix = `${outputBaseName}.gayax-e192-backup-`;
  fs.mkdirSync(parentDirectory, { recursive: true });
  const stageDirectory = fs.mkdtempSync(
    path.join(parentDirectory, stagePrefix),
  );
  const backupDirectory = uniqueSiblingPath(
    parentDirectory,
    outputBaseName,
    '.gayax-e192-backup-',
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
  throw new E192Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E192_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E192_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E192Error('readback-incomplete', JSON.stringify(initialShape));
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
    if (error instanceof E192Error) {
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
