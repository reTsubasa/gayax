import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W064_DIRECT_GATE_PINS,
  RF_W064_EXPECTED_GATE_MODEL_COUNTS,
  RF_W064_PORTAL1_ARTIFACT_PINS,
  RF_W064_PORTAL1_RUNTIME_BLOCK_REASON,
  RF_W064_PORTAL1_SOURCE_PINS,
  RF_W064_RUNTIME_BOUNDARIES,
} from '../public/rf-w064-portal1-direct-gate-contract.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.dirname(projectRoot);

export const ZONE299_TRAVEL_AUTHORITY_SCHEMA =
  'gayax-zone299-travel-authority-v1';
export const ZONE299_TRAVEL_AUTHORITY_STATUS =
  'static-zone299-travel-authority-runtime-open';
export const ZONE299_TRAVEL_EVIDENCE_ID = 'E201';
export const ZONE299_TRAVEL_GENERATED_AT =
  '2026-12-20T00:00:00.000Z';
export const ZONE299_PARENT_ZONE_ID = 299;
export const ZONE299_SHARD_ZONE_IDS = Object.freeze([
  200,
  201,
  202,
  203,
  204,
]);
export const ZONE299_BOUNDS = Object.freeze({
  minX: -4000,
  minY: 1000,
  maxX: 16000,
  maxY: 13000,
  width: 20000,
  height: 12000,
});

export const ZONE299_TRAVEL_ERROR_CODES = Object.freeze({
  INPUT_MISSING: 'ZONE299_TRAVEL_INPUT_MISSING',
  INPUT_PARSE_FAILED: 'ZONE299_TRAVEL_INPUT_PARSE_FAILED',
  SOURCE_FILE_MISSING: 'ZONE299_TRAVEL_SOURCE_FILE_MISSING',
  SOURCE_PIN_MISMATCH: 'ZONE299_TRAVEL_SOURCE_PIN_MISMATCH',
  SHARD_DRIFT: 'ZONE299_TRAVEL_SHARD_DRIFT',
  ORIENTATION_DRIFT: 'ZONE299_TRAVEL_ORIENTATION_DRIFT',
  SHARED_EDGE_DRIFT: 'ZONE299_TRAVEL_SHARED_EDGE_DRIFT',
  ANCHOR_GEOMETRY_INVALID: 'ZONE299_TRAVEL_ANCHOR_GEOMETRY_INVALID',
  ANCHOR_DRIFT: 'ZONE299_TRAVEL_ANCHOR_DRIFT',
  ROUTE_DRIFT: 'ZONE299_TRAVEL_ROUTE_DRIFT',
  LEGACY_ZPID_DRIFT: 'ZONE299_TRAVEL_LEGACY_ZPID_DRIFT',
  DOOR_DRIFT: 'ZONE299_TRAVEL_DOOR_DRIFT',
  PORTAL_BINDING_DRIFT: 'ZONE299_TRAVEL_PORTAL_BINDING_DRIFT',
  PORTAL1_ASSET_DRIFT: 'ZONE299_TRAVEL_PORTAL1_ASSET_DRIFT',
});

export const ZONE299_TRAVEL_SOURCE_PINS = Object.freeze({
  zoningPoints: Object.freeze({
    id: 'gayax-zoning-points',
    relativePath: 'gayax-web/imports/gayax-zoning-points.json',
    bytes: 236_956,
    sha256:
      '16f9288ef32fb57d72e38c953ad607f6bd20d3e3d9e4632d2ed07699d4545dcc',
  }),
  clientMap: Object.freeze({
    id: 'gayax-client-map',
    relativePath: 'gayax-web/imports/gayax-client-map.json',
    bytes: 251_819,
    sha256:
      'e1b08200ae67e78a4e2d19334dd63e52c549a2dfd80c930c5073f3c22f8f8d72',
  }),
  portalAssets: Object.freeze({
    id: 'gayax-portal-assets',
    relativePath: 'gayax-web/imports/gayax-portal-assets.json',
    bytes: 53_234,
    sha256:
      '095c4183dc52df11156f076e3e79093e4a4d38102fb96f40789823cdcd41e13f',
  }),
  zone299Scene: Object.freeze({
    id: 'gayax-zone299-scene',
    relativePath: 'gayax-web/imports/gayax-zone299-scene.json',
    bytes: 15_421_331,
    sha256:
      '5fa74873030e1420da47d1a60f5cdfd095d9ab6d833a32ae7b97ad88feda3cab',
  }),
});

export const ZONE299_SHARD_PINS = Object.freeze([
  Object.freeze({
    zoneId: 200,
    name: '威灵山脉',
    bounds: Object.freeze({
      minX: -4000,
      minY: 5500,
      maxX: 1000,
      maxY: 10500,
      width: 5000,
      height: 5000,
    }),
    parentLocalRect: Object.freeze({
      x: 0,
      y: 4500,
      width: 5000,
      height: 5000,
    }),
    parentTerrainTile: Object.freeze([0, 576]),
    baseMapBytes: 1_544_565,
    baseMapSha256:
      '7c5644de9a8f3527813364cd61af17ee97cb2ea0b938e5ad954bef976a8d3fb0',
    tobBytes: 9_472,
    tobSha256:
      'f061495a96378ec904c6507cc3b460b5620551752596fc391446eade273431fb',
    tobRecordCount: 296,
  }),
  Object.freeze({
    zoneId: 201,
    name: '戈兰蒂峡谷',
    bounds: Object.freeze({
      minX: 11000,
      minY: 8000,
      maxX: 16000,
      maxY: 13000,
      width: 5000,
      height: 5000,
    }),
    parentLocalRect: Object.freeze({
      x: 15000,
      y: 7000,
      width: 5000,
      height: 5000,
    }),
    parentTerrainTile: Object.freeze([1920, 896]),
    baseMapBytes: 1_869_498,
    baseMapSha256:
      '47c06d92389fbfa6053f67c2ba03b7b89bd46b88056e995a9752aef72b416f29',
    tobBytes: 32_128,
    tobSha256:
      '49daf621f025d6e9b2faedd6c4b8160736b4594a4a3f051ef8a2e13af59a3106',
    tobRecordCount: 1004,
  }),
  Object.freeze({
    zoneId: 202,
    name: '梅萨海岸',
    bounds: Object.freeze({
      minX: 11000,
      minY: 3000,
      maxX: 16000,
      maxY: 8000,
      width: 5000,
      height: 5000,
    }),
    parentLocalRect: Object.freeze({
      x: 15000,
      y: 2000,
      width: 5000,
      height: 5000,
    }),
    parentTerrainTile: Object.freeze([1920, 256]),
    baseMapBytes: 1_842_737,
    baseMapSha256:
      '18b5801aed16567dae21d4955593770b6909a29d6f8035c7fc81e0feb1a82a29',
    tobBytes: 19_392,
    tobSha256:
      'bb0fd51ebcf646b0fd16f094429da09bd46bfb25cb9c033db5ef4e0d707ff7a8',
    tobRecordCount: 606,
  }),
  Object.freeze({
    zoneId: 203,
    name: '格拉泰平野',
    bounds: Object.freeze({
      minX: 6000,
      minY: 1000,
      maxX: 11000,
      maxY: 6000,
      width: 5000,
      height: 5000,
    }),
    parentLocalRect: Object.freeze({
      x: 10000,
      y: 0,
      width: 5000,
      height: 5000,
    }),
    parentTerrainTile: Object.freeze([1280, 0]),
    baseMapBytes: 1_862_066,
    baseMapSha256:
      '3a88c2be9b2544cfba81f6c8119f64c3ae95157d0a7a331de0c910c2b4adeee5',
    tobBytes: 20_448,
    tobSha256:
      '0886d7310126369a23712104d76bb1b95c6fa596e05b3ecbee8d0d5848218531',
    tobRecordCount: 639,
  }),
  Object.freeze({
    zoneId: 204,
    name: '阿尔凯高原',
    bounds: Object.freeze({
      minX: 1000,
      minY: 3000,
      maxX: 6000,
      maxY: 8000,
      width: 5000,
      height: 5000,
    }),
    parentLocalRect: Object.freeze({
      x: 5000,
      y: 2000,
      width: 5000,
      height: 5000,
    }),
    parentTerrainTile: Object.freeze([640, 256]),
    baseMapBytes: 1_878_402,
    baseMapSha256:
      'e1777322e15e4657c0bde96465afc45eed57fadbbb507d3666d5f367c9fb8a19',
    tobBytes: 42_560,
    tobSha256:
      'c8989ffde2df0dbf1373ec3f3fd7c74679dd300b10091f0f6a1dbc740a32dfb9',
    tobRecordCount: 1330,
  }),
]);

export const ZONE299_SHARED_EDGE_PINS = Object.freeze([
  Object.freeze({
    axis: 'x',
    zoneIds: Object.freeze([200, 204]),
    server: Object.freeze({
      fixed: 1000,
      min: 5500,
      max: 8000,
      length: 2500,
    }),
    parentLocal: Object.freeze({
      fixed: 5000,
      min: 4500,
      max: 7000,
      length: 2500,
    }),
  }),
  Object.freeze({
    axis: 'y',
    zoneIds: Object.freeze([201, 202]),
    server: Object.freeze({
      fixed: 8000,
      min: 11000,
      max: 16000,
      length: 5000,
    }),
    parentLocal: Object.freeze({
      fixed: 7000,
      min: 15000,
      max: 20000,
      length: 5000,
    }),
  }),
  Object.freeze({
    axis: 'x',
    zoneIds: Object.freeze([202, 203]),
    server: Object.freeze({
      fixed: 11000,
      min: 3000,
      max: 6000,
      length: 3000,
    }),
    parentLocal: Object.freeze({
      fixed: 15000,
      min: 2000,
      max: 5000,
      length: 3000,
    }),
  }),
  Object.freeze({
    axis: 'x',
    zoneIds: Object.freeze([203, 204]),
    server: Object.freeze({
      fixed: 6000,
      min: 3000,
      max: 6000,
      length: 3000,
    }),
    parentLocal: Object.freeze({
      fixed: 10000,
      min: 2000,
      max: 5000,
      length: 3000,
    }),
  }),
]);

