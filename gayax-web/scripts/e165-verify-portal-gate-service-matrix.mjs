#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import {
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from '../src/environment-mesh.js';
import {
  NIF_MAGIC_BLOCK_TYPES,
  NIF_MAGIC_PARSED_BLOCK_TYPES,
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import { getTravelNeighbors } from '../src/travel-network.js';
import { WORLDS } from '../src/worlds.js';
import { resolveZpidArrival } from '../src/zpid-arrival.js';
import { readLegacyTableBuffers } from './legacy-mysql.js';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const E165_WORK_ITEM = 'E165';
export const E165_ISSUE = '#157';
export const E165_ISSUE_NUMBER = 157;
export const E165_ROUND = 162;
export const E165_DATE = '2026-12-20';
export const E165_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const E165_STATUS =
  'portal-36-gate-evidence-matrix-recomputed-runtime-open';
export const E165_SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/e165-verify-portal-gate-service-matrix.mjs';
export const E165_TEST_RELATIVE_PATH =
  'gayax-web/test/e165-portal-gate-service-matrix.test.js';
export const E165_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/e165-reverse-portal-gate-matrix';
export const E165_REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-20-162-RR-06-RR-07-E165-Portal36门逐门证据矩阵与残余取证契约.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'e165-reverse-portal-gate-matrix',
);
export const REPORT_FILE_PATH = path.join(
  repoRoot,
  E165_REPORT_RELATIVE_PATH,
);

export const E165_ARTIFACT_NAMES = Object.freeze([
  'e165-evidence-criteria.json',
  'e165-manifest.json',
  'e165-portal-36-gate-matrix.json',
  'e165-report.md',
  'e165-residual-register.json',
]);

export const E165_ARTIFACT_ROLES = Object.freeze({
  'e165-evidence-criteria.json':
    '证据分层、原始复算事实、组件验收标准与逐门取证契约',
  'e165-manifest.json':
    '自排除 exact-set manifest、输入/源码 pin 与双写回读契约',
  'e165-portal-36-gate-matrix.json':
    '36 门逐门身份、原始 AABB/delta/票券、模型证据与当前 Web 矩阵',
  'e165-report.md':
    '面向 Obsidian 与验收者的中文轮次报告',
  'e165-residual-register.json':
    'R01–R10 全部 open 的残余与正向闭合条件',
});

export const E165_SCHEMAS = Object.freeze({
  gateMatrix: 'gayax-e165-portal-36-gate-matrix-v1',
  evidenceCriteria: 'gayax-e165-evidence-criteria-v1',
  residualRegister: 'gayax-e165-residual-register-v1',
  manifest: 'gayax-e165-manifest-v1',
});

export const E165_ACTIVE_ZONE_IDS = Object.freeze([
  120,
  121,
  122,
  131,
  199,
  220,
  221,
  222,
  299,
  320,
  321,
  322,
  399,
  410,
  499,
  520,
  599,
]);

export const E165_GATE_DIRECTIONS = Object.freeze([
  '120->199',
  '121->131',
  '121->199',
  '122->199',
  '131->121',
  '199->120',
  '199->121',
  '199->122',
  '199->299',
  '199->499',
  '199->599',
  '220->299',
  '221->299',
  '222->299',
  '299->199',
  '299->220',
  '299->221',
  '299->222',
  '299->399',
  '299->499',
  '320->399',
  '321->399',
  '322->399',
  '399->299',
  '399->320',
  '399->321',
  '399->322',
  '399->499',
  '410->499',
  '499->199',
  '499->299',
  '499->399',
  '499->410',
  '520->599',
  '599->199',
  '599->520',
]);

export const E165_DIRECT_GATES = Object.freeze([
  'G09',
  'G15',
  'G19',
  'G24',
]);
export const E165_HEURISTIC_GATES = Object.freeze([
  'G01',
  'G06',
  'G12',
  'G16',
  'G21',
  'G25',
]);
export const E165_COMBINED_ZONE_GATES = Object.freeze(['G29', 'G33']);
export const E165_TICKET_GATES = Object.freeze(['G11', 'G35']);
export const E165_HEURISTIC_ANCHOR_BY_DIRECTION = Object.freeze({
  '120->199': 12001,
  '199->120': 10101,
  '220->299': 22001,
  '299->220': 20101,
  '320->399': 32001,
  '399->320': 30101,
});
export const E165_HEURISTIC_ANCHOR_IDS = Object.freeze([
  10101,
  12001,
  20101,
  22001,
  30101,
  32001,
]);

export const E165_RUNTIME_COMPONENTS = Object.freeze([
  'visibility',
  'animation',
  'collision',
  'event',
  'landing',
  'reconnect',
]);

export const E165_RESIDUAL_IDS = Object.freeze([
  'E165-R01',
  'E165-R02',
  'E165-R03',
  'E165-R04',
  'E165-R05',
  'E165-R06',
  'E165-R07',
  'E165-R08',
  'E165-R09',
  'E165-R10',
]);

const TOB_MAP_RELATIVE = 'gayax-web/imports/gayax-client/map/tob';
const TOB_ZONE_INFO_RELATIVE =
  'gayax-web/imports/gayax-client/zone/info';
const TOB_AGGREGATE_SHA256 =
  '053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4';
const PORTAL1_TEXTURE_RELATIVE =
  'gayax-web/imports/gayax-portal-assets/source/png/portal_1_00.png';

function pin(id, logicalPath, bytes, sha256, role, group) {
  return Object.freeze({
    bytes,
    group,
    id,
    logicalPath,
    role,
    sha256,
  });
}

export const E165_INPUT_PINS = Object.freeze([
  pin(
    'portalFrm',
    'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.frm',
    8_768,
    '6d677fc7e64340df1ebbcc77115cf753cd3f7e26154a1b62c867e9323a0637bf',
    '原始 Portal FRM 表结构',
    'raw-db',
  ),
  pin(
    'portalMyd',
    'gayax-web/imports/gayax-server/mysql/NewWorld/Portal.MYD',
    1_302,
    '01af9350bea75f334620416bfc3a6000e74d81ea08b0c3120da18f2e24527794',
    '原始 Portal 42 行目的地锚点数据',
    'raw-db',
  ),
  pin(
    'zoneDataFrm',
    'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.frm',
    9_409,
    '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
    '原始 ZoneData FRM 表结构',
    'raw-db',
  ),
  pin(
    'zoneDataMyd',
    'gayax-web/imports/gayax-server/mysql/NewWorld/ZoneData.MYD',
    18_755,
    '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
    '原始 ZoneData 55 行区边界与 origin',
    'raw-db',
  ),
  pin(
    'zoningPointFrm',
    'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.frm',
    9_112,
    '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
    '原始 ZoningPoint FRM 表结构',
    'raw-db',
  ),
  pin(
    'zoningPointMyd',
    'gayax-web/imports/gayax-server/mysql/NewWorld/ZoningPoint.MYD',
    6_930,
    'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
    '原始 ZoningPoint 110 行触发框、delta 与票券字段',
    'raw-db',
  ),
  pin(
    'noconvertPortalAsset',
    'gayax-web/imports/gayax-portal-assets/source/noconvert.txt',
    105,
    '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
    'Portal 资产包 noconvert 文本',
    'raw-mapping',
  ),
  pin(
    'noconvertTobjects',
    'gayax-web/imports/gayax-tobjects/text/noconvert/noconvert.txt',
    105,
    '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
    'TObjects noconvert 文本副本',
    'raw-mapping',
  ),
  pin(
    'portalAssetManifest',
    'gayax-web/imports/gayax-portal-assets.json',
    43_625,
    '982b6b307203117c282a343eae28415a142c453b57caac4955d51fc57b2922e6',
    '当前 Web Portal 资产 manifest',
    'asset',
  ),
  pin(
    'portal1Nif',
    'gayax-web/imports/gayax-portal-assets/source/nif/portal_1.nif',
    582_544,
    '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
    'portal_1 原始 NIF 归档',
    'asset',
  ),
  pin(
    'esPortalNif',
    'gayax-web/imports/gayax-portal-assets/source/nif/es_portal.nif',
    40_269,
    '32ed1cf7827a486f59218b07852802a37b51b2df6dcf618dd2a235c6d410c65b',
    'es_portal 原始 NIF 归档',
    'asset',
  ),
  pin(
    'gePortalNif',
    'gayax-web/imports/gayax-portal-assets/source/nif/ge_portal.nif',
    44_966,
    '4da70fa3443fe5818e191b32a3dbc526f318ccf49ec202db4792282fdcf6ae61',
    'ge_portal 原始 NIF 归档',
    'asset',
  ),
  pin(
    'portal1Png',
    PORTAL1_TEXTURE_RELATIVE,
    6_368,
    'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
    'portal_1_00.png 原始贴图',
    'asset',
  ),
  pin(
    'esPortal00Png',
    'gayax-web/imports/gayax-portal-assets/textures/es_portal_00.png',
    33_000,
    '597d9689b906601f57bbe198236c0db4bdcd1c5fae5303af304cad3b3682263e',
    'es_portal_00.png 当前 Web 贴图',
    'asset',
  ),
  pin(
    'esPortal01Png',
    'gayax-web/imports/gayax-portal-assets/textures/es_portal_01.png',
    5_488,
    'd47b2014e09f4acf83d4c058cc19b84d56e0a7dc68a5e65b56644c3748f835bd',
    'es_portal_01.png 当前 Web 贴图',
    'asset',
  ),
  pin(
    'gePortal00Png',
    'gayax-web/imports/gayax-portal-assets/textures/ge_portal_00.png',
    5_738,
    'f8c7550875d2ed122b1869dce905b2cb012d8dd51c0b31f8b7eedc678919d0dc',
    'ge_portal_00.png 当前 Web 贴图',
    'asset',
  ),
  pin(
    'gePortal01Png',
    'gayax-web/imports/gayax-portal-assets/textures/ge_portal_01.png',
    5_738,
    'e99c1df3d00e6c2e157a2dff85234c5feebf6156f25b2cc55550d2006c9bf052',
    'ge_portal_01.png 当前 Web 贴图',
    'asset',
  ),
  pin(
    'esPortalJson',
    'gayax-web/imports/gayax-portal-assets/models/es_portal.json',
    39_634,
    '532e0a3d65b2b7d72d4c08ba4a1584bc34c9a387d4dcf1e999ef7741ca9b5667',
    '当前 Web es_portal 静态模型包',
    'asset',
  ),
  pin(
    'gePortalJson',
    'gayax-web/imports/gayax-portal-assets/models/ge_portal.json',
    42_742,
    '8bb670d89a311a8f5a4ecc698969a20f129d9f874f423e551144468344c4d60c',
    '当前 Web ge_portal 静态模型包',
    'asset',
  ),
  pin(
    'e155Contract',
    'gayax-web/output/reverse-e155-portal-static-binding-contract/contract.json',
    149_361,
    '449eed1665084ac8e75aca618975e5882b2539f5736f07d3992579a74def2809',
    'E155 36 门静态绑定契约',
    'upstream',
  ),
  pin(
    'e155DecisionTable',
    'gayax-web/output/reverse-e155-portal-static-binding-contract/decision-table.json',
    78_236,
    '9cac511138b5a8bb2c9c44e98cf58ce82aff6ca4370a676838d16d8f33f64066',
    'E155 36 门逐门决策表',
    'upstream',
  ),
  pin(
    'e145OriginalEvidence',
    'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/original-evidence.json',
    873_040,
    '4250fdcf477e3bcf10dc1cc46712301056d447884e39bb345bdbb7def99e0732',
    'E145 原始 NIF/TOB/Web 证据',
    'upstream',
  ),
  pin(
    'e145ClosureContract',
    'gayax-web/output/reverse-e145-portal-runtime-evidence-closure/closure-contract.json',
    78_495,
    '5c64f67025f07c1d1fc3dfade09d99558a49c442c65e15ba2f42dc08f8e46d0a',
    'E145 运行态证据闭合边界',
    'upstream',
  ),
  pin(
    'e94EventContract',
    'gayax-web/output/reverse-e94-dynamic-scene-doors/event-contract.json',
    25_964,
    'be254dfba68bfb8ecc0738139082658fc733df1698f162aaff054b8a6fcfdf39',
    'E94 Event 表与队列契约',
    'upstream',
  ),
  pin(
    'e134PortalTickets',
    'gayax-web/output/reverse-e134-portal-tickets-combined/portal-tickets-combined-contract.json',
    57_242,
    '4b21080714f2f9256fc2f048fa111a6f3b0dc519b07217e2c2a5f69d9ef944c7',
    'E134 Portal 票券、组合区与 safepoint 合同',
    'upstream',
  ),
  pin(
    'e138Closure',
    'gayax-web/output/reverse-e138-portal-event-create-location-closure/closure-contract.json',
    28_301,
    'ecb69a6385e67b3f5ed6b01d340b89ea3ce1807608267e3ccbd510720d2e33d5',
    'E138 Event/CreateLocID/组合区静态闭环',
    'upstream',
  ),
  pin(
    'e163PortalBoundary',
    'gayax-web/output/e163-reverse-map-scene/e163-zone-route-portal-boundary.json',
    68_671,
    '983caf374deef51cd4d66f7483b2465cd1322dedbe792c865402505641f541c6',
    'E163 17 区路线与 36 门当前 Web 边界',
    'upstream',
  ),
  pin(
    'e97Evidence',
    'gayax-web/output/reverse-e97-active-zone-recovery/evidence.json',
    166_638,
    '653a73f1aacd499f52b48f02876932a79df88e0e745135f13bd0bb5f694b6bf3',
    'E97 active zone/重连/保存合成证据',
    'upstream',
  ),
  pin(
    'e177LiveSsh',
    'gayax-web/output/reverse-e177-runtime-residual-a/live-ssh-evidence.json',
    11_326,
    'f1ce0ca0a84927f6f58c76f300e260b454f2293e7e97f6ad0d47c11e3af61982',
    'E177 冻结只读 SSH 证据',
    'upstream',
  ),
  pin(
    'e177Tsv',
    'gayax-web/output/reverse-e177-runtime-residual-a/mysql-qst-event-door-capture.tsv',
    21_597,
    '6aa8a99c20b7941bc005aacd2697e84d6135ad545f9634d29145cc3634e08fef',
    'E177 冻结 MySQL Event/Object/SpawnGroup TSV',
    'upstream',
  ),
  pin(
    'e177ResidualMatrix',
    'gayax-web/output/reverse-e177-runtime-residual-a/residual-closure-matrix.json',
    86_368,
    'f5c3705e3d91dd6c4b7c0f4c07b14acdc85b1185e61d49b00944ea78c80e7055',
    'E177 运行态阻塞门与残余矩阵',
    'upstream',
  ),
  pin(
    'e169Report',
    'Gayax逆向知识库/06-分析轮次/2026-12-19-150-RR-06-RR-07-RR-02-E169-ZPID传送落点tinfo回退与室内坐标链静态闭环.md',
    6_634,
    '7147af2d8d076bc3323873bc7a4ff38feb776e384dd9e7ce0e7fdddd23e973fb',
    'E169 ZPID 落点与 tinfo 整体回退报告',
    'upstream',
  ),
  pin(
    'worldsSource',
    'gayax-web/src/worlds.js',
    33_415,
    '288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a',
    '当前 Web 17 Worlds 与 36 Portal gate 构造源码',
    'source',
  ),
  pin(
    'portalAssetsSource',
    'gayax-web/src/portal-assets.js',
    3_427,
    '4e3ca41c757ba6be67499fef8aece374c859a614caea4bfcf46707ae077e8569',
    '当前 Web Portal 模型/贴图 allowlist',
    'source',
  ),
  pin(
    'serverSource',
    'gayax-web/src/server.js',
    66_905,
    'b7bb548833cba71a6dedf5cbc2c47db68fa04f58e815a0bbcd45edffaf9e30d4',
    '当前 Web Portal 资源路由',
    'source',
  ),
  pin(
    'worldRendererSource',
    'gayax-web/public/world-renderer.js',
    593_495,
    'df176e6a977b523865b1ffbc14a59f4a2b395cb658ae94c7cf3a6da183d999ed',
    '当前 Web Portal render/filter/model URL 逻辑',
    'source',
  ),
  pin(
    'portalImporterSource',
    'gayax-web/scripts/import-gayax-portal-assets.js',
    36_262,
    'afe156ee98a0f6ee4737b83a63c46970c81d1ee05aed93163a44528638b72aa1',
    '当前 Web Portal 资产转换器',
    'source',
  ),
  pin(
    'portalRuntimeAdmissionSource',
    'gayax-web/src/portal-runtime-admission.js',
    52_639,
    '7ee182746a583d97ab8b76aa0be6c025f9f33e2a30b56ef9cbce325b29c44429',
    'Portal 运行态准入 blocked 合同',
    'source',
  ),
  pin(
    'portal1ParticleContractSource',
    'gayax-web/src/portal1-particle-contract.js',
    107_717,
    '37a6fd652a2e8da5f5f71f34bfd416efc05155a4f0d995d0005763ba055deace',
    'portal_1 静态粒子合同与运行态 blocked 边界',
    'source',
  ),
  pin(
    'zpidArrivalSource',
    'gayax-web/src/zpid-arrival.js',
    3_523,
    '36c340ee4e8de8da6a9feb88d7fdde40ea1222afe82f0557507e1c6dbdb61e36',
    'ZPID 源坐标 + delta / origin 整体回退实现',
    'source',
  ),
  pin(
    'realtimeSource',
    'gayax-web/src/realtime.js',
    152_520,
    '1a5fe234a438ca81a0afe89756fdbf955b6c11e1bc6956111f006d6d2f38af0d',
    '当前 Web 传送、票券与运行态调用源码',
    'source',
  ),
  pin(
    'travelNetworkSource',
    'gayax-web/src/travel-network.js',
    43_152,
    '9b2b21fc7bf0f75d3579b6b33b4b3dab14dd066eb1ae688286af616c04074bd9',
    '17 区 36 门 travel graph 源',
    'source',
  ),
  pin(
    'sceneCollisionSource',
    'gayax-web/src/scene-collision.js',
    35_985,
    '8fe24a1e98fed61c283adddf6ca8edf620ec0d5b2a569af644fdb9f635e2394a',
    '当前 Web 碰撞候选解析边界',
    'source',
  ),
  pin(
    'environmentMeshSource',
    'gayax-web/src/environment-mesh.js',
    36_679,
    '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
    '环境 mesh 与附加 NIF block 解析表',
    'source',
  ),
  pin(
    'nifFormatSource',
    'gayax-web/src/nif-format.js',
    72_067,
    '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
    '低层 NIF 格式解析器',
    'source',
  ),
  pin(
    'dbSource',
    'gayax-web/src/db.js',
    51_067,
    '598c71b45ff4ebd8d9c8ee7026535d1f253b7a3b374dd4cbae34b619f58e0572',
    '当前 Web SQLite 角色 schema 与传送持久化',
    'source',
  ),
  pin(
    'terrainSource',
    'gayax-web/src/terrain.js',
    4_581,
    'f0f80460f0c6e991c14cd322bba0c705b9003917fe320a4a8d4c7abd5580886f',
    'tinfo forbiddance 判定源码',
    'source',
  ),
  pin(
    'gameDataSource',
    'gayax-web/src/game-data.js',
    8_304,
    '0cfddc1eb390684d70ea68fca0e86fbe159738067743c47b58a70c659f650101',
    'active playable zone 来源',
    'source',
  ),
  pin(
    'legacyMysqlSource',
    'gayax-web/scripts/legacy-mysql.js',
    8_474,
    '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
    '原始 FRM/MYD 读取依赖',
    'source',
  ),
]);

const INPUT_PIN_BY_ID = new Map(
  E165_INPUT_PINS.map((entry) => [entry.id, entry]),
);

export function sha256Buffer(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function canonicalJson(value, spacing = 0) {
  const normalize = (input) => {
    if (Array.isArray(input)) return input.map(normalize);
    if (input && typeof input === 'object') {
      return Object.fromEntries(
        Object.entries(input)
          .sort(([left], [right]) => left.localeCompare(right, 'en'))
          .map(([key, entry]) => [key, normalize(entry)]),
      );
    }
    return input;
  };
  return JSON.stringify(normalize(value), null, spacing);
}

export function stableJson(value, spacing = 2) {
  return `${canonicalJson(value, spacing)}\n`;
}

export function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function round3(value) {
  return Math.round(Number(value) * 1000) / 1000;
}

function countBy(entries, selector) {
  const counts = {};
  for (const entry of entries) {
    const key = selector(entry);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => (
      left.localeCompare(right, 'en')
    )),
  );
}

function requireCondition(condition, code, detail = '') {
  if (!condition) {
    throw new Error(detail ? `${code}:${detail}` : code);
  }
}

function baseDocument(schema, title, summary, status = E165_STATUS) {
  return {
    schema,
    schemaVersion: 1,
    workItem: E165_WORK_ITEM,
    issue: E165_ISSUE,
    issueNumber: E165_ISSUE_NUMBER,
    round: E165_ROUND,
    date: E165_DATE,
    generatedAt: E165_GENERATED_AT,
    status,
    title,
    summary,
    outputDirectory: E165_OUTPUT_DIRECTORY_RELATIVE,
    runtimeClaim: false,
    originalParityClaim: false,
    staticOnly: true,
  };
}

class AssertionLedger {
  constructor() {
    this.records = [];
    this.ids = new Set();
  }

  record(id, area, description, actual, expected) {
    requireCondition(typeof id === 'string' && id.length > 0, 'E165_ASSERTION_ID_REQUIRED');
    requireCondition(!this.ids.has(id), 'E165_ASSERTION_ID_DUPLICATE', id);
    this.ids.add(id);
    const passed = canonicalJson(actual) === canonicalJson(expected);
    const entry = {
      actual: cloneJson(actual),
      area,
      description,
      expected: cloneJson(expected),
      id,
      passed,
    };
    this.records.push(entry);
    if (!passed) {
      throw new Error(
        `E165_ASSERTION_FAILED:${id}:actual=${canonicalJson(actual)}:expected=${canonicalJson(expected)}`,
      );
    }
    return actual;
  }

  equal(id, area, description, actual, expected) {
    return this.record(id, area, description, actual, expected);
  }

  true(id, area, description, condition) {
    return this.record(id, area, description, Boolean(condition), true);
  }

  summary() {
    return {
      areaCounts: countBy(this.records, (entry) => entry.area),
      assertions: this.records.length,
      failedAssertions: this.records.filter((entry) => !entry.passed).length,
      passedAssertions: this.records.filter((entry) => entry.passed).length,
      uniqueAssertionIds: this.ids.size,
    };
  }
}

export function validatePinnedBuffer(inputPin, buffer) {
  requireCondition(
    inputPin && typeof inputPin === 'object' && inputPin.id,
    'E165_PIN_REQUIRED',
  );
  requireCondition(Buffer.isBuffer(buffer), 'E165_PIN_BUFFER_REQUIRED', inputPin.id);
  const actualBytes = buffer.length;
  const actualSha256 = sha256Buffer(buffer);
  requireCondition(
    actualBytes === inputPin.bytes && actualSha256 === inputPin.sha256,
    'E165_INPUT_PIN_MISMATCH',
    `${inputPin.id}:${actualBytes}/${actualSha256}`,
  );
  return {
    bytes: actualBytes,
    id: inputPin.id,
    logicalPath: inputPin.logicalPath,
    sha256: actualSha256,
  };
}

export function readPinnedInput(
  inputPin,
  { root = repoRoot, bufferCache = null } = {},
) {
  requireCondition(
    inputPin && typeof inputPin.logicalPath === 'string',
    'E165_PIN_REQUIRED',
  );
  const cacheKey = `${path.resolve(root)}::${inputPin.logicalPath}`;
  let buffer = bufferCache?.get(cacheKey) ?? null;
  if (!buffer) {
    const absolutePath = path.resolve(root, inputPin.logicalPath);
    const stat = fs.lstatSync(absolutePath);
    requireCondition(
      !stat.isSymbolicLink() && stat.isFile(),
      'E165_INPUT_NON_REGULAR',
      inputPin.logicalPath,
    );
    buffer = fs.readFileSync(absolutePath);
    bufferCache?.set(cacheKey, buffer);
  }
  validatePinnedBuffer(inputPin, buffer);
  return buffer;
}

function loadPinnedInputs(ledger) {
  const files = new Map();
  const records = [];
  const bufferCache = new Map();
  for (const inputPin of E165_INPUT_PINS) {
    requireCondition(
      !files.has(inputPin.id),
      'E165_PIN_DUPLICATE_ID',
      inputPin.id,
    );
    const buffer = readPinnedInput(inputPin, { bufferCache });
    const identity = validatePinnedBuffer(inputPin, buffer);
    files.set(inputPin.id, buffer);
    records.push({
      ...identity,
      group: inputPin.group,
      role: inputPin.role,
      verified: true,
    });
    ledger.record(
      `input.pin.${inputPin.id}`,
      'input-pin',
      `${inputPin.logicalPath} 字节与 SHA-256 匹配固定 pin`,
      { bytes: identity.bytes, sha256: identity.sha256 },
      { bytes: inputPin.bytes, sha256: inputPin.sha256 },
    );
  }
  return {
    files,
    records: records.sort((left, right) => (
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0
    )),
  };
}

function decodeLegacyTable({
  frmBuffer,
  mydBuffer,
  name,
  ledger,
}) {
  const table = readLegacyTableBuffers(frmBuffer, mydBuffer);
  const rows = [];
  for (let physicalIndex = 0; physicalIndex < table.physicalRowCount; physicalIndex += 1) {
    const offset = physicalIndex * table.recordLength;
    const rawRecord = mydBuffer.subarray(offset, offset + table.recordLength);
    if (rawRecord[0] !== 0xff) continue;
    rows.push({
      physicalIndex,
      rawRecord,
      rawRecordSha256: sha256Buffer(rawRecord),
      row: table.rows[rows.length],
      sourceOffset: offset,
    });
  }
  requireCondition(
    rows.length === table.rows.length,
    'E165_LEGACY_ACTIVE_ROW_MAPPING_FAILED',
    name,
  );
  ledger.equal(
    `raw-db.${name}.shape`,
    'raw-db',
    `${name} 表记录、物理/活跃行与列数由原始 FRM/MYD 重算`,
    {
      activeRowCount: table.rows.length,
      columnCount: table.columns.length,
      physicalRowCount: table.physicalRowCount,
      recordLength: table.recordLength,
    },
    {
      activeRowCount: name === 'Portal' ? 42 : 110,
      columnCount: name === 'Portal' ? 8 : 17,
      physicalRowCount: name === 'Portal' ? 42 : 110,
      recordLength: name === 'Portal' ? 31 : 63,
    },
  );
  return {
    activeRowCount: table.rows.length,
    columnNames: table.columns.map((column) => column.name),
    physicalRowCount: table.physicalRowCount,
    recordLength: table.recordLength,
    rows,
  };
}

