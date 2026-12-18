#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { readLegacyTableBuffers } from './legacy-mysql.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const ROUND = Object.freeze({
  date: '2026-12-19',
  round: 96,
  evidenceId: 'E138',
  issue: 100,
  routeKey: 'RR-06+RR-07+RR-16',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-16']),
  title: 'E138 Portal→Event、CreateLocID 与 499↔410 静态范围闭环',
  status: 'static-scope-closure-complete-runtime-open',
  timestamp: '2026-12-19T00:00:00.000Z',
});

export const EVIDENCE_SCHEMA =
  'gayax-e138-portal-event-create-location-closure-evidence-v1';
export const CONTRACT_SCHEMA =
  'gayax-e138-portal-event-create-location-closure-contract-v1';
export const MANIFEST_SCHEMA =
  'gayax-e138-portal-event-create-location-closure-manifest-v1';

export const MANIFEST_NAME = 'manifest.json';
export const EVIDENCE_NAME = 'original-evidence.json';
export const CONTRACT_NAME = 'closure-contract.json';
export const MARKDOWN_NAME = 'closure-contract.md';
export const ARTIFACT_NAMES = Object.freeze([
  MANIFEST_NAME,
  EVIDENCE_NAME,
  CONTRACT_NAME,
  MARKDOWN_NAME,
].sort());
export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e138-portal-event-create-location-closure';
export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e138-portal-event-create-location-closure',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e138-portal-event-create-location-closure.mjs';
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-96-RR-06-RR-07-RR-16-E138-Portal-Event-CreateLocID与active-only投影静态闭环.md';
export const STATIC_ONLY_PHRASE = '仅静态闭环，不是 live 1:1';

const ZONED_EXTRACTION_PATH = process.env.GAYAX_E138_ZONED
  || path.join(
    os.tmpdir(),
    'gayax-re',
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
    'zoned',
  );

const CANONICAL_INPUT_SPECS = Object.freeze([
  {
    key: 'zoned',
    role: 'canonical-server-elf32-zoned',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: ZONED_EXTRACTION_PATH,
    pin: {
      bytes: 3_380_823,
      sha256:
        '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    },
  },
  {
    key: 'clientBin',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'gayax.bin',
    ),
    pin: {
      bytes: 4_337_664,
      sha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    },
  },
  {
    key: 'clientIni',
    role: 'canonical-client-ini',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
    filePath: path.join(
      repoRoot,
      'Gayax辉煌客户端',
      'Gayax辉煌客户端',
      'gayax.ini',
    ),
    pin: {
      bytes: 4_371,
      sha256:
        '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
    },
  },
  {
    key: 'portalFrm',
    role: 'portal-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.frm',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'Portal.frm',
    ),
    pin: {
      bytes: 8_768,
      sha256:
        '6d677fc7e64340df1ebbcc77115cf753cd3f7e26154a1b62c867e9323a0637bf',
    },
  },
  {
    key: 'portalMyd',
    role: 'portal-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.MYD',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'Portal.MYD',
    ),
    pin: {
      bytes: 1_302,
      sha256:
        '01af9350bea75f334620416bfc3a6000e74d81ea08b0c3120da18f2e24527794',
    },
  },
  {
    key: 'zoneDataFrm',
    role: 'zonedata-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoneData.frm',
    ),
    pin: {
      bytes: 9_409,
      sha256:
        '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
    },
  },
  {
    key: 'zoneDataMyd',
    role: 'zonedata-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    filePath: path.join(
      projectRoot,
      'imports',
      'gayax-server',
      'mysql',
      'NewWorld',
      'ZoneData.MYD',
    ),
    pin: {
      bytes: 18_755,
      sha256:
        '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
    },
  },
  {
    key: 'activeZoneList',
    role: 'archived-server-active-zone-list',
    logicalPath: 'gayax-web/imports/gayax-server/zone_list/test',
    filePath: path.join(projectRoot, 'imports', 'gayax-server', 'zone_list', 'test'),
    pin: {
      bytes: 93,
      sha256:
        'edd2c7951c0b5f608edbd3551dc86e5878e6edeef0c52f01ba2fad1e01ec3cc3',
    },
  },
  {
    key: 'characterInit',
    role: 'workspace-create-location-archive',
    logicalPath: 'gayax-web/imports/gayax-character-init.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-character-init.json'),
    pin: {
      bytes: 1_292_677,
      sha256:
        '16ef3c6f3bb8a9087df4a6f78f88af7a828b6160d28b195e108eb3d08bab35f6',
    },
  },
  {
    key: 'contentJson',
    role: 'workspace-content-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    pin: {
      bytes: 31_018_491,
      sha256:
        'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
    },
  },
  {
    key: 'e94EventContract',
    role: 'frozen-e94-event-contract',
    logicalPath:
      'gayax-web/output/reverse-e94-dynamic-scene-doors/event-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e94-dynamic-scene-doors',
      'event-contract.json',
    ),
    pin: {
      bytes: 25_964,
      sha256:
        'be254dfba68bfb8ecc0738139082658fc733df1698f162aaff054b8a6fcfdf39',
    },
  },
  {
    key: 'e94Report',
    role: 'frozen-e94-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-42-RR-07-U09-E94-动态对象门机关LinkMob与事件队列逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-42-RR-07-U09-E94-动态对象门机关LinkMob与事件队列逆向.md',
    ),
    pin: {
      bytes: 33_037,
      sha256:
        'fd28c91db2c245a8cf8dda8464623ad81fd9e13772b5da568f9eb9f31b89b63b',
    },
  },
  {
    key: 'e134Evidence',
    role: 'frozen-e134-original-evidence',
    logicalPath:
      'gayax-web/output/reverse-e134-portal-tickets-combined/original-evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e134-portal-tickets-combined',
      'original-evidence.json',
    ),
    pin: {
      bytes: 309_825,
      sha256:
        '15a7637cd1b7853a93f5a52718478e3c5c5f7bc5a3f81a1608840a4a60b5a475',
    },
  },
  {
    key: 'e134Contract',
    role: 'frozen-e134-contract',
    logicalPath:
      'gayax-web/output/reverse-e134-portal-tickets-combined/portal-tickets-combined-contract.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e134-portal-tickets-combined',
      'portal-tickets-combined-contract.json',
    ),
    pin: {
      bytes: 57_242,
      sha256:
        '4b21080714f2f9256fc2f048fa111a6f3b0dc519b07217e2c2a5f69d9ef944c7',
    },
  },
]);

const WORKSPACE_INPUT_SPECS = Object.freeze([
  {
    key: 'mapZoneAuthority',
    role: 'current-web-active-zone-and-portal-authority',
    logicalPath: 'gayax-web/src/map-zone-authority.js',
    filePath: path.join(projectRoot, 'src', 'map-zone-authority.js'),
  },
  {
    key: 'travelNetwork',
    role: 'current-web-combined-zone-travel-edge',
    logicalPath: 'gayax-web/src/travel-network.js',
    filePath: path.join(projectRoot, 'src', 'travel-network.js'),
  },
  {
    key: 'worlds',
    role: 'current-web-world-transition-geometry',
    logicalPath: 'gayax-web/src/worlds.js',
    filePath: path.join(projectRoot, 'src', 'worlds.js'),
  },
  {
    key: 'legacyMysql',
    role: 'current-mysql-frm-myd-reader',
    logicalPath: 'gayax-web/scripts/legacy-mysql.js',
    filePath: scriptPath.replace(
      'verify-e138-portal-event-create-location-closure.mjs',
      'legacy-mysql.js',
    ),
  },
]);

export const ZONED_FUNCTION_SPECS = Object.freeze([
  {
    id: 'heartbeat',
    name: 'heartbeat',
    address: 0x080632b0,
    size: 419,
    sha256: 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa',
  },
  {
    id: 'get_current_pulse',
    name: 'get_current_pulse',
    address: 0x08063940,
    size: 17,
    sha256: '641fbf5a7dde9d6d7a40d49576f79c71f79856be6033ff8717faa6d96d228e49',
  },
  {
    id: 'perform_eventcheck',
    name: 'perform_eventcheck',
    address: 0x08115394,
    size: 98,
    sha256: '8fd64d00d692c1f6398952b3fe7247104525d46c48ae21b8857411bf2849ed38',
  },
  {
    id: 'delete_eventmsg',
    name: 'delete_eventmsg',
    address: 0x081128e0,
    size: 147,
    sha256: '801f6eacaaa99c027c37ca6ac6926dc67dc781f0a833ff198689519a3394ba34',
  },
  {
    id: 'do_event_process',
    name: 'do_event_process',
    address: 0x081151fc,
    size: 408,
    sha256: 'd7b0539b9bdb01e1ab93e82e79f9183739ba773576c30951549fae875f511955',
  },
  {
    id: 'do_event_teleport',
    name: 'do_event_teleport',
    address: 0x08114894,
    size: 559,
    sha256: 'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff',
  },
  {
    id: 'do_event_gate',
    name: 'do_event_gate',
    address: 0x08114ac4,
    size: 264,
    sha256: 'c6b44af77234ec0ff533c84d945bd8fd16c827490985158fcdc86262fa91e39a',
  },
  {
    id: 'do_event_evacuation',
    name: 'do_event_evacuation',
    address: 0x08114bcc,
    size: 598,
    sha256: 'fd3dd702b4f293822505d49acec8deffd8860ecf899803d5121d1a663d010e96',
  },
  {
    id: 'do_event_summonhero',
    name: 'do_event_summonhero',
    address: 0x08114e24,
    size: 336,
    sha256: '19aaa7a2abf7c31fba4e1b100b6ac4a55499eab77af5553d04aa39cfa92e4943',
  },
  {
    id: 'make_eventmsg',
    name: 'make_eventmsg',
    address: 0x08112754,
    size: 196,
    sha256: 'd5382d861c86d907fcf55ede9b10202020acde5a62ce3e2aa34fbc1e565f9954',
  },
  {
    id: 'send_eventmsg',
    name: 'send_eventmsg',
    address: 0x08112818,
    size: 200,
    sha256: 'cfa75694bea9e36ed12675fa17ed1dc4fe205185805996b44a24cf3b9c5fda3b',
  },
  {
    id: 'process_player_zoneid_area',
    name: 'process_player_zoneid_area',
    address: 0x080ebc60,
    size: 110,
    sha256: '973b6271cbac5f5f9fab7d8e26c0d237d932f0a39d3c6bc3c3a50a738b6f3afa',
  },
  {
    id: 'do_direct_effect',
    name: 'do_direct_effect',
    address: 0x080eeab0,
    size: 1296,
    sha256: 'c84fde9c54cc1999e3689a5ee776c6693f925888daa354f6e76a8826ce360149',
  },
  {
    id: 'do_direct_effect_teleport',
    name: 'do_direct_effect_teleport',
    address: 0x080ebcd0,
    size: 275,
    sha256: '72166f8d01e698c4a72a705769244886e59cfcce406140064bbaa4b927354f54',
  },
  {
    id: 'do_direct_effect_gate',
    name: 'do_direct_effect_gate',
    address: 0x080ebde4,
    size: 216,
    sha256: 'a75b70739984b87aee7a51bbb6986410cda75df2efd9cf72f810d4b514d3c0ca',
  },
  {
    id: 'do_direct_effect_translocate',
    name: 'do_direct_effect_translocate',
    address: 0x080ebebc,
    size: 417,
    sha256: 'cea3f6c8646aad23e90666ae75f1aaa8c8ff036d0ad7038e8bab1a71b9b7de5d',
  },
  {
    id: 'do_direct_effect_evacuation',
    name: 'do_direct_effect_evacuation',
    address: 0x080ec688,
    size: 172,
    sha256: 'a5356145e9543041f39701779e7757fec91549bd87135f2b072e428f07dc656f',
  },
  {
    id: 'do_direct_effect_summonhero',
    name: 'do_direct_effect_summonhero',
    address: 0x080ec55c,
    size: 298,
    sha256: 'ef9732e9ecfd0e22f546a9ba421c7ca6c7ce11364fbd07f595bef2ae32f11dde',
  },
  {
    id: 'DoUpReplyTransLocate',
    name: 'DoUpReplyTransLocate',
    address: 0x080ef274,
    size: 290,
    sha256: 'b5b071a78c605920ce184e623ba7bba88f43607f1fb39ad79663c1f05c2c6d3d',
  },
  {
    id: 'DoUpReplySummonHero',
    name: 'DoUpReplySummonHero',
    address: 0x080ef398,
    size: 187,
    sha256: 'ca056013bb3f54b096fc0097c248dd27ed37167597775768a481ae5f316305fa',
  },
  {
    id: 'DoQueryTransLocate',
    name: 'DoQueryTransLocate',
    address: 0x080ef4e4,
    size: 141,
    sha256: '926386bbae19f9870928c2a3fa983fbd32f74cbe434fdf8248048a80f41c61ff',
  },
  {
    id: 'DoQuerySummonHero',
    name: 'DoQuerySummonHero',
    address: 0x080ef574,
    size: 141,
    sha256: '7fbb2ef9d378e1d1ac5b0d4dff2d22543ed83da8214bd198b19a20da7d47d5fc',
  },
  {
    id: 'cast_art',
    name: 'cast_art',
    address: 0x0809fc54,
    size: 1665,
    sha256: '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906',
  },
  {
    id: 'do_event_effect',
    name: 'do_event_effect',
    address: 0x08113bec,
    size: 323,
    sha256: '17c30960ac1c8ecb8be8b22fc2aff83f921ed9b5a8920436dbeafdb5798da06f',
  },
  {
    id: 'find_spawn_skey',
    name: 'find_spawn_skey',
    address: 0x0808858c,
    size: 63,
    sha256: '6304b88e344d60adea3197f98088afaa519fc5e316c160fb1726e6469d1f65d6',
  },
  {
    id: 'find_portal',
    name: 'find_portal',
    address: 0x080e6c24,
    size: 159,
    sha256: 'b06c680c78b938da08a8040da86c125c0e1e108f771c4690c9213608923ff420',
  },
  {
    id: 'do_spawn_enter_newzone',
    name: 'do_spawn_enter_newzone',
    address: 0x0809298c,
    size: 532,
    sha256: 'bdb7a2121da55d6ff005f8e5a0ee6311fa46aba0e437f24479ddaac58dfd19e7',
  },
  {
    id: 'locate_player_zoneid_area',
    name: 'locate_player_zoneid_area',
    address: 0x081146e0,
    size: 433,
    sha256: 'ffa454a8920f7da2ff6ee891c42a14dd381e163fee2d776d56416461f217bb11',
  },
  {
    id: 'process_up_create_char',
    name: 'process_up_create_char',
    address: 0x080e114c,
    size: 1143,
    sha256: 'dd980642196852ce8ccf6c424f70d55048d3209f5111940ea049f060b91883b0',
  },
  {
    id: 'set_default_location',
    name: 'set_default_location',
    address: 0x080768e0,
    size: 500,
    sha256: '5f2ab5bfa5be9ba431e7a49d0bc1227891bd46a4ba123afbd81cdc54eaca327c',
  },
  {
    id: 'get_player_split_zoneid',
    name: 'get_player_split_zoneid',
    address: 0x080e6d84,
    size: 299,
    sha256: '5cb7d0b2402dc7035d56141f213986249b7f897e6a7cefed7b874b5128ade8ea',
  },
  {
    id: 'is_combined_zone',
    name: 'is_combined_zone',
    address: 0x080e6d34,
    size: 79,
    sha256: '5c08b29f4cfc6de594c6184133d08a19bbc6fcccf7644a53898106ae72c19351',
  },
  {
    id: 'find_spawn',
    name: 'find_spawn',
    address: 0x08088454,
    size: 55,
    sha256: 'f61be3a20fd0e0149d22931c0284208693e55aad3a42f11023cae1a099e03afe',
  },
  {
    id: 'gsend_up_leave_zone',
    name: 'gsend_up_leave_zone',
    address: 0x080705ec,
    size: 76,
    sha256: '4f1355521a8f2877f7d89d2de80745fac4c326bc4e5475ff8fdbc28c603bbcb4',
  },
]);

export const CLIENT_FUNCTION_SPECS = Object.freeze([
  {
    id: 'FUN_0043af10',
    name: 'FUN_0043af10',
    address: 0x0043af10,
    size: 248,
    sha256: 'cf3caa235c51c793696c0087d57e07007b0a3490a988abb5f3322c6ddf7364ad',
  },
  {
    id: 'FUN_0043b490',
    name: 'FUN_0043b490',
    address: 0x0043b490,
    size: 149,
    sha256: '178bdb0a64910248b59304c93da57805147354483fff1509ce7853fc38618b96',
  },
  {
    id: 'FUN_0043b530',
    name: 'FUN_0043b530',
    address: 0x0043b530,
    size: 176,
    sha256: 'ee65c95ae1ae7a5ccd43e1317fd0d205f5c594b7c97449aee8836fab4f30dd41',
  },
  {
    id: 'FUN_0043b5e0',
    name: 'FUN_0043b5e0',
    address: 0x0043b5e0,
    size: 237,
    sha256: 'd66972ec3d85f2444380a553171683682d00004dedee1d98c0589128e108011c',
  },
  {
    id: 'FUN_0043f9d0',
    name: 'FUN_0043f9d0',
    address: 0x0043f9d0,
    size: 157,
    sha256: '0baef541addbead540fa42a598aae4bdf715e6bc4021197e8c33c5297e2ad0d4',
  },
  {
    id: 'FUN_0043fa90',
    name: 'FUN_0043fa90',
    address: 0x0043fa90,
    size: 848,
    sha256: '105631694ae90b5535945f20548422d4f2e9fbe2b7fa1bb50bb7496154bfdea0',
  },
  {
    id: 'FUN_00440460',
    name: 'FUN_00440460',
    address: 0x00440460,
    size: 419,
    sha256: 'b21a0f0c30debff18e5b839a9c7be2c943e08a83936552d996f4da9394d83a52',
  },
]);

const PORTAL_ANCHOR_IDS = Object.freeze([
  10101, 12001, 20101, 22001, 30101, 32001,
]);

const CREATE_LOCATION_SPECS = Object.freeze([
  {
    id: 1,
    legacyZoneId: 101,
    bits: ['c60c0800', '47281b9a', '00000000'],
    heading: 44,
    webZoneId: '199',
    webPortalId: 10101,
  },
  {
    id: 2,
    legacyZoneId: 102,
    bits: ['c4cbf99a', '47295300', '41766666'],
    heading: 221,
    webZoneId: null,
    webPortalId: null,
  },
  {
    id: 3,
    legacyZoneId: 201,
    bits: ['46644e00', '460eb59a', '4325b333'],
    heading: 248,
    webZoneId: '299',
    webPortalId: 20101,
  },
  {
    id: 4,
    legacyZoneId: 204,
    bits: ['44f5299a', '45e268cd', 'c3723333'],
    heading: 199,
    webZoneId: null,
    webPortalId: null,
  },
  {
    id: 5,
    legacyZoneId: 301,
    bits: ['46e13c00', '46a6fe00', '439c4000'],
    heading: 196,
    webZoneId: '399',
    webPortalId: 30101,
  },
]);

const COMBINED_ZONE_VECTOR_SPECS = Object.freeze([
  { id: 'V1', x: 12500, y: 27500, expectedOriginal: 410 },
  { id: 'V2', x: 10000, y: 25000, expectedOriginal: 400 },
  { id: 'V3', x: 10000, y: 25001, expectedOriginal: 403 },
  { id: 'V4', x: 10000, y: 28001, expectedOriginal: 410 },
  { id: 'V5', x: 15000, y: 27500, expectedOriginal: 407 },
  { id: 'V6', x: 15000, y: 27501, expectedOriginal: 410 },
]);