export const ZONE299_PORTAL_ANCHOR_PINS = Object.freeze([
  Object.freeze({
    portalId: 3,
    nameId: 9203,
    name: '拉坦纳传送点',
    childZoneId: 201,
    serverGlobal: Object.freeze({ x: 12288, y: 11384, z: 235 }),
    childLocal: Object.freeze({ x: 1288, y: 3384 }),
    parentLocal: Object.freeze({ x: 16288, y: 10384 }),
    childTexel: Object.freeze({ x: 263, y: 693 }),
    childUv: Object.freeze({ u: 0.2576, v: 0.6768 }),
    parentTexel: Object.freeze({ x: 833, y: 886 }),
    parentUv: Object.freeze({ u: 0.8144, v: 0.865333 }),
  }),
  Object.freeze({
    portalId: 4,
    nameId: 9204,
    name: '昆那传送点',
    childZoneId: 204,
    serverGlobal: Object.freeze({ x: 1560, y: 7060, z: -21.3 }),
    childLocal: Object.freeze({ x: 560, y: 4060 }),
    parentLocal: Object.freeze({ x: 5560, y: 6060 }),
    childTexel: Object.freeze({ x: 114, y: 831 }),
    childUv: Object.freeze({ u: 0.112, v: 0.812 }),
    parentTexel: Object.freeze({ x: 284, y: 517 }),
    parentUv: Object.freeze({ u: 0.278, v: 0.505 }),
  }),
  Object.freeze({
    portalId: 20101,
    nameId: 9219,
    name: '维奥瓦',
    childZoneId: 201,
    serverGlobal: Object.freeze({ x: 14685, y: 9149, z: 186 }),
    childLocal: Object.freeze({ x: 3685, y: 1149 }),
    parentLocal: Object.freeze({ x: 18685, y: 8149 }),
    childTexel: Object.freeze({ x: 754, y: 235 }),
    childUv: Object.freeze({ u: 0.737, v: 0.2298 }),
    parentTexel: Object.freeze({ x: 956, y: 695 }),
    parentUv: Object.freeze({ u: 0.93425, v: 0.679083 }),
  }),
  Object.freeze({
    portalId: 20102,
    nameId: 9220,
    name: '拉坦纳',
    childZoneId: 201,
    serverGlobal: Object.freeze({ x: 11567, y: 11670, z: -55 }),
    childLocal: Object.freeze({ x: 567, y: 3670 }),
    parentLocal: Object.freeze({ x: 15567, y: 10670 }),
    childTexel: Object.freeze({ x: 116, y: 751 }),
    childUv: Object.freeze({ u: 0.1134, v: 0.734 }),
    parentTexel: Object.freeze({ x: 797, y: 910 }),
    parentUv: Object.freeze({ u: 0.77835, v: 0.889167 }),
  }),
  Object.freeze({
    portalId: 20201,
    nameId: 9221,
    name: '纽毕特',
    childZoneId: 202,
    serverGlobal: Object.freeze({ x: 13306, y: 5384, z: 0 }),
    childLocal: Object.freeze({ x: 2306, y: 2384 }),
    parentLocal: Object.freeze({ x: 17306, y: 4384 }),
    childTexel: Object.freeze({ x: 472, y: 488 }),
    childUv: Object.freeze({ u: 0.4612, v: 0.4768 }),
    parentTexel: Object.freeze({ x: 886, y: 374 }),
    parentUv: Object.freeze({ u: 0.8653, v: 0.365333 }),
  }),
  Object.freeze({
    portalId: 20301,
    nameId: 9222,
    name: '艾勒达',
    childZoneId: 203,
    serverGlobal: Object.freeze({ x: 9098, y: 2365, z: 92 }),
    childLocal: Object.freeze({ x: 3098, y: 1365 }),
    parentLocal: Object.freeze({ x: 13098, y: 1365 }),
    childTexel: Object.freeze({ x: 634, y: 279 }),
    childUv: Object.freeze({ u: 0.6196, v: 0.273 }),
    parentTexel: Object.freeze({ x: 670, y: 116 }),
    parentUv: Object.freeze({ u: 0.6549, v: 0.11375 }),
  }),
  Object.freeze({
    portalId: 20401,
    nameId: 9223,
    name: '昆那',
    childZoneId: 204,
    serverGlobal: Object.freeze({ x: 4592, y: 4818, z: 55 }),
    childLocal: Object.freeze({ x: 3592, y: 1818 }),
    parentLocal: Object.freeze({ x: 8592, y: 3818 }),
    childTexel: Object.freeze({ x: 735, y: 372 }),
    childUv: Object.freeze({ u: 0.7184, v: 0.3636 }),
    parentTexel: Object.freeze({ x: 439, y: 325 }),
    parentUv: Object.freeze({ u: 0.4296, v: 0.318167 }),
  }),
  Object.freeze({
    portalId: 20402,
    nameId: 9224,
    name: '奎布',
    childZoneId: 204,
    serverGlobal: Object.freeze({ x: 1903, y: 7236, z: -227 }),
    childLocal: Object.freeze({ x: 903, y: 4236 }),
    parentLocal: Object.freeze({ x: 5903, y: 6236 }),
    childTexel: Object.freeze({ x: 184, y: 867 }),
    childUv: Object.freeze({ u: 0.1806, v: 0.8472 }),
    parentTexel: Object.freeze({ x: 302, y: 532 }),
    parentUv: Object.freeze({ u: 0.29515, v: 0.519667 }),
  }),
]);

export const ZONE299_ROUTE_BINDING_PINS = Object.freeze([
  Object.freeze({
    directionId: '199->299',
    gateCode: 'G09',
    routeKind: 'gateway',
    evidenceClass: 'direct',
    routeZpid: 43,
    sourcePhysicalIndex: 42,
    sourceOffset: 2646,
    sourceRecordSha256:
      'd1db8c81f0335eb721a1aa207cb4758ed78bb71d9859f9ffd7fb2fb1215172b6',
  }),
  Object.freeze({
    directionId: '220->299',
    gateCode: 'G12',
    routeKind: 'gateway',
    evidenceClass: 'heuristic',
    routeZpid: 40,
    sourcePhysicalIndex: 39,
    sourceOffset: 2457,
    sourceRecordSha256:
      '9cad62c0b7b2fe014c7d5652236b2c3abf7f97d76f051b02133c95751725968d',
    anchorPortalId: 22001,
    anchorServerGlobal: Object.freeze({ x: -2513, y: 9066, z: 257 }),
    anchorRawRecordSha256:
      '84ec25c319fd4fc04fd5b41b1d333953537192347dbdcbb4530752b890ae56f9',
  }),
  Object.freeze({
    directionId: '221->299',
    gateCode: 'G13',
    routeKind: 'dungeon',
    evidenceClass: 'no-evidence',
    routeZpid: 42,
    sourcePhysicalIndex: 41,
    sourceOffset: 2583,
    sourceRecordSha256:
      '960023ad5917ab65b92260b64a7de76a272ea5ba51e17ec4180fbdbada17426f',
  }),
  Object.freeze({
    directionId: '222->299',
    gateCode: 'G14',
    routeKind: 'dungeon',
    evidenceClass: 'no-evidence',
    routeZpid: 52,
    sourcePhysicalIndex: 51,
    sourceOffset: 3213,
    sourceRecordSha256:
      'a0a9d74831d6cbed4aad5f8901245af4e08408cd0cbc739f8d98dc45decf6a91',
  }),
  Object.freeze({
    directionId: '299->199',
    gateCode: 'G15',
    routeKind: 'gateway',
    evidenceClass: 'direct',
    routeZpid: 44,
    sourcePhysicalIndex: 43,
    sourceOffset: 2709,
    sourceRecordSha256:
      '9fa9d0d430595456c05d98b596d9f16e3b49f09743e6552688fc415d84909d0d',
  }),
  Object.freeze({
    directionId: '299->220',
    gateCode: 'G16',
    routeKind: 'gateway',
    evidenceClass: 'heuristic',
    routeZpid: 39,
    sourcePhysicalIndex: 38,
    sourceOffset: 2394,
    sourceRecordSha256:
      '05d5ff5dac8b7e2bde7ab3f8109f4a1fd9dc3cfebee89d1e036f5c9f0620bcb7',
    anchorPortalId: 20101,
    anchorServerGlobal: Object.freeze({ x: 14685, y: 9149, z: 186 }),
    anchorRawRecordSha256:
      '282e3d26c82dcbeb524acb6aee75d3f894293e848e1754d51a5e6cf15f8dfe8d',
  }),
  Object.freeze({
    directionId: '299->221',
    gateCode: 'G17',
    routeKind: 'dungeon',
    evidenceClass: 'no-evidence',
    routeZpid: 41,
    sourcePhysicalIndex: 40,
    sourceOffset: 2520,
    sourceRecordSha256:
      '52599d8fe4d387a8fad9c3af4a33dd2a1dbe5030bf9daa5b25ed5bba6a586a51',
  }),
  Object.freeze({
    directionId: '299->222',
    gateCode: 'G18',
    routeKind: 'dungeon',
    evidenceClass: 'no-evidence',
    routeZpid: 51,
    sourcePhysicalIndex: 50,
    sourceOffset: 3150,
    sourceRecordSha256:
      '1cb032992010d3853f4f9eb0fede4abd8e384dc70346bb06c5fd91e68585f7de',
  }),
  Object.freeze({
    directionId: '299->399',
    gateCode: 'G19',
    routeKind: 'gateway',
    evidenceClass: 'direct',
    routeZpid: 49,
    sourcePhysicalIndex: 48,
    sourceOffset: 3024,
    sourceRecordSha256:
      '188380c46c05f56886e9ea4336a3d6ff36b2009596b4faf4998d64439bbded9d',
  }),
  Object.freeze({
    directionId: '299->499',
    gateCode: 'G20',
    routeKind: 'gateway',
    evidenceClass: 'no-evidence',
    routeZpid: 72,
    sourcePhysicalIndex: 71,
    sourceOffset: 4473,
    sourceRecordSha256:
      '875ef0b43d2cc090ef1ae93e2efb7523038ab7d38439d179e8dd55ada6ca63e7',
  }),
  Object.freeze({
    directionId: '399->299',
    gateCode: 'G24',
    routeKind: 'gateway',
    evidenceClass: 'direct',
    routeZpid: 50,
    sourcePhysicalIndex: 49,
    sourceOffset: 3087,
    sourceRecordSha256:
      'd926ab2bb964047b41f965c7b693462c9663e83d430f53f468202ab2ceb922c8',
  }),
  Object.freeze({
    directionId: '499->299',
    gateCode: 'G31',
    routeKind: 'gateway',
    evidenceClass: 'no-evidence',
    routeZpid: 71,
    sourcePhysicalIndex: 70,
    sourceOffset: 4410,
    sourceRecordSha256:
      '361262c03b0b90b28f08878013253c33dc1f02f5c912a51104dd4661da142056',
  }),
]);

