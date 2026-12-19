import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHARACTER_MESH_PACKAGE_FORMAT,
  CHARACTER_MESH_PACKAGE_SCHEMA,
  decodeCharacterModelPackage,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import { parsePngHeader } from './client-map-format.js';
import {
  MODERN_ZONE_COMPOSITIONS,
  parseTobBuffer,
  resolveTobTransformScale,
} from './environment-layout.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  buildEnvironmentMeshPackage,
  classifyEnvironmentShapeVisibility,
  describeEnvironmentShapeCollision,
} from './environment-mesh.js';
import {
  collectSceneLods,
  parseNif,
  textureIdFromSourceFile,
} from './nif-format.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

export const RF_W065_SCHEMA = 'gayax.rf-w065.active-interior-scatter.v1';
export const RF_W065_LAYOUT_SCHEMA =
  'gayax.rf-w065.active-interior-scatter-layout.v1';
export const RF_W065_MANIFEST_SCHEMA =
  'gayax.rf-w065.active-interior-scatter-manifest.v1';
export const RF_W065_QA_SCHEMA =
  'gayax.rf-w065.active-interior-scatter-qa.v1';
export const RF_W065_WORK_ITEM = 'RF-W065';
export const RF_W065_EVIDENCE_ID = 'E181';
export const RF_W065_ISSUE = 184;
export const RF_W065_OUTPUT_LOGICAL_ROOT =
  'gayax-web/imports/gayax-active-interior-scatter';
export const RF_W065_IMPORT_ROOT_LOGICAL = 'imports/gayax-active-interior-scatter';
export const RF_W065_EXISTING_ASSET_LOGICAL_ROOT =
  'imports/gayax-environment-assets';
export const RF_W065_CLIENT_UNITS_PER_WORLD_UNIT = 20;

export const RF_W065_ACTIVE_INTERIOR_ZONES = Object.freeze([
  Object.freeze({
    sourceZoneId: 120,
    hostZoneId: 199,
    originalRuntimeResolverId: 100,
    currentWebResolverId: 120,
    bounds: Object.freeze({
      minX: -3577.4,
      minY: 45916.102,
      maxX: -2537.4,
      maxY: 48166.102,
      width: 1040,
      height: 2250,
    }),
  }),
  Object.freeze({
    sourceZoneId: 121,
    hostZoneId: 199,
    originalRuntimeResolverId: 101,
    currentWebResolverId: 121,
    bounds: Object.freeze({
      minX: -10000,
      minY: 42500,
      maxX: -5000,
      maxY: 47500,
      width: 5000,
      height: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: 221,
    hostZoneId: 299,
    originalRuntimeResolverId: 203,
    currentWebResolverId: 221,
    bounds: Object.freeze({
      minX: 3500,
      minY: 3000,
      maxX: 8500,
      maxY: 8000,
      width: 5000,
      height: 5000,
    }),
  }),
  Object.freeze({
    sourceZoneId: 321,
    hostZoneId: 399,
    originalRuntimeResolverId: 303,
    currentWebResolverId: 321,
    bounds: Object.freeze({
      minX: 35000,
      minY: 19000,
      maxX: 40000,
      maxY: 24000,
      width: 5000,
      height: 5000,
    }),
  }),
]);

export const RF_W065_ACTIVE_INTERIOR_ZONE_IDS = Object.freeze(
  RF_W065_ACTIVE_INTERIOR_ZONES.map((zone) => zone.sourceZoneId),
);

export const RF_W065_ZONE_EXPECTATIONS = Object.freeze({
  120: Object.freeze({
    rawRecordCount: 436,
    rawTypeCounts: Object.freeze({ 2: 23, 3: 368, 4: 17, 10: 27, 100: 1 }),
    targetRecordCount: 17,
    byId: Object.freeze({ 20: 1, 21: 4, 22: 10, 23: 2 }),
    flags: Object.freeze({ 0: 17 }),
  }),
  121: Object.freeze({
    rawRecordCount: 204,
    rawTypeCounts: Object.freeze({ 3: 113, 4: 24, 10: 67 }),
    targetRecordCount: 24,
    byId: Object.freeze({ 17: 14, 18: 10 }),
    flags: Object.freeze({ 0: 1, 32770: 13, 32771: 10 }),
  }),
  221: Object.freeze({
    rawRecordCount: 127,
    rawTypeCounts: Object.freeze({ 3: 57, 4: 13, 10: 57 }),
    targetRecordCount: 13,
    byId: Object.freeze({ 24: 5, 25: 2, 26: 4, 33: 2 }),
    flags: Object.freeze({ 0: 12, 32769: 1 }),
  }),
  321: Object.freeze({
    rawRecordCount: 217,
    rawTypeCounts: Object.freeze({ 3: 142, 4: 10, 10: 63, 100: 2 }),
    targetRecordCount: 10,
    byId: Object.freeze({ 69: 2, 70: 1, 72: 1, 73: 1, 74: 5 }),
    flags: Object.freeze({ 0: 8, 2: 2 }),
  }),
});

export const RF_W065_TARGET_MODELS = Object.freeze([
  Object.freeze({
    id: 17,
    assetId: 'special-ge-head',
    nifName: 'ge_head.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 14,
    bytes: 214937,
    sha256: 'e9b6ce4088275ccc8de21e93afdc60c4f30f38d93797cf4ab971975aec73a90e',
    animationFlag: 'noani',
    sourceShapeCount: 323,
    visibleShapeCount: 6,
    staticCulledShapeCount: 317,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 18,
    assetId: 'special-ge-horn',
    nifName: 'ge_horn.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 10,
    bytes: 5184,
    sha256: 'dd81398f7ee95242e46b9388eb1c14d990e09608ebb362f6e967e0aae6cb22c0',
    animationFlag: 'noani',
    sourceShapeCount: 5,
    visibleShapeCount: 1,
    staticCulledShapeCount: 4,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 20,
    assetId: 'special-ge-bearskin',
    nifName: 'ge_bearskin.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 1,
    bytes: 1548,
    sha256: '90c990cb67a7fd0dea0947a96c6e9addbe8180e4882271882f0af1bfbd5f795f',
    animationFlag: 'noani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 21,
    assetId: 'special-ge-bearskin02',
    nifName: 'ge_bearskin02.NIF',
    webExportPresentBeforeW065: false,
    recordCount: 4,
    bytes: 1552,
    sha256: '6a18756555d023c258e10d86dc3dcfb6fae08cd218a0524b96e2507068006634',
    animationFlag: 'noani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: 18,
    outputTriangleCount: 16,
  }),
  Object.freeze({
    id: 22,
    assetId: 'special-ge-lionskin02',
    nifName: 'ge_lionskin02.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 10,
    bytes: 7211,
    sha256: '740e7e8a1269a0aab436d10b1c2ff8b4c2ee1e207a6a6068d38edfac3a081143',
    animationFlag: 'noani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 23,
    assetId: 'special-ge-wolfskin02',
    nifName: 'ge_wolfskin02.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 2,
    bytes: 8195,
    sha256: '12a7943938f1f4aa80c5079ff2a4f007c8fde18f7f794fdcb282ed2e5459a914',
    animationFlag: 'noani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 24,
    assetId: 'special-ge-arock-1',
    nifName: 'ge_arock_1.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 5,
    bytes: 6876,
    sha256: 'cf1a6029a2a54690c25da814736df0f401cdee17a4a1039d5ae8ad553491e155',
    animationFlag: 'noani',
    sourceShapeCount: 5,
    visibleShapeCount: 1,
    staticCulledShapeCount: 4,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 25,
    assetId: 'special-ge-arock-2',
    nifName: 'ge_arock_2.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 2,
    bytes: 7660,
    sha256: '2558805d5ac76a4ed069e48f8013dbc5221303bb52e38e688b26e1765803aa60',
    animationFlag: 'noani',
    sourceShapeCount: 9,
    visibleShapeCount: 1,
    staticCulledShapeCount: 8,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 26,
    assetId: 'special-ge-arock-3',
    nifName: 'ge_arock_3.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 4,
    bytes: 8968,
    sha256: '37680ab4cd4a331758dd24a0cc743170b7b9ef2d35ca81b23fd43935b4f1d117',
    animationFlag: 'noani',
    sourceShapeCount: 7,
    visibleShapeCount: 1,
    staticCulledShapeCount: 6,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 33,
    assetId: 'special-es-firecol',
    nifName: 'es_firecol.NIF',
    webExportPresentBeforeW065: true,
    recordCount: 2,
    bytes: 20185,
    sha256: 'b2441f06160fc36c867b85ccf565b49d48d91399c8695dcde4b0adea8b3b8e41',
    animationFlag: 'ani',
    sourceShapeCount: 2,
    visibleShapeCount: 2,
    staticCulledShapeCount: 0,
    outputVertexCount: null,
    outputTriangleCount: null,
  }),
  Object.freeze({
    id: 69,
    assetId: 'special-el-dg-obj01',
    nifName: 'el_dg_obj01.NIF',
    webExportPresentBeforeW065: false,
    recordCount: 2,
    bytes: 10091,
    sha256: '903c40b2b93c6793c7ce91f38233d6fd86429c7b30aed7a41066ed649bfd568d',
    animationFlag: 'ani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: 169,
    outputTriangleCount: 272,
  }),
  Object.freeze({
    id: 70,
    assetId: 'special-el-dg-obj02',
    nifName: 'el_dg_obj02.NIF',
    webExportPresentBeforeW065: false,
    recordCount: 1,
    bytes: 13021,
    sha256: 'f92e184bb96328691521e578dfab9036237b5b01145784e2e315e79f419ed02f',
    animationFlag: 'noani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: 184,
    outputTriangleCount: 149,
  }),
  Object.freeze({
    id: 72,
    assetId: 'special-el-dg-obj04',
    nifName: 'el_dg_obj04.NIF',
    webExportPresentBeforeW065: false,
    recordCount: 1,
    bytes: 7492,
    sha256: '9547410d9f1ca348f51487a9583391c0bb2ae59b4059fa0fff8ac767e01f2f07',
    animationFlag: 'ani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: 124,
    outputTriangleCount: 190,
  }),
  Object.freeze({
    id: 73,
    assetId: 'special-el-dg-obj05',
    nifName: 'el_dg_obj05.NIF',
    webExportPresentBeforeW065: false,
    recordCount: 1,
    bytes: 6542,
    sha256: '0eb0dc25fc8252f5311fb52261e7c958b122134b2ce4e49dfae7ab5ad30034ca',
    animationFlag: 'ani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: 107,
    outputTriangleCount: 158,
  }),
  Object.freeze({
    id: 74,
    assetId: 'special-el-dg-obj06',
    nifName: 'el_dg_obj06.NIF',
    webExportPresentBeforeW065: false,
    recordCount: 5,
    bytes: 6559,
    sha256: '5a63fc18ca812b173af7928053f1a4cab76e5b7017ea5caf5fa8248f29df9ac0',
    animationFlag: 'ani',
    sourceShapeCount: 1,
    visibleShapeCount: 1,
    staticCulledShapeCount: 0,
    outputVertexCount: 107,
    outputTriangleCount: 162,
  }),
]);

export const RF_W065_MISSING_MODEL_IDS = Object.freeze([21, 69, 70, 72, 73, 74]);
export const RF_W065_EXISTING_MODEL_IDS = Object.freeze([
  17,
  18,
  20,
  22,
  23,
  24,
  25,
  26,
  33,
]);

export const RF_W065_EXPECTED_AROCK_DARK_TEXTURES = Object.freeze([
  'ge_arock_1_01.png',
  'ge_arock_2_01.png',
  'ge_arock_3_01.png',
]);

export const RF_W065_E181_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E181-R01',
    status: 'open',
    boundary: 'active-interior runtime placement and split resolver result remain unobserved',
  }),
  Object.freeze({
    id: 'E181-R02',
    status: 'open',
    boundary:
      'RF-W065 closes only the isolated static export; runtime product wiring, placement and final rendering of the six models and three arock dark slots remain open',
  }),
  Object.freeze({
    id: 'E181-R03',
    status: 'open',
    boundary: 'applyMode, z-buffer, vertex-color, controller, dropped alpha subfields and double-sided material parity remain open',
  }),
  Object.freeze({
    id: 'E181-R04',
    status: 'open',
    boundary: 'bear alpha-test and es_firecol additive/emissive/z-write runtime output remain open',
  }),
  Object.freeze({
    id: 'E181-R05',
    status: 'open',
    boundary: 'UV/keyframe/particle controller playback and export policy remain open',
  }),
  Object.freeze({
    id: 'E181-R06',
    status: 'open',
    boundary: 'missing fourth-token C stack residue, lnag/case handling and language semantics remain open',
  }),
  Object.freeze({
    id: 'E181-R07',
    status: 'open',
    boundary: 'bit0 per-frame lifecycle timing, collector skip, collision and visibility runtime results remain open',
  }),
]);

