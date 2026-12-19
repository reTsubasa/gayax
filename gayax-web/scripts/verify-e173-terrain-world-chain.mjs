#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildEnvironmentModelMatrix } from '../public/world-renderer.js';
import {
  decodeTerrainPatch,
  sampleTerrainPatchElevation,
  terrainPatchFlag,
  terrainPatchRawHeight,
} from '../public/terrain-patch-codec.js';
import {
  composeClientTerrain,
  parseClientTerrainChunkName,
} from '../src/client-terrain-format.js';
import { parseTobBuffer } from '../src/environment-layout.js';
import { decodeTerrainHeights } from '../src/terrain-format.js';
import { getTerrain, getTerrainHeight } from '../src/terrain.js';
import { buildTerrainPatch } from '../src/terrain-patches.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsIndex,
} from './grs.js';

export const SCHEMA_VERSION = 1;

export const ROUND = Object.freeze({
  date: '2026-12-20',
  index: 153,
  evidenceId: 'E173',
  routeKey: 'R153E173',
  primaryRoutes: Object.freeze(['RR-06', 'RR-07', 'RR-02']),
  status: 'static-cross-check-closed-runtime-open',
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

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'clientBinary',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    role: 'original-client-pe32-binary',
  }),
  Object.freeze({
    id: 'zone400Grs',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/400.grs',
    bytes: 8_481_489,
    sha256:
      '1fc0bdd677bd6b3c82c7c52da88ddf1954f2d91f6d09cf150cf000e4ed3c7bb7',
    role: 'original-client-zone400-grs-package',
  }),
  Object.freeze({
    id: 'content',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    bytes: 31_018_491,
    sha256:
      'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    role: 'frozen-server-content-zones-and-bounds',
  }),
  Object.freeze({
    id: 'environment',
    logicalPath: 'gayax-web/imports/gayax-environment.json',
    bytes: 61_480_786,
    sha256:
      'bbec816c1443e3e6f00274bf8c541d5a01e618d7483e610b3b847d6acc8aa2a4',
    role: 'frozen-environment-layout-archive',
  }),
  Object.freeze({
    id: 'terrainMetadata',
    logicalPath: 'gayax-web/imports/gayax-terrain.json',
    bytes: 231_287,
    sha256:
      '2e98c232b7212b1ec258ce617fc534da347d964fa6dec3a0feb193731a064cdd',
    role: 'frozen-server-terrain-metadata',
  }),
  Object.freeze({
    id: 'height499',
    logicalPath:
      'gayax-web/imports/gayax-server/zoned/height499.raw',
    bytes: 18_034_434,
    sha256:
      '95198fb3c8f956bc386cd881139d66952802fc8fa7a8fbc641fa3de7977a8b5e',
    role: 'frozen-server-zone499-fused-height',
  }),
  Object.freeze({
    id: 'tinfo499',
    logicalPath:
      'gayax-web/imports/gayax-server/zoned/tinfo499.raw',
    bytes: 9_011_200,
    sha256:
      'eadac16d76de87d8dc64564e27425bc0bf7920cffd14a29a1d1bc5e01f3ea887',
    role: 'frozen-server-zone499-fused-tinfo',
  }),
  Object.freeze({
    id: 'z400MapTob',
    logicalPath:
      'gayax-web/imports/gayax-client/map/tob/z400.tob',
    bytes: 6_528,
    sha256:
      '7cfcec045fd151a291a62d09b23b4442049f92c6bb115cf6bf11c7fe2b38378d',
    role: 'original-client-map-tob-zone400',
  }),
  Object.freeze({
    id: 'z400InfoTob',
    logicalPath:
      'gayax-web/imports/gayax-client/zone/info/z400.tob',
    bytes: 6_528,
    sha256:
      '7cfcec045fd151a291a62d09b23b4442049f92c6bb115cf6bf11c7fe2b38378d',
    role: 'original-client-zone-info-tob-zone400-copy',
  }),
  Object.freeze({
    id: 'buildingMesh',
    logicalPath:
      'gayax-web/imports/gayax-environment-assets/meshes/building-ge-tru-ston04.json',
    bytes: 13_213,
    sha256:
      'fc5486237087debc29dcaf277e98c6c46ebdc62019acc6846c164d81930744af',
    role: 'frozen-building-ge-tru-ston04-static-mesh',
  }),
]);

export const INPUT_SPEC_BY_ID = Object.freeze(
  Object.fromEntries(INPUT_SPECS.map((spec) => [spec.id, spec])),
);

export const EXPECTED_PE = Object.freeze({
  peOffset: 0x148,
  machine: 0x014c,
  optionalMagic: 0x010b,
  imageBase: 0x00400000,
  sizeOfImage: 0x004d2000,
  sections: Object.freeze([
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
      virtualSize: 0xd4914,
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
  ]),
});

export const FUNCTION_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'FUN_0057b520',
    va: 0x0057b520,
    spanBytes: 1_149,
    role: 'terrain-h-w-f-chunk-open-read',
    sha256:
      '413309ea5bc8b45bd0d9e9294fff50b8aec524b54e0bf8cf4011188c5a4c43a1',
  }),
  Object.freeze({
    id: 'FUN_0057f290',
    va: 0x0057f290,
    spanBytes: 1_071,
    role: 'terrain-9x9-patch-mesh-and-uv-builder',
    sha256:
      '336cca72f936d13a5e01959566666444fc324184b666782bd31fff66a33d0787',
  }),
  Object.freeze({
    id: 'FUN_0057fd30',
    va: 0x0057fd30,
    spanBytes: 3_933,
    role: 'terrain-65x65-chunk-mesh-and-node-origin-builder',
    sha256:
      'c10aa79dac2a28596fd0bc7293a786631d4d96de30943eebb89226e07ea97303',
  }),
  Object.freeze({
    id: 'FUN_0057f820',
    va: 0x0057f820,
    spanBytes: 770,
    role: 'quality5-zone-map-lg-dds-loader',
    sha256:
      'ca0c79485525bff2f5d32aa507aef189c492125363bbd6faacf1c75f94f41b2d',
  }),
  Object.freeze({
    id: 'FUN_005914f0',
    va: 0x005914f0,
    spanBytes: 482,
    role: 'file-or-memory-buffer-read-copy-helper',
    sha256:
      '84ea647b3854eb47cf9700a05a6452542c3b71ccdc4f5c1394ade90b258a2ff7',
  }),
  Object.freeze({
    id: 'FUN_0059c760',
    va: 0x0059c760,
    spanBytes: 101,
    role: 'terrain-node-allocation-constructor-entry',
    sha256:
      '9ef86199e73824d9ff2df6034bf0a09169d92797d37954bc4985245f664388b5',
  }),
  Object.freeze({
    id: 'FUN_0059b470',
    va: 0x0059b470,
    spanBytes: 119,
    role: 'terrain-node-constructor-calls-node-initializer',
    sha256:
      '72eb0a16e31450de94359c3d8f1df07f53edcefd19258d6cf03dd0aab0809e77',
  }),
  Object.freeze({
    id: 'FUN_00598bb0',
    va: 0x00598bb0,
    spanBytes: 152,
    role: 'scene-node-initializer-calls-transform-initializer',
    sha256:
      'eb4690bbb8987b51f488ff382744e9caa5bff0241258b946d636ca9f7b204399',
  }),
  Object.freeze({
    id: 'FUN_005b7e40',
    va: 0x005b7e40,
    spanBytes: 255,
    role: 'initializes-two-node-transform-blocks',
    sha256:
      '2a0d7541e9134e71b36adb566c64c2dde6c8fa1ff0124b93f4ecb08c147f8c41',
  }),
  Object.freeze({
    id: 'FUN_005c9cb0',
    va: 0x005c9cb0,
    spanBytes: 47,
    role: 'writes-identity-3x3-and-unit-scale-slot',
    sha256:
      '4a990f4b8e6c3d787270a3aa6ceb6e0454f3fff29cd265f9a8524511a3ebe3b7',
  }),
  Object.freeze({
    id: 'FUN_005bae30',
    va: 0x005bae30,
    spanBytes: 34,
    role: 'writes-nine-float32-identity-matrix-elements',
    sha256:
      'b89111e12b7a596faa6ab8230aac4084c4252113a17aea8c13a7f26e185e81ca',
  }),
]);

export const CONSTANT_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'tileClientUnits',
    va: 0x0066ec74,
    bytesHex: '00401c43',
    expected: 156.25,
    role: 'client-vertex-spacing',
  }),
  Object.freeze({
    id: 'heightBiasAndChunkSize',
    va: 0x0066e990,
    bytesHex: '00401c46',
    expected: 10_000,
    role: 'height-bias-and-chunk-world-size',
  }),
  Object.freeze({
    id: 'textureInvGrid',
    va: 0x0067c28c,
    bytesHex: 'cdcccc3a',
    expected: Math.fround(1 / 640),
    role: 'terrain-grid-uv-normalization',
  }),
  Object.freeze({
    id: 'heightMeanInvCount',
    va: 0x0067c290,
    bytesHex: '052f7839',
    expected: Math.fround(1 / 4_225),
    role: '65x65-height-sum-mean-factor',
  }),
]);

export const WINDOW_SPEC = Object.freeze({
  id: 'FUN_0057fd30.finalize-window',
  startVa: 0x00580b17,
  endInclusiveVa: 0x00580bb0,
  endExclusiveVa: 0x00580bb1,
  spanBytes: 154,
  sha256:
    '3be4753ff0d4e88b096a209adc78a29405a96c54a3e38ac5989c9cda38e55649',
  bytesHex:
    'd9442450c744244400409c45d80d90c267008b4c24448d862c0100008908'
    + 'c744244800409c458b5424488950048b9424d804000081c218fcffff89542424'
    + 'd95c244cdb4424248b4c244c81c318fcffff895c2424d80d90e96600894808'
    + '8d4650c744244c00000000d95c24448b4c2444db44242489088b4c244c687c'
    + '8d8000d80d90e96600d95c244c8b54244c8950048948088bcee8df6b0300',
  callTargetVa: 0x005b7790,
});