export const ZONE299_LEGACY_ZPID_PINS = Object.freeze([
  Object.freeze({
    zpid: 101,
    fromZoneId: 204,
    toZoneId: 200,
    sourcePhysicalIndex: 100,
    sourceOffset: 6300,
    sourceRecordSha256:
      'fbf1fb5dce543161e26ec169ce2e991fd94a7d191310a77060bb31e6f95ffbc7',
    triggerBox: Object.freeze({
      min: Object.freeze({ x: -4000, y: 5500, z: -1500 }),
      max: Object.freeze({ x: 950, y: 8000, z: 50000 }),
    }),
    delta: Object.freeze({ dx: 0, dy: 0, dz: 0, dh: 0 }),
  }),
  Object.freeze({
    zpid: 102,
    fromZoneId: 200,
    toZoneId: 204,
    sourcePhysicalIndex: 101,
    sourceOffset: 6363,
    sourceRecordSha256:
      'd42bfd5fffe0582513b93927a58fe9cc3c6ca63eba04dad89aac1dbad574ecc4',
    triggerBox: Object.freeze({
      min: Object.freeze({ x: 1050, y: 5500, z: -1500 }),
      max: Object.freeze({ x: 6000, y: 8000, z: 50000 }),
    }),
    delta: Object.freeze({ dx: 0, dy: 0, dz: 0, dh: 0 }),
  }),
]);

export const ZONE299_DOOR_PINS = Object.freeze([
  Object.freeze({
    objectSpawnId: 29933180,
    spawnGroupId: 2993318,
    objectId: 204000,
    sourcePhysicalIndex: 1687,
    childZoneId: 204,
    serverGlobal: Object.freeze({
      x: 3848.929931640625,
      y: 3402,
      z: 0,
    }),
    childLocal: Object.freeze({
      x: 2848.929931640625,
      y: 402,
    }),
    object: Object.freeze({
      nameId: 1012,
      name: '人类',
      model: 2001,
      category: 11,
      categoryLabel: 'door',
      height: 100,
      hp: 100,
      level: 1,
    }),
    spawnGroup: Object.freeze({
      eventId: 0,
      radius: 60,
      respawnSeconds: 50,
      type: 2,
      typeLabel: 'SPAWN_NPC',
      patrolPathId: 0,
      heading: 56,
      linkMobFlag: 0,
      linkMobRadius: 0,
      territoryRadius: 390,
    }),
  }),
  Object.freeze({
    objectSpawnId: 29933570,
    spawnGroupId: 2993357,
    objectId: 204001,
    sourcePhysicalIndex: 1686,
    childZoneId: 204,
    serverGlobal: Object.freeze({
      x: 5778.75,
      y: 4427.81982421875,
      z: 0,
    }),
    childLocal: Object.freeze({
      x: 4778.75,
      y: 1427.81982421875,
    }),
    object: Object.freeze({
      nameId: 1010,
      name: '其他国家5',
      model: 2001,
      category: 11,
      categoryLabel: 'door',
      height: 32,
      hp: 200,
      level: 1,
    }),
    spawnGroup: Object.freeze({
      eventId: 0,
      radius: 50,
      respawnSeconds: 350,
      type: 2,
      typeLabel: 'SPAWN_NPC',
      patrolPathId: 0,
      heading: 104,
      linkMobFlag: 0,
      linkMobRadius: 0,
      territoryRadius: 380,
    }),
  }),
  Object.freeze({
    objectSpawnId: 29933580,
    spawnGroupId: 2993358,
    objectId: 204002,
    sourcePhysicalIndex: 1685,
    childZoneId: 204,
    serverGlobal: Object.freeze({
      x: 5804.7001953125,
      y: 4387.31005859375,
      z: 0,
    }),
    childLocal: Object.freeze({
      x: 4804.7001953125,
      y: 1387.31005859375,
    }),
    object: Object.freeze({
      nameId: 1012,
      name: '人类',
      model: 2001,
      category: 11,
      categoryLabel: 'door',
      height: 50,
      hp: 300,
      level: 1,
    }),
    spawnGroup: Object.freeze({
      eventId: 0,
      radius: 50,
      respawnSeconds: 350,
      type: 2,
      typeLabel: 'SPAWN_NPC',
      patrolPathId: 0,
      heading: 104,
      linkMobFlag: 0,
      linkMobRadius: 0,
      territoryRadius: 380,
    }),
  }),
]);

export const ZONE299_PORTAL_ASSET_SUMMARY_PIN = Object.freeze({
  packages: 3,
  sourceEntries: 26,
  sourceNifs: 5,
  sourcePngs: 10,
  sourceDds: 10,
  sourceTexts: 1,
  parsedModelNifs: 3,
  models: 3,
  modelsWithPrimitives: 2,
  primitives: 4,
  vertexCount: 991,
  triangleCount: 1210,
  textures: 5,
  sourceShapes: 44,
  sourceVertices: 9301,
  sourceTriangles: 1448,
  skippedShapes: 40,
});

export const ZONE299_GLOBAL_GATE_CENSUS = Object.freeze({
  total: 36,
  direct: 4,
  heuristic: 6,
  noEvidence: 26,
  runtimeOpen: 36,
  runtimeClosed: 0,
  visible: 0,
  renderable: 0,
});

export const ZONE299_TRAVEL_RUNTIME_BOUNDARIES = Object.freeze({
  staticOnly: true,
  staticAuthorityConsumptionAllowed: true,
  runtimeClosed: false,
  webApplyAllowed: false,
  visibility: 'open',
  animation: 'open',
  particlePlayback: 'open',
  authoritativeCollision: 'open',
  eventBinding: 'open',
  onlineLanding: 'open',
  reconnect: 'open',
  doorRuntimeConversion: 'open',
});

const RAW_RECORD_FIELDS = Object.freeze([
  'sourcePhysicalIndex',
  'sourceOffset',
  'sourceStatusByte',
  'sourceRecordSha256',
  'ZoneID',
  'GameID',
  'ToZoneID',
  'x_min',
  'y_min',
  'z_min',
  'x_max',
  'y_max',
  'z_max',
  'dx',
  'dy',
  'dz',
  'dh',
  'ZPID',
  'need_itemid',
  'need_itemtype',
  'Priority',
  'needItemTypeLabel',
]);

const SHARD_BY_ZONE_ID = new Map(
  ZONE299_SHARD_PINS.map((pin) => [pin.zoneId, pin]),
);
const ANCHOR_PIN_BY_ID = new Map(
  ZONE299_PORTAL_ANCHOR_PINS.map((pin) => [pin.portalId, pin]),
);
const DIRECT_GATE_PIN_BY_CODE = new Map(
  RF_W064_DIRECT_GATE_PINS.map((pin) => [pin.gateCode, pin]),
);
const DOOR_PIN_BY_OBJECT_SPAWN_ID = new Map(
  ZONE299_DOOR_PINS.map((pin) => [pin.objectSpawnId, pin]),
);

let cachedAuthority = null;

function clone(value) {
  return structuredClone(value);
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  return value;
}

export class Zone299TravelAuthorityError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'Zone299TravelAuthorityError';
    this.code = code;
    this.details = details;
  }
}

function fail(code, message, details = {}) {
  throw new Zone299TravelAuthorityError(code, message, details);
}

function invariant(condition, code, message, details = {}) {
  if (!condition) {
    fail(code, message, details);
  }
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readPinnedJson(pin) {
  const absolutePath = path.join(
    repoRoot,
    ...pin.relativePath.split('/'),
  );
  invariant(
    fs.existsSync(absolutePath),
    ZONE299_TRAVEL_ERROR_CODES.SOURCE_FILE_MISSING,
    `缺少 Zone 299 传送权威输入 ${pin.relativePath}`,
    { sourceId: pin.id, relativePath: pin.relativePath },
  );
  const buffer = fs.readFileSync(absolutePath);
  const actualSha256 = sha256(buffer);
  invariant(
    buffer.length === pin.bytes && actualSha256 === pin.sha256,
    ZONE299_TRAVEL_ERROR_CODES.SOURCE_PIN_MISMATCH,
    `${pin.relativePath} 与冻结的 Zone 299 传送证据不一致`,
    {
      sourceId: pin.id,
      relativePath: pin.relativePath,
      expected: { bytes: pin.bytes, sha256: pin.sha256 },
      actual: { bytes: buffer.length, sha256: actualSha256 },
    },
  );
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch (error) {
    fail(
      ZONE299_TRAVEL_ERROR_CODES.INPUT_PARSE_FAILED,
      `${pin.relativePath} 无法解析为 JSON`,
      { sourceId: pin.id, cause: error instanceof Error ? error.message : String(error) },
    );
  }
}

export function loadZone299TravelAuthorityInputs() {
  return {
    zoningPointArchive: readPinnedJson(
      ZONE299_TRAVEL_SOURCE_PINS.zoningPoints,
    ),
    clientMapArchive: readPinnedJson(
      ZONE299_TRAVEL_SOURCE_PINS.clientMap,
    ),
    portalAssetsArchive: readPinnedJson(
      ZONE299_TRAVEL_SOURCE_PINS.portalAssets,
    ),
    zone299SceneArchive: readPinnedJson(
      ZONE299_TRAVEL_SOURCE_PINS.zone299Scene,
    ),
  };
}

function rectFromBounds(bounds) {
  return {
    x: bounds.minX,
    y: bounds.minY,
    width: bounds.width,
    height: bounds.height,
  };
}

function parentLocalRectFor(bounds, parentBounds) {
  return {
    x: bounds.minX - parentBounds.minX,
    y: bounds.minY - parentBounds.minY,
    width: bounds.width,
    height: bounds.height,
  };
}

function sameBounds(left, right) {
  return Boolean(
    left
    && right
    && left.minX === right.minX
    && left.minY === right.minY
    && left.maxX === right.maxX
    && left.maxY === right.maxY
    && left.width === right.width
    && left.height === right.height,
  );
}

function sameRect(left, right) {
  return Boolean(
    left
    && right
    && left.x === right.x
    && left.y === right.y
    && left.width === right.width
    && left.height === right.height,
  );
}

function samePoint(left, right) {
  return Boolean(
    left
    && right
    && left.x === right.x
    && left.y === right.y,
  );
}

function sameUv(left, right) {
  return Boolean(
    left
    && right
    && left.u === right.u
    && left.v === right.v,
  );
}

function roundDecimal(value, digits = 6) {
  return Number(value.toFixed(digits));
}

function pointInsideBounds(x, y, bounds) {
  return (
    x >= bounds.minX
    && x <= bounds.maxX
    && y >= bounds.minY
    && y <= bounds.maxY
  );
}

function containingShardIds(x, y) {
  return ZONE299_SHARD_PINS
    .filter((shard) => pointInsideBounds(x, y, shard.bounds))
    .map((shard) => shard.zoneId);
}

function computeSharedEdges(shards, parentBounds) {
  const sharedEdges = [];
  for (let leftIndex = 0; leftIndex < shards.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < shards.length;
      rightIndex += 1
    ) {
      const left = shards[leftIndex];
      const right = shards[rightIndex];
      const leftBounds = left.bounds;
      const rightBounds = right.bounds;
      const xFixed = leftBounds.maxX === rightBounds.minX
        ? leftBounds.maxX
        : rightBounds.maxX === leftBounds.minX
          ? rightBounds.maxX
          : null;
      if (xFixed !== null) {
        const overlapMin = Math.max(leftBounds.minY, rightBounds.minY);
        const overlapMax = Math.min(leftBounds.maxY, rightBounds.maxY);
        if (overlapMax > overlapMin) {
          sharedEdges.push({
            axis: 'x',
            zoneIds: [left.zoneId, right.zoneId],
            server: {
              fixed: xFixed,
              min: overlapMin,
              max: overlapMax,
              length: overlapMax - overlapMin,
            },
            parentLocal: {
              fixed: xFixed - parentBounds.minX,
              min: overlapMin - parentBounds.minY,
              max: overlapMax - parentBounds.minY,
              length: overlapMax - overlapMin,
            },
          });
        }
      }
      const yFixed = leftBounds.maxY === rightBounds.minY
        ? leftBounds.maxY
        : rightBounds.maxY === leftBounds.minY
          ? rightBounds.maxY
          : null;
      if (yFixed !== null) {
        const overlapMin = Math.max(leftBounds.minX, rightBounds.minX);
        const overlapMax = Math.min(leftBounds.maxX, rightBounds.maxX);
        if (overlapMax > overlapMin) {
          sharedEdges.push({
            axis: 'y',
            zoneIds: [left.zoneId, right.zoneId],
            server: {
              fixed: yFixed,
              min: overlapMin,
              max: overlapMax,
              length: overlapMax - overlapMin,
            },
            parentLocal: {
              fixed: yFixed - parentBounds.minY,
              min: overlapMin - parentBounds.minX,
              max: overlapMax - parentBounds.minX,
              length: overlapMax - overlapMin,
            },
          });
        }
      }
    }
  }
  return sharedEdges;
}