function computeRawDatabase(inputs, ledger) {
  const portal = decodeLegacyTable({
    frmBuffer: inputs.files.get('portalFrm'),
    ledger,
    mydBuffer: inputs.files.get('portalMyd'),
    name: 'Portal',
  });
  const zoneDataTable = readLegacyTableBuffers(
    inputs.files.get('zoneDataFrm'),
    inputs.files.get('zoneDataMyd'),
  );
  const zoneData = [];
  for (let physicalIndex = 0; physicalIndex < zoneDataTable.physicalRowCount; physicalIndex += 1) {
    const offset = physicalIndex * zoneDataTable.recordLength;
    const rawRecord = inputs.files
      .get('zoneDataMyd')
      .subarray(offset, offset + zoneDataTable.recordLength);
    if (rawRecord[0] !== 0xff) continue;
    zoneData.push({
      physicalIndex,
      rawRecordSha256: sha256Buffer(rawRecord),
      row: zoneDataTable.rows[zoneData.length],
      sourceOffset: offset,
    });
  }
  ledger.equal(
    'raw-db.ZoneData.shape',
    'raw-db',
    'ZoneData 原始 FRM/MYD 为 55 行、341 B/行、23 列',
    {
      activeRowCount: zoneData.length,
      columnCount: zoneDataTable.columns.length,
      physicalRowCount: zoneDataTable.physicalRowCount,
      recordLength: zoneDataTable.recordLength,
    },
    {
      activeRowCount: 55,
      columnCount: 23,
      physicalRowCount: 55,
      recordLength: 341,
    },
  );
  const zoningPoints = decodeLegacyTable({
    frmBuffer: inputs.files.get('zoningPointFrm'),
    ledger,
    mydBuffer: inputs.files.get('zoningPointMyd'),
    name: 'ZoningPoint',
  });

  const activeZoneSet = new Set(E165_ACTIVE_ZONE_IDS);
  const activeZoneRows = zoneData
    .filter((entry) => activeZoneSet.has(entry.row.ZoneID))
    .sort((left, right) => left.row.ZoneID - right.row.ZoneID);
  ledger.equal(
    'raw-db.ZoneData.active17',
    'raw-db',
    'ZoneData 精确包含 17 个 active playable Zone',
    activeZoneRows.map((entry) => entry.row.ZoneID),
    [...E165_ACTIVE_ZONE_IDS],
  );
  const zoneDataByZone = new Map(
    activeZoneRows.map((entry) => [entry.row.ZoneID, entry]),
  );

  const projectedWorldBounds = new Map();
  for (const world of WORLDS.values()) {
    const entry = zoneDataByZone.get(Number(world.id));
    requireCondition(Boolean(entry), 'E165_ACTIVE_ZONE_BOUNDS_MISSING', world.id);
    const raw = entry.row;
    const expected = {
      bounds: {
        maxX: round3(raw.x_max),
        maxY: round3(raw.y_max),
        minX: round3(raw.x_min),
        minY: round3(raw.y_min),
      },
      origin: {
        localX: round3(raw.x_org - raw.x_min),
        localY: round3(raw.y_org - raw.y_min),
        x: round3(raw.x_org),
        y: round3(raw.y_org),
        z: round3(raw.z_org),
      },
      physicalIndex: entry.physicalIndex,
      rawRecordSha256: entry.rawRecordSha256,
      sourceOffset: entry.sourceOffset,
      zoneId: raw.ZoneID,
    };
    projectedWorldBounds.set(raw.ZoneID, expected);
    ledger.equal(
      `raw-db.zoneWorld.${raw.ZoneID}`,
      'raw-db-join',
      `Zone ${raw.ZoneID} 当前 Web bounds/origin 与原始 ZoneData 对账`,
      {
        bounds: world.original.server.bounds,
        origin: world.original.server.origin,
      },
      {
        bounds: {
          ...expected.bounds,
          height: round3(raw.y_max - raw.y_min),
          width: round3(raw.x_max - raw.x_min),
        },
        origin: expected.origin,
      },
    );
  }

  const sourceActiveRows = zoningPoints.rows.filter(
    (entry) => activeZoneSet.has(entry.row.ZoneID),
  );
  const activeBothRows = zoningPoints.rows.filter(
    (entry) => (
      activeZoneSet.has(entry.row.ZoneID)
      && activeZoneSet.has(entry.row.ToZoneID)
    ),
  );
  const sourceActiveInactiveTargetRows = zoningPoints.rows.filter(
    (entry) => (
      activeZoneSet.has(entry.row.ZoneID)
      && !activeZoneSet.has(entry.row.ToZoneID)
    ),
  );
  const inactiveSourceActiveTargetRows = zoningPoints.rows.filter(
    (entry) => (
      !activeZoneSet.has(entry.row.ZoneID)
      && activeZoneSet.has(entry.row.ToZoneID)
    ),
  );
  ledger.equal(
    'raw-db.zoningPoint.activePartition',
    'raw-db',
    '110 条原始 ZoningPoint 的 active 两端分区为 37/34/3/3',
    {
      activeBoth: activeBothRows.length,
      inactiveSourceActiveTarget:
        inactiveSourceActiveTargetRows.length,
      sourceActive: sourceActiveRows.length,
      sourceActiveInactiveTarget:
        sourceActiveInactiveTargetRows.length,
    },
    {
      activeBoth: 34,
      inactiveSourceActiveTarget: 3,
      sourceActive: 37,
      sourceActiveInactiveTarget: 3,
    },
  );

  const describeZp = (entry) => ({
    delta: {
      dh: entry.row.dh,
      dx: entry.row.dx,
      dy: entry.row.dy,
      dz: entry.row.dz,
    },
    destinationZoneId: entry.row.ToZoneID,
    physicalIndex: entry.physicalIndex,
    rawRecordSha256: entry.rawRecordSha256,
    sourceOffset: entry.sourceOffset,
    zoneId: entry.row.ZoneID,
    zpid: entry.row.ZPID,
  });

  const zone410InactiveTargetRows = sourceActiveInactiveTargetRows
    .filter((entry) => entry.row.ZoneID === 410)
    .map(describeZp);
  ledger.equal(
    'raw-db.zoningPoint.410InactiveTargets',
    'raw-db',
    'Zone 410 的 3 条 inactive 目标行仅作历史拆分证据，禁止冒充 active gate',
    zone410InactiveTargetRows.map((entry) => [
      entry.physicalIndex,
      entry.destinationZoneId,
      entry.zpid,
    ]),
    [
      [61, 403, 62],
      [80, 400, 81],
      [84, 407, 85],
    ],
  );

  const portalAnchorRows = portal.rows
    .filter((entry) => E165_HEURISTIC_ANCHOR_IDS.includes(entry.row.portalID))
    .map((entry) => ({
      area: entry.row.area,
      nameId: entry.row.name,
      physicalIndex: entry.physicalIndex,
      portalId: entry.row.portalID,
      radius: entry.row.radius,
      rawRecordSha256: entry.rawRecordSha256,
      serverCoordinates: {
        x: entry.row.x,
        y: entry.row.y,
        z: entry.row.z,
      },
      sourceOffset: entry.sourceOffset,
      zoneId: entry.row.zoneID,
    }))
    .sort((left, right) => left.portalId - right.portalId);
  ledger.equal(
    'raw-db.Portal.anchors6',
    'raw-db',
    'Portal 6 个 heuristic anchor 原始行与 SHA-256 由字节重算',
    portalAnchorRows.map((entry) => [
      entry.portalId,
      entry.physicalIndex,
      entry.rawRecordSha256,
    ]),
    [
      [
        10101,
        8,
        '1b326ec9ccfdd8a2647d9608f57385cfe617c9cbf89f361ef3f73752735557f7',
      ],
      [
        12001,
        15,
        '917fb05c3a5e5344b6e87dd3be76a18a6346af5674fb680749b0e2affb676d5d',
      ],
      [
        20101,
        20,
        '282e3d26c82dcbeb524acb6aee75d3f894293e848e1754d51a5e6cf15f8dfe8d',
      ],
      [
        22001,
        26,
        '84ec25c319fd4fc04fd5b41b1d333953537192347dbdcbb4530752b890ae56f9',
      ],
      [
        30101,
        31,
        '2c10a0741ce8ab172c67d8b9a4f7e2e7418103a6501e6d31f16336db746163ae',
      ],
      [
        32001,
        37,
        '5095babe0931fe753d11aebc18c38e94cdd1dea3d30fcc6a4155de8f6406ab3b',
      ],
    ],
  );

  return {
    portal: {
      activeRowCount: portal.activeRowCount,
      anchors: portalAnchorRows,
      columnNames: portal.columnNames,
      physicalRowCount: portal.physicalRowCount,
      recordLength: portal.recordLength,
    },
    zoningPoints: {
      activeRowCount: zoningPoints.activeRowCount,
      activeBothRows,
      columnNames: zoningPoints.columnNames,
      inactiveZoningPointRows: zoningPoints.rows.filter(
        (entry) => !(
          activeZoneSet.has(entry.row.ZoneID)
          && activeZoneSet.has(entry.row.ToZoneID)
        ),
      ),
      inactiveSourceActiveTargetRows,
      physicalRowCount: zoningPoints.physicalRowCount,
      recordLength: zoningPoints.recordLength,
      sourceActiveInactiveTargetRows,
      sourceActiveRows,
      zone410InactiveSourceRows: inactiveSourceActiveTargetRows
        .filter((entry) => entry.row.ToZoneID === 410)
        .map(describeZp),
      zone410InactiveTargetRows,
    },
    zones: {
      activeRows: activeZoneRows.map((entry) => ({
        bounds: projectedWorldBounds.get(entry.row.ZoneID).bounds,
        origin: projectedWorldBounds.get(entry.row.ZoneID).origin,
        physicalIndex: entry.physicalIndex,
        rawRecordSha256: entry.rawRecordSha256,
        sourceOffset: entry.sourceOffset,
        zoneId: entry.row.ZoneID,
      })),
      activeZoneIds: [...E165_ACTIVE_ZONE_IDS],
      physicalRowCount: zoneDataTable.physicalRowCount,
      recordLength: zoneDataTable.recordLength,
      rows: zoneData,
    },
  };
}

function parseNoconvert(buffer) {
  return buffer
    .toString('utf8')
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => {
      const [id, fileName, animationMarker] = line.split(/\s+/u);
      return {
        animationMarker,
        fileName,
        id: Number(id),
        normalizedFileName: fileName.toLowerCase(),
      };
    });
}

function formatTobFields(raw) {
  return {
    boundExtent: raw.readFloatLE(28),
    clientX: raw.readFloatLE(8),
    clientY: raw.readFloatLE(12),
    clientZ: raw.readFloatLE(16),
    transformA: raw.readFloatLE(20),
    transformB: raw.readFloatLE(24),
  };
}

function auditTobDirectory(relativeDirectory) {
  const absoluteDirectory = path.resolve(repoRoot, relativeDirectory);
  const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const files = [];
  for (const entry of entries) {
    requireCondition(
      !entry.isSymbolicLink() && entry.isFile(),
      'E165_TOB_NON_REGULAR',
      `${relativeDirectory}/${entry.name}`,
    );
    requireCondition(
      entry.name.endsWith('.tob'),
      'E165_TOB_UNEXPECTED_ENTRY',
      `${relativeDirectory}/${entry.name}`,
    );
    const buffer = fs.readFileSync(path.join(absoluteDirectory, entry.name));
    requireCondition(
      buffer.length % 32 === 0,
      'E165_TOB_RECORD_ALIGNMENT',
      `${relativeDirectory}/${entry.name}`,
    );
    files.push({
      buffer,
      bytes: buffer.length,
      name: entry.name,
      recordCount: buffer.length / 32,
      sha256: sha256Buffer(buffer),
    });
  }
  const aggregate = Buffer.concat(files.map((entry) => entry.buffer));
  return {
    aggregateBytes: aggregate.length,
    aggregateManifestSha256: sha256Buffer(aggregate),
    fileCount: files.length,
    files,
    recordCount: aggregate.length / 32,
    relativeDirectory,
  };
}

function computeTobEvidence(inputs, rawDb, gates, ledger) {
  const mapAudit = auditTobDirectory(TOB_MAP_RELATIVE);
  const infoAudit = auditTobDirectory(TOB_ZONE_INFO_RELATIVE);
  ledger.equal(
    'tob.map.aggregate',
    'tob',
    'map/tob 39 文件按文件名排序拼接后的字节数、记录数与 SHA-256',
    {
      aggregateBytes: mapAudit.aggregateBytes,
      aggregateManifestSha256: mapAudit.aggregateManifestSha256,
      fileCount: mapAudit.fileCount,
      recordCount: mapAudit.recordCount,
    },
    {
      aggregateBytes: 462_560,
      aggregateManifestSha256: TOB_AGGREGATE_SHA256,
      fileCount: 39,
      recordCount: 14_455,
    },
  );
  ledger.equal(
    'tob.zoneInfo.aggregate',
    'tob',
    'zone/info 39 文件聚合与 map/tob 完全一致',
    {
      aggregateBytes: infoAudit.aggregateBytes,
      aggregateManifestSha256: infoAudit.aggregateManifestSha256,
      fileCount: infoAudit.fileCount,
      recordCount: infoAudit.recordCount,
    },
    {
      aggregateBytes: mapAudit.aggregateBytes,
      aggregateManifestSha256: mapAudit.aggregateManifestSha256,
      fileCount: mapAudit.fileCount,
      recordCount: mapAudit.recordCount,
    },
  );
  ledger.true(
    'tob.directories.byteEqual',
    'tob',
    'map/tob 与 zone/info 每个同名文件逐字节一致',
    mapAudit.files.length === infoAudit.files.length
      && mapAudit.files.every((entry, index) => (
        entry.name === infoAudit.files[index].name
        && entry.buffer.equals(infoAudit.files[index].buffer)
      )),
  );

  const noconvertPortal = parseNoconvert(
    inputs.files.get('noconvertPortalAsset'),
  );
  const noconvertTobjects = parseNoconvert(
    inputs.files.get('noconvertTobjects'),
  );
  ledger.equal(
    'noconvert.dualFileIdentity',
    'tob',
    '两份物理 noconvert 文本均为 105 B 且内容一致',
    {
      portalAsset: noconvertPortal,
      tobjects: noconvertTobjects,
    },
    {
      portalAsset: [
        {
          animationMarker: 'ani',
          fileName: 'el_portal.NIF',
          id: 0,
          normalizedFileName: 'el_portal.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'es_portal.NIF',
          id: 1,
          normalizedFileName: 'es_portal.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'ge_portal.NIF',
          id: 2,
          normalizedFileName: 'ge_portal.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'portal_1.NIF',
          id: 3,
          normalizedFileName: 'portal_1.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'ge_fire02.NIF',
          id: 4,
          normalizedFileName: 'ge_fire02.nif',
        },
      ],
      tobjects: [
        {
          animationMarker: 'ani',
          fileName: 'el_portal.NIF',
          id: 0,
          normalizedFileName: 'el_portal.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'es_portal.NIF',
          id: 1,
          normalizedFileName: 'es_portal.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'ge_portal.NIF',
          id: 2,
          normalizedFileName: 'ge_portal.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'portal_1.NIF',
          id: 3,
          normalizedFileName: 'portal_1.nif',
        },
        {
          animationMarker: 'ani',
          fileName: 'ge_fire02.NIF',
          id: 4,
          normalizedFileName: 'ge_fire02.nif',
        },
      ],
    },
  );
  const noconvertById = new Map(
    noconvertPortal.map((entry) => [entry.id, entry]),
  );

  const gateByZpKey = new Map(
    gates
      .filter((gate) => gate.identity.routeZpid !== null)
      .map((gate) => [
        `${gate.identity.zoneId}>${gate.identity.destinationZoneId}>${gate.identity.routeZpid}`,
        gate.code,
      ]),
  );
  const allZpEntries = [...rawDb.zoningPoints.activeBothRows];
  const inactiveZpEntries =
    rawDb.zoningPoints.inactiveZoningPointRows;
  const records = [];
  for (const file of mapAudit.files) {
    for (let offset = 0; offset < file.buffer.length; offset += 32) {
      const raw = file.buffer.subarray(offset, offset + 32);
      const type = raw.readUInt32LE(0);
      if (type !== 6) continue;
      const typeId = raw.readUInt16LE(4);
      const flags = raw.readUInt16LE(6);
      const fields = formatTobFields(raw);
      const serverX = fields.clientX / 20;
      const serverY = fields.clientY / 20;
      const activeMatches = allZpEntries
        .filter((entry) => (
          serverX >= entry.row.x_min
          && serverX <= entry.row.x_max
          && serverY >= entry.row.y_min
          && serverY <= entry.row.y_max
        ))
        .map((entry) => ({
          destinationZoneId: entry.row.ToZoneID,
          gateCode: gateByZpKey.get(
            `${entry.row.ZoneID}>${entry.row.ToZoneID}>${entry.row.ZPID}`,
          ) ?? null,
          physicalIndex: entry.physicalIndex,
          rawRecordSha256: entry.rawRecordSha256,
          zoneId: entry.row.ZoneID,
          zpid: entry.row.ZPID,
        }));
      const inactiveOverlaps = inactiveZpEntries
        .filter((entry) => (
          serverX >= entry.row.x_min
          && serverX <= entry.row.x_max
          && serverY >= entry.row.y_min
          && serverY <= entry.row.y_max
        ))
        .map((entry) => ({
          destinationZoneId: entry.row.ToZoneID,
          physicalIndex: entry.physicalIndex,
          sourceZoneId: entry.row.ZoneID,
          zpid: entry.row.ZPID,
        }));
      const noconvert = noconvertById.get(typeId) ?? null;
      const key = `${file.name.replace(/\.tob$/iu, '')}:${offset / 32}`;
      const direct = (
        activeMatches.length === 1
        && typeId === 3
        && noconvert?.normalizedFileName === 'portal_1.nif'
      );
      records.push({
        ...fields,
        activeMatches,
        classification: direct
          ? 'active-zp-direct-portal1-match'
          : activeMatches.length === 0
            ? 'excluded-no-active-zp-match'
            : 'active-zp-non-direct-candidate',
        direct,
        excluded: !direct,
        exclusionReason: direct
          ? null
          : activeMatches.length === 0
            ? 'no-active-source-zoningpoint-containment'
            : 'active-match-not-direct-candidate',
        fileRecordIndex: offset / 32,
        flags,
        inactiveZoningPointOverlaps: inactiveOverlaps,
        key,
        noconvert,
        rawRecordSha256: sha256Buffer(raw),
        serverX,
        serverY,
        sourceFile: file.name,
        sourceOffset: offset,
        type,
        typeId,
      });
    }
  }
  records.sort((left, right) => (
    left.sourceFile.localeCompare(right.sourceFile, 'en')
      || left.fileRecordIndex - right.fileRecordIndex
  ));
  const directRecords = records.filter((entry) => entry.direct);
  const excludedRecords = records.filter((entry) => !entry.direct);
  ledger.equal(
    'tob.type6.counts',
    'tob',
    'type6 精确重算为 10 条，其中 4 条 direct、6 条不可外推',
    {
      directCount: directRecords.length,
      excludedCount: excludedRecords.length,
      totalCount: records.length,
    },
    {
      directCount: 4,
      excludedCount: 6,
      totalCount: 10,
    },
  );
  ledger.equal(
    'tob.type6.directBindings',
    'tob',
    '4 条 active ZP containment 直接绑定 G09/G15/G19/G24 与 portal_1',
    directRecords.map((entry) => [
      entry.key,
      entry.activeMatches[0].gateCode,
      entry.activeMatches[0].physicalIndex,
      entry.typeId,
      entry.rawRecordSha256,
    ]),
    [
      [
        'z103:411',
        'G09',
        42,
        3,
        'ea90a17082017c7c96bf4cf6afe8e2d4a512fd871c56f0ee09eb9d1e67684f14',
      ],
      [
        'z203:28',
        'G15',
        43,
        3,
        'ea7e5731dff600c54dbace57a8a5f87b7a7dabdb0721e81976074f149f56f3cd',
      ],
      [
        'z203:453',
        'G19',
        48,
        3,
        'ebdf4e105b4e399e62209266c33caab4fe07f41ef0c9dba0e3870d4d2dd29050',
      ],
      [
        'z303:75',
        'G24',
        49,
        3,
        '0a4d2dd87f57d680fb4433163d10ff127caa9c1934ee88aa21028fcc7e71b7e4',
      ],
    ],
  );
  ledger.equal(
    'tob.type6.excludedNoPromotion',
    'tob',
    '6 条无 active ZP 命中记录保持 excluded，不因 inactive overlap 外推成门',
    excludedRecords.map((entry) => [
      entry.key,
      entry.typeId,
      entry.activeMatches.length,
      entry.inactiveZoningPointOverlaps.length,
    ]),
    [
      ['z102:856', 2, 0, 3],
      ['z104:389', 2, 0, 1],
      ['z201:604', 1, 0, 2],
      ['z204:1124', 1, 0, 2],
      ['z301:473', 0, 0, 2],
      ['z303:246', 0, 0, 2],
    ],
  );
  ledger.true(
    'tob.excluded.portal1NotInferred',
    'tob',
    'portal_1 仅来自 4 条 direct 字节匹配，不外推到 heuristic/no-evidence',
    directRecords.every((entry) => entry.typeId === 3) === true,
  );

  return {
    directories: [mapAudit, infoAudit],
    noconvert: noconvertPortal,
    noconvertByTypeId: Object.fromEntries(
      noconvertPortal.map((entry) => [entry.id, entry]),
    ),
    records,
    summary: {
      directGateCodes: directRecords.map(
        (entry) => entry.activeMatches[0].gateCode,
      ),
      directRecordCount: directRecords.length,
      excludedRecordCount: excludedRecords.length,
      excludedRecordKeys: excludedRecords.map((entry) => entry.key),
      totalRecordCount: records.length,
      type6RecordCount: records.length,
    },
  };
}

const NIF_PARSE_OPTIONS = Object.freeze({
  extraBlockTypes: [
    ...ENVIRONMENT_EXTRA_BLOCK_TYPES,
    ...NIF_MAGIC_BLOCK_TYPES,
  ],
  parsedExtraBlockTypes: [
    ...ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
    ...NIF_MAGIC_PARSED_BLOCK_TYPES,
  ],
});

function hasNocollisionExtraData(entry) {
  return (entry?.extraDataStrings ?? []).some(
    (value) => typeof value === 'string' && value.includes('nocollision'),
  );
}

function collisionDetails(shape) {
  const flags = Number(shape.flags ?? 0) & 0xffff;
  const appCulled = (flags & 1) !== 0;
  const propagate = (flags >> 1) & 7;
  const ancestors = Array.isArray(shape.ancestorNodes)
    ? shape.ancestorNodes
    : [];
  const nocollisionMarker = hasNocollisionExtraData(shape);
  const ancestorNocollision = ancestors.some(hasNocollisionExtraData);
  const ancestorPropagateSkip = ancestors.some((node) => (
    ((Number(node?.flags ?? 0) >> 1) & 7) === 4
  ));
  const skip = (
    nocollisionMarker
    || ancestorNocollision
    || ancestorPropagateSkip
    || propagate === 4
  );
  return {
    appCulled,
    collisionEligible: !skip,
    propagate,
  };
}

function inspectPortalNif({
  assetId,
  buffer,
  ledger,
  texturePins,
  expected,
}) {
  const parsed = parseNif(buffer, NIF_PARSE_OPTIONS);
  const lods = collectSceneLods(parsed);
  const shapes = [
    ...new Map(
      lods
        .flatMap((lod) => lod.shapes)
        .map((shape) => [shape.blockIndex, shape]),
    ).values(),
  ]
    .sort((left, right) => left.blockIndex - right.blockIndex)
    .map((shape) => {
      const block = parsed.blocks[shape.blockIndex];
      const textureFile = shape.textureInfo?.base?.file ?? null;
      const baseTexture = textureFile?.pngFileName ?? null;
      const sourceFileName = textureFile?.sourceFileName ?? null;
      const triangles = shape.geometry?.triangleCount ?? 0;
      const collision = collisionDetails(shape);
      return {
        appCulled: collision.appCulled,
        baseTexture,
        blockIndex: shape.blockIndex,
        collisionEligible: collision.collisionEligible,
        controllerRef: block?.controllerRef ?? null,
        dataRef: block?.dataRef ?? null,
        flags: Number(shape.flags ?? block?.flags ?? 0),
        geometryType: shape.geometry?.type ?? null,
        propagate: collision.propagate,
        sourceFileName,
        staticRenderable: Boolean(baseTexture && triangles > 0),
        triangleCount: triangles,
        type: block?.type ?? null,
        vertexCount: shape.geometry?.vertexCount ?? 0,
      };
    });
  const shapeByBlock = new Map(
    shapes.map((shape) => [shape.blockIndex, shape]),
  );
  const collisionCandidates = shapes.filter(
    (shape) => shape.collisionEligible && shape.triangleCount > 0,
  );
  const renderableShapes = shapes.filter((shape) => shape.staticRenderable);
  const appCulledShapes = shapes.filter((shape) => shape.appCulled);
  const textureFiles = [...new Set(
    shapes
    .map((shape) => shape.baseTexture)
    .filter(Boolean)
    .sort(),
  )];
  const textureAudit = textureFiles.map((fileName) => {
    const texturePin = texturePins[fileName];
    requireCondition(
      Boolean(texturePin),
      'E165_NIF_TEXTURE_PIN_MISSING',
      `${assetId}:${fileName}`,
    );
    const textureBuffer = readPinnedInput(texturePin);
    const header = parsePngHeader(textureBuffer, fileName);
    return {
      bitDepth: header.bitDepth,
      bytes: textureBuffer.length,
      colorType: header.colorType,
      colorTypeLabel: header.colorType === 6
        ? 'rgba'
        : header.colorType === 3
          ? 'indexed'
          : `type-${header.colorType}`,
      fileName,
      height: header.height,
      logicalPath: texturePin.logicalPath,
      sha256: sha256Buffer(textureBuffer),
      width: header.width,
    };
  });
  const controller = (blockIndex) => {
    const block = parsed.blocks[blockIndex] ?? null;
    if (!block) return null;
    const dataBlock = block.dataRef >= 0
      ? parsed.blocks[block.dataRef] ?? null
      : null;
    return {
      blockIndex,
      parsed: Boolean(block.parsed),
      type: block.type,
      dataBlockIndex: block.dataRef >= 0 ? block.dataRef : null,
      dataParsed: dataBlock ? Boolean(dataBlock.parsed) : null,
      dataType: dataBlock?.type ?? null,
    };
  };
  const particleBlockIndex = shapes.find(
    (shape) => shape.type === 'NiRotatingParticles',
  )?.blockIndex ?? null;
  const particleShape = particleBlockIndex === null
    ? null
    : parsed.blocks[particleBlockIndex];
  const particleDataBlock = particleShape?.dataRef >= 0
    ? parsed.blocks[particleShape.dataRef]
    : null;
  const particleSystem = particleDataBlock?.particleSystem ?? null;
  const particleController = controller(particleShape?.controllerRef ?? -1);
  const growFadeIndex = parsed.blocks.findIndex(
    (block) => block?.type === 'NiParticleGrowFade',
  );
  const keyframeControllerIndex = parsed.blocks.findIndex(
    (block) => block?.type === 'NiKeyframeController',
  );
  const uvControllerIndex = parsed.blocks.findIndex(
    (block) => block?.type === 'NiUVController',
  );

  const audit = {
    assetId,
    blockCount: parsed.blockCount,
    collision: {
      appCulledCandidateCount: collisionCandidates.filter(
        (shape) => shape.appCulled,
      ).length,
      authority: 'candidate-diagnostic-only',
      blockIndexes: collisionCandidates.map((shape) => shape.blockIndex),
      candidateCount: collisionCandidates.length,
      rule:
        'propagate!=4 && no nocollision marker && geometry.triangleCount>0',
      runtimeCollisionObserved: null,
      runtimeCollisionStatus: 'open',
      triangleCount: collisionCandidates.reduce(
        (sum, shape) => sum + shape.triangleCount,
        0,
      ),
      vertexCount: collisionCandidates.reduce(
        (sum, shape) => sum + shape.vertexCount,
        0,
      ),
    },
    evidenceBoundary:
      'NIF 静态字节/flag/controller 解析不等于原版运行态可见、播放或阻挡。',
    keyframe: keyframeControllerIndex >= 0
      ? controller(keyframeControllerIndex)
      : null,
    mis2:
      parsed.header?.version
        ? String(parsed.header.version)
        : null,
    parserOptions: {
      extraBlockTypes: [...NIF_PARSE_OPTIONS.extraBlockTypes],
      parsedExtraBlockTypes: [...NIF_PARSE_OPTIONS.parsedExtraBlockTypes],
    },
    particle: particleBlockIndex === null
      ? null
      : {
          activeParticleCount: particleSystem?.activeParticleCount ?? null,
          controller: particleController,
          dataBlockIndex: particleShape.dataRef,
          dataParsed: Boolean(particleDataBlock?.parsed),
          growFadeBlockIndex: growFadeIndex >= 0 ? growFadeIndex : null,
          hasParticleRotations:
            Boolean(particleSystem?.hasParticleRotations),
          hasParticleSizes: Boolean(particleSystem?.hasParticleSizes),
          particleRadius: particleSystem?.particleRadius ?? null,
          runtimePlaybackObserved: null,
          runtimeStatus: 'open',
          shapeBlockIndex: particleBlockIndex,
          shapeFlags: particleShape.flags,
          shapeType: particleShape.type,
          slotCount:
            particleDataBlock?.vertexCount
            ?? particleShape.geometry?.vertexCount
            ?? 0,
        },
    shapes,
    staticRenderable: {
      blockIndexes: renderableShapes.map((shape) => shape.blockIndex),
      primitiveCount: renderableShapes.length,
      triangleCount: renderableShapes.reduce(
        (sum, shape) => sum + shape.triangleCount,
        0,
      ),
      vertexCount: renderableShapes.reduce(
        (sum, shape) => sum + shape.vertexCount,
        0,
      ),
    },
    textures: {
      bindings: textureAudit,
      fileNames: textureFiles,
      sourceBlockIndexes: shapes
        .filter((shape) => shape.baseTexture)
        .map((shape) => shape.blockIndex),
    },
    typeCounts: parsed.typeCounts,
    uv: uvControllerIndex >= 0 ? controller(uvControllerIndex) : null,
    visibility: {
      appCulledShapeBlockIndexes: appCulledShapes.map(
        (shape) => shape.blockIndex,
      ),
      appCulledShapeCount: appCulledShapes.length,
      renderableShapeBlockIndexes: renderableShapes.map(
        (shape) => shape.blockIndex,
      ),
      renderableShapeCount: renderableShapes.length,
      runtimeVisibilityObserved: null,
      runtimeVisibilityStatus: 'open',
      staticFlagBoundary:
        'm_bAppCulled 只作静态 flag 记录，不能证明原版运行态可见/不可见。',
    },
  };
  requireCondition(
    audit.blockCount === expected.blockCount,
    'E165_NIF_BLOCK_COUNT',
    assetId,
  );
  requireCondition(
    audit.shapes.length === expected.shapeCount,
    'E165_NIF_SHAPE_COUNT',
    assetId,
  );
  requireCondition(
    canonicalJson(audit.visibility.appCulledShapeBlockIndexes)
      === canonicalJson(expected.appCulled),
    'E165_NIF_APP_CULLED',
    assetId,
  );
  requireCondition(
    canonicalJson(audit.collision.blockIndexes)
      === canonicalJson(expected.collision),
    'E165_NIF_COLLISION_CANDIDATES',
    assetId,
  );
  requireCondition(
    canonicalJson(audit.staticRenderable.blockIndexes)
      === canonicalJson(expected.renderable),
    'E165_NIF_RENDERABLE',
    assetId,
  );
  requireCondition(
    audit.staticRenderable.primitiveCount
      === expected.renderablePrimitiveCount,
    'E165_NIF_RENDERABLE_COUNT',
    assetId,
  );
  requireCondition(
    audit.collision.triangleCount === expected.collisionTriangleCount,
    'E165_NIF_COLLISION_TRIANGLES',
    assetId,
  );
  ledger.true(
    `nif.${assetId}.staticBoundary`,
    'nif',
    `${assetId} 静态解析结果保持 runtime open`,
    audit.visibility.runtimeVisibilityStatus === 'open'
      && audit.visibility.runtimeVisibilityObserved === null
      && audit.collision.runtimeCollisionStatus === 'open'
      && audit.collision.runtimeCollisionObserved === null,
  );
  return audit;
}