export const INSTRUCTION_ANCHORS = Object.freeze([
  Object.freeze({ va: 0x00580b17, bytesHex: 'd9442450', role: null }),
  Object.freeze({
    va: 0x00580b1b,
    bytesHex: 'c744244400409c45',
    role: 'store-5000-float-stack',
  }),
  Object.freeze({
    va: 0x00580b23,
    bytesHex: 'd80d90c26700',
    role: 'multiply-height-sum-by-inverse-4225',
  }),
  Object.freeze({ va: 0x00580b29, bytesHex: '8b4c2444', role: null }),
  Object.freeze({
    va: 0x00580b2d,
    bytesHex: '8d862c010000',
    role: 'address-object-plus-0x12c',
  }),
  Object.freeze({
    va: 0x00580b33,
    bytesHex: '8908',
    role: 'write-object-plus-0x12c-5000',
  }),
  Object.freeze({
    va: 0x00580b35,
    bytesHex: 'c744244800409c45',
    role: 'store-5000-float-stack',
  }),
  Object.freeze({ va: 0x00580b3d, bytesHex: '8b542448', role: null }),
  Object.freeze({
    va: 0x00580b41,
    bytesHex: '895004',
    role: 'write-object-plus-0x130-5000',
  }),
  Object.freeze({
    va: 0x00580b44,
    bytesHex: '8b9424d8040000',
    role: 'load-first-chunk-coordinate-operand',
  }),
  Object.freeze({
    va: 0x00580b4b,
    bytesHex: '81c218fcffff',
    role: 'subtract-1000-from-first-coordinate',
  }),
  Object.freeze({ va: 0x00580b51, bytesHex: '89542424', role: null }),
  Object.freeze({
    va: 0x00580b55,
    bytesHex: 'd95c244c',
    role: 'store-height-mean-quotient',
  }),
  Object.freeze({ va: 0x00580b59, bytesHex: 'db442424', role: null }),
  Object.freeze({ va: 0x00580b5d, bytesHex: '8b4c244c', role: null }),
  Object.freeze({
    va: 0x00580b61,
    bytesHex: '81c318fcffff',
    role: 'subtract-1000-from-second-coordinate',
  }),
  Object.freeze({ va: 0x00580b67, bytesHex: '895c2424', role: null }),
  Object.freeze({
    va: 0x00580b6b,
    bytesHex: 'd80d90e96600',
    role: 'multiply-first-coordinate-by-10000',
  }),
  Object.freeze({
    va: 0x00580b71,
    bytesHex: '894808',
    role: 'write-object-plus-0x134-height-mean',
  }),
  Object.freeze({
    va: 0x00580b74,
    bytesHex: '8d4650',
    role: 'address-object-plus-0x50-node-translation',
  }),
  Object.freeze({
    va: 0x00580b77,
    bytesHex: 'c744244c00000000',
    role: 'zero-node-z-translation',
  }),
  Object.freeze({ va: 0x00580b7f, bytesHex: 'd95c2444', role: null }),
  Object.freeze({ va: 0x00580b83, bytesHex: '8b4c2444', role: null }),
  Object.freeze({ va: 0x00580b87, bytesHex: 'db442424', role: null }),
  Object.freeze({
    va: 0x00580b8b,
    bytesHex: '8908',
    role: 'write-node-plus-0x50-x-origin',
  }),
  Object.freeze({ va: 0x00580b8d, bytesHex: '8b4c244c', role: null }),
  Object.freeze({
    va: 0x00580b91,
    bytesHex: '687c8d8000',
    role: 'push-ground-name-va-0x00808d7c',
  }),
  Object.freeze({
    va: 0x00580b96,
    bytesHex: 'd80d90e96600',
    role: 'multiply-second-coordinate-by-10000',
  }),
  Object.freeze({ va: 0x00580b9c, bytesHex: 'd95c244c', role: null }),
  Object.freeze({ va: 0x00580ba0, bytesHex: '8b54244c', role: null }),
  Object.freeze({
    va: 0x00580ba4,
    bytesHex: '895004',
    role: 'write-node-plus-0x54-y-origin',
  }),
  Object.freeze({
    va: 0x00580ba7,
    bytesHex: '894808',
    role: 'write-node-plus-0x58-z-origin-zero',
  }),
  Object.freeze({
    va: 0x00580baa,
    bytesHex: '8bce',
    role: 'mov-ecx-esi',
  }),
  Object.freeze({
    va: 0x00580bac,
    bytesHex: 'e8df6b0300',
    role: 'call-rel32-FUN_005b7790',
  }),
]);

export const IDENTITY_CALL_ANCHORS = Object.freeze([
  Object.freeze({
    id: 'terrain.allocate.0059c760',
    va: 0x0057fd53,
    bytesHex: 'e808ca0100',
    targetVa: 0x0059c760,
  }),
  Object.freeze({
    id: 'terrain.node.0059b470',
    va: 0x0059c763,
    bytesHex: 'e808edffff',
    targetVa: 0x0059b470,
  }),
  Object.freeze({
    id: 'terrain.node.00598bb0',
    va: 0x0059b474,
    bytesHex: 'e837d7ffff',
    targetVa: 0x00598bb0,
  }),
  Object.freeze({
    id: 'scene.node.005b7e40',
    va: 0x00598bb4,
    bytesHex: 'e887f20100',
    targetVa: 0x005b7e40,
  }),
  Object.freeze({
    id: 'node.transform.first.005c9cb0',
    va: 0x005b7ebb,
    bytesHex: 'e8f01d0100',
    targetVa: 0x005c9cb0,
  }),
  Object.freeze({
    id: 'node.transform.second.005c9cb0',
    va: 0x005b7ee6,
    bytesHex: 'e8c51d0100',
    targetVa: 0x005c9cb0,
  }),
  Object.freeze({
    id: 'identity.matrix.005bae30',
    va: 0x005c9cb3,
    bytesHex: 'e87811ffff',
    targetVa: 0x005bae30,
  }),
]);

export const GRS_EXPECTED = Object.freeze({
  bytes: 8_481_489,
  sha256:
    '1fc0bdd677bd6b3c82c7c52da88ddf1954f2d91f6d09cf150cf000e4ed3c7bb7',
  version: 0,
  root: '/zone/400',
  rootHashHex: 'f1249ebba122098edc09a7a69667bec3',
  entryCount: 590,
  directoryOffset: 75,
  dataOffset: 25_399,
  dataLength: 8_456_090,
  kindCounts: Object.freeze({
    f: 5,
    g: 100,
    grass: 85,
    h: 100,
    lay: 100,
    t: 100,
    w: 100,
  }),
  composedBounds: Object.freeze({
    minX: 1020,
    maxX: 1029,
    minY: 1040,
    maxY: 1049,
    width: 10,
    height: 10,
  }),
  tiles: Object.freeze({ width: 640, height: 640 }),
  vertices: Object.freeze({ width: 641, height: 641, seamOverlaps: 11_619 }),
  fieldHashes: Object.freeze({
    heightRaw:
      'fa451bbcc2867a78653721771af736af31d8de071c8363030a1e67fdb2f6de41',
    wRaw:
      '138854bb6ba29cfd20b15d275ba6c0be01a7dd933b18d8b12a38f99e2cb22f79',
    tRaw:
      '7326e40b3628e64c2e67cda2436989a0d507ee8fc7066acbf1d3fab98fd071e2',
    layerRaw:
      '56a43ef88ddfcd0f56f7dd973312c0e73d62f59655c01d7b4e59aaa3be8b3fb6',
  }),
  targetChunkHashes: Object.freeze({
    '/h10231042.raw':
      '91aa21ff54d1c0575e93214d88120401bed5f8c58a6de7cad1e30156b4dcfe94',
    '/w10231042.raw':
      'b066d3cc3960735243e576c22de7a636b126c669b9998cc731007d4351e80a16',
    '/t10231042.raw':
      'ad7facb2586fc6e966c004d7d1d16b024f5805ff7cb47c7a85dabd8b48892ca7',
    '/lay10231042.raw':
      'f5a5fd42d16a20302798ef6ed309979b43003d2320d9f0e8ea9831a92759fb4b',
  }),
  fChunkNames: Object.freeze([
    '/f10201046.raw',
    '/f10201047.raw',
    '/f10201048.raw',
    '/f10211047.raw',
    '/f10211048.raw',
  ]),
});

export const TARGET_RECORD = Object.freeze({
  instanceId: '499:z400:16',
  recordIndex: 16,
  recordOffset: 512,
  type: 2,
  id: 46,
  flags: 0,
  assetId: 'building-ge-tru-ston04',
  rawHex: '020000002e0000004082694880b1cd488b1c07446666f6bff628bc3f0cd9cf44',
  clientWorldX: 239_113,
  clientWorldY: 421_260,
  elevation: 540.4459838867188,
  transformA: -1.9249999523162842,
  transformB: 1.4700000286102295,
  boundExtent: 1_662.78271484375,
});

export const TARGET_CELL_EXPECTED = Object.freeze({
  zone400Bounds: Object.freeze({
    minX: 10_000,
    minY: 20_000,
    maxX: 15_000,
    maxY: 25_000,
  }),
  zone499Bounds: Object.freeze({
    minX: 0,
    minY: 13_000,
    maxX: 25_000,
    maxY: 35_000,
  }),
  serverWorld: Object.freeze({ x: 11_955.65, y: 21_063 }),
  zone499Local: Object.freeze({ x: 11_955.65, y: 8_063 }),
  zone400Local: Object.freeze({ x: 1_955.65, y: 1_063 }),
  clientChunk: Object.freeze({ x: 1023, y: 1042 }),
  clientLocal: Object.freeze({ x: 9_113, y: 1_260 }),
  clientLocalVertex: Object.freeze({ x: 58.3232, y: 8.064 }),
  composedGrid: Object.freeze({ x: 250.3232, y: 136.064 }),
  composedCell: Object.freeze({ x: 250, y: 136 }),
  fraction: Object.freeze({ x: 0.3232, y: 0.064 }),
  corners: Object.freeze([10_708, 10_728, 10_720, 10_744]),
  rawHeight: 10_715.3147392,
  clientElevation: 715.3147392,
  worldElevation: 35.76573696,
  serverGrid: Object.freeze({ x: 1530.3232, y: 1032.064 }),
  serverCell: Object.freeze({ x: 1530, y: 1032 }),
  patchTile: Object.freeze({ x: 23, y: 16 }),
  patchLocalVertex: Object.freeze({ x: 58.3232, y: 8.064 }),
  patchCell: Object.freeze({ x: 58, y: 8 }),
  patchWorldLocal: Object.freeze({ x: 455.65, y: 63 }),
  worldGridMosaicOffset: Object.freeze({ x: 1280, y: 896 }),
  fusedComparison: Object.freeze({
    total: 410_881,
    exact: 410_772,
    different: 109,
    rowsExactThrough: 639,
    diffRow: 640,
    diffMinX: 514,
    diffMaxX: 632,
    diffSumAbs: 7_542,
    diffSignedSum: -1_598,
    diffMinAbs: 2,
    diffMaxAbs: 200,
  }),
  patchSha256:
    'e9b822440d5ee9ffbdf74d86605733146ed2cf56efd20a20cccb92d6a3ffc30f',
});