function rawRecordMap(records, code, label) {
  invariant(
    Array.isArray(records),
    code,
    `${label} 缺少 records 数组`,
  );
  const byZpid = new Map();
  for (const record of records) {
    const zpid = record?.ZPID;
    invariant(
      Number.isInteger(zpid),
      code,
      `${label} 存在非法 ZPID`,
      { zpid },
    );
    invariant(
      !byZpid.has(zpid),
      code,
      `${label} 存在重复 ZPID ${zpid}`,
      { zpid },
    );
    byZpid.set(zpid, record);
  }
  return byZpid;
}

function assertRawRecordsMatch(
  zoningRecord,
  sceneRecord,
  zpid,
  code,
) {
  for (const field of RAW_RECORD_FIELDS) {
    invariant(
      zoningRecord[field] === sceneRecord[field],
      code,
      `ZPID ${zpid} 的归档字段 ${field} 与 Zone 299 场景记录不一致`,
      {
        zpid,
        field,
        zoningValue: zoningRecord[field],
        sceneValue: sceneRecord[field],
      },
    );
  }
}

function recordTriggerBox(record) {
  return {
    min: {
      x: record.x_min,
      y: record.y_min,
      z: record.z_min,
    },
    max: {
      x: record.x_max,
      y: record.y_max,
      z: record.z_max,
    },
  };
}

function recordDelta(record) {
  return {
    dx: record.dx,
    dy: record.dy,
    dz: record.dz,
    dh: record.dh,
  };
}

function recordSourceTicket(record) {
  return {
    required: Number(record.need_itemid) !== 0,
    needItemId: Number(record.need_itemid),
    needItemType: Number(record.need_itemtype),
    needItemTypeLabel: record.needItemTypeLabel,
  };
}

function recordTicket(record) {
  const sourceTicket = recordSourceTicket(record);
  return {
    ...sourceTicket,
    runtimePolicy: sourceTicket.required
      ? 'server-zoning-point-enforce-and-consume-ticket-v1'
      : 'not-required',
  };
}

function triggerParentLocalFromRecord(record, parentBounds) {
  return {
    minX: record.x_min - parentBounds.minX,
    minY: record.y_min - parentBounds.minY,
    maxX: record.x_max - parentBounds.minX,
    maxY: record.y_max - parentBounds.minY,
  };
}

function buildShards(clientMapArchive, zone299SceneArchive) {
  const parentBounds = clientMapArchive?.worldBaseMaps
    ?.find((entry) => String(entry?.worldZoneId) === String(ZONE299_PARENT_ZONE_ID))
    ?.worldBounds;
  invariant(
    sameBounds(parentBounds, ZONE299_BOUNDS),
    ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
    'Zone 299 父区 worldBounds 与 E201 权威边界不一致',
    { actual: parentBounds ?? null },
  );
  const worldBaseMap = clientMapArchive.worldBaseMaps.find(
    (entry) => String(entry?.worldZoneId) === String(ZONE299_PARENT_ZONE_ID),
  );
  invariant(
    String(worldBaseMap.policy).includes('y-down'),
    ZONE299_TRAVEL_ERROR_CODES.ORIENTATION_DRIFT,
    'Zone 299 父区底图策略未声明 y-down',
    { policy: worldBaseMap.policy },
  );
  invariant(
    isDeepStrictEqual(
      [...(worldBaseMap.expectedMemberZoneIds ?? [])].map(Number),
      ZONE299_SHARD_ZONE_IDS,
    ),
    ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
    'Zone 299 子区成员集合与 200..204 权威集合不一致',
  );
  invariant(
    Array.isArray(worldBaseMap.layers)
      && worldBaseMap.layers.length === ZONE299_SHARD_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
    'Zone 299 子区图层数量不是 5',
    { count: worldBaseMap.layers?.length ?? null },
  );
  invariant(
    sameBounds(zone299SceneArchive?.zone?.modernBounds, ZONE299_BOUNDS),
    ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
    'Zone 299 场景 modernBounds 与 E201 权威边界不一致',
  );
  invariant(
    isDeepStrictEqual(
      [...(zone299SceneArchive?.zone?.sourceZoneIds ?? [])].map(Number),
      ZONE299_SHARD_ZONE_IDS,
    ),
    ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
    'Zone 299 场景 sourceZoneIds 与 200..204 不一致',
  );

  const sceneShardById = new Map(
    (zone299SceneArchive.zone.sourceZones ?? []).map(
      (entry) => [Number(entry.sourceZoneId), entry],
    ),
  );
  const mapsById = new Map(
    (clientMapArchive.maps ?? []).map(
      (entry) => [Number(entry.sourceZoneId), entry],
    ),
  );

  const shards = ZONE299_SHARD_PINS.map((pin) => {
    const layer = worldBaseMap.layers.find(
      (entry) => Number(entry.id) === pin.zoneId,
    );
    const sceneShard = sceneShardById.get(pin.zoneId);
    const clientMap = mapsById.get(pin.zoneId);
    invariant(
      layer && sceneShard && clientMap,
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 缺少场景或底图记录`,
      { zoneId: pin.zoneId },
    );
    invariant(
      layer.sourceZoneName === pin.name
        && sceneShard.name === pin.name,
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 名称不一致`,
      {
        zoneId: pin.zoneId,
        expected: pin.name,
        layerName: layer.sourceZoneName,
        sceneName: sceneShard.name,
      },
    );
    invariant(
      sameBounds(layer.bounds, pin.bounds)
        && sameBounds(sceneShard.bounds, pin.bounds)
        && sameBounds(clientMap.sourceBounds, pin.bounds),
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 边界不一致`,
      { zoneId: pin.zoneId },
    );
    invariant(
      sameRect(layer.localRect, pin.parentLocalRect)
        && sameRect(sceneShard.localRect, pin.parentLocalRect)
        && sameRect(
          parentLocalRectFor(pin.bounds, ZONE299_BOUNDS),
          pin.parentLocalRect,
        ),
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 父区 localRect 不一致`,
      { zoneId: pin.zoneId },
    );
    invariant(
      layer.file?.bytes === pin.baseMapBytes
        && layer.file?.sha256 === pin.baseMapSha256
        && clientMap.basePng?.file?.sha256 === pin.baseMapSha256,
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 底图文件证据不一致`,
      { zoneId: pin.zoneId },
    );
    invariant(
      layer.header?.width === 1024
        && layer.header?.height === 1024
        && clientMap.basePng?.header?.width === 1024
        && clientMap.basePng?.header?.height === 1024,
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 底图尺寸不是 1024x1024`,
      { zoneId: pin.zoneId },
    );
    invariant(
      layer.tob?.file?.bytes === pin.tobBytes
        && layer.tob?.file?.sha256 === pin.tobSha256
        && layer.tob?.recordCount === pin.tobRecordCount,
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} TOB 证据不一致`,
      { zoneId: pin.zoneId },
    );
    invariant(
      clientMap.presentation?.pixelMapping?.orientation === 'world-y-down',
      ZONE299_TRAVEL_ERROR_CODES.ORIENTATION_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 底图方向不是 world-y-down`,
      {
        zoneId: pin.zoneId,
        orientation: clientMap.presentation?.pixelMapping?.orientation ?? null,
      },
    );
    const parentTerrainTile = [
      Math.floor(
        (pin.parentLocalRect.x / ZONE299_BOUNDS.width) * 2560,
      ),
      Math.floor(
        (pin.parentLocalRect.y / ZONE299_BOUNDS.height) * 1536,
      ),
    ];
    invariant(
      isDeepStrictEqual(parentTerrainTile, [...pin.parentTerrainTile]),
      ZONE299_TRAVEL_ERROR_CODES.SHARD_DRIFT,
      `Zone 299 子区 ${pin.zoneId} 父区地形 tile 原点不一致`,
      { zoneId: pin.zoneId, expected: [...pin.parentTerrainTile], actual: parentTerrainTile },
    );
    return {
      zoneId: pin.zoneId,
      id: String(pin.zoneId),
      name: pin.name,
      role: 'scene-shard',
      activeTravelNode: false,
      bounds: clone(pin.bounds),
      parentLocalRect: clone(pin.parentLocalRect),
      parentTerrainTile,
      baseMap: {
        entryName: layer.entryName,
        relativePath: layer.file.path,
        bytes: layer.file.bytes,
        sha256: layer.file.sha256,
        width: layer.header.width,
        height: layer.header.height,
        orientation: 'y-down',
        flipY: false,
      },
      tob: {
        entryName: layer.tob.entryName,
        relativePath: layer.tob.file.path,
        bytes: layer.tob.file.bytes,
        sha256: layer.tob.file.sha256,
        recordCount: layer.tob.recordCount,
      },
    };
  });

  const sharedEdges = computeSharedEdges(shards, ZONE299_BOUNDS);
  invariant(
    isDeepStrictEqual(sharedEdges, clone(ZONE299_SHARED_EDGE_PINS)),
    ZONE299_TRAVEL_ERROR_CODES.SHARED_EDGE_DRIFT,
    'Zone 299 子区共享边与 E201 四条断点不一致',
    { actual: sharedEdges },
  );
  return { shards, sharedEdges };
}