function computeNifEvidence(inputs, ledger) {
  const portal1 = inspectPortalNif({
    assetId: 'portal_1',
    buffer: inputs.files.get('portal1Nif'),
    expected: {
      appCulled: [],
      blockCount: 24,
      collision: [8],
      collisionTriangleCount: 2,
      renderable: [],
      renderablePrimitiveCount: 0,
      shapeCount: 2,
    },
    ledger,
    texturePins: {
      'portal_1_00.png': INPUT_PIN_BY_ID.get('portal1Png'),
    },
  });
  const esPortal = inspectPortalNif({
    assetId: 'es_portal',
    buffer: inputs.files.get('esPortalNif'),
    expected: {
      appCulled: [25, 29, 32, 35],
      blockCount: 37,
      collision: [25, 29, 32, 35],
      collisionTriangleCount: 160,
      renderable: [9, 17],
      renderablePrimitiveCount: 2,
      shapeCount: 6,
    },
    ledger,
    texturePins: {
      'es_portal_00.png': INPUT_PIN_BY_ID.get('esPortal00Png'),
      'es_portal_01.png': INPUT_PIN_BY_ID.get('esPortal01Png'),
    },
  });
  const gePortal = inspectPortalNif({
    assetId: 'ge_portal',
    buffer: inputs.files.get('gePortalNif'),
    expected: {
      appCulled: [
        26,
        30,
        33,
        36,
        39,
        42,
        45,
        48,
        51,
        54,
        57,
        60,
        63,
        66,
        69,
        72,
        75,
        78,
        81,
        84,
        87,
        90,
        93,
        96,
        99,
        102,
        105,
        108,
        111,
        114,
        117,
        120,
        123,
        126,
      ],
      blockCount: 128,
      collision: [
        26,
        30,
        33,
        36,
        39,
        42,
        45,
        48,
        51,
        54,
        57,
        60,
        63,
        66,
        69,
        72,
        75,
        78,
        81,
        84,
        87,
        90,
        93,
        96,
        99,
        102,
        105,
        108,
        111,
        114,
        117,
        120,
        123,
        126,
      ],
      collisionTriangleCount: 76,
      renderable: [7, 18],
      renderablePrimitiveCount: 2,
      shapeCount: 36,
    },
    ledger,
    texturePins: {
      'ge_portal_00.png': INPUT_PIN_BY_ID.get('gePortal00Png'),
      'ge_portal_01.png': INPUT_PIN_BY_ID.get('gePortal01Png'),
    },
  });

  ledger.equal(
    'nif.portal1.particleSummary',
    'nif',
    'portal_1 block16/17/18/23 粒子数据与未解析控制器边界',
    {
      activeParticleCount: portal1.particle.activeParticleCount,
      controllerBlockIndex: portal1.particle.controller.blockIndex,
      controllerParsed: portal1.particle.controller.parsed,
      dataBlockIndex: portal1.particle.dataBlockIndex,
      growFadeBlockIndex: portal1.particle.growFadeBlockIndex,
      particleRadius: portal1.particle.particleRadius,
      shapeBlockIndex: portal1.particle.shapeBlockIndex,
      slotCount: portal1.particle.slotCount,
    },
    {
      activeParticleCount: 1279,
      controllerBlockIndex: 17,
      controllerParsed: false,
      dataBlockIndex: 23,
      growFadeBlockIndex: 18,
      particleRadius: 13.5,
      shapeBlockIndex: 16,
      slotCount: 8060,
    },
  );
  ledger.equal(
    'nif.esPortal.keyframeBoundary',
    'nif',
    'es_portal block7 NiKeyframeController parsed、block8 NiKeyframeData unparsed',
    {
      dataBlockIndex: esPortal.keyframe.dataBlockIndex,
      dataParsed: esPortal.keyframe.dataParsed,
      dataType: esPortal.keyframe.dataType,
      parsed: esPortal.keyframe.parsed,
      type: esPortal.keyframe.type,
    },
    {
      dataBlockIndex: 8,
      dataParsed: false,
      dataType: 'NiKeyframeData',
      parsed: true,
      type: 'NiKeyframeController',
    },
  );
  ledger.equal(
    'nif.gePortal.uvBoundary',
    'nif',
    'ge_portal block8 NiUVController 与 block9 NiUVData 均 parsed',
    {
      dataBlockIndex: gePortal.uv.dataBlockIndex,
      dataParsed: gePortal.uv.dataParsed,
      dataType: gePortal.uv.dataType,
      parsed: gePortal.uv.parsed,
      type: gePortal.uv.type,
    },
    {
      dataBlockIndex: 9,
      dataParsed: true,
      dataType: 'NiUVData',
      parsed: true,
      type: 'NiUVController',
    },
  );
  ledger.equal(
    'nif.portal1.textureHeader',
    'nif',
    'portal_1_00.png 为 64×64 RGBA PNG',
    portal1.textures.bindings[0],
    {
      bitDepth: 8,
      bytes: 6_368,
      colorType: 6,
      colorTypeLabel: 'rgba',
      fileName: 'portal_1_00.png',
      height: 64,
      logicalPath: PORTAL1_TEXTURE_RELATIVE,
      sha256:
        'cb4aa0a9b0a878ef11ce9799de62eef514906903a8fb15e2853001f408c76d7f',
      width: 64,
    },
  );
  ledger.equal(
    'nif.textureHeaders',
    'nif',
    'es/ge 四张贴图尺寸与颜色类型由 PNG IHDR 重算',
    [...esPortal.textures.bindings, ...gePortal.textures.bindings]
      .map((entry) => [
        entry.fileName,
        entry.width,
        entry.height,
        entry.colorTypeLabel,
      ]),
    [
      ['es_portal_00.png', 128, 128, 'rgba'],
      ['es_portal_01.png', 64, 64, 'indexed'],
      ['ge_portal_00.png', 64, 64, 'indexed'],
      ['ge_portal_01.png', 64, 64, 'indexed'],
    ],
  );
  return {
    es_portal: esPortal,
    ge_portal: gePortal,
    parserOptions: {
      extraBlockTypes: [...NIF_PARSE_OPTIONS.extraBlockTypes],
      parsedExtraBlockTypes: [
        ...NIF_PARSE_OPTIONS.parsedExtraBlockTypes,
      ],
    },
    portal_1: portal1,
  };
}

export const E165_EVIDENCE_LAYERS = Object.freeze([
  {
    authority: 'original-bytes-observed-static',
    code: 'A',
    description:
      '原始 FRM/MYD/TOB/NIF/PNG 字节按固定 pin 逐字节读取、解码或哈希核对。A 只证明静态原始字节事实，不证明运行态效果。',
  },
  {
    authority: 'pinned-static-contract-or-source-flow',
    code: 'B',
    description:
      '固定上游静态合同、原始二进制静态控制流或当前源码结构可复算对账；B 不允许升级为原版 live 观测。',
  },
  {
    authority: 'candidate-heuristic-or-current-web-only',
    code: 'C',
    description:
      '名称/坐标启发式、NIF collision candidate、Web 临时回退、合成探针或当前 Web 基线；C 只能作候选或差异诊断。',
  },
  {
    authority: 'runtime-positive-observation-required',
    code: 'R',
    description:
      '运行态可见、动画、碰撞、Event、落点或重连结论必须由原版同步 client/server/GPU/DB 样本正向观测；当前 36 门均为 open/null。',
  },
]);

export const E165_RUNTIME_METHODS = Object.freeze([
  {
    id: 'M01',
    name: 'isolated-original-db-snapshot',
    purpose:
      '冻结原始 ZoneData/ZoningPoint/Portal/Event/SpawnGroup/Object 行身份与隔离副本，禁止写生产库。',
  },
  {
    id: 'M02',
    name: 'populated-valid-event-corpus',
    purpose:
      '提供非空 Event、非零 SpawnGroup.EventID 与可复现 cause/effect 序列，闭合逐门 Event 绑定。',
  },
  {
    id: 'M03',
    name: 'synchronized-client-server-runtime-trace',
    purpose:
      '在同一时间窗同步记录原版客户端收包/发包、资源加载、可见性、动画、碰撞、actor/门状态与服务端事件执行。',
  },
  {
    id: 'M04',
    name: 'gpu-and-collision-frame-capture',
    purpose:
      '记录原版 D3D 帧、深度/排序、画面可见性与玩家碰撞/阻挡查询，区分静态 flag 与运行态效果。',
  },
  {
    id: 'M05',
    name: 'isolated-db-write-and-failure-injection',
    purpose:
      '在隔离部署 schema 上回放票券、落点、持久化与断线重连，并注入 save/switch/disconnect 故障。',
  },
  {
    id: 'M06',
    name: 'web-runtime-parity-diff',
    purpose:
      '仅在原版运行门闭合后，对同一输入序列比对 Web 状态、模型、位置、Event 与画面。',
  },
]);

export const E165_FORBIDDEN_SUBSTITUTIONS = Object.freeze([
  '不得把 Portal 锚点坐标或 Web exactAnchor 投影提升为原版确定性门模型绑定。',
  '不得把 noconvert 中 model ID 的存在或 inactive ZoningPoint overlap 外推到无 active ZP 命中的门。',
  '不得把 NIF collision candidate、m_bAppCulled、UV/keyframe/particle 静态载荷写成原版运行态碰撞、可见或播放证明。',
  '不得把 Web triggerBox/combinedZone 适配盒写成原版空间树或 410↔499 独立 ZPID 记录。',
  '不得把 eventMsg 通用链、空 E94 Event 表和零 EventID SpawnGroup 写成逐门 Event 已绑定。',
  '不得把 E97 合成探针、当前 Web 代码存在或 E177 只读 SSH/DB 可达性写成 live 捕获。',
  '不得把成功落点或 safepoint 静态规则写成 36 门运行态落点已观测；当前 Web 数据库尚未持久化 z。',
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function computeCurrentWebEvidence(inputs, rawDb, nif, ledger) {
  const worldsSource = inputs.files.get('worldsSource').toString('utf8');
  const rendererSource = inputs.files
    .get('worldRendererSource')
    .toString('utf8');
  const serverSource = inputs.files.get('serverSource').toString('utf8');
  const portalAssetsSource = inputs.files
    .get('portalAssetsSource')
    .toString('utf8');
  const importerSource = inputs.files
    .get('portalImporterSource')
    .toString('utf8');
  const runtimeAdmissionSource = inputs.files
    .get('portalRuntimeAdmissionSource')
    .toString('utf8');
  const portal1ContractSource = inputs.files
    .get('portal1ParticleContractSource')
    .toString('utf8');
  const assetManifest = JSON.parse(
    inputs.files.get('portalAssetManifest').toString('utf8'),
  );

  const worlds = [...WORLDS.values()];
  const worldIds = worlds
    .map((world) => Number(world.id))
    .sort((left, right) => left - right);
  ledger.equal(
    'web.worlds17',
    'current-web',
    '当前 Web WORLDS 精确包含 17 个 active playable Zone',
    worldIds,
    [...E165_ACTIVE_ZONE_IDS],
  );

  const rawGates = [];
  for (const world of worlds) {
    for (const portal of world.portals ?? []) {
      rawGates.push({
        portal,
        world,
      });
    }
  }
  ledger.equal(
    'web.portalCount36',
    'current-web',
    '当前 Web 17 区合计导出 36 个门户实体',
    rawGates.length,
    36,
  );
  const rawGateByDirection = new Map();
  for (const entry of rawGates) {
    const direction = entry.portal.routeDirectionId;
    requireCondition(
      !rawGateByDirection.has(direction),
      'E165_WEB_GATE_DIRECTION_DUPLICATE',
      direction,
    );
    rawGateByDirection.set(direction, entry);
  }
  ledger.equal(
    'web.directionOrderFixed',
    'current-web',
    '36 个当前 Web routeDirectionId 与 E155 固定顺序逐项一致',
    E165_GATE_DIRECTIONS.map((direction) => (
      rawGateByDirection.has(direction)
    )),
    E165_GATE_DIRECTIONS.map(() => true),
  );

  const filterNeedle =
    'portal?.visible !== false && portal?.visibleInWorld !== false';
  const filterOccurrences = rendererSource.split(filterNeedle).length - 1;
  const allVisible = rawGates.every(
    (entry) => entry.portal.visible === false
      && entry.portal.visibleInWorld === false,
  );
  const simulatedRenderData = rawGates.filter(
    (entry) => (
      entry.portal.visible !== false
      && entry.portal.visibleInWorld !== false
    ),
  );
  const currentModelCounts = countBy(
    rawGates,
    (entry) => entry.portal.modelAssetId,
  );
  const exactAnchors = rawGates.filter(
    (entry) => entry.portal.exactAnchor === true,
  );
  ledger.equal(
    'web.renderAndVisibilityBaseline',
    'current-web',
    '当前 Web 36 门 visible/visibleInWorld=false，17 区 resolvePortalRenderData 合计 0',
    {
      allGatesVisibleFalseAndInWorldFalse: allVisible,
      filterOccurrences,
      renderDataCount: simulatedRenderData.length,
      visibleCount: rawGates.filter(
        (entry) => entry.portal.visible !== false,
      ).length,
      visibleInWorldCount: rawGates.filter(
        (entry) => entry.portal.visibleInWorld !== false,
      ).length,
    },
    {
      allGatesVisibleFalseAndInWorldFalse: true,
      filterOccurrences: 3,
      renderDataCount: 0,
      visibleCount: 0,
      visibleInWorldCount: 0,
    },
  );
  ledger.equal(
    'web.currentModelCounts',
    'current-web',
    '当前 Web 仅解析为 6 个 es_portal 与 30 个 ge_portal',
    currentModelCounts,
    {
      es_portal: 6,
      ge_portal: 30,
    },
  );
  ledger.equal(
    'web.exactAnchorBindings6',
    'current-web',
    '6 个 exactAnchor 仅来自 heuristic gateway 路线',
    exactAnchors
      .map((entry) => entry.portal.routeDirectionId)
      .sort(),
    Object.keys(E165_HEURISTIC_ANCHOR_BY_DIRECTION).sort(),
  );

  const importerSpecBlock =
    /const modelSpecs = \[([\s\S]*?)\n\];/u.exec(importerSource)?.[1] ?? '';
  const importerSpecIds = [
    ...importerSpecBlock.matchAll(/\bid:\s*'([^']+)'/gu),
  ].map((match) => match[1]);
  const manifestModelIds = (assetManifest.models ?? []).map(
    (entry) => entry.id,
  );
  const allowlistMatch =
    /export const PORTAL_ASSET_MODEL_IDS = Object\.freeze\(\[([\s\S]*?)\]\);/u
      .exec(portalAssetsSource);
  const allowlistIds = allowlistMatch
    ? [...allowlistMatch[1].matchAll(/'([^']+)'/gu)].map((match) => match[1])
    : [];
  const meshesRegex =
    /\/\^\\\/api\\\/portal-assets\\\/meshes\\\/\(es_portal\|ge_portal\)\\\.json\$\/i/u
      .test(serverSource);
  const texturesRegex =
    /\/\^\\\/api\\\/portal-assets\\\/textures\\\/\(\(\?:es\|ge\)_portal_0\[01\]\\\.png\)\$\/i/u
      .test(serverSource);
  const rendererModelRegex = rendererSource.includes(
    '/^(?:es|ge)_portal$/.test(id)',
  );
  const rendererPortal1Accepted = /portal_1/u.test(
    /portalModelUrl[\s\S]{0,900}/u.exec(rendererSource)?.[0] ?? '',
  );
  const portal1JsonPresent = fs.existsSync(
    path.resolve(
      projectRoot,
      'imports',
      'gayax-portal-assets',
      'models',
      'portal_1.json',
    ),
  );
  const portal1WebPosture = {
    allowlisted: allowlistIds.includes('portal_1'),
    allowlistIds,
    archivedAssetPresent: true,
    convertedModelPackagePresent: portal1JsonPresent,
    importerModelSpecPresent: importerSpecIds.includes('portal_1'),
    importerModelSpecIds: importerSpecIds,
    manifestModelIds,
    manifestModels: assetManifest.models?.length ?? 0,
    manifestPackages: assetManifest.summary?.packages ?? 0,
    meshesRouteAllowsEsGeOnly: meshesRegex,
    modelRouteRegistered: false,
    particleContractStatus: portal1ContractSource.includes(
      'blocked-fail-closed',
    )
      ? 'blocked-fail-closed'
      : 'unknown',
    portalModelUrlAccepted: false,
    rendererBaseModelRegexAllowsEsGeOnly: rendererModelRegex,
    rendererPortal1Accepted,
    runtimeAdmissionStatus: runtimeAdmissionSource.includes(
      'shadow-contract-ready-runtime-blocked',
    )
      ? 'shadow-contract-ready-runtime-blocked'
      : 'unknown',
    staticRenderablePrimitiveCount:
      nif.portal_1.staticRenderable.primitiveCount,
    textureRouteAllowsEsGeOnly: texturesRegex,
  };
  ledger.equal(
    'web.portal1Posture',
    'current-web',
    'portal_1 已归档但未转换、未进 allowlist/importer/manifest/route/renderer，运行态合同 blocked',
    {
      allowlisted: portal1WebPosture.allowlisted,
      convertedModelPackagePresent:
        portal1WebPosture.convertedModelPackagePresent,
      importerModelSpecPresent:
        portal1WebPosture.importerModelSpecPresent,
      manifestModelIds: portal1WebPosture.manifestModelIds,
      meshesRouteAllowsEsGeOnly:
        portal1WebPosture.meshesRouteAllowsEsGeOnly,
      portalModelUrlAccepted: portal1WebPosture.portalModelUrlAccepted,
      rendererBaseModelRegexAllowsEsGeOnly:
        portal1WebPosture.rendererBaseModelRegexAllowsEsGeOnly,
      rendererPortal1Accepted:
        portal1WebPosture.rendererPortal1Accepted,
      runtimeAdmissionStatus:
        portal1WebPosture.runtimeAdmissionStatus,
      textureRouteAllowsEsGeOnly:
        portal1WebPosture.textureRouteAllowsEsGeOnly,
    },
    {
      allowlisted: false,
      convertedModelPackagePresent: false,
      importerModelSpecPresent: false,
      manifestModelIds: ['es_portal', 'ge_portal'],
      meshesRouteAllowsEsGeOnly: true,
      portalModelUrlAccepted: false,
      rendererBaseModelRegexAllowsEsGeOnly: true,
      rendererPortal1Accepted: false,
      runtimeAdmissionStatus:
        'shadow-contract-ready-runtime-blocked',
      textureRouteAllowsEsGeOnly: true,
    },
  );
  ledger.true(
    'web.worldsVisibleAndAnchorAnchors',
    'current-web',
    '当前 Web 源码仍固定 visible=false、visibleInWorld=false 并仅对 exactAnchor 回退 es_portal',
    worldsSource.includes('visible: false,')
      && worldsSource.includes('visibleInWorld: false,')
      && worldsSource.includes("usesRealAnchor ? 'es_portal' : 'ge_portal'"),
  );

  return {
    activeWorldCount: worlds.length,
    assetManifest: {
      modelIds: manifestModelIds,
      models: assetManifest.models?.length ?? 0,
      packages: assetManifest.summary?.packages ?? 0,
      textures: assetManifest.textures?.length ?? 0,
    },
    currentWebModelCounts: currentModelCounts,
    filter: filterNeedle,
    filterOccurrences,
    portal1WebPosture,
    rawGates,
    rawGateByDirection,
    renderDataCount: simulatedRenderData.length,
    visibleCount: 0,
    visibleInWorldCount: 0,
  };
}

function parseTsvSection(text, sectionName) {
  const lines = text.split(/\r?\n/u);
  const begin = lines.indexOf(`${sectionName}_BEGIN`);
  const end = lines.indexOf(`${sectionName}_END`);
  requireCondition(
    begin >= 0 && end > begin,
    'E165_E177_TSV_SECTION_MISSING',
    sectionName,
  );
  return lines
    .slice(begin + 1, end)
    .filter((line) => !line.startsWith(`${sectionName}_EXIT=`));
}

function computeEventEvidence(inputs, ledger) {
  const e94 = JSON.parse(inputs.files.get('e94EventContract').toString('utf8'));
  const e138 = JSON.parse(inputs.files.get('e138Closure').toString('utf8'));
  const tsv = inputs.files.get('e177Tsv').toString('utf8');
  const countsLines = parseTsvSection(tsv, 'NW_COUNTS');
  const counts = Object.fromEntries(
    countsLines
      .filter((line) => line.includes('\t'))
      .map((line) => {
        const [key, value] = line.split('\t');
        return [key, Number(value)];
      }),
  );
  const objectCategoryLines = parseTsvSection(
    tsv,
    'COUNTS_OBJECT_CATEGORY',
  );
  const objectCategoryCounts = Object.fromEntries(
    objectCategoryLines
      .filter((line) => line.includes('\t'))
      .map((line) => {
        const [category, count] = line.split('\t');
        return [category || '(blank)', Number(count)];
      }),
  );
  const spawnCounts = parseTsvSection(tsv, 'COUNTS_SPAWNGROUP_EVENT')[0]
    .split('\t')
    .map(Number);
  const doorJoin = parseTsvSection(tsv, 'DOOR_JOIN_COUNTS')[0]
    .split('\t')
    .map(Number);
  const doorObjects = parseTsvSection(tsv, 'DOOR_OBJECTS');
  const doorObjectSpawns = parseTsvSection(tsv, 'DOOR_OBJECTSPAWN');
  const liveSsh = JSON.parse(
    inputs.files.get('e177LiveSsh').toString('utf8'),
  );

  ledger.equal(
    'event.e94TableAndQueue',
    'event',
    'E94 Event 表 11 列/39 B/0 行，队列 32×16 B 且仅 8 类 effect',
    {
      activeRowCount: e94.table.activeRowCount,
      columnCount: e94.table.columns.length,
      physicalRowCount: e94.table.physicalRowCount,
      recordLength: e94.table.recordLength,
      slotBytes: e94.queue.slotBytes,
      slotCount: e94.queue.slotCount,
      validEffectTypes: e94.queue.validEffectTypes,
    },
    {
      activeRowCount: 0,
      columnCount: 11,
      physicalRowCount: 0,
      recordLength: 39,
      slotBytes: 16,
      slotCount: 32,
      validEffectTypes: [1, 2, 8, 9, 10, 11, 12, 13],
    },
  );
  ledger.equal(
    'event.e177LiveCounts',
    'event',
    'E177 只读 TSV 重算仍为 Event=0、SpawnGroup EventID 全零、门相关对象无 Event 绑定',
    {
      Event: counts['NewWorld.Event'],
      ICharQuest: counts['CharDev.ICharQuest'],
      Mob: counts['NewWorld.Mob'],
      NPCSpawn: counts['NewWorld.NPCSpawn'],
      NewQuest: counts['NewWorld.NewQuest'],
      NewQuestStep: counts['NewWorld.NewQuestStep'],
      Object: counts['NewWorld.Object'],
      ObjectSpawn: counts['NewWorld.ObjectSpawn'],
      SpawnGroup: counts['NewWorld.SpawnGroup'],
      ZoneData: counts['NewWorld.ZoneData'],
      barrier: objectCategoryCounts.barrier,
      door: objectCategoryCounts.door,
      doorJoinRows: doorJoin,
      doorObjectRows: doorObjects.length,
      doorObjectSpawnRows: doorObjectSpawns.length,
      spawnGroupEventAggregate: spawnCounts,
    },
    {
      Event: 0,
      ICharQuest: 2,
      Mob: 4_350,
      NPCSpawn: 107_559,
      NewQuest: 0,
      NewQuestStep: 0,
      Object: 1_204,
      ObjectSpawn: 2_378,
      SpawnGroup: 32_069,
      ZoneData: 55,
      barrier: 6,
      door: 5,
      doorJoinRows: [8, 5, 0],
      doorObjectRows: 5,
      doorObjectSpawnRows: 8,
      spawnGroupEventAggregate: [32_069, 0, 0, 0],
    },
  );
  ledger.equal(
    'event.e138Types',
    'event',
    'E138 静态事件处理类型为 0x07/0x0e/0x0f/0x10/0x11',
    e138.acceptanceVectors.eventTypes.map((entry) => entry.type),
    ['0x07', '0x0e', '0x0f', '0x10', '0x11'],
  );
  ledger.equal(
    'event.e177RuntimeInterpretation',
    'event',
    'E177 明确未观测门状态迁移、Event 执行或跨进程捕获',
    {
      crossProcessCaptureAvailable:
        liveSsh.runtimeInterpretation.crossProcessCaptureAvailable,
      liveDoorStateTransitionObserved:
        liveSsh.runtimeInterpretation.liveDoorStateTransitionObserved,
      liveEventOrQuestExecutionObserved:
        liveSsh.runtimeInterpretation.liveEventOrQuestExecutionObserved,
    },
    {
      crossProcessCaptureAvailable: false,
      liveDoorStateTransitionObserved: false,
      liveEventOrQuestExecutionObserved: false,
    },
  );
  return {
    e94: {
      activeEventRows: e94.table.activeRowCount,
      columns: e94.table.columns.map((column) => column.name),
      effectTypes: e94.queue.validEffectTypes,
      objectEventIdZeroRows: e94.table.objectEventIdZeroRows,
      recordLength: e94.table.recordLength,
      slotBytes: e94.queue.slotBytes,
      slotCount: e94.queue.slotCount,
      spawnGroupEventIdZeroRows: e94.table.objectEventIdZeroRows,
    },
    e138EventTypes: e138.acceptanceVectors.eventTypes,
    e177: {
      counts,
      doorJoinCounts: doorJoin,
      doorObjects: doorObjects.map((line) => line.split('\t')),
      doorObjectSpawnRowCount: doorObjectSpawns.length,
      objectCategoryCounts,
      spawnGroupEventAggregate: spawnCounts,
    },
    perGateBindingObserved: false,
    runtimeClaim: false,
    validEventCorpusAvailable: false,
  };
}

function computeTicketEvidence(inputs, rawDb, ledger) {
  const e134 = JSON.parse(
    inputs.files.get('e134PortalTickets').toString('utf8'),
  );
  const directionByRoute = {
    '199->599': e134.contract.ticketAndTransaction.directions['199->599'],
    '599->199': e134.contract.ticketAndTransaction.directions['599->199'],
  };
  const rawTicketRows = rawDb.zoningPoints.activeBothRows
    .filter((entry) => entry.row.need_itemid > 0)
    .map((entry) => ({
      destinationZoneId: entry.row.ToZoneID,
      itemId: entry.row.need_itemid,
      itemType: entry.row.need_itemtype,
      physicalIndex: entry.physicalIndex,
      routeDirectionId: `${entry.row.ZoneID}->${entry.row.ToZoneID}`,
      sourceZoneId: entry.row.ZoneID,
      zpid: entry.row.ZPID,
    }))
    .sort((left, right) => (
      left.routeDirectionId.localeCompare(right.routeDirectionId, 'en')
    ));
  ledger.equal(
    'ticket.rawRows',
    'ticket',
    '原始 ZoningPoint 仅 G11/G35 需要票券 item 2031/2030 type2',
    rawTicketRows.map((row) => [
      row.routeDirectionId,
      row.zpid,
      row.itemId,
      row.itemType,
    ]),
    [
      ['199->599', 112, 2031, 2],
      ['599->199', 111, 2030, 2],
    ],
  );
  ledger.equal(
    'ticket.e134Directions',
    'ticket',
    'E134 方向合同与原始行一致',
    directionByRoute,
    {
      '199->599': {
        itemId: 2031,
        needItemType: 2,
        needItemTypeLabel: 'disappear',
        recordStrideBytes: 84,
        scanCapacity: 131,
        zpid: 112,
      },
      '599->199': {
        itemId: 2030,
        needItemType: 2,
        needItemTypeLabel: 'disappear',
        recordStrideBytes: 84,
        scanCapacity: 131,
        zpid: 111,
      },
    },
  );
  const transactionOrder =
    e134.contract.ticketAndTransaction.transactionOrder;
  ledger.equal(
    'ticket.transactionOrder',
    'ticket',
    'E134 票券事务顺序保持 validate→inventory/ticket→arrival→persist-current→consume→persist-handoff',
    transactionOrder,
    [
      'requireAlive',
      'requireNotCasting',
      'in-flight-guard',
      'validateTravel',
      'destination-runtime-exists',
      'inventory-and-ticket-evaluation',
      'arrival-resolution',
      'persist-current-position',
      'consume-ticket-without-refund-on-handoff-failure',
      'persist-handoff-and-switch-runtime',
      'unlock-translocate-in-finally',
    ],
  );
  ledger.equal(
    'ticket.transactionBoundary',
    'ticket',
    '票券仅 in-flight 互斥、无固定冷却、handoff 失败不退款',
    {
      noRollbackAfterConsume:
        e134.contract.ticketAndTransaction.coordinates
          .noRollbackAfterConsume,
      tickWindow:
        e134.contract.ticketAndTransaction.coordinates.tickWindow,
      timedCooldownMs:
        e134.contract.ticketAndTransaction.coordinates.timedCooldownMs,
    },
    {
      noRollbackAfterConsume: true,
      tickWindow: 'connection.translocate',
      timedCooldownMs: null,
    },
  );
  return {
    e134Transactions: e134.contract.ticketAndTransaction,
    rawTicketRows,
    runtimeClosed: false,
  };
}

function computeLandingEvidence(
  inputs,
  rawDb,
  gates,
  ledger,
) {
  const e134 = JSON.parse(
    inputs.files.get('e134PortalTickets').toString('utf8'),
  );
  const e169Report = inputs.files.get('e169Report').toString('utf8');
  const zpidArrivalSource = inputs.files
    .get('zpidArrivalSource')
    .toString('utf8');
  const dbSource = inputs.files.get('dbSource').toString('utf8');
  const realtimeSource = inputs.files
    .get('realtimeSource')
    .toString('utf8');

  const sourceWorld = WORLDS.get('199');
  const destinationWorld = WORLDS.get('299');
  const direction = getTravelNeighbors('199')
    .find((entry) => entry.id === '299')?.direction;
  requireCondition(Boolean(direction), 'E165_LANDING_G09_DIRECTION_MISSING');
  const g09Raw = rawDb.zoningPoints.activeBothRows.find(
    (entry) => entry.row.ZPID === 43,
  )?.row;
  requireCondition(Boolean(g09Raw), 'E165_LANDING_G09_RAW_ROW_MISSING');
  const normalArrival = resolveZpidArrival({
    destinationWorld,
    direction,
    isForbidden: () => false,
    sourcePosition: { x: 0, y: 0, z: 0 },
    sourceWorld,
  });
  const fallbackArrival = resolveZpidArrival({
    destinationWorld,
    direction,
    isForbidden: () => true,
    sourcePosition: { x: 0, y: 0, z: 0 },
    sourceWorld,
  });
  ledger.equal(
    'landing.rawDeltaMatchesWebDirection',
    'landing',
    'G09 当前 Web direction delta 与原始 ZoningPoint ZPID43 一致',
    direction.delta,
    {
      dh: g09Raw.dh,
      dx: g09Raw.dx,
      dy: g09Raw.dy,
      dz: g09Raw.dz,
    },
  );
  ledger.equal(
    'landing.g09SourcePlusDelta',
    'landing',
    '源坐标 + delta 的 G09 夹具精确重算',
    normalArrival,
    {
      candidate: {
        x: 3998.599609375,
        y: -7166.8984375,
        z: 250,
      },
      origin: {
        x: 18554.9,
        y: 8127.6,
        z: 475.925,
      },
      reason: null,
      source:
        'server-spawn-goto-zone-source-plus-delta-tinfo-origin-xyz-fallback-v1',
      tinfoForbidden: false,
      usedOriginFallback: false,
      x: 3998.599609375,
      y: -7166.8984375,
      z: 250,
      zpid: 43,
    },
  );
  ledger.equal(
    'landing.g09WholeOriginFallback',
    'landing',
    'tinfo 禁止时整体回退目标 origin XYZ',
    fallbackArrival,
    {
      candidate: normalArrival.candidate,
      origin: normalArrival.origin,
      reason: 'tinfo-forbidden',
      source:
        'server-spawn-goto-zone-source-plus-delta-tinfo-origin-xyz-fallback-v1',
      tinfoForbidden: true,
      usedOriginFallback: true,
      x: 18554.9,
      y: 8127.6,
      z: 475.925,
      zpid: 43,
    },
  );
  const safepoint = e134.contract.safepoint;
  ledger.equal(
    'landing.safepoint',
    'landing',
    'safepoint 阈值 -500、7 区白名单、成功绕过与元数据 fallback=101',
    {
      invalidZoneFallbackMetadata: safepoint.invalidZoneFallbackMetadata,
      successBypass: safepoint.successBypass,
      threshold: safepoint.threshold,
      triggers: safepoint.triggers,
      whitelist: safepoint.whitelist,
    },
    {
      invalidZoneFallbackMetadata: 101,
      successBypass: true,
      threshold: -500,
      triggers: ['destination-current', 'validation-failure'],
      whitelist: [121, 122, 131, 221, 222, 321, 322],
    },
  );
  ledger.true(
    'landing.e169ReportAnchored',
    'landing',
    'E169 静态报告仍 pin 住源坐标、整体 origin 回退与前向夹具',
    e169Report.includes('源坐标 + ZPID delta')
      && e169Report.includes('整体回退')
      && e169Report.includes('spawn_goto_zone @0x080e60c0'),
  );
  ledger.true(
    'landing.webImplementationPresent',
    'landing',
    '当前 Web zpid-arrival 实现源坐标 + delta 与 tinfo 整体回退',
    zpidArrivalSource.includes('usedOriginFallback: forbidden')
      && zpidArrivalSource.includes('sourceZ + dz')
      && zpidArrivalSource.includes('tinfo-forbidden'),
  );
  const charactersSchema = /CREATE TABLE IF NOT EXISTS characters \(([\s\S]*?)\);/u
    .exec(dbSource)?.[1] ?? '';
  const saveRuntimeMatch =
    /saveCharacterRuntime\(characterId, state\) \{([\s\S]*?)\n  \}/u
      .exec(dbSource)?.[1] ?? '';
  const teleportFunctionMatch =
    /teleportCharacter\(characterId, \{ worldId, x, y \}\) \{([\s\S]*?)\n  \}/u
      .exec(dbSource);
  const teleportMatch = teleportFunctionMatch?.[1] ?? '';
  const teleportHeader = teleportFunctionMatch?.[0]?.split(/\r?\n/u)[0] ?? '';
  const persistenceGap = {
    charactersSchemaHasZ: /\bz\s+(?:REAL|INTEGER|NUMERIC)\b/iu.test(
      charactersSchema,
    ),
    realtimeAssignsEntityZ:
      realtimeSource.includes('connection.entity.z = Number(arrival.z)'),
    saveCharacterRuntimePersistsZ:
      /SET world_id = \?, x = \?, y = \?[\s\S]*\bz\s*=/u.test(
        saveRuntimeMatch,
      ),
    saveCharacterRuntimeSignatureHasZ:
      /\bstate\.z\b/u.test(saveRuntimeMatch),
    teleportCharacterPersistsZ:
      /SET world_id = \?, x = \?, y = \?[\s\S]*\bz\s*=/u.test(
        teleportMatch,
      ),
    teleportCharacterSignatureHasZ:
      /\{ worldId, x, y \}/u.test(teleportHeader),
  };
  ledger.equal(
    'landing.persistenceGap',
    'landing',
    '当前 Web 仅持久化 world_id/x/y，未持久化 z；运行态重连落点仍 open',
    persistenceGap,
    {
      charactersSchemaHasZ: false,
      realtimeAssignsEntityZ: true,
      saveCharacterRuntimePersistsZ: false,
      saveCharacterRuntimeSignatureHasZ: false,
      teleportCharacterPersistsZ: false,
      teleportCharacterSignatureHasZ: true,
    },
  );
  return {
    e169: {
      formula:
        'candidate=(source.x+delta.dx, source.y+delta.dy, source.z+delta.dz); forbidden=>whole destination origin XYZ',
      reportPinned: true,
      sourceConstant:
        'server-spawn-goto-zone-source-plus-delta-tinfo-origin-xyz-fallback-v1',
    },
    fixtures: {
      G09_normal: normalArrival,
      G09_forbidden: fallbackArrival,
    },
    persistenceGap,
    safepoint,
    runtimeClosed: false,
    testCount: gates.length,
  };
}

function computeReconnectEvidence(inputs, rawDb, ledger) {
  const e97 = JSON.parse(inputs.files.get('e97Evidence').toString('utf8'));
  const e177Matrix = JSON.parse(
    inputs.files.get('e177ResidualMatrix').toString('utf8'),
  );
  const lifecycle = e97.zonedActiveLifecycle;
  ledger.equal(
    'reconnect.e97Boundary',
    'reconnect',
    'E97 为 syntheticOnly=true/liveCapture=false/runtimeClaim=false/evidenceGrade=B',
    {
      evidenceGrade: e97.evidenceGrade,
      liveCapture: e97.liveCapture,
      runtimeClaim: e97.runtimeClaim,
      syntheticOnly: e97.syntheticOnly,
    },
    {
      evidenceGrade: 'B',
      liveCapture: false,
      runtimeClaim: false,
      syntheticOnly: true,
    },
  );
  ledger.equal(
    'reconnect.e97RecoveryMechanics',
    'reconnect',
    '100000us select、50 pulse 重连门、errno8 reset、10/60 heartbeat、>19/>29/>59s 超时',
    {
      errorActions: lifecycle.reconnect.errorActions,
      errorCode: lifecycle.reconnect.errorCode,
      heartbeat: {
        closedZonePeriodPulses: lifecycle.heartbeat.closedZonePeriodPulses,
        periodMs: lifecycle.heartbeat.periodMs,
        statePeriodPulses: lifecycle.heartbeat.statePeriodPulses,
        tickPeriodPulses: lifecycle.heartbeat.tickPeriodPulses,
      },
      pulseGateModulo: lifecycle.reconnect.pulseGateModulo,
      selectTimeoutUsec: lifecycle.reconnect.selectTimeoutUsec,
      tickTimeoutsSeconds: lifecycle.tickTimeoutsSeconds,
    },
    {
      errorActions: [
        'close',
        'fd_clr',
        'up_sock=-1',
        'reset_zonestatus(1)',
      ],
      errorCode: 8,
      heartbeat: {
        closedZonePeriodPulses: 10,
        periodMs: 100,
        statePeriodPulses: 10,
        tickPeriodPulses: 60,
      },
      pulseGateModulo: 50,
      selectTimeoutUsec: 100_000,
      tickTimeoutsSeconds: {
        1: 19,
        3: 29,
        4: 59,
      },
    },
  );
  ledger.equal(
    'reconnect.e97DisconnectOrder',
    'reconnect',
    '断线保存顺序保留 0xa004→清理→ready_save_player→save_player',
    lifecycle.save.disconnectOrder,
    [
      'gsend_up_leave_zone_disconnect(0xa004)',
      'clear_horse_pet_stall_craft_gather_duel_trade',
      'session_cleanup_flags',
      'ready_save_player(spawn,1)',
      'disconnect_release_player',
      'request_save_player_basic',
      'save_player',
      'visible_despawn_db_log_spawn_clean',
    ],
  );
  const gates = e177Matrix.gates;
  ledger.equal(
    'reconnect.e177RuntimeGates',
    'reconnect',
    'E177 仅 G01–G03 访问/身份门 closed，G04–G11 运行态门均 blocked',
    gates.map((entry) => [entry.id, entry.status]),
    [
      ['E177-G01', 'closed'],
      ['E177-G02', 'closed'],
      ['E177-G03', 'closed'],
      ['E177-G04', 'blocked'],
      ['E177-G05', 'blocked'],
      ['E177-G06', 'blocked'],
      ['E177-G07', 'blocked'],
      ['E177-G08', 'blocked'],
      ['E177-G09', 'blocked'],
      ['E177-G10', 'blocked'],
      ['E177-G11', 'blocked'],
    ],
  );
  ledger.equal(
    'reconnect.e177Accounting',
    'reconnect',
    'E177 39 项运行态残余全部 open、本轮 closed=0',
    {
      executableNowCount: e177Matrix.accounting.executableNowCount,
      residualsClosedByThisRound:
        e177Matrix.accounting.residualsClosedByThisRound,
      runtimeClosedCount: e177Matrix.accounting.runtimeClosedCount,
      runtimeOpenCount: e177Matrix.accounting.runtimeOpenCount,
    },
    {
      executableNowCount: 0,
      residualsClosedByThisRound: [],
      runtimeClosedCount: 0,
      runtimeOpenCount: 39,
    },
  );
  return {
    e177: {
      accounting: e177Matrix.accounting,
      gates,
    },
    e97: {
      evidenceGrade: e97.evidenceGrade,
      liveCapture: e97.liveCapture,
      runtimeClaim: e97.runtimeClaim,
      syntheticOnly: e97.syntheticOnly,
      heartbeat: {
        closedZonePeriodPulses: lifecycle.heartbeat.closedZonePeriodPulses,
        periodMs: lifecycle.heartbeat.periodMs,
        statePeriodPulses: lifecycle.heartbeat.statePeriodPulses,
        tickPeriodPulses: lifecycle.heartbeat.tickPeriodPulses,
      },
      reconnect: {
        errorActions: lifecycle.reconnect.errorActions,
        errorCode: lifecycle.reconnect.errorCode,
        pulseGateModulo: lifecycle.reconnect.pulseGateModulo,
        selectTimeoutUsec: lifecycle.reconnect.selectTimeoutUsec,
      },
      rent: lifecycle.rent,
      saveDisconnectOrder: lifecycle.save.disconnectOrder,
      tickTimeoutsSeconds: lifecycle.tickTimeoutsSeconds,
    },
    runtimeClosed: false,
    syntheticOnly: true,
  };
}

function computeMissingOriginalArtifacts(inputs, ledger) {
  let menuMatches = [];
  if (typeof fs.globSync === 'function') {
    menuMatches = fs.globSync(
      '**/[Mm][Ee][Nn][Uu].[Ff][Rr][Mm]',
      {
        cwd: repoRoot,
        exclude: ['.git/**', 'node_modules/**'],
      },
    );
  } else {
    const searchRoots = [
      path.join(projectRoot, 'imports'),
      path.join(projectRoot, 'output'),
      path.join(repoRoot, 'Gayax辉煌客户端'),
    ];
    const visit = (directory) => {
      if (!fs.existsSync(directory)) return;
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const absolute = path.join(directory, entry.name);
        if (entry.isDirectory()) visit(absolute);
        if (entry.isFile() && entry.name.toLowerCase() === 'menu.frm') {
          menuMatches.push(path.relative(repoRoot, absolute));
        }
      }
    };
    for (const searchRoot of searchRoots) visit(searchRoot);
  }
  ledger.equal(
    'evidence.missingMenuFrm',
    'evidence',
    '工作树未发现 Portal 原版 MENU/Menu.frm，禁止臆造菜单资源',
    menuMatches,
    [],
  );
  return {
    menuFrmMatches: menuMatches,
    missing: [
      {
        code: 'ORIGINAL-MENU-FRM-ABSENT',
        name: 'MENU/Menu.frm',
        status: 'absent-in-current-workspace',
        impact:
          '不得假装已恢复原版 Portal 菜单资源或从 Web 形状反推原版菜单。',
      },
      {
        code: 'VALID-EVENT-CORPUS-ABSENT',
        name: 'non-empty Event / non-zero SpawnGroup.EventID corpus',
        status: 'runtime-blocked-E177-G09',
        impact: 'E94 表为空、E177 活库 Event=0 且 SpawnGroup EventID 全零，逐门 Event 绑定不可闭合。',
      },
      {
        code: 'SYNCHRONIZED-RUNTIME-CAPTURE-ABSENT',
        name: 'client/server/GPU/DB synchronized capture',
        status: 'runtime-blocked-E177-G05/G06/G07/G11',
        impact: '静态绑定、NIF flag 与当前 Web 渲染均不能替代逐门运行态观测。',
      },
    ],
  };
}