export const ZONED_CALL_CHAIN_SPECS = Object.freeze([
  {
    group: 'event-pump',
    caller: 'heartbeat',
    target: 'perform_eventcheck',
    site: 0x080633e3,
  },
  {
    group: 'event-pump',
    caller: 'perform_eventcheck',
    target: 'get_current_pulse',
    site: 0x081153a7,
  },
  {
    group: 'event-pump',
    caller: 'perform_eventcheck',
    target: 'do_event_process',
    site: 0x081153cd,
  },
  {
    group: 'event-pump',
    caller: 'perform_eventcheck',
    target: 'delete_eventmsg',
    site: 0x081153e4,
  },
  {
    group: 'event-dispatch',
    caller: 'do_event_process',
    target: 'do_event_effect',
    site: 0x081152a6,
    eventType: 0x07,
  },
  {
    group: 'event-dispatch',
    caller: 'do_event_process',
    target: 'do_event_teleport',
    site: 0x0811532a,
    eventType: 0x0e,
  },
  {
    group: 'event-dispatch',
    caller: 'do_event_process',
    target: 'do_event_gate',
    site: 0x0811533a,
    eventType: 0x0f,
  },
  {
    group: 'event-dispatch',
    caller: 'do_event_process',
    target: 'do_event_evacuation',
    site: 0x0811534a,
    eventType: 0x10,
  },
  {
    group: 'event-dispatch',
    caller: 'do_event_process',
    target: 'do_event_summonhero',
    site: 0x0811535a,
    eventType: 0x11,
  },
  {
    group: 'event-handler',
    caller: 'do_event_teleport',
    target: 'find_spawn',
    site: 0x081148a9,
  },
  {
    group: 'event-handler',
    caller: 'do_event_teleport',
    target: 'find_portal',
    site: 0x08114937,
  },
  {
    group: 'event-handler',
    caller: 'do_event_teleport',
    target: 'locate_player_zoneid_area',
    site: 0x08114a8c,
  },
  {
    group: 'event-handler',
    caller: 'do_event_teleport',
    target: 'gsend_up_leave_zone',
    site: 0x08114a9e,
  },
  {
    group: 'event-handler',
    caller: 'do_event_gate',
    target: 'find_spawn',
    site: 0x08114ad8,
  },
  {
    group: 'event-handler',
    caller: 'do_event_gate',
    target: 'locate_player_zoneid_area',
    site: 0x08114b9b,
  },
  {
    group: 'event-handler',
    caller: 'do_event_gate',
    target: 'gsend_up_leave_zone',
    site: 0x08114baf,
  },
  {
    group: 'event-handler',
    caller: 'do_event_evacuation',
    target: 'find_spawn',
    site: 0x08114be0,
  },
  {
    group: 'event-handler',
    caller: 'do_event_evacuation',
    target: 'locate_player_zoneid_area',
    site: 0x08114df1,
  },
  {
    group: 'event-handler',
    caller: 'do_event_evacuation',
    target: 'gsend_up_leave_zone',
    site: 0x08114e05,
  },
  {
    group: 'event-handler',
    caller: 'do_event_summonhero',
    target: 'find_spawn',
    site: 0x08114e38,
  },
  {
    group: 'event-handler',
    caller: 'do_event_summonhero',
    target: 'find_spawn',
    site: 0x08114eb4,
  },
  {
    group: 'event-handler',
    caller: 'do_event_summonhero',
    target: 'locate_player_zoneid_area',
    site: 0x08114f43,
  },
  {
    group: 'event-handler',
    caller: 'do_event_summonhero',
    target: 'gsend_up_leave_zone',
    site: 0x08114f57,
  },
  {
    group: 'event-queue',
    caller: 'make_eventmsg',
    target: 'get_current_pulse',
    site: 0x081127fe,
  },
  {
    group: 'event-queue',
    caller: 'process_player_zoneid_area',
    target: 'make_eventmsg',
    site: 0x080ebca8,
  },
  {
    group: 'event-queue',
    caller: 'process_player_zoneid_area',
    target: 'send_eventmsg',
    site: 0x080ebcc1,
  },
  {
    group: 'direct-effect-dispatch',
    caller: 'do_direct_effect',
    target: 'do_direct_effect_teleport',
    site: 0x080eeb26,
    directEffectType: 0x13,
  },
  {
    group: 'direct-effect-dispatch',
    caller: 'do_direct_effect',
    target: 'do_direct_effect_gate',
    site: 0x080eed26,
    directEffectType: 0x4c,
  },
  {
    group: 'direct-effect-dispatch',
    caller: 'do_direct_effect',
    target: 'do_direct_effect_translocate',
    site: 0x080eed46,
    directEffectType: 0x4d,
  },
  {
    group: 'direct-effect-dispatch',
    caller: 'do_direct_effect',
    target: 'do_direct_effect_evacuation',
    site: 0x080eed86,
    directEffectType: 0x56,
  },
  {
    group: 'direct-effect-dispatch',
    caller: 'do_direct_effect',
    target: 'do_direct_effect_summonhero',
    site: 0x080eeda6,
    directEffectType: 0x57,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_teleport',
    target: 'find_portal',
    site: 0x080ebd82,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_teleport',
    target: 'do_spawn_enter_newzone',
    site: 0x080ebdae,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_teleport',
    target: 'process_player_zoneid_area',
    site: 0x080ebdd9,
    eventType: 0x0e,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_gate',
    target: 'do_spawn_enter_newzone',
    site: 0x080ebe8a,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_gate',
    target: 'process_player_zoneid_area',
    site: 0x080ebeb2,
    eventType: 0x0f,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_translocate',
    target: 'find_portal',
    site: 0x080ebfbe,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_translocate',
    target: 'do_spawn_enter_newzone',
    site: 0x080ebff6,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_translocate',
    target: 'DoQueryTransLocate',
    site: 0x080ec045,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_evacuation',
    target: 'process_player_zoneid_area',
    site: 0x080ec72a,
    eventType: 0x10,
  },
  {
    group: 'direct-effect-queue',
    caller: 'do_direct_effect_summonhero',
    target: 'DoQuerySummonHero',
    site: 0x080ec66d,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplyTransLocate',
    target: 'find_spawn_skey',
    site: 0x080ef285,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplyTransLocate',
    target: 'find_portal',
    site: 0x080ef300,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplyTransLocate',
    target: 'process_player_zoneid_area',
    site: 0x080ef33c,
    eventType: 0x0e,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplyTransLocate',
    target: 'do_spawn_enter_newzone',
    site: 0x080ef357,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplyTransLocate',
    target: 'process_player_zoneid_area',
    site: 0x080ef37f,
    eventType: 0x0e,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplySummonHero',
    target: 'find_spawn_skey',
    site: 0x080ef3a9,
  },
  {
    group: 'reply-queue',
    caller: 'DoUpReplySummonHero',
    target: 'process_player_zoneid_area',
    site: 0x080ef439,
    eventType: 0x11,
  },
  {
    group: 'upstream-effect',
    caller: 'cast_art',
    target: 'do_direct_effect',
    site: 0x080a024e,
  },
  {
    group: 'upstream-effect',
    caller: 'do_event_effect',
    target: 'do_direct_effect',
    site: 0x08113d01,
  },
  {
    group: 'reply-entry',
    caller: 'interpret_single',
    target: 'DoUpReplyTransLocate',
    site: 0x0806a7b1,
  },
  {
    group: 'reply-entry',
    caller: 'interpret_single',
    target: 'DoUpReplySummonHero',
    site: 0x0806a7f9,
  },
  {
    group: 'create-character-entry',
    caller: 'DoUpCreateChar',
    target: 'process_up_create_char',
    site: 0x080e10fd,
  },
  {
    group: 'create-character-entry',
    caller: 'DoUpCreateChar2',
    target: 'process_up_create_char',
    site: 0x080e1140,
  },
  {
    group: 'create-character',
    caller: 'process_up_create_char',
    target: 'set_default_location',
    site: 0x080e147c,
  },
]);

const CLIENT_ANCHOR_SPECS = Object.freeze([
  {
    id: 'FUN_0043af10.configGate',
    functionId: 'FUN_0043af10',
    address: 0x0043af4f,
    bytes:
      'a19cb9830085c074108b504485d20f95c084c00f8584000000',
  },
  {
    id: 'FUN_0043af10.controlMap',
    functionId: 'FUN_0043af10',
    address: 0x0043af69,
    bytes:
      'b822000000568944240c89442410b8250000005789442418c744241c2400000089442420',
  },
  {
    id: 'FUN_0043af10.hiddenIndexes',
    functionId: 'FUN_0043af10',
    address: 0x0043af97,
    bytes: '83ff02744483ff04743f',
  },
  {
    id: 'FUN_0043af10.clearEnableBit',
    functionId: 'FUN_0043af10',
    address: 0x0043afc1,
    bytes: '83e1fe',
  },
  {
    id: 'FUN_0043af10.callClearEnable',
    functionId: 'FUN_0043af10',
    address: 0x0043afcb,
    bytes: 'ff5264',
  },
  {
    id: 'FUN_0043af10.clearVisibleBit',
    functionId: 'FUN_0043af10',
    address: 0x0043afd3,
    bytes: '83e2f7',
  },
  {
    id: 'FUN_0043af10.callClearVisible',
    functionId: 'FUN_0043af10',
    address: 0x0043afdd,
    bytes: 'ff5064',
  },
  {
    id: 'FUN_0043af10.callRaceMap',
    functionId: 'FUN_0043af10',
    address: 0x0043aff0,
    bytes: 'e83b050000',
  },
  {
    id: 'FUN_0043af10.callSummary',
    functionId: 'FUN_0043af10',
    address: 0x0043affe,
    bytes: 'e8dd050000',
  },
  {
    id: 'FUN_0043b530.raceNormalizeAndJump',
    functionId: 'FUN_0043b530',
    address: 0x0043b546,
    bytes: '8b87680500004883f807567719ff2485bcb54300',
  },
  {
    id: 'FUN_0043b530.jumpTargetZero',
    functionId: 'FUN_0043b530',
    address: 0x0043b55a,
    bytes: '33f6eb12',
  },
  {
    id: 'FUN_0043b530.jumpTargetTwo',
    functionId: 'FUN_0043b530',
    address: 0x0043b55e,
    bytes: 'be02000000eb0b',
  },
  {
    id: 'FUN_0043b530.jumpTargetFour',
    functionId: 'FUN_0043b530',
    address: 0x0043b565,
    bytes: 'be04000000eb04',
  },
  {
    id: 'FUN_0043b530.callSelect',
    functionId: 'FUN_0043b530',
    address: 0x0043b597,
    bytes: 'e8f4feffff',
  },
  {
    id: 'FUN_0043b530.callSelectAfterGate',
    functionId: 'FUN_0043b530',
    address: 0x0043b5ac,
    bytes: 'e8dffeffff',
  },
  {
    id: 'FUN_0043f9d0.actionNormalizeAndJump',
    functionId: 'FUN_0043f9d0',
    address: 0x0043f9d0,
    bytes: '568bf18b4c24108d41ff83f8070f8786000000ff248570fa4300',
  },
  {
    id: 'FUN_0043f9d0.selectedIndexFormula',
    functionId: 'FUN_0043f9d0',
    address: 0x0043f9ea,
    bytes: '8d41fc508bce898628050000',
  },
  {
    id: 'FUN_0043f9d0.callSelect',
    functionId: 'FUN_0043f9d0',
    address: 0x0043f9f6,
    bytes: 'e895baffff',
  },
  {
    id: 'FUN_0043f9d0.callSummary',
    functionId: 'FUN_0043f9d0',
    address: 0x0043fa04,
    bytes: 'e8d7bbffff',
  },
  {
    id: 'FUN_0043f9d0.callCreateChar',
    functionId: 'FUN_0043f9d0',
    address: 0x0043fa46,
    bytes: 'e8150a0000',
  },
  {
    id: 'FUN_0043fa90.stateB',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd26,
    bytes: '83bb580600000b',
  },
  {
    id: 'FUN_0043fa90.control22',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd39,
    bytes: '6a22',
  },
  {
    id: 'FUN_0043fa90.control23',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd46,
    bytes: '6a23',
  },
  {
    id: 'FUN_0043fa90.control24',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd57,
    bytes: '6a24',
  },
  {
    id: 'FUN_0043fa90.control25',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd68,
    bytes: '6a25',
  },
  {
    id: 'FUN_0043fa90.control26',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd79,
    bytes: '6a26',
  },
  {
    id: 'FUN_0043fa90.control27',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd8a,
    bytes: '6a27',
  },
  {
    id: 'FUN_0043fa90.control28',
    functionId: 'FUN_0043fa90',
    address: 0x0043fd9b,
    bytes: '6a28',
  },
  {
    id: 'FUN_0043fa90.callDispatch',
    functionId: 'FUN_0043fa90',
    address: 0x0043fdd0,
    bytes: 'e8fbfbffff',
  },
  {
    id: 'FUN_00440460.readSelectedIndex',
    functionId: 'FUN_00440460',
    address: 0x0044049b,
    bytes: '668b9528050000',
  },
  {
    id: 'FUN_00440460.incrementCreateLocId',
    functionId: 'FUN_00440460',
    address: 0x004404c1,
    bytes: '6642',
  },
  {
    id: 'FUN_00440460.writeWireOffset12',
    functionId: 'FUN_00440460',
    address: 0x004404d9,
    bytes: '668954241e',
  },
  {
    id: 'FUN_00440460.wireHeader',
    functionId: 'FUN_00440460',
    address: 0x004405d2,
    bytes: '66c744240c8cb366c744240e5c0066c74424104183',
  },
  {
    id: 'FUN_00440460.sendLength',
    functionId: 'FUN_00440460',
    address: 0x004405ef,
    bytes: '6a60',
  },
]);

const ZONED_ANCHOR_SPECS = Object.freeze([
  {
    id: 'do_event_process.typeMinusOneDispatch',
    functionId: 'do_event_process',
    pattern:
      '8b45088b4008488945fc837dfc140f87770100008b55fc8b049500081608ffe0',
  },
  {
    id: 'make_eventmsg.allocate28',
    functionId: 'make_eventmsg',
    pattern: '83ec0c6a1ce86a75f3ff83c410',
  },
  {
    id: 'make_eventmsg.packParam4Param5',
    functionId: 'make_eventmsg',
    pattern: '8b4df00fb755f80fb745fac1e01009d0894110',
  },
  {
    id: 'make_eventmsg.packParam6Param7',
    functionId: 'make_eventmsg',
    pattern: '8b4df00fb755f40fb745f6c1e01009d0894114',
  },
  {
    id: 'make_eventmsg.duePulse',
    functionId: 'make_eventmsg',
    pattern: '03452489420c',
  },
  {
    id: 'send_eventmsg.dueOrdering',
    functionId: 'send_eventmsg',
    pattern: '8b400c3b420c7c12',
  },
  {
    id: 'send_eventmsg.nextLink',
    functionId: 'send_eventmsg',
    pattern: '8b40188945fc',
  },
  {
    id: 'perform_eventcheck.dueLeCurrentPulse',
    functionId: 'perform_eventcheck',
    pattern: '8b55f88b45fc3b420c7c2d',
  },
  {
    id: 'perform_eventcheck.captureNext',
    functionId: 'perform_eventcheck',
    pattern: '8b45f88b40188945f4',
  },
  {
    id: 'process_up_create_char.zeroInit',
    functionId: 'process_up_create_char',
    pattern: '6838f40000',
  },
  {
    id: 'process_up_create_char.packetOffset12',
    functionId: 'process_up_create_char',
    pattern: '8b450c0fb7401250',
  },
  {
    id: 'set_default_location.decrementAndBound',
    functionId: 'set_default_location',
    pattern: '8b450c488945fc837dfc040f876c010000',
  },
  {
    id: 'set_default_location.copyZone',
    functionId: 'set_default_location',
    pattern: '668b80e40b0000668982c0b90000',
  },
  {
    id: 'set_default_location.copyX',
    functionId: 'set_default_location',
    pattern: '8b80e80b00008982c4b90000',
  },
  {
    id: 'set_default_location.copyY',
    functionId: 'set_default_location',
    pattern: '8b80ec0b00008982c8b90000',
  },
  {
    id: 'set_default_location.copyZ',
    functionId: 'set_default_location',
    pattern: '8b80f00b00008982ccb90000',
  },
]);

const CALLER_CLOSURE_TARGETS = Object.freeze([
  'process_player_zoneid_area',
  'do_direct_effect',
  'perform_eventcheck',
  'do_event_process',
  'DoUpReplyTransLocate',
  'DoUpReplySummonHero',
  'process_up_create_char',
  'set_default_location',
]);

const EXPECTED_CALLERS = Object.freeze({
  process_player_zoneid_area: Object.freeze([
    { caller: 'do_direct_effect_teleport', site: 0x080ebdd9 },
    { caller: 'do_direct_effect_gate', site: 0x080ebeb2 },
    { caller: 'do_direct_effect_evacuation', site: 0x080ec72a },
    { caller: 'DoUpReplyTransLocate', site: 0x080ef33c },
    { caller: 'DoUpReplyTransLocate', site: 0x080ef37f },
    { caller: 'DoUpReplySummonHero', site: 0x080ef439 },
  ]),
  do_direct_effect: Object.freeze([
    { caller: 'cast_art', site: 0x080a024e },
    { caller: 'do_event_effect', site: 0x08113d01 },
  ]),
  perform_eventcheck: Object.freeze([
    { caller: 'heartbeat', site: 0x080633e3 },
  ]),
  do_event_process: Object.freeze([
    { caller: 'perform_eventcheck', site: 0x081153cd },
  ]),
  DoUpReplyTransLocate: Object.freeze([
    { caller: 'interpret_single', site: 0x0806a7b1 },
  ]),
  DoUpReplySummonHero: Object.freeze([
    { caller: 'interpret_single', site: 0x0806a7f9 },
  ]),
  process_up_create_char: Object.freeze([
    { caller: 'DoUpCreateChar', site: 0x080e10fd },
    { caller: 'DoUpCreateChar2', site: 0x080e1140 },
  ]),
  set_default_location: Object.freeze([
    { caller: 'process_up_create_char', site: 0x080e147c },
  ]),
});

const SOURCE_ANCHORS = Object.freeze([
  {
    id: 'source.activeZones',
    key: 'mapZoneAuthority',
    needle: 'export const ACTIVE_ZONE_IDS = Object.freeze([',
  },
  {
    id: 'source.activeOnlyFilter',
    key: 'mapZoneAuthority',
    needle: 'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
  },
  {
    id: 'source.resolveSplit',
    key: 'mapZoneAuthority',
    needle: 'export function resolveServerSplitZoneId(currentZoneId, x, y)',
  },
  {
    id: 'source.combinedBand',
    key: 'travelNetwork',
    needle: 'export const COMBINED_ZONE_EXIT_BAND = config.characterRadius;',
  },
  {
    id: 'source.combinedMappingEdge',
    key: 'travelNetwork',
    needle: 'function buildCombinedZoneMappingEdge()',
  },
  {
    id: 'source.combinedMappingBasis',
    key: 'travelNetwork',
    needle: "mappingBasis: 'combined-zone-membership',",
  },
  {
    id: 'source.exitBoxes',
    key: 'worlds',
    needle: 'function combinedZoneExitBoxes(world, band = COMBINED_ZONE_EXIT_BAND)',
  },
  {
    id: 'source.transitionAt',
    key: 'worlds',
    needle: 'export function findWorldTransitionAt(world, x, y)',
  },
]);

const READONLY_BOUNDARY = Object.freeze({
  mode: 'A/B-static-only',
  networkAllowed: false,
  runtimeProcessStarted: false,
  vmStarted: false,
  guiStarted: false,
  productCodeModified: false,
  sharedLedgerModified: false,
  gitModified: false,
  forbiddenWrites: Object.freeze([
    'gayax-web/scripts/verify-e134-portal-tickets-combined.mjs',
    'gayax-web/output/reverse-e134-portal-tickets-combined/**',
    'Gayax逆向知识库/06-分析轮次/2026-12-19-89-RR-06-RR-07-RR-16-E134-传送Portal票券与499-410组合区运行态合同.md',
    'gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs',
    'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/**',
    'gayax-web/output/reverse-e136-*/**',
    'Gayax逆向知识库/**/W026*',
    'Gayax逆向知识库/**/W027*',
    'Gayax逆向知识库/**/W029*',
    'gayax-web/data/**',
    'shared knowledge-base index/roadmap/CSV',
    '.git/**',
  ]),
  excludedInputs: Object.freeze([
    {
      path: 'gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs',
      reason: 'E138 不读取、不重算 E137  resolver 矩阵。',
    },
    {
      path:
        'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/resolver-divergence-matrix.json',
      reason: '47-center / 43-divergence 矩阵在 E138 中保持未读取、未复算。',
    },
  ]),
  e137MatrixRead: false,
  e137MatrixRecomputed: false,
  outputWriteScope: 'E138 four-file exact set plus standalone E138 report only',
});