function buildPortalAnchors(zone299SceneArchive) {
  const scenePortals = zone299SceneArchive?.travel?.portals;
  invariant(
    Array.isArray(scenePortals)
      && scenePortals.length === ZONE299_PORTAL_ANCHOR_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
    'Zone 299 Portal 锚点数量不是 8',
    { count: scenePortals?.length ?? null },
  );
  const scenePortalById = new Map(
    scenePortals.map((portal) => [Number(portal.id), portal]),
  );
  invariant(
    scenePortalById.size === ZONE299_PORTAL_ANCHOR_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
    'Zone 299 Portal 锚点 ID 存在重复或缺失',
  );

  const anchors = ZONE299_PORTAL_ANCHOR_PINS.map((pin) => {
    const portal = scenePortalById.get(pin.portalId);
    const shard = SHARD_BY_ZONE_ID.get(pin.childZoneId);
    invariant(
      portal && shard,
      ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
      `Portal ${pin.portalId} 缺少场景记录或子区 ${pin.childZoneId}`,
      { portalId: pin.portalId, childZoneId: pin.childZoneId },
    );
    const childLocal = {
      x: portal.x - shard.bounds.minX,
      y: portal.y - shard.bounds.minY,
    };
    const parentLocal = {
      x: portal.x - ZONE299_BOUNDS.minX,
      y: portal.y - ZONE299_BOUNDS.minY,
    };
    invariant(
      Number.isFinite(portal.x)
        && Number.isFinite(portal.y)
        && Number.isFinite(portal.z)
        && pointInsideBounds(portal.x, portal.y, shard.bounds)
        && pointInsideBounds(portal.x, portal.y, ZONE299_BOUNDS),
      ZONE299_TRAVEL_ERROR_CODES.ANCHOR_GEOMETRY_INVALID,
      `Portal ${pin.portalId} 坐标越出声明子区或父区边界`,
      {
        portalId: pin.portalId,
        serverGlobal: { x: portal.x, y: portal.y, z: portal.z },
        childBounds: shard.bounds,
        parentBounds: ZONE299_BOUNDS,
      },
    );
    invariant(
      portal.nameId === pin.nameId
        && portal.name === pin.name
        && Number(portal.zoneId) === pin.childZoneId
        && portal.playableZone === false
        && Number(portal.radius) === 5
        && Number(portal.area) === 15
        && portal.x === pin.serverGlobal.x
        && portal.y === pin.serverGlobal.y
        && portal.z === pin.serverGlobal.z,
      ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
      `Portal ${pin.portalId} 元数据与 E198R/E201 不一致`,
      { portalId: pin.portalId },
    );
    invariant(
      samePoint(childLocal, pin.childLocal)
        && samePoint(parentLocal, pin.parentLocal)
        && samePoint(
          { x: portal.localX, y: portal.localY },
          childLocal,
        )
        && samePoint(
          { x: portal.parentLocalX, y: portal.parentLocalY },
          parentLocal,
        ),
      ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
      `Portal ${pin.portalId} 子区/父区局部坐标投影不一致`,
      { portalId: pin.portalId, childLocal, parentLocal },
    );
    const childUv = {
      u: roundDecimal(childLocal.x / shard.bounds.width),
      v: roundDecimal(childLocal.y / shard.bounds.height),
    };
    const childContinuousTexel = {
      x: (childLocal.x / shard.bounds.width) * 1024,
      y: (childLocal.y / shard.bounds.height) * 1024,
    };
    const childTexel = {
      x: Math.floor(childContinuousTexel.x),
      y: Math.floor(childContinuousTexel.y),
    };
    const parentUv = {
      u: roundDecimal(parentLocal.x / ZONE299_BOUNDS.width),
      v: roundDecimal(parentLocal.y / ZONE299_BOUNDS.height),
    };
    const parentContinuousTexel = {
      x: (parentLocal.x / ZONE299_BOUNDS.width) * 1024,
      y: (parentLocal.y / ZONE299_BOUNDS.height) * 1024,
    };
    const parentTexel = {
      x: Math.floor(parentContinuousTexel.x),
      y: Math.floor(parentContinuousTexel.y),
    };
    invariant(
      samePoint(childTexel, pin.childTexel)
        && sameUv(childUv, pin.childUv)
        && samePoint(parentTexel, pin.parentTexel)
        && sameUv(parentUv, pin.parentUv),
      ZONE299_TRAVEL_ERROR_CODES.ANCHOR_DRIFT,
      `Portal ${pin.portalId} 的 y-down 底图/父图集投影不一致`,
      {
        portalId: pin.portalId,
        childTexel,
        childUv,
        parentTexel,
        parentUv,
      },
    );
    return {
      portalId: pin.portalId,
      nameId: pin.nameId,
      name: pin.name,
      childZoneId: pin.childZoneId,
      childZoneName: shard.name,
      playableZone: false,
      radius: portal.radius,
      area: portal.area,
      serverGlobal: {
        x: portal.x,
        y: portal.y,
        z: portal.z,
      },
      childLocal,
      parentLocal,
      childBaseMap: {
        orientation: 'y-down',
        flipY: false,
        width: 1024,
        height: 1024,
        uv: childUv,
        continuousTexel: childContinuousTexel,
        texel: childTexel,
      },
      parentAtlas: {
        orientation: 'y-down',
        flipY: false,
        width: 1024,
        height: 1024,
        uv: parentUv,
        continuousTexel: parentContinuousTexel,
        texel: parentTexel,
      },
    };
  });
  return anchors;
}