function projectRawZoningPoint(entry) {
  if (!entry) return null;
  return {
    aabb: {
      max: {
        x: entry.row.x_max,
        y: entry.row.y_max,
        z: entry.row.z_max,
      },
      min: {
        x: entry.row.x_min,
        y: entry.row.y_min,
        z: entry.row.z_min,
      },
    },
    delta: {
      dh: entry.row.dh,
      dx: entry.row.dx,
      dy: entry.row.dy,
      dz: entry.row.dz,
    },
    destinationZoneId: entry.row.ToZoneID,
    gameId: entry.row.GameID,
    needItemId: entry.row.need_itemid,
    needItemType: entry.row.need_itemtype,
    physicalIndex: entry.physicalIndex,
    priority: entry.row.Priority,
    rawRecordSha256: entry.rawRecordSha256,
    sourceOffset: entry.sourceOffset,
    sourceZoneId: entry.row.ZoneID,
    zpid: entry.row.ZPID,
  };
}

function openRuntimeComponent(extra = {}) {
  return {
    observed: null,
    runtimeClosed: false,
    status: 'open',
    ...cloneJson(extra),
  };
}

function computeGateBase(inputs, rawDb, web, ledger) {
  const e155 = JSON.parse(
    inputs.files.get('e155DecisionTable').toString('utf8'),
  );
  const e145 = JSON.parse(
    inputs.files.get('e145OriginalEvidence').toString('utf8'),
  );
  const e163 = JSON.parse(
    inputs.files.get('e163PortalBoundary').toString('utf8'),
  );
  ledger.equal(
    'base.gateCounts',
    'base',
    'E155/E145/E163 与固定方向均为 36 门',
    {
      directions: E165_GATE_DIRECTIONS.length,
      e145: e145.gates36?.gates?.length ?? null,
      e155: e155.gates?.length ?? null,
      e163: e163.portal?.gates?.length ?? null,
    },
    {
      directions: 36,
      e145: 36,
      e155: 36,
      e163: 36,
    },
  );
  const e155ByCode = new Map(e155.gates.map((entry) => [entry.code, entry]));
  const e145ByCode = new Map(
    e145.gates36.gates.map((entry) => [entry.code, entry]),
  );
  const e163ByCode = new Map(
    e163.portal.gates.map((entry) => [entry.code, entry]),
  );
  const anchorsById = new Map(
    rawDb.portal.anchors.map((anchor) => [anchor.portalId, anchor]),
  );
  const gateAnchors = new Map();
  for (const [direction, portalId] of Object.entries(
    E165_HEURISTIC_ANCHOR_BY_DIRECTION,
  )) {
    const anchor = anchorsById.get(portalId);
    requireCondition(
      Boolean(anchor),
      'E165_HEURISTIC_ANCHOR_MISSING',
      direction,
    );
    gateAnchors.set(direction, anchor);
  }

  return E165_GATE_DIRECTIONS.map((direction, index) => {
    const code = `G${String(index + 1).padStart(2, '0')}`;
    const [sourceText, destinationText] = direction.split('->');
    const zoneId = Number(sourceText);
    const destinationZoneId = Number(destinationText);
    const e155Gate = e155ByCode.get(code);
    const e145Gate = e145ByCode.get(code);
    const e163Gate = e163ByCode.get(code);
    const webGate = web.rawGateByDirection.get(direction);
    requireCondition(Boolean(e155Gate), 'E165_E155_GATE_MISSING', code);
    requireCondition(Boolean(e145Gate), 'E165_E145_GATE_MISSING', code);
    requireCondition(Boolean(e163Gate), 'E165_E163_GATE_MISSING', code);
    requireCondition(Boolean(webGate), 'E165_WEB_GATE_MISSING', code);
    const routeZpid = e155Gate.identity.routeZpid;
    const routeCombinedZoneMapping =
      e155Gate.identity.routeCombinedZoneMapping;
    let rawZoningPoint = null;
    if (routeZpid === null) {
      const rawDirectionRows = rawDb.zoningPoints.activeBothRows.filter(
        (entry) => (
          entry.row.ZoneID === zoneId
          && entry.row.ToZoneID === destinationZoneId
        ),
      );
      ledger.equal(
        `base.combinedRawAbsent.${code}`,
        'base',
        `${code} 组合区控制流不伪装为 active ZP 独立行`,
        rawDirectionRows.length,
        0,
      );
    } else {
      const rawMatches = rawDb.zoningPoints.activeBothRows.filter(
        (entry) => (
          entry.row.ZoneID === zoneId
          && entry.row.ToZoneID === destinationZoneId
          && entry.row.ZPID === routeZpid
        ),
      );
      requireCondition(
        rawMatches.length === 1,
        'E165_RAW_ZONING_POINT_AMBIGUOUS',
        code,
      );
      rawZoningPoint = rawMatches[0];
    }
    const anchor = gateAnchors.get(direction) ?? null;
    return {
      anchor,
      code,
      e145Gate,
      e155Gate,
      e163Gate,
      identity: {
        anchorPortalId: e155Gate.identity.anchorPortalId,
        destinationZoneId,
        gateId: e155Gate.identity.gateId,
        routeCombinedZoneMapping,
        routeDirectionId: direction,
        routeKind: e155Gate.identity.routeKind,
        routeZpid,
        zoneId,
      },
      rawZoningPoint,
      webGate,
    };
  });
}

