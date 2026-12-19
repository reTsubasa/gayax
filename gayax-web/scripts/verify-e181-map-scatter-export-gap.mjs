#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  buildEnvironmentMeshPackage,
  classifyEnvironmentShapeVisibility,
  describeEnvironmentShapeCollision,
} from '../fixtures/e181-e182-source-observation-v1/source/gayax-web/src/environment-mesh.js';
import {
  NIF_NULL_REF,
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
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
  'reverse-e181-map-scatter-export-gap',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-167-RR-07-U06-RR-07-U03-RR-06-U06-E181-map-scatter-export-gap-and-material-contract.md';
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
const HISTORICAL_SOURCE_DEPENDENCY_PINS = Object.freeze([
  Object.freeze({
    id: 'character-mesh-format-snapshot-dependency',
    path: 'gayax-web/public/character-mesh-format.js',
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/public/character-mesh-format.js',
    bytes: 8671,
    sha256:
      'e2fc63ab59f6e8015e8d6c23e2e152a08f67b442c25a3aaa1245120b22db6130',
  }),
]);
export const OUTPUT_LOGICAL_ROOT =
  'gayax-web/output/reverse-e181-map-scatter-export-gap';
export const OUTPUT_NAMES = Object.freeze([
  'evidence.json',
  'export-gap-matrix.json',
  'nif-visibility-material-contract.json',
  'tob-specials-parser-contract.json',
  'implementation-contract.json',
  'manifest.json',
]);
export const CONTENT_OUTPUT_NAMES = Object.freeze(
  OUTPUT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const JSON_OUTPUT_NAMES = OUTPUT_NAMES;
export const OUTPUT_SCHEMAS = Object.freeze({
  'evidence.json': 'gayax.e181.evidence.v1',
  'export-gap-matrix.json': 'gayax.e181.export-gap-matrix.v1',
  'nif-visibility-material-contract.json':
    'gayax.e181.nif-visibility-material-contract.v1',
  'tob-specials-parser-contract.json':
    'gayax.e181.tob-specials-parser-contract.v1',
  'implementation-contract.json':
    'gayax.e181.implementation-contract.v1',
  'manifest.json': 'gayax.e181.manifest.v1',
});
export const SCHEMA_VERSION = 1;
export const GENERATED_AT = '2026-12-20T00:00:00.000Z';

export const ROUND = Object.freeze({
  evidenceId: 'E181',
  parentEvidenceIds: Object.freeze(['E179', 'E148', 'E145', 'E135']),
  round: 167,
  issue: 177,
  date: '2026-12-20',
  routeKey: 'RR-07-U06+RR-07-U03+RR-06-U06',
  routeIds: Object.freeze(['RR-07-U06', 'RR-07-U03', 'RR-06-U06']),
  status: 'static-export-gap-closed-runtime-material-residuals-open',
  title: 'E181 map scatter export gap and NIF material contract',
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
  existingE179ArtifactsModifiedByVerifier: false,
  gitWritePerformedByVerifier: false,
  githubWritePerformedByVerifier: false,
  originalArchivesReadOnly: true,
});

const SECRET_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/iu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/u,
  /\b(?:mysql|mariadb):\/\/[^:\s/@]+:[^@\s]+@/iu,
]);

export class E181Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E181Error';
    this.code = code;
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const hex = (value, width = 8) =>
  Number(value).toString(16).padStart(width, '0');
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
  if (!condition) throw new E181Error(code, message);
}