function buildActiveRoutes(
  zoningPointArchive,
  zone299SceneArchive,
  portalAssetsArchive,
  anchors,
) {
  const zoningRecords = rawRecordMap(
    zoningPointArchive?.records,
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    'ZoningPoint 归档',
  );
  const sceneRecords = rawRecordMap(
    zone299SceneArchive?.travel?.zoningPoints?.records,
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    'Zone 299 场景 ZoningPoint',
  );
  const expectedExternalZPIDs = new Set(
    ZONE299_ROUTE_BINDING_PINS.map((pin) => pin.routeZpid),
  );
  const expectedLegacyZPIDs = new Set(
    ZONE299_LEGACY_ZPID_PINS.map((pin) => pin.zpid),
  );
  const expectedAllZPIDs = new Set([
    ...expectedExternalZPIDs,
    ...expectedLegacyZPIDs,
  ]);
  invariant(
    sceneRecords.size === expectedAllZPIDs.size
      && [...sceneRecords.keys()].every((zpid) => expectedAllZPIDs.has(zpid)),
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    'Zone 299 场景 ZoningPoint 行集合不是预期的 12 条外部路由 + 2 条 legacy 行',
    { actualZpids: [...sceneRecords.keys()].sort((a, b) => a - b) },
  );
  for (const zpid of expectedAllZPIDs) {
    const zoningRecord = zoningRecords.get(zpid);
    const sceneRecord = sceneRecords.get(zpid);
    invariant(
      zoningRecord && sceneRecord,
      ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
      `ZPID ${zpid} 缺少归档或场景记录`,
      { zpid },
    );
    assertRawRecordsMatch(
      zoningRecord,
      sceneRecord,
      zpid,
      expectedLegacyZPIDs.has(zpid)
        ? ZONE299_TRAVEL_ERROR_CODES.LEGACY_ZPID_DRIFT
        : ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    );
  }

  const activeZoneIds = (zoningPointArchive.activeZoneScope?.ids ?? [])
    .map(Number);
  invariant(
    activeZoneIds.length === 17
      && activeZoneIds.includes(ZONE299_PARENT_ZONE_ID)
      && ZONE299_SHARD_ZONE_IDS.every((zoneId) => !activeZoneIds.includes(zoneId)),
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    '17-Zone 活跃传送图必须包含 299 且不得把 200..204 当作活跃节点',
    { activeZoneIds },
  );
  const directedEdges = zoningPointArchive?.graph?.directedEdges;
  const undirectedEdges = zoningPointArchive?.graph?.undirectedEdges;
  invariant(
    Array.isArray(directedEdges)
      && directedEdges.length === 34
      && Array.isArray(undirectedEdges)
      && undirectedEdges.length === 17,
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    '活跃 ZoningPoint 图不再是 34 有向边 / 17 无向对',
    {
      directedEdgeCount: directedEdges?.length ?? null,
      undirectedEdgeCount: undirectedEdges?.length ?? null,
    },
  );
  invariant(
    directedEdges.every(
      (edge) => edge.zpid !== 101 && edge.zpid !== 102
        && !ZONE299_SHARD_ZONE_IDS.includes(Number(edge.fromZoneId))
        && !ZONE299_SHARD_ZONE_IDS.includes(Number(edge.toZoneId)),
    ),
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    'legacy 子区 ZPID 101/102 或 200..204 混入活跃传送图',
  );
  const zone299Edges = directedEdges.filter(
    (edge) => Number(edge.fromZoneId) === ZONE299_PARENT_ZONE_ID
      || Number(edge.toZoneId) === ZONE299_PARENT_ZONE_ID,
  );
  invariant(
    zone299Edges.length === ZONE299_ROUTE_BINDING_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    'Zone 299 活跃路由不是 12 条',
    { actual: zone299Edges.length },
  );
  const edgeById = new Map(
    directedEdges.map((edge) => [edge.id, edge]),
  );
  const anchorById = new Map(
    anchors.map((anchor) => [anchor.portalId, anchor]),
  );
  const archiveDirectBindings = portalAssetsArchive?.models
    ?.find((model) => model.id === 'portal_1')
    ?.directGateBindings;
  invariant(
    Array.isArray(archiveDirectBindings)
      && archiveDirectBindings.length === RF_W064_DIRECT_GATE_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
    'portal_1 资产包 directGateBindings 不是 4 条',
  );
  const archiveDirectByCode = new Map(
    archiveDirectBindings.map((binding) => [binding.gateCode, binding]),
  );
  for (const gatePin of RF_W064_DIRECT_GATE_PINS) {
    const binding = archiveDirectByCode.get(gatePin.gateCode);
    invariant(
      binding
        && binding.zoneId === gatePin.zoneId
        && binding.destinationZoneId === gatePin.destinationZoneId
        && binding.routeZpid === gatePin.routeZpid
        && binding.tobKey === gatePin.tobKey
        && binding.sourceZoneId === gatePin.sourceZoneId
        && binding.recordIndex === gatePin.recordIndex
        && binding.rawRecordSha256 === gatePin.rawRecordSha256
        && binding.runtimeStatus === 'blocked',
      ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
      `portal_1 资产包 direct binding ${gatePin.gateCode} 与 RF-W064 不一致`,
      { gateCode: gatePin.gateCode },
    );
  }

  const sceneType6 = zone299SceneArchive?.travel?.type6PortalBindings;
  invariant(
    Array.isArray(sceneType6) && sceneType6.length === 4,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
    'Zone 299 type6 Portal 绑定记录不是 4 条',
  );
  const scenePortal1Type6 = sceneType6.filter(
    (record) => record.modelFile === 'portal_1.NIF'
      || record.portalAssetModel?.id === 'portal_1',
  );
  invariant(
    scenePortal1Type6.length === 2,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
    'Zone 299 场景内含 portal_1 type6 绑定不是 2 条',
    { actual: scenePortal1Type6.length },
  );

  const routes = ZONE299_ROUTE_BINDING_PINS.map((pin) => {
    const edge = edgeById.get(pin.directionId);
    const rawRecord = zoningRecords.get(pin.routeZpid);
    const sceneRecord = sceneRecords.get(pin.routeZpid);
    invariant(
      edge && rawRecord && sceneRecord,
      ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
      `Zone 299 路由 ${pin.directionId} 缺少图边或原始记录`,
      { directionId: pin.directionId, zpid: pin.routeZpid },
    );
    const [fromText, toText] = pin.directionId.split('->');
    invariant(
      edge.id === pin.directionId
        && String(edge.from) === fromText
        && String(edge.to) === toText
        && Number(edge.fromZoneId) === Number(fromText)
        && Number(edge.toZoneId) === Number(toText)
        && edge.zpid === pin.routeZpid
        && rawRecord.ZoneID === Number(fromText)
        && rawRecord.ToZoneID === Number(toText)
        && rawRecord.ZPID === pin.routeZpid
        && rawRecord.sourcePhysicalIndex === pin.sourcePhysicalIndex
        && rawRecord.sourceOffset === pin.sourceOffset
        && rawRecord.sourceRecordSha256 === pin.sourceRecordSha256
        && edge.evidence?.sourcePhysicalIndex === pin.sourcePhysicalIndex
        && edge.evidence?.sourceOffset === pin.sourceOffset
        && edge.evidence?.sourceRecordSha256 === pin.sourceRecordSha256,
      ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
      `Zone 299 路由 ${pin.directionId} 的 ZPID/原始行证据发生漂移`,
      { directionId: pin.directionId, expectedZpid: pin.routeZpid },
    );
    invariant(
      isDeepStrictEqual(edge.triggerBox, recordTriggerBox(rawRecord))
        && isDeepStrictEqual(edge.delta, recordDelta(rawRecord))
        && isDeepStrictEqual(edge.ticket, recordSourceTicket(rawRecord)),
      ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
      `Zone 299 路由 ${pin.directionId} 的触发盒、delta 或票券发生漂移`,
      { directionId: pin.directionId },
    );
    const expectedTriggerParentLocal = triggerParentLocalFromRecord(
      rawRecord,
      ZONE299_BOUNDS,
    );
    const expectedScope = fromText === String(ZONE299_PARENT_ZONE_ID)
      ? 'external-outbound'
      : 'external-inbound';
    invariant(
      sceneRecord.scope === expectedScope
        && sceneRecord.triggerInsideSourceBounds === true
        && samePoint(
          { x: sceneRecord.trigger?.minX, y: sceneRecord.trigger?.minY },
          { x: rawRecord.x_min, y: rawRecord.y_min },
        )
        && sceneRecord.trigger?.maxX === rawRecord.x_max
        && sceneRecord.trigger?.maxY === rawRecord.y_max
        && sceneRecord.trigger?.minZ === rawRecord.z_min
        && sceneRecord.trigger?.maxZ === rawRecord.z_max
        && isDeepStrictEqual(
          sceneRecord.triggerParentLocal,
          expectedTriggerParentLocal,
        ),
      ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
      `Zone 299 路由 ${pin.directionId} 的场景触发范围不一致`,
      { directionId: pin.directionId, expectedTriggerParentLocal },
    );

    let binding;
    if (pin.evidenceClass === 'direct') {
      const gatePin = DIRECT_GATE_PIN_BY_CODE.get(pin.gateCode);
      invariant(
        gatePin
          && gatePin.zoneId === Number(fromText)
          && gatePin.destinationZoneId === Number(toText)
          && gatePin.routeZpid === pin.routeZpid,
        ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
        `direct 路由 ${pin.directionId} 与 RF-W064 绑定不一致`,
        { directionId: pin.directionId, gateCode: pin.gateCode },
      );
      if (gatePin.sourceZoneId === 203) {
        const sceneBinding = scenePortal1Type6.find(
          (record) => record.sourceZoneId === gatePin.sourceZoneId
            && record.recordIndex === gatePin.recordIndex,
        );
        invariant(
          sceneBinding
            && sceneBinding.containedExternalZoningPoints?.some(
              (entry) => entry.zpid === gatePin.routeZpid,
            ),
          ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
          `Zone 299 scene type6 direct 绑定 ${pin.gateCode} 与子区 203 记录不一致`,
          { directionId: pin.directionId, gateCode: pin.gateCode },
        );
      }
      const assetBinding = archiveDirectByCode.get(pin.gateCode);
      binding = {
        gateCode: pin.gateCode,
        evidenceClass: 'direct',
        authority: 'direct-static-tob-binding',
        selectedModelId: 'portal_1',
        candidateModelId: null,
        tobBinding: {
          tobKey: gatePin.tobKey,
          sourceZoneId: gatePin.sourceZoneId,
          recordIndex: gatePin.recordIndex,
          rawRecordSha256: gatePin.rawRecordSha256,
        },
        assetBindingStatus: assetBinding.runtimeStatus,
        runtimeStatus: 'open',
        webApplyAllowed: false,
      };
    } else if (pin.evidenceClass === 'heuristic') {
      const anchorPin = ANCHOR_PIN_BY_ID.get(pin.anchorPortalId);
      invariant(
        pin.evidenceClass === 'heuristic'
          && (
            pin.anchorPortalId === 22001
            || Boolean(anchorPin)
          ),
        ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
        `heuristic 路由 ${pin.directionId} 缺少有效 Portal 锚点`,
        { directionId: pin.directionId, anchorPortalId: pin.anchorPortalId },
      );
      if (pin.anchorPortalId === 20101) {
        invariant(
          samePoint(
            {
              x: pin.anchorServerGlobal.x,
              y: pin.anchorServerGlobal.y,
            },
            {
              x: anchorPin.serverGlobal.x,
              y: anchorPin.serverGlobal.y,
            },
          )
            && pin.anchorServerGlobal.z === anchorPin.serverGlobal.z,
          ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
          'G16 heuristic anchor 20101 与 Portal 投影不一致',
        );
      }
      binding = {
        gateCode: pin.gateCode,
        evidenceClass: 'heuristic',
        authority: 'heuristic-candidate-only',
        selectedModelId: null,
        candidateModelId: 'es_portal',
        heuristicAnchor: {
          anchorPortalId: pin.anchorPortalId,
          anchorServerGlobal: clone(pin.anchorServerGlobal),
          anchorRawRecordSha256: pin.anchorRawRecordSha256,
        },
        runtimeStatus: 'open',
        webApplyAllowed: false,
      };
    } else {
      invariant(
        pin.evidenceClass === 'no-evidence',
        ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
        `未知路由绑定类别 ${pin.evidenceClass}`,
      );
      binding = {
        gateCode: pin.gateCode,
        evidenceClass: 'no-evidence',
        authority: 'none-model-unbound',
        selectedModelId: null,
        candidateModelId: null,
        runtimeStatus: 'open',
        webApplyAllowed: false,
      };
    }
    return {
      id: pin.directionId,
      from: fromText,
      to: toText,
      fromZoneId: rawRecord.ZoneID,
      toZoneId: rawRecord.ToZoneID,
      kind: pin.routeKind,
      zpid: pin.routeZpid,
      gameId: rawRecord.GameID,
      priority: rawRecord.Priority,
      triggerBox: recordTriggerBox(rawRecord),
      triggerParentLocal: expectedTriggerParentLocal,
      delta: recordDelta(rawRecord),
      ticket: recordTicket(rawRecord),
      raw: {
        sourcePhysicalIndex: rawRecord.sourcePhysicalIndex,
        sourceOffset: rawRecord.sourceOffset,
        sourceRecordSha256: rawRecord.sourceRecordSha256,
      },
      binding,
      staticZoningPointAvailable: true,
      runtimeClosed: false,
    };
  });

  invariant(
    new Set(routes.map((route) => route.id)).size === routes.length
      && routes.every((route) => route.ticket.required === false),
    ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
    'Zone 299 路由存在重复方向或非预期票券要求',
  );
  const routeIds = new Set(routes.map((route) => route.id));
  for (const route of routes.filter(
    (entry) => entry.from === String(ZONE299_PARENT_ZONE_ID),
  )) {
    const reverseId = `${route.to}->${route.from}`;
    const pair = undirectedEdges.find(
      (edge) => edge.directedEdgeIds?.includes(route.id)
        && edge.directedEdgeIds?.includes(reverseId),
    );
    invariant(
      routeIds.has(reverseId)
        && pair?.reciprocal === true
        && pair.directions?.length === 2,
      ZONE299_TRAVEL_ERROR_CODES.ROUTE_DRIFT,
      `Zone 299 路由 ${route.id} 与 ${reverseId} 不再是 reciprocal pair`,
      { routeId: route.id, reverseId },
    );
  }

  const legacyZpidRows = ZONE299_LEGACY_ZPID_PINS.map((pin) => {
    const rawRecord = zoningRecords.get(pin.zpid);
    const sceneRecord = sceneRecords.get(pin.zpid);
    invariant(
      rawRecord && sceneRecord,
      ZONE299_TRAVEL_ERROR_CODES.LEGACY_ZPID_DRIFT,
      `legacy ZPID ${pin.zpid} 缺少归档或场景记录`,
      { zpid: pin.zpid },
    );
    invariant(
      rawRecord.ZoneID === pin.fromZoneId
        && rawRecord.ToZoneID === pin.toZoneId
        && rawRecord.sourcePhysicalIndex === pin.sourcePhysicalIndex
        && rawRecord.sourceOffset === pin.sourceOffset
        && rawRecord.sourceRecordSha256 === pin.sourceRecordSha256
        && isDeepStrictEqual(recordTriggerBox(rawRecord), pin.triggerBox)
        && isDeepStrictEqual(recordDelta(rawRecord), pin.delta)
        && sceneRecord.scope === 'internal-child'
        && sceneRecord.triggerInsideSourceBounds === false
        && sceneRecord.triggerInsideTargetBounds === true,
      ZONE299_TRAVEL_ERROR_CODES.LEGACY_ZPID_DRIFT,
      `legacy ZPID ${pin.zpid} 不再满足 internal-child / source-outside 边界证据`,
      { zpid: pin.zpid },
    );
    return {
      zpid: pin.zpid,
      fromZoneId: pin.fromZoneId,
      toZoneId: pin.toZoneId,
      scope: 'internal-child',
      classification: 'legacy-scene-shard-boundary-not-active-travel-edge',
      includedInActiveGraph: false,
      activeTravelNode: false,
      runtimeTriggerLinked: false,
      webApplyAllowed: false,
      triggerBox: recordTriggerBox(rawRecord),
      triggerParentLocal: triggerParentLocalFromRecord(
        rawRecord,
        ZONE299_BOUNDS,
      ),
      delta: recordDelta(rawRecord),
      raw: {
        sourcePhysicalIndex: rawRecord.sourcePhysicalIndex,
        sourceOffset: rawRecord.sourceOffset,
        sourceRecordSha256: rawRecord.sourceRecordSha256,
      },
      triggerInsideSourceBounds: sceneRecord.triggerInsideSourceBounds,
      triggerInsideTargetBounds: sceneRecord.triggerInsideTargetBounds,
    };
  });

  const bindingCounts = {
    direct: routes.filter((route) => route.binding.evidenceClass === 'direct').length,
    heuristic: routes.filter((route) => route.binding.evidenceClass === 'heuristic').length,
    noEvidence: routes.filter(
      (route) => route.binding.evidenceClass === 'no-evidence',
    ).length,
  };
  invariant(
    bindingCounts.direct === 4
      && bindingCounts.heuristic === 2
      && bindingCounts.noEvidence === 6,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL_BINDING_DRIFT,
    'Zone 299 12 条路由的 direct/heuristic/no-evidence 分层不是 4/2/6',
    bindingCounts,
  );

  return {
    activeTravelGraph: {
      activeZoneCount: activeZoneIds.length,
      activeZoneIds,
      directedEdgeCount: directedEdges.length,
      undirectedPairCount: undirectedEdges.length,
      reciprocalPairCount: undirectedEdges.length,
      isolatedZoneIds: ['410'],
      excludedShardZoneIds: [...ZONE299_SHARD_ZONE_IDS],
      routes,
    },
    legacyZpidRows,
    routeBindingCensus: {
      total: routes.length,
      inbound: routes.filter((route) => route.to === String(ZONE299_PARENT_ZONE_ID)).length,
      outbound: routes.filter((route) => route.from === String(ZONE299_PARENT_ZONE_ID)).length,
      ...bindingCounts,
      zone299SceneType6Portal1Count: scenePortal1Type6.length,
      directEndpointsTouchingZone299: RF_W064_DIRECT_GATE_PINS.length,
    },
    directPortalBindings: {
      gates: RF_W064_DIRECT_GATE_PINS.map((pin) => ({
        gateCode: pin.gateCode,
        zoneId: pin.zoneId,
        destinationZoneId: pin.destinationZoneId,
        routeZpid: pin.routeZpid,
        tobKey: pin.tobKey,
        sourceZoneId: pin.sourceZoneId,
        recordIndex: pin.recordIndex,
        rawRecordSha256: pin.rawRecordSha256,
        modelId: 'portal_1',
        sceneType6Present: pin.sourceZoneId === 203,
        assetBindingStatus:
          archiveDirectByCode.get(pin.gateCode).runtimeStatus,
        runtimeStatus: 'open',
        webApplyAllowed: false,
      })),
      zone299SceneType6Portal1Count: scenePortal1Type6.length,
      runtimeClosed: false,
      webApplyAllowed: false,
    },
  };
}