function computeUpstreamCrossCheck({
  event,
  inputs,
  landing,
  ledger,
  nif,
  rawDb,
  reconnect,
  ticket,
  tob,
  web,
}) {
  const e155Contract = JSON.parse(
    inputs.files.get('e155Contract').toString('utf8'),
  );
  const e155 = JSON.parse(
    inputs.files.get('e155DecisionTable').toString('utf8'),
  );
  const e145Original = JSON.parse(
    inputs.files.get('e145OriginalEvidence').toString('utf8'),
  );
  const e145Closure = JSON.parse(
    inputs.files.get('e145ClosureContract').toString('utf8'),
  );
  const e163 = JSON.parse(
    inputs.files.get('e163PortalBoundary').toString('utf8'),
  );

  const recomputedCounts = {
    activeWorlds: web.activeWorldCount,
    currentWebEsPortalGates: web.currentWebModelCounts.es_portal ?? 0,
    currentWebGePortalGates: web.currentWebModelCounts.ge_portal ?? 0,
    currentWebRenderedGates: web.renderDataCount,
    currentWebVisibleGates: web.visibleCount,
    directCurrentWebMismatchGates: E165_DIRECT_GATES.length,
    directDeterminateGates: E165_DIRECT_GATES.length,
    gates: 36,
    heuristicUnconfirmedGates: E165_HEURISTIC_GATES.length,
    noEvidenceUnboundGates:
      36 - E165_DIRECT_GATES.length - E165_HEURISTIC_GATES.length,
    residualCount: 10,
    residuals: 10,
    runtimeClaimedClosedGates: 0,
    runtimeVisibilityObservedGates: 0,
    unclosedDirectGates: 32,
  };
  const e155Expected = {
    ...recomputedCounts,
    residualCount: 7,
    residuals: 7,
  };
  const comparableCountKeys = [
    'activeWorlds',
    'currentWebEsPortalGates',
    'currentWebGePortalGates',
    'currentWebRenderedGates',
    'currentWebVisibleGates',
    'directCurrentWebMismatchGates',
    'directDeterminateGates',
    'gates',
    'heuristicUnconfirmedGates',
    'noEvidenceUnboundGates',
    'runtimeClaimedClosedGates',
    'runtimeVisibilityObservedGates',
    'unclosedDirectGates',
  ];
  ledger.equal(
    'upstream.e155DecisionTable',
    'upstream',
    'E155 决策表计数与本次原始/Web 独立复算一致',
    Object.fromEntries(
      comparableCountKeys.map((key) => [key, e155.counts[key]]),
    ),
    Object.fromEntries(
      comparableCountKeys.map((key) => [key, recomputedCounts[key]]),
    ),
  );
  ledger.equal(
    'upstream.e155ContractBoundary',
    'upstream',
    'E155 合同仍固定 151/151、静态边界与 7 项残余',
    {
      assertions: e155Contract.verification.assertions,
      failedAssertions: e155Contract.verification.failedAssertions,
      passedAssertions: e155Contract.verification.passedAssertions,
      residuals: e155Contract.residuals.length,
      runtimeClaim: e155Contract.runtimeClaim,
      staticOnly: e155Contract.staticOnly,
      workItem: e155Contract.workItem,
    },
    {
      assertions: 151,
      failedAssertions: 0,
      passedAssertions: 151,
      residuals: 7,
      runtimeClaim: false,
      staticOnly: true,
      workItem: 'E155',
    },
  );
  ledger.equal(
    'upstream.e145OriginalCounts',
    'upstream',
    'E145 原始证据仍为 36 门、4 direct、6 heuristic、26 no-evidence、10 type6',
    {
      currentWebEsPortalModelGates:
        e145Original.counts.currentWebEsPortalModelGates,
      currentWebGePortalModelGates:
        e145Original.counts.currentWebGePortalModelGates,
      currentWebRenderedGates: e145Original.counts.currentWebRenderedGates,
      directStaticBindingGates: e145Original.counts.directStaticBindingGates,
      gates: e145Original.counts.gates,
      heuristicExactAnchorGates: e145Original.counts.heuristicExactAnchorGates,
      noEvidenceSubsetGates: e145Original.counts.noEvidenceSubsetGates,
      tobExcludedType6Records: e145Original.counts.tobExcludedType6Records,
      tobMatchedType6Records: e145Original.counts.tobMatchedType6Records,
      tobType6Records: e145Original.counts.tobType6Records,
    },
    {
      currentWebEsPortalModelGates: web.currentWebModelCounts.es_portal ?? 0,
      currentWebGePortalModelGates: web.currentWebModelCounts.ge_portal ?? 0,
      currentWebRenderedGates: web.renderDataCount,
      directStaticBindingGates: tob.summary.directRecordCount,
      gates: 36,
      heuristicExactAnchorGates: E165_HEURISTIC_GATES.length,
      noEvidenceSubsetGates: 26,
      tobExcludedType6Records: tob.summary.excludedRecordCount,
      tobMatchedType6Records: tob.summary.directRecordCount,
      tobType6Records: tob.summary.totalRecordCount,
    },
  );
  const e155Projection = e155.gates.map((entry) => ({
    bindingClass: entry.bindingClass,
    candidateModelId: entry.modelSelection.candidateModelId,
    code: entry.code,
    currentWebMismatch: entry.modelSelection.currentWebMismatch,
    currentWebModelId: entry.modelSelection.currentWebModelId,
    destinationZoneId: entry.identity.destinationZoneId,
    routeCombinedZoneMapping: entry.identity.routeCombinedZoneMapping,
    routeDirectionId: entry.identity.routeDirectionId,
    routeKind: entry.identity.routeKind,
    routeZpid: entry.identity.routeZpid,
    selectedModelId: entry.modelSelection.selectedModelId,
    zoneId: entry.identity.zoneId,
  }));
  const e163Projection = e163.portal.gates.map((entry) => ({
    bindingClass: entry.bindingClass,
    candidateModelId: entry.candidateModelId,
    code: entry.code,
    currentWebMismatch: entry.currentWebMismatch,
    currentWebModelId: entry.currentWebModelId,
    destinationZoneId: entry.destinationZoneId,
    routeCombinedZoneMapping: entry.code === 'G29' || entry.code === 'G33',
    routeDirectionId: entry.routeDirectionId,
    routeKind: entry.routeKind,
    routeZpid: entry.routeZpid,
    selectedModelId: entry.selectedModelId,
    zoneId: entry.zoneId,
  }));
  const e145Projection = e145Original.gates36.gates.map((entry) => {
    const e155Gate = e155.gates.find((gate) => gate.code === entry.code);
    return {
      bindingClass: entry.resourceBindingClass,
      candidateModelId: e155Gate.modelSelection.candidateModelId,
      code: entry.code,
      currentWebMismatch: entry.directModelMismatch,
      currentWebModelId: entry.modelAssetId,
      destinationZoneId: entry.destinationZoneId,
      routeCombinedZoneMapping: entry.routeCombinedZoneMapping,
      routeDirectionId: entry.routeDirectionId,
      routeKind: entry.routeKind,
      routeZpid: entry.routeZpid,
      selectedModelId: e155Gate.modelSelection.selectedModelId,
      zoneId: entry.zoneId,
    };
  });
  ledger.equal(
    'upstream.e155E163DecisionAgreement',
    'upstream',
    'E155 与 E163 的 36 门直接/启发式/无证据决定逐门一致',
    e163Projection,
    e155Projection,
  );
  ledger.equal(
    'upstream.e155E145DecisionAgreement',
    'upstream',
    'E145 的 36 门资源分层、Web 模型与原始方向逐门一致',
    e145Projection,
    e155Projection,
  );
  const e145RuntimeBoundary = e145Original.gates36.gates.map((entry) => ({
    code: entry.code,
    currentWebRendered: entry.webCurrentRendered,
    currentWebVisible: entry.runtimeVisibility.currentWebVisible,
    currentWebVisibleInWorld: entry.runtimeVisibility.currentWebVisibleInWorld,
    visibilityObserved: entry.runtimeVisibility.observed,
    visibilityStatus: entry.runtimeVisibility.status,
    eventObserved: entry.runtimeEventTriggered.observed,
    eventStatus: entry.runtimeEventTriggered.status,
    landingObserved: entry.runtimeLanding.observed,
    landingStatus: entry.runtimeLanding.status,
  }));
  ledger.equal(
    'upstream.e145RuntimeBoundary',
    'upstream',
    'E145 36 门可见/Event/落点均保持 open/null，当前 Web 渲染 0',
    e145RuntimeBoundary,
    Array.from({ length: 36 }, (_, index) => ({
      code: `G${String(index + 1).padStart(2, '0')}`,
      currentWebRendered: false,
      currentWebVisible: false,
      currentWebVisibleInWorld: false,
      visibilityObserved: null,
      visibilityStatus: 'open',
      eventObserved: null,
      eventStatus: 'open',
      landingObserved: null,
      landingStatus: 'open',
    })),
  );
  const e145Residuals = e145Original.residuals.map((entry) => ({
    id: entry.id,
    status: entry.status,
  }));
  ledger.equal(
    'upstream.e145Residuals',
    'upstream',
    'E145-R01..R07 全部保持 open',
    e145Residuals,
    Array.from({ length: 7 }, (_, index) => ({
      id: `E145-R${String(index + 1).padStart(2, '0')}`,
      status: 'open',
    })),
  );
  ledger.equal(
    'upstream.e145ClosureMatrix',
    'upstream',
    'E145 闭合矩阵仍区分静态闭合部分与运行态 open',
    {
      liveParity: e145Closure.closureMatrix.liveParity.status,
      resourceBinding: e145Closure.closureMatrix.resourceBinding.status,
      runtimeVisibility: e145Closure.closureMatrix.runtimeVisibility.status,
      staticAnimationPayloads:
        e145Closure.closureMatrix.staticAnimationPayloads.status,
      teleportLanding: e145Closure.closureMatrix.teleportLanding.status,
    },
    {
      liveParity: 'open',
      resourceBinding: 'static-layered-closed-partial',
      runtimeVisibility: 'open',
      staticAnimationPayloads: 'static-closed-runtime-open',
      teleportLanding: 'formula-static-closed-runtime-open',
    },
  );
  const e163RawEdges = rawDb.zoningPoints.activeBothRows
    .map((entry) => ({
      delta: {
        dh: entry.row.dh,
        dx: entry.row.dx,
        dy: entry.row.dy,
        dz: entry.row.dz,
      },
      id: `${entry.row.ZoneID}->${entry.row.ToZoneID}`,
      needItemId: entry.row.need_itemid,
      needItemType: entry.row.need_itemtype,
      sourcePhysicalIndex: entry.physicalIndex,
      sourceRecordSha256: entry.rawRecordSha256,
      zpid: entry.row.ZPID,
    }))
    .sort((left, right) => left.id.localeCompare(right.id, 'en'));
  const e163ComparableEdges = e163.zoningPoints.directedEdges
    .map((entry) => ({
      delta: entry.delta,
      id: entry.id,
      needItemId: entry.needItemId,
      needItemType: entry.needItemType,
      sourcePhysicalIndex: entry.sourcePhysicalIndex,
      sourceRecordSha256: entry.sourceRecordSha256,
      zpid: entry.zpid,
    }))
    .sort((left, right) => left.id.localeCompare(right.id, 'en'));
  ledger.equal(
    'upstream.e163DirectedEdges',
    'upstream',
    'E163 34 条 active 有向边与原始 ZoningPoint 字节重算逐项一致',
    e163ComparableEdges,
    e163RawEdges,
  );
  ledger.equal(
    'upstream.e163PortalBoundary',
    'upstream',
    'E163 36 门边界计数、当前 Web 投影与运行时闭合数一致',
    {
      bindingClassCounts: e163.portalRuntimeBoundary.bindingClassCounts,
      currentWebModelCounts:
        e163.portalRuntimeBoundary.currentWebModelCounts,
      directCurrentWebMismatchGateCount:
        e163.portalRuntimeBoundary.directCurrentWebMismatchGateCount,
      runtimeClosedGateCount:
        e163.portalRuntimeBoundary.runtimeClosedGateCount,
      runtimeClaimedClosedGateCount:
        e163.portalRuntimeBoundary.runtimeClaimedClosedGateCount,
      selectedModelCounts: e163.portalRuntimeBoundary.selectedModelCounts,
    },
    {
      bindingClassCounts: {
        direct: E165_DIRECT_GATES.length,
        heuristic: E165_HEURISTIC_GATES.length,
        'no-evidence': 26,
      },
      currentWebModelCounts: web.currentWebModelCounts,
      directCurrentWebMismatchGateCount: E165_DIRECT_GATES.length,
      runtimeClosedGateCount: 0,
      runtimeClaimedClosedGateCount: 0,
      selectedModelCounts: {
        null: 32,
        portal_1: E165_DIRECT_GATES.length,
      },
    },
  );
  const e145NifSummary = Object.fromEntries(
    ['portal_1', 'es_portal', 'ge_portal'].map((assetId) => {
      const model = e145Original.nifs.models.find(
        (entry) => entry.id === assetId,
      );
      const audit = nif[assetId];
      return [
        assetId,
        {
          appCulledShapeCount: model.visibility.appCulledShapeCount,
          blockCount: model.parser.blockCount,
          collisionCount: model.collisionCandidates.count,
          collisionTriangleCount: model.collisionCandidates.triangleCount,
          recomputed: {
            appCulledShapeCount: audit.visibility.appCulledShapeCount,
            blockCount: audit.blockCount,
            collisionCount: audit.collision.candidateCount,
            collisionTriangleCount: audit.collision.triangleCount,
            shapeCount: audit.shapes.length,
          },
          shapeCount: model.parser.shapeBlockCount,
        },
      ];
    }),
  );
  ledger.equal(
    'upstream.e145NifAgreement',
    'upstream',
    'E145 三份相关 NIF 的 block/shape/cull/collision 统计与原始字节重算一致',
    Object.fromEntries(
      Object.entries(e145NifSummary).map(([assetId, entry]) => [
        assetId,
        {
          appCulledShapeCount: entry.appCulledShapeCount,
          blockCount: entry.blockCount,
          collisionCount: entry.collisionCount,
          collisionTriangleCount: entry.collisionTriangleCount,
          shapeCount: entry.shapeCount,
        },
      ]),
    ),
    Object.fromEntries(
      Object.entries(e145NifSummary).map(([assetId, entry]) => [
        assetId,
        entry.recomputed,
      ]),
    ),
  );
  const directRecordProjection = tob.records
    .filter((entry) => entry.direct)
    .map((entry) => ({
      activeZpid: entry.activeMatches[0].zpid,
      activeZoningPointPhysicalIndex:
        entry.activeMatches[0].physicalIndex,
      flags: entry.flags,
      gateCode: entry.activeMatches[0].gateCode,
      noconvertFileName: entry.noconvert.fileName,
      noconvertId: entry.noconvert.id,
      rawRecordSha256: entry.rawRecordSha256,
      recordIndex: entry.fileRecordIndex,
      sourceFile: entry.sourceFile,
      tobKey: entry.key,
      type: entry.type,
      typeId: entry.typeId,
    }));
  ledger.equal(
    'upstream.e155TobDirectAgreement',
    'upstream',
    'E155 四条 direct TOB 记录与本次 39×2 目录字节重算完全一致',
    e155Contract.tobDirectEvidence.records,
    directRecordProjection,
  );
  ledger.equal(
    'upstream.eventTicketLandingReconnect',
    'upstream',
    'E94/E134/E97/E177 上游边界与本次复算一致',
    {
      e94Rows: event.e94.activeEventRows,
      eventRuntimeInterpretation:
        event.e177.counts['NewWorld.Event'],
      e97SyntheticOnly: reconnect.e97.syntheticOnly,
      e97LiveCapture: reconnect.e97.liveCapture,
      e177RuntimeOpen: reconnect.e177.accounting.runtimeOpenCount,
      e177RuntimeClosed: reconnect.e177.accounting.runtimeClosedCount,
      g09LandingSource:
        landing.fixtures.G09_normal.source,
      persistenceHasZ: landing.persistenceGap.charactersSchemaHasZ,
      ticketRows: ticket.rawTicketRows.length,
    },
    {
      e94Rows: 0,
      eventRuntimeInterpretation: 0,
      e97SyntheticOnly: true,
      e97LiveCapture: false,
      e177RuntimeOpen: 39,
      e177RuntimeClosed: 0,
      g09LandingSource:
        'server-spawn-goto-zone-source-plus-delta-tinfo-origin-xyz-fallback-v1',
      persistenceHasZ: false,
      ticketRows: 2,
    },
  );
  return {
    e145: {
      closureMatrix: e145Closure.closureMatrix,
      counts: e145Original.counts,
      residuals: e145Residuals,
      runtimeBoundary: e145RuntimeBoundary,
      verification: e145Original.verification,
    },
    e155: {
      counts: e155.counts,
      residuals: e155Contract.residuals.map((entry) => ({
        id: entry.id,
        status: entry.status,
      })),
      verification: e155Contract.verification,
    },
    e163: {
      counts: e163.portalRuntimeBoundary,
      directedEdgeCount: e163.zoningPoints.activeDirectedCount,
      verification: e163.verification,
    },
    status: 'cross-checked-without-runtime-promotion',
  };
}

function directRecordsForGate(tob, code) {
  return tob.records.filter((record) => (
    record.direct
    && record.activeMatches.some((match) => match.gateCode === code)
  ));
}

function modelEvidenceForGate({
  bindingClass,
  candidateModelId,
  nif,
  selectedModelId,
}) {
  const modelId = selectedModelId ?? candidateModelId ?? null;
  if (modelId === null) {
    return {
      authority: 'none-model-unbound',
      candidateModelId: null,
      evidenceClass: bindingClass,
      modelId: null,
      runtimePlaybackObserved: null,
      runtimeStatus: 'open',
      selectedModelId: null,
      staticSummary: null,
    };
  }
  const audit = nif[modelId];
  return {
    authority: bindingClass === 'direct'
      ? 'direct-static-tob-binding'
      : 'heuristic-candidate-only',
    candidateModelId,
    evidenceClass: bindingClass,
    modelId,
    runtimePlaybackObserved: null,
    runtimeStatus: 'open',
    selectedModelId,
    staticSummary: {
      blockCount: audit.blockCount,
      collisionCandidateCount: audit.collision.candidateCount,
      collisionCandidateTriangles: audit.collision.triangleCount,
      keyframe: audit.keyframe,
      particle: audit.particle,
      renderablePrimitiveCount: audit.staticRenderable.primitiveCount,
      textureFileNames: audit.textures.fileNames,
      uv: audit.uv,
      visibilityAppCulledShapeCount:
        audit.visibility.appCulledShapeCount,
      runtimeBoundary: 'static-nif-only-runtime-open',
    },
  };
}

function computeGateMatrix({
  event,
  landing,
  ledger,
  nif,
  rawDb,
  reconnect,
  ticket,
  tob,
  upstream,
  web,
  gates: baseGates,
}) {
  const ticketsByDirection = new Map(
    ticket.rawTicketRows.map((entry) => [
      entry.routeDirectionId,
      entry,
    ]),
  );
  const gates = baseGates.map((base) => {
    const {
      anchor,
      code,
      e155Gate,
      identity,
      rawZoningPoint,
      webGate,
    } = base;
    const { portal } = webGate;
    const bindingClass = e155Gate.bindingClass;
    const selectedModelId = e155Gate.modelSelection.selectedModelId;
    const candidateModelId = e155Gate.modelSelection.candidateModelId;
    const currentWebModelId = portal.modelAssetId;
    const directRecords = directRecordsForGate(tob, code);
    const rawTicket = ticketsByDirection.get(identity.routeDirectionId)
      ?? null;
    const currentWebVisible = portal.visible !== false;
    const currentWebVisibleInWorld = portal.visibleInWorld !== false;
    const currentWebRendered =
      currentWebVisible && currentWebVisibleInWorld;
    return {
      binding: {
        candidateModelId,
        candidateStatus: bindingClass === 'direct'
          ? 'not-applicable-direct-selected'
          : bindingClass === 'heuristic'
            ? 'heuristic-candidate-not-authoritative'
            : 'no-model-evidence',
        currentWebMismatch:
          e155Gate.modelSelection.currentWebMismatch,
        currentWebModelId,
        directTobEvidence: {
          matched: directRecords.length > 0,
          records: directRecords.map((record) => ({
            activeMatches: record.activeMatches,
            fileRecordIndex: record.fileRecordIndex,
            inactiveZoningPointOverlaps:
              record.inactiveZoningPointOverlaps,
            key: record.key,
            noconvert: record.noconvert,
            rawRecordSha256: record.rawRecordSha256,
            sourceFile: record.sourceFile,
            sourceOffset: record.sourceOffset,
            type: record.type,
            typeId: record.typeId,
          })),
        },
        evidenceClass: bindingClass,
        heuristicAnchorEvidence: anchor
          ? {
              anchorPortalId: anchor.portalId,
              authority: 'candidate-only',
              rawPortalRecordSha256: anchor.rawRecordSha256,
              serverCoordinates: anchor.serverCoordinates,
            }
          : null,
        modelEvidence: modelEvidenceForGate({
          bindingClass,
          candidateModelId,
          nif,
          selectedModelId,
        }),
        selectedModelId,
        webApplyAllowed: false,
        webModelSelectionStatus: bindingClass === 'direct'
          ? 'current-web-mismatch-must-not-enable'
          : bindingClass === 'heuristic'
            ? 'candidate-only-must-not-promote'
            : 'no-evidence-do-not-assign',
      },
      code,
      currentWeb: {
        exactAnchor: portal.exactAnchor === true,
        modelAssetId: currentWebModelId,
        modelSelectionSource: portal.modelSelectionSource,
        rendered: currentWebRendered,
        routeCombinedZoneMapping: portal.routeCombinedZoneMapping,
        triggerBox: cloneJson(portal.triggerBox),
        triggerBoxAdjusted: portal.triggerBoxAdjusted,
        triggerBoxClampDelta: cloneJson(portal.triggerBoxClampDelta),
        triggerBoxOriginalLocal: cloneJson(portal.triggerBoxOriginalLocal),
        triggerBoxSource: portal.triggerBoxSource,
        triggerBoxWorld: cloneJson(portal.triggerBoxWorld),
        transitionMode: portal.transitionMode,
        visible: currentWebVisible,
        visibleInWorld: currentWebVisibleInWorld,
      },
      identity: {
        ...identity,
        destinationName: portal.destinationName,
        destinationRole: portal.destinationRole,
        webDerived: portal.webDerived,
      },
      rawZoningPoint: projectRawZoningPoint(rawZoningPoint),
      routeTicket: {
        rawRow: rawTicket,
        runtimeEnforcementStatus: 'open',
        runtimeRequired: rawTicket !== null,
        webProjection: cloneJson(portal.routeTicket),
        webRequired: portal.routeTicketRequired,
      },
      routing: {
        combinedZoneBoundaryExit: portal.combinedZoneBoundaryExit,
        combinedZoneExitBand: portal.combinedZoneExitBand,
        combinedZoneExitBandSource:
          portal.combinedZoneExitBandSource,
        rawDatabaseRole: identity.routeCombinedZoneMapping
          ? 'combined-zone-web-adaptation-no-independent-active-zpid'
          : 'active-zoningpoint-direct-row',
        triggerBoxOrigin: 'current-web-projection-not-original-spatial-tree',
      },
      runtime: {
        animation: openRuntimeComponent({
          candidateModelId,
          staticPayloadOnly: true,
        }),
        collision: openRuntimeComponent({
          authoritative: false,
          candidateOnly: true,
        }),
        event: openRuntimeComponent({
          perGateBindingObserved: false,
          validEventCorpusAvailable:
            event.validEventCorpusAvailable,
        }),
        landing: openRuntimeComponent({
          persistencePersistsZ:
            landing.persistenceGap.saveCharacterRuntimePersistsZ,
          rngSeed: null,
        }),
        reconnect: openRuntimeComponent({
          liveCapture: reconnect.e97.liveCapture,
          syntheticOnly: reconnect.e97.syntheticOnly,
        }),
        visibility: openRuntimeComponent({
          currentWebRendered,
          currentWebVisible,
          currentWebVisibleInWorld,
        }),
      },
      runtimeClosed: false,
      serviceStatus: 'open-runtime-unobserved',
    };
  });
  const projection = gates.map((gate) => ({
    bindingClass: gate.binding.evidenceClass,
    candidateModelId: gate.binding.candidateModelId,
    code: gate.code,
    currentWebMismatch: gate.binding.currentWebMismatch,
    currentWebModelId: gate.binding.currentWebModelId,
    destinationZoneId: gate.identity.destinationZoneId,
    routeDirectionId: gate.identity.routeDirectionId,
    routeKind: gate.identity.routeKind,
    routeZpid: gate.identity.routeZpid,
    selectedModelId: gate.binding.selectedModelId,
    zoneId: gate.identity.zoneId,
  }));
  ledger.equal(
    'matrix.gateProjection36',
    'matrix',
    '36 门决定、模型选择与路线身份逐门固定',
    projection,
    [
      ['G01', '120->199', 'heuristic'],
      ['G02', '121->131', 'no-evidence'],
      ['G03', '121->199', 'no-evidence'],
      ['G04', '122->199', 'no-evidence'],
      ['G05', '131->121', 'no-evidence'],
      ['G06', '199->120', 'heuristic'],
      ['G07', '199->121', 'no-evidence'],
      ['G08', '199->122', 'no-evidence'],
      ['G09', '199->299', 'direct'],
      ['G10', '199->499', 'no-evidence'],
      ['G11', '199->599', 'no-evidence'],
      ['G12', '220->299', 'heuristic'],
      ['G13', '221->299', 'no-evidence'],
      ['G14', '222->299', 'no-evidence'],
      ['G15', '299->199', 'direct'],
      ['G16', '299->220', 'heuristic'],
      ['G17', '299->221', 'no-evidence'],
      ['G18', '299->222', 'no-evidence'],
      ['G19', '299->399', 'direct'],
      ['G20', '299->499', 'no-evidence'],
      ['G21', '320->399', 'heuristic'],
      ['G22', '321->399', 'no-evidence'],
      ['G23', '322->399', 'no-evidence'],
      ['G24', '399->299', 'direct'],
      ['G25', '399->320', 'heuristic'],
      ['G26', '399->321', 'no-evidence'],
      ['G27', '399->322', 'no-evidence'],
      ['G28', '399->499', 'no-evidence'],
      ['G29', '410->499', 'no-evidence'],
      ['G30', '499->199', 'no-evidence'],
      ['G31', '499->299', 'no-evidence'],
      ['G32', '499->399', 'no-evidence'],
      ['G33', '499->410', 'no-evidence'],
      ['G34', '520->599', 'no-evidence'],
      ['G35', '599->199', 'no-evidence'],
      ['G36', '599->520', 'no-evidence'],
    ].map(([code, direction, bindingClass]) => {
      const upstreamGate = e155GateByCode(baseGates, code);
      const [zoneId, destinationZoneId] = direction
        .split('->')
        .map(Number);
      return {
        bindingClass,
        candidateModelId: bindingClass === 'heuristic'
          ? 'es_portal'
          : null,
        code,
        currentWebMismatch: bindingClass === 'direct',
        currentWebModelId: bindingClass === 'heuristic'
          ? 'es_portal'
          : 'ge_portal',
        destinationZoneId,
        routeDirectionId: direction,
        routeKind: upstreamGate.e155Gate.identity.routeKind,
        routeZpid: upstreamGate.e155Gate.identity.routeZpid,
        selectedModelId: bindingClass === 'direct'
          ? 'portal_1'
          : null,
        zoneId,
      };
    }),
  );
  const bindingClassCounts = countBy(
    gates,
    (gate) => gate.binding.evidenceClass,
  );
  const currentWebModelCounts = countBy(
    gates,
    (gate) => gate.binding.currentWebModelId,
  );
  const runtimeComponentCounts = Object.fromEntries(
    E165_RUNTIME_COMPONENTS.map((component) => [
      component,
      {
        open: gates.filter(
          (gate) => gate.runtime[component].status === 'open',
        ).length,
      },
    ]),
  );
  const summary = {
    allRuntimeComponentsOpen: gates.every((gate) => (
      E165_RUNTIME_COMPONENTS.every((component) => (
        gate.runtime[component].status === 'open'
        && gate.runtime[component].observed === null
        && gate.runtime[component].runtimeClosed === false
      ))
    )),
    bindingClassCounts,
    combinedZoneGateCodes: [...E165_COMBINED_ZONE_GATES],
    currentWebModelCounts,
    currentWebMismatchGateCodes: E165_DIRECT_GATES.filter(
      (code) => gates.find((gate) => gate.code === code)
        .binding.currentWebMismatch,
    ),
    directGateCodes: [...E165_DIRECT_GATES],
    gateCount: gates.length,
    heuristicGateCodes: [...E165_HEURISTIC_GATES],
    noEvidenceGateCount: 26,
    runtimeClosedGateCount: 0,
    runtimeComponentCounts,
    runtimeOpenComponentCount: gates.length * E165_RUNTIME_COMPONENTS.length,
    runtimeOpenGateCount: 36,
    ticketGateCodes: [...E165_TICKET_GATES],
  };
  ledger.equal(
    'matrix.summary',
    'matrix',
    '矩阵固定 36 门、4/6/26、6/30、4 mismatch、216 运行组件全 open',
    {
      allRuntimeComponentsOpen: summary.allRuntimeComponentsOpen,
      bindingClassCounts: summary.bindingClassCounts,
      currentWebMismatchGateCodes: summary.currentWebMismatchGateCodes,
      currentWebModelCounts: summary.currentWebModelCounts,
      runtimeClosedGateCount: summary.runtimeClosedGateCount,
      runtimeOpenComponentCount: summary.runtimeOpenComponentCount,
      runtimeOpenGateCount: summary.runtimeOpenGateCount,
    },
    {
      allRuntimeComponentsOpen: true,
      bindingClassCounts: {
        direct: 4,
        heuristic: 6,
        'no-evidence': 26,
      },
      currentWebMismatchGateCodes: [...E165_DIRECT_GATES],
      currentWebModelCounts: {
        es_portal: 6,
        ge_portal: 30,
      },
      runtimeClosedGateCount: 0,
      runtimeOpenComponentCount: 216,
      runtimeOpenGateCount: 36,
    },
  );
  ledger.equal(
    'matrix.ticketBindings',
    'matrix',
    '仅 G11/G35 有票券，G34 无票；票券运行态执行保持 open',
    gates
      .filter((gate) => gate.routeTicket.runtimeRequired)
      .map((gate) => [
        gate.code,
        gate.identity.routeDirectionId,
        gate.rawZoningPoint.zpid,
        gate.rawZoningPoint.needItemId,
        gate.rawZoningPoint.needItemType,
        gate.runtimeClosed,
      ]),
    [
      ['G11', '199->599', 112, 2031, 2, false],
      ['G35', '599->199', 111, 2030, 2, false],
    ],
  );
  ledger.true(
    'matrix.g34NoTicket',
    'matrix',
    'G34 520->599 ZPID107 无票券',
    gates.find((gate) => gate.code === 'G34').routeTicket.runtimeRequired
      === false,
  );
  ledger.equal(
    'matrix.combinedZoneGates',
    'matrix',
    'G29/G33 仅由组合区控制流形成，routeZpid=null 且无原始 active ZP 行',
    gates
      .filter((gate) => E165_COMBINED_ZONE_GATES.includes(gate.code))
      .map((gate) => ({
        code: gate.code,
        rawZoningPoint: gate.rawZoningPoint,
        routeCombinedZoneMapping: gate.identity.routeCombinedZoneMapping,
        routeZpid: gate.identity.routeZpid,
      })),
    [
      {
        code: 'G29',
        rawZoningPoint: null,
        routeCombinedZoneMapping: true,
        routeZpid: null,
      },
      {
        code: 'G33',
        rawZoningPoint: null,
        routeCombinedZoneMapping: true,
        routeZpid: null,
      },
    ],
  );
  return {
    gates,
    summary,
    upstreamCrossCheck: cloneJson(upstream),
  };
}

function e155GateByCode(baseGates, code) {
  const found = baseGates.find((entry) => entry.code === code);
  requireCondition(Boolean(found), 'E165_BASE_GATE_MISSING', code);
  return found;
}

export function assertPortalGateMatrixCore(gates) {
  requireCondition(
    Array.isArray(gates) && gates.length === 36,
    'E165_INVARIANT_GATE_COUNT',
  );
  const expectedCodes = Array.from(
    { length: 36 },
    (_, index) => `G${String(index + 1).padStart(2, '0')}`,
  );
  requireCondition(
    canonicalJson(gates.map((gate) => gate.code)) === canonicalJson(expectedCodes),
    'E165_INVARIANT_GATE_CODES',
  );
  const directionSet = new Set();
  let directCount = 0;
  let heuristicCount = 0;
  let noEvidenceCount = 0;
  for (let index = 0; index < gates.length; index += 1) {
    const gate = gates[index];
    const expectedDirection = E165_GATE_DIRECTIONS[index];
    const expectedCode = expectedCodes[index];
    requireCondition(
      gate.code === expectedCode
        && gate.identity.routeDirectionId === expectedDirection,
      `E165_INVARIANT_GATE_ORDER:${gate.code}`,
    );
    requireCondition(
      !directionSet.has(expectedDirection),
      `E165_INVARIANT_GATE_DIRECTION_DUPLICATE:${expectedDirection}`,
    );
    directionSet.add(expectedDirection);
    const [zoneId, destinationZoneId] = expectedDirection
      .split('->')
      .map(Number);
    requireCondition(
      gate.identity.zoneId === zoneId
        && gate.identity.destinationZoneId === destinationZoneId
        && E165_ACTIVE_ZONE_IDS.includes(zoneId)
        && E165_ACTIVE_ZONE_IDS.includes(destinationZoneId),
      `E165_INVARIANT_GATE_IDENTITY:${gate.code}`,
    );
    const combined = E165_COMBINED_ZONE_GATES.includes(gate.code);
    requireCondition(
      gate.identity.routeCombinedZoneMapping === combined
        && (combined
          ? gate.identity.routeZpid === null
            && gate.rawZoningPoint === null
          : Number.isInteger(gate.identity.routeZpid)
            && gate.rawZoningPoint !== null
            && gate.rawZoningPoint.zpid === gate.identity.routeZpid
            && gate.rawZoningPoint.sourceZoneId === zoneId
            && gate.rawZoningPoint.destinationZoneId === destinationZoneId),
      `E165_INVARIANT_GATE_ROUTE:${gate.code}`,
    );
    const expectedClass = E165_DIRECT_GATES.includes(gate.code)
      ? 'direct'
      : E165_HEURISTIC_GATES.includes(gate.code)
        ? 'heuristic'
        : 'no-evidence';
    requireCondition(
      gate.binding.evidenceClass === expectedClass,
      `E165_INVARIANT_BINDING_CLASS:${gate.code}`,
    );
    if (expectedClass === 'direct') {
      directCount += 1;
      requireCondition(
        gate.binding.selectedModelId === 'portal_1'
          && gate.binding.candidateModelId === null
          && gate.binding.currentWebModelId === 'ge_portal'
          && gate.binding.currentWebMismatch === true
          && gate.binding.webApplyAllowed === false,
        `E165_INVARIANT_DIRECT_BINDING:${gate.code}`,
      );
    } else if (expectedClass === 'heuristic') {
      heuristicCount += 1;
      requireCondition(
        gate.binding.selectedModelId === null
          && gate.binding.candidateModelId === 'es_portal'
          && gate.binding.currentWebModelId === 'es_portal'
          && gate.binding.currentWebMismatch === false
          && gate.binding.webApplyAllowed === false
          && gate.binding.heuristicAnchorEvidence?.authority
            === 'candidate-only',
        `E165_INVARIANT_HEURISTIC_PROMOTION:${gate.code}`,
      );
    } else {
      noEvidenceCount += 1;
      requireCondition(
        gate.binding.selectedModelId === null
          && gate.binding.candidateModelId === null
          && gate.binding.currentWebModelId === 'ge_portal'
          && gate.binding.currentWebMismatch === false
          && gate.binding.webApplyAllowed === false,
        `E165_INVARIANT_NO_EVIDENCE_BINDING:${gate.code}`,
      );
    }
    const expectedTicket = E165_TICKET_GATES.includes(gate.code);
    requireCondition(
      gate.routeTicket.runtimeRequired === expectedTicket
        && gate.routeTicket.runtimeEnforcementStatus === 'open',
      `E165_INVARIANT_TICKET:${gate.code}`,
    );
    requireCondition(
      gate.runtimeClosed === false
        && gate.serviceStatus === 'open-runtime-unobserved'
        && canonicalJson(Object.keys(gate.runtime).sort())
          === canonicalJson([...E165_RUNTIME_COMPONENTS].sort()),
      `E165_INVARIANT_RUNTIME_SET:${gate.code}`,
    );
    for (const component of E165_RUNTIME_COMPONENTS) {
      const state = gate.runtime[component];
      requireCondition(
        state.status === 'open'
          && state.observed === null
          && state.runtimeClosed === false,
        `E165_INVARIANT_RUNTIME_OPEN:${gate.code}:${component}`,
      );
    }
  }
  requireCondition(
    directCount === 4
      && heuristicCount === 6
      && noEvidenceCount === 26,
    'E165_INVARIANT_BINDING_COUNTS',
  );
  return true;
}

