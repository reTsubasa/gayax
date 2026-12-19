#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  decodeFloat32ArrayBase64,
  decodeUint16ArrayBase64,
} from '../public/character-mesh-format.js';
import { buildEnvironmentModelMatrix } from '../public/world-renderer.js';
import { parseClientTob } from '../src/client-map-format.js';
import {
  getEnvironmentMeshPackage,
  getEnvironmentSceneLayout,
} from '../src/environment-assets.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  classifyEnvironmentShapeVisibility,
} from '../src/environment-mesh.js';
import {
  collectSceneLods,
  parseNif,
  transformPoint,
} from '../src/nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

export const SCHEMA_VERSION = 1;
export const ROUND = Object.freeze({
  date: '2026-12-20',
  index: 151,
  evidenceId: 'E172',
  issue: 152,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-source-elevation-and-matrix-closure-runtime-open',
  title:
    'E172 building source elevation below terrain and static matrix closure',
});

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  networkUsed: false,
  sshUsed: false,
  browserUsed: false,
  guiUsed: false,
  vmUsed: false,
  serviceStarted: false,
  clientExecuted: false,
  gitWritePerformed: false,
  productSourceModified: false,
  resourceOrImportModified: false,
  sharedLedgerModified: false,
});

export const E172_INPUT_SPECS = Object.freeze([
  Object.freeze({
    key: 'originalBinary',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  }),
  Object.freeze({
    key: 'buildingGrs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    bytes: 19_561_585,
    sha256:
      '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  }),
  Object.freeze({
    key: 'zone400Grs',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/400.grs',
    bytes: 8_481_489,
    sha256:
      '1fc0bdd677bd6b3c82c7c52da88ddf1954f2d91f6d09cf150cf000e4ed3c7bb7',
  }),
  Object.freeze({
    key: 'environmentArchive',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256:
      'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
  }),
  Object.freeze({
    key: 'terrainMetadata',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231_287,
    sha256:
      '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
  }),
  Object.freeze({
    key: 'height499',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/height499.raw',
    bytes: 18_034_434,
    sha256:
      '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e',
  }),
  Object.freeze({
    key: 'tinfo499',
    logicalPath: 'gayax-web/imports/gayax-server/zoned/tinfo499.raw',
    bytes: 9_011_200,
    sha256:
      'eadac16d76de87d8dc64564e27425bc0bf7920cffd14a29a1d1bc5e01f3ea887',
  }),
  Object.freeze({
    key: 'mapTob400',
    logicalPath: 'gayax-web/imports/gayax-client/map/tob/z400.tob',
    bytes: 6_528,
    sha256:
      '7cfcec045fd151a291a62d09b23b4442049f92c6bb115cf6bf11c7fe2b38378d',
  }),
  Object.freeze({
    key: 'infoTob400',
    logicalPath: 'gayax-web/imports/gayax-client/zone/info/z400.tob',
    bytes: 6_528,
    sha256:
      '7cfcec045fd151a291a62d09b23b4442049f92c6bb115cf6bf11c7fe2b38378d',
  }),
]);

const DECOMPILE_SPECS = Object.freeze([
  Object.freeze({
    key: '0x56f0f0',
    logicalPath:
      'gayax-web/output/reverse-e91-collision-loader/dec-run1/functions/0x56f0f0.c',
    bytes: 7_429,
    sha256:
      '879a25bf385b048257a5225e9d0134552353e7e7290f5c220cda861661fb6a56',
    tokens: Object.freeze([
      'FUN_0056f0f0',
      'FUN_00583420',
      'FUN_00582ed0',
      'FUN_005b82a0',
      'FUN_005b87c0',
      'FUN_005b84a0',
      'piVar8[0x14]',
      'piVar8[0x15]',
      'piVar8[0x16]',
      'piVar8[0x17]',
      '*(float *)(iVar10 + 0x2c)',
    ]),
  }),
  Object.freeze({
    key: '0x582ed0',
    logicalPath: 'gayax-web/output/rea-spawn/functions/0x582ed0.c',
    bytes: 3_051,
    sha256:
      'd698430df29b805890194e149b6174d4b307cb78003478f9768e9ecfd801f29e',
    tokens: Object.freeze([
      'FUN_00582ed0',
      'FUN_005baf50',
      'FUN_005bae90',
      'FUN_005baed0',
      'FUN_005baf10',
      'FUN_005bb1f0',
      'param_1 + 0x2c',
      '0x8000',
      '0x3f800000',
      'iVar5 = 9',
    ]),
  }),
  Object.freeze({
    key: '0x583420',
    logicalPath: 'gayax-web/output/rea-spawn/functions/0x583420.c',
    bytes: 2_630,
    sha256:
      '88f86c9155df779d046a278a5a1c09fd43e23b854f8af35de1bd2fb90d393497',
    tokens: Object.freeze([
      'FUN_00583420',
      'FUN_005834d0',
      'FUN_005b9c70',
      'FUN_005b7790',
    ]),
  }),
  Object.freeze({
    key: '0x5834d0',
    logicalPath: 'gayax-web/output/rea-spawn/functions/0x5834d0.c',
    bytes: 14_088,
    sha256:
      '5ba6fb4fd2e1a1940598d5bcb5dd5c38667ee1bb935a76aad02fcfdb293077f3',
    tokens: Object.freeze([
      'FUN_005834d0',
      'FUN_00583fb0',
      'FUN_00583c60',
      'FUN_00583e00',
      'FUN_005841e0',
      'FUN_005843f0',
      'FUN_00584670',
    ]),
  }),
  Object.freeze({
    key: '0x583fb0',
    logicalPath:
      'gayax-web/output/reverse-e91-collision-loader/dec-factories/functions/0x583fb0.c',
    bytes: 4_430,
    sha256:
      '4d6d101df37dd9d57affecdccbae20d101607216d8432cb4ed023f6b2eb4e05b',
    tokens: Object.freeze([
      'FUN_00583fb0',
      's_data_tobjects_building__s_00808de4',
      's__tobjects_building__s_00808e00',
      'FUN_005688d0',
      'FUN_00584880',
      'FUN_005b82a0',
    ]),
  }),
  Object.freeze({
    key: '0x578720',
    logicalPath: 'gayax-web/output/rea-buildings/functions/0x578720.c',
    bytes: 20_688,
    sha256:
      '7a130e09aaa6b9be44bb25be4ab0364d33e3a371c723fc19e1229e25e1a21d92',
    tokens: Object.freeze([
      'FUN_00578720',
      'FUN_00598bb0',
      'DAT_008c0bb4',
      'DAT_008c0bb8',
      'DAT_008c0bbc',
      'FUN_005b82a0',
      'FUN_005b87c0',
      'FUN_005b84a0',
    ]),
  }),
  Object.freeze({
    key: '0x5bae30',
    logicalPath:
      'gayax-web/output/rea-transform-helpers/functions/0x5bae30.c',
    bytes: 2_492,
    sha256:
      '7c433b707eab99fb11b9ebc5eadf2cf1cd94182eddb1a806c1e27238a8a7a724',
    tokens: Object.freeze([
      'FUN_005bae30',
      '0x3f800000',
      'in_ECX[8]',
    ]),
  }),
  Object.freeze({
    key: '0x5baf50',
    logicalPath:
      'gayax-web/output/rea-transform-helpers/functions/0x5baf50.c',
    bytes: 3_380,
    sha256:
      '0ffe286fd1b7181ff61ce91f2edbc16af43a565b69f6bfb39758b69bd6245e77',
    tokens: Object.freeze([
      'FUN_005baf50',
      'fcos',
      'fsin',
      'in_ECX[8]',
    ]),
  }),
  Object.freeze({
    key: '0x5bb1f0',
    logicalPath:
      'gayax-web/output/rea-transform-helpers/functions/0x5bb1f0.c',
    bytes: 3_420,
    sha256:
      '63b5ced166505488ef03d6446227d3fb3ff9ec37a03bdca74cd7dfba89ed962f',
    tokens: Object.freeze([
      'FUN_005bb1f0',
      'local_24[0]',
      'local_24[3]',
      'iVar1 = 9',
      '*param_1',
    ]),
  }),
]);

const EXPECTED_PE_SECTIONS = Object.freeze([
  Object.freeze({
    name: '.text',
    virtualSize: 0x26c962,
    virtualAddress: 0x1000,
    rawSize: 0x26d000,
    rawPointer: 0x1000,
  }),
  Object.freeze({
    name: '.rdata',
    virtualSize: 0x180e82,
    virtualAddress: 0x26e000,
    rawSize: 0x181000,
    rawPointer: 0x26e000,
  }),
  Object.freeze({
    name: '.data',
    virtualSize: 0x0d4914,
    virtualAddress: 0x3ef000,
    rawSize: 0x26000,
    rawPointer: 0x3ef000,
  }),
  Object.freeze({
    name: '.data1',
    virtualSize: 0x920,
    virtualAddress: 0x4c4000,
    rawSize: 0x1000,
    rawPointer: 0x415000,
  }),
  Object.freeze({
    name: '.rsrc',
    virtualSize: 0xcf78,
    virtualAddress: 0x4c5000,
    rawSize: 0xd000,
    rawPointer: 0x416000,
  }),
]);

const ORIGINAL_SPANS = Object.freeze([
  Object.freeze({
    id: 'FUN_0056f0f0',
    startVa: 0x56f0f0,
    endInclusiveVa: 0x56f45e,
    bytes: 879,
    sha256:
      '442f3e8ec4257c69577a86c3d9db41c385d1c25db5016b5d90d769632f5691dc',
  }),
  Object.freeze({
    id: 'FUN_00583420',
    startVa: 0x583420,
    endInclusiveVa: 0x5834a3,
    bytes: 132,
    sha256:
      'dc7982b8dc8d7484b86f2c7fda3642eb49fa68eb203ead8c0e53c39476f6a46b',
  }),
  Object.freeze({
    id: 'FUN_005834d0',
    startVa: 0x5834d0,
    endInclusiveVa: 0x583c2a,
    bytes: 1883,
    sha256:
      'eb8b8b2009e578d8265f767f79c5e5420a83f9942ed67ddbb68a7ec82d8358ee',
  }),
  Object.freeze({
    id: 'FUN_00583fb0',
    startVa: 0x583fb0,
    endInclusiveVa: 0x584170,
    bytes: 449,
    sha256:
      '4a2985931aa4ca0f4fbe7fd2dea2bfef8af13a3b3ae3c4cb745ce7004e29ac2e',
  }),
  Object.freeze({
    id: 'FUN_00582ed0',
    startVa: 0x582ed0,
    endInclusiveVa: 0x582f87,
    bytes: 184,
    sha256:
      '44dd83abf7b513b41e5d1bb4a735a3a0b22e87c5b4fe4e735853d86b5cd90d15',
  }),
  Object.freeze({
    id: 'FUN_00578720',
    startVa: 0x578720,
    endInclusiveVa: 0x579362,
    bytes: 3139,
    sha256:
      '094eef6dcd5ff06f87d2e233d340bc0c3f8374676ae4b3d488d9ffa08014cd20',
  }),
  Object.freeze({
    id: 'FUN_005bae30',
    startVa: 0x5bae30,
    endInclusiveVa: 0x5bae51,
    bytes: 34,
    sha256:
      'b89111e12b7a596faa6ab8230aac4084c4252113a17aea8c13a7f26e185e81ca',
  }),
  Object.freeze({
    id: 'FUN_005baf50',
    startVa: 0x5baf50,
    endInclusiveVa: 0x5bb016,
    bytes: 199,
    sha256:
      'fbcff183e21f88afd5124441031a1c70594d976a3b00b8810fede3a464a21aef',
  }),
  Object.freeze({
    id: 'FUN_005bb1f0',
    startVa: 0x5bb1f0,
    endInclusiveVa: 0x5bb2f5,
    bytes: 262,
    sha256:
      '2f67acaa2ed392d0af2be67b4868d2867a21a04d015f8a0622d1fee3d8c32cbe',
  }),
  Object.freeze({
    id: 'FUN_005b7c90',
    startVa: 0x5b7c90,
    endInclusiveVa: 0x5b7dde,
    bytes: 335,
    sha256:
      '29b082b86572dac8ed10d879021b5278086497d4828ac0a42fc93225ea707727',
  }),
]);

const ORIGINAL_CALL_ANCHORS = Object.freeze([
  ['FUN_0056f0f0', 0x56f1ac, 0x583420],
  ['FUN_0056f0f0', 0x56f2c5, 0x582ed0],
  ['FUN_0056f0f0', 0x56f2f4, 0x5b82a0],
  ['FUN_0056f0f0', 0x56f302, 0x5b87c0],
  ['FUN_0056f0f0', 0x56f309, 0x5b84a0],
  ['FUN_00583420', 0x58344c, 0x5834d0],
  ['FUN_00583420', 0x58346e, 0x5b9c70],
  ['FUN_00583420', 0x583491, 0x5b7790],
  ['FUN_005834d0', 0x583722, 0x583fb0],
  ['FUN_00583fb0', 0x58412b, 0x5b82a0],
  ['FUN_00582ed0', 0x582efa, 0x5baf50],
  ['FUN_00582ed0', 0x582f35, 0x5baed0],
  ['FUN_00582ed0', 0x582f45, 0x5bae90],
  ['FUN_00582ed0', 0x582f55, 0x5baf10],
  ['FUN_00582ed0', 0x582f68, 0x5bb1f0],
  ['FUN_00578720', 0x5788cc, 0x598bb0],
  ['FUN_00578720', 0x578919, 0x598bb0],
  ['FUN_00578720', 0x5789d3, 0x598bb0],
  ['FUN_00578720', 0x578a21, 0x598bb0],
  ['FUN_00578720', 0x578a7f, 0x598bb0],
  ['FUN_00578720', 0x578ad8, 0x598bb0],
  ['FUN_00578720', 0x578b31, 0x598bb0],
  ['FUN_00578720', 0x578bc8, 0x598bb0],
  ['FUN_00578720', 0x578cb2, 0x5b82a0],
  ['FUN_00578720', 0x578cb9, 0x5b87c0],
  ['FUN_00578720', 0x578cc0, 0x5b84a0],
  ['FUN_005b7c90', 0x5b7cc2, 0x5bb1f0],
  ['FUN_005b7c90', 0x5b7cdf, 0x5bb380],
  ['FUN_005b7c90', 0x5b7d5f, 0x5bb380],
].map(([functionId, siteVa, targetVa]) => Object.freeze({
  functionId,
  siteVa,
  targetVa,
})));

const EXPECTED_TERRAIN_KIND_COUNTS = Object.freeze({
  f: 5,
  g: 100,
  grass: 85,
  h: 100,
  lay: 100,
  t: 100,
  w: 100,
});

const EXPECTED_RAW_HASHES = Object.freeze({
  h: 'fa451bbcc2867a78653721771af736af31d8de071c8363030a1e67fdb2f6de41',
  w: '138854bb6ba29cfd20b15d275ba6c0be01a7dd933b18d8b12a38f99e2cb22f79',
  t: '7326e40b3628e64c2e67cda2436989a0d507ee8fc7066acbf1d3fab98fd071e2',
  lay: '56a43ef88ddfcd0f56f7dd973312c0e73d62f59655c01d7b4e59aaa3be8b3fb6',
});

const EXPECTED_ASSET_TABLE = Object.freeze({
  'building-ge-tru-ston04': Object.freeze({
    bytes: 13_213,
    sha256:
      'fc5486237087debc29dcaf277e98c6c46ebdc62019acc6846c164d81930744af',
    sourceShapes: 7,
    skipped: 6,
    outputShapes: 1,
    vertices: 46,
    triangles: 40,
  }),
  'building-ge-tru-ston05': Object.freeze({
    bytes: 13_199,
    sha256:
      '241c2702876577c90d438a877b0d0004f5105d941a7db0da551c2521ccc7529c',
    sourceShapes: 4,
    skipped: 3,
    outputShapes: 1,
    vertices: 46,
    triangles: 40,
  }),
  'building-ge-tru-ston06': Object.freeze({
    bytes: 13_201,
    sha256:
      '790d8aa81cfe39d86a28c3626759f57d3fdb9b545d5fb8efaaefa9392a121358',
    sourceShapes: 7,
    skipped: 6,
    outputShapes: 1,
    vertices: 46,
    triangles: 40,
  }),
  'building-ge-tru-ston07': Object.freeze({
    bytes: 13_337,
    sha256:
      'ceee30b8b95a37d9e3bcbe2b4cfd3d8252170c3f0d5afda7a41fa04f3895a22d',
    sourceShapes: 4,
    skipped: 3,
    outputShapes: 1,
    vertices: 49,
    triangles: 40,
  }),
  'building-es-stone02': Object.freeze({
    bytes: 15_669,
    sha256:
      'dbf3e3b3f0433c82b724eaa1b30191ef78708bae22dff7a56a02bd8452ea4d02',
    sourceShapes: 27,
    skipped: 26,
    outputShapes: 1,
    vertices: 93,
    triangles: 108,
  }),
  'building-es-stone03': Object.freeze({
    bytes: 15_543,
    sha256:
      '2044606a92c515359afc697c288e08f00368ff545450eff825f982c6b3c5ef6d',
    sourceShapes: 21,
    skipped: 20,
    outputShapes: 1,
    vertices: 90,
    triangles: 108,
  }),
  'building-es-stone04': Object.freeze({
    bytes: 18_062,
    sha256:
      'fb28edbe182eddf5a956ba17bee6406aea1abbad33c722d87c4ba5bd946ef58b',
    sourceShapes: 23,
    skipped: 22,
    outputShapes: 1,
    vertices: 135,
    triangles: 180,
  }),
  'building-es-stone06': Object.freeze({
    bytes: 16_285,
    sha256:
      'bb967410761b780536cd77189054dd2e3163d559ee4ef08307560caffd74aa65',
    sourceShapes: 25,
    skipped: 24,
    outputShapes: 1,
    vertices: 103,
    triangles: 132,
  }),
  'building-es-stone05': Object.freeze({
    bytes: 17_186,
    sha256:
      '0345bbcecaea815b30f5f97fc5a7a3ec31a97722dd5af8b9a949bb06ef88ccb3',
    sourceShapes: 28,
    skipped: 27,
    outputShapes: 1,
    vertices: 119,
    triangles: 156,
  }),
  'building-es-stone01': Object.freeze({
    bytes: 16_498,
    sha256:
      'bc778cfdbcf7007918d8f739d90b923940f03b13216ac64f082ad31aa281cdb3',
    sourceShapes: 24,
    skipped: 23,
    outputShapes: 1,
    vertices: 107,
    triangles: 134,
  }),
  'building-ge-bridge08': Object.freeze({
    bytes: 175_269,
    sha256:
      'c40dfa45dcbf808c90d4024775f5535c7728dbb02ad124257e04a523dc793906',
    sourceShapes: 208,
    skipped: 194,
    outputShapes: 14,
    vertices: 2_181,
    triangles: 1_404,
  }),
  'building-es-debris03': Object.freeze({
    bytes: 23_992,
    sha256:
      'b0e9dfc16b3093668bb25498186056dc7151cb5b25d052aeffba9073c07a804a',
    sourceShapes: 3,
    skipped: 0,
    outputShapes: 3,
    vertices: 86,
    triangles: 88,
  }),
});

const EXPECTED_TEXTURE_FILES = Object.freeze([
  'es_debris03_00.png',
  'es_stone01_00.png',
  'es_stone02_00.png',
  'es_stone03_00.png',
  'es_stone04_00.png',
  'es_stone05_00.png',
  'es_stone06_00.png',
  'ge_bridge08_00.png',
  'ge_bridge08_01.png',
  'ge_bridge08_02.png',
  'ge_bridge08_03.png',
  'ge_bridge08_04.png',
  'ge_tru_ston04_00.png',
  'ge_tru_ston05_00.png',
  'ge_tru_ston06_00.png',
  'ge_tru_ston07_00.png',
]);

const EXPECTED_TOB_TYPE_COUNTS = Object.freeze({
  0: 61,
  2: 27,
  3: 68,
  4: 45,
  10: 3,
});

const ANCHOR_INSTANCE_IDS = Object.freeze([
  '499:z400:16',
  '499:z400:17',
  '499:z400:18',
  '499:z400:19',
]);

const OPEN_RESIDUALS = Object.freeze([
  'Final draw/GPU/pixel matrices and visible clipping were not captured or executed in this static verifier.',
  'Static decompilation and call anchors do not formally exclude later runtime terrain occlusion, clipping, or matrix overrides outside the inspected fixed functions.',
  'Bridge deck, pier, and approach layer semantics are not inferred from the aggregate bridge source gap.',
  'The 109-point difference at rows y=640, x=514..632 between Zone400 GRS stitching and fused height499 remains open.',
  'Derived yaw/scale rounding and Float32 coordinate quantization remain bounded measured tolerances, not data-mutation targets.',
  'REA retained capacity is exhausted; any partial_observation remains unretained and cannot be represented as formal Evidence.',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function round(value, digits) {
  const factor = 10 ** digits;
  const rounded = Math.round(Number(value) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function sortedObject(entries) {
  return Object.fromEntries(
    [...entries].sort(([left], [right]) => (
      String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0
    )),
  );
}

function countBy(values, resolver = (value) => String(value)) {
  const counts = new Map();
  for (const value of values) {
    const key = String(resolver(value));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return sortedObject(counts.entries());
}

function sum(values) {
  return values.reduce((total, value) => total + Number(value), 0);
}

function median(values) {
  const ordered = [...values].sort((left, right) => left - right);
  const middle = Math.floor(ordered.length / 2);
  if (ordered.length === 0) return Number.NaN;
  return ordered.length % 2 === 1
    ? ordered[middle]
    : (ordered[middle - 1] + ordered[middle]) * 0.5;
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function normalizeGrsName(name) {
  const normalized = String(name ?? '').replaceAll('\\', '/').toLowerCase();
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function grsEntryKind(name) {
  const base = normalizeGrsName(name).split('/').pop() ?? '';
  return base.replace(/\.raw$/i, '').replace(/\d+$/i, '');
}

function readPe32(buffer) {
  const peOffset = buffer.readUInt32LE(0x3c);
  const signature = buffer.subarray(peOffset, peOffset + 4).toString('latin1');
  const machine = buffer.readUInt16LE(peOffset + 4);
  const numberOfSections = buffer.readUInt16LE(peOffset + 6);
  const sizeOfOptionalHeader = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const entryPointRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sectionOffset = optionalOffset + sizeOfOptionalHeader;
  const sections = [];
  for (let index = 0; index < numberOfSections; index += 1) {
    const offset = sectionOffset + index * 40;
    const name = buffer
      .subarray(offset, offset + 8)
      .toString('latin1')
      .replace(/\0+$/u, '');
    sections.push({
      name,
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  return {
    peOffset,
    signature,
    machine,
    numberOfSections,
    sizeOfOptionalHeader,
    optionalMagic,
    entryPointRva,
    entryPointVa: imageBase + entryPointRva,
    imageBase,
    sizeOfImage,
    sections,
  };
}

function readVirtualBytes(buffer, pe, virtualAddress, length) {
  const rva = virtualAddress - pe.imageBase;
  const section = pe.sections.find((candidate) => (
    rva >= candidate.virtualAddress
    && rva < candidate.virtualAddress + candidate.virtualSize
  ));
  if (!section) {
    throw new RangeError(
      `VA 0x${virtualAddress.toString(16)} is outside all PE sections`,
    );
  }
  const offsetInSection = rva - section.virtualAddress;
  if (offsetInSection + length > section.virtualSize) {
    throw new RangeError(
      `VA range 0x${virtualAddress.toString(16)}+${length} exceeds ${section.name}`,
    );
  }
  const bytes = Buffer.alloc(length);
  const rawAvailable = Math.max(
    0,
    Math.min(length, section.rawSize - offsetInSection),
  );
  if (rawAvailable > 0) {
    buffer.copy(
      bytes,
      0,
      section.rawPointer + offsetInSection,
      section.rawPointer + offsetInSection + rawAvailable,
    );
  }
  return {
    bytes,
    sectionName: section.name,
    offsetInSection,
    rawAvailable,
    virtualZeroBytes: length - rawAvailable,
    fileOffset: section.rawPointer + offsetInSection,
  };
}

function readBinaryCallTarget(buffer, pe, siteVa) {
  const mapping = readVirtualBytes(buffer, pe, siteVa, 5);
  const bytes = mapping.bytes;
  const relative = bytes.readInt32LE(1);
  return {
    opcode: bytes[0],
    relative,
    targetVa: (siteVa + 5 + relative) >>> 0,
    fileOffset: mapping.fileOffset,
  };
}

function localVisibilityReason(shape) {
  if ((Number(shape?.flags ?? 0) & 0x0001) !== 0) {
    return 'ni-av-object-app-culled';
  }
  const collision = (shape?.ancestorNames ?? []).some((name) => {
    const normalized = String(name ?? '').trim().toLowerCase();
    if (!normalized) return false;
    const tokens = normalized.split(/[_\s-]+/u).filter(Boolean);
    if (tokens.some((token) => (
      /^(?:ncol|ncollision|nocollsion|nocollision)\d*$/iu.test(token)
    ))) {
      return false;
    }
    return tokens.some((token) => (
      /^col\d*$/iu.test(token)
      || /^coll(?:ision|sion|ison|siion|isoin)[a-z0-9]*$/iu.test(token)
    ));
  });
  return collision ? 'collision-branch-name' : null;
}

function resolveShapeTextureFile(shape) {
  const base = shape.textureInfo?.base?.file ?? null;
  if (base?.pngFileName) return base;
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) return slot.file;
  }
  return null;
}

function determinant3(matrix) {
  const a = matrix[0];
  const b = matrix[1];
  const c = matrix[2];
  const d = matrix[4];
  const e = matrix[5];
  const f = matrix[6];
  const g = matrix[8];
  const h = matrix[9];
  const i = matrix[10];
  return (
    a * (e * i - f * h)
    - b * (d * i - f * g)
    + c * (d * h - e * g)
  );
}

function rebuildVisibleShapeGeometry(shape) {
  const geometry = shape.geometry;
  const vertexCount = geometry.vertexCount;
  const invalidVertices = new Set(
    geometry.invalidPositionVertexIndices ?? [],
  );
  const uvSetIndex = shape.textureInfo?.base?.uvSet ?? 0;
  const uvSet = geometry.uvSets?.[uvSetIndex] ?? geometry.uvSets?.[0] ?? null;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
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
      if (
        !Number.isFinite(uvSet[offset])
        || !Number.isFinite(uvSet[offset + 1])
      ) {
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
  if (keptTriangles.length === 0) return null;
  const used = new Uint8Array(vertexCount);
  for (const index of keptTriangles) used[index] = 1;
  const sourceToOutput = new Int32Array(vertexCount).fill(-1);
  let outputVertexCount = 0;
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    if (!used[vertex] || invalidVertices.has(vertex)) continue;
    sourceToOutput[vertex] = outputVertexCount;
    outputVertexCount += 1;
  }
  const positions = new Float32Array(outputVertexCount * 3);
  const referencePositions = new Float64Array(outputVertexCount * 3);
  for (let vertex = 0; vertex < vertexCount; vertex += 1) {
    const outputVertex = sourceToOutput[vertex];
    if (outputVertex < 0) continue;
    const sourceOffset = vertex * 3;
    const outputOffset = outputVertex * 3;
    const point = transformPoint(shape.worldMatrix, [
      geometry.positions[sourceOffset],
      geometry.positions[sourceOffset + 1],
      geometry.positions[sourceOffset + 2],
    ]);
    const converted = [point[0], point[2], point[1]];
    positions[outputOffset] = converted[0];
    positions[outputOffset + 1] = converted[1];
    positions[outputOffset + 2] = converted[2];
    referencePositions[outputOffset] = converted[0];
    referencePositions[outputOffset + 1] = converted[1];
    referencePositions[outputOffset + 2] = converted[2];
  }
  const indices = new Uint16Array(keptTriangles.length);
  for (let index = 0; index < keptTriangles.length; index += 1) {
    indices[index] = sourceToOutput[keptTriangles[index]];
  }
  if (determinant3(shape.worldMatrix) > 0) {
    for (let triangle = 0; triangle < indices.length; triangle += 3) {
      const swapped = indices[triangle + 1];
      indices[triangle + 1] = indices[triangle + 2];
      indices[triangle + 2] = swapped;
    }
  }
  return {
    positions,
    referencePositions,
    indices,
    vertexCount: outputVertexCount,
    triangleCount: indices.length / 3,
  };
}

function composeTerrainField(buffer, index, entryMap, prefix) {
  const field = Buffer.alloc(641 * 641 * 2);
  for (let tileY = 0; tileY < 10; tileY += 1) {
    for (let tileX = 0; tileX < 10; tileX += 1) {
      const entryName = `/${prefix}${1020 + tileX}${1040 + tileY}.raw`;
      const entry = entryMap.get(entryName);
      if (!entry) throw new Error(`missing terrain entry ${entryName}`);
      const tile = decodeGrsResource(
        buffer,
        index,
        entry,
        createKeyStream(),
      );
      if (tile.length !== 65 * 65 * 2) {
        throw new RangeError(
          `${entryName} bytes ${tile.length} != ${65 * 65 * 2}`,
        );
      }
      for (let row = 0; row < 65; row += 1) {
        const sourceStart = row * 65 * 2;
        const targetStart = (
          ((tileY * 64 + row) * 641 + tileX * 64) * 2
        );
        tile.copy(field, targetStart, sourceStart, sourceStart + 65 * 2);
      }
    }
  }
  return field;
}

function composeTextureField(buffer, index, entryMap) {
  const field = Buffer.alloc(640 * 640);
  for (let tileY = 0; tileY < 10; tileY += 1) {
    for (let tileX = 0; tileX < 10; tileX += 1) {
      const entryName = `/t${1020 + tileX}${1040 + tileY}.raw`;
      const entry = entryMap.get(entryName);
      if (!entry) throw new Error(`missing terrain entry ${entryName}`);
      const tile = decodeGrsResource(
        buffer,
        index,
        entry,
        createKeyStream(),
      );
      if (tile.length !== 64 * 64) {
        throw new RangeError(
          `${entryName} bytes ${tile.length} != ${64 * 64}`,
        );
      }
      for (let row = 0; row < 64; row += 1) {
        const sourceStart = row * 64;
        const targetStart = (tileY * 64 + row) * 640 + tileX * 64;
        tile.copy(field, targetStart, sourceStart, sourceStart + 64);
      }
    }
  }
  return field;
}

function composeLayerField(buffer, index, entryMap) {
  const field = Buffer.alloc(6400);
  let offset = 0;
  for (let tileY = 0; tileY < 10; tileY += 1) {
    for (let tileX = 0; tileX < 10; tileX += 1) {
      const entryName = `/lay${1020 + tileX}${1040 + tileY}.raw`;
      const entry = entryMap.get(entryName);
      if (!entry) throw new Error(`missing terrain entry ${entryName}`);
      const tile = decodeGrsResource(
        buffer,
        index,
        entry,
        createKeyStream(),
      );
      if (tile.length !== 64) {
        throw new RangeError(`${entryName} bytes ${tile.length} != 64`);
      }
      tile.copy(field, offset);
      offset += tile.length;
    }
  }
  return field;
}

function createClientHeightSampler(heightRaw) {
  const read = (column, row) => heightRaw.readUInt16LE(
    (row * 641 + column) * 2,
  );
  return (worldX, worldY) => {
    const gridX = Math.min(
      640,
      Math.max(0, (worldX - 10_000) / 7.8125),
    );
    const gridY = Math.min(
      640,
      Math.max(0, (worldY - 7_000) / 7.8125),
    );
    const left = Math.min(639, Math.max(0, Math.floor(gridX)));
    const top = Math.min(639, Math.max(0, Math.floor(gridY)));
    const fractionX = Math.max(0, Math.min(1, gridX - left));
    const fractionY = Math.max(0, Math.min(1, gridY - top));
    const topLeft = read(left, top);
    const topRight = read(left + 1, top);
    const bottomLeft = read(left, top + 1);
    const bottomRight = read(left + 1, top + 1);
    const upper = topLeft + (topRight - topLeft) * fractionX;
    const lower = bottomLeft + (bottomRight - bottomLeft) * fractionX;
    const raw = upper + (lower - upper) * fractionY;
    return (raw - 10_000) / 20;
  };
}

function createServerHeightSampler(heightRaw, terrain) {
  const rawWidth = terrain.width + 1;
  const rawHeight = terrain.height + 1;
  const spacingX = Number(terrain.mapWidth) / Number(terrain.width);
  const spacingY = Number(terrain.mapHeight) / Number(terrain.height);
  const read = (column, row) => heightRaw.readUInt16LE(
    ((rawHeight - 1 - row) * rawWidth + column) * 2,
  );
  return (worldX, worldY) => {
    const gridX = Math.min(
      terrain.width,
      Math.max(0, Number(worldX) / spacingX),
    );
    const gridY = Math.min(
      terrain.height,
      Math.max(0, Number(worldY) / spacingY),
    );
    const left = Math.min(terrain.width - 1, Math.floor(gridX));
    const top = Math.min(terrain.height - 1, Math.floor(gridY));
    const fractionX = Math.max(0, Math.min(1, gridX - left));
    const fractionY = Math.max(0, Math.min(1, gridY - top));
    const topLeft = read(left, top);
    const topRight = read(left + 1, top);
    const bottomLeft = read(left, top + 1);
    const bottomRight = read(left + 1, top + 1);
    const upper = topLeft + (topRight - topLeft) * fractionX;
    const lower = bottomLeft + (bottomRight - bottomLeft) * fractionX;
    const raw = upper + (lower - upper) * fractionY;
    return (raw - 10_000) / 20;
  };
}

function createRawReferenceTransform(raw, bounds) {
  const yaw = raw.transformA;
  const scale = raw.transformB === 0 ? 1 : Math.abs(raw.transformB);
  const cosine = Math.cos(yaw);
  const sine = Math.sin(yaw);
  return (localX, localY, localZ) => {
    const nifX = localX;
    const nifY = localZ;
    const nifZ = localY;
    const rotatedX = (
      cosine * scale * nifX
      + sine * scale * nifY
    );
    const rotatedY = (
      -sine * scale * nifX
      + cosine * scale * nifY
    );
    const rotatedZ = scale * nifZ;
    const clientX = raw.clientWorldX + rotatedX;
    const clientY = raw.clientWorldY + rotatedY;
    const clientZ = raw.elevation + rotatedZ;
    return [
      clientX * 0.05 - bounds.minX,
      clientZ * 0.05,
      clientY * 0.05 - bounds.minY,
    ];
  };
}

function createDerivedReferenceTransform(record, archiveRecord, bounds) {
  const scale = record.scale === 0 ? 1 : Math.abs(record.scale);
  const cosine = Math.cos(record.yawRadians);
  const sine = Math.sin(record.yawRadians);
  const rawElevation = record.elevationWorld * 20;
  return (localX, localY, localZ) => {
    const nifX = localX;
    const nifY = localZ;
    const nifZ = localY;
    const rotatedX = (
      cosine * scale * nifX
      + sine * scale * nifY
    );
    const rotatedY = (
      -sine * scale * nifX
      + cosine * scale * nifY
    );
    const rotatedZ = scale * nifZ;
    const clientX = archiveRecord.raw.clientWorldX + rotatedX;
    const clientY = archiveRecord.raw.clientWorldY + rotatedY;
    const clientZ = rawElevation + rotatedZ;
    return [
      clientX * 0.05 - bounds.minX,
      clientZ * 0.05,
      clientY * 0.05 - bounds.minY,
    ];
  };
}

function applyModelMatrix(matrix, localX, localY, localZ) {
  return [
    matrix[0] * localX + matrix[4] * localY + matrix[8] * localZ + matrix[12],
    matrix[1] * localX + matrix[5] * localY + matrix[9] * localZ + matrix[13],
    matrix[2] * localX + matrix[6] * localY + matrix[10] * localZ + matrix[14],
  ];
}

function updateWorst(worst, candidate) {
  if (
    worst === null
    || candidate.error > worst.error
  ) {
    return candidate;
  }
  return worst;
}

export function verifyE172BuildingSourceElevationStaticMatrixClosure() {
  const checks = [];
  const checkIds = new Set();
  const check = (id, condition, detail = '') => {
    if (checkIds.has(id)) {
      throw new Error(`duplicate assertion id: ${id}`);
    }
    checkIds.add(id);
    const passed = Boolean(condition);
    checks.push({ id, pass: passed, detail: String(detail) });
    if (!passed) {
      throw new Error(`${id}: ${detail}`);
    }
  };
  const equal = (id, actual, expected, detail = null) => {
    check(
      id,
      Object.is(actual, expected),
      detail ?? `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
    );
  };
  const approx = (
    id,
    actual,
    expected,
    tolerance,
    detail = null,
  ) => {
    const pass = (
      Number.isFinite(Number(actual))
      && Number.isFinite(Number(expected))
      && Math.abs(Number(actual) - Number(expected)) <= tolerance
    );
    check(
      id,
      pass,
      detail
        ?? `${actual} ~= ${expected} (tol=${tolerance})`,
    );
  };
  const jsonEqual = (id, actual, expected, detail = null) => {
    const actualText = JSON.stringify(actual);
    const expectedText = JSON.stringify(expected);
    check(id, actualText === expectedText, detail ?? `${actualText} == ${expectedText}`);
  };

  const inputs = new Map();
  for (const spec of E172_INPUT_SPECS) {
    const filePath = path.join(repoRoot, spec.logicalPath);
    const buffer = fs.readFileSync(filePath);
    equal(`input.${spec.key}.bytes`, buffer.length, spec.bytes);
    equal(`input.${spec.key}.sha256`, sha256(buffer), spec.sha256);
    inputs.set(spec.key, buffer);
  }

  const binary = inputs.get('originalBinary');
  const pe = readPe32(binary);
  equal('pe.signature', pe.signature, 'PE\u0000\u0000');
  equal('pe.offset', pe.peOffset, 0x148);
  equal('pe.machine', pe.machine, 0x014c);
  equal('pe.optionalMagic', pe.optionalMagic, 0x010b);
  equal('pe.imageBase', pe.imageBase, 0x00400000);
  equal('pe.entryPointRva', pe.entryPointRva, 0x00195bd0);
  equal('pe.entryPointVa', pe.entryPointVa, 0x00595bd0);
  equal('pe.sizeOfImage', pe.sizeOfImage, 0x004d2000);
  equal('pe.sectionCount', pe.sections.length, EXPECTED_PE_SECTIONS.length);
  for (const expectedSection of EXPECTED_PE_SECTIONS) {
    const actualSection = pe.sections.find(
      (section) => section.name === expectedSection.name,
    );
    check(
      `pe.section.${expectedSection.name}.present`,
      actualSection !== undefined,
      `missing section ${expectedSection.name}`,
    );
    jsonEqual(
      `pe.section.${expectedSection.name}`,
      actualSection,
      expectedSection,
    );
  }

  const virtualZeroMapping = readVirtualBytes(binary, pe, 0x008c0bb4, 12);
  equal(
    'binary.dat008c0bb4.section',
    virtualZeroMapping.sectionName,
    '.data',
  );
  equal(
    'binary.dat008c0bb4.virtualZeroBytes',
    virtualZeroMapping.virtualZeroBytes,
    12,
  );
  check(
    'binary.dat008c0bb4.zeroes',
    virtualZeroMapping.bytes.every((byte) => byte === 0),
    virtualZeroMapping.bytes.toString('hex'),
  );
  check(
    'binary.dat008c0bb4.inRawTail',
    virtualZeroMapping.rawAvailable === 0
      && virtualZeroMapping.offsetInSection >= 0,
    `offsetInSection=0x${virtualZeroMapping.offsetInSection.toString(16)} rawAvailable=${virtualZeroMapping.rawAvailable}`,
  );

  const stringSpecs = Object.freeze([
    Object.freeze({
      id: 'data-tobjects-building',
      va: 0x00808de4,
      fileOffset: 0x408de4,
      text: 'data/tobjects/building/%s',
    }),
    Object.freeze({
      id: 'tobjects-building',
      va: 0x00808e00,
      fileOffset: 0x408e00,
      text: '/tobjects/building/%s',
    }),
  ]);
  for (const spec of stringSpecs) {
    const mapping = readVirtualBytes(binary, pe, spec.va, spec.text.length + 1);
    const expectedBytes = Buffer.from(`${spec.text}\0`, 'latin1');
    equal(
      `binary.string.${spec.id}.fileOffset`,
      mapping.fileOffset,
      spec.fileOffset,
    );
    check(
      `binary.string.${spec.id}.bytes`,
      mapping.bytes.equals(expectedBytes),
      `${mapping.bytes.toString('hex')} != ${expectedBytes.toString('hex')}`,
    );
  }

  const spanResults = [];
  for (const span of ORIGINAL_SPANS) {
    const expectedLength = span.endInclusiveVa - span.startVa + 1;
    equal(`span.${span.id}.declaredBytes`, expectedLength, span.bytes);
    const mapping = readVirtualBytes(
      binary,
      pe,
      span.startVa,
      span.bytes,
    );
    equal(`span.${span.id}.virtualZeroBytes`, mapping.virtualZeroBytes, 0);
    equal(
      `span.${span.id}.fileOffset`,
      mapping.fileOffset,
      span.startVa - pe.imageBase,
    );
    equal(
      `span.${span.id}.sha256`,
      sha256(mapping.bytes),
      span.sha256,
    );
    spanResults.push({
      id: span.id,
      startVa: `0x${span.startVa.toString(16)}`,
      endInclusiveVa: `0x${span.endInclusiveVa.toString(16)}`,
      bytes: mapping.bytes.length,
      fileOffset: `0x${mapping.fileOffset.toString(16)}`,
      sha256: span.sha256,
    });
  }

  const callAnchorResults = [];
  for (const anchor of ORIGINAL_CALL_ANCHORS) {
    const result = readBinaryCallTarget(binary, pe, anchor.siteVa);
    check(
      `binary.call.${anchor.siteVa.toString(16)}`,
      result.opcode === 0xe8 && result.targetVa === anchor.targetVa,
      `opcode=${result.opcode.toString(16)} target=0x${result.targetVa.toString(16)} expected=0x${anchor.targetVa.toString(16)}`,
    );
    callAnchorResults.push({
      functionId: anchor.functionId,
      siteVa: `0x${anchor.siteVa.toString(16)}`,
      targetVa: `0x${anchor.targetVa.toString(16)}`,
      opcode: '0xe8',
      fileOffset: `0x${result.fileOffset.toString(16)}`,
    });
  }

  const decompileResults = [];
  for (const spec of DECOMPILE_SPECS) {
    const buffer = fs.readFileSync(path.join(repoRoot, spec.logicalPath));
    const text = buffer.toString('utf8');
    equal(
      `decompile.${spec.key}.bytes`,
      buffer.length,
      spec.bytes,
    );
    equal(
      `decompile.${spec.key}.sha256`,
      sha256(buffer),
      spec.sha256,
    );
    for (const token of spec.tokens) {
      check(
        `decompile.${spec.key}.token.${token}`,
        text.includes(token),
        `missing token ${token}`,
      );
    }
    check(
      `decompile.${spec.key}.noTerrainToken`,
      !/terrain|height/iu.test(text),
      'unexpected terrain/height token in inspected decompilation',
    );
    decompileResults.push({
      key: spec.key,
      logicalPath: spec.logicalPath,
      bytes: buffer.length,
      sha256: spec.sha256,
      tokens: spec.tokens,
    });
  }
  const factoryMirrorSpecs = Object.freeze([
    Object.freeze({
      key: '0x583420',
      logicalPath:
        'gayax-web/output/reverse-e91-collision-loader/dec-factories/functions/0x583420.c',
    }),
    Object.freeze({
      key: '0x5834d0',
      logicalPath:
        'gayax-web/output/reverse-e91-collision-loader/dec-factories/functions/0x5834d0.c',
    }),
  ]);
  for (const mirror of factoryMirrorSpecs) {
    const source = fs.readFileSync(
      path.join(
        repoRoot,
        DECOMPILE_SPECS.find((spec) => spec.key === mirror.key).logicalPath,
      ),
    );
    const mirrored = fs.readFileSync(path.join(repoRoot, mirror.logicalPath));
    check(
      `decompile.${mirror.key}.mirrorIdentity`,
      source.equals(mirrored),
      `${sha256(source)} != ${sha256(mirrored)}`,
    );
  }

  const zoneGrsBuffer = inputs.get('zone400Grs');
  const zoneGrsIndex = readGrsIndex(zoneGrsBuffer);
  equal('terrain.grs.entryCount', zoneGrsIndex.entries.length, 590);
  equal('terrain.grs.root', zoneGrsIndex.root, '/zone/400');
  const zoneEntryMap = new Map(
    zoneGrsIndex.entries.map((entry) => [
      normalizeGrsName(entry.name),
      entry,
    ]),
  );
  const terrainKindCounts = countBy(
    zoneGrsIndex.entries,
    (entry) => grsEntryKind(entry.name),
  );
  jsonEqual(
    'terrain.grs.kindCounts',
    terrainKindCounts,
    EXPECTED_TERRAIN_KIND_COUNTS,
  );
  for (const prefix of ['h', 'w', 't', 'lay']) {
    const tileEntries = zoneGrsIndex.entries.filter((entry) => (
      new RegExp(`^/${prefix}\\d{8}\\.raw$`, 'iu').test(entry.name)
    ));
    equal(`terrain.grs.${prefix}.tileCount`, tileEntries.length, 100);
    const coordinatePattern = new RegExp(
      `^/${prefix}(\\d{4})(\\d{4})\\.raw$`,
      'iu',
    );
    const coordinates = tileEntries.map((entry) => (
      coordinatePattern.exec(normalizeGrsName(entry.name)).slice(1, 3)
        .map(Number)
    ));
    const xs = [...new Set(coordinates.map(([x]) => x))]
      .sort((left, right) => left - right);
    const ys = [...new Set(coordinates.map(([, y]) => y))]
      .sort((left, right) => left - right);
    jsonEqual(
      `terrain.grs.${prefix}.boundsX`,
      xs,
      Array.from({ length: 10 }, (_, index) => 1020 + index),
    );
    jsonEqual(
      `terrain.grs.${prefix}.boundsY`,
      ys,
      Array.from({ length: 10 }, (_, index) => 1040 + index),
    );
  }

  const heightRaw = composeTerrainField(
    zoneGrsBuffer,
    zoneGrsIndex,
    zoneEntryMap,
    'h',
  );
  const weightRaw = composeTerrainField(
    zoneGrsBuffer,
    zoneGrsIndex,
    zoneEntryMap,
    'w',
  );
  const textureRaw = composeTextureField(
    zoneGrsBuffer,
    zoneGrsIndex,
    zoneEntryMap,
  );
  const layerRaw = composeLayerField(
    zoneGrsBuffer,
    zoneGrsIndex,
    zoneEntryMap,
  );
  equal('terrain.raw.h.bytes', heightRaw.length, 821_762);
  equal('terrain.raw.w.bytes', weightRaw.length, 821_762);
  equal('terrain.raw.t.bytes', textureRaw.length, 409_600);
  equal('terrain.raw.lay.bytes', layerRaw.length, 6_400);
  equal('terrain.raw.h.sha256', sha256(heightRaw), EXPECTED_RAW_HASHES.h);
  equal('terrain.raw.w.sha256', sha256(weightRaw), EXPECTED_RAW_HASHES.w);
  equal('terrain.raw.t.sha256', sha256(textureRaw), EXPECTED_RAW_HASHES.t);
  equal('terrain.raw.lay.sha256', sha256(layerRaw), EXPECTED_RAW_HASHES.lay);
  equal(
    'terrain.seamOverlaps',
    100 * 65 * 65 - 641 * 641,
    11_619,
  );

  const targetTileEntry = zoneEntryMap.get('/h10231042.raw');
  check(
    'terrain.targetTile.present',
    targetTileEntry !== undefined,
    'missing /h10231042.raw',
  );
  const targetTile = decodeGrsResource(
    zoneGrsBuffer,
    zoneGrsIndex,
    targetTileEntry,
    createKeyStream(),
  );
  equal(
    'terrain.targetTile.sha256',
    sha256(targetTile),
    '91aa21ff54d1c0575e93214d88120401bed5f8c58a6de7cad1e30156b4dcfe94',
  );
  const targetCorners = [
    targetTile.readUInt16LE((8 * 65 + 58) * 2),
    targetTile.readUInt16LE((8 * 65 + 59) * 2),
    targetTile.readUInt16LE((9 * 65 + 58) * 2),
    targetTile.readUInt16LE((9 * 65 + 59) * 2),
  ];
  jsonEqual(
    'terrain.targetTile.corners',
    targetCorners,
    [10_708, 10_728, 10_720, 10_744],
  );

  const terrainMetadata = JSON.parse(
    inputs.get('terrainMetadata').toString('utf8'),
  );
  const terrain499 = terrainMetadata.zones.find(
    (terrain) => String(terrain.id) === '499',
  );
  check('terrain.metadata.499.present', Boolean(terrain499), 'missing 499');
  equal('terrain.metadata.499.width', terrain499.width, 3200);
  equal('terrain.metadata.499.height', terrain499.height, 2816);
  equal('terrain.metadata.499.mapWidth', terrain499.mapWidth, 25_000);
  equal('terrain.metadata.499.mapHeight', terrain499.mapHeight, 22_000);
  equal('terrain.metadata.499.tileWorldSize', terrain499.tileWorldSize, 7.8125);
  equal('terrain.metadata.499.samples', terrain499.heightStats.samples, 9_017_217);

  const height499 = inputs.get('height499');
  const fusedRawWidth = terrain499.width + 1;
  const fusedRawHeight = terrain499.height + 1;
  equal(
    'terrain.height499.decodedSamples',
    fusedRawWidth * fusedRawHeight,
    9_017_217,
  );
  let exactTerrainSamples = 0;
  let differentTerrainSamples = 0;
  let terrainSumAbsDiff = 0;
  let terrainSignedDiff = 0;
  let terrainMinAbsDiff = Number.POSITIVE_INFINITY;
  let terrainMaxAbsDiff = 0;
  let terrainDiffMinX = Number.POSITIVE_INFINITY;
  let terrainDiffMaxX = Number.NEGATIVE_INFINITY;
  const terrainDiffRows = new Set();
  for (let row = 0; row < 641; row += 1) {
    for (let column = 0; column < 641; column += 1) {
      const clientValue = heightRaw.readUInt16LE(
        (row * 641 + column) * 2,
      );
      const fusedColumn = column + 1280;
      const fusedRow = row + 896;
      const fusedValue = height499.readUInt16LE(
        ((fusedRawHeight - 1 - fusedRow) * fusedRawWidth + fusedColumn) * 2,
      );
      if (clientValue === fusedValue) {
        exactTerrainSamples += 1;
        continue;
      }
      differentTerrainSamples += 1;
      const difference = clientValue - fusedValue;
      const absolute = Math.abs(difference);
      terrainSumAbsDiff += absolute;
      terrainSignedDiff += difference;
      terrainMinAbsDiff = Math.min(terrainMinAbsDiff, absolute);
      terrainMaxAbsDiff = Math.max(terrainMaxAbsDiff, absolute);
      terrainDiffMinX = Math.min(terrainDiffMinX, column);
      terrainDiffMaxX = Math.max(terrainDiffMaxX, column);
      terrainDiffRows.add(row);
    }
  }
  equal('terrain.height499.totalSamples', exactTerrainSamples + differentTerrainSamples, 410_881);
  equal('terrain.height499.exactSamples', exactTerrainSamples, 410_772);
  equal('terrain.height499.differentSamples', differentTerrainSamples, 109);
  jsonEqual('terrain.height499.diffRows', [...terrainDiffRows], [640]);
  equal('terrain.height499.diffMinX', terrainDiffMinX, 514);
  equal('terrain.height499.diffMaxX', terrainDiffMaxX, 632);
  equal(
    'terrain.height499.rangeSamples',
    terrainDiffMaxX - terrainDiffMinX + 1,
    119,
  );
  equal(
    'terrain.height499.equalWithinDiffRange',
    119 - differentTerrainSamples,
    10,
  );
  equal('terrain.height499.sumAbsDiff', terrainSumAbsDiff, 7_542);
  equal('terrain.height499.signedDiff', terrainSignedDiff, -1_598);
  equal('terrain.height499.minAbsDiff', terrainMinAbsDiff, 2);
  equal('terrain.height499.maxAbsDiff', terrainMaxAbsDiff, 200);

  const environmentArchive = JSON.parse(
    inputs.get('environmentArchive').toString('utf8'),
  );
  const layout499 = environmentArchive.layoutsByZone?.['499'];
  check('environment.archive.499.present', Boolean(layout499), 'missing 499');
  equal('environment.archive.499.recordCount', layout499.records.length, 163);
  jsonEqual(
    'environment.archive.499.bounds',
    layout499.bounds,
    {
      minX: 0,
      minY: 13_000,
      maxX: 25_000,
      maxY: 35_000,
      width: 25_000,
      height: 22_000,
    },
  );
  const archiveRecords = layout499.records.filter(
    (record) => (
      String(record.sourceZoneId) === '400'
      && record.type === 2
    ),
  );
  equal('environment.type2.recordCount', archiveRecords.length, 27);
  equal(
    'environment.type2.uniqueAssetCount',
    new Set(archiveRecords.map((record) => record.assetId)).size,
    12,
  );
  jsonEqual(
    'environment.type2.instanceIds',
    archiveRecords.map((record) => record.instanceId),
    [
      '499:z400:16',
      '499:z400:17',
      '499:z400:18',
      '499:z400:19',
      '499:z400:20',
      '499:z400:21',
      '499:z400:22',
      '499:z400:23',
      '499:z400:24',
      '499:z400:25',
      '499:z400:26',
      '499:z400:27',
      '499:z400:28',
      '499:z400:76',
      '499:z400:77',
      '499:z400:78',
      '499:z400:79',
      '499:z400:80',
      '499:z400:99',
      '499:z400:100',
      '499:z400:101',
      '499:z400:102',
      '499:z400:109',
      '499:z400:110',
      '499:z400:141',
      '499:z400:150',
      '499:z400:151',
    ],
  );

  const mapTobBuffer = inputs.get('mapTob400');
  const infoTobBuffer = inputs.get('infoTob400');
  check(
    'tob.mapInfoBytesEqual',
    mapTobBuffer.equals(infoTobBuffer),
    'map/tob/z400.tob != zone/info/z400.tob',
  );
  const tob = parseClientTob(mapTobBuffer);
  equal('tob.kind', tob.kind, 'records');
  equal('tob.recordBytes', tob.recordBytes, 32);
  equal('tob.recordCount', tob.records.length, 204);
  jsonEqual(
    'tob.typeCounts',
    countBy(tob.records, (record) => record.type),
    EXPECTED_TOB_TYPE_COUNTS,
  );
  const tobType2Records = tob.records.filter((record) => record.type === 2);
  equal('tob.type2.count', tobType2Records.length, 27);
  jsonEqual(
    'tob.type2.indexes',
    tobType2Records.map((record) => record.index),
    [
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28,
      76, 77, 78, 79, 80, 99, 100, 101, 102, 109, 110,
      141, 150, 151,
    ],
  );
  jsonEqual(
    'tob.type2.ids',
    [...new Set(tobType2Records.map((record) => record.id))]
      .sort((left, right) => left - right),
    [18, 46, 47, 48, 49, 52, 65, 66, 67, 68, 69, 70],
  );
  check(
    'tob.type2.flagsZero',
    tobType2Records.every((record) => record.flags === 0),
    'nonzero type2 flags',
  );

  const rawFields = Object.freeze([
    'clientWorldX',
    'clientWorldY',
    'elevation',
    'transformA',
    'transformB',
    'boundExtent',
  ]);
  const recordMappingMismatches = [];
  for (const record of archiveRecords) {
    const tobRecord = tob.records[record.recordIndex];
    const raw = record.raw;
    const coordinate = record.coordinate;
    const derived = record.derivedTransform;
    const serverWorldX = raw.clientWorldX / 20;
    const serverWorldY = raw.clientWorldY / 20;
    const expected = {
      type: 2,
      id: tobRecord?.id,
      flags: 0,
      assetId: record.model?.assetId,
      serverWorldX: round(serverWorldX, 6),
      serverWorldY: round(serverWorldY, 6),
      elevationWorld: round(raw.elevation / 20, 6),
      sourceLocalX: round(serverWorldX - 10_000, 6),
      sourceLocalY: round(serverWorldY - 20_000, 6),
      modernLocalX: round(serverWorldX, 6),
      modernLocalY: round(serverWorldY - 13_000, 6),
      yawRadians: round(raw.transformA, 3),
      scale: round(raw.transformB, 3),
      inSourceBounds: true,
      inModernBounds: true,
      status: 'IN_MODERN_BOUNDS',
      flagsLowByte: 0,
      flagsHighBitSet: false,
      rotationAxis: null,
      quarterTurns: 0,
    };
    const mismatches = [];
    if (!tobRecord) {
      mismatches.push('missingTobRecord');
    } else {
      if (tobRecord.type !== 2) mismatches.push(`type=${tobRecord.type}`);
      if (tobRecord.id !== record.id) mismatches.push(`id=${tobRecord.id}/${record.id}`);
      if (tobRecord.flags !== record.flags) mismatches.push(`flags=${tobRecord.flags}/${record.flags}`);
      for (const field of rawFields) {
        if (!Object.is(tobRecord.fields?.[field], raw[field])) {
          mismatches.push(`${field}=${tobRecord.fields?.[field]}/${raw[field]}`);
        }
      }
    }
    if (record.type !== expected.type) mismatches.push('archive.type');
    if (record.flags !== expected.flags) mismatches.push('archive.flags');
    if (record.model?.assetId !== record.assetId) mismatches.push('model.assetId');
    if (!Object.is(coordinate.serverWorldX, expected.serverWorldX)) mismatches.push('coordinate.serverWorldX');
    if (!Object.is(coordinate.serverWorldY, expected.serverWorldY)) mismatches.push('coordinate.serverWorldY');
    if (!Object.is(coordinate.elevationWorld, expected.elevationWorld)) mismatches.push('coordinate.elevationWorld');
    if (!Object.is(coordinate.sourceLocalX, expected.sourceLocalX)) mismatches.push('coordinate.sourceLocalX');
    if (!Object.is(coordinate.sourceLocalY, expected.sourceLocalY)) mismatches.push('coordinate.sourceLocalY');
    if (!Object.is(coordinate.modernLocalX, expected.modernLocalX)) mismatches.push('coordinate.modernLocalX');
    if (!Object.is(coordinate.modernLocalY, expected.modernLocalY)) mismatches.push('coordinate.modernLocalY');
    if (coordinate.inSourceBounds !== expected.inSourceBounds) mismatches.push('coordinate.inSourceBounds');
    if (coordinate.inModernBounds !== expected.inModernBounds) mismatches.push('coordinate.inModernBounds');
    if (record.status !== expected.status) mismatches.push(`status=${record.status}`);
    if (record.kind !== 'building') mismatches.push(`kind=${record.kind}`);
    if (!Object.is(derived.yawRadians, expected.yawRadians)) mismatches.push('derived.yawRadians');
    if (!Object.is(derived.scale, expected.scale)) mismatches.push('derived.scale');
    if (record.flagsLowByte !== expected.flagsLowByte) mismatches.push('flagsLowByte');
    if (record.flagsHighBitSet !== expected.flagsHighBitSet) mismatches.push('flagsHighBitSet');
    if ((record.rotationBranch?.axis ?? null) !== expected.rotationAxis) mismatches.push('rotationBranch.axis');
    if (record.rotationBranch?.quarterTurns !== expected.quarterTurns) mismatches.push('rotationBranch.quarterTurns');
    if (mismatches.length > 0) {
      recordMappingMismatches.push({
        instanceId: record.instanceId,
        mismatches,
      });
    }
  }
  check(
    'tob.archive.recordMapping',
    recordMappingMismatches.length === 0,
    JSON.stringify(recordMappingMismatches.slice(0, 5)),
  );

  const buildingGrsBuffer = inputs.get('buildingGrs');
  const buildingGrsIndex = readGrsIndex(buildingGrsBuffer);
  equal('building.grs.entryCount', buildingGrsIndex.entries.length, 126);
  equal('building.grs.root', buildingGrsIndex.root, '/tobjects/building');
  const buildingEntryMap = new Map();
  for (const entry of buildingGrsIndex.entries) {
    const basename = normalizeGrsName(entry.name).split('/').pop();
    const existing = buildingEntryMap.get(basename);
    if (existing) {
      throw new Error(`duplicate building basename ${basename}`);
    }
    buildingEntryMap.set(basename, entry);
  }
  equal(
    'building.grs.uniqueBasenames',
    buildingEntryMap.size,
    buildingGrsIndex.entries.length,
  );

  const assetIdsFromRecords = [
    ...new Set(archiveRecords.map((record) => record.assetId)),
  ];
  jsonEqual(
    'environment.type2.assetIds',
    [...assetIdsFromRecords].sort(),
    Object.keys(EXPECTED_ASSET_TABLE).sort(),
  );
  const instanceCountByAsset = countBy(
    archiveRecords,
    (record) => record.assetId,
  );
  equal(
    'environment.weighted.sourceShapes.expected',
    sum(archiveRecords.map((record) => (
      EXPECTED_ASSET_TABLE[record.assetId].sourceShapes
    ))),
    464,
  );
  equal(
    'environment.weighted.skipped.expected',
    sum(archiveRecords.map((record) => (
      EXPECTED_ASSET_TABLE[record.assetId].skipped
    ))),
    420,
  );
  equal(
    'environment.weighted.outputShapes.expected',
    sum(archiveRecords.map((record) => (
      EXPECTED_ASSET_TABLE[record.assetId].outputShapes
    ))),
    44,
  );
  equal(
    'environment.weighted.vertices.expected',
    sum(archiveRecords.map((record) => (
      EXPECTED_ASSET_TABLE[record.assetId].vertices
    ))),
    3_840,
  );
  equal(
    'environment.weighted.triangles.expected',
    sum(archiveRecords.map((record) => (
      EXPECTED_ASSET_TABLE[record.assetId].triangles
    ))),
    3_118,
  );

  const assetData = new Map();
  const textureFiles = new Set();
  let uniqueSourceShapes = 0;
  let uniqueSkippedShapes = 0;
  let uniqueOutputShapes = 0;
  let uniqueVertices = 0;
  let uniqueTriangles = 0;
  let uniqueTexturedShapes = 0;
  let uniqueMaterialColorShapes = 0;
  let uniquePositionMismatches = 0;
  let uniqueIndexMismatches = 0;
  let bakeComparedValues = 0;
  let bakeWorst = null;
  let bridgeWitness = null;
  const visibilityReasonCounts = {};
  const assetResults = [];

  for (const assetId of Object.keys(EXPECTED_ASSET_TABLE)) {
    const expected = EXPECTED_ASSET_TABLE[assetId];
    const asset = environmentArchive.assets.find(
      (candidate) => candidate.id === assetId,
    );
    check(
      `asset.${assetId}.present`,
      Boolean(asset),
      `missing archive asset ${assetId}`,
    );
    equal(`asset.${assetId}.meshBytesField`, asset.meshBytes, expected.bytes);
    equal(`asset.${assetId}.meshShaField`, asset.meshSha256, expected.sha256);
    equal(`asset.${assetId}.recommendedScale`, asset.recommendedScale, 0.05);
    equal(`asset.${assetId}.sourceShapesField`, asset.summary.sourceShapes, expected.sourceShapes);
    equal(`asset.${assetId}.skippedField`, asset.summary.skippedVisibilityShapes, expected.skipped);
    equal(`asset.${assetId}.outputShapesField`, asset.summary.outputShapes, expected.outputShapes);
    equal(`asset.${assetId}.verticesField`, asset.summary.vertexCount, expected.vertices);
    equal(`asset.${assetId}.trianglesField`, asset.summary.triangleCount, expected.triangles);
    equal(`asset.${assetId}.failedComponents`, asset.summary.failedComponents, 0);
    equal(`asset.${assetId}.collisionBranchSkipped`, asset.summary.skippedVisibilityReasons?.['collision-branch-name'], 0);
    equal(`asset.${assetId}.culledShapesField`, asset.summary.skippedVisibilityReasons?.['ni-av-object-app-culled'], expected.skipped);
    equal(`asset.${assetId}.texturedField`, asset.summary.texturedShapes, expected.outputShapes);
    equal(`asset.${assetId}.materialColoredField`, asset.summary.materialColoredShapes, 0);
    equal(`asset.${assetId}.componentCount`, asset.source.components.length, 1);

    const meshPath = path.resolve(projectRoot, asset.meshPath);
    check(
      `asset.${assetId}.meshPathInsideProject`,
      meshPath.startsWith(`${projectRoot}${path.sep}`),
      meshPath,
    );
    const meshBuffer = fs.readFileSync(meshPath);
    equal(`asset.${assetId}.meshBytes`, meshBuffer.length, expected.bytes);
    equal(`asset.${assetId}.meshSha256`, sha256(meshBuffer), expected.sha256);
    const mesh = JSON.parse(meshBuffer.toString('utf8'));
    equal(`asset.${assetId}.mesh.id`, mesh.id, assetId);
    equal(`asset.${assetId}.mesh.assetId`, mesh.assetId, assetId);
    equal(`asset.${assetId}.mesh.packageFormat`, mesh.packageFormat, 'gayax-environment-mesh-v1');
    equal(`asset.${assetId}.mesh.lodCount`, mesh.lods.length, 1);
    equal(
      `asset.${assetId}.mesh.primitiveCount`,
      mesh.lods[0].primitives.length,
      expected.outputShapes,
    );

    const entryName = asset.source.normalizedEntryName;
    const entry = buildingEntryMap.get(entryName);
    check(
      `asset.${assetId}.nifEntry.present`,
      Boolean(entry),
      `missing NIF ${entryName}`,
    );
    const decodedNif = decodeGrsResource(
      buildingGrsBuffer,
      buildingGrsIndex,
      entry,
      createKeyStream(),
    );
    equal(`asset.${assetId}.nifEntry.bytes`, decodedNif.length, asset.source.entryBytes);
    equal(`asset.${assetId}.nifEntry.sha256`, sha256(decodedNif), asset.source.entrySha256);
    equal(`asset.${assetId}.nifEntry.indexHash`, entry.hash.toString('hex'), asset.source.entryIndexHashHex);
    const parsed = parseNif(decodedNif, {
      extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
    });
    equal(`asset.${assetId}.nif.blockCount`, parsed.blockCount, asset.source.blockCount);
    const lods = collectSceneLods(parsed);
    equal(`asset.${assetId}.nif.lodCount`, lods.length, 1);
    const shapes = lods[0].shapes;
    equal(`asset.${assetId}.nif.sourceShapes`, shapes.length, expected.sourceShapes);
    equal(`asset.${assetId}.nif.lodSourceShapes`, lods[0].sourceShapeCount ?? shapes.length, expected.sourceShapes);

    const rebuiltPrimitives = [];
    let skippedShapes = 0;
    let texturedShapes = 0;
    let materialColorShapes = 0;
    const assetSkipReasonCounts = {};
    let assetMaxBakeError = 0;
    let assetBakeWitness = null;
    let assetMaxPosMismatch = 0;
    let assetIndexMismatches = 0;

    for (const shape of shapes) {
      uniqueSourceShapes += 1;
      const localReason = localVisibilityReason(shape);
      const productionReason = classifyEnvironmentShapeVisibility(shape);
      equal(
        `asset.${assetId}.shape.${shape.blockIndex}.visibilityReason`,
        localReason,
        productionReason,
      );
      if (localReason) {
        skippedShapes += 1;
        uniqueSkippedShapes += 1;
        assetSkipReasonCounts[localReason] = (
          assetSkipReasonCounts[localReason] ?? 0
        ) + 1;
        visibilityReasonCounts[localReason] = (
          visibilityReasonCounts[localReason] ?? 0
        ) + 1;
        continue;
      }
      const textureFile = resolveShapeTextureFile(shape);
      if (textureFile) {
        texturedShapes += 1;
        uniqueTexturedShapes += 1;
        textureFiles.add(textureFile.pngFileName);
      } else {
        materialColorShapes += 1;
        uniqueMaterialColorShapes += 1;
      }
      check(
        `asset.${assetId}.shape.${shape.blockIndex}.hasTexture`,
        Boolean(textureFile),
        'visible shape has no texture',
      );
      check(
        `asset.${assetId}.shape.${shape.blockIndex}.noParticleSystem`,
        !shape.geometry.particleSystem,
        'unexpected particle system in building shape',
      );
      const rebuilt = rebuildVisibleShapeGeometry(shape);
      check(
        `asset.${assetId}.shape.${shape.blockIndex}.rebuilt`,
        Boolean(rebuilt),
        'rebuild returned null',
      );
      rebuiltPrimitives.push({
        shape,
        rebuilt,
      });
    }
    equal(`asset.${assetId}.sourceShapes`, shapes.length, expected.sourceShapes);
    equal(`asset.${assetId}.skippedShapes`, skippedShapes, expected.skipped);
    equal(`asset.${assetId}.outputShapes`, rebuiltPrimitives.length, expected.outputShapes);
    equal(`asset.${assetId}.texturedShapes`, texturedShapes, expected.outputShapes);
    equal(`asset.${assetId}.materialColorShapes`, materialColorShapes, 0);
    equal(`asset.${assetId}.visibility.culled`, assetSkipReasonCounts['ni-av-object-app-culled'] ?? 0, expected.skipped);
    equal(`asset.${assetId}.visibility.collisionBranch`, assetSkipReasonCounts['collision-branch-name'] ?? 0, 0);

    let assetVertices = 0;
    let assetTriangles = 0;
    const archivePrimitives = [];
    for (
      let primitiveIndex = 0;
      primitiveIndex < rebuiltPrimitives.length;
      primitiveIndex += 1
    ) {
      const { shape, rebuilt } = rebuiltPrimitives[primitiveIndex];
      const archivePrimitive = mesh.lods[0].primitives[primitiveIndex];
      check(
        `asset.${assetId}.primitive.${primitiveIndex}.present`,
        Boolean(archivePrimitive),
        `missing archive primitive ${primitiveIndex}`,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.shapeBlockIndex`,
        archivePrimitive.shapeBlockIndex,
        shape.blockIndex,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.sourceVertexCount`,
        archivePrimitive.sourceVertexCount,
        shape.geometry.vertexCount,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.sourceTriangleCount`,
        archivePrimitive.sourceTriangleCount,
        shape.geometry.triangleCount,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.vertexCount`,
        archivePrimitive.vertexCount,
        rebuilt.vertexCount,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.triangleCount`,
        archivePrimitive.triangleCount,
        rebuilt.triangleCount,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.materialOnly`,
        archivePrimitive.materialOnly,
        false,
      );
      check(
        `asset.${assetId}.primitive.${primitiveIndex}.textureId`,
        Boolean(archivePrimitive.textureId),
        'missing textureId',
      );
      const archivePositions = decodeFloat32ArrayBase64(
        archivePrimitive.buffers.positions,
      );
      const archiveIndices = decodeUint16ArrayBase64(
        archivePrimitive.buffers.indices,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.positions.bytes`,
        archivePositions.length,
        rebuilt.positions.length,
      );
      equal(
        `asset.${assetId}.primitive.${primitiveIndex}.indices.bytes`,
        archiveIndices.length,
        rebuilt.indices.length,
      );
      for (let index = 0; index < archiveIndices.length; index += 1) {
        if (archiveIndices[index] !== rebuilt.indices[index]) {
          assetIndexMismatches += 1;
          uniqueIndexMismatches += 1;
        }
      }
      for (let index = 0; index < archivePositions.length; index += 1) {
        const mismatch = Math.abs(
          archivePositions[index] - rebuilt.positions[index],
        );
        assetMaxPosMismatch = Math.max(assetMaxPosMismatch, mismatch);
        if (archivePositions[index] !== rebuilt.positions[index]) {
          uniquePositionMismatches += 1;
        }
        const bakeError = Math.abs(
          rebuilt.referencePositions[index] - archivePositions[index],
        );
        bakeComparedValues += 1;
        const vertexIndex = Math.floor(index / 3);
        const axis = index % 3;
        const candidate = {
          error: bakeError,
          key: `${assetId}|${archivePrimitive.id}|v${vertexIndex}|a${axis}`,
          assetId,
          primitiveId: archivePrimitive.id,
          sourceBlockIndex: shape.blockIndex,
          vertexIndex,
          axis,
          reconstructed: rebuilt.referencePositions[index],
          float32: archivePositions[index],
        };
        if (
          assetBakeWitness === null
          || candidate.error > assetBakeWitness.error
        ) {
          assetMaxBakeError = candidate.error;
          assetBakeWitness = candidate;
        }
        if (
          assetId === 'building-ge-bridge08'
          && archivePrimitive.id === 'c00-l0-p0005'
          && vertexIndex === 36
          && axis === 0
        ) {
          bridgeWitness = candidate;
        }
        bakeWorst = updateWorst(bakeWorst, candidate);
      }
      archivePrimitives.push({
        id: archivePrimitive.id,
        shapeBlockIndex: archivePrimitive.shapeBlockIndex,
        positions: archivePositions,
      });
      assetVertices += rebuilt.vertexCount;
      assetTriangles += rebuilt.triangleCount;
    }
    equal(`asset.${assetId}.vertices`, assetVertices, expected.vertices);
    equal(`asset.${assetId}.triangles`, assetTriangles, expected.triangles);
    equal(
      `asset.${assetId}.nif.positionExactness`,
      assetMaxPosMismatch,
      0,
    );
    equal(
      `asset.${assetId}.nif.indexMismatches`,
      assetIndexMismatches,
      0,
    );
    uniqueOutputShapes += rebuiltPrimitives.length;
    uniqueVertices += assetVertices;
    uniqueTriangles += assetTriangles;
    assetData.set(assetId, {
      asset,
      expected,
      mesh,
      primitives: archivePrimitives,
      vertices: assetVertices,
      triangles: assetTriangles,
      bakeWorst: assetBakeWitness,
    });
    assetResults.push({
      assetId,
      bytes: expected.bytes,
      sha256: expected.sha256,
      sourceShapes: shapes.length,
      skipped: skippedShapes,
      outputShapes: rebuiltPrimitives.length,
      vertices: assetVertices,
      triangles: assetTriangles,
      nifEntryBytes: decodedNif.length,
      nifEntrySha256: sha256(decodedNif),
      maxPositionError: assetMaxPosMismatch,
      indexMismatches: assetIndexMismatches,
      bakeMaxError: assetMaxBakeError,
    });
  }

  jsonEqual(
    'environment.visibility.reasonCounts',
    sortedObject(Object.entries(visibilityReasonCounts)),
    {
      'ni-av-object-app-culled': 354,
    },
  );
  equal('environment.unique.sourceShapes', uniqueSourceShapes, 381);
  equal('environment.unique.skippedShapes', uniqueSkippedShapes, 354);
  equal('environment.unique.outputShapes', uniqueOutputShapes, 27);
  equal('environment.unique.vertices', uniqueVertices, 3_101);
  equal('environment.unique.triangles', uniqueTriangles, 2_470);
  equal('environment.unique.texturedShapes', uniqueTexturedShapes, 27);
  equal('environment.unique.materialColorShapes', uniqueMaterialColorShapes, 0);
  equal('environment.unique.textureCount', textureFiles.size, 16);
  jsonEqual(
    'environment.unique.textureFiles',
    [...textureFiles].sort(),
    EXPECTED_TEXTURE_FILES,
  );
  equal('environment.unique.positionMismatches', uniquePositionMismatches, 0);
  equal('environment.unique.indexMismatches', uniqueIndexMismatches, 0);
  equal('environment.unique.bakeComparedValues', bakeComparedValues, 3_101 * 3);
  equal(
    'environment.unique.bakeMaxError',
    bakeWorst?.error ?? null,
    0.000244140625,
  );
  check(
    'environment.bridgeBakeWitness.present',
    bridgeWitness !== null,
    'bridge witness not captured',
  );
  equal('environment.bridgeBakeWitness.sourceBlockIndex', bridgeWitness.sourceBlockIndex, 34);
  equal('environment.bridgeBakeWitness.primitiveId', bridgeWitness.primitiveId, 'c00-l0-p0005');
  equal('environment.bridgeBakeWitness.vertexIndex', bridgeWitness.vertexIndex, 36);
  equal('environment.bridgeBakeWitness.axis', bridgeWitness.axis, 0);
  equal('environment.bridgeBakeWitness.reconstructed', bridgeWitness.reconstructed, -5688.256103515625);
  equal('environment.bridgeBakeWitness.float32', bridgeWitness.float32, -5688.255859375);
  equal('environment.bridgeBakeWitness.error', bridgeWitness.error, 0.000244140625);

  equal(
    'environment.weighted.instanceCount',
    archiveRecords.length,
    27,
  );
  equal(
    'environment.weighted.sourceShapes',
    sum(archiveRecords.map((record) => assetData.get(record.assetId).expected.sourceShapes)),
    464,
  );
  equal(
    'environment.weighted.skippedShapes',
    sum(archiveRecords.map((record) => assetData.get(record.assetId).expected.skipped)),
    420,
  );
  equal(
    'environment.weighted.outputShapes',
    sum(archiveRecords.map((record) => assetData.get(record.assetId).expected.outputShapes)),
    44,
  );
  equal(
    'environment.weighted.vertices',
    sum(archiveRecords.map((record) => assetData.get(record.assetId).vertices)),
    3_840,
  );
  equal(
    'environment.weighted.triangles',
    sum(archiveRecords.map((record) => assetData.get(record.assetId).triangles)),
    3_118,
  );
  equal(
    'environment.weighted.bakeComparedValues',
    sum(archiveRecords.map((record) => assetData.get(record.assetId).vertices * 3)),
    11_520,
  );
  const bridgeRecords = archiveRecords.filter(
    (record) => record.assetId === 'building-ge-bridge08',
  );
  equal('environment.bridgeInstanceCount', bridgeRecords.length, 1);
  equal('environment.bridgeInstanceId', bridgeRecords[0].instanceId, '499:z400:141');

  const productionScene = getEnvironmentSceneLayout('499');
  check(
    'production.scene.499.present',
    Boolean(productionScene),
    'missing production scene 499',
  );
  equal(
    'production.scene.499.recordCount',
    productionScene.records.length,
    layout499.records.length,
  );
  const productionRecords = productionScene.records.filter(
    (record) => (
      String(record.sourceZoneId) === '400'
      && record.type === 2
    ),
  );
  equal('production.type2.recordCount', productionRecords.length, 27);
  const productionRecordById = new Map(
    productionRecords.map((record) => [record.instanceId, record]),
  );
  const productionNormalizationMismatches = [];
  for (const archiveRecord of archiveRecords) {
    const productionRecord = productionRecordById.get(archiveRecord.instanceId);
    if (!productionRecord) {
      productionNormalizationMismatches.push({
        instanceId: archiveRecord.instanceId,
        field: 'missing',
      });
      continue;
    }
    const fields = [
      ['x', productionRecord.x, archiveRecord.coordinate.modernLocalX],
      ['y', productionRecord.y, archiveRecord.coordinate.modernLocalY],
      ['elevationWorld', productionRecord.elevationWorld, archiveRecord.coordinate.elevationWorld],
      ['yawRadians', productionRecord.yawRadians, archiveRecord.derivedTransform.yawRadians],
      ['scale', productionRecord.scale, archiveRecord.derivedTransform.scale],
      ['flags', productionRecord.flags, archiveRecord.flags],
    ];
    for (const [field, actual, expected] of fields) {
      if (!Object.is(actual, expected)) {
        productionNormalizationMismatches.push({
          instanceId: archiveRecord.instanceId,
          field,
          actual,
          expected,
        });
      }
    }
    for (const rawField of rawFields) {
      if (!Object.is(productionRecord.raw[rawField], archiveRecord.raw[rawField])) {
        productionNormalizationMismatches.push({
          instanceId: archiveRecord.instanceId,
          field: `raw.${rawField}`,
          actual: productionRecord.raw[rawField],
          expected: archiveRecord.raw[rawField],
        });
      }
    }
  }
  check(
    'production.normalization.alignment',
    productionNormalizationMismatches.length === 0,
    JSON.stringify(productionNormalizationMismatches.slice(0, 5)),
  );

  const bounds = productionScene.bounds;
  let matrixRawWorst = null;
  let matrixDerivedWorst = null;
  let anchorOriginWorst = null;
  let matrixVertexCount = 0;
  let matrixCompareCount = 0;
  const anchorVertexErrors = {};
  const anchorOriginErrors = {};
  const matrixWitnesses = new Map();

  for (const archiveRecord of archiveRecords) {
    const productionRecord = productionRecordById.get(archiveRecord.instanceId);
    const data = assetData.get(archiveRecord.assetId);
    const meshPackage = getEnvironmentMeshPackage(archiveRecord.assetId);
    check(
      `production.mesh.${archiveRecord.instanceId}.present`,
      Boolean(meshPackage),
      `missing production mesh package for ${archiveRecord.assetId}`,
    );
    equal(
      `production.mesh.${archiveRecord.instanceId}.primitiveCount`,
      meshPackage.lods[0].primitives.length,
      data.expected.outputShapes,
    );
    const { placement, matrix } = buildEnvironmentModelMatrix(
      productionRecord,
      {
        elevation: productionRecord.elevationWorld,
        bounds: data.asset.bounds,
        recommendedScale: data.asset.recommendedScale,
        anchorToTerrain: false,
      },
    );
    equal(
      `production.matrix.${archiveRecord.instanceId}.terrainAnchored`,
      placement.terrainAnchored,
      false,
    );
    equal(
      `production.matrix.${archiveRecord.instanceId}.elevationAuthoritative`,
      placement.elevationAuthoritative,
      true,
    );
    equal(
      `production.matrix.${archiveRecord.instanceId}.groundOffset`,
      placement.groundOffset,
      0,
    );
    approx(
      `production.matrix.${archiveRecord.instanceId}.scale`,
      placement.scale,
      0.05 * archiveRecord.derivedTransform.scale,
      1e-12,
    );

    const rawReference = createRawReferenceTransform(
      archiveRecord.raw,
      bounds,
    );
    const derivedReference = createDerivedReferenceTransform(
      productionRecord,
      archiveRecord,
      bounds,
    );
    const rawOrigin = rawReference(0, 0, 0);
    const productionOrigin = [matrix[12], matrix[13], matrix[14]];
    const originErrors = rawOrigin.map((value, axis) => (
      Math.abs(productionOrigin[axis] - value)
    ));
    const originError = Math.max(...originErrors);
    anchorOriginWorst = updateWorst(anchorOriginWorst, {
      error: originError,
      key: archiveRecord.instanceId,
      instanceId: archiveRecord.instanceId,
      assetId: archiveRecord.assetId,
      productionOrigin,
      rawReferenceOrigin: rawOrigin,
      axisErrors: originErrors,
    });
    if (ANCHOR_INSTANCE_IDS.includes(archiveRecord.instanceId)) {
      anchorOriginErrors[archiveRecord.instanceId] = originError;
    }

    let instanceRawWorst = null;
    let instanceDerivedWorst = null;
    for (
      let primitiveIndex = 0;
      primitiveIndex < meshPackage.lods[0].primitives.length;
      primitiveIndex += 1
    ) {
      const primitive = meshPackage.lods[0].primitives[primitiveIndex];
      const positions = decodeFloat32ArrayBase64(
        primitive.buffers.positions,
      );
      const vertexCount = Math.floor(positions.length / 3);
      matrixVertexCount += vertexCount;
      for (let vertex = 0; vertex < vertexCount; vertex += 1) {
        const offset = vertex * 3;
        const localX = positions[offset];
        const localY = positions[offset + 1];
        const localZ = positions[offset + 2];
        const productionWorld = applyModelMatrix(
          matrix,
          localX,
          localY,
          localZ,
        );
        const rawWorld = rawReference(localX, localY, localZ);
        const derivedWorld = derivedReference(localX, localY, localZ);
        for (let axis = 0; axis < 3; axis += 1) {
          matrixCompareCount += 1;
          const rawError = Math.abs(
            productionWorld[axis] - rawWorld[axis],
          );
          const rawCandidate = {
            error: rawError,
            key: `${archiveRecord.instanceId}|${primitive.id}|v${vertex}|a${axis}`,
            instanceId: archiveRecord.instanceId,
            assetId: archiveRecord.assetId,
            primitiveId: primitive.id,
            vertexIndex: vertex,
            axis,
            production: productionWorld[axis],
            reference: rawWorld[axis],
          };
          matrixRawWorst = updateWorst(matrixRawWorst, rawCandidate);
          instanceRawWorst = updateWorst(instanceRawWorst, rawCandidate);

          const derivedError = Math.abs(
            productionWorld[axis] - derivedWorld[axis],
          );
          const derivedCandidate = {
            error: derivedError,
            key: `${archiveRecord.instanceId}|${primitive.id}|v${vertex}|a${axis}`,
            instanceId: archiveRecord.instanceId,
            assetId: archiveRecord.assetId,
            primitiveId: primitive.id,
            vertexIndex: vertex,
            axis,
            production: productionWorld[axis],
            reference: derivedWorld[axis],
          };
          matrixDerivedWorst = updateWorst(
            matrixDerivedWorst,
            derivedCandidate,
          );
          instanceDerivedWorst = updateWorst(
            instanceDerivedWorst,
            derivedCandidate,
          );
        }
      }
    }
    if (ANCHOR_INSTANCE_IDS.includes(archiveRecord.instanceId)) {
      anchorVertexErrors[archiveRecord.instanceId] = instanceRawWorst.error;
    }
    if (archiveRecord.instanceId === '499:z400:16') {
      matrixWitnesses.set('499:z400:16', {
        placement,
        matrix: Array.from(matrix),
        productionOrigin,
        rawReferenceOrigin: rawOrigin,
      });
    }
  }
  equal('matrix.vertexCount', matrixVertexCount, 3_840);
  equal('matrix.compareCount', matrixCompareCount, 3_840 * 3);
  equal(
    'matrix.rawReference.maxError',
    matrixRawWorst?.error ?? null,
    0.0003951962517021457,
  );
  check(
    'matrix.rawReference.worst',
    matrixRawWorst?.instanceId === '499:z400:22'
      && matrixRawWorst?.assetId === 'building-ge-tru-ston05'
      && matrixRawWorst?.primitiveId === 'c00-l0-p0000'
      && matrixRawWorst?.vertexIndex === 5
      && matrixRawWorst?.axis === 2,
    JSON.stringify(matrixRawWorst),
  );
  equal(
    'matrix.derivedReference.maxError',
    matrixDerivedWorst?.error ?? null,
    0.0003920701456081588,
  );
  check(
    'matrix.derivedReference.worst',
    matrixDerivedWorst?.instanceId === '499:z400:102'
      && matrixDerivedWorst?.assetId === 'building-es-stone06'
      && matrixDerivedWorst?.primitiveId === 'c00-l0-p0000'
      && matrixDerivedWorst?.vertexIndex === 49
      && matrixDerivedWorst?.axis === 2,
    JSON.stringify(matrixDerivedWorst),
  );
  equal(
    'matrix.anchorOrigin.maxError',
    anchorOriginWorst?.error ?? null,
    0.0003906250021827873,
  );
  const expectedAnchorOriginErrors = Object.freeze({
    '499:z400:16': 0.0003906249985448085,
    '499:z400:17': 0.0003906249985448085,
    '499:z400:18': 0.0003906249985448085,
    '499:z400:19': 0.00019531250109139364,
  });
  for (const instanceId of ANCHOR_INSTANCE_IDS) {
    approx(
      `matrix.anchorOrigin.${instanceId}`,
      anchorOriginErrors[instanceId],
      expectedAnchorOriginErrors[instanceId],
      1e-12,
    );
    check(
      `matrix.anchorVertex.${instanceId}.bounded`,
      anchorVertexErrors[instanceId] < 0.0004,
      `${anchorVertexErrors[instanceId]}`,
    );
  }
  const anchor16Matrix = matrixWitnesses.get('499:z400:16');
  approx(
    'matrix.anchor16.scale',
    anchor16Matrix.placement.scale,
    0.0735,
    1e-12,
  );
  jsonEqual(
    'matrix.anchor16.translation',
    anchor16Matrix.productionOrigin,
    [11955.650390625, 27.02229881286621, 8063],
  );

  const clientSample = createClientHeightSampler(heightRaw);
  const serverSample = createServerHeightSampler(height499, terrain499);
  let samplerDifferenceWorst = null;
  const elevationRows = [];
  for (const archiveRecord of archiveRecords) {
    const productionRecord = productionRecordById.get(archiveRecord.instanceId);
    const clientZ = clientSample(
      productionRecord.x,
      productionRecord.y,
    );
    const serverZ = serverSample(
      productionRecord.x,
      productionRecord.y,
    );
    const difference = Math.abs(clientZ - serverZ);
    samplerDifferenceWorst = updateWorst(samplerDifferenceWorst, {
      error: difference,
      key: archiveRecord.instanceId,
      instanceId: archiveRecord.instanceId,
      assetId: archiveRecord.assetId,
      clientZ,
      serverZ,
    });
    const rawSourceElevation = archiveRecord.raw.elevation / 20;
    elevationRows.push({
      instanceId: archiveRecord.instanceId,
      assetId: archiveRecord.assetId,
      x: productionRecord.x,
      y: productionRecord.y,
      sourceElevationWorld: productionRecord.elevationWorld,
      rawSourceElevationWorld: rawSourceElevation,
      clientTerrainZ: clientZ,
      terrainZ: serverZ,
      terrainMinusSource: serverZ - productionRecord.elevationWorld,
      terrainMinusRawSource: serverZ - rawSourceElevation,
    });
  }
  equal('terrain.sampler.maxDifference', samplerDifferenceWorst.error, 2.7355895326763857e-13);
  equal('terrain.sampler.worstInstance', samplerDifferenceWorst.instanceId, '499:z400:18');
  check(
    'terrain.sampler.withinFloatingTolerance',
    samplerDifferenceWorst.error <= 1e-11,
    `${samplerDifferenceWorst.error}`,
  );
  const elevationById = new Map(
    elevationRows.map((row) => [row.instanceId, row]),
  );
  const expectedAnchorElevations = Object.freeze({
    '499:z400:16': Object.freeze({
      source: 27.022299,
      rawSource: 27.02229919433594,
      terrain: 35.76573696000005,
      gap: 8.743437960000048,
      rawGap: 8.74343776566406,
      clientSampleDifference: 9.237055564881302e-14,
    }),
    '499:z400:17': Object.freeze({
      source: 18.2032,
      rawSource: 18.203199768066405,
      terrain: 38.037051136000265,
      gap: 19.833851136000266,
      rawGap: 19.83385136793386,
    }),
    '499:z400:18': Object.freeze({
      source: 1.229815,
      rawSource: 1.2298150062561035,
      terrain: 30.66446028799992,
      gap: 29.43464528799992,
      rawGap: 29.434645281743816,
    }),
    '499:z400:19': Object.freeze({
      source: 38.75235,
      rawSource: 38.752349853515625,
      terrain: 56.369091839999875,
      gap: 17.616741839999875,
      rawGap: 17.61674198648425,
    }),
  });
  const anchorElevationResults = [];
  for (const instanceId of ANCHOR_INSTANCE_IDS) {
    const row = elevationById.get(instanceId);
    const expected = expectedAnchorElevations[instanceId];
    approx(`elevation.${instanceId}.source`, row.sourceElevationWorld, expected.source, 1e-12);
    approx(`elevation.${instanceId}.rawSource`, row.rawSourceElevationWorld, expected.rawSource, 1e-12);
    approx(`elevation.${instanceId}.terrain`, row.terrainZ, expected.terrain, 1e-12);
    approx(`elevation.${instanceId}.gap`, row.terrainMinusSource, expected.gap, 1e-12);
    approx(`elevation.${instanceId}.rawGap`, row.terrainMinusRawSource, expected.rawGap, 1e-12);
    anchorElevationResults.push({
      instanceId,
      assetId: row.assetId,
      sourceElevationWorld: row.sourceElevationWorld,
      rawSourceElevationWorld: row.rawSourceElevationWorld,
      terrainZ: row.terrainZ,
      terrainMinusSource: row.terrainMinusSource,
      terrainMinusRawSource: row.terrainMinusRawSource,
    });
  }
  const anchor16Row = elevationById.get('499:z400:16');
  approx(
    'elevation.499z40016.clientSamplerDifference',
    Math.abs(anchor16Row.clientTerrainZ - anchor16Row.terrainZ),
    expectedAnchorElevations['499:z400:16'].clientSampleDifference,
    1e-15,
  );

  const elevationGaps = elevationRows.map((row) => row.terrainMinusSource);
  const minGapRow = elevationRows.reduce((best, row) => (
    row.terrainMinusSource < best.terrainMinusSource ? row : best
  ));
  const maxGapRow = elevationRows.reduce((best, row) => (
    row.terrainMinusSource > best.terrainMinusSource ? row : best
  ));
  const nonBridgeRows = elevationRows.filter(
    (row) => row.assetId !== 'building-ge-bridge08',
  );
  const nonBridgeMinRow = nonBridgeRows.reduce((best, row) => (
    row.terrainMinusSource < best.terrainMinusSource ? row : best
  ));
  const withinThreeMeters = elevationRows.filter(
    (row) => Math.abs(row.terrainMinusSource) <= 3,
  ).length;
  const elevationSummary = {
    count: elevationRows.length,
    min: minGapRow.terrainMinusSource,
    minInstanceId: minGapRow.instanceId,
    minAssetId: minGapRow.assetId,
    median: median(elevationGaps),
    max: maxGapRow.terrainMinusSource,
    maxInstanceId: maxGapRow.instanceId,
    mean: sum(elevationGaps) / elevationGaps.length,
    nonBridgeCount: nonBridgeRows.length,
    nonBridgeMin: nonBridgeMinRow.terrainMinusSource,
    nonBridgeMinInstanceId: nonBridgeMinRow.instanceId,
    nonBridgeMinAssetId: nonBridgeMinRow.assetId,
    nonBridgeMedian: median(nonBridgeRows.map((row) => row.terrainMinusSource)),
    withinThreeMeters,
  };
  equal('elevation.summary.min', elevationSummary.min, -409.8);
  equal('elevation.summary.minInstanceId', elevationSummary.minInstanceId, '499:z400:141');
  equal('elevation.summary.minAssetId', elevationSummary.minAssetId, 'building-ge-bridge08');
  approx('elevation.summary.median', elevationSummary.median, 17.846787559999857, 1e-9);
  approx('elevation.summary.max', elevationSummary.max, 29.43464528799992, 1e-9);
  equal('elevation.summary.maxInstanceId', elevationSummary.maxInstanceId, '499:z400:18');
  approx('elevation.summary.mean', elevationSummary.mean, 1.0830751822221993, 1e-9);
  equal('elevation.summary.nonBridgeCount', elevationSummary.nonBridgeCount, 26);
  approx('elevation.summary.nonBridgeMin', elevationSummary.nonBridgeMin, 4.3638400000000495, 1e-9);
  equal('elevation.summary.nonBridgeMinInstanceId', elevationSummary.nonBridgeMinInstanceId, '499:z400:151');
  equal('elevation.summary.nonBridgeMinAssetId', elevationSummary.nonBridgeMinAssetId, 'building-es-debris03');
  approx('elevation.summary.nonBridgeMedian', elevationSummary.nonBridgeMedian, 18.29499957999993, 1e-9);
  equal('elevation.summary.withinThreeMeters', elevationSummary.withinThreeMeters, 0);

  const bridgeBakeInstanceWitness = {
    instanceId: '499:z400:141',
    assetId: 'building-ge-bridge08',
    primitiveId: bridgeWitness.primitiveId,
    sourceBlockIndex: bridgeWitness.sourceBlockIndex,
    vertexIndex: bridgeWitness.vertexIndex,
    axis: bridgeWitness.axis,
    reconstructed: bridgeWitness.reconstructed,
    float32: bridgeWitness.float32,
    error: bridgeWitness.error,
  };
  equal(
    'environment.weighted.bakeMaxError',
    Math.max(
      ...archiveRecords.map((record) => (
        assetData.get(record.assetId).bakeWorst?.error ?? 0
      )),
    ),
    0.000244140625,
  );

  const passed = checks.filter((entry) => entry.pass).length;
  const failed = checks.length - passed;
  const report = {
    schemaVersion: SCHEMA_VERSION,
    status: failed === 0 ? 'PASS' : 'FAIL',
    staticOnly: true,
    runtimeClaim: false,
    round: ROUND,
    verification: {
      total: checks.length,
      passed,
      failed,
      checks,
    },
    inputs: E172_INPUT_SPECS.map((spec) => ({
      key: spec.key,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      sha256: spec.sha256,
    })),
    binary: {
      pe,
      spans: spanResults,
      callAnchors: callAnchorResults,
      decompiled: decompileResults,
      virtualZero: {
        va: '0x008c0bb4',
        bytes: 12,
        section: virtualZeroMapping.sectionName,
        offsetInSection: `0x${virtualZeroMapping.offsetInSection.toString(16)}`,
        rawAvailable: virtualZeroMapping.rawAvailable,
        virtualZeroBytes: virtualZeroMapping.virtualZeroBytes,
      },
      strings: stringSpecs.map((spec) => ({
        id: spec.id,
        va: `0x${spec.va.toString(16)}`,
        fileOffset: `0x${spec.fileOffset.toString(16)}`,
        text: spec.text,
      })),
    },
    terrainWorldChain: {
      grsEntryCount: zoneGrsIndex.entries.length,
      kindCounts: terrainKindCounts,
      tiles: {
        grid: [10, 10],
        tileCells: 64,
        composed: [641, 641],
        seamOverlaps: 11_619,
      },
      rawHashes: EXPECTED_RAW_HASHES,
      targetTile: {
        name: '/h10231042.raw',
        sha256: sha256(targetTile),
        corners: targetCorners,
      },
      fusedHeight499Comparison: {
        total: exactTerrainSamples + differentTerrainSamples,
        exact: exactTerrainSamples,
        different: differentTerrainSamples,
        diffRows: [...terrainDiffRows],
        diffMinX: terrainDiffMinX,
        diffMaxX: terrainDiffMaxX,
        rangeSamples: terrainDiffMaxX - terrainDiffMinX + 1,
        equalWithinRange: 119 - differentTerrainSamples,
        sumAbsDiff: terrainSumAbsDiff,
        signedDiff: terrainSignedDiff,
        minAbsDiff: terrainMinAbsDiff,
        maxAbsDiff: terrainMaxAbsDiff,
      },
      clientVsServerSampler: {
        maxDifference: samplerDifferenceWorst.error,
        worstInstanceId: samplerDifferenceWorst.instanceId,
        clientZ: samplerDifferenceWorst.clientZ,
        serverZ: samplerDifferenceWorst.serverZ,
      },
    },
    environmentAndTob: {
      archiveLayoutRecordCount: layout499.records.length,
      sourceZone400Type2Records: archiveRecords.length,
      uniqueAssets: assetIdsFromRecords.length,
      assetCountsByInstance: instanceCountByAsset,
      tobRecordCount: tob.records.length,
      tobTypeCounts: countBy(tob.records, (record) => record.type),
      assets: assetResults,
      uniqueTotals: {
        sourceShapes: uniqueSourceShapes,
        skippedShapes: uniqueSkippedShapes,
        outputShapes: uniqueOutputShapes,
        vertices: uniqueVertices,
        triangles: uniqueTriangles,
        texturedShapes: uniqueTexturedShapes,
        materialColorShapes: uniqueMaterialColorShapes,
        textureCount: textureFiles.size,
        positionMismatches: uniquePositionMismatches,
        indexMismatches: uniqueIndexMismatches,
        bakeComparedValues,
        bakeMaxError: bakeWorst.error,
        bridgeBakeWitness: bridgeBakeInstanceWitness,
      },
      weightedTotals: {
        instances: archiveRecords.length,
        sourceShapes: 464,
        skippedShapes: 420,
        outputShapes: 44,
        vertices: 3_840,
        triangles: 3_118,
        bakeComparedValues: 11_520,
        bakeMaxError: 0.000244140625,
      },
    },
    staticMatrixClosure: {
      productionAlignmentMismatches: productionNormalizationMismatches.length,
      vertexCount: matrixVertexCount,
      matrixCompareCount,
      rawTobReference: {
        maxError: matrixRawWorst.error,
        worst: matrixRawWorst,
        anchorOriginErrors,
        anchorVertexErrors,
      },
      derivedReference: {
        maxError: matrixDerivedWorst.error,
        worst: matrixDerivedWorst,
      },
      anchorOriginWorst,
      anchor16: {
        placement: anchor16Matrix.placement,
        translation: anchor16Matrix.productionOrigin,
        matrix: anchor16Matrix.matrix,
        rawReferenceOrigin: anchor16Matrix.rawReferenceOrigin,
      },
      rendererPath: {
        environmentLayerAnchorToTerrain: false,
        elevationSource: 'sceneRecordAuthoritativeElevation(record)',
        evidenceScope: 'static source inspection and exported matrix recomputation only',
      },
    },
    sourceElevation: {
      anchors: anchorElevationResults,
      allTwentySeven: elevationSummary,
      withinThreeMeters: withinThreeMeters,
    },
    residuals: OPEN_RESIDUALS,
  };
  return report;
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(scriptPath)
) {
  const report = verifyE172BuildingSourceElevationStaticMatrixClosure();
  process.stdout.write(stableJson(report));
  process.exitCode = report.verification.failed === 0 ? 0 : 1;
}