export const RF_W065_INPUT_PINS = Object.freeze([
  Object.freeze({
    id: 'specials-table',
    path: 'gayax-web/imports/gayax-tobjects/text/specials/specials.txt',
    bytes: 2706,
    sha256: 'ae55f2f6672777399c9492757edf26112c55b8e0f8e44f644de3193bf2d0f236',
  }),
  Object.freeze({
    id: 'tob-z120',
    path: 'gayax-web/imports/gayax-client/map/tob/z120.tob',
    bytes: 13952,
    sha256: 'a626afd891882addd99059770516b002eac1273d6a2cdfc9bcad886bfbddc534',
  }),
  Object.freeze({
    id: 'tob-z121',
    path: 'gayax-web/imports/gayax-client/map/tob/z121.tob',
    bytes: 6528,
    sha256: '55be8a6f63adf40f89bb87ae392d220f84d16296e4ac9e8a4cfdd6b99c2e1a4d',
  }),
  Object.freeze({
    id: 'tob-z221',
    path: 'gayax-web/imports/gayax-client/map/tob/z221.tob',
    bytes: 4064,
    sha256: 'e4479673ef5c26f557006599a49db92266bc9de6e62bd48f3f12500fe7addcae',
  }),
  Object.freeze({
    id: 'tob-z321',
    path: 'gayax-web/imports/gayax-client/map/tob/z321.tob',
    bytes: 6944,
    sha256: '7a5ee400fe45ee5b626ffe74f7b4707218161701d7e9a03866d90d38af77f27b',
  }),
  Object.freeze({
    id: 'specials-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials.grs',
    bytes: 25584414,
    sha256: '2569d3d698ae8107ab9c2ea38aaf8c60a4a6e3d8caab65130a2de22cbfbf12f2',
  }),
  Object.freeze({
    id: 'specials-png-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_png.grs',
    bytes: 13194613,
    sha256: '9ed989077d770d97ca34dd94182fbd0f05fd1bac7d539e828f69496b9507157e',
  }),
  Object.freeze({
    id: 'specials-dds-grs',
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/specials_dds.grs',
    bytes: 16400597,
    sha256: 'cdf3abff6b319522380a5c0f59d261509473ac0b7be958f65ae0ed1df0ea580b',
  }),
]);

export const RF_W065_EXISTING_ASSET_PINS = Object.freeze([
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-head.json',
    bytes: 84407,
    sha256: '26804a8be9f8f51f5bd7537c2496741b88294290b5f2c7bc3610fb9896536e2d',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-horn.json',
    bytes: 12499,
    sha256: 'fed78c59267d9a2c71b8673d24f74207bfd51c6306d4ddc89704916f5165ab7b',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-bearskin.json',
    bytes: 11686,
    sha256: '32b1c02b99e085d9c33a3266352adc97243428a147117258efda4f8c94a76658',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-lionskin02.json',
    bytes: 19340,
    sha256: 'ba9bae29a9f3ce04886cf915279e5596a80842d2efd7af9efc81e0b1f26001f0',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-wolfskin02.json',
    bytes: 20648,
    sha256: 'eb510239b8a855ae055ff293615ad3ac502ce1fa27f2fb6a736b04c915caefd9',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-1.json',
    bytes: 14335,
    sha256: '52ef497f9b4dfc0009bf60f53e84f1019fecd4ffdc573aa83cce5a780ce598b8',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-2.json',
    bytes: 13070,
    sha256: '34930046ddb3965d17ca4f8d7152d3a988d2a650a2c611ad1d7b3f05308c0ce6',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-ge-arock-3.json',
    bytes: 14940,
    sha256: '5751df42a65f01f2a410345250ce09d9d858de9ff595740c1df4929b2204baaa',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/meshes/special-es-firecol.json',
    bytes: 32696,
    sha256: '617ab5c1fb670ee8560182fc8af2a3ab8ba47783255820984a5ede8a93d8247b',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/es_firecol_00.png',
    bytes: 16958,
    sha256: 'b885d45765bed7085ee2ec5fe601b95340d7a1c1a4ba174a657055dba8cfb4fe',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/es_firecol_01.png',
    bytes: 4705,
    sha256: 'b4b5ba9f00ff53e371f1eb5fa9d8877e3564afb421b21ea0214f8a41ff6cda51',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_arock_1_00.png',
    bytes: 16752,
    sha256: '98134f8ff2832431563b7eb5db5e32315959d41f6acd7e52fbce6f87fdc1fd32',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_arock_2_00.png',
    bytes: 16882,
    sha256: '1f84614b23c16f87859846b159199833b781d1365b6b2e531475224a6b311930',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_arock_3_00.png',
    bytes: 7756,
    sha256: 'c6bd79adb014bc7bb1a6baab485d438f664f8739e7a0cdc64d81a6c3062a989e',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_bearskin_00.png',
    bytes: 5670,
    sha256: '7f4f32a90c6ec325fd6c9b9cac73730a9853a941615d6fe5ed28ec61390cc718',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_head_00.png',
    bytes: 34721,
    sha256: '13b7d53c048d26eeb6b6d0e26752f6c6662c085cfb0cc47506acef817ee2ae64',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_head_01.png',
    bytes: 37366,
    sha256: '49fe44e68e9917f89ed369cd985da71dc8f190b9b9e1295b84c2aaf4bfbf29df',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_head_02.png',
    bytes: 34601,
    sha256: '3201bfe62832823d171ff337fad4765cea41f455a5b0c53720bf02d092de7e92',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_horn_00.png',
    bytes: 34601,
    sha256: '3201bfe62832823d171ff337fad4765cea41f455a5b0c53720bf02d092de7e92',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_lionskin02_00.png',
    bytes: 4021,
    sha256: 'c98dedb9424c6f3feba934f3b189b7a0ad14b567b14374c550b69df5e10f9c7b',
  }),
  Object.freeze({
    path: 'gayax-web/imports/gayax-environment-assets/textures/ge_wolfskin02_00.png',
    bytes: 3392,
    sha256: '8976a3ca5bc2d0ab16ca1ebc7c157d26ce467c6b67e829ef3be16dc0d87ff356',
  }),
]);

const TARGET_MODEL_BY_ID = new Map(
  RF_W065_TARGET_MODELS.map((target) => [target.id, target]),
);

const ZONE_BY_ID = new Map(
  RF_W065_ACTIVE_INTERIOR_ZONES.map((zone) => [zone.sourceZoneId, zone]),
);

const ARCHIVE_SPECS = Object.freeze({
  specials: Object.freeze({
    file: 'specials.grs',
    entryCount: 191,
    rowCount: 100,
    kind: 'geometry',
  }),
  png: Object.freeze({
    file: 'specials_png.grs',
    entryCount: 626,
    rowCount: 101,
    kind: 'png',
  }),
  dds: Object.freeze({
    file: 'specials_dds.grs',
    entryCount: 618,
    rowCount: 100,
    kind: 'dds',
  }),
});

export class RfW065Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'RfW065Error';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) throw new RfW065Error(code, message);
}

export const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');

export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

export const jsonBuffer = (value) => Buffer.from(stableJson(value), 'utf8');

export function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function deepEqualJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function relativePath(rootDirectory, filePath) {
  return path.relative(rootDirectory, filePath).replaceAll('\\', '/');
}

function basenameOf(entryName) {
  return String(entryName).replaceAll('\\', '/').split('/').pop();
}