export function assertTobBindingInvariants(tob, gates) {
  requireCondition(
    tob && Array.isArray(tob.records)
      && Array.isArray(tob.summary?.directGateCodes),
    'E165_INVARIANT_TOB_INPUT',
  );
  const directRecords = tob.records.filter((entry) => entry.direct);
  const excludedRecords = tob.records.filter((entry) => !entry.direct);
  requireCondition(
    tob.records.length === 10
      && directRecords.length === 4
      && excludedRecords.length === 6,
    'E165_INVARIANT_TOB_COUNTS',
  );
  requireCondition(
    canonicalJson(
      directRecords
        .map((entry) => entry.activeMatches[0]?.gateCode)
        .sort(),
    ) === canonicalJson([...E165_DIRECT_GATES].sort()),
    'E165_INVARIANT_TOB_DIRECT_GATES',
  );
  for (const record of directRecords) {
    requireCondition(
      record.type === 6
        && record.typeId === 3
        && record.noconvert?.normalizedFileName === 'portal_1.nif'
        && record.activeMatches.length === 1
        && record.excluded === false,
      `E165_INVARIANT_TOB_DIRECT_RECORD:${record.key}`,
    );
  }
  const excludedKeys = new Set();
  for (const record of excludedRecords) {
    excludedKeys.add(record.key);
    requireCondition(
      record.direct === false
        && record.excluded === true
        && record.activeMatches.length === 0,
      `E165_INVARIANT_TOB_EXTRAPOLATION:${record.key}`,
    );
  }
  for (const gate of gates) {
    const directEvidence = gate.binding?.directTobEvidence;
    requireCondition(
      directEvidence && typeof directEvidence === 'object',
      `E165_INVARIANT_TOB_GATE_EVIDENCE:${gate.code}`,
    );
    const expected = E165_DIRECT_GATES.includes(gate.code);
    requireCondition(
      directEvidence.matched === expected,
      `E165_INVARIANT_TOB_GATE_MATCH:${gate.code}`,
    );
    requireCondition(
      !directEvidence.records.some(
        (record) => excludedKeys.has(record.key),
      ),
      `E165_INVARIANT_TOB_EXCLUDED_BOUND:${gate.code}`,
    );
    if (expected) {
      requireCondition(
        directEvidence.records.length === 1
          && directEvidence.records[0].typeId === 3
          && directEvidence.records[0].noconvert.fileName
            .toLowerCase() === 'portal_1.nif',
        `E165_INVARIANT_TOB_DIRECT_BOUND:${gate.code}`,
      );
    } else {
      requireCondition(
        directEvidence.records.length === 0,
        `E165_INVARIANT_TOB_NON_DIRECT_BOUND:${gate.code}`,
      );
    }
  }
  return true;
}

export function assertNifRuntimeBoundary(nif) {
  requireCondition(
    nif && nif.portal_1 && nif.es_portal && nif.ge_portal,
    'E165_INVARIANT_NIF_MODELS',
  );
  const expected = {
    es_portal: {
      appCulled: 4,
      blocks: 37,
      collision: 4,
      collisionTriangles: 160,
      primitives: 2,
      shapes: 6,
    },
    ge_portal: {
      appCulled: 34,
      blocks: 128,
      collision: 34,
      collisionTriangles: 76,
      primitives: 2,
      shapes: 36,
    },
    portal_1: {
      appCulled: 0,
      blocks: 24,
      collision: 1,
      collisionTriangles: 2,
      primitives: 0,
      shapes: 2,
    },
  };
  for (const [assetId, values] of Object.entries(expected)) {
    const audit = nif[assetId];
    requireCondition(
      audit.blockCount === values.blocks
        && audit.shapes.length === values.shapes
        && audit.visibility.appCulledShapeCount === values.appCulled
        && audit.collision.candidateCount === values.collision
        && audit.collision.triangleCount
          === values.collisionTriangles
        && audit.staticRenderable.primitiveCount === values.primitives,
      `E165_INVARIANT_NIF_STATIC_COUNTS:${assetId}`,
    );
    requireCondition(
      audit.visibility.runtimeVisibilityStatus === 'open'
        && audit.visibility.runtimeVisibilityObserved === null
        && audit.collision.runtimeCollisionStatus === 'open'
        && audit.collision.runtimeCollisionObserved === null
        && audit.textures.fileNames.length > 0,
      `E165_INVARIANT_NIF_RUNTIME_BOUNDARY:${assetId}`,
    );
    if (audit.particle) {
      requireCondition(
        audit.particle.runtimeStatus === 'open'
          && audit.particle.runtimePlaybackObserved === null,
        `E165_INVARIANT_NIF_PARTICLE_BOUNDARY:${assetId}`,
      );
    }
  }
  requireCondition(
    nif.portal_1.collision.blockIndexes[0] === 8
      && nif.portal_1.visibility.appCulledShapeBlockIndexes.length === 0
      && nif.portal_1.staticRenderable.primitiveCount === 0,
    'E165_INVARIANT_NIF_PORTAL1_STATIC_BOUNDARY',
  );
  return true;
}

export function assert410InactiveRowBoundaries(rawDb, gates) {
  requireCondition(
    rawDb?.zoningPoints
      && Array.isArray(rawDb.zoningPoints.zone410InactiveTargetRows)
      && Array.isArray(rawDb.zoningPoints.zone410InactiveSourceRows),
    'E165_INVARIANT_410_INPUT',
  );
  const targetProjection =
    rawDb.zoningPoints.zone410InactiveTargetRows.map((entry) => [
      entry.physicalIndex,
      entry.destinationZoneId,
      entry.zpid,
    ]);
  const sourceProjection =
    rawDb.zoningPoints.zone410InactiveSourceRows.map((entry) => [
      entry.zoneId,
      entry.zpid,
    ]);
  requireCondition(
    canonicalJson(targetProjection) === canonicalJson([
      [61, 403, 62],
      [80, 400, 81],
      [84, 407, 85],
    ]) && canonicalJson(sourceProjection) === canonicalJson([
      [403, 61],
      [400, 82],
      [407, 86],
    ]),
    'E165_INVARIANT_410_INACTIVE_ROWS',
  );
  requireCondition(
    rawDb.zoningPoints.activeBothRows.every(
      (entry) => entry.row.ZoneID !== 410
        && entry.row.ToZoneID !== 410,
    ) && rawDb.zoningPoints.sourceActiveInactiveTargetRows.length === 3
      && rawDb.zoningPoints.inactiveSourceActiveTargetRows.length === 3,
    'E165_INVARIANT_410_ACTIVE_PARTITION',
  );
  const forbiddenDestinations = new Set([400, 403, 407]);
  const forbiddenZpids = new Set([61, 62, 81, 82, 85, 86]);
  for (const gate of gates) {
    requireCondition(
      !forbiddenDestinations.has(gate.identity.destinationZoneId)
        && !forbiddenDestinations.has(gate.identity.zoneId)
        && !(gate.identity.routeZpid !== null
          && forbiddenZpids.has(gate.identity.routeZpid)),
      `E165_INVARIANT_410_GATE_MISUSE:${gate.code}`,
    );
  }
  requireCondition(
    gates
      .filter((gate) => E165_COMBINED_ZONE_GATES.includes(gate.code))
      .every((gate) => (
        gate.identity.routeZpid === null
          && gate.rawZoningPoint === null
      )),
    'E165_INVARIANT_410_COMBINED_BOUNDARY',
  );
  return true;
}

export function assertSyntheticAndBlockedRuntime(reconnect, gates) {
  requireCondition(
    reconnect?.e97 && reconnect?.e177 && Array.isArray(reconnect.e177.gates),
    'E165_INVARIANT_RECONNECT_INPUT',
  );
  requireCondition(
    reconnect.e97.syntheticOnly === true
      && reconnect.e97.liveCapture === false
      && reconnect.e97.runtimeClaim === false
      && reconnect.e97.evidenceGrade === 'B'
      && reconnect.runtimeClosed === false
      && reconnect.syntheticOnly === true,
    'E165_INVARIANT_E97_SYNTHETIC_BOUNDARY',
  );
  const expectedGates = [
    ['E177-G01', 'closed'],
    ['E177-G02', 'closed'],
    ['E177-G03', 'closed'],
    ['E177-G04', 'blocked'],
    ['E177-G05', 'blocked'],
    ['E177-G06', 'blocked'],
    ['E177-G07', 'blocked'],
    ['E177-G08', 'blocked'],
    ['E177-G09', 'blocked'],
    ['E177-G10', 'blocked'],
    ['E177-G11', 'blocked'],
  ];
  requireCondition(
    canonicalJson(
      reconnect.e177.gates.map((entry) => [entry.id, entry.status]),
    ) === canonicalJson(expectedGates),
    'E165_INVARIANT_E177_GATES',
  );
  requireCondition(
    reconnect.e177.accounting.runtimeOpenCount === 39
      && reconnect.e177.accounting.runtimeClosedCount === 0
      && reconnect.e177.accounting.executableNowCount === 0
      && reconnect.e177.accounting.residualsClosedByThisRound.length === 0,
    'E165_INVARIANT_E177_ACCOUNTING',
  );
  for (const gate of gates) {
    requireCondition(
      gate.runtime.reconnect.status === 'open'
        && gate.runtime.reconnect.observed === null
        && gate.runtime.reconnect.runtimeClosed === false
        && gate.runtime.reconnect.syntheticOnly === true
        && gate.runtime.reconnect.liveCapture === false
        && gate.runtime.event.status === 'open'
        && gate.runtime.event.observed === null
        && gate.runtime.event.runtimeClosed === false
        && gate.runtime.event.perGateBindingObserved === false
        && gate.runtime.event.validEventCorpusAvailable === false,
      `E165_INVARIANT_RUNTIME_PROMOTION:${gate.code}`,
    );
  }
  return true;
}

export function verifyPortalGateMatrixInvariants(evidence) {
  requireCondition(
    evidence && typeof evidence === 'object',
    'E165_INVARIANT_EVIDENCE_REQUIRED',
  );
  const gates = evidence.gateMatrix?.gates;
  assertPortalGateMatrixCore(gates);
  assertTobBindingInvariants(evidence.tob, gates);
  assertNifRuntimeBoundary(evidence.nif);
  assert410InactiveRowBoundaries(evidence.rawDb, gates);
  assertSyntheticAndBlockedRuntime(evidence.reconnect, gates);
  requireCondition(
    evidence.web.renderDataCount === 0
      && evidence.web.visibleCount === 0
      && evidence.web.visibleInWorldCount === 0
      && evidence.web.portal1WebPosture.allowlisted === false
      && evidence.web.portal1WebPosture.convertedModelPackagePresent === false
      && evidence.web.portal1WebPosture.importerModelSpecPresent === false
      && evidence.web.portal1WebPosture.portalModelUrlAccepted === false
      && evidence.web.portal1WebPosture.rendererPortal1Accepted === false,
    'E165_INVARIANT_WEB_PORTAL1_BOUNDARY',
  );
  requireCondition(
    canonicalJson(evidence.rawDb.zoningPoints.zone410InactiveTargetRows)
      === canonicalJson(evidence.gateMatrix.inactive410Context?.targetRows),
    'E165_INVARIANT_410_MATRIX_CONTEXT',
  );
  return {
    gateCount: gates.length,
    runtimeComponentCount:
      gates.length * E165_RUNTIME_COMPONENTS.length,
    runtimeClosedCount: 0,
  };
}

export function computePortalGateMatrixEvidence(inputs) {
  const ledger = new AssertionLedger();
  const loaded = loadPinnedInputs(ledger);
  const rawDb = computeRawDatabase(loaded, ledger);
  const nif = computeNifEvidence(loaded, ledger);
  const web = computeCurrentWebEvidence(loaded, rawDb, nif, ledger);
  const baseGates = computeGateBase(loaded, rawDb, web, ledger);
  const tob = computeTobEvidence(loaded, rawDb, baseGates, ledger);
  const event = computeEventEvidence(loaded, ledger);
  const ticket = computeTicketEvidence(loaded, rawDb, ledger);
  const landing = computeLandingEvidence(
    loaded,
    rawDb,
    baseGates,
    ledger,
  );
  const reconnect = computeReconnectEvidence(loaded, rawDb, ledger);
  const missingOriginalArtifacts =
    computeMissingOriginalArtifacts(loaded, ledger);
  const upstream = computeUpstreamCrossCheck({
    event,
    inputs: loaded,
    landing,
    ledger,
    nif,
    rawDb,
    reconnect,
    ticket,
    tob,
    web,
  });
  const gateMatrix = computeGateMatrix({
    event,
    gates: baseGates,
    landing,
    ledger,
    nif,
    rawDb,
    reconnect,
    ticket,
    tob,
    upstream,
    web,
  });
  const e134 = JSON.parse(
    loaded.files.get('e134PortalTickets').toString('utf8'),
  );
  gateMatrix.combinedZoneControlFlow = cloneJson(
    e134.contract.combinedZone499And410,
  );
  gateMatrix.inactive410Context = {
    note:
      '410 的 3 条 active→inactive 与 3 条 inactive→active 原始行只作历史拆分证据，绝不形成 G29/G33 或第七个 active 目标。',
    sourceRows: cloneJson(
      rawDb.zoningPoints.zone410InactiveSourceRows,
    ),
    targetRows: cloneJson(
      rawDb.zoningPoints.zone410InactiveTargetRows,
    ),
  };
  const evidence = {
    assertionSummary: {
      ...ledger.summary(),
      records: ledger.records,
    },
    event,
    gateMatrix,
    inputRecords: loaded.records,
    landing,
    missingOriginalArtifacts,
    nif,
    rawDb,
    reconnect,
    ticket,
    tob,
    upstream,
    web,
  };
  evidence.invariants = verifyPortalGateMatrixInvariants(evidence);
  return evidence;
}

export const E165_RESIDUAL_SPECS = Object.freeze([
  {
    area: 'direct-web-binding',
    blockedBy: [
      'portal_1 conversion/route/raster/particle pipeline absent',
      'E177-G05/G06/G07/G11 runtime capture blocked',
    ],
    blocker:
      'CURRENT_WEB_DIRECT_MODEL_MISMATCH_AND_PORTAL1_PIPELINE_BLOCKED',
    evidenceGradeCurrent: 'A-static',
    gateScope: [...E165_DIRECT_GATES],
    id: 'E165-R01',
    owner: 'RR-06+RR-07',
    positiveClosureRequirement:
      '先完成 portal_1 转换、资源路由、贴图/粒子静态接线与失败即阻断验证，再把 G09/G15/G19/G24 的当前 Web 模型从 ge_portal 修正为 portal_1；不得给其余 32 门派发 portal_1，也不得把静态接线写成运行态可见闭合。',
    prohibitedShortcut:
      '不得用 exactAnchor、Portal 表坐标、inactive overlap 或名称相似替代 TOB type6 直接绑定。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M06'],
    runtimeClaim: false,
    severity: 'critical',
    status: 'open',
    title: 'direct 四门当前 Web 仍误用 ge_portal，portal_1 产品链未接线',
  },
  {
    area: 'heuristic-six-binding',
    blockedBy: [
      'Portal anchor rows are destination anchors only',
      'No per-gate direct TOB type6 record',
    ],
    blocker: 'HEURISTIC_ANCHOR_ONLY_C_GRADE',
    evidenceGradeCurrent: 'C',
    gateScope: [...E165_HEURISTIC_GATES],
    id: 'E165-R02',
    owner: 'RR-06+RR-07',
    positiveClosureRequirement:
      '维持 selectedModelId=null、promotableToDirect=false、webApplyAllowed=false；只有补充原版逐门模型/场景加载或同步运行态正证据后，才允许把 es_portal 候选升格。',
    prohibitedShortcut:
      '不得把 6 个 exact-anchor 的 es_portal 临时回退写成原版确定绑定。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M03', 'M04', 'M06'],
    runtimeClaim: false,
    severity: 'high',
    status: 'open',
    title: '6 个 exact-anchor 启发式门仅为候选，禁止升格',
  },
  {
    area: 'no-evidence-26-binding',
    blockedBy: [
      'No direct TOB type6 gate match',
      'No authoritative heuristic or runtime visual observation',
    ],
    blocker: 'NO_POSITIVE_GATE_MODEL_EVIDENCE',
    evidenceGradeCurrent: 'C-current-web-only',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ).filter(
      (code) => (
        !E165_DIRECT_GATES.includes(code)
        && !E165_HEURISTIC_GATES.includes(code)
      ),
    ),
    id: 'E165-R03',
    owner: 'RR-06+RR-07',
    positiveClosureRequirement:
      '26 门当前不得指定模型；必须对每门取得 active ZP + type6 直接命中或原版运行态加载/画面正证据后逐门收口，G29/G33 还需单独证明组合区控制流。',
    prohibitedShortcut:
      '不得把 noconvert 中存在模型 ID、近邻门或组合区适配盒外推给无证据门。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M03', 'M04', 'M06'],
    runtimeClaim: false,
    severity: 'high',
    status: 'open',
    title: '26 个 no-evidence 门保持模型未绑定',
  },
  {
    area: 'runtime-visibility',
    blockedBy: [
      'E177-G05 client capture blocked',
      'E177-G06 server actor trace blocked',
      'E177-G07 GPU capture blocked',
      'E177-G11 cross-process capture blocked',
    ],
    blocker: 'RUNTIME-VISIBILITY-CAPTURE-UNAVAILABLE',
    evidenceGradeCurrent: 'A/B/C-static-only',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
    id: 'E165-R04',
    owner: 'RR-06+RR-07+RR-16',
    positiveClosureRequirement:
      '对 36 门逐门同步捕获 client/server/GPU 时间窗，记录实例身份、原版 m_bAppCulled 对象状态、加载/裁剪、draw 存在性与画面，并正向证明或否证可见性；当前 Web 0/36 渲染仅是基线。',
    prohibitedShortcut:
      '不得从 NIF m_bAppCulled 静态 flag、当前 Web visible=false 或 morphExcluded 投影反推原版运行可见性。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M03', 'M04', 'M06'],
    runtimeClaim: false,
    severity: 'critical',
    status: 'open',
    title: '36/36 门运行态可见性仍未观测',
  },
  {
    area: 'runtime-animation-particles-textures',
    blockedBy: ['E177-G05', 'E177-G07', 'E177-G11'],
    blocker: 'RUNTIME-ANIMATION-CAPTURE-UNAVAILABLE',
    evidenceGradeCurrent: 'A-static-payload',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
    id: 'E165-R05',
    owner: 'RR-07+RR-16',
    positiveClosureRequirement:
      '逐门/逐资产观测 es_portal keyframe、ge_portal UV、portal_1/ge_fire02 particle+GrowFade、el_portal flip/morph/pixel 的实际求值与最终合成，保存时间戳、控制器参数和前后帧证据。',
    prohibitedShortcut:
      '不得把 NIF 静态 controller/payload 解析、粒子计数或贴图字节存在写成实际播放/合成结果。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M03', 'M04', 'M06'],
    runtimeClaim: false,
    severity: 'high',
    status: 'open',
    title: '动画、粒子、UV、morph 与贴图合成运行态未观测',
  },
  {
    area: 'runtime-collision-trigger',
    blockedBy: [
      'E177-G05 client capture blocked',
      'E177-G06 server actor trace blocked',
      'original world+0xffb4 spatial-tree query unavailable',
    ],
    blocker: 'RUNTIME-COLLISION-CAPTURE-UNAVAILABLE',
    evidenceGradeCurrent: 'A-static-candidates-plus-C-web',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
    id: 'E165-R06',
    owner: 'RR-06+RR-16',
    positiveClosureRequirement:
      '分别观测 ZoningPoint AABB/trigger、NIF propagate/candidate、原版 world+0xffb4 空间树查询和 Web canOccupy，保存玩家位置/扫掠、候选集合、DOP/跳过原因与最终阻挡或传送触发结果。',
    prohibitedShortcut:
      '不得把 NIF collision candidate、Web triggerBox/combinedZone 适配或 canOccupy 诊断候选混作原版权威碰撞。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M03', 'M04', 'M06'],
    runtimeClaim: false,
    severity: 'critical',
    status: 'open',
    title: '逐门权威碰撞、空间树查询与触发结果未闭合',
  },
  {
    area: 'per-gate-event-binding',
    blockedBy: [
      'E177-G09 valid Event/quest corpus blocked',
      'E94 Event table has 0 rows',
      'SpawnGroup 32069 rows all EventID=0',
    ],
    blocker: 'RUNTIME-VALID-EVENT-CORPUS-UNAVAILABLE',
    evidenceGradeCurrent: 'A-empty-corpus-plus-B-generic-chain',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
    id: 'E165-R07',
    owner: 'RR-06+RR-07',
    positiveClosureRequirement:
      '用非空 Event、非零 SpawnGroup.EventID 的隔离语料与同步 trace，逐门记录 cause、28 B eventmsg、32×16 B 队列、pulse、effect type、skill/fallback 与最终传送/扣票结果。',
    prohibitedShortcut:
      '不得把通用 Portal→eventmsg→teleport 静态链、空 Event 表或零 EventID 数据写成逐门事件已触发。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M01', 'M02', 'M03', 'M05'],
    runtimeClaim: false,
    severity: 'critical',
    status: 'open',
    title: '逐门 Event/skill 绑定与实际泵出无有效语料',
  },
  {
    area: 'ticket-transaction-runtime',
    blockedBy: [
      'E177-G08 isolated writable replica blocked',
      'no live ticket/handoff capture',
    ],
    blocker: 'RUNTIME-TICKET-REPLAY-UNAVAILABLE',
    evidenceGradeCurrent: 'A/B-static-contract',
    gateScope: ['G11', 'G34', 'G35'],
    id: 'E165-R08',
    owner: 'RR-06+RR-07',
    positiveClosureRequirement:
      '在隔离部署 schema 回放 G11(199→599, ZPID112, item2031 type2) 与 G35(599→199, ZPID111, item2030 type2)，验证 G34 无票、in-flight 互斥、无定时冷却、consume 后 handoff 失败不退款、finally 解锁与持久化顺序。',
    prohibitedShortcut:
      '不得把静态事务顺序或当前 Web 成功路径当作原版在线票券与失败注入已观测。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M01', 'M05'],
    runtimeClaim: false,
    severity: 'high',
    status: 'open',
    title: 'G11/G35 票券事务与失败注入仅静态闭合',
  },
  {
    area: 'landing-safepoint-runtime',
    blockedBy: [
      'E177-G05 client/server trace blocked',
      'E177-G08 isolated DB write blocked',
      'current Web persistence omits z',
    ],
    blocker: 'RUNTIME-LANDING-AND-Z-PERSISTENCE-UNAVAILABLE',
    evidenceGradeCurrent: 'A/B-static-formula-plus-C-web-gap',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
    id: 'E165-R09',
    owner: 'RR-06+RR-07+RR-02',
    positiveClosureRequirement:
      '逐门同步记录源坐标、ZPID delta、RNG 样本、最终 XYZ、tinfo 禁止时整体 origin 回退、safepoint z≤-500 与 7 区白名单、成功绕过及 DB 重读；同时证明客户端/服务端/Web 落点一致。若保留 Web 持久化链，必须补齐 z 的 schema、save、teleport 与重连回读。',
    prohibitedShortcut:
      '不得用 G09 单门夹具或静态公式代替 36 门运行落点，也不得忽略当前 Web 仅存 x/y 的持久化缺口。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M03', 'M05', 'M06'],
    runtimeClaim: false,
    severity: 'high',
    status: 'open',
    title: '36 门落点、safepoint 与 Web z 持久化缺口开放',
  },
  {
    area: 'reconnect-persistence-web-parity',
    blockedBy: [
      'E97 is syntheticOnly with liveCapture=false',
      'E177-G04..G11 blocked',
      'current Web persists world_id/x/y without z',
    ],
    blocker: 'RUNTIME-RECONNECT-AND-WEB-PARITY-UNAVAILABLE',
    evidenceGradeCurrent: 'B-synthetic-only-plus-C-web',
    gateScope: E165_GATE_DIRECTIONS.map(
      (_, index) => `G${String(index + 1).padStart(2, '0')}`,
    ),
    id: 'E165-R10',
    owner: 'RR-06+RR-07+RR-16',
    positiveClosureRequirement:
      '在隔离副本复现 100 ms heartbeat、50 pulse 重连门、errno 8 reset、19/29/59 s 超时、0xa004→清理→ready_save→save_player 顺序与故障注入；补齐 QST/Event 语料后，再对同一输入序列比较原版与 Web 状态、模型、位置、Event、重连与画面。',
    prohibitedShortcut:
      '不得把 E97 合成探针、E177 只读 SSH/DB 可达性或当前 Web 代码存在写成 live capture 或状态/像素 1:1。',
    requiredEvidenceGrade: 'R-runtime',
    requiredMethods: ['M01', 'M03', 'M05', 'M06'],
    runtimeClaim: false,
    severity: 'critical',
    status: 'open',
    title: '重连、持久化与 Web parity 均未完成运行态闭环',
  },
]);

export const E165_COMPONENT_ACCEPTANCE_CRITERIA = Object.freeze([
  {
    acceptedRuntimeGrade: 'R',
    component: 'visibility',
    currentGateStatus: 'open-null',
    forbiddenEvidence: [
      'NIF m_bAppCulled 静态 bit',
      '当前 Web visible/visibleInWorld=false',
      'morphExcluded 验证侧投影',
      '门数量/模型存在性',
    ],
    requiredEvidence: [
      '同时间窗 client/server/GPU 帧与时间戳',
      '逐门对象实例身份与模型资产 ID',
      '原版对象实例 m_bAppCulled/裁剪/加载状态',
      'draw 调用存在性或缺失证据与最终画面',
      '与原版帧对应的 Web 基线差异',
    ],
    requiredMethods: ['M03', 'M04', 'M06'],
    status: 'open',
  },
  {
    acceptedRuntimeGrade: 'R',
    component: 'animation',
    currentGateStatus: 'open-null',
    forbiddenEvidence: [
      'NIF block/controller 静态存在',
      'keyframe/UV/particle payload 哈希',
      '当前 Web 静态模型展示',
    ],
    requiredEvidence: [
      'keyframe/UV/flip/morph/particle/GrowFade 实际求值样本',
      '控制器参数、时间、目标 shape 与连续帧',
      '贴图选择与最终合成结果',
      '逐门模型实例到动画资产的完整链',
    ],
    requiredMethods: ['M03', 'M04', 'M06'],
    status: 'open',
  },
  {
    acceptedRuntimeGrade: 'R',
    component: 'collision',
    currentGateStatus: 'open-null',
    forbiddenEvidence: [
      'NIF collision candidate 计数',
      'Web triggerBox/combinedZone 适配盒',
      'Web canOccupy candidate-diagnostic-only',
      '静态 propagate 位单独推演',
    ],
    requiredEvidence: [
      '玩家位置/速度/帧序列与输入',
      '原版空间树 world+0xffb4 查询参数、候选集与 DOP/跳过原因',
      'NIF shape 候选到原版碰撞注册/接触的映射',
      '触点、阻挡/穿透/传送触发的最终结果',
    ],
    requiredMethods: ['M03', 'M04', 'M06'],
    status: 'open',
  },
  {
    acceptedRuntimeGrade: 'R',
    component: 'event',
    currentGateStatus: 'open-null',
    forbiddenEvidence: [
      '空 E94 Event 表',
      'EventID 全零的 SpawnGroup/Object',
      '通用 Portal→eventmsg 静态调用链',
      '当前 Web 路由或扣票分支存在',
    ],
    requiredEvidence: [
      '非空 Event/quest 与 SpawnGroup 非零 EventID 隔离语料',
      '逐门 cause、eventmsg 28 B、32×16 B 队列、pulse 与 effect type',
      'skill/direct-teleport/fallback 分支与最终落点',
      '同步服务端执行 trace 与客户端反馈',
    ],
    requiredMethods: ['M01', 'M02', 'M03', 'M05'],
    status: 'open',
  },
  {
    acceptedRuntimeGrade: 'R',
    component: 'landing',
    currentGateStatus: 'open-null',
    forbiddenEvidence: [
      'Portal 锚点坐标',
      'G09 单一静态夹具',
      'safepoint 静态白名单',
      '当前 Web 仅持久化 x/y',
    ],
    requiredEvidence: [
      '逐门源位置、ZPID/delta、number() RNG 样本与最终 XYZ',
      'tinfo 禁止时整体 origin XYZ 回退证据',
      'safepoint z≤-500、7 区白名单、成功绕过与 fallback 101 记录',
      '事务持久化后的重读坐标与 Web parity',
    ],
    requiredMethods: ['M03', 'M05', 'M06'],
    status: 'open',
  },
  {
    acceptedRuntimeGrade: 'R',
    component: 'reconnect',
    currentGateStatus: 'open-null',
    forbiddenEvidence: [
      'E97 syntheticOnly 探针',
      'E177 只读 SSH/DB 可达性',
      '当前 Web 代码存在或合成浏览器状态',
    ],
    requiredEvidence: [
      '隔离部署 schema 的 save/switch/disconnect/故障注入记录',
      'heartbeat、50 pulse 重连门、errno 8 reset 与超时观测',
      '0xa004 保存顺序、当前/交接位置持久化与重连回读',
      '原版与 Web 同输入序列的 state/model/position/Event/pixel 差异',
    ],
    requiredMethods: ['M01', 'M03', 'M05', 'M06'],
    status: 'open',
  },
]);

