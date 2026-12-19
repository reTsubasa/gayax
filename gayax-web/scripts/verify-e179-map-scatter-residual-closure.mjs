#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e179-map-scatter-residual-closure',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-163-RR-07-U06-RR-07-U03-RR-06-U06-E179-map-scatter-residual-static-closure.md';
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e179-map-scatter-residual-closure';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'instance-matrix.json',
  'scatter-resource-contract.json',
  'join-specials-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e179.evidence.v1',
  'instance-matrix.json': 'gayax.e179.instance-matrix.v1',
  'scatter-resource-contract.json': 'gayax.e179.scatter-resource-contract.v1',
  'join-specials-contract.json': 'gayax.e179.join-specials-contract.v1',
  'implementation-contract.json': 'gayax.e179.implementation-contract.v1',
  'manifest.json': 'gayax.e179.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E179',
  parentEvidenceIds: Object.freeze(['E142', 'E135', 'E88', 'E177']),
  round: 163,
  issue: 174,
  date: '2026-12-20',
  routeKey: 'RR-07-U06+RR-07-U03+RR-06-U06',
  routeIds: Object.freeze(['RR-07-U06', 'RR-07-U03', 'RR-06-U06']),
  status: 'static-closure-complete-runtime-residuals-open',
  title: 'E179 map scatter type4 residual static closure',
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
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E179Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E179Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const hex = (value) => Number(value).toString(16).padStart(8, '0');
export const lineCount = (text) => {
  if (text.length === 0) return 0;
  const normalized = text.endsWith('\r\n')
    ? text.slice(0, -2)
    : text.endsWith('\n')
      ? text.slice(0, -1)
      : text;
  return normalized.split(/\r?\n/u).length;
};
export const rawLineCount = (text) => (
  text.length === 0 ? 0 : text.split(/\r?\n/u).length
);

function requireCondition(condition, code, message) {
  if (!condition) throw new E179Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    const match = pattern.exec(text);
    if (match) {
      throw new E179Error('secret-pattern-detected', `${label}: ${pattern}`);
    }
  }
}

const TOB_FILE_PINS = Object.freeze([
  Object.freeze({
    id: 'tob-z100',
    path: 'gayax-web/imports/gayax-client/map/tob/z100.tob',
    bytes: 640,
    sha256: 'd4e3dfbfaad8274a99c581fcbf7cb0ead8f65f9e7851adf18614fc48a1ea7748',
    role: 'raw-tob-modern-z100-type4-controls-and-unresolved',
  }),
  Object.freeze({
    id: 'tob-z120',
    path: 'gayax-web/imports/gayax-client/map/tob/z120.tob',
    bytes: 13952,
    sha256: 'a626afd891882addd99059770516b002eac1273d6a2cdfc9bcad886bfbddc534',
    role: 'raw-tob-active-interior-z120',
  }),
  Object.freeze({
    id: 'tob-z121',
    path: 'gayax-web/imports/gayax-client/map/tob/z121.tob',
    bytes: 6528,
    sha256: '55be8a6f63adf40f89bb87ae392d220f84d16296e4ac9e8a4cfdd6b99c2e1a4d',
    role: 'raw-tob-active-interior-z121',
  }),
  Object.freeze({
    id: 'tob-z221',
    path: 'gayax-web/imports/gayax-client/map/tob/z221.tob',
    bytes: 4064,
    sha256: 'e4479673ef5c26f557006599a49db92266bc9de6e62bd48f3f12500fe7addcae',
    role: 'raw-tob-active-interior-z221',
  }),
  Object.freeze({
    id: 'tob-z321',
    path: 'gayax-web/imports/gayax-client/map/tob/z321.tob',
    bytes: 6944,
    sha256: '7a5ee400fe45ee5b626ffe74f7b4707218161701d7e9a03866d90d38af77f27b',
    role: 'raw-tob-active-interior-z321',
  }),
]);

const ORIGINAL_ARCHIVE_PINS = Object.freeze([
  Object.freeze({
    id: 'specials-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
    bytes: 25584414,
    sha256: '2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2',
    role: 'original-specials-nif-and-table-archive',
  }),
  Object.freeze({
    id: 'specials-dds-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_dds.grs',
    bytes: 16400597,
    sha256: 'cdf3abff6b319522380a5c0f59d261509473ac0b7be958f65ae0ed1df0ea580b',
    role: 'original-specials-dds-archive',
  }),
  Object.freeze({
    id: 'specials-png-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_png.grs',
    bytes: 13194613,
    sha256: '9ed989077d770d97ca34dd94182fbd0f05fd1bac7d539e828f69496b9507157e',
    role: 'original-specials-png-archive',
  }),
]);

const WORKSPACE_DATA_PINS = Object.freeze([
  Object.freeze({
    id: 'environment-json',
    path: 'gayax-web/imports/gayax-environment.json',
    bytes: 61480786,
    sha256: 'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
    role: 'derived-environment-layout-and-export-map',
  }),
  Object.freeze({
    id: 'environment-manifest',
    path: 'gayax-web/imports/gayax-environment.manifest.json',
    bytes: 44933,
    sha256: '5aad54bb2050e6c609b213df734e3b112e623dbbe958635a249e006004914e87',
    role: 'environment-export-manifest',
  }),
  Object.freeze({
    id: 'specials-text',
    path: 'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    bytes: 2706,
    sha256: 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
    role: 'imported-specials-table-bytes',
  }),
  Object.freeze({
    id: 'objects-json',
    path: 'gayax-web/imports/gayax-objects.json',
    bytes: 15076639,
    sha256: '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
    role: 'legacy-object-objectspawn-spawngroup-join-input',
  }),
  Object.freeze({
    id: 'objects-manifest',
    path: 'gayax-web/imports/gayax-objects.manifest.json',
    bytes: 16653,
    sha256: '0182eb7ad72156739c09a10e399043be5f71fef86b0c764c0ce4d5850bd27cc9',
    role: 'objects-export-manifest',
  }),
]);

const UPSTREAM_EVIDENCE_PINS = Object.freeze([
  Object.freeze({
    id: 'e135-evidence',
    path: 'gayax-web/output/reverse-e135-zone-ownership-closure/evidence.json',
    bytes: 361154,
    sha256: '25227a1c620a060828e4289ab1ef0c6d3a49bf3a44ed475ea324d2536a390c27',
    role: 'e135-zone-ownership-evidence',
  }),
  Object.freeze({
    id: 'e135-matrix',
    path: 'gayax-web/output/reverse-e135-zone-ownership-closure/zone-ownership-matrix.json',
    bytes: 394855,
    sha256: '727b12fc03a1e401faf9d398be2a5e1a3c3271cca04881f1bff87f0787849e86',
    role: 'e135-zone-ownership-matrix',
  }),
  Object.freeze({
    id: 'e142-contract',
    path: 'gayax-web/output/reverse-e142-map-grounding-source-attribution/binary-source-geometry-contract.json',
    bytes: 41345,
    sha256: '46ca8e0ba78dc476169a3e1192d754f9ffe2ca0fac7c24fb78e4f1206299feb5',
    role: 'e142-binary-source-geometry-contract',
  }),
  Object.freeze({
    id: 'e142-evidence',
    path: 'gayax-web/output/reverse-e142-map-grounding-source-attribution/evidence.json',
    bytes: 1744551,
    sha256: '37c0137a48a7564730f8f8306a9f766dfd6b4f12374bbff7283abb4b659b4f08',
    role: 'e142-source-attribution-evidence',
  }),
  Object.freeze({
    id: 'e88-evidence',
    path: 'gayax-web/output/reverse-e88-map-object-join/evidence.json',
    bytes: 256152,
    sha256: '1d91a8655e7cdae4af5d9318eb1fc9c2e1cb69badb760ec722bc3ccf8012c0f6',
    role: 'e88-frozen-map-object-join-evidence',
  }),
  Object.freeze({
    id: 'e88-object-spawn-join',
    path: 'gayax-web/output/reverse-e88-map-object-join/object-spawn-join.json',
    bytes: 1995495,
    sha256: 'e5c311dcce02865479ee844750596b344c9604d44f76716e09de912174b6ab7b',
    role: 'e88-object-spawn-join-artifact',
  }),
  Object.freeze({
    id: 'e88-tob-type4-join',
    path: 'gayax-web/output/reverse-e88-map-object-join/tob-type4-join.json',
    bytes: 1126767,
    sha256: 'e056fab1f13e1b6030ae8c2e5fb9ba47afb067a030b293a13753474031707700',
    role: 'e88-tob-type4-join-artifact',
  }),
  Object.freeze({
    id: 'e88-verifier',
    path: 'gayax-web/scripts/verify-map-object-join.mjs',
    bytes: 183328,
    sha256: '0f8f388393d0f9ecccd58c2ee18ad7eb5ee1fa5dad554b757155b508eb319aab',
    role: 'e88-static-verifier-source',
  }),
  Object.freeze({
    id: 'e177-tsv',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
    bytes: 21597,
    sha256: '6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef',
    role: 'e177-frozen-readonly-mysql-capture',
  }),
  Object.freeze({
    id: 'e177-qst-input',
    path: 'gayax-web/output/reverse-e177-runtime-residual-a/qst-db-replay-input.json',
    bytes: 67781,
    sha256: '2e95b47b3636590ba1a6f7b60f5c10e088906fd45b4af02f72ea870dea341781',
    role: 'e177-normalized-qst-db-input',
  }),
]);

const SOURCE_AND_DECOMP_PINS = Object.freeze([
  Object.freeze({
    id: 'grs-parser',
    path: 'gayax-web/scripts/grs.js',
    bytes: 5958,
    sha256: '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
    role: 'double-xor-grs-decoder',
  }),
  Object.freeze({
    id: 'environment-layout-source',
    path: 'gayax-web/src/environment-layout.js',
    bytes: 82187,
    sha256: '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
    role: 'current-web-tob-scatter-transform-source',
  }),
  Object.freeze({
    id: 'dec-specials-parser',
    path: 'gayax-web/output/rea-buildings/functions/0x578440.c',
    bytes: 3719,
    sha256: '043bead0bfb9e89b86ec0a34c7aa4d66f5bc25a1d5f06c253660f725cd92b8f6',
    role: 'decompiled-specials-text-parser',
  }),
  Object.freeze({
    id: 'dec-specials-bootstrap',
    path: 'gayax-web/output/rea-buildings/functions/0x578720.c',
    bytes: 20688,
    sha256: '7a130e09aaa6b9be44bb25be4ab0364d33e3a371c723fc19e1229e25e1a21d92',
    role: 'decompiled-tob-table-bootstrap',
  }),
  Object.freeze({
    id: 'dec-dispatcher-a',
    path: 'gayax-web/output/rea-type-dispatch/functions/0x584fd0.c',
    bytes: 14825,
    sha256: '73e86665e61bf4c24cda5ca3b7eb0883fb7834499d6bab3d31202bc2c8b54463',
    role: 'decompiled-loader-a-type4-dispatcher',
  }),
  Object.freeze({
    id: 'dec-specials-a',
    path: 'gayax-web/output/rea-building-loaders/functions/0x5823b0.c',
    bytes: 4704,
    sha256: '9e0a7cfc71c14fc252ff249098e764a2e9d9cdd94ae38e910195b994fc1423ad',
    role: 'decompiled-type4-resource-loader-a',
  }),
  Object.freeze({
    id: 'dec-loader-a',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582f90.c',
    bytes: 4624,
    sha256: '2503a974fe39d27a05dfe404af4cc11b50be224152d316ec9e58a598368b588d',
    role: 'decompiled-ordinary-tob-loader-a',
  }),
  Object.freeze({
    id: 'dec-transform',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582ed0.c',
    bytes: 3051,
    sha256: 'd698430df29b805890194e149b6174d4b307cb78003478f9768e9ecfd801f29e',
    role: 'decompiled-tob-transform-composer',
  }),
  Object.freeze({
    id: 'dec-loader-b',
    path: 'gayax-web/output/rea-spawn/functions/0x583220.c',
    bytes: 3818,
    sha256: '02a7401b7b1c12b7db390bc2cfe6730061bfb4cb3ad16357d730d4025581ee93',
    role: 'decompiled-ordinary-tob-loader-b',
  }),
  Object.freeze({
    id: 'dec-specials-b',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-factories/functions/0x5843f0.c',
    bytes: 5588,
    sha256: '46ad64718d20374e6ae5d1e3b6e380bc546aae882159f68bca13d9b3991c53a9',
    role: 'decompiled-type4-resource-loader-b',
  }),
  Object.freeze({
    id: 'dec-tob-reader',
    path: 'gayax-web/output/rea-tob-loaders/functions/0x57cfb0.c',
    bytes: 7119,
    sha256: '73d7f8dae361a26138b7d62f586a49bd6d98f130b110b08fbc7477724c0d3f1f',
    role: 'decompiled-tob-reader-and-loader-a-caller',
  }),
  Object.freeze({
    id: 'dec-tob-run1',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f980.c',
    bytes: 12086,
    sha256: '0ddd2ea2a7ab2f09b201c513c00a708dfb620c8aa8bfa02cfe55c5ac8910ef9b',
    role: 'decompiled-tob-run-reader',
  }),
  Object.freeze({
    id: 'dec-tob-run2',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-init/functions/0x56ee20.c',
    bytes: 2994,
    sha256: 'cc727f20040fbe939f7f4a45e04c610103f9812e9d6f0841250202605c0a35fa',
    role: 'decompiled-tob-raw-coordinate-consumer',
  }),
]);

const ASSET_EXPORT_PINS = Object.freeze([
  Object.freeze({
    id: 'mesh-special-ge-head',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-head.json',
    bytes: 84407,
    sha256: '26804a8be9f8f51f5bd7537c2496741b88294290b5f2c7bc3610fb9896536e2d',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-horn',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-horn.json',
    bytes: 12499,
    sha256: 'fed78c59267d9a2c71b8673d24f74207bfd51c6306d4ddc89704916f5165ab7b',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-bearskin',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-bearskin.json',
    bytes: 11686,
    sha256: '32b1c02b99e085d9c33a3266352adc97243428a147117258efda4f8c94a76658',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-lionskin02',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-lionskin02.json',
    bytes: 19340,
    sha256: 'ba9bae29a9f3ce04886cf915279e5596a80842d2efd7af9efc81e0b1f26001f0',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-wolfskin02',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-wolfskin02.json',
    bytes: 20648,
    sha256: 'eb510239b8a855ae055ff293615ad3ac502ce1fa27f2fb6a736b04c915caefd9',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-arock-1',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-1.json',
    bytes: 14335,
    sha256: '52ef497f9b4dfc0009bf60f53e84f1019fecd4ffdc573aa83cce5a780ce598b8',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-arock-2',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-2.json',
    bytes: 13070,
    sha256: '34930046ddb3965d17ca4f8d7152d3a988d2a650a2c611ad1d7b3f05308c0ce6',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-ge-arock-3',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-3.json',
    bytes: 14940,
    sha256: '5751df42a65f01f2a410345250ce09d9d858de9ff595740c1df4929b2204baaa',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'mesh-special-es-firecol',
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-es-firecol.json',
    bytes: 32696,
    sha256: '617ab5c1fb670ee8560182fc8af2a3ab8ba47783255820984a5ede8a93d8247b',
    role: 'web-export-special-mesh',
  }),
  Object.freeze({
    id: 'texture-ge-head-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_head_00.png',
    bytes: 34721,
    sha256: '13b7d53c048d26eeb6b6d0e26752f6c6662c085cfb0cc47506acef817ee2ae64',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-head-01',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_head_01.png',
    bytes: 37366,
    sha256: '49fe44e68e9917f89ed369cd985da71dc8f190b9b9e1295b84c2aaf4bfbf29df',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-head-02',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_head_02.png',
    bytes: 34601,
    sha256: '3201bfe62832823d171ff337fad4765cea41f455a5b0c53720bf02d092de7e92',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-horn-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_horn_00.png',
    bytes: 34601,
    sha256: '3201bfe62832823d171ff337fad4765cea41f455a5b0c53720bf02d092de7e92',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-bearskin-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_bearskin_00.png',
    bytes: 5670,
    sha256: '7f4f32a90c6ec325fd6c9b9cac73730a9853a941615d6fe5ed28ec61390cc718',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-lionskin02-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_lionskin02_00.png',
    bytes: 4021,
    sha256: 'c98dedb9424c6f3feba934f3b189b7a0ad14b567b14374c550b69df5e10f9c7b',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-wolfskin02-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_wolfskin02_00.png',
    bytes: 3392,
    sha256: '8976a3ca5bc2d0ab16ca1ebc7c157d26ce467c6b67e829ef3be16dc0d87ff356',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-arock-1-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_arock_1_00.png',
    bytes: 16752,
    sha256: '98134f8ff2832431563b7eb5db5e32315959d41f6acd7e52fbce6f87fdc1fd32',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-arock-2-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_arock_2_00.png',
    bytes: 16882,
    sha256: '1f84614b23c16f87859846b159199833b781d1365b6b2e531475224a6b311930',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-ge-arock-3-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_arock_3_00.png',
    bytes: 7756,
    sha256: 'c6bd79adb014bc7bb1a6baab485d438f664f8739e7a0cdc64d81a6c3062a989e',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-es-firecol-00',
    path: 'gayax-web/imports/gayax-environment-assets/textures/es_firecol_00.png',
    bytes: 16958,
    sha256: 'b885d45765bed7085ee2ec5fe601b95340d7a1c1a4ba174a657055dba8cfb4fe',
    role: 'web-export-special-texture',
  }),
  Object.freeze({
    id: 'texture-es-firecol-01',
    path: 'gayax-web/imports/gayax-environment-assets/textures/es_firecol_01.png',
    bytes: 4705,
    sha256: 'b4b5ba9f00ff53e371f1eb5fa9d8877e3564afb421b21ea0214f8a41ff6cda51',
    role: 'web-export-special-texture',
  }),
]);

export const CLIENT_BINARY_PIN = Object.freeze({
  id: 'client-gayax-bin',
  path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  bytes: 4337664,
  sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  role: 'original-client-pe32-static-anchors',
});

export const INPUT_PINS = Object.freeze([
  ...TOB_FILE_PINS,
  ...ORIGINAL_ARCHIVE_PINS,
  ...WORKSPACE_DATA_PINS,
  ...UPSTREAM_EVIDENCE_PINS,
  ...SOURCE_AND_DECOMP_PINS,
  ...ASSET_EXPORT_PINS,
  CLIENT_BINARY_PIN,
]);

export const TARGET_MODEL_PINS = Object.freeze([
  { id: 17, nifName: 'ge_head.NIF', assetId: 'special-ge-head', webExportPresent: true, recordCount: 14, bytes: 214937, sha256: 'e9b6ce4088275ccc8de21e93afdc60c4f30f38d93797cf4ab971975aec73a90e', animationFlag: 'noani' },
  { id: 18, nifName: 'ge_horn.NIF', assetId: 'special-ge-horn', webExportPresent: true, recordCount: 10, bytes: 5184, sha256: 'dd81398f7ee95242e46b9388eb1c14d990e09608ebb362f6e967e0aae6cb22c0', animationFlag: 'noani' },
  { id: 20, nifName: 'ge_bearskin.NIF', assetId: 'special-ge-bearskin', webExportPresent: true, recordCount: 1, bytes: 1548, sha256: '90c990cb67a7fd0dea0947a96c6e9addbe8180e4882271882f0af1bfbd5f795f', animationFlag: 'noani' },
  { id: 21, nifName: 'ge_bearskin02.NIF', assetId: 'special-ge-bearskin02', webExportPresent: false, recordCount: 4, bytes: 1552, sha256: '6a18756555d023c258e10d86dc3dcfb6fae08cd218a0524b96e2507068006634', animationFlag: 'noani' },
  { id: 22, nifName: 'ge_lionskin02.NIF', assetId: 'special-ge-lionskin02', webExportPresent: true, recordCount: 10, bytes: 7211, sha256: '740e7e8a1269a0aab436d10b1c2ff8b4c2ee1e207a6a6068d38edfac3a081143', animationFlag: 'noani' },
  { id: 23, nifName: 'ge_wolfskin02.NIF', assetId: 'special-ge-wolfskin02', webExportPresent: true, recordCount: 2, bytes: 8195, sha256: '12a7943938f1f4aa80c5079ff2a4f007c8fde18f7f794fdcb282ed2e5459a914', animationFlag: 'noani' },
  { id: 24, nifName: 'ge_arock_1.NIF', assetId: 'special-ge-arock-1', webExportPresent: true, recordCount: 5, bytes: 6876, sha256: 'cf1a6029a2a54690c25da814736df0f401cdee17a4a1039d5ae8ad553491e155', animationFlag: 'noani' },
  { id: 25, nifName: 'ge_arock_2.NIF', assetId: 'special-ge-arock-2', webExportPresent: true, recordCount: 2, bytes: 7660, sha256: '2558805d5ac76a4ed069e48f8013dbc5221303bb52e38e688b26e1765803aa60', animationFlag: 'noani' },
  { id: 26, nifName: 'ge_arock_3.NIF', assetId: 'special-ge-arock-3', webExportPresent: true, recordCount: 4, bytes: 8968, sha256: '37680ab4cd4a331758dd24a0cc743170b7b9ef2d35ca81b23fd43935b4f1d117', animationFlag: 'noani' },
  { id: 33, nifName: 'es_firecol.NIF', assetId: 'special-es-firecol', webExportPresent: true, recordCount: 2, bytes: 20185, sha256: 'b2441f06160fc36c867b85ccf565b49d48d91399c8695dcde4b0adea8b3b8e41', animationFlag: 'ani' },
  { id: 69, nifName: 'el_dg_obj01.NIF', assetId: 'special-el-dg-obj01', webExportPresent: false, recordCount: 2, bytes: 10091, sha256: '903c40b2b93c6793c7ce91f38233d6fd86429c7b30aed7a41066ed649bfd568d', animationFlag: 'ani' },
  { id: 70, nifName: 'el_dg_obj02.NIF', assetId: 'special-el-dg-obj02', webExportPresent: false, recordCount: 1, bytes: 13021, sha256: 'f92e184bb96328691521e578dfab9036237b5b01145784e2e315e79f419ed02f', animationFlag: 'noani' },
  { id: 72, nifName: 'el_dg_obj04.NIF', assetId: 'special-el-dg-obj04', webExportPresent: false, recordCount: 1, bytes: 7492, sha256: '9547410d9f1ca348f51487a9583391c0bb2ae59b4059fa0fff8ac767e01f2f07', animationFlag: 'ani' },
  { id: 73, nifName: 'el_dg_obj05.NIF', assetId: 'special-el-dg-obj05', webExportPresent: false, recordCount: 1, bytes: 6542, sha256: '0eb0dc25fc8252f5311fb52261e7c958b122134b2ce4e49dfae7ab5ad30034ca', animationFlag: 'ani' },
  { id: 74, nifName: 'el_dg_obj06.NIF', assetId: 'special-el-dg-obj06', webExportPresent: false, recordCount: 5, bytes: 6559, sha256: '5a63fc18ca812b173af7928053f1a4cab76e5b7017ea5caf5fa8248f29df9ac0', animationFlag: 'ani' },
]);

export const ZONE_EXPECTATIONS = Object.freeze({
  120: Object.freeze({ hostZoneId: 199, originalResolver: 100, currentWebResolver: 120, count: 17, byId: Object.freeze({ 20: 1, 21: 4, 22: 10, 23: 2 }), flags: Object.freeze({ 0: 17 }) }),
  121: Object.freeze({ hostZoneId: 199, originalResolver: 101, currentWebResolver: 121, count: 24, byId: Object.freeze({ 17: 14, 18: 10 }), flags: Object.freeze({ 0: 1, 32770: 13, 32771: 10 }) }),
  221: Object.freeze({ hostZoneId: 299, originalResolver: 203, currentWebResolver: 221, count: 13, byId: Object.freeze({ 24: 5, 25: 2, 26: 4, 33: 2 }), flags: Object.freeze({ 0: 12, 32769: 1 }) }),
  321: Object.freeze({ hostZoneId: 399, originalResolver: 303, currentWebResolver: 321, count: 10, byId: Object.freeze({ 69: 2, 70: 1, 72: 1, 73: 1, 74: 5 }), flags: Object.freeze({ 0: 8, 2: 2 }) }),
});