function slugify(value) {
  return String(value)
    .replace(/\.[^.]+$/u, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}

function sortedNumericRecord(record) {
  return Object.fromEntries(
    Object.entries(record).sort(
      ([left], [right]) => Number(left) - Number(right),
    ),
  );
}

function countBy(rows, selector) {
  const counts = {};
  for (const row of rows) {
    const key = String(selector(row));
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return sortedNumericRecord(counts);
}

function resolveZoneBounds(content) {
  const boundsByZone = new Map();
  for (const zone of content.zones ?? []) {
    const zoneId = Number(zone.id);
    if (zone?.server?.bounds) {
      boundsByZone.set(zoneId, zone.server.bounds);
    }
  }
  for (const expected of RF_W065_ACTIVE_INTERIOR_ZONES) {
    const observed = boundsByZone.get(expected.sourceZoneId);
    requireCondition(
      observed !== undefined && deepEqualJson(observed, expected.bounds),
      'active-interior-zone-bounds-drift',
      `z${expected.sourceZoneId}: ${JSON.stringify(observed)}`,
    );
  }
  return boundsByZone;
}

export function parseSpecialsTable(text) {
  const records = [];
  const byId = new Map();
  const lines = String(text).split(/\r?\n/u);
  let physicalLineCount = 0;
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (!line) continue;
    physicalLineCount += 1;
    if (line.startsWith('#') || line.startsWith('--')) continue;
    const match = /^(\d+)\s+(\S+)(?:\s+(.*))?$/u.exec(line);
    requireCondition(match !== null, 'specials-row-invalid', `${index + 1}:${line}`);
    const id = Number(match[1]);
    const tokens = (match[3] ?? '').trim().split(/\s+/u).filter(Boolean);
    const record = {
      id,
      entryName: match[2],
      fileName: basenameOf(match[2]),
      qualifier: match[3]?.trim() || null,
      thirdToken: tokens[0] ?? null,
      fourthToken: tokens[1] ?? null,
      animationFlag: tokens[0] && /\bani\b/iu.test(tokens[0])
        ? 'ani'
        : 'noani',
      fourthTokenStatus: tokens[1] === undefined
        ? 'missing-fourth-token-residual-stack-undetermined'
        : 'present',
      languageFlag: null,
      languageFlagStatus: 'C-residual-stack-not-determined',
      sourceLine: index + 1,
    };
    requireCondition(!byId.has(id), 'specials-row-duplicate-id', String(id));
    byId.set(id, record);
    records.push(record);
  }
  return {
    records,
    byId,
    physicalFileLines: lines.length,
    physicalDataRows: physicalLineCount,
  };
}

function verifyInputPins(repoRoot) {
  const verified = [];
  for (const pin of RF_W065_INPUT_PINS) {
    const absolutePath = path.resolve(repoRoot, pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new RfW065Error(
        'rf-w065-input-missing',
        `${pin.path}: ${error?.code ?? String(error)}`,
      );
    }
    const digest = sha256(buffer);
    requireCondition(
      buffer.length === pin.bytes && digest === pin.sha256,
      'rf-w065-input-pin-mismatch',
      `${pin.path}: expected ${pin.bytes}/${pin.sha256}, got ${buffer.length}/${digest}`,
    );
    verified.push({
      ...pin,
      buffer,
    });
  }
  return new Map(verified.map((pin) => [pin.id, pin]));
}

function verifyExistingAssetPins(repoRoot) {
  const verified = [];
  for (const pin of RF_W065_EXISTING_ASSET_PINS) {
    const absolutePath = path.resolve(repoRoot, pin.path);
    let buffer;
    try {
      buffer = fs.readFileSync(absolutePath);
    } catch (error) {
      throw new RfW065Error(
        'rf-w065-existing-asset-missing',
        `${pin.path}: ${error?.code ?? String(error)}`,
      );
    }
    const digest = sha256(buffer);
    requireCondition(
      buffer.length === pin.bytes && digest === pin.sha256,
      'rf-w065-existing-asset-pin-mismatch',
      `${pin.path}: expected ${pin.bytes}/${pin.sha256}, got ${buffer.length}/${digest}`,
    );
    verified.push({
      ...pin,
      buffer,
    });
  }
  return new Map(verified.map((pin) => [pin.path, pin]));
}

function indexArchiveEntries(index) {
  const byLowerName = new Map();
  for (const entry of index.entries) {
    const key = basenameOf(entry.name).toLowerCase();
    if (!byLowerName.has(key)) byLowerName.set(key, entry);
  }
  return byLowerName;
}

function loadArchiveSource(repoRoot, clientRoot) {
  const keyStream = createKeyStream();
  const packages = {};
  for (const [key, spec] of Object.entries(ARCHIVE_SPECS)) {
    const absolutePath = path.join(clientRoot, 'Resource', 'TObjects', spec.file);
    const { buffer, index } = readGrsFile(absolutePath);
    requireCondition(
      index.entries.length === spec.entryCount,
      'rf-w065-archive-entry-count-mismatch',
      `${key}: ${index.entries.length}`,
    );
    packages[key] = {
      ...spec,
      key,
      absolutePath,
      logicalPath: relativePath(repoRoot, absolutePath),
      buffer,
      index,
      bytes: buffer.length,
      sha256: sha256(buffer),
      entriesByLowerName: indexArchiveEntries(index),
    };
  }
  const decode = (key, fileName) => {
    const pkg = packages[key];
    requireCondition(Boolean(pkg), 'rf-w065-archive-key-invalid', key);
    const exactName = basenameOf(fileName);
    const entry = pkg.entriesByLowerName.get(exactName.toLowerCase());
    requireCondition(
      entry !== undefined,
      'rf-w065-archive-entry-missing',
      `${key}:${fileName}`,
    );
    const decoded = decodeGrsResource(
      pkg.buffer,
      pkg.index,
      entry,
      keyStream,
    );
    return {
      packageKey: key,
      pkg,
      entry,
      decoded,
      sha256: sha256(decoded),
    };
  };
  return {
    packages,
    decode,
  };
}

export function resolveRfW065Paths({
  repoRoot = projectRoot,
  importsRoot = null,
  clientRoot = null,
  outputRoot = null,
} = {}) {
  const resolvedRepoRoot = path.resolve(repoRoot);
  const resolvedImportsRoot = path.resolve(
    importsRoot ?? path.join(resolvedRepoRoot, 'gayax-web', 'imports'),
  );
  const resolvedClientRoot = path.resolve(
    clientRoot
      ?? path.join(resolvedRepoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端'),
  );
  const resolvedOutputRoot = path.resolve(
    outputRoot
      ?? path.join(
        resolvedRepoRoot,
        'gayax-web',
        'imports',
        'gayax-active-interior-scatter',
      ),
  );
  return {
    repoRoot: resolvedRepoRoot,
    importsRoot: resolvedImportsRoot,
    clientRoot: resolvedClientRoot,
    outputRoot: resolvedOutputRoot,
    outputRootRelative: relativePath(resolvedRepoRoot, resolvedOutputRoot),
  };
}

export function loadRfW065SourceContext(options = {}) {
  const paths = resolveRfW065Paths(options);
  const pinnedInputs = verifyInputPins(paths.repoRoot);
  verifyExistingAssetPins(paths.repoRoot);
  const contentPath = path.join(paths.importsRoot, 'gayax-content.json');
  const contentBuffer = fs.readFileSync(contentPath);
  const content = JSON.parse(contentBuffer.toString('utf8'));
  const zonesById = new Map(
    (content.zones ?? []).map((zone) => [Number(zone.id), zone]),
  );
  const boundsByZone = resolveZoneBounds(content);
  const specialsPin = pinnedInputs.get('specials-table');
  const specialsTable = parseSpecialsTable(specialsPin.buffer.toString('utf8'));
  requireCondition(
    specialsTable.records.length === 100
      && specialsTable.physicalDataRows === 101,
    'rf-w065-specials-table-census-mismatch',
    JSON.stringify({
      records: specialsTable.records.length,
      rows: specialsTable.physicalDataRows,
    }),
  );
  const archive = loadArchiveSource(paths.repoRoot, paths.clientRoot);
  const tobZones = [];
  const parsedByZone = new Map();
  for (const expected of RF_W065_ACTIVE_INTERIOR_ZONES) {
    const zoneId = expected.sourceZoneId;
    const pin = pinnedInputs.get(`tob-z${zoneId}`);
    const records = parseTobBuffer(pin.buffer);
    const rawTypeCounts = countBy(records, (record) => record.type);
    const zoneExpectation = RF_W065_ZONE_EXPECTATIONS[zoneId];
    requireCondition(
      records.length === zoneExpectation.rawRecordCount,
      'rf-w065-tob-record-count-mismatch',
      `${zoneId}: ${records.length}`,
    );
    requireCondition(
      deepEqualJson(rawTypeCounts, zoneExpectation.rawTypeCounts),
      'rf-w065-tob-type-distribution-mismatch',
      `${zoneId}: ${JSON.stringify(rawTypeCounts)}`,
    );
    const normalizedRecords = records.map((record) => ({
      ...record,
      sourceZoneId: zoneId,
      sourceFile: pin.path,
      rawHex: pin.buffer
        .subarray(record.recordIndex * 32, record.recordIndex * 32 + 32)
        .toString('hex'),
    }));
    parsedByZone.set(zoneId, normalizedRecords);
    tobZones.push({
      sourceZoneId: zoneId,
      sourceFile: pin.path,
      bytes: pin.bytes,
      sha256: pin.sha256,
      recordCount: records.length,
      rawTypeCounts,
      targetRecords: normalizedRecords.filter((record) => record.type === 4),
      bounds: { ...boundsByZone.get(zoneId) },
      name: zonesById.get(zoneId)?.name ?? null,
      ...expected,
    });
  }
  const allTargetRows = tobZones.flatMap((zone) =>
    zone.targetRecords.map((record) => ({
      ...record,
      hostZoneId: zone.hostZoneId,
      originalRuntimeResolverId: zone.originalRuntimeResolverId,
      currentWebResolverId: zone.currentWebResolverId,
      sourceBounds: zone.bounds,
      sourceZoneName: zone.name,
    })));
  requireCondition(
    allTargetRows.length === 64,
    'rf-w065-target-row-count-mismatch',
    String(allTargetRows.length),
  );
  for (const row of allTargetRows) {
    requireCondition(
      RF_W065_TARGET_MODELS.some((target) => target.id === row.id),
      'rf-w065-unexpected-target-row-id',
      `z${row.sourceZoneId}:${row.recordIndex}=${row.id}`,
    );
  }
  const observedTargetIds = [
    ...new Set(allTargetRows.map((row) => row.id)),
  ].sort((left, right) => left - right);
  const expectedTargetIds = RF_W065_TARGET_MODELS.map((target) => target.id);
  requireCondition(
    deepEqualJson(observedTargetIds, expectedTargetIds),
    'rf-w065-target-id-set-mismatch',
    JSON.stringify(observedTargetIds),
  );
  for (const target of RF_W065_TARGET_MODELS) {
    const rows = allTargetRows.filter((row) => row.id === target.id);
    requireCondition(
      rows.length === target.recordCount,
      'rf-w065-target-record-count-mismatch',
      `${target.id}: ${rows.length}`,
    );
    const tableRow = specialsTable.byId.get(target.id);
    requireCondition(
      tableRow
        && tableRow.fileName.toLowerCase() === target.nifName.toLowerCase()
        && tableRow.animationFlag === target.animationFlag
        && tableRow.fourthToken === null,
      'rf-w065-target-specials-row-mismatch',
      `${target.id}: ${JSON.stringify(tableRow)}`,
    );
  }
  for (const zone of tobZones) {
    const expected = RF_W065_ZONE_EXPECTATIONS[zone.sourceZoneId];
    const byId = countBy(zone.targetRecords, (record) => record.id);
    const flags = countBy(zone.targetRecords, (record) => record.flags);
    requireCondition(
      zone.targetRecords.length === expected.targetRecordCount
        && deepEqualJson(byId, expected.byId)
        && deepEqualJson(flags, expected.flags),
      'rf-w065-zone-target-census-mismatch',
      `${zone.sourceZoneId}: byId=${JSON.stringify(byId)} flags=${JSON.stringify(flags)}`,
    );
  }
  return {
    paths,
    pinnedInputs,
    content: {
      path: relativePath(paths.repoRoot, contentPath),
      bytes: contentBuffer.length,
      sha256: sha256(contentBuffer),
    },
    contentDocument: content,
    zonesById,
    boundsByZone,
    specialsPin,
    specialsTable,
    archive,
    tobZones,
    allTargetRows,
  };
}

function decodedTobRotation(flags) {
  const normalizedFlags = Number(flags) & 0xffff;
  const flagsLowByte = normalizedFlags & 0xff;
  const flagsHighBitSet = (normalizedFlags & 0x8000) !== 0;
  return {
    flagsLowByte,
    flagsHighBitSet,
    rotationBranchStatus: 'decoded',
    rotationBranch: {
      status: 'decoded',
      flagsLowByte,
      flagsHighBitSet,
      appliedYawSource: 'transformA',
      branchSemantics: 'decoded-low-byte-bit15',
      axis: normalizedFlags === 0
        ? null
        : flagsHighBitSet
          ? 'client-y'
          : 'client-x',
      quarterTurns: flagsLowByte % 4,
    },
  };
}

function recordInBounds(record, bounds) {
  const worldX = record.raw.clientWorldX / RF_W065_CLIENT_UNITS_PER_WORLD_UNIT;
  const worldY = record.raw.clientWorldY / RF_W065_CLIENT_UNITS_PER_WORLD_UNIT;
  return worldX >= bounds.minX
    && worldX <= bounds.maxX
    && worldY >= bounds.minY
    && worldY <= bounds.maxY;
}

function buildLayoutRecord(row) {
  const target = TARGET_MODEL_BY_ID.get(row.id);
  requireCondition(Boolean(target), 'rf-w065-target-missing', String(row.id));
  const tableRow = row.specialsTableRow;
  const inSourceBounds = recordInBounds(row, row.sourceBounds);
  const sourceBoundsOutlier = !inSourceBounds;
  const rotation = decodedTobRotation(row.flags);
  const scale = resolveTobTransformScale(row.raw.transformB);
  const footprintRadiusClient = Math.abs(row.raw.boundExtent);
  return {
    instanceId: `active-interior:z${row.sourceZoneId}:${row.recordIndex}`,
    matrixId: `source:z${row.sourceZoneId}:${row.recordIndex}`,
    kind: 'active-interior-scatter-special',
    classification: 'active-interior',
    ownership: {
      classification: 'active-interior',
      bucket: 'active',
      active17: true,
      hostZoneId: row.hostZoneId,
      parentZoneId: row.hostZoneId,
      runtimeIdentityZoneId: row.sourceZoneId,
      assetZoneId: row.sourceZoneId,
      ownershipDecision: 'active-playable-interior',
      independentPlayable: true,
      originalRuntimeResolverId: row.originalRuntimeResolverId,
      currentWebResolverId: row.currentWebResolverId,
      matchesOriginalRuntime: false,
      divergenceKind: 'active-only-selects-active-candidate',
    },
    sourceZoneId: row.sourceZoneId,
    hostZoneId: row.hostZoneId,
    modernZoneId: null,
    modernScatterMember: false,
    modernLocal: null,
    sourceFile: row.sourceFile,
    recordIndex: row.recordIndex,
    type: row.type,
    typeLabel: row.typeLabel,
    id: row.id,
    flags: row.flags,
    ...rotation,
    flagsStatus: row.flags === 0
      ? 'zero'
      : 'nonzero-rotation-decoded-other-bits-unverified',
    raw: { ...row.raw },
    rawHex: row.rawHex,
    inSourceBounds,
    sourceBoundsOutlier,
    sourceBounds: { ...row.sourceBounds },
    derivedTransform: {
      yawRadians: row.raw.transformA,
      scale,
      footprintRadiusClient,
      sourceBoundExtentClient: row.raw.boundExtent,
      boundExtentStatus: row.raw.boundExtent < 0
        ? 'negative-unresolved-absolute-radius-for-culling'
        : 'positive-radius',
      interpretation: 'tob-transformA-yaw-transformB-absolute-scale-boundExtent-radius-decoded',
    },
    modelReference: {
      status: 'resolved',
      modelId: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      tableKey: 'specials',
      tableSlotStatus: 'loaded-data-row',
      tableIndex: tableRow.id,
      animationFlag: tableRow.animationFlag,
      thirdToken: tableRow.thirdToken,
      fourthTokenStatus: tableRow.fourthTokenStatus,
      languageFlag: tableRow.languageFlag,
      languageFlagStatus: tableRow.languageFlagStatus,
      archiveEntryName: `/${target.nifName}`,
    },
    webAssetIdBeforeW065: target.webExportPresentBeforeW065
      ? target.assetId
      : null,
    webAssetIdAfterW065: target.assetId,
    modelExportStatus: target.webExportPresentBeforeW065
      ? 'existing-modern-export-reused-readonly'
      : 'rf-w065-independent-static-export-created',
    placementStatus: {
      empiricalOffsetApplied: false,
      clipped: false,
      hidden: false,
      landingPointGenerated: false,
      runtimePlacementStatus: 'open',
    },
  };
}

export function buildRfW065Layout(context) {
  const rows = context.allTargetRows.map((row) => ({
    ...row,
    specialsTableRow: context.specialsTable.byId.get(row.id),
  }));
  const records = rows.map(buildLayoutRecord);
  const outlierRecords = records.filter((record) => record.sourceBoundsOutlier);
  requireCondition(
    outlierRecords.length === 1
      && outlierRecords[0].sourceZoneId === 321
      && outlierRecords[0].recordIndex === 0
      && outlierRecords[0].id === 69
      && outlierRecords[0].raw.clientWorldX === -5066319872
      && outlierRecords[0].raw.clientWorldY === 4480509952
      && outlierRecords[0].raw.elevation === -2032.0999755859375
      && outlierRecords[0].raw.transformA === 0
      && outlierRecords[0].raw.transformB === 0.32499998807907104
      && outlierRecords[0].raw.boundExtent === 1145.676513671875,
    'rf-w065-outlier-contract-mismatch',
    JSON.stringify(outlierRecords.map((record) => record.raw)),
  );
  const modernSourceZones = new Set(
    Object.values(MODERN_ZONE_COMPOSITIONS).flat(),
  );
  requireCondition(
    RF_W065_ACTIVE_INTERIOR_ZONE_IDS.every(
      (zoneId) => !modernSourceZones.has(zoneId),
    ),
    'rf-w065-modern-composition-overlap',
    JSON.stringify([...modernSourceZones]),
  );
  const targetRows = RF_W065_TARGET_MODELS.map((target) => {
    const targetRecords = records.filter((record) => record.id === target.id);
    return {
      id: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      packageKey: 'specials',
      texturePackageKey: 'specialsPng',
      archiveEntryName: `/${target.nifName}`,
      archiveBytes: target.bytes,
      archiveSha256: target.sha256,
      animationFlag: target.animationFlag,
      tableIndex: target.id,
      sourceZoneIds: [...new Set(
        targetRecords.map((record) => record.sourceZoneId),
      )].sort((left, right) => left - right),
      rowCount: targetRecords.length,
      webExportStatusBeforeW065: target.webExportPresentBeforeW065
        ? 'present'
        : 'missing',
      webExportStatusAfterW065: 'present',
      exportDisposition: target.webExportPresentBeforeW065
        ? 'existing-modern-export-reused-readonly'
        : 'rf-w065-independent-static-export-created',
      sourceShapeCount: target.sourceShapeCount,
      visibleShapeCount: target.visibleShapeCount,
      staticCulledShapeCount: target.staticCulledShapeCount,
    };
  });
  const zoneCensus = context.tobZones.map((zone) => ({
    sourceZoneId: zone.sourceZoneId,
    name: zone.name,
    hostZoneId: zone.hostZoneId,
    originalRuntimeResolverId: zone.originalRuntimeResolverId,
    currentWebResolverId: zone.currentWebResolverId,
    classification: 'active-interior',
    independentPlayable: true,
    inModernZoneComposition: false,
    sourceFile: zone.sourceFile,
    bytes: zone.bytes,
    sha256: zone.sha256,
    rawRecordCount: zone.recordCount,
    rawTypeCounts: zone.rawTypeCounts,
    targetType4RecordCount: zone.targetRecords.length,
    byId: countBy(
      zone.targetRecords,
      (record) => record.id,
    ),
    flags: countBy(
      zone.targetRecords,
      (record) => record.flags,
    ),
    bounds: zone.bounds,
    modernLocalPolicy: 'not-computed-outside-modern-scatter',
  }));
  const missingRows = records.filter(
    (record) => !TARGET_MODEL_BY_ID.get(record.id).webExportPresentBeforeW065,
  );
  return {
    schema: RF_W065_LAYOUT_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W065_WORK_ITEM,
    evidenceId: RF_W065_EVIDENCE_ID,
    issue: RF_W065_ISSUE,
    status: 'static-export-prepared-runtime-residuals-open',
    staticOnly: true,
    runtimeClaim: false,
    source: 'client-tob-active-interior-z120-z121-z221-z321-type4',
    scope: 'E181 64 target type4 scatter rows in four independent playable interiors',
    independence: {
      modernCompositionModified: false,
      modernCompositionContainsActiveInteriorZones: false,
      activeInteriorZones: [...RF_W065_ACTIVE_INTERIOR_ZONE_IDS],
      hostZoneAttributionOnly: true,
      hostZoneDoesNotGrantModernScatterMembership: true,
      rowsFoldedIntoModernScatter: 0,
      modernLocalCoordinatesComputed: 0,
      generatedLandingPoints: 0,
    },
    coordinateAndPlacementPolicy: {
      rawFloatsPreservedVerbatim: true,
      rawHexPreservedVerbatim: true,
      modernLocalComputed: false,
      foldedIntoModernScatter: false,
      empiricalTransformApplied: false,
      empiricalOffsetApplied: false,
      entitiesHidden: 0,
      entitiesClipped: 0,
      outlierClippedOrRelocated: false,
      generatedLandingPoints: 0,
      divisorTwentyMeaning:
        'in-bounds diagnostic only; no converted coordinate or runtime placement is emitted',
      runtimePlacementClaim: false,
    },
    inputs: {
      content: context.content,
      specialsTable: {
        path: context.specialsPin.path,
        bytes: context.specialsPin.bytes,
        sha256: context.specialsPin.sha256,
        dataRowCount: context.specialsTable.records.length,
      },
      tobFiles: context.tobZones.map((zone) => ({
        sourceZoneId: zone.sourceZoneId,
        path: zone.sourceFile,
        bytes: zone.bytes,
        sha256: zone.sha256,
        rawRecordCount: zone.recordCount,
        rawTypeCounts: zone.rawTypeCounts,
        targetType4RecordCount: zone.targetRecords.length,
      })),
    },
    summary: {
      activeInteriorZones: zoneCensus.length,
      rawTobRecordCount: context.tobZones.reduce(
        (total, zone) => total + zone.recordCount,
        0,
      ),
      targetType4RecordCount: records.length,
      mappedRecordCount: records.length,
      excludedRecordCount: 0,
      clippedRecordCount: 0,
      hiddenRecordCount: 0,
      modernScatterMemberCount: 0,
      modernLocalComputedCount: 0,
      generatedLandingPointCount: 0,
      targetModelCount: targetRows.length,
      presentBeforeW065ModelCount: RF_W065_EXISTING_MODEL_IDS.length,
      missingBeforeW065ModelCount: RF_W065_MISSING_MODEL_IDS.length,
      presentBeforeW065RowCount: records.length - missingRows.length,
      missingBeforeW065RowCount: missingRows.length,
      backfilledByW065ModelCount: RF_W065_MISSING_MODEL_IDS.length,
      backfilledByW065RowCount: missingRows.length,
      allModelReferencesResolvedAfterW065: true,
      sourceBoundsOutlierCount: outlierRecords.length,
      sourceBoundsOutlierInstanceId: outlierRecords[0].instanceId,
      staticCulledShapeCount: targetRows.reduce(
        (total, target) => total + target.staticCulledShapeCount,
        0,
      ),
      visibleShapeCount: targetRows.reduce(
        (total, target) => total + target.visibleShapeCount,
        0,
      ),
    },
    zoneCensus,
    targets: targetRows,
    records,
    sourceBoundsOutliers: outlierRecords.map((record) => ({
      instanceId: record.instanceId,
      sourceZoneId: record.sourceZoneId,
      recordIndex: record.recordIndex,
      id: record.id,
      raw: { ...record.raw },
      rawHex: record.rawHex,
      inSourceBounds: false,
      preserved: true,
      clipped: false,
      relocated: false,
    })),
    runtimeBoundaries: {
      runtimeClaim: false,
      residualCount: RF_W065_E181_RESIDUALS.length,
      openCount: RF_W065_E181_RESIDUALS.length,
      closedCount: 0,
      residuals: RF_W065_E181_RESIDUALS.map((row) => ({ ...row })),
    },
  };
}

function decodeTargetNif(context, target) {
  const decoded = context.archive.decode('specials', target.nifName);
  requireCondition(
    decoded.decoded.length === target.bytes
      && decoded.sha256 === target.sha256,
    'rf-w065-target-nif-pin-mismatch',
    `${target.id}: expected ${target.bytes}/${target.sha256}, got ${decoded.decoded.length}/${decoded.sha256}`,
  );
  const nif = parseNif(decoded.decoded, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lods = collectSceneLods(nif);
  requireCondition(
    lods.length === 1,
    'rf-w065-target-lod-count-mismatch',
    `${target.id}: ${lods.length}`,
  );
  const shapes = lods.flatMap((lod) => lod.shapes);
  return {
    ...decoded,
    nif,
    lods,
    shapes,
  };
}

function summarizeShapeSlot(shape, slot) {
  const file = slot?.file ?? null;
  return {
    slot: slot.slot,
    uvSet: slot.uvSet,
    clampMode: slot.clampMode,
    filterMode: slot.filterMode,
    ddsReference: file?.normalizedFileName?.toLowerCase() ?? null,
    pngFileName: file?.pngFileName?.toLowerCase() ?? null,
    sourcePngFileName: file?.sourcePngFileName?.toLowerCase() ?? null,
    aliasApplied: file?.aliasApplied ?? false,
    aliasStatus: file?.aliasStatus ?? 'missing',
  };
}

function analyzeTarget(target, decoded) {
  const shapeAudit = decoded.shapes.map((shape) => {
    const visibilityResult = classifyEnvironmentShapeVisibility(shape);
    const collision = describeEnvironmentShapeCollision(shape);
    return {
      targetModelId: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      shapeBlockIndex: shape.blockIndex,
      shapeName: shape.name || null,
      flags: shape.flags,
      appCulled: collision.m_bAppCulled,
      m_bAppCulled: collision.m_bAppCulled,
      rawPropagate: collision.m_ePropagate,
      effectivePropagate: collision.effectivePropagate,
      nocollisionMarker: collision.nocollisionMarker,
      visibilityResult,
      visibility: visibilityResult ?? 'visible',
      sourceGeometry: {
        vertices: shape.geometry.vertexCount,
        triangles: shape.geometry.triangleCount,
        uvSetCount: shape.geometry.uvSetCount,
        hasVertexColors: shape.geometry.hasVertexColors,
      },
      textureSlots: (shape.textureInfo?.slots ?? []).map((slot) =>
        summarizeShapeSlot(shape, slot)),
    };
  });
  const visibleShapes = shapeAudit.filter(
    (shape) => shape.visibilityResult === null,
  );
  const culledShapes = shapeAudit.filter(
    (shape) => shape.visibilityResult !== null,
  );
  requireCondition(
    shapeAudit.length === target.sourceShapeCount
      && visibleShapes.length === target.visibleShapeCount
      && culledShapes.length === target.staticCulledShapeCount,
    'rf-w065-target-shape-census-mismatch',
    `${target.id}: ${shapeAudit.length}/${visibleShapes.length}/${culledShapes.length}`,
  );
  const ddsReferences = [...new Set(
    shapeAudit.flatMap((shape) =>
      shape.textureSlots
        .map((slot) => slot.ddsReference)
        .filter(Boolean)),
  )].sort();
  return {
    target,
    decoded,
    shapeAudit,
    visibleShapes,
    culledShapes,
    ddsReferences,
  };
}

function materializeTextureDescriptor(context, textureReference, outputLogicalPath) {
  const png = context.archive.decode('png', textureReference.pngFileName);
  const dds = context.archive.decode('dds', textureReference.ddsReference);
  const header = parsePngHeader(png.decoded);
  const identity = textureIdFromSourceFile(textureReference.pngFileName);
  return {
    descriptor: {
      kind: 'environment',
      id: identity.textureId,
      fileName: textureReference.pngFileName,
      sourceFileName: textureReference.sourcePngFileName,
      sourceNifFileName: textureReference.ddsReference,
      aliasApplied: textureReference.aliasApplied,
      aliasStatus: textureReference.aliasStatus,
      url: `/api/active-interior-scatter-assets/textures/${textureReference.pngFileName}`,
      width: header.width,
      height: header.height,
      bytes: png.decoded.length,
      sha256: png.sha256,
      path: outputLogicalPath,
      sourcePackage: textureReference.packageKey,
      sourcePath: textureReference.packagePath,
      sourceEntryName: png.entry.name,
      sourceIndexHashHex: png.entry.hash.toString('hex'),
      sourceDdsPackage: dds.pkg.key,
      sourceDdsPath: dds.pkg.logicalPath,
      sourceDdsEntryName: dds.entry.name,
      sourceDdsIndexHashHex: dds.entry.hash.toString('hex'),
    },
    buffer: png.decoded,
    ddsDecodedBytes: dds.decoded.length,
    ddsDecodedSha256: dds.sha256,
  };
}

function collectTextureReferences(analyses) {
  const references = [];
  for (const analysis of analyses) {
    for (const shape of analysis.shapeAudit) {
      for (const slot of shape.textureSlots) {
        requireCondition(
          slot.ddsReference && slot.pngFileName,
          'rf-w065-texture-slot-incomplete',
          `${analysis.target.id}:${shape.shapeBlockIndex}:${slot.slot}`,
        );
        references.push({
          slotId:
            `${analysis.target.id}:${shape.shapeBlockIndex}:${slot.slot}`,
          targetModelId: analysis.target.id,
          assetId: analysis.target.assetId,
          nifName: analysis.target.nifName,
          shapeBlockIndex: shape.shapeBlockIndex,
          shapeName: shape.shapeName,
          visibility: shape.visibility,
          slot: slot.slot,
          uvSet: slot.uvSet,
          clampMode: slot.clampMode,
          filterMode: slot.filterMode,
          ddsReference: slot.ddsReference,
          pngFileName: slot.pngFileName,
          sourcePngFileName: slot.sourcePngFileName,
          aliasApplied: slot.aliasApplied,
          aliasStatus: slot.aliasStatus,
          packageKey: 'specialsPng',
          packagePath: 'Resource/TObjects/specials_png.grs',
        });
      }
    }
  }
  return references;
}

function secondaryUvSetForShape(shape, primitive, darkSlot) {
  const geometry = shape.geometry;
  requireCondition(
    darkSlot && darkSlot.uvSet === 1,
    'rf-w065-dark-uv-set-index-mismatch',
    `${shape.blockIndex}:${JSON.stringify(darkSlot)}`,
  );
  const uvSet = geometry.uvSets?.[1] ?? null;
  requireCondition(
    uvSet && uvSet.length === geometry.vertexCount * 2,
    'rf-w065-dark-uv-set-missing',
    `${shape.blockIndex}`,
  );
  const invalidVertices = new Set(
    geometry.invalidPositionVertexIndices ?? [],
  );
  const baseUv = geometry.uvSets?.[0] ?? null;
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
    if (baseUv) {
      const offset = vertex * 2;
      if (
        !Number.isFinite(baseUv[offset])
        || !Number.isFinite(baseUv[offset + 1])
      ) {
        invalidVertices.add(vertex);
      }
    }
  }
  const used = new Uint8Array(geometry.vertexCount);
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
    used[a] = 1;
    used[b] = 1;
    used[c] = 1;
  }
  const outputSourceVertices = [];
  for (let vertex = 0; vertex < geometry.vertexCount; vertex += 1) {
    if (used[vertex] && !invalidVertices.has(vertex)) {
      outputSourceVertices.push(vertex);
    }
  }
  requireCondition(
    outputSourceVertices.length === primitive.vertexCount,
    'rf-w065-secondary-uv-vertex-count-mismatch',
    `${shape.blockIndex}: ${outputSourceVertices.length} vs ${primitive.vertexCount}`,
  );
  const buffer = Buffer.alloc(outputSourceVertices.length * 8);
  const min = [Infinity, Infinity];
  const max = [-Infinity, -Infinity];
  for (let index = 0; index < outputSourceVertices.length; index += 1) {
    const sourceVertex = outputSourceVertices[index];
    const u = uvSet[sourceVertex * 2];
    const v = uvSet[sourceVertex * 2 + 1];
    requireCondition(
      Number.isFinite(u) && Number.isFinite(v),
      'rf-w065-secondary-uv-non-finite',
      `${shape.blockIndex}:${sourceVertex}`,
    );
    buffer.writeFloatLE(u, index * 8);
    buffer.writeFloatLE(v, index * 8 + 4);
    min[0] = Math.min(min[0], u);
    min[1] = Math.min(min[1], v);
    max[0] = Math.max(max[0], u);
    max[1] = Math.max(max[1], v);
  }
  const directPrefix = outputSourceVertices.every(
    (sourceVertex, index) => sourceVertex === index,
  );
  return {
    slot: 'dark',
    uvSetIndex: 1,
    encoding: 'base64-float32-le',
    componentOrder: ['u', 'v'],
    vertexCount: outputSourceVertices.length,
    byteLength: buffer.length,
    sha256: sha256(buffer),
    data: buffer.toString('base64'),
    sourceVertexOrder: directPrefix
      ? 'direct-prefix'
      : 'compacted-source-vertex-order',
    sourceVertexIndices: directPrefix ? null : outputSourceVertices,
    min: min.map((value) => round(value, 6)),
    max: max.map((value) => round(value, 6)),
    sourceUvSetCount: geometry.uvSetCount,
  };
}

function enrichNewMeshPackage({
  mesh,
  target,
  analysis,
  decodedShapes,
  targetSlots,
  sourceZoneIds,
  descriptorsByPng,
}) {
  const visiblePairs = analysis.shapeAudit
    .map((audit, index) => ({
      audit,
      shape: decodedShapes[index],
    }))
    .filter(({ audit }) => audit.visibilityResult === null);
  const attachedSlots = [];
  const uvSetAudit = [];
  for (let index = 0; index < visiblePairs.length; index += 1) {
    const { audit, shape } = visiblePairs[index];
    const primitive = mesh.lods[0].primitives[index];
    const material = mesh.materials.find(
      (entry) => entry.id === primitive.materialId,
    );
    requireCondition(
      primitive && material,
      'rf-w065-primitive-material-missing',
      `${target.assetId}:${index}`,
    );
    const slots = targetSlots
      .filter((slot) => slot.shapeBlockIndex === audit.shapeBlockIndex)
      .map((slot) => {
        const descriptor = descriptorsByPng.get(slot.pngFileName);
        requireCondition(
          Boolean(descriptor),
          'rf-w065-slot-descriptor-missing',
          `${slot.slotId}`,
        );
        return {
          ...descriptor,
          slot: slot.slot,
          uvSet: slot.uvSet,
          clampMode: slot.clampMode,
          filterMode: slot.filterMode,
          sourceShapeBlockIndex: slot.shapeBlockIndex,
          serialized: true,
        };
      });
    const baseSlot = slots.find((slot) => slot.slot === 'base') ?? null;
    const darkSlot = slots.find((slot) => slot.slot === 'dark') ?? null;
    requireCondition(
      baseSlot && baseSlot.fileName === primitive.texture?.fileName,
      'rf-w065-base-slot-primary-mismatch',
      `${target.assetId}:${audit.shapeBlockIndex}`,
    );
    let secondaryUvSet = null;
    if (darkSlot) {
      secondaryUvSet = secondaryUvSetForShape(shape, primitive, darkSlot);
      primitive.secondaryUvSet = secondaryUvSet;
    }
    const compactSlots = slots.map((slot) => ({
      slot: slot.slot,
      textureId: slot.id,
      fileName: slot.fileName,
      url: slot.url,
      path: slot.path,
      width: slot.width,
      height: slot.height,
      bytes: slot.bytes,
      sha256: slot.sha256,
      uvSet: slot.uvSet,
      clampMode: slot.clampMode,
      filterMode: slot.filterMode,
      sourceNifFileName: slot.sourceNifFileName,
      sourceShapeBlockIndex: slot.sourceShapeBlockIndex,
      serialized: true,
    }));
    primitive.textureSlots = compactSlots;
    material.textureSlots = compactSlots;
    material.darkTextureId = darkSlot?.id ?? null;
    attachedSlots.push(...slots);
    uvSetAudit.push({
      shapeBlockIndex: audit.shapeBlockIndex,
      shapeName: audit.shapeName,
      sourceUvSetCount: audit.sourceGeometry.uvSetCount,
      baseSlotUvSet: baseSlot.uvSet,
      darkSlotUvSet: darkSlot?.uvSet ?? null,
      secondaryUvSetSerialized: Boolean(secondaryUvSet),
      secondaryUvSetSha256: secondaryUvSet?.sha256 ?? null,
      directPrefix: secondaryUvSet?.sourceVertexOrder === 'direct-prefix',
    });
  }
  const uniqueTextures = new Map();
  for (const slot of attachedSlots) {
    uniqueTextures.set(
      slot.fileName,
      descriptorsByPng.get(slot.fileName),
    );
  }
  mesh.textures = [...uniqueTextures.values()].sort(
    (left, right) => left.fileName.localeCompare(right.fileName),
  );
  mesh.summary.textureCount = mesh.textures.length;
  mesh.summary.baseTextureCount = attachedSlots.filter(
    (slot) => slot.slot === 'base',
  ).length;
  mesh.summary.darkTextureCount = attachedSlots.filter(
    (slot) => slot.slot === 'dark',
  ).length;
  mesh.summary.secondaryUvSetCount = uvSetAudit.filter(
    (row) => row.secondaryUvSetSerialized,
  ).length;
  mesh.source.uvSetAudit = uvSetAudit;
  mesh.placementStatus = {
    ...mesh.placementStatus,
    runtimePlacementStatus: 'open',
    elevationAuthoritative: false,
    empiricalOffsetApplied: false,
  };
  mesh.activeInteriorScatter = {
    workItem: RF_W065_WORK_ITEM,
    evidenceId: RF_W065_EVIDENCE_ID,
    targetModelId: target.id,
    assetId: target.assetId,
    nifName: target.nifName,
    sourceZoneIds: [...sourceZoneIds],
    independentPlayable: true,
    modernScatterMember: false,
    modernLocal: null,
    generatedLandingPoints: 0,
    empiricalTransformApplied: false,
    empiricalOffsetApplied: false,
    entitiesHiddenByW065: 0,
    entitiesClippedByW065: 0,
    normalizationPolicy: 'preserve-xz-bottom-y',
    normalizationEvidence:
      'E181 missingModelInMemoryBuilds establishes the existing scatter package normalization',
    staticOnly: true,
    runtimeClaim: false,
    textureSlotsSerialized: true,
    darkSlotResultClaimed: false,
    sourceShapeVisibility: analysis.shapeAudit,
    runtimeBoundaries: RF_W065_E181_RESIDUALS.map((row) => ({ ...row })),
  };
  return mesh;
}

function buildTextureBindings({
  layout,
  analysesByTarget,
  existingAssetPins,
  newDescriptorByPng,
  newTextureFiles,
  newMeshEntries,
}) {
  const bindings = [];
  for (const target of RF_W065_TARGET_MODELS) {
    const analysis = analysesByTarget.get(target.id);
    for (const shape of analysis.visibleShapes) {
      for (const slot of shape.textureSlots) {
        const preExisting = target.webExportPresentBeforeW065
          && slot.slot === 'base';
        const isCreatedByW065 = !preExisting;
        const pngPath = isCreatedByW065
          ? newDescriptorByPng.get(slot.pngFileName)?.path ?? null
          : `${RF_W065_EXISTING_ASSET_LOGICAL_ROOT}/textures/${slot.pngFileName}`;
        const meshPath = target.webExportPresentBeforeW065
          ? `${RF_W065_EXISTING_ASSET_LOGICAL_ROOT}/meshes/${target.assetId}.json`
          : `${RF_W065_IMPORT_ROOT_LOGICAL}/meshes/${target.assetId}.json`;
        const existingMeshPin = existingAssetPins.get(
          `gayax-web/${meshPath}`,
        );
        const createdMesh = target.webExportPresentBeforeW065
          ? null
          : newMeshEntries.find(
            (entry) => entry.targetModelId === target.id,
          );
        const existingTexturePin = existingAssetPins.get(
          `gayax-web/${pngPath}`,
        );
        const createdTexture = newTextureFiles.get(slot.pngFileName);
        requireCondition(
          isCreatedByW065
            ? Boolean(createdTexture)
            : Boolean(existingTexturePin),
          'rf-w065-texture-binding-source-missing',
          `${target.id}:${shape.shapeBlockIndex}:${slot.slot}`,
        );
        requireCondition(
          target.webExportPresentBeforeW065
            ? Boolean(existingMeshPin)
            : Boolean(createdMesh),
          'rf-w065-mesh-binding-source-missing',
          `${target.id}:${slot.slot}`,
        );
        bindings.push({
          slotId: `${target.id}:${shape.shapeBlockIndex}:${slot.slot}`,
          targetModelId: target.id,
          assetId: target.assetId,
          nifName: target.nifName,
          shapeBlockIndex: shape.shapeBlockIndex,
          shapeName: shape.shapeName,
          visibility: shape.visibility,
          slot: slot.slot,
          uvSet: slot.uvSet,
          clampMode: slot.clampMode,
          filterMode: slot.filterMode,
          ddsReference: slot.ddsReference,
          pngFileName: slot.pngFileName,
          bindingStatus: isCreatedByW065
            ? 'w065-static-texture-slot-export-created'
            : 'existing-modern-texture-export-reused-readonly',
          targetModelStatus: target.webExportPresentBeforeW065
            ? 'existing-modern-model-reused-readonly'
            : 'created-by-rf-w065',
          meshPath,
          meshSha256: target.webExportPresentBeforeW065
            ? sha256(existingMeshPin.buffer)
            : createdMesh.meshSha256,
          pngPath,
          pngBytes: isCreatedByW065
            ? createdTexture.bytes
            : existingTexturePin.bytes,
          pngSha256: isCreatedByW065
            ? createdTexture.sha256
            : existingTexturePin.sha256,
          sourceZoneIds: layout.targets.find(
            (entry) => entry.id === target.id,
          ).sourceZoneIds,
          runtimeBlendClaimed: false,
        });
      }
    }
  }
  return bindings;
}

export function buildRfW065ActiveInteriorExport(options = {}) {
  const context = loadRfW065SourceContext(options);
  const existingAssetPins = verifyExistingAssetPins(context.paths.repoRoot);
  const layout = buildRfW065Layout(context);
  const analyses = RF_W065_TARGET_MODELS.map((target) => {
    const decoded = decodeTargetNif(context, target);
    return analyzeTarget(target, decoded);
  });
  const analysesByTarget = new Map(
    analyses.map((analysis) => [analysis.target.id, analysis]),
  );
  const targetSlots = collectTextureReferences(analyses);
  requireCondition(
    targetSlots.every((slot) => slot.visibility === 'visible'),
    'rf-w065-textured-culled-shape-unexpected',
    JSON.stringify(targetSlots.filter((slot) => slot.visibility !== 'visible')),
  );
  const targetDdsReferences = [...new Set(
    targetSlots.map((slot) => slot.ddsReference),
  )].sort();
  requireCondition(
    targetDdsReferences.length === 26,
    'rf-w065-target-texture-reference-count-mismatch',
    `${targetDdsReferences.length}`,
  );
  const existingTextureFiles = [...new Set(
    targetSlots
      .filter((slot) => (
        TARGET_MODEL_BY_ID.get(slot.targetModelId).webExportPresentBeforeW065
        && slot.slot === 'base'
      ))
      .map((slot) => slot.pngFileName),
  )].sort();
  requireCondition(
    existingTextureFiles.length === 12,
    'rf-w065-existing-texture-file-count-mismatch',
    `${existingTextureFiles.length}`,
  );
  const newTextureReferences = targetSlots.filter((slot) => !(
    TARGET_MODEL_BY_ID.get(slot.targetModelId).webExportPresentBeforeW065
    && slot.slot === 'base'
  ));
  const newTextureByPng = new Map();
  const newTextureBuffers = new Map();
  const newTextureFiles = new Map();
  for (const slot of newTextureReferences) {
    if (newTextureByPng.has(slot.pngFileName)) continue;
    const logicalPath =
      `${RF_W065_IMPORT_ROOT_LOGICAL}/textures/${slot.pngFileName}`;
    const materialized = materializeTextureDescriptor(
      context,
      slot,
      logicalPath,
    );
    newTextureByPng.set(slot.pngFileName, materialized.descriptor);
    newTextureBuffers.set(slot.pngFileName, materialized.buffer);
    newTextureFiles.set(slot.pngFileName, {
      ...materialized.descriptor,
      sourceDdsDecodedBytes: materialized.ddsDecodedBytes,
      sourceDdsDecodedSha256: materialized.ddsDecodedSha256,
    });
  }
  requireCondition(
    newTextureByPng.size === 14 && newTextureBuffers.size === 14,
    'rf-w065-new-texture-file-count-mismatch',
    `${newTextureByPng.size}`,
  );
  const files = new Map();
  const meshEntries = [];
  for (const target of RF_W065_TARGET_MODELS) {
    const analysis = analysesByTarget.get(target.id);
    const targetSlotRows = targetSlots.filter(
      (slot) => slot.targetModelId === target.id,
    );
    if (target.webExportPresentBeforeW065) {
      const meshLogicalPath =
        `${RF_W065_EXISTING_ASSET_LOGICAL_ROOT}/meshes/${target.assetId}.json`;
      const preserved = existingAssetPins.get(`gayax-web/${meshLogicalPath}`);
      const mesh = JSON.parse(preserved.buffer.toString('utf8'));
      requireCondition(
        mesh.summary.sourceShapes === target.sourceShapeCount
          && mesh.summary.outputShapes === target.visibleShapeCount
          && mesh.summary.skippedVisibilityShapes
            === target.staticCulledShapeCount
          && mesh.source.skippedVisibilityShapes
            === target.staticCulledShapeCount,
        'rf-w065-existing-model-static-culling-drift',
        `${target.id}: ${JSON.stringify(mesh.summary)}`,
      );
      meshEntries.push({
        targetModelId: target.id,
        assetId: target.assetId,
        nifName: target.nifName,
        status: 'existing-model-reused-readonly',
        meshPath: meshLogicalPath,
        meshBytes: preserved.bytes,
        meshSha256: preserved.sha256,
        sourceShapes: target.sourceShapeCount,
        visibleShapes: target.visibleShapeCount,
        staticCulledShapes: target.staticCulledShapeCount,
        textureSlotsSerializedByExistingExporter: targetSlotRows.filter(
          (slot) => slot.slot === 'base',
        ).length,
        darkSlotsBoundByW065Sidecar: targetSlotRows.filter(
          (slot) => slot.slot === 'dark',
        ).length,
        runtimeClaim: false,
      });
      continue;
    }
    const resolved = targetSlots.length;
    requireCondition(resolved > 0, 'rf-w065-target-slots-empty', String(target.id));
    const built = buildEnvironmentMeshPackage({
      assetId: target.assetId,
      displayName: target.nifName,
      kind: 'special',
      entryName: `/${target.nifName}`,
      sourcePackage: 'specials',
      normalizationPolicy: 'preserve-xz-bottom-y',
      sourceMetadata: {
        assetOrigin: 'client-tob-gob-tobjects-original',
        layoutBindingStatus:
          'bound-active-interior-rf-w065-independent-static-scatter',
        modelType: 4,
        tableKey: 'specials',
        modelIds: [target.id],
        modelUsage: ['active-interior-scatter'],
        normalizedEntryName: target.nifName.toLowerCase(),
        packageKey: 'specials',
        packagePath: analysis.decoded.pkg.logicalPath,
        packageBytes: analysis.decoded.pkg.bytes,
        packageSha256: analysis.decoded.pkg.sha256,
        entryName: analysis.decoded.entry.name,
        entryBytes: analysis.decoded.decoded.length,
        entrySha256: analysis.decoded.sha256,
        entryIndexHashHex: analysis.decoded.entry.hash.toString('hex'),
        texturePackageKey: 'specialsPng',
      },
      buffer: analysis.decoded.decoded,
      includeUntexturedMaterials: true,
      resolveTexture: (fileName, textureContext) => {
        const normalized = String(
          textureContext?.sourcePngFileName
            ?? textureContext?.requestedTexture
            ?? fileName,
        ).toLowerCase().replace(/\.dds$/u, '.png');
        const descriptor = newTextureByPng.get(normalized);
        requireCondition(
          Boolean(descriptor),
          'rf-w065-resolve-texture-missing',
          `${target.assetId}:${normalized}`,
        );
        return descriptor;
      },
    });
    const enriched = enrichNewMeshPackage({
      mesh: built,
      target,
      analysis,
      decodedShapes: analysis.decoded.shapes,
      targetSlots: targetSlotRows,
      sourceZoneIds: layout.targets.find(
        (entry) => entry.id === target.id,
      ).sourceZoneIds,
      descriptorsByPng: newTextureByPng,
    });
    requireCondition(
      enriched.summary.sourceShapes === 1
        && enriched.summary.outputShapes === 1
        && enriched.summary.skippedVisibilityShapes === 0
        && enriched.summary.vertexCount === target.outputVertexCount
        && enriched.summary.triangleCount === target.outputTriangleCount
        && enriched.summary.textureCount === targetSlotRows.length
        && enriched.source.blockCount === analysis.decoded.nif.blockCount,
      'rf-w065-created-mesh-contract-mismatch',
      `${target.id}: ${JSON.stringify(enriched.summary)}`,
    );
    const meshLogicalPath =
      `${RF_W065_IMPORT_ROOT_LOGICAL}/meshes/${target.assetId}.json`;
    const meshBuffer = jsonBuffer(enriched);
    files.set(
      path.posix.join(
        RF_W065_IMPORT_ROOT_LOGICAL,
        'meshes',
        `${target.assetId}.json`,
      ),
      meshBuffer,
    );
    meshEntries.push({
      targetModelId: target.id,
      assetId: target.assetId,
      nifName: target.nifName,
      status: 'created-by-rf-w065',
      meshPath: meshLogicalPath,
      meshBytes: meshBuffer.length,
      meshSha256: sha256(meshBuffer),
      sourceShapes: target.sourceShapeCount,
      visibleShapes: target.visibleShapeCount,
      staticCulledShapes: target.staticCulledShapeCount,
      outputShapes: enriched.summary.outputShapes,
      vertices: enriched.summary.vertexCount,
      triangles: enriched.summary.triangleCount,
      textureSlots: targetSlotRows.length,
      baseSlots: targetSlotRows.filter((slot) => slot.slot === 'base').length,
      darkSlots: targetSlotRows.filter((slot) => slot.slot === 'dark').length,
      secondaryUvSetCount: enriched.summary.secondaryUvSetCount,
      runtimeClaim: false,
    });
  }
  const newMeshEntries = meshEntries.filter(
    (entry) => entry.status === 'created-by-rf-w065',
  );
  requireCondition(
    newMeshEntries.length === 6
      && newMeshEntries.reduce((total, entry) => total + entry.vertices, 0)
        === 709
      && newMeshEntries.reduce((total, entry) => total + entry.triangles, 0)
        === 947
      && newMeshEntries.reduce(
        (total, entry) => total + entry.textureSlots,
        0,
      ) === 11
      && newMeshEntries.reduce(
        (total, entry) => total + entry.secondaryUvSetCount,
        0,
      ) === 5,
    'rf-w065-created-model-aggregate-mismatch',
    JSON.stringify(newMeshEntries),
  );
  for (const [fileName, descriptor] of [...newTextureByPng.entries()].sort(
    ([left], [right]) => left.localeCompare(right),
  )) {
    files.set(
      path.posix.join(
        RF_W065_IMPORT_ROOT_LOGICAL,
        'textures',
        fileName,
      ),
      newTextureBuffers.get(fileName),
    );
  }
  const textureFiles = [...newTextureFiles.values()].sort(
    (left, right) => left.fileName.localeCompare(right.fileName),
  );
  const textureBindings = buildTextureBindings({
    layout,
    analysesByTarget,
    existingAssetPins,
    newDescriptorByPng: newTextureByPng,
    newTextureFiles,
    newMeshEntries,
  });
  requireCondition(
    textureBindings.length === 29
      && textureBindings.filter((slot) => slot.slot === 'base').length === 21
      && textureBindings.filter((slot) => slot.slot === 'dark').length === 8
      && textureBindings.filter(
        (slot) => slot.bindingStatus === 'w065-static-texture-slot-export-created',
      ).length === 14
      && textureBindings.filter(
        (slot) => slot.bindingStatus
          === 'existing-modern-texture-export-reused-readonly',
      ).length === 15
      && new Set(textureBindings.map((slot) => slot.ddsReference)).size === 26,
    'rf-w065-texture-binding-ledger-mismatch',
    JSON.stringify({
      total: textureBindings.length,
      base: textureBindings.filter((slot) => slot.slot === 'base').length,
      dark: textureBindings.filter((slot) => slot.slot === 'dark').length,
    }),
  );
  const arockDarkBindings = textureBindings.filter(
    (slot) => slot.slot === 'dark'
      && slot.targetModelStatus === 'existing-modern-model-reused-readonly',
  );
  requireCondition(
    deepEqualJson(
      arockDarkBindings.map((slot) => slot.pngFileName).sort(),
      [...RF_W065_EXPECTED_AROCK_DARK_TEXTURES],
    ),
    'rf-w065-arock-dark-binding-mismatch',
    JSON.stringify(arockDarkBindings.map((slot) => slot.pngFileName)),
  );
  const staticCullingTargets = analyses.map((analysis) => ({
    targetModelId: analysis.target.id,
    assetId: analysis.target.assetId,
    nifName: analysis.target.nifName,
    sourceShapes: analysis.shapeAudit.length,
    visibleShapes: analysis.visibleShapes.length,
    staticCulledShapes: analysis.culledShapes.length,
    culledShapeBlockIndices: analysis.culledShapes.map(
      (shape) => shape.shapeBlockIndex,
    ),
    shapes: analysis.shapeAudit.map((shape) => ({
      shapeBlockIndex: shape.shapeBlockIndex,
      shapeName: shape.shapeName,
      flags: shape.flags,
      m_bAppCulled: shape.m_bAppCulled,
      rawPropagate: shape.rawPropagate,
      effectivePropagate: shape.effectivePropagate,
      visibility: shape.visibility,
      visibilityResult: shape.visibilityResult,
    })),
  }));
  const shapeAggregate = {
    sourceShapes: staticCullingTargets.reduce(
      (total, target) => total + target.sourceShapes,
      0,
    ),
    visibleShapes: staticCullingTargets.reduce(
      (total, target) => total + target.visibleShapes,
      0,
    ),
    staticCulledShapes: staticCullingTargets.reduce(
      (total, target) => total + target.staticCulledShapes,
      0,
    ),
  };
  requireCondition(
    deepEqualJson(shapeAggregate, {
      sourceShapes: 360,
      visibleShapes: 21,
      staticCulledShapes: 339,
    }),
    'rf-w065-static-shape-aggregate-mismatch',
    JSON.stringify(shapeAggregate),
  );
  files.set(
    path.posix.join(RF_W065_IMPORT_ROOT_LOGICAL, 'layout.json'),
    jsonBuffer(layout),
  );
  const layoutBuffer = jsonBuffer(layout);
  const fileEntries = [...files.entries()]
    .map(([logicalPath, buffer]) => ({
      path: logicalPath.slice(`${RF_W065_IMPORT_ROOT_LOGICAL}/`.length),
      bytes: buffer.length,
      sha256: sha256(buffer),
      kind: logicalPath.endsWith('/layout.json')
        ? 'layout'
        : logicalPath.includes('/meshes/')
          ? 'mesh'
          : 'texture',
    }))
    .sort((left, right) => left.path.localeCompare(right.path));
  const manifest = {
    schema: RF_W065_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W065_WORK_ITEM,
    evidenceId: RF_W065_EVIDENCE_ID,
    issue: RF_W065_ISSUE,
    status: 'static-export-complete-runtime-residuals-open',
    staticOnly: true,
    runtimeClaim: false,
    outputRoot: RF_W065_OUTPUT_LOGICAL_ROOT,
    layout: {
      path: 'layout.json',
      bytes: layoutBuffer.length,
      sha256: sha256(layoutBuffer),
    },
    independence: {
      activeInteriorZones: [...RF_W065_ACTIVE_INTERIOR_ZONE_IDS],
      modernCompositionModified: false,
      activeZonesInModernComposition: false,
      foldedIntoModernScatter: false,
      modernLocalComputed: false,
      generatedLandingPoints: 0,
      hostZoneIdUsedForAttributionOnly: true,
    },
    coordinateAndPlacementPolicy: {
      rawCoordinatesPreservedVerbatim: true,
      rawFloat32ValuesPreservedVerbatim: true,
      rawFlagsPreservedVerbatim: true,
      rawTransformPreservedVerbatim: true,
      empiricalTransformApplied: false,
      empiricalOffsetApplied: false,
      hiddenObjectCount: 0,
      clippedObjectCount: 0,
      excludedOutlierCount: 0,
      generatedLandingPoints: 0,
      runtimePlacementApplied: false,
      runtimePlacementClaim: false,
    },
    staticVisibilityPolicy: {
      originalNiAVObjectFlagsRetained: true,
      sourceShapeCulledMarksRetained: true,
      extraShapesHiddenByW065: 0,
      extraShapesRemovedByW065: 0,
      existingCulledShapesUnchanged: shapeAggregate.staticCulledShapes,
      newModelCulledShapes: 0,
      policy:
        'NIF bit0 m_bAppCulled remains authoritative for static export visibility; no additional hiding or clipping is applied',
    },
    summary: {
      activeInteriorZones: 4,
      targetType4Rows: layout.summary.targetType4RecordCount,
      targetModels: 15,
      existingModelsReused: 9,
      existingRowsReused: 50,
      missingModelsCreated: 6,
      missingRowsBackfilled: 14,
      sourceShapes: shapeAggregate.sourceShapes,
      visibleShapes: shapeAggregate.visibleShapes,
      staticCulledShapes: shapeAggregate.staticCulledShapes,
      newMeshFiles: 6,
      newMeshOutputShapes: 6,
      newMeshVertices: 709,
      newMeshTriangles: 947,
      newTextureFiles: 14,
      newBaseTextureSlots: 6,
      newDarkTextureSlotsFromNewModels: 5,
      newDarkTextureSlotsFromExistingModels: 3,
      targetUniqueDdsReferences: 26,
      resolvedDdsReferences: 26,
      existingTextureFiles: 12,
      totalResolvedTextureFiles: 26,
      serializedTextureSlots: 29,
      serializedBaseTextureSlots: 21,
      serializedDarkTextureSlots: 8,
      secondaryUvSetsSerialized: 5,
      sourceBoundsOutliers: 1,
      excludedRows: 0,
      clippedRows: 0,
      hiddenRows: 0,
      generatedLandingPoints: 0,
      empiricalOffsetsApplied: 0,
      runtimeClosedResiduals: 0,
      runtimeOpenResiduals: 7,
    },
    staticCulling: {
      ...shapeAggregate,
      flagsDistribution: countBy(
        analyses.flatMap((analysis) => analysis.shapeAudit),
        (shape) => shape.flags,
      ),
      targets: staticCullingTargets,
    },
    sourceBoundsOutlier: layout.sourceBoundsOutliers[0],
    models: meshEntries,
    textureBindings,
    textureFiles,
    createdMeshFiles: newMeshEntries,
    arockDarkSlotBindings: arockDarkBindings,
    outlierHandling: {
      classification: 'source-bounds-outlier',
      sourceZoneId: 321,
      recordIndex: 0,
      targetModelId: 69,
      preservedInLayout: true,
      preservedInRuntimeCoordinates: false,
      clipped: false,
      relocated: false,
      hidden: false,
      generatedLandingPoint: false,
    },
    runtimeBoundaries: {
      runtimeClaim: false,
      originalRuntimePlacementProven: false,
      splitResolverClosureProven: false,
      finalRenderingProven: false,
      materialDrawStateParityProven: false,
      alphaAdditiveRuntimeProven: false,
      controllerPlaybackProven: false,
      languageStackSemanticsProven: false,
      perFrameBit0LifecycleProven: false,
      collisionRuntimeProven: false,
      residualCount: RF_W065_E181_RESIDUALS.length,
      openCount: RF_W065_E181_RESIDUALS.length,
      closedCount: 0,
      residuals: RF_W065_E181_RESIDUALS.map((row) => ({ ...row })),
    },
    files: fileEntries,
    fileCount: fileEntries.length + 1,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
  };
  const manifestBuffer = jsonBuffer(manifest);
  files.set(
    path.posix.join(RF_W065_IMPORT_ROOT_LOGICAL, 'manifest.json'),
    manifestBuffer,
  );
  return {
    context,
    layout,
    manifest,
    files,
    manifestBuffer,
    layoutBuffer,
    meshEntries,
    textureFiles,
    textureBindings,
    analyses,
  };
}

export function validateActiveInteriorScatterLayout(layout) {
  const fail = (code, message) => {
    throw new RfW065Error(code, message);
  };
  requireCondition(
    layout?.schema === RF_W065_LAYOUT_SCHEMA
      && layout?.workItem === RF_W065_WORK_ITEM
      && layout?.evidenceId === RF_W065_EVIDENCE_ID,
    'layout-identity-mismatch',
    JSON.stringify({
      schema: layout?.schema,
      workItem: layout?.workItem,
      evidenceId: layout?.evidenceId,
    }),
  );
  requireCondition(
    layout.staticOnly === true
      && layout.runtimeClaim === false
      && layout.independence?.rowsFoldedIntoModernScatter === 0
      && layout.independence?.modernLocalCoordinatesComputed === 0
      && layout.independence?.generatedLandingPoints === 0
      && layout.coordinateAndPlacementPolicy?.foldedIntoModernScatter === false
      && layout.coordinateAndPlacementPolicy?.modernLocalComputed === false
      && layout.coordinateAndPlacementPolicy?.generatedLandingPoints === 0,
    'modern-scatter-folding-forbidden',
    JSON.stringify(layout.independence),
  );
  const modernZones = new Set(
    Object.values(MODERN_ZONE_COMPOSITIONS).flat(),
  );
  requireCondition(
    layout.zoneCensus?.length === 4
      && layout.zoneCensus.every((zone) => (
        RF_W065_ACTIVE_INTERIOR_ZONE_IDS.includes(zone.sourceZoneId)
        && !modernZones.has(zone.sourceZoneId)
        && zone.independentPlayable === true
      )),
    'active-interior-zone-isolation-mismatch',
    JSON.stringify(layout.zoneCensus),
  );
  requireCondition(
    Array.isArray(layout.records)
      && layout.records.length === 64
      && layout.summary?.targetType4RecordCount === 64
      && layout.summary?.excludedRecordCount === 0
      && layout.summary?.clippedRecordCount === 0
      && layout.summary?.hiddenRecordCount === 0
      && layout.summary?.modernScatterMemberCount === 0
      && layout.summary?.modernLocalComputedCount === 0
      && layout.summary?.generatedLandingPointCount === 0,
    'active-interior-record-census-mismatch',
    JSON.stringify(layout.summary),
  );
  for (const record of layout.records) {
    requireCondition(
      record.classification === 'active-interior'
        && record.ownership?.independentPlayable === true
        && record.modernZoneId === null
        && record.modernScatterMember === false
        && record.modernLocal === null
        && record.placementStatus?.landingPointGenerated === false
        && record.placementStatus?.empiricalOffsetApplied === false
        && record.placementStatus?.clipped === false
        && record.placementStatus?.hidden === false,
      record.modernLocal !== null || record.modernScatterMember === true
        ? 'modern-scatter-folding-forbidden'
        : 'record-placement-policy-mismatch',
      record.instanceId,
    );
    requireCondition(
      !Object.entries(record).some(([key, value]) => (
        /landing/iu.test(key) && !(key === 'landingPointGenerated' && value === false)
      )),
      'landing-point-forbidden',
      record.instanceId,
    );
    const rawBuffer = Buffer.from(record.rawHex, 'hex');
    requireCondition(
      rawBuffer.length === 32
        && rawBuffer.readUInt32LE(0) === record.type
        && rawBuffer.readUInt16LE(4) === record.id
        && rawBuffer.readUInt16LE(6) === record.flags
        && rawBuffer.readFloatLE(8) === record.raw.clientWorldX
        && rawBuffer.readFloatLE(12) === record.raw.clientWorldY
        && rawBuffer.readFloatLE(16) === record.raw.elevation
        && rawBuffer.readFloatLE(20) === record.raw.transformA
        && rawBuffer.readFloatLE(24) === record.raw.transformB
        && rawBuffer.readFloatLE(28) === record.raw.boundExtent,
      'raw-record-mismatch',
      record.instanceId,
    );
    requireCondition(
      record.derivedTransform?.yawRadians === record.raw.transformA
        && record.derivedTransform?.scale
          === resolveTobTransformScale(record.raw.transformB)
        && record.derivedTransform?.sourceBoundExtentClient
          === record.raw.boundExtent,
      'transform-mismatch',
      record.instanceId,
    );
    const expectedDecoded = decodedTobRotation(record.flags);
    requireCondition(
      record.flagsLowByte === expectedDecoded.flagsLowByte
        && record.flagsHighBitSet === expectedDecoded.flagsHighBitSet
        && deepEqualJson(record.rotationBranch, expectedDecoded.rotationBranch),
      'flags-rotation-mismatch',
      record.instanceId,
    );
    requireCondition(
      record.sourceBoundsOutlier === !record.inSourceBounds,
      'outlier-classification-mismatch',
      record.instanceId,
    );
    requireCondition(
      record.modelReference?.status === 'resolved'
        && typeof record.webAssetIdAfterW065 === 'string',
      'model-reference-unresolved',
      record.instanceId,
    );
  }
  const outliers = layout.records.filter((record) => record.sourceBoundsOutlier);
  requireCondition(
    outliers.length === 1
      && outliers[0].sourceZoneId === 321
      && outliers[0].recordIndex === 0
      && outliers[0].id === 69
      && outliers[0].raw.clientWorldX === -5066319872
      && outliers[0].raw.clientWorldY === 4480509952
      && outliers[0].raw.elevation === -2032.0999755859375
      && outliers[0].raw.transformA === 0
      && outliers[0].raw.transformB === 0.32499998807907104
      && outliers[0].raw.boundExtent === 1145.676513671875
      && outliers[0].inSourceBounds === false
      && outliers[0].placementStatus.clipped === false
      && outliers[0].placementStatus.hidden === false,
    'outlier-preservation-mismatch',
    JSON.stringify(outliers.map((record) => record.raw)),
  );
  requireCondition(
    layout.sourceBoundsOutliers?.length === 1
      && layout.sourceBoundsOutliers[0].preserved === true
      && layout.sourceBoundsOutliers[0].clipped === false
      && layout.sourceBoundsOutliers[0].relocated === false
      && layout.summary?.sourceBoundsOutlierCount === 1,
    'outlier-preservation-mismatch',
    JSON.stringify(layout.sourceBoundsOutliers),
  );
  const missingIds = [
    ...new Set(
      layout.records
        .filter((record) => record.webAssetIdBeforeW065 === null)
        .map((record) => record.id),
    ),
  ].sort((left, right) => left - right);
  requireCondition(
    deepEqualJson(missingIds, RF_W065_MISSING_MODEL_IDS)
      && layout.records.filter((record) => record.webAssetIdBeforeW065 === null)
        .length === 14
      && layout.records.filter((record) => record.webAssetIdBeforeW065 !== null)
        .length === 50,
    'missing-row-census-mismatch',
    JSON.stringify(missingIds),
  );
  requireCondition(
    layout.targets?.length === 15
      && layout.targets.every((target) => (
        target.webExportStatusAfterW065 === 'present'
        && target.rowCount === TARGET_MODEL_BY_ID.get(target.id).recordCount
      )),
    'target-model-census-mismatch',
    JSON.stringify(layout.targets),
  );
  requireCondition(
    layout.runtimeBoundaries?.runtimeClaim === false
      && layout.runtimeBoundaries?.residuals?.length === 7
      && layout.runtimeBoundaries.residuals.every((row) => row.status === 'open')
      && layout.runtimeBoundaries.openCount === 7
      && layout.runtimeBoundaries.closedCount === 0,
    'runtime-closure-claim-forbidden',
    JSON.stringify(layout.runtimeBoundaries),
  );
  return {
    valid: true,
    recordCount: layout.records.length,
    outlierCount: outliers.length,
    modernFoldedCount: 0,
    generatedLandingPoints: 0,
  };
}

export function validateActiveInteriorScatterManifest(manifest) {
  requireCondition(
    manifest?.schema === RF_W065_MANIFEST_SCHEMA
      && manifest?.workItem === RF_W065_WORK_ITEM
      && manifest?.staticOnly === true
      && manifest?.runtimeClaim === false,
    'manifest-identity-or-runtime-claim-invalid',
    JSON.stringify({
      schema: manifest?.schema,
      staticOnly: manifest?.staticOnly,
      runtimeClaim: manifest?.runtimeClaim,
    }),
  );
  requireCondition(
    deepEqualJson(manifest.summary, {
      activeInteriorZones: 4,
      targetType4Rows: 64,
      targetModels: 15,
      existingModelsReused: 9,
      existingRowsReused: 50,
      missingModelsCreated: 6,
      missingRowsBackfilled: 14,
      sourceShapes: 360,
      visibleShapes: 21,
      staticCulledShapes: 339,
      newMeshFiles: 6,
      newMeshOutputShapes: 6,
      newMeshVertices: 709,
      newMeshTriangles: 947,
      newTextureFiles: 14,
      newBaseTextureSlots: 6,
      newDarkTextureSlotsFromNewModels: 5,
      newDarkTextureSlotsFromExistingModels: 3,
      targetUniqueDdsReferences: 26,
      resolvedDdsReferences: 26,
      existingTextureFiles: 12,
      totalResolvedTextureFiles: 26,
      serializedTextureSlots: 29,
      serializedBaseTextureSlots: 21,
      serializedDarkTextureSlots: 8,
      secondaryUvSetsSerialized: 5,
      sourceBoundsOutliers: 1,
      excludedRows: 0,
      clippedRows: 0,
      hiddenRows: 0,
      generatedLandingPoints: 0,
      empiricalOffsetsApplied: 0,
      runtimeClosedResiduals: 0,
      runtimeOpenResiduals: 7,
    }),
    'manifest-summary-mismatch',
    JSON.stringify(manifest.summary),
  );
  requireCondition(
    manifest.independence?.foldedIntoModernScatter === false
      && manifest.independence?.modernLocalComputed === false
      && manifest.independence?.generatedLandingPoints === 0
      && manifest.coordinateAndPlacementPolicy?.empiricalTransformApplied === false
      && manifest.coordinateAndPlacementPolicy?.empiricalOffsetApplied === false
      && manifest.coordinateAndPlacementPolicy?.hiddenObjectCount === 0
      && manifest.coordinateAndPlacementPolicy?.clippedObjectCount === 0
      && manifest.coordinateAndPlacementPolicy?.generatedLandingPoints === 0,
    'manifest-placement-policy-mismatch',
    JSON.stringify(manifest.coordinateAndPlacementPolicy),
  );
  requireCondition(
    manifest.staticCulling?.sourceShapes === 360
      && manifest.staticCulling?.visibleShapes === 21
      && manifest.staticCulling?.staticCulledShapes === 339
      && manifest.staticCulling?.targets?.length === 15
      && manifest.staticCulling.targets.every((target) => (
        target.sourceShapes === target.visibleShapes + target.staticCulledShapes
        && target.culledShapeBlockIndices.length === target.staticCulledShapes
      ))
      && manifest.staticVisibilityPolicy?.originalNiAVObjectFlagsRetained === true
      && manifest.staticVisibilityPolicy?.extraShapesHiddenByW065 === 0
      && manifest.staticVisibilityPolicy?.extraShapesRemovedByW065 === 0,
    'static-culling-marker-mismatch',
    JSON.stringify(manifest.staticCulling),
  );
  requireCondition(
    manifest.models?.length === 15
      && manifest.createdMeshFiles?.length === 6
      && manifest.textureFiles?.length === 14
      && manifest.textureBindings?.length === 29,
    'manifest-asset-census-mismatch',
    JSON.stringify({
      models: manifest.models?.length,
      createdMeshFiles: manifest.createdMeshFiles?.length,
      textureFiles: manifest.textureFiles?.length,
      textureBindings: manifest.textureBindings?.length,
    }),
  );
  const bindingIds = new Set();
  for (const row of manifest.textureBindings) {
    requireCondition(
      typeof row.slotId === 'string'
        && row.slotId.length > 0
        && !bindingIds.has(row.slotId)
        && Number.isInteger(row.targetModelId)
        && TARGET_MODEL_BY_ID.has(row.targetModelId)
        && row.assetId === TARGET_MODEL_BY_ID.get(row.targetModelId).assetId
        && (row.slot === 'base' || row.slot === 'dark')
        && Number.isInteger(row.uvSet) && row.uvSet >= 0
        && typeof row.ddsReference === 'string'
        && /\.dds$/u.test(row.ddsReference)
        && typeof row.pngFileName === 'string'
        && /\.png$/u.test(row.pngFileName)
        && Array.isArray(row.sourceZoneIds)
        && row.sourceZoneIds.length > 0
        && row.sourceZoneIds.every(
          (zoneId) => RF_W065_ACTIVE_INTERIOR_ZONE_IDS.includes(zoneId),
        ),
      'texture-slot-contract-mismatch',
      JSON.stringify(row),
    );
    bindingIds.add(row.slotId);
  }
  const darkNew = manifest.textureBindings.filter(
    (row) => row.slot === 'dark'
      && row.targetModelStatus === 'created-by-rf-w065',
  );
  const darkExisting = manifest.textureBindings.filter(
    (row) => row.slot === 'dark'
      && row.targetModelStatus === 'existing-modern-model-reused-readonly',
  );
  requireCondition(
    darkNew.length === 5
      && darkNew.every((row) => row.uvSet === 1)
      && darkExisting.length === 3
      && deepEqualJson(
        darkExisting.map((row) => row.pngFileName).sort(),
        [...RF_W065_EXPECTED_AROCK_DARK_TEXTURES],
      )
      && manifest.textureBindings.filter((row) => row.slot === 'base').length === 21
      && manifest.textureBindings.filter((row) => row.slot === 'dark').length === 8
      && new Set(manifest.textureBindings.map((row) => row.ddsReference)).size === 26,
    'texture-slot-contract-mismatch',
    JSON.stringify({
      darkNew: darkNew.length,
      darkExisting: darkExisting.length,
    }),
  );
  requireCondition(
    manifest.sourceBoundsOutlier?.sourceZoneId === 321
      && manifest.sourceBoundsOutlier?.recordIndex === 0
      && manifest.sourceBoundsOutlier?.id === 69
      && manifest.outlierHandling?.preservedInLayout === true
      && manifest.outlierHandling?.clipped === false
      && manifest.outlierHandling?.relocated === false
      && manifest.outlierHandling?.hidden === false,
    'outlier-preservation-mismatch',
    JSON.stringify(manifest.outlierHandling),
  );
  requireCondition(
    manifest.runtimeBoundaries?.runtimeClaim === false
      && manifest.runtimeBoundaries?.residuals?.length === 7
      && manifest.runtimeBoundaries.residuals.every((row) => row.status === 'open')
      && manifest.runtimeBoundaries.openCount === 7
      && manifest.runtimeBoundaries.closedCount === 0
      && manifest.runtimeBoundaries.finalRenderingProven === false
      && manifest.runtimeBoundaries.materialDrawStateParityProven === false
      && manifest.runtimeBoundaries.perFrameBit0LifecycleProven === false,
    'runtime-closure-claim-forbidden',
    JSON.stringify(manifest.runtimeBoundaries),
  );
  return {
    valid: true,
    modelCount: manifest.models.length,
    newMeshCount: manifest.createdMeshFiles.length,
    newTextureCount: manifest.textureFiles.length,
    textureSlotCount: manifest.textureBindings.length,
    residualOpenCount: 7,
  };
}

export function validateActiveInteriorMeshPackage(mesh) {
  requireCondition(
    mesh?.schema === CHARACTER_MESH_PACKAGE_SCHEMA
      && mesh?.format === CHARACTER_MESH_PACKAGE_FORMAT
      && mesh?.packageFormat === 'gayax-environment-mesh-v1',
    'mesh-package-format-mismatch',
    `${mesh?.id}:${mesh?.schema}/${mesh?.format}`,
  );
  const metadata = mesh.activeInteriorScatter;
  requireCondition(
    metadata?.workItem === RF_W065_WORK_ITEM
      && metadata?.independentPlayable === true
      && metadata?.modernScatterMember === false
      && metadata?.modernLocal === null
      && metadata?.generatedLandingPoints === 0
      && metadata?.empiricalTransformApplied === false
      && metadata?.empiricalOffsetApplied === false
      && metadata?.entitiesHiddenByW065 === 0
      && metadata?.entitiesClippedByW065 === 0
      && metadata?.staticOnly === true
      && metadata?.runtimeClaim === false
      && metadata?.normalizationPolicy === 'preserve-xz-bottom-y',
    'mesh-placement-policy-mismatch',
    `${mesh.id}:${JSON.stringify(metadata)}`,
  );
  requireCondition(
    metadata.sourceShapeVisibility?.length === mesh.summary.sourceShapes
      && metadata.sourceShapeVisibility.every((shape) => (
        shape.visibility === (shape.visibilityResult ?? 'visible')
        && shape.m_bAppCulled === ((shape.flags & 1) !== 0)
      ))
      && mesh.source?.renderVisibilityPolicy?.includes('m_bAppCulled')
      && mesh.source?.skippedVisibilityShapes === mesh.summary.skippedVisibilityShapes
      && mesh.lods?.[0]?.skippedVisibilityReasons,
    'static-culling-marker-mismatch',
    mesh.id,
  );
  requireCondition(
    mesh.lods?.length === 1
      && mesh.lods[0].primitives.length === mesh.summary.outputShapes
      && mesh.materials.length === mesh.lods[0].primitives.length,
    'mesh-primitive-count-mismatch',
    mesh.id,
  );
  let decodedPackage;
  try {
    decodedPackage = decodeCharacterModelPackage(mesh);
  } catch (error) {
    requireCondition(
      false,
      'mesh-geometry-buffer-invalid',
      `${mesh.id}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  for (let index = 0; index < decodedPackage.lods[0].primitives.length; index += 1) {
    const primitive = decodedPackage.lods[0].primitives[index];
    let geometrySummary;
    try {
      geometrySummary = validatePrimitiveGeometry(primitive, primitive.geometry);
    } catch (error) {
      requireCondition(
        false,
        'mesh-geometry-buffer-invalid',
        `${mesh.id}:${primitive.id}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    requireCondition(
      geometrySummary.vertexCount === primitive.vertexCount
        && geometrySummary.triangleCount === primitive.triangleCount
        && geometrySummary.vertexCount === primitive.sourceVertexCount
        && geometrySummary.triangleCount === primitive.sourceTriangleCount,
      'mesh-geometry-count-mismatch',
      `${mesh.id}:${primitive.id}`,
    );
  }
  const slots = mesh.lods.flatMap((lod) =>
    lod.primitives.map((primitive) => ({
      primitive,
      material: mesh.materials.find(
        (material) => material.id === primitive.materialId,
      ),
    })));
  const baseCount = slots.filter(({ primitive }) =>
    primitive.textureSlots?.some((slot) => slot.slot === 'base')).length;
  const darkCount = slots.filter(({ primitive }) =>
    primitive.textureSlots?.some((slot) => slot.slot === 'dark')).length;
  const secondaryUvCount = slots.filter(({ primitive }) => (
    primitive.secondaryUvSet?.slot === 'dark'
    && primitive.secondaryUvSet?.uvSetIndex === 1
    && primitive.secondaryUvSet?.encoding === 'base64-float32-le'
    && primitive.secondaryUvSet?.vertexCount === primitive.vertexCount
    && primitive.secondaryUvSet?.byteLength
      === primitive.secondaryUvSet?.vertexCount * 8
    && sha256(
      Buffer.from(primitive.secondaryUvSet.data, 'base64'),
    ) === primitive.secondaryUvSet.sha256
  )).length;
  requireCondition(
    baseCount === slots.length
      && darkCount === secondaryUvCount
      && mesh.summary.textureCount === mesh.textures.length
      && mesh.summary.baseTextureCount === baseCount
      && mesh.summary.darkTextureCount === darkCount
      && mesh.summary.secondaryUvSetCount === secondaryUvCount
      && slots.every(({ primitive, material }) => (
        material
        && deepEqualJson(
          primitive.textureSlots,
          material.textureSlots,
        )
        && primitive.texture?.fileName
          === primitive.textureSlots.find(
            (slot) => slot.slot === 'base',
          )?.fileName
      )),
    'texture-slot-contract-mismatch',
    mesh.id,
  );
  requireCondition(
    mesh.activeInteriorScatter.runtimeBoundaries?.length === 7
      && mesh.activeInteriorScatter.runtimeBoundaries.every(
        (row) => row.status === 'open',
      )
      && mesh.activeInteriorScatter.darkSlotResultClaimed === false,
    'runtime-closure-claim-forbidden',
    mesh.id,
  );
  return {
    valid: true,
    id: mesh.id,
    sourceShapes: mesh.summary.sourceShapes,
    outputShapes: mesh.summary.outputShapes,
    skippedVisibilityShapes: mesh.summary.skippedVisibilityShapes,
    vertices: mesh.summary.vertexCount,
    triangles: mesh.summary.triangleCount,
    baseCount,
    darkCount,
    secondaryUvCount,
  };
}

export const RF_W065_PATHS = Object.freeze({
  projectRoot,
  importsRoot: path.join(projectRoot, 'gayax-web', 'imports'),
  outputRoot: path.join(
    projectRoot,
    'gayax-web',
    'imports',
    'gayax-active-interior-scatter',
  ),
});