function trimDirectoryAudit(audit) {
  return {
    aggregateBytes: audit.aggregateBytes,
    aggregateManifestSha256: audit.aggregateManifestSha256,
    fileCount: audit.fileCount,
    files: audit.files.map((entry) => ({
      bytes: entry.bytes,
      name: entry.name,
      recordCount: entry.recordCount,
      sha256: entry.sha256,
    })),
    recordCount: audit.recordCount,
    relativeDirectory: audit.relativeDirectory,
  };
}

function verificationSummary(evidence) {
  const { assertionSummary } = evidence;
  return {
    areaCounts: cloneJson(assertionSummary.areaCounts),
    assertions: assertionSummary.assertions,
    failedAssertions: assertionSummary.failedAssertions,
    passedAssertions: assertionSummary.passedAssertions,
    uniqueAssertionIds: assertionSummary.uniqueAssertionIds,
  };
}

function buildGateMatrixDocument(evidence) {
  const {
    assertionSummary,
    event,
    gateMatrix,
    landing,
    missingOriginalArtifacts,
    nif,
    rawDb,
    reconnect,
    ticket,
    tob,
    upstream,
    web,
  } = evidence;
  return {
    ...baseDocument(
      E165_SCHEMAS.gateMatrix,
      'E165 Portal 36 门逐门证据矩阵',
      '对 17 个 active Zone、36 门身份、原始 ZP AABB/delta/票券、10 条 type6、3 份相关 NIF、当前 Web 投影与六类运行组件进行独立复算；36 门运行态全部 open。',
    ),
    authority: {
      currentWebAuthority: 'current-web-baseline-only',
      evidenceLayers: cloneJson(E165_EVIDENCE_LAYERS),
      forbiddenSubstitutions: [...E165_FORBIDDEN_SUBSTITUTIONS],
      originalRuntimeAuthority: 'open-not-established',
      runtimeAuthority: 'open-not-established',
      staticEvidenceOnly: true,
    },
    combinedZoneControlFlow: cloneJson(
      gateMatrix.combinedZoneControlFlow,
    ),
    currentWeb: {
      activeWorldCount: web.activeWorldCount,
      assetManifest: cloneJson(web.assetManifest),
      currentWebModelCounts: cloneJson(web.currentWebModelCounts),
      filter: web.filter,
      filterOccurrences: web.filterOccurrences,
      portal1WebPosture: cloneJson(web.portal1WebPosture),
      renderDataCount: web.renderDataCount,
      visibleCount: web.visibleCount,
      visibleInWorldCount: web.visibleInWorldCount,
    },
    eventBoundary: cloneJson(event),
    gates: cloneJson(gateMatrix.gates),
    inactive410Context: cloneJson(gateMatrix.inactive410Context),
    landingAndSafepoint: cloneJson(landing),
    missingOriginalArtifacts: cloneJson(missingOriginalArtifacts),
    nif: cloneJson(nif),
    rawDatabase: {
      portal: cloneJson(rawDb.portal),
      zoningPoints: {
        activeBothCount: rawDb.zoningPoints.activeBothRows.length,
        activeRowCount: rawDb.zoningPoints.activeRowCount,
        columnNames: cloneJson(rawDb.zoningPoints.columnNames),
        inactiveCount:
          rawDb.zoningPoints.inactiveZoningPointRows.length,
        inactiveSourceActiveTargetCount:
          rawDb.zoningPoints.inactiveSourceActiveTargetRows.length,
        physicalRowCount: rawDb.zoningPoints.physicalRowCount,
        recordLength: rawDb.zoningPoints.recordLength,
        sourceActiveCount: rawDb.zoningPoints.sourceActiveRows.length,
        sourceActiveInactiveTargetCount:
          rawDb.zoningPoints.sourceActiveInactiveTargetRows.length,
        zone410InactiveSourceRows: cloneJson(
          rawDb.zoningPoints.zone410InactiveSourceRows,
        ),
        zone410InactiveTargetRows: cloneJson(
          rawDb.zoningPoints.zone410InactiveTargetRows,
        ),
      },
      zones: {
        activeRows: cloneJson(rawDb.zones.activeRows),
        activeZoneIds: cloneJson(rawDb.zones.activeZoneIds),
        physicalRowCount: rawDb.zones.physicalRowCount,
        recordLength: rawDb.zones.recordLength,
      },
    },
    reconnectBoundary: cloneJson(reconnect),
    summary: {
      ...cloneJson(gateMatrix.summary),
      directTobRecordCount: tob.summary.directRecordCount,
      excludedTobRecordCount: tob.summary.excludedRecordCount,
      inputPinCount: evidence.inputRecords.length,
      ticketRawRowCount: ticket.rawTicketRows.length,
      type6RecordCount: tob.summary.totalRecordCount,
    },
    ticketBoundary: cloneJson(ticket),
    tob: {
      directories: tob.directories.map(trimDirectoryAudit),
      noconvert: cloneJson(tob.noconvert),
      records: cloneJson(tob.records),
      summary: cloneJson(tob.summary),
    },
    upstreamCrossCheck: cloneJson(upstream),
    verification: {
      ...verificationSummary(evidence),
      invariantSummary: cloneJson(evidence.invariants),
      records: cloneJson(assertionSummary.records),
    },
  };
}

function buildEvidenceCriteriaDocument({
  evidence,
  implementationPins,
  matrixDocument,
}) {
  return {
    ...baseDocument(
      E165_SCHEMAS.evidenceCriteria,
      'E165 证据分层、组件验收标准与逐门取证契约',
      '固定 A/B/C/R 分层、六类运行组件 R 级正证据门槛、M01–M06 方法、49 项输入 pin 与 36 门逐门取证清单。',
    ),
    assertionLedger: {
      ...verificationSummary(evidence),
      records: cloneJson(evidence.assertionSummary.records),
    },
    closureRules: {
      allGateComponentsMustBeIndependentlyObserved: true,
      currentClosedComponentCount: 0,
      currentClosedGateCount: 0,
      evidenceGradeRequirement: 'R',
      missingObservationRepresentedAs: null,
      runtimeOpenComponentCount: 216,
      staticEvidenceCannotCloseRuntimeComponent: true,
      webParityRequiresPriorOriginalRuntimeClosure: true,
    },
    componentAcceptanceCriteria:
      cloneJson(E165_COMPONENT_ACCEPTANCE_CRITERIA),
    evidenceLayers: cloneJson(E165_EVIDENCE_LAYERS),
    forbiddenSubstitutions: [...E165_FORBIDDEN_SUBSTITUTIONS],
    frozenInputs: {
      inputCount: evidence.inputRecords.length,
      inputPins: cloneJson(evidence.inputRecords),
      implementationPins: cloneJson(implementationPins),
      pinnedFileCount: new Set(
        evidence.inputRecords.map((entry) => entry.logicalPath),
      ).size,
    },
    gateEvidenceContracts: matrixDocument.gates.map((gate) => ({
      bindingClass: gate.binding.evidenceClass,
      candidateModelId: gate.binding.candidateModelId,
      code: gate.code,
      components: cloneJson(gate.runtime),
      currentWebModelId: gate.binding.currentWebModelId,
      requiredMethods: [...new Set(
        E165_COMPONENT_ACCEPTANCE_CRITERIA.flatMap(
          (entry) => entry.requiredMethods,
        ),
      )].sort(),
      routeDirectionId: gate.identity.routeDirectionId,
      runtimeClosed: false,
      selectedModelId: gate.binding.selectedModelId,
    })),
    matrixBoundary: {
      artifact: 'e165-portal-36-gate-matrix.json',
      invariantSummary: cloneJson(evidence.invariants),
      summary: cloneJson(matrixDocument.summary),
    },
    missingOriginalArtifacts: cloneJson(
      evidence.missingOriginalArtifacts,
    ),
    recomputeRules: [
      'Portal/ZoneData/ZoningPoint 三张原始 FRM/MYD 按记录长度逐行解码；Portal 6 个 heuristic anchor 与 410 六条 inactive 行逐字节哈希。',
      'map/tob 与 zone/info 两目录各 39 个文件独立聚合，确认字节一致后再从 14,455 条 32 B 记录中重算 10 条 type6。',
      'portal_1/es_portal/ge_portal 三份 NIF 使用 ENVIRONMENT_* 与 NIF_MAGIC_* 扩展块表解析；PNG 只读取 IHDR 与字节哈希，不推断运行态效果。',
      '当前离线 Web 从 WORLDS、world-renderer、portal-assets、server、importer、particle contract 与 DB/realtime 源码独立导出 36 门投影和 z 持久化缺口。',
      'Event/ticket/landing/reconnect 分别以 E94/E138、E134、E169、E97 与 E177 只读固定输入复算，所有运行断言保持 open/null。',
      '输出使用确定性 JSON、双内存构建、真实双写与逐字节回读；manifest 自排除，任一额外/缺失/非普通/链接/篡改条目均失败即阻断。',
    ],
    runtimeMethods: cloneJson(E165_RUNTIME_METHODS),
    verification: {
      ...verificationSummary(evidence),
      invariantSummary: cloneJson(evidence.invariants),
    },
  };
}

function buildResidualRegisterDocument(evidence) {
  const residuals = cloneJson(E165_RESIDUAL_SPECS);
  return {
    ...baseDocument(
      E165_SCHEMAS.residualRegister,
      'E165 Portal 36 门残余取证契约',
      'E165-R01–R10 共十项全部 open，明确逐门范围、R 级验收证据、M01–M06 方法与禁止替代。',
    ),
    closureRules: {
      allResidualsRequirePositiveEvidence: true,
      closedCount: 0,
      runtimeClaim: false,
      staticEvidenceCannotCloseRuntimeResidual: true,
      unresolvedStatus: 'open',
    },
    prohibitedShortcuts: [...E165_FORBIDDEN_SUBSTITUTIONS],
    residualCoverage: {
      'E165-R01': {
        artifact: 'e165-portal-36-gate-matrix.json',
        gateCodes: [...E165_DIRECT_GATES],
      },
      'E165-R02': {
        artifact: 'e165-portal-36-gate-matrix.json',
        gateCodes: [...E165_HEURISTIC_GATES],
      },
      'E165-R03': {
        artifact: 'e165-portal-36-gate-matrix.json',
        gateCodes: residuals.find(
          (entry) => entry.id === 'E165-R03',
        ).gateScope,
      },
      'E165-R04': {
        artifact: 'e165-evidence-criteria.json',
        component: 'visibility',
      },
      'E165-R05': {
        artifact: 'e165-evidence-criteria.json',
        component: 'animation',
      },
      'E165-R06': {
        artifact: 'e165-evidence-criteria.json',
        component: 'collision',
      },
      'E165-R07': {
        artifact: 'e165-evidence-criteria.json',
        component: 'event',
      },
      'E165-R08': {
        artifact: 'e165-evidence-criteria.json',
        gateCodes: ['G11', 'G34', 'G35'],
      },
      'E165-R09': {
        artifact: 'e165-evidence-criteria.json',
        component: 'landing',
      },
      'E165-R10': {
        artifact: 'e165-evidence-criteria.json',
        component: 'reconnect',
      },
    },
    residuals,
    summary: {
      closedCount: 0,
      bySeverity: countBy(residuals, (entry) => entry.severity),
      openCount: residuals.length,
      residualCount: residuals.length,
      runtimeClaim: false,
      totalCount: residuals.length,
    },
    verification: verificationSummary(evidence),
  };
}

function renderPortalGateReport({
  criteriaDocument,
  evidence,
  matrixDocument,
  residualDocument,
  sourcePins,
}) {
  const lines = [];
  const push = (...entries) => lines.push(...entries);
  const summary = matrixDocument.summary;
  const verification = matrixDocument.verification;
  const rawZoning = matrixDocument.rawDatabase.zoningPoints;
  const tob = matrixDocument.tob;
  const nif = matrixDocument.nif;
  const web = matrixDocument.currentWeb;
  const event = matrixDocument.eventBoundary;
  const ticket = matrixDocument.ticketBoundary;
  const landing = matrixDocument.landingAndSafepoint;
  const reconnect = matrixDocument.reconnectBoundary;
  const combined = matrixDocument.combinedZoneControlFlow;

  push('# E165：Portal 36 门逐门证据矩阵与残余取证契约');
  push('');
  push('> [!warning] 静态复算与运行态边界');
  push(
    '> 本轮只读固定输入、既有证据与当前源码，完成 Portal 36 门逐门矩阵和残余取证契约。`runtimeClaim=false`、`originalParityClaim=false`；未联网、未 SSH、未启动服务、客户端、浏览器或原版二进制，未修改产品源码或共享索引。',
  );
  push('');
  push(
    `- 工作项：\`${E165_WORK_ITEM}\`；Issue：\`${E165_ISSUE}\`；轮次：\`${E165_ROUND}\`；日期：\`${E165_DATE}\``,
  );
  push(
    `- 固定生成时间：\`${E165_GENERATED_AT}\`；状态：\`${E165_STATUS}\``,
  );
  push(
    `- 内部断言：\`${verification.passedAssertions}/${verification.assertions}\`，失败 \`${verification.failedAssertions}\`，唯一 ID \`${verification.uniqueAssertionIds}\``,
  );
  push(
    `- 输入：\`${evidence.inputRecords.length}\` 项固定 pin，逐项回读 bytes 与 SHA-256；实现源码另 pin \`${sourcePins.length}\` 项`,
  );
  push(
    `- 36 门：\`4 direct / 6 heuristic / 26 no-evidence\`；当前 Web \`6 es_portal + 30 ge_portal\`、渲染 \`0/36\`；运行态 \`0/36\` closed、六组件共 \`216\` 个 open/null`,
  );
  push('');
  push('> [!summary]');
  push(
    '> 四个 direct 门 `G09/G15/G19/G24` 具有 `type6→active ZoningPoint→portal_1.NIF` 直接静态绑定，但当前 Web 全部误用 `ge_portal`；六个 exact-anchor 仅能保留 `es_portal` 候选，26 门无模型证据。可见性、动画、碰撞、Event、落点与重连均不能由静态材料晋级。',
  );
  push('');
  push('## 1. 证据分层与组件门槛');
  push('');
  for (const layer of E165_EVIDENCE_LAYERS) {
    push(`- \`${layer.code}\`（\`${layer.authority}\`）：${layer.description}`);
  }
  push(
    `- 运行态方法 \`${E165_RUNTIME_METHODS.map((entry) => entry.id).join('/')}\` 已固化为 M01–M06；每个门六组件均要求 R 级正证据，静态 A/B/C 只能描述静态事实或差异。`,
  );
  push(
    `- 当前运行组件计数：\`${JSON.stringify(summary.runtimeComponentCounts)}\`；closed 总数为 \`0\`。`,
  );
  push('');
  push('## 2. 原始数据库与 36 门拓扑');
  push('');
  push(
    `- Portal：\`${matrixDocument.rawDatabase.portal.activeRowCount}\` 行、\`${matrixDocument.rawDatabase.portal.recordLength}\` B/行；6 个 heuristic anchor 的行偏移与逐行 SHA-256 已重算。`,
  );
  push(
    `- ZoningPoint：\`110\` 行 = active 两端 \`34\` + 源 active \`${rawZoning.sourceActiveCount}\` + 目标 active \`3\` + inactive→active \`3\`；其中 active 两端为 34 条有向边、17 对互逆。`,
  );
  push(
    `- 410 inactive 目标行保持 \`${rawZoning.zone410InactiveTargetRows.map((entry) => `${entry.physicalIndex}:${entry.destinationZoneId}/${entry.zpid}`).join('、')}\`；它们绝不生成 G29/G33 或替代 active ZPID。`,
  );
  push(
    `- 票券原始行仅 \`199→599 ZPID112 item2031 type2\`（G11）与 \`599→199 ZPID111 item2030 type2\`（G35）；G34 520→599 ZPID107 无票。`,
  );
  push('');
  push('## 3. 36 门逐门证据矩阵');
  push('');
  push('| 门 | 方向 | ZPID | 证据层 | 已选 / 候选 | 当前 Web | mismatch | 六组件运行态 |');
  push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const gate of matrixDocument.gates) {
    const selectedCandidate = [
      gate.binding.selectedModelId ?? 'null',
      gate.binding.candidateModelId ?? 'null',
    ].join(' / ');
    push(
      `| ${gate.code} | ${gate.identity.routeDirectionId} | ${gate.identity.routeZpid ?? 'null'} | ${gate.binding.evidenceClass} | \`${selectedCandidate}\` | \`${gate.binding.currentWebModelId}\` | ${gate.binding.currentWebMismatch ? '**true**' : 'false'} | \`open(6)\` |`,
    );
  }
  push('');
  push(
    `- 直接门：\`${summary.directGateCodes.join('、')}\`；均为 TOB type6、typeId=3、` +
      '`noconvert=portal_1.NIF`、noconvert id=3，且仅命中一个 active ZP。',
  );
  push(
    `- 启发式门：\`${summary.heuristicGateCodes.join('、')}\`；6 个 Portal anchor 仅作 destination-anchor 候选，` +
      '`selectedModelId=null`，不得升格。',
  );
  push(
    `- 组合区门：\`${summary.combinedZoneGateCodes.join('、')}\`；\`routeZpid=null\`、无独立 active ZP 行。G29 为 410→499 四边 exit band，G33 为 499→410 membership 入口；` +
      `E134 记录 \`${combined.divergentVectorCount}\` 个 full-table/Web 发散向量，Web 全解析为 410。`,
  );
  push('');
  push('## 4. TOB 与 noconvert 证据');
  push('');
  push(
    `- \`map/tob\` 与 \`zone/info\`：各 \`39\` 文件、\`462,560\` B、\`14,455\` 条 32 B 记录；聚合 SHA-256 \`${tob.directories[0].aggregateManifestSha256}\`，两目录逐文件逐字节一致。`,
  );
  push(
    `- type6：\`${tob.summary.type6RecordCount}\` 条 = \`${tob.summary.directRecordCount}\` direct + \`${tob.summary.excludedRecordCount}\` excluded；direct keys \`${tob.records.filter((entry) => entry.direct).map((entry) => entry.key).join('、')}\`。`,
  );
  push(
    `- excluded keys：\`${tob.summary.excludedRecordKeys.join('、')}\`；均无 active ZP 命中，却分别含 \`${tob.records.filter((entry) => !entry.direct).map((entry) => entry.inactiveZoningPointOverlaps.length).join('/')}\` 条 inactive overlap，全部禁止外推。`,
  );
  push(
    `- 两份物理 \`noconvert.txt\` 各 105 B 且内容一致：id 0..4 = \`el_portal / es_portal / ge_portal / portal_1 / ge_fire02\`，均带 \`ani\` 标记；model ID 存在本身不是逐门绑定。`,
  );
  push('');
  push('## 5. NIF 与贴图静态边界');
  push('');
  for (const assetId of ['portal_1', 'es_portal', 'ge_portal']) {
    const audit = nif[assetId];
    push(
      `- \`${assetId}\`：\`${audit.blockCount}\` blocks / \`${audit.shapes.length}\` shapes；renderable \`${audit.staticRenderable.primitiveCount}\` primitives / \`${audit.staticRenderable.triangleCount}\` triangles；m_bAppCulled \`${audit.visibility.appCulledShapeCount}\`；collision candidates \`${audit.collision.candidateCount}\` / \`${audit.collision.triangleCount}\` triangles；贴图 \`${audit.textures.fileNames.join('、')}\`。`,
    );
  }
  push(
    `- \`portal_1\` 粒子 shape block 16、data block 23、controller block 17、GrowFade block 18：active \`${nif.portal_1.particle.activeParticleCount}\`、slots \`${nif.portal_1.particle.slotCount}\`、radius \`${nif.portal_1.particle.particleRadius}\`；静态 renderable primitive=\`0\`，故 HTML/model 包当前根本没有可直接渲染的 portal_1 几何。`,
  );
  push(
    `- \`es_portal\` block 7/8 keyframe 静态闭合但 runtime open；\`ge_portal\` block 8/9 UV 静态闭合但 runtime open；所有 m_bAppCulled、collision 与 controller 观察值均为 \`null\`。`,
  );
  push('');
  push('## 6. 当前 Web 基线与 portal_1 阻断');
  push('');
  push(
    `- 当前 Web：17 Worlds / 36 门；\`${web.filter}\` 出现 \`${web.filterOccurrences}\` 次；全部门 \`visible=false\`、\`visibleInWorld=false\`，17 区 \`resolvePortalRenderData=0\`。`,
  );
  push(
    `- 当前解析模型：\`${JSON.stringify(web.currentWebModelCounts)}\`；6 个 exactAnchor 恰为 heuristic 门；4 个 direct 门全部 mismatch，32 个非 direct 门没有原版直接模型绑定。`,
  );
  push(
    `- \`portal_1\`：归档 NIF/PNG 存在，但转换模型包 \`${web.portal1WebPosture.convertedModelPackagePresent}\`、allowlist \`${web.portal1WebPosture.allowlisted}\`、importer spec \`${web.portal1WebPosture.importerModelSpecPresent}\`、manifest \`[${web.portal1WebPosture.manifestModelIds.join(',')}]\`、HTTP route 接受 \`${web.portal1WebPosture.portalModelUrlAccepted}\`、renderer 接受 \`${web.portal1WebPosture.rendererPortal1Accepted}\`；运行时合同为 \`${web.portal1WebPosture.runtimeAdmissionStatus}\`、粒子合同为 \`${web.portal1WebPosture.particleContractStatus}\`。`,
  );
  push('');
  push('## 7. Event、票券、落点与重连');
  push('');
  push(
    `- Event：E94 表 \`${event.e94.activeEventRows}\` 行 / \`${event.e94.recordLength}\` B / \`${event.e94.columns.length}\` 列；队列 \`${event.e94.slotCount}×${event.e94.slotBytes}\` B；effect types \`${event.e94.effectTypes.join(',')}\`。E177 活库 \`NewQuest=0 / NewQuestStep=0 / Event=0\`。`,
  );
  push(
    `- E177 活库：SpawnGroup \`${event.e177.spawnGroupEventAggregate[0]}\` 行且 EventID 全零；Object \`${event.e177.counts['NewWorld.Object']}\`、door \`${event.e177.objectCategoryCounts.door}\`、barrier \`${event.e177.objectCategoryCounts.barrier}\`、ObjectSpawn \`${event.e177.counts['NewWorld.ObjectSpawn']}\`；逐门 Event 绑定观察 \`${event.perGateBindingObserved}\`。`,
  );
  push(
    `- 票券事务：\`${ticket.e134Transactions.transactionOrder.length}\` 步顺序由 E134 固定；\`ticketWindow=${ticket.e134Transactions.coordinates.tickWindow}\`、无定时冷却、consume 后 handoff 失败不退款；本次原始行与合同一致，但运行态仍 open。`,
  );
  push(
    `- 落点：G09 夹具 \`source+delta=(3998.599609375,-7166.8984375,250)\`，tinfo 禁止时整体回退 origin \`(18554.9,8127.6,475.925)\`；safepoint 阈值 \`${landing.safepoint.threshold}\`、7 区白名单、成功绕过与 fallback \`${landing.safepoint.invalidZoneFallbackMetadata}\`。`,
  );
  push(
    `- Web 持久化缺口：characters 表无 z=\`${landing.persistenceGap.charactersSchemaHasZ}\`、saveCharacterRuntime 持久化 z=\`${landing.persistenceGap.saveCharacterRuntimePersistsZ}\`、teleportCharacter 持久化 z=\`${landing.persistenceGap.teleportCharacterPersistsZ}\`；realtime 仅内存赋值 z=\`${landing.persistenceGap.realtimeAssignsEntityZ}\`。`,
  );
  push(
    `- E97：syntheticOnly=\`${reconnect.e97.syntheticOnly}\`、liveCapture=\`${reconnect.e97.liveCapture}\`、runtimeClaim=\`${reconnect.e97.runtimeClaim}\`、grade=\`${reconnect.e97.evidenceGrade}\`；100 ms heartbeat、50 pulse 重连门、errno 8 reset 与 0xa004 保存顺序只作 B 级合同。`,
  );
  push(
    `- E177：G01–G03 closed，G04–G11 blocked；\`${reconnect.e177.accounting.runtimeOpenCount}\` 项残余全部 open、本轮 closed \`${reconnect.e177.accounting.runtimeClosedCount}\`。`,
  );
  push('');
  push('## 8. 上游对账、缺失原件与输入 pin');
  push('');
  push(
    `- 上游对账：E155 151/151、E145 470/470 original + 23/23 closure、E163 327/327 与本次 36 门/34 active 有向边/三份 NIF/四条 direct TOB 全部一致。`,
  );
  push(
    `- 缺失原件：工作树未发现 \`Menu.frm\`；缺少非空 Event/非零 EventID 语料与同步原始运行捕获。缺失保持显式 \`null/absent\`，不生成替代物。`,
  );
  push(
    `- 固定输入：${evidence.inputRecords.length} 项覆盖 FRM/MYD、noconvert、NIF/PNG、E155/E145/E163/E134/E138/E94/E97/E177 与当前 Web/DB 源码；实现 pin 为脚本和测试。`,
  );
  push('');
  push('## 原版定位');
  push('');
  push(
    '- 原版门的**拓扑与事务入口**位于服务端 `ZoningPoint` active 行及 499/410 组合区控制流：34 条 active 有向记录提供 AABB、到达 delta 与票券条件，410↔499 不由独立 ZPID 行形成。',
  );
  push(
    '- 原版门的**可见模型证据**只能来自 TOB type6 与 active ZP 的直接空间命中：本轮仅 4 条命中 `portal_1`；`es_portal` 的 6 个 anchor 仅是 destination-anchor 启发式，26 门没有模型证据。',
  );
  push(
    '- 可见性、动画/粒子、碰撞、逐门 Event、落点 RNG 与断线重连属于原版运行态，必须由原客户端/服务端/GPU/隔离数据库同步正证据定义；静态表与 NIF 只能限定候选和失败边界。',
  );
  push('');
  push('## 实现要求');
  push('');
  push(
    '- **Portal/DB**：保留 17 active Zone、34 active ZP 有向边、2 个组合区门和 3+3 条 410 inactive 记录的角色区分；禁止把 inactive 目标 400/403/407 接入 active 图。',
  );
  push(
    '- **模型选择**：直接四门 `G09/G15/G19/G24` 仅允许 `portal_1`；先完成 `portal_1` 转换、资源路由、贴图/粒子和失败即阻断，再修正当前 Web 的 `ge_portal` 误用。六 heuristic 保持 `selectedModelId=null`，26 门保持未绑定。',
  );
  push(
    '- **渲染与动画**：保持 36 门 `visible=false/visibleInWorld=false`，直到逐门运行态可见性闭合；不得用静态 `m_bAppCulled`、`morphExcluded`、keyframe/UV 或粒子计数直接打开渲染。',
  );
  push(
    '- **碰撞与 Event**：将 ZoningPoint AABB/trigger、NIF diagnostic candidate、原版 `world+0xffb4` 空间树和 Web `canOccupy` 四层分开；Event 表非空且逐门 cause/effect 可复现前，禁止把通用 `eventmsg` 链或零 EventID 数据接线为已绑定。',
  );
  push(
    '- **票券、落点与重连**：保留 G11/G35 的 item2031/2030 type2、G34 无票、in-flight 互斥、失败不退款与 safepoint 规则；Web 若继续产品化传送，必须补齐 `z` 的数据库 schema、保存、传送和重连回读。',
  );
  push('');
  push('## 验收方式');
  push('');
  push(
    `- 静态验收：\`node ${E165_SCRIPT_RELATIVE_PATH} --verify\` 无参等价；重新构建并与磁盘五文件逐字节比对，manifest 自排除且覆盖其余四件。`,
  );
  push(
    `- 写入验收：\`--write\` 连续双内存构建、双写与两次回读，校验 \`assertEqual=true\`、\`doubleWriteStable=true\`、\`readbackPasses=2\` 及精确五文件集合。`,
  );
  push(
    '- 失败边界：缺失、额外、普通文件根、目录叶、符号链接/junction 根或叶、字节篡改、pin 漂移、manifest 自引用或双写漂移全部失败即阻断。',
  );
  push(
    '- 运行态验收：每门必须提交 M01–M06 对应方法产生的 R 级同步样本；六个组件逐项给出 `observed` 非 null、时间窗、原版输入/输出与后续 Web parity。任何单一静态文件、Web 截图或合成测试都不能替代。',
  );
  push(
    `- 回归验收：定向测试 \`node --test ${E165_TEST_RELATIVE_PATH}\`；负向用例必须证明 TOB inactive overlap 外推、heuristic 升格、410 inactive 行误用、NIF/E97 运行态升格与 E177 blocker 绕过均被拒绝。`,
  );
  push('');
  push('## 关键新发现');
  push('');
  push(
    '- `portal_1` 的 block 16 粒子贴图可解析为 `portal_1_00.png`，但三角形数 0，因此静态 renderable primitive 为 0；这解释了为何仅“归档 NIF/PNG”不足以支持产品接线。',
  );
  push(
    '- 6 条 excluded type6 虽无 active ZP 命中，却各自落入 3/1/2/2/2/2 条 inactive ZoningPoint；逐字节重算证明“有 inactive overlap”不能升级为有效门。',
  );
  push(
    '- 当前 Web 的 6 个 exactAnchor 与 6 个 heuristic 门完全重合；4 个 direct 门反而全部解析到 `ge_portal`，静态绑定层级与当前展示选择存在系统性错位。',
  );
  push(
    '- 当前 Web 内存中把 arrival.z 写入实时实体，但 SQLite characters schema、`saveCharacterRuntime` 与 `teleportCharacter` 均未持久化 z；在线落点与重连目前存在可复算的结构性缺口。',
  );
  push(
    '- E97 是 `syntheticOnly=true/liveCapture=false`，E177 只读 SSH/MySQL 能验证部署身份与数据计数，但 G04–G11 仍 blocked；可达性不是捕获。',
  );
  push('');
  push('## 残余');
  push('');
  push('| ID | 领域 | 严重度 | 范围 | blocker | 正向闭合要求 |');
  push('| --- | --- | --- | --- | --- | --- |');
  for (const residual of residualDocument.residuals) {
    push(
      `| ${residual.id} | ${residual.area} | ${residual.severity} | ${residual.gateScope.length === 36 ? '36 门' : residual.gateScope.join('、')} | \`${residual.blocker}\` | ${residual.positiveClosureRequirement} |`,
    );
  }
  return `${lines.join('\n')}\n`;
}