export const BUILDING_EXPECTED = Object.freeze({
  meshRecommendedScale: 0.05,
  meshVertices: 46,
  meshTriangles: 40,
  sourceElevationWorld: 27.02229919433594,
  terrainHeightAtCenter: 35.76573696,
  terrainMinusSourceElevation: 8.74343776566406,
  matrixScale: 0.0735,
  matrixTranslationY: 27.02229881286621,
  worldYMin: 27.022315503021826,
  worldYMax: 159.68548309249036,
  terrainGapMin: -12.50667381548596,
  terrainGapMax: 129.11908851230245,
});

export const RETRACTIONS = Object.freeze([
  Object.freeze({
    id: 'call-anchor-offset',
    previous: '0x580bad -> 0x005b7791',
    corrected: '0x580bac -> 0x005b7790',
    reason:
      '0x580baa is mov ecx,esi; the 5-byte rel32 call starts at 0x580bac.',
  }),
  Object.freeze({
    id: 'finalize-window-end',
    previous: '0x580b17..0x580baa',
    corrected: '0x580b17..0x580bb0 inclusive, 154 bytes',
    reason: 'The prior window omitted mov ecx,esi and the call.',
  }),
  Object.freeze({
    id: 'fun-0057f820-role',
    previous: 'detail-texture-state-only',
    corrected: 'quality-5 zone map lg DDS loader',
    reason:
      'FUN_0057f820 is on the quality-5 lighting-map path; actual binary strings name zone map lg%03d.dds.',
  }),
  Object.freeze({
    id: 'fused-499-boundary-range',
    previous: 'row 640 differences at x=514..622',
    corrected: 'row 640 differences at x=514..632',
    reason:
      'Direct re-read finds 109 differing vertices spanning 514..632, with 10 equal positions inside the span.',
  }),
  Object.freeze({
    id: 'static-identity-scope',
    previous: 'render matrix fully fixed by constructor',
    corrected: 'constructor and finalize-window slice only',
    reason:
      'Static evidence fixes initial identity/unit scale and the finalize writes; later runtime rewrites remain open.',
  }),
]);

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: 'client-world-coordinate-contract',
    requirement:
      'Keep client chunk origin=(chunk-1000)*10000, vertex spacing 156.25, height bias 10000, and server/client world scale 1/20.',
  }),
  Object.freeze({
    id: 'row-major-axis-order',
    requirement:
      'Consume each 65x65 h chunk as row-major index y*65+x; swapping axes or reversing rows changes the target cell.',
  }),
  Object.freeze({
    id: 'web-patch-world-offset',
    requirement:
      'For Zone499 decoded world grid, compare Zone400 composed terrain at mosaic offset x=1280,y=896; patch (23,16) must keep 4225/4225 exact.',
  }),
  Object.freeze({
    id: 'fused-boundary-is-explicit',
    requirement:
      'Do not assert entire fused height499 equals Zone400 raw; retain the 109 row-640 differences as a named boundary residual.',
  }),
  Object.freeze({
    id: 'building-source-elevation',
    requirement:
      'For direct TOB type2 record 499:z400:16, preserve source elevation and source yaw/scale; do not add an empirical terrain-contact Y offset.',
  }),
  Object.freeze({
    id: 'evidence-anchor-correction',
    requirement:
      'Use call anchor 0x580bac -> FUN_005b7790 and 0x580b17..0x580bb0 inclusive for repeatable static verification.',
  }),
  Object.freeze({
    id: 'runtime-boundary',
    requirement:
      'Keep static construction facts separate from runtime matrix rewrites, w/f final semantics, GPU draw, and pixel contact.',
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'fused-499-row640-109',
    status: 'open',
    detail:
      '109 of 410,881 Zone400 vertices on fused height499 row 640 differ; cause not proven in E173.',
  }),
  Object.freeze({
    id: 'auxiliary-wf-runtime-semantics',
    status: 'open',
    detail:
      'Target w corners are raw 0 and target f chunk is absent; final water/collision/surface fallback runtime remains outside E173.',
  }),
  Object.freeze({
    id: 'runtime-matrix-rewrite',
    status: 'open',
    detail:
      'Identity/unit-scale initial construction is static; any engine/runtime overwrite after the inspected chain is not covered.',
  }),
  Object.freeze({
    id: 'building-draw-and-pixel-contact',
    status: 'open',
    detail:
      'Source-elevation matrix and vertex-terrain gaps are static; final GPU draw, camera collision, and pixel contact remain open and E172-owned.',
  }),
  Object.freeze({
    id: 'derived-transform-rounding',
    status: 'open',
    detail:
      'Current Web archive exposes rounded yaw/scale (-1.925,1.47) while source TOB stores f32 (-1.9249999523,1.4700000286); exactness tolerance remains unapproved.',
  }),
  Object.freeze({
    id: 'scope-target-only',
    status: 'open',
    detail:
      'E173 proves only Zone400 -> Zone499 target cell/patch and building record 499:z400:16, not all zones or all buildings.',
  }),
]);

const modulePath = fileURLToPath(import.meta.url);
const webRoot = path.resolve(path.dirname(modulePath), '..');
const repoRoot = path.resolve(webRoot, '..');

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function hex(value, width = 8) {
  return `0x${Number(value).toString(16).padStart(width, '0')}`;
}

export function round(value, digits = 9) {
  if (!Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(Number(value) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function canonicalize(value) {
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

export function parsePe32(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 0x100) {
    throw new Error('PE buffer is too small');
  }
  if (buffer.readUInt16LE(0) !== 0x5a4d) throw new Error('missing MZ signature');
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('hex') !== '50450000') {
    throw new Error('missing PE signature');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sizeOfImage = buffer.readUInt32LE(optionalOffset + 56);
  const sectionOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * 40;
    const rawName = buffer.subarray(offset, offset + 8);
    const zeroIndex = rawName.indexOf(0);
    sections.push({
      name: rawName
        .subarray(0, zeroIndex === -1 ? rawName.length : zeroIndex)
        .toString('ascii'),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawPointer: buffer.readUInt32LE(offset + 20),
    });
  }
  return {
    peOffset,
    machine,
    optionalMagic,
    imageBase,
    sizeOfImage,
    sections,
  };
}

export function resolveVaToFileOffset(pe, va) {
  const rva = va - pe.imageBase;
  for (const section of pe.sections) {
    const delta = rva - section.virtualAddress;
    if (delta >= 0 && delta < section.rawSize) {
      return {
        section: section.name,
        offset: section.rawPointer + delta,
        rva,
      };
    }
  }
  throw new Error(`VA is not file-backed: ${hex(va)}`);
}

export function readVa(buffer, pe, va, length) {
  const resolved = resolveVaToFileOffset(pe, va);
  if (resolved.offset + length > buffer.length) {
    throw new Error(`read exceeds binary: ${hex(va)} + ${length}`);
  }
  return buffer.subarray(resolved.offset, resolved.offset + length);
}

export function decodeFloat32Base64(value) {
  const raw = Buffer.from(String(value), 'base64');
  if (raw.length % 4 !== 0) {
    throw new Error('Float32 base64 payload is not 4-byte aligned');
  }
  return new Float32Array(
    raw.buffer,
    raw.byteOffset,
    raw.byteLength / 4,
  );
}

export function transformPointColumnMajor(matrix, values, offset = 0) {
  return [
    matrix[0] * values[offset]
      + matrix[4] * values[offset + 1]
      + matrix[8] * values[offset + 2]
      + matrix[12],
    matrix[1] * values[offset]
      + matrix[5] * values[offset + 1]
      + matrix[9] * values[offset + 2]
      + matrix[13],
    matrix[2] * values[offset]
      + matrix[6] * values[offset + 1]
      + matrix[10] * values[offset + 2]
      + matrix[14],
  ];
}

function u16At(field, index) {
  return field instanceof Uint16Array
    ? field[index]
    : field.readUInt16LE(index * 2);
}

export function readGridCell(field, width, x, y) {
  const row = y * width;
  return [
    u16At(field, row + x),
    u16At(field, row + x + 1),
    u16At(field, row + width + x),
    u16At(field, row + width + x + 1),
  ];
}

export function bilinearRaw(corners, fractionX, fractionY) {
  const [topLeft, topRight, bottomLeft, bottomRight] = corners;
  const top = topLeft + (topRight - topLeft) * fractionX;
  const bottom = bottomLeft + (bottomRight - bottomLeft) * fractionX;
  return top + (bottom - top) * fractionY;
}

export function parseTobRecord(buffer, recordIndex) {
  const offset = recordIndex * 32;
  if (!Buffer.isBuffer(buffer) || offset < 0 || offset + 32 > buffer.length) {
    throw new RangeError(`TOB record ${recordIndex} is out of range`);
  }
  return {
    recordIndex,
    recordOffset: offset,
    rawHex: buffer.subarray(offset, offset + 32).toString('hex'),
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
  };
}

function resolveInputPath(spec) {
  return path.join(repoRoot, ...spec.logicalPath.split('/'));
}

function readInputBuffer(spec, overrides) {
  if (Object.hasOwn(overrides, spec.id)) {
    return overrides[spec.id];
  }
  return fs.readFileSync(resolveInputPath(spec));
}

function near(left, right, tolerance = 1e-9) {
  return Math.abs(Number(left) - Number(right)) <= tolerance;
}

function readCallTarget(buffer, pe, va) {
  const bytes = readVa(buffer, pe, va, 5);
  if (bytes[0] !== 0xe8) {
    throw new Error(`Expected call at ${hex(va)}`);
  }
  return va + 5 + bytes.readInt32LE(1);
}

function countTerrainKinds(entries) {
  const counts = {};
  let unparsed = 0;
  for (const entry of entries) {
    const parsed = parseClientTerrainChunkName(entry.name);
    if (!parsed) {
      unparsed += 1;
      continue;
    }
    counts[parsed.kind] = (counts[parsed.kind] ?? 0) + 1;
  }
  return { counts, unparsed };
}

function allZero(buffer) {
  for (const byte of buffer) {
    if (byte !== 0) return false;
  }
  return true;
}

function countExactGridMapping(actual, columns, rows, mapper) {
  let exact = 0;
  let maximumAbsoluteDifference = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const difference = Math.abs(
        u16At(actual, row * columns + column)
          - mapper(column, row),
      );
      if (difference === 0) exact += 1;
      maximumAbsoluteDifference = Math.max(
        maximumAbsoluteDifference,
        difference,
      );
    }
  }
  return {
    exact,
    total: columns * rows,
    maximumAbsoluteDifference,
  };
}