const CODE_SPAN_SPECS = Object.freeze([
  { id: 'FUN_00582f90', start: 0x582f90, endInclusive: 0x58321f, bytes: 656, sha256: '91b4bef0b1aa27de09214fc8cec83447cd39e8e2287a16ffa0da6ddf2c3f93a8', role: 'ordinary-tob-loader-a' },
  { id: 'FUN_00582ed0', start: 0x582ed0, endInclusive: 0x582f87, bytes: 184, sha256: '44dd83abf7b513b41e5d1bb4a735a3a0b22e87c5b4fe4e735853d86b5cd90d15', role: 'tob-transform-composer' },
  { id: 'FUN_00583220', start: 0x583220, endInclusive: 0x5833f5, bytes: 470, sha256: '4143df090e882cb409ae2f2487037a718dee147afede611db1c2203504be6f9e', role: 'ordinary-tob-loader-b' },
  { id: 'FUN_00584fd0', start: 0x584fd0, endInclusive: 0x5857bf, bytes: 2032, sha256: 'a40f871051ba4569262629c49e7820f8e6c0bbc7d42c200f62d9f08ab616d463', role: 'loader-a-dispatcher' },
  { id: 'FUN_005834d0', start: 0x5834d0, endInclusive: 0x583c5f, bytes: 1936, sha256: '3a9256b5dd7127a59992e3fe2228d9fd30d4d3df2338f080c7a47cd09793cbf8', role: 'loader-b-dispatcher' },
  { id: 'FUN_005823b0', start: 0x5823b0, endInclusive: 0x58258f, bytes: 480, sha256: 'acb26b7e7c8b372a5043e52d048586633a43dc39df27f7a60d0abb82efb6d428', role: 'type4-resource-loader-a' },
  { id: 'FUN_005843f0', start: 0x5843f0, endInclusive: 0x58466f, bytes: 640, sha256: 'e78227625c1d054be7b8de16a9c658fb13c6334a0de1778c52b624d26763d05d', role: 'type4-resource-loader-b' },
  { id: 'FUN_00578720', start: 0x578720, endInclusive: 0x57938f, bytes: 3184, sha256: 'b02704028db6c3f1ce7e741d9b37d12769fbb3fb90dade941fe6428329434453', role: 'tob-table-bootstrap' },
  { id: 'FUN_00578440', start: 0x578440, endInclusive: 0x57858f, bytes: 336, sha256: '25b7a15e4a5f3f6dd25ce326a9417b095743a7c121e35d495c7b21126388fcb3', role: 'specials-text-parser' },
]);

const RAW_ANCHOR_SPECS = Object.freeze([
  { id: 'raw-loader-a-xyz-copy', address: 0x5830e1, bytes: 14, hex: '8d43088b108d4e5089118b500489', sha256: '557f3b62b58f05f72d5a58a6157d2bc3a9c56d567867379ecf04a8efa053252d', role: 'raw-client-xyz-copy-a-to-entity-0x50-0x54-0x58' },
  { id: 'raw-loader-b-xyz-copy', address: 0x5832e6, bytes: 14, hex: '8d45088b108d4e5089118b500489', sha256: 'a6f5719a0b1690ae0485289df365101152bc50cff9276c80d68e09a741793d3f', role: 'raw-client-xyz-copy-b-to-entity-0x50-0x54-0x58' },
  { id: 'path-disk-specials-format', address: 0x808e4c, bytes: 25, hex: '646174612f746f626a656374732f7370656369616c732f2573', sha256: 'b8af410214d79cb2ac3dd6ee4bcc5cc8c49494b64e5720e2268adb8ecf8a5968', role: 'type4-disk-format-string' },
  { id: 'path-archive-specials-format', address: 0x808e68, bytes: 21, hex: '2f746f626a656374732f7370656369616c732f2573', sha256: '5c93aae207473938a74b1cce638906d149d607b1b76ac5361ba7462553fdf256', role: 'type4-archive-format-string' },
]);

const CALL_ANCHOR_SPECS = Object.freeze([
  { id: 'loader-a-to-transform', caller: 'FUN_00582f90', site: 0x5830fb, target: 0x582ed0 },
  { id: 'loader-a-to-dispatcher', caller: 'FUN_00582f90', site: 0x583009, target: 0x584fd0 },
  { id: 'loader-b-to-transform', caller: 'FUN_00583220', site: 0x583300, target: 0x582ed0 },
  { id: 'loader-b-to-dispatcher', caller: 'FUN_00583220', site: 0x583253, target: 0x5834d0 },
  { id: 'dispatcher-a-case4-to-loader-a', caller: 'FUN_00584fd0', site: 0x585457, target: 0x5823b0 },
  { id: 'dispatcher-b-case4-to-loader-b', caller: 'FUN_005834d0', site: 0x5838e2, target: 0x5843f0 },
  { id: 'type7-prep-to-target', caller: 'FUN_00582f90', site: 0x5830bc, target: 0x5749f0 },
  { id: 'tob-dispatch-to-family-loader', caller: 'FUN_0057ac10', site: 0x57adf3, target: 0x57bd70 },
  { id: 'family-helper-to-family-loader', caller: 'FUN_0057bbe0', site: 0x57bd54, target: 0x57cc70 },
  { id: 'family-loader-to-helper', caller: 'FUN_0057bd70', site: 0x57c19d, target: 0x57bbe0 },
]);

const DECOMP_ANCHOR_SPECS = Object.freeze([
  {
    id: 'dec-specials-parser',
    path: 'gayax-web/output/rea-buildings/functions/0x578440.c',
    needles: [
      "sscanf(local_400,s__d__s__s__s_00808328,&local_46c,local_200,local_468,local_434);",
      "local_200[0] = '\\0';",
      "if (local_468[0] == '\\0')",
      "strncmp(local_434,&DAT_0080831c,4)",
      'if (local_400[0] == \'#\')',
    ],
  },
  {
    id: 'dec-specials-bootstrap',
    path: 'gayax-web/output/rea-buildings/functions/0x578720.c',
    needles: [
      'FUN_00578440(s_Data_TObjects_specials_specials__0080844c,in_ECX + 0x1f79,0x96);',
      'FUN_005785b0(s__TObjects_specials_specials_txt_0080851c,in_ECX + 0x1f79,0x96);',
    ],
  },
  {
    id: 'dec-dispatcher-a',
    path: 'gayax-web/output/rea-type-dispatch/functions/0x584fd0.c',
    needles: [
      'local_18 = -1;',
      'puVar4 = (undefined4 *)(in_ECX + 0x7de4 + param_2 * 0xc);',
      'FUN_005823b0(&local_8,*puVar4,*(undefined1 *)(puVar4 + 2),',
      'if (local_1c == (undefined4 *)0x0) goto LAB_00585759;',
    ],
  },
  {
    id: 'dec-specials-a',
    path: 'gayax-web/output/rea-building-loaders/functions/0x5823b0.c',
    needles: [
      "if ((param_2 == (char *)0x0) || (*param_2 == '\\0')) {",
      'sprintf(local_200,s_data_tobjects_specials__s_00808e4c,param_2);',
      'sprintf(local_200,s__tobjects_specials__s_00808e68,param_2);',
    ],
  },
  {
    id: 'dec-loader-a',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582f90.c',
    needles: [
      'uVar8 = FUN_00584fd0((uint)uVar3,(uint)uVar2);',
      'FUN_00582ed0(piVar7,param_2);',
    ],
  },
  {
    id: 'dec-transform',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582ed0.c',
    needles: [
      'uVar2 = *(undefined4 *)(param_2 + 0x14);',
      'uVar1 = *(ushort *)(param_2 + 6);',
      'fVar3 = (float)(byte)uVar1 * DAT_008c0d24 * 0.5;',
      'if ((uVar1 & 0x8000) == 0) {',
    ],
  },
  {
    id: 'dec-loader-b',
    path: 'gayax-web/output/rea-spawn/functions/0x583220.c',
    needles: [
      'iVar5 = FUN_005834d0((uint)uVar2,(uint)uVar3,&local_84);',
      'FUN_00582ed0(piVar6,param_2);',
    ],
  },
  {
    id: 'dec-specials-b',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-factories/functions/0x5843f0.c',
    needles: [
      "if ((param_2 == (char *)0x0) || (*param_2 == '\\0')) {",
      'sprintf(local_200,s_data_tobjects_specials__s_00808e4c,param_2);',
      'sprintf(local_200,s__tobjects_specials__s_00808e68,param_2);',
    ],
  },
  {
    id: 'dec-tob-reader',
    path: 'gayax-web/output/rea-tob-loaders/functions/0x57cfb0.c',
    needles: [
      'FUN_00582f90(param_1,puVar9 + 2,0);',
    ],
  },
  {
    id: 'dec-tob-run1',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f980.c',
    needles: [
      'fread(&local_2d0,1,0x20,_File)',
      'piVar9 = puVar1 + 5;',
    ],
  },
  {
    id: 'dec-tob-run2',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-init/functions/0x56ee20.c',
    needles: [
      'fVar1 = *(float *)(param_1 + 0x1c) - *(float *)(param_1 + 0x30);',
      'fVar2 = *(float *)(param_1 + 0x20) - *(float *)(param_1 + 0x30);',
    ],
  },
]);

const CURRENT_WEB_NEEDLES = Object.freeze([
  { id: 'transform-scale', needle: 'export function resolveTobTransformScale(transformB) {' },
  { id: 'transform-scale-abs', needle: 'return Math.abs(value);' },
  { id: 'rotation-decode', needle: 'function decodedTobRotation(flags) {' },
  { id: 'rotation-low-byte', needle: 'const flagsLowByte = normalizedFlags & 0xff;' },
  { id: 'rotation-bit15', needle: 'const flagsHighBitSet = (normalizedFlags & 0x8000) !== 0;' },
  { id: 'rotation-yaw-source', needle: "appliedYawSource: 'transformA'," },
  { id: 'rotation-axis-y', needle: "? 'client-y'" },
  { id: 'rotation-axis-x', needle: ": 'client-x'," },
  { id: 'rotation-quarter-turns', needle: 'quarterTurns: flagsLowByte % 4,' },
  { id: 'rotation-unverified-bits', needle: ': \'nonzero-rotation-decoded-other-bits-unverified\',' },
  { id: 'world-x-divisor', needle: "serverWorldX: 'clientWorldX / 20'," },
  { id: 'world-y-divisor', needle: "serverWorldY: 'clientWorldY / 20'," },
  { id: 'elevation-divisor', needle: "elevationWorld: 'elevation / 20'," },
  { id: 'modern-local-x', needle: "modernLocalX: 'serverWorldX - modernBounds.minX'," },
  { id: 'modern-local-y', needle: "modernLocalY: 'serverWorldY - modernBounds.minY'," },
]);

export function verifyPinnedFiles(
  pins = INPUT_PINS,
  { rootDirectory = REPO_ROOT, errorCode = 'input-pin-mismatch' } = {},
) {
  return pins.map((pin) => {
    const absolutePath = path.resolve(rootDirectory, pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new E179Error(errorCode, `${pin.path}: ${error.code ?? String(error)}`);
    }
    const digest = sha256(buffer);
    if (buffer.length !== pin.bytes || digest !== pin.sha256) {
      throw new E179Error(
        errorCode,
        `${pin.path}: expected ${pin.bytes}/${pin.sha256}, got ${buffer.length}/${digest}`,
      );
    }
    return {
      id: pin.id,
      path: pin.path,
      role: pin.role,
      bytes: buffer.length,
      sha256: digest,
      matched: true,
    };
  });
}

function loadPinnedBufferSet(rootDirectory = REPO_ROOT) {
  const buffersByPath = new Map();
  const pins = verifyPinnedFiles(INPUT_PINS, { rootDirectory });
  for (const pin of INPUT_PINS) {
    buffersByPath.set(pin.path, fs.readFileSync(path.resolve(rootDirectory, pin.path)));
  }
  return { pins, buffersByPath };
}

export function verifyClientBinary(rootDirectory = REPO_ROOT) {
  const buffer = fs.readFileSync(path.resolve(rootDirectory, CLIENT_BINARY_PIN.path));
  const observed = {
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  if (
    observed.bytes !== CLIENT_BINARY_PIN.bytes
    || observed.sha256 !== CLIENT_BINARY_PIN.sha256
  ) {
    throw new E179Error(
      'client-pin-mismatch',
      `expected ${CLIENT_BINARY_PIN.bytes}/${CLIENT_BINARY_PIN.sha256}, got ${observed.bytes}/${observed.sha256}`,
    );
  }
  return {
    ...observed,
    id: CLIENT_BINARY_PIN.id,
    path: CLIENT_BINARY_PIN.path,
    role: CLIENT_BINARY_PIN.role,
    matched: true,
    buffer,
  };
}

export function parsePe32(buffer) {
  requireCondition(
    buffer.length >= 0x100 && buffer.readUInt16LE(0) === 0x5a4d,
    'invalid-pe-mz',
    'missing MZ signature',
  );
  const peOffset = buffer.readUInt32LE(0x3c);
  requireCondition(
    buffer.subarray(peOffset, peOffset + 4).toString('latin1') === 'PE\0\0',
    'invalid-pe-signature',
    `invalid PE signature at ${hex(peOffset)}`,
  );
  const coffOffset = peOffset + 4;
  const machine = buffer.readUInt16LE(coffOffset);
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sections = [];
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    const name = buffer.subarray(offset, offset + 8).toString('latin1').replace(/\0+$/u, '');
    sections.push({
      name,
      virtualAddress: buffer.readUInt32LE(offset + 12),
      virtualSize: buffer.readUInt32LE(offset + 8),
      rawOffset: buffer.readUInt32LE(offset + 20),
      rawSize: buffer.readUInt32LE(offset + 16),
    });
  }
  requireCondition(
    machine === 0x14c
      && optionalMagic === 0x10b
      && sectionCount === 5
      && optionalHeaderSize === 224
      && imageBase === 0x400000,
    'unexpected-pe32-layout',
    `machine=${hex(machine)} optionalMagic=${hex(optionalMagic)} sections=${sectionCount} optionalSize=${optionalHeaderSize} imageBase=${hex(imageBase)}`,
  );
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    optionalMagic,
    imageBase,
    sections,
  };
}

function vaToRawOffset(parsed, va, length) {
  for (const section of parsed.sections) {
    const sectionVa = parsed.imageBase + section.virtualAddress;
    if (va >= sectionVa && va + length <= sectionVa + section.rawSize) {
      return section.rawOffset + (va - sectionVa);
    }
  }
  throw new E179Error('binary-va-unmapped', `${hex(va)} length=${length}`);
}

function binarySlice(buffer, parsed, va, length) {
  const offset = vaToRawOffset(parsed, va, length);
  return buffer.subarray(offset, offset + length);
}

function scanDirectCalls(buffer, parsed, start, endInclusive, target) {
  const matches = [];
  for (let va = start; va + 4 <= endInclusive; va += 1) {
    const bytes = binarySlice(buffer, parsed, va, 5);
    if (bytes[0] !== 0xe8) continue;
    const resolved = va + 5 + bytes.readInt32LE(1);
    if (resolved === target) matches.push(`0x${hex(va)}`);
  }
  return matches;
}

function lineOfNeedle(text, needle) {
  const lines = text.split(/\r?\n/u);
  return lines.findIndex((line) => line.includes(needle)) + 1;
}

function buildBinaryAndSourceContract(binary, buffersByPath) {
  const parsed = parsePe32(binary.buffer);
  const codeSpans = CODE_SPAN_SPECS.map((spec) => {
    const actual = binarySlice(
      binary.buffer,
      parsed,
      spec.start,
      spec.endInclusive - spec.start + 1,
    );
    const observedSha = sha256(actual);
    requireCondition(
      actual.length === spec.bytes && observedSha === spec.sha256,
      'code-span-pin-mismatch',
      `${spec.id}: expected ${spec.bytes}/${spec.sha256}, got ${actual.length}/${observedSha}`,
    );
    return {
      id: spec.id,
      role: spec.role,
      start: `0x${hex(spec.start)}`,
      endInclusive: `0x${hex(spec.endInclusive)}`,
      bytes: actual.length,
      sha256: observedSha,
      matched: true,
    };
  });
  const rawAnchors = RAW_ANCHOR_SPECS.map((spec) => {
    const actual = binarySlice(binary.buffer, parsed, spec.address, spec.bytes);
    const actualHex = actual.toString('hex');
    const actualSha = sha256(actual);
    requireCondition(
      actualHex === spec.hex && actualSha === spec.sha256,
      'raw-anchor-mismatch',
      `${spec.id}: expected ${spec.hex}/${spec.sha256}, got ${actualHex}/${actualSha}`,
    );
    return {
      id: spec.id,
      role: spec.role,
      address: `0x${hex(spec.address)}`,
      endInclusive: `0x${hex(spec.address + spec.bytes - 1)}`,
      bytes: actual.length,
      hex: actualHex,
      text: /^[\x20-\x7e]+$/u.test(actual.toString('latin1'))
        ? actual.toString('latin1')
        : null,
      sha256: actualSha,
      matched: true,
    };
  });
  const callAnchors = CALL_ANCHOR_SPECS.map((spec) => {
    const actual = binarySlice(binary.buffer, parsed, spec.site, 5);
    const resolved = spec.site + 5 + actual.readInt32LE(1);
    requireCondition(
      actual[0] === 0xe8 && resolved === spec.target,
      'call-anchor-mismatch',
      `${spec.id}: site=${hex(spec.site)} opcode=${hex(actual[0])} target=${hex(resolved)} expected=${hex(spec.target)}`,
    );
    return {
      id: spec.id,
      caller: spec.caller,
      site: `0x${hex(spec.site)}`,
      target: `0x${hex(spec.target)}`,
      resolvedTarget: `0x${hex(resolved)}`,
      opcode: '0xe8',
      matched: true,
    };
  });
  const directTerrainSamplerCalls = {
    loaderA: scanDirectCalls(
      binary.buffer,
      parsed,
      0x582f90,
      0x58321f,
      0x581850,
    ),
    loaderB: scanDirectCalls(
      binary.buffer,
      parsed,
      0x583220,
      0x5833f5,
      0x581850,
    ),
    grassFamilyMetadata: scanDirectCalls(
      binary.buffer,
      parsed,
      0x57cc70,
      0x57cfaf,
      0x581850,
    ),
  };
  requireCondition(
    directTerrainSamplerCalls.loaderA.length === 0
      && directTerrainSamplerCalls.loaderB.length === 0
      && JSON.stringify(directTerrainSamplerCalls.grassFamilyMetadata)
        === JSON.stringify(['0x0057cdf3', '0x0057cec2']),
    'terrain-call-boundary-mismatch',
    JSON.stringify(directTerrainSamplerCalls),
  );
  const decompAnchors = DECOMP_ANCHOR_SPECS.map((spec) => {
    const buffer = buffersByPath.get(spec.path);
    const text = buffer.toString('utf8');
    const anchors = spec.needles.map((needle) => {
      const line = lineOfNeedle(text, needle);
      requireCondition(
        line > 0,
        'decomp-anchor-missing',
        `${spec.id}: missing ${needle}`,
      );
      return { needle, line };
    });
    return {
      id: spec.id,
      path: spec.path,
      bytes: buffer.length,
      sha256: sha256(buffer),
      anchors,
      matched: true,
    };
  });
  const parserText = buffersByPath
    .get('gayax-web/output/rea-buildings/functions/0x578440.c')
    .toString('utf8');
  const run1Text = buffersByPath
    .get('gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f980.c')
    .toString('utf8');
  const run2Text = buffersByPath
    .get('gayax-web/output/reverse-e91-collision-loader/dec-init/functions/0x56ee20.c')
    .toString('utf8');
  const currentWebText = buffersByPath
    .get('gayax-web/src/environment-layout.js')
    .toString('utf8');
  const currentWebAnchors = CURRENT_WEB_NEEDLES.map((spec) => {
    const line = lineOfNeedle(currentWebText, spec.needle);
    requireCondition(
      line > 0,
      'current-web-anchor-missing',
      `${spec.id}: missing ${spec.needle}`,
    );
    return { id: spec.id, line, needle: spec.needle, matched: true };
  });
  const tableOffsetChecks = [
    { site: 0x578f1b, offset: 0x7de4, capacityImmediate: 0x96 },
    { site: 0x578f1b + 0x87, offset: 0x7de4, capacityImmediate: 0x96 },
  ].map((entry) => {
    const offsetBytes = binarySlice(binary.buffer, parsed, entry.site, 4);
    const capacityBytes = binarySlice(
      binary.buffer,
      parsed,
      entry.site - 7,
      5,
    );
    const actualOffset = offsetBytes.readUInt32LE(0);
    const actualCapacity = capacityBytes.readUInt32LE(1);
    requireCondition(
      capacityBytes[0] === 0x68
        && actualOffset === entry.offset
        && actualCapacity === entry.capacityImmediate,
      'table-immediate-mismatch',
      `site=${hex(entry.site)} offset=${hex(actualOffset)} capacity=${actualCapacity}`,
    );
    return {
      site: `0x${hex(entry.site)}`,
      objectOffset: `0x${hex(actualOffset)}`,
      capacityImmediate: `0x${hex(actualCapacity)}`,
      matched: true,
    };
  });
  const specialsLoadCalls = [
    { site: 0x578f27, target: 0x5785b0 },
    { site: 0x578fae, target: 0x578440 },
  ].map((entry) => {
    const actual = binarySlice(binary.buffer, parsed, entry.site, 5);
    const resolved = entry.site + 5 + actual.readInt32LE(1);
    requireCondition(
      actual[0] === 0xe8 && resolved === entry.target,
      'specials-load-call-mismatch',
      `site=${hex(entry.site)} target=${hex(resolved)}`,
    );
    return {
      site: `0x${hex(entry.site)}`,
      target: `0x${hex(entry.target)}`,
      matched: true,
    };
  });
  return {
    peImage: {
      logicalPath: CLIENT_BINARY_PIN.path,
      bytes: binary.bytes,
      sha256: binary.sha256,
      peOffset: `0x${hex(parsed.peOffset)}`,
      machine: `0x${hex(parsed.machine)}`,
      sectionCount: parsed.sectionCount,
      optionalHeaderSize: parsed.optionalHeaderSize,
      optionalMagic: `0x${hex(parsed.optionalMagic)}`,
      imageBase: `0x${hex(parsed.imageBase)}`,
      sections: parsed.sections.map((section) => ({
        name: section.name,
        virtualAddress: `0x${hex(section.virtualAddress)}`,
        virtualSize: section.virtualSize,
        rawOffset: `0x${hex(section.rawOffset)}`,
        rawSize: section.rawSize,
      })),
    },
    codeSpans,
    rawAnchors,
    callAnchors,
    directTerrainSamplerCalls,
    decompAnchors,
    tableOffsetChecks,
    specialsLoadCalls,
    parserBoundary: {
      sscanfFormat: '%d %s %s %s',
      formatAddress: '0x00808328',
      clearedPerIteration: 'local_200[0]',
      notClearedPerIteration: ['local_468', 'local_434'],
      explicitBlankResetSitesForFourthTokenBuffer: (
        parserText.match(/local_434\[[^\]]*\]\s*=\s*'\\0'/gu) ?? []
      ).length,
      missingFourthTokenResult: 'C-residual-stack-not-determined',
      commentTerminator: '#',
    },
    rawCoordinateConsumerBoundary: {
      rawRecordBytes: 32,
      run1Reads32ByteRecords: run1Text.includes('fread(&local_2d0,1,0x20,_File)'),
      copiesEightDwordsToEntity: run1Text.includes('piVar9 = puVar1 + 5;'),
      run2Fields: ['+0x1c', '+0x20', '+0x30'],
      dividesByTwenty: /\/\s*20\b/u.test(run1Text) || /\/\s*20\b/u.test(run2Text),
      serverConversionObserved: /serverWorld|server_world/u.test(run1Text)
        || /serverWorld|server_world/u.test(run2Text),
    },
    currentWebAnchors,
  };
}

export function parseTobBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) throw new TypeError('TOB input must be a Buffer');
  if (buffer.length % 32 !== 0) {
    throw new E179Error('invalid-tob-length', `${buffer.length}`);
  }
  const records = [];
  for (let offset = 0; offset < buffer.length; offset += 32) {
    records.push({
      recordIndex: offset / 32,
      type: buffer.readUInt32LE(offset),
      id: buffer.readUInt16LE(offset + 4),
      flags: buffer.readUInt16LE(offset + 6),
      raw: {
        clientWorldX: buffer.readFloatLE(offset + 8),
        clientWorldY: buffer.readFloatLE(offset + 12),
        elevation: buffer.readFloatLE(offset + 16),
        transformA: buffer.readFloatLE(offset + 20),
        transformB: buffer.readFloatLE(offset + 24),
        boundExtent: buffer.readFloatLE(offset + 28),
      },
      rawHex: buffer.subarray(offset, offset + 32).toString('hex'),
    });
  }
  return records;
}