function buildDoors(zone299SceneArchive) {
  const objectSpawns = zone299SceneArchive?.spawns?.objectSpawns?.records;
  invariant(
    Array.isArray(objectSpawns),
    ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
    'Zone 299 场景缺少 objectSpawns.records',
  );
  const doors = objectSpawns.filter(
    (record) => Number(record?.object?.category) === 11,
  );
  invariant(
    doors.length === ZONE299_DOOR_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
    'Zone 299 category=11 door ObjectSpawn 数量不是 3',
    { count: doors.length },
  );
  const doorById = new Map(
    doors.map((record) => [Number(record.ObjectSpawnId), record]),
  );
  invariant(
    doorById.size === ZONE299_DOOR_PINS.length,
    ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
    'Zone 299 door ObjectSpawnId 存在重复或缺失',
  );
  return ZONE299_DOOR_PINS.map((pin) => {
    const record = doorById.get(pin.objectSpawnId);
    const shard = SHARD_BY_ZONE_ID.get(pin.childZoneId);
    invariant(
      record && shard,
      ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
      `door ${pin.objectSpawnId} 缺少场景记录或子区`,
      { objectSpawnId: pin.objectSpawnId },
    );
    const spawnGroup = record.spawnGroup;
    const object = record.object;
    invariant(
      record.SpawnGroupId === pin.spawnGroupId
        && record.ObjectId === pin.objectId
        && record.sourcePhysicalIndex === pin.sourcePhysicalIndex
        && record.objectLookupStatus === 'matched'
        && record.spawnGroupLookupStatus === 'matched'
        && record.groupTypeAnomaly === true
        && spawnGroup?.zoneId === ZONE299_PARENT_ZONE_ID
        && spawnGroup?.id === pin.spawnGroupId
        && spawnGroup?.x === pin.serverGlobal.x
        && spawnGroup?.y === pin.serverGlobal.y
        && spawnGroup?.z === pin.serverGlobal.z
        && spawnGroup?.eventId === pin.spawnGroup.eventId
        && spawnGroup?.radius === pin.spawnGroup.radius
        && spawnGroup?.respawnSeconds === pin.spawnGroup.respawnSeconds
        && spawnGroup?.type === pin.spawnGroup.type
        && spawnGroup?.typeLabel === pin.spawnGroup.typeLabel
        && spawnGroup?.patrolPathId === pin.spawnGroup.patrolPathId
        && spawnGroup?.heading === pin.spawnGroup.heading
        && spawnGroup?.linkMobFlag === pin.spawnGroup.linkMobFlag
        && spawnGroup?.linkMobRadius === pin.spawnGroup.linkMobRadius
        && spawnGroup?.territoryRadius === pin.spawnGroup.territoryRadius
        && object?.name === pin.object.nameId
        && object?.nameText === pin.object.name
        && object?.model === pin.object.model
        && object?.category === pin.object.category
        && object?.categoryLabel === pin.object.categoryLabel
        && object?.height === pin.object.height
        && object?.hp === pin.object.hp
        && object?.level === pin.object.level,
      ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
      `door ${pin.objectSpawnId} 元数据与 E201/场景归档不一致`,
      { objectSpawnId: pin.objectSpawnId },
    );
    const containing = containingShardIds(spawnGroup.x, spawnGroup.y);
    invariant(
      isDeepStrictEqual(containing, [pin.childZoneId]),
      ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
      `door ${pin.objectSpawnId} 未唯一落在子区 ${pin.childZoneId}`,
      { objectSpawnId: pin.objectSpawnId, containing },
    );
    const childLocal = {
      x: spawnGroup.x - shard.bounds.minX,
      y: spawnGroup.y - shard.bounds.minY,
    };
    invariant(
      samePoint(childLocal, pin.childLocal),
      ZONE299_TRAVEL_ERROR_CODES.DOOR_DRIFT,
      `door ${pin.objectSpawnId} 子区局部坐标不一致`,
      { objectSpawnId: pin.objectSpawnId, childLocal },
    );
    return {
      objectSpawnId: pin.objectSpawnId,
      spawnGroupId: pin.spawnGroupId,
      objectId: pin.objectId,
      sourcePhysicalIndex: pin.sourcePhysicalIndex,
      childZoneId: pin.childZoneId,
      classification: 'door-object-spawn',
      serverGlobal: clone(pin.serverGlobal),
      childLocal,
      parentLocal: {
        x: spawnGroup.x - ZONE299_BOUNDS.minX,
        y: spawnGroup.y - ZONE299_BOUNDS.minY,
      },
      object: {
        lookcode: object.lookcode,
        attribute: object.attribute,
        count: object.count,
        needArtId: object.need_artid,
        regenRate: object.RegenRate,
        ...clone(pin.object),
      },
      spawnGroup: {
        id: spawnGroup.id,
        zoneId: spawnGroup.zoneId,
        typeCode: spawnGroup.type,
        ...clone(pin.spawnGroup),
      },
      sourceGroupType: 'SPAWN_NPC',
      groupTypeAnomaly: true,
      activeTravelNode: false,
      runtimeTriggerLinked: false,
      eventRuntimeStatus: 'open',
      doorRuntimeConversion: 'open',
      webApplyAllowed: false,
    };
  });
}