const MANIFEST_NAME = 'e165-manifest.json';
const REPORT_NAME = 'e165-report.md';
const ARTIFACT_NAMES = Object.freeze([...E165_ARTIFACT_NAMES].sort());
const IMPLEMENTATION_SOURCES = Object.freeze([
  {
    logicalPath: E165_SCRIPT_RELATIVE_PATH,
    name: 'e165VerifierScript',
    role: 'E165 frozen-input recomputation, invariants, artifacts and CLI',
  },
  {
    logicalPath: E165_TEST_RELATIVE_PATH,
    name: 'e165VerificationTest',
    role: 'E165 positive, negative, exact-set, CLI and report-copy tests',
  },
]);

function loadImplementationPins() {
  return IMPLEMENTATION_SOURCES.map((source) => {
    const absolutePath = path.resolve(repoRoot, source.logicalPath);
    const stat = fs.lstatSync(absolutePath);
    requireCondition(
      !stat.isSymbolicLink() && stat.isFile(),
      'E165_IMPLEMENTATION_SOURCE_NON_REGULAR',
      source.logicalPath,
    );
    const buffer = fs.readFileSync(absolutePath);
    return {
      bytes: buffer.length,
      logicalPath: source.logicalPath,
      name: source.name,
      role: source.role,
      sha256: sha256Buffer(buffer),
    };
  });
}

function bundleBuffersByName(buffers) {
  if (buffers instanceof Map) {
    return Object.fromEntries(buffers.entries());
  }
  requireCondition(
    buffers && typeof buffers === 'object' && !Array.isArray(buffers),
    'E165_MANIFEST_BUFFERS_REQUIRED',
  );
  return buffers;
}

export function validateE165Manifest(manifest, ownedBuffers) {
  requireCondition(
    manifest && typeof manifest === 'object' && !Array.isArray(manifest),
    'E165_MANIFEST_OBJECT_REQUIRED',
  );
  requireCondition(
    manifest.schema === E165_SCHEMAS.manifest
      && manifest.schemaVersion === 1
      && manifest.workItem === E165_WORK_ITEM
      && manifest.issue === E165_ISSUE
      && manifest.round === E165_ROUND
      && manifest.runtimeClaim === false
      && manifest.originalParityClaim === false
      && manifest.staticOnly === true,
    'E165_MANIFEST_IDENTITY_MISMATCH',
  );
  requireCondition(
    manifest.selfExcluded === true
      && canonicalJson(manifest.expectedFiles) === canonicalJson(ARTIFACT_NAMES),
    'E165_MANIFEST_EXACT_SET',
  );
  const nonManifestNames = ARTIFACT_NAMES.filter(
    (name) => name !== MANIFEST_NAME,
  );
  requireCondition(
    Array.isArray(manifest.artifacts)
      && canonicalJson(
        manifest.artifacts.map((entry) => entry.name),
      ) === canonicalJson(nonManifestNames)
      && !manifest.artifacts.some(
        (entry) => entry.name === MANIFEST_NAME,
      ),
    'E165_MANIFEST_SELF_EXCLUSION',
  );
  const buffers = bundleBuffersByName(ownedBuffers);
  const ownedNames = Object.keys(buffers).sort();
  requireCondition(
    canonicalJson(ownedNames) === canonicalJson(nonManifestNames),
    'E165_MANIFEST_OWNED_SET_MISMATCH',
  );
  for (const pin of manifest.artifacts) {
    const buffer = buffers[pin.name];
    requireCondition(
      Buffer.isBuffer(buffer)
        && buffer.length === pin.bytes
        && sha256Buffer(buffer) === pin.sha256
        && pin.role === E165_ARTIFACT_ROLES[pin.name],
      `E165_MANIFEST_PIN_MISMATCH:${pin.name}`,
    );
  }
  const reportBuffer = buffers[REPORT_NAME];
  requireCondition(
    manifest.reportCopy
      && manifest.reportCopy.logicalPath === E165_REPORT_RELATIVE_PATH
      && manifest.reportCopy.bytes === reportBuffer.length
      && manifest.reportCopy.sha256 === sha256Buffer(reportBuffer),
    'E165_MANIFEST_REPORT_COPY_PIN',
  );
  requireCondition(
    Array.isArray(manifest.inputPins)
      && manifest.inputPins.length === E165_INPUT_PINS.length
      && Array.isArray(manifest.implementationPins)
      && manifest.implementationPins.length
        === IMPLEMENTATION_SOURCES.length,
    'E165_MANIFEST_PIN_CENSUS',
  );
  return true;
}

export function buildPortalGateServiceMatrixBundle() {
  const evidence = computePortalGateMatrixEvidence();
  const sourcePins = loadImplementationPins();
  const verification = verificationSummary(evidence);
  const matrixDocument = buildGateMatrixDocument(evidence);
  const criteriaDocument = buildEvidenceCriteriaDocument({
    evidence,
    implementationPins: sourcePins,
    matrixDocument,
  });
  const residualDocument = buildResidualRegisterDocument(evidence);
  const reportMarkdown = renderPortalGateReport({
    criteriaDocument,
    evidence,
    matrixDocument,
    residualDocument,
    sourcePins,
  });
  const buffers = new Map([
    [
      'e165-portal-36-gate-matrix.json',
      Buffer.from(`${stableJson(matrixDocument, 2)}`, 'utf8'),
    ],
    [
      'e165-evidence-criteria.json',
      Buffer.from(`${stableJson(criteriaDocument, 2)}`, 'utf8'),
    ],
    [
      REPORT_NAME,
      Buffer.from(reportMarkdown, 'utf8'),
    ],
    [
      'e165-residual-register.json',
      Buffer.from(`${stableJson(residualDocument, 2)}`, 'utf8'),
    ],
  ]);
  const reportBuffer = buffers.get(REPORT_NAME);
  const artifactPins = [...buffers.entries()]
    .map(([name, buffer]) => ({
      bytes: buffer.length,
      name,
      role: E165_ARTIFACT_ROLES[name],
      sha256: sha256Buffer(buffer),
    }))
    .sort((left, right) => left.name.localeCompare(right.name, 'en'));
  const manifest = {
    ...baseDocument(
      E165_SCHEMAS.manifest,
      'E165 Portal 36 门证据矩阵 exact-set manifest',
      '自排除 manifest 固定其余四件、49 项输入 pin、2 项实现 pin、报告副本与双写回读契约。',
    ),
    artifacts: [...artifactPins],
    expectedFiles: [...ARTIFACT_NAMES],
    generatedBy: E165_SCRIPT_RELATIVE_PATH,
    implementationPins: cloneJson(sourcePins),
    inputPinCount: evidence.inputRecords.length,
    inputPins: cloneJson(evidence.inputRecords),
    manifestSelfExcluded: true,
    readbackContract: {
      assertEqualRequiredOnWrite: true,
      byteDeterministicAcrossTwoMemoryBuilds: true,
      doubleWriteReadbackPasses: 2,
      exactSet: true,
      junctionLeafFailsClosed: true,
      manifestSelfExcluded: true,
      missingEntryFailsClosed: true,
      nonRegularEntryFailsClosed: true,
      ordinaryFileRootFailsClosed: true,
      symlinkRootFailsClosed: true,
      tamperedBytesFailClosed: true,
      unexpectedEntryFailsClosed: true,
    },
    reportCopy: {
      bytes: reportBuffer.length,
      logicalPath: E165_REPORT_RELATIVE_PATH,
      sha256: sha256Buffer(reportBuffer),
    },
    rollback: {
      preserveOtherWorkersChanges: true,
      removeOnly: [
        E165_SCRIPT_RELATIVE_PATH,
        E165_TEST_RELATIVE_PATH,
        `${E165_OUTPUT_DIRECTORY_RELATIVE}/`,
        E165_REPORT_RELATIVE_PATH,
      ],
    },
    selfExcluded: true,
    verification,
  };
  const manifestOwnedBuffers = Object.fromEntries(
    [...buffers.entries()].filter(([name]) => name !== MANIFEST_NAME),
  );
  validateE165Manifest(manifest, manifestOwnedBuffers);
  const manifestBuffer = Buffer.from(`${stableJson(manifest, 2)}`, 'utf8');
  buffers.set(MANIFEST_NAME, manifestBuffer);
  artifactPins.push({
    bytes: manifestBuffer.length,
    name: MANIFEST_NAME,
    role: E165_ARTIFACT_ROLES[MANIFEST_NAME],
    sha256: sha256Buffer(manifestBuffer),
  });
  artifactPins.sort((left, right) => left.name.localeCompare(right.name, 'en'));
  const allBuffers = Object.fromEntries(buffers.entries());
  const bundle = {
    artifactPins,
    artifacts: {
      evidenceCriteria: criteriaDocument,
      gateMatrix: matrixDocument,
      manifest,
      reportMarkdown,
      residualRegister: residualDocument,
    },
    buffers: allBuffers,
    evidence,
    files: buffers,
    manifest,
    reportMarkdown,
    verification,
  };
  assertBundleFileMap(bundle);
  return bundle;
}

function normalizeOutputDirectory(outputDirectory) {
  if (
    typeof outputDirectory !== 'string'
    || outputDirectory.length === 0
    || outputDirectory.includes('\0')
  ) {
    throw new Error('E165_OUTPUT_DIRECTORY_INVALID');
  }
  return path.resolve(outputDirectory);
}

function normalizeReportCopyPath(reportFilePath) {
  if (reportFilePath === null) return null;
  if (
    typeof reportFilePath !== 'string'
    || reportFilePath.length === 0
    || reportFilePath.includes('\0')
  ) {
    throw new Error('E165_REPORT_COPY_PATH_INVALID');
  }
  return path.resolve(reportFilePath);
}

function pathsEqual(left, right) {
  const leftPath = path.resolve(left);
  const rightPath = path.resolve(right);
  return process.platform === 'win32'
    ? leftPath.toLowerCase() === rightPath.toLowerCase()
    : leftPath === rightPath;
}

function resolveReportCopyPath({
  outputDirectory,
  reportFilePath = undefined,
}) {
  if (reportFilePath !== undefined) {
    return normalizeReportCopyPath(reportFilePath);
  }
  return pathsEqual(outputDirectory, OUTPUT_DIRECTORY)
    ? REPORT_FILE_PATH
    : null;
}

function reportCopyIdentity(reportFilePath, buffer) {
  return {
    bytes: buffer.length,
    logicalPath: pathsEqual(reportFilePath, REPORT_FILE_PATH)
      ? E165_REPORT_RELATIVE_PATH
      : reportFilePath,
    sha256: sha256Buffer(buffer),
    verified: true,
  };
}

function writeReportCopy(reportFilePath, expectedBuffer) {
  const target = normalizeReportCopyPath(reportFilePath);
  requireCondition(target !== null, 'E165_REPORT_COPY_PATH_INVALID');
  let current = null;
  try {
    current = fs.lstatSync(target);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  if (current) {
    requireCondition(
      !current.isSymbolicLink() && current.isFile(),
      'E165_REPORT_COPY_NON_REGULAR',
      target,
    );
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
  }
  fs.writeFileSync(target, expectedBuffer);
  const writtenStat = fs.lstatSync(target);
  requireCondition(
    !writtenStat.isSymbolicLink() && writtenStat.isFile(),
    'E165_REPORT_COPY_NON_REGULAR',
    target,
  );
  const actual = fs.readFileSync(target);
  requireCondition(
    actual.equals(expectedBuffer),
    'E165_REPORT_COPY_BYTE_MISMATCH',
    target,
  );
  return reportCopyIdentity(target, actual);
}

function verifyReportCopy(reportFilePath, expectedBuffer) {
  const target = normalizeReportCopyPath(reportFilePath);
  requireCondition(target !== null, 'E165_REPORT_COPY_PATH_INVALID');
  let stat;
  try {
    stat = fs.lstatSync(target);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error(`E165_REPORT_COPY_MISSING:${target}`);
    }
    throw error;
  }
  requireCondition(
    !stat.isSymbolicLink() && stat.isFile(),
    'E165_REPORT_COPY_NON_REGULAR',
    target,
  );
  const actual = fs.readFileSync(target);
  requireCondition(
    actual.equals(expectedBuffer),
    'E165_REPORT_COPY_BYTE_MISMATCH',
    target,
  );
  return reportCopyIdentity(target, actual);
}

export function inspectExactOutputDirectory(
  outputDirectory = OUTPUT_DIRECTORY,
) {
  const target = normalizeOutputDirectory(outputDirectory);
  const expected = [...ARTIFACT_NAMES];
  let rootStat;
  try {
    rootStat = fs.lstatSync(target);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        directoryError: 'output-directory-missing',
        entries: [],
        exists: false,
        expected,
        extra: [],
        missing: expected,
        nonRegular: [],
        outputDirectory: target,
      };
    }
    throw error;
  }
  if (rootStat.isSymbolicLink()) {
    return {
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      exists: true,
      expected,
      extra: [],
      missing: expected,
      nonRegular: [{
        name: '.',
        reason: 'symlink-or-junction',
      }],
      outputDirectory: target,
    };
  }
  if (!rootStat.isDirectory()) {
    return {
      directoryError: 'output-path-is-not-directory',
      entries: [],
      exists: true,
      expected,
      extra: [],
      missing: expected,
      nonRegular: [{
        name: '.',
        reason: 'not-directory',
      }],
      outputDirectory: target,
    };
  }
  const directoryEntries = fs
    .readdirSync(target, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entries = directoryEntries.map((entry) => entry.name);
  const expectedSet = new Set(expected);
  const extra = entries.filter((name) => !expectedSet.has(name));
  const missing = expected.filter((name) => !entries.includes(name));
  const nonRegular = [];
  for (const entry of directoryEntries) {
    const entryPath = path.join(target, entry.name);
    const stat = fs.lstatSync(entryPath);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      nonRegular.push({
        name: entry.name,
        reason: stat.isSymbolicLink() ? 'symlink-or-junction' : 'not-file',
      });
    }
  }
  return {
    directoryError: null,
    entries,
    exists: true,
    expected,
    extra,
    missing,
    nonRegular,
    outputDirectory: target,
  };
}

export function assertExactOutputDirectory(
  shape,
  {
    allowMissingExpected = false,
    allowMissingRoot = false,
    label = 'verify',
  } = {},
) {
  if (!shape || typeof shape !== 'object') {
    throw new Error('E165_OUTPUT_SHAPE_REQUIRED');
  }
  if (shape.directoryError === 'output-directory-missing') {
    if (allowMissingRoot) return shape;
    throw new Error(
      `E165_OUTPUT_DIRECTORY_MISSING:${label}:${shape.outputDirectory}`,
    );
  }
  if (shape.directoryError === 'output-directory-is-symlink-or-junction') {
    throw new Error(
      `E165_OUTPUT_NON_REGULAR_ENTRY:${label}:root:symlink-or-junction`,
    );
  }
  if (shape.directoryError === 'output-path-is-not-directory') {
    throw new Error(
      `E165_OUTPUT_NON_REGULAR_ENTRY:${label}:root:not-directory`,
    );
  }
  if (shape.nonRegular.length > 0) {
    const entry = shape.nonRegular[0];
    throw new Error(
      `E165_OUTPUT_NON_REGULAR_ENTRY:${label}:${entry.name}:${entry.reason}`,
    );
  }
  if (shape.extra.length > 0) {
    throw new Error(
      `E165_OUTPUT_EXTRA_ENTRY:${label}:${shape.extra[0]}`,
    );
  }
  if (!allowMissingExpected && shape.missing.length > 0) {
    throw new Error(
      `E165_OUTPUT_MISSING_ENTRY:${label}:${shape.missing[0]}`,
    );
  }
  return shape;
}

function preflightWriteDirectory(outputDirectory) {
  const shape = inspectExactOutputDirectory(outputDirectory);
  assertExactOutputDirectory(shape, {
    allowMissingExpected: true,
    allowMissingRoot: true,
    label: 'write',
  });
  if (
    shape.exists
    && shape.entries.length > 0
    && shape.missing.length > 0
  ) {
    throw new Error(
      `E165_OUTPUT_EXACT_SET_MISMATCH:write:missing:${shape.missing.join(',')}`,
    );
  }
  return shape;
}

function assertBundleFileMap(bundle) {
  if (!bundle || !(bundle.files instanceof Map)) {
    throw new Error('E165_BUNDLE_FILES_REQUIRED');
  }
  const actualNames = [...bundle.files.keys()].sort();
  if (canonicalJson(actualNames) !== canonicalJson(ARTIFACT_NAMES)) {
    throw new Error('E165_BUNDLE_EXACT_SET_MISMATCH');
  }
  for (const name of ARTIFACT_NAMES) {
    if (!Buffer.isBuffer(bundle.files.get(name))) {
      throw new Error(`E165_BUNDLE_FILE_NOT_BUFFER:${name}`);
    }
  }
  return true;
}

export function writeBundleToDirectory(outputDirectory, bundle) {
  const target = normalizeOutputDirectory(outputDirectory);
  assertBundleFileMap(bundle);
  const before = preflightWriteDirectory(target);
  if (!before.exists) {
    fs.mkdirSync(target, { recursive: true });
  }
  const ready = inspectExactOutputDirectory(target);
  assertExactOutputDirectory(ready, {
    allowMissingExpected: true,
    label: 'write',
  });
  for (const name of ARTIFACT_NAMES) {
    const filePath = path.join(target, name);
    try {
      const current = fs.lstatSync(filePath);
      if (current.isSymbolicLink() || !current.isFile()) {
        throw new Error(
          `E165_OUTPUT_NON_REGULAR_ENTRY:write:${name}:${
            current.isSymbolicLink() ? 'symlink-or-junction' : 'not-file'
          }`,
        );
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
    fs.writeFileSync(filePath, bundle.files.get(name));
  }
  const inspected = inspectExactOutputDirectory(target);
  assertExactOutputDirectory(inspected, {
    allowMissingExpected: false,
    label: 'write',
  });
  return {
    inspected,
    outputDirectory: target,
  };
}

export function verifyOutputAgainstBundle(outputDirectory, bundle) {
  const target = normalizeOutputDirectory(outputDirectory);
  assertBundleFileMap(bundle);
  const initial = inspectExactOutputDirectory(target);
  assertExactOutputDirectory(initial, { label: 'verify' });
  const actualArtifacts = {};
  const pins = [];
  for (const name of ARTIFACT_NAMES) {
    const filePath = path.join(target, name);
    const stat = fs.lstatSync(filePath);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(
        `E165_OUTPUT_NON_REGULAR_ENTRY:verify:${name}:${
          stat.isSymbolicLink() ? 'symlink-or-junction' : 'not-file'
        }`,
      );
    }
    const actual = fs.readFileSync(filePath);
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new Error(`E165_OUTPUT_BYTE_MISMATCH:${name}`);
    }
    actualArtifacts[name] = actual;
    pins.push({
      bytes: actual.length,
      name,
      role: E165_ARTIFACT_ROLES[name],
      sha256: sha256Buffer(actual),
    });
  }
  let diskManifest;
  try {
    diskManifest = JSON.parse(
      actualArtifacts[MANIFEST_NAME].toString('utf8'),
    );
  } catch (error) {
    throw new Error(
      `E165_OUTPUT_MANIFEST_JSON_INVALID:${error?.message ?? String(error)}`,
    );
  }
  const manifestInputs = { ...actualArtifacts };
  delete manifestInputs[MANIFEST_NAME];
  validateE165Manifest(diskManifest, manifestInputs);
  const finalShape = inspectExactOutputDirectory(target);
  assertExactOutputDirectory(finalShape, { label: 'verify' });
  if (canonicalJson(initial) !== canonicalJson(finalShape)) {
    throw new Error('E165_OUTPUT_CHANGED_DURING_READBACK');
  }
  return {
    inspected: finalShape,
    manifest: diskManifest,
    outputDirectory: target,
    pins,
    readbackMatch: true,
  };
}

function publicE165Result(
  bundle,
  {
    assertEqual = null,
    doubleWriteStable = null,
    mode,
    outputDirectory = null,
    readbackMatch = null,
    readbackPasses = 0,
    reportCopy = null,
    status,
  },
) {
  const manifestPin = bundle.artifactPins.find(
    (entry) => entry.name === MANIFEST_NAME,
  );
  return {
    assertEqual,
    assertions: bundle.verification.assertions,
    assertionsCount: bundle.verification.assertions,
    date: E165_DATE,
    doubleWriteStable,
    exitCode: 0,
    failedAssertions: bundle.verification.failedAssertions,
    files: cloneJson(bundle.artifactPins),
    gateCount: bundle.evidence.gateMatrix.summary.gateCount,
    inputPinCount: bundle.evidence.inputRecords.length,
    issue: E165_ISSUE,
    manifestPin: manifestPin ? cloneJson(manifestPin) : null,
    mode,
    openResidualCount:
      bundle.artifacts.residualRegister.summary.openCount,
    originalParityClaim: false,
    outputDirectory,
    outputSet: [...ARTIFACT_NAMES],
    passedAssertions: bundle.verification.passedAssertions,
    readbackMatch,
    readbackPasses,
    reportCopy: reportCopy ? cloneJson(reportCopy) : null,
    round: E165_ROUND,
    runtimeClaim: false,
    runtimeClosedGateCount:
      bundle.evidence.gateMatrix.summary.runtimeClosedGateCount,
    staticOnly: true,
    status,
    uniqueAssertionIds: bundle.verification.uniqueAssertionIds,
    workItem: E165_WORK_ITEM,
  };
}

export function verifyPortalGateServiceMatrixArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
  reportFilePath = undefined,
} = {}) {
  const target = normalizeOutputDirectory(outputDirectory);
  const before = inspectExactOutputDirectory(target);
  assertExactOutputDirectory(before, { label: 'verify' });
  const bundle = buildPortalGateServiceMatrixBundle();
  const readback = verifyOutputAgainstBundle(target, bundle);
  const resolvedReportCopyPath = resolveReportCopyPath({
    outputDirectory: target,
    reportFilePath,
  });
  const reportCopy = resolvedReportCopyPath === null
    ? null
    : verifyReportCopy(
        resolvedReportCopyPath,
        bundle.files.get(REPORT_NAME),
      );
  return publicE165Result(bundle, {
    mode: 'verify',
    outputDirectory: target,
    readbackMatch: readback.readbackMatch,
    readbackPasses: 1,
    reportCopy,
    status: 'verified',
  });
}

export function writePortalGateServiceMatrixArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
  reportFilePath = undefined,
} = {}) {
  const target = normalizeOutputDirectory(outputDirectory);
  preflightWriteDirectory(target);
  const firstBundle = buildPortalGateServiceMatrixBundle();
  writeBundleToDirectory(target, firstBundle);
  const firstReadback = verifyOutputAgainstBundle(target, firstBundle);
  const secondBundle = buildPortalGateServiceMatrixBundle();
  for (const name of ARTIFACT_NAMES) {
    requireCondition(
      firstBundle.files.get(name).equals(secondBundle.files.get(name)),
      'E165_DOUBLE_BUILD_DRIFT',
      name,
    );
  }
  writeBundleToDirectory(target, secondBundle);
  const secondReadback = verifyOutputAgainstBundle(target, secondBundle);
  requireCondition(
    canonicalJson(firstReadback.pins)
      === canonicalJson(secondReadback.pins),
    'E165_DOUBLE_WRITE_READBACK_PINS_CHANGED',
  );
  const resolvedReportCopyPath = resolveReportCopyPath({
    outputDirectory: target,
    reportFilePath,
  });
  const reportCopy = resolvedReportCopyPath === null
    ? null
    : writeReportCopy(
        resolvedReportCopyPath,
        secondBundle.files.get(REPORT_NAME),
      );
  return publicE165Result(secondBundle, {
    assertEqual: true,
    doubleWriteStable: true,
    mode: 'write',
    outputDirectory: target,
    readbackMatch: secondReadback.readbackMatch,
    readbackPasses: 2,
    reportCopy,
    status: 'written-double-write-readback-verified',
  });
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) {
    throw new Error('argv must be an array');
  }
  const allowed = new Set(['--help', '--json', '--verify', '--write']);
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
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--write') && seen.has('--json')) {
    throw new Error('--write cannot be combined with --json');
  }
  if (seen.has('--verify') && seen.has('--json')) {
    throw new Error('--verify cannot be combined with --json');
  }
  if (seen.has('--help')) {
    return {
      help: true,
      json: false,
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
    };
  }
  if (seen.has('--write')) {
    return {
      help: false,
      json: false,
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
    };
  }
  if (seen.has('--json')) {
    return {
      help: false,
      json: true,
      mode: 'json',
      noArg: false,
      verify: false,
      write: false,
    };
  }
  return {
    help: false,
    json: false,
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
  };
}

function helpText() {
  return [
    `Usage: node ${E165_SCRIPT_RELATIVE_PATH} [--verify|--write|--json|--help]`,
    '',
    '  --verify  recompute in memory and byte-verify the exact five-file output set',
    '  --write   build twice, write twice and byte-read back the exact five-file set',
    '  --json    recompute once in memory and emit stable JSON without output-directory I/O',
    '  --help    show this help without loading inputs',
    '',
    'No arguments: identical to --verify.',
    '',
    'Exact output files:',
    ...ARTIFACT_NAMES.map((name) => `  ${name}`),
    '',
    'The canonical --write also writes and byte-verifies the Obsidian report copy.',
    'Missing, extra, directory, non-regular, symlink/junction, tampered, pin-drift and manifest-self-reference cases fail closed.',
    '',
  ].join('\n');
}

function resolveCliOutputDirectory(outputDirectory) {
  if (typeof outputDirectory === 'string' && outputDirectory.length > 0) {
    return outputDirectory;
  }
  const environmentDirectory = process.env.GAYAX_E165_OUTPUT_DIR;
  return environmentDirectory && environmentDirectory.length > 0
    ? path.resolve(environmentDirectory)
    : OUTPUT_DIRECTORY;
}

export function runCli(
  argv = [],
  {
    outputDirectory = null,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { error: message, exitCode: 1, mode: 'error' };
  }
  if (options.help) {
    stdout(helpText());
    return { exitCode: 0, mode: 'help', noArg: false };
  }
  try {
    let result;
    if (options.json) {
      const bundle = buildPortalGateServiceMatrixBundle();
      result = publicE165Result(bundle, {
        mode: 'json',
        status: 'memory-verified',
      });
    } else if (options.write) {
      result = writePortalGateServiceMatrixArtifacts({
        outputDirectory: resolveCliOutputDirectory(outputDirectory),
      });
    } else {
      result = verifyPortalGateServiceMatrixArtifacts({
        outputDirectory: resolveCliOutputDirectory(outputDirectory),
      });
    }
    const output = {
      ...result,
      exitCode: 0,
      mode: options.mode,
      noArg: options.noArg,
    };
    stdout(stableJson(output, 0));
    return output;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { error: message, exitCode: 1, mode: 'error' };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
    const resolvedEntryPath = fs.realpathSync.native(
      path.resolve(entryPath),
    );
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

export const buildPortalGateMatrixBundle =
  buildPortalGateServiceMatrixBundle;
export const verifyPortalGateMatrixArtifacts =
  verifyPortalGateServiceMatrixArtifacts;
export const writePortalGateMatrixArtifacts =
  writePortalGateServiceMatrixArtifacts;
export const verifyPortalGateServiceMatrixEvidence =
  computePortalGateMatrixEvidence;

if (isDirectExecution()) {
  const result = runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