export function resolveTobTransformScale(transformB) {
  const value = Number(transformB);
  if (!Number.isFinite(value) || value === 0) return 1;
  return Math.abs(value);
}

function decodedRotation(flags) {
  const lowByte = flags & 0xff;
  const highBitSet = (flags & 0x8000) !== 0;
  return {
    flagsLowByte: lowByte,
    flagsHighBitSet: highBitSet,
    appliedYawSource: 'transformA',
    axis: flags === 0 ? null : highBitSet ? 'client-y' : 'client-x',
    quarterTurns: lowByte % 4,
    otherFlagBits: 'unverified',
  };
}

export function parseSpecialsText(text, archiveNames = null) {
  const physicalLines = text.split(/\r?\n/u);
  const commentIndex = physicalLines.findIndex((line) => line.startsWith('#'));
  const commentLine = commentIndex >= 0 ? physicalLines[commentIndex] : null;
  const dataLines = commentIndex >= 0
    ? physicalLines.slice(0, commentIndex)
    : physicalLines;
  const archiveByLower = archiveNames
    ? new Map(archiveNames.map((name) => [name.replace(/^\//u, '').toLowerCase(), name]))
    : null;
  const records = dataLines.map((line, lineIndex) => {
    const tokens = line.trim().split(/\s+/u).filter(Boolean);
    if (tokens.length < 3) {
      throw new E179Error('invalid-specials-row', `line=${lineIndex + 1} ${line}`);
    }
    const id = Number(tokens[0]);
    if (!Number.isInteger(id) || id !== lineIndex) {
      throw new E179Error(
        'invalid-specials-id-order',
        `line=${lineIndex + 1} id=${tokens[0]} expected=${lineIndex}`,
      );
    }
    const name = tokens[1];
    const animationFlag = tokens[2];
    if (!['ani', 'noani'].includes(animationFlag)) {
      throw new E179Error(
        'invalid-animation-flag',
        `id=${id} token=${animationFlag}`,
      );
    }
    const fourthToken = tokens[3] ?? null;
    const trailingTokens = tokens.slice(4);
    if (trailingTokens.length > 0) {
      throw new E179Error('unexpected-trailing-token', `id=${id}`);
    }
    const archiveEntryName = archiveByLower
      ? archiveByLower.get(name.toLowerCase()) ?? null
      : null;
    return {
      line: lineIndex + 1,
      id,
      name,
      animationFlag,
      fourthToken,
      trailingTokens,
      languageFlag: fourthToken === null ? null : fourthToken === 'lang',
      languageFlagStatus: fourthToken === null
        ? 'C-residual-stack-not-determined'
        : fourthToken === 'lang'
          ? 'exact-lang-token'
          : 'nonmatching-fourth-token',
      missingFourthToken: fourthToken === null,
      archiveEntryName,
      exactCaseArchiveMatch: archiveEntryName === `/${name}`,
      caseInsensitiveArchiveMatch: archiveEntryName !== null,
    };
  });
  const exactLangIds = records.filter((row) => row.fourthToken === 'lang').map((row) => row.id);
  const nonMatchingFourthTokens = records
    .filter((row) => row.fourthToken !== null && row.fourthToken !== 'lang')
    .map((row) => ({ id: row.id, token: row.fourthToken }));
  const missingFourthTokenIds = records
    .filter((row) => row.missingFourthToken)
    .map((row) => row.id);
  return {
    physicalLineCount: physicalLines.length,
    endsWithNewline: text.endsWith('\n'),
    lineEnding: text.includes('\r\n') ? 'CRLF' : 'LF',
    commentLine: commentLine === null
      ? null
      : { line: commentIndex + 1, text: commentLine },
    dataRowCount: records.length,
    records,
    exactLangIds,
    nonMatchingFourthTokens,
    missingFourthTokenIds,
    animationFlagCounts: {
      ani: records.filter((row) => row.animationFlag === 'ani').length,
      noani: records.filter((row) => row.animationFlag === 'noani').length,
    },
    exactCaseMatchCount: records.filter((row) => row.exactCaseArchiveMatch).length,
    caseInsensitiveMatchCount: records.filter((row) => row.caseInsensitiveArchiveMatch).length,
    caseOnlyMismatchIds: records
      .filter((row) => row.caseInsensitiveArchiveMatch && !row.exactCaseArchiveMatch)
      .map((row) => row.id),
  };
}

const GRS_EXPECTATIONS = Object.freeze({
  specials: Object.freeze({
    pinId: 'specials-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
    version: 0,
    dataLength: 25575585,
    root: '/tobjects/specials',
    directoryOffset: 84,
    dataOffset: 8829,
    entryCount: 191,
    firstEntry: '/el_castle01.NIF',
    lastEntry: '/specials.txt',
  }),
  dds: Object.freeze({
    pinId: 'specials-dds-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_dds.grs',
    version: 0,
    dataLength: 16370008,
    root: '/textures/specials',
    directoryOffset: 84,
    dataOffset: 30589,
    entryCount: 618,
    firstEntry: '/el_castle02_00.dds',
    lastEntry: '/siege_gun05_03_lod_00.dds',
  }),
  png: Object.freeze({
    pinId: 'specials-png-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_png.grs',
    version: 0,
    dataLength: 13163632,
    root: '/textures/specials',
    directoryOffset: 84,
    dataOffset: 30981,
    entryCount: 626,
    firstEntry: '/el_castle02_00.png',
    lastEntry: '/siege_gun05_03_lod_00.png',
  }),
});

function readJsonBuffer(buffer, label) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new E179Error('json-parse-failed', `${label}: ${error.message}`);
  }
}

function loadGrsSet(buffersByPath) {
  const byKey = {};
  const metadataByKey = {};
  for (const [key, spec] of Object.entries(GRS_EXPECTATIONS)) {
    const buffer = buffersByPath.get(spec.path);
    const index = readGrsIndex(buffer);
    const observed = {
      version: index.version,
      dataLength: index.dataLength,
      root: index.root,
      directoryOffset: index.directoryOffset,
      dataOffset: index.dataOffset,
      entryCount: index.entries.length,
      firstEntry: index.entries[0]?.name ?? null,
      lastEntry: index.entries.at(-1)?.name ?? null,
    };
    for (const field of [
      'version',
      'dataLength',
      'root',
      'directoryOffset',
      'dataOffset',
      'entryCount',
      'firstEntry',
      'lastEntry',
    ]) {
      requireCondition(
        observed[field] === spec[field],
        'grs-structure-mismatch',
        `${key}.${field}: expected ${spec[field]}, got ${observed[field]}`,
      );
    }
    const byLower = new Map(
      index.entries.map((entry) => [entry.name.toLowerCase(), entry]),
    );
    byKey[key] = { buffer, index, byLower };
    metadataByKey[key] = {
      id: spec.pinId,
      path: spec.path,
      bytes: buffer.length,
      sha256: sha256(buffer),
      magic: index.magic,
      version: index.version,
      dataLength: index.dataLength,
      root: index.root,
      directoryOffset: index.directoryOffset,
      dataOffset: index.dataOffset,
      entryCount: index.entries.length,
      firstEntry: index.entries[0]?.name ?? null,
      lastEntry: index.entries.at(-1)?.name ?? null,
      matched: true,
    };
  }
  return { byKey, metadataByKey };
}

function decodeArchiveEntry(grs, entryName) {
  const entry = grs.byLower.get(entryName.toLowerCase());
  requireCondition(
    entry !== undefined,
    'grs-entry-missing',
    `${grs.index.root}${entryName}`,
  );
  return {
    entry,
    bytes: decodeGrsResource(grs.buffer, grs.index, entry),
  };
}

function artifactBase(fileName, artifactName, purpose) {
  return {
    schema: OUTPUT_SCHEMAS[fileName],
    schemaVersion: SCHEMA_VERSION,
    artifact: artifactName,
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
    readonlyBoundary: READONLY_BOUNDARY,
    purpose,
  };
}

function sortedNumericRecord(record) {
  return Object.fromEntries(
    Object.entries(record).sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function countBy(items, selector) {
  const counts = {};
  for (const item of items) {
    const key = String(selector(item));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return sortedNumericRecord(counts);
}

function sameRawRecord(left, right) {
  return [
    'clientWorldX',
    'clientWorldY',
    'elevation',
    'transformA',
    'transformB',
    'boundExtent',
  ].every((field) => Object.is(Number(left[field]), Number(right[field])));
}

function rowMatchesRawRecord(row, parsedRecord) {
  return row.recordIndex === parsedRecord.recordIndex
    && row.type === parsedRecord.type
    && row.id === parsedRecord.id
    && row.flags === parsedRecord.flags
    && sameRawRecord(row.raw, parsedRecord.raw);
}

function validateDerivedWorkspaceData({ env, envManifest, objects, objectsManifest, grs }) {
  requireCondition(
    envManifest.output === 'imports/gayax-environment.json'
      && envManifest.outputBytes === 61480786
      && envManifest.outputSha256 === INPUT_PINS.find((pin) => pin.id === 'environment-json').sha256,
    'environment-manifest-output-mismatch',
    JSON.stringify({
      output: envManifest.output,
      bytes: envManifest.outputBytes,
      sha256: envManifest.outputSha256,
    }),
  );
  requireCondition(
    objectsManifest.output === 'imports/gayax-objects.json'
      && objectsManifest.outputBytes === 15076639
      && objectsManifest.outputSha256 === INPUT_PINS.find((pin) => pin.id === 'objects-json').sha256,
    'objects-manifest-output-mismatch',
    JSON.stringify({
      output: objectsManifest.output,
      bytes: objectsManifest.outputBytes,
      sha256: objectsManifest.outputSha256,
    }),
  );
  for (const [key, pinId] of [
    ['specials', 'specials-grs'],
    ['specialsPng', 'specials-png-grs'],
  ]) {
    const packageEntry = envManifest.packages.find((entry) => entry.key === key);
    const pin = INPUT_PINS.find((entry) => entry.id === pinId);
    requireCondition(
      packageEntry
        && packageEntry.bytes === pin.bytes
        && packageEntry.sha256 === pin.sha256
        && packageEntry.entryCount === grs.metadataByKey[key === 'specialsPng' ? 'png' : 'specials'].entryCount,
      'environment-manifest-package-mismatch',
      key,
    );
  }
  requireCondition(
    env.summary.sourceTobFiles === 39
      && env.summary.sourceTobRecords === 14455
      && env.summary.scatterMappedRecords === 6126
      && env.summary.scatterUnresolvedReferences === 8
      && env.summary.scatterOutOfBoundsRecords === 2
      && Object.keys(env.scatter.layoutsByZone).join(',') === '199,299,399,410,499,599'
      && Object.values(env.models).length === 500
      && Object.values(env.assets).length === 626
      && Object.values(env.textures).length === 1269,
    'environment-corpus-census-mismatch',
    'top-level environment census',
  );
  requireCondition(
    objects.objects.length === 1204
      && objects.objectSpawns.length === 2378
      && objects.spawnGroups.length === 32069,
    'objects-corpus-census-mismatch',
    JSON.stringify({
      objects: objects.objects.length,
      objectSpawns: objects.objectSpawns.length,
      spawnGroups: objects.spawnGroups.length,
    }),
  );
}

function buildMatricesAndOwnership({
  env,
  objects,
  tobByZone,
  specialsTable,
  e135Matrix,
  grsTargets,
  buffersByPath,
}) {
  const modernModels = Object.values(env.models);
  const modernAssets = Object.values(env.assets);
  const modernTextures = Object.values(env.textures);
  const targetById = new Map(TARGET_MODEL_PINS.map((target) => [target.id, target]));

  for (const [zoneId, expected] of Object.entries(ZONE_EXPECTATIONS)) {
    const zoneMetadata = env.rawLayoutsBySourceZone[zoneId];
    const pin = TOB_FILE_PINS.find((entry) => entry.id === `tob-z${zoneId}`);
    requireCondition(
      zoneMetadata
        && zoneMetadata.sourceZoneId === Number(zoneId)
        && zoneMetadata.bytes === pin.bytes
        && zoneMetadata.sha256 === pin.sha256
        && zoneMetadata.recordCount === tobByZone[zoneId].length,
      'raw-zone-metadata-mismatch',
      zoneId,
    );
  }
  const z100Metadata = env.rawLayoutsBySourceZone['100'];
  const z100Pin = TOB_FILE_PINS.find((entry) => entry.id === 'tob-z100');
  requireCondition(
    z100Metadata.bytes === z100Pin.bytes
      && z100Metadata.sha256 === z100Pin.sha256
      && z100Metadata.recordCount === tobByZone[100].length
      && z100Metadata.recordCount === 20,
    'raw-z100-metadata-mismatch',
    JSON.stringify({ bytes: z100Metadata.bytes, records: z100Metadata.recordCount }),
  );

  const modernZone199 = env.scatter.layoutsByZone['199'];
  const unresolvedModern = modernZone199.unresolvedRecords;
  requireCondition(
    unresolvedModern.length === 8
      && unresolvedModern.every((row, index) =>
        row.recordIndex === index + 7
        && row.id === 107 - index
        && row.type === 4
        && row.flags === 0
        && row.raw.transformA === 0
        && row.raw.transformB === 1
        && row.raw.elevation === 0
        && row.inModernBounds === true
        && Number.isFinite(row.coordinate.modernLocalX)
        && Number.isFinite(row.coordinate.modernLocalY)),
    'modern-unresolved-census-mismatch',
    JSON.stringify(unresolvedModern.map((row) => [row.recordIndex, row.id])),
  );
  for (const row of unresolvedModern) {
    const parsed = tobByZone[100][row.recordIndex];
    requireCondition(
      rowMatchesRawRecord(row, parsed),
      'modern-unresolved-raw-mismatch',
      `z100:${row.recordIndex}`,
    );
  }
  const negativeModern = unresolvedModern.filter((row) => row.raw.boundExtent < 0);
  requireCondition(
    negativeModern.length === 7
      && negativeModern.every((row) => row.raw.boundExtent === -1)
      && unresolvedModern[7].raw.boundExtent === 22410.8046875,
    'modern-negative-extent-mismatch',
    JSON.stringify(unresolvedModern.map((row) => row.raw.boundExtent)),
  );
  const mappedZ100Type4 = modernZone199.records
    .filter((row) => row.sourceZoneId === 100 && row.type === 4)
    .map((row) => ({ recordIndex: row.recordIndex, id: row.id, assetId: row.assetId }));
  requireCondition(
    JSON.stringify(mappedZ100Type4)
      === JSON.stringify([
        { recordIndex: 3, id: 50, assetId: 'special-ge-flag' },
        { recordIndex: 5, id: 50, assetId: 'special-ge-flag' },
        { recordIndex: 6, id: 15, assetId: 'special-ge-mountain01' },
        { recordIndex: 19, id: 99, assetId: 'special-fes-castle' },
      ]),
    'modern-mapped-controls-mismatch',
    JSON.stringify(mappedZ100Type4),
  );

  const rows = [];
  const appendRow = (row) => {
    rows.push({ rowIndex: rows.length, ...row });
  };

  for (const record of unresolvedModern) {
    const parsed = tobByZone[100][record.recordIndex];
    const specialRow = specialsTable.records[record.id] ?? null;
    const scale = resolveTobTransformScale(parsed.raw.transformB);
    appendRow({
      matrixId: `modern:199:z100:${record.recordIndex}`,
      group: 'modern-unresolved',
      modernScatterMember: true,
      modernZoneId: 199,
      hostZoneId: 199,
      sourceZoneId: 100,
      sourceFile: 'imports/gayax-client/map/tob/z100.tob',
      recordIndex: record.recordIndex,
      type: record.type,
      id: record.id,
      flags: record.flags,
      ...decodedRotation(record.flags),
      raw: { ...parsed.raw },
      rawHex: parsed.rawHex,
      inSourceBounds: record.coordinate.inSourceBounds,
      modernLocal: {
        x: record.coordinate.modernLocalX,
        y: record.coordinate.modernLocalY,
        inModernBounds: record.inModernBounds,
      },
      derivedTransform: {
        yawRadians: parsed.raw.transformA,
        scale,
        footprintRadiusClient: Math.abs(parsed.raw.boundExtent),
        sourceBoundExtentClient: parsed.raw.boundExtent,
        boundExtentStatus: parsed.raw.boundExtent < 0
          ? 'negative-unresolved-absolute-radius-for-culling'
          : 'positive-radius',
      },
      placementPolicy: 'preserved-modern-unresolved-without-model-inference',
      webAssetId: null,
      webExportStatus: 'not-applicable-empty-table-slot',
      modelReference: {
        status: 'unresolved-model',
        environmentType4ModelEntryPresent: false,
        specialsTablePresent: false,
        specialsTableSlotStatus: 'zero-initialized-empty-slot',
        tableIndex: record.id,
        withinTableCapacity150: true,
        withinLoadedFileRows0to99: false,
        archiveEntryName: null,
      },
      specials: {
        present: false,
        reason: 'empty-slot-inside-capacity-150-after-100-file-rows',
        animationFlag: null,
        fourthTokenStatus: 'not-applicable-empty-slot',
        languageFlag: null,
        languageFlagStatus: 'not-applicable-empty-slot',
      },
      sourceBoundsOutlier: false,
    });
  }

  for (const zoneId of [120, 121, 221, 321]) {
    const parsedRecords = tobByZone[zoneId].filter((record) => record.type === 4);
    const envRecords = env.rawLayoutsBySourceZone[String(zoneId)].records
      .filter((record) => record.type === 4);
    requireCondition(
      parsedRecords.length === envRecords.length
        && parsedRecords.every((record, index) =>
          rowMatchesRawRecord(envRecords[index], record)),
      'non-modern-raw-mismatch',
      `zone=${zoneId} parsed=${parsedRecords.length} env=${envRecords.length}`,
    );
    for (const parsed of parsedRecords) {
      const envRecord = envRecords.find((row) => row.recordIndex === parsed.recordIndex);
      const target = targetById.get(parsed.id);
      requireCondition(
        target !== undefined,
        'unexpected-non-modern-target-id',
        `zone=${zoneId} id=${parsed.id}`,
      );
      const specialRow = specialsTable.records[parsed.id];
      requireCondition(
        specialRow !== undefined && specialRow.id === parsed.id,
        'target-specials-row-missing',
        `id=${parsed.id}`,
      );
      const specialsArchiveName = `/${target.nifName}`;
      requireCondition(
        specialRow.archiveEntryName === specialsArchiveName
          && specialRow.exactCaseArchiveMatch === true
          && specialRow.animationFlag === target.animationFlag
          && specialRow.fourthToken === null,
        'target-specials-row-mismatch',
        `id=${parsed.id}`,
      );
      const modelEntry = modernModels.find(
        (model) => model.type === 4 && model.modelId === parsed.id,
      ) ?? null;
      const assetEntry = target.webExportPresent
        ? modernAssets.find((asset) => asset.id === target.assetId) ?? null
        : null;
      const scale = resolveTobTransformScale(parsed.raw.transformB);
      const outlier = zoneId === 321 && parsed.recordIndex === 0 && parsed.id === 69;
      appendRow({
        matrixId: `source:z${zoneId}:${parsed.recordIndex}`,
        group: 'non-modern-source',
        modernScatterMember: false,
        modernZoneId: null,
        hostZoneId: ZONE_EXPECTATIONS[zoneId].hostZoneId,
        sourceZoneId: zoneId,
        sourceFile: `imports/gayax-client/map/tob/z${zoneId}.tob`,
        recordIndex: parsed.recordIndex,
        type: parsed.type,
        id: parsed.id,
        flags: parsed.flags,
        ...decodedRotation(parsed.flags),
        raw: { ...parsed.raw },
        rawHex: parsed.rawHex,
        inSourceBounds: envRecord.coordinate.inSourceBounds,
        modernLocal: null,
        derivedTransform: {
          yawRadians: parsed.raw.transformA,
          scale,
          footprintRadiusClient: Math.abs(parsed.raw.boundExtent),
          sourceBoundExtentClient: parsed.raw.boundExtent,
          boundExtentStatus: parsed.raw.boundExtent < 0
            ? 'negative-unresolved-absolute-radius-for-culling'
            : 'positive-radius',
        },
        placementPolicy: outlier
          ? 'raw-preserved-no-generated-landing-point'
          : 'raw-preserved-outside-modern-scatter',
        webAssetId: assetEntry?.id ?? null,
        webExportStatus: target.webExportPresent
          ? 'web-environment-export-present'
          : 'web-environment-export-missing',
        modelReference: {
          status: target.webExportPresent ? 'resolved-in-environment-catalog' : 'unresolved-model',
          environmentType4ModelEntryPresent: modelEntry !== null,
          specialsTablePresent: true,
          specialsTableSlotStatus: 'loaded-data-row',
          tableIndex: parsed.id,
          withinTableCapacity150: true,
          withinLoadedFileRows0to99: true,
          archiveEntryName: specialsArchiveName,
        },
        specials: {
          present: true,
          reason: 'specials-data-row',
          archiveName: specialRow.name,
          animationFlag: specialRow.animationFlag,
          fourthTokenStatus: 'missing-fourth-token-residual-stack-undetermined',
          languageFlag: null,
          languageFlagStatus: specialRow.languageFlagStatus,
        },
        sourceBoundsOutlier: outlier,
      });
    }
  }

  requireCondition(
    rows.length === 72
      && rows.filter((row) => row.group === 'modern-unresolved').length === 8
      && rows.filter((row) => row.group === 'non-modern-source').length === 64,
    'matrix-row-count-mismatch',
    `rows=${rows.length}`,
  );

  const nonModernRows = rows.filter((row) => row.group === 'non-modern-source');
  const zoneCensus = [120, 121, 221, 321].map((zoneId) => {
    const expected = ZONE_EXPECTATIONS[zoneId];
    const zoneRows = nonModernRows.filter((row) => row.sourceZoneId === zoneId);
    const byId = countBy(zoneRows, (row) => row.id);
    const flags = countBy(zoneRows, (row) => row.flags);
    requireCondition(
      zoneRows.length === expected.count
        && JSON.stringify(byId) === JSON.stringify(expected.byId)
        && JSON.stringify(flags) === JSON.stringify(expected.flags),
      'zone-target-census-mismatch',
      `zone=${zoneId} byId=${JSON.stringify(byId)} flags=${JSON.stringify(flags)}`,
    );
    const ownershipRow = e135Matrix.rows.find((row) => row.numericId === zoneId);
    requireCondition(
      ownershipRow
        && ownershipRow.classification === 'active-interior'
        && ownershipRow.bucket === 'active'
        && ownershipRow.active17 === true
        && ownershipRow.owner.hostZoneId === String(expected.hostZoneId)
        && ownershipRow.owner.parentZoneId === String(expected.hostZoneId)
        && ownershipRow.owner.runtimeIdentityZoneId === String(zoneId)
        && ownershipRow.owner.assetZoneId === String(zoneId)
        && ownershipRow.owner.aliasOf === null
        && ownershipRow.owner.ownershipDecision === 'active-playable-interior'
        && ownershipRow.owner.independentPlayable === true
        && ownershipRow.originalRuntime.splitResolverFromFamilyParentAtOwnCenter
          === expected.originalResolver
        && ownershipRow.originalRuntime.positionResolverFromFamilyParentAtOwnCenter
          === expected.originalResolver
        && ownershipRow.currentWebResolver.fromFamilyParentAtOwnCenter
          === expected.currentWebResolver
        && ownershipRow.currentWebResolver.playerApiFromFamilyParentAtOwnCenter
          === expected.currentWebResolver
        && ownershipRow.currentWebResolver.originalFromFamilyParentAtOwnCenter
          === expected.originalResolver
        && ownershipRow.currentWebResolver.matchesOriginalRuntime === false
        && ownershipRow.currentWebResolver.divergenceKind
          === 'active-only-selects-active-candidate'
        && ownershipRow.currentObservedWorkingTree.worldPresent === true
        && ownershipRow.currentObservedWorkingTree.interiorScenePresent === true
        && ownershipRow.resources.infoTob.status === 'direct'
        && ownershipRow.resources.infoTob.entry === `/z${zoneId}.tob`
        && ownershipRow.resources.etcMainNif.status === 'direct'
        && ownershipRow.resources.etcMainNif.entry === `/z${zoneId}.NIF`,
      'e135-ownership-contract-mismatch',
      `zone=${zoneId}`,
    );
    return {
      sourceZoneId: zoneId,
      hostZoneId: expected.hostZoneId,
      originalRuntimeResolverId: expected.originalResolver,
      currentWebResolverId: expected.currentWebResolver,
      classification: ownershipRow.classification,
      bucket: ownershipRow.bucket,
      active17: ownershipRow.active17,
      ownershipDecision: ownershipRow.owner.ownershipDecision,
      independentPlayable: ownershipRow.owner.independentPlayable,
      divergenceKind: ownershipRow.currentWebResolver.divergenceKind,
      matchesOriginalRuntime: ownershipRow.currentWebResolver.matchesOriginalRuntime,
      recordCount: zoneRows.length,
      byId,
      flags,
      modernLocalPolicy: 'not-computed-outside-modern-scatter',
      observedCurrentWorkingTree: {
        worldPresent: ownershipRow.webStatus.worldPresent,
        scenePresent: ownershipRow.webStatus.scenePresent,
        playable: ownershipRow.webStatus.playable,
        rawSpawnImported: ownershipRow.webStatus.rawSpawnImported,
        activeTravelNode: ownershipRow.webStatus.activeTravelNode,
        mapStatus: ownershipRow.currentObservedWorkingTree.mapStatus,
      },
      resources: {
        infoTob: ownershipRow.resources.infoTob,
        etcMainNif: ownershipRow.resources.etcMainNif,
      },
    };
  });

  const targetCensus = TARGET_MODEL_PINS.map((target) => {
    const targetRows = nonModernRows.filter((row) => row.id === target.id);
    const recordsByZone = countBy(targetRows, (row) => row.sourceZoneId);
    requireCondition(
      targetRows.length === target.recordCount
        && targetRows.every((row) => row.webExportStatus
          === (target.webExportPresent
            ? 'web-environment-export-present'
            : 'web-environment-export-missing')),
      'target-record-census-mismatch',
      `id=${target.id}`,
    );
    return {
      id: target.id,
      nifName: target.nifName,
      assetId: target.assetId,
      webExportPresent: target.webExportPresent,
      webExportStatus: target.webExportPresent
        ? 'web-environment-export-present'
        : 'web-environment-export-missing',
      recordCount: targetRows.length,
      recordsByZone,
      animationFlag: target.animationFlag,
    };
  });

  const modernScatterTotals = {
    rawRecordCount: 0,
    mappedRecordCount: 0,
    unresolvedRecordCount: 0,
    outOfBoundsRecordCount: 0,
    rawType4Count: 0,
    mappedType4Count: 0,
    unresolvedType4Count: 0,
    outOfBoundsType4Count: 0,
  };
  for (const layout of Object.values(env.scatter.layoutsByZone)) {
    modernScatterTotals.rawRecordCount += layout.rawScatterRecordCount;
    modernScatterTotals.mappedRecordCount += layout.records.length;
    modernScatterTotals.unresolvedRecordCount += layout.unresolvedRecords.length;
    modernScatterTotals.outOfBoundsRecordCount += layout.outOfBoundsRecords.length;
    modernScatterTotals.rawType4Count += layout.rawTypeCounts['4'] ?? 0;
    modernScatterTotals.mappedType4Count += layout.records
      .filter((row) => row.type === 4).length;
    modernScatterTotals.unresolvedType4Count += layout.unresolvedRecords
      .filter((row) => row.type === 4).length;
    modernScatterTotals.outOfBoundsType4Count += layout.outOfBoundsRecords
      .filter((row) => row.type === 4).length;
  }
  requireCondition(
    modernScatterTotals.rawRecordCount === 6136
      && modernScatterTotals.mappedRecordCount === 6126
      && modernScatterTotals.unresolvedRecordCount === 8
      && modernScatterTotals.outOfBoundsRecordCount === 2
      && modernScatterTotals.rawType4Count === 1083
      && modernScatterTotals.mappedType4Count === 1075
      && modernScatterTotals.unresolvedType4Count === 8
      && modernScatterTotals.outOfBoundsType4Count === 0,
    'modern-scatter-totals-mismatch',
    JSON.stringify(modernScatterTotals),
  );
  const outOfBoundsModern = Object.values(env.scatter.layoutsByZone)
    .flatMap((layout) => layout.outOfBoundsRecords)
    .map((row) => ({
      modernZoneId: row.modernZoneId,
      sourceZoneId: row.sourceZoneId,
      recordIndex: row.recordIndex,
      type: row.type,
      id: row.id,
    }));
  requireCondition(
    JSON.stringify(outOfBoundsModern)
      === JSON.stringify([
        { modernZoneId: 399, sourceZoneId: 302, recordIndex: 228, type: 3, id: 83 },
        { modernZoneId: 399, sourceZoneId: 302, recordIndex: 229, type: 3, id: 83 },
      ]),
    'modern-out-of-bounds-census-mismatch',
    JSON.stringify(outOfBoundsModern),
  );

  const matrix = {
    ...artifactBase(
      'instance-matrix.json',
      'instance-matrix',
      'Freeze all eight modern unresolved type4 rows and all 64 non-modern active-interior type4 rows without inventing modern-local placements.',
    ),
    coordinateAndPlacementPolicy: {
      modernUnresolvedRowsKeepModernLocal: true,
      nonModernRowsHaveModernLocal: false,
      nonModernRowsFoldIntoModernScatter: false,
      rawFloatsPreservedVerbatim: true,
      outlierClippedOrRelocated: false,
      generatedLandingPoints: 0,
      clientUnitsPerWorldUnit: 20,
      divisorTwentyBoundary: 'current Web offline mapping only; original loader transform remains unproven',
    },
    summary: {
      totalRows: rows.length,
      modernUnresolvedRows: 8,
      nonModernType4Rows: 64,
      modernScatterMemberRows: 8,
      nonModernRows: 64,
      nonModernModernLocalNullRows: nonModernRows.filter((row) => row.modernLocal === null).length,
      targetModelCount: targetCensus.length,
      webExportPresentModels: targetCensus.filter((row) => row.webExportPresent).length,
      webExportMissingModels: targetCensus.filter((row) => !row.webExportPresent).length,
      webExportPresentRows: nonModernRows.filter((row) =>
        row.webExportStatus === 'web-environment-export-present').length,
      webExportMissingRows: nonModernRows.filter((row) =>
        row.webExportStatus === 'web-environment-export-missing').length,
      negativeBoundExtentModernRows: negativeModern.length,
      negativeBoundExtentNonModernRows: nonModernRows
        .filter((row) => row.raw.boundExtent < 0).length,
      sourceBoundsOutlierRows: rows.filter((row) => row.sourceBoundsOutlier).length,
      flagsDistribution: countBy(rows, (row) => row.flags),
    },
    modernScatterContext: {
      selectedModernZoneId: 199,
      modernZoneIds: Object.keys(env.scatter.layoutsByZone).map(Number),
      totals: modernScatterTotals,
      unresolvedRecordIndices: unresolvedModern.map((row) => row.recordIndex),
      unresolvedIds: unresolvedModern.map((row) => row.id),
      unresolvedBoundExtents: unresolvedModern.map((row) => row.raw.boundExtent),
      mappedZ100Type4Controls: mappedZ100Type4,
      outOfBoundsRecords: outOfBoundsModern,
    },
    zoneCensus,
    targetCensus,
    rows,
  };
  return { matrix, modernModels, modernAssets, modernTextures };
}

function buildScatterResourceContract({
  env,
  envManifest,
  buffersByPath,
  grs,
  specialsTable,
  decodedSpecialsText,
  targetRecordsCensus,
}) {
  const modernModels = Object.values(env.models);
  const modernAssets = Object.values(env.assets);
  const modernTextures = Object.values(env.textures);
  const pinByPath = new Map(INPUT_PINS.map((pin) => [pin.path, pin]));
  const grsEntryRows = [];
  for (const entry of grs.byKey.specials.index.entries) {
    if (entry.name.toLowerCase().endsWith('.nif')) {
      const decoded = decodeGrsResource(
        grs.byKey.specials.buffer,
        grs.byKey.specials.index,
        entry,
      );
      requireCondition(
        decoded.subarray(0, 39).toString('latin1').startsWith('NetImmerse File Format, Version 4.2.1.0'),
        'archive-nif-header-invalid',
        entry.name,
      );
      grsEntryRows.push({
        name: entry.name,
        bytes: decoded.length,
        sha256: sha256(decoded),
      });
    }
  }
  requireCondition(
    grsEntryRows.length === 190
      && grs.byKey.specials.index.entries.length === 191,
    'archive-nif-census-mismatch',
    `nifs=${grsEntryRows.length} entries=${grs.byKey.specials.index.entries.length}`,
  );
  const archiveText = decodeArchiveEntry(grs.byKey.specials, '/specials.txt');
  requireCondition(
    archiveText.bytes.equals(buffersByPath.get('gayax-web/imports/gayax-tobjects/text/specials/specials.txt')),
    'embedded-specials-text-mismatch',
    archiveText.bytes.length,
  );
  const specialsPin = INPUT_PINS.find((pin) => pin.id === 'specials-text');
  requireCondition(
    decodedSpecialsText.physicalLineCount === 101
      && decodedSpecialsText.dataRowCount === 100
      && decodedSpecialsText.commentLine?.line === 101
      && decodedSpecialsText.commentLine?.text === '#'
      && decodedSpecialsText.endsWithNewline === false
      && decodedSpecialsText.animationFlagCounts.ani === 8
      && decodedSpecialsText.animationFlagCounts.noani === 92
      && decodedSpecialsText.exactLangIds.length === 22
      && decodedSpecialsText.nonMatchingFourthTokens.length === 1
      && decodedSpecialsText.nonMatchingFourthTokens[0].id === 49
      && decodedSpecialsText.nonMatchingFourthTokens[0].token === 'lnag'
      && decodedSpecialsText.missingFourthTokenIds.length === 77
      && decodedSpecialsText.caseInsensitiveMatchCount === 100
      && decodedSpecialsText.exactCaseMatchCount === 94
      && JSON.stringify(decodedSpecialsText.caseOnlyMismatchIds)
        === JSON.stringify([0, 1, 2, 3, 50, 85]),
    'specials-table-corpus-mismatch',
    JSON.stringify({
      lines: decodedSpecialsText.physicalLineCount,
      rows: decodedSpecialsText.dataRowCount,
      lang: decodedSpecialsText.exactLangIds.length,
      missing: decodedSpecialsText.missingFourthTokenIds.length,
    }),
  );

  const targetRecordsById = new Map(targetRecordsCensus.map((row) => [row.id, row]));
  const exportAggregate = {
    sourceShapes: 0,
    outputShapes: 0,
    skippedVisibilityShapes: 0,
    skippedUntexturedShapes: 0,
    vertexCount: 0,
    triangleCount: 0,
    exportedMeshCount: 0,
    exportedTextureCount: 0,
  };
  const targetDetails = TARGET_MODEL_PINS.map((target) => {
    const nifEntryInfo = grsEntryRows.find(
      (entry) => entry.name === `/${target.nifName}`,
    );
    requireCondition(
      nifEntryInfo
        && nifEntryInfo.bytes === target.bytes
        && nifEntryInfo.sha256 === target.sha256,
      'target-nif-pin-mismatch',
      `id=${target.id} expected=${target.bytes}/${target.sha256} got=${nifEntryInfo?.bytes}/${nifEntryInfo?.sha256}`,
    );
    const nif = decodeArchiveEntry(grs.byKey.specials, `/${target.nifName}`);
    const nifText = nif.bytes.toString('latin1');
    const ddsReferences = [...new Set(
      (nifText.match(/[A-Za-z0-9_-]+\.dds/giu) ?? []).map((value) => value.toLowerCase()),
    )].sort();
    for (const reference of ddsReferences) {
      requireCondition(
        grs.byKey.dds.byLower.has(`/${reference}`)
          && grs.byKey.png.byLower.has(`/${reference.replace(/\.dds$/u, '.png')}`),
        'target-dds-or-png-reference-missing',
        `id=${target.id} reference=${reference}`,
      );
    }
    const tableRow = specialsTable.records[target.id];
    requireCondition(
      tableRow
        && tableRow.archiveEntryName === `/${target.nifName}`
        && tableRow.animationFlag === target.animationFlag
        && tableRow.missingFourthToken === true
        && tableRow.languageFlag === null
        && tableRow.languageFlagStatus === 'C-residual-stack-not-determined',
      'target-table-facts-mismatch',
      `id=${target.id}`,
    );
    const type4Model = modernModels.find(
      (model) => model.type === 4 && model.modelId === target.id,
    ) ?? null;
    const asset = modernAssets.find((entry) => entry.id === target.assetId) ?? null;
    const exportStatus = target.webExportPresent
      ? 'web-environment-export-present'
      : 'web-environment-export-missing';
    if (!target.webExportPresent) {
      requireCondition(
        type4Model === null && asset === null,
        'unexpected-export-for-missing-target',
        `id=${target.id}`,
      );
    }
    let meshInfo = null;
    let exportedTextures = [];
    let missingExportedDdsReferences = [...ddsReferences];
    if (target.webExportPresent) {
      requireCondition(
        type4Model && asset,
        'expected-web-export-missing',
        `id=${target.id}`,
      );
      requireCondition(
        type4Model.entryName === target.nifName
          && type4Model.assetId === target.assetId,
        'target-model-catalog-mismatch',
        `id=${target.id}`,
      );
      const meshPath = `gayax-web/${asset.meshPath}`;
      const meshPin = pinByPath.get(meshPath);
      const meshBuffer = buffersByPath.get(meshPath);
      requireCondition(
        meshPin && meshBuffer && meshBuffer.length === asset.meshBytes
          && sha256(meshBuffer) === asset.meshSha256,
        'mesh-file-export-mismatch',
        `id=${target.id} path=${meshPath}`,
      );
      const meshDocument = readJsonBuffer(meshBuffer, meshPath);
      requireCondition(
        meshDocument.id === target.assetId
          && meshDocument.assetId === target.assetId
          && meshDocument.displayName === target.nifName
          && meshDocument.source.entryName === `/${target.nifName}`
          && meshDocument.source.entryBytes === target.bytes
          && meshDocument.source.entrySha256 === target.sha256
          && meshDocument.source.packageBytes === grs.metadataByKey.specials.bytes
          && meshDocument.source.packageSha256 === grs.metadataByKey.specials.sha256,
        'mesh-source-contract-mismatch',
        `id=${target.id}`,
      );
      requireCondition(
        meshDocument.summary.skippedVisibilityShapes
          === meshDocument.summary.skippedVisibilityReasons['ni-av-object-app-culled']
          && meshDocument.summary.skippedVisibilityReasons['collision-branch-name'] === 0
          && meshDocument.summary.skippedUntexturedShapes === 0
          && meshDocument.source.renderVisibilityPolicy
            === 'NiAVObject bit0 m_bAppCulled and collision-branch render heuristic only',
        'mesh-visibility-policy-mismatch',
        `id=${target.id}`,
      );
      exportedTextures = asset.textures.map((texture) => {
        const fileName = texture.fileName;
        const texturePath = `gayax-web/imports/gayax-environment-assets/textures/${fileName}`;
        const texturePin = pinByPath.get(texturePath);
        const textureBuffer = buffersByPath.get(texturePath);
        requireCondition(
          texturePin && textureBuffer
            && textureBuffer.length === texture.bytes
            && sha256(textureBuffer) === texture.sha256
            && texture.sourceNifFileName === fileName.replace(/\.png$/u, '.dds'),
          'web-texture-file-export-mismatch',
          `id=${target.id} texture=${fileName}`,
        );
        const decodedPng = decodeArchiveEntry(grs.byKey.png, `/${fileName}`);
        requireCondition(
          decodedPng.bytes.equals(textureBuffer),
          'web-texture-not-byte-identical-to-original-png-grs',
          `id=${target.id} texture=${fileName}`,
        );
        const environmentTexture = modernTextures.find(
          (entry) => entry.sourcePackage === 'specialsPng'
            && entry.fileName === fileName,
        );
        requireCondition(
          environmentTexture
            && environmentTexture.bytes === texture.bytes
            && environmentTexture.sha256 === texture.sha256
            && environmentTexture.sourceEntryName === `/${fileName}`,
          'environment-texture-catalog-mismatch',
          `id=${target.id} texture=${fileName}`,
        );
        return {
          fileName,
          repoPath: texturePath,
          bytes: textureBuffer.length,
          sha256: sha256(textureBuffer),
          byteIdenticalToOriginalPngGrs: true,
        };
      });
      const exportedDds = new Set(
        exportedTextures.map((texture) =>
          texture.fileName.replace(/\.png$/u, '.dds')),
      );
      missingExportedDdsReferences = ddsReferences.filter(
        (reference) => !exportedDds.has(reference),
      );
      meshInfo = {
        repoPath: meshPath,
        bytes: meshBuffer.length,
        sha256: sha256(meshBuffer),
        sourceShapes: meshDocument.summary.sourceShapes,
        outputShapes: meshDocument.summary.outputShapes,
        skippedVisibilityShapes: meshDocument.summary.skippedVisibilityShapes,
        skippedVisibilityReasons: meshDocument.summary.skippedVisibilityReasons,
        skippedUntexturedShapes: meshDocument.summary.skippedUntexturedShapes,
        vertexCount: meshDocument.summary.vertexCount,
        triangleCount: meshDocument.summary.triangleCount,
      };
      exportAggregate.exportedMeshCount += 1;
      exportAggregate.exportedTextureCount += exportedTextures.length;
      exportAggregate.sourceShapes += meshInfo.sourceShapes;
      exportAggregate.outputShapes += meshInfo.outputShapes;
      exportAggregate.skippedVisibilityShapes += meshInfo.skippedVisibilityShapes;
      exportAggregate.skippedUntexturedShapes += meshInfo.skippedUntexturedShapes;
      exportAggregate.vertexCount += meshInfo.vertexCount;
      exportAggregate.triangleCount += meshInfo.triangleCount;
    }
    const targetRecord = targetRecordsById.get(target.id);
    return {
      id: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      nifArchiveEntry: `/${target.nifName}`,
      nifBytes: target.bytes,
      nifSha256: target.sha256,
      nifHeader: 'NetImmerse File Format, Version 4.2.1.0',
      nifHeaderValid: true,
      recordCount: targetRecord.recordCount,
      recordsByZone: targetRecord.recordsByZone,
      firstSourceZone: Number(Object.keys(targetRecord.recordsByZone)[0]),
      table: {
        id: target.id,
        name: tableRow.name,
        animationFlag: tableRow.animationFlag,
        fourthToken: null,
        languageFlag: null,
        languageFlagStatus: tableRow.languageFlagStatus,
        exactCaseArchiveMatch: true,
      },
      ddsReferences,
      allDdsReferencesPresentInOriginalDdsGrs: true,
      allPngCounterpartsPresentInOriginalPngGrs: true,
      originalResourceStatus: 'original-specials-archive-present',
      webExportStatus: exportStatus,
      requiredStatusPair: target.webExportPresent
        ? ['original-specials-archive-present', 'web-environment-export-present']
        : ['original-specials-archive-present', 'web-environment-export-missing'],
      webAssetId: target.webExportPresent ? target.assetId : null,
      webMeshExport: meshInfo,
      webTexturesExported: exportedTextures,
      missingExportedDdsReferences,
      materialCompleteness: target.webExportPresent
        ? missingExportedDdsReferences.length === 0
          ? 'all-nif-referenced-dds-have-exported-png-counterparts'
          : 'partial-export-culled-shapes-retain-missing-dds-references'
        : 'web-environment-export-missing-original-archive-complete',
    };
  });

  const uniqueDdsReferences = [...new Set(
    targetDetails.flatMap((target) => target.ddsReferences),
  )].sort();
  requireCondition(
    targetDetails.length === 15
      && targetDetails.filter((target) => target.webExportStatus === 'web-environment-export-present').length === 9
      && targetDetails.filter((target) => target.webExportStatus === 'web-environment-export-missing').length === 6
      && uniqueDdsReferences.length === 26
      && targetDetails.reduce((sum, target) => sum + target.ddsReferences.length, 0) === 26
      && exportAggregate.exportedMeshCount === 9
      && exportAggregate.exportedTextureCount === 12
      && exportAggregate.sourceShapes === 354
      && exportAggregate.outputShapes === 15
      && exportAggregate.skippedVisibilityShapes === 339
      && exportAggregate.skippedUntexturedShapes === 0
      && exportAggregate.vertexCount === 1963
      && exportAggregate.triangleCount === 1736,
    'scatter-resource-aggregate-mismatch',
    JSON.stringify({ targets: targetDetails.length, dds: uniqueDdsReferences.length, exportAggregate }),
  );

  return {
    ...artifactBase(
      'scatter-resource-contract.json',
      'scatter-resource-contract',
      'Resolve all 15 original type4 NIFs through the 150-slot specials table, the original GRS archives, and the nine present versus six Web-missing exports.',
    ),
    statusSemantics: {
      originalArchivePresent: 'original-specials-archive-present',
      webExportPresent: 'web-environment-export-present',
      webExportMissing: 'web-environment-export-missing',
      neverLabelOriginalResourceMissing: true,
      requiredMissingPair: [
        'original-specials-archive-present',
        'web-environment-export-missing',
      ],
    },
    specialsTable: {
      path: 'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
      repoPin: {
        bytes: specialsPin.bytes,
        sha256: specialsPin.sha256,
      },
      embeddedInSpecialsGrs: {
        entryName: '/specials.txt',
        bytes: archiveText.bytes.length,
        sha256: sha256(archiveText.bytes),
        byteIdenticalToImportedText: true,
      },
      physicalLineCount: decodedSpecialsText.physicalLineCount,
      dataRowCount: decodedSpecialsText.dataRowCount,
      endsWithNewline: decodedSpecialsText.endsWithNewline,
      lineEnding: decodedSpecialsText.lineEnding,
      terminator: decodedSpecialsText.commentLine,
      idRange: { min: 0, max: 99, contiguous: true },
      animationFlagCounts: decodedSpecialsText.animationFlagCounts,
      exactLangTokenCount: decodedSpecialsText.exactLangIds.length,
      nonMatchingFourthTokenRows: decodedSpecialsText.nonMatchingFourthTokens,
      missingFourthTokenCount: decodedSpecialsText.missingFourthTokenIds.length,
      targetMissingFourthTokenCount: 15,
      exactCaseMatchCount: decodedSpecialsText.exactCaseMatchCount,
      caseInsensitiveMatchCount: decodedSpecialsText.caseInsensitiveMatchCount,
      caseOnlyMismatchIds: decodedSpecialsText.caseOnlyMismatchIds,
      targetCaseMatch: 'all-15-exact-case',
      languageFlagBoundary: {
        fourthTokenBuffer: 'local_434',
        parserDoesNotClearFourthTokenBuffer: true,
        targetLanguageFlag: null,
        status: 'C-residual-stack-not-determined',
        explicitLnagIsNotLang: true,
      },
    },
    tableCapacity: {
      objectRelativeOffset: '0x00007de4',
      entryStrideBytes: 12,
      capacity: 150,
      loadedFileRows: 100,
      zeroInitializedSlots: 150,
      emptySlots: 50,
      emptySlotIds: Array.from({ length: 50 }, (_, index) => index + 100),
      unresolvedModernIds: [100, 101, 102, 103, 104, 105, 106, 107],
      unresolvedModernSlotStatus: 'zero-initialized-empty-name-slots',
      classification: 'empty-slot-name-resolution-boundary-inside-capacity-150',
      simpleArrayOutOfBounds: false,
      dispatcher: 'FUN_00584fd0',
      resolver: 'FUN_005823b0',
      loader: 'FUN_00578720',
      parser: 'FUN_00578440',
    },
    archives: [
      grs.metadataByKey.specials,
      grs.metadataByKey.dds,
      grs.metadataByKey.png,
    ],
    archiveSummary: {
      specialsEntryCount: 191,
      specialsNifCount: 190,
      specialsTableEntryCount: 1,
      allArchiveNifHeadersValid: true,
      ddsEntryCount: 618,
      pngEntryCount: 626,
      targetNifCount: 15,
      targetDdsReferenceOccurrences: 26,
      targetUniqueDdsReferences: 26,
      exportedAssetIds: {
        present: targetDetails
          .filter((target) => target.webExportStatus === 'web-environment-export-present')
          .map((target) => target.assetId),
        missing: targetDetails
          .filter((target) => target.webExportStatus === 'web-environment-export-missing')
          .map((target) => target.assetId),
      },
    },
    exportAggregate: {
      ...exportAggregate,
      allSkippedVisibilityShapesAreStaticAppCulled: true,
      skippedVisibilityReasons: {
        niAvObjectAppCulled: 339,
        collisionBranchName: 0,
      },
      runtimeVisibilityProven: false,
      collisionCandidacyProven: false,
      arockPartialMaterialBoundary: {
        assetIds: ['special-ge-arock-1', 'special-ge-arock-2', 'special-ge-arock-3'],
        referencedDdsCount: 6,
        exportedPngCount: 3,
        missingCulledShapeDdsReferences: [
          'ge_arock_1_01.dds',
          'ge_arock_2_01.dds',
          'ge_arock_3_01.dds',
        ],
        conclusion: 'culled shapes were omitted by the current exporter; material completeness is not established',
      },
    },
    targets: targetDetails,
  };
}

function extractTsvSection(text, sectionName) {
  const lines = text.split(/\r?\n/u);
  const begin = lines.indexOf(`${sectionName}_BEGIN`);
  const end = lines.indexOf(`${sectionName}_END`);
  requireCondition(
    begin >= 0 && end > begin,
    'tsv-section-missing',
    sectionName,
  );
  const exitLine = lines.slice(begin + 1, end).find(
    (line) => line.startsWith(`${sectionName}_EXIT=`),
  );
  requireCondition(
    exitLine === `${sectionName}_EXIT=0`,
    'tsv-section-nonzero-exit',
    `${sectionName}: ${exitLine}`,
  );
  return lines
    .slice(begin + 1, end)
    .filter((line) => !line.startsWith(`${sectionName}_EXIT=`));
}

function buildJoinSpecialsContract({
  rootDirectory,
  buffersByPath,
  objects,
  e88Evidence,
  e88ObjectJoin,
  e177QstInput,
}) {
  const tsvBuffer = buffersByPath.get(
    'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
  );
  const tsvText = tsvBuffer.toString('utf8');
  requireCondition(
    tsvBuffer.length === 21597 && rawLineCount(tsvText) === 408,
    'e177-tsv-shape-mismatch',
    `bytes=${tsvBuffer.length} lines=${rawLineCount(tsvText)}`,
  );
  const failRowLines = extractTsvSection(tsvText, 'JOIN_FAIL_OBJ');
  const countLines = extractTsvSection(tsvText, 'JOIN_FAIL_COUNTS');
  requireCondition(
    failRowLines.length === 2 && countLines.length === 1,
    'e177-failed-join-section-shape-mismatch',
    JSON.stringify({ failRowLines, countLines }),
  );
  const tsvRows = failRowLines.map((line) => line.split('\t'));
  const tsvCounts = countLines[0].split('\t').map(Number);
  requireCondition(
    JSON.stringify(tsvRows)
      === JSON.stringify([
        ['520002', '5200809', '520002', '520002', 'NULL'],
        ['9900000', '990000', '101', 'NULL', 'NULL'],
      ])
      && JSON.stringify(tsvCounts) === JSON.stringify([2378, 1, 2]),
    'e177-failed-join-raw-mismatch',
    JSON.stringify({ tsvRows, tsvCounts }),
  );

  const objectIds = objects.objects.map((row) => row.ObjectId);
  const objectSpawnIds = objects.objectSpawns.map((row) => row.ObjectSpawnId);
  const spawnGroupIds = objects.spawnGroups.map((row) => row.SpawnGroupID);
  requireCondition(
    new Set(objectIds).size === 1204
      && new Set(objectSpawnIds).size === 2378
      && new Set(spawnGroupIds).size === 32069,
    'objects-uniqueness-mismatch',
    JSON.stringify({
      objects: objectIds.length,
      objectSpawns: objectSpawnIds.length,
      spawnGroups: spawnGroupIds.length,
    }),
  );
  const matchedObjects = objects.objectSpawns.filter(
    (row) => row.objectLookupStatus === 'matched',
  );
  const matchedSpawnGroups = objects.objectSpawns.filter(
    (row) => row.spawnGroupLookupStatus === 'matched',
  );
  const fullyMatched = objects.objectSpawns.filter(
    (row) => row.objectLookupStatus === 'matched'
      && row.spawnGroupLookupStatus === 'matched',
  );
  const fullyMatchedType8 = fullyMatched.filter(
    (row) => row.spawnGroup.type === 8,
  );
  const failedRows = objects.objectSpawns.filter(
    (row) => row.objectLookupStatus !== 'matched'
      || row.spawnGroupLookupStatus !== 'matched',
  );
  requireCondition(
    matchedObjects.length === 2377
      && matchedSpawnGroups.length === 2376
      && fullyMatched.length === 2376
      && fullyMatchedType8.length === 2370
      && fullyMatched.length - fullyMatchedType8.length === 6
      && failedRows.length === 2
      && objects.missingObjectSpawns.length === 1
      && objects.missingSpawnGroups.length === 2,
    'objects-join-census-mismatch',
    JSON.stringify({
      matchedObjects: matchedObjects.length,
      matchedSpawnGroups: matchedSpawnGroups.length,
      fullyMatched: fullyMatched.length,
      fullyMatchedType8: fullyMatchedType8.length,
      failedRows: failedRows.length,
    }),
  );
  const row520002 = failedRows.find((row) => row.ObjectSpawnId === 520002);
  const row9900000 = failedRows.find((row) => row.ObjectSpawnId === 9900000);
  requireCondition(
    row520002
      && row520002.SpawnGroupId === 5200809
      && row520002.ObjectId === 520002
      && row520002.objectLookupStatus === 'matched'
      && row520002.spawnGroupLookupStatus === 'missing'
      && row520002.object.model === 1007
      && row520002.object.category === 12
      && row520002.object.categoryLabel === 'barrier'
      && row520002.object.name === 1012
      && row520002.object.nameText === '人类'
      && row520002.object.height === 100
      && row520002.spawnGroup === null
      && row9900000
      && row9900000.SpawnGroupId === 990000
      && row9900000.ObjectId === 101
      && row9900000.objectLookupStatus === 'missing'
      && row9900000.spawnGroupLookupStatus === 'missing'
      && row9900000.object === null
      && row9900000.spawnGroup === null
      && !objects.objects.some((row) => row.ObjectId === 101),
    'objects-failed-row-mismatch',
    JSON.stringify({ row520002, row9900000 }),
  );
  const missingEdges = [];
  for (const row of failedRows) {
    if (row.objectLookupStatus !== 'matched') {
      missingEdges.push({
        from: { kind: 'ObjectSpawn', id: row.ObjectSpawnId },
        to: { kind: 'Object', id: row.ObjectId },
        status: 'missing',
      });
    }
    if (row.spawnGroupLookupStatus !== 'matched') {
      missingEdges.push({
        from: { kind: 'ObjectSpawn', id: row.ObjectSpawnId },
        to: { kind: 'SpawnGroup', id: row.SpawnGroupId },
        status: 'missing',
      });
    }
  }
  requireCondition(
    JSON.stringify(missingEdges)
      === JSON.stringify([
        { from: { kind: 'ObjectSpawn', id: 520002 }, to: { kind: 'SpawnGroup', id: 5200809 }, status: 'missing' },
        { from: { kind: 'ObjectSpawn', id: 9900000 }, to: { kind: 'Object', id: 101 }, status: 'missing' },
        { from: { kind: 'ObjectSpawn', id: 9900000 }, to: { kind: 'SpawnGroup', id: 990000 }, status: 'missing' },
      ]),
    'objects-missing-edge-mismatch',
    JSON.stringify(missingEdges),
  );
  requireCondition(
    e88Evidence.objectSpawnJoin.summary.objectSpawnRows === 2378
      && e88Evidence.objectSpawnJoin.summary.objectSpawnMissingObjectRows === 1
      && e88Evidence.objectSpawnJoin.summary.objectSpawnMissingSpawnGroupRows === 2
      && e88ObjectJoin.summary.objectSpawnMissingObjectRows === 1
      && e88ObjectJoin.summary.objectSpawnMissingSpawnGroupRows === 2
      && e88ObjectJoin.anomalies.missingObjectRows.length === 1
      && e88ObjectJoin.anomalies.missingSpawnGroupRows.length === 2,
    'e88-join-count-crosscheck-mismatch',
    'E88 failed-row counts',
  );
  requireCondition(
    e177QstInput.eventAndObjectInputs.objectCensus.joinFailCounts.checkedObjectSpawnRows === 2378
      && e177QstInput.eventAndObjectInputs.objectCensus.joinFailCounts.missingObjectRows === 1
      && e177QstInput.eventAndObjectInputs.objectCensus.joinFailCounts.missingSpawnGroupRows === 2
      && e177QstInput.eventAndObjectInputs.objectCensus.joinFailCounts.missingEdgeCount === 3
      && e177QstInput.eventAndObjectInputs.objectCensus.joinFailCounts.failedRows.length === 2,
    'e177-join-count-crosscheck-mismatch',
    'E177 joinFailCounts',
  );

  const serverEvidence = e88Evidence.binaryEvidence.server;
  const findServerFunction = (name) => serverEvidence.functions.find(
    (row) => row.name === name,
  );
  const requiredServerFunctions = [
    'read_objectspawn_table',
    'spawn_object_in_group',
    'make_spawn_object',
    'DoZoneSpawn98',
  ];
  const requiredAddresses = {
    read_objectspawn_table: '0x08058a58',
    spawn_object_in_group: '0x0808bc9c',
    make_spawn_object: '0x0808aa4c',
    DoZoneSpawn98: '0x0808de1c',
  };
  for (const name of requiredServerFunctions) {
    const entry = findServerFunction(name);
    requireCondition(
      entry && entry.address === requiredAddresses[name] && entry.passed === true,
      'e88-server-function-crosscheck-mismatch',
      `${name}: ${entry?.address}`,
    );
  }
  const e88Contract = e88ObjectJoin.contract;
  requireCondition(
    e88Contract.objectSpawnToTobType4.established === false
      && e88Contract.objectSpawnToTobType4.joinKey === null
      && e88Contract.serverQuery.address === '0x08058a58'
      && e88Contract.serverQuery.literalSpawnGroupType === 8
      && e88Contract.clientSobjectResolution.opcode === '0x01b1'
      && e88Contract.clientSobjectResolution.fixture1012.rawModelId === 1012
      && e88Contract.clientSobjectResolution.fixture1012.normalizedModelId === 112
      && e88Contract.clientSobjectResolution.fixture1012.acceptedBy300Gate === true
      && e88Contract.clientSobjectResolution.fixture1012.expectedArchiveEntry === '/1012.NIF'
      && e88Contract.clientSobjectResolution.fixture1012.archiveContainsEntry === false,
    'e88-object-chain-boundary-mismatch',
    'E88 object-spawn/type4 boundary',
  );
  const localServerPath = path.join(
    rootDirectory,
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
    'zoned',
  );
  const localServerBinaryAvailable = fs.existsSync(localServerPath);
  const orderedFailRows = [row520002, row9900000].map((row) => ({
    ObjectSpawnId: row.ObjectSpawnId,
    SpawnGroupId: row.SpawnGroupId,
    ObjectId: row.ObjectId,
    CastleId: row.CastleId,
    objectLookupStatus: row.objectLookupStatus,
    spawnGroupLookupStatus: row.spawnGroupLookupStatus,
    object: row.object,
    spawnGroup: row.spawnGroup,
    missingEdges: missingEdges
      .filter((edge) => edge.from.id === row.ObjectSpawnId)
      .map((edge) => ({ kind: edge.to.kind, id: edge.to.id })),
  }));
  return {
    ...artifactBase(
      'join-specials-contract.json',
      'join-specials-contract',
      'Reconcile frozen E177/E88 object-spawn failures with the client specials resource chain while keeping both chains explicitly separate.',
    ),
    frozenE177Tsv: {
      path: 'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
      bytes: tsvBuffer.length,
      lines: rawLineCount(tsvText),
      sha256: sha256(tsvBuffer),
      sectionNames: ['JOIN_FAIL_OBJ', 'JOIN_FAIL_COUNTS'],
      rows: tsvRows,
      counts: {
        checkedObjectSpawnRows: tsvCounts[0],
        missingObjectRows: tsvCounts[1],
        missingSpawnGroupRows: tsvCounts[2],
      },
    },
    objectJoinCensus: {
      objectRows: objects.objects.length,
      uniqueObjectIds: new Set(objectIds).size,
      objectSpawnRows: objects.objectSpawns.length,
      uniqueObjectSpawnIds: new Set(objectSpawnIds).size,
      spawnGroupRows: objects.spawnGroups.length,
      uniqueSpawnGroupIds: new Set(spawnGroupIds).size,
      objectSpawnMatchedObjectRows: matchedObjects.length,
      objectSpawnMissingObjectRows: objects.missingObjectSpawns.length,
      objectSpawnMatchedSpawnGroupRows: matchedSpawnGroups.length,
      objectSpawnMissingSpawnGroupRows: objects.missingSpawnGroups.length,
      objectSpawnFullyMatchedRows: fullyMatched.length,
      type8FullyMatchedRows: fullyMatchedType8.length,
      matchedNonType8Rows: fullyMatched.length - fullyMatchedType8.length,
      spawnGroupTypeCounts: countBy(objects.spawnGroups, (row) => row.type),
      uniqueFailedRows: failedRows.length,
      missingEdgeCount: missingEdges.length,
      failedRows: orderedFailRows,
      missingEdges,
      overlapCorrection: {
        oldWording: 'three ObjectSpawn rows',
        reconciledFact: 'two unique failed rows and three missing edges; row 9900000 contributes two edges',
        missingObjectRows: 1,
        missingSpawnGroupRows: 2,
        overlaps: [9900000],
      },
    },
    serverSpawnChain: {
      provenance: 'frozen E88 artifacts; server ELF is not present locally for re-hash in this round',
      serverBinaryAvailableLocally: localServerBinaryAvailable,
      functions: requiredServerFunctions.map((name) => ({
        name,
        address: requiredAddresses[name],
      })),
      wireOpcode: '0x01b1',
      modelResourceRule: 'Object.model -> Resource/sobject.grs:/%04d.NIF',
      clientDispatchChain: 'FUN_0045c380 -> FUN_00446ec0 -> FUN_00408ed0',
      model1012Boundary: {
        rawModelId: 1012,
        normalizedModelId: 112,
        acceptedBy300Gate: true,
        expectedArchiveEntry: '/1012.NIF',
        archiveContainsEntry: false,
        conclusion: 'fails original-id sobject lookup rather than normalization gate',
      },
    },
    noStaticType4ObjectSpawnJoin: {
      established: false,
      joinKey: null,
      boundary: 'ObjectSpawn/Object.model resolves through server SPAWN_OBJECT to Resource/sobject.grs; .tob type4.id resolves through static specials.txt to Resource/TObjects/specials.grs. No numeric, name, or asset join is established.',
      type4Input: 'specials.txt index 0..99 -> specials.grs',
      objectSpawnInput: 'Object.model -> sobject.grs',
    },
    lifecycleBoundary: {
      staticLifecycleFrozenInE88: true,
      wireSpawnRecordDeclaredLength: 296,
      wireSpawnRecordTotalBytes: 300,
      runtimeFallbackObserved: false,
      runtimeVisibilityObserved: false,
      runtimeDespawnObserved: false,
      runtimeClaim: false,
    },
  };
}

const RESIDUAL_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: 'E179-R01',
    status: 'open',
    grade: 'B/C',
    area: 'modern-type4-empty-slots',
    statement: 'Modern zone 199 scatter resolves ids 100..107 to zero-initialized empty slots inside the 150-entry specials table; no table row or model id exists.',
    boundary: 'Empty-slot/name resolution boundary under capacity; not a simple array-out-of-bounds condition.',
    unobserved: ['original map-specific override behavior', 'runtime log or fallback for empty slots'],
    nextEvidence: 'Inspect original runtime behavior for ids 100..107 or adopt an explicit quarantine policy with no inferred model.',
  }),
  Object.freeze({
    id: 'E179-R02',
    status: 'open',
    grade: 'B/C',
    area: 'non-modern-active-interior-placement',
    statement: 'All 64 target non-modern type4 records sit in active independent interiors 120/121/221/321; E135 keeps them outside modern scatter while documenting original/current resolver divergence.',
    boundary: 'Raw placements and specials binding are static; active-interior render/placement composition and resolver runtime remain open.',
    unobserved: ['authoritative interior placement', 'runtime split resolver outcome'],
    nextEvidence: 'Exercise an active interior with original and current loaders while preserving raw coordinates and E135 ownership.',
  }),
  Object.freeze({
    id: 'E179-R03',
    status: 'open',
    grade: 'B/C',
    area: 'outlier-extent-and-culling',
    statement: 'z321 record 0 is preserved verbatim with an extreme out-of-bounds placement; seven modern rows carry negative boundExtent and one carries 22410.8046875.',
    boundary: 'No clipping, relocation, landing point, or culling verdict is derived from raw values.',
    unobserved: ['original boundExtent sign semantics', 'culling behavior for negative/oversized extents'],
    nextEvidence: 'Trace original culling and placement for controlled extreme-coordinate and negative-extent fixtures.',
  }),
  Object.freeze({
    id: 'E179-R04',
    status: 'open',
    grade: 'C',
    area: 'specials-language-and-case-semantics',
    statement: 'All 15 target rows omit the fourth token and id 49 carries lnag; 77 table rows omit the fourth token. The parser leaves local_434/local_468 uncleared and exact case-folding semantics remain unexecuted.',
    boundary: 'Missing fourth tokens retain C-level residual-stack uncertainty; lnag is not lang; 100 case-insensitive vs 94 exact-case matches do not prove runtime folding/material-slot behavior.',
    unobserved: ['residual stack values in original runtime', 'case-folding and material resolver behavior'],
    nextEvidence: 'Run a controlled mixed-case and missing-token specials fixture under the original client or debugger.',
  }),
  Object.freeze({
    id: 'E179-R05',
    status: 'open',
    grade: 'B/C',
    area: 'web-export-gaps-and-visibility',
    statement: 'The original archive contains all 15 target NIFs and 26 DDS references, while the Web export misses six target models (14 non-modern records) and omits 339 static app-culled shapes.',
    boundary: 'Original resources are present; only the Web environment export is incomplete. Static appCulled flags and heuristic collision policy do not prove runtime visibility; arock exports retain three unreferenced missing _01 DDS material counterparts.',
    unobserved: ['runtime visibility', 'collision candidacy', 'material bindings for culled shapes'],
    nextEvidence: 'Trace original rendering/material binding for arock and missing exports, then validate runtime visibility against controlled assets.',
  }),
  Object.freeze({
    id: 'E179-R06',
    status: 'open',
    grade: 'A/B/C',
    area: 'failed-object-join-runtime-fallback',
    statement: 'Two unique ObjectSpawn rows fail with three missing edges: 520002->SpawnGroup 5200809, 9900000->Object 101, and 9900000->SpawnGroup 990000.',
    boundary: 'Static strict-join failure is closed; whether the original server rejects, retries, logs, or substitutes these rows at runtime is not observed.',
    unobserved: ['runtime fallback for orphan rows', 'retirement or repair status'],
    nextEvidence: 'Replay a minimal isolated dataset containing both orphan patterns and capture server behavior.',
  }),
  Object.freeze({
    id: 'E179-R07',
    status: 'open',
    grade: 'B/C',
    area: 'type4-vs-objectspawn-lifecycle',
    statement: 'Static type4/specials loading and the E88 server 0x01b1 spawn/visibility/despawn lifecycle are separate chains with no established join.',
    boundary: 'No static join, runtime timing, visibility transition, or despawn observation is claimed.',
    unobserved: ['cross-chain runtime equivalence', 'spawn/visibility/despawn timing'],
    nextEvidence: 'Capture original 0x01b1 spawn and despawn traffic while crossing visibility boundaries, alongside type4 scene loads.',
  }),
]);

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  {
    id: 'E179-I01',
    status: 'required-before-runtime-closure',
    requirement: 'Keep all 72 matrix rows raw-verified and never fold the 64 active-interior rows into modern scatter or synthesize modern-local coordinates.',
  },
  {
    id: 'E179-I02',
    status: 'required-before-runtime-closure',
    requirement: 'Treat ids 100..107 as empty slots inside capacity 150 and fail closed or quarantine them; do not infer models or label a simple array overflow.',
  },
  {
    id: 'E179-I03',
    status: 'required-before-runtime-closure',
    requirement: 'Preserve E135 active-interior ownership and its original/current resolver divergence as separate evidence; do not relabel non-modern source coordinates.',
  },
  {
    id: 'E179-I04',
    status: 'required-before-runtime-closure',
    requirement: 'Preserve raw outlier coordinates and signed boundExtent values verbatim; do not clip, relocate, or derive landing/culling truth without runtime evidence.',
  },
  {
    id: 'E179-I05',
    status: 'required-before-runtime-closure',
    requirement: 'Keep missing fourth-token language fields unresolved, treat lnag as distinct from lang, and validate case folding and material resolution dynamically.',
  },
  {
    id: 'E179-I06',
    status: 'required-before-runtime-closure',
    requirement: 'Report six targets as original-archive-present plus Web-export-missing; keep appCulled and arock partial-material boundaries explicit and do not assert runtime visibility.',
  },
  {
    id: 'E179-I07',
    status: 'required-before-runtime-closure',
    requirement: 'Keep ObjectSpawn/sobject and .tob type4/specials chains separate, quarantine the two failed rows and three missing edges, and do not invent a static join.',
  },
  {
    id: 'E179-I08',
    status: 'required-before-runtime-closure',
    requirement: 'Treat E88 0x01b1 lifecycle as static provenance only until spawn, visibility, and despawn behavior is observed in an original runtime session.',
  },
]);