const RESIDUALS = Object.freeze([
  {
    id: 'E138-R01',
    status: 'open',
    owner: 'RR-07/RR-06',
    detail:
      'Portal→eventmsg 的服务端静态派发链已闭合，但 Portal 场景视觉、动画、碰撞、在线触发时点以及 36 个 Web 门与具体技能/Event 数据绑定仍无运行态或逐门数据证据。',
  },
  {
    id: 'E138-R02',
    status: 'open',
    owner: 'RR-06/RR-16',
    detail:
      '客户端 UseAllZone 门控与服务端 CreateLocID 1..5 路径已静态闭合；旧 Zone 102/204 内容、CreateLocID 2/4 的 Web 消费与产品可玩性仍开放。',
  },
  {
    id: 'E138-R03',
    status: 'open',
    owner: 'RR-06',
    detail:
      '499↔410 的 original full-table 与 Web active-only 根因已由 6 个支撑向量解释；active-only 产品策略、显式组合区适配持续性与 E137 resolver 矩阵边界仍需单独决策，E138 不重算 E137。',
  },
  {
    id: 'E138-R04',
    status: 'open',
    owner: 'RR-16/RR-06/RR-07',
    detail:
      '未启动原客户端、zoned、数据库、GUI 或在线会话；SQLite/真实客户端/浏览器 UI 验证、抓包与运行态 1:1 仍未完成。',
  },
  {
    id: 'E138-R05',
    status: 'inherited-open',
    owner: 'RR-06/RR-07/RR-16',
    detail:
      '仅 E134-R04/R05/R06 的静态子范围闭合；上游运行态、产品策略、视觉/碰撞与 UI 可玩性残余保持 open。',
  },
  {
    id: 'E138-R06',
    status: 'open',
    owner: 'RR-07/RR-06',
    detail:
      'E94 的 Event.frm/MYD 为 39 B/行且 0 物理行，SpawnGroup.EventID 全为 0；门机关到周期 Event 表的数据绑定仍无证据，不等同于已闭合的 eventmsg 队列。',
  },
]);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function canonicalize(value) {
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

export function stableJson(value, spacing = 2) {
  return `${JSON.stringify(canonicalize(value), null, spacing)}\n`;
}

function jsonValue(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function normalizeNumber(value) {
  return Object.is(value, -0) ? 0 : value;
}

function sameArray(left, right) {
  return isDeepStrictEqual(left, right);
}

function sortedUniqueNumbers(values) {
  return [...new Set(values.map(Number))].sort((left, right) => left - right);
}

function lineNumberForNeedle(sourceText, needle) {
  const index = sourceText.indexOf(needle);
  if (index < 0) return null;
  return sourceText.slice(0, index).split('\n').length;
}

function createRecorder() {
  const entries = [];
  const ids = new Set();
  function check(id, area, description, actual, expected) {
    if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
    ids.add(id);
    const passed = isDeepStrictEqual(actual, expected);
    const entry = {
      id,
      area,
      description,
      actual: jsonValue(actual),
      expected: jsonValue(expected),
      passed,
    };
    entries.push(entry);
    if (!passed) {
      throw new Error(
        `assertion failed: ${id}; actual=${JSON.stringify(entry.actual)}; `
          + `expected=${JSON.stringify(entry.expected)}`,
      );
    }
    return actual;
  }
  return {
    entries,
    ids,
    check,
    summary() {
      return {
        assertions: entries.length,
        passedAssertions: entries.filter((entry) => entry.passed).length,
        failedAssertions: entries.filter((entry) => !entry.passed).length,
        uniqueAssertionIds: ids.size,
      };
    },
  };
}

function fileIdentity(buffer, logicalPath, role, extra = {}) {
  return {
    path: logicalPath,
    role,
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
    snapshotScope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
    ...extra,
  };
}

function parseElf32(buffer) {
  if (
    buffer.length < 52
    || buffer.subarray(0, 4).toString('hex') !== '7f454c46'
    || buffer[4] !== 1
    || buffer[5] !== 1
    || buffer.readUInt16LE(18) !== 3
  ) {
    throw new Error('expected little-endian ELF32 i386');
  }
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    programHeaders.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const nameSection = sections[sectionNameIndex];
  for (const section of sections) {
    const start = nameSection.fileOffset + section.nameOffset;
    section.name = buffer
      .subarray(start, buffer.indexOf(0, start))
      .toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  const symbolCount = Math.floor(symbolSection.size / symbolSection.entrySize);
  for (let index = 0; index < symbolCount; index += 1) {
    const offset =
      symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    const info = buffer.readUInt8(offset + 12);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if (!nameOffset || (info & 15) !== 2 || !value) continue;
    const nameStart = stringSection.fileOffset + nameOffset;
    const name = buffer
      .subarray(nameStart, buffer.indexOf(0, nameStart))
      .toString('latin1');
    if (name) symbols.push({ name, value, size });
  }
  function virtualAddressToFileOffset(address, size = 1) {
    const load = programHeaders.find((candidate) => (
      candidate.type === 1
      && address >= candidate.virtualAddress
      && address + size <= candidate.virtualAddress + candidate.fileSize
    ));
    if (!load) throw new Error(`ELF VA not file-backed: ${hex(address)}`);
    return load.fileOffset + (address - load.virtualAddress);
  }
  return {
    programHeaders,
    sections,
    symbols,
    symbolCount,
    virtualAddressToFileOffset,
    sectionByName: (name) => sections.find((section) => section.name === name),
  };
}

function parsePe32(buffer) {
  if (buffer.length < 0x100 || buffer.readUInt16LE(0) !== 0x5a4d) {
    throw new Error('not an MZ/PE executable');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('ascii') !== 'PE\0\0') {
    throw new Error('missing PE signature');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * 40;
    sections.push({
      name: buffer
        .subarray(offset, offset + 8)
        .toString('latin1')
        .replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  function virtualAddressToFileOffset(address, size = 1) {
    if (!Number.isSafeInteger(size) || size <= 0) {
      throw new Error(`invalid PE read size: ${size}`);
    }
    const rva = address - imageBase;
    const section = sections.find((candidate) => (
      rva >= candidate.virtualAddress
      && rva + size <= candidate.virtualAddress + candidate.rawSize
    ));
    if (!section) throw new Error(`PE VA not file-backed: ${hex(address)}`);
    const fileOffset = section.rawOffset + (rva - section.virtualAddress);
    if (fileOffset + size > buffer.length) {
      throw new Error(`PE file range out of bounds: ${hex(address)} + ${size}`);
    }
    return fileOffset;
  }
  function fileOffsetToVirtualAddress(fileOffset) {
    const section = sections.find((candidate) => (
      fileOffset >= candidate.rawOffset
      && fileOffset < candidate.rawOffset + candidate.rawSize
    ));
    if (!section) {
      throw new Error(`PE file offset not section-backed: ${hex(fileOffset)}`);
    }
    return (
      imageBase
      + section.virtualAddress
      + (fileOffset - section.rawOffset)
    );
  }
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    fileOffsetToVirtualAddress,
    virtualAddressToFileOffset,
  };
}

function decodeInstruction(buffer, position, imageBase) {
  const instructionStart = position;
  let cursor = position;
  let operandSize = 32;
  while (true) {
    const byte = buffer[cursor];
    if (byte === 0x66) {
      operandSize = 16;
      cursor += 1;
    } else if (
      [0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65, 0x67, 0xf0, 0xf2, 0xf3].includes(byte)
    ) {
      cursor += 1;
    } else {
      break;
    }
  }
  const opcode = buffer[cursor];
  cursor += 1;
  let mnemonic = '';
  let target = null;
  const skip = (bits = operandSize) => {
    cursor += bits / 8;
  };
  const decodeModRm = () => {
    const modRm = buffer[cursor];
    cursor += 1;
    const mode = modRm >> 6;
    const registerOrMemory = modRm & 7;
    if (mode === 3) return modRm >> 3;
    if (registerOrMemory === 4) {
      const sib = buffer[cursor];
      cursor += 1;
      if ((sib & 7) === 5 && mode === 0) cursor += 4;
    } else if (registerOrMemory === 5 && mode === 0) {
      cursor += 4;
    }
    if (mode === 1) cursor += 1;
    else if (mode === 2) cursor += 4;
    return modRm >> 3;
  };
  if (opcode === 0x0f) {
    const secondOpcode = buffer[cursor];
    cursor += 1;
    if (secondOpcode >= 0x80 && secondOpcode <= 0x8f) {
      const displacement = buffer.readInt32LE(cursor);
      cursor += 4;
      target = imageBase + cursor + displacement;
      mnemonic = 'jcc';
    } else if ([0x31, 0xa2, 0x05, 0x0b].includes(secondOpcode)) {
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else if ([0xb6, 0xb7, 0xbe, 0xbf].includes(secondOpcode)) {
      decodeModRm();
      mnemonic = secondOpcode >= 0xbe ? 'movsx' : 'movzx';
    } else if (secondOpcode === 0xaf) {
      decodeModRm();
      mnemonic = 'imul';
    } else if (
      (secondOpcode >= 0x40 && secondOpcode <= 0x4f)
      || (secondOpcode >= 0x90 && secondOpcode <= 0x9f)
      || secondOpcode === 0xa3
      || secondOpcode === 0xb3
      || secondOpcode === 0xab
    ) {
      decodeModRm();
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else if ([0xba, 0xc2, 0xc4, 0xc5, 0xc6].includes(secondOpcode)) {
      decodeModRm();
      skip(8);
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    } else {
      decodeModRm();
      mnemonic = `op0f${secondOpcode.toString(16)}`;
    }
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    skip();
    mnemonic = 'mov';
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    skip(8);
    mnemonic = 'mov';
  } else if (
    (opcode >= 0x40 && opcode <= 0x5f)
    || opcode === 0x90
    || (opcode >= 0x91 && opcode <= 0x97)
    || (opcode >= 0xf8 && opcode <= 0xfd)
    || [
      0x60, 0x61, 0x98, 0x99, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f, 0xc3, 0xc8, 0xc9,
      0xcb, 0xcc, 0xce, 0xcf,
    ].includes(opcode)
  ) {
    mnemonic = `op${opcode.toString(16)}`;
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    const displacement = (buffer[cursor] << 24) >> 24;
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jcc';
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    skip(8);
    mnemonic = 'arithmetic';
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
    skip();
    mnemonic = 'arithmetic';
  } else if (opcode <= 0x3b && (opcode & 7) < 6) {
    decodeModRm();
    mnemonic = 'arithmetic';
  } else if (opcode >= 0x80 && opcode <= 0x83) {
    decodeModRm();
    skip(opcode === 0x81 ? operandSize : 8);
    mnemonic = 'group1';
  } else if (opcode === 0x84 || opcode === 0x85) {
    decodeModRm();
    mnemonic = 'test';
  } else if (opcode === 0x86 || opcode === 0x87) {
    decodeModRm();
    mnemonic = 'xchg';
  } else if (opcode >= 0x88 && opcode <= 0x8b) {
    decodeModRm();
    mnemonic = 'mov';
  } else if (opcode === 0x8d) {
    decodeModRm();
    mnemonic = 'lea';
  } else if (opcode === 0x8f) {
    decodeModRm();
    mnemonic = 'pop';
  } else if (opcode === 0x68) {
    skip();
    mnemonic = 'push';
  } else if (opcode === 0x6a) {
    skip(8);
    mnemonic = 'push';
  } else if (opcode === 0x69) {
    decodeModRm();
    skip();
    mnemonic = 'imul';
  } else if (opcode === 0x6b) {
    decodeModRm();
    skip(8);
    mnemonic = 'imul';
  } else if (opcode === 0x63) {
    decodeModRm();
    mnemonic = 'arpl';
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    skip(32);
    mnemonic = 'mov';
  } else if (opcode === 0xa8 || opcode === 0xa9) {
    skip(opcode === 0xa8 ? 8 : operandSize);
    mnemonic = 'test';
  } else if (opcode >= 0xa4 && opcode <= 0xaf) {
    mnemonic = 'string';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    decodeModRm();
    skip(8);
    mnemonic = 'shift';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    decodeModRm();
    mnemonic = 'shift';
  } else if (opcode === 0xc6 || opcode === 0xc7) {
    decodeModRm();
    skip(opcode === 0xc6 ? 8 : operandSize);
    mnemonic = 'mov';
  } else if (opcode === 0xc2) {
    skip(16);
    mnemonic = 'ret';
  } else if (opcode === 0xcd) {
    skip(8);
    mnemonic = 'int';
  } else if (opcode === 0xe8 || opcode === 0xe9) {
    const displacement = buffer.readInt32LE(cursor);
    cursor += 4;
    target = imageBase + cursor + displacement;
    mnemonic = opcode === 0xe8 ? 'call' : 'jmp';
  } else if (opcode === 0xea) {
    skip(48);
    mnemonic = 'jmp';
  } else if (opcode === 0xeb) {
    const displacement = (buffer[cursor] << 24) >> 24;
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'jmp';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    const displacement = (buffer[cursor] << 24) >> 24;
    cursor += 1;
    target = imageBase + cursor + displacement;
    mnemonic = 'loop';
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const register = decodeModRm();
    if (register <= 1) skip(opcode === 0xf6 ? 8 : operandSize);
    mnemonic = 'unary';
  } else if (opcode === 0xfe || opcode === 0xff) {
    decodeModRm();
    mnemonic = 'group3';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    decodeModRm();
    mnemonic = 'x87';
  } else if (opcode <= 0x3f && (opcode & 7) >= 6) {
    mnemonic = `group${opcode.toString(16)}`;
  }
  if (!mnemonic) {
    return { length: 1, mnemonic: 'db', target: null };
  }
  return {
    length: Math.max(1, cursor - instructionStart),
    mnemonic,
    target,
  };
}

const ZONED_IMAGE_BASE = 0x0804_8000;

function uniqueFunctionSymbols(elf) {
  const byKey = new Map();
  for (const symbol of elf.symbols) {
    if (!symbol.size) continue;
    byKey.set(`${symbol.value}:${symbol.size}`, symbol);
  }
  return [...byKey.values()].sort((left, right) => (
    left.value - right.value || left.size - right.size
  ));
}

function findContainingSymbol(symbols, site) {
  let low = 0;
  let high = symbols.length - 1;
  let best = null;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (symbols[middle].value <= site) {
      best = symbols[middle];
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  if (best && site < best.value + best.size) return best;
  return null;
}

function scanAllCallsTo(elf, buffer, targetAddresses) {
  const targetSet = new Set(targetAddresses);
  const functions = uniqueFunctionSymbols(elf);
  const seen = new Set();
  const calls = [];
  for (const symbol of functions) {
    let position = elf.virtualAddressToFileOffset(symbol.value);
    const end = position + symbol.size;
    while (position < end) {
      const instruction = decodeInstruction(buffer, position, ZONED_IMAGE_BASE);
      const site = ZONED_IMAGE_BASE + position;
      const target = instruction.target >>> 0;
      if (
        instruction.mnemonic === 'call'
        && targetSet.has(target)
        && !seen.has(site)
      ) {
        seen.add(site);
        const caller = findContainingSymbol(functions, site);
        calls.push({
          site,
          siteHex: hex(site),
          callerName: caller?.name ?? null,
          callerAddressHex: caller ? hex(caller.value) : null,
          target: target >>> 0,
          targetAddressHex: hex(target),
          bytesHex: buffer
            .subarray(position, position + 5)
            .toString('hex'),
        });
      }
      position += Math.max(1, instruction.length);
    }
  }
  return calls.sort((left, right) => left.site - right.site);
}

function readDirectCall(buffer, elf, site) {
  const fileOffset = elf.virtualAddressToFileOffset(site, 5);
  const bytes = buffer.subarray(fileOffset, fileOffset + 5);
  const target = (site + 5 + bytes.readInt32LE(1)) >>> 0;
  return {
    siteHex: hex(site),
    fileOffset,
    bytesHex: bytes.toString('hex'),
    opcode: bytes[0],
    target,
    targetHex: hex(target),
  };
}

function anchorByAddress(buffer, pe, spec) {
  const fileOffset = pe.virtualAddressToFileOffset(
    spec.address,
    spec.bytes.length / 2,
  );
  const actual = buffer
    .subarray(fileOffset, fileOffset + spec.bytes.length / 2)
    .toString('hex');
  return {
    id: spec.id,
    functionId: spec.functionId,
    address: hex(spec.address),
    fileOffset,
    bytes: actual,
    matches: actual === spec.bytes,
  };
}

function anchorByPattern(buffer, elf, functionSpec, spec) {
  const fileOffset = elf.virtualAddressToFileOffset(
    functionSpec.address,
    functionSpec.size,
  );
  const span = buffer.subarray(
    fileOffset,
    fileOffset + functionSpec.size,
  );
  const needle = Buffer.from(spec.pattern, 'hex');
  const positions = [];
  let cursor = 0;
  while (cursor <= span.length - needle.length) {
    const found = span.indexOf(needle, cursor);
    if (found < 0) break;
    positions.push(found);
    cursor = found + 1;
  }
  return {
    id: spec.id,
    functionId: spec.functionId,
    expectedOccurrences: 1,
    actualOccurrences: positions.length,
    matches: positions.length === 1,
    offset: positions.length === 1 ? positions[0] : null,
    address: positions.length === 1
      ? hex(functionSpec.address + positions[0])
      : null,
    bytes: spec.pattern,
  };
}

function bitPatternToFloat(bits) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(Number.parseInt(bits, 16));
  return buffer.readFloatLE(0);
}

function normalizeZoneRow(row) {
  const zoneId = Number(row.ZoneID ?? row.zoneId);
  const bounds = row.bounds ?? {
    minX: Number(row.x_min ?? row.minX),
    minY: Number(row.y_min ?? row.minY),
    maxX: Number(row.x_max ?? row.maxX),
    maxY: Number(row.y_max ?? row.maxY),
  };
  return {
    zoneId,
    minX: Number(bounds.minX),
    minY: Number(bounds.minY),
    maxX: Number(bounds.maxX),
    maxY: Number(bounds.maxY),
  };
}

function rowContainsPoint(row, x, y) {
  const normalized = normalizeZoneRow(row);
  return (
    x >= normalized.minX
    && x <= normalized.maxX
    && y >= normalized.minY
    && y <= normalized.maxY
  );
}

export function resolveFullTableSplit(zoneRows, currentZoneId, x, y) {
  const current = Number(currentZoneId);
  const floor = current - (current % 100);
  const ordered = zoneRows
    .map(normalizeZoneRow)
    .sort((left, right) => left.zoneId - right.zoneId);
  for (const row of ordered) {
    if (row.zoneId >= current || row.zoneId < floor) continue;
    if (x >= row.minX && x <= row.maxX && y >= row.minY && y <= row.maxY) {
      return row.zoneId;
    }
  }
  return current;
}

export function resolveActiveOnlySplit(
  zoneRows,
  activeZoneIds,
  currentZoneId,
  x,
  y,
) {
  const activeSet = new Set(activeZoneIds.map(Number));
  const current = Number(currentZoneId);
  const floor = current - (current % 100);
  const ordered = zoneRows
    .map(normalizeZoneRow)
    .sort((left, right) => left.zoneId - right.zoneId);
  for (const row of ordered) {
    if (!activeSet.has(row.zoneId)) continue;
    if (row.zoneId >= current || row.zoneId < floor) continue;
    if (x >= row.minX && x <= row.maxX && y >= row.minY && y <= row.maxY) {
      return row.zoneId;
    }
  }
  return current;
}

export function buildCombinedZoneVectors(zoneRows, activeZoneIds) {
  const activeSet = new Set(activeZoneIds.map(Number));
  const normalizedRows = zoneRows
    .map(normalizeZoneRow)
    .sort((left, right) => left.zoneId - right.zoneId);
  return COMBINED_ZONE_VECTOR_SPECS.map((spec) => {
    const originalWinner = resolveFullTableSplit(
      normalizedRows,
      499,
      spec.x,
      spec.y,
    );
    const activeOnlyWinner = resolveActiveOnlySplit(
      normalizedRows,
      activeZoneIds,
      499,
      spec.x,
      spec.y,
    );
    const coveringPredecessors = normalizedRows.filter((row) => (
      row.zoneId < 499
      && row.zoneId >= 400
      && rowContainsPoint(row, spec.x, spec.y)
    ));
    const bypassedInactiveRows = coveringPredecessors.filter((row) => (
      !activeSet.has(row.zoneId) && row.zoneId < activeOnlyWinner
    ));
    return {
      id: spec.id,
      x: spec.x,
      y: spec.y,
      originalFullTableZoneId: originalWinner,
      activeOnlyZoneId: activeOnlyWinner,
      expectedOriginal: spec.expectedOriginal,
      coveringPredecessors: coveringPredecessors.map((row) => row.zoneId),
      bypassedInactiveRows: bypassedInactiveRows.map((row) => row.zoneId),
    };
  });
}

export function resolveRaceDefaultLocationIndex(race) {
  const numericRace = Number(race);
  if ([1, 4, 7].includes(numericRace)) return 0;
  if ([2, 5, 6].includes(numericRace)) return 2;
  if ([3, 8].includes(numericRace)) return 4;
  return -1;
}

export function applyRaceUseAllZoneBranch(selectedIndex, useAllZone) {
  const numericIndex = Number(selectedIndex);
  if (useAllZone) return numericIndex;
  if (numericIndex === 1) return 0;
  if (numericIndex === 3) return 4;
  return numericIndex;
}

export function resolveCreateLocationOptions({
  configLoaded = true,
  useAllZone = false,
} = {}) {
  const hideRestrictedOptions = !configLoaded || !useAllZone;
  return [0, 1, 2, 3, 4].map((selectedIndex) => ({
    selectedIndex,
    createLocationId: selectedIndex + 1,
    action: selectedIndex + 4,
    visible: hideRestrictedOptions
      ? selectedIndex !== 1 && selectedIndex !== 3
      : true,
  }));
}

export function resolveCreateLocationSelectedIndex(action) {
  const numericAction = Number(action);
  if (!Number.isInteger(numericAction) || numericAction < 4 || numericAction > 8) {
    return null;
  }
  return numericAction - 4;
}

export function deriveCreateLocId(selectedIndex) {
  const numericIndex = Number(selectedIndex);
  if (!Number.isInteger(numericIndex) || numericIndex < 0 || numericIndex > 4) {
    throw new RangeError(`selectedIndex out of range: ${selectedIndex}`);
  }
  return numericIndex + 1;
}

export function projectServerCreateCharacterLocation(
  createLocationId,
  archiveRows = null,
) {
  const numericId = Number(createLocationId);
  const spec = CREATE_LOCATION_SPECS.find((entry) => entry.id === numericId);
  if (!spec) {
    return {
      inputCreateLocId: numericId,
      normalizedIndex: null,
      matched: false,
      logOnly: true,
      copyApplied: false,
      player: {
        zoneId: 0,
        xBits: '00000000',
        yBits: '00000000',
        zBits: '00000000',
        heading: 0,
        headingCopiedFromDefaultLocation: false,
      },
    };
  }
  const archive = archiveRows
    ? archiveRows.find((entry) => Number(entry.id) === numericId) ?? null
    : null;
  return {
    inputCreateLocId: numericId,
    normalizedIndex: numericId - 1,
    matched: true,
    logOnly: false,
    copyApplied: true,
    archive: archive
      ? {
          zoneId: Number(archive.zoneId),
          x: archive.x,
          y: archive.y,
          z: archive.z,
          heading: Number(archive.heading),
        }
      : null,
    defaultLocationFields: {
      zoneId: spec.legacyZoneId,
      xBits: spec.bits[0],
      yBits: spec.bits[1],
      zBits: spec.bits[2],
      heading: spec.heading,
    },
    player: {
      zoneId: spec.legacyZoneId,
      xBits: spec.bits[0],
      yBits: spec.bits[1],
      zBits: spec.bits[2],
      heading: 0,
      headingCopiedFromDefaultLocation: false,
    },
  };
}

export function packEventMessage({
  actorId = 0,
  targetId = 0,
  type = 0,
  parameter4 = 0,
  parameter5 = 0,
  parameter6 = 0,
  parameter7 = 0,
  duePulse = 0,
} = {}) {
  const buffer = Buffer.alloc(0x1c);
  buffer.writeUInt32LE(Number(actorId) >>> 0, 0x00);
  buffer.writeUInt32LE(Number(targetId) >>> 0, 0x04);
  buffer.writeUInt32LE(Number(type) >>> 0, 0x08);
  buffer.writeInt32LE(Number(duePulse) | 0, 0x0c);
  const packedLow = (
    ((Number(parameter4) & 0xffff) << 16)
    | (Number(parameter5) & 0xffff)
  ) >>> 0;
  const packedHigh = (
    ((Number(parameter6) & 0xffff) << 16)
    | (Number(parameter7) & 0xffff)
  ) >>> 0;
  buffer.writeUInt32LE(packedLow, 0x10);
  buffer.writeUInt32LE(packedHigh, 0x14);
  buffer.writeUInt32LE(0, 0x18);
  return {
    bytes: buffer.length,
    buffer,
    fields: {
      actorId: buffer.readUInt32LE(0x00),
      targetId: buffer.readUInt32LE(0x04),
      type: buffer.readUInt32LE(0x08),
      duePulse: buffer.readInt32LE(0x0c),
      packedLow: buffer.readUInt32LE(0x10),
      packedHigh: buffer.readUInt32LE(0x14),
      next: buffer.readUInt32LE(0x18),
      parameter4High16: buffer.readUInt16LE(0x12),
      parameter5Low16: buffer.readUInt16LE(0x10),
      parameter6High16: buffer.readUInt16LE(0x16),
      parameter7Low16: buffer.readUInt16LE(0x14),
    },
  };
}

export function simulateEventMessageQueue(entries, currentPulse) {
  const nodes = entries.map((entry, index) => ({
    sequence: index,
    ...entry,
  }));
  const sorted = [...nodes].sort((left, right) => (
    Number(left.duePulse) - Number(right.duePulse)
    || left.sequence - right.sequence
  ));
  const due = sorted.filter((entry) => Number(entry.duePulse) <= Number(currentPulse));
  const remaining = sorted.filter((entry) => Number(entry.duePulse) > Number(currentPulse));
  return {
    processed: due.map(({ sequence, ...entry }) => entry),
    remaining: remaining.map(({ sequence, ...entry }) => entry),
  };
}

function sourceSnapshot(spec) {
  const buffer = fs.readFileSync(spec.filePath);
  const text = buffer.toString('utf8');
  return {
    buffer,
    text,
    meta: fileIdentity(buffer, spec.logicalPath, spec.role),
  };
}

export async function buildOriginalEvidence() {
  const recorder = createRecorder();
  const canonicalBuffers = new Map();
  const canonicalArtifacts = [];
  const inputByKey = new Map();
  for (const spec of CANONICAL_INPUT_SPECS) {
    const buffer = fs.readFileSync(spec.filePath);
    canonicalBuffers.set(spec.key, buffer);
    const artifact = fileIdentity(
      buffer,
      spec.logicalPath,
      spec.role,
      {
        inputKey: spec.key,
        pinned: {
          bytes: spec.pin.bytes,
          sha256: spec.pin.sha256,
        },
      },
    );
    canonicalArtifacts.push(artifact);
    inputByKey.set(spec.key, { buffer, artifact, spec });
    recorder.check(
      `evidence.input.${spec.key}.nonEmpty`,
      'inputs',
      `${spec.key} 非空`,
      buffer.length > 0,
      true,
    );
    recorder.check(
      `evidence.input.${spec.key}.bytes`,
      'inputs',
      `${spec.key} 字节数`,
      buffer.length,
      spec.pin.bytes,
    );
    recorder.check(
      `evidence.input.${spec.key}.sha256`,
      'inputs',
      `${spec.key} SHA-256`,
      artifact.sha256,
      spec.pin.sha256,
    );
  }

  const workspaceArtifacts = [];
  const workspaceByKey = new Map();
  for (const spec of WORKSPACE_INPUT_SPECS) {
    const snapshot = sourceSnapshot(spec);
    workspaceByKey.set(spec.key, snapshot);
    workspaceArtifacts.push(snapshot.meta);
    recorder.check(
      `evidence.workspace.${spec.key}.nonEmpty`,
      'workspace-inputs',
      `${spec.logicalPath} 非空`,
      snapshot.buffer.length > 0,
      true,
    );
  }

  const zoned = canonicalBuffers.get('zoned');
  const client = canonicalBuffers.get('clientBin');
  const clientIni = canonicalBuffers.get('clientIni');
  const zonedElf = parseElf32(zoned);
  const clientPe = parsePe32(client);
  recorder.check(
    'evidence.elf.header',
    'binary',
    'zoned ELF32 头',
    {
      magic: zoned.subarray(0, 4).toString('hex'),
      class: zoned[4],
      data: zoned[5],
      machine: zoned.readUInt16LE(18),
      loadSegmentCount: zonedElf.programHeaders.filter((header) => header.type === 1).length,
      symbolCount: zonedElf.symbolCount,
    },
    {
      magic: '7f454c46',
      class: 1,
      data: 1,
      machine: 3,
      loadSegmentCount: 2,
      symbolCount: zonedElf.symbolCount,
    },
  );
  recorder.check(
    'evidence.pe.header',
    'binary',
    '客户端 PE32 头',
    {
      peOffset: clientPe.peOffset,
      machine: hex(clientPe.machine),
      sectionCount: clientPe.sectionCount,
      optionalHeaderSize: clientPe.optionalHeaderSize,
      magic: hex(clientPe.magic),
      imageBase: hex(clientPe.imageBase),
    },
    {
      peOffset: 0x148,
      machine: '0x0000014c',
      sectionCount: 5,
      optionalHeaderSize: 224,
      magic: '0x0000010b',
      imageBase: '0x00400000',
    },
  );

  const zonedFunctions = [];
  const zonedFunctionByName = new Map();
  for (const spec of ZONED_FUNCTION_SPECS) {
    const matches = zonedElf.symbols.filter((symbol) => (
      symbol.name === spec.name
      && symbol.value === spec.address
      && symbol.size === spec.size
    ));
    recorder.check(
      `evidence.elf.symbol.${spec.id}`,
      'binary',
      `${spec.name} ELF symbol 唯一`,
      matches.length,
      1,
    );
    const fileOffset = zonedElf.virtualAddressToFileOffset(
      spec.address,
      spec.size,
    );
    const bytes = zoned.subarray(fileOffset, fileOffset + spec.size);
    const digest = sha256(bytes);
    recorder.check(
      `evidence.elf.function.${spec.id}.sha256`,
      'binary',
      `${spec.name} SHA-256`,
      digest,
      spec.sha256,
    );
    const record = {
      id: spec.id,
      name: spec.name,
      address: hex(spec.address),
      size: spec.size,
      fileOffset,
      sha256: digest,
      entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    };
    zonedFunctions.push(record);
    zonedFunctionByName.set(spec.name, { ...record, address: spec.address, bytes });
  }
  recorder.check(
    'evidence.elf.functionCount',
    'binary',
    'zoned 函数 pin 数量',
    zonedFunctions.length,
    ZONED_FUNCTION_SPECS.length,
  );

  const clientFunctions = [];
  const clientFunctionById = new Map();
  for (const spec of CLIENT_FUNCTION_SPECS) {
    const fileOffset = clientPe.virtualAddressToFileOffset(
      spec.address,
      spec.size,
    );
    const bytes = client.subarray(fileOffset, fileOffset + spec.size);
    const digest = sha256(bytes);
    recorder.check(
      `evidence.pe.function.${spec.id}.sha256`,
      'binary',
      `${spec.name} SHA-256`,
      digest,
      spec.sha256,
    );
    const record = {
      id: spec.id,
      name: spec.name,
      address: hex(spec.address),
      size: spec.size,
      fileOffset,
      sha256: digest,
      entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    };
    clientFunctions.push(record);
    clientFunctionById.set(spec.id, {
      ...record,
      address: spec.address,
      bytes,
    });
  }
  const prefixFunction = clientFunctionById.get('FUN_0043f9d0');
  const prefixBytes = prefixFunction.bytes.subarray(0, 155);
  const prefixDigest = sha256(prefixBytes);
  recorder.check(
    'evidence.pe.FUN_0043f9d0.e134Prefix155.sha256',
    'binary',
    'E134 155 B 前缀保持可复算',
    prefixDigest,
    'da315189ec805c42d6a1618c7ac6f114e6452e2c6669198984cbf93835e95ef0',
  );
  recorder.check(
    'evidence.pe.FUN_0043f9d0.fullEndsWithRetImm12',
    'binary',
    '完整 157 B 以 ret 0x000c 结束',
    prefixFunction.bytes.subarray(154).toString('hex'),
    'c20c00',
  );

  const clientAnchors = CLIENT_ANCHOR_SPECS.map((spec) => (
    anchorByAddress(client, clientPe, spec)
  ));
  const zonedAnchors = ZONED_ANCHOR_SPECS.map((spec) => (
    anchorByPattern(
      zoned,
      zonedElf,
      ZONED_FUNCTION_SPECS.find((entry) => entry.id === spec.functionId),
      spec,
    )
  ));
  for (const anchor of [...clientAnchors, ...zonedAnchors]) {
    recorder.check(
      `evidence.anchor.${anchor.id}`,
      'binary',
      `锚点 ${anchor.id}`,
      anchor.matches,
      true,
    );
  }

  const callChainEdges = ZONED_CALL_CHAIN_SPECS.map((spec) => {
    const callerSpec = zonedFunctionByName.get(spec.caller);
    const targetSpec = zonedFunctionByName.get(spec.target);
    const callerFromSymbol = zonedElf.symbols.find(
      (symbol) => (
        symbol.name === spec.caller
        && spec.site >= symbol.value
        && spec.site < symbol.value + symbol.size
      ),
    );
    const targetFromSymbol = zonedElf.symbols.find(
      (symbol) => symbol.name === spec.target,
    );
    const call = readDirectCall(zoned, zonedElf, spec.site);
    const targetAddress = targetFromSymbol?.value;
    if (targetAddress === undefined) {
      throw new Error(`missing zoned symbol target: ${spec.target}`);
    }
    recorder.check(
      `evidence.call.${spec.group}.${spec.site.toString(16)}.opcode`,
      'zoned-calls',
      `${spec.caller} -> ${spec.target} call opcode`,
      call.opcode,
      0xe8,
    );
    recorder.check(
      `evidence.call.${spec.group}.${spec.site.toString(16)}.target`,
      'zoned-calls',
      `${spec.caller} -> ${spec.target} target`,
      call.targetHex,
      hex(targetAddress),
    );
    recorder.check(
      `evidence.call.${spec.group}.${spec.site.toString(16)}.callerDefined`,
      'zoned-calls',
      `${spec.caller} 函数符号存在`,
      Boolean(callerSpec || callerFromSymbol),
      true,
    );
    recorder.check(
      `evidence.call.${spec.group}.${spec.site.toString(16)}.targetDefined`,
      'zoned-calls',
      `${spec.target} 函数符号存在`,
      Boolean(targetSpec || targetAddress),
      true,
    );
    return {
      ...spec,
      siteHex: call.siteHex,
      targetAddress: hex(targetAddress),
      bytesHex: call.bytesHex,
    };
  });
  recorder.check(
    'evidence.callChain.edgeCount',
    'zoned-calls',
    'Portal→Event 静态调用边数',
    callChainEdges.length,
    ZONED_CALL_CHAIN_SPECS.length,
  );

  const callerScanTargets = CALLER_CLOSURE_TARGETS.map((name) => {
    const target = zonedElf.symbols.find((symbol) => symbol.name === name);
    if (!target) throw new Error(`missing caller closure target: ${name}`);
    return { name, address: target.value };
  });
  const scannedCalls = scanAllCallsTo(
    zonedElf,
    zoned,
    callerScanTargets.map((entry) => entry.address),
  );
  const callersByTarget = {};
  for (const target of callerScanTargets) {
    const expected = EXPECTED_CALLERS[target.name];
    const actual = scannedCalls
      .filter((call) => call.target === target.address)
      .map((call) => ({
        caller: call.callerName,
        site: call.site,
        siteHex: call.siteHex,
        bytesHex: call.bytesHex,
      }));
    recorder.check(
      `evidence.callers.${target.name}.address`,
      'caller-closure',
      `${target.name} 符号地址`,
      hex(target.address),
      hex(zonedElf.symbols.find((symbol) => symbol.name === target.name).value),
    );
    recorder.check(
      `evidence.callers.${target.name}.exactSites`,
      'caller-closure',
      `${target.name} 直接调用点集合`,
      actual.map(({ caller, site }) => ({ caller, site })),
      expected.map(({ caller, site }) => ({ caller, site })),
    );
    callersByTarget[target.name] = actual;
  }

  const eventSwitchBase = 0x08160800;
  const eventSwitchAddress = eventSwitchBase - ZONED_IMAGE_BASE;
  const eventSwitchEntries = [];
  for (let index = 0; index <= 0x14; index += 1) {
    eventSwitchEntries.push(zoned.readUInt32LE(eventSwitchAddress + index * 4));
  }
  const eventDispatch = [
    { type: 0x07, handler: 'do_event_effect' },
    { type: 0x0e, handler: 'do_event_teleport' },
    { type: 0x0f, handler: 'do_event_gate' },
    { type: 0x10, handler: 'do_event_evacuation' },
    { type: 0x11, handler: 'do_event_summonhero' },
  ].map((entry) => {
    const switchIndex = entry.type - 1;
    const blockAddress = eventSwitchEntries[switchIndex];
    const blockFileOffset = blockAddress - ZONED_IMAGE_BASE;
    const blockBytes = zoned.subarray(blockFileOffset, blockFileOffset + 28);
    const callOffset = blockBytes.indexOf(0xe8);
    const callSite = blockAddress + callOffset;
    const call = readDirectCall(zoned, zonedElf, callSite);
    const handler = zonedElf.symbols.find(
      (symbol) => symbol.name === entry.handler,
    );
    recorder.check(
      `evidence.eventDispatch.type${entry.type.toString(16)}.callSite`,
      'event-dispatch',
      `type ${hex(entry.type, 2)} call site`,
      callSite,
      callChainEdges.find(
        (edge) => edge.eventType === entry.type && edge.target === entry.handler,
      ).site,
    );
    recorder.check(
      `evidence.eventDispatch.type${entry.type.toString(16)}.target`,
      'event-dispatch',
      `type ${hex(entry.type, 2)} target`,
      call.targetHex,
      hex(handler.value),
    );
    return {
      ...entry,
      switchIndex,
      blockAddress: hex(blockAddress),
      callSite: hex(callSite),
      callTarget: call.targetHex,
      callBytesHex: call.bytesHex,
    };
  });

  const directEffectDispatch = [
    { type: 0x13, handler: 'do_direct_effect_teleport' },
    { type: 0x4c, handler: 'do_direct_effect_gate' },
    { type: 0x4d, handler: 'do_direct_effect_translocate' },
    { type: 0x56, handler: 'do_direct_effect_evacuation' },
    { type: 0x57, handler: 'do_direct_effect_summonhero' },
  ].map((entry) => {
    const edge = callChainEdges.find((candidate) => (
      candidate.directEffectType === entry.type
      && candidate.target === entry.handler
    ));
    return {
      ...entry,
      callSite: edge.siteHex,
      callTarget: edge.targetAddress,
      callBytesHex: edge.bytesHex,
    };
  });

  const eventMessageModel = {
    nodeBytes: 0x1c,
    offsets: {
      actorId: '0x00',
      targetId: '0x04',
      type: '0x08',
      duePulse: '0x0c',
      parameter4High16: '0x12',
      parameter5Low16: '0x10',
      parameter6High16: '0x16',
      parameter7Low16: '0x14',
      next: '0x18',
    },
    packing:
      'word[0x10]=param5|(param4<<16); word[0x14]=param7|(param6<<16)',
    duePulseFormula: 'get_current_pulse()+delay',
    queueOrder: 'ascending duePulse; equal duePulse appended after existing',
    pumpCondition: 'head.duePulse <= get_current_pulse()',
  };
  const transportMessage = packEventMessage({
    actorId: 11,
    targetId: 22,
    type: 0x0e,
    parameter4: 10101,
    parameter5: 0,
    duePulse: 70,
  });
  recorder.check(
    'evidence.eventMessage.transportPortalHigh16',
    'event-message',
    'transport event portalID 写入 +0x10 word 的高 16 位（+0x12）',
    transportMessage.fields.parameter4High16,
    10101,
  );
  recorder.check(
    'evidence.eventMessage.sizeAndNext',
    'event-message',
    'eventmsg 节点 28 B 且 next=0',
    [transportMessage.bytes, transportMessage.fields.next],
    [28, 0],
  );
  const queueSimulation = simulateEventMessageQueue(
    [
      { id: 'due30', duePulse: 30 },
      { id: 'due10a', duePulse: 10 },
      { id: 'due20', duePulse: 20 },
      { id: 'due10b', duePulse: 10 },
    ],
    20,
  );
  recorder.check(
    'evidence.eventMessage.queueSimulation',
    'event-message',
    'duePulse 升序且 <= currentPulse 出队',
    queueSimulation,
    {
      processed: [
        { id: 'due10a', duePulse: 10 },
        { id: 'due10b', duePulse: 10 },
        { id: 'due20', duePulse: 20 },
      ],
      remaining: [{ id: 'due30', duePulse: 30 }],
    },
  );

  const portalTable = readLegacyTableBuffers(
    canonicalBuffers.get('portalFrm'),
    canonicalBuffers.get('portalMyd'),
    { activeStates: [0xff, 0xfe, 0xfd] },
  );
  const zoneTable = readLegacyTableBuffers(
    canonicalBuffers.get('zoneDataFrm'),
    canonicalBuffers.get('zoneDataMyd'),
    { activeStates: [0xff, 0xfe, 0xfd] },
  );
  recorder.check(
    'evidence.mysql.portalShape',
    'mysql',
    'Portal 表形状',
    {
      recordLength: portalTable.recordLength,
      physicalRowCount: portalTable.physicalRowCount,
      activeRowCount: portalTable.rows.length,
      columns: portalTable.columns.map((column) => column.name),
    },
    {
      recordLength: 31,
      physicalRowCount: 42,
      activeRowCount: 42,
      columns: ['portalID', 'name', 'zoneID', 'x', 'y', 'z', 'radius', 'area'],
    },
  );
  recorder.check(
    'evidence.mysql.zoneDataShape',
    'mysql',
    'ZoneData 表形状',
    {
      recordLength: zoneTable.recordLength,
      physicalRowCount: zoneTable.physicalRowCount,
      activeRowCount: zoneTable.rows.length,
    },
    {
      recordLength: 341,
      physicalRowCount: 55,
      activeRowCount: 55,
    },
  );

  const portalRowsWithBytes = portalTable.rows.map((row, physicalIndex) => {
    const start = physicalIndex * portalTable.recordLength;
    const rawRecord = canonicalBuffers
      .get('portalMyd')
      .subarray(start, start + portalTable.recordLength);
    return {
      ...row,
      physicalIndex,
      sourceOffset: start,
      rawRecordSha256: sha256(rawRecord),
    };
  });
  const portalAnchors = portalRowsWithBytes
    .filter((row) => PORTAL_ANCHOR_IDS.includes(Number(row.portalID)))
    .map((row) => ({
      portalId: Number(row.portalID),
      nameId: Number(row.name),
      destinationZoneId: Number(row.zoneID),
      x: row.x,
      y: row.y,
      z: row.z,
      radius: row.radius,
      area: row.area,
      physicalIndex: row.physicalIndex,
      sourceOffset: row.sourceOffset,
      rawRecordSha256: row.rawRecordSha256,
      destinationAnchorSemantics: 'destination-anchor-not-source-zone',
    }));
  recorder.check(
    'evidence.portal.anchorSet',
    'portal',
    '六个 Web 消费 Portal 锚点',
    portalAnchors.map((row) => [row.portalId, row.destinationZoneId]),
    [
      [10101, 101],
      [12001, 120],
      [20101, 201],
      [22001, 220],
      [30101, 301],
      [32001, 320],
    ],
  );
  recorder.check(
    'evidence.portal.anchorPhysicalIndexes',
    'portal',
    '六个 Portal 原始物理行索引',
    portalAnchors.map((row) => row.physicalIndex),
    [8, 15, 20, 26, 31, 37],
  );

  const zoneRowsWithBytes = zoneTable.rows.map((row, physicalIndex) => {
    const start = physicalIndex * zoneTable.recordLength;
    const rawRecord = canonicalBuffers
      .get('zoneDataMyd')
      .subarray(start, start + zoneTable.recordLength);
    return {
      ...row,
      physicalIndex,
      sourceOffset: start,
      rawRecordSha256: sha256(rawRecord),
    };
  });
  const supportingZoneIds = [420, 400, 403, 407, 409, 410, 499];
  const supportingZoneRows = zoneRowsWithBytes
    .filter((row) => supportingZoneIds.includes(Number(row.ZoneID)))
    .map((row) => ({
      zoneId: Number(row.ZoneID),
      bounds: {
        minX: row.x_min,
        minY: row.y_min,
        maxX: row.x_max,
        maxY: row.y_max,
      },
      physicalIndex: row.physicalIndex,
      sourceOffset: row.sourceOffset,
      rawRecordSha256: row.rawRecordSha256,
    }));
  recorder.check(
    'evidence.zoneData.supportingOrder',
    'combined-zone',
    '499 split 支撑行（原始物理顺序）',
    supportingZoneRows.map((row) => row.zoneId),
    supportingZoneIds,
  );
  const activeListText = canonicalBuffers.get('activeZoneList').toString('ascii');
  const activeListMatch = activeListText.match(/ZONES="([^"]+)"/u);
  if (!activeListMatch) throw new Error('active zone list missing ZONES literal');
  const rawActiveTokens = activeListMatch[1]
    .split(/\s+/u)
    .filter((token) => /^\d+$/u.test(token));
  const numericActiveTokens = rawActiveTokens
    .map(Number)
    .filter((zoneId) => zoneId !== 0);
  const activeZoneIds = sortedUniqueNumbers(numericActiveTokens);
  recorder.check(
    'evidence.activeZoneList.raw',
    'combined-zone',
    'zone_list/test 原始 token',
    rawActiveTokens,
    [
      '000', '120', '121', '122', '131', '199', '220', '221',
      '222', '299', '320', '321', '322', '399', '410', '499',
      '599', '520',
    ],
  );
  recorder.check(
    'evidence.activeZoneList.sorted17',
    'combined-zone',
    'active17 数值集合',
    activeZoneIds,
    [
      120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321,
      322, 399, 410, 499, 520, 599,
    ],
  );
  const combinedZoneVectors = buildCombinedZoneVectors(
    zoneTable.rows,
    activeZoneIds,
  );
  recorder.check(
    'evidence.combinedZone.originalVectors',
    'combined-zone',
    '六个支撑向量的 original full-table 结果',
    combinedZoneVectors.map((entry) => entry.originalFullTableZoneId),
    [410, 400, 403, 410, 407, 410],
  );
  recorder.check(
    'evidence.combinedZone.activeOnlyVectors',
    'combined-zone',
    '六个支撑向量的 Web active-only 结果',
    combinedZoneVectors.map((entry) => entry.activeOnlyZoneId),
    [410, 410, 410, 410, 410, 410],
  );
  recorder.check(
    'evidence.combinedZone.bypassedInactiveRows',
    'combined-zone',
    '分歧向量由 inactive 前置行解释',
    combinedZoneVectors.map((entry) => entry.bypassedInactiveRows),
    [[], [400, 403], [403], [], [407], []],
  );
  const zone410 = supportingZoneRows.find((row) => row.zoneId === 410);
  const zone420 = supportingZoneRows.find((row) => row.zoneId === 420);
  recorder.check(
    'evidence.combinedZone.zone420Shadow',
    'combined-zone',
    '410 与 420 同界且按 ZoneID 排序后 410 先命中',
    {
      sameBounds: isDeepStrictEqual(zone410.bounds, zone420.bounds),
      lowerId: zone410.zoneId < zone420.zoneId,
      vectorCenterWinner: resolveFullTableSplit(
        zoneTable.rows,
        499,
        12500,
        27500,
      ),
    },
    { sameBounds: true, lowerId: true, vectorCenterWinner: 410 },
  );

  const characterInit = JSON.parse(
    canonicalBuffers.get('characterInit').toString('utf8'),
  );
  const createLocations = characterInit.characterDefaults.createLocations;
  recorder.check(
    'evidence.createLocation.archiveCount',
    'create-location',
    'CreateLocation 归档行数',
    createLocations.length,
    5,
  );
  const projectedLocations = CREATE_LOCATION_SPECS.map((spec) => {
    const archiveEntry = createLocations.find(
      (entry) => Number(entry.id) === spec.id,
    );
    const projection = projectServerCreateCharacterLocation(
      spec.id,
      createLocations,
    );
    return {
      createLocationId: spec.id,
      legacyZoneId: spec.legacyZoneId,
      bits: spec.bits,
      heading: spec.heading,
      observedArchive: archiveEntry
        ? {
            zoneId: Number(archiveEntry.zoneId),
            x: archiveEntry.x,
            y: archiveEntry.y,
            z: archiveEntry.z,
            heading: Number(archiveEntry.heading),
          }
        : null,
      expectedCoordinates: {
        x: bitPatternToFloat(spec.bits[0]),
        y: bitPatternToFloat(spec.bits[1]),
        z: bitPatternToFloat(spec.bits[2]),
      },
      webZoneId: spec.webZoneId,
      webPortalId: spec.webPortalId,
      projection,
    };
  });
  recorder.check(
    'evidence.createLocation.archiveMatchesBits',
    'create-location',
    'CreateLocation 归档与 set_default_location 位模式一致',
    projectedLocations.map((entry) => [
      entry.createLocationId,
      entry.observedArchive?.zoneId,
      entry.observedArchive?.x,
      entry.observedArchive?.y,
      entry.observedArchive?.z,
      entry.observedArchive?.heading,
    ]),
    projectedLocations.map((entry) => [
      entry.createLocationId,
      entry.legacyZoneId,
      entry.expectedCoordinates.x,
      entry.expectedCoordinates.y,
      entry.expectedCoordinates.z,
      entry.heading,
    ]),
  );
  recorder.check(
    'evidence.createLocation.invalidFallback',
    'create-location',
    '未知 CreateLocID 仅日志并保留零初始化位置',
    [0, 6, 65535].map((id) => projectServerCreateCharacterLocation(id).player),
    [0, 6, 65535].map(() => ({
      zoneId: 0,
      xBits: '00000000',
      yBits: '00000000',
      zBits: '00000000',
      heading: 0,
      headingCopiedFromDefaultLocation: false,
    })),
  );

  const raceJumpValues = Array.from({ length: 8 }, (_, index) => (
    client.readUInt32LE(
      clientPe.virtualAddressToFileOffset(
        0x0043b5bc + index * 4,
        4,
      ),
    )
  ));
  recorder.check(
    'evidence.client.raceJumpTable.entries',
    'client-selection',
    'FUN_0043b530 race jump table',
    raceJumpValues.map((value) => hex(value)),
    [
      '0x0043b55a',
      '0x0043b55e',
      '0x0043b565',
      '0x0043b55a',
      '0x0043b55e',
      '0x0043b55e',
      '0x0043b55a',
      '0x0043b565',
    ],
  );
  const targetToSelectionIndex = new Map([
    [0x0043b55a, 0],
    [0x0043b55e, 2],
    [0x0043b565, 4],
  ]);
  const raceDispatch = Object.fromEntries(
    raceJumpValues.map((target, index) => [
      String(index + 1),
      targetToSelectionIndex.get(target),
    ]),
  );
  recorder.check(
    'evidence.client.raceMapping',
    'client-selection',
    'race 1..8 映射到 0/2/4',
    raceDispatch,
    {
      1: 0,
      2: 2,
      3: 4,
      4: 0,
      5: 2,
      6: 2,
      7: 0,
      8: 4,
    },
  );
  recorder.check(
    'evidence.client.useAllZoneBranchNoOp',
    'client-selection',
    'FUN_0043b530 UseAllZone=0 分支对 {0,2,4} 为空操作',
    Object.fromEntries(
      [0, 2, 4].map((index) => [
        String(index),
        applyRaceUseAllZoneBranch(index, false),
      ]),
    ),
    { 0: 0, 2: 2, 4: 4 },
  );
  const defaultOptions = resolveCreateLocationOptions({
    configLoaded: true,
    useAllZone: false,
  });
  const unlockedOptions = resolveCreateLocationOptions({
    configLoaded: true,
    useAllZone: true,
  });
  const configMissingOptions = resolveCreateLocationOptions({
    configLoaded: false,
    useAllZone: true,
  });
  recorder.check(
    'evidence.client.af10Gate.defaultVisible',
    'create-location-ui',
    'UseAllZone=false 时 af10 隐藏索引 1/3',
    {
      visibleCreateLocIds: defaultOptions
        .filter((entry) => entry.visible)
        .map((entry) => entry.createLocationId),
      hiddenIndexes: defaultOptions
        .filter((entry) => !entry.visible)
        .map((entry) => entry.selectedIndex),
    },
    {
      visibleCreateLocIds: [1, 3, 5],
      hiddenIndexes: [1, 3],
    },
  );
  recorder.check(
    'evidence.client.af10Gate.useAllZoneUnlocked',
    'create-location-ui',
    'UseAllZone=true 且配置对象存在时 af10 跳过隐藏',
    unlockedOptions
      .filter((entry) => entry.visible)
      .map((entry) => entry.createLocationId),
    [1, 2, 3, 4, 5],
  );
  recorder.check(
    'evidence.client.af10Gate.configNullStillHides',
    'create-location-ui',
    '配置对象为空时仍进入隐藏分支',
    configMissingOptions
      .filter((entry) => !entry.visible)
      .map((entry) => entry.selectedIndex),
    [1, 3],
  );
  const actionJumpValues = Array.from({ length: 8 }, (_, index) => (
    client.readUInt32LE(
      clientPe.virtualAddressToFileOffset(0x0043fa70 + index * 4, 4),
    )
  ));
  recorder.check(
    'evidence.client.actionJumpTable.entries',
    'create-location-ui',
    'FUN_0043f9d0 action jump table',
    actionJumpValues.map((value) => hex(value)),
    [
      '0x0043fa17',
      '0x0043fa44',
      '0x0043fa69',
      '0x0043f9ea',
      '0x0043f9ea',
      '0x0043f9ea',
      '0x0043f9ea',
      '0x0043f9ea',
    ],
  );
  recorder.check(
    'evidence.client.actionToSelectedIndex',
    'create-location-ui',
    'action 4..8 映射到 selectedIndex 0..4',
    [4, 5, 6, 7, 8].map((action) => resolveCreateLocationSelectedIndex(action)),
    [0, 1, 2, 3, 4],
  );
  recorder.check(
    'evidence.client.selectedIndexToCreateLocId',
    'create-location-ui',
    'selectedIndex+1 生成 CreateLocID',
    [0, 1, 2, 3, 4].map(deriveCreateLocId),
    [1, 2, 3, 4, 5],
  );

  const useAllZoneStringOffset = client.indexOf(
    Buffer.from('UseAllZone\0', 'ascii'),
  );
  const useAllZoneStringAddress = clientPe.fileOffsetToVirtualAddress(
    useAllZoneStringOffset,
  );
  const useAllZoneAddressBuffer = Buffer.alloc(4);
  useAllZoneAddressBuffer.writeUInt32LE(useAllZoneStringAddress);
  const useAllZoneReferences = [];
  {
    let cursor = 0;
    while (cursor < client.length) {
      const found = client.indexOf(useAllZoneAddressBuffer, cursor);
      if (found < 0) break;
      useAllZoneReferences.push(clientPe.fileOffsetToVirtualAddress(found));
      cursor = found + 1;
    }
  }
  recorder.check(
    'evidence.client.useAllZone.stringAddress',
    'client-config',
    'UseAllZone 字符串 VA',
    hex(useAllZoneStringAddress),
    '0x008045b0',
  );
  recorder.check(
    'evidence.client.useAllZone.configReference',
    'client-config',
    'UseAllZone 配置函数引用',
    useAllZoneReferences.filter(
      (address) => address >= 0x00504d40 && address < 0x00506b87,
    ).map((address) => hex(address)),
    ['0x00505d11'],
  );
  const configBlockOffset = clientPe.virtualAddressToFileOffset(
    0x00505d00,
    0xf0,
  );
  const configBlockSha = sha256(
    client.subarray(configBlockOffset, configBlockOffset + 0xf0),
  );
  recorder.check(
    'evidence.client.useAllZone.blockSha256',
    'client-config',
    'UseAllZone 配置分支块 SHA-256',
    configBlockSha,
    'a4f8302f05b79f260057663713125e6abd76a539d6db965facc0e96d24d7c31c',
  );
  const iniText = clientIni.toString('utf8');
  recorder.check(
    'evidence.clientIni.useAllZoneAbsent',
    'client-config',
    '随包 gayax.ini 未配置 UseAllZone',
    /^\s*UseAllZone\s*=/imu.test(iniText),
    false,
  );

  const sourceAnchorRecords = SOURCE_ANCHORS.map((spec) => {
    const source = workspaceByKey.get(spec.key);
    const line = lineNumberForNeedle(source.text, spec.needle);
    recorder.check(
      `evidence.sourceAnchor.${spec.id}`,
      'source',
      `${source.meta.path} 锚点`,
      line !== null,
      true,
    );
    return {
      id: spec.id,
      path: source.meta.path,
      sha256: source.meta.sha256,
      line,
      needle: spec.needle,
    };
  });

  const mapZoneAuthority = await import('../src/map-zone-authority.js');
  const travelNetwork = await import('../src/travel-network.js');
  const worldsModule = await import('../src/worlds.js');
  const portalAuthority = mapZoneAuthority.getPortalAndCreateLocationAuthority();
  const travel = travelNetwork.getTravelNetwork();
  const portalAuthorityAnchors = portalAuthority.portal.rows
    .filter((row) => PORTAL_ANCHOR_IDS.includes(Number(row.portalId)))
    .map((row) => ({
      portalId: Number(row.portalId),
      destinationZoneId: Number(row.destinationZoneId),
      parentZoneId: Number(row.parentZoneId),
      runtimeZoneId: Number(row.runtimeZoneId),
      portalDestinationSemantics: row.portalDestinationSemantics,
      worldCoordinates: { ...row.worldCoordinates },
      consumed: row.consumed,
      consumedBy: row.consumedBy,
    }));
  recorder.check(
    'evidence.web.portalAuthority.anchorCount',
    'web',
    'Web Portal authority 消费 6 个锚点',
    {
      rawRowCount: portalAuthority.portal.rawRowCount,
      consumedRowCount: portalAuthority.portal.consumedRowCount,
      consumedPortalIds: portalAuthority.portal.consumedPortalIds.map(Number),
    },
    {
      rawRowCount: 42,
      consumedRowCount: 6,
      consumedPortalIds: [10101, 12001, 20101, 22001, 30101, 32001],
    },
  );
  recorder.check(
    'evidence.web.portalAuthority.destinationSemantics',
    'web',
    'Portal.zoneID 统一解释为目的地锚点',
    portalAuthorityAnchors.map((row) => row.portalDestinationSemantics),
    new Array(6).fill('destination-anchor-not-source-zone'),
  );
  const esPortalGates = [];
  for (const world of worldsModule.WORLDS.values()) {
    for (const portal of world.portals) {
      if (portal.modelAssetId !== 'es_portal') continue;
      esPortalGates.push({
        fromWorldId: world.id,
        toWorldId: portal.destinationZoneId,
        anchorPortalId: portal.anchorPortalId,
        anchorPortalCoordinates: { ...portal.anchorPortalCoordinates },
        routeSource: portal.routeSource,
        routeDirectionId: portal.routeDirectionId,
        transitionMode: portal.transitionMode,
      });
    }
  }
  esPortalGates.sort((left, right) => (
    Number(left.fromWorldId) - Number(right.fromWorldId)
  ));
  const expectedEsPortalGates = [
    {
      fromWorldId: '120',
      toWorldId: '199',
      anchorPortalId: 12001,
      anchorPortalCoordinates: { x: 529.4, y: 1941.898, z: 45 },
    },
    {
      fromWorldId: '199',
      toWorldId: '120',
      anchorPortalId: 10101,
      anchorPortalCoordinates: { x: 1033, y: 12998, z: 15 },
    },
    {
      fromWorldId: '220',
      toWorldId: '299',
      anchorPortalId: 22001,
      anchorPortalCoordinates: { x: 1487, y: 3566, z: 257 },
    },
    {
      fromWorldId: '299',
      toWorldId: '220',
      anchorPortalId: 20101,
      anchorPortalCoordinates: { x: 18685, y: 8149, z: 186 },
    },
    {
      fromWorldId: '320',
      toWorldId: '399',
      anchorPortalId: 32001,
      anchorPortalCoordinates: { x: 2312, y: 2968, z: 362 },
    },
    {
      fromWorldId: '399',
      toWorldId: '320',
      anchorPortalId: 30101,
      anchorPortalCoordinates: { x: 3803, y: 1386, z: 327 },
    },
  ];
  recorder.check(
    'evidence.web.esPortalGates.exact',
    'web',
    '六个 es_portal 锚点与目的地门',
    esPortalGates.map((entry) => ({
      fromWorldId: entry.fromWorldId,
      toWorldId: entry.toWorldId,
      anchorPortalId: entry.anchorPortalId,
      anchorPortalCoordinates: entry.anchorPortalCoordinates,
    })),
    expectedEsPortalGates,
  );
  recorder.check(
    'evidence.web.starterVillages.exact',
    'web',
    'Web starter 只消费 CreateLocID 1/3/5',
    travelNetwork.getStarterVillages().map((entry) => ({
      createLocationId: entry.createLocationId,
      legacyZoneId: entry.legacyZoneId,
      zoneId: entry.zoneId,
      portalId: entry.portalId,
    })),
    [
      { createLocationId: 1, legacyZoneId: '101', zoneId: '199', portalId: 10101 },
      { createLocationId: 3, legacyZoneId: '201', zoneId: '299', portalId: 20101 },
      { createLocationId: 5, legacyZoneId: '301', zoneId: '399', portalId: 30101 },
    ],
  );
  recorder.check(
    'evidence.web.createLocationConsumption',
    'web',
    'Web CreateLocation 消费集合',
    {
      consumed: portalAuthority.createLocations.consumedCreateLocationIds,
      unconsumed: portalAuthority.createLocations.unconsumedCreateLocationIds,
    },
    { consumed: [1, 3, 5], unconsumed: [2, 4] },
  );
  recorder.check(
    'evidence.web.activeZoneIds.exact',
    'web',
    'Web ACTIVE_ZONE_IDS 与 active17 相同',
    sortedUniqueNumbers(mapZoneAuthority.ACTIVE_ZONE_IDS),
    activeZoneIds,
  );
  recorder.check(
    'evidence.web.combinedBand',
    'web',
    '组合区退出带为 characterRadius',
    {
      band: travelNetwork.COMBINED_ZONE_EXIT_BAND,
      source: travelNetwork.COMBINED_ZONE_EXIT_BAND_SOURCE,
    },
    {
      band: 18,
      source: 'web-adaptation-character-radius',
    },
  );
  const combinedEdge = travel.edges.find((edge) => edge.combinedZoneMapping);
  if (!combinedEdge) throw new Error('combined-zone mapping edge missing');
  const direction499To410 = combinedEdge.directions.find(
    (direction) => direction.id === '499->410',
  );
  const direction410To499 = combinedEdge.directions.find(
    (direction) => direction.id === '410->499',
  );
  recorder.check(
    'evidence.web.combinedMappingEdge.directions',
    'web',
    '499↔410 显式组合区边',
    {
      pairKey: combinedEdge.pairKey,
      zones: combinedEdge.zones,
      mappingBasis: direction499To410.mappingBasis,
      membershipBox: direction499To410.membershipBox,
      exitBand499To410: direction499To410.exitBand ?? null,
      exitBand410To499: direction410To499.exitBand,
    },
    {
      pairKey: '410-499',
      zones: [410, 499],
      mappingBasis: 'combined-zone-membership',
      membershipBox: {
        min: { x: 10000, y: 25000, z: -1500 },
        max: { x: 15000, y: 30000, z: 5000 },
      },
      exitBand499To410: null,
      exitBand410To499: 18,
    },
  );
  const world499 = worldsModule.WORLDS.get('499');
  const world410 = worldsModule.WORLDS.get('410');
  const portal499To410 = world499.portals.find(
    (portal) => portal.destinationZoneId === '410',
  );
  const portal410To499 = world410.portals.find(
    (portal) => portal.destinationZoneId === '499',
  );
  recorder.check(
    'evidence.web.combinedGates.geometry',
    'web',
    '组合区门几何与连续出口带',
    {
      entryBoxes: portal499To410.triggerBoxes,
      exitBoxes: portal410To499.triggerBoxes,
      entryMode: portal499To410.transitionMode,
      exitMode: portal410To499.transitionMode,
      entryAtCenter: worldsModule.findWorldTransitionAt(
        world499,
        12500,
        14500,
      )?.destinationZoneId ?? null,
      exitAtBandEdge: worldsModule.findWorldTransitionAt(
        world410,
        18,
        2500,
      )?.destinationZoneId ?? null,
      exitInside: worldsModule.findWorldTransitionAt(
        world410,
        19,
        2500,
      )?.destinationZoneId ?? null,
      exitCrossed: worldsModule.findWorldTransitionCrossed(
        world410,
        19,
        2500,
        17,
        2500,
      )?.portal?.destinationZoneId ?? null,
    },
    {
      entryBoxes: [
        {
          min: { x: 10000, y: 12000 },
          max: { x: 15000, y: 17000 },
        },
      ],
      exitBoxes: [
        { min: { x: 0, y: 0 }, max: { x: 18, y: 5000 } },
        { min: { x: 4982, y: 0 }, max: { x: 5000, y: 5000 } },
        { min: { x: 0, y: 0 }, max: { x: 5000, y: 18 } },
        { min: { x: 0, y: 4982 }, max: { x: 5000, y: 5000 } },
      ],
      entryMode: 'combined-zone-membership',
      exitMode: 'combined-zone-membership',
      entryAtCenter: '410',
      exitAtBandEdge: '499',
      exitInside: null,
      exitCrossed: '499',
    },
  );

  const content = JSON.parse(
    canonicalBuffers.get('contentJson').toString('utf8'),
  );
  const e94Contract = JSON.parse(
    canonicalBuffers.get('e94EventContract').toString('utf8'),
  );
  recorder.check(
    'evidence.e94.eventTableShape',
    'e94-boundary',
    'E94 Event 表形状与零行',
    {
      recordLength: e94Contract.table.recordLength,
      physicalRowCount: e94Contract.table.physicalRowCount,
      columnCount: e94Contract.table.columns.length,
      objectEventIdZeroRows: e94Contract.table.objectEventIdZeroRows,
      contentEventIdZeroRows: content.spawnGroups.filter(
        (entry) => Number(entry.eventId) === 0,
      ).length,
      contentSpawnGroupCount: content.spawnGroups.length,
      contentNonZeroEventIdRows: content.spawnGroups.filter(
        (entry) => Number(entry.eventId) !== 0,
      ).length,
    },
    {
      recordLength: 39,
      physicalRowCount: 0,
      columnCount: 11,
      objectEventIdZeroRows: 32069,
      contentEventIdZeroRows: 16629,
      contentSpawnGroupCount: 16629,
      contentNonZeroEventIdRows: 0,
    },
  );
  recorder.check(
    'evidence.e94.queueDistinctFromEventmsg',
    'e94-boundary',
    'E94 Event effect slot 与 E138 eventmsg 节点不同',
    {
      slotCount: e94Contract.queue.slotCount,
      slotBytes: e94Contract.queue.slotBytes,
      validEffectTypes: e94Contract.queue.validEffectTypes,
      heartbeatAddress: e94Contract.heartbeat.heartbeatAddress,
      eventmsgNodeBytes: eventMessageModel.nodeBytes,
    },
    {
      slotCount: 32,
      slotBytes: 16,
      validEffectTypes: [1, 2, 8, 9, 10, 11, 12, 13],
      heartbeatAddress: '0x080632b0',
      eventmsgNodeBytes: 28,
    },
  );

  const e134Evidence = JSON.parse(
    canonicalBuffers.get('e134Evidence').toString('utf8'),
  );
  const upstreamResiduals = ['E134-R04', 'E134-R05', 'E134-R06'].map((id) => {
    const residual = e134Evidence.residuals.find((entry) => entry.id === id);
    if (!residual) throw new Error(`missing E134 residual: ${id}`);
    return {
      id,
      priorStatus: residual.status,
      priorDetail: residual.detail,
      staticScopeStatus: 'closed',
      runtimeOrPolicyStatus: 'open',
    };
  });
  recorder.check(
    'evidence.upstream.e134ResidualMapping',
    'upstream',
    'E134-R04/R05/R06 静态子范围映射',
    upstreamResiduals.map((entry) => [
      entry.id,
      entry.priorStatus,
      entry.staticScopeStatus,
      entry.runtimeOrPolicyStatus,
    ]),
    [
      ['E134-R04', 'open', 'closed', 'open'],
      ['E134-R05', 'open', 'closed', 'open'],
      ['E134-R06', 'open', 'closed', 'open'],
    ],
  );

  const counts = {
    zonedFunctionPins: zonedFunctions.length,
    clientFunctionPins: clientFunctions.length,
    callChainEdges: callChainEdges.length,
    callerClosureTargets: CALLER_CLOSURE_TARGETS.length,
    portalAnchors: portalAnchors.length,
    createLocations: projectedLocations.length,
    combinedZoneVectors: combinedZoneVectors.length,
    esPortalGates: esPortalGates.length,
    residuals: RESIDUALS.length,
  };

  return {
    schema: EVIDENCE_SCHEMA,
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    title: ROUND.title,
    status: ROUND.status,
    generatedAt: ROUND.timestamp,
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      closureTargets: [
        'E134-R04 static full-table versus active-only scope',
        'E134-R05 static Portal destination anchor and Portal→eventmsg dispatch chain',
        'E134-R06 static client UseAllZone gate and server CreateLocID 1..5 path',
        '499↔410 six supporting vectors without E137 matrix recomputation',
      ],
      evidenceLevels: {
        A: 'canonical binary bytes, hashes, symbol spans, raw MySQL rows, exact direct call sites, archived JSON records',
        B: 'static control-flow and semantic models over verified anchors',
        C: 'runtime timing, visual/animation/collision, live UI and online sessions remain unobserved',
      },
    },
    readonlyBoundary: READONLY_BOUNDARY,
    inputs: {
      canonical: canonicalArtifacts,
      workspace: workspaceArtifacts,
      historical: [
        {
          evidenceId: 'E94',
          files: canonicalArtifacts.filter((entry) => (
            entry.inputKey === 'e94EventContract'
            || entry.inputKey === 'e94Report'
          )),
          retained: true,
        },
        {
          evidenceId: 'E134',
          files: canonicalArtifacts.filter((entry) => (
            entry.inputKey === 'e134Evidence'
            || entry.inputKey === 'e134Contract'
          )),
          retained: true,
          readOnlyInspectionOnly: true,
        },
      ],
    },
    binaries: {
      zoned: {
        elf: {
          symbolCount: zonedElf.symbolCount,
          functions: zonedFunctions,
          anchors: zonedAnchors,
        },
        callChainEdges,
        callersByTarget,
        eventDispatch,
        directEffectDispatch,
        eventMessageModel,
      },
      client: {
        pe: {
          functions: clientFunctions,
          anchors: clientAnchors,
          boundaryCheck: {
            e134PrefixBytes: 155,
            e134PrefixSha256: prefixDigest,
            fullBytes: 157,
            fullSha256: prefixFunction.sha256,
            fullTerminalBytesHex: prefixFunction.bytes.subarray(154).toString('hex'),
            note:
              'E134 保持其 155 B 前缀 pin 不变；E138 使用完整 157 B ret 0x000c 指令边界。',
          },
        },
        useAllZone: {
          stringAddress: hex(useAllZoneStringAddress),
          stringFileOffset: useAllZoneStringOffset,
          configFunctionRange: {
            start: '0x00504d40',
            endExclusive: '0x00506b87',
          },
          configReferenceAddresses: useAllZoneReferences
            .filter(
              (address) => address >= 0x00504d40 && address < 0x00506b87,
            )
            .map((address) => hex(address)),
          configBlock: {
            address: '0x00505d00',
            bytes: 0xf0,
            sha256: configBlockSha,
          },
          defaultFromIni: false,
          iniContainsUseAllZone: false,
          acceptedTruthyValues: ['TRUE', '1'],
          realUiGate: {
            function: 'FUN_0043af10',
            configGlobalAddress: '0x0083b99c',
            configOffset: '0x44',
            controls: [0x22, 0x22, 0x25, 0x24, 0x25],
            loopIndexes: [0, 1, 2, 3, 4],
            hiddenWhenConfigMissingOrUseAllZoneFalse: [1, 3],
            visibleWhenConfigMissingOrUseAllZoneFalse: [0, 2, 4],
            visibleWhenConfigPresentAndUseAllZoneTrue: [0, 1, 2, 3, 4],
            correctedClaim:
              '真正默认隐藏 CreateLocID 2/4 的是 FUN_0043af10；FUN_0043b530 的 UseAllZone=false 分支对 race 输出 {0,2,4} 仍是空操作。',
          },
          raceDispatch,
          raceUseAllZoneFalseBranchNoOp: true,
        },
        createLocationUi: {
          stateB: '0xb',
          controls: [
            0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28,
          ],
          actionJumpTableAddress: '0x0043fa70',
          actionJumpTable: actionJumpValues.map((value) => hex(value)),
          selectedIndexFormula: 'action - 4 for action 4..8',
          defaultOptions,
          unlockedOptions,
          configMissingOptions,
        },
        createLocationWire: {
          builder: 'FUN_00440460',
          selectedIndexOffset: 'ui+0x528',
          createLocIdFormula: 'selectedIndex + 1',
          createLocIdOffset: 'wire+0x12',
          magic: '0xb38c',
          declaredLength: '0x005c',
          opcode: '0x8341',
          wireBytes: '0x60',
        },
      },
    },
    portalEventChain: {
      portalDestinationAnchor: {
        semantics:
          'Portal.zoneID 指向锚点所在目的地 Zone；Portal 行不编码来源区、触发门或技能。',
        rawRows: portalAnchors,
        webAuthorityRows: portalAuthorityAnchors,
        webEsPortalGates: esPortalGates,
      },
      serverQueueChain: {
        layers: [
          'cast_art / do_event_effect -> do_direct_effect',
          'do_direct_effect types 0x13/0x4c/0x4d/0x56/0x57 -> handlers',
          'direct handlers and DoUpReply* -> process_player_zoneid_area',
          'process_player_zoneid_area -> make_eventmsg -> send_eventmsg',
          'heartbeat -> perform_eventcheck -> do_event_process -> do_event_*',
          'do_event_* -> find_portal/find_spawn -> locate_player_zoneid_area -> gsend_up_leave_zone',
        ],
        eventTypeMapping: {
          '0x07': 'do_event_effect',
          '0x0e': 'do_event_teleport',
          '0x0f': 'do_event_gate',
          '0x10': 'do_event_evacuation',
          '0x11': 'do_event_summonhero',
        },
        directEffectTypeMapping: Object.fromEntries(
          directEffectDispatch.map((entry) => [
            hex(entry.type, 2),
            entry.handler,
          ]),
        ),
        eventMessageModel,
        e94DataBoundary: {
          eventTableRows: 0,
          spawnGroupEventIdZeroRows: 16629,
          interpretation:
            'E94 Event.frm/MYD 是独立周期/条件 effect queue；其空表与 SpawnGroup.EventID=0 不否定已编译的 eventmsg 派发链，也不提供 36 个 Web 门的具体技能/Event 绑定。',
        },
      },
    },
    createLocation: {
      clientPath: {
        raceDefaultIndex: Object.fromEntries(
          [1, 2, 3, 4, 5, 6, 7, 8].map((race) => [
            String(race),
            resolveRaceDefaultLocationIndex(race),
          ]),
        ),
        useAllZoneGate: 'FUN_0043af10',
        hiddenIndexesDefault: [1, 3],
        visibleCreateLocIdsDefault: [1, 3, 5],
        visibleCreateLocIdsUseAllZone: [1, 2, 3, 4, 5],
        createLocIdFormula: 'selectedIndex+1',
        wireBytes: 0x60,
      },
      serverPath: {
        packetField: 'packet+0x12 u16',
        caller: 'process_up_create_char',
        callee: 'set_default_location',
        inputNormalization: 'input-1; valid jump range 0..4',
        matchingCreateLocIds: [1, 2, 3, 4, 5],
        destinationRange: 'player+0xb9c0..player+0xb9cc',
        headingCopy: false,
        unknownInput: 'log only; continue create-character flow; zero-initialized location remains',
        rows: projectedLocations,
      },
      webPath: {
        consumedCreateLocationIds: [1, 3, 5],
        unconsumedCreateLocationIds: [2, 4],
        starterVillages: travelNetwork.getStarterVillages().map((entry) => ({
          createLocationId: entry.createLocationId,
          legacyZoneId: entry.legacyZoneId,
          zoneId: entry.zoneId,
          portalId: entry.portalId,
        })),
      },
    },
    combinedZone499410: {
      serverOriginal: {
        functions: {
          isCombinedZone: '0x080e6d34',
          getPlayerSplitZoneId: '0x080e6d84',
        },
        predicate: 'zoneId % 100 > 89',
        resolver:
          'scan zonedata_table in ascending order; first row in same hundred block with row.zoneId < current and inclusive x/y bounds wins; otherwise current',
        activeFilter: false,
        predecessorRows: supportingZoneRows,
        inactivePredecessors: [400, 403, 407, 409],
        shadowRow420: {
          boundsEqual410: true,
          inactive: true,
          neverWinsFor499Because410IsScannedFirst: true,
        },
      },
      webActiveOnly: {
        activeZoneIds,
        activeFilter: true,
        explicitAdaptation: {
          membershipBox: {
            min: { x: 10000, y: 12000 },
            max: { x: 15000, y: 17000 },
          },
          exitBand: 18,
          exitBoxesCount: 4,
          basis: 'combined-zone-membership',
        },
        sourceFilterAnchor: sourceAnchorRecords.find(
          (entry) => entry.id === 'source.activeOnlyFilter',
        ),
      },
      sixSupportingVectors: combinedZoneVectors,
      e137MatrixBoundary:
        'E138 仅保留既有 6 个支撑向量；未读取或重算 E137 的 47-center / 43-divergence 矩阵。',
    },
    sourceAnchors: sourceAnchorRecords,
    upstreamResidualMapping: upstreamResiduals,
    implementationContract: {
      requiredStaticBehavior: [
        'Portal.zoneID 必须保持目的地锚点语义，不把 Portal 行误作来源区或触发门定义。',
        'eventmsg 0xe/0xf/0x10/0x11 与 0x07/0x0d/0x0f/0x10/0x11/0x13/0x14/0x15 的 type-1 jump table 语义必须与原始函数一致。',
        'eventmsg 节点保持 28 B、duePulse@+0xc、参数高 16 位@+0x12/+0x16、next@+0x18。',
        'UseAllZone 默认 false 时客户端隐藏 CreateLocID 2/4；配置为 TRUE 或 1 时 af10 跳过隐藏。',
        'FUN_0043b530 的 UseAllZone=false 分支不得被误写为禁用索引 4 或只允许 0/2。',
        'CreateLocID 1..5 必须保持五组 u32 位模式；服务端复制 zone/x/y/z 而不复制 heading。',
        '499↔410 的 active-only 结果必须显式披露与 original full-table 的分歧，不复用或重算 E137 矩阵。',
        'E94 Event 表/effect slot 与 E138 eventmsg 队列必须维持分层，不得把两者混为一体。',
      ],
      prohibitedClaims: [
        '不得宣称已观测 Portal 场景视觉、动画、碰撞或在线触发时点。',
        '不得宣称 36 个 Web 门已有逐门技能/Event 数据绑定。',
        '不得宣称 CreateLocID 2/4 已由 Web 消费或完成旧 Zone 102/204 可玩性。',
        '不得宣称 499↔410 active-only 是原版 full-table 的 1:1 行为。',
      ],
    },
    counts,
    assertions: recorder.entries,
    summary: recorder.summary(),
    residuals: RESIDUALS.map((residual) => ({ ...residual })),
  };
}

function validateDocument(document, expectedSchema, label) {
  if (!document || typeof document !== 'object') {
    throw new Error(`${label} must be an object`);
  }
  if (document.schema !== expectedSchema) {
    throw new Error(`${label} schema mismatch`);
  }
  if (
    document.evidenceId !== ROUND.evidenceId
    || document.round !== ROUND.round
    || document.date !== ROUND.date
    || document.issue !== ROUND.issue
    || document.routeKey !== ROUND.routeKey
    || document.staticOnly !== true
    || document.runtimeClaim !== false
    || document.generatedAt !== ROUND.timestamp
  ) {
    throw new Error(`${label} root identity mismatch`);
  }
  if (!Array.isArray(document.assertions) || document.assertions.length === 0) {
    throw new Error(`${label} assertions missing`);
  }
  const ids = new Set();
  for (const entry of document.assertions) {
    if (!entry || typeof entry.id !== 'string' || !entry.id) {
      throw new Error(`${label} has invalid assertion id`);
    }
    if (ids.has(entry.id)) {
      throw new Error(`${label} has duplicate assertion id: ${entry.id}`);
    }
    ids.add(entry.id);
    if (entry.passed !== true) {
      throw new Error(`${label} assertion failed: ${entry.id}`);
    }
  }
  const summary = document.summary;
  if (
    !summary
    || summary.assertions !== document.assertions.length
    || summary.passedAssertions !== document.assertions.length
    || summary.failedAssertions !== 0
    || summary.uniqueAssertionIds !== document.assertions.length
  ) {
    throw new Error(`${label} summary mismatch`);
  }
}

export async function buildClosureContract({ evidence } = {}) {
  const resolvedEvidence = evidence ?? await buildOriginalEvidence();
  validateDocument(resolvedEvidence, EVIDENCE_SCHEMA, EVIDENCE_NAME);
  const evidenceText = stableJson(resolvedEvidence);
  const evidenceIdentity = outputEntry(evidenceText);
  const recorder = createRecorder();
  const claim = (id, claimText, evidenceIds) => ({
    id,
    claim: claimText,
    evidenceIds,
    staticStatus: 'closed',
    runtimeStatus: 'open',
  });
  const claims = [
    claim(
      'E138-C01',
      'Portal 记录是目的地锚点，服务端 Portal→eventmsg→handler 静态派发链闭合。',
      [
        'evidence.portal.anchorSet',
        'evidence.call.event-dispatch.811532a.target',
        'evidence.eventDispatch.typee.target',
        'evidence.eventMessage.transportPortalHigh16',
      ],
    ),
    claim(
      'E138-C02',
      'eventmsg 28 B 节点、参数打包、duePulse 顺序与 heartbeat 泵语义闭合。',
      [
        'evidence.anchor.make_eventmsg.packParam4Param5',
        'evidence.anchor.send_eventmsg.dueOrdering',
        'evidence.anchor.perform_eventcheck.dueLeCurrentPulse',
        'evidence.eventMessage.queueSimulation',
      ],
    ),
    claim(
      'E138-C03',
      'UseAllZone 真正 UI 门在 FUN_0043af10，默认隐藏 CreateLocID 2/4；b530 分支对 {0,2,4} 为空操作。',
      [
        'evidence.anchor.FUN_0043af10.configGate',
        'evidence.anchor.FUN_0043af10.hiddenIndexes',
        'evidence.client.af10Gate.defaultVisible',
        'evidence.client.useAllZoneBranchNoOp',
      ],
    ),
    claim(
      'E138-C04',
      'CreateLocID 1..5 从客户端 action/selectedIndex+1 到 wire+0x12、服务端 packet+0x12 与五组位模式闭合。',
      [
        'evidence.anchor.FUN_00440460.readSelectedIndex',
        'evidence.anchor.FUN_00440460.writeWireOffset12',
        'evidence.anchor.process_up_create_char.packetOffset12',
        'evidence.createLocation.archiveMatchesBits',
      ],
    ),
    claim(
      'E138-C05',
      '499↔410 六个支撑向量解释 original full-table 与 Web active-only 分歧，并验证成员盒/18 单位出口带。',
      [
        'evidence.combinedZone.originalVectors',
        'evidence.combinedZone.activeOnlyVectors',
        'evidence.combinedZone.bypassedInactiveRows',
        'evidence.web.combinedGates.geometry',
      ],
    ),
  ];
  const upstreamResiduals = resolvedEvidence.upstreamResidualMapping.map(
    (entry) => ({
      ...entry,
      closureMeaning:
        '仅静态子范围 closed；原运行态、视觉/碰撞、UI 可玩性与产品策略残余继续 open。',
    }),
  );
  const acceptanceVectors = {
    portalDestinationAnchors: resolvedEvidence.portalEventChain
      .portalDestinationAnchor.rawRows.map((row) => ({
        portalId: row.portalId,
        destinationZoneId: row.destinationZoneId,
      })),
    eventTypes: resolvedEvidence.binaries.zoned.eventDispatch.map((entry) => ({
      type: hex(entry.type, 2),
      handler: entry.handler,
      callSite: entry.callSite,
    })),
    raceDispatch: resolvedEvidence.binaries.client.useAllZone.raceDispatch,
    defaultCreateLocationIds: resolvedEvidence.binaries.client.useAllZone
      .realUiGate.visibleWhenConfigMissingOrUseAllZoneFalse.map((index) => (
        deriveCreateLocId(index)
      )),
    useAllZoneCreateLocationIds: resolvedEvidence.binaries.client.useAllZone
      .realUiGate.visibleWhenConfigPresentAndUseAllZoneTrue.map((index) => (
        deriveCreateLocId(index)
      )),
    createLocations: resolvedEvidence.createLocation.serverPath.rows.map(
      (row) => ({
        createLocationId: row.createLocationId,
        legacyZoneId: row.legacyZoneId,
        bits: row.bits,
        heading: row.heading,
        headingCopied: row.projection.player.headingCopiedFromDefaultLocation,
      }),
    ),
    combinedZoneVectors: resolvedEvidence.combinedZone499410
      .sixSupportingVectors.map((entry) => ({
        id: entry.id,
        x: entry.x,
        y: entry.y,
        originalFullTableZoneId: entry.originalFullTableZoneId,
        activeOnlyZoneId: entry.activeOnlyZoneId,
        bypassedInactiveRows: entry.bypassedInactiveRows,
      })),
  };
  const clientGate = resolvedEvidence.binaries.client.useAllZone;
  const eventModel = resolvedEvidence.binaries.zoned.eventMessageModel;
  const e94Boundary = resolvedEvidence.portalEventChain.serverQueueChain
    .e94DataBoundary;

  recorder.check(
    'contract.staticBoundary',
    'boundary',
    '静态边界声明',
    {
      staticOnly: resolvedEvidence.staticOnly,
      runtimeClaim: resolvedEvidence.runtimeClaim,
      e137MatrixRead: resolvedEvidence.readonlyBoundary.e137MatrixRead,
      e137MatrixRecomputed:
        resolvedEvidence.readonlyBoundary.e137MatrixRecomputed,
    },
    {
      staticOnly: true,
      runtimeClaim: false,
      e137MatrixRead: false,
      e137MatrixRecomputed: false,
    },
  );
  recorder.check(
    'contract.upstream.e134R04',
    'upstream',
    'E134-R04 静态范围闭合',
    upstreamResiduals.find((entry) => entry.id === 'E134-R04'),
    {
      id: 'E134-R04',
      priorStatus: 'open',
      priorDetail: upstreamResiduals.find((entry) => entry.id === 'E134-R04').priorDetail,
      staticScopeStatus: 'closed',
      runtimeOrPolicyStatus: 'open',
      closureMeaning:
        '仅静态子范围 closed；原运行态、视觉/碰撞、UI 可玩性与产品策略残余继续 open。',
    },
  );
  recorder.check(
    'contract.upstream.e134R05',
    'upstream',
    'E134-R05 静态范围闭合',
    upstreamResiduals.find((entry) => entry.id === 'E134-R05')
      .staticScopeStatus,
    'closed',
  );
  recorder.check(
    'contract.upstream.e134R06',
    'upstream',
    'E134-R06 静态范围闭合',
    upstreamResiduals.find((entry) => entry.id === 'E134-R06')
      .staticScopeStatus,
    'closed',
  );
  recorder.check(
    'contract.portalAnchors.exact',
    'portal',
    'Portal 目的地锚点集合',
    acceptanceVectors.portalDestinationAnchors,
    [
      { portalId: 10101, destinationZoneId: 101 },
      { portalId: 12001, destinationZoneId: 120 },
      { portalId: 20101, destinationZoneId: 201 },
      { portalId: 22001, destinationZoneId: 220 },
      { portalId: 30101, destinationZoneId: 301 },
      { portalId: 32001, destinationZoneId: 320 },
    ],
  );
  recorder.check(
    'contract.eventTypes.exact',
    'event',
    'Portal→Event 类型映射',
    acceptanceVectors.eventTypes,
    [
      { type: '0x07', handler: 'do_event_effect', callSite: '0x081152a6' },
      { type: '0x0e', handler: 'do_event_teleport', callSite: '0x0811532a' },
      { type: '0x0f', handler: 'do_event_gate', callSite: '0x0811533a' },
      { type: '0x10', handler: 'do_event_evacuation', callSite: '0x0811534a' },
      { type: '0x11', handler: 'do_event_summonhero', callSite: '0x0811535a' },
    ],
  );
  recorder.check(
    'contract.eventMessage.layout',
    'event',
    'eventmsg 布局与调度字段',
    {
      nodeBytes: eventModel.nodeBytes,
      offsets: eventModel.offsets,
      queueOrder: eventModel.queueOrder,
      pumpCondition: eventModel.pumpCondition,
    },
    {
      nodeBytes: 28,
      offsets: {
        actorId: '0x00',
        targetId: '0x04',
        type: '0x08',
        duePulse: '0x0c',
        parameter4High16: '0x12',
        parameter5Low16: '0x10',
        parameter6High16: '0x16',
        parameter7Low16: '0x14',
        next: '0x18',
      },
      queueOrder: 'ascending duePulse; equal duePulse appended after existing',
      pumpCondition: 'head.duePulse <= get_current_pulse()',
    },
  );
  recorder.check(
    'contract.clientUseAllZone.defaultGate',
    'create-location',
    '默认 af10 门控可见集合',
    acceptanceVectors.defaultCreateLocationIds,
    [1, 3, 5],
  );
  recorder.check(
    'contract.clientUseAllZone.unlockedGate',
    'create-location',
    'UseAllZone 开启后可见集合',
    acceptanceVectors.useAllZoneCreateLocationIds,
    [1, 2, 3, 4, 5],
  );
  recorder.check(
    'contract.clientRace.dispatch',
    'create-location',
    'race 映射',
    acceptanceVectors.raceDispatch,
    { 1: 0, 2: 2, 3: 4, 4: 0, 5: 2, 6: 2, 7: 0, 8: 4 },
  );
  recorder.check(
    'contract.clientRace.useAllZoneFalseNoOp',
    'create-location',
    'b530 UseAllZone=false 分支空操作',
    clientGate.raceUseAllZoneFalseBranchNoOp,
    true,
  );
  recorder.check(
    'contract.clientUi.selectedIndexFormula',
    'create-location',
    'action 4..8 到 selectedIndex',
    [4, 5, 6, 7, 8].map(resolveCreateLocationSelectedIndex),
    [0, 1, 2, 3, 4],
  );
  recorder.check(
    'contract.clientWire.layout',
    'create-location',
    '客户端建角 wire',
    resolvedEvidence.binaries.client.createLocationWire,
    {
      builder: 'FUN_00440460',
      selectedIndexOffset: 'ui+0x528',
      createLocIdFormula: 'selectedIndex + 1',
      createLocIdOffset: 'wire+0x12',
      magic: '0xb38c',
      declaredLength: '0x005c',
      opcode: '0x8341',
      wireBytes: '0x60',
    },
  );
  recorder.check(
    'contract.serverCreateLocation.path',
    'create-location',
    '服务端 CreateLocID 路径',
    {
      packetField: resolvedEvidence.createLocation.serverPath.packetField,
      caller: resolvedEvidence.createLocation.serverPath.caller,
      callee: resolvedEvidence.createLocation.serverPath.callee,
      destinationRange:
        resolvedEvidence.createLocation.serverPath.destinationRange,
      headingCopy: resolvedEvidence.createLocation.serverPath.headingCopy,
    },
    {
      packetField: 'packet+0x12 u16',
      caller: 'process_up_create_char',
      callee: 'set_default_location',
      destinationRange: 'player+0xb9c0..player+0xb9cc',
      headingCopy: false,
    },
  );
  recorder.check(
    'contract.serverCreateLocation.bitPatterns',
    'create-location',
    'CreateLocID 位模式',
    acceptanceVectors.createLocations.map((entry) => [
      entry.createLocationId,
      entry.legacyZoneId,
      entry.bits,
      entry.heading,
      entry.headingCopied,
    ]),
    [
      [1, 101, ['c60c0800', '47281b9a', '00000000'], 44, false],
      [2, 102, ['c4cbf99a', '47295300', '41766666'], 221, false],
      [3, 201, ['46644e00', '460eb59a', '4325b333'], 248, false],
      [4, 204, ['44f5299a', '45e268cd', 'c3723333'], 199, false],
      [5, 301, ['46e13c00', '46a6fe00', '439c4000'], 196, false],
    ],
  );
  recorder.check(
    'contract.webStarter.consumption',
    'create-location',
    'Web starter 消费与未消费集合',
    {
      consumed: resolvedEvidence.createLocation.webPath.consumedCreateLocationIds,
      unconsumed:
        resolvedEvidence.createLocation.webPath.unconsumedCreateLocationIds,
    },
    { consumed: [1, 3, 5], unconsumed: [2, 4] },
  );
  recorder.check(
    'contract.combinedZone.sixVectors',
    'combined-zone',
    '六个 499↔410 支撑向量',
    acceptanceVectors.combinedZoneVectors,
    [
      {
        id: 'V1',
        x: 12500,
        y: 27500,
        originalFullTableZoneId: 410,
        activeOnlyZoneId: 410,
        bypassedInactiveRows: [],
      },
      {
        id: 'V2',
        x: 10000,
        y: 25000,
        originalFullTableZoneId: 400,
        activeOnlyZoneId: 410,
        bypassedInactiveRows: [400, 403],
      },
      {
        id: 'V3',
        x: 10000,
        y: 25001,
        originalFullTableZoneId: 403,
        activeOnlyZoneId: 410,
        bypassedInactiveRows: [403],
      },
      {
        id: 'V4',
        x: 10000,
        y: 28001,
        originalFullTableZoneId: 410,
        activeOnlyZoneId: 410,
        bypassedInactiveRows: [],
      },
      {
        id: 'V5',
        x: 15000,
        y: 27500,
        originalFullTableZoneId: 407,
        activeOnlyZoneId: 410,
        bypassedInactiveRows: [407],
      },
      {
        id: 'V6',
        x: 15000,
        y: 27501,
        originalFullTableZoneId: 410,
        activeOnlyZoneId: 410,
        bypassedInactiveRows: [],
      },
    ],
  );
  recorder.check(
    'contract.combinedZone.webAdaptation',
    'combined-zone',
    'Web 成员盒与 18 单位出口带',
    resolvedEvidence.combinedZone499410.webActiveOnly.explicitAdaptation,
    {
      membershipBox: {
        min: { x: 10000, y: 12000 },
        max: { x: 15000, y: 17000 },
      },
      exitBand: 18,
      exitBoxesCount: 4,
      basis: 'combined-zone-membership',
    },
  );
  recorder.check(
    'contract.e94.layerBoundary',
    'layer-boundary',
    'E94 表与 E138 eventmsg 分层',
    e94Boundary,
    {
      eventTableRows: 0,
      spawnGroupEventIdZeroRows: 16629,
      interpretation:
        'E94 Event.frm/MYD 是独立周期/条件 effect queue；其空表与 SpawnGroup.EventID=0 不否定已编译的 eventmsg 派发链，也不提供 36 个 Web 门的具体技能/Event 绑定。',
    },
  );
  recorder.check(
    'contract.e137.excluded',
    'boundary',
    'E137 矩阵排除',
    {
      read: resolvedEvidence.readonlyBoundary.e137MatrixRead,
      recomputed: resolvedEvidence.readonlyBoundary.e137MatrixRecomputed,
      excludedPaths: resolvedEvidence.readonlyBoundary.excludedInputs.map(
        (entry) => entry.path,
      ),
    },
    {
      read: false,
      recomputed: false,
      excludedPaths: [
        'gayax-web/scripts/verify-e137-zone-resolver-divergence-closure.mjs',
        'gayax-web/output/reverse-e137-zone-resolver-divergence-closure/resolver-divergence-matrix.json',
      ],
    },
  );
  recorder.check(
    'contract.residuals.named',
    'residual',
    '具名残余覆盖',
    resolvedEvidence.residuals.map((entry) => entry.id),
    ['E138-R01', 'E138-R02', 'E138-R03', 'E138-R04', 'E138-R05', 'E138-R06'],
  );
  recorder.check(
    'contract.runtime.open',
    'boundary',
    '运行态声明保持开放',
    resolvedEvidence.residuals
      .filter((entry) => entry.id === 'E138-R04')
      .map((entry) => entry.status),
    ['open'],
  );

  return {
    schema: CONTRACT_SCHEMA,
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    title: ROUND.title,
    status: ROUND.status,
    generatedAt: ROUND.timestamp,
    staticOnly: true,
    runtimeClaim: false,
    evidenceReference: {
      path: `${OUTPUT_DIRECTORY_RELATIVE}/${EVIDENCE_NAME}`,
      ...evidenceIdentity,
    },
    closureClaims: claims,
    upstreamResiduals,
    acceptanceVectors,
    negativeGuards: {
      manifestSelfExcluded: true,
      manifestSelfHashForbidden: true,
      exactSetRequired: [...ARTIFACT_NAMES],
      extraEntriesRejected: true,
      missingEntriesRejected: true,
      directoriesAndNonRegularEntriesRejected: true,
      symlinksAndJunctionsRejected: true,
      liveRecomputeAfterWrite: true,
      fixedTimestamp: ROUND.timestamp,
      canonicalRecursiveSortedJson: true,
      markdownLfOnly: true,
    },
    implementationRequirements:
      resolvedEvidence.implementationContract.requiredStaticBehavior,
    prohibitedClaims:
      resolvedEvidence.implementationContract.prohibitedClaims,
    residuals: resolvedEvidence.residuals.map((entry) => ({
      id: entry.id,
      status: entry.status,
      owner: entry.owner,
    })),
    assertions: recorder.entries,
    summary: recorder.summary(),
  };
}

export function renderClosureContractMarkdown(evidence, contract) {
  const lines = [];
  lines.push('# E138 Portal→Event / CreateLocID / 499↔410 静态闭环合同');
  lines.push('');
  lines.push('> [!warning] 证据边界');
  lines.push(`> **${STATIC_ONLY_PHRASE}**。本轮只读 A/B-static 字节与源码，不启动客户端、服务端、数据库、GUI 或网络会话。`);
  lines.push('');
  lines.push(`- 轮次：\`${ROUND.round}\` / 日期：\`${ROUND.date}\` / Issue：\`#${ROUND.issue}\` / 路线：\`${ROUND.routeKey}\``);
  lines.push(`- 证据根：\`${ROUND.timestamp}\`，\`staticOnly=true\`，\`runtimeClaim=false\`。`);
  lines.push(`- 断言：原始证据 ${evidence.summary.assertions}/${evidence.summary.assertions}，合同 ${contract.summary.assertions}/${contract.summary.assertions}，失败均为 0。`);
  lines.push('');
  lines.push('## 1. 上游残余静态范围');
  lines.push('');
  lines.push('| 上游残余 | 原状态 | 静态子范围 | 运行/策略状态 | 本轮闭合语义 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const residual of contract.upstreamResiduals) {
    lines.push(`| \`${residual.id}\` | \`${residual.priorStatus}\` | \`${residual.staticScopeStatus}\` | \`${residual.runtimeOrPolicyStatus}\` | ${residual.priorDetail.replaceAll('|', '\\|')} |`);
  }
  lines.push('');
  lines.push('## 2. Portal 目的地锚点与 Portal→Event 链');
  lines.push('');
  lines.push('- `Portal.zoneID` 是目的地锚点所在 Zone；Portal 行不编码来源区、技能或触发门。');
  lines.push('- 服务端闭合链：`cast_art/do_event_effect → do_direct_effect → handler → process_player_zoneid_area → make_eventmsg → send_eventmsg → heartbeat/perform_eventcheck → do_event_process → do_event_* → locate_player_zoneid_area/gsend_up_leave_zone`。');
  lines.push('- `eventmsg` 节点 28 B：duePulse 在 `+0x0c`；param5/param7 低 16 位在 `+0x10/+0x14`，portalID/param4 与 param6 高 16 位在 `+0x12/+0x16`；next 在 `+0x18`；按 duePulse 升序插入，`<= currentPulse` 出队。');
  lines.push('');
  lines.push('| Event type | Handler | Call site |');
  lines.push('| --- | --- | --- |');
  for (const entry of evidence.binaries.zoned.eventDispatch) {
    lines.push(`| \`${hex(entry.type, 2)}\` | \`${entry.handler}\` | \`${entry.callSite}\` |`);
  }
  lines.push('');
  lines.push('| Portal | 目的地 Zone | x | y | z | 物理行 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const row of evidence.portalEventChain.portalDestinationAnchor.rawRows) {
    lines.push(`| ${row.portalId} | ${row.destinationZoneId} | ${row.x} | ${row.y} | ${row.z} | ${row.physicalIndex} |`);
  }
  lines.push('');
  lines.push('## 3. CreateLocID 与 UseAllZone 真实路径');
  lines.push('');
  lines.push('- 真正默认隐藏 CreateLocID 2/4 的是 `FUN_0043af10`：配置对象缺失或 `[config+0x44]==0` 时，仅对索引 `1/3` 清 enable/visible 位。');
  lines.push('- `FUN_0043b530` 的 race 映射输出固定落在 `{0,2,4}`；其 `UseAllZone=0` 分支的 `1→0`、`3→4` 对该值域是空操作，**不是 UI 可达性门**。');
  lines.push('- `FUN_0043f9d0` action `4..8 → selectedIndex 0..4`；`FUN_00440460` 写 `CreateLocID@wire+0x12 = selectedIndex+1`，并发送 `0x60` B 建角帧。');
  lines.push('- 服务端 `process_up_create_char` 读取 `packet+0x12`，`set_default_location` 对 1..5 匹配后将 zone/x/y/z 写入 `player+0xb9c0..+0xb9cc`，不复制 heading；未知值仅日志并保留零初始化位置。');
  lines.push('');
  lines.push('| CreateLocID | 旧 Zone | x/y/z u32 位模式 | archive heading | Web 消费 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const row of evidence.createLocation.serverPath.rows) {
    lines.push(`| ${row.createLocationId} | ${row.legacyZoneId} | \`${row.bits.join(' / ')}\` | ${row.heading} | ${row.webZoneId ? `Zone ${row.webZoneId} / Portal ${row.webPortalId}` : '未消费'} |`);
  }
  lines.push('');
  lines.push('## 4. 499↔410 的六向量支撑与 active-only 投影');
  lines.push('');
  lines.push('- `is_combined_zone(499)` 为真；原版 `get_player_split_zoneid` 按 ZoneID 升序扫描完整 ZoneData，不按 active17 过滤；同界 `420` 因 `410` 先命中而不成为 499 的胜者。');
  lines.push('- Web `resolveServerSplitZoneId` 在按 ZoneID 升序的循环中先执行 `ACTIVE_ZONE_ID_SET.has(String(row.zoneId))`，跳过 inactive 行；6 个支撑向量中的分歧由有效前置行 `400/403/407` 解释（同界 `420` 另被排序后的 `410` 遮蔽）。');
  lines.push('- 本表只保留既有 6 个支撑向量；**未读取或重算 E137 的 47-center / 43-divergence 矩阵**。');
  lines.push('');
  lines.push('| 向量 | x | y | 原版 full-table | Web active-only | 被过滤 inactive 行 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const vector of evidence.combinedZone499410.sixSupportingVectors) {
    lines.push(`| ${vector.id} | ${vector.x} | ${vector.y} | ${vector.originalFullTableZoneId} | ${vector.activeOnlyZoneId} | ${vector.bypassedInactiveRows.join(', ') || '—'} |`);
  }
  lines.push('');
  lines.push('- 499→410 成员盒：`[10000,12000]..[15000,17000]`；410→499 为 18 单位四边出口带，并由 `findWorldTransitionCrossed` 保留连续越界触发。');
  lines.push('');
  lines.push('## 5. E94 分层边界与具名残余');
  lines.push('');
  lines.push('- E94 `Event.frm/MYD` 为 39 B/行、0 物理行、32×16 B effect slots；`SpawnGroup.EventID` 16629/16629 为 0。它是独立周期/条件队列，不等同于本轮闭合的 eventmsg 链。');
  lines.push('- 36 个 Web 门的具体技能/Event 数据绑定、场景视觉/动画/碰撞、在线触发时点仍开放。');
  lines.push('');
  lines.push('| 残余 | 状态 | 责任路线 | 内容 |');
  lines.push('| --- | --- | --- | --- |');
  for (const residual of evidence.residuals) {
    lines.push(`| \`${residual.id}\` | \`${residual.status}\` | \`${residual.owner}\` | ${residual.detail.replaceAll('|', '\\|')} |`);
  }
  lines.push('');
  lines.push('## 6. 复算与精确集合门禁');
  lines.push('');
  lines.push('- `--write` 写四件 exact-set 并 live 重算逐字节回读；`--verify` 与无参运行只读 live 重算。');
  lines.push('- manifest 自排除且不含自身 hash；额外项、缺项、目录、非普通文件与 symlink/junction 均拒绝。');
  lines.push('');
  lines.push('```powershell');
  lines.push(`node ${SCRIPT_RELATIVE_PATH} --write`);
  lines.push(`node ${SCRIPT_RELATIVE_PATH} --verify`);
  lines.push(`node --test gayax-web/test/e138-portal-event-create-location-closure.test.js`);
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}`;
}

function outputEntry(value) {
  const buffer = Buffer.from(value, 'utf8');
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function readScriptIdentity() {
  const buffer = fs.readFileSync(scriptPath);
  return {
    path: SCRIPT_RELATIVE_PATH,
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

export function assertManifestSelfExclusion(manifest, files = null) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('manifest must be an object');
  }
  if (
    manifest.selfExcluded !== MANIFEST_NAME
    || manifest.expectedFiles === undefined
  ) {
    throw new Error('manifest self-exclusion metadata mismatch');
  }
  if (
    Object.hasOwn(manifest, 'manifestSha256')
    || Object.hasOwn(manifest, 'selfSha256')
    || Object.hasOwn(manifest, 'manifestHash')
  ) {
    throw new Error('manifest must not contain a self hash field');
  }
  const expectedFiles = [...ARTIFACT_NAMES].sort();
  if (!sameArray([...manifest.expectedFiles].sort(), expectedFiles)) {
    throw new Error('manifest expectedFiles mismatch');
  }
  const nonManifestNames = expectedFiles.filter((name) => name !== MANIFEST_NAME);
  if (!sameArray(Object.keys(manifest.outputs ?? {}).sort(), nonManifestNames)) {
    throw new Error(
      'manifest outputs must contain exactly the three non-manifest files',
    );
  }
  if (Object.hasOwn(manifest.outputs ?? {}, MANIFEST_NAME)) {
    throw new Error('manifest outputs must exclude manifest.json');
  }
  if (files) {
    const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
    for (const name of nonManifestNames) {
      const value = files.get(name);
      const text = Buffer.isBuffer(value) ? value.toString('utf8') : String(value ?? '');
      if (text.includes(manifestHash)) {
        throw new Error(`${name} unexpectedly embeds the manifest hash`);
      }
    }
  }
}

export async function createVerificationBundle({
  evidence: suppliedEvidence,
  contract: suppliedContract,
  liveRecompute = false,
} = {}) {
  const evidence = liveRecompute
    ? await buildOriginalEvidence()
    : (suppliedEvidence ?? await buildOriginalEvidence());
  const contract = liveRecompute
    ? await buildClosureContract({ evidence })
    : (suppliedContract ?? await buildClosureContract({ evidence }));
  validateDocument(evidence, EVIDENCE_SCHEMA, EVIDENCE_NAME);
  validateDocument(contract, CONTRACT_SCHEMA, CONTRACT_NAME);
  const evidenceIds = new Set(evidence.assertions.map((entry) => entry.id));
  const duplicateIds = contract.assertions
    .map((entry) => entry.id)
    .filter((id) => evidenceIds.has(id));
  if (duplicateIds.length > 0) {
    throw new Error(`assertion IDs repeat across documents: ${duplicateIds.join(', ')}`);
  }
  const evidenceText = stableJson(evidence);
  const contractText = stableJson(contract);
  const markdownText = renderClosureContractMarkdown(evidence, contract);
  if (!markdownText.includes(STATIC_ONLY_PHRASE)) {
    throw new Error('Markdown missing required static-only phrase');
  }
  if (markdownText.includes('\r')) {
    throw new Error('Markdown must use LF line endings');
  }
  if (!markdownText.endsWith('\n')) {
    throw new Error('Markdown must end with LF');
  }
  const evidenceIdentity = outputEntry(evidenceText);
  if (
    contract.evidenceReference.bytes !== evidenceIdentity.bytes
    || contract.evidenceReference.sha256 !== evidenceIdentity.sha256
    || contract.evidenceReference.lines !== evidenceIdentity.lines
  ) {
    throw new Error('contract evidenceReference does not match evidence text');
  }
  const script = readScriptIdentity();
  const markdownIdentity = outputEntry(markdownText);
  const manifest = {
    schema: MANIFEST_SCHEMA,
    schemaVersion: 1,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    title: ROUND.title,
    status: ROUND.status,
    generatedAt: ROUND.timestamp,
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE_PATH,
    script,
    selfExcluded: MANIFEST_NAME,
    expectedFiles: [...ARTIFACT_NAMES],
    inputs: {
      canonical: evidence.inputs.canonical,
      workspace: evidence.inputs.workspace,
      historical: evidence.inputs.historical,
    },
    assertionCounts: {
      originalEvidence: evidence.summary.assertions,
      contract: contract.summary.assertions,
      total: evidence.summary.assertions + contract.summary.assertions,
      failed: 0,
      globallyUnique: true,
    },
    outputs: {
      [EVIDENCE_NAME]: {
        path: `${OUTPUT_DIRECTORY_RELATIVE}/${EVIDENCE_NAME}`,
        ...evidenceIdentity,
        assertionCount: evidence.summary.assertions,
      },
      [CONTRACT_NAME]: {
        path: `${OUTPUT_DIRECTORY_RELATIVE}/${CONTRACT_NAME}`,
        ...outputEntry(contractText),
        assertionCount: contract.summary.assertions,
      },
      [MARKDOWN_NAME]: {
        path: `${OUTPUT_DIRECTORY_RELATIVE}/${MARKDOWN_NAME}`,
        ...markdownIdentity,
        assertionCount:
          evidence.summary.assertions + contract.summary.assertions,
      },
    },
    report: {
      logicalPath: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: ROUND.timestamp,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      markdownLfOnly: true,
      exactSet: [...ARTIFACT_NAMES],
      manifestIncludesSelfHash: false,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
    },
    readonlyBoundary: evidence.readonlyBoundary,
  };
  const manifestText = stableJson(manifest);
  const files = new Map([
    [MANIFEST_NAME, Buffer.from(manifestText, 'utf8')],
    [EVIDENCE_NAME, Buffer.from(evidenceText, 'utf8')],
    [CONTRACT_NAME, Buffer.from(contractText, 'utf8')],
    [MARKDOWN_NAME, Buffer.from(markdownText, 'utf8')],
  ]);
  const bundle = {
    evidence,
    contract,
    manifest,
    files,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

export function assertBundleInvariants(bundle) {
  const { evidence, contract, manifest, files } = bundle;
  validateDocument(evidence, EVIDENCE_SCHEMA, EVIDENCE_NAME);
  validateDocument(contract, CONTRACT_SCHEMA, CONTRACT_NAME);
  if (
    manifest?.schema !== MANIFEST_SCHEMA
    || manifest.staticOnly !== true
    || manifest.runtimeClaim !== false
    || manifest.generatedAt !== ROUND.timestamp
  ) {
    throw new Error('manifest root declaration mismatch');
  }
  const expectedFileSet = [...ARTIFACT_NAMES].sort();
  if (!sameArray([...files.keys()].sort(), expectedFileSet)) {
    throw new Error('bundle file set mismatch');
  }
  assertManifestSelfExclusion(manifest, files);
  const evidenceText = stableJson(evidence);
  const contractText = stableJson(contract);
  const expectedBuffers = {
    [EVIDENCE_NAME]: Buffer.from(evidenceText, 'utf8'),
    [CONTRACT_NAME]: Buffer.from(contractText, 'utf8'),
  };
  for (const [name, buffer] of Object.entries(expectedBuffers)) {
    const actual = files.get(name);
    if (!actual.equals(buffer)) {
      throw new Error(`${name} is not canonical rendered output`);
    }
    const entry = manifest.outputs[name];
    if (
      entry.bytes !== buffer.length
      || entry.lines !== countLines(buffer)
      || entry.sha256 !== sha256(buffer)
    ) {
      throw new Error(`manifest metadata mismatch for ${name}`);
    }
  }
  const markdownBuffer = files.get(MARKDOWN_NAME);
  const markdownEntry = manifest.outputs[MARKDOWN_NAME];
  if (
    markdownBuffer.includes(0x0d)
    || markdownEntry.bytes !== markdownBuffer.length
    || markdownEntry.lines !== countLines(markdownBuffer)
    || markdownEntry.sha256 !== sha256(markdownBuffer)
    || !markdownBuffer.toString('utf8').includes(STATIC_ONLY_PHRASE)
  ) {
    throw new Error('markdown artifact invariants failed');
  }
  const allAssertionIds = [
    ...evidence.assertions.map((entry) => entry.id),
    ...contract.assertions.map((entry) => entry.id),
  ];
  if (new Set(allAssertionIds).size !== allAssertionIds.length) {
    throw new Error('assertion IDs are not globally unique across documents');
  }
  if (
    manifest.assertionCounts.total !== allAssertionIds.length
    || manifest.assertionCounts.originalEvidence !== evidence.assertions.length
    || manifest.assertionCounts.contract !== contract.assertions.length
  ) {
    throw new Error('manifest assertion counts mismatch');
  }
  const script = readScriptIdentity();
  if (!isDeepStrictEqual(manifest.script, script)) {
    throw new Error('script identity mismatch');
  }
  const manifestBuffer = files.get(MANIFEST_NAME);
  if (!manifestBuffer.equals(Buffer.from(stableJson(manifest), 'utf8'))) {
    throw new Error('manifest.json is not canonical rendered output');
  }
  const manifestHash = sha256(manifestBuffer);
  for (const name of [EVIDENCE_NAME, CONTRACT_NAME, MARKDOWN_NAME]) {
    if (files.get(name).toString('utf8').includes(manifestHash)) {
      throw new Error(`${name} embeds manifest hash`);
    }
  }
}

export function inspectOutputDirectory(
  outputDirectory = OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        unexpectedEntries: [],
        nonRegularEntries: [],
        missingExpectedEntries: [...ARTIFACT_NAMES],
        directoryError: null,
      };
    }
    if (error?.code === 'ENOENT') {
      throw new Error(`output directory missing: ${outputDirectory}; run --write first`);
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      entries: [],
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [...ARTIFACT_NAMES],
      directoryError: 'output-directory-is-symlink-or-junction',
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      entries: [],
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [...ARTIFACT_NAMES],
      directoryError: 'output-path-is-not-directory',
    };
  }
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = dirents.map((entry) => entry.name);
  const expectedSet = new Set(ARTIFACT_NAMES);
  const unexpectedEntries = entryNames.filter((name) => !expectedSet.has(name));
  const nonRegularEntries = [];
  for (const name of ARTIFACT_NAMES) {
    const target = path.join(outputDirectory, name);
    let entryStat;
    try {
      entryStat = fs.lstatSync(target);
    } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw error;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      nonRegularEntries.push({
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      });
    }
  }
  const missingExpectedEntries = ARTIFACT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    entries: entryNames,
    unexpectedEntries,
    nonRegularEntries,
    missingExpectedEntries,
    directoryError: null,
  };
}

function assertInspectShape(shape, { allowMissingExpected = false } = {}) {
  if (shape.directoryError) {
    throw new Error(shape.directoryError);
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(`unexpected output entries: ${shape.unexpectedEntries.join(', ')}`);
  }
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (!allowMissingExpected && shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing output entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  if (
    !allowMissingExpected
    && !sameArray(shape.entries, [...ARTIFACT_NAMES].sort())
  ) {
    throw new Error(
      `expected exact output entries ${ARTIFACT_NAMES.join(', ')}`,
    );
  }
}

export function verifyOutputAgainstBundle(outputDirectory, bundle) {
  const shape = inspectOutputDirectory(outputDirectory);
  assertInspectShape(shape);
  const files = {};
  for (const name of ARTIFACT_NAMES) {
    const filePath = path.join(outputDirectory, name);
    const onDisk = fs.readFileSync(filePath);
    const expected = bundle.files.get(name);
    if (!onDisk.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(onDisk)}/${onDisk.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    files[name] = {
      bytes: onDisk.length,
      lines: countLines(onDisk),
      sha256: sha256(onDisk),
    };
  }
  return {
    outputDirectory,
    inspected: shape,
    files,
  };
}

export function writeBundleToDirectory(outputDirectory, bundle) {
  const before = inspectOutputDirectory(outputDirectory, { allowMissing: true });
  assertInspectShape(before, { allowMissingExpected: true });
  if (!before.exists) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, name),
      bundle.files.get(name),
    );
  }
  const after = inspectOutputDirectory(outputDirectory);
  assertInspectShape(after);
  return after;
}

export async function verifyPortalEventCreateLocationArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
  evidence,
  contract,
  liveRecompute = true,
} = {}) {
  const bundle = await createVerificationBundle({
    evidence,
    contract,
    liveRecompute,
  });
  const readback = verifyOutputAgainstBundle(outputDirectory, bundle);
  return {
    mode: 'verify',
    status: 'verified',
    ...readback,
    assertions: {
      originalEvidence: bundle.evidence.assertions.length,
      contract: bundle.contract.assertions.length,
      total:
        bundle.evidence.assertions.length + bundle.contract.assertions.length,
      failed: 0,
      globallyUnique: true,
    },
    residualCount: bundle.evidence.residuals.length,
  };
}

export async function writePortalEventCreateLocationArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
  evidence,
  contract,
  liveRecomputeAfterWrite = true,
} = {}) {
  const firstBundle = await createVerificationBundle({
    evidence,
    contract,
    liveRecompute: true,
  });
  writeBundleToDirectory(outputDirectory, firstBundle);
  const liveBundle = liveRecomputeAfterWrite
    ? await createVerificationBundle({ liveRecompute: true })
    : firstBundle;
  const readback = verifyOutputAgainstBundle(outputDirectory, liveBundle);
  return {
    mode: 'write',
    status: 'written-and-live-readback-verified',
    ...readback,
    assertions: {
      originalEvidence: liveBundle.evidence.assertions.length,
      contract: liveBundle.contract.assertions.length,
      total:
        liveBundle.evidence.assertions.length
        + liveBundle.contract.assertions.length,
      failed: 0,
      globallyUnique: true,
    },
    residualCount: liveBundle.evidence.residuals.length,
    manifest: liveBundle.manifest,
  };
}

export function parsePortalEventCreateLocationCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--write', '--verify', '--help']);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with --write or --verify');
  }
  if (seen.has('--write') && seen.has('--verify')) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (seen.has('--help')) {
    return { mode: 'help', help: true, write: false, verify: false, noArg: false };
  }
  if (seen.has('--write')) {
    return { mode: 'write', help: false, write: true, verify: false, noArg: false };
  }
  return {
    mode: seen.has('--verify') ? 'verify' : 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: seen.size === 0,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE_PATH} [--write|--verify|--help]`,
    '',
    '  --write   write the exact four-file E138 artifact set, then live-recompute and byte-verify it',
    '  --verify  live-recompute and byte-verify the exact four-file artifact set',
    '  --help    show this help without loading project inputs',
    '',
    'No arguments: readback-only live verification, identical to --verify.',
    '',
  ].join('\n');
}

export async function runPortalEventCreateLocationCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parsePortalEventCreateLocationCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const result = options.write
      ? await writePortalEventCreateLocationArtifacts({ outputDirectory })
      : await verifyPortalEventCreateLocationArtifacts({ outputDirectory });
    const compact = { ...result, exitCode: 0 };
    stdout(stableJson(compact, 0));
    return compact;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(fileURLToPath(import.meta.url));
    const resolvedEntryPath = fs.realpathSync.native(path.resolve(entryPath));
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runPortalEventCreateLocationCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