function buildPortal1Authority(portalAssetsArchive, zone299SceneArchive) {
  invariant(
    isDeepStrictEqual(
      portalAssetsArchive?.summary,
      ZONE299_PORTAL_ASSET_SUMMARY_PIN,
    ),
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
    'Portal 资产包汇总证据与冻结计数不一致',
  );
  invariant(
    isDeepStrictEqual(
      zone299SceneArchive?.travel?.portalAssets?.summary,
      ZONE299_PORTAL_ASSET_SUMMARY_PIN,
    ),
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
    'Zone 299 场景内 Portal 资产包汇总与顶层归档不一致',
  );
  const portal1 = portalAssetsArchive?.models
    ?.find((model) => model.id === 'portal_1');
  const texture = portalAssetsArchive?.textures
    ?.find((entry) => entry.fileName === 'portal_1_00.png');
  invariant(
    portal1 && texture,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
    'Portal 资产包缺少 portal_1 模型或贴图',
  );
  const artifactPins = RF_W064_PORTAL1_ARTIFACT_PINS;
  const sourcePins = RF_W064_PORTAL1_SOURCE_PINS;
  invariant(
    portal1.bytes === artifactPins.model.bytes
      && portal1.sha256 === artifactPins.model.sha256
      && portal1.nifBytes === sourcePins.nif.bytes
      && portal1.nifSha256 === sourcePins.nif.sha256
      && texture.bytes === artifactPins.texture.bytes
      && texture.sha256 === artifactPins.texture.sha256
      && texture.width === artifactPins.texture.width
      && texture.height === artifactPins.texture.height
      && portal1.metadataOnly === true
      && portal1.runtimeStatus === 'blocked-metadata-only'
      && portal1.animationStatus === 'metadata-only-runtime-blocked'
      && portal1.runtimeBlockReason === RF_W064_PORTAL1_RUNTIME_BLOCK_REASON
      && isDeepStrictEqual(portal1.textureFiles, ['portal_1_00.png'])
      && portal1.summary?.primitiveCount === 0
      && portal1.summary?.vertexCount === 0
      && portal1.summary?.triangleCount === 0
      && portal1.summary?.sourceShapeCount === 2
      && portal1.summary?.skippedShapeCount === 2
      && portal1.staticRenderable?.primitiveCount === 0
      && portal1.staticRenderable?.triangleCount === 0
      && portal1.staticRenderable?.vertexCount === 0,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
    'portal_1 静态模型/贴图/metadata-only 证据与 RF-W064 冻结值不一致',
  );
  invariant(
    portal1.controller?.recordCount === 8060
      && portal1.controller?.blockIndex === 17
      && portal1.controller?.payloadBytes === 322_554
      && portal1.controller?.payloadSha256
        === 'f7ac57fc88a35f55de89855c448d48c69b0a229747800be570b896da8f52df4d'
      && portal1.controller?.runtimeStatus === 'open'
      && portal1.particleSystem?.slotCount === 8060
      && portal1.particleSystem?.activeParticleCount === 1279
      && portal1.particleSystem?.runtimeStatus === 'open'
      && portal1.growFade?.blockIndex === 18
      && portal1.growFade?.payloadBytes === 16
      && portal1.growFade?.payloadSha256
        === 'baf065e33702fd71e5c0f7a7d63dc5c35bb8474b88c6ff243a2de6640d032561'
      && portal1.growFade?.targetRef === 17
      && portal1.growFade?.grow === 0.3333333432674408
      && portal1.growFade?.fade === 0.3333333432674408
      && portal1.growFade?.runtimeStatus === 'open',
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
    'portal_1 8060 槽 / 1279 active 粒子与 GrowFade 证据不一致',
  );
  invariant(
    RF_W064_EXPECTED_GATE_MODEL_COUNTS.total === 36
      && RF_W064_EXPECTED_GATE_MODEL_COUNTS.portal_1 === 4
      && RF_W064_EXPECTED_GATE_MODEL_COUNTS.es_portal === 6
      && RF_W064_EXPECTED_GATE_MODEL_COUNTS.ge_portal === 26
      && RF_W064_EXPECTED_GATE_MODEL_COUNTS.visible === 0
      && RF_W064_EXPECTED_GATE_MODEL_COUNTS.visibleInWorld === 0
      && RF_W064_EXPECTED_GATE_MODEL_COUNTS.renderData === 0,
    ZONE299_TRAVEL_ERROR_CODES.PORTAL1_ASSET_DRIFT,
    'RF-W064 全局 36 门模型计数冻结值不一致',
  );
  return {
    modelId: 'portal_1',
    metadataOnly: true,
    runtimeStatus: portal1.runtimeStatus,
    runtimeBlockReason: portal1.runtimeBlockReason,
    webApplyAllowed: false,
    runtimeClosed: false,
    artifact: {
      model: {
        relativePath: artifactPins.model.relativePath,
        route: artifactPins.model.route,
        bytes: artifactPins.model.bytes,
        sha256: artifactPins.model.sha256,
      },
      texture: {
        relativePath: artifactPins.texture.relativePath,
        route: artifactPins.texture.route,
        bytes: artifactPins.texture.bytes,
        sha256: artifactPins.texture.sha256,
        width: artifactPins.texture.width,
        height: artifactPins.texture.height,
      },
      nif: {
        relativePath: sourcePins.nif.relativePath,
        bytes: sourcePins.nif.bytes,
        sha256: sourcePins.nif.sha256,
      },
    },
    staticMesh: {
      sourceShapeCount: portal1.summary.sourceShapeCount,
      skippedShapeCount: portal1.summary.skippedShapeCount,
      renderablePrimitiveCount: 0,
      vertexCount: 0,
      triangleCount: 0,
      textureFiles: clone(portal1.textureFiles),
    },
    particles: {
      slotCount: portal1.particleSystem.slotCount,
      activeParticleCount: portal1.particleSystem.activeParticleCount,
      particleRadius: portal1.particleSystem.particleRadius,
      controllerBlockIndex: 17,
      growFadeBlockIndex: 18,
      grow: portal1.growFade.grow,
      fade: portal1.growFade.fade,
      runtimeStatus: 'open',
    },
    runtimeBoundaries: clone(RF_W064_RUNTIME_BOUNDARIES),
  };
}

export function buildZone299TravelAuthority(inputs) {
  invariant(
    inputs && typeof inputs === 'object',
    ZONE299_TRAVEL_ERROR_CODES.INPUT_MISSING,
    'buildZone299TravelAuthority 需要显式传入四份源归档',
  );
  const inputKeys = [
    'zoningPointArchive',
    'clientMapArchive',
    'portalAssetsArchive',
    'zone299SceneArchive',
  ];
  const missing = inputKeys.filter((key) => !inputs[key]);
  invariant(
    missing.length === 0,
    ZONE299_TRAVEL_ERROR_CODES.INPUT_MISSING,
    `Zone 299 传送权威输入缺失: ${missing.join(', ')}`,
    { missing },
  );
  const {
    zoningPointArchive,
    clientMapArchive,
    portalAssetsArchive,
    zone299SceneArchive,
  } = inputs;

  const { shards, sharedEdges } = buildShards(
    clientMapArchive,
    zone299SceneArchive,
  );
  const anchors = buildPortalAnchors(zone299SceneArchive);
  const {
    activeTravelGraph,
    legacyZpidRows,
    routeBindingCensus,
    directPortalBindings,
  } = buildActiveRoutes(
    zoningPointArchive,
    zone299SceneArchive,
    portalAssetsArchive,
    anchors,
  );
  const doors = buildDoors(zone299SceneArchive);
  const portal1 = buildPortal1Authority(
    portalAssetsArchive,
    zone299SceneArchive,
  );
  const staticBaseMapArea = shards.reduce(
    (total, shard) => total + (shard.bounds.width * shard.bounds.height),
    0,
  );
  const parentArea = ZONE299_BOUNDS.width * ZONE299_BOUNDS.height;

  return deepFreeze({
    schema: ZONE299_TRAVEL_AUTHORITY_SCHEMA,
    schemaVersion: 1,
    generatedAt: ZONE299_TRAVEL_GENERATED_AT,
    status: ZONE299_TRAVEL_AUTHORITY_STATUS,
    evidenceId: ZONE299_TRAVEL_EVIDENCE_ID,
    routeKey: 'RR-06+RR-07',
    staticOnly: true,
    runtimeClaim: false,
    originalParityClaimed: false,
    evidenceBoundary: {
      evidenceId: ZONE299_TRAVEL_EVIDENCE_ID,
      evidenceGrade: 'C',
      parentEvidenceIds: ['E198R', 'E199', 'E165', 'RF-W039', 'RF-W064'],
      staticOnly: true,
      runtimeClaim: false,
      originalParityClaimed: false,
      sourceArchivesReadOnly: true,
      sourcePins: clone(ZONE299_TRAVEL_SOURCE_PINS),
    },
    parent: {
      zoneId: ZONE299_PARENT_ZONE_ID,
      id: String(ZONE299_PARENT_ZONE_ID),
      name: '辽野之国',
      bounds: clone(ZONE299_BOUNDS),
      area: parentArea,
      childZoneIds: [...ZONE299_SHARD_ZONE_IDS],
      childZonesAreActiveTravelNodes: false,
      staticBaseMapCoverage: {
        coveredArea: staticBaseMapArea,
        uncoveredArea: parentArea - staticBaseMapArea,
        coverageRatio: staticBaseMapArea / parentArea,
        note: '仅表示 200..204 静态源图覆盖，不是客户端动态加载/渲染 mask。',
      },
      clientMapFieldPolicy: {
        authoritative: ['bounds', 'localRect'],
        ignored: {
          worldRect:
            'presentation metadata 中 worldRect 复用了 localRect；不得当作父区世界坐标。',
        },
      },
    },
    shards,
    sharedEdges,
    activeTravelGraph,
    portalAnchors: anchors,
    legacyZpidRows,
    doors,
    directPortalBindings,
    routeBindingCensus,
    globalGateCensus: {
      ...clone(ZONE299_GLOBAL_GATE_CENSUS),
      source: 'E201 36-gate runtime-open census',
      legacyAdmissionResolverMismatchCount: 4,
      legacyAdmissionResolverNote:
        'RF-W039 冻结 resolver 的 portal_1 回退诊断为 4；当前 worlds.js direct gate 已绑定隐藏的 portal_1，运行态仍统一 open。',
    },
    portal1,
    runtimeReadiness: {
      ...clone(ZONE299_TRAVEL_RUNTIME_BOUNDARIES),
      runtimeOpenResiduals: [
        {
          code: 'PORTAL-ANCHOR-VISIBILITY',
          scope: '8 Portal anchors',
          status: 'open',
        },
        {
          code: 'PORTAL-1-PARTICLE-PLAYBACK',
          scope: 'G09/G15/G19/G24',
          status: 'open',
        },
        {
          code: 'ROUTE-COLLISION-EVENT',
          scope: '12 Zone 299 routes',
          status: 'open',
        },
        {
          code: 'ROUTE-LANDING-RECONNECT',
          scope: '12 Zone 299 routes',
          status: 'open',
        },
        {
          code: 'DOOR-RUNTIME-CONVERSION',
          scope: '3 door ObjectSpawns on shard 204',
          status: 'open',
        },
        {
          code: 'CROSS-SCENE-DYNAMIC-SELECTOR',
          scope: '200..204 to parent 299',
          status: 'open',
        },
      ],
    },
  });
}

export function getZone299TravelAuthority() {
  if (!cachedAuthority) {
    cachedAuthority = buildZone299TravelAuthority(
      loadZone299TravelAuthorityInputs(),
    );
  }
  return clone(cachedAuthority);
}