function buildImplementationContract({
  binaryContract,
  instanceMatrix,
  e142Contract,
  e135Evidence,
}) {
  const e142SpanIdByE179Id = {
    FUN_00582f90: 'fun00582f90',
    FUN_00582ed0: 'fun00582ed0',
    FUN_00583220: 'fun00583220',
    FUN_00584fd0: 'fun00584fd0',
    FUN_005834d0: 'fun005834d0',
    FUN_005823b0: 'fun005823b0',
    FUN_005843f0: 'fun005843f0',
    FUN_00578720: 'fun00578720',
    FUN_00578440: null,
  };
  const expectedE142Spans = new Map(
    e142Contract.codeSpans.map((span) => [span.id, span]),
  );
  const e142CrossChecks = binaryContract.codeSpans
    .filter((span) => e142SpanIdByE179Id[span.id] !== null)
    .map((span) => {
      const expected = expectedE142Spans.get(e142SpanIdByE179Id[span.id]);
      requireCondition(
        expected !== undefined
          && expected.bytes === span.bytes
          && expected.sha256 === span.sha256
          && expected.start === span.start
          && expected.endInclusive === span.endInclusive
          && expected.match === true,
        'e142-code-span-crosscheck-mismatch',
        span.id,
      );
      return { id: span.id, matched: true };
    });
  const e142CallMap = new Map(
    e142Contract.callAnchors.map((anchor) => [anchor.id, anchor]),
  );
  const e142CallIdByE179Id = {
    'loader-a-to-transform': 'builderA-to-transform',
    'loader-a-to-dispatcher': 'builderA-to-dispatcher',
    'loader-b-to-transform': 'builderB-to-transform',
    'loader-b-to-dispatcher': 'builderB-to-dispatcher',
    'dispatcher-a-case4-to-loader-a': 'dispatcherA-case4-to-specialA',
    'dispatcher-b-case4-to-loader-b': 'dispatcherB-case4-to-specialB',
    'type7-prep-to-target': 'type7-prep-to-target',
    'tob-dispatch-to-family-loader': 'ac10-to-familyLoader',
    'family-helper-to-family-loader': 'familyHelper-to-familyLoader',
    'family-loader-to-helper': 'familyLoader-to-helperA',
  };
  const e142CallCrossChecks = Object.entries(e142CallIdByE179Id).map(([id, e142Id]) => {
    const actual = binaryContract.callAnchors.find((anchor) => anchor.id === id);
    const expected = e142CallMap.get(e142Id);
    requireCondition(
      actual && expected
        && actual.site === expected.callsite
        && actual.resolvedTarget === expected.resolvedTarget
        && expected.passed === true,
      'e142-call-anchor-crosscheck-mismatch',
      id,
    );
    return { id, matched: true };
  });
  requireCondition(
    e142Contract.rawTobLoaderCoordinateFlow.conclusion.rawSourceCoordinatesDirectlyCopied === true
      && e142Contract.rawTobLoaderCoordinateFlow.conclusion.ordinaryLoaderCallsTerrainSampler === false
      && e142Contract.rawTobLoaderCoordinateFlow.conclusion.grassFamilyMetadataCallsTerrainSampler === true
      && e142Contract.typeDispatch.establishedRows.some(
        (row) => row.type === 4
          && row.resolution === 'E88 specials.txt -> specials.grs; unrelated to family==4',
      )
      && e142Contract.typeDispatch.boundary.includes(
        'no join between type7 or family metadata and ObjectSpawn is claimed',
      )
      && e135Evidence.evidenceId === 'E135'
      && e135Evidence.runtimeClaim === false,
    'parent-contract-boundary-mismatch',
    'E142/E135 boundary',
  );
  const webSourcePin = INPUT_PINS.find((pin) => pin.id === 'environment-layout-source');
  const currentWebLines = Object.fromEntries(
    binaryContract.currentWebAnchors.map((anchor) => [anchor.id, anchor.line]),
  );
  return {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Bind binary/decomp source anchors, current Web transform semantics, E135 ownership, seven open residuals, and fail-closed implementation requirements.',
    ),
    binaryAndDecompContract: binaryContract,
    e142CrossCheck: {
      frozenContractPin: {
        path: 'gayax-web/output/reverse-e142-map-grounding-source-attribution/binary-source-geometry-contract.json',
        sha256: INPUT_PINS.find((pin) => pin.id === 'e142-contract').sha256,
      },
      codeSpanMatches: e142CrossChecks,
      callAnchorMatches: e142CallCrossChecks,
      loaderRawCoordinateCopyProven: true,
      ordinaryLoaderTerrainSamplerCallCount: 0,
      grassFamilyTerrainSamplerCallCount: 2,
      grassFamilyIsSeparateFromTobType4: true,
    },
    currentWebTransformContract: {
      source: {
        path: 'gayax-web/src/environment-layout.js',
        bytes: webSourcePin.bytes,
        sha256: webSourcePin.sha256,
        lines: currentWebLines,
      },
      scale: {
        rule: 'abs(transformB), or 1 when zero/nonfinite',
        verifiedOfflineMapping: true,
        originalLoaderTransformClosed: false,
      },
      rotation: {
        lowByteQuarterTurns: 'flagsLowByte % 4',
        bit15AxisRule: 'bit15 clear -> client-x; bit15 set -> client-y',
        yawSource: 'transformA',
        zeroFlagsAxis: null,
        otherFlagBits: 'unverified',
        rawFlagsPreserved: true,
      },
      coordinates: {
        clientUnitsPerWorldUnit: 20,
        serverWorldX: 'clientWorldX / 20',
        serverWorldY: 'clientWorldY / 20',
        elevationWorld: 'elevation / 20',
        modernLocalX: 'serverWorldX - modernBounds.minX',
        modernLocalY: 'serverWorldY - modernBounds.minY',
        divisorTwentyStatus: 'current Web offline mapping only; not proven original loader transform',
      },
      semanticBoundary: {
        verifiedCurrentWebOfflineMapping: true,
        originalLoaderTransformClosed: false,
        directTerrainSamplingByOrdinaryLoadersProven: false,
        otherFlagBitsVerified: false,
      },
    },
    ownershipContract: {
      source: {
        path: 'gayax-web/output/reverse-e135-zone-ownership-closure/zone-ownership-matrix.json',
        sha256: INPUT_PINS.find((pin) => pin.id === 'e135-matrix').sha256,
      },
      zones: instanceMatrix.zoneCensus,
      rule: 'active independent playable interiors with direct TOB/NIF; do not compute modern-local coordinates or fold into modern scatter',
    },
    placementAndVisibilityPolicy: {
      modernUnresolvedRows: {
        count: 8,
        preserveModernLocal: true,
        modelInferenceForbidden: true,
        emptySlotBoundary: 'capacity-150-empty-slots',
      },
      nonModernRows: {
        count: 64,
        preserveRawCoordinates: true,
        modernLocalMustBeNull: true,
        activeInteriorOwnershipFromE135: true,
        outlierRecord: {
          sourceZoneId: 321,
          recordIndex: 0,
          id: 69,
          raw: instanceMatrix.rows.find(
            (row) => row.sourceZoneId === 321 && row.recordIndex === 0,
          ).raw,
          preserveVerbatim: true,
          generatedLandingPoint: null,
        },
      },
      negativeBoundExtent: {
        modernCount: 7,
        nonModernCount: 0,
        status: 'unresolved-absolute-radius-for-culling',
        clamped: false,
      },
      exportVisibility: {
        staticSkippedAppCulledShapes: 339,
        runtimeVisibilityProven: false,
        collisionCandidacyProven: false,
        partialArockMaterialsExplicit: true,
      },
    },
    residuals: RESIDUAL_DEFINITIONS,
    residualSummary: {
      total: RESIDUAL_DEFINITIONS.length,
      open: RESIDUAL_DEFINITIONS.filter((residual) => residual.status === 'open').length,
      closedThisRound: 0,
      ids: RESIDUAL_DEFINITIONS.map((residual) => residual.id),
    },
    implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
    runtimeClaim: false,
  };
}