export function assertNoSecretPatterns(text, label) {
  for (const pattern of SECRET_PATTERNS) {
    const match = pattern.exec(text);
    if (match) {
      throw new E181Error('secret-pattern-detected', `${label}: ${pattern}`);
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
]);

const UPSTREAM_EVIDENCE_PINS = Object.freeze([
  Object.freeze({
    id: 'e135-zone-ownership-matrix',
    path: 'gayax-web/output/reverse-e135-zone-ownership-closure/zone-ownership-matrix.json',
    bytes: 394855,
    sha256: '727b12fc03a1e401faf9d398be2a5e1a3c3271cca04881f1bff87f0787849e86',
    role: 'e135-zone-ownership-matrix',
  }),
  Object.freeze({
    id: 'e145-closure-contract',
    path: 'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/closure-contract.json',
    bytes: 78495,
    sha256: '5c64f67025f07c1d1fc3dfade09d99558a49c442c65e15ba2f42dc08f8e46d0a',
    role: 'e145-portal-runtime-evidence-static-contract',
  }),
  Object.freeze({
    id: 'e148-original-transform-contract',
    path: 'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/original-transform-elevation-contract.json',
    bytes: 101389,
    sha256: '3ae67cd62afd18e7037e7386071024e396209659e4d7de79dbbc405c2ecfa1e5',
    role: 'e148-original-transform-and-pi-contract',
  }),
  Object.freeze({
    id: 'e179-instance-matrix',
    path: 'gayax-web/output/reverse-e179-map-scatter-residual-closure/instance-matrix.json',
    bytes: 164110,
    sha256: 'd64bdb47d15bbda68654785b5042ebc979de5b6a9f6871a311abc88225b523a3',
    role: 'e179-72-row-scatter-matrix',
  }),
  Object.freeze({
    id: 'e179-scatter-resource-contract',
    path: 'gayax-web/output/reverse-e179-map-scatter-residual-closure/scatter-resource-contract.json',
    bytes: 38193,
    sha256: '53a285128e5e130d34ee207669a8bd323ddb708fc887f45d29a89c4e34983d8e',
    role: 'e179-scatter-resource-contract',
  }),
  Object.freeze({
    id: 'e179-implementation-contract',
    path: 'gayax-web/output/reverse-e179-map-scatter-residual-closure/implementation-contract.json',
    bytes: 38091,
    sha256: '64e89bcd9db5eb72a6ecabefaa18dd6a961df1cffde372f1de010763f8d29786',
    role: 'e179-implementation-contract',
  }),
  Object.freeze({
    id: 'e179-report',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-20-163-RR-07-U06-RR-07-U03-RR-06-U06-E179-map-scatter-residual-static-closure.md',
    bytes: 12230,
    sha256: '8c5db420a5f154f6bff0ba733b6b00ea02d49d8461a1b92aaf05e3908c43c6b3',
    role: 'e179-obsidian-report',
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
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/src/environment-layout.js',
    originCommit: HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    bytes: 82187,
    sha256: '63a9f4409df17dfd3ca050f4bf927351337ecd1b247a0f97da6c361a160771a0',
    role: 'current-web-tob-scatter-layout-source',
  }),
  Object.freeze({
    id: 'environment-mesh-source',
    path: 'gayax-web/src/environment-mesh.js',
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/src/environment-mesh.js',
    originCommit: HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    bytes: 36679,
    sha256: '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
    role: 'current-web-nif-material-mesh-exporter',
  }),
  Object.freeze({
    id: 'nif-format-source',
    path: 'gayax-web/src/nif-format.js',
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/src/nif-format.js',
    originCommit: HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    bytes: 72067,
    sha256: '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
    role: 'current-web-nif-parser',
  }),
  Object.freeze({
    id: 'environment-importer-source',
    path: 'gayax-web/scripts/import-gayax-environment.js',
    snapshotPath:
      'gayax-web/fixtures/e181-e182-source-observation-v1/source/gayax-web/scripts/import-gayax-environment.js',
    originCommit: HISTORICAL_SOURCE_SNAPSHOT.originCommit,
    bytes: 41217,
    sha256: '661d78a5be56779e5ddbc05fd49b90d13826b6b7ca6c9a8e73a6d86fd2659dfa',
    role: 'current-web-environment-exporter-entrypoint',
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
    id: 'dec-transform-composer',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582ed0.c',
    bytes: 3051,
    sha256: 'd698430df29b805890194e149b6174d4b307cb78003478f9768e9ecfd801f29e',
    role: 'decompiled-tob-transform-composer',
  }),
  Object.freeze({
    id: 'dec-tob-loader-a',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582f90.c',
    bytes: 4624,
    sha256: '2503a974fe39d27a05dfe404af4cc11b50be224152d316ec9e58a598368b588d',
    role: 'decompiled-ordinary-tob-loader-a',
  }),
  Object.freeze({
    id: 'dec-tob-reader',
    path: 'gayax-web/output/rea-tob-loaders/functions/0x57cfb0.c',
    bytes: 7119,
    sha256: '73d7f8dae361a26138b7d62f586a49bd6d98f130b110b08fbc7477724c0d3f1f',
    role: 'decompiled-tob-reader-and-loader-caller',
  }),
  Object.freeze({
    id: 'dec-loader-run-budgeted',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f0f0.c',
    bytes: 7429,
    sha256: '879a25bf385b048257a5225e9d0134552353e7e7290f5c220cda861661fb6a56',
    role: 'decompiled-budgeted-scene-loader-visibility-bits',
  }),
  Object.freeze({
    id: 'dec-loader-run-all',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f530.c',
    bytes: 6213,
    sha256: 'f3c2327afd620e1860e250f19892aa0d87ae60bbb7b014fc17d798b49830b5c1',
    role: 'decompiled-all-scene-loader-visibility-bits',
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
  Object.freeze({ id: 17, nifName: 'ge_head.NIF', assetId: 'special-ge-head', webExportPresent: true, recordCount: 14, bytes: 214937, sha256: 'e9b6ce4088275ccc8de21e93afdc60c4f30f38d93797cf4ab971975aec73a90e', animationFlag: 'noani' }),
  Object.freeze({ id: 18, nifName: 'ge_horn.NIF', assetId: 'special-ge-horn', webExportPresent: true, recordCount: 10, bytes: 5184, sha256: 'dd81398f7ee95242e46b9388eb1c14d990e09608ebb362f6e967e0aae6cb22c0', animationFlag: 'noani' }),
  Object.freeze({ id: 20, nifName: 'ge_bearskin.NIF', assetId: 'special-ge-bearskin', webExportPresent: true, recordCount: 1, bytes: 1548, sha256: '90c990cb67a7fd0dea0947a96c6e9addbe8180e4882271882f0af1bfbd5f795f', animationFlag: 'noani' }),
  Object.freeze({ id: 21, nifName: 'ge_bearskin02.NIF', assetId: 'special-ge-bearskin02', webExportPresent: false, recordCount: 4, bytes: 1552, sha256: '6a18756555d023c258e10d86dc3dcfb6fae08cd218a0524b96e2507068006634', animationFlag: 'noani' }),
  Object.freeze({ id: 22, nifName: 'ge_lionskin02.NIF', assetId: 'special-ge-lionskin02', webExportPresent: true, recordCount: 10, bytes: 7211, sha256: '740e7e8a1269a0aab436d10b1c2ff8b4c2ee1e207a6a6068d38edfac3a081143', animationFlag: 'noani' }),
  Object.freeze({ id: 23, nifName: 'ge_wolfskin02.NIF', assetId: 'special-ge-wolfskin02', webExportPresent: true, recordCount: 2, bytes: 8195, sha256: '12a7943938f1f4aa80c5079ff2a4f007c8fde18f7f794fdcb282ed2e5459a914', animationFlag: 'noani' }),
  Object.freeze({ id: 24, nifName: 'ge_arock_1.NIF', assetId: 'special-ge-arock-1', webExportPresent: true, recordCount: 5, bytes: 6876, sha256: 'cf1a6029a2a54690c25da814736df0f401cdee17a4a1039d5ae8ad553491e155', animationFlag: 'noani' }),
  Object.freeze({ id: 25, nifName: 'ge_arock_2.NIF', assetId: 'special-ge-arock-2', webExportPresent: true, recordCount: 2, bytes: 7660, sha256: '2558805d5ac76a4ed069e48f8013dbc5221303bb52e38e688b26e1765803aa60', animationFlag: 'noani' }),
  Object.freeze({ id: 26, nifName: 'ge_arock_3.NIF', assetId: 'special-ge-arock-3', webExportPresent: true, recordCount: 4, bytes: 8968, sha256: '37680ab4cd4a331758dd24a0cc743170b7b9ef2d35ca81b23fd43935b4f1d117', animationFlag: 'noani' }),
  Object.freeze({ id: 33, nifName: 'es_firecol.NIF', assetId: 'special-es-firecol', webExportPresent: true, recordCount: 2, bytes: 20185, sha256: 'b2441f06160fc36c867b85ccf565b49d48d91399c8695dcde4b0adea8b3b8e41', animationFlag: 'ani' }),
  Object.freeze({ id: 69, nifName: 'el_dg_obj01.NIF', assetId: 'special-el-dg-obj01', webExportPresent: false, recordCount: 2, bytes: 10091, sha256: '903c40b2b93c6793c7ce91f38233d6fd86429c7b30aed7a41066ed649bfd568d', animationFlag: 'ani' }),
  Object.freeze({ id: 70, nifName: 'el_dg_obj02.NIF', assetId: 'special-el-dg-obj02', webExportPresent: false, recordCount: 1, bytes: 13021, sha256: 'f92e184bb96328691521e578dfab9036237b5b01145784e2e315e79f419ed02f', animationFlag: 'noani' }),
  Object.freeze({ id: 72, nifName: 'el_dg_obj04.NIF', assetId: 'special-el-dg-obj04', webExportPresent: false, recordCount: 1, bytes: 7492, sha256: '9547410d9f1ca348f51487a9583391c0bb2ae59b4059fa0fff8ac767e01f2f07', animationFlag: 'ani' }),
  Object.freeze({ id: 73, nifName: 'el_dg_obj05.NIF', assetId: 'special-el-dg-obj05', webExportPresent: false, recordCount: 1, bytes: 6542, sha256: '0eb0dc25fc8252f5311fb52261e7c958b122134b2ce4e49dfae7ab5ad30034ca', animationFlag: 'ani' }),
  Object.freeze({ id: 74, nifName: 'el_dg_obj06.NIF', assetId: 'special-el-dg-obj06', webExportPresent: false, recordCount: 5, bytes: 6559, sha256: '5a63fc18ca812b173af7928053f1a4cab76e5b7017ea5caf5fa8248f29df9ac0', animationFlag: 'ani' }),
]);

export const ZONE_EXPECTATIONS = Object.freeze({
  120: Object.freeze({
    hostZoneId: 199,
    originalResolver: 100,
    currentWebResolver: 120,
    count: 17,
    byId: Object.freeze({ 20: 1, 21: 4, 22: 10, 23: 2 }),
    flags: Object.freeze({ 0: 17 }),
  }),
  121: Object.freeze({
    hostZoneId: 199,
    originalResolver: 101,
    currentWebResolver: 121,
    count: 24,
    byId: Object.freeze({ 17: 14, 18: 10 }),
    flags: Object.freeze({ 0: 1, 32770: 13, 32771: 10 }),
  }),
  221: Object.freeze({
    hostZoneId: 299,
    originalResolver: 203,
    currentWebResolver: 221,
    count: 13,
    byId: Object.freeze({ 24: 5, 25: 2, 26: 4, 33: 2 }),
    flags: Object.freeze({ 0: 12, 32769: 1 }),
  }),
  321: Object.freeze({
    hostZoneId: 399,
    originalResolver: 303,
    currentWebResolver: 321,
    count: 10,
    byId: Object.freeze({ 69: 2, 70: 1, 72: 1, 73: 1, 74: 5 }),
    flags: Object.freeze({ 0: 8, 2: 2 }),
  }),
});

export const MODERN_ZONE_COMPOSITIONS_EXPECTED = Object.freeze({
  199: Object.freeze([100, 101, 102, 103, 104]),
  299: Object.freeze([200, 201, 202, 203, 204]),
  399: Object.freeze([300, 301, 302, 303, 304]),
  410: Object.freeze([410]),
  499: Object.freeze([400, 401, 402, 403, 404, 405, 406, 407, 408, 409]),
  599: Object.freeze([500, 501, 502, 503]),
});

const CODE_SPAN_SPECS = Object.freeze([
  { id: 'FUN_0043bb40', start: 0x43bb40, bytes: 276, sha256: 'c3426762b66839b09416ddf4ac2032609a75505623ac699442219b8ef29e7ff1', role: 'collector-app-cull-scan-span' },
  { id: 'FUN_0056bed0', start: 0x56bed0, bytes: 255, sha256: 'ea949cabd4b858ee458d7670f82ea5afd906ba9b2368dc40d0bdbd23e460ca0f', role: 'app-cull-bit0-setter-span-a' },
  { id: 'FUN_0056bfe0', start: 0x56bfe0, bytes: 669, sha256: 'e9f673fd95b7b79baa437397fbf569bd8c2b87a5a4c9bfcde88dce362f9e7ad1', role: 'app-cull-bit0-setter-span-b' },
  { id: 'FUN_0056f0f0', start: 0x56f0f0, bytes: 879, sha256: '442f3e8ec4257c69577a86c3d9db41c385d1c25db5016b5d90d769632f5691dc', role: 'budgeted-scene-loader-visibility-bit-lifecycle' },
  { id: 'FUN_0056f530', start: 0x56f530, bytes: 672, sha256: '324654db72f2dca1eb968660f6c1b1344171b1c8f9c4efde44a095b6ad4cfe38', role: 'all-scene-loader-visibility-bit-lifecycle' },
  { id: 'FUN_005bbff0', start: 0x5bbff0, bytes: 24, sha256: '019b5b42044261e54754d10b407ac1adf5f46ba97bb189c32643c9e9d397bb8a', role: 'startup-float32-pi-bss-initializer' },
  { id: 'FUN_00578440', start: 0x578440, bytes: 336, sha256: '25b7a15e4a5f3f6dd25ce326a9417b095743a7c121e35d495c7b21126388fcb3', role: 'specials-text-parser' },
  { id: 'FUN_00578720', start: 0x578720, bytes: 3184, sha256: 'b02704028db6c3f1ce7e741d9b37d12769fbb3fb90dade941fe6428329434453', role: 'tob-table-bootstrap' },
  { id: 'FUN_00582ed0', start: 0x582ed0, bytes: 184, sha256: '44dd83abf7b513b41e5d1bb4a735a3a0b22e87c5b4fe4e735853d86b5cd90d15', role: 'tob-transform-composer' },
]);

const RAW_ANCHOR_SPECS = Object.freeze([
  { id: 'raw-collector-bit0-test', address: 0x43bb58, hex: 'f6401401', role: 'collector-tests-avobject-bit0' },
  { id: 'raw-collector-skip-branch', address: 0x43bb5c, hex: '0f84ec000000', role: 'collector-skip-branch-when-bit0-clear' },
  { id: 'raw-app-cull-or-bit0-a', address: 0x56beea, hex: '80481401', role: 'scene-collision-path-sets-bit0' },
  { id: 'raw-app-cull-or-bit0-b', address: 0x56bf90, hex: '804e1401', role: 'nocollision-group-sets-bit0' },
  { id: 'raw-budgeted-transform-call', address: 0x56f2c5, hex: 'e8063c0100', role: 'budgeted-loader-calls-transform-composer' },
  { id: 'raw-budgeted-clear-before', address: 0x56f2ea, hex: '66816714feff', role: 'budgeted-loader-clears-word-bit0-before-transform' },
  { id: 'raw-budgeted-test-after', address: 0x56f3bf, hex: 'f6471401', role: 'budgeted-loader-tests-bit0-after-install' },
  { id: 'raw-budgeted-clear-after', address: 0x56f3c5, hex: '66216f14', role: 'budgeted-loader-clears-word-bit0-after-test' },
  { id: 'raw-all-transform-call', address: 0x56f63b, hex: 'e890380100', role: 'all-loader-calls-transform-composer' },
  { id: 'raw-all-test-after', address: 0x56f77b, hex: 'f6461401', role: 'all-loader-tests-bit0-after-install' },
  { id: 'raw-all-clear-after', address: 0x56f781, hex: '66216e14', role: 'all-loader-clears-word-bit0-after-test' },
  { id: 'raw-world-clear-bit0', address: 0x57aba9, hex: '66816014feff', role: 'spatial-world-clear-word-bit0' },
  { id: 'constant-specials-format', address: 0x808328, hex: '256420257320257320257300', role: 'specials-sscanf-format' },
  { id: 'constant-ani-token', address: 0x808324, hex: '616e6900', role: 'specials-ani-token' },
  { id: 'constant-lang-token', address: 0x80831c, hex: '6c616e6700000000', role: 'specials-lang-token' },
]);

const CALL_ANCHOR_SPECS = Object.freeze([
  { id: 'transform-zero-flags-yaw-only', caller: 'FUN_00582ed0', site: 0x582efa, target: 0x5baf50 },
  { id: 'transform-nonzero-client-y', caller: 'FUN_00582ed0', site: 0x582f35, target: 0x5baed0 },
  { id: 'transform-nonzero-client-x', caller: 'FUN_00582ed0', site: 0x582f45, target: 0x5bae90 },
  { id: 'transform-yaw-matrix', caller: 'FUN_00582ed0', site: 0x582f55, target: 0x5baf10 },
  { id: 'transform-matrix-multiply', caller: 'FUN_00582ed0', site: 0x582f68, target: 0x5bb1f0 },
  { id: 'specials-bootstrap-archive-parser', caller: 'FUN_00578720', site: 0x578f27, target: 0x5785b0 },
  { id: 'specials-bootstrap-disk-parser', caller: 'FUN_00578720', site: 0x578fae, target: 0x578440 },
  { id: 'budgeted-loader-transform-call', caller: 'FUN_0056f0f0', site: 0x56f2c5, target: 0x582ed0 },
  { id: 'all-loader-transform-call', caller: 'FUN_0056f530', site: 0x56f63b, target: 0x582ed0 },
]);

const TABLE_IMMEDIATE_CHECKS = Object.freeze([
  { id: 'specials-bootstrap-disk-table', site: 0x578f1b, offset: 0x7de4, capacity: 0x96 },
  { id: 'specials-bootstrap-archive-table', site: 0x578fa2, offset: 0x7de4, capacity: 0x96 },
]);

const DECOMP_ANCHOR_SPECS = Object.freeze([
  {
    id: 'dec-specials-parser',
    path: 'gayax-web/output/rea-buildings/functions/0x578440.c',
    needles: [
      "local_200[0] = '\\0';",
      'sscanf(local_400,s__d__s__s__s_00808328,&local_46c,local_200,local_468,local_434);',
      'strncmp(local_468,(char *)&PTR_DAT_00808324,3)',
      'strncmp(local_434,&DAT_0080831c,4)',
      "if (local_400[0] == '#')",
      "if (local_468[0] == '\\0')",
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
    id: 'dec-transform-composer',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582ed0.c',
    needles: [
      'uVar2 = *(undefined4 *)(param_2 + 0x14);',
      'uVar1 = *(ushort *)(param_2 + 6);',
      'fVar3 = (float)(byte)uVar1 * DAT_008c0d24 * 0.5;',
      'if ((uVar1 & 0x8000) == 0) {',
      'FUN_005baf50(uVar2,0,0,0x3f800000);',
      'puVar4 = (undefined4 *)FUN_005bb1f0(local_24,local_6c);',
    ],
  },
  {
    id: 'dec-tob-loader-a',
    path: 'gayax-web/output/rea-building-loaders/functions/0x582f90.c',
    needles: [
      'uVar8 = FUN_00584fd0((uint)uVar3,(uint)uVar2);',
      'FUN_00582ed0(piVar7,param_2);',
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
    id: 'dec-loader-run-budgeted',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f0f0.c',
    needles: [
      '*(int **)(iVar10 + 0x10) = piVar8;',
      '*(ushort *)(piVar8 + 5) = *(ushort *)(piVar8 + 5) & 0xfffe;',
    ],
  },
  {
    id: 'dec-loader-run-all',
    path: 'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f530.c',
    needles: [
      '*(int **)(iVar4 + 0x10) = piVar10;',
      '*(ushort *)(piVar10 + 5) = *(ushort *)(piVar10 + 5) & 0xfffe;',
    ],
  },
]);

const CURRENT_WEB_NEEDLES = Object.freeze([
  {
    id: 'modern-compositions-declaration',
    path: 'gayax-web/src/environment-layout.js',
    needle: 'export const MODERN_ZONE_COMPOSITIONS = Object.freeze({',
  },
  {
    id: 'scatter-iterates-compositions',
    path: 'gayax-web/src/environment-layout.js',
    needle: 'for (const [modernZoneKey, sourceZoneIds] of Object.entries(',
  },
  {
    id: 'scatter-tracks-models-only-west-of-zone-loop',
    path: 'gayax-web/src/environment-layout.js',
    needle: 'const modelEntry = trackReferencedModel(',
  },
  {
    id: 'importer-exports-layout-models',
    path: 'gayax-web/scripts/import-gayax-environment.js',
    needle: '...layout.models.map((model) => ({',
  },
  {
    id: 'importer-exports-vegetation-models',
    path: 'gayax-web/scripts/import-gayax-environment.js',
    needle: '...vegetationLayout.models.map((model) => ({',
  },
  {
    id: 'importer-model-list-output',
    path: 'gayax-web/scripts/import-gayax-environment.js',
    needle: 'models: layout.models,',
  },
  {
    id: 'mesh-base-slot-resolver',
    path: 'gayax-web/src/environment-mesh.js',
    needle: 'function resolveShapeTextureFile(shape) {',
  },
  {
    id: 'mesh-base-slot-first',
    path: 'gayax-web/src/environment-mesh.js',
    needle: 'const base = shape.textureInfo?.base?.file ?? null;',
  },
  {
    id: 'mesh-base-uvset-geometry',
    path: 'gayax-web/src/environment-mesh.js',
    needle: 'shape.textureInfo?.base?.uvSet ?? 0,',
  },
  {
    id: 'nif+applymode-parse'.replace('+', '-'),
    path: 'gayax-web/src/nif-format.js',
    needle: "const applyMode = reader.u32('applyMode');",
  },
  {
    id: 'nif-alpha-fields',
    path: 'gayax-web/src/nif-format.js',
    needle: "testFunction: (flags >> 10) & 0x0007,",
  },
  {
    id: 'nif-zbuffer-fields',
    path: 'gayax-web/src/nif-format.js',
    needle: "write: (flags & 0x0002) !== 0,",
  },
  {
    id: 'nif-vertex-color-fields',
    path: 'gayax-web/src/nif-format.js',
    needle: "const vertexMode = reader.u32('vertexMode');",
  },
  {
    id: 'nif-uv-controller-parser',
    path: 'gayax-web/src/nif-format.js',
    needle: 'function parseUvController(reader) {',
  },
]);

const EXPORTER_ABSENT_PATTERNS = Object.freeze([
  { id: 'no-apply-mode-serialization', pattern: /\bapplyMode\b/u },
  { id: 'no-zbuffer-serialization', pattern: /\bzBuffer\b/u },
  { id: 'no-vertex-color-property-serialization', pattern: /\bvertexColor\b/u },
  { id: 'no-controller-serialization', pattern: /\bcontrollerRef\b/u },
  { id: 'no-alpha-test-function-serialization', pattern: /\btestFunction\b/u },
  { id: 'no-alpha-sorter-flag-serialization', pattern: /\bnoSorter\b/u },
  { id: 'no-dark-slot-serialization', pattern: /\bdark\b/u },
]);

export function verifyPinnedFiles(
  pins = INPUT_PINS,
  { rootDirectory = REPO_ROOT, errorCode = 'input-pin-mismatch' } = {},
) {
  return pins.map((pin) => {
    const resolvedPin = pin.snapshotPath ?? pin.path;
    const absolutePath = path.resolve(
      rootDirectory,
      ...resolvedPin.split('/'),
    );
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new E181Error(
        errorCode,
        `${resolvedPin}: ${error.code ?? String(error)}`,
      );
    }
    const digest = sha256(buffer);
    if (buffer.length !== pin.bytes || digest !== pin.sha256) {
      throw new E181Error(
        errorCode,
        `${resolvedPin}: expected ${pin.bytes}/${pin.sha256}, got ${buffer.length}/${digest}`,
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
  const pins = verifyPinnedFiles(INPUT_PINS, { rootDirectory });
  verifyPinnedFiles(HISTORICAL_SOURCE_DEPENDENCY_PINS, { rootDirectory });
  const buffersByPath = new Map(
    INPUT_PINS.map((pin) => [
      pin.path,
      fs.readFileSync(path.resolve(
        rootDirectory,
        ...(pin.snapshotPath ?? pin.path).split('/'),
      )),
    ]),
  );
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
    throw new E181Error(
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
  const entryPointRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionTableOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionTableOffset + index * 40;
    sections.push({
      name: buffer.subarray(offset, offset + 8)
        .toString('latin1')
        .replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  requireCondition(
    machine === 0x14c
      && optionalMagic === 0x10b
      && sectionCount === 5
      && optionalHeaderSize === 224
      && imageBase === 0x400000
      && entryPointRva === 0x195bd0,
    'unexpected-pe32-layout',
    `machine=${hex(machine)} optionalMagic=${hex(optionalMagic)} sections=${sectionCount} optionalSize=${optionalHeaderSize} imageBase=${hex(imageBase)} entry=${hex(entryPointRva)}`,
  );
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    optionalMagic,
    entryPointRva,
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
  throw new E181Error('binary-va-unmapped', `${hex(va)} length=${length}`);
}

function binarySlice(buffer, parsed, va, length) {
  const offset = vaToRawOffset(parsed, va, length);
  return buffer.subarray(offset, offset + length);
}

function resolveDirectCall(buffer, parsed, site) {
  const bytes = binarySlice(buffer, parsed, site, 5);
  requireCondition(bytes[0] === 0xe8, 'not-direct-call', hex(site));
  return site + 5 + bytes.readInt32LE(1);
}

function lineOfNeedle(text, needle) {
  const lines = text.split(/\r?\n/u);
  return lines.findIndex((line) => line.includes(needle)) + 1;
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

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function sameMap(left, right) {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key, index) => (
      key === rightKeys[index]
      && Object.is(left[key], right[key])
    ));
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

function readJsonBuffer(buffer, label) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    throw new E181Error('json-parse-failed', `${label}: ${error.message}`);
  }
}

export function parseTobBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) throw new TypeError('TOB input must be a Buffer');
  if (buffer.length % 32 !== 0) {
    throw new E181Error('invalid-tob-length', `${buffer.length}`);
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
    ? new Map(
      archiveNames.map((name) => [
        name.replace(/^\//u, '').toLowerCase(),
        name,
      ]),
    )
    : null;
  const records = dataLines.map((line, lineIndex) => {
    const tokens = line.trim().split(/\s+/u).filter(Boolean);
    if (tokens.length < 3) {
      throw new E181Error('invalid-specials-row', `line=${lineIndex + 1} ${line}`);
    }
    const id = Number(tokens[0]);
    if (!Number.isInteger(id) || id !== lineIndex) {
      throw new E181Error(
        'invalid-specials-id-order',
        `line=${lineIndex + 1} id=${tokens[0]} expected=${lineIndex}`,
      );
    }
    const name = tokens[1];
    const animationFlag = tokens[2];
    if (!['ani', 'noani'].includes(animationFlag)) {
      throw new E181Error(
        'invalid-animation-flag',
        `id=${id} token=${animationFlag}`,
      );
    }
    const fourthToken = tokens[3] ?? null;
    const trailingTokens = tokens.slice(4);
    if (trailingTokens.length > 0) {
      throw new E181Error('unexpected-trailing-token', `id=${id}`);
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
  return {
    physicalLineCount: physicalLines.length,
    endsWithNewline: text.endsWith('\n'),
    lineEnding: text.includes('\r\n') ? 'CRLF' : 'LF',
    commentLine: commentLine === null
      ? null
      : { line: commentIndex + 1, text: commentLine },
    dataRowCount: records.length,
    records,
    exactLangIds: records
      .filter((row) => row.fourthToken === 'lang')
      .map((row) => row.id),
    nonMatchingFourthTokens: records
      .filter((row) => row.fourthToken !== null && row.fourthToken !== 'lang')
      .map((row) => ({ id: row.id, token: row.fourthToken })),
    missingFourthTokenIds: records
      .filter((row) => row.missingFourthToken)
      .map((row) => row.id),
    animationFlagCounts: {
      ani: records.filter((row) => row.animationFlag === 'ani').length,
      noani: records.filter((row) => row.animationFlag === 'noani').length,
    },
    exactCaseMatchCount: records
      .filter((row) => row.exactCaseArchiveMatch).length,
    caseInsensitiveMatchCount: records
      .filter((row) => row.caseInsensitiveArchiveMatch).length,
    caseOnlyMismatchIds: records
      .filter((row) => (
        row.caseInsensitiveArchiveMatch && !row.exactCaseArchiveMatch
      ))
      .map((row) => row.id),
  };
}

function buildBinaryAndSourceContract(binary, buffersByPath) {
  const parsed = parsePe32(binary.buffer);
  const dataSection = parsed.sections.find((section) => section.name === '.data');
  requireCondition(
    dataSection
      && dataSection.virtualAddress === 0x3ef000
      && dataSection.virtualSize === 0x0d4914
      && dataSection.rawOffset === 0x3ef000
      && dataSection.rawSize === 0x26000,
    'data-section-layout-mismatch',
    JSON.stringify(dataSection),
  );
  const codeSpans = CODE_SPAN_SPECS.map((spec) => {
    const actual = binarySlice(binary.buffer, parsed, spec.start, spec.bytes);
    const observedSha = sha256(actual);
    requireCondition(
      observedSha === spec.sha256,
      'code-span-pin-mismatch',
      `${spec.id}: expected ${spec.bytes}/${spec.sha256}, got ${actual.length}/${observedSha}`,
    );
    return {
      id: spec.id,
      role: spec.role,
      start: `0x${hex(spec.start)}`,
      endInclusive: `0x${hex(spec.start + actual.length - 1)}`,
      bytes: actual.length,
      sha256: observedSha,
      matched: true,
    };
  });
  const rawAnchors = RAW_ANCHOR_SPECS.map((spec) => {
    const length = spec.hex.length / 2;
    const actual = binarySlice(binary.buffer, parsed, spec.address, length);
    const actualHex = actual.toString('hex');
    const observedSha = sha256(actual);
    requireCondition(
      actualHex === spec.hex,
      'raw-anchor-mismatch',
      `${spec.id}: expected ${spec.hex}, got ${actualHex}`,
    );
    return {
      id: spec.id,
      role: spec.role,
      address: `0x${hex(spec.address)}`,
      bytes: actual.length,
      hex: actualHex,
      sha256: observedSha,
      matched: true,
    };
  });
  const callAnchors = CALL_ANCHOR_SPECS.map((spec) => {
    const actual = binarySlice(binary.buffer, parsed, spec.site, 5);
    const resolved = resolveDirectCall(binary.buffer, parsed, spec.site);
    requireCondition(
      actual[0] === 0xe8 && resolved === spec.target,
      'call-anchor-mismatch',
      `${spec.id}: site=${hex(spec.site)} target=${hex(resolved)} expected=${hex(spec.target)}`,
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
  const tableImmediateChecks = TABLE_IMMEDIATE_CHECKS.map((spec) => {
    const offsetBytes = binarySlice(binary.buffer, parsed, spec.site, 4);
    const capacityBytes = binarySlice(
      binary.buffer,
      parsed,
      spec.site - 7,
      5,
    );
    const observedOffset = offsetBytes.readUInt32LE(0);
    const observedCapacity = capacityBytes.readUInt32LE(1);
    requireCondition(
      capacityBytes[0] === 0x68
        && observedOffset === spec.offset
        && observedCapacity === spec.capacity,
      'table-immediate-mismatch',
      `${spec.id}: offset=${hex(observedOffset)} capacity=${observedCapacity}`,
    );
    return {
      id: spec.id,
      site: `0x${hex(spec.site)}`,
      objectRelativeOffset: `0x${hex(observedOffset)}`,
      capacityImmediate: `0x${hex(observedCapacity)}`,
      capacity: observedCapacity,
      matched: true,
    };
  });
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
  const currentWebAnchors = CURRENT_WEB_NEEDLES.map((spec) => {
    const buffer = buffersByPath.get(spec.path);
    const line = lineOfNeedle(buffer.toString('utf8'), spec.needle);
    requireCondition(
      line > 0,
      'current-web-anchor-missing',
      `${spec.id}: missing ${spec.needle}`,
    );
    return {
      id: spec.id,
      path: spec.path,
      line,
      needle: spec.needle,
      matched: true,
    };
  });
  const environmentMeshText = buffersByPath
    .get('gayax-web/src/environment-mesh.js')
    .toString('utf8');
  const exporterAbsence = EXPORTER_ABSENT_PATTERNS.map((spec) => {
    const matches = [...environmentMeshText.matchAll(
      new RegExp(spec.pattern.source, `${spec.pattern.flags}g`),
    )].map((match) => match.index ?? 0);
    requireCondition(
      matches.length === 0,
      'exporter-absent-field-now-present',
      `${spec.id}: matches=${JSON.stringify(matches)}`,
    );
    return {
      id: spec.id,
      path: 'gayax-web/src/environment-mesh.js',
      matches: matches.length,
      absent: true,
    };
  });
  const parserText = buffersByPath
    .get('gayax-web/output/rea-buildings/functions/0x578440.c')
    .toString('utf8');
  const parserBoundary = {
    sscanfFormat: '%d %s %s %s',
    formatAddress: '0x00808328',
    formatBytesHex: '256420257320257320257300',
    aniTokenAddress: '0x00808324',
    aniTokenBytesHex: '616e6900',
    aniComparisonLength: 3,
    langTokenAddress: '0x0080831c',
    langTokenBytesHex: '6c616e6700000000',
    langComparisonLength: 4,
    clearedPerIteration: 'local_200[0]',
    notClearedPerIteration: ['local_468', 'local_434'],
    explicitBlankResetSitesForFourthTokenBuffer: (
      parserText.match(/local_434\[[^\]]*\]\s*=\s*'\\0'/gu) ?? []
    ).length,
    missingFourthTokenResult: 'C-residual-stack-not-determined',
    commentTerminator: '#',
  };
  requireCondition(
    parserBoundary.explicitBlankResetSitesForFourthTokenBuffer === 0,
    'parser-boundary-drift',
    JSON.stringify(parserBoundary),
  );
  const piSpan = binarySlice(binary.buffer, parsed, 0x5bbff0, 24);
  const piHex = piSpan.toString('hex');
  const bssTargetVa = 0x8c0d24;
  const dataSectionVa = parsed.imageBase + dataSection.virtualAddress;
  const dataVirtualEnd = dataSectionVa + dataSection.virtualSize;
  const dataRawEnd = dataSectionVa + dataSection.rawSize;
  requireCondition(
    piHex === 'dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c390'
      && bssTargetVa >= dataSectionVa
      && bssTargetVa < dataVirtualEnd
      && bssTargetVa >= dataRawEnd,
    'pi-initializer-contract-mismatch',
    piHex,
  );
  const piInitializer = {
    functionId: 'FUN_005bbff0',
    bytesHex: piHex,
    instructionBytes: {
      fldDouble: 'dd05d0da6700',
      fldPi: 'd9e8',
      fpatan: 'd9f3',
      fmulFour: 'd80dc8da6700',
      fstpFloatBss: 'd91d240d8c00',
      ret: 'c3',
      alignmentNop: '90',
    },
    bssTarget: {
      va: '0x008c0d24',
      dataSectionVirtualEnd: '0x008c3914',
      dataSectionRawEnd: '0x00415000',
      fileBacked: false,
      zeroInitialized: true,
      writesFloat32: true,
    },
    decodedResultFloat32: 3.1415927410125732,
    decodedResultFloat32Hex: '40490fdb',
    valueBoundary: 'x87 value is statically decoded by E148 and cross-checked against the byte-pinned initializer; no client execution',
  };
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
      entryPointRva: `0x${hex(parsed.entryPointRva)}`,
      entryPointVa: `0x${hex(parsed.imageBase + parsed.entryPointRva)}`,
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
    tableImmediateChecks,
    decompAnchors,
    currentWebAnchors,
    exporterAbsence,
    parserBoundary,
    piInitializer,
  };
}

export function parseModernZoneCompositions(sourceText) {
  const start = sourceText.indexOf(
    'export const MODERN_ZONE_COMPOSITIONS = Object.freeze({',
  );
  requireCondition(start >= 0, 'modern-compositions-missing', 'source anchor');
  const end = sourceText.indexOf('\n});', start);
  requireCondition(end > start, 'modern-compositions-unterminated', 'source anchor');
  const block = sourceText.slice(start, end + 4);
  const compositions = {};
  for (const match of block.matchAll(
    /^\s+(\d+): Object\.freeze\(\[([\d,\s]+)\]\),?$/gmu,
  )) {
    compositions[Number(match[1])] = match[2]
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .map(Number);
  }
  return compositions;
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
    for (const field of Object.keys(observed)) {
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

function validateWorkspaceData({
  env,
  envManifest,
  grs,
  tobByZone,
  modernZoneCompositions,
}) {
  const envPin = INPUT_PINS.find((pin) => pin.id === 'environment-json');
  requireCondition(
    envManifest.output === 'imports/gayax-environment.json'
      && envManifest.outputBytes === envPin.bytes
      && envManifest.outputSha256 === envPin.sha256,
    'environment-manifest-output-mismatch',
    JSON.stringify({
      output: envManifest.output,
      bytes: envManifest.outputBytes,
      sha256: envManifest.outputSha256,
    }),
  );
  for (const [key, pinId, grsKey] of [
    ['specials', 'specials-grs', 'specials'],
    ['specialsPng', 'specials-png-grs', 'png'],
  ]) {
    const packageEntry = envManifest.packages.find((entry) => entry.key === key);
    const pin = INPUT_PINS.find((entry) => entry.id === pinId);
    requireCondition(
      packageEntry
        && packageEntry.bytes === pin.bytes
        && packageEntry.sha256 === pin.sha256
        && packageEntry.entryCount === grs.metadataByKey[grsKey].entryCount,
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
      && Object.keys(env.scatter.layoutsByZone).join(',') ===
        '199,299,399,410,499,599'
      && env.models.length === 500
      && env.assets.length === 626
      && env.textures.length === 1269,
    'environment-corpus-census-mismatch',
    JSON.stringify(env.summary),
  );
  requireCondition(
    sameJson(
      modernZoneCompositions,
      Object.fromEntries(
        Object.entries(MODERN_ZONE_COMPOSITIONS_EXPECTED)
          .map(([key, value]) => [Number(key), [...value]]),
      ),
    ),
    'modern-zone-compositions-mismatch',
    JSON.stringify(modernZoneCompositions),
  );
  for (const zoneId of [100, 120, 121, 221, 321]) {
    const zoneMetadata = env.rawLayoutsBySourceZone[String(zoneId)];
    const pin = TOB_FILE_PINS.find(
      (entry) => entry.id === `tob-z${zoneId}`,
    );
    requireCondition(
      zoneMetadata
        && zoneMetadata.sourceZoneId === zoneId
        && zoneMetadata.bytes === pin.bytes
        && zoneMetadata.sha256 === pin.sha256
        && zoneMetadata.recordCount === tobByZone[zoneId].length,
      'raw-zone-metadata-mismatch',
      `zone=${zoneId}`,
    );
  }
}

function validateTargetCatalog(env) {
  const models = new Map(
    env.models
      .filter((model) => model.type === 4)
      .map((model) => [model.modelId, model]),
  );
  const assets = new Map(env.assets.map((asset) => [asset.id, asset]));
  for (const target of TARGET_MODEL_PINS) {
    const model = models.get(target.id) ?? null;
    const asset = assets.get(target.assetId) ?? null;
    if (target.webExportPresent) {
      requireCondition(
        model
          && model.type === 4
          && model.modelId === target.id
          && model.assetId === target.assetId
          && model.entryName === target.nifName
          && model.normalizedEntryName === target.nifName.toLowerCase()
          && model.packageKey === 'specials'
          && model.texturePackageKey === 'specialsPng'
          && asset
          && asset.id === target.assetId
          && asset.displayName === target.nifName
          && asset.meshPath ===
            `imports/gayax-environment-assets/meshes/${target.assetId}.json`,
        'present-target-catalog-mismatch',
        `id=${target.id}`,
      );
    } else {
      requireCondition(
        model === null && asset === null,
        'missing-target-unexpectedly-exported',
        `id=${target.id} model=${Boolean(model)} asset=${Boolean(asset)}`,
      );
    }
  }
  return { models, assets };
}

export function loadE181InputContext(rootDirectory = REPO_ROOT) {
  const { pins, buffersByPath } = loadPinnedBufferSet(rootDirectory);
  const binary = verifyClientBinary(rootDirectory);
  const readPinnedJson = (pinId, label) => {
    const pin = INPUT_PINS.find((entry) => entry.id === pinId);
    requireCondition(pin !== undefined, 'unknown-input-pin', pinId);
    return readJsonBuffer(buffersByPath.get(pin.path), label);
  };
  const env = readPinnedJson('environment-json', 'environment-json');
  const envManifest = readPinnedJson('environment-manifest', 'environment-manifest');
  const e135Matrix = readPinnedJson(
    'e135-zone-ownership-matrix',
    'e135-zone-ownership-matrix',
  );
  const e145Contract = readPinnedJson(
    'e145-closure-contract',
    'e145-closure-contract',
  );
  const e148Contract = readPinnedJson(
    'e148-original-transform-contract',
    'e148-original-transform-contract',
  );
  const e179InstanceMatrix = readPinnedJson(
    'e179-instance-matrix',
    'e179-instance-matrix',
  );
  const e179ScatterContract = readPinnedJson(
    'e179-scatter-resource-contract',
    'e179-scatter-resource-contract',
  );
  const e179ImplementationContract = readPinnedJson(
    'e179-implementation-contract',
    'e179-implementation-contract',
  );
  const grs = loadGrsSet(buffersByPath);
  const tobByZone = Object.fromEntries(
    TOB_FILE_PINS.map((pin) => {
      const zoneId = Number(pin.id.replace(/^tob-z/u, ''));
      return [zoneId, parseTobBuffer(buffersByPath.get(pin.path))];
    }),
  );
  const specialsTextPin = INPUT_PINS.find((pin) => pin.id === 'specials-text');
  const specialsTextBuffer = buffersByPath.get(specialsTextPin.path);
  const decodedSpecialsFile = decodeArchiveEntry(
    grs.byKey.specials,
    '/specials.txt',
  );
  requireCondition(
    decodedSpecialsFile.bytes.equals(specialsTextBuffer)
      && sha256(decodedSpecialsFile.bytes) === specialsTextPin.sha256,
    'decoded-specials-text-mismatch',
    `${decodedSpecialsFile.bytes.length}/${sha256(decodedSpecialsFile.bytes)}`,
  );
  const decodedSpecialsText = parseSpecialsText(
    specialsTextBuffer.toString('utf8'),
    grs.byKey.specials.index.entries.map((entry) => entry.name),
  );
  const specialsTable = {
    ...decodedSpecialsText,
    records: Object.fromEntries(
      decodedSpecialsText.records.map((record) => [record.id, record]),
    ),
  };
  const sourcePin = INPUT_PINS.find(
    (pin) => pin.id === 'environment-layout-source',
  );
  const modernZoneCompositions = parseModernZoneCompositions(
    buffersByPath.get(sourcePin.path).toString('utf8'),
  );
  validateWorkspaceData({
    env,
    envManifest,
    grs,
    tobByZone,
    modernZoneCompositions,
  });
  const targetCatalog = validateTargetCatalog(env);
  const binaryContract = buildBinaryAndSourceContract(binary, buffersByPath);
  return {
    rootDirectory,
    pins,
    buffersByPath,
    binary,
    binaryContract,
    env,
    envManifest,
    grs,
    tobByZone,
    specialsTextBuffer,
    decodedSpecialsFile,
    decodedSpecialsText,
    specialsTable,
    modernZoneCompositions,
    e135Matrix,
    e145Contract,
    e148Contract,
    e179InstanceMatrix,
    e179ScatterContract,
    e179ImplementationContract,
    targetCatalog,
  };
}

function targetExportStatus(target) {
  return target.webExportPresent
    ? 'web-environment-export-present'
    : 'web-environment-export-missing';
}

function rowMatchesRawRecord(row, parsedRecord) {
  return row.recordIndex === parsedRecord.recordIndex
    && row.type === parsedRecord.type
    && row.id === parsedRecord.id
    && row.flags === parsedRecord.flags
    && sameRawRecord(row.raw, parsedRecord.raw);
}

function summarizeOwnership(ownershipRow) {
  return {
    classification: ownershipRow.classification,
    bucket: ownershipRow.bucket,
    active17: ownershipRow.active17,
    hostZoneId: ownershipRow.owner.hostZoneId,
    parentZoneId: ownershipRow.owner.parentZoneId,
    runtimeIdentityZoneId: ownershipRow.owner.runtimeIdentityZoneId,
    assetZoneId: ownershipRow.owner.assetZoneId,
    ownershipDecision: ownershipRow.owner.ownershipDecision,
    independentPlayable: ownershipRow.owner.independentPlayable,
    originalRuntimeResolverId:
      ownershipRow.originalRuntime.splitResolverFromFamilyParentAtOwnCenter,
    currentWebResolverId:
      ownershipRow.currentWebResolver.fromFamilyParentAtOwnCenter,
    matchesOriginalRuntime:
      ownershipRow.currentWebResolver.matchesOriginalRuntime,
    divergenceKind: ownershipRow.currentWebResolver.divergenceKind,
  };
}

export function buildExportGapMatrix({
  env,
  e135Matrix,
  tobByZone,
  specialsTable,
  modernZoneCompositions,
}) {
  const targetById = new Map(TARGET_MODEL_PINS.map((target) => [target.id, target]));
  const e135ByZone = new Map(
    e135Matrix.rows.map((row) => [row.numericId, row]),
  );
  const z100Ownership = e135ByZone.get(100);
  requireCondition(
    z100Ownership
      && z100Ownership.classification === 'legacy-split'
      && z100Ownership.bucket === 'legacySplit'
      && z100Ownership.active17 === false
      && z100Ownership.owner.hostZoneId === '199'
      && z100Ownership.owner.ownershipDecision ===
        'readonly-source-region-owned-by-modern-parent'
      && z100Ownership.originalRuntime.splitResolverFromFamilyParentAtOwnCenter
        === 100,
    'e135-z100-ownership-mismatch',
    JSON.stringify(z100Ownership?.owner),
  );
  const modernZone199 = env.scatter.layoutsByZone['199'];
  const unresolvedModern = modernZone199.unresolvedRecords;
  requireCondition(
    unresolvedModern.length === 8
      && unresolvedModern.every((row, index) => (
        row.recordIndex === 7 + index
        && row.id === 107 - index
        && row.type === 4
        && row.flags === 0
        && row.raw.transformA === 0
        && row.raw.transformB === 1
        && row.raw.elevation === 0
        && row.inModernBounds === true
        && Number.isFinite(row.coordinate.modernLocalX)
        && Number.isFinite(row.coordinate.modernLocalY)
      )),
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
  const mappedZ100Type4 = modernZone199.records
    .filter((row) => row.sourceZoneId === 100 && row.type === 4)
    .map((row) => ({
      recordIndex: row.recordIndex,
      id: row.id,
      assetId: row.assetId,
    }));
  requireCondition(
    sameJson(mappedZ100Type4, [
      { recordIndex: 3, id: 50, assetId: 'special-ge-flag' },
      { recordIndex: 5, id: 50, assetId: 'special-ge-flag' },
      { recordIndex: 6, id: 15, assetId: 'special-ge-mountain01' },
      { recordIndex: 19, id: 99, assetId: 'special-fes-castle' },
    ]),
    'modern-mapped-controls-mismatch',
    JSON.stringify(mappedZ100Type4),
  );
  const rows = [];
  const appendRow = (row) => rows.push({ rowIndex: rows.length, ...row });

  for (const record of unresolvedModern) {
    const parsed = tobByZone[100][record.recordIndex];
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
        scale: resolveTobTransformScale(parsed.raw.transformB),
        footprintRadiusClient: Math.abs(parsed.raw.boundExtent),
        sourceBoundExtentClient: parsed.raw.boundExtent,
        boundExtentStatus: parsed.raw.boundExtent < 0
          ? 'negative-unresolved-absolute-radius-for-culling'
          : 'positive-radius',
      },
      layoutTraversal: {
        enteredBuildScatterLayout: true,
        resolvedModelReference: false,
        disposition: 'modern-unresolved-empty-specials-slot',
        reason: 'specials slot is zero-initialized; no model enters referencedModels',
      },
      webAssetId: null,
      webExportStatus: 'not-applicable-empty-table-slot',
      targetModelId: null,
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
      ownership: summarizeOwnership(z100Ownership),
      sourceBoundsOutlier: false,
    });
  }

  for (const zoneId of [120, 121, 221, 321]) {
    const expected = ZONE_EXPECTATIONS[zoneId];
    const ownershipRow = e135ByZone.get(zoneId);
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
        && ownershipRow.originalRuntime
          .splitResolverFromFamilyParentAtOwnCenter === expected.originalResolver
        && ownershipRow.currentWebResolver
          .fromFamilyParentAtOwnCenter === expected.currentWebResolver
        && ownershipRow.currentWebResolver.matchesOriginalRuntime === false
        && ownershipRow.currentWebResolver.divergenceKind ===
          'active-only-selects-active-candidate',
      'e135-ownership-contract-mismatch',
      `zone=${zoneId}`,
    );
    const parsedRecords = tobByZone[zoneId].filter((record) => record.type === 4);
    const envRecords = env.rawLayoutsBySourceZone[String(zoneId)].records
      .filter((record) => record.type === 4);
    requireCondition(
      parsedRecords.length === envRecords.length
        && parsedRecords.every((record) =>
          rowMatchesRawRecord(
            envRecords.find(
              (row) => row.recordIndex === record.recordIndex,
            ) ?? {},
            record,
          )),
      'active-interior-raw-mismatch',
      `zone=${zoneId}`,
    );
    for (const parsed of parsedRecords) {
      const envRecord = envRecords.find(
        (row) => row.recordIndex === parsed.recordIndex,
      );
      const target = targetById.get(parsed.id);
      requireCondition(
        target !== undefined,
        'unexpected-active-interior-target-id',
        `zone=${zoneId} id=${parsed.id}`,
      );
      const specialRow = specialsTable.records[parsed.id];
      requireCondition(
        specialRow
          && specialRow.archiveEntryName === `/${target.nifName}`
          && specialRow.exactCaseArchiveMatch === true
          && specialRow.animationFlag === target.animationFlag
          && specialRow.fourthToken === null,
        'active-target-specials-row-mismatch',
        `id=${parsed.id}`,
      );
      const outlier = zoneId === 321 && parsed.recordIndex === 0 && parsed.id === 69;
      appendRow({
        matrixId: `source:z${zoneId}:${parsed.recordIndex}`,
        group: 'non-modern-source',
        modernScatterMember: false,
        modernZoneId: null,
        hostZoneId: expected.hostZoneId,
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
          scale: resolveTobTransformScale(parsed.raw.transformB),
          footprintRadiusClient: Math.abs(parsed.raw.boundExtent),
          sourceBoundExtentClient: parsed.raw.boundExtent,
          boundExtentStatus: parsed.raw.boundExtent < 0
            ? 'negative-unresolved-absolute-radius-for-culling'
            : 'positive-radius',
        },
        layoutTraversal: {
          enteredBuildScatterLayout: false,
          resolvedModelReference: false,
          disposition: 'outside-modern-composition-iteration',
          reason:
            `sourceZone ${zoneId} is absent from MODERN_ZONE_COMPOSITIONS; row never reaches trackReferencedModel`,
        },
        webAssetId: target.webExportPresent ? target.assetId : null,
        webExportStatus: targetExportStatus(target),
        targetModelId: target.id,
        modelReference: {
          status: target.webExportPresent
            ? 'resolved-in-environment-catalog'
            : 'original-nif-present-web-export-unreferenced',
          environmentType4ModelEntryPresent: target.webExportPresent,
          specialsTablePresent: true,
          specialsTableSlotStatus: 'loaded-data-row',
          tableIndex: parsed.id,
          withinTableCapacity150: true,
          withinLoadedFileRows0to99: true,
          archiveEntryName: `/${target.nifName}`,
        },
        specials: {
          present: true,
          reason: 'specials-data-row',
          archiveName: specialRow.name,
          animationFlag: specialRow.animationFlag,
          fourthTokenStatus:
            'missing-fourth-token-residual-stack-undetermined',
          languageFlag: null,
          languageFlagStatus: specialRow.languageFlagStatus,
        },
        ownership: summarizeOwnership(ownershipRow),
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
        && sameJson(byId, expected.byId)
        && sameJson(flags, expected.flags),
      'zone-target-census-mismatch',
      `zone=${zoneId} byId=${JSON.stringify(byId)} flags=${JSON.stringify(flags)}`,
    );
    return {
      sourceZoneId: zoneId,
      hostZoneId: expected.hostZoneId,
      originalRuntimeResolverId: expected.originalResolver,
      currentWebResolverId: expected.currentWebResolver,
      classification: 'active-interior',
      independentPlayable: true,
      inModernZoneComposition: false,
      recordCount: zoneRows.length,
      byId,
      flags,
      modernLocalPolicy: 'not-computed-outside-modern-scatter',
    };
  });
  const targetCensus = TARGET_MODEL_PINS.map((target) => {
    const targetRows = nonModernRows.filter((row) => row.id === target.id);
    requireCondition(
      targetRows.length === target.recordCount
        && targetRows.every((row) =>
          row.webExportStatus === targetExportStatus(target)),
      'target-row-census-mismatch',
      `id=${target.id} rows=${targetRows.length}`,
    );
    return {
      id: target.id,
      nifName: target.nifName,
      assetId: target.assetId,
      webExportPresent: target.webExportPresent,
      webExportStatus: targetExportStatus(target),
      recordCount: targetRows.length,
      recordsByZone: countBy(targetRows, (row) => row.sourceZoneId),
      animationFlag: target.animationFlag,
      archiveEntryName: `/${target.nifName}`,
      originalResourceStatus: 'original-specials-archive-present',
      absenceRootCause: target.webExportPresent
        ? null
        : 'source-zone-outside-MODERN_ZONE_COMPOSITIONS-never-tracked-for-export',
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
    sameJson(modernScatterTotals, {
      rawRecordCount: 6136,
      mappedRecordCount: 6126,
      unresolvedRecordCount: 8,
      outOfBoundsRecordCount: 2,
      rawType4Count: 1083,
      mappedType4Count: 1075,
      unresolvedType4Count: 8,
      outOfBoundsType4Count: 0,
    }),
    'modern-scatter-totals-mismatch',
    JSON.stringify(modernScatterTotals),
  );
  const outlier = rows.find((row) => row.sourceBoundsOutlier);
  requireCondition(
    outlier
      && outlier.sourceZoneId === 321
      && outlier.recordIndex === 0
      && outlier.id === 69
      && outlier.raw.clientWorldX === -5066319872
      && outlier.raw.clientWorldY === 4480509952
      && outlier.raw.elevation === -2032.0999755859375
      && outlier.raw.boundExtent === 1145.676513671875
      && outlier.inSourceBounds === false
      && outlier.modernLocal === null,
    'source-bounds-outlier-mismatch',
    JSON.stringify(outlier?.raw),
  );
  const exportGapSummary = {
    targetModels: 15,
    presentExportModels: 9,
    missingExportModels: 6,
    presentExportRows: 50,
    missingExportRows: 14,
    modernUnresolvedRows: 8,
    activeInteriorRows: 64,
    presentModelIds: TARGET_MODEL_PINS
      .filter((target) => target.webExportPresent)
      .map((target) => target.id),
    missingModelIds: TARGET_MODEL_PINS
      .filter((target) => !target.webExportPresent)
      .map((target) => target.id),
    missingAssetIds: TARGET_MODEL_PINS
      .filter((target) => !target.webExportPresent)
      .map((target) => target.assetId),
  };
  requireCondition(
    sameJson(exportGapSummary.missingModelIds, [21, 69, 70, 72, 73, 74])
      && exportGapSummary.presentExportRows === 50
      && exportGapSummary.missingExportRows === 14,
    'export-gap-summary-mismatch',
    JSON.stringify(exportGapSummary),
  );
  const activeInteriorAbsent = [120, 121, 221, 321].filter(
    (zoneId) => !Object.values(modernZoneCompositions).flat().includes(zoneId),
  );
  requireCondition(
    sameJson(activeInteriorAbsent, [120, 121, 221, 321])
      && Object.values(modernZoneCompositions).flat()
        .filter((zoneId) => [120, 121, 221, 321].includes(zoneId)).length === 0,
    'active-interior-composition-boundary',
    JSON.stringify(activeInteriorAbsent),
  );
  return {
    ...artifactBase(
      'export-gap-matrix.json',
      'export-gap-matrix',
      'Recompute all 72 E179 target/control rows from raw TOB bytes and separate the 8 modern empty-slot rows from the 64 active-interior rows that never enter the modern scatter export traversal.',
    ),
    rootCause: {
      classification:
        'static-export-omission-not-decode-or-shape-culling-failure',
      chain: [
        {
          step: 1,
          fact: '64 target type4 rows are stored in active-interior z120/z121/z221/z321.',
          evidence: 'raw TOB pins and zoneCensus',
        },
        {
          step: 2,
          fact:
            'MODERN_ZONE_COMPOSITIONS contains 199/299/399/410/499/599 and excludes 120/121/221/321.',
          evidence: 'environment-layout.js MODERN_ZONE_COMPOSITIONS + currentWebAnchors',
        },
        {
          step: 3,
          fact:
            'buildScatterLayout iterates only MODERN_ZONE_COMPOSITIONS; rows outside it never call trackReferencedModel.',
          evidence: 'environment-layout.js buildScatterLayout source range',
        },
        {
          step: 4,
          fact:
            'importEnvironment exports only layout.models plus vegetationLayout.models.',
          evidence: 'import-gayax-environment.js modelEntries loop',
        },
        {
          step: 5,
          fact:
            'The six absent type4 models decode and build in memory, so the gap is not NIF decode or exporter failure.',
          evidence: 'nif-visibility-material-contract.json missingModelInMemoryBuilds',
        },
      ],
      modernEmptySlotRowsAreSeparateCause:
        'z100 ids 100..107 are inside the 150-slot table capacity but the table has only 100 file rows; they remain unresolved and are not part of the six-model export omission.',
      noModernLocalCoordinatesInventedForActiveRows: true,
    },
    modernCompositionContract: {
      requiredObject: MODERN_ZONE_COMPOSITIONS_EXPECTED,
      recomputedObject: modernZoneCompositions,
      activeInteriorZones: [120, 121, 221, 321],
      activeInteriorZonesAbsent: activeInteriorAbsent,
      observedCurrentWebZoneKeys: Object.keys(env.scatter.layoutsByZone).map(Number),
      policy:
        'preserve E135 active-interior ownership; do not fold these rows into modern-local scatter or invent modern coordinates',
    },
    coordinateAndPlacementPolicy: {
      modernUnresolvedRowsKeepModernLocal: true,
      nonModernRowsHaveModernLocal: false,
      nonModernRowsFoldIntoModernScatter: false,
      rawFloatsPreservedVerbatim: true,
      outlierClippedOrRelocated: false,
      generatedLandingPoints: 0,
      clientUnitsPerWorldUnit: 20,
      divisorTwentyBoundary:
        'current Web offline mapping only; original loader transform and active-interior runtime composition remain unproven',
    },
    summary: {
      totalRows: rows.length,
      modernUnresolvedRows: 8,
      nonModernType4Rows: 64,
      modernScatterMemberRows: 8,
      nonModernRows: 64,
      nonModernModernLocalNullRows:
        nonModernRows.filter((row) => row.modernLocal === null).length,
      targetModelCount: targetCensus.length,
      webExportPresentModels: targetCensus
        .filter((row) => row.webExportPresent).length,
      webExportMissingModels: targetCensus
        .filter((row) => !row.webExportPresent).length,
      webExportPresentRows: nonModernRows
        .filter((row) => row.webExportStatus ===
          'web-environment-export-present').length,
      webExportMissingRows: nonModernRows
        .filter((row) => row.webExportStatus ===
          'web-environment-export-missing').length,
      negativeBoundExtentModernRows:
        unresolvedModern.filter((row) => row.raw.boundExtent < 0).length,
      negativeBoundExtentNonModernRows: nonModernRows
        .filter((row) => row.raw.boundExtent < 0).length,
      sourceBoundsOutlierRows: rows
        .filter((row) => row.sourceBoundsOutlier).length,
      flagsDistribution: countBy(rows, (row) => row.flags),
    },
    exportGapSummary,
    modernScatterContext: {
      selectedModernZoneId: 199,
      modernZoneIds: Object.keys(env.scatter.layoutsByZone).map(Number),
      totals: modernScatterTotals,
      unresolvedRecordIndices: unresolvedModern.map((row) => row.recordIndex),
      unresolvedIds: unresolvedModern.map((row) => row.id),
      unresolvedBoundExtents: unresolvedModern.map((row) => row.raw.boundExtent),
      mappedZ100Type4Controls: mappedZ100Type4,
      outOfBoundsRecords: modernZone199.outOfBoundsRecords,
    },
    z100Ownership: summarizeOwnership(z100Ownership),
    zoneCensus,
    targetCensus,
    rows,
  };
}

function normalizedAlpha(shape) {
  if (!shape.alpha) return null;
  return {
    flags: shape.alpha.flags,
    threshold: shape.alpha.threshold,
    thresholdNormalized: shape.alpha.threshold / 255,
    ...shape.alpha.decoded,
  };
}

function normalizedZBuffer(shape) {
  if (!shape.zBuffer) return null;
  return {
    flags: shape.zBuffer.flags,
    function: shape.zBuffer.function,
    ...shape.zBuffer.decoded,
  };
}

function normalizedVertexColor(shape) {
  if (!shape.vertexColor) return null;
  return {
    flags: shape.vertexColor.flags,
    vertexMode: shape.vertexColor.vertexMode,
    lightingMode: shape.vertexColor.lightingMode,
  };
}

function normalizedStencil(shape) {
  if (!shape.stencil) return null;
  return {
    flags: shape.stencil.flags,
    enabled: shape.stencil.enabled,
    testFunction: shape.stencil.testFunction,
    drawMode: shape.stencil.drawMode,
    doubleSided: shape.stencil.doubleSided,
  };
}

function summarizeNifBlock(nifBuffer, block) {
  const raw = nifBuffer.subarray(block.offset, block.endOffset);
  const common = {
    blockIndex: block.index,
    type: block.type,
    offset: block.offset,
    endOffset: block.endOffset,
    byteLength: raw.length,
    sha256: sha256(raw),
    parsed: Boolean(block.parsed),
  };
  if (block.type === 'NiUVController') {
    return {
      ...common,
      nextControllerRef: block.nextControllerRef,
      flags: block.flags,
      frequency: block.frequency,
      phase: block.phase,
      startTime: block.startTime,
      endTime: block.endTime,
      targetRef: block.targetRef,
      uvFlags: block.uvFlags,
      dataRef: block.dataRef,
    };
  }
  return {
    ...common,
    rawOnly: true,
    decodedByCurrentParser: false,
  };
}

function summarizeUvDataBlock(nifBuffer, block) {
  const raw = nifBuffer.subarray(block.offset, block.endOffset);
  return {
    blockIndex: block.index,
    type: block.type,
    byteLength: raw.length,
    sha256: sha256(raw),
    parsed: Boolean(block.parsed),
    keyGroupCount: block.keyGroupCount,
    nonEmptyKeyGroupCount: block.nonEmptyKeyGroupCount,
    totalKeyCount: block.totalKeyCount,
    nonEmptyKeyGroups: block.keyGroups
      .filter((group) => group.numKeys > 0)
      .map((group) => ({
        index: group.index,
        numKeys: group.numKeys,
        interpolation: group.interpolation,
        interpolationKind: group.interpolationKind,
        values: group.values,
      })),
  };
}

function summarizeTextureSlots(shape) {
  return shape.textureInfo.slots.map((slot) => ({
    slot: slot.slot,
    uvSet: slot.uvSet,
    clampMode: slot.clampMode,
    filterMode: slot.filterMode,
    texture: slot.file?.normalizedFileName ?? null,
    pngFileName: slot.file?.pngFileName ?? null,
    embeddedPixelDataRef: slot.file?.embeddedPixelDataRef ?? null,
  }));
}

function summarizeMaterial(shape) {
  if (!shape.material) return null;
  return {
    flags: shape.material.flags,
    ambient: shape.material.ambient,
    diffuse: shape.material.diffuse,
    specular: shape.material.specular,
    emissive: shape.material.emissive,
    glossiness: shape.material.glossiness,
    alpha: shape.material.alpha,
  };
}

function summarizeShapeControllers(nifBuffer, nif, shape) {
  const summaries = [];
  const seen = new Set();
  const append = (owner, ref, ancestor = null) => {
    if (!Number.isInteger(ref) || ref === NIF_NULL_REF) return;
    const key = `${owner}:${ref}`;
    if (seen.has(key)) return;
    seen.add(key);
    const block = nif.blocks[ref];
    requireCondition(
      block !== undefined,
      'controller-ref-unmapped',
      `${owner}:${ref}`,
    );
    const entry = {
      owner,
      ref,
      ...summarizeNifBlock(nifBuffer, block),
    };
    if (ancestor) {
      entry.ancestor = {
        blockIndex: ancestor.blockIndex,
        name: ancestor.name,
        type: ancestor.type,
        flags: ancestor.flags,
      };
    }
    if (
      block.type === 'NiUVController'
      && Number.isInteger(block.dataRef)
      && block.dataRef !== NIF_NULL_REF
    ) {
      const dataBlock = nif.blocks[block.dataRef];
      entry.dataBlock = dataBlock
        ? summarizeUvDataBlock(nifBuffer, dataBlock)
        : null;
    }
    summaries.push(entry);
  };
  append('shape', shape.controllerRef);
  for (const ancestor of shape.ancestorNodes) {
    append('ancestor', ancestor.controllerRef, ancestor);
  }
  append('material', shape.material?.controllerRef);
  append('texturing', shape.texturing?.controllerRef);
  return summaries;
}

export function analyzeTargetNifs({
  grs,
  buffersByPath,
  env,
  targetCensus,
}) {
  const pinByPath = new Map(INPUT_PINS.map((pin) => [pin.path, pin]));
  const specialsEntries = [];
  for (const entry of grs.byKey.specials.index.entries) {
    if (!entry.name.toLowerCase().endsWith('.nif')) continue;
    const decoded = decodeGrsResource(
      grs.byKey.specials.buffer,
      grs.byKey.specials.index,
      entry,
    );
    requireCondition(
      decoded.subarray(0, 39).toString('latin1')
        === 'NetImmerse File Format, Version 4.2.1.0',
      'special-nif-header-invalid',
      entry.name,
    );
    specialsEntries.push({
      name: entry.name,
      bytes: decoded.length,
      sha256: sha256(decoded),
    });
  }
  requireCondition(
    specialsEntries.length === 190
      && grs.byKey.specials.index.entries.length === 191,
    'specials-nif-census-mismatch',
    `nifs=${specialsEntries.length}`,
  );

  const targetAnalyses = [];
  for (const target of TARGET_MODEL_PINS) {
    const archiveEntry = `/${target.nifName}`;
    const decoded = decodeArchiveEntry(grs.byKey.specials, archiveEntry);
    requireCondition(
      decoded.bytes.length === target.bytes
        && sha256(decoded.bytes) === target.sha256,
      'target-nif-pin-mismatch',
      `id=${target.id}`,
    );
    const nif = parseNif(decoded.bytes, {
      extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
    });
    const lods = collectSceneLods(nif);
    requireCondition(
      lods.length === 1,
      'target-lod-census-mismatch',
      `id=${target.id} lods=${lods.length}`,
    );
    const shapes = lods.flatMap((lod) => lod.shapes);
    const shapeDetails = shapes.map((shape) => {
      const visibilityResult = classifyEnvironmentShapeVisibility(shape);
      const collision = describeEnvironmentShapeCollision(shape);
      const textureSlots = summarizeTextureSlots(shape);
      return {
        targetId: target.id,
        nifName: target.nifName,
        shapeBlockIndex: shape.blockIndex,
        shapeName: shape.name,
        nodePath: shape.nodePath,
        flags: shape.flags,
        visibilityResult,
        visibility: visibilityResult ?? 'visible',
        appCulled: collision.m_bAppCulled,
        rawPropagate: collision.m_ePropagate,
        effectivePropagate: collision.effectivePropagate,
        nocollisionMarker: collision.nocollisionMarker,
        collision: {
          appCulled: collision.m_bAppCulled,
          rawPropagate: collision.m_ePropagate,
          effectivePropagate: collision.effectivePropagate,
          nocollisionMarker: collision.nocollisionMarker,
          ancestorNocollision: collision.ancestorNocollision,
          ancestorPropagateSkip: collision.ancestorPropagateSkip,
          propagate4Skip: collision.propagate4Skip,
          collisionEligible: collision.collisionEligible,
          skipReason: collision.skipReason,
        },
        sourceGeometry: {
          vertices: shape.geometry.vertexCount,
          triangles: shape.geometry.triangleCount,
          uvSetCount: shape.geometry.uvSetCount,
          hasVertexColors: shape.geometry.hasVertexColors,
        },
        textureSlots,
        texturing: shape.texturing
          ? {
            flags: shape.texturing.flags,
            applyMode: shape.texturing.applyMode,
            textureCountField: shape.texturing.textureCount,
          }
          : null,
        material: summarizeMaterial(shape),
        alpha: normalizedAlpha(shape),
        zBuffer: normalizedZBuffer(shape),
        vertexColor: normalizedVertexColor(shape),
        stencil: normalizedStencil(shape),
        controllers: summarizeShapeControllers(decoded.bytes, nif, shape),
      };
    });
    const ddsMatches = [...new Set(
      (decoded.bytes.toString('latin1').match(/[A-Za-z0-9_-]+\.dds/giu) ?? [])
        .map((value) => value.toLowerCase()),
    )].sort();
    const slotDdsRefs = [...new Set(
      shapeDetails.flatMap((shape) =>
        shape.textureSlots
          .map((slot) => slot.texture?.toLowerCase())
          .filter((value) => typeof value === 'string' && value.endsWith('.dds'))),
    )].sort();
    requireCondition(
      sameJson(ddsMatches, slotDdsRefs),
      'target-dds-reference-mismatch',
      `id=${target.id} text=${JSON.stringify(ddsMatches)} slots=${JSON.stringify(slotDdsRefs)}`,
    );
    for (const ref of ddsMatches) {
      requireCondition(
        grs.byKey.dds.byLower.has(`/${ref}`)
          && grs.byKey.png.byLower.has(`/${ref.replace(/\.dds$/u, '.png')}`),
        'target-texture-archive-missing',
        `id=${target.id} ref=${ref}`,
      );
    }
    const visibleShapes = shapeDetails.filter(
      (shape) => shape.visibilityResult === null,
    );
    const culledShapes = shapeDetails.filter(
      (shape) => shape.visibilityResult !== null,
    );
    const censusRow = targetCensus.find((row) => row.id === target.id);
    requireCondition(
      censusRow
        && censusRow.recordCount === target.recordCount,
      'target-census-mismatch',
      `id=${target.id}`,
    );
    targetAnalyses.push({
      target,
      nifBuffer: decoded.bytes,
      nif,
      lods,
      shapes,
      shapeDetails,
      visibleShapes,
      culledShapes,
      ddsMatches,
    });
  }
  return {
    specialsEntries,
    targetAnalyses,
    pinByPath,
  };
}

function collectObjectKeys(value, keys = new Set(), seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return keys;
  seen.add(value);
  for (const [key, child] of Object.entries(value)) {
    keys.add(key);
    collectObjectKeys(child, keys, seen);
  }
  return keys;
}

function resolveExporterBaseTexture(shape) {
  const base = shape.textureInfo?.base ?? null;
  if (base?.file?.pngFileName) {
    return { slot: 'base', file: base.file, uvSet: base.uvSet };
  }
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) {
      return { slot: slot.slot, file: slot.file, uvSet: slot.uvSet };
    }
  }
  return null;
}

const FORBIDDEN_EXPORT_KEYS = Object.freeze([
  'applyMode',
  'zBuffer',
  'vertexColor',
  'controllerRef',
  'testFunction',
  'noSorter',
  'dark',
]);

const EXPECTED_ALPHA_EXPORT_KEYS = Object.freeze([
  'blend',
  'destinationBlend',
  'flags',
  'sourceBlend',
  'test',
  'threshold',
  'thresholdNormalized',
]);

function expectedPrimitiveAlpha(shape) {
  const alpha = normalizedAlpha(shape);
  return {
    flags: alpha?.flags ?? 0,
    threshold: alpha?.threshold ?? 0,
    thresholdNormalized: (alpha?.threshold ?? 0) / 255,
    test: Boolean(alpha?.test),
    blend: Boolean(alpha?.blend),
    sourceBlend: alpha?.sourceBlend ?? 0,
    destinationBlend: alpha?.destinationBlend ?? 0,
  };
}

function auditBuiltPackage({ mesh, analysis }) {
  const visiblePairs = analysis.shapeDetails
    .map((detail, index) => ({
      detail,
      shape: analysis.shapes[index],
    }))
    .filter(({ detail }) => detail.visibilityResult === null);
  requireCondition(
    mesh.lods.length === 1
      && mesh.lods[0].primitives.length === visiblePairs.length
      && mesh.sourceShapes.length === visiblePairs.length
      && mesh.textures.length === mesh.summary.textureCount,
    'mesh-package-shape-count-mismatch',
    `${analysis.target.assetId}: visible=${visiblePairs.length} primitives=${mesh.lods[0].primitives.length} sourceShapes=${mesh.sourceShapes.length}`,
  );
  const keys = collectObjectKeys(mesh);
  const forbiddenPresent = FORBIDDEN_EXPORT_KEYS.filter((key) => keys.has(key));
  requireCondition(
    forbiddenPresent.length === 0,
    'exporter-unexpected-material-field',
    `${analysis.target.assetId}: ${JSON.stringify(forbiddenPresent)}`,
  );
  const primitiveAudits = visiblePairs.map(({ detail, shape }, index) => {
    const primitive = mesh.lods[0].primitives[index];
    const material = mesh.materials.find(
      (entry) => entry.id === primitive.materialId,
    );
    const selected = resolveExporterBaseTexture(shape);
    const expectedAlpha = expectedPrimitiveAlpha(shape);
    const expectedUvSet = shape.textureInfo?.base?.uvSet ?? 0;
    const actualTextureFile =
      primitive.texture?.fileName
      ?? mesh.textures.find((texture) => texture.id === primitive.textureId)
        ?.fileName
      ?? null;
    requireCondition(
      primitive
        && primitive.shapeBlockIndex === detail.shapeBlockIndex
        && primitive.name === shape.name
        && primitive.sourceVertexCount === shape.geometry.vertexCount
        && primitive.sourceTriangleCount === shape.geometry.triangleCount
        && primitive.uvSet === expectedUvSet
        && material
        && material.uvSet === expectedUvSet
        && primitive.doubleSided === true
        && actualTextureFile === selected?.file?.pngFileName
        && sameJson(primitive.alpha, expectedAlpha)
        && sameJson(
          Object.keys(primitive.alpha).sort(),
          [...EXPECTED_ALPHA_EXPORT_KEYS],
        ),
      'primitive-material-contract-mismatch',
      `${analysis.target.assetId}:${detail.shapeBlockIndex}`,
    );
    return {
      index,
      name: primitive.name,
      shapeBlockIndex: detail.shapeBlockIndex,
      sourceVertices: shape.geometry.vertexCount,
      sourceTriangles: shape.geometry.triangleCount,
      outputVertices: primitive.vertexCount,
      outputTriangles: primitive.triangleCount,
      selectedSlot: selected?.slot ?? null,
      selectedTexture: actualTextureFile,
      rawTextureSlots: detail.textureSlots.length,
      uvSet: primitive.uvSet,
      doubleSided: primitive.doubleSided,
      alpha: primitive.alpha,
    };
  });
  const rawSourceTotals = analysis.shapeDetails.reduce(
    (total, detail) => ({
      vertices: total.vertices + detail.sourceGeometry.vertices,
      triangles: total.triangles + detail.sourceGeometry.triangles,
    }),
    { vertices: 0, triangles: 0 },
  );
  const rawVisibleTotals = visiblePairs.reduce(
    (total, { shape }) => ({
      vertices: total.vertices + shape.geometry.vertexCount,
      triangles: total.triangles + shape.geometry.triangleCount,
    }),
    { vertices: 0, triangles: 0 },
  );
  const baseUvCases = visiblePairs
    .filter(({ shape }) => (shape.textureInfo?.base?.uvSet ?? 0) !== 0)
    .map(({ detail, shape }) => ({
      shapeBlockIndex: detail.shapeBlockIndex,
      slot: 'base',
      uvSet: shape.textureInfo.base.uvSet,
      texture: shape.textureInfo.base.file.normalizedFileName,
      exporterHonoredBaseUvSet: true,
    }));
  const darkSlotCases = visiblePairs
    .filter(({ shape }) => (
      shape.textureInfo?.slots.some((slot) => slot.slot === 'dark'
        && slot.file?.normalizedFileName)
    ))
    .map(({ detail, shape }) => {
      const dark = shape.textureInfo.slots.find(
        (slot) => slot.slot === 'dark',
      );
      const selected = primitiveAudits.find(
        (row) => row.shapeBlockIndex === detail.shapeBlockIndex,
      );
      return {
        shapeBlockIndex: detail.shapeBlockIndex,
        visibility: detail.visibility,
        baseTexture: shape.textureInfo.base.file.normalizedFileName,
        darkTexture: dark.file.normalizedFileName,
        darkUvSet: dark.uvSet,
        selectedTextureByExporter: selected?.selectedTexture ?? null,
        darkSerialized: false,
      };
    });
  requireCondition(
    primitiveAudits.every((row) => row.selectedSlot === 'base')
      && baseUvCases.every((row) => row.uvSet !== 0)
      && darkSlotCases.every((row) => row.darkSerialized === false),
    'exporter-slot-selection-mismatch',
    analysis.target.assetId,
  );
  return {
    sourceBlocks: mesh.source.blockCount,
    sourceShapes: mesh.summary.sourceShapes,
    outputShapes: mesh.summary.outputShapes,
    skippedVisibilityShapes: mesh.summary.skippedVisibilityShapes,
    skippedUntexturedShapes: mesh.summary.skippedUntexturedShapes,
    vertexCount: mesh.summary.vertexCount,
    triangleCount: mesh.summary.triangleCount,
    rawSourceGeometryTotals: rawSourceTotals,
    rawVisibleGeometryTotals: rawVisibleTotals,
    textureCount: mesh.textures.length,
    textures: mesh.textures.map((texture) => texture.fileName),
    materialCount: mesh.materials.length,
    materials: mesh.materials.map((material) => ({
      name: material.name,
      textureId: material.textureId,
      diffuse: material.diffuse,
      ambient: material.ambient,
      specular: material.specular,
      emissive: material.emissive,
      glossiness: material.glossiness,
      opacity: material.opacity,
      uvSet: material.uvSet,
      sourceTexture: material.sourceTexture,
    })),
    primitives: primitiveAudits,
    materialSerializationAudit: {
      selectedSlotPolicy: 'base-slot-if-present-else-first-png-slot',
      baseSlotUvSetHonored: true,
      baseUvSetNonZeroCases: baseUvCases,
      darkSlotIgnoredCases: darkSlotCases,
      applyModeSerialized: false,
      zBufferStateSerialized: false,
      vertexColorPropertySerialized: false,
      controllerAnimationSerialized: false,
      doubleSidedHardcodedTrue: primitiveAudits.every(
        (row) => row.doubleSided === true,
      ),
      alphaSubsetKeys: [...EXPECTED_ALPHA_EXPORT_KEYS],
      alphaDroppedKeys: ['testFunction', 'noSorter'],
      alphaSubsetMatchedAllVisibleShapes: true,
      forbiddenSerializedKeysFound: forbiddenPresent,
    },
  };
}

function expectedZoneListForTarget(targetId) {
  return Object.entries(ZONE_EXPECTATIONS)
    .filter(([, expectation]) => (expectation.byId[targetId] ?? 0) > 0)
    .map(([zoneId, expectation]) => ({
      zoneId: Number(zoneId),
      count: expectation.byId[targetId],
    }));
}

function validateTargetRecordJoin(analysis, targetCensus) {
  const censusRow = targetCensus.find(
    (row) => row.id === analysis.target.id,
  );
  const expected = expectedZoneListForTarget(analysis.target.id);
  const expectedRecordCount = expected.reduce(
    (total, row) => total + row.count,
    0,
  );
  requireCondition(
    censusRow
      && censusRow.recordCount === expectedRecordCount
      && expectedRecordCount === analysis.target.recordCount
      && expected.every((row) => censusRow.recordsByZone[row.zoneId] === row.count),
    'target-zone-record-join-mismatch',
    `id=${analysis.target.id}`,
  );
}

export function auditExportsAndBuildMissingModels({
  env,
  grs,
  targetAnalyses,
  targetCensus,
}) {
  const assetsById = new Map(env.assets.map((asset) => [asset.id, asset]));
  const meshPinsById = new Map(
    ASSET_EXPORT_PINS
      .filter((pin) => pin.id.startsWith('mesh-'))
      .map((pin) => [pin.id.replace(/^mesh-/u, ''), pin]),
  );
  const targetExports = [];
  const missingBuilds = [];
  for (const analysis of targetAnalyses) {
    validateTargetRecordJoin(analysis, targetCensus);
    const target = analysis.target;
    const visibleCount = analysis.visibleShapes.length;
    const culledCount = analysis.culledShapes.length;
    if (target.webExportPresent) {
      const asset = assetsById.get(target.assetId);
      const meshPin = meshPinsById.get(target.assetId);
      const meshBuffer = fs.readFileSync(path.join(REPO_ROOT, meshPin.path));
      const mesh = readJsonBuffer(meshBuffer, meshPin.path);
      requireCondition(
        mesh.id === target.assetId
          && mesh.assetId === target.assetId
          && mesh.displayName === target.nifName
          && mesh.source.entryName === `/${target.nifName}`
          && mesh.source.entryBytes === target.bytes
          && mesh.source.entrySha256 === target.sha256
          && mesh.source.packageBytes === grs.metadataByKey.specials.bytes
          && mesh.source.packageSha256 === grs.metadataByKey.specials.sha256
          && asset
          && asset.meshPath === meshPin.path.replace(/^gayax-web\//u, '')
          && asset.meshBytes === meshBuffer.length
          && asset.meshSha256 === sha256(meshBuffer)
          && sameJson(asset.summary, mesh.summary),
        'present-export-source-contract-mismatch',
        `id=${target.id}`,
      );
      const packageAudit = auditBuiltPackage({ mesh, analysis });
      requireCondition(
        packageAudit.sourceShapes === analysis.shapes.length
          && packageAudit.outputShapes === visibleCount
          && packageAudit.skippedVisibilityShapes === culledCount
          && packageAudit.skippedUntexturedShapes === 0
          && analysis.shapeDetails.every((detail) => (
            detail.visibilityResult === 'ni-av-object-app-culled'
            || detail.visibilityResult === null
          )),
        'present-export-summary-parity-mismatch',
        `id=${target.id}`,
      );
      targetExports.push({
        id: target.id,
        assetId: target.assetId,
        nifName: target.nifName,
        webExportStatus: 'web-environment-export-present',
        meshRepoPath: meshPin.path,
        meshBytes: meshBuffer.length,
        meshSha256: sha256(meshBuffer),
        packageAudit,
      });
    } else {
      const resolveTexture = (fileName) => {
        const archiveEntry = `/${fileName}`;
        requireCondition(
          grs.byKey.png.byLower.has(archiveEntry.toLowerCase()),
          'missing-model-build-texture-missing',
          `${target.id}:${fileName}`,
        );
        return {
          kind: 'environment',
          id: fileName.replace(/\.png$/iu, ''),
          fileName,
        };
      };
      const mesh = buildEnvironmentMeshPackage({
        assetId: target.assetId,
        displayName: target.nifName,
        kind: 'special',
        entryName: `/${target.nifName}`,
        sourcePackage: 'specials',
        normalizationPolicy: 'preserve-xz-bottom-y',
        sourceMetadata: {
          assetOrigin: 'client-tob-gob-tobjects-original',
          layoutBindingStatus:
            'original-type4-present-in-active-interior-tob',
          modelType: 4,
          tableKey: 'specials',
          modelIds: [target.id],
          entryName: `/${target.nifName}`,
          entryBytes: target.bytes,
          entrySha256: target.sha256,
          packageKey: 'specials',
          packageBytes: grs.metadataByKey.specials.bytes,
          packageSha256: grs.metadataByKey.specials.sha256,
          texturePackageKey: 'specialsPng',
        },
        buffer: analysis.nifBuffer,
        includeUntexturedMaterials: true,
        resolveTexture,
      });
      const packageAudit = auditBuiltPackage({ mesh, analysis });
      requireCondition(
        packageAudit.sourceShapes === analysis.shapes.length
          && packageAudit.outputShapes === visibleCount
          && packageAudit.skippedVisibilityShapes === culledCount
          && packageAudit.skippedUntexturedShapes === 0
          && packageAudit.vertexCount ===
            packageAudit.rawVisibleGeometryTotals.vertices
          && packageAudit.triangleCount ===
            packageAudit.rawVisibleGeometryTotals.triangles,
        'missing-model-build-summary-mismatch',
        `id=${target.id}`,
      );
      missingBuilds.push({
        id: target.id,
        assetId: target.assetId,
        nifName: target.nifName,
        webExportStatus: 'web-environment-export-missing',
        decodeStatus: 'decoded-directly-from-original-specials-grs',
        inMemoryBuildStatus: 'success',
        inMemoryBuild: {
          packageFormat: mesh.packageFormat,
          sourceBlocks: mesh.source.blockCount,
          sourceShapes: mesh.summary.sourceShapes,
          outputShapes: mesh.summary.outputShapes,
          skippedVisibilityShapes: mesh.summary.skippedVisibilityShapes,
          skippedUntexturedShapes: mesh.summary.skippedUntexturedShapes,
          vertexCount: mesh.summary.vertexCount,
          triangleCount: mesh.summary.triangleCount,
          textureCount: mesh.summary.textureCount,
          footprintRadius: mesh.footprintRadius,
          bounds: mesh.bounds,
          textures: mesh.textures.map((texture) => texture.fileName),
          materials: packageAudit.materials,
          primitives: packageAudit.primitives,
        },
        packageAudit,
      });
    }
  }
  return { targetExports, missingBuilds };
}

function sumShapeGeometry(shapeDetails, predicate = () => true) {
  return shapeDetails
    .filter(predicate)
    .reduce(
      (total, detail) => ({
        shapes: total.shapes + 1,
        vertices: total.vertices + detail.sourceGeometry.vertices,
        triangles: total.triangles + detail.sourceGeometry.triangles,
      }),
      { shapes: 0, vertices: 0, triangles: 0 },
    );
}

function summarizeControllerOccurrence(row) {
  return {
    targetId: row.targetId,
    nifName: row.nifName,
    shapeBlockIndex: row.shapeBlockIndex,
    shapeName: row.shapeName,
    owner: row.owner,
    ref: row.ref,
    type: row.type,
    blockIndex: row.blockIndex,
    byteLength: row.byteLength,
    sha256: row.sha256,
    rawOnly: row.rawOnly ?? false,
    nextControllerRef: row.nextControllerRef ?? null,
    targetRef: row.targetRef ?? null,
    dataRef: row.dataRef ?? null,
    ancestor: row.ancestor ?? null,
    dataBlock: row.dataBlock
      ? {
        blockIndex: row.dataBlock.blockIndex,
        type: row.dataBlock.type,
        byteLength: row.dataBlock.byteLength,
        sha256: row.dataBlock.sha256,
        keyGroupCount: row.dataBlock.keyGroupCount,
        nonEmptyKeyGroupCount: row.dataBlock.nonEmptyKeyGroupCount,
        totalKeyCount: row.dataBlock.totalKeyCount,
        nonEmptyKeyGroups: row.dataBlock.nonEmptyKeyGroups,
      }
      : null,
  };
}

function textureCohort(detail) {
  if (detail.visibilityResult !== null) return 'culled-or-untextured';
  const slots = detail.textureSlots;
  const hasBase = slots.some((slot) => (
    slot.slot === 'base' && slot.texture !== null
  ));
  const hasDark = slots.some((slot) => (
    slot.slot === 'dark' && slot.texture !== null
  ));
  if (hasBase && hasDark) return 'base-plus-dark';
  if (hasBase) return 'base-only';
  return 'visible-without-base';
}

function sumPackageAudits(rows) {
  return rows.reduce(
    (total, row) => ({
      modelCount: total.modelCount + 1,
      sourceShapes: total.sourceShapes + row.packageAudit.sourceShapes,
      outputShapes: total.outputShapes + row.packageAudit.outputShapes,
      skippedVisibilityShapes:
        total.skippedVisibilityShapes
        + row.packageAudit.skippedVisibilityShapes,
      skippedUntexturedShapes:
        total.skippedUntexturedShapes
        + row.packageAudit.skippedUntexturedShapes,
      vertexCount: total.vertexCount + row.packageAudit.vertexCount,
      triangleCount: total.triangleCount + row.packageAudit.triangleCount,
      meshCount: total.meshCount + 1,
      exporterTextureCount:
        total.exporterTextureCount + row.packageAudit.textureCount,
    }),
    {
      modelCount: 0,
      sourceShapes: 0,
      outputShapes: 0,
      skippedVisibilityShapes: 0,
      skippedUntexturedShapes: 0,
      vertexCount: 0,
      triangleCount: 0,
      meshCount: 0,
      exporterTextureCount: 0,
    },
  );
}

function sumMissingBuildAudits(rows) {
  return rows.reduce(
    (total, row) => ({
      modelCount: total.modelCount + 1,
      sourceShapes: total.sourceShapes + row.packageAudit.sourceShapes,
      outputShapes: total.outputShapes + row.packageAudit.outputShapes,
      skippedVisibilityShapes:
        total.skippedVisibilityShapes
        + row.packageAudit.skippedVisibilityShapes,
      skippedUntexturedShapes:
        total.skippedUntexturedShapes
        + row.packageAudit.skippedUntexturedShapes,
      vertexCount: total.vertexCount + row.packageAudit.vertexCount,
      triangleCount: total.triangleCount + row.packageAudit.triangleCount,
      meshCount: total.meshCount + 1,
      exporterTextureCount:
        total.exporterTextureCount + row.packageAudit.textureCount,
    }),
    {
      modelCount: 0,
      sourceShapes: 0,
      outputShapes: 0,
      skippedVisibilityShapes: 0,
      skippedUntexturedShapes: 0,
      vertexCount: 0,
      triangleCount: 0,
      meshCount: 0,
      exporterTextureCount: 0,
    },
  );
}

export function buildNifVisibilityMaterialContract({
  env,
  grs,
  buffersByPath,
  targetCensus,
}) {
  const { specialsEntries, targetAnalyses } = analyzeTargetNifs({
    grs,
    buffersByPath,
    env,
    targetCensus,
  });
  const { targetExports, missingBuilds } = auditExportsAndBuildMissingModels({
    env,
    grs,
    targetAnalyses,
    targetCensus,
  });
  const targetRows = targetAnalyses.map((analysis) => {
    const target = analysis.target;
    const sourceGeometry = sumShapeGeometry(analysis.shapeDetails);
    const visibleGeometry = sumShapeGeometry(
      analysis.shapeDetails,
      (detail) => detail.visibilityResult === null,
    );
    const culledGeometry = sumShapeGeometry(
      analysis.shapeDetails,
      (detail) => detail.visibilityResult !== null,
    );
    return {
      id: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      archiveEntryName: `/${target.nifName}`,
      bytes: target.bytes,
      sha256: target.sha256,
      recordCount: target.recordCount,
      animationFlag: target.animationFlag,
      webExportPresent: target.webExportPresent,
      webExportStatus: targetExportStatus(target),
      nifBlockCount: analysis.nif.blocks.length,
      lodCount: analysis.lods.length,
      sourceShapeCount: analysis.shapeDetails.length,
      visibleShapeCount: analysis.visibleShapes.length,
      culledShapeCount: analysis.culledShapes.length,
      sourceGeometry,
      visibleGeometry,
      culledGeometry,
      ddsReferences: analysis.ddsMatches,
      textureSlots: analysis.shapeDetails.flatMap((detail) =>
        detail.textureSlots.map((slot) => ({
          shapeBlockIndex: detail.shapeBlockIndex,
          shapeName: detail.shapeName,
          visibility: detail.visibility,
          slot: slot.slot,
          uvSet: slot.uvSet,
          texture: slot.texture,
          pngFileName: slot.pngFileName,
        }))),
      controllers: analysis.shapeDetails.flatMap((detail) =>
        detail.controllers.map((controller) => ({
          shapeBlockIndex: detail.shapeBlockIndex,
          shapeName: detail.shapeName,
          ...controller,
        }))),
      shapes: analysis.shapeDetails,
    };
  });
  const allShapeDetails = targetAnalyses.flatMap((analysis) =>
    analysis.shapeDetails.map((detail) => ({
      targetId: analysis.target.id,
      nifName: analysis.target.nifName,
      webExportPresent: analysis.target.webExportPresent,
      ...detail,
    })));
  const allControllerOccurrences = allShapeDetails.flatMap((detail) =>
    detail.controllers.map((controller) => ({
      targetId: detail.targetId,
      nifName: detail.nifName,
      shapeBlockIndex: detail.shapeBlockIndex,
      shapeName: detail.shapeName,
      ...controller,
    })));
  const shapeUvControllers = allControllerOccurrences
    .filter((row) => row.owner === 'shape' && row.type === 'NiUVController')
    .map(summarizeControllerOccurrence);
  const shapeParticleControllers = allControllerOccurrences
    .filter((row) => (
      row.owner === 'shape'
      && row.type === 'NiParticleSystemController'
    ))
    .map(summarizeControllerOccurrence);
  const ancestorKeyframeControllers = allControllerOccurrences
    .filter((row) => (
      row.owner === 'ancestor'
      && row.type === 'NiKeyframeController'
    ))
    .map(summarizeControllerOccurrence);
  requireCondition(
    sameJson(
      shapeUvControllers.map((row) => ({
        targetId: row.targetId,
        shapeBlockIndex: row.shapeBlockIndex,
        ref: row.ref,
        dataRef: row.dataRef,
        dataBlockIndex: row.dataBlock?.blockIndex,
      })),
      [
        { targetId: 69, shapeBlockIndex: 6, ref: 7, dataRef: 8, dataBlockIndex: 8 },
        { targetId: 72, shapeBlockIndex: 4, ref: 5, dataRef: 6, dataBlockIndex: 6 },
        { targetId: 73, shapeBlockIndex: 4, ref: 5, dataRef: 6, dataBlockIndex: 6 },
        { targetId: 74, shapeBlockIndex: 4, ref: 5, dataRef: 6, dataBlockIndex: 6 },
      ],
    ),
    'nif-uv-controller-census-mismatch',
    JSON.stringify(shapeUvControllers),
  );
  requireCondition(
    shapeParticleControllers.length === 1
      && shapeParticleControllers[0].targetId === 33
      && shapeParticleControllers[0].nifName === 'es_firecol.NIF'
      && shapeParticleControllers[0].ref === 17
      && shapeParticleControllers[0].type === 'NiParticleSystemController'
      && shapeParticleControllers[0].rawOnly === true,
    'nif-particle-controller-census-mismatch',
    JSON.stringify(shapeParticleControllers),
  );
  requireCondition(
    ancestorKeyframeControllers.length === 1
      && ancestorKeyframeControllers[0].targetId === 69
      && ancestorKeyframeControllers[0].ref === 4
      && ancestorKeyframeControllers[0].type === 'NiKeyframeController'
      && ancestorKeyframeControllers[0].ancestor?.name === 'Loft02'
      && ancestorKeyframeControllers[0].rawOnly === true,
    'nif-ancestor-keyframe-controller-census-mismatch',
    JSON.stringify(ancestorKeyframeControllers),
  );

  const flagsDistribution = countBy(allShapeDetails, (detail) => detail.flags);
  const rawPropagateDistribution = countBy(
    allShapeDetails,
    (detail) => detail.rawPropagate,
  );
  const effectivePropagateDistribution = countBy(
    allShapeDetails,
    (detail) => detail.effectivePropagate,
  );
  const visibilityDistribution = countBy(
    allShapeDetails,
    (detail) => detail.visibility,
  );
  const textureCohortDistribution = countBy(
    allShapeDetails,
    textureCohort,
  );
  const zBufferFlagsDistribution = countBy(
    allShapeDetails.filter((detail) => detail.zBuffer),
    (detail) => detail.zBuffer.flags,
  );
  const zBufferWriteDistribution = countBy(
    allShapeDetails,
    (detail) => detail.zBuffer?.write,
  );
  const vertexModeDistribution = countBy(
    allShapeDetails,
    (detail) => detail.vertexColor?.vertexMode ?? null,
  );
  const lightingModeDistribution = countBy(
    allShapeDetails,
    (detail) => detail.vertexColor?.lightingMode ?? null,
  );
  const applyModeDistribution = countBy(
    allShapeDetails,
    (detail) => detail.texturing?.applyMode ?? null,
  );
  const alphaFlagsDistribution = countBy(
    allShapeDetails.filter((detail) => detail.alpha),
    (detail) => detail.alpha.flags,
  );
  const stencilCount = allShapeDetails.filter(
    (detail) => detail.stencil !== null,
  ).length;
  const collisionBranchSkippedCount = allShapeDetails.filter(
    (detail) => detail.visibilityResult === 'collision-branch-name',
  ).length;
  requireCondition(
    sameMap(flagsDistribution, { 132: 16, 133: 339, 148: 4, 180: 1 })
      && sameMap(rawPropagateDistribution, { 2: 360 })
      && sameMap(effectivePropagateDistribution, { 2: 346, 4: 14 })
      && sameMap(visibilityDistribution, {
        'ni-av-object-app-culled': 339,
        visible: 21,
      })
      && sameMap(textureCohortDistribution, {
        'base-plus-dark': 8,
        'base-only': 13,
        'culled-or-untextured': 339,
      })
      && sameMap(zBufferFlagsDistribution, { 1: 1, 3: 359 })
      && sameMap(zBufferWriteDistribution, { false: 1, true: 359 })
      && sameMap(vertexModeDistribution, { 0: 352, 2: 8 })
      && sameMap(lightingModeDistribution, { 1: 360 })
      && stencilCount === 0
      && collisionBranchSkippedCount === 0,
    'nif-shape-contract-drift',
    JSON.stringify({
      flagsDistribution,
      rawPropagateDistribution,
      effectivePropagateDistribution,
      visibilityDistribution,
      textureCohortDistribution,
      zBufferFlagsDistribution,
      zBufferWriteDistribution,
      vertexModeDistribution,
      lightingModeDistribution,
      stencilCount,
      collisionBranchSkippedCount,
    }),
  );

  const bearAlphaRows = allShapeDetails.filter((detail) =>
    [20, 21].includes(detail.targetId) && detail.alpha !== null);
  const particleAlphaRows = allShapeDetails.filter((detail) =>
    detail.targetId === 33 && detail.alpha !== null);
  requireCondition(
    bearAlphaRows.length === 2
      && bearAlphaRows.every((detail) => (
        detail.alpha.flags === 13036
        && detail.alpha.threshold === 128
        && detail.alpha.test === true
        && detail.alpha.blend === false
        && detail.alpha.sourceBlend === 6
        && detail.alpha.destinationBlend === 7
        && detail.alpha.testFunction === 4
        && detail.alpha.noSorter === true
      ))
      && particleAlphaRows.length === 1
      && particleAlphaRows[0].alpha.flags === 4109
      && particleAlphaRows[0].alpha.threshold === 128
      && particleAlphaRows[0].alpha.test === false
      && particleAlphaRows[0].alpha.blend === true
      && particleAlphaRows[0].alpha.sourceBlend === 6
      && particleAlphaRows[0].alpha.destinationBlend === 0
      && particleAlphaRows[0].alpha.testFunction === 4
      && particleAlphaRows[0].alpha.noSorter === false,
    'nif-alpha-contract-drift',
    JSON.stringify({
      bear: bearAlphaRows.map((row) => row.alpha),
      particle: particleAlphaRows.map((row) => row.alpha),
    }),
  );

  const existingExportSummary = sumPackageAudits(targetExports);
  const missingExportSummary = sumMissingBuildAudits(missingBuilds);
  const prospectiveExportSummary = {
    modelCount:
      existingExportSummary.modelCount + missingExportSummary.modelCount,
    sourceShapes:
      existingExportSummary.sourceShapes + missingExportSummary.sourceShapes,
    outputShapes:
      existingExportSummary.outputShapes + missingExportSummary.outputShapes,
    skippedVisibilityShapes:
      existingExportSummary.skippedVisibilityShapes
      + missingExportSummary.skippedVisibilityShapes,
    skippedUntexturedShapes:
      existingExportSummary.skippedUntexturedShapes
      + missingExportSummary.skippedUntexturedShapes,
    vertexCount:
      existingExportSummary.vertexCount + missingExportSummary.vertexCount,
    triangleCount:
      existingExportSummary.triangleCount + missingExportSummary.triangleCount,
    meshCount:
      existingExportSummary.meshCount + missingExportSummary.meshCount,
    exporterTextureCount:
      existingExportSummary.exporterTextureCount
      + missingExportSummary.exporterTextureCount,
  };
  requireCondition(
    sameJson(existingExportSummary, {
      modelCount: 9,
      sourceShapes: 354,
      outputShapes: 15,
      skippedVisibilityShapes: 339,
      skippedUntexturedShapes: 0,
      vertexCount: 1963,
      triangleCount: 1736,
      meshCount: 9,
      exporterTextureCount: 12,
    })
      && sameJson(missingExportSummary, {
        modelCount: 6,
        sourceShapes: 6,
        outputShapes: 6,
        skippedVisibilityShapes: 0,
        skippedUntexturedShapes: 0,
        vertexCount: 709,
        triangleCount: 947,
        meshCount: 6,
        exporterTextureCount: 6,
      })
      && sameJson(prospectiveExportSummary, {
        modelCount: 15,
        sourceShapes: 360,
        outputShapes: 21,
        skippedVisibilityShapes: 339,
        skippedUntexturedShapes: 0,
        vertexCount: 2672,
        triangleCount: 2683,
        meshCount: 15,
        exporterTextureCount: 18,
      }),
    'nif-export-aggregate-drift',
    JSON.stringify({
      existingExportSummary,
      missingExportSummary,
      prospectiveExportSummary,
    }),
  );

  const targetDdsSet = new Set(
    targetAnalyses.flatMap((analysis) => analysis.ddsMatches),
  );
  const targetDdsReferences = [...targetDdsSet].sort();
  const exportedTextureFiles = targetExports
    .flatMap((row) => row.packageAudit.textures)
    .sort();
  const exportedTextureFileSet = new Set(
    exportedTextureFiles.map((fileName) => fileName.toLowerCase()),
  );
  const omittedTextureReferences = targetDdsReferences.filter((reference) => (
    !exportedTextureFileSet.has(reference.replace(/\.dds$/u, '.png'))
  ));
  const textureOwnerRows = allShapeDetails.flatMap((detail) => (
    detail.textureSlots
      .filter((slot) => typeof slot.texture === 'string')
      .map((slot) => ({
        targetId: detail.targetId,
        nifName: detail.nifName,
        shapeBlockIndex: detail.shapeBlockIndex,
        shapeName: detail.shapeName,
        visibility: detail.visibility,
        slot: slot.slot,
        uvSet: slot.uvSet,
        dds: slot.texture.toLowerCase(),
        png: slot.pngFileName ?? slot.texture.replace(/\.dds$/u, '.png'),
      }))
  ));
  const omittedTextureLedger = omittedTextureReferences.map((reference) => {
    const owners = textureOwnerRows.filter((row) => row.dds === reference);
    requireCondition(
      owners.length > 0,
      'omitted-texture-owner-missing',
      reference,
    );
    const first = owners[0];
    const targetPin = TARGET_MODEL_PINS.find(
      (target) => target.id === first.targetId,
    );
    const presence = targetPin?.webExportPresent
      ? 'present-model-dark-slot'
      : 'missing-model-slot';
    return {
      ddsReference: reference,
      expectedPngName: reference.replace(/\.dds$/u, '.png'),
      targetId: first.targetId,
      nifName: first.nifName,
      shapeBlockIndex: first.shapeBlockIndex,
      shapeName: first.shapeName,
      visibility: first.visibility,
      slots: [...new Set(owners.map((row) => row.slot))],
      targetWebExportPresent: Boolean(targetPin?.webExportPresent),
      classification: presence,
      archiveDdsPresent: grs.byKey.dds.byLower.has(`/${reference}`),
      archivePngPresent: grs.byKey.png.byLower.has(
        `/${reference.replace(/\.dds$/u, '.png')}`,
      ),
    };
  });
  const omittedMissingModelRefs = omittedTextureLedger.filter(
    (row) => row.classification === 'missing-model-slot',
  );
  const omittedDarkSlotRefs = omittedTextureLedger.filter(
    (row) => row.classification === 'present-model-dark-slot',
  );
  requireCondition(
    targetDdsReferences.length === 26
      && exportedTextureFiles.length === 12
      && new Set(exportedTextureFiles).size === 12
      && omittedTextureReferences.length === 14
      && omittedMissingModelRefs.length === 11
      && omittedDarkSlotRefs.length === 3
      && sameJson(
        omittedDarkSlotRefs.map((row) => row.ddsReference).sort(),
        [
          'ge_arock_1_01.dds',
          'ge_arock_2_01.dds',
          'ge_arock_3_01.dds',
        ],
      )
      && omittedDarkSlotRefs.every((row) => (
        row.targetWebExportPresent === true
        && row.visibility === 'visible'
        && row.slots.length === 1
        && row.slots[0] === 'dark'
      )),
    'nif-texture-decomposition-drift',
    JSON.stringify({
      targetDdsReferences,
      exportedTextureFiles,
      omittedTextureLedger,
    }),
  );

  return {
    ...artifactBase(
      'nif-visibility-material-contract.json',
      'nif-visibility-material-contract',
      'Freeze all 15 target NIF shape visibility, propagation, material, texture, z-buffer, vertex-color, alpha and controller facts; prove the six absent models build in memory and decompose the 26-to-12-to-14 texture gap.',
    ),
    archiveContract: {
      specialsEntryCount: grs.metadataByKey.specials.entryCount,
      specialsNifCount: specialsEntries.length,
      specialsTableCount: 1,
      specialsGrs: grs.metadataByKey.specials,
      ddsGrs: grs.metadataByKey.dds,
      pngGrs: grs.metadataByKey.png,
      targetNifCount: targetAnalyses.length,
      targetNifAllPresent: true,
    },
    shapeAggregate: {
      targetCount: targetRows.length,
      sourceShapeCount: allShapeDetails.length,
      visibleShapeCount: allShapeDetails.filter(
        (detail) => detail.visibilityResult === null,
      ).length,
      culledShapeCount: allShapeDetails.filter(
        (detail) => detail.visibilityResult !== null,
      ).length,
      collisionBranchSkippedCount,
      flagsDistribution,
      rawPropagateDistribution,
      effectivePropagateDistribution,
      visibilityDistribution,
      textureCohortDistribution,
      zBufferFlagsDistribution,
      zBufferWriteDistribution,
      vertexModeDistribution,
      lightingModeDistribution,
      applyModeDistribution,
      alphaFlagsDistribution,
      stencilPropertyCount: stencilCount,
      sourceGeometry: sumShapeGeometry(allShapeDetails),
      visibleGeometry: sumShapeGeometry(
        allShapeDetails,
        (detail) => detail.visibilityResult === null,
      ),
      culledGeometry: sumShapeGeometry(
        allShapeDetails,
        (detail) => detail.visibilityResult !== null,
      ),
    },
    alphaAndBlendContract: {
      bearAlphaFlags: 13036,
      bearThreshold: 128,
      bearTest: true,
      bearBlend: false,
      bearSourceBlend: 6,
      bearDestinationBlend: 7,
      bearTestFunction: 4,
      bearNoSorter: true,
      particleAlphaFlags: 4109,
      particleThreshold: 128,
      particleTest: false,
      particleBlend: true,
      particleSourceBlend: 6,
      particleDestinationBlend: 0,
      particleTestFunction: 4,
      particleNoSorter: false,
      particleMaterialAlpha: particleAlphaRows[0]?.material?.alpha
        ?? null,
      particleMaterialEmissive: particleAlphaRows[0]?.material?.emissive
        ?? null,
      runtimeBlendResultProven: false,
    },
    controllerContract: {
      totalOccurrenceCount: allControllerOccurrences.length,
      shapeUvControllerCount: shapeUvControllers.length,
      shapeUvControllers,
      shapeParticleControllerCount: shapeParticleControllers.length,
      shapeParticleControllers,
      ancestorKeyframeControllerCount: ancestorKeyframeControllers.length,
      ancestorKeyframeControllers,
      currentNifParserSupport: {
        NiUVController: 'parsed',
        NiUVData: 'parsed',
        NiParticleSystemController: 'raw-block-only',
        NiKeyframeController: 'raw-block-only',
      },
      currentExporterSerialization: 'none',
      runtimeAnimationPlaybackProven: false,
    },
    exportAggregate: {
      targetUniqueDdsReferences: targetDdsReferences.length,
      exportedTextureFiles: exportedTextureFiles.length,
      omittedTextureReferences: omittedTextureReferences.length,
      omittedFromSixMissingModels: omittedMissingModelRefs.length,
      omittedDarkSlotsFromPresentModels: omittedDarkSlotRefs.length,
      existingWebExports: existingExportSummary,
      missingModelInMemoryBuilds: missingExportSummary,
      prospectiveAllTargets: prospectiveExportSummary,
      runtimeVisibilityProven: false,
      inMemoryBuildsWrittenToProduct: false,
    },
    textureLedger: {
      targetDdsReferences,
      exportedTextureFiles,
      omittedTextureReferences,
      omittedTextureLedger,
      e179Correction: {
        priorWording:
          'arock 1/2/3 exported as culled-shape-omitted _01.dds counterparts',
        correctedWording:
          'the visible ge_arock_1/2/3 shapes carry base+dark slots; the omitted _01.dds files are their dark slots, not culled dummy-shape references',
        evidence: 'allTargetShapeSlots and omittedTextureLedger',
      },
    },
    targetExports,
    missingModelInMemoryBuilds: missingBuilds,
    targets: targetRows,
    runtimeMaterialBoundary: {
      originalClientMaterialRendererObserved: false,
      originalClientControllerRuntimeObserved: false,
      originalClientVisibilityRuntimeObserved: false,
      originalClientCollisionRuntimeObserved: false,
      staticShapeFactsOnly: true,
      currentExporterParityProven: false,
    },
  };
}

export function buildTobSpecialsParserContract({
  binaryContract,
  grs,
  tobByZone,
  specialsTextBuffer,
  decodedSpecialsFile,
  decodedSpecialsText,
  specialsTable,
  exportGapMatrix,
  e148Contract,
}) {
  const tobZoneStats = TOB_FILE_PINS.map((pin) => {
    const zoneId = Number(pin.id.replace(/^tob-z/u, ''));
    const records = tobByZone[zoneId];
    return {
      zoneId,
      path: pin.path,
      bytes: pin.bytes,
      sha256: pin.sha256,
      recordCount: records.length,
      typeCounts: countBy(records, (record) => record.type),
      type4Count: records.filter((record) => record.type === 4).length,
    };
  });
  requireCondition(
    sameJson(
      tobZoneStats.map((row) => [
        row.zoneId,
        row.bytes,
        row.recordCount,
        row.type4Count,
      ]),
      [
        [100, 640, 20, 12],
        [120, 13952, 436, 17],
        [121, 6528, 204, 24],
        [221, 4064, 127, 13],
        [321, 6944, 217, 10],
      ],
    )
      && sameJson(tobZoneStats.find((row) => row.zoneId === 100).typeCounts, {
        0: 4,
        3: 2,
        4: 12,
        7: 2,
      })
      && sameJson(tobZoneStats.find((row) => row.zoneId === 120).typeCounts, {
        2: 23,
        3: 368,
        4: 17,
        10: 27,
        100: 1,
      })
      && sameJson(tobZoneStats.find((row) => row.zoneId === 121).typeCounts, {
        3: 113,
        4: 24,
        10: 67,
      })
      && sameJson(tobZoneStats.find((row) => row.zoneId === 221).typeCounts, {
        3: 57,
        4: 13,
        10: 57,
      })
      && sameJson(tobZoneStats.find((row) => row.zoneId === 321).typeCounts, {
        3: 142,
        4: 10,
        10: 63,
        100: 2,
      }),
    'tob-zone-statistics-drift',
    JSON.stringify(tobZoneStats),
  );
  const totalTobRecords = tobZoneStats.reduce(
    (total, row) => total + row.recordCount,
    0,
  );
  const totalTobBytes = tobZoneStats.reduce(
    (total, row) => total + row.bytes,
    0,
  );
  requireCondition(
    totalTobRecords === 1004 && totalTobBytes === 32128,
    'tob-total-drift',
    `${totalTobRecords}/${totalTobBytes}`,
  );
  requireCondition(
    decodedSpecialsFile.bytes.equals(specialsTextBuffer)
      && decodedSpecialsText.physicalLineCount === 101
      && decodedSpecialsText.dataRowCount === 100
      && decodedSpecialsText.endsWithNewline === false
      && decodedSpecialsText.lineEnding === 'CRLF'
      && decodedSpecialsText.commentLine?.line === 101
      && decodedSpecialsText.commentLine?.text === '#'
      && sameMap(decodedSpecialsText.animationFlagCounts, {
        ani: 8,
        noani: 92,
      })
      && decodedSpecialsText.exactLangIds.length === 22
      && decodedSpecialsText.nonMatchingFourthTokens.length === 1
      && decodedSpecialsText.nonMatchingFourthTokens[0].id === 49
      && decodedSpecialsText.nonMatchingFourthTokens[0].token === 'lnag'
      && decodedSpecialsText.missingFourthTokenIds.length === 77
      && decodedSpecialsText.exactCaseMatchCount === 94
      && decodedSpecialsText.caseInsensitiveMatchCount === 100
      && sameJson(
        decodedSpecialsText.caseOnlyMismatchIds,
        [0, 1, 2, 3, 50, 85],
      ),
    'specials-table-contract-drift',
    JSON.stringify({
      physical: decodedSpecialsText.physicalLineCount,
      rows: decodedSpecialsText.dataRowCount,
      ani: decodedSpecialsText.animationFlagCounts,
      lang: decodedSpecialsText.exactLangIds.length,
      nonmatching: decodedSpecialsText.nonMatchingFourthTokens,
      missing: decodedSpecialsText.missingFourthTokenIds.length,
      exactCase: decodedSpecialsText.exactCaseMatchCount,
      insensitive: decodedSpecialsText.caseInsensitiveMatchCount,
      caseOnly: decodedSpecialsText.caseOnlyMismatchIds,
    }),
  );
  const targetSpecialsRows = TARGET_MODEL_PINS.map((target) => {
    const row = specialsTable.records[target.id];
    requireCondition(
      row
        && row.archiveEntryName === `/${target.nifName}`
        && row.exactCaseArchiveMatch === true
        && row.animationFlag === target.animationFlag
        && row.fourthToken === null
        && row.missingFourthToken === true
        && row.languageFlag === null
        && row.languageFlagStatus === 'C-residual-stack-not-determined',
      'target-specials-row-contract-drift',
      `id=${target.id}`,
    );
    return {
      id: target.id,
      nifName: target.nifName,
      archiveName: row.archiveEntryName,
      animationFlag: row.animationFlag,
      fourthToken: row.fourthToken,
      missingFourthToken: row.missingFourthToken,
      languageFlag: row.languageFlag,
      languageFlagStatus: row.languageFlagStatus,
    };
  });
  const targetRows = exportGapMatrix.rows;
  const piInitializer = binaryContract.piInitializer;
  const e148PiSpan = e148Contract.binaryEvidence.functionSpans.find(
    (row) => row.id === 'piInitializer',
  );
  requireCondition(
    e148Contract.evidenceId === 'E148'
      && e148Contract.runtimeClaim === false
      && e148Contract.staticOnly === true
      && e148Contract.transformEvidence.originalLoaderContract
        .clientRotationFormula.yaw.includes('transformA')
      && e148Contract.transformEvidence.originalLoaderContract
        .clientRotationFormula.axis.includes('bit15')
      && e148Contract.transformEvidence.originalLoaderContract
        .clientRotationFormula.composition.includes('Ryaw * Raxis')
      && (
        e148Contract.transformEvidence.originalLoaderContract
          .webglAxisExchange.order
        === '[c0,c6,c3,c2,c8,c5,c1,c7,c4]'
      )
      && e148PiSpan
      && e148PiSpan.bytesHex ===
        'dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c390'
      && e148Contract.binaryEvidence.startup.constants.resultFloat32 ===
        piInitializer.decodedResultFloat32
      && e148Contract.binaryEvidence.startup.constants.resultFloat32Hex ===
        piInitializer.decodedResultFloat32Hex,
    'e148-transform-crosscheck-mismatch',
    JSON.stringify({
      e148: e148Contract.transformEvidence.originalLoaderContract,
      pi: e148PiSpan,
    }),
  );
  const criticalCallIds = new Set([
    'transform-zero-flags-yaw-only',
    'transform-nonzero-client-y',
    'transform-nonzero-client-x',
    'transform-yaw-matrix',
    'transform-matrix-multiply',
    'budgeted-loader-transform-call',
    'all-loader-transform-call',
  ]);
  const criticalTransformCalls = binaryContract.callAnchors.filter(
    (anchor) => criticalCallIds.has(anchor.id),
  );
  requireCondition(
    criticalTransformCalls.length === 7
      && criticalTransformCalls.every((anchor) => anchor.matched === true),
    'critical-transform-call-anchor-drift',
    JSON.stringify(criticalTransformCalls),
  );
  const rawAnchorById = new Map(
    binaryContract.rawAnchors.map((anchor) => [anchor.id, anchor]),
  );
  const staticLifecycle = {
    collectorTestsBit0: {
      rawAnchor: rawAnchorById.get('raw-collector-bit0-test'),
      branch: rawAnchorById.get('raw-collector-skip-branch'),
      decompAnchor: binaryContract.decompAnchors.find(
        (anchor) => anchor.id === 'dec-loader-run-budgeted',
      ),
    },
    collisionSetters: [
      rawAnchorById.get('raw-app-cull-or-bit0-a'),
      rawAnchorById.get('raw-app-cull-or-bit0-b'),
    ],
    budgetedLoaderLifecycle: {
      transformCall: rawAnchorById.get('raw-budgeted-transform-call'),
      clearBeforeTransform: rawAnchorById.get('raw-budgeted-clear-before'),
      testAfterInstall: rawAnchorById.get('raw-budgeted-test-after'),
      clearAfterTest: rawAnchorById.get('raw-budgeted-clear-after'),
      decompAnchor: binaryContract.decompAnchors.find(
        (anchor) => anchor.id === 'dec-loader-run-budgeted',
      ),
    },
    allLoaderLifecycle: {
      transformCall: rawAnchorById.get('raw-all-transform-call'),
      testAfterInstall: rawAnchorById.get('raw-all-test-after'),
      clearAfterTest: rawAnchorById.get('raw-all-clear-after'),
      decompAnchor: binaryContract.decompAnchors.find(
        (anchor) => anchor.id === 'dec-loader-run-all',
      ),
    },
    worldClearsBit0: rawAnchorById.get('raw-world-clear-bit0'),
  };
  requireCondition(
    staticLifecycle.collectorTestsBit0.rawAnchor?.matched === true
      && staticLifecycle.collectorTestsBit0.branch?.matched === true
      && staticLifecycle.collisionSetters.every((row) => row?.matched === true)
      && staticLifecycle.budgetedLoaderLifecycle.transformCall?.matched === true
      && staticLifecycle.budgetedLoaderLifecycle.clearBeforeTransform?.matched === true
      && staticLifecycle.budgetedLoaderLifecycle.testAfterInstall?.matched === true
      && staticLifecycle.budgetedLoaderLifecycle.clearAfterTest?.matched === true
      && staticLifecycle.allLoaderLifecycle.transformCall?.matched === true
      && staticLifecycle.allLoaderLifecycle.testAfterInstall?.matched === true
      && staticLifecycle.allLoaderLifecycle.clearAfterTest?.matched === true
      && staticLifecycle.worldClearsBit0?.matched === true,
    'visibility-lifecycle-anchor-drift',
    JSON.stringify(staticLifecycle),
  );
  return {
    ...artifactBase(
      'tob-specials-parser-contract.json',
      'tob-specials-parser-contract',
      'Freeze the pinned PE32/decompiler anchors, startup PI/BSS initializer, raw 32-byte TOB/transform mapping, specials.txt 100-row/150-slot parser boundary, target rows, and static visibility-bit lifecycle without claiming runtime behavior.',
    ),
    binaryAndSourceContract: binaryContract,
    binarySummary: {
      peImage: binaryContract.peImage,
      codeSpanCount: binaryContract.codeSpans.length,
      rawAnchorCount: binaryContract.rawAnchors.length,
      callAnchorCount: binaryContract.callAnchors.length,
      tableImmediateCheckCount: binaryContract.tableImmediateChecks.length,
      decompAnchorDocumentCount: binaryContract.decompAnchors.length,
      currentWebAnchorCount: binaryContract.currentWebAnchors.length,
      exporterAbsentPatternCount: binaryContract.exporterAbsence.length,
    },
    piAndBsContract: {
      initializer: piInitializer,
      decodedResultFloat32: piInitializer.decodedResultFloat32,
      decodedResultFloat32Hex: piInitializer.decodedResultFloat32Hex,
      bssTarget: piInitializer.bssTarget,
      e148CrossCheckMatched: true,
    },
    tobRecordContract: {
      recordSizeBytes: 32,
      fieldOffsets: [
        { field: 'type', offset: 0, widthBytes: 4, encoding: 'uint32le' },
        { field: 'id', offset: 4, widthBytes: 2, encoding: 'uint16le' },
        { field: 'flags', offset: 6, widthBytes: 2, encoding: 'uint16le' },
        { field: 'clientWorldX', offset: 8, widthBytes: 4, encoding: 'float32le' },
        { field: 'clientWorldY', offset: 12, widthBytes: 4, encoding: 'float32le' },
        { field: 'elevation', offset: 16, widthBytes: 4, encoding: 'float32le' },
        { field: 'transformA', offset: 20, widthBytes: 4, encoding: 'float32le' },
        { field: 'transformB', offset: 24, widthBytes: 4, encoding: 'float32le' },
        { field: 'boundExtent', offset: 28, widthBytes: 4, encoding: 'float32le' },
      ],
      totalRecordCount: totalTobRecords,
      totalBytes: totalTobBytes,
      zones: tobZoneStats,
      targetType4ZoneCensus: exportGapMatrix.zoneCensus,
      targetType4RowCount: targetRows.length,
      targetModernUnresolvedRows: exportGapMatrix.summary.modernUnresolvedRows,
      targetNonModernRows: exportGapMatrix.summary.nonModernType4Rows,
      transformContract: {
        scale: 'abs(transformB), or 1 when transformB is zero/non-finite',
        flagsZero: 'yaw-only rotation from transformA radians',
        flagsNonzero: {
          angle:
            '(flags & 0xff) * startupFloat32Pi * 0.5 radians',
          axis: 'bit15 clear -> client-x; bit15 set -> client-y',
          composition: 'Rclient = Ryaw * Raxis (row-major)',
          otherFlagBits: 'unverified',
        },
        windowing: 'client-to-webgl axis exchange [0,6,3,2,8,5,1,7,4]',
        piSource: {
          bssVa: '0x008c0d24',
          initializer: 'FUN_005bbff0',
          float32: piInitializer.decodedResultFloat32,
          float32Hex: piInitializer.decodedResultFloat32Hex,
          fileBacked: false,
        },
        criticalCalls: criticalTransformCalls,
        otherFlagBitsVerified: false,
        runtimeInstallTransformProven: false,
      },
      sourceBoundsOutlier: exportGapMatrix.rows.find(
        (row) => row.sourceBoundsOutlier,
      ),
      rawFloatPreservation: {
        verbatim: true,
        clipped: false,
        relocated: false,
        generatedLandingPoints: 0,
      },
    },
    specialsTableContract: {
      archiveTableCapacity: 150,
      loadedFileRows: 100,
      zeroInitializedEmptySlots: 50,
      objectRelativeOffset: '0x00007de4',
      entryStrideBytes: 12,
      physicalLineCount: 101,
      dataRowCount: 100,
      commentLine: decodedSpecialsText.commentLine,
      lineEnding: decodedSpecialsText.lineEnding,
      endsWithNewline: decodedSpecialsText.endsWithNewline,
      importedBytesMatchDecodedArchive: true,
      importedBytes: specialsTextBuffer.length,
      importedSha256: sha256(specialsTextBuffer),
      decodedArchiveBytes: decodedSpecialsFile.bytes.length,
      decodedArchiveSha256: sha256(decodedSpecialsFile.bytes),
      animationFlagCounts: decodedSpecialsText.animationFlagCounts,
      exactLangIds: decodedSpecialsText.exactLangIds,
      nonMatchingFourthTokens: decodedSpecialsText.nonMatchingFourthTokens,
      missingFourthTokenIds: decodedSpecialsText.missingFourthTokenIds,
      missingFourthTokenCount: decodedSpecialsText.missingFourthTokenIds.length,
      exactCaseMatchCount: decodedSpecialsText.exactCaseMatchCount,
      caseInsensitiveMatchCount: decodedSpecialsText.caseInsensitiveMatchCount,
      caseOnlyMismatchIds: decodedSpecialsText.caseOnlyMismatchIds,
      allTargetRowsMissingFourthToken: targetSpecialsRows.every(
        (row) => row.missingFourthToken,
      ),
      targetRows: targetSpecialsRows,
      parserBoundary: binaryContract.parserBoundary,
      languageResidualPolicy:
        'missing fourth token remains C-residual-stack-not-determined; no language flag is invented, and id 49 lnag is preserved verbatim',
    },
    tableCapacityAnchor: binaryContract.tableImmediateChecks,
    staticVisibilityLifecycle: staticLifecycle,
    parentCrossCheck: {
      e148Matched: true,
      e148RouteIds: e148Contract.routeIds,
      e179Rows: exportGapMatrix.summary.totalRows,
      e179RootCause: exportGapMatrix.rootCause.classification,
    },
    runtimeBoundary: {
      staticOnly: true,
      originalLoaderRuntimeObserved: false,
      perFrameVisibilityTimingObserved: false,
      collisionConsumerRuntimeObserved: false,
      languageStackResidualObserved: false,
      finalInstallTransformRuntimeProven: false,
    },
  };
}

export const RESIDUAL_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: 'E181-R01',
    owner: 'RR-07-U06',
    status: 'open',
    detail:
      'The six target models and 14 rows are absent only from the static Web environment export because active-interior sources 120/121/221/321 are outside MODERN_ZONE_COMPOSITIONS and never reach trackReferencedModel; authoritative runtime placement and split resolver behavior remain open.',
    requiredEvidence: [
      'runtime trace showing active-interior loader selection and final coordinates',
      'approved owner-scoped export integration without folding rows into modern-local scatter',
    ],
  }),
  Object.freeze({
    id: 'E181-R02',
    owner: 'RR-07-U06',
    status: 'open',
    detail:
      'Six absent NIFs decode and build in memory, but the current product export still excludes them and the three visible ge_arock dark slots (ge_arock_1/2/3_01.dds) are dropped by base-only texture resolution.',
    requiredEvidence: [
      'product export written by the owning positive-route change',
      'runtime visual check that all 26 target DDS references map to the correct PNG assets',
    ],
  }),
  Object.freeze({
    id: 'E181-R03',
    owner: 'RR-07-U03',
    status: 'open',
    detail:
      'Current Web serialization omits applyMode, z-buffer state, vertex-color property, controller references, alpha testFunction/noSorter and dark texture slots, and hardcodes doubleSided=true; original runtime material behavior is unobserved.',
    requiredEvidence: [
      'complete per-primitive material parity contract including dark-slot semantics',
      'runtime capture of alpha test/blend, z-write, applyMode, vertex-color and double-sided behavior',
    ],
  }),
  Object.freeze({
    id: 'E181-R04',
    owner: 'RR-07-U03',
    status: 'open',
    detail:
      'Target materials include two bear alpha-test shapes (flags=13036) and one emissive additive particle shape (flags=4109, z-write=false, material alpha about 0.4), but no original-client render result or Web parity check exists.',
    requiredEvidence: [
      'original-client frame capture for bears and es_firecol',
      'Web renderer parity evidence for blend, emissive, alpha threshold and z-write',
    ],
  }),
  Object.freeze({
    id: 'E181-R05',
    owner: 'RR-07-U03+RR-16',
    status: 'open',
    detail:
      'The targets carry four parsed shape NiUVController instances, one raw-only ancestor NiKeyframeController and one raw-only shape NiParticleSystemController (SuperSpray); current export serializes none and runtime playback is unobserved.',
    requiredEvidence: [
      'runtime controller/animation traces for obj01/04/05/06 and es_firecol',
      'Web playback or explicitly approved deterministic static fallback with parity tests',
    ],
  }),
  Object.freeze({
    id: 'E181-R06',
    owner: 'RR-07-U03',
    status: 'open',
    detail:
      'The specials parser uses a fixed 150-slot table with 100 data rows; 77 records omit the fourth token and id 49 contains lnag while 22 contain lang, so the missing-token C stack residual and language/case semantics remain runtime-unverified.',
    requiredEvidence: [
      'runtime or controlled parser harness observation of fourth-token stack state',
      'language/case behavior validated against original archive lookup',
    ],
  }),
  Object.freeze({
    id: 'E181-R07',
    owner: 'RR-07-U06+RR-07-U03',
    status: 'open',
    detail:
      'Static PE/decompiler anchors show bit0 tests, setters and loader/world clears around transform installation, while 339 target shapes carry static m_bAppCulled bit0; per-frame timing, collector skip behavior and final collision/visibility outcomes remain unobserved.',
    requiredEvidence: [
      'runtime frame trace for bit0 lifecycle and collector decisions',
      'original-client visibility/collision capture aligned to Web QA fixtures',
    ],
  }),
]);

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'E181-I01',
    owner: 'RR-07-U06',
    status: 'required-before-runtime-closure',
    requirement:
      'Integrate active-interior z120/z121/z221/z321 type4 resources through an explicit ownership-aware path; do not fold those 64 rows into modern-local scatter or invent modern coordinates.',
    evidence:
      'export-gap-matrix rootCause and E135 active-interior ownership rows',
    acceptance:
      'All 15 targets and 26 DDS/PNG references are exported or runtime-loaded with source-zone ownership retained and raw z321 outlier untouched.',
  }),
  Object.freeze({
    id: 'E181-I02',
    owner: 'RR-07-U06',
    status: 'required-before-runtime-closure',
    requirement:
      'Replace the current base-only texture resolver with slot-complete material import, preserving dark slots such as ge_arock_1/2/3_01.dds and both slots on the five el_dg_obj models.',
    evidence:
      'nif-visibility-material-contract textureLedger and e179Correction',
    acceptance:
      '26 unique target DDS references resolve to 26 verified PNG counterparts; the three ge_arock dark slots are attributed to visible shapes, not culled dummies.',
  }),
  Object.freeze({
    id: 'E181-I03',
    owner: 'RR-07-U03',
    status: 'required-before-runtime-closure',
    requirement:
      'Serialize and consume NIF material state without loss: applyMode, z-buffer test/write, vertex-color mode/lighting, source double-sided semantics, alpha testFunction/noSorter, alpha blend factors and emissive/alpha values.',
    evidence:
      'nif-visibility-material-contract alphaAndBlendContract and exporter audit',
    acceptance:
      'Contract fixtures reproduce flags 13036 (bear) and 4109 (particle), z-buffer flags 1 vs 3, vertexMode 2 on 8 shapes and applyMode 0/2 counts.',
  }),
  Object.freeze({
    id: 'E181-I04',
    owner: 'RR-07-U03',
    status: 'required-before-runtime-closure',
    requirement:
      'Represent the four NiUVController/NiUVData pairs, one ancestor NiKeyframeController and one SuperSpray NiParticleSystemController explicitly; do not silently serialize none or claim static visibility implies runtime behavior.',
    evidence:
      'nif-visibility-material-contract controllerContract',
    acceptance:
      'Controllers are carried through the package/import format or rejected with a deterministic error, and runtime playback expectations are tested against original captures.',
  }),
  Object.freeze({
    id: 'E181-I05',
    owner: 'RR-07-U06',
    status: 'required-before-runtime-closure',
    requirement:
      'Apply the original TOB transform contract exactly: 32-byte stride, transformB scale abs(value) or 1, flags=0 yaw from transformA, flags!=0 axis by bit15 and low-byte quarter turns around startup float32 PI, then Ryaw * Raxis; quarantine other flag bits.',
    evidence:
      'tob-specials-parser-contract piAndBsContract and tobRecordContract transformContract',
    acceptance:
      'Golden fixtures cover scale 0, negative scale, flags 0/1/2/3/32769/32770/32771 and PI=3.1415927410125732 without claiming /20 as original loader authority.',
  }),
  Object.freeze({
    id: 'E181-I06',
    owner: 'RR-07-U06',
    status: 'required-before-runtime-closure',
    requirement:
      'Preserve the specials.txt parser boundary: 12-byte entries, 150-slot capacity, 100 loaded rows, exact-case vs case-insensitive lookup evidence, id 49 lnag and 77 missing fourth tokens quarantined as C-residual-stack-not-determined.',
    evidence:
      'tob-specials-parser-contract specialsTableContract',
    acceptance:
      'No synthetic language flag is assigned to missing tokens; golden tests cover empty slots 100..107, case mismatch ids and target rows.',
  }),
  Object.freeze({
    id: 'E181-I07',
    owner: 'RR-07-U06+RR-16',
    status: 'required-before-runtime-closure',
    requirement:
      'Keep static visibility/collision facts separate from runtime outcomes: 339 app-culled shapes, 21 visible candidates, raw propagate 2 for all 360, effective propagate 4 for 14, and zero collision-branch-name skips.',
    evidence:
      'nif-visibility-material-contract shapeAggregate',
    acceptance:
      'QA distinguishes static appCulled classification from runtime visibility and collision candidacy; no count drift without evidence update.',
  }),
  Object.freeze({
    id: 'E181-I08',
    owner: 'RR-07-U06+RR-07-U03',
    status: 'required-before-runtime-closure',
    requirement:
      'Model the static bit0 visibility lifecycle as evidence, not proof: collector tests bit0, collision paths set it, loaders clear around transform/test/clear and world clears it, but per-frame ordering remains open.',
    evidence:
      'tob-specials-parser-contract staticVisibilityLifecycle',
    acceptance:
      'Runtime capture establishes per-frame sequencing and object-instance state for active-interior targets before claiming visual parity.',
  }),
  Object.freeze({
    id: 'E181-I09',
    owner: 'RR-07-U06+RR-07-U03+RR-16',
    status: 'required-before-runtime-closure',
    requirement:
      'Close each residual with original-runtime evidence or an explicitly approved bounded fallback, and keep issue/version/report links synchronized across reverse and positive routes.',
    evidence: 'E181-R01..E181-R07',
    acceptance:
      'Every residual row is linked to captured evidence, a scoped implementation change and an acceptance result before status changes from open.',
  }),
]);

function verifyE179RowParity(e179InstanceMatrix, exportGapMatrix) {
  const priorRows = e179InstanceMatrix.rows;
  const currentRows = exportGapMatrix.rows;
  requireCondition(
    priorRows.length === 72
      && currentRows.length === 72
      && priorRows.every((prior, index) => {
        const current = currentRows[index];
        return current !== undefined
          && current.rowIndex === prior.rowIndex
          && current.matrixId === prior.matrixId
          && current.group === prior.group
          && current.sourceZoneId === prior.sourceZoneId
          && current.recordIndex === prior.recordIndex
          && current.type === prior.type
          && current.id === prior.id
          && current.flags === prior.flags
          && sameRawRecord(current.raw, prior.raw)
          && current.rawHex === prior.rawHex
          && current.webExportStatus === prior.webExportStatus;
      }),
    'e179-row-parity-mismatch',
    '72 rows',
  );
  return priorRows.length;
}

export function buildImplementationContract({
  exportGapMatrix,
  nifContract,
  parserContract,
  e135Matrix,
  e145Contract,
  e148Contract,
  e179InstanceMatrix,
  e179ScatterContract,
  e179ImplementationContract,
}) {
  const e179RowsChecked = verifyE179RowParity(
    e179InstanceMatrix,
    exportGapMatrix,
  );
  const e135ByZone = new Map(
    e135Matrix.rows.map((row) => [row.numericId, row]),
  );
  requireCondition(
    e135Matrix.evidenceId === 'E135'
      && e135Matrix.runtimeClaim === false
      && [120, 121, 221, 321].every((zoneId) => {
        const row = e135ByZone.get(zoneId);
        const expected = ZONE_EXPECTATIONS[zoneId];
        return row?.owner.hostZoneId === String(expected.hostZoneId)
          && row.owner.independentPlayable === true
          && row.owner.ownershipDecision === 'active-playable-interior'
          && row.originalRuntime.splitResolverFromFamilyParentAtOwnCenter
            === expected.originalResolver;
      })
      && e135ByZone.get(100)?.classification === 'legacy-split'
      && e135ByZone.get(100)?.active17 === false,
    'e135-parent-crosscheck-mismatch',
    JSON.stringify({
      evidenceId: e135Matrix.evidenceId,
      z100: e135ByZone.get(100)?.classification,
      zones: [120, 121, 221, 321].map((id) => e135ByZone.get(id)?.classification),
    }),
  );
  requireCondition(
    e145Contract.evidenceId === 'E145'
      && e145Contract.runtimeClaim === false
      && e145Contract.staticOnly === true
      && e145Contract.counts.activeWorlds === 17
      && e145Contract.counts.gates === 36
      && e145Contract.counts.directStaticBindingGates === 4
      && e145Contract.counts.heuristicExactAnchorGates === 6
      && e145Contract.counts.unclosedDirectBindingGates === 32
      && e145Contract.counts.noEvidenceSubsetGates === 26
      && e145Contract.implementationContract.prohibitedClaims.some(
        (line) => line.includes('live 1:1'),
      ),
    'e145-parent-crosscheck-mismatch',
    JSON.stringify(e145Contract.counts),
  );
  requireCondition(
    e148Contract.evidenceId === 'E148'
      && e148Contract.runtimeClaim === false
      && e148Contract.conclusions.clientRotationAndWebglParity === true
      && e148Contract.conclusions.webTerrainAnchoringIsOriginalBehavior === false
      && e148Contract.conclusions.productChangesAuthorized === false
      && e148Contract.binaryEvidence.startup.constants.resultFloat32 ===
        parserContract.piAndBsContract.decodedResultFloat32,
    'e148-parent-crosscheck-mismatch',
    JSON.stringify(e148Contract.conclusions),
  );
  const priorMissingAssets = e179ScatterContract.archiveSummary
    .exportedAssetIds.missing;
  const currentMissingAssets = exportGapMatrix.exportGapSummary.missingAssetIds;
  requireCondition(
    e179ScatterContract.evidenceId === 'E179'
      && e179ScatterContract.runtimeClaim === false
      && sameJson(priorMissingAssets, currentMissingAssets)
      && e179ScatterContract.archiveSummary.targetUniqueDdsReferences === 26
      && e179ScatterContract.archiveSummary.targetDdsReferenceOccurrences === 26
      && e179ScatterContract.exportAggregate.sourceShapes === 354
      && e179ScatterContract.exportAggregate.outputShapes === 15
      && e179ScatterContract.exportAggregate.skippedVisibilityShapes === 339
      && e179ScatterContract.exportAggregate.vertexCount === 1963
      && e179ScatterContract.exportAggregate.triangleCount === 1736
      && e179ScatterContract.exportAggregate.exportedTextureCount === 12
      && e179ImplementationContract.residuals.length === 7
      && e179ImplementationContract.residuals.every(
        (residual) => residual.status === 'open',
      ),
    'e179-parent-crosscheck-mismatch',
    JSON.stringify({
      priorMissingAssets,
      currentMissingAssets,
      exportAggregate: e179ScatterContract.exportAggregate,
    }),
  );
  const oldArockContract = e179ScatterContract.exportAggregate
    .arockPartialMaterialBoundary;
  return {
    ...artifactBase(
      'implementation-contract.json',
      'implementation-contract',
      'Translate E181 static evidence into bounded implementation requirements, corrected E179 boundary language, dependency order and seven open runtime residuals while keeping original-runtime behavior explicitly unclaimed.',
    ),
    binaryEvidenceReference: {
      artifact: 'tob-specials-parser-contract.json',
      peImage: parserContract.binarySummary.peImage,
      codeSpanCount: parserContract.binarySummary.codeSpanCount,
      rawAnchorCount: parserContract.binarySummary.rawAnchorCount,
      callAnchorCount: parserContract.binarySummary.callAnchorCount,
      tableImmediateCheckCount:
        parserContract.binarySummary.tableImmediateCheckCount,
      decompAnchorDocumentCount:
        parserContract.binarySummary.decompAnchorDocumentCount,
      currentWebAnchorCount:
        parserContract.binarySummary.currentWebAnchorCount,
      piFloat32: parserContract.piAndBsContract.decodedResultFloat32,
      piFloat32Hex: parserContract.piAndBsContract.decodedResultFloat32Hex,
      runtimeClaim: false,
    },
    parentCrossCheck: {
      E135: {
        path: INPUT_PINS.find(
          (pin) => pin.id === 'e135-zone-ownership-matrix',
        ).path,
        sha256: INPUT_PINS.find(
          (pin) => pin.id === 'e135-zone-ownership-matrix',
        ).sha256,
        activeInteriorZones: [120, 121, 221, 321],
        legacySplitControl: 100,
        ownershipRulePreserved: true,
        runtimeClaim: false,
      },
      E145: {
        path: INPUT_PINS.find(
          (pin) => pin.id === 'e145-closure-contract',
        ).path,
        sha256: INPUT_PINS.find(
          (pin) => pin.id === 'e145-closure-contract',
        ).sha256,
        activeWorlds: e145Contract.counts.activeWorlds,
        gates: e145Contract.counts.gates,
        directStaticBindingGates:
          e145Contract.counts.directStaticBindingGates,
        heuristicExactAnchorGates:
          e145Contract.counts.heuristicExactAnchorGates,
        unclosedDirectBindingGates:
          e145Contract.counts.unclosedDirectBindingGates,
        noEvidenceSubsetGates:
          e145Contract.counts.noEvidenceSubsetGates,
        runtimeClaim: false,
      },
      E148: {
        path: INPUT_PINS.find(
          (pin) => pin.id === 'e148-original-transform-contract',
        ).path,
        sha256: INPUT_PINS.find(
          (pin) => pin.id === 'e148-original-transform-contract',
        ).sha256,
        clientRotationAndWebglParity: true,
        productChangesAuthorized: false,
        runtimeClaim: false,
      },
      E179: {
        paths: [
          'e179-instance-matrix',
          'e179-scatter-resource-contract',
          'e179-implementation-contract',
          'e179-report',
        ].map((pinId) => {
          const pin = INPUT_PINS.find((row) => row.id === pinId);
          return { id: pin.id, path: pin.path, sha256: pin.sha256 };
        }),
        rowsChecked: e179RowsChecked,
        residualsOpen: e179ImplementationContract.residuals.length,
        runtimeClaim: false,
      },
    },
    currentWebExportGapContract: {
      modernZoneCompositions:
        exportGapMatrix.modernCompositionContract.recomputedObject,
      requiredModernZoneCompositions:
        exportGapMatrix.modernCompositionContract.requiredObject,
      excludedActiveInteriorZones:
        exportGapMatrix.modernCompositionContract.activeInteriorZones,
      exporterEnumerationBoundary: [
        'buildScatterLayout iterates MODERN_ZONE_COMPOSITIONS only',
        'active-interior rows never reach trackReferencedModel',
        'importEnvironment exports layout.models + vegetationLayout.models only',
      ],
      missingTargetIds: exportGapMatrix.exportGapSummary.missingModelIds,
      missingAssetIds: exportGapMatrix.exportGapSummary.missingAssetIds,
      missingRows: exportGapMatrix.exportGapSummary.missingExportRows,
      presentRows: exportGapMatrix.exportGapSummary.presentExportRows,
      modernUnresolvedRows: exportGapMatrix.exportGapSummary.modernUnresolvedRows,
      activeInteriorRows: exportGapMatrix.exportGapSummary.activeInteriorRows,
      inMemoryBuildProof: {
        modelCount:
          nifContract.exportAggregate.missingModelInMemoryBuilds.modelCount,
        sourceShapes:
          nifContract.exportAggregate.missingModelInMemoryBuilds.sourceShapes,
        outputShapes:
          nifContract.exportAggregate.missingModelInMemoryBuilds.outputShapes,
        vertices:
          nifContract.exportAggregate.missingModelInMemoryBuilds.vertexCount,
        triangles:
          nifContract.exportAggregate.missingModelInMemoryBuilds.triangleCount,
        notWrittenToProduct:
          nifContract.exportAggregate.inMemoryBuildsWrittenToProduct === false,
      },
      coordinatePolicy: exportGapMatrix.coordinateAndPlacementPolicy,
    },
    materialAndTextureGapContract: {
      targetUniqueDdsReferences:
        nifContract.exportAggregate.targetUniqueDdsReferences,
      exportedTextureCount:
        nifContract.exportAggregate.exportedTextureFiles,
      omittedTextureCount:
        nifContract.exportAggregate.omittedTextureReferences,
      omittedFromMissingModels:
        nifContract.exportAggregate.omittedFromSixMissingModels,
      omittedDarkSlotsFromPresentModels:
        nifContract.exportAggregate.omittedDarkSlotsFromPresentModels,
      currentExporterDrops: [
        'dark texture slot',
        'applyMode',
        'zBuffer',
        'vertexColor',
        'controllerRef',
        'alpha testFunction',
        'alpha noSorter',
      ],
      currentExporterHardcodes: {
        doubleSided: true,
      },
      currentAlphaKeys: [
        'flags',
        'threshold',
        'thresholdNormalized',
        'test',
        'blend',
        'sourceBlend',
        'destinationBlend',
      ],
      sourceAlphaRows: {
        bearFlags13036Count: 2,
        particleFlags4109Count: 1,
      },
      shapeStateCounts: {
        zBufferFlags1: 1,
        zBufferFlags3: 359,
        vertexMode2: 8,
        lightingMode1: 360,
        applyMode0: 4,
        applyMode2: 17,
        stencilPropertyCount: 0,
      },
      controllerCounts: {
        shapeUvControllers: 4,
        shapeParticleControllers: 1,
        ancestorKeyframeControllers: 1,
        serializedByCurrentExporter: 0,
      },
      correctedE179Boundary: {
        prior:
          oldArockContract.conclusion,
        priorMissingCulledShapeDdsReferences:
          oldArockContract.missingCulledShapeDdsReferences,
        corrected:
          nifContract.textureLedger.e179Correction.correctedWording,
        basis: nifContract.textureLedger.e179Correction.evidence,
      },
    },
    staticQuestionsClosedThisRound: [
      {
        id: 'E181-S01',
        finding:
          'All 64 active-interior rows and all six missing target NIFs were traced to MODERN_ZONE_COMPOSITIONS omission rather than NIF decoding or shape culling.',
      },
      {
        id: 'E181-S02',
        finding:
          'The six absent NIFs build in memory to 709 vertices and 947 triangles with 6 base textures and zero untextured skips.',
      },
      {
        id: 'E181-S03',
        finding:
          'All 360 target shapes, 21 visible candidates, 339 static app-culled shapes, material flags, alpha, z-buffer, vertex-mode and apply-mode distributions are byte-derived and frozen.',
      },
      {
        id: 'E181-S04',
        finding:
          'Target texture accounting is 26 unique DDS references = 12 present exports + 11 missing-model slots + 3 visible ge_arock dark slots; the E179 culled-dummy attribution is corrected.',
      },
      {
        id: 'E181-S05',
        finding:
          'TOB 32-byte layout, startup PI=3.1415927410125732, flags/axis/yaw composition, specials 150/100/50 table geometry and 77 missing-fourth-token quarantine are independently byte-anchored.',
      },
      {
        id: 'E181-S06',
        finding:
          'Four parsed UV controllers, one raw-only ancestor keyframe controller and one raw-only SuperSpray particle controller are enumerated without claiming runtime playback.',
      },
    ],
    residuals: [...RESIDUAL_DEFINITIONS],
    residualSummary: {
      total: RESIDUAL_DEFINITIONS.length,
      open: RESIDUAL_DEFINITIONS.filter((row) => row.status === 'open').length,
      closedThisRound: 0,
      ids: RESIDUAL_DEFINITIONS.map((row) => row.id),
    },
    implementationRequirements: [...IMPLEMENTATION_REQUIREMENTS],
    dependencyOrder: [
      {
        step: 1,
        requirementIds: ['E181-I01'],
        gate:
          'Owner-scoped active-interior resource resolution exists without modern-local folding.',
      },
      {
        step: 2,
        requirementIds: ['E181-I02', 'E181-I03'],
        gate:
          'All 26 target texture slots and NIF material states survive import/export.',
      },
      {
        step: 3,
        requirementIds: ['E181-I04', 'E181-I05', 'E181-I06'],
        gate:
          'Controllers, TOB transforms and specials parser boundaries have golden fixtures.',
      },
      {
        step: 4,
        requirementIds: ['E181-I07', 'E181-I08'],
        gate:
          'Static visibility/collision facts remain distinct from runtime capture.',
      },
      {
        step: 5,
        requirementIds: ['E181-I09'],
        gate:
          'Residual status changes only after evidence, scoped change and acceptance are linked.',
      },
    ],
    prohibitedClaims: [
      'Do not claim the six missing models are absent from original archives or failed to decode.',
      'Do not claim active-interior rows belong to modern-local coordinates or may be folded into modern scatter without original runtime evidence.',
      'Do not claim 339 static app-culled shapes prove runtime visibility, collision candidacy or material absence.',
      'Do not attribute ge_arock_1/2/3_01.dds omissions to culled dummy-shape references; they are dark slots on visible shapes.',
      'Do not claim current Web material export reaches 1:1 parity while dark, applyMode, z-buffer, vertex-color, controller, testFunction/noSorter and double-sided semantics are absent or hardcoded.',
      'Do not claim missing fourth-token specials rows have a language value; they remain C-residual-stack-not-determined.',
      'Do not claim static bit0 lifecycle anchors prove per-frame visibility or collision behavior.',
      'Do not claim E181 closed any runtime residual or reached runtime 1:1.',
    ],
    runtimeClaim: false,
  };
}

export function buildEvidenceDocument({
  rootDirectory,
  pinnedInputs,
  exportGapMatrix,
  nifContract,
  parserContract,
  implementationContract,
}) {
  const corrections = [
    {
      id: 'E181-COR-01',
      subject: 'ge_arock dark-slot ownership',
      prior:
        'E179 described ge_arock_1/2/3_01.dds omissions as culled-shape omissions.',
      corrected:
        'The three visible ge_arock_1/2/3 shapes each carry base+dark slots; _01.dds is the dark slot of the visible shape, not a culled dummy-shape reference.',
      artifactBasis: [
        'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
        'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-1.json',
        'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-2.json',
        'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-3.json',
      ],
    },
    {
      id: 'E181-COR-02',
      subject: 'six missing Web models root cause',
      prior:
        'E179 froze the six-model / fourteen-row export gap without attributing the traversal omission.',
      corrected:
        'All 64 active-interior target rows are excluded from buildScatterLayout because MODERN_ZONE_COMPOSITIONS omits z120/z121/z221/z321; all six missing NIFs decode and build in memory.',
      artifactBasis: [
        'gayax-web/src/environment-layout.js',
        'gayax-web/scripts/import-gayax-environment.js',
        'gayax-web/output/reverse-e181-map-scatter-export-gap/export-gap-matrix.json',
      ],
    },
    {
      id: 'E181-COR-03',
      subject: 'target texture accounting',
      prior:
        'E179 recorded 26 unique target DDS references against 12 exported PNGs without a full omission ledger.',
      corrected:
        '26 target DDS references decompose into 12 exported PNGs + 11 references from the six absent models + 3 dark slots on visible exported ge_arock shapes.',
      artifactBasis: [
        'gayax-web/output/reverse-e181-map-scatter-export-gap/nif-visibility-material-contract.json',
        'gayax-web/output/reverse-e179-map-scatter-residual-closure/scatter-resource-contract.json',
      ],
    },
    {
      id: 'E181-COR-04',
      subject: 'static export failure versus decode failure',
      prior:
        'A missing Web export could be misread as unsupported NIF decode or culled shapes.',
      corrected:
        'In-memory builds succeed for all six absent models with 709 vertices, 947 triangles, 6 outputs and 0 skipped untextured shapes; omission is upstream resource traversal.',
      artifactBasis: [
        'gayax-web/output/reverse-e181-map-scatter-export-gap/nif-visibility-material-contract.json',
        'gayax-web/output/reverse-e179-map-scatter-residual-closure/scatter-resource-contract.json',
      ],
    },
  ];
  const sourceInventory = {
    pinCount: pinnedInputs.length,
    uniquePinIds: new Set(pinnedInputs.map((pin) => pin.id)).size,
    uniquePinPaths: new Set(pinnedInputs.map((pin) => pin.path)).size,
    clientBinary: pinnedInputs.find((pin) => pin.id === 'client-gayax-bin'),
    rawTobFileCount: TOB_FILE_PINS.length,
    originalArchivePinCount: ORIGINAL_ARCHIVE_PINS.length,
    workspaceDataPinCount: WORKSPACE_DATA_PINS.length,
    upstreamEvidencePinCount: UPSTREAM_EVIDENCE_PINS.length,
    sourceAndDecompPinCount: SOURCE_AND_DECOMP_PINS.length,
    assetExportPinCount: ASSET_EXPORT_PINS.length,
  };
  return {
    ...artifactBase(
      'evidence.json',
      'evidence',
      'Index E181 input pins, deterministic counts, corrections, parent cross-checks and explicit non-claims for the map scatter export gap and NIF material contract.',
    ),
    evidenceGrades: {
      A: 'Pinned original TOB/GRS bytes, double-XOR-decoded specials NIF/text/DDS/PNG inventory, PE32 spans/raw anchors/direct calls, startup PI/BSS initializer, decompiled parser/loader anchors and original DDS references.',
      B: 'Pinned current Web environment export/layout/mesh/NIF parser sources, imported asset JSON/PNG pins, E135/E145/E148/E179 frozen evidence, deterministic in-memory build audit and exact-set outputs.',
      C: 'Original runtime loading, active-interior placement authority, material/render behavior, controller playback, per-frame visibility/collision timing, language stack residual and live 1:1 parity remain unobserved.',
    },
    inputPins: pinnedInputs,
    sourceInventory,
    census: {
      combinedMatrixRows: exportGapMatrix.summary.totalRows,
      modernUnresolvedRows: exportGapMatrix.summary.modernUnresolvedRows,
      nonModernType4Rows: exportGapMatrix.summary.nonModernType4Rows,
      activeInteriorRows: exportGapMatrix.exportGapSummary.activeInteriorRows,
      targetModels: exportGapMatrix.summary.targetModelCount,
      presentExportModels: exportGapMatrix.summary.webExportPresentModels,
      missingExportModels: exportGapMatrix.summary.webExportMissingModels,
      presentExportRows: exportGapMatrix.summary.webExportPresentRows,
      missingExportRows: exportGapMatrix.summary.webExportMissingRows,
      missingModelIds: exportGapMatrix.exportGapSummary.missingModelIds,
      missingAssetIds: exportGapMatrix.exportGapSummary.missingAssetIds,
      sourceZones: [120, 121, 221, 321],
      targetIds: TARGET_MODEL_PINS.map((target) => target.id),
      flagsDistribution: exportGapMatrix.summary.flagsDistribution,
      negativeBoundExtentModernRows:
        exportGapMatrix.summary.negativeBoundExtentModernRows,
      negativeBoundExtentNonModernRows:
        exportGapMatrix.summary.negativeBoundExtentNonModernRows,
      sourceBoundsOutlierRows:
        exportGapMatrix.summary.sourceBoundsOutlierRows,
    },
    nifSummary: {
      targetNifCount: nifContract.archiveContract.targetNifCount,
      targetNifAllPresent: nifContract.archiveContract.targetNifAllPresent,
      sourceShapes: nifContract.shapeAggregate.sourceShapeCount,
      visibleShapes: nifContract.shapeAggregate.visibleShapeCount,
      culledShapes: nifContract.shapeAggregate.culledShapeCount,
      collisionBranchSkippedShapes:
        nifContract.shapeAggregate.collisionBranchSkippedCount,
      flagsDistribution: nifContract.shapeAggregate.flagsDistribution,
      rawPropagateDistribution:
        nifContract.shapeAggregate.rawPropagateDistribution,
      effectivePropagateDistribution:
        nifContract.shapeAggregate.effectivePropagateDistribution,
      textureCohortDistribution:
        nifContract.shapeAggregate.textureCohortDistribution,
      zBufferFlagsDistribution:
        nifContract.shapeAggregate.zBufferFlagsDistribution,
      vertexModeDistribution:
        nifContract.shapeAggregate.vertexModeDistribution,
      applyModeDistribution:
        nifContract.shapeAggregate.applyModeDistribution,
      alphaFlagsDistribution:
        nifContract.shapeAggregate.alphaFlagsDistribution,
      stencilPropertyCount:
        nifContract.shapeAggregate.stencilPropertyCount,
      targetUniqueDdsReferences:
        nifContract.exportAggregate.targetUniqueDdsReferences,
      exportedTextureFiles:
        nifContract.exportAggregate.exportedTextureFiles,
      omittedTextureReferences:
        nifContract.exportAggregate.omittedTextureReferences,
      omittedFromSixMissingModels:
        nifContract.exportAggregate.omittedFromSixMissingModels,
      omittedDarkSlotsFromPresentModels:
        nifContract.exportAggregate.omittedDarkSlotsFromPresentModels,
      existingWebExports:
        nifContract.exportAggregate.existingWebExports,
      missingModelInMemoryBuilds:
        nifContract.exportAggregate.missingModelInMemoryBuilds,
      prospectiveAllTargets:
        nifContract.exportAggregate.prospectiveAllTargets,
      controllers: {
        totalOccurrenceCount:
          nifContract.controllerContract.totalOccurrenceCount,
        shapeUvControllerCount:
          nifContract.controllerContract.shapeUvControllerCount,
        shapeParticleControllerCount:
          nifContract.controllerContract.shapeParticleControllerCount,
        ancestorKeyframeControllerCount:
          nifContract.controllerContract.ancestorKeyframeControllerCount,
      },
    },
    parserSummary: {
      peImageBytes: parserContract.binarySummary.peImage.bytes,
      peImageSha256: parserContract.binarySummary.peImage.sha256,
      codeSpanCount: parserContract.binarySummary.codeSpanCount,
      rawAnchorCount: parserContract.binarySummary.rawAnchorCount,
      callAnchorCount: parserContract.binarySummary.callAnchorCount,
      decompAnchorDocumentCount:
        parserContract.binarySummary.decompAnchorDocumentCount,
      currentWebAnchorCount:
        parserContract.binarySummary.currentWebAnchorCount,
      piFloat32: parserContract.piAndBsContract.decodedResultFloat32,
      piFloat32Hex: parserContract.piAndBsContract.decodedResultFloat32Hex,
      bssVa: parserContract.piAndBsContract.bssTarget.va,
      tobRecordCount: parserContract.tobRecordContract.totalRecordCount,
      tobTotalBytes: parserContract.tobRecordContract.totalBytes,
      targetType4Rows: parserContract.tobRecordContract.targetType4RowCount,
      tableCapacity: parserContract.specialsTableContract.archiveTableCapacity,
      loadedFileRows: parserContract.specialsTableContract.loadedFileRows,
      emptySlots: parserContract.specialsTableContract.zeroInitializedEmptySlots,
      physicalLines: parserContract.specialsTableContract.physicalLineCount,
      dataRows: parserContract.specialsTableContract.dataRowCount,
      animationFlagCounts:
        parserContract.specialsTableContract.animationFlagCounts,
      exactLangCount:
        parserContract.specialsTableContract.exactLangIds.length,
      missingFourthTokenCount:
        parserContract.specialsTableContract.missingFourthTokenCount,
      caseOnlyMismatchIds:
        parserContract.specialsTableContract.caseOnlyMismatchIds,
      e148CrossCheckMatched: true,
    },
    implementationSummary: {
      residualsTotal: implementationContract.residualSummary.total,
      residualsOpen: implementationContract.residualSummary.open,
      residualsClosedThisRound:
        implementationContract.residualSummary.closedThisRound,
      implementationRequirementCount:
        implementationContract.implementationRequirements.length,
      staticQuestionsClosedThisRound:
        implementationContract.staticQuestionsClosedThisRound.length,
      dependencyStepCount: implementationContract.dependencyOrder.length,
      runtimeClaim: false,
    },
    corrections,
    explicitNonClaims: [
      'No runtime, network, database, service, GUI, compiler, client, server or binary execution was performed by the verifier.',
      'No product code, shared ledger, version, Git/GitHub state, upstream artifact or existing E179 output was modified.',
      'The six target models are present in original specials.grs and build in memory; they are Web export omissions only.',
      'Static appCulled flags, propagate values and visibility-bit anchors do not prove runtime visibility, collision candidacy or rendering.',
      'The 26 target DDS/PNG resources are static archive facts; their runtime binding, dark-slot blending and shader behavior are open.',
      'NiUVController parsing does not prove runtime animation; NiKeyframeController and NiParticleSystemController are raw-block-only and no exporter serialization exists.',
      'Missing fourth-token values and id 49 lnag do not establish a language flag; C stack residual remains undetermined.',
      'Current /20 coordinate mapping, modern-local scatter policy and active-interior placement are not proven original runtime authority.',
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

export function verifyArtifactInvariants({
  evidence,
  exportGapMatrix,
  nifContract,
  parserContract,
  implementationContract,
}) {
  const records = [];
  const seen = new Set();
  const check = (id, condition, detail) => {
    if (seen.has(id)) throw new E181Error('assertion-id-duplicate', id);
    seen.add(id);
    records.push({ id, passed: Boolean(condition), detail });
  };
  const documents = {
    evidence,
    exportGapMatrix,
    nifContract,
    parserContract,
    implementationContract,
  };
  const matrix = exportGapMatrix;
  const nif = nifContract;
  const parser = parserContract;
  const impl = implementationContract;
  const rows = matrix.rows;
  const modernRows = rows.filter((row) => row.group === 'modern-unresolved');
  const nonModernRows = rows.filter((row) => row.group === 'non-modern-source');
  const pins = evidence.inputPins;
  const allDocs = Object.values(documents);
  const noAbsolutePathText = stableJson(documents);

  check(
    'E181-A001-evidence-schema',
    evidence.schema === OUTPUT_SCHEMAS['evidence.json']
      && evidence.schemaVersion === 1
      && evidence.artifact === 'evidence'
      && evidence.evidenceId === 'E181'
      && evidence.round === 167
      && evidence.issue === 177
      && evidence.date === '2026-12-20'
      && evidence.generatedAt === GENERATED_AT
      && evidence.staticOnly === true
      && evidence.runtimeClaim === false,
    `${evidence.schema}/${evidence.round}/${evidence.issue}`,
  );
  check(
    'E181-A002-readonly-boundary-all-docs',
    allDocs.every((document) => (
      sameJson(document.readonlyBoundary, READONLY_BOUNDARY)
      && document.staticOnly === true
      && document.runtimeClaim === false
      && document.round === 167
      && document.issue === 177
      && sameJson(document.parentEvidenceIds, ['E179', 'E148', 'E145', 'E135'])
    )),
    'readonly-boundary',
  );
  check(
    'E181-A003-input-pin-count-and-uniqueness',
    pins.length === 52
      && new Set(pins.map((pin) => pin.id)).size === 52
      && new Set(pins.map((pin) => pin.path)).size === 52
      && pins.every((pin) => pin.matched === true && pin.bytes > 0),
    `pins=${pins.length}`,
  );
  check(
    'E181-A004-client-binary-and-raw-pins',
    pins.find((pin) => pin.id === 'client-gayax-bin')?.bytes === 4337664
      && pins.find((pin) => pin.id === 'client-gayax-bin')?.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && TOB_FILE_PINS.every((expected) => {
        const observed = pins.find((pin) => pin.id === expected.id);
        return observed?.bytes === expected.bytes
          && observed?.sha256 === expected.sha256;
      })
      && ORIGINAL_ARCHIVE_PINS.every((expected) => {
        const observed = pins.find((pin) => pin.id === expected.id);
        return observed?.bytes === expected.bytes
          && observed?.sha256 === expected.sha256;
      }),
    'client-tob-and-grs-pins',
  );
  check(
    'E181-A005-upstream-evidence-pins',
    [
      ['e135-zone-ownership-matrix', '727b12fc03a1e401faf9d398be2a5e1a3c3271cca04881f1bff87f0787849e86'],
      ['e145-closure-contract', '5c64f67025f07c1d1fc3dfade09d99558a49c442c65e15ba2f42dc08f8e46d0a'],
      ['e148-original-transform-contract', '3ae67cd62afd18e7037e7386071024e396209659e4d7de79dbbc405c2ecfa1e5'],
      ['e179-instance-matrix', 'd64bdb47d15bbda68654785b5042ebc979de5b6a9f6871a311abc88225b523a3'],
      ['e179-scatter-resource-contract', '53a285128e5e130d34ee207669a8bd323ddb708fc887f45d29a89c4e34983d8e'],
      ['e179-implementation-contract', '64e89bcd9db5eb72a6ecabefaa18dd6a961df1cffde372f1de010763f8d29786'],
      ['e179-report', '8c5db420a5f154f6bff0ba733b6b00ea02d49d8461a1b92aaf05e3908c43c6b3'],
    ].every(([id, digest]) => pins.find((pin) => pin.id === id)?.sha256 === digest),
    'upstream-evidence-pins',
  );
  check(
    'E181-A006-evidence-census',
    evidence.census.combinedMatrixRows === 72
      && evidence.census.modernUnresolvedRows === 8
      && evidence.census.nonModernType4Rows === 64
      && evidence.census.activeInteriorRows === 64
      && evidence.census.targetModels === 15
      && evidence.census.presentExportModels === 9
      && evidence.census.missingExportModels === 6
      && evidence.census.presentExportRows === 50
      && evidence.census.missingExportRows === 14
      && sameJson(evidence.census.missingModelIds, [21, 69, 70, 72, 73, 74])
      && sameJson(evidence.census.sourceZones, [120, 121, 221, 321]),
    JSON.stringify(evidence.census),
  );
  check(
    'E181-A007-source-inventory',
    evidence.sourceInventory.pinCount === 52
      && evidence.sourceInventory.uniquePinIds === 52
      && evidence.sourceInventory.uniquePinPaths === 52
      && evidence.sourceInventory.rawTobFileCount === 5
      && evidence.sourceInventory.originalArchivePinCount === 3
      && evidence.sourceInventory.workspaceDataPinCount === 3
      && evidence.sourceInventory.upstreamEvidencePinCount === 7
      && evidence.sourceInventory.sourceAndDecompPinCount === 12
      && evidence.sourceInventory.assetExportPinCount === 21
      && evidence.sourceInventory.clientBinary?.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    JSON.stringify(evidence.sourceInventory),
  );
  check(
    'E181-A008-evidence-nif-summary',
    evidence.nifSummary.targetNifCount === 15
      && evidence.nifSummary.targetNifAllPresent === true
      && evidence.nifSummary.sourceShapes === 360
      && evidence.nifSummary.visibleShapes === 21
      && evidence.nifSummary.culledShapes === 339
      && evidence.nifSummary.collisionBranchSkippedShapes === 0
      && sameMap(evidence.nifSummary.flagsDistribution, {
        132: 16,
        133: 339,
        148: 4,
        180: 1,
      })
      && sameMap(evidence.nifSummary.rawPropagateDistribution, { 2: 360 })
      && sameMap(evidence.nifSummary.effectivePropagateDistribution, {
        2: 346,
        4: 14,
      }),
    JSON.stringify(evidence.nifSummary),
  );
  check(
    'E181-A009-evidence-parser-summary',
    evidence.parserSummary.peImageBytes === 4337664
      && evidence.parserSummary.peImageSha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && evidence.parserSummary.codeSpanCount === 9
      && evidence.parserSummary.rawAnchorCount === 15
      && evidence.parserSummary.callAnchorCount === 9
      && evidence.parserSummary.decompAnchorDocumentCount === 7
      && evidence.parserSummary.currentWebAnchorCount === 14
      && evidence.parserSummary.piFloat32 === 3.1415927410125732
      && evidence.parserSummary.piFloat32Hex === '40490fdb'
      && evidence.parserSummary.bssVa === '0x008c0d24'
      && evidence.parserSummary.tobRecordCount === 1004
      && evidence.parserSummary.tobTotalBytes === 32128
      && evidence.parserSummary.tableCapacity === 150
      && evidence.parserSummary.loadedFileRows === 100
      && evidence.parserSummary.emptySlots === 50,
    JSON.stringify(evidence.parserSummary),
  );
  check(
    'E181-A010-evidence-implementation-summary',
    evidence.implementationSummary.residualsTotal === 7
      && evidence.implementationSummary.residualsOpen === 7
      && evidence.implementationSummary.residualsClosedThisRound === 0
      && evidence.implementationSummary.implementationRequirementCount === 9
      && evidence.implementationSummary.staticQuestionsClosedThisRound === 6
      && evidence.implementationSummary.dependencyStepCount === 5
      && evidence.implementationSummary.runtimeClaim === false,
    JSON.stringify(evidence.implementationSummary),
  );
  check(
    'E181-A011-corrections-exact',
    evidence.corrections.length === 4
      && sameJson(
        evidence.corrections.map((row) => row.id),
        ['E181-COR-01', 'E181-COR-02', 'E181-COR-03', 'E181-COR-04'],
      )
      && evidence.corrections[0].corrected.includes('dark slot')
      && evidence.corrections[1].corrected.includes(
        'MODERN_ZONE_COMPOSITIONS omits z120/z121/z221/z321',
      )
      && evidence.corrections[2].corrected.includes('12 exported PNGs')
      && evidence.corrections[3].corrected.includes('709 vertices, 947 triangles'),
    JSON.stringify(evidence.corrections.map((row) => row.id)),
  );
  check(
    'E181-A012-explicit-non-claims',
    evidence.explicitNonClaims.length === 8
      && evidence.explicitNonClaims.some((line) => /No runtime/u.test(line))
      && evidence.explicitNonClaims.some((line) => /Web export omissions only/u.test(line))
      && evidence.explicitNonClaims.some((line) => /C stack residual/u.test(line))
      && evidence.explicitNonClaims.some((line) => /active-interior placement/u.test(line)),
    `nonClaims=${evidence.explicitNonClaims.length}`,
  );
  check(
    'E181-A013-root-directory-policy',
    evidence.rootDirectoryPolicy.artifactsUseRepoRelativePathsOnly === true
      && evidence.rootDirectoryPolicy.temporaryAbsolutePathsRecorded === false
      && evidence.rootDirectoryPolicy.verifierExecutedFromRepoRoot === true
      && !OUTPUT_NAMES.includes(REPORT_RELATIVE_PATH),
    JSON.stringify(evidence.rootDirectoryPolicy),
  );
  check(
    'E181-A014-no-temp-or-absolute-paths',
    !noAbsolutePathText.includes('AppData')
      && !noAbsolutePathText.includes('C:\\\\Users\\\\')
      && !noAbsolutePathText.includes(path.resolve(REPO_ROOT).replaceAll('\\', '\\\\'))
      && !noAbsolutePathText.includes(path.resolve(REPO_ROOT)),
    'repo-relative-only',
  );

  check(
    'E181-A015-export-matrix-schema',
    matrix.schema === OUTPUT_SCHEMAS['export-gap-matrix.json']
      && matrix.schemaVersion === 1
      && matrix.artifact === 'export-gap-matrix'
      && matrix.generatedAt === GENERATED_AT,
    matrix.schema,
  );
  check(
    'E181-A016-root-cause-chain',
    matrix.rootCause.classification
      === 'static-export-omission-not-decode-or-shape-culling-failure'
      && matrix.rootCause.chain.length === 5
      && matrix.rootCause.chain[1].fact.includes('MODERN_ZONE_COMPOSITIONS')
      && matrix.rootCause.chain[2].fact.includes('trackReferencedModel')
      && matrix.rootCause.chain[3].fact.includes('layout.models')
      && matrix.rootCause.modernEmptySlotRowsAreSeparateCause.includes('150-slot'),
    JSON.stringify(matrix.rootCause),
  );
  check(
    'E181-A017-no-invented-modern-coordinates',
    matrix.rootCause.noModernLocalCoordinatesInventedForActiveRows === true
      && matrix.coordinateAndPlacementPolicy.modernUnresolvedRowsKeepModernLocal === true
      && matrix.coordinateAndPlacementPolicy.nonModernRowsHaveModernLocal === false
      && matrix.coordinateAndPlacementPolicy.nonModernRowsFoldIntoModernScatter === false
      && matrix.coordinateAndPlacementPolicy.generatedLandingPoints === 0,
    JSON.stringify(matrix.coordinateAndPlacementPolicy),
  );
  check(
    'E181-A018-modern-composition-required-object',
    sameJson(
      matrix.modernCompositionContract.requiredObject,
      MODERN_ZONE_COMPOSITIONS_EXPECTED,
    ),
    JSON.stringify(matrix.modernCompositionContract.requiredObject),
  );
  check(
    'E181-A019-modern-composition-drift-and-active-absence',
    sameJson(
      matrix.modernCompositionContract.recomputedObject,
      MODERN_ZONE_COMPOSITIONS_EXPECTED,
    )
      && sameJson(
        matrix.modernCompositionContract.recomputedObject,
        matrix.modernCompositionContract.requiredObject,
      )
      && sameJson(
        matrix.modernCompositionContract.activeInteriorZonesAbsent,
        [120, 121, 221, 321],
      )
      && sameJson(
        matrix.modernCompositionContract.observedCurrentWebZoneKeys,
        [199, 299, 399, 410, 499, 599],
      ),
    JSON.stringify(matrix.modernCompositionContract),
  );
  check(
    'E181-A020-coordinate-policy-boundary',
    matrix.coordinateAndPlacementPolicy.rawFloatsPreservedVerbatim === true
      && matrix.coordinateAndPlacementPolicy.outlierClippedOrRelocated === false
      && matrix.coordinateAndPlacementPolicy.clientUnitsPerWorldUnit === 20
      && matrix.coordinateAndPlacementPolicy.divisorTwentyBoundary.includes('unproven'),
    JSON.stringify(matrix.coordinateAndPlacementPolicy),
  );
  check(
    'E181-A021-matrix-summary',
    matrix.summary.totalRows === 72
      && matrix.summary.modernUnresolvedRows === 8
      && matrix.summary.nonModernType4Rows === 64
      && matrix.summary.modernScatterMemberRows === 8
      && matrix.summary.nonModernRows === 64
      && matrix.summary.nonModernModernLocalNullRows === 64
      && matrix.summary.targetModelCount === 15
      && matrix.summary.webExportPresentModels === 9
      && matrix.summary.webExportMissingModels === 6
      && matrix.summary.webExportPresentRows === 50
      && matrix.summary.webExportMissingRows === 14,
    JSON.stringify(matrix.summary),
  );
  check(
    'E181-A022-row-order-and-modern-first-eight',
    rows.length === 72
      && rows.every((row, index) => row.rowIndex === index)
      && modernRows.length === 8
      && sameJson(
        rows.slice(0, 8).map((row) => row.matrixId),
        [
          'modern:199:z100:7',
          'modern:199:z100:8',
          'modern:199:z100:9',
          'modern:199:z100:10',
          'modern:199:z100:11',
          'modern:199:z100:12',
          'modern:199:z100:13',
          'modern:199:z100:14',
        ],
      ),
    `rows=${rows.length}`,
  );
  check(
    'E181-A023-modern-row-identity-and-raw',
    sameJson(
      modernRows.map((row) => [row.recordIndex, row.id, row.flags]),
      [
        [7, 107, 0],
        [8, 106, 0],
        [9, 105, 0],
        [10, 104, 0],
        [11, 103, 0],
        [12, 102, 0],
        [13, 101, 0],
        [14, 100, 0],
      ],
    )
      && modernRows.every((row) => (
        row.sourceZoneId === 100
        && row.modernZoneId === 199
        && row.hostZoneId === 199
        && row.modernScatterMember === true
        && row.type === 4
        && row.raw.elevation === 0
        && row.raw.transformA === 0
        && row.raw.transformB === 1
      )),
    JSON.stringify(modernRows.map((row) => [row.recordIndex, row.id])),
  );
  check(
    'E181-A024-modern-negative-extent-and-bounds',
    sameJson(
      modernRows.map((row) => row.raw.boundExtent),
      [-1, -1, -1, -1, -1, -1, -1, 22410.8046875],
    )
      && modernRows.slice(0, 7).every((row) => (
        row.derivedTransform.boundExtentStatus
          === 'negative-unresolved-absolute-radius-for-culling'
        && row.modernLocal !== null
        && row.modernLocal.inModernBounds === true
        && row.inSourceBounds === true
      ))
      && modernRows[7].derivedTransform.boundExtentStatus === 'positive-radius',
    JSON.stringify(modernRows.map((row) => row.raw.boundExtent)),
  );
  check(
    'E181-A025-modern-mapped-controls',
    sameJson(matrix.modernScatterContext.mappedZ100Type4Controls, [
      { recordIndex: 3, id: 50, assetId: 'special-ge-flag' },
      { recordIndex: 5, id: 50, assetId: 'special-ge-flag' },
      { recordIndex: 6, id: 15, assetId: 'special-ge-mountain01' },
      { recordIndex: 19, id: 99, assetId: 'special-fes-castle' },
    ]),
    JSON.stringify(matrix.modernScatterContext.mappedZ100Type4Controls),
  );
  check(
    'E181-A026-modern-scatter-totals',
    sameJson(matrix.modernScatterContext.totals, {
      rawRecordCount: 6136,
      mappedRecordCount: 6126,
      unresolvedRecordCount: 8,
      outOfBoundsRecordCount: 2,
      rawType4Count: 1083,
      mappedType4Count: 1075,
      unresolvedType4Count: 8,
      outOfBoundsType4Count: 0,
    }),
    JSON.stringify(matrix.modernScatterContext.totals),
  );
  check(
    'E181-A027-modern-unresolved-io',
    sameJson(matrix.modernScatterContext.unresolvedRecordIndices, [
      7, 8, 9, 10, 11, 12, 13, 14,
    ])
      && sameJson(matrix.modernScatterContext.unresolvedIds, [
        107, 106, 105, 104, 103, 102, 101, 100,
      ])
      && sameJson(matrix.modernScatterContext.unresolvedBoundExtents, [
        -1, -1, -1, -1, -1, -1, -1, 22410.8046875,
      ]),
    JSON.stringify(matrix.modernScatterContext),
  );
  check(
    'E181-A028-non-modern-order-and-kind',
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
      && nonModernRows.every((row) => (
        row.type === 4
        && row.modernScatterMember === false
        && row.modernZoneId === null
        && row.layoutTraversal.enteredBuildScatterLayout === false
        && row.layoutTraversal.resolvedModelReference === false
      )),
    'non-modern-order-and-kind',
  );
  check(
    'E181-A029-non-modern-modern-local-null',
    nonModernRows.length === 64
      && nonModernRows.every((row) => row.modernLocal === null)
      && matrix.summary.nonModernModernLocalNullRows === 64,
    '64-null-modern-local',
  );
  for (const zoneId of [120, 121, 221, 321]) {
    const zoneRows = nonModernRows.filter((row) => row.sourceZoneId === zoneId);
    const expected = ZONE_EXPECTATIONS[zoneId];
    const suffix = zoneId - 120 === 0 ? 30 : zoneId === 121 ? 31 : zoneId === 221 ? 32 : 33;
    check(
      `E181-A0${suffix}-zone-${zoneId}-census`,
      zoneRows.length === expected.count
        && sameJson(countBy(zoneRows, (row) => row.id), expected.byId)
        && sameJson(countBy(zoneRows, (row) => row.flags), expected.flags)
        && matrix.zoneCensus.find((row) => row.sourceZoneId === zoneId)
          ?.hostZoneId === expected.hostZoneId
        && matrix.zoneCensus.find((row) => row.sourceZoneId === zoneId)
          ?.originalRuntimeResolverId === expected.originalResolver
        && matrix.zoneCensus.find((row) => row.sourceZoneId === zoneId)
          ?.currentWebResolverId === expected.currentWebResolver,
      `zone=${zoneId} rows=${zoneRows.length}`,
    );
  }
  check(
    'E181-A034-flags-distribution',
    sameJson(matrix.summary.flagsDistribution, {
      0: 46,
      2: 2,
      32769: 1,
      32770: 13,
      32771: 10,
    })
      && Object.values(matrix.summary.flagsDistribution).reduce(
        (total, count) => total + count,
        0,
      ) === 72,
    JSON.stringify(matrix.summary.flagsDistribution),
  );
  check(
    'E181-A035-target-census-join',
    matrix.targetCensus.length === 15
      && matrix.targetCensus.every((row, index) => {
        const expected = TARGET_MODEL_PINS[index];
        return row.id === expected.id
          && row.nifName === expected.nifName
          && row.assetId === expected.assetId
          && row.webExportPresent === expected.webExportPresent
          && row.recordCount === expected.recordCount
          && row.animationFlag === expected.animationFlag;
      })
      && sameJson(
        matrix.targetCensus
          .filter((row) => row.webExportPresent)
          .map((row) => row.id),
        [17, 18, 20, 22, 23, 24, 25, 26, 33],
      )
      && sameJson(
        matrix.targetCensus
          .filter((row) => !row.webExportPresent)
          .map((row) => row.id),
        [21, 69, 70, 72, 73, 74],
      ),
    'target-census-join',
  );
  check(
    'E181-A036-export-gap-summary',
    sameJson(matrix.exportGapSummary.missingModelIds, [21, 69, 70, 72, 73, 74])
      && sameJson(matrix.exportGapSummary.missingAssetIds, [
        'special-ge-bearskin02',
        'special-el-dg-obj01',
        'special-el-dg-obj02',
        'special-el-dg-obj04',
        'special-el-dg-obj05',
        'special-el-dg-obj06',
      ])
      && matrix.exportGapSummary.presentExportRows === 50
      && matrix.exportGapSummary.missingExportRows === 14
      && matrix.exportGapSummary.modernUnresolvedRows === 8
      && matrix.exportGapSummary.activeInteriorRows === 64,
    JSON.stringify(matrix.exportGapSummary),
  );
  check(
    'E181-A037-z321-outlier-verbatim',
    sameJson(
      rows.find((row) => row.sourceBoundsOutlier)?.raw,
      {
        clientWorldX: -5066319872,
        clientWorldY: 4480509952,
        elevation: -2032.0999755859375,
        transformA: 0,
        transformB: 0.32499998807907104,
        boundExtent: 1145.676513671875,
      },
    )
      && rows.find((row) => row.sourceBoundsOutlier)?.sourceZoneId === 321
      && rows.find((row) => row.sourceBoundsOutlier)?.recordIndex === 0
      && rows.find((row) => row.sourceBoundsOutlier)?.id === 69
      && rows.find((row) => row.sourceBoundsOutlier)?.inSourceBounds === false
      && rows.find((row) => row.sourceBoundsOutlier)?.modernLocal === null,
    JSON.stringify(rows.find((row) => row.sourceBoundsOutlier)?.raw),
  );
  check(
    'E181-A038-e135-ownership-preserved',
    matrix.z100Ownership.classification === 'legacy-split'
      && matrix.z100Ownership.active17 === false
      && matrix.z100Ownership.hostZoneId === '199'
      && nonModernRows.every((row) => {
        const expected = ZONE_EXPECTATIONS[row.sourceZoneId];
        return row.ownership.classification === 'active-interior'
          && row.ownership.independentPlayable === true
          && row.ownership.hostZoneId === String(expected.hostZoneId)
          && row.ownership.originalRuntimeResolverId === expected.originalResolver
          && row.ownership.currentWebResolverId === expected.currentWebResolver
          && row.ownership.matchesOriginalRuntime === false;
      }),
    JSON.stringify(matrix.zoneCensus),
  );
  check(
    'E181-A039-negative-extent-counts',
    matrix.summary.negativeBoundExtentModernRows === 7
      && matrix.summary.negativeBoundExtentNonModernRows === 0
      && rows.filter((row) => row.raw.boundExtent < 0).length === 7,
    JSON.stringify({
      modern: matrix.summary.negativeBoundExtentModernRows,
      nonModern: matrix.summary.negativeBoundExtentNonModernRows,
    }),
  );
  check(
    'E181-A040-row-raw-hex-and-source-file',
    rows.every((row) => (
      rawHexMatchesRow(row)
      && row.sourceFile === `imports/gayax-client/map/tob/z${row.sourceZoneId}.tob`
      && row.rawHex.length === 64
    )),
    '72-rawhex-rows',
  );

  check(
    'E181-A041-nif-contract-schema',
    nif.schema === OUTPUT_SCHEMAS['nif-visibility-material-contract.json']
      && nif.schemaVersion === 1
      && nif.artifact === 'nif-visibility-material-contract'
      && nif.generatedAt === GENERATED_AT,
    nif.schema,
  );
  check(
    'E181-A042-nif-archive-contract',
    nif.archiveContract.specialsEntryCount === 191
      && nif.archiveContract.specialsNifCount === 190
      && nif.archiveContract.specialsTableCount === 1
      && nif.archiveContract.ddsGrs.entryCount === 618
      && nif.archiveContract.pngGrs.entryCount === 626
      && nif.archiveContract.targetNifCount === 15
      && nif.archiveContract.targetNifAllPresent === true,
    JSON.stringify(nif.archiveContract),
  );
  check(
    'E181-A043-nif-targets-and-dds-union',
    nif.targets.length === 15
      && nif.targets.every((row, index) => (
        row.id === TARGET_MODEL_PINS[index].id
        && row.nifName === TARGET_MODEL_PINS[index].nifName
        && row.bytes === TARGET_MODEL_PINS[index].bytes
        && row.sha256 === TARGET_MODEL_PINS[index].sha256
        && row.recordCount === TARGET_MODEL_PINS[index].recordCount
      ))
      && new Set(nif.targets.flatMap((row) => row.ddsReferences)).size === 26
      && sameJson(
        new Set(nif.targets.flatMap((row) => row.ddsReferences)).size,
        nif.exportAggregate.targetUniqueDdsReferences,
      ),
    `targets=${nif.targets.length}`,
  );
  check(
    'E181-A044-shape-counts',
    nif.shapeAggregate.targetCount === 15
      && nif.shapeAggregate.sourceShapeCount === 360
      && nif.shapeAggregate.visibleShapeCount === 21
      && nif.shapeAggregate.culledShapeCount === 339
      && nif.shapeAggregate.collisionBranchSkippedCount === 0,
    JSON.stringify(nif.shapeAggregate),
  );
  check(
    'E181-A045-shape-flags',
    sameMap(nif.shapeAggregate.flagsDistribution, {
      132: 16,
      133: 339,
      148: 4,
      180: 1,
    }),
    JSON.stringify(nif.shapeAggregate.flagsDistribution),
  );
  check(
    'E181-A046-shape-propagate',
    sameMap(nif.shapeAggregate.rawPropagateDistribution, { 2: 360 })
      && sameMap(nif.shapeAggregate.effectivePropagateDistribution, {
        2: 346,
        4: 14,
      }),
    JSON.stringify({
      raw: nif.shapeAggregate.rawPropagateDistribution,
      effective: nif.shapeAggregate.effectivePropagateDistribution,
    }),
  );
  check(
    'E181-A047-shape-visibility',
    sameMap(nif.shapeAggregate.visibilityDistribution, {
      'ni-av-object-app-culled': 339,
      visible: 21,
    }),
    JSON.stringify(nif.shapeAggregate.visibilityDistribution),
  );
  check(
    'E181-A048-texture-cohorts',
    sameMap(nif.shapeAggregate.textureCohortDistribution, {
      'base-plus-dark': 8,
      'base-only': 13,
      'culled-or-untextured': 339,
    }),
    JSON.stringify(nif.shapeAggregate.textureCohortDistribution),
  );
  check(
    'E181-A049-z-buffer-contract',
    sameMap(nif.shapeAggregate.zBufferFlagsDistribution, { 1: 1, 3: 359 })
      && sameMap(nif.shapeAggregate.zBufferWriteDistribution, {
        false: 1,
        true: 359,
      }),
    JSON.stringify({
      flags: nif.shapeAggregate.zBufferFlagsDistribution,
      write: nif.shapeAggregate.zBufferWriteDistribution,
    }),
  );
  check(
    'E181-A050-vertex-apply-mode',
    sameMap(nif.shapeAggregate.vertexModeDistribution, { 0: 352, 2: 8 })
      && sameMap(nif.shapeAggregate.lightingModeDistribution, { 1: 360 })
      && sameMap(nif.shapeAggregate.applyModeDistribution, {
        0: 4,
        2: 17,
        null: 339,
      })
      && nif.shapeAggregate.stencilPropertyCount === 0,
    JSON.stringify({
      vertex: nif.shapeAggregate.vertexModeDistribution,
      lighting: nif.shapeAggregate.lightingModeDistribution,
      apply: nif.shapeAggregate.applyModeDistribution,
    }),
  );
  check(
    'E181-A051-shape-geometry-totals',
    sameJson(nif.shapeAggregate.sourceGeometry, {
      shapes: 360,
      vertices: 4251,
      triangles: 3466,
    })
      && sameJson(nif.shapeAggregate.visibleGeometry, {
        shapes: 21,
        vertices: 2619,
        triangles: 2629,
      })
      && sameJson(nif.shapeAggregate.culledGeometry, {
        shapes: 339,
        vertices: 1632,
        triangles: 837,
      }),
    JSON.stringify(nif.shapeAggregate.sourceGeometry),
  );
  check(
    'E181-A052-alpha-flags-distribution',
    sameMap(nif.shapeAggregate.alphaFlagsDistribution, {
      4109: 1,
      13036: 2,
    }),
    JSON.stringify(nif.shapeAggregate.alphaFlagsDistribution),
  );
  check(
    'E181-A053-bear-alpha-contract',
    nif.alphaAndBlendContract.bearAlphaFlags === 13036
      && nif.alphaAndBlendContract.bearThreshold === 128
      && nif.alphaAndBlendContract.bearTest === true
      && nif.alphaAndBlendContract.bearBlend === false
      && nif.alphaAndBlendContract.bearSourceBlend === 6
      && nif.alphaAndBlendContract.bearDestinationBlend === 7
      && nif.alphaAndBlendContract.bearTestFunction === 4
      && nif.alphaAndBlendContract.bearNoSorter === true,
    JSON.stringify(nif.alphaAndBlendContract),
  );
  check(
    'E181-A054-particle-alpha-contract',
    nif.alphaAndBlendContract.particleAlphaFlags === 4109
      && nif.alphaAndBlendContract.particleThreshold === 128
      && nif.alphaAndBlendContract.particleTest === false
      && nif.alphaAndBlendContract.particleBlend === true
      && nif.alphaAndBlendContract.particleSourceBlend === 6
      && nif.alphaAndBlendContract.particleDestinationBlend === 0
      && nif.alphaAndBlendContract.particleTestFunction === 4
      && nif.alphaAndBlendContract.particleNoSorter === false
      && nif.alphaAndBlendContract.particleMaterialEmissive?.[0] === 1
      && nif.alphaAndBlendContract.runtimeBlendResultProven === false,
    JSON.stringify(nif.alphaAndBlendContract),
  );
  check(
    'E181-A055-controller-counts',
    nif.controllerContract.totalOccurrenceCount === 6
      && nif.controllerContract.shapeUvControllerCount === 4
      && nif.controllerContract.shapeParticleControllerCount === 1
      && nif.controllerContract.ancestorKeyframeControllerCount === 1
      && nif.controllerContract.currentExporterSerialization === 'none'
      && nif.controllerContract.runtimeAnimationPlaybackProven === false,
    JSON.stringify(nif.controllerContract),
  );
  check(
    'E181-A056-uv-controller-census',
    sameJson(
      nif.controllerContract.shapeUvControllers.map((row) => ({
        targetId: row.targetId,
        shapeBlockIndex: row.shapeBlockIndex,
        ref: row.ref,
        dataRef: row.dataRef,
      })),
      [
        { targetId: 69, shapeBlockIndex: 6, ref: 7, dataRef: 8 },
        { targetId: 72, shapeBlockIndex: 4, ref: 5, dataRef: 6 },
        { targetId: 73, shapeBlockIndex: 4, ref: 5, dataRef: 6 },
        { targetId: 74, shapeBlockIndex: 4, ref: 5, dataRef: 6 },
      ],
    ),
    JSON.stringify(nif.controllerContract.shapeUvControllers),
  );
  check(
    'E181-A057-uv-data-values',
    nif.controllerContract.shapeUvControllers.length === 4
      && nif.controllerContract.shapeUvControllers.every((row) => (
        row.dataBlock?.keyGroupCount === 4
        && row.dataBlock?.nonEmptyKeyGroupCount === 1
        && row.dataBlock?.totalKeyCount === 2
        && row.dataBlock?.nonEmptyKeyGroups[0]?.index === 1
        && row.dataBlock?.nonEmptyKeyGroups[0]?.interpolation === 2
        && row.dataBlock?.nonEmptyKeyGroups[0]?.interpolationKind === 'quadratic'
        && sameJson(row.dataBlock?.nonEmptyKeyGroups[0]?.values, [
          [0, 0, 0, 1.0000001192092896],
          [6.6666669845581055, 1, 1.0000001192092896, 0],
        ])
      )),
    'uv-data-values',
  );
  check(
    'E181-A058-particle-controller-exact',
    nif.controllerContract.shapeParticleControllers.length === 1
      && nif.controllerContract.shapeParticleControllers[0].targetId === 33
      && nif.controllerContract.shapeParticleControllers[0].nifName
        === 'es_firecol.NIF'
      && nif.controllerContract.shapeParticleControllers[0].ref === 17
      && nif.controllerContract.shapeParticleControllers[0].blockIndex === 17
      && nif.controllerContract.shapeParticleControllers[0].shapeName
        === 'SuperSpray'
      && nif.controllerContract.shapeParticleControllers[0].rawOnly === true,
    JSON.stringify(nif.controllerContract.shapeParticleControllers),
  );
  check(
    'E181-A059-ancestor-keyframe-exact',
    nif.controllerContract.ancestorKeyframeControllers.length === 1
      && nif.controllerContract.ancestorKeyframeControllers[0].targetId === 69
      && nif.controllerContract.ancestorKeyframeControllers[0].ref === 4
      && nif.controllerContract.ancestorKeyframeControllers[0].type
        === 'NiKeyframeController'
      && nif.controllerContract.ancestorKeyframeControllers[0].ancestor?.name
        === 'Loft02'
      && nif.controllerContract.ancestorKeyframeControllers[0].rawOnly === true,
    JSON.stringify(nif.controllerContract.ancestorKeyframeControllers),
  );
  check(
    'E181-A060-existing-export-aggregate',
    sameJson(nif.exportAggregate.existingWebExports, {
      modelCount: 9,
      sourceShapes: 354,
      outputShapes: 15,
      skippedVisibilityShapes: 339,
      skippedUntexturedShapes: 0,
      vertexCount: 1963,
      triangleCount: 1736,
      meshCount: 9,
      exporterTextureCount: 12,
    }),
    JSON.stringify(nif.exportAggregate.existingWebExports),
  );
  check(
    'E181-A061-missing-build-aggregate',
    sameJson(nif.exportAggregate.missingModelInMemoryBuilds, {
      modelCount: 6,
      sourceShapes: 6,
      outputShapes: 6,
      skippedVisibilityShapes: 0,
      skippedUntexturedShapes: 0,
      vertexCount: 709,
      triangleCount: 947,
      meshCount: 6,
      exporterTextureCount: 6,
    }),
    JSON.stringify(nif.exportAggregate.missingModelInMemoryBuilds),
  );
  check(
    'E181-A062-prospective-export-aggregate',
    sameJson(nif.exportAggregate.prospectiveAllTargets, {
      modelCount: 15,
      sourceShapes: 360,
      outputShapes: 21,
      skippedVisibilityShapes: 339,
      skippedUntexturedShapes: 0,
      vertexCount: 2672,
      triangleCount: 2683,
      meshCount: 15,
      exporterTextureCount: 18,
    }),
    JSON.stringify(nif.exportAggregate.prospectiveAllTargets),
  );
  check(
    'E181-A063-existing-export-model-metrics',
    sameJson(
      nif.targetExports.map((row) => ({
        id: row.id,
        vertices: row.packageAudit.vertexCount,
        triangles: row.packageAudit.triangleCount,
        textures: row.packageAudit.textureCount,
        outputShapes: row.packageAudit.outputShapes,
        skipped: row.packageAudit.skippedVisibilityShapes,
      })),
      [
        { id: 17, vertices: 1042, triangles: 762, textures: 3, outputShapes: 6, skipped: 317 },
        { id: 18, vertices: 33, triangles: 56, textures: 1, outputShapes: 1, skipped: 4 },
        { id: 20, vertices: 18, triangles: 16, textures: 1, outputShapes: 1, skipped: 0 },
        { id: 22, vertices: 156, triangles: 230, textures: 1, outputShapes: 1, skipped: 0 },
        { id: 23, vertices: 180, triangles: 266, textures: 1, outputShapes: 1, skipped: 0 },
        { id: 24, vertices: 67, triangles: 88, textures: 1, outputShapes: 1, skipped: 4 },
        { id: 25, vertices: 43, triangles: 56, textures: 1, outputShapes: 1, skipped: 8 },
        { id: 26, vertices: 81, triangles: 88, textures: 1, outputShapes: 1, skipped: 6 },
        { id: 33, vertices: 343, triangles: 174, textures: 2, outputShapes: 2, skipped: 0 },
      ],
    ),
    JSON.stringify(nif.targetExports.map((row) => row.id)),
  );
  check(
    'E181-A064-missing-export-model-metrics',
    sameJson(
      nif.missingModelInMemoryBuilds.map((row) => ({
        id: row.id,
        vertices: row.packageAudit.vertexCount,
        triangles: row.packageAudit.triangleCount,
        textures: row.packageAudit.textures,
      })),
      [
        { id: 21, vertices: 18, triangles: 16, textures: ['ge_bearskin02_00.png'] },
        { id: 69, vertices: 169, triangles: 272, textures: ['el_dg_obj01_00.png'] },
        { id: 70, vertices: 184, triangles: 149, textures: ['el_dg_obj02_00.png'] },
        { id: 72, vertices: 124, triangles: 190, textures: ['el_dg_obj04_00.png'] },
        { id: 73, vertices: 107, triangles: 158, textures: ['el_dg_obj05_00.png'] },
        { id: 74, vertices: 107, triangles: 162, textures: ['el_dg_obj06_00.png'] },
      ],
    ),
    JSON.stringify(nif.missingModelInMemoryBuilds.map((row) => row.id)),
  );
  check(
    'E181-A065-target-zone-record-join',
    nif.targets.every((target) => {
      const census = matrix.targetCensus.find((row) => row.id === target.id);
      const joinedRows = nonModernRows.filter((row) => row.id === target.id);
      return census
        && census.recordCount === target.recordCount
        && census.recordCount === joinedRows.length
        && sameJson(
          census.recordsByZone,
          countBy(joinedRows, (row) => row.sourceZoneId),
        )
        && target.shapes.length > 0
        && target.recordCount === joinedRows.length;
    }),
    'target-zone-record-join',
  );
  check(
    'E181-A066-texture-reference-counts',
    nif.exportAggregate.targetUniqueDdsReferences === 26
      && nif.exportAggregate.exportedTextureFiles === 12
      && nif.exportAggregate.omittedTextureReferences === 14
      && nif.exportAggregate.omittedFromSixMissingModels === 11
      && nif.exportAggregate.omittedDarkSlotsFromPresentModels === 3
      && nif.textureLedger.targetDdsReferences.length === 26
      && nif.textureLedger.omittedTextureReferences.length === 14,
    JSON.stringify(nif.exportAggregate),
  );
  check(
    'E181-A067-exported-texture-files-exact',
    sameJson(nif.textureLedger.exportedTextureFiles, [
      'es_firecol_00.png',
      'es_firecol_01.png',
      'ge_arock_1_00.png',
      'ge_arock_2_00.png',
      'ge_arock_3_00.png',
      'ge_bearskin_00.png',
      'ge_head_00.png',
      'ge_head_01.png',
      'ge_head_02.png',
      'ge_horn_00.png',
      'ge_lionskin02_00.png',
      'ge_wolfskin02_00.png',
    ])
      && new Set(nif.textureLedger.exportedTextureFiles).size === 12,
    JSON.stringify(nif.textureLedger.exportedTextureFiles),
  );
  check(
    'E181-A068-omitted-texture-ledger',
    nif.textureLedger.omittedTextureLedger.length === 14
      && nif.textureLedger.omittedTextureLedger.filter(
        (row) => row.classification === 'missing-model-slot',
      ).length === 11
      && nif.textureLedger.omittedTextureLedger.filter(
        (row) => row.classification === 'present-model-dark-slot',
      ).length === 3
      && nif.textureLedger.omittedTextureLedger.every((row) => (
        row.archiveDdsPresent === true
        && row.archivePngPresent === true
        && row.expectedPngName === row.ddsReference.replace(/\.dds$/u, '.png')
      )),
    JSON.stringify(nif.textureLedger.omittedTextureLedger.map((row) => row.ddsReference)),
  );
  check(
    'E181-A069-omitted-missing-model-textures',
    sameJson(
      nif.textureLedger.omittedTextureLedger
        .filter((row) => row.classification === 'missing-model-slot')
        .map((row) => [row.targetId, row.ddsReference, row.slots.join('+')]),
      [
        [69, 'el_dg_obj01_00.dds', 'base'],
        [69, 'el_dg_obj01_01.dds', 'dark'],
        [70, 'el_dg_obj02_00.dds', 'base'],
        [70, 'el_dg_obj02_01.dds', 'dark'],
        [72, 'el_dg_obj04_00.dds', 'base'],
        [72, 'el_dg_obj04_01.dds', 'dark'],
        [73, 'el_dg_obj05_00.dds', 'base'],
        [73, 'el_dg_obj05_01.dds', 'dark'],
        [74, 'el_dg_obj06_00.dds', 'base'],
        [74, 'el_dg_obj06_01.dds', 'dark'],
        [21, 'ge_bearskin02_00.dds', 'base'],
      ],
    ),
    '11-missing-model-textures',
  );
  check(
    'E181-A070-visible-arock-dark-slots',
    sameJson(
      nif.textureLedger.omittedTextureLedger
        .filter((row) => row.classification === 'present-model-dark-slot')
        .map((row) => ({
          dds: row.ddsReference,
          targetId: row.targetId,
          visibility: row.visibility,
          slots: row.slots,
          exportPresent: row.targetWebExportPresent,
        })),
      [
        {
          dds: 'ge_arock_1_01.dds',
          targetId: 24,
          visibility: 'visible',
          slots: ['dark'],
          exportPresent: true,
        },
        {
          dds: 'ge_arock_2_01.dds',
          targetId: 25,
          visibility: 'visible',
          slots: ['dark'],
          exportPresent: true,
        },
        {
          dds: 'ge_arock_3_01.dds',
          targetId: 26,
          visibility: 'visible',
          slots: ['dark'],
          exportPresent: true,
        },
      ],
    ),
    'arock-dark-slot-correction',
  );
  check(
    'E181-A071-e179-correction-wording',
    nif.textureLedger.e179Correction.correctedWording.includes(
      'visible ge_arock_1/2/3 shapes carry base+dark slots',
    )
      && nif.textureLedger.e179Correction.correctedWording.includes(
        'not culled dummy-shape references',
      ),
    nif.textureLedger.e179Correction.correctedWording,
  );
  check(
    'E181-A072-in-memory-build-textures',
    nif.missingModelInMemoryBuilds.length === 6
      && nif.missingModelInMemoryBuilds.every((row) => (
        row.inMemoryBuildStatus === 'success'
        && row.inMemoryBuild.textureCount === 1
        && row.packageAudit.skippedUntexturedShapes === 0
      ))
      && new Set(
        nif.missingModelInMemoryBuilds.flatMap((row) => row.packageAudit.textures),
      ).size === 6,
    'six-base-textures',
  );
  check(
    'E181-A073-material-serialization-audit',
    [...nif.targetExports, ...nif.missingModelInMemoryBuilds].every((row) => (
      row.packageAudit.materialSerializationAudit.selectedSlotPolicy
        === 'base-slot-if-present-else-first-png-slot'
      && row.packageAudit.materialSerializationAudit.baseSlotUvSetHonored
        === true
      && row.packageAudit.materialSerializationAudit.doubleSidedHardcodedTrue
        === true
      && row.packageAudit.materialSerializationAudit.alphaSubsetMatchedAllVisibleShapes
        === true
      && row.packageAudit.materialSerializationAudit.forbiddenSerializedKeysFound
        .length === 0
      && sameJson(
        row.packageAudit.materialSerializationAudit.alphaDroppedKeys,
        ['testFunction', 'noSorter'],
      )
    )),
    'material-serialization-audit',
  );
  check(
    'E181-A074-runtime-material-boundary',
    sameJson(nif.runtimeMaterialBoundary, {
      originalClientMaterialRendererObserved: false,
      originalClientControllerRuntimeObserved: false,
      originalClientVisibilityRuntimeObserved: false,
      originalClientCollisionRuntimeObserved: false,
      staticShapeFactsOnly: true,
      currentExporterParityProven: false,
    })
      && nif.exportAggregate.runtimeVisibilityProven === false
      && nif.exportAggregate.inMemoryBuildsWrittenToProduct === false,
    JSON.stringify(nif.runtimeMaterialBoundary),
  );
  check(
    'E181-A075-nif-export-status-census',
    sameJson(
      nif.targetExports.map((row) => row.id),
      [17, 18, 20, 22, 23, 24, 25, 26, 33],
    )
      && sameJson(
        nif.missingModelInMemoryBuilds.map((row) => row.id),
        [21, 69, 70, 72, 73, 74],
      )
      && nif.targetExports.every((row) => (
        row.webExportStatus === 'web-environment-export-present'
      ))
      && nif.missingModelInMemoryBuilds.every((row) => (
        row.webExportStatus === 'web-environment-export-missing'
        && row.decodeStatus === 'decoded-directly-from-original-specials-grs'
      )),
    'nif-export-status-census',
  );

  check(
    'E181-A076-parser-schema',
    parser.schema === OUTPUT_SCHEMAS['tob-specials-parser-contract.json']
      && parser.schemaVersion === 1
      && parser.artifact === 'tob-specials-parser-contract'
      && parser.generatedAt === GENERATED_AT,
    parser.schema,
  );
  check(
    'E181-A077-parser-binary-summary-counts',
    parser.binarySummary.codeSpanCount === 9
      && parser.binarySummary.rawAnchorCount === 15
      && parser.binarySummary.callAnchorCount === 9
      && parser.binarySummary.tableImmediateCheckCount === 2
      && parser.binarySummary.decompAnchorDocumentCount === 7
      && parser.binarySummary.currentWebAnchorCount === 14
      && parser.binarySummary.exporterAbsentPatternCount === 7,
    JSON.stringify(parser.binarySummary),
  );
  check(
    'E181-A078-parser-pe32-identity',
    parser.binarySummary.peImage.bytes === 4337664
      && parser.binarySummary.peImage.sha256
        === '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a'
      && parser.binarySummary.peImage.machine === '0x0000014c'
      && parser.binarySummary.peImage.sectionCount === 5
      && parser.binarySummary.peImage.optionalMagic === '0x0000010b'
      && parser.binarySummary.peImage.entryPointVa === '0x00595bd0'
      && parser.binarySummary.peImage.imageBase === '0x00400000',
    JSON.stringify(parser.binarySummary.peImage),
  );
  check(
    'E181-A079-parser-anchor-arrays-complete',
    parser.binaryAndSourceContract.codeSpans.every((row) => row.matched)
      && parser.binaryAndSourceContract.rawAnchors.every((row) => row.matched)
      && parser.binaryAndSourceContract.callAnchors.every((row) => row.matched)
      && parser.binaryAndSourceContract.tableImmediateChecks.every((row) => row.matched)
      && parser.binaryAndSourceContract.decompAnchors.every((row) => row.matched)
      && parser.binaryAndSourceContract.currentWebAnchors.every((row) => row.matched)
      && parser.binaryAndSourceContract.exporterAbsence.every((row) => row.absent),
    'all-anchor-rows-matched',
  );
  check(
    'E181-A080-pi-bss-contract',
    parser.piAndBsContract.initializer.bytesHex
      === 'dd05d0da6700d9e8d9f3d80dc8da6700d91d240d8c00c390'
      && parser.piAndBsContract.decodedResultFloat32 === 3.1415927410125732
      && parser.piAndBsContract.decodedResultFloat32Hex === '40490fdb'
      && parser.piAndBsContract.bssTarget.va === '0x008c0d24'
      && parser.piAndBsContract.bssTarget.fileBacked === false
      && parser.piAndBsContract.bssTarget.zeroInitialized === true
      && parser.piAndBsContract.e148CrossCheckMatched === true,
    JSON.stringify(parser.piAndBsContract),
  );
  check(
    'E181-A081-e148-crosscheck',
    parser.parentCrossCheck.e148Matched === true
      && sameJson(parser.parentCrossCheck.e148RouteIds, [
        'RR-06',
        'RR-07',
        'RR-02',
      ])
      && parser.parentCrossCheck.e179Rows === 72
      && parser.parentCrossCheck.e179RootCause
        === 'static-export-omission-not-decode-or-shape-culling-failure',
    JSON.stringify(parser.parentCrossCheck),
  );
  check(
    'E181-A082-tob-zone-census',
    parser.tobRecordContract.totalRecordCount === 1004
      && parser.tobRecordContract.totalBytes === 32128
      && sameJson(
        parser.tobRecordContract.zones.map((row) => [
          row.zoneId,
          row.bytes,
          row.recordCount,
          row.type4Count,
        ]),
        [
          [100, 640, 20, 12],
          [120, 13952, 436, 17],
          [121, 6528, 204, 24],
          [221, 4064, 127, 13],
          [321, 6944, 217, 10],
        ],
      ),
    JSON.stringify(parser.tobRecordContract.zones),
  );
  check(
    'E181-A083-tob-field-offsets',
    sameJson(parser.tobRecordContract.fieldOffsets, [
      { field: 'type', offset: 0, widthBytes: 4, encoding: 'uint32le' },
      { field: 'id', offset: 4, widthBytes: 2, encoding: 'uint16le' },
      { field: 'flags', offset: 6, widthBytes: 2, encoding: 'uint16le' },
      { field: 'clientWorldX', offset: 8, widthBytes: 4, encoding: 'float32le' },
      { field: 'clientWorldY', offset: 12, widthBytes: 4, encoding: 'float32le' },
      { field: 'elevation', offset: 16, widthBytes: 4, encoding: 'float32le' },
      { field: 'transformA', offset: 20, widthBytes: 4, encoding: 'float32le' },
      { field: 'transformB', offset: 24, widthBytes: 4, encoding: 'float32le' },
      { field: 'boundExtent', offset: 28, widthBytes: 4, encoding: 'float32le' },
    ]),
    JSON.stringify(parser.tobRecordContract.fieldOffsets),
  );
  check(
    'E181-A084-transform-contract',
    parser.tobRecordContract.transformContract.scale.includes('abs(transformB)')
      && parser.tobRecordContract.transformContract.flagsZero.includes('transformA')
      && parser.tobRecordContract.transformContract.flagsNonzero.axis.includes('bit15')
      && parser.tobRecordContract.transformContract.flagsNonzero.composition
        === 'Rclient = Ryaw * Raxis (row-major)'
      && parser.tobRecordContract.transformContract.flagsNonzero.otherFlagBits
        === 'unverified'
      && parser.tobRecordContract.transformContract.windowing
        === 'client-to-webgl axis exchange [0,6,3,2,8,5,1,7,4]'
      && parser.tobRecordContract.transformContract.piSource.float32Hex
        === '40490fdb'
      && parser.tobRecordContract.transformContract.otherFlagBitsVerified
        === false
      && parser.tobRecordContract.transformContract.runtimeInstallTransformProven
        === false,
    JSON.stringify(parser.tobRecordContract.transformContract),
  );
  check(
    'E181-A085-critical-transform-calls',
    parser.tobRecordContract.transformContract.criticalCalls.length === 7
      && sameJson(
        parser.tobRecordContract.transformContract.criticalCalls.map((row) => [
          row.site,
          row.resolvedTarget,
        ]),
        [
          ['0x00582efa', '0x005baf50'],
          ['0x00582f35', '0x005baed0'],
          ['0x00582f45', '0x005bae90'],
          ['0x00582f55', '0x005baf10'],
          ['0x00582f68', '0x005bb1f0'],
          ['0x0056f2c5', '0x00582ed0'],
          ['0x0056f63b', '0x00582ed0'],
        ],
      ),
    JSON.stringify(parser.tobRecordContract.transformContract.criticalCalls),
  );
  check(
    'E181-A086-outlier-and-raw-preservation',
    parser.tobRecordContract.sourceBoundsOutlier?.raw.clientWorldX
      === -5066319872
      && parser.tobRecordContract.sourceBoundsOutlier?.raw.clientWorldY
        === 4480509952
      && parser.tobRecordContract.sourceBoundsOutlier?.raw.elevation
        === -2032.0999755859375
      && parser.tobRecordContract.rawFloatPreservation.verbatim === true
      && parser.tobRecordContract.rawFloatPreservation.clipped === false
      && parser.tobRecordContract.rawFloatPreservation.relocated === false
      && parser.tobRecordContract.rawFloatPreservation.generatedLandingPoints
        === 0,
    JSON.stringify(parser.tobRecordContract.rawFloatPreservation),
  );
  check(
    'E181-A087-specials-table-geometry',
    parser.specialsTableContract.archiveTableCapacity === 150
      && parser.specialsTableContract.loadedFileRows === 100
      && parser.specialsTableContract.zeroInitializedEmptySlots === 50
      && parser.specialsTableContract.objectRelativeOffset === '0x00007de4'
      && parser.specialsTableContract.entryStrideBytes === 12
      && parser.specialsTableContract.physicalLineCount === 101
      && parser.specialsTableContract.dataRowCount === 100
      && parser.specialsTableContract.lineEnding === 'CRLF'
      && parser.specialsTableContract.endsWithNewline === false
      && sameJson(parser.specialsTableContract.commentLine, {
        line: 101,
        text: '#',
      }),
    JSON.stringify(parser.specialsTableContract),
  );
  check(
    'E181-A088-specials-bytes-and-animation',
    parser.specialsTableContract.importedBytesMatchDecodedArchive === true
      && parser.specialsTableContract.importedBytes === 2706
      && parser.specialsTableContract.importedSha256
        === 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236'
      && parser.specialsTableContract.decodedArchiveBytes === 2706
      && parser.specialsTableContract.decodedArchiveSha256
        === 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236'
      && sameMap(parser.specialsTableContract.animationFlagCounts, {
        ani: 8,
        noani: 92,
      }),
    JSON.stringify(parser.specialsTableContract.animationFlagCounts),
  );
  check(
    'E181-A089-language-residual-contract',
    parser.specialsTableContract.exactLangIds.length === 22
      && sameJson(parser.specialsTableContract.nonMatchingFourthTokens, [
        { id: 49, token: 'lnag' },
      ])
      && parser.specialsTableContract.missingFourthTokenCount === 77
      && parser.specialsTableContract.allTargetRowsMissingFourthToken === true
      && parser.specialsTableContract.targetRows.length === 15
      && parser.specialsTableContract.targetRows.every((row) => (
        row.fourthToken === null
        && row.languageFlag === null
        && row.languageFlagStatus === 'C-residual-stack-not-determined'
      )),
    JSON.stringify({
      lang: parser.specialsTableContract.exactLangIds.length,
      missing: parser.specialsTableContract.missingFourthTokenCount,
    }),
  );
  check(
    'E181-A090-case-matching-contract',
    parser.specialsTableContract.exactCaseMatchCount === 94
      && parser.specialsTableContract.caseInsensitiveMatchCount === 100
      && sameJson(parser.specialsTableContract.caseOnlyMismatchIds, [
        0, 1, 2, 3, 50, 85,
      ])
      && parser.specialsTableContract.targetRows.every((row) => (
        row.archiveName === `/${row.nifName}`
        && row.animationFlag === (
          [33, 69, 72, 73, 74].includes(row.id) ? 'ani' : 'noani'
        )
      )),
    JSON.stringify(parser.specialsTableContract.caseOnlyMismatchIds),
  );
  check(
    'E181-A091-parser-boundary-and-table-anchors',
    parser.specialsTableContract.parserBoundary.sscanfFormat === '%d %s %s %s'
      && parser.specialsTableContract.parserBoundary.aniComparisonLength === 3
      && parser.specialsTableContract.parserBoundary.langComparisonLength === 4
      && parser.specialsTableContract.parserBoundary.notClearedPerIteration
        .join(',') === 'local_468,local_434'
      && parser.specialsTableContract.parserBoundary
        .explicitBlankResetSitesForFourthTokenBuffer === 0
      && parser.tableCapacityAnchor.length === 2
      && parser.tableCapacityAnchor.every((row) => (
        row.matched
        && row.objectRelativeOffset === '0x00007de4'
        && row.capacity === 150
      )),
    JSON.stringify(parser.specialsTableContract.parserBoundary),
  );
  check(
    'E181-A092-static-lifecycle-and-runtime-boundary',
    parser.staticVisibilityLifecycle.collectorTestsBit0.rawAnchor?.matched === true
      && parser.staticVisibilityLifecycle.collisionSetters.every(
        (row) => row?.matched === true,
      )
      && parser.staticVisibilityLifecycle.budgetedLoaderLifecycle.clearBeforeTransform
        ?.matched === true
      && parser.staticVisibilityLifecycle.budgetedLoaderLifecycle.testAfterInstall
        ?.matched === true
      && parser.staticVisibilityLifecycle.budgetedLoaderLifecycle.clearAfterTest
        ?.matched === true
      && parser.staticVisibilityLifecycle.allLoaderLifecycle.testAfterInstall
        ?.matched === true
      && parser.staticVisibilityLifecycle.worldClearsBit0?.matched === true
      && parser.runtimeBoundary.originalLoaderRuntimeObserved === false
      && parser.runtimeBoundary.perFrameVisibilityTimingObserved === false
      && parser.runtimeBoundary.collisionConsumerRuntimeObserved === false
      && parser.runtimeBoundary.finalInstallTransformRuntimeProven === false,
    JSON.stringify(parser.runtimeBoundary),
  );

  check(
    'E181-A093-implementation-schema',
    impl.schema === OUTPUT_SCHEMAS['implementation-contract.json']
      && impl.schemaVersion === 1
      && impl.artifact === 'implementation-contract'
      && impl.generatedAt === GENERATED_AT
      && impl.runtimeClaim === false,
    impl.schema,
  );
  check(
    'E181-A094-binary-evidence-reference',
    impl.binaryEvidenceReference.peImage.bytes === 4337664
      && impl.binaryEvidenceReference.codeSpanCount === 9
      && impl.binaryEvidenceReference.rawAnchorCount === 15
      && impl.binaryEvidenceReference.callAnchorCount === 9
      && impl.binaryEvidenceReference.tableImmediateCheckCount === 2
      && impl.binaryEvidenceReference.decompAnchorDocumentCount === 7
      && impl.binaryEvidenceReference.currentWebAnchorCount === 14
      && impl.binaryEvidenceReference.piFloat32 === 3.1415927410125732
      && impl.binaryEvidenceReference.piFloat32Hex === '40490fdb',
    JSON.stringify(impl.binaryEvidenceReference),
  );
  check(
    'E181-A095-parent-e135-e145-crosscheck',
    sameJson(impl.parentCrossCheck.E135.activeInteriorZones, [
      120, 121, 221, 321,
    ])
      && impl.parentCrossCheck.E135.legacySplitControl === 100
      && impl.parentCrossCheck.E135.ownershipRulePreserved === true
      && impl.parentCrossCheck.E145.activeWorlds === 17
      && impl.parentCrossCheck.E145.gates === 36
      && impl.parentCrossCheck.E145.directStaticBindingGates === 4
      && impl.parentCrossCheck.E145.heuristicExactAnchorGates === 6
      && impl.parentCrossCheck.E145.unclosedDirectBindingGates === 32
      && impl.parentCrossCheck.E145.noEvidenceSubsetGates === 26,
    JSON.stringify(impl.parentCrossCheck),
  );
  check(
    'E181-A096-parent-e148-e179-crosscheck',
    impl.parentCrossCheck.E148.clientRotationAndWebglParity === true
      && impl.parentCrossCheck.E148.productChangesAuthorized === false
      && impl.parentCrossCheck.E179.rowsChecked === 72
      && impl.parentCrossCheck.E179.residualsOpen === 7
      && impl.parentCrossCheck.E179.paths.length === 4
      && impl.parentCrossCheck.E179.paths.every((row) => row.sha256.length === 64),
    JSON.stringify(impl.parentCrossCheck.E179),
  );
  check(
    'E181-A097-current-web-export-gap-contract',
    sameJson(
      impl.currentWebExportGapContract.requiredModernZoneCompositions,
      MODERN_ZONE_COMPOSITIONS_EXPECTED,
    )
      && sameJson(
        impl.currentWebExportGapContract.excludedActiveInteriorZones,
        [120, 121, 221, 321],
      )
      && sameJson(
        impl.currentWebExportGapContract.missingTargetIds,
        [21, 69, 70, 72, 73, 74],
      )
      && impl.currentWebExportGapContract.missingRows === 14
      && impl.currentWebExportGapContract.presentRows === 50
      && impl.currentWebExportGapContract.modernUnresolvedRows === 8
      && impl.currentWebExportGapContract.activeInteriorRows === 64
      && sameJson(impl.currentWebExportGapContract.inMemoryBuildProof, {
        modelCount: 6,
        sourceShapes: 6,
        outputShapes: 6,
        vertices: 709,
        triangles: 947,
        notWrittenToProduct: true,
      }),
    JSON.stringify(impl.currentWebExportGapContract),
  );
  check(
    'E181-A098-material-gap-contract',
    impl.materialAndTextureGapContract.targetUniqueDdsReferences === 26
      && impl.materialAndTextureGapContract.exportedTextureCount === 12
      && impl.materialAndTextureGapContract.omittedTextureCount === 14
      && impl.materialAndTextureGapContract.omittedFromMissingModels === 11
      && impl.materialAndTextureGapContract.omittedDarkSlotsFromPresentModels === 3
      && sameJson(impl.materialAndTextureGapContract.currentExporterDrops, [
        'dark texture slot',
        'applyMode',
        'zBuffer',
        'vertexColor',
        'controllerRef',
        'alpha testFunction',
        'alpha noSorter',
      ])
      && impl.materialAndTextureGapContract.currentExporterHardcodes.doubleSided
        === true
      && impl.materialAndTextureGapContract.correctedE179Boundary.corrected
        === nif.textureLedger.e179Correction.correctedWording
      && impl.materialAndTextureGapContract.controllerCounts.serializedByCurrentExporter
        === 0,
    JSON.stringify(impl.materialAndTextureGapContract),
  );
  check(
    'E181-A099-static-findings-dependencies-prohibitions',
    impl.staticQuestionsClosedThisRound.length === 6
      && impl.dependencyOrder.length === 5
      && impl.dependencyOrder.every((row, index) => row.step === index + 1)
      && impl.staticQuestionsClosedThisRound.every((row) => (
        typeof row.finding === 'string' && row.finding.length > 60
      ))
      && impl.prohibitedClaims.length === 8
      && impl.prohibitedClaims.some((line) => line.includes('dark slots'))
      && impl.prohibitedClaims.some((line) => line.includes('runtime 1:1')),
    `findings=${impl.staticQuestionsClosedThisRound.length} deps=${impl.dependencyOrder.length} prohibited=${impl.prohibitedClaims.length}`,
  );
  check(
    'E181-A100-residual-and-requirement-status',
    sameJson(impl.residuals.map((row) => row.id), [
      'E181-R01',
      'E181-R02',
      'E181-R03',
      'E181-R04',
      'E181-R05',
      'E181-R06',
      'E181-R07',
    ])
      && impl.residuals.every((row, index) => (
        row.id === `E181-R0${index + 1}`
        && row.status === 'open'
        && Array.isArray(row.requiredEvidence)
        && row.requiredEvidence.length === 2
      ))
      && sameJson(impl.residualSummary, {
        total: 7,
        open: 7,
        closedThisRound: 0,
        ids: [
          'E181-R01',
          'E181-R02',
          'E181-R03',
          'E181-R04',
          'E181-R05',
          'E181-R06',
          'E181-R07',
        ],
      })
      && impl.implementationRequirements.length === 9
      && impl.implementationRequirements.every((row, index) => (
        row.id === `E181-I0${index + 1}`
        && row.status === 'required-before-runtime-closure'
        && row.requirement.length > 40
        && row.acceptance.length > 40
      )),
    `residuals=${impl.residuals.length} requirements=${impl.implementationRequirements.length}`,
  );

  const failures = records.filter((record) => !record.passed);
  if (failures.length > 0) {
    throw new E181Error('artifact-invariant-failed', JSON.stringify(failures));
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
      sourceShapes: nif.shapeAggregate.sourceShapeCount,
      visibleShapes: nif.shapeAggregate.visibleShapeCount,
      culledShapes: nif.shapeAggregate.culledShapeCount,
      targetDdsReferences: nif.exportAggregate.targetUniqueDdsReferences,
      exportedTextureFiles: nif.exportAggregate.exportedTextureFiles,
      omittedTextureReferences: nif.exportAggregate.omittedTextureReferences,
      residualCount: impl.residuals.length,
      runtimeOpenCount: impl.residuals.filter(
        (row) => row.status === 'open',
      ).length,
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
      'Bind the five non-manifest E181 artifacts by byte length, physical line count and SHA-256 while excluding the manifest hash from itself.',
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
  const context = loadE181InputContext(rootDirectory);
  const exportGapMatrix = buildExportGapMatrix({
    env: context.env,
    e135Matrix: context.e135Matrix,
    tobByZone: context.tobByZone,
    specialsTable: context.specialsTable,
    modernZoneCompositions: context.modernZoneCompositions,
  });
  const nifContract = buildNifVisibilityMaterialContract({
    env: context.env,
    grs: context.grs,
    buffersByPath: context.buffersByPath,
    targetCensus: exportGapMatrix.targetCensus,
  });
  const parserContract = buildTobSpecialsParserContract({
    binaryContract: context.binaryContract,
    grs: context.grs,
    tobByZone: context.tobByZone,
    specialsTextBuffer: context.specialsTextBuffer,
    decodedSpecialsFile: context.decodedSpecialsFile,
    decodedSpecialsText: context.decodedSpecialsText,
    specialsTable: context.specialsTable,
    exportGapMatrix,
    e148Contract: context.e148Contract,
  });
  const implementationContract = buildImplementationContract({
    exportGapMatrix,
    nifContract,
    parserContract,
    e135Matrix: context.e135Matrix,
    e145Contract: context.e145Contract,
    e148Contract: context.e148Contract,
    e179InstanceMatrix: context.e179InstanceMatrix,
    e179ScatterContract: context.e179ScatterContract,
    e179ImplementationContract: context.e179ImplementationContract,
  });
  const evidence = buildEvidenceDocument({
    rootDirectory,
    pinnedInputs: context.pins,
    exportGapMatrix,
    nifContract,
    parserContract,
    implementationContract,
  });
  const invariants = verifyArtifactInvariants({
    evidence,
    exportGapMatrix,
    nifContract,
    parserContract,
    implementationContract,
  });
  const contentDocuments = {
    'evidence.json': evidence,
    'export-gap-matrix.json': exportGapMatrix,
    'nif-visibility-material-contract.json': nifContract,
    'tob-specials-parser-contract.json': parserContract,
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
    inputPins: context.pins,
    derived: {
      matrixRows: exportGapMatrix.rows.length,
      targetModels: nifContract.targets.length,
      missingModels: nifContract.missingModelInMemoryBuilds.length,
      shapeCount: nifContract.shapeAggregate.sourceShapeCount,
      ddsReferences:
        nifContract.exportAggregate.targetUniqueDdsReferences,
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
    throw new E181Error(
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
    throw new E181Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E181Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E181Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E181Error(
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
    throw new E181Error('output-content-mismatch', JSON.stringify(mismatches));
  }
  return {
    checked: entries.length,
    matched: entries.length,
    entries,
  };
}

export function assertSupportedArguments(args) {
  if (args.length === 0) return '--verify';
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E181Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function runMain() {
  try {
    const modeArgument = assertSupportedArguments(process.argv.slice(2));
    const writeMode = modeArgument === '--write';
    const outputDirectory = process.env.GAYAX_E181_OUTPUT_DIR
      ? path.resolve(process.env.GAYAX_E181_OUTPUT_DIR)
      : DEFAULT_OUTPUT_DIRECTORY;
    const initialShape = inspectOutputDirectory(outputDirectory);
    rejectUnsafeOutputShape(initialShape);
    if (
      !writeMode
      && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
    ) {
      throw new E181Error('readback-incomplete', JSON.stringify(initialShape));
    }
    const built = buildArtifacts();
    if (writeMode) {
      fs.mkdirSync(outputDirectory, { recursive: true });
      rejectUnsafeOutputShape(inspectOutputDirectory(outputDirectory));
      for (const name of OUTPUT_NAMES) {
        fs.writeFileSync(
          path.join(outputDirectory, name),
          built.expectedBuffers[name],
        );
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
    if (error instanceof E181Error) {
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