export function verifyE173TerrainWorldChain(options = {}) {
  const overrides = options.inputBuffers ?? {};
  const buffers = Object.fromEntries(
    INPUT_SPECS.map((spec) => [
      spec.id,
      readInputBuffer(spec, overrides),
    ]),
  );
  const checks = [];
  const fixtures = [];

  function check(id, pass, detail = null) {
    checks.push({ id, pass: Boolean(pass), detail });
    return Boolean(pass);
  }

  function fixture(id, pass, detail = null) {
    const entry = { id, pass: Boolean(pass), detail };
    fixtures.push(entry);
    check(`fixture.${id}`, pass, detail);
    return entry;
  }

  const inputObservations = [];
  for (const spec of INPUT_SPECS) {
    const buffer = buffers[spec.id];
    const observed = {
      ...spec,
      observedBytes: buffer.length,
      observedSha256: sha256(buffer),
    };
    inputObservations.push(observed);
    check(`input.${spec.id}.bytes`, buffer.length === spec.bytes, {
      expected: spec.bytes,
      observed: buffer.length,
    });
    check(
      `input.${spec.id}.sha256`,
      observed.observedSha256 === spec.sha256,
      {
        expected: spec.sha256,
        observed: observed.observedSha256,
      },
    );
  }
  check(
    'input.z400-tob-copies-identical',
    buffers.z400MapTob.equals(buffers.z400InfoTob),
  );

  const binary = buffers.clientBinary;
  const pe = parsePe32(binary);
  check('binary.pe.peOffset', pe.peOffset === EXPECTED_PE.peOffset, {
    expected: hex(EXPECTED_PE.peOffset, 3),
    observed: hex(pe.peOffset, 3),
  });
  check('binary.pe.machine', pe.machine === EXPECTED_PE.machine, {
    expected: hex(EXPECTED_PE.machine, 4),
    observed: hex(pe.machine, 4),
  });
  check(
    'binary.pe.optionalMagic',
    pe.optionalMagic === EXPECTED_PE.optionalMagic,
    {
      expected: hex(EXPECTED_PE.optionalMagic, 4),
      observed: hex(pe.optionalMagic, 4),
    },
  );
  check('binary.pe.imageBase', pe.imageBase === EXPECTED_PE.imageBase, {
    expected: hex(EXPECTED_PE.imageBase),
    observed: hex(pe.imageBase),
  });
  check('binary.pe.sizeOfImage', pe.sizeOfImage === EXPECTED_PE.sizeOfImage, {
    expected: hex(EXPECTED_PE.sizeOfImage),
    observed: hex(pe.sizeOfImage),
  });
  check(
    'binary.pe.sections',
    JSON.stringify(pe.sections) === JSON.stringify(EXPECTED_PE.sections),
    pe.sections,
  );

  const functionObservations = FUNCTION_ANCHORS.map((anchor) => {
    const bytes = readVa(binary, pe, anchor.va, anchor.spanBytes);
    const resolved = resolveVaToFileOffset(pe, anchor.va);
    const observedSha256 = sha256(bytes);
    const observed = {
      id: anchor.id,
      va: hex(anchor.va),
      endInclusiveVa: hex(anchor.va + anchor.spanBytes - 1),
      endExclusiveVa: hex(anchor.va + anchor.spanBytes),
      fileOffset: hex(resolved.offset),
      section: resolved.section,
      spanBytes: bytes.length,
      sha256: observedSha256,
      role: anchor.role,
    };
    check(`binary.function.${anchor.id}.spanBytes`, bytes.length === anchor.spanBytes);
    check(
      `binary.function.${anchor.id}.sha256`,
      observedSha256 === anchor.sha256,
      { expected: anchor.sha256, observed: observedSha256 },
    );
    return observed;
  });

  const constantObservations = CONSTANT_ANCHORS.map((anchor) => {
    const bytes = readVa(binary, pe, anchor.va, 4);
    const value = bytes.readFloatLE(0);
    const observed = {
      id: anchor.id,
      va: hex(anchor.va),
      bytesHex: bytes.toString('hex'),
      float32: value,
      role: anchor.role,
    };
    check(
      `binary.constant.${anchor.id}.bytes`,
      bytes.toString('hex') === anchor.bytesHex,
      { expected: anchor.bytesHex, observed: observed.bytesHex },
    );
    check(
      `binary.constant.${anchor.id}.value`,
      value === anchor.expected,
      { expected: anchor.expected, observed: value },
    );
    return observed;
  });

  const windowBytes = readVa(
    binary,
    pe,
    WINDOW_SPEC.startVa,
    WINDOW_SPEC.spanBytes,
  );
  check(
    'binary.window.range',
    WINDOW_SPEC.endExclusiveVa - WINDOW_SPEC.startVa === WINDOW_SPEC.spanBytes,
  );
  check(
    'binary.window.bytesHex',
    windowBytes.toString('hex') === WINDOW_SPEC.bytesHex,
  );
  check(
    'binary.window.sha256',
    sha256(windowBytes) === WINDOW_SPEC.sha256,
  );

  let expectedNextVa = WINDOW_SPEC.startVa;
  const instructionObservations = INSTRUCTION_ANCHORS.map((anchor) => {
    const bytes = readVa(binary, pe, anchor.va, anchor.bytesHex.length / 2);
    const observed = {
      va: hex(anchor.va),
      bytesHex: bytes.toString('hex'),
      role: anchor.role,
    };
    check(`window.instruction.${hex(anchor.va)}.contiguous`, anchor.va === expectedNextVa, {
      expected: hex(expectedNextVa),
      observed: hex(anchor.va),
    });
    check(
      `window.instruction.${hex(anchor.va)}.bytes`,
      observed.bytesHex === anchor.bytesHex,
      { expected: anchor.bytesHex, observed: observed.bytesHex },
    );
    expectedNextVa = anchor.va + bytes.length;
    return observed;
  });
  check(
    'binary.window.instructions-cover-window',
    expectedNextVa === WINDOW_SPEC.endExclusiveVa,
    {
      expected: hex(WINDOW_SPEC.endExclusiveVa),
      observed: hex(expectedNextVa),
    },
  );
  const observedCallVa = 0x00580bac;
  const observedCallTarget = readCallTarget(binary, pe, observedCallVa);
  check(
    'binary.window.call-at-580bac',
    readVa(binary, pe, observedCallVa, 2).toString('hex') === 'e8df',
  );
  check(
    'binary.window.call-target-5b7790',
    observedCallTarget === WINDOW_SPEC.callTargetVa,
    {
      expected: hex(WINDOW_SPEC.callTargetVa),
      observed: hex(observedCallTarget),
    },
  );
  check(
    'binary.window.mov-ecx-esi-at-580baa',
    readVa(binary, pe, 0x00580baa, 2).toString('hex') === '8bce',
  );

  const groundBytes = readVa(binary, pe, 0x00808d7c, 8);
  check(
    'binary.string.ground',
    groundBytes.toString('hex') === '67726f756e640000',
    groundBytes.toString('latin1'),
  );
  const lgTexturesPath = readVa(binary, pe, 0x00808d20, 29)
    .toString('latin1')
    .replace(/\0.*$/, '');
  const lgDataPath = readVa(binary, pe, 0x00808d04, 24)
    .toString('latin1')
    .replace(/\0.*$/, '');
  check(
    'binary.string.map-lg-texture-path',
    lgTexturesPath === '/textures/zone/map/lg%03d.dds',
    lgTexturesPath,
  );

  const identityCallObservations = IDENTITY_CALL_ANCHORS.map((anchor) => {
    const bytes = readVa(binary, pe, anchor.va, 5);
    const targetVa = readCallTarget(binary, pe, anchor.va);
    const observed = {
      id: anchor.id,
      va: hex(anchor.va),
      bytesHex: bytes.toString('hex'),
      targetVa: hex(targetVa),
    };
    check(
      `identity.chain.${anchor.id}.bytes`,
      observed.bytesHex === anchor.bytesHex,
    );
    check(
      `identity.chain.${anchor.id}.target`,
      targetVa === anchor.targetVa,
      { expected: hex(anchor.targetVa), observed: hex(targetVa) },
    );
    return observed;
  });
  check(
    'identity.chain.first-lea-plus-2c',
    readVa(binary, pe, 0x005b7eab, 3).toString('hex') === '8d4e2c',
  );
  check(
    'identity.chain.second-lea-plus-60',
    readVa(binary, pe, 0x005b7ee3, 3).toString('hex') === '8d4e60',
  );
  check(
    'identity.chain.unit-scale-slot-write',
    readVa(binary, pe, 0x005c9cd3, 7).toString('hex') === 'c746300000803f',
  );
  check(
    'identity.chain.matrix-writer-bytes',
    readVa(binary, pe, 0x005bae30, 34).toString('hex')
      === 'ba0000803f33c0891189410489410889410c89511089411489411889411c895120c3',
  );

  const grsBuffer = buffers.zone400Grs;
  const grsIndex = readGrsIndex(grsBuffer);
  check('grs.version', grsIndex.version === GRS_EXPECTED.version);
  check('grs.root', grsIndex.root === GRS_EXPECTED.root);
  check('grs.entryCount', grsIndex.entries.length === GRS_EXPECTED.entryCount);
  check('grs.directoryOffset', grsIndex.directoryOffset === GRS_EXPECTED.directoryOffset);
  check('grs.dataOffset', grsIndex.dataOffset === GRS_EXPECTED.dataOffset);
  check('grs.dataLength', grsIndex.dataLength === GRS_EXPECTED.dataLength);
  check('grs.rootHash', grsIndex.rootHash.toString('hex') === GRS_EXPECTED.rootHashHex);

  const kindSummary = countTerrainKinds(grsIndex.entries);
  check('grs.kindCounts', JSON.stringify(kindSummary.counts) === JSON.stringify(GRS_EXPECTED.kindCounts), kindSummary.counts);
  check('grs.entries-all-parsed', kindSummary.unparsed === 0, {
    unparsed: kindSummary.unparsed,
  });

  const keyStream = createKeyStream();
  const terrainKinds = new Set(['h', 'w', 't', 'lay']);
  const terrainChunks = [];
  for (const entry of grsIndex.entries) {
    const parsed = parseClientTerrainChunkName(entry.name);
    if (!parsed || !terrainKinds.has(parsed.kind)) continue;
    terrainChunks.push({
      ...parsed,
      name: entry.name,
      data: decodeGrsResource(grsBuffer, grsIndex, entry, keyStream),
    });
  }
  const composed = composeClientTerrain(terrainChunks);
  check(
    'grs.composed.bounds',
    JSON.stringify(composed.bounds) === JSON.stringify(GRS_EXPECTED.composedBounds),
    composed.bounds,
  );
  check('grs.composed.tiles', JSON.stringify(composed.tiles) === JSON.stringify(GRS_EXPECTED.tiles), composed.tiles);
  check('grs.composed.vertices', JSON.stringify(composed.vertices) === JSON.stringify(GRS_EXPECTED.vertices), composed.vertices);
  const fieldHashes = {
    heightRaw: sha256(composed.heightRaw),
    wRaw: sha256(composed.wRaw),
    tRaw: sha256(composed.tRaw),
    layerRaw: sha256(composed.layerRaw),
  };
  for (const [field, expectedHash] of Object.entries(GRS_EXPECTED.fieldHashes)) {
    check(`grs.field.${field}.sha256`, fieldHashes[field] === expectedHash, {
      expected: expectedHash,
      observed: fieldHashes[field],
    });
  }

  const targetChunkByName = new Map(
    terrainChunks
      .filter((chunk) => chunk.x === 1023 && chunk.y === 1042)
      .map((chunk) => [chunk.name, chunk.data]),
  );
  const targetChunkHashes = {};
  for (const [name, expectedHash] of Object.entries(
    GRS_EXPECTED.targetChunkHashes,
  )) {
    const data = targetChunkByName.get(name);
    const observedHash = data ? sha256(data) : null;
    targetChunkHashes[name] = {
      bytes: data?.length ?? 0,
      sha256: observedHash,
    };
    check(`grs.targetChunk.${name}.exists`, Boolean(data));
    check(`grs.targetChunk.${name}.sha256`, observedHash === expectedHash, {
      expected: expectedHash,
      observed: observedHash,
    });
  }

  const fChunkNames = grsIndex.entries
    .filter((entry) => parseClientTerrainChunkName(entry.name)?.kind === 'f')
    .map((entry) => entry.name)
    .sort();
  check(
    'grs.f-chunk-names',
    JSON.stringify(fChunkNames) === JSON.stringify(GRS_EXPECTED.fChunkNames),
    fChunkNames,
  );

  const conflictedChunks = terrainChunks.map((chunk) => {
    if (chunk.kind !== 'h' || chunk.x !== 1020 || chunk.y !== 1040) {
      return chunk;
    }
    const data = Buffer.from(chunk.data);
    const offset = 64 * 2;
    const original = data.readUInt16LE(offset);
    data.writeUInt16LE((original + 1) & 0xffff, offset);
    return { ...chunk, data };
  });
  let seamConflictError = null;
  try {
    composeClientTerrain(conflictedChunks);
  } catch (error) {
    seamConflictError = error;
  }
  fixture(
    '01-grs-seam-compose',
    composed.vertices.seamOverlaps === 11_619,
    { seamOverlaps: composed.vertices.seamOverlaps },
  );
  fixture(
    '02-grs-seam-conflict-fail-closed',
    Boolean(seamConflictError) && /接缝不一致/.test(seamConflictError.message),
    { error: seamConflictError?.message ?? null },
  );

  const content = JSON.parse(buffers.content.toString('utf8'));
  const environment = JSON.parse(buffers.environment.toString('utf8'));
  const terrainMetadata = JSON.parse(buffers.terrainMetadata.toString('utf8'));
  const zone400 = content.zones.find((zone) => String(zone.id) === '400');
  const zone499 = content.zones.find((zone) => String(zone.id) === '499');
  const terrain499 = terrainMetadata.zones.find(
    (terrain) => String(terrain.id) === '499',
  );
  const layout499 = environment.layoutsByZone['499'];
  const archiveRecord = layout499.records.find(
    (record) => record.instanceId === TARGET_RECORD.instanceId,
  );
  const tobRecord = parseTobRecord(buffers.z400MapTob, TARGET_RECORD.recordIndex);
  const parsedTob = parseTobBuffer(buffers.z400MapTob);
  const parsedTobRecord = parsedTob.find(
    (record) => record.recordIndex === TARGET_RECORD.recordIndex,
  );

  check(
    'content.zone400.bounds',
    zone400?.server?.bounds?.minX === TARGET_CELL_EXPECTED.zone400Bounds.minX
      && zone400?.server?.bounds?.minY === TARGET_CELL_EXPECTED.zone400Bounds.minY
      && zone400?.server?.bounds?.maxX === TARGET_CELL_EXPECTED.zone400Bounds.maxX
      && zone400?.server?.bounds?.maxY === TARGET_CELL_EXPECTED.zone400Bounds.maxY,
    zone400?.server?.bounds ?? null,
  );
  check(
    'content.zone499.bounds',
    zone499?.server?.bounds?.minX === TARGET_CELL_EXPECTED.zone499Bounds.minX
      && zone499?.server?.bounds?.minY === TARGET_CELL_EXPECTED.zone499Bounds.minY
      && zone499?.server?.bounds?.maxX === TARGET_CELL_EXPECTED.zone499Bounds.maxX
      && zone499?.server?.bounds?.maxY === TARGET_CELL_EXPECTED.zone499Bounds.maxY,
    zone499?.server?.bounds ?? null,
  );
  check(
    'terrain499.metadata',
    terrain499?.mapWidth === 25_000
      && terrain499?.mapHeight === 22_000
      && terrain499?.width === 3_200
      && terrain499?.height === 2_816,
    terrain499
      ? {
          mapWidth: terrain499.mapWidth,
          mapHeight: terrain499.mapHeight,
          width: terrain499.width,
          height: terrain499.height,
        }
      : null,
  );

  const clientWorldX = tobRecord.raw.clientWorldX;
  const clientWorldY = tobRecord.raw.clientWorldY;
  const serverWorldX = clientWorldX / 20;
  const serverWorldY = clientWorldY / 20;
  const zone499LocalX = serverWorldX - TARGET_CELL_EXPECTED.zone499Bounds.minX;
  const zone499LocalY = serverWorldY - TARGET_CELL_EXPECTED.zone499Bounds.minY;
  const zone400LocalX = serverWorldX - TARGET_CELL_EXPECTED.zone400Bounds.minX;
  const zone400LocalY = serverWorldY - TARGET_CELL_EXPECTED.zone400Bounds.minY;
  const clientChunkX = Math.floor(clientWorldX / 10_000) + 1000;
  const clientChunkY = Math.floor(clientWorldY / 10_000) + 1000;
  const clientLocalX = clientWorldX - (clientChunkX - 1000) * 10_000;
  const clientLocalY = clientWorldY - (clientChunkY - 1000) * 10_000;
  const clientLocalVertexX = clientLocalX / 156.25;
  const clientLocalVertexY = clientLocalY / 156.25;
  const composedGridX =
    (clientChunkX - composed.bounds.minX) * 64 + clientLocalVertexX;
  const composedGridY =
    (clientChunkY - composed.bounds.minY) * 64 + clientLocalVertexY;
  const composedCellX = Math.floor(composedGridX);
  const composedCellY = Math.floor(composedGridY);
  const fractionX = composedGridX - composedCellX;
  const fractionY = composedGridY - composedCellY;
  const serverGridX = zone499LocalX / 7.8125;
  const serverGridY = zone499LocalY / 7.8125;
  const serverCellX = Math.floor(serverGridX);
  const serverCellY = Math.floor(serverGridY);
  const patchTileX = Math.floor(zone499LocalX / 500);
  const patchTileY = Math.floor(zone499LocalY / 500);
  const patchLocalX = zone499LocalX - patchTileX * 500;
  const patchLocalY = zone499LocalY - patchTileY * 500;
  const patchGridX = patchLocalX / 7.8125;
  const patchGridY = patchLocalY / 7.8125;
  const patchCellX = Math.floor(patchGridX);
  const patchCellY = Math.floor(patchGridY);

  check('coordinate.client-world', near(clientWorldX, TARGET_RECORD.clientWorldX) && near(clientWorldY, TARGET_RECORD.clientWorldY));
  check('coordinate.server-world', near(serverWorldX, TARGET_CELL_EXPECTED.serverWorld.x) && near(serverWorldY, TARGET_CELL_EXPECTED.serverWorld.y));
  check('coordinate.zone499-local', near(zone499LocalX, TARGET_CELL_EXPECTED.zone499Local.x) && near(zone499LocalY, TARGET_CELL_EXPECTED.zone499Local.y));
  check('coordinate.zone400-local', near(zone400LocalX, TARGET_CELL_EXPECTED.zone400Local.x) && near(zone400LocalY, TARGET_CELL_EXPECTED.zone400Local.y));
  check('coordinate.client-chunk', clientChunkX === 1023 && clientChunkY === 1042, { x: clientChunkX, y: clientChunkY });
  check('coordinate.client-local', near(clientLocalX, 9_113) && near(clientLocalY, 1_260), { x: clientLocalX, y: clientLocalY });
  check('coordinate.client-local-vertex', near(clientLocalVertexX, 58.3232) && near(clientLocalVertexY, 8.064), { x: clientLocalVertexX, y: clientLocalVertexY });
  check('coordinate.composed-grid', near(composedGridX, 250.3232) && near(composedGridY, 136.064), { x: composedGridX, y: composedGridY });
  check('coordinate.composed-cell', composedCellX === 250 && composedCellY === 136, { x: composedCellX, y: composedCellY });
  check('coordinate.fraction', near(fractionX, 0.3232, 1e-12) && near(fractionY, 0.064, 1e-12), { x: fractionX, y: fractionY });
  check('coordinate.server-grid', near(serverGridX, 1530.3232) && near(serverGridY, 1032.064), { x: serverGridX, y: serverGridY });
  check('coordinate.server-cell', serverCellX === 1530 && serverCellY === 1032, { x: serverCellX, y: serverCellY });
  check('coordinate.patch-tile', patchTileX === 23 && patchTileY === 16, { x: patchTileX, y: patchTileY });
  check('coordinate.patch-local', near(patchLocalX, 455.65) && near(patchLocalY, 63), { x: patchLocalX, y: patchLocalY });
  check('coordinate.patch-grid', near(patchGridX, 58.3232) && near(patchGridY, 8.064), { x: patchGridX, y: patchGridY });
  check('coordinate.patch-cell', patchCellX === 58 && patchCellY === 8, { x: patchCellX, y: patchCellY });
  check(
    'coordinate.mosaic-offset',
    serverCellX - composedCellX === 1280
      && serverCellY - composedCellY === 896,
    {
      x: serverCellX - composedCellX,
      y: serverCellY - composedCellY,
    },
  );

  const targetHeightChunk = targetChunkByName.get('/h10231042.raw');
  const clientChunkCorners = readGridCell(
    targetHeightChunk,
    65,
    58,
    8,
  );
  const composedCorners = readGridCell(
    composed.heightRaw,
    641,
    composedCellX,
    composedCellY,
  );
  const serverHeights = decodeTerrainHeights(buffers.height499, terrain499);
  const serverRawWidth = terrain499.width + 1;
  const serverCorners = readGridCell(
    serverHeights,
    serverRawWidth,
    serverCellX,
    serverCellY,
  );
  const expectedCorners = TARGET_CELL_EXPECTED.corners;
  check('target.client-chunk-corners', JSON.stringify(clientChunkCorners) === JSON.stringify(expectedCorners), clientChunkCorners);
  check('target.composed-corners', JSON.stringify(composedCorners) === JSON.stringify(expectedCorners), composedCorners);
  check('target.server-corners', JSON.stringify(serverCorners) === JSON.stringify(expectedCorners), serverCorners);
  fixture(
    '03-target-cell-three-sources',
    JSON.stringify(clientChunkCorners) === JSON.stringify(expectedCorners)
      && JSON.stringify(composedCorners) === JSON.stringify(expectedCorners)
      && JSON.stringify(serverCorners) === JSON.stringify(expectedCorners),
    { clientChunkCorners, composedCorners, serverCorners },
  );
  const clientRawHeight = bilinearRaw(composedCorners, fractionX, fractionY);
  const serverRawHeight = bilinearRaw(
    serverCorners,
    serverGridX - serverCellX,
    serverGridY - serverCellY,
  );
  check('target.client-bilinear-raw', near(clientRawHeight, TARGET_CELL_EXPECTED.rawHeight, 1e-8), clientRawHeight);
  check('target.server-bilinear-raw', near(serverRawHeight, TARGET_CELL_EXPECTED.rawHeight, 1e-8), serverRawHeight);
  check('target.client-elevation', near(clientRawHeight - 10_000, TARGET_CELL_EXPECTED.clientElevation, 1e-8), clientRawHeight - 10_000);
  check('target.world-elevation', near((clientRawHeight - 10_000) / 20, TARGET_CELL_EXPECTED.worldElevation, 1e-10), (clientRawHeight - 10_000) / 20);

  const webTerrain = getTerrain('499');
  check(
    'web.terrain499-metadata',
    webTerrain?.mapWidth === terrain499.mapWidth
      && webTerrain?.mapHeight === terrain499.mapHeight
      && webTerrain?.width === terrain499.width
      && webTerrain?.height === terrain499.height,
  );
  const webHeight = getTerrainHeight(
    webTerrain,
    zone499LocalX,
    zone499LocalY,
  );
  check('web.terrain-height', near(webHeight, TARGET_CELL_EXPECTED.worldElevation, 1e-8), webHeight);
  const targetTinfoFileRow = terrain499.height - 1 - serverCellY;
  const targetTinfoOffset =
    targetTinfoFileRow * terrain499.width + serverCellX;
  const targetTinfoByte = buffers.tinfo499[targetTinfoOffset];
  check('target.tinfo-byte', targetTinfoByte === 0, {
    offset: targetTinfoOffset,
    value: targetTinfoByte,
    forbidden: (targetTinfoByte & 0x80) !== 0,
  });

  const patch = buildTerrainPatch(webTerrain, patchTileX, patchTileY);
  const patchHash = sha256(patch.buffer);
  const decodedPatch = decodeTerrainPatch(patch.buffer);
  check('web.patch.bytes', decodedPatch.byteLength === 12_578, decodedPatch.byteLength);
  check('web.patch.sha256', patchHash === TARGET_CELL_EXPECTED.patchSha256, patchHash);
  const patchCorners = [
    terrainPatchRawHeight(decodedPatch, patchCellX, patchCellY),
    terrainPatchRawHeight(decodedPatch, patchCellX + 1, patchCellY),
    terrainPatchRawHeight(decodedPatch, patchCellX, patchCellY + 1),
    terrainPatchRawHeight(decodedPatch, patchCellX + 1, patchCellY + 1),
  ];
  check('web.patch.corners', JSON.stringify(patchCorners) === JSON.stringify(expectedCorners), patchCorners);
  const webPatchElevation = sampleTerrainPatchElevation(
    decodedPatch,
    patchLocalX,
    patchLocalY,
    7.8125,
  );
  check('web.patch.sample', near(webPatchElevation, TARGET_CELL_EXPECTED.worldElevation, 1e-8), webPatchElevation);
  check('web.patch.target-flag', terrainPatchFlag(decodedPatch, patchCellX, patchCellY) === 0);

  const patchParity = countExactGridMapping(
    decodedPatch.heights,
    65,
    65,
    (column, row) => serverHeights[
      (patchTileY * 64 + row) * serverRawWidth
      + patchTileX * 64
      + column
    ],
  );
  check(
    'web.patch.server-parity',
    patchParity.exact === 4_225 && patchParity.maximumAbsoluteDifference === 0,
    patchParity,
  );
  const patchClientParity = countExactGridMapping(
    decodedPatch.heights,
    65,
    65,
    (column, row) => u16At(targetHeightChunk, row * 65 + column),
  );
  check(
    'web.patch.client-parity',
    patchClientParity.exact === 4_225
      && patchClientParity.maximumAbsoluteDifference === 0,
    patchClientParity,
  );
  const patchRowReversal = countExactGridMapping(
    decodedPatch.heights,
    65,
    65,
    (column, row) => serverHeights[
      (patchTileY * 64 + (64 - row)) * serverRawWidth
      + patchTileX * 64
      + column
    ],
  );
  const patchColumnReversal = countExactGridMapping(
    decodedPatch.heights,
    65,
    65,
    (column, row) => serverHeights[
      (patchTileY * 64 + row) * serverRawWidth
      + patchTileX * 64
      + (64 - column)
    ],
  );
  fixture(
    '06-499-patch-4225-parity',
    patchParity.exact === 4_225
      && patchClientParity.exact === 4_225,
    { server: patchParity, clientChunk: patchClientParity },
  );
  fixture(
    '07-499-patch-row-reversal-negative',
    patchRowReversal.exact === 83
      && patchRowReversal.maximumAbsoluteDifference === 674,
    patchRowReversal,
  );
  fixture(
    '08-499-patch-column-reversal-negative',
    patchColumnReversal.exact === 111
      && patchColumnReversal.maximumAbsoluteDifference === 1208,
    patchColumnReversal,
  );
  check(
    'web.patch.outside-returns-null',
    sampleTerrainPatchElevation(
      decodedPatch,
      -1,
      patchLocalY,
      7.8125,
    ) === null,
  );

  const swappedLocalCorners = readGridCell(composed.heightRaw, 641, 200, 186);
  const swappedComposedCorners = readGridCell(
    composed.heightRaw,
    641,
    136,
    250,
  );
  const yFlippedComposedCorners = readGridCell(
    composed.heightRaw,
    641,
    250,
    503,
  );
  fixture(
    '04-coordinate-row-major-negative',
    JSON.stringify(swappedLocalCorners) !== JSON.stringify(expectedCorners)
      && JSON.stringify(swappedLocalCorners) === JSON.stringify([10_000, 10_000, 10_000, 10_000]),
    swappedLocalCorners,
  );
  fixture(
    '05-coordinate-axis-swap-negative',
    JSON.stringify(swappedComposedCorners) !== JSON.stringify(expectedCorners),
    {
      swappedComposedCorners,
      yFlippedComposedCorners,
    },
  );

  let fusedExact = 0;
  let fusedDifferent = 0;
  let fusedSumAbs = 0;
  let fusedSignedSum = 0;
  let fusedMaxAbs = 0;
  let fusedMinAbs = Number.POSITIVE_INFINITY;
  let diffMinX = Number.POSITIVE_INFINITY;
  let diffMaxX = -1;
  const diffRows = new Set();
  let rowsExactThrough = 0;
  for (let row = 0; row < 641; row += 1) {
    let rowHasDifference = false;
    for (let column = 0; column < 641; column += 1) {
      const clientValue = u16At(composed.heightRaw, row * 641 + column);
      const fusedValue = serverHeights[
        (896 + row) * serverRawWidth + 1280 + column
      ];
      const signedDifference = clientValue - fusedValue;
      if (signedDifference === 0) {
        fusedExact += 1;
        continue;
      }
      rowHasDifference = true;
      fusedDifferent += 1;
      fusedSumAbs += Math.abs(signedDifference);
      fusedSignedSum += signedDifference;
      fusedMaxAbs = Math.max(fusedMaxAbs, Math.abs(signedDifference));
      fusedMinAbs = Math.min(fusedMinAbs, Math.abs(signedDifference));
      diffMinX = Math.min(diffMinX, column);
      diffMaxX = Math.max(diffMaxX, column);
      diffRows.add(row);
    }
    if (!rowHasDifference) rowsExactThrough = row;
  }
  const fusedComparison = {
    total: 410_881,
    exact: fusedExact,
    different: fusedDifferent,
    rowsExactThrough,
    diffRows: [...diffRows],
    diffMinX,
    diffMaxX,
    diffSumAbs: fusedSumAbs,
    diffSignedSum: fusedSignedSum,
    diffMinAbs: fusedMinAbs,
    diffMaxAbs: fusedMaxAbs,
  };
  check('fused.total', fusedExact + fusedDifferent === 410_881, fusedComparison);
  check('fused.rows-0-through-639-exact', rowsExactThrough === 639, { rowsExactThrough });
  check('fused.diff-109', fusedDifferent === 109, fusedComparison);
  check('fused.diff-row-640', diffRows.size === 1 && diffRows.has(640), fusedComparison);
  check('fused.diff-x-range-514-632', diffMinX === 514 && diffMaxX === 632, { diffMinX, diffMaxX });
  check('fused.diff-sum-abs-7542', fusedSumAbs === 7_542, { fusedSumAbs });
  check('fused.diff-signed-sum-minus1598', fusedSignedSum === -1_598, { fusedSignedSum });
  fixture(
    '09-fused-boundary-109-classified',
    fusedExact === 410_772
      && fusedDifferent === 109
      && rowsExactThrough === 639
      && diffRows.size === 1
      && diffRows.has(640)
      && diffMinX === 514
      && diffMaxX === 632
      && fusedSumAbs === 7_542
      && fusedMinAbs === 2
      && fusedMaxAbs === 200,
    fusedComparison,
  );

  const targetWChunk = targetChunkByName.get('/w10231042.raw');
  const targetTChunk = targetChunkByName.get('/t10231042.raw');
  const targetLayChunk = targetChunkByName.get('/lay10231042.raw');
  const targetWCorners = readGridCell(targetWChunk, 65, 58, 8);
  const targetWAllZero = allZero(targetWChunk);
  const targetTAllZero = allZero(targetTChunk);
  const targetLayAllZero = allZero(targetLayChunk);
  let wMin = 0xffff;
  let wMax = 0;
  let wNonZero = 0;
  for (let offset = 0; offset < composed.wRaw.length; offset += 2) {
    const value = composed.wRaw.readUInt16LE(offset);
    wMin = Math.min(wMin, value);
    wMax = Math.max(wMax, value);
    if (value !== 0) wNonZero += 1;
  }
  fixture(
    '14-auxiliary-wf-raw',
    JSON.stringify(targetWCorners) === JSON.stringify([0, 0, 0, 0])
      && targetWAllZero
      && targetTAllZero
      && targetLayAllZero
      && !targetChunkByName.has('/f10231042.raw')
      && fChunkNames.length === 5,
    {
      targetWCorners,
      targetWAllZero,
      targetTAllZero,
      targetLayAllZero,
      targetFChunkPresent: targetChunkByName.has('/f10231042.raw'),
      globalW: {
        samples: composed.wRaw.length / 2,
        minRaw: wMin,
        maxRaw: wMax,
        nonZero: wNonZero,
      },
    },
  );

  check(
    'tob.record16-raw-hex',
    tobRecord.rawHex === TARGET_RECORD.rawHex,
    tobRecord.rawHex,
  );
  check(
    'tob.record16-type-id-flags',
    tobRecord.type === TARGET_RECORD.type
      && tobRecord.id === TARGET_RECORD.id
      && tobRecord.flags === TARGET_RECORD.flags,
    {
      type: tobRecord.type,
      id: tobRecord.id,
      flags: tobRecord.flags,
    },
  );
  check(
    'tob.record16-coordinates',
    near(tobRecord.raw.clientWorldX, TARGET_RECORD.clientWorldX)
      && near(tobRecord.raw.clientWorldY, TARGET_RECORD.clientWorldY)
      && near(tobRecord.raw.elevation, TARGET_RECORD.elevation)
      && near(tobRecord.raw.transformA, TARGET_RECORD.transformA, 1e-7)
      && near(tobRecord.raw.transformB, TARGET_RECORD.transformB, 1e-7)
      && near(tobRecord.raw.boundExtent, TARGET_RECORD.boundExtent, 1e-6),
    tobRecord.raw,
  );
  check(
    'tob.parser-parity',
    parsedTobRecord
      && parsedTobRecord.type === tobRecord.type
      && parsedTobRecord.id === tobRecord.id
      && parsedTobRecord.flags === tobRecord.flags
      && near(parsedTobRecord.raw.clientWorldX, tobRecord.raw.clientWorldX)
      && near(parsedTobRecord.raw.clientWorldY, tobRecord.raw.clientWorldY)
      && near(parsedTobRecord.raw.elevation, tobRecord.raw.elevation),
  );
  const tobArchiveParity = archiveRecord?.kind === 'building'
    && archiveRecord?.recordIndex === TARGET_RECORD.recordIndex
    && archiveRecord?.type === TARGET_RECORD.type
    && archiveRecord?.id === TARGET_RECORD.id
    && archiveRecord?.flags === TARGET_RECORD.flags
    && archiveRecord?.assetId === TARGET_RECORD.assetId
    && near(archiveRecord?.raw?.clientWorldX, TARGET_RECORD.clientWorldX)
    && near(archiveRecord?.raw?.clientWorldY, TARGET_RECORD.clientWorldY)
    && near(archiveRecord?.raw?.elevation, TARGET_RECORD.elevation, 1e-7)
    && near(archiveRecord?.raw?.transformA, TARGET_RECORD.transformA, 1e-7)
    && near(archiveRecord?.raw?.transformB, TARGET_RECORD.transformB, 1e-7)
    && near(archiveRecord?.raw?.boundExtent, TARGET_RECORD.boundExtent, 1e-6)
    && near(archiveRecord?.coordinate?.modernLocalX, zone499LocalX, 1e-8)
    && near(archiveRecord?.coordinate?.modernLocalY, zone499LocalY, 1e-8);
  check('environment.target-record', tobArchiveParity, archiveRecord ?? null);
  fixture(
    '10-tob-raw-archive-parity',
    tobArchiveParity
      && tobRecord.rawHex === TARGET_RECORD.rawHex
      && parsedTobRecord?.recordIndex === TARGET_RECORD.recordIndex,
    {
      recordIndex: tobRecord.recordIndex,
      rawHex: tobRecord.rawHex,
      archiveRecordIndex: archiveRecord?.recordIndex ?? null,
    },
  );

  const mesh = JSON.parse(buffers.buildingMesh.toString('utf8'));
  const primitive = mesh.lods[0].primitives[0];
  const positions = decodeFloat32Base64(primitive.buffers.positions);
  const vertexBounds = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (let offset = 0; offset < positions.length; offset += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      vertexBounds.min[axis] = Math.min(
        vertexBounds.min[axis],
        positions[offset + axis],
      );
      vertexBounds.max[axis] = Math.max(
        vertexBounds.max[axis],
        positions[offset + axis],
      );
    }
  }
  check('mesh.asset-identity', mesh.assetId === TARGET_RECORD.assetId);
  check('mesh.recommended-scale', mesh.recommendedScale === BUILDING_EXPECTED.meshRecommendedScale);
  check('mesh.primitive-count', mesh.lods[0].primitives.length === 1);
  check('mesh.vertex-count', positions.length / 3 === BUILDING_EXPECTED.meshVertices, positions.length / 3);
  check('mesh.triangle-count', primitive.triangleCount === BUILDING_EXPECTED.meshTriangles, primitive.triangleCount);
  check(
    'mesh.position-bounds',
    [0, 1, 2].every((axis) => (
      near(vertexBounds.min[axis], mesh.bounds.min[axis], 1e-3)
      && near(vertexBounds.max[axis], mesh.bounds.max[axis], 1e-3)
    )),
    vertexBounds,
  );

  const normalizedRecord = {
    ...archiveRecord,
    x: archiveRecord.coordinate.modernLocalX,
    y: archiveRecord.coordinate.modernLocalY,
    elevationWorld: archiveRecord.coordinate.elevationWorld,
    yawRadians: archiveRecord.derivedTransform.yawRadians,
    scale: archiveRecord.derivedTransform.scale,
    flags: archiveRecord.flags,
    derivedTransform: { ...archiveRecord.derivedTransform },
  };
  const { placement, matrix } = buildEnvironmentModelMatrix(
    normalizedRecord,
    {
      elevation: archiveRecord.coordinate.elevationWorld,
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain: false,
    },
  );
  let worldYMin = Number.POSITIVE_INFINITY;
  let worldYMax = Number.NEGATIVE_INFINITY;
  let terrainGapMin = Number.POSITIVE_INFINITY;
  let terrainGapMax = Number.NEGATIVE_INFINITY;
  for (let offset = 0; offset < positions.length; offset += 3) {
    const worldPoint = transformPointColumnMajor(matrix, positions, offset);
    const terrainHeight = getTerrainHeight(
      webTerrain,
      worldPoint[0],
      worldPoint[2],
    );
    const gap = worldPoint[1] - terrainHeight;
    worldYMin = Math.min(worldYMin, worldPoint[1]);
    worldYMax = Math.max(worldYMax, worldPoint[1]);
    terrainGapMin = Math.min(terrainGapMin, gap);
    terrainGapMax = Math.max(terrainGapMax, gap);
  }
  check('building.placement.scale', placement.sourceScale === 1.47 && placement.recommendedScale === 0.05 && placement.scale === 0.0735, placement);
  check('building.placement.not-terrain-anchored', placement.terrainAnchored === false && placement.elevationAuthoritative === true && placement.groundOffset === 0);
  check('building.placement.rotation', placement.yawRadians === -1.925 && placement.flags === 0);
  check('building.matrix.translation', near(matrix[12], 11_955.650390625, 1e-6) && near(matrix[13], BUILDING_EXPECTED.matrixTranslationY, 1e-6) && near(matrix[14], 8_063, 1e-6), { x: matrix[12], y: matrix[13], z: matrix[14] });
  check('building.matrix.world-y', near(worldYMin, BUILDING_EXPECTED.worldYMin, 1e-6) && near(worldYMax, BUILDING_EXPECTED.worldYMax, 1e-6), { min: worldYMin, max: worldYMax });
  check('building.terrain-gap', near(terrainGapMin, BUILDING_EXPECTED.terrainGapMin, 1e-6) && near(terrainGapMax, BUILDING_EXPECTED.terrainGapMax, 1e-6), { min: terrainGapMin, max: terrainGapMax });
  check('building.source-elevation-world', near(tobRecord.raw.elevation / 20, BUILDING_EXPECTED.sourceElevationWorld, 1e-12), tobRecord.raw.elevation / 20);
  check('building.terrain-minus-source', near(TARGET_CELL_EXPECTED.worldElevation - tobRecord.raw.elevation / 20, BUILDING_EXPECTED.terrainMinusSourceElevation, 1e-12), TARGET_CELL_EXPECTED.worldElevation - tobRecord.raw.elevation / 20);
  fixture(
    '11-building-source-elevation-matrix',
    near(matrix[13], BUILDING_EXPECTED.matrixTranslationY, 1e-6)
      && near(terrainGapMin, BUILDING_EXPECTED.terrainGapMin, 1e-6)
      && near(terrainGapMax, BUILDING_EXPECTED.terrainGapMax, 1e-6),
    { matrixTranslation: [matrix[12], matrix[13], matrix[14]], worldYMin, worldYMax, terrainGapMin, terrainGapMax },
  );

  const unitScaleRecord = {
    ...normalizedRecord,
    raw: undefined,
    scale: 1,
    derivedTransform: {
      ...normalizedRecord.derivedTransform,
      scale: 1,
    },
  };
  const { placement: unitScalePlacement, matrix: unitScaleMatrix } =
    buildEnvironmentModelMatrix(unitScaleRecord, {
      elevation: archiveRecord.coordinate.elevationWorld,
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain: false,
    });
  let unitScaleWorldYMax = Number.NEGATIVE_INFINITY;
  for (let offset = 0; offset < positions.length; offset += 3) {
    const worldPoint = transformPointColumnMajor(
      unitScaleMatrix,
      positions,
      offset,
    );
    unitScaleWorldYMax = Math.max(unitScaleWorldYMax, worldPoint[1]);
  }
  fixture(
    '12-building-scale-negative',
    unitScalePlacement.scale === 0.05
      && near(unitScaleWorldYMax, 117.26936436663664, 1e-5)
      && !near(unitScaleWorldYMax, worldYMax, 1e-3),
    {
      effectiveScale: unitScalePlacement.scale,
      worldYMax: unitScaleWorldYMax,
    },
  );

  const { matrix: terrainElevationMatrix } = buildEnvironmentModelMatrix(
    normalizedRecord,
    {
      elevation: webHeight,
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain: false,
    },
  );
  fixture(
    '13-building-terrain-elevation-negative',
    near(terrainElevationMatrix[13], webHeight, 1e-5)
      && !near(terrainElevationMatrix[13], matrix[13], 1e-1),
    {
      canonicalTranslationY: matrix[13],
      terrainReplacementTranslationY: terrainElevationMatrix[13],
      delta: terrainElevationMatrix[13] - matrix[13],
    },
  );

  const rawPrecisionRecord = {
    ...normalizedRecord,
    raw: archiveRecord.raw,
    derivedTransform: {
      ...archiveRecord.derivedTransform,
      yawRadians: archiveRecord.raw.transformA,
      scale: archiveRecord.raw.transformB,
    },
  };
  const { matrix: rawPrecisionMatrix } = buildEnvironmentModelMatrix(
    rawPrecisionRecord,
    {
      elevation: archiveRecord.coordinate.elevationWorld,
      bounds: mesh.bounds,
      recommendedScale: mesh.recommendedScale,
      anchorToTerrain: false,
    },
  );
  const roundingDelta = {
    m00: rawPrecisionMatrix[0] - matrix[0],
    m11: rawPrecisionMatrix[5] - matrix[5],
    maxAbs: Math.max(
      ...Array.from(matrix, (value, index) => (
        Math.abs(value - rawPrecisionMatrix[index])
      )),
    ),
  };

  const passed = checks.filter((entry) => entry.pass).length;
  const failed = checks.length - passed;
  const fixturesPassed = fixtures.filter((entry) => entry.pass).length;

  return {
    schemaVersion: SCHEMA_VERSION,
    round: ROUND,
    readonlyBoundary: READONLY_BOUNDARY,
    scope: {
      ownership:
        'independent-static-corroboration-does-not-overwrite-E172',
      proven:
        'Zone400 GRS composition to Zone499 target cell/patch and building record 499:z400:16',
      notProven:
        'all zones, all buildings, runtime rendering, pixel contact, w/f final semantics',
    },
    verification: {
      status: failed === 0 ? 'PASS' : 'FAIL',
      checkCount: checks.length,
      passed,
      failed,
      fixtureCount: fixtures.length,
      fixturePassed: fixturesPassed,
    },
    inputs: inputObservations,
    binary: {
      logicalPath: INPUT_SPEC_BY_ID.clientBinary.logicalPath,
      bytes: binary.length,
      sha256: sha256(binary),
      pe: {
        ...pe,
        peOffset: hex(pe.peOffset, 3),
        machine: hex(pe.machine, 4),
        optionalMagic: hex(pe.optionalMagic, 4),
        imageBase: hex(pe.imageBase),
        sizeOfImage: hex(pe.sizeOfImage),
        sections: pe.sections.map((section) => ({
          ...section,
          virtualAddress: hex(section.virtualAddress),
          rawPointer: hex(section.rawPointer),
        })),
      },
      functions: functionObservations,
      constants: constantObservations,
      window: {
        ...WINDOW_SPEC,
        startVa: hex(WINDOW_SPEC.startVa),
        endInclusiveVa: hex(WINDOW_SPEC.endInclusiveVa),
        endExclusiveVa: hex(WINDOW_SPEC.endExclusiveVa),
        callTargetVa: hex(WINDOW_SPEC.callTargetVa),
        observedCallTargetVa: hex(observedCallTarget),
        instructions: instructionObservations,
      },
      strings: {
        groundVa: '0x00808d7c',
        ground: groundBytes.toString('latin1').replace(/\0.*$/, ''),
        lgTexturePathVa: '0x00808d20',
        lgTexturePath: lgTexturesPath,
        lgDataPathVa: '0x00808d04',
        lgDataPath: lgDataPath,
      },
      identityConstructionChain: {
        calls: identityCallObservations,
        firstTransformLea: '8d4e2c',
        secondTransformLea: '8d4e60',
        unitScaleSlotWriteAt: '0x005c9cd3',
        unitScaleSlotWriteBytes: 'c746300000803f',
        matrixWriterFunction: 'FUN_005bae30',
        matrixWriterBytes:
          'ba0000803f33c0891189410489410889410c89511089411489411889411c895120c3',
        staticScope:
          'constructor identity/unit-scale and finalize-window writes only; runtime rewrites open',
      },
    },
    grs400: {
      logicalPath: INPUT_SPEC_BY_ID.zone400Grs.logicalPath,
      bytes: grsBuffer.length,
      sha256: sha256(grsBuffer),
      index: {
        version: grsIndex.version,
        root: grsIndex.root,
        rootHashHex: grsIndex.rootHash.toString('hex'),
        entryCount: grsIndex.entries.length,
        directoryOffset: grsIndex.directoryOffset,
        dataOffset: grsIndex.dataOffset,
        dataLength: grsIndex.dataLength,
      },
      kindCounts: kindSummary.counts,
      composed: {
        bounds: composed.bounds,
        tiles: composed.tiles,
        vertices: composed.vertices,
        fieldHashes,
      },
      targetChunks: targetChunkHashes,
      fChunkNames,
      seamConflictFixture: {
        failClosed: Boolean(seamConflictError),
        error: seamConflictError?.message ?? null,
      },
    },
    worldChain: {
      zones: {
        zone400Bounds: zone400.server.bounds,
        zone499Bounds: zone499.server.bounds,
      },
      targetRecord: tobRecord,
      coordinateMapping: {
        clientWorld: [clientWorldX, clientWorldY],
        serverWorld: [serverWorldX, serverWorldY],
        zone499Local: [zone499LocalX, zone499LocalY],
        zone400Local: [zone400LocalX, zone400LocalY],
        clientChunk: [clientChunkX, clientChunkY],
        clientLocal: [clientLocalX, clientLocalY],
        clientLocalVertex: [clientLocalVertexX, clientLocalVertexY],
        composedGrid: [composedGridX, composedGridY],
        composedCell: [composedCellX, composedCellY],
        fraction: [fractionX, fractionY],
        serverGrid: [serverGridX, serverGridY],
        serverCell: [serverCellX, serverCellY],
        patchTile: [patchTileX, patchTileY],
        patchWorldLocal: [patchLocalX, patchLocalY],
        patchGrid: [patchGridX, patchGridY],
        patchCell: [patchCellX, patchCellY],
        worldGridMosaicOffset: [
          serverCellX - composedCellX,
          serverCellY - composedCellY,
        ],
      },
      cellSample: {
        corners: expectedCorners,
        clientChunkCorners,
        composedCorners,
        serverCorners,
        clientRawHeight,
        serverRawHeight,
        clientElevation: clientRawHeight - 10_000,
        worldElevation: (clientRawHeight - 10_000) / 20,
        webHeight,
      },
      negativeFixtures: {
        rowMajorSwappedLocalCorners: swappedLocalCorners,
        swappedComposedAxesCorners: swappedComposedCorners,
        yFlippedComposedCorners,
      },
      fusedComparison,
      patch: {
        bytes: patch.buffer.length,
        sha256: patchHash,
        tile: [patchTileX, patchTileY],
        corners: patchCorners,
        sampleElevation: webPatchElevation,
        targetFlag: terrainPatchFlag(decodedPatch, patchCellX, patchCellY),
        serverParity: patchParity,
        clientChunkParity: patchClientParity,
        rowReversal: patchRowReversal,
        columnReversal: patchColumnReversal,
      },
      auxiliary: {
        targetWChunkPresent: Boolean(targetWChunk),
        targetWCorners,
        targetWAllZero,
        targetTAllZero,
        targetLayAllZero,
        targetFChunkPresent: targetChunkByName.has('/f10231042.raw'),
        fChunkNames,
        globalW: {
          samples: composed.wRaw.length / 2,
          minRaw: wMin,
          maxRaw: wMax,
          nonZero: wNonZero,
        },
        runtimeSemantics: 'open',
      },
    },
    buildingChain: {
      archive: {
        layoutRecordCount: layout499.records.length,
        recordInstanceId: archiveRecord.instanceId,
        raw: archiveRecord.raw,
        coordinate: archiveRecord.coordinate,
        derivedTransform: archiveRecord.derivedTransform,
        model: archiveRecord.model,
      },
      mesh: {
        assetId: mesh.assetId,
        recommendedScale: mesh.recommendedScale,
        lodCount: mesh.lods.length,
        primitiveCount: mesh.lods[0].primitives.length,
        vertexCount: positions.length / 3,
        triangleCount: primitive.triangleCount,
        bounds: mesh.bounds,
        decodedPositionBounds: vertexBounds,
      },
      normalizedRecord: {
        x: normalizedRecord.x,
        y: normalizedRecord.y,
        elevationWorld: normalizedRecord.elevationWorld,
        yawRadians: normalizedRecord.yawRadians,
        scale: normalizedRecord.scale,
        flags: normalizedRecord.flags,
      },
      placement,
      matrix: Array.from(matrix),
      matrixTranslation: [matrix[12], matrix[13], matrix[14]],
      geometryTerrainGap: {
        worldYMin,
        worldYMax,
        terrainGapMin,
        terrainGapMax,
      },
      sourceToTerrain: {
        sourceElevationWorld: tobRecord.raw.elevation / 20,
        terrainHeightAtCenter: webHeight,
        terrainMinusSource:
          webHeight - tobRecord.raw.elevation / 20,
      },
      negatives: {
        unitScale: {
          effectiveScale: unitScalePlacement.scale,
          matrixScale: unitScaleMatrix[5],
          worldYMax: unitScaleWorldYMax,
        },
        terrainElevationReplacement: {
          translationY: terrainElevationMatrix[13],
          deltaFromCanonical: terrainElevationMatrix[13] - matrix[13],
        },
      },
      rawPrecisionDifference: roundingDelta,
      ownership: 'independent-corroboration-E172-owns-source-grounding',
      runtimeGap: 'final GPU draw, camera collision, and pixel contact open',
    },
    retractions: RETRACTIONS,
    implementationRequirements: IMPLEMENTATION_REQUIREMENTS,
    residuals: RESIDUALS,
    fixtures,
    checks,
  };
}

if (
  process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(modulePath)
) {
  const report = verifyE173TerrainWorldChain();
  process.stdout.write(stablePrettyJson(report));
  process.exitCode = report.verification.failed === 0 ? 0 : 1;
}