function buildEvidenceDocument({
  rootDirectory,
  pinnedInputs,
  binaryContract,
  matrix,
  scatterContract,
  joinContract,
  implementationContract,
}) {
  const corrections = [
    {
      id: 'E179-COR-01',
      subject: 'failed ObjectSpawn row count wording',
      prior: 'E88 residual wording says three ObjectSpawn rows',
      corrected: 'two unique failed rows and three missing edges; row 9900000 accounts for two edges',
      artifactBasis: [
        'gayax-web/output/reverse-e88-map-object-join/object-spawn-join.json',
        'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
        'gayax-web/imports/gayax-objects.json',
      ],
    },
    {
      id: 'E179-COR-02',
      subject: 'ids 100..107 capacity classification',
      prior: 'E88-type wording calls ids 100..107 outside the table',
      corrected: 'ids 100..107 are inside the 150-entry table but fall outside the 100 loaded file rows and hit zero-initialized empty-name slots',
      artifactBasis: [
        'gayax-web/output/rea-buildings/functions/0x578720.c',
        'gayax-web/output/rea-buildings/functions/0x578440.c',
        'gayax-web/output/rea-type-dispatch/functions/0x584fd0.c',
      ],
    },
    {
      id: 'E179-COR-03',
      subject: 'archive format string virtual address',
      prior: 'working draft recorded 0x00808e50 for /tobjects/specials/%s',
      corrected: 'independent PE byte read confirms 0x00808e68; 0x00808e50 lands inside the disk-path string',
      artifactBasis: [
        'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        'gayax-web/output/rea-building-loaders/functions/0x5823b0.c',
      ],
    },
  ];
  return {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Freeze the E179 evidence index, pins, corrections, summaries, and explicit non-claims for map scatter and specials residual closure.',
    ),
    evidenceGrades: {
      A: 'Pinned original bytes, GRS double-XOR decode, PE32 spans/calls, decompiled parser/dispatcher, raw TOB records, and frozen TSV/object joins.',
      B: 'Pinned current Web environment export, environment-layout source, E135/E142/E88/E177 integration, and deterministic recomputation.',
      C: 'Runtime transform authority, visibility/culling, fallback behavior, language residual-stack values, and lifecycle timing remain unobserved.',
    },
    inputPins: pinnedInputs,
    sourceInventory: {
      pinCount: pinnedInputs.length,
      clientBinary: pinnedInputs.find((pin) => pin.id === 'client-gayax-bin'),
      originalArchivePinCount: ORIGINAL_ARCHIVE_PINS.length,
      rawTobFileCount: TOB_FILE_PINS.length,
      upstreamEvidencePinCount: UPSTREAM_EVIDENCE_PINS.length,
      decompAndSourcePinCount: SOURCE_AND_DECOMP_PINS.length,
      assetExportPinCount: ASSET_EXPORT_PINS.length,
    },
    census: {
      modernUnresolvedType4Rows: matrix.summary.modernUnresolvedRows,
      nonModernType4Rows: matrix.summary.nonModernType4Rows,
      combinedRows: matrix.summary.totalRows,
      targetModels: matrix.summary.targetModelCount,
      webExportPresentModels: matrix.summary.webExportPresentModels,
      webExportMissingModels: matrix.summary.webExportMissingModels,
      webExportPresentRows: matrix.summary.webExportPresentRows,
      webExportMissingRows: matrix.summary.webExportMissingRows,
      sourceZones: [120, 121, 221, 321],
      targetIds: TARGET_MODEL_PINS.map((target) => target.id),
      negativeBoundExtentModernRows: matrix.summary.negativeBoundExtentModernRows,
      negativeBoundExtentNonModernRows: matrix.summary.negativeBoundExtentNonModernRows,
      sourceBoundsOutlierRows: matrix.summary.sourceBoundsOutlierRows,
    },
    binarySummary: {
      peImage: binaryContract.peImage,
      codeSpanCount: binaryContract.codeSpans.length,
      rawAnchorCount: binaryContract.rawAnchors.length,
      callAnchorCount: binaryContract.callAnchors.length,
      decompAnchorCount: binaryContract.decompAnchors.length,
      ordinaryLoaderTerrainSamplerCalls: {
        loaderA: binaryContract.directTerrainSamplerCalls.loaderA.length,
        loaderB: binaryContract.directTerrainSamplerCalls.loaderB.length,
        grassFamilyMetadata: binaryContract.directTerrainSamplerCalls.grassFamilyMetadata.length,
      },
      currentWebAnchorCount: binaryContract.currentWebAnchors.length,
    },
    resourceSummary: {
      specialsArchiveEntries: scatterContract.archiveSummary.specialsEntryCount,
      specialsNifCount: scatterContract.archiveSummary.specialsNifCount,
      ddsEntries: scatterContract.archiveSummary.ddsEntryCount,
      pngEntries: scatterContract.archiveSummary.pngEntryCount,
      targetNifCount: scatterContract.archiveSummary.targetNifCount,
      targetDdsReferences: scatterContract.archiveSummary.targetUniqueDdsReferences,
      exportedMeshCount: scatterContract.exportAggregate.exportedMeshCount,
      exportedTextureCount: scatterContract.exportAggregate.exportedTextureCount,
      skippedVisibilityShapes: scatterContract.exportAggregate.skippedVisibilityShapes,
      sourceShapes: scatterContract.exportAggregate.sourceShapes,
      outputShapes: scatterContract.exportAggregate.outputShapes,
      vertexCount: scatterContract.exportAggregate.vertexCount,
      triangleCount: scatterContract.exportAggregate.triangleCount,
      missingWebModels: scatterContract.archiveSummary.exportedAssetIds.missing,
    },
    joinSummary: {
      checkedObjectSpawnRows: joinContract.objectJoinCensus.objectSpawnRows,
      failedRows: joinContract.objectJoinCensus.uniqueFailedRows,
      missingEdges: joinContract.objectJoinCensus.missingEdgeCount,
      missingObjectRows: joinContract.objectJoinCensus.objectSpawnMissingObjectRows,
      missingSpawnGroupRows: joinContract.objectJoinCensus.objectSpawnMissingSpawnGroupRows,
      objectSpawnToTobType4Established: joinContract.noStaticType4ObjectSpawnJoin.established,
      serverBinaryAvailableLocally: joinContract.serverSpawnChain.serverBinaryAvailableLocally,
    },
    residuals: implementationContract.residualSummary,
    corrections,
    explicitNonClaims: [
      'No runtime, network, database, service, GUI, compiler, or binary execution was performed by the verifier.',
      'No product code, shared ledger, prior evidence output, version, or Git state was modified by the verifier.',
      'Current Web /20 mapping and transform decoding are not proven to equal the original loader install transform.',
      'Static appCulled flags and heuristic collision filtering do not prove runtime visibility or collision candidacy.',
      'Original specials/NIF/DDS resources are present; the six missing targets are Web environment export gaps only.',
      'ObjectSpawn/sobject resolution and .tob type4/specials resolution remain separate chains.',
      'No runtime fallback, spawn/visibility/despawn behavior, or active-interior placement authority is claimed.',
    ],
    rootDirectoryPolicy: {
      artifactsUseRepoRelativePathsOnly: true,
      temporaryAbsolutePathsRecorded: false,
      verifierExecutedFromRepoRoot: path.resolve(rootDirectory) === path.resolve(REPO_ROOT),
    },
  };
}

function rawHexMatchesRow(row) {
  const bytes = Buffer.from(row.rawHex, 'hex');
  if (bytes.length !== 32) return false;
  return bytes.readUInt32LE(0) === row.type
    && bytes.readUInt16LE(4) === row.id
    && bytes.readUInt16LE(6) === row.flags
    && Object.is(bytes.readFloatLE(8), row.raw.clientWorldX)
    && Object.is(bytes.readFloatLE(12), row.raw.clientWorldY)
    && Object.is(bytes.readFloatLE(16), row.raw.elevation)
    && Object.is(bytes.readFloatLE(20), row.raw.transformA)
    && Object.is(bytes.readFloatLE(24), row.raw.transformB)
    && Object.is(bytes.readFloatLE(28), row.raw.boundExtent);
}

const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function verifyArtifactInvariants({
  evidence,
  instanceMatrix,
  scatterResourceContract,
  joinSpecialsContract,
  implementationContract,
}) {
  const records = [];
  const seen = new Set();
  const check = (id, condition, detail) => {
    if (seen.has(id)) throw new E179Error('assertion-id-duplicate', id);
    seen.add(id);
    records.push({ id, passed: Boolean(condition), detail });
  };
  const documents = {
    evidence,
    instanceMatrix,
    scatterResourceContract,
    joinSpecialsContract,
    implementationContract,
  };
  const matrix = instanceMatrix;
  const scatter = scatterResourceContract;
  const joinDoc = joinSpecialsContract;
  const impl = implementationContract;
  const rows = matrix.rows;
  const modernRows = rows.filter((row) => row.group === 'modern-unresolved');
  const nonModernRows = rows.filter((row) => row.group === 'non-modern-source');
  const binaries = impl.binaryAndDecompContract;
  const targets = scatter.targets;
  const pins = evidence.inputPins;
  const allDocs = Object.values(documents);

  check(
    'E179-A001-evidence-schema',
    evidence.schema === OUTPUT_SCHEMAS['evidence.json']
      && evidence.schemaVersion === 1
      && evidence.artifact === 'evidence'
      && evidence.evidenceId === 'E179'
      && evidence.round === 163
      && evidence.issue === 174
      && evidence.date === '2026-12-20'
      && evidence.generatedAt === GENERATED_AT
      && evidence.staticOnly === true
      && evidence.runtimeClaim === false,
    `${evidence.schema}/${evidence.round}/${evidence.issue}`,
  );
  check(
    'E179-A002-readonly-boundary-all-docs',
    allDocs.every((document) =>
      sameJson(document.readonlyBoundary, READONLY_BOUNDARY)
      && document.staticOnly === true
      && document.runtimeClaim === false
      && document.round === 163
      && document.issue === 174),
    'readonly-boundary',
  );
  check(
    'E179-A003-input-pin-count-and-uniqueness',
    pins.length === 58
      && new Set(pins.map((pin) => pin.id)).size === 58
      && pins.every((pin) => pin.matched === true),
    `pins=${pins.length}`,
  );
  check(
    'E179-A004-client-binary-and-raw-pins',
    pins.find((pin) => pin.id === 'client-gayax-bin')?.bytes === 4337664
      && pins.find((pin) => pin.id === 'client-gayax-bin')?.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && TOB_FILE_PINS.every((expected) => {
        const observed = pins.find((pin) => pin.id === expected.id);
        return observed?.bytes === expected.bytes
          && observed?.sha256 === expected.sha256;
      }),
    'client-and-tob-pins',
  );
  check(
    'E179-A005-parent-evidence-pins',
    [
      ['e135-evidence', '25227a1c620a060828e4289ab1ef0c6d3a49bf3a44ed475ea324d2536a390c27'],
      ['e135-matrix', '727b12fc03a1e401faf9d398be2a5e1a3c3271cca04881f1bff87f0787849e86'],
      ['e142-contract', '46ca8e0ba78dc476169a3e1192d754f9ffe2ca0fac7c24fb78e4f1206299feb5'],
      ['e88-evidence', '1d91a8655e7cdae4af5d9318eb1fc9c2e1cb69badb760ec722bc3ccf8012c0f6'],
      ['e177-tsv', '6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef'],
    ].every(([id, digest]) => pins.find((pin) => pin.id === id)?.sha256 === digest),
    'parent-evidence-pins',
  );
  check(
    'E179-A006-evidence-census',
    evidence.census.modernUnresolvedType4Rows === 8
      && evidence.census.nonModernType4Rows === 64
      && evidence.census.combinedRows === 72
      && evidence.census.targetModels === 15
      && evidence.census.webExportPresentModels === 9
      && evidence.census.webExportMissingModels === 6
      && evidence.census.webExportPresentRows === 50
      && evidence.census.webExportMissingRows === 14
      && sameJson(evidence.census.sourceZones, [120, 121, 221, 321])
      && sameJson(evidence.census.targetIds, TARGET_MODEL_PINS.map((target) => target.id)),
    JSON.stringify(evidence.census),
  );
  check(
    'E179-A007-correction-two-rows-three-edges',
    evidence.corrections.find((row) => row.id === 'E179-COR-01')?.corrected
      === 'two unique failed rows and three missing edges; row 9900000 accounts for two edges',
    'E179-COR-01',
  );
  check(
    'E179-A008-correction-empty-slots-capacity',
    evidence.corrections.find((row) => row.id === 'E179-COR-02')?.corrected
      === 'ids 100..107 are inside the 150-entry table but fall outside the 100 loaded file rows and hit zero-initialized empty-name slots',
    'E179-COR-02',
  );
  check(
    'E179-A009-correction-archive-format-va',
    evidence.corrections.find((row) => row.id === 'E179-COR-03')?.corrected
      === 'independent PE byte read confirms 0x00808e68; 0x00808e50 lands inside the disk-path string'
      && binaries.rawAnchors.find((row) => row.id === 'path-archive-specials-format')?.address
        === '0x00808e68'
      && binaries.rawAnchors.find((row) => row.id === 'path-disk-specials-format')?.address
        === '0x00808e4c',
    'archive-format-va',
  );
  check(
    'E179-A010-explicit-non-claims',
    evidence.explicitNonClaims.length === 7
      && evidence.explicitNonClaims.some((line) => /No runtime/u.test(line))
      && evidence.explicitNonClaims.some((line) => /six missing targets/u.test(line))
      && evidence.explicitNonClaims.some((line) => /separate chains/u.test(line)),
    'explicit-non-claims',
  );

  check(
    'E179-A011-instance-matrix-schema',
    matrix.schema === OUTPUT_SCHEMAS['instance-matrix.json']
      && matrix.schemaVersion === 1
      && matrix.artifact === 'instance-matrix'
      && matrix.generatedAt === GENERATED_AT,
    matrix.schema,
  );
  check(
    'E179-A012-matrix-exact-row-order',
    rows.length === 72
      && rows.every((row, index) => row.rowIndex === index)
      && sameJson(
        rows.slice(0, 8).map((row) => row.matrixId),
        ['modern:199:z100:7', 'modern:199:z100:8', 'modern:199:z100:9', 'modern:199:z100:10', 'modern:199:z100:11', 'modern:199:z100:12', 'modern:199:z100:13', 'modern:199:z100:14'],
      )
      && modernRows.length === 8
      && nonModernRows.length === 64,
    `rows=${rows.length}`,
  );
  check(
    'E179-A013-modern-unresolved-identity',
    sameJson(
      modernRows.map((row) => [row.recordIndex, row.id, row.flags]),
      [[7, 107, 0], [8, 106, 0], [9, 105, 0], [10, 104, 0], [11, 103, 0], [12, 102, 0], [13, 101, 0], [14, 100, 0]],
    )
      && modernRows.every((row) =>
        row.sourceZoneId === 100
        && row.modernZoneId === 199
        && row.hostZoneId === 199
        && row.modernScatterMember === true
        && row.raw.elevation === 0
        && row.raw.transformA === 0
        && row.raw.transformB === 1),
    JSON.stringify(modernRows.map((row) => [row.recordIndex, row.id])),
  );
  check(
    'E179-A014-modern-local-coordinate-presence',
    modernRows.every((row) =>
      row.modernLocal !== null
      && Number.isFinite(row.modernLocal.x)
      && Number.isFinite(row.modernLocal.y)
      && row.modernLocal.inModernBounds === true
      && row.inSourceBounds === true),
    modernRows.map((row) => `${row.modernLocal?.x},${row.modernLocal?.y}`).join(';'),
  );
  check(
    'E179-A015-modern-negative-extent-boundary',
    sameJson(
      modernRows.map((row) => row.raw.boundExtent),
      [-1, -1, -1, -1, -1, -1, -1, 22410.8046875],
    )
      && modernRows.slice(0, 7).every((row) =>
        row.derivedTransform.boundExtentStatus
          === 'negative-unresolved-absolute-radius-for-culling')
      && modernRows[7].derivedTransform.boundExtentStatus === 'positive-radius',
    JSON.stringify(modernRows.map((row) => row.raw.boundExtent)),
  );
  check(
    'E179-A016-modern-mapped-z100-controls',
    sameJson(
      matrix.modernScatterContext.mappedZ100Type4Controls,
      [
        { recordIndex: 3, id: 50, assetId: 'special-ge-flag' },
        { recordIndex: 5, id: 50, assetId: 'special-ge-flag' },
        { recordIndex: 6, id: 15, assetId: 'special-ge-mountain01' },
        { recordIndex: 19, id: 99, assetId: 'special-fes-castle' },
      ],
    ),
    JSON.stringify(matrix.modernScatterContext.mappedZ100Type4Controls),
  );
  check(
    'E179-A017-non-modern-zone-order',
    nonModernRows.every((row, index) => {
      const zones = [120, 121, 221, 321];
      let offset = 0;
      for (const zoneId of zones) {
        const count = ZONE_EXPECTATIONS[zoneId].count;
        if (index < offset + count) return row.sourceZoneId === zoneId;
        offset += count;
      }
      return false;
    })
      && nonModernRows.every((row) =>
        row.type === 4
        && row.modernScatterMember === false
        && row.modernZoneId === null),
    'non-modern-zone-order',
  );
  check(
    'E179-A018-non-modern-no-modern-local',
    nonModernRows.length === 64
      && nonModernRows.every((row) => row.modernLocal === null)
      && matrix.summary.nonModernModernLocalNullRows === 64,
    '64-null-modern-local',
  );
  for (const zoneId of [120, 121, 221, 321]) {
    const zoneRows = nonModernRows.filter((row) => row.sourceZoneId === zoneId);
    const expected = ZONE_EXPECTATIONS[zoneId];
    check(
      `E179-A019-zone-${zoneId}-census`,
      zoneRows.length === expected.count
        && sameJson(countBy(zoneRows, (row) => row.id), expected.byId)
        && sameJson(countBy(zoneRows, (row) => row.flags), expected.flags),
      JSON.stringify({
        count: zoneRows.length,
        ids: countBy(zoneRows, (row) => row.id),
        flags: countBy(zoneRows, (row) => row.flags),
      }),
    );
  }
  check(
    'E179-A023-target-census-15',
    matrix.targetCensus.length === TARGET_MODEL_PINS.length
      && matrix.targetCensus.every((row, index) => {
        const expected = TARGET_MODEL_PINS[index];
        return row.id === expected.id
          && row.nifName === expected.nifName
          && row.assetId === expected.assetId
          && row.webExportPresent === expected.webExportPresent
          && row.recordCount === expected.recordCount
          && row.animationFlag === expected.animationFlag;
      })
      && matrix.targetCensus.reduce((sum, row) => sum + row.recordCount, 0) === 64,
    `targets=${matrix.targetCensus.length}`,
  );
  check(
    'E179-A024-rotation-semantics-all-rows',
    rows.every((row) => {
      const low = row.flags & 0xff;
      const high = (row.flags & 0x8000) !== 0;
      return row.flagsLowByte === low
        && row.flagsHighBitSet === high
        && row.quarterTurns === low % 4
        && row.appliedYawSource === 'transformA'
        && row.axis === (row.flags === 0 ? null : high ? 'client-y' : 'client-x')
        && row.otherFlagBits === 'unverified';
    }),
    'rotation-semantics',
  );
  check(
    'E179-A025-transform-scale-and-extent',
    rows.every((row) => {
      const expectedScale = row.raw.transformB === 0
        ? 1
        : Math.abs(row.raw.transformB);
      return row.derivedTransform.yawRadians === row.raw.transformA
        && row.derivedTransform.scale === expectedScale
        && row.derivedTransform.footprintRadiusClient === Math.abs(row.raw.boundExtent)
        && row.derivedTransform.sourceBoundExtentClient === row.raw.boundExtent;
    }),
    'scale-and-extent',
  );
  const outlier = rows.find(
    (row) => row.sourceZoneId === 321 && row.recordIndex === 0,
  );
  check(
    'E179-A026-z321-outlier-verbatim',
    outlier
      && outlier.id === 69
      && outlier.flags === 0
      && outlier.raw.clientWorldX === -5066319872
      && outlier.raw.clientWorldY === 4480509952
      && outlier.raw.elevation === -2032.0999755859375
      && outlier.raw.transformA === 0
      && outlier.raw.transformB === 0.32499998807907104
      && outlier.raw.boundExtent === 1145.676513671875
      && outlier.modernLocal === null,
    JSON.stringify(outlier?.raw),
  );
  check(
    'E179-A027-outlier-source-bounds-policy',
    outlier.inSourceBounds === false
      && outlier.sourceBoundsOutlier === true
      && outlier.placementPolicy === 'raw-preserved-no-generated-landing-point'
      && matrix.summary.sourceBoundsOutlierRows === 1
      && rows.filter((row) => row.sourceBoundsOutlier).length === 1,
    outlier.placementPolicy,
  );
  check(
    'E179-A028-negative-extent-non-modern-zero',
    nonModernRows.every((row) => row.raw.boundExtent > 0)
      && matrix.summary.negativeBoundExtentModernRows === 7
      && matrix.summary.negativeBoundExtentNonModernRows === 0,
    'negative-extent-census',
  );
  check(
    'E179-A029-modern-empty-slot-model-reference',
    modernRows.every((row) =>
      row.modelReference.status === 'unresolved-model'
      && row.modelReference.environmentType4ModelEntryPresent === false
      && row.modelReference.specialsTablePresent === false
      && row.modelReference.specialsTableSlotStatus === 'zero-initialized-empty-slot'
      && row.modelReference.withinTableCapacity150 === true
      && row.modelReference.withinLoadedFileRows0to99 === false
      && row.specials.present === false
      && row.specials.languageFlag === null),
    'modern-empty-slot-reference',
  );
  check(
    'E179-A030-non-modern-specials-target-facts',
    nonModernRows.every((row) => {
      const target = TARGET_MODEL_PINS.find((entry) => entry.id === row.id);
      return row.modelReference.specialsTablePresent === true
        && row.modelReference.specialsTableSlotStatus === 'loaded-data-row'
        && row.modelReference.withinTableCapacity150 === true
        && row.modelReference.withinLoadedFileRows0to99 === true
        && row.modelReference.archiveEntryName === `/${target.nifName}`
        && row.specials.present === true
        && row.specials.animationFlag === target.animationFlag
        && row.specials.fourthTokenStatus
          === 'missing-fourth-token-residual-stack-undetermined'
        && row.specials.languageFlag === null
        && row.specials.languageFlagStatus === 'C-residual-stack-not-determined';
    }),
    'non-modern-specials-facts',
  );
  check(
    'E179-A031-web-export-row-counts',
    matrix.summary.webExportPresentRows === 50
      && matrix.summary.webExportMissingRows === 14
      && nonModernRows.filter((row) =>
        row.webExportStatus === 'web-environment-export-present').length === 50
      && nonModernRows.filter((row) =>
        row.webExportStatus === 'web-environment-export-missing').length === 14,
    JSON.stringify(matrix.summary),
  );
  check(
    'E179-A032-e135-ownership-all-zones',
    matrix.zoneCensus.length === 4
      && matrix.zoneCensus.every((zone) => {
        const expected = ZONE_EXPECTATIONS[zone.sourceZoneId];
        return zone.hostZoneId === expected.hostZoneId
          && zone.originalRuntimeResolverId === expected.originalResolver
          && zone.currentWebResolverId === expected.currentWebResolver
          && zone.classification === 'active-interior'
          && zone.bucket === 'active'
          && zone.active17 === true
          && zone.ownershipDecision === 'active-playable-interior'
          && zone.independentPlayable === true
          && zone.divergenceKind === 'active-only-selects-active-candidate'
          && zone.matchesOriginalRuntime === false
          && zone.modernLocalPolicy === 'not-computed-outside-modern-scatter';
      }),
    JSON.stringify(matrix.zoneCensus),
  );
  check(
    'E179-A033-e135-observed-tree-direct-resources',
    matrix.zoneCensus.every((zone) =>
      zone.observedCurrentWorkingTree.worldPresent === true
      && zone.observedCurrentWorkingTree.scenePresent === true
      && zone.observedCurrentWorkingTree.playable === true
      && zone.observedCurrentWorkingTree.rawSpawnImported === true
      && zone.observedCurrentWorkingTree.activeTravelNode === true
      && zone.observedCurrentWorkingTree.mapStatus === 'tob-only'
      && zone.resources.infoTob.status === 'direct'
      && zone.resources.infoTob.entry === `/z${zone.sourceZoneId}.tob`
      && zone.resources.etcMainNif.status === 'direct'
      && zone.resources.etcMainNif.entry === `/z${zone.sourceZoneId}.NIF`),
    'observed-tree-direct-resources',
  );
  check(
    'E179-A034-modern-scatter-totals',
    sameJson(
      matrix.modernScatterContext.totals,
      {
        rawRecordCount: 6136,
        mappedRecordCount: 6126,
        unresolvedRecordCount: 8,
        outOfBoundsRecordCount: 2,
        rawType4Count: 1083,
        mappedType4Count: 1075,
        unresolvedType4Count: 8,
        outOfBoundsType4Count: 0,
      },
    ),
    JSON.stringify(matrix.modernScatterContext.totals),
  );
  check(
    'E179-A035-modern-out-of-bounds-type3',
    sameJson(
      matrix.modernScatterContext.outOfBoundsRecords,
      [
        { modernZoneId: 399, sourceZoneId: 302, recordIndex: 228, type: 3, id: 83 },
        { modernZoneId: 399, sourceZoneId: 302, recordIndex: 229, type: 3, id: 83 },
      ],
    ),
    JSON.stringify(matrix.modernScatterContext.outOfBoundsRecords),
  );
  check(
    'E179-A036-matrix-summary-consistent',
    matrix.summary.totalRows === 72
      && matrix.summary.modernUnresolvedRows === 8
      && matrix.summary.nonModernType4Rows === 64
      && matrix.summary.modernScatterMemberRows === 8
      && matrix.summary.nonModernRows === 64
      && matrix.summary.targetModelCount === 15
      && matrix.summary.webExportPresentModels === 9
      && matrix.summary.webExportMissingModels === 6
      && matrix.summary.sourceBoundsOutlierRows === 1,
    JSON.stringify(matrix.summary),
  );
  check(
    'E179-A037-all-row-rawhex-roundtrip',
    rows.every((row) => rawHexMatchesRow(row)),
    '72-rawhex-records',
  );
  check(
    'E179-A038-non-modern-placement-policy',
    nonModernRows.every((row) => row.placementPolicy
      === (row.sourceBoundsOutlier
        ? 'raw-preserved-no-generated-landing-point'
        : 'raw-preserved-outside-modern-scatter'))
      && matrix.coordinateAndPlacementPolicy.nonModernRowsFoldIntoModernScatter === false
      && matrix.coordinateAndPlacementPolicy.generatedLandingPoints === 0,
    'raw-preserved-policy',
  );
  check(
    'E179-A039-target-web-export-status',
    matrix.targetCensus.filter((row) => row.webExportPresent).length === 9
      && matrix.targetCensus.filter((row) => !row.webExportPresent).length === 6
      && sameJson(
        matrix.targetCensus.filter((row) => !row.webExportPresent).map((row) => row.id),
        [21, 69, 70, 72, 73, 74],
      ),
    JSON.stringify(matrix.targetCensus.filter((row) => !row.webExportPresent).map((row) => row.id)),
  );
  check(
    'E179-A040-flags-distribution-total',
    Object.values(matrix.summary.flagsDistribution)
      .reduce((sum, count) => sum + count, 0) === 72
      && matrix.summary.flagsDistribution['0'] === 46
      && matrix.summary.flagsDistribution['2'] === 2
      && matrix.summary.flagsDistribution['32769'] === 1
      && matrix.summary.flagsDistribution['32770'] === 13
      && matrix.summary.flagsDistribution['32771'] === 10,
    JSON.stringify(matrix.summary.flagsDistribution),
  );

  check(
    'E179-A041-scatter-contract-schema',
    scatter.schema === OUTPUT_SCHEMAS['scatter-resource-contract.json']
      && scatter.schemaVersion === 1
      && scatter.artifact === 'scatter-resource-contract',
    scatter.schema,
  );
  check(
    'E179-A042-scatter-target-order',
    targets.length === 15
      && targets.every((target, index) => target.id === TARGET_MODEL_PINS[index].id),
    targets.map((target) => target.id).join(','),
  );
  check(
    'E179-A043-target-nif-pins',
    targets.every((target) => {
      const expected = TARGET_MODEL_PINS.find((entry) => entry.id === target.id);
      return target.nifName === expected.nifName
        && target.nifBytes === expected.bytes
        && target.nifSha256 === expected.sha256
        && target.nifHeaderValid === true;
    }),
    '15-target-nifs',
  );
  check(
    'E179-A044-specials-text-shape',
    scatter.specialsTable.physicalLineCount === 101
      && scatter.specialsTable.dataRowCount === 100
      && scatter.specialsTable.endsWithNewline === false
      && scatter.specialsTable.lineEnding === 'CRLF'
      && scatter.specialsTable.terminator.line === 101
      && scatter.specialsTable.terminator.text === '#'
      && sameJson(scatter.specialsTable.idRange, { min: 0, max: 99, contiguous: true }),
    JSON.stringify(scatter.specialsTable),
  );
  check(
    'E179-A045-animation-flags',
    sameJson(scatter.specialsTable.animationFlagCounts, { ani: 8, noani: 92 })
      && targets.every((target) => {
        const expected = TARGET_MODEL_PINS.find((entry) => entry.id === target.id);
        return target.table.animationFlag === expected.animationFlag;
      }),
    JSON.stringify(scatter.specialsTable.animationFlagCounts),
  );
  check(
    'E179-A046-language-token-boundary-stats',
    scatter.specialsTable.exactLangTokenCount === 22
      && sameJson(
        scatter.specialsTable.nonMatchingFourthTokenRows,
        [{ id: 49, token: 'lnag' }],
      )
      && scatter.specialsTable.missingFourthTokenCount === 77
      && scatter.specialsTable.targetMissingFourthTokenCount === 15,
    JSON.stringify({
      lang: scatter.specialsTable.exactLangTokenCount,
      nonmatch: scatter.specialsTable.nonMatchingFourthTokenRows,
      missing: scatter.specialsTable.missingFourthTokenCount,
    }),
  );
  check(
    'E179-A047-target-fourth-token-null',
    targets.every((target) =>
      target.table.fourthToken === null
      && target.table.languageFlag === null
      && target.table.languageFlagStatus === 'C-residual-stack-not-determined'),
    '15-null-fourth-token',
  );
  check(
    'E179-A048-case-semantics-census',
    scatter.specialsTable.exactCaseMatchCount === 94
      && scatter.specialsTable.caseInsensitiveMatchCount === 100
      && sameJson(scatter.specialsTable.caseOnlyMismatchIds, [0, 1, 2, 3, 50, 85])
      && targets.every((target) => target.table.exactCaseArchiveMatch === true),
    JSON.stringify(scatter.specialsTable.caseOnlyMismatchIds),
  );
  check(
    'E179-A049-table-capacity-model',
    scatter.tableCapacity.capacity === 150
      && scatter.tableCapacity.loadedFileRows === 100
      && scatter.tableCapacity.emptySlots === 50
      && scatter.tableCapacity.emptySlotIds.length === 50
      && scatter.tableCapacity.emptySlotIds[0] === 100
      && scatter.tableCapacity.emptySlotIds.at(-1) === 149
      && sameJson(
        scatter.tableCapacity.unresolvedModernIds,
        [100, 101, 102, 103, 104, 105, 106, 107],
      )
      && scatter.tableCapacity.entryStrideBytes === 12,
    JSON.stringify(scatter.tableCapacity),
  );
  check(
    'E179-A050-table-empty-slot-not-oob',
    scatter.tableCapacity.simpleArrayOutOfBounds === false
      && scatter.tableCapacity.classification
        === 'empty-slot-name-resolution-boundary-inside-capacity-150'
      && scatter.tableCapacity.dispatcher === 'FUN_00584fd0'
      && scatter.tableCapacity.resolver === 'FUN_005823b0',
    scatter.tableCapacity.classification,
  );
  check(
    'E179-A051-grs-archive-metadata',
    scatter.archives.length === 3
      && scatter.archives[0].root === '/tobjects/specials'
      && scatter.archives[0].entryCount === 191
      && scatter.archives[0].dataLength === 25575585
      && scatter.archives[0].directoryOffset === 84
      && scatter.archives[0].dataOffset === 8829
      && scatter.archives[1].root === '/textures/specials'
      && scatter.archives[1].entryCount === 618
      && scatter.archives[1].dataOffset === 30589
      && scatter.archives[2].root === '/textures/specials'
      && scatter.archives[2].entryCount === 626
      && scatter.archives[2].dataOffset === 30981,
    JSON.stringify(scatter.archives),
  );
  check(
    'E179-A052-archive-completeness',
    scatter.archiveSummary.specialsEntryCount === 191
      && scatter.archiveSummary.specialsNifCount === 190
      && scatter.archiveSummary.specialsTableEntryCount === 1
      && scatter.archiveSummary.allArchiveNifHeadersValid === true
      && scatter.archiveSummary.ddsEntryCount === 618
      && scatter.archiveSummary.pngEntryCount === 626,
    JSON.stringify(scatter.archiveSummary),
  );
  check(
    'E179-A053-embedded-specials-byte-identical',
    scatter.specialsTable.embeddedInSpecialsGrs.entryName === '/specials.txt'
      && scatter.specialsTable.embeddedInSpecialsGrs.bytes === 2706
      && scatter.specialsTable.embeddedInSpecialsGrs.sha256
        === 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236'
      && scatter.specialsTable.embeddedInSpecialsGrs.byteIdenticalToImportedText === true,
    scatter.specialsTable.embeddedInSpecialsGrs.sha256,
  );
  check(
    'E179-A054-target-dds-and-png-resolution',
    scatter.archiveSummary.targetNifCount === 15
      && scatter.archiveSummary.targetDdsReferenceOccurrences === 26
      && scatter.archiveSummary.targetUniqueDdsReferences === 26
      && targets.every((target) =>
        target.allDdsReferencesPresentInOriginalDdsGrs === true
        && target.allPngCounterpartsPresentInOriginalPngGrs === true),
    '26-dds-references',
  );
  check(
    'E179-A055-target-status-pairs',
    targets.filter((target) =>
      target.webExportStatus === 'web-environment-export-present').length === 9
      && targets.filter((target) =>
        target.webExportStatus === 'web-environment-export-missing').length === 6
      && targets.every((target) => {
        const expected = target.webExportStatus === 'web-environment-export-present'
          ? ['original-specials-archive-present', 'web-environment-export-present']
          : ['original-specials-archive-present', 'web-environment-export-missing'];
        return target.originalResourceStatus === 'original-specials-archive-present'
          && sameJson(target.requiredStatusPair, expected);
      }),
    JSON.stringify(targets.map((target) => [target.id, target.requiredStatusPair])),
  );
  check(
    'E179-A056-missing-web-asset-ids',
    sameJson(
      scatter.archiveSummary.exportedAssetIds.missing,
      [
        'special-ge-bearskin02',
        'special-el-dg-obj01',
        'special-el-dg-obj02',
        'special-el-dg-obj04',
        'special-el-dg-obj05',
        'special-el-dg-obj06',
      ],
    )
      && sameJson(
        scatter.archiveSummary.exportedAssetIds.present,
        [
          'special-ge-head',
          'special-ge-horn',
          'special-ge-bearskin',
          'special-ge-lionskin02',
          'special-ge-wolfskin02',
          'special-ge-arock-1',
          'special-ge-arock-2',
          'special-ge-arock-3',
          'special-es-firecol',
        ],
      ),
    JSON.stringify(scatter.archiveSummary.exportedAssetIds),
  );
  check(
    'E179-A057-export-aggregate',
    scatter.exportAggregate.exportedMeshCount === 9
      && scatter.exportAggregate.exportedTextureCount === 12
      && scatter.exportAggregate.sourceShapes === 354
      && scatter.exportAggregate.outputShapes === 15
      && scatter.exportAggregate.skippedVisibilityShapes === 339
      && scatter.exportAggregate.skippedUntexturedShapes === 0
      && scatter.exportAggregate.vertexCount === 1963
      && scatter.exportAggregate.triangleCount === 1736,
    JSON.stringify(scatter.exportAggregate),
  );
  check(
    'E179-A058-visibility-boundary',
    scatter.exportAggregate.allSkippedVisibilityShapesAreStaticAppCulled === true
      && sameJson(
        scatter.exportAggregate.skippedVisibilityReasons,
        { niAvObjectAppCulled: 339, collisionBranchName: 0 },
      )
      && scatter.exportAggregate.runtimeVisibilityProven === false
      && scatter.exportAggregate.collisionCandidacyProven === false,
    JSON.stringify(scatter.exportAggregate.skippedVisibilityReasons),
  );
  check(
    'E179-A059-arock-partial-materials',
    sameJson(
      scatter.exportAggregate.arockPartialMaterialBoundary.assetIds,
      ['special-ge-arock-1', 'special-ge-arock-2', 'special-ge-arock-3'],
    )
      && scatter.exportAggregate.arockPartialMaterialBoundary.referencedDdsCount === 6
      && scatter.exportAggregate.arockPartialMaterialBoundary.exportedPngCount === 3
      && sameJson(
        scatter.exportAggregate.arockPartialMaterialBoundary.missingCulledShapeDdsReferences,
        ['ge_arock_1_01.dds', 'ge_arock_2_01.dds', 'ge_arock_3_01.dds'],
      ),
    JSON.stringify(scatter.exportAggregate.arockPartialMaterialBoundary),
  );
  check(
    'E179-A060-target-materials-complete-marker',
    targets.every((target) => {
      if (target.id >= 24 && target.id <= 26) {
        return target.webExportStatus === 'web-environment-export-present'
          && target.missingExportedDdsReferences.length === 1
          && target.materialCompleteness
            === 'partial-export-culled-shapes-retain-missing-dds-references';
      }
      if (target.webExportStatus === 'web-environment-export-missing') {
        return target.missingExportedDdsReferences.length === target.ddsReferences.length
          && target.materialCompleteness
            === 'web-environment-export-missing-original-archive-complete';
      }
      return target.missingExportedDdsReferences.length === 0
        && target.materialCompleteness
          === 'all-nif-referenced-dds-have-exported-png-counterparts';
    }),
    JSON.stringify(targets.map((target) => [target.id, target.materialCompleteness])),
  );
  check(
    'E179-A061-status-semantics-wording',
    scatter.statusSemantics.neverLabelOriginalResourceMissing === true
      && sameJson(
        scatter.statusSemantics.requiredMissingPair,
        ['original-specials-archive-present', 'web-environment-export-missing'],
      ),
    JSON.stringify(scatter.statusSemantics),
  );
  check(
    'E179-A062-status-semantics-exported-present',
    scatter.statusSemantics.originalArchivePresent === 'original-specials-archive-present'
      && scatter.statusSemantics.webExportPresent === 'web-environment-export-present'
      && scatter.statusSemantics.webExportMissing === 'web-environment-export-missing',
    'status-semantics',
  );

  check(
    'E179-A063-join-contract-schema',
    joinDoc.schema === OUTPUT_SCHEMAS['join-specials-contract.json']
      && joinDoc.schemaVersion === 1
      && joinDoc.artifact === 'join-specials-contract',
    joinDoc.schema,
  );
  check(
    'E179-A064-e177-tsv-frozen-sections',
    joinDoc.frozenE177Tsv.bytes === 21597
      && joinDoc.frozenE177Tsv.lines === 408
      && joinDoc.frozenE177Tsv.sha256
        === '6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef'
      && sameJson(joinDoc.frozenE177Tsv.sectionNames, ['JOIN_FAIL_OBJ', 'JOIN_FAIL_COUNTS'])
      && sameJson(
        joinDoc.frozenE177Tsv.rows,
        [
          ['520002', '5200809', '520002', '520002', 'NULL'],
          ['9900000', '990000', '101', 'NULL', 'NULL'],
        ],
      )
      && sameJson(
        joinDoc.frozenE177Tsv.counts,
        { checkedObjectSpawnRows: 2378, missingObjectRows: 1, missingSpawnGroupRows: 2 },
      ),
    JSON.stringify(joinDoc.frozenE177Tsv),
  );
  check(
    'E179-A065-object-join-census',
    joinDoc.objectJoinCensus.objectRows === 1204
      && joinDoc.objectJoinCensus.uniqueObjectIds === 1204
      && joinDoc.objectJoinCensus.objectSpawnRows === 2378
      && joinDoc.objectJoinCensus.uniqueObjectSpawnIds === 2378
      && joinDoc.objectJoinCensus.spawnGroupRows === 32069
      && joinDoc.objectJoinCensus.uniqueSpawnGroupIds === 32069
      && joinDoc.objectJoinCensus.objectSpawnMatchedObjectRows === 2377
      && joinDoc.objectJoinCensus.objectSpawnMissingObjectRows === 1
      && joinDoc.objectJoinCensus.objectSpawnMatchedSpawnGroupRows === 2376
      && joinDoc.objectJoinCensus.objectSpawnMissingSpawnGroupRows === 2
      && joinDoc.objectJoinCensus.objectSpawnFullyMatchedRows === 2376
      && joinDoc.objectJoinCensus.type8FullyMatchedRows === 2370
      && joinDoc.objectJoinCensus.matchedNonType8Rows === 6,
    JSON.stringify(joinDoc.objectJoinCensus),
  );
  check(
    'E179-A066-failed-row-identities',
    joinDoc.objectJoinCensus.uniqueFailedRows === 2
      && sameJson(
        joinDoc.objectJoinCensus.failedRows.map((row) => row.ObjectSpawnId),
        [520002, 9900000],
      )
      && joinDoc.objectJoinCensus.failedRows[0].objectLookupStatus === 'matched'
      && joinDoc.objectJoinCensus.failedRows[0].spawnGroupLookupStatus === 'missing'
      && joinDoc.objectJoinCensus.failedRows[1].objectLookupStatus === 'missing'
      && joinDoc.objectJoinCensus.failedRows[1].spawnGroupLookupStatus === 'missing',
    JSON.stringify(joinDoc.objectJoinCensus.failedRows.map((row) => row.ObjectSpawnId)),
  );
  check(
    'E179-A067-failed-row-520002',
    sameJson(
      {
        ObjectSpawnId: joinDoc.objectJoinCensus.failedRows[0].ObjectSpawnId,
        SpawnGroupId: joinDoc.objectJoinCensus.failedRows[0].SpawnGroupId,
        ObjectId: joinDoc.objectJoinCensus.failedRows[0].ObjectId,
        model: joinDoc.objectJoinCensus.failedRows[0].object?.model,
        category: joinDoc.objectJoinCensus.failedRows[0].object?.category,
        categoryLabel: joinDoc.objectJoinCensus.failedRows[0].object?.categoryLabel,
        name: joinDoc.objectJoinCensus.failedRows[0].object?.name,
        nameText: joinDoc.objectJoinCensus.failedRows[0].object?.nameText,
        height: joinDoc.objectJoinCensus.failedRows[0].object?.height,
        spawnGroup: joinDoc.objectJoinCensus.failedRows[0].spawnGroup,
      },
      {
        ObjectSpawnId: 520002,
        SpawnGroupId: 5200809,
        ObjectId: 520002,
        model: 1007,
        category: 12,
        categoryLabel: 'barrier',
        name: 1012,
        nameText: '人类',
        height: 100,
        spawnGroup: null,
      },
    ),
    JSON.stringify(joinDoc.objectJoinCensus.failedRows[0]),
  );
  check(
    'E179-A068-failed-row-9900000',
    joinDoc.objectJoinCensus.failedRows[1].ObjectSpawnId === 9900000
      && joinDoc.objectJoinCensus.failedRows[1].SpawnGroupId === 990000
      && joinDoc.objectJoinCensus.failedRows[1].ObjectId === 101
      && joinDoc.objectJoinCensus.failedRows[1].object === null
      && joinDoc.objectJoinCensus.failedRows[1].spawnGroup === null
      && sameJson(
        joinDoc.objectJoinCensus.failedRows[1].missingEdges,
        [{ kind: 'Object', id: 101 }, { kind: 'SpawnGroup', id: 990000 }],
      ),
    JSON.stringify(joinDoc.objectJoinCensus.failedRows[1]),
  );
  check(
    'E179-A069-missing-edges-exact',
    joinDoc.objectJoinCensus.missingEdgeCount === 3
      && sameJson(
        joinDoc.objectJoinCensus.missingEdges,
        [
          { from: { kind: 'ObjectSpawn', id: 520002 }, to: { kind: 'SpawnGroup', id: 5200809 }, status: 'missing' },
          { from: { kind: 'ObjectSpawn', id: 9900000 }, to: { kind: 'Object', id: 101 }, status: 'missing' },
          { from: { kind: 'ObjectSpawn', id: 9900000 }, to: { kind: 'SpawnGroup', id: 990000 }, status: 'missing' },
        ],
      ),
    JSON.stringify(joinDoc.objectJoinCensus.missingEdges),
  );
  check(
    'E179-A070-overlap-correction',
    sameJson(
      joinDoc.objectJoinCensus.overlapCorrection,
      {
        oldWording: 'three ObjectSpawn rows',
        reconciledFact: 'two unique failed rows and three missing edges; row 9900000 contributes two edges',
        missingObjectRows: 1,
        missingSpawnGroupRows: 2,
        overlaps: [9900000],
      },
    ),
    JSON.stringify(joinDoc.objectJoinCensus.overlapCorrection),
  );
  check(
    'E179-A071-server-spawn-chain',
    joinDoc.serverSpawnChain.serverBinaryAvailableLocally === false
      && sameJson(
        joinDoc.serverSpawnChain.functions,
        [
          { name: 'read_objectspawn_table', address: '0x08058a58' },
          { name: 'spawn_object_in_group', address: '0x0808bc9c' },
          { name: 'make_spawn_object', address: '0x0808aa4c' },
          { name: 'DoZoneSpawn98', address: '0x0808de1c' },
        ],
      )
      && joinDoc.serverSpawnChain.modelResourceRule
        === 'Object.model -> Resource/sobject.grs:/%04d.NIF',
    JSON.stringify(joinDoc.serverSpawnChain.functions),
  );
  check(
    'E179-A072-opcode-and-model1012-boundary',
    joinDoc.serverSpawnChain.wireOpcode === '0x01b1'
      && joinDoc.serverSpawnChain.clientDispatchChain
        === 'FUN_0045c380 -> FUN_00446ec0 -> FUN_00408ed0'
      && sameJson(
        joinDoc.serverSpawnChain.model1012Boundary,
        {
          rawModelId: 1012,
          normalizedModelId: 112,
          acceptedBy300Gate: true,
          expectedArchiveEntry: '/1012.NIF',
          archiveContainsEntry: false,
          conclusion: 'fails original-id sobject lookup rather than normalization gate',
        },
      ),
    JSON.stringify(joinDoc.serverSpawnChain.model1012Boundary),
  );
  check(
    'E179-A073-no-static-object-to-type4-join',
    joinDoc.noStaticType4ObjectSpawnJoin.established === false
      && joinDoc.noStaticType4ObjectSpawnJoin.joinKey === null
      && /No numeric, name, or asset join is established/u.test(
        joinDoc.noStaticType4ObjectSpawnJoin.boundary,
      ),
    'no-static-join',
  );
  check(
    'E179-A074-lifecycle-unobserved',
    joinDoc.lifecycleBoundary.runtimeFallbackObserved === false
      && joinDoc.lifecycleBoundary.runtimeVisibilityObserved === false
      && joinDoc.lifecycleBoundary.runtimeDespawnObserved === false
      && joinDoc.lifecycleBoundary.runtimeClaim === false
      && joinDoc.lifecycleBoundary.wireSpawnRecordDeclaredLength === 296
      && joinDoc.lifecycleBoundary.wireSpawnRecordTotalBytes === 300,
    'lifecycle-boundary',
  );

  check(
    'E179-A075-implementation-schema',
    impl.schema === OUTPUT_SCHEMAS['implementation-contract.json']
      && impl.schemaVersion === 1
      && impl.artifact === 'implementation-contract'
      && impl.runtimeClaim === false,
    impl.schema,
  );
  check(
    'E179-A076-client-pe32-identity',
    binaries.peImage.logicalPath === 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin'
      && binaries.peImage.bytes === 4337664
      && binaries.peImage.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && binaries.peImage.machine === '0x0000014c'
      && binaries.peImage.sectionCount === 5
      && binaries.peImage.optionalHeaderSize === 224
      && binaries.peImage.optionalMagic === '0x0000010b'
      && binaries.peImage.imageBase === '0x00400000'
      && sameJson(
        binaries.peImage.sections.map((section) => [
          section.name,
          section.virtualAddress,
          section.virtualSize,
          section.rawOffset,
          section.rawSize,
        ]),
        [
          ['.text', '0x00001000', 2541922, '0x00001000', 2543616],
          ['.rdata', '0x0026e000', 1576578, '0x0026e000', 1576960],
          ['.data', '0x003ef000', 870676, '0x003ef000', 155648],
          ['.data1', '0x004c4000', 2336, '0x00415000', 4096],
          ['.rsrc', '0x004c5000', 53112, '0x00416000', 53248],
        ],
      ),
    JSON.stringify(binaries.peImage),
  );
  check(
    'E179-A077-code-span-pins',
    binaries.codeSpans.length === 9
      && binaries.codeSpans.every((span, index) => {
        const expected = CODE_SPAN_SPECS[index];
        return span.id === expected.id
          && span.start === `0x${hex(expected.start)}`
          && span.endInclusive === `0x${hex(expected.endInclusive)}`
          && span.bytes === expected.bytes
          && span.sha256 === expected.sha256
          && span.matched === true;
      }),
    JSON.stringify(binaries.codeSpans.map((span) => [span.id, span.sha256])),
  );
  check(
    'E179-A078-raw-anchor-pins',
    binaries.rawAnchors.length === 4
      && sameJson(
        binaries.rawAnchors.map((anchor) => [
          anchor.id,
          anchor.address,
          anchor.bytes,
          anchor.hex,
          anchor.sha256,
        ]),
        [
          ['raw-loader-a-xyz-copy', '0x005830e1', 14, '8d43088b108d4e5089118b500489', '557f3b62b58f05f72d5a58a6157d2bc3a9c56d567867379ecf04a8efa053252d'],
          ['raw-loader-b-xyz-copy', '0x005832e6', 14, '8d45088b108d4e5089118b500489', 'a6f5719a0b1690ae0485289df365101152bc50cff9276c80d68e09a741793d3f'],
          ['path-disk-specials-format', '0x00808e4c', 25, '646174612f746f626a656374732f7370656369616c732f2573', 'b8af410214d79cb2ac3dd6ee4bcc5cc8c49494b64e5720e2268adb8ecf8a5968'],
          ['path-archive-specials-format', '0x00808e68', 21, '2f746f626a656374732f7370656369616c732f2573', '5c93aae207473938a74b1cce638906d149d607b1b76ac5361ba7462553fdf256'],
        ],
      )
      && binaries.rawAnchors.find((anchor) => anchor.id === 'path-disk-specials-format')?.text
        === 'data/tobjects/specials/%s'
      && binaries.rawAnchors.find((anchor) => anchor.id === 'path-archive-specials-format')?.text
        === '/tobjects/specials/%s',
    JSON.stringify(binaries.rawAnchors),
  );
  check(
    'E179-A079-call-anchor-pins',
    binaries.callAnchors.length === 10
      && binaries.callAnchors.every((anchor, index) => {
        const expected = CALL_ANCHOR_SPECS[index];
        return anchor.id === expected.id
          && anchor.site === `0x${hex(expected.site)}`
          && anchor.resolvedTarget === `0x${hex(expected.target)}`
          && anchor.matched === true;
      }),
    JSON.stringify(binaries.callAnchors),
  );
  check(
    'E179-A080-terrain-sampler-boundary',
    binaries.directTerrainSamplerCalls.loaderA.length === 0
      && binaries.directTerrainSamplerCalls.loaderB.length === 0
      && sameJson(
        binaries.directTerrainSamplerCalls.grassFamilyMetadata,
        ['0x0057cdf3', '0x0057cec2'],
      ),
    JSON.stringify(binaries.directTerrainSamplerCalls),
  );
  check(
    'E179-A081-decomp-anchor-pins',
    binaries.decompAnchors.length === 11
      && binaries.decompAnchors.every((entry, index) => {
        const expected = DECOMP_ANCHOR_SPECS[index];
        return entry.id === expected.id
          && entry.path === expected.path
          && entry.anchors.length === expected.needles.length
          && entry.anchors.every((anchor, anchorIndex) =>
            anchor.needle === expected.needles[anchorIndex] && anchor.line > 0)
          && entry.matched === true;
      }),
    JSON.stringify(binaries.decompAnchors.map((entry) => [entry.id, entry.sha256])),
  );
  check(
    'E179-A082-specials-parser-residual-buffer',
    binaries.parserBoundary.sscanfFormat === '%d %s %s %s'
      && binaries.parserBoundary.clearedPerIteration === 'local_200[0]'
      && sameJson(
        binaries.parserBoundary.notClearedPerIteration,
        ['local_468', 'local_434'],
      )
      && binaries.parserBoundary.explicitBlankResetSitesForFourthTokenBuffer === 0
      && binaries.parserBoundary.missingFourthTokenResult
        === 'C-residual-stack-not-determined'
      && binaries.parserBoundary.commentTerminator === '#',
    JSON.stringify(binaries.parserBoundary),
  );
  check(
    'E179-A083-raw-coordinate-consumer',
    binaries.rawCoordinateConsumerBoundary.rawRecordBytes === 32
      && binaries.rawCoordinateConsumerBoundary.run1Reads32ByteRecords === true
      && binaries.rawCoordinateConsumerBoundary.copiesEightDwordsToEntity === true
      && sameJson(
        binaries.rawCoordinateConsumerBoundary.run2Fields,
        ['+0x1c', '+0x20', '+0x30'],
      )
      && binaries.rawCoordinateConsumerBoundary.dividesByTwenty === false
      && binaries.rawCoordinateConsumerBoundary.serverConversionObserved === false,
    JSON.stringify(binaries.rawCoordinateConsumerBoundary),
  );
  check(
    'E179-A084-table-immediate-and-load-calls',
    sameJson(
      binaries.tableOffsetChecks,
      [
        { site: '0x00578f1b', objectOffset: '0x00007de4', capacityImmediate: '0x00000096', matched: true },
        { site: '0x00578fa2', objectOffset: '0x00007de4', capacityImmediate: '0x00000096', matched: true },
      ],
    )
      && sameJson(
        binaries.specialsLoadCalls,
        [
          { site: '0x00578f27', target: '0x005785b0', matched: true },
          { site: '0x00578fae', target: '0x00578440', matched: true },
        ],
      ),
    JSON.stringify({ tableOffsetChecks: binaries.tableOffsetChecks, specialsLoadCalls: binaries.specialsLoadCalls }),
  );
  check(
    'E179-A085-current-web-anchor-lines',
    binaries.currentWebAnchors.length === 15
      && binaries.currentWebAnchors.every((anchor, index) => {
        const expected = CURRENT_WEB_NEEDLES[index];
        return anchor.id === expected.id
          && anchor.needle === expected.needle
          && anchor.line > 0
          && anchor.matched === true;
      })
      && impl.currentWebTransformContract.source.bytes === 82187
      && impl.currentWebTransformContract.source.sha256
        === '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
    JSON.stringify(impl.currentWebTransformContract.source),
  );
  check(
    'E179-A086-current-web-transform-semantics',
    impl.currentWebTransformContract.scale.rule
      === 'abs(transformB), or 1 when zero/nonfinite'
      && impl.currentWebTransformContract.rotation.lowByteQuarterTurns
        === 'flagsLowByte % 4'
      && impl.currentWebTransformContract.rotation.bit15AxisRule
        === 'bit15 clear -> client-x; bit15 set -> client-y'
      && impl.currentWebTransformContract.rotation.yawSource === 'transformA'
      && impl.currentWebTransformContract.rotation.zeroFlagsAxis === null
      && impl.currentWebTransformContract.rotation.otherFlagBits === 'unverified'
      && impl.currentWebTransformContract.rotation.rawFlagsPreserved === true,
    JSON.stringify(impl.currentWebTransformContract.rotation),
  );
  check(
    'E179-A087-divisor-twenty-boundary',
    impl.currentWebTransformContract.coordinates.clientUnitsPerWorldUnit === 20
      && impl.currentWebTransformContract.coordinates.serverWorldX === 'clientWorldX / 20'
      && impl.currentWebTransformContract.coordinates.serverWorldY === 'clientWorldY / 20'
      && impl.currentWebTransformContract.coordinates.elevationWorld === 'elevation / 20'
      && impl.currentWebTransformContract.semanticBoundary.verifiedCurrentWebOfflineMapping === true
      && impl.currentWebTransformContract.semanticBoundary.originalLoaderTransformClosed === false
      && impl.currentWebTransformContract.semanticBoundary.otherFlagBitsVerified === false,
    JSON.stringify(impl.currentWebTransformContract.semanticBoundary),
  );
  check(
    'E179-A088-e135-ownership-contract',
    impl.ownershipContract.zones.length === 4
      && sameJson(impl.ownershipContract.zones, matrix.zoneCensus)
      && impl.ownershipContract.rule
        === 'active independent playable interiors with direct TOB/NIF; do not compute modern-local coordinates or fold into modern scatter',
    impl.ownershipContract.rule,
  );
  check(
    'E179-A089-placement-and-visibility-policy',
    impl.placementAndVisibilityPolicy.modernUnresolvedRows.count === 8
      && impl.placementAndVisibilityPolicy.nonModernRows.count === 64
      && impl.placementAndVisibilityPolicy.nonModernRows.modernLocalMustBeNull === true
      && impl.placementAndVisibilityPolicy.nonModernRows.outlierRecord.preserveVerbatim === true
      && impl.placementAndVisibilityPolicy.nonModernRows.outlierRecord.generatedLandingPoint === null
      && impl.placementAndVisibilityPolicy.negativeBoundExtent.modernCount === 7
      && impl.placementAndVisibilityPolicy.negativeBoundExtent.clamped === false
      && impl.placementAndVisibilityPolicy.exportVisibility.runtimeVisibilityProven === false,
    JSON.stringify(impl.placementAndVisibilityPolicy),
  );
  check(
    'E179-A090-seven-residuals-open',
    impl.residuals.length === 7
      && impl.residuals.every((row, index) =>
        row.id === `E179-R0${index + 1}` && row.status === 'open')
      && impl.residualSummary.total === 7
      && impl.residualSummary.open === 7
      && impl.residualSummary.closedThisRound === 0
      && sameJson(
        impl.residualSummary.ids,
        ['E179-R01', 'E179-R02', 'E179-R03', 'E179-R04', 'E179-R05', 'E179-R06', 'E179-R07'],
      ),
    JSON.stringify(impl.residualSummary),
  );
  check(
    'E179-A091-implementation-requirements',
    impl.implementationRequirements.length === 8
      && impl.implementationRequirements.every((row, index) =>
        row.id === `E179-I0${index + 1}`
        && row.status === 'required-before-runtime-closure'
        && typeof row.requirement === 'string'
        && row.requirement.length > 30),
    `requirements=${impl.implementationRequirements.length}`,
  );
  check(
    'E179-A092-e142-crosscheck',
    impl.e142CrossCheck.codeSpanMatches.length === 8
      && impl.e142CrossCheck.codeSpanMatches.every((row) => row.matched === true)
      && impl.e142CrossCheck.callAnchorMatches.length === 10
      && impl.e142CrossCheck.callAnchorMatches.every((row) => row.matched === true)
      && impl.e142CrossCheck.loaderRawCoordinateCopyProven === true
      && impl.e142CrossCheck.ordinaryLoaderTerrainSamplerCallCount === 0
      && impl.e142CrossCheck.grassFamilyTerrainSamplerCallCount === 2
      && impl.e142CrossCheck.grassFamilyIsSeparateFromTobType4 === true,
    JSON.stringify(impl.e142CrossCheck),
  );
  check(
    'E179-A093-no-temporary-or-absolute-paths',
    ![evidence, matrix, scatter, joinDoc, impl].some((document) => {
      const text = stableJson(document);
      return text.includes('AppData')
        || text.includes('C:\\\\Users\\\\')
        || text.includes(path.resolve(REPO_ROOT));
    }),
    'no-temp-absolute-paths',
  );
  check(
    'E179-A094-report-is-not-output-member',
    evidence.rootDirectoryPolicy.artifactsUseRepoRelativePathsOnly === true
      && evidence.rootDirectoryPolicy.temporaryAbsolutePathsRecorded === false
      && !OUTPUT_NAMES.includes(REPORT_RELATIVE_PATH),
    'repo-relative-only',
  );
  check(
    'E179-A095-no-open-runtime-claims',
    impl.residuals.every((row) => row.status === 'open')
      && impl.residualSummary.closedThisRound === 0
      && joinDoc.lifecycleBoundary.runtimeClaim === false
      && scatter.exportAggregate.runtimeVisibilityProven === false
      && impl.currentWebTransformContract.semanticBoundary.originalLoaderTransformClosed === false,
    'runtime-residuals-open',
  );

  const failures = records.filter((record) => !record.passed);
  if (failures.length > 0) {
    throw new E179Error('artifact-invariant-failed', JSON.stringify(failures));
  }
  return {
    records,
    assertions: {
      total: records.length,
      passed: records.length,
      failed: 0,
      uniqueIds: seen.size,
    },
    totals: {
      combinedMatrixRows: matrix.summary.totalRows,
      targetModels: matrix.summary.targetModelCount,
      presentExportModels: matrix.summary.webExportPresentModels,
      missingExportModels: matrix.summary.webExportMissingModels,
      presentExportRows: matrix.summary.webExportPresentRows,
      missingExportRows: matrix.summary.webExportMissingRows,
      failedJoinRows: joinDoc.objectJoinCensus.uniqueFailedRows,
      missingJoinEdges: joinDoc.objectJoinCensus.missingEdgeCount,
      residualCount: impl.residuals.length,
      runtimeOpenCount: impl.residuals.filter((row) => row.status === 'open').length,
      runtimeClosedCount: 0,
      implementationRequirements: impl.implementationRequirements.length,
    },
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

export function buildManifestDocument({
  files,
  invariants,
}) {
  return {
    ...artifactBase(
      'manifest.json',
      'manifest',
      'Bind the five non-manifest E179 artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
    ),
    hashAlgorithm: 'sha256',
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    contentFiles: [...CONTENT_OUTPUT_NAMES],
    files,
    assertions: invariants.assertions,
    totals: invariants.totals,
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
}

export function buildArtifacts({
  rootDirectory = REPO_ROOT,
} = {}) {
  const pinned = loadPinnedBufferSet(rootDirectory);
  const binary = verifyClientBinary(rootDirectory);
  const { pins, buffersByPath } = pinned;
  const readPinnedJson = (pinId, label) => {
    const pin = INPUT_PINS.find((entry) => entry.id === pinId);
    requireCondition(pin !== undefined, 'unknown-input-pin', pinId);
    return readJsonBuffer(buffersByPath.get(pin.path), label);
  };

  const env = readPinnedJson('environment-json', 'environment-json');
  const envManifest = readPinnedJson('environment-manifest', 'environment-manifest');
  const objects = readPinnedJson('objects-json', 'objects-json');
  const objectsManifest = readPinnedJson('objects-manifest', 'objects-manifest');
  const e135Evidence = readPinnedJson('e135-evidence', 'e135-evidence');
  const e135Matrix = readPinnedJson('e135-matrix', 'e135-matrix');
  const e142Contract = readPinnedJson('e142-contract', 'e142-contract');
  const e88Evidence = readPinnedJson('e88-evidence', 'e88-evidence');
  const e88ObjectJoin = readPinnedJson('e88-object-spawn-join', 'e88-object-spawn-join');
  const e177QstInput = readPinnedJson('e177-qst-input', 'e177-qst-input');

  const grs = loadGrsSet(buffersByPath);
  const tobByZone = Object.fromEntries(
    TOB_FILE_PINS.map((pin) => {
      const zoneId = Number(pin.id.replace(/^tob-z/u, ''));
      return [zoneId, parseTobBuffer(buffersByPath.get(pin.path))];
    }),
  );
  const specialsTextPin = INPUT_PINS.find((pin) => pin.id === 'specials-text');
  const decodedSpecialsText = parseSpecialsText(
    buffersByPath.get(specialsTextPin.path).toString('utf8'),
    grs.byKey.specials.index.entries.map((entry) => entry.name),
  );
  const specialsTable = {
    ...decodedSpecialsText,
    records: Object.fromEntries(
      decodedSpecialsText.records.map((record) => [record.id, record]),
    ),
  };

  validateDerivedWorkspaceData({
    env,
    envManifest,
    objects,
    objectsManifest,
    grs,
  });
  const binaryContract = buildBinaryAndSourceContract(binary, buffersByPath);
  const { matrix, modernAssets, modernModels, modernTextures } = buildMatricesAndOwnership({
    env,
    objects,
    tobByZone,
    specialsTable,
    e135Matrix,
    grsTargets: null,
    buffersByPath,
  });
  const scatterResourceContract = buildScatterResourceContract({
    env,
    envManifest,
    buffersByPath,
    grs,
    specialsTable,
    decodedSpecialsText,
    targetRecordsCensus: matrix.targetCensus,
  });
  const joinSpecialsContract = buildJoinSpecialsContract({
    rootDirectory,
    buffersByPath,
    objects,
    e88Evidence,
    e88ObjectJoin,
    e177QstInput,
  });
  const implementationContract = buildImplementationContract({
    binaryContract,
    instanceMatrix: matrix,
    e142Contract,
    e135Evidence,
  });
  const evidence = buildEvidenceDocument({
    rootDirectory,
    pinnedInputs: pins,
    binaryContract,
    matrix,
    scatterContract: scatterResourceContract,
    joinContract: joinSpecialsContract,
    implementationContract,
  });
  const invariants = verifyArtifactInvariants({
    evidence,
    instanceMatrix: matrix,
    scatterResourceContract,
    joinSpecialsContract,
    implementationContract,
  });

  const contentDocuments = {
    'evidence.json': evidence,
    'instance-matrix.json': matrix,
    'scatter-resource-contract.json': scatterResourceContract,
    'join-specials-contract.json': joinSpecialsContract,
    'implementation-contract.json': implementationContract,
  };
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
    inputPins: pins,
    derivedWorkspace: {
      models: modernModels.length,
      assets: modernAssets.length,
      textures: modernTextures.length,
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
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => entry.name),
    expectedNonRegularEntries: directoryEntries
      .filter(
        (entry) =>
          OUTPUT_NAMES.includes(entry.name)
          && (entry.isSymbolicLink() || !entry.isFile()),
      )
      .map((entry) => entry.name),
    missingExpectedEntries: OUTPUT_NAMES.filter((name) => !entryNames.includes(name)),
  };
}

export function rejectUnsafeOutputShape(shape) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E179Error(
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
    throw new E179Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E179Error('unexpected-output-entries', JSON.stringify(shape.unexpectedEntries));
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E179Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E179Error('missing-output-entries', JSON.stringify(shape.missingExpectedEntries));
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
    throw new E179Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) return args[0];
  throw new E179Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E179_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E179_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (!writeMode && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)) {
      throw new E179Error('readback-incomplete', JSON.stringify(initialShape));
    }
    const built = buildArtifacts();
    if (writeMode) {
      fs.mkdirSync(outputDirectory, { recursive: true });
      rejectUnsafeOutputShape(inspectOutputDirectory(outputDirectory));
      for (const name of OUTPUT_NAMES) {
        fs.writeFileSync(path.join(outputDirectory, name), built.expectedBuffers[name]);
      }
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
      totals: built.invariants.totals,
      report: {
        path: REPORT_RELATIVE_PATH,
        outputSetMember: false,
      },
    };
    process.stdout.write(stableJson(result));
  } catch (error) {
    if (error instanceof E179Error) {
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
